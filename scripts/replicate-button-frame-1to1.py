from __future__ import annotations

import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets-source/furnace-fire/ui/button-frame-variants-20261214"
SOURCE = BASE / "source/reference-frame-214x312.png"
OUTPUT = BASE / "frame-1to1-214x312.png"
PREVIEW = BASE / "frame-1to1-preview.png"
REPORT = BASE / "frame-1to1-report.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def extract_frame() -> tuple[Image.Image, dict]:
    source = Image.open(SOURCE).convert("RGB")
    rgb = np.asarray(source)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    dark = (gray < 150).astype(np.uint8) * 255
    dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(dark, 8)
    if count <= 1:
        raise RuntimeError("No dark frame component found")
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    component = (labels == largest).astype(np.uint8) * 255
    contours, _ = cv2.findContours(component, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    mask = np.zeros_like(component)
    cv2.drawContours(mask, contours, -1, 255, thickness=-1)
    rgba = np.dstack([rgb, mask])
    output = Image.fromarray(rgba, mode="RGBA")
    opaque = mask > 0
    mae = float(np.abs(rgb.astype(np.int16) - np.asarray(output)[:, :, :3].astype(np.int16))[opaque].mean())
    return output, {
        "source": str(SOURCE.relative_to(ROOT)),
        "source_sha256": sha256(SOURCE),
        "output": str(OUTPUT.relative_to(ROOT)),
        "dimensions": list(output.size),
        "bbox": list(output.getbbox()),
        "opaque_pixels": int(opaque.sum()),
        "transparent_ratio": round(float((~opaque).mean()), 4),
        "alpha_values": sorted(set(mask.reshape(-1).tolist())),
        "opaque_rgb_mae": round(mae, 6),
        "method": "dark outer-frame connected component -> external contour fill; original RGB preserved",
    }


def checkerboard(size: tuple[int, int], cell: int = 12) -> Image.Image:
    im = Image.new("RGBA", size, (217, 209, 194, 255))
    d = ImageDraw.Draw(im)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            if (x // cell + y // cell) % 2:
                d.rectangle((x, y, x + cell - 1, y + cell - 1), fill=(207, 198, 182, 255))
    return im


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in (r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\segoui.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_preview(frame: Image.Image) -> None:
    scale = 2
    w, h = frame.width * scale, frame.height * scale
    preview = checkerboard((w + 32, h + 72), 16)
    frame2x = frame.resize((w, h), Image.Resampling.NEAREST)
    preview.alpha_composite(frame2x, (16, 48))
    d = ImageDraw.Draw(preview)
    d.text((16, 14), "1:1 FRAME REPLICATION / 214x312 / TRANSPARENT", font=font(18), fill=(32, 32, 48, 255))
    preview.save(PREVIEW)


def main() -> None:
    frame, report = extract_frame()
    frame.save(OUTPUT)
    report["output_sha256"] = sha256(OUTPUT)
    make_preview(frame)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
