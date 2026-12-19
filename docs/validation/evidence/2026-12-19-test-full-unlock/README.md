# 2026-12-19 测试全解锁入口实跑证据

用户希望给测试账号开放全部皮肤与订单体验权限。游戏没有账号服务器，改为在设置页新增“测试：解锁全部内容”按钮，一键把全部内容并入当前设备存档。

## 文件

| 文件 | 内容 |
|---|---|
| `01-settings-with-test-button.jpg` | 设置页新增“测试：解锁全部内容”按钮（540×72，标准像素边框次按钮）；与上方“反馈：舒适”和下方“返回”各留 16px，无重叠 |
| `02-scenehub-all-unlocked.jpg` | 点击后回到场景大厅：炉钱 999999、碎片 99999，5 个场景全部可进，灯市街已显示 5/5 与 500/500 |
| `03-last-scene-orders-unlocked.jpg` | 最后一个场景渡口的 5 张订单全部解锁并显示 100/100 满分、已交货 |
| `04-inventory-all-skins.jpg` | 渡口宝箱装备页已拥有全部皮肤（库存 34 件） |
| `capture.json` | 探针：按钮坐标与重叠检查、点击路径、解锁后存档字段、0 报错 |

## 探针摘要

- 起点存档：手动重置为全新状态（只解锁灯市街、炉钱 0、无皮肤无炉具）。
- 点击真实按钮（非直接调用函数）后：`screen=SceneHub`，`unlockedSceneIds` 5 个、`completedOrderIds` 25 个、`orders` 25 条（bestScore 100）、`inventory` 34 件（原有数量保留）、`unlockedSetIds` 3 个、`unlockedToolIds` 8 个、`codex` 25 件、`seenArtifactIds` 25 件、`coins=999999`、`fragments=99999`、`introSeen=true`、7 个教学提示已看过、旧 `campaign` 5 单已完成。
- 设置页按钮检查：`overlaps=[]`，上间距 16px、下间距 16px；console/exceptions 0。
- 运行环境：Web 调试包 `127.0.0.1:8766` + 无头 Chrome CDP `9333`，390×844@2x。
