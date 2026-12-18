---
title: 2026-12-19 MVP 正式收口：阶段提交补齐、分支合并与垃圾清理验证记录
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 目标指令（整理主项目与 MVP 工作树、按阶段补齐 Git 提交并推送、清理开发过程垃圾、完成 MVP 正式收口）
tags: [validation, mvp-closure, git, cleanup, merge, worktree]
---

# 2026-12-19 MVP 正式收口验证记录

## 结论

1. **历史未提交改动已按阶段补齐 Git 提交**：MVP 工作树 `feature/mvp-framework` 补齐 78 个阶段提交（从 `origin/feature/mvp-framework` 旧位置 `3464c3d` 到阶段提交末 `03957e2`），主项目 `main` 补齐 6 个阶段提交（`4933398`–`3ba092d`）及收口记录提交 `0172485`；全部推送到 GitHub 远程，已核对 `refs/heads/main = fa4f14b`、`refs/heads/feature/mvp-framework = 03957e2`。
2. **MVP 分支已合并回主项目**：`feature/mvp-framework`（`03957e2`）以 `--no-ff` 合并进 `main`，合并提交 `1375255`；25 个冲突文件全部解决，其中 `AGENTS.md`、`assets-source/asset-register.md`、`docs/project/decision-log.md`、`docs/research/source-manifest.md`、`scripts/validate-workspace.ps1` 为人工合并（保留主分支独有规则与章节，同时保留 MVP 最新规范与内容），其余按最新事实取 MVP 版本。
3. **证据完整性修复**：合并后发现证据 README 引用的 241 个构建/测试日志因 `*.log` 被忽略而未进入主项目，已从 MVP 工作树补入并调整 `.gitignore`（`!docs/validation/evidence/**/*.log`）；为 2 篇缺 frontmatter 的评审草稿补齐 frontmatter；修复后 `scripts/validate-workspace.ps1` 通过。
4. **开发过程垃圾已清理**：按用户目标指令与清理清单删除主项目 `_temp/*`（保留 `README.md`）、`.workbuddy-ai/`、`.workbuddy/memory/`、`log/*`，并移除已完成合并的外部工作树 `D:/ccproject/douyin-minigame-competition-mvp`（约 5.5 GB，含其 `_temp`、浏览器取证缓存、Cocos 生成缓存等）。合计清理 95,250 个文件、约 6.31 GB，未涉及任何 Git 跟踪文件。清单见 [清理清单](2026-12-19-mvp-closure-cleanup-manifest.json)。
5. **收口验证全部通过**：合并后的 `main` 上运行全量自动测试 403 项 391 通过（12 项为既有基线失败，与 12-19 改前完全一致）；架构检查、UI 规格检查、Cocos 兼容检查通过；工作区 validator 通过（42 个必需目录、127 个必需文件、15 个允许根目录）。TypeScript 严格检查在移除前的 MVP 工作树（`03957e2`，与合并后主项目代码树一致）通过 `tsc exit=0`。

**边界声明**：本轮只做 Git 归档、分支合并、文件清理与收口验证，**未改游戏代码、未重新构建发布包、未上传测试通道、未生成新预览二维码、未提审、未上线**。当前可玩候选仍为 2026-12-19 第二十八轮对应的本地抖音 Release 归档（`v0.1.0` 测试通道此前仅 rc.35 上传过，本次未上传）；书法/标题参考图水印已去除但正式提交前仍需确认素材授权，真机触摸与视觉复验仍待用户完成。

## 一、提交补齐方式与边界

- 补齐前状态：主项目 `main` 停在 `7ef1398`（2026-12-11），MVP 工作树 `feature/mvp-framework` 停在 `7440e53`（2026-12-16 12:56）；主项目有约 1,000 项未提交变更，MVP 工作树有 23,310 项未提交变更（含 12-11 至 12-19 各轮修改、证据、构建归档与新增素材）。
- 阶段划分规则（可复现）：
  1. `docs/validation/<日期>-*`、`docs/validation/evidence/<目录>/`、`builds/v0.1.0-rc.*` 按对应轮次/版本归档；
  2. 其余文件按最后修改时间落入相邻轮次的验证记录时间窗口；删除项按清理清单归属到 12-14 清理或 12-16 字体去重提交；
  3. `README.md`、`AGENTS.md`、`docs/project/*`、`docs/operations/*`、索引类文档归入阶段收口提交 `03957e2`。
- 重建提交的局限：由于原工作树没有各阶段的中间快照，每个阶段提交中的共享源码/总览文档是**最终状态**，阶段内按路径和时间归组；各阶段可独立追溯的是该阶段的验证记录、证据目录、构建归档与新增素材。已在提交信息与本文中如实标明，不把重建历史当作逐轮代码快照。
- 提交时间使用该阶段验证记录时间作为作者/提交时间，保持历史时间线可读。

## 二、推送记录

- HTTPS 推送失败：两次出现 `RPC failed; curl 55 Send failure: Connection was reset`（大包 HTTPS 上传被重置，且期间 `github.com` 443 间歇不可达）。
- 解决方式：改用 GitHub SSH 443 通道（`ssh://git@ssh.github.com:443/wqyzy/mozhuan.git`，密钥已配置），按提交检查点分段推送 `feature/mvp-framework`，再推送 `main`；全部成功并执行 `git ls-remote` 核对。
- 远程最终引用（推送收口文档前）：`main = fa4f14b14019b70ca16f8e76666e3cca2c8b39f7`，`feature/mvp-framework = 03957e21dbe450dc5aace5412cf3b399e07e5c08`。
- 说明：本地 `origin` 的 fetch/push URL 仍保留 HTTPS；本轮推送使用显式 SSH URL，未改动用户远程配置。

## 三、合并冲突处理摘要

`git merge --no-ff feature/mvp-framework` 在 `main` 产生 24 个冲突文件（另有合并树统计 25 个路径差异）：

- 取 MVP 最新版本：`.gitignore`、`.trae/specs/.../tasks.md`、`README.md`、`assets-source/README.md`、`assets-source/furnace-fire/prompts/README.md`、B05 `import-report.json`、`builds/README.md`、`docs/README.md`、`docs/design/2026-12-03-mvp-formal-asset-batch-delivery.md`、`docs/design/INDEX.md`、`docs/engineering/{architecture,build-release,interface-contract}.md`、`docs/operations/douyin-preview-upload-sop.md`、`docs/project/{STATUS,risk-register}.md`、`docs/validation/2026-12-03-mvp-formal-assets-validation.md`、`docs/validation/evidence/2026-12-15-runtime-asset-trace/runtime-asset-trace-v2.json`、`scripts/generate-mvp-formal-assets.py`。
- 人工合并：
  - `AGENTS.md`：保留主分支 12-01 至 12-16 的沟通规则、每日触发语、按钮边框规则与上传 SOP 规则，并追加 MVP 分支第 12 节 UI 强制约束与 18 条用户反馈检查项。
  - `assets-source/asset-register.md`：以主分支 A001–A032 台账为主体，追加 MVP 新增的 `TITLE-REF2-20261218`、`CALLOGRAPHY-20261219` 两行。
  - `docs/project/decision-log.md`：以 MVP 版本为主体，补回主分支独有的 32 个决策章节（12-01 至 12-16，如美术评审定调、B05 复刻、按钮边框规则、淘汰素材删除、测试通道 SOP 等）。
  - `docs/research/source-manifest.md`：以 MVP 版本为主体，补回主分支独有第 9、10 节来源登记。
  - `scripts/validate-workspace.ps1`：保留主分支完整必需文件清单与 `.agents` 允许目录，加入 `.stepcode` 允许目录与非 ASCII 路径的 `git ls-files --error-unmatch` 回退检查。
- 合并后补充修复（提交 `fa4f14b`）：补齐 241 个证据日志、调整 `.gitignore` 日志例外、为 `report-draft-1.md` 与 `lead-first-principles.md` 补 frontmatter。

## 四、验证结果

| 检查 | 结果 | 说明 |
| --- | --- | --- |
| 全量自动测试 | 403 项 391 通过、12 项失败 | `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs`；12 项为既有基线失败（B01–B06、B11–B16、B17–B18、palette-freeze），与 12-19 改前一致 |
| TypeScript 严格检查 | 通过（exit 0） | 在移除前的 MVP 工作树（`03957e2`，代码树与合并后一致）运行 Cocos 3.8.8 自带 tsc；主项目工作树缺少被忽略的 Cocos 生成文件 `game/temp/tsconfig.cocos.json`，未单独重跑 |
| 架构检查 | ok | `node scripts/check-architecture.mjs`，errors 0 |
| UI 规格检查 | PASS | `node scripts/check-ui-spec.mjs`，23 个必需 v3 色，6 个文件无表外色 |
| Cocos 兼容检查 | ok | `node scripts/check-cocos-compat.mjs`，ok=true |
| 工作区校验（清理前） | 仅剩 `.workbuddy-ai` 根目录 1 项 | 日志与 frontmatter 修复后其余全部通过 |
| 工作区校验（清理后） | 通过 | `ok=true`，42 个必需目录、127 个必需文件、15 个允许根目录，`checked_at 2026-12-19T06:00:54+08:00` |
| Git 状态 | 干净 | 清理后主项目工作树无未提交变更（收口文档提交后亦干净） |
| 远程同步 | 已同步 | `git ls-remote` 核对远程 `main` 与 `feature/mvp-framework` 指向本次收口提交 |

## 五、清理清单与实际结果

清理前生成清单：[2026-12-19-mvp-closure-cleanup-manifest.json](2026-12-19-mvp-closure-cleanup-manifest.json)。实际清理与清单一致：

| 清理项 | 文件数 | 体积 | 结果 |
| --- | --- | --- | --- |
| 主项目 `_temp/*`（保留 `README.md`） | 13,595 | 729.34 MB | 已删除，`_temp` 仅保留 README |
| 主项目 `.workbuddy-ai/` | 3 | 0.01 MB | 已删除（非项目目录，曾导致 validator 根目录报错） |
| 主项目 `.workbuddy/memory/` | 6 | 0.07 MB | 已删除 |
| 主项目 `log/*` | 1 | 0 MB | 已清空 |
| 外部工作树 `D:/ccproject/douyin-minigame-competition-mvp` | 81,645 | 5,584.08 MB | 已通过 `git worktree remove --force` 移除；内部含 `_temp` 3,832.25 MB、两个 chrome-profile 取证缓存 189.36 MB、`game/temp`+`game/library`+`game/build` 141.73 MB、深研临时脚本与 pycache 等 |
| **合计** | **95,250** | **6,313.50 MB** | 全部为忽略/未跟踪的开发过程文件，不涉及 Git 跟踪文件 |

保留项：`assets-source/` 原始素材与台账、`docs/validation/evidence/` 全部验证证据与日志（含本轮补入日志）、`builds/v0.1.0-rc.*` 正式构建归档、`_archive/` 已登记归档（约 5.2 MB）、`tests/`、`scripts/`、`game/` 正式工程。

- `feature/mvp-framework` 分支保留在本地与远程作为历史记录；外部工作树已移除并在 `docs/project/external-worktrees.md` 更新状态。
- 清理后主项目工作树体积约 2,638 MB（另有 `.git` 约 973 MB，包含完整阶段历史、证据与构建归档）。

## 六、未解决与边界

- 12 项既有基线测试失败尚未处理（B01–B06、B11–B16、B17–B18、palette-freeze），本轮按基线比对确认无新增回归。
- 标题参考图与书法题字原图含生成水印，已在素材处理时去除并归档原图、脚本与哈希；正式比赛提交或提审前必须由用户确认授权或替换为无水印源文件（见风险登记 R48/R64/R66/R68）。
- 抖音测试通道仅此前 rc.35（`0.1.0`）上传过；本轮未上传、未生成预览二维码、未提审、未上线，当前代码相对该测试版本的差异需在正式提交前按 SOP 重新构建/验证。
- 真机触摸、真机视觉、性能与稳定性复验仍待用户完成。
- 主项目工作树未包含被忽略的 Cocos 生成缓存，打开 Cocos 编辑器后会重新生成 `game/library`、`game/temp` 等目录，属预期行为。

## 七、证据入口

- 清理清单：[2026-12-19-mvp-closure-cleanup-manifest.json](2026-12-19-mvp-closure-cleanup-manifest.json)
- 合并提交：`1375255`（父提交 `3ba092d` 与 `03957e2`）
- 收口修正提交：`fa4f14b`
- 远程分支：`main → fa4f14b`（随后推送本收口文档的最新提交）、`feature/mvp-framework → 03957e2`
- 项目状态更新：[STATUS.md](../project/STATUS.md)、[decision-log.md](../project/decision-log.md)、[risk-register.md](../project/risk-register.md)、[external-worktrees.md](../project/external-worktrees.md)
