// Walking in Trap Trick's places (js/tt/walk.js, js/world/thistlewick.js, js/game/ttland.js): the trail off the
// borderlands, her places as maps of their own on unseen ground, walking them as her own game does (walls, shut doors,
// floors, the townsfolk), the camera kept inside her rooms, what E does there, and what she says of home.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World } from '../js/world/world.js';
import { B, BLOCKS } from '../js/data/blocks.js';
import { TTGenerator, TT_PLACES, TT_TRAIL, TT_Y, TT_MAP } from '../js/world/thistlewick.js';
import { TTPlace, TTFolk, TTHens } from '../js/tt/walk.js';
import { TTLand, roleOf, BOOKS, TIMETABLE } from '../js/game/ttland.js';

const dataOf = (name) => JSON.parse(fs.readFileSync(new URL(`../assets/tt/${name}.json`, import.meta.url))).data;
// a TTLand without its scene (no stage, no models): enough for the camera and for what E does
function land(name, party = []) {
  const L = Object.create(TTLand.prototype), [ox, oz] = TT_PLACES[name].O;
  const data = dataOf(name);
  Object.assign(L, { g: { S: { party } }, name, def: TT_PLACES[name], data, ox, oz, folk: null, hens: null, outOfCircle: false });
  L.place = new TTPlace(name, data, name === 'farm' ? [[596.5, -2.7, 603.5, 2.7]] : []);
  return L;
}

test('the trail: a signpost south of the Roadside Waystation, and a path going on south from it', () => {
  const w = new World({});
  const [sx, sz] = TT_TRAIL.sign;
  let sign = -1;
  for (let y = 60; y > 0 && sign < 0; y--) if (w.getBlock(sx, y, sz) === B.SIGN) sign = y;
  assert.ok(sign > 0, 'a sign on the post');
  assert.equal(w.getBlock(sx, sign - 1, sz), B.LOG);
  let path = 0;
  for (let z = sz + 1; z <= sz + 8; z++) for (let x = sx; x <= sx + 1; x++) for (let y = sign + 4; y > sign - 12; y--) if (w.getBlock(x, y, z) === B.PATH) { path++; break; }
  assert.ok(path >= 6, `${path} path blocks`);
  assert.ok(Math.hypot(TT_TRAIL.back[0] - sx, TT_TRAIL.back[1] - sz) < 4, 'you come back beside the sign');
});

test('each of her places is a map of its own: flat unseen ground nobody can dig, named in parts, with its overhead map', () => {
  assert.ok(BLOCKS[B.TT_GROUND].unseen && BLOCKS[B.TT_GROUND].solid);
  for (const name of Object.keys(TT_PLACES)) {
    const gen = new TTGenerator(name), w = new World({}, gen), [ox, oz] = TT_PLACES[name].O;
    assert.equal(w.getBlock(ox, TT_Y - 1, oz), B.TT_GROUND, name);
    assert.equal(w.getBlock(ox, TT_Y, oz), 0, name);
    assert.equal(gen.region, 'tt_' + name);
    const v = gen.view(), r = TT_MAP[name];
    assert.deepEqual(v, [r[0] + ox, r[1] + oz, r[2] + ox, r[3] + oz]);
    assert.ok(fs.existsSync(new URL(`../assets/tt/${name}_map.jpg`, import.meta.url)), `${name}_map.jpg`);
    for (const k in TT_PLACES[name].arrive) assert.equal(TT_PLACES[name].arrive[k].length, 3, `${name} ${k}`);
    assert.equal(gen.mapImage().length, gen.X * gen.Z * 4);
  }
  const town = new TTGenerator('town');
  assert.equal(town.regionName(80, 80), 'Thistlewick: the market square');
  assert.equal(town.regionName(80 - 16, 80 - 4.5), 'Thistlewick: the alley');
  assert.equal(new TTGenerator('farm').regionName(48 + 600, 40), "Reiner's farm: the kitchen");
  assert.equal(new TTGenerator('academy').regionName(64 + 600, 64), 'The Mage Academy: Owl House');
  assert.equal(new TTGenerator('academy').regionName(64 + 600, 64 + 60), 'The Mage Academy: Hare House');
});

test('walking as her game does: walls and shut doors stop you, a door opens as you come up to it, floors hold you', () => {
  const P = new TTPlace('academy', dataOf('academy'));
  const door = P.doors.owl_in;
  assert.ok(door && door.block);
  // the Owl House's front door, shut: you stop at it
  let r = P.step({ x: 600, y: 0.048, z: 5.4 }, { x: 600, y: 0.048, z: 3.5 }, true, 0);
  assert.ok(r.z < door.block[1], `stopped at the door (${r.z})`);
  assert.ok(r.ground && Math.abs(r.y - 0.048) < 1e-6);
  // walk up to it and it opens, then shuts again behind
  P.nudgeDoors(600, 0.048, 3.6);
  for (let i = 0; i < 10; i++) P.updateDoors(0.1);
  assert.equal(door.open, 1);
  for (let i = 0; i < 30; i++) P.updateDoors(0.1);
  assert.equal(door.open, 0);
  // a locked door stays shut (the Hare House's rooms upstairs)
  P.nudgeDoors(P.doors.hare_r0.x, P.doors.hare_r0.y, P.doors.hare_r0.z);
  for (let i = 0; i < 10; i++) P.updateDoors(0.1);
  assert.equal(P.doors.hare_r0.open, 0);
  // off the edge of every floor: back where you were
  r = P.step({ x: 640, y: 0.048, z: 0 }, { x: 600, y: 0.048, z: 0 }, true, 0);
  assert.equal(r.x, 600);
  // the town: kept to the streets, and out of the scenery
  const T = new TTPlace('town', dataOf('town'));
  const q = T.step({ x: 0, y: 0, z: 200 }, { x: 0, y: 0, z: 0 }, true, 0);
  assert.ok(T.inside(q.x, q.z, 0.29), 'back inside the streets');
  const c = T.colliders.find((k) => T.inside(k[0], k[1]));
  if (c) { const o = T.step({ x: c[0] + 0.01, y: 0, z: c[1] }, { x: c[0] + 0.01, y: 0, z: c[1] }, true, 0); assert.ok(Math.hypot(o.x - c[0], o.z - c[1]) >= c[2] + 0.29); }
});

test('her townsfolk and the hens: who they are, they keep apart, and the hens run to grain', () => {
  const data = dataOf('town'), P = new TTPlace('town', data);
  const F = new TTFolk(P, data.npcs, 7);
  assert.equal(F.list.length, 22);
  for (let i = 0; i < 600; i++) F.update(1 / 30, { x: 0, z: 25 }, false);
  for (const n of F.list) assert.ok(Number.isFinite(n.x) && Number.isFinite(n.z));
  assert.ok(F.list.every((n) => typeof roleOf(n) === 'string' && roleOf(n).length > 2));
  const near = F.list.find((n) => !n.hidden && n.spec.lines?.length);
  assert.ok(near);
  assert.equal(F.near(near.x, near.z, 0.5), near);
  F.talk(near);
  assert.ok(near.said && near.spec.lines.includes(near.said));
  // the hens in the farm's run
  // (where they stand comes from the farm's own hen models: tt/ttfolk.js hensOf)
  const farm = dataOf('farm'), [hx, hz] = farm.marks.hens, pen = [hx - 1.7, hz - 1, hx + 1.6, hz + 0.9];
  const H = new TTHens(new TTPlace('farm', farm), [[hx - 1.5, hz - 0.8, 0], [hx + 1.4, hz + 0.7, 1], [hx + 1.4, hz - 0.8, 2]], pen, { seed: 11, flee: 1.1, pen: true });
  const far = () => H.list.reduce((s, h) => s + Math.hypot(h.x - hx, h.z - hz), 0);
  const before = far();
  H.feed(hx, hz);
  for (let i = 0; i < 150; i++) H.update(1 / 30, { x: 50, z: 50 }, i / 30);
  assert.ok(far() < before, 'they came to the grain');
  for (const h of H.list) assert.ok(h.x >= pen[0] - 0.2 && h.x <= pen[2] + 0.1 && h.z >= pen[1] && h.z <= pen[3], 'in their run');
});

test('the camera stays in her rooms: not out through a shut door, not out of the farm kitchen', () => {
  // the Owl House, facing in: the camera behind you would be out through the front door
  const A = land('academy');
  const at = A.world(600, 1.0, 3.2), d = 9;
  const k = A.camLimit(at, { x: 0, y: 0, z: 1 }, d);
  assert.ok(3.2 + k < A.place.doors.owl_in.block[1], `stopped inside (${k})`);
  // with the door open, through the doorway it goes
  A.place.doors.owl_in.open = 1;
  assert.ok(A.camLimit(at, { x: 0, y: 0, z: 1 }, d) > 2.5);
  // the farm kitchen: farm.js draws its walls, and the camera stays between them and under the ceiling
  const F = land('farm');
  const kz = F.camLimit(F.world(601.73, 1.6, -2.0), { x: 0, y: 0.3, z: -0.954 }, d);
  assert.ok(-2.0 - 0.954 * kz >= -2.76, `kept in (${kz})`);
  const ky = F.camLimit(F.world(600, 1.6, 0), { x: 0, y: 1, z: 0 }, d);
  assert.ok(1.6 + ky < 2.688, `kept under the ceiling (${ky})`);
  // the yard is open
  assert.equal(F.camLimit(F.world(0, 1.6, 10), { x: 0, y: 0.45, z: 0.89 }, 5), 5);
});

test('what E does there: the hatch only for her, the roads out, the farmhouse, the Academy\'s signs', () => {
  const T = land('town'), Tw = (x, z) => T.world(x, 0, z);
  const D = T.data.door;
  assert.equal(T.lookAhead(Tw(D.x, D.z), 0).label, 'Look at the hatch in the ground');
  const her = land('town', ['trap_trick']);
  assert.equal(her.lookAhead(her.world(D.x, 0, D.z), 0).label, 'Go down through the door in the ground');
  assert.ok(T.lookAhead(Tw(0, 29.5), Math.PI).tt.south);
  assert.deepEqual(T.lookAhead(Tw(60, 0), Math.PI / 2).tt, { go: 'academy', from: 'town' });
  const F = land('farm'), Fw = (x, z) => F.world(x, 0, z);
  assert.deepEqual(F.lookAhead(Fw(-7, -4.2), Math.PI).tt.to, TT_PLACES.farm.arrive.kitchenIn);
  assert.deepEqual(F.lookAhead(Fw(601.73, -2.5), 0).tt.to, TT_PLACES.farm.arrive.kitchenOut);
  assert.deepEqual(F.lookAhead(Fw(0.5, 19.8), 0).tt, { go: 'town', from: 'farm' });
  const A = land('academy');
  assert.deepEqual(A.lookAhead(A.world(0, 0.048, 44.5), 0).tt, { go: 'town', from: 'academy' });
  const plaque = A.data.signs.find((s) => s.id !== 'board' && s.y < 1);
  assert.ok(plaque);
  assert.equal(A.lookAhead(A.world(plaque.x, plaque.y, plaque.z), 0).tt.sign.id, plaque.id);
  // the garden's circle, once you have stepped out of it
  const G = land('garden');
  assert.equal(G.lookAhead(G.world(0, 0, 0.5), 0), null);
  G.outOfCircle = true;
  assert.ok(G.lookAhead(G.world(0, 0, 0.5), 0).tt.circle);
  // the library's books and the timetable are hers (campus.gd)
  assert.equal(BOOKS.length, 10);
  assert.ok(TIMETABLE.includes('Owl House'));
});

test('Trap Trick on home: Reiner, Thistlewick and the black staff as she comes to trust you; where you are, when there', async () => {
  const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
  const { buildDialogue } = await import('../js/game/dialogue.js');
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road', traptrick: true });
  g.mode = 'explore';
  const n = g.S.npcs.trap_trick;
  const labels = () => buildDialogue(g, 'npc', { npc: n, ent: {} }).opts.map((o) => o.label);
  n.trust = 0;
  assert.ok(!labels().includes('Who is Reiner?'));
  n.trust = 20;
  for (const l of ['Who is Reiner?', 'Tell me about Thistlewick.', 'What about the black staff?']) assert.ok(labels().includes(l), l);
  const say = (l) => buildDialogue(g, 'npc', { npc: n, ent: {} }).opts.find((o) => o.label === l).fn().text;
  assert.match(say('Tell me about Thistlewick.'), /Roadside Waystation/);
  assert.ok(!labels().includes('Where are we?'), 'not away from home');
  // in her own country she says so, and where
  for (const place of ['town', 'farm', 'academy', 'garden']) {
    g.city = { tt: true, region: 'tt_' + place }; g.tt = { name: place };
    const node = buildDialogue(g, 'npc', { npc: n, ent: {} });
    assert.match(node.text, /Home/);
    assert.ok(node.opts.find((o) => o.label === 'Where are we?').fn().text.length > 20, place);
  }
  g.city = null; g.tt = null;
});
