from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/validation/evidence/2026-12-14-homepage-title"
BASELINE = ROOT / "docs/validation/evidence/2026-12-14-ui-page-p01-recheck/pages/p01-slide-1-a.png"
CURRENT = OUT / "pages/01-new-save-home.png"

baseline = Image.open(BASELINE).convert("RGB")
current = Image.open(CURRENT).convert("RGB")
if baseline.size != current.size:
    raise SystemExit(f"size mismatch: {baseline.size} vs {current.size}")

a = np.asarray(baseline, dtype=np.int16)
b = np.asarray(current, dtype=np.int16)
diff = np.abs(a - b)
height, width = a.shape[:2]

# Exclude the animated title, ware, story panel, particles and the intentionally changed button area.
excluded = np.zeros((height, width), dtype=bool)
for x0, y0, x1, y1 in [
    (90, 210, 690, 390),
    (230, 380, 550, 550),
    (60, 570, 720, 920),
    (0, 1030, width, height),
]:
    excluded[y0:y1, x0:x1] = True
background = ~excluded
background_diff = diff[background]

metrics = {
    "baseline": str(BASELINE.relative_to(ROOT)),
    "current": str(CURRENT.relative_to(ROOT)),
    "size": [width, height],
    "background_mean_abs_diff": round(float(background_diff.mean()), 4),
    "background_pixels_diff_gt_10_ratio": round(float((background_diff.max(axis=1) > 10).mean()), 6),
    "top_1030_mean_abs_diff": round(float(diff[:1030].mean()), 4),
    "top_1030_pixels_diff_gt_10_ratio": round(float((diff[:1030].max(axis=2) > 10).mean()), 6),
    "excluded_regions": [
        [90, 210, 690, 390],
        [230, 380, 550, 550],
        [60, 570, 720, 920],
        [0, 1030, width, height],
    ],
}
(OUT / "homepage-baseline-metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")

thumb_w = 390
thumb_h = round(height * thumb_w / width)
left = baseline.resize((thumb_w, thumb_h), Image.Resampling.NEAREST)
right = current.resize((thumb_w, thumb_h), Image.Resampling.NEAREST)
canvas = Image.new("RGB", (thumb_w * 2 + 24, thumb_h + 56), "#F3E6C8")
canvas.paste(left, (0, 56))
canvas.paste(right, (thumb_w + 24, 56))
draw = ImageDraw.Draw(canvas)
font = ImageFont.truetype(str(ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"), 20)
draw.text((12, 18), "已验收 P01 第一幕", fill="#383846", font=font)
draw.text((thumb_w + 36, 18), "当前固定首页", fill="#383846", font=font)
canvas.save(OUT / "homepage-baseline-compare.png")
print(json.dumps(metrics, ensure_ascii=False, indent=2))
