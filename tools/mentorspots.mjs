// Finds free ground for every mentor (js/data/mentors.js: map, near, g) and writes js/data/mentorspots.js:
//   node tools/mentorspots.mjs [map ...]      (only these maps again; the rest are kept)
// In the borderlands: off the roads, out of the water, on nothing that is built, clear of the villages' greens and of
// one another. In a city: a free corner, or a plain house whose lot is taken. The order is the list's, so it is the
// same every time.
import { writeFileSync } from 'node:fs';
import { World } from '../js/world/world.js';
import { cityGenerator } from '../js/world/cities.js';
import { B, BLOCKS } from '../js/data/blocks.js';
import { PLACES, ROADS, roadInfo } from '../js/world/geo.js';
import { ER, erZone, ellSD } from '../js/world/structures.js';
import { edgeAt } from '../js/rpg/travel.js';
import { KINDS, lotOf } from '../js/world/grounds.js';
import { MENTORS } from '../js/data/mentors.js';
import { MENTOR_SPOTS, MENTOR_LOTS } from '../js/data/mentorspots.js';
process.env.OVERHAUL = '';
const only = process.argv.slice(2), out = { ...MENTOR_SPOTS }, lots = { ...MENTOR_LOTS };
const NAT = new Set([B.GRASS, B.DIRT, B.SAND, B.STONE, B.ASH, B.GRAVEL, B.SNOW, B.MOSS, B.MUD]);
const SKIP = new Set([...BLOCKS.filter((b) => b && !b.solid && !b.liquid).map((b) => b.id), B.LOG, B.LEAVES, B.PINE_LEAVES, B.BIRCH_LOG, B.BIRCH_LEAVES, B.DEAD_WOOD]);
for (const map of [...new Set(Object.values(MENTORS).filter((m) => m.g).map((m) => m.map))]) {
  if (only.length && !only.includes(map)) continue;
  let w; try { w = new World({}, map === 'land' ? null : cityGenerator(map, {})); } catch (e) { console.log(map, 'not built yet:', e.message); continue; }
  const land = map === 'land', memo = new Map(), taken = [];
  const col = (x, z) => { const k = x + z * 4096; if (memo.has(k)) return memo.get(k); let r = null; for (let y = 78; y > 0; y--) { const b = w.getBlock(x, y, z); if (!b || (SKIP.has(b))) continue; r = NAT.has(b) ? y : null; break; } memo.set(k, r); return r; };
  const small = w.plan.filter((s) => s.bbox && s.id !== 'signs' && !s.id.startsWith('mg_') && (s.bbox[3] - s.bbox[0]) * (s.bbox[5] - s.bbox[2]) < 90 * 90).map((s) => s.bbox);
  const houses = Object.values(w.plan.buildings).filter((b) => /house/.test(b.id) && b.kind === 'home');
  const homes = new Set();
  for (const m of Object.values(MENTORS).filter((x) => x.g && x.map === map)) {
    const h = KINDS[m.g].h, pad = land ? 1 : 0;
    if (typeof m.near === 'string') { // a lot named outright
      const b = w.plan.buildings[m.near]; if (!b) { console.log('NO HOUSE', m.id, m.near); continue; }
      homes.add(b.id); const L = lotOf(b); taken.push({ ...L, h }); const dx = b.door.x - L.x, dz = b.door.z - L.z;
      out[m.id] = [m.near, Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 0 : 2]; console.log(m.id.padEnd(20), m.g.padEnd(11), JSON.stringify(out[m.id])); continue;
    }
    if (m.near.length === 4) { // set by hand: [x, z, quarter turns, the ground's height]
      const [x, z, , y] = m.near; taken.push({ x, z, h }); out[m.id] = m.near; let bad = 0;
      for (let i = -h; i <= h; i++) for (let j = -h; j <= h; j++) { let t = y + 3; while (t > 0 && (!w.getBlock(x + i, t, z + j) || SKIP.has(w.getBlock(x + i, t, z + j)))) t--; if (Math.abs(t - y) > 1) { bad++; if (process.env.SHOW) console.log('  ', x + i, z + j, t); } }
      const over = Object.values(w.plan.buildings).filter((b) => b.bbox[0] <= x + h && b.bbox[3] >= x - h && b.bbox[2] <= z + h && b.bbox[5] >= z - h).map((b) => b.id);
      console.log(m.id.padEnd(20), m.g.padEnd(11), JSON.stringify(m.near), bad ? 'UNEVEN ' + bad : 'ok', over.length ? 'OVER ' + over : ''); continue;
    }
    const [nx, nz] = m.near;
    const erCity = (x, z) => land && erZone(x, z) >= 0, inside = erCity(nx, nz);
    const fits = (x, z) => {
      if (taken.some((t) => Math.max(Math.abs(t.x - x), Math.abs(t.z - z)) < t.h + h + (land ? 5 : 1))) return false;
      if (land && inside && (ellSD(x, z, ER.walls[0].rx, ER.walls[0].rz) > -h - 3 || ER.walls.slice(1).some((q) => Math.abs(ellSD(x, z, q.rx, q.rz)) < h + 4))) return false;
      if (land && !inside && ellSD(x, z, ER.walls[0].rx, ER.walls[0].rz) < h + 4) return false;
      if (land && !inside) {
        if (edgeAt(PLACES, x, z) || edgeAt(PLACES, x + h, z + h) || edgeAt(PLACES, x - h, z - h) || edgeAt(PLACES, x + h, z - h) || edgeAt(PLACES, x - h, z + h)) return false; // the travel edge would answer for them
        if (roadInfo(x, z).d < h * 1.2 + 4) return false;
        for (const P of Object.values(PLACES)) if (P.r && P.kind !== 'city' && Math.hypot(P.x - x, P.z - z) < P.r + h + 1) return false;
        if (small.some((b) => x + h + 2 >= b[0] && x - h - 2 <= b[3] && z + h + 2 >= b[2] && z - h - 2 <= b[5])) return false;
      }
      let lo = 99, hi = 0;
      for (let i = -h - pad; i <= h + pad; i++) for (let j = -h - pad; j <= h + pad; j++) { const y = col(x + i, z + j); if (y == null) return false; lo = Math.min(lo, y); hi = Math.max(hi, y); if (hi - lo > (erCity(x, z) ? 1 : land ? 5 : 1)) return false; }
      return { bump: hi - lo, y: lo };
    };
    let best = null;
    const R = land ? 60 : 46;
    for (let r = 0; r <= R && !(best && r > best.d + 8); r++) for (let i = -r; i <= r; i++) for (const [x, z] of r ? [[nx + i, nz - r], [nx + i, nz + r], [nx - r, nz + i], [nx + r, nz + i]] : [[nx, nz]]) {
      if (x < 14 || z < 14 || x > w.X - 14 || z > w.Z - 14) continue;
      const f = fits(x, z); if (!f) continue;
      const d = Math.hypot(x - nx, z - nz), v = d + f.bump * 3;
      if (!best || v < best.v) best = { x, z, v, d, ...f };
    }
    if (!land && (!best || best.d > 24)) { // a plain house makes way
      const b = houses.filter((q) => !homes.has(q.id) && !taken.some((t) => Math.abs(t.x - lotOf(q).x) < t.h + h + 1 && Math.abs(t.z - lotOf(q).z) < t.h + h + 1)).map((q) => ({ q, d: Math.hypot(q.center.x - nx, q.center.z - nz) })).sort((a, c) => a.d - c.d)[0];
      if (b && (!best || b.d < best.d)) best = { house: b.q.id, ...lotOf(b.q), d: b.d, rot0: b.q.rot, bump: 0, door: b.q.door };
    }
    if (!best) { console.log('NO SPOT', m.id, map, m.near); continue; }
    if (best.house) homes.add(best.house);
    taken.push({ x: best.x, z: best.z, h });
    // its front (+z before turning) to the side that is open: toward the door of the house that was, else a road, else the place it is named for
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    const goal = best.door || (land ? (() => { let g = null, gd = 40; for (const r of ROADS) for (const [x, z] of r.pts) { const d = Math.hypot(x - best.x, z - best.z); if (d < gd) { gd = d; g = { x, z }; } } return g || { x: nx, z: nz }; })() : { x: w.X / 2, z: w.Z / 2 });
    const open = ([dx, dz]) => { let n = 0; for (let k = h + 1; k <= h + 4; k++) for (const s of [-1, 0, 1]) { const x = best.x + dx * k + dz * s, z = best.z + dz * k + dx * s; for (let y = 78; y > 0; y--) { const b = w.getBlock(x, y, z); if (!b || SKIP.has(b)) continue; if (BLOCKS[b].solid && Math.abs(y - (best.y ?? (best.door.y - 1))) <= 1 + (land ? k - h : 0)) n++; break; } } return n; };
    const rot = dirs.map((d, i) => ({ i, v: open(d) * 3 + (d[0] * (goal.x - best.x) + d[1] * (goal.z - best.z)) / (Math.hypot(goal.x - best.x, goal.z - best.z) || 1) * 4 })).sort((a, c) => c.v - a.v)[0].i;
    if (best.house) lots[m.id] = [best.x, best.z]; else delete lots[m.id];
    out[m.id] = best.house ? [best.house, rot] : land ? [best.x, best.z, rot] : [best.x, best.z, rot, best.y];
    console.log(m.id.padEnd(20), m.g.padEnd(11), JSON.stringify(out[m.id]).padEnd(26), 'off by', best.d.toFixed(0), 'bump', best.bump);
  }
}
writeFileSync(new URL('../js/data/mentorspots.js', import.meta.url), `// Where each mentor's ground is (written by tools/mentorspots.mjs from data/mentors.js; do not edit by hand):\n// [x, z, quarter turns, and in a city the height of the ground], or [the house whose lot it takes, quarter turns].\nexport const MENTOR_SPOTS = {\n${Object.keys(MENTORS).filter((k) => out[k]).map((k) => `  ${k}: ${JSON.stringify(out[k])},`).join('\n')}\n};\n// Where on the map the lots taken from a house are: [x, z] of the middle.\nexport const MENTOR_LOTS = {\n${Object.keys(MENTORS).filter((k) => lots[k] && typeof out[k]?.[0] === 'string').map((k) => `  ${k}: ${JSON.stringify(lots[k])},`).join('\n')}\n};\n`);
