---
title: 2026-12-17 第四轮修改验证记录（改炉卡字号/球皮白热/挡板皮肤/套装锁定/加时掉落/古寺取景/宝箱弹窗）
status: active
owner: AI
created: 2026-12-17
updated: 2026-12-17
source: 用户 4 张截图与 8 项反馈；本地 Web 实跑与抖音 Release 本地构建
tags: [validation, ui, combat, skins, drops, chest]
---

# 2026-12-17 第四轮修改验证记录

## 结论

用户本轮提出的 8 项修改已全部实现并验证：类型检查通过，定向/新增测试通过，全量测试 332 项中 320 项通过、12 项为改前既有基线失败；架构、UI 规格、Cocos 兼容门禁通过；Web 调试包实跑 13 张截图，console error 0、exception 0；抖音 Release 本地重建并通过 AppID/分包/裁剪自动化/发布包/包体门禁。**未上传测试通道、未生成新预览码、未提审、未上线、未提交 Git。**

## 逐项对照

| 用户反馈 | 实现 | 验证证据 |
| --- | --- | --- |
| 图1 改炉四选一字体和图片素材不一样大 | `showChoice` 拆成固定标题/说明两个标签，四张卡统一标题 24、说明 17、图标 48；长说明自动换行，不再逐卡缩字 | `runtime-evidence.json` `choiceFourCards`：4 张卡 fontSize 全为 24 / 17，图标全 48；`02-choice-four-cards.png`；测试 `ui-alignment-scores`、`round4-fixes` |
| 球在白热状态恢复白色圆球、皮肤消失 | `drawBall` 不再用 `!hot` 屏蔽皮肤，有皮肤时白热也画 B17 精灵并额外叠亮金白热环与柔光 | `battleHotUndyingSkin`：`hot=true` 时 `ballSprites` 仍有 24×24 皮肤；`08-battle-hot-undying-skin.png` |
| 初始球没有拖尾/流光；皮肤按稀有度升级特效 | 无皮肤 tier 0：无拖尾、无光环、普通状态不画柔光；tier 1 仅很淡短尾；tier 2 起光环；tier 3 环绕火星+尾迹火星；tier 4 星屑+外环；tier 5 金色火屑+长尾（16 段） | `battleDefaultBall` trail=0；`ballSkinTiers` 3/6/9/11/11/13；`07-battle-default-ball.png`；`PixelUI.drawPixelBall` 仅白热时画外圈柔光 |
| 图2 宝箱装备挡板皮肤素材不对，参考套装奖励重新生成 | 重写 `scripts/generate-paddle-frames.py`：A03 由 3 帧扩到 5 帧（新增“听火”“玄铁”），6 个 b18 挡板图标全部从战斗同源 A02/A03 帧旋转取景重新生成 128/64/32 三档 | 逐帧/图标文件存在；build `v05/config.json` 已包含 `core/A03/frames/frame_03_听火`、`frame_04_玄铁`；`06-inventory-paddle-icons.png`；测试 `b17-b18` 基线失败与改前一致 |
| 挡板皮肤从低级到高级逐级炫酷，初级朴素 | `paddleSkinTier`：默认 0、旧木 1、余火纹 2、听火 3、玄铁 4、炉心 5；0/1 级无光效无火星，2 级微光，3 级新增青碧弧线/青色火星，4 级橙红弧线与星火，5 级双弧光、金色火舌、6 颗火星；听火/玄铁分别用 A03 新帧 index 3/4 | `paddleSkinTiers` 6 档 tier、帧 index 全部匹配；`09-battle-paddle-*.png` 4 张；`drawPaddleEmbers` 通过 tier 分支控制 |
| 套装奖励挡板皮肤未解锁也能用；未解锁要灰色、不可点击、不可使用 | 图鉴套装行：未解锁传 `disabled=true`、底图 `ticket.locked`、文字 `UI_COLOR.muted`、奖励行加“未解锁 · ”；运行时 `chooseSkin` 用 `isSkinUnlocked` 拒绝、开局 `activeSkinId()` 只给已解锁皮肤；`save.ts` 新增 `isSkinUnlocked` | `codexLockedBefore`：3 行 `ticket.locked`、`disabled=true`、文字 `[94,90,88]`、均带“未解锁”；点第一行后 `tab=sets`、`selectedSkin=default`；`selectSkin("ember-pattern")` 返回 `false`；`05-codex-locked-sets.png`；测试 `round4-fixes`、`p17-codex-layout` |
| 掉落道具增加一种：增加局内游戏时间 | 新增 `DropType` = `time`，掉落权重 11%，拾取 +10 秒（上限 30 秒），硬时限同步延长；掉落物画沙漏，颜色金色，拾取飘字“获得 加时”；HUD 剩余时间实时增加 | `timeDrop`：`timeLimitMs` / `timeRemainingMs` 均 +10000；测试 `simulation` “time drop extends the round timer and hard limit with a 30 second cap”；`10-battle-time-drop.png` |
| 核查全部掉落道具是否真的生效 | 见下表，5 种掉落均有真实逻辑与测试覆盖 | 单元测试与既有模拟测试 |
| 图3 古寺场景图太靠下，屋檐到红线位置 | 古寺卡片单独把 `artworkCropY` 由 152 调到 430，其他场景仍 180 | `01-ancient-temple-card.png` 像素扫描：屋檐暗像素起始行约 500，画框顶部约 420，位于画框上方约 15%；`p02-homepage-layout`、`shop-guide-temple-layout` 断言更新为 430 |
| 图4 开宝箱提示在底部小字，改为中央显著弹窗 | 新增 `GrayboxView.showChestReward`：全屏压暗 + 560×800 羊皮卷卡 + 红金牌匾“宝箱开启” + 胡桃木展示台放大图标（200×200）+ 名称 38px + 品质徽章 + 说明 + 状态行 + “收下”按钮；拦截底层点击；`GrayboxGame.claimSceneChest` 改调弹窗，不再调用底部 `showNotice` | `chestPopupNew`：居中卡片，标签齐全，点“收下”后弹窗移除；`chestPopupDuplicateLabels` 显示“重复道具 · 转化为碎片 +12”；`03/04` 截图；测试 `round4-fixes` |

## 掉落道具整体核查

| 掉落 | 效果 | 代码位置 | 验证 |
| --- | --- | --- | --- |
| 多球（青绿） | 立即复制一颗当前球，上限 16 | `simulation.applyDrop("multi")` → `spawnBall` | `simulation.test` `applyDrop("multi")` 后球数 2；`MAX_BALLS` 限制测试通过 |
| 缓时（蓝） | 8 秒内球移动速度 ×0.7（可叠到 24 秒） | `simulation.updatePhysics` `movementScale = slowTimer > 0 ? 0.7 : 1` | 测试断言单帧位移严格等于 `500 × 0.7 × FIXED_DT`；剩余 7983ms |
| 护盾（紫） | 12 秒内加 1 层护盾（最多 2 层），真正掉球时消耗 1 层不清余火 | `applyDrop("shield")` + `loseBall` | `simulation.test` 护盾充能与过期测试通过 |
| 宽板（绿） | 10 秒内挡板有效宽度 ×1.2（可叠到 30 秒） | `effectivePaddleWidth` | 测试：宽板 140→168，10 秒后回到 140；只加宽不加高沿用上轮断言 |
| 加时（金） | 立即增加 10 秒，最多累计 30 秒，硬时限同步延长 | 新增 `timeBonusMs` / `TIME_DROP_SECONDS` / `TIME_BONUS_CAP_SECONDS` | 新增测试验证 +10s、30s 上限、临近硬时限不会立刻判负；实跑 +10000ms |

## 工程验证

- TypeScript：`node .../tsc -p game/tsconfig.json --noEmit` → `TSC_OK`
- 测试：新增 `tests/round4-fixes.test.mjs`（4 项）并补充 `simulation` 加时 1 项；全量 332 项、320 通过、12 失败，失败项与改前基线一致（B01–B06、B11–B16、B17–B18、palette-freeze，原因为工作树缺少对应 processed manifest/旧断言，与本轮改动无关）
- 门禁：`check-architecture` ok（core 9 / services 3 / data 14）、`check-ui-spec` PASS（23 个必需 v3 色）、`check-cocos-compat` ok
- Web 构建：`Finished in (1 min 24 s)`，`scripts/capture-round4-fixes.mjs` 13 张截图，console error 0、exception 0
- 抖音 Release 本地重建：`Finished in (24 s)` → 补 AppID `tt92ade4100cde33e202` → v05/p0 分包 → 自动化接口已裁剪 → 发布校验 2276 文件、总包 16,627,385 B、主包 2,160,784 B、主 JS SHA-256 `2A19623ADE5A26072C412E311E481636E8FA5E9ABE64DF71C597297FF309ECB5` → 包体门禁通过（总包限 20,971,520 B，v05 11,176,840 B，p0 3,289,761 B）
- 新资源进包：`v05/config.json` 含 `core/A03/frames/frame_03_听火`、`frame_04_玄铁`、新挡板图标配置；主包含 `ChestRewardOverlay`、`showChestReward`、`paddleSkinTier`、`drop.time.name`、`timeBonusMs`、`isSkinUnlocked`

## 边界与待办

- 未上传抖音测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；抖音开发者工具需重新打开/导入 `game/build/bytedance-mini-game` 才能看到新版。
- 规则图鉴 Rev.3 与 `scripts/build-rule-compendium.mjs` 尚未补入“加时”掉落、A03 五帧挡板皮肤与球皮分级表现。
- 真机观感（尤其是挡板新图标在 32/64px 下的清晰度、球皮拖尾在高帧率真机的流畅度、白热光环遮挡）仍待用户在抖音 IDE/真机复验。
- 新增的 A03 第 4/5 帧与旧 b17/b18 processed 目录未配套重建 manifest（该目录原本缺失，属既有基线失败），不影响运行包。
