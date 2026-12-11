---
title: 项目当前状态
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-11
source: 项目会话收尾对账与 furnace-fire 基线收口
tags: [status, handoff, current, furnace-fire]
---

# 项目当前状态

> **2026-12-09 交接：** 最新可玩候选为 `v0.1.0-rc.27-asset-runtime-audit`，实际开发位于 `D:/ccproject/douyin-minigame-competition-mvp` 的 `feature/mvp-framework`。用户在新对话发送 **“继续炉火”** 时，先读 [跨会话交接与恢复指南](<2026-12-09-furnace-fire-handoff.md>)，不要按本文件下方的旧阶段描述重复准备。
>
> **2026-12-11 清理：** A 批工作区瘦身已执行，释放 1.639 GiB；162/162 自动测试、主项目与 MVP validator、架构和 Cocos 兼容检查通过。备份、旧构建、正式证据、原始素材和两个开发工作树保留。详见 [清理审计](<2026-12-11-workspace-cleanup-audit.md>) 与 [清理验证](../validation/2026-12-11-workspace-cleanup-validation.md)。
>
> **2026-12-11 归档审计与提交：** 审计发现正式文件未提交、rc.19–rc.27 构建归档不完整、v0.6-scene-orders 版本包缺失、索引与台账落后等问题。现已按用户授权完成主项目 `32d049b`、MVP `ca2141b` 与构建归档 `574cf03` 本地提交；尚未推送远端。构建完整性、设计版本包、索引与台账仍需后续修复，详见 [归档合规审计](<2026-12-11-archive-compliance-audit.md>)。

> 本文件只记录“现在时”。历史决策见 decision-log，详细讨论见各纪要。

## 当前阶段

**四大问题已全部闭环，项目进入开发执行期。** 当前基线为 furnace-fire v0.1 + game-design v0.4 active；Cocos 正式工程、构建、抖音 CLI/编译/预览与首次真机启动均通过。后续工作按开发 Backlog 推进，不再作为准备度阻塞。

Mnemon Native CLI 与项目 Store 已建在 D 盘，并写入 10 条长期 Insight；DSH 已配置 cliPath，重启后应自动发现该 Store。

每日固定触发语已配置：“开始今天的游戏开发”自动开工检查，“结束今天的开发工作”自动收尾与清理候选审查。

文本资产卷二已完成：P0 的 5 张订单、5 件产物、4 炉具、4 落物、3 改炉卡、1 羁绊均已写成可直接接入的文案；全量 33 张订单与 33 件器物已导出 JSON，并通过自动校验。入口见 [文本资产卷二](../design/2026-12-01-furnace-fire-text-assets-vol2.md)。

P0 素材已批量完成：81 项视觉、音频与字体资产覆盖 64 项 P0 剧情/玩法内容，引擎可用约 1.31MB，自动验收通过。入口见 [P0 素材批量交付](../design/2026-12-01-p0-asset-batch-delivery.md)。

已完成 GitHub/X 纯代码游戏素材提示词调研，整理出模块化城镇、语义场景、确定性生成与评审循环四类方法，见 [调研文档](../research/tech-stack/2026-12-01-code-generated-game-asset-prompts.md)。

已复核 X 推荐的 awesome-gamedev-agent-skills：其 create-game-assets 是 AI 图像生成 + 确定性标准化 + QA/来源记录流程，不是纯代码素材生成器；可借鉴 manifest、asset_report 和接触表方法，见 [补充调研](../research/tech-stack/2026-12-01-code-generated-game-asset-prompts.md)。

已复核 DSH Game Studio：其素材能力是代码绘制占位 + OpenAI/Codex 图像候选 + 人工选择替换，包含资产槽、费用确认、透明/取景检查、ASSETS.json 和版本回滚；不是 Cocos 纯代码城镇生成器，可借鉴其资产槽与候选验收流程。

已分析用户提供的雪景像素素材三图：判断为 AI 辅助或人工像素绘制后切模块的场景资产包，不是简单纯代码从零生成；具体模型无法从压缩预览图确认，见 [制作方式分析](../research/tech-stack/2026-12-01-pixel-asset-production-analysis.md)。

已完成雪地石路像素生图验证：使用 sensenova-u1.6-lite 直接栅格生图，再降至 360×480 原生像素网格、收敛 64 色并最近邻放大至 1080×1440；提示词、原图、后处理与对比图已保存，见 [像素生图提示词](../design/2026-12-02-pixel-snow-scene-prompt.md)。

已完成明亮繁华田园城镇素材：城镇主背景与模块素材表均为 3240×4320，原生网格 540×720、96 色，自动与人工验收通过；尚未导入 Cocos，见 [城镇素材说明](../design/2026-12-02-prosperous-town-prompt.md)。

已完成同风格半间炉店铺周边与门面两张 3240×4320 图片，原生网格 540×720、96 色，验收通过；周边图店招文字已替换为无字木牌。随后按用户反馈，以门面图为参考修正周边图中的店铺，使两层木构、炉口、烟囱、灯笼和店招保持一致，原街道、邻里、菜畦、水井与行人保留；修正版验收通过，见 [店铺素材提示词](../design/2026-12-02-ban-jian-lu-shop-prompts.md)。

已分析 SpriteCook：其像素角色、动画、Tileset 和 UI kit 能力有特色，但当前《炉火不熄》背景素材已够用、角色动画非 P0 必需、无 Cocos 专用导出且免费额度有限，建议暂不安装订阅；后续若需角色精灵可先用免费额度小测，见 [SpriteCook 可用性分析](../research/tech-stack/2026-12-02-spritecook-review.md)。

已沉淀可复用的“炉城·明亮田园像素风”规范、机器可读提示词模板和通用生成脚本；脚本已用现有原图测试，输出 540×720、96 色并最近邻放大至 3240×4320，见 [像素风复用规范](../design/2026-12-02-furnace-city-pixel-style-guide.md)。

已按最新 MVP v0.5 素材清单逐项生成 45 项、95 个素材单位，统一为炉城·明亮田园像素风；260 个登记文件，专项验收 0 错误、0 警告，尚未导入 Cocos。弹球板已修订为黄铜碰撞条与不碰撞装饰，见 [v0.5 素材批量交付](../design/2026-12-02-v05-asset-batch-delivery.md)。

已按 MVP 待补充素材清单完成正式像素素材批次：19 个视觉 ID 全部产出，92 个逻辑单位、103 个登记文件、94 个引擎候选文件；专项验收 0 错误、0 警告，已同步 MVP 工作树，尚未导入 Cocos。入口见 [批量交付](../design/2026-12-03-mvp-formal-asset-batch-delivery.md) 与 [专项验收](../validation/2026-12-03-mvp-formal-assets-validation.md)。

已按用户确认删除早期 C 方向、旧 SVG 场景升级包（灯市街、半间炉、城镇模块）、淬水河埠 SVG 场景和非像素风测试样张及对应文档/临时文件；P0 和当前像素风素材保留。P0 清单中的旧样张来源引用已清理，压缩包已重建并重新验收通过。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 已闭环 | Cocos 3.8.8 + TypeScript；正式工程、构建与抖音编译通过；接口契约、MCP 回退与集成频率已文档化 |
| Q2 开发准备度 | 已闭环 | 七项准备度已按当前基线重审；工程、构建、CLI、预览与首次真机启动通过；实测、样张与 TRAE 采集移入开发 Backlog |
| Q3 MVP 定义 | 已闭环 | furnace-fire v0.1 + game-design v0.4 active；核心契约、P0/P1/P2 与降级线已经用户确认 |
| Q4 跨会话治理 | 已闭环 | GitHub 远程、标签、干净克隆、D 盘备份、每日自动备份与真实恢复演练均通过 |

## 当前版本

- GDD：game-design v0.4 / active。
- 故事：furnace-fire v0.1 / active。
- 核心契约：[v0.4/core-contract.md](../design/game-design/versions/v0.4/core-contract.md)。
- 范围：[v0.4/scope.md](../design/game-design/versions/v0.4/scope.md)。
- 假设：[mvp-hypotheses.md](../design/mvp-hypotheses.md)。
- 旧 game-design v0.1–v0.3 与 shadow-puppet-apprentice 均仅保留追溯。

## 待用户确认

1. 外显名用《炉火不熄》还是《魔砖：炉火不熄》（不阻塞开发）。
2. P0 素材包、当前像素风城镇/店铺样张与 MVP 正式素材批次已完成，待导入 Cocos 并做真机/盲测验收。

## 下一步

1. 从 feature/graybox-wip 恢复灰盒开发，完成 1 个手工订单 + 1 个程序变体。
2. 把 MVP 正式素材批次导入 Cocos 灰盒，优先替换订单票券、品级纹章、器物/人物、铺子与战斗场景、Boss，并做 5 人盲测。
3. 优化主包包体至 ≤4MB、总包 ≤20MB。
4. 完成 iOS/Android 真机矩阵、30 分钟稳定性与性能实测。
5. TRAE 插件授权与证据留痕从开发第一天开始。
6. 时间不足按先无尽、再每日种子降级，不压缩真机、盲测和提交门禁。

## Git 检查点

- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`
- 记录提交：`29aba3a docs: record GitHub remote and successful push`
- 标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`
- 干净克隆 validator：通过（42 目录 / 127 文件 / 13 根目录）。
- 远程：`origin -> https://github.com/wqyzy/mozhuan.git`；main、WIP 分支与全部标签已推送，本地与远程同步。
- D 盘备份恢复演练：通过（恢复提交 ce39b15，validator 42/120/13）。

## 阻塞与风险

- 主包包体约 5.62MB，需优化至 ≤4MB。
- 真机稳定性、性能与完整设备矩阵待实测。
- TRAE 参赛证据链尚未开始采集。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
