---
title: 前期资料治理验收记录
status: accepted
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 工作区校验、哈希对账、链接检查与独立复核
tags: [validation, documentation, provenance, official-rules]
---

# 前期资料治理验收记录

## 验收范围

- 作者归属与素材来源分离；
- 官方比赛规则、9 个方向、提交物、奖励与扶持；
- source-manifest 覆盖与证据等级；
- 外部归档字节一致；
- 设计候选框架与官方方向映射；
- roadmap、tasks、checklist 和 submission-checklist 一致性；
- 文档 frontmatter、相对链接和工作区结构。

## 自动检查

| 检查 | 结果 | 证据 |
|---|---|---|
| 工作区结构与必需文件 | 通过 | scripts/validate-workspace.ps1：24 个目录、44 个必需文件 |
| 正式文档 frontmatter | 通过 | 35 份正式文档七段元数据齐全；2 份外部原始归档按规则豁免 |
| frontmatter 键集合 | 通过 | 正式文档仅使用 title/status/owner/created/updated/source/tags |
| 相对 Markdown 链接 | 通过 | 67 份 Markdown 未发现断链 |
| 外部归档 SHA-256 | 通过 | full-report、citations、review 与原始文件逐字节一致 |
| 官方 9 方向一致性 | 通过 | competition-brief、official-rules-verification、synthesis 三处完整一致 |
| 单局时长口径 | 通过 | 统一为“目标 30–60 秒、验收上限 90 秒” |
| Git diff 空白检查 | 通过 | git diff --check 退出码 0；仅有 LF/CRLF 提示 |

## 外部归档哈希

| 归档 | SHA-256 | 结果 |
|---|---|---|
| 2026-11-29-three-opensource-projects-full-report.md | b07d653289b18c4a2b185e7da3984e2f06a15590df0bf25e9bd345933f47e6a2 | 与原始报告一致 |
| 2026-11-29-three-opensource-projects-citations.json | aa6354026b96d74900c5ed064f7ec813f1f3906ab310f3732660151386353bee | 与原始引用清单一致 |
| 2026-11-29-three-opensource-projects-review.md | 41f3a2e8c165308c499917e6e205db957d6b8987cc9f92e2d43844b21b38545c | 与原始审查记录一致 |
| 2026-11-29-trae-official-9-directions.jpeg | 5408edbeb218a1140a005e061c57ec87e1dddf228f3ea0f47da5808273b46c35 | 与官方原图一致 |

## 独立复核

### 资料治理复核

- 复核路线：stepplan / step-5-preview / high；
- 首轮发现 7 项问题：manifest 覆盖、证据等级、frontmatter 键、title 标签、同源优先级、索引标签、等级自述；
- 修复后复核：全部关闭；
- 最终结果：pass，无剩余问题。

### 官方口径复核

- 复核路线：tokenrhythm / egg-alpha-004 / high；
- 首轮发现 4 项问题：单局时长、内部/投稿视频口径、扶持记录、官方提交物与项目门禁边界；
- 修复后复核：全部关闭；
- 最终结果：pass，无剩余问题。

## 保留的待核实项

- 活动二结果公布时间和更细评选细则；
- 个人/团队参赛资格；
- 活动二提报表单字段和审核周期；
- 上架所需软著、ICP、隐私材料是否影响参赛；
- AI 生成内容额外声明；
- 截止时间具体时区。

## 结论

前期资料治理达到可进入“玩法候选与 GDD”阶段的标准。后续新资料必须继续遵守作者归属、证据等级和 source-manifest 登记规则。
