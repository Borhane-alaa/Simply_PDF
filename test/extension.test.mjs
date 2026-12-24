// Drives the real extension in Chromium. A temporary copy gets one extra host
// permission, because automation cannot perform the toolbar click that grants
// activeTab. The shipped manifest is not changed.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = resolve(import.meta.dirname, "..");
const temp = mkdtempSync(join(tmpdir(), "simply-pdf-"));
const extension = join(temp, "extension");
const requests = [];
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);
let server;
let origin;
let context;
let worker;

before(async () => {
  for (const file of ["background.js", "editor.html", "editor.css", "editor.js", "icons"]) {
    cpSync(join(root, file), join(extension, file), { recursive: true });
  }
  const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  manifest.host_permissions = ["http://127.0.0.1/*"];
  writeFileSync(join(extension, "manifest.json"), JSON.stringify(manifest));

  server = createServer((request, response) => {
    requests.push(request.url);
    if (request.url.endsWith(".png")) {
      response.setHeader("content-type", "image/png");
      response.end(PNG);
      return;
    }
    try {
      const body = readFileSync(join(root, "test/fixtures", `${request.url.slice(1)}.html`));
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.end(body);
    } catch {
      response.statusCode = 404;
      response.end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${server.address().port}`;

  context = await chromium.launchPersistentContext(join(temp, "profile"), {
    channel: "chromium",
    viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
});

after(async () => {
  await context?.close();
  server?.close();
  rmSync(temp, { recursive: true, force: true });
});

async function capture(fixture) {
  const page = await context.newPage();
  await page.goto(`${origin}/${fixture}`);
  const opened = context.waitForEvent("page");
  await worker.evaluate(async (url) => {
    const tab = (await chrome.tabs.query({})).find((item) => item.url === url);
    chrome.action.onClicked.dispatch(tab);
  }, page.url());
  const editor = await opened;
  await editor.waitForLoadState();
  await editor.waitForFunction(() =>
    document.querySelector("#title").textContent || !document.querySelector("#notice").hidden);
  await page.close();
  return editor;
}

const storage = (area) => worker.evaluate((name) => chrome.storage[name].get(null), area);

test("extracts readable content and drops clutter", async () => {
  const editor = await capture("article");
  const text = await editor.locator("#content").textContent();
  for (const expected of ["First paragraph", "Second paragraph", "Third paragraph", "Folded detail"]) {
    assert.ok(text.includes(expected), `missing ${expected}`);
  }
  for (const clutter of ["NAVTEXT", "ASIDETEXT", "FOOTERTEXT", "SCRIPTTEXT", "CSSHIDDEN", "SRONLY"]) {
    assert.ok(!text.includes(clutter), `kept ${clutter}`);
  }
  assert.equal(await editor.locator("#title").textContent(), "Harbour Lights");
  assert.equal(await editor.locator("#content h1").count(), 0, "title is repeated in the body");
  assert.equal(await editor.locator("#byline").textContent(), "By Sam Rivers");
  assert.equal(await editor.locator("#sourceUrl").getAttribute("href"), `${origin}/canonical-article`);
  await editor.close();
});

test("resolves lazy images, keeps inline images, drops trackers", async () => {
  const editor = await capture("article");
  assert.equal(await editor.locator("#content img[alt=lazy]").getAttribute("src"), `${origin}/photo.png`);
  assert.match(await editor.locator("#content img[alt=inline]").getAttribute("src"), /^data:image\/png/);
  assert.equal(await editor.locator("#content img[alt=tracker]").count(), 0);
  await editor.close();
});

test("does not carry active markup into the extension page", async () => {
  requests.length = 0;
  const editor = await capture("article");
  await editor.waitForTimeout(1500);
  assert.match(editor.url(), /^chrome-extension:/, "captured markup navigated the editor");
  assert.equal(await editor.locator("#content :is(link, meta, script, style, iframe)").count(), 0);
  assert.equal(await editor.locator("#content :is([onclick], [style], [href^='javascript:'])").count(), 0);
  assert.equal(requests.filter((url) => url === "/evil.css").length, 1, "only the page itself may load it");
  await editor.close();
});

test("captures pages wrapped in a form, with their text direction", async () => {
  const editor = await capture("form-wrapped");
  const text = await editor.locator("#content").textContent();
  assert.ok(text.includes("FORMTEXT"));
  assert.equal(await editor.locator("#content input").count(), 0);
  assert.equal(await editor.locator("#content p").first().evaluate((p) => getComputedStyle(p).direction), "rtl");
  assert.equal(await editor.locator("#title").textContent(), "صفحة");
  await editor.close();
});

test("captures every message of a thread", async () => {
  const editor = await capture("thread");
  const text = await editor.locator("#content").textContent();
  for (const message of ["MESSAGEONE", "MESSAGETWO", "MESSAGETHREE"]) assert.ok(text.includes(message), message);
  await editor.close();
});

test("explains pages without readable content", async () => {
  const editor = await capture("empty");
  assert.match(await editor.locator("#notice").textContent(), /could not be captured/);
  assert.ok(await editor.locator("#print").isDisabled());
  await editor.close();
});

test("keeps captures in memory, survives reload, and cleans up on close", async () => {
  const editor = await capture("article");
  assert.ok(!Object.keys(await storage("local")).some((key) => key.startsWith("capture:")));
  await editor.reload();
  await editor.waitForFunction(() => document.querySelector("#title").textContent);
  assert.equal(await editor.locator("#title").textContent(), "Harbour Lights");
  await editor.close();
  await assert.doesNotReject(async () => {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      if (Object.keys(await storage("session")).length === 0) return;
      await new Promise((done) => setTimeout(done, 100));
    }
    throw new Error("capture was not removed");
  });
});

test("removes one block at a time and undo keeps later typing", async () => {
  const editor = await capture("article");
  const paragraphs = await editor.locator("#content p").count();
  await editor.click("#removeMode");
  await editor.getByText("First paragraph").click();
  assert.equal(await editor.locator("#content p").count(), paragraphs - 1);
  await editor.click("#removeMode");
  await editor.getByText("Second paragraph").click();
  await editor.keyboard.press("End");
  await editor.keyboard.type("TYPED");
  await editor.click("#undo");
  const text = await editor.locator("#content").textContent();
  assert.ok(text.includes("First paragraph"), "block was not restored");
  assert.ok(text.includes("TYPED"), "typed text was lost");
  assert.ok(text.indexOf("First paragraph") < text.indexOf("Second paragraph"), "wrong position");
  await editor.close({ runBeforeUnload: false });
});

test("removes blocks from the keyboard", async () => {
  const editor = await capture("article");
  await editor.click("#removeMode");
  await editor.locator("#content p").first().focus();
  await editor.keyboard.press("Delete");
  assert.ok(!(await editor.locator("#content").textContent()).includes("First paragraph"));
  await editor.keyboard.press("Control+z");
  assert.ok((await editor.locator("#content").textContent()).includes("First paragraph"));
  await editor.click("#removeMode");
  assert.equal(await editor.locator("#content [tabindex]").count(), 0);
  await editor.close();
});

test("saves, reapplies, switches, and deletes print profiles", async () => {
  let editor = await capture("article");
  editor.on("dialog", (dialog) => dialog.accept());
  const save = async (name, company, label) => {
    await editor.click("#resetProfile");
    await editor.fill("#profileName", "");
    await editor.locator("#profileName").pressSequentially(name);
    await editor.locator("#companyName").pressSequentially(company);
    await editor.locator("#classification").pressSequentially(label);
    await editor.click("#saveProfile");
    await editor.getByText(`Saved “${name}”`).waitFor();
  };
  await editor.click("#profileButton");
  await save("Legal team", "Acme Corporation", "internal use only");
  assert.equal(await editor.locator("#stampCompany").textContent(), "Acme Corporation");
  assert.equal(await editor.locator("#stampLabel").textContent(), "INTERNAL USE ONLY");
  await save("Second", "Other Company", "draft");
  await editor.selectOption("#profileSelect", "Legal team");
  await editor.getByText("Loaded “Legal team”").waitFor();
  await editor.close();

  editor = await capture("article");
  editor.on("dialog", (dialog) => dialog.accept());
  assert.equal(await editor.locator("#stampCompany").textContent(), "Acme Corporation", "last used profile");
  await editor.click("#profileButton");
  await editor.click("#deleteProfile");
  await editor.getByText("Deleted “Legal team”").waitFor();
  assert.deepEqual((await storage("local")).simplyPdfPrintProfiles.map((item) => item.name), ["Second"]);
  await editor.keyboard.press("Escape");
  assert.ok(await editor.locator("#profilePanel").isHidden());
  await editor.close();
});

test("remembers layout choices", async () => {
  let editor = await capture("article");
  await editor.selectOption("#pageSize", "a4");
  await editor.selectOption("#margins", "wide");
  await editor.locator("#fontSize").fill("20");
  await editor.waitForTimeout(400);
  await editor.close();
  editor = await capture("article");
  await editor.waitForFunction(() => document.querySelector("#pageSize").value === "a4");
  assert.equal(await editor.locator("#margins").inputValue(), "wide");
  assert.equal(await editor.locator("#content").evaluate((node) => node.style.fontSize), "20px");
  await editor.close();
});

test("names the PDF after the edited title", async () => {
  const editor = await capture("article");
  await editor.locator("#title").fill("Quarterly report");
  await editor.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  assert.equal(await editor.title(), "Quarterly report");
  await editor.close();
});

test("reserves room for the stamp on every printed page", async () => {
  const editor = await capture("article");
  await editor.click("#profileButton");
  await editor.fill("#companyName", "Acme Corporation");
  await editor.emulateMedia({ media: "print" });
  // Chrome moves elements outside the page area onto a neighbouring page, so
  // the stamp has to stay inside it, within the gap that repeats on each page.
  for (const [position, group] of [["top", "head"], ["bottom", "foot"]]) {
    await editor.locator("#stampPosition").evaluate((select, value) => {
      select.value = value;
      select.dispatchEvent(new Event("change"));
    }, position);
    const layout = await editor.evaluate(([side, name]) => {
      const stamp = getComputedStyle(document.querySelector("#pageStamp"));
      const row = document.querySelector(`.print-${name}`);
      return {
        fixed: stamp.position,
        offset: stamp[side],
        stamp: document.querySelector("#pageStamp").offsetHeight,
        gap: row.firstElementChild.offsetHeight,
        display: getComputedStyle(row).display
      };
    }, [position, group]);
    assert.equal(layout.fixed, "fixed");
    assert.equal(layout.offset, "0px");
    assert.ok(layout.gap > layout.stamp, `${layout.gap}px gap for a ${layout.stamp}px stamp`);
    assert.equal(layout.display, position === "top" ? "table-header-group" : "table-footer-group");
  }
  await editor.close();
});
