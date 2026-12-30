"""Plates the rest of the menu from the nine dishes that were photographed for it. Each rice, swallow and soup is a bed, and
the chicken, beef, goat and fish are laid on it. What those nine do not have is cut out of the photographs in scripts/plates
(Unsplash and Wikimedia Commons, credited in src/content/menu-photos.ts). All on the same slate plate, seen from straight above.
    python scripts/menu-plates.py [OUT_DIR] [dish ...]      writes {dish}-{960,640,400,240}.webp, to public/menu by default
"""
import sys
from functools import cache
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

SRC = Path(__file__).parent.parent / "public/menu"
PHOTOS = Path(__file__).parent / "plates"
N = 960
YY, XX = np.mgrid[0:N, 0:N].astype(np.float32)
R = np.hypot(XX - 479.5, YY - 479.5)
load = lambda name: np.asarray(Image.open(SRC / f"{name}-960.webp").convert("RGBA").resize((N, N)), np.float32) / 255


def outline(*parts, feather=1.4):
    """A soft mask from outlines. The first is the shape, the others are holes in it."""
    m = Image.new("L", (N * 2, N * 2))
    for i, p in enumerate(parts):
        ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in p], fill=0 if i else 255)
    return np.asarray(m.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(feather)), np.float32) / 255


def food(im, low=0.17):
    """What is not plate: the slate is grey, and food is colourful or bright."""
    rgb = nd.gaussian_filter(im[..., :3], (1.2, 1.2, 0))
    chroma = rgb.max(-1) - rgb.min(-1)
    warm = rgb[..., 0] - rgb[..., 2]
    m = ((warm > low) | (rgb.min(-1) > 0.62) | ((chroma > 0.2) & (warm > -0.02))) & (R < 462)
    m = nd.binary_closing(m, iterations=5)
    lab, n = nd.label(m)
    size = nd.sum(m, lab, range(1, n + 1))
    m = nd.binary_fill_holes(np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 6000]))
    return nd.gaussian_filter(m.astype(np.float32), 1.1)


def over(base, rgb, a):
    a = a[..., None]
    return base * (1 - a) + rgb * a


def turn(a, deg):
    return nd.rotate(a, deg, axes=(0, 1), reshape=False, order=1, mode="constant")


JOLLOF, FRIED, GOAT, FISH, EGUSI, KUKA, STEW, PASTA, AKARA = map(load, (
    "jollof-rice-and-chicken", "fried-rice-and-beef", "goat-meat-pepper-soup", "catfish-pepper-soup", "pounded-yam-and-egusi",
    "tuwo-shinkafa-and-miyan-kuka", "white-rice-and-stew", "jollof-spaghetti", "akara-and-pap"))

# ---------------------------------------------------------------- the pieces, as (picture, mask, middle)
CHICKEN = [(470,212),(540,163),(590,156),(650,170),(702,203),(737,246),(790,274),(835,273),(864,292),(866,326),(846,352),(800,350),(768,322),(735,320),(748,345),(770,400),(770,440),(747,477),(700,498),(650,533),(610,537),(573,502),(553,467),(518,422),(488,362),(453,322),(412,292),(418,260),(438,235)]
BEEF = [
    [(320,265),(375,245),(440,250),(440,290),(415,315),(360,335),(322,310)],
    [(485,272),(540,245),(625,236),(640,290),(632,333),(575,350),(520,325)],
    [(200,440),(225,390),(300,385),(312,430),(290,488),(235,488)],
    [(425,430),(470,350),(520,360),(568,385),(560,420),(520,450),(490,520),(440,500),(420,470)],
    [(600,455),(650,430),(700,385),(733,410),(735,460),(695,510),(690,555),(650,558),(620,520),(600,490)],
    [(250,540),(310,525),(385,512),(385,600),(380,640),(320,640),(255,590)],
]
MUTTON = [
    [(160,455),(240,430),(300,408),(342,432),(325,480),(318,540),(316,608),(290,630),(245,608),(215,562),(160,553),(125,538),(130,514),(160,507)],
    [(337,215),(350,183),(410,182),(430,200),(468,164),(473,190),(469,225),(488,265),(478,281),(425,268),(390,283),(347,263)],
    [(572,240),(600,217),(640,217),(660,190),(688,206),(693,270),(698,330),(718,373),(700,386),(660,383),(622,358),(617,310),(587,265)],
    [(337,718),(380,680),(415,607),(433,615),(438,660),(468,690),(498,750),(520,768),(490,780),(440,778),(415,832),(387,813),(342,793)],
    [(602,640),(650,612),(700,582),(743,567),(748,640),(753,738),(700,723),(640,698),(600,668)],
    [(507,513),(540,470),(550,427),(590,432),(636,480),(618,503),(570,523)],
]
STEAK = [
    ([(302,262),(340,227),(390,207),(460,212),(540,242),(598,291),(628,341),(623,398),(580,437),(520,450),(440,438),(370,413),(320,378),(302,330)], [(334,290),(360,264),(408,266),(433,290),(400,323),(350,328)]),
    ([(482,600),(520,542),(600,514),(643,532),(668,590),(648,680),(608,738),(550,793),(505,797),(475,760),(457,700),(472,650)],),
    ([(148,430),(168,403),(238,402),(316,448),(376,512),(420,592),(434,660),(420,716),(370,744),(330,733),(322,680),(255,655),(205,600),(155,520)], [(328,652),(370,645),(392,670),(382,706),(347,709),(328,690)]),
]
PLANTAIN = [
    [(690,540),(730,480),(790,432),(835,428),(870,455),(868,510),(835,552),(760,552)],
    [(628,625),(660,590),(740,553),(830,555),(868,590),(850,640),(790,672),(730,660),(690,640)],
    [(575,690),(600,650),(680,638),(750,660),(803,705),(800,755),(740,777),(660,755),(600,720)],
    [(487,712),(540,698),(600,712),(660,750),(706,800),(690,840),(630,850),(560,825),(505,780)],
]


def piece(im, *parts):
    pts = np.array(parts[0], np.float32)
    return im[..., :3], outline(*parts), (pts.min(0) + pts.max(0)) / 2, 1.0


def cut(name, *parts, unit=0, key=None, feather=1.4, rounded=0):
    """Food out of a photograph in scripts/plates, by an outline measured on the photograph at `unit` px on its long side.
    `key` keeps only what is food by its colour, for edges too ragged to outline. `rounded` takes the corners off the outline."""
    im = np.asarray(Image.open(PHOTOS / f"{name}.webp"), np.float32) / 255
    f = max(im.shape) / (unit or min(960, max(im.shape)))
    pts = np.array(parts[0], np.float32) * f
    x0, y0 = np.maximum(pts.min(0).astype(int) - 8, 0)
    x1, y1 = pts.max(0).astype(int) + 8
    im = im[y0:y1, x0:x1]
    h, w = im.shape[:2]
    m = Image.new("L", (w * 2, h * 2))
    for i, p in enumerate(parts):
        ImageDraw.Draw(m).polygon([((x * f - x0) * 2, (y * f - y0) * 2) for x, y in p], fill=0 if i else 255)
    a = np.asarray(m.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(feather)), np.float32) / 255
    if rounded:
        a = np.clip((nd.gaussian_filter(np.pad(a, 40), rounded * f)[40:-40, 40:-40] - 0.5) * 5 * rounded * f / 4 + 0.5, 0, 1)
    if key:
        c = nd.gaussian_filter(im, (1, 1, 0))
        k = nd.binary_closing(np.pad(key(c), 9), iterations=2)[9:-9, 9:-9]
        lab, n = nd.label(k & (a > 0.3))
        size = nd.sum(k, lab, range(1, n + 1))
        k = nd.binary_fill_holes(np.isin(lab, [i + 1 for i, z in enumerate(size) if z > size.max() * 0.01]))
        a = a * nd.gaussian_filter(nd.binary_erosion(k).astype(np.float32), 1)
    return im, a, np.array([w / 2, h / 2]), f


warm = lambda c: np.maximum(c[..., 0], c[..., 1]) - c[..., 2] > 0.13


chicken = piece(JOLLOF, CHICKEN)
beef = [piece(FRIED, p) for p in BEEF]
goat = [piece(GOAT, p) for p in MUTTON]
fish = [piece(FISH, *p) for p in STEAK]
plantain = [(rgb, np.clip((nd.gaussian_filter(a, 9) - 0.5) * 8 + 0.5, 0, 1), mid, f) for rgb, a, mid, f in (piece(JOLLOF, p) for p in PLANTAIN)]


def lay(plate, what, x, y, scale=1.0, deg=0.0, dry=0.0, tone=None, flip=False):
    """Sets a piece down at x, y, with its shadow. `dry` browns it, for meat that comes from a soup."""
    rgb, a, mid, f = what
    if flip:
        rgb, a, mid = rgb[:, ::-1], a[:, ::-1], np.array([a.shape[1] - 1 - mid[0], mid[1]])
    if f > scale * 1.3:  # a big photograph made small: soften it first, or it sparkles
        s = f / scale * 0.35
        rgb, a = nd.gaussian_filter(rgb, (s, s, 0)), nd.gaussian_filter(a, s)
    t = np.deg2rad(deg)
    m = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]) / scale * f
    # only the part of the plate that the piece and its shadow reach
    ys, xs = np.nonzero(a > 0.02)
    away = np.hypot(ys - mid[1], xs - mid[0]).max() * scale / f + 50
    x0, x1, y0, y1 = (int(np.clip(v, 0, N)) for v in (x - away, x + away, y - away, y + away))
    off = mid[::-1] - m @ np.array([y - y0, x - x0])
    go = lambda c: nd.affine_transform(c, m, off, output_shape=(y1 - y0, x1 - x0), order=1, mode="constant")
    mask = go(a)
    img = np.stack([go(rgb[..., i]) for i in range(3)], -1) / np.maximum(go(np.ones_like(a)), 0.05)[..., None]
    if dry:
        img = img * (1 - dry * np.array([0.12, 0.3, 0.42]))
    if tone is not None:
        img = img * np.array(tone)
    plate = plate.copy()
    under = plate[y0:y1, x0:x1]
    for reach, dark in ((14, 0.5), (4, 0.45)):
        shade = nd.shift(nd.gaussian_filter(mask, reach), (reach * 0.55, reach * 0.35), order=1)
        under = under * (1 - dark * np.clip(shade * 1.1, 0, 1) * (1 - mask))[..., None]
    plate[y0:y1, x0:x1] = over(under, np.clip(img, 0, 1), mask)
    return plate


# ---------------------------------------------------------------- the plate, empty
def slate():
    plates = [EGUSI, KUKA, STEW, JOLLOF, AKARA]
    rng = np.random.default_rng(4)
    ring = np.clip(R.astype(int), 0, 479)
    line = np.zeros((480, 3))
    grey = [(p[..., :3], (nd.gaussian_filter(food(p), 12) < 0.02) & (p[..., 3] > 0.99)) for p in plates]
    own = grey[3]  # one plate for the rim, so its edge stays sharp, and all of them for the middle
    for r in range(480):
        band = own[0][(ring == r) & own[1] & (XX < 480)]
        if len(band) < 60:
            band = np.concatenate([g[(ring == r) & ok] for g, ok in grey])
        line[r] = np.median(band, 0) if len(band) > 20 else np.nan
    for c in range(3):
        ok = ~np.isnan(line[:, c])
        line[:, c] = nd.gaussian_filter1d(np.interp(range(480), np.flatnonzero(ok), line[ok, c]), 0.7)
    calm = nd.gaussian_filter1d(line, 60, axis=0, mode="nearest")
    line = np.where(np.arange(480)[:, None] < 400, calm, line * np.clip((np.arange(480)[:, None] - 400) / 30, 0, 1) + calm * np.clip((430 - np.arange(480)[:, None]) / 30, 0, 1)) * 0.88
    speck = nd.gaussian_filter(rng.normal(size=(N, N)), 0.8) * 0.045
    light = 1 + 0.10 * (XX - 480) / 480 * 0.4 - 0.10 * (YY - 480) / 480 * 0.5
    return np.clip(line[ring] * light[..., None] + speck[..., None], 0, 1).astype(np.float32)


EDGE = JOLLOF[..., 3]
PLATE = slate()


def quilt(im, box, size, seed=3):
    """A whole plate of one texture: soft round patches of it, laid over each other at random."""
    x0, y0, x1, y1 = box
    rng = np.random.default_rng(seed)
    src, out = im[y0:y1, x0:x1, :3], np.zeros((N + 2 * size, N + 2 * size, 3), np.float32)
    v, u = np.mgrid[-1:1:size * 1j, -1:1:size * 1j]
    soft = np.clip((0.96 - np.hypot(u, v)) * 5, 0, 1)[..., None]
    spots = [(x, y) for y in range(0, N + size, size // 3) for x in range(0, N + size, size // 3)]
    for i in rng.permutation(len(spots)):
        x, y = spots[i]
        a, b = rng.integers(0, src.shape[1] - size + 1), rng.integers(0, src.shape[0] - size + 1)
        bit = np.rot90(src[b:b + size, a:a + size], rng.integers(4))
        out[y:y + size, x:x + size] = out[y:y + size, x:x + size] * (1 - soft) + bit * soft
    return out[size // 2:size // 2 + N, size // 2:size // 2 + N]


def mound(im, gone, turns=(180,), scale=1.0, under=None, within=False):
    """The rice of a dish, with what lay on it covered by the same rice, turned. `under` fills what is still open."""
    a = food(im) * (1 - np.clip(nd.gaussian_filter(gone, 3) * 2.2, 0, 1))
    rgb, cover = im[..., :3], a.copy()
    out = rgb * a[..., None]
    room = nd.gaussian_filter(nd.binary_fill_holes(food(im) > 0.4).astype(np.float32), 1) if within else 1
    for d in turns:
        ta, tr = turn(a, d) * room, turn(rgb * a[..., None], d) * (room[..., None] if within else 1)
        more = np.clip(ta, 0, 1) * (1 - cover)
        out += tr * (more / np.maximum(ta, 1e-3))[..., None]
        cover += more
    if under is not None:
        whole = nd.gaussian_filter(nd.binary_fill_holes(cover > 0.4).astype(np.float32), 1)
        more = np.clip(whole - cover, 0, 1)
        out += under * more[..., None]
        cover += more
    rgb, a = out / np.maximum(cover, 1e-3)[..., None], np.clip(cover, 0, 1)
    if scale != 1:
        grow = lambda c: nd.affine_transform(c, np.eye(2) / scale, 479.5 * (1 - 1 / scale), order=1)
        rgb, a = np.stack([grow(rgb[..., i]) for i in range(3)], -1), grow(a)
    return rgb, a


def heap(bed, plate=None):
    rgb, a = bed
    base = PLATE if plate is None else plate
    shade = nd.shift(nd.gaussian_filter(a, 16), (9, 6), order=1)
    return over(base * (1 - 0.45 * shade * (1 - a))[..., None], rgb, a)


def tint(bed, k, only=None):
    rgb, a = bed
    new = np.clip(rgb * np.array(k), 0, 1)
    return (new if only is None else over(rgb, new, only)), a


total = lambda *ms: np.clip(sum(ms), 0, 1)
box = lambda x0, y0, x1, y1: outline([(x0 + 25, y0), (x1 - 25, y0), (x1, y0 + 25), (x1, y1 - 25), (x1 - 25, y1), (x0 + 25, y1), (x0, y1 - 25), (x0, y0 + 25)], feather=5)
noise = lambda seed, soft: nd.gaussian_filter(np.random.default_rng(seed).normal(size=(N, N)), soft)


def blob(r, x=480, y=480, seed=1, wide=1.0):
    """A pool with an uneven edge, as a mask."""
    lumps = noise(seed, 28) * 28 * 3.5 * 14 + noise(seed + 1, 7) * 7 * 3.5 * 4
    return nd.gaussian_filter((np.hypot((XX - x) / wide, YY - y) < r + lumps).astype(np.float32), 1.5)


@cache
def bed(name):
    if name == "jollof":
        return mound(JOLLOF, total(chicken[1], *[p[1] for p in plantain], outline([(600,120),(960,120),(960,960),(470,960),(470,700),(600,640)])), (180, 90, 270, 40), 1.13)
    if name == "fried":
        return mound(FRIED, total(*[nd.maximum_filter(b[1], 9) for b in beef], outline([(390,570),(545,520),(590,520),(570,640),(540,720),(430,700),(415,640)])), (180, 90, 270, 45, 135, 225), 1, quilt(FRIED, (150, 660, 420, 800), 130))
    if name == "spaghetti":
        gone = ((230,195,425,365), (460,215,645,385), (615,325,785,525), (375,405,565,575), (275,565,455,755), (495,535,705,745), (185,435,335,585))
        return mound(PASTA, total(*[box(*g) for g in gone]), (180, 90, 270, 45, 135, 225, 315), 1, quilt(PASTA, (100, 420, 300, 780), 130), True)
    if name == "white":
        grains = quilt(STEW, (150, 330, 390, 700), 110)
        edge = noise(2, 5) * 5 * 3.5 * 5 + noise(5, 40) * 40 * 3.5 * 8
        dome = 1.03 - 0.16 * np.clip(R / 385, 0, 1) ** 4 + 0.03 * (960 - XX - YY) / 960
        return np.clip(grains ** 1.25 * dome[..., None], 0, 1), nd.gaussian_filter((R < 378 + edge).astype(np.float32), 1.2)
    if name == "coconut":
        return tint(bed("white"), (1.0, 0.955, 0.83))
    if name == "basmati":
        strands = np.clip((noise(9, (5, 3)) * 13.5 - 0.35) * 1.2, 0, 1) * np.clip(noise(10, 45) * 200 + 0.7, 0, 1)
        return tint(bed("white"), (1.0, 0.80, 0.2), nd.gaussian_filter(strands, 1) * 0.85)
    r, g, b = (bed("fried")[0][..., i] for i in range(3))
    grain = np.clip(nd.gaussian_filter(((r > g * 0.93) & (g > b * 1.15)).astype(np.float32), 1) * 1.3, 0, 1)
    return tint(bed("fried"), (0.98, 0.58, 0.42) if name == "mexican" else (0.98, 0.84, 0.95), grain * 0.92)


def with_meat(plate, meat):
    if meat == "chicken":
        return lay(plate, chicken, 560, 470, 1.0, 0)
    if meat == "fish":
        plate = lay(plate, fish[0], 420, 385, 0.95, 12, 0.35)
        return lay(plate, fish[1], 585, 590, 0.95, -18, 0.35)
    if meat == "goat":
        for i, x, y, d in ((0, 350, 420, 0), (4, 590, 560, 0), (3, 420, 635, -20), (2, 580, 330, 15), (1, 440, 270, 0)):
            plate = lay(plate, goat[i], x, y, 0.98, d, 0.5)
        return plate
    for i, x, y, d in ((0, 370, 330, 0), (1, 560, 320, 10), (3, 480, 470, 0), (4, 660, 470, 0), (5, 350, 560, 0), (2, 560, 630, 40)):
        plate = lay(plate, beef[i], x, y, 1.02, d)
    return plate


def swallow(name, meat, eba=False):
    """The ball or the rice stays where it is. The beef in the soup beside it is covered with soup, and the meat goes on that."""
    base, clean, gone = {
        "egusi": (EGUSI, (770, 250, 885, 480), ((628,300,790,436), (508,380,694,524), (668,500,846,636), (508,588,652,724), (620,164,716,252))),
        "greens": (KUKA, (300, 780, 440, 888), ((680,325,860,520), (518,436,676,626), (670,476,850,620), (606,638,786,786), (414,620,586,795))),
        "stew": (STEW, (670, 400, 860, 650), ((500,105,650,250), (500,310,680,490), (665,285,840,418), (460,565,790,808))),
    }[name]
    plate = base[..., :3].copy()
    if meat != "beef":
        cover = np.clip(sum(box(*g) for g in gone), 0, 1)
        if name == "egusi":
            cover = cover * (1 - nd.gaussian_filter((food(EGUSI) < 0.5).astype(np.float32), 3))
        plate = over(plate, quilt(base, clean, 120 if name == "stew" else 90), cover)
    if eba:
        ball = nd.gaussian_filter(base[..., :3].min(-1), 1) > 0.42
        lab, _ = nd.label(nd.binary_opening(ball & (XX < 530), iterations=6))
        ball = nd.binary_dilation(nd.binary_fill_holes(lab == lab[480, 260]), iterations=5)
        plate = over(plate, plate * np.array([1.0, 0.89, 0.58]), nd.gaussian_filter(ball.astype(np.float32), 1.5))
    if meat == "chicken":
        plate = lay(plate, chicken, 700, 500, 0.86, 62)
    elif meat == "fish":
        plate = lay(plate, fish[0], 690, 350, 0.82, 70, 0.3)
        plate = lay(plate, fish[1], 680, 640, 0.82, 10, 0.3)
    elif meat == "goat":
        for i, x, y, d in ((0, 640, 440, 0), (4, 760, 380, 0), (3, 760, 590, 0), (2, 610, 690, 30)):
            plate = lay(plate, goat[i], x, y, 0.9, d, 0.35)
    return plate


# ---------------------------------------------------------------- food cut out of photographs
FRIES = [
    [(245,198),(254,184),(275,180),(284,190),(313,228),(328,266),(357,288),(352,310),(338,305),(316,282),(290,247),(256,218)],
    [(311,233),(328,231),(357,247),(385,256),(426,269),(467,275),(466,286),(448,296),(414,297),(382,293),(357,278),(325,256)],
    [(311,166),(338,171),(357,182),(395,193),(429,206),(426,221),(414,227),(382,215),(344,199),(311,187)],
    [(193,168),(205,158),(237,164),(272,174),(270,180),(254,184),(245,196),(221,190),(199,180)],
    [(391,149),(401,143),(433,147),(480,154),(480,186),(445,182),(401,179),(390,165)],
    [(295,348),(313,345),(338,357),(357,379),(382,402),(390,420),(385,430),(357,430),(322,402),(301,376)],
    [(218,398),(262,373),(297,361),(305,379),(275,398),(240,414),(227,408)],
    [(363,247),(401,228),(448,203),(480,187),(480,215),(442,240),(401,259)],
]


@cache
def got(name):
    """A thing to lay on a plate, or a list of them."""
    return {
        "fries": lambda: [cut("fries", p, feather=1) for p in FRIES],
        "egg": lambda: cut("egg", [(95,385),(150,315),(200,292),(270,250),(340,235),(420,240),(470,215),(560,224),(630,262),(690,310),(706,380),(700,480),(680,555),(612,606),(555,635),(470,672),(385,676),(290,642),(185,612),(112,576),(74,520),(78,440)], rounded=10),
        "sandwich": lambda: cut("sandwich", [(330,150),(430,125),(583,95),(535,0),(645,0),(760,45),(890,90),(956,125),(956,160),(930,240),(880,380),(840,480),(820,520),(790,532),(765,510),(720,402),(640,370),(560,325),(480,285),(400,240),(326,210),(350,185)]),
        "toast": lambda: cut("sandwich", [(612,2),(645,2),(760,47),(885,92),(948,128),(915,220),(860,370),(812,482),(798,486),(740,360),(680,235),(625,115),(585,30)]),
        "bread": lambda: [
            cut("bread", [(232,715),(250,690),(300,682),(380,690),(430,700),(447,720),(445,760),(420,790),(370,803),(300,803),(235,797),(225,770)], rounded=8),
            cut("bread", [(181,150),(202,110),(250,75),(310,46),(350,51),(363,80),(357,113),(335,132),(290,125),(230,145),(187,168)], rounded=8),
        ],
        "bolognese": lambda: cut("bolognese", [(250,330),(270,250),(340,130),(430,100),(480,75),(530,70),(640,130),(700,250),(745,330),(745,390),(640,470),(480,494),(340,465),(262,400)], key=lambda c: c.max(-1) - c[..., 2] > 0.1),
        "seafood": lambda: cut("seafood", [(170,180),(240,85),(330,60),(400,8),(480,35),(600,60),(700,140),(745,250),(745,420),(690,490),(600,560),(480,620),(400,628),(300,570),(220,510),(150,430),(150,330)], key=lambda c: (c.max(-1) > 0.3) & warm(c)),
        "prawns": lambda: [
            cut("seafood", [(496,50),(530,40),(575,48),(610,80),(618,100),(634,130),(645,158),(608,157),(596,130),(585,118),(570,135),(545,146),(505,140),(490,115),(492,80)]),
            cut("seafood", [(430,262),(455,250),(475,262),(490,275),(500,252),(520,258),(538,282),(537,300),(525,318),(500,330),(465,328),(440,308),(428,285)]),
            cut("seafood", [(345,70),(372,32),(402,18),(420,24),(408,50),(420,70),(440,85),(450,110),(447,140),(425,162),(390,158),(355,135),(340,105)]),
        ],
        "noodles": lambda: cut("noodles", [(93,540),(108,470),(160,430),(190,360),(260,328),(340,333),(380,350),(436,390),(476,450),(532,545),(528,675),(480,700),(390,768),(270,778),(180,742),(105,670)], key=warm),
        "penne": lambda: cut("penne", [(163,610),(190,470),(250,380),(243,290),(310,260),(355,178),(440,172),(560,193),(650,228),(740,285),(800,335),(818,405),(915,418),(905,530),(885,745),(830,845),(740,832),(642,918),(520,932),(400,892),(250,795),(200,640)], key=lambda c: c[..., 0] - c[..., 2] > 0.2),
        "curry": lambda: cut("curry", [(168,500),(235,330),(330,300),(345,268),(410,268),(450,310),(500,333),(540,350),(612,450),(592,572),(500,642),(390,662),(320,655),(240,575),(178,545)], key=lambda c: (c.max(-1) - c[..., 2] > 0.25) | (c[..., 1] - c[..., 0] > 0.04)),
        "samosa": lambda: [
            cut("samosa", [(493,316),(508,314),(560,326),(608,342),(608,356),(592,388),(560,416),(528,442),(508,460),(498,448),(490,420),(482,400),(488,372),(498,345)]),
            cut("samosa", [(280,133),(292,128),(340,142),(392,156),(390,180),(368,208),(345,250),(318,280),(302,290),(288,262),(274,215),(276,170)]),
            cut("samosa", [(218,68),(232,64),(290,78),(340,94),(346,104),(320,124),(284,134),(276,170),(274,210),(250,222),(232,205),(220,160)]),
        ],
        "yam": lambda: [
            cut("boiled-yam", [(240,50),(290,30),(370,20),(430,12),(480,57),(508,100),(518,140),(518,220),(498,278),(440,300),(360,288),(270,273),(237,210),(232,100)], unit=im_side("boiled-yam"), rounded=12),
            cut("boiled-yam", [(42,200),(90,152),(180,112),(228,110),(232,210),(268,277),(298,287),(230,348),(150,394),(62,372),(4,320),(12,240)], unit=im_side("boiled-yam"), rounded=12),
        ],
        "fried yam": lambda: [cut("fried-yam", [((x - 950) / 1.7593 * 0.75 + 45, y / 1.7593 * 0.75) for x, y in p], unit=im_side("fried-yam")) for p in (
            [(1305,330),(1325,280),(1370,228),(1418,300),(1466,420),(1526,580),(1580,700),(1530,710),(1440,678),(1350,588),(1302,460)],
            [(1350,154),(1476,154),(1530,250),(1608,400),(1686,600),(1590,666),(1544,590),(1474,420),(1404,260),(1354,200)],
            [(1494,112),(1520,92),(1598,94),(1636,180),(1696,350),(1756,520),(1702,580),(1654,520),(1564,330),(1504,200)],
            [(1590,40),(1624,2),(1728,2),(1766,120),(1836,320),(1890,520),(1886,548),(1792,556),(1754,440),(1664,200)],
        )],
        "egg sauce": lambda: cut("egg-sauce", [(66,420),(100,368),(160,373),(180,338),(250,333),(320,343),(340,268),(390,253),(470,290),(510,300),(560,320),(565,268),(600,275),(660,300),(680,345),(712,345),(705,402),(665,440),(680,500),(625,550),(625,610),(545,655),(490,685),(410,670),(370,688),(310,690),(290,660),(210,645),(185,590),(175,552),(110,550),(62,510),(70,470)], unit=im_side("egg-sauce"), key=lambda c: c[..., 0] - c[..., 2] > 0.13),
        "nkwobi": lambda: cut("nkwobi", [(82,195),(113,164),(246,154),(256,62),(297,0),(635,0),(656,82),(738,113),(805,174),(800,226),(748,246),(769,318),(789,410),(810,512),(779,574),(697,615),(656,656),(554,666),(430,707),(328,712),(308,656),(236,656),(205,615),(154,574),(195,512),(164,440),(97,430),(108,359),(133,318),(82,246)], key=lambda c: (c.max(-1) < 0.72) | (c[..., 0] - c[..., 2] > 0.5)),
        "ofada": lambda: [cut("ofada", ring(229, 345, 150, 150), feather=2), cut("ofada", ring(520, 304, 143, 141), feather=2)],
        "ofada stew": lambda: cut("ofada", [(62,530),(170,522),(300,530),(330,482),(420,480),(520,482),(590,520),(642,562),(610,640),(628,720),(590,785),(520,780),(478,745),(470,822),(335,822),(320,730),(260,770),(170,772),(70,745),(28,650),(42,575)], key=lambda c: (c[..., 0] >= c[..., 1] * 0.98) & ((c.max(-1) < 0.62) | (c[..., 0] - c[..., 2] > 0.18))),
        "cereal": lambda: cut("cereal", ring(511, 365, 141, 141), feather=2),
        "bowl": lambda: piece(AKARA, ring(666, 562, 213, 213)),
        "gizzard": lambda: cut("gizzard", GIZZARD, key=lambda c: (c.max(-1) < 0.62) | (c[..., 0] - c[..., 2] > 0.12)),
        "nuggets": lambda: [cut("nuggets", p, rounded=9) for p in NUGGETS],
        "abacha": lambda: cut("abacha", ABACHA, key=lambda c: c[..., 2] - c[..., 0] < 0.05),
    }[name]()


im_side = lambda name: 720 if name != "boiled-yam" else 814
ring = lambda x, y, rx, ry: [(x + rx * np.cos(t), y + ry * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 90, endpoint=False)]
GIZZARD = [(0,390),(60,328),(78,288),(120,300),(162,290),(165,250),(190,238),(250,258),(340,290),(410,310),(480,320),(527,380),(522,420),(578,470),(575,610),(530,645),(605,680),(605,742),(500,732),(495,792),(435,785),(400,800),(340,825),(300,870),(240,885),(190,862),(190,800),(110,795),(40,740),(0,700)]
ABACHA = [(0,365),(25,310),(70,320),(80,250),(115,228),(125,185),(200,165),(265,165),(340,178),(385,150),(420,105),(437,95),(447,150),(460,240),(500,290),(580,350),(613,420),(603,505),(560,532),(500,535),(520,590),(530,640),(400,705),(320,808),(290,770),(180,732),(130,650),(40,612),(5,530),(0,450)]
NUGGETS = [
    [(337,172),(360,147),(400,140),(438,158),(472,187),(467,212),(420,212),(370,203)],
    [(297,222),(340,203),(383,217),(383,250),(368,290),(363,328),(337,332),(322,300)],
    [(397,217),(430,215),(440,242),(473,272),(478,310),(450,335),(402,332),(383,300),(392,250)],
    [(453,222),(490,203),(538,208),(549,240),(547,298),(525,315),(503,300),(492,260),(462,245)],
    [(198,372),(225,351),(268,351),(308,382),(343,432),(342,477),(315,487),(275,453),(217,443),(203,410)],
    [(328,342),(360,338),(410,368),(457,402),(457,438),(425,465),(372,462),(353,410)],
    [(371,502),(400,481),(470,468),(520,463),(557,482),(557,538),(530,575),(490,577),(460,547),(377,528)],
    [(568,402),(590,368),(618,378),(648,422),(702,462),(702,508),(670,545),(622,547),(583,508),(578,460)],
]


def scatter(plate, things, n, x, y, rx, ry, scale, seed=1, turn_by=360, **kw):
    """A pile: the pieces laid at random over an oval, the outer ones first."""
    rng = np.random.default_rng(seed)
    spots = sorted(((1 - (i + 0.5) / n) ** 0.5, i * 2.39996) for i in range(n))[::-1]
    for k, (r, t) in enumerate(spots):
        plate = lay(plate, things[k % len(things)], x + r * rx * np.cos(t), y + r * ry * np.sin(t), scale * rng.uniform(0.92, 1.08), rng.uniform(0, turn_by), flip=bool(rng.integers(2)), **kw)
    return plate


def bowl(plate, x, y, scale, tone=None, cereal=False):
    """The slate bowl of the pap, with something else in it."""
    rgb, a, mid, f = got("bowl")
    if tone is not None:
        inside = np.clip((187 - np.hypot(XX - 666, YY - 562)) / 3, 0, 1)
        flat = nd.gaussian_filter(rgb, (3, 3, 0))
        rgb = over(rgb, flat * np.array(tone), inside * np.clip((flat.min(-1) - 0.35) * 5, 0, 1))
    plate = lay(plate, (rgb, a, mid, f), x, y, scale)
    return lay(plate, got("cereal"), x, y, scale * 1.31) if cereal else plate


TEA, COFFEE, CUSTARD, OAT, MILK, CHEESE = (0.80, 0.52, 0.33), (0.42, 0.25, 0.15), (1.04, 0.90, 0.48), (0.96, 0.87, 0.72), (1.05, 1.07, 1.12), (1.05, 0.80, 0.25)


GOLDEN = (1.14, 1.0, 0.76)


def broth(base, pieces):
    """A bowl of soup without its meat: the same soup, turned, lies over it."""
    gone = np.clip(sum(nd.maximum_filter(p[1], 13) for p in pieces), 0, 1)
    if base is GOAT:
        gone = np.clip(gone + box(330, 330, 520, 440), 0, 1)
    plate, left = base[..., :3].copy(), nd.gaussian_filter(gone, 3)
    for d in (180, 90, 270, 45, 225, 135):
        use = left * (1 - np.clip(turn(gone, d) * 1.5, 0, 1))
        plate = over(plate, turn(base[..., :3], d), use)
        left = left - use
    return plate


def pool(what, *args, plate=None, **kw):
    """Stew or soup on its own on a plate."""
    im, clean, size = {"stew": (STEW, (500, 130, 880, 840), 210), "red": (STEW, (670, 400, 860, 650), 150), "greens": (KUKA, (660, 120, 830, 300), 120),
                       "egg": (np.asarray(Image.open(PHOTOS / "boiled-yam.webp"), np.float32) / 255, (60, 440, 660, 735), 220)}[what]
    return heap((quilt(im, clean, size), blob(*args, **kw)), plate)


def lay_all(plate, *things):
    for t in things:
        plate = lay(plate, *t[:5], **(t[5] if len(t) > 5 else {}))
    return plate


oval = lambda plate, x, y, s=0.95: lay_all(plate, *[(plantain[i], x + dx * s, y + dy * s, s, d) for i, dx, dy, d in ((1, -120, -100, 10), (2, 30, -130, -5), (3, -100, 0, 25), (1, 100, -20, 60), (2, 60, 110, -30), (3, -90, 120, 80), (2, 0, 0, 5))])
legs = lambda plate, tone=None: lay_all(plate, (chicken, 400, 360, 1.05, 0, dict(tone=tone)), (chicken, 565, 600, 1.05, 185, dict(tone=tone)))
steaks = lambda plate, x, y, s=0.9, dry=0.35: lay_all(plate, (fish[0], x - 20, y - 130 * s, s, 12, dict(dry=dry)), (fish[1], x + 30, y + 130 * s, s, -30, dict(dry=dry)))


def creamy():
    """The seafood pasta with cream in place of the tomato: the prawns keep their colour."""
    rgb, a, mid, f = got("seafood")
    keep = np.clip((nd.gaussian_filter(rgb[..., 0] - rgb[..., 1], 3) - 0.24) * 9, 0, 1)
    grey = rgb.mean(-1, keepdims=True)
    return over(np.clip((rgb * 0.3 + grey * 0.7) ** 0.6 * np.array([1.16, 1.08, 0.86]), 0, 1), rgb, keep), a, mid, f


def sauced(*angles):
    """The nkwobi photograph is cut off at the top, so copies of it, turned, fill the round."""
    plate = PLATE
    for i, d in enumerate(angles):
        x, y = (480, 505) if i == len(angles) - 1 else (480 + 60 * np.sin(np.deg2rad(d)), 480 + 60 * np.cos(np.deg2rad(d)))
        plate = lay(plate, got("nkwobi"), x, y, 1.08, d)
    return heap((plate, blob(338, seed=12)))


def gizzard(plate, x, y, s):
    """This photograph is cut off at the left, so a turned copy goes under it."""
    return lay_all(plate, *[(got("gizzard"), x + dx * s, y + dy * s, s, d, dict(tone=(1.12, 0.9, 0.78))) for dx, dy, d in ((-65, 15, 180), (65, 0, 0))])


def isi_ewu():
    plate = sauced(0, 180, 90, 95)
    return lay_all(plate, *[(goat[i], x, y, 0.95, d, dict(dry=0.35, tone=(1.0, 0.85, 0.6))) for i, x, y, d in ((0, 330, 380, 0), (3, 610, 620, 0), (4, 620, 330, 40))])


# ---------------------------------------------------------------- the menu
DISHES = {}
for name in ("jollof", "fried", "coconut", "mexican", "chinese", "basmati"):
    for meat in ("chicken", "fish", "goat", "beef"):
        if (name, meat) not in (("jollof", "chicken"), ("fried", "beef")):  # photographed
            DISHES[f"{name}-rice-{meat}"] = lambda name=name, meat=meat: with_meat(heap(bed(name)), meat)
for meat in ("chicken", "fish", "goat"):
    DISHES[f"white-rice-{meat}"] = lambda meat=meat: swallow("stew", meat)
    DISHES[f"pounded-yam-greens-{meat}"] = lambda meat=meat: swallow("greens", meat)
    DISHES[f"pounded-yam-egusi-{meat}"] = lambda meat=meat: swallow("egusi", meat)
for meat in ("chicken", "fish", "goat", "beef"):
    DISHES[f"eba-greens-{meat}"] = lambda meat=meat: swallow("greens", meat, True)
    DISHES[f"eba-egusi-{meat}"] = lambda meat=meat: swallow("egusi", meat, True)

DISHES |= {
    "ofada-rice": lambda: lay_all(PLATE, (got("ofada stew"), 560, 640, 0.98, 0), (got("ofada")[0], 320, 380, 1.05, 0), (got("ofada")[1], 610, 290, 1.0, 0)),
    # soups and Nigerian plates
    "chicken-pepper-soup": lambda: lay(broth(GOAT, goat), chicken, 470, 480, 0.95, 20),
    "croaker-pepper-soup": lambda: lay_all(broth(FISH, fish), (fish[1], 350, 380, 1.0, 100), (fish[0], 580, 600, 1.0, 195)),
    "cow-head-pepper-soup": lambda: lay_all(broth(GOAT, goat), *[(beef[i], x, y, 1.15, d, dict(tone=(1.1, 1.0, 0.95))) for i, x, y, d in ((0, 330, 340, 0), (3, 560, 380, 30), (4, 380, 600, 60), (1, 630, 590, 0))], (goat[2], 480, 720, 0.9, 80)),
    "cow-tail-pepper-soup": lambda: lay_all(broth(GOAT, goat), *[(goat[i], x, y, s, d, dict(dry=0.6)) for i, x, y, s, d in ((1, 330, 330, 1.35, 60), (4, 600, 350, 1.15, 180), (1, 620, 620, 1.35, 200), (0, 360, 590, 0.95, 160))]),
    "pepper-chicken": lambda: legs(pool("stew", 365), (1.12, 0.86, 0.72)),
    "kayanchikin": lambda: gizzard(broth(GOAT, goat), 480, 480, 0.72),
    "peppered-gizzard": lambda: gizzard(PLATE, 480, 480, 1.05),
    "nkwobi": lambda: sauced(90, 270, 180, 0),
    "isi-ewu": isi_ewu,
    "abacha": lambda: lay(PLATE, got("abacha"), 480, 480, 1.0),
    # breakfast
    "tea-and-milk": lambda: bowl(bowl(PLATE, 410, 510, 1.15, TEA), 730, 320, 0.55, MILK),
    "tea-and-bread": lambda: lay_all(bowl(PLATE, 640, 620, 0.92, TEA), (got("bread")[0], 290, 370, 1.6, 60), (got("bread")[0], 440, 300, 1.6, 75), (got("bread")[0], 590, 270, 1.6, 85)),
    "custard-and-akara": lambda: bowl(AKARA[..., :3], 666, 562, 1.0, CUSTARD),
    "tea-and-toast": lambda: lay_all(bowl(PLATE, 670, 640, 0.9, TEA), (got("toast"), 330, 400, 0.95, 20), (got("toast"), 500, 290, 0.95, -25)),
    "cereal": lambda: bowl(bowl(PLATE, 440, 530, 1.4, MILK, cereal=True), 740, 260, 0.6, MILK),
    "chips-and-eggs": lambda: lay_all(scatter(PLATE, got("fries"), 80, 480, 350, 290, 190, 1.15, tone=GOLDEN), (got("egg"), 370, 650, 0.55, 0), (got("egg"), 660, 630, 0.52, 130)),
    "chips-and-egg-sauce": lambda: lay(scatter(PLATE, got("fries"), 76, 480, 330, 290, 180, 1.15, tone=GOLDEN), got("egg sauce"), 490, 650, 0.82),
    "plantain-and-egg-sauce": lambda: pool("egg", 205, 620, 600, 6, plate=oval(PLATE, 330, 390, 1.2)),
    "fried-plantain-and-egg-sauce": lambda: lay(oval(PLATE, 480, 310, 1.15), got("egg sauce"), 480, 660, 0.78),
    "sandwich": lambda: bowl(lay(PLATE, got("sandwich"), 460, 420, 1.12, 10), 690, 700, 0.72, COFFEE),
    "boiled-yam-and-fish-sauce": lambda: steaks(pool("red", 230, 620, 590, wide=0.95, plate=lay_all(PLATE, (got("yam")[1], 250, 560, 0.95, 0), (got("yam")[0], 420, 330, 0.95, 0))), 625, 590, 0.78),
    "fried-yam-and-egg-sauce": lambda: pool("egg", 185, 480, 650, 6, wide=1.35, plate=scatter(PLATE, got("fried yam"), 18, 480, 320, 230, 130, 1.0, 3, tone=(1.25, 1.12, 0.95))),
    "boiled-yam-and-vegetable-sauce": lambda: pool("greens", 240, 610, 600, 7, plate=lay_all(PLATE, (got("yam")[1], 250, 560, 0.95, 0), (got("yam")[0], 420, 330, 0.95, 0))),
    "chicken-curry-sauce": lambda: lay(heap(bed("white")), got("curry"), 480, 480, 1.3),
    "liver-sauce": lambda: lay_all(pool("stew", 350, seed=4), *[(beef[i], x, y, 1.05, d, dict(tone=(0.95, 0.72, 0.68))) for i, x, y, d in ((0, 330, 340, 40), (1, 560, 300, 80), (2, 420, 520, 0), (3, 640, 480, 20), (4, 370, 680, 90), (5, 570, 680, 10))]),
    "gizzard-sauce": lambda: gizzard(pool("stew", 375, seed=8), 480, 480, 0.75),
    # pasta and the rest
    "seafood-pasta-cream": lambda: lay(PLATE, creamy(), 480, 480, 1.25, 140),
    "seafood-pasta-jollof": lambda: lay(PLATE, got("seafood"), 480, 480, 1.25),
    "chicken-pasta": lambda: lay(lay(PLATE, got("penne"), 480, 480, 1.0), chicken, 500, 460, 1.0, 10),
    "spaghetti-noodles": lambda: lay(PLATE, got("noodles"), 480, 480, 1.62),
    "spaghetti-bolognese": lambda: lay(PLATE, got("bolognese"), 480, 480, 1.55),
    "spaghetti-jollof-chicken": lambda: with_meat(heap(bed("spaghetti")), "chicken"),
    "noodles-and-egg": lambda: lay(lay(PLATE, got("noodles"), 480, 480, 1.62, 90), got("egg"), 490, 480, 0.62, 20),
    "special-noodles": lambda: lay_all(lay(PLATE, got("noodles"), 480, 480, 1.62, 200), *[(beef[i], x, y, 0.9, d) for i, x, y, d in ((0, 330, 380, 0), (4, 610, 620, 0), (3, 480, 300, 40))], (got("prawns")[0], 620, 400, 1.0, 0), (got("prawns")[1], 380, 600, 1.1, 60), (got("prawns")[2], 500, 480, 1.0, 20)),
    "fries-cheese-and-chicken": lambda: bowl(lay(scatter(PLATE, got("fries"), 76, 420, 350, 260, 200, 1.15, 5, tone=GOLDEN), chicken, 410, 610, 0.95, 40), 725, 560, 0.72, CHEESE),
    "bbq-chicken": lambda: legs(PLATE, (1.35, 0.92, 0.75)),
    "bbq-fish": lambda: oval(steaks(scatter(PLATE, got("fries"), 48, 640, 340, 190, 170, 1.1, 7, tone=GOLDEN), 340, 470, 1.05, 1.1), 640, 700, 0.75),
    "chicken-nuggets": lambda: scatter(scatter(PLATE, got("fries"), 70, 480, 320, 290, 160, 1.15, 9, tone=GOLDEN), got("nuggets"), 9, 480, 640, 240, 110, 1.15, tone=(1.25, 1.1, 1.0)),
    "gizz-dodo": lambda: gizzard(oval(oval(PLATE, 330, 480, 1.1), 650, 480, 1.1), 480, 480, 0.62),
    "samosa": lambda: lay_all(PLATE, *[(got("samosa")[i], x, y, 2.35, d, dict(tone=(1.12, 1.05, 0.95))) for i, x, y, d in ((0, 330, 330, 0), (1, 620, 310, 60), (0, 350, 620, 250), (1, 630, 620, 170))]),
    "beef-dodo": lambda: lay_all(oval(oval(PLATE, 340, 480, 1.1), 640, 480, 1.1), *[(beef[i], x, y, 1.15, d) for i, x, y, d in ((0, 380, 360, 0), (1, 580, 380, 0), (3, 480, 510, 0), (4, 640, 570, 0), (5, 350, 590, 0), (2, 530, 690, 70))]),
}


def save(name, rgb, out):
    im = Image.fromarray((np.dstack([np.clip(rgb, 0, 1), EDGE]) * 255).round().astype(np.uint8), "RGBA")
    for w in (960, 640, 400, 240):
        im.resize((w, w), Image.LANCZOS).save(out / f"{name}-{w}.webp", quality=80, method=5)


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else SRC
    out.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or DISHES:
        save(name, DISHES[name](), out)
