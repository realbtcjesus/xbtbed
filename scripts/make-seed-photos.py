"""Draws simple illustrated placeholder photos for the test listings (public/seed/).
Run: python3 scripts/make-seed-photos.py
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

W, H = 1000, 750
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "seed")
os.makedirs(OUT, exist_ok=True)

THEMES = {
    "beach": dict(sky=((255, 196, 140), (120, 190, 235)), ground=(236, 214, 168), water=(40, 140, 190)),
    "mountain": dict(sky=((190, 220, 245), (95, 150, 210)), ground=(70, 115, 80), peak=(235, 240, 245)),
    "desert": dict(sky=((255, 170, 110), (250, 215, 160)), ground=(205, 140, 90)),
    "lake": dict(sky=((250, 220, 190), (150, 190, 225)), ground=(80, 125, 75), water=(70, 130, 170)),
    "city": dict(sky=((255, 205, 170), (110, 140, 200)), ground=(90, 90, 100)),
    "forest": dict(sky=((215, 235, 240), (140, 185, 210)), ground=(55, 95, 60)),
}


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sky(d, top, bottom, horizon):
    for y in range(horizon):
        d.line([(0, y), (W, y)], fill=lerp(bottom, top, 1 - y / horizon))


def house(d, x, y, w, h, wall, roof, rnd):
    d.rectangle([x, y, x + w, y + h], fill=wall)
    d.polygon([(x - 18, y), (x + w / 2, y - h * 0.55), (x + w + 18, y)], fill=roof)
    door_w = w * 0.16
    d.rectangle([x + w * 0.42, y + h * 0.45, x + w * 0.42 + door_w, y + h], fill=lerp(roof, (40, 30, 20), 0.5))
    for wx in (0.12, 0.66):
        d.rectangle([x + w * wx, y + h * 0.25, x + w * wx + w * 0.2, y + h * 0.55], fill=(255, 226, 150) if rnd.random() > 0.4 else (200, 225, 240))


def interior(rnd, seed):
    """A simple room: wall, floor, window, sofa or bed."""
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    wall = rnd.choice([(238, 232, 222), (226, 234, 230), (240, 228, 214), (222, 228, 238)])
    floor = rnd.choice([(176, 132, 92), (150, 112, 80), (196, 170, 140)])
    d.rectangle([0, 0, W, H * 0.68], fill=wall)
    d.rectangle([0, H * 0.68, W, H], fill=floor)
    for i in range(0, W, 80):
        d.line([(i, H * 0.68), (i - 120, H)], fill=lerp(floor, (0, 0, 0), 0.12), width=2)
    wx = rnd.randint(80, 520)
    d.rectangle([wx, 90, wx + 360, 380], fill=(255, 255, 255))
    for y in range(100, 370):
        d.line([(wx + 10, y), (wx + 350, y)], fill=lerp((150, 200, 240), (220, 240, 250), (y - 100) / 270))
    d.line([(wx + 180, 100), (wx + 180, 370)], fill=(255, 255, 255), width=8)
    accent = rnd.choice([(60, 90, 140), (170, 80, 60), (70, 120, 90), (200, 150, 60)])
    if seed % 2 == 0:  # sofa
        d.rounded_rectangle([200, 400, 800, 560], 30, fill=accent)
        d.rounded_rectangle([170, 440, 260, 590], 20, fill=lerp(accent, (0, 0, 0), 0.15))
        d.rounded_rectangle([740, 440, 830, 590], 20, fill=lerp(accent, (0, 0, 0), 0.15))
        d.rounded_rectangle([380, 600, 620, 640], 10, fill=(120, 90, 60))
    else:  # bed
        d.rounded_rectangle([220, 330, 780, 420], 20, fill=lerp(accent, (0, 0, 0), 0.2))
        d.rounded_rectangle([200, 420, 800, 600], 24, fill=(250, 250, 248))
        d.rounded_rectangle([200, 500, 800, 600], 24, fill=accent)
        d.rounded_rectangle([260, 430, 440, 480], 16, fill=(235, 235, 230))
        d.rounded_rectangle([560, 430, 740, 480], 16, fill=(235, 235, 230))
    d.ellipse([860, 300, 960, 400], fill=(80, 140, 80))
    d.rectangle([895, 400, 925, 560], fill=(150, 110, 80))
    return img


def exterior(theme, rnd):
    t = THEMES[theme]
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    horizon = int(H * rnd.uniform(0.55, 0.65))
    sky(d, t["sky"][1], t["sky"][0], horizon)
    sx, sy = rnd.randint(120, 880), rnd.randint(60, 200)
    d.ellipse([sx - 45, sy - 45, sx + 45, sy + 45], fill=(255, 240, 200))
    if theme == "mountain":
        for i in range(4):
            px = rnd.randint(-100, W)
            ph = rnd.randint(200, 330)
            d.polygon([(px - 260, horizon), (px, horizon - ph), (px + 260, horizon)], fill=lerp((90, 110, 140), (60, 80, 100), i / 4))
            d.polygon([(px - 55, horizon - ph + 70), (px, horizon - ph), (px + 55, horizon - ph + 70)], fill=t["peak"])
    if theme == "city":
        x = 0
        while x < W:
            bw, bh = rnd.randint(50, 110), rnd.randint(120, 330)
            d.rectangle([x, horizon - bh, x + bw, horizon], fill=lerp((70, 80, 110), (110, 110, 140), rnd.random()))
            for wy in range(horizon - bh + 15, horizon - 10, 28):
                for wx in range(x + 8, x + bw - 10, 20):
                    if rnd.random() > 0.45:
                        d.rectangle([wx, wy, wx + 8, wy + 12], fill=(255, 220, 140))
            x += bw + rnd.randint(2, 10)
    d.rectangle([0, horizon, W, H], fill=t["ground"])
    if "water" in t:
        top = horizon + (0 if theme == "beach" else 40)
        d.rectangle([0, top, W, top + 90], fill=t["water"])
        for _ in range(30):
            wx, wy = rnd.randint(0, W), rnd.randint(top + 5, top + 85)
            d.line([(wx, wy), (wx + 30, wy)], fill=(220, 240, 250), width=2)
    if theme in ("forest", "mountain", "lake"):
        for _ in range(26):
            tx, ty = rnd.randint(0, W), rnd.randint(horizon - 10, H - 40)
            s = 30 + (ty - horizon) * 0.35
            d.polygon([(tx - s * 0.5, ty), (tx, ty - s * 1.8), (tx + s * 0.5, ty)], fill=lerp((30, 70, 40), (60, 110, 60), rnd.random()))
    if theme == "desert":
        for _ in range(8):
            cx, cy = rnd.randint(0, W), rnd.randint(horizon + 20, H - 20)
            d.rounded_rectangle([cx - 8, cy - 70, cx + 8, cy], 8, fill=(70, 120, 70))
            d.rounded_rectangle([cx - 30, cy - 50, cx - 22, cy - 25], 4, fill=(70, 120, 70))
    hw, hh = rnd.randint(240, 320), rnd.randint(150, 200)
    hx, hy = rnd.randint(150, W - hw - 150), horizon + rnd.randint(40, 110) - hh
    wall = rnd.choice([(245, 240, 230), (200, 90, 60), (90, 120, 150), (230, 210, 170), (120, 85, 60)])
    roof = rnd.choice([(70, 60, 60), (150, 60, 40), (50, 70, 90), (100, 70, 50)])
    house(d, hx, hy, hw, hh, wall, roof, rnd)
    return img.filter(ImageFilter.SMOOTH)


def main():
    themes = ["beach", "mountain", "desert", "lake", "city", "forest"]
    n = 0
    for i in range(14):
        rnd = random.Random(1000 + i)
        theme = themes[i % len(themes)]
        for j in range(5):
            img = exterior(theme, rnd) if j in (0, 3) else interior(rnd, i * 5 + j)
            img.save(os.path.join(OUT, f"listing-{i:02d}-{j}.jpg"), quality=82)
            n += 1
    print(f"made {n} photos in {os.path.abspath(OUT)}")


if __name__ == "__main__":
    main()
