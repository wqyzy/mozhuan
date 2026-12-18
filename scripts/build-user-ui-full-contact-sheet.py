from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / "docs/validation/evidence/2026-12-14-user-ui-full/pages"
files = sorted(PAGES.glob("p*.png"))
thumbs = []
for file in files:
    image = Image.open(file).convert("RGB")
    image.thumbnail((234, 506), Image.Resampling.NEAREST)
    thumbs.append((file.name, image))
columns = 4
rows = (len(thumbs) + columns - 1) // columns
canvas = Image.new("RGB", (columns * 250, rows * 540), (28, 23, 20))
draw = ImageDraw.Draw(canvas)
for index, (name, image) in enumerate(thumbs):
    x = (index % columns) * 250 + (250 - image.width) // 2
    y = (index // columns) * 540 + 24
    canvas.paste(image, (x, y))
    draw.text(((index % columns) * 250 + 8, (index // columns) * 540 + 6), name, fill=(240, 220, 180))
output = PAGES / "all-pages-contact-sheet.png"
canvas.save(output)
print(output)
