---
title: P02 场景大厅三项优化验证（纸点底纹 / 翻页箭头 / 单一图鉴入口）
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-15
source: 用户弧框标注首页截图（sha256 66122d1b…）；P02 首页任务卡 2026-12-14 用户新决定；Cocos Creator 3.8.8 Web / 抖音 Release 实测
tags: [ui, p02, homepage, validation, arrows, card, navigation]
---

# P02 场景大厅三项优化验证

> **2026-12-15 更正**：首页底部入口以 [P02 首页恢复三个入口验证](2026-12-15-p02-scene-hub-shortcuts-validation.md) 为准。本页保留 2026-12-14 的纸点底纹、翻页箭头与唯一图鉴成果；当时将场景宝箱、炉具铺、设置三个独立入口一并移除的决定已被用户更正，本页底部截图不再代表最终版。

- **状态**：代码、素材、Web 实跑、抖音 Release 构建与逐屏人工检查均已完成；**等待用户看新截图确认**。
- **任务来源**：用户 2026-12-14 用红框标注当前首页截图，提出三项改动；验收口径已写入 [P02 首页任务卡](../design/2026-12-12-p02-homepage-task-card.md) 的「2026-12-14 用户新决定：首页三项优化」。
- **结果入口**：[修改前 / 修改后对照板](evidence/2026-12-14-p02-scene-hub-polish/p02-before-after.png)（左：修改前；右：修改后）。

## 1. 用户要求与落实情况

| 用户要求 | 实际改法 | 新截图里看到的结果 |
|---|---|---|
| 中间大红框：场景卡片背景稍作填充，加淡色像素点，不那么平淡 | 卡片米纸底在彩绘主图四周、上下空带里撒入固定种子的淡色小方点（纸影、纸深、米白三种低对比色）；只画在内容之下，不改卡片尺寸与坐标，锁定卡不画 | [P02 首页](evidence/2026-12-14-p02-scene-hub-polish/p02-home-5-scenes.png)；[卡片细节](evidence/2026-12-14-p02-scene-hub-polish/p02-card-detail.png) 可见四周纸点，不压字、不抢主图 |
| 两个小箭头：换素材，做成两个好看的箭头，并且点击能翻动 | 新生成左、右两枚 128×128 透明底像素圆盘箭头（铜木外圈 + 暖金箭头）；箭盘显示 88×88 设计像素、点击热区仍为 96×96；点击由箭头节点本身触发 `focusScene`，首尾无路时箭头压暗，滑动翻页保留 | [点右箭头后的古寺](evidence/2026-12-14-p02-scene-hub-polish/p02-after-right-tap.png)、[点左箭头回到古寺](evidence/2026-12-14-p02-scene-hub-polish/p02-after-left-tap.png)；左端首张时左箭头半透明禁用，右箭头正常 |
| 最下面红框：按钮太多且重复，删掉多余的，只保留一个“图鉴” | 首页底部只留一个「图鉴」宽按钮（280×48 逻辑像素，棕色紧凑控件 + 图鉴图标）；移除重玩纪录、纪录、场景宝箱、炉具铺、设置五个快捷入口 | [修改后首页](evidence/2026-12-14-p02-scene-hub-polish/p02-home-5-scenes.png) 底部只剩「图鉴」；[底部细节](evidence/2026-12-14-p02-scene-hub-polish/p02-bottom-detail.png) |

### 1.1 被移除入口的去向（功能没有丢）

- **器物图鉴**：首页「图鉴」直接进入。原「重玩纪录」「纪录」与「图鉴」都触发 `SHOW_CODEX`，属于同页重复入口（即任务卡 A-3「三入口同页」）。
- **炉具铺 / 宝箱装备**：点击任一张已解锁场景卡或主按钮进入场景订单页；该页底部仍有「炉具铺」与「宝箱装备」两个按钮。实跑证据：[场景订单页](evidence/2026-12-14-p02-scene-hub-polish/p05-remaining-entries.png)。
- **设置**：进入炉具铺后，页面底部仍有「声音与震动」设置入口；实跑证据：[铺子](evidence/2026-12-14-p02-scene-hub-polish/p03-settings-entry-kept.png)。
- **场景宝箱**：与「宝箱装备」为同一页（`OPEN_SCENE_INVENTORY`），仍从场景订单页进入。

## 2. 代码与素材改动

| 文件 | 改动 |
|---|---|
| `game/assets/scripts/presentation/GrayboxView.ts` | P02 布局：左右箭头改为 44×44 逻辑像素（原 24×30）；删除旧次按钮与底栏四格常量，改为一个 `codex` 入口；箭头改用新像素素材节点、按下缩放/高光、首尾禁用态；新增 `drawP02SceneCardPaperDots` 米纸底点；修复全局触摸坐标换算与箭头/卡片点击分工 |
| `game/assets/scripts/data/asset-manifest.ts` | 登记两枚新箭头资源：`v05.ui.icon.arrowLeft` → `v0.5/formal/icons-b04/icon-arrow-left-128`，`v05.ui.icon.arrowRight` → `icon-arrow-right-128` |
| `game/assets/v05/formal/icons-b04/icon-arrow-{left,right}-128.png` 及 `.meta` | 两枚新 128×128 RGBA 透明底箭头运行素材；最近邻采样，成对 `.meta` 已生成 |
| `assets-source/furnace-fire/ui/p02-arrows-20261214/` | 箭头母版、4 倍接触表、哈希清单、说明；仅使用炉城 v3 已登记色 |
| `scripts/generate-p02-arrow-sprites.py` | 可复现的箭头素材生成脚本（32 逻辑格 × 4 倍最近邻到 128×128，透明圆盘 + 粗体像素箭头） |
| `scripts/capture-p02-homepage-polish.mjs` | P02 实跑取证脚本：用真实触摸事件点击左右箭头、卡片、图鉴、场景订单页入口与铺子设置入口，输出截图与 JSON 证据 |
| `tests/p02-homepage-layout.test.mjs` | 旧「六入口 / 小箭头」断言更新为 20 项新断言（素材、点击链路、坐标、布局、纸点与单一入口） |

### 2.1 翻页点击的根因与修法

- 旧实现里，箭头按钮的 `onClick` 是空函数，真正翻页写在全局 `input` 的 `TOUCH_END` 里；但 `toWorldX/toWorldY` 取的是物理像素的 `event.getLocation()`，而 `view.getVisibleSize()` 用的是另一套坐标，且 Y 轴方向取反。结果：在高分屏（DPR 2）下，箭头扩展热区与卡片点击区都算不到，点击箭头 / 卡片没有反应。
- 现改为：`touchUiLocation()` 优先取与 `getVisibleSize()` 同坐标系的 `event.getUILocation()`，`y = (location.y - visible.height / 2) / scale`（Y 向上为正）。
- 箭头点击改由箭头节点自己的 `TOUCH_END` 调 `this.focusScene(direction)`；全局 `TOUCH_END` 遇到箭头区域时只负责避让、不再重复翻页，避免一次点击跳两张。卡片点击仍由全局命中触发。
- 首尾边界：`updateSceneCarousel` 按 `sceneFocusIndex` 更新左右箭头 `enabled`；不可翻时素材透明度 112，按下无缩放、无翻页效果；可翻时按下缩放 0.92、透明度 228。

## 3. 自动检查与实跑结果

### 3.1 测试与静态检查

| 检查 | 结果 | 证据 |
|---|---|---|
| P02 专项测试 | **20 / 20 通过**（原 18 项，更新并新增 2 项） | [p02-tests.log](evidence/2026-12-14-p02-scene-hub-polish/logs/p02-tests.log) |
| 全量测试 | **121 / 142 通过，21 项失败与改前基线完全一致**（均为既有 TS 扩展名解析 / 已清理素材缺失，非本轮引入）；改前 119/140，新增 2 项通过 | 本轮 [full-tests.log](evidence/2026-12-14-p02-scene-hub-polish/logs/full-tests.log)、基线 [baseline-full-tests.log](evidence/2026-12-14-p02-scene-hub-polish/logs/baseline-full-tests.log) |
| TypeScript（Cocos 同版本编译器 `--noEmit`） | 通过，`TSC_EXIT=0` | [typecheck.log](evidence/2026-12-14-p02-scene-hub-polish/logs/typecheck.log) |
| UI 规格扫描 | 通过：23 个必需 v3 色、6 个文件、无表外颜色 | [ui-spec.log](evidence/2026-12-14-p02-scene-hub-polish/logs/ui-spec.log) |
| 架构 / Cocos 迭代兼容 | 均通过 | [architecture.log](evidence/2026-12-14-p02-scene-hub-polish/logs/architecture.log)、[cocos-compat.log](evidence/2026-12-14-p02-scene-hub-polish/logs/cocos-compat.log) |
| 工作区 validator | 通过（42 个必需目录、116 个必需文件、允许的根目录 14 个） | [workspace.log](evidence/2026-12-14-p02-scene-hub-polish/logs/workspace.log) |

### 3.2 Web 实跑与逐项验收

- 方式：Cocos Creator 3.8.8 重新构建 `web-mobile`（debug），在 Chrome 158 无头实跑，视口 390×844、DPR 2；存档打开 5 个场景，真实 `Input.dispatchTouchEvent` 触摸事件；console error 0、exception 0。
- 脚本：`scripts/capture-p02-homepage-polish.mjs`；[运行证据 JSON](evidence/2026-12-14-p02-scene-hub-polish/runtime-evidence.json)；[运行日志](evidence/2026-12-14-p02-scene-hub-polish/logs/runtime-capture.log)。
- **14 / 14 断言全部通过**：

| 验收点 | 结果 |
|---|---|
| P02 显示 5 个已解锁场景，初始焦点在灯市街 | 通过 |
| 首张时左箭头禁用、右箭头可用；两箭头都加载新素材（`hasFrame=true`，节点为 `asset:v05.ui.icon.arrowLeft/Right`） | 通过 |
| 首页只剩「查看场景订单」主按钮和「图鉴」一个次级入口；旧五入口标签均不在按钮集合里 | 通过 |
| 首张时点左箭头保持不动 | 通过 |
| 点右箭头翻到第 2 张「古寺」；再点右箭头到第 3 张；点左箭头回到第 2 张 | 通过 |
| 点击卡片进入当前场景订单页；P05 仍保留「炉具铺」「宝箱装备」 | 通过 |
| 从 P05 点「炉具铺」仍能进入铺子，铺子仍有「声音与震动」设置入口 | 通过 |
| 回到首页点唯一的「图鉴」按钮进入器物图鉴（`Codex`） | 通过 |

截图：

- [修改前首页（六入口 / 小箭头）](evidence/2026-12-14-p02-scene-hub-polish/before-p02-scene-hub.png)
- [修改后首页（五场景全开）](evidence/2026-12-14-p02-scene-hub-polish/p02-home-5-scenes.png)
- [点右箭头后：古寺](evidence/2026-12-14-p02-scene-hub-polish/p02-after-right-tap.png) · [点左箭头后：古寺](evidence/2026-12-14-p02-scene-hub-polish/p02-after-left-tap.png)
- [入口去向：场景订单页](evidence/2026-12-14-p02-scene-hub-polish/p05-remaining-entries.png) · [铺子内的设置入口](evidence/2026-12-14-p02-scene-hub-polish/p03-settings-entry-kept.png) · [单入口打开的图鉴](evidence/2026-12-14-p02-scene-hub-polish/p17-codex-from-single-entry.png)
- [卡片与箭头细节](evidence/2026-12-14-p02-scene-hub-polish/p02-card-detail.png) · [底部唯一入口细节](evidence/2026-12-14-p02-scene-hub-polish/p02-bottom-detail.png)

### 3.3 构建与包体

| 检查 | 结果 | 证据 |
|---|---|---|
| Web Mobile Debug 重建 | `build Task (web-mobile) Finished`（17 秒） | [web-build.stdout.log](evidence/2026-12-14-p02-scene-hub-polish/logs/web-build.stdout.log) |
| 抖音 Release 重建 | `build Task (bytedance-mini-game) Finished`（48 秒） | [bytedance-build.stdout.log](evidence/2026-12-14-p02-scene-hub-polish/logs/bytedance-build.stdout.log) |
| 发布后处理 | 写入真实 AppID、配置 v05/p0 分包、裁剪自动化 API 均通过 | [release-prepare.log](evidence/2026-12-14-p02-scene-hub-polish/logs/release-prepare.log)、[release-configure.log](evidence/2026-12-14-p02-scene-hub-polish/logs/release-configure.log)、[release-strip.log](evidence/2026-12-14-p02-scene-hub-polish/logs/release-strip.log) |
| 发布校验 | 通过：AppID `tt92ade4100cde33e202`，2230 个文件，主 JS 语法通过、无自动化 API 标记 | [release-validate.log](evidence/2026-12-14-p02-scene-hub-polish/logs/release-validate.log) |
| 包体 | 主包 **2,107,896 B**（限 4,194,304）；总包 **20,458,065 B**（限 20,971,520，余量约 513 KB / 2.45%） | [package-size.log](evidence/2026-12-14-p02-scene-hub-polish/logs/package-size.log) |

## 4. 边界与未解决问题

- 本轮为 Cocos Web 实跑（Chrome 158 无头，390×844、DPR 2），**没有生成新的抖音真机预览二维码**，真机触摸、清晰度、异形屏与性能仍需复验。
- 抖音 Release 只验证了构建产物、AppID、语法、自动化裁剪与包体，不等同于真机体验验收。
- 旧首页「六入口」「四格底栏」「小箭头手绘」的断言已按本轮用户新决定更新；旧基准布局表仅作历史记录。
- 首次全量测试的 21 项失败为改前既有类型导入/已清理素材问题（与基线逐项一致），不在本轮范围。
- 首页移除的只是快捷入口，功能仍可从场景订单页 / 铺子进入；本轮未改动场景订单页、铺子、图鉴等页面的布局与玩法逻辑。

## 5. 收尾索引

- [P02 首页任务卡（含 2026-12-14 用户新决定）](../design/2026-12-12-p02-homepage-task-card.md)
- [证据目录说明](evidence/2026-12-14-p02-scene-hub-polish/README.md)
- [决策记录](../project/decision-log.md) · [项目状态](../project/STATUS.md)
