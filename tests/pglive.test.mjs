// The Ranked Ladder's live matches (js/game/pglive.js), end to end against the save program (server/worker.js) with
// GitHub stood in for by files in memory: the house's challenges run on a clock, everyone of the world sees them on the
// list, a watcher sits down at the turn a match stands at and sees the very same fight, and only its end reaches the ladder.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { pgHand, pgLive, pgOwed, pgDue, pgHour, PG_STEP, PG_TTL, PG_START } from '../server/worker.js';
import { RelayBackend } from '../js/game/account.js';
import { ProvingWorlds, houseOf, sideUnits, PG_MID } from '../js/game/pground.js';
import { LIVE_LEAD, LIVE_TURN } from '../js/game/pglive.js';
import * as ARN from '../js/rpg/arena.js';
import { whyEmpty } from '../js/game/pghouse.js';
import { battleHash } from '../js/game/coopbattle.js';
import { newCharacter } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';

const files = new Map(); let nSha = 0;
globalThis.fetch = async (url, o = {}) => {
  const path = new URL(url).pathname.replace(/^\/repos\/[^/]+\/[^/]+/, ''), method = o.method || 'GET';
  const res = (s, b, raw) => new Response(raw ? b : JSON.stringify(b), { status: s });
  if (path.startsWith('/git/')) return res(200, {});
  const p = decodeURIComponent(path.replace('/contents/', '')), f = files.get(p);
  if (method === 'GET') return !f ? res(404, {}) : /raw/.test(o.headers?.accept || '') ? res(200, f.text, true) : res(200, { sha: f.sha, content: Buffer.from(f.text).toString('base64') });
  if (method === 'DELETE') { files.delete(p); return res(200, {}); }
  const body = JSON.parse(o.body);
  if (f ? body.sha !== f.sha : body.sha) return res(f ? 409 : 422, {});
  files.set(p, { text: Buffer.from(body.content, 'base64').toString(), sha: 's' + (++nSha) });
  return res(200, { content: { sha: 's' + nSha } });
};
const LAD = 'pg/w/c~livetest01/ladder.json', lad = () => JSON.parse(files.get(LAD).text);
const env = { GITHUB_TOKEN: 't', SESSION_SECRET: 'x' };
const hero = (name, isPlayer) => { const c = newCharacter({ name, race: 'human', cls: 'jb_swordsman', equip: startingKit('human', 'jb_swordsman').equip, attrs: { str: 16, dex: 13, con: 13, int: 10, wis: 10, cha: 10 } }); c.tactic = 'auto'; if (isPlayer) c.isPlayer = true; return c; };
async function player(name) {
  const b = new RelayBackend('https://w.example', (url, o) => worker.fetch(new Request(url, o), env)), a = await b.create(name, 'pass');
  b.setAuth(a.auth);
  const me = hero(name, true), S = { player: me, party: [], companions: {}, made: {}, npcs: {}, coin: 0, inv: [], arenas: {}, flags: {}, created: 1, coop: { id: 'livetest01' } };
  const g = { S, mode: 'explore', cloud: { backend: b, account: { key: a.key, name: a.name, kind: 'relay' } }, partyChars: () => [me], journal() {}, autosave: () => true, shown: null, spectateBout(id, A, B, o) { this.shown = o; } };
  g.pg = new ProvingWorlds(g);
  g.pg.live.want = 2;
  return g;
}
const settle = async (g) => { while (g.pg.busy || g.pg.live.busy || g.pg.live.sitting || [...g.pg.live.on.values()].some((m) => !m.res && !m.void)) await new Promise((r) => setTimeout(r, 5)); };
const realNow = Date.now, realRnd = Math.random;
let ahead = 0;
Date.now = () => realNow() + ahead;
let A, B;

test('the house\'s challenges become live matches: on the list, on a clock, nothing on the ladder yet', async () => {
  A = await player('Alda');
  await A.pg.refresh(); await A.pg.house(true);
  await A.pg.look();
  assert.ok(A.pg.st.house, A.pg.err || 'the house\'s teams are on the ladder');
  assert.deepEqual(A.pg.st.live, [], 'nothing is on before a game asks');
  Math.random = () => 0; // (the same pairings every time: teams of low level)
  try { await A.pg.live.tick(); } finally { Math.random = realRnd; }
  await settle(A);
  const list = A.pg.live.list();
  assert.equal(list.length, 2);
  assert.equal(new Set(list.flatMap((m) => [m.A.key, m.B.key])).size, 4, 'four teams: none in two matches at once');
  for (const m of list) {
    assert.equal(A.pg.live.turnOf(m), 0, 'its teams are walking out');
    assert.ok(m.res.turns > 0 && m.A.name && m.B.name && m.A.sum.length, 'fought already, unseen, by the thread');
    assert.equal(A.pg.live.of(m.A.key), m);
  }
  assert.ok(!Object.values(lad().rows).some((r) => r.w || r.l), 'no result has reached the ladder');
  assert.equal(Object.keys(lad().chores).length, 2);
});

test('another player of the world sees the same matches, and sits down at the very same fight', async () => {
  B = await player('Bera');
  await B.pg.look();
  const mine = A.pg.live.list(), theirs = B.pg.live;
  theirs.w = A.pg.live.w; // (its first tick, without asking for matches of its own)
  assert.deepEqual(theirs.list().map((m) => m.id).sort(), mine.map((m) => m.id).sort());
  const m = mine.reduce((x, y) => (y.res.turns < x.res.turns ? y : x)), k = Math.floor(m.res.turns / 2);
  ahead += m.at + LIVE_LEAD + k * LIVE_TURN + 400 - Date.now();
  await theirs.watch(m.id, 'arwintar');
  assert.equal(B.pg.err, '');
  await A.pg.live.watch(m.id, 'arwintar');
  assert.equal(A.pg.err, '');
  const a = A.shown, b = B.shown;
  assert.ok(Math.abs(b.battle.turn - k) <= 1, `at turn ${b.battle.turn} of ${m.res.turns}, by the clock ${k}`);
  assert.equal(a.battle.turn, b.battle.turn);
  assert.equal(battleHash(a.battle), battleHash(b.battle), 'the same battle on both games');
  assert.equal(b.live.over(), false, 'it is not over, so it can\'t be skipped');
  // seen on from there, on a floor somewhere else, it ends as it was fought unseen, to the turn
  for (const o of [a, b]) { ARN.moveFloor(o.battle, { x: 120, y: 31, z: -40 }); while (ARN.fightOn(o.battle, o.battle.turn + 1, m.res.n)); assert.equal(o.battle.turn, m.res.turns); }
  const whole = ARN.fightOut(ARN.boutStart(PG_MID, sideUnits(A, m.a, 'pga', 'ally'), sideUnits(A, m.b, 'pgb', 'enemy'), { seed: m.seed, noSteal: true }));
  assert.equal(whole.turns, m.res.turns); assert.equal(whole.winner, m.res.winner);
  // while it is being watched its result waits, though its time has run out
  ahead += m.res.turns * LIVE_TURN;
  await A.pg.live.tick(); await settle(A);
  assert.ok(lad().chores[m.id], 'not told to the ladder with someone in the stands');
  b.onDone({ winner: m.res.winner, turn: m.res.turns, rounds: m.res.rounds });
  a.onDone({ winner: m.res.winner, turn: m.res.turns, rounds: m.res.rounds });
  A.pg.live.want = 0;
  while (lad().chores[m.id]) { await A.pg.live.tick(); await settle(A); }
  const L = lad(), won = m.res.winner === 'a';
  assert.equal(L.rows[m.A.key].hist[0].won, won, 'the ladder has it as it was seen');
  assert.equal(L.rows[m.B.key].hist[0].won, !won);
  assert.ok(A.pg.live.done.some((d) => d.id === m.id && d.won === won), 'and it is among those just finished');
  assert.ok(!A.pg.live.list().some((x) => x.id === m.id));
});

test('a match goes on where its clock stands when its game is loaded again; one that is over can\'t be watched', async () => {
  const left = A.pg.live.list()[0] || null;
  if (!left) { A.pg.live.want = 1; A.pg.live.askAt = 0; Math.random = () => 0; try { await A.pg.live.tick(); } finally { Math.random = realRnd; } await settle(A); }
  const m = A.pg.live.list()[0];
  assert.ok(m, 'one is on');
  A.pg.live.on.clear(); A.pg.live.w = null; A.pg.live.want = 0; // the page reloaded
  await A.pg.live.tick(); await settle(A);
  const again = A.pg.live.on.get(m.id);
  assert.ok(again && again.at === m.at && again.seed === m.seed, 'taken up again');
  assert.equal(again.res.turns, m.res.turns, 'the same fight');
  ahead += (again.res.turns + 1) * LIVE_TURN + LIVE_LEAD;
  await A.pg.live.watch(m.id, 'arwintar');
  assert.match(A.pg.err, /just ended/);
  A.pg.live.sentAt = 0;
  await A.pg.live.tick(); await settle(A);
  B.shown = null;
  await B.pg.live.watch(m.id, 'arwintar');
  assert.equal(B.shown, null);
  assert.match(B.pg.err, /over|ended/);
});

test('a team the story has not made yet sits out, and someone not in their team in this world is not sent out with it', async () => {
  // Enri's goblins, before the horn is blown: not there; and once they are, all four of them are
  const L = lad(), L0 = { hour: L.hour, rows: Object.fromEntries(Object.entries(L.rows).map(([k, r]) => [k, { ...r }])), chores: {} };
  assert.ok(A.pg.storyNow().skip.includes('goblin_troop'));
  for (let i = 0; i < 6; i++) { L0.chores = {}; assert.ok(pgHand(L0, 'me', 8, Date.now(), Math.random, false, A.pg.storyNow()).every((c) => c.a !== 'h~goblin_troop' && c.b !== 'h~goblin_troop')); }
  assert.equal(houseOf(A, { house: 'goblin_troop', with: [] }).chars.length, 4);
  // Hamsuke in your service: the match carries it, so every game sends out the same team
  A.S.companions.hamsuke = { name: 'Hamsuke' };
  const now = A.pg.storyNow(); delete A.S.companions.hamsuke;
  assert.ok(now.with.includes('hamsuke'));
  L0.chores = {}; const c = pgHand(L0, 'me', 1, Date.now(), () => 0, false, { w: now.with })[0];
  assert.deepEqual(c.w, now.with); assert.deepEqual(pgLive(L0, 'you', c.at)[0].w, now.with);
  const names = (w) => { const T = houseOf(B, { house: 'darkness', with: w }); return [...T.chars, ...T.mons].map((x) => x.name); };
  assert.ok(names([]).includes('Hamsuke') && !names(c.w).includes('Hamsuke'));
});

test('a guest\'s party is not sent out while the guest is with you, or with another player of your world', async () => {
  const D = await player('Dora'), P = D.pg, asked = [], req = P.req.bind(P);
  P.req = (m, p, b) => { if (p === '/pg/chores') asked.push(b); return req(m, p, b); };
  await P.look();
  D.S.companions.rudeus = { name: 'Rudeus' };
  D.S.npcs.rimuru = { alive: true, inParty: true, fellow: 'someone' };
  D.S.npcs.frieren = { alive: true, inParty: false, fellow: undefined };
  const L = lad(); L.chores = {}; for (const r of Object.values(L.rows)) if (r.house) { delete r.hh; r.hc = 0; } files.set(LAD, { text: JSON.stringify(L), sha: 'x' + (++nSha) });
  P.live.want = 8; P.live.askAt = 0; await P.live.tick();
  assert.ok(asked.length, 'it asked for matches');
  for (const id of ['rudeus', 'rimuru']) assert.ok(asked.every((b) => b.skip.includes(id + '_party')), `${id}'s party left out of what is asked for`);
  assert.ok(asked.every((b) => !b.skip.includes('frieren_party')), 'one who travels alone still leads a party');
  await settle(D);
  assert.ok(P.live.list().every((m) => ![m.A.key, m.B.key].some((k) => k === 'h~rudeus_party' || k === 'h~rimuru_party')));
  assert.match(whyEmpty(D.S, 'rudeus_party'), /Rudeus.* is with you/); assert.match(whyEmpty(D.S, 'rimuru_party'), /Rimuru.* is with another player/); assert.equal(whyEmpty(D.S, 'frieren_party'), '');
  // someone who joins you while their team is fighting: the match is off your list at once, called off, and rates nobody
  const m = P.live.list()[0], real = m.A.key, r0 = lad().rows[real].r;
  P.live.want = 0;
  m.A.key = 'h~rudeus_party';
  assert.ok(!P.live.list().includes(m));
  P.live.sentAt = 0; await P.live.tick(); await settle(D);
  assert.ok(!P.live.on.has(m.id) && !lad().chores[m.id], 'called off');
  assert.equal(lad().rows[real].r, r0, 'and rates nobody');
  for (const x of P.live.on.values()) x.void = true;
  P.live.sentAt = 0; await P.live.tick();
});

test('a challenge to a player\'s defence is live as well, first on that player\'s list, against the four put up', async () => {
  const C = await player('Cela');
  for (const id of ['f1', 'f2', 'f3']) C.S.companions[id] = { ...hero('Cela\'s ' + id), id };
  C.S.party = ['f1', 'f2', 'f3']; C.S.made = {};
  await C.pg.enter(['player', 'f1', 'f2', 'f3']);
  assert.equal(C.pg.err, '');
  // only one house team left on the ladder, so it is the defence it challenges
  const L = lad(); L.chores = {}; let one = null;
  for (const [k, r] of Object.entries(L.rows)) if (r.house) { r.owe = 0; if (!one && k === 'h~g01') one = k; else r.out = true; }
  L.rows[one].hc = 0; files.set(LAD, { ...files.get(LAD), text: JSON.stringify(L) });
  C.pg.live.want = 1;
  await C.pg.live.tick(); await settle(C);
  const m = C.pg.live.list()[0];
  assert.ok(m, C.pg.err || 'a match is on');
  assert.equal(m.B.key, C.pg.st.me.key); assert.equal(m.A.key, one);
  assert.equal(m.B.sum.length, 4);
  ahead += LIVE_LEAD + PG_STEP + 2 * LIVE_TURN;
  await A.pg.look();
  const other = A.pg.live.list().find((x) => x.id === m.id);
  assert.ok(other, 'and on everyone else\'s');
  await A.pg.live.watch(m.id, 'arwintar'); await C.pg.live.watch(m.id, 'arwintar');
  assert.equal(A.pg.err + C.pg.err, '');
  assert.equal(battleHash(A.shown.battle), battleHash(C.shown.battle));
  assert.ok(C.shown.nameB.endsWith('\'s defence'));
  C.shown.onDone({ left: true, turn: C.shown.battle.turn }); A.shown.onDone({ left: true, turn: A.shown.battle.turn });
});

test('the save program: what is owed is handed out to be fought at once and never listed; a match given up on leaves the list', () => {
  const t = 1790000000000, row = (r, o = {}) => ({ name: 'T', lvl: 5, r, w: 0, l: 0, hist: [], at: 1, house: 1, sum: [], ...o });
  const L = { hour: pgHour(t), rows: Object.fromEntries([...Array(8)].map((_, i) => [`h~g0${i}`, row(PG_START + i, i < 2 ? { owe: 2 } : {})])), chores: {} };
  const due = pgDue(L, t), owed = pgHand(L, 'me', 8, t, () => 0, true);
  assert.equal(pgOwed(L, t), 4); assert.ok(due > 4);
  assert.deepEqual(owed.map((c) => c.a).sort(), ['h~g00', 'h~g01']);
  assert.deepEqual(pgLive(L, 'me', t), []);
  const live = pgHand(L, 'me', 8, t, () => 0);
  assert.ok(live.length >= 2);
  live.forEach((c, i) => assert.equal(c.at, t + i * PG_STEP));
  assert.equal(new Set(live.flatMap((c) => [c.a, c.b])).size, live.length * 2);
  const seen = pgLive(L, 'you', t + 1000);
  assert.equal(seen.length, live.length); assert.ok(seen.every((x) => !x.mine && x.a.name && x.b.name));
  assert.ok(pgLive(L, 'me', t + 1000).every((x) => x.mine));
  assert.deepEqual(pgLive(L, 'me', t + PG_TTL + 8 * PG_STEP), []);
});
