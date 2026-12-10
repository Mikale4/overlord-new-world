// The Roblox build's renderer (tools/roblox/js/renderer.js), run against its reference bridge, which keeps what would
// be on screen as data: the land's parts are its boxes, a building's cutaway takes out exactly what is above the cut,
// a voxel model's parts fill the same space as its mesh, and meshes in the scene show, move and hide as they should.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import { World } from '../js/world/world.js';
import { chunkBoxes, BOX } from '../js/render/boxes.js';
import { VX } from '../js/render/vox.js';
import { Renderer, chunkParts, cutParts, geometryParts } from '../tools/roblox/js/renderer.js';
import * as RB from '../tools/roblox/js/bridge.js';

const { PART } = RB;
const vol = (l) => { let v = 0; for (let i = 0; i < l.length; i += PART) v += l[i + 3] * l[i + 4] * l[i + 5]; return v; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

test('a cut takes out what is above it in its region, and nothing else', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const list = [];
  for (let n = 0; n < 200; n++) {
    const sx = 0.2 + rnd() * 4, sy = 0.2 + rnd() * 4, sz = 0.2 + rnd() * 4;
    list.push(rnd() * 10, rnd() * 10, rnd() * 10, sx, sy, sz, 0, 0, 0, 0x123456, 3, 0, 0);
  }
  const cut = { x0: 3, x1: 6.5, z0: 2, z1: 7, y: 4.25 };
  const out = cutParts(list, cut);
  // the volume that stays is the volume less its overlap with the region above the cut
  let gone = 0;
  for (let i = 0; i < list.length; i += PART) {
    const ov = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
    const [cx, cy, cz, sx, sy, sz] = list.slice(i, i + 6);
    gone += ov(cx - sx / 2, cx + sx / 2, cut.x0, cut.x1) * ov(cy - sy / 2, cy + sy / 2, cut.y, 1e9) * ov(cz - sz / 2, cz + sz / 2, cut.z0, cut.z1);
  }
  assert.ok(near(vol(out), vol(list) - gone, 1e-6), `kept ${vol(out)}, expected ${vol(list) - gone}`);
  // and no piece reaches into it
  for (let i = 0; i < out.length; i += PART) {
    const [cx, cy, cz, sx, sy, sz] = out.slice(i, i + 6);
    const inside = cx + sx / 2 > cut.x0 + 1e-9 && cx - sx / 2 < cut.x1 - 1e-9 && cz + sz / 2 > cut.z0 + 1e-9 && cz - sz / 2 < cut.z1 - 1e-9 && cy + sy / 2 > cut.y + 1e-9;
    assert.ok(!inside, `piece ${i / PART} is in the cut`);
    assert.equal(out[i + 9], 0x123456);
    assert.equal(out[i + 10], 3);
  }
  // only parts that the filter picks are cut
  const leaves = cutParts(list, cut, (l, i) => i % (2 * PART) === 0);
  for (let i = PART; i < list.length; i += 2 * PART) assert.ok(leaves.some((_, j) => j % PART === 0 && list.slice(i, i + PART).every((v, k) => v === leaves[j + k])), 'an unpicked part was changed');
});

test("a chunk's parts are its boxes, plants and props, at their places", () => {
  const world = new World({});
  for (const [cx, cz] of [[23, 21], [10, 10]]) {
    const { boxes, plants } = chunkBoxes(world, cx, cz);
    const near_ = chunkParts(world, cx, cz, false), far = chunkParts(world, cx, cz, true);
    assert.equal(near_.length - far.length, (plants.length / 6) * 2 * PART, 'two slabs a plant, only near');
    // the first parts are the boxes, centre and size from their corners
    for (let i = 0, j = 0; i < boxes.length; i += BOX, j += PART) {
      assert.ok(near(far[j], (boxes[i] + boxes[i + 3]) / 2) && near(far[j + 1], (boxes[i + 1] + boxes[i + 4]) / 2) && near(far[j + 5], boxes[i + 5] - boxes[i + 2]));
      assert.deepEqual(far.slice(j + 9, j + 12), boxes.slice(i + 6, i + 9));
    }
    // and every part lies in the chunk
    for (let j = 0; j < far.length; j += PART) {
      assert.ok(far[j] >= cx * 32 - 0.01 && far[j] <= cx * 32 + 32.01 && far[j + 2] >= cz * 32 - 0.01 && far[j + 2] <= cz * 32 + 32.01, `part ${j / PART} outside chunk ${cx},${cz}`);
    }
  }
});

test("a voxel model's parts fill its mesh's bounds, however it is turned", () => {
  const g = new VX.Grid();
  for (let x = -3; x <= 2; x++) for (let y = 0; y <= 4; y++) for (let z = -1; z <= 1; z++) if ((x + y + z) % 3) g.set(x, y, z, 0x804020 + ((x & 1) << 4));
  g.set(5, 2, 0, 0xffffff);
  for (const yaw of [0, Math.PI / 2, 0.4]) {
    const res = VX.meshGrid(g, 0.25, { offset: [0.5, 1, -0.5], yaw });
    const geo = res.lit;
    geo.computeBoundingBox();
    const l = geometryParts(geo);
    assert.ok(l && l.length, 'parts');
    // the parts' corners, turned as the bridge turns them, span the mesh's box
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < l.length; i += PART) {
      m.makeRotationFromEuler(new THREE.Euler(l[i + 6], l[i + 7], l[i + 8], 'XYZ'));
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        v.set(sx * l[i + 3] / 2, sy * l[i + 4] / 2, sz * l[i + 5] / 2).applyMatrix4(m);
        const p = [v.x + l[i], v.y + l[i + 1], v.z + l[i + 2]];
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
      }
    }
    const b = geo.boundingBox;
    assert.ok(near(lo[0], b.min.x, 1e-4) && near(lo[1], b.min.y, 1e-4) && near(lo[2], b.min.z, 1e-4), `yaw ${yaw}: low corner ${lo} vs ${b.min.toArray()}`);
    assert.ok(near(hi[0], b.max.x, 1e-4) && near(hi[1], b.max.y, 1e-4) && near(hi[2], b.max.z, 1e-4), `yaw ${yaw}: high corner ${hi} vs ${b.max.toArray()}`);
    // and as much as the voxels (each 0.25 on a side)
    assert.ok(near(vol(l), g.m.size * 0.25 ** 3, 1e-9), `volume ${vol(l)} for ${g.m.size} voxels`);
  }
});

test('the renderer draws the land, the camera and the light, and mirrors the scene', () => {
  RB.reset();
  const world = new World({});
  const r = new Renderer(null, { viewDistance: 1 });
  r.updateEnv(18.6, { rain: 0, cloud: 0.2 });
  for (let n = 0; n < 20 && r.updateChunks(world, 745, 700, 1e9) > 0; n++);
  assert.equal(r.chunks.size, 9, 'the chunks round the point');
  const land = RB.dump().parts.length;
  assert.ok(land > 1000, `land parts ${land}`);

  // a box in the scene shows where it stands, coloured by its material
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshLambertMaterial({ color: 0xff0000 }));
  box.position.set(745, 80, 700);
  r.scene.add(box);
  r.camera.position.set(740, 90, 710); r.camera.lookAt(745, 80, 700);
  r.render();
  let d = RB.dump();
  assert.equal(d.parts.length, land + 1);
  let p = d.parts[d.parts.length - 1];
  assert.deepEqual(p.p, [745, 80, 700]);
  assert.equal(p.colour, 0xff0000);
  assert.ok(near(Math.hypot(...p.y), 2), 'its height');
  assert.equal(d.camera.fov, 62);
  assert.ok(near(d.camera.m[9], 740) && near(d.camera.m[10], 90) && near(d.camera.m[11], 710), 'the camera stands where it was put');
  assert.equal(d.light.hour, 18.6);

  // it moves and turns with the mesh
  box.position.x += 3; box.rotation.y = Math.PI / 2;
  r.render();
  p = RB.dump().parts.at(-1);
  assert.ok(near(p.p[0], 748) && near(Math.abs(p.x[2]), 1) && near(p.x[0], 0), `moved and turned: ${JSON.stringify(p)}`);
  // and hides with it
  box.visible = false;
  r.render();
  assert.equal(RB.dump().parts.length, land);
  box.visible = true;
  r.render();
  assert.equal(RB.dump().parts.length, land + 1);
  r.scene.remove(box);
  r.render();
  assert.equal(RB.dump().parts.length, land);

  // a cutaway takes out what is above the cut in its box, and putting it back restores the land
  const cut = { x0: 740, z0: 695, x1: 750, z1: 705 };
  r.setCutaway(cut, 72);
  d = RB.dump();
  for (const q of d.parts) {
    if (q.x[1] || q.x[2] || q.z[0]) continue; // turned parts are kept or dropped whole
    const hx = Math.abs(q.x[0]) / 2, hy = Math.abs(q.y[1]) / 2, hz = Math.abs(q.z[2]) / 2;
    const inside = q.p[0] + hx > cut.x0 + 1e-6 && q.p[0] - hx < cut.x1 - 1e-6 && q.p[2] + hz > cut.z0 + 1e-6 && q.p[2] - hz < cut.z1 - 1e-6 && q.p[1] + hy > 72 + 1e-6;
    assert.ok(!inside, 'a part above the cut');
  }
  r.setCutaway(null);
  assert.equal(RB.dump().parts.length, land);

  // chunks out of view are let go
  for (let n = 0; n < 20 && r.updateChunks(world, 745 + 32 * 4, 700, 1e9) > 0; n++);
  assert.equal(r.chunks.size, 9);
  r.clearChunks();
  assert.equal(RB.dump().parts.length, 0);
});

test('instanced meshes are drawn one copy per instance, tinted by their colours', () => {
  RB.reset();
  const r = new Renderer(null, {});
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 4);
  for (let i = 0; i < 4; i++) { m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 2, 0, 0)); m.setColorAt(i, new THREE.Color(i / 4, 0, 1)); }
  m.count = 3;
  r.scene.add(m);
  r.render();
  const d = RB.dump().parts;
  assert.equal(d.length, 3);
  assert.deepEqual(d.map((p) => p.p[0]), [0, 2, 4]);
  assert.deepEqual(d.map((p) => p.colour & 0xff), [255, 255, 255]);
  assert.ok(d[2].colour >> 16 > 120 && d[2].colour >> 16 < 135, `red ${d[2].colour >> 16}`);
});
