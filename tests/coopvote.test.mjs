// Votes in a co-op world (game/coopvote.js): who decides, what passes, and turning the world back to a dawn.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const CS = await import('../js/game/coopsync.js');
const V = await import('../js/game/coopvote.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

// a small world: two people, a chest, the story's marks
const world = (t) => ({
  t, coop: { id: 'w1', members: [] }, factions: { kingdom: 5 },
  npcs: { a: { id: 'a', name: 'Enri', alive: true, place: 'carne', aff: 10 }, b: { id: 'b', name: 'Brita', alive: true, place: 'erantel' } },
  flags: { 'carne.burnt': 0 }, arcsDone: {}, outcomes: {}, chests: { c1: { items: ['potion'] } }, coopEvents: {},
});
const dup = (x) => JSON.parse(JSON.stringify(x));

test('a majority of all the other members, not only those online', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(V.needed), [0, 1, 2, 2, 3, 5]);
});

test('the dawns: the latest whole, the ones before as what changed, seven kept', () => {
  const S = world(8 * HOUR);
  let st = V.takeSnap(null, S, [[5, 1]]);
  const day0 = CS.index(S, [[5, 1]]);
  S.t = DAY + 7 * HOUR; S.npcs.a.place = 'erantel'; S.flags['carne.burnt'] = 1; S.arcsDone.raid = S.t;
  st = V.takeSnap(st, S, [[5, 1], [6, 2]]);
  const day1 = CS.index(S, [[5, 1], [6, 2]]);
  S.t = 2 * DAY + 7 * HOUR; S.npcs.b.alive = false; S.factions.kingdom = -20;
  st = V.takeSnap(st, S, [[6, 2]]);
  assert.deepEqual(V.dawns(st).map((d) => d.day), [2, 1, 0], 'newest first');
  assert.deepEqual(V.atDawn(st, 0).idx, day0, 'two days back, rebuilt from what changed');
  assert.deepEqual(V.atDawn(st, 1).idx, day1);
  assert.equal(V.atDawn(st, 0).factions.kingdom, 5, 'your standing then, with it');
  assert.equal(V.atDawn(st, 5), null);
  // the same dawn again: kept as the latest, nothing more behind it
  st = V.takeSnap(st, S, [[6, 2]]);
  assert.equal(st.back.length, 2);
  for (let d = 3; d < 15; d++) { S.t = d * DAY + 7 * HOUR; st = V.takeSnap(st, S, []); }
  assert.equal(st.back.length, V.SNAP_DAYS, 'a week back at most');
  assert.ok(V.atDawn(st, 14 - V.SNAP_DAYS), 'the oldest kept still rebuilds');
  // (how each person regards a player is theirs: not kept in the dawns)
  assert.equal(st.latest.world.npcs.a.aff, undefined);
});

test('a rewind turns back the date and the story, never what players have', () => {
  const S = world(8 * HOUR);
  const past = CS.index(S, [[5, 1]]);
  // since that dawn: Brita died, Enri joined a player, a chest was emptied, the story went on, a new person came
  S.npcs.b.alive = false;
  S.npcs.a.inParty = true; S.npcs.a.place = 'road';
  S.chests.c1.items = [];
  S.flags['carne.burnt'] = 1; S.arcsDone.raid = 1000; S.outcomes.raid = 'story';
  S.npcs.k = { id: 'k', name: 'Little Tam', role: 'child', alive: true };
  S.coopEvents.raid = 'B';
  S.coopScale = 30;
  const res = V.rewound(CS.index(S, [[5, 1], [9, 3]]), past, S.npcs);
  const T = dup(S);
  CS.applyWhole(T, V.shareOf(res));
  assert.equal(T.npcs.b.alive, true, 'who died since is alive again');
  assert.equal(T.npcs.a.inParty, true, 'a recruit stays with the player who has them');
  assert.equal(T.npcs.a.place, 'road');
  assert.ok(T.npcs.k, 'someone who was not there then stays');
  assert.deepEqual(T.chests.c1.items, [], 'a chest emptied stays empty');
  assert.equal(T.flags['carne.burnt'], 0, 'the story goes back');
  assert.equal(T.arcsDone.raid, undefined);
  assert.equal(T.outcomes.raid, undefined);
  assert.deepEqual(T.coopEvents || {}, {}, 'nobody has the events still to come');
  assert.deepEqual(T.edits, [[5, 1]], 'the land goes back');
  assert.equal(T.npcs.a.aff, 10, 'how people regard you is yours');
  assert.equal(T.coopScale, 30, 'the clock\'s speed, voted on by itself, stays');
});

test('keepPerson: players\' people stay, the canon child does not', () => {
  assert.ok(V.keepPerson({ inParty: true }));
  assert.ok(V.keepPerson({ role: 'guild_npc' }));
  assert.ok(V.keepPerson({ role: 'lair_member' }));
  assert.ok(V.keepPerson({ role: 'tenant' }));
  assert.ok(V.keepPerson({ romance: 4 }));
  assert.ok(!V.keepPerson({ role: 'child', canon: true }), 'Nemu is the story\'s');
  assert.ok(!V.keepPerson({ role: 'villager' }));
});

// a stand-in for the co-op link (game/coop.js)
function link({ me = 'H', host = true, members = ['H', 'B', 'C', 'D'], online = ['B', 'C'] } = {}) {
  const C = { meKey: me, meName: 'Host', host, guest: !host, role: host ? 'host' : 'guest', handlers: {}, listeners: [], sent: [], said: [], synced: 0, ticks: [],
    world: { id: 'w1', name: 'Test world', members: members.map((k) => ({ key: k, name: k })) }, players: new Map(), code: 'ABCDE',
    on(k, fn) { this.handlers[k] = fn; }, listen(k, fn) { this.listeners.push([k, fn]); }, send(to, m) { this.sent.push([to, m]); return true; },
    say(c) { this.said.push(c.sys); }, connOf(k) { return online.includes(k) ? { key: k, conn: { peer: k } } : null; }, hostKey() { return 'H'; },
    nameOf(k) { return k; }, syncSoon() { this.synced++; }, edits: () => [], people: () => online.map((k) => ({ key: k, name: k })) };
  return C;
}
function voteGame(C) {
  const g = { S: { ...world(DAY + 9 * HOUR), coopBuilt: { D: { 'house.h1': 1 } } }, ui: new Proxy({}, { get: () => () => {} }), savePrefix: () => 'test_', mode: 'explore' };
  g.coop = C;
  const v = new V.CoopVote(g, C);
  return { g, v };
}

test('a vote passes with a majority of all the other members, and fails when it can no longer', () => {
  let C = link(), { g, v } = voteGame(C);
  assert.equal(v.propose('speed', { speed: 30 }), null);
  assert.equal(v.v.need, 2, '3 other members: 2 yes');
  assert.equal(C.sent.at(-1)[1].k, 'w.ask');
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.ok(v.v, 'one yes is not enough');
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(v.v.yes.length, 1, 'one vote each');
  C.handlers['w.yes']('C', { id: v.v.id });
  assert.equal(v.v, null, 'passed');
  assert.equal(g.S.coopScale, 30, 'the clock\'s speed is the world\'s');
  // two no votes of three, with the third offline: it cannot pass
  C = link(); ({ g, v } = voteGame(C));
  v.propose('speed', { speed: 10 });
  C.handlers['w.no']('B', { id: v.v.id });
  assert.equal(v.v, null, 'B said no and D is not here: C alone cannot carry it');
  assert.equal(g.S.coopScale, undefined);
  assert.match(C.said.at(-1), /fails/);
  // only the host asks
  C = link({ host: false, me: 'B' }); ({ v } = voteGame(C));
  assert.match(v.propose('speed', { speed: 30 }), /Only the host/);
});

test('removing a member: they have no vote on it, and what they owned is let go', () => {
  const C = link({ online: ['B', 'C', 'D'] }), { g, v } = voteGame(C);
  v.propose('remove', { key: 'D', name: 'D' });
  assert.deepEqual(v.v.voters, ['B', 'C']);
  assert.equal(v.v.need, 2);
  C.handlers['w.yes']('D', { id: v.v.id });
  assert.equal(v.v.yes.length, 0, 'D has no vote');
  C.handlers['w.yes']('B', { id: v.v.id });
  C.handlers['w.yes']('C', { id: v.v.id });
  assert.deepEqual(C.world.members.map((m) => m.key), ['H', 'B', 'C']);
  assert.equal(g.S.coopBuilt.D, undefined, 'their house is no longer held for them');
  assert.ok(C.sent.some(([to, m]) => to === 'D' && m.k === 'w.out'), 'told, and sent away');
  assert.ok(C.sent.some(([to, m]) => to === '*' && m.k === 'members'));
});

test('handing over hosting needs the new host\'s own yes', () => {
  const C = link({ members: ['H', 'B', 'C'], online: ['B', 'C'] }), { v } = voteGame(C);
  v.propose('handoff', { key: 'B', name: 'B' });
  C.handlers['w.yes']('C', { id: v.v.id });
  assert.ok(v.v, 'a majority, but not B\'s yes');
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(v.v, null);
  assert.ok(C.sent.some(([to, m]) => to === '*' && m.k === 'w.handoff' && m.to === 'B' && m.code === 'ABCDE'));
  C.host = false; // (the world then closes here, in a moment: not in this stand-in)
  // a new host not in the world cannot be asked for
  const C2 = link({ members: ['H', 'B', 'C'], online: ['C'] }), { v: v2 } = voteGame(C2);
  assert.match(v2.propose('handoff', { key: 'B', name: 'B' }), /not in the world/);
});

test('the rewind, on the host: back to a kept dawn, everyone sent the world', () => {
  store.clear();
  const C = link({ members: ['H', 'B'], online: ['B'] });
  C.toAll = (m) => C.sent.push(['all', m]);
  const { g, v } = voteGame(C);
  g.coopRebuild = () => { g.rebuilt = true; };
  g.S.t = 8 * HOUR;
  v.snapshot();
  const dawn0 = g.S.t;
  g.S.t = DAY + 7 * HOUR; g.S.npcs.b.alive = false; g.S.arcsDone.raid = 5; g.S.factions.kingdom = -30;
  v.snapshot();
  g.S.t = DAY + 15 * HOUR;
  const ds = v.dawns();
  assert.deepEqual(ds.map((d) => d.day), [1, 0]);
  v.propose('rewind', { day: 0, t: dawn0 });
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(g.S.t, dawn0, 'the clock goes back');
  assert.equal(g.S.npcs.b.alive, true);
  assert.equal(g.S.arcsDone.raid, undefined);
  assert.equal(g.S.factions.kingdom, 5, 'the host\'s own standing as it was then');
  assert.ok(g.rebuilt);
  assert.ok(C.sent.some(([to, m]) => to === 'all' && m.t === 'reworld' && m.time === dawn0));
  assert.ok(C.sent.some(([to, m]) => to === '*' && m.k === 'w.rewound' && m.day === 0));
  assert.deepEqual(v.dawns().map((d) => d.day), [], 'what came after that dawn is to come again');
  assert.equal(V.dawns(v.load())[0].day, 0);
});

test('a rewind waits while anyone is in a fight', () => {
  store.clear();
  const C = link({ members: ['H', 'B'], online: ['B'] });
  C.toAll = () => {};
  C.players.set('p1', { key: 'B', name: 'B', av: { mode: 'battle' } });
  const { g, v } = voteGame(C);
  g.coopRebuild = () => {};
  g.S.t = 8 * HOUR; v.snapshot();
  g.S.t = DAY + 7 * HOUR; v.snapshot();
  g.S.npcs.b.alive = false;
  v.propose('rewind', { day: 0, t: 8 * HOUR });
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(g.S.npcs.b.alive, false, 'not yet');
  assert.match(C.said.at(-1), /B is/);
  C.players.get('p1').av.mode = 'explore';
  v.tickT = 0; v.tick();
  assert.equal(g.S.npcs.b.alive, true, 'done once nobody is');
});

test('every kind of message between players is dealt with in one place only', async () => {
  const fs = await import('node:fs');
  const dir = new URL('../js/game/', import.meta.url), seen = new Map();
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    for (const m of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/\b(?:C|this)\.on\('([^']+)'/g)) {
      assert.ok(!seen.has(m[1]), `'${m[1]}' is handled in ${seen.get(m[1])} and in ${f}: the second would silence the first`);
      seen.set(m[1], f);
    }
  }
  assert.ok(seen.size > 30);
});
