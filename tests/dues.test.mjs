// Quests that are late fail (#433; sim/dues.js, game/game.js checkDeadlines and failQuest): "They should fail. You lose
// favor with the tomb when you fail their errands." To the end of the day it is due on; what was done in time waits;
// the days start when it is taken; a save from before gets its days again, once; time away from a shared world is
// given back; and it is said beforehand.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const Q = await import('../js/sim/quests.js');
const DU = await import('../js/sim/dues.js');
const NZ = await import('../js/rpg/nazarick.js');
const CH = await import('../js/rpg/character.js');
const { RNG } = await import('../js/core/math.js');
const { DAY, HOUR, dayOf } = await import('../js/sim/time.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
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
const post = (g, k, seed = 5) => { const q = Q.makeQuestFromTemplate(TPL(k), new RNG(seed), g.S.t); assert.ok(q, k); g.S.board.push(q); return q; };
const said = (g, re) => g.S.journal.some((j) => re.test(j.text));
const until = (g, t) => { for (; g.S.t < t; g.S.t += HOUR) g.checkDeadlines(); g.S.t = t; g.checkDeadlines(); };

test('a guild request fails at the end of the day it is due on, and says so the day before and on the day', () => {
  const g = makeGame(), S = g.S;
  const q = post(g, 'wolf_cull'), days = q.days || 6;
  S.t += 3 * DAY; // it hung there for three days
  g.acceptQuest(q);
  assert.equal(q.deadline, S.t + days * DAY, 'its days start when it is taken');
  const end = (dayOf(q.deadline) + 1) * DAY, rep = S.factions.guild || 0;
  assert.equal(DU.dueEnd(q), end);
  until(g, (dayOf(q.deadline) - 1) * DAY - HOUR);
  assert.ok(!said(g, /Due tomorrow/), 'nothing said two days before');
  until(g, q.deadline);
  assert.equal(S.journal.filter((j) => /Due tomorrow: "/.test(j.text)).length, 1, 'once the day before');
  assert.equal(S.journal.filter((j) => /Due today: ".*It fails at midnight\. \(−2 standing with the Adventurers' Guild if it fails\.\)/.test(j.text)).length, 1, 'once on the day');
  until(g, end - 60);
  assert.ok(S.quests.includes(q), 'good until the day is out');
  until(g, end);
  assert.ok(!S.quests.includes(q));
  assert.equal(q.state, 'failed');
  assert.equal(S.factions.guild || 0, rep - 2);
  assert.ok(said(g, /Quest failed: .*It was not done in time\. \(−2 standing with the Adventurers' Guild\.\)/));
  assert.ok(g.toasts.some((t) => /Quest failed/.test(t)), 'and shown on the screen');
});

test('what is done in time waits to be reported, however late', () => {
  const g = makeGame(), S = g.S, q = post(g, 'wolf_cull');
  g.acceptQuest(q);
  q.progress = q.target.n;
  assert.ok(Q.questReady(q, g.questCtx()));
  assert.equal(DU.dueText(q, q.deadline + 5 * DAY, true), 'done in time');
  until(g, S.t + 30 * DAY);
  assert.ok(S.quests.includes(q));
  assert.ok(!said(g, /Due today|Due tomorrow|Quest failed/));
  g.completeQuest(q);
  assert.equal(q.state, 'done');
});

test('a parcel not delivered goes back to whoever sent it', () => {
  const g = makeGame(), S = g.S, q = post(g, 'deliver_carne');
  g.acceptQuest(q);
  const [id, n] = q.give[0];
  assert.equal(CH.invCount(S.inv, id), n);
  until(g, DU.dueEnd(q));
  assert.equal(CH.invCount(S.inv, id), 0);
  assert.ok(said(g, /What you were given for it goes back/));
});

test('the Tomb: a late order costs 12 favour and counts as one of three; a late errand, what it would have earned', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  N.stance = 'servant'; N.favor = 40;
  const q = NZ.orderFor(S, S.t, 10);
  assert.match(DU.failCost(S, q), /^−12 favour with the Tomb, and the first of the three failed orders you are allowed$/);
  g.acceptQuest(q);
  until(g, DU.dueEnd(q));
  assert.equal(N.favor, 28); assert.equal(N.failed, 1);
  const e = { id: 'errand_x_1', kind: 'errand', errand: 'count', title: 'An errand', giver: 'tomb', giverName: 'the Sexton', desc: '', target: { who: 'sexton', floor: 'f1' }, deadline: S.t + 3 * DAY, reward: { favor: 5, coin: 0 }, progress: 0, state: 'offered' };
  g.acceptQuest(e);
  assert.equal(e.deadline, S.t + 3 * DAY, 'only the guild\'s start from the taking');
  until(g, DU.dueEnd(e));
  assert.equal(N.favor, 23);
  assert.ok(said(g, /Quest failed: An errand\. .*\(−5 favour with the Tomb\.\)/) && said(g, /^The Sexton will hear of it\.$/));
  // given up is the same as late
  const f = { ...e, id: 'errand_x_2', state: 'offered', deadline: S.t + 3 * DAY };
  g.acceptQuest(f); g.failQuest(f, 'Abandoned.');
  assert.equal(N.favor, 18);
});

test('somebody\'s own request has no due date, never runs out, and costs nothing with the guild when given up', () => {
  const g = makeGame(), S = g.S, rep = S.factions.guild || 0;
  const P = Q.PERSONAL.enri_herbs, q = { ...P, id: 'pq_enri_herbs', pid: 'enri_herbs', state: 'active', progress: 0, posted: S.t };
  g.acceptQuest(q);
  until(g, S.t + 60 * DAY);
  assert.ok(S.quests.includes(q));
  g.failQuest(q, 'Abandoned.');
  assert.equal(S.factions.guild || 0, rep);
});

test('a save from before: what is in the log has its days again, once', () => {
  const g = makeGame(), S = g.S;
  const old = post(g, 'wolf_cull'), days = old.days || 6;
  g.acceptQuest(old);
  delete S.dues; // (as it was)
  S.t += 20 * DAY;
  g.checkDeadlines();
  assert.ok(S.quests.includes(old), 'not failed at once');
  assert.equal(old.deadline, S.t + days * DAY);
  assert.ok(said(g, /Quests now fail when they are late/));
  until(g, DU.dueEnd(old));
  assert.ok(!S.quests.includes(old), 'but it does run out now');
  assert.equal(S.journal.filter((j) => /Quests now fail when they are late/.test(j.text)).length, 1);
});

test('a shared world: the time you were away is not counted; alone, no time is given back', () => {
  const g = makeGame(), S = g.S;
  const q = post(g, 'wolf_cull');
  g.acceptQuest(q);
  S.coop = { id: 'w1' }; S.dueSeen = S.t;
  const left = q.deadline - S.t;
  S.t += 40 * DAY; // two real days
  assert.equal(DU.giveBack(S), 40 * DAY);
  assert.equal(q.deadline - S.t, left);
  S.t += HOUR; // and an hour of it with you there
  assert.equal(DU.giveBack(S), 0);
  assert.equal(q.deadline - S.t, left - HOUR);
  delete S.coop;
  S.t += 40 * DAY;
  assert.equal(DU.giveBack(S), 0);
  g.checkDeadlines();
  assert.ok(!S.quests.includes(q));
});

test('the words: due in so many days, tomorrow, today', () => {
  const q = { giver: 'guild', days: 4, posted: 0, deadline: 7 * HOUR + 4 * DAY };
  assert.match(DU.dueText(q, 7 * HOUR), /^due \d+\w\w of the .* \(4 days left\)$/);
  assert.equal(DU.dueText(q, 3 * DAY + HOUR), 'due tomorrow');
  assert.equal(DU.dueText(q, 4 * DAY + 20 * HOUR), 'due today');
  assert.equal(DU.dueText(q, 5 * DAY), 'late');
  assert.equal(DU.forText(q), '4 days to do it');
  // to the minute: a race with Hellsing
  assert.equal(DU.dueEnd({ hsRace: true, deadline: 500 }), 500);
});
