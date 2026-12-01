---
title: 工程架构
status: draft
owner: AI
created: 2026-11-29
updated: 2026-11-29
source: 项目内部
tags: [engineering, architecture]
---

# 工程架构

## 当前状态

抖音原生空白项目已初始化于 `魔砖/`，包含 `project.config.json`、`game.json`、`game.js` 和 `icon.png`；AppID 已配置，项目类型为 native，竖屏。Cocos Creator 尚未安装，最终 Cocos 工程与导出目录待确定。

## 建议分层

- bootstrap：启动、平台检测、全局配置
- scenes：场景切换与场景生命周期
- gameplay：核心玩法、状态机、规则
- ui：界面、弹窗、HUD
- services：音频、存储、平台 API、广告
- data：配置表、关卡、经济参数
- common：工具、事件、对象池

## 约束

- 场景脚本不直接堆满所有逻辑。
- 平台 API 通过 service 层隔离，便于测试和替换。
- 配置数据与代码分离。
- 不在 update 中频繁创建对象或触发 GC。

## 云开发适配边界

MVP 不使用抖音云，但以下能力必须通过接口隔离，本地实现作为默认实现：

| 能力 | 本地实现 | 未来云实现 |
|---|---|---|
| 存储 | 本地存档、最高分、设置、Episode 进度 | 云存档 + 本地缓存 + 冲突合并 |
| 身份 | 匿名本地玩家 ID | 平台登录 / openid |
| 排行榜 | 本地最高分 | 服务端排行榜与防作弊 |
| 配置 | 包内配置 | 远程配置 + 包内默认值兜底 |
| 分析 | 本地事件缓冲 | 平台/云端分析上报 |

硬约束：

- gameplay、UI、场景脚本不得直接调用云 SDK 或平台 API。
- service 接口统一异步返回结果与错误，支持超时、取消、重试和离线降级。
- 存档、排行榜、配置等数据从首版开始带 `schemaVersion`，变更提供 migration。
- 云功能通过 feature flag 控制，默认关闭；不得在 MVP 中提前创建云资源。
- 未来排行榜、奖励、防作弊等敏感规则必须服务端权威，不能信任客户端。
- 客户端不得保存云密钥；密钥只放服务端或平台受保护环境。
