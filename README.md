# 抖音小游戏比赛项目

> **2026-12-16 会议优化可执行方案（active，已拍板）：** 根据用户提供的 2026-12-16 录音转写与智能纪要，对照 MVP 工作树代码逐项核对，形成 11 个工作包与 5 个开发批次。用户 17:33 已逐项拍板：品质分改为 完成度 35 + 余火 20 + 连击 25 + 火眼砖 10 + 用时 10（品级阈值 55/75/90，五项全满才 100 分）；球数硬上限 16、分光锤自身分裂仍 4 颗；落物时长累加不叠乘；炉具扩到 8 件（新增铜镜/炭夹/聚火罩/长明灯/破核锥，价格 180–1280）；改炉卡 6 张效果直写并加抽奖轮转动特效（“威力 +1”）；官模规则删除、图标复用；皮肤 5 档与套装解锁修正；过关改“清砖且击核”。入口：[会议优化可执行方案](<docs/design/2026-12-16-炉火不熄会议优化可执行方案.md>)。

> **2026-12-16 发布规则：** MVP 日常开发默认生成预览二维码；里程碑、比赛提交需要测试通道版本或用户明确要求时，按 [抖音预览与测试通道上传 SOP](<docs/operations/douyin-preview-upload-sop.md>) 上传。预览不等于上传，上传成功不等于提审或上线。

> **2026-12-15 P08 选炉具页重排、改炉卡对齐实测与渡口茶吊同风格素材（v0.1.0-rc.34-p08-layout-tea-lift，MVP 工作树）：** 按用户三张截图完成：① 选炉具页改为“订单框 → 开炉 → 炉具选择大框”，三者同宽对齐；默认不带炉具直接开炉，选了炉具后开炉按钮显示“开炉 · 炉具名”，选中行加铜橙描边与“已选”角标；② 改炉三/四选一卡片素材与文字各自固定成列并实跑确认对齐；③ 渡口“茶吊”按 B09 像素器物风格重做（32/48/64/128 四档）并替换旧平面图标，与壶钩/缆环/锚链/锚钩同系列。实跑 21/21、专项 55/55、全量 293/309（16 项既有失败，与 rc.33 基线一致）；Web 与抖音 Release 重建并归档 `builds/v0.1.0-rc.34-p08-layout-tea-lift/`（2,252 文件，主包 2,119,977 B、总包 20,497,926 B，余量 473,594 B；zip 17,053,743 B，SHA-256 `793B991A…15BFAC3`）；未生成新真机预览二维码、未提交 Git。入口：[MVP 验证记录](<../douyin-minigame-competition-mvp/docs/validation/2026-12-15-p08-layout-tea-lift-validation.md>)、[证据目录](<../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-p08-layout-tea-lift/README.md>)、[P08 选中态截图](<../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-p08-layout-tea-lift/04-p08-tool-select-split-hammer.png>)。

> **2026-12-16 三处界面修复已确认并上传抖音测试通道（v0.1.0-rc.35-sidebar-publish）：** 用户确认的三处修复（改炉三/四选一固定图文列、古寺订单逐单得分、首页四入口固定图文列）已随最新 Release 重新构建。首次上传被平台预检拦截——小游戏必接侧边栏复访能力；补充宿主支持检测、来源识别和设置页“去抖音首页侧边栏”入口后重新上传成功：版本 0.1.0，测试通道链接 https://t.zijieimg.com/i4Y7ePaf/ 。全量 299/312（13 项既有失败），定向 104/104，对齐与得分真实运行 35/35、侧边栏入口实跑 6/6，TypeScript、UI 规格、架构、Cocos 兼容、工作区与发布包校验通过；归档 rc.35（2,254 文件、zip 17,054,065 B，SHA-256 `BEF5ED8F…266E18A0`）。**本次是测试通道上传，不等于正式提交审核或公开上线，也未做新的真机复验。** 入口：[发布验证](<../douyin-minigame-competition-mvp/docs/validation/2026-12-16-publish-sidebar-validation.md>)、[上传回执](<../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-16-publish-alignment-fixes/upload-receipt.json>)。

> **2026-12-15 P08 空态返回按钮改造（MVP 工作树）：** 没有炉具时，小号“去铺子”已改为与“开炉”等宽等高的“返回”，去掉图标并返回本场景接单页。P08 专项 8/8、全量 287/300（13 项既有失败）、Web 调试构建与真实触摸验证通过；未重打抖音 Release 包、未生成新真机二维码、未提交 Git。入口：[MVP 验证记录](<../douyin-minigame-competition-mvp/docs/validation/2026-12-15-p08-return-button-validation.md>)。

> **2026-12-15 三档宝箱素材与订单结算“继续 / 返回首页”（MVP 工作树，v0.1.0-rc.30-scene-chests）：** 实际开发位于 MVP 工作树。订单页用青铜、白银、黄金各“关闭 / 打开”两张共六张像素宝箱替换原圆形图标，对应 375 / 450 / 500 场景总分，锁定压暗、可开原色、已开切打开图；成功与失败结算改为“继续 / 返回首页”，继续回本场景订单页可选其他订单或重玩本单，返回首页保持原行为。真实触摸 12/12、专项 45/45、全量 287/300（13 项既有失败）；Web/抖音 Release 重建与发布/包体校验通过（主包 2,118,042 B、总包 20,631,943 B），归档 `builds/v0.1.0-rc.30-scene-chests/`；未生成新真机预览二维码。入口：[验证记录](<../douyin-minigame-competition-mvp/docs/validation/2026-12-15-scene-chests-continue-validation.md>) 与 [截图证据](<../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-scene-chests-continue/README.md>)。

> **2026-12-15 运行时素材使用清单（实跑确认版 · 唯一现行素材统计）：** 在 2026-12-15 13:05 的 Web 构建上真实跑完 17 个界面、25 单订单实战、29 场战斗、61 个检查点、58 张截图，把运行包内 1009 张图片逐张判定为：实跑确认在用 116、实跑未见·已登记（启动会加载）297、实跑未见·仅打包 596、未进运行包 0。每张卡片明确标注实跑结论（游戏实跑在用 / 未见·已登记 / 未见·仅打包 / 未进包），弹窗附实跑画面截图与出现位置；按 48 个来源分组展示原图、提示词与切割处理结果，并提供来源分类筛选。入口：[运行时素材使用清单（HTML，带图单文件）](<docs/design/2026-12-15-运行时素材使用清单.html>)、[生成记录](<docs/validation/2026-12-15-runtime-asset-usage-report.md>)、[原始取证与截图](<docs/validation/evidence/2026-12-15-runtime-asset-trace/>)；生成脚本见 `scripts/asset-inventory/`。旧的 12-13 图片资产清单、12-14 按界面分类素材清单与 12-14 运行时取证报告及其验证记录、脚本已按用户确认删除。

> **2026-12-14 用户 UI 素材全页面更换：** 实际开发位于 MVP 工作树；P01–P17 已按大页/订单小页分工完成接入。258/270 测试、Web/抖音 Release 构建、21 张运行截图与包体门禁通过，等待用户最终视觉确认。入口：[MVP 全页面更换验证](<../douyin-minigame-competition-mvp/docs/validation/2026-12-14-user-ui-full-rollout-validation.md>)。

> 状态：**四大问题已全部闭环，项目进入开发执行期。** 当前基线为 furnace-fire v0.1 + game-design v0.4 active；Cocos 正式工程、构建、抖音 CLI/编译/预览与首次真机启动均已通过。
> 目标：从零基础开始，由 AI 执行，完成一款可参加抖音小游戏比赛的可运行、可验证、可提交作品。
>
> **2026-12-11 交接：** 最新候选 `v0.1.0-rc.28-ui-polish` 位于 MVP 工作树。新对话发送 **“继续炉火”** 后，先读 [跨会话交接与恢复指南](<docs/project/2026-12-09-furnace-fire-handoff.md>)。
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

> **2026-12-13 美术评审 v2（已纠正对象）：** 用户指出 v1 评审对象为废弃素材。按 MVP 工作树代码引用清单核实后：满意背景 = 主界面在用的 `d03-shop`（城镇+半间炉铁匠铺），非 town-prosperous；顾客头像/徽章在用的是 b10-characters v3、badges-b05 精细像素版，art-004/017、art-002 等已废弃。结论收敛：在用素材整体协调、不返工，唯一问题是**代码绘制的 UI 层**（半透明面板/圆角橙按钮/白宋体）。风格锚点 v2.0 色板取 d03-shop 实测（青绿/暖杏/铜橙/深蓝黑）。入口（均为 v2 修订版）：[美术评审报告](<docs/design/2026-12-13-炉火不熄-美术评审报告.md>)、[美术风格提案](<docs/design/2026-12-13-炉火不熄-美术风格提案.md>)、[美术资产清单与提示词包](<docs/design/2026-12-13-炉火不熄-美术资产清单与提示词包.md>)。**v2.1 决定性发现：UI 违和根因是接线接错——精细面板/按钮 b02/b03 已存在却被闲置，游戏硬编码用了米白扁平 v3 九宫格；改接线即可（0 生图）。** 三类素材分工见 [素材补充与分工清单](<docs/design/2026-12-13-炉火不熄-素材补充与分工清单.md>)（生图清单+提示词/代码生成清单+要求/补充vs优化）。

> **2026-12-13 图片资产总盘点与废旧素材归档（历史记录）：** 当轮全项目扫描 1380 个图片文件并归档 508 个废旧素材，归档已于 2026-12-14 按用户确认永久删除，删除记录见 [删除清单](<docs/validation/2026-12-14-cleanup-delete-manifest.json>)。三类重点素材的提示词、切割关系与生成流程仍保留在 [三类重点素材生成说明](<docs/design/2026-12-13-三类重点素材生成说明.html>)。旧的图片资产清单、清理候选/核对、白名单、人物复核页及对应验证记录已由 2026-12-15 运行时素材使用清单取代并删除。

> **2026-12-14 B05 原图勋章复刻与接入：** 用户确认后续“复刻像素出图”统一按 [原图像素复刻标准](<docs/design/2026-12-14-原图像素复刻标准.md>) 执行。五枚品级勋章直接从原始 `batch-sheet.png` 提取，保留高清透明母版，并替换 MVP 游戏中的 15 个旧切割版 PNG；资源 ID 与 `.meta` 不变。B05 专项 2/2、MVP 全量 253/253、Web 构建与 31 张运行截图通过。详见 [接入与清理验证](<docs/validation/2026-12-14-b05-source-badge-integration-validation.md>)。

> **2026-12-14 淘汰素材与临时测试文件清理：** 用户确认“按清单全部删除”后，旧图片归档、B10 旧版归档、主项目与 MVP 的全部 `_temp` 内容、空 `.screenshots` 和废弃 B05 试验计划已永久删除，共 34,540 个文件、约 1.97GB；正式素材、原图母版、游戏资源和验证证据保留。精确记录见 [删除清单](<docs/validation/2026-12-14-cleanup-delete-manifest.json>)。

> **2026-12-14 像素按钮边框六变体：** 已按用户参考生成 2 种比例 × 3 种变体，共 6 张透明底像素按钮，并沉淀 [像素按钮边框规范](<docs/design/2026-12-14-像素按钮边框规范.md>)。素材位于 `assets-source/furnace-fire/ui/button-frame-variants-20261214/`，6/6 通过透明度与像素校验。

> **2026-12-14 B02/B15/B17/B12/B18 源素材清理：** B02/B15/B17 原图保留、切割处理素材废弃；B12/B18 原始与后处理素材全部废弃。共删除 341 个源素材/后处理文件，游戏内运行副本保留，当前游戏不受影响。详见 [清理清单](<docs/validation/2026-12-14-b02-b15-b17-b12-b18-cleanup-manifest.json>)。

> **2026-12-14 按游戏界面重排素材清单（已被取代）：** 当轮把运行中素材按 P01–P17 + 共享层归位为 226 项，作为静态分析底稿；现已由 2026-12-15 运行时素材使用清单（实跑确认版）取代，旧 HTML 及验证记录已按用户确认删除。现行入口见上方 2026-12-15 运行时素材使用清单。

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
