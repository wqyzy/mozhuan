---
title: 炉城·明亮田园像素风素材复用规范
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 《炉火不熄》城镇、店铺与雪景样张的已验证制作经验；项目内部 AI 总结
tags: [design, art-direction, pixel-art, prompts, pipeline, reusable, furnace-fire]
---

# 炉城·明亮田园像素风素材复用规范

## 1. 风格定义

**风格名：炉城·明亮田园像素风**

一句话：**用明亮的 16-bit / 32-bit 像素语言，表现中国古代田园城镇的繁华、烟火气和炉火温度。**

适用素材：

- 城镇主背景；
- 街道、河流、石桥、集市；
- 店铺周边与门面；
- 房屋、树木、菜畦、道具模块；
- 雪景、庭院、远景；
- 后续角色、顾客、NPC 与动画。

不适用：

- 写实工笔铁器特写；
- 黑暗奇幻场景；
- 扁平 SVG 图标；
- 复杂 3D 场景；
- 大段文字、UI 面板和按钮。

## 2. 视觉支柱

### 2.1 明亮第一

- 第一眼必须是明亮、温暖、有生活气的城镇；
- 深色只用于屋顶、木构、石缝和轮廓；
- 不使用大面积黑底、重暗角、黑色半透明遮罩；
- 炉火和灯笼是小面积暖色焦点，不把整幅图拉暗。

### 2.2 中国古代 + 田园 + 繁华

- 建筑：白墙、黛瓦、木构、石基、灯笼、店招；
- 城镇：河流、石桥、街巷、集市、钟楼、烟囱；
- 田园：梅树、垂柳、松树、菜畦、稻田、水井、木栅栏；
- 繁华：行人、摊位、木车、酒旗、店铺、多桥与密集屋顶。

### 2.3 玩具感 2.5D

- 略带俯视的 2.5D 视角；
- 建筑紧凑厚实，正面宽、侧面收窄；
- 屋顶块面清楚，屋檐可轻微上翘；
- 人物使用小而清楚的剪影，不画面部；
- 地形、岩石、树木使用块状体块与像素簇。

### 2.4 像素风

- 16-bit / 32-bit 中国独立游戏像素美术；
- 清晰像素边缘，有限色板；
- 大形清楚，小细节用像素点表现；
- 不使用抗锯齿、模糊、矢量渐变和 painterly 质感；
- 最近邻放大，保持硬边像素块。

## 3. 标准色板

| 角色 | 颜色 | 用途 |
|---|---|---|
| 天空 | #F3E6C8 / #E9C99B | 米白到浅杏渐变 |
| 雪 | #F2F2FD / #E6E5F3 / #C4C7E6 | 雪地高光与阴影 |
| 水面 | #47ABA9 / #5AB6B3 / #4E8E8D | 河流、水塘 |
| 草地 | #A0B951 / #60AB63 / #76B46D | 橄榄绿、草绿 |
| 远山 | #A8C0B0 / #8FAE9C / #83A88F | 青绿山峦 |
| 墙面 | #EEE3C8 / #DFE7C7 | 白灰墙、暖白 |
| 屋顶 | #4A4A45 / #4E8E8D / #669A89 | 黛灰、蓝绿瓦顶 |
| 岩石 | #677069 / #8F9A87 | 灰石、青石 |
| 木作 | #7A5236 / #8A6244 | 旧棕木构 |
| 灯笼 | #C46B4E / #D97836 | 朱红、橙红 |
| 炉火 | #F2A33A / #FFE2A3 | 暖橙炉火 |
| 描边 | #383846 | 深色轮廓 |

标准做法：从上述色板选 64–96 色，避免无意义的渐变和杂色。

## 4. 构图规范

- 默认竖屏 3:4；
- 天空或远景占上方约 25%–35%；
- 主路径、河流或街巷形成 S 形视觉引导；
- 左右用树木、岩石、房屋形成自然边框；
- 中心保留呼吸感，不堆满细节；
- 前景放道具、台阶、栅栏或菜畦；
- 中景放主建筑、集市和人物；
- 远景放钟楼、烟囱、山峦和云。

## 5. 建筑规范

- 白灰墙面；
- 深灰或蓝绿瓦顶；
- 厚实木梁、木门、木窗；
- 石基、石阶、台阶；
- 屋顶可用简洁瓦片纹理；
- 屋檐可轻微上翘，不画复杂斗拱；
- 门窗比例大而清楚；
- 店招使用无字木牌 + 简单炉火/器物图案；
- 烟囱位置固定，烟用淡白像素簇；
- 炉口、灯笼、窗户可用小面积暖光。

## 6. 提示词规范

### 6.1 八段式结构

1. **任务与用途**：游戏背景、店铺周边、门面、模块表；
2. **风格**：16-bit / 32-bit、中国古代、明亮、玩具感 2.5D；
3. **故事**：炉城、九坊、淬水、上元前、半间炉；
4. **构图**：S 形路径、河流、左右边框、前中后景；
5. **视觉语法**：色板、屋顶、木构、石基、像素簇、光源；
6. **细节规则**：人物剪影、无字店招、烟/水/雪规则；
7. **技术与输出**：模型、画幅、原生网格、色板、放大倍数、seed；
8. **验收**：明亮、繁华、田园、像素风、无文字/UI/水印。

### 6.2 中文模板

```text
为抖音小游戏《炉火不熄》制作一张竖屏 3:4 的【任务类型】。

【风格】
高品质 16-bit / 32-bit 中国古代像素风，明亮、温暖、有生活气，略带俯视的玩具感 2.5D 视角。不是写实照片，不是 3D 渲染，不是 SVG，不是黑暗奇幻。

【故事】
炉城靠淬水而建，九坊沿水排开。时值上元前，街坊在田间与街巷走动，钟楼与铁匠铺烟囱可见。整体要繁华、亲切、有人间烟火气。

【构图】
【填写主体、路径、河流、建筑、树木、前景、中景、远景】

【视觉语法】
米白天空、青绿远山、白墙黛瓦、蓝绿屋顶、灰石、深棕木构、朱红灯笼、暖橙炉火。深色只用于屋顶、木构、石缝和轮廓，不使用大面积黑底或重暗角。

【细节规则】
建筑紧凑厚实，白墙、木梁、石基、简洁瓦片纹理；人物使用小而清楚的剪影；店招使用无字木牌与简单图案；烟、水、雪使用像素簇；所有对象共享光源、描边和像素尺度。

【输出】
栅格生图 → 540×720 原生像素网格 → 96 色 → 最近邻放大 6 倍至 3240×4320。固定 seed。无文字、无 UI、无水印、无边框。
```

### 6.3 英文模板

```text
High-quality 16-bit / 32-bit Chinese indie game pixel art, vertical 3:4, bright ancient Chinese prosperous pastoral town, slightly elevated 2.5D view.

Create 【asset type】 for Furnace City. A lively Jiangnan-style town before the Lantern Festival, with rivers, stone bridges, market streets, white plaster walls, dark gray or blue-green tiled roofs, timber framing, stone bases, red lanterns, furnace chimneys, plum trees, willows, vegetable patches and small villagers.

Composition: 【describe subject, S-shaped path or river, framing, foreground, midground, background】.

Palette: warm white, pale blue-gray, turquoise water, jade and olive greens, white walls, blue-gray roofs, dark brown timber, cinnabar lanterns and warm orange furnace glow. Dark tones only for roofs, timber, grout and outlines. No large black areas, no heavy vignette.

Crisp pixel edges, limited palette, hand-crafted pixel clusters, clean silhouettes, no anti-aliasing, no blur, no vector gradients. No text, no letters, no watermark, no logo, no UI, no border.
```

### 6.4 负面提示词

```text
photorealistic, 3D render, smooth vector, SVG, anti-aliased, blurry, painterly, soft focus, anime, neon, oversaturated, dark scene, black background, heavy vignette, text, letters, watermark, logo, UI, button, frame, border, malformed architecture, duplicated objects, distorted perspective, random noise, cluttered composition, empty center, low detail, muddy colors, european house, fantasy castle
```

## 7. 生成技术

### 7.1 当前验证过的流程

1. 使用 sensenova-u1.6-lite 生成 2K 栅格图；
2. 画幅 3:4；
3. 降到 540×720 原生像素网格；
4. 收敛到 96 色；
5. 最近邻放大 6 倍至 3240×4320；
6. 保存原始生图、原生像素图、PNG、JPG、总览和 manifest；
7. 记录模型、seed、提示词、负面提示词和哈希；
8. 人工检查亮度、构图、风格一致性和文字/水印。

### 7.2 一致性修正

- 同一建筑出现多张图时，先确定一张门面基准图；
- 其他场景使用图像编辑，将门面图作为参考替换建筑；
- 保留原街道、邻里、田园和行人；
- 修正后再做一次像素后处理；
- 旧版保留，不覆盖。

### 7.3 推荐复用脚本

使用 `scripts/generate-pixel-scene.py`：

```bash
python scripts/generate-pixel-scene.py --prompt-file prompt.txt --negative-file negative.txt --output-dir output --seed 20261202
```

脚本会完成生图、原生网格、色板收敛、最近邻放大、PNG/JPG 导出和 manifest 记录。

## 8. 验收清单

- 第一眼明亮；
- 中国古代城镇；
- 有田园元素；
- 有繁华/生活气；
- 像素边缘清晰；
- 色板受控；
- 无文字、UI、水印、边框；
- 建筑风格统一；
- 店招无字；
- 输出尺寸正确；
- manifest 哈希正确；
- 旧版可追溯。

## 9. 复用文件

- 本文：视觉与流程规范；
- `assets-source/furnace-fire/prompts/pixel-town-style.json`：机器可读模板；
- `scripts/generate-pixel-scene.py`：通用生成脚本；
- `assets-source/furnace-fire/mockups/2026-12-02-prosperous-town/`：城镇参考样张；
- `assets-source/furnace-fire/mockups/2026-12-02-ban-jian-lu-shop/`：店铺参考样张；
- `assets-source/furnace-fire/mockups/2026-12-02-pixel-snow-scene/`：雪景参考样张。
