// The lounge's renders, as the files the page loads.
//   node scripts/lounge-pack.mjs WORK_DIR     holds night.png, night-tall.png and counter.png
import sharp from "sharp";

const dir = process.argv[2];
const pack = (from, to, width, quality = 80) =>
  sharp(`${dir}/${from}.png`).resize({ width }).webp({ quality, smartSubsample: true }).toFile(`public/lounge/${to}.webp`);

const files = await Promise.all([
  pack("night", "night", 2000),
  pack("night", "night-1200", 1200),
  pack("night-tall", "night-tall", 900),
  // Smooth and dark, so it shows bands sooner than the others.
  pack("counter", "counter", 2000, 90),
]);
console.log(files.map((f) => `${f.width}x${f.height} ${Math.round(f.size / 1024)} KB`).join("\n"));
