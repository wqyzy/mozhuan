from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path("D:/ccproject/douyin-minigame-competition/assets-source/furnace-fire/mockups")
DEST = ROOT / "game/assets/resources/p0/backgrounds"
DEST.mkdir(parents=True, exist_ok=True)

items = [
    (SOURCE / "2026-12-02-ban-jian-lu-shop/source/shop-surround-consistent-native.png", "bg_shop_bright.jpg"),
    (SOURCE / "2026-12-02-prosperous-town/source/town-prosperous-native.png", "bg_town_bright.jpg"),
]

for src, name in items:
    image = Image.open(src).convert("RGB")
    target_ratio = 9 / 16
    width, height = image.size
    crop_width = int(height * target_ratio)
    left = (width - crop_width) // 2
    image = image.crop((left, 0, left + crop_width, height))
    image = image.resize((540, 960), Image.Resampling.NEAREST)
    image.save(DEST / name, "JPEG", quality=70, optimize=True)
    print(name, image.size)
