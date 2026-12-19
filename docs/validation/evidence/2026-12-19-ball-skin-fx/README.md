# 2026-12-19 全部球皮肤光效品质分档实跑证据

用户统一规定：普通、精良球皮肤无光晕、无拖尾；稀有球皮肤有光晕、无拖尾；史诗及以上球皮肤有光晕、有拖尾。本目录保存全部 17 款球皮肤逐一实跑（每款单独进战斗、模拟 2.4 秒、截整屏）的截图、裁剪拼图与轨迹探针。

## 文件

| 文件 | 内容 |
|---|---|
| `01-normal-ball-clean-stone.png` … `17-mythic-ball-azure-dragon.png` | 17 款球皮肤整屏战斗截图（文件名含品质与球皮 id） |
| `contact-sheet-1.png` | 01–09 号裁剪拼图：普通青石余火球、精良暖铜余火球、稀有鎏金余火球、史诗星火、史诗回响、神话不熄、史诗五彩流光、普通粗朴青石、精良铜鎏暖玉 |
| `contact-sheet-2.png` | 10–17 号裁剪拼图：稀有朱砂祥云、史诗玄铁星火、神话混沌太极、普通竹韵凡尘、精良红铜炉火、稀有无海流云（沧海流云）、史诗麒麟瑞炎、神话苍龙乾坤 |
| `probe.json` | 探针：每款球皮的实际 `ballItemId`、局面、轨迹条数/点数与判定 |
| `capture.log` | `scripts/capture-round33-ball-skin-fx.mjs` 实跑标准输出 |

## 探针结果（模拟 2.4 秒后读取 `grayboxView.trails`）

| 品质 | 球皮肤 | 预期光晕 | 预期拖尾 | 实测轨迹（条/点） | 结果 |
|---|---|---|---|---|---|
| 普通 normal | 青石余火球 ball-clean-stone | 无 | 无 | 0 / 0 | pass |
| 精良 fine | 暖铜余火球 ball-warm-copper | 无 | 无 | 0 / 0 | pass |
| 稀有 rare | 鎏金余火球 ball-liquid-gold | 有 | 无 | 0 / 0 | pass |
| 史诗 epic | 星火余火球 ball-starfire | 有 | 有 | 1 / 14 | pass |
| 史诗 epic | 回响余火球 ball-echo | 有 | 有 | 1 / 11 | pass |
| 神话 mythic | 不熄余火球 ball-undying | 有 | 有 | 1 / 16 | pass |
| 史诗 epic | 五彩流光球 ball-prism | 有 | 有 | 1 / 16 | pass |
| 普通 normal | 粗朴青石球 ball-rough-stone | 无 | 无 | 0 / 0 | pass |
| 精良 fine | 铜鎏暖玉球 ball-bronze-jade | 无 | 无 | 0 / 0 | pass |
| 稀有 rare | 朱砂祥云球 ball-cinnabar-cloud | 有 | 无 | 0 / 0 | pass |
| 史诗 epic | 玄铁星火球 ball-iron-starfire | 有 | 有 | 1 / 18 | pass |
| 神话 mythic | 混沌太极球 ball-chaos-taiji | 有 | 有 | 1 / 17 | pass |
| 普通 normal | 竹韵凡尘球 ball-bamboo-dust | 无 | 无 | 0 / 0 | pass |
| 精良 fine | 红铜炉火球 ball-copper-furnace | 无 | 无 | 0 / 0 | pass |
| 稀有 rare | 沧海流云球 ball-sea-cloud | 有 | 无 | 0 / 0 | pass |
| 史诗 epic | 麒麟瑞炎球 ball-qilin-flame | 有 | 有 | 1 / 16 | pass |
| 神话 mythic | 苍龙乾坤球 ball-azure-dragon | 有 | 有 | 1 / 18 | pass |

- 17/17 判定通过（局面 `Playing`、清砖 260/260 正常）；console error 0、exception 0。
- 人工逐格复核拼图：
  - **普通/精良 6 款**：只有球体本身（青石、铜球、石块、绿竹、红铜），周围无圆形光晕、无环绕星屑/粒子、无拖尾；
  - **稀有 3 款**：鎏金（金色光晕）、朱砂祥云（橙红光晕）、沧海流云（蓝色光晕与环绕粒子）均有光晕，身后无拖尾；
  - **史诗/神话 8 款**：星火（橙焰）、回响（粉色声波）、不熄（金色火焰）、五彩流光（彩虹）、玄铁星火（紫电）、混沌太极（水墨）、麒麟瑞炎（火焰）、苍龙乾坤（金色）均同时保留光晕与拖尾。
- 白热超载时的白热提示环属于战斗状态反馈，不属于球皮光晕；普通/精良球在白热时仍保留该提示（未在本次 2.4 秒截图中触发）。

实跑环境：本地静态服务 `127.0.0.1:8792` + 无头 Chrome CDP `9338`，390×844@2x，Web 调试包（2026-12-19 14:17 构建，11 秒），关卡 `scene-lantern-street-1-light-hook`。
