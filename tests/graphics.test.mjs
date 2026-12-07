// Settings > Graphics (render/quality.js): Quality unless you choose Fast, never picked for you; and the far
// stand-ins that Fast draws people with past 30 m (render/lod.js): one mesh in the model's own material, the same
// size and place, standing or lying as they are, and the full model back when you come close.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const THREE = await import('../vendor/three/three.module.min.js');
const QL = await import('../js/render/quality.js');
const M = await import('../js/render/models.js');
const L = await import('../js/render/lod.js');
const { DEFAULT_SETTINGS } = await import('../js/game/game.js');

const drawn = (m) => { let meshes = 0, tris = 0; m.updateMatrixWorld(true); m.traverseVisible((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { meshes, tris }; };
const box = (m) => { const b = new THREE.Box3(); m.updateMatrixWorld(true); m.traverseVisible((o) => { if (o.isMesh && o !== m.userData.shadow) b.expandByObject(o); }); return b; };

test('Graphics is Quality unless you choose Fast; Fast caps the render scale and the view', () => {
  assert.equal(DEFAULT_SETTINGS.graphics, 'quality');
  assert.equal(QL.graphicsOf({}), 'quality', 'nothing chosen: Quality, on a phone or not');
  assert.equal(QL.graphicsOf({ graphics: 'auto' }), 'quality', 'an old or unknown value is Quality too');
  assert.equal(QL.graphicsOf({ graphics: 'fast' }), 'fast');
  const q = { ...DEFAULT_SETTINGS }, f = { ...DEFAULT_SETTINGS, graphics: 'fast' };
  assert.equal(QL.renderScale(q), q.pixelRatio, 'Quality keeps your render scale');
  assert.equal(QL.viewChunks({ ...q, viewDistance: 6 }), 6, 'and your view distance');
  assert.equal(QL.renderScale(f), 1);
  assert.equal(QL.renderScale({ ...f, pixelRatio: 0.75 }), 0.75, 'a lower scale you chose stays');
  assert.equal(QL.viewChunks({ ...f, viewDistance: 6 }), 3);
  // Quality draws everyone as before: nobody swapped for a stand-in, shadows at any distance, the film look
  const Q = QL.profileOf(q);
  assert.equal(Q.lod, Infinity); assert.equal(Q.shadows, Infinity); assert.equal(Q.fx, true); assert.equal(Q.fogCull, false);
});

test('a far person is one mesh in their own material, the same size, a fraction of the triangles', () => {
  M.setDetailedPeople(true);
  const h = M.humanoid({ race: 'human', sex: 'm', armor: 'plate', weapon: 'sword', shield: 'round' });
  h.position.set(100, 20, 50); h.rotation.y = 1.2;
  const near = drawn(h), nb = box(h);
  L.lodBudget(1);
  assert.equal(L.setFar(h, true), true);
  const far = drawn(h), fb = box(h);
  assert.equal(far.meshes, 2, 'the body and its shadow');
  assert.ok(far.tris < near.tris / 2, `${far.tris} triangles against ${near.tris}`);
  const body = h.userData.far.children[0];
  assert.equal(body.material, h.userData.mat, 'drawn in the model\'s own material (a hit flash or a glow still shows)');
  for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(fb.getSize(new THREE.Vector3())[k] - nb.getSize(new THREE.Vector3())[k]) < 0.6, `about the same ${k} size`);
  assert.ok(fb.getCenter(new THREE.Vector3()).distanceTo(nb.getCenter(new THREE.Vector3())) < 0.4, 'and in the same place');
  // close again: the real model, every part back
  assert.equal(L.setFar(h, false), false);
  assert.deepEqual(drawn(h), near);
  assert.ok(!h.children.includes(undefined));
});

test('the stand-in lies down with them, and is built only within the frame\'s budget', () => {
  M.setDetailedPeople(true);
  const h = M.humanoid({ race: 'elf', sex: 'f', armor: 'robe' });
  L.lodBudget(0);
  assert.equal(L.setFar(h, true), false, 'no budget left this frame: still drawn in full');
  assert.ok(drawn(h).meshes > 2);
  L.lodBudget(1); L.setFar(h, true);
  const standing = box(h).getSize(new THREE.Vector3());
  L.setFar(h, false);
  M.animate(h, 1, 'sleep');
  L.lodBudget(1); L.setFar(h, true);
  const lying = box(h).getSize(new THREE.Vector3());
  assert.ok(lying.y < standing.y * 0.7, `lying down (${lying.y.toFixed(2)} m high, standing ${standing.y.toFixed(2)})`);
  // disposing the model lets the stand-in's geometry go too
  let freed = 0;
  for (const g of h.userData.farGeos) g.addEventListener('dispose', () => freed++);
  M.disposeModel(h);
  assert.ok(freed >= 1);
});

test('a mirrored part keeps its faces outward once merged', () => {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count * 3).fill(1), 3));
  const root = new THREE.Group(), a = new THREE.Mesh(geo, mat), b = new THREE.Mesh(geo, mat);
  b.scale.x = -1; b.position.x = 3;
  root.add(a, b);
  const [[m, g]] = L.mergeModel(root);
  assert.equal(m, mat);
  const P = g.attributes.position, N = g.attributes.normal, I = g.index, v = (i) => new THREE.Vector3().fromBufferAttribute(P, i);
  for (let t = 0; t < I.count; t += 3) {
    const [i0, i1, i2] = [I.getX(t), I.getX(t + 1), I.getX(t + 2)];
    const face = v(i1).sub(v(i0)).cross(v(i2).sub(v(i0)));
    assert.ok(face.dot(new THREE.Vector3().fromBufferAttribute(N, i0)) > 0, `triangle ${t / 3} faces out`);
  }
});

test('monsters merge as they stand', async () => {
  const { modelForMonster } = await import('../js/game/entities.js');
  for (const mid of ['wolf', 'skeleton', 'goblin']) {
    const m = modelForMonster(mid), before = drawn(m);
    L.lodBudget(1);
    assert.equal(L.setFar(m, true), true, mid);
    const after = drawn(m);
    assert.ok(after.meshes <= 3 && after.meshes < before.meshes, `${mid}: ${before.meshes} meshes, now ${after.meshes}`);
  }
});
