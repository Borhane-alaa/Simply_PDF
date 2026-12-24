import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const requiredFiles = [
  "manifest.json",
  "background.js",
  "editor.html",
  "editor.css",
  "editor.js",
  "README.md",
  "PRIVACY.md",
  "LICENSE",
  "icons/icon-16.png",
  "icons/icon-32.png",
  "icons/icon-48.png",
  "icons/icon-128.png"
];

for (const file of requiredFiles) {
  if (!existsSync(resolve(root, file))) {
    throw new Error(`Missing required file: ${file}`);
  }
}

for (const file of ["background.js", "editor.js", "scripts/validate.mjs", "scripts/package.mjs"]) {
  execFileSync(process.execPath, ["--check", resolve(root, file)], { stdio: "inherit" });
}

const manifest = JSON.parse(readFileSync(resolve(root, "manifest.json"), "utf8"));
if (manifest.manifest_version !== 3) throw new Error("manifest.json must use Manifest V3");
if (manifest.name !== "Simply PDF") throw new Error("Unexpected extension name");
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) throw new Error("Version must use x.y.z format");

const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
if (packageJson.version !== manifest.version) {
  throw new Error("package.json and manifest.json versions must match");
}
const csp = manifest.content_security_policy?.extension_pages || "";
if (!csp.includes("default-src 'none'") || !csp.includes("script-src 'self';")) {
  throw new Error("The extension page content security policy must stay restrictive");
}

const permissions = [...manifest.permissions].sort();
const expectedPermissions = ["activeTab", "scripting", "storage"].sort();
if (JSON.stringify(permissions) !== JSON.stringify(expectedPermissions)) {
  throw new Error(`Unexpected permissions: ${permissions.join(", ")}`);
}
if (manifest.host_permissions?.length) throw new Error("MVP must not request host permissions");

const html = readFileSync(resolve(root, "editor.html"), "utf8");
const editor = readFileSync(resolve(root, "editor.js"), "utf8");
if (/<script[^>]+src=["']https?:/i.test(html)) throw new Error("Remote scripts are not allowed");

const dynamicIds = new Set(["dynamicPrintStyle"]);
const selectorIds = [...editor.matchAll(/querySelector\("#([A-Za-z][\w-]*)"\)/g)]
  .map((match) => match[1]);
const missingIds = selectorIds.filter(
  (id) => !dynamicIds.has(id) && !html.includes(`id="${id}"`)
);
if (missingIds.length) throw new Error(`Missing editor elements: ${missingIds.join(", ")}`);

for (const [size, iconPath] of Object.entries(manifest.icons)) {
  const png = readFileSync(resolve(root, iconPath));
  const signature = png.subarray(0, 8).toString("hex");
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (signature !== "89504e470d0a1a0a" || width !== Number(size) || height !== Number(size)) {
    throw new Error(`${iconPath} must be a ${size}x${size} PNG`);
  }
}

console.log(
  `Validated Simply PDF ${manifest.version}: ${requiredFiles.length} required files, ` +
  `${selectorIds.length - dynamicIds.size} editor bindings, minimal permissions.`
);
