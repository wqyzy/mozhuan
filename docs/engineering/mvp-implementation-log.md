---
title: MVP 开发记录与文件管理约定
status: active
owner: AI
created: 2026-12-01
updated: 2026-12-01
source: MVP 开发蓝图、feature/mvp-framework 工作树与当前实施进度
tags: [engineering, mvp, implementation, workflow, file-management]
---

# MVP 开发记录与文件管理约定

## 1. 独立工作树

- MVP 代码工作树：`D:/ccproject/douyin-minigame-competition-mvp`
- MVP 分支：`feature/mvp-framework`
- 起点：`feature/graybox-wip` 的 `c0329c5`
- 调研文档分支：`docs/mvp-research-20261201`，提交 `9f27b1c`
- MVP 检查点：`feature/mvp-framework` 提交 `9348f2e`，标签 `mvp-vertical-slice-v0.1`，已推送 origin
- 调研文档与 MVP 代码分开保存，后续合并由主集成者按顺序处理。

## 2. 文件所有权

| 路径 | 职责 | 写入规则 |
|---|---|---|
| `game/assets/scripts/core` | 纯 TypeScript 规则、模拟、存档 | 不依赖 Cocos/tt |
| `game/assets/scripts/data` | 订单、炉具、卡牌、文本配置 | 只放数据与 schema |
| `game/assets/scripts/services` | 平台端口与抖音/本地实现 | 唯一允许接触 tt/game 的层 |
| `game/assets/scripts/presentation` | Cocos 绘制、UI、输入适配 | 只消费 snapshot/renderState |
| `game/assets/scripts/runtime` | 组装与生命周期 | 保持薄，不写玩法规则 |
| `tests` | 引擎外自动测试 | 每个契约必须有反例 |
| `docs/engineering` | 架构与开发记录 | 不改写历史决策 |
| `docs/validation` | 验证证据 | 记录环境、步骤、结果、路径 |
| `builds` | 可提交构建 | 只存里程碑产物 |
| `_temp` | 临时文件 | 不进入正式交付 |

## 3. 当前实现策略

- 保留 `model.ts`、`geometry.ts`、`random.ts` 的纯 TS 内核。
- 将 657 行 `GrayboxGame.ts` 拆为模拟内核、Cocos View、平台服务、配置与存档。
- 首个垂直切片只做灯钩订单，但 4 炉具、3 改炉卡、落物、失败结算、计时与存档契约全部接入。
- 继续使用代码绘制与程序化音频，不新增 Prefab、场景或外部素材，保持单写入者。
- 剧本未完成部分不阻塞：文本使用稳定 ID 和占位符，后续只替换 `data/text.ts`。

## 4. 验收门禁

1. Node 核心测试与契约测试通过。
2. core 不导入 cc/tt，services 不反向依赖 presentation。
3. 失败必为粗品；NaN/负基价被拒绝或清洗。
4. 90/120 秒、Choice 3 秒、2.5 秒发球有测试。
5. 2HP 砖碰撞去重，同 seed 同输入结果一致。
6. 存档损坏可回退、旧 schema 可迁移、roundId 幂等。
7. Cocos 构建、抖音编译、预览与真机冒烟有证据。
8. 主包/总包按真实产物重新测量。

## 5. 当前进度

- [x] 建立独立工作树与分支。
- [x] 保存调研文档到独立分支。
- [x] 读完 WIP 代码与当前剧情/文本基线。
- [x] 运行现有 6 项核心测试，全部通过。
- [x] 完成纯 TS 模拟内核与契约测试。
- [x] 完成配置校验、存档与平台适配。
- [x] 完成 Cocos 表现层与运行时集成。
- [x] Node 统一测试 39/39 通过，架构门禁通过。
- [x] Cocos Debug/Release 构建与抖音编译通过。
- [x] 真实坐标点击完成铺子→订单→战斗流程。
- [x] 灯钩订单固定种子 2026-12-01，83.617 秒清完，神品 18 炉钱。
- [x] Release 主包 1,827,419 字节，低于 4MiB。
- [x] 修复挡板触摸：Cocos input 单例 + 手动坐标换算；Release 滑动后挡板 X 0→280。
- [x] 归档证据并更新验证记录。
- [ ] iOS/Android 真机矩阵、30 分钟稳定性与 5 人盲测。

## 6. 验证证据

- [MVP 垂直切片验证记录](../validation/2026-12-01-mvp-vertical-slice-validation.md)
- [证据目录](../validation/evidence/2026-12-01-mvp-vertical-slice/)

## 7. 已知边界

- 本轮不宣称已完成真机性能或完整设备矩阵。
- 不把 Node 自动探针结果替代真人试玩。
- 不直接复制无明确许可证的 GitHub 代码或素材。
- 构建产物只保留里程碑版本，临时日志放 `_temp`。

## 8. 剧情与素材使用现状

### 剧情

- 已使用：作品名《炉火不熄》、首章订单“灯钩”、顾客“崔上元”的 ID、图鉴 ID `denggou`、羁绊 ID `shangyuan-lamps`。
- 已使用文本：首屏标题、今日目标、余火 HUD、结算标题/价格/归因、铺子日常台词等稳定文本 ID。
- 尚未使用：完整章节剧情、角色小传、地点、器物志、大部分顾客台词、图鉴与羁绊长文本。
- 当前订单流程直接开打，工具选择页和接单台词尚未成为必经界面。

### 素材

- `assets-source/asset-register.md` 仍为 TBD，没有登记真实外部素材。
- `game/assets/resources` 为空，没有导入图片、字体或音频文件。
- 当前画面全部为代码绘制占位；音效为 Web Audio 程序合成，BGM 尚未接入。
- 用户正在设计的新素材尚未进入 MVP；后续需按资产台账登记来源、许可、作者和使用位置。
