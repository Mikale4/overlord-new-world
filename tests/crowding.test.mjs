// Nobody stands inside anybody else: people sent to one spot each get a cell of their own (sim/npcs.js spreadOut),
// and anyone who still ends up inside another person steps aside (game/entities.js Entities.separate).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as NP from '../js/sim/npcs.js';
import { World } from '../js/world/world.js';
import { B, BLOCKS } from '../js/data/blocks.js';

// a floor at y 0 everywhere, a wall along x = 12 (z 0..20), walls stand 3 high
const wall = new Set();
const solid = (x, y, z) => y <= 0 || (wall.has(x + ',' + z) && y <= 3);
for (let z = 0; z <= 20; z++) wall.add('12,' + z);
const at = (id, x, z, o = {}) => [{ id }, { x, y: 1, z, act: 'tavern', ...o }, false];

test('two sent to one spot: the first keeps it, the other stands beside it', () => {
  const moved = NP.spreadOut([at('b', 5, 5), at('a', 5, 5)], solid);
  assert.equal(moved.has('a'), false);
  const m = moved.get('b');
  assert.ok(m && Math.max(Math.abs(m.x - 5), Math.abs(m.z - 5)) === 1, 'one pace away');
});

test('seven to one table: seven cells, all different', () => {
  const T = 'abcdefg'.split('').map((id) => at(id, 5, 5));
  const moved = NP.spreadOut(T, solid);
  const cells = new Set(T.map(([n, tg]) => { const m = moved.get(n.id) || tg; return m.x + ',' + m.z; }));
  assert.equal(cells.size, 7);
});

test('whoever already stands there keeps it; an asleep keeps their bed; a clerk keeps the counter', () => {
  let moved = NP.spreadOut([at('a', 5, 5), [{ id: 'z' }, { x: 5, y: 1, z: 5, act: 'tavern' }, true]], solid);
  assert.ok(moved.has('a') && !moved.has('z'));
  moved = NP.spreadOut([at('a', 5, 5), at('z', 5, 5, { act: 'sleep' })], solid);
  assert.ok(moved.has('a') && !moved.has('z'));
  moved = NP.spreadOut([at('a', 5, 5)], solid, ['5,5']);
  assert.ok(moved.has('a'));
});

test('never through a wall: beside a wall the second one takes the near side', () => {
  const T = 'abcdefghij'.split('').map((id) => at(id, 11, 10));
  const moved = NP.spreadOut(T, solid);
  for (const [n, tg] of T) assert.ok((moved.get(n.id) || tg).x < 12, n.id);
});

test('out in the open, a loose spot shifts too, but not into a wall', () => {
  const moved = NP.spreadOut([at('a', 11, 10, { loose: true }), at('b', 11, 10, { loose: true })], solid);
  const m = moved.get('b');
  assert.ok(m && m.x !== 12);
});

test("E-Rantel in the evening: the inns' tables no longer stack seven deep", () => {
  const W = new World({}), plan = W.plan, npcs = NP.buildRoster(plan);
  const sol = (x, y, z) => W.isSolid(x, y, z), room = (x, y, z) => { const b = W.getBlock(x, y, z); return !b || b === B.CHAIR || !!BLOCKS[b]?.cross; };
  const free = (x, y, z) => !W.isSolid(x, y, z) && !W.isSolid(x, y + 1, z) && W.isSolid(x, y - 1, z);
  const sleep = NP.sleepPlaces(plan, npcs, null, free);
  for (const hour of [12, 19.6, 20.5]) {
    const T = [];
    for (const n of Object.values(npcs)) {
      const sc = NP.scheduleFor(n, hour, 12, {});
      if (!sc.anchor) continue;
      const p = NP.resolveAnchor(plan, n, sc.anchor, 12, sc.anchor === 'bed' ? sleep[n.id] : null);
      if (p) T.push([n, { ...sc, x: p.x, y: p.y, z: p.z, loose: p.loose }, false]);
    }
    const shared = (pick) => { const m = new Map(); for (const [n, tg] of T) { const t = pick(n, tg); if (t.act !== 'sleep') m.set(t.x + ',' + t.z, (m.get(t.x + ',' + t.z) || 0) + 1); } return Math.max(...m.values()); };
    const moved = NP.spreadOut(T, sol, [], room);
    assert.ok(shared((n, tg) => tg) >= 2, 'the schedule does send several to one spot');
    assert.ok(shared((n, tg) => moved.get(n.id) || tg) <= 2, `hour ${hour}: at most two in one cell (a full inn)`);
    for (const [n, tg] of T) { const m = moved.get(n.id); if (m && !m.loose && m.y != null) assert.ok(free(m.x, m.y, m.z) && room(m.x, m.y, m.z), `${n.id} can stand where it was moved`); }
  }
});

test('anyone still inside another steps aside; a companion gives way; a clerk and a sleeper stay put', async () => {
  const { Entities, SEP_R } = await import('../js/game/entities.js');
  const g = { S: { npcs: {}, companions: {}, party: [] }, mode: 'explore', r: { scene: { add() {}, remove() {} } }, world: { isSolid: () => false } };
  const E = new Entities(g);
  const model = () => ({ position: { set() {} }, rotation: {}, userData: {} });
  const mk = (kind, x, z, o = {}) => E.makeEnt(kind, model(), x, 1, z, { arrived: true, ...o });
  const a = mk('npc', 5, 5, { npcId: 'a' }), b = mk('npc', 5.1, 5, { npcId: 'b' });
  const c = mk('comp', 9, 9, { compId: 'c' }), k = mk('clerk', 9.2, 9, { shopId: 'er_shop' });
  const s = mk('npc', 20, 20, { npcId: 's', state: 'sleep', lying: true }), t = mk('comp', 20.1, 20, { compId: 't' });
  for (let i = 0; i < 60; i++) E.separate(1 / 30, { x: 10, y: 1, z: 10 });
  const gap = (p, q) => Math.hypot(p.body.pos.x - q.body.pos.x, p.body.pos.z - q.body.pos.z);
  assert.ok(gap(a, b) > SEP_R - 0.05, `two townsfolk apart (${gap(a, b).toFixed(2)})`);
  assert.ok(Math.abs(a.body.pos.x - 5) > 0.1 && Math.abs(b.body.pos.x - 5.1) > 0.1, 'both stepped');
  assert.deepEqual([k.body.pos.x, k.body.pos.z], [9.2, 9], 'the clerk stays behind the counter');
  assert.ok(gap(c, k) > SEP_R - 0.05);
  assert.deepEqual([s.body.pos.x, s.body.pos.z], [20, 20], 'the sleeper stays in bed');
  assert.ok(gap(s, t) > SEP_R - 0.05);
  // walking a path, nobody is pushed (they pass)
  const w1 = mk('npc', 30, 30, { npcId: 'w1', arrived: false }), w2 = mk('npc', 30.1, 30, { npcId: 'w2', path: [1] });
  E.separate(1 / 30, { x: 30, y: 1, z: 30 });
  assert.deepEqual([w1.body.pos.x, w2.body.pos.x], [30, 30.1]);
});

test('not into a wall: someone pushed toward one stays on their side', async () => {
  const { Entities } = await import('../js/game/entities.js');
  const g = { S: { npcs: {}, companions: {}, party: [] }, mode: 'explore', r: { scene: { add() {}, remove() {} } }, world: { isSolid: (x) => x >= 6 } };
  const E = new Entities(g);
  const model = () => ({ position: { set() {} }, rotation: {}, userData: {} });
  E.makeEnt('npc', model(), 5.5, 1, 5, { npcId: 'a', arrived: true });
  const b = E.makeEnt('comp', model(), 5.9, 1, 5, { compId: 'b' });
  for (let i = 0; i < 30; i++) E.separate(1 / 30, { x: 5, y: 1, z: 5 });
  assert.ok(b.body.pos.x < 6, 'not inside the wall');
});
