"""P06 修复前后对照图：左右并排 + 标题条。"""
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
    compose("p06-before.png", "p06-after.png", "p06-compare.png", ("修复前（新档）", "修复后（新档）"))
    compose("p06-before-equipped.png", "p06-after-equipped.png", "p06-compare-equipped.png", ("修复前（已装备+碎片不足）", "修复后（已装备+碎片不足）"))
