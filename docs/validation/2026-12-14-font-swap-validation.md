---
title: 全局字体切换验证（霞鹜文楷 / 思源宋体）
status: active
owner: AI
created: 2026-12-14
updated: 2026-12-14
source: 用户指定两款免费开源字体；官方 GitHub 发行原文件；fontTools 子集；Cocos Web 实跑截图与构建日志
tags: [font, ui, open-source, ofl, validation]
---

# 全局字体切换验证（霞鹜文楷 / 思源宋体）

- 状态：**完成。对话框正文已换霞鹜文楷，按钮与标题已换思源宋体，Web 实跑截图确认生效。**
- 用户要求：对话框正文用霞鹜文楷（lxgw/LxgwWenKai），按钮文字用思源宋体（adobe-fonts/source-han-serif），均为免费开源字体。

## 1. 字体来源与授权

| 用途 | 字体 | 官方来源 | 原文件版本 | 授权 |
|---|---|---|---|---|
| 对话框正文 | 霞鹜文楷 Regular | github.com/lxgw/LxgwWenKai | v1.530 | SIL Open Font License 1.1 |
| 标题 / 按钮 | 思源宋体 Source Han Serif SC Bold | github.com/notofonts/noto-cjk（Source Han Serif 同字形） | main 分支 | SIL Open Font License 1.1 |

- 说明：思源宋体在 Google Noto 侧对应 Noto Serif CJK，与 Adobe Source Han Serif 为同字形字体；项目沿用既有 Noto Serif CJK 官方来源，保持来源一致。
- 授权文件已随字体落盘：`OFL-LXGWWenKai.txt`、`LICENSE-NotoSerifCJK.txt`，位于 `game/assets/{p0,v05}/fonts/`。
- 原文件下载到 `_temp/font-swap/`，SHA256 记入子集清单，出处可追溯。

## 2. 字体处理

- 用 `fontTools` 按统一游戏字符集裁剪，**1463 字，两款字体零缺字**。
- 字符集来源：全部 `game/assets/scripts/**/*.ts` + `game-guide-v0.5.md` + `game/content/text-assets/*.json` + 既有子集清单全部历史字符。
- 每款字体产出 OTF 与 `-cocos.ttf` 两份（内容一致，仅扩展名不同，Cocos 以 `ttf-font` 导入器识别后者），并生成对应 `.meta`。
- 霞鹜文楷子集 647408 字节；思源宋体子集 925996 字节，体量与旧字体相当，未撑大包体。
- 覆盖校验 `scripts/check-font-coverage.py`（已把新字体纳入检查列表）：4 份字体 × 953 字，缺字 0，结果 PASS。

## 3. 代码接线

| 槽位 | 改前 | 改后 | 适用范围 |
|---|---|---|---|
| `font.body` | NotoSansSC 思源黑体 | LXGWWenKaiSC 霞鹜文楷 | 对话框正文、一般正文 |
| `font.title` | NotoSerifSC 思源宋体 Bold | 不变 | 大号标题（≥34） |
| `font.button` | 不存在（按钮共用 font.body） | 新增，NotoSerifSC 思源宋体 Bold | 所有按钮文字 |

- `asset-manifest.ts`：三个字体资源路径与 `P0_FONT_IDS`、`P0_ASSET_MANIFEST` 同步更新。
- `AssetCatalog.ts`：`v05.font.button` 纳入字体加载分支，`getFont()` 支持按钮槽位回退。
- `GrayboxView.ts`：按钮创建处改用 `font.button`；`applyAssetFonts()` 按 `ButtonLabel` 节点名区分按钮与正文，避免资源加载后覆盖回正文。
- 样式、字号、布局坐标、点击热区均未改动。

## 4. 验证结果

- 单元测试：264 项中 252 通过，12 项失败均为 `asset-batch-20261209/.../manifest.json` 缺失（历史素材清理遗留，与字体无关）。字体/资源相关测试 `design-tokens`、`graybox-core`、`remaining-assets-integration` 全通过（18/18）。
- 架构门禁 `check-architecture.mjs`：PASS；Cocos 兼容门禁 `check-cocos-compat.mjs`：PASS。
- Cocos Creator 3.8.8 Web-mobile Release 构建：日志 `build Task (web-mobile) Finished`，51 秒完成。
- 构建产物确认：`assets/main/index.js` 与 `p0/config.json`、`v05/config.json` 均引用新字体 UUID 与文件名，资源已入包。
- Web 实跑截图（CDP，390×844 @2x）：
  - `_temp/font-swap/runtime-01-home.png`：首屏三幕引导。对话框正文为霞鹜文楷手写楷意；"点击继续"按钮、"炉火不熄"标题为思源宋体衬线字形，两款字体同屏区分清晰。
  - `_temp/font-swap/runtime-03-lobby.png`：订单列表。器物名与状态文字为思源宋体，排版正常无溢出。
  - `_temp/font-swap/font-preview.png`：字体对照样张（正文/按钮/标题/授权说明）。
- 字体预览样张：`_temp/font-swap/font-preview.png`。

## 5. 已知限制与后续

- 本次仅重裁 p0 与 v05 字体子集，抖音 bytedance-mini-game 构建与真机验证未执行；按项目门禁，提交前仍需跑抖音构建与真机截图。
- 大字号（≥34）正文仍走 `font.title`（思源宋体），属既有标题语义，非缺陷。
- 12 项历史素材清单缺失与本次改动无关，另行登记处理。
- 临时文件位于 `_temp/font-swap/`，按项目规则由用户确认后再决定是否清理。
