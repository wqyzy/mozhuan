# 2026-12-18 第二十三轮实跑证据（炉心熔岩火球与三态裂纹）

- 取证脚本：`scripts/capture-round23-core.mjs`
- 原始记录：`probe.json`（console error 0、exception 0）
- 环境：Web 调试包 `game/build/web-mobile`，390×844 @2x，无头 Chrome CDP
- 说明：`closeup-*.png` 为从整屏截图裁切并最近邻放大的炉心特写（裁切区域 280×280 像素，放大 2 倍）

## 截图

| 文件 | 内容 |
| --- | --- |
| `01-core-intact.png` / `closeup-01-intact.png` | 完好状态：深色岩壳板 + 熔岩旋涡亮核 + 外圈火舌，标题战徽同款熔岩火球 |
| `02-core-cracked-first-hit.png` / `closeup-02-cracked-first-hit.png` | 裂纹状态（首次受击，1/11）：岩壳出现 2 条熔岩亮裂纹 |
| `03-core-cracked-half.png` / `closeup-03-cracked-half.png` | 裂纹状态（半血，5/11）：裂纹增加到 3 条，亮度随伤害提升 |
| `04-core-shattered-fresh.png` / `closeup-04-shattered-fresh.png` | 被打碎（刚击破）：岩壳崩成深色碎片向四周飞散、冲击环与火星 |
| `05-core-shattered-fading.png` | 被打碎（0.35 秒后）：碎片继续扩散并淡出，核心位置清空 |

## 关键记录

- `intact`：`coreHp=11, coreMaxHp=11, coreHits=0, coreDefeated=false, coreShatterMs=0`。
- `cracked-first-hit`：`coreHp=10, coreHits=1, coreDefeated=false`。
- `cracked-half`：`coreHp=6, coreHits=5, coreDefeated=false`。
- `shattered-fresh`：`coreHp=0, coreHits=11, coreDefeated=true, coreShatterMs≈1001`。
- `shattered-fading`：`coreShatterMs≈411, coreFlashMs=0`，仍在 Playing 状态继续清砖。
- 截图人工检查：三态区分明显；完好状态火舌不规则、岩壳板与中心旋涡清晰；裂纹为细橙金亮线不遮住中心；击碎后深色岩壳碎片与橙金火星四散，无浅色块状杂物堆叠。
