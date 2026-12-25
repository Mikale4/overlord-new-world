// The little place a mentor's test is played in (ui/trials/, docs/CLASS_PLAN.md "Mentors"; #372): some 64 m square of
// the game's own blocks, painted for the one test (its floor and whatever stands on it), with the country round it that
// the mentor lives in (their town's houses, their woods, the graves, a hall, a cave) and their own ground (world/
// grounds.js) set down at the edge of it. Meshed by the world's mesher and lit by the terrain's own shader, in a scene
// of its own that the game's renderer draws in place of the world (Game.update, mode 'trial').
//
// Places here are metres from the middle of the field, on its floor (y 0); block x reaches from x - 0.5 to x + 0.5.
import * as THREE from '../../vendor/three/three.module.min.js';
import { meshChunk } from '../world/mesher.js';
import { WORLD, BIOME, biomeAt, heightAt } from '../world/geo.js';
import { computeTop, tree } from '../world/gen.js';
import { Painter, building } from '../world/structures.js';
import { groundPiece } from '../world/grounds.js';
import { B } from '../data/blocks.js';
import { hash2, hash3, clamp, smoothstep, fbm } from '../core/math.js';
import { TERRAIN_VS, TERRAIN_FS } from './renderer.js';
import { VFX } from './vfx.js';
import { LOOK } from './vox.js';
import { animate, disposeModel } from './models.js';
import { profileOf } from './quality.js';

const { CS, H } = WORLD, HALF = 32, FLOOR = 20; // the floor's own blocks lie at this height in the little world

// ------------------------------------------------------------------------------------------ the light of a place
const LIGHT = {
  day: { sun: [0.42, 0.78, 0.5], sc: [1, 0.94, 0.84], amb: [0.58, 0.62, 0.7], torch: 0.5, top: [0.25, 0.47, 0.84], hor: [0.7, 0.8, 0.9], near: 26, far: 62 },
  dusk: { sun: [-0.62, 0.36, 0.42], sc: [1.02, 0.62, 0.36], amb: [0.44, 0.42, 0.52], torch: 0.95, top: [0.16, 0.2, 0.46], hor: [0.95, 0.55, 0.32], near: 22, far: 60 },
  night: { sun: [0.4, 0.75, 0.42], sc: [0.34, 0.42, 0.66], amb: [0.25, 0.28, 0.42], torch: 1.3, top: [0.02, 0.03, 0.085], hor: [0.07, 0.09, 0.18], near: 16, far: 56, stars: 1 },
  mist: { sun: [0.3, 0.8, 0.4], sc: [0.42, 0.46, 0.52], amb: [0.33, 0.35, 0.38], torch: 1.2, top: [0.16, 0.18, 0.2], hor: [0.3, 0.32, 0.34], near: 10, far: 42 },
  holy: { sun: [0.4, 0.8, 0.52], sc: [1.12, 1.02, 0.84], amb: [0.64, 0.64, 0.66], torch: 0.6, top: [0.36, 0.56, 0.88], hor: [0.92, 0.86, 0.72], near: 26, far: 62 },
  dream: { sun: [0.2, 0.8, 0.6], sc: [0.62, 0.56, 0.86], amb: [0.46, 0.4, 0.62], torch: 1.2, top: [0.13, 0.05, 0.26], hor: [0.035, 0.016, 0.085], near: 20, far: 52, stars: 2 },
  hall: { sun: [0.3, 0.85, 0.6], sc: [0.78, 0.62, 0.44], amb: [0.46, 0.4, 0.4], torch: 1.25, top: [0.035, 0.025, 0.03], hor: [0.07, 0.05, 0.05], near: 24, far: 70 },
  cave: { sun: [0.3, 0.85, 0.55], sc: [0.46, 0.4, 0.38], amb: [0.42, 0.38, 0.38], torch: 1.4, top: [0.02, 0.018, 0.025], hor: [0.05, 0.04, 0.05], near: 18, far: 56 },
};

// ------------------------------------------------------------------------------------------ the country round it
// A pen over one chunk: set(x, up, z, block) round the middle of the field (up 0 the floor itself, 1 what stands on it).
class Pen {
  constructor(p) { this.p = p; this.x0 = p.x0 - HALF; this.z0 = p.z0 - HALF; }
  set(x, y, z, b) { this.p.set(x + HALF, FLOOR + y, z + HALF, b); }
  get(x, y, z) { return this.p.get(x + HALF, FLOOR + y, z + HALF); }
  box(x0, y0, z0, x1, y1, z1, b) { for (let y = y0; y <= y1; y++) for (let z = Math.max(z0, this.z0); z <= Math.min(z1, this.z0 + CS - 1); z++) for (let x = Math.max(x0, this.x0); x <= Math.min(x1, this.x0 + CS - 1); x++) { const v = typeof b === 'function' ? b(x, y, z) : b; if (v != null) this.set(x, y, z, v); } }
  cols(fn) { for (let z = this.z0; z < this.z0 + CS; z++) for (let x = this.x0; x < this.x0 + CS; x++) fn(x, z); }
}
// one of a list, in patches with ragged edges (single blocks of every kind side by side look like a chessboard)
const pickB = (l, x, z, s = 5) => (Array.isArray(l) ? l[Math.floor(clamp((fbm(x * 0.13 + 40, z * 0.13 + 40, s, 2) - 0.5) * 2.1 + 0.5 + (hash2(x * 3 + 11, z * 5 + 7, s) - 0.5) * 0.3, 0, 0.999) * l.length)] : l);
const WILD = {
  [BIOME.PLAINS]: { top: B.GRASS, trees: [['oak', 0.16], ['birch', 0.05]], low: [[B.TALLGRASS, 0.2], [B.FLOWER_YELLOW, 0.03], [B.FLOWER_RED, 0.02], [B.BUSH, 0.012]], rise: 5 },
  [BIOME.FOREST]: { top: B.GRASS, trees: [['oak', 0.36], ['birch', 0.12], ['bigoak', 0.1]], low: [[B.TALLGRASS, 0.24], [B.BUSH, 0.03], [B.MUSHROOM, 0.012], [B.FLOWER_YELLOW, 0.02]], rise: 6 },
  [BIOME.MOUNTAIN]: { top: [B.GRASS, B.GRASS, B.STONE, B.GRAVEL], trees: [['pine', 0.2]], low: [[B.TALLGRASS, 0.08], [B.ROCKS, 0.03]], rise: 13, high: [B.STONE, B.STONE, B.GRAVEL], snow: 8 },
  [BIOME.KATZE]: { top: [B.DIRT, B.ASH, B.DIRT, B.MUD], trees: [['dead', 0.12]], low: [[B.ROCKS, 0.02], [B.BONE, 0.008], [B.TOMBSTONE, 0.012]], rise: 4 },
  [BIOME.MARSH]: { top: [B.GRASS, B.GRASS, B.MUD], trees: [['swamp', 0.16]], low: [[B.TALLGRASS, 0.26], [B.REEDS, 0.12]], rise: 3, pools: 1 },
  [BIOME.HILLS]: { top: B.GRASS, trees: [['oak', 0.1], ['pine', 0.06]], low: [[B.TALLGRASS, 0.2], [B.FLOWER_RED, 0.03], [B.BUSH, 0.014], [B.ROCKS, 0.01]], rise: 8 },
  [BIOME.SNOW]: { top: B.SNOW, trees: [['pine', 0.24]], low: [[B.ROCKS, 0.02]], rise: 13, high: [B.SNOW, B.STONE, B.SNOW] },
};
// how far a column lies outside what must stay open: the field itself, and the way the camera looks in from (+z)
const outOf = (F, x, z) => Math.max(F.x0 - x, x - F.x1, F.z0 - z, 0);
const SETS = {
  wild(p, S) {
    const W = WILD[S.biome] || WILD[BIOME.PLAINS], F = S.field, s = S.seed % 997;
    const rise = (x, z) => { const o = outOf(F, x, z) - 4; return o <= 0 ? 0 : Math.round(smoothstep(0, 20, o) * W.rise * (0.55 + 0.9 * fbm((x + s) / 11, (z - s) / 11, 3))); };
    p.cols((x, z) => {
      const h = rise(x, z), o = outOf(F, x, z);
      for (let y = -4; y < h; y++) p.set(x, y, z, y > h - 3 ? B.DIRT : B.STONE);
      const top = W.high && h > 4 ? (W.snow && h >= W.snow ? B.SNOW : pickB(W.high, x, z)) : pickB(W.top, x, z);
      p.set(x, h, z, top);
      if (W.pools && o > 1 && h < 1 && fbm((x - s) / 6, (z + s) / 6, 2) > 0.58) { p.set(x, h, z, B.WATER); p.set(x, h - 1, z, B.MUD); return; }
      if (o < 1) return;
      let r = hash2(x + s, z - s, 31);
      for (const [b, c] of W.low) { if (r < c) { if (b !== B.TOMBSTONE || o > 2) p.set(x, h + 1, z, b); break; } r -= c; }
    });
    // one tree at most to every 4 m square, none in the way of the camera
    for (let cz = -9; cz <= 8; cz++) for (let cx = -9; cx <= 8; cx++) {
      const x = cx * 4 + Math.floor(hash2(cx + s, cz, 41) * 4), z = cz * 4 + Math.floor(hash2(cx, cz + s, 42) * 4), o = outOf(F, x, z);
      if (Math.abs(x) > 29 || Math.abs(z) > 29 || o < 3 || z > F.z1 - 1 && Math.abs(x - (F.x0 + F.x1) / 2) < (F.x1 - F.x0) / 2 + 7) continue;
      if (S.home && Math.max(Math.abs(x - S.home.x), Math.abs(z - S.home.z)) < 9) continue;
      let r = hash2(cx - s, cz + 3, 43) * (z < F.z0 - 6 ? 0.7 : 1);
      for (const [k, c] of W.trees) { if (r < c) { tree({ set: (a, b, c2, v) => p.p.set(a, b, c2, v), get: (a, b, c2) => p.p.get(a, b, c2) }, x + HALF, FLOOR + rise(x, z) + 1, z + HALF, k, hash2(cx, cz, 44)); break; } r -= c; }
    }
  },
  // a square in a town: its houses on three sides, lamps, a tree or two, what people leave standing about
  town(p, S) {
    const F = S.field, T = { town: [B.COBBLE, B.PATH, B.COBBLE], townslate: [B.COBBLE, B.COBBLE, B.STONEBRICK], imperial: [B.STONEBRICK, B.MARBLE, B.STONEBRICK], whitewash: [B.STONEBRICK, B.PATH, B.STONEBRICK], holy: [B.MARBLE, B.STONEBRICK, B.MARBLE] }[S.style] || [B.COBBLE, B.PATH];
    p.cols((x, z) => { for (let y = -4; y < 0; y++) p.set(x, y, z, B.DIRT); p.set(x, 0, z, outOf(F, x, z) > 13 ? B.GRASS : pickB(T, x, z)); });
    const back = F.z0 - 12, L = F.x0 - 12, R = F.x1 + 4, alt = { town: 'townslate', townslate: 'town', imperial: 'imperialred', whitewash: 'holy', holy: 'whitewash' }[S.style];
    const put = (x, z, w, d, rot, i) => {
      if (S.home && Math.abs(x + w / 2 - S.home.x) < w / 2 + 7 && Math.abs(z + d / 2 - S.home.z) < d / 2 + 7) return;
      if (x < -HALF + 1 || z < -HALF + 1 || x + Math.max(w, d) > HALF - 1) return;
      building({ x: x + HALF, y: FLOOR, z: z + HALF, w, d, rot, floors: hash2(i, S.seed % 100, 6) < 0.4 ? 2 : 1, style: hash2(i, S.seed % 91, 7) < 0.3 ? alt : S.style, kind: 'home', id: 'st' + i, place: 'erantel' }).paint(p.p, {});
    };
    for (let i = 0; i < 6; i++) put(-30 + i * 10 + (i % 2), Math.max(-31, back - (i % 3)), 9, 8, 2, i);
    for (let i = 0; i < 3; i++) { put(Math.max(-31, L), F.z0 + 1 + i * 11, 9, 8, 1, 10 + i); put(Math.min(22, R), F.z0 + 1 + i * 11, 9, 8, 3, 20 + i); }
    for (const [x, z] of [[F.x0 - 2, F.z0 - 2], [F.x1 + 2, F.z0 - 2], [F.x0 - 2, F.z1 - 2], [F.x1 + 2, F.z1 - 2]]) { p.box(x, 1, z, x, 3, z, B.LOG); p.set(x, 4, z, B.LANTERN); }
    for (let i = 0; i < 7; i++) { const x = Math.round(F.x0 - 2 + hash2(i, S.seed % 77, 8) * (F.x1 - F.x0 + 4)), b = [B.BARREL, B.CRATE, B.SACKS, B.POTS, B.BENCH, B.BUSH][i % 6]; if (!p.get(x, 1, F.z0 - 3)) p.set(x, 1, F.z0 - 3, b); }
  },
  // a long hall: pillars, shelves of books or banners between them, a carpet, lamps
  hall(p, S) {
    const F = S.field, wall = S.wall || B.STONEBRICK, floor = S.floor || B.PLANKS, x0 = F.x0 - 5, x1 = F.x1 + 5, z0 = F.z0 - 5, top = 7;
    p.cols((x, z) => { for (let y = -4; y < 0; y++) p.set(x, y, z, B.STONE); p.set(x, 0, z, x < x0 || x > x1 || z < z0 ? wall : pickB(floor, x, z)); });
    p.box(x0, 1, z0 - 1, x1, top, z0, (x, y) => (y === top ? B.DARK_PLANKS : wall));
    for (const x of [x0, x1]) p.box(x, 1, z0, x, top, 31, (a, y) => (y === top ? B.DARK_PLANKS : wall));
    for (let z = z0 + 1; z < 30; z += 5) for (const x of [x0 + 1, x1 - 1]) { p.box(x, 1, z, x, top, z, S.pillar || B.MARBLE); p.set(x + (x < 0 ? 1 : -1), 4, z, B.LANTERN); }
    for (let x = x0 + 1; x < x1; x++) {
      const k = (x - x0) % 5;
      if (k === 0) { p.box(x, 1, z0 + 1, x, top, z0 + 1, S.pillar || B.MARBLE); p.set(x, 4, z0 + 2, B.LANTERN); } else if (S.books !== false && k !== 0) p.box(x, 1, z0 + 1, x, 4, z0 + 1, B.BOOKSHELF); else if (k === 2 || k === 3) p.box(x, 2, z0 + 1, x, 5, z0 + 1, S.banner || B.WOOL_RED);
    }
    for (let z = z0 + 2; z < 30; z++) for (const x of [x0 + 1, x1 - 1]) if ((z - z0 - 1) % 5 && S.books !== false) p.box(x, 1, z, x, 3, z, B.BOOKSHELF);
  },
  // under the mountain: rough rock on every side, lamps, crystals, and a channel of fire if it is a forge's
  cave(p, S) {
    const F = S.field, s = S.seed % 991;
    p.cols((x, z) => {
      const o = outOf(F, x, z), side = Math.max(o, z > F.z1 ? 0 : 0), h = side < 3 ? 0 : Math.round(clamp((side - 3) * 1.5, 0, 14) * (0.6 + 0.8 * fbm((x + s) / 7, (z + s) / 7, 3)));
      for (let y = -4; y < h; y++) p.set(x, y, z, B.DARKSTONE);
      p.set(x, h, z, h ? (hash3(x, h, z, 4) < 0.05 ? B.IRON_ORE : B.DARKSTONE) : pickB(S.floor || [B.STONE, B.DARKSTONE, B.GRAVEL], x, z));
      if (S.lava && o >= 1 && o < 2.2 && z < F.z1) { p.set(x, 0, z, B.LAVA); p.set(x, -1, z, B.DARKSTONE); return; }
      const r = hash2(x + s, z - s, 61);
      if (h > 0 && h < 6 && r < 0.02) p.set(x, h + 1, z, B.CRYSTAL); else if (o > 1 && h < 1 && r < 0.03) p.set(x, 1, z, B.ROCKS);
      else if (o > 1.5 && h < 1 && r > 0.985) for (let y = 1; y < 3 + r * 2; y++) p.set(x, y, z, B.DARKSTONE);
    });
    for (let z = F.z0 - 2; z <= F.z1; z += 6) for (const x of [F.x0 - 3, F.x1 + 3]) { p.box(x, 0, z, x, 3, z, B.STONEBRICK); p.set(x, 4, z, B.LANTERN); }
  },
};
SETS.void = () => {}; // nothing at all: a dream, and whatever hangs in it (ui/trials/stairs.js)
SETS.graves = (p, S) => {
  SETS.wild(p, { ...S, biome: BIOME.KATZE });
  const F = S.field;
  for (let z = F.z0 - 7; z < F.z1 - 2; z += 3) for (let x = F.x0 - 11; x <= F.x1 + 11; x += 3) if (outOf(F, x, z) > 2 && outOf(F, x, z) < 6 && hash2(x, z, S.seed % 57) < 0.55) p.set(x, 1, z, B.TOMBSTONE);
};

// The country a mentor lives in, from where they are on the map: { set, style, biome, light }.
const CITY = { capital: ['townslate', 'day'], arwintar: ['imperial', 'day'], holy: ['whitewash', 'holy'], theocracy: ['holy', 'holy'], argland: ['town', 'day'], dwarves: ['cave', 'cave'] };
export function countryOf(m) {
  if (!m) return { set: 'wild', biome: BIOME.PLAINS, light: 'day' };
  const c = CITY[m.map];
  if (c) return c[0] === 'cave' ? { set: 'cave', light: 'cave' } : { set: 'town', style: c[0], light: c[1] };
  if (typeof m.near === 'string') return { set: 'town', style: 'town', light: 'day' };
  const [x, z] = m.near || [470, 440], dead = ['skeleton', 'zombie', 'ghost', 'vampire'].includes(m.race);
  const b = biomeAt(x, z, heightAt(x, z));
  if (m.g === 'graves' || b === BIOME.KATZE) return { set: 'graves', biome: BIOME.KATZE, light: m.g === 'graves' ? 'night' : 'mist' };
  return { set: 'wild', biome: b === BIOME.TOWN ? BIOME.PLAINS : b, light: dead ? 'night' : 'day' };
}

// ------------------------------------------------------------------------------------------ the stage itself
const blank = () => ({ cx: -9, cz: -9, data: new Uint8Array(CS * CS * H), biome: new Uint8Array(CS * CS), heights: new Int16Array(CS * CS), part: new Uint16Array(CS * CS), top: new Int16Array(CS * CS), version: 0 });
let NONE = null;
const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();

export class TrialStage {
  // o: { field: {x0,x1,z0,z1}, set, style, biome, light, seed, wall, floor, ..., home: { kind, x, z, rot, ... } or null,
  //      paint(pen): what the test itself puts on the field }
  constructor(r, settings, o) {
    this.r = r; this.o = o; this.settings = settings;
    this.scene = new THREE.Scene();
    this.world = new THREE.Group(); this.world.position.set(0.5, 0, 0.5); this.scene.add(this.world); // everything but the blocks
    this.cam = new THREE.PerspectiveCamera(46, 1, 0.1, 500); this.scene.add(this.cam);
    this.rig = new THREE.PerspectiveCamera(46, 1, 0.1, 500); // (the free part of the screen, measured without its offset)
    this.actors = []; this.shakeT = 0; this.t = 0; this.eye = new THREE.Vector3(); this.look = new THREE.Vector3(); this.goal = null;
    this.lamp(LIGHT[o.light] ? o.light : 'day');
    this.build();
    this.vfx = new VFX(this.world); this.vfx.budget = profileOf(settings).fx ? 1 : 0.45;
  }
  lamp(name) {
    const L = this.lit = LIGHT[name], film = this.settings.filmLook !== false, gain = (film ? 1.3 : 1) * (LOOK.vivid ? 1.5 : 1), c = (a) => new THREE.Color(a[0], a[1], a[2]);
    const sd = new THREE.Vector3(...L.sun).normalize(), sc = c(L.sc), amb = c(L.amb), hor = c(L.hor);
    this.U = {
      uSunDir: { value: sd }, uSunCol: { value: sc }, uAmb: { value: amb }, uTorch: { value: new THREE.Color(1, 0.68, 0.36).multiplyScalar(L.torch) }, uFogCol: { value: hor }, uFogNear: { value: L.near }, uFogFar: { value: L.far },
      uPlayer: { value: new THREE.Vector4(0, 0, 0, 0) }, uPlayerCol: { value: new THREE.Color(0, 0, 0) }, uTime: { value: 0 }, uCutBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutY: { value: 9999 },
      uLeafBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uLeafY: { value: 9999 }, uFocus: { value: new THREE.Vector4(0, 0, 0, 0) }, uHaze: { value: hor.clone().lerp(new THREE.Color(1, 0.78, 0.5), 0.3) }, uGrade: { value: film ? 1 : 0 },
    };
    this.scene.fog = new THREE.Fog(hor, L.near, L.far);
    const sun = new THREE.DirectionalLight(sc, 1.5 * gain); sun.position.copy(sd).multiplyScalar(60);
    const hemi = new THREE.HemisphereLight(amb.clone().multiplyScalar(1.4), amb.clone().multiplyScalar(0.55), 1.2 * gain);
    this.scene.add(sun, sun.target, hemi);
    // the sky: from the horizon's colour up, and stars at night
    const g = new THREE.SphereGeometry(300, 24, 14), P = g.attributes.position, col = [], T = c(L.top), k = new THREE.Color();
    for (let i = 0; i < P.count; i++) { k.copy(hor).lerp(T, Math.pow(clamp(P.getY(i) / 300, 0, 1), 0.6)); col.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); this.sky.renderOrder = -10; this.scene.add(this.sky);
    if (L.stars) {
      const s = [], round = L.stars === 2, n = round ? 700 : 260; // (2: under your feet too)
      for (let i = 0; i < n; i++) { const a = hash2(i, 1, 3) * Math.PI * 2, e = round ? Math.asin(hash2(i, 2, 3) * 2 - 1) : 0.06 + hash2(i, 2, 3) * 1.4; s.push(Math.cos(a) * Math.cos(e) * 280, Math.sin(e) * 280, Math.sin(a) * Math.cos(e) * 280); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(s, 3));
      const st = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false })); st.renderOrder = -9; this.scene.add(st);
    }
  }
  build() {
    const { o } = this, biome = o.set === 'wild' || o.set === 'graves' ? o.biome : BIOME.TOWN, chunks = new Map();
    const S = { seed: 7, ...o, biome };
    for (let cz = 0; cz < 2; cz++) for (let cx = 0; cx < 2; cx++) {
      const c = { ...blank(), cx, cz }; c.biome.fill(biome ?? BIOME.TOWN); chunks.set(cx + cz * 64, c);
      const p = new Painter(c), pen = new Pen(p);
      (SETS[o.set] || SETS.wild)(pen, S);
      if (o.home) groundPiece({ id: 'trial', rot: 0, ...o.home, x: o.home.x + HALF, y: FLOOR + (o.home.y || 0), z: o.home.z + HALF, town: 1 }).paint(p);
      o.paint?.(pen);
      computeTop(c);
    }
    const W = { X: CS * 2, Z: CS * 2, getChunk: (x, z) => chunks.get(x + z * 64) || (NONE ||= blank()) };
    const mk = (opacity, extra = {}) => new THREE.ShaderMaterial({ vertexShader: TERRAIN_VS, fragmentShader: TERRAIN_FS, uniforms: { ...this.U, uOpacity: { value: opacity } }, ...extra });
    const mats = this.mats = { opaque: mk(1), trans: mk(0.72, { transparent: true, depthWrite: false, defines: { WATER: 1 } }), cross: mk(1, { side: THREE.DoubleSide, defines: { CROSS: 1 } }) };
    this.land = new THREE.Group(); this.scene.add(this.land);
    for (const c of chunks.values()) {
      const m = meshChunk(W, c.cx, c.cz);
      for (const part of ['opaque', 'trans', 'cross']) {
        const d = m[part]; if (!d?.idx?.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3, true)); g.setAttribute('acol', new THREE.BufferAttribute(d.col, 3, true));
        g.setAttribute('lit', new THREE.BufferAttribute(d.lit, 2, true)); g.setAttribute('apat', new THREE.BufferAttribute(d.pat, 1)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
        const mesh = new THREE.Mesh(g, mats[part]); mesh.position.set(c.cx * CS - HALF, -FLOOR - 1, c.cz * CS - HALF); if (part === 'trans') mesh.renderOrder = 2;
        this.land.add(mesh);
      }
    }
    // (kept for whoever asks what stands where: the stealth test's sight, and the tests)
    this.blockAt = (x, y, z) => { const a = x + HALF, b = z + HALF, c = chunks.get((a >> 5) + (b >> 5) * 64); return c && a >= 0 && b >= 0 ? c.data[((FLOOR + y) * CS + (b & 31)) * CS + (a & 31)] : 0; };
  }

  // ---------------------------------------------------------------- who and what is on it
  add(obj, x = 0, y = 0, z = 0, yaw = 0) { obj.position.set(x, y, z); obj.rotation.y = yaw; this.world.add(obj); return obj; }
  // a figure (render/models.js), kept moving: actor.state is what it is doing
  actor(model, x = 0, z = 0, yaw = 0, state = 'idle') { this.add(model, x, 0, z, yaw); const a = { m: model, state, speed: 1 }; this.actors.push(a); return a; }
  drop(a) { const m = a.m || a; this.world.remove(m); if (a.m) { this.actors = this.actors.filter((q) => q !== a); disposeModel(m); } }

  // ---------------------------------------------------------------- the camera
  // Look at pts from the way dir points (from them to the eye), as near as shows them all in rect (page pixels).
  view({ dir, pts, rect, fov = 46, pad = 0.04, time = 0 }) {
    const W = innerWidth, Hh = innerHeight, rc = rect || { x: 0, y: 0, w: W, h: Hh }, D = new THREE.Vector3(...dir).normalize(), P = pts.map((a) => new THREE.Vector3(...a));
    const cam = this.rig, look = new THREE.Vector3(); for (const p of P) look.addScaledVector(p, 1 / P.length);
    cam.fov = fov; cam.aspect = rc.w / Math.max(1, rc.h); cam.updateProjectionMatrix();
    const tan = Math.tan(fov * Math.PI / 360); let d = 20;
    for (let it = 0; it < 14; it++) {
      cam.position.copy(look).addScaledVector(D, d); cam.lookAt(look); cam.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9, deep = -1e9;
      for (const p of P) { v3.copy(p).applyMatrix4(cam.matrixWorldInverse); deep = Math.max(deep, v3.z); const z = Math.max(0.5, -v3.z), a = v3.x / (z * tan * cam.aspect), b = v3.y / (z * tan); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
      const right = v3.setFromMatrixColumn(cam.matrixWorld, 0), up = v4.setFromMatrixColumn(cam.matrixWorld, 1);
      look.addScaledVector(right, (x0 + x1) / 2 * d * tan * cam.aspect * 0.8).addScaledVector(up, (y0 + y1) / 2 * d * tan * 0.8);
      const k = Math.max((x1 - x0) / 2, (y1 - y0) / 2) / (1 - pad * 2);
      d = Math.max(1.5, d * (0.3 + 0.7 * k)); if (deep > -0.6) d += deep + 1.2;
    }
    const to = { eye: look.clone().addScaledVector(D, d), look, fov, rc };
    if (!time || !this.at) { this.at = to; this.goal = null; } else this.goal = { from: this.at, to, t: 0, time };
    this.aim(this.at);
    return this;
  }
  // straight there, wherever: eye and look as given
  place({ eye, look, rect, fov = 46, time = 0 }) {
    const rc = rect || { x: 0, y: 0, w: innerWidth, h: innerHeight }, to = { eye: new THREE.Vector3(...eye), look: new THREE.Vector3(...look), fov, rc };
    if (!time || !this.at) { this.at = to; this.goal = null; } else this.goal = { from: this.at, to, t: 0, time };
    this.aim(this.at); return this;
  }
  aim(a) {
    const c = this.cam, s = this.shakeT > 0 ? this.shakeT * this.shakeA : 0;
    c.fov = a.fov; c.aspect = a.rc.w / Math.max(1, a.rc.h);
    c.position.copy(a.eye); if (s) { c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s; }
    c.lookAt(a.look); // (its parent, the scene, is not turned or moved)
    c.position.x += 0.5; c.position.z += 0.5;
    // (the mist begins beyond what is played with, however far back a tall page puts the eye)
    const L = this.lit, more = Math.max(0, a.eye.distanceTo(a.look) - 16); if (L) { this.U.uFogNear.value = this.scene.fog.near = L.near + more; this.U.uFogFar.value = this.scene.fog.far = L.far + more; }
    c.setViewOffset(a.rc.w, a.rc.h, -a.rc.x, -a.rc.y, innerWidth, innerHeight);
    c.updateMatrixWorld();
    this.sky.position.copy(c.position);
  }
  shake(a = 0.25, t = 0.3) { this.shakeA = a / t; this.shakeT = Math.max(this.shakeT, t); }
  // a place on the field in page pixels, and a page pixel on the field (the floor at height y, or an upright plane at z)
  px(x, y, z) { v3.set(x + 0.5, y, z + 0.5).project(this.cam); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, off: v3.z > 1 }; }
  ray(px, py) { const o = this.cam.position, d = v3.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(this.cam).sub(o).normalize(); return { o: o.clone().sub(v4.set(0.5, 0, 0.5)), d: d.clone() }; }
  floorAt(px, py, y = 0) { const { o, d } = this.ray(px, py); if (Math.abs(d.y) < 1e-5) return null; const k = (y - o.y) / d.y; return k > 0 ? { x: o.x + d.x * k, z: o.z + d.z * k } : null; }
  wallAt(px, py, z) { const { o, d } = this.ray(px, py), k = (z - o.z) / d.z; return k > 0 ? { x: o.x + d.x * k, y: o.y + d.y * k } : null; }

  // ---------------------------------------------------------------- each frame
  step(dt) {
    this.t += dt; this.U.uTime.value = this.t;
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.goal) { const G = this.goal; G.t += dt; const k = clamp(G.t / G.time, 0, 1), e = k * k * (3 - 2 * k); this.at = { eye: G.from.eye.clone().lerp(G.to.eye, e), look: G.from.look.clone().lerp(G.to.look, e), fov: G.from.fov + (G.to.fov - G.from.fov) * e, rc: G.to.rc }; if (k >= 1) { this.at = G.to; this.goal = null; } }
    if (this.at) this.aim(this.at);
    for (const a of this.actors) animate(a.m, dt, a.state, a.speed);
    this.vfx.update(dt, this.t);
  }
  render() { this.r.gl.render(this.scene, this.cam); }
  dispose() {
    this.vfx.dispose();
    for (const a of this.actors) { this.world.remove(a.m); disposeModel(a.m); }
    this.land.traverse((m) => m.geometry?.dispose());
    for (const m of Object.values(this.mats)) m.dispose();
    this.scene.traverse((m) => { if (m === this.sky || m.isPoints) { m.geometry.dispose(); m.material.dispose(); } });
  }
}
export { THREE };
