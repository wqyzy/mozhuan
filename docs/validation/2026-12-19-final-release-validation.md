---
title: 2026-12-19 正式包（rc.39）构建归档验证
status: active
owner: AI
created: 2026-12-19
updated: 2026-12-19
source: 用户 2026-12-19 要求“把当前的这几项改动统一打包正式包，上传 Git、GitHub，准备最后测试完毕后上线”；用户确认正式包保留测试解锁按钮
tags: [validation, release, build, archive, douyin, bytedance-mini-game]
---

# 2026-12-19 正式包（rc.39）构建归档验证

## 1. 结论

- 已将当前全部未提交改动统一打入抖音小游戏正式（Release）包并归档为 `builds/v0.1.0-rc.39-teaser-trail-final/`：包含加强砖首次受击裂纹加强、设置页“测试：解锁全部内容”入口、场景大厅「敬请期待」预告卡清理（去太阳/句号/炉字印章）、神话挡板上沿三角形火舌去除、史诗以下球皮肤去拖尾。
- **测试解锁按钮按用户确认保留在本包**（便于最后测试）；正式提审/上线前必须移除该按钮、命令与文案（R74 仍开放）。
- 发布门禁通过：全量测试 **404/404**、TypeScript、架构、UI 规格（23 色）、Cocos 兼容、Release 语法/AppID/自动化裁剪/包体检查全部通过；AppID `tt92ade4100cde33e202`，528 文件，主包 2,247,923 B（限 4,194,304）、总包 11,718,921 B（限 20,971,520），主 JS SHA-256 `1C44CBB12AE949BDF6957B466B249600A75DA27DEBBC0A21827C820BCB432218`。
- **本次只本地构建归档并推送到 GitHub；未上传抖音测试通道、未提审、未上线、未做真机扫码复验。**

## 2. 打包步骤与结果

| 步骤 | 命令/脚本 | 结果 | 证据 |
|---|---|---|---|
| 打包前门禁复跑 | `node --import ./tests/register-ts-loader.mjs --test tests/*.test.mjs`、tsc、`check-architecture`、`check-ui-spec`、`check-cocos-compat` | 404/404、tsc exit 0、架构通过、UI 规格 23 色通过、Cocos 兼容通过 | `docs/validation/evidence/2026-12-19-final-release/precheck.log` |
| Release 构建 | Cocos Creator 3.8.8 `--build "platform=bytedance-mini-game;debug=false"` | `build Task (bytedance-mini-game) Finished in (19 s)` | `evidence/2026-12-19-final-release/build-release.log` |
| 正式 AppID | `scripts/prepare-bytedance-build.ps1` | `ok: true`，AppID `tt92ade4100cde33e202` | `prepare-build.log` |
| 分包 | `scripts/configure-v05-subpackages.mjs` | `v05`、`p0` 两个分包入口 | `subpackages.log` |
| 裁自动化 | `scripts/strip-release-automation.mjs` | 自动化接口已裁剪，标记清零 | `strip-automation.log` |
| 发布包校验 | `scripts/validate-release-build.ps1` | 528 文件、11,718,921 B、主 JS 语法通过、AppID 一致、无自动化标记、主 JS SHA-256 `1C44CBB1…432218` | `validate-release.log` |
| 包体门禁 | `scripts/check-package-size.mjs` | 主包 2,247,923 B / 4,194,304；总包 11,718,921 B / 20,971,520；v05 7,257,819 B、p0 2,213,179 B | `package-size.log` |
| 关键改动入包核查 | 检索 `assets/main/index.js` | 含“测试：解锁全部内容”“敬请期待”“更多场景和玩法”、新球皮描述；不含“敬请期待。”、旧“铜色球体与短拖尾”与自动化标记 | `bundle-markers.log` |
| 归档 | 复制产物 + `manifest.json` + `scripts/write-build-checksums.py` | `builds/v0.1.0-rc.39-teaser-trail-final/`：528 产物 + manifest + SHA256SUMS（共 530 文件，SHA256SUMS 登记 529 文件） | `builds/v0.1.0-rc.39-teaser-trail-final/` |
| 压缩包 | `Compress-Archive` + Python `zipfile` 校验 | `builds/v0.1.0-rc.39-teaser-trail-final.zip`：9,082,403 B，SHA-256 `d4ab014f5380e789443546f796fc08869e08995cad227fa07477bfb268cfa59f`，540 条目、根目录含 `game.js`/`game.json`、`testzip=null` | `archive-check.log` |

## 3. 本包包含的改动清单

1. **加强砖首次受击裂纹加强**：双重描边（深色裂口 + 暖白裂芯）、主裂缝贯穿、首击双长分叉与双崩口（`2026-12-19-heavy-brick-cracks-validation.md`）。
2. **测试全解锁入口**：设置页“测试：解锁全部内容”按钮（`2026-12-19-test-full-unlock-validation.md`）——**按用户选择保留，仅用于最后测试**。
3. **「敬请期待」预告卡清理**：去掉右上角太阳、主文案句号（改为「敬请期待」）、右下角朱砂印与「炉」字（`2026-12-19-paddle-teaser-cleanup-validation.md`）。
4. **神话挡板三角形火舌去除**：`drawPaddleEmbers` 只保留方块星屑/两端星火（`2026-12-19-paddle-teaser-cleanup-validation.md`）。
5. **史诗以下球皮肤去拖尾**：普通/精良/稀有 9 款球皮不再生成或绘制拖尾，史诗/神话 8 款保留；装备描述同步（`2026-12-19-ball-trail-rarity-validation.md`）。

## 4. 边界与后续

- **未上传抖音测试通道**：当前测试通道仍为版本 0.1.2（链接 <https://t.zijieimg.com/i42KXM6U/>），尚未包含预告卡清理、挡板三角火舌去除、史诗以下球皮去拖尾；需要上传测试通道时按 SOP 执行并另存回执。
- **未提审、未上线、未做真机扫码复验**；上线/提审前必须移除测试解锁按钮（R74）并重新构建归档。
- `fx-paddle-perfect` 未激活缺陷（R71）仍开放。
- 工作区校验唯一报错仍为既有未授权根目录 `.screenshots`（非本次产生、未自动删除）。
- 代码、文档、历史未提交证据与 rc.37/rc.38/rc.39 归档随本次统一提交并推送 GitHub `main`；`builds/*.zip` 按 `.gitignore` 规则仅保留本地，不进 Git。
- Git 提交与推送结果：提交 `22a1432d6d5bacc16ebaa63698ce094f7698213b`（`release: 统一打包正式包 rc.39 并收口近几轮用户反馈`，1682 文件，0 个临时/敏感文件）；`git push origin main` 经 HTTPS 报 `Connection was reset`（与历史记录一致），改用 GitHub SSH 443 `ssh://git@ssh.github.com:443/wqyzy/mozhuan.git` 推送成功（`2d9cb79..22a1432 main -> main`）；`git ls-remote` 核实远端 `refs/heads/main = 22a1432d6d5bacc16ebaa63698ce094f7698213b`。
