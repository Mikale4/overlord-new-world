// Walkability of the borderlands: every village, town, camp, lair and dungeon is flooded from its middle with the
// player's own moves (step up one block, fall any height, swim up through water). Then the flood is run backwards
// to find any cell you can get into but never out of (a pit, a stairwell missing a step), and every door, bed,
// seat, counter and interactive block that nobody can reach at all. It runs once with no story flags and again
// with the flags that change the world: the palisade going up round Carne, Hollin burned, the guild's undercroft
// built under each house it can be bought for, the Katze camp, and so on. The Empire's capital and the Kingdom's are
// flooded whole from the gate you arrive by, the royal capital also burned and rebuilt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world/world.js';
import { PLACES } from '../js/world/geo.js';
import { B } from '../js/data/blocks.js';
import { cityGenerator } from '../js/world/cities.js';

const LEAVES = new Set([B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES]);
const BOXES = {
  carne: [60, 60], hollin: [45, 45], erantel: [132, 122], nazarick: [60, 60], waystation: [35, 35], wiseking: [40, 40], goblincamp: [35, 35],
  greenclaw: [45, 45], hideout: [45, 45], mine: [45, 45], crypt: [35, 40],
  smallfang: [40, 40], razortail: [40, 40], redeye: [40, 40], dragontusk: [40, 40],
};

function audit(W, flags, cx, cz, rx, rz, start = null, pts = []) {
  const x0 = cx - rx, x1 = cx + rx, z0 = cz - rz, z1 = cz + rz, ZN = z1 - z0 + 1;
  const S = (x, y, z) => W.isSolid(x, y, z), Wt = (x, y, z) => W.isWater(x, y, z);
  const key = (x, y, z) => ((x - x0) * ZN + (z - z0)) * 128 + y;
  const dec = (k) => { const y = k % 128, r = (k - y) / 128; return [Math.floor(r / ZN) + x0, y, (r % ZN) + z0]; };
  const inBox = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  // you fall until you land or your feet are in water (game/physics.js moveBody)
  const settle = (x, y, z) => { while (y > 1 && !S(x, y - 1, z) && !Wt(x, y, z)) y--; return y; };
  const moves = (x, y, z) => {
    const out = [], wet = Wt(x, y, z);
    let surf = y;
    if (wet) {
      while (Wt(x, surf, z)) surf++; // the first dry block above: the water's surface
      if (Wt(x, y + 1, z) && !S(x, y + 2, z)) out.push([x, y + 1, z]); // swim up, as far as the top water block
      if (!S(x, y - 1, z)) out.push([x, y - 1, z]); // sink
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!S(nx, y, nz) && !S(nx, y + 1, nz)) out.push([nx, settle(nx, y, nz), nz]);
      // a step up needs your feet on something: a swimmer afloat cannot step
      else if (S(x, y - 1, z) && S(nx, y, nz) && !S(nx, y + 1, nz) && !S(nx, y + 2, nz) && !S(x, y + 2, z)) out.push([nx, y + 1, nz]);
      // climbing out of water onto an edge no higher than a block above the surface (physics.js climbOut)
      if (wet) for (let ty = y + 1; ty <= surf + 1; ty++) {
        if (!(S(nx, ty - 1, nz) && !S(nx, ty, nz) && !S(nx, ty + 1, nz))) continue;
        if (ty - y <= 2 && !S(x, ty, z) && !S(x, ty + 1, z)) out.push([nx, ty, nz]);
        break;
      }
    }
    return out;
  };
  let st = start;
  for (let r = 0; r < 30 && !st; r++) for (let dx = -r; dx <= r && !st; dx++) for (const dz of [-r, r]) {
    const x = cx + dx, z = cz + dz, y = W.surfaceY(x, z);
    if (W.standable(x, y, z) && !Wt(x, y, z)) { st = [x, y, z]; break; }
  }
  assert.ok(st, 'somewhere to stand in the middle');
  const fwd = new Set([key(...st)]), succ = new Map(), q = [st];
  while (q.length) {
    const c = q.pop(), list = [];
    for (const n of moves(...c)) {
      if (!inBox(n[0], n[2])) { list.push(-1); continue; } // off the edge of the box: the open world beyond
      const nk = key(...n); list.push(nk);
      if (!fwd.has(nk)) { fwd.add(nk); q.push(n); }
    }
    succ.set(key(...c), list);
  }
  const pred = new Map();
  for (const [k, list] of succ) for (const n of list) { if (!pred.has(n)) pred.set(n, []); pred.get(n).push(k); }
  const back = new Set([key(...st), ...(pred.get(-1) || [])]), bq = [...back];
  while (bq.length) for (const p of pred.get(bq.pop()) || []) if (!back.has(p)) { back.add(p); bq.push(p); }
  const ok = (k) => fwd.has(k) && back.has(k);
  // cells you can get into and never leave; a hollow inside a tree's crown (you climbed the canopy and dropped in)
  // is left to the Climb-out button rather than counted
  const traps = [...fwd].filter((k) => !back.has(k)).map(dec).filter(([x, y, z]) => !LEAVES.has(W.getBlock(x, y - 1, z)));
  // what the game sends you or its people to
  const miss = [];
  const near = (p, r = 0, dyLo = -1, dyHi = 1) => {
    for (let dy = dyLo; dy <= dyHi; dy++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (inBox(p.x + dx, p.z + dz) && ok(key(p.x + dx, p.y + dy, p.z + dz))) return true;
    return false;
  };
  const unbuilt = [];
  for (const [id, b] of Object.entries(W.plan.buildings)) {
    if (b.undercroft && flags['guild.base'] !== id) unbuilt.push(b.undercroft);
    if (!inBox(b.ox ?? b.door?.x, b.oz ?? b.door?.z)) continue;
    const pts = { door: b.door, inside: b.inside, work: b.work, customer: b.customer, boardStand: b.boardStand };
    b.beds?.forEach((x, i) => { pts['bed' + i] = x.stand; });
    b.spots?.forEach((x, i) => { pts['spot' + i] = x; });
    for (const [k, p] of Object.entries(pts)) if (p && inBox(p.x, p.z) && !near(p)) miss.push(`${id}.${k} ${p.x},${p.y},${p.z}`);
  }
  for (const [k, v] of W.plan.interact) {
    const [x, y, z] = k.split(',').map(Number);
    if (!inBox(x, z) || v.type === 'sealed') continue;
    if (unbuilt.some((u) => y < u.floorY && x >= u.box[0] && x <= u.box[2] && z >= u.box[1] && z <= u.box[3])) continue; // a guild undercroft nobody has dug
    if (!near({ x, y, z }, 2, -2, 1)) miss.push(`${v.type}${v.label ? ' (' + v.label + ')' : ''} ${x},${y},${z}`);
  }
  for (const [k, p] of pts) if (!near(p, 1)) miss.push(`${k} ${p.x},${p.y},${p.z}`); // where the place's own people go
  return { cells: fwd.size, traps: traps.map((c) => c.join(',')), miss };
}

function auditAll(flags, only) {
  const W = new World(flags), bad = [];
  const boxes = { ...BOXES };
  if (flags['katze.camp']) boxes.katzecamp = [44, 30];
  for (const [pid, [rx, rz]] of Object.entries(boxes)) {
    if (only && !only.includes(pid)) continue;
    const c = pid === 'katzecamp' ? W.plan.meta.katzeCamp.center : PLACES[pid];
    // the lake villages: their middle, the shore their causeway runs to, and every hut, where their people sleep
    const M = W.plan.meta[pid], pts = M?.huts ? [['centre', M.center], ['shore', M.shore], ...M.huts.map((h, i) => ['hut' + i, h])] : [];
    const r = audit(W, flags, c.x, c.z, rx, rz, null, pts);
    assert.ok(r.cells > 2000, `${pid} floods (${r.cells} cells)`);
    if (r.traps.length) bad.push(`${pid}: ${r.traps.length} cells you cannot climb out of, e.g. ${r.traps.slice(0, 4).join(' ')}`);
    for (const m of r.miss) bad.push(`${pid}: cannot reach ${m}`);
  }
  return bad;
}

test('the borderlands as they start: no pits you cannot leave, and every door, bed and counter is reachable', () => {
  assert.deepEqual(auditAll({}), []);
});

test('the borderlands as the story changes them', () => {
  for (const f of [{ 'carne.palisade': 0.5 }, { 'carne.palisade': 1, 'carne.goblins': 1 }, { 'carne.raided': 1 }, { 'hollin.burned': 1 }, { 'erantel.sorcerer': 1 },
    { 'hideout.massacre': 1 }, { 'nazarick.hill': 1 }, { 'lizardmen.subjugated': 1 }, { 'katze.camp': 1 }]) {
    const only = f['katze.camp'] ? ['katzecamp'] : null;
    assert.deepEqual(auditAll(f, only), [], JSON.stringify(f));
  }
});

test('a guild undercroft dug under each house it can be bought for is walkable, every room of it', () => {
  const rooms = Object.fromEntries(['barracks', 'infirmary', 'workshop', 'yard', 'office', 'vault'].map((r) => ['guild.room.' + r, 2]));
  for (const [base, place] of [['er_forsale_a', 'erantel'], ['er_forsale_b', 'erantel'], ['carne_h7', 'carne']]) {
    assert.deepEqual(auditAll({ 'guild.base': base, ...rooms, 'shop.er_shop': 3, 'shop.carne_corner': 3 }, [place]), [], base);
  }
});

test('Arwintar and the royal capital: no pits you cannot leave, and every door, bed and counter is reachable from the gate', () => {
  for (const [city, flags] of [['arwintar', {}], ['capital', {}], ['capital', { 'capital.fire': 1 }], ['capital', { 'capital.fire': 1, 'capital.rebuilt': 1 }]]) {
    const W = new World(flags, cityGenerator(city, flags)), A = W.plan.meta[city].arrival;
    const hx = Math.floor(W.X / 2), hz = Math.floor(W.Z / 2);
    const r = audit(W, flags, hx, hz, hx - 1, hz - 1, [A.x, A.y, A.z]);
    const bad = [...(r.traps.length ? [`${r.traps.length} cells you cannot climb out of, e.g. ${r.traps.slice(0, 4).join(' ')}`] : []), ...r.miss.map((m) => 'cannot reach ' + m)];
    assert.ok(r.cells > 20000, `${city} floods (${r.cells} cells)`);
    assert.deepEqual(bad, [], `${city} ${JSON.stringify(flags)}`);
  }
});
