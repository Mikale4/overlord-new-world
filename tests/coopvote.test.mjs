// Votes in a co-op world (game/coopvote.js): who decides, what passes, and turning the world back to a dawn.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const CS = await import('../js/game/coopsync.js');
const V = await import('../js/game/coopvote.js');
const { DAY, HOUR, START_TIME } = await import('../js/sim/time.js');

// a small world: two people, a chest, the story's marks
const world = (t) => ({
  t, coop: { id: 'w1', members: [] }, factions: { kingdom: 5 },
  npcs: { a: { id: 'a', name: 'Enri', alive: true, place: 'carne', aff: 10 }, b: { id: 'b', name: 'Brita', alive: true, place: 'erantel' } },
  flags: { 'carne.burnt': 0 }, arcsDone: {}, outcomes: {}, chests: { c1: { items: ['potion'] } }, coopEvents: {},
});
const dup = (x) => JSON.parse(JSON.stringify(x));

test('a majority of all the other members, not only those online; a rewind needs the host and one other', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(V.needed), [0, 1, 2, 2, 3, 5]);
  assert.deepEqual([0, 1, 2, 3, 4, 9].map((n) => V.neededFor('rewind', n)), [0, 1, 1, 1, 1, 1]);
  assert.equal(V.neededFor('speed', 4), 3);
  assert.equal(V.neededFor('remove', 4), 3);
});

test('a rewind passes with two people: the host, and one other player online voting yes', () => {
  store.clear();
  const C = link({ members: ['H', 'B', 'C', 'D', 'E'], online: ['B', 'C'] });
  C.toAll = () => {};
  const { g, v } = voteGame(C);
  g.coopRebuild = () => {};
  g.S.t = 8 * HOUR; v.snapshot();
  g.S.t = DAY + 7 * HOUR; v.snapshot();
  g.S.npcs.b.alive = false;
  v.propose('rewind', { day: 0, t: 8 * HOUR });
  assert.equal(v.v.need, 1, '4 other members: one yes is enough');
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(v.v, null, 'passed: the host and B');
  assert.equal(g.S.t, 8 * HOUR);
  assert.equal(g.S.npcs.b.alive, true);
});

test('the dawns: the latest whole, the ones before as what changed, every one kept', () => {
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
  assert.equal(st.back.length, 14, 'every dawn since the first, not only the last week');
  assert.deepEqual(V.atDawn(st, 0).idx, day0, 'the first still rebuilds, two weeks on');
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

test('a rewind brings back whoever died or was lost since that dawn, players\' people too', () => {
  const S = world(8 * HOUR);
  S.npcs.clementine = { id: 'clementine', name: 'Clementine', alive: true, place: 'erantel' };
  S.npcs.old = { id: 'old', name: 'Old Fang', alive: false, lairNPC: true, role: 'lair_member', deathT: 2 * HOUR, deathCause: 'Killed defending your lair' };
  const dawn = S.t, past = CS.index(S, []);
  // since: Clementine joined a player's lair and was killed there; a goblin came to the lair and went hungry and left
  S.t = 3 * DAY;
  Object.assign(S.npcs.clementine, { lairNPC: true, guildNPC: true, story: 'clementine', role: 'lair_member', alive: false, deathT: 2 * DAY, deathCause: 'Killed by a vampire in a ball gown' });
  S.flags['clementine.joined'] = 1; S.flags['clementine.dead'] = 1;
  S.npcs.grik = { id: 'grik', name: 'Grik', alive: false, lairNPC: true, role: 'lair_member', deathT: DAY + 5 * HOUR, deathCause: 'Went hungry in your lair, and left' };
  S.npcs.b.alive = false; S.npcs.b.deathT = DAY;
  const T = dup(S);
  CS.applyWhole(T, V.shareOf(V.rewound(CS.index(S, []), past, S.npcs, dawn)));
  assert.equal(T.npcs.clementine.alive, true, 'Clementine lives again');
  assert.equal(T.npcs.clementine.lairNPC, true, 'and is still the player\'s');
  assert.equal(T.npcs.clementine.deathT, undefined);
  assert.equal(T.npcs.clementine.deathCause, undefined);
  assert.equal(T.flags['clementine.dead'], undefined, 'the story no longer has her dead');
  assert.equal(T.flags['clementine.joined'], 1, 'and does not send her out to be met again');
  assert.equal(T.npcs.grik.alive, true, 'one who was lost since is back');
  assert.equal(T.npcs.old.alive, false, 'one dead before that dawn stays dead');
  assert.equal(T.npcs.b.alive, true);
  // (without the dawn's time, as before: the players' people are left as they are)
  const U = dup(S);
  CS.applyWhole(U, V.shareOf(V.rewound(CS.index(S, []), past, S.npcs)));
  assert.equal(U.npcs.clementine.alive, false);
});

test('reviveOwn: your record of your people as gone is let go once the world has them back', () => {
  const S = { made: { a: { gone: 'dead' }, b: { gone: 'left' }, c: { gone: 'dead' }, d: {}, e: { gone: 'dead' } }, npcs: { a: { alive: true }, b: { alive: true }, c: { alive: false }, d: { alive: true } } };
  assert.deepEqual(V.reviveOwn(S), ['a', 'b']);
  assert.equal(S.made.a.gone, undefined);
  assert.equal(S.made.b.gone, undefined);
  assert.equal(S.made.c.gone, 'dead', 'still dead in the world');
  assert.equal(S.made.e.gone, 'dead', 'not in the world at all');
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

test('hosting moves between sessions, not by vote', () => {
  const C = link({ members: ['H', 'B', 'C'], online: ['B', 'C'] }), { v } = voteGame(C);
  assert.match(v.propose('handoff', { key: 'B', name: 'B' }), /Close the session/);
  assert.equal(v.v, null);
});

test('a rewind keeps Hamsuke sworn to the player she serves', () => {
  const now = new Map(Object.entries({ 'npcs|hamsuke|alive': 'true', 'npcs|hamsuke|guildNPC': 'true', 'flags|hamsuke.joined': '1', 'flags|hamsuke.player': '1', 'flags|hamsuke.gone': '1' }).map(([k, v]) => [k.replaceAll('|', CS.SEP), v]));
  const out = V.rewound(now, new Map(), { hamsuke: { guildNPC: true, story: 'hamsuke', alive: true } }, 0);
  assert.ok(out.has('flags' + CS.SEP + 'hamsuke.player') && out.has('flags' + CS.SEP + 'hamsuke.joined'));
  assert.ok(!out.has('flags' + CS.SEP + 'hamsuke.gone'), 'Momon\'s day is still to come');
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
  g.S.eventAsked = { early: 1, raid: DAY + 6 * HOUR }; g.S.eventSkip = { early: 1, raid: DAY + 6 * HOUR };
  v.snapshot();
  g.S.t = DAY + 15 * HOUR;
  const ds = v.dawns();
  assert.deepEqual(ds.map((d) => d.day), [1, 0]);
  v.propose('rewind', { day: 0, t: dawn0 });
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(g.S.t, dawn0, 'the clock goes back');
  assert.equal(g.S.npcs.b.alive, true);
  assert.equal(g.S.arcsDone.raid, undefined);
  assert.deepEqual([g.S.eventAsked, g.S.eventSkip], [{ early: 1 }, { early: 1 }], 'what you said about the days taken back is forgotten');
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

test('the first morning, Day 1, can always be gone back to: built as a new world begins', () => {
  store.clear();
  const C = link({ members: ['H', 'B'], online: ['B'] });
  C.toAll = (m) => C.sent.push(['all', m]);
  const { g, v } = voteGame(C);
  g.coopRebuild = () => {};
  g.startingWorld = () => ({ t: START_TIME, flags: {}, arcsDone: {}, factions: { kingdom: 0 },
    npcs: { a: { id: 'a', name: 'Enri', alive: true, place: 'carne' }, b: { id: 'b', name: 'Brita', alive: true, place: 'erantel' } } });
  // this device first kept the world on Day 4
  g.S.t = 3 * DAY + 8 * HOUR; v.snapshot();
  g.S.t = 3 * DAY + 12 * HOUR;
  g.S.npcs.b.alive = false; g.S.npcs.b.deathT = g.S.t; g.S.arcsDone.raid = 5; g.S.flags['carne.burnt'] = 1;
  const ds = v.dawns();
  assert.deepEqual(ds.map((d) => d.day), [3, 0]);
  assert.ok(ds.at(-1).first && ds.at(-1).t === START_TIME, 'Day 1 at the start of play');
  v.propose('rewind', { day: 0, t: START_TIME });
  C.handlers['w.yes']('B', { id: v.v.id });
  assert.equal(g.S.t, START_TIME, 'the clock goes back to the first morning');
  assert.equal(g.S.npcs.b.alive, true, 'Brita lives again');
  assert.equal(g.S.arcsDone.raid, undefined, 'the story starts over');
  assert.equal(g.S.flags['carne.burnt'], undefined);
  assert.equal(g.S.factions.kingdom, 0, 'your standing as a new arrival\'s');
  assert.deepEqual(g.S.chests.c1.items, ['potion'], 'what players have and took stays');
  assert.deepEqual(v.dawns().map((d) => d.day), [], 'nothing before the first morning');
  // a device without the game's starting world (a test stand-in): only the dawns it kept
  store.clear();
  const v2 = voteGame(link()).v;
  assert.deepEqual(v2.dawns(), []);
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
