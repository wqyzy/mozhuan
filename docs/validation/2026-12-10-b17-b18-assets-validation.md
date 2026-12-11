---
title: B17/B18 余火球与挡板专项素材验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B17/B18 批量样张、专项补充清单、B12 素材流程与 Node 自动验收
tags: [validation, assets, combat, ball, paddle, b17, b18]
---

# B17/B18 余火球与挡板专项素材验证

## 主agent整合结果

B17/B18 已由主agent接入总资源清单与战斗渲染：6 球种、6 挡板、拖尾光环、护盾和完美命中特效生效；rc.25 构建、159 项测试与 30 张运行截图通过。静态样张的动画时序仍由运行时控制。

## 结论

B17/B18 的 20 个逻辑素材已完成可见对象校准、透明背景处理与 32/64/128px 三档导出。正式目录交付 60 个 PNG 与 60 个配对 Cocos .meta；新增 Node 验收 8/8 通过。B18 中文标注已在切片阶段排除，未烘入素材。

本任务只交付素材、独立资源映射与验收证据，不修改战斗渲染、总 asset-manifest 或共享状态文档。Cocos 导入、Web/Release 构建、包体与真机清晰度仍需主集成者验证；本任务未运行 Cocos 构建，未生成或上传二维码。

## 验收标准与结果

| 检查 | 结果 |
|---|---|
| 逻辑素材数量 | PASS，20/20（B17 10、B18 10） |
| 球种 / 挡板 / 特效 | PASS，6 球种、6 挡板、8 特效/状态 |
| 尺寸 | PASS，每项 32/64/128px |
| 正式 PNG / .meta | PASS，60/60 配对 |
| 透明背景 | PASS，60/60 含透明像素与可见对象 |
| 色板 | PASS，60/60 不超过 96 色 |
| Cocos 过滤 | PASS，60/60 nearest，mipfilter none |
| 源副本与正式副本 | PASS，60/60 字节一致 |
| B18 中文清理 | PASS，所有格子顶部 160px 标注区排除 |
| B17 可见映射校准 | PASS，第二行按分裂、回响、护盾、拖尾、不熄球映射 |
| 稳定 ID 与回退 | PASS，20/20 ID 唯一，回退均可在现有总清单解析 |
| Node 自动验收 | PASS，8/8，exit 0 |

复现命令：

    python scripts/process-b17-b18-assets.py
    node --test tests/b17-b18-assets.test.mjs

资源路径使用项目现有 Cocos 虚拟前缀 v0.5/formal/，磁盘目录为 game/assets/v05/formal/。Node 测试按该别名规则解析磁盘路径。

## B17 余火球类型与特效

| 资源 ID | 可见对象 | 类型 | 尺寸 | 建议渲染接入位置 |
|---|---|---|---|---|
| v05.ball.ember | 默认余火球 | 基础球 | 32/64/128 | GrayboxView 余火球精灵；保留白热叠加 |
| v05.ball.bluestone | 青石余火 | 球种·普通 | 32/64/128 | 普通品质战斗球；青石纹理独立精灵 |
| v05.ball.gold | 流金余火 | 球种·稀有 | 32/64/128 | 稀有品质战斗球；叠加短金色拖尾 |
| v05.ball.starfire | 星火余火 | 球种·史诗 | 32/64/128 | 史诗品质战斗球；分裂时叠加分裂特效 |
| v05.ball.echo | 回响余火 | 球种·史诗 | 32/64/128 | 史诗品质战斗球；回响时叠加连击波纹 |
| v05.ball.undying | 不熄余火 | 球种·神话 | 32/64/128 | 神话品质战斗球；首次护盾独立叠加 |
| v05.fx.split | 首次分裂特效 | 特效 | 32/64/128 | 球体分裂事件的一次性爆发层 |
| v05.fx.echo-combo | 回响连击特效 | 特效 | 32/64/128 | 回响连击事件的环形波纹层 |
| v05.fx.first-shield | 首次护盾特效 | 特效 | 32/64/128 | 不熄余火首次护盾状态层 |
| v05.fx.ball-trail-aura | 球种拖尾与光环 | 特效 | 32/64/128 | 球体后方拖尾/光环层，不参与碰撞 |

### 映射校准记录

提示词把“不熄余火”列为第二行第一格，但样张该格可见对象是两颗球分裂。按可见对象校准后，B17 第二行从左到右为：首次分裂、回响连击、首次护盾、球种拖尾与光环、不熄余火。校准已写入处理脚本、manifest、JSON 报告和自动测试。

## B18 挡板类型与特效

| 资源 ID | 可见对象 | 类型 | 尺寸 | 建议渲染接入位置 |
|---|---|---|---|---|
| v05.paddle.wooden-tongs | 默认旧木火钳 | 基础挡板 | 32/64/128 | GrayboxView 默认挡板；保留并复测碰撞矩形 |
| v05.paddle.ember-rune | 余火纹火钳 | 挡板道具·精良 | 32/64/128 | 精良火钳道具战斗挡板 |
| v05.paddle.fire-listener | 听火火钳 | 挡板道具·稀有 | 32/64/128 | 稀有火钳道具战斗挡板；完美命中独立反馈 |
| v05.paddle.skin.ember-rune | 余火纹皮肤 | 全局皮肤 | 32/64/128 | 皮肤状态挡板；与精良道具版分开 |
| v05.paddle.skin.gold | 流金皮肤 | 全局皮肤 | 32/64/128 | 流金皮肤挡板 |
| v05.paddle.skin.undying-heart | 不熄炉心皮肤 | 全局皮肤 | 32/64/128 | 不熄炉心皮肤挡板 |
| v05.fx.paddle-perfect | 完美命中特效 | 特效 | 32/64/128 | 挡板完美命中事件的一次性印章/波纹 |
| v05.fx.paddle-shield | 护盾挡板特效 | 特效 | 32/64/128 | 挡板护盾状态的环绕层 |
| v05.fx.paddle-wide | 宽板特效 | 特效 | 32/64/128 | 宽板状态的延伸边缘层 |
| v05.fx.paddle-hit-recover | 挡板受击与回稳 | 动画状态 | 32/64/128 | 受击/回稳双状态静态稿；运行时轮换或缩放 |

### 中文标注清理

B18 每格顶部存在中文名称。处理脚本对全部 B18 格子统一从相对纵坐标 160px 开始切片，文字区域不进入背景剔除与导出流程。默认旧木火钳、听火火钳的上下分离部件，以及受击/回稳格中的两个状态均作为同一逻辑素材保留，没有因连通块分析而误删。

## 资源与证据入口

- [B17 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b17/manifest.json>)
- [B17 总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b17/contact-sheet.png>)
- [B18 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18/manifest.json>)
- [B18 总览与 32px 实尺寸](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b18/contact-sheet.png>)
- [B17 正式素材目录](<../../game/assets/v05/formal/b17/>)
- [B18 正式素材目录](<../../game/assets/v05/formal/b18/>)
- [资源映射模块](<../../game/assets/scripts/data/asset-bundles-b17-b18.ts>)
- [Node 自动验收](<../../tests/b17-b18-assets.test.mjs>)
- [JSON 报告](<../../_temp/b17-b18-report.json>)
- [处理脚本](<../../scripts/process-b17-b18-assets.py>)

## 已知缺口与边界

1. GrayboxView 与总 asset-manifest 的接入由主集成者完成；本任务未越权修改共享文件。
2. 样张是静态稿，不包含多帧动画；分裂、回响、护盾、拖尾、命中与回稳的时序仍由运行时控制。
3. B18 受击/回稳格是双状态合成静态稿，尚未拆成带时序的动画帧。
4. B18 默认挡板与听 fire 挡板为上下分离的 T 形组合；启用时需要重新目测并校准现有代码碰撞矩形。
5. B17/B18 不含页面背景，因此没有 720x1280 背景版本。
6. Cocos 实际导入、Web/Release 构建、包体增量与真机小尺寸清晰度尚未验证；Node 通过不能替代这些门禁。
7. 当前候选未提交或推送 Git，未合并 main。
