"""P08 修复前后对照图：0/1/4 件炉具各一张左右对照。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / "docs/validation/evidence/2026-12-13-ui-page-round-04/pages"
FONT = Path("C:/Windows/Fonts/msyh.ttc")
GAP = 24
BAR = 56


def compose(before_name: str, after_name: str, out_name: str, labels: tuple[str, str]) -> None:
    left = Image.open(PAGES / before_name).convert("RGB")
    right = Image.open(PAGES / after_name).convert("RGB")
    height = max(left.height, right.height)
    if left.height != height:
        left = left.resize((round(left.width * height / left.height), height))
    if right.height != height:
        right = right.resize((round(right.width * height / right.height), height))
    canvas = Image.new("RGB", (left.width + right.width + GAP * 3, height + BAR + GAP), (32, 32, 36))
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(str(FONT), 34)
    draw.text((GAP, 10), labels[0], font=font, fill=(240, 240, 240))
    draw.text((left.width + GAP * 2, 10), labels[1], font=font, fill=(240, 240, 240))
    canvas.paste(left, (GAP, BAR))
    canvas.paste(right, (left.width + GAP * 2, BAR))
    canvas.save(PAGES / out_name)
    print(out_name, canvas.size)


if __name__ == "__main__":
    compose("p08-before-empty.png", "p08-after-empty.png", "p08-compare-empty.png", ("修复前（0 件炉具）", "修复后（0 件炉具）"))
    compose("p08-before-one.png", "p08-after-one.png", "p08-compare-one.png", ("修复前（1 件炉具）", "修复后（1 件炉具）"))
    compose("p08-before-full.png", "p08-after-full.png", "p08-compare-full.png", ("修复前（4 件炉具）", "修复后（4 件炉具）"))
