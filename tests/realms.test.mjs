// The worlds inside Gojo's and Sukuna's domains (#460, #461) and the second face of Sukuna's own body (#462).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { readShrine, shrineModel, heapSpots, footDist, SHRINE } = await import('../js/render/malevolentShrine.js');
const { REALMS } = await import('../js/render/realms.js');
const FILE = new URL('../assets/domains/shrine.bin.gz', import.meta.url), kit = () => readShrine(new Uint8Array(zlib.gunzipSync(fs.readFileSync(FILE))));
const drawn = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n += (m.geometry.index?.count || m.geometry.attributes.position.count) / 3 * (m.count ?? 1); }); return n; };

test('the packed shrine holds every part, fine and coarse, and is small enough to fetch', () => {
  const K = kit();
  for (const k of ['house', 'horns', 'trees', 'heap', 'skull', 'skullDark', 'hung']) { assert.ok(K[k]?.list.lit, k); assert.ok(K[k + '~']?.list.lit, k + '~'); assert.ok(K[k + '~'].list.lit.n < K[k].list.lit.n, k + ' is coarser'); }
  assert.ok(fs.statSync(FILE).size < 1.2e6);
});

test('the shrine stands whole, and a phone is given a much lighter one', () => {
  const K = kit(), full = shrineModel(K), lean = shrineModel(K, { lean: true });
  assert.ok(drawn(full) < 760000, 'full ' + drawn(full)); assert.ok(drawn(lean) < 180000, 'lean ' + drawn(lean));
  full.updateMatrixWorld(true); let top = 0, wide = 0;
  full.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; for (const v of [...b.min.toArray(), ...b.max.toArray()]) assert.ok(Number.isFinite(v)); top = Math.max(top, b.max.y); wide = Math.max(wide, b.max.x, -b.min.x); });
  assert.ok(top > 15 && top < 24, 'high ' + top); assert.ok(wide > SHRINE.eaveX - 1.5, 'wide ' + wide);
});

test('the skulls lie round the foot of it, none inside the walls and none before the mouth', () => {
  const L = heapSpots(100); assert.equal(L.length, 100);
  for (const s of L) { const d = footDist(s.x, s.z); assert.ok(d > 0.3 && d <= SHRINE.heap, 'at ' + s.x + ',' + s.z); }
  assert.ok(L.some((s) => s.dark) && L.some((s) => !s.dark)); assert.deepEqual(heapSpots(100), L);
});

test('both domains have a world of their own', () => assert.deepEqual(Object.keys(REALMS).sort(), ['shrine', 'void']));

test('nothing in the skies is measured by an angle that does not meet itself', () => {
  const src = fs.readFileSync(new URL('../js/render/realms.js', import.meta.url), 'utf8');
  assert.ok(!/noise\(vec2\((az|a)\*/.test(src)); // (a line down the sky where the circle closes)
});

test("Sukuna's own body: two ringed eyes in the thing over the right half of his face, one above the other", async () => {
  const H = await import('../js/render/sorcererHeads.js');
  const cells = new Map(); H.mask({ set(x, y, z, c) { const k = [x, y].join(); if (z > (cells.get(k)?.z ?? -99)) cells.set(k, { z, c }); } }); // (what is seen of it from in front)
  const red = [...cells].filter(([, v]) => v.c === 0xf0463c).map(([k]) => k.split(',').map(Number)); assert.ok(red.length > 30);
  assert.ok(red.every(([x]) => x < 0)); // his right
  const ys = red.map(([, y]) => y).sort((a, b) => a - b), gap = Math.max(...ys.slice(1).map((y, i) => y - ys[i])); assert.ok(gap >= 3, 'two of them');
});
