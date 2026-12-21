// Trap Trick's land (js/tt/land.js): her places baked ahead (tools/bake_tt.mjs) unpack into the very meshes her voxel kit
// builds (render/vox.js), Vivid or Legacy; the baked places are whole and load; levels of detail and small things are
// drawn by distance.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from '../vendor/three/three.module.min.js';
import { VX } from '../js/render/vox.js';
import { packQuads } from '../tools/tt_pack.mjs';
import { decodePart, placeFrom, TTStage, TT_LOD } from '../js/tt/land.js';

// a lumpy little thing: a box with a hole, a step, glowing bits, fine paint split in thirds, merged faces
function lump(merge, fine) {
  const g = new VX.Grid();
  for (let x = -4; x <= 4; x++) for (let y = 0; y <= 5; y++) for (let z = -3; z <= 3; z++) {
    if (Math.abs(x) < 2 && y > 1 && y < 4) continue;
    if (y === 5 && x > 1) continue;
    g.set(x, y, z, (x + z) & 1 ? 0x8a5a3a : 0xc8b8a0);
  }
  g.set(0, 6, 0, VX.glow(0xffd070)); g.set(3, 6, -3, 0x2f5fbf);
  if (merge) g.merge = true;
  if (fine) g.tex = { test: (x, y, z) => (z === 3 ? 3 : 0), color: (px, py) => (Math.floor(px * 3) + Math.floor(py * 3)) & 1 ? 0xff0000 : -1 };
  return g;
}
// every triangle of a geometry by where its corners are (each triangle's corners rotated to start at its smallest, so
// two meshes cut the same way compare equal however their corners are numbered), with the colour at each corner
function tris(geo) {
  const p = geo.attributes.position, c = geo.attributes.color, ix = geo.index, out = new Map();
  const at = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join(',');
  for (let t = 0; t < ix.count; t += 3) {
    const v = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)], k = v.map(at), m = k.indexOf([...k].sort()[0]), o = [m, (m + 1) % 3, (m + 2) % 3];
    const key = o.map((j) => k[j]).join(' ');
    out.set(key, (out.get(key) || []).concat([o.map((j) => [c.getX(v[j]), c.getY(v[j]), c.getZ(v[j])])]));
  }
  return out;
}
// the same triangles, the same way round, coloured alike (the bake keeps each corner's shade to 1/200)
function sameMesh(a, b, what) {
  const A = tris(a), B = tris(b);
  assert.deepEqual([...A.keys()].sort(), [...B.keys()].sort(), what + ': the same triangles');
  for (const [key, list] of A) {
    const other = B.get(key);
    assert.equal(list.length, other.length);
    list.forEach((cs, i) => cs.forEach((cc, j) => cc.forEach((v, ch) => assert.ok(Math.abs(v - other[i][j][ch]) < 0.012, what + ': coloured alike ' + v + ' ' + other[i][j][ch]))));
  }
}
function roundTrip(grid, s, vivid, opts = {}) {
  const was = VX.LOOK.vivid;
  VX.LOOK.vivid = vivid;
  try {
    const direct = VX.meshGrid(grid, s, opts), raw = VX.meshGrid(grid, s, { ...opts, raw: true });
    for (const part of ['lit', 'glow']) {
      if (!direct[part]) { assert.equal(raw[part], null); continue; }
      const Q = packQuads(raw[part]);
      const bin = new Uint8Array(Q.F.byteLength + Q.P.byteLength + Q.C.byteLength + Q.K.byteLength + 8);
      let off = 0;
      const put = (ta) => { off = (off + 3) & ~3; bin.set(new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength), off); const at = off; off += ta.byteLength; return at; };
      const rec = { n: Q.n, L: Q.L, F: put(Q.F), P: put(Q.P), C: put(Q.C), K: put(Q.K) };
      const geo = decodePart(bin, rec, s, vivid);
      sameMesh(geo, direct[part], part + ' unpacks as built');
      // and every triangle still faces out the way its normal says
      const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      for (let t = 0; t < ix.count; t += 3) {
        a.fromBufferAttribute(p, ix.getX(t)); b.fromBufferAttribute(p, ix.getX(t + 1)); c.fromBufferAttribute(p, ix.getX(t + 2));
        const f = b.sub(a).cross(c.sub(a));
        assert.ok(f.dot(new THREE.Vector3().fromBufferAttribute(n, ix.getX(t))) > 0, 'faces out');
      }
    }
  } finally { VX.LOOK.vivid = was; }
}

test('a baked mesh unpacks into the mesh her voxel kit builds: Vivid and Legacy, merged, finely painted, offset', () => {
  roundTrip(lump(false, false), 0.024, true, { offset: [-0.5, -0.5, -0.5] });
  roundTrip(lump(false, false), 0.024, false, { offset: [-0.5, -0.5, -0.5] });
  roundTrip(lump(true, false), 0.096, true, { offset: [0, -0.5, 0] });
  roundTrip(lump(false, true), 0.048, true, {});
  roundTrip(lump(true, true), 0.048, false, { offset: [-0.5, -0.5, -0.5] });
});

const PLACES = ['town', 'garden', 'farm', 'academy'];
const load = (name) => placeFrom(JSON.parse(fs.readFileSync(`assets/tt/${name}.json`, 'utf8')), zlib.gunzipSync(fs.readFileSync(`assets/tt/${name}.bin.gz`)));

test('her four places are baked whole: pieces, pictures, and the data the land needs', () => {
  for (const name of PLACES) {
    const P = load(name);
    assert.ok(P.pieces.length > 100, name + ' pieces');
    for (const pc of P.pieces) assert.ok(P.kinds[pc.k], name + ' piece of a baked kind');
    for (const pl of P.planes) if (pl.img) assert.ok(fs.existsSync('assets/tt/' + pl.img), pl.img);
    for (const k of P.kinds) for (const L of k.lods) for (const part of ['lit', 'glow']) if (L[part]) assert.ok(L[part].K + L[part].n * 4 <= P.bin.length, 'inside the packed file');
    assert.ok(Array.isArray(P.data.colliders), name + ' colliders');
  }
  const T = load('town');
  assert.equal(T.data.npcs.length, 22); assert.ok(T.data.walk.length >= 5); assert.ok(T.data.door);
  const A = load('academy');
  assert.ok(A.data.floors && A.data.ramps && A.data.rooms, 'the Academy keeps its floors, ramps and rooms');
});

test('the stage draws her full detail close by, coarser far off, and small things only near', () => {
  const P = load('town'), scene = new THREE.Scene(), st = new TTStage(P, scene, { texture: () => new THREE.Texture() }); // (no pictures to load here)
  st.update({ x: 0, y: 1.6, z: 0 }, 0.016);
  const lodAt = (pc) => pc.lod;
  const near = st.pieces.filter((pc) => !pc.near && pc.kind.lods.length === 3 && pc.g.position.length() - pc.r < 5);
  const far = st.pieces.filter((pc) => !pc.near && pc.kind.lods.length === 3 && pc.g.position.distanceTo(new THREE.Vector3(0, 1.6, 0)) - pc.r > TT_LOD.far + 5);
  assert.ok(near.length && far.length, 'some pieces near and some far');
  for (const pc of near) assert.equal(lodAt(pc), 0);
  for (const pc of far) assert.equal(lodAt(pc), 2);
  const smallNear = st.pieces.filter((pc) => pc.near && pc.g.position.length() < 12);
  assert.ok(smallNear.length && smallNear.every((pc) => pc.g.visible), 'small things close by are drawn');
  st.update({ x: 95, y: 1.6, z: 0 }, 1); // out past the lookout, far from the square
  assert.ok(smallNear.every((pc) => !pc.g.visible), 'small things far off are not');
  const before = st.geos.size;
  st.update({ x: 300, y: 1.6, z: 300 }, TT_LOD.keep + 1); // walk far away: what the square used is let go
  st.update({ x: 300, y: 1.6, z: 300 }, TT_LOD.keep + 1);
  assert.ok(st.geos.size < before, 'meshes no piece uses are let go');
  st.dispose();
  assert.equal(scene.children.length, 0);
});
