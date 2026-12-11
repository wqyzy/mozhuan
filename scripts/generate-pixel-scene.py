#!/usr/bin/env python3
"""Generate a Furnace City pixel-art scene and normalize it deterministically.

Example:
  python scripts/generate-pixel-scene.py     --prompt-file prompt.txt --negative-file negative.txt     --output-dir assets-source/furnace-fire/mockups/my-scene --seed 20261202
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image

DEFAULT_RUNNER = Path(r"C:\Users\yzywq\.agents\skills\sn-image-base\scripts\sn_agent_runner.py")


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Generate and normalize a Furnace City pixel scene.")
    p.add_argument("--prompt-file", type=Path, required=True)
    p.add_argument("--negative-file", type=Path)
    p.add_argument("--output-dir", type=Path, required=True)
    p.add_argument("--seed", type=int, required=True)
    p.add_argument("--aspect-ratio", default="3:4")
    p.add_argument("--image-size", default="2k")
    p.add_argument("--native-width", type=int, default=540)
    p.add_argument("--native-height", type=int, default=720)
    p.add_argument("--colors", type=int, default=96)
    p.add_argument("--scale", type=int, default=6)
    p.add_argument("--model", default="sensenova-u1.6-lite")
    p.add_argument("--runner", type=Path, default=DEFAULT_RUNNER)
    p.add_argument("--raw-image", type=Path, help="Skip generation and normalize an existing raster image.")
    p.add_argument("--force", action="store_true", help="Allow overwriting an existing output folder.")
    return p.parse_args()


def main() -> int:
    args = parse_args()
    if args.native_width <= 0 or args.native_height <= 0 or args.colors <= 0 or args.scale <= 0:
        raise SystemExit("native-width, native-height, colors and scale must be positive")
    if not args.prompt_file.exists():
        raise SystemExit(f"prompt file not found: {args.prompt_file}")
    if args.negative_file and not args.negative_file.exists():
        raise SystemExit(f"negative prompt file not found: {args.negative_file}")
    if args.raw_image and not args.raw_image.exists():
        raise SystemExit(f"raw image not found: {args.raw_image}")

    out = args.output_dir
    source = out / "source"
    exports = out / "exports"
    previews = out / "previews"
    raw_path = source / "raw-raster.png"
    if out.exists() and any(out.iterdir()) and not args.force:
        raise SystemExit(f"output directory is not empty: {out}. Use --force to overwrite.")
    for folder in (source, exports, previews):
        folder.mkdir(parents=True, exist_ok=True)

    prompt = args.prompt_file.read_text(encoding="utf-8").strip()
    negative = args.negative_file.read_text(encoding="utf-8").strip() if args.negative_file else ""

    if args.raw_image:
        shutil.copy2(args.raw_image, raw_path)
    else:
        if not args.runner.exists():
            raise SystemExit(f"sn-image-base runner not found: {args.runner}")
        cmd = [
            sys.executable,
            str(args.runner),
            "sn-image-generate",
            "--prompt", prompt,
            "--aspect-ratio", args.aspect_ratio,
            "--image-size", args.image_size,
            "--seed", str(args.seed),
            "--save-path", str(raw_path),
            "--output-format", "json",
        ]
        if negative:
            cmd.extend(["--negative-prompt", negative])
        result = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=420)
        if result.returncode != 0:
            print(result.stdout)
            print(result.stderr, file=sys.stderr)
            return result.returncode
        if not raw_path.exists():
            print(result.stdout)
            print(result.stderr, file=sys.stderr)
            raise SystemExit("generation finished but raw-raster.png was not created")

    raw = Image.open(raw_path).convert("RGB")
    native = raw.resize((args.native_width, args.native_height), Image.Resampling.LANCZOS)
    native = native.quantize(colors=args.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    native_path = source / "native-pixel.png"
    native.save(native_path, format="PNG", optimize=True)

    output_size = (args.native_width * args.scale, args.native_height * args.scale)
    png_path = exports / "scene.png"
    jpg_path = exports / "scene.jpg"
    native.resize(output_size, Image.Resampling.NEAREST).save(png_path, format="PNG", optimize=True)
    native.resize(output_size, Image.Resampling.NEAREST).save(jpg_path, format="JPEG", quality=95, optimize=True, progressive=True)

    # Simple contact preview: raw vs native vs final.
    thumb_w, thumb_h = 360, 480
    raw_thumb = raw.resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
    native_thumb = native.resize((thumb_w, thumb_h), Image.Resampling.NEAREST)
    final_thumb = native.resize((thumb_w, thumb_h), Image.Resampling.NEAREST)
    board = Image.new("RGB", (thumb_w * 3 + 80, thumb_h + 80), "#0E1112")
    board.paste(raw_thumb, (20, 20))
    board.paste(native_thumb, (thumb_w + 40, 20))
    board.paste(final_thumb, (thumb_w * 2 + 60, 20))
    preview_path = previews / "pipeline-preview.png"
    board.save(preview_path, format="PNG", optimize=True)

    assets = []
    for path in (raw_path, native_path, png_path, jpg_path, preview_path):
        item = {"path": str(path.relative_to(out)), "bytes": path.stat().st_size, "sha256": sha256(path)}
        with Image.open(path) as im:
            item["dimensions"] = {"width": im.width, "height": im.height}
        assets.append(item)

    manifest = {
        "schemaVersion": 1,
        "styleId": "furnace-city-bright-pastoral-pixel",
        "seed": args.seed,
        "model": args.model,
        "aspectRatio": args.aspect_ratio,
        "imageSize": args.image_size,
        "nativeGrid": [args.native_width, args.native_height],
        "paletteColors": args.colors,
        "upscale": f"nearest {args.scale}x",
        "outputSize": list(output_size),
        "promptFile": str(args.prompt_file),
        "negativePromptFile": str(args.negative_file) if args.negative_file else None,
        "rawImageInput": str(args.raw_image) if args.raw_image else None,
        "assets": assets,
    }
    manifest_path = out / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "outputDir": str(out), "manifest": str(manifest_path), "outputSize": output_size}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
