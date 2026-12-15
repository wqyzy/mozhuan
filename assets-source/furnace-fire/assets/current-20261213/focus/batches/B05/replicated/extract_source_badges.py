from __future__ import annotations

import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
ASSET_DIR = ROOT / "assets"


def find_project_root(start: Path) -> Path:
    for candidate in (start, *start.parents):
        if (candidate / "AGENTS.md").exists():
            return candidate
    raise FileNotFoundError("Project root with AGENTS.md not found")


SOURCE = find_project_root(Path(__file__).resolve()) / "assets-source/furnace-fire/assets/current-20261213/focus/batches/B05/source/batch-sheet.png"

# Inner cell boxes, inset from the visible rounded cell borders.
CELL_BOXES = {
    "badge-normal": (77, 161, 478, 829),
    "badge-fine": (548, 152, 960, 838),
    "badge-rare": (1023, 152, 1440, 838),
    "badge-epic": (1500, 152, 1921, 838),
    "badge-mythic": (1983, 152, 2427, 838),
}
THRESHOLD = 10
PAD = 10


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def extract_one(name: str, box: tuple[int, int, int, int], source_bgr: np.ndarray) -> dict:
    x1, y1, x2, y2 = box
    crop = source_bgr[y1:y2, x1:x2]
    lab = cv2.cvtColor(crop, cv2.COLOR_BGR2LAB).astype(np.float32)
    border = np.concatenate([
        lab[:10].reshape(-1, 3),
        lab[-10:].reshape(-1, 3),
        lab[:, :10].reshape(-1, 3),
        lab[:, -10:].reshape(-1, 3),
    ])
    bg = np.median(border, axis=0)
    distance = np.linalg.norm(lab - bg, axis=2)
    raw_mask = (distance > THRESHOLD).astype(np.uint8) * 255

    count, labels, stats, _ = cv2.connectedComponentsWithStats(raw_mask, 8)
    if count <= 1:
        raise RuntimeError(f"No foreground found for {name}")
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    component = (labels == largest).astype(np.uint8) * 255

    # Fill the badge silhouette while preserving open gaps between crown points.
    contours, _ = cv2.findContours(component, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = np.zeros_like(component)
    cv2.drawContours(filled, contours, -1, 255, thickness=-1)

    bx, by, bw, bh = map(int, stats[largest][:4])
    left = max(0, bx - PAD)
    top = max(0, by - PAD)
    right = min(crop.shape[1], bx + bw + PAD)
    bottom = min(crop.shape[0], by + bh + PAD)
    alpha = filled[top:bottom, left:right]
    rgb = cv2.cvtColor(crop[top:bottom, left:right], cv2.COLOR_BGR2RGB)
    rgba = np.dstack([rgb, alpha])
    output = Image.fromarray(rgba, mode="RGBA")
    native_path = ASSET_DIR / f"{name}-source.png"
    output.save(native_path)

    double_path = ASSET_DIR / f"{name}-source-2x.png"
    output.resize((output.width * 2, output.height * 2), Image.Resampling.NEAREST).save(double_path)

    alpha_values = sorted(set(alpha.reshape(-1).tolist()))
    opaque = alpha > 0
    source_rgb = rgb
    output_rgb = np.asarray(output)[:, :, :3]
    mae = float(np.abs(source_rgb.astype(np.int16) - output_rgb.astype(np.int16))[opaque].mean()) if opaque.any() else 0.0

    return {
        "id": name,
        "source_cell_box": list(box),
        "source_badge_box_absolute": [x1 + bx, y1 + by, x1 + bx + bw, y1 + by + bh],
        "output_box_absolute": [x1 + left, y1 + top, x1 + right, y1 + bottom],
        "native_size": list(output.size),
        "native_path": str(native_path.relative_to(ROOT)),
        "double_path": str(double_path.relative_to(ROOT)),
        "native_sha256": sha256(native_path),
        "opaque_pixels": int(opaque.sum()),
        "transparent_ratio": round(float((~opaque).mean()), 4),
        "alpha_values": alpha_values,
        "opaque_rgb_mae": round(mae, 6),
        "method": "original batch-sheet crop + Lab background segmentation; RGB pixels copied unchanged",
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


def make_contact_sheet(report: list[dict]) -> None:
    cell_w, cell_h = 460, 680
    header = 70
    sheet = Image.new("RGBA", (cell_w * len(report), header + cell_h), (243, 237, 223, 255))
    d = ImageDraw.Draw(sheet)
    d.text((18, 18), "B05 SOURCE BADGES / DIRECT FROM ORIGINAL BATCH SHEET", font=font(22), fill=(32, 32, 48, 255))
    for col, item in enumerate(report):
        x0 = col * cell_w
        sheet.paste(checkerboard((cell_w, cell_h)), (x0, header))
        asset = Image.open(ROOT / item["native_path"]).convert("RGBA")
        sheet.alpha_composite(asset, (x0 + (cell_w - asset.width) // 2, header + (cell_h - asset.height) // 2 - 10))
        label = item["id"].replace("badge-", "").upper()
        bbox = d.textbbox((0, 0), label, font=font(18))
        d.text((x0 + (cell_w - (bbox[2] - bbox[0])) // 2, header + cell_h - 32), label, font=font(18), fill=(32, 32, 48, 255))
    sheet.save(ROOT / "source-badge-contact-sheet.png")


def make_source_comparison(report: list[dict], source_rgb: Image.Image) -> None:
    row_h = 680
    label_w = 150
    col_w = 500
    sheet = Image.new("RGBA", (label_w + col_w * 2, row_h * len(report) + 60), (243, 237, 223, 255))
    d = ImageDraw.Draw(sheet)
    d.text((16, 16), "ORIGINAL CROP vs TRANSPARENT EXTRACTION / NATIVE RESOLUTION", font=font(20), fill=(32, 32, 48, 255))
    for col, text in enumerate(("ORIGINAL CROP", "TRANSPARENT")):
        bbox = d.textbbox((0, 0), text, font=font(16))
        d.text((label_w + col * col_w + (col_w - (bbox[2] - bbox[0])) // 2, 44), text, font=font(16), fill=(32, 32, 48, 255))
    for row, item in enumerate(report):
        y0 = 60 + row * row_h
        d.text((16, y0 + row_h // 2 - 8), item["id"].replace("badge-", "").upper(), font=font(16), fill=(32, 32, 48, 255))
        x1, y1, x2, y2 = item["output_box_absolute"]
        original = source_rgb.crop((x1, y1, x2, y2)).convert("RGBA")
        sheet.paste(checkerboard((col_w, row_h)), (label_w, y0))
        sheet.alpha_composite(original, (label_w + (col_w - original.width) // 2, y0 + (row_h - original.height) // 2))
        sheet.paste(checkerboard((col_w, row_h)), (label_w + col_w, y0))
        extracted = Image.open(ROOT / item["native_path"]).convert("RGBA")
        sheet.alpha_composite(extracted, (label_w + col_w + (col_w - extracted.width) // 2, y0 + (row_h - extracted.height) // 2))
    sheet.save(ROOT / "source-vs-extracted.png")


def main() -> None:
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    source_bgr = cv2.imread(str(SOURCE))
    if source_bgr is None:
        raise FileNotFoundError(SOURCE)
    source_rgb = Image.open(SOURCE).convert("RGB")
    report = [extract_one(name, box, source_bgr) for name, box in CELL_BOXES.items()]
    (ROOT / "fidelity-report.json").write_text(json.dumps({
        "source": str(SOURCE),
        "source_sha256": sha256(SOURCE),
        "threshold_lab": THRESHOLD,
        "padding_px": PAD,
        "badges": report,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    make_contact_sheet(report)
    make_source_comparison(report, source_rgb)
    print(f"Extracted {len(report)} badges directly from {SOURCE}")
    for item in report:
        print(item["id"], item["native_size"], item["opaque_rgb_mae"], item["native_path"])


if __name__ == "__main__":
    main()
