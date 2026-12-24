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
let edited = false;

const PROFILES_KEY = "simplyPdfPrintProfiles";
const ACTIVE_PROFILE_KEY = "simplyPdfActivePrintProfile";
const LAYOUT_KEY = "simplyPdfLayout";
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

const BLOCK_SELECTOR = [
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "dt", "dd", "pre", "blockquote",
  "figure", "table", "details", "hr", "img", "div", "section", "header"
].join(",");

function blockAt(node) {
  const element = node instanceof Element ? node : node?.parentElement;
  if (!element || element === content || !content.contains(element)) return null;
  // Tables and figures are removed whole; other text goes one block at a time.
  const whole = element.closest("table, figure");
  if (whole && content.contains(whole)) return whole;
  const block = element.closest(BLOCK_SELECTOR);
  return block && block !== content && content.contains(block) ? block : element;
}

function removableBlocks() {
  return [...content.querySelectorAll(BLOCK_SELECTOR)].filter((element) =>
    blockAt(element) === element && !element.querySelector(BLOCK_SELECTOR) ||
    element.matches("table, figure"));
}

function markRemoveTarget(block) {
  content.querySelectorAll("[data-remove-target]")
    .forEach((element) => element.removeAttribute("data-remove-target"));
  block?.setAttribute("data-remove-target", "");
}

function removeBlock(block) {
  markRemoveTarget(null);
  history.push({ block, parent: block.parentNode, next: block.nextSibling });
  block.remove();
  edited = true;
  undoButton.disabled = false;
}

// Puts the block back where it was, leaving any text typed since then alone.
function undoRemove() {
  const last = history.pop();
  if (!last) return;
  const parent = content.contains(last.parent) ? last.parent : content;
  parent.insertBefore(last.block, last.next?.parentNode === parent ? last.next : null);
  undoButton.disabled = history.length === 0;
}

function setRemoveMode(enabled) {
  removeMode = enabled;
  paper.classList.toggle("remove-mode", enabled);
  content.contentEditable = enabled ? "false" : "true";
  markRemoveTarget(null);
  if (enabled) {
    removableBlocks().forEach((block) => { block.tabIndex = 0; });
  } else {
    for (const root of [content, ...history.map((entry) => entry.block)]) {
      root.removeAttribute("tabindex");
      root.querySelectorAll("[tabindex]").forEach((block) => block.removeAttribute("tabindex"));
    }
  }
  removeButton.setAttribute("aria-pressed", String(enabled));
  removeButton.textContent = enabled ? "Done removing" : "Remove blocks";
}

function applyLayout() {
  paper.classList.remove("letter", "a4", "normal", "narrow", "wide");
  paper.classList.add(pageSize.value, margins.value);
  content.style.fontSize = `${fontSize.value}px`;
  fontSizeValue.value = `${fontSize.value}px`;

  let style = document.querySelector("#dynamicPrintStyle");
  if (!style) {
    style = document.createElement("style");
    style.id = "dynamicPrintStyle";
    document.head.append(style);
  }
  const margin = { narrow: "0.4in", normal: "0.72in", wide: "1in" }[margins.value];
  style.textContent = `@media print { @page { size: ${pageSize.value}; margin: ${margin}; } }`;
}

function saveLayout() {
  applyLayout();
  chrome.storage.local.set({
    [LAYOUT_KEY]: { fontSize: fontSize.value, pageSize: pageSize.value, margins: margins.value }
  }).catch(() => {});
}

async function loadLayout() {
  const { [LAYOUT_KEY]: layout } = await chrome.storage.local.get(LAYOUT_KEY);
  if (!layout) return;
  fontSize.value = layout.fontSize;
  for (const [select, value] of [[pageSize, layout.pageSize], [margins, layout.margins]]) {
    if ([...select.options].some((option) => option.value === value)) select.value = value;
  }
  applyLayout();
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

function renderStamp(profile) {
  stampCompany.textContent = profile.company;
  stampLabel.textContent = profile.classification;
  pageStamp.style.setProperty("--profile-color", profile.color);
  pageStamp.classList.toggle("position-top", profile.position === "top");
  pageStamp.classList.toggle("position-bottom", profile.position === "bottom");
  paper.classList.toggle("stamp-top", profile.position === "top");
  paper.classList.toggle("stamp-bottom", profile.position === "bottom");
  paper.classList.toggle("branded", Boolean(profile.company || profile.classification || profile.logoDataUrl));
  profileColorValue.textContent = profile.color.toUpperCase();

  for (const image of [stampLogo, logoPreview]) {
    if (profile.logoDataUrl) image.src = profile.logoDataUrl;
    else image.removeAttribute("src");
    image.hidden = !profile.logoDataUrl;
  }
  noLogo.hidden = Boolean(profile.logoDataUrl);
  removeLogo.disabled = !profile.logoDataUrl;
}

function applyProfile(profile) {
  const normalized = { ...DEFAULT_PROFILE, ...profile };
  profileName.value = normalized.name;
  companyName.value = normalized.company;
  classification.value = normalized.classification;
  stampPosition.value = normalized.position;
  profileColor.value = normalized.color;
  logoDataUrl = normalized.logoDataUrl || "";
  renderStamp(normalized);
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
  // Only the stamp changes: rewriting the fields would interrupt typing.
  renderStamp(currentProfile());
  profileStatus.textContent = "Previewing unsaved changes";
}

function setProfilePanel(open) {
  profilePanel.hidden = !open;
  profileButton.setAttribute("aria-expanded", String(open));
}

async function readProfiles() {
  const { [PROFILES_KEY]: profiles } = await chrome.storage.local.get(PROFILES_KEY);
  return Array.isArray(profiles) ? profiles : [];
}

// Runs a storage change and reports failures, such as a full storage quota.
async function updateProfiles(change) {
  try {
    await change();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    profileStatus.textContent = /quota/i.test(message)
      ? "Not saved: storage is full. Use a smaller logo or delete a profile."
      : `Not saved: ${message}`;
  }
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

// Chrome suggests the document title as the PDF file name.
function updateDocumentTitle() {
  document.title = title.textContent.trim() || "Untitled page";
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
  const stored = await chrome.storage.session.get(key);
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
  for (const element of [title, byline, content]) {
    element.dir = capture.dir === "rtl" ? "rtl" : "ltr";
    if (capture.lang) element.lang = capture.lang;
  }
  updateDocumentTitle();
}

for (const control of [fontSize, pageSize, margins]) control.addEventListener("change", saveLayout);
fontSize.addEventListener("input", applyLayout);

for (const element of [title, byline, content]) {
  element.addEventListener("input", () => { edited = true; });
}
title.addEventListener("input", updateDocumentTitle);
window.addEventListener("beforeprint", () => {
  setRemoveMode(false);
  updateDocumentTitle();
});
window.addEventListener("beforeunload", (event) => {
  if (edited) event.preventDefault();
});

imagesButton.addEventListener("click", () => {
  imagesHidden = !imagesHidden;
  paper.classList.toggle("images-hidden", imagesHidden);
  imagesButton.textContent = imagesHidden ? "Show images" : "Hide images";
});

removeButton.addEventListener("click", () => setRemoveMode(!removeMode));

content.addEventListener("click", (event) => {
  if (!removeMode) return;
  event.preventDefault();
  const block = blockAt(event.target);
  if (block) removeBlock(block);
});
content.addEventListener("mouseover", (event) => {
  if (removeMode) markRemoveTarget(blockAt(event.target));
});
content.addEventListener("mouseleave", () => markRemoveTarget(null));
content.addEventListener("focusin", (event) => {
  if (removeMode) markRemoveTarget(blockAt(event.target));
});
content.addEventListener("keydown", (event) => {
  if (!removeMode || !["Enter", "Delete", "Backspace"].includes(event.key)) return;
  const block = blockAt(event.target);
  if (!block) return;
  event.preventDefault();
  const blocks = removableBlocks();
  const next = blocks[blocks.indexOf(block) + 1] || blocks[blocks.indexOf(block) - 1];
  removeBlock(block);
  next?.focus();
});

undoButton.addEventListener("click", undoRemove);

printButton.addEventListener("click", () => {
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
  if (!selected) {
    profileStatus.textContent = "Enter settings for a new profile";
    return;
  }
  updateProfiles(async () => {
    await chrome.storage.local.set({ [ACTIVE_PROFILE_KEY]: selected.name });
    profileStatus.textContent = `Loaded “${selected.name}”`;
  });
});

for (const control of [profileName, companyName, classification, stampPosition, profileColor]) {
  control.addEventListener("input", previewProfile);
  control.addEventListener("change", previewProfile);
}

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

saveProfile.addEventListener("click", () => updateProfiles(async () => {
  const profile = currentProfile();
  const sameName = (saved) => saved.name.toLocaleLowerCase() === profile.name.toLocaleLowerCase();
  // Read again, because another editor tab may have changed the profiles.
  const profiles = [...(await readProfiles()).filter((saved) => !sameName(saved)), profile]
    .sort((left, right) => left.name.localeCompare(right.name));
  await chrome.storage.local.set({ [PROFILES_KEY]: profiles, [ACTIVE_PROFILE_KEY]: profile.name });
  savedProfiles = profiles;
  renderProfileOptions(profile.name);
  applyProfile(profile);
  profileStatus.textContent = `Saved “${profile.name}”`;
}));

deleteProfile.addEventListener("click", () => {
  const name = profileSelect.value;
  if (!name || !window.confirm(`Delete the print profile “${name}”?`)) return;
  updateProfiles(async () => {
    const profiles = (await readProfiles()).filter((profile) => profile.name !== name);
    const next = profiles[0];
    await chrome.storage.local.set({ [PROFILES_KEY]: profiles, [ACTIVE_PROFILE_KEY]: next?.name || "" });
    savedProfiles = profiles;
    renderProfileOptions(next?.name || "");
    applyProfile(next || { ...DEFAULT_PROFILE, name: "New profile" });
    profileStatus.textContent = `Deleted “${name}”`;
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!profilePanel.hidden) {
      setProfilePanel(false);
      profileButton.focus();
    } else if (removeMode) {
      setRemoveMode(false);
    }
    return;
  }

  if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === "p") {
    event.preventDefault();
    printButton.click();
  }
  // Text fields and the document body keep the browser's own undo.
  const typing = event.target.isContentEditable || event.target.matches?.("input, select");
  if (key === "z" && !typing && history.length) {
    event.preventDefault();
    undoRemove();
  }
});

applyLayout();
Promise.all([loadLayout(), loadProfile(), loadCapture()])
  .catch((error) => showError(error instanceof Error ? error.message : String(error)));
