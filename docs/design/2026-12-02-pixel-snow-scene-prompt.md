---
title: 雪地石路场景像素生图提示词与制作方案
status: draft
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 用户提供的第二张雪景像素参考图；项目内部 AI 分析与适配
tags: [design, prompts, pixel-art, snow, scene, image-generation, furnace-fire]
---

# 雪地石路场景像素生图提示词与制作方案

## 1. 方式选择

**不使用 SVG。** SVG 是矢量路径，擅长图标、UI 和几何插画，不适合这种低分辨率像素块、有限色板和手工像素清理的质感。

推荐流程：

1. 用参考图引导栅格生图；
2. 将结果降到 360×480 原生像素网格；
3. 收敛到 32–64 色；
4. 清理杂色、连通石路、统一雪帽和光源；
5. 最近邻放大到 1080×1440；
6. 需要动效时，再拆层加入飘雪、脚印和灯光。

## 2. 第二张图素材特点

### 2.1 视角与构图

- 竖屏 3:4，略带俯视的 2.5D 像素场景。
- 画面中央是一条 S 形石路，从底部中央向中上方延伸。
- 左侧和右侧由岩石、雪堆、树木围合，形成自然边框。
- 底部有阶梯和木栅栏，强调入口与纵深。
- 中景偏空，保留呼吸感；细节集中在边缘、树木和道具。

### 2.2 地形与路径

- 厚雪覆盖地面，雪面不是纯白，而是蓝灰、米白、淡紫灰的像素簇。
- 石路由大块 irregular flagstones 铺成，砖缝有阴影和残雪。
- 石路边缘有轻微高低差，部分石块被雪覆盖。
- 岩石沿路两侧堆叠，形成崖壁和台阶。
- 地面有少量脚印，增加生活感。

### 2.3 树木与植物

- 左侧有梅树，枝干深褐、曲折，枝上点缀红色梅花。
- 树冠不是圆形色块，而是由多层像素簇、枯枝和花簇组成。
- 松树呈深绿色，枝头有积雪。
- 灌木低矮，分布在岩石和墙角。
- 雪沿枝干上侧堆积，形成白色帽边。

### 2.4 建筑与道具

- 远处有古代中式屋舍轮廓，白墙、深灰瓦顶、木构。
- 木栅栏、石灯、木桶、石阶作为点缀。
- 建筑只占画面一小部分，不能抢走石路和地形。
- 所有道具共享同一光源、描边和像素尺度。

### 2.5 色彩

- 雪：米白、淡蓝灰、淡紫灰；
- 石头：蓝灰、深灰、少量青绿；
- 树木：深绿、墨绿、褐木；
- 梅花：暗红、朱红、少量粉色；
- 木质：深棕、暖棕；
- 灯光：暖橙、米黄，仅作小面积点缀。

### 2.6 像素风格

- 16-bit / 32-bit 中国独立游戏像素美术。
- 清晰像素边缘，有限色板，手工像素簇。
- 不使用抗锯齿、模糊、 painterly 或矢量渐变。
- 大形清楚，小细节用像素点表现。
- 最近邻放大，保持硬边像素块。

## 3. 中文完整提示词

```text
生成一张竖屏 3:4 的中国古代雪地庭院石路场景，风格为高品质 16-bit / 32-bit 像素风游戏背景，略带俯视的 2.5D 视角。

画面中央是一条 S 形石路，从底部中央向中上方延伸。石路由大块不规则青石铺成，石缝有深色阴影和残雪，边缘有轻微高低差。左侧和右侧用岩石、雪堆、梅树、松树和灌木自然围合，形成边框。底部有石阶和木栅栏，强调入口与纵深。中景偏空，保留呼吸感，细节集中在画面边缘。

左侧有一棵曲折梅树，深褐枝干上点缀暗红与朱红梅花，枝头有积雪。周围有深绿色松树、低矮灌木和蓝灰色岩石，雪沿岩石与枝干上侧堆积。远处有少量中国古代屋舍轮廓，白墙、深灰瓦顶、深色木构，只占画面一小部分。点缀木栅栏、石灯、木桶和石阶，所有道具共享同一光源、描边和像素尺度。

色彩以蓝灰、米白、淡紫灰雪色为主，搭配深绿松树、褐木、暗红梅花和少量暖橙灯光。画面明亮通透，深色只用于石缝、枝干和屋檐，不使用大面积黑底。像素边缘清晰，有限色板，手工像素簇，无抗锯齿，无模糊，无矢量渐变，最近邻放大质感。无人物，无文字，无水印，无 UI，无边框。
```

## 4. 英文优化提示词

```text
High-quality 16-bit / 32-bit Chinese indie game pixel art background, vertical 3:4 composition, slightly elevated 2.5D top-down view.

A winding S-shaped stone path runs from the bottom center toward the upper middle of the frame. Large irregular blue-gray flagstones, dark grout shadows, patches of snow, subtle height changes along the path edges. Rocky cliffs, snowdrifts, plum trees, pine trees and low shrubs frame both sides. Stone steps and a wooden fence at the bottom emphasize entrance and depth. Keep the middle ground open and breathable; concentrate detail around the edges.

A gnarled plum tree on the left with dark brown branches, deep red and vermilion blossoms, snow resting on upper branches. Dark green pines, low shrubs, blue-gray rocks. A small distant Chinese tavern silhouette with white walls, dark gray tiled roof and dark timber framing. Wooden fence, stone lantern, wooden barrel and stone steps as subtle props. Consistent light direction, outline weight and pixel scale.

Palette: blue-gray, warm white, pale lavender-gray snow; deep green pine; brown wood; dark red plum blossoms; small warm orange lantern accents. Bright and clear, dark tones only in grout, branches and eaves, no large black areas. Crisp pixel edges, limited color palette, hand-crafted pixel clusters, no anti-aliasing, no blur, no vector gradients, nearest-neighbor upscale look. No characters, no text, no watermark, no UI, no border.
```

## 5. 负面提示词

```text
photorealistic, 3D render, smooth vector, SVG, anti-aliased, blurry, painterly, soft focus, anime, neon, oversaturated, dark scene, black background, heavy vignette, text, letters, watermark, logo, UI, button, frame, border, characters, people, malformed architecture, duplicated objects, distorted perspective, random noise, excessive detail in the center
```

## 6. 推荐生成参数

- 参考图：用户提供的第二张雪景图；
- 画幅：3:4；
- 生图分辨率：2K；
- 原生像素网格：360×480；
- 色板：32–64 色；
- 放大：最近邻 3 倍至 1080×1440；
- 固定 seed：20261202；
- 后期：路径连通检查、雪帽统一、杂色清理、硬边像素检查。

## 7. 对《炉火不熄》的适配

生成后将雪景石路作为炉城冬日地点参考，可进一步加入半间炉门口、火钳、炭堆、灯笼和炉火暖光，但本张先验证纯像素地形与氛围，不加入复杂玩法 UI。
