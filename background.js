chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPrintablePage
    });

    if (!result) throw new Error("The page did not return any printable content.");

    const captureId = crypto.randomUUID();
    await chrome.storage.local.set({ [`capture:${captureId}`]: result });
    await chrome.tabs.create({
      url: chrome.runtime.getURL(`editor.html?id=${encodeURIComponent(captureId)}`)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await chrome.tabs.create({
      url: chrome.runtime.getURL(`editor.html?error=${encodeURIComponent(message)}`)
    });
  }
});

function extractPrintablePage() {
  const absoluteUrl = (value) => {
    try {
      return new URL(value, document.baseURI).href;
    } catch {
      return "";
    }
  };

  const noiseSelector = [
    "script", "style", "noscript", "template", "svg", "canvas", "video", "audio",
    "iframe", "object", "embed", "form", "button", "input", "select", "textarea",
    "nav", "aside", "footer", "[role='navigation']", "[role='complementary']",
    "[aria-hidden='true']", "[hidden]", ".advertisement", ".advert", ".ads",
    ".social-share", ".share-buttons", ".cookie", ".newsletter", ".popup",
    ".modal", ".comments", "#comments"
  ].join(",");

  const candidates = [...document.querySelectorAll("article, main, [role='main'], section, div")];
  const score = (node) => {
    const text = node.innerText?.trim() || "";
    if (text.length < 160) return -1;
    const paragraphs = node.querySelectorAll("p").length;
    const headings = node.querySelectorAll("h1, h2, h3").length;
    const links = [...node.querySelectorAll("a")]
      .reduce((total, link) => total + (link.innerText?.length || 0), 0);
    const linkDensity = links / Math.max(text.length, 1);
    return text.length + paragraphs * 180 + headings * 80 - linkDensity * text.length * 1.5;
  };

  let source = document.querySelector("article");
  if (!source || (source.innerText?.length || 0) < 300) {
    source = candidates.reduce(
      (best, node) => score(node) > score(best) ? node : best,
      document.querySelector("main") || document.body
    );
  }

  const content = source.cloneNode(true);
  content.querySelectorAll(noiseSelector).forEach((node) => node.remove());

  content.querySelectorAll("*").forEach((element) => {
    [...element.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      if (name.startsWith("on") || name === "style" || name === "class" || name === "id") {
        element.removeAttribute(attribute.name);
      }
    });

    if (element.hasAttribute("href")) {
      const href = absoluteUrl(element.getAttribute("href"));
      if (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:")) {
        element.setAttribute("href", href);
      } else {
        element.removeAttribute("href");
      }
    }

    for (const name of ["src", "poster"]) {
      if (!element.hasAttribute(name)) continue;
      const url = absoluteUrl(element.getAttribute(name));
      if (url.startsWith("http://") || url.startsWith("https://")) {
        element.setAttribute(name, url);
      } else {
        element.removeAttribute(name);
      }
    }

    for (const name of ["srcset", "sizes", "loading", "decoding"]) {
      element.removeAttribute(name);
    }
  });

  content.querySelectorAll("picture").forEach((picture) => {
    const image = picture.querySelector("img");
    if (image) picture.replaceWith(image);
  });
  content.querySelectorAll("source").forEach((node) => node.remove());

  const pageTitle = document.querySelector("h1")?.innerText?.trim() || document.title || "Untitled page";
  const byline = document.querySelector("[rel='author'], .byline, [class*='author']")?.textContent?.trim() || "";
  const canonical = document.querySelector("link[rel='canonical']")?.href || location.href;

  return {
    title: pageTitle,
    byline: byline.slice(0, 300),
    sourceUrl: canonical,
    capturedAt: new Date().toISOString(),
    html: content.innerHTML
  };
}
