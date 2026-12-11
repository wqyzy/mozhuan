# MVP 正式像素素材批次 · 2026-12-03

本目录是《炉火不熄》MVP 正式美术批次，统一为“炉城·明亮田园像素风”。

- 规格：`docs/design/2026-12-03-mvp-formal-asset-batch-spec.md`
- 清单：`manifest.json`
- 验收：`validation.json`（pass，92 个 ID，103 个登记文件）
- 接触表：`previews/contact-sheet-*.png`
- 引擎候选：`engine-ready-manifest.json`

## 目录

- `ui/`：订单票券与 9-patch 元数据
- `badges/`：五档品级纹章
- `wares/`、`customers/`、`customers-extra/`：器物与人物
- `tools/`、`cards/`、`boss/`：炉具、改炉卡与 Boss 分层
- `results/`、`tutorial/`、`layouts/`、`codex/`：结算、说明、砖阵与图鉴
- `share/`、`effects/`、`skins/`、`banners/`：分享、白热、皮肤与横幅
- `backgrounds/`：铺子与战斗关键帧
- `scenes/`：场景原始生图、原生像素图与生成清单
- `prompts/`：场景提示词

## 使用边界

1. 本批次未导入 Cocos，未修改场景、Prefab、动画或 `.meta`。
2. 接入时按 `engine-ready-manifest.json` 选择文件；9-patch 必须同时读取 JSON。
3. 场景原始生图只读保留；正式导出使用 `backgrounds/` 中文件。
4. 分享模板不烘焙文字与二维码，运行时按 layout JSON 填充。
5. `ART-020` 复用既有音频与字体，新增文本后仍需重新子集化并做真机测试。
