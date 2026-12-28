// Wages, upkeep and income for a co-op player who was offline (Game.ownDaily, Game.ownCatchUp; game/coopaway.js
// returned): the day turns the world went through without them are run by their own game on return, for what is
// theirs alone, without raids on what they own; and the result is in the "While you were away" summary.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS, OWN_CATCHUP_MAX } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR, dayOf } = await import('../js/sim/time.js');
const EST = await import('../js/rpg/estate.js');
const LR = await import('../js/rpg/lair.js');
const { CoopAway } = await import('../js/game/coopaway.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = []; g.summaries = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, coopAwaySummary: (o) => g.summaries.push(o) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Ren', sex: 'm', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  return g;
}
// Ren, with a hired sword at 50c a day and land with a farm; a member of a co-op world
function ren() {
  const g = makeGame(), S = g.S;
  S.coin = 1e6;
  assert.equal(g.buyLand('meadow'), null);
  S.estate.lots[0] = { b: 'manor', start: 0, done: 1 };
  S.estate.lots[1] = { b: 'farm', start: 0, done: 1 };
  S.coin = 5000;
  S.companions.hal = JSON.parse(JSON.stringify(S.player)); S.companions.hal.name = 'Hal'; delete S.companions.hal.isPlayer;
  S.party.push('hal');
  S.hires.hal = { wage: 50, since: S.t };
  S.coop = { id: 'w', founder: 'A', members: [] };
  return { g, S };
}

test('in play, the day\'s turn runs what is yours and marks the day', () => {
  const { g, S } = ren();
  const d = dayOf(S.t) + 1;
  const c0 = S.coin;
  g.ownDaily(d);
  assert.equal(S.ownDay, d);
  assert.equal(S.coin, c0 - 50 - EST.wages(S), 'the hired sword and the tenants are paid');
  assert.ok(EST.storeCount(S, 'wheat') > 0, 'the farm worked');
});

test('back after days offline: each missed day\'s wages and land run, with no raiders; once', () => {
  const { g, S } = ren();
  const d0 = dayOf(S.t);
  S.ownDay = d0;
  S.estate.raids = 0;
  // the world went on four days without them (game/coop.js enter: the clock is the world's, no day turn run here)
  S.t = (d0 + 4) * DAY + 9 * HOUR; S.lastDay = d0 + 4;
  const c0 = S.coin, pay = 50 + EST.wages(S), t0 = S.t;
  const own = g.ownCatchUp();
  assert.ok(own, 'something to tell');
  assert.equal(S.coin, c0 - 4 * pay, 'four days of wages');
  assert.equal(S.ownDay, d0 + 4);
  assert.equal(S.t, t0, 'the clock is the world\'s, as it was');
  assert.equal(S.estate.raids || 0, 0, 'no raiders while they were away');
  assert.ok(!S.estate.raidAt, 'and none on the way');
  assert.match(own.lines[0], /^4 days went by for what you own: wages, upkeep and income cost you /);
  assert.equal(g.ownCatchUp(), null, 'once');
});

test('the summary on return holds it, with or without what the character did while away', () => {
  const { g, S } = ren();
  S.ownDay = dayOf(S.t);
  S.t += 2 * DAY;
  const C = { meKey: 'R', host: false, guest: true, ready: true, on() {}, listen() {}, ticks: [], syncSoon() {} };
  const A = new CoopAway(g, C);
  A.write = () => {};
  A.tick();
  assert.equal(g.summaries.length, 1);
  assert.match(g.summaries[0].lines.join(' '), /2 days went by for what you own/);
  assert.ok(S.journal.some((j) => /While you were away: 2 days went by/.test(j.text)));
  assert.equal(S.journal.find((j) => /While you were away/.test(j.text)).important, true, 'marked in the journal; the summary alone shows it (#443)');
  // a character that also trained while away: one summary with both
  S.coopAway = { R: { name: 'Ren', act: 'train', hrs: { train: 5 }, got: { xp: { player: 40 }, coin: 0 }, log: ['Day 3: trained.'] } };
  S.t += DAY;
  A.tick();
  assert.equal(g.summaries.length, 2);
  const s = g.summaries[1].lines.join(' ');
  assert.match(s, /Trained for 5 hours/); assert.match(s, /1 day went by for what you own/);
});

test('a long absence counts only the last days; a world turned back counts none; a solo game never', () => {
  const { g, S } = ren();
  S.coin = 1e6;
  const d0 = dayOf(S.t);
  S.ownDay = d0;
  S.t = (d0 + OWN_CATCHUP_MAX + 10) * DAY;
  const own = g.ownCatchUp();
  assert.match(own.lines[0], new RegExp(`^${OWN_CATCHUP_MAX + 10} days went by for what you own \\(the last ${OWN_CATCHUP_MAX} counted\\)`));
  // turned back (game/coopvote.js): nothing to make up
  S.ownDay = dayOf(S.t) + 5;
  assert.equal(g.ownCatchUp(), null);
  // a character from before this was kept: from now on
  delete S.ownDay;
  assert.equal(g.ownCatchUp(), null);
  assert.equal(S.ownDay, dayOf(S.t));
  // solo
  delete S.coop; S.ownDay = 0;
  assert.equal(g.ownCatchUp(), null);
});

test('a lair run for a lord who is offline sets no raid and no challenge', () => {
  const S = { t: 40 * DAY, lair: { id: Object.keys(LR.LAIRS)[0], rooms: {}, m: {}, ranks: {}, notoriety: 999, nextRaid: 0, hoard: [] }, companions: {}, made: {}, npcs: {}, flags: {} };
  const ev = LR.daily(S, { rng: () => 0.01, t: S.t, lord: 10, here: () => true, away: true });
  assert.equal(ev.raid, null); assert.equal(S.lair.raid, undefined);
  assert.equal(ev.challenge, null);
});

test('land run for a player who is offline: the wages, the work and the market, never raiders', () => {
  const { S } = ren();
  assert.ok(EST.raidChance(S) > 0, 'raiders could come');
  EST.estateDaily(S, 3, false, () => 0, { raids: false });
  assert.equal(S.estate.raids || 0, 0);
  EST.estateDaily(S, 4, false, () => 0);
  assert.equal(S.estate.raids, 1, 'as before, for a player who is here and away from their land');
});
