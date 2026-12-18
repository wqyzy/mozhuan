from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209"
OUT = ROOT / "docs/design/previews/2026-12-09-asset-batches"
FONT = ROOT / "game/assets/v05/fonts/NotoSansSC-Subset-Regular-cocos.ttf"

files = sorted(SOURCE.glob("B*-batch-sheet.png"))
if not files:
    raise SystemExit("No batch sheets found")

cols = 4
cell_w, cell_h = 360, 300
label_h = 30
margin, gap = 24, 18
rows = (len(files) + cols - 1) // cols
canvas = Image.new("RGB", (margin * 2 + cols * cell_w + (cols - 1) * gap, margin * 2 + rows * (cell_h + label_h) + (rows - 1) * gap), "#F7E9CE")
draw = ImageDraw.Draw(canvas)
font = ImageFont.truetype(str(FONT), 18)

for index, file in enumerate(files):
    col, row = index % cols, index // cols
    x = margin + col * (cell_w + gap)
    y = margin + row * (cell_h + label_h + gap)
    image = Image.open(file).convert("RGB")
    image.thumbnail((cell_w, cell_h), Image.Resampling.LANCZOS)
    canvas.paste(image, (x + (cell_w - image.width) // 2, y + (cell_h - image.height) // 2))
    draw.text((x + 4, y + cell_h + 5), file.name[:3], font=font, fill="#2D2119")

OUT.mkdir(parents=True, exist_ok=True)
output = OUT / "contact-sheet.png"
canvas.save(output, optimize=True)
print(output)
