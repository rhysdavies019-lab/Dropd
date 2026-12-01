// Copies the site's photo slots into the ads project. Run after you replace the photos: npm run sync
import { cpSync, mkdirSync } from "fs";
for (const dir of ["prizes", "giveaway", "shop"]) {
  mkdirSync(`public/${dir}`, { recursive: true });
  cpSync(`../public/${dir}`, `public/${dir}`, { recursive: true });
}
console.log("Synced photos from ../public");
