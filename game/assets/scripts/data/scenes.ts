import type { OrderDefinition, OrderRarity } from "../core/model";
import { RARITY_CONFIG, RARITY_ORDER } from "../core/content";

export type BuildTag = "multi-ball" | "chain" | "precision";

export interface SceneDefinition {
  version: 1;
  id: string;
  name: string;
  hostCustomerId: string;
  request: string;
  resultLine: string;
  orderIds: string[];
  accent: string;
  assetId: string;
}

export interface SceneOrderDefinition extends OrderDefinition {
  sceneId: string;
  sceneOrderIndex: number;
  globalIndex: number;
  itemId: string;
  assetId?: string;
  buildTag: BuildTag;
  requestText: string;
  deliveryText: string;
  finale: boolean;
}

export const SCENE_CONTENT_VERSION = "game-design-v0.6-scene-orders";

export const SCENES: SceneDefinition[] = [
  {
    version: 1,
    id: "lantern-street",
    name: "灯市街",
    hostCustomerId: "cui",
    request: "上元前让灯市街重新亮起来",
    resultLine: "灯钩挂上街灯，灯市街一盏盏亮了起来。",
    orderIds: [],
    accent: "#D97836",
    assetId: "v05.scene.lantern-street",
  },
  {
    version: 1,
    id: "ancient-temple",
    name: "古寺",
    hostCustomerId: "monastery",
    request: "让古寺的钟声重新响起来",
    resultLine: "钟声穿过院落，街坊在寺前驻足。",
    orderIds: [],
    accent: "#4D6D8A",
    assetId: "v05.scene.ancient-temple",
  },
  {
    version: 1,
    id: "farmstead",
    name: "农庄",
    hostCustomerId: "tie",
    request: "霜降前换好农庄旧农具",
    resultLine: "新农具下田，农庄赶上了霜前的最后一轮活。",
    orderIds: [],
    accent: "#60AB63",
    assetId: "v05.scene.farmstead",
  },
  {
    version: 1,
    id: "embroidery-workshop",
    name: "绣坊",
    hostCustomerId: "zhishi",
    request: "嫁女前凑齐绣坊嫁妆器物",
    resultLine: "嫁妆摆上绣坊案台，街坊都来讨一口喜气。",
    orderIds: [],
    accent: "#C46B4E",
    assetId: "v05.scene.embroidery-workshop",
  },
  {
    version: 1,
    id: "ferry-crossing",
    name: "渡口",
    hostCustomerId: "tongbo",
    request: "开春前让渡口的船重新下水",
    resultLine: "锚钩落水，渡口的船重新驶向对岸。",
    orderIds: [],
    accent: "#47ABA9",
    assetId: "v05.scene.ferry-crossing",
  },
];

// 2026-12-17：不再让后面的场景默认就是高阶订单。每张订单开局按场景权重随机出一个初始品级，
// 越往后的场景高阶概率略高；神话（最高阶）权重为 0，只能靠刷新品级刷出来。
export const SCENE_ORDER_INITIAL_RARITY_WEIGHTS: ReadonlyArray<Readonly<Record<OrderRarity, number>>> = [
  { normal: 50, fine: 30, rare: 15, epic: 5, mythic: 0 },
  { normal: 42, fine: 32, rare: 18, epic: 8, mythic: 0 },
  { normal: 34, fine: 32, rare: 22, epic: 12, mythic: 0 },
  { normal: 28, fine: 30, rare: 25, epic: 17, mythic: 0 },
  { normal: 22, fine: 28, rare: 27, epic: 23, mythic: 0 },
];

// 每张订单刷新品级所需铜钱：第一个场景 2，之后每个场景递增 2（2/4/6/8/10）。
export function getSceneOrderRerollCost(sceneId: string): number {
  const sceneIndex = SCENES.findIndex((scene) => scene.id === sceneId);
  return sceneIndex >= 0 ? (sceneIndex + 1) * 2 : 2;
}

function sceneOrderSeedUnit(key: string): number {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index++) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 100000) / 100000;
}

/** 稳定的初始品级：同一张订单每次开局结果不变，不写入存档也不出现神话。 */
export function rollInitialSceneOrderRarity(sceneIndex: number, orderIndex: number, sceneId = SCENES[sceneIndex]?.id ?? String(sceneIndex)): OrderRarity {
  const weights = SCENE_ORDER_INITIAL_RARITY_WEIGHTS[sceneIndex] ?? SCENE_ORDER_INITIAL_RARITY_WEIGHTS[0];
  const total = RARITY_ORDER.reduce((sum, rarity) => sum + weights[rarity], 0);
  let cursor = sceneOrderSeedUnit(sceneId + ":" + orderIndex + ":2095") * total;
  for (const rarity of RARITY_ORDER) {
    if (weights[rarity] <= 0) continue;
    cursor -= weights[rarity];
    if (cursor < 0) return rarity;
  }
  return "normal";
}

const PATTERN_BY_TAG: Record<BuildTag, string> = {
  "multi-ball": "seeded-wall",
  chain: "spiral",
  precision: "gate",
};

interface SceneOrderSeed {
  itemId: string;
  customerId?: string;
  name: string;
  codexId: string;
  assetId?: string;
  buildTag: BuildTag;
  patternId?: string;
  requestText: string;
  deliveryText: string;
  boss?: boolean;
}

const SCENE_ORDER_SEEDS: SceneOrderSeed[][] = [
  [
    { itemId: "light-hook", name: "灯钩", codexId: "manual-light-hook", assetId: "v05.ware.denggou", buildTag: "precision", patternId: "wall", requestText: "给崔掌柜的孙女打一枚能挂街灯的灯钩。", deliveryText: "灯钩挂上街灯，纸灯稳稳当当。" },
    { itemId: "light-rack", name: "灯架", customerId: "alu", codexId: "light-rack", assetId: "v05.ware.dengjia", buildTag: "multi-ball", requestText: "阿萝要一盏能提着跑的灯架。", deliveryText: "灯架被提起，暖光跟着脚步走。" },
    { itemId: "shade-holder", name: "灯罩托", codexId: "shade-holder", assetId: "v05.ware.dengzhaotuo", buildTag: "chain", patternId: "gate", requestText: "崔掌柜要一批托住纸罩的灯罩托。", deliveryText: "灯罩托装上街灯，灯市亮成一线。" },
    { itemId: "carry-lantern-ring", name: "提灯环", customerId: "lao-kan", codexId: "carry-lantern-ring", buildTag: "precision", requestText: "更夫老阚要一枚顺手耐用的提灯环。", deliveryText: "老阚提起灯环，巡夜的路亮了起来。" },
    { itemId: "carousel-lamp-rack", name: "走马灯架", codexId: "carousel-lamp-rack", buildTag: "multi-ball", requestText: "崔掌柜要为灯市添一盏会转的走马灯，作为上元主角。", deliveryText: "走马灯转起来，整条灯市街都亮了。", boss: false },
  ],
  [
    { itemId: "bell-clapper", name: "钟舌", codexId: "bell-clapper", buildTag: "precision", requestText: "守寺人要一枚能让旧钟重新发声的钟舌。", deliveryText: "钟舌落下，古寺第一次传出清响。" },
    { itemId: "qing-striker", name: "磬槌", codexId: "qing-striker", buildTag: "chain", requestText: "寺里要一根敲磬不闷的磬槌。", deliveryText: "磬声在院落里荡开，僧人们停下脚步。" },
    { itemId: "incense-burner", name: "香炉", codexId: "incense-burner", buildTag: "multi-ball", requestText: "佛前缺一只稳当的香炉。", deliveryText: "香炉落在佛前，青烟直直升起。" },
    { itemId: "buddhist-lamp-stand", name: "佛前灯台", codexId: "buddhist-lamp-stand", buildTag: "precision", requestText: "守寺人要一盏照得稳佛前长明灯的灯台。", deliveryText: "长明灯重新亮起，殿内不再昏暗。" },
    { itemId: "small-bronze-bell", name: "小铜钟", codexId: "small-bronze-bell", assetId: "v05.ware.xiaotongzhong", buildTag: "chain", patternId: "boss", requestText: "让那口哑了三十年的小铜钟重新响起来。", deliveryText: "铜钟复鸣，钟声穿过寺院与街巷。", boss: true },
  ],
  [
    { itemId: "hoe", name: "锄头", codexId: "hoe", buildTag: "multi-ball", requestText: "佟伯要一把翻土不费劲的锄头。", deliveryText: "新锄头下田，硬土被一锄锄翻开。" },
    { itemId: "sickle", name: "镰刀", codexId: "sickle", buildTag: "precision", requestText: "佟伯要一把顺手割禾的镰刀。", deliveryText: "镰刀划过禾穗，田边堆起整齐的稻束。" },
    { itemId: "rake", name: "耙齿", codexId: "rake", buildTag: "chain", requestText: "农庄要一套能梳平田地的耙齿。", deliveryText: "耙齿走过，田面变得平整松软。" },
    { itemId: "sluice-hook", name: "水闸钩", codexId: "sluice-hook", buildTag: "chain", patternId: "gate", requestText: "农庄要一枚能拉起旧水闸的钩子。", deliveryText: "水闸被拉起，淬水重新流进田里。" },
    { itemId: "plowshare", name: "犁铧", codexId: "plowshare", assetId: "v05.ware.lihua", buildTag: "multi-ball", patternId: "spiral", requestText: "霜前最后一件：换掉卷刃的旧犁铧。", deliveryText: "新犁铧扎进田里，农庄赶上了霜前最后一程。" },
  ],
  [
    { itemId: "thread-scissors", name: "线剪", codexId: "thread-scissors", buildTag: "precision", requestText: "绣坊要一把剪线不咬布的线剪。", deliveryText: "线剪落下，绣线断得干干净净。" },
    { itemId: "flower-scissors", name: "花剪", codexId: "flower-scissors", buildTag: "chain", requestText: "绣坊要一把能镂细花的花剪。", deliveryText: "花剪走过，红纸露出细密的花纹。" },
    { itemId: "hand-mirror", name: "手镜", customerId: "su-er", codexId: "hand-mirror", buildTag: "multi-ball", requestText: "苏二要一面照人清晰的铜镜。", deliveryText: "铜镜擦亮，绣娘们围着镜面梳头。" },
    { itemId: "hairpin-ring", name: "簪环", codexId: "hairpin-ring", buildTag: "precision", requestText: "绣坊要一对稳当不晃的簪环。", deliveryText: "簪环插上发间，嫁衣纹样刚好衬住。" },
    { itemId: "double-happiness-mirror", name: "合欢镜", codexId: "double-happiness-mirror", buildTag: "chain", requestText: "绣坊要一面映出双喜的合欢镜。", deliveryText: "合欢镜摆上案台，绣坊满室都是喜色。" },
  ],
  [
    { itemId: "tea-lift", name: "茶吊", customerId: "liu-xianzi", codexId: "tea-lift", buildTag: "precision", requestText: "柳先生要一只挂得稳的茶吊。", deliveryText: "茶吊悬在棚下，渡口又飘起茶香。" },
    { itemId: "kettle-hook", name: "壶钩", customerId: "liu-xianzi", codexId: "kettle-hook", buildTag: "chain", requestText: "茶棚要一枚勾住壶梁的钩子。", deliveryText: "壶钩挂稳，热水注进茶碗。" },
    { itemId: "cable-ring", name: "缆环", codexId: "cable-ring", buildTag: "multi-ball", requestText: "船家要一套耐拉耐磨的缆环。", deliveryText: "缆环扣紧，船身在水面稳稳停住。" },
    { itemId: "anchor-chain", name: "锚链", codexId: "anchor-chain", buildTag: "chain", patternId: "gate", requestText: "老关要一条能撑住大锚的锚链。", deliveryText: "锚链绷直，渡口的船不再随水漂走。" },
    { itemId: "anchor-hook", name: "锚钩", codexId: "anchor-hook", buildTag: "multi-ball", patternId: "spiral", requestText: "开春前最后一件：让船真正抓住河底的锚钩。", deliveryText: "锚钩落水，渡口的船重新驶向对岸。" },
  ],
];

export const SCENE_ORDERS: SceneOrderDefinition[] = [];
for (let sceneIndex = 0; sceneIndex < SCENES.length; sceneIndex++) {
  const scene = SCENES[sceneIndex];
  const seeds = SCENE_ORDER_SEEDS[sceneIndex];
  for (let orderIndex = 0; orderIndex < seeds.length; orderIndex++) {
    const seed = seeds[orderIndex];
    const globalIndex = sceneIndex * 5 + orderIndex + 1;
    const rarity = rollInitialSceneOrderRarity(sceneIndex, orderIndex, scene.id);
    // 25 distinct formations stay legible as density rises from 260 to 360 bricks.
    // The final five levels add pattern pressure, heavy-brick mix and a longer core target instead of filling every hole.
    const brickCount = Math.min(360, 260 + Math.floor(((globalIndex - 1) * 100) / 24));
    const formerCoreHp = Math.min(42, 20 + Math.floor((globalIndex - 1) * 0.9));
    // 2026-12-16 meeting: victory now needs both all bricks and the core; scale core target x1.5 and time x1.35.
    const baseCoreHp = Math.ceil(formerCoreHp / 2);
    const coreMaxHp = Math.round(baseCoreHp * 1.5);
    const baseSoft = Math.min(160, 120 + (globalIndex - 1) * 2);
    const baseHard = baseSoft + 60;
    const round5 = (value: number) => Math.round(value / 5) * 5;
    const timeLimitSoft = round5(baseSoft * 1.35);
    const timeLimitHard = round5(baseHard * 1.35);
    const finale = orderIndex === 4;
    const id = `scene-${scene.id}-${orderIndex + 1}-${seed.itemId}`;
    scene.orderIds.push(id);
    SCENE_ORDERS.push({
      version: 1,
      id,
      name: seed.name,
      customerId: seed.customerId ?? scene.hostCustomerId,
      basePrice: 6 + (globalIndex - 1) * 2 + (finale ? 10 : 0),
      patternId: seed.patternId ?? PATTERN_BY_TAG[seed.buildTag],
      modifiers: [rarity, seed.buildTag, ...(seed.boss ? ["boss", "two-phase"] : [])],
      goal: { type: seed.boss ? "boss" : "clear", timeLimitSoft, timeLimitHard },
      rewards: { codexId: seed.codexId },
      rarity,
      brickCount,
      bumperCount: Math.min(34, 18 + Math.floor((globalIndex - 1) * 0.7)),
      coreMaxHp,
      skinId: `skin-${seed.itemId}`,
      layoutIndex: globalIndex - 1,
      procedural: true,
      seed: `${SCENE_CONTENT_VERSION}:${scene.id}:${orderIndex + 1}:${seed.itemId}`,
      sceneId: scene.id,
      sceneOrderIndex: orderIndex,
      globalIndex,
      itemId: seed.itemId,
      assetId: seed.assetId ?? "v05.ware.scene-order-" + seed.itemId,
      buildTag: seed.buildTag,
      requestText: seed.requestText,
      deliveryText: seed.deliveryText,
      finale,
    });
  }
}

export function getSceneById(id: string): SceneDefinition | undefined {
  return SCENES.find((scene) => scene.id === id);
}

export function getSceneOrderById(id: string): SceneOrderDefinition | undefined {
  return SCENE_ORDERS.find((order) => order.id === id);
}

export function getSceneOrders(sceneId: string): SceneOrderDefinition[] {
  return SCENE_ORDERS.filter((order) => order.sceneId === sceneId);
}

/**
 * 2026-12-17：同一张场景订单可按任意品级出战。原订单的基础值视为最高难度（神话=1.0），
 * 低品级按 RARITY_CONFIG 的倍率减少无法打碎的铁块（回弹砖）/核心目标与奖励；球速与加速系数由模拟层按品级读取。
 * 2026-12-18 修正：可击碎砖块（普通/夹灰/火眼）数量各品级保持一致，只有无法打碎的铁块按品级递减。
 */
export function buildSceneOrderVariant(order: SceneOrderDefinition, rarity: OrderRarity): SceneOrderDefinition {
  const config = RARITY_CONFIG[rarity];
  const brickCount = order.brickCount ?? 260;
  const bumperCount = Math.max(4, Math.round((order.bumperCount ?? 8) * config.sceneBumperRatio));
  const coreMaxHp = Math.max(4, Math.round((order.coreMaxHp ?? 15) * config.sceneCoreRatio));
  return {
    ...order,
    rarity,
    modifiers: [rarity, ...order.modifiers.slice(1)],
    brickCount,
    bumperCount,
    coreMaxHp,
    basePrice: Math.max(1, Math.round(order.basePrice * config.scenePriceRatio)),
  };
}
