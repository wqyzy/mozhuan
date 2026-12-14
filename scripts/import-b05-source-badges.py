from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SLUGS = ["badge-normal", "badge-fine", "badge-rare", "badge-epic", "badge-mythic"]
IDS = {f"v05.ui.badge.{slug.removeprefix('badge-')}" for slug in SLUGS}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fit_master(master: Image.Image, size: int, padding: int = 2) -> Image.Image:
    bbox = master.getbbox()
    if not bbox:
        raise RuntimeError("Empty master image")
    content = master.crop(bbox)
    max_side = size - padding * 2
    scale = min(max_side / content.width, max_side / content.height)
    target = (max(1, round(content.width * scale)), max(1, round(content.height * scale)))
    content = content.resize(target, Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(content, ((size - content.width) // 2, (size - content.height) // 2))
    return canvas


def update_manifest(path: Path, master_dir: Path, outputs: dict[tuple[str, int], Path], root: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    for item in data.get("files", []):
        if item.get("id") not in IDS:
            continue
        slug = "badge-" + item["id"].removeprefix("v05.ui.badge.")
        size = int(item["size"])
        output = outputs[(slug, size)]
        item["width"] = size
        item["height"] = size
        item["bytes"] = output.stat().st_size
        item["sha256"] = sha256(output)
        item["derivation"] = "original batch-sheet faithful replication; nearest-neighbor game size"
        item["master"] = str((master_dir / "assets" / f"{slug}-source.png").relative_to(root))
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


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


def make_preview(master_dir: Path, game_dir: Path) -> None:
    cell_w, cell_h = 260, 320
    header = 60
    sheet = Image.new("RGBA", (cell_w * len(SLUGS), header + cell_h), (243, 237, 223, 255))
    d = ImageDraw.Draw(sheet)
    d.text((16, 16), "B05 SOURCE REPLICATION / GAME 128px", font=font(20), fill=(32, 32, 48, 255))
    for col, slug in enumerate(SLUGS):
        x0 = col * cell_w
        sheet.paste(checkerboard((cell_w, cell_h)), (x0, header))
        asset = Image.open(game_dir / f"{slug}-128.png").convert("RGBA").resize((256, 256), Image.Resampling.NEAREST)
        sheet.alpha_composite(asset, (x0 + 2, header + 20))
        label = slug.removeprefix("badge-").upper()
        bbox = d.textbbox((0, 0), label, font=font(16))
        d.text((x0 + (cell_w - (bbox[2] - bbox[0])) // 2, header + cell_h - 30), label, font=font(16), fill=(32, 32, 48, 255))
    sheet.save(master_dir / "game-badge-preview.png")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    root = args.root.resolve()
    master_dir = root / "assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/replicated"
    game_dir = root / "game/assets/v05/formal/badges-b05"
    processed_dirs = [
        root / "assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/processed",
        root / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b05",
    ]
    manifests = [
        root / "assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/source/processed-manifest.json",
        root / "assets-source/furnace-fire/assets/asset-batch-20261209/processed/b05/manifest.json",
    ]
    outputs: dict[tuple[str, int], Path] = {}
    report = []
    for slug in SLUGS:
        master_path = master_dir / "assets" / f"{slug}-source.png"
        master = Image.open(master_path).convert("RGBA")
        for size in (32, 64, 128):
            image = fit_master(master, size)
            targets = []
            if game_dir.exists():
                targets.append(game_dir / f"{slug}-{size}.png")
            for processed in processed_dirs:
                if processed.exists():
                    targets.append(processed / f"{slug}-{size}.png")
            for target in targets:
                target.parent.mkdir(parents=True, exist_ok=True)
                image.save(target)
                outputs[(slug, size)] = target
            report.append({
                "id": slug,
                "size": size,
                "master": str(master_path.relative_to(root)),
                "master_sha256": sha256(master_path),
                "outputs": [str(path.relative_to(root)) for path in targets],
                "output_sha256": [sha256(path) for path in targets],
                "dimensions": [size, size],
            })
    for manifest in manifests:
        if manifest.exists():
            update_manifest(manifest, master_dir, outputs, root)
    if game_dir.exists():
        make_preview(master_dir, game_dir)
    (master_dir / "import-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Imported {len(SLUGS)} badges into {root}")
    for item in report:
        print(item["id"], item["size"], item["outputs"])


if __name__ == "__main__":
    main()
