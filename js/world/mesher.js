// Chunk mesher: face culling, per-vertex ambient occlusion, flood-filled sky light and block light.
// Produces plain typed arrays (no three.js) so it can be tested in Node or moved to a worker.
import { BLOCKS, B } from '../data/blocks.js';
import { WORLD, BIOME } from './geo.js';
import { hash3 } from '../core/math.js';
import { isCross, PART_GROUND, PART_UNDER } from './gen.js';
import { PROP, PROP_SHADOW, PROP_TINT, PROP_FACES, propShape, propMesh, propSegMesh } from './props.js';

const { CS, H } = WORLD;
const M = 7; // light margin
const RX = CS + 2 * M, RZ = CS + 2 * M;
const ridx = (x, y, z) => (y * RZ + z) * RX + x;

const OPAQUE = new Uint8Array(256), SOLIDISH = new Uint8Array(256), EMIT = new Uint8Array(256), CROSS = new Uint8Array(256), ROOF = new Uint8Array(256), UNSEEN = new Uint8Array(256);
for (const b of BLOCKS) if (b) { OPAQUE[b.id] = b.opaque ? 1 : 0; SOLIDISH[b.id] = b.solid && !b.liquid ? 1 : 0; EMIT[b.id] = b.light; CROSS[b.id] = isCross(b.id) ? 1 : 0; UNSEEN[b.id] = b.unseen ? 1 : 0; }
OPAQUE[0] = 0;
// Roofs are built as stairs of whole blocks (world/structures.js); each step is drawn as a slope down to the step
// below it, so a roof reads as pitched. Only the drawing changes: a body still stands on the steps.
for (const k of ['ROOF_RED', 'ROOF_SLATE', 'ROOF_COPPER', 'HAY']) if (B[k] != null) ROOF[B[k]] = 1;
const DOWN_FACES = [0, 1, 4, 5];

function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const COL = BLOCKS.map((b) => b && { top: hexRGB(b.top), side: hexRGB(b.side), bottom: hexRGB(b.bottom), spots: b.spots ? hexRGB(b.spots) : null, var: b.var });

// Grass and foliage tint per biome (multipliers).
const TINT = [];
TINT[BIOME.PLAINS] = [1.0, 1.0, 0.95];
TINT[BIOME.FOREST] = [0.72, 0.86, 0.78];
TINT[BIOME.MOUNTAIN] = [0.85, 0.9, 0.9];
TINT[BIOME.KATZE] = [0.85, 0.8, 0.7];
TINT[BIOME.MARSH] = [0.86, 0.9, 0.7];
TINT[BIOME.HILLS] = [1.05, 0.98, 0.85];
TINT[BIOME.SNOW] = [0.85, 0.95, 0.95];
TINT[BIOME.TOWN] = [0.95, 1.0, 0.9];
const TINTED = new Set([B.GRASS, B.TALLGRASS, B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES, B.REEDS]);

// Surface patterns: the terrain shader paints each face finely (1/16 m texels) by its block's pattern, so the
// world's 1 m blocks read as built of bricks, boards, tiles, thatch and stones. Ids match TERRAIN_FS.
export const PAT = { NONE: 0, GRASS: 1, SOIL: 2, STONE: 3, COBBLE: 4, PEBBLE: 5, BRICK: 6, PLANK: 7, LOG: 8, LEAF: 9, TILE: 10, PLASTER: 11, THATCH: 12, CLOTH: 13, MARBLE: 14, BARREL: 15, BOOKS: 16, FURROW: 17, GRAIN: 18, GLASS: 19, METAL: 20, CRATE: 21, STRATA: 22, BLADES: 23, FLOWER: 24, WHEAT: 25, BARS: 26, ASHLAR: 27, LANTERN: 28 };
const PATS = new Uint8Array(256);
for (const [k, v] of Object.entries({
  GRASS: 'GRASS', DIRT: 'SOIL', MUD: 'SOIL', ASH: 'SOIL', STONE: 'STONE', DARKSTONE: 'STONE', IRON_ORE: 'STONE', MITHRIL_ORE: 'STONE', TOMBSTONE: 'STONE', OBSIDIAN: 'STONE',
  COBBLE: 'COBBLE', GRAVEL: 'PEBBLE', PATH: 'PEBBLE', BRICK: 'BRICK', PLANKS: 'PLANK', CHEST: 'PLANK', BOARD: 'PLANK', ALCHEMY: 'PLANK', LOG: 'LOG', DEAD_WOOD: 'LOG', CHARRED: 'LOG',
  LEAVES: 'LEAF', PINE_LEAVES: 'LEAF', BIRCH_LEAVES: 'LEAF', APPLES: 'LEAF', BLOSSOM: 'LEAF', ROOF_RED: 'TILE', ROOF_SLATE: 'TILE', ROOF_COPPER: 'TILE', PLASTER: 'PLASTER', HAY: 'THATCH',
  WOOL_RED: 'CLOTH', WOOL_BLUE: 'CLOTH', CLOTH_GREEN: 'CLOTH', CARPET: 'CLOTH', BANNER_KING: 'CLOTH', BANNER_AINZ: 'CLOTH', BANNER_EMPIRE: 'CLOTH', BED: 'CLOTH',
  MARBLE: 'MARBLE', BARREL: 'BARREL', BOOKSHELF: 'BOOKS', FARMLAND: 'FURROW', SAND: 'GRAIN', SNOW: 'GRAIN', GLASS: 'GLASS',
  ANVIL: 'METAL', GOLD: 'METAL', FORGE: 'STONE', CRATE: 'CRATE', SANDSTONE: 'STRATA', IRON_BARS: 'BARS', BONE: 'PEBBLE',
  STONEBRICK: 'ASHLAR', BLOODSTONE: 'ASHLAR', DARK_PLANKS: 'PLANK', SIGN: 'PLANK', WOOL_WHITE: 'CLOTH', KITCHEN: 'BRICK', BIRCH_LOG: 'LOG', MOSS: 'COBBLE', ICE: 'GRAIN', ALTAR: 'MARBLE', LANTERN: 'LANTERN',
  TALLGRASS: 'BLADES', REEDS: 'BLADES', FLOWER_RED: 'FLOWER', FLOWER_YELLOW: 'FLOWER', HERB: 'FLOWER', MUSHROOM: 'FLOWER', WHEAT: 'WHEAT',
})) if (B[k] != null) PATS[B[k]] = PAT[v];
// the sides of a low top of grass: the grass pattern moved down, so its fringe runs along the low top (TERRAIN_FS)
const GRASS_Q = 28; // + quarters (1 to 3)
let curPat = 0, curTop = 0; // (crossed plants also mark their top corners, so the shader knows how high up a blade it is)

const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const CORN = [[0, 0], [1, 0], [1, 1], [0, 1]];
const AO = [0.5, 0.68, 0.84, 1];

class Buf {
  constructor(n = 4096) { this.pos = new Float32Array(n * 3); this.nrm = new Int8Array(n * 3); this.col = new Uint8Array(n * 3); this.lit = new Uint8Array(n * 2); this.pat = new Uint8Array(n); this.idx = []; this.n = 0; }
  grow() {
    const c = this.pos.length / 3 * 2;
    const p = new Float32Array(c * 3); p.set(this.pos); this.pos = p;
    const n = new Int8Array(c * 3); n.set(this.nrm); this.nrm = n;
    const k = new Uint8Array(c * 3); k.set(this.col); this.col = k;
    const l = new Uint8Array(c * 2); l.set(this.lit); this.lit = l;
    const t = new Uint8Array(c); t.set(this.pat); this.pat = t;
  }
  vert(x, y, z, nx, ny, nz, r, g, b, sky, blk) {
    if (this.n * 3 + 3 > this.pos.length) this.grow();
    const i = this.n * 3;
    this.pos[i] = x; this.pos[i + 1] = y; this.pos[i + 2] = z;
    this.nrm[i] = nx * 127; this.nrm[i + 1] = ny * 127; this.nrm[i + 2] = nz * 127;
    this.col[i] = r > 255 ? 255 : r; this.col[i + 1] = g > 255 ? 255 : g; this.col[i + 2] = b > 255 ? 255 : b;
    this.lit[this.n * 2] = sky; this.lit[this.n * 2 + 1] = blk; this.pat[this.n] = curPat * 2 + curTop;
    return this.n++;
  }
  out() {
    if (!this.n) return null;
    const nv = this.n;
    const idx = nv > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx);
    return { pos: this.pos.slice(0, nv * 3), nrm: this.nrm.slice(0, nv * 3), col: this.col.slice(0, nv * 3), lit: this.lit.slice(0, nv * 2), pat: this.pat.slice(0, nv), idx };
  }
}

const blk = new Uint8Array(RX * RZ * H);
const sky = new Uint8Array(RX * RZ * H);
const bl = new Uint8Array(RX * RZ * H);
const topR = new Int16Array(RX * RZ);
const partY = new Int16Array(RX * RZ), partQ = new Uint8Array(RX * RZ); // a column's low top of ground (gen.js), -1 for none
const fillR = (x, y, z) => { const c = z * RX + x; return partY[c] === y ? partQ[c] / 4 : 1; };
const queue = new Int32Array(RX * RZ * H);

function floodFill(L, qlen, decay) {
  let head = 0;
  while (head < qlen) {
    const i = queue[head++];
    const v = L[i] - decay;
    if (v <= 0) continue;
    const x = i % RX, z = Math.floor(i / RX) % RZ, y = Math.floor(i / (RX * RZ));
    if (x > 0) { const j = i - 1; if (L[j] < v && !OPAQUE[blk[j]]) { L[j] = v; queue[qlen++] = j; } }
    if (x < RX - 1) { const j = i + 1; if (L[j] < v && !OPAQUE[blk[j]]) { L[j] = v; queue[qlen++] = j; } }
    if (z > 0) { const j = i - RX; if (L[j] < v && !OPAQUE[blk[j]]) { L[j] = v; queue[qlen++] = j; } }
    if (z < RZ - 1) { const j = i + RX; if (L[j] < v && !OPAQUE[blk[j]]) { L[j] = v; queue[qlen++] = j; } }
    if (y > 0) { const j = i - RX * RZ; if (L[j] < v && !OPAQUE[blk[j]]) { L[j] = v; queue[qlen++] = j; } }
    if (y < H - 1) { const j = i + RX * RZ; if (L[j] < v && !OPAQUE[blk[j]]) { L[j] = v; queue[qlen++] = j; } }
  }
}

// opts.far: props drawn in their coarse far version (chunks out past the near ring, or with detail turned off)
export function meshChunk(world, cx, cz, opts = {}) {
  const far = !!opts.far;
  const x0 = cx * CS - M, z0 = cz * CS - M;
  // 1. copy the padded region
  for (let gz = -1; gz <= 1; gz++) for (let gx = -1; gx <= 1; gx++) {
    const ncx = cx + gx, ncz = cz + gz;
    const inWorld = ncx >= 0 && ncz >= 0 && ncx < (world.X || WORLD.X) / CS && ncz < (world.Z || WORLD.Z) / CS;
    const ch = inWorld ? world.getChunk(ncx, ncz) : null;
    const ax = gx < 0 ? CS - M : 0, bx = gx > 0 ? M : CS; // local x range in neighbour
    const az = gz < 0 ? CS - M : 0, bz = gz > 0 ? M : CS;
    for (let lz = az; lz < bz; lz++) for (let lx = ax; lx < bx; lx++) {
      const rxx = gx < 0 ? lx - (CS - M) : gx === 0 ? lx + M : lx + M + CS;
      const rzz = gz < 0 ? lz - (CS - M) : gz === 0 ? lz + M : lz + M + CS;
      topR[rzz * RX + rxx] = ch ? ch.top[lz * CS + lx] : 0;
      for (let y = 0; y < H; y++) blk[ridx(rxx, y, rzz)] = ch ? ch.data[(y * CS + lz) * CS + lx] : 0;
      const pt = ch && ch.part ? ch.part[lz * CS + lx] : 0;
      partY[rzz * RX + rxx] = pt ? pt >> 2 : -1; partQ[rzz * RX + rxx] = pt & 3;
    }
  }
  // a low top of ground stays low only while it is still ground and nothing solid stands on it
  for (let c = 0; c < RX * RZ; c++) {
    const y = partY[c];
    if (y < 0) continue;
    const x = c % RX, z = (c - x) / RX;
    if (!PART_GROUND[blk[ridx(x, y, z)]] || (y + 1 < H && !PART_UNDER[blk[ridx(x, y + 1, z)]])) partY[c] = -1;
  }
  // 2. sky light: open sky = 15, flood under overhangs
  sky.fill(0); bl.fill(0);
  let q = 0;
  for (let z = 0; z < RZ; z++) for (let x = 0; x < RX; x++) {
    const t = topR[z * RX + x];
    for (let y = t + 1; y < H; y++) sky[ridx(x, y, z)] = 15;
  }
  for (let z = 0; z < RZ; z++) for (let x = 0; x < RX; x++) {
    const t = topR[z * RX + x];
    const nb = [x > 0 ? topR[z * RX + x - 1] : t, x < RX - 1 ? topR[z * RX + x + 1] : t, z > 0 ? topR[(z - 1) * RX + x] : t, z < RZ - 1 ? topR[(z + 1) * RX + x] : t];
    let mn = t;
    for (const v of nb) if (v < mn) mn = v;
    for (let y = mn + 1; y <= t; y++) {
      const i = ridx(x, y, z);
      if (!OPAQUE[blk[i]] && sky[i] < 13) { sky[i] = 13; queue[q++] = i; }
    }
  }
  floodFill(sky, q, 2);
  // 3. block light from emitters
  q = 0;
  for (let i = 0; i < blk.length; i++) { const e = EMIT[blk[i]]; if (e) { bl[i] = e; queue[q++] = i; } }
  if (q) floodFill(bl, q, 2);

  // 4. faces
  const opaque = new Buf(8192), trans = new Buf(1024), cross = new Buf(1024);
  const chunk = world.getChunk(cx, cz);
  const biome = chunk.biome;
  const wx0 = cx * CS, wz0 = cz * CS;
  for (let y = 0; y < H; y++) for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
    const rx = lx + M, rz = lz + M;
    const i = ridx(rx, y, rz);
    const b = blk[i];
    if (!b || UNSEEN[b]) continue; // (Trap Trick's ground: she draws it herself)
    const C = COL[b];
    const wx = wx0 + lx, wz = wz0 + lz;
    curPat = PATS[b];
    let tr = 1, tg = 1, tb = 1;
    if (TINTED.has(b) || PROP_TINT[b]) { const t = TINT[biome[lz * CS + lx]] || TINT[0]; tr = t[0]; tg = t[1]; tb = t[2]; }
    const vr = 1 + (hash3(wx, y, wz, 11) - 0.5) * 2 * C.var;
    const dip = y > 0 ? 1 - fillR(rx, y - 1, rz) : 0; // standing on a low top of ground, it sits that much lower
    if (PROP[b]) { prop(opaque, b, i, rx, y, rz, lx, lz, hash3(wx, y, wz, 5), vr * tr, vr * tg, vr * tb, far, -dip); continue; }
    if (CROSS[b]) {
      const s = sky[i] * 17, l = bl[i] * 17;
      const c = C.side;
      const r = c[0] * tr * vr, g = c[1] * tg * vr, bb = c[2] * tb * vr;
      const hgt = b === B.WHEAT ? 0.9 : b === B.REEDS ? 1.4 : b === B.MUSHROOM ? 0.45 : b === B.HERB ? 0.55 : 0.8;
      const o = (hash3(wx, y, wz, 3) - 0.5) * 0.3;
      for (const [ax, az, bx, bz] of [[0.15, 0.15, 0.85, 0.85], [0.85, 0.15, 0.15, 0.85]]) {
        curTop = 0;
        const v0 = cross.vert(lx + ax + o, y - dip, lz + az, 0, 1, 0, r * 0.75, g * 0.75, bb * 0.75, s, l);
        cross.vert(lx + bx + o, y - dip, lz + bz, 0, 1, 0, r * 0.75, g * 0.75, bb * 0.75, s, l);
        curTop = 1;
        cross.vert(lx + bx + o, y - dip + hgt, lz + bz, 0, 1, 0, r, g, bb, s, l);
        cross.vert(lx + ax + o, y - dip + hgt, lz + az, 0, 1, 0, r, g, bb, s, l);
        curTop = 0;
        cross.idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
      }
      continue;
    }
    const liquid = b === B.WATER;
    const glassy = !OPAQUE[b] && !liquid; // glass, lantern, crystal
    const buf = liquid || b === B.GLASS ? trans : opaque;
    const waterTop = liquid && blk[i + RX * RZ] !== B.WATER;
    // a low top of ground: its faces only reach up to fb; grass with one on it shows soil on its sides
    const col = rz * RX + rx, fb = partY[col] === y ? partQ[col] / 4 : 1;
    const sidePat = fb < 1 && b === B.GRASS ? GRASS_Q + partQ[col] : b === B.GRASS && partY[col] === y + 1 ? PAT.SOIL : curPat;
    const topPat = curPat;
    // a roof step with open air above it slopes down toward each side where the roof steps down (or that steps up
    // behind it); a ridge, stepping down both ways, stays whole
    let dn = 0;
    if (ROOF[b] && y + 1 < H && !OPAQUE[blk[i + RX * RZ]]) {
      for (const f of DOWN_FACES) {
        const ax = FACES[f].n[0], az = FACES[f].n[2];
        if (OPAQUE[blk[ridx(rx + ax, y, rz + az)]]) continue;
        if ((y > 0 && ROOF[blk[ridx(rx + ax, y - 1, rz + az)]]) || ROOF[blk[ridx(rx - ax, y + 1, rz - az)]]) dn |= 1 << f;
      }
      if ((dn & 3) === 3) dn &= ~3;
      if ((dn & 48) === 48) dn &= ~48;
    }
    const sx = dn ? (dn & 1 ? 1 : 0) - (dn & 2 ? 1 : 0) : 0, sz = dn ? (dn & 16 ? 1 : 0) - (dn & 32 ? 1 : 0) : 0, sl = Math.hypot(sx, 1, sz);
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      if (dn & (1 << f)) continue; // the face on a side the roof slopes down to is gone into the slope
      const nx = rx + F.n[0], ny = y + F.n[1], nz = rz + F.n[2];
      if (ny < 0) continue;
      const nb = ny >= H ? 0 : blk[ridx(nx, ny, nz)];
      // lo..hi: how much of a side the face covers (all of it, or the band above a lower neighbour's low top)
      let lo = 0, band = false;
      if (liquid) { if (nb === B.WATER || OPAQUE[nb]) continue; if (f !== 2 && nb !== 0 && !CROSS[nb]) continue; }
      else if (OPAQUE[nb]) {
        const fn = f === 2 || f === 3 ? 1 : fillR(nx, ny, nz);
        if (fn >= fb) continue;
        lo = fn; band = true;
      } else if (glassy && nb === b) continue;
      if (!liquid && b === B.GLASS && nb === B.WATER) continue;
      curPat = f === 2 || f === 3 ? topPat : sidePat;
      // a band over a neighbour's low top is lit from the open cell above that top
      const sy = band ? ny + 1 : ny;
      const base = f === 2 ? C.top : f === 3 ? C.bottom : C.side;
      let cr = base[0] * vr, cg = base[1] * vr, cb = base[2] * vr;
      if (C.spots) { const s = hash3(wx, y, wz, 40 + f) < 0.5 ? 0.45 : 0.2; cr += (C.spots[0] - cr) * s; cg += (C.spots[1] - cg) * s; cb += (C.spots[2] - cb) * s; }
      if (f === 2 || b !== B.GRASS) { cr *= tr; cg *= tg; cb *= tb; }
      const shade = f === 2 ? 1 : f === 3 ? 0.62 : f < 2 ? 0.8 : 0.88;
      const ux = F.u[0], uy = F.u[1], uz = F.u[2], vx = F.v[0], vy = F.v[1], vz = F.v[2];
      const pos = F.n[0] + F.n[1] + F.n[2] > 0;
      const bxp = lx + (pos ? F.n[0] : 0), byp = y + (pos ? F.n[1] : 0), bzp = lz + (pos ? F.n[2] : 0);
      const fi = sy >= H ? -1 : ridx(nx, sy, nz);
      const vi = [];
      const aos = [];
      for (let k = 0; k < 4; k++) {
        const [cu, cv] = CORN[k];
        const su = cu ? 1 : -1, sv = cv ? 1 : -1;
        let s1 = 0, s2 = 0, s3 = 0, a1 = 0, a2 = 0, a3 = 0, ls = 0, lb = 0, cnt = 0;
        if (fi >= 0) {
          const i1 = ridx(nx + ux * su, sy + uy * su, nz + uz * su);
          const i2 = ridx(nx + vx * sv, sy + vy * sv, nz + vz * sv);
          const i3 = ridx(nx + ux * su + vx * sv, sy + uy * su + vy * sv, nz + uz * su + vz * sv);
          const ok = (j) => j >= 0 && j < blk.length;
          s1 = ok(i1) && OPAQUE[blk[i1]] ? 1 : 0; s2 = ok(i2) && OPAQUE[blk[i2]] ? 1 : 0; s3 = ok(i3) && OPAQUE[blk[i3]] ? 1 : 0;
          // bulky props (barrels, beds, shelves) shade the floor and walls round them, though light passes them
          a1 = s1 || (ok(i1) && PROP_SHADOW[blk[i1]]) ? 1 : 0; a2 = s2 || (ok(i2) && PROP_SHADOW[blk[i2]]) ? 1 : 0; a3 = s3 || (ok(i3) && PROP_SHADOW[blk[i3]]) ? 1 : 0;
          ls = sky[fi]; lb = bl[fi]; cnt = 1;
          if (!s1 && ok(i1)) { ls += sky[i1]; lb += bl[i1]; cnt++; }
          if (!s2 && ok(i2)) { ls += sky[i2]; lb += bl[i2]; cnt++; }
          if (!s3 && !(s1 && s2) && ok(i3)) { ls += sky[i3]; lb += bl[i3]; cnt++; }
        } else { ls = 15; cnt = 1; }
        const ao = liquid ? 3 : a1 && a2 ? 0 : 3 - (a1 + a2 + a3);
        aos.push(ao);
        const a = AO[ao] * shade;
        let r = cr * a, g = cg * a, bb2 = cb * a;
        let py = byp + uy * cu + vy * cv;
        const px = bxp + ux * cu + vx * cv, pz = bzp + uz * cu + vz * cv;
        if (waterTop && py > y + 0.5) py = y + 0.88;
        else if (f === 2) py = y + fb;
        else if (f !== 3 && (lo > 0 || fb < 1)) py = y + lo + (py - y) * (fb - lo);
        // a sloped roof step: its top corners on a downhill side come down to the step's foot
        if (dn && py > y + 0.5 && ((dn & 1 && px - lx > 0.5) || (dn & 2 && px - lx < 0.5) || (dn & 16 && pz - lz > 0.5) || (dn & 32 && pz - lz < 0.5))) py = y;
        if (dn && f === 2) vi.push(buf.vert(px, py, pz, sx / sl, 1 / sl, sz / sl, r, g, bb2, Math.round((ls / cnt) * 17), Math.round((lb / cnt) * 17)));
        else vi.push(buf.vert(px, py, pz, F.n[0], F.n[1], F.n[2], r, g, bb2, Math.round((ls / cnt) * 17), Math.round((lb / cnt) * 17)));
      }
      if (aos[0] + aos[2] < aos[1] + aos[3]) buf.idx.push(vi[1], vi[2], vi[3], vi[1], vi[3], vi[0]);
      else buf.idx.push(vi[0], vi[1], vi[2], vi[0], vi[2], vi[3]);
    }
    curPat = topPat;
  }
  return { opaque: opaque.out(), trans: trans.out(), cross: cross.out() };
}

// A prop's small-voxel faces, copied into the chunk at its cell: lit by the cell's sky light (or the open air above
// it) and block light, burning parts at full block light, faces against a solid neighbour left out.
function prop(buf, b, i, rx, y, rz, lx, lz, hash, kr, kg, kb, far, yo = 0) {
  const at = (dx, dy, dz) => { const yy = y + dy; return yy < 0 ? B.STONE : yy >= H ? 0 : blk[ridx(rx + dx, yy, rz + dz)]; };
  const { key, ctx } = propShape(b, at, hash, (id) => OPAQUE[id] === 1);
  const sk = Math.round(Math.max(sky[i], y + 1 < H ? sky[i + RX * RZ] : 15) * 17), bk = bl[i] * 17;
  curPat = 0; curTop = 0;
  propFaces(buf, propMesh(b, key, ctx, far), at, lx, y, lz, 0, kr, kg, kb, sk, bk, yo);
  // a lantern's chain up through the empty blocks to its ceiling, or its post down to the ground (world/props.js)
  for (let j = 1; j <= (ctx.chain || 0); j++) propFaces(buf, propSegMesh('chain', far), at, lx, y, lz, j, kr, kg, kb, sk, bk, 0);
  for (let j = 1; j <= (ctx.post || 0); j++) propFaces(buf, propSegMesh(j === ctx.post ? 'foot' : 'post', far), at, lx, y, lz, -j, kr, kg, kb, sk, bk, 0);
}
function propFaces(buf, pm, at, lx, y, lz, dy, kr, kg, kb, sk, bk, yo = 0) {
  const q = pm.q;
  for (let k = 0, o = 0; k < pm.f.length; k++, o += 29) {
    const F = PROP_FACES[pm.f[k]];
    if (pm.edge[k] && OPAQUE[at(F.n[0], F.n[1] + dy, F.n[2])]) continue;
    const v0 = buf.n;
    for (let c = 0; c < 4; c++) {
      const p = o + c * 7, lit = q[p + 6];
      buf.vert(lx + q[p], y + dy + yo + q[p + 1], lz + q[p + 2], F.n[0], F.n[1], F.n[2], q[p + 3] * (lit ? 1 : kr), q[p + 4] * (lit ? 1 : kg), q[p + 5] * (lit ? 1 : kb), sk, lit ? 255 : bk);
    }
    if (q[o + 28]) buf.idx.push(v0 + 1, v0 + 2, v0 + 3, v0 + 1, v0 + 3, v0);
    else buf.idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  }
}
