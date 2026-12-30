// Cuts the render of serving-table.pipe to the table and writes the files the site uses.
//   node scripts/serving-table-pack.mjs table.png
// The cut is measured from the middle of the table top, so .served-table in menu.css can place it exactly.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const FRAME = 2.1; // metres across the render, as in the .pipe
const side = 0.66, above = 0.42, below = 1.0; // metres kept round the middle of the top

const { width } = await sharp(process.argv[2]).metadata();
const px = (m) => Math.round((m * width) / FRAME);
mkdirSync("public/table", { recursive: true });
for (const [name, w] of [["table", 1256], ["table-small", 720]]) {
  await sharp(process.argv[2])
    .extract({ left: width / 2 - px(side), top: width / 2 - px(above), width: px(side) * 2, height: px(above) + px(below) })
    .resize({ width: w })
    .webp({ quality: 84, alphaQuality: 90 })
    .toFile(`public/table/${name}.webp`);
}
