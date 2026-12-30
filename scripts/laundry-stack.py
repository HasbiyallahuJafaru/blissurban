"""Sets a stack of folded, pressed shirts on a linen-covered table, for the laundry page and its medallion.
Writes public/laundry/pressed-{640,1024,1600,2000}.webp.

    python scripts/laundry-stack.py

scripts/laundry/stack.webp is cut out of https://www.pexels.com/photo/8346226/ (Pexels License, no credit needed).
The wall and the table are drawn here. Needs Pillow, numpy and scipy.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

W, H = 2000, 1040
MIDDLE, FOOT, WIDE = 1480, 800, 860  # where the stack stands, and how wide it is
EDGE = 715  # the far edge of the table

rng = np.random.default_rng(3)
y, x = np.mgrid[0:H, 0:W].astype(float)


def grain(size, blur):
    """Smooth noise between about -1 and 1, stretched over the picture."""
    noise = Image.fromarray(rng.normal(size=size).astype("float32")).resize((W, H), Image.BICUBIC)
    noise = gaussian_filter(np.asarray(noise), blur)
    return noise / noise.std() / 2


# A plain plaster wall with soft window light falling on it behind the stack.
pool = np.exp(-(((x - MIDDLE - 60) / 640) ** 2 + ((y - 330) / 400) ** 2))
wall = (0.05 + 0.4 * pool) * (1 + 0.035 * grain((26, 50), 6) + 0.012 * grain((H, W), 0.7))

# Linen: threads both ways, closing up towards the far edge.
depth = np.clip((y - EDGE) / (H - EDGE), 0, 1)
threads = 0.05 * grain((H, 60), 0.6) + 0.05 * grain((40, W), 0.6)
lamp = np.exp(-(((x - MIDDLE) / 720) ** 2 + ((y - 850) / 330) ** 2))
linen = (0.04 + 0.5 * lamp) * (1 + threads * (0.3 + depth)) * (1 - 0.35 * depth)

over = np.clip((y - EDGE) / 5 + 0.5, 0, 1)
scene = (wall * (1 - over) + linen * over)[..., None] * [1.0, 0.92, 0.81] * 255
scene = Image.fromarray(scene.clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.8))

stack = Image.open("scripts/laundry/stack.webp").convert("RGBA")
stack = stack.resize((WIDE, round(stack.height * WIDE / stack.width)), Image.LANCZOS)
tall = stack.height
left, top = MIDDLE - WIDE // 2, FOOT - tall


def shade(box, blur, strength):
    """A soft shadow, multiplied into the scene."""
    global scene
    mask = Image.new("L", (W, H))
    ImageDraw.Draw(mask).ellipse(box, fill=round(255 * strength))
    scene = Image.composite(Image.new("RGB", (W, H), (8, 6, 5)), scene, mask.filter(ImageFilter.GaussianBlur(blur)))


shade((left - 30, FOOT - 60, left + WIDE + 30, FOOT + 60), 34, 0.75)
shade((left + 15, FOOT - 22, left + WIDE - 15, FOOT + 13), 7, 0.95)

# The same light on the cloth: warm, weaker towards the foot and the sides.
v, u = np.mgrid[0:tall, 0:WIDE]
light = 1.0 - 0.2 * (v / tall) ** 1.6 - 0.25 * np.abs(u / WIDE - 0.5) ** 1.5
rgb = np.asarray(stack.convert("RGB")).astype(float) * light[..., None] * [1.0, 0.95, 0.88]
scene.paste(Image.fromarray(rgb.clip(0, 255).astype("uint8")), (left, top), stack.getchannel("A"))

os.makedirs("public/laundry", exist_ok=True)
for w in (640, 1024, 1600, W):
    scene.resize((w, round(H * w / W)), Image.LANCZOS).save(f"public/laundry/pressed-{w}.webp", quality=84, method=6)
