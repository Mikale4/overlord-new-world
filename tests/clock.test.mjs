// The clock as you read it (sim/time.js fmtHour, fmtClock, fmtDay): a 12-hour clock with am and pm, and the day you
// are on counted from the day you arrived. And the Sunlight Scripture at Carne (sim/live_events.js sunlight): once
// the fight is over, nobody from it is left standing in the field.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { Live } = await import('../js/game/live.js');
const { PLACES } = await import('../js/world/geo.js');
const { TIMELINE, EVENT_BY_ID, outcome } = await import('../js/sim/director.js');
const { LIVE } = await import('../js/sim/live_events.js');
const { DAY, HOUR, MIN, START_TIME, fmtHour, fmtClock, fmtDay } = await import('../js/sim/time.js');

test('a 12-hour clock: am before noon, pm after, 12 for noon and midnight', () => {
  assert.equal(fmtHour(0), '12:00 am');
  assert.equal(fmtHour(0.5), '12:30 am');
  assert.equal(fmtHour(7 + 5 / 60), '7:05 am');
  assert.equal(fmtHour(11.99), '11:59 am');
  assert.equal(fmtHour(12), '12:00 pm');
  assert.equal(fmtHour(13.25), '1:15 pm');
  assert.equal(fmtHour(19.5), '7:30 pm');
  assert.equal(fmtHour(23 + 59 / 60), '11:59 pm');
  assert.equal(fmtHour(24), '12:00 am', 'past midnight wraps round');
  assert.equal(fmtHour(25), '1:00 am');
  assert.equal(fmtHour(-1), '11:00 pm');
  assert.equal(fmtHour(8.999, true), '9:00 am', 'rounded to the nearest minute');
  assert.equal(fmtHour(8.999), '8:59 am', 'else the minute it is in');
  assert.equal(fmtClock(START_TIME), '7:00 am', 'you arrive at seven in the morning');
  assert.equal(fmtClock(DAY + 19.5 * HOUR), '7:30 pm');
  assert.equal(fmtClock(2 * DAY + 22 * HOUR + 59 * MIN + 59), '10:59 pm');
});

test('the day you are on, counted from the day you arrived', () => {
  assert.equal(fmtDay(START_TIME), 'Day 1');
  assert.equal(fmtDay(DAY - 1), 'Day 1');
  assert.equal(fmtDay(DAY), 'Day 2');
  assert.equal(fmtDay(DAY + 19.5 * HOUR), 'Day 2', 'the Sunlight Scripture comes on your second evening');
  assert.equal(fmtDay(9 * DAY + 3 * HOUR), 'Day 10');
});

const C = PLACES.carne;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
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
  for (const ev of TIMELINE) if (ev.id !== 'sunlight') (g.S.eventSkip ||= {})[ev.id] = 0;
  g.mode = 'explore';
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};

for (const [how, play] of [
  ['rode out with Gazef\'s men and won', (g) => { pick(g, /Ride out/); g.S.t += 6 * MIN; g.fought.onEnd({ state: 'victory' }); }],
  ['watched from the village', (g) => pick(g, /Watch from the village/)],
]) test(`the Sunlight Scripture, ${how}: when it is over, Gazef, his men, the angels and the casters are gone from the field`, () => {
  const g = makeGame(), S = g.S, ev = EVENT_BY_ID.sunlight;
  g.advanceTime(ev.t - 10 * MIN - S.t);
  g.placePlayer({ x: C.x - 4, z: C.z + 2 }, 0);
  const def = LIVE.sunlight(g, null), L = new Live(g);
  g.live = L;
  L.run = { ev, why: null, def, t0: ev.t, i: 0, actors: {}, packs: [], watch: null };
  const i = def.beats.findIndex((b) => b.scene);
  for (const b of def.beats.slice(0, i)) L.beat(b, true);
  L.run.i = i + 1;
  assert.ok(Object.keys(L.run.actors).length >= 7, 'the lead-in put them all on the field');
  // half past seven: the director fires it, and the scene opens
  S.t = ev.t;
  S.arcsDone.sunlight = S.t;
  (S.eventPending ||= {}).sunlight = S.t;
  assert.ok(g.scenes.start(ev.scene, ev));
  play(g);
  assert.match(g.shown.text, /Ainz Ooal Gown/);
  pick(g, /Continue/);
  assert.notEqual(outcome(S, 'sunlight'), null);
  // the next moment in the world: nobody from it stands about
  L.update(0.1);
  assert.ok(L.run === null, 'the event is over');
  assert.deepEqual(g.entities.list.filter((e) => e.kind === 'scene').map((e) => e.name), []);
  assert.ok(S.t - ev.t < 15 * MIN, `gone at once, not left standing until ${fmtClock(ev.t + 15 * MIN)}`);
});
