# 2026-12-17 皮肤素材重做（已接入游戏）

> 2026-12-17 用户确认后已由 `scripts/integrate-skin-rework-assets.py` 接入 `game/assets/v05`，接入与实跑记录见 `docs/validation/2026-12-17-round9-skin-integration-validation.md`。下方为候选阶段说明，保留作来源记录。

预览：

- 交互预览：[preview/skin-rework-preview.html](preview/skin-rework-preview.html)（浏览器打开可看拖尾炫光动画）
- 静态预览：[preview/skin-rework-preview.png](preview/skin-rework-preview.png)

生成脚本：`scripts/generate-skin-rework-assets.py`

## 本批内容

1. 挡板（拆分两套「余火纹」）
   - `paddles/set-ember-frame-256x128.png` + `set-ember-icon-32/64/128.png`：套装奖励「余火纹」（上元灯器），朱红漆身 + 金色菱形灯格纹 + 灯芯火窗 + 吊坠。
   - `paddles/chest-ember-frame-256x128.png` + `chest-ember-icon-32/64/128.png`：宝箱道具「余火纹挡板」（精良），胡桃木杆身 + 两道铜箍 + 焦痕余火裂纹 + 小余火窗，去掉吊坠和侧灯。
   - 两套均保持 128×64 逻辑网格、杆体严格落在 x=14..113 / y=22..36，放大 2 倍为 256×128，可直接替换战斗挡板帧。
2. 余火球（宝箱实际 6 个球皮全部重画为统一圆形球）
   - `balls/ball-{clean-stone,warm-copper,liquid-gold,starfire,echo,undying}-{32,64,128}.png`
   - 逻辑 64×64、2 倍放大 128×128，统一圆形轮廓与直径，只靠配色、铜箍、流动金纹、八角星纹、回响环纹、熔金裂纹+火徽区分。
   - 每颗球的拖尾/炫光参数在 `effects-spec.json`，预览页按参数展示形状差异（wisp / tail / ribbon / comet / ripple / flame）。

## 接入前待确认

- 宝箱「余火纹挡板」目前运行时与套装皮肤共用外观 id `ember-pattern`，接入时需为宝箱挡板单独新增外观 id/帧位与映射，避免再次混用。
- 球皮接入时替换 `v05/formal/b17/ball-*.png`（保留原文件名与 `.meta`），并同步 `BALL_SKIN_DRAW_SIZE`（新球统一约 24 世界像素即可）与 `drawTrails / drawBallSkinAura` 的配色和形态参数。
- 本目录仅为候选素材，尚未写入 `game/assets`、未改运行时映射。
