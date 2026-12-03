---
title: v0.5 卡顿与排版重构验证记录
status: active
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: 用户真机卡顿与 7 张截图反馈、性能审计、布局审计、重构与模拟器复测
tags: [validation, performance, layout, v0.5, cocos]
---

# v0.5 卡顿与排版重构验证记录

## 1. 用户反馈

- 真机整体卡顿，白热超载时明显。
- 接单页标题出框、下部空；炉具页标题出框、下部空。
- 战斗砖块太低，最下面砖接近屏幕底部；顶部订单框挡砖。
- 实时信息、积分、道具说明浮在砖块上。
- 背景杂乱导致文字看不清。
- 铺子“炉具置办”应与炉具列表同一框；图鉴返回按钮出框。

## 2. 性能修复

- 碰撞增加保守扫掠圆 AABB 粗筛，普通与白热路径都先粗筛再精确 sweep。
- 每球 Set 接触键替代字符串 key；prev/rect 复用，最早碰撞改标量保存。
- 动画帧数组缓存；精灵帧/位置/尺寸/颜色按变化写入。
- 砖块按类型分组渲染，提升同纹理合批；动画相位错开。
- 使用 sprite-sheet 切帧，停止加载逐帧 PNG 与未使用 B 组特效。
- HUD 文本缓存并限制 10Hz 更新；战斗浮动文字移入底部信息条。
- 粒子池 160；自动性能档按真实 dt 触发，粒子降至 35%、活跃上限 48、拖尾缩短、震屏减弱、顿帧 4→2。
- 音频每帧最多 4 个、按 ID 40ms 节流、单声部复用。

## 3. 排版修复

- 全页统一 680×1200 暖纸实心底框，标题完整落在框内。
- 接单页增加交货规则说明；炉具页增加空手开工说明与器物插图。
- 战斗砖阵改为 20×25 紧凑网格，首行顶约 27% 屏高，末行底约 74%。
- 顶部 HUD 占 5%–17%，底部信息条占 66%–88%，均与砖阵分离。
- 实时信息、积分、外观、道具、发射提示全部进入上下信息条。
- 背景加暖纸遮罩、Boss 背景降透明度、蓝图降至 10%。
- 每日订单卡放大到 170 高、24 号字；按钮改为纯色高对比填充。
- 铺子炉具区独立子框；锁定卡只显示名称、价格和不足原因。
- 图鉴套装区上移，返回按钮移回框内。
- 修复结算页 v0.5 订单后缀导致的原始文本 ID 外露。

## 4. 验证

- Node 99/99 通过。
- TypeScript strict、架构、Cocos 兼容通过。
- Debug 实跑：精良订单平均渲染 7.19ms、最高 13ms；神话 397 个砖块 Sprite 平均 8.94ms、最高 24ms（模拟器数据，不等同真机 GPU 帧率）。
- Release 主包 1,957,914 字节，总包 6,662,403 字节；subPackages 与真实 AppID 正确。
- Release 语法、自动化 API 缺席、资源加载 failures=0。
- 真机 FPS、白热持续稳定性仍需用户扫码复测。

## 5. 证据

- [布局总览](<evidence/2026-12-02-v05-redesign/contact-sheet.png>)
- [每日三单](<evidence/2026-12-02-v05-redesign/daily-orders.png>)
- [接单页](<evidence/2026-12-02-v05-redesign/order-intro.png>)
- [炉具页](<evidence/2026-12-02-v05-redesign/tool-select.png>)
- [战斗初始](<evidence/2026-12-02-v05-redesign/battle-initial.png>)
- [白热超载](<evidence/2026-12-02-v05-redesign/battle-overdrive.png>)
- [铺子](<evidence/2026-12-02-v05-redesign/shop.png>)
- [图鉴](<evidence/2026-12-02-v05-redesign/codex.png>)
- [玩法说明](<evidence/2026-12-02-v05-redesign/guide.png>)
- [真机预览二维码](<evidence/2026-12-02-v05-redesign/preview-qr.png>)（https://t.zijieimg.com/i4RpVdja/）

## 6. 每日三单选择修复

- 原因：首次点击订单卡就持久化并锁定 selectedDailyOrder，导致第二、第三张卡片无法再选。
- 修复：卡片点击只做临时选择，真正开局时才持久化；pendingSettlement 存在时保持锁定。
- 回归：三张订单卡均完成 selected → OrderIntro → ToolSelect → Round，状态订单 ID 一致。
- 新预览：https://t.zijieimg.com/i4RWyh1w/
- [每日三单修复版二维码](<evidence/2026-12-02-v05-redesign/preview-qr-daily-fix.png>)
