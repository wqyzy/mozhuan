---
title: B11-B16 素材处理与接入验证
status: active
owner: AI
created: 2026-12-10
updated: 2026-12-10
source: B11/B13/B14/B15/B16 批量样张、提示词、B12 处理流程与 Node 专项验收
tags: [validation, assets, b11, b13, b14, b15, b16, cocos]
---

# B11-B16 素材处理与接入验证

## 主agent整合结果

B11/B13/B14/B15/B16 已由主agent接入总资源清单、改炉卡、落物、道具组、命中/超载/落物特效、结算/引导/布局、图鉴/皮肤与场景/炉具页头；rc.25 构建、159 项测试与 30 张运行截图通过。缓时/宽板落物、结算顾客情节与 B16 第十格缺口进入最终补材账本。

## 结论

- 判定：**素材技术验收通过，运行时接入与真机视觉验收待主集成者执行**。
- 按可见对象校准后交付 **55 个逻辑资源、168 个引擎 PNG、168 个图片 .meta、5 个目录 .meta、1 个 TypeScript .meta**。
- 每个资源均有 32/64/128px 宽度版本；成功结算、失败结算、分享卡另有 720×1280 页面画布。
- Node 专项测试 **7/7 通过**；未运行 Cocos 构建、未上传二维码、未修改禁止写入的共享文件。

## 验收标准与结果

| 检查 | 结果 |
|---|---|
| 可见对象切片与映射校准 | PASS，55/55 |
| 32/64/128px 版本 | PASS，168/168 |
| 720×1280 页面画布 | PASS，3/3 |
| PNG 签名、尺寸、RGBA、字节数与 SHA-256 | PASS，168/168 |
| Cocos 图片 meta 配对、nearest 过滤、UUID 唯一 | PASS，168/168 |
| 资源路径与 P0 回退 ID | PASS，55/55 |
| processed 与 game 副本一致 | PASS，168/168 |
| 来源裁切框位于样张范围内 | PASS，55/55 |
| Node 自动回归 | PASS，7/7 |
| 接触表人工复核 | PASS，5/5；已修复 B16 浅色卡面丢失与 B14 布局残片 |
| Cocos 构建、Web 截图、真机、二维码 | NOT RUN，按任务边界留待主集成者 |

## 尺寸规则

- 方形图标：32×32、64×64、128×128，透明画布内居中，不拉伸。
- 横向组件：宽度为 32/64/128px，高度按源比例取整。
- 页面类：`result-success`、`result-fail`、`v05.ui.share.card` 输出 720×1280 主画布，并输出 32×57、64×114、128×228 缩略宽度版本。
- 所有图片量化至最多 96 色，保留 RGBA 透明通道；Cocos 纹理使用 nearest 过滤、clamp 环绕。

## 样张映射校准

1. **B11**：第 9 格余火球道具拆为完整组、火球核心、环绕火星；第 10 格老火钳拆为完整组、左钳、右钳。多球落物保留组合语义。
2. **B11 缺口**：缓时落物样张是钟形而非时钟；宽板落物样张是木箱而非宽挡板。两者保留稳定 ID 和原样张，不冒充最终机制素材。
3. **B14**：最后一格实际含章节横幅与灯市横幅两张，已拆分；成功/失败样张仅有炉具特写，没有顾客交付故事情节，按占位主视觉登记。
4. **B15**：源图为 3200×1344 的横向 5×2 样张；五件器物、两种火纹标记、三款皮肤均独立占格。
5. **B16**：实际为 9 个有对象的格子、11 个可见对象；声音与震动共用一格，提示与错误共用一格，已分别拆分。第 10 个提示格没有独立可见对象，未伪造资源。
6. **B16 裁切**：按可见边界重新标定 sourceBox，并改用深色边框提取，保留完整浅色卡面；未把相邻格边框带入。

## 资源清单

尺寸列为主资源实际像素；完整版本与哈希见 JSON 报告。

| 组 | 实际对象 | 主尺寸 | 稳定资源 ID | 建议接入位置 | 已知缺口 / 校准说明 |
|---|---|---|---|---|---|
| B11 | 添炭卡 | 128×227 | `v05.card.tiantan` | 改炉卡选择/订单构筑页 | 可见焦炭与添炭动作，校准为添炭卡。 |
| B11 | 换水卡 | 128×239 | `v05.card.huanshui` | 改炉卡选择/订单构筑页 | 可见循环水纹，校准为换水卡。 |
| B11 | 封炉卡 | 128×241 | `v05.card.fenglu` | 改炉卡选择/订单构筑页 | 可见炉门，校准为封炉卡。 |
| B11 | 请帮手卡 | 128×239 | `v05.card.qingbangshou` | 改炉卡选择/订单构筑页 | 可见人物盾牌，校准为请帮手卡。 |
| B11 | 多球落物组 | 128×128 | `v05.drop.multi` | 战斗落物生成/图鉴说明 | 整组保留多球语义；不把组内小球误当独立掉落。 |
| B11 | 缓时落物（钟形样张） | 128×128 | `v05.drop.slow` | 战斗缓时落物 | 样张为钟与火球，未见时钟；按可见对象记录，语义仍需补材确认。 |
| B11 | 护盾落物 | 128×128 | `v05.drop.shield` | 战斗护盾落物 | 可见球体防护罩，校准为护盾落物。 |
| B11 | 宽板落物（木箱样张） | 128×128 | `v05.drop.wide` | 战斗宽板落物 | 样张为木箱，不是宽挡板；禁止把木箱冒充宽板，接入前需补材。 |
| B11 | 余火球道具组 | 128×128 | `v05.item.ember.group` | 宝箱装备/道具组展示 | 火球与环绕火星的完整组合。 |
| B11 | 余火球道具核心 | 128×128 | `v05.item.ember.core` | 宝箱装备单件展示 | 从第9格按最大连通对象拆出火球核心。 |
| B11 | 余火球环绕火星 | 128×128 | `v05.item.ember.sparks` | 装备特效/战斗粒子 | 第9格去除核心后的环绕火星，保留相对位置。 |
| B11 | 老火钳道具组 | 128×128 | `v05.item.tongs.group` | 宝箱装备/道具组展示 | 左右火钳的完整组合。 |
| B11 | 老火钳左钳 | 128×128 | `v05.item.tongs.left` | 装备单件/拖尾研究 | 从第10格按横向连通对象拆出左钳。 |
| B11 | 老火钳右钳 | 128×128 | `v05.item.tongs.right` | 装备单件/拖尾研究 | 从第10格按横向连通对象拆出右钳。 |
| B13 | 星火粒子 | 128×128 | `v05.fx.spark` | 战斗命中/余火粒子 | 低密度星火组。 |
| B13 | 暖灰烟雾 | 128×128 | `v05.fx.smoke` | 炉具/战斗烟雾 | 整团烟雾保留，适合低透明度叠加。 |
| B13 | 砖块碎片 | 128×128 | `v05.fx.debris` | 砖块破碎粒子 | 多碎片组合，运行时按粒子数量抽取。 |
| B13 | 余火球拖尾 | 128×128 | `v05.fx.trail` | 余火球拖尾 | 短拖尾与球体方向一致。 |
| B13 | 命中星芒 | 128×128 | `v05.fx.hit` | 命中反馈 | 短促星芒，不遮挡操作。 |
| B13 | 白热边缘光 | 128×128 | `v05.fx.whitehot` | 余火球白热状态 | 月牙边缘光，叠加使用。 |
| B13 | 超载暖光环 | 128×128 | `v05.fx.overdrive` | 超载阶段核心/球体 | 完整暖金环。 |
| B13 | 炉纹收拢 | 128×128 | `v05.fx.collapse` | 击核收束/核心反馈 | 螺旋炉纹组合。 |
| B13 | Boss 阶段爆闪 | 128×128 | `v05.fx.bossFlash` | Boss 阶段切换 | 高频短闪，接入需限制亮度与时长。 |
| B13 | 落物光环 | 128×128 | `v05.fx.dropRing` | 落物出生提示 | 横向椭圆光环。 |
| B14 | 成功结算插画 | 720×1280 | `v05.result.success` | 成功结算页背景/主视觉层 | 透明 720x1280 页面画布；器物居中，不拉伸。 |
| B14 | 失败结算插画 | 720×1280 | `v05.result.fail` | 失败结算页背景/主视觉层 | 透明 720x1280 页面画布；冷炉与烟居中，不拉伸。 |
| B14 | 拖动引导 | 128×215 | `v05.tutorial.drag` | 首次战斗拖动引导 | 手指与轨迹提示。 |
| B14 | 击核引导 | 128×227 | `v05.tutorial.core` | 首次战斗击核引导 | 手指点击炉心星芒。 |
| B14 | 改炉引导 | 128×198 | `v05.tutorial.cards` | 首次改炉引导 | 炉具替换箭头。 |
| B14 | 墙布局缩略图 | 128×222 | `v05.layout.wall` | 关卡选择/战斗预览 | 可见砖阵墙布局。 |
| B14 | 门布局缩略图 | 128×215 | `v05.layout.gate` | 关卡选择/战斗预览 | 可见门洞砖阵。 |
| B14 | 旋布局缩略图 | 128×214 | `v05.layout.spiral` | 关卡选择/战斗预览 | 可见圆形旋涡砖阵。 |
| B14 | 章节横幅 | 128×79 | `v05.banner.chapter` | 章节过场页头 | 第9格上半横幅；与第10格原提示对象分离。 |
| B14 | 灯市横幅 | 128×105 | `v05.banner.lamps` | 灯市街过场页头 | 第9格下半横幅；样张将两张横幅合并在一格。 |
| B15 | 图鉴灯钩 | 128×128 | `v05.codex.ware.denggou` | 25 件器物图鉴大图 | B15 重新绘制的灯钩，语义与 B07 一致。 |
| B15 | 图鉴灯架 | 128×128 | `v05.codex.ware.dengjia` | 25 件器物图鉴大图 | B15 重新绘制的灯架。 |
| B15 | 图鉴灯罩托 | 128×128 | `v05.codex.ware.dengzhaotuo` | 25 件器物图鉴大图 | B15 重新绘制的灯罩托。 |
| B15 | 图鉴犁铧 | 128×128 | `v05.codex.ware.lihua` | 25 件器物图鉴大图 | B15 重新绘制的犁铧。 |
| B15 | 图鉴小铜钟 | 128×128 | `v05.codex.ware.xiaotongzhong` | 25 件器物图鉴大图 | B15 重新绘制的小铜钟。 |
| B15 | 完整火纹标记 | 128×128 | `v05.codex.fire.full` | 图鉴发现状态/分享卡 | 完整火纹与星芒边框。 |
| B15 | 浅纹标记 | 128×128 | `v05.codex.fire.shallow` | 图鉴未发现状态/分享卡 | 浅色轮廓火纹。 |
| B15 | 余火纹皮肤 | 128×49 | `v05.skin.ember` | 挡板皮肤选择/装备预览 | 独立横向挡板皮肤，未与另两款合并。 |
| B15 | 流金皮肤 | 128×50 | `v05.skin.gold` | 挡板皮肤选择/装备预览 | 独立横向挡板皮肤。 |
| B15 | 不熄炉心皮肤 | 128×50 | `v05.skin.heart` | 挡板皮肤选择/装备预览 | 独立横向挡板皮肤。 |
| B16 | 分享卡模板 | 720×1280 | `v05.ui.share.card` | 纪录/成绩分享卡片 | 透明 720x1280 页面画布；保留卡面，不包含真实分享文本。 |
| B16 | 过场标题印章 | 128×128 | `v05.ui.title.stamp` | 章节/过场标题中心 | 炉火纹章印章。 |
| B16 | 场景大厅页头 | 128×48 | `v05.ui.header.scenes` | 场景订单大厅页头 | 炉具图标与横向信息槽。 |
| B16 | 炉具铺页头 | 128×109 | `v05.ui.header.furnace` | 炉具铺页头 | 炉具图标阵列与横向信息槽。 |
| B16 | 声音设置行 | 128×137 | `v05.ui.setting.sound` | 设置页声音开关/音量 | 保留滑杆与开关槽，运行时叠加真实数值。 |
| B16 | 震动设置行 | 128×176 | `v05.ui.setting.vibration` | 设置页震动开关/强度 | 保留滑杆与开关槽。 |
| B16 | 反馈强度设置行 | 128×76 | `v05.ui.setting.feedback` | 设置页反馈强度 | 保留三档色块与开关槽。 |
| B16 | 玩法说明面板 | 128×128 | `v05.ui.panel.help` | 设置/帮助说明 | 信息行均为伪文字槽，不识别为真实文案。 |
| B16 | 提示面板 | 128×93 | `v05.ui.notice.warning` | 通用警告/提示 | 第8格上半提示面板，按可见对象拆分。 |
| B16 | 错误面板 | 128×131 | `v05.ui.notice.error` | 通用错误/重试 | 第8格下半错误面板，按可见对象拆分。 |
| B16 | 空状态/加载占位 | 128×128 | `v05.ui.empty` | 图鉴/纪录空状态、加载占位 | 火焰图标与信息槽为静态占位，加载动画由代码实现。 |

## 自动测试

命令：

```powershell
& 'C:/Users/yzywq/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe' --test tests/b11-b16-assets.test.mjs
```

结果：7 tests / 7 pass / 0 fail。测试覆盖报告计数、稳定 ID、P0 回退、可见对象语义、PNG 尺寸与 RGBA、SHA-256、Cocos meta、processed 副本、来源裁切框和 720×1280 页面画布。

Node 提示 `MODULE_TYPELESS_PACKAGE_JSON` 为现有 game/package.json 未声明 `type: module` 导致的性能警告，不影响测试结果；本任务未修改该共享配置。

## 证据入口

- [总 JSON 报告](<../../_temp/b11-b16-report.json>)
- [处理脚本](<../../scripts/process-b11-b16-assets.py>)
- [Node 专项测试](<../../tests/b11-b16-assets.test.mjs>)
- [资源映射模块](<../../game/assets/scripts/data/asset-bundles-b11-b16.ts>)
- [B11 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b11/manifest.json>) · [B11 接触表](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b11/contact-sheet.png>) · [B11 引擎目录](<../../game/assets/v05/formal/b11/>)
- [B13 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b13/manifest.json>) · [B13 接触表](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b13/contact-sheet.png>) · [B13 引擎目录](<../../game/assets/v05/formal/b13/>)
- [B14 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b14/manifest.json>) · [B14 接触表](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b14/contact-sheet.png>) · [B14 引擎目录](<../../game/assets/v05/formal/b14/>)
- [B15 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b15/manifest.json>) · [B15 接触表](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b15/contact-sheet.png>) · [B15 引擎目录](<../../game/assets/v05/formal/b15/>)
- [B16 处理清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b16/manifest.json>) · [B16 接触表](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b16/contact-sheet.png>) · [B16 引擎目录](<../../game/assets/v05/formal/b16/>)

## 已知限制与下一步

1. B11 缓时/宽板落物需要最终补材；B14 结算需要顾客交付故事情节；B16 第十格对象缺失。上述缺口已写入每组 manifest 与总报告，供最终整体补材统一处理。
2. UI 面板中的文字为样张伪文字槽，真实分享文案、设置数值、安全区、触摸热区与加载动画必须由运行时叠加。
3. 本任务只交付资源与映射，不改 asset-manifest.ts、GrayboxView.ts、README、STATUS、decision-log、实现日志或 builds README。
4. 主集成者需把 B11_B16_RESOURCE_PATHS / B11_B16_FALLBACKS 接入现有资源目录，运行 TypeScript、Cocos 构建、页面截图、包体与真机验收后再生成新二维码。
5. 未运行 Cocos 构建、未上传二维码、未提交或推送 Git。
