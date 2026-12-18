# 2026-12-19 实跑证据（场景大厅「敬请期待」预告卡 + P07 订单详情重排）

- 取证脚本：`scripts/capture-round28-scene-teaser-p07-rework.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP（9254）+ 本地静态服务（8799）
- 复现：重建 `web-mobile` 后启动 8799 静态服务与 9254 CDP 无头 Chrome，运行 `node --import ./tests/register-ts-loader.mjs scripts/capture-round28-scene-teaser-p07-rework.mjs`

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-hub-last-card.png` | 场景大厅停在最后一张场景卡「渡口」：右侧箭头已点亮可翻（原来此处即边界被置灰） |
| `02-hub-coming-soon-after-drag.png` | 从最后一张卡继续向左拖动后进入新预告卡：文楷小字「更多场景和玩法，」+ 宋体大字「敬请期待。」+ 回纹角饰/祥云/落日/飞鸟/远山云雾底纹 + 底部书法题字「炉火不熄」+ 朱砂印「炉」；主按钮提示「敬请期待」，左箭头可回、右箭头置灰 |
| `03-hub-coming-soon-after-arrow.png` | 在最后一张场景卡上真实点击右箭头，同样翻到预告卡 |
| `04-p07-tea-lift-fine.png` | P07 订单详情（渡口·茶吊，精良）：左侧器物落在淡色像素「月洞」底纹上；右侧竖列品级徽章（56）在上、刷新按钮（184×60）在下，留白均衡、互不压叠 |
| `05-p07-after-refresh.png` | 点击「刷新 · 10 炉钱」后：品级换新（精良→普通），布局不变，炉钱 500→490 |
| `06-p07-light-hook.png` | 另一订单（灯市街·灯钩，两行委托语）交叉验证：底纹、徽章、刷新按钮与委托语均不重叠 |
| `07-hub-locked-and-coming-soon.png` | 新手进度（仅灯市街解锁）：卡片序列为 `灯市街 → 锁定占位卡 → 敬请期待`，仍可拖到预告卡，主按钮「敬请期待」 |

## 关键探针摘要（`probe.json`）

- 预告卡文字与字体：
  - `更多场景和玩法，` — LXGW WenKai（文楷）32 号；
  - `敬请期待。` — Noto Serif SC Bold（宋体）64 号；
  - 主按钮 `敬请期待` — Noto Serif SC Bold 24 号；朱砂印 `炉` — Noto Serif SC Bold 30 号。
- 翻页与拖动：最后一张卡 `focus=4`、`arrowRight=true`；向左拖动后 `focus=5`、主按钮 `敬请期待`、`arrowLeft=true`、`arrowRight=false`；在预告卡上继续向左拖仍停在 `focus=5`；点预告卡与主按钮保持在 `SceneHub`；右箭头点击 `focus=5`，左箭头点击回 `focus=4`。
- P07 节点（世界坐标）：
  - 月洞底纹 `OrderIntroWareHalo`：(423, 1691)，224×224；
  - 器物 `asset:v05.ware.scene-order-tea-lift`：(423, 1691)，192×192，与底纹同心；
  - 品级徽章 `RarityBadge:fine`：(857, 1776)，86×80；
  - 刷新按钮 `刷新 · 10 炉钱`：(857, 1595)，184×60；
  - 重叠检测：`wareVsButton=false`、`badgeVsButton=false`、`requestVsHalo=false`（茶吊、刷新后、灯钩三组均通过）。
- 刷新：`RarityBadge:fine` → `RarityBadge:normal`（本次随机结果），炉钱 500 → 490；灯钩订单刷新按钮 `刷新 · 2 炉钱`。
- 新手锁定态：`cards=["SceneCard:lantern-street","SceneCard:locked","SceneCard:coming-soon"]`，`focus=2`，主按钮 `敬请期待`。
- 运行期报错：console error 0、exception 0。

## 日志

- `logs/web-build.log`：Web 调试构建日志（`build Task (web-mobile) Finished in (26 s)`）。
- `logs/bytedance-build.log`：抖音 Release 本地重建日志（`build Task (bytedance-mini-game) Finished in (34 s)`）。
- `logs/test-full.log` / `logs/test-summary.txt`：全量自动测试 403 项，391 通过，12 项改前既有基线失败。
- `logs/release-pipeline.json`：发布包校验与包体数字摘要。

## 素材来源与边界

- 书法题字来自用户 2026-12-19 提供的图片（原图右下角含「豆包AI生成」水印）；原始文件归档在 `assets-source/furnace-fire/assets/2026-12-19-scene-card-calligraphy/炉火不熄-书法字-用户原图.png`，已登记到 `assets-source/asset-register.md`（CALLOGRAPHY-20261219）。
- 处理脚本 `scripts/generate-scene-card-calligraphy-asset.py` 去除水印区域、裁切墨迹、预乘缩放并在四边做轻微 alpha 淡出，输出 `game/assets/v05/formal/title/fire-calligraphy-ink-592x260.png`（592×260 RGBA，274,305 B，水印区 alpha 最大 0，四角 alpha 0）。正式提交前需确认该用户素材的授权/无角标源文件。
