---
title: 《炉火不熄》跨会话交接与继续炉火恢复指南
status: active
owner: AI
created: 2026-12-09
updated: 2026-12-14
source: 2026-12-09 视觉系统重构、素材审计、B04 适配与 rc.18 构建结果
tags: [handoff, furnace-fire, resume, status, rc-18]
---

# 《炉火不熄》跨会话交接与继续炉火恢复指南

> **2026-12-19 收口更新（优先阅读）：** `feature/mvp-framework` 已合并进主项目 `main`（合并提交 `1375255`），MVP 外部工作树 `D:/ccproject/douyin-minigame-competition-mvp` 已移除。后续开发、验证与发布全部在主项目 `D:/ccproject/douyin-minigame-competition` 的 `main` 分支进行；本文件中指向 MVP 工作树的路径均已迁入主项目同路径。最新状态以主项目 [STATUS.md](STATUS.md) 与 [收口验证记录](../validation/2026-12-19-mvp-closure-git-cleanup-validation.md) 为准。

## 1. 恢复口令

用户在新对话中发送 **“继续炉火”** 时，直接恢复本项目，不重复询问已确认的方向、授权和排期。

恢复顺序：

1. 读取本文件。
2. 读取主项目 `docs/project/STATUS.md`。
3. 读取交接文档中当前候选版本对应的适配验证文档。
4. 读取交接文档中当前候选版本的构建清单。
5. 核对主项目 `main` 的 Git 状态后，从“当前下一步”继续。

## 2. 项目与工作树

- 项目：《炉火不熄》抖音小游戏比赛作品。
- 主项目：`D:/ccproject/douyin-minigame-competition`，分支 `main`（唯一事实源）。
- MVP 历史分支：`feature/mvp-framework`（已合并进 `main`，本地与远程保留作历史记录；对应外部工作树已于 2026-12-19 移除）。
- 2026-12-19 起主项目已包含全部 MVP 成果、阶段证据与构建归档，不再是空工程；状态以主项目 [STATUS.md](STATUS.md) 为准。
- 不自行重复清理或改写历史；如需清理/迁移文件，仍按项目规则先列清单再确认。

## 3. 当前目标

完成《炉火不熄》视觉系统重构与素材生产化：

1. 保持现有核心玩法与内容基线。
2. 统一 A·精致像素视觉方向、设计 token、组件与页面模板。
3. 将 18 组素材样张逐组切片、去背景、规范化尺寸并导入 Cocos。
4. 完成真机、稳定性、5 人盲测、合规与比赛提交门禁。

## 4. 当前候选版本

- 版本：`v0.1.0-rc.28-ui-polish`。
- 引擎/平台：Cocos Creator 3.8.8 / bytedance-mini-game / Release。
- 主包：2,075,890 字节。
- 总包：14,192,515 字节。
- 测试：163/163 通过。
- TypeScript、架构、Cocos 兼容、UI 规格、Web/Release 构建、18 张关键页面截图、包体与工作区 validator 均通过。
- 真机预览：<https://t.zijieimg.com/i4FrN2f4/>。
- 构建清单：`D:/ccproject/douyin-minigame-competition-mvp/builds/v0.1.0-rc.28-ui-polish/manifest.json`。

## 5. 已完成事项

### 5.1 视觉系统

- 用户已选择 A·精致像素为主方向。
- 建立 primitive → semantic → component 三层 token。
- 建立像素面板、按钮、卡片、进度、标签、核心、余火球等组件。
- 主页、场景订单、图鉴、战斗 HUD、圆形核心、小球大砖、结算页、宝箱与装备页已完成第一轮迁移。
- 旧每日订单入口已切断；炉具铺“继续接单”进入当前场景订单。
- 战斗新增暂停/继续覆盖层。
- 建立 lg/md/sm/dock 四档按钮变体，文字按实际宽度测量，图标与文字整体居中。

### 5.2 B05 标签、纹章与状态正式适配

- 10 个批量对象加 4 个派生星级，共 42 个透明 PNG 与 42 个配对 `.meta`。
- 五档品级纹章、两套星级、未解锁/完成状态签和打法名牌已接入场景订单、订单说明、结算、宝箱装备与图鉴。
- 129/129 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张 Web 截图、Release 语法/AppID/自动化裁剪、包体与工作区 validator 通过。
- 产出 `v0.1.0-rc.19-b05-badges`；真机小尺寸清晰度与触摸热区仍待复测。
- 2026-12-14 更新：五枚品级勋章改为从原始 `batch-sheet.png` 直接复刻，高清母版保留，游戏 15 个旧切割版 PNG 已替换；253/253 测试与 31 张运行截图通过。详见 [B05 原图勋章复刻接入验证](../validation/2026-12-14-b05-source-badge-integration-validation.md)。

### 5.3 素材审计与批量样张

- 主审计：160 个可见素材/组件，16 组，每组 10 项。
- 专项补充：B17 余火球类型与特效、B18 挡板类型与特效，共 20 项。
- 合计：180 项、18 组。
- 已生成 18 张统一炉城像素风批量样张。
- B03/B06/B15 已重生成并通过复核。
- 最终审查结论：12 组可直接保留，6 组清理/简化后保留，无待重生成组。

### 5.4 B04 正式适配样例

- 11 个图标：炉火、炉钱、设置、图鉴、炉具、分享、返回、日历、地图、宝箱、纪录。
- 每个图标生成 32/64/128px 透明版本。
- 33 个 PNG 与 33 个 Cocos `.meta` 已配对。
- 新图标已接入 Cocos 并在首页、炉具铺、图鉴、设置页实际显示。
- 重玩记录/纪录使用独立纪录图标，场景宝箱使用宝箱图标，图鉴仅使用图鉴图标。

### 5.5 B07 核心器物与炉具正式适配

- 按实际对象边界校准切片：样张不是严格 5×2，小铜钟与犁铧来自第二行，额外香炉未使用。
- 五件核心器物、四件炉具与炼器核心共 30 个透明 PNG 与 30 个配对 `.meta`。
- 订单/图鉴器物、炉具铺与战斗炼器核心已接入。
- 131/131 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张 Web 截图、Release 语法/AppID/自动化裁剪、包体与工作区 validator 通过。
- 产出 `v0.1.0-rc.20-b07-wares-tools`；真机小尺寸清晰度与触摸热区仍待复测。

### 5.6 B08 场景器物 A 正式适配

- 提灯环、走马灯架、钟舌、磬槌、香炉、佛前灯台、锄头、镰刀、耙齿与水关钩共 30 个透明 PNG 与 30 个配对 `.meta`。
- 灯市街、古寺、农庄订单与订单说明已接入。
- 133/133 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、32 张 Web 截图、Release 语法/AppID/自动化裁剪、包体与工作区 validator 通过。
- 产出 `v0.1.0-rc.21-b08-scene-wares`；钟舌、走马灯架等覆盖缺口已登记到 `D:/ccproject/douyin-minigame-competition-mvp/docs/design/2026-12-10-asset-coverage-gaps.md`，最终整体补材时复核。

### 5.7 B09 场景器物 B 正式适配

- 线剪、花剪、手镜、发簪环、双喜镜、茶壶钩、钢索环、锚链、锚钩与器物通用器坯共 30 个透明 PNG 与 30 个配对 `.meta`。
- 绣坊、渡口订单与订单说明已接入，通用器坯接入未知器物回退。
- 135/135 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、34 张 Web 截图、Release 语法/AppID/自动化裁剪、包体与工作区 validator 通过。
- 产出 `v0.1.0-rc.22-b09-scene-wares`；茶吊保留原资源，未误替换；B09 映射修正前残留的未引用 `tea-lift` 文件已记入缺口账本清理候选。

### 5.8 B10 角色与顾客正式适配

- 崔掌柜、铁匠学徒、守寺人、阿露、童伯、织坊师傅、老侃、丁九、苏儿、柳仙子共 30 个透明 PNG 与 30 个配对 `.meta`。
- 五场景顾客已接入，四位扩展顾客完成资源登记并保留 P0 回退。
- 137/137 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、36 张 Web 截图、Release 语法/AppID/自动化裁剪、包体与工作区 validator 通过。
- 产出 `v0.1.0-rc.23-b10-characters`；扩展顾客尚未全部进入当前剧情页面，已记入缺口账本。

### 5.9 B12 战斗核心元素正式适配

- 余火球、老火钳挡板、五类砖块、炼器核心、小铜钟 Boss 与 Boss 护盾共 30 个透明 PNG 与 30 个配对 `.meta`。
- 砖块按碰撞格高度缩放，Boss 精灵移到战斗图形层，阶段一护盾与阶段二核心显示正常。
- 139/139 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张 Web 截图、Release 语法/AppID/自动化裁剪、包体与工作区 validator 通过。
- 产出 `v0.1.0-rc.24-b12-combat`；球种与挡板细分仍留待 B17/B18。

### 5.10 剩余 11 组统一整合

- B01/B02/B03/B06、B11/B13/B14/B15/B16、B17/B18 三路并行处理并统一接入。
- 新增 115 个逻辑素材、348 个正式 PNG；18 组素材均已有正式适配版本。
- 159/159 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张 Web 截图、Release 语法/AppID/自动化裁剪、包体与工作区 validator 通过。
- 产出 `v0.1.0-rc.25-remaining-assets`；样张固有缺口进入最终补材账本。

## 6. 当前下一步

1. 等待用户对 rc.28 做真机复测，重点检查全部 18 组素材的小尺寸清晰度、层级、触摸热区与背景对比。
2. 按最终补材账本做一次整体补材，优先处理独立战斗背景、面板 9-patch、底部坞/小动作按钮、缓时/宽板落物语义、结算顾客情节与 B16 第十格。
3. 完成真机矩阵、30 分钟稳定性、20 次前后台切换、5 人盲测、合规与 TRAE 证据链。
3. 若复测仍有问题，只基于统一按钮变体和 token 修复，不回到逐按钮硬调位置的方式。
4. 后续真机矩阵、30 分钟稳定性、20 次前后台切换、5 人盲测、合规、TRAE 证据链与提交材料仍需完成。

## 7. 关键文件

- MVP 当前状态：`D:/ccproject/douyin-minigame-competition-mvp/docs/project/STATUS.md`
- B04 适配验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-09-b04-icon-pilot-validation.md`
- B05 适配验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-09-b05-badge-assets-validation.md`
- B07 适配验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-10-b07-wares-tools-validation.md`
- B08 适配验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-10-b08-scene-wares-validation.md`
- B09 适配验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-10-b09-scene-wares-validation.md`
- B10 适配验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-10-b10-characters-validation.md`
- B12 适配验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-10-b12-combat-validation.md`
- 剩余 11 组统一整合验证：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-10-remaining-assets-integration-validation.md`
- 素材覆盖缺口账本：`D:/ccproject/douyin-minigame-competition-mvp/docs/design/2026-12-10-asset-coverage-gaps.md`
- 160 项素材审计：`D:/ccproject/douyin-minigame-competition-mvp/docs/design/2026-12-09-asset-visual-audit.csv`
- 18 组批量计划：`D:/ccproject/douyin-minigame-competition-mvp/docs/design/2026-12-09-asset-batch-plan.md`
- 18 组样张总览：`D:/ccproject/douyin-minigame-competition-mvp/docs/design/previews/2026-12-09-asset-batches/contact-sheet.png`
- 样张审查：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-09-asset-batch-sheets-review.md`
- 球/挡板专项：`D:/ccproject/douyin-minigame-competition-mvp/docs/design/2026-12-09-ball-paddle-asset-supplement.md`
- 真机自测清单：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-09-a-direction-real-device-self-test.md`
- 5 人盲测指南：`D:/ccproject/douyin-minigame-competition-mvp/docs/validation/2026-12-09-a-direction-blind-test-guide.md`

## 8. 重要约束

- 用户是零基础，汇报使用普通人能听懂的中文，先结论后影响和下一步。
- 每轮任务优化并通过构建/验证后，必须交付新的真机体验二维码；不得用旧二维码代替新候选版本。
- 素材覆盖缺口先记账，不临时打断逐组推进；所有计划组完成后做一次整体补材。
- 团队协作未开启，不启动子代理或工作流。
- 不自动提交或推送 Git；重要节点由用户单独授权。
- 不自动删除或迁移文件；清理只列清单交用户确认。
- Cocos 场景、Prefab、动画和 `.meta` 保持单写入者。
- Windows 工具参数路径统一使用正斜杠。
- 比赛截止为 2026-12-20，具体时区仍为 TBD。
- 当前版本不能表述为“可上线/可提交”，真机、稳定性、盲测、合规与证据链仍是独立门禁。
