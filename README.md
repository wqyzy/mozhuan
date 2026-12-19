# 抖音小游戏比赛项目

> **2026-12-19 上线前抖音开发者工具检查与电脑端可玩性分析：** 用 douyin-ide 插件对正式包 `v0.1.0`（0.1.6）在开发者工具重编译并实跑首页、玩法说明、场景大厅、订单、战斗、设置（无测试入口）——素材完整、可交互、0 error/0 exception，包体/分包/AppID/平台封装通过；发现两项 P1 非阻断优化项：174 条 `asset unavailable` 回退 warning 与模拟器冷启动首屏约 8–11 秒（建议优化 `AssetCatalog` 加载顺序、加加载提示、真机实测）。电脑端：当前短链在桌面浏览器只引导打开抖音 App；官方 PC 抖音小游戏支持 Windows 抖音 ≥6.8.0 的线上包（Mac 暂不支持，灰度中）；另已实测 Web 构建在桌面 Chrome 中鼠标点击/拖动挡板有效，可出 Web 正式版部署静态站点作为电脑浏览器直接体验方案。详见 [验证记录](docs/validation/2026-12-19-pre-launch-check-validation.md) 与 [证据](docs/validation/evidence/2026-12-19-pre-launch-ide/README.md)。本轮仅检查与分析，未改代码/未重新上传。

> **2026-12-19 创作小赛投稿材料整理：** 按用户要求准备活动一「TRAE × 抖音小游戏创作小赛」投稿材料，新建 `docs/operations/创作小赛投稿材料/`：① [01-TRAE实践过程说明.md](docs/operations/创作小赛投稿材料/01-TRAE实践过程说明.md)——面向官方与玩家的作品帖正文，以九成以上开发由 TRAE 完成为视角、用普通人能看懂的话写开发过程，突出 TRAE 好用与国风像素打砖块、图鉴收集（25 件器物 × 5 档品级）、15 只宝箱与五档球/挡板皮肤、8 件炉具与改炉卡等玩法，含 TRAE 开发截图与玩法截图/录屏占位；② [02-官方插件使用记录证明.md](docs/operations/创作小赛投稿材料/02-官方插件使用记录证明.md)——官方插件「抖音开发者工具」使用记录（模拟器编译、预览二维码、控制台检查、测试通道 7 次上传 0.1.0→0.1.6，当前体验链接 0.1.6 <https://t.zijieimg.com/i4j11Nt9/>），并在 `插件使用证据/` 放入上传回执、原始日志、链接核查、模拟器编译画面与预览二维码副本；③ `玩法截图/`、`游戏录屏/` 占位目录待用户自备素材；同步更新 [docs/operations/README.md](docs/operations/README.md)。**未提交 Git、未发帖、未上传新版本。**

> **2026-12-19 正式版移除测试入口、同步全部修复并打包上传：** 按用户要求结束测试：设置页“测试：解锁全部内容”及全部测试代码（按钮/文案/命令/`applyTestFullUnlock`）彻底移除，设置页恢复声音/震动/反馈/返回四项；测试期全部修复（加强砖裂纹、20 种挡板无三角火舌、预告卡清理、史诗以下去拖尾、球皮光效品质统一、皮肤大图预览等）保留进入正式版。全量 **404/404**、tsc/架构/UI 规格/Cocos 兼容通过；Web 实跑设置页无测试入口、0 报错；正式 Release（528 文件、主包 2,246,237 B、总包 11,717,235 B、主 JS SHA-256 `3C47C3F8…3B1981`）包内测试入口与自动化标记全为 0；归档 `builds/v0.1.0/` 与 zip（9,082,249 B，SHA-256 `bddbae40…4c692b`）；上传平台测试通道版本 **0.1.6**，链接 <https://t.zijieimg.com/i4j11Nt9/>（实测跳转 `version=0.1.6`）。**官方 CLI 仅支持测试通道上传；正式提审/公开上线需在抖音开放平台后台提交审核；本次未提审/未上线/未真机复验；R71 仍开放。** 提交 `ba70369` 已推送 GitHub（SSH 443）并核实远端 main。详见 [验证记录](docs/validation/2026-12-19-release-official-validation.md)、[设置页证据](docs/validation/evidence/2026-12-19-release-no-test/README.md) 与 [上传证据](docs/validation/evidence/2026-12-19-release-official-upload/README.md)。

> **2026-12-19 球皮肤光效品质统一并上传测试通道 0.1.5：** 普通/精良球皮肤无光晕无拖尾；稀有球皮肤有光晕无拖尾；史诗及以上球皮肤有光晕有拖尾。新增 `ballSkinQualityRank` / `ballSkinHasAura` 并在 `drawBallSkinAura` 前按光晕门槛拦截（普通/精良白热提示环保留），拖尾仍归史诗及以上；17/17 款球皮实跑（探针 + 两张拼图人工复核）、全量 **404/404**、tsc/架构/UI 规格/Cocos 兼容通过；重建 Release rc.42（528 文件、主包 2,249,078 B、总包 11,720,076 B、主 JS SHA-256 `A0CE8270…D7D0C80B`）并上传测试通道 **版本 0.1.5**，新链接 <https://t.zijieimg.com/i42oXW1P/>（实测跳转 `version=0.1.5`）。**仅测试通道上传，未提审/上线/真机复验；测试按钮保留（R74）。** 提交 `c5577ba` 已推送 GitHub（SSH 443）并核实远端 main。详见 [验证记录](docs/validation/2026-12-19-ball-skin-fx-validation.md)、[实跑证据](docs/validation/evidence/2026-12-19-ball-skin-fx/README.md) 与 [上传证据](docs/validation/evidence/2026-12-19-ball-skin-fx-upload/README.md)。

> **2026-12-19 测试解锁样本改造并上传测试通道 0.1.4：** 设置页“测试：解锁全部内容”改为固定测试样本——图鉴 25 件中 20 件已发现（普通/精良/稀有/史诗/神话最高品级各 4 件，60/125 品级）、5 件保持“未发现”灰格；宝箱 7 只已打开、8 只未打开（灯市街 2/3、古寺 1/3、农庄 0/3、绣坊 3/3、渡口 1/3），三套套装仍全解锁。Web 实跑 14 张截图 + 探针通过、0 报错；全量 **404/404**、tsc/架构/UI 规格/Cocos 兼容通过；重建 Release rc.41（528 文件、主包 2,248,715 B、总包 11,719,713 B、主 JS SHA-256 `EB621019…A991CDCC`）并上传测试通道 **版本 0.1.4**，新链接 <https://t.zijieimg.com/i42oS9pV/>（实测跳转 `version=0.1.4`）。**仅测试通道上传，未提审/上线/真机复验；测试按钮保留（R74）。** 提交 `9a6c924` 已推送 GitHub（SSH 443）并核实远端 main。详见 [验证记录](docs/validation/2026-12-19-test-samples-validation.md)、[图鉴与宝箱证据](docs/validation/evidence/2026-12-19-test-samples/README.md) 与 [上传证据](docs/validation/evidence/2026-12-19-test-samples-upload/README.md)。

> **2026-12-19 全挡板外观复核并上传测试通道 0.1.3：** 逐一实跑全部 20 种挡板外观（两张放大拼图 + 探针 20/20 + A12 素材与源码核查），确认最新代码已无小三角形火舌、太极乾坤只剩方块星屑；用户看到的旧三角来自测试通道仍停在 0.1.2。本次未改代码，重建抖音 Release（主 JS SHA-256 与 rc.39 一致）、归档 `builds/v0.1.0-rc.40-paddle-audit-upload/` 与 zip（9,082,688 B，SHA-256 `53c7f933…f946c`），上传测试通道 **版本 0.1.3**，新链接 <https://t.zijieimg.com/i42EtVuQ/>（实测跳转 `version=0.1.3`）。**仅测试通道上传，未提审/上线/真机复验；测试解锁按钮仍保留（R74，提审/上线前必须移除）。** 提交 `a329026` 已推送 GitHub（SSH 443）并核实远端 main。详见 [验证记录](docs/validation/2026-12-19-paddle-audit-upload-validation.md)、[全挡板证据](docs/validation/evidence/2026-12-19-paddle-skin-audit/README.md) 与 [上传证据](docs/validation/evidence/2026-12-19-paddle-audit-upload/README.md)。

> **2026-12-19 统一收口正式包 rc.39 并推送 GitHub：** 把当前全部未提交改动统一打入抖音正式（Release）包：加强砖首击裂纹加强、设置页“测试：解锁全部内容”入口（按用户确认保留用于最后测试；正式提审/上线前必须移除，R74）、「敬请期待」预告卡去太阳/句号/炉字印章、神话挡板去三角形火舌、史诗以下球皮去拖尾。打包前门禁 **404/404**、tsc/架构/UI 规格/Cocos 兼容通过；Release 528 文件、主包 2,247,923 B、总包 11,718,921 B、主 JS SHA-256 `1C44CBB1…432218`、AppID `tt92ade4100cde33e202`、分包与自动化裁剪通过；归档 `builds/v0.1.0-rc.39-teaser-trail-final/`（530 文件）与 zip（9,082,403 B，SHA-256 `d4ab014f…cfa59f`，完整性通过），并把历史未提交代码/文档/证据与 rc.37/rc.38/rc.39 归档一并提交推送 GitHub `main`（提交 `22a1432`，HTTPS 重置后经 GitHub SSH 443 推送成功并核实远端）。**仅本地正式包与 GitHub 推送；未上传抖音测试通道、未提审、未上线、未做真机复验。** 详见 [验证记录](docs/validation/2026-12-19-final-release-validation.md) 与 [打包证据](docs/validation/evidence/2026-12-19-final-release/)。

> **2026-12-19 史诗以下球皮肤去拖尾：** 按用户反馈“史诗以下品质的球的皮肤不要带拖尾了”：按 `CHEST_ITEMS.rarity` 品质分界（`chestQualityRank >= epic`）新增 `ballSkinHasTrail`，普通/精良/稀有共 9 款球皮不再生成轨迹点、不再绘制拖尾（旧皮肤通用分支与新皮肤专属拖尾分支统一拦截），史诗/神话共 8 款保留原拖尾；球体光晕、环绕粒子、碰撞与技能不变；两条装备描述同步去掉“短拖尾/流光拖尾”。新增回归 2 项，全量 **404/404**、tsc/架构/UI 规格/Cocos 兼容通过；Web 调试包重建后实跑 8 款球皮探针 8/8（低品质轨迹 0 条 0 点，史诗/神话 1 条 16–20 点），对比拼图人工复核通过、0 报错。**仅更新本地 Web 调试包，未重建/未上传抖音测试通道，未做真机复验；R71 仍开放；改动未提交 Git。** 详见 [验证记录](docs/validation/2026-12-19-ball-trail-rarity-validation.md) 与 [实跑证据](docs/validation/evidence/2026-12-19-ball-trail-rarity/README.md)。

> **2026-12-19 挡板小三角形火舌与「敬请期待」预告卡清理：** 按用户 3 张截图反馈只做删除：① 挡板神话档（太极乾坤、苍龙乾坤等）`drawPaddleEmbers` 上沿的 5 个三角形火舌删除，原有方块火星、两端星屑保留；② 「敬请期待」预告卡删除右上角太阳（`pixelDisc`）、右下角朱砂印章与「炉」字，主文案去掉句号改为「敬请期待」，其余双线内框、回纹、祥云、飞鸟、分隔纹、远山云雾、书法题字与布局不变；③ 同步回归断言，全量 **402/402**、tsc/架构/UI 规格/Cocos 兼容通过；Web 调试包重建后实跑 5 张截图 0 报错：预告卡与旧图逐像素仅太阳/主文案行/印章三处差异，两款神话挡板两帧 3 倍放大图均无三角形。**仅更新本地 Web 调试包，未重建/未上传抖音测试通道，未做真机复验；R71 仍开放。** 详见 [验证记录](docs/validation/2026-12-19-paddle-teaser-cleanup-validation.md) 与 [实跑证据](docs/validation/evidence/2026-12-19-paddle-teaser-cleanup/README.md)。

> **2026-12-19 测试全解锁入口与 0.1.2 测试通道上传：** 游戏无账号服务器，改为在设置页新增“测试：解锁全部内容”按钮（540×72 标准像素边框，位于反馈与返回之间，上下各 16px）：一键把 5 场景、25 订单（100 分/已交货）、34 件宝箱皮肤、3 套套装外观、8 件炉具、25 件图鉴、999999 炉钱、99999 碎片并入当前设备存档，随后回到场景大厅；实跑截图与探针确认不丢原进度、无重叠、0 报错。全量 **402/402**、tsc/架构/UI 规格/Cocos 兼容通过；连同加强砖首击裂纹修复重建抖音 Release（528 文件、主包 2,248,546 B、总包 11,719,544 B）并上传测试通道：版本 **0.1.2**，新链接 <https://t.zijieimg.com/i42KXM6U/>（实测跳转 `version=0.1.2`）；归档 `builds/v0.1.0-rc.38-crack-test-unlock/` 与 zip（9,082,737 B，SHA-256 `F42F7205…93C8D6`）。**仅测试通道上传，未提审/上线/真机复验；该测试按钮须在正式提审前移除（R74）。** 详见 [验证记录](docs/validation/2026-12-19-test-full-unlock-validation.md)、[界面证据](docs/validation/evidence/2026-12-19-test-full-unlock/README.md)、[上传回执](docs/validation/evidence/2026-12-19-test-unlock-upload/upload-receipt.json)。

> **2026-12-19 加强砖首次受击裂纹加强：** 按用户反馈“加强的砖块被打击第一次后裂缝表现更明显一些”，只改 `GrayboxView.ts` 的 `drawCracks` 中加强砖（夹灰砖 `heavy`）分支：由细暗线改为“深色裂口（外描边）+ 暖白裂芯”双层描边，主裂缝贯穿砖高，首击即有左右两条长分叉，右上崩角 11×8→15×11、左下新增 8×7 缺口并沿断口描亮边，损伤 >25% 再追加分叉；未受损加强砖、其他砖型与旧 `core` 分支不变。新增专项 1/1，全量 **400/400**、TypeScript/架构/UI 规格/Cocos 兼容通过；Web 调试包重建（13 秒）后同一关卡同一块 `brick-263`（hp 1/2）前后对照截图确认明显更醒目、0 报错。**未重建/未上传抖音测试通道，未做真机复验。** 详见 [验证记录](docs/validation/2026-12-19-heavy-brick-cracks-validation.md) 与 [对照证据](docs/validation/evidence/2026-12-19-heavy-brick-cracks/README.md)。

> **2026-12-19 排查旧链接失效并重新上传抖音测试通道（v0.1.0-rc.37，版本 0.1.1）：** 用户反馈旧小游戏链接在抖音开发者工具提示“不存在”。核实：12-16 的真机预览链接（rc.36）约 24 小时有效期，已于 12-17 12:52 过期；旧的 rc.35 测试链接本身仍可跳转但内容停在 12-16；开发者工具此前导入的是已移除的 MVP 工作树路径，主项目当时只有 web-mobile 包。已用主项目重建抖音 Release（528 文件、主包 2,245,656 B、总包 11,716,654 B，已补 AppID/分包/裁自动化，包体门禁通过），重新上传测试通道成功（版本 0.1.1，耗时 25.5 秒）：新链接 https://t.zijieimg.com/i42wFKtK/ ，实测跳转版本 0.1.1、AppID tt92ade4100cde33e202。归档 `builds/v0.1.0-rc.37-cleanup-skin-preview/` 与同名 zip（9,081,823 B，SHA-256 `C51C93A5…57F7D1E`）。**仅测试通道上传，不等于正式提审或公开上线；未做新的真机扫码复验。** 详见 [验证记录](docs/validation/2026-12-19-test-channel-reupload-validation.md) 与 [上传证据](docs/validation/evidence/2026-12-19-test-channel-reupload/README.md)。

> **2026-12-19 按用户反馈清理素材 + 皮肤大图预览卡：** 按《素材清理反馈-2026-12-19.json》（清 878 / 留 19）先备份 `user-selected-clean-878.zip`（1756 条目）后清理 878 PNG + meta（约 7.80 MB）及 77 个孤立 sidecar/空目录；`V05_RESOURCE_PATHS` 391→177 id，`v05/asset-manifest.json` 93 文件 / 4.28 MB；17 个旧夹具测试同步，全量 **399/399**、tsc/架构/UI 规格/Cocos 兼容通过；重建 Web 包冒烟 `failures=[]`、A02/A03/A12=8/8/10、0 报错。新增 P06 皮肤大图预览卡：点击卡片上半区弹出居中暗漆木框卡片（金线/四角钉/展台暖光），内容为皮肤大图 + 古风宋体名称；球 256×256，挡板统一横版（A12 新皮肤 / A03 旧皮肤 / A02 旧木，432×216）；全屏遮罩均匀压暗，点遮罩/× 关闭。详见 [验证记录](docs/validation/2026-12-19-cleanup-feedback-and-skin-preview-validation.md)。

> **2026-12-19 动画单帧清理与新挡板皮肤缩略图统一：** 备份后清理 92 张“直接不加载·动画单帧”（334,739 B，含 meta/frames.meta；外部 zip 备份 203 条目），登记 id 483→391、`v05/asset-manifest.json` 433→351；4 个旧测试改为核对 sprite-sheet，全量 **407/407**、tsc、架构/UI 规格/Cocos 兼容通过；重建 Web 调试包探针 `failures=[]`、`A03=8/A12=10/A02=8`、0 报错。10 套新挡板皮肤缩略图（32/64/128 共 30 张）由横版统一为与旧图标一致的 -32° 斜向，宝箱装备页截图确认。判断页重生成（1050 张 / 3.07 MB）；**用户其他勾选素材待收到导出反馈文件后处理**；`fx-paddle-perfect` 未激活缺陷未改；未做抖音上传/提审。详见 [验证记录](docs/validation/2026-12-19-asset-cleanup-paddle-icons-validation.md) 与 [实跑证据](docs/validation/evidence/2026-12-19-asset-cleanup-paddle-icons/README.md)。

> **2026-12-19 基线测试清零与“加载未使用”素材盘点（已重建最新包重跑实跑）：** 12 项既有基线失败已定位为测试读取 12-14 已清理的 `processed/b02`、`b15`、`b17` 与 `_temp` 报告/候选色板，已改为核对游戏侧正式素材、TS 映射、保留 manifest 哈希与最近邻 meta，全量自动测试 **407 项全部通过（407/407）**。用 Cocos CLI 重建当前 `web-mobile;debug=true` 并重跑实跑取证（61 检查点、29 战斗、57 截图、0 报错/异常）：当前启动加载 372 张唯一图片（7.76 MB）中**实跑在用 153 张（4.28 MB）、实跑未见 219 张（3.48 MB）**；分级：第一类明确冗余 **116 张/2.05 MB 建议清理**、第二类 68 张/1.03 MB 待复核、第三类 34 张/0.17 MB 暂保留、第四类 1 张/0.22 MB 保留；与 12-15 对比首次看见 51 张、不再出现 11 张。**本轮未删除任何素材、未改游戏代码与登记表、未上传/提审、未提交 Git。** 另：交互式判断页已生成（`docs/design/2026-12-19-素材使用与清理判断清单.html`）；用户核对发现 `fx-paddle-perfect` 节点从未激活、游戏内不显示（待修缺陷），4 件炉具图标在铺子列表（长明灯/破核锥需滚到底部）。详见 [验证记录](docs/validation/2026-12-19-unused-asset-audit.md)、[最新实跑证据](docs/validation/evidence/2026-12-19-runtime-asset-trace/README.md) 与 [未用素材清单](docs/validation/evidence/2026-12-19-unused-asset-audit/unused-assets.csv)。

> **2026-12-19 MVP 正式收口（Git 阶段提交补齐、合并 main 与清理）：** 主项目与 MVP 工作树此前自 12-11 起未提交的各轮修改已按阶段补齐提交（MVP 78 个阶段提交、主项目 6 个阶段提交），合并 `feature/mvp-framework` 回 `main`（合并提交 `1375255`，收口修正 `fa4f14b`）并全部推送 GitHub；已清理主项目 `_temp`、本地会话记录、`log` 与已合并的 MVP 外部工作树，合计 95,250 个开发过程文件、约 6.31 GB；合并后全量自动测试 403 项 391 通过（12 项既有基线失败），TypeScript/架构/UI 规格/Cocos 兼容/工作区校验通过。**未上传、未提审、未上线；未改游戏代码、未重新构建发布包。** 详见 [收口验证记录](docs/validation/2026-12-19-mvp-closure-git-cleanup-validation.md) 与 [清理清单](docs/validation/2026-12-19-mvp-closure-cleanup-manifest.json)。

> **2026-12-19 场景大厅「敬请期待」预告卡、书法题字与 P07 订单详情重排（MVP 工作树）：** 按用户两项反馈与补充素材完成：① 场景轮播在最后一张场景卡之后新增预告卡，可继续向左拖动或点右箭头翻到，右箭头在最后一张场景卡上不再置灰；卡片以文楷小字「更多场景和玩法，」+ 宋体大字「敬请期待。」配双线内框与四角回纹、祥云、落日、飞鸟、远山云雾、朱砂小印「炉」等代码绘制古风底纹；预告卡上主按钮显示「敬请期待」且点击不进入场景，卡片与箭头均可翻回；顺手修复拖动 12~60 距离时卡片停在半路不回弹的问题；② 用户提供「炉火不熄」书法字素材经去水印（原图右下角「豆包AI生成」）、裁切、预乘缩放与边缘淡出后输出 `fire-calligraphy-ink-592x260.png`，作为山水题字放在预告卡下方远山上与朱砂印组成落款，原图归档并登记资产台账；③ P07 订单详情页的器物、品级徽章、刷新按钮重排为「左器物（淡色像素月洞底纹）+ 右竖列（品级徽章 56 在上、刷新按钮 184×60 在下）」，消除原品级文字与刷新按钮重叠、右侧拥挤的问题。TypeScript、架构、UI 规格、Cocos 兼容、工作区通过；全量自动测试 403 项 391 通过（12 项为改前既有基线失败）；Web 调试包 7 张实跑截图 0 报错；抖音 Release 本地重建并通过 AppID/分包/裁自动化/发布包/包体门禁（2499 文件、主包 2,232,993 B、总包 20,182,487 B，余 789,033 B；主 JS SHA-256 `18EFBB37…EA1381A4`）。**未上传测试通道、未生成新预览二维码、未提审、未上线、未提交 Git；书法原图含生成水印已去除，正式提交前需确认素材授权或换无水印源图。** 入口：[验证记录](<docs/validation/2026-12-19-scene-teaser-p07-rework-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-19-scene-teaser-p07-rework/README.md>)。

> **2026-12-17 第十二轮体验修改（MVP 工作树）：** 按用户 5 项反馈：① 排查球速逻辑，去掉「缓时」到期瞬间从 0.7 倍弹回 1 倍（约 +43%）的最大跳变，改为平滑恢复；击砖进度与提速卡的加速也改为限速渐进并受最高球速封顶；② 砖阵与顶部 HUD 位置不动，挡板下移（-455→-490）、操作提示随挡板下移，高屏战斗底板与边框向上下铺满，不再露出底部空白；③ 出炉卡片遮罩接管触摸，首次点击只收起卡片，不再点穿到下层「继续 / 返回首页」；④ 威力 +1 只溅射两格内最近砖块；⑤ 新增史诗「五彩流光球 / 五彩流光挡板」与粉色「回响挡板」，A03 皮肤帧扩到 8 帧，宝箱装备页支持两列上下拖动滚动。TypeScript、架构、UI 规格、Cocos 兼容、工作区通过；全量 350 项 338 通过、12 项既有失败与基线一致；Web 重建 + 7 张实跑截图 0 报错；抖音 Release 本地重建通过发布包/包体门禁（2306 文件、主包 2,187,576 B、总包 16,656,684 B、主 JS SHA-256 `BE7EA236…BE1495`）；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[验证记录](<docs/validation/2026-12-17-round12-experience-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-17-round12-experience/README.md>)。

> **2026-12-17 第七轮体验修改（v0.1.0-rc.43-round7-experience，MVP 工作树）：** 按用户 4 项反馈（2 张截图）：① 玩法说明页页签压住标题牌的真因是 `makeButton` 会把低于 96 的按钮抬回 `MIN_BUTTON_HEIGHT=96`（页签按 58 设计、行距 64，于是第一行顶到 568 压住标题牌、两行之间还重叠 32px），改为显式允许紧凑高度并按 72 重排（`GUIDE_TAB_TOP=489`、`GUIDE_TAB_STEP=97`、`GUIDE_TAB_HEIGHT=72`），标题牌 / 两行页签 / 内容框三处间距实测 26 / 25 / 26；② 套装奖励页只列「默认 / 余火纹 / 流金 / 不熄炉心」4 个套装皮肤，旧木 / 听火 / 玄铁不再掺入；点套装行或皮肤只做预览（显示「已装备 / 预览」与来源），再由「装备 / 卸下」按钮改 `paddleLook`，卸下即回默认，全局仍只有一个外观；宝箱装备页装备挡板道具同样同步外观并新增「外观 · X」一行；③ 基础球速不变，逐 10 砖提速步长整体减半（神话 0.025→0.012）、最高球速下调约 9%（680→620）、白热倍率 1.08→1.04；普通品级实测清 100 砖只快 6%（旧版 12%）、封顶 470（旧版 500）；④ 缓时与宽板新增与护盾同款半圆计时弧（蓝 / 绿），弧长 = 剩余时间 / 本次总时长，以正下方为中心对称缩短，道具结束自动消失，快照新增 `slowAnchorMs / wideAnchorMs / shieldAnchorMs`。TypeScript、架构、UI 规格、Cocos 兼容通过；全量 340 项 328 通过、12 项既有失败与基线一致；Web 调试构建 12 秒 + 13 张实跑截图 0 报错；抖音 Release 本地重建并通过发布包 / 包体门禁（2276 文件、主包 2,173,164 B、总包 16,639,765 B、v05 11,176,840 B、p0 3,289,761 B、主 JS SHA-256 `E863FAF8…944FF39`）；**同日第二轮反馈又修两处：**「卸下 / 装备」按钮同样被 96 最小高度抬高、压住皮肤行，改为 60 高并下移留 16px 间距；套装皮肤按钮原来会因「已拥有炉心挡板」而提前放行，改为只认图鉴套装是否解锁，宝箱挡板只能在宝箱装备页装备；**第三轮反馈再修一处：**两个界面的皮肤状态收敛成同一份——换外观时挡板道具位按外观重算（能对应到已拥有的宝箱挡板就顺手装上，否则清空），宝箱页点「卸下」同时把外观复位默认，旧存档读档时自动纠正；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[验证记录](<docs/validation/2026-12-17-round7-experience-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-17-round7-experience/README.md>)。

> **2026-12-17 图鉴海浪流光、挡板外观自选、订单说明页重排与触控挡板微倾斜（v0.1.0-rc.42-round6-experience，MVP 工作树）：** 按用户 4 项反馈（2 张截图）：① 图鉴稀有/史诗/神话流光取消固定圆圈，改为 2–5 条两端收尖的渐变光带在格子/详情框/品级徽章上像海浪一样横向缓缓流过，颜色在深→主→亮间渐变并带呼吸节奏，普通/精良仍无光效；② 新增存档字段 `paddleLook`（默认/余火纹/流金/不熄炉心/旧木/听火/玄铁 7 种外观），套装奖励与宝箱挡板皮肤合并到图鉴“套装奖励”页外观区由玩家自选，显示当前外观、来源与同源预览，未获得浅纸灰显不可点；战斗按玩家所选外观显示，宝箱装备道具只管效果不再覆盖外观，旧存档按已装备道具→套装皮肤顺序兼容推导；③ 订单说明页删除“交货规则”文字框，委托框与信息框加高重排，器物大图、品级徽章与刷新按钮全部收进框内；④ 挡板微倾斜改为所有外观与手机触控统一生效，按每帧横向位移限幅 ±5°平滑过渡并停手回正。TypeScript、架构、UI 规格、Cocos 兼容通过；全量 340 项 328 通过、12 项既有失败与基线一致；Web 调试构建 + 11 张实跑截图 0 报错（触控拖动默认挡板倾角 1.09°→2.00°、松手回 0°）；抖音 Release 本地重建并通过发布包/包体门禁（2276 文件、主包 2,170,677 B、总包 16,637,278 B、主 JS SHA-256 `C2DE21D1…14C8DA1C`）；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[验证记录](<docs/validation/2026-12-17-round6-experience-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-17-round6-experience/README.md>)。

> **2026-12-17 订单难度分档、挡板接球宽容区、拖动灵敏度、订单品级刷新与图鉴稀有光效（v0.1.0-rc.41-round5-experience，MVP 工作树）：** 按用户 5 项体验反馈：① 订单按品级分档，普通→神话基础球速 350/390/430/465/500、加速系数 0.012/0.015/0.019/0.022/0.025、球速上限 500/545/590/635/680，低品级砖块/回击砖/核心/炉钱更少，现行 500/0.025/680 归为最高等级（神话）；② 挡板碰撞宽度左右各外扩 10 世界像素作为可接球宽容区（可见宽度不变），球心在可见边缘外 16px 仍能接住；③ 挡板拖动灵敏度由 1.15 调到 1.2（手指走 1 格、挡板走 1.2 格，到边界夹紧）；④ 新增订单品级刷新方案并实装：订单说明页免费“刷新品级”，存档记录每张订单当前品级，换品必换成不同品级且未收集品级权重 ×2.2、已收集 ×0.7，五种品级均可刷出，结算按当前品级写入图鉴，订单列表品级/炉钱同步变化；⑤ 图鉴普通/精良保持原样无特效，稀有/史诗/神话分别显示蓝/紫/金光晕流光（列表格、详情大图、品级徽章行三处，逐帧旋转呼吸）。TypeScript、架构、UI 规格、Cocos 兼容通过；全量 337 项 325 通过、12 项既有失败与基线一致；Web 调试构建 + 9 张实跑截图 0 报错；抖音 Release 本地重建并通过发布包/包体门禁（2276 文件、主包 2,163,134 B、总包 16,634,231 B、主 JS SHA-256 `1DE6D4EA…EF353A11`）；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[设计·订单品级刷新方案](<docs/design/2026-12-17-订单品级刷新方案.md>)、[验证记录](<docs/validation/2026-12-17-round5-experience-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-17-round5-experience/README.md>)。

> **2026-12-17 改炉卡统一字号、白热保皮肤、挡板皮肤重生成与分级、套装锁定、加时掉落、古寺上移、宝箱中央弹窗（v0.1.0-rc.40-round4-fixes，MVP 工作树）：** 按用户 4 张截图与 8 项反馈：① 改炉四选一四张卡统一标题 24px、说明 17px、图标 48px，长说明换行不再缩字；② 白热超载下保留球皮精灵并叠白热金环；初始无皮肤球无拖尾无柔光，球皮按稀有度逐级解锁短尾/光环/环绕火星/星屑/金色火屑（拖尾 0→3→6→9→12→16）；③ 挡板 A03 皮肤扩到 5 帧（新增听火、玄铁），宝箱装备 6 个挡板图标全部由 A02/A03 战斗帧重新生成；挡板皮肤按 0–5 级逐级增加微光/声波弧线/火舌，初级朴素无光效；④ 未解锁套装奖励灰显锁定且不可点击，运行时选皮与开局二次校验锁定；⑤ 新增金色“加时”掉落 +10 秒（上限 30 秒，硬时限同步延长），并逐项核查多球/缓时/护盾/宽板/加时全部真实生效；⑥ 古寺场景取景上移（屋檐落在画框上方约 15%）；⑦ 开宝箱改为屏幕中央奖励弹窗（图标、名称、品质、说明、重复转化碎片提示 + 收下按钮）。TypeScript、架构、UI 规格、Cocos 兼容通过；全量 332 项 320 通过、12 项既有失败与基线一致；Web 调试构建 + 13 张实跑截图 0 报错；抖音 Release 本地重建并通过发布包/包体门禁（2276 文件、主包 2,160,784 B、总包 16,627,385 B、主 JS SHA-256 `2A19623A…09ECB5`）；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[验证记录](<docs/validation/2026-12-17-round4-fixes-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-17-round4-fixes/README.md>)。

> **2026-12-17 精品出炉卡、铺子下拉滚动、图鉴页签保持与皮肤匹配（v0.1.0-rc.39-skin-scroll-card，MVP 工作树）：** 按用户 4 张截图与两条战斗调整：① 出炉卡重做为羊皮卷九宫格 + 胡桃木展示台 + 流光刻度光环 + 星级 + 双成绩牌 + 顾客评价条的精品证书卡，仍常驻点击收起；② 铺子 8 件炉具行高 68→94，放入带遮罩的滚动视口（右侧滚动条、上下拖动 + 惯性，拖动取消行点击），不再挤压文字；③ 图鉴“套装奖励”页点击已解锁套装切换外观后保留当前页签，不再跳回器物页；④ 宝箱/装备页 11 件球与挡板皮肤全部独立图标，战斗球用 B17 专属球皮（颜色各异）并按稀有度分级拖尾/星屑，挡板按装备道具映射 A03 皮肤帧或在 A02 上着色；⑤ 挡板加宽只横向拉长不再加高（可见杆高恒 21），整体基准由 160×24 收小到 140×21。TypeScript、架构、UI 规格、Cocos 兼容通过；全量 326 项 314 通过、12 项既有失败与基线一致；Web 调试构建 10 秒 + 11 张实跑截图 0 报错（滚动 offset 0→240 未误触购买、套装点击后仍停留套装页且外观切换成功、宽板杆宽 140→168 杆高保持 21），抖音 Release 本地重建并通过发布包/包体门禁（主包 2,152,828 B、总包 16,661,073 B、主 JS SHA-256 `1DECACAB…341C54B`）；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[验证记录](<docs/validation/2026-12-17-skin-scroll-card-rework-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-17-skin-scroll-card-rework/README.md>)。

> **2026-12-16 出炉卡片常驻、结算删两行与品质分二次平衡（v0.1.0-rc.38-finale-score，MVP 工作树）：** 按用户截图与三项反馈：① 场景结算页删除红框标出的“器物已交付到场景/场景进度未推进”状态行与“纪录装备…”一行，顾客评价条下移居中；② “器物出炉”卡片改为常驻，入场后持续悬浮/光环慢转/提示呼吸，点击任意处才收起；卡片重做为金木多层边框喜报卡（红金牌匾“神品/良品…出炉”、旋转暖光、星级、器物名、品质分与炉钱、顾客头像与评语）；③ 品质分二次平衡：完成度 20 + 余火 25 + 连击 25（封顶 400）+ 火眼砖 5 + 用时 25（软时限 40% 内满分，之后递减到硬时限 0），五项整数用最大余数法保证相加严格等于总分；此前 329 连击 + 90 秒通关的满分记录现在为 92 分，100 分需满余火 + 400 连击 + 神速线通关。TypeScript、架构、UI 规格、Cocos 兼容通过；全量 323 项 311 通过、12 项既有失败与基线一致；Web 调试构建 11 秒 + 6 张实跑截图 0 报错（5.6 秒后卡片仍悬浮、点击后收起），抖音 Release 本地重建并通过发布包/包体门禁（主包 2,146,050 B、总包 16,654,295 B、主 JS SHA-256 `483B1802…777DA4`）；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[验证记录](<docs/validation/2026-12-16-finale-score-rework-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-16-finale-score-rework/README.md>)。

> **2026-12-16 挡板重做、战斗碰撞修复与界面排版修复（v0.1.0-rc.37-paddle-layout，MVP 工作树）：** 按用户 6 张截图：① 重做 A02 默认 8 帧与 A03 三皮肤挡板（`scripts/generate-paddle-frames.py`），可见杆体严格等于碰撞宽度、杆高对齐 24 世界像素，去掉烘死的椭圆阴影与拉伸变形；皮肤不再被装备色染绿，命中/护盾/白热/待机/移动均有动态，白热下方改为首页同款四层跳动火舌 + 火星；② 回弹砖冷却只抑制事件、不再跳过碰撞（修复穿铁块），白热沿途可破坏砖块（含夹灰砖）一次穿过即碎（修复打中不消失），夹灰砖裂纹与缺角增强；③ 结算页改大框垂直分层、铺子 8 件炉具加大行高间距、选炉具改 3×3 格子 + 下方得失说明（移除翻页遮挡）、图鉴套装行与外观框分离并换新挡板预览。TypeScript、架构、UI 规格、Cocos 兼容通过；全量 319 项 307 通过、12 项既有失败与基线一致；Web 调试构建 22 秒 + 14 张实跑截图 0 报错，抖音 Release 本地重建并通过发布包/包体门禁（主包 2,142,705 B、总包 16,650,950 B、主 JS SHA-256 `2ACC708D…B8EE4`）；**未上传、未生成新预览二维码、未提审、未上线、未提交 Git。** 入口：[验证记录](<docs/validation/2026-12-16-paddle-layout-rework-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-16-paddle-layout-rework/README.md>)。

> **2026-12-16 抖音包重建（修复开发者工具看到旧版本）：** 当日两轮 UI 改动此前只重建了 Web 包，抖音包未同步，开发者工具看到的仍是中午旧版。已按 SOP 重建 `game/build/bytedance-mini-game`（构建 Finished → 补 AppID/分包 → 裁自动化接口 → 发布包与包体门禁均 PASS），新代码确认进包（16:18）。需在抖音开发者工具里重新打开该目录加载新包；未上传、未提审、未上线。入口：[验证记录](<docs/validation/2026-12-16-douyin-rebuild-validation.md>)。

> **2026-12-16 两处按钮样式微调（MVP 工作树，未上传）：** 主页「玩法说明」改为与「开始营业」同款金框大按钮（420×96）；场景大厅「查看场景订单」恢复成居中长条（屏幕 540×96）。专项 35/35、Web Debug 重建、实跑 14/14（0 报错）、2 张截图人工视觉检查通过；未生成新预览二维码、未上传测试通道、未提审、未上线、未提交 Git。入口：[验证记录](<docs/validation/2026-12-16-button-style-fix-validation.md>)。

> **2026-12-16 四处界面改动（MVP 工作树，未上传）：** 按四张截图完成：设置页删除「去抖音首页侧边栏」按钮（底层复访能力保留）、场景大厅删除「玩法说明」按钮、「炉火不熄」牌匾点击回主页、主页「开始营业」下方新增「玩法说明」按钮。专项 46/46、全量 305/318（13 项既有失败）、Web Debug 重建、无头 Chrome 实跑 12/12（0 报错）、4 张截图人工视觉检查通过；未生成新预览二维码、未上传测试通道、未提审、未上线、未提交 Git。入口：[验证记录](<docs/validation/2026-12-16-homepage-nav-rework-validation.md>)、[实跑证据](<docs/validation/evidence/2026-12-16-homepage-nav-rework/runtime-evidence.json>)。

> **2026-12-16 发布规则：** MVP 日常开发默认生成预览二维码；里程碑、比赛提交需要测试通道版本或用户明确要求时，按 [抖音预览与测试通道上传 SOP](<docs/operations/douyin-preview-upload-sop.md>) 上传。预览不等于上传，上传成功不等于提审或上线。

> **2026-12-16 铺子重排、玩法说明入口与古寺取景修复（v0.1.0-rc.36-shop-guide-temple）：** 铺子页删除“声音与震动”，炉具框上移，图鉴与继续接单移到底部；首页新增“玩法说明”入口并可真实返回；古寺卡片单独上移取景，其他场景不变。定向 64/64、Web 实跑 17/17（0 报错）、全量 303/316（13 项既有失败）；抖音 Release 与包体校验通过，归档 `builds/v0.1.0-rc.36-shop-guide-temple/`。新真机预览：https://t.zijieimg.com/i4YcB1YS/ 。入口：[验证记录](<docs/validation/2026-12-16-shop-guide-temple-layout-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-16-shop-guide-temple-layout/README.md>)。

> **2026-12-15 P08 选炉具页重排、改炉卡对齐实测与渡口茶吊同风格素材（v0.1.0-rc.34-p08-layout-tea-lift，MVP 工作树）：** 按用户三张截图完成：① 选炉具页改为“订单框 → 开炉 → 炉具选择大框”，三者同宽对齐；默认不带炉具直接开炉，选了炉具后开炉按钮显示“开炉 · 炉具名”，选中行加铜橙描边与“已选”角标；② 改炉三/四选一卡片素材与文字各自固定成列，实跑确认为同一列；③ 渡口“茶吊”按 B09 像素器物风格重做（32/48/64/128 四档）并替换旧平面图标，与壶钩/缆环/锚链/锚钩同系列。实跑 21/21、专项 55/55、全量 293/309（16 项既有失败，与 rc.33 基线一致）；Web 与抖音 Release 重建并归档 `builds/v0.1.0-rc.34-p08-layout-tea-lift/`（2,252 文件，主包 2,119,977 B、总包 20,497,926 B，余量 473,594 B；zip 17,053,743 B，SHA-256 `793B991A…15BFAC3`）；未生成新真机预览二维码、未提交 Git。入口：[验证记录](<docs/validation/2026-12-15-p08-layout-tea-lift-validation.md>)、[证据目录](<docs/validation/evidence/2026-12-15-p08-layout-tea-lift/README.md>)、[P08 选中态截图](<docs/validation/evidence/2026-12-15-p08-layout-tea-lift/04-p08-tool-select-split-hammer.png>)。

> **2026-12-16 三处界面修复已确认并上传抖音测试通道（v0.1.0-rc.35-sidebar-publish）：** 用户确认的三处修复（改炉三/四选一固定图文列、古寺订单逐单得分、首页四入口固定图文列）已随最新 Release 重新构建。首次上传被平台预检拦截——小游戏必接侧边栏复访能力；补充宿主支持检测、来源识别和设置页“去抖音首页侧边栏”入口后重新上传成功：版本 0.1.0，测试通道链接 https://t.zijieimg.com/i4Y7ePaf/ 。全量 299/312（13 项既有失败），定向 104/104，对齐与得分真实运行 35/35、侧边栏入口实跑 6/6，TypeScript、UI 规格、架构、Cocos 兼容、工作区与发布包校验通过；归档 rc.35（2,254 文件、zip 17,054,065 B，SHA-256 `BEF5ED8F…266E18A0`）。**本次是测试通道上传，不等于正式提交审核或公开上线，也未做新的真机复验。** 入口：[发布验证](<docs/validation/2026-12-16-publish-sidebar-validation.md>)、[上传回执](<docs/validation/evidence/2026-12-16-publish-alignment-fixes/upload-receipt.json>)。

> **2026-12-15 P08 空态返回按钮改造：** 没有炉具时，原来的小号“去铺子”已改成与“开炉”等宽等高的“返回”，去掉图标；点击返回本场景接单页，开炉仍进入战斗。P08 专项 8/8、全量 287/300（13 项既有失败）、Web 调试构建与真实触摸验证通过；运行探针确认两个按钮均为 540×96、图标节点数 0，console error 0、exception 0。未重打抖音 Release 包、未生成新真机二维码、未提交 Git。详见 [验证记录](<docs/validation/2026-12-15-p08-return-button-validation.md>) 与 [截图证据](<docs/validation/evidence/2026-12-15-p08-return-button/p08-return-empty-full.png>)。

> **2026-12-15 三档宝箱素材与订单结算“继续 / 返回首页”（v0.1.0-rc.30-scene-chests）：** 订单页原来的三个同款圆形宝箱图标，已换成青铜、白银、黄金三档各“关闭 / 打开”两张的像素宝箱，共六张并全部接入；分别对应 375 / 450 / 500 场景总分，锁定压暗、可开原色、开启后切打开图。场景订单结算（成功与失败）改为“继续 / 返回首页”：继续回到本场景订单页，可选其他订单或重玩本单，返回首页保持原行为。真实触摸实跑 12/12、专项 45/45、全量 287/300（13 项既有失败）；Web/抖音 Release 重建、TypeScript、架构、Cocos 兼容、UI 规格、发布与包体校验通过。Release 2,244 文件，主包 2,118,042 B、总包 20,631,943 B（余量 339,577 B），归档 `builds/v0.1.0-rc.30-scene-chests/` 与同名 zip；未生成新抖音原生预览二维码。详见 [验证记录](<docs/validation/2026-12-15-scene-chests-continue-validation.md>) 与 [截图证据](<docs/validation/evidence/2026-12-15-scene-chests-continue/README.md>)。

> **2026-12-15 回退纯色背景并完成本次打包（v0.1.0-rc.29-combat-rework）：** 按用户要求，战斗背景已换回此前的深墨青纯色网格；25 关独立砖阵、双路线胜利与 712×96 状态栏保留。抖音小游戏 Release 已重建完成：正式 AppID `tt92ade4100cde33e202`、v05/p0 分包、自动化接口已裁剪；主包 **2,116,779 B**（限 4,194,304），总包 **20,612,047 B**（限 20,971,520，余量 359,473 B），包内无夜间背景图。成品归档在 `builds/v0.1.0-rc.29-combat-rework/` 与 `builds/v0.1.0-rc.29-combat-rework.zip`（17,182,129 B，SHA-256 `FA8EE336…5682332`）；清单与校验和随包。聚焦 25/25、全量 282/295（13 项既有失败）、类型/架构/Cocos 兼容/UI 规格/工作区与发布校验通过；Web 回退后 9 张实跑截图 0 报错。未生成新的抖音原生预览二维码。详见 [验证记录](<docs/validation/2026-12-15-revert-background-release-validation.md>) 与 [证据说明](<docs/validation/evidence/2026-12-15-revert-background-package/README.md>)。

> **2026-12-15 炉城夜巷战斗背景（商汤生图，已回退）：** 按要求用商汤 `sensenova-u1.6-lite` 生成 9:16 古风像素炉城夜景——青瓦飞檐、山城楼阁、烟囱、两侧木柱与纸灯笼、底部炉台炭火；处理为 720×1280、48 色暗墨青背景并接入战斗，砖阵区平均亮度 16.56/255、p95 36.28、饱和度 0.355，白球/金砖/银灰/朱橙/青绿/核心与暖木挡板对比清晰。旧纯色网格保留为缺图兜底。TypeScript/架构/Cocos 兼容/UI 规格、背景专项与聚焦测试 25/25 通过；全量 282/295（13 项既有失败）；Web 调试构建与 9 张实跑截图（console error 0、exception 0）完成，未打抖音原生包。入口：[设计](<docs/design/2026-12-15-forge-night-battle-background.md>)、[验证](<docs/validation/2026-12-15-combat-background-validation.md>)、[新旧对照](<docs/validation/evidence/2026-12-15-combat-background/before-after.png>)。

> **2026-12-15 战斗关卡、胜利规则与 HUD 重做：** 25 张场景订单各用一套独立砖阵（双灯照壁、沙漏、双塔、城门、终局炉阵等），砖数 260→360、核心目标 10→21、夹灰/火眼比例与回弹砖随进度上升；胜利改为“清空全部可破坏砖块”或“击核达到约减半目标”任一达成；顶部 560×180 纸面板替换为 712×96 状态条，突出余时、余命与两条胜利进度，和砖阵保持 71 逻辑像素间距。聚焦测试 87/87、25 关自动策略 25/25 可通、TypeScript/架构/Cocos 兼容/UI 规格通过，Web 重建与 9 张实跑截图（console error 0、exception 0）完成；全量 280/293，13 项为既有素材/旧断言失败。未构建抖音原生包或新真机二维码，等待用户查看截图确认。详见 [验证记录](<docs/validation/2026-12-15-combat-rework-validation.md>)、[设计记录](<docs/design/2026-12-15-combat-layout-victory-hud.md>)与[运行证据](<docs/validation/evidence/2026-12-15-combat-rework/README.md>)。

> **2026-12-15 P02 首页入口更正：** 按用户要求加回场景宝箱、炉具铺、设置三个独立入口，与唯一图鉴排成 2×2 四个等宽按钮；重玩纪录与纪录继续移除。纸点底纹、两枚新翻页箭头及点击翻页保留。P02 专项 20/20、真实触摸实跑 16/16（逐个打开四入口）、全量 121/142（21 项既有失败与基线一致）、Web/抖音 Release 重建与包体通过；等待用户看新截图确认。入口：[前后对照](<docs/validation/evidence/2026-12-15-p02-scene-hub-shortcuts/p02-before-after.png>)、[验证记录](<docs/validation/2026-12-15-p02-scene-hub-shortcuts-validation.md>)。

> **2026-12-14 P02 首页三项优化：** 场景卡米纸底加入淡色像素点，左右翻页换成铜木像素圆盘箭头并接通点击（修复高 DPR 下触摸坐标错位）；首页底部只保留「图鉴」，其余重复/快捷入口从首页移除，功能仍从场景订单页与铺子进入。P02 专项 20/20、实跑 14/14、全量 121/142（21 项既有失败与基线一致）、Web/抖音 Release 重建与包体通过；等待用户看图确认。入口：[前后对照](<docs/validation/evidence/2026-12-14-p02-scene-hub-polish/p02-before-after.png>)、[验证记录](<docs/validation/2026-12-14-p02-scene-hub-polish-validation.md>)。

> **2026-12-14 用户 UI 全量换肤 · A/B 类返工：** 已修复换肤后内容压线、裁切、失读、缺失本单器物与留白失衡；新增紧凑控件和深浅底文字分工，C01 与战斗遗留 L01/L02 保持未动。Web/抖音 Release 重建通过，24 张实跑截图（21 主状态＋3 补充状态）零错误；定向 103/103、TypeScript/UI 规格/发布校验/包体通过，全量 119/140 的 21 项失败与改前基线逐项一致。等待用户看图确认，入口：[对照板](<docs/validation/evidence/2026-12-14-user-ui-full/rework/before-after-key-pages.png>)、[返工验证](<docs/validation/2026-12-14-ab-ui-rework-validation.md>)。

> **2026-12-14 用户 UI 素材全页面更换：** P01–P17 已按大页/订单小页分工完成接入，新增 24 个页面级资源；258/270 测试、Web/抖音 Release 构建、21 张运行截图与包体门禁通过。等待用户最终视觉确认，入口：[全页面更换验证](<docs/validation/2026-12-14-user-ui-full-rollout-validation.md>)。

> **2026-12-14 用户 UI 素材两页试接入：** P01 首页第一幕使用首页大页 v3，P07 订单说明使用订单小页原版；其他页面保持现状。原始素材已归档，专项 26/26、Web 构建与两页实跑截图通过，等待用户确认后推广。入口：[两页试接入验证](<docs/validation/2026-12-14-user-ui-two-page-pilot-validation.md>)。

> 状态：**《炉火不熄》furnace-fire v0.1 + game-design v0.6-scene-orders active，v0.1.0-rc.28-ui-polish 全素材与 UI 精细化候选已归档。** 独立工作树 `feature/mvp-framework` 已完成 5 场景 25 单、场景轮播、失败重打、完成重玩、场景宝箱、道具装备、低噪声战斗、短引导与 25 件器物图鉴，并完成 A·精致像素视觉系统与全部 18 组素材正式适配；第二轮 UI 修复已消除面板白块、九宫格拉丝与已登记文字遮挡。163 项测试、Cocos 兼容、TypeScript、Web/Release 构建、包体、18 张关键页面截图与工作区 validator 通过。Release 使用真实 AppID 且无自动化 API，主包 2.07MB、总包 14.19MB；真机预览：<https://t.zijieimg.com/i4FrN2f4/>。真机矩阵、稳定性、盲测与合规待完成。
> **2026-12-14 新手首次三幕恢复：** 新玩家首次必须按顺序看完三幕且不能跳过，完成后记录已看引导并进入大厅；老玩家后续启动直接进入主页，重置存档重新进入三幕。6 个实跑动作与聚焦 17/17 通过，等待用户视觉确认。详见 [首次三幕验证](<docs/validation/evidence/2026-12-14-first-run-intro/README.md>)。
> **2026-12-14 P02 资源栏统一：** “炉钱”和“碎片”改为共享组件，外框、图标位、文字框与字号统一，碎片图标透明留白导致的偏小已修正；0/0、12/999、123/888 三态 Web 实跑通过，等待用户视觉确认。详见 [资源栏验证](<docs/validation/evidence/2026-12-14-p02-resource-bars/README.md>)。
> **2026-12-14 固定标题页为首页：** 用户确认启动与游戏内返回首页统一显示“炉火不熄”P01 第一幕，点击“开始营业”一键进入场景大厅；成功/失败结算均增加“返回首页”。随后按用户要求移除首页灯钩（该素材来自 2026-12-02 提交 6b55521，并非本次新增）。聚焦测试 54/54、Web/Release 构建与 7 个实跑动作通过。抖音 IDE CLI 不可用，平台编译与新真机二维码待复验。详见 [首页验证记录](<docs/validation/evidence/2026-12-14-homepage-title/README.md>)。
> **2026-12-14 P07 订单说明页已确认：** 正文统一 24 号、返回钮 48×48、推荐打法白话、Boss 先破护盾规则；239/239 测试与 Web 构建通过。问题卡第 14、15④ 条的 P07 部分已勾选，下一步 P08 选炉具。详见 [P07 复核](<docs/validation/evidence/2026-12-13-ui-page-round-04/p07-review.md>)。
> **2026-12-14 P08 选炉具页已确认：** 正文统一 24 号、顾客头像完整露出、返回钮 48×48、不带炉具降为次按钮；246/246 测试与 Web 构建通过。问题卡第 14、15④ 条的 P08 部分与第 32 条已勾选，下一步 P17 图鉴。详见 [P08 复核](<docs/validation/evidence/2026-12-13-ui-page-round-04/p08-review.md>)。
> **2026-12-14 P02 大厅底部按钮已确认：** 底部四格导航文字由 24 号提升到 32 号，图标间距与左右留白统一，按钮可点高度保持 52dp；253/253 测试与 Web 构建通过。问题卡第 14 条至此全部解决。详见 [P02 复核](<docs/validation/evidence/2026-12-14-ui-page-p02-dock-buttons/p02-review.md>)。
> **2026-12-14 P01 第一幕已确认：** 第一幕遮挡层消失，标题为金色带深色描边与火焰；第二三幕过渡层无横向分界，P02/P03 回归正常。问题卡第 34 条收口；P01 相关测试 29/29，画面运行无报错。详见 [P01 当前版本复核](<docs/validation/evidence/2026-12-14-ui-page-p01-recheck/README.md>)。
> **2026-12-14 P04 设置页装饰素材已确认：** 第 31 条共用组件造型返工被用户否决，已整体回退；设置页弃用半块印章与变形提示背景，“设置已自动保存”改纯文字。问题卡第 35 条收口，第 31 条记为已决定不改。专项 21/21、Web 构建与运行检查通过。详见 [P04 设置页复核](<docs/validation/evidence/2026-12-14-settings-decor/README.md>)。
> **2026-12-14 P10 战斗页已确认：** 补拍当前战斗页后，核心“20/20”、操作提示与暂停面板均正常，用户确认“确认无误”。问题卡第 7、13④ 条完成复核；第 10、18 条用户选择暂不修、保留现状。详见 [P10 当前版本复核](<docs/validation/evidence/2026-12-14-ui-next/p10-baseline/README.md>)。
> **2026-12-14 最新抖音预览已同步：** 旧预览未包含 12-14 界面修改，已重新构建并在抖音 IDE 验证新版开场与战斗画面。新预览：<https://t.zijieimg.com/i4YjC6bV/>。详见 [最新构建与预览复核](<docs/validation/evidence/2026-12-14-ui-next/native-build/README.md>)。
> **2026-12-13 10:40 恢复 12 月 9 日战斗版：** 用户确认 A 方向截图后，已恢复旧代码绘制砖块、核心、挡板、余火球、掉落物与深青背景；保留 HUD 和 UI 修复。218 项测试、Web/Release 与抖音 IDE 编译通过，新真机预览 <https://t.zijieimg.com/i4FtVcav/>。详见 [恢复验证](<docs/validation/2026-12-13-dec9-combat-restore.md>)。
>
> **2026-12-13 10:16 战斗表现回退：** 按用户要求恢复旧版挡板、砖块、背景与掉落物表现，球保持旧映射；保留 UI 面板、九宫格、核心血量与 HUD 修复。218 项测试、Web/Release 与抖音 IDE 编译通过，新真机预览 <https://t.zijieimg.com/i4Ft65HY/>。详见 [战斗回退验证](<docs/validation/2026-12-13-combat-visual-rollback.md>)。
>
> **2026-12-13 UI 问题卡首轮修复：** 第 1–19 项已完成首轮修复，九宫格改为真实读取元数据；字体、黑边、白板素材、P02/P05/P07/P08/P10/P17 与战斗元素已修复。219 项测试、Web/Release 构建与抖音 IDE 编译通过，新真机预览 <https://t.zijieimg.com/i4Fp7LLm/>。当前等待用户真机确认；详见 [验证记录](<docs/validation/2026-12-13-ui-issue-repair-validation.md>)。
>
> 目标：从零基础开始，由 AI 执行，完成一款可参加抖音小游戏比赛的可运行、可验证、可提交作品。
>
> **2026-12-11 清理：** 已删除 MVP 的 Chrome 临时配置、Cocos 生成缓存、Python 字节码、重复素材包和 6 个未引用茶吊文件；主项目与 MVP 合计释放 1.639 GiB。162/162 自动测试、架构、Cocos 兼容和两个工作区 validator 通过。Cocos 缓存会在下次打开编辑器或构建时重新生成。
>
> **2026-12-12 前端提示词库 v3（只写了文档，未改游戏）：** 用户拍板 17 页全部做到精美、方向为“图标丰富、按钮有造型”。现行界面提示词只从 [v3 主库](docs/design/furnace-city-ui-prompt-kit.md) 和 [17 张页面卡](docs/design/furnace-city-ui-prompt-pages.md) 进入（均为草案）；旧版 v1 原地归档备案。评估发现 12-11 规划之后游戏界面没有改动、批量清单与游戏实际不符、另有 13 处功能性问题，见页面卡附录 A 与主库第 12 节。换 Agent 接手时先读 [接手总述](docs/design/2026-12-12-ui-v3-agent-brief.md)。

## 当前阶段

- [x] 建立项目目录与文档体系
- [x] 建立项目级 AI 工作规则
- [x] 完成前期资料作者归属与证据等级治理
- [x] 建立流量与传播设计基线
- [x] 核实官方比赛信息并提取完整 9 个创作方向
- [x] 完成前期调研与设计汇总
- [x] 完成留存与重复可玩性深度调研
- [x] 完成《炉火不熄》系统性体验升级研究与决策包
- [x] 完成完整 P0 每日排期、降级触发与实施准备收尾
- [x] 完成剧情玩法深度设计与调研（story v0.2 / game-design v0.2）
- [x] 完成剧情玩法细节审查与《炉火不熄》方向定稿
- [x] 按版本规则创建 furnace-fire v0.1、migration-map 与 game-design v0.4 active
- [x] 展开 GDD 级细节（订单、质量、定价、炉具、羁绊、失败结算、数据契约）
- [x] 锁定并安装 Cocos Creator 3.8.8，完成编辑器冒烟
- [x] 用户确认 v0.4 核心默认值
- [x] 初始化正式 Cocos 工程并完成抖音空构建
- [x] 完成首个 Cocos 可玩垂直切片（灯钩订单）
- [x] 完成 MVP 候选版（5 订单 + Boss、经济、羁绊、完整流程）
- [x] 完成 v0.5 定稿设计与全页面预览
- [ ] 抖音构建、真机与合规验证
- [ ] 提交材料与最终打包

> 2026-12-02 进展：白热超载体验升级、R01–R18 评审整改、终评剩余项加固与 P0 素材接入已完成，v0.1.0-rc.4 已归档。开发与文件管理约定见 [MVP 开发记录](<docs/engineering/mvp-implementation-log.md>)；证据见 [体验升级验证记录](<docs/validation/2026-12-02-mvp-experience-upgrade-validation.md>) 与 [评审整改验证记录](<docs/validation/2026-12-02-mvp-remediation-validation.md>)。
>
> 2026-12-03 进展：完成快速卡顿修复与布局收紧，砖块下沿限制为屏高 59.84%，战斗 HUD 压缩为顶部 4 行；100/100 测试、Release 构建与抖音模拟器截图通过。真机预览：https://t.zijieimg.com/i4R7DEnC/ ；证据见 [快速修复验证记录](<docs/validation/2026-12-03-v05-quick-fix-validation.md>)。
>
> 2026-12-03 真机反馈修复：缩小余火珠、略放大砖块、挡板下移，收敛后期/白热球速与震屏；修复订单器物素材映射，新增票券式订单页与五档品级纹章；完成抖音 IDE 逐页截图审计。102/102 测试、TypeScript、Release 构建与包体门禁通过，主包 1.96MB、总包 6.67MB；已归档 `v0.1.0-rc.5`。证据见 [真机反馈修复验证](<docs/validation/2026-12-03-real-device-feedback-repair-validation.md>) 与 [待补充素材清单](<docs/design/analysis/2026-12-03-mvp-asset-gap-list.md>)。
>
> 2026-12-03 正式素材：MVP 正式像素素材批次已查验通过并接入 Cocos；92 个逻辑单位、103 个登记文件、94 个引擎候选文件，专项验收 0 错误、0 警告；60 文件 / 520,672 字节已导入，抖音 IDE 15 个页面/状态回归通过，Release 已归档 `v0.1.0-rc.7`。入口见 [素材说明](<assets-source/furnace-fire/assets/mvp-formal-20261203/README.md>) 与 [接入验证](<docs/validation/2026-12-03-formal-assets-integration-validation.md>)。
>
> 2026-12-03 第三轮整改：票券稀有度签与可读选中态、神话炫彩流光与 5 日保底、图鉴收集逻辑、首次过场与铁匠店铺首页已接入；存档 schema v5，103/103 测试与抖音 IDE 8 个页面/状态回归通过，Release 已归档 `v0.1.0-rc.8`。证据见 [第三轮修复验证](<docs/validation/2026-12-03-third-round-fixes-validation.md>)。
>
> 2026-12-03 第四轮整改：过场改为点击推进并增加古风故事框，门面首页使用完整铁匠铺外立面与点击热区，铺内改用当前游戏背景，战斗背景回退旧版；球增加描边/光环，砖块增加深色底衬与金边，边界增加暗角。104/104 测试、Release 构建与抖音 IDE 13 个页面/状态回归通过，Release 已归档 `v0.1.0-rc.9`。证据见 [第四轮修复验证](<docs/validation/2026-12-03-fourth-round-fixes-validation.md>)。
>
> 2026-12-03 素材试验：完成代码绘制 Q 版农场石头、草地、木牌、水桶预览，4 个 256×256 透明 PNG 与组合图已生成；技术检查通过，尚未接入 Cocos 或真机。入口见 [农场素材代码生成预览](<_temp/farm-code-assets-preview-20261203/README.md>)。
>
> 2026-12-08 场景订单制：5 场景 25 单、横向场景大厅、失败立即重打、完成订单重玩、375/450/500 宝箱、碎片兑换、双装备槽、低噪声战斗、3 张短引导与 25 件器物图鉴已接入；121/121 测试、Debug/Release 构建、包体、26 张 Web 截图、抖音 IDE 核心链路与工作区 validator 通过，Release 归档 `v0.1.0-rc.10-scene-orders-final`。真机与盲测未完成。证据见 [场景订单制验证](<docs/validation/2026-12-08-scene-orders-validation.md>)。
>
> 2026-12-09 视觉系统重构：用户确认内容暂时过关并批准启动视觉改造。已完成视觉审计与 A/B/E 三套方向各四页、共 12 张 1440×2560 真实尺寸样张，覆盖首屏、订单、战斗峰值与结算交付；战斗样张已加入小球、大砖块与圆形炉心核心比例研究。用户选择 A·精致像素后，第一轮 token、组件与关键页面迁移已完成，产出 `v0.1.0-rc.15-pause-scene-orders`：126/126 测试、TypeScript、架构、Cocos 兼容、Release 构建、包体、30 张 Web 截图与工作区 validator 通过。iQOO 12 两轮真机视觉反馈已修复；旧每日订单入口已切断，战斗新增暂停/继续。整体素材优化清单已建立，共 88 个逻辑项；进一步完成逐页/逐场景审计，共 160 个可见素材与组件，分为 16 组、每组 10 项；另补充余火球/挡板专项 20 项，形成 B17/B18 两组，合计 180 项、18 组，并已按统一炉城像素风格生成 18 张批量样张。逐组审查结论：12 组可直接保留、6 组保留但需清理/简化；B03/B06/B15 已按审查意见重生成并通过复核，当前无待重生成组。真机复测预览：<https://t.zijieimg.com/i4NPrx9w/>。入口见 [A 方向实施验证](<docs/validation/2026-12-09-a-direction-implementation-validation.md>)、[真机自测清单](<docs/validation/2026-12-09-a-direction-real-device-self-test.md>)、[素材优化清单](<docs/design/2026-12-09-asset-optimization-checklist.md>)、[16 组批量样张总览](<docs/design/previews/2026-12-09-asset-batches/contact-sheet.png>) 与 [样张审查](<docs/validation/2026-12-09-asset-batch-sheets-review.md>)；B04 图标组已完成正式适配：11 个图标生成 32/64/128px 透明版本与 33 个配对 `.meta`，已接入 Cocos 并通过 Web/Release 构建、30 张截图和包体检查；重玩记录与纪录改用独立纪录图标，场景宝箱补齐宝箱图标，图标按钮改为自适应横向布局。进一步建立 lg/md/sm/dock 四档按钮变体，统一图标尺寸、字号、间距与内边距，文字按实际宽度测量并与图标整体居中。产出 `v0.1.0-rc.18-button-system`。真机预览：<https://t.zijieimg.com/i4NHBEnM/>。入口见 [B04 适配验证](<docs/validation/2026-12-09-b04-icon-pilot-validation.md>)。当前待真机清晰度与按钮规则复测、其余素材组适配与盲测。
>
> 2026-12-09 B05 标签/纹章：完成 10 个批量对象切片与 4 个派生星级，共 42 个透明 PNG 与 42 个配对 `.meta`；五档品级纹章、两套星级、未解锁/完成状态签和打法名牌已接入场景订单、订单说明、结算、宝箱装备与图鉴。129/129 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图和工作区 validator 通过，产出 `v0.1.0-rc.19-b05-badges`。详见 [B05 适配验证](<docs/validation/2026-12-09-b05-badge-assets-validation.md>)。
>
> 2026-12-10 B07 核心器物与炉具：按实际对象边界校准切片，完成灯钩、灯架、灯罩托、犁铧、小铜钟、分光锤、错金錾、官模、风箱与炼器核心共 30 个透明 PNG 和 30 个配对 `.meta`；五件器物接入订单/图鉴，四件炉具接入炉具铺，圆形炼器核心接入战斗。131/131 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图与工作区 validator 通过，产出 `v0.1.0-rc.20-b07-wares-tools`。真机预览：<https://t.zijieimg.com/i4NxPbBd/>。详见 [B07 适配验证](<docs/validation/2026-12-10-b07-wares-tools-validation.md>)。
>
> 2026-12-10 B08 场景器物 A：提灯环、走马灯架、钟舌、磬槌、香炉、佛前灯台、锄头、镰刀、耙齿与水关钩已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；灯市街、古寺、农庄订单与订单说明已接入。133/133 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、32 张截图与工作区 validator 通过，产出 `v0.1.0-rc.21-b08-scene-wares`。真机预览：<https://t.zijieimg.com/i4NCprQ6/>。用户指出的钟舌、走马灯架等覆盖缺口已登记到 [素材覆盖缺口账本](<docs/design/2026-12-10-asset-coverage-gaps.md>)，最终整体补材时统一复核。
>
> 2026-12-10 B09 场景器物 B：线剪、花剪、手镜、发簪环、双喜镜、茶壶钩、钢索环、锚链、锚钩与器物通用器坯已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；绣坊、渡口订单与订单说明已接入，通用器坯接入未知器物回退。135/135 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、34 张截图与工作区 validator 通过，产出 `v0.1.0-rc.22-b09-scene-wares`。真机预览：<https://t.zijieimg.com/i4Nqp5Qq/>。详见 [B09 适配验证](<docs/validation/2026-12-10-b09-scene-wares-validation.md>)。
>
> 2026-12-10 B10 角色与顾客：崔掌柜、铁匠学徒、守寺人、阿露、童伯、织坊师傅、老侃、丁九、苏儿、柳仙子已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；五场景顾客已接入，四位扩展顾客完成资源登记。137/137 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、36 张截图与工作区 validator 通过，产出 `v0.1.0-rc.23-b10-characters`。真机预览：<https://t.zijieimg.com/i4NbdyK2/>。详见 [B10 适配验证](<docs/validation/2026-12-10-b10-characters-validation.md>)。
>
> 2026-12-10 B12 战斗核心元素：余火球、老火钳挡板、五类砖块、炼器核心、小铜钟 Boss 与 Boss 护盾已完成正式适配，共 30 个透明 PNG 与 30 个配对 `.meta`；修复砖块跨格重叠与 Boss 精灵被战斗背景遮盖问题。139/139 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图与工作区 validator 通过，产出 `v0.1.0-rc.24-b12-combat`。真机预览：<https://t.zijieimg.com/i4NntPhc/>。详见 [B12 适配验证](<docs/validation/2026-12-10-b12-combat-validation.md>)。
>
> 2026-12-10 剩余 11 组统一整合：B01/B02/B03/B06、B11/B13/B14/B15/B16、B17/B18 三路并行处理并统一接入，新增 115 个逻辑素材、348 个正式 PNG；背景、面板、按钮、HUD、卡牌装备、特效、结算引导、图鉴皮肤、通用界面、球种与挡板均已接入。159/159 测试、TypeScript、架构、Cocos 兼容、Web/Release 构建、30 张截图与工作区 validator 通过，产出 `v0.1.0-rc.25-remaining-assets`。真机预览：<https://t.zijieimg.com/i4N3sWc5/>。样张固有缺口已进入 [最终补材账本](<docs/design/2026-12-10-asset-coverage-gaps.md>)。
>
> 2026-12-05 系统升级研究：完成项目现状审计与 2025-12 至 2026-12 国内外 AI 生成/辅助游戏项目 heavy 研究，形成 [完整研究报告](<deep-research-reports/2026-12-05-ai-game-upgrade-78b3/report.md>) 与 [升级决策包](<deep-research-reports/2026-12-05-ai-game-upgrade-78b3/decision-pack.md>)。用户已确认保留订单+打砖块骨架，做“爽感重构 + 打法命题 + 轻量交付叙事 + 视觉系统”升级，并确认完整 P0、A/B/E 样张标准、12 月 7—20 日每日排期与降级触发。已准备 [总实施计划](<docs/plans/2026-12-05-furnace-fire-system-upgrade.md>) 与玩法灰盒、视觉系统、素材管线三份专项计划；终稿审查建议已关闭，素材脚本旧 token 路径已修复并验证。用户已授权完整 P0，但要求暂停并换项目窗口；当前不修改游戏代码、正式设计或原始素材，未生成图片。换窗口后说 **“继续执行炉火计划”** 即从 A0 恢复。

## AI 第一次会话先读

1. [AGENTS.md](<AGENTS.md>)
2. [项目当前状态](<docs/project/STATUS.md>)
3. [比赛简报](<docs/project/competition-brief.md>)
4. [资料与来源清单](<docs/research/source-manifest.md>)
5. [文档管理制度](<docs/project/document-management.md>)
6. [技术栈](<docs/project/tech-stack.md>)
7. [路线图](<docs/project/roadmap.md>)
8. [AI 默认工作流](<docs/project/workflow.md>)

## 目录导航

| 目录 | 用途 |
|---|---|
| docs/project | 比赛简报、目录规范、文档管理、技术栈、路线图、决策、风险与项目评审 |
| docs/design | GDD、玩法、关卡、经济、UI/UX |
| docs/engineering | 架构、代码规范、构建发布、性能预算 |
| docs/validation | 测试计划、验收清单、试玩报告 |
| docs/research | 竞品、技术栈、平台、市场、比赛调研与来源 |
| deep-research-reports | 深度研究过程、证据包、终稿与引用 |
| docs/operations | 提交清单、发布记录、比赛运营 |
| docs/templates | 新文档模板 |
| game | Cocos Creator 游戏工程 |
| 魔砖 | 抖音原生空白项目与平台冒烟基线 |
| assets-source | 外部原始素材、授权证明与资产台账 |
| builds | 导出包与提交版本 |
| scripts | 工作区校验和自动化脚本 |
| tests | 引擎外自动测试与验收脚本 |
| tools | 第三方工具与本地工具说明 |
| _temp | 临时文件，不进入正式交付 |
| _archive | 用户确认后的归档内容 |

## 下一步建议

A 方向第一轮代码迁移与 Web 验收已完成，当前进入真机与盲测门禁：

1. 用 rc.28 真机预览 <https://t.zijieimg.com/i4FrN2f4/> 复核全部 18 组素材的小尺寸清晰度、层级和触摸热区；
2. 按 [最终补材账本](<docs/design/2026-12-10-asset-coverage-gaps.md>) 做一次整体补材，优先处理战斗背景、9-patch、底部坞按钮、落物语义与结算顾客情节；
3. 完成 iOS/Android 真机矩阵、30 分钟稳定性、20 次前后台切换、性能与 5 人盲测；
4. 补齐授权、TRAE 证据链与提交材料，比赛版优先“好玩 + 好看 + 可提交”。

- 方向定稿：[《炉火不熄》玩法设计方向定稿（讨论结论）](<docs/design/analysis/2026-11-30-furnace-fire-direction.md>)
- 世界观设定集：[《炉火不熄》世界观与设定集](<docs/design/2026-11-30-furnace-fire-worldbuilding.md>)
- 文本资产规格：[《炉火不熄》游戏文本资产规格（开发用）](<docs/design/2026-11-30-furnace-fire-text-assets-spec.md>)
- 文本资产卷一：[《炉火不熄》游戏文本资产 · 卷一（实物素材）](<docs/design/2026-11-30-furnace-fire-text-assets-vol1.md>)
- [MVP 正式像素素材说明](<assets-source/furnace-fire/assets/mvp-formal-20261203/README.md>)
- 剧情决策与依据：[剧情玩法深度设计与剧情决策分析](<docs/design/analysis/2026-11-30-story-gameplay-deep-design.md>)
- 细节审查：[剧情玩法细节审查与优化建议](<docs/design/analysis/2026-11-30-story-gameplay-detail-review.md>)
- 调研综合：[剧情玩法社区调研与上瘾机制综合](<docs/research/2026-11-30-community-ideas-and-addiction-research.md>)
- 汇总视图：[前期调研与设计汇总](<docs/research/2026-11-29-research-and-design-synthesis-by-trae.md>)
