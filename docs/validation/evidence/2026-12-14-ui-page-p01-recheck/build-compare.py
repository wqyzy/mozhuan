"""生成 P01 第 34 条当前版本前后对照与三幕接触表。"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path("D:/ccproject/douyin-minigame-competition-mvp")
EVIDENCE = ROOT / "docs/validation/evidence/2026-12-14-ui-page-p01-recheck"
PAGES = EVIDENCE / "pages"
BEFORE = ROOT / "docs/validation/evidence/2026-12-12-ui-v3/P01/before-worker-capture-1643.png"
AFTER = PAGES / "p01-slide-1-a.png"
FONT = ImageFont.truetype(str(ROOT / "game/assets/p0/fonts/NotoSansSC-Subset-Regular-cocos.ttf"), 22)
SMALL = ImageFont.truetype(str(ROOT / "game/assets/p0/fonts/NotoSansSC-Subset-Regular-cocos.ttf"), 18)


def label(text: str) -> Image.Image:
    image = Image.new("RGB", (780, 44), "#2A2018")
    draw = ImageDraw.Draw(image)
    draw.text((16, 8), text, font=FONT, fill="#FFF7E8")
    return image


before = Image.open(BEFORE).convert("RGB").resize((390, 844), Image.Resampling.NEAREST)
after = Image.open(AFTER).convert("RGB").resize((390, 844), Image.Resampling.NEAREST)
canvas = Image.new("RGB", (820, 932), "#2A2018")
canvas.paste(label("修复前：浅色遮挡层 + 深色标题"), (0, 0))
canvas.paste(label("当前版本：无遮挡层 + 金色火焰标题"), (410, 0))
canvas.paste(before, (10, 54))
canvas.paste(after, (420, 54))
canvas.save(EVIDENCE / "p01-current-compare.png", optimize=True)

crop = (180, 230, 600, 480)
before_title = Image.open(BEFORE).convert("RGB").crop(crop).resize((1260, 750), Image.Resampling.NEAREST)
after_title = Image.open(AFTER).convert("RGB").crop(crop).resize((1260, 750), Image.Resampling.NEAREST)
title_canvas = Image.new("RGB", (2560, 820), "#2A2018")
title_canvas.paste(label("修复前：标题压在深色屋顶上"), (0, 0))
title_canvas.paste(label("当前版本：金字、深色描边、四层火焰"), (1280, 0))
title_canvas.paste(before_title, (10, 54))
title_canvas.paste(after_title, (1290, 54))
title_canvas.save(EVIDENCE / "p01-current-title-compare.png", optimize=True)

thumbs = []
for name in ("p01-slide-1-a.png", "p01-slide-2.png", "p01-slide-3.png"):
    image = Image.open(PAGES / name).convert("RGB").resize((300, 650), Image.Resampling.NEAREST)
    thumbs.append(image)
sheet = Image.new("RGB", (960, 720), "#2A2018")
draw = ImageDraw.Draw(sheet)
draw.text((20, 16), "P01 当前版本三幕复核", font=FONT, fill="#FFF7E8")
for index, image in enumerate(thumbs):
    sheet.paste(image, (20 + index * 310, 54))
sheet.save(EVIDENCE / "p01-current-three-slides.png", optimize=True)
