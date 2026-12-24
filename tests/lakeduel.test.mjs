// Zaryusu Shasha's single combat with Zenberu Gugu at the Dragon Tusk (sim/director.js zaryusu_duel; sim/live_events.js;
// game/scenes.js s_zaryusu_duel; game/lakeduel.js): left alone it goes as the story has it and the Dragon Tusk join
// the alliance; watched, it is a real fight that either can win, and lost, the Dragon Tusk fight the first army alone.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { Live } = await import('../js/game/live.js');
const { PLACES } = await import('../js/world/geo.js');
const { TIMELINE, EVENT_BY_ID, outcome, dueSoon, divergences } = await import('../js/sim/director.js');
const { LIVE, INVOLVES } = await import('../js/sim/live_events.js');
const { Battle } = await import('../js/rpg/combat.js');
const LD = await import('../js/game/lakeduel.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
const C = PLACES.dragontusk;
const world = new World({});

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 40, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, choice: (text, opts) => { g.asked = { text, opts }; } }, { get: (o, k) => o[k] || (() => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.list = []; }, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, respawnNPC() {}, lerpYaw: (a, b) => b,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model: model || { visible: true }, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.startBattle = (o) => { g.fought = o; g.mode = 'battle'; };
  g.spectateBout = (id, A, B, o) => { g.watched = o; g.mode = 'battle'; };
  // every other event goes as the story has it, unseen, so none opens a scene
  for (const ev of TIMELINE) if (ev.id !== 'zaryusu_duel') (g.S.eventSkip ||= {})[ev.id] = 0;
  g.mode = 'explore';
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
// at the Dragon Tusk as the challenge is made: the beats up to the turning point played, the scene open
function ring(g) {
  const ev = EVENT_BY_ID.zaryusu_duel;
  until(g, ev.t - 60);
  g.placePlayer({ x: C.x + 1, z: C.z - 6 }, 0);
  const def = LIVE.zaryusu_duel(g, null), L = new Live(g);
  g.live = L;
  L.run = { ev, why: null, def, t0: ev.t, i: 0, actors: {}, packs: [], watch: null };
  const i = def.beats.findIndex((b) => b.scene);
  for (const b of def.beats.slice(0, i)) L.beat(b, true);
  g.S.arcsDone.zaryusu_duel = g.S.t;
  (g.S.eventPending ||= {}).zaryusu_duel = g.S.t;
  assert.ok(g.scenes.start(ev.scene, ev));
  return { ev, def, L, i };
}
// the beats after the turning point, up to the last (when everyone leaves)
const after = (g, r, upTo = 99) => { for (const b of r.def.beats.slice(r.i + 1, -1)) if (b.m <= upTo) r.L.beat(b, false); };

test('left alone: Zaryusu beats Zenberu, and the Dragon Tusk join the alliance for the first army', () => {
  const g = makeGame(), S = g.S;
  until(g, at(31, 16));
  assert.equal(outcome(S, 'zaryusu_duel'), 'story');
  assert.ok(S.flags['dragontusk.allied'] && !S.flags['dragontusk.apart']);
  assert.ok(S.chronicle.some((c) => /Zaryusu, the weaker of the two, wins with Frost Pain/.test(c.text)));
  assert.ok(S.npcs.zenberu.hurtUntil > S.t, 'Zenberu is sore: no challenge of yours for a day');
  assert.equal(g.zenberuDuel().sore, true);
  until(g, at(33, 8));
  assert.equal(outcome(S, 'lizard_first'), 'story');
  assert.ok(!divergences(S).some((d) => d.id === 'zaryusu_duel'));
});

test('put to whoever it concerns, and to whoever stands at the Dragon Tusk', () => {
  const g = makeGame(), S = g.S, ev = EVENT_BY_ID.zaryusu_duel;
  assert.ok(ev.t < EVENT_BY_ID.lizard_first.t, 'before the first army');
  assert.equal(INVOLVES.zaryusu_duel(g), null);
  S.npcs.zaryusu.met = true;
  assert.match(INVOLVES.zaryusu_duel(g), /Zaryusu/);
  assert.match(ev.tease(g, null), /Dragon Tusk/);
  S.npcs.zaryusu.met = false;
  delete S.eventSkip.zaryusu_duel;
  g.placePlayer({ x: C.x + 4, z: C.z - 20 }, 0);
  until(g, ev.t - 30 * 60);
  assert.notEqual(dueSoon(g, S.t)?.ev.id, 'zaryusu_duel', 'not before it begins');
  until(g, ev.t - 16 * 60);
  assert.equal(dueSoon(g, S.t)?.ev.id, 'zaryusu_duel');
  // one turning point, and the people the story has there
  const def = LIVE.zaryusu_duel(g, null);
  assert.equal(def.beats.filter((b) => b.scene).length, 1);
  const L = new Live(g); g.live = L;
  L.run = { ev, why: null, def, t0: ev.t, i: 0, actors: {}, packs: [], watch: null };
  for (const b of def.beats) { if (b.scene) break; L.beat(b, true); }
  const A = L.run.actors;
  assert.ok(A.zaryusu && A.zenberu && A.crusch, 'Zaryusu, Zenberu, and Crusch with him');
  assert.equal(A.zenberu.preset, '@zenberu');
  assert.ok(g.offStage('zenberu'), 'the chief is not also drawn at his hut');
});

test('watched: a real fight between the two, and Zaryusu can lose it; then the Dragon Tusk fight alone', () => {
  const g = makeGame(), S = g.S, r = ring(g);
  assert.match(g.shown.text, /Frost Pain/);
  pick(g, /Watch the fight/);
  const o = g.watched;
  assert.deepEqual([o.units.a[0].mid, o.units.b[0].mid], ['zaryusu', 'zenberu']);
  assert.ok(o.units.a[0].ent && o.units.b[0].ent, 'they fight where they stand');
  assert.deepEqual(o.units.a[0].s.extra, ['cold', 6], 'Frost Pain\'s cold on every blow');
  assert.ok(o.units.a[0].abilities.includes('icy_burst'));
  g.watched = null; g.mode = 'explore';
  o.onDone({ winner: 'b' });
  assert.match(g.shown.text, /Not good enough/);
  pick(g, /Continue/);
  assert.equal(outcome(S, 'zaryusu_duel'), 'lost');
  assert.ok(S.flags['dragontusk.apart'] && !S.flags['dragontusk.allied']);
  assert.ok(divergences(S).some((d) => d.id === 'zaryusu_duel' && /lost his single combat/.test(d.note)));
  after(g, r);
  assert.ok(r.L.run.actors.zaryusu.goal, 'Zaryusu walks back out along the causeway');
  until(g, at(33, 8));
  assert.equal(outcome(S, 'lizard_first'), 'no_dragontusk');
  assert.ok(S.chronicle.some((c) => /Dragon Tusk, who would not join, hold their own marsh alone/.test(c.text)));
});

test('watched and won, or kept back: as the story has it', () => {
  const g = makeGame(), r = ring(g);
  pick(g, /Watch the fight/);
  const o = g.watched; g.watched = null; g.mode = 'explore';
  o.onDone({ winner: 'a' });
  assert.match(g.shown.text, /I yield/);
  pick(g, /Continue/);
  assert.equal(outcome(g.S, 'zaryusu_duel'), 'story');
  after(g, r, 6);
  assert.equal(r.L.run.actors.zenberu.pose, 'sit', 'Zenberu down on one knee');
  after(g, r);
  assert.equal(r.L.run.actors.zenberu.pose, 'idle', 'and up again');
  assert.ok(!r.L.run.actors.zaryusu.goal, 'Zaryusu stays');
  const k = makeGame(), q = ring(k);
  pick(k, /Keep back/);
  assert.equal(outcome(k.S, 'zaryusu_duel'), 'story');
  assert.equal(k.watched, undefined, 'no fight shown');
  after(k, q, 6);
  assert.equal(q.L.run.actors.zenberu.pose, 'sit');
});

test('if either of them is not there to fight', () => {
  const g = makeGame(), S = g.S;
  S.npcs.zaryusu.alive = false;
  until(g, at(33, 8));
  assert.equal(outcome(S, 'zaryusu_duel'), 'no_zaryusu');
  assert.ok(S.flags['dragontusk.apart']);
  assert.equal(outcome(S, 'lizard_first'), 'no_zaryusu');
  const h = makeGame();
  h.S.npcs.zenberu.guildNPC = true;
  until(h, at(31, 16));
  assert.equal(outcome(h.S, 'zaryusu_duel'), 'no_zenberu');
  assert.ok(h.S.flags['dragontusk.allied']);
  until(h, at(33, 8));
  assert.equal(outcome(h.S, 'lizard_first'), 'story');
});

test('the fight itself: Zaryusu, the weaker, wins it more often than not, but not always', () => {
  let won = 0;
  const N = 120;
  for (let seed = 1; seed <= N; seed++) {
    const W = 11, H = 9, grid = { w: W, h: H, ox: 0, oz: 0, height: new Int16Array(W * H).fill(20), blocked: new Uint8Array(W * H), water: new Uint8Array(W * H), blockH: new Float32Array(W * H) };
    const a = [LD.zaryusuUnit('ally')], b = [LD.zenberuUnit('enemy')];
    a[0].hint = { x: 3, z: 4 }; b[0].hint = { x: 7, z: 4 };
    assert.ok(a[0].maxHp < b[0].maxHp && a[0].lvl < b[0].lvl, 'the weaker of the two');
    const bt = new Battle({ grid, allies: a, enemies: b, seed, inv: [], canFlee: false, title: 'x' });
    for (let k = 0; k < 3000 && bt.state === 'active' && bt.turn < 200; k++) { const u = bt.next(); bt.events.length = 0; if (!u) break; if (!u.alive || bt.cur !== u) continue; bt.runAI(u); bt.events.length = 0; }
    if (bt.state === 'victory') won++;
  }
  assert.ok(won > N * 0.45 && won < N * 0.8, `Zaryusu won ${won} of ${N}`);
});
