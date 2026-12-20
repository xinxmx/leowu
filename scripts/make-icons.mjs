import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = process.argv[2];
if (!SRC) throw new Error("usage: node scripts/make-icons.mjs <source image>");

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const N = W * H;

// Background = near-white pixels connected to the image border.
const isWhite = (i) => {
  const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
  return Math.min(r, g, b) >= 225 && Math.max(r, g, b) - Math.min(r, g, b) <= 18;
};
const bg = new Uint8Array(N);
const stack = [];
for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
while (stack.length) {
  const i = stack.pop();
  if (bg[i] || !isWhite(i)) continue;
  bg[i] = 1;
  const x = i % W, y = (i / W) | 0;
  if (x > 0) stack.push(i - 1);
  if (x < W - 1) stack.push(i + 1);
  if (y > 0) stack.push(i - W);
  if (y < H - 1) stack.push(i + W);
}

// Distance (in px) from each pixel to the nearest background pixel, capped.
const CAP = 4;
const dist = new Float32Array(N).fill(CAP);
for (let i = 0; i < N; i++) if (bg[i]) dist[i] = 0;
for (let pass = 0; pass < CAP; pass++) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (dist[i] === 0) continue;
    let best = dist[i];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const d = dist[ny * W + nx] + Math.hypot(dx, dy);
      if (d < best) best = d;
    }
    dist[i] = best;
  }
}

const out = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  let r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
  let a = 255;
  if (bg[i]) {
    a = 0;
  } else if (dist[i] < 2.5) {
    // Edge band: estimate coverage from how far the pixel is from white,
    // then remove the white contribution so no pale fringe remains.
    const m = Math.min(r, g, b);
    a = Math.round(Math.max(0, Math.min(1, (255 - m) / (255 - 150))) * 255);
    if (dist[i] > 1.6) a = Math.max(a, 200);
    if (a > 0 && a < 255) {
      const af = a / 255;
      r = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - af)) / af)));
      g = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - af)) / af)));
      b = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - af)) / af)));
    }
  }
  out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = a;
}

const cutout = await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
  .png()
  .toBuffer();

async function icon(size, file) {
  const inner = Math.round(size * 0.96);
  const berry = await sharp(cutout).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: berry, gravity: "centre" }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(ROOT, file));
}

await icon(180, "apple-touch-icon.png");
await icon(192, "icon-192.png");
await icon(32, "favicon-32.png");
console.log("icons written");
