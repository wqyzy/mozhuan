#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-18 第二轮标题预览：
1) 输出「一整页」完整首页效果图（真实 390×844 @2x 首页截图 + 新标题合成）；
2) 大标题换成用户图 2 的火焰战徽效果（去白底、去右下角水印，保留火锤/火球/暗红翼盾/烟雾），
   右下角配副标题「超级打砖块」。

仅出预览图与透明素材，不改游戏资源。
用法：python scripts/preview-title-fullpage.py
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/design/2026-12-18-炉火不熄标题概念"
REF = ROOT / "_temp/title-ref2.png"
HOME = ROOT / "_temp/home-base-390x844.png"
SUB_FONT = "C:/Windows/Fonts/STXINGKA.TTF"

PAGE_W, PAGE_H = 780, 1688


def extract_emblem(path: Path) -> Image.Image:
    """把图 2 的白底火焰战徽转成透明 RGBA：白→透明并按 alpha 反解颜色，屏蔽右下角水印。"""
    src = Image.open(path).convert("RGB")
    arr = np.asarray(src).astype(np.float32)
    h, w = arr.shape[:2]
    mn = arr.min(axis=2)
    alpha = np.clip((248.0 - mn) / 132.0, 0.0, 1.0)
    alpha = np.power(alpha, 0.88)
    alpha[alpha < 0.045] = 0.0
    # 屏蔽右下角水印区域（原图 2048×1152）
    alpha[int(h * 0.885):, int(w * 0.835):] = 0.0

    a = np.clip(alpha * 255.0, 1, 255)[..., None]
    rgb = np.clip((arr - 248.0 * (1.0 - alpha[..., None])) / np.maximum(alpha[..., None], 1e-3), 0, 255)

    ys, xs = np.where(alpha > 0.30)
    x0, x1 = max(0, int(xs.min()) - 10), min(w, int(xs.max()) + 11)
    y0, y1 = max(0, int(ys.min()) - 10), min(h, int(ys.max()) + 11)
    rgba = np.zeros((y1 - y0, x1 - x0, 4), dtype=np.uint8)
    rgba[..., :3] = rgb[y0:y1, x0:x1].astype(np.uint8)
    rgba[..., 3] = np.clip(alpha[y0:y1, x0:x1] * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def draw_subtitle(canvas: Image.Image, right: int, center_y: int, size: int = 52) -> None:
    """右下角暖金描边副标题「超级打砖块」。"""
    text = "超级打砖块"
    font = ImageFont.truetype(SUB_FONT, size)
    spacing = 5
    widths = [font.getlength(ch) for ch in text]
    total = sum(widths) + spacing * (len(text) - 1)
    ascent, descent = font.getmetrics()
    top = center_y - (ascent + descent) / 2
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def paint(dx: int, dy: int, fill, stroke, sw: int) -> None:
        cx = right - total + dx
        for ch, cw in zip(text, widths):
            d.text((cx, top + dy), ch, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke)
            cx += cw + spacing

    paint(3, 5, (22, 9, 5, 190), (22, 9, 5, 190), 4)
    paint(0, 0, (108, 24, 12, 255), (90, 18, 9, 255), 4)
    paint(0, 0, (255, 235, 172, 255), (255, 235, 172, 255), 0)
    canvas.alpha_composite(layer)


def add_embers(canvas: Image.Image, seed: int = 9) -> None:
    import random
    rng = random.Random(seed)
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(64):
        x = rng.uniform(40, PAGE_W - 40)
        y = rng.uniform(170, 640)
        s = rng.uniform(2.0, 5.0) * (1.7 if rng.random() < 0.12 else 1.0)
        color = (255, 240, 184) if rng.random() < 0.4 else ((255, 168, 70) if rng.random() < 0.6 else (224, 74, 28))
        if rng.random() < 0.5:
            d.line((x, y, x + rng.uniform(2, 6), y - rng.uniform(6, 16)), fill=color + (rng.randint(150, 230),), width=max(2, int(s * 0.6)))
        else:
            d.ellipse((x - s / 2, y - s / 2, x + s / 2, y + s / 2), fill=color + (rng.randint(150, 230),))
    canvas.alpha_composite(layer)


def build_full_page(emblem: Image.Image) -> Image.Image:
    page = Image.open(HOME).convert("RGBA")
    if page.size != (PAGE_W, PAGE_H):
        page = page.resize((PAGE_W, PAGE_H), Image.Resampling.LANCZOS)

    # 先垫一层暗红烟火晕：遮住旧标题下方残留的火焰小字，并衬托战徽底部。
    haze = Image.new("RGBA", page.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(haze)
    hd.ellipse((PAGE_W * 0.5 - 380, 300, PAGE_W * 0.5 + 380, 650), fill=(46, 14, 8, 242))
    haze = haze.filter(ImageFilter.GaussianBlur(26))
    # 底部收边：不要压到下方剧情框（框上沿约 y=638）
    hz = np.asarray(haze).copy()
    fade_top = np.clip((640.0 - np.mgrid[0:PAGE_H, 0:PAGE_W][0]) / 26.0, 0.0, 1.0)
    hz[..., 3] = (hz[..., 3].astype(np.float32) * fade_top).astype(np.uint8)
    page.alpha_composite(Image.fromarray(hz, mode="RGBA"))

    # 战徽：铺满首页标题区域（宽约 750，高约 397），盖住旧标题与旧小字。
    target_w = 750
    scale = target_w / emblem.width
    emblem_scaled = emblem.resize((target_w, int(emblem.height * scale)), Image.Resampling.LANCZOS)
    ex = (PAGE_W - emblem_scaled.width) // 2
    ey = 424 - emblem_scaled.height // 2  # 中心略偏上，底边贴近剧情框上方

    # 战徽外发光 + 投影
    alpha = emblem_scaled.split()[3]
    glow = Image.new("RGBA", page.size, (0, 0, 0, 0))
    glow.paste((255, 104, 34, 255), (ex - 6, ey - 4), alpha)
    glow = glow.filter(ImageFilter.GaussianBlur(16))
    glow.putalpha(glow.split()[3].point(lambda v: int(v * 0.55)))
    page.alpha_composite(glow)

    shadow = Image.new("RGBA", page.size, (0, 0, 0, 0))
    shadow.paste((18, 8, 5, 255), (ex + 6, ey + 10), alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(9))
    shadow.putalpha(shadow.split()[3].point(lambda v: int(v * 0.62)))
    page.alpha_composite(shadow)

    page.alpha_composite(emblem_scaled, (ex, ey))

    # 右下角副标题「超级打砖块」（压在战徽右下角下方，留出与剧情框的安全距离）
    draw_subtitle(page, right=744, center_y=598, size=52)
    add_embers(page)
    return page


def build_transparent_lockup(emblem: Image.Image, page: Image.Image) -> Image.Image:
    """透明标题素材：只保留战徽 + 副标题 + 外发光，方便后续直接当游戏标题图。"""
    canvas = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    target_w = 1180
    scale = target_w / emblem.width
    em = emblem.resize((target_w, int(emblem.height * scale)), Image.Resampling.LANCZOS)
    ex = (1280 - em.width) // 2
    ey = 60
    alpha = em.split()[3]
    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    glow.paste((255, 104, 34, 255), (ex - 8, ey - 4), alpha)
    glow = glow.filter(ImageFilter.GaussianBlur(22))
    glow.putalpha(glow.split()[3].point(lambda v: int(v * 0.5)))
    canvas.alpha_composite(glow)
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    shadow.paste((18, 8, 5, 255), (ex + 6, ey + 10), alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(9))
    shadow.putalpha(shadow.split()[3].point(lambda v: int(v * 0.58)))
    canvas.alpha_composite(shadow)
    canvas.alpha_composite(em, (ex, ey))
    draw_subtitle(canvas, right=1218, center_y=622, size=86)
    return canvas


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    emblem = extract_emblem(REF)
    emblem.save(OUT / "炉火不熄-图2风格-战徽透明素材.png", optimize=True)
    page = build_full_page(emblem)
    page.convert("RGB").save(OUT / "炉火不熄-图2风格-首页整页效果图.png", optimize=True)
    lockup = build_transparent_lockup(emblem, page)
    lockup.save(OUT / "炉火不熄-图2风格-标题透明素材.png", optimize=True)
    print("ok", OUT, "emblem", emblem.size)


if __name__ == "__main__":
    main()
