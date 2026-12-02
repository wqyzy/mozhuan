---
title: 抖音小游戏比赛参赛作品从零交付任务
status: active
owner: AI
created: 2026-11-29
updated: 2026-12-01
source: furnace-fire v0.1、game-design v0.4 与 2026-12-01 四问题对账
tags: [tasks, douyin, minigame, competition, furnace-fire]
---

# Tasks

> 当前基线：furnace-fire v0.1 + game-design v0.4 active。标记完成前必须保存证据；需要用户操作或决策的事项不得由 AI 代替确认。

- [x] Task 1: 核验官方比赛规则并补全比赛简报
  - [x] 1.1: 官方名称、双轨、9 方向、截止时间、提交物、评选维度已核验
  - [x] 1.2: 未明确字段保持 TBD

- [x] Task 2: 建立 Git 本地检查点
  - [x] 2.1: 提交 2bf0308，标签 baseline-2026-12-01
  - [x] 2.2: 干净克隆 validator 通过
  - [x] 2.3: 配置 GitHub 私有远程并推送（origin: https://github.com/wqyzy/mozhuan.git）
  - [x] 2.4: D 盘第二份备份 + 每天 23:30 自动备份任务

- [x] Task 3: 建立《炉火不熄》active 基线
  - [x] 3.1: furnace-fire v0.1 + migration-map
  - [x] 3.2: game-design v0.4 核心契约、范围、机制、数据契约
  - [x] 3.3: 重写 MVP 假设与验收
  - [x] 3.4: 同步 INDEX/STATUS/决策/风险/来源

- [x] Task 4: 用户确认 v0.4 核心默认值
  - [x] 4.1: 质量公式与失败粗品 ×0.5
  - [x] 4.2: 失败仍进图鉴、90–120 秒超时
  - [x] 4.3: 改炉卡暂停 3 秒、上元灯器 4 选 1
  - [x] 4.4: P0/P1/P2 范围分层

- [x] Task 5: 初始化正式 Cocos 工程
  - [x] 5.1: 创建 game/ 2D 工程与目录分层
  - [x] 5.2: 编辑器启动、TypeScript、空场景冒烟
  - [x] 5.3: bytedance-mini-game debug/release 构建与 Release 包体复验（1.83MB）

- [ ] Task 6: 打通抖音链路
  - [x] 6.1: 修复/验证 douyinide CLI（使用 IDE 内置 resources/douyin-ide-skill/douyinide.cmd）
  - [x] 6.2: 抖音开发者工具编译与预览（窗口 3，二维码已生成）
  - [ ] 6.3: 至少 1 台 iOS + 1 台 Android 真机
  - [ ] 6.4: 生命周期、音频、安全区、包体、性能

- [ ] Task 7: 建立 TRAE 参赛证据链
  - [ ] 7.1: 确认参赛轨道、账号、插件授权
  - [ ] 7.2: 从第一天保存会话、截图、日志、预览/上传记录

- [x] Task 8A: MVP 框架与首个垂直切片
  - [x] 8A.1: 独立工作树与 feature/mvp-framework
  - [x] 8A.2: 纯 TS 内核、状态机、结算、计时、输入与碰撞契约
  - [x] 8A.3: 配置校验、存档迁移与 PlatformPort
  - [x] 8A.4: Cocos 表现层与灯钩订单完整探针（83.617 秒）
  - [x] 8A.5: 39 项测试、架构门禁、Cocos 构建与抖音编译
  - [x] 8A.7: 挡板触摸修复，Release 滑动后 X 0→280
  - [ ] 8A.6: iOS/Android 真机矩阵与 30 分钟稳定性

- [x] Task 8B: MVP 候选版补全
  - [x] 8B.1: 接单铺垫、工具选择、章节进度与结果余韵
  - [x] 8B.2: 5 订单 + 两阶段 Boss + 4 炉具 + 3/4 改炉卡 + 羁绊
  - [x] 8B.3: 炉钱经济、图鉴、存档迁移与章节完成
  - [x] 8B.4: 素材占位清单与统一替换入口
  - [x] 8B.5: 自动测试、Cocos 构建、抖音编译与模拟器全流程验证

- [x] Task 8C: 核心打砖块规则修复
  - [x] 8C.1: 多球统一扣血、0.8 秒重生与连击规则
  - [x] 8C.2: 掉落 6 砖保底、场上上限 2、10 秒寿命
  - [x] 8C.3: 增益持续时间、暂停规则与 activeBuffs 快照
  - [x] 8C.4: 全量测试、构建、抖音编译与章节回归

- [ ] Task 8D: MVP 体验升级与发布评审
  - [x] 8D.1: 白热超载签名机制与砖阵扩容
  - [x] 8D.2: 打击感、HUD、道具与 Boss 表现
  - [x] 8D.3a: 隔离综合评审与复评完成，形成必改清单
  - [x] 8D.3b: 按评审意见修改后独立终评
  - [x] 8D.4: 完成 v0.1.0-rc.4 发布候选归档
  - [ ] 8D.5: 真机矩阵、稳定性与盲测门禁

- [ ] Task 8E: v0.5 定稿设计与页面预览
  - [x] 8E.1: 核心、进度、UI 与视听草案完成
  - [ ] 8E.2: 用户确认 v0.5 定稿口径
  - [ ] 8E.3: 生成所有页面效果预览图并逐张视觉审核
  - [ ] 8E.4: 根据预览整理素材 Agent 生成清单

- [ ] Task 8: 完成灰盒
  - [ ] 8.1: 1 个手工订单 + 1 个程序变体
  - [ ] 8.2: 验证 90 秒、质量定价、失败产出、炉具换解法
  - [ ] 8.3: 3 张首屏样张 + 5 人盲测

- [ ] Task 9: 完成 P0 内容
  - [ ] 9.1: 5 订单 + Boss
  - [ ] 9.2: 4 炉具、3 改炉卡、1 羁绊
  - [ ] 9.3: 铺子、结算、图鉴、本地存档

- [ ] Task 10: P1 扩展（时间允许）
  - [ ] 10.1: 每日种子关
  - [ ] 10.2: 无尽前 10 关

- [ ] Task 11: 美术音频与提交材料
  - [ ] 11.1: 代码绘制视觉与合成音频
  - [ ] 11.2: 截图、录屏、文案、TRAE 实践过程

- [ ] Task 12: 真机、性能与盲测
  - [ ] 12.1: 30 分钟稳定性、20 次前后台切换
  - [ ] 12.2: 5 人盲测与回归

- [ ] Task 13: 冻结与提交
  - [ ] 13.1: RC 冻结、校验和、同版本归档
  - [ ] 13.2: 通过 submission-checklist 并由用户最终提交

# Task Dependencies

- Task 4、5、6、7 在 Task 3 后并行。
- Task 8A 依赖 Task 4、5；Task 8 依赖 Task 8A。
- Task 9 依赖 Task 8。
- Task 10 依赖 Task 9，且可被降级。
- Task 11 可与 Task 9 部分并行。
- Task 12 依赖 Task 9、11。
- Task 13 依赖 Task 6、7、12。
