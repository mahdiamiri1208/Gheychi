import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const assetPath = (name) =>
  fileURLToPath(new URL(`../public/brand/${name}`, import.meta.url));
const scissors = await readFile(assetPath("scissors.svg"));
await sharp(scissors).resize(192, 192).png().toFile(assetPath("icon-192.png"));
await sharp(scissors).resize(512, 512).png().toFile(assetPath("icon-512.png"));

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#0F0D3A"/>
  <text x="600" y="320" text-anchor="middle" font-family="Arial" font-size="128" fill="#D8AE86">Gheychi</text>
  <text x="600" y="410" text-anchor="middle" font-family="Arial" font-size="48" fill="#E4E5FA">رزرو نوبت آرایشگر</text>
</svg>`;
await sharp(Buffer.from(og)).png().toFile(assetPath("og.png"));

console.log("Generated PNG app icons and OG image.");
