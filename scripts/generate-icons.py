"""Regenerate Simply PDF's extension icons.

Requires Pillow. Generated PNGs are committed so contributors do not need
Pillow for normal development or packaging.
"""

from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parent.parent
SIZES = (16, 32, 48, 128)
GREEN = "#176b55"
MINT = "#b8ddd1"
WHITE = "#ffffff"


def draw_icon(size: int) -> Image.Image:
    scale = size / 128
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    draw.rounded_rectangle(
        (4 * scale, 4 * scale, 124 * scale, 124 * scale),
        radius=25 * scale,
        fill=GREEN,
    )
    draw.rounded_rectangle(
        (31 * scale, 19 * scale, 96 * scale, 108 * scale),
        radius=6 * scale,
        fill=WHITE,
    )
    draw.polygon(
        [
            (76 * scale, 19 * scale),
            (96 * scale, 39 * scale),
            (76 * scale, 39 * scale),
        ],
        fill=MINT,
    )

    line_width = max(1, round(8 * scale))
    points = [
        (76 * scale, 55 * scale),
        (64 * scale, 49 * scale),
        (49 * scale, 53 * scale),
        (48 * scale, 62 * scale),
        (57 * scale, 68 * scale),
        (72 * scale, 71 * scale),
        (78 * scale, 78 * scale),
        (74 * scale, 87 * scale),
        (59 * scale, 91 * scale),
        (46 * scale, 85 * scale),
    ]
    draw.line(points, fill=GREEN, width=line_width, joint="curve")
    return image


def main() -> None:
    icons = ROOT / "icons"
    icons.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        draw_icon(size).save(icons / f"icon-{size}.png", optimize=True)
        print(f"Generated icon-{size}.png")


if __name__ == "__main__":
    main()
