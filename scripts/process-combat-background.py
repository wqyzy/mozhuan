#!/usr/bin/env python3
"""Grade the SenseTime furnace-city concept art into a dark, readable 720x1280 battle background."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from PIL import Image, ImageFilter

SMALL = (360, 640)
FINAL = (720, 1280)
COLORS = 48
# Brightness knots measured in the 360x640 half-resolution working image.
# HUD occupies y=21..69; brick field y=105..380; hint y=406; paddle centre y=548.
BRIGHTNESS_KNOTS = [
    (0, 0.74), (18, 0.70), (27, 0.52), (72, 0.52), (90, 0.58),
    (105, 0.43), (378, 0.43), (396, 0.52), (525, 0.48), (588, 0.48),
    (614, 0.58), (640, 0.58),
]
DETAIL_KNOTS = [
    (0, 0.92), (84, 0.92), (104, 0.58), (380, 0.58), (402, 0.68),
    (520, 0.68), (600, 0.78), (640, 0.78),
]
TINT = (12, 28, 34)
TINT_MIX = 0.10


def clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def lerp_knots(knots: list[tuple[int, float]], y: int) -> float:
    if y <= knots[0][0]:
        return knots[0][1]
    for (y0, v0), (y1, v1) in zip(knots, knots[1:]):
        if y <= y1:
            t = (y - y0) / max(1, y1 - y0)
            return v0 + (v1 - v0) * t
    return knots[-1][1]


def grade(input_path: Path, output_path: Path) -> dict:
    source = Image.open(input_path).convert("RGB")
    image = source.resize(SMALL, Image.Resampling.LANCZOS)
    blurred = image.filter(ImageFilter.GaussianBlur(radius=2.2))
    src_px = image.load()
    blur_px = blurred.load()
    graded = Image.new("RGB", SMALL)
    out_px = graded.load()
    for y in range(SMALL[1]):
        brightness = lerp_knots(BRIGHTNESS_KNOTS, y)
        detail = lerp_knots(DETAIL_KNOTS, y)
        for x in range(SMALL[0]):
            r, g, b = src_px[x, y]
            lr, lg, lb = blur_px[x, y]
            # Keep the hand-pixelled shapes, but soften micro-contrast behind play pieces.
            r = lr + (r - lr) * detail
            g = lg + (g - lg) * detail
            b = lb + (b - lb) * detail
            luma = 0.299 * r + 0.587 * g + 0.114 * b
            warm = clamp((r - b) / 90.0)
            saturation = (0.80 - 0.26 * warm) * (0.86 if 100 <= y <= 385 else 0.94)
            r = luma + (r - luma) * saturation
            g = luma + (g - luma) * saturation
            b = luma + (b - luma) * saturation
            r *= brightness
            g *= brightness
            b *= brightness
            # A slight ink-teal glaze ties the scene to the existing combat palette.
            r = r * (1 - TINT_MIX) + TINT[0] * TINT_MIX
            g = g * (1 - TINT_MIX) + TINT[1] * TINT_MIX
            b = b * (1 - TINT_MIX) + TINT[2] * TINT_MIX
            out_px[x, y] = (int(clamp(r, 0, 255)), int(clamp(g, 0, 255)), int(clamp(b, 0, 255)))
    # Limited palette + dithering keeps the sprite-like pixel identity at small size.
    limited = graded.quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).convert("RGB")
    final = limited.resize(FINAL, Image.Resampling.NEAREST)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    final.save(output_path, format="PNG", optimize=True)
    return {"input": str(input_path), "output": str(output_path), "finalSize": list(FINAL), "colors": COLORS}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    print(json.dumps(grade(Path(args.input), Path(args.output)), ensure_ascii=False))


if __name__ == "__main__":
    main()
