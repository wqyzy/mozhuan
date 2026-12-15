# P08 选炉具页重排、改炉卡对齐与渡口茶吊素材 · 证据目录（2026-12-15）

对应验证文档：[P08 选炉具页重排、改炉卡固定列对齐与渡口茶吊同风格素材验证](../../2026-12-15-p08-layout-tea-lift-validation.md)。

## 图片（390×844@2x 实跑整页截图）

- `01-ferry-orders-tea-lift.png`：渡口订单列表——茶吊（新像素茶吊）与壶钩/缆环/锚链/锚钩同系列，首行“当前可接 46 炉钱”。
- `02-ferry-order-intro-tea-lift.png`：茶吊订单说明页——大图核对新茶吊提梁、吊环、铜箍与高光。
- `03-p08-tool-select-none.png`：P08 默认态——订单框 → 开炉（636 宽，与订单框同宽）→ 炉具选择大框；不带炉具行带铜橙描边与“已选”。
- `04-p08-tool-select-split-hammer.png`：真实触摸选“分光锤”——主按钮显示“开炉 · 分光锤”，分光锤行描边并显示“已选”。
- `05-p08-tool-select-gold-chisel.png`：改选“错金錾”——主按钮显示“开炉 · 错金錾”，选中标记移到错金錾行。
- `06-p08-tool-select-empty.png`：无炉具空态回归——开炉与返回同为 540×96。
- `07-p12-choice-three-cards.png`：真实打到核心半血的三选一——三张卡片图标同在 x=-222、文字同从 -176 开始。
- `08-p12-choice-four-cards.png`：上元灯器羁绊四选一——四张卡片列对齐，第 4 张长文案缩到 19px 不移动列。
- `compare-128.png`：新茶吊 128px 与 B09 壶钩、缆环、锚钩、手镜同屏对比。

## 数据与日志

- `p08-layout-tea-lift-evidence.json`：运行时节点探针——P08 面板/按钮/行/图标/文字坐标，选中标记与主按钮文案，真实触摸后屏幕状态，三选一/四选一卡片图标与文字列坐标，21 项检查与 console error / exception 计数。
- `logs/runtime-capture.log`：实跑取证脚本输出（ok=true，consoleErrors=0，exceptions=0）。
- `logs/targeted-tests.log`：专项 55/55 通过。
- `logs/full-tests.log`：全量 293/309（16 项既有失败）。
- `logs/check-architecture.log`、`logs/check-cocos-compat.log`、`logs/check-ui-spec.log`、`logs/validate-v05-assets.log`：门禁与资源校验。
- `logs/web-build.stdout.log`：Cocos 3.8.8 重建 `web-mobile` 调试包（1 分 22 秒）。
- `logs/bytedance-build.stdout.log`：抖音 Release 构建（2 分 3 秒）。
- `logs/release-prepare.log`、`logs/release-configure.log`、`logs/release-strip.log`、`logs/release-validate.log`、`logs/package-size.log`：Release 打包校验。
- `logs/mvp-workspace.log`、`logs/main-workspace.log`：工作区 validator。

## 发布归档

- 归档目录：`builds/v0.1.0-rc.34-p08-layout-tea-lift/`（2,252 个游戏文件 + `manifest.json` + `SHA256SUMS.json`）。
- 压缩包：`builds/v0.1.0-rc.34-p08-layout-tea-lift.zip`，17,053,743 B，SHA-256 `793B991A6B66CD0202B8EDD7FA12D73550612B2DAD2CD0B07305F2AB715BFAC3`；根目录直接含 `game.js`，zip 完整性测试通过。

## 复现

1. `py -3 scripts/process-tea-lift.py --out-dir <临时目录>` 预览，再 `py -3 scripts/process-tea-lift.py && py -3 scripts/generate-ware-medium-assets.py` 正式生成；
2. 重建 `web-mobile`（debug=true）与 `bytedance-mini-game`（debug=false），先移除环境变量 `ELECTRON_RUN_AS_NODE`；
3. 静态服务指向 `game/build/web-mobile`（本次端口 8792），无头 Chrome CDP 9235；
4. `node --import ./tests/register-ts-loader.mjs scripts/capture-p08-layout-tea-lift.mjs`。
