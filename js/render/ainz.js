// Ainz Ooal Gown, built over the people.js body (folk.js calls this after the skull):
// - a black hood edged in gold with a gold crest over the brow; the skull inside it cracked around angry sockets
//   with points of red light;
// - a tall gold gorget of engraved panels around the neck;
// - the black robe open from the gorget to the waist on the ribcage, the breastbone pointing down at the red orb;
// - violet stoles hanging from the hood to the floor; a violet inner robe edged in gold down the front;
// - white shoulder armour, each with a glossy red sphere and a segmented horn curving out and down;
// - wide black sleeves lined in gold; long bone fingers with a ring on each (or iron gauntlets when masked);
// - a floor-length cloak bordered in gold.
// guildStaff() is the Staff of Ainz Ooal Gown: twisting gold bands, a hooked foot, and a basket of serpent heads,
// each holding a gem.
import { VX } from './vox.js';

const H = VX.hash3, glow = VX.glow, TAU = Math.PI * 2;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };

const GOLD = 0xd6b040, GOLD_L = 0xf4d874, GOLD_D = 0x9a7420;
const VIO = 0x7a4aa8, VIO_L = 0x9c6cc8, VIO_D = 0x55307a;
const BONE = 0xe8e4da, BONE_D = 0xb8b2a6, VOID = 0x0c0a10;
const ARMOR = 0xe6e4e2, ARMOR_D = 0xa8a6aa, RED = 0xc01828, RED_D = 0x7a0a14, RED_L = 0xff6070;
const RINGS = [0x3a7aff, 0xff3a3a, 0x40e0d0, 0x9a5aff, 0xffd040];

const carve = (g, test) => { const gone = []; g.each((x, y, z, v) => { if (test(x, y, z, v)) gone.push([x, y, z]); }); for (const q of gone) g.del(...q); };
const frontZ = (g, x, y) => { for (let z = 30; z >= -30; z--) if (g.has(x, y, z)) return z; return null; };
const backZ = (g, x, y) => { for (let z = -30; z <= 30; z++) if (g.has(x, y, z)) return z; return null; };
const fold = (c, x, y, z, k = 0.1) => { const h = H(x, y, z); return h < k ? shade(c, 0.82) : h > 1 - k * 0.6 ? tint(c, 0.08) : c; };

export function ainzRegalia(M, r, robe, masked) {
  const P = M.parts, hd = P.head.grid, tor = P.torso.grid, { B, W, Z0, FZ, HR } = r;
  const top = r.topRow, Wt = r.Wt;

  // ------------------------------------------------------------------ the skull: an angry slant, cracks, red light
  if (!masked) {
    for (const s of [1, -1]) {
      // the inner brow comes down, the outer corner opens up: a glare
      hd.set(s * 2, B + 9, FZ, BONE); hd.set(s * 2, B + 9, FZ - 1, BONE);
      hd.cut(s * 4, B + 10, FZ - 1, s * 4, B + 10, FZ); hd.set(s * 4, B + 10, FZ - 2, VOID);
      hd.set(s * 3, B + 8, FZ - 2, glow(0xff2a1a)); hd.set(s * 2, B + 8, FZ - 2, glow(0xa01010));
      // cracks: up from the sockets onto the brow, down from them over the cheekbones
      for (const [x, y] of [[2, B + 10], [2, B + 11], [3, B + 12], [5, B + 9], [5, B + 6], [5, B + 5], [4, B + 4]]) { const z = frontZ(hd, s * x, y); if (z != null) hd.set(s * x, y, z, 0x3a3434); }
      // hollow cheeks under the cheekbones
      const z = frontZ(hd, s * 4, B + 3); if (z != null) hd.set(s * 4, B + 3, z, BONE_D);
    }
    hd.paint((x, y, z, v) => v === 0xf6f2e6, (x) => (x & 1 ? 0xfaf8f0 : 0xeae6dc)); // the grin's teeth catch the light
  }

  // ------------------------------------------------------------------ the hood, its gold rim and crest
  const hood = 0x1c1a2a, hoodIn = 0x08070c;
  const cy = B + HR * 0.55, rx = W + 2.6, ry = HR * 0.62 + 2.2, rz = (FZ - Z0) / 2 + 2.4, cz = r.hcz - 0.4;
  const opTop = (x) => B + HR - 1.5 - Math.max(0, 2.5 - Math.abs(x)) * 0.9;
  const inOpening = (x, y, z) => z > FZ - 2.5 && Math.abs(x) <= W - 0.4 && y >= B - 3 && y <= opTop(x);
  for (let x = -Math.ceil(rx) - 1; x <= Math.ceil(rx) + 1; x++) for (let y = B - 3; y <= B + HR + 5; y++) for (let z = Z0 - 5; z <= FZ + 4; z++) {
    const d = (x / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2, din = (x / (rx - 1.4)) ** 2 + ((y - cy) / (ry - 1.4)) ** 2 + ((z - cz) / (rz - 1.4)) ** 2;
    if (d > 1 || din < 1 || inOpening(x, y, z)) continue;
    // the rim around the opening is gold; the lining just inside is in deep shadow
    const rim = inOpening(x + 1, y, z) || inOpening(x - 1, y, z) || inOpening(x, y - 1, z) || inOpening(x, y, z - 1) || inOpening(x, y + 1, z);
    const c = rim && z >= FZ - 1 ? ((x + y) & 1 ? GOLD : GOLD_L) : rim ? hoodIn : fold(hood, x, y, z, 0.12);
    hd.set(x, y, z, c);
  }
  // the hood rises to a soft peak above the brow
  for (let k = 0; k < 3; k++) for (let x = -2 + k; x <= 2 - k; x++) hd.set(x, Math.round(cy + ry) + k, Math.round(cz + 2), hood);
  // the crest: a gold spike down onto the brow, two horns up and out from it
  const cz0 = FZ + 1, cTop = Math.round(opTop(0));
  // the crest: a trident of gold rising from the point of the hood's rim
  for (let y = masked ? B + HR - 2 : cTop - 1; y <= cTop + 5; y++) hd.set(0, y, cz0, y === cTop + 5 ? GOLD_L : GOLD);
  for (const s of [1, -1]) for (const [x, y] of [[1, cTop], [2, cTop + 1], [3, cTop + 2], [3, cTop + 3], [3, cTop + 4]]) hd.set(s * x, y, cz0 - (x > 2 ? 1 : 0), y === cTop + 4 ? GOLD_L : GOLD);

  // ------------------------------------------------------------------ the gorget
  for (let y = top - 1; y <= top + 6; y++) {
    for (let a = 0; a < 72; a++) {
      const th = (a / 72) * TAU, sx = Math.sin(th), cz2 = Math.cos(th);
      const hgt = top + (cz2 > 0.3 ? 3 : 6);
      if (y > hgt) continue;
      const x = Math.round(sx * 5.4), z = Math.round(cz2 * 4.6 + 0.4);
      const panel = a % 6 === 0, rimRow = y === top - 1 || y === hgt;
      tor.set(x, y, z, rimRow ? GOLD_L : panel ? GOLD_D : (y === top + 1 && cz2 > 0.3 ? GOLD_D : GOLD));
    }
  }

  // ------------------------------------------------------------------ the open robe: ribs, breastbone, the orb
  const lo = Wt + 1, hi = top - 1, ribLow = Wt + 8;
  const hw = (y) => (y >= ribLow ? 3.6 + Math.sin(((y - ribLow) / (hi - ribLow)) * Math.PI) * 0.8 : 2.2 + ((y - lo) / (ribLow - lo)) * 1.4);
  const zOrb = frontZ(tor, 0, Wt + 4) ?? 3;
  for (let y = lo; y <= hi; y++) {
    const w = Math.round(hw(y));
    for (let x = -w - 1; x <= w + 1; x++) {
      const z = frontZ(tor, x, y); if (z == null) continue;
      if (Math.abs(x) > w) { tor.set(x, y, z, (y & 1) ? GOLD : GOLD_L); continue; }
      tor.del(x, y, z);
      let c = VOID;
      if (y >= ribLow) {
        // ribs curve down toward the sides, a dark gap between each
        const rib = ((hi - y + Math.floor(Math.abs(x) * 0.6)) % 2) === 0;
        c = x === 0 ? (y === hi ? BONE : tint(BONE, 0.05)) : rib ? (Math.abs(x) === w ? BONE_D : BONE) : VOID;
      } else if (x === 0 && y >= Wt + 6) c = BONE; // the breastbone's point
      tor.set(x, y, z - 1, c);
    }
  }
  tor.ell(0, Wt + 3.6, zOrb - 1.6, 2.2, 2.3, 1.2, (x, y) => (y > Wt + 4.5 ? glow(0xff5050) : glow(0xe01c1c)));
  tor.set(0, Wt + 5, zOrb - 0.6, glow(0xffc0b0));
  tor.set(0, Wt + 6, zOrb - 1, BONE);

  // ------------------------------------------------------------------ the stoles, over the shoulders and down the front
  const stole = (g, x, y, z, k) => g.set(x, y, z, k === 0 ? VIO_D : k === 2 ? VIO_D : (H(x, y, z) < 0.1 ? VIO_L : VIO));
  for (const s of [1, -1]) {
    for (let y = Wt; y <= top + 2; y++) {
      const xc = s * (5.6 - (top - y) * 0.03);
      for (let k = 0; k < 4; k++) { const x = Math.round(xc + s * (k - 1)), z = frontZ(tor, x, y); if (z != null) stole(tor, x, y, z + (y > top ? 0 : 1), k === 3 ? 2 : k); }
    }
  }
  const sk = P.skirt?.grid;
  if (sk) {
    let hem = 99; sk.each((x, y) => { if (y < hem) hem = y; });
    for (let y = hem; y <= Wt - 1; y++) {
      // the violet inner robe down the middle, edged in gold
      for (let x = -3; x <= 3; x++) { const z = frontZ(sk, x, y); if (z == null) continue; sk.set(x, y, z, y <= hem + 1 ? GOLD : Math.abs(x) === 3 ? GOLD : Math.abs(x) <= 1 ? fold(VIO_D, x, y, z) : fold(VIO, x, y, z)); }
      // the stoles fall to the hem, swaying a little
      for (const s of [1, -1]) {
        const xc = s * (5.4 + (Wt - y) * 0.06) + Math.sin(y * 0.35 + s) * 0.6;
        for (let k = 0; k < 4; k++) { const x = Math.round(xc + s * (k - 1)), z = frontZ(sk, x, y); if (z != null) stole(sk, x, y, z + 1, k === 3 ? 2 : k); }
      }
    }
    // the hem bordered in gold
    sk.paint((x, y) => y <= hem + 1, (x, y, z, v) => (v === VIO || v === VIO_D || v === VIO_L ? v : y === hem ? GOLD_D : GOLD));
  }

  // ------------------------------------------------------------------ shoulder armour (on the torso, so it stays put)
  for (const s of [1, -1]) {
    const ax = s * r.armX, sh = r.Sh;
    tor.ell(ax + s * 0.8, sh + 0.6, 0, 3.8, 2.8, 4.4, (x, y, z) => (y < sh - 1.2 ? ARMOR_D : (z & 3) === 0 ? ARMOR_D : ARMOR));
    // the horn: out along the shoulder in white segments, then curving down to a point
    const pts = [[ax + s * 2, sh + 3.2, -0.5, 2.4], [ax + s * 5.5, sh + 3.7, -1, 2.2], [ax + s * 8.6, sh + 2.2, -1.5, 1.8], [ax + s * 10.4, sh - 1.6, -1.5, 1.3], [ax + s * 10.2, sh - 5.6, -0.5, 0.8], [ax + s * 9.2, sh - 8.2, 0.5, 0.2]];
    let seg = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0, z0, r0] = pts[i], [x1, y1, z1, r1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6);
      for (let j = 0; j <= n; j++) { const t = j / n, rr = r0 + (r1 - r0) * t; seg++; tor.ell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, rr, rr, rr, (xx, yy) => (seg % 8 === 0 && i < 2 ? ARMOR_D : yy > sh + 2 + (i > 2 ? -6 : 0) ? ARMOR : tint(ARMOR_D, 0.55))); }
    }
    // a smaller claw beneath it
    for (let t = 0; t <= 1; t += 0.08) { const rr = 1.3 - t; tor.ell(ax + s * (5 + t * 3.5), sh - 0.5 - t * 6, 0.5 + t, rr, rr, rr, ARMOR_D); }
    // the red sphere, glossy: lit from above and in front, a glint
    const sc = [ax - s * 0.2, sh + 4.6, 0.6], R = 3.3;
    tor.ell(sc[0], sc[1], sc[2], R, R, R, (x, y, z) => { const ny = (y - sc[1]) / R, nz = (z - sc[2]) / R; const l = ny * 0.6 + nz * 0.5; return l > 0.55 ? RED_L : l > -0.1 ? RED : RED_D; });
    tor.set(Math.round(sc[0] - s), Math.round(sc[1] + 2), Math.round(sc[2] + 2), 0xffe0e4);
  }

  // ------------------------------------------------------------------ sleeves and hands
  for (const n of ['L', 'R']) {
    const s = n === 'L' ? 1 : -1, ax = s * r.armX, ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, Wr = r.Wr, E = r.E;
    for (let y = E + 0.5; y <= r.Sh - 0.5; y++) ua.disc(ax, 0, 2.8, y, y, (x, yy, z) => fold(robe, x, yy, z, 0.14));
    // a bell sleeve: black outside, gold inside, the gold showing at the mouth
    for (let y = Math.round(Wr + 0.5); y <= Math.round(E - 0.5); y++) {
      const t = Math.max(0, (Wr + 8 - y) / 8), R = 2.6 + t * 3.4;
      for (let x = Math.floor(ax - R - 1); x <= Math.ceil(ax + R + 1); x++) for (let z = Math.floor(-R - 1); z <= Math.ceil(R + 1); z++) {
        const d = Math.hypot(x - ax, z);
        if (d > R + 0.4) continue;
        if (y < E - 3 && d < R - 1.6) continue;
        fa.set(x, y, z, d >= R - 0.6 ? (y <= Math.round(Wr + 1.5) ? GOLD : fold(robe, x, y, z, 0.14)) : GOLD_D);
      }
    }
    carve(fa, (x, y) => y < Wr);
    if (masked) {
      // iron gauntlets: a flared cuff, a plated back of the hand, fingers
      const iron = 0x4a4652, ironL = 0x7a7684;
      fa.disc(ax, 0, 2.2, Wr - 0.5, Wr - 0.5, ironL);
      fa.box(ax - 1, Wr - 3, -1, ax + 1, Wr - 1, 2, (x, y, z) => (x === ax + s ? ironL : iron));
      for (const z of [-1, 0, 1, 2]) fa.box(ax, Wr - 5, z, ax, Wr - 4, z, z & 1 ? iron : ironL);
      fa.box(ax - s, Wr - 3, 2, ax - s, Wr - 2, 3, iron);
    } else {
      // long bone fingers, knuckled, a ring on each
      fa.box(ax - 1, Wr - 2, -1, ax + 1, Wr - 1, 2, (x, y, z) => ((z + y) & 1 ? BONE : BONE_D));
      [-1, 0, 1, 2].forEach((z, i) => {
        const len = i === 0 || i === 3 ? 5 : 6;
        for (let k = 1; k <= len; k++) fa.set(ax, Wr - 2 - k, z, k === 2 || k === 4 ? BONE_D : BONE);
        const ry = Wr - 2 - (i === 1 ? 2 : 3);
        fa.set(ax - 1, ry, z, glow(RINGS[(i + (s > 0 ? 0 : 2)) % RINGS.length])); fa.set(ax + 1, ry, z, GOLD);
      });
      for (let k = 0; k <= 3; k++) fa.set(ax - s, Wr - 2 - k, 3, k & 1 ? BONE_D : BONE); // the thumb
    }
  }

  // ------------------------------------------------------------------ the cloak, to the floor, bordered in gold
  const zb0 = (r.backOf(tor, 0, top - 3) ?? -3) - 1;
  const cp = M.part('cape', 'torso', [0, top, zb0]), bot = 2;
  for (let y = bot; y <= top + 1; y++) {
    const t = (top + 1 - y) / (top + 1 - bot), w = r.chestX + 3.5 + t * 9;
    for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) {
      const e = Math.abs(x) / w, fz = Math.cos(x * 0.8 + t * 1.5);
      const z = Math.round(zb0 - 0.6 - t * 6.5 + e * e * (2 + t * 8) - fz * 0.5 * t);
      const edge = e > 0.9, hemRow = y <= bot + 1;
      cp.set(x, y, z, hemRow || edge ? (hemRow && !edge ? GOLD_D : GOLD) : fz < -0.5 ? shade(robe, 0.75) : fold(robe, x, y, z, 0.12));
      if (edge) cp.set(x + (x > 0 ? -1 : 1), y, z, GOLD_L); // the gold lining shows where it turns forward
    }
  }
}

// The Staff of Ainz Ooal Gown, upright in the fist: the grip at the origin, the shaft along y.
export function guildStaff() {
  const g = new VX.Grid(); g.jit = 0.02;
  g.box(0, -36, 0, 0, 38, 0, GOLD_D);
  // a gold band twists up the shaft (bare at the grip), catching the light on each turn
  for (let y = -35; y <= 37; y++) {
    if (y >= -3 && y <= 3) continue;
    const ph = (y / 14) * TAU;
    for (const off of [0, Math.PI]) g.set(Math.round(Math.sin(ph + off) * 1.6), y, Math.round(Math.cos(ph + off) * 1.6), Math.cos(ph + off) > 0.3 ? GOLD_L : GOLD);
  }
  g.box(-1, -4, -1, 1, -4, 1, GOLD_L); g.box(-1, 4, -1, 1, 4, 1, GOLD_L);
  // the foot curls into a hook
  for (let a = 0; a <= Math.PI * 1.3; a += 0.12) g.set(Math.round(2.6 - Math.cos(a) * 2.6), Math.round(-36 - Math.sin(a) * 2.6), 0, a > 3.6 ? GOLD_L : GOLD);
  // the head: a knop, then a basket of seven ribs flaring up to a rim of serpent heads, each with a gem in its jaws
  g.ell(0, 38.5, 0, 1.8, 1.4, 1.8, GOLD_L);
  const gems = [0xff2a2a, 0x2a7aff, 0xa050ff, 0xffd030, 0x30ff80, 0xf4f4ff, 0xff8a20];
  for (let i = 0; i < 7; i++) {
    const th = (i / 7) * TAU, sx = Math.sin(th), sz = Math.cos(th);
    for (let y = 39; y <= 46; y++) { const R = 1.4 + (y - 39) * 0.62; g.set(Math.round(sx * R), y, Math.round(sz * R), GOLD); }
    // the serpent's head on the rim, its jaws out, a gem between them
    g.ell(sx * 6.4, 47.2, sz * 6.4, 1.1, 1, 1.1, GOLD_L);
    g.set(Math.round(sx * 7.6), 46.6, Math.round(sz * 7.6), GOLD);
    g.ell(sx * 8.2, 47.6, sz * 8.2, 0.9, 0.9, 0.9, glow(gems[i]));
  }
  for (let a = 0; a < 64; a++) { const th = (a / 64) * TAU; g.set(Math.round(Math.sin(th) * 5.8), 46, Math.round(Math.cos(th) * 5.8), GOLD_L); g.set(Math.round(Math.sin(th) * 2.2), 40, Math.round(Math.cos(th) * 2.2), GOLD); }
  return g;
}
