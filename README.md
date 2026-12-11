# 抖音小游戏比赛项目

> 状态：**四大问题已全部闭环，项目进入开发执行期。** 当前基线为 furnace-fire v0.1 + game-design v0.4 active；Cocos 正式工程、构建、抖音 CLI/编译/预览与首次真机启动均已通过。
> 目标：从零基础开始，由 AI 执行，完成一款可参加抖音小游戏比赛的可运行、可验证、可提交作品。
>
> **2026-12-09 交接：** 最新候选 `v0.1.0-rc.27-asset-runtime-audit` 位于 MVP 工作树。新对话发送 **“继续炉火”** 后，先读 [跨会话交接与恢复指南](<docs/project/2026-12-09-furnace-fire-handoff.md>)。
>
> **2026-12-11 清理：** 已按用户确认完成 A 批工作区瘦身，释放 1.639 GiB；162/162 自动测试和两个工作区 validator 通过。备份、旧构建、正式证据与原始素材保留。详见 [清理审计](<docs/project/2026-12-11-workspace-cleanup-audit.md>) 与 [清理验证](<docs/validation/2026-12-11-workspace-cleanup-validation.md>)。
>
> **2026-12-11 归档审计：** 发现正式文件未提交、近期构建归档不完整、设计版本包缺失、索引与台账落后等问题；本轮只盘点，未移动或删除文件。详见 [归档合规审计](<docs/project/2026-12-11-archive-compliance-audit.md>)。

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
- [x] 按版本规则创建 furnace-fire v0.1、migration-map 与 game-design v0.4 active
- [x] 展开 GDD 级细节（订单、质量、定价、炉具、羁绊、失败结算、数据契约）
- [x] 完成文本资产卷二：P0 成品、33 张订单、JSON 导出与自动校验
- [x] 锁定并安装 Cocos Creator 3.8.8，完成编辑器冒烟
- [x] 用户确认 v0.4 核心默认值
- [x] 初始化正式 Cocos 工程并完成抖音空构建
- [x] 打通抖音 CLI、模拟器编译、预览与首次真机启动
- [x] 四大问题全部闭环
- [ ] 完成 Cocos 最小可玩版本
- [ ] 抖音构建、真机与合规验证
- [ ] 提交材料与最终打包

> 2026-12-01 进展：四大问题已闭环；GitHub main、WIP 分支与标签已推送；D 盘备份与恢复演练通过。接手开发请先读 [开发者上手指南与每日工作流](<docs/project/developer-onboarding.md>)。
>
> 2026-12-03 正式素材：按 MVP 待补充清单完成“炉城·明亮田园像素风”正式素材批次，19 个视觉 ID 全部产出，92 个逻辑单位、103 个登记文件；专项验收 0 错误、0 警告，已同步 MVP 工作树，尚未导入 Cocos。入口见 [批量交付](<docs/design/2026-12-03-mvp-formal-asset-batch-delivery.md>) 与 [专项验收](<docs/validation/2026-12-03-mvp-formal-assets-validation.md>)。

## AI 第一次会话先读

1. [AGENTS.md](<AGENTS.md>)
2. [项目当前状态](<docs/project/STATUS.md>)
3. [比赛简报](<docs/project/competition-brief.md>)
4. [资料与来源清单](<docs/research/source-manifest.md>)
5. [文档管理制度](<docs/project/document-management.md>)
6. [技术栈](<docs/project/tech-stack.md>)
7. [路线图](<docs/project/roadmap.md>)
8. [AI 默认工作流](<docs/project/workflow.md>)
9. [开发者上手指南与每日工作流](<docs/project/developer-onboarding.md>)
10. [多窗口并行开发与项目级同步规范](<docs/project/parallel-development-and-sync.md>)

## 目录导航

| 目录 | 用途 |
|---|---|
| docs/project | 比赛简报、目录规范、文档管理、技术栈、路线图、决策、风险与项目评审 |
| .agents | 已登记的工具工作树；受 external-worktrees.md 管理 |
| log | 运行日志；正式验收证据必须另存到 docs/validation |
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

当前素材主方向为 **炉城·明亮田园像素风**：16-bit/32-bit、明亮、中国古代田园 + 大城市繁华、玩具感 2.5D。已完成雪地石路、繁华城镇主背景与模块表、半间炉店铺周边与门面，输出均为 3240×4320；复用规范、提示词模板和生成脚本已沉淀，见 [像素风复用规范](<docs/design/2026-12-02-furnace-city-pixel-style-guide.md>)。P0 素材包保留并通过验收，见 [P0 素材批量交付](<docs/design/2026-12-01-p0-asset-batch-delivery.md>)。最新 MVP v0.5 的 45 项素材已按同一风格逐项生成并验收，见 [v0.5 素材批量交付](<docs/design/2026-12-02-v05-asset-batch-delivery.md>)。早期 C 方向、旧 SVG 场景升级包、淬水河埠 SVG 场景和非像素风测试样张已按用户确认删除。

基线已建立，下一步按「灰盒 → 样张 → 真机盲测 → 提交」推进：

1. 从 `feature/graybox-wip` 恢复灰盒，完成 1 个手工订单 + 1 个程序变体；
2. 验证 90 秒、质量定价、失败产出和炉具换解法；
3. 3 张首屏样张 + 5 人盲测：3 秒懂、90 秒完、愿重开、愿意换炉具；
4. 真机验收、提交材料与打包；**MVP 后按 H14 证据决定是否引入数值成长（A）**。

- 方向定稿：[《炉火不熄》玩法设计方向定稿（讨论结论）](<docs/design/analysis/2026-11-30-furnace-fire-direction.md>)
- 世界观设定集：[《炉火不熄》世界观与设定集](<docs/design/2026-11-30-furnace-fire-worldbuilding.md>)
- 文本资产规格：[《炉火不熄》游戏文本资产规格（开发用）](<docs/design/2026-11-30-furnace-fire-text-assets-spec.md>)
- 文本资产卷一：[《炉火不熄》游戏文本资产 · 卷一（实物素材）](<docs/design/2026-11-30-furnace-fire-text-assets-vol1.md>)
- 文本资产卷二：[《炉火不熄》游戏文本资产 · 卷二（P0 成品与扩展素材）](<docs/design/2026-12-01-furnace-fire-text-assets-vol2.md>)
- [MVP 正式像素素材批量交付](<docs/design/2026-12-03-mvp-formal-asset-batch-delivery.md>)
- [纯代码游戏素材与场景提示词调研](<docs/research/tech-stack/2026-12-01-code-generated-game-asset-prompts.md>)：GitHub/X 项目、提示词结构与城镇背景改进路线；补充 awesome-gamedev-agent-skills 的 create-game-assets 工作流、DSH Game Studio 的资产槽/AI 候选流程、雪景像素素材制作方式分析、像素雪景生图验证、明亮繁华田园城镇素材、半间炉店铺周边/门面、SpriteCook 可用性分析与炉城像素风复用规范。
- 剧情决策与依据：[剧情玩法深度设计与剧情决策分析](<docs/design/analysis/2026-11-30-story-gameplay-deep-design.md>)
- 细节审查：[剧情玩法细节审查与优化建议](<docs/design/analysis/2026-11-30-story-gameplay-detail-review.md>)
- 调研综合：[剧情玩法社区调研与上瘾机制综合](<docs/research/2026-11-30-community-ideas-and-addiction-research.md>)
- 汇总视图：[前期调研与设计汇总](<docs/research/2026-11-29-research-and-design-synthesis-by-trae.md>)
