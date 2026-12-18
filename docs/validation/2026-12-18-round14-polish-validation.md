---
title: 2026-12-18 第十四轮调整验证：V3 首页标题、场景页按钮下移、图鉴品级递进光效、入口改名与宝箱分档概率
status: active
owner: AI
created: 2026-12-18
updated: 2026-12-18
source: 用户 5 项反馈（3 张截图）+ 自动测试 + Web 实跑 + 抖音 Release 本地重建
tags: [validation, title, scene-hub, codex, chest, padding]
---

# 2026-12-18 第十四轮调整验证记录

## 结论

用户 5 项修改已全部完成并验证：TypeScript `TSC_OK`；架构、UI 规格、Cocos 兼容、工作区校验通过；全量测试 365 项中 353 项通过，12 项为改前既有基线失败（B01–B06、B11–B16、B17–B18、palette-freeze）；Web 调试包实跑 5 张截图，**console error 0、exception 0**；抖音 Release 本地重建并通过分包/裁剪/发布包/包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。** 第 6 项宝箱保底机制仅作讨论，未改代码。

## 逐项对照

| 用户反馈 | 实现 | 证据 |
| --- | --- | --- |
| 1. 首页按图 1（V3 中轴拱卫）版本；后续页面左上角仍写「炉火不熄」 | 按 V3 规则重新生成墨迹标题 `iron-smith-title-1280x520.png`：中间「打」最大且正立，左右两侧同角度向中心倾斜、沿拱形排布成炉口，底部中央加暖色火光与向上火星衔接下方小字；首页仍用 `FlameTitle`「炉火不熄」火花小字；场景页左上牌匾恢复 40 号字「炉火不熄」，旧文字标题也同步恢复「炉火不熄 · …」。 | 实跑截图 `01-home-v3-title.png`、`02-scene-hub-buttons-lower.png`；探针 `hubTitle=炉火不熄`；`tests/round13-experience.test.mjs` 更新通过 |
| 2. 框出的按钮都适当往下挪 | `P02_HOMEPAGE_LAYOUT`：主按钮 y 459→**472**（屏幕中心 y -326→**-352**）；底部四按钮 y 532→**546**（屏幕中心 y -472→**-500**），卡片与按钮间距、底部留白重新分配，不重叠。 | 探针：主按钮 y=-352、四按钮 y=-500；截图 `02-scene-hub-buttons-lower.png`；`tests/p02-homepage-layout.test.mjs`、`shop-guide-temple-layout.test.mjs` 更新通过 |
| 3. 图鉴神话金色更强，普通到神话逐级更炫酷；普通只给背景色不要流光 | 新增 `CODEX_RARITY_FX` 分档特效：普通 0 扫光/0 星屑/无光环/无海浪，只保留淡彩底与静态彩铅排线；精良 1 扫光/2 星屑/微弱光环；稀有 1 较亮扫光/4 星屑；史诗 2 扫光/7 星屑/内发光圈；神话 3 扫光/12 星屑/双层金色光环/金色内环/四角星，并把神话色板改为更浓的金色（`deep/mid/bright` 202,146,58 / 236,182,76 / 252,216,120）。徽章与详情框海浪层数、浓度按档位递增（普通为 0）。 | 实跑截图 `04-codex-tiered-mythic-gold.png`；`tests/round5-experience.test.mjs`、`tests/round13-experience.test.mjs` 新增分档断言通过 |
| 4. 炉具铺、宝箱装备统一改为炉具、宝箱并适配按钮 | 场景订单页底部按钮改为「炉具」「宝箱」（300×80，图文整体居中：图标中心 -30、文字列中心 30，24 号字）；图鉴外观来源文案同步改为「宝箱 · …」。 | 探针 `sceneOrdersButtons`：两按钮 w300/h80、labelOffsetX 30、宽 52；截图 `03-scene-orders-renamed-buttons.png`；`tests/round13-experience.test.mjs` 新增断言通过 |
| 5. 青铜→黄金宝箱出好皮肤概率越来越大 | 新增分档权重 `CHEST_QUALITY_WEIGHTS_BY_TIER`：青铜 普通55/精良27/稀有13/史诗4/神话1；白银 36/32/21/8/3；黄金 16/28/30/18/8（每档合计 100）。`rollChestRarity` 按宝箱阈值取档位权重；5 箱保底史诗、15 箱保底神话继续保留；宝箱页说明改为「神话概率：青铜1% · 白银3% · 黄金8%」。 | `tests/scene-orders.test.mjs` 新增分档概率递增测试通过；探针 `inventoryTexts` 与截图 `05-inventory-chest-odds.png` |

## 工程验证

- TypeScript：`tsc -p game/tsconfig.json --noEmit` → `TSC_OK`
- 自动测试：全量 365 项、353 通过、12 项既有失败与基线一致；更新 `round5-experience`、`round13-experience`、`scene-orders`、`p02-homepage-layout`、`shop-guide-temple-layout`、`homepage-navigation`、`p06-scene-inventory-layout`。
- 门禁：`check-architecture` ok、`check-ui-spec` PASS、`check-cocos-compat` ok、`validate-workspace.ps1` ok。
- Web 构建：`build Task (web-mobile) Finished in (1 min 15 s)`；`scripts/capture-round14-polish.mjs` 5 张截图，console error 0、exception 0。
- 抖音 Release 本地重建：`Finished in (22 s)` → AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 **2308 文件、总包 17,063,764 B、主包 2,190,532 B（v05 11,583,471 B、p0 3,289,761 B）、主 JS SHA-256 `8E78D53F16A93C95FB694560743F9A7909AE8129B0D9B15BE0E3C131F47E8734`** → 包体门禁通过。

## 实跑探针摘要（`docs/validation/evidence/2026-12-18-round14-polish/probe.json`）

- 首页：`inkLoaded=true`、`flameTitle=true`。
- 场景页：牌匾 `hubTitle=炉火不熄`；`查看场景订单` 540×96 @ y=-352；`炉具/宝箱/图鉴/设置` 150×96 @ y=-500（x=-243/-81/81/243），字号均 24。
- 订单页：`炉具` / `宝箱` 两按钮 300×80 @ (±168, -540)，图标+文字居中；宝箱阈值仍为 `250 / 350 / 450 分解锁`。
- 图鉴：normal/fine/rare/epic/mythic 五种 `CodexRarityGlow:*:cell` 全部创建。
- 宝箱页：说明文字显示「神话概率：青铜1% · 白银3% · 黄金8% / 5 箱保底史诗或更好 · 15 箱保底神话 · 重复转化碎片」。

## 边界与待办

- **未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新导入 `game/build/bytedance-mini-game` 查看新包。
- 第 6 项「所有宝箱开完仍没得到想要的皮肤」属于机制设计讨论，本轮未改；可选方案与建议见对话记录，待用户拍板后再实现。
- 图鉴分档特效在真机小屏的亮度/性能表现待用户复验；若神话金色或光效仍不够或过强，只需调整 `CODEX_RARITY_FX.mythic` 与色板。
