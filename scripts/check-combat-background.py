#!/usr/bin/env python3
"""Quantify that the battle backdrop stays dark and distinct from play pieces."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import math
from PIL import Image

REGIONS = {
    "full": (0, 1280),
    "hud_band": (42, 138),
    "hud_to_bricks": (138, 209),
    "brick_field": (209, 759),
    "hint_band": (786, 842),
    "paddle_band": (1050, 1180),
    "lower_scene": (759, 1280),
}
ELEMENTS = {
    "ball_white": "#FFFFFF",
    "ball_ring": "#58B7AA",
    "brick_normal": "#D89B4A",
    "brick_normal_highlight": "#F2C46D",
    "brick_heavy": "#B7C0C4",
    "brick_eye": "#E76F51",
    "brick_rebound": "#2AA7A0",
    "brick_shield": "#5F82A3",
    "core": "#FFD166",
    "paddle_body": "#D8A25B",
    "paddle_edge": "#3C2B1C",
}


def rgb(hex_value: str) -> tuple[int, int, int]:
    value = hex_value.lstrip("#")
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


def luma(r: int, g: int, b: int) -> float:
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def rel_lum(r: int, g: int, b: int) -> float:
    def channel(value: int) -> float:
        c = value / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)


def contrast(a: float, b: float) -> float:
    light, dark = max(a, b), min(a, b)
    return (light + 0.05) / (dark + 0.05)


def percentile(values: list[float], q: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    index = min(len(ordered) - 1, max(0, int(round((len(ordered) - 1) * q))))
    return ordered[index]


def analyze(input_path: Path) -> dict:
    image = Image.open(input_path).convert("RGB")
    if image.size != (720, 1280):
        raise SystemExit(f"expected 720x1280, got {image.size}")
    px = image.load()
    stats = {}
    for name, (top, bottom) in REGIONS.items():
        lumas: list[float] = []
        sats: list[float] = []
        bright = 0
        warm_bright = 0
        for y in range(top, bottom):
            for x in range(720):
                r, g, b = px[x, y]
                value = luma(r, g, b)
                lumas.append(value)
                high, low = max(r, g, b), min(r, g, b)
                sats.append(0.0 if high == 0 else (high - low) / high)
                if value > 120:
                    bright += 1
                if value > 90 and r - b > 40:
                    warm_bright += 1
        count = max(1, len(lumas))
        p50 = percentile(lumas, 0.50)
        p95 = percentile(lumas, 0.95)
        p99 = percentile(lumas, 0.99)
        mean_luma = sum(lumas) / count
        stats[name] = {
            "rows": [top, bottom],
            "mean_luma": round(mean_luma, 2),
            "std_luma": round(math.sqrt(sum((v - mean_luma) ** 2 for v in lumas) / count), 2),
            "p50_luma": round(p50, 2),
            "p95_luma": round(p95, 2),
            "p99_luma": round(p99, 2),
            "max_luma": round(max(lumas), 2),
            "mean_saturation": round(sum(sats) / count, 3),
            "bright_fraction": round(bright / count, 4),
            "warm_bright_fraction": round(warm_bright / count, 4),
        }
    field = stats["brick_field"]
    # Use the field p50/p95 luminances (converted through sRGB gray) for the contrast envelope.
    ref = {
        "vs_mean": {name: round(contrast(rel_lum(*rgb(color)), rel_lum(*rgb("#" + format(int(field["mean_luma"]), "02x") * 3))), 2) for name, color in ELEMENTS.items()},
        "vs_p95_gray": {name: round(contrast(rel_lum(*rgb(color)), rel_lum(*rgb("#" + format(int(field["p95_luma"]), "02x") * 3))), 2) for name, color in ELEMENTS.items()},
    }
    return {"image": str(input_path), "size": list(image.size), "regions": stats, "element_contrast": ref}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = analyze(Path(args.input))
    text = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        Path(args.output).parent.mkdir(parents=True, exist_ok=True)
        Path(args.output).write_text(text + "\n", encoding="utf-8")
    if args.check:
        field = result["regions"]["brick_field"]
        checks = {
            "brick_field_mean_luma<=52": field["mean_luma"] <= 52,
            "brick_field_p95_luma<=88": field["p95_luma"] <= 88,
            "brick_field_saturation<=0.45": field["mean_saturation"] <= 0.45,
            "brick_field_bright_fraction<=0.03": field["bright_fraction"] <= 0.03,
            "brick_field_warm_bright_fraction<=0.01": field["warm_bright_fraction"] <= 0.01,
        }
        result["checks"] = checks
        print(json.dumps({"checks": checks, "field": field, "paddle_band": result["regions"]["paddle_band"]}, ensure_ascii=False, indent=2))
        if not all(checks.values()):
            raise SystemExit(1)
        return
    print(json.dumps(result["regions"]["brick_field"], ensure_ascii=False))


if __name__ == "__main__":
    main()
