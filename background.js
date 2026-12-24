chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPrintablePage
    });

    const capture = injection?.result;
    if (!capture?.html) throw new Error("No readable content was found.");

    // Session storage is held in memory and is never written to disk.
    const key = `capture:${crypto.randomUUID()}`;
    await chrome.storage.session.set({ [key]: capture });
    const editor = await chrome.tabs.create({
      url: chrome.runtime.getURL(`editor.html?id=${encodeURIComponent(key.slice("capture:".length))}`)
    });
    await chrome.storage.session.set({ [`tab:${editor.id}`]: key });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await chrome.tabs.create({
      url: chrome.runtime.getURL(`editor.html?error=${encodeURIComponent(message)}`)
    });
  }
});

// A capture lives as long as its editor tab, so reloading that tab still works.
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const tabKey = `tab:${tabId}`;
  const { [tabKey]: captureKey } = await chrome.storage.session.get(tabKey);
  if (captureKey) await chrome.storage.session.remove([tabKey, captureKey]);
});

// Injected into the page, so it must not reference anything outside itself.
function extractPrintablePage() {
  if (!document.body) return null;

  const unsafeSelector = [
    "script", "style", "noscript", "template", "link", "meta", "base", "title",
    "svg", "canvas", "video", "audio", "iframe", "frame", "frameset", "object",
    "embed", "dialog", "map", "button", "input", "select", "textarea"
  ].join(",");
  const noiseSelector = [
    "form", "nav", "aside", "footer", "[role='navigation']", "[role='complementary']",
    "[aria-hidden='true']", ".advertisement", ".advert", ".ads", ".social-share",
    ".share-buttons", ".cookie", ".newsletter", ".popup", ".modal", ".comments", "#comments"
  ].join(",");
  const keptAttributes = new Set([
    "href", "src", "alt", "title", "width", "height", "colspan", "rowspan", "scope",
    "dir", "lang", "start", "reversed", "value", "datetime", "open",
    "display", "mathvariant", "stretchy", "columnalign"
  ]);

  const clean = (value) => (value || "").replace(/\s+/g, " ").trim();
  const safeUrl = (value, pattern) => {
    try {
      const url = new URL(value, document.baseURI).href;
      return pattern.test(url) ? url : "";
    } catch {
      return "";
    }
  };

  const isHidden = (element) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return true;
    // Text kept only for screen readers is usually clipped to a single pixel.
    if (style.position !== "absolute" || style.overflow === "visible") return false;
    const { width, height } = element.getBoundingClientRect();
    return width <= 1 && height <= 1;
  };

  const elements = [...document.body.querySelectorAll("*")];
  const skipped = new Set(
    elements.filter((element) => element.matches(unsafeSelector) || isHidden(element))
  );

  // Adds up readable text for each element. Link text is ignored so that menus
  // and lists of related stories do not look like content.
  const weigh = () => {
    const weights = new Map();
    const visit = (node, linked) => {
      let total = 0;
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          if (!linked) total += clean(child.data).length;
        } else if (child.nodeType === Node.ELEMENT_NODE && !skipped.has(child)) {
          total += visit(child, linked || child.localName === "a");
        }
      }
      weights.set(node, total);
      return total;
    };
    visit(document.body, false);
    return weights;
  };

  // Some sites wrap everything in a form or a ".modal", so an element holding
  // most of the page is content whatever its name suggests.
  const everything = weigh();
  const bodyWeight = everything.get(document.body);
  for (const element of elements) {
    if (element.matches(noiseSelector) && (everything.get(element) || 0) <= bodyWeight / 2) {
      skipped.add(element);
    }
  }

  const weights = weigh();
  const total = weights.get(document.body);
  const heaviest = (selector) => [...document.querySelectorAll(selector)]
    .filter((node) => (weights.get(node) || 0) > total / 2)
    .sort((left, right) => weights.get(right) - weights.get(left))[0];

  let source = heaviest("article") || heaviest("main, [role='main']");
  if (!source) {
    source = document.body;
    for (;;) {
      const next = [...source.children].find((child) =>
        child.matches("div, section, form, center") && weights.get(child) >= total * 0.85);
      if (!next) break;
      source = next;
    }
  }

  // An inert document does not load images or run custom elements while cleaning.
  const inert = document.implementation.createHTMLDocument("");
  const content = inert.importNode(source, true);
  const originals = [...source.querySelectorAll("*")];
  const copies = [...content.querySelectorAll("*")];

  originals.forEach((original, index) => {
    const copy = copies[index];
    if (skipped.has(original)) {
      copy.remove();
      return;
    }

    let imageUrl = "";
    if (original.localName === "img") {
      const { width, height } = original.getBoundingClientRect();
      const declared = [original.getAttribute("width"), original.getAttribute("height")];
      const isTracker = declared.some((size) => size !== null && Number(size) <= 1) ||
        (original.complete && original.naturalWidth > 0 && width > 0 && width <= 1 && height <= 1);
      const lazy = ["data-src", "data-original", "data-lazy-src"]
        .map((name) => original.getAttribute(name)).find(Boolean);
      const pattern = /^(https?:|data:image\/(png|jpe?g|gif|webp|avif|svg\+xml)[;,])/i;
      imageUrl = isTracker ? "" : safeUrl(lazy || original.currentSrc || original.src, pattern);
      if (!imageUrl) {
        copy.remove();
        return;
      }
    }

    for (const { name } of [...copy.attributes]) {
      if (!keptAttributes.has(name)) copy.removeAttribute(name);
    }
    if (imageUrl) {
      copy.setAttribute("src", imageUrl);
    } else {
      copy.removeAttribute("src");
    }
    if (copy.hasAttribute("href")) {
      const href = safeUrl(copy.getAttribute("href"), /^(https?|mailto):/i);
      if (href) copy.setAttribute("href", href);
      else copy.removeAttribute("href");
    }
    if (copy.localName === "details") copy.setAttribute("open", "");
  });
  content.querySelectorAll("source").forEach((node) => node.remove());
  content.querySelectorAll("picture, form").forEach((node) => node.replaceWith(...node.childNodes));

  // The first page heading is often the site name, so prefer the article's own.
  const visibleHeading = (scope) =>
    [...scope.querySelectorAll("h1")].find((node) => !skipped.has(node) && clean(node.innerText));
  const pageHeading = visibleHeading(document);
  const heading = visibleHeading(source) ||
    (pageHeading && clean(document.title).startsWith(clean(pageHeading.innerText)) ? pageHeading : null);
  const title = clean(heading?.innerText) || clean(document.title) || "Untitled page";

  // The editor shows the title and byline itself.
  const findByline = (scope, selector) => [...scope.querySelectorAll(selector)].find((node) => {
    const text = clean(node.innerText);
    return text && text.length <= 300 && !skipped.has(node);
  });
  const byline = findByline(source, "[rel='author'], .byline, [class*='author']") ||
    findByline(document, "[rel='author'], .byline");
  const bylineText = clean(byline?.innerText) ||
    clean(document.querySelector("meta[name='author']")?.content).slice(0, 300);
  const repeatedHeading = [...content.querySelectorAll("h1")]
    .find((node) => clean(node.textContent) === clean(heading?.textContent));
  repeatedHeading?.remove();
  if (byline && source.contains(byline)) {
    const copy = copies[originals.indexOf(byline)];
    if (!copy?.querySelector("p, img")) copy?.remove();
  }

  const hasContent = clean(content.textContent) || content.querySelector("img");
  const canonical = document.querySelector("link[rel='canonical']")?.getAttribute("href");

  return {
    title,
    byline: bylineText,
    sourceUrl: (canonical && safeUrl(canonical, /^https?:/i)) || location.href,
    capturedAt: new Date().toISOString(),
    lang: source.closest("[lang]")?.lang || "",
    dir: getComputedStyle(source).direction,
    html: hasContent ? content.innerHTML : ""
  };
}
