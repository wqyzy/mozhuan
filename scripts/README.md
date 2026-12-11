# 自动化脚本

- start-session.ps1：会话启动一键检查（fetch/pull、validator、STATUS、未完成任务、最近提交）。
- start-day.ps1：每日开工准备（会话状态、风险、待办、构建、抖音工具、记忆）。
- end-day.ps1：每日收尾（今日提交、未提交改动、未跟踪文件、临时/日志/生成目录清理候选）。
- validate-workspace.ps1：检查目录、必需文档、根目录整洁度、frontmatter、链接、Git 跟踪和当前基线指针。
- validate-text-assets.ps1：检查《炉火不熄》文本 JSON 的编号唯一、必填字段、P0 数量、价格、字数、占位符、禁用词与事件引用。
- validate-p0-assets.py：检查 P0 素材清单、文件哈希、图片尺寸、SVG、WAV/MP3、字体用字与剧情覆盖矩阵。
- generate-pixel-scene.py：调用 sensenova-u1.6-lite 生图，并完成原生像素网格、96 色收敛、最近邻放大、PNG/JPG 与 manifest 记录；支持已有栅格图后处理。
- generate-mvp-formal-assets.py：生成 MVP 正式像素素材批次，输出精灵、UI、场景、接触表、manifest、引擎候选清单与专项验收；支持 `--verify-only`。
- generate-v05-core-assets.py：确定性绘制余火珠、老火钳、砖块、核心、护盾、器坯与反馈特效。
- generate-v05-ui-assets.py：绘制明亮像素 UI、按钮状态、标签、图标与卡框。
- generate-v05-scenes-content.py：生成/重采样 v0.5 背景并绘制器物、顾客、炉具与改炉卡图标。
- generate-v05-audio-fonts.py：合成 v0.5 音效/BGM，并生成 Noto 字体子集。
- validate-v05-assets.py：对账 45 项素材清单，检查尺寸、透明底、色板、哈希、音频与字体缺字。
- build-v05-delivery.py：汇总总清单、覆盖矩阵、导入候选、总览与交付压缩包。
- backup-workspace.ps1：把仓库与 Mnemon 数据复制到 D 盘项目旁独立备份目录，保留 30 天；由 Windows 计划任务每天 23:30 执行。
- prepare-bytedance-build.ps1：把原生项目的正式 AppID 写入 Cocos 抖音构建产物，并检查启动文件齐全。
