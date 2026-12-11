# 《炉火不熄》可复用提示词库

- [pixel-town-style.json](<pixel-town-style.json>)：炉城·明亮田园像素风的机器可读模板；
- [像素风复用规范](../../../../docs/design/2026-12-02-furnace-city-pixel-style-guide.md)：完整视觉、提示词和生成流程；
- [通用生成脚本](../../../../scripts/generate-pixel-scene.py)：生图、像素后处理和清单记录。

## 快速使用

1. 从 JSON 的 `promptTemplateZh` 或 `promptTemplateEn` 复制模板；
2. 替换【任务类型】和【构图】；
3. 保存为 prompt.txt；
4. 使用 JSON 的 `negativePrompt` 保存 negative.txt；
5. 执行：

```bash
python scripts/generate-pixel-scene.py --prompt-file prompt.txt --negative-file negative.txt --output-dir output --seed 20261202
```

已有栅格图时，可跳过后处理：

```bash
python scripts/generate-pixel-scene.py --prompt-file prompt.txt --raw-image raw.png --output-dir output --seed 20261202
```
