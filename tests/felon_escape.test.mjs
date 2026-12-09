// A wanted felon brought in alive pays best, but is not safe (sim/contracts.js escapeChance, escapePlan; game.js
// bountyChoice, felonBreaksFree): bound and marched back, they may slip the rope and come at you alone, caught off
// guard. Beaten again, they are bound tighter or finished; go down or run and they are gone, and the contract too.
// Reporting at the guild before their moment brings it on at the door.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const Q = await import('../js/sim/quests.js');
const KT = await import('../js/sim/contracts.js');
const CH = await import('../js/rpg/character.js');
const { RNG } = await import('../js/core/math.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.asked = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => g.asked.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  g.S.rank = 'gold';
  g.fights = [];
  g.startBattle = (o) => { g.fights.push(o); return true; };
  return g;
}
const levelTo = (g, n) => { while (CH.totalLevel(g.S.player) < n) { g.S.player.pendingLevels++; CH.addClassLevel(g.S.player, 'cleric'); } };
const TPL = (k) => Q.BOARD_TEMPLATES.find((t) => t.k === k);
const felon = (g, k = 'w_felon_gold', alive = 'any') => {
  for (let s = 1; s < 300; s++) { const q = Q.makeQuestFromTemplate(TPL(k), new RNG(s), g.S.t); if (q.bounty.alive === alive) { g.acceptQuest(q); q.progress = 1; return q; } }
  throw new Error('no felon');
};
const tick = () => new Promise((r) => setTimeout(r, 5));

test('how likely a bound felon gets loose: a third near your strength, less the more you outmatch them, more for quick hands', () => {
  const g = makeGame();
  const cult = felon(g, 'w_felon_gold'), band = felon(g, 'w_felon_copper');
  const L = KT.felonLevel(cult);
  assert.ok(L >= 13 && L <= 22, 'the gold felon\'s level, from its poster: ' + L);
  assert.equal(KT.escapeChance(cult, L), 0.33, 'a cultist your own level');
  assert.ok(KT.escapeChance(cult, L + 10) < 0.33 && KT.escapeChance(cult, L - 10) > 0.33);
  assert.equal(KT.escapeChance(cult, L + 60), 0.12, 'never under one in eight');
  assert.ok(KT.escapeChance(band, KT.felonLevel(band)) > 0.33, 'a cutpurse\'s quick hands');
  assert.equal(KT.escapeChance(band, 99), 0.2);
  // the plan: when they try it, if they will
  const seq = (...v) => () => v.shift();
  assert.equal(KT.escapePlan(cult, L, 1000, seq(0.5, 0)), null, 'not this time');
  assert.deepEqual(KT.escapePlan(cult, L, 1000, seq(0.1, 0)), { at: 1000 + 15 * 60 });
  assert.deepEqual(KT.escapePlan(cult, L, 1000, seq(0.1, 0.999)), { at: 1000 + Math.round(44.97 * 60) });
});

test('the choice says what alive risks; binding rolls whether they try it', async () => {
  const g = makeGame();
  levelTo(g, 15);
  const q = felon(g);
  g.bountyChoice(q);
  const ask = g.asked.at(-1), pct = Math.round(KT.escapeChance(q, CH.totalLevel(g.S.player)) * 100);
  assert.ok(ask.text.includes(`${pct}% they slip the rope`));
  assert.ok(ask.opts[0].label.includes(`${pct}% they break free`));
  let tried = 0;
  for (let i = 0; i < 400; i++) { const B = { ...q.bounty }; const p = KT.escapePlan({ ...q, bounty: B }, CH.totalLevel(g.S.player), 0); if (p) { tried++; assert.ok(p.at >= 900 && p.at <= 2700); } }
  assert.ok(Math.abs(tried / 400 - pct / 100) < 0.09, `about ${pct}%: ${tried} of 400`);
  ask.opts[0].fn();
  assert.equal(q.bounty.took, 'alive');
  // dead is sure: nothing to break free
  const d = felon(g);
  g.bountyChoice(d); g.asked.at(-1).opts[1].fn();
  assert.equal(d.bounty.took, 'dead');
  assert.ok(!d.bounty.escape);
});

test('they break free: you alone, off guard, against them still hurt; beaten again, bind them tighter or finish them', async () => {
  const g = makeGame();
  levelTo(g, 15);
  const q = felon(g);
  q.bounty.took = 'alive'; q.bounty.escape = { at: g.S.t + 600 };
  // not while you are busy (a menu, a scene)
  g.mode = 'menu';
  assert.equal(g.felonBreaksFree(q), false);
  g.mode = 'explore';
  assert.equal(g.felonBreaksFree(q), true);
  const f = g.fights.at(-1);
  assert.equal(f.solo, true, 'you alone');
  assert.equal(f.surprise, 'enemy', 'and they move first');
  assert.equal(f.enemies.length, 1);
  const u = f.enemies[0];
  assert.equal(u.name, q.bounty.name);
  assert.equal(u.lvl ?? KT.felonLevel(q), KT.felonLevel(q));
  assert.ok(u.hp < u.maxHp && u.hp >= u.maxHp * 0.55, 'still bleeding from the first fight');
  assert.ok(u.noLoot);
  assert.equal(q.bounty.escape, null, 'they try it once');
  f.onEnd({ state: 'victory' });
  await tick();
  const ask = g.asked.at(-1);
  assert.equal(ask.opts.length, 2, 'bind them tighter, or finish them: no bribe this time');
  ask.opts[0].fn();
  assert.equal(q.bounty.took, 'alive');
  assert.equal(g.felonBreaksFree(q), false, 'and they do not get loose twice');
  const c = g.S.coin, due = KT.bountyPay(q).coin;
  assert.equal(due, Math.round(q.reward.coin * 1.5), 'alive pays half as much again');
  g.completeQuest(q);
  assert.equal(g.S.coin - c, due);
});

test('beaten or run off by them, the felon is gone and the contract with them', () => {
  for (const state of ['defeat', 'fled']) {
    const g = makeGame();
    levelTo(g, 15);
    const q = felon(g);
    q.bounty.took = 'alive'; q.bounty.escape = { at: 0 };
    const rep = g.S.factions?.guild ?? 0;
    assert.ok(g.felonBreaksFree(q));
    g.fights.at(-1).onEnd({ state });
    assert.equal(q.state, 'failed');
    assert.ok(!g.S.quests.includes(q));
    assert.ok((g.S.factions?.guild ?? 0) <= rep);
  }
});

test('at the guild before their moment: they try it at the door, and nothing is paid until it is settled', () => {
  const g = makeGame();
  levelTo(g, 15);
  const q = felon(g);
  q.bounty.took = 'alive'; q.bounty.escape = { at: g.S.t + 3000 };
  const rec = Object.values(g.S.npcs).find((n) => n.role === 'receptionist') || g.S.npcs.ainzach;
  assert.ok(rec, 'the guild\'s receptionist');
  const d = g.dialogueFor('npc', { npc: rec, ent: null });
  const rep = d.opts.find((o) => o.label === `Report: ${q.title}`);
  assert.ok(rep, 'the report is offered');
  const c = g.S.coin;
  const r = rep.fn();
  assert.match(r.text, /rope is hanging loose/);
  assert.equal(g.S.coin, c, 'not paid');
  assert.ok(g.S.quests.includes(q));
  assert.ok(q.bounty.escape.at <= g.S.t, 'their moment is now');
  assert.ok(g.felonBreaksFree(q));
});
