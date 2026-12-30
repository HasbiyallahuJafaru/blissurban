"""Cuts drinks out of the makers' own product pictures and saves each at three heights in public/menu.

    python scripts/drink-cuts.py CACHE_DIR

The pictures come from the makers' sites, the Nigerian one where there is one. They and the names on them belong
to those companies: ask them, or photograph the hotel's own stock and add the photo in the Studio, which wins.
Each outline is in pixels of the picture: (origin x, origin y, scale) and then points as (x, y) / scale + origin.
"""
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

NB = "https://www.nbplc.com/storage/"
CHI = "https://chivitahollandia.com/"


def box(l, t, r, b):
    return [(l, t), (r, t), (r, b), (l, b)]


def turned(axis, sides):
    """The outline of something round, from half its width at each height."""
    return [(axis - w, y) for y, w in sides] + [(axis + w, y) for y, w in reversed(sides)]


GROUP = 1.1618  # the brewery's group pictures were measured on a sheet at this scale
CUTS = {
    "star": (NB + "2021/11/ST-min-removebg-min-1.png", (0, 0, GROUP), box(249, 40, 399, 616)),
    "climax": (NB + "2021/10/climax-blue-bottle-new-min.png", (190, 30, 3), [
        (165, 40), (155, 165), (150, 185), (173, 195), (108, 320), (58, 450), (45, 560), (48, 680), (60, 850),
        (72, 960), (80, 1000), (62, 1060), (40, 1180), (38, 1300), (55, 1420), (80, 1462), (200, 1470), (420, 1466),
        (450, 1420), (470, 1290), (462, 1180), (430, 1080), (415, 1010), (425, 960), (440, 850), (455, 680),
        (455, 560), (442, 450), (397, 320), (337, 195), (355, 185), (350, 165), (348, 40), (255, 30)]),
    "desperados": (NB + "2024/04/desperados-pack-1.png", (0, 0, GROUP), box(1520 - 1285.4, 20, 1679 - 1285.4, 616)),
    "goldberg": (NB + "2021/10/goldberg-bottle-new2-min.png", (0, 0, GROUP), box(98, 18, 251, 608)),
    "legend": (NB + "2021/10/legend-bottle-new-min.png", (0, 0, GROUP), box(46, 38, 190, 590)),
    "life": (NB + "2025/05/life-ber-min.png", (0, 0, GROUP), box(5, 66, 158, 628)),
    "star-lite": (NB + "2021/10/starlite-bottle-min.png", (0, 0, GROUP), box(239, 20, 402, 605)),
    "star-radler": (NB + "2021/12/radler-citruc-min.png", (0, 0, GROUP), box(235, 14, 397, 615)),
    "maltina-can": (NB + "2021/11/malt-2-min-1.png", (0, 0, 1.609), box(55, 245, 264, 622)),
    "maltina-plastic": (NB + "2021/11/malt-2-min-1.png", (0, 0, 1.609), box(436, 90, 590, 620)),
    "4th-street": (NB + "2025/11/16.jpg", (400, 40, 1.47), turned(211, [
        (24, 66), (30, 69), (100, 71), (150, 72), (160, 69), (340, 69), (380, 79), (420, 113), (460, 152),
        (500, 173), (540, 179), (1180, 177), (1400, 177), (1430, 165), (1444, 130)])),
    "power-horse": ("https://cdn.prod.website-files.com/6320304fe41808c6d07e47de/633167133b4a475ec40633ef_original%20can%201.png", (0, 0, 1), None),
    "chivita-active": (CHI + "chivita-banner-2026.webp", (700, 540, 1), [
        (896, 88), (904, 73), (930, 67), (965, 67), (990, 75), (998, 90), (1015, 93), (1055, 172), (1058, 188),
        (1065, 330), (1065, 460), (1062, 700), (1052, 824), (840, 821), (831, 500), (832, 188), (847, 165), (877, 92)]),
    "chivita-exotic": (CHI + "chivita-banner-2026.webp", (700, 540, 1), [
        (369, 98), (375, 92), (460, 91), (467, 98), (470, 146), (552, 151), (550, 275), (546, 277), (540, 834),
        (298, 834), (291, 275), (288, 273), (285, 151), (367, 147)]),
    "hollandia": (CHI + "hollandia-banner-2026.webp", (680, 690, 1), [
        (515, 50), (522, 46), (582, 46), (589, 50), (590, 87), (655, 91), (654, 188), (650, 190), (647, 621),
        (458, 621), (456, 190), (452, 187), (452, 91), (514, 88)]),
    "viju-wheat": ("https://vijufamily.com/wp-content/uploads/2026/08/v_smartic-1-1024x683.jpeg", (410, 30, 2.1), [
        (191, 52), (205, 42), (325, 42), (337, 53), (342, 96), (414, 104), (458, 137), (460, 170), (453, 300),
        (450, 560), (438, 1000), (428, 1322), (73, 1332), (40, 1120), (38, 640), (42, 285), (39, 268), (47, 117),
        (62, 102), (181, 93)]),
    "martinellis-cider": ("https://www.martinellis.com/wp-content/uploads/2022/10/pb-sparkling_370x470.png", (150, 60, 3.55), [
        (x - 514, y) for x, y in [
            (666, 30), (666, 130), (650, 400), (620, 505), (590, 610), (570, 740), (567, 1260), (600, 1300),
            (870, 1300), (906, 1260), (906, 700), (855, 505), (828, 400), (812, 130), (804, 20), (740, 10)]]),
    "william-lawson": ("https://dzg41svp2kjp0.cloudfront.net/wp-content/uploads/2023/10/16091651/WilliamLawsons_website_OurWhiskey_bottles_2.png",
                       (0, 0, 1.44), [(0, 0), (320, 0), (320, 1170), (290, 1190), (200, 1199), (100, 1199), (30, 1188), (0, 1165)]),
    "remy-martin": ("https://static-prod.remymartin.com/app/uploads/2025/10/collection-remy-martin-vsop-2025-lps-251029-01.jpg", (160, 20, 1.9), turned(233, [
        (45, 54), (60, 56), (125, 57), (460, 57), (500, 64), (560, 93), (640, 129), (720, 157), (800, 177),
        (860, 181), (950, 181), (1050, 177), (1200, 170), (1290, 165), (1308, 145), (1317, 90)])),
}

cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
for slug, (url, (ox, oy, scale), points) in CUTS.items():
    file = cache / url.rsplit("/", 1)[1]
    if not file.exists():
        subprocess.run(["curl", "-sfL", "--ssl-no-revoke", "-o", str(file), url], check=True)
    whole = Image.open(file).convert("RGBA")
    # Half clear is shadow or reflection.
    alpha = whole.getchannel("A").point(lambda a: max(0, min(255, int((a - 140) * 2.4))))
    if points:
        mask = Image.new("L", (whole.width * 4, whole.height * 4))
        ImageDraw.Draw(mask).polygon([((x / scale + ox) * 4, (y / scale + oy) * 4) for x, y in points], fill=255)
        alpha = ImageChops.multiply(alpha, mask.resize(whole.size, Image.LANCZOS))
    whole.putalpha(alpha)
    cut = whole.crop(alpha.point(lambda a: 255 * (a > 40)).getbbox())
    for h in (360, 720, 1200):
        tall = min(h, cut.height * 2)
        # Clear pixels carry no colour into the edge.
        at = cut.convert("RGBa").resize((round(cut.width * tall / cut.height), tall), Image.LANCZOS).convert("RGBA")
        edge = at.getchannel("A")
        at = at.convert("RGB").filter(ImageFilter.UnsharpMask(1.2, 70 if tall > cut.height else 35, 2)).convert("RGBA")
        at.putalpha(edge)
        at.save(f"public/menu/{slug}-{h}.webp", quality=80 if h == 1200 else 88, method=6)
    print(slug, cut.size)
