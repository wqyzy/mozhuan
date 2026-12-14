from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / "docs/validation/evidence/2026-12-14-user-ui-pilot/pages"


def compare(first: Path, second: Path, output: Path) -> dict:
    left = Image.open(first).convert("RGB").resize((390, 844), Image.Resampling.NEAREST)
    right = Image.open(second).convert("RGB").resize((390, 844), Image.Resampling.NEAREST)
    canvas = Image.new("RGB", (780, 844), (32, 26, 22))
    canvas.paste(left, (0, 0))
    canvas.paste(right, (390, 0))
    canvas.save(output)
    difference = ImageChops.difference(left, right)
    return {
        "before": first.name,
        "after": second.name,
        "output": output.name,
        "differenceBBox": difference.getbbox(),
        "differenceMeanRgb": ImageStat.Stat(difference).mean,
    }


def pressed_difference(normal: Path, pressed: Path) -> dict:
    difference = ImageChops.difference(Image.open(normal).convert("RGB"), Image.open(pressed).convert("RGB"))
    return {
        "normal": normal.name,
        "pressed": pressed.name,
        "differenceBBox": difference.getbbox(),
        "differenceMeanRgb": ImageStat.Stat(difference).mean,
    }


def main() -> None:
    report = {
        "pages": [
            compare(PAGES / "p01-before.png", PAGES / "p01-after.png", PAGES / "p01-compare.png"),
            compare(PAGES / "p07-before.png", PAGES / "p07-after.png", PAGES / "p07-compare.png"),
        ],
        "pressed": [
            pressed_difference(PAGES / "p01-after.png", PAGES / "p01-after-pressed.png"),
            pressed_difference(PAGES / "p07-after.png", PAGES / "p07-after-pressed.png"),
        ],
    }
    (PAGES / "image-metrics.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
