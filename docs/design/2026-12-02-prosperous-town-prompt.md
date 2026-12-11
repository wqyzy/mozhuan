---
title: 《炉火不熄》明亮繁华田园城镇生图提示词
status: draft
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 用户要求；第二张像素雪景图风格；项目内部 AI 适配
tags: [design, prompts, pixel-art, town, prosperous, pastoral, image-generation]
---

# 《炉火不熄》明亮繁华田园城镇生图提示词

## 1. 输出方式

- 不使用 SVG；
- 使用 sensenova-u1.6-lite 栅格生图；
- 主背景原生像素网格 540×720，96 色；
- 模块表原生像素网格 540×720，96 色；
- 最近邻放大 6 倍至 3240×4320；
- 固定种子：主背景 20261202，模块表 20261203。

## 2. 城镇主背景提示词

```text
Masterpiece high-quality 16-bit / 32-bit Chinese indie game pixel art background, vertical 3:4 composition, bright ancient Chinese prosperous pastoral metropolis, slightly elevated 2.5D top-down view.

A vast lively Chinese town unfolds along a broad turquoise river. Multiple stone arch bridges connect dense neighborhoods. Countless traditional Chinese buildings with white plaster walls, dark gray tiled roofs, warm timber framing, red lanterns and shop awnings line both banks. Busy market streets, tea houses, craft shops, food stalls, wagons, vendors and small crowds fill the midground. A grand multi-tier bell tower and several furnace towers with gentle smoke rise above the rooftops. Courtyard gardens, willow trees, peach blossoms, rice fields and vegetable patches appear between buildings. Distant green mountains and soft white clouds frame the horizon.

The town should feel prosperous, crowded, warm and welcoming, like a major Jiangnan city before a festival, while keeping a peaceful pastoral atmosphere. Clear visual layers: detailed rooftops and landmarks in the distance, busy streets and bridges in the middle, trees, fences, market stalls and riverbanks in the foreground. Strong depth, readable silhouettes, rich but controlled detail, no single empty center.

Palette: bright warm white, pale blue-gray, turquoise water, jade green foliage, olive and fresh green fields, white walls, blue-gray roofs, dark brown timber, cinnabar red lanterns, warm orange sunlight and furnace glow. Bright daylight, soft warm shadows, no large black areas, no heavy vignette.

Crisp pixel edges, limited color palette, hand-crafted pixel clusters, clean silhouettes, no anti-aliasing, no blur, no vector gradients, nearest-neighbor upscale look. No text, no letters, no watermark, no logo, no UI, no border, no frame.
```

## 3. 城镇模块素材表提示词

```text
High-quality 16-bit / 32-bit Chinese indie game pixel art modular town asset sheet, vertical 3:4 composition, clean pure white background, organized grid layout, slightly elevated 2.5D isometric view.

A comprehensive set of bright ancient Chinese prosperous pastoral town modules: small and large houses, corner houses, white plaster walls, dark gray tiled roofs, roof ridges, wooden doors, lattice windows, glowing windows, red lanterns, hanging shop banners, market stalls, food carts, wooden barrels, jars, stone lanterns, wooden fences, stone steps, stone bridges, willow trees, plum blossom trees, pine trees, shrubs, rocks, snow-free green grass, vegetable patches, a small blacksmith furnace shop with chimney, and a multi-tier bell tower.

Every module is separated, centered in its own cell, with consistent scale, light direction from upper left, dark brown outlines, clean silhouette and transparent-looking white background. Modular pieces must be usable in a Cocos 2D game. Rich but controlled pixel detail, crisp edges, limited palette, no anti-aliasing, no blur, no vector gradients. No text, no letters, no dimension labels, no watermark, no logo, no UI, no border, no frame.
```

## 4. 负面提示词

```text
photorealistic, 3D render, smooth vector, SVG, anti-aliased, blurry, painterly, soft focus, anime, neon, oversaturated, dark scene, black background, heavy vignette, text, letters, watermark, logo, UI, button, frame, border, malformed architecture, duplicated objects, distorted perspective, random noise, cluttered composition, empty center, low detail, muddy colors
```

## 5. 验收

- 第一眼是明亮、繁华、有生活气的中国古代城镇；
- 有河流、多桥、密集屋顶、集市、灯笼、钟楼和炉火烟囱；
- 同时保留田园感：树木、花、田地、庭院；
- 像素边缘清晰，有限色板，无抗锯齿和模糊；
- 无文字、水印、UI、边框；
- 输出尺寸 3240×4320。
