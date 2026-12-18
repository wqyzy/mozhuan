---
title: 游戏设计与剧情总索引
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-16
source: 项目内部设计与剧情版本管理
tags: [design, story, index, versioning, furnace-fire]
---

# 游戏设计与剧情总索引

> 本索引是游戏设计与剧情版本的查询入口。版本管理规则见 [version-management.md](<version-management.md>)。

## 当前版本

| 类型 | ID | 当前版本 | 状态 | 入口 |
|---|---|---|---|---|
| 游戏设计 | game-design | v0.5 | active | [游戏设计 v0.5](<game-design/versions/v0.5/meta.md>) |
| 剧情 | furnace-fire | v0.1 | draft | [炉火不熄 v0.1](<stories/furnace-fire/versions/v0.1/meta.md>) |

> 用户已确认 v0.5，转为 active；v0.4 标记 superseded，仍作为已实现代码的迁移参照。v0.1–v0.3 与 shadow-puppet-apprentice 仅保留追溯。

## 兼容矩阵

| 游戏设计版本 | 剧情版本 | 兼容状态 | 说明 |
|---|---|---|---|
| game-design v0.5 | furnace-fire v0.1 | active | 当前设计基线：每日分级订单 + 核心战 + 图鉴奖励 + 强化手感 |
| game-design v0.4 | furnace-fire v0.1 | superseded | 已实现代码基线，待按 v0.5 迁移 |
| game-design v0.3 | shadow-puppet-apprentice v0.2 | superseded | 旧皮影/改戏扩展方案，不再执行 |
| game-design v0.2 | shadow-puppet-apprentice v0.2 | archived | 历史 draft：单集 + 改戏三选一 |
| game-design v0.1 | shadow-puppet-apprentice v0.1 | archived | 历史草稿：老虎机 + 修机关 |

## 游戏设计版本线

- [game-design/README.md](<game-design/README.md>)
- [v0.5/meta.md](<game-design/versions/v0.5/meta.md>)（active）
- [v0.5/design.md](<game-design/versions/v0.5/design.md>)
- [v0.5/mechanics.md](<game-design/versions/v0.5/mechanics.md>)
- [v0.5/ui-ux.md](<game-design/versions/v0.5/ui-ux.md>)
- [v0.5/art-audio.md](<game-design/versions/v0.5/art-audio.md>)
- [v0.5/acceptance.md](<game-design/versions/v0.5/acceptance.md>)
- [v0.5/changelog.md](<game-design/versions/v0.5/changelog.md>)
- [v0.5/migration-map.md](<game-design/versions/v0.5/migration-map.md>)
- [v0.5/review.md](<game-design/versions/v0.5/review.md>)
- [玩家游戏说明 v0.6](<game-guide-v0.6.md>)（2026-12-16 会议优化后的规则：且过关、五项品质分、8 件炉具、6 张改炉卡、5 档皮肤；v0.5 已归档）
- [2026-12-16 游戏逻辑规则全景图鉴 Rev.3（按代码生成）](<2026-12-16-游戏逻辑规则全景图鉴-Rev3.html>)（会议优化后的规则：且过关、五项品质分、8 件炉具、6 张改炉卡、5 档皮肤；16 张当天 21:55 实跑截图）
- [2026-12-16 游戏逻辑规则全景图鉴 Rev.2（旧版，顶部有横幅）](<2026-12-16-游戏逻辑规则全景图鉴.html>)（19 张实跑截图 + 规则重写；**注意：这是 17:25 快照，胜负判定/品质分/炉具/时限与当前代码不一致，重生成前请以 game-guide-v0.6.md 与代码为准**）
- [2026-12-15 炉城夜巷战斗背景生图与接入（已回退，仅留档）](<2026-12-15-forge-night-battle-background.md>)
- [2026-12-15 战斗关卡、胜利规则与信息栏重塑](<2026-12-15-combat-layout-victory-hud.md>)（本轮任务卡：25 关砖阵、双路线胜利、紧凑状态条）
- [v0.4/meta.md](<game-design/versions/v0.4/meta.md>)（当前实现基线）
- [v0.4/core-contract.md](<game-design/versions/v0.4/core-contract.md>)
- [v0.4/scope.md](<game-design/versions/v0.4/scope.md>)
- [v0.4/design.md](<game-design/versions/v0.4/design.md>)
- [v0.4/mechanics.md](<game-design/versions/v0.4/mechanics.md>)
- [v0.4/data-contracts.md](<game-design/versions/v0.4/data-contracts.md>)
- [v0.4/ui-ux.md](<game-design/versions/v0.4/ui-ux.md>)
- [v0.4/art-audio.md](<game-design/versions/v0.4/art-audio.md>)
- [v0.4/acceptance.md](<game-design/versions/v0.4/acceptance.md>)
- [v0.4/changelog.md](<game-design/versions/v0.4/changelog.md>)
- [v0.4/review.md](<game-design/versions/v0.4/review.md>)
- [v0.3/meta.md](<game-design/versions/v0.3/meta.md>)（历史/superseded）
- [v0.2/meta.md](<game-design/versions/v0.2/meta.md>)（历史）
- [v0.1/meta.md](<game-design/versions/v0.1/meta.md>)（历史）

## 剧情版本线

- [stories/README.md](<stories/README.md>)
- [furnace-fire/README.md](<stories/furnace-fire/README.md>)
- [furnace-fire v0.1/meta.md](<stories/furnace-fire/versions/v0.1/meta.md>)
- [furnace-fire v0.1/story-bible.md](<stories/furnace-fire/versions/v0.1/story-bible.md>)
- [furnace-fire v0.1/episode-01.md](<stories/furnace-fire/versions/v0.1/episode-01.md>)
- [furnace-fire v0.1/characters.md](<stories/furnace-fire/versions/v0.1/characters.md>)
- [furnace-fire v0.1/props.md](<stories/furnace-fire/versions/v0.1/props.md>)
- [furnace-fire v0.1/locations.md](<stories/furnace-fire/versions/v0.1/locations.md>)
- [furnace-fire v0.1/migration-map.md](<stories/furnace-fire/versions/v0.1/migration-map.md>)
- [furnace-fire v0.1/changelog.md](<stories/furnace-fire/versions/v0.1/changelog.md>)
- [furnace-fire v0.1/review.md](<stories/furnace-fire/versions/v0.1/review.md>)
- [shadow-puppet-apprentice/README.md](<stories/shadow-puppet-apprentice/README.md>)（superseded）

## 设计文档

- [设计迭代与 MVP 假设管理规范](<iteration-management.md>)
- [MVP 假设清单](<mvp-hypotheses.md>)
- [关卡内容系统](<level-content-system.md>)
- [《炉火不熄》世界观与设定集](<2026-11-30-furnace-fire-worldbuilding.md>)
- [《炉火不熄》文本资产规格](<2026-11-30-furnace-fire-text-assets-spec.md>)
- [《炉火不熄》文本资产卷一](<2026-11-30-furnace-fire-text-assets-vol1.md>)
- [2026-12-09 视觉系统重构启动计划](<../plans/2026-12-09-visual-system-activation.md>)
- [2026-12-09 A/B/E 视觉方向样张](<previews/2026-12-09-visual-direction/contact-sheet-all.png>)
- [2026-12-09 视觉方向评审](<../validation/2026-12-09-visual-direction-review.md>)
- [2026-12-09 A 方向实施验证](<../validation/2026-12-09-a-direction-implementation-validation.md>)
- [2026-12-09 整体素材优化清单](<2026-12-09-asset-optimization-checklist.md>)
- [2026-12-09 逐页素材审计 CSV](<2026-12-09-asset-visual-audit.csv>)
- [2026-12-09 素材批量生产计划](<2026-12-09-asset-batch-plan.md>)
- [2026-12-09 16 组素材批量样张总览](<previews/2026-12-09-asset-batches/contact-sheet.png>)
- [2026-12-09 批量样张审查](<../validation/2026-12-09-asset-batch-sheets-review.md>)
- [2026-12-09 批量样张审查 CSV](<../validation/2026-12-09-asset-batch-sheets-review.csv>)
- [2026-12-09 余火球与挡板专项素材清单](<2026-12-09-ball-paddle-asset-supplement.md>)
- [2026-12-09 B04 图标正式适配验证](<../validation/2026-12-09-b04-icon-pilot-validation.md>)
- [原图像素复刻标准](<2026-12-14-原图像素复刻标准.md>)
- [用户 UI 素材两页试接入任务卡](<2026-12-14-user-ui-two-page-pilot-task-card.md>)
- [用户 UI 素材全页面更换任务卡](<2026-12-14-user-ui-full-rollout-task-card.md>)
- [游戏设计主入口](<game-design-document.md>)

## 分析文档

- [《炉火不熄》玩法设计方向定稿](<analysis/2026-11-30-furnace-fire-direction.md>)
- [剧情玩法细节审查与优化建议](<analysis/2026-11-30-story-gameplay-detail-review.md>)（历史审查，部分结论已随方向变更消解）
- [并行会话剧情玩法设计同步](<analysis/2026-11-30-parallel-session-sync.md>)（历史）
- [历史题材候选评估](<analysis/2026-11-30-theme-alternatives.md>)（历史）

## UI 设计与学习（2026-12-11 新增）

- [游戏前端界面设计学习路径](<game-ui-learning-path.md>)（零基础五阶学习法）
- [AI UI 生成协议](<ai-ui-generation-protocol.md>)（设计意图 → 灰盒 → 取件填风格，含可复制指令模板）
- [视觉参考图转 AI 提示词](<visual-reference-to-prompt.md>)（六层拆解法 + 布局/风格/图标三套模板）
- [全页面统一精致化 · 终版可执行方案](<2026-12-12-final-execution-plan.md>)（**2026-12-12 起换 Agent 接手时先读这一份**：三个已拍板决定〔器物按游戏实际 25 件、基准页维持已验收版、范围 17 页〕/ 裁决顺序 / 必读文件 / 12 条硬约束 / 尺寸与显示对照表 / 素材生产与停手点 / 每页六步流程 / 排期与保底 / 三层验收规则 / 禁区 / 已知坑 / 待拍板 E01–E05）
- [P02 首页对齐任务卡](<2026-12-12-p02-homepage-task-card.md>)（active，用户已确认首页按推荐；含基准布局坐标、允许改动范围、验收标准与停止条件）
- [P02 炉钱与碎片资源栏统一任务卡](<2026-12-14-p02-resource-bars-task-card.md>)（active，已统一组件规格与图标可见高度，三态实跑通过，待用户视觉确认）
- [新手首次三幕引导任务卡](<2026-12-14-first-run-intro-task-card.md>)（active，新档首次必须看完三幕，老档直达主页；六项实跑通过，待用户视觉确认）
- [P05 场景订单页任务卡](<2026-12-12-p05-scene-orders-task-card.md>)（active，首轮修复完成；含 5 票一屏骨架、挂牌宝箱、返回与验收标准）
- [P05 场景订单页灰盒提案](<previews/2026-12-12-ui-v3-p05-graybox/graybox-720x1280.png>)（720×1280 逻辑布局提案，未接入游戏） · [现状 vs 灰盒对照](<previews/2026-12-12-ui-v3-p05-graybox/current-vs-graybox.png>) · [布局自检](<previews/2026-12-12-ui-v3-p05-graybox/graybox-validation.json>)
- [页面问题卡（真机截图核对）](<2026-12-12-ui-page-issue-card.md>)（**持续追加的问题账本**，2026-12-12 晚建卡：用户真机截图 5 张逐图核对，录入 15 条〔硬伤 8 / 观感 3 / 易用 4〕，每条带证据图、事实与原因等级、状态；证据见 [证据目录](<../validation/evidence/2026-12-12-ui-v3/page-issue-card/README.md>)）
- [页面问题卡 · 第 2 轮（修改后复核）](<2026-12-13-ui-page-issue-card.md>)（**2026-12-13 续篇，持续更新**：用户 10 张修改后截图逐图核对；旧卡第 1–19 条逐条对账，新问题第 20–35 条；P01/P02/P05/P06/P07/P08/P17/P04/P10 已确认，第 31 条造型返工被否决并回退，第 10、18 条用户选择暂不修、保留现状；证据见 [证据目录](<../validation/evidence/2026-12-12-ui-v3/page-issue-card/README.md>)）
- [P04 设置页装饰素材修复任务卡](<2026-12-14-settings-decor-task-card.md>)（已确认：弃用半块印章与变形提示背景，保存提示改纯文字）
- [第 31 条共用组件造型返工任务卡](<2026-12-14-ui-component-shape-task-card.md>)（已归档：用户否决效果，整体回退）
- [UI 问题卡与九宫格系统修复总任务卡](<2026-12-13-ui-issue-repair-task-card.md>)（active，第 1–19 项首轮修复与九宫格硬门禁）
- [P07 订单说明修复任务卡](<2026-12-13-p07-order-intro-task-card.md>)（已确认） · [P08 选炉具修复任务卡](<2026-12-13-p08-tool-select-task-card.md>)（已确认） · [P10 战斗页修复任务卡](<2026-12-13-p10-combat-task-card.md>) · [P17 图鉴修复任务卡](<2026-12-13-p17-codex-task-card.md>)（已确认）
- [P01 金色火焰标题任务卡](<2026-12-13-p01-flame-title-task-card.md>)（已确认，用户 2026-12-14 验收：去掉第一幕遮挡、标题改金色带火焰；含遮挡真相、取值表、7 项验收与当前版本复核；证据 `../validation/evidence/2026-12-14-ui-page-p01-recheck/README.md`）
- [固定“炉火不熄”标题页为首页任务卡](<2026-12-14-homepage-title-task-card.md>)（用户已确认：启动与返回首页统一到 P01 第一幕，“开始营业”一键进大厅；首页灯钩已移除；Web/Release 与实跑通过，IDE 待复验）
- [UI 问题修复验证](<../validation/2026-12-13-ui-issue-repair-validation.md>)（219 项测试、Web/Release、IDE 编译与新真机二维码）
- [战斗表现回退旧版验证](<../validation/2026-12-13-combat-visual-rollback.md>)（用户要求恢复旧版挡板、砖块、背景与掉落物；218 项测试、IDE 编译与新二维码）
- [恢复 12 月 9 日 A 方向战斗版验证](<../validation/2026-12-13-dec9-combat-restore.md>)（用户最终确认版本；代码绘制战斗元素、218 项测试、IDE 编译与新二维码）
- [前端界面改造 · 接手总述](<2026-12-12-ui-v3-agent-brief.md>)（背景材料：现状问题清单、2026-12-12 已做工作、约束与环境备忘；执行入口已改为上一条的终版方案）
- [炉城田园像素风 · 前端提示词库 v3（主库）](<furnace-city-ui-prompt-kit.md>)（**现行唯一界面提示词入口**，2026-12-12 用户拍板：17 页全做精美、图标丰富、按钮有造型；含总纲 / 设计语言「街上物件」/ 基础规格 / 15 张组件卡 / 图标体系 / 验收清单 / 执行前必处理的 8 件事；draft，待首张效果图真机验收）
- [炉城田园像素风 · 前端提示词库 v3 · 17 张页面卡](<furnace-city-ui-prompt-pages.md>)（每页一张：意图 / 骨架 / 取件 / 焦点 / 红线 / 现存问题 / 验收）
- [炉城田园像素风 · 前端 UI 提示词库](<furnace-city-ui-prompts.md>)（v1，**已归档备案**：深青黑体系，2026-12-12 经用户确认原地保留，不得据此施工）
- [炉城田园像素风 · UI 视觉体系与提示词库 v2](<2026-12-11-furnace-city-ui-system-v2.md>)（2026-12-11 提案；三条铁律与色板被 v3 继承，像素字体与组件部分已被 v3 取代；文中“3 项待拍板”已于 2026-12-11/12 全部拍板）
- [UI v2 母版样张](<previews/2026-12-11-ui-v2-master/master-sheet-720w.png>)（**零件陈列表**，非页面效果图；按钮/面板/图标/字号，代码绘制）
- [UI v2 首页效果图](<previews/2026-12-11-ui-v2-home/home-720x1280.png>)（720×1280 成品，叠在村庄俯瞰背景上，按 v2 规范与原提示词 2.1 骨架绘制；场景卡已按用户红框撑高）
- [全页面统一精致化 · 整体规划](<2026-12-11-full-polish-plan.md>)（**2026-12-12 二次修订**：精灵类**不走代码绘制**，改 sensenova 1:1 + 品红底色键抠图；三方对照实测证明代码绘制明显最差；背景 8 张走 sensenova 9:16；UI 部件仍代码绘制；80 色按色族配额 / 精灵不带投影 / 招牌需代码补丁；五条根因诊断 / 质量保证机制 / A·B·C·D 四级素材清单 / 逐项提示词 / 九批执行表 / 第 5.3 节分工与三方对照 / 第 6 节决策与样张实测 / 第 9 节白底返工 + 透明底小样实测）
- [执行交接单](<2026-12-12-execution-handoff.md>)（**顶部有 2026-12-12 晚评估提醒，执行前先读 v3 主库**：批量清单与游戏实际不符等 5 处已知问题；以下为原文内容：开头两条必读提醒〔每批必须停下来给用户看 / 80 色共享色板尚未落地、脚本当前是各自量化〕 / 1.1 必须能访问的六类文件 / 七条硬约束 / 分工 / 环境已就绪 / 生产脚本用法 / 9 步执行顺序 / 四项完成校验 / 五条不许碰 / 11 个已知坑 / 未验证项）
- [透明底小样 · 两条路线原图对照](<previews/2026-12-12-transparent-pilot/pilot-raw-two-routes.png>)（左：请求 transparent 实为白底无 alpha；右：品红底）
- [透明底小样 · 成品 4× 对照](<previews/2026-12-12-transparent-pilot/pilot-result-80color-4x.png>)（80 色，米白 / 深木 / 品红自检三底；无光晕无残边）
- [透明底小样 · 验证脚本](<previews/2026-12-12-transparent-pilot/pilot-pipeline.py>)（色键抠图 → 预乘降采样 → alpha 阈值化 → 边缘回填 → 量化）
- [背景量化色数对照（48/64/80/96/128）](<previews/2026-12-12-bg-quant/bg-quant-48-64-80-96-128.png>) · [80 色 4× 细节对照](<previews/2026-12-12-bg-quant/bg-quant-80-zoom4x.png>)（验证 80 色对背景成立）
- [背景风格分叉对照（360×640 同尺寸）](<previews/2026-12-12-bg-quant/bg-style-compare-360.png>)（左 `d03-shop` 高细节 217k 色 / 中 `farmstead` 平面色块 95 色 / 右 `storefront` 平面色块）
- [背景样张 · 与参考图同分辨率并排](<previews/2026-12-12-bg-pilot/bg-pilot-vs-reference-2x.png>)（左：新样张 9:16 原生 / 右：`d03-shop` 中心裁切；同为 80 色 2×）
- [背景样张 · 4× 细节对照](<previews/2026-12-12-bg-pilot/bg-pilot-vs-reference-detail-4x.png>)（样张更干净，无 JPEG 噪点）
- [背景样张 · 店铺正面 5×](<previews/2026-12-12-bg-pilot/bg-pilot-signboard-5x.png>)（**招牌仍是乱码伪字**，需代码补丁）
- [背景样张 · 管线成品](<previews/2026-12-12-bg-pilot/bg-pilot-final-720x1280.png>)（360×640 → 2×；块规整度 100%）
- [背景样张 · 管线脚本与提示词](<previews/2026-12-12-bg-pilot/pilot-bg.py>)（含 `prompt-en.txt` / `negative-en.txt`）
- [精灵三方对照（代码 vs AI 1:1 vs AI 9:16）· 米白底](<previews/2026-12-12-sprite-pilot/three-way-cream.png>)（**代码绘制明显最差**：128px 不透明像素 5179 vs 7383，颜色 12 vs 80）
- [精灵三方对照 · 深木底](<previews/2026-12-12-sprite-pilot/three-way-dark.png>)（两套底都无光晕、无品红残边）
- [精灵两条 AI 路线对照](<previews/2026-12-12-sprite-pilot/ai-two-routes-cream.png>)（1:1 优于 9:16：主体像素多 21%、铜绿多 46%）
- [精灵原图对照](<previews/2026-12-12-sprite-pilot/ai-raw-two-routes.png>)（左 1:1 / 右 9:16，同提示词同种子）
- [去白底前后对照图](<previews/2026-12-11-dewhite-demo/dewhite-before-after.png>)（精灵类白底处理实测，上排处理前 / 下排处理后，品红底）
- [共享调色板量化对照图](<previews/2026-12-11-palette-unify/palette-unify-before-after.png>)（上排原始 / 中排去白底 / 下排量化到共享调色板；跨素材交集 0 → 23–31 色）
- [像素风八原则借鉴评估](<pixel-art-8-principles-adoption.md>)（Mopan 文章逐条对照，含字体/描边待决策项）
- [字体与描边试点结果](<2026-12-11-font-outline-pilot.md>)（Fusion Pixel / 选择性描边实测对比与建议）
- [当前 UI 两大核心问题分析与改进（含截图证据）](<2026-12-11-ui-top2-issues.md>) · [图文版](<2026-12-11-ui-top2-issues.html>)
- [界面精细化打磨路径](<2026-12-11-ui-polish-path.md>)
- [UI 规格锁定表](<2026-12-11-ui-spec-lock.md>)（AI 唯一合法值域）
- [任务卡协议](<../project/ai-task-card-protocol.md>)（防 AI 自由发挥的执行标准）
- [证据截图目录](<evidence-ui/>)（6 张真机审计图副本）

## 操作速查

- 新增章节：创建故事新次版本 → 添加 episode → 更新 meta/changelog/INDEX。
- 修改剧情：创建新修订或次版本 → 写 changelog/diff → 更新 INDEX。
- 整体换故事：创建新故事 ID 和 v0.1 → 编写 migration-map → 旧故事标记 superseded。
- 查询版本：按故事 ID、版本号、标签、compatible_with 查询。
- 删除：不物理删除，改为 archived 或 superseded。
