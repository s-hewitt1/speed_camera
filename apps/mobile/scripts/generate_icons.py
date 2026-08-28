"""Generate Speed Camera NZ app assets (icon, adaptive icon, splash, favicon).

Run with an ephemeral Pillow environment:
    uv run --with pillow python scripts/generate_icons.py

Produces PNGs under assets/. Committed so no build-time image toolchain is needed.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parents[1] / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

BG = (11, 16, 32, 255)       # #0b1020
GREEN = (74, 222, 128, 255)  # #4ade80
BLUE = (56, 189, 248, 255)   # #38bdf8
WHITE = (238, 242, 255, 255)
MUTED = (154, 166, 200, 255)

FONT_PATH = "/usr/share/fonts/truetype/macos/Inter-Bold.ttf"


def _font(size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(FONT_PATH, size)
    except OSError:
        return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size)


def draw_logo(size: int, transparent: bool) -> Image.Image:
    """A speedometer gauge: green arc, needle, and a white '80'."""
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0) if transparent else BG)
    d = ImageDraw.Draw(img)

    pad = int(s * 0.16)
    box = (pad, pad, s - pad, s - pad)
    ring_w = int(s * 0.055)

    # Track arc (muted) then the active gauge arc (green→blue feel via green).
    d.arc(box, start=140, end=400, fill=(40, 50, 80, 255), width=ring_w)
    d.arc(box, start=140, end=320, fill=GREEN, width=ring_w)

    # Tick marks around the gauge.
    import math

    cx, cy = s / 2, s / 2
    r_out = (s - 2 * pad) / 2 - ring_w
    for i in range(0, 9):
        ang = math.radians(140 + i * (260 / 8))
        r_in = r_out - int(s * 0.045)
        x1, y1 = cx + r_out * math.cos(ang), cy + r_out * math.sin(ang)
        x2, y2 = cx + r_in * math.cos(ang), cy + r_in * math.sin(ang)
        d.line((x1, y1, x2, y2), fill=WHITE, width=max(2, int(s * 0.006)))

    # Needle pointing to ~ the upper-right (fast-but-legal).
    needle_ang = math.radians(300)
    nx = cx + (r_out - int(s * 0.02)) * math.cos(needle_ang)
    ny = cy + (r_out - int(s * 0.02)) * math.sin(needle_ang)
    d.line((cx, cy, nx, ny), fill=BLUE, width=int(s * 0.02))
    hub = int(s * 0.03)
    d.ellipse((cx - hub, cy - hub, cx + hub, cy + hub), fill=WHITE)

    # Central number.
    f = _font(int(s * 0.20))
    text = "80"
    tb = d.textbbox((0, 0), text, font=f)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    d.text((cx - tw / 2 - tb[0], cy + int(s * 0.14) - th / 2 - tb[1]), text, font=f, fill=WHITE)

    fk = _font(int(s * 0.05))
    kt = "km/h avg"
    kb = d.textbbox((0, 0), kt, font=fk)
    kw = kb[2] - kb[0]
    d.text((cx - kw / 2 - kb[0], cy + int(s * 0.26)), kt, font=fk, fill=MUTED)

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    # iOS icon: opaque square (iOS applies the corner mask itself).
    icon = draw_logo(1024, transparent=False)
    icon.convert("RGB").save(ASSETS / "icon.png")

    # Android adaptive icon foreground on transparent (background set in config).
    draw_logo(1024, transparent=True).save(ASSETS / "adaptive-icon.png")

    # Splash logo on transparent (background colour set by the splash plugin).
    draw_logo(1024, transparent=True).save(ASSETS / "splash-icon.png")

    # Web favicon.
    draw_logo(48, transparent=False).convert("RGB").save(ASSETS / "favicon.png")

    print("Wrote:", ", ".join(sorted(p.name for p in ASSETS.glob("*.png"))))


if __name__ == "__main__":
    main()
