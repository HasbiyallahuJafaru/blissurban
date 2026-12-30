# Design

The visual system as built. Written from the code, not from intention. If the two
disagree, the code is right and this file is stale.

## The world

**Foil-blocked stationery.** Warm paper stock, black ink, gold foil.

Gold is treated as a material, not a colour value. That single decision drives most
of the system: a rule is a struck foil line with a lit lower edge, a panel is a plate
pressed into the sheet, and the page carries exactly one inverted ink band so the
paper has something to be lighter than.

The layout is deliberately off-axis. Column splits are 5/7 or 7/5, never 6/6. Plates
run off the right or left edge rather than sitting inside the margin. Cards stagger
vertically instead of aligning. Section headings alternate side down the page.

## Tokens

Defined in `src/app/globals.css` under Tailwind v4's `@theme`. Never hard-code a hex
outside that block.

| Token | Value | Use |
|---|---|---|
| `paper` | `#f7f3ea` | page ground |
| `paper-2` | `#efe8da` | alternating bands, hover fills |
| `paper-3` / `paper-4` | `#e6dccb` / `#d9ccb6` | plate grounds, placeholder artwork |
| `ink` | `#14110d` | body copy, the inverted band, primary buttons |
| `ink-2` | `#4a423a` | secondary copy |
| `ink-3` | `#6f6558` | tertiary, captions |
| `gold` | `#a8842c` | rules, borders, fills, display numerals |
| `gold-deep` | `#7a5f18` | gold **text** on paper |
| `gold-bright` | `#c9a227` | gold on the ink band only |
| `gold-pale` | `#e8d4a0` | foil highlight, selection |

### The contrast rule

Gold at `#a8842c` on paper is 3.1:1. That clears AA for large text and non-text
elements, and fails for body copy. So:

- gold **text** under 24px uses `gold-deep` (5.4:1)
- `gold` is for rules, borders, fills and display-size numerals
- `gold-bright` appears only inside `.on-ink`, where it reads 9.7:1
- `ink-3` at 5.1:1 is the lightest text permitted anywhere

## Type

- **Display:** Bodoni Moda, variable, roman and italic. Applied with `.display`.
  Headlines set a roman first line and an italic gold second line. On the ink band
  `.on-ink .display` raises `opsz` to 20 so the hairlines survive the inversion.
- **Body/UI:** Archivo.
- **Numerals:** `.tabular` everywhere a price, quantity or total appears. Prices are
  readouts, not marketing text, and they must align in a column.

Neither face is a category default; the pairing was chosen against a list of
overused display faces.

## Materials

| Class | What it is |
|---|---|
| `.foil-t` / `.foil-b` | struck foil rule, lit on the lower edge |
| `.rule-ink` | plain hairline, for dense lists where foil would be noisy |
| `.plate` | letterpress plate: pressed border, inner shadow, lit bottom edge |
| `.plate-sunk` | the same, recessed into beige |
| `.on-ink` | the one inverted band per page |
| `.foil-fill` | gradient foil across a fill, for buttons on ink |
| `.press` | 1px travel on `:active`, disabled under reduced motion |

Paper tooth is a single fixed `body::before` layer using an inline SVG turbulence
filter. No network request, no image.

## Components

`src/components/ui.tsx` holds the vocabulary shared by every page: `Knot` (the
interlaced-square mark that opens each section), `Eyebrow`, `PillLink` / `PillButton`,
`Eyelet` (the circular arrow that fills on card hover), `Tag`, `SectionHead`, `Icon`.

`SectionHead` carries an optional two-digit index set out in the margin. The home page no longer uses it.

### One trap worth knowing

`PillLink` sets `display: inline-flex` itself. Putting `hidden sm:inline-flex` on it
does nothing, because both are display utilities of equal specificity and stylesheet
order decides the winner. Breakpoint the wrapper instead. This shipped as a real bug
where the Reserve button appeared on mobile.

## Placeholder artwork

There is no photography yet. `Plate` renders a Sanity image when one exists and
otherwise blocks a foil panel: a diaper lattice, double border, corner rules, and a
rosette whose geometry is derived from a hash of the item's name, so no two match.

Rosettes use 6 or 8 sides only. Four reads as scribble when nested; twelve collapses
into wobbly concentric circles.

This is placeholder work and is meant to be deleted. Every one of these panels should
become a real photograph before launch.

## Home page

Less is more: each section is one idea, with no numbers and few labels. Styles are in `src/app/home.css`.

- Under the story, the first four amenities in the Studio read as one sentence that lights up on scroll.
- `FeaturedRoom` is the most booked room: its name, a small photograph with its colour turned down, and the price.
  The photograph and the button open `RoomViewer`.
- `HotelDrawing` is the hotel as one line drawing. Each amenity lights the part that belongs to its icon in the Studio
  (`PARTS`). An amenity with another icon still shows its text, but lights nothing.
- Laundry's stand-in picture (`public/laundry`, `src/content/stand-ins.ts`) is a stack of pressed shirts on a
  linen-covered table, made by `scripts/laundry-stack.py`. It has its own setting: do not reuse the lounge's bar for it.
  The shirts stand on the right, so the laundry page puts its words beside them (`heroBeside`).
- Car hire's stand-in (`public/car`) is a red 2005 Corolla outside a plain stone-walled residence at dusk, generated as
  one picture. Do not paste a car on a background: the light never matches. Keep the car spotless and the setting bare. Replace it with the hotel's own car in the Studio.
- The address is set on one plate, like the hotel's card, with one button that opens Google Maps (`MAP` in
  `src/lib/seo.ts`). There is no embedded map.

## Restaurant and lounge

The layout comes from Eureka Hotel, recoloured in walnut, black marble and gold. Styles are in
`src/app/menu.css`; the other pages do not use them.

- `DishTable` is a round table drawn with CSS 3D. Drag, swipe or use the arrows to turn it.
- The lounge opens on one picture, a glass on black stone (`scripts/lounge-night.pipe`, made with Bob).
  Its wall and counter are also the ground behind `DrinkShelf` and in the drink sheets
  (`scripts/lounge-counter.pipe`), so the page stays in one room. `scripts/lounge-pack.mjs` cuts the files.
- On the home page `DishTable served` lays the same dishes on a render of a three-legged table. The table
  is `scripts/serving-table.pipe`, made with Bob and cut by `scripts/serving-table-pack.mjs`. The camera
  there and `SERVED_TILT` and `SERVED_EYE` in `DishTable.tsx` must agree, or the dishes float off the wood.
  The dishes are 3D renders too, so they stand up from the wood: `scripts/serving-dishes.py`. A new one needs a run of it.
  The table turns by two dishes once, when it comes into sight.
- `MenuGroups` lists the courses or shelves. Each opens in a `Sheet`, with the item last pointed
  at shown large beside the list.
- `Doodles` are gold line drawings behind the food, the drinks list, the rooms, the laundry list and the car hire fares, each with its own set, and in the sheets. `scripts/menu-doodles.py` packs a set from a sheet of sixteen drawings. Words on them get `.clearing`.
- Every dish on the menu shows on the same slate plate from above. Nine were photographed (`MODELLED`), and
  `scripts/menu-plates.py` composes the others (`PLATED`) from their food and from the cut-outs in `scripts/plates`.
  They show in the menu. Only the nine stand on the turning tables. Plates with food from Wikimedia Commons keep their
  credit in the sheet (`CREDITS`).
- `RoomViewer` is the room dialog, the same one as at Eureka Hotels: the medallion's photo grows into the sheet,
  and the details give way to the request form in place. The hall uses it too.
- Pictures are matched to items by exact name in `src/content/menu-photos.ts`. A photo added in the Studio always wins, and
  renaming an item in the Studio drops its stand-in picture.
- Under reduced motion the drinks stand still and nothing follows the scroll.
- `scripts/drink-cuts.py` cuts drinks out of the makers' own pictures, the Nigerian pack where there is one. Those
  pictures and names belong to the makers. The hotel's own photo of its stock, added in the Studio, replaces them.

## Footer

`FrontDesk` is the row of named icon buttons (Phosphor, light) above the copyright line. The full address or number is
in each button's label. "Meet the developer" carries a gold coin, drawn in CSS 3D, that turns over once every seven
seconds and shows its arrow when pointed at. It is still under reduced motion.

## Motion

Almost none, on purpose, outside the home page, restaurant, lounge and the footer's coin. Buttons travel 1px on press, eyelets and borders transition
colour on hover, and the whole set is disabled under `prefers-reduced-motion`. Nothing
else animates on scroll and nothing blocks paint.

## Responsive

One breakpoint does most of the work: `lg` (1024px) switches the asymmetric column
grids from stacked to off-axis. `sm` (640px) handles card rows and the header's
Reserve button.

Verified at 390px with real device emulation: `scrollWidth === clientWidth`, so
nothing overflows horizontally.
