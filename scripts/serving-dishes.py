"""Models the dishes on the home page's table: turns each photo from above into a plate with a rim and food in relief.
Each is rendered by Bob from where the table is seen (serving-table.pipe), then cut into public/table/dishes.

  python scripts/serving-dishes.py WORK_DIR [dish ...]

A photo says nothing about height, so RELIEF does: which parts stand up from the plate, and by how much.
Lengths there are in thousandths of the plate's radius, measured from its middle, y towards the guest.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_opening, distance_transform_edt, gaussian_filter, map_coordinates

ELEV = 36  # the same as elev in serving-table.pipe
RADIUS = 0.126  # metres; the plate on the table
EYE = 2.64  # metres; dist there
FRAME = 1.25  # the picture is this many plates across; .dish-shot in menu.css undoes it
N = 480  # the relief is worked out on N x N points

# mound: how high the food is heaped. meat: how far the dark pieces stand out of it. grain: fine relief.
# balls: (x, y, radius, height), full and round. domes: the same, flat-topped. bowls: (x, y, radius, height).
RELIEF = {
    "jollof-rice-and-chicken": dict(mound=190, grain=30, balls=[(260, -290, 330, 330), (420, -350, 250, 280), (690, -350, 110, 170)],
                                    domes=[(640, 30, 170, 110), (560, 275, 170, 100), (430, 470, 170, 95), (230, 615, 170, 90)]),
    "catfish-pepper-soup": dict(deep=True, mound=0, grain=30, domes=[(-60, -330, 330, 95), (-420, 130, 320, 95), (160, 360, 260, 90), (550, 20, 200, 60)]),
    "pounded-yam-and-egusi": dict(mound=150, grain=34, meat=70, domes=[(-440, -10, 458, 330)]),
    "fried-rice-and-beef": dict(mound=270, grain=34, meat=80),
    "akara-and-pap": dict(mound=0, grain=15, balls=[(-565, -465, 243, 310), (-145, -550, 237, 300), (330, -530, 233, 300), (-735, -40, 257, 320), (-240, -70, 240, 310), (-510, 322, 257, 320)],
                          bowls=[(403, 182, 462, 330)]),
    "goat-meat-pepper-soup": dict(deep=True, mound=0, grain=30, balls=[(-430, 75, 270, 85), (-100, -555, 190, 70), (350, -400, 200, 80), (175, -25, 130, 50), (430, 350, 210, 75), (-140, 500, 230, 80)]),
    "jollof-spaghetti": dict(mound=260, grain=45, meat=75),
    "tuwo-shinkafa-and-miyan-kuka": dict(mound=95, grain=26, meat=80, domes=[(-365, -95, 460, 330)], balls=[(110, -330, 230, 210)]),
    "white-rice-and-stew": dict(mound=230, grain=32, meat=70),
}


def relief(photo, r):
    """The height of the dish over the plate's foot, on N x N points, in plate radii."""
    small = np.asarray(photo.resize((N, N), Image.LANCZOS), float)
    rgb, lum = small[..., :3], small[..., :3].mean(-1)
    spread = rgb.max(-1) - rgb.min(-1)
    y, x = np.mgrid[0:N, 0:N] / (N - 1) * 2 - 1
    away = np.hypot(x, y)
    deep = r.get("deep")
    rim, floor, wall = (0.36, 0.23, 0.86) if deep else (0.15, 0.05, 0.84)
    profile = lambda d: floor + (rim - floor) * np.clip((d - wall) / (0.985 - wall), 0, 1) ** (1.4 if deep else 1.8)
    plate = profile(away)

    # The plate is a dull blue grey. What is brighter or has a colour is food.
    warm = rgb[..., 0] - rgb[..., 2]
    food = ((warm > 14) | (lum > 135) | (spread > 48)) & (away < 0.93)
    food = binary_opening(binary_closing(food, iterations=5), iterations=4)
    inside = distance_transform_edt(food) / (N / 2)
    heap = 1 - np.exp(-inside / 0.13)
    fine = gaussian_filter(lum, 2.6) - gaussian_filter(lum, 12)
    height = plate + r["mound"] / 1000 * heap + r["grain"] / 1000 * np.tanh(fine / 40) * np.clip(inside / 0.06, 0, 1)
    if "meat" in r:
        dark = (gaussian_filter(lum, 2.5) < 88) & (warm > 18) & (inside > 0.06)
        dark = binary_opening(binary_closing(dark, iterations=3), iterations=6)
        height += r["meat"] / 1000 * (1 - np.exp(-distance_transform_edt(dark) / (N / 2) / 0.035))

    def top(shape, bx, by, br, bh):
        d = np.hypot(x - bx / 1000, y - by / 1000) / (br / 1000)
        return np.where(d < 1, floor + bh / 1000 * shape(np.clip(d, 0, 1)), 0)

    for b in r.get("balls", []):
        height = np.maximum(height, top(lambda d: np.sqrt(1 - d**2), *b) + r["grain"] / 1000 * np.tanh(fine / 40) * (away < 0.9))
    for b in r.get("domes", []):
        height = np.maximum(height, top(lambda d: (1 - d**3.2) ** 0.5, *b))
    for bx, by, br, bh in r.get("bowls", []):
        d = np.hypot(x - bx / 1000, y - by / 1000) / (br / 1000)
        height = np.where(d < 1, floor + bh / 1000 * np.interp(d, [0, 0.84, 0.87, 0.94, 0.985, 1], [0.8, 0.8, 0.97, 1, 0.96, 0.1]), height)
    return gaussian_filter(height - plate, 1.1), rim, profile


def model(photo, r, to):
    """A closed mesh: the relief above, a plain wall and foot below, with the photo laid on from above."""
    height, rim, profile = relief(photo, r)
    rings, around = 230, 540
    out = np.linspace(0, 0.985, rings)[1:]
    a = np.linspace(0, 2 * np.pi, around, endpoint=False)
    R, A = np.meshgrid(out, a, indexing="ij")
    X, Y = R * np.cos(A), R * np.sin(A)
    at = lambda px, py: map_coordinates(height, [(py + 1) / 2 * (N - 1), (px + 1) / 2 * (N - 1)], order=1) + profile(np.hypot(px, py))
    rows = [(X[i], Y[i], at(X[i], Y[i]), out[i]) for i in range(rings - 1)]
    for wr, wz in [(1.0, rim - 0.012), (0.992, rim - 0.035), (0.93, rim * 0.62), (0.8, rim * 0.22), (0.68, 0.0), (0.62, 0.0)]:
        rows.append((wr * np.cos(a), wr * np.sin(a), np.full(around, wz), 0.955))
    v = [(0, 0, float(at(np.array([0.0]), np.array([0.0]))[0]))]
    uv = [(0.5, 0.5)]
    for rx, ry, rz, tr in rows:
        k = tr / np.maximum(np.hypot(rx, ry), 1e-9)
        v += list(zip(rx, -ry, rz))
        uv += list(zip(0.5 + rx * k / 2, 0.5 - ry * k / 2))
    v.append((0, 0, 0.0))
    uv.append((0.5, 0.03))
    # The sides of a round thing are not in the photo. They take the colour from a little further in.
    U = np.array(uv) * 2 - 1
    for bx, by, br, _ in r.get("balls", []) + r.get("domes", []):
        c = np.array([bx, -by]) / 1000
        d = np.hypot(*(U - c).T) / (br / 1000)
        k = np.where(d < 1.04, 1 - 0.2 * np.clip(d, 0, 1) ** 5, 1)
        U = c + (U - c) * k[:, None]
    uv = (U + 1) / 2
    f = []
    ix = lambda ring, j: 1 + ring * around + j % around
    for j in range(around):
        f.append((0, ix(0, j + 1), ix(0, j)))
        for i in range(len(rows) - 1):
            p, q, s, t = ix(i, j), ix(i, j + 1), ix(i + 1, j + 1), ix(i + 1, j)
            f += [(p, q, s), (p, s, t)]
        f.append((ix(len(rows) - 1, j), ix(len(rows) - 1, j + 1), len(v) - 1))
    with open(to, "w") as o:
        o.writelines(f"v {p[0]*RADIUS:.6f} {p[1]*RADIUS:.6f} {p[2]*RADIUS:.6f}\n" for p in v)
        o.writelines(f"vt {p[0]:.5f} {p[1]:.5f}\n" for p in uv)
        o.writelines("f " + " ".join(f"{k+1}/{k+1}" for k in t) + "\n" for t in f)
    return rim


PIPE = """
dish = load("{obj}") | smooth(60) | mat("dish", texture="{png}", roughness=0.55, clearcoat=0.08)
rim = torus({R}*0.996, {R}*0.011, at=(0,0,{rim}), segs=200) | smooth() | mat("brass", roughness=0.2)
world(top="#54463a", horizon="#a08872", bottom="#3a2a20", strength=0.95)
light("area", at=(-1.5,-0.5,1.7), look=(0,0,0), power=100, size=0.5, color="#fff2e2")
light("area", at=(1.7,1.3,1.0), look=(0,0,0), power=62, size=0.6, color="#ffd9a0")
light("area", at=(0.3,-2.4,1.0), look=(0,0,0), power=26, size=1.2, color="#fff0dc")
camera((0, -{eye}*cos(radians({elev})), {eye}*sin(radians({elev}))), (0,0,0), fov=2*degrees(atan({R}*{frame}/{eye})))
render(size=(840,840), spp=64, transparent=true)
"""


def main():
    work = Path(sys.argv[1]).resolve()
    work.mkdir(parents=True, exist_ok=True)
    to = Path("public/table/dishes")
    to.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or RELIEF:
        photo = Image.open(f"public/menu/{name}-960.webp").convert("RGBA")
        obj, png, shot = work / f"{name}.obj", work / f"{name}.png", work / f"{name}-shot.png"
        ground = Image.new("RGBA", photo.size, (62, 66, 74, 255))
        ground.alpha_composite(photo)
        ground.convert("RGB").save(png)
        rim = model(photo.convert("RGB"), RELIEF[name], obj)
        pipe = work / f"{name}.pipe"
        pipe.write_text(PIPE.format(obj=obj.as_posix(), png=png.as_posix(), R=RADIUS, rim=(rim - 0.008) * RADIUS, eye=EYE, elev=ELEV, frame=FRAME))
        subprocess.run(["bob", "eval", "-q", "--render", str(shot), str(pipe)], check=True)
        cut = Image.open(shot)
        for w in (560, 280):
            cut.resize((w, w), Image.LANCZOS).save(to / f"{name}-{w}.webp", quality=86, method=6)


if __name__ == "__main__":
    main()
