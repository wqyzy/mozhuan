# 自动化脚本

- start-session.ps1：会话启动一键检查（fetch/pull、validator、STATUS、未完成任务、最近提交）。
- start-day.ps1：每日开工准备（会话状态、风险、待办、构建、抖音工具、记忆）。
- end-day.ps1：每日收尾（今日提交、未提交改动、未跟踪文件、临时/日志/生成目录清理候选）。
- validate-workspace.ps1：检查目录、必需文档、根目录整洁度、frontmatter、链接、Git 跟踪和当前基线指针。
- backup-workspace.ps1：把仓库与 Mnemon 数据复制到 D 盘项目旁独立备份目录，保留 30 天；由 Windows 计划任务每天 23:30 执行。
- prepare-bytedance-build.ps1：把原生项目的正式 AppID 写入 Cocos 抖音构建产物，并检查启动文件齐全。
