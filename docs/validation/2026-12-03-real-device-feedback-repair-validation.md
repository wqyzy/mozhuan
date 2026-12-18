---
title: MVP 真机体验反馈修复与逐页视觉审计验证
status: active
owner: AI
created: 2026-12-03
updated: 2026-12-03
source: 用户真机反馈、MVP 工作树代码修改、抖音 CLI/IDE 运行截图与状态探针
tags: [validation, mvp, ui, gameplay, douyin, visual-audit]
---

# MVP 真机体验反馈修复与逐页视觉审计验证

## 1. 用户反馈

1. 砖块小、球大，视觉比例不协调。
2. 球在后期与白热超载期间速度突增，震动频繁剧烈。
3. 反弹板太靠上，手指容易挡住操作。
4. 接单页缺少订单视觉，普通到神话的等级符号过于简陋。
5. 需要逐页截图检查，并整理待补充素材清单。

## 2. 已实施修复

### 2.1 玩法与操作

| 项目 | 修复前 | 修复后 |
|---|---:|---:|
| 球半径 | 14 | 9 |
| v0.5 砖块 | 28×18 | 30×19 |
| 挡板中心 Y | -370 | -455 |
| 基础球速 | 620 | 500 |
| 最高球速 | 900 | 680 |
| 白热速度倍率 | 1.15 | 1.08 |
| 每 10 砖提速 | +5% | +2.5% |
| 改炉卡提速 | +10% | +5% |
| 反弹后最小水平速度 | 无 | 90 |
| 命中顿帧 | 2 帧 | 1 帧 |
| 震屏冷却 | 无 | 140ms；白热普通命中不震屏 |
| 白热炉热条 | 0% 空条 | 白热期间满条 |

挡板下方保留约 170 设计像素手指空间；球速提升改为连续、受限增长，避免突然飙升。

### 2.2 订单与品级视觉

- 修复 v0.5 订单 ID 带稀有度后缀时器物素材查无资源的问题。
- 每日订单改为票券结构：器物主视觉、虚线撕口、订单信息、品级纹章。
- 接单页增加票券式交货规则面板与品级纹章。
- 普通、精良、稀有、史诗、神话改为五种独立纹章：铁砧、双翼、晶菱、炉焰、五星日轮。
- 图鉴套装同步使用稀有、史诗、神话纹章。

## 3. 自动门禁

| 门禁 | 结果 |
|---|---|
| Node 核心与契约测试 | 102/102 通过 |
| TypeScript strict noEmit | 通过 |
| 架构门禁 | 通过 |
| Cocos 迭代器兼容门禁 | 通过 |
| 5 订单 × 5 炉具可通性 | 全部 clear，均在时限内 |
| Release 构建 | 通过 |
| Release 自动化 API 剔除 | 通过 |
| Release AppID/语法/包体 | 通过 |
| 工作区 validator | 通过（42 目录 / 116 文件 / 13 根目录） |
| 主包 | 1,963,130 字节 |
| 总包 | 6,667,619 字节 |
| 主 JS SHA-256 | 963E9670576BF28902FD8A46E0864CD5F6C2A18A054F1D315AE1CAF0E172BD93 |
| 归档 | builds/v0.1.0-rc.5/bytedance-mini-game.zip |
| 归档 SHA-256 | 607B8B9DCC0FA3E866D2F476B15B16AD92CB47D43B5BE2D60EB5B74C18AE0D3B |

## 4. 抖音运行取证

- CLI：`D:/抖音开发者工具/@bytedminiprogram-ide/resources/douyin-ide-skill/douyinide.cmd`。
- 客户端：`DeepSeek`。
- 项目：MVP 工作树 `game/build/bytedance-mini-game`。
- 窗口 ID：`4`。
- 编译：`simulator-compile` 返回 `ok: true`。
- 最终状态探针：`__furnaceFireAutomation__ = false`，`__furnaceFireAudit__ = false`。
- 截图像素：786×1704；CSS 视口：393×852；缩放：2×。
- 总览：[逐页审计 contact sheet](<evidence/2026-12-03-real-device-feedback/contact-sheet.png>)。
- 构建日志：[stdout](<evidence/2026-12-03-real-device-feedback/release-build.stdout.log>)、[stderr](<evidence/2026-12-03-real-device-feedback/release-build.stderr.log>)。
- 构建报告：[Release 验证](<evidence/2026-12-03-real-device-feedback/release-build-validation.json>)、[包体报告](<evidence/2026-12-03-real-device-feedback/package-size.json>)。

## 5. 逐页审计

| 页面 | 证据 | 结论 | 待补强 |
|---|---|---|---|
| 每日订单 | [截图](<evidence/2026-12-03-real-device-feedback/32-final-daily-clean.png>) | 三单同屏，票券、器物图、品级纹章可辨；按钮状态正确 | 最终票券与纹章可升级为正式美术 |
| 接单 | [截图](<evidence/2026-12-03-real-device-feedback/04-order-intro.png>) | 顾客、器物、目标、价格、交货规则完整 | 顾客与器物仍是简化像素图 |
| 炉具 | [截图](<evidence/2026-12-03-real-device-feedback/05-tool-select.png>) | 空手开工说明清楚，主次按钮明确 | 中部留白可增加炉火/工作台插图 |
| 官模 | [截图](<evidence/2026-12-03-real-device-feedback/23-layout-select.png>) | 三种砖阵选择清楚 | 可增加砖阵缩略图 |
| 战斗初始 | [截图](<evidence/2026-12-03-real-device-feedback/08-battle-initial-fast.png>) | 球砖比例改善，挡板下移，HUD 4 行 | 砖阵仍偏密，正式素材可提升辨识度 |
| 白热超载 | [截图](<evidence/2026-12-03-real-device-feedback/13-battle-overdrive.png>) | 白热提示、满炉热条、核心 HP 可读 | 可增加白热专属边缘光效 |
| Boss | [截图](<evidence/2026-12-03-real-device-feedback/14-boss-core.png>) | 护盾清除、核心阶段、HP 与计时可读 | 铜钟核心可升级为正式 Boss 主视觉 |
| 改炉 | [截图](<evidence/2026-12-03-real-device-feedback/30-choice.png>) | 三卡收益/代价清楚，+5% 文案同步 | 卡牌插图可升级 |
| 成功结算 | [截图](<evidence/2026-12-03-real-device-feedback/26-current-after-loop.png>) | 品级、价格、归因、图鉴提示完整 | 可增加出炉/交付庆祝插画 |
| 失败结算 | [截图](<evidence/2026-12-03-real-device-feedback/06-battle-initial.png>) | 半价、粗品、失败原因清楚 | 可增加回炉余烬插图 |
| 设置 | [截图](<evidence/2026-12-03-real-device-feedback/27-settings.png>) | 声音、震动、特效开关与返回清楚 | 无阻断问题 |
| 玩法说明 | [截图](<evidence/2026-12-03-real-device-feedback/20-guide.png>) | 目标、操作、砖型、新手三件事完整 | 文字仍偏多，可增加分步插图 |
| 铺子 | [截图](<evidence/2026-12-03-real-device-feedback/28-shop.png>) | 炉钱、章节、图鉴、炉具列表清楚 | 炉具插图可升级，铺子可增加场景细节 |
| 图鉴 | [截图](<evidence/2026-12-03-real-device-feedback/22-codex.png>) | 25 格入口、套装纹章、外观状态清楚 | 可增加器物详情大图 |

## 6. 已知限制

- 本轮是抖音开发者工具模拟器实际运行截图，不等同于 iOS/Android 真机矩阵。
- 控制台仍有 v05 Bundle 路径警告，但最终 `failures=0`，截图中的背景、器物、UI 与核心素材均正常显示；该警告需在后续资源加载重构中清理。
- 部分页面仍使用项目原创程序化占位素材，正式美术替换后必须重新跑逐页截图与包体门禁。
- 30 分钟稳定性、20 次前后台切换、真机帧率/内存/音频中断仍待完成。
