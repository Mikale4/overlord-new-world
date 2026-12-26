// The Chronicle (sim/chronicle.js, Game.chronicle*): the story's events as places and times on the map, put to you
// wherever you are when they are due, and a way there: at once to the story, with the walk's time anywhere else.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR, MIN } = await import('../js/sim/time.js');
const { EVENT_BY_ID, outcome, dueSoon, vicinity, HOLD } = await import('../js/sim/director.js');
const { PLACES } = await import('../js/world/geo.js');
const CHR = await import('../js/sim/chronicle.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.opened = [];
  const box = { querySelector: () => null };
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, open: () => box, openChronicle: (id, how) => g.opened.push([id, how]) },
    { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20; // far from every event
  g.mode = 'explore';
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const settle = (g) => new Promise((res) => { const w = () => (g.mode === 'explore' ? res() : setTimeout(w, 5)); setTimeout(w, 5); });

test('the story as nodes on the map: in order of time, where each happens, done, now, next and later', () => {
  const g = makeGame();
  const nodes = CHR.storyNodes(g);
  assert.ok(nodes.length >= 15, `${nodes.length} nodes`);
  for (let i = 1; i < nodes.length; i++) assert.ok(nodes[i - 1].t <= nodes[i].t, 'in order of time');
  for (const n of nodes) assert.ok(n.at && Number.isFinite(n.at.x) && Number.isFinite(n.at.z) && n.where, `${n.id} has a place`);
  assert.ok(!nodes.some((n) => n.state === 'done'), 'nothing has happened yet');
  assert.equal(nodes.filter((n) => n.state === 'next').length, 1, 'one is next');
  const abroad = nodes.find((n) => n.abroad === 'dwarves');
  assert.deepEqual(abroad.at, CHR.landAt('dwarves'), 'one abroad is drawn at its land\'s mark');
  assert.equal(CHR.nodeName(EVENT_BY_ID.momon_registers), 'Momon at the Adventurers\' Guild');
  // the Carne raid: next until it begins, then now, then done
  until(g, at(1, 9.5));
  assert.equal(CHR.storyNodes(g).find((n) => n.id === 'carne_raid').state, 'next', 'half an hour before: still to come');
  until(g, EVENT_BY_ID.carne_raid.t - 12 * MIN);
  const c = CHR.storyNodes(g).find((n) => n.id === 'carne_raid');
  assert.equal(c.state, 'now');
  assert.ok(c.open, 'you can go');
  assert.equal(CHR.nextNode(g).id, 'carne_raid');
  g.S.eventSkip = { ...(g.S.eventSkip || {}), carne_raid: g.S.t };
  until(g, at(1, 12));
  const d = CHR.storyNodes(g).find((n) => n.id === 'carne_raid');
  assert.equal(d.state, 'done');
  assert.equal(d.how, 'story');
  assert.equal(d.seen, false, 'it happened without you');
});

test('people whose door is still open; how long the way takes', () => {
  const g = makeGame();
  const side = CHR.sideNodes(g);
  const ids = side.map((p) => p.id);
  assert.ok(ids.includes('p:hamsuke') && ids.includes('p:zenberu'), ids.join(','));
  if (g.S.npcs.brain) assert.ok(ids.includes('p:brain'));
  for (const p of side) assert.ok(p.at && p.name && p.what);
  assert.match(side.find((p) => p.id === 'p:zenberu').what, /at 60 he will go out looking for bigger fights with you\. He never leaves his tribe/);
  g.S.npcs.zenberu.inParty = true;
  assert.ok(!CHR.sideNodes(g).some((p) => p.id === 'p:zenberu'), 'with you: not a place to go to');
  // the walk's time: a hurried walk, at least five minutes; riding is twice as fast
  const from = { x: 100, z: 100 };
  assert.equal(CHR.travelSecs(g, from, { x: 100 + CHR.PACE, z: 100 }), HOUR);
  assert.equal(CHR.travelSecs(g, from, { x: 101, z: 100 }), 5 * MIN);
  assert.equal(CHR.aboutTime(40 * MIN), 'about 40 minutes');
  assert.equal(CHR.aboutTime(3 * HOUR), 'about 3 hours');
  assert.equal(CHR.aboutTime(3 * DAY), 'about 3 days');
  assert.equal(CHR.untilWords(10, 5), 'now');
});

test('an event due while you cannot be asked waits for you, up to HOLD hours; then it goes on without you', () => {
  const g = makeGame();
  g.asks = () => true; // a game that puts the story's events to you (the real one has a UI and live events)
  const ev = EVENT_BY_ID.carne_raid;
  until(g, ev.t + 2 * HOUR);
  assert.equal(outcome(g.S, 'carne_raid'), null, 'held for you');
  const due = dueSoon(g, g.S.t);
  assert.equal(due?.ev.id, 'carne_raid', 'and still put to you');
  assert.equal(due.near, false);
  until(g, ev.t + (HOLD + 1) * HOUR);
  assert.equal(outcome(g.S, 'carne_raid'), 'story', 'never asked: it goes on without you');
  // asked, and turned down: it goes on at once
  const h = makeGame();
  h.asks = () => true;
  until(h, ev.t + HOUR);
  assert.equal(outcome(h.S, 'carne_raid'), null);
  h.S.eventSkip = { ...(h.S.eventSkip || {}), carne_raid: h.S.t };
  until(h, h.S.t + 60);
  assert.equal(outcome(h.S, 'carne_raid'), 'story');
});

test('put to you far away: the Chronicle opens on it; go, and you are there at once', async () => {
  const g = makeGame();
  const { Live } = await import('../js/game/live.js');
  g.live = new Live(g);
  until(g, at(1, 9.5));
  g.live.check();
  assert.deepEqual(g.opened, [], 'nothing before it begins');
  until(g, EVENT_BY_ID.carne_raid.t - 12 * MIN);
  const t0 = g.S.t;
  g.live.check();
  assert.deepEqual(g.opened.map((o) => o[0]), ['carne_raid'], 'the Chronicle opens on it');
  assert.ok(g.S.eventAsked.carne_raid != null);
  assert.equal(g.chronicleGo('carne_raid'), null);
  const def = EVENT_BY_ID.carne_raid.live(g, null), p = g.player.body.pos;
  assert.ok(Math.hypot(p.x - def.at.x, p.z - def.at.z) < vicinity(def), `taken there (${Math.round(p.x)},${Math.round(p.z)})`);
  assert.equal(g.S.t, t0, 'no time passes on the way');
  assert.ok(g.S.eventJoin.carne_raid != null);
  assert.equal(g.live.run?.ev.id, 'carne_raid', 'and it plays out around you');
  assert.equal(g.live.run.i, 0, 'from its first moment');
});

test('travel anywhere else: no walking, but the time the walk would take passes', async () => {
  const g = makeGame();
  const P = PLACES.carne, p = g.player.body.pos, t0 = g.S.t;
  const secs = CHR.travelSecs(g, p, P);
  assert.equal(g.chronicleTravel({ x: P.x, z: P.z, name: 'Carne' }), null);
  await settle(g);
  assert.ok(Math.hypot(p.x - P.x, p.z - P.z) < 40, `arrived (${Math.round(p.x)},${Math.round(p.z)})`);
  assert.ok(Math.abs(g.S.t - t0 - secs) < 2, `${CHR.aboutTime(secs)} passed`);
  // the next of the story's events, ahead of its time: the time until passes, and you are there before it begins
  const n = CHR.nextNode(g);
  assert.ok(n && n.state === 'next');
  g.live = { start() {}, run: null, check() {} };
  assert.equal(g.chronicleNext(), null);
  await settle(g);
  assert.ok(g.S.t >= n.start - 16 * MIN && g.S.t <= n.start, 'a little before it begins');
  // and in a shared world the clock is everyone's
  g.S.coop = { id: 'x' };
  assert.match(g.chronicleNext(), /everyone's/);
});

test('put off, it waits an hour for you to decide; come late, and it plays from its first moment as you get there', async () => {
  const { Live } = await import('../js/game/live.js');
  const { DECIDE } = await import('../js/sim/director.js');
  const ev = EVENT_BY_ID.carne_raid, begins = ev.t - 12 * MIN;
  const g = makeGame();
  g.live = new Live(g);
  until(g, begins); g.live.check(); // asked: "Decide later"
  until(g, ev.t + 20 * MIN);
  assert.equal(outcome(g.S, 'carne_raid'), null, 'it waits while you decide');
  assert.equal(CHR.storyNodes(g).find((n) => n.id === 'carne_raid').open, true, 'and you can still go');
  assert.equal(g.chronicleGo('carne_raid'), null);
  assert.equal(g.live.run.i, 0, 'its opening is still to come');
  assert.equal(g.live.run.t0, g.S.t + 12 * MIN, 'and leads up to its turning point as it would have');
  // left undecided too long
  const h = makeGame();
  h.live = new Live(h);
  until(h, begins); h.live.check();
  until(h, begins + (DECIDE + 2) * MIN);
  assert.equal(outcome(h.S, 'carne_raid'), 'story', 'it went on without you');
});

test('go to the next one ahead of its time: you are there as it begins, not before; and a rest is broken off the minute it does', async () => {
  const { Live } = await import('../js/game/live.js');
  const ev = EVENT_BY_ID.carne_raid, begins = ev.t - 12 * MIN;
  const g = makeGame();
  g.live = new Live(g);
  g.S.eventSkip = { hollin_raid: 1 };
  until(g, at(0, 20));
  assert.equal(CHR.nextNode(g).id, 'carne_raid');
  assert.equal(g.chronicleNext(), null);
  await settle(g);
  assert.ok(g.S.t >= begins && g.S.t < begins + 2 * MIN, `there at ${(g.S.t - begins) / MIN} minutes from its beginning`);
  assert.equal(g.live.run?.ev.id, 'carne_raid');
  assert.equal(g.live.run.i, 0);
  const h = makeGame();
  h.live = new Live(h);
  h.sfx = () => {};
  h.S.eventSkip = { hollin_raid: 1 };
  until(h, at(1, 4));
  assert.equal(h.rest(8, true, 'bed'), false, 'woken');
  assert.ok(h.S.t >= begins && h.S.t < begins + 2 * MIN, `woken ${(h.S.t - begins) / MIN} minutes from its beginning`);
  assert.ok(h.toasts.some((t) => /something of the story is happening/.test(t)));
});

test('a world event of the story (Ainz against Shalltear) is put to you as it begins, and its place in the story is that hour', () => {
  const g = makeGame();
  const n = CHR.storyNodes(g).find((x) => x.id === 'god_battle');
  g.cineWorld = { whenOf: () => ({ day: 15, hour: 21 }), whereOf: () => 'the northern forest clearing', status: () => [] };
  const m = CHR.storyNodes(g).find((x) => x.id === 'god_battle');
  assert.ok(n && m);
  assert.equal(m.start, at(14, 21), 'nine in the evening of the fifteenth day');
  assert.equal(m.where, 'at the northern forest clearing', 'by its own name, not the nearest place\'s');
});
