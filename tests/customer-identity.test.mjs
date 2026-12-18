import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SCENES, SCENE_ORDERS } from "../game/assets/scripts/data/scenes.ts";

const manifest = JSON.parse(readFileSync(new URL("../scripts/sn-sprite-batches.json", import.meta.url), "utf8"));
const characterItems = manifest.batches.characters.items;

function orderByItemId(itemId) {
  const order = SCENE_ORDERS.find((candidate) => candidate.itemId === itemId);
  assert.ok(order, itemId + " order must exist");
  return order;
}

test("scene order customer overrides and sickle copy are corrected", () => {
  const sickle = orderByItemId("sickle");
  assert.equal(sickle.customerId, "tie");
  assert.match(sickle.requestText, /佟伯/);
  assert.doesNotMatch(sickle.requestText, /佟家小子/);
  assert.equal(orderByItemId("light-rack").customerId, "alu");
  assert.equal(orderByItemId("carry-lantern-ring").customerId, "lao-kan");
  assert.equal(orderByItemId("kettle-hook").customerId, "liu-xianzi");
  assert.equal(orderByItemId("hand-mirror").customerId, "su-er");
  assert.equal(orderByItemId("tea-lift").customerId, "liu-xianzi");
  assert.match(orderByItemId("light-hook").requestText, /崔掌柜/);
  assert.match(orderByItemId("shade-holder").requestText, /崔掌柜/);
  assert.doesNotMatch(SCENE_ORDERS.map((order) => order.requestText).join("\n"), /崔婶|看水的|绣娘要|纸扎铺要|嫁女要/);
});

test("scene orders without overrides retain their scene host customer", () => {
  const overrides = new Map([
    ["light-rack", "alu"],
    ["carry-lantern-ring", "lao-kan"],
    ["kettle-hook", "liu-xianzi"],
    ["hand-mirror", "su-er"],
    ["tea-lift", "liu-xianzi"],
  ]);
  for (const scene of SCENES) {
    for (const order of SCENE_ORDERS.filter((candidate) => candidate.sceneId === scene.id)) {
      assert.equal(order.customerId, overrides.get(order.itemId) ?? scene.hostCustomerId, order.id);
    }
  }
  assert.equal(SCENES.find((scene) => scene.id === "embroidery-workshop").hostCustomerId, "zhishi", "绣坊主顾是织坊师傅，不是阿萝");
});

test("every named person in scene order copy matches that order's NPC asset", () => {
  const namedCustomer = new Map([
    ["崔掌柜", "cui"],
    ["阿萝", "alu"],
    ["更夫老阚", "lao-kan"],
    ["守寺人", "monastery"],
    ["佟伯", "tie"],
    ["苏二", "su-er"],
    ["老关", "tongbo"],
    ["柳先生", "liu-xianzi"],
  ]);
  const knownCustomers = new Set(["cui", "alu", "lao-kan", "monastery", "tie", "su-er", "tongbo", "liu-xianzi", "zhishi", "ding-jiu"]);
  for (const order of SCENE_ORDERS) {
    assert.ok(knownCustomers.has(order.customerId), order.id + " uses a known customer asset id");
    const copy = order.requestText + "\n" + order.deliveryText;
    for (const [name, expectedCustomer] of namedCustomer) {
      if (!copy.includes(name)) continue;
      assert.equal(order.customerId, expectedCustomer, order.id + " mentions " + name + " but uses " + order.customerId);
    }
  }
  const ids = SCENE_ORDERS.map((order) => order.customerId);
  assert.equal(ids.filter((id) => id === "alu").length, 1, "阿萝只在灯架订单出现");
  assert.equal(ids.filter((id) => id === "lao-kan").length, 1, "老阚只在提灯环订单出现");
  assert.ok(ids.filter((id) => id === "zhishi").length >= 2, "绣坊订单使用织坊师傅头像");
});

const expectedIdentities = [
  ["cui", /Cui Zhanggui \(崔掌柜\).*middle-aged Chinese woman.*holding a paper lantern/i],
  ["alu", /A Luo \(阿萝\).*young Chinese embroiderer/i],
  ["tie", /Tong Bo \(佟伯\).*elderly Chinese farmer/i],
  ["monastery", /temple keeper \(守寺人\).*Chinese Buddhist monk/i],
  ["tongbo", /Lao Guan \(老关\).*elderly Chinese boatman/i],
  ["zhishi", /weaving workshop master \(织坊师傅\).*middle-aged Chinese weaver/i],
  ["lao-kan", /Lao Kan \(老阚\).*Chinese night watchman/i],
  ["ding-jiu", /Ding Jiu \(丁九\).*Chinese peddler/i],
  ["su-er", /Su Er \(苏二\).*young Chinese woman.*bronze hand mirror/i],
  ["liu-xianzi", /Mr\. Liu \(柳先生\).*male Chinese storyteller/i],
];

test("all ten character identities are explicit in both expression prompts", () => {
  assert.equal(characterItems.length, 20);
  assert.equal(new Set(characterItems.map((item) => item.name)).size, 20);
  for (const [group, identity] of expectedIdentities) {
    const pair = characterItems.filter((item) => item.name.startsWith(group + "-"));
    assert.equal(pair.length, 2, group + " must have two expression states");
    for (const item of pair) assert.match(item.prompt, identity, item.name + " prompt identity");
  }
});

test("each character pair changes only the expression", () => {
  for (const [group] of expectedIdentities) {
    const pair = characterItems.filter((item) => item.name.startsWith(group + "-"));
    const expectant = pair.find((item) => item.name === group + "-期待");
    const satisfied = pair.find((item) => item.name === group + "-满意");
    assert.ok(expectant, group + " expectant state must exist");
    assert.ok(satisfied, group + " satisfied state must exist");
    const split = (prompt) => {
      const marker = " Expression: ";
      const index = prompt.indexOf(marker);
      assert.ok(index > 0, prompt + " must contain an expression suffix");
      return { base: prompt.slice(0, index), expression: prompt.slice(index + marker.length) };
    };
    const expected = split(expectant.prompt);
    const actual = split(satisfied.prompt);
    assert.equal(actual.base, expected.base, group + " non-expression prompt content must match");
    assert.match(expected.expression, /^expectant, /);
    assert.match(actual.expression, /^satisfied, /);
    assert.notEqual(actual.expression, expected.expression, group + " expressions must differ");
  }
});
