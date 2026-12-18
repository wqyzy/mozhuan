---
title: 2026-12-19 场景大厅「敬请期待」预告卡与 P07 订单详情重排验证记录（第二十八轮）
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 两项反馈（①最后一张场景卡后加古风「更多场景和玩法，敬请期待。」预告卡并允许继续后拖；②P07 订单详情卡片上器物、品级、刷新按钮布局重排）及后续补充（将用户提供的「炉火不熄」书法字放到预告卡合适位置）
tags: [validation, scene-hub, coming-soon, calligraphy, p07, layout]
---

# 2026-12-19 第二十八轮验证记录（场景预告卡 + 书法题字 + P07 订单详情重排）

## 结论

1. **最后一张场景卡之后新增「敬请期待」预告卡**：场景大厅轮播在全部场景卡（含未解锁时的锁定占位卡）之后再挂一张新卡；可继续向左拖动或点右箭头翻到它，翻到后右箭头置灰、左箭头可返回；主按钮文案变为「敬请期待」且点击不进入任何场景；新增 `sys.scene.comingSoonLead / comingSoonMain / comingSoonButton` 文案。顺手修复拖动距离在 12~60 之间时卡片停在半路不回弹的问题（统一回弹到当前卡）。
2. **预告卡古风设计**：上句「更多场景和玩法，」用文楷（LXGW WenKai）32 号，下句「敬请期待。」用宋体（Noto Serif SC Bold）64 号；无场景图，以代码绘制淡色古风底纹——双线内框 + 四角回纹、上方祥云/落日/飞鸟、如意菱纹分隔、下方两层阶梯远山 + 云雾带 + 朱砂小印「炉」、固定种子纸面尘点；全部只用已登记 v3 色值，不新增素材文件（书法题字除外）。
3. **接入用户提供的「炉火不熄」书法字**：作为山水题字放在卡片下方远山上（显示 292×128，节点位置 (-16, -216)），与右下朱砂印组成落款；原始用户图片归档到 `assets-source`，新增 `scripts/generate-scene-card-calligraphy-asset.py` 去除原图右下角「豆包AI生成」水印并裁切/预乘缩放/四边 alpha 淡出，输出 `game/assets/v05/formal/title/fire-calligraphy-ink-592x260.png`（592×260 RGBA，274,305 B），登记到 `asset-manifest.ts`（`v05.ui.title.calligraphy`）、v05 manifest、`.meta` 与资产台账（CALLOGRAPHY-20261219）。
4. **P07 订单详情重排**：原来器物居中、品级徽章与刷新按钮挤在右侧并互相压叠；改为**左器物 + 右竖列**：器物 192×192 落在淡色像素「月洞」底纹（224×224，`paperDeep` 外圈 + `paperShade` 内盘）上；右侧竖列上方为放大后的品级徽章（56，含品名），下方为刷新按钮（184×60，字号 20，内容随场景费用为 2/4/6/8/10 炉钱）；新坐标 `wareX=-122`、`wareY=commission.y-44`、`sideX=122`，三者在茶吊/刷新后/灯钩三组实跑中均无重叠且都在委托框内。

TypeScript、架构、UI 规格、Cocos 兼容、工作区校验通过；专项与全量自动测试 403 项 391 通过（12 项为改前既有基线失败：B01–B06、B11–B16、B17–B18、palette-freeze）；Web 调试包实跑 7 张截图、0 报错；抖音 Release 本地重建并通过 AppID/分包/裁自动化/发布包/包体门禁。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git。**

## 改动

- `game/assets/scripts/data/text.ts`：新增 `sys.scene.comingSoonLead`（更多场景和玩法，）、`sys.scene.comingSoonMain`（敬请期待。）、`sys.scene.comingSoonButton`（敬请期待）。
- `game/assets/scripts/data/asset-manifest.ts`：新增 `V05_PATHS["v05.ui.title.calligraphy"] = "v0.5/formal/title/fire-calligraphy-ink-592x260"`。
- `game/assets/scripts/presentation/GrayboxView.ts`：
  - `showSceneHub`：卡片创建后追加 `this.makeSceneComingSoonCard(cards.length, carousel)`；
  - 新增 `makeSceneComingSoonCard`（卡片节点、古风双行文字、书法题字精灵与朱砂印字）与 `drawP02ComingSoonCardTexture`（固定种子尘点、内框双线与四角回纹、像素阶梯圆落日、五层像素祥云、飞鸟、如意菱纹分隔、两层阶梯远山与云雾带、朱砂印底）；
  - `focusScene`：上限从 `sceneCardViews.length - 1` 放宽到 `sceneCardViews.length`（预告卡索引）；
  - `updateSceneCarousel`：聚焦预告卡时主按钮显示「敬请期待」；右箭头条件改为 `sceneFocusIndex < sceneCardViews.length`；
  - `onTouchEnd`：12~60 的半程拖动回弹到当前卡；
  - `showOrderIntro`：器物/徽章/刷新按钮重排为新坐标与新尺寸；
  - 新增 `makeOrderIntroWareHalo`：像素阶梯圆「月洞」底纹。
- 素材与脚本：
  - 原始素材：`assets-source/furnace-fire/assets/2026-12-19-scene-card-calligraphy/炉火不熄-书法字-用户原图.png`（用户上传原样归档）；
  - 生成脚本：`scripts/generate-scene-card-calligraphy-asset.py`；
  - 引擎素材：`game/assets/v05/formal/title/fire-calligraphy-ink-592x260.png` + `.png.meta`，并写入 `game/assets/v05/asset-manifest.json`；
  - 台账：`assets-source/asset-register.md` 新增 CALLOGRAPHY-20261219。
- 测试：
  - `tests/p02-homepage-layout.test.mjs`：箭头边界断言更新为可在最后一张场景卡继续向右翻；新增预告卡挂载/翻页/文案、古风字体与底纹确定性、书法题字精灵与素材清单 3 项用例；
  - `tests/p07-order-intro-layout.test.mjs`：更新 P07 重排断言，新增重排后器物/品名徽章/刷新按钮/委托语互不重叠且都在委托框内的布局用例；
  - 新增实跑取证脚本：`scripts/capture-round28-scene-teaser-p07-rework.mjs`。

## 验证

| 检查 | 结果 |
| --- | --- |
| TypeScript 严格检查 `tsc -p game/tsconfig.json --noEmit` | `TSC_OK` |
| 架构 / UI 规格 / Cocos 兼容 / 工作区 | ok / PASS（23 色，6 文件无表外色）/ ok / ok（42 目录、116 必需文件、14 允许根目录） |
| 全量自动测试 | 403 项 391 通过；12 项既有基线失败（B01–B06、B11–B16、B17–B18、palette-freeze），与改前一致 |
| Web 调试构建 + 实跑 | `build Task (web-mobile) Finished in (26 s)`；`scripts/capture-round28-scene-teaser-p07-rework.mjs` 7 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | 首次构建在 build-script 阶段报 `Call retries were exceeded`（exit 34），重跑 `build Task (bytedance-mini-game) Finished in (34 s)`；AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 **2499 文件、总包 20,182,487 B、主包 2,232,993 B（v05 14,659,733 B、p0 3,289,761 B）、主 JS SHA-256 `18EFBB377FCEE12B7D045C68D443870B1325FB462064310E6F61A5AFEA1381A4`** → 包体门禁通过（总包距 20,971,520 B 上限余 789,033 B）；v05 配置已包含 `fire-calligraphy` |

### 实跑探针摘要（`docs/validation/evidence/2026-12-19-scene-teaser-p07-rework/probe.json`）

- 场景大厅：
  - `01-hub-last-card.png`：最后一张卡「渡口」`focus=4`、`arrowRight=true`、主按钮「查看场景订单」。
  - 向左拖 → `focus=5`、主按钮「敬请期待」、`arrowLeft=true`、`arrowRight=false`；卡片文字 `更多场景和玩法，`（LXGW WenKai 32）、`敬请期待。`（NotoSerifSC Bold 64），印章 `炉`（NotoSerifSC Bold 30）。
  - 预告卡上继续向左拖仍停在 `focus=5`；点卡片与主按钮保持 `SceneHub`、`focus=5`（不进入场景）。
  - 右箭头真实点击 → `focus=5`；左箭头真实点击 → `focus=4`。
  - 新手仅解锁灯市街：卡片序列 `lantern-street → locked → coming-soon`，两次左拖后 `focus=2`、主按钮「敬请期待」。
- P07 订单详情：
  - 茶吊（精良）：月洞底纹 `OrderIntroWareHalo` (423,1691) 224×224；器物 (423,1691) 192×192 同心；品级徽章 `RarityBadge:fine` (857,1776) 86×80；刷新按钮 `刷新 · 10 炉钱` (857,1595) 184×60。
  - 点击刷新：`RarityBadge:fine → RarityBadge:normal`（本次随机结果，见 `05-p07-after-refresh.png`），布局不变，炉钱 500 → 490。
  - 灯钩（灯市街，两行委托语）：同套坐标，刷新按钮 `刷新 · 2 炉钱`。
  - 重叠检测（茶吊 / 刷新后 / 灯钩）：`wareVsButton=false`、`badgeVsButton=false`、`requestVsHalo=false`。
- 运行期报错：console error 0、exception 0。
- 人工视觉检查：预告卡两行文字清晰、古风字体层级分明、书法题字无黑边/无裁切且与山峦印章协调、箭头与底部四按钮无遮挡；P07 新排版留白均衡、徽章与刷新按钮间距充足、器物与委托语不压框线。

## 未解决与边界

- 书法题字原图右下角带「豆包AI生成」水印，已在提取时去除且未进入游戏包；正式提交比赛/提审前需确认该用户素材的授权或改用无水印原图。
- 预告卡使用宋体/文楷作为游戏内可用的古风字体，书法大字由用户提供的图片素材承担；主按钮保持橙色主按钮样式，点击不触发操作（文案为「敬请期待」）。
- P07 重排只调整器物、品级徽章与刷新按钮的位置与尺寸；器物规格仍为 192、信息框内容与主按钮未改；无场景订单（无 `sceneId`）时不显示刷新按钮，徽章单独居中于右列。
- 未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新导入本地 `game/build/bytedance-mini-game` 查看新包，真机触摸仍待用户复验。

## 证据入口

- 实跑证据说明：[evidence/2026-12-19-scene-teaser-p07-rework/README.md](evidence/2026-12-19-scene-teaser-p07-rework/README.md)
- 实测探针：[probe.json](evidence/2026-12-19-scene-teaser-p07-rework/probe.json)
- 构建/测试日志：`evidence/2026-12-19-scene-teaser-p07-rework/logs/`
