# 2026-12-19 全挡板外观逐一实跑检查证据

背景：用户反馈“太极挡板还是有小三角，整体检查一遍各个挡板皮肤”。本目录保存对全部 20 种挡板外观逐一实跑（每种外观单独进战斗、模拟 2.4 秒、截整屏并裁剪放大挡板区域）的截图、对比拼图与探针。

## 文件

| 文件 | 内容 |
|---|---|
| `01-default.png` … `20-paddle-azure-dragon.png` | 20 种挡板外观的整屏战斗截图；编号即 `PADDLE_LOOK_OPTIONS` 顺序 |
| `01-default-zoom.png` … `20-paddle-azure-dragon-zoom.png` | 每张截图挡板区域的 1.5 倍放大（取自 780×1688 像素截图的 x 150–630、y 1320–1490） |
| `contact-sheet-1.png` | 01–10 号外观挡板区域拼图（默认、余火纹、流金、不熄炉心、旧木、余火纹挡板、听火、玄铁、五彩流光、回响） |
| `contact-sheet-2.png` | 11–20 号外观挡板区域拼图（粗木简石、青铜兽纹、瑞云朱漆、玄铁天雷、太极乾坤、竹韵凡尘、红铜炉火、沧海流云、麒麟瑞炎、苍龙乾坤） |
| `probe.json` | 探针：每个外观的实际 `paddleLook`、局面、报错统计与 20 条判定 |
| `capture.log` | `scripts/capture-round31-paddle-skin-audit.mjs` 实跑标准输出 |

## 检查结果

- 20/20 外观 `paddleLook` 与预期一致、局面 `Playing`、pass=true；console error 0、exception 0。
- 人工逐格复核两张拼图与源码、素材：
  - **全部 20 种挡板外观上沿与周围均已无小三角形**；太极乾坤（15 号）只剩上沿 1–2 个方块星屑、下方 3–4 个方块星屑；苍龙乾坤（20 号）同样只有方块星屑。
  - 保留的专属效果均非小三角：不熄炉心（04 号）为专用连续火焰冠 + 方块火星；五彩流光（09 号）为顶部彩色细光带；回响（10 号）为粉紫光晕与两侧圆弧声波；护盾充能图标为菱形（本次未到护盾状态）。
  - 代码核查：`drawPaddleEmbers` 只剩 `g.rect` 方块火星、两端方块星火与移动方块拖尾，无任何三角形 `moveTo/lineTo`；`drawPaddleStatus` 护盾为菱形；`drawPrismPaddleSheen` / `drawEchoPaddleGlow` 为光带与弧线；`drawMythicLavaPaddle`（仅 `undying-heart`）为 4 层连续火舌 `drawPaddleFlameTongue`（曲线火焰）。
  - 素材核查：`game/assets/v05/core/A12/sprite-sheet.png` 十帧（含第 5 帧太极乾坤）经切帧总览查看，素材本身不含小三角形；战斗截图使用同一套帧。
- 结论：**当前最新代码的挡板表现没有小三角形**。用户看到“太极挡板还是有小三角”的原因是抖音测试通道仍停留在此前上传的版本 0.1.2（2026-12-19 12:45 构建，早于同日 13:0x 的删除火舌修改）；上一轮仅本地构建正式包并推送 GitHub，尚未上传抖音。本次已重新构建并上传测试通道 0.1.3，见 [上传证据](../2026-12-19-paddle-audit-upload/README.md)。

实跑环境：本地静态服务 `127.0.0.1:8790` + 无头 Chrome CDP `9336`，390×844@2x，Web 调试包（2026-12-19 13:46 构建，10 秒），关卡 `scene-lantern-street-1-light-hook`。
