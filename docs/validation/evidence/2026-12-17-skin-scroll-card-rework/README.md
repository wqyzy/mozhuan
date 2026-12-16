# 2026-12-17 精品出炉卡、铺子下拉滚动、图鉴套装页与皮肤匹配证据

- 生成方式：无头 Chrome 390×844@2x，静态服务指向 `game/build/web-mobile`，通过 `scripts/capture-skin-scroll-card-rework.mjs` 实跑；出炉卡分数由脚本在真实结算入口注入。`consoleErrors = 0`、`exceptions = 0`，完整探针见 [runtime-evidence.json](runtime-evidence.json)。
- 验证记录：[2026-12-17-skin-scroll-card-rework-validation.md](../../2026-12-17-skin-scroll-card-rework-validation.md)。

| 文件 | 内容 |
|---|---|
| `01-finale-card-divine.png` | 重做后的神品出炉卡（92 分）：羊皮卷九宫格外框、胡桃木展示台、流光刻度光环、星级、双成绩牌、顾客评价条 |
| `02-finale-card-good.png` | 良品出炉卡（63 分） |
| `03-shop-top.png` | 铺子顶部：每行炉具加高到 94，右侧带滚动条 |
| `04-shop-scrolled-bottom.png` | 从行按钮上起手向上拖到底：列表偏移 240，末行完整可见，下方图鉴/继续接单按钮位置不变，未误触购买 |
| `05-codex-sets.png` | 图鉴“套装奖励”页 |
| `06-codex-sets-after-select.png` | 点击已解锁套装后仍停留在“套装奖励”页，外观切为“余火纹” |
| `07-inventory-all-skins.png` | 宝箱与装备页：11 件球/挡板皮肤各自独立图标 |
| `08-battle-gold-ball-heart-paddle.png` | 战斗：鎏金余火球（B17 专属球皮）＋不熄炉心挡板（A03 帧 2） |
| `09-battle-gold-ball-trail.png` | 鎏金球飞行中的拖尾 |
| `10-battle-echo-ball-iron-paddle.png` | 战斗：回响余火球＋玄铁挡板（钢灰着色） |
| `11-battle-wide-only.png` | 宽板道具生效：碰撞宽度 140→168、可见杆宽 140→168、可见杆高保持 21（只加宽不加高） |
| `layout-audit.json` | 运行时布局审计：卡片子节点顺序与 7 个文字框坐标、铺子行 532×94 与行内文字坐标、11 个独立皮肤图标 id |
| `logs/web-build.log` | Web 调试构建日志（Finished in 10 s） |
| `logs/bytedance-build.log` | 抖音小游戏 Release 构建日志（Finished in 19 s） |
