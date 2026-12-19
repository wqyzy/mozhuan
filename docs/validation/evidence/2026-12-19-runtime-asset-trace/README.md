# 2026-12-19 运行时素材取证（最新构建重跑）

- 目的：按用户要求，不沿用 2026-12-15 的旧快照，基于当前 main 代码重新构建并重跑素材使用取证。
- 构建：`CocosCreator.exe --project game --build "platform=web-mobile;debug=true"`，`build Task (web-mobile) Finished in (14 s)`（exit 36 为项目已知默认参数收尾提示）；产物 `game/build/web-mobile/index.html` 修改于 2026-12-19T02:18:08.816Z，v05 config SHA-256 `b188de338e5f567637688223dd9f9ef31ebacf34f55e9a7a961aecd0f39e29d8`。
- 取证：`scripts/trace-runtime-assets-v2.mjs` 的临时副本（仅把输出目录改为本目录、宝箱阈值改为当前 250/350/450），本地静态服务 `127.0.0.1:8766` + 无头 Chrome CDP `9333`，390×844@2x；逐屏、逐单、逐状态采样 active 精灵贴图 + `Sprite.spriteFrame` setter + `asset:` 节点。
- 结果：61 个检查点、29 场战斗、57 张截图、console error 0、exception 0；输出 `runtime-asset-trace-v2.json`（`shots/` 为实跑截图）。
- 与 12-15 的差异（详见 `docs/validation/2026-12-19-unused-asset-audit.md`）：
  - 12-19 首次观察到 46 张素材（标题/书法、新皮肤包球/挡板图标、茶吊新版、新炉具、旧 B17/B18 皮肤图标等）；
  - 12-15 曾出现、12-19 未出现 10 张（选砖阵 3、新手提示 3、旧整组装备图 2、护盾特效 1、旧票券选中态 1）；
  - 自动路线未进入选砖阵（官方模具已移除）、未装备新挡板皮肤（A12 未实跑显示）、P16 成功结算 180 秒内未打完。
- 取样器已知限制：通过 `Texture2D` 手工构造的 `SpriteFrame` 在 `visible` 取样中存在纹理 uuid 映射漏报。`skin-pack` 的 4 张砖块贴图与 `core-fireball-256` 已由代码路径（`drawBrick`/`drawV05Core`）、战斗 `activeAssetIds` 与运行时探针（`probe-sprites.json`：0 加载失败、纹理已加载）确认在用，并在清单中按“在用”统计。
- 边界：这是 web-mobile 调试包的真实运行采样，**不是物理手机真机**；清理前如需按真机确认，仍需真机自测。
