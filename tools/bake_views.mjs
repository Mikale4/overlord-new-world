// The little models the floating previews show (js/render/previews.js): each land as a floating island of small cells,
// read from the game's own maps (js/world/cities.js) and from Trap Trick's places as tools/bake_tt.mjs baked them.
//
//   node tools/bake_views.mjs [place ...]        writes assets/views/<place>.bin.gz
//
// Run it again when a city's plan changes. The file, unzipped: 'OVW1', then nx, ny, nz, the number of colours (bytes),
// the colours (r, g, b each), then nx * ny * nz cells (x fastest, then z, then y): 0 empty, else 1 + the colour.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import * as THREE from '../vendor/three/three.module.min.js';
import { World } from '../js/world/world.js';
import { cityGenerator } from '../js/world/cities.js';
import { EstateGenerator } from '../js/world/estate.js';
import * as EST from '../js/rpg/estate.js';
import { B, BLOCKS } from '../js/data/blocks.js';
import { hash2 } from '../js/core/math.js';
import { placeFrom, decodePart } from '../js/tt/land.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'assets', 'views');
// c: the middle; r: how far it reaches east-west and north-south; cell: blocks (or metres) to a cell; top: cut off
// above this height; cave: only what stands round the air you can walk to from here (a city under a mountain)
export const VIEWS = {
  capital: { c: [128, 130], r: [106, 106], cell: 2, ground: 24 },
  arwintar: { c: [128, 128], r: [104, 104], cell: 2, ground: 26 },
  theocracy: { c: [112, 112], r: [94, 94], cell: 2, ground: 26 },
  argland: { c: [112, 112], r: [98, 98], cell: 2, ground: 24 },
  holy: { c: [96, 92], r: [84, 78], cell: 2, ground: 26 },
  holy_north: { c: [112, 120], r: [98, 98], cell: 2, ground: 24 },
  dwarves: { c: [146, 80], r: [92, 62], cell: 2, ground: 40, top: 70, cave: [145, 42, 81] },
  land: { c: [80, 80], r: [70, 66], cell: 1.5, ground: 24 },
  tt_town: { tt: 'town', c: [4, -1], r: [47, 42], cell: 0.75, ground: 0 },
  tt_farm: { tt: 'farm', c: [-3, 2], r: [27, 25], cell: 0.5, ground: 0 },
  tt_academy: { tt: 'academy', c: [0, 0], r: [52, 52], cell: 0.8, ground: 0 },
};
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ------------------------------------------------------------------------------------------ the game's own maps
function cityCells(id, V) {
  let w;
  if (id === 'land') { // a full holding: every lot built on, a palisade round it
    const E = EST.newEstate('meadow' in EST.SITES ? 'meadow' : Object.keys(EST.SITES)[0], 0), kinds = ['manor', 'cottage', 'cottage', 'chapel', 'farm', 'farm', 'stables', 'garden', 'cottage', 'market', 'smithy', 'tavern'].filter((k) => EST.BUILDINGS[k]);
    const all = [...kinds, ...Object.keys(EST.BUILDINGS).filter((k) => !kinds.includes(k))];
    for (let i = 0; i < E.lots.length; i++) E.lots[i] = { b: all[i % all.length], done: 1 };
    E.palisade = 1;
    w = new World({}, new EstateGenerator({}, E));
  } else w = new World({}, cityGenerator(id, {}));
  const C = V.cell, nx = Math.ceil(V.r[0] * 2 / C), nz = Math.ceil(V.r[1] * 2 / C), y0 = V.ground - 14, H = V.top || 79, ny = Math.ceil((H - y0) / C) + 1;
  const x0 = V.c[0] - V.r[0], z0 = V.c[1] - V.r[1];
  let near = null;
  if (V.cave) { // the air of the cave, from a street of it
    near = new Set(); const seen = new Set(), key = (x, y, z) => x + y * 512 + z * 65536, st = [V.cave];
    while (st.length) {
      const [x, y, z] = st.pop(), k = key(x, y, z);
      if (seen.has(k) || y >= H || y < V.ground - 2 || x < V.c[0] - V.r[0] || x > V.c[0] + V.r[0] || z < z0 || z > z0 + V.r[1] * 2) continue;
      if (BLOCKS[w.getBlock(x, y, z)]?.solid) continue;
      seen.add(k);
      for (let a = -3; a <= 3; a += 3) for (let b = -3; b <= 3; b += 3) near.add(key(x + a, y, z + b));
      st.push([x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1]);
    }
    near.has2 = (x, y, z) => near.has(key(x, y, z)) || near.has(key(x, y + 1, z)) || near.has(key(x, y + 2, z));
  }
  const solid = new Uint8Array(nx * ny * nz), col = new Float32Array(nx * ny * nz * 3);
  const air = (x, y, z) => { const b = w.getBlock(x, y, z); return !b || !BLOCKS[b].solid && b !== B.WATER; };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let n = 0, m = 0, tot = 0, R = 0, G = 0, Bl = 0;
    for (let z = Math.floor(z0 + k * C); z < z0 + (k + 1) * C; z++) for (let y = Math.floor(y0 + j * C); y < y0 + (j + 1) * C; y++) for (let x = Math.floor(x0 + i * C); x < x0 + (i + 1) * C; x++) {
      tot++;
      const b = w.getBlock(x, y, z), D = BLOCKS[b];
      if (!b || !D || D.cross || (!D.solid && b !== B.WATER) || y >= H) continue;
      if (near && y > V.ground && !near.has2(x, y, z)) continue;
      n++;
      const up = air(x, y + 1, z), wt = up ? 3 : air(x + 1, y, z) || air(x - 1, y, z) || air(x, y, z + 1) || air(x, y, z - 1) ? 1.4 : 0.05, c = rgb(up ? D.top || D.color : D.side || D.color);
      R += c[0] * wt; G += c[1] * wt; Bl += c[2] * wt; m += wt;
    }
    if (n < tot * 0.3) continue;
    const q = i + k * nx + j * nx * nz; solid[q] = 1; col[q * 3] = R / m; col[q * 3 + 1] = G / m; col[q * 3 + 2] = Bl / m;
  }
  return { nx, ny, nz, solid, col, g: Math.round((V.ground - y0) / C) };
}

// ------------------------------------------------------------------------------------------ Trap Trick's places
function png(file) { // (8-bit RGB or RGBA or palette, not interlaced: what her bake writes)
  const b = fs.readFileSync(file); let p = 8, w = 0, h = 0, type = 0, plte = null; const dat = [];
  while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); p += 12 + n; if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; if (d[8] !== 8 || d[12]) throw new Error('png ' + file); } else if (t === 'PLTE') plte = d; else if (t === 'IDAT') dat.push(d); }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 1, raw = zlib.inflateSync(Buffer.concat(dat)), st = w * bpp, out = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)]; for (let x = 0; x < st; x++) { const a = x >= bpp ? out[y * st + x - bpp] : 0, u = y ? out[(y - 1) * st + x] : 0, c = x >= bpp && y ? out[(y - 1) * st + x - bpp] : 0, v = raw[y * (st + 1) + 1 + x]; const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c); out[y * st + x] = v + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0); } }
  return { w, h, at(x, y) { const i = (y * w + x) * bpp; return type === 3 ? [plte[out[i] * 3], plte[out[i] * 3 + 1], plte[out[i] * 3 + 2]] : bpp === 1 ? [out[i], out[i], out[i]] : [out[i], out[i + 1], out[i + 2]]; } };
}
function ttCells(id, V) {
  const dir = path.join(ROOT, 'assets', 'tt'), json = JSON.parse(fs.readFileSync(path.join(dir, V.tt + '.json')));
  const place = placeFrom(json, zlib.gunzipSync(fs.readFileSync(path.join(dir, V.tt + '.bin.gz'))));
  const C = V.cell, nx = Math.ceil(V.r[0] * 2 / C), nz = Math.ceil(V.r[1] * 2 / C), g = 7, ny = g + Math.ceil(34 / C), x0 = V.c[0] - V.r[0], z0 = V.c[1] - V.r[1];
  const N = nx * ny * nz, wt = new Float32Array(N), col = new Float32Array(N * 3), solid = new Uint8Array(N);
  const srgb = (v) => Math.max(0, Math.min(255, 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));
  const put = (x, y, z, r, gg, b, a, up) => { const i = Math.floor((x - x0) / C), k = Math.floor((z - z0) / C), j = g + Math.floor(y / C); if (i < 0 || k < 0 || j < 0 || i >= nx || k >= nz || j >= ny) return; const q = i + k * nx + j * nx * nz, w = a * (up ? 2 : 1); wt[q] += a; col[q * 3] += r * w; col[q * 3 + 1] += gg * w; col[q * 3 + 2] += b * w; solid[q] = 2; cw[q] += w; };
  const cw = new Float32Array(N), geos = new Map(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  const stamp = (kind, m4) => {
    if (!geos.has(kind)) { const L = place.kinds[kind].lods.at(-1); geos.set(kind, ['lit', 'glow'].filter((p) => L[p]).map((p) => decodePart(place.bin, L[p], L.s, true))); }
    for (const G of geos.get(kind)) {
      const P = G.attributes.position.array, CC = G.attributes.color.array, Nn = G.attributes.normal.array;
      for (let q = 0; q < P.length; q += 12) {
        const e1 = [P[q + 3] - P[q], P[q + 4] - P[q + 1], P[q + 5] - P[q + 2]], e2 = [P[q + 9] - P[q], P[q + 10] - P[q + 1], P[q + 11] - P[q + 2]];
        const s = m4.getMaxScaleOnAxis(), l1 = Math.hypot(...e1) * s, l2 = Math.hypot(...e2) * s, n1 = Math.max(1, Math.ceil(l1 / (C * 0.4))), n2 = Math.max(1, Math.ceil(l2 / (C * 0.4))), a = l1 * l2 / n1 / n2;
        const r = srgb((CC[q] + CC[q + 6]) / 131070), gg = srgb((CC[q + 1] + CC[q + 7]) / 131070), b = srgb((CC[q + 2] + CC[q + 8]) / 131070);
        nn.set(Nn[q], Nn[q + 1], Nn[q + 2]).normalize().transformDirection(m4);
        for (let i = 0; i < n1; i++) for (let k = 0; k < n2; k++) { const u = (i + 0.5) / n1, w = (k + 0.5) / n2; v.set(P[q] + e1[0] * u + e2[0] * w, P[q + 1] + e1[1] * u + e2[1] * w, P[q + 2] + e1[2] * u + e2[2] * w).applyMatrix4(m4); put(v.x - nn.x * C * 0.25, v.y - nn.y * C * 0.25, v.z - nn.z * C * 0.25, r, gg, b, a, nn.y > 0.5); }
      }
    }
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), pos = new THREE.Vector3();
  for (const p of place.pieces) {
    if (p.cloud || /^(shadow|hen|cat)/.test(p.name || '') || Math.abs(p.p[0]) > 300 || p.near) continue;
    E.set(p.rxz?.[0] || 0, p.ry, p.rxz?.[1] || 0, 'YXZ'); M.compose(pos.set(...p.p), Q.setFromEuler(E), S.setScalar(p.s || 1)); stamp(p.k, M);
  }
  for (let q = 0; q < N; q++) if (solid[q]) { if (wt[q] < C * C * 0.3) solid[q] = 0; else { solid[q] = 1; for (let a = 0; a < 3; a++) col[q * 3 + a] /= cw[q]; } }
  // the ground, from her pictures of it
  const planes = place.planes.filter((p) => p.img).sort((a, b) => b.w - a.w).map((p) => ({ ...p, im: png(path.join(dir, p.img)) }));
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const s = [0, 0, 0, 0];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const x = x0 + (i + (a + 0.5) / 4) * C, z = z0 + (k + (b + 0.5) / 4) * C; let c = null;
      for (const p of planes) { const u = (x - p.p[0]) / p.w + 0.5, w = (z - p.p[2]) / p.h + 0.5; if (u >= 0 && u < 1 && w >= 0 && w < 1) c = p.im.at(Math.floor(u * p.im.w), Math.floor(w * p.im.h)); }
      if (c) { s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++; }
    }
    const top = i + k * nx + (g - 1) * nx * nz;
    for (let j = 0; j < g; j++) { const q = i + k * nx + j * nx * nz; if (solid[q] && j < g) continue; solid[q] = 1; const c = q === top && s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : [112, 84, 58]; col[q * 3] = c[0]; col[q * 3 + 1] = c[1]; col[q * 3 + 2] = c[2]; }
  }
  return { nx, ny, nz, solid, col, g: g - 1 };
}

// ------------------------------------------------------------------------------------------ the island
function island(V, G) {
  const { nx, ny, nz, solid, col, g } = G, at = (i, j, k) => i + k * nx + j * nx * nz;
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) / nx * 2 - 1, w = (k + 0.5) / nz * 2 - 1, r = Math.hypot(u, w) + (hash2(i >> 1, k >> 1, 5) - 0.5) * 0.05;
    let s = ny - 1; while (s >= 0 && !solid[at(i, s, k)]) s--;
    if (r > 0.985) { for (let j = 0; j < ny; j++) solid[at(i, j, k)] = 0; continue; }
    // the ground under it thins toward the rim, broken off rough beneath
    const depth = 1.5 + (1 - r * r) * (g * 0.72) + hash2(i >> 2, k >> 2, 9) * 1.6 + hash2(i, k, 3) * 0.8;
    let t = s; while (t > 0 && solid[at(i, t - 1, k)]) t--; // (the lowest of the unbroken run under the top, as a rule 0)
    const ground = Math.min(s, g);
    for (let j = 0; j < Math.min(ground - depth, ny); j++) solid[at(i, j, k)] = 0;
    for (let j = 0; j <= ground; j++) { const q = at(i, j, k); if (!solid[q] && j > ground - depth) { solid[q] = 1; col.set([110, 96, 84], q * 3); } }
    if (s < 0) continue;
  }
  // what the outside air reaches; whatever is walled off from it (the inside of a house) counts as solid
  const out = new Uint8Array(nx * ny * nz), st = [];
  const push = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return; const q = at(i, j, k); if (out[q] || solid[q]) return; out[q] = 1; st.push([i, j, k]); };
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { push(i, 0, k); push(i, ny - 1, k); }
  for (let j = 0; j < ny; j++) { for (let k = 0; k < nz; k++) { push(0, j, k); push(nx - 1, j, k); } for (let i = 0; i < nx; i++) { push(i, j, 0); push(i, j, nz - 1); } }
  while (st.length) { const [i, j, k] = st.pop(); push(i + 1, j, k); push(i - 1, j, k); push(i, j + 1, k); push(i, j - 1, k); push(i, j, k + 1); push(i, j, k - 1); }
  let y0 = ny, y1 = 0;
  const cells = new Int32Array(nx * ny * nz), pal = new Map();
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const q = at(i, j, k); if (out[q]) continue;
    const seen = i === 0 || k === 0 || j === 0 || i === nx - 1 || k === nz - 1 || j === ny - 1 || out[q - 1] || out[q + 1] || out[q - nx] || out[q + nx] || out[q - nx * nz] || out[q + nx * nz];
    y0 = Math.min(y0, j); y1 = Math.max(y1, j);
    if (!seen) { cells[q] = -1; continue; }
    const c = [0, 1, 2].map((a) => Math.min(255, Math.round(col[q * 3 + a] / 10) * 10)), h = (c[0] << 16) | (c[1] << 8) | c[2];
    cells[q] = h + 1; pal.set(h, (pal.get(h) || 0) + 1);
  }
  const cols = [...pal.entries()].sort((a, b) => b[1] - a[1]).slice(0, 200).map((e) => e[0]), map = new Map();
  const near = (h) => { if (!map.has(h)) { let b = 0, bd = 1e9; cols.forEach((c, i) => { const d = ((c >> 16) - (h >> 16)) ** 2 + (((c >> 8) & 255) - ((h >> 8) & 255)) ** 2 + ((c & 255) - (h & 255)) ** 2; if (d < bd) { bd = d; b = i; } }); map.set(h, b); } return map.get(h); };
  const NY = y1 - y0 + 1, buf = Buffer.alloc(8 + cols.length * 3 + nx * NY * nz);
  buf.write('OVW1', 0, 'latin1'); buf[4] = nx; buf[5] = NY; buf[6] = nz; buf[7] = cols.length;
  cols.forEach((c, i) => { buf[8 + i * 3] = c >> 16; buf[9 + i * 3] = (c >> 8) & 255; buf[10 + i * 3] = c & 255; });
  let o = 8 + cols.length * 3, n = 0;
  for (let j = y0; j <= y1; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++, o++) { const c = cells[at(i, j, k)]; if (c) { buf[o] = c < 0 ? 1 : 1 + near(c - 1); n++; } }
  return { buf, nx, ny: NY, nz, n, colours: cols.length };
}

fs.mkdirSync(OUT, { recursive: true });
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VIEWS)) {
  const V = VIEWS[id], t = Date.now(), G = V.tt ? ttCells(id, V) : cityCells(id, V), R = island(V, G), z = zlib.gzipSync(R.buf, { level: 9 });
  fs.writeFileSync(path.join(OUT, id + '.bin.gz'), z);
  console.log(id, `${R.nx} x ${R.ny} x ${R.nz}, ${R.colours} colours, ${(z.length / 1024).toFixed(0)} KB, ${Date.now() - t} ms`);
}
