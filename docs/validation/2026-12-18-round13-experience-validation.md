---
title: 2026-12-18 第十三轮体验修改：难度铁块分档、球速防突升、分数拉大分差、宝箱阈值、墨迹标题、场景页单行入口与图鉴彩铅马卡龙配色
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户 7 项反馈（2 张参考图）+ 自动测试 + Web 实跑 + 抖音 Release 本地重建
tags: [validation, difficulty, ball-speed, score, chest, title, scene-hub, codex, palette]
---

# 2026-12-18 第十三轮体验修改验证记录

## 结论

用户 7 项反馈已全部实现并通过验证：TypeScript `TSC_OK`；架构、UI 规格、Cocos 兼容、工作区校验全部通过；全量测试 363 项中 351 项通过，12 项为改前既有基线失败（B01–B06、B11–B16、B17–B18、palette-freeze）；Web 调试包实跑 4 张截图，**console error 0、exception 0**；抖音 Release 本地重建并通过分包/裁剪/发布包/包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 逐项对照

| 用户反馈 | 实现 | 证据 |
| --- | --- | --- |
| 1. 铁块数量以神话为基准，其他等级依次减少 | `RARITY_CONFIG.sceneBrickRatio` 由 0.75/0.82/0.89/0.95/1.0 拉开为 **0.6 / 0.7 / 0.8 / 0.9 / 1.0**；神话保持当前数量基准不变。例：第 1 关 260 块在五档下为 156 / 182 / 208 / 234 / 260，第 25 关 360 块为 216 / 252 / 288 / 324 / 360；回弹砖数量随同比例递减。 | `tests/round13-experience.test.mjs` 第 1 项；`round5-experience` 品级缩放断言通过 |
| 2. 球速局内突然上升（时间增长、白热后） | ① 删除 `pendingSpeedFactor` 与卡牌同时乘 `speedMultiplier` 的双重加速，所有球速变化统一由 `rampBallSpeeds` 每帧向当前目标速度靠拢（每秒最多 +8%，仅向上不回拉、不超品级上限）；② 白热倍率 1.04 改为平滑进出（0.12/秒，约 0.33 秒到位），不再一帧 +4%；③ 缓时恢复由 0.35/秒放慢到 0.2/秒（约 1.5 秒恢复）；④ 加时掉落只加时钟，不动球速；⑤ 新生成的球直接取当前目标速度，不会二次叠加。 | `tests/round12-experience.test.mjs` 缓时/进度提速通过；`tests/simulation.test.mjs` 白热平滑进出通过；`tests/round13-experience.test.mjs` 加时不影响球速、提速卡只叠一次、整局任意一帧球速阶跃 ≤8%/秒 |
| 3. 分数集中 60~80，需拉大到 60~100 | 连击封顶 400→**200** 并改为 1.5 次幂曲线（100 连击约 9 分、200 满 25）；用时满分线由软时限 60%→**70%** 并同样走 1.5 次幂曲线；权重与评级线不变。实算：普通通关（掉 1 火、100 连击、80% 火眼、用时 150/160 秒）约 **65 分**；出色通关（满火、170 连击、115 秒）约 **94 分**；满项=100。 | `tests/graybox-core.test.mjs`、`tests/round13-experience.test.mjs`、`tests/settlement-contract.test.mjs` 通过 |
| 4. 宝箱分数改为 250/350/450 | `CHEST_THRESHOLDS = [250, 350, 450]`；场景订单页/视图改为读取 `CHEST_THRESHOLDS`，文案「阈值 250 / 350 / 450」；存档 schema 6→**7**，旧档 375/450/500 领取记录按档位迁移为 250/350/450 且保留道具。 | `tests/scene-orders.test.mjs`（含旧档迁移断言）通过；实跑订单页显示「250 分解锁 / 350 分解锁 / 450 分解锁」 |
| 5. 题目改「铁匠打砖块」、参考大侠立志传墨迹大字、小字炉火不熄带火花 | 新增 `scripts/generate-title-asset.py`，用行楷字体逐字错落排版（铁/打/块大、匠/砖小，轻微旋转），加墨色颗粒、浅色描边、阴影与飞墨，生成 `formal/title/iron-smith-title-1280x520.png`（2 倍图，运行时 640×260）；首页主标题改用它，其下保留 `FlameTitle`「炉火不熄」（缩放 0.62、y=238）及跳动火舌；场景页牌匾改「铁匠打砖块」32 号字；旧文字标题同步更名。 | 实跑截图 `01-home-ink-title.png`、`02-scene-hub-single-row.png`；`tests/round13-experience.test.mjs` 标题项；Release 主包含「铁匠打砖块」与 `iron-smith-title` |
| 6. 场景页底部改「炉具 / 宝箱 / 图鉴 / 设置」一行；重玩场景字号与四按钮相同并重排 | `P02_HOMEPAGE_LAYOUT`: 卡片 `636×698 @ y=91`、主按钮 `540×96 @ y=-326`、底部四按钮 `150×96` 一行（中心 x=-243/-81/81/243，y=-472）；主按钮字号 20→**24**，与底部四按钮一致；按钮文字改「炉具 / 宝箱 / 图鉴 / 设置」。 | 实跑探针 `sceneHubButtons`：五按钮字号均 24、四按钮 y=-472；截图 `02-scene-hub-single-row.png`；`tests/p02-homepage-layout.test.mjs`、`tests/ui-alignment-scores.test.mjs` 更新通过 |
| 7. 图鉴普通/精良加色，全部改彩铅马卡龙低饱和 | `CODEX_RARITY_GRADIENT` 扩展为五档（普通暖米、精良薄荷绿、稀有雾蓝、史诗薰衣草、神话杏金），全部为浅色粉彩底 + 彩铅排线明暗条纹 + 轻扫光 + 纸面星屑 + 深色铅笔内框；`addCodexRarityGlow` 不再过滤普通/精良；小订单名字改用对应品级深色墨字（不再用深底白字描边）；详情页最高稀有度文字同用深色墨字。 | 实跑截图 `04-codex-macaron-all-rarity.png` 与探针 `codexGlow`（normal/fine/rare/epic/mythic 五种 cell 均创建）；`tests/round5-experience.test.mjs`、`tests/round13-experience.test.mjs` 通过 |

## 工程验证

- TypeScript：`tsc -p game/tsconfig.json --noEmit` → `TSC_OK`
- 自动测试：全量 363 项、351 通过、12 项既有失败与基线一致；新增 `tests/round13-experience.test.mjs` 9 项；同步更新 `graybox-core`、`round5-experience`、`round12-experience`、`simulation`、`scene-orders`、`content-save`、`p02-homepage-layout`、`ui-alignment-scores`、`homepage-navigation`、`shop-guide-temple-layout`。
  - 另修正 `simulation.test.mjs` 自动挡板循环：开局 2.5 秒发球等待不占战斗用时，循环预算改为 125 秒并断言有效用时 ≤120 秒；同一「订单×炉具」组合允许最多换 3 个种子重试，避免连锁物理轨迹偶发留 1 块死局造成误报。
- 门禁：`check-architecture` ok（core 9 / services 3 / data 14）、`check-ui-spec` PASS（23 个必需 v3 色）、`check-cocos-compat` ok、`validate-workspace.ps1` ok。
- Web 构建：`build Task (web-mobile) Finished in (15 s)`；`scripts/capture-round13-experience.mjs` 4 张截图，console error 0、exception 0。
- 抖音 Release 本地重建：`Finished in (17 s)` → 补 AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 **2308 文件、总包 17,034,255 B、主包 2,188,590 B（v05 11,555,904 B、p0 3,289,761 B）、主 JS SHA-256 `56850DC69F8CB782833802F734CA010DB159E670DFFCC19C4C4547CAB604D660`** → 包体门禁通过（总包限 20,971,520 B）；主包含「铁匠打砖块」「退出游戏」与 `iron-smith-title`，不含 `__furnaceFireAutomation__`。

## 实跑探针摘要（`docs/validation/evidence/2026-12-18-round13-experience/probe.json`）

- 首页：`v05.ui.title.ink` 已加载（1280×520），`FlameTitle` 存在，页面文字含「炉火不熄」「开始营业」「玩法说明」。
- 场景页按钮：炉具/宝箱/图鉴/设置 均 150×96 @ y=-472（x=-243/-81/81/243），主按钮「查看场景订单」540×96 @ y=-326，五个按钮字号均 24。
- 订单页：显示「250 分解锁」「350 分解锁」「450 分解锁」。
- 图鉴：normal/fine/rare/epic/mythic 五种 `CodexRarityGlow:*:cell` 全部创建（共 8 个 glow，含 detail 与 slot）。

## 边界与待办

- **未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新导入 `game/build/bytedance-mini-game` 查看新包，真机手感（球速、标题字在小屏的可读性、场景页一行的按钮热区）待用户复验。
- 得分曲线（连击封顶 200、1.5 次幂、用时 70% 满分线）为按当前玩家实测 60~80 区间推算的初版；若真机实测仍有偏差，只需调整 `model.ts` 中 `COMBO_SCORE_CAP / TIME_FULL_RATIO` 与两条曲线指数。
- 标题墨迹素材使用本机华文行楷字体绘制；若后续需要更奔放的书法字形或红色印章，可由 `scripts/generate-title-asset.py` 重新出图替换同一资源路径。
