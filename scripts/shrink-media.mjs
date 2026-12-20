import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_SIDE = 1600;

let sharpModule;
async function loadSharp() {
  if (sharpModule === undefined) {
    try {
      sharpModule = (await import("sharp")).default;
    } catch {
      sharpModule = null;
      console.warn("sharp not installed; images are kept at original size");
    }
  }
  return sharpModule;
}

export async function shrinkImage(buf, ext) {
  const sharp = await loadSharp();
  if (!sharp || ext === "gif") return buf;
  const img = sharp(buf, { failOn: "none" })
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true });
  let out;
  if (ext === "png") out = await img.png({ compressionLevel: 9, palette: true }).toBuffer();
  else if (ext === "webp") out = await img.webp({ quality: 80 }).toBuffer();
  else out = await img.jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  return out.length < buf.length ? out : buf;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "media");
  let before = 0;
  let after = 0;
  for (const name of fs.readdirSync(dir)) {
    const ext = path.extname(name).slice(1).toLowerCase();
    if (!/^(jpe?g|png|webp)$/.test(ext)) continue;
    const file = path.join(dir, name);
    const buf = fs.readFileSync(file);
    const out = await shrinkImage(buf, ext);
    before += buf.length;
    after += out.length;
    if (out !== buf) fs.writeFileSync(file, out);
  }
  console.log(`media ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
}
