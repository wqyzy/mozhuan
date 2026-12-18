---
title: B01 场景卡横向素材修复验证
status: active
owner: AI
created: 2026-12-11
updated: 2026-12-11
source: 用户指出古寺场景卡仍为旧示意图、B01 背景接入复核与 rc.26 构建
tags: [validation, b01, scene-card, fix, rc-26]
---

# B01 场景卡横向素材修复验证

## 问题

B01 完整背景已接入，但场景卡直接把它从 720×1280 竖向背景压缩到 440×140，导致古寺等画面被压扁、细节丢失，看起来仍像旧示意图。

## 修复

- 从五张 B01 完整背景中分别裁切横向主体区域。
- 生成 880×280 场景卡专用素材，保持原始像素比例与 nearest 过滤。
- 场景卡 ID 改指向专用横向素材，完整竖向背景保留给页面背景使用。
- 增加回归测试，防止场景卡重新被竖向背景覆盖。

## 验证

| 检查 | 结果 |
|---|---|
| 场景卡专用图 | PASS，5/5 |
| 自动测试 | PASS，160/160 |
| TypeScript、架构、Cocos 兼容 | PASS |
| Web 构建与 30 张截图 | PASS，console error 0，异常 0 |
| 古寺场景卡人工复核 | PASS，已显示本轮 B01 像素古寺 |
| Release 构建与语法/AppID/自动化裁剪 | PASS |
| Release 主包 | 2,075,157 字节 |
| Release 总包 | 14,264,280 字节 |
| 工作区 validator | PASS |
| 真机预览 | <https://t.zijieimg.com/i4N3E2BL/> |

候选版本：`v0.1.0-rc.26-b01-scene-cards`。

## 证据

- [古寺场景卡实际截图](<../validation/evidence/2026-12-10-b01-scene-card-fix/web/ancient-temple-card.png>)
- [场景卡裁切清单](<../../assets-source/furnace-fire/assets/asset-batch-20261209/processed/b01/scene-card-thumbnails.json>)
- [回归测试](<../../tests/b01-scene-cards.test.mjs>)
- [rc.26 构建清单](<../../builds/v0.1.0-rc.26-b01-scene-cards/manifest.json>)

## 剩余限制

B01 样张仍缺独立战斗背景，最终补材账本保留该项。真机小尺寸清晰度与触摸热区仍需复测。
