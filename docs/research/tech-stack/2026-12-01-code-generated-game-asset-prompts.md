---
title: 纯代码游戏素材与场景提示词调研
status: draft
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: GitHub 仓库与文档、X 公开帖文；项目内部 AI 综合
tags: [research, game-art, procedural, prompts, github, x, scene, town]
---

# 纯代码游戏素材与场景提示词调研

## 1. 研究问题

用户希望改进《炉火不熄》当前偏简单、缺少大城镇背景的场景素材，并了解 GitHub 与 X 上是否存在“纯代码创作游戏素材”的项目和提示词参考。

调研范围：程序化 2D/3D 游戏美术、模块化城镇、场景生成、图像/视频模型的游戏素材提示词、风格一致性与视觉验收循环。

观察日期：2026-12-01。本文是项目内部 AI 综合，证据等级以来源不同分为 B/C/D；社交帖文中的效果与性能数字均为作者自述，未在本项目复现。

## 2. 结论

**有，而且参考不少。但最值得学习的不是“一句神奇提示词”，而是四件套：**

1. **美术语法**：固定色板、轮廓、线条层级、材质、构图和运动规则；
2. **语义场景数据**：把建筑、街道、道具、灯光写成可重建的数据，而不是一堆散坐标；
3. **确定性生成器**：同一 seed 得到同一场景，静态部分烘焙、动态部分运行时绘制；
4. **验收循环**：先写可检查的 rubric，再渲染同条件对比，一次只改一个变量。

对大城镇背景，最稳的路线是 **模块化建筑/道具 + 街道网络/地块生成 + 前中后景分层**，而不是让模型一次吐出整张复杂城市图。

## 3. GitHub 项目

| 项目 | 版本/许可 | 直接价值 | 可借鉴点 | 限制 |
|---|---|---|---|---|
| [xihoo/procedural-game-art](https://github.com/xihoo/procedural-game-art) | 1624f696 / MIT | 纯代码游戏美术工作流 | 先定观看条件、先做代表样品、视觉诊断表、代码实现/运行/看图三项分开 | 新仓库，star 少；内容是 Skill 规范，不是现成城镇生成器 |
| [nitzangames/procedural-game-art](https://github.com/nitzangames/procedural-game-art) | 20484e0 / MIT | 程序化美术系统化 | art grammar、semantic plan → bake layer → compositor、确定性 seed、conformance sheet | 偏通用程序化插画，不直接解决城镇布局 |
| [iamnbutler/world-kit](https://github.com/iamnbutler/world-kit) | 4c582885 / 代码 MIT、资产 CC0 | 模块化城镇/建筑 kit | 1,143 个模块、街道与地块、quiet budget、相机与可见性规则、单部件提示词 | 3D 像素风、Blender 5.3；只能借鉴方法，不能直接当 2D 素材 |
| [hxtnv/citygen](https://github.com/hxtnv/citygen) | 4a3391d / MIT | 纯数据城镇生成 | 主街→支路→街区→地块→建筑；道路轮廓、人行道、路口、建筑朝向；core 与渲染分离 | 现代城市、3D；作者明确说不维护 |
| [scenario-labs/skills](https://github.com/scenario-labs/skills) | 0a105d2 / MIT | 游戏素材提示词与 QA | game-assets、side-view-game-kit、textures、consistency、refine-loop、quality-gate | 实际生成依赖 Scenario MCP/账号；本文只借用提示词与验收结构 |
| [kbraiden/pixelmaker-godot-plugin](https://github.com/kbraiden/pixelmaker-godot-plugin) | 453cfd9 / MIT | 最小图像提示词示例 | sprite/background/texture 三类模板；背景强调 no characters/no text/tileable | 作者明确说是 placeholder/prototype 工具，不替代美术 |
| [watabou/TownGeneratorOS](https://github.com/watabou/TownGeneratorOS) | 7fbc87a / GPL-3.0 | 中世纪城镇布局 | 城市网格、街区、建筑与地图生成 | GPL、Haxe/OpenFL、旧项目；适合参考算法，不适合直接并入项目 |
| [BigBlueCeiling/GameBackgroundGenerator](https://github.com/BigBlueCeiling/GameBackgroundGenerator) | c88f673 / MIT | 滚动背景生成方向 | SDXL 背景生成的项目入口 | 仓库只有 README，没有可核对的提示词或实现，证据弱 |

### 3.1 最值得深读的五份文件

1. [xihoo SKILL.md](https://raw.githubusercontent.com/xihoo/procedural-game-art/main/SKILL.md)：纯代码美术的完整工作边界与迭代流程。
2. [xihoo 2d-art.md](https://raw.githubusercontent.com/xihoo/procedural-game-art/main/references/2d-art.md)：图标、精灵、背景、纹理的结构化绘制规则。
3. [nitzangames SKILL.md](https://raw.githubusercontent.com/nitzangames/procedural-game-art/main/SKILL.md)：art grammar 与 semantic plan/bake/compositor 分层。
4. [world-kit new-piece prompt](https://raw.githubusercontent.com/iamnbutler/world-kit/main/docs/prompts/new-piece.md)：单模块资产的提示词规范，强调尺寸、原点、材质、视角、检查和提交。
5. [Scenario side-view prompt templates](https://raw.githubusercontent.com/scenario-labs/skills/main/skills/scenario-side-view-game-kit/references/prompt-templates.md)：背景、中景、墙纹理、平台、道具的成套提示词。

## 4. X 上的参考

| 帖文 | 作者/日期 | 可借鉴内容 | 证据等级 |
|---|---|---|---|
| [零素材、零引擎的等距世界](https://x.com/zer0point_eth/status/2118636210474119276) | zer0point_eth / 2026-11-06 | 用 TypeScript 直接生成等距世界、昼夜、天气、灯塔和玩法；原文给了“zero-engine, pure JS isometric world”提示词方向 | C/D，作者自述 |
| [万圣节像素场景完整提示词](https://x.com/zer0point_eth/status/2116832762912973220) | zer0point_eth / 2026-11-01 | 明确画幅、冷暖对比、雨/火星/烟/闪烁光、1080p 与长时间循环 | C/D，作者自述 |
| [三层视差背景完整提示词](https://x.com/majidmanzarpour/status/1906896281286422654) | majidmanzarpour / 2025-04-01 | 一张图分上中下三层：不透明远景、半透明中景、透明前景；同宽、同风格、留缝隙 | C，作者经验 |
| [规则书 + 评审循环](https://x.com/rewind02/status/2124835573646995461) | rewind02 / 2026-11-23 | 禁止外部模型/贴图、程序化材质、视觉 QA、每轮只修一个具体问题 | C/D，作者自述 |
| [把有效提示词存成 JSON](https://x.com/rewind02/status/2113934403478999211) | rewind02 / 2026-10-24 | 固定模板 + 单一变量，避免角色、怪物、道具风格漂移 | C，作者经验 |
| [程序化像素场景](https://x.com/dedene/status/2127007847229583658) | dedene / 2026-11-29 | 树木算法生长、雪橇轨迹回填、音乐与音效也合成 | C/D，作者自述 |
| [citygen 城镇生成](https://x.com/hxtnv44/status/2125687731535622460) | hxtnv44 / 2026-11-25 | 五种城镇类型、真实道路几何、街区功能、建筑朝向街面、全程序化 | B/C，已核对仓库 |
| [3D 素材提示词示例](https://x.com/TimJayas/status/2073250825858892241) | TimJayas / 2026-07-04 | 用 primitive shapes + SDF/shader 融合角色，JSON 定义参数，强调 mobile-performant | C/D，作者自述 |

## 5. 提示词的正确结构

### 5.1 纯代码场景提示词

纯代码提示词更像“小型技术规格书”，不是图片描述。建议固定包含：

1. **任务与输出**：生成什么、保存成什么、逻辑分辨率是多少；
2. **观看条件**：镜头、视角、屏幕占比、目标设备；
3. **视觉语法**：色板、轮廓、线条、材质、明度层级；
4. **场景结构**：前/中/后景、道路、建筑、道具、灯光、 landmark；
5. **确定性规则**：seed、模块 ID、变体规则，不使用玩法 RNG；
6. **性能边界**：最大节点数、透明层数、粒子数、是否运行时生成；
7. **验收 rubric**：可检查的 pass/fail 条目；
8. **交付物**：源文件、PNG、场景 JSON、预览图、哈希。

### 5.2 单模块提示词

world-kit 的提示词值得直接借用：先读规范，再写一个部件；明确家族、尺寸、原点、朝向、材质色阶、装饰点、层级、变体和检查命令。它反复强调：**导出成功不等于看起来对，必须在实际相机、实际尺寸、邻近资产旁边检查。**

### 5.3 评审提示词

Scenario 的 refine-loop 核心是：

- 生成前写 rubric；
- 小批量验证配方；
- 每个失败项只做最便宜的定向修复；
- 每轮只改一个变量；
- 从已批准基线重新生成，不把上一次输出当新基线；
- 三轮无改善就停止并报告，不无限重抽。

## 6. 给《炉火不熄》的适配提示词

### 6.1 大城镇主背景

```text
为《炉火不熄》制作一张 720×1280 的竖屏城镇背景，只允许 SVG/Canvas/代码路径，禁止外部图片、模型和贴图。

镜头：固定 2D 侧视略带俯视，炉城街巷从画面下方半间炉向远处钟楼延伸。
构图：前景为半间炉门口、木案、火钳与炭堆；中景为灯市街、摊位、行人和悬挂灯笼；远景为层叠屋顶、烟囱、城墙、山与钟楼剪影。
色彩：深墨底、青砖灰绿、旧木棕、黑铁、黄铜边、暖橙窗火；冷暖对比强，但玩法中心保持低对比。
细节规则：大屋面、墙面、地面保持安静；对比集中在屋檐、门窗、灯笼、招牌和道具；每个模块 2–3 个明度层级；禁止均匀随机噪点。
结构：输出 far/mid/foreground 三层场景数据与 PNG；所有模块带 id、footprint、origin、layer、palette、variantSeed；同一 seed 必须得到同一场景。
验收：360×640 缩略图能读出“炉城街巷→钟楼”；无外部资产；无文字；层间无穿插；中心操作区无明显高亮。
```

### 6.2 城镇模块

```text
向《炉火不熄》程序化城镇 kit 添加一个模块：[名称/用途/家族/ rough size]。
先读取视觉令牌、场景语法和现有同类模块。只用代码路径，不导入外部模型或贴图。
定义 footprint、origin、facing、layer、palette ramp、decor points、variantSeed 和可拼接边。
大表面至少 75% 使用同一主体明度；边缘、开口、道具才允许高对比。
在实际游戏相机、实际尺寸、邻近资产旁检查；输出源文件、PNG、结构 JSON 与 rubric 结果。
```

### 6.3 视觉评审

```text
对照 rubric 审查这张场景图，逐项输出 pass/fail、缺陷位置和可执行修复。
禁止只说“更精致”“更真实”。优先检查：主体轮廓、明度层次、细节频率、材质区分、遮挡关系、模块接缝、缩略图可读性。
每轮只改一个变量，从已批准基线重新渲染；同一条件对比；三轮无改善则停止并报告剩余问题。
```

## 7. 对当前项目的建议

1. **先补“大城镇”的结构，不先堆贴图**：街道网络 → 街区/地块 → 建筑模块 → 道具/灯笼 → 前中后景合成。
2. **采用模块化代码资产**：建筑、屋顶、门窗、摊位、灯笼、烟囱各自参数化，场景由 seed 组合。
3. **保持 C 方向材质语言**：黑铁、黄铜、青砖、旧木、暖橙炉火；大表面安静，边缘和开口出细节。
4. **建立 conformance sheet**：把全部模块、色板、线条、灯光状态和一座小街景放在一张图上验收。
5. **图像模型只做概念参考**：若使用，保存 baseline + delta 提示词 JSON；最终场景仍由代码生成，避免风格漂移和不可编辑。
6. **把“复杂”拆成可验证层**：先让 360×640 读得懂，再增加中景细节，最后加动态火星、烟、灯笼闪烁。

## 8. 风险与限制

- X 帖文多为作者自述，未独立复现；不能把“10 分钟”“100ms”“零资产”当作本项目性能承诺。
- world-kit 与 citygen 都是 3D 项目，只能借鉴模块化、相机、街道和地块方法。
- Scenario 技能依赖其 MCP/账号；本项目未安装、未调用其生成服务。
- 纯代码不等于自动高质量；复杂度必须靠模块、规则和验收控制。
- 外部仓库许可证不同；复用代码前需逐项核对，不能把 GPL 代码直接并入当前项目。

## 9. 来源清单

### GitHub

- https://github.com/xihoo/procedural-game-art
- https://github.com/nitzangames/procedural-game-art
- https://github.com/iamnbutler/world-kit
- https://github.com/hxtnv/citygen
- https://github.com/scenario-labs/skills
- https://github.com/kbraiden/pixelmaker-godot-plugin
- https://github.com/watabou/TownGeneratorOS
- https://github.com/BigBlueCeiling/GameBackgroundGenerator

### X

- https://x.com/zer0point_eth/status/2118636210474119276
- https://x.com/zer0point_eth/status/2116832762912973220
- https://x.com/majidmanzarpour/status/1906896281286422654
- https://x.com/rewind02/status/2124835573646995461
- https://x.com/rewind02/status/2113934403478999211
- https://x.com/dedene/status/2127007847229583658
- https://x.com/hxtnv44/status/2125687731535622460
- https://x.com/TimJayas/status/2073250825858892241

## 10. 补充调研：awesome-gamedev-agent-skills

来源：用户提供的 [X 帖子](https://x.com/yiyirats/status/2126326428882829463) 指向 [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)。观察日期：2026-12-01。

结论：仓库包含 AI 辅助游戏素材制作技能，核心是 `create-game-assets`；但它不是“纯代码自动生成美术资产”的生成器。

- 它覆盖：美术方向、样式指南、精灵/像素画/图块/图标/纹理、AI 图像生成提示词、确定性尺寸/透明通道/锚点标准化、接触表、许可与来源记录、验收门禁。
- 它明确把图像生成当作生产流程中的一种工具，不把提示词结果直接当可交付资产。
- 它没有专门提供 Cocos 纯代码 SVG/Canvas 城镇生成器；没有图像生成工具时，建议先做 brief/manifest 或保留灰盒。
- 可借鉴到本项目：`asset-manifest.json` 字段、`asset_report.py` 的尺寸/alpha/颜色检查、`build_preview_sheet.py` 接触表、固定种子/参考图、一次只改一个变量的一致性规则。
- 对《炉火不熄》的价值：验证我们当前“提示词任务书 + SVG/代码生成 + 确定性导出 + 自动验收”的方向；无需安装整套 79 个技能。

## 11. 补充调研：DSH Game Studio

来源：用户提供的 [X 帖子](https://x.com/goan999999/status/2125144455133135131)（两条链接推文 ID 相同，仅追踪参数不同），对应仓库 [ZSeven-W/dsh-game-studio](https://github.com/ZSeven-W/dsh-game-studio)。观察日期：2026-12-01。

结论：它有 AI 辅助素材制作，但主线是“代码绘制占位资产 + 图像模型候选 + 人工选择替换”，不是纯代码程序化美术生成器。

- 代码侧：2D/3D 模板、SVG 资产槽、代码绘制角色、SVG→PNG 栅格化、版本历史、自动试玩与截图。
- AI 侧：通过 OpenAI 或 Codex 为每个资产槽生成 1–4 张候选图，可带参考图，生成前显示费用确认，应用后重建预览。
- 质量侧：检查透明背景、取景、尺寸，记录 ASSETS.json 来源，代码与美术一起回滚。
- 限制：依赖 DSH 0.2.1+、Node 24.11+、OpenAI Key 或 Codex 登录；不是 Cocos 插件，也不能直接生成我们需要的城镇模块系统。
- 可借鉴：资产槽、候选编号、费用确认、参考图复用、透明/取景检查、ASSETS.json、代码+美术版本绑定、自动试玩闭环。
