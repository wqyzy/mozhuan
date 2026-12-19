# 2026-12-19 史诗以下球皮肤去拖尾实跑证据

用户反馈：史诗以下品质的球的皮肤不要带拖尾了。本目录保存修改后 Web 调试包（`game/build/web-mobile`，Cocos Creator 3.8.8 `platform=web-mobile;debug=true`，10 秒）实跑 8 款球皮（覆盖普通/精良/稀有与史诗/神话、旧皮肤通用拖尾分支与 10 款新皮肤专属拖尾分支）的整屏截图与轨迹探针。

## 文件

| 文件 | 内容 |
|---|---|
| `01-normal-new-bamboo-dust.png` | 普通「竹韵凡尘球」（新皮肤专属分支）：球体与绿色光晕保留，身后无拖尾 |
| `02-fine-old-warm-copper.png` | 精良「暖铜余火球」（旧皮肤通用分支）：球体与微光保留，身后无拖尾 |
| `03-rare-old-liquid-gold.png` | 稀有「鎏金余火球」（旧皮肤通用分支）：球体与金色光晕保留，身后无拖尾 |
| `04-rare-new-cinnabar-cloud.png` | 稀有「朱砂祥云球」（新皮肤专属分支）：球体与橙红光晕保留，身后无拖尾 |
| `05-epic-old-prism.png` | 史诗「五彩流光球」（旧皮肤通用分支）：彩色长拖尾保留 |
| `06-epic-new-iron-starfire.png` | 史诗「玄铁星火球」（新皮肤专属分支）：光晕与紫色雷电拖尾保留 |
| `07-mythic-new-chaos-taiji.png` | 神话「混沌太极球」（新皮肤专属分支）：光晕与水墨拖尾保留 |
| `08-mythic-old-undying.png` | 神话「不熄余火球」（旧皮肤通用分支）：火焰拖尾保留 |
| `contact-sheet-balls.png` | 8 张截图同一战斗区域的 2×4 对比拼图（上排 1–4 为史诗以下，下排 5–8 为史诗/神话） |
| `probe.json` | 探针：每款球皮的 `ballItemId`、`trails` 轨迹条数与轨迹点数、是否带拖尾、是否通过 |
| `build-web.log` | Web 调试构建日志：`build Task (web-mobile) Finished in (10 s)` |
| `capture.log` | `scripts/capture-round30-ball-trail-rarity.mjs` 实跑标准输出 |

## 探针结果（模拟 2.4 秒后读取 `grayboxView.trails`）

| # | 球皮 | 品质 | 预期拖尾 | 轨迹条数 | 轨迹点数 | 判定 |
|---|---|---|---|---|---|---|
| 1 | `ball-bamboo-dust` 竹韵凡尘球 | normal 普通 | 无 | 0 | 0 | pass |
| 2 | `ball-warm-copper` 暖铜余火球 | fine 精良 | 无 | 0 | 0 | pass |
| 3 | `ball-liquid-gold` 鎏金余火球 | rare 稀有 | 无 | 0 | 0 | pass |
| 4 | `ball-cinnabar-cloud` 朱砂祥云球 | rare 稀有 | 无 | 0 | 0 | pass |
| 5 | `ball-prism` 五彩流光球 | epic 史诗 | 有 | 1 | 16 | pass |
| 6 | `ball-iron-starfire` 玄铁星火球 | epic 史诗 | 有 | 1 | 20 | pass |
| 7 | `ball-chaos-taiji` 混沌太极球 | mythic 神话 | 有 | 1 | 19 | pass |
| 8 | `ball-undying` 不熄余火球 | mythic 神话 | 有 | 1 | 16 | pass |

- 8/8 判定通过；所有球皮 `currentBallItemId` 与装备一致、局面 `Playing`、清砖 260/260 正常；console error 0、exception 0。
- 视觉人工复核：对比拼图上排 1–4 号球只有球体、光晕与环绕粒子，身后没有线条/飘带/尾迹星屑；下排 5–8 号球身后拖尾与修改前一致（彩虹、紫电、水墨、火焰）。

实跑环境：本地静态服务 `127.0.0.1:8789` + 无头 Chrome CDP `9335`，390×844@2x，关卡 `scene-lantern-street-1-light-hook`。
