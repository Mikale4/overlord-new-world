// Quarter-metre ground: low tops of ground where the land stands between whole blocks, how they stand, how they are
// drawn and how bodies walk on them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world/world.js';
import { meshChunk } from '../js/world/mesher.js';
import { moveBody, findPath } from '../js/game/physics.js';
import { heightAt, WORLD } from '../js/world/geo.js';
import { B } from '../js/data/blocks.js';

const w = new World({});
// a column with a low top, its height and the quarters it stands
function lowTop(cx = 12, cz = 12, want = 0) {
  const c = w.getChunk(cx, cz);
  for (let i = 0; i < 1024; i++) {
    const pt = c.part[i];
    if (!pt || (want && (pt & 3) !== want)) continue;
    const x = cx * 32 + (i & 31), z = cz * 32 + (i >> 5), y = pt >> 2;
    if (w.fill(x, y, z) < 1) return { x, z, y, q: pt & 3 };
  }
  return null;
}

test('the ground follows the land a quarter block at a time', () => {
  let n = 0, all = 0;
  for (let cx = 10; cx < 14; cx++) for (let cz = 10; cz < 14; cz++) {
    const c = w.getChunk(cx, cz);
    for (let i = 0; i < 1024; i++) {
      all++;
      const pt = c.part[i];
      if (!pt) continue;
      n++;
      const x = cx * 32 + (i & 31), z = cz * 32 + (i >> 5), hf = heightAt(x, z);
      // the low top stands on the last whole block, and as high as the land's own height, to the quarter below it
      assert.equal(pt >> 2, Math.floor(hf) + 1);
      assert.equal(pt & 3, Math.floor((hf - Math.floor(hf)) * 4 + 1e-6));
    }
  }
  assert.ok(n > all * 0.2, `low tops on ${n} of ${all} columns`);
  for (const q of [1, 2, 3]) {
    const t = lowTop(12, 12, q);
    assert.ok(t, `a low top of ${q} quarters`);
    assert.equal(w.fill(t.x, t.y, t.z), q / 4);
    // someone standing over it stands on it, not on the cell above
    assert.equal(w.floorY(t.x, t.y + 1, t.z), t.y + q / 4);
    assert.equal(w.floorY(t.x, w.surfaceY(t.x, t.z), t.z), t.y + q / 4);
  }
});

test('something solid set on a low top makes it a whole block; grass and bushes sit down on it', () => {
  const t = lowTop(13, 11);
  const above = w.getBlock(t.x, t.y + 1, t.z);
  w.setBlock(t.x, t.y + 1, t.z, B.PLANKS, false);
  assert.equal(w.fill(t.x, t.y, t.z), 1);
  w.setBlock(t.x, t.y + 1, t.z, B.TALLGRASS, false);
  assert.equal(w.fill(t.x, t.y, t.z), t.q / 4);
  w.setBlock(t.x, t.y + 1, t.z, above, false);
  // a tree's trunk where the low top would be: no low top there
  const c = w.getChunk(13, 11);
  for (let i = 0; i < 1024; i++) {
    const pt = c.part[i];
    if (!pt) continue;
    const x = 13 * 32 + (i & 31), z = 11 * 32 + (i >> 5);
    if (w.getBlock(x, pt >> 2, z) === B.LOG) assert.equal(w.fill(x, pt >> 2, z), 1);
  }
});

test('low tops are drawn as high as they stand, plants on them sit down with them', () => {
  const t = lowTop(12, 12, 1);
  const m = meshChunk(w, 12, 12), lx = t.x - 12 * 32, lz = t.z - 12 * 32;
  // the top face of the low block: four corners at y + a quarter over its column
  let corners = 0;
  const P = m.opaque.pos, N = m.opaque.nrm;
  for (let i = 0; i < P.length / 3; i++) {
    if (N[i * 3 + 1] !== 127) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (x >= lx && x <= lx + 1 && z >= lz && z <= lz + 1 && Math.abs(y - (t.y + 0.25)) < 1e-5) corners++;
  }
  assert.ok(corners >= 4, `top corners at ${t.y + 0.25}: ${corners}`);
  // nothing in the chunk drawn at the whole block's top over a low top (no face hides inside the air above it)
  const tops = new Set();
  for (let i = 0; i < P.length / 3; i++) if (N[i * 3 + 1] === 127) tops.add(`${Math.floor(P[i * 3])},${Math.floor(P[i * 3 + 2])},${P[i * 3 + 1]}`);
  assert.ok(!tops.has(`${lx},${lz},${t.y + 1}`));
  // a crossed plant over a low top has its foot on it
  const c = w.getChunk(12, 12), CP = m.cross?.pos;
  let checked = 0;
  if (CP) for (let i = 0; i < 1024 && checked < 3; i++) {
    const pt = c.part[i];
    if (!pt || w.fill(12 * 32 + (i & 31), pt >> 2, 12 * 32 + (i >> 5)) === 1) continue;
    const y = (pt >> 2) + 1;
    if (w.getBlock(12 * 32 + (i & 31), y, 12 * 32 + (i >> 5)) !== B.TALLGRASS) continue;
    const foot = y - 1 + (pt & 3) / 4, x0 = i & 31, z0 = i >> 5;
    let hit = false;
    for (let v = 0; v < CP.length / 3; v++) if (Math.floor(CP[v * 3]) === x0 && Math.abs(CP[v * 3 + 2] - z0 - 0.5) < 0.5 && Math.abs(CP[v * 3 + 1] - foot) < 1e-5) hit = true;
    assert.ok(hit, `grass at ${x0},${z0} stands at ${foot}`);
    checked++;
  }
  assert.ok(checked > 0);
});

test('a body walks up and down slopes a quarter at a time and stands on the low tops', () => {
  for (const [sx, sz, dx, dz] of [[390, 400, 1, 0], [400, 390, 0, 1], [700, 500, 0, 1]]) {
    const y0 = w.surfaceY(sx, sz);
    const body = { pos: { x: sx + 0.5, y: y0, z: sz + 0.5 }, vel: { x: 0, y: 0, z: 0 }, onGround: false };
    for (let i = 0; i < 30; i++) moveBody(w, body, { x: 0, z: 0 }, 1 / 60);
    assert.equal(body.pos.y, w.floorY(sx, y0, sz));
    let maxDy = 0, prev = body.pos.y, air = 0;
    for (let i = 0; i < 60 * 6; i++) {
      moveBody(w, body, { x: dx * 4, z: dz * 4 }, 1 / 60);
      maxDy = Math.max(maxDy, Math.abs(body.pos.y - prev)); prev = body.pos.y;
      if (!body.onGround) air++;
    }
    assert.ok(Math.hypot(body.pos.x - sx - 0.5, body.pos.z - sz - 0.5) > 20, 'it got somewhere');
    assert.ok(maxDy <= 0.26, `no hops: ${maxDy}`);
    assert.ok(air < 10, `on the ground: ${air} frames off it`);
  }
});

test('paths still run over low tops, and the battle grid knows where feet stand', async () => {
  const p = findPath(w, 390.5, w.surfaceY(390, 400), 400.5, 410, w.surfaceY(410, 400), 400);
  assert.ok(p && p.complete);
  const { gridFromWorld } = await import('../js/rpg/combat.js');
  const t = lowTop(12, 12, 2);
  const G = gridFromWorld(w, t.x, t.z, t.y + 1, 13, 11);
  const i = (t.z - G.oz) * G.w + (t.x - G.ox);
  assert.equal(G.height[i], t.y + 1);
  assert.equal(G.floor[i], t.y + 0.5);
  assert.ok(WORLD.CS === 32);
});

test('Arwintar, Re-Estize, your land and the Tomb have low ground too, and nothing built stands sunk in it', async () => {
  const { CityGenerator } = await import('../js/world/arwintar.js');
  const { CapitalGenerator } = await import('../js/world/reestize.js').then((m) => ({ CapitalGenerator: Object.values(m).find((v) => typeof v === 'function' && /Generator/.test(v.name)) }));
  const { EstateGenerator } = await import('../js/world/estate.js').then((m) => ({ EstateGenerator: Object.values(m).find((v) => typeof v === 'function' && /Generator/.test(v.name)) }));
  const { TombGenerator } = await import('../js/world/tomb.js');
  const places = { arwintar: new CityGenerator({}), reestize: new CapitalGenerator({}), land: new EstateGenerator({}, { site: 'hills' }), tomb: new TombGenerator({}) };
  for (const [name, gen] of Object.entries(places)) {
    const W = new World({}, gen);
    let low = 0, q = new Set();
    for (let cx = 0; cx < Math.ceil(W.X / 32); cx++) for (let cz = 0; cz < Math.ceil(W.Z / 32); cz++) {
      const c = W.getChunk(cx, cz);
      for (let i = 0; i < 1024; i++) {
        const pt = c.part[i];
        if (!pt) continue;
        const x = cx * 32 + (i & 31), z = cz * 32 + (i >> 5), y = pt >> 2, f = W.fill(x, y, z);
        if (f < 1) { low++; q.add(pt & 3); assert.equal(W.floorY(x, y + 1, z), y + f, `${name}: feet stand on the low top at ${x},${z}`); }
        // a wall, a floor or a tree trunk set over it makes it whole again
        if (W.isSolid?.(x, y + 1, z)) assert.equal(f, 1, `${name}: nothing solid stands on a low top at ${x},${z}`);
      }
    }
    assert.ok(low > 500, `${name}: ${low} low tops`);
    assert.deepEqual([...q].sort(), [1, 2, 3], `${name}: a quarter, a half and three quarters`);
  }
});

test('a stepped roof is drawn as slopes down to the eaves; the ridge stays whole; nothing else changes', () => {
  const CS = 32, H = WORLD.H;
  const mk = () => ({ cx: 0, cz: 0, data: new Uint8Array(CS * CS * H), biome: new Uint8Array(CS * CS), heights: new Int16Array(CS * CS), part: new Uint16Array(CS * CS), top: new Int16Array(CS * CS).fill(12), version: 0 });
  const c = mk(), set = (x, y, z, b) => { c.data[(y * CS + z) * CS + x] = b; };
  // a gable roof running along x: eaves at z 5 and 9 (y 10), a step at z 6 and 8 (y 11), the ridge at z 7 (y 12)
  for (let x = 5; x <= 10; x++) for (const [z, y] of [[5, 10], [6, 11], [7, 12], [8, 11], [9, 10]]) set(x, y, z, B.ROOF_RED);
  // and a plain stone wall beside it, two blocks high, which must stay square
  for (let x = 14; x <= 16; x++) { set(x, 10, 7, B.STONE); set(x, 11, 7, B.STONE); }
  const m = meshChunk({ X: CS, Z: CS, getChunk: () => c }, 0, 0).opaque;
  const verts = [];
  for (let i = 0; i < m.pos.length / 3; i++) verts.push({ x: m.pos[i * 3], y: m.pos[i * 3 + 1], z: m.pos[i * 3 + 2], nx: m.nrm[i * 3] / 127, ny: m.nrm[i * 3 + 1] / 127, nz: m.nrm[i * 3 + 2] / 127 });
  const near = (a, b) => Math.abs(a - b) < 0.02;
  // the step at z 6 slopes down toward -z: its top runs from y 12 at z 7 to y 11 at z 6, and faces up and out
  const s6 = verts.filter((v) => v.x >= 5 && v.x <= 11 && v.z >= 6 && v.z <= 7 && near(v.ny, Math.SQRT1_2) && near(v.nz, -Math.SQRT1_2));
  assert.ok(s6.length >= 4, 'the near slope');
  assert.ok(s6.some((v) => near(v.z, 6) && near(v.y, 11)) && s6.some((v) => near(v.z, 7) && near(v.y, 12)));
  const s8 = verts.filter((v) => v.z >= 8 && v.z <= 9 && near(v.ny, Math.SQRT1_2) && near(v.nz, Math.SQRT1_2));
  assert.ok(s8.length >= 4, 'and the far one, toward +z');
  // the eaves slope too, from y 11 down to y 10
  assert.ok(verts.some((v) => near(v.z, 5) && near(v.y, 10) && near(v.ny, Math.SQRT1_2)), 'the eave');
  // no upright face is left on a downhill side of a step (the slope replaces it)
  assert.ok(!verts.some((v) => near(v.nz, -1) && v.z > 5.5 && v.z < 6.5 && v.x > 5 && v.x < 11 && v.y > 11.5), 'no riser at the step');
  // the ridge keeps its flat top at y 13
  assert.ok(verts.some((v) => near(v.z, 7) && near(v.y, 13) && near(v.ny, 1)) && verts.some((v) => near(v.z, 8) && near(v.y, 13) && near(v.ny, 1)), 'the ridge');
  // the stone wall is untouched: a flat top and square sides
  const wall = verts.filter((v) => v.x >= 14 && v.x <= 17);
  assert.ok(wall.length && wall.every((v) => near(Math.abs(v.nx) + Math.abs(v.ny) + Math.abs(v.nz), 1)), 'a wall is still square');
});

test('wedged inside a tree\'s needles (built round you after you walked in): the player gets out; nobody else is moved', async () => {
  const { unwedge, bodyFits } = await import('../js/game/physics.js');
  // the low pines by the mine, where a walker can find itself shut in: needles a block and a quarter over the ground
  w.getBlock(512, 30, 120);
  const at = () => ({ pos: { x: 512.5, y: 31.5, z: 120.5 }, vel: { x: 0, y: 0, z: 0 }, onGround: true });
  assert.ok(!bodyFits(w, 512.5, 31.5, 120.5), 'shut in there');
  const npc = at();
  for (let i = 0; i < 60; i++) moveBody(w, npc, { x: 6, z: 6 }, 1 / 30, {});
  assert.deepEqual([npc.pos.x, npc.pos.z], [512.5, 120.5], 'without it every way is refused');
  const you = at();
  for (let i = 0; i < 60; i++) moveBody(w, you, { x: 6, z: 6 }, 1 / 30, { unwedge: true });
  assert.ok(bodyFits(w, you.pos.x, you.pos.y, you.pos.z) && Math.hypot(you.pos.x - 512.5, you.pos.z - 120.5) > 2, `out and walking (${you.pos.x.toFixed(1)}, ${you.pos.z.toFixed(1)})`);
  // standing free, nothing happens
  const free = { pos: { ...you.pos }, vel: { x: 0, y: 0, z: 0 }, onGround: true };
  assert.equal(unwedge(w, free), false);
  assert.deepEqual(free.pos, you.pos);
});
