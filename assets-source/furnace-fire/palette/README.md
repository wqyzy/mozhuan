---
title: 《炉火不熄》固定 80 色色板
status: accepted
owner: AI
created: 2026-12-12
updated: 2026-12-12
source: 用户确认的 80 色候选 + 项目内部确定性抽色脚本
tags: [ui, palette, v3, frozen, sprites]
---

# 固定 80 色色板

用户已于 2026-12-12 确认 80 色候选。本目录是生产量化唯一色板源；scripts/sn-sprite-batch.py 只读 assets-source/furnace-fire/palette/palette-80.json，不再按单张图片重新抽色。

## 产物

- palette-80.json：恰好 80 个唯一 RGB 色，含 23 个实际必需 UI/场景色。
- palette-80.png：固定色卡，* 表示必需色。
- freeze_palette.py：从已批准候选确定性重建 JSON 与 PNG；在项目根目录运行 python _temp/ui-v3-palette/freeze_palette.py。

## 量化规则

1. 只量化 alpha=255 像素；alpha 仍只有 0/255。
2. 使用固定 sRGB → CIE Lab（D65）转换，按 Lab 欧氏距离选择最近色；同距离按 JSON 顺序稳定决胜。
3. 保持阈值化、预乘 alpha 降采样和边缘颜色回填流程；透明像素不参与色板映射。
4. 每张产物通过 alpha、主体非空、颜色数上限及所有不透明色属于固定 80 色检查。

## 计数缺口与边界

方案曾声明 27 个必需色，但 v3 主库 5.3 / FURNACE_CITY_PALETTE 实际仅有 23 个唯一色。本色板如实保留 23 色，不补造缺失的 4 色，不能宣称 27 色门槛通过。

冻结前未发现 assets-source/sn-sprites 或 _temp/sn-sprites-raw 产物，因此本任务没有可重量化的已有精灵，也未调用生图。后续生成或重量化仍须逐张人工目视复核；本任务不代表正式游戏资产已接入或真机视觉验收已通过。

## 验证

    python scripts/sn-sprite-batch.py --check-palette
    node --test tests/palette-freeze.test.mjs
