// Auto-equip, auto-sell and auto-buy (rpg/autogear.js, game/game.js auto*): each character is rated on their own
// sheet by a profile; auto-equip puts on what raises it, never using one piece twice, leaves locked slots and skipped
// characters alone, and settles (a second run changes nothing); auto-sell keeps what the rules say to keep and never
// sells a locked piece; auto-buy stays inside the budget, buys only what beats the pack, and tops up the stores.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const AG = await import('../js/rpg/autogear.js');
const { ITEMS } = await import('../js/data/items.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: () => {} }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  const c = g.S.player;
  while (CH.totalLevel(c) < 6) { c.pendingLevels++; CH.addClassLevel(c, 'fighter'); }
  return g;
}
// a companion in the party, of the class and attributes given
function addMate(g, id, cls, attrs, equip = {}) {
  const c = CH.newCharacter({ id, name: id[0].toUpperCase() + id.slice(1), race: 'human', sex: 'm', cls });
  while (CH.totalLevel(c) < 6) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, cls); }
  c.attrs = { ...c.attrs, ...attrs };
  for (const [s, it] of Object.entries(equip)) c.equip[s] = it;
  CH.restore(c);
  g.S.companions[id] = c;
  g.S.party.push(id);
  return c;
}
const countAll = (g, id) => CH.invCount(g.S.inv, id) + g.partyChars().reduce((s, c) => s + Object.values(c.equip).filter((x) => x === id).length, 0);
const GEAR = ['longsword_steel', 'greatsword_iron', 'chainmail_iron', 'iron_shield', 'longsword_steel~flaming2.keen4', 'banded_iron', 'ring_protection', 'studded_armor', 'gambeson'];

test('profiles: from classes, presets and your own weights', () => {
  const g = makeGame(), A = g.autoCfg();
  const mage = addMate(g, 'mage', 'mage', { int: 17 });
  const ranger = addMate(g, 'ranger', 'ranger', { dex: 17 }, { main: 'shortbow' });
  assert.equal(AG.autoProfile(mage), 'arcanist');
  assert.equal(AG.autoProfile(ranger), 'archer');
  for (const [k, P] of Object.entries(AG.PROFILES)) for (const sk of Object.keys(P.w)) assert.ok(AG.STATS[sk], `${k}: ${sk} is a measure`);
  AG.charCfg(A, mage).profile = 'tank';
  assert.equal(AG.weightsFor(A, mage).id, 'tank');
  AG.charCfg(A, mage).profile = 'custom';
  AG.charCfg(A, mage).w = { def: 5 };
  assert.equal(AG.weightsFor(A, mage).w.def, 5);
  assert.equal(AG.weightsFor(A, mage).w.atk, 0, 'unset weights are 0');
  const v = AG.statVector(g.S.player, CH.derived(g.S.player));
  for (const k of Object.keys(AG.STATS)) assert.ok(Number.isFinite(v[k]), `${k} is a number`);
});

test('auto-equip: upgrades from the pack, one piece in one place, and a second run changes nothing', () => {
  const g = makeGame(), S = g.S, c = S.player;
  addMate(g, 'ranger', 'ranger', { str: 10, dex: 17 }, { main: 'shortbow', body: 'leather_armor' });
  for (const id of GEAR) { assert.ok(ITEMS[id], id); CH.invAdd(S.inv, id, 1); }
  const before = Object.fromEntries(GEAR.map((id) => [id, countAll(g, id)]));
  const plan = g.autoEquipPlan();
  const me = plan.rows.find((r) => r.c === c);
  assert.ok(me.after > me.before && me.changes.length, 'the fighter finds better');
  assert.equal(me.to.main, 'longsword_steel~flaming2.keen4', 'the combined sword is the best blade');
  const used = {};
  for (const r of plan.rows) for (const s of CH.SLOTS) if (r.to[s]) used[r.to[s]] = (used[r.to[s]] || 0) + 1;
  for (const [id, n] of Object.entries(used)) assert.ok(n <= countAll(g, id), `${id} used ${n} times, owned ${countAll(g, id)}`);
  const res = g.autoEquipApply(plan);
  assert.deepEqual(res.errs, []);
  for (const id of GEAR) assert.equal(countAll(g, id), before[id], `${id}: nothing lost or made`);
  assert.equal(S.companions.ranger.equip.main, 'shortbow', 'a dexterous ranger keeps the bow');
  const again = g.autoEquipPlan();
  assert.deepEqual(again.rows.map((r) => r.changes.length), again.rows.map(() => 0), 'settled');
});

test('auto-equip: locked slots, skipped characters, untrained gear, and sharing in order', () => {
  const g = makeGame(), S = g.S, c = S.player, A = g.autoCfg();
  const mate = addMate(g, 'brute', 'fighter', { str: 16 }, { main: 'longsword_crude' });
  CH.invAdd(S.inv, 'longsword_steel', 1); CH.invAdd(S.inv, 'banded_iron', 1);
  AG.charCfg(A, c).locked.main = true;
  let p = g.autoEquipPlan();
  assert.ok(!p.rows.find((r) => r.c === c).changes.some((x) => x.slot === 'main'), 'a locked slot is left alone');
  assert.equal(p.rows.find((r) => r.c === mate).to.main, 'longsword_steel', 'so the sword goes to the next in line');
  AG.charCfg(A, mate).skip = true;
  p = g.autoEquipPlan();
  assert.ok(!p.rows.some((r) => r.c === mate), 'a skipped character is not in the plan');
  AG.charCfg(A, mate).skip = false;
  AG.charCfg(A, c).locked = {};
  // a mage is not trained in banded mail: it is never offered unless allowed
  const mage = addMate(g, 'mage', 'mage', { int: 17 });
  p = AG.planEquip([mage], S.inv, A);
  assert.ok(!p.rows[0].changes.some((x) => x.to === 'banded_iron'), 'no untrained armour');
  // sharing: the sword the player holds goes to whoever is first, if it suits them better
  g.autoEquipApply(g.autoEquipPlan());
  A.equip.share = true;
  A.order = ['brute', 'player'];
  p = g.autoEquipPlan();
  assert.equal(p.rows[0].c, mate, 'the order is kept');
  assert.equal(p.rows[0].to.main, 'longsword_steel', 'the first in line takes the best sword');
  g.autoEquipApply(p);
  assert.equal(mate.equip.main, 'longsword_steel');
  assert.notEqual(c.equip.main, 'longsword_steel');
  assert.equal(countAll(g, 'longsword_steel'), 1);
});

test('sharing never takes a piece off the first in line and leaves the slot bare', () => {
  const g = makeGame(), S = g.S, A = g.autoCfg(), a = addMate(g, 'first', 'fighter', { str: 16 }, { main: 'longsword_steel', body: 'banded_iron', cloak: 'feather_cloak', acc1: 'ring_protection' });
  const b = addMate(g, 'second', 'mage', { int: 17 }, { cloak: 'feather_cloak' });
  A.equip.minGain = 50; // (nothing is worth so much: all stay as they are)
  for (const r of AG.planEquip([a, b], S.inv, A, true).rows) { assert.deepEqual(r.changes, [], r.c.id); assert.equal(r.after, r.before); }
});

test('auto-sell: the rules decide, a locked piece is never sold, and the coin is right', () => {
  const g = makeGame(), S = g.S, A = g.autoCfg();
  const market = { name: 'Test', stock: [], sellPrice: (id) => (ITEMS[id].type === 'quest' ? 0 : Math.floor(ITEMS[id].value * 0.4)), sell: (id, n) => { if (!CH.invRemove(S.inv, id, n)) return 'no'; S.coin += Math.floor(ITEMS[id].value * 0.4) * n; return null; } };
  for (const id of ['greatsword_iron', 'chainmail_iron', 'ring_protection', 'longsword_steel~keen2', 'studded_armor']) CH.invAdd(S.inv, id, 1);
  CH.invAdd(S.inv, 'potion_minor', 10 - CH.invCount(S.inv, 'potion_minor'));
  CH.invAdd(S.inv, 'leather_armor', 2);
  g.toggleLock('studded_armor');
  A.sell.cats.consumable = true;
  A.sell.keepConsumables = 4;
  const plan = g.autoSellPlan(market);
  const ids = plan.rows.map((r) => r.id), kept = Object.fromEntries(plan.kept.map((r) => [r.id, r.why]));
  assert.ok(!ids.includes('studded_armor') && kept.studded_armor === 'locked', 'locked kept');
  assert.ok(!ids.includes('longsword_steel~keen2') && kept['longsword_steel~keen2'], 'combined kept');
  assert.ok(!ids.includes('ring_protection'), 'an upgrade (or too rare) is kept: ' + kept.ring_protection);
  assert.equal(plan.rows.find((r) => r.id === 'potion_minor')?.n, 6, 'of 10 potions, keeps 4');
  A.sell.keepSpares = 1;
  const p2 = g.autoSellPlan(market);
  const sold = (pl, id) => pl.rows.find((r) => r.id === id)?.n || 0;
  assert.ok(sold(p2, 'leather_armor') + sold(p2, 'chainmail_iron') + sold(p2, 'studded_armor') < sold(plan, 'leather_armor') + sold(plan, 'chainmail_iron') + sold(plan, 'studded_armor'), 'a spare body armour is kept back');
  A.sell.keepSpares = 0;
  const coin = S.coin, want = plan.rows.reduce((s, r) => s + r.price * r.n, 0);
  const res = g.autoSellApply(market, plan.rows);
  assert.equal(S.coin - coin, want);
  assert.equal(res.got, want);
  assert.equal(CH.invCount(S.inv, 'studded_armor'), 1);
  assert.equal(CH.invCount(S.inv, 'potion_minor'), 4);
  // the shop that won't buy it
  const none = { ...market, sellPrice: () => 0 };
  CH.invAdd(S.inv, 'greatsword_iron', 1);
  assert.ok(!g.autoSellPlan(none).rows.length, 'nothing a shop won\'t buy');
});

test('auto-buy: inside the budget, better than the pack, at most so many each, stores topped up', () => {
  const g = makeGame(), S = g.S, A = g.autoCfg();
  addMate(g, 'brute', 'fighter', { str: 16 }, { main: 'longsword_crude' });
  const stock = ['longsword_steel', 'chainmail_iron', 'iron_shield', 'banded_iron', 'potion_minor', 'potion_healing', 'ring_protection'].map((id) => ({ id, price: ITEMS[id].value }));
  const market = { name: 'Test', stock, sellPrice: () => 0, buy: (id, n) => { const x = stock.find((y) => y.id === id); if (S.coin < x.price * n) return 'Not enough money.'; S.coin -= x.price * n; CH.invAdd(S.inv, id, n); return null; } };
  S.coin = 6000;
  A.buy.reserve = 1000;
  A.buy.budgetPct = 60;
  A.buy.maxPerChar = 2;
  const plan = g.autoBuyPlan(market);
  assert.equal(plan.budget, 3600);
  assert.ok(plan.spent <= plan.budget, 'within budget');
  const per = {};
  for (const r of plan.rows) if (r.kind === 'equip') { per[r.who.name] = (per[r.who.name] || 0) + 1; assert.ok(r.gain >= A.buy.minGain); }
  for (const n of Object.values(per)) assert.ok(n <= 2, 'at most two a character');
  assert.ok(plan.rows.some((r) => r.kind === 'equip'), 'some upgrade is found');
  // an upgrade already in the pack is not bought again
  CH.invAdd(S.inv, 'longsword_steel', 2);
  const p2 = g.autoBuyPlan(market);
  assert.ok(!p2.rows.some((r) => r.id === 'longsword_steel'), 'the pack already holds it');
  const coin = S.coin;
  const res = g.autoBuyApply(market, p2.rows);
  assert.equal(coin - S.coin, res.spent);
  assert.ok(S.coin >= 1000, 'the reserve is kept');
  const pots = CH.invCount(S.inv, 'potion_minor');
  assert.ok(pots <= A.buy.stock.potion_minor, 'stores topped up, not past the count');
  // no money to spare: nothing
  S.coin = 900;
  assert.equal(g.autoBuyPlan(market).rows.length, 0);
});

test('the settings are plain data in the save and fill in with defaults', () => {
  const g = makeGame(), A = g.autoCfg();
  A.sell.cats.trade = true;
  AG.charCfg(A, g.S.player).profile = 'striker';
  AG.charCfg(A, g.S.player).locked.head = true;
  assert.ok(!AG.charCfg(A, { id: 'other', equip: {} }).locked.head, 'a lock is one character\'s own');
  const S2 = JSON.parse(JSON.stringify(g.S));
  const B = AG.autoCfg(S2);
  assert.equal(B.sell.cats.trade, true);
  assert.equal(B.sell.cats.weapon, true);
  assert.equal(B.chars.player.profile, 'striker');
  assert.equal(B.buy.reserve, AG.BUY_DEFAULTS.reserve);
});
