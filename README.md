# 抖音小游戏比赛项目

> 状态：玩法方向已改定为 **《炉火不熄》**（国风炉城经营 + 打砖块），用户已拍板「横向炉具 B 为主、数值成长 A 留到 MVP 后再评估」；方向定稿已落盘，**尚未建立对应版本包**，工程实现待启动。
> 目标：从零基础开始，由 AI 执行，完成一款可参加抖音小游戏比赛的可运行、可验证、可提交作品。

## 当前阶段

- [x] 建立项目目录与文档体系
- [x] 建立项目级 AI 工作规则
- [x] 完成前期资料作者归属与证据等级治理
- [x] 建立流量与传播设计基线
- [x] 核实官方比赛信息并提取完整 9 个创作方向
- [x] 完成前期调研与设计汇总
- [x] 完成留存与重复可玩性深度调研
- [x] 完成剧情玩法深度设计与调研（story v0.2 / game-design v0.2）
- [x] 完成剧情玩法细节审查与《炉火不熄》方向定稿
- [ ] 按版本规则创建新故事 ID、版本包与 migration-map
- [ ] 展开 GDD 级细节（订单表、质量与定价、炉具清单、羁绊清单、局外铺子流程）
- [ ] 锁定主栈版本并安装 Cocos Creator
- [ ] 完成官方 Canvas 入门原型
- [ ] 完成 Cocos 最小可玩版本
- [ ] 抖音构建、真机与合规验证
- [ ] 提交材料与最终打包

> 2026-12-01 整体审查：总判断“修改后执行”。当前方向已定但版本包未收口，Git 基线与开发环境门禁仍需优先处理；详见 [整体审查报告](<docs/project/reviews/20261201-overall-project-review/final-report.md>)。

## AI 第一次会话先读

1. [AGENTS.md](<AGENTS.md>)
2. [项目当前状态](<docs/project/STATUS.md>)
3. [比赛简报](<docs/project/competition-brief.md>)
4. [资料与来源清单](<docs/research/source-manifest.md>)
5. [文档管理制度](<docs/project/document-management.md>)
6. [技术栈](<docs/project/tech-stack.md>)
7. [路线图](<docs/project/roadmap.md>)
8. [AI 默认工作流](<docs/project/workflow.md>)

## 目录导航

| 目录 | 用途 |
|---|---|
| docs/project | 比赛简报、目录规范、文档管理、技术栈、路线图、决策、风险与项目评审 |
| docs/design | GDD、玩法、关卡、经济、UI/UX |
| docs/engineering | 架构、代码规范、构建发布、性能预算 |
| docs/validation | 测试计划、验收清单、试玩报告 |
| docs/research | 竞品、技术栈、平台、市场、比赛调研与来源 |
| deep-research-reports | 深度研究过程、证据包、终稿与引用 |
| docs/operations | 提交清单、发布记录、比赛运营 |
| docs/templates | 新文档模板 |
| game | Cocos Creator 游戏工程 |
| 魔砖 | 抖音原生空白项目与平台冒烟基线 |
| assets-source | 外部原始素材、授权证明与资产台账 |
| builds | 导出包与提交版本 |
| scripts | 工作区校验和自动化脚本 |
| tests | 引擎外自动测试与验收脚本 |
| tools | 第三方工具与本地工具说明 |
| _temp | 临时文件，不进入正式交付 |
| _archive | 用户确认后的归档内容 |

## 下一步建议

方向已定，下一步按「确认定稿 → 建版本包 → 灰盒 → 样张 → 环境 → 盲测 → 提交」推进：

1. 用户确认 [《炉火不熄》玩法设计方向定稿](<docs/design/analysis/2026-11-30-furnace-fire-direction.md>)；
2. 按 version-management「整体替换故事」流程创建新故事 ID 与 v0.1、写 migration-map，旧 story 线标 superseded；
3. 展开 GDD 级细节（订单表、质量与定价、炉具清单、羁绊清单、局外铺子流程）；
4. 纯 TS/Canvas 灰盒验证 90 秒一炉、订单差异、炉具换解法（H14）；
5. 环境门禁：Cocos 安装、抖音开发者工具/真机链路；
6. 3 张首屏样张 + 5 人盲测：3 秒懂、90 秒完、愿重开、愿意换炉具；
7. 真机验收、提交材料与打包；**MVP 后按 H14 证据决定是否引入数值成长（A）**。

- 方向定稿：[《炉火不熄》玩法设计方向定稿（讨论结论）](<docs/design/analysis/2026-11-30-furnace-fire-direction.md>)
- 世界观设定集：[《炉火不熄》世界观与设定集](<docs/design/2026-11-30-furnace-fire-worldbuilding.md>)
- 文本资产规格：[《炉火不熄》游戏文本资产规格（开发用）](<docs/design/2026-11-30-furnace-fire-text-assets-spec.md>)
- 文本资产卷一：[《炉火不熄》游戏文本资产 · 卷一（实物素材）](<docs/design/2026-11-30-furnace-fire-text-assets-vol1.md>)
- 剧情决策与依据：[剧情玩法深度设计与剧情决策分析](<docs/design/analysis/2026-11-30-story-gameplay-deep-design.md>)
- 细节审查：[剧情玩法细节审查与优化建议](<docs/design/analysis/2026-11-30-story-gameplay-detail-review.md>)
- 调研综合：[剧情玩法社区调研与上瘾机制综合](<docs/research/2026-11-30-community-ideas-and-addiction-research.md>)
- 汇总视图：[前期调研与设计汇总](<docs/research/2026-11-29-research-and-design-synthesis-by-trae.md>)
