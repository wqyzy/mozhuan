---
title: 2026-12-19 测试解锁样本（图鉴五档/未发现空格/宝箱已开未开）验证与 0.1.4 上传
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 反馈“测试包当中的素材改一下：图鉴里面要有普通、精良、稀有、史诗、神话各类别的图鉴，同时也有一部分是空着还没有解锁的图鉴。宝箱也有未打开的宝箱”；Web 实跑截图探针、Release 重建与测试通道上传回执
tags: [validation, test-unlock, codex, chest, sample, release, upload]
---

# 2026-12-19 测试解锁样本验证与测试通道 0.1.4 上传

## 1. 结论

- 已改造 `applyTestFullUnlock`（设置页“测试：解锁全部内容”按钮）生成的测试样本：
  - **图鉴**：25 件场景器物中 20 件已发现，最高品级按普通/精良/稀有/史诗/神话各 4 件分布（品级由普通累积到最高档，共已收集 **60/125** 品级）；另 **5 件保持未发现**（走马灯架、香炉、锄头、线剪、茶吊），在图鉴网格显示灰色“未发现”空格。
  - **宝箱**：5 个场景 15 只宝箱均保持已解锁（订单仍 100 分、每场景总分 500），固定样本为 **7 只已打开、8 只未打开**：灯市街 2/3、古寺 1/3、农庄 0/3（全未打开）、绣坊 3/3（全已打开）、渡口 1/3。
  - 其他全解锁内容不变（5 场景、25 订单、34 件皮肤、3 套套装、8 件炉具、资源、跳过引导），三套套装仍全部解锁可装备。
- 全量测试 **404/404**、tsc、架构、UI 规格、Cocos 兼容通过；Web 调试包真实点击“设置 → 测试：解锁全部内容”实跑 14 张截图 + 探针通过、0 报错。
- 重新构建抖音 Release `v0.1.0-rc.41-test-samples`（18 秒，528 文件、主包 2,248,715 B、总包 11,719,713 B、主 JS SHA-256 `EB6210191DED015DE85DF8245DF1086406D41668CFF3F15B29BD43ABE991CDCC`）并上传测试通道 **版本 0.1.4**，新链接 **<https://t.zijieimg.com/i42oS9pV/>**，实测跳转 `version=0.1.4`。**仅测试通道上传，未提审、未上线、未做真机复验。**

## 2. 样本设计

### 2.1 图鉴（25 件器物）

| 最高品级 | 件数 | 器物 id | 已点亮档位 |
|---|---|---|---|
| 普通 normal | 4 | manual-light-hook 灯钩、small-bronze-bell 小铜钟、hand-mirror 手镜、cable-ring 钢索环 | 普通 |
| 精良 fine | 4 | light-rack 灯架、bell-clapper 钟舌、sickle 镰刀、flower-scissors 花剪 | 普通→精良 |
| 稀有 rare | 4 | shade-holder 灯罩托、qing-striker 磬槌、rake 耙齿、hairpin-ring 簪环 | 普通→稀有 |
| 史诗 epic | 4 | carry-lantern-ring 提灯环、buddhist-lamp-stand 佛前灯台、sluice-hook 水闸钩、double-happiness-mirror 合欢镜 | 普通→史诗 |
| 神话 mythic | 4 | plowshare 犁铧、kettle-hook 壶钩、anchor-chain 锚链、anchor-hook 锚钩 | 普通→神话（五档全亮） |
| 未发现 | 5 | carousel-lamp-rack 走马灯架、incense-burner 香炉、hoe 锄头、thread-scissors 线剪、tea-lift 茶吊 | 不写入图鉴、不在已发现列表 |

- 已收集品级合计 4×1 + 4×2 + 4×3 + 4×4 + 4×5 = **60 / 125**，图鉴摘要显示“已收集品级 60/125 · 25 件场景器物”。
- 套装条件仍满足：上元灯器需前 3 件器物 normal（灯钩/灯架/灯罩托均含普通）；流金需灯市街 5 单 ≥55（订单仍 100 分）；不熄炉心需五场景各一单 ≥90（订单仍 100 分）→ 三套仍全部解锁。

### 2.2 宝箱（5 场景 × 3 档阈值 250/350/450）

| 场景 | 250 | 350 | 450 | 已打开 |
|---|---|---|---|---|
| 灯市街 | 已打开 | 已打开 | 未打开 | 2/3 |
| 古寺 | 已打开 | 未打开 | 未打开 | 1/3 |
| 农庄 | 未打开 | 未打开 | 未打开 | 0/3 |
| 绣坊 | 已打开 | 已打开 | 已打开 | 3/3 |
| 渡口 | 已打开 | 未打开 | 未打开 | 1/3 |

- 共 7 条 `chestClaims` 已打开记录、8 只未打开（可点击打开的关闭宝箱）；所有订单仍 100 分、每场景总分 500，15 只宝箱均解锁。

## 3. 改动明细

| 层 | 改动 |
|---|---|
| 测试存档样本 | `save.ts` `applyTestFullUnlock`：图鉴改为固定五档样本（覆盖旧图鉴记录，`codex` 20 条、`seenArtifactIds` 20 件）；宝箱改为固定 7 条 `chestClaims` 样本（覆盖旧领取记录）；资源/皮肤/场景/订单/炉具/套装/引导等逻辑不变 |
| 回归测试 | `tests/test-full-unlock.test.mjs`：改为断言 20 件已发现 / 5 件未发现、五档最高品级各 4 件、60 个品级、三套 `getUnlockedSetIds` 全解锁、7 条已打开与 8 个未打开宝箱键、重复应用保持样本稳定；原有场景/订单/皮肤/炉具/资源断言保留 |

## 4. 验证结果

| 检查 | 结果 | 证据 |
|---|---|---|
| 专项 `tests/test-full-unlock.test.mjs` | 2/2 通过 | 本轮终端输出 |
| 全量自动测试 | **404/404 通过** | `docs/validation/evidence/2026-12-19-test-samples-upload/precheck.log` |
| TypeScript `--noEmit` | 通过（exit 0） | 同上 |
| 架构 / UI 规格 / Cocos 兼容 | 通过 | 本轮终端输出 |
| Web 实跑：真实按钮流程 | 从 `coins=12` 旧基础存档，点击“设置 → 测试：解锁全部内容”后回场景大厅；`seen=20`、`codex=20`、五档各 4、品级 60/125、7 条已打开记录；0 报错 | `docs/validation/evidence/2026-12-19-test-samples/` |
| 图鉴界面人工复核 | 网格 5 个“未发现”灰格 + 五档颜色卡片；普通/精良/稀有/史诗/神话详情最高稀有度与点亮档位正确；未发现详情问号 + “尚未发现 · 暂无收集记录” + “最高稀有度：暂无”；套装页三套解锁 | `02-codex-grid.png`、`03`~`08-codex-detail-*.png`、`09-codex-sets.png` |
| 宝箱界面人工复核 | 灯市街 2/3（2 打开 + 1 关闭“点击打开”）、古寺 1/3、农庄 0/3（3 关闭）、绣坊 3/3（3 打开）、渡口 1/3 | `10-chests-1`~`5-*.png` |
| Release 构建与校验 | Cocos 3.8.8 `bytedance-mini-game;debug=false` 18 秒；528 文件、11,719,713 B、主包 2,248,715 B、主 JS SHA-256 `EB621019…A991CDCC`、AppID/分包/自动化裁剪/语法通过 | `docs/validation/evidence/2026-12-19-test-samples-upload/build-release.log`、`validate-release.log`、`package-size.log`、`bundle-markers.log` |
| 测试通道上传 | 版本 **0.1.4**，耗时 28.6 秒，预检 4 条非阻断警告；链接 <https://t.zijieimg.com/i42oS9pV/>，实测 302 解析 `version=0.1.4`、`version_type=latest`、最终 200 | `upload-attempt1.log`、`upload-receipt.json`、`link-check.log` |
| 归档 | `builds/v0.1.0-rc.41-test-samples/`（530 文件）与 zip 9,083,038 B（SHA-256 `aff4785375d6ddc57ae251a9e6789c54293af495ad1178e188bab61d0f782ea8`，完整性通过） | `archive-check.log`、`manifest.json` |

实跑环境：本地静态服务 `127.0.0.1:8791` + 无头 Chrome CDP `9337`，390×844@2x，Web 调试包（2026-12-19 14:09 构建）；脚本 `scripts/capture-round32-test-samples.mjs`。

## 5. 边界与后续

- **仅上传抖音测试通道，版本 0.1.4**；不等于正式提交审核、审核通过或公开上线。
- 未提审、未上线、未做真机扫码复验；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
- 设置页“测试：解锁全部内容”按钮仍随包保留，正式提审/上线前必须移除并重新打包（R74）。
- 之前 0.1.3 链接不包含本次测试样本改造，后续测试以 0.1.4 链接 <https://t.zijieimg.com/i42oS9pV/> 为准。
- Git：本轮提交 `9a6c924d5e8c9bd5c4f800f17429b2ced067d17d`（`feat: 测试解锁样本改为五档图鉴+未发现空格与宝箱已开/未开，上传测试通道 0.1.4`，572 文件，0 临时/敏感文件），经 GitHub SSH 443 推送成功（`c3d187d..9a6c924 main -> main`），远端 `refs/heads/main` 已核实为 `9a6c924d…`；`builds/*.zip` 按 `.gitignore` 仅留本地。
