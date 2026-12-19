# 2026-12-19 用户核对素材：游戏内截图与定位

用户核对 HTML 判断清单时指出 5 张素材“在游戏里好像没见过”，逐一现场取证如下：

## 一、4 件炉具图标：都在“铺子 → 炉具置办”列表里

来源：`game/assets/v05/formal/b07-wares-tools/tool-*-128.png`，由 `GrayboxView.showShop` 在每行炉具左侧显示（52×52）。

| 素材 id | 名称 | 在铺子列表的位置 | 截图 |
| --- | --- | --- | --- |
| `v05.tool.tongjing` | 铜镜（300 炉钱） | 第 2 行，默认打开铺子即可看到 | `01-shop-top.jpg`、`04-annotated-shop-top.jpg` |
| `v05.tool.tanjiang` | 炭夹（560 炉钱） | 第 4 行，默认打开铺子即可看到 | `01-shop-top.jpg`、`04-annotated-shop-top.jpg` |
| `v05.tool.changmingdeng` | 长明灯（1020 炉钱） | 第 7 件；列表在遮罩视口内，需向上拖动/下滑到底部才露出 | `02-shop-bottom.jpg`、`05-annotated-shop-bottom.jpg` |
| `v05.tool.pohezhu` | 破核锥（1280 炉钱） | 第 8 件；列表滚动到底部后显示 | `02-shop-bottom.jpg`、`05-annotated-shop-bottom.jpg` |

- 说明：铺子列表共 8 件炉具，滚动视口一次只显示约 6 行（`SHOP_TOOL_SCROLL` 最大偏移 240 世界像素）；所以如果没往下滚，只会看到前 6 件（错金錾、铜镜、风箱、炭夹、分光锤、聚火罩），看不到长明灯与破核锥。这也是 12-19 trace 中 P03-shop 的可见节点包含 8 个工具图标、但截图只显示前 6 行的原因。
- 四张图标的实心裁剪对照见 `06-tools-crops.jpg`。

## 二、`v05.fx.paddle-perfect`：游戏里确实不会出现（代码缺陷）

来源：`game/assets/v05/formal/b18/fx-paddle-perfect-128.png`（128×128 金色光环）。

- 设计用途：挡板命中瞬间（`paddleFlash > 0` 的 0.16 秒）在挡板位置显示 92×92 的金色光环；`GrayboxView.drawPaddleStatus`（约 4883–4885 行）也确实在命中时把这张贴图设置给 `paddlePerfectSprite`。
- **为什么不显示**：`paddlePerfectSprite` 在创建时（约 1212 行）被设为 `node.active = false`，命中分支只调用 `applySpriteState(...)` 设置贴图/位置/颜色，**从未把 `node.active` 改回 true**，而 `else` 分支还不断把它设为 false。因此这个节点永远不渲染，游戏里从来不会出现金色光环。
- 现场取证：`capture-hit.mjs` 在自动战斗中逐步模拟 0.02 秒，在 `paddleFlash = 0.1267` 的命中瞬间截图 `03-battle-paddle-hit-flash.jpg`：画面只剩挡板命中帧与“正中炉心”飘字，没有金色光环；探针记录 `active: false`、坐标 `(-198, -520)`（见 `capture.json` 的 `paddleHitProbe`）。
- 对素材清单的影响：12-19 trace 的 `frames` 记录了 `Sprite.spriteFrame` setter，但该节点是隐藏的（`visible` 中从未出现），所以此前 HTML 将它误标为“实跑在用”；现已改为第三类“保留（待修复缺陷）”，在用数由 154 修正为 153，未见数由 218 修正为 219。
- 修复建议（待用户确认）：在 `drawPaddleStatus` 的命中分支里把 `this.paddlePerfectSprite.node.active = true` 补上（或让 `applySpriteState` 负责激活），再重建实跑确认；素材本身无需删除。

## 文件

- `01-shop-top.jpg`：铺子页顶部（投 9999 炉钱，全部显示“可置办”）
- `02-shop-bottom.jpg`：同一页面列表滚到底部（最多 240 偏移）
- `03-battle-paddle-hit-flash.jpg`：挡板命中瞬间（`paddleFlash > 0`、完美命中飘字出现，但无光环）
- `04-annotated-shop-top.jpg`、`05-annotated-shop-bottom.jpg`：红框标注铜镜/炭夹/长明灯/破核锥
- `06-tools-crops.jpg`：四个炉具图标裁剪对照
- `capture.json`：铺子偏移与命中瞬间探针数据
- 取证环境：`game/build/web-mobile`（12-19 重建的调试包，与 12-19 trace 同一构建），本地静态服务 8766 + 无头 Chrome CDP 9333，390×844@2x，0 报错。
