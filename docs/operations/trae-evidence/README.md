---
title: TRAE 参赛证据留痕规范
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: 官方活动页与项目参赛门禁
tags: [trae, competition, evidence, process]
---

# TRAE 参赛证据留痕规范

## 目标

证明作品主要使用 TRAE 完成，并实际使用指定插件之一。

## 目录

```text
docs/operations/trae-evidence/
  YYYY-MM-DD-任务名/
    session-summary.md
    screenshots/
    logs/
    build-or-preview/
```

## 每个任务至少保存

1. TRAE 会话摘要：用户目标、TRAE 完成的改动、验证结果。
2. 关键开发截图：代码、插件调用、编译、预览或上传。
3. 日志或构建记录：命令、退出码、产物路径。
4. 版本关联：Git 提交 SHA 与构建版本。

## 提交前检查

- 至少一款官方插件真实使用记录。
- 作品帖/视频中说明 TRAE 贡献。
- 证据与最终提交版本一致。
- 不提交密钥、Cookie、Token 或个人信息。
