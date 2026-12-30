"""Cuts out ink drawings, and scatters them into a pattern that repeats without a seam.
Writes the drawings to public/menu/<name>.webp and their places to src/content/<name>.json, for Doodles.tsx.

    python scripts/menu-doodles.py doodles spices-a.png spices-b.png
    python scripts/menu-doodles.py doodles-bar bar.png
    python scripts/menu-doodles.py doodles-stay stay.png

Each sheet is black line art on white, sixteen drawings in a 4 by 4 grid. Needs Pillow, numpy and scipy.
"""
import json, random, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

W, H, SCALE, GAP = 1200, 1000, 1.5, 5  # page pixels, picture pixels per page pixel, clear space
CELL = 176  # picture pixels for one drawing
random.seed(7)

name = sys.argv[1]
drawings = []
for path in sys.argv[2:]:
    ink = 255 - np.asarray(Image.open(path).convert("L")).astype(float)
    ink = np.clip((ink - 25) / 190, 0, 1)
    # Lines belong to the cell that their centre is in, since some drawings reach over the edge of theirs.
    label, n = nd.label(ink > 0.1, np.ones((3, 3)))
    cell = ink.shape[0] / 4
    middle = np.array([[(s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2] for s in nd.find_objects(label)])
    home = np.concatenate([[-1], (middle // cell).clip(0, 3) @ [4, 1]])[label]
    for k in range(16):
        own = home == k
        ys, xs = np.where(own)
        box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        drawings.append(Image.fromarray((ink * own)[box] * 255).convert("L"))

w, h = int(W * SCALE), int(H * SCALE)
taken = np.zeros((h // 3, w // 3), bool)
places = []
for i, size in enumerate([112] * 32 + [88] * 48 + [66] * 80 + [48] * 96):
    drawing = drawings[i % len(drawings)]
    k = size * SCALE / max(drawing.size)
    art = drawing.resize([max(1, round(v * k)) for v in drawing.size], Image.LANCZOS)
    for _ in range(90):
        angle = random.uniform(-70, 70)
        a = np.asarray(art.rotate(angle, Image.BICUBIC, expand=True))
        tall, wide = a.shape
        a = np.pad(a, ((0, -a.shape[0] % 3 + 30), (0, -a.shape[1] % 3 + 30)))
        a = np.roll(a, (15, 15), (0, 1))
        small = a.reshape(a.shape[0] // 3, 3, -1, 3).max((1, 3)) > 40
        body = nd.binary_dilation(nd.binary_fill_holes(small), iterations=int(GAP * SCALE / 3))
        y, x = random.randrange(h // 3), random.randrange(w // 3)
        at = np.ix_((y + np.arange(body.shape[0])) % (h // 3), (x + np.arange(body.shape[1])) % (w // 3))
        if (taken[at] & body).any():
            continue
        taken[at] |= body
        middle = [(x * 3 + 15 + wide / 2) / SCALE % W, (y * 3 + 15 + tall / 2) / SCALE % H]
        # Drawing, right, down, length of its long side, clockwise turn in radians.
        places.append([i % len(drawings), *(round(v) for v in middle), size, round(-np.radians(angle), 2)])
        break

sheet = Image.new("L", (CELL * 8, CELL * (len(drawings) // 8)))
for i, drawing in enumerate(drawings):
    k = (CELL - 4) / max(drawing.size)
    art = drawing.resize([max(1, round(v * k)) for v in drawing.size], Image.LANCZOS)
    sheet.paste(art, (i % 8 * CELL + (CELL - art.width) // 2, i // 8 * CELL + (CELL - art.height) // 2))
ink = Image.new("RGBA", sheet.size, (42, 42, 40, 0))
ink.putalpha(sheet)
ink.save(f"public/menu/{name}.webp", quality=60, alpha_quality=80, method=6)
with open(f"src/content/{name}.json", "w", newline="\n") as f:
    json.dump({"width": W, "height": H, "cell": CELL, "places": places}, f, separators=(",", ":"))
    f.write("\n")
print(len(places), "places")
