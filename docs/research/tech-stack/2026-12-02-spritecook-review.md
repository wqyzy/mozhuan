---
title: SpriteCook 项目可用性分析
status: draft
owner: AI
created: 2026-12-02
updated: 2026-12-02
source: X 帖文、SpriteCook 官网/文档/价格页；项目内部 AI 综合
tags: [research, game-art, pixel-art, spritecook, mcp, evaluation]
---

# SpriteCook 项目可用性分析

## 1. 来源

- [X 帖文](https://x.com/sonic0828/status/2127785637260705892)
- [SpriteCook Agents](https://www.spritecook.ai/agents)
- [SpriteCook 文档](https://www.spritecook.ai/docs)
- [SpriteCook 价格](https://www.spritecook.ai/pricing)
- [SpriteCook 引擎支持](https://www.spritecook.ai/works-with)

观察日期：2026-12-02。帖文中的“6 小时做出小镇”为作者自述，未在本项目复现。

## 2. 项目是什么

SpriteCook 是面向游戏美术的 AI 素材生成服务，通过 MCP 接入 Claude Code、Codex、Cursor、OpenCode、Antigravity 等编程 Agent，也提供 API。

主要能力：

- 像素角色、道具、精灵；
- 角色 idle/walk/run/jump/attack 动画；
- 任意精灵的循环动画；
- Tileset、自动铺砖地形；
- UI 套件；
- 无缝纹理；
- 参考图风格匹配；
- 去背景、精灵表切片；
- PNG/ZIP 导出；
- Unity、Godot、Phaser、Roblox、Tiled 等引擎包。

## 3. 收费与许可

- 免费版每 30 天 40 credits，约 3 张默认图或 1 段动画；
- 默认图片 12 credits，动画 26 credits；
- Starter：$12/月，1,000 credits；
- Adventurer：$30/月，3,000 credits，支持 2K/4K；
- Archmage：$100/月，12,000 credits；
- 所有套餐均允许商业使用；
- 免费版生成资产会进入公共画廊，付费版才有私有资产；
- 不订阅也可按 credits 用量付费。

## 4. 对《炉火不熄》的适配

### 有优势的地方

- 专门的像素网格和游戏素材流程，比通用生图更适合角色、道具、动画；
- 能一次产出 idle/walk/run/attack，适合后续 NPC、顾客或敌人；
- Tileset 和 UI kit 可缩短后续内容制作时间；
- 提供 MCP/API，理论可接入支持 MCP 的 Agent。

### 当前不推荐接入的原因

- 我们的城镇、店铺和雪景背景已经使用 sensenova-u1.6-lite + 像素后处理完成，风格统一；
- 当前玩法是打砖块 + 店铺经营，角色动画不是 P0 必需；
- SpriteCook 没有 Cocos Creator 专用导出，最终仍要手动导入和设置；
- 免费额度很少，付费订阅对当前剩余开发周期不划算；
- 我们的 SVG/代码素材、Pillow 切片、清单和验收流程已经覆盖大部分需求；
- 多引入一套外部账号、额度、许可和隐私流程，会增加管理成本。

## 5. 建议

**暂不安装、不订阅。** 如果后续确定需要角色精灵或动画，可先用免费额度做 1–2 个测试，重点检查：

1. 是否保持现有城镇像素风格；
2. 透明背景和锚点是否干净；
3. 动画帧是否稳定；
4. 导出的 PNG/ZIP 在 Cocos 中是否可用；
5. 免费公共画廊是否影响素材私密性。

通过小测试后再决定是否购买 Starter 或 Adventurer。
