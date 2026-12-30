import { imageUrl, type Source } from "@/sanity/lib/image";
import type { MenuItem } from "@/sanity/lib/types";

/**
 * Pictures for the menu, matched on the item's name exactly as it is spelled in
 * the Studio. They only fill in until the hotel adds its own photo there, which
 * always wins. A dish the Studio adds or renames shows without a picture until
 * it is listed here.
 */
const MODELLED: Record<string, string> = {
  "Jollof Rice with Chicken": "jollof-rice-and-chicken",
  "Catfish Pepper Soup": "catfish-pepper-soup",
  "Pounded Yam with Ogbono/Okro/Egusi & Beef": "pounded-yam-and-egusi",
  "Fried Rice with Beef": "fried-rice-and-beef",
  "Pap served with bread/beans cake": "akara-and-pap",
  "Goat Meat Pepper Soup": "goat-meat-pepper-soup",
  "Beef Pasta": "jollof-spaghetti",
  "Pounded Yam with Veg/Afang/Oha/Bitter Leaf & Beef": "tuwo-shinkafa-and-miyan-kuka",
  "White Rice with Beef": "white-rice-and-stew",
};

/** The rest of the menu, plated by scripts/menu-plates.py on the same slate. */
const PLATED: Record<string, string> = {
  "Ofada Rice": "ofada-rice",
  "Chicken Pepper Soup": "chicken-pepper-soup",
  "Crocker Fish Pepper Soup": "croaker-pepper-soup",
  "Cow Head Pepper Soup": "cow-head-pepper-soup",
  "Cow Tail Pepper Soup": "cow-tail-pepper-soup",
  "Pepper Chicken": "pepper-chicken",
  "Kayanchikin (Offals)": "kayanchikin",
  "Peppered Gizzard": "peppered-gizzard",
  "Isi-Ewu": "isi-ewu",
  "Nkwobi (Ekubi)": "nkwobi",
  "Abacha With Fish": "abacha",
  "Coffee/Tea with milk & choice": "tea-and-milk",
  "Coffee/Tea served with bread": "tea-and-bread",
  "Coffee/Tea/Custard/Oat served with beans cake": "custard-and-akara",
  "Coffee/Tea served with toasted bread": "tea-and-toast",
  "Custard/Cornflakes/Oat served with milk of choice": "cereal",
  "Chips & Eggs": "chips-and-eggs",
  "Chips & Egg Sauce": "chips-and-egg-sauce",
  "Plantain with Egg Sauce": "plantain-and-egg-sauce",
  "Fried Plantain with Egg Sauce": "fried-plantain-and-egg-sauce",
  "Sandwich served with Coffee/Tea": "sandwich",
  "Boiled Yam with Fish Sauce": "boiled-yam-and-fish-sauce",
  "Fried Yam with Egg Sauce": "fried-yam-and-egg-sauce",
  "Boiled Yam with Vegetable Sauce": "boiled-yam-and-vegetable-sauce",
  "Chicken Curry Sauce": "chicken-curry-sauce",
  "Liver Sauce": "liver-sauce",
  "Gizzard Sauce": "gizzard-sauce",
  "Seafood Pasta (Cream)": "seafood-pasta-cream",
  "Seafood Pasta (Jollof)": "seafood-pasta-jollof",
  "Chicken Pasta": "chicken-pasta",
  "Spaghetti Noodles": "spaghetti-noodles",
  "Spaghetti Bolognese": "spaghetti-bolognese",
  "Spaghetti Jollof with Chicken": "spaghetti-jollof-chicken",
  "Noodles & Egg": "noodles-and-egg",
  "Bliss Special Noodles": "special-noodles",
  "Fries, Cheese and Chicken": "fries-cheese-and-chicken",
  "BBQ Chicken": "bbq-chicken",
  "BBQ Fish with Fries or Plantain": "bbq-fish",
  "Chicken Nugget (with Fries)": "chicken-nuggets",
  "Gizz Dodo (Gizzard & Plantain)": "gizz-dodo",
  Samosa: "samosa",
  "Beef Dodo": "beef-dodo",
};
// Each rice and each swallow comes with a choice of meat, and there is a plate for every pair.
for (const [meat, m] of [["Chicken", "chicken"], ["Fish", "fish"], ["Goat Meat", "goat"], ["Beef", "beef"]]) {
  for (const rice of ["Jollof", "Fried", "Coconut", "White", "Mexican", "Chinese", "Basmati"])
    PLATED[`${rice} Rice with ${meat}`] = `${rice.toLowerCase()}-rice-${m}`;
  for (const [ball, b] of [["Semo/Wheat/Eba", "eba"], ["Pounded Yam", "pounded-yam"]]) {
    PLATED[`${ball} with Veg/Afang/Oha/Bitter Leaf & ${meat}`] = `${b}-greens-${m}`;
    PLATED[`${ball} with Ogbono/Egusi/Okro & ${meat}`] = PLATED[`${ball} with Ogbono/Okro/Egusi & ${meat}`] = `${b}-egusi-${m}`;
  }
}

type Credit = { by: string; page: string; licence: "BY-SA" | "BY" };
const commons = (by: string, page: string, licence: Credit["licence"] = "BY-SA"): Credit => ({ by, page: `https://commons.wikimedia.org/wiki/File:${page}`, licence });
const NKWOBI = commons("Joan Onanyo", "Nkwobi_03.jpg");
const GIZZARD = commons("Xtacywura", "Peppered_gizzards.jpg");
const FRIED_YAM = commons("Aderiqueza", "Fried_Yam_and_Egg_Sauce.jpg");
const YAM = commons("Fine acer", "Yam_and_fried_egg.jpg");
const EGG_SAUCE = commons("Fine acer", "This_is_yam_and_egg.jpg");

/** Plates with food from Wikimedia Commons on them. The licences ask for the name, the licence and a word about changes. */
const CREDITS: Record<string, Credit[]> = {
  nkwobi: [NKWOBI],
  "isi-ewu": [NKWOBI],
  "ofada-rice": [commons("Bukky658", "Cooked_Ofada_rice_garnished_with_fried_plantain.jpg")],
  abacha: [commons("Adimora chidinma", "The_Abacha_meal.jpg")],
  "chicken-nuggets": [commons("Horacio Cambeiro", "Chicken_nuggets.jpg", "BY")],
  kayanchikin: [GIZZARD],
  "peppered-gizzard": [GIZZARD],
  "gizzard-sauce": [GIZZARD],
  "gizz-dodo": [GIZZARD],
  "chips-and-egg-sauce": [EGG_SAUCE],
  "fried-plantain-and-egg-sauce": [EGG_SAUCE],
  "plantain-and-egg-sauce": [YAM],
  "boiled-yam-and-fish-sauce": [YAM],
  "boiled-yam-and-vegetable-sauce": [YAM],
  "fried-yam-and-egg-sauce": [FRIED_YAM, YAM],
};

/** `tall` is the drink's height as a share of the tallest bottle on the bar. */
const DRINKS: Record<string, { file: string; tall: number }> = {
  "Coke Can": { file: "coca-cola", tall: 0.52 },
  Sprite: { file: "sprite", tall: 0.56 },
  Fayrouz: { file: "fayrouz-pineapple", tall: 0.56 },
  "Amstel Malt": { file: "amstel-malta", tall: 0.56 },
  "Maltina Bottle": { file: "maltina", tall: 0.8 },
  "Schweppes Can": { file: "schweppes-chapman", tall: 0.56 },
  "Red Bull": { file: "red-bull", tall: 0.56 },
  Heineken: { file: "heineken-60cl", tall: 0.92 },
  Gulder: { file: "gulder-60cl", tall: 0.92 },
  "Big Stout": { file: "guinness-stout-60cl", tall: 0.92 },
  "Four Cousins": { file: "four-cousins-sweet-red-bottle", tall: 1 },
  Water: { file: "eva-water-75cl", tall: 0.88 },
  // Cut from the makers' pictures by scripts/drink-cuts.py.
  Star: { file: "star", tall: 0.88 },
  "Star Lite": { file: "star-lite", tall: 0.9 },
  "Star Radler": { file: "star-radler", tall: 0.9 },
  Goldberg: { file: "goldberg", tall: 0.92 },
  Legend: { file: "legend", tall: 0.92 },
  Life: { file: "life", tall: 0.92 },
  Desperados: { file: "desperados", tall: 0.88 },
  "Medium Stout": { file: "guinness-stout-60cl", tall: 0.8 },
  "Maltina Can": { file: "maltina-can", tall: 0.46 },
  "Maltina Plastic": { file: "maltina-plastic", tall: 0.7 },
  Climax: { file: "climax", tall: 0.72 },
  "Power Horse": { file: "power-horse", tall: 0.52 },
  "Chivita Active": { file: "chivita-active", tall: 0.8 },
  Exotic: { file: "chivita-exotic", tall: 0.78 },
  Hollandia: { file: "hollandia", tall: 0.78 },
  "Viju Wheat": { file: "viju-wheat", tall: 0.78 },
  "Martinelli's Cider": { file: "martinellis-cider", tall: 0.98 },
  "4th Street": { file: "4th-street", tall: 1 },
  "William Lawson": { file: "william-lawson", tall: 0.95 },
  "Remy Martin": { file: "remy-martin", tall: 0.95 },
};

export type MenuPhoto = Source & {
  /** "plate" is a cut-out circle, "drink" a cut-out bottle, "photo" a rectangle. */
  kind: "plate" | "drink" | "photo";
  /** A lighter file, for when it is shown small. */
  small?: string;
  /** The largest file of a drink, for the sheet. A dish has its sizes in srcSet. */
  large?: string;
  tall?: number;
  /** Who took what is on the plate, where the licence asks for that. */
  credits?: Credit[];
  /** One of the dishes modelled in 3D, for the tables (scripts/serving-dishes.py). */
  shot?: { small: string; large: string };
};

export type Pictured = { item: MenuItem; photo: MenuPhoto };

export function menuPhoto(item: MenuItem, modelled = false): MenuPhoto | null {
  const own = !modelled && imageUrl(item.image, 640);
  if (own) return { ...own, kind: "photo", small: imageUrl(item.image, 240)?.src };

  const dish = item.section === "restaurant" && (MODELLED[item.name] ?? (modelled ? undefined : PLATED[item.name]));
  if (dish) {
    const at = (w: number) => `/menu/${dish}-${w}.webp`;
    return {
      kind: "plate",
      src: at(640),
      srcSet: [240, 400, 640, 960].map((w) => `${at(w)} ${w}w`).join(", "),
      small: at(240),
      credits: CREDITS[dish],
      shot: item.name in MODELLED ? { small: `/table/dishes/${dish}-280.webp`, large: `/table/dishes/${dish}-560.webp` } : undefined,
      width: 640,
      height: 640,
    };
  }

  const drink = item.section === "lounge" && DRINKS[item.name];
  if (drink) {
    const at = (h: number) => `/menu/${drink.file}-${h}.webp`;
    return { kind: "drink", src: at(720), large: at(1200), small: at(360), tall: drink.tall };
  }
  return null;
}

/** The items for a table or the bar: the modelled dishes, the drinks and whatever has the hotel's own picture, in the order of the lists above. */
export function withPhotos(items: MenuItem[], modelled = false): Pictured[] {
  const order = [...Object.keys(MODELLED), ...Object.keys(DRINKS)];
  const place = (i: MenuItem) => (order.includes(i.name) ? order.indexOf(i.name) : order.length);
  return items
    .flatMap((item) => {
      const photo = menuPhoto(item, modelled);
      return photo && (photo.kind !== "plate" || photo.shot) ? [{ item, photo }] : [];
    })
    .sort((a, b) => place(a.item) - place(b.item));
}

/** The dishes that were modelled for the home page's table. A photo from the Studio cannot stand there, so it is not used. */
export const onTable = (items: MenuItem[]) => withPhotos(items, true).filter((d) => d.photo.shot);
