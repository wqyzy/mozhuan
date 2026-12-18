from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent
OLD = ROOT / "docs/validation/evidence/2026-12-14-ui-component-shape/pages-before"
FONT = ImageFont.truetype("C:/Windows/Fonts/NotoSansSC-VF.ttf", 22)


def labeled(image: Image.Image, text: str) -> Image.Image:
    canvas = Image.new("RGB", (image.width, image.height + 42), "#102428")
    canvas.paste(image.convert("RGB"), (0, 42))
    ImageDraw.Draw(canvas).text((16, 8), text, font=FONT, fill="#F3E6C8")
    return canvas


def compare(before_path: Path, after_path: Path, output: str) -> dict:
    before = Image.open(before_path).convert("RGB").resize((390, 844), Image.Resampling.NEAREST)
    after = Image.open(after_path).convert("RGB").resize((390, 844), Image.Resampling.NEAREST)
    canvas = Image.new("RGB", (804, 886), "#102428")
    canvas.paste(labeled(before, "修复前"), (0, 0))
    canvas.paste(labeled(after, "修复后"), (414, 0))
    canvas.save(OUT / output)
    diff = ImageChops.difference(before, after)
    return {
        "output": output,
        "meanAbsoluteDifference": round(sum(ImageStat.Stat(diff).mean) / 3, 4),
        "differenceBounds": diff.getbbox(),
    }


metrics = {
    "homeRollback": compare(OLD / "02-scene-hub.png", OUT / "pages/p02-rollback.png", "p02-rollback-compare.png"),
    "settingsFix": compare(OLD / "p04-before-settings.png", OUT / "pages/p04-after.png", "p04-compare.png"),
}
print(metrics)
