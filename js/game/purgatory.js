// Purgatory (#429): Hellsing's domain (rpg/revenant.js 'purgatory'), the way Wonderland is Trap Trick's. The owner: "the
// ability to travel to Purgatory/bring Purgatory here (another dimension, similar mechanics like Trap Trick's Wonderland)".
//
// The fight is swallowed: a burning rift widens on a plain of ash under a red moon that has
// something in front of it; a cathedral with its lights on and nobody in it, a river that is not water, chains that
// come down out of the sky with cages on the ends, and a long line of people with lanterns, waiting. The field is the
// same field laid in cracked flags, as high as the ground there was; what blocked the way is a grave, a railing, a dead
// tree. Nothing of the rules changes: this only draws. All of it is made here, voxel by voxel, and is this game's own.
//
// The way it is hung above the world, and what the battle view calls, are game/domain.js's (WonderDomain).
import { stoneField, flames, bakeCrust } from '../render/purgatoryStone.js';
import { createPull, tearField } from '../render/purgatoryPull.js';
import { portal } from '../render/purgatoryPortal.js';
import { THREE } from '../render/renderer.js';
import { VX } from '../render/vox.js';
import { playAction } from '../render/models.js';
import { graphicsOf } from '../render/quality.js';
import { EL } from '../data/spellooks.js';
import { isGun } from '../data/guns.js';
import { WonderDomain, boardOf, around, openSide, ease, LIFT } from './domain.js';

const H = VX.hash3, glow = VX.glow;
// what is heard as the field goes: the portal opens, twice breaks wider, and takes the rest
const PULL_SOUNDS = [[0, 'release'], [0.24, 'thunder'], [0.48, 'explode'], [0.66, 'steam']];
const IRON = 0x2e2b33;
const EMBER = glow(0xff6a1c), HOT = glow(0xffc25a);

// ------------------------------------------------------------------------------------------ the pieces, made once
const stone = (a, b, c) => (x, y, z) => { const h = H(x, y, z); return h < 0.16 ? c : h > 0.82 ? b : a; };
const GREY = stone(0x5c5658, 0x767074, 0x443f43), DARK = stone(0x3a3438, 0x4c464a, 0x2a2529);
const iron = (x, y, z) => { const h = H(x, y, z); return h < 0.12 ? 0x5a3a2c : h > 0.86 ? 0x4c4954 : IRON; };
let KIT = null;
const grid = (size, make) => { const g = new VX.Grid(); g.jit = 0.03; make(g); return VX.meshGrid(g, size, { ao: true }); };
const PIECES = {
  tomb: [1 / 16, (g) => { // a headstone, round at the top, with a cross cut in it and somebody's candle
    g.box(-8, 0, -5, 8, 1, 6, DARK);
    for (let y = 2; y <= 17; y++) for (let x = -6; x <= 6; x++) { if (y > 12 && Math.hypot(x, y - 12) > 6.4) continue; if (H(x, y, 5) < 0.03) continue; const cut = (x === 0 && y > 6 && y < 15) || (y === 12 && Math.abs(x) < 3); g.box(x, y, -3, x, y, 0, GREY); if (!cut) g.set(x, y, 1, GREY(x, y, 1)); }
    g.box(4, 2, 4, 5, 4, 5, 0xd8ccb0).set(4, 5, 4, HOT);
  }],
  cross: [1 / 16, (g) => { g.box(-6, 0, -5, 6, 2, 5, DARK).box(-4, 3, -3, 4, 4, 3, GREY); g.box(-1, 5, -1, 1, 26, 1, GREY).box(-7, 17, -1, 7, 19, 1, GREY); for (const [x, y] of [[-8, 18], [8, 18], [0, 27]]) g.box(x - 1, y - 2, -1, x + 1, y + 2, 1, GREY); g.box(-3, 15, 2, 3, 15, 2, 0x5a1a1a).box(3, 9, 2, 3, 15, 2, 0x5a1a1a); }],
  fence: [1 / 16, (g) => { for (let x = -8; x <= 8; x += 4) { g.box(x, 0, 0, x, 15 + (x % 8 ? 0 : 3), 0, iron); g.set(x - 1, 14, 0, IRON).set(x + 1, 14, 0, IRON); } g.box(-8, 4, 0, 8, 4, 0, iron).box(-8, 11, 0, 8, 11, 0, iron); g.box(-9, 0, -2, -7, 19, 2, DARK).box(7, 0, -2, 9, 19, 2, DARK); g.ell(-8, 21, 0, 2, 2, 2, 0xcfc4ac).ell(8, 21, 0, 2, 2, 2, 0xcfc4ac); for (const s of [-8, 8]) g.set(s - 1, 21, 2, EMBER).set(s + 1, 21, 2, EMBER); }],
  candles: [1 / 16, (g) => { g.ell(0, 0, 0, 8, 2, 7, 0x9a8c74); for (const [x, z, h] of [[0, 0, 13], [-4, 1, 8], [4, 2, 10], [-1, 5, 5], [2, -4, 7], [-5, -3, 4], [6, -2, 5]]) { g.box(x - 1, 0, z - 1, x + 1, h, z, (a, b, c) => (H(a, b, c) < 0.2 ? 0xc8b890 : 0xe0d4b4)); g.set(x, h + 1, z, HOT).set(x, h + 2, z, EMBER); } }],
  crypt: [1 / 16, (g) => { g.box(-8, 0, -8, 8, 3, 8, DARK).box(-7, 4, -7, 7, 15, 7, (x, y, z) => (z === 7 && Math.abs(x) < 3 && y < 13 ? (Math.abs(x) === 2 || y % 4 === 0 ? IRON : y < 7 ? EMBER : 0x1a0a0a) : GREY(x, y, z))).box(-8, 16, -8, 8, 17, 8, DARK); for (let k = 0; k < 7; k++) g.box(-7 + k, 18 + k, -8, 7 - k, 18 + k, 8, GREY); g.box(0, 25, 7, 0, 30, 7, IRON).box(-2, 28, 7, 2, 28, 7, IRON); }],
  tree: [1 / 12, (g) => {
    const bark = (x, y, z) => (H(x, y >> 2, z) < 0.3 ? 0x1e1618 : H(x, y, z) > 0.9 ? 0x4a3a38 : 0x2e2426);
    const limb = (x, y, z, dx, dy, dz, n, r, d) => { for (let i = 0; i < n; i++) { g.ell(x, y, z, r, r, r, bark); x += dx; y += dy; z += dz; dx += (H(i, d, n) - 0.5) * 0.5; dz += (H(n, i, d) - 0.5) * 0.5; dy += 0.02; r *= 0.955; if (d > 0 && i > 3 && i % 5 === 0) limb(x, y, z, (H(i, 1, d) - 0.5) * 2.2, 0.55 + H(i, 2, d) * 0.4, (H(i, 3, d) - 0.5) * 2.2, Math.round(n * 0.55), r * 0.75, d - 1); } };
    for (let i = 0; i < 5; i++) { const a = i * 1.26; g.line(0, 3, 0, Math.sin(a) * 6, 0, Math.cos(a) * 6, bark, 1.2); }
    limb(0, 0, 0, 0.1, 1, 0.05, 30, 2.6, 2);
  }],
  soul: [1 / 14, (g) => { // one of those who wait: a cowl, and a lantern
    for (let y = 0; y <= 17; y++) { const r = y < 12 ? 4.2 - y * 0.12 : 3 - (y - 12) * 0.12; g.ell(0, y, 0, r, 0.7, r * 0.85, (a, b, c) => (H(a, b >> 1, c) < 0.25 ? 0x1c181c : 0x2a252a)); }
    g.ell(0, 20, 0, 3, 3.6, 3, 0x2a252a); g.ell(0, 19.6, 1.6, 1.8, 2.2, 1.6, 0x0c0808); g.box(-3, 12, 2, -3, 12, 6, 0x2a252a); g.box(-4, 8, 5, -2, 11, 7, (x, y, z) => (Math.abs(x + 3) + Math.abs(z - 6) === 2 ? IRON : HOT));
  }],
  link: [1 / 10, (g) => { for (let y = 0; y <= 9; y++) for (const x of [-3, 3]) if (y > 0 && y < 9) g.box(x - (x > 0 ? 1 : 0), y, -1, x + (x > 0 ? 0 : 1), y, 0, iron); g.box(-2, 0, -1, 2, 1, 0, iron).box(-2, 8, -1, 2, 9, 0, iron); }],
  gibbet: [1 / 10, (g) => { // a cage, and who is in it
    for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2, x = Math.sin(t) * 7, z = Math.cos(t) * 7; g.line(x, -24, z, x, -4, z, iron, 0.5).line(x, -4, z, x * 0.2, 1, z * 0.2, iron, 0.5); }
    for (const y of [-24, -14, -4]) for (let a = 0; a < 44; a++) { const t = a / 44 * Math.PI * 2; g.set(Math.round(Math.sin(t) * 7), y, Math.round(Math.cos(t) * 7), IRON); }
    g.ell(0, -24, 0, 6.4, 0.8, 6.4, iron); const B = 0xc8bca4;
    g.ell(0, -8, 2, 2.4, 2.8, 2.6, B).set(-1, -8, 5, 0x140c0c).set(1, -8, 5, 0x140c0c); g.box(0, -17, 0, 0, -11, 0, B); for (let k = 0; k < 4; k++) g.line(-3, -12 - k * 1.5, 1, 3, -12 - k * 1.5, 1, B, 0.4); g.line(-3, -12, 0, -6, -18, 5, B, 0.4).line(3, -12, 0, 4, -21, 3, B, 0.4).line(-1, -18, 0, -4, -23, 4, B, 0.5).line(1, -18, 0, 4, -23, 2, B, 0.5);
  }],
  bell: [1 / 8, (g) => { for (let y = 0; y <= 18; y++) { const r = y < 3 ? 10.5 - y * 0.8 : 8 - Math.pow((y - 3) / 15, 2.4) * 4.2; for (let a = 0; a < 90; a++) { const t = a / 90 * Math.PI * 2; for (const q of [0, 1]) g.set(Math.round(Math.sin(t) * (r - q)), y - 20, Math.round(Math.cos(t) * (r - q)), H(a, y, 1) < 0.2 ? 0x3e5a4a : y === 3 || y === 12 ? 0x8a7440 : 0x5a4c30); } } g.ell(0, -2, 0, 4, 1.6, 4, 0x5a4c30).box(-1, -1, -1, 1, 2, 1, IRON); g.line(0, -4, 0, 0, -20, 0, IRON, 0.6); g.ell(0, -21, 0, 2.2, 2.2, 2.2, IRON); }],
  belfry: [1 / 8, (g) => { for (const [x, z] of [[-14, -11], [14, -11], [-14, 11], [14, 11]]) { g.box(x - 2, 0, z - 2, x + 2, 62, z + 2, (a, b, c) => (H(a, b >> 2, c) < 0.3 ? 0x2a1e1c : 0x3a2a26)); g.line(x, 2, z, x * 1.5, 0, z * 1.5, 0x3a2a26, 1.5); } for (const z of [-11, 11]) g.line(-14, 6, z, 14, 34, z, 0x33251f, 1).line(14, 6, z, -14, 34, z, 0x33251f, 1); g.box(-17, 58, -2, 17, 62, 2, 0x33251f); g.box(-17, 60, -14, 17, 62, 14, 0x2c201c); for (let k = 0; k < 16; k++) g.box(-19 + k, 63 + k, -15, 19 - k, 63 + k, 15, (a, b, c) => (H(a, b, c) < 0.06 ? -1 : H(a, b, c >> 1) < 0.35 ? 0x231a1c : 0x302428)); }],
  cathedral: [0.46, (g) => {
    const wall = (x, y, z) => { const h = H(x, y, z); return y % 7 === 0 ? 0x2c262a : h < 0.14 ? 0x2a2428 : h > 0.86 ? 0x5a5054 : 0x40383c; }, lit = (x, y) => (H(x >> 1, y >> 1, 3) < 0.2 ? HOT : H(x, y, 4) < 0.75 ? EMBER : glow(0xc02a14));
    const lancet = (x, y, w, h) => { for (let j = 0; j < h; j++) { const k = j > h - w * 1.6 ? Math.sqrt(Math.max(0, (h - j) / (w * 1.6))) : 1; for (let i = -w; i <= w; i++) if (Math.abs(i) <= w * k) for (let z = 6; z <= 12; z++) if (g.has(x + i, y + j, z)) g.set(x + i, y + j, z, i === 0 || j % 7 === 6 ? 0x1a1416 : lit(x + i, y + j)); } };
    // the body between its towers, a gable over it, and what stands of the nave behind
    g.box(-18, 0, 0, 18, 54, 6, (x, y, z) => (z > 0 && z < 6 && y < 54 && Math.abs(x) < 18 ? -1 : wall(x, y, z)));
    for (let k = 0; k <= 18; k++) if (k < 13 || H(k, 1, 1) < 0.5) g.box(-18 + k, 55 + k, 2, 18 - k, 55 + k, 6, wall);
    for (let i = 0; i < 6; i++) { const z = -8 - i * 9, h = 40 - i * 5 - H(i, 2, 2) * 12; for (const s of [-1, 1]) { g.box(s * 18 - 2, 0, z - 2, s * 18 + 2, h, z + 1, wall); if (i < 4) for (let a = 0; a < 26; a++) { const t = a / 26 * Math.PI * 0.5; if (i > 1 && a > 14) break; g.box(s * (18 - Math.sin(t) * 18) - 1, h + (1 - Math.cos(t)) * 1 + Math.sin(t) * 16, z - 1, s * (18 - Math.sin(t) * 18) + 1, h + Math.sin(t) * 16 + 2, z, wall); } } }
    // the towers: one with its spire, one that something has bitten
    for (const s of [-1, 1]) {
      const top = s < 0 ? 78 : 60, x0 = s * 26;
      g.box(x0 - 8, 0, -8, x0 + 8, top, 9, (x, y, z) => { if (Math.abs(x - x0) < 7 && z > -7 && z < 8) return -1; if (s > 0 && y > 44 + Math.sin(x * 0.9) * 5 + H(x, 0, z >> 1) * 9) return -1; return wall(x, y, z); });
      for (const dx of [-8, 8]) for (let y = 0; y < top - 14; y++) g.box(x0 + dx - 1, y, 10, x0 + dx + 1, y, 10 + Math.max(0, 5 - Math.floor(y / 14)), wall);
      lancet(x0, 14, 3, 18); if (s < 0) { lancet(x0, 40, 3, 16); for (let k = 0; k < 34; k++) { const r = 8 * (1 - k / 34); for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; g.set(Math.round(x0 + Math.sin(t) * r), top + k, Math.round(Math.cos(t) * r), wall(a, k, 2)); } } g.box(x0, top + 33, 0, x0, top + 44, 0, IRON).box(x0 - 3, top + 40, 0, x0 + 3, top + 40, 0, IRON); for (const [x, z] of [[-8, 9], [8, 9]]) for (let k = 0; k < 10; k++) g.box(x0 + x - (k < 6 ? 1 : 0), top + k, z - 1, x0 + x + (k < 6 ? 1 : 0), top + k, z, wall); }
    }
    // the rose window, with every light behind it, and the three doors
    for (let x = -11; x <= 11; x++) for (let y = -11; y <= 11; y++) { const d = Math.hypot(x, y); if (d > 11) continue; const a = Math.atan2(y, x), bar = d > 9.8 || Math.abs(d - 4) < 0.6 || (d > 4 && Math.abs(Math.sin(a * 6)) < 1.1 / d) || d < 1.2; for (let z = 6; z <= 7; z++) g.set(x, y + 41, z, bar ? 0x1a1416 : lit(x, y + 40)); }
    for (const [x, w, h] of [[-12, 3, 14], [0, 5, 22], [12, 3, 14]]) { for (let r = 2; r >= 0; r--) for (let j = 0; j < h + r; j++) { const k = j > h - w * 1.5 ? Math.sqrt(Math.max(0, (h + r - j) / (w * 1.5 + r))) : 1; for (let i = -w - r; i <= w + r; i++) if (Math.abs(i) <= (w + r) * k) g.box(x + i, j, 6, x + i, j, 6 + r, r ? wall : w === 5 ? (i === 0 ? 0x1a1416 : lit(x + i, j)) : 0x120c0e); } }
    g.box(-34, -2, -10, 34, 0, 16, wall).box(-9, 0, 9, 9, 1, 14, wall);
  }],
};
export const kit = () => (KIT ||= Object.fromEntries(Object.entries(PIECES).map(([k, [s, make]]) => [k, grid(s, make)])));

// the moon there, and what is in front of it
function moonTexture() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), im = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, d = Math.hypot(u, v), e = Math.hypot(u - 0.16, v + 0.1), o = (j * N + i) * 4;
    if (d > 0.72) { const g = Math.max(0, 1 - (d - 0.72) / 0.28); im.data.set([150, 26, 14, g * g * 110], o); continue; }
    const n = H(i >> 3, j >> 3, 1) * 0.16 + H(i >> 1, j >> 1, 2) * 0.1, k = e < 0.6 ? 0.08 : 0.8 + n;
    im.data.set([Math.min(255, 235 * k + 12), 62 * k + 4, 34 * k + 6, 255], o);
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// the light there, over whatever hour it is in the world (renderer.js updateEnv calls it last)
const TOP = new THREE.Color(0.035, 0.012, 0.022), HOR = new THREE.Color(0.42, 0.095, 0.06), FOG = new THREE.Color(0.2, 0.062, 0.055);
const SUN = new THREE.Color(1.0, 0.66, 0.54), AMB = new THREE.Color(0.56, 0.42, 0.45), DIR = new THREE.Vector3(-0.42, 0.7, 0.58).normalize();
function redMoon(r) {
  r.U.uSunDir.value.copy(DIR); r.U.uSunCol.value.copy(SUN); r.U.uAmb.value.copy(AMB); r.U.uFogCol.value.copy(FOG); r.U.uHaze.value.copy(FOG);
  r.skyU.uTop.value.copy(TOP); r.skyU.uHor.value.copy(HOR); r.skyU.uSunCol.value.setRGB(0, 0, 0); r.skyU.uNight.value = 0; r.skyU.uMist.value = 0;
  r.scene.fog.color.copy(FOG); r.scene.fog.near = 34; r.scene.fog.far = 190;
  r.sun.position.copy(DIR).multiplyScalar(60); r.sun.color.copy(SUN);
  r.hemi.color.copy(AMB).multiplyScalar(1.4); r.hemi.groundColor.setRGB(0.5, 0.2, 0.12);
  r.clouds.visible = false; r.rain.visible = false;
}
// what stands in a blocked cell
export const graveAt = (x, z) => { const r = H(x, z, 77); return r < 0.34 ? 'tomb' : r < 0.52 ? 'cross' : r < 0.72 ? 'fence' : r < 0.84 ? 'candles' : 'crypt'; };

export class PurgatoryDomain extends WonderDomain {
  // (the pieces, and the ground for a field this size, made ahead while the fight goes on, so nothing stalls when it opens)
  preload(b) { if (this.full() && b.units.some((u) => u.abilities?.includes('purgatory'))) setTimeout(() => { try { kit(); } catch { /* (drawn plainly instead) */ } if (b.grid && this.v.b === b) bakeCrust(b.grid, this.fast()); }, 400); }
  fast() { return graphicsOf(this.v.g.settings) === 'fast'; }
  // The middle of the fight, on the ground: what the portal opens behind and everything is drawn toward.
  middle() {
    const v = this.v, on = v.b.units.filter((u) => u.alive !== false && v.models.has(u.uid));
    if (!on.length) return v.center.clone();
    const mid = (k) => (Math.min(...on.map((u) => u[k])) + Math.max(...on.map((u) => u[k]))) / 2, x = mid('x'), z = mid('z');
    const near = on.reduce((a, u) => (Math.hypot(u.x - x, u.z - z) < Math.hypot(a.x - x, a.z - z) ? u : a));
    return v.wpos(x, z).setY(v.wpos(near.x, near.z).y);
  }
  // Those looking on: the world's own figures near enough to be seen (the stands of an arena, a street), nearest first.
  lookers(mid) {
    const v = this.v, fight = new Set(v.models.values()), far = (e) => Math.hypot(e.body.pos.x - mid.x, e.body.pos.z - mid.z);
    return (v.g.entities?.list || []).filter((e) => e.model?.visible && !fight.has(e.model) && !e.battleHidden && !e.sceneHidden && !e.unseen && far(e) < 28 && Math.abs(e.body.pos.y - mid.y) < 14).sort((a, b) => far(a) - far(b)).map((e) => e.model);
  }
  stands() { const st = this.v.g.stands?.root; return st?.visible ? st.children.filter((m) => m.isInstancedMesh && m.visible && m.count) : []; }
  // The field is taken apart a few milliseconds a frame while he casts; what is left of it is done when the portal opens.
  async tear() {
    const v = this.v, b = v.b, job = { rows: tearField(v.r, this.middle(), { big: this.fast() }), field: null };
    this.torn = job;
    while (!job.field && this.torn === job && v.b === b && !v.skip) {
      const until = performance.now() + 5;
      try { while (!job.field && performance.now() < until) { const s = job.rows.next(); if (s.done) job.field = s.value; } }
      catch (e) { console.warn('Purgatory: the field could not be taken apart.', e); if (this.torn === job) this.torn = null; return; }
      if (!job.field) await new Promise((r) => setTimeout(r, 12));
    }
  }
  load() { return Promise.resolve(this.place = kit()); }

  // Capture before shifting the party. The destination renders behind the
  // old field throughout the tear, including the cathedral camera move.
  // (With battle cinematics off, the way in is the short tear, as the way out is.)
  async crossOver(change, seconds, ingress = false) {
    const v = this.v, battle = v.b;
    if (v.skip || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      change();
      return;
    }
    let pull = null;
    if (ingress && v.cine.on()) {
      const job = this.torn; this.torn = null;
      try {
        while (job && !job.field) { const s = job.rows.next(); if (s.done) job.field = s.value; }
        const mid = job?.field?.center || this.middle();
        pull = createPull(v.r, v.models, mid, { fast: this.fast(), field: job?.field, others: this.lookers(mid), crowd: this.stands() });
      } catch (e) { console.warn('The way into Purgatory could not be drawn; it opens at once.', e); change(); return; }
    }
    if (pull) {
      v.r.purgatoryPull = pull;
      try {
        change();
        // its time is what has been seen of it: the first frames, which may take a while on a phone, count for nothing,
        // and a long one after them for a quarter of a second
        await new Promise(requestAnimationFrame);
        let last = await new Promise(requestAnimationFrame), beat = 0;
        while (v.r.purgatoryPull === pull && v.b === battle && !v.skip) {
          const now = await new Promise(requestAnimationFrame);
          pull.time += Math.min(250, now - last) / (seconds * 1000); last = now;
          for (; beat < PULL_SOUNDS.length && pull.time >= PULL_SOUNDS[beat][0]; beat++) v.sfx(PULL_SOUNDS[beat][1]);
          if (pull.time >= 1) break;
        }
      } finally {
        if (v.r.purgatoryPull === pull) delete v.r.purgatoryPull;
        pull.dispose();
      }
      return;
    }
    v.r.render();
    if (ingress) seconds = .85;
    const {canvas, paint} = portal(v.r.canvas, this.fast());
    canvas.className = 'bt-portal';
    canvas.setAttribute('aria-hidden', 'true');
    this.iris = canvas;
    v.root.appendChild(canvas);
    try {
      change();
      await new Promise(requestAnimationFrame);
      const start = performance.now();
      while (this.iris === canvas && v.b === battle && !v.skip) {
        const t = (performance.now() - start) / (seconds * 1000);
        if (t >= 1) break;
        paint(t);
        await new Promise(requestAnimationFrame);
      }
    } finally {
      canvas.remove();
      if (this.iris === canvas) this.iris = null;
    }
  }

  // ---------------------------------------------------------------- the way in
  async open(uid) {
    const v = this.v, b = v.b;
    if (!b || this.on || !this.full() || v.skip) return false;
    try { await this.load(); } catch (e) { console.warn('Purgatory could not be made; the fight stays where it is.', e); return false; }
    if (v.b !== b || v.skip) return false;
    const m = v.models.get(uid), cine = v.cine, show = cine.on(), sc = cine.sc(), F = v.spec?.F;
    // (won in a clash of domains, clashview.js: everybody has just seen it stand, so nobody is dragged down into it again)
    const seen = !!v.clashV?.el;
    if (show && !seen) this.tear();
    // the ground goes from under him, and he does not look down
    let lit = null;
    if (m) {
      const to = v.castAct(m, {}, 0.7 * sc, { self: true }); lit = v.spec?.kindle(m, { rank: 3, el: 'hellfire', seed: 13, circle: 'dark' }, EL.hellfire, 0.7 * sc, to); v.sfx('bell', {}, m);
      const t = openSide(v, m, 3.1, 0.2);
      if (show) cine.scene({ hard: false, dur: 1.4, fov: 42, eye: (k) => around(m, 3.1 - k * 0.8, t + 0.5 - k * 0.6, 0.5 + k * 0.5), look: () => v.chest(m) }, uid);
      await v.wait(0.7 * sc); // (what he holds takes it all in, and he fires it into the ground at his feet)
      if (v.b !== b || v.skip) return false;
      lit?.loose(null); if (isGun(m.userData.weapon)) v.sfx('gunshot', { pistol: m.userData.weapon === 'pistol', kind: m.userData.weapon }, m);
      const p = m.position.clone();
      F?.cracks(p, 3.4, EL.hellfire, 2); F?.scorch(p, 2.6, 2.2, 0x0a0406); v.shake(0.4);
      for (let i = 0; i < 70; i++) v.vfx.p({ x: p.x + (Math.random() - 0.5) * 5, y: p.y + 0.05, z: p.z + (Math.random() - 0.5) * 5, vx: 0, vy: 1.4 + Math.random() * 3.4, vz: 0, g: -0.6, life: 1.5 * sc, size: 0.09, size1: 0.02, col: i % 3 ? 0xff6a1c : 0xffc25a, glow: true });
    }
    await v.wait(0.35 * sc); v.sfx('smash', {}, m); v.shake(0.5);
    if (v.b !== b || v.skip) return false;
    let c;
    v.hush = show; // (nobody talks over it)
    try {
      await (seen ? (f) => f() : (f) => this.crossOver(f, 3.6 / sc, true))(() => {
        this.enter();
        // down from the moon, past the cathedral and the cages, onto the flags
        c = v.wpos(Math.floor(b.grid.w / 2), Math.floor(b.grid.h / 2));
        const R = this.R;
        if (show) {
          const e0 = new THREE.Vector3(c.x + 7, this.floor + 3.4, c.z + R + 3), e1 = new THREE.Vector3(c.x - 3, c.y + R * 0.8 + 3, c.z + R + 7);
          const l0 = new THREE.Vector3(c.x - 15, this.floor + 31, c.z - R - 60), l1 = c.clone();
          cine.scene({ hard: true, dur: 5.1, fov: 58, eye: (k) => e0.clone().lerp(e1, ease(k)), look: (k) => l0.clone().lerp(l1, ease(Math.max(0, (k - 0.65) / 0.35))) }, uid);
        }
      });
      if (v.b !== b) return true;
      v.banner('Purgatory', 'Not even Hell itself wants him', 'title'); v.sfx('bell', {}, c); this.toll = 1;
      await v.wait((show ? 1.5 : 0.3) * sc);
    } finally { v.hush = false; }
    if (v.b !== b) return true;
    if (show && m) {
      playAction(m, 'raise', 1);
      const t = openSide(v, m, 2.4, 0.35);
      cine.scene({ hard: true, dur: 1.1, fov: 36, eye: (k) => around(m, 2.4 - k * 0.35, t + 0.5 - k * 0.3, 1.0), look: () => v.chest(m).setY(m.position.y + (m.userData.height || 1.8) * 0.76) }, uid);
      await v.wait(1.1 * sc);
      cine.cut();
    }
    return true;
  }
  // ---------------------------------------------------------------- the way out
  async close() {
    const v = this.v, b = v.b;
    if (!this.on) return false;
    if (v.skip) { this.leave(); return true; }
    const c = v.wpos(Math.floor(b.grid.w / 2), Math.floor(b.grid.h / 2)), show = v.cine.on(), sc = v.cine.sc(), R = this.R;
    v.sfx('bell', {}, c); this.toll = 1;
    if (show) v.cine.scene({ hard: false, dur: 1.4, fov: 60, eye: (k) => new THREE.Vector3(c.x, c.y + R + 2 + k * 6, c.z + R + 3 + k * 5), look: () => c }, null);
    for (let i = 0; i < 110; i++) v.vfx.p({ x: c.x + (Math.random() - 0.5) * R * 2, y: c.y + Math.random() * 3, z: c.z + (Math.random() - 0.5) * R * 2, vy: 2.5 + Math.random() * 3.5, g: -1, life: 1.6 * sc, size: 0.1, size1: 0.02, col: i % 3 ? 0xff6a1c : 0x8a8288, glow: i % 3 > 0 });
    await v.wait(0.95 * sc);
    if (v.b !== b) return false;
    await this.crossOver(() => {
      this.leave();
      v.cine.cut(true);
    }, .85);
    return true;
  }

  // ---------------------------------------------------------------- there, at once
  enter() {
    const v = this.v, b = v.b;
    if (this.on || !b) return false;
    const G = b.grid, B = boardOf(G), scene = v.r.scene;
    this.on = true; this.B = B; this.floor = B.low - 0.55 + LIFT; this.place ||= kit();
    this.R = Math.hypot(G.w, G.h) / 2; this.t = 0; this.toll = 0; this.own = [];
    this.root = new THREE.Group(); this.root.name = 'purgatory'; this.root.position.set(G.ox + G.w / 2, this.floor, G.oz + G.h / 2);
    this.crust = stoneField(G, this.own, this.fast());
    this.plain(this.root); scene.add(this.root);
    this.buildBoard(B, G);
    this.shift(LIFT);
    v.r.away = true; v.r.scenery = redMoon;
    return true;
  }
  // many of one piece, drawn at once
  many(group, id, list, put) {
    if (!list.length) return [];
    const Q = this.place[id], M = new THREE.Matrix4(), out = [];
    for (const [part, mat] of [['lit', VX.grainMat()], ['glow', VX.glowMat()]]) {
      if (!Q[part]) continue;
      const im = new THREE.InstancedMesh(Q[part], mat, list.length);
      list.forEach((c, i) => { put(c, M, i); im.setMatrixAt(i, M); });
      im.frustumCulled = false; group.add(im); out.push(im);
    }
    return out;
  }
  one(group, id) { const Q = this.place[id], g = new THREE.Group(); if (Q.lit) g.add(new THREE.Mesh(Q.lit, VX.grainMat())); if (Q.glow) g.add(new THREE.Mesh(Q.glow, VX.glowMat())); group.add(g); return g; }
  plain(root) {
    const thin = graphicsOf(this.v.g.settings) === 'fast'; // (a phone is given fewer of each)
    const R = this.R, own = this.own, q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3();
    const river = (x) => -(R + 17) + Math.sin(x * 0.055) * 6 + Math.sin(x * 0.021 + 2) * 5;
    const lie = (x, z) => { // how high the ash lies
      const d = Math.max(0, Math.hypot(x, z) - R - 2), k = Math.min(1, d / 16), w = Math.abs(z - river(x));
      return -0.12 + k * Math.min(1, w / 11) * (Math.sin(x * 0.13 + z * 0.07) * 0.9 + Math.sin(z * 0.19 - x * 0.05) * 0.6 + 0.4) + Math.max(0, d - 40) * 0.05 * Math.min(1, w / 11) - Math.max(0, 1 - Math.max(0, w - 2) / 4) * 1.3;
    };
    this.lie = lie;
    // the plain
    const geo = new THREE.PlaneGeometry(260, 260, 88, 88); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), w = Math.abs(z - river(x)); pos.setY(i, lie(x, z)); c.setHex(w < 7 ? 0x3a201a : H(i, 1, 1) < 0.3 ? 0x4c4446 : 0x3e383b).multiplyScalar(0.85 + H(i, 2, 2) * 0.3); col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    own.push(geo); root.add(new THREE.Mesh(geo, this.crust.stone));
    // the river
    const rg = new THREE.PlaneGeometry(260, 7, 130, 1); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < rg.attributes.position.count; i++) rg.attributes.position.setZ(i, rg.attributes.position.getZ(i) + river(rg.attributes.position.getX(i)));
    const rc = document.createElement('canvas'); rc.width = 128; rc.height = 16; const rx = rc.getContext('2d');
    for (let i = 0; i < 128; i++) for (let j = 0; j < 16; j++) { const n = Math.sin(i * 0.2 + Math.sin(j * 0.9) * 2) + Math.sin(i * 0.098 + j) + H(i, j, 8) * 0.8; rx.fillStyle = n > 1.5 ? '#ffd070' : n > 0.6 ? '#ff7a20' : n > -0.5 ? '#c83a10' : '#5a1a10'; rx.fillRect(i, j, 1, 1); }
    const rt = this.flow = new THREE.CanvasTexture(rc); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(12, 1); rt.magFilter = THREE.NearestFilter; rt.colorSpace = THREE.SRGBColorSpace;
    const rm = new THREE.MeshBasicMaterial({ map: rt }); own.push(rg, rt, rm); const fire = new THREE.Mesh(rg, rm); fire.position.y = -0.62; root.add(fire);
    // the moon
    const mt = moonTexture(), mm = new THREE.MeshBasicMaterial({ map: mt, transparent: true, fog: false, depthWrite: false }), mg = new THREE.PlaneGeometry(74, 74); own.push(mt, mm, mg);
    const moon = new THREE.Mesh(mg, mm); moon.position.set(-34, 62, -150); moon.lookAt(root.position.clone().add(new THREE.Vector3(0, 10, 0))); moon.lookAt(new THREE.Vector3(0, 10, 0)); moon.renderOrder = -1; root.add(moon); this.moon = moon;
    // the cathedral, over the river, and the belfry on this side
    const cat = this.one(root, 'cathedral'); cat.position.set(6, lie(6, -(R + 52)) - 0.6, -(R + 46)); cat.rotation.y = -0.1;
    const bx = -(R + 9), bz = -(R * 0.7 + 6), bf = this.one(root, 'belfry'); bf.position.set(bx, lie(bx, bz) - 0.2, bz); bf.rotation.set(0.03, 0.55, -0.05);
    this.bell = this.one(bf, 'bell'); this.bell.position.set(0, 7.2, 0);
    // graves, and trees that have given up
    const near = [], trees = [];
    for (let i = 0; i < (thin ? 48 : 120); i++) { const a = H(i, 1, 9) * 6.283, d = R + 2.2 + Math.pow(H(i, 2, 9), 1.5) * 34, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(z - river(x)) < 5 || Math.hypot(x - bx, z - bz) < 4) continue; near.push({ x, z, k: H(i, 3, 9), r: H(i, 4, 9), s: 0.9 + H(i, 5, 9) * 0.5 }); }
    for (let i = 0; i < (thin ? 6 : 14); i++) { const a = H(i, 6, 9) * 6.283, d = R + 13 + H(i, 7, 9) * 26, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(z - river(x)) > 6) trees.push({ x, z, r: H(i, 8, 9), s: 1 + H(i, 9, 9) * 0.9 }); }
    const put = (lean) => (o, M) => { e.set((o.r - 0.5) * lean, o.r * 40 % 6.283, (H(Math.round(o.x * 10), Math.round(o.z * 10), 2) - 0.5) * lean); M.compose(P.set(o.x, lie(o.x, o.z) - 0.08, o.z), q.setFromEuler(e), K.setScalar(o.s)); };
    this.many(root, 'tomb', near.filter((o) => o.k < 0.55), put(0.42)); this.many(root, 'cross', near.filter((o) => o.k >= 0.55 && o.k < 0.88), put(0.5)); this.many(root, 'candles', near.filter((o) => o.k >= 0.88), put(0));
    this.many(root, 'tree', trees, put(0.2));
    // chains out of the sky, and what hangs on them
    this.hung = [];
    const chains = thin ? 5 : 9;
    for (let i = 0; i < chains; i++) {
      const a = (i + 0.5) / chains * 6.283 + H(i, 1, 4) * 0.4, d = R + 9 + H(i, 2, 4) * 14, low = 5.5 + H(i, 3, 4) * 7, n = Math.ceil((60 - low) / 1.52), g = new THREE.Group(), k = 2;
      g.position.set(Math.sin(a) * d, 60, Math.cos(a) * d); root.add(g);
      this.many(g, 'link', Array.from({ length: n }, (_, j) => j), (j, M) => { M.compose(P.set(0, -(j + 1) * 0.76 * k, 0), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), j % 2 ? Math.PI / 2 : 0), K.setScalar(k)); });
      if (i % 3 !== 2) { const c2 = this.one(g, 'gibbet'); c2.position.y = -n * 1.52; c2.rotation.y = i; }
      this.hung.push({ g, p: H(i, 4, 4) * 6.28, f: 0.35 + H(i, 5, 4) * 0.2 });
    }
    // those who wait, on the far bank, one behind another as far as can be seen
    const N = thin ? 24 : 44; this.queue = this.many(root, 'soul', Array.from({ length: N }, (_, i) => i), (i, M) => M.identity());
    this.walk = (t) => { const M = this.M ||= new THREE.Matrix4(); for (let i = 0; i < N; i++) { const x = ((i * 2.3 + t * 0.22) % (N * 2.3)) - N * 1.15 + 4, z = river(x) - 7 - Math.sin(i * 1.7) * 0.5; e.set(0, Math.PI / 2, 0); M.compose(P.set(x, lie(x, z) + Math.abs(Math.sin(t * 1.5 + i)) * 0.04, z), q.setFromEuler(e), K.setScalar(1.25)); for (const im of this.queue) im.setMatrixAt(i, M); } for (const im of this.queue) im.instanceMatrix.needsUpdate = true; };
    this.walk(0);
  }
  buildBoard(B, G) {
    const g = this.board = new THREE.Group(); g.name = 'purgatory board';
    const lit = (o) => new THREE.MeshLambertMaterial(o), M = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    const base = this.floor - 0.2, X = (c) => G.ox + c.x + 0.5, Z = (c) => G.oz + c.z + 0.5, Y = (c) => c.y + LIFT;
    const inst = (geo, mat, list, put, colour) => {
      this.own.push(geo); if (mat !== this.crust.stone) this.own.push(mat); if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((c, i) => { put(c, i); im.setMatrixAt(i, M); if (colour) im.setColorAt(i, col.setHex(colour(c))); });
      im.frustumCulled = false; g.add(im);
    };
    const all = [...B.cells, ...B.hedges];
    const {stone, time, vents} = this.crust;
    inst(new THREE.BoxGeometry(1, 1, 1), stone, all, c => {
      const h = Y(c) - base;
      M.makeScale(1, h, 1); M.setPosition(X(c), base + h / 2, Z(c));
    });
    const heights = new Map(all.map(c => [c.z * G.w + c.x, Y(c)]));
    const outside = (x,z) => Math.abs(x) >= G.w/2 || Math.abs(z) >= G.h/2;
    const fires = vents.filter(([x,z]) => Math.abs(x)<G.w/2+6 && Math.abs(z)<G.h/2+6);
    inst(new THREE.PlaneGeometry(), flames(time), fires.flatMap(v => [v,v]), ([x,z,k], i) => {
      // (a cell shut in on every side has no column: the plain shows there)
      const y = (outside(x,z) ? null : heights.get(Math.floor(z+G.h/2)*G.w + Math.floor(x+G.w/2))) ?? this.floor + this.lie(x,z);
      const h = (.18 + .42*k)*(outside(x,z) ? 2 : 1);
      M.makeRotationY(i*Math.PI/2 + k).scale(new THREE.Vector3(h*.8,h,1));
      M.setPosition(this.root.position.x+x,y+h*.47,this.root.position.z+z);
    });
    // Broken basalt spires along the lip, clear of the playable cells.
    const shards = [];
    for (let i=0;i<2*(G.w+G.h);i++) {
      const x = (H(i,4,1)-.5)*G.w, z = (H(i,4,2)-.5)*G.h;
      const sign = i%4<2 ? 1 : -1, d = .55+H(i,4,3)*3;
      shards.push(i%2 ? [x,sign*(G.h/2+d)] : [sign*(G.w/2+d),z]);
    }
    inst(new THREE.DodecahedronGeometry(1), lit({flatShading:true}), shards, ([x,z],i) => {
      const h = .2 + H(i,3,5)**3 * (z>0 ? .8 : 1.8);
      M.makeRotationZ(H(i,3,6)-.5).scale(new THREE.Vector3(.25+h*.35,h,.25+h*.33));
      M.setPosition(this.root.position.x+x,this.floor+this.lie(x,z),this.root.position.z+z);
    }, () => 0x211c21);
    const by = {}; for (const c of B.hedges) (by[graveAt(c.x, c.z)] ||= []).push(c);
    // (a stone faces the open ground beside it)
    const face = (c) => { for (const [dx, dz, a] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]]) { const x = c.x + dx, z = c.z + dz; if (x >= 0 && z >= 0 && x < G.w && z < G.h && !G.blocked[z * G.w + x]) return a; } return 0; };
    for (const [id, list] of Object.entries(by)) this.many(g, id, list, (c, M2) => M2.compose(new THREE.Vector3(X(c), Y(c) - 0.03, Z(c)), q.setFromAxisAngle(up, face(c)), new THREE.Vector3(1, 1, 1)));
    this.v.r.scene.add(g);
  }
  step(dt, force) {
    if (!this.on || !this.root) return;
    const v = this.v; this.t += dt; this.crust.time.value = this.t;
    for (const h of this.hung) { h.g.rotation.x = Math.sin(this.t * h.f + h.p) * 0.02; h.g.rotation.z = Math.cos(this.t * h.f * 0.8 + h.p) * 0.02; }
    this.flow.offset.x = this.t * -0.02;
    if (this.toll > 0) this.toll = Math.max(0, this.toll - dt * 0.16);
    this.bell.rotation.x = Math.sin(this.t * 2.6) * 0.5 * this.toll;
    this.walk(this.t);
    if (force || !v.vfx || v.skip) return;
    const G = v.b.grid, c = v.center, n = Math.hypot(G.w, G.h);
    // ash coming down, and sparks going up
    if (Math.random() < dt * 18) v.vfx.p({ x: c.x + (Math.random() - 0.5) * n * 1.5, y: c.y + 4 + Math.random() * 2, z: c.z + (Math.random() - 0.5) * n * 1.5, vx: 0.3, vy: -0.5 - Math.random() * 0.4, vz: (Math.random() - 0.5) * 0.4, g: 0, drag: 0.1, life: 6, size: 0.06, size1: 0.05, col: Math.random() < 0.5 ? 0x9a9094 : 0x6a6266, glow: false });
    if (Math.random() < dt * 12) v.vfx.p({ x: c.x + (Math.random() - 0.5) * n * 1.3, y: c.y + 0.05, z: c.z + (Math.random() - 0.5) * n * 1.3, vx: (Math.random() - 0.5) * 0.4, vy: 0.8 + Math.random(), vz: (Math.random() - 0.5) * 0.4, g: -0.2, drag: 0.1, life: 2.6, size: 0.05, size1: 0.01, col: Math.random() < 0.7 ? 0xff6a1c : 0xffc25a, glow: true });
  }
  dispose() {
    const r = this.v.r;
    r.away = false; r.scenery = null; this.v.lift = 0;
    for (const g of [this.root, this.board]) if (g) { r.scene.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
    for (const o of this.own || []) o.dispose?.(); // (the pieces themselves are kept for the next time)
    this.crust = this.root = this.board = this.own = null; this.hung = []; this.queue = [];
  }
}
