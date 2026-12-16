#!/usr/bin/env python3
"""
Rebuilds public/textures/lfp/label-danger.jpg (the DANGER label on the LFP battery model).

Everything on the label is drawn here with plain Pillow shapes (polygons, lines, circles):
no icon set, clip art or third-party image is used. The pictograms follow the *meaning* of
common safety signs (read the manual, no open flame, keep dry, no short circuit, keep away
from children, flammable, electricity, general warning) but are the project's own drawings.
Text font: Cairo (SIL OFL 1.1) from the `@fontsource/cairo` npm package.

    python scripts/label-danger.py            (run from packages/lab; needs Pillow)

Output: 512 x 248 px RGB JPEG, same size and layout as the earlier texture.
Licence of the output: CC BY 4.0, Renewable Energy Power of Iraq (Energco) team, SolarMind-XR.
"""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
LAB = os.path.dirname(HERE)
OUT = os.path.join(LAB, "public", "textures", "lfp", "label-danger.jpg")

W, H = 512, 248
S = 4  # supersampling factor (draw at 4x, then downscale for smooth edges)

RED = (206, 30, 51)
INK = (33, 33, 31)
PAPER = (246, 246, 244)
WHITE = (255, 255, 255)
CORNER = (239, 247, 249)

LINES = [
    "- Do not open, crush or puncture the battery.",
    "- Keep away from fire, heat sources and water.",
    "- Do not short-circuit the terminals.",
    "- Heavy: lift with two people.",
    "- Keep out of reach of children.",
]


def font(weight, size):
    """Cairo latin subset from @fontsource/cairo (hoisted to the repo root or local)."""
    name = f"cairo-latin-{weight}-normal.woff"
    for base in (os.path.join(LAB, "node_modules"), os.path.join(LAB, "..", "..", "node_modules")):
        p = os.path.join(base, "@fontsource", "cairo", "files", name)
        if os.path.exists(p):
            return ImageFont.truetype(p, size * S)
    sys.exit(f"font {name} not found: run `npm install` first")


def s(v):
    return int(round(v * S))


# ---------------------------------------------------------------- pictogram primitives

def teardrop(cx, cy, w, h, steps=120):
    """Drop pointing up: cusp at (cx, cy-h), round bottom at (cx, cy+h)."""
    pts = []
    for i in range(steps + 1):
        t = 2 * math.pi * i / steps
        x = cx + w * math.sin(t) * math.sin(t / 2)
        y = cy - h * math.cos(t)
        pts.append((s(x), s(y)))
    return pts


def flame(d, cx, cy, r):
    """Flame: an upward drop with a bent tip, and a lighter inner tongue."""
    pts = []
    steps = 120
    for i in range(steps + 1):
        t = 2 * math.pi * i / steps
        x = cx + 0.62 * r * math.sin(t) * math.sin(t / 2) ** 0.8
        y = cy + 0.12 * r - 0.78 * r * math.cos(t)
        # lean the upper part to the right a little
        x += 0.38 * r * max(0.0, (cy - y) / r) ** 2
        pts.append((s(x), s(y)))
    d.polygon(pts, fill=INK)
    # a second, smaller tongue on the left
    tongue = [(cx - 0.5 * r, cy + 0.2 * r), (cx - 0.52 * r, cy - 0.22 * r), (cx - 0.34 * r, cy - 0.02 * r), (cx - 0.2 * r, cy + 0.3 * r)]
    d.polygon([(s(x), s(y)) for x, y in tongue], fill=INK)
    d.polygon(teardrop(cx + 0.02 * r, cy + 0.42 * r, 0.2 * r, 0.3 * r), fill=PAPER)


def drop(d, cx, cy, r):
    d.polygon(teardrop(cx, cy + 0.08 * r, 0.55 * r, 0.7 * r), fill=INK)


def book(d, cx, cy, r):
    """Open manual: two pages with a spine."""
    t = 0.09 * r
    for side in (-1, 1):
        x0, x1 = cx + side * 0.06 * r, cx + side * 0.62 * r
        pts = [(x0, cy - 0.42 * r), (x1, cy - 0.5 * r), (x1, cy + 0.38 * r), (x0, cy + 0.46 * r)]
        d.polygon([(s(x), s(y)) for x, y in pts], fill=INK)
        # three text lines on each page
        for k in range(3):
            y = cy - 0.22 * r + k * 0.24 * r
            xa, xb = cx + side * 0.18 * r, cx + side * 0.5 * r
            d.line([(s(min(xa, xb)), s(y)), (s(max(xa, xb)), s(y - side * 0.0))], fill=PAPER, width=s(t * 0.8))


def short_circuit(d, cx, cy, r):
    """Two terminals (+ and -) joined by a wire across the top."""
    lw = s(0.1 * r)
    for side, sign in ((-1, "+"), (1, "-")):
        x = cx + side * 0.36 * r
        d.rectangle([s(x - 0.2 * r), s(cy + 0.05 * r), s(x + 0.2 * r), s(cy + 0.45 * r)], fill=INK)
        # mark inside the terminal block
        d.line([(s(x - 0.1 * r), s(cy + 0.25 * r)), (s(x + 0.1 * r), s(cy + 0.25 * r))], fill=PAPER, width=s(0.06 * r))
        if sign == "+":
            d.line([(s(x), s(cy + 0.15 * r)), (s(x), s(cy + 0.35 * r))], fill=PAPER, width=s(0.06 * r))
    # wire: up from each terminal and across
    xl, xr = cx - 0.36 * r, cx + 0.36 * r
    d.line([(s(xl), s(cy + 0.05 * r)), (s(xl), s(cy - 0.4 * r)), (s(xr), s(cy - 0.4 * r)), (s(xr), s(cy + 0.05 * r))],
           fill=INK, width=lw, joint="curve")


def child(d, cx, cy, r):
    """Small child figure: head, body, arms and legs."""
    d.ellipse([s(cx - 0.17 * r), s(cy - 0.62 * r), s(cx + 0.17 * r), s(cy - 0.28 * r)], fill=INK)
    d.rounded_rectangle([s(cx - 0.2 * r), s(cy - 0.24 * r), s(cx + 0.2 * r), s(cy + 0.18 * r)], radius=s(0.08 * r), fill=INK)
    lw = s(0.11 * r)
    d.line([(s(cx - 0.18 * r), s(cy - 0.18 * r)), (s(cx - 0.42 * r), s(cy + 0.06 * r))], fill=INK, width=lw)
    d.line([(s(cx + 0.18 * r), s(cy - 0.18 * r)), (s(cx + 0.42 * r), s(cy + 0.06 * r))], fill=INK, width=lw)
    d.line([(s(cx - 0.1 * r), s(cy + 0.14 * r)), (s(cx - 0.16 * r), s(cy + 0.6 * r))], fill=INK, width=lw)
    d.line([(s(cx + 0.1 * r), s(cy + 0.14 * r)), (s(cx + 0.16 * r), s(cy + 0.6 * r))], fill=INK, width=lw)


def bolt(d, cx, cy, r, fill=INK):
    pts = [(0.14, -0.68), (-0.34, 0.08), (-0.02, 0.08), (-0.16, 0.68), (0.34, -0.12), (0.02, -0.12), (0.18, -0.68)]
    d.polygon([(s(cx + x * r), s(cy + y * r)) for x, y in pts], fill=fill)


def warning_triangle(d, cx, cy, r, ink=INK, bg=PAPER):
    """Outlined triangle with an exclamation mark (general warning)."""
    top, left, right = (cx, cy - 0.62 * r), (cx - 0.66 * r, cy + 0.5 * r), (cx + 0.66 * r, cy + 0.5 * r)
    d.polygon([(s(x), s(y)) for x, y in (top, left, right)], fill=ink)
    k = 0.62  # inner triangle scale
    gx, gy = cx, cy + 0.12 * r  # centroid
    inner = [(gx + (x - gx) * k, gy + (y - gy) * k) for x, y in (top, left, right)]
    d.polygon([(s(x), s(y)) for x, y in inner], fill=bg)
    d.rectangle([s(cx - 0.05 * r), s(cy - 0.12 * r), s(cx + 0.05 * r), s(cy + 0.2 * r)], fill=ink)
    d.rectangle([s(cx - 0.05 * r), s(cy + 0.27 * r), s(cx + 0.05 * r), s(cy + 0.36 * r)], fill=ink)


def badge(d, cx, cy, r, draw_fn, prohibited):
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=PAPER, outline=INK, width=s(2.2))
    draw_fn(d, cx, cy, r * 0.88)
    if prohibited:
        a = math.radians(45)
        dx, dy = (r - 3) * math.cos(a), (r - 3) * math.sin(a)
        d.line([(s(cx - dx), s(cy - dy)), (s(cx + dx), s(cy + dy))], fill=RED, width=s(3.2))


ICONS = [
    (book, False),           # read the manual
    (flame, True),           # no open flame
    (drop, True),            # keep dry / no water
    (short_circuit, True),   # do not short-circuit
    (child, True),           # keep away from children
    (flame, False),          # flammable
    (bolt, False),           # electricity
    (warning_triangle, False),  # general warning
]


def main():
    img = Image.new("RGB", (W * S, H * S), CORNER)
    d = ImageDraw.Draw(img)

    # card with dark border
    d.rounded_rectangle([s(2), s(2), s(W - 3), s(H - 3)], radius=s(14), fill=PAPER, outline=INK, width=s(3))
    # red header (rounded top, square bottom)
    d.rounded_rectangle([s(5), s(5), s(W - 6), s(58)], radius=s(11), fill=RED)
    d.rectangle([s(5), s(40), s(W - 6), s(58)], fill=RED)

    # header: warning triangle + DANGER
    head = font(700, 40)
    tw = d.textlength("DANGER", font=head) / S
    tri_w = 50
    gap = 16
    x0 = (W - (tri_w + gap + tw)) / 2
    warning_triangle(d, x0 + tri_w / 2, 30, 36, ink=WHITE, bg=RED)
    d.text((s(x0 + tri_w + gap), s(31)), "DANGER", font=head, fill=WHITE, anchor="lm")

    # safety text
    body = font(500, 15)
    for i, line in enumerate(LINES):
        d.text((s(18), s(76 + i * 22.2)), line, font=body, fill=INK, anchor="lm")

    # divider and pictogram row
    d.line([(s(14), s(186)), (s(W - 14), s(186))], fill=INK, width=s(2))
    for i, (fn, prohibited) in enumerate(ICONS):
        badge(d, 40.5 + i * 62, 216, 23, fn, prohibited)

    out = img.resize((W, H), Image.LANCZOS)
    out.save(OUT, "JPEG", quality=92, optimize=True)  # no EXIF written
    print("wrote", os.path.relpath(OUT, LAB), out.size)


if __name__ == "__main__":
    main()
