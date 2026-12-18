# -*- coding: utf-8 -*-
"""共享调色板量化演示（只读正式素材，输出仅写入 previews）

回答的问题：AI 生图素材能不能统一到"当前像素风"？
做法：从用户满意的背景里抽一套共享调色板，把精灵逐像素映射到这套色板上。
"""
import os
from PIL import Image
from collections import Counter

ROOT = "D:/ccproject/douyin-minigame-competition-mvp"
BG = os.path.join(ROOT, "game/assets/v05/backgrounds/d03-shop-720x1280.jpg")
OUT_DIR = os.path.join(ROOT, "docs/design/previews/2026-12-11-palette-unify")
N_COLORS = 48


def build_palette(n=N_COLORS, extra_sources=()):
    """从满意背景里抽共享调色板。

    只抽背景会丢色：背景是暖黄/草绿/天蓝的田园场景，
    缺少人物服饰的粉、正红和器物的高饱和橙。
    所以先取"背景主色 + 各素材主色"的并集，再合并相近色。
    """
    pool = Counter()
    bg = Image.open(BG).convert("RGB")
    q = bg.quantize(colors=n, method=Image.MEDIANCUT, dither=Image.NONE)
    bp = q.getpalette()[: n * 3]
    bc = Counter(q.getdata())
    tot = sum(bc.values())
    for idx, cnt in bc.items():
        pool[tuple(bp[idx * 3: idx * 3 + 3])] += cnt / tot * 100

    # 各素材的主色也进池子，权重按"该色在素材里的占比"
    for rel in extra_sources:
        im = Image.open(os.path.join(ROOT, "game/assets", rel)).convert("RGBA")
        px = im.load()
        c = Counter()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if a > 200:
                    c[(r, g, b)] += 1
        t = max(sum(c.values()), 1)
        for col, cnt in c.most_common(24):
            pool[col] += cnt / t * 30

    # 按权重排序，逐个加入，丢弃与已选色距离过近的（合并相近色）
    chosen = []
    for col, _ in pool.most_common(400):
        if all(
            (col[0] - p[0]) ** 2 + (col[1] - p[1]) ** 2 + (col[2] - p[2]) ** 2 > 18 * 18
            for p in chosen
        ):
            chosen.append(col)
        if len(chosen) >= n:
            break
    return chosen


def nearest(c, pal):
    best = pal[0]
    bd = 1 << 30
    for p in pal:
        d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2
        if d < bd:
            bd = d
            best = p
    return best


def dewhite(im):
    """与 demo-dewhite.py 相同的漫水去白底。"""
    WHITE_MIN, TOL = 222, 26

    def is_white(c):
        return c[0] >= WHITE_MIN and c[1] >= WHITE_MIN and c[2] >= WHITE_MIN

    def near_white(c):
        return (255 - c[0]) <= TOL and (255 - c[1]) <= TOL and (255 - c[2]) <= TOL

    w, h = im.size
    px = im.load()
    out = im.copy()
    opx = out.load()
    seen = bytearray(w * h)
    stack = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] < 8:
                seen[y * w + x] = 1
                stack.append((x, y))
    for x in range(w):
        stack.append((x, 0)); stack.append((x, h - 1))
    for y in range(h):
        stack.append((0, y)); stack.append((w - 1, y))
    while stack:
        x, y = stack.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if nx < 0 or ny < 0 or nx >= w or ny >= h:
                continue
            i = ny * w + nx
            if seen[i]:
                continue
            seen[i] = 1
            r, g, b, a = px[nx, ny]
            if a < 8:
                stack.append((nx, ny)); continue
            if is_white((r, g, b)) or near_white((r, g, b)):
                opx[nx, ny] = (r, g, b, 0)
                stack.append((nx, ny)); continue
            if a < 250:
                stack.append((nx, ny))
    return out


def quantize_to(im, pal):
    """把不透明像素逐个映射到共享调色板最近色；alpha 保持不变。"""
    out = im.copy()
    px = out.load()
    cache = {}
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a < 8:
                continue
            key = (r, g, b)
            if key not in cache:
                cache[key] = nearest(key, pal)
            nr, ng, nb = cache[key]
            px[x, y] = (nr, ng, nb, a)
    return out


def purity(im):
    """前 16 色覆盖率 + 不透明颜色数。"""
    px = im.load()
    c = Counter()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a > 200:
                c[(r, g, b)] += 1
    tot = max(sum(c.values()), 1)
    top = sum(v for _, v in c.most_common(16))
    return len(c), top / tot * 100


def colors_of(im):
    px = im.load()
    s = set()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a > 200:
                s.add((r, g, b))
    return s


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    items = [
        ("v05/formal/b10-characters/alu-128.png", "alu"),
        ("v05/formal/b10-characters/cui-128.png", "cui"),
        ("v05/formal/b10-characters/monastery-128.png", "monastery"),
        ("v05/formal/b07-wares-tools/core-furnace-128.png", "core-furnace"),
        ("v05/formal/b08-scene-wares/qing-striker-128.png", "qing-striker"),
        ("v05/formal/b12-combat/brick-normal-128.png", "brick-normal"),
    ]

    items = [
        ("v05/formal/b10-characters/alu-128.png", "alu"),
        ("v05/formal/b10-characters/cui-128.png", "cui"),
        ("v05/formal/b10-characters/monastery-128.png", "monastery"),
        ("v05/formal/b07-wares-tools/core-furnace-128.png", "core-furnace"),
        ("v05/formal/b08-scene-wares/qing-striker-128.png", "qing-striker"),
        ("v05/formal/b12-combat/brick-normal-128.png", "brick-normal"),
    ]

    pal = build_palette(extra_sources=[rel for rel, _ in items])
    print(f"共享调色板：{len(pal)} 色 = 背景主色 + 各素材主色（合并相近色）")
    print("前 16 色：" + " ".join("#%02X%02X%02X" % c for c in pal[:16]))
    print()

    cell = 200
    sheet = Image.new("RGBA", (cell * len(items), cell * 3), (200, 40, 140, 255))
    before_sets = []
    after_sets = []
    print(f'{"素材":16s} {"处理前 颜色数/前16色覆盖":28s} {"处理后 颜色数/前16色覆盖":28s}')
    for i, (rel, name) in enumerate(items):
        src = Image.open(os.path.join(ROOT, "game/assets", rel)).convert("RGBA")
        step1 = dewhite(src)
        step2 = quantize_to(step1, pal)
        n1, c1 = purity(src)
        n2, c2 = purity(step2)
        print(f'{name:16s} {n1:6d} / {c1:6.1f}%          {n2:6d} / {c2:6.1f}%')
        before_sets.append(colors_of(src))
        after_sets.append(colors_of(step2))
        sheet.alpha_composite(src.resize((cell, cell), Image.NEAREST), (i * cell, 0))
        sheet.alpha_composite(step1.resize((cell, cell), Image.NEAREST), (i * cell, cell))
        sheet.alpha_composite(step2.resize((cell, cell), Image.NEAREST), (i * cell, 2 * cell))

    out = os.path.join(OUT_DIR, "palette-unify-before-after.png")
    sheet.save(out)

    print()
    print("=== 跨素材颜色共享情况（两两交集大小）===")
    print("处理前：")
    for a in range(len(items)):
        row = "  " + items[a][1].ljust(14)
        for b in range(len(items)):
            row += f"{len(before_sets[a] & before_sets[b]):5d}"
        print(row)
    print("处理后：")
    for a in range(len(items)):
        row = "  " + items[a][1].ljust(14)
        for b in range(len(items)):
            row += f"{len(after_sets[a] & after_sets[b]):5d}"
        print(row)
    print()
    print("输出：", out)
