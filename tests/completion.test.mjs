// 100% (game/completion.js): what counts, that it is measured from what the game itself records, and that the game
// records it: being at an event of the story, coach rides, the arena's wins by kind, its gauntlet runs and wagers
// won, the guild's and the lair's books, places stood in.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CMP = await import('../js/game/completion.js');
const ARN = await import('../js/rpg/arena.js');
const GB = await import('../js/rpg/guildbase.js');
const LR = await import('../js/rpg/lair.js');
const DIR = await import('../js/sim/director.js');
const { HORSES } = await import('../js/rpg/horses.js');
const CO = await import('../js/rpg/coach.js');
const { PLACES } = await import('../js/world/geo.js');
const { WORLD_CHESTS } = await import('../js/data/treasure.js');
const { DAY } = await import('../js/sim/time.js');

let world;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world ||= new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 745, y: 30, z: 700 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  return g;
}
const part = (C, id) => C.parts.find((p) => p.id === id);
const item = (C, pid, id) => part(C, pid).items.find((i) => i.id === id);

test('100%: what it is made of, and a new game at 0%', () => {
  const g = makeGame(), S = g.S;
  const C = CMP.completion(S, { plan: g.world.plan });
  assert.equal(C.pct, 0);
  assert.deepEqual(C.parts.map((p) => p.id), ['story', 'recruits', 'chests', 'places', 'travel', 'house', 'arena']);
  // the story: every event with something to see, and its end
  const story = part(C, 'story');
  assert.ok(story.items.some((i) => i.id === 'hollin_raid') && story.items.some((i) => i.id === 'feo_berkana') && story.items.some((i) => i.id === 'end'));
  assert.ok(!story.items.some((i) => i.id === 'world_item'), 'not a secret one');
  // everyone who can join
  assert.deepEqual(part(C, 'recruits').items.map((i) => i.id), ['brain', 'clementine', 'hamsuke', 'zaryusu', 'peter', 'lukrut', 'ninya', 'dyne', 'hekkeran', 'imina', 'roberdyck', 'arche', 'gondo']);
  // chests: the wild ones, the hoards, the story's people's, the empty houses'; never an ordinary person's own
  const chests = CMP.chestList(g.world.plan, S.npcs), kinds = new Set(chests.map((c) => c.kind));
  assert.deepEqual([...kinds].sort(), ['empty', 'hoard', 'story', 'wild']);
  for (const c of chests.filter((x) => x.kind === 'story')) {
    const bid = g.world.plan.interact.get(c.key).building;
    assert.ok(Object.values(S.npcs).find((n) => n.home === bid)?.canon, c.name);
  }
  assert.ok(!chests.some((c) => /inn_/.test(g.world.plan.interact.get(c.key).building || '')), 'no inn room chests');
  // nor the guild's own in the rooms dug under a house for sale: they are not there until a guild builds them
  assert.ok([...g.world.plan.interact.values()].some((v) => v.undercroft && v.type === 'chest'));
  assert.ok(!chests.some((c) => g.world.plan.interact.get(c.key).undercroft), 'no undercroft chests');
  assert.equal(chests.filter((c) => c.kind === 'wild').length, WORLD_CHESTS.length, 'every chest left out in the world (data/treasure.js)');
  // places: every place on the map but the map's edges, and the foreign lands with a city
  assert.equal(part(C, 'places').need, Object.values(PLACES).filter((p) => p.kind !== 'edge').length + CMP.LANDS.length);
  assert.equal(CMP.missing(C).length, C.parts.reduce((a, p) => a + p.need, 0));
});

test('100% counts what the game records: an event you were at, a chest opened, a place stood in, a horse, the coach', () => {
  const g = makeGame(), S = g.S;
  // the burning of Hollin, with you there and without
  S.outcomes = { hollin_raid: { how: 'story', t: S.t, seen: true }, carne_raid: { how: 'story', t: S.t, seen: false } };
  S.arcsDone.hollin_raid = S.t; S.arcsDone.carne_raid = S.t;
  let C = CMP.completion(S);
  assert.ok(item(C, 'story', 'hollin_raid').done);
  assert.ok(item(C, 'story', 'carne_raid').missed, 'it happened without you: missed for good');
  assert.ok(!CMP.missing(C).some((m) => m.item.id === 'carne_raid'), 'not left to do');
  // a chest opened is in S.chests
  const ch = CMP.chestList(g.world.plan, S.npcs)[0];
  S.chests = { [ch.key]: { items: [], coin: 0 } };
  S.visited = { carne: S.t };
  S.discovered.abroad_capital = S.t;
  S.horse = { kind: Object.keys(HORSES).reduce((a, k) => (HORSES[k].price > HORSES[a].price ? k : a)) };
  C = CMP.completion(S);
  assert.ok(part(C, 'chests').items.find((i) => i.id === ch.key).done);
  assert.ok(item(C, 'places', 'carne').done && item(C, 'places', 'land_capital').done);
  assert.ok(item(C, 'travel', 'horse').done);
  assert.ok(C.pct > 0 && C.pct < 100);
  // the director records whether you were there
  const g2 = makeGame(), S2 = g2.S;
  g2.canWitness = () => true; g2.playerNear = () => false;
  DIR.runDirector(g2, DIR.EVENT_BY_ID.hollin_raid.t + 60);
  assert.equal(S2.outcomes.hollin_raid.seen, false);
  // a coach ride
  const g3 = makeGame(), S3 = g3.S;
  S3.coin = 500; S3.visited.carne = S3.t;
  assert.equal(g3.coachRide('erantel', 'carne', false), null);
  assert.equal(S3.coachRides, 1);
  assert.ok(item(CMP.completion(S3), 'travel', 'coach').done);
  assert.ok(!item(CMP.completion(S3), 'travel', 'stops').done, `not every stop of ${Object.keys(CO.STOPS).length}`);
});

test('the Proving Ground records wins of each kind, gauntlets run to the end and wagers won', () => {
  const g = makeGame(), S = g.S;
  for (const o of ARN.offers(S, 'erantel', 3, 1)) ARN.won(S, 'erantel', o);
  const r = ARN.rec(S, 'erantel');
  assert.deepEqual(Object.keys(r.kinds).sort(), ['beasts', 'bout', 'duel', 'team']);
  r.gauntlet = { day: Math.floor(S.t / DAY), wave: ARN.GAUNTLET_WAVES, pot: 10, marks: 1, fame: 1, at: S.t };
  ARN.gauntletCash(S, 'erantel');
  assert.equal(r.runs, 1);
  S.coin = 1000;
  r.fame = 0;
  const C = CMP.completion(S);
  for (const k of ['won_bout', 'won_beasts', 'won_duel', 'won_team', 'gauntlet']) assert.ok(item(C, 'arena', k).done, k);
  assert.ok(!item(C, 'arena', 'wager').done && !item(C, 'arena', 'champion').done && !item(C, 'arena', 'favourite').done);
  // a wager: backing yourself and winning counts
  const bet = ARN.backSelf(S, 'erantel', 100, 0);
  ARN.backSelfSettle(S, 'erantel', bet, true);
  assert.equal(r.hits, 1);
  assert.ok(item(CMP.completion(S), 'arena', 'wager').done);
});

test('a house of your own: a guild\'s or a lair\'s books, and a profit over its last week', () => {
  const g = makeGame(), S = g.S;
  S.guild = { name: 'The Lantern', members: [], rooms: { barracks: S.t, workshop: S.t, office: S.t }, treasury: 0 };
  S.coin = 100000;
  for (let d = 1; d <= 7; d++) GB.guildDaily(S, d);
  assert.equal(S.guild.books.length, 7);
  assert.ok(S.guild.books.every((b) => b.cost === GB.upkeep(S) && b.gain === 0), 'nobody at the base to take contracts: all cost');
  let C = CMP.completion(S);
  assert.ok(item(C, 'house', 'house').done && item(C, 'house', 'expanded').done);
  assert.ok(!item(C, 'house', 'profit').done, item(C, 'house', 'profit').why);
  S.guild.books = S.guild.books.map((b) => ({ ...b, gain: 40 }));
  assert.ok(item(CMP.completion(S), 'house', 'profit').done);
  for (let d = 8; d < 30; d++) GB.guildDaily(S, d);
  assert.equal(S.guild.books.length, GB.BOOK_DAYS, 'two weeks kept');
  // a lair: the worth of what went into the hoard against what was eaten
  const g2 = makeGame(), S2 = g2.S;
  S2.lair = { id: 'hideout', rooms: {}, ranks: {}, m: {}, hoard: [], notoriety: 0 };
  LR.daily(S2, { rng: () => 0.99, t: S2.t, lord: 10, here: () => true });
  assert.equal(S2.lair.books.length, 1);
  assert.deepEqual(Object.keys(S2.lair.books[0]).sort(), ['cost', 'day', 'gain']);
  assert.equal(CMP.weekProfit([{ gain: 10, cost: 3 }, { gain: 0, cost: 2 }]), 5);
});

test('100%: a recruit the story has gone past is missed, not left to do', () => {
  const g = makeGame(), S = g.S;
  const rec = (id) => item(CMP.completion(S), 'recruits', id);
  for (const id of CMP.RECRUITS) assert.ok(!rec(id).missed, `${id} open at the start`);
  // Momon came for the Wise King first. (Brain, who teaches in Re-Estize after the Katze Plains, can still be won over: tests/brain_join.test.mjs)
  S.arcsDone.hamsuke = S.t; S.arcsDone.massacre = S.t;
  assert.ok(rec('hamsuke').missed && !rec('brain').missed);
  S.flags['brain.dead'] = 1; assert.ok(rec('brain').missed, 'killed at the gate of Re-Estize'); delete S.flags['brain.dead'];
  // the workers went into the Tomb, and you did not save Foresight from its master; the tribes submitted; Gondo went with the Sorcerer King's people
  S.arcsDone.workers_raid = S.t;
  S.flags['lizardmen.subjugated'] = 1; S.flags['gondo.sorcerer'] = 1;
  for (const id of ['hekkeran', 'imina', 'roberdyck', 'arche', 'zaryusu', 'gondo']) assert.ok(rec(id).missed, id);
  // Foresight saved: open again; one who joined is done, whatever came after
  S.flags['foresight.owe'] = 1; S.flags['zaryusu.joined'] = 1;
  assert.ok(!rec('arche').missed && rec('zaryusu').done && !rec('zaryusu').missed);
  assert.ok(!CMP.missing(CMP.completion(S)).some((m) => m.item.id === 'hamsuke'), 'not left to do');
});
