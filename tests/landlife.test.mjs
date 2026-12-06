// The land's families live their lives (rpg/tenants.js folkLife, rpg/lifespan.js; game.js landLives) and raids on a
// grown land can be sieges (rpg/tenants.js raidKind, siegeWave, burn; game.js raidMeet, engagePack, raidOver).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const EST = await import('../js/rpg/estate.js');
const TEN = await import('../js/rpg/tenants.js');
const GS = await import('../js/sim/gossip.js');
const { scheduleFor, resolveAnchor } = await import('../js/sim/npcs.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.choices = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => g.choices.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = {
    list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.packs = []; }, remove() {}, witnesses: () => [], syncCompanions() {}, rebuildModels() {},
    addPack(o) { const p = { ents: [], ...o }; this.packs.push(p); return p; }, removePack(p) { this.packs.splice(this.packs.indexOf(p), 1); },
    whoHears: () => ({ join: [], flee: [] }), scare() {}, unaware: () => false,
  };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
function landWith(g, site, kinds = {}) {
  const S = g.S;
  S.coin = 1e6;
  assert.equal(g.buyLand(site), null);
  S.estate.lots[0] = { b: 'manor', start: 0, done: 1 };
  let i = 1;
  for (const [k, n] of Object.entries(kinds)) for (let j = 0; j < n; j++) S.estate.lots[i++] = { b: k, start: 0, done: 1 };
  return S.estate;
}

const LIFE = await import('../js/rpg/lifespan.js');
const FAM = await import('../js/rpg/family.js');
const today = (g) => Math.floor(g.S.t / DAY);
const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };
const cottageOf = (S, lot) => TEN.folkOf(S).filter((n) => n.land?.lot === lot && !n.id.startsWith('land_hh_'));

test('the land\'s people have ages: a couple, a grown child and the youngest old enough to work; the steward old', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 2 });
  TEN.syncFolk(S);
  const d = today(g), folk = TEN.folkOf(S);
  for (const n of folk) assert.ok(n.born != null, `${n.name} has a birthday`);
  const steward = folk.find((n) => n.title === 'Steward');
  assert.ok(steward.old && LIFE.yearsOld(steward, d) >= 58);
  for (const n of folk.filter((x) => !x.id.startsWith('land_hh_'))) assert.ok(TEN.canWork(n, d), `${n.name} (${LIFE.ageLabel(n, d)}) works`);
  const h = S.npcs.land_1_0_0, w = S.npcs.land_1_0_1;
  assert.equal(h.land.wed, w.id); assert.equal(w.land.wed, h.id);
  assert.equal(EST.hands(S), 2 + 8, 'as many hands as before');
});

test('they grow old, grey and stop working; in time they die of it, and their husband or wife is alone', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 1, farm: 2 });
  g.landFolk(true);
  const h = S.npcs.land_1_0_0, w = S.npcs.land_1_0_1, d = today(g);
  const hands0 = EST.hands(S);
  h.born = LIFE.bornFor(55, d);
  let r = TEN.folkLife(S, d, () => 0.99);
  assert.ok(h.old && h.look.hair === LIFE.GREY);
  assert.ok(r.lines.some((l) => /grey, and works no more/.test(l)));
  assert.equal(EST.hands(S), hands0 - 1, 'one hand fewer');
  TEN.assignWork(S);
  assert.equal(h.job, null, 'he works no more');
  r = TEN.folkLife(S, d, () => 0);
  assert.ok(h.alive, 'too young to die of it yet');
  h.born = LIFE.bornFor(75, d);
  r = TEN.folkLife(S, d, seq(0, 0.99));
  assert.equal(h.alive, false); assert.equal(h.deathCause, 'age');
  assert.deepEqual(r.died, [h]);
  assert.equal(w.land.wed, null, 'his widow');
  assert.ok(r.lines.some((l) => /died of old age/.test(l)));
  // the game: the journal, and he is gone from the land's people
  h.alive = true; h.old = true; h.born = LIFE.bornFor(80, d); w.land.wed = h.id; h.land.wed = w.id;
  const R = Math.random; Math.random = () => 0;
  try { g.landLives(d); } finally { Math.random = R; }
  assert.equal(h.alive, false);
  assert.ok(!TEN.folkOf(S).includes(h));
  assert.ok(S.journal.some((j) => /died of old age/.test(j.text || j)));
});

test('a man and a woman of two cottages marry, and one moves into the other\'s cottage', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 2 });
  TEN.syncFolk(S);
  const d = today(g);
  // the grown children of the two families: make one a son and the other a daughter
  const a = S.npcs.land_1_0_2, b = S.npcs.land_2_0_2;
  a.sex = 'm'; b.sex = 'f';
  for (const n of [S.npcs.land_1_0_3, S.npcs.land_2_0_3]) n.sex = 'm'; // their younger ones: no other match
  S.npcs.land_1_0_3.born = S.npcs.land_2_0_3.born = LIFE.bornFor(16, d);
  const r = TEN.folkLife(S, d, () => 0);
  assert.equal(a.land.wed, b.id); assert.equal(b.land.wed, a.id);
  assert.equal(b.land.lot, a.land.lot, 'she moved into his cottage');
  assert.equal(b.home, a.home);
  assert.equal(b.land.movedFrom, 2);
  assert.equal(cottageOf(S, 1).length, 5); assert.equal(cottageOf(S, 2).length, 3);
  assert.ok(r.lines.some((l) => /are married/.test(l)));
  assert.equal(new Set(cottageOf(S, 1).map((n) => n.bed)).size, 5, 'a bed each');
  // and they stay when the land is synced again
  TEN.syncFolk(S);
  assert.equal(b.place, 'estate'); assert.equal(b.land.lot, 1);
  // his cottage pulled down: she goes back to the family she came from
  EST.demolish(S, 1);
  TEN.syncFolk(S);
  assert.equal(b.place, 'estate'); assert.equal(b.land.lot, 2); assert.equal(b.land.wed, null);
  assert.equal(a.place, 'gone');
});

test('a married couple have a child in their cottage, who grows up there and works the land grown', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 1, farm: 3 });
  g.landFolk(true);
  const h = S.npcs.land_1_0_0, w = S.npcs.land_1_0_1, d = today(g);
  w.born = LIFE.bornFor(30, d);
  TEN.folkLife(S, d, () => 0);
  assert.ok(w.land.expecting, 'expecting');
  assert.equal(w.land.expecting.due, d + FAM.GESTATION);
  const due = w.land.expecting.due;
  S.t = due * DAY + HOUR;
  const r = TEN.folkLife(S, due, () => 0.99);
  const k = r.changed.find((n) => n.land?.born);
  assert.ok(k, 'born');
  assert.equal(k.stage, 'baby'); assert.equal(k.sched, 'baby'); assert.ok(k.look.baby);
  assert.deepEqual(k.parents, [w.id, h.id]);
  assert.equal(k.name.split(' ').pop(), h.name.split(' ').pop(), 'their family\'s name');
  assert.equal(k.home, h.home);
  assert.ok(r.lines.some((l) => /have a (son|daughter)/.test(l)));
  assert.equal(TEN.canWork(k, due), false, 'a baby does not work');
  const hands = EST.hands(S);
  // grown
  const grownDay = due + FAM.ADULT;
  S.t = grownDay * DAY + HOUR;
  const r2 = TEN.folkLife(S, grownDay, () => 0.99);
  assert.equal(k.stage, 'adult'); assert.equal(k.sched, 'tenant'); assert.equal(k.title, 'Tenant');
  assert.ok(r2.lines.some((l) => /born on your land, is grown/.test(l)));
  assert.ok(TEN.canWork(k, grownDay));
  assert.ok(EST.hands(S) >= hands, 'one more hand (less any who grew too old meanwhile)');
  // a born child stays while the cottage stands
  TEN.syncFolk(S);
  assert.equal(k.place, 'estate');
});

test('a cottage holds six; a cottage left empty gets a new family', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 2 });
  TEN.syncFolk(S);
  const d = today(g), w = S.npcs.land_1_0_1;
  w.born = LIFE.bornFor(30, d);
  for (let i = 0; i < 2; i++) { const id = `x${i}`; S.npcs[id] = { id, name: `Extra ${i} Dorn`, role: 'tenant', place: 'estate', alive: true, sex: 'm', born: LIFE.bornFor(5, d), land: { lot: 1, born: true, family: '1_0', gen: 0 }, mem: [] }; }
  assert.equal(cottageOf(S, 1).length, 6);
  for (const n of TEN.folkOf(S)) if (!n.land?.wed) n.sex = 'f'; // nobody to marry, so nobody moves out
  TEN.folkLife(S, d, () => 0);
  assert.ok(!w.land.expecting, 'no room for another');
  // the family of the second cottage all gone
  for (const n of cottageOf(S, 2)) n.alive = false;
  const r = TEN.folkLife(S, d, () => 0.99);
  assert.equal(S.estate.fam[2], 1);
  assert.ok(r.lines.some((l) => /new family/.test(l)));
  const moved = TEN.syncFolk(S);
  assert.equal(moved.came.filter((n) => n.land.lot === 2).length, 4);
});

test('sieges: once the land is grown, half its raids are sieges; a building can burn, and is built again', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 2, farm: 2 });
  for (let s = 0; s < 50; s++) assert.equal(TEN.raidKind(S, s), 'band', 'a small land only ever sees a band');
  landWith2(S, { lumber: 2, herbs: 2, smithy: 1, market: 1 });
  const kinds = Array.from({ length: 200 }, (_, s) => TEN.raidKind(S, s));
  const sieges = kinds.filter((k) => k === 'siege').length;
  assert.ok(sieges > 60 && sieges < 140, `about half (${sieges} of 200)`);
  const lot = TEN.burnTarget(S, 7), l = S.estate.lots[lot];
  assert.ok(!['manor', 'cottage', 'quarry'].includes(l.b), `a workplace burns, not ${l.b}`);
  const line = TEN.burn(S, lot, S.t);
  assert.match(line, /alight/);
  assert.ok(l.building && l.burnt && !EST.isDone(l));
  const done = EST.finishBuilds(S, l.done);
  assert.ok(done.some((x) => x.lot === lot && x.rebuilt));
  assert.ok(EST.isDone(l) && !l.burnt);
  // while you are away: the store is looted and a building burns
  const seed = kinds.indexOf('siege');
  S.estate.lots.forEach((x) => { if (x) { delete x.building; x.done = 1; } });
  const log = EST.estateDaily(S, 9, false, seq(0, (seed + 0.2) / 1e9));
  assert.ok(log.some((x) => /Two bands of raiders/.test(x)), log.join(' | '));
  assert.ok(log.some((x) => /alight/.test(x)));
});
function landWith2(S, kinds) {
  let i = S.estate.lots.findIndex((x) => !x);
  for (const [k, n] of Object.entries(kinds)) for (let j = 0; j < n; j++) { while (S.estate.lots[i]) i++; S.estate.lots[i++] = { b: k, start: 0, done: 1 }; }
}

test('a siege you meet: you hold the square, five of your people with you, the second band coming over the fields', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 3, farm: 2, lumber: 2, herbs: 2, smithy: 1 });
  g.enterEstate(null);
  g.landFolk(true);
  const d = today(g);
  // a youngster on the land, too young to fight
  const kid = S.npcs.land_1_0_3; kid.born = LIFE.bornFor(10, d); kid.land.born = true;
  CH.invAdd(S.estate.store.items, 'wood', 100);
  const seed = Array.from({ length: 200 }, (_, s) => s).find((s) => TEN.raidKind(S, s) === 'siege');
  S.estate.raidAt = { t: S.t - 60, seed, kind: 'siege' };
  g.landRaidCheck();
  assert.match(g.choices[0].text, /over the fields/);
  g.choices[0].opts[0].fn(); // hold the square
  const M = g.world.plan.meta.estate;
  assert.ok(Math.hypot(g.player.body.pos.x - M.center.x, g.player.body.pos.z - M.center.z) < 2, 'in the square');
  const pack = g.raid;
  assert.ok(pack.siege && pack.siege.seed === seed);
  assert.equal(Object.values(S.npcs).filter((n) => n.muster).length, 5, 'five of your people stand with you');
  let o = null;
  g.startBattle = (x) => { o = x; };
  g.engagePack(pack);
  assert.ok(o.meta.raid && o.meta.siege);
  assert.match(o.title, /siege/i);
  const wave = o.coming.filter((u) => u.at === 30);
  assert.deepEqual(wave.map((u) => u.mid), TEN.siegeWave(S, seed).map(([m]) => m));
  assert.ok(wave[0].waveText && wave.every((u) => u.wp.x > M.center.x), 'from the far side');
  assert.ok(o.neutrals.length >= 2, 'the household and the young are in the square');
  assert.ok(o.neutrals.some((u) => u.npcId === kid.id));
  assert.ok(o.neutrals.every((u) => u.side === 'neutral' && S.npcs[u.npcId]));
  // lost: whoever the raiders cut down is dead, the store looted, and a building burns
  const victim = o.neutrals.find((u) => u.npcId === kid.id);
  victim.alive = false;
  o.onEnd({ state: 'defeat' }, { units: [...o.allies, ...o.neutrals], meta: o.meta });
  assert.equal(kid.alive, false); assert.equal(kid.deathCause, 'raid');
  assert.equal(EST.storeCount(S, 'wood'), 70);
  assert.ok(S.estate.lots.some((l) => l?.burnt && l.building), 'a building burned');
  assert.ok(S.journal.some((j) => /cut down in the square/.test(j.text || j)));
  assert.ok(S.journal.some((j) => /alight/.test(j.text || j)));
});

test('a siege beaten off: nothing taken and nothing burned', () => {
  const g = makeGame(), S = g.S;
  landWith(g, 'meadow', { cottage: 3, farm: 2, lumber: 2, herbs: 2, smithy: 1 });
  g.enterEstate(null);
  g.landFolk(true);
  CH.invAdd(S.estate.store.items, 'wood', 100);
  const seed = Array.from({ length: 200 }, (_, s) => s).find((s) => TEN.raidKind(S, s) === 'siege');
  S.estate.raidAt = { t: S.t - 60, seed, kind: 'siege' };
  g.landRaidCheck();
  g.choices[0].opts[0].fn();
  let o = null;
  g.startBattle = (x) => { o = x; };
  g.engagePack(g.raid);
  o.onEnd({ state: 'victory' }, { units: [...o.allies, ...o.neutrals], meta: o.meta });
  assert.equal(EST.storeCount(S, 'wood'), 100);
  assert.ok(!S.estate.lots.some((l) => l?.burnt));
  assert.ok(TEN.folkOf(S).every((n) => n.alive));
  // barred doors against a siege: they burn something
  S.estate.raidAt = { t: S.t - 60, seed, kind: 'siege' };
  g.choices = [];
  g.landRaidCheck();
  g.choices[0].opts[1].fn();
  assert.ok(S.estate.lots.some((l) => l?.burnt));
});
