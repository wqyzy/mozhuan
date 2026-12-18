# 《炉火不熄》素材提示词与资产规格

> 本目录是 AI 素材生产管道的上游事实源，包含风格圣经、资产 schema、提示词模板、负面词与变体矩阵。当前状态为 `draft`，仅用于准备与评审，不授权批量生图。

## 使用顺序

1. 读取 `style-bible.json`，确认风格版本与适用资产类别。
2. 为资产编写一份符合 `asset-spec.schema.json` 的规格文件。
3. 从 `templates/` 选择对应模板，用规格字段填充变量。
4. 从 `negative-prompts.md` 选择全局与类别负面词。
5. 按 `variant-matrix.json` 生成必要变体，不扩张未批准内容。
6. 生成后执行技术 QA、一致性 QA 与人工评审。
7. 记录模型、seed、参数、源图、导出图、哈希与授权状态。
8. 只有 QA 通过且授权非 `pending` 的资产才能进入 Cocos 与提交包。

## 目录

| 文件 | 用途 |
|---|---|
| `style-bible.json` | 风格、色板、像素尺度、构图、UI 与资产规则 |
| `asset-spec.schema.json` | 单份资产规格的机器可读契约 |
| `templates/scene.md` | 场景与背景提示词 |
| `templates/character.md` | 角色、顾客与表情提示词 |
| `templates/ware.md` | 器物与材质状态提示词 |
| `templates/ui.md` | UI 组件与图标提示词 |
| `templates/animation.md` | 帧动画与 sprite sheet 提示词 |
| `templates/result-theatre.md` | 结算交付后果画面提示词 |
| `negative-prompts.md` | 全局与分类负面提示词 |
| `variant-matrix.json` | P0/P1 资产变体边界 |
| `examples/light-hook.asset.json` | 灯钩资产规格示例 |

## 硬规则

- 原始素材只读保存，不覆盖、不重命名、不删除。
- 素材内不烘焙文字、UI、水印、第三方品牌或 IP。
- 同一资产的身份、比例、光源、描边与细节密度必须由参考锚点控制。
- 生成速度不等于品质；自动 QA 不能替代人工审美。
- 授权状态为 `pending` 的资产不得进入提交包。
- 当前阶段不调用生图工具。
