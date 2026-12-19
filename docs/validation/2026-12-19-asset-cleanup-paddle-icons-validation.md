---
title: 2026-12-19 动画单帧素材清理与新挡板皮肤缩略图方向统一验证记录
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 反馈（① 92 张“直接不加载·动画单帧”如确认不影响则备份后清理并上传；② 新挡板皮肤缩略图横着、旧皮肤斜着，改成统一）
tags: [validation, cleanup, assets, animation, paddle-skin, inventory]
---

# 2026-12-19 动画单帧清理与挡板缩略图统一验证记录

## 任务卡（验收标准）

- 范围：只清理用户确认的“直接不加载·动画单帧”92 张；其他分类等待用户导出反馈文件后另行处理；另外修复新挡板皮肤缩略图方向与旧皮肤不一致。
- 验收：
  1. 删除前有外部备份（zip + 清单），可恢复；
  2. 92 张帧文件、对应 meta、frames.meta 删除，`asset-manifest.ts` 不再登记单帧路径，`game/assets/v05/asset-manifest.json` 去帧条目并重算统计；
  3. 运行时动画帧仍可切出（A02 8 / A03 8 / A12 10），资产加载 failures 为空、console/exception 0；
  4. 10 套新挡板皮肤图标 32/64/128 方向统一为与旧 B18 图标一致的斜向（约 -32°），新宝箱装备页截图确认；
  5. 全量测试 407/407、tsc、架构/UI 规格/Cocos 兼容/工作区校验通过。

## 结论

1. **动画单帧清理已完成并验证安全**：`game/assets/v05/core/*/frames/` 下 92 张 PNG（334,739 B）、92 个 `.png.meta`、19 个 `frames.meta` 已删除；`sprite-sheet.png`、`frames.json`、`assets-source` 源文件保持不动。`asset-manifest.ts` 不再把单帧路径登记进 `V05_RESOURCE_PATHS`（登记 id 由 483 降为 391）；`game/assets/v05/asset-manifest.json` 删除 82 条单帧记录（fileCount 433→351，totalBytes 7,404,150→7,291,946）。运行时探针确认 `A03=8 / A12=10 / A02=8` 帧由雪碧图切出、`failures=[]`。
2. **外部备份可恢复**：`D:/ccproject/douyin-minigame-competition-backups/2026-12-19-asset-cleanup/` 下 `v05-animation-frames-92.zip`（203 条目，380 KB）与 `skin-pack-paddle-icons-original.zip`（60 条目，110 KB，旋转前横版图标）及 `backup-manifest-20261219.json`；清单副本同步在 [证据目录](evidence/2026-12-19-asset-cleanup-paddle-icons/backup-manifest-20261219.json)。
3. **新挡板皮肤缩略图已统一为斜向**：使用与旧 B18 图标相同的 `render_item_icon` 算法（裁透明边 → NEAREST 旋转 32° → 裁边 → 112px 上限等比缩放居中到 128×128，32/64 由 128 NEAREST 缩小），将 10 套 `skin-pack/paddle-*` 图标的 32/64/128 共 30 张全部由 0° 改为约 -32°；脚本 [normalize-skin-pack-paddle-icons.py](../../scripts/normalize-skin-pack-paddle-icons.py)，`.meta` 未改动（uuid 不变）。
4. **实跑验证**：重建 `web-mobile;debug=true`（12 秒）；无头 Chrome 390×844@2x 打开宝箱与装备页，顶部/中段/底部截图确认新旧挡板缩略图同为右上斜向、大小一致，0 报错、0 异常、无加载失败。见 [证据说明](evidence/2026-12-19-asset-cleanup-paddle-icons/README.md)。
5. **测试与文档同步**：4 个仍断言单帧文件存在的旧测试（round26、round4-fixes、round12-experience、round18）改为核对 sprite-sheet 尺寸/切片矩形/frames.json；全量测试 **407 项 407 通过**；tsc exit 0；架构/UI 规格/Cocos 兼容通过；素材判断页已移除已清理的“动画单帧”分类并重生成（3.07 MB，1050 张）；工作区 validator 通过。

## 一、动画单帧清理明细

| 项目 | 处理前 | 处理后 |
| --- | --- | --- |
| `game/assets/v05/core/*/frames/*.png` | 92 张 / 334,739 B | 0（已删） |
| 对应 `.png.meta` | 92 个 | 0（已删） |
| `core/*/frames.meta` | 19 个 | 0（已删）；`frames/` 目录一并移除 |
| `core/*/sprite-sheet.png` 与 `frames.json` | 保留 | 保留（运行时切帧来源） |
| `V05_RESOURCE_PATHS` 登记 id | 483（含 92 个单帧 id） | 391（只登记 sheet） |
| `game/assets/v05/asset-manifest.json` | 433 文件 / 7,404,150 B | 351 文件 / 7,291,946 B |
| 外部备份 | — | `v05-animation-frames-92.zip`（203 条目 / 388,873 B） |
| 打包/加载影响 | 92 张单帧进包不加载 | 不再进包；`A03=8 / A12=10 / A02=8` 帧仍可由 sheet 切出 |

- 测试调整：`tests/round26-skin-pack.test.mjs`（A03/A12 改为 sheet 尺寸与切片矩形断言，保留 frames.json 断言）、`tests/round4-fixes.test.mjs`（改为 A03/A12 sprite-sheet 存在）、`tests/round12-experience.test.mjs`（文件清单用 A03 sprite-sheet 代替两张单帧）、`tests/round18-mythic-paddle.test.mjs`（改为校验 A03 sheet 2048×128 RGBA、`V05_SHEET_RECTS.A03[2]` 与 manifest 中 sheet 哈希）。
- 说明：`assets-source/furnace-fire/assets/v0.5/core/**/frames` 源文件未删；git 历史与外部 zip 均可恢复。

## 二、新挡板皮肤缩略图方向统一

| 皮肤（`skin-pack/paddle-*`） | 处理前角度 | 处理后角度 | 尺寸 |
| --- | ---: | ---: | --- |
| rough-stone / bronze-beast / vermilion-cloud / iron-thunder / taiji-heaven / bamboo-dust / copper-furnace / sea-cloud / qilin-flame / azure-dragon | 0°（横版） | -31.8° ~ -32.1° | 128 / 64 / 32 全部更新 |

- 旧图标基线（PCA 主轴）：`paddle-wooden-tongs/chest-ember/ember-rune/fire-listener/skin-ember-rune/skin-gold/prism/echo` 均约 -32°，`paddle-skin-undying-heart` 约 -22°（同方向斜向），因此新图标统一对齐 -32°。
- 仅改缩略图 PNG；战斗使用的 A12 挡板帧、`v05.paddle.skin.*` 映射与 meta 均未改。

## 三、验证结果

| 检查 | 结果 | 说明 |
| --- | --- | --- |
| 全量自动测试 | **407 项 407 通过、0 失败** | `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs` |
| TypeScript 严格检查 | 通过（exit 0） | Cocos 3.8.8 自带 tsc，`-p game/tsconfig.json --noEmit` |
| 架构检查 | ok | `node scripts/check-architecture.mjs` |
| UI 规格检查 | PASS | `node scripts/check-ui-spec.mjs`（23 个必需 v3 色） |
| Cocos 兼容检查 | ok | `node scripts/check-cocos-compat.mjs` |
| Web 调试构建 | 通过 | `platform=web-mobile;debug=true`，`build Task (web-mobile) Finished in (12 s)`（exit 36 已知默认参数提示） |
| 实跑与探针 | 通过 | screen=SceneInventory；failures=[]；A03=8 / A12=10 / A02=8；console/exception 0；三张截图人工视觉复核新旧挡板图标方向一致 |
| 工作区校验 | 通过 | `scripts/validate-workspace.ps1` ok=true（收尾记录见 STATUS） |

## 四、未完成与边界

- **用户已勾选的其他素材分类尚未执行**：未收到从判断页导出的反馈文件或文本（Downloads/工作区均未找到 `素材清理反馈-*`），本次只删除了用户在消息中明确确认的“92 张动画单帧”。请用户在判断页点击“生成 / 导出反馈”后发回 TXT 或 JSON，再按选择执行其余清理。
- `v05.fx.paddle-perfect` 仍为待修复缺陷（节点未激活），本次未改该逻辑。
- 未做抖音测试通道上传/提审；如用户“再上传”指 Git，则按提交推送处理并在汇报中说明；若指抖音测试通道需另行确认。
- `game/build`、`game/library`、`game/temp` 为 Cocos 生成缓存（git 忽略）；外部备份位于 `D:/ccproject/douyin-minigame-competition-backups/2026-12-19-asset-cleanup/`。

## 五、证据入口

- 挡板缩略图实跑与帧切分探针：[证据说明](evidence/2026-12-19-asset-cleanup-paddle-icons/README.md)、[capture.json](evidence/2026-12-19-asset-cleanup-paddle-icons/capture.json)、[01-inventory-top.jpg](evidence/2026-12-19-asset-cleanup-paddle-icons/01-inventory-top.jpg)、[03-inventory-middle.jpg](evidence/2026-12-19-asset-cleanup-paddle-icons/03-inventory-middle.jpg)、[02-inventory-bottom.jpg](evidence/2026-12-19-asset-cleanup-paddle-icons/02-inventory-bottom.jpg)
- 备份清单副本：[backup-manifest-20261219.json](evidence/2026-12-19-asset-cleanup-paddle-icons/backup-manifest-20261219.json)
- 判断页与素材盘点：[2026-12-19-素材使用与清理判断清单.html](../design/2026-12-19-素材使用与清理判断清单.html)、[2026-12-19 素材盘点验证记录](2026-12-19-unused-asset-audit.md)
- 项目记录：[STATUS.md](../project/STATUS.md)、[decision-log.md](../project/decision-log.md)
