---
title: 项目当前状态
status: active
owner: AI
created: 2026-11-30
updated: 2026-12-16
source: 项目会话收尾对账与 furnace-fire 基线收口
tags: [status, handoff, current, furnace-fire]
---

# 项目当前状态

> **2026-12-16 发布规则沉淀：** MVP 日常开发默认只生成预览二维码；里程碑、比赛提交需要测试通道版本或用户明确要求时，按 [抖音预览与测试通道上传 SOP](<../operations/douyin-preview-upload-sop.md>) 执行。侧边栏复访已列为测试通道必接能力；上传超时先核实远端，不盲目重传；每次上传保存回执并标注未提审、未上线边界。

> **2026-12-15 P08 选炉具页重排、改炉卡对齐实测与渡口茶吊同风格素材（v0.1.0-rc.34-p08-layout-tea-lift）：** P08 改为“订单框 → 开炉 → 炉具选择大框”（三者同宽 636px），默认不带炉具直接开炉、选中炉具后按钮显示“开炉 · 炉具名”，选中行加铜橙描边与“已选”；改炉三/四选一卡片固定列实测素材同在 x=-222、文字左界同在 -176；按 B09 风格重做茶吊（32/48/64/128 四档）并接入 `v05/formal/b09-scene-wares/tea-lift-128`，旧平面图标保留未删。实跑 21/21、专项 55/55、全量 293/309（16 项既有失败）；抖音 Release 归档 `v0.1.0-rc.34-p08-layout-tea-lift`（2,252 文件、20,497,926 B，主包 2,119,977 B、余量 473,594 B；zip 17,053,743 B，SHA-256 `793B991A6B66CD0202B8EDD7FA12D73550612B2DAD2CD0B07305F2AB715BFAC3`）。未生成新真机预览二维码、未提交 Git。详见 [验证记录](../../../douyin-minigame-competition-mvp/docs/validation/2026-12-15-p08-layout-tea-lift-validation.md) 与 [证据目录](../../../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-p08-layout-tea-lift/README.md)。

> **2026-12-16 三处界面修复已确认并上传抖音测试通道（v0.1.0-rc.35-sidebar-publish）：** 用户确认的三处修复（改炉三/四选一固定图文列、古寺订单逐单得分、首页四入口固定图文列）已随最新 Release 重新构建。首次上传被平台预检拦截——小游戏必接侧边栏复访能力；补充宿主支持检测、来源识别和设置页“去抖音首页侧边栏”入口后重新上传成功：版本 0.1.0，测试通道链接 https://t.zijieimg.com/i4Y7ePaf/ 。全量 299/312（13 项既有失败），定向 104/104，对齐与得分真实运行 35/35、侧边栏入口实跑 6/6，TypeScript、UI 规格、架构、Cocos 兼容、工作区与发布包校验通过；归档 rc.35（2,254 文件、zip 17,054,065 B，SHA-256 `BEF5ED8F…266E18A0`）。**本次是测试通道上传，不等于正式提交审核或公开上线，也未做新的真机复验。** 入口：[发布验证](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-16-publish-sidebar-validation.md>)、[上传回执](<../../../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-16-publish-alignment-fixes/upload-receipt.json>)。

> **2026-12-15 P08 空态返回按钮改造（MVP 工作树）：** 没有炉具时，小号“去铺子”已改为与“开炉”等宽等高的“返回”，去掉图标并返回本场景接单页。P08 专项 8/8、全量 287/300（13 项既有失败）、UI 规格/架构/Cocos 兼容/工作区校验通过；Web 调试包真实触摸确认返回接单页、开炉进战斗、有炉具状态无返回按钮，console error 0、exception 0。未重打抖音 Release 包、未生成新真机二维码、未提交 Git。详见 [MVP 验证记录](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-15-p08-return-button-validation.md>)。

> **2026-12-15 B05 星星素材重处理与精品/神品统一改用普通星（MVP 工作树）：** 用户反馈不要精品/神品点亮星，统一用普通点亮星/未点亮星并重做普通星素材。修改 `GrayboxView.makeStarRating` 固定使用 `star.standard.filled/empty`；新增 `scripts/process-b05-stars.py` 重做普通星（白星保留白色填充、剥离浅色边、96px 居中方形画布），精品/神品资源改为普通星别名；主仓库 B05 focus/HTML 同步。重建 `web-mobile` 与抖音 Release，实跑 P16 全部为普通星节点、console error 0，归档 `v0.1.0-rc.33-stars`（2,244 文件、20,482,786 B；zip 17,037,928 B，SHA-256 `E5BDDE56432864D6F5F24A7D101BA214522B473C8EC764DFF78E249E95CE0B47`）；全量 292/308（16 项既有失败）。入口：[验证记录](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-15-b05-stars-reprocess-validation.md>) 与 [证据目录](<../../../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-b05-stars-rework/README.md>)。

> **2026-12-15 B10/B11 角色与卡牌/落物/道具图标重处理并重新打包（MVP 工作树）：** 用户反馈 B10 角色与 B11 改炉卡/落物/道具两组样张“存在同样问题”。重写 `scripts/process-b10-characters.py`（整张样张漫水去背景容差 90，连通域提取完整角色与道具，修复旧 v2 裁切）、新增 `scripts/process-b11-assets.py`（卡片内缘框 + 清洗圆角角块/边框碎片，保留高光，拆分第 9/10 格），24 个素材统一最长边 96px 居中到 128×128 方形画布；主仓库 B10 focus/characters/HTML 同步。重建 `web-mobile` 与抖音 Release，实跑 console error 0，归档 `v0.1.0-rc.32-b10-b11-icons`（2,244 文件、20,474,974 B；zip 17,031,577 B，SHA-256 `394CEE53107BCA9A4994CFBC77932D475BAB199C54C0117D07D7614B291BA02E`），包内 72 张 native PNG 与源逐像素一致；全量 285/301（16 项既有失败）。入口：[验证记录](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-15-b10-b11-icon-reprocess-validation.md>) 与 [证据目录](<../../../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-b10-b11-icon-rework/README.md>)。

> **2026-12-15 B07/B08/B09 器物与炉具图标重处理（去白边、去残留、等大居中，MVP 工作树）：** 用户反馈素材清单里 9 个“游戏实跑在用”图标（错金錾、风箱、分光锤、官模、灯钩、灯架、灯罩托、犁铧、小铜钟）同样存在白边、残留线、大小不一与内容被裁。重写 MVP 的 `scripts/process-b07-wares-tools.py` 并同步重写 `process-b08-scene-wares.py`、`process-b09-scene-wares.py`（B08/B09 旧 16% 边距裁剪切物体且带卡片边框线）：样张主色去背景 + 8 连通域清洗噪点/圆角角块/细长残留 + 纸色空洞透明化（按种子 B-G 排除火焰等高光）+ 最长边统一 96px 居中 128px 画布，输出 32/48/64/128 四档；共 30 个素材，`.meta` uuid 不变，v05 清单 30 个 48px 物料哈希同步。Cocos 3.8.8 重建 `web-mobile` 实跑：炉具铺/选炉具页 4 个炉具图标节点 48×48、可见高度均 36px、中心偏移 0；五个场景订单页 25 个场景器物 `.medium` 图标节点 96×96、可见高度均 72px（花剪 70px）、中心偏移 ≤1px；console error 0、exception 0；专项 6/6、全量 284/300（16 项既有失败，与本次无关）；架构、Cocos 兼容、UI 规格通过；运行时素材使用清单重跑 1009 张、observed 116 不变。已用新素材替换旧素材并重新打包：主仓库 `focus` 展示包 B07/B08/B09 的旧 PNG、清单、脚本、`focus-assets.json` 与展示页内嵌数据同步为新素材；抖音 Release 重建归档为 `v0.1.0-rc.31-b07-b09-icons`（2,244 文件、20,598,810 B；主包 2,117,877 B、余量 372,710 B；zip 17,155,955 B，SHA-256 `F81C1412DE3E6F1D01DD7B1392FCEEF0003B6D900FE4ACC96F0647D69A6E62B9`），包内 120 张 native PNG 与新素材逐像素一致；未生成新真机预览二维码。入口：[验证记录](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-15-b07-b09-icon-reprocess-validation.md>) 与 [证据目录](<../../../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-b07-b09-icon-rework/README.md>)。

> **2026-12-15 B04 快捷按钮图标重处理（去白边与等大居中，MVP 工作树）：** 用户反馈 P02 首页四个快捷按钮的图标“图鉴右侧带白边、按钮上大小不一、位置有的居中有的偏下”。重写 MVP 的 `scripts/process-b04-icons.py`：整格 1% 边距裁剪、8 连通域清洗噪点与贴边残留线、按 alpha 包围盒把最长边统一缩放到 96px 居中到 128px 画布；重处理 8 个图标（炉具/宝箱/图鉴/设置/分享/返回/日历/场景地图），`coin`/`fire` 保持原文件不动（资源条运行时归一），全部 `.meta` uuid 不变。Cocos 3.8.8 重建 `web-mobile` 实跑：四个快捷按钮图标节点 48×48、垂直偏移 0，运行时贴图 alpha 可见最长边均 36px、中心偏移 0，console error 0、exception 0；P02 专项 20/20、全量 284/300（16 项既有失败，与 B04 无关）；运行时素材使用清单已重跑同步（1009 张、observed 116 不变）。未重打抖音 Release 包与真机预览。入口：[验证记录](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-15-b04-icon-reprocess-validation.md>) 与 [证据目录](<../../../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-b04-icon-rework/README.md>)。

> **2026-12-15 三档宝箱素材与订单结算“继续 / 返回首页”（MVP 工作树，v0.1.0-rc.30-scene-chests）：** 实际开发位于 MVP 工作树。订单页用青铜、白银、黄金各“关闭 / 打开”两张共六张像素宝箱替换原圆形图标，对应 375 / 450 / 500 场景总分，锁定压暗、可开原色、已开切打开图；成功与失败结算改为“继续 / 返回首页”，继续回本场景订单页可选其他订单或重玩本单，返回首页保持原行为。真实触摸 12/12、专项 45/45、全量 287/300（13 项既有失败）；Web/抖音 Release 重建与发布/包体校验通过（主包 2,118,042 B、总包 20,631,943 B），归档 `builds/v0.1.0-rc.30-scene-chests/`；未生成新真机预览二维码。入口：[验证记录](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-15-scene-chests-continue-validation.md>) 与 [截图证据](<../../../douyin-minigame-competition-mvp/docs/validation/evidence/2026-12-15-scene-chests-continue/README.md>)。

> **2026-12-14 用户 UI 素材全页面更换（MVP 工作树）：** 用户确认两页效果后批准推广，P01–P17 已按“大页用首页大页 v3、订单小页与浮层用订单小页原版”完成接入。258/270 测试、Web/抖音 Release 构建、21 张运行截图与包体门禁通过；未生成新真机二维码，等待用户最终视觉确认。详见 [MVP 全页面更换验证](<../../../douyin-minigame-competition-mvp/docs/validation/2026-12-14-user-ui-full-rollout-validation.md>)。

> **2026-12-15 运行时素材使用清单（实跑确认版 · 唯一现行素材统计）：** 在 2026-12-15 13:05 的 Web 构建上真实跑完 17 个界面、25 单订单实战、29 场战斗、61 个检查点、58 张截图（控制台 0 报错、0 异常），把运行包内 1009 张图片逐张判定为：实跑确认在用 116、实跑未见·已登记（启动会加载）297、实跑未见·仅打包 596、未进运行包 0。每张卡片明确标注实跑结论（游戏实跑在用 / 未见·已登记 / 未见·仅打包 / 未进包），弹窗附实跑画面截图与出现位置；按 48 个来源分组展示原图、提示词与切割处理结果，并提供来源分类筛选。旧的 12-13 图片资产清单、12-14 按界面分类素材清单与 12-14 运行时取证报告及其验证记录、脚本已按用户确认删除。入口：[运行时素材使用清单（HTML）](<../design/2026-12-15-运行时素材使用清单.html>)、[生成记录](<../validation/2026-12-15-runtime-asset-usage-report.md>)、[原始取证与截图](<../validation/evidence/2026-12-15-runtime-asset-trace/>)、[生成脚本](../../scripts/asset-inventory/README.md)。

> **2026-12-14 B02/B15/B17/B12/B18 源素材清理：** 按用户确认，B02/B15/B17 原始批次图保留、切割处理素材废弃；B12/B18 原始与后处理素材全部废弃。共删除 341 个文件、24,088,497 字节；游戏内五组运行副本均保留，当前游戏不受影响。主项目与 MVP validator 通过。详见 [清理清单](<../validation/2026-12-14-b02-b15-b17-b12-b18-cleanup-manifest.json>)。

> **2026-12-14 像素按钮边框六变体：** 已按用户提供的边框参考生成 2 种比例 × 3 种变体，共 6 张透明底像素按钮 PNG，并保存总览图、manifest 与可复现脚本。后续游戏 UI 按钮按 [像素按钮边框规范](<../design/2026-12-14-像素按钮边框规范.md>) 执行。6 张素材均通过 RGBA、二进制 Alpha、透明四角、不透明中心与 4x 最近邻校验；工作区 validator 通过。

> **2026-12-14 B05 原图勋章复刻与接入：** 用户确认后续“复刻像素出图”统一按 [原图像素复刻标准](<../design/2026-12-14-原图像素复刻标准.md>) 执行。五枚品级勋章直接从原始 `batch-sheet.png` 提取，保留高清透明母版，并替换 MVP 游戏中的 15 个旧切割版 PNG；资源 ID 与 `.meta` 不变。B05 专项 2/2、MVP 全量 253/253、Web 构建与 31 张运行截图通过，五枚勋章在订单、装备和图鉴实际显示。详见 [接入与清理验证](<../validation/2026-12-14-b05-source-badge-integration-validation.md>)。

> **2026-12-14 淘汰素材与临时测试文件清理：** 用户确认“按清单全部删除”后，旧图片归档、B10 旧版归档、主项目与 MVP 的全部 `_temp` 内容、空 `.screenshots` 和废弃 B05 试验计划已永久删除，共 34,540 个文件、约 1.97GB；正式素材、原图母版、游戏资源和验证证据保留。主项目与 MVP 临时目录均为空，最终删除错误 0。详见 [删除清单](<../validation/2026-12-14-cleanup-delete-manifest.json>)。

> **2026-12-13 图片资产总盘点与废旧素材归档（历史记录）：** 当轮全项目扫描 1380 个图片文件并归档 508 个废旧素材；归档文件后于 2026-12-14 按用户确认永久删除。三类重点素材已整理为 [生成说明专题页](<../design/2026-12-13-三类重点素材生成说明.html>)，包含原始提示词、批次样张、切割坐标与当前接入状态；删除记录见 [删除清单](<../validation/2026-12-14-cleanup-delete-manifest.json>)。旧的图片资产清单、清理候选/核对、白名单、人物复核页及对应验证记录已由 2026-12-15 运行时素材使用清单取代并删除。

> **2026-12-12 界面提示词库 v3（只写了文档）：** 用户拍板 17 页全部做到精美、方向为“图标丰富、按钮有造型”。现行入口在 MVP 工作树：[v3 主库](<../../../douyin-minigame-competition-mvp/docs/design/furnace-city-ui-prompt-kit.md>) 与 [17 张页面卡](<../../../douyin-minigame-competition-mvp/docs/design/furnace-city-ui-prompt-pages.md>)，均为草案，待用户确认页面卡开头的 17 件事。换 Agent 接手时先读 [接手总述](<../../../douyin-minigame-competition-mvp/docs/design/2026-12-12-ui-v3-agent-brief.md>)。评估发现 12-11 规划之后游戏界面没有任何改动、素材批量清单与游戏实际不符、另有 13 处功能性问题（见页面卡附录 A）。游戏代码和素材未改，未提交 Git。
>
> **2026-12-11 交接：** 最新可玩候选为 `v0.1.0-rc.28-ui-polish`，实际开发位于 `D:/ccproject/douyin-minigame-competition-mvp` 的 `feature/mvp-framework`。用户在新对话发送 **“继续炉火”** 时，先读 [跨会话交接与恢复指南](<2026-12-09-furnace-fire-handoff.md>)，不要按本文件下方的旧阶段描述重复准备。
>
> **2026-12-11 清理：** A 批工作区瘦身已执行，释放 1.639 GiB；162/162 自动测试、主项目与 MVP validator、架构和 Cocos 兼容检查通过。备份、旧构建、正式证据、原始素材和两个开发工作树保留。详见 [清理审计](<2026-12-11-workspace-cleanup-audit.md>) 与 [清理验证](../validation/2026-12-11-workspace-cleanup-validation.md)。
>
> **2026-12-11 归档审计与提交：** 审计发现正式文件未提交、rc.19–rc.27 构建归档不完整、v0.6-scene-orders 版本包缺失、索引与台账落后等问题。现已按用户授权完成主项目 `32d049b`、MVP `ca2141b` 与构建归档 `574cf03` 本地提交；尚未推送远端。构建完整性、设计版本包、索引与台账仍需后续修复，详见 [归档合规审计](<2026-12-11-archive-compliance-audit.md>)。

> 本文件只记录“现在时”。历史决策见 decision-log，详细讨论见各纪要。

## 当前阶段

**四大问题已全部闭环，项目进入开发执行期。** 当前基线为 furnace-fire v0.1 + game-design v0.4 active；Cocos 正式工程、构建、抖音 CLI/编译/预览与首次真机启动均通过。后续工作按开发 Backlog 推进，不再作为准备度阻塞。

Mnemon Native CLI 与项目 Store 已建在 D 盘，并写入 10 条长期 Insight；DSH 已配置 cliPath，重启后应自动发现该 Store。

每日固定触发语已配置：“开始今天的游戏开发”自动开工检查，“结束今天的开发工作”自动收尾与清理候选审查。

文本资产卷二已完成：P0 的 5 张订单、5 件产物、4 炉具、4 落物、3 改炉卡、1 羁绊均已写成可直接接入的文案；全量 33 张订单与 33 件器物已导出 JSON，并通过自动校验。入口见 [文本资产卷二](../design/2026-12-01-furnace-fire-text-assets-vol2.md)。

P0 素材已批量完成：81 项视觉、音频与字体资产覆盖 64 项 P0 剧情/玩法内容，引擎可用约 1.31MB，自动验收通过。入口见 [P0 素材批量交付](../design/2026-12-01-p0-asset-batch-delivery.md)。

已完成 GitHub/X 纯代码游戏素材提示词调研，整理出模块化城镇、语义场景、确定性生成与评审循环四类方法，见 [调研文档](../research/tech-stack/2026-12-01-code-generated-game-asset-prompts.md)。

已复核 X 推荐的 awesome-gamedev-agent-skills：其 create-game-assets 是 AI 图像生成 + 确定性标准化 + QA/来源记录流程，不是纯代码素材生成器；可借鉴 manifest、asset_report 和接触表方法，见 [补充调研](../research/tech-stack/2026-12-01-code-generated-game-asset-prompts.md)。

已复核 DSH Game Studio：其素材能力是代码绘制占位 + OpenAI/Codex 图像候选 + 人工选择替换，包含资产槽、费用确认、透明/取景检查、ASSETS.json 和版本回滚；不是 Cocos 纯代码城镇生成器，可借鉴其资产槽与候选验收流程。

已分析用户提供的雪景像素素材三图：判断为 AI 辅助或人工像素绘制后切模块的场景资产包，不是简单纯代码从零生成；具体模型无法从压缩预览图确认，见 [制作方式分析](../research/tech-stack/2026-12-01-pixel-asset-production-analysis.md)。

已完成雪地石路像素生图验证：使用 sensenova-u1.6-lite 直接栅格生图，再降至 360×480 原生像素网格、收敛 64 色并最近邻放大至 1080×1440；提示词、原图、后处理与对比图已保存，见 [像素生图提示词](../design/2026-12-02-pixel-snow-scene-prompt.md)。

已完成明亮繁华田园城镇素材：城镇主背景与模块素材表均为 3240×4320，原生网格 540×720、96 色，自动与人工验收通过；尚未导入 Cocos，见 [城镇素材说明](../design/2026-12-02-prosperous-town-prompt.md)。

已完成同风格半间炉店铺周边与门面两张 3240×4320 图片，原生网格 540×720、96 色，验收通过；周边图店招文字已替换为无字木牌。随后按用户反馈，以门面图为参考修正周边图中的店铺，使两层木构、炉口、烟囱、灯笼和店招保持一致，原街道、邻里、菜畦、水井与行人保留；修正版验收通过，见 [店铺素材提示词](../design/2026-12-02-ban-jian-lu-shop-prompts.md)。

已分析 SpriteCook：其像素角色、动画、Tileset 和 UI kit 能力有特色，但当前《炉火不熄》背景素材已够用、角色动画非 P0 必需、无 Cocos 专用导出且免费额度有限，建议暂不安装订阅；后续若需角色精灵可先用免费额度小测，见 [SpriteCook 可用性分析](../research/tech-stack/2026-12-02-spritecook-review.md)。

已沉淀可复用的“炉城·明亮田园像素风”规范、机器可读提示词模板和通用生成脚本；脚本已用现有原图测试，输出 540×720、96 色并最近邻放大至 3240×4320，见 [像素风复用规范](../design/2026-12-02-furnace-city-pixel-style-guide.md)。

已按最新 MVP v0.5 素材清单逐项生成 45 项、95 个素材单位，统一为炉城·明亮田园像素风；260 个登记文件，专项验收 0 错误、0 警告，尚未导入 Cocos。弹球板已修订为黄铜碰撞条与不碰撞装饰，见 [v0.5 素材批量交付](../design/2026-12-02-v05-asset-batch-delivery.md)。

已按 MVP 待补充素材清单完成正式像素素材批次：19 个视觉 ID 全部产出，92 个逻辑单位、103 个登记文件、94 个引擎候选文件；专项验收 0 错误、0 警告，已同步 MVP 工作树，尚未导入 Cocos。入口见 [批量交付](../design/2026-12-03-mvp-formal-asset-batch-delivery.md) 与 [专项验收](../validation/2026-12-03-mvp-formal-assets-validation.md)。

已按用户确认删除早期 C 方向、旧 SVG 场景升级包（灯市街、半间炉、城镇模块）、淬水河埠 SVG 场景和非像素风测试样张及对应文档/临时文件；P0 和当前像素风素材保留。P0 清单中的旧样张来源引用已清理，压缩包已重建并重新验收通过。

## 四大核心问题

| 问题 | 状态 | 说明 |
|---|---|---|
| Q1 技术框架与并行模型 | 已闭环 | Cocos 3.8.8 + TypeScript；正式工程、构建与抖音编译通过；接口契约、MCP 回退与集成频率已文档化 |
| Q2 开发准备度 | 已闭环 | 七项准备度已按当前基线重审；工程、构建、CLI、预览与首次真机启动通过；实测、样张与 TRAE 采集移入开发 Backlog |
| Q3 MVP 定义 | 已闭环 | furnace-fire v0.1 + game-design v0.4 active；核心契约、P0/P1/P2 与降级线已经用户确认 |
| Q4 跨会话治理 | 已闭环 | GitHub 远程、标签、干净克隆、D 盘备份、每日自动备份与真实恢复演练均通过 |

## 当前版本

- GDD：game-design v0.4 / active。
- 故事：furnace-fire v0.1 / active。
- 核心契约：[v0.4/core-contract.md](../design/game-design/versions/v0.4/core-contract.md)。
- 范围：[v0.4/scope.md](../design/game-design/versions/v0.4/scope.md)。
- 假设：[mvp-hypotheses.md](../design/mvp-hypotheses.md)。
- 旧 game-design v0.1–v0.3 与 shadow-puppet-apprentice 均仅保留追溯。

## 待用户确认

1. 外显名用《炉火不熄》还是《魔砖：炉火不熄》（不阻塞开发）。
2. P0 素材包、当前像素风城镇/店铺样张与 MVP 正式素材批次已完成，待导入 Cocos 并做真机/盲测验收。

## 下一步

1. 从 feature/graybox-wip 恢复灰盒开发，完成 1 个手工订单 + 1 个程序变体。
2. 把 MVP 正式素材批次导入 Cocos 灰盒，优先替换订单票券、品级纹章、器物/人物、铺子与战斗场景、Boss，并做 5 人盲测。
3. 优化主包包体至 ≤4MB、总包 ≤20MB。
4. 完成 iOS/Android 真机矩阵、30 分钟稳定性与性能实测。
5. TRAE 插件授权与证据留痕从开发第一天开始。
6. 时间不足按先无尽、再每日种子降级，不压缩真机、盲测和提交门禁。

## Git 检查点

- 基线提交：`80d5316 feat: establish furnace-fire executable baseline`
- 记录提交：`29aba3a docs: record GitHub remote and successful push`
- 标签：`baseline-2026-12-01`、`furnace-fire-baseline-v0.1`
- 干净克隆 validator：通过（42 目录 / 127 文件 / 13 根目录）。
- 远程：`origin -> https://github.com/wqyzy/mozhuan.git`；main、WIP 分支与全部标签已推送，本地与远程同步。
- D 盘备份恢复演练：通过（恢复提交 ce39b15，validator 42/120/13）。

## 阻塞与风险

- 主包包体约 5.62MB，需优化至 ≤4MB。
- 真机稳定性、性能与完整设备矩阵待实测。
- TRAE 参赛证据链尚未开始采集。
- 经济闭环、B 方案留存与失败结算仍需灰盒和盲测验证。
