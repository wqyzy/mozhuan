from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "game/assets/v05/formal"
OUT = ROOT / "assets-source/furnace-fire/prompts/b15-reference.png"

items = [
    BASE / "codex/art-014_codex-denggou-ware.png",
    BASE / "codex/art-014_codex-dengjia-ware.png",
    BASE / "codex/art-014_codex-dengzhaotuo-ware.png",
    BASE / "codex/art-014_codex-lihua-ware.png",
    BASE / "codex/art-014_codex-xiaotongzhong-ware.png",
    BASE / "codex/art-014_codex-denggou-fire-full.png",
    BASE / "codex/art-014_codex-denggou-fire-shallow.png",
    BASE / "skins/art-018_skin-ember.png",
    BASE / "skins/art-018_skin-gold.png",
    BASE / "skins/art-018_skin-heart.png",
]

cell_w, cell_h = 256, 256
margin, gap = 20, 16
canvas = Image.new("RGB", (margin * 2 + cell_w * 5 + gap * 4, margin * 2 + cell_h * 2 + gap), "#F7E9CE")
draw = ImageDraw.Draw(canvas)
for index, path in enumerate(items):
    col, row = index % 5, index // 5
    x = margin + col * (cell_w + gap)
    y = margin + row * (cell_h + gap)
    draw.rounded_rectangle((x, y, x + cell_w, y + cell_h), radius=14, fill="#FFF7E8", outline="#D8B97E", width=2)
    image = Image.open(path).convert("RGBA")
    image.thumbnail((cell_w - 36, cell_h - 36), Image.Resampling.NEAREST)
    canvas.paste(image, (x + (cell_w - image.width) // 2, y + (cell_h - image.height) // 2), image)

OUT.parent.mkdir(parents=True, exist_ok=True)
canvas.save(OUT, optimize=True)
print(OUT)
