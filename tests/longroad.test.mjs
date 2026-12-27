// The long roads beyond the borderlands, walked (world/longroad.js, game.js enterRoad): a map of its own for each
// land beyond the map, laid the way its road runs, walkable end to end, its days spread along it, with a camp and a
// milestone at the end of each day's march and its borders, river, shrine and ruin where the plan puts them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LongRoadGenerator, LROAD, roadConf, toUV, fromUV, daySpots, roadSecondsPerPace, roadPoint, roadName, LONG_ROADS } from '../js/world/longroad.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';
import { REGIONS } from '../js/data/regions.js';
import { B } from '../js/data/blocks.js';

const roads = {};
const road = (r, flags = {}) => (roads[r + JSON.stringify(flags)] ||= new World(flags, new LongRoadGenerator(r, flags)));
const find = (w, x0, x1, z0, z1, y0, y1, b) => { let n = 0; for (let x = Math.max(0, x0); x <= Math.min(w.X - 1, x1); x++) for (let z = Math.max(0, z0); z <= Math.min(w.Z - 1, z1); z++) for (let y = y0; y <= y1; y++) if (w.getBlock(x, y, z) === b) n++; return n; };

test('a road for every land beyond the map, laid the way it runs', () => {
  for (const r of Object.keys(REGIONS)) assert.ok(LONG_ROADS[r], `${r} has a road`);
  const M = (r) => road(r).plan.meta.road;
  assert.ok(M('capital').near.x > M('capital').far.x, 'the West Road runs west');
  assert.ok(M('arwintar').near.x < M('arwintar').far.x, 'the East Road runs east');
  assert.ok(M('theocracy').near.z < M('theocracy').far.z, 'the South Road runs south (+z)');
  assert.ok(M('dwarves').near.z > M('dwarves').far.z, 'the mountain trail runs north');
  assert.equal(roadName('arwintar'), 'the East Road'); assert.equal(roadName('dwarves'), 'the mountain trail');
  for (const r of Object.keys(REGIONS)) {
    const C = roadConf(r);
    for (const [x, z] of [[5, 7], [100, 40], [300, 80]]) { const { u, v } = toUV(C, x, z), b = fromUV(C, u, v); if (x < C.X && z < C.Z) assert.deepEqual([b.x, b.z], [x, z], 'map and road agree'); }
  }
});

test('every road can be walked from end to end, and left by either end', () => {
  for (const r of Object.keys(REGIONS)) {
    const w = road(r), M = w.plan.meta.road, g = w.gen;
    assert.ok(w.standable(M.near.x, M.near.y, M.near.z) && w.standable(M.far.x, M.far.y, M.far.z), `${r}: you set foot on the road at either end`);
    assert.ok(findPath(w, M.near.x, M.near.y, M.near.z, M.far.x, M.far.y, M.far.z, 200000)?.complete, `${r}: the whole road can be walked`);
    assert.equal(g.exitAt(M.near.x, M.near.z), null); assert.equal(g.exitAt(M.far.x, M.far.z), null);
    // the ends, as close to the map's edge as the map lets you go
    const C = g.C, m = g.margin + 0.5;
    const end = (u) => { const p = roadPoint(C, u); return [Math.min(Math.max(p.x, m), w.X - 1 - m), Math.min(Math.max(p.z, m), w.Z - 1 - m)]; };
    assert.equal(g.exitAt(...end(0)), 'near', `${r}: back to the borderlands at its start`);
    assert.equal(g.exitAt(...end(LROAD.L - 1)), 'far', `${r}: on into the land at its end`);
    assert.match(g.exitLabelAt(...end(LROAD.L - 1)), new RegExp(REGIONS[r].name));
    assert.equal(g.placeAt(M.near.x, M.near.z), null, 'the road is nobody\'s town');
  }
});

test('the journey\'s days are spread along the road, with a camp and a milestone at the end of each day\'s march', () => {
  for (const r of Object.keys(REGIONS)) {
    const w = road(r), M = w.plan.meta.road, C = w.gen.C, days = REGIONS[r].days;
    const span = Math.abs(w.gen.uOf(M.far.x, M.far.z) - w.gen.uOf(M.near.x, M.near.z));
    const secs = roadSecondsPerPace({ days }) * span;
    assert.ok(Math.abs(secs - days * 86400) < 86400 * 0.02, `${r}: the walk is ${days} days (${(secs / 86400).toFixed(2)})`);
    const camps = daySpots(C);
    assert.equal(M.camps.length, camps.length);
    assert.ok(camps.length >= Math.min(days - 1, 4), `${r}: camps along the way (${camps.length})`);
    for (const c of M.camps) assert.ok(find(w, c.x - 1, c.x + 1, c.z - 1, c.z + 1, 20, 60, B.CAMPFIRE) === 1, `${r}: a fire at the day ${c.day} camp`);
    const miles = [...w.plan.interact.values()].filter((i) => i.label === 'Milestone');
    assert.equal(miles.length, camps.length, `${r}: a milestone at each camp`);
    assert.match(miles[0].text, new RegExp(`to ${REGIONS[r].name}`));
    for (const [k, i] of w.plan.interact) { if (i.type === 'chest') continue; /* (tests/land_chests.test.mjs) */ const [x, y, z] = k.split(',').map(Number); assert.equal(w.getBlock(x, y, z), B.SIGN, `${r}: the sign "${i.label}" stands where it is read`); }
  }
});

test('the borders, the bridge, the shrine and the ruin', () => {
  // the East Road: the Empire's banners where it begins
  const e = road('arwintar'), eC = e.gen.C, eb = roadPoint(eC, Math.round(0.42 * LROAD.L));
  assert.ok(find(e, eb.x - 6, eb.x + 6, eb.z - 8, eb.z + 8, 20, 45, B.BANNER_EMPIRE) >= 2, 'the Empire\'s banners at its border');
  assert.match(e.gen.regionName(eb.x, eb.z), /border of the Baharuth Empire/);
  const later = roadPoint(eC, 0.8 * LROAD.L);
  assert.match(e.gen.regionName(later.x, later.z), /Baharuth Empire/);
  assert.equal(e.getBlock(later.x, later.y - 1, later.z) === B.COBBLE || e.getBlock(later.x, later.y - 1, later.z) === B.GRAVEL, true, 'the Empire paves its road');
  // the South Road: a shrine of the Six at the Theocracy's border
  const t = road('theocracy'), tb = roadPoint(t.gen.C, Math.round(0.48 * LROAD.L));
  assert.ok(find(t, tb.x - 16, tb.x + 16, tb.z - 6, tb.z + 6, 20, 45, B.MARBLE) >= 18, 'six marble pillars and two posts');
  assert.ok(find(t, tb.x - 16, tb.x + 16, tb.z - 6, tb.z + 6, 20, 45, B.STATUE) >= 2);
  // the West Road: the river and its bridge
  const w = road('capital'), wC = w.gen.C, rb = roadPoint(wC, Math.round(wC.river * LROAD.L));
  assert.ok(w.standable(rb.x, rb.y, rb.z), 'the bridge carries the road over the river');
  assert.ok(find(w, rb.x - 4, rb.x + 4, rb.z - 12, rb.z - 5, 20, 27, B.WATER) + find(w, rb.x - 4, rb.x + 4, rb.z + 5, rb.z + 12, 20, 27, B.WATER) > 10, 'water either side of it');
  assert.ok([...w.plan.interact.values()].some((i) => /Four Great Gods/.test(i.text)), 'a wayside shrine to the Four');
  assert.ok([...w.plan.interact.values()].some((i) => i.label === 'Ruined watchtower'));
  // before E-Rantel is the Sorcerer King's the West Road is the Kingdom's all the way; after, there is a border
  assert.ok(![...w.plan.interact.values()].some((i) => i.label === 'Border stone'), 'no border on the Kingdom\'s own road');
  const ws = road('capital', { 'erantel.sorcerer': 1 });
  assert.ok([...ws.plan.interact.values()].some((i) => i.label === 'Border stone' && /Sorcerer Kingdom ends/.test(i.text)));
  // the mountain trail climbs into the snow
  const d = road('dwarves'), dM = d.plan.meta.road;
  assert.ok(dM.far.y > dM.near.y + 15, `the trail climbs (${dM.near.y} to ${dM.far.y})`);
  assert.ok(find(d, 0, d.X - 1, 0, 80, 40, 75, B.SNOW) > 200, 'snow up near Feo Jera');
});

test('the map picture of a road', () => {
  for (const r of ['capital', 'dwarves']) {
    const w = road(r), img = w.gen.mapImage();
    assert.equal(img.length, w.X * w.Z * 4);
    assert.ok(w.plan.meta.road.landmarks.length >= 4);
  }
});
