---
title: 2026-12-17 第十二轮体验修改：球速平滑、挡板下移与高屏铺满、出炉卡片防穿透、威力+1范围、五彩流光与回响粉色皮肤
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户 5 项反馈（2 张截图）+ 自动测试 + Web 实跑 + 抖音 Release 本地重建
tags: [validation, combat, skins, layout, bugfix]
---

# 2026-12-17 第十二轮体验修改验证记录

## 1. 用户反馈与处理结果

1. **玩着玩着球速突然变快**：逐项排查全部改写球速的路径后，确认最大跳变来自「缓时」到期从 0.7 倍瞬间弹回 1 倍（有效速度一帧内 +42.9%）；击砖进度和提速卡也会在触发瞬间直接乘当前球速。已改为：缓时结束后按 0.35/秒 平滑恢复（约 0.86 秒回到原速）；击砖每 10 砖提速与「球数 +1 / 连击 +1 秒 / 炉热 +30%」的 +5% 提速都先计入待分摊倍率，再由 `applyPendingSpeedFactor` 按每秒最多 +8% 渐进到当前球速，且全程受品级最高球速封顶。开局、碰挡板、砖块反弹、多球分裂仍按原速度传递，不额外突增。
2. **高屏战斗界面下方空白 / 挡板与砖阵间距**：砖阵与顶部 HUD 坐标完全不动；挡板下移（`PADDLE_Y` -455→-490，间距增加 35 世界像素），操作提示随挡板一起下移（`hintY` -172→-400）。高屏上原先只覆盖 720×1280 的战斗底板改为按实际可见高度向上下铺满，顶/底深色框线与左右侧边框一并贴到真实屏幕边缘，不再露出米色空白。
3. **出炉后点击任意处继续会点到下层按钮**：全屏出炉遮罩原来没有接收节点触摸，触摸会穿透到结算页的「继续 / 返回首页」。现在遮罩自身接管 `TOUCH_START / TOUCH_END / TOUCH_CANCEL`，首次点击（出场保护 0.28 秒后）只收起出炉卡片；同时所有 `makeButton` 在 `finaleOverlay` 存在时直接忽略触摸。实跑点击「返回首页」按钮中心：第一次只关闭卡片、仍停留在结算页，第二次才触发返回首页。
4. **威力 +1（水溅）范围限制**：`change-water` 的溅射目标从「全图最近砖」改为仅限两格内（按砖格宽高 + 间距计算行列范围，最多左右/上下两格）的最近可破坏砖；超过两格不再被震碎。改炉卡说明与玩法说明文案同步改为「两格内」。
5. **新皮肤**：新增史诗宝箱道具「五彩流光球」`ball-prism`（彩虹圆球，自带旋转七彩弧光环、彩虹拖尾与彩色星屑）、配套「五彩流光挡板」`paddle-prism`（同配色虹彩挡板，战斗中叠加流光带、上浮彩屑与彩虹残影），以及与粉色「回响余火球」配套的「回响挡板」`paddle-echo`（桃粉/玫红配色，叠加粉紫柔光、扩散声纹与粉色星屑）。A03 挡板皮肤帧由 6 帧扩到 8 帧（新增 `frame_06_五彩流光.png`、`frame_07_回响.png` 并重建 2048×128 精灵表），新增独立球/挡板图标并登记到资源清单；宝箱装备页卡片超过一屏，改为两列共用上下拖动滚动（带遮罩与滚动条，拖动不会误触装备按钮）。

## 2. 验证结果

| 检查 | 结果 |
| --- | --- |
| TypeScript 严格检查 | `TSC_OK` |
| 全量自动测试 | 350 项 338 通过，12 项既有失败与基线一致（B01–B06、B11–B16、B17–B18、palette-freeze） |
| 本轮定向回归 | 89/89 通过（含新增 `tests/round12-experience.test.mjs` 6/6） |
| 架构 / UI 规格 / Cocos 兼容 / 工作区 | 均通过 |
| Web 调试构建与实跑 | 构建通过（19 秒）；无头 Chrome 390×844 实跑 7 张截图，console error 0、exception 0 |
| 抖音 Release 本地重建 | 2306 文件、总包 16,656,684 B、主包 2,187,576 B（v05 11,179,347 B、p0 3,289,761 B），主 JS SHA-256 `BE7EA23629187E741448197C2F8E96B20ED02EC4619516708312B77DECBE1495`；发布包校验与包体门禁通过，包内含新皮肤资源、`cardScroll` 与出炉防穿透逻辑，不含自动化接口 |

### 实跑探针摘要（`docs/validation/evidence/2026-12-17-round12-experience/probe.json`）

- 资源：A03 动画帧 8 帧；`v05.ball.prism`、`v05.paddle.prism`、`v05.paddle.echo`、`v05.ball.echo` 全部加载成功。
- 宝箱装备页：卡片滚动 `offset 0 → 260`（maxOffset 260），滚动后可见「五彩流光球」「五彩流光挡板」「回响挡板」；拖动起手在装备按钮上，滚动结束后装备位仍为 `ball=null / paddle=null`，没有误触。
- 五彩流光战斗：`ballItemId=ball-prism`、`paddleLook=paddle-prism`、`paddleY=-490`、A03 帧序号 6、拖尾 16 段。
- 粉色回响战斗：`ballItemId=ball-echo`、`paddleLook=paddle-echo`、`paddleY=-490`、A03 帧序号 7、拖尾 11 段。
- 高屏布局（390×844）：战斗底板顶部与底部空白均被深色底板填满，顶/底青色框线贴在屏幕边缘；砖阵位置未变，挡板与提示下移。
- 出炉卡片防穿透：点击坐标取「返回首页」按钮真实中心（世界 `0,-572`）；第一击后 `finaleOverlay.active=false` 且屏幕仍为 `Settlement`；第二击后屏幕变为 `Home`，证明第一击只收起卡片、没有点穿到下层按钮。

## 3. 复现步骤

1. 生成/接入新皮肤素材：`python scripts/add-round12-skins.py`。
2. 重建 Web 调试包：`CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`（运行前移除 `ELECTRON_RUN_AS_NODE`）。
3. 静态服务指向 `game/build/web-mobile`，无头 Chrome 开启 CDP 后运行：`node scripts/capture-round12-experience.mjs`。
4. 重建抖音 Release：`--build "platform=bytedance-mini-game;debug=false"` → `prepare-bytedance-build.ps1` → `configure-v05-subpackages.mjs` → `strip-release-automation.mjs` → `validate-release-build.ps1` → `check-package-size.mjs`。

## 4. 边界

- **未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新导入 `game/build/bytedance-mini-game` 才能看到新包。
- 新增皮肤走宝箱史诗池，测试/实跑通过存档注入确认拥有与装备；实际抽取概率仍沿用既有宝箱权重与保底规则。
- 证据目录：`docs/validation/evidence/2026-12-17-round12-experience/README.md`。
