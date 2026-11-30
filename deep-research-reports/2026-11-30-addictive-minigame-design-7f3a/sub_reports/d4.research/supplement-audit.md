# d4 补研执行记录（2026-11-30）

## 固定提交
- 2048 478b6ec346e3787f589e4af751378d06ded4cbbc；Hextris 3f4847dc8fd7dab3d1c87e6324b9159d92fbd396；Arkanoid e9b13178ad59cff7866fe4e6cd14f260af6d6310
- GravitySwitch c8f3915dac4bfad19889917d20dbb01ea2ec4670；Daily Games 40ce615b2884e130a90e8ebf78a4077c362ebd9e；cocos-ball-sort e912e2c252b4f8a6dea67085a0b6266c10958f05
- Cocos MiniGame Forge dfca566372fc351526b86cc8738087955a73f52d；dsh-minigames 7daa4095ac55a149d7142fd177c2426e2bd7b442
- leigest519/OpenGame c9bea37786af524bf3bbe802f2b67d23816fa5c0；nexu-io/opengame 379734673169cab577227dabf05a341d6de6eccc

## 登录检索
- gh search code 分项检索 tt.login / wx.login / access_token / leaderboard；GitHub code search 配额中途耗尽（403）。未反复重试。
- 对八个固定提交本地克隆使用 grep 正则 tt\.login|wx\.login|access_token|openid|signIn|login 检索 js/ts/tsx/json/md；唯一命中为 Daily Games 英文/西班牙文 legal 文本，明确无用户数据库、登录或云同步。
- 抖音 tt.login 与微信 code2Session 官方正文经抓取核对：临时 code 需由服务端校验，匿名设备标识不等于账号或跨设备同步。

## README—源码矩阵
| 仓库 | 核对结果 |
|---|---|
| 2048 | README 的最高分存储在源码中存在；无每日/无尽/登录宣称。 |
| Hextris | “addictive”为作者描述，无留存数据；无尽生成存在；README 自承认不活跃。 |
| GravitySwitch | 存档、成就、每日挑战有源码；同题注释与本地日期实现冲突；音频、广告、分析 stub 由 README 主动披露；30 关可解宣称本轮未运行模拟器。 |
| Daily Games | 每日五题、练习不写统计与源码一致；“更好成绩可替换”与 saveBestResult 冲突；无登录/云同步。 |
| Arkanoid | 动态关卡、道具、PHP 记录依赖有文档；源码仅 10 关，README“endless”不成立。 |
| cocos-ball-sort | README 仅项目名与一句描述；Cocos 3.8.2 package/settings 存在，但未见构建 profile；分享仅微信。 |
| Cocos MiniGame Forge | 目标与里程碑明确；不是完整工程；激励视频 fallback 仅为参考文档，平台 adapter 未实现。 |
| dsh-minigames | README 的离线 Canvas、localStorage、暂停和测试宣称有静态对应；本轮未执行其测试。 |

## 运行与维护抽检
- 2048：python -m http.server 8765；/、js/game_manager.js、js/local_storage_manager.js 均 HTTP 200，分别 4087/7899/1651 字节。仅证明静态资源可服务，不证明浏览器交互或抖音兼容。
- Daily Games：固定提交 npm ci --ignore-scripts 成功；npm test 为 115 通过、1 失败（stats.test.ts:190，迁移后期望 850 实际 undefined）；单独 npm run build 成功，tsc -b + Vite 5.4.21，258 modules，2.58 秒。日志：daily-games-build.log、daily-games-production-build.log。
- Cocos：package.json 为 creator/version 3.8.2，settings 目录存在；未启动 Cocos IDE，不能声称构建通过。
- CI：dsh auto-release 最近一次成功；leigest519/OpenGame 的 Qwen Code CI 最近一次失败、E2E 最近一次失败；nexu-io/opengame 主 checks 在取证时为 queued，其他多项 workflow 成功。CI 状态只说明工程维护，不代表留存或平台验证。
- 近 90 天 issue/PR（2026-09-01 起）：2048 28、Hextris 1、Arkanoid 0、GravitySwitch 0、Daily Games 0、cocos-ball-sort 0、Forge 0、dsh 4、leigest519 1、nexu-io 185。release：Hextris v1.1、Arkanoid v1.1.0、cocos-ball-sort v1.1.8；其余所查无 release。

## 许可证
- Arkanoid LICENSE 为 GPLv3 文本，API SPDX GPL-3.0；Hextris LICENSE.md 为 GPLv3，API 因识别问题显示 NOASSERTION，二者文本不冲突。
- leigest519/OpenGame 与 nexu-io/opengame 固定提交均含 LICENSE，API SPDX Apache-2.0。
- Daily Games 与 cocos-ball-sort 仍为 null，未见根许可证。

## 剩余缺口
- 未找到 Hextris/dsh/cocos-ball-sort 的长时间运行性能基准、内存泄漏追踪或节点回收压测；Hextris 只有 2014 年用户报告偶发慢（issue #28），不能解释为当前版本性能结论。
- 未做 Cocos IDE 构建、抖音真机、广告/分享/登录联调。
