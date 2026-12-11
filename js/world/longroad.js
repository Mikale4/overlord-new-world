// The long roads beyond the borderlands, walked on foot (game.js enterRoad): the West Road to Re-Estize, the East
// Road to Arwintar and on to the Council State, the South Road to the Holy City and the mountain trail to Feo Jera.
// Each is a map of its own, a strip 448 paces long and 96 wide with the road winding down it, laid the way the road
// really runs (the West Road from east to west, the mountain trail from south to north) so the sun and the compass
// agree with the borderlands. The journey's days are spread along it: every pace you make along the road is so many
// minutes of the journey (game.js roadTick), so the day turns as you walk; there is a milestone and a campsite at the
// end of each day's march, the land's border is marked where you cross it, and whatever waits for you on the road
// (rpg/travel.js ambushParty) stands on it somewhere in the middle.
//
// What is the books': which lands lie beyond the borderlands and which way, the Four Great Gods of the Kingdom and
// the Six of the Theocracy, the Empire's and the Kingdom's banners. Everything you see is this game's: the roads'
// courses, the fields, rivers, bridges, shrines, ruins, campsites and milestones, and the border marks.
import { B } from '../data/blocks.js';
import { WORLD } from './geo.js';
import { newPlan } from './structures.js';
import { fbm, smoothstep, lerp, hash2 } from '../core/math.js';
import { MapCity } from './citymap.js';
import { REGIONS } from '../data/regions.js';

const { H } = WORLD;
export const LROAD = { L: 448, W: 96, END: 12 };
const L = LROAD.L, W = LROAD.W, END = LROAD.END;
// u: paces along the road from the borderlands' end; v: across it. axis/dir: how u lies on the map.
const EDGE_ROADS = {
  edge_w: { name: 'the West Road', axis: 'x', dir: -1, seed: 11 },
  edge_e: { name: 'the East Road', axis: 'x', dir: 1, seed: 12 },
  edge_s: { name: 'the South Road', axis: 'z', dir: 1, seed: 13 },
  mountains: { name: 'the mountain trail', axis: 'z', dir: -1, seed: 14 },
};
// each land's stretch of road: the lands it passes through (to that fraction of the way), and what stands on it
export const LONG_ROADS = {
  capital: { lands: [['near', 0.3], ['kingdom', 1]], river: 0.62, shrine: 0.42, ruin: 0.82, fields: [[0, 0.12], [0.5, 0.58], [0.88, 1]] },
  arwintar: { lands: [['near', 0.42], ['empire', 1]], ruin: 0.22, shrine: 0.3, fields: [[0, 0.1], [0.62, 0.74], [0.9, 1]] },
  argland: { lands: [['near', 0.2], ['empire', 0.62], ['argland', 1]], river: 0.45, ruin: 0.78, fields: [[0, 0.08], [0.3, 0.4], [0.9, 1]] },
  theocracy: { lands: [['near', 0.48], ['theocracy', 1]], river: 0.28, ruin: 0.7, fields: [[0, 0.1], [0.62, 0.7], [0.88, 1]] },
  dwarves: { lands: [['near', 0.24], ['mountains', 1]], climb: 22, ruin: 0.5, fields: [[0, 0.1]] },
  holy: { lands: [['near', 0.22], ['kingdom', 0.7], ['holy', 1]], river: 0.4, shrine: 0.55, ruin: 0.86, fields: [[0, 0.08], [0.3, 0.38], [0.74, 0.82], [0.92, 1]] },
};
const LAND_NAME = { kingdom: 'the Re-Estize Kingdom', empire: 'the Baharuth Empire', theocracy: 'the Slane Theocracy', argland: 'the Argland Council State', mountains: 'the Azerlisia Mountains', holy: 'the Roble Holy Kingdom' };

// The road's whole description for one land beyond the map (and the flags that decide whose the near lands are).
export function roadConf(region, flags = {}) {
  const R = REGIONS[region], E = EDGE_ROADS[R.edge], D = LONG_ROADS[region];
  const sorcerer = !!flags['erantel.sorcerer'], fallen = !!flags['kingdom.fallen'];
  // the lands nearest the borderlands are the Kingdom's, until E-Rantel is the Sorcerer King's; when the Kingdom is no
  // more (sim/director.js kingdom_falls), its lands fly the Sorcerer Kingdom's banners too (this game's)
  const lands = D.lands.map(([k, to]) => [k === 'near' ? (sorcerer ? 'sorcerer' : 'kingdom') : k === 'kingdom' && fallen ? 'sorcerer' : k, to]);
  const X = E.axis === 'x' ? L : W, Z = E.axis === 'x' ? W : L;
  return { region, edge: R.edge, ...E, ...D, lands, sorcerer, X, Z, days: R.days, dest: R.name };
}
export const landName = (k) => (k === 'sorcerer' ? 'the Sorcerer Kingdom' : LAND_NAME[k]);
// map <-> road
export function toUV(C, x, z) {
  const a = C.axis === 'x' ? x : z, v = C.axis === 'x' ? z : x;
  return { u: C.dir > 0 ? a : L - 1 - a, v };
}
export function fromUV(C, u, v) {
  const a = C.dir > 0 ? u : L - 1 - u;
  return C.axis === 'x' ? { x: a, z: v } : { x: v, z: a };
}
// the yaw that faces along the road, toward the far end (sign 1) or back toward the borderlands (-1)
export function roadYaw(C, sign) { const d = C.dir * sign; return C.axis === 'x' ? Math.atan2(d, 0) : Math.atan2(0, d); }
// where the middle of the road is, u paces along
export function roadV(C, u) {
  const s = C.seed;
  return W / 2 + (9 * Math.sin(u / 47 + s) + 4 * Math.sin(u / 19 + 2 * s)) * smoothstep(0, 40, u) * smoothstep(0, 40, L - u);
}
// the height of the road itself, u paces along (the mountain trail climbs)
export function roadBase(C, u) { return 26 + (C.climb ? C.climb * smoothstep(L * 0.18, L * 0.96, u) : 0); }
const riverU = (C, v) => C.river * L + 3 * Math.sin(v / 9 + C.seed);
export function landAt(C, u) { const f = u / L; return (C.lands.find(([, to]) => f <= to) || C.lands[C.lands.length - 1])[0]; }
const inFields = (C, u) => C.fields?.some(([a, b]) => u >= a * L && u <= b * L);

// the day's marches: a milestone and a campsite at the end of each, at most eight of them
export function daySpots(C) {
  const span = L - 2 * END, n = Math.max(1, C.days), step = Math.ceil(n / 8), out = [];
  for (let k = step; k < n; k += step) {
    const u = END + Math.round((span * k) / n), side = out.length % 2 ? -1 : 1;
    out.push({ k, u, side, left: n - k });
  }
  return out;
}
// the places on the road with a name of their own, in road coordinates
function features(C) {
  const F = [];
  const side = (i) => (hash2(i, C.seed, 4321) < 0.5 ? -1 : 1);
  for (let i = 1; i < C.lands.length; i++) if (C.lands[i][0] !== C.lands[i - 1][0]) F.push({ kind: 'border', u: Math.round(C.lands[i - 1][1] * L), from: C.lands[i - 1][0], to: C.lands[i][0] });
  if (C.river) F.push({ kind: 'river', u: Math.round(C.river * L) });
  if (C.shrine) F.push({ kind: 'shrine', u: Math.round(C.shrine * L), side: side(1) });
  if (C.ruin) F.push({ kind: 'ruin', u: Math.round(C.ruin * L), side: side(2) });
  for (const d of daySpots(C)) F.push({ kind: 'camp', ...d });
  return F;
}

// ------------------------------------------------------------------------------------------ the land
export function roadHeightUV(C, u, v) {
  const base = roadBase(C, u), d = Math.abs(v - roadV(C, u));
  const hill = C.climb ? 9 : C.region === 'theocracy' ? 8 : 6, bank = C.climb ? 18 : 9;
  let h = base + (fbm(u / 38, v / 38, 9000 + C.seed, 3) - 0.5) * 2 * hill * smoothstep(4, 26, d) + smoothstep(24, 46, d) * bank;
  if (C.river) { // the river runs across the road between low banks
    const r = Math.abs(u - riverU(C, v));
    if (r <= 3) h = Math.min(h, base - 3);
    else if (r <= 7) h = Math.min(h, lerp(base - 1, h, smoothstep(3, 7, r)));
  }
  return Math.max(4, Math.min(H - 4, h));
}
const onRoad = (C, u, v) => Math.abs(v - roadV(C, u)) <= 2.4;
const onBridge = (C, u, v) => C.river && Math.abs(u - C.river * L) <= 6 && Math.abs(v - roadV(C, u)) <= 3;
function nearFeature(C, F, u, v, r) {
  for (const f of F) {
    if (Math.abs(u - f.u) > r + 12) continue;
    if (f.kind === 'camp' && Math.hypot(u - f.u, v - (roadV(C, f.u) + f.side * 9)) < r) return f;
    if ((f.kind === 'ruin' || f.kind === 'shrine') && Math.hypot(u - f.u, v - (roadV(C, f.u) + f.side * (f.kind === 'ruin' ? 16 : 7))) < r) return f;
    if (f.kind === 'border' && Math.abs(u - f.u) < r) return f;
    if (f.kind === 'river' && Math.abs(u - f.u) < r) return f;
  }
  return null;
}

// ------------------------------------------------------------------------------------------ the plan
export function roadPlan(C) {
  const out = newPlan(), F = features(C);
  const X = C.X, Z = C.Z;
  const put = (p, u, y, v, b) => { const { x, z } = fromUV(C, Math.round(u), Math.round(v)); if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) p.set(x, y, z, b); };
  const gy = (u, v) => Math.floor(roadHeightUV(C, u, v));
  const sign = (u, v, label, text, post = B.LOG) => { const { x, z } = fromUV(C, Math.round(u), Math.round(v)), y = gy(u, v) + 2; out.interact.set(`${x},${y},${z}`, { type: 'sign', label, text }); return { u, v, y, post }; };
  const signsAt = [];
  // the ground: the road, its bridge, the river, the fields and their wheat
  out.push({
    id: 'road_ground', bbox: [0, 0, 0, X - 1, H - 1, Z - 1],
    paint(p) {
      p.cols(p.x0, p.z0, p.x1, p.z1, (x, z) => {
        const { u, v } = toUV(C, x, z), h = Math.floor(roadHeightUV(C, u, v)), base = Math.floor(roadBase(C, u));
        if (C.river) {
          const r = Math.abs(u - riverU(C, v));
          if (r <= 7) for (let y = h + 1; y <= base - 1; y++) p.set(x, y, z, B.WATER);
          if (r <= 7 && h < base - 1 && hash2(x, z, 71) < 0.25) p.set(x, h, z, B.GRAVEL);
        }
        if (onBridge(C, u, v)) {
          const d = Math.abs(v - roadV(C, u));
          p.set(x, base, z, d > 2.4 ? B.STONEBRICK : (x + z) % 3 ? B.STONEBRICK : B.COBBLE);
          if (d > 2.4) p.set(x, base + 1, z, B.STONEBRICK);
          // the arch under the deck
          for (let y = h + 1; y < base; y++) if (Math.abs(u - C.river * L) > 4.5) p.set(x, y, z, B.STONEBRICK);
        }
        if (inFields(C, u) && !onRoad(C, u, v) && !C.climb) {
          const d = Math.abs(v - roadV(C, u));
          if (d > 6.5 && d < 24 && !nearFeature(C, F, u, v, 8) && Math.abs(h - base) <= 3) {
            if (Math.round(d) === 7 && Math.floor(u) % 23 > 2) p.set(x, h + 1, z, B.FENCE);
            else if (d > 7.5 && Math.floor(v) % 4 !== 0 && p.get(x, h, z) === B.FARMLAND) p.set(x, h + 1, z, B.WHEAT);
          }
        }
      });
    },
  });
  // the milestones and the campsites at the end of each day's march
  const daysTo = (n) => `${n} day${n === 1 ? '' : 's'}`;
  for (const f of F) {
    if (f.kind !== 'camp') continue;
    const cv = roadV(C, f.u) + f.side * 9, cy = gy(f.u, cv);
    out.push({
      id: `road_camp_${f.u}`, bbox: bboxUV(C, f.u - 5, f.u + 5, cv - 5, cv + 5, cy - 2, cy + 4),
      paint(p) {
        for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; put(p, f.u + Math.cos(t) * 2.6, gy(f.u + Math.cos(t) * 2.6, cv + Math.sin(t) * 2.6) + 1, cv + Math.sin(t) * 2.6, B.ROCKS); }
        put(p, f.u, cy + 1, cv, B.CAMPFIRE);
        for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) put(p, f.u + s * 4, gy(f.u + s * 4, cv + i) + 1, cv + i, B.BENCH);
      },
    });
    signsAt.push(sign(f.u, roadV(C, f.u) + f.side * 3.5, 'Milestone', `${cap(C.name)}. ${daysTo(f.k)} from the borderlands, ${daysTo(f.left)} to ${C.dest}. Travellers camp by the road here.`, B.COBBLE));
  }
  // the borders between lands
  for (const f of F) {
    if (f.kind !== 'border') continue;
    const rv = roadV(C, f.u), y0 = Math.floor(roadBase(C, f.u));
    const text = `Here ${landName(f.from)} ends and ${landName(f.to)} begins. ${cap(C.dest)} lies ${daysTo(Math.max(1, Math.round(C.days * (1 - f.u / L))))} ahead.`;
    out.push({
      id: `road_border_${f.u}`, bbox: bboxUV(C, f.u - 4, f.u + 4, rv - 14, rv + 14, 0, H - 1),
      paint(p) {
        if (f.to === 'theocracy') { // white posts either side of the road, and a ring of six pillars round a statue: the Six Great Gods
          for (const s of [-1, 1]) for (let y = 1; y <= 3; y++) put(p, f.u, gy(f.u, rv + s * 4) + y, rv + s * 4, y === 3 ? B.LANTERN : B.MARBLE);
          const sv = rv + 10;
          for (let a = 0; a < 6; a++) { const t = (a / 6) * Math.PI * 2, u = f.u + Math.cos(t) * 3.2, v = sv + Math.sin(t) * 3.2; for (let y = 1; y <= 3; y++) put(p, u, gy(u, v) + y, v, B.MARBLE); }
          put(p, f.u, gy(f.u, sv) + 1, sv, B.MARBLE); put(p, f.u, gy(f.u, sv) + 2, sv, B.STATUE); put(p, f.u, gy(f.u, sv) + 3, sv, B.STATUE);
          return;
        }
        // two towers astride the road and an arch over it, each land's banners on the faces toward it
        const flag = (k) => (k === 'empire' ? B.BANNER_EMPIRE : k === 'kingdom' ? B.BANNER_KING : k === 'sorcerer' ? B.BANNER_AINZ : k === 'argland' || k === 'holy' ? B.WOOL_WHITE : 0);
        const stone = f.to === 'mountains' ? B.DARKSTONE : B.STONEBRICK;
        for (const s of [-1, 1]) {
          const tv = rv + s * 5;
          for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) {
            const g = gy(f.u + du, tv + dv);
            for (let y = g + 1; y <= y0 + 7; y++) put(p, f.u + du, y, tv + dv, stone);
            if ((du + dv) % 2 === 0) put(p, f.u + du, y0 + 8, tv + dv, stone);
          }
          for (const [du, k] of [[2, f.to], [-2, f.from]]) {
            if (flag(k)) { put(p, f.u + du, y0 + 5, tv, flag(k)); put(p, f.u + du, y0 + 4, tv, flag(k)); }
            put(p, f.u + du, y0 + 6, tv, B.LANTERN);
          }
        }
        if (f.to !== 'mountains') for (let dv = -4; dv <= 4; dv++) { put(p, f.u, y0 + 6, rv + dv, stone); put(p, f.u, y0 + 7, rv + dv, stone); }
      },
    });
    signsAt.push(sign(f.u - 3, rv + 4, 'Border stone', text));
  }
  // a wayside shrine: a statue on a plinth between two lamps, and flowers
  for (const f of F) {
    if (f.kind !== 'shrine') continue;
    const sv = roadV(C, f.u) + f.side * 7, y = gy(f.u, sv);
    out.push({
      id: 'road_shrine', bbox: bboxUV(C, f.u - 3, f.u + 3, sv - 3, sv + 3, 0, H - 1),
      paint(p) {
        for (let du = -1; du <= 1; du++) put(p, f.u + du, y + 1, sv, B.STONEBRICK);
        put(p, f.u, y + 2, sv, B.STATUE); put(p, f.u, y + 3, sv, B.STATUE);
        for (const du of [-2, 2]) { put(p, f.u + du, y + 1, sv, B.STONEBRICK); put(p, f.u + du, y + 2, sv, B.LANTERN); }
        for (let du = -2; du <= 2; du++) for (const dv of [-1, 1]) put(p, f.u + du, gy(f.u + du, sv + dv) + 1, sv + dv, du % 2 ? B.FLOWER_RED : B.FLOWER_YELLOW);
      },
    });
    const gods = C.region === 'theocracy' ? 'the Six Great Gods' : 'the Four Great Gods';
    signsAt.push(sign(f.u + 3, roadV(C, f.u) + f.side * 3.5, 'Wayside shrine', `A wayside shrine to ${gods}. Travellers leave flowers and ask for a safe road.`));
  }
  // a ruined watchtower off the road, its walls broken down to stumps on one side
  for (const f of F) {
    if (f.kind !== 'ruin') continue;
    const tv = roadV(C, f.u) + f.side * 16, y = gy(f.u, tv);
    out.push({
      id: 'road_ruin', bbox: bboxUV(C, f.u - 6, f.u + 6, tv - 6, tv + 6, 0, H - 1),
      paint(p) {
        for (let du = -4; du <= 4; du++) for (let dv = -4; dv <= 4; dv++) {
          const r = Math.hypot(du, dv);
          if (r > 4.4) continue;
          const g = gy(f.u + du, tv + dv);
          if (r < 3.4) { put(p, f.u + du, g, tv + dv, hash2(du, dv, 61) < 0.4 ? B.GRAVEL : B.COBBLE); continue; }
          if (Math.sign(dv) === -f.side && Math.abs(du) <= 1) continue; // the doorway faces the road
          const top = Math.round(2 + 6 * hash2(du + f.u, dv, 62) * (0.4 + 0.6 * (Math.atan2(dv, du) + Math.PI) / (Math.PI * 2)));
          for (let yy = g + 1; yy <= g + top; yy++) put(p, f.u + du, yy, tv + dv, hash2(du, yy, 63) < 0.35 ? B.MOSS : B.COBBLE);
        }
        for (const [du, dv] of [[2, 1], [-1, 2], [1, -2]]) put(p, f.u + du, gy(f.u + du, tv + dv) + 1, tv + dv, B.ROCKS);
      },
    });
    signsAt.push(sign(f.u + 2, roadV(C, f.u) + f.side * 3.5, 'Ruined watchtower', 'An old watchtower, long fallen in. Nobody keeps watch here any more. Some say robbers do, now and then.'));
  }
  // the signs themselves (a log post and a board)
  out.push({ id: 'road_signs', bbox: [0, 0, 0, X - 1, H - 1, Z - 1], paint(p) { for (const s of signsAt) { put(p, s.u, s.y - 1, s.v, s.post); put(p, s.u, s.y, s.v, B.SIGN); } } });
  // where you set foot on the road, from either end, and the places on the map screen
  const at = (u, sign) => { const v = roadV(C, u), { x, z } = fromUV(C, u, Math.round(v)); return { x, y: Math.floor(roadBase(C, u)) + 1, z, yaw: roadYaw(C, sign) }; };
  const mark = (u, v, id, name, short) => { const { x, z } = fromUV(C, u, Math.round(v)); return { id, name, short, x, z }; };
  out.meta.road = {
    region: C.region, edge: C.edge, name: C.name, days: C.days, L,
    near: at(END, 1), far: at(L - 1 - END, -1),
    landmarks: [
      mark(END, roadV(C, END), 'near', 'the way back to the borderlands', 'Borderlands'),
      mark(L - 1 - END, roadV(C, L - 1 - END), 'far', C.dest, cap(C.dest)),
      ...F.filter((f) => f.kind !== 'camp').map((f) => mark(f.u, roadV(C, f.u), f.kind + f.u, f.kind === 'border' ? `the border of ${landName(f.to)}` : f.kind === 'river' ? 'the bridge' : f.kind === 'shrine' ? 'a wayside shrine' : 'a ruined watchtower', f.kind === 'border' ? 'Border' : f.kind === 'river' ? 'Bridge' : f.kind === 'shrine' ? 'Shrine' : 'Ruin')),
      ...F.filter((f) => f.kind === 'camp').map((f) => mark(f.u, roadV(C, f.u) + f.side * 9, 'camp' + f.u, `the camp at the end of day ${f.k}`, `Day ${f.k}`)),
    ],
    camps: F.filter((f) => f.kind === 'camp').map((f) => { const { x, z } = fromUV(C, f.u, Math.round(roadV(C, f.u) + f.side * 9)); return { x, z, u: f.u, day: f.k }; }),
  };
  return out;
}
function bboxUV(C, u0, u1, v0, v1, y0, y1) {
  const a = fromUV(C, Math.floor(u0), Math.floor(v0)), b = fromUV(C, Math.ceil(u1), Math.ceil(v1));
  return [Math.max(0, Math.min(a.x, b.x)), Math.max(0, y0), Math.max(0, Math.min(a.z, b.z)), Math.min(C.X - 1, Math.max(a.x, b.x)), Math.min(H - 1, y1), Math.min(C.Z - 1, Math.max(a.z, b.z))];
}
const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

// ------------------------------------------------------------------------------------------ the map screen
export function roadMapImage(C) {
  return () => {
    const img = new Uint8ClampedArray(C.X * C.Z * 4), F = features(C);
    for (let z = 0; z < C.Z; z++) for (let x = 0; x < C.X; x++) {
      const { u, v } = toUV(C, x, z), h = roadHeightUV(C, u, v), base = roadBase(C, u);
      let c;
      if (onBridge(C, u, v)) c = [150, 146, 140];
      else if (C.river && Math.abs(u - riverU(C, v)) <= 5 && h < base - 1) c = [70, 110, 170];
      else if (onRoad(C, u, v)) c = landAt(C, u) === 'empire' ? [150, 146, 140] : [176, 150, 100];
      else if (C.climb && (h > base + 9 || (u > L * 0.7 && hash2(x, z, 5) < 0.5))) c = [228, 232, 236];
      else if (inFields(C, u) && !C.climb && Math.abs(v - roadV(C, u)) > 6.5 && Math.abs(v - roadV(C, u)) < 24) c = [196, 176, 84];
      else c = h > base + 6 ? [72, 112, 58] : [100, 144, 72];
      if (nearFeature(C, F, u, v, 3)?.kind === 'camp') c = [214, 120, 50];
      const i = (z * C.X + x) * 4;
      img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2]; img[i + 3] = 255;
    }
    return img;
  };
}

// ------------------------------------------------------------------------------------------ the generator
export class LongRoadGenerator extends MapCity {
  constructor(region, flags = {}) {
    const C = roadConf(region, flags), F = features(C);
    const h = (x, z) => { const { u, v } = toUV(C, x, z); return roadHeightUV(C, u, v); };
    super({
      region: 'road', X: C.X, Z: C.Z, flags, plan: roadPlan(C), seed: 50 + C.seed,
      height: h,
      treeSpot: (x, z) => {
        const { u, v } = toUV(C, x, z), d = Math.abs(v - roadV(C, u));
        if (d < 6 || nearFeature(C, F, u, v, 9)) return false;
        if (inFields(C, u) && d < 26 && !C.climb) return false;
        if (C.river && Math.abs(u - riverU(C, v)) < 9) return false;
        return true;
      },
      treeKind: (k) => (C.climb || C.region === 'dwarves' ? 'pine' : C.region === 'theocracy' ? (k < 0.4 ? 'birch' : 'oak') : k < 0.2 ? 'birch' : k < 0.3 ? 'bigoak' : 'oak'),
      top: (x, z, hh) => {
        const { u, v } = toUV(C, x, z), base = roadBase(C, u), d = Math.abs(v - roadV(C, u));
        if (C.river && Math.abs(u - riverU(C, v)) <= 3) return B.GRAVEL;
        if (d <= 2.4) return landAt(C, u) === 'empire' ? (hash2(x, z, 3) < 0.8 ? B.COBBLE : B.GRAVEL) : C.climb && u > L * 0.4 ? (hash2(x, z, 3) < 0.5 ? B.GRAVEL : B.PATH) : B.PATH;
        if (C.climb && (hh > base + 9 || (u > L * 0.7 && hash2(x, z, 5) < 0.5))) return B.SNOW;
        if (C.climb && hh > base + 4) return hash2(x, z, 6) < 0.5 ? B.STONE : B.GRAVEL;
        if (inFields(C, u) && !C.climb && d > 7.5 && d < 24 && Math.abs(hh - base) <= 3 && !nearFeature(C, F, u, v, 8)) return Math.floor(v) % 4 === 0 ? B.DIRT : B.FARMLAND;
        return B.GRASS;
      },
      under: (x, z, y, hh) => (y >= hh - 3 ? B.DIRT : B.STONE),
      wild: (x, z) => { const { u, v } = toUV(C, x, z); return Math.abs(v - roadV(C, u)) > 3.5; },
      inside: () => false,
      district: (x, z) => {
        const { u, v } = toUV(C, x, z), f = nearFeature(C, F, u, v, 8), land = landName(landAt(C, u));
        const where = f?.kind === 'border' ? `the border of ${landName(f.to)}` : f?.kind === 'river' ? 'the bridge over the river' : f?.kind === 'camp' ? `the camp at the end of day ${f.k}` : f?.kind === 'shrine' ? 'a wayside shrine' : f?.kind === 'ruin' ? 'a ruined watchtower' : `in ${land}`;
        return `${cap(C.name)}: ${where}`;
      },
      exit: (x, z) => { const u = toUV(C, x, z).u; return u < 7 ? 'near' : u > L - 8 ? 'far' : null; },
      exitLabel: '',
      image: roadMapImage(C),
    });
    this.C = C;
  }
  get margin() { return 3; }
  // how far along the road (game.js roadTick turns paces into the journey's hours)
  uOf(x, z) { return toUV(this.C, x, z).u; }
  exitLabelAt(x, z) {
    const e = this.exitAt(x, z);
    return e === 'near' ? 'Travel: back onto the borderlands' : e === 'far' ? `Travel: on into ${this.C.dest}` : '';
  }
}

// ------------------------------------------------------------------------------------------ for the game
// The road's name for a land beyond the map ("the East Road").
export const roadName = (region) => EDGE_ROADS[REGIONS[region].edge].name;
// How much of the journey one pace along the road is: end to end (arrival to arrival) is its days.
export const roadSecondsPerPace = (T) => (T.days * 86400) / (L - 2 * END - 1);
// The middle of the road, u paces along it, on the map.
export function roadPoint(C, u) { const { x, z } = fromUV(C, Math.round(u), Math.round(roadV(C, u))); return { x, y: Math.floor(roadBase(C, u)) + 1, z }; }
