const paper = document.querySelector("#paper");
const content = document.querySelector("#content");
const title = document.querySelector("#title");
const byline = document.querySelector("#byline");
const sourceUrl = document.querySelector("#sourceUrl");
const capturedAt = document.querySelector("#capturedAt");
const notice = document.querySelector("#notice");
const fontSize = document.querySelector("#fontSize");
const fontSizeValue = document.querySelector("#fontSizeValue");
const pageSize = document.querySelector("#pageSize");
const margins = document.querySelector("#margins");
const imagesButton = document.querySelector("#images");
const removeButton = document.querySelector("#removeMode");
const undoButton = document.querySelector("#undo");
const printButton = document.querySelector("#print");
const profileButton = document.querySelector("#profileButton");
const profilePanel = document.querySelector("#profilePanel");
const closeProfile = document.querySelector("#closeProfile");
const profileSelect = document.querySelector("#profileSelect");
const profileName = document.querySelector("#profileName");
const companyName = document.querySelector("#companyName");
const classification = document.querySelector("#classification");
const stampPosition = document.querySelector("#stampPosition");
const profileColor = document.querySelector("#profileColor");
const profileColorValue = document.querySelector("#profileColorValue");
const logoUpload = document.querySelector("#logoUpload");
const logoPreview = document.querySelector("#logoPreview");
const noLogo = document.querySelector("#noLogo");
const removeLogo = document.querySelector("#removeLogo");
const resetProfile = document.querySelector("#resetProfile");
const saveProfile = document.querySelector("#saveProfile");
const deleteProfile = document.querySelector("#deleteProfile");
const profileStatus = document.querySelector("#profileStatus");
const pageStamp = document.querySelector("#pageStamp");
const stampLogo = document.querySelector("#stampLogo");
const stampCompany = document.querySelector("#stampCompany");
const stampLabel = document.querySelector("#stampLabel");

const history = [];
let imagesHidden = false;
let removeMode = false;
let logoDataUrl = "";
let savedProfiles = [];

const PROFILES_KEY = "simplyPdfPrintProfiles";
const ACTIVE_PROFILE_KEY = "simplyPdfActivePrintProfile";
const LEGACY_PROFILE_KEY = "paperplanePrintProfile";
const DEFAULT_PROFILE = {
  name: "Company default",
  company: "",
  classification: "",
  position: "top",
  color: "#176b55",
  logoDataUrl: ""
};

function showError(message) {
  notice.textContent = message;
  notice.hidden = false;
  printButton.disabled = true;
}

function saveSnapshot() {
  history.push(content.innerHTML);
  if (history.length > 30) history.shift();
  undoButton.disabled = history.length === 0;
}

function setRemoveMode(enabled) {
  removeMode = enabled;
  paper.classList.toggle("remove-mode", enabled);
  content.contentEditable = enabled ? "false" : "true";
  removeButton.setAttribute("aria-pressed", String(enabled));
  removeButton.textContent = enabled ? "Done removing" : "Remove blocks";
}

function updatePrintPageRule(size) {
  let style = document.querySelector("#dynamicPrintStyle");
  if (!style) {
    style = document.createElement("style");
    style.id = "dynamicPrintStyle";
    document.head.append(style);
  }
  const marginMap = {
    narrow: { top: "0.66in", side: "0.4in", bottom: "0.58in", topOffset: "-0.53in", bottomOffset: "-0.45in" },
    normal: { top: "0.8in", side: "0.72in", bottom: "0.68in", topOffset: "-0.62in", bottomOffset: "-0.5in" },
    wide: { top: "1in", side: "1in", bottom: "0.86in", topOffset: "-0.78in", bottomOffset: "-0.65in" }
  };
  const selected = marginMap[margins.value] || marginMap.normal;
  style.textContent = `@media print {
    @page { size: ${size}; margin: ${selected.top} ${selected.side} ${selected.bottom}; }
    .page-stamp.position-top { top: ${selected.topOffset}; }
    .page-stamp.position-bottom { bottom: ${selected.bottomOffset}; }
  }`;
}

function currentProfile() {
  return {
    name: profileName.value.trim() || "Company default",
    company: companyName.value.trim(),
    classification: classification.value.trim().toUpperCase(),
    position: stampPosition.value === "bottom" ? "bottom" : "top",
    color: /^#[0-9a-f]{6}$/i.test(profileColor.value) ? profileColor.value : DEFAULT_PROFILE.color,
    logoDataUrl
  };
}

function applyProfile(profile) {
  const normalized = { ...DEFAULT_PROFILE, ...profile };
  profileName.value = normalized.name;
  companyName.value = normalized.company;
  classification.value = normalized.classification;
  stampPosition.value = normalized.position;
  profileColor.value = normalized.color;
  profileColorValue.textContent = normalized.color.toUpperCase();
  logoDataUrl = normalized.logoDataUrl || "";

  stampCompany.textContent = normalized.company;
  stampLabel.textContent = normalized.classification;
  pageStamp.style.setProperty("--profile-color", normalized.color);
  pageStamp.classList.toggle("position-top", normalized.position === "top");
  pageStamp.classList.toggle("position-bottom", normalized.position === "bottom");

  for (const image of [stampLogo, logoPreview]) {
    image.src = logoDataUrl;
    image.hidden = !logoDataUrl;
  }
  noLogo.hidden = Boolean(logoDataUrl);
  removeLogo.disabled = !logoDataUrl;
}

function renderProfileOptions(activeName = "") {
  profileSelect.replaceChildren(new Option("New profile", ""));
  for (const profile of savedProfiles) {
    profileSelect.add(new Option(profile.name, profile.name));
  }
  profileSelect.value = savedProfiles.some((profile) => profile.name === activeName) ? activeName : "";
  deleteProfile.disabled = !profileSelect.value;
}

function previewProfile() {
  applyProfile(currentProfile());
  profileStatus.textContent = "Previewing unsaved changes";
}

function setProfilePanel(open) {
  profilePanel.hidden = !open;
  profileButton.setAttribute("aria-expanded", String(open));
}

async function loadProfile() {
  const stored = await chrome.storage.local.get([
    PROFILES_KEY,
    ACTIVE_PROFILE_KEY,
    LEGACY_PROFILE_KEY
  ]);
  savedProfiles = Array.isArray(stored[PROFILES_KEY]) ? stored[PROFILES_KEY] : [];

  if (savedProfiles.length === 0 && stored[LEGACY_PROFILE_KEY]) {
    savedProfiles = [{ ...DEFAULT_PROFILE, ...stored[LEGACY_PROFILE_KEY] }];
    await chrome.storage.local.set({ [PROFILES_KEY]: savedProfiles });
    await chrome.storage.local.remove(LEGACY_PROFILE_KEY);
  }

  const activeName = stored[ACTIVE_PROFILE_KEY] || savedProfiles[0]?.name || "";
  const active = savedProfiles.find((profile) => profile.name === activeName);
  renderProfileOptions(active?.name || "");
  applyProfile(active || DEFAULT_PROFILE);
}

async function loadCapture() {
  const params = new URLSearchParams(location.search);
  const error = params.get("error");
  if (error) {
    showError(`This page could not be captured. ${error} Try a regular http:// or https:// page.`);
    return;
  }

  const id = params.get("id");
  if (!id) {
    showError("No captured page was supplied. Click the extension icon while viewing a webpage.");
    return;
  }

  const key = `capture:${id}`;
  const stored = await chrome.storage.local.get(key);
  const capture = stored[key];
  if (!capture) {
    showError("This capture is no longer available. Return to the webpage and click the extension again.");
    return;
  }

  title.textContent = capture.title || "Untitled page";
  byline.textContent = capture.byline || "";
  byline.hidden = !capture.byline;
  sourceUrl.href = capture.sourceUrl;
  sourceUrl.textContent = capture.sourceUrl;
  capturedAt.dateTime = capture.capturedAt;
  capturedAt.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })
    .format(new Date(capture.capturedAt));
  content.innerHTML = capture.html;
  document.title = `${capture.title || "Untitled"} — Simply PDF`;

  await chrome.storage.local.remove(key);
}

fontSize.addEventListener("input", () => {
  content.style.fontSize = `${fontSize.value}px`;
  fontSizeValue.value = `${fontSize.value}px`;
});

pageSize.addEventListener("change", () => {
  paper.classList.toggle("a4", pageSize.value === "a4");
  paper.classList.toggle("letter", pageSize.value === "letter");
  updatePrintPageRule(pageSize.value);
});

margins.addEventListener("change", () => {
  paper.classList.remove("normal", "narrow", "wide");
  paper.classList.add(margins.value);
  updatePrintPageRule(pageSize.value);
});

imagesButton.addEventListener("click", () => {
  imagesHidden = !imagesHidden;
  paper.classList.toggle("images-hidden", imagesHidden);
  imagesButton.textContent = imagesHidden ? "Show images" : "Hide images";
});

removeButton.addEventListener("click", () => setRemoveMode(!removeMode));

content.addEventListener("click", (event) => {
  if (!removeMode) return;
  const block = event.target.closest("#content > *");
  if (!block) return;
  event.preventDefault();
  saveSnapshot();
  block.remove();
});

undoButton.addEventListener("click", () => {
  const previous = history.pop();
  if (previous === undefined) return;
  content.innerHTML = previous;
  undoButton.disabled = history.length === 0;
});

printButton.addEventListener("click", () => {
  setRemoveMode(false);
  setProfilePanel(false);
  window.print();
});

profileButton.addEventListener("click", () => setProfilePanel(profilePanel.hidden));
closeProfile.addEventListener("click", () => setProfilePanel(false));

profileSelect.addEventListener("change", () => {
  const selected = savedProfiles.find((profile) => profile.name === profileSelect.value);
  logoUpload.value = "";
  applyProfile(selected || { ...DEFAULT_PROFILE, name: "New profile" });
  deleteProfile.disabled = !selected;
  profileStatus.textContent = selected ? `Loaded “${selected.name}”` : "Enter settings for a new profile";
});

for (const control of [profileName, companyName, classification, stampPosition, profileColor]) {
  control.addEventListener("input", previewProfile);
  control.addEventListener("change", previewProfile);
}

profileColor.addEventListener("input", () => {
  profileColorValue.textContent = profileColor.value.toUpperCase();
});

logoUpload.addEventListener("change", () => {
  const [file] = logoUpload.files;
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    profileStatus.textContent = "Please choose an image file.";
    return;
  }
  if (file.size > 1_500_000) {
    profileStatus.textContent = "Logo must be smaller than 1.5 MB.";
    logoUpload.value = "";
    return;
  }
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    logoDataUrl = typeof reader.result === "string" ? reader.result : "";
    previewProfile();
  });
  reader.readAsDataURL(file);
});

removeLogo.addEventListener("click", () => {
  logoDataUrl = "";
  logoUpload.value = "";
  previewProfile();
});

resetProfile.addEventListener("click", () => {
  logoUpload.value = "";
  profileSelect.value = "";
  deleteProfile.disabled = true;
  applyProfile({ ...DEFAULT_PROFILE, name: "New profile" });
  profileStatus.textContent = "Fields reset for a new profile.";
});

saveProfile.addEventListener("click", async () => {
  const profile = currentProfile();
  const existingIndex = savedProfiles.findIndex(
    (saved) => saved.name.toLocaleLowerCase() === profile.name.toLocaleLowerCase()
  );
  if (existingIndex >= 0) {
    savedProfiles[existingIndex] = profile;
  } else {
    savedProfiles.push(profile);
  }
  savedProfiles.sort((left, right) => left.name.localeCompare(right.name));
  await chrome.storage.local.set({
    [PROFILES_KEY]: savedProfiles,
    [ACTIVE_PROFILE_KEY]: profile.name
  });
  renderProfileOptions(profile.name);
  applyProfile(profile);
  profileStatus.textContent = `Saved “${profile.name}”`;
});

deleteProfile.addEventListener("click", async () => {
  const name = profileSelect.value;
  if (!name) return;
  savedProfiles = savedProfiles.filter((profile) => profile.name !== name);
  const next = savedProfiles[0] || { ...DEFAULT_PROFILE, name: "New profile" };
  await chrome.storage.local.set({
    [PROFILES_KEY]: savedProfiles,
    [ACTIVE_PROFILE_KEY]: savedProfiles[0]?.name || ""
  });
  renderProfileOptions(savedProfiles[0]?.name || "");
  applyProfile(next);
  profileStatus.textContent = `Deleted “${name}”`;
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "p") {
    event.preventDefault();
    setRemoveMode(false);
    window.print();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && history.length) {
    event.preventDefault();
    undoButton.click();
  }
});

updatePrintPageRule("letter");
Promise.all([loadProfile(), loadCapture()])
  .catch((error) => showError(error instanceof Error ? error.message : String(error)));
