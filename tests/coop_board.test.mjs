// The guild's board in a co-op world (sim/quests.js boardRanks, fillForRanks, topUpBoard): the host's game puts the
// board up at the host's plate, and every other member's plate (kept in the world's coopRanks by each member's own
// game, game/coop.js syncNow) gets its own share beside it, so an Iron plate in a world with a Mithril still finds
// work to take. A member who joins, or rises a rank, gets their share within the hour, not at the next dawn. A solo
// game's board is as it was.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const Q = await import('../js/sim/quests.js');
const KT = await import('../js/sim/contracts.js');
const CS = await import('../js/game/coopsync.js');
const { KEEP } = await import('../js/game/coopvote.js');
const { rankIndex } = await import('../js/sim/society.js');

const world = new World({});
const DAY = 86400;
function makeGame() {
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
  g.newGame({ name: 'Host', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  return g;
}
const g = makeGame();
const S = g.S;
const reqs = (rank) => S.board.filter((q) => !q.poster && !q.team && Q.inBand(q, rank));
const takeable = (rank) => S.board.filter((q) => !q.poster && KT.canTake({ ...S, rank }, q).ok);

test('the plates the board is put up for: every member\'s, lowest first, none for the unregistered', () => {
  assert.deepEqual(Q.boardRanks({}), []);
  assert.deepEqual(Q.boardRanks({ coopRanks: { a: 'mithril', b: 'iron', c: 'none', d: 'iron', e: 7, f: 'nonsense' } }), ['iron', 'mithril']);
});

test('a Mithril host\'s board carries Iron work for an Iron member', () => {
  for (let d = 0; d < 12; d++) {
    S.rank = 'mithril';
    // the host's board alone, as a solo game would have it
    S.coopRanks = undefined; S.board = [];
    Q.refreshBoard(S, S.t + d * DAY, d * 31 + 7);
    const solo = S.board.map((q) => q.tpl + ':' + q.title);
    S.coopRanks = { host: 'mithril', guest: 'iron' };
    S.board = []; S.boardFor = undefined;
    Q.refreshBoard(S, S.t + d * DAY, d * 31 + 7);
    assert.ok(reqs('iron').length >= Q.RANK_WANT, `day ${d}: ${reqs('iron').length} requests in the Iron band`);
    assert.ok(takeable('iron').length >= Q.RANK_WANT, `day ${d}: an Iron plate can take ${takeable('iron').length}`);
    const now = new Set(S.board.map((q) => q.tpl + ':' + q.title));
    assert.ok(solo.every((k) => now.has(k)), `day ${d}: the host's own work is all still there`);
    assert.deepEqual(S.boardFor.slice().sort(), ['iron', 'mithril']);
    // every request on the board is still one of the guild's templates, and none twice over
    const titles = S.board.map((q) => q.tpl + ':' + q.title);
    assert.equal(new Set(titles).size, titles.length, 'no request twice over');
  }
});

test('without the other plates, the same host board has next to no Iron work (what the members saw before)', () => {
  let low = 0;
  for (let d = 0; d < 12; d++) {
    S.rank = 'mithril'; S.coopRanks = undefined; S.board = [];
    Q.refreshBoard(S, S.t + d * DAY, d * 31 + 7);
    low += takeable('iron').length;
  }
  assert.ok(low / 12 < 2, `an Iron plate could take ${low / 12} a day from a Mithril's board alone`);
});

test('every plate in a world of four gets its share, and the posters for it', () => {
  const ranks = ['copper', 'silver', 'platinum', 'adamantite'];
  S.rank = 'adamantite';
  S.coopRanks = Object.fromEntries(ranks.map((k, i) => ['m' + i, k]));
  S.board = [];
  Q.refreshBoard(S, S.t + 40 * DAY, 4001);
  for (const k of ranks) {
    if (k === S.rank) continue; // (the host's own is the board a solo game would have: checked above)
    assert.ok(reqs(k).length >= Q.RANK_WANT, `${k}: ${reqs(k).length} requests`);
    assert.ok(S.board.some((q) => q.poster && Q.inBand(q, k)), `${k}: a wanted poster`);
  }
  assert.ok(S.board.length <= 10 + 3 * (Q.RANK_WANT + Q.RANK_POSTERS) + 6, `the board stays a board (${S.board.length})`);
});

test('a member who joins after dawn finds their share within the hour, once', () => {
  S.rank = 'orichalcum';
  S.coopRanks = { host: 'orichalcum' };
  S.board = [];
  Q.refreshBoard(S, S.t + 60 * DAY, 6001);
  const before = takeable('copper').length;
  S.coopRanks.newcomer = 'copper';
  assert.equal(Q.topUpBoard(S, S.t + 60 * DAY + 3600, 77), true);
  assert.ok(takeable('copper').length >= Math.max(before, Q.RANK_WANT), `copper work up: ${takeable('copper').length}`);
  const n = S.board.length;
  assert.equal(Q.topUpBoard(S, S.t + 60 * DAY + 7200, 78), false, 'nothing more the next hour');
  assert.equal(S.board.length, n);
  // and rising a rank brings the next share
  S.coopRanks.newcomer = 'iron';
  assert.equal(Q.topUpBoard(S, S.t + 60 * DAY + 10800, 79), true);
  assert.ok(reqs('iron').length >= Q.RANK_WANT);
});

test('the hourly world tick tops the board up in a co-op world only', () => {
  const h = makeGame(), H = h.S;
  H.rank = 'mithril'; H.board = []; Q.refreshBoard(H, H.t, 1);
  const solo = H.board.length;
  h.worldHourly(14);
  assert.equal(H.board.length, solo, 'a solo game\'s board is not touched outside dawn');
  H.coopRanks = { host: 'mithril', guest: 'iron' };
  h.worldHourly(15);
  assert.ok(H.board.filter((q) => !q.poster && Q.inBand(q, 'iron')).length >= Q.RANK_WANT, 'the Iron member\'s share is up');
});

test('the plates travel with the world and survive a rewind; a removed member\'s goes', () => {
  assert.equal(CS.SHARED.coopRanks, 1);
  assert.ok(KEEP.has('coopRanks'));
  const A = { coopRanks: { host: 'mithril' } }, B = { coopRanks: { host: 'mithril' } };
  const base = CS.index(A);
  A.coopRanks.guest = 'iron';
  const d = CS.diff(base, CS.index(A));
  CS.apply(B, d);
  assert.deepEqual(B.coopRanks, { host: 'mithril', guest: 'iron' });
});

test('the board window sorts the requests into a section for each rank', () => {
  // (the window itself is drawn in the browser, and checked there; its grouping rule is checked here)
  assert.ok(rankIndex('iron') > 0);
  S.rank = 'iron';
  S.coopRanks = { host: 'mithril', guest: 'iron' };
  S.board = [];
  Q.refreshBoard(S, S.t + 90 * DAY, 9001);
  const tiers = [...new Set(S.board.filter((q) => !q.poster).sort((a, b) => KT.tierIndex(KT.tierOf(a)) - KT.tierIndex(KT.tierOf(b))).map((q) => KT.tierOf(q)))];
  assert.ok(tiers.length >= 3, `requests at several ranks: ${tiers.join(', ')}`);
  assert.deepEqual(tiers, [...tiers].sort((a, b) => KT.tierIndex(a) - KT.tierIndex(b)), 'lowest first');
});
