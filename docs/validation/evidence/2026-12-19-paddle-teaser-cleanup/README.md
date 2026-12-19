# 2026-12-19 挡板三角火舌与预告卡清理实跑证据

用户反馈（3 张截图）：① 苍龙乾坤、太极乾坤挡板皮肤上沿有金色小三角形效果，不要；② 「敬请期待」预告卡右上角的太阳不要；③ 主文案「敬请期待。」的句号删掉；④ 右下角「炉」字印章不要。

本目录保存修改后 Web 调试包（`game/build/web-mobile`，Cocos Creator 3.8.8 `platform=web-mobile;debug=true`，14 秒）的实跑截图、2 倍/3 倍放大与探针，并用修改前的预告卡截图做逐像素对照。

## 文件

| 文件 | 内容 |
|---|---|
| `01-coming-soon-card.png` | 修改后「敬请期待」预告卡整屏截图：右上角无太阳、主文案「敬请期待」无句号、右下角无朱砂印与「炉」字；双线内框、四角回纹、祥云、飞鸟、分隔纹、远山云雾、书法题字保持原样 |
| `02-battle-taiji-paddle.png` / `02b-battle-taiji-paddle-t2.png` | 修改后战斗：神话「太极乾坤」挡板（混沌太极球），间隔 350ms 的两帧 |
| `03-battle-dragon-paddle.png` / `03b-battle-dragon-paddle-t2.png` | 修改后战斗：神话「苍龙乾坤」挡板（苍龙乾坤球），间隔 350ms 的两帧 |
| `zoom-taiji-paddle.png` / `zoom-taiji-paddle-t2.png` | 太极乾坤挡板区域 3 倍放大（两帧）：上沿无任何三角形火舌，周围方块星屑仍在 |
| `zoom-dragon-paddle.png` / `zoom-dragon-paddle-t2.png` | 苍龙乾坤挡板区域 3 倍放大（两帧）：上沿无任何三角形火舌，周围方块星屑仍在 |
| `probe.json` | 探针：场景大厅翻页步数、预告卡文案/字体/子节点、战斗装备与挡板外观、0 报错 |
| `build-web.log` | Cocos Creator 3.8.8 `platform=web-mobile;debug=true` 构建日志：`build Task (web-mobile) Finished in (14 s)` |
| `capture.log` | `scripts/capture-round29-paddle-teaser-cleanup.mjs` 实跑标准输出（5 张截图、0 报错） |

## 量化与结论

- **预告卡逐像素对照**（新 `01-coming-soon-card.png` vs 旧 `docs/validation/evidence/2026-12-19-scene-teaser-p07-rework/03-hub-coming-soon-after-arrow.png`，均为 780×1688）：
  - 全图只有 3 处差异，其余区域像素一致（背景、内框、回纹、祥云、飞鸟、分隔纹、远山、书法字均未动）：
    1. 太阳：x 554–619、y 453–517，旧版橙色像素 3343 → 新版 0；
    2. 主文案行：x 215–529、y 722–788，删掉句号后整行按宽度重新居中；
    3. 朱砂印：x 617–673、y 992–1048，旧版印章红像素 2308 → 新版 4（远景/纸面零星边缘）。
  - 探针：`focus=5`（5 张场景卡之后的第 6 页）、`primary="敬请期待"`、`sealTexts=[]`；文案为「更多场景和玩法，」（文楷 32）与「敬请期待」（宋体 64）；预告卡子节点只有书法字与 2 个文本标签，已无印章标签。
- **战斗挡板**：`paddleLook` 分别为 `paddle-taiji-heaven`、`paddle-azure-dragon`，局面 Playing、清砖 260/260 正常。两帧 3 倍放大图中挡板上沿与杆体周围没有三角形，原有方块火星/两端星屑仍按帧出现。
- **实跑环境**：本地静态服务 `127.0.0.1:8788` + 无头 Chrome CDP `9334`，390×844@2x，Web 调试包，关卡 `scene-lantern-street-1-light-hook`，console error 0、exception 0。
