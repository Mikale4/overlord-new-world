// Your party in the Great Tomb of Nazarick (#483): they go down with you, keep up with you round its corners and over the
// lava's bridge (js/game/heels.js, entities.js followUnder), are drawn once, stand aside for the first audience, and
// nobody is left behind down there.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const NZ = await import('../js/rpg/nazarick.js');
const INV = await import('../js/rpg/invasion.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Entities } = await import('../js/game/entities.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE } = await import('../js/sim/director.js');
const { TOMB } = await import('../js/world/tomb.js');
const { DEEP_SPOTS } = await import('../js/world/deep.js');
const { B } = await import('../js/data/blocks.js');
const { findPath } = await import('../js/game/physics.js');
const { Trail, footing, stepsClear, heelSpot, besideYou } = await import('../js/game/heels.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

const DAY = 86400, HOUR = 3600, Y = TOMB.base + 1;
const tomb = new World({}, cityGenerator('nazarick', {}));
const PARTY = ['rimuru', 'hellsing'];

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 700.5, y: 40, z: 700.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.ui = new Proxy({ toast() {}, modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} }, camera: { position: { x: 0, y: 0, z: 0 } }, quality: {} };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.entities = new Entities(g);
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road', rimuru: true, hellsing: true });
  g.scenes = new Scenes(g);
  g.S.t = 90 * DAY + 10 * HOUR;
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t; // nothing of the story fires while we test
  g.S.player.metTempest = g.S.player.metHellsing = true;
  for (const id of PARTY) g.recruit(g.S.npcs[id], 0, { forced: true });
  assert.deepEqual([...g.S.party], PARTY);
  g.mode = 'explore';
  return g;
}
// forced in, and on this floor
function under(floor = 'f1') {
  const g = makeGame();
  INV.forceIn(g.S, g.S.t);
  g.enterTomb('guest', null, 'force');
  g.shown = null;
  if (floor) g.tomb.toFloor(floor);
  g.shown = null; g.mode = 'explore';
  g.entities.syncCompanions();
  return g;
}
const comps = (g) => [...g.entities.comp.values()];
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('a straight way is one a body fits along: not past a corner, not over lava', () => {
  const a = { x: 32.5, y: Y, z: 212.5 }; // the First Floor's passage, three blocks wide
  assert.ok(stepsClear(tomb, a, { x: 32.5, y: Y, z: 225.5 }), 'down the middle of it');
  assert.ok(!stepsClear(tomb, a, { x: 40.5, y: Y, z: 212.5 }), 'not through its wall');
  // the lava of the Seventh Floor: blocks you can stand on, and nobody is led over
  let lava = null;
  for (let x = 8; x < 86 && !lava; x++) for (let z = 288; z < 322; z++) if (tomb.getBlock(x, Y - 1, z) === B.LAVA && !tomb.isSolid(x, Y, z)) { lava = { x: x + 0.5, y: Y, z: z + 0.5 }; break; }
  assert.ok(lava, 'there is lava on the Seventh Floor');
  assert.equal(footing(tomb, lava.x, lava.z, Y), null);
  assert.ok(footing(tomb, 46.5, 300.5, Y) != null, 'the bridge over it is good ground');
});

test('the way you came is kept, and starts afresh after a leap', () => {
  const t = new Trail();
  for (let i = 0; i <= 40; i++) t.add({ x: 32.5, y: Y, z: 212.5 + i * 0.2 });
  const P = { x: 32.5, y: Y, z: 220.5 }, q = t.back(P, 2);
  assert.ok(Math.abs(q.z - 218.5) < 0.01 && q.x === 32.5, 'two blocks back along it');
  assert.ok(t.pickUp(tomb, { x: 32.5, y: Y, z: 214 }), 'someone in the passage can pick it up');
  t.add({ x: 95.5, y: Y, z: 206.5 });
  assert.equal(t.pts.length, 1);
});

test('places behind you: to the left and the right, in file in a passage, and always somewhere they can stand', () => {
  const t = new Trail();
  for (let i = 0; i <= 60; i++) t.add({ x: 32.5, y: Y, z: 212.5 + i * 0.2 });
  const P = { x: 32.5, y: Y, z: 224.5 };
  const at = [0, 1, 2].map((s) => heelSpot(tomb, t, P, 0, s));
  for (const q of at) { assert.ok(q.z < P.z - 0.5, 'behind you'); assert.ok(footing(tomb, q.x, q.z, Y) != null, `${q.x},${q.z}`); }
  assert.ok(gap(at[0], at[1]) > 0.6 && gap(at[1], at[2]) > 0.6, 'not on each other\'s heels');
  // nobody straight behind you, between you and the camera
  const O = { x: 46.5, y: Y, z: 284.5 }, open = [0, 1, 2].map((s) => heelSpot(tomb, new Trail(), O, 0, s));
  for (const q of open) assert.ok(q.z < O.z - 1 && Math.abs(q.x - O.x) > 1, `${(q.x - O.x).toFixed(1)}, ${(q.z - O.z).toFixed(1)}`);
  // put down beside you, clear of whoever stands there already
  const taken = [];
  for (let s = 0; s < 3; s++) { const q = besideYou(tomb, P, 0, s, taken); assert.ok(gap(q, P) > 1 && stepsClear(tomb, P, q)); for (const o of taken) assert.ok(gap(q, o) >= 0.5); taken.push(q); }
});

test('your party goes down with you, on every floor, and keeps up on foot', () => {
  const g = under('f1'), P = g.player.body.pos;
  assert.deepEqual(comps(g).map((e) => e.compId), PARTY);
  for (const e of comps(g)) assert.ok(gap(e.body.pos, P) < 4, `${e.compId} beside you on arrival`);
  for (const f of ['f2', 'f3', 'f7', 'f8', 'treasury']) {
    g.tomb.toFloor(f); g.mode = 'explore'; g.entities.syncCompanions();
    for (const e of comps(g)) { assert.ok(gap(e.body.pos, P) < 4, `${e.compId} on ${f}`); assert.ok(footing(tomb, e.body.pos.x, e.body.pos.z, P.y) != null, `${e.compId} on good ground on ${f}`); }
  }
  // the First Floor's passages with their corners, and the Seventh's bridge
  for (const [f, to] of [['f1', { x: 9, z: 232 }], ['f7', { x: 46, z: 326 }]]) {
    g.tomb.toFloor(f); g.mode = 'explore'; g.entities.syncCompanions();
    g.entities.trail = null;
    const way = findPath(g.world, P.x, P.y, P.z, to.x + 0.5, P.y, to.z + 0.5, 60000, (x, z) => g.world.getBlock(x, Y - 1, z) === B.LAVA);
    assert.ok(way?.length > 5, `a way on ${f}`);
    let far = 0;
    for (const q of way) for (let n = 0; n < 60; n++) {
      const d = gap(q, P);
      if (d < 0.05) break;
      const s = Math.min(d, 6 / 30);
      g.player.yaw = Math.atan2(q.x - P.x, q.z - P.z);
      P.x += ((q.x - P.x) / d) * s; P.z += ((q.z - P.z) / d) * s;
      (g.entities.trail ||= new Trail()).add(P);
      for (const e of comps(g)) {
        g.entities.updateCompanion(e, 1 / 30, P);
        far = Math.max(far, gap(e.body.pos, P));
        const p = e.body.pos;
        assert.notEqual(g.world.getBlock(Math.floor(p.x), Math.floor(p.y + 0.1) - 1, Math.floor(p.z)), B.LAVA, `${e.compId} out on the lava`);
      }
    }
    assert.ok(far < 9, `never far behind on ${f} (${far.toFixed(1)})`);
  }
});

test('whoever is told to wait comes out again when you do, and nobody can be sent home from inside', () => {
  const g = under('f1');
  const waits = () => buildDialogue(g, 'companion', { id: 'rimuru' }).opts.map((o) => o.label);
  g.S.house = 'er_forsale_a';
  assert.equal(g.canSendHome(), false, 'your house is not on this map');
  assert.ok(waits().includes('Wait here for me.') && !waits().some((l) => /Go home/.test(l)));
  g.companionWait('rimuru', 'here');
  assert.equal(g.S.companions.rimuru.waitAt.city, 'nazarick');
  g.tomb.toFloor('f2'); g.mode = 'explore'; g.entities.syncCompanions();
  assert.ok(gap(g.entities.comp.get('rimuru').body.pos, g.player.body.pos) > 20, 'still where they were told to wait');
  assert.ok(gap(g.entities.comp.get('hellsing').body.pos, g.player.body.pos) < 4);
  g.leaveTomb('back');
  assert.equal(g.S.companions.rimuru.waitAt, null);
  assert.ok(g.S.journal.some((j) => /Rimuru.*waiting inside the Tomb, is out again with you/.test(j.text || j)));
  g.mode = 'explore'; g.entities.syncCompanions();
  assert.deepEqual(comps(g).map((e) => e.compId), PARTY);
  assert.equal(g.canSendHome(), true, 'out here you can send them home');
});

test('one of the Tomb\'s own in your party is not there twice, and hired hands stay outside', () => {
  const g = under('f1');
  g.tomb.ents.push({ figure: 'rimuru', body: { pos: { x: 0, y: 0, z: 0 } } }); // (a scene that has them standing in it)
  g.entities.syncCompanions();
  assert.deepEqual(comps(g).map((e) => e.compId), ['hellsing']);
  g.tomb.ents.pop();
  const who = Object.values(g.S.npcs).find((n) => n.alive !== false && !PARTY.includes(n.id));
  g.S.hired = { [who.id]: { until: 1e12 } };
  g.entities.syncCompanions();
  assert.deepEqual(comps(g).map((e) => e.compId).sort(), [...PARTY].sort());
});

test('the expedition to Feo Berkana still leaves them in Feo Jera', () => {
  const g = under('f1');
  g.tomb.party = undefined; // (BerkanaVisit has none)
  g.entities.syncCompanions();
  assert.equal(comps(g).length, 0);
});
