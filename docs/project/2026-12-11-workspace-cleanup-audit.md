---
title: 工作区清理审计与瘦身清单
status: accepted
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: 2026-12-11 四个项目目录的只读盘点、Git 状态核对、引用检索与自动测试
tags: [cleanup, audit, workspace, mvp, storage]
---

# 工作区清理审计与瘦身清单

> **执行状态：A 批已按用户确认执行并释放 1.639 GiB；B 批未执行。** 清理后 162/162 自动测试、两个工作区 validator、架构检查和 Cocos 兼容检查均通过。UI 规格检查仍保留一处清理前已存在的表外颜色问题。
>
> 审计时间：2026-12-11。当前实际开发主线为 `D:/ccproject/douyin-minigame-competition-mvp` 的 `feature/mvp-framework`，最新候选为 `v0.1.0-rc.27-asset-runtime-audit`。

## 1. 结论

1. **没有发现大规模无用代码。** MVP 运行时与测试共 29 个 TypeScript 文件，其中 28 个可从运行入口到达，另 1 个 `core/content-validation.ts` 虽不进入运行时，但被自动测试直接使用，不能删除。
2. **空间膨胀主要来自临时浏览器数据、Cocos 生成缓存、历史验收临时目录和备份，不是游戏源码。**
3. **备份和旧构建暂时不能按无用文件处理。** MVP 工作树有 10,983 个未提交文件变化，主项目有 807 个未提交文件变化；旧构建可能是这些工作的重要快照。
4. 建议先执行低风险的 A 批清理，预计释放约 **1.64 GiB**；如用户确认，可再执行 B 批历史临时资料清理，预计再释放约 **0.27 GiB**。
5. `douyin-minigame-contest-mvp` 只有一个空 `tests` 目录，没有文件，可确认为误建空目录。

## 2. 四个目录现状

| 目录 | 体积 | 主要用途 | 判断 |
|---|---:|---|---|
| `douyin-minigame-competition` | 951.95 MiB | 主项目、规则、设计文档、稳定基线 | 保留；当前有未提交改动 |
| `douyin-minigame-competition-backups` | 4,480.67 MiB（4.38 GiB） | 20 份本地第二备份 | 保留；受 30 天保留规则约束 |
| `douyin-minigame-competition-mvp` | 2,116.57 MiB（2.07 GiB） | 当前 MVP 实际开发工作树 | 保留；当前有大量未提交改动 |
| `douyin-minigame-contest-mvp` | 0 B | 仅一个空 `tests` 目录 | 可删除空目录 |

### 主要占用来源

- MVP `_temp/`：1,521.34 MiB，其中 14 个 Chrome 临时配置目录合计 1,396.37 MiB。
- 备份目录：4.38 GiB，是单目录最大项，但属于安全资产。
- MVP 正式验收证据：233.03 MiB，属于比赛与复盘证据，不建议清理。
- MVP 历史构建：108.54 MiB；当前有未提交改动，暂不建议删除旧候选包。
- 主项目 `_temp/`：430.91 MiB，包含一次性验收克隆、Cocos 冒烟、旧素材试验和大日志。
- 主项目调研归档中的第三方克隆仓库：170.35 MiB，可重新克隆，且已被 Git 与备份脚本排除。

## 3. 代码与资源审计

### 3.1 TypeScript

- 运行入口：`game/assets/scripts/runtime/GrayboxGame.ts`。
- 脚本总数：29。
- 从运行入口可达：28。
- 唯一不可达文件：`game/assets/scripts/core/content-validation.ts`。
- 该文件被 `tests/content-save.test.mjs` 直接导入并使用，因此**不是无用代码**。

结论：当前没有证据支持“大面积删除无用代码”。真正需要谨慎处理的是少数未引用素材和生成文件。

### 3.2 已明确登记的未引用素材

`game/assets/v05/formal/b09-scene-wares/` 下 6 个 `tea-lift-*` 文件（3 个 PNG 与 3 个 `.meta`）已在 B09 验证文档和素材缺口账本中登记为未引用，合计 8,382 字节。当前茶吊仍使用 `v0.5/formal/wares/scene-order-tea-lift`，不依赖这 6 个文件。

### 3.3 重复文件

- `furnace-fire-mvp-formal-assets-2026-12-03.zip` 在主项目与 MVP 各有一份，SHA-256 均为 `e1bf049d1133d4a986d55a02e08749a913bf6453bdfc8693836823186cb4cb33`，可保留主项目副本、删除 MVP 重复副本。
- 两套字体存在 `.otf` 与 `.ttf` 同哈希副本，但 `.otf` 仍被字体子集脚本作为输入引用，暂不建议直接删除。

## 4. 清理前基线

| 检查 | 结果 | 说明 |
|---|---|---|
| MVP 自动测试 | **162/162 通过** | 使用项目规定的 `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs` |
| 架构检查 | 通过 | core / services / data 分层无违规 |
| Cocos 兼容检查 | 通过 | 未发现不支持的 Set spread 写法 |
| UI 规格检查 | **未通过** | `GrayboxView.ts:1146` 使用表外颜色 `#D97836`；为清理前已存在的问题 |
| MVP 工作区 validator | **未通过** | `docs/design/2026-12-11-ui-polish-path.md` 缺少 `updated` frontmatter；为清理前已存在的问题 |
| 主项目工作区 validator | **未通过** | 拒绝已登记的 `.agents/` 工作树目录和仅含日志的 `log/` 目录 |

上述失败项均不是本次审计造成的，清理后需单独修复或明确保留为已知问题。

## 5. A 批：建议优先执行（低风险）

| 项目 | 路径 | 体积 | 理由与影响 |
|---|---|---:|---|
| Chrome 临时配置 | MVP `_temp/` 下 14 个 `chrome-*`、`a-direction-chrome*`、`visual-direction-chrome` 目录 | 1,396.37 MiB | 浏览器临时缓存，脚本会自动重建；检查时无进程占用 |
| 大体积构建日志 | 主项目 `_temp/cocos-build-stderr-3.log` | 127.05 MiB | 一次性失败构建日志，不属于正式验收证据 |
| Cocos 生成缓存 | 主项目与 MVP 的 `game/library/`、`game/temp/`、`game/build/`、`game/profiles/` | 135.89 MiB | 可由 Cocos 重新生成；检查时 Cocos 编辑器未运行 |
| Python 字节码缓存 | 两个项目 `scripts/__pycache__/` 与 MVP `_temp/fonttools/**/__pycache__/` | 5.91 MiB | 可自动再生，不影响脚本源码 |
| 重复素材包 | MVP `builds/asset-packages/furnace-fire-mvp-formal-assets-2026-12-03.zip` | 12.78 MiB | 主项目保留完全相同副本 |
| 未引用茶吊文件 | MVP `game/assets/v05/formal/b09-scene-wares/tea-lift-*` 与对应 `.meta` | 0.008 MiB | 已登记未引用，不影响当前茶吊资源 |
| 误建空目录 | `douyin-minigame-contest-mvp/` | 0 B | 只有空 `tests` 目录，无文件 |

**A 批预计释放：1,759,505,766 字节，约 1,678.0 MiB（1.64 GiB）。**

执行后需要重新运行 162 项自动测试、架构检查、Cocos 兼容检查和两个工作区 validator。Cocos 生成缓存删除后，下次打开编辑器或构建时会重新生成。

## 6. B 批：可选执行（需用户明确确认）

| 项目 | 路径 | 体积 | 理由与影响 |
|---|---|---:|---|
| 历史验收临时克隆 | 主项目 `_temp/` 下 12 个 `restore-drill-*`、`*-check-*`、`baseline-check-*` 目录 | 107.24 MiB | 一次性验收副本；正式文档与备份中已有结论，脚本和文档未引用这些临时目录 |
| 调研第三方克隆 | 主项目 `deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/sub_reports/d4.research/repos/` | 170.35 MiB | 第三方仓库克隆，可重新获取；报告、引用和固定提交记录保留 |

**B 批预计释放：291,076,301 字节，约 277.6 MiB（0.27 GiB）。**

A+B 合计预计释放约 **1.91 GiB**。

## 7. 本轮不建议清理

1. **备份目录 4.38 GiB**：当前所有快照均在 30 天保留期内。`2026-12-10-233940` 没有完成清单，`latest.txt` 仍指向 `2026-12-09-233007`，说明最新一次备份可能中断；在新建并验证完整备份前，不应删除任何备份快照。
2. **MVP 历史构建 108.54 MiB**：当前 MVP 有大量未提交改动，旧候选包可能是重要回滚点。应先在用户授权下提交、推送并完成备份，再决定保留策略。
3. **正式验收证据 233.03 MiB**：比赛、复盘、真机与盲测需要同版本证据，不能按临时文件删除。
4. **`assets-source/` 原始素材**：项目规则要求原始素材、授权证明和来源文件只读保存。
5. **两个已登记工作树**：`.agents/worktrees/dsh-4d93b361-a6e5` 与 `douyin-minigame-competition-mvp` 均有未合并提交，不能删除。
6. **MVP `_temp/review-20261202*` 91.57 MiB**：只有 8.24 MiB 与正式证据完全同哈希，不能整目录按重复文件删除。

## 8. 规则与文档问题（非删除项）

建议单独修复：

1. 主项目 validator 未允许已登记的 `.agents/` 工作树目录，也未像 MVP validator 一样允许仅含日志的 `log/` 目录，导致主项目门禁长期误报。**已在本次清理中修复，并同步目录规范与 README。**
2. 如保留 `.agents/` 与 `log/`，应同步更新 `directory-standard.md`、`README.md` 和 validator，避免规则与实际结构不一致。**已完成。**
3. MVP `2026-12-11-ui-polish-path.md` 缺少 `updated` 字段；UI 规格检查发现一处表外颜色。**frontmatter 已补齐；表外颜色属于当前 UI 工作流问题，未混入文件清理。**

## 9. 建议执行顺序

1. 用户确认 A 批或 A+B。
2. 记录清理前哈希、体积和 Git 状态。
3. 删除批准范围内的临时文件、生成缓存和重复副本；不删除源码、正式证据、原始素材、备份与旧构建。
4. 重新运行自动测试与静态检查。
5. 更新本报告、`STATUS.md`、README 和相关索引。
6. 汇报实际释放空间、验证结果和仍保留的大目录。

## 10. 实际执行结果（2026-12-11）

- 用户确认：执行 A 批，同步修复目录校验规则；B 批不执行。
- 实际删除：65 个文件或目录。
- 实际释放：**1,759,505,766 字节，约 1,678.0 MiB（1.639 GiB）**。
- 清理后验证：162/162 自动测试通过；主项目与 MVP 工作区 validator 均通过；架构检查和 Cocos 兼容检查通过。
- 仍保留：4.38 GiB 备份、MVP 历史构建、正式验收证据、原始素材、两个已登记工作树。
- 详细证据见 [A 批清理验证记录](../validation/2026-12-11-workspace-cleanup-validation.md)。
