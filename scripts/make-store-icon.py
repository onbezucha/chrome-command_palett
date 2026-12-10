"""Ikona Command Palette: modrý zaoblený čtverec s bílou „command bar“ pilulkou a lupou.
Výstup: public/icons/icon-{16,32,48,128}.png a store/icon-128.png"""
from pathlib import Path
from PIL import Image, ImageDraw

S = 1024
root = Path(__file__).resolve().parent.parent

def artwork(margin: float) -> Image.Image:
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    m = round(S * margin)
    box = (m, m, S - m, S - m)
    w = S - 2 * m
    # gradient 0bbbef -> 0a5fd8
    grad = Image.new("RGBA", (S, S))
    gp = grad.load()
    for y in range(S):
        t = y / (S - 1)
        c = (round(0x0b + (0x0a - 0x0b) * t), round(0xbb + (0x5f - 0xbb) * t), round(0xef + (0xd8 - 0xef) * t), 255)
        for x in range(S):
            gp[x, y] = c
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius=round(w * 0.24), fill=255)
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)
    # bílá pilulka (command bar)
    pw, ph = w * 0.72, w * 0.34
    cx, cy = S / 2, S / 2
    d.rounded_rectangle((cx - pw / 2, cy - ph / 2, cx + pw / 2, cy + ph / 2), radius=ph / 2, fill=(255, 255, 255, 255))
    # lupa
    ink = (10, 84, 200, 255)
    r = ph * 0.20
    lx, ly = cx - pw / 2 + ph * 0.58, cy - ph * 0.04
    lw = round(ph * 0.085)
    d.ellipse((lx - r, ly - r, lx + r, ly + r), outline=ink, width=lw)
    d.line((lx + r * 0.72, ly + r * 0.72, lx + r * 1.55, ly + r * 1.55), fill=ink, width=lw)
    # kurzor / text
    kx = lx + r * 2.5
    d.rounded_rectangle((kx, cy - ph * 0.22, kx + lw, cy + ph * 0.22), radius=lw / 2, fill=ink)
    d.rounded_rectangle((kx + lw * 3, cy - lw / 2, kx + lw * 3 + pw * 0.22, cy + lw / 2), radius=lw / 2, fill=(10, 84, 200, 110))
    return img

for size in (16, 32, 48, 128):
    margin = 0.0625 if size == 128 else 0.02
    artwork(margin).resize((size, size), Image.LANCZOS).save(root / f"public/icons/icon-{size}.png")
(root / "store").mkdir(exist_ok=True)
artwork(0.0625).resize((128, 128), Image.LANCZOS).save(root / "store/icon-128.png")
artwork(0.0).resize((512, 512), Image.LANCZOS).save(root / "store/icon-512.png")
