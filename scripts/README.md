# 自动化脚本

- validate-workspace.ps1：检查目录、必需文档、根目录整洁度、frontmatter、链接、Git 跟踪和当前基线指针。
- backup-workspace.ps1：把仓库复制到 D 盘项目旁独立备份目录，保留 30 天；由 Windows 计划任务每天 23:30 执行。
