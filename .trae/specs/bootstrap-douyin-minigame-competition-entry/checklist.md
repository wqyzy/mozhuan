---
title: 抖音小游戏比赛参赛作品验收清单
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-01
source: furnace-fire v0.1、game-design v0.4 与当前任务板
tags: [checklist, douyin, minigame, competition, furnace-fire]
---

# Checklist

## 四大问题

- [x] Q1 技术框架与并行模型闭环
- [x] Q2 开发准备度闭环
- [x] Q3 MVP 定义闭环
- [x] Q4 跨会话治理闭环

## 规则与基线

- [x] 官方比赛口径已核验；未明确项保持 TBD
- [x] 《炉火不熄》方向已确认
- [x] furnace-fire v0.1 + game-design v0.4 draft 已建立
- [x] 核心契约、范围、假设、验收已落盘
- [x] 用户确认 v0.4 核心默认值与 P0/P1/P2 分层

## 治理

- [x] Git 本地检查点 2bf0308 与标签 baseline-2026-12-01
- [x] 干净克隆 validator 通过
- [x] D 盘第二份备份与每日自动备份
- [x] GitHub 私有远程配置并推送
- [ ] 完整恢复演练（首个可玩版本后）

## 环境与工程

- [x] Cocos Creator 3.8.8 安装、登录、编辑器冒烟
- [ ] 正式 game/ 工程初始化
- [x] bytedance-mini-game debug 空构建
- [ ] Release 包体 ≤4MB / 总包 ≤20MB
- [x] douyinide CLI、抖音编译、预览
- [ ] 真机扫码与稳定性验证
- [ ] iOS + Android 真机链路

## P0 游戏

- [ ] 5 订单 + Boss
- [ ] 4 炉具、3 改炉卡、1 羁绊
- [ ] 质量、定价、失败结算、图鉴、铺子、存档
- [ ] 灰盒与 5 人盲测

## 参赛证据

- [ ] TRAE 插件授权与连接
- [ ] 会话、截图、日志、预览/上传记录
- [ ] 截图、录屏、文案、开发过程说明

## 质量与提交

- [ ] 30 分钟稳定性与 20 次前后台切换
- [ ] 真机性能、包体、安全区、音频
- [ ] submission-checklist 全部通过
- [ ] 用户最终确认提交
