// Generates clearly-labelled PHOTO SLOT placeholders. Replace each file with your own photo, same filename.
import sharp from "sharp";
import { mkdirSync, existsSync } from "fs";
import path from "path";

const slots = [
  ["public/prizes/shell-1.jpg", 1600, 2000, "dark"],
  ["public/prizes/shell-2.jpg", 1600, 2000, "light"],
  ["public/prizes/shell-3.jpg", 1600, 2000, "light"],
  ["public/prizes/shell-4.jpg", 1600, 2000, "light"],
  ["public/prizes/shell-5.jpg", 1600, 2000, "light"],
  ["public/prizes/stockx-shell.png", 1200, 900, "light"],
  ["public/giveaway/slides-1.jpg", 1600, 1600, "light"],
  ["public/giveaway/slides-2.jpg", 1600, 1600, "light"],
  ["public/giveaway/slides-3.jpg", 1600, 1600, "light"],
  ["public/shop/yeezy-slide-black-1.jpg", 1600, 1600, "light"],
  ["public/shop/yeezy-slide-black-2.jpg", 1600, 1600, "light"],
  ["public/shop/yeezy-slide-cream-1.jpg", 1600, 1600, "light"],
  ["public/shop/yeezy-slide-cream-2.jpg", 1600, 1600, "light"],
  ["public/shop/mm6-hoodie-navy-1.jpg", 1600, 2000, "light"],
  ["public/shop/mm6-hoodie-black-1.jpg", 1600, 2000, "light"],
];

const force = process.argv.includes("--force");
for (const [file, w, h, tone] of slots) {
  if (existsSync(file) && !force) continue;
  mkdirSync(path.dirname(file), { recursive: true });
  const bg = tone === "dark" ? "#1b1b1b" : "#f2f2f0";
  const fg = tone === "dark" ? "#8a8a8a" : "#9a9a9a";
  const name = path.basename(file);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <rect width="100%" height="100%" fill="${bg}"/>
  <rect x="40" y="40" width="${w - 80}" height="${h - 80}" fill="none" stroke="${fg}" stroke-width="4" stroke-dasharray="18 14"/>
  <text x="50%" y="47%" fill="${fg}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${Math.round(w / 22)}" text-anchor="middle" letter-spacing="6">PHOTO SLOT</text>
  <text x="50%" y="53%" fill="${fg}" font-family="Arial, Helvetica, sans-serif" font-size="${Math.round(w / 30)}" text-anchor="middle">${name}</text>
  <text x="50%" y="58%" fill="${fg}" font-family="Arial, Helvetica, sans-serif" font-size="${Math.round(w / 44)}" text-anchor="middle">Replace with your own photo — same filename</text>
</svg>`;
  const img = sharp(Buffer.from(svg));
  await (file.endsWith(".png") ? img.png() : img.jpeg({ quality: 70 })).toFile(file);
  console.log("wrote", file);
}
