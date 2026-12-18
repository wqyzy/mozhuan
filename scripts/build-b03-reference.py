from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets-source/furnace-fire/prompts/b03-reference.png"
cell_w, cell_h = 320, 270
margin, gap = 20, 16
canvas = Image.new("RGB", (margin * 2 + cell_w * 5 + gap * 4, margin * 2 + cell_h * 2 + gap), "#F7E9CE")
draw = ImageDraw.Draw(canvas)

colors = {
    "copper": "#B9532B", "copper_pressed": "#8F3F22", "copper_disabled": "#6B5A4A",
    "teal": "#2F6F6B", "teal_pressed": "#245854", "teal_disabled": "#556664",
    "selected": "#213A3E", "dock": "#B9532B",
}

def button_box(col, row, fill, outline="#F0C568", width=4, inset=0):
    x = margin + col * (cell_w + gap)
    y = margin + row * (cell_h + gap)
    draw.rounded_rectangle((x, y, x + cell_w, y + cell_h), radius=18, fill="#FFF7E8", outline="#D8B97E", width=2)
    bx = x + 34 + inset
    by = y + 62 + inset
    bw = cell_w - 68 - inset * 2
    bh = cell_h - 124 - inset * 2
    draw.rounded_rectangle((bx, by, bx + bw, by + bh), radius=14, fill=fill, outline=outline, width=width)
    return bx, by, bw, bh

button_box(0, 0, colors["copper"])
button_box(1, 0, colors["copper_pressed"], inset=6)
button_box(2, 0, colors["copper_disabled"], outline="#8C7A66")
button_box(3, 0, colors["teal"])
button_box(4, 0, colors["teal_pressed"], inset=6)
button_box(0, 1, colors["teal_disabled"], outline="#8C7A66")
button_box(1, 1, colors["selected"], outline="#F0C568", width=8)
# check mark
bx, by, bw, bh = button_box(1, 1, colors["selected"], outline="#F0C568", width=8)
draw.line((bx + bw * .35, by + bh * .52, bx + bw * .46, by + bh * .64, bx + bw * .68, by + bh * .36), fill="#F0C568", width=10, joint="curve")
# arrows
for col, direction in [(2, "left"), (3, "right")]:
    bx, by, bw, bh = button_box(col, 1, colors["teal"])
    cx, cy = bx + bw / 2, by + bh / 2
    if direction == "left":
        draw.line((cx + 22, cy - 28, cx - 18, cy, cx + 22, cy + 28), fill="#F0C568", width=12, joint="curve")
    else:
        draw.line((cx - 22, cy - 28, cx + 18, cy, cx - 22, cy + 28), fill="#F0C568", width=12, joint="curve")
# dock active
bx, by, bw, bh = button_box(4, 1, colors["dock"])
draw.ellipse((bx + bw * .38, by + bh * .28, bx + bw * .62, by + bh * .72), outline="#FFF7E8", width=8)

OUT.parent.mkdir(parents=True, exist_ok=True)
canvas.save(OUT, optimize=True)
print(OUT)
