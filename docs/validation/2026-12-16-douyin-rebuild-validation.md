---
title: 2026-12-16 抖音包重建验证（开发者工具看到旧版本问题）
status: active
owner: AI
created: 2026-12-16
updated: 2026-12-16
source: 用户反馈抖音开发者工具打开仍是旧版本
tags: [validation, douyin, build, packaging]
---

# 2026-12-16 抖音包重建验证

## 1. 问题与病根

用户反馈：在抖音开发者工具里打开游戏，看到的还是原来的版本（旧界面）。

病根：当日两轮 UI 改动（四处界面调整、两处按钮样式微调）后，只重建了 `web-mobile` 调试包用于无头 Chrome 验证，**没有重建 `bytedance-mini-game` 包**。抖音开发者工具读取的是后者，该目录仍停在 12:47 的旧构建产物。

诊断证据：
- 抖音包 `game/build/bytedance-mini-game/` 文件时间为 12:47，无 14:00 后更新的文件；
- Web 包 `game/build/web-mobile/src/` 有 14:00 后更新的文件；
- 两份产物相互独立，重建其一不会同步另一个。

## 2. 重建流程（按项目既定 SOP）

| 步骤 | 命令 | 结果 |
|---|---|---|
| 1. Cocos 抖音平台构建 | `env -u ELECTRON_RUN_AS_NODE CocosCreator.exe --project game --build "platform=bytedance-mini-game;debug=false"` | PASS，`build Task (bytedance-mini-game) Finished in (1 min 2 s)`；退出码 36 为项目既有默认参数警告 |
| 2. 补 AppID | `powershell -File scripts/prepare-bytedance-build.ps1` | PASS，appid `tt92ade…` |
| 3. 补分包配置 | `node scripts/configure-v05-subpackages.mjs` | PASS，v05 / p0 两个分包 |
| 4. 裁自动化接口 | `node scripts/strip-release-automation.mjs` | PASS，automation stripped |
| 5. 发布包校验 | `powershell -File scripts/validate-release-build.ps1` | PASS，2252 文件、总包 20,500,455 B、主 JS SHA-256 `09B19F9C…C433` |
| 6. 包体门禁 | `node scripts/check-package-size.mjs` | PASS，主包 2,122,506 B / 限 4,194,304 B；总包 20,500,455 B / 限 20,971,520 B |

## 3. 新代码进包确认

- `game/build/bytedance-mini-game/game.js`、`game.json`、`assets/main/index.js` 文件时间更新为 16:17–16:18；
- 主逻辑 `assets/main/index.js` 含 `BACK_TO_HOME`（2 处）、`width:270`（居中长条主按钮）、`sys.settings.sidebar`（文本常量保留，按钮显示逻辑已移除）；
- 说明当日两轮 UI 改动均已编译进抖音包。

## 4. 边界与用户操作

- **未上传、未生成预览二维码、未提审、未上线、未提交 Git。**
- 抖音开发者工具需重新打开/导入项目目录 `game/build/bytedance-mini-game` 才能加载新包（IDE 会缓存已打开项目）。本会话 `douyinide` CLI 因安全策略拦截其内部 `reg.exe` 调用，无法代为自动开项目，需用户手动刷新。
- 重新打开后请重点核对：主页玩法说明为金框大按钮、场景大厅查看场景订单居中长条、场景大厅无玩法说明入口、设置页无侧边栏按钮、点击「炉火不熄」回主页。
