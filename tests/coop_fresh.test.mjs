// A co-op world started over from Day 1 as a fresh start (game/coopvote.js, the rewind vote with `fresh`;
// Game.freshChests): the story, the bosses beaten and the chests opened since all as they were, the people players
// recruited still theirs, and no one-of-a-kind piece made twice.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game } = await import('../js/game/game.js');
const V = await import('../js/game/coopvote.js');
const TRE = await import('../js/data/treasure.js');
const { restY } = await import('../js/world/geo.js');
const { DAY, HOUR, START_TIME } = await import('../js/sim/time.js');

const wildKey = (id) => { const c = TRE.WORLD_CHESTS.find((x) => x.id === id); return `${c.x},${restY(c.x, c.z)},${c.z}`; };

test('freshChests: opened chests full again; stores and one-of-a-kind caches kept as they are', () => {
  const meadow = wildKey('carne_meadow'), coffer = wildKey('katze_coffer'), scripture = wildKey('scripture_casket');
  const chests = {
    [meadow]: { items: [{ id: 'potion_minor', n: 1 }], coin: 0 }, // a cache in the wild, half taken
    [coffer]: { items: [], coin: 0 }, // World Savior's coffer, emptied: the club is in someone's pack
    [scripture]: { items: [{ id: 'downfall_castle', n: 1 }], coin: 0 }, // a World Item's casket, opened, left full
    '100,20,100': { items: [], coin: 0 }, // a chest in a house, emptied
    '101,20,100': { items: [], coin: 0, lock: 0, smashed: true }, // one forced open and emptied
    '102,20,100': { items: [{ id: 'bread', n: 3 }], coin: 40 }, // anything in it: maybe someone's own store
    'capital:5,20,5': { items: [], coin: 0 }, // emptied, in a city
  };
  const out = Game.prototype.freshChests.call({}, chests);
  assert.equal(out[meadow], undefined, 'the cache in the wild is full again when next opened');
  assert.deepEqual(out[coffer], chests[coffer], 'never a second World Savior');
  assert.deepEqual(out[scripture], chests[scripture], 'a World Item\'s casket stays as it is');
  assert.equal(out['100,20,100'], undefined);
  assert.equal(out['101,20,100'], undefined, 'whole again');
  assert.deepEqual(out['102,20,100'], chests['102,20,100'], 'what someone keeps in a chest stays');
  assert.equal(out['capital:5,20,5'], undefined);
});

// a stand-in for the co-op link (game/coop.js), as in coopvote.test.mjs
function link() {
  const online = ['B'];
  return { meKey: 'H', meName: 'Host', host: true, guest: false, role: 'host', handlers: {}, listeners: [], sent: [], said: [], ticks: [],
    world: { id: 'w1', name: 'K', members: [{ key: 'H', name: 'H' }, { key: 'B', name: 'B' }] }, players: new Map(), code: 'ABCDE',
    on(k, fn) { this.handlers[k] = fn; }, listen(k, fn) { this.listeners.push([k, fn]); }, send(to, m) { this.sent.push([to, m]); return true; },
    toAll(m) { this.sent.push(['all', m]); }, say(c) { this.said.push(c.sys); }, connOf: (k) => (online.includes(k) ? { key: k, conn: { peer: k } } : null),
    hostKey: () => 'H', nameOf: (k) => k, syncSoon() {}, edits: () => [] };
}

test('the fresh start from Day 1: story, bosses and chests back as they were; recruits stay recruited', () => {
  store.clear();
  const C = link();
  const meadow = wildKey('carne_meadow'), coffer = wildKey('katze_coffer');
  const people = () => ({
    hamsuke: { id: 'hamsuke', name: 'Hamsuke', alive: true, place: 'forest', story: 'hamsuke' },
    brain: { id: 'brain', name: 'Brain', alive: true, place: 'cave', story: 'brain' },
    enri: { id: 'enri', name: 'Enri', alive: true, place: 'carne' },
  });
  const g = {
    S: { t: 2 * DAY + 13 * HOUR, coop: { id: 'w1', members: [] }, factions: { kingdom: 9 }, npcs: people(), flags: {}, arcsDone: {}, outcomes: {}, cleared: {}, locKilled: {},
      chests: {}, coopEvents: { e1: 'H' }, canonGot: {}, rumors: [], chronicle: [] },
    ui: new Proxy({}, { get: () => () => {} }), savePrefix: () => 'test_', mode: 'explore', coopRebuild() {},
    freshChests: Game.prototype.freshChests,
    startingWorld: () => ({ t: START_TIME, flags: {}, arcsDone: {}, outcomes: {}, cleared: {}, locKilled: {}, factions: { kingdom: 0 }, npcs: people(), rumors: [], chronicle: [] }),
  };
  g.coop = C;
  const v = new V.CoopVote(g, C);
  const S = g.S;
  // three days of play: Hamsuke joined the guild, Brain was beaten, a boss's lair cleared, an event played, chests opened
  Object.assign(S.npcs.hamsuke, { guildNPC: true, place: 'guildhall' });
  S.flags['hamsuke.joined'] = true;
  S.npcs.brain.alive = false; S.npcs.brain.deathT = S.t - HOUR; S.flags['brain.dead'] = true;
  S.cleared.goblin_den = S.t - DAY; S.locKilled.goblin_den = 12;
  S.arcsDone.carne_raid = S.t - DAY; S.flags['savior.chain_a'] = true; S.outcomes.carne_raid = 'saved';
  S.chests[meadow] = { items: [], coin: 0 };
  S.chests[coffer] = { items: [], coin: 0 };
  S.chests['102,20,100'] = { items: [{ id: 'bread', n: 3 }], coin: 40 };
  S.canonGot.katana_brain = true;
  // the plain Day 1 rewind leaves chests as they are; the fresh start is asked for on Day 1 only
  const ds = v.dawns();
  const first = ds.find((d) => d.first);
  assert.ok(first, 'Day 1 can be gone back to');
  assert.match(V.VOTE_TEXT.rewind({ day: first.day, t: first.t, fresh: true }), /start the world over from Day 1/);
  v.propose('rewind', { day: first.day, t: first.t, fresh: true });
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(g.S.t, START_TIME, 'the first morning');
  assert.equal(S.npcs.hamsuke.guildNPC, true, 'Hamsuke stays in the guild');
  assert.equal(S.npcs.hamsuke.place, 'guildhall');
  assert.equal(S.flags['hamsuke.joined'], true, 'and is not met again as if new');
  assert.equal(S.npcs.brain.alive, true, 'Brain is back, to be fought again');
  assert.equal(S.flags['brain.dead'], undefined);
  assert.deepEqual(S.cleared, {}, 'the bosses beaten are back');
  assert.deepEqual(S.locKilled, {});
  assert.deepEqual(S.arcsDone, {}, 'the events are still to come');
  assert.equal(S.flags['savior.chain_a'], undefined);
  assert.equal(S.coopEvents, undefined);
  assert.equal(S.chests[meadow], undefined, 'the opened cache is full again');
  assert.ok(S.chests[coffer], 'World Savior is not made twice');
  assert.deepEqual(S.chests['102,20,100'].items, [{ id: 'bread', n: 3 }], 'a store\'s things stay');
  assert.equal(S.canonGot.katana_brain, true, 'the story\'s gear someone has stays theirs');
  assert.match(C.said.at(-1), /chests opened since are full again/);
  assert.ok(C.sent.some(([to, m]) => to === 'all' && m.t === 'reworld' && !(meadow in (m.share?.set || {}))), 'everyone gets the world as it is now');
});

test('a plain rewind to Day 1 leaves the chests as they are', () => {
  store.clear();
  const C = link();
  const meadow = wildKey('carne_meadow');
  const g = {
    S: { t: 2 * DAY, coop: { id: 'w1', members: [] }, factions: {}, npcs: {}, flags: {}, arcsDone: {}, chests: { [meadow]: { items: [], coin: 0 } } },
    ui: new Proxy({}, { get: () => () => {} }), savePrefix: () => 'test_', mode: 'explore', coopRebuild() {},
    freshChests: Game.prototype.freshChests,
    startingWorld: () => ({ t: START_TIME, flags: {}, arcsDone: {}, factions: {}, npcs: {} }),
  };
  g.coop = C;
  const v = new V.CoopVote(g, C);
  const first = v.dawns().find((d) => d.first);
  v.propose('rewind', { day: first.day, t: first.t });
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(g.S.t, START_TIME);
  assert.deepEqual(g.S.chests[meadow], { items: [], coin: 0 }, 'emptied, as before');
});
