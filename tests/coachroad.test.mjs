// The coach to another land drives the long road itself (game/coachride.js, game.js journey/enterRoad/roadEnd):
// you set out on its bench, the journey's days pass with the paces it makes, whatever waits on the road steps out
// ahead of it and its guards fight beside you, and if they are beaten the coach goes on without you.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { CoachRide, COACH_GUARDS } = await import('../js/game/coachride.js');
const TR = await import('../js/rpg/travel.js');
const { REGIONS } = await import('../js/data/regions.js');
const { PLACES } = await import('../js/world/geo.js');
const { DAY } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.choices = []; g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, choice: (text, opts) => g.choices.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = {
    list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.packs = []; this.list = []; }, witnesses: () => [], syncCompanions() {}, rebuildModels() {}, respawnNPC() {},
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); },
    groundY: () => null, lerpYaw: (a, b) => b,
    addPack(o) { const p = { ents: o.members.map(() => ({ body: { pos: { ...o.home }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0 })), ...o }; this.packs.push(p); return p; },
    removePack(p) { const i = this.packs.indexOf(p); if (i >= 0) this.packs.splice(i, 1); },
    whoHears: () => ({ join: [], flee: [] }), scare() {}, unaware: () => false,
  };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Ilse', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  g.S.coin = 100000;
  // standing at the West Road's edge of the borderlands
  const E = PLACES.edge_w;
  g.placePlayer({ x: E.x, z: E.z });
  return g;
}
const tick = () => new Promise((r) => setTimeout(r, 0));
// let the coach drive (and the road's hours pass) until it stops: robbers, or the end of the road
function drive(g, max = 6000) {
  const cv = g.convoy;
  for (let i = 0; i < max && g.convoy === cv && !cv.halt; i++) { cv.update(0.1); g.roadTick(); }
  return cv;
}

test('the coach to Re-Estize drives the West Road: you on the bench, its days passing with its paces', async () => {
  const g = makeGame(), S = g.S, t0 = S.t;
  assert.equal(g.journey('capital', 'coach', false), null);
  const q = TR.journeyQuote({ ...S, coin: 1e9 }, 'capital', 'coach', g.travelCtx());
  assert.ok(g.city?.road, 'on the road map');
  assert.ok(S.road.coach, 'the coach is the journey');
  assert.ok(S.t - t0 < 3600, 'no days skipped');
  const cv = g.convoy;
  assert.ok(cv instanceof CoachRide);
  assert.equal(g.aboard, cv, 'on the bench');
  assert.equal(cv.guards.length, COACH_GUARDS);
  assert.ok(cv.guards.every((e) => e.name === 'Coach guard'));
  assert.ok(S.journal.some((j) => /take your seat on the coach/.test(j.text || j)));
  // it does not turn round
  g.roadEnd('near');
  assert.ok(S.road, 'still on the road');
  assert.ok(g.toasts.some((t) => /does not turn round/.test(t)));
  // no robbers this time: it drives the whole road
  S.road.coach.trip.ride.ambushAt = null;
  const half = cv.len / 2;
  for (let i = 0; i < 4000 && cv.leg.s < half; i++) { cv.update(0.1); g.roadTick(); }
  const mid = S.t - t0;
  assert.ok(Math.abs(mid / DAY - q.days / 2) < 0.6, `half the days at half the road (${(mid / DAY).toFixed(2)} of ${q.days})`);
  // a save on the road keeps where the coach is
  const saved = JSON.parse(g.serialize());
  assert.ok(Math.abs(saved.road.coach.trip.ride.s - cv.leg.s) < 1e-6);
  drive(g);
  assert.ok(cv.halt?.roadEnd, 'at the far end');
  await tick();
  assert.equal(S.road, null);
  assert.equal(S.abroad?.region, 'capital');
  assert.equal(S.abroad.mode, 'coach');
  assert.ok(Math.abs((S.t - t0) / DAY - q.days) < 0.6, 'the whole journey\'s days');
  assert.ok(S.journal.some((j) => /the coach sets you down in Re-Estize/.test(j.text || j)));
  assert.equal(g.convoy, null);
});

test('robbers on the road: the coach reins in, its guards fight with you; beat them and it rolls on', async () => {
  const g = makeGame(), S = g.S;
  g.journey('capital', 'coach', false);
  const C = S.road.coach;
  C.trip.ride.ambushF = 0.3; C.trip.ride.foes = TR.ambushParty('capital', 3, () => 0.5); C.trip.ride.ambushAt = null;
  g.convoy.end(); g.convoyCheck(); g.convoy.spawn(); g.aboard = g.convoy;
  const cv = drive(g);
  assert.ok(cv.halt?.pack, 'robbers in the road');
  assert.ok(Math.abs(cv.leg.s / cv.len - 0.3) < 0.02);
  assert.notEqual(g.aboard, cv, 'set down off the bench');
  assert.ok(S.journal.some((j) => /Robbers on the West Road.*ahead of the coach/.test(j.text || j)));
  const allies = g.wagonAllies();
  assert.equal(allies.length, COACH_GUARDS);
  assert.ok(allies.every((u) => u.name === 'Coach guard'));
  // one guard falls, the rest win
  const units = allies.map((u, i) => ({ ...u, alive: i > 0 }));
  cv.afterFight([cv.halt.pack], { state: 'victory' }, { units });
  assert.equal(cv.halt, null);
  assert.equal(cv.guards.length, COACH_GUARDS - 1);
  assert.ok(S.journal.some((j) => /One of the coach's guards fell/.test(j.text || j)));
  assert.ok(S.journal.some((j) => /coach rolls on/.test(j.text || j)));
  const s = cv.leg.s;
  g.aboard = cv; cv.update(0.5); cv.update(0.5);
  assert.ok(cv.leg.s > s, 'rolling again');
  assert.ok(S.road.coach, 'and you with it');
});

test('beaten, or left to its guards and they lose: the coach goes on without you, and you walk', async () => {
  const g = makeGame(), S = g.S;
  g.journey('capital', 'coach', false);
  const C = S.road.coach;
  C.trip.ride.ambushF = 0.5; C.trip.ride.foes = TR.ambushParty('capital', 3, () => 0.5); C.trip.ride.ambushAt = null;
  g.convoy.end(); g.convoyCheck(); g.convoy.spawn(); g.aboard = g.convoy;
  let cv = drive(g);
  assert.ok(cv.halt?.pack);
  cv.afterFight([cv.halt.pack], { state: 'defeat' }, { units: [] });
  assert.equal(S.road.coach, null, 'the driver did not wait');
  assert.equal(g.convoy, null);
  assert.ok(S.road, 'still on the road, on foot');
  assert.ok(S.journal.some((j) => /walk the rest of the way/.test(j.text || j)));
  // on foot, the far end takes you on into the land
  g.roadEnd('far');
  await tick();
  assert.equal(S.abroad?.region, 'capital');

  // run from the fight: they rob the coach, and it waits for you further on
  const h = makeGame();
  h.journey('capital', 'coach', false);
  const D = h.S.road.coach;
  D.trip.ride.ambushF = 0.4; D.trip.ride.foes = TR.ambushParty('capital', 3, () => 0.5); D.trip.ride.ambushAt = null;
  h.convoy.end(); h.convoyCheck(); h.convoy.spawn(); h.aboard = h.convoy;
  cv = drive(h);
  cv.afterFight([cv.halt.pack], { state: 'fled' }, { units: [] });
  assert.equal(cv.halt, null); assert.ok(h.S.road.coach);
  assert.ok(h.S.journal.some((j) => /driver waits for you further on/.test(j.text || j)));

  // walk off and leave it with no guards: robbed, and gone
  const k = makeGame();
  k.journey('capital', 'coach', false);
  const F = k.S.road.coach;
  F.trip.ride.ambushF = 0.4; F.trip.ride.foes = TR.ambushParty('capital', 3, () => 0.5); F.trip.ride.ambushAt = null; F.trip.guards = 0;
  k.convoy.end(); k.convoyCheck(); k.convoy.spawn(); k.aboard = k.convoy;
  cv = drive(k);
  assert.ok(cv.halt?.pack);
  k.aboard = null;
  const P = k.player.body.pos; P.x = cv.ent.body.pos.x + 80; P.z = cv.ent.body.pos.z;
  cv.update(0.1);
  assert.equal(k.S.road.coach, null);
  assert.ok(k.S.journal.some((j) => /driver whipped the team on without you/.test(j.text || j)));
});

test('home by coach: from the land\'s gate down the road, set down at the edge of the borderlands', async () => {
  const g = makeGame(), S = g.S;
  g.journey('capital', 'coach', false);
  S.road.coach.trip.ride.ambushAt = null;
  drive(g); await tick();
  assert.equal(S.abroad.region, 'capital');
  const t0 = S.t;
  assert.equal(g.journey(null, 'coach', true), null);
  assert.equal(S.abroad, null);
  assert.ok(S.road.home); assert.equal(S.road.coach.trip.ride.dir, 'back');
  assert.equal(g.aboard, g.convoy);
  S.road.coach.trip.ride.ambushAt = null;
  drive(g); await tick();
  assert.equal(S.road, null);
  assert.equal(g.city, null, 'back on the borderlands map');
  const E = PLACES[REGIONS.capital.edge], p = g.player.body.pos;
  assert.ok(Math.hypot(p.x - E.x, p.z - E.z) < 30, 'at the West Road\'s edge, where you set out');
  assert.ok(S.t - t0 > 3 * DAY, 'the days home');
  assert.ok(S.journal.some((j) => /back in the borderlands/.test(j.text || j)));
});
