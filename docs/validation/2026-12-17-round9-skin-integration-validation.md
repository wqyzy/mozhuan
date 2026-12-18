---
title: 2026-12-17 新皮肤素材接入验证记录（套装/宝箱余火纹挡板拆分与6个圆形余火球）
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户确认接入候选素材 + 实跑截图 + 抖音 Release 本地重建
tags: [validation, skins, balls, paddle, assets]
---

# 2026-12-17 新皮肤素材接入验证记录

## 结论

用户确认候选素材后已接入游戏（原文件名与 `.meta` 保持不变，新增文件补齐 `.meta` 与资源清单）：

1. **挡板拆成两套独立外观**
   - 套装奖励「余火纹」（`ember-pattern`）：A03 frame 00 换成朱红漆身 + 金色灯格纹 + 灯芯火窗 + 吊坠；图标 `paddle-skin-ember-rune-*` 同步换成新款。只由上元灯器套装解锁。
   - 宝箱道具「余火纹挡板」（新外观 id `paddle-ember-pattern`）：新增 A03 frame 05（胡桃木杆身 + 铜箍 + 余火裂纹 + 小余火窗，无吊坠无侧灯）；新增独立图标资源 `v05.paddle.chest-ember`（`paddle-chest-ember-{32,64,128}.png`）。只由拥有该道具解锁；不再与套装「余火纹」共用素材或外观。
   - 旧存档兼容：原 `paddleLook=ember-pattern` 且拥有宝箱挡板、但套装未解锁时，读档自动迁移到 `paddle-ember-pattern`；选择套装余火纹不再顺手装备宝箱挡板道具。
2. **6 个宝箱余火球统一圆形球 + 配套炫光拖尾**
   - 按原文件名替换 `formal/b17/ball-{bluestone,ember,gold,starfire,echo,undying}-{32,64,128}.png`，全部改为统一圆形轮廓，只靠配色与纹路区分（青石刻环、暖铜铜箍、鎏金流纹、星火八角星、回响声纹环、不熄熔金裂纹+火徽）。
   - 6 颗球绘制尺寸统一为 24 世界像素（核心球约 20 世界像素），碰撞体积不变。
   - 新增 `BALL_SKIN_EFFECTS`：每颗球独立的发光色、拖尾外/内色、火星色与形态（wisp / tail / ribbon / comet / ripple / flame）及长度，重写 `drawBallSkinAura / updateTrails / drawTrails`，白热状态仍保留球皮并叠白热环，精简特效时减少拖尾段数与火星。
3. **资源与工程**
   - A03 扩为 6 帧（`frame_05_余火纹挡板.png`），重建 `sprite-sheet.png`（1536×128），更新 `frames.json`、`asset-manifest.ts`（`V05_ANIMATION_FRAMES.A03` / `V05_SHEET_RECTS.A03` 长度 6、`v05.paddle.chest-ember` 路径与回退）以及 `v05/asset-manifest.json`（419 条目）。
   - 集成脚本：`scripts/integrate-skin-rework-assets.py`；候选源保留在 `assets-source/furnace-fire/assets/2026-12-17-skin-rework/`。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| TypeScript 严格检查 | `TSC_OK` |
| 全量自动测试 | 343 项 331 通过，12 项既有失败与基线一致（B01–B06、B11–B16、B17–B18、palette-freeze） |
| 定向测试 | `round4-fixes`、`round6-experience`、`p06-scene-inventory-layout`、`remaining-assets-integration`、`display-sizes` 34/34 通过 |
| 架构 / UI 规格 / Cocos 兼容 / 工作区 | 均通过 |
| Web 调试构建与实跑 | 构建通过；无头 Chrome 实跑 8 张截图，console error 0、exception 0；探针确认 A03 帧数 6、`v05.paddle.chest-ember` 与 6 个 `v05.ball.*` 全部加载成功，战斗内 `paddleLook`/球皮/拖尾段数正确 |
| 抖音 Release 本地重建 | 2284 文件、总包 16,611,484 B、主包 2,176,425 B（v05 11,145,298 B、p0 3,289,761 B），主 JS SHA-256 `2B1643DD87068555DED37B36FA6AF1AACCC51C36DBC4A458CC7171AA1450AC3C`；发布包/包体门禁通过，含 `paddle-chest-ember` 与 `frame_05_余火纹挡板`，不含自动化接口，新球皮文件哈希与源一致 |

## 实跑对照（证据目录 `docs/validation/evidence/2026-12-17-round9-skin-integration/`）

- `01-inventory-new-skin-icons.png`：宝箱装备页 6 个圆球图标各不同；挡板列显示独立图标（余火纹挡板为木铜款，不再与套装图标相同）。
- `02-codex-set-ember-preview.png`：套装奖励页预览余火纹为新朱红漆身灯格款，条件说明与按钮正常。
- `03-battle-set-ember-echo.png`：套装余火纹挡板（朱红金格带吊坠）+ 回响圆球（紫红声纹球与长尾）。
- `04-battle-chest-ember-undying.png`：宝箱余火纹挡板（木身铜箍无吊坠）+ 不熄圆球（金黑火徽与金色尾迹）。
- `05`–`08`：星火、鎏金、暖铜、青石圆球与对应拖尾实跑。
- `probe.json`：资源加载、界面文字、战斗状态与 console/exception 记录（0/0）。

## 边界

- **未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git**；抖音开发者工具需重新导入 `game/build/bytedance-mini-game`。
- 本次只拆分「余火纹」；宝箱「炉心挡板」与套装「不熄炉心」仍沿用共用外观（用户本轮未要求拆），如需拆分可下一轮处理。
- 证据：`docs/validation/evidence/2026-12-17-round9-skin-integration/README.md`。
