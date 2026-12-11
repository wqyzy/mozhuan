---
title: 项目文件归档合规审计
status: active
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: 2026-12-11 主项目与 MVP 工作树的只读盘点、Git 状态、索引/台账/构建清单核对
tags: [archive, compliance, audit, workspace, mvp]
---

# 项目文件归档合规审计

> 本审计只读检查，**未删除、移动、提交或推送任何文件**。检查范围为主项目 `D:/ccproject/douyin-minigame-competition` 与实际开发工作树 `D:/ccproject/douyin-minigame-competition-mvp`。
>
> 结论：**存在归档不合规项，但主要集中在“文件已生成却没有入库、登记或索引”，不是文件内容本身全部错误。** 最严重的是正式文件未提交 Git、近期构建归档不完整、以及状态文档声称存在的设计版本包实际缺失。

## 1. 总体判断

| 类别 | 结论 |
|---|---|
| 正式文档 frontmatter | 两个工作区 validator 均通过，未发现正式文档缺字段 |
| Cocos 资源 `.meta` 配对 | 主项目与 MVP 的 `game/assets/` 文件、目录均未发现缺 `.meta` |
| 素材批次 manifest | P0、v0.5、MVP formal、B01–B18 批次均有 manifest 与说明 |
| 自动测试 | 清理后 162/162 通过 |
| Git 归档 | **严重不合规**：大量正式文件仍未提交 |
| 构建归档 | **严重不合规**：rc.19–rc.27 只有启动文件与清单，没有完整资源包 |
| 设计版本包 | **严重不合规**：STATUS 声称 v0.6-scene-orders active，但版本包不存在 |
| 索引与台账 | **中度不合规**：验证索引、脚本索引、资产台账、来源清单、任务板明显落后 |
| 临时证据引用 | **中度不合规**：正式文档引用 `_temp/` 中被 Git 忽略的报告 |

## 2. 严重问题

### F01 正式文件大量未提交 Git

审计时 Git 未跟踪文件统计：

| 工作区 | 未跟踪总数 | 主要构成 |
|---|---:|---|
| 主项目 | 786 | assets-source 746、docs 27、scripts 10、game/content 3 |
| MVP | 10,927 | builds 7,941、game 1,400、assets-source 830、docs 618、deep-research-reports 92、scripts 32、tests 14 |

MVP 的 `.gitignore` 明确使用 `!builds/v*/` 允许版本构建进入 Git，但 7,941 个构建文件仍未提交。素材、代码、测试、验证证据和正式文档同样大量停留在未跟踪状态。

**影响：** 这些文件没有进入 Git 历史，无法通过提交追溯、审查、回滚或干净克隆恢复；不符合“重要节点提交并推送、资源与 `.meta` 成对提交”的规则。

### F02 rc.19–rc.27 构建归档不完整

| 版本范围 | 归档内容 | 判断 |
|---|---|---|
| rc.1–rc.9 | ZIP + manifest | 有完整包；manifest 内已有哈希，但无独立 `SHA256SUMS.json` |
| rc.10–rc.18 | 完整 `assets/` + 启动文件 + manifest + checksums | 基本完整 |
| rc.10-scene-orders | 完整 `assets/` + checksums，**缺 manifest** | 中间候选，元数据不完整 |
| rc.19–rc.27 | 仅 8 个启动文件、manifest、checksums；**无 `assets/`、无 ZIP** | **不是可恢复的完整构建归档** |

当前最新候选 `v0.1.0-rc.27-asset-runtime-audit` 也只有启动文件与清单，无法从该目录恢复完整抖音包。项目内未找到 rc.19–rc.27 的完整 ZIP 或完整资源目录。

**影响：** README、STATUS 和 manifest 已把候选描述为“已归档”，但实际无法恢复完整包，可能造成提交前返工或无法复盘。

### F03 v0.6-scene-orders 设计版本包缺失

MVP `docs/project/STATUS.md` 声称“已实现代码基线：game-design v0.6-scene-orders / active”，但：

- `docs/design/game-design/versions/v0.6-scene-orders/` 不存在；
- `docs/design/INDEX.md` 仍写 game-design v0.5 active；
- `docs/design/game-design/README.md` 仍写 v0.4 draft；
- `docs/design/README.md` 仍写 v0.4 draft。

**影响：** 代码已经进入场景订单制，但设计事实源没有按版本管理规则生成，后续 AI 无法判断应遵循 v0.4、v0.5 还是不存在的 v0.6。

## 3. 中高度问题

### F04 正式文档引用被忽略的临时报告

以下正式文档引用了 `_temp/` 中文件，而这些文件未被 Git 跟踪，并被 `_temp/*` 忽略：

- `docs/validation/2026-12-10-b01-b06-assets-validation.md` → `_temp/b01-b06-report.json`
- `docs/validation/2026-12-10-b11-b16-assets-validation.md` → `_temp/b11-b16-report.json`
- `docs/validation/2026-12-10-b17-b18-assets-validation.md` → `_temp/b17-b18-report.json`
- `docs/project/STATUS.md` → `_temp/farm-code-assets-preview-20261203/README.md`

**影响：** 一旦清理临时目录或换克隆，正式证据链接就会失效；这些报告也没有进入版本历史和本地第二备份。

### F05 B01–B18 素材批次未进入资产台账与来源清单

`assets-source/furnace-fire/assets/asset-batch-20261209/` 已包含 18 张批量样张、`processed/` 结果、README 与 manifest，但：

- 主项目与 MVP 的 `assets-source/asset-register.md` 均无 B01–B18 条目；
- 两个 `docs/research/source-manifest.md` 均无该批次登记；
- `assets-source/README.md` 只列出 MVP formal 批次，没有 B01–B18 入口。

**影响：** 素材来源、许可、生成方式、哈希和验收状态没有汇总到统一台账，不符合“先登记来源和许可，再导入游戏工程”的要求。

### F06 任务板未随开发进度更新

- 主项目任务板的 Task 8、Task 9 仍未勾选，但 STATUS 已显示灰盒、P0 内容和正式素材完成；
- MVP 任务板同样未勾选 Task 8、Task 9，且没有场景订单制、视觉系统、B01–B18、rc.27 和本次清理的任务记录；
- 两个任务板 `updated` 仍为 2026-12-01。

**影响：** 启动脚本打印的未完成任务与真实进度不一致，容易重复开发或漏做门禁。

### F07 来源清单哈希与归档副本不一致

MVP `docs/research/source-manifest.md` 登记 R003 的 SHA-256 为 `41f3a2e8...`，但实际归档文件 `docs/research/competitor/2026-11-29-three-opensource-projects-review.md` 的 SHA-256 为 `eb0c5695...`。主项目对应文件哈希正确。

**影响：** MVP 的“字节一致外部归档”声明不成立，需要恢复正确副本或重新登记真实哈希与修改原因。

## 4. 中低度问题

### F08 验证文档索引严重落后

- 主项目 `docs/validation/README.md` 只索引 1/14 篇验证文档；
- MVP 只索引 3/46 篇验证文档；
- 大量 P0、v0.5、场景订单、视觉系统、B01–B18 和 rc.27 验证文档没有入口。

### F09 脚本索引缺少 20 个条目

MVP `scripts/README.md` 未登记 20 个现存脚本，包括架构检查、Cocos 兼容、包体检查、UI 规格检查、P0/v0.5 导入校验、Release 校验、背景/音频优化和 B01 场景卡缩略图脚本。

### F10 文档与构建索引不一致

- MVP `docs/design/INDEX.md` 写 v0.5 active，`docs/design/README.md` 写 v0.4 draft，STATUS 写 v0.6 active；
- 主项目 `docs/README.md` 写 v0.4 draft，但 v0.4 `meta.md` 为 active；
- MVP `builds/README.md` 未登记 rc.1–rc.4 与 rc.10-scene-orders；
- 主项目与 MVP 的 `docs/README.md` 未同步多份新设计、验证和交接文档。

### F11 深度研究过程稿的 frontmatter 规则不清晰

`deep-research-reports/` 下大量过程稿没有 frontmatter；正式终稿如 `report.md`、`final-review.md`、`source-register-draft.md` 也依赖 source-manifest 登记元数据。当前规则没有明确区分“外部字节一致归档”和“项目内部研究过程稿”，容易造成执行歧义。

## 5. 已确认合规的部分

1. 两个工作区 validator 均通过。
2. 正式文档 frontmatter 未发现缺字段。
3. `game/assets/` 文件与目录 `.meta` 配对完整。
4. P0、v0.5、MVP formal、B01–B18 素材批次均有 manifest。
5. 162/162 自动测试通过。
6. 本次 A 批清理后，临时浏览器数据、Cocos 缓存和重复副本已按确认删除。

## 6. 建议修复批次

### A 批：只补文档、索引和台账，不移动文件

1. 更新任务板，补齐场景订单制、视觉系统、B01–B18、rc.27 和清理任务。
2. 更新 `docs/validation/README.md`、`scripts/README.md`、`builds/README.md`、`assets-source/README.md`。
3. 在资产台账登记 B01–B18，在 source-manifest 登记新素材、UI 规格和清理文档。
4. 修正 MVP R003 哈希不一致。
5. 明确 deep-research 过程稿的 frontmatter 豁免规则。

### B 批：补齐设计版本事实源

1. 根据现有场景订单制文档创建 `game-design v0.6-scene-orders` 版本包，或明确撤销该版本号、改用 v0.5 修订版；
2. 同步 INDEX、game-design README、design README 和 STATUS；
3. 该批次涉及设计基线变更，需用户确认后执行。

### C 批：修复证据与构建归档

1. 将 `_temp/` 中被正式文档引用的报告复制到 `docs/validation/evidence/` 或正式素材预览目录，更新链接后再由用户确认是否删除临时原件。
2. 对 rc.19–rc.27 重新构建完整包并归档；无法重建的旧版本应标记“不完整/仅元数据”，不得继续表述为可恢复归档。
3. 为 rc.10-scene-orders 补 manifest，或明确其中间候选身份并归档说明。

### D 批：Git 归档

1. 由用户授权后，分批审查并提交正式素材、代码、测试、验证证据和构建归档；
2. 提交前检查密钥、Cookie、Token 和个人信息；
3. 重要节点打标签并推送，完成备份与恢复验证。

## 7. 结论

当前项目不是“没有生成文件”，而是**生成速度远快于归档、登记和索引速度**。最优先要解决的是：

1. 把正式文件纳入 Git；
2. 补全 rc.19–rc.27 完整构建包；
3. 补建或撤销 v0.6-scene-orders 设计版本包；
4. 把临时证据转为正式归档；
5. 更新任务板、验证索引、脚本索引、资产台账和来源清单。
