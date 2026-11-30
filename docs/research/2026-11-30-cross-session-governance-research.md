---
title: 跨会话 AI 开发治理调研结果
status: active
owner: AI
created: 2026-11-30
updated: 2026-11-30
source: 后台子 Agent 对 GitHub、Cocos、抖音和 AI 协作实践的调研
tags: [research, governance, cross-session, ai-collaboration, backup, rollback]
---

# 跨会话 AI 开发治理调研结果

> 本文是项目内部 AI 调研综合，证据等级 C。来源以官方文档、官方仓库和可复现工程实践为主；具体频率和流程为项目简化建议。

## 1. 核心原则

1. 最小可逆步骤：每个任务只改变一个可验收行为，并保留快速退回上一个可用版本的能力；
2. 证据优于声明：代码存在、AI 说完成、构建成功都不等于验收完成；
3. 源文件、配置和生成物分离；
4. 同一文件、场景或预制体同一时段只允许一个写入者；
5. 自动门禁处理客观检查，人工负责趣味、范围和发布判断；
6. 上下文必须落盘；
7. 备份只有经过恢复演练才算有效；
8. 规则服务零基础用户，不引入重型流程；
9. 原型、真机、审核和提交是不同状态；
10. 外部事实保留来源、版本和检索时间。

## 2. 必须规则

1. 唯一永久规则源为 AGENTS.md，其他工具文件只做指针；
2. 每个任务开始前记录任务卡、验收标准、当前分支、工作树状态、最后良好版本和允许写入范围；
3. 同一文件、场景或预制体同一时段只有一个写入者；
4. Cocos 新增资源必须与 .meta 成对提交；移动、重命名、删除优先在编辑器内完成；
5. build、Library、temp、local、日志、缓存和敏感文件不进入普通 Git；
6. 任何“完成”必须附验证证据；
7. 崩溃和性能问题使用统一证据包；
8. 存档结构变化必须增加 schemaVersion、迁移逻辑和旧存档回归测试；
9. 密钥、Token、Cookie、个人信息和未授权素材不得进入仓库、日志或构建产物；
10. 高风险改动由非实现者独立复核；
11. 每天有实质进展后推送远程并做异位备份；发布前、引擎升级前、存档迁移前手动完整备份；
12. 每个可发布版本有语义化标签、提交 SHA、构建产物和验证记录；
13. 共享主线回滚使用 revert，不使用强制重置；回滚后重新构建并冒烟测试；
14. 比赛提交前进入冻结期，只修复阻断缺陷。

## 3. 应该规则

1. 使用单一 Backlog，所有需求、缺陷、试玩反馈和发布任务进入任务卡；
2. 采用周迭代，每周产出一个可玩构建；
3. 试玩按作者自测、3–5 人小规模测试、扩大测试三个阶段进行；
4. 建立 Cocos 命令行构建、TypeScript 检查、核心逻辑测试和包体统计的最小自动检查；
5. CI 稳定后再配置 GitHub Actions 和受保护分支；
6. 每个重要里程碑做一次干净环境恢复演练；
7. 为 AI 子 Agent 显式指定模型路线、思考档位、写入范围、交付格式和证据路径。

## 4. 可选规则

1. 大型二进制资产首次提交前评估 Git LFS；
2. 协作成熟后使用 CODEOWNERS 或等价责任人表；
3. 后期增加发布说明自动化、性能看板和试玩反馈仪表盘。

## 5. 关键工程依据

- Cocos 资源通过 UUID 引用，资源文件与 .meta 必须成对管理；
- 场景、预制体和动画属于高冲突源资产，应单写入者；
- Cocos 官方测试工程忽略 build、Library、temp、local 等生成目录；
- Cocos 命令行构建有明确退出码，但依赖资源丢失时仍可能构建成功；
- 抖音性能标准要求按设备档位记录启动、帧率、卡顿、内存和异常，并多次采样；
- GitHub 建议通过 Issue/Projects 管理 Backlog，通过 PR 集中评审和检查；
- GitHub Release 基于标签绑定精确历史点；
- revert 可保留可审计历史，优于共享主线 reset/force push；
- Codex 多 Agent 实践强调共享环境、不得覆盖他人工作、完成后关闭 Agent。

## 6. 反模式

- 多个 AI 窗口同时编辑同一 .scene/.prefab/.anim；
- 新增资源不提交 .meta；
- 复制资源时连同 .meta 一起复制；
- 把 build、Library、缓存和日志提交进 Git；
- 直接向 main 提交或随意 force push；
- AI 声称完成但没有日志、截图、录屏或测试；
- 把 Web 预览通过等同于真机、审核或提交通过；
- 性能只测一次或只记录 FPS；
- 在聊天中决定范围却没有回写任务卡；
- 一个 PR 同时改玩法、UI、音频、存档和发布配置；
- 子 Agent 自行扩大写入范围或覆盖他人文件；
- 把实现者总结当独立复核；
- 备份只放在同一块硬盘，且从未恢复演练；
- 发布前持续加新功能；
- 为个人项目引入完整 Scrum、复杂审批和庞大 CI 矩阵。

## 7. 主要来源

- [Cocos 3.8 资源 meta 规则](https://github.com/cocos/cocos-docs/blob/master/versions/3.8/zh/asset/meta.md)
- [Cocos 3.8 资源工作流](https://github.com/cocos/cocos-docs/blob/master/versions/3.8/zh/asset/asset-workflow.md)
- [Cocos 官方测试工程 .gitignore](https://github.com/cocos/cocos-test-projects/blob/v3.8.7/.gitignore)
- [Cocos 3.8 命令行发布](https://github.com/cocos/cocos-docs/blob/master/versions/3.8/zh/editor/publish/publish-in-command-line.md)
- [Cocos 3.8 发布到抖音小游戏](https://github.com/cocos/cocos-docs/blob/master/versions/3.8/zh/editor/publish/publish-bytedance-mini-game.md)
- [抖音小游戏性能评测标准](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/performance-optimization-both/performance-optimization/game-performance-standard)
- [GitHub Docs：Pull Request](https://github.com/github/docs/blob/main/content/pull-requests/get-started/about-pull-requests.md)
- [GitHub Docs：受保护分支](https://github.com/github/docs/blob/main/content/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches.md)
- [GitHub Docs：Projects 最佳实践](https://github.com/github/docs/blob/main/content/issues/planning-and-tracking-with-projects/learning-about-projects/best-practices-for-projects.md)
- [GitHub Docs：Release](https://github.com/github/docs/blob/main/content/repositories/releasing-projects-on-github/about-releases.md)
- [GitHub Docs：Revert Pull Request](https://github.com/github/docs/blob/main/content/pull-requests/how-tos/merge-and-close-pull-requests/reverting-a-pull-request.md)
- [OpenAI Codex：多 Agent 协作提示](https://github.com/openai/codex/blob/main/codex-rs/core/templates/collab/experimental_prompt.md)
- [GitHub Docs：备份与恢复](https://github.com/github/docs/blob/main/content/admin/backing-up-and-restoring-your-instance/restoring-from-a-backup.md)

## 8. 待用户确认

1. 是否使用私有远程 Git 仓库；
2. 异位备份放在本地外部磁盘、云盘还是其他位置；
3. 每日备份和里程碑备份的具体频率；
4. 是否使用短生命周期分支，还是初期先本地提交；
5. 谁负责最终集成；
6. 编辑器资产是否严格单会话串行写入；
7. 发布候选版本的命名和冻结标准；
8. 哪些高风险任务必须独立复核。
