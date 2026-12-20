const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

fs.mkdirSync("dist/assets", { recursive: true });
fs.mkdirSync("dist/data", { recursive: true });
fs.copyFileSync("index.html", "dist/index.html");
for (const icon of ["favicon-32.png", "icon-192.png", "apple-touch-icon.png"]) {
  fs.copyFileSync(icon, path.join("dist", icon));
}
if (fs.existsSync("data/archive.json")) {
  fs.copyFileSync("data/archive.json", "dist/data/archive.json");
}
const mediaDir = path.join("data", "media");
if (fs.existsSync(mediaDir)) {
  fs.mkdirSync(path.join("dist", "data", "media"), { recursive: true });
  for (const f of fs.readdirSync(mediaDir)) {
    fs.copyFileSync(path.join(mediaDir, f), path.join("dist", "data", "media", f));
  }
}
for (const f of fs.readdirSync("assets-b64")) {
  const out = path.join("dist/assets", f.replace(/\.b64$/, ""));
  fs.writeFileSync(out, Buffer.from(fs.readFileSync(path.join("assets-b64", f), "utf8").trim(), "base64"));
}
const patch = spawnSync(process.execPath, ["scripts/patch-home.mjs"], { stdio: "inherit" });
if (patch.status) process.exit(patch.status);
console.log("decoded", fs.readdirSync("dist/assets").length, "files");
