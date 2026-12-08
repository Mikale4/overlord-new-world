// Clearing a place before taking the contract for it (sim/quests.js locEmpty, syncClearQuests, clearPaidFor;
// game/game.js acceptQuest, completeQuest, loadState): the guild pays for it when you report, once per clearing, and
// the board offers no second contract for a place already cleared and paid for until its people are back. An exam's
// beast killed before you sat the exam counts (syncExamKills). A place whose story leader is gone for good is cleared
// by beating the rest (locGroupsLeft).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const Q = await import('../js/sim/quests.js');
const { RNG } = await import('../js/core/math.js');

const DAY = 86400;
const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
const TPL = (k) => Q.BOARD_TEMPLATES.find((t) => t.k === k);
const contract = (g, k) => { const q = Q.makeQuestFromTemplate(TPL(k), new RNG(5), g.S.t); g.S.board.push(q); return q; };
const text = (g, q) => Q.questProgressText(q, g.questCtx());

test('the mine cleared before you took the contract: report it and be paid, once', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'gold'; // the mine is gold-plate work: the board offers it most to gold plates
  g.locationCleared('mine'); // the troll and the ogres, beaten on your own account
  S.t += 2 * DAY;
  const q = contract(g, 'mine');
  g.acceptQuest(q);
  assert.equal(q.progress, 1);
  assert.ok(Q.questReady(q, g.questCtx()), 'ready to report');
  assert.equal(text(g, q), 'Cleared — report to the guild');
  assert.ok(S.journal.some((j) => /already cleared the Old Iron Mine/.test(j.text)));
  const coin = S.coin;
  g.completeQuest(q);
  assert.equal(S.coin, coin + q.reward.coin, 'paid for it');
  assert.equal(S.clearPaid.mine, S.cleared.mine);
  // that clearing is paid for: no second contract for it while the mine stands empty
  for (let seed = 1; seed <= 40; seed++) { S.board = []; Q.refreshBoard(S, S.t, seed); assert.ok(!S.board.some((x) => x.target?.loc === 'mine'), `seed ${seed}`); }
  const again = contract(g, 'mine');
  g.acceptQuest(again);
  assert.equal(again.progress, 0, 'not paid twice for the same clearing');
  // the ogres and the troll come back after twenty days: it is a contract like any other again
  S.t = S.cleared.mine + 21 * DAY;
  let seen = false;
  for (let seed = 1; seed <= 60 && !seen; seed++) { S.board = []; S.quests = []; Q.refreshBoard(S, S.t, seed); seen = S.board.some((x) => x.target?.loc === 'mine'); }
  assert.ok(seen, 'offered again once the mine is held again');
  const later = contract(g, 'mine');
  g.acceptQuest(later);
  assert.equal(later.progress, 0);
  assert.match(text(g, later), /^Clear the Old Iron Mine$/);
});

test('the goblin camp too, and a save with the contract already taken counts it on load', () => {
  const g = makeGame(), S = g.S;
  const q = contract(g, 'goblin_camp');
  g.acceptQuest(q);
  assert.equal(q.progress, 0, 'the camp is still there');
  // the save from before this was fixed: the camp cleared first, the contract taken after, and nothing counted
  S.cleared.goblincamp = S.t - DAY;
  q.progress = 0;
  Q.syncClearQuests(S, S.t);
  assert.equal(q.progress, 1, 'counted');
  assert.ok(Q.questReady(q, g.questCtx()));
});

test('half done: the quest says how many groups are still there, and the rest are fought as before', () => {
  const g = makeGame(), S = g.S;
  S.locKilled.mine = [2]; // only the troll, deep in the mine
  const q = contract(g, 'mine');
  g.acceptQuest(q);
  assert.equal(q.progress, 0);
  assert.equal(text(g, q), 'Clear the Old Iron Mine (2 of 3 groups left)');
  assert.equal(Q.locGroupsLeft(S, 'mine'), 2);
});

test('a group whose leader is gone for good does not stand between you and a place cleared', () => {
  const g = makeGame(), S = g.S;
  S.flags['brain.joined'] = 1; // Brain Unglaus with you, not in the Hillside Cave
  S.locKilled.hideout = [0, 1];
  assert.equal(Q.locGroupsLeft(S, 'hideout'), 1, 'the captain\'s group');
  S.locKilled.hideout.push(2);
  assert.equal(Q.locGroupsLeft(S, 'hideout'), 0, 'cleared: Brain\'s group is not waiting there');
});

test('the Platinum exam: a troll you killed before you sat it counts', () => {
  const g = makeGame(), S = g.S;
  const E = Q.EXAMS.exam_platinum;
  const exam = () => ({ ...E, target: { ...E.target }, id: 'exam_platinum', pid: 'exam_platinum', state: 'active', progress: 0, posted: S.t, giver: 'guild' });
  let q = exam();
  g.acceptQuest(q);
  assert.equal(q.progress, 0, 'no troll yet');
  S.quests = [];
  S.slain = { troll: 1 };
  q = exam();
  g.acceptQuest(q);
  assert.ok(Q.questReady(q, g.questCtx()), 'passed: report it');
  assert.ok(S.journal.some((j) => /already done what it asks/.test(j.text)));
});

test('a board quest to kill wolves does not count wolves you killed before it', () => {
  const g = makeGame(), S = g.S;
  S.slain = { wolf: 9 };
  const q = contract(g, 'wolf_cull');
  g.acceptQuest(q);
  assert.equal(q.progress, 0);
});
