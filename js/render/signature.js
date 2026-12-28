// Signature weapons: every Legend, Divine and World weapon has a model of its own (the owner's ask: "all legendary
// equipment and all world level equipment should have their own personal models... seen on the equipped
// character"). Each is drawn in the same hand frame as folk.js weaponGrid for its base type, so it is held and swung
// the same way: the grip at the origin, a blade along +z with its edges up and down (y); a staff or a bow along y.
// Every look here is this game's own (canon names, not canon art). The few that a story character already carries in
// this game (the Spuit Lance, 3F, the Shadow of Yggdrasil, the Staff of Ainz Ooal Gown) use that model.
// SIGNATURE[id].fine: how many of its voxels go to one of the others (1). SIGNATURE[id].fx: the affinities shown as particles around it (render/weaponfx.js); .col its own glow colour.
import { VX } from './vox.js';
import { guildStaff } from './ainz.js';
import { canonWeapon } from './guardians.js';
import { LEGEND_MODELS } from './legend_models.js';
import { HELLSING_MODELS } from './hellsing_arms.js';
import { GUN_LEGEND_MODELS } from './legend_guns.js';
import { SHIELD_LEGEND_MODELS } from './legend_shields.js';

const glow = VX.glow, TAU = Math.PI * 2;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const GOLD_D = 0x9a7414, GOLD = 0xd4a82a, GOLD_L = 0xf8e070, LEATHER_D = 0x4a2e1c, RED_SILK = 0x6a1018;

// Settings → Weapon graphics → Models: 'Own' draws these, 'Plain' the ordinary model of the base type
export const SIG_OPTS = { own: true };

// helpers in the hand frame
const grip = (g, z0, z1, a, b) => { for (let z = z0; z <= z1; z++) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, (z & 1) ? a : b); };
// a blade whose width at z is prof(z) = [lo, hi] (y); col(y, z, lo, hi) its colour; thick: a ridge one voxel either side
function blade(g, z0, z1, prof, col, thick) {
  for (let z = z0; z <= z1; z++) {
    const [lo, hi] = prof(z);
    for (let y = lo; y <= hi; y++) {
      const c = col(y, z, lo, hi);
      if (c == null) continue;
      g.set(0, y, z, c);
      if (thick && thick(y, z, lo, hi)) { g.set(1, y, z, c); g.set(-1, y, z, c); }
    }
  }
}
const taper = (z1, w, tip, lo = -w, hi = w) => (z) => { const t = (z1 - z) / tip; return t >= 1 ? [lo, hi] : [Math.round(lo * Math.max(0, t)), Math.round(hi * Math.max(0, t))]; };

// ---------------------------------------------------------------------------------------------- Legend
// Crocdabal: a black-green blade whose lower edge is set with bone teeth, a red seam down its middle, the guard an
// open jaw
function crocdabal() {
  const g = new VX.Grid(); g.jit = 0.03;
  const B = 0x1a2418, BL = 0x2e3a26, TOOTH = 0xe8e0c8, SEAM = glow(0xa01828);
  grip(g, -6, 0, 0x2a1a14, 0x5a1414);
  g.ell(0, 0, -7.5, 1.3, 1.3, 1.3, BL); g.set(1, 0, -7, glow(0xff3030)); g.set(-1, 0, -7, glow(0xff3030));
  for (let k = 0; k <= 5; k++) { g.set(0, 2 + k, 1 + Math.round(k * 0.6), BL); g.set(0, -2 - k, 1 + Math.round(k * 0.6), BL); g.set(1, 2 + k, 1 + Math.round(k * 0.6), B); g.set(1, -2 - k, 1 + Math.round(k * 0.6), B); }
  for (const y of [-7, 7]) g.set(0, y + Math.sign(y), 5, TOOTH);
  blade(g, 2, 40, taper(40, 2, 7), (y, z, lo, hi) => (y === 0 && z < 35 ? (z & 1 ? SEAM : B) : y === hi ? BL : B), (y) => y === 0);
  for (let z = 5; z <= 34; z += 3) { g.set(0, -3, z, TOOTH); g.set(0, -4, z + 1, TOOTH); }
  return g;
}
// Staff of the Wandering Sage: a gnarled staff with a vine wound up it, a crook at the head holding a caged light,
// charms hanging from it
function staffSage() {
  const g = new VX.Grid(); g.jit = 0.04;
  const W = 0x5a3a22, WD = 0x3a2414, VINE = 0x3a6a2a, CAGE = 0xb08a3a, LIGHT = glow(0xbfe4ff);
  for (let y = -30; y <= 40; y++) { const bx = Math.round(Math.sin(y * 0.21) * 0.6); g.set(bx, y, 0, y % 7 === 0 ? WD : W); if (y % 11 === 3) g.set(bx + 1, y, 0, WD); }
  for (let y = -26; y <= 38; y++) { const a = y * 0.5; g.set(Math.round(Math.cos(a) * 1.4), y, Math.round(Math.sin(a) * 1.4), VINE); }
  // the crook: up and over to one side, curling back down round the light
  let p = [0, 40, 0];
  for (let k = 1; k <= 16; k++) { const a = (k / 16) * Math.PI * 1.25, q = [0, 40 + Math.sin(a) * 6, Math.round(-3 + Math.cos(a) * -3) + 3]; g.line(...p, ...q, k & 1 ? W : WD); p = q; }
  g.ell(0, 44, 3, 1.4, 1.4, 1.4, LIGHT);
  for (let a = 0; a < 8; a++) { const t = (a / 8) * TAU; g.set(Math.round(Math.cos(t) * 2.4), 44 + Math.round(Math.sin(t) * 2.4), 3, CAGE); g.set(0, 44 + Math.round(Math.sin(t) * 2.4), 3 + Math.round(Math.cos(t) * 2.4), CAGE); }
  for (const [x, z, n, c] of [[1, 1, 4, glow(0x60e0c0)], [-1, -1, 3, glow(0xf0c060)], [0, 2, 5, glow(0xa0a0ff)]]) { for (let k = 0; k < n; k++) g.set(x, 39 - k, z, 0xc8b890); g.set(x, 38 - n, z, c); }
  return g;
}
// Swansong Lute: a black lute with white feather inlay round its face and a swan's neck and head below the fist
function swansongLute() {
  const g = new VX.Grid(); g.jit = 0.03;
  const BK = 0x16141a, FACE = 0x24202a, WHITE = 0xf2f0ea, NECK = 0x2a2430, STR = glow(0xe8eef8);
  for (let k = 0; k <= 9; k++) { const z = -4 - k, y = Math.round(Math.sin((k / 9) * Math.PI * 0.8) * 4); g.set(0, y, z, WHITE); g.set(0, y + 1, z, WHITE); }
  g.ell(0, 3, -14, 1, 1.3, 1.3, WHITE); g.set(0, 4, -16, GOLD); g.set(0, 3, -16, GOLD); g.set(1, 4, -14, 0x101010); g.set(-1, 4, -14, 0x101010);
  for (let z = -3; z <= 13; z++) { g.set(0, 0, z, NECK); g.set(0, 1, z, NECK); if (z % 3 === 0) g.set(1, 0, z, 0xc8c0b0); }
  const z0 = 14, len = 21;
  for (let k = 0; k <= len; k++) {
    const t = k / len, z = z0 + k, w = Math.max(2, Math.round(Math.sin(Math.min(1, t * 0.95 + 0.12) * Math.PI) * 7));
    for (let y = -w; y <= w; y++) {
      const yy = Math.round(y + 0.5), d = Math.round(Math.cos((y / (w + 0.5)) * Math.PI / 2) * 3);
      for (let x = -d; x <= 0; x++) g.set(x, yy, z, x === -d && Math.abs(y) < w - 1 && (z + Math.abs(y)) % 5 === 0 ? 0xc8c4cc : x === -d && Math.abs(y) === w ? WHITE : BK); // feathers in white on its back
      g.set(1, yy, z, Math.abs(y) === w ? WHITE : Math.abs(y) === w - 1 && (z & 1) ? tint(WHITE, -0.1) : FACE);
    }
  }
  for (let y = -1; y <= 2; y++) for (let z = 22; z <= 25; z++) if ((y - 0.5) ** 2 + (z - 23.5) ** 2 <= 2.6) g.set(1, y, z, 0x0a080c);
  for (let z = -2; z <= z0 + len - 3; z++) g.set(2, 0, z, STR);
  g.box(2, -2, z0 + len - 2, 2, 3, z0 + len - 2, GOLD);
  return g;
}
// Star-strung Harp: a night-blue frame trimmed in gold, a five-pointed star on its pillar, strings of light
function starstrungHarp() {
  const g = new VX.Grid(); g.jit = 0.03;
  const F = 0x1e2448, FL = 0x343a6a, STR = glow(0xc8d8ff), STAR = glow(0xffe890);
  for (let z = -2; z <= 30; z++) { g.set(0, 0, z, z % 6 === 0 ? GOLD : F); g.set(-1, 0, z, F); }
  const neck = (y) => 30 - Math.round(y * 0.45 + Math.sin((y / 15) * Math.PI) * 2);
  for (let y = 0; y <= 15; y++) { g.set(0, y, neck(y), FL); g.set(0, y, neck(y) + 1, y % 4 === 0 ? STAR : GOLD); }
  for (let k = 0; k <= 26; k++) { const y = 2 + Math.round(k * 13 / 26), z = 1 + k; for (let x = -2; x <= 1; x++) g.set(x, y, z, x === -2 ? GOLD : F); }
  for (let y = 4; y <= 14; y += 2) { const zb = 1 + Math.round((y - 2) * 26 / 13) + 1, zt = neck(y) - 1; for (let z = zb; z <= zt; z++) g.set(0, y, z, STR); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i & 1 ? 1.6 : 3.8; g.line(0, 0, 33, 0, Math.round(Math.cos(a) * r), 33 + Math.round(Math.sin(a) * r), STAR); }
  return g;
}
// Razor Edge: a long, thin blade of blue-white mithril with one edge that shines, a slim swept guard
function razorEdge() {
  const g = new VX.Grid(); g.jit = 0.02;
  const M = 0xa8e0f0, MD = 0x5a98b0, EDGE = glow(0xf4ffff);
  grip(g, -6, 0, 0xe8f0f4, 0x3a5a6a);
  g.ell(0, 0, -7.5, 0.9, 0.9, 1.6, MD);
  for (let k = 0; k <= 5; k++) { g.set(0, 1 + k, 1 + Math.round(k * k * 0.12), M); g.set(0, -1 - k, 1 + Math.round(k * k * 0.12), M); }
  blade(g, 2, 48, taper(48, 1, 6), (y, z, lo) => (y === lo ? EDGE : y === 0 ? M : MD));
  return g;
}
// Frost Pain: a blade of clear blue ice with a glowing core, crystals standing up along its back, a guard of ice
function frostPain() {
  const g = new VX.Grid(); g.jit = 0.03;
  const ICE = 0x9ad8f0, ICE_L = 0xe0f8ff, CORE = glow(0x7ae8ff);
  grip(g, -6, 0, 0x2a4a6a, 0xd8eef8);
  g.ell(0, 0, -7.5, 1.4, 1.4, 1.4, ICE_L); g.set(0, 0, -9, CORE);
  for (let k = -5; k <= 5; k++) { g.set(0, k, 1, Math.abs(k) >= 4 ? ICE_L : ICE); if (Math.abs(k) === 5) g.set(0, k, 2, ICE_L); }
  for (const s of [-1, 1]) g.set(s, 0, 1, ICE);
  blade(g, 2, 40, taper(40, 2, 7), (y, z, lo, hi) => (y === 0 && z < 36 ? CORE : y === lo ? ICE_L : ICE), (y) => y === 0);
  for (let z = 6; z <= 32; z += 5) { const h = 2 + ((z >> 2) & 1); for (let k = 1; k <= h; k++) g.set(0, 2 + k, z + k, k === h ? ICE_L : ICE); }
  return g;
}
// Demon Sword Kilineiram: a black blade with violet runes down it, a guard of horns swept back and a red eye at its heart
function kilineiram() {
  const g = new VX.Grid(); g.jit = 0.03;
  const B = 0x141218, BL = 0x2e2638, RUNE = glow(0xa050ff);
  grip(g, -6, 0, 0x1a1420, 0x3a1a3a);
  g.ell(0, 0, -7.5, 1.2, 1.2, 1.2, BL); g.set(0, 0, -9, BL); g.set(0, 0, -10, BL);
  for (let k = 0; k <= 6; k++) { const z = 1 - Math.round((k * k) / 9); g.set(0, 2 + k, z, BL); g.set(0, -2 - k, z, BL); }
  g.box(-1, -1, 1, 1, 1, 2, BL); g.set(1, 0, 1, glow(0xff2a2a)); g.set(-1, 0, 1, glow(0xff2a2a));
  blade(g, 3, 40, taper(40, 2, 7), (y, z, lo, hi) => (y === 0 && z < 35 && z % 5 < 3 ? RUNE : y === lo || y === hi ? BL : B), (y) => y === 0);
  return g;
}
// Sfeiz: a curved black blade that hooks back at its point, its edge a pale ghost-green, a little bone skull for a guard
function sfeiz() {
  const g = new VX.Grid(); g.jit = 0.03;
  const B = 0x161a18, EDGE = glow(0x8affb8), BONE = 0xd8d0b8;
  grip(g, -6, 0, 0x1a1a1a, 0x3a3a2a);
  g.ell(0, 0, -7.5, 1.1, 1.1, 1.1, BONE);
  g.box(0, -2, 1, 0, 2, 2, BONE); g.set(1, -1, 2, 0x101010); g.set(1, 1, 2, 0x101010); g.set(-1, -1, 2, 0x101010); g.set(-1, 1, 2, 0x101010);
  for (let z = 3; z <= 38; z++) {
    const k = (z - 3) / 35, lift = Math.round(k * k * 5), lo = -2 + lift, hi = 1 + lift - (z > 34 ? z - 34 : 0);
    for (let y = lo; y <= hi; y++) g.set(0, y, z, y === lo ? EDGE : B);
  }
  for (let k = 0; k < 4; k++) g.set(0, 4 - k, 38 + Math.round(k * 0.5), k ? B : EDGE); // the hook
  return g;
}
// Hyumilis: a straight grey-violet blade with an open window through its middle and a silver crescent for a guard
function hyumilis() {
  const g = new VX.Grid(); g.jit = 0.03;
  const B = 0x3a3446, BL = 0x5a5068, EDGE = glow(0xb090e0), SIL = 0xd0d4dc;
  grip(g, -6, 0, 0x2a2434, 0x4a4060);
  g.ell(0, 0, -7.5, 1.1, 1.1, 1.1, SIL);
  for (let a = -6; a <= 6; a++) g.set(0, a, 1 + Math.round((a * a) / 9), SIL);
  blade(g, 2, 40, taper(40, 2, 7), (y, z, lo, hi) => (z >= 10 && z <= 28 && y === 0 ? null : y === lo || y === hi ? EDGE : (z + y) % 4 === 0 ? BL : B));
  return g;
}
// Fel Iron: a great black axe with two crescent heads split by molten red cracks, a spike on top
function felIron() {
  const g = new VX.Grid(); g.jit = 0.03;
  const B = 0x18161a, BL = 0x2e2a30, MOLT = glow(0xff4a10);
  g.box(0, 0, -16, 0, 0, 34, (x, y, z) => (z % 8 === 0 ? 0x6a1a10 : B));
  for (const s of [1, -1]) for (let z = 22; z <= 37; z++) {
    const w = Math.round(12 - Math.abs(z - 29.5) * 0.75);
    for (let y = 1; y <= w; y++) { const crack = (y * 3 + z * 2 + (s > 0 ? 0 : 5)) % 11 === 0 || (y === w - 2 && z % 3 === 0); g.set(0, s * y, z, y >= w ? BL : crack ? MOLT : B); }
  }
  g.box(-1, -1, 24, 1, 1, 35, BL);
  for (let z = 36; z <= 41; z++) g.set(0, 0, z, z === 41 ? MOLT : BL);
  return g;
}
// The Dark Warrior's Greatsword: a broad black blade with a gold rim, a wide gold cross-guard, a red grip
function momonGreatsword() {
  const g = new VX.Grid(); g.jit = 0.02;
  const B = 0x18161c, BL = 0x2a2830;
  grip(g, -12, 0, 0x4a0e12, RED_SILK);
  g.ell(0, 0, -13.5, 1.6, 1.6, 1.6, GOLD);
  g.box(-1, -8, 1, 1, 8, 2, GOLD_D); g.box(0, -9, 1, 0, 9, 2, GOLD);
  blade(g, 3, 56, taper(56, 3, 9), (y, z, lo, hi) => (y === lo || y === hi ? GOLD : y === 0 ? BL : B), (y) => Math.abs(y) <= 1);
  return g;
}

// ---------------------------------------------------------------------------------------------- Divine
// God Slaying Emperor Blade: a huge white-silver blade with gold edges and blue runes in the fuller, a guard rising in
// three points to each side like a crown, flared wings at the blade's root
function godSlaying() {
  const g = new VX.Grid(); g.jit = 0.02;
  const W = 0xe4e8f0, WD = 0xb8c0cc, RUNE = glow(0x60b8ff);
  grip(g, -13, 0, 0x2a3a6a, 0xe8e0c8);
  g.ell(0, 0, -14.5, 1.8, 1.8, 1.8, GOLD); g.set(0, 0, -16.5, glow(0x80d0ff));
  g.box(-1, -9, 1, 1, 9, 2, GOLD_D);
  for (const s of [-1, 1]) for (const [y, h] of [[9, 4], [6, 3], [3, 2]]) for (let k = 0; k <= h; k++) g.set(0, s * y, 2 + k, k === h ? GOLD_L : GOLD);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) g.set(0, s * (4 + Math.round(k * 0.4)), 3 + k, W);
  blade(g, 3, 62, taper(62, 3, 10), (y, z, lo, hi) => (y === lo || y === hi ? GOLD : y === 0 && z > 6 && z < 54 && z % 4 < 2 ? RUNE : y === 0 ? WD : W), (y) => Math.abs(y) <= 1);
  return g;
}
// Takemikazuchi MK 8: a long curved blade with a lightning-shaped temper line glowing along its edge, a round guard
// ringed with eight small drums, a violet-bound hilt
function takemikazuchi() {
  const g = new VX.Grid(); g.jit = 0.02;
  const ST = 0xc8d0dc, STD = 0x8a94a4, BOLT = glow(0xfff070), SILK = 0x3a1a5a;
  for (let z = -12; z <= 0; z++) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, ((z + (x + y) * 2) & 3) === 0 && x + y !== 0 ? 0xe8e4d8 : SILK);
  g.ell(0, 0, -13.2, 1.1, 1.1, 0.8, GOLD);
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const r2 = x * x + y * y; if (r2 <= 17) g.set(x, y, 1, r2 >= 12 ? GOLD : 0x2a2a30); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.ell(Math.round(Math.cos(a) * 4.6), Math.round(Math.sin(a) * 4.6), 1, 0.7, 0.7, 0.7, i & 1 ? GOLD_L : 0x8a2020); }
  g.box(0, -1, 2, 0, 1, 2, GOLD);
  const L = 52;
  for (let z = 3; z <= L; z++) {
    const k = (z - 3) / (L - 3), lift = Math.round(k * k * 4), tip = L - z, hi = 1 + lift, lo = tip < 3 ? hi - tip : -1 + lift;
    const zig = lo + 1 + (((z >> 1) % 3) === 1 ? 1 : 0);
    for (let y = lo; y <= hi; y++) g.set(0, y, z, y === lo ? ST : y === zig && tip > 3 ? BOLT : y === hi ? STD : ST);
  }
  return g;
}
// Amaterasu & Tsukuyomi: a blade of day and night, its upper edge gold and burning, its lower edge pale silver, a sun
// disc and a crescent moon on either side of the guard
function amaterasu() {
  const g = new VX.Grid(); g.jit = 0.02;
  const SUN = 0xe8a830, SUN_E = glow(0xffc050), MOON = 0xc8d0e0, MOON_E = glow(0xe0ecff);
  grip(g, -6, 0, 0x6a1a10, 0x1a1a3a);
  g.ell(0, 0, -7.5, 1.2, 1.2, 1.2, GOLD);
  g.box(0, -1, 1, 0, 1, 2, GOLD);
  for (let a = 0; a < 12; a++) { const t = (a / 12) * TAU; g.set(0, 4 + Math.round(Math.cos(t) * 2.5), 2 + Math.round(Math.sin(t) * 2.5), a & 1 ? SUN_E : GOLD); }
  g.ell(0, 4, 2, 1, 1, 1, SUN_E);
  for (let a = 0; a <= 10; a++) { const t = Math.PI * 0.6 + (a / 10) * Math.PI * 0.8; g.set(0, -4 + Math.round(Math.cos(t) * 2.8), 2 + Math.round(Math.sin(t) * 2.8), MOON); }
  blade(g, 3, 40, taper(40, 2, 7), (y, z, lo, hi) => (y === hi ? SUN_E : y === lo ? MOON_E : y > 0 ? SUN : y < 0 ? MOON : (z & 1 ? SUN : MOON)), (y) => y === 0);
  return g;
}
// Susanoo: a dark storm-blue greatsword whose edges roll like waves, blue light running in streaks down it, a guard of
// curling waves
function susanoo() {
  const g = new VX.Grid(); g.jit = 0.03;
  const B = 0x1a2234, BL = 0x2e4060, FOAM = 0xc8e0f0, STREAK = glow(0x4ab0ff);
  grip(g, -12, 0, 0x1a2a3a, 0x3a5a7a);
  g.ell(0, 0, -13.5, 1.5, 1.5, 1.5, BL);
  for (const s of [-1, 1]) for (let k = 0; k <= 7; k++) { const a = (k / 7) * Math.PI * 1.4; g.set(0, s * (2 + Math.round(k * 0.8)), 1 + Math.round(Math.sin(a) * 2), k > 5 ? FOAM : BL); }
  for (let z = 3; z <= 58; z++) {
    const tip = 58 - z, w = tip < 8 ? Math.round(3 * tip / 8) : 3, wave = Math.round(Math.sin(z * 0.55) * 1.1);
    for (let y = -w + Math.min(0, wave); y <= w + Math.max(0, wave); y++) {
      const edge = y === -w + Math.min(0, wave) || y === w + Math.max(0, wave);
      g.set(0, y, z, edge ? (wave !== 0 && (z % 3 === 0) ? FOAM : BL) : (y === 0 || y === 1) && z % 7 < 4 ? STREAK : B);
      if (Math.abs(y) <= 1) { g.set(1, y, z, B); g.set(-1, y, z, B); }
    }
  }
  return g;
}
// Houyi's Bow: a great golden bow with red-gold light inlaid along its limbs and a sun disc at each tip
function houyiBow() {
  const g = new VX.Grid(); g.jit = 0.03;
  const INLAY = glow(0xff9030), SUN = glow(0xffd060);
  for (let y = -26; y <= 26; y++) {
    const a = Math.abs(y), z = Math.round(Math.pow(a / 26, 2) * -6) + 3 + (a > 22 ? a - 22 : 0);
    g.set(0, y, z, a < 3 ? RED_SILK : a % 5 === 0 ? INLAY : GOLD); g.set(0, y, z - 1, a < 3 ? RED_SILK : GOLD_D);
  }
  for (const s of [-1, 1]) { g.ell(0, s * 27, 7, 0.8, 1.6, 1.6, SUN); for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU; g.set(0, s * 27 + Math.round(Math.cos(t) * 3), 7 + Math.round(Math.sin(t) * 3), GOLD_L); } }
  g.box(0, -25, -3, 0, 25, -3, glow(0xfff0c0));
  return g;
}

// ---------------------------------------------------------------------------------------------- World
// Ginnungagap: a short black rod, a violet thread wound up it, and at its tip a ring of violet light around a sphere
// of nothing
function ginnungagap() {
  const g = new VX.Grid(); g.jit = 0.02;
  const ROD = 0x141018, VIO = glow(0xa060ff), VOID = 0x040208;
  for (let z = -3; z <= 13; z++) { g.set(0, 0, z, ROD); const a = z * 0.9; if (z > -2) g.set(Math.round(Math.cos(a)), Math.round(Math.sin(a)), z, z & 1 ? VIO : 0x3a2050); }
  for (let a = 0; a < 28; a++) { const t = (a / 28) * TAU; g.set(0, Math.round(Math.cos(t) * 4.5), 19 + Math.round(Math.sin(t) * 4.5), VIO); if (a % 7 === 0) g.set(1, Math.round(Math.cos(t) * 4.5), 19 + Math.round(Math.sin(t) * 4.5), glow(0xf0e0ff)); }
  g.ell(0, 0, 19, 1.6, 1.6, 1.6, VOID);
  for (const [y, z] of [[0, 14], [0, 15]]) g.set(0, y, z, ROD);
  return g;
}
// Longinus: a pale shaft wound with gold, a long leaf-shaped blade of white gold with a line of light down it, two
// small wings at its root
function longinus() {
  const g = new VX.Grid(); g.jit = 0.02;
  const IV = 0xe8e0d0, LINE = glow(0xfffbe8);
  for (let z = -26; z <= 44; z++) { g.set(0, 0, z, IV); const a = z * 0.45; if ((z & 1) === 0) g.set(Math.round(Math.cos(a)), Math.round(Math.sin(a)), z, GOLD); }
  g.box(-1, -1, 44, 1, 1, 46, GOLD); g.box(-1, -1, -28, 1, 1, -27, GOLD);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) g.set(0, s * (2 + k), 45 + Math.round(k * 0.6), k === 4 ? GOLD_L : GOLD);
  for (let z = 47; z <= 70; z++) {
    const t = (z - 47) / 23, w = Math.round(Math.sin(Math.min(1, t * 1.25) * Math.PI) * 3.2 * (1 - t * 0.35));
    for (let y = -w; y <= w; y++) g.set(0, y, z, y === 0 ? LINE : Math.abs(y) === w ? GOLD_L : 0xf4ecd0);
  }
  return g;
}
// World Savior: a heavy club of pale gold, veins of light running through it, crystal studs that shine
function worldSavior() {
  const g = new VX.Grid(); g.jit = 0.03;
  const PG = 0xe8d8a0, PGD = 0xb8a060, VEIN = glow(0xfff0a0), GEM = glow(0xffffff);
  for (let z = -5; z <= 0; z++) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, (z & 1) ? RED_SILK : 0x8a1a20);
  g.ell(0, 0, -6.5, 1.2, 1.2, 1.2, GOLD);
  for (let z = 1; z <= 26; z++) {
    const rr = 1 + Math.max(0, z - 2) * 0.11;
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
      if (x * x + y * y > rr * rr + 0.3) continue;
      const vein = ((Math.round(Math.atan2(y, x) * 3) + z) % 6 === 0) && x * x + y * y > (rr - 1) * (rr - 1);
      g.set(x, y, z, vein ? VEIN : VX.hash3(x, y, z) < 0.2 ? PGD : PG);
    }
  }
  for (const [x, y, z] of [[3, 0, 18], [-3, 1, 21], [0, 3, 24], [1, -3, 15], [-2, -2, 25], [2, 2, 12]]) g.set(x, y, z, GEM);
  g.ell(0, 0, 27, 1.2, 1.2, 0.8, GEM);
  return g;
}
// Billion Blades: a blade made of many small blades, overlapping shards of steel, gold and silver along a thin core,
// a guard of fanned little blades
function billionBlades() {
  const g = new VX.Grid(); g.jit = 0.02;
  const CORE = 0x8a8e96, SH = [0xd2d8e0, 0xd4a82a, 0xe8ecf4, 0xa4aab4], SPARK = glow(0xfff4c0);
  grip(g, -6, 0, LEATHER_D, 0x8a6a2a);
  g.ell(0, 0, -7.5, 1.2, 1.2, 1.2, GOLD);
  for (let k = -3; k <= 3; k++) for (let j = 0; j < 4; j++) g.set(0, k * 2 + Math.sign(k) * Math.round(j * 0.3), 1 + j, j === 3 ? GOLD_L : SH[(k + 3) & 3]);
  for (let z = 3; z <= 42; z++) g.set(0, 0, z, CORE);
  for (let i = 0; i < 26; i++) {
    const z = 4 + Math.round(i * 1.45), s = i & 1 ? 1 : -1, w = z > 38 ? 1 : 2 + (i % 3 === 0 ? 1 : 0), c = SH[i & 3];
    for (let k = 0; k <= w; k++) { g.set(0, s * k, z + Math.round(k * 0.6), k === w ? (i % 5 === 0 ? SPARK : tint(c, 0.3)) : c); if (k < w) g.set(0, s * k, z + 1 + Math.round(k * 0.6), shade(c, 0.85)); }
  }
  return g;
}

// id → { build, fx: affinities shown (render/weaponfx.js), col: its own glow, world: a World Item }
export const SIGNATURE = {
  sword_darkness: { build: crocdabal, fx: ['blood'], col: 0xa01828 },
  staff_sage: { build: staffSage, fx: ['arcane'], col: 0xbfe4ff },
  swansong_lute: { build: swansongLute, fx: ['sonic'], col: 0xe8eef8 },
  starstrung_harp: { build: starstrungHarp, fx: ['star'], col: 0xffe890 },
  razor_edge: { build: razorEdge, fx: ['glint'], col: 0xf4ffff },
  frost_pain: { build: frostPain, fx: ['cold'], col: 0x7ae8ff },
  kilineiram: { build: kilineiram, fx: ['dark'], col: 0xa050ff },
  sfeiz: { build: sfeiz, fx: ['fear'], col: 0x8affb8 },
  hyumilis: { build: hyumilis, fx: ['dark'], col: 0xb090e0 },
  fel_iron: { build: felIron, fx: ['fire'], col: 0xff4a10 },
  momon_greatsword: { build: momonGreatsword, fx: ['glint'], col: 0xf8e070 },
  spuit_lance: { build: () => canonWeapon('spuit'), fx: ['blood'], col: 0xb070e8 },
  bardiche_3f: { build: () => canonWeapon('bardiche'), fx: ['dark'], col: 0xa878e8 },
  god_slaying_blade: { build: godSlaying, fx: ['holy', 'cold'], col: 0x60b8ff },
  takemikazuchi_mk8: { build: takemikazuchi, fx: ['lightning'], col: 0xfff070 },
  amaterasu_tsukuyomi: { build: amaterasu, fx: ['fire', 'holy'], col: 0xffc050 },
  susanoo: { build: susanoo, fx: ['lightning', 'water'], col: 0x4ab0ff },
  houyi_bow: { build: houyiBow, fx: ['fire'], col: 0xff9030 },
  shadow_yggdrasil: { build: () => canonWeapon('yggdrasil'), fx: ['nature'], col: 0x80e070 },
  ginnungagap: { build: ginnungagap, fx: ['dark', 'arcane'], col: 0xa060ff, world: true },
  staff_aog: { build: guildStaff, fx: ['arcane', 'dark'], col: 0xc060ff, world: true },
  longinus: { build: longinus, fx: ['holy'], col: 0xfffbe8, world: true },
  world_savior: { build: worldSavior, fx: ['holy'], col: 0xfff0a0, world: true },
  billion_blades: { build: billionBlades, fx: ['glint'], col: 0xfff4c0, world: true },
  // Trap Trick's deck, Fifty-Two Wonders (data/items.js tt_deck): its fanned cards (render/guardians.js)
  tt_deck: { build: () => canonWeapon('cards'), fx: ['arcane'], col: 0xf2559f },
  // this game's own Legends and World weapons, three Legends and a World weapon of every kind (render/legend_models.js)
  ...LEGEND_MODELS,
  // Hellsing's own four, drawn at half the voxel (render/hellsing_arms.js)
  ...HELLSING_MODELS,
  ...GUN_LEGEND_MODELS, // the guns' Legends and World weapons (data/gunlegends.js)
  ...SHIELD_LEGEND_MODELS, // the three Legends and the World shield (data/shieldlegends.js)
};
// The signature model an item has (a forged or tempered copy keeps its plain piece's), if any
export const sigOf = (it) => (!it ? null : SIGNATURE[it.id] ? it.id : SIGNATURE[it.plain] ? it.plain : SIGNATURE[it.base] ? it.base : null);
const GRIDS = new Map();
export function signatureGrid(id) {
  if (!GRIDS.has(id)) GRIDS.set(id, SIGNATURE[id].build());
  return GRIDS.get(id);
}

// ---------------------------------------------------------------------------------------------- affinities
// What a weapon shows as particles (render/weaponfx.js): its damage type, an added element (forged), what its blows
// leave behind, life drain, a glowing metal; a signature weapon adds its own. Some on-hit kinds show nothing (a stun).
const BY_DTYPE = { fire: 'fire', cold: 'cold', lightning: 'lightning', holy: 'holy', negative: 'dark', acid: 'acid', sonic: 'sonic', arcane: 'arcane', poison: 'poison' };
const BY_STATUS = { burn: 'fire', slow: 'cold', freeze: 'cold', poison: 'poison', bleed: 'blood', fester: 'rot', fear: 'fear', blind: 'dark', root: 'nature', shock: 'lightning' };
const BY_METAL = { flame: 'fire', frost: 'cold', cold: 'cold', storm: 'lightning', blood: 'blood' };
export function weaponAffinities(it) {
  if (!it) return [];
  const out = new Set(), sig = SIGNATURE[sigOf(it)];
  const dt = it.weapon?.dtype || it.dtype;
  if (BY_DTYPE[dt]) out.add(BY_DTYPE[dt]);
  if (it.extra && BY_DTYPE[it.extra[0]]) out.add(BY_DTYPE[it.extra[0]]);
  const hits = it.onHits?.length ? it.onHits : it.onHit ? [it.onHit] : [];
  for (const h of hits) if (BY_STATUS[h[0]]) out.add(BY_STATUS[h[0]]);
  if (it.mods?.drain > 0) out.add('blood');
  if (BY_METAL[it.vis?.metal]) out.add(BY_METAL[it.vis.metal]);
  if (sig) for (const k of sig.fx) out.add(k);
  return [...out];
}
// The tier a weapon's effects belong to: 'world', 'legend' (Legend or Divine), or '' (any other)
export const weaponTier = (it) => (!it ? '' : it.worldItem || it.rarity === 'world' ? 'world' : it.rarity === 'legend' || it.rarity === 'divine' ? 'legend' : '');
