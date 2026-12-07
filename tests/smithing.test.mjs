// Melting gear down into ingots and reworking it a metal up (rpg/smithing.js, and the game and dialogue hooks).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const SM = await import('../js/rpg/smithing.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS, MATERIALS, WEAPONS } = await import('../js/data/items.js');
const { DAY, HOUR, dayOf } = await import('../js/sim/time.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.opened = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openDialogue: (node) => g.opened.push(node), openSmithy: (o) => g.opened.push({ smithy: o }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
// Ten in the morning of the current day: the smith is at his forge.
const atHour = (g, h) => { g.S.t = dayOf(g.S.t) * DAY + h * HOUR; };

test('every plain metal weapon and armour melts; leather, wood, cloth and named pieces do not', () => {
  for (const [id, it] of Object.entries(ITEMS)) {
    if (it.type !== 'weapon' && it.type !== 'armor') continue;
    const y = SM.meltYield(id);
    const plainMetal = it.mat && id.endsWith('_' + it.mat);
    assert.equal(!!y, !!plainMetal, id);
    if (!y) continue;
    assert.ok(ITEMS[y.ingot]?.type === 'material', `${id} melts into a real ingot`);
    assert.equal(y.ingot, SM.INGOT[it.mat]);
    if (it.mat !== 'crude') assert.ok(y.n >= 1, `${id} gives at least one ingot`);
  }
  for (const id of ['leather_armor', 'robe', 'club', 'shortbow', 'staff', 'wraps', 'katana_brain', 'stiletto_clem', 'staff_oak', 'holy_mace']) assert.equal(SM.meltYield(id), null, id);
  assert.equal(SM.meltYield('dagger_crude').n, 0, 'a crude dagger is too little good iron to bother with');
  assert.deepEqual(SM.meltYield('longsword_iron'), { ingot: 'iron_ingot', n: 2, metal: 'iron' });
  assert.equal(SM.meltYield('fullplate_steel').n, 5);
  assert.equal(SM.meltYield('iron_shield').ingot, 'iron_ingot');
  // a smith gets back more than an unskilled hand, and a practised smith (smithing 30) a little more than the smith
  assert.ok(SM.meltYield('greatsword_iron', SM.selfYield(0)).n < SM.meltYield('greatsword_iron').n);
  assert.ok(SM.meltYield('greatsword_iron', SM.selfYield(30)).n >= SM.meltYield('greatsword_iron').n);
});

test('every metal weapon and armour can be reworked up the chain to adamantite (knuckles to mithril)', () => {
  for (const k of Object.keys(WEAPONS)) {
    if (WEAPONS[k].noMetal) continue;
    let id = ITEMS[`${k}_crude`] ? `${k}_crude` : `${k}_iron`, steps = 0;
    while (SM.reworkPlan(id)) { const p = SM.reworkPlan(id); assert.equal(ITEMS[p.to].kind, k); assert.ok(ITEMS[p.to].dmg[1] >= ITEMS[id].dmg[1]); id = p.to; steps++; }
    assert.equal(id, k === 'knuckles' ? 'knuckles_mithril' : `${k}_adamantite`, k);
    // one step per metal it comes in after the first (crude to adamantite is 5; katanas and guns start at iron, knuckles stop at mithril)
    assert.equal(steps, ['crude', 'iron', 'steel', 'mithril', 'orichalcum', 'adamantite'].filter((m) => ITEMS[`${k}_${m}`]).length - 1, k);
    assert.equal(steps, k === 'knuckles' ? 2 : ITEMS[`${k}_crude`] ? 5 : 4, k);
  }
  assert.equal(SM.reworkPlan('chainmail_iron').to, 'chainmail_steel');
  assert.ok(ITEMS.chainmail_steel.def > ITEMS.chainmail_iron.def);
  assert.equal(SM.reworkPlan('chainmail_adamantite'), null);
  assert.equal(SM.reworkPlan('iron_shield'), null, 'one-off pieces melt but are not reworked');
  assert.equal(SM.reworkPlan('leather_armor'), null);
  const p = SM.reworkPlan('longsword_iron');
  assert.deepEqual([p.to, p.ingot, p.need], ['longsword_steel', 'steel_ingot', 2]);
});

test('no money loop: melting or reworking at a smith never pays more than it costs', () => {
  for (const id of Object.keys(ITEMS)) {
    const y = SM.meltYield(id);
    if (y) assert.ok(ITEMS[y.ingot].value * y.n * 0.4 - SM.meltFee(id) < ITEMS[id].value, `melt ${id}`);
    const p = SM.reworkPlan(id);
    if (!p) continue;
    const cost = SM.reworkCost(p, 0, ITEMS[p.ingot].value).total;
    assert.ok((ITEMS[p.to].value - ITEMS[id].value) * 0.4 < cost, `rework ${id}`);
  }
});

test('which smiths can work which metals', () => {
  assert.ok(SM.smithCanWork('smith_er', 'steel'));
  assert.ok(!SM.smithCanWork('smith_er', 'mithril'), 'Gerd Brenner\'s forge runs iron and steel');
  assert.ok(SM.smithCanWork('cap_smith', 'mithril') && !SM.smithCanWork('cap_smith', 'orichalcum'));
  assert.ok(SM.smithCanWork('arw_armourer', 'orichalcum') && !SM.smithCanWork('arw_armourer', 'adamantite'));
  assert.ok(SM.selfCanWork(0, 'iron') && !SM.selfCanWork(9, 'steel') && SM.selfCanWork(30, 'mithril') && !SM.selfCanWork(59, 'adamantite'));
});

test('Gerd Brenner melts spare weapons into ingots for a fee, while you wait', () => {
  const g = makeGame(), S = g.S, gerd = S.npcs.smith_er;
  atHour(g, 10);
  S.inv = [{ id: 'longsword_iron', n: 1 }, { id: 'longsword_iron', n: 1 }, { id: 'greataxe_crude', n: 1 }, { id: 'dagger_crude', n: 1 }];
  S.coin = 1000;
  const t0 = S.t, fee = Math.round(SM.meltFee('longsword_iron') * g.priceMods(gerd));
  const r = g.melt('longsword_iron', 2, gerd);
  assert.deepEqual([r.ingot, r.n, r.fee], ['iron_ingot', 4, fee * 2]);
  assert.equal(CH.invCount(S.inv, 'longsword_iron'), 0);
  assert.equal(CH.invCount(S.inv, 'iron_ingot'), 4);
  assert.equal(S.coin, 1000 - fee * 2);
  assert.equal(S.t - t0, 2 * SM.MELT_MINS.smith * 60);
  assert.equal(g.melt('greataxe_crude', 1, gerd).n, 2, 'crude is half slag');
  assert.match(g.melt('dagger_crude', 1, gerd), /Too little/);
  assert.equal(CH.invCount(S.inv, 'dagger_crude'), 1, 'a refused melt keeps the item');
  S.inv.push({ id: 'longsword_mithril', n: 1 });
  assert.match(g.melt('longsword_mithril', 1, gerd), /can't work mithril/);
  S.coin = 0;
  S.inv.push({ id: 'mace_iron', n: 1 });
  assert.equal(g.melt('mace_iron', 1, gerd), 'Not enough money.');
  assert.ok(S.journal.some((j) => /Gerd Brenner melted down 2× Iron Longsword/.test(j.text)));
});

test('at your own forge: no fee, less metal back, trains smithing, and steel needs skill', () => {
  const g = makeGame(), S = g.S;
  S.player.skills.smithing = 0;
  S.inv = [{ id: 'greatsword_iron', n: 1 }, { id: 'longsword_steel', n: 1 }];
  S.coin = 0;
  const r = g.melt('greatsword_iron', 1, null);
  assert.equal(r.n, SM.meltYield('greatsword_iron', SM.selfYield(0)).n);
  assert.equal(r.fee, 0);
  assert.ok(S.player.skills.smithing > 0);
  assert.match(g.melt('longsword_steel', 1, null), /smithing 10/);
});

test('a smith reworks an iron longsword into steel, using your ingots first and selling you the rest', () => {
  const g = makeGame(), S = g.S, gerd = S.npcs.smith_er;
  atHour(g, 10);
  S.inv = [{ id: 'longsword_iron', n: 1 }, { id: 'steel_ingot', n: 1 }];
  S.coin = 5000;
  const ref = g.reworkables().find((r) => r.id === 'longsword_iron' && !r.who);
  const q = g.reworkQuote(ref.plan, gerd);
  assert.deepEqual([q.useOwn, q.buy], [1, 1]);
  assert.equal(q.ingotCost, g.buyPrice('steel_ingot', gerd));
  const res = g.rework(ref, gerd);
  assert.equal(res.to, 'longsword_steel');
  assert.equal(CH.invCount(S.inv, 'longsword_iron'), 0);
  assert.equal(CH.invCount(S.inv, 'longsword_steel'), 1);
  assert.equal(CH.invCount(S.inv, 'steel_ingot'), 0);
  assert.equal(S.coin, 5000 - q.total);
  // steel to mithril is beyond his forge
  const up = g.reworkables().find((r) => r.id === 'longsword_steel');
  assert.match(g.rework(up, gerd), /can't work mithril/);
});

test('reworking gear you wear swaps it in place, or into your pack if it is above your level', () => {
  const g = makeGame(), S = g.S, gerd = S.npcs.smith_er;
  atHour(g, 10);
  S.coin = 5000;
  S.player.equip.main = 'mace_crude';
  let ref = g.reworkables().find((r) => r.who === 'player' && r.slot === 'main');
  assert.equal(ref.id, 'mace_crude');
  assert.equal(g.rework(ref, gerd).to, 'mace_iron');
  assert.equal(S.player.equip.main, 'mace_iron', 'still in hand, now iron');
  // steel asks level 5; a level 1 fighter can't wield it, so it goes in the pack
  assert.ok(CH.totalLevel(S.player) < 5);
  ref = g.reworkables().find((r) => r.who === 'player' && r.slot === 'main');
  const res = g.rework(ref, gerd);
  assert.equal(res.to, 'mace_steel');
  assert.match(res.note, /level 5/);
  assert.equal(S.player.equip.main, null);
  assert.equal(CH.invCount(S.inv, 'mace_steel'), 1);
});

test('at your own anvil you need every ingot and the skill', () => {
  const g = makeGame(), S = g.S;
  S.player.skills.smithing = 12;
  S.inv = [{ id: 'spear_iron', n: 1 }, { id: 'steel_ingot', n: 1 }];
  const ref = g.reworkables().find((r) => r.id === 'spear_iron');
  assert.match(g.rework(ref, null), /need 2 Steel Ingots/);
  CH.invAdd(S.inv, 'steel_ingot', 1);
  const coin = S.coin;
  assert.equal(g.rework(ref, null).to, 'spear_steel');
  assert.equal(S.coin, coin, 'no fee at your own anvil');
  assert.equal(CH.invCount(S.inv, 'steel_ingot'), 0);
  assert.ok(S.player.skills.smithing > 12);
});

test('Gerd offers the work in conversation, but only while his forge is lit', () => {
  const g = makeGame(), S = g.S, gerd = S.npcs.smith_er;
  atHour(g, 10);
  assert.ok(g.smithAtForge(gerd));
  let node = g.dialogueFor('npc', { npc: gerd });
  const opt = () => node.opts.find((o) => /melt down, rework or temper/.test(o.label));
  assert.ok(opt(), 'the smith offers it');
  assert.equal(opt().fn(), null);
  assert.equal(g.opened.at(-1).smithy.n, gerd, 'opens the smithy window');
  atHour(g, 2);
  assert.ok(!g.smithAtForge(gerd));
  node = g.dialogueFor('npc', { npc: gerd });
  const r = opt().fn();
  assert.match(r.text, /forge is banked/);
  assert.match(r.text, /works the forge \d{1,2}:\d\d [ap]m–\d{1,2}:\d\d [ap]m/);
  // nobody else offers it
  const falk = g.dialogueFor('npc', { npc: S.npcs.armory_er });
  assert.ok(!falk.opts.some((o) => /melt down/.test(o.label)));
});
