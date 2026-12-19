---
title: 2026-12-19 全挡板外观复核与测试通道 0.1.3 上传验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 反馈“太极挡板还是有小三角，整体检查一遍各个挡板皮肤。确认无误后修改再重新打包上传”；全 20 种挡板实跑、Release 重建、测试通道上传回执
tags: [validation, paddle, skin, audit, release, upload, douyin]
---

# 2026-12-19 全挡板外观复核与测试通道 0.1.3 上传验证

## 1. 结论

- **全部 20 种挡板外观逐一实跑复核：最新代码里没有任何小三角形火舌**。太极乾坤（`paddle-taiji-heaven`）、苍龙乾坤（`paddle-azure-dragon`）上沿只有方块星屑；其余外观同样无三角，专属效果（不熄炉心连续火焰、五彩流光顶部彩色光带、回响粉紫圆弧等）均保留。
- 根因：抖音测试通道仍停留在 **0.1.2**（2026-12-19 12:45 构建），早于同日 13:0x 删除挡板三角形火舌的修改；上一轮只本地构建正式包 rc.39 并推送 GitHub，没有上传抖音，所以测试链接里仍是旧效果。
- 本次**未再改代码**（复核无遗漏）：重新构建抖音 Release、归档 `v0.1.0-rc.40-paddle-audit-upload`，并上传测试通道 **版本 0.1.3**，新链接 **<https://t.zijieimg.com/i42EtVuQ/>**，实测跳转解析 `version=0.1.3`、`version_type=latest`。**仅测试通道上传，未提审、未上线、未做真机扫码复验。**

## 2. 全挡板复核（20/20）

方法：重建 Web 调试包（2026-12-19 13:46，10 秒），脚本 `scripts/capture-round31-paddle-skin-audit.mjs` 逐一设置 `paddleLook`、进入 `scene-lantern-street-1-light-hook`、模拟 2.4 秒后截整屏并读取探针；再用 Python 裁剪挡板区域放大 1.5 倍拼成两张对比图人工逐格检查。

| # | 外观 id | 名称 | `paddleLook` 生效 | 三角检查 |
|---|---|---|---|---|
| 01 | default | 默认 | 是 | 无 |
| 02 | ember-pattern | 余火纹 | 是 | 无 |
| 03 | liquid-gold | 流金 | 是 | 无 |
| 04 | undying-heart | 不熄炉心 | 是 | 无（专用连续火焰冠 + 方块火星） |
| 05 | paddle-old-wood | 旧木 | 是 | 无 |
| 06 | paddle-ember-pattern | 余火纹挡板 | 是 | 无 |
| 07 | paddle-hear-fire | 听火 | 是 | 无 |
| 08 | paddle-iron | 玄铁 | 是 | 无 |
| 09 | paddle-prism | 五彩流光 | 是 | 无（顶部彩色光带 + 方块星屑） |
| 10 | paddle-echo | 回响 | 是 | 无（粉紫光晕与声波弧线） |
| 11 | paddle-rough-stone | 粗木简石 | 是 | 无 |
| 12 | paddle-bronze-beast | 青铜兽纹 | 是 | 无 |
| 13 | paddle-vermilion-cloud | 瑞云朱漆 | 是 | 无 |
| 14 | paddle-iron-thunder | 玄铁天雷 | 是 | 无（杆体紫电为素材纹理） |
| 15 | paddle-taiji-heaven | 太极乾坤 | 是 | 无（只剩上沿 1–2 个、下方 3–4 个方块星屑） |
| 16 | paddle-bamboo-dust | 竹韵凡尘 | 是 | 无 |
| 17 | paddle-copper-furnace | 红铜炉火 | 是 | 无 |
| 18 | paddle-sea-cloud | 沧海流云 | 是 | 无 |
| 19 | paddle-qilin-flame | 麒麟瑞炎 | 是 | 无 |
| 20 | paddle-azure-dragon | 苍龙乾坤 | 是 | 无（只剩方块星屑） |

- 探针 20/20 pass（`paddleLook` 与预期一致、局面 `Playing`、清砖 260/260）；console error 0、exception 0。
- 素材核查：`game/assets/v05/core/A12/sprite-sheet.png` 十帧（含第 5 帧太极乾坤）切帧总览确认素材本身不含小三角形；战斗使用同一套帧。
- 代码核查：`drawPaddleEmbers` 只剩 `g.rect` 方块火星/星火/移动拖尾，无三角形 `moveTo/lineTo`；`drawPaddleStatus` 护盾充能是菱形；`drawPrismPaddleSheen`/`drawEchoPaddleGlow` 为光带与弧线；`drawMythicLavaPaddle`（仅 `undying-heart`）使用 4 层曲线火舌。
- 结论：用户看到的“太极挡板还是有小三角”来自旧测试通道 0.1.2，而非最新代码。

证据：[全挡板检查 README](evidence/2026-12-19-paddle-skin-audit/README.md)、[拼图 1](evidence/2026-12-19-paddle-skin-audit/contact-sheet-1.png)、[拼图 2](evidence/2026-12-19-paddle-skin-audit/contact-sheet-2.png)、[probe.json](evidence/2026-12-19-paddle-skin-audit/probe.json)。

## 3. 重新构建与校验（rc.40）

| 步骤 | 结果 | 证据 |
|---|---|---|
| Release 构建 | Cocos Creator 3.8.8 `platform=bytedance-mini-game;debug=false`，`build Task (bytedance-mini-game) Finished in (16 s)` | `evidence/2026-12-19-paddle-audit-upload/build-release.log` |
| 正式 AppID / 分包 / 裁自动化 | `tt92ade4100cde33e202`、v05+p0、`automation: stripped` | `prepare-build.log`、`subpackages.log`、`strip-automation.log` |
| 发布包校验 | 528 文件、11,718,921 B、主 JS SHA-256 `1C44CBB12AE949BDF6957B466B249600A75DA27DEBBC0A21827C820BCB432218`（与 rc.39 完全一致）、语法/AppID/无自动化标记通过 | `validate-release.log` |
| 包体门禁 | 主包 2,247,923 B / 4,194,304；总包 11,718,921 B / 20,971,520；v05 7,257,819 B、p0 2,213,179 B | `package-size.log` |
| 关键文案核查 | 测试解锁文案在、敬请期待在、带句号不在、新球皮描述在、旧“短拖尾”描述不在、无自动化标记 | `bundle-markers.log` |
| 上传后复跑门禁 | 全量测试 404/404、tsc exit 0 | `precheck.log` |
| 归档 | `builds/v0.1.0-rc.40-paddle-audit-upload/`（528 产物 + manifest + SHA256SUMS，共 530 文件，SHA256SUMS 登记 529 文件） | `builds/v0.1.0-rc.40-paddle-audit-upload/manifest.json` |
| zip | `builds/v0.1.0-rc.40-paddle-audit-upload.zip`：9,082,688 B，SHA-256 `53c7f933432fbf21ee093b40d7dbed863bee97653b75743dd759ff1d595f946c`，540 条目、根含 game.js/game.json、`testzip=null` | `archive-check.log` |

## 4. 上传测试通道（版本 0.1.3）

| 项目 | 结果 |
|---|---|
| 命令 | `upload -c Trae --path game/build/bytedance-mini-game --app-version 0.1.3 --app-changelog "去掉挡板三角火舌；史诗以下球皮去拖尾；预告卡清理；含加强砖裂纹与测试解锁入口"`（未传 `--channel`，默认测试通道） |
| 客户端 | 官方 CLI 本地副本 `_temp/publish/douyinide-upload-600s.js`（仅上传请求客户端超时 30 秒→600 秒，安装目录原文件未改） |
| 耗时 | 25.3 秒（13:49:04 开始，13:49:29 返回） |
| 预检 | 通过，仅 4 条警告（内购、添加到桌面、订阅消息、插屏/激励广告），无阻断项 |
| 返回 | `{"ok": true, "link": "https://t.zijieimg.com/i42EtVuQ/"}` |
| 链接复核 | 实测短链 302 → `developer.toutiao.com/redirect`，解析 `app_id=tt92ade4100cde33e202`、`name=魔砖`、`version=0.1.3`、`version_type=latest`；最终 200 OK |

证据：[上传 README](evidence/2026-12-19-paddle-audit-upload/README.md)、[回执](evidence/2026-12-19-paddle-audit-upload/upload-receipt.json)、[原始日志](evidence/2026-12-19-paddle-audit-upload/upload-attempt1.log)、[链接核查](evidence/2026-12-19-paddle-audit-upload/link-check.log)。

## 5. 边界与后续

- **仅上传抖音测试通道，版本 0.1.3**；不等于正式提交审核、审核通过或公开上线。
- 未提审、未上线、未做真机扫码复验；`fx-paddle-perfect` 未激活缺陷（R71）仍开放。
- 设置页“测试：解锁全部内容”按钮仍随包保留，正式提审/上线前必须移除并重新打包（R74）。
- 之前 0.1.2 链接内容落后，后续体验以 0.1.3 链接 <https://t.zijieimg.com/i42EtVuQ/> 为准。
- Git：本轮提交 `a329026aefb92f9610fafabdf975673072d829d1`（`feat: 全挡板复核无三角并上传测试通道 0.1.3（rc.40）`，597 文件，0 临时/敏感文件），经 GitHub SSH 443 `ssh://git@ssh.github.com:443/wqyzy/mozhuan.git` 推送成功（`b4b3643..a329026 main -> main`），远端 `refs/heads/main` 已核实为 `a329026a…`；`builds/*.zip` 按 `.gitignore` 仅留本地。
