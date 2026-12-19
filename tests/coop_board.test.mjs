// The guild's request board in a co-op world (game/game.js ownBoard): not shared with the world (game/coopsync.js),
// each player's game puts up a board of its own every morning at six, for that player's own plate. An Iron plate in
// a world with a Mithril finds Iron work; what one player takes is gone from their board only. Only the game that
// keeps the world's adventurer teams (the host's) lets them take work off a board. A solo game's board is as it was.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const Q = await import('../js/sim/quests.js');
const KT = await import('../js/sim/contracts.js');
const CS = await import('../js/game/coopsync.js');
const { RNG } = await import('../js/core/math.js');

const world = new World({});
const DAY = 86400, HOUR = 3600;
function makeGame(name = 'Host') {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: () => {} }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name, sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  return g;
}
// a member of a co-op world: the host keeps the world, a guest does not (Game.runsWorld)
function member(g, key, guest) { g.coop = { guest: !!guest, host: !guest, meKey: key }; g.S.coop = { id: 'w1', name: 'World', founder: 'host', members: {} }; return g; }
const takeable = (S) => S.board.filter((q) => !q.poster && !q.team && KT.canTake(S, q).ok);
// the morning of a board day (6am), and an hour in it
const dawn = (S, d) => { S.t = d * DAY + 6 * HOUR; };

test('the request board is not part of the shared world', () => {
  assert.equal('board' in CS.SHARED, false);
  const S = { board: [{ id: 'q1', title: 'Rats' }], flags: { a: 1 } };
  assert.ok(![...CS.index(S).keys()].some((k) => k.startsWith('board')), 'nothing of the board is sent');
  // a host's old game that still sent its board: a guest's own is untouched
  const B = { board: [{ id: 'mine' }], flags: {} };
  CS.apply(B, { set: { board: JSON.stringify([{ id: 'host' }]) }, del: [] });
  assert.deepEqual(B.board, [{ id: 'mine' }]);
  CS.applyWhole(B, { set: { board: JSON.stringify([]) }, del: [] });
  assert.deepEqual(B.board, [{ id: 'mine' }]);
});

test('an Iron guest in a Mithril host\'s world gets a board of Iron work', () => {
  const host = member(makeGame('Host'), 'host', false), guest = member(makeGame('Aisha'), 'aisha', true);
  host.S.rank = 'mithril'; guest.S.rank = 'iron';
  for (let d = 1; d <= 12; d++) {
    dawn(host.S, d); dawn(guest.S, d);
    assert.equal(host.ownBoard(), true); assert.equal(guest.ownBoard(), true);
    assert.ok(takeable(guest.S).length >= 5, `day ${d}: Aisha can take ${takeable(guest.S).length}`);
    assert.ok(takeable(host.S).length >= 3, `day ${d}: the host can take ${takeable(host.S).length}`);
  }
});

test('the first board of one\'s own replaces the shared board left in the save', () => {
  const guest = member(makeGame('Aisha'), 'aisha', true), S = guest.S;
  S.rank = 'iron';
  const stale = { id: 'stale', tpl: 'x', title: 'A Mithril job', rank: 'mithril', state: 'board', deadline: 99 * DAY, reward: {} };
  S.board = [stale]; S.coopRanks = { host: 'mithril', aisha: 'iron' }; S.boardFor = ['mithril', 'iron'];
  dawn(S, 3);
  guest.ownBoard();
  assert.ok(!S.board.includes(stale), 'the host\'s board is down');
  assert.equal(S.coopRanks, undefined); assert.equal(S.boardFor, undefined);
  assert.ok(takeable(S).length >= 5);
});

test('one board a day, put up at six; what you take stays taken until the next', () => {
  const g = member(makeGame('Aisha'), 'aisha', true), S = g.S;
  S.rank = 'iron';
  S.t = 4 * DAY + 10 * HOUR;
  assert.equal(g.ownBoard(), true);
  const q = takeable(S)[0];
  g.acceptQuest(q);
  assert.ok(!S.board.includes(q));
  const n = S.board.length;
  S.t = 4 * DAY + 23 * HOUR; assert.equal(g.ownBoard(), false, 'not again the same day');
  S.t = 5 * DAY + 5 * HOUR; assert.equal(g.ownBoard(), false, 'still the same board before six');
  assert.equal(S.board.length, n);
  S.t = 5 * DAY + 6 * HOUR; assert.equal(g.ownBoard(), true, 'a new board at six');
});

test('a guest\'s board leaves the world\'s teams alone; the host\'s may send them out', () => {
  const guest = member(makeGame('Aisha'), 'aisha', true), S = guest.S;
  S.rank = 'iron';
  dawn(S, 1); guest.ownBoard();
  for (let d = 2; d < 20; d++) {
    const before = JSON.stringify(S.teams), log = S.takenLog.length;
    dawn(S, d); guest.ownBoard();
    assert.equal(JSON.stringify(S.teams), before, `day ${d}: no team taken out`);
    assert.equal(S.takenLog.length, log);
  }
  // the option itself: a refresh with teams draws the same way as before, without it nobody takes work
  const T = { board: [], quests: [], questsDone: [], flags: {}, rank: 'gold', teams: { t1: { name: 'Team', alive: true, status: 'town', rank: 'adamantite', fame: 0 } }, takenLog: [], npcs: {} };
  Q.refreshBoard(T, DAY, 5);
  const U = structuredClone(T);
  Q.refreshBoard(U, 2 * DAY + 1, 6, { teams: false });
  assert.equal(U.teams.t1.status, 'town');
  assert.equal(U.takenLog.length, 0);
  void RNG;
});

test('two members at the same plate get boards of their own', () => {
  const a = member(makeGame('Aisha'), 'aisha', true), b = member(makeGame('Mihee'), 'mihee', true);
  a.S.rank = b.S.rank = 'silver';
  let same = 0;
  for (let d = 1; d <= 6; d++) {
    dawn(a.S, d); dawn(b.S, d); a.ownBoard(); b.ownBoard();
    const ka = a.S.board.map((q) => q.title).sort().join('|'), kb = b.S.board.map((q) => q.title).sort().join('|');
    if (ka === kb) same++;
  }
  assert.ok(same < 6, 'not the same board every day');
});

test('the hour drives it: worldHourly(6) leaves a co-op board to ownBoard, and still does a solo game\'s', () => {
  const solo = makeGame('Solo'), SS = solo.S;
  SS.rank = 'iron'; SS.board = [];
  dawn(SS, 2); solo.worldHourly(6);
  assert.ok(SS.board.length > 0, 'a solo game\'s board goes up at six');
  const host = member(makeGame('Host'), 'host', false), H = host.S;
  H.rank = 'mithril'; H.board = []; H.boardOwn = 1; H.boardDay = 1;
  dawn(H, 2); host.worldHourly(6);
  assert.equal(H.board.filter((q) => !q.team).length, 0, 'the world tick does not put up a co-op board');
  host.hourly(6);
  assert.equal(H.boardDay, 2, 'the hour puts up the host\'s own');
  assert.ok(takeable(H).length > 0);
});

test('a solo game\'s board is drawn as it always was', () => {
  const mk = () => ({ board: [], quests: [], questsDone: [], flags: {}, rank: 'gold', teams: { t1: { name: 'Team', alive: true, status: 'town', rank: 'adamantite', fame: 0 } }, takenLog: [], npcs: {} });
  const A = mk(), B = mk();
  for (let d = 1; d < 8; d++) { Q.refreshBoard(A, d * DAY, d * 31 + 7); Q.refreshBoard(B, d * DAY, d * 31 + 7, {}); }
  assert.deepEqual(A.board.map((q) => q.title), B.board.map((q) => q.title));
  assert.equal(JSON.stringify(A.teams), JSON.stringify(B.teams));
});
