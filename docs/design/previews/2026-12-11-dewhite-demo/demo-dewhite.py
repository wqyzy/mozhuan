# -*- coding: utf-8 -*-
"""去白底 / 去白边 演示脚本（只写 _temp，不动正式素材）"""
import os, sys
from PIL import Image
from collections import Counter

ROOT = "D:/ccproject/douyin-minigame-competition-mvp"
TOL = 26          # 白色判定容差
WHITE_MIN = 222   # 近白下限


def is_white(c):
    return c[0] >= WHITE_MIN and c[1] >= WHITE_MIN and c[2] >= WHITE_MIN


def near_white(c, tol=TOL):
    """与纯白的距离在容差内"""
    return (255 - c[0]) <= tol and (255 - c[1]) <= tol and (255 - c[2]) <= tol


def remove_white_bg(im):
    """第 1 步：从"透明像素 + 图像四条边"向内漫水，吃掉与之连通的近白区域。
    只吃与外界连通的白色，物体内部的白色（眼白、白墙）因为被深色描边包住而保留。
    精灵的白底通常被透明像素包围、不碰图像边界，所以必须把透明像素也当种子。"""
    w, h = im.size
    px = im.load()
    out = im.copy()
    opx = out.load()
    seen = bytearray(w * h)
    stack = []
    # 种子：所有已透明像素
    for y in range(h):
        for x in range(w):
            if px[x, y][3] < 8:
                seen[y * w + x] = 1
                stack.append((x, y))
    # 种子：图像四条边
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
                stack.append((nx, ny))
                continue
            white = is_white((r, g, b)) or near_white((r, g, b))
            if white:
                opx[nx, ny] = (r, g, b, 0)
                stack.append((nx, ny))
                continue
            # 半透明的非白像素（物体轮廓的抗锯齿过渡边）只放行、不修改：
            # 不放行的话，白底会被这条过渡边挡住，只能吃掉一半。
            if a < 250:
                stack.append((nx, ny))
    return out


def strip_white_fringe(im):
    """第 2 步：吃掉轮廓上的白边。
    凡是不透明近白、且四邻至少有一个全透明像素的，判为抠图残边，设为透明。"""
    w, h = im.size
    src = im.load()
    out = im.copy()
    opx = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a < 200:
                continue
            if not (is_white((r, g, b)) or near_white((r, g, b))):
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if nx < 0 or ny < 0 or nx >= w or ny >= h:
                    opx[x, y] = (r, g, b, 0)
                    break
                if src[nx, ny][3] < 8:
                    opx[x, y] = (r, g, b, 0)
                    break
    return out


def bleed_edges(im, passes=2):
    """第 3 步：边缘颜色回填。
    半透明边缘像素的 RGB 换成最近的不透明邻居颜色，
    避免放到深色底上时透出一圈浅色光晕。"""
    w, h = im.size
    cur = im.copy()
    for _ in range(passes):
        src = cur.load()
        out = cur.copy()
        opx = out.load()
        for y in range(h):
            for x in range(w):
                r, g, b, a = src[x, y]
                if a <= 0 or a >= 255:
                    continue
                best = None
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        nr, ng, nb, na = src[nx, ny]
                        if na >= 250:
                            if best is None or na > best[3]:
                                best = (nr, ng, nb, na)
                if best:
                    opx[x, y] = (best[0], best[1], best[2], a)
        cur = out
    return cur


def stats(im):
    w, h = im.size
    px = im.load()
    trans = white = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 8:
                trans += 1
            elif a > 200 and is_white((r, g, b)):
                white += 1
    return trans / (w * h) * 100, white / (w * h) * 100


def process(path):
    im = Image.open(path).convert("RGBA")
    a = remove_white_bg(im)
    b = strip_white_fringe(a)
    c = bleed_edges(b)
    return im, c


if __name__ == "__main__":
    # 只处理"精灵类"：白底是抠图残留，属于真缺陷。
    # UI 底板类（按钮/面板/提示条/票据）的奶油色是设计出来的底色，不在处理范围内。
    items = [
        ("v05/formal/b08-scene-wares/qing-striker-128.png", "qing-striker"),
        ("v05/formal/b07-wares-tools/core-furnace-128.png", "core-furnace"),
        ("v05/formal/b08-scene-wares/buddhist-lamp-stand-128.png", "lamp-stand"),
        ("v05/formal/b10-characters/monastery-128.png", "monastery"),
        ("v05/formal/b10-characters/cui-128.png", "cui"),
        ("v05/formal/b18/fx-paddle-perfect-128.png", "fx-paddle-perfect"),
    ]
    cell = 200
    sheet = Image.new("RGBA", (cell * len(items), cell * 2), (200, 40, 140, 255))
    print(f'{"素材":22s} {"处理前 透明%/近白%":24s} {"处理后 透明%/近白%":24s}')
    for i, (rel, name) in enumerate(items):
        p = os.path.join(ROOT, "game/assets", rel)
        before, after = process(p)
        b1, w1 = stats(before)
        b2, w2 = stats(after)
        print(f'{name:22s} {b1:6.1f} / {w1:6.1f}          {b2:6.1f} / {w2:6.1f}')
        s = before.resize((cell, cell), Image.NEAREST)
        sheet.alpha_composite(s, (i * cell, 0))
        t = after.resize((cell, cell), Image.NEAREST)
        sheet.alpha_composite(t, (i * cell, cell))
    out = os.path.join(ROOT, "_temp/_dewhite_demo.png")
    sheet.save(out)
    print("\n输出：", out)
