# 2026-12-17 round12 体验修改取证

- `01-inventory-top.png`：宝箱装备页顶部（未滚动），可见前 5 行卡片。
- `02-inventory-scrolled-new-skins.png`：手指上拖滚动后，底部露出「五彩流光球」「五彩流光挡板」「回响挡板」三张新皮肤卡；`probe.json` 记录滚动 offset 0→260 且未误触装备。
- `03-battle-prism-skin.png`：战斗中使用五彩流光球 + 五彩流光挡板（A03 帧 6），可见彩虹球体、彩虹拖尾和虹彩挡板流光。
- `04-battle-echo-pink-skin.png`：战斗中使用回响余火球 + 回响（粉）挡板（A03 帧 7），球与挡板同为桃粉配色。
- `05-battle-layout-tall-screen.png`：390×844 高屏战斗全屏截图，顶部与底部米色空白均已消失，底板与青色框线铺满；砖阵未动，挡板与操作提示下移。
- `06-finale-overlay.png`：精致出炉卡片悬浮在结算页上方。
- `07-after-finale-first-tap.png`：点击「返回首页」按钮中心一次后，只有出炉卡片收起，结算页与按钮仍在（没有穿透）。
- `probe.json`：资源加载、宝箱装备页滚动、战斗皮肤/挡板/拖尾、出炉卡片点击前后的完整探针记录（console error 0、exception 0）。

复现：重新运行 `python scripts/add-round12-skins.py`（如需重生成素材）→ 重建 `web-mobile` 调试包 → 静态服务与 CDP 无头 Chrome 就绪后运行 `node --import ./tests/register-ts-loader.mjs scripts/capture-round12-experience.mjs`。脚本默认端口 8801 / 9260，可通过 `PREVIEW_URL` 与 `CDP_PORT` 覆盖。
