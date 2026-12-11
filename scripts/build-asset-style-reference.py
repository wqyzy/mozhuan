from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets-source/furnace-fire/assets/mvp-formal-20261203"
OUT = ROOT / "assets-source/furnace-fire/prompts/asset-style-reference.png"

items = [
    BASE / "wares/art-003_ware-denggou.png",
    BASE / "tools/art-008_tool-guanmo.png",
    BASE / "cards/art-009_card-tiantan.png",
    BASE / "boss/art-007_boss-core-phase1.png",
    BASE / "customers/art-004_customer-cui.png",
    BASE / "ui/art-001_ticket-wide-normal.png",
]

cell_w, cell_h = 360, 360
margin, gap = 30, 24
canvas = Image.new("RGB", (margin * 2 + cell_w * 3 + gap * 2, margin * 2 + cell_h * 2 + gap), "#F7E9CE")
draw = ImageDraw.Draw(canvas)
for index, path in enumerate(items):
    col, row = index % 3, index // 3
    x = margin + col * (cell_w + gap)
    y = margin + row * (cell_h + gap)
    draw.rounded_rectangle((x, y, x + cell_w, y + cell_h), radius=18, fill="#FFF7E8", outline="#D8B97E", width=3)
    image = Image.open(path).convert("RGBA")
    image.thumbnail((cell_w - 50, cell_h - 50), Image.Resampling.NEAREST)
    canvas.paste(image, (x + (cell_w - image.width) // 2, y + (cell_h - image.height) // 2), image)

OUT.parent.mkdir(parents=True, exist_ok=True)
canvas.save(OUT, optimize=True)
print(OUT)
