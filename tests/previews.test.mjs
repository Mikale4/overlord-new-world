// The see-through previews of other lands over the places you set out from (js/data/previews.js, js/render/previews.js,
// js/game/viewstones.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { World } from '../js/world/world.js';
import { cityGenerator } from '../js/world/cities.js';
import { PLACES } from '../js/world/geo.js';
import { TT_TRAIL } from '../js/world/thistlewick.js';
import { REGIONS } from '../js/data/regions.js';
import { EDGES, edgeOf } from '../js/rpg/travel.js';
import { B, BLOCKS } from '../js/data/blocks.js';
import { PROP } from '../js/world/props.js';
import { PREVIEWS, previewsOn, previewWords, waysOut } from '../js/data/previews.js';
import { readView, halfView, viewFaces, groundOf } from '../js/render/previews.js';

const S0 = () => ({ flags: {}, t: 0 });

test('every land beyond the borderlands has a preview where you set out for it', () => {
  for (const id of Object.keys(REGIONS)) {
    const V = Object.values(PREVIEWS).find((v) => v.region === id), E = PLACES[edgeOf(id)];
    assert.ok(V, `${id} has a preview`);
    assert.equal(V.map, 'world');
    assert.ok(Math.hypot(V.x - E.x, V.z - E.z) < EDGES[edgeOf(id)].r + 25, `${id}'s floats by the road that goes there`);
  }
  const T = PREVIEWS.tt_town;
  assert.ok(Math.hypot(T.x - TT_TRAIL.sign[0], T.z - TT_TRAIL.sign[1]) < 2, 'Thistlewick floats over its signpost by the inn');
  for (const id of ['land', 'holy_north', 'tt_farm', 'tt_academy']) assert.ok(PREVIEWS[id], id);
});

test('each has a little model of its own, light enough to load', () => {
  for (const V of Object.values(PREVIEWS)) {
    const z = fs.readFileSync(`assets/views/${V.model}.bin.gz`);
    assert.ok(z.length < 60000, `${V.id}: ${z.length} bytes`);
    const D = readView(new Uint8Array(zlib.gunzipSync(z)));
    assert.equal(D.cells.length, D.nx * D.ny * D.nz);
    assert.ok(D.cells.every((c) => c <= D.pal.length / 3), 'every cell has a colour');
    const F = viewFaces(D), H = viewFaces(halfView(D));
    assert.ok(F.quads > 3000 && F.quads < 60000, `${V.id}: ${F.quads} faces`);
    assert.ok(H.quads < F.quads / 2, 'less than half as many on Fast');
    assert.ok(F.pos.every((v, i) => i % 4 === 3 || v <= [D.nx, D.ny, D.nz][i % 4]));
    const g = groundOf(D); assert.ok(g > 1 && g < D.ny - 3, `${V.id}: buildings stand over its ground (${g} of ${D.ny})`);
  }
});

test('a view stone stands under each on real ground, with room round it, and can be used', () => {
  assert.equal(BLOCKS[B.VIEW_STONE].interact, 'viewstone');
  assert.ok(PROP[B.VIEW_STONE], 'it has a model');
  const maps = { world: new World({}), holy: new World({}, cityGenerator('holy', {})) };
  for (const [m, w] of Object.entries(maps)) for (const V of previewsOn(m)) {
    if (V.bare) continue;
    const x = Math.floor(V.x), z = Math.floor(V.z);
    let y = 78; while (y > 0 && w.getBlock(x, y, z) !== B.VIEW_STONE) y--;
    assert.ok(y > 0, `${V.id}: a stone at ${x}, ${z}`);
    assert.equal(w.getBlock(x, y - 1, z), B.VIEW_STONE, 'two blocks high');
    assert.ok(BLOCKS[w.getBlock(x, y - 2, z)].solid && w.getBlock(x, y - 2, z) !== B.LEAVES, `${V.id}: on the ground`);
    let open = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [-2, -1, 0]) if (w.standable(x + a, y - 1 + dy + 1, z + b)) { open++; break; }
    assert.ok(open >= 2, `${V.id}: you can walk up to it (${open} sides)`);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let k = Math.ceil(V.up - 2.5); k < V.up + 3; k++) assert.ok(!BLOCKS[w.getBlock(x + a, y - 1 + k, z + b)]?.solid, `${V.id}: nothing stands where it floats (${BLOCKS[w.getBlock(x + a, y - 1 + k, z + b)]?.name} at ${a}, ${k}, ${b})`);
  }
});

test('what it says follows the story and your own land', () => {
  const S = S0();
  assert.match(previewWords(PREVIEWS.capital, S).sub, /six days by road/);
  const shut = previewWords(PREVIEWS.arwintar, S, () => 'the army is on the march');
  assert.equal(shut.shut, true); assert.match(shut.sub, /shut for now/);
  S.flags['kingdom.fallen'] = true;
  assert.equal(previewWords(PREVIEWS.capital, S), null, 'the burned capital shows no more');
  assert.match(previewWords(PREVIEWS.land, S).sub, /charters/);
  S.estate = { name: 'Redmoor' };
  assert.equal(previewWords(PREVIEWS.land, S).title, 'Redmoor');
});

test('the ways out are marked on the borderlands\' map', () => {
  const W = waysOut(S0(), () => null), names = W.map((w) => w.name).join(' / ');
  for (const V of previewsOn('world')) if (V.id !== 'land') assert.ok(names.includes(V.title), V.title);
  assert.ok(W.length < previewsOn('world').length, 'two lands by one road share a mark');
});
