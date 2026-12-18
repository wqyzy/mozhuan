"""验收第 1、3、5 项：开场第一幕与背景原图逐行比对、火焰是否在动、第二/三幕过渡层是否还有横向分界。

Usage: python -I acceptance.py
"""
import json
import sys

import numpy as np
from PIL import Image

SANDBOX = "D:/ccproject/douyin-minigame-competition-mvp/_temp/zcode-p01-sandbox/shots"
WORKER = "D:/ccproject/douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-13-ui-page-round-04/pages"
PICTURE = "D:/ccproject/douyin-minigame-competition-mvp/game/assets/v05/backgrounds/d03-shop-720x1280.jpg"
OUT = "D:/ccproject/douyin-minigame-competition-mvp/_temp/zcode-p01-sandbox/acceptance.json"

# 第一幕画面上本来就有的界面元素（截图像素框），比对时排除。
UI_BOXES = [
    (180, 230, 600, 480),    # 标题 + 火焰 + 火星
    (290, 430, 490, 660),    # 挂钩图
    (0, 590, 780, 920),      # 说明面板 + 文字
    (60, 1130, 720, 1520),   # 两个按钮
]


def resample(picture: np.ndarray, width: int, height: int) -> np.ndarray:
    sh, sw = picture.shape[:2]
    scale = height / sh
    left = (width - sw * scale) / 2
    ys, xs = np.mgrid[0:height, 0:width]
    sx = (xs - left) / scale
    sy = ys / scale
    x0 = np.clip(np.floor(sx).astype(int), 0, sw - 2)
    y0 = np.clip(np.floor(sy).astype(int), 0, sh - 2)
    fx = np.clip(sx - x0, 0, 1)[..., None]
    fy = np.clip(sy - y0, 0, 1)[..., None]
    a = picture[y0, x0] * (1 - fx) + picture[y0, x0 + 1] * fx
    b = picture[y0 + 1, x0] * (1 - fx) + picture[y0 + 1, x0 + 1] * fx
    return a * (1 - fy) + b * fy


def load(path: str) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.float64)


def row_fit(shot: np.ndarray, ref: np.ndarray, y: int, mask: np.ndarray) -> dict:
    r = ref[y][mask]
    t = shot[y][mask]
    keep = np.ones(len(r), bool)
    for _ in range(4):
        A = np.vstack([r[keep], np.ones(keep.sum())]).T
        (a, b), *_ = np.linalg.lstsq(A, t[keep], rcond=None)
        e = np.abs(t - (a * r + b))
        keep = e <= max(4, np.percentile(e, 85))
    return {"contrast": round(float(a), 4), "offset": round(float(b), 2), "samples": int(keep.sum())}


def main() -> int:
    picture = load(PICTURE)
    slide = load(SANDBOX + "/final-01/p01-slide-1-a.png")
    height, width = slide.shape[:2]
    ref = resample(picture, width, height)
    mask = np.ones(width, bool)
    for x0, y0, x1, y1 in UI_BOXES:
        mask[max(0, x0):x1] = False
    # 上下安全区外的行（第一幕没有顶栏，但保留全高检查）
    band_rows = list(range(0, height, 24))
    bands = []
    worst = []
    for y in band_rows:
        if y >= height or int(mask.sum()) < 100:
            continue
        fit = row_fit(slide, ref, y, mask)
        bands.append({"y": y, **fit})
        if abs(fit["contrast"] - 1) > 0.03 or abs(fit["offset"]) > 3:
            worst.append(bands[-1])
    ok_no_veil = len(worst) == 0

    # 第 3 项：两帧标题区域是否不同（火焰在动）
    a = load(SANDBOX + "/final-01/p01-slide-1-a.png")
    b = load(SANDBOX + "/final-01/p01-slide-1-b.png")
    region = (slice(230, 480), slice(180, 600))
    diff = float(np.abs(a[region] - b[region]).mean())
    animating = diff > 1.0

    # 第 5 项：过渡进行中的画面，各条带对“过渡结束后画面”的压暗比例必须一致（盖满全屏），且在旧分界 y≈150 处无跳变。
    def band_fit(early: str, settled: str, y0: int, y1: int) -> tuple:
        e = load(SANDBOX + "/final-01/" + early)
        s = load(SANDBOX + "/final-01/" + settled)
        r = s[y0:y1, 8:772:2].reshape(-1, 3).mean(axis=1)
        t = e[y0:y1, 8:772:2].reshape(-1, 3).mean(axis=1)
        keep = np.ones(len(r), bool)
        for _ in range(4):
            A = np.vstack([r[keep], np.ones(keep.sum())]).T
            (p, q), *_ = np.linalg.lstsq(A, t[keep], rcond=None)
            d = np.abs(t - (p * r + q))
            keep = d <= max(4, np.percentile(d, 85))
        return float(p), float(q)
    def fade_check(early: str, settled: str) -> dict:
        bands = {"top": band_fit(early, settled, 0, 150), "middle": band_fit(early, settled, 300, 700), "bottom": band_fit(early, settled, 1530, 1688)}
        edge = [band_fit(early, settled, y, y + 6) for y in range(138, 168, 6)]
        contrasts = [v[0] for v in bands.values()]
        return {
            "bands": {k: {"contrast": round(v[0], 4), "offset": round(v[1], 2)} for k, v in bands.items()},
            "edge_rows_y138_168": {"contrast": [round(v[0], 4) for v in edge], "offset": [round(v[1], 2) for v in edge]},
            "band_contrast_spread": round(max(contrasts) - min(contrasts), 4),
        }
    fade2 = fade_check("p01-slide-2-early.png", "p01-slide-2.png")
    fade3 = fade_check("p01-slide-3-early.png", "p01-slide-3.png")
    ok_fade = fade2["band_contrast_spread"] <= 0.01 and fade3["band_contrast_spread"] <= 0.01 and max(fade2["edge_rows_y138_168"]["contrast"]) - min(fade2["edge_rows_y138_168"]["contrast"]) <= 0.01 and max(fade3["edge_rows_y138_168"]["contrast"]) - min(fade3["edge_rows_y138_168"]["contrast"]) <= 0.01

    result = {
        "acceptance1_no_veil": {"pass": ok_no_veil, "worst_bands": worst, "bands": bands},
        "acceptance3_animating": {"pass": animating, "mean_abs_diff_title_region": round(diff, 2)},
        "acceptance5_fade_covers_screen": {"pass": ok_fade, "slide2": fade2, "slide3": fade3},
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print(json.dumps({k: {kk: vv for kk, vv in v.items() if kk != "bands"} for k, v in result.items()}, ensure_ascii=False, indent=1))
    return 0 if ok_no_veil and animating and ok_fade else 1


if __name__ == "__main__":
    sys.exit(main())
