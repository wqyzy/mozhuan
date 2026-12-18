# 终稿审查报告
> 审查依据：sn-deep-research agents/review.md
> 审查日期：2026-12-05
> 交付格式：report+decision-pack

---

## 审查结论

**VERDICT: pass**

---

## 问题清单

### 硬伤

_无。_

---

### 改进建议

1. **[d5.c24]** mikesimb_fork_readme 作为 d5.c24 三条 evidence 之一，性质为社区 fork README（secondary），与主仓库 daxianlee_main_readme（primary）并列。终稿渲染时建议在脚注中明确标注该条来源为社区 fork 非主仓库 README，避免读者将 fork 的工具数表述误读为主仓库原文。d5.review-postsupplement.md 已列为改进建议（非硬伤）。

2. **[u1.e1 / 引用路由]** stitched.md u1 e1 单元格引用 [^dailyaigames_capybara_2026] 支撑PS1风格渲染判断，但该 source_id 在 u1.e1 的 evidence_subset 中未被直接列出（实际属于 d1.c5 / u3.e1 的 reference_only）。建议终稿渲染时确认该跨单元引用是有意设计，或补充路由依据。

---

## 审查说明

### 整体判定依据

1. 子报告审查：d1-d5 review-postsupplement.md 均已通过 VERDICT=pass，所有旧硬伤（20+项）全部关闭，无新增硬伤。
2. 证据边界：stitched.md 所有 factual claim 均可追溯至 evidence.json 合法 source_id，无 claim-id 泄漏，无新事实引入。
3. 引用合规：stitched.md [^source_id] 格式全部对应合法 source_id；无参考文献章或脚注定义，符合 F4 条款。
4. 组织合同：outline.json 规定的 paradigm/primary_unit_type/supporting_types/opening_summary/toc/numbered_headings 均被正确兑现，三 content units 顺序不变。
5. 冲突呈现：4 组 conflicts 和 5 个 gaps 在 u2 callout 中完整呈现，未被平滑为无条件结论。
6. L0 与 findings：L0_draft.headline 和 5 条 key_findings 均有 claim 支撑，无超出正文强度的概括。

### 改进建议影响评估

- 建议1（d5.c24 fork标注）：不影响事实准确性，仅涉及引用透明度。建议在 report.md 渲染阶段为 mikesimb_fork_readme 来源增加脚注说明。
- 建议2（u1.e1 引用路由）：不影响事实准确性，建议终稿渲染时确认跨单元引用是有意设计。

两项均为改进建议级别，不触发 revise。


---

## 核验记录

### 子报告审查状态汇总

| 维度 | 审查文件 | VERDICT | 旧硬伤 | 新增 |
|------|----------|---------|--------|------|
| d1 | d1.review-postsupplement.md | pass | 8/8关闭 | 无 |
| d2 | d2.review-postsupplement.md | pass | 9/9关闭 | 无 |
| d3 | d3.review-postsupplement.md | pass | 全部关闭 | 无 |
| d4 | d4.review-postsupplement.md | pass | 3/3关闭 | 无 |
| d5 | d5.review-postsupplement.md | pass | 全部关闭 | 无 |

共 20+ 项旧硬伤全部关闭，无新增硬伤。

A2正向核验URL共23条（vibe1up/itchio/markollila/aicu/flockbay/spritebrew/x_leocooout/polycube2/arxiv/appflavor/tmtpost/douyin-standards/douyin-subpackage/cocos-docs/yarnspinner/gcores/DaxianLee/mikesimb/cocos-store/csdn-rosebud/csdn-flockbay/cocos-atlas），均 verified；CSDN文章因JS混淆防护无法curl读取但quality已降级标注，GamesRadar因SSR无法读取但关键数据由primary独立支撑。


---

## 8项重点逐项审查

### 1. 项目方宣称是否写成事实

**判定：无硬伤。**

stitched.md 和 outline.json 中所有表述均来自 d1-d5 的研究 claim，不包含《炉火不熄》项目团队的内部声明或未经验证的自我宣称。

- L0 headline 订单配送+物理反馈复合循环已在Vibe Jam 2026和BALL x PIT验证：来源 d1.c1（secondary）、d2.c5（secondary），均为外部独立来源，非项目方声明。
- 预制分支+环境/机制叙事是最优叙事方案：来源 d3.c3（Hades，secondary）、d3.c4（LLM风险，secondary）。措辞为研究者推断，stitched 在 u1 矩阵行和 u3 e2 问答中均有证据边界标注（抖音小游戏无后端、4MB限制），未将推断包装为事实。
- AI像素资产生成450-1080x加速：来源 d4.c11（SEELE自述博客，tertiary）。stitched 表注已注明B级证据。
- Cocos 3.8+ MCP接入路径：来源 d5.c8（primary GitHub API data）。d5.w4 明确区分主仓库/fork/Cocos Store/官方构建管线。
- 平台营销宣称与实际运行时差距：来源 d5.c16（Rosebud实测）/c17（Flockbay黑屏）/c18（Pillowfort格式未公开），措辞明确区分营销宣称与实际运行。

**结论**：stitched 所有论断均为研究者基于外部证据的推断；项目方宣称不构成任何 factual claim 的主证据；证据边界与不确定性标注完整。

---

### 2. Jam曝光是否当留存

**判定：无硬伤，两类指标正确区分。**

stitched 中 Jam 参与数据与留存数据出现在不同语境，未发生指标混淆：

- Vibe Jam 2026（945款参赛）：赛事曝光指标，作为订单配送主题在顶级赛事中的吸引力证据。
- BALL x PIT（5天30万份）：商业成功案例，未等同于《炉火不熄》留存预测。
- D1留存1/3：来自 d2.c24（ATTN Economy，secondary），独立指标，与首局难度门槛并列于留存悖论冲突段。

潜在阅读风险（非硬伤）：核心发现1将三组数据并置在同一 bullet 点，建议终稿增加显式分隔语说明三者是独立指标。该建议不影响 verdict。

---

### 3. Pillowfort圈选标注是否越界

**判定：无硬伤，边界正确保留。**

- d1.c7：圈选编辑原始依据是 Google Blog 的 iterate on/remix，非精确交互描述。stitched 在 u1 矩阵行引用 d1.c7 时表述为 Pillowfort与SpriteBrew分别锁定在原型/像素资产生成环节，未对圈选标注做具体描述，**未越界**。
- d5.c6：明确写当前snippet不足以确认具体圈选标注交互细节，显式 no_data 声明，符合 F2 条款。
- d5.c18：明确写不足以确认具体圈选标注或对话修改交互，边界保留。
- d5 perspective：d5.w2 已修正为 ZIP导出已确认但ZIP内部格式未知不构成可迁移路径，边界语序更新。

**结论**：Pillowfort 圈选标注相关表述在所有证据层均被正确边界化，无越界推断。

---

### 4. SpriteBrew迁移case/格式是否越界

**判定：无硬伤，边界正确保留。**

- d4.c1/c2：明确列出7种格式不含Cocos/抖音格式。stitched u1 e3 的 manifest.json 描述针对 sprite-gen 而非 SpriteBrew，不混淆工具边界。
- d5.c21：三个限定语完整保留 no_data 边界（不含Cocos/抖音原生格式 + 无迁移案例 + issues未完整核验）。
- d5.w7：writing_context 明确记录未见 Cocos Creator或抖音小游戏迁移经验讨论。

**结论**：SpriteBrew 格式边界和迁移 case 边界在所有层完整保留，无越界。

---

### 5. Game Agent与AI Copilot是否混淆

**判定：无硬伤，两者正确区分为独立产品。**

- d5.c20：claim 文本明确写两者不是同一产品，不能合并为同一能力。两条独立 source_id（cocos_game_agent detail/9114 / cocos_ai_copilot detail/9659），两条独立 URL，拆分彻底。
- d5.review-postsupplement.md 审查结论：拆分正确。
- stitched.md u1 e4：仅写 Cocos-MCP-Server，未提及 Game Agent 或 AI Copilot。混淆无从发生。

**结论**：evidence / review / stitched 三层均正确区分，无混淆。

---

### 6. d5.c24主仓库与fork README是否区分

**判定：无硬伤，区分正确；终稿渲染时建议显式标注 fork 来源。**

- d5.c24 evidence 链：三条 source 身份明确（daxianlee_main_repo primary / mikesimb_fork_readme secondary / cocos_store_v177 secondary），URL 不同、数据范围不同。
- d5.c24 claim 文本：显式写主仓库1516 stars...fork版本仅1 star，identity/stars/维护状态均区分。
- 终稿处理建议：在 report.md 渲染时为 fork README 来源增加脚注说明。不构成硬伤。

**结论**：主仓库与 fork 在 evidence 和 claim 层面已正确区分；终稿渲染时按改进建议补充脚注即可。

---

### 7. partial/no_data边界是否保留

**判定：完整保留，无缺口。**

**A. 表注中的 partial 标注（stitched 第24-28行）：**
- d2.c15（目标梯度效应20%数字）：标注原始JMR论文未直接复核，具体数字视为二次转述口径
- d5.c15（迁移成本排序）：标注基于引擎耦合深度推断，无实测benchmark
- d5.c24（主仓库/fork区分）：表注注明来源链

**B. 缺口-关键数据缺失（stitched 第30-72行）：** 五项缺口均明确标为无法确认

**C. 证据链中的 no_data 保留：** d2.c9/d2.c15/d4.c11/d5.w6/d5.w8 均已标注

**D. writing_context：** 22 条 availability_gap/scope_boundary/unresolved_gap 记录，无 dangling references

**结论：** partial 数据和 no_data 边界在所有层均完整保留，无缺口被自动填补。

---

### 8. 推荐方案是否仍标注待用户决策

**判定：是，所有推荐路径均标注待用户确认。**

u1 矩阵表注明确：成本/风险为研究者基于证据的推断，需用户结合团队实际能力确认。

u3 三个决策问答共 9 个待确认项：
1. 首局难度门槛与流失热点的实际数据（无法确认）
2. 目标用户在抖音小游戏语境下的D1留存基准（无法确认）
3. 虚拟支付接入状态是否已开通
4. 比赛版P0范围与赛后长线版本边界（官方评分权重未公布）
5. 赛后是否计划继续迭代
6. 团队是否有能力实现双层LLM架构（动态token窗口+规则引擎兜底）
7. 内容安全JSAPI检测延迟对单局3-5分钟节奏的实际影响
8. 是否考虑将LLM运行时部署至远程服务器

**结论：** 推荐方案在表注和决策问答两个层面均保留了明确的待用户决策标注，无研究者替用户决策的越界。

---

## 审查说明

### 整体判定依据

1. **子报告审查**：d1-d5 五个维度的 review-postsupplement.md 均已通过 VERDICT=pass，所有旧硬伤（共20+项）全部关闭，无新增硬伤。
2. **证据边界**：stitched.md 所有 factual claim 均可追溯至 evidence.json 合法 source_id，无 claim-id 泄漏，无超出 evidence 范围的新事实。
3. **引用合规**：stitched.md [^source_id] 格式全部对应合法 source_id；stitched 不含参考文献章或脚注定义，符合 F4 条款。
4. **组织合同**：outline.json 规定的 paradigm/primary_unit_type/supporting_types/opening_summary/toc/numbered_headings 均被正确兑现。
5. **冲突呈现**：4 组 conflicts 和 5 个 gaps 在 u2 callout 中完整呈现，未被平滑为无条件结论。
6. **L0 与 findings**：L0_draft.headline 和 5 条 key_findings 均有 claim 支撑，无超出正文强度的概括。

### 改进建议影响评估

- 建议1（d5.c24 fork来源标注）：不影响事实准确性，仅涉及引用透明度。建议在 report.md 渲染阶段为 mikesimb_fork_readme 来源增加脚注说明。
- 建议2（u1.e1 跨单元引用路由确认）：不影响事实准确性，建议终稿渲染时确认该引用是有意跨单元设计，或在引用说明中补充路由依据。

两项均为改进建议级别，不触发 revise。

## 改进建议关闭记录（2026-12-06）

1. **d5.c24 / mikesimb_fork_readme：已关闭。** `d5.evidence.json` 的来源标题已明确标注“社区 fork README（非主仓库；二手佐证）”，claim 文本同步说明其不作为主仓库原文；`u1.md` 与 `stitched.md` 增加来源透明度表注。
2. **u1.e1 / 引用路由：已关闭。** 复核确认 `dailyaigames_capybara_2026` 已存在于 `u1.evidence_subset.json` 的 `sources` 中，并直接支撑 `d1.c5`；`u1.md` 与 `stitched.md` 增加表注，说明与 `u3.e1` 的复用为有意设计。
