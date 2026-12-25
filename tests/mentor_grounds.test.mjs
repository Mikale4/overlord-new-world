// The mentors' own ground (world/grounds.js, data/mentorspots.js; #372): every mentor who needs a place of their own
// has one, on nothing else, and you can walk to it. The grounds are only in the world with the class overhaul on.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { MENTORS, groundAt } = await import('../js/data/mentors.js');
const { KINDS } = await import('../js/world/grounds.js');
const { findPath } = await import('../js/game/physics.js');
const { PLACES } = await import('../js/world/geo.js');

const maps = [...new Set(Object.values(MENTORS).filter((m) => m.g).map((m) => m.map))];
const only = process.env.MAP ? [process.env.MAP] : maps;
test('every ground has a kind, a spot and a place on its map', () => {
  for (const m of Object.values(MENTORS).filter((x) => x.g)) { assert.ok(KINDS[m.g], m.id + ': ' + m.g); assert.ok(m.spot, m.id + ' has no spot (tools/mentorspots.mjs)'); }
});
for (const map of only) test(`${map}: each mentor's ground can be stood on and walked to`, () => {
  const world = new World({}, map === 'land' ? null : cityGenerator(map)), M = world.plan.meta, G = M.grounds;
  const bad = [];
  const stand = (p, up = 1) => { for (const d of [0, 1, -1, 2, -2].filter((q) => Math.abs(q) <= up)) if (world.standable(p.x, p.y + d, p.z)) return { ...p, y: p.y + d }; return null; };
  for (const m of Object.values(MENTORS).filter((x) => x.g && x.map === map)) {
    const g = G[m.id]; if (!g) { bad.push(m.id + ' not built'); continue; }
    // the star on the map, and "at x, z" in the list of mentors, are where the ground really is (those on a house's lot said "at NaN")
    const at = groundAt(m.id); if (at?.[0] !== g.x || at?.[1] !== g.z) bad.push(`${m.id}: marked at ${at}, built at ${g.x},${g.z}`);
    for (const k of ['stand', 'train']) if (!stand(g[k])) bad.push(`${m.id}: nobody can stand at ${k}`);
    // from the way in: the arrival in a city, open ground 14 paces off in the borderlands
    const t = stand(g.stand); if (!t) continue;
    let ok = false;
    if (map !== 'land') { const A = M[map].arrival; ok = !!findPath(world, A.x, A.y, A.z, t.x, t.y, t.z, 90000); }
    else for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const x = g.x + dx * (g.h + 9), z = g.z + dz * (g.h + 9), y = world.surfaceY(x, z, g.y + 1, 10, 10); if (y != null && findPath(world, x, y, z, t.x, t.y, t.z, 9000)) { ok = true; break; } }
    if (!ok) bad.push(m.id + ': no way in');
  }
  assert.deepEqual(bad, []);
});
test('the borderlands: no ground lies on another, nor on a place of its own', () => {
  const L = Object.values(MENTORS).filter((m) => m.g && m.map === 'land' && typeof m.spot[0] === 'number');
  for (const a of L) { for (const b of L) if (a.id < b.id) assert.ok(Math.max(Math.abs(a.spot[0] - b.spot[0]), Math.abs(a.spot[1] - b.spot[1])) >= KINDS[a.g].h + KINDS[b.g].h + 2, a.id + ' on ' + b.id); for (const P of Object.values(PLACES)) if (P.r) assert.ok(Math.hypot(a.spot[0] - P.x, a.spot[1] - P.z) > P.r, a.id + ' on ' + P.name); }
});
