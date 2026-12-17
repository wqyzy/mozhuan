# 2026-12-17 订单 NPC 与文案一致性取证

- `01-light-rack-alu.png`：灯架订单，阿萝头像 + 阿萝委托语。
- `02-carry-lantern-ring-lao-kan.png`：提灯环订单，老阚头像 + 更夫老阚委托语。
- `03-thread-scissors-zhishi.png`：线剪订单，织坊师傅头像 + 绣坊委托语。
- `04-hand-mirror-su-er.png`：手镜订单，苏二头像 + 苏二委托语。
- `05-tea-lift-liu-xianzi.png`：茶吊订单，柳先生委托语（头像为旧柳仙子素材，见验证记录限制说明）。
- `06-kettle-hook-liu-xianzi.png`：壶钩订单，茶棚委托语指向柳先生素材。
- `probe.json`：六张订单的 customerId、requestText、deliveryText 与报错记录（0/0）。

复现：重建 `web-mobile` 后启动 8799 静态服务与 9254 CDP 无头 Chrome，运行 `node scripts/capture-round11-npc-audit.mjs`。
