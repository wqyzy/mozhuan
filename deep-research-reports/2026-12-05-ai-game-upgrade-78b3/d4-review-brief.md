# d4 审查重点提示

> 供独立 review/perspective 使用，不是审查结论。

1. **反方缺失**：20 条 claim 全部 neutral，需检查是否遗漏 AI 素材失败案例、风格割裂、授权风险与工具锁定。
2. **SEELE 数据**：450–1080 倍加速与 92% 可用率来自项目方博客，必须标注为项目方宣称，不能当作独立 benchmark。
3. **SpriteBrew 许可**：AGPL-3.0 对衍生分发的影响需要准确表述；私有 Retro Diffusion API 的授权与商用边界需单独核验。
4. **Cocos API 表述**：`SpriteAtlas.getSpriteFrame(key)` 等调用方式需对照 3.8.8 官方 API 原文，避免把概念性适配写成已验证实现。
5. **二手博客**：CSDN、网易、text2img、32comic 等来源的“高级感”原则需要交叉验证或降级为开发者经验。
6. **Design Token**：三层 token 是合理方向，但 Cocos 3.8.8 无原生运行时 token 的表述需确认范围。
7. **Visual Regression**：0.1–0.5% 阈值是博客建议，不是 Cocos/抖音官方标准。
8. **平台缺口**：抖音特定视觉规范、Cocos Store 原生插件与真机性能证据不足，应保留 gap。
