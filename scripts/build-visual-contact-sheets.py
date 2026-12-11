from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "docs/design/previews/2026-12-09-visual-direction"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"
PAGE_LABELS = {"home": "首屏", "orders": "订单", "battle": "战斗", "settlement": "结算"}
DIR_LABELS = {"A": "A · 精致像素", "B": "B · 故事书插画 + 像素 UI", "E": "E · 现代扁平 + 东方纹样"}

font = ImageFont.truetype(str(FONT), 22)
small = ImageFont.truetype(str(FONT), 18)


def load(direction: str, page: str, size=(360, 640)) -> Image.Image:
    image = Image.open(BASE / f"{direction}-{page}-1440x2560.png").convert("RGB")
    return image.resize(size, Image.Resampling.LANCZOS)


def sheet(direction: str) -> Path:
    margin, gap, label_h = 28, 20, 42
    cell_w, cell_h = 360, 640
    width = margin * 2 + cell_w * 2 + gap
    height = label_h + margin * 2 + cell_h * 2 + gap
    canvas = Image.new("RGB", (width, height), "#e9e4d8")
    draw = ImageDraw.Draw(canvas)
    draw.text((margin, 18), DIR_LABELS[direction], font=font, fill="#2d2119")
    for index, page in enumerate(["home", "orders", "battle", "settlement"]):
        col, row = index % 2, index // 2
        x = margin + col * (cell_w + gap)
        y = label_h + margin + row * (cell_h + gap)
        canvas.paste(load(direction, page), (x, y))
        draw.text((x + 8, y + cell_h + 6), PAGE_LABELS[page], font=small, fill="#6b5b49")
    out = BASE / f"contact-sheet-{direction}.png"
    canvas.save(out)
    return out


def all_sheet() -> Path:
    margin, gap, label_h = 24, 14, 54
    cell_w, cell_h = 240, 427
    width = margin * 2 + cell_w * 3 + gap * 2
    height = label_h + margin * 2 + cell_h * 4 + gap * 3
    canvas = Image.new("RGB", (width, height), "#e9e4d8")
    draw = ImageDraw.Draw(canvas)
    draw.text((margin, 14), "《炉火不熄》A/B/E 视觉方向对比", font=font, fill="#2d2119")
    for col, direction in enumerate(["A", "B", "E"]):
        x = margin + col * (cell_w + gap)
        draw.text((x + 4, 44), DIR_LABELS[direction], font=small, fill="#2d2119")
        for row, page in enumerate(["home", "orders", "battle", "settlement"]):
            y = label_h + margin + row * (cell_h + gap)
            canvas.paste(load(direction, page, (cell_w, cell_h)), (x, y))
    out = BASE / "contact-sheet-all.png"
    canvas.save(out)
    return out


if __name__ == "__main__":
    outputs = [sheet("A"), sheet("B"), sheet("E"), all_sheet()]
    for output in outputs:
        print(output.relative_to(ROOT))
