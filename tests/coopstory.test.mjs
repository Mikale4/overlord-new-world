// The story's events in a co-op world (game/coopstory.js): whose game an event plays out on, and the director
// (sim/director.js runDirector) running just the events a game has.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const DIR = await import('../js/sim/director.js');
const { CoopStory } = await import('../js/game/coopstory.js');

let world;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world ||= new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 745, y: 30, z: 700 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.canWitness = () => true; g.playerNear = () => false;
  return g;
}

// a stand-in for the co-op link (game/coop.js): who is online, and what was sent
function link({ me = 'H', host = true, others = [] } = {}) {
  const C = { meKey: me, host, guest: !host, role: host ? 'host' : 'guest', handlers: {}, sent: [], synced: 0,
    players: new Map(others.map((o, i) => [i + 1, { key: o.key, name: o.key, av: o.av || null }])),
    on(k, fn) { this.handlers[k] = fn; }, send(to, m) { this.sent.push([to, m]); return true; },
    hostKey() { return 'H'; }, nameOf(k) { return k === 'B' ? 'Ren' : k; }, syncSoon() { this.synced++; } };
  return C;
}
const gameOf = (S = {}) => ({ S: { coop: { id: 'w' }, outcomes: {}, arcsDone: {}, ...S }, ui: { toast() {} } });

test('the director leaves the events other players have, or runs only the ones it has', () => {
  const ev = DIR.EVENT_BY_ID.hollin_raid, t = ev.t + 60;
  // the host's game: another player has it
  let g = makeGame();
  DIR.runDirector(g, t, { skip: new Set(['hollin_raid']) });
  assert.equal(g.S.arcsDone.hollin_raid, undefined, 'left for the player who has it');
  assert.equal(g.S.outcomes?.hollin_raid, undefined);
  assert.ok(g.S.arcsDone.arrival != null, 'the rest of the story goes on');
  // a guest's game: only the event it has
  g = makeGame();
  const before = { ...g.S.arcsDone };
  DIR.runDirector(g, DIR.EVENT_BY_ID.carne_raid.t + 60, { only: new Set(['hollin_raid']) });
  assert.ok(g.S.arcsDone.hollin_raid != null && g.S.outcomes.hollin_raid, 'its own event resolved');
  assert.equal(g.S.arcsDone.mirror ?? null, before.mirror ?? null, 'nothing else');
  assert.equal(g.S.arcsDone.carne_raid ?? null, before.carne_raid ?? null);
  // the host not there, a guest who is: handed over, not resolved here
  g = makeGame();
  const handed = [];
  DIR.runDirector(g, t, { handOff: (e) => { handed.push(e.id); return e.id === 'hollin_raid'; } });
  assert.ok(handed.includes('hollin_raid'));
  assert.equal(g.S.arcsDone.hollin_raid, undefined, 'the guest\'s game plays it');
  // without options, as in solo
  g = makeGame();
  DIR.runDirector(g, t);
  assert.ok(g.S.outcomes.hollin_raid && g.S.outcomes.hollin_raid.seen === false);
});

test('taking part: the first to choose it has it, and the host\'s game says so', () => {
  const g = gameOf(), C = link({ others: [{ key: 'B' }, { key: 'C' }] }), st = new CoopStory(g, C);
  // B asks first
  C.handlers['e.claim']('B', { k: 'e.claim', id: 'carne_raid' });
  assert.equal(g.S.coopEvents.carne_raid, 'B');
  assert.deepEqual(C.sent.at(-1), ['B', { k: 'e.ok', id: 'carne_raid' }]);
  assert.ok(C.synced > 0, 'everyone is told whose it is');
  // C asks after
  C.handlers['e.claim']('C', { k: 'e.claim', id: 'carne_raid' });
  assert.equal(g.S.coopEvents.carne_raid, 'B');
  assert.equal(C.sent.at(-1)[1].k, 'e.no');
  assert.match(C.sent.at(-1)[1].why, /Ren is taking part/);
  // over already
  g.S.outcomes.hollin_raid = { how: 'story' };
  C.handlers['e.claim']('C', { k: 'e.claim', id: 'hollin_raid' });
  assert.equal(C.sent.at(-1)[1].k, 'e.no');
  assert.equal(g.S.coopEvents.hollin_raid, undefined);
  // the host is not asked about B's any more; B's own game is
  assert.ok(st.theirs('carne_raid'));
  // the host choosing one nobody has: its own at once
  let went = 0;
  st.takePart({ id: 'sunlight' }, () => went++);
  assert.equal(went, 1);
  assert.equal(g.S.coopEvents.sunlight, 'H');
  // ...and one B has: not
  st.takePart({ id: 'carne_raid' }, () => went++);
  assert.equal(went, 1);
});

test('a guest takes part once the host\'s game says it may', () => {
  const g = gameOf(), C = link({ me: 'B', host: false, others: [{ key: 'H' }] }), st = new CoopStory(g, C);
  let went = 0;
  st.takePart({ id: 'carne_raid' }, () => went++);
  assert.deepEqual(C.sent.at(-1), ['H', { k: 'e.claim', id: 'carne_raid' }]);
  assert.equal(went, 0, 'not before the answer');
  C.handlers['e.ok']('H', { k: 'e.ok', id: 'carne_raid' });
  assert.equal(went, 1);
  assert.equal(g.S.coopEvents.carne_raid, 'B');
  // refused
  st.takePart({ id: 'sunlight' }, () => went++);
  C.handlers['e.no']('H', { k: 'e.no', id: 'sunlight', why: 'It is over already.' });
  assert.equal(went, 1);
  // its director runs just its own
  assert.deepEqual([...st.directorOpts().only], ['carne_raid']);
});

test('the host\'s director: what other players have, and what comes back when they leave', () => {
  const g = gameOf({ coopEvents: { a: 'B', b: 'H', c: 'Z', d: 'B' }, outcomes: { d: { how: 'story' } }, arcsDone: { c: 5, d: 6 } });
  const C = link({ others: [{ key: 'B' }] }), st = new CoopStory(g, C);
  const o = st.directorOpts();
  assert.deepEqual([...o.skip], ['a'], 'B\'s, still online');
  assert.equal(g.S.coopEvents.c, undefined, 'Z left: back to the host');
  assert.equal(g.S.arcsDone.c, undefined, 'begun on their game and left unfinished: it fires again here');
  assert.equal(g.S.coopEvents.d, undefined, 'over: nobody\'s');
  assert.equal(g.S.arcsDone.d, 6, 'and stays over');
  assert.equal(g.S.coopEvents.b, 'H');
  assert.equal(typeof o.handOff, 'function');
  // solo: no options
  assert.equal(new CoopStory({ S: {}, ui: {} }, link()).directorOpts(), null);
});

test('an event the host is not there for goes to a guest who is', () => {
  const ev = { id: 'x', scene: 'raid', where: { x: 100, z: 100, r: 50 } };
  const near = { m: 'world', x: 120, z: 110 }, far = { m: 'world', x: 400, z: 100 };
  let g = gameOf(), C = link({ others: [{ key: 'B', av: far }, { key: 'C', av: near }] }), st = new CoopStory(g, C);
  assert.equal(st.handOff(ev), true);
  assert.equal(g.S.coopEvents.x, 'C');
  assert.deepEqual(C.sent.at(-1), ['C', { k: 'e.yours', id: 'x' }]);
  // nobody near, or down, or fighting, or in a city: nobody
  for (const av of [far, { ...near, dn: 1 }, { ...near, mode: 'battle' }, { ...near, m: 'city:capital' }]) {
    g = gameOf(); C = link({ others: [{ key: 'B', av }] }); st = new CoopStory(g, C);
    assert.equal(st.handOff(ev), false, JSON.stringify(av));
  }
  // nothing to see (no scene): it resolves on the host's game
  g = gameOf(); C = link({ others: [{ key: 'C', av: near }] }); st = new CoopStory(g, C);
  assert.equal(st.handOff({ id: 'y', where: ev.where }), false);
  // one abroad: a guest in that city
  g = gameOf(); C = link({ others: [{ key: 'C', av: { m: 'city:capital', x: 0, z: 0 } }] }); st = new CoopStory(g, C);
  assert.equal(st.handOff({ id: 'z', scene: 's', abroad: 'capital' }), true);
  // told it is theirs
  const gB = gameOf(), CB = link({ me: 'C', host: false }); new CoopStory(gB, CB);
  CB.handlers['e.yours']('H', { k: 'e.yours', id: 'x' });
  assert.equal(gB.S.coopEvents.x, 'C');
});

test('the host turns an event down, or is not asked in time: it waits for the others to choose, as long as they were given', () => {
  const g = makeGame(), S = g.S; S.coop = 1; S.coopEvents = {}; S.eventSkip = { carne_raid: 1, hollin_raid: 1 };
  const C = link({ others: [{ key: 'G1' }] });
  g.coop = { story: null };
  const st = g.coop.story = new CoopStory(g, C);
  const ev = DIR.EVENT_BY_ID.carne_raid;
  const run = (t) => { S.t = t; DIR.runDirector(g, t, st.directorOpts() || {}); };
  run(ev.t - 60);
  run(ev.t + 10 * 60);
  assert.equal(DIR.outcome(S, 'carne_raid'), null, 'the other player may still choose it');
  C.players.clear();
  run(ev.t + 11 * 60);
  assert.equal(DIR.outcome(S, 'carne_raid'), 'story', 'nobody left to choose it');
  // and with them there, no longer than they have to decide
  const h = makeGame(); h.S.coop = 1; h.S.coopEvents = {}; h.S.eventSkip = { carne_raid: 1, hollin_raid: 1 };
  h.coop = { story: null };
  const sh = h.coop.story = new CoopStory(h, link({ others: [{ key: 'G1' }] }));
  h.S.t = ev.t + DIR.DECIDE * 60;
  DIR.runDirector(h, h.S.t, sh.directorOpts());
  assert.equal(DIR.outcome(h.S, 'carne_raid'), 'story');
});
