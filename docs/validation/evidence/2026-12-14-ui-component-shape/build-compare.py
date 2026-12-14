from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[4]
EVIDENCE = Path(__file__).resolve().parent
BEFORE = EVIDENCE / "pages-before"
AFTER = EVIDENCE / "pages"
FONT = ImageFont.truetype("C:/Windows/Fonts/NotoSansSC-VF.ttf", 22)
SMALL = ImageFont.truetype("C:/Windows/Fonts/NotoSansSC-VF.ttf", 18)


def label(image: Image.Image, text: str) -> Image.Image:
    canvas = Image.new("RGB", (image.width, image.height + 42), "#102428")
    canvas.paste(image.convert("RGB"), (0, 42))
    ImageDraw.Draw(canvas).text((16, 8), text, font=FONT, fill="#F3E6C8")
    return canvas


def pair(name: str, output: str) -> None:
    before = Image.open(BEFORE / name).convert("RGB")
    after = Image.open(AFTER / name).convert("RGB")
    width = 390
    height = 844
    before = before.resize((width, height), Image.Resampling.NEAREST)
    after = after.resize((width, height), Image.Resampling.NEAREST)
    canvas = Image.new("RGB", (width * 2 + 24, height + 42), "#102428")
    canvas.paste(label(before, "修复前"), (0, 0))
    canvas.paste(label(after, "修复后"), (width + 24, 0))
    canvas.save(EVIDENCE / output)


def component_pair() -> None:
    items = [
        ("button-primary-normal.png", "主按钮"),
        ("button-secondary-normal.png", "次按钮"),
        ("panel-dialog.png", "面板"),
    ]
    canvas = Image.new("RGB", (1200, 760), "#102428")
    draw = ImageDraw.Draw(canvas)
    for index, (filename, title) in enumerate(items):
        before = Image.open(EVIDENCE / "components-before" / filename).convert("RGBA")
        after = Image.open(ROOT / "assets-source/furnace-fire/ui/v3-ninepatch" / filename).convert("RGBA")
        before = before.resize((before.width * 2, before.height * 2), Image.Resampling.NEAREST)
        after = after.resize((after.width * 2, after.height * 2), Image.Resampling.NEAREST)
        y = 70 + index * 220
        draw.text((20, y - 34), title, font=FONT, fill="#F3E6C8")
        canvas.paste(before, (20, y), before)
        canvas.paste(after, (620, y), after)
        draw.text((20, y + before.height + 8), "修复前", font=SMALL, fill="#C9B48A")
        draw.text((620, y + after.height + 8), "修复后", font=SMALL, fill="#C9B48A")
    canvas.save(EVIDENCE / "component-shape-compare.png")


def regression_sheet() -> None:
    names = [
        "02-scene-hub.png",
        "03-scene-orders.png",
        "05-tool-select.png",
        "07-battle-playing.png",
        "19-boss-peak.png",
        "09b-settlement.png",
        "p04-after-settings.png",
        "14-codex-25.png",
    ]
    thumb_w, thumb_h = 300, 650
    canvas = Image.new("RGB", (thumb_w * 4 + 50, thumb_h + 70), "#102428")
    draw = ImageDraw.Draw(canvas)
    for index, name in enumerate(names):
        image = Image.open(AFTER / name).convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.NEAREST)
        x = 10 + (index % 4) * (thumb_w + 10)
        canvas.paste(image, (x, 50))
        draw.text((x + 4, 12), name.replace(".png", ""), font=SMALL, fill="#F3E6C8")
    canvas.save(EVIDENCE / "component-shape-regression-contact.png")


pair("02-scene-hub.png", "p02-compare.png")
pair("03-scene-orders.png", "p05-compare.png")
pair("05-tool-select.png", "p08-compare.png")
before_settings = Image.open(BEFORE / "p04-before-settings.png").convert("RGB")
after_settings = Image.open(AFTER / "p04-after-settings.png").convert("RGB")
settings_canvas = Image.new("RGB", (804, 886), "#102428")
settings_canvas.paste(label(before_settings.resize((390, 844), Image.Resampling.NEAREST), "修复前"), (0, 0))
settings_canvas.paste(label(after_settings.resize((390, 844), Image.Resampling.NEAREST), "修复后"), (414, 0))
settings_canvas.save(EVIDENCE / "p04-compare.png")
pair("14-codex-25.png", "p17-compare.png")
component_pair()
regression_sheet()
print("built component comparisons")
