import type { Source } from "@/sanity/lib/image";

/** Pictures that stand in until the hotel puts its own in the Studio. */
const local = (path: string, widths: number[], height: number): Source => ({
  src: `${path}-${widths.at(-1)}.webp`,
  srcSet: widths.map((w) => `${path}-${w}.webp ${w}w`).join(", "),
  width: widths.at(-1),
  height,
});

/** Washed, pressed and folded shirts, made by scripts/laundry-stack.py. */
export const LAUNDRY_LOCAL = local("/laundry/pressed", [640, 1024, 1600, 2000], 1040);

/** The restaurant menu's own fried rice with beef, seen from above, so its plate fills a round frame. */
export const RICE_LOCAL = local("/menu/fried-rice-and-beef", [240, 400, 640, 960], 960);

/** A red 2005 Corolla outside a stone-walled residence at dusk. A generated picture, not one of the hotel's cars. */
export const CAR_LOCAL = local("/car/corolla", [640, 1024, 1860], 864);
