from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("--input", required=True)
parser.add_argument("--output", required=True)
args = parser.parse_args()

root = Path(__file__).resolve().parents[1]
source = Path(args.input)
if not source.is_absolute():
    source = root / source
output = Path(args.output)
if not output.is_absolute():
    output = root / output
font_path = root / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"
font = ImageFont.truetype(str(font_path), 16)

files = sorted(file for file in source.glob("*.png") if file.resolve() != output.resolve())
if not files:
    raise SystemExit("No screenshots found")

cols = 5
cell_w, cell_h = 156, 338
label_h = 24
margin, gap = 20, 12
rows = (len(files) + cols - 1) // cols
canvas = Image.new("RGB", (margin * 2 + cols * cell_w + (cols - 1) * gap, margin * 2 + rows * (cell_h + label_h) + (rows - 1) * gap), "#e9e4d8")
draw = ImageDraw.Draw(canvas)

for index, file in enumerate(files):
    col, row = index % cols, index // cols
    x = margin + col * (cell_w + gap)
    y = margin + row * (cell_h + label_h + gap)
    image = Image.open(file).convert("RGB").resize((cell_w, cell_h), Image.Resampling.LANCZOS)
    canvas.paste(image, (x, y))
    label = file.stem
    if len(label) > 22:
        label = label[:21] + "…"
    draw.text((x + 2, y + cell_h + 3), label, font=font, fill="#2d2119")

output.parent.mkdir(parents=True, exist_ok=True)
canvas.save(output)
print(output.relative_to(root) if output.is_relative_to(root) else output)
