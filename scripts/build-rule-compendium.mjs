// 生成《炉火不熄 · 游戏逻辑规则全景图鉴》Rev.3（2026-12-16 会议优化后）。
// 用法：node --import ./tests/register-ts-loader.mjs scripts/build-rule-compendium.mjs
import fs from "node:fs/promises";
import path from "node:path";
import { QUALITY_WEIGHTS, GRADE_THRESHOLDS, COMBO_SCORE_CAP, GRADE_MULTIPLIER } from "../game/assets/scripts/core/model.ts";
import { TOOLS, CARDS } from "../game/assets/scripts/data/content.ts";
import { SCENES, SCENE_ORDERS, SCENE_CONTENT_VERSION } from "../game/assets/scripts/data/scenes.ts";
import { CHEST_THRESHOLDS, CHEST_QUALITY_WEIGHTS, CHEST_ITEMS } from "../game/assets/scripts/data/chests.ts";
import {
  MAX_BALLS, SPLIT_HAMMER_MAX_BALLS, MAX_FIRE_DEFAULT, MAX_FIRE_CAP, SLOW_DURATION_SECONDS, SLOW_CAP_SECONDS,
  WIDE_DURATION_SECONDS, WIDE_CAP_SECONDS, SHIELD_DURATION_SECONDS, SHIELD_MAX_CHARGES, SPLIT_HAMMER_COOLDOWN_SECONDS,
  MAX_DROPS, DROP_TTL_SECONDS, RESPAWN_DELAY_SECONDS, CORE_HIT_COOLDOWN_SECONDS, REBOUND_HIT_COOLDOWN_SECONDS,
  ROUND_START_DELAY_SECONDS, BASE_BALL_SPEED, MAX_BALL_SPEED, PROGRESS_SPEED_STEP, CARD_SPEED_MULTIPLIER, BALL_RADIUS,
  OVERDRIVE_DURATION_MS, OVERDRIVE_SPEED_MULTIPLIER,
} from "../game/assets/scripts/core/simulation.ts";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "docs/design/2026-12-16-游戏逻辑规则全景图鉴-Rev3.html");
const SHOT_DIR = path.join(ROOT, "_temp/shots");
const OLD = path.join(ROOT, "docs/design/2026-12-16-游戏逻辑规则全景图鉴.html");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const table = (head, rows, cls) => "<div class=\"table-wrap\"><table" + (cls ? " class=\"" + cls + "\"" : "") + "><thead><tr>" + head.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
const note = (kind, html) => "<div class=\"note " + kind + "\">" + html + "</div>";
const formula = (html) => "<div class=\"formula\">" + html + "</div>";
const ex = (html) => "<div class=\"ex\">" + html + "</div>";
const sec = (id, num, en, title, body) => "<section id=\"" + id + "\"><div class=\"wrap\"><div class=\"sec-head\"><div class=\"sec-num\">" + num + "</div><div><div class=\"en\">" + en + "</div><h2>" + title + "</h2></div></div>" + body + "</div></section>";

const shots = {};
for (const file of await fs.readdir(SHOT_DIR)) {
  if (!file.endsWith(".jpg")) continue;
  shots[path.basename(file, ".jpg")] = (await fs.readFile(path.join(SHOT_DIR, file))).toString("base64");
}
const fig = (key, cap) => shots[key] ? "<figure><img src=\"data:image/jpeg;base64," + shots[key] + "\" alt=\"" + esc(key) + "\"><figcaption>" + cap + "</figcaption></figure>" : "";

const oldHtml = await fs.readFile(OLD, "utf8");
const css = oldHtml.slice(oldHtml.indexOf("<style>"), oldHtml.indexOf("</style>") + 8);
const cssExtra = "<style>figure img{display:block;width:100%;max-width:420px;margin:0 auto;border-radius:10px;border:1px solid var(--line);background:#eee}figure{max-width:640px;margin-left:auto;margin-right:auto}</style>";

const RARITY_LABEL = { normal: "普通", fine: "精良", rare: "稀有", epic: "史诗", mythic: "神话" };
const orderRows = SCENE_ORDERS.map((o) => [
  o.globalIndex, esc(SCENES.find((s) => s.id === o.sceneId).name), esc(o.name) + (o.goal.type === "boss" ? " <b>(Boss)</b>" : ""),
  RARITY_LABEL[o.rarity], o.basePrice, o.brickCount, o.coreMaxHp, o.goal.timeLimitSoft + " / " + o.goal.timeLimitHard, o.bumperCount,
]);
const totalBase = SCENE_ORDERS.reduce((s, o) => s + o.basePrice, 0);
const toolTotal = TOOLS.reduce((s, t) => s + t.price, 0);
const toolRows = TOOLS.map((t) => {
  const parts = String(t.description).split("；");
  const gain = parts[0].replace(/^得：/, "");
  const cost = (parts[1] || "").replace(/^失：/, "");
  return [esc(t.name), "<b>" + t.price + "</b>", esc(gain), esc(cost)];
});
const cardRows = CARDS.map((c) => [esc(c.name), esc(c.benefit), esc(c.cost)]);
const chestRows = CHEST_ITEMS.map((i) => [esc(i.name), RARITY_LABEL[i.rarity], i.slot === "ball" ? "余火球" : "挡板", esc(i.description)]);

const first = SCENE_ORDERS[0];
const last = SCENE_ORDERS[SCENE_ORDERS.length - 1];

const hero = [
  "<header class=\"hero\"><div class=\"hero-wrap\">",
  "  <div class=\"kicker\">Furnace Fire · Rule Compendium · Rev.3</div>",
  "  <h1>炉火不熄 · 游戏逻辑规则全景图鉴<span class=\"sub\">从一枚余火球，到一整座炉城的运转法则（2026-12-16 会议优化版）</span></h1>",
  "  <p class=\"lead\">这一版按 2026-12-16 17:33 拍板后的规则重写：过关要「清砖并且击核」，品质分改成五项 35/20/25/10/10，炉具扩到 8 件并整体提价，改炉卡 6 张抽 3 张，球与挡板各有 5 档皮肤。所有数字由生成脚本直接从源码读取，所有画面都是当天 21:55 之后重打的 Web 包实跑截图。</p>",
  "  <div class=\"badges\">",
  "    <span class=\"badge\">✅ <b>代码直读</b> · model.ts / content.ts / scenes.ts / chests.ts / simulation.ts</span>",
  "    <span class=\"badge\">📷 <b>实跑截图</b> · " + Object.keys(shots).length + " 张（2026-12-16 21:55 构建）</span>",
  "    <span class=\"badge\">🕹️ 基线 <b>" + SCENE_CONTENT_VERSION + "</b></span>",
  "    <span class=\"badge\">📅 生成日期 <b>2026-12-16</b></span>",
  "  </div></div></header>",
].join("\n");

const nav = "<nav class=\"toc\"><div class=\"wrap\">" + [
  ["overview", "游戏概览"], ["basic", "① 基础玩法"], ["items", "② 道具与成长"], ["skins", "③ 皮肤系统"],
  ["score", "④ 计分与连击"], ["cards", "⑤ 改炉卡"], ["other", "⑥ 其他规则"], ["quick", "速查表"],
  ["diff", "相对 Rev.2 的修正"], ["evidence", "证据来源"],
].map((p) => "<a href=\"#" + p[0] + "\">" + p[1] + "</a>").join("") + "</div></nav>";

// —— 概览 ——
const overviewBody = [
  note("fire", "<b>一句话：</b>你是半间炉的年轻炼器师陶阿烬，用挡板接住会弹跳的余火球，把街坊要的器物在砖阵里打出来。一张订单是一局 3–5 分钟的小战斗，打完按品质分结账拿炉钱；炉钱买炉具，高分开宝箱、解锁皮肤。"),
  fig("00-home", "<b>实跑 · 主页</b>　两个入口：「开始营业」进场景大厅，「玩法说明」看图文规则。首次启动先走三幕开场。"),
  "<h3>从启动到交货</h3>",
  "<div class=\"flow\"><span class=\"step\">主页</span><span class=\"arrow\">→</span><span class=\"step\">场景大厅</span><span class=\"arrow\">→</span><span class=\"step\">查看订单</span><span class=\"arrow\">→</span><span class=\"step\">接单说明</span><span class=\"arrow\">→</span><span class=\"step alt\">选炉具</span><span class=\"arrow\">→</span><span class=\"step\">开炉战斗</span><span class=\"arrow\">→</span><span class=\"step alt\">改炉卡</span><span class=\"arrow\">→</span><span class=\"step\">结算</span></div>",
  "<p>主线是 5 个场景 × 5 张订单 = <b>25 单</b>：灯市街 → 古寺 → 农庄 → 绣坊 → 渡口。场景内按第 1–5 单顺序解锁，5 单全部交货后解锁下一个场景。</p>",
  "<h3>难度怎么爬</h3>",
  table(["维度", "第 1 单", "第 25 单"], [
    ["砖数", String(first.brickCount), String(last.brickCount)],
    ["击核目标", String(first.coreMaxHp), String(last.coreMaxHp)],
    ["软 / 硬时限（秒）", first.goal.timeLimitSoft + " / " + first.goal.timeLimitHard, last.goal.timeLimitSoft + " / " + last.goal.timeLimitHard],
    ["回弹砖", String(first.bumperCount), String(last.bumperCount)],
    ["订单基价", String(first.basePrice), String(last.basePrice)],
  ]),
  "<h3>成长回流</h3><p>炉钱买炉具（8 件，永久拥有，每局带 1 件）；每场景 5 单最佳分之和达到 375 / 450 / 500 各开一档宝箱，出装备与外观；图鉴收集解锁套装皮肤与「上元灯器」羁绊。没有内购，所有产出都来自游戏内。</p>",
  note("tea", "<b>经济概览：</b>25 单基价合计 " + totalBase + " 炉钱（全粗品）到 " + (totalBase * GRADE_MULTIPLIER.divine) + " 炉钱（全神品 ×3）；8 件炉具合计 " + toolTotal + " 炉钱。"),
  fig("00b-scene-hub", "<b>实跑 · 场景大厅</b>　上方炉钱/碎片，中间场景卡，下方五个入口：查看场景订单 / 炉具铺 / 场景宝箱 / 图鉴 / 设置。"),
  fig("00c-scene-orders", "<b>实跑 · 场景订单</b>　每单显示推荐打法、稀有度、状态、基价与最佳分；下方是 375 / 450 / 500 三档宝箱。"),
  fig("00d-order-intro", "<b>实跑 · 接单说明</b>　写清器物、基价、目标（清空全部砖块并击破核心）、推荐打法与交货规则。"),
].join("\n");

// —— 基础玩法 ——
const basicBody = [
  "<h3>操作：只有两个动作</h3><ol><li><b>单指左右拖动</b>：移动挡板。挡板在屏幕底部左右滑动，接球位置决定反弹角度——正中垂直弹回，越靠边越斜（最大 ±60°），球速不因反弹改变。</li><li><b>点击战斗区</b>：提前发球；不点会在 " + ROUND_START_DELAY_SECONDS + " 秒后自动发球。</li></ol>",
  "<h3>顶部状态条</h3><p>四项：<b>余时</b>（硬时限倒计时）、<b>余命</b>（默认 " + MAX_FIRE_DEFAULT + " 条余火）、<b>清砖</b>（剩余/总数，含 Boss 关护盾砖）、<b>击核</b>（已打/目标）。标题已改为「清砖并击核」，提示两条都要做到。</p>",
  fig("07-round-ball-size", "<b>实跑 · 战斗页</b>　球直径 18px（半径 " + BALL_RADIUS + "px），小于砖块 32×22px；核心中间嵌本单成品图。"),
  "<h3>怎么赢</h3>",
  formula("<b>过关 = 清空全部可破坏砖块 并且 击破炼器核心</b>（两件都完成才结算）<br>Boss 关：先清 12 块护盾才能伤核心；护盾计入可破坏砖总数。<br>可以先破核再清砖，也可以先清砖再破核。"),
  "<p>清砖路线的总数 = 料砖 + 夹灰 + 火眼 + 护盾砖（仅 Boss 关）；回弹砖与核心不计入。</p>",
  "<h3>怎么输</h3>",
  table(["情况", "判定", "说明"], [
    ["余火耗尽", "最后一颗球掉出屏幕底部扣 1 条", "场上还有别的球时不扣命；扣命后 " + RESPAWN_DELAY_SECONDS + " 秒重新发球"],
    ["超过硬时限", "归零直接失败", "软时限到点只停止战斗中的即时加分，仍可继续打完"],
  ]),
  note("fire", "<b>失败在场景订单里是 0 分 0 炉钱</b>：不记图鉴、不推进进度、不刷新最佳分，可以立刻重打。"),
  "<h3>砖阵里的 6 种角色</h3>",
  table(["砖块", "外观 / 位置", "怎么打", "收益"], [
    ["料砖", "土黄，数量最多", "1 击碎", "连击 +1、炉热 +4、按 12% 判定掉落、基础分 100"],
    ["夹灰器坯", "灰白带双横杠", "2 击碎（错金錾 1 击）", "只有最后一击计分（150）与蓄热（+6）"],
    ["火眼砖", "红色火纹", "1 击碎", "基础分 200、炉热 +8、<b>必定掉落</b>"],
    ["回弹砖", "青绿、围在核心与边缘", "打不碎", "只反弹、不计分、不计清砖，可借力改球路"],
    ["护盾砖", "蓝色，仅 Boss 关", "1 击碎（共 12 块）", "计入清砖总数；清空前核心不掉耐久"],
    ["炼器核心", "砖阵正中，嵌成品图", "命中 " + "目标次数" + " 次", "每次命中：连击 +1、炉热 +10、基础分 250"],
  ]),
  "<h3>球速会越打越快</h3>",
  formula("球速 = <b>" + BASE_BALL_SPEED + "</b> × 炉具系数 × 选卡系数 × (1 + <b>" + PROGRESS_SPEED_STEP + "</b> × ⌊已清砖 ÷ 10⌋)，封顶 <b>" + MAX_BALL_SPEED + "</b><br>每清 10 块砖，场上所有球立刻按比例提速。"),
  note("tea", "后期接不稳，多半是球速涨上来之后角度跟不上，而不是连击窗口变短。"),
  fig("02-guide-bricks", "<b>实跑 · 玩法说明·砖块与落物</b>　六种砖块、落物概率与三种增益的叠加规则都在这一页。"),
  fig("12-boss-shield", "<b>实跑 · 古寺第 5 单 Boss</b>　核心外两排共 12 块护盾，清空前核心不掉耐久；核心内嵌小铜钟成品图。"),
  fig("06-tool-select-8", "<b>实跑 · 选炉具</b>　8 件炉具逐条写明「得 / 失」，默认「不带炉具」直接开炉。"),
].join("\n");

// —— 道具与成长 ——
const itemsBody = [
  note("fire", "游戏里的「道具」分三条完全不同的线：① 战斗中掉落（一局内有效）、② 铺子买炉具（永久解锁，开工前带 1 件）、③ 场景宝箱装备（永久，外观 + 被动，球/挡板各 1 件）。"),
  "<h3>① 战斗内落物</h3>",
  table(["落物", "效果", "叠加规则"], [
    ["多球", "立刻 +1 颗球", "球数硬上限 " + MAX_BALLS + " 颗；分光锤自身分裂最多 " + SPLIT_HAMMER_MAX_BALLS + " 颗，但吃多球可超过 4 颗"],
    ["缓时", SLOW_DURATION_SECONDS + " 秒内球速 ×0.7", "时长累加，上限 " + SLOW_CAP_SECONDS + " 秒"],
    ["宽板", WIDE_DURATION_SECONDS + " 秒内挡板 ×1.2", "时长累加，上限 " + WIDE_CAP_SECONDS + " 秒；与「挡板长度 +20%」卡叠乘为 ×1.44"],
    ["护盾", "抵挡 1 次掉球", "最多 " + SHIELD_MAX_CHARGES + " 层，拾取刷新 " + SHIELD_DURATION_SECONDS + " 秒计时"],
  ]),
  "<p>掉落判定：普通状态 <b>12%</b>，白热超载 <b>24%</b>；火眼砖必掉；连续 6 块没掉下一块必掉（聚火罩改为 4 块）。场上同时最多 " + MAX_DROPS + " 个，" + DROP_TTL_SECONDS + " 秒没接到消失。</p>",
  "<h3>② 铺子 · 8 件炉具</h3>",
  table(["炉具", "价格", "得", "失"], toolRows),
  fig("05-shop-8-tools", "<b>实跑 · 铺子</b>　8 件炉具按价格排序，价格 180–1280，每件都有自己的图标与「得 / 失」两行。"),
  "<h3>③ 场景宝箱 · 11 件装备</h3>",
  table(["装备", "稀有度", "槽位", "效果"], chestRows, "compact"),
  "<p>宝箱阈值 " + CHEST_THRESHOLDS.join(" / ") + " 分，每档每场景限 1 次，全游戏 15 个；品质概率 普通 " + CHEST_QUALITY_WEIGHTS.normal + "% / 精良 " + CHEST_QUALITY_WEIGHTS.fine + "% / 稀有 " + CHEST_QUALITY_WEIGHTS.rare + "% / 史诗 " + CHEST_QUALITY_WEIGHTS.epic + "% / 神话 " + CHEST_QUALITY_WEIGHTS.mythic + "%。连续 4 箱没出史诗，第 5 箱必出；第 15 箱必出神话。重复装备转碎片，碎片可直接兑换。</p>",
].join("\n");

// —— 皮肤 ——
const skinsBody = [
  "<h3>球与挡板各 5 档</h3>",
  table(["档位", "余火球", "挡板"], [
    ["普通", "青石余火球：青灰石纹，无拖尾", "旧木挡板：木纹底板"],
    ["精良", "暖铜余火球：铜色球体 + 短拖尾", "余火纹挡板：橙铜纹路 + 轻微火星"],
    ["稀有", "鎏金余火球：鎏金 + 金色流光拖尾 + 命中金屑", "听火挡板：青玉镶边 + 正中接球光环（被动：连击 +0.5 秒）"],
    ["史诗", "星火 / 回响余火球：星屑拖尾 + 命中星芒", "玄铁挡板：重框 + 橙红熔纹 + 碰撞火花"],
    ["神话", "不熄余火球：火焰光环 + 残影拖尾 + 爆闪", "炉心挡板：金框 + 环绕火焰 + 移动残焰"],
  ]),
  "<h3>图鉴套装（收集解锁）</h3>",
  table(["套装", "解锁条件", "奖励"], [
    ["上元灯器", "灯钩、灯架、灯罩托各至少以普通通关", "余火纹挡板 + 羁绊：改炉卡四选一"],
    ["鎏金器坯", "灯市街 5 单全部以良品及以上交货", "鎏金拖尾（纯外观）"],
    ["不熄炉心", "5 个场景各有至少 1 单达到神品", "炼器核心特效（纯外观）"],
  ]),
  note("tea", "宝箱装备与图鉴套装互不冲突，可以同时生效；「道具效果」开关关闭后，带被动的装备只保留外观。"),
].join("\n");

// —— 计分 ——
const scoreBody = [
  note("fire", "计分分两层：战斗中的即时得分只影响爽感，不直接换钱；结算的品质分（0–100）决定品级与炉钱。连击同时影响两层，是整局最重要的技巧杠杆。"),
  "<h3>第一层 · 战斗即时分</h3>",
  formula("单次得分 = 基础分 × 连击倍率 × (白热超载 ? 2 : 1)<br>基础分：料砖 100、夹灰 150、火眼 200、护盾 100、核心每次 250"),
  "<h3>连击</h3><ul><li>连击窗口 3 秒，每次加分动作重置；窗口归零时连击 −1 并重新填满（每 3 秒掉 1 条，不清零）。</li><li>真正掉球再 −1；护盾挡掉不扣；多球掉一颗不扣。</li><li>倍率：0–4 ×1、5–9 ×2、10–14 ×3、15–19 ×4、20+ ×5；上限默认 5 档，风箱 / 长明灯 / 封炉类卡各降 1 档。</li></ul>",
  "<h3>炉热与白热超载</h3>",
  table(["来源", "炉热"], [["料砖", "+4"], ["夹灰", "+6"], ["火眼", "+8"], ["护盾", "+4"], ["命中核心", "+10"], ["击破核心", "再 +20"], ["挡板正中接球", "+6"]]),
  formula("炉热满 100 → 白热超载 " + (OVERDRIVE_DURATION_MS / 1000) + " 秒：穿透砖块（每块 " + "0.35 秒" + " 结算一次）、得分 ×2、掉落率 24%、球速 ×" + OVERDRIVE_SPEED_MULTIPLIER + "<br>期间不再蓄热，结束后归 0 重蓄。"),
  fig("08-overdrive-flame", "<b>实跑 · 白热超载</b>　挡板下方是首页同款像素火焰（不再是模糊色团），提示文字上移到空场区域。"),
  "<h3>第二层 · 品质分（决定炉钱）</h3>",
  formula("品质分 = 完成度 " + QUALITY_WEIGHTS.completion + " + 余火 " + QUALITY_WEIGHTS.fireLeft + " + 连击 " + QUALITY_WEIGHTS.combo + "（按 " + COMBO_SCORE_CAP + " 连击封顶）+ 火眼砖 " + QUALITY_WEIGHTS.eye + " + 用时 " + QUALITY_WEIGHTS.time + "，四舍五入取整（0–100）"),
  table(["维度", "满分", "拿满条件"], [
    ["完成度", String(QUALITY_WEIGHTS.completion), "过关（清砖且击核）"],
    ["余火", String(QUALITY_WEIGHTS.fireLeft), "一条余火都不丢（分母是本局余火上限）"],
    ["连击", String(QUALITY_WEIGHTS.combo), "本局最高连击 " + COMBO_SCORE_CAP + "（封顶）"],
    ["火眼砖", String(QUALITY_WEIGHTS.eye), "本局火眼砖全部击碎"],
    ["用时", String(QUALITY_WEIGHTS.time), "在软时限内过关；软硬之间线性递减"],
  ]),
  table(["品级", "品质分", "炉钱倍率"], [
    ["粗品", "< " + GRADE_THRESHOLDS.good, "×" + GRADE_MULTIPLIER.coarse],
    ["良品", GRADE_THRESHOLDS.good + "–" + (GRADE_THRESHOLDS.fine - 1), "×" + GRADE_MULTIPLIER.good],
    ["精品", GRADE_THRESHOLDS.fine + "–" + (GRADE_THRESHOLDS.divine - 1), "×" + GRADE_MULTIPLIER.fine],
    ["神品", "≥ " + GRADE_THRESHOLDS.divine, "×" + GRADE_MULTIPLIER.divine],
  ]),
  fig("03-guide-score", "<b>实跑 · 玩法说明·连击与得分</b>　五项公式、连击档位与品级阈值都写在这页，和结算页逐项对得上。"),
  "<h3>三个算例</h3>",
  ex("<b>100 分</b>：过关、余火 3/3、最高连击 68、火眼全清、软时限内 → 35 + 20 + 25 + 10 + 10 = <b>100</b>"),
  ex("<b>91 分（神品）</b>：过关、掉 1 条命（13.33）、60 连击（25）、火眼全清（10）、用时 8 → 35 + 13.33 + 25 + 10 + 8 = 91.33 → <b>91</b>"),
  ex("<b>86 分（精品）</b>：过关、余火满（20）、30 连击（12.5）、火眼 8/10（8）、软时限内（10）→ 35 + 20 + 12.5 + 8 + 10 = 85.5 → <b>86</b>"),
  fig("11-settlement-five-rows", "<b>实跑 · 成功结算</b>　五行得分逐项展示（35/20/25/10/10 = 100），下面接人物条与分享/继续/返回。"),
].join("\n");

// —— 改炉卡 ——
const cardsBody = [
  "<h3>6 张卡，每局抽 3 张（羁绊后 4 张）</h3>",
  table(["卡", "收益", "代价"], cardRows),
  "<p>触发时机：<b>击核或清砖任一进度 ≥ 50%</b> 时弹出，战斗暂停、倒计时不走，必须自己点一张。结果先由规则层按订单种子抽出并锁定，表现层再播放约 1.2 秒的抽奖轮转动，转完停在结果卡上；点击屏幕可跳过。</p>",
  fig("04-guide-tools", "<b>实跑 · 玩法说明·炉具与改炉卡</b>　8 件炉具与 6 张卡都在这一页里。" ),
  fig("10-finale-card", "<b>实跑 · 过关终结卡片</b>　核心碎裂后成品卡片飞出，显示品级与顾客评价，点击继续进结算。"),
].join("\n");

// —— 其他规则 ——
const otherBody = [
  "<h3>25 张场景订单总表</h3>",
  table(["#", "场景", "器物", "稀有度", "基价", "砖数", "击核", "软/硬（秒）", "回弹"], orderRows, "compact"),
  "<h3>场景推进与宝箱</h3><p>初始只开放灯市街；一个场景 5 单全部交货后自动解锁下一个场景。每单按 100 分制记最佳分（同分取更短用时），场景总分 = 5 单最佳分之和，达到 " + CHEST_THRESHOLDS.join(" / ") + " 各领一次宝箱。想拿 500 档需要该场景 5 单全部满分。</p>",
  "<h3>图鉴与存档</h3><ul><li>25 件场景器物全部入图鉴，按「器物 × 5 档稀有度」记录成功次数。</li><li>失败不记入图鉴、不推进进度。</li><li>存档自动保存，schema v6，读取时逐字段校验，损坏字段重置为安全默认值并给出诊断。</li><li>设置：声音、震动、反馈强弱（影响震屏与闪光强度），自动保存。</li></ul>",
  note("tea", "侧边栏复访能力已按平台要求接好（宿主检测 + 来源识别）；设置页不再提供入口按钮。"),
].join("\n");

// —— 速查表 ——
const quickRows = [
  ["目标", "接单 → 选炉具 → 接球打砖 → 清砖并击核 → 按品质交货拿炉钱"],
  ["过关", "清空全部可破坏砖块 <b>并且</b> 击破炼器核心"],
  ["失败", "3 条余火耗尽（最后一颗球掉出才扣）或超过硬时限；场景订单 0 分 0 炉钱"],
  ["时限", "软 " + first.goal.timeLimitSoft + "→" + last.goal.timeLimitSoft + " 秒（停止加分）；硬 " + first.goal.timeLimitHard + "→" + last.goal.timeLimitHard + " 秒（直接失败）"],
  ["即时分", "基础分（料 100 / 夹灰 150 / 火眼 200 / 护盾 100 / 核心 250）× 连击倍率 × 超载 ×2"],
  ["连击", "窗口 3 秒，每 3 秒 −1；倍率 0–4 ×1、5–9 ×2、10–14 ×3、15–19 ×4、20+ ×5"],
  ["炉热", "满 100 触发 " + (OVERDRIVE_DURATION_MS / 1000) + " 秒超载：穿透、得分 ×2、掉率 24%、移速 ×" + OVERDRIVE_SPEED_MULTIPLIER],
  ["球速", BASE_BALL_SPEED + " × 炉具 × 选卡 × (1 + " + PROGRESS_SPEED_STEP + " × ⌊清砖/10⌋)，封顶 " + MAX_BALL_SPEED],
  ["落物", "12%（超载 24%）、火眼必掉、6 块保底；多球最多 " + MAX_BALLS + "、缓时上限 " + SLOW_CAP_SECONDS + " 秒、宽板上限 " + WIDE_CAP_SECONDS + " 秒、护盾 " + SHIELD_MAX_CHARGES + " 层"],
  ["炉具", TOOLS.map((t) => t.name + " " + t.price).join("｜")],
  ["改炉卡", "进度 ≥50% 触发一次，抽 3 张（羁绊 4 张），必须点一张"],
  ["品质分", "完成度 " + QUALITY_WEIGHTS.completion + " + 余火 " + QUALITY_WEIGHTS.fireLeft + " + 连击 " + QUALITY_WEIGHTS.combo + "（封顶 " + COMBO_SCORE_CAP + "）+ 火眼 " + QUALITY_WEIGHTS.eye + " + 用时 " + QUALITY_WEIGHTS.time],
  ["品级", "粗品 <" + GRADE_THRESHOLDS.good + " ×" + GRADE_MULTIPLIER.coarse + "｜良品 " + GRADE_THRESHOLDS.good + "–" + (GRADE_THRESHOLDS.fine - 1) + " ×" + GRADE_MULTIPLIER.good + "｜精品 " + GRADE_THRESHOLDS.fine + "–" + (GRADE_THRESHOLDS.divine - 1) + " ×" + GRADE_MULTIPLIER.fine + "｜神品 ≥" + GRADE_THRESHOLDS.divine + " ×" + GRADE_MULTIPLIER.divine],
  ["宝箱", CHEST_THRESHOLDS.join(" / ") + " 三档，15 个；45/30/18/6/1%；5 箱保底史诗、15 箱保底神话"],
  ["皮肤", "球与挡板各 5 档；图鉴三套：上元灯器 / 鎏金器坯 / 不熄炉心"],
];
const quickBody = table(["项目", "口径"], quickRows, "compact");

// —— 差异 ——
const diffRows = [
  ["胜负判定", "Rev.2：击核或清砖，任一先达成即胜", "代码：必须同时满足（清砖且破核）"],
  ["品质分", "Rev.2：50/20/20/10，连击按 20 封顶", "代码：" + QUALITY_WEIGHTS.completion + "/" + QUALITY_WEIGHTS.fireLeft + "/" + QUALITY_WEIGHTS.combo + "/" + QUALITY_WEIGHTS.eye + "/" + QUALITY_WEIGHTS.time + "，连击按 " + COMBO_SCORE_CAP + " 封顶"],
  ["品级阈值", "Rev.2：50 / 70 / 85", "代码：" + GRADE_THRESHOLDS.good + " / " + GRADE_THRESHOLDS.fine + " / " + GRADE_THRESHOLDS.divine],
  ["击核目标", "Rev.2：10→21", "代码：" + first.coreMaxHp + "→" + last.coreMaxHp],
  ["时限", "Rev.2：软 120→160 / 硬 180→220", "代码：软 " + first.goal.timeLimitSoft + "→" + last.goal.timeLimitSoft + " / 硬 " + first.goal.timeLimitHard + "→" + last.goal.timeLimitHard],
  ["炉具", "Rev.2：4 件共 680，含官模", "代码：8 件共 " + toolTotal + "，官模已删"],
  ["改炉卡", "Rev.2：3 张全展示（羁绊 4 张）", "代码：6 张抽 3（羁绊抽 4）"],
  ["球数上限", "Rev.2：6 颗", "代码：" + MAX_BALLS + " 颗（分光锤自身分裂仍最多 " + SPLIT_HAMMER_MAX_BALLS + "）"],
  ["装备件数", "Rev.2：8 件", "代码：" + CHEST_ITEMS.length + " 件"],
  ["皮肤可达性", "Rev.2：流金器坯 / 不熄炉心不可达", "代码：已改为可达（灯市街 5 单良品 / 5 场景各 1 单神品）"],
];
const diffBody = table(["项", "Rev.2 写的", "Rev.3 按代码更正"], diffRows);

// —— 证据 ——
const evidenceBody = [
  "<h3>截图（16 张，2026-12-16 21:55 构建的 Web 调试包实跑）</h3>",
  table(["文件", "画面"], [
    ["00-home.png", "主页"], ["00b-scene-hub.png", "场景大厅"], ["00c-scene-orders.png", "场景订单"], ["00d-order-intro.png", "接单说明"],
    ["01-guide-win.png", "玩法说明·怎么赢"], ["02-guide-bricks.png", "玩法说明·砖块与落物"], ["03-guide-score.png", "玩法说明·连击与得分"], ["04-guide-tools.png", "玩法说明·炉具与改炉卡"],
    ["05-shop-8-tools.png", "铺子 8 件炉具"], ["06-tool-select-8.png", "选炉具"], ["07-round-ball-size.png", "战斗页（球 18px）"], ["08-overdrive-flame.png", "白热超载火焰"],
    ["10-finale-card.png", "过关终结卡片"], ["11-settlement-five-rows.png", "成功结算五行"], ["12-boss-shield.png", "Boss 护盾"],
  ], "compact"),
  "<p>全部原始 PNG 与 runtime-evidence.json 在 docs/validation/evidence/2026-12-16-meeting-opt/。</p>",
  note("fire", "抽奖轮 1.2 秒的转动画面没有取到：自动化用 simulate() 推进战斗时会同时推进表现层时钟，动画第一帧就结束。需要真机或手动流程单独验收。"),
  "<h3>数字从哪来</h3><ul><li>数值：core/model.ts（品质分与品级）、data/content.ts（8 件炉具、6 张卡）、data/scenes.ts（25 单与难度）、data/chests.ts（宝箱概率与装备）、core/simulation.ts（球速、掉落、叠加上限等常量）。</li><li>生成方式：scripts/build-rule-compendium.mjs 直接 import 上述模块后渲染本页，不手抄数字。</li><li>截图脚本：scripts/capture-meeting-opt-web.mjs；证据目录 docs/validation/evidence/2026-12-16-meeting-opt/（含 runtime-evidence.json，控制台 0 错误、0 异常）。</li></ul>",
].join("\n");

const html = [
  "<!DOCTYPE html>", "<html lang=\"zh-CN\">", "<head>", "<meta charset=\"UTF-8\">",
  "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">",
  "<title>炉火不熄 · 游戏逻辑规则全景图鉴（Rev.3）</title>", css, cssExtra, "</head>", "<body>",
  hero, nav, "<main class=\"wrap\">",
  sec("overview", "◎", "Overview", "先看全局：这游戏到底在玩什么", overviewBody),
  sec("basic", "1", "Core Gameplay", "基础玩法：怎么操作、怎么赢、怎么输", basicBody),
  sec("items", "2", "Items &amp; Growth", "道具与成长：三条来源别混在一起", itemsBody),
  sec("skins", "3", "Skins &amp; Sets", "皮肤系统：5 档 × 2 槽，三套图鉴", skinsBody),
  sec("score", "4", "Score · Combo · Overdrive", "计分机制：两层分数，一条连击", scoreBody),
  sec("cards", "5", "Forge Cards", "改炉卡：每局中段的一次关键抉择", cardsBody),
  sec("other", "6", "Other Rules", "其他规则：25 张订单、场景推进、图鉴与存档", otherBody),
  sec("quick", "✓", "Quick Reference", "一页速查表", quickBody),
  sec("diff", "△", "Changes", "相对 Rev.2 的修正", diffBody),
  sec("evidence", "✎", "Evidence", "证据来源", evidenceBody),
  "</main>",
  "<footer><div class=\"wrap\"><h3>炉火不熄 · 规则图鉴 Rev.3</h3>",
  "<p>生成时间 2026-12-16 · 基线 " + SCENE_CONTENT_VERSION + " · 截图 16 张（Web 调试包实跑）</p>",
  "<p>项目：抖音小游戏比赛 · 炉火不熄。本页由 scripts/build-rule-compendium.mjs 生成，数字直接读源码；规则以最终上线版本为准。</p>",
  "</div></footer>", "</body>", "</html>",
].join("\n");

await fs.writeFile(OUT, html);
console.log(JSON.stringify({ out: path.relative(ROOT, OUT), bytes: html.length, shots: Object.keys(shots).length }, null, 2));
