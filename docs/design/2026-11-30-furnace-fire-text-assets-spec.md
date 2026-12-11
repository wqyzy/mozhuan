---
title: 《炉火不熄》游戏文本资产规格（开发用）
status: draft
owner: AI
created: 2026-11-30
updated: 2026-11-30
source: 项目内部设计；事实基线见 docs/design/2026-11-30-furnace-fire-worldbuilding.md，玩法约束见 docs/design/analysis/2026-11-30-furnace-fire-direction.md
tags: [content, text-assets, schema, localization, development, spec]
---

# 《炉火不熄》游戏文本资产规格（开发用）

> **本文回答什么**：把「文本、语言、故事类素材」变成**可被代码读取、可被验收、可被替换**的开发资产。不是世界观介绍，不是创作散文。
> **复盘结论**：[世界观与设定集](<2026-11-30-furnace-fire-worldbuilding.md>) 只提供了事实基线（谁是谁、叫什么、什么调性），**不足以支撑开发**；缺的是按触发时机枚举的显示文本。本文定义这些文本的规格，[卷一](<2026-11-30-furnace-fire-text-assets-vol1.md>) 给出首批实物。
> **本文属于内容层规格**，由 [furnace-fire v0.1](<stories/furnace-fire/versions/v0.1/meta.md>) 引用；当前执行以 [game-design v0.4](<game-design/versions/v0.4/meta.md>) 为准，替换文本时不改玩法骨架。

## 1. 层级区分（避免再次交付错层）

| 层 | 回答的问题 | 现有产物 | 消费方 |
|---|---|---|---|
| L0 事实基线 | 世界是什么、谁是谁 | [世界观与设定集](<2026-11-30-furnace-fire-worldbuilding.md>) | 创作者、美术、文案 |
| L1 资产规格 | 每条文本长什么样、怎么编号 | **本文** | 工程、文案、QA |
| L2 文本实物 | 具体每一句是什么 | [卷一](<2026-11-30-furnace-fire-text-assets-vol1.md>) + 卷二 | 代码（配置表） |
| L3 运行时 | 何时取哪条 | 事件 → id 映射表（卷二） | 玩法逻辑 |

> L0 不能跳过：它保证几百条文案里「半盏」「老钳」「炉钱」「九坊」不串味。但 L0 ≠ L2。

## 2. 资产分类与数量（按 v0.4 的 P0/P1/P2 分层）

| 类别 | prefix | P0 必交 | P1/P2 候选 | 当前覆盖 |
|---|---|---|---|---|
| 台词·局内 | `line.in.*` | 12 条短文案，无对白 | 不再增加 | 卷二全量 |
| 台词·局外 | `line.out.*` | 接单、评价、铺子、炉具、羁绊所需 | 街坊闲话、长线线索 | 卷一素材池 + 卷二 P0 成品 |
| NPC / 顾客背景 | `npc.*.bio` / `cust.*.bio` | P0 用到的 6 名 NPC、4 位顾客 | 完整 10 NPC、30 顾客 | 卷一全量，JSON 已导出 |
| 订单故事 | `order.*` | **5 张**：灯钩、灯架、灯罩托、犁铧、小铜钟 | 其余 **28 张** | 卷二 33 张全量 |
| 器物图鉴 | `codex.ware.*` | **5 件**，含四档评价 | 其余 22 件 | 卷二全量 |
| 炉具 | `item.furnace.*` | **4 件**：分光锤、错金錾、官模、风箱 | 淬水勺、双耳钳 | 卷二全量 |
| 落物 | `item.drop.*` | **4 种**：火星、淬水、炭屏、长钳 | 松炭、引火绒 | 卷二全量 |
| 改炉卡 | `card.*` | **3 张**：添炭、换水、封炉 | 请帮手、改道錾痕、抢火 | 卷二全量 |
| 羁绊 | `bond.*` | **1 个**：上元灯器（3 选 1 → 4 选 1） | 门户、秋社、岁末 | 卷二全量 |
| 建筑 / 系统 | `loc.*` / `sys.*` | 铺子、公所、錾作、炭市、废器冢、灯市街、钟楼 + 必要交互 | 总炉、每日、无尽等 | 卷二全量 |
| 机器资产 | JSON + event map | 内容包、事件映射、校验脚本 | 多语言回退 | 卷二已导出 |

> **数量修正**：订单去重后为 **33 张**，不是 34 张；小铜钟在“日常器物”和“行会大件”中重复出现，只计一次。P0 文本以“局内 ≤3 行 + 局外必要交互”为限，长背景不进入 P0 必交。

## 3. 单条资产 schema（所有类别通用）

```json
{
  "id": "line.out.cui.order.01",
  "category": "line.out",
  "trigger": "order.accept:cui_denggou",
  "speaker": "cui",
  "text": "上元给我孙女打枚灯钩吧。她今年头一回自己提灯。",
  "variants": {
    "grade_coarse": "钩弯留了錾痕，按粗品，六枚。",
    "grade_fine": "这钩身直，挂高了也好看。"
  },
  "ui": "shop_dialogue",
  "maxChars": 14,
  "skippable": true,
  "audio": "sfx_paper",
  "scope": "outside_round",
  "notes": "不进 90 秒；品级分支必填 4 档"
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | ✅ | 稳定编号，`<category>.<对象>.<用途>.<序号>`；一经落版不改名，废弃只标 `deprecated` |
| `category` | ✅ | 见 §2 prefix |
| `trigger` | ✅ | 事件名或状态；局外文案填界面事件，局内填玩法事件 |
| `speaker` | 台词必填 | NPC id 或 `null`（旁白/字幕） |
| `text` | ✅ | 正文；**一条只放一句**，分支放 `variants` |
| `variants` | 条件必填 | 品级/结局/是否首局等分支；key 用枚举，禁止在正文里写 `if` |
| `ui` | ✅ | 显示位置枚举：`title` / `shop_dialogue` / `hud` / `card` / `result` / `codex` / `share` / `toast` / `setting` |
| `maxChars` | ✅ | 字数上限，按 §4 |
| `skippable` | ✅ | 是否可跳过；跳过不丢奖励 |
| `audio` | 选填 | 音效 id，不配人声 |
| `scope` | ✅ | `outside_round` / `inside_round`；**局内条目总数硬上限 12 条** |
| `notes` | 选填 | 合规、字数、可读性约束 |

## 4. 显示与字数硬约束（来自既有 UI 规范）

| 位置 | 字号 | 上限 | 约束 |
|---|---|---|---|
| 局内首屏字幕 | 36px | **≤8 字** | 竖屏不换行；首帧可操作 |
| 局内目标行 | 36px | **≤10 字** | 「今日打：灯钩」 |
| 局内结果行 | 36px | **≤12 字** | 「灯钩 · 良品 → 入库」 |
| HUD 短标签 | 24px | ≤6 字 | 第 N 炉／余火／炉钱／品级 |
| 局外对话 | 32px | **单句 ≤14 字，同屏 ≤2 行** | 1.8 秒自动推进，可点按加速 |
| 卡片（改炉卡） | 28px | 卡名 ≤5 字 + 效果 ≤12 字 | 三卡横排，正面朝上 |
| 图鉴条目 | 28px | 短描述 ≤40 字；长文 ≤80 字 | 半盏釉面火纹为视觉主体 |
| 分享卡 | —— | 金句 ≤14 字 + 一行副文 ≤20 字 | 竖版 1080×1440 |
| 设置/合规 | 24px | 单句 ≤14 字 | 无诱导、无恐吓 |

> **局内只有 3 行固定字 + HUD**：完整台词全部在 `outside_round`。这是 [方向定稿](analysis/2026-11-30-furnace-fire-direction.md) D3「故事退到目标 + 命名 + 结果」的落地方式，也是 [细节审查](analysis/2026-11-30-story-gameplay-detail-review.md) §5.1 对「3 秒钩子」的修复前提。

## 5. 命名与 id 规则

- 对象 id 用**拼音短名**，与设定集名称一一对应：`cui`（崔婶）、`alu`（阿萝）、`laoqiao`（老锔）、`xinbo`（辛伯）、`zhupopo`（祝婆婆）、`louxiazi`（娄瞎子）、`heisan`（黑三）、`shaoxiaolu`（邵小炉）、`jixunjian`（纪巡检）、`laozu`（废器冢老卒）、`liuxiansheng`（柳先生）；`ajin`（阿烬）、`banzhan`（半盏）、`laoqian`（老钳）。
- 器物/炉具 id 用设定集器物名拼音：`denggou`、`menhuan`、`shoujing`、`lihua`、`guisuo`、`xiaotongzhong`…
- 品级枚举：`grade_coarse` / `grade_good` / `grade_fine` / `grade_divine`（粗／良／精／神）。
- 结局/分支枚举：`first_clear` / `repeat` / `fail_streak3` / `festival_*`。
- **禁止**在文本里硬写数值（价格、球速、概率）；数值走配置，文本只引用占位符 `{price}`、`{grade}`、`{n}`。

## 6. 消费方与解耦要求

```text
玩法事件 ──▶ 事件→id 映射表（卷二） ──▶ 文本配置表 ──▶ UI 渲染
                    ▲
              不反向依赖玩法逻辑
```

- 玩法代码只发事件名，不拼字符串、不写死文案；
- 换题材/换皮时只替换文本配置表 + 命名映射，**不改 gameplay 核心逻辑**（[version-management.md](<version-management.md>) §10）；
- 文本表从首版就版本化：`content_version`，与存档 schema 版本一起记录；
- 卷二必须导出 JSON（UTF-8），并用 `scripts/` 下的校验脚本检查 id 唯一、必填字段、字数上限、分支齐全。

## 7. 验收标准（可机器检查）

- [ ] 每条资产 `id` 唯一，`category` / `trigger` / `ui` / `maxChars` / `scope` 齐全；
- [ ] `inside_round` 条目 ≤12 条，且局内无任何 `speaker != null` 的对白；
- [ ] 所有 `outside_round` 台词单句 ≤14 字、同屏 ≤2 行；
- [ ] 每张订单的 `variants` 四档品级评价齐全，无空文案；
- [ ] 所有含数值的文案使用占位符，无硬编码价格/概率；
- [ ] 无真实历史人物/事件/年号、无宗教迷信、无暴力特写、无赌博/抽奖/付费/兑付/提现表述、无诱导分享、无断签惩罚（R17/R30、AGENTS §7）；
- [ ] 可跳过，跳过不丢奖励；
- [ ] 竖屏 36px 可读，深色底 + 米白字，色盲友好（形状/纹理区分，不只靠颜色）；
- [ ] JSON 可导出、可回读，替换一套测试文本后玩法无需改代码（H09）。

## 8. 内容调性（写文案时遵守）

| 项 | 要求 |
|---|---|
| 语气 | **市井口语、短、有手艺人的实在劲**；不文艺、不喊口号、不写设定集式旁白 |
| 情绪 | 窘→稳→暖；不煽情、不羞辱、不制造焦虑 |
| 视角 | 街坊说话，不是旁白讲历史；每句要么推进这一单，要么解释这一炉 |
| 金句 | **不进局内**；只出现在分享卡与图鉴，且 ≤14 字 |
| 称呼 | 「炉钱」「余火」「半盏」「老钳」「火纹」「九坊」统一，禁止同义混用 |
| 忌 | 「天下第一」「命运」「宿命」「觉醒」「充值」「抽」「概率」「限时错过」 |

## 9. 分批计划

| 批次 | 内容 | 状态 |
|---|---|---|
| 卷一 | 台词库（局外 50 + 局内 12）、10 篇 NPC 小传、30 条顾客背景、炉具/落物/改炉卡素材池、16 张订单故事、器物/建筑图鉴一句话、系统文案与埋点枚举 | 已交付，作为素材池 |
| 卷二 | 5 张 P0 订单成品、P0 器物/炉具/落物/卡牌/羁绊、剩余 17 张 P1 订单、22 件 P1 器物长文、事件→id 映射、JSON 导出 + 校验脚本、盲测提问、本地化占位 | **已交付** |
| 卷三 | 3 张首屏样张文案、录屏字幕/旁白脚本、TRAE 实践文案、提交物文案 | 随样张 |

## 10. 与既有文档的关系

- 事实基线：[世界观与设定集](<2026-11-30-furnace-fire-worldbuilding.md>)
- 方向约束：[《炉火不熄》玩法设计方向定稿](analysis/2026-11-30-furnace-fire-direction.md)
- 当前执行基线：[furnace-fire v0.1](<stories/furnace-fire/versions/v0.1/meta.md>) + [game-design v0.4](<game-design/versions/v0.4/meta.md>)；范围以 [v0.4/scope.md](<game-design/versions/v0.4/scope.md>) 为准。
- 决策/风险：[decision-log.md](../project/decision-log.md)、[risk-register.md](../project/risk-register.md) R26–R31、[mvp-hypotheses.md](<mvp-hypotheses.md>) H14。
- 本文、卷一、卷二均为内容层 `draft`，**不修改玩法规则**；机器资产位于 `game/content/text-assets/`，由 `scripts/validate-text-assets.ps1` 校验。
