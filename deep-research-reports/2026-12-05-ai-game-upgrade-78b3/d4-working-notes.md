# d4 证据工作笔记

> 仅用于主 Agent 综合，不是独立证据。正式结论以 d4.evidence.json 及后续 review 为准。

## 可直接迁移的经验

1. 建立统一调色板文件、整数网格与最近邻渲染规则。
2. 使用“菜单/UI/关卡”世界隔离，避免后处理污染角色与可读性。
3. 设计 token 采用基础→语义→组件三层，并映射到 Cocos Widget/Label/Sprite。
4. 素材生产采用“参考图/风格锚点 + 主体 + 技术规格 + 动画细节”的提示词结构。
5. 批量生成每次 3 变体、固定 seed 做角色变体、图块集与精灵分开生成。
6. 精灵表输出机器可读 frame layout，再写 Cocos SpriteAtlas/SpriteFrame 适配。
7. 建立 visual snapshot / golden baseline / perceptual diff 的视觉回归门禁。

## 对《炉火不熄》的直接含义

- 现有确定性 Pillow 管线可保留，但需要补风格圣经、概念图、资产规格与变体矩阵。
- 先修设计 token 与组件系统，能在不重做全部素材的情况下显著改善 UI 品质。
- 场景与精灵的品质断层需要通过统一参考图和色阶规范解决，而不是继续增加图标数量。
- 顾客表情、器物状态、Boss 分层应进入 sprite sheet/动画 schema，而不是散落 PNG。
- Cocos 3.8.8 已有 Widget/Layout/Atlas/AnimationClip 管线，不需要引入 Web UI 框架。

## 证据限制

- SpriteBrew 依赖私有 Retro Diffusion API，生成质量不可独立复现。
- SEELE 的 450–1080 倍加速与 92% 可用率是项目方自述，不能当作本项目预期。
- 多条“高级感”经验来自 CSDN/网易等二手博客，需要交叉验证。
- 抖音平台特定视觉基准与 Cocos Store 原生插件覆盖不足。
- d4 的 claim 全部为 neutral，缺少 refute；review 应重点检查失败案例与批评视角。
