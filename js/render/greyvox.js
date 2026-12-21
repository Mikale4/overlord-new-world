// Rudeus Greyrat and his Magic Armor, built over the people.js body like everyone else (the same 2.4 cm voxels, the
// same jointed frame, painted face and sculpted hair), to the designs, colours and sizes of his classic models
// (render/models.js greyModel, which is still what is drawn with Detailed models off).
//
// Rudeus: light-brown hair with one lock on the crown that will not lie down, green eyes, a brown glove on his left
// hand, dark cuffs. His four outfits:
//   - on the road (a boy): a beige travelling robe to mid-shin with a dark strip down the front, a silver band above
//     the waist, a short mantle open at the front, a hood folded behind the neck, a flap on the chest, a strap across
//     him and a satchel at his hip, brown boots;
//   - at the academy: a white coat to mid-thigh with a red stripe down the front and a red stand-up collar, a dark belt,
//     a badge on the left breast, dark trousers and brown boots; his hair tied back;
//   - grown (the default): the robe in grey, the strip edged in silver, a high dark collar with a silver clasp;
//   - the master: the robe in deep slate to the ankles and a long dark cape to the shins hemmed in gold; hair tied back.
// His staff, Aqua Heartia: a brown shaft shod in silver, a dark fork holding a large blue crystal with light inside it,
// a silver ring round the crystal, and a stepped dark cap above.
// The Magic Armor: plate in layered bands from a closed helm to armoured feet, a glowing visor, big layered pauldrons,
// banded arms and greaves with knee cops, a shield on the left arm and a four-barrelled gatling in the right fist.
//   - MK I: grey steel; a box helm, the top bar of its visor lit; a kite shield.
//   - MK II: light, slim and pale; a rounded helm with a lit visor slit and swept fins at the sides; a lit line down
//     the chest; a small square buckler lit in the middle.
//   - MK III: dark blue steel and heavy; a crest fin with a lit edge; great pauldrons with a lit stripe; two thruster
//     packs on the back with lit vents; a kite shield with lit edges.
//   - MK Zero: near-black and huge; stacked horns on the helm with lit tips, a core in the chest, taller thrusters,
//     a tower shield with a lit stripe; its light is orange.
import { VX } from './vox.js';

const H = VX.hash3, TAU = Math.PI * 2;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const carve = (g, test) => { const gone = []; g.each((x, y, z, v) => { if (test(x, y, z, v)) gone.push([x, y, z]); }); for (const q of gone) g.del(...q); };
const frontZ = (g, x, y) => { for (let z = 40; z >= -40; z--) if (g.get(x, y, z) >= 0) return z; return null; };
const backZ = (g, x, y) => { for (let z = -40; z <= 40; z++) if (g.get(x, y, z) >= 0) return z; return null; };
const repaint = (g, fn) => { const up = []; g.each((x, y, z, v) => { const c = fn(x, y, z, v); if (c != null && c !== v) up.push([x, y, z, c]); }); for (const [x, y, z, c] of up) g.set(x, y, z, c); };
// a smooth path through control points (Catmull-Rom), every half voxel: { x, y, z, k (0..1 along it) }
function path(P, step = 0.5) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]) / step));
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((a) => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  out.push(P[P.length - 1].slice());
  return out.map((p, i) => ({ x: p[0], y: p[1], z: p[2], k: i / Math.max(1, out.length - 1) }));
}

// ------------------------------------------------------------------------------------------ the palette
const RG = { skin: 0xffdbb9, hair: 0xc08a50, eye: 0x689238, boot: 0x583c33, ink: 0x232031, rim: 0xced3df, red: 0x902f30, gold: 0xe4bc72, legs: 0x2e2a38, badge: 0x5c6173 };
const ROBE = { rudeus_road: 0xbdb3a8, rudeus_academy: 0xf2ece2, rudeus: 0x68636b, rudeus_master: 0x373448 };
const MK = {
  one: { iron: 0x5c6173, steel: 0x9297aa, glow: 0x4cdcff },
  two: { iron: 0x495c70, steel: 0xdce7ee, glow: 0x4cdcff },
  three: { iron: 0x213748, steel: 0x537991, glow: 0x56ffca },
  zero: { iron: 0x292533, steel: 0x51495c, glow: 0xff9851 },
  // Azuth Aindra's Powered Suit (data/greyrat.js SUITS): not Rudeus's, but built on the same body; crimson, as the
  // books and the anime have it, with thrusters on the back for its flight (their shape is this game's own)
  azuth: { iron: 0x8a1f22, steel: 0xc8403a, glow: 0xffc65a },
};
export const GREY_LOOKS = ['rudeus_road', 'rudeus_academy', 'rudeus', 'rudeus_master'];
// how big each is drawn (the classic models' sizes), and the colour of the classic stand-in drawn for it far away
export const GREY_SCALE = { rudeus_road: 0.93, rudeus_academy: 1, rudeus: 1, rudeus_master: 1, one: 1.46, two: 1.18, three: 1.54, zero: 1.74, azuth: 1.66 };
export const GREY_COL = { ...ROBE, one: MK.one.iron, two: MK.two.steel, three: MK.three.iron, zero: MK.zero.iron, azuth: MK.azuth.iron };

// ================================================================================================ Rudeus
function rudeusLook(v) {
  const robe = ROBE[v], base = { fem: false, skin: RG.skin, hair: RG.hair, eye: RG.eye, boots: RG.boot, shoes: RG.boot };
  if (v === 'rudeus_academy') return { ...base, teen: true, style: 'ponytail', ribbon: RG.boot, shirt: robe, legs: RG.ink, belt: RG.ink };
  const L = { ...base, dress: robe, long: true, sleeve: robe, shirt: robe, legs: RG.legs, band: RG.ink };
  if (v === 'rudeus_road') return { ...L, teen: true, style: 'messy', satchel: true };
  if (v === 'rudeus_master') return { ...L, style: 'ponytail', ribbon: RG.boot };
  return { ...L, style: 'messy' };
}

// the lock on his crown that will not lie down
function ahoge(hd) {
  let top = -99; hd.each((x, y, z) => { if (Math.abs(x) <= 1 && Math.abs(z) <= 1 && y > top) top = y; });
  for (const p of path([[0, top, 0.5], [0.4, top + 2.2, 0.8], [1.4, top + 3.6, 0], [2.8, top + 3.8, -0.6]])) {
    const rr = 0.75 - p.k * 0.35;
    hd.ell(p.x, p.y, p.z, rr, rr, rr, p.k > 0.6 ? tint(RG.hair, 0.22) : RG.hair);
  }
}

// a long cape from the shoulders, clear of the robe behind, hemmed in another colour
function longCape(M, r, col, hem) {
  const P = M.parts, tor = P.torso.grid, sk = P.skirt?.grid, hips = P.hips.grid, top = r.topRow;
  const zb0 = (backZ(tor, 0, top - 3) ?? -3) - 1, cp = M.part('cape', 'torso', [0, top, zb0]), bot = Math.round(r.K - 5);
  for (let y = bot; y <= top; y++) {
    const t = (top - y) / (top - bot), hw = Math.round(r.chestX + 0.5 + t * 4.2);
    for (let x = -hw; x <= hw; x++) {
      const fold = Math.cos(x * 0.95 + t * 0.6);
      let z = Math.round(zb0 - 0.3 - t * 1.6 - fold * 0.5 * t);
      for (const g of [sk, hips, tor]) { const b = g && backZ(g, x, y); if (b != null) z = Math.min(z, b - 1); }
      cp.set(x, y, z, y <= bot + 1 ? (y === bot ? shade(hem, 0.8) : hem) : Math.abs(x) === hw ? shade(col, 0.8) : fold < -0.45 ? shade(col, 0.8) : fold > 0.85 ? tint(col, 0.1) : H(x, y, z) < 0.1 ? shade(col, 0.93) : col);
      if (t < 0.1) cp.set(x, y, z + 1, col);
    }
  }
  for (const s of [1, -1]) { const z = frontZ(tor, s * 3, top - 1); if (z != null) { tor.set(s * 3, top - 1, z + 1, hem); tor.set(s * 3, top, z + 1, hem); } }
}

function rudeusDress(v) {
  return (M, r) => {
    const P = M.parts, tor = P.torso.grid, hd = P.head.grid, hips = P.hips.grid, sk = P.skirt?.grid;
    const { b, K, Wt, Wr, chestX } = r, top = r.topRow, robe = ROBE[v], academy = v === 'rudeus_academy', road = v === 'rudeus_road', master = v === 'rudeus_master';
    const extras = [];
    // ---------------------------------------------------------------- his hands: a brown glove on the left; dark cuffs
    for (const s of [1, -1]) {
      const fa = P[s > 0 ? 'fArmL' : 'fArmR'].grid;
      repaint(fa, (x, y, z) => (y < Wr ? (s > 0 ? (H(x, y, z) < 0.2 ? shade(RG.boot, 0.85) : RG.boot) : null) : y <= Wr + 2 ? RG.ink : null));
    }
    // ---------------------------------------------------------------- the head: the lock on his crown
    ahoge(hd);
    // a stand-up collar round the neck (red at the academy, dark on the robes) with a clasp at the front
    const collar = academy ? RG.red : RG.ink, clasp = master ? RG.gold : RG.rim;
    for (let y = top + 1; y <= top + (academy ? 2 : 3); y++) for (let a = 0; a < 48; a++) {
      const th = (a / 48) * TAU, x = Math.sin(th) * (academy ? 3.9 : 4.1), z = Math.cos(th) * 3.4 + 0.2;
      if (hd.get(x, y, z) < 0) tor.set(x, y, z, y === top + 1 && !academy ? shade(collar, 0.8) : collar);
    }
    if (!academy) { const z = (frontZ(tor, 0, top + 2) ?? 3) + 1; tor.set(0, top + 1, z, clasp); tor.set(0, top + 2, z, clasp); }

    if (academy) {
      // ---------------------------------------------------------------- the academy coat: a red stripe down the front, a badge
      for (const g of [tor, hips]) for (let y = r.tunicHem; y <= top; y++) for (let x = -1; x <= 1; x++) {
        const z = frontZ(g, x, y); if (z == null || z < 1) continue;
        g.set(x, y, z, x === 0 && y % 4 === 0 && y > Wt && y < top - 3 ? RG.rim : RG.red);
      }
      const by = Math.round(Wt + (top - Wt) * 0.6);
      for (let x = 3; x <= 4; x++) for (let y = by; y <= by + 2; y++) { const z = frontZ(tor, x, y); if (z != null) tor.set(x, y, z + 1, x === 3 && y === by + 1 ? RG.rim : RG.badge); }
      return extras;
    }

    // ---------------------------------------------------------------- the robe: up to the shin (to the ankle for the master)
    const hem = master ? 4 : Math.round(K - 6);
    if (sk) {
      carve(sk, (x, y) => y < hem);
      repaint(sk, (x, y) => (y === hem ? RG.rim : y === hem + 1 ? shade(robe, 0.78) : null));
    }
    // boots below it
    for (const s of [1, -1]) repaint(P[s > 0 ? 'shinL' : 'shinR'].grid, (x, y, z) => (y > 2 && y <= Math.round(3 + (K - 3) * 0.5) ? (H(x, y, z) < 0.2 ? shade(RG.boot, 0.9) : RG.boot) : null));
    // the dark strip down the front, edged in silver (not on the road)
    for (let y = Wt; y <= top; y++) for (let x = -2; x <= 2; x++) {
      const z = frontZ(tor, x, y); if (z == null || z < 1) continue;
      if (Math.abs(x) <= 1) tor.set(x, y, z, RG.ink); else if (!road) tor.set(x, y, z, RG.rim);
    }
    if (sk) for (let y = hem + 1; y <= Wt - 1; y++) {
      const w = Math.round(1 + ((Wt - 1 - y) / Math.max(1, Wt - 1 - hem)) * 1.4);
      for (let x = -w - 1; x <= w + 1; x++) {
        const z = frontZ(sk, x, y); if (z == null || z < 1) continue;
        if (Math.abs(x) <= w) sk.set(x, y, z, RG.ink); else if (!road) sk.set(x, y, z, RG.rim);
      }
    }
    // a silver band above the waist
    repaint(tor, (x, y) => (y === Wt + 1 || y === Wt + 2 ? (y === Wt + 1 ? shade(RG.rim, 0.85) : RG.rim) : null));

    if (!master) {
      // ---------------------------------------------------------------- a short mantle over the shoulders, open at the front
      const y0 = top - 5;
      for (let y = y0; y <= top + 1; y++) {
        const t = (top + 1 - y) / (top + 1 - y0), p = r.prof(Math.min(y, top - 1));
        for (let a = 0; a < 140; a++) {
          const th = (a / 140) * TAU, sx = Math.sin(th), cz = Math.cos(th);
          const x = sx * (p[0] + 1.2 + t * 3.6), z = cz * ((cz > 0 ? p[2] : p[1]) + 1.0 + t * 1.5);
          if (cz > 0 && Math.abs(x) < 1.6 + t * 1.6) continue;
          const edge = cz > 0 && Math.abs(x) < 2.6 + t * 1.6;
          tor.set(x, y, z, y === y0 ? RG.rim : edge ? RG.ink : Math.cos(th * 12) > 0.85 ? shade(robe, 0.86) : robe);
        }
      }
    }
    if (road) {
      // ---------------------------------------------------------------- the road: a hood folded behind the neck, a flap on the chest
      const zb = (backZ(tor, 0, top - 2) ?? -3) - 1;
      tor.ell(0, top - 0.5, zb - 1.2, 4.4, 2.4, 2, (x, y, z) => (H(x, y, z) < 0.2 ? shade(robe, 0.82) : shade(robe, 0.9)));
      tor.ell(0, top - 3.5, zb - 0.6, 3.2, 2.2, 1.2, shade(robe, 0.86));
      const fy = Wt + 4;
      for (let y = fy; y <= fy + 4; y++) for (let x = -4; x <= 4; x++) {
        const z = frontZ(tor, x, y); if (z == null) continue;
        tor.set(x, y, z + 1, y === fy || y === fy + 4 || Math.abs(x) === 4 ? RG.ink : tint(robe, 0.08));
      }
      for (const x of [-2, 2]) { const z = frontZ(tor, x, fy + 2); if (z != null) tor.set(x, fy + 2, z + 1, RG.ink); }
    }
    if (master) { longCape(M, r, RG.ink, RG.gold); extras.push('cape'); }
    return extras;
  };
}

// Aqua Heartia, upright in the fist (the grip at the origin)
function aquaHeartiaGrid() {
  const g = new VX.Grid(); g.jit = 0.02;
  const wood = RG.boot, woodL = tint(RG.boot, 0.18), blue = 0x247ae2, lit = VX.glow(0x4cdcff);
  for (let y = -30; y <= 30; y++) for (const [x, z] of [[0, 0], [-1, 0], [0, 1], [-1, 1]]) g.set(x, y, z, y <= -28 ? RG.rim : (y * 3 + x * 5 + z * 7 + 70) % 9 === 0 ? woodL : wood);
  for (const [x, z] of [[0, 0], [-1, 0], [0, 1], [-1, 1]]) g.set(x, -31, z, shade(RG.rim, 0.75));
  g.box(-1, -26, 0, 0, -26, 1, RG.rim);
  // the fork: two dark arms out of the shaft's head, curling up round the crystal
  for (const s of [1, -1]) for (const p of path([[-0.5, 29, 0.5], [s * 3 - 0.5, 33, 0.5], [s * 5.5 - 0.5, 37.5, 0.5], [s * 5 - 0.5, 42, 0.5], [s * 3 - 0.5, 45, 0.5]])) {
    const rr = 0.9 - p.k * 0.3; g.ell(p.x, p.y, p.z, rr, rr, rr, p.k > 0.9 ? RG.rim : RG.ink);
  }
  g.box(-2, 28, -1, 1, 30, 2, RG.ink);
  // the crystal, lit inside, a white glint at its upper front
  g.ell(-0.5, 39.5, 0.5, 3.6, 4.6, 3.6, (x, y, z) => (Math.hypot(x + 0.5, (y - 39.5) * 0.8, z - 0.5) < 2.6 ? lit : (x + y + z) % 3 === 0 ? tint(blue, 0.18) : blue));
  g.box(-1, 42, 4, 0, 43, 4, VX.glow(0xedffff));
  // the silver ring round it
  for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; g.set(-0.5 + Math.cos(a) * 8.5, 39 + Math.sin(a) * 1.2, 0.5 + Math.sin(a) * 7, i % 15 === 0 ? tint(RG.rim, 0.4) : RG.rim); }
  // the stepped dark cap above
  for (let i = 0; i < 10; i++) { const w = 4.2 - i * 0.4; g.disc(-0.5, 0.5, w, 45 + i, 45 + i, i === 1 ? RG.badge : RG.ink); }
  return g;
}

// ================================================================================================ the Magic Armor
const suitLook = (k) => ({ fem: false, ...(k === 'two' ? { h: 2 } : { big: true, girth: k === 'zero' ? 1.2 : 1.12 }), skin: RG.skin, hair: RG.ink, style: 'shaved', eye: RG.eye, shirt: MK[k].iron, legs: MK[k].iron, belt: RG.ink, boots: MK[k].steel, shoes: MK[k].steel, gloves: MK[k].steel, tunic: false });

function suitDress(k) {
  return (M, r) => {
    const P = M.parts, C = MK[k], light = k === 'two', assault = k === 'three' || k === 'azuth', siege = k === 'zero';
    const tor = P.torso.grid, hd = P.head.grid, hips = P.hips.grid, b = r.b;
    const { K, Hp, Wt, Sh, E, Wr, B, W, FZ, Z0, HR, armX, chestX } = r, top = r.topRow;
    const lit = VX.glow(C.glow), ink = RG.ink, rim = RG.rim, ironD = shade(C.iron, 0.7), steelD = shade(C.steel, 0.8);
    const pl = (x, y, z) => (H(x, y, z) < 0.06 ? tint(C.iron, 0.12) : C.iron);
    // ---------------------------------------------------------------- the cuirass: bands of plate, each lipped over the one below
    repaint(tor, (x, y, z) => ((y - Wt) % 4 === 0 ? ironD : z >= 1 ? C.steel : pl(x, y, z)));
    for (let y = Wt + 3; y < top; y += 4) { const p = r.prof(y); tor.ell(0, y, 0, p[0] + 0.9, 0.3, Math.max(p[1], p[2]) + 0.9, (x, yy, z) => (z >= 0 ? steelD : ironD)); }
    // a breastplate on the chest, a V widening to the shoulders, every third row in silver
    for (let y = Wt + 6; y <= top - 1; y++) {
      const hw = Math.min(chestX - 1, Math.round(1 + (y - Wt - 6) * (light ? 0.5 : 0.8)));
      for (let x = -hw; x <= hw; x++) { const z = frontZ(tor, x, y); if (z != null && z >= 1) tor.set(x, y, z + 1, (top - y) % 3 === 0 ? rim : C.iron); }
    }
    const cy = Math.round(Wt + (top - Wt) * 0.5);
    if (light) for (let y = Wt + 2; y <= top - 2; y++) { const z = frontZ(tor, 0, y); if (z != null) tor.set(0, y, z + 1, lit); }
    if (siege) {                                                          // the core in the chest
      for (let y = cy - 4; y <= cy + 4; y++) for (let x = -4; x <= 4; x++) { const z = frontZ(tor, x, y); if (z != null) tor.set(x, y, z + 1, ink); }
      for (let y = cy - 2; y <= cy + 2; y++) for (let x = -2; x <= 2; x++) { const z = frontZ(tor, x, y); if (z != null) tor.set(x, y, z + 1, Math.abs(x) + Math.abs(y - cy) <= 2 ? lit : steelD); }
    }
    // the gorget up round the neck
    for (let y = top + 1; y <= top + 3; y++) tor.ell(0, y, 0.3, 4.3, 0.3, 3.9, y === top + 3 ? rim : C.iron);
    // ---------------------------------------------------------------- thruster packs on the back (MK III and Zero)
    if (assault || siege) {
      const zb = backZ(tor, 0, Wt + 6) ?? -4, y0 = Wt + 2, y1 = top + (siege ? 11 : 5);
      for (const s of [1, -1]) {
        const xc = s * Math.max(4, chestX - 1.5);
        tor.box(xc - 2.5, y0, zb - 7, xc + 2.5, y1, zb - 1, (x, y, z) => (y === y1 || Math.abs(x - xc) >= 2.5 ? ironD : pl(x, y, z)));
        tor.box(xc - 1.5, y1 + 1, zb - 6, xc + 1.5, y1 + 1, zb - 2, C.steel);
        for (let y = y0 + 4; y <= y1 - 3; y += 4) tor.box(xc - 1.5, y, zb - 8, xc + 1.5, y, zb - 8, lit);
        tor.box(xc - 1.5, y0 - 2, zb - 6, xc + 1.5, y0 - 1, zb - 2, ink);
        tor.box(xc - 0.5, y0 - 3, zb - 5, xc + 0.5, y0 - 3, zb - 3, lit);
      }
    }
    // ---------------------------------------------------------------- the helm
    carve(hd, (x, y) => y >= B);
    const hx = W - 1, y0 = B - 1, y1 = B + HR - 2, z0 = Z0, z1 = FZ;
    if (light) {
      // MK II: rounded, a visor slit lit across it, fins swept back at the sides
      const ex = W - 0.2, ey = HR / 2 + 0.2, ez = (FZ - Z0) / 2 + 0.7, hy = B + HR / 2, hz = (FZ + Z0) / 2 + 0.3;
      for (let x = -hx - 2; x <= hx + 2; x++) for (let y = y0; y <= y1 + 3; y++) for (let z = z0 - 2; z <= z1 + 2; z++) {
        if ((x / ex) ** 2 + ((y - hy) / ey) ** 2 + ((z - hz) / ez) ** 2 > 1) continue;
        hd.set(x, y, z, y <= B ? C.iron : x === 0 && y > hy ? tint(C.steel, 0.3) : C.steel);
      }
      for (let y = B + 5; y <= B + 8; y++) for (let x = -W + 2; x <= W - 2; x++) { const z = frontZ(hd, x, y); if (z != null) hd.set(x, y, z, ink); }
      for (let x = -W + 3; x <= W - 3; x++) { const z = frontZ(hd, x, B + 6); if (z != null) { hd.set(x, B + 6, z + 1, lit); hd.set(x, B + 7, z + 1, lit); } }
      for (const s of [1, -1]) for (let y = B + 4; y <= B + 17; y++) {
        const u = y - B - 4, zf = Math.round(Z0 + 2 - u * 0.45), zr = Math.round(Z0 - 1 - u * 0.25) - (u > 9 ? 0 : 1);
        for (let z = zr; z <= zf; z++) hd.set(s * (ex + 0.6), y, z, u > 11 ? C.steel : C.iron);
      }
    } else {
      // MK I, III and Zero: a box helm with its corners cut, a silver brim, a steel crown; a visor of four bars
      hd.box(-hx, y0, z0, hx, y1, z1, (x, y, z) => ((Math.abs(x) === hx) && (z === z0 || z === z1) ? null : pl(x, y, z)));
      for (let x = -hx - 1; x <= hx + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) if (!((Math.abs(x) === hx + 1) && (z === z0 - 1 || z === z1 + 1))) hd.set(x, y1 - 1, z, rim);
      hd.box(-hx + 2, y1 + 1, z0 + 2, hx - 2, y1 + 2, z1 - 2, C.steel);
      for (let i = 0; i < 4; i++) hd.box(-hx + 1, B + 2 + i * 2, z1 + 1, hx - 1, B + 2 + i * 2, z1 + 1, i === 3 ? lit : ink);
      hd.box(0, B, z1 + 2, 0, y1 - 2, z1 + 2, C.steel);
      if (k === 'one') hd.box(0, y1 + 3, -1, 0, y1 + 6, 0, C.iron).set(0, y1 + 7, 0, lit);
      if (assault) {                                                      // a crest fin from brow to nape, its front edge lit
        for (let z = z0 + 1; z <= z1 - 1; z++) {
          const h = Math.round(5 + (z1 - 1 - z) * 0.45) + (z > z1 - 4 ? -(z - (z1 - 4)) : 0);
          hd.box(-1, y1 + 3, z, 1, y1 + 2 + h, z, ink);
          const zf = z; if (z === z1 - 1 || hd.get(0, y1 + 3 + h, z + 1) < 0) hd.set(0, y1 + 2 + h, zf, lit);
        }
        hd.box(0, y1 + 3, z1, 0, y1 + 4, z1, lit);
      }
      if (siege) for (const s of [1, -1]) {                               // stacked horns rising from the sides, the tips lit
        for (const p of path([[s * hx, B + 5, -1], [s * (hx + 2.5), B + 9, -1.5], [s * (hx + 4.5), B + 14, -2], [s * (hx + 5.5), B + 20, -2.5]])) {
          const rr = 1.6 - p.k * 1.0;
          hd.ell(p.x, p.y, p.z, rr, rr, rr, p.k > 0.86 ? lit : Math.floor(p.y) % 3 === 0 ? steelD : C.steel);
        }
      }
    }
    // ---------------------------------------------------------------- the arms: banded, gauntlets, pauldrons
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R', ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, ax = s * armX;
      repaint(ua, (x, y, z) => (Math.round(y - E) % 3 === 0 ? ironD : pl(x, y, z)));
      repaint(fa, (x, y, z) => (y < Wr ? C.steel : Math.round(y) % 3 === 0 ? ironD : pl(x, y, z)));
      const gt = Math.round(Wr + (E - Wr) * 0.62);
      for (let y = Math.round(Wr + 0.5); y <= gt; y++) fa.disc(ax, 0, b.foR + 0.7 + (y <= Wr + 1.5 ? 0.4 : 0), y, y, y === gt ? rim : C.steel);
      fa.box(ax - 1, Wr - 3, -1, ax + 1, Wr - 1, 1, C.steel); fa.box(ax - 1, Wr - 2, 2, ax + 1, Wr - 1, 2, steelD);
      // layered plates down the shoulder
      const pr = light ? 2.9 : 3.8;
      for (let i = 0; i < (light ? 2 : 3); i++) for (let a = 0; a < 48; a++) {
        const th = (a / 48) * TAU, rr = pr - i * 0.3, y = Sh + 1.4 - i * 2.4;
        if (Math.sin(th) * s < -0.35) continue;
        const x = ax + s * 0.4 + Math.sin(th) * rr, z = Math.cos(th) * (rr + 0.4);
        ua.set(x, y, z, i === 1 ? C.iron : C.steel); ua.set(x, y - 1, z, ironD);
      }
      ua.ell(ax + s * 0.5, Sh + 1.1, 0, pr - 0.6, 1.8, pr - 0.3, C.steel);
      if (assault || siege) {                                             // and over them a great pauldron, a lit stripe round it
        const R0 = siege ? 6 : 5;
        ua.ell(ax + s * 1.4, Sh + 1.5, 0, R0, 3.6, R0, (x, y, z) => pl(x, y, z));
        for (let a = 0; a < 72; a++) {
          const th = (a / 72) * TAU; if (Math.sin(th) * s < -0.3) continue;
          ua.set(ax + s * 1.4 + Math.sin(th) * (R0 + 0.6), Sh + 0.5, Math.cos(th) * (R0 + 0.6), lit);
        }
        if (siege) ua.ell(ax + s * 1.4, Sh + 5.2, 0, R0 - 1.2, 0.8, R0 - 1.2, C.steel);
      }
    }
    // ---------------------------------------------------------------- the hips: a dark belt, plates before and behind
    repaint(hips, (x, y, z) => (y >= Wt - 1 ? ink : pl(x, y, z)));
    for (const f of [1, -1]) for (let y = Math.round(Hp - 2); y <= Wt - 2; y++) for (let x = -Math.round(b.hipW) + 1; x <= Math.round(b.hipW) - 1; x++) {
      const z = f > 0 ? frontZ(hips, x, y) : backZ(hips, x, y); if (z == null) continue;
      hips.set(x, y, z + f, y === Math.round(Hp - 2) ? rim : C.steel);
    }
    // ---------------------------------------------------------------- the legs: banded, greaves, knee cops, armoured feet
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R', cx = s * b.legX, th = P['thigh' + n].grid, sh = P['shin' + n].grid;
      repaint(th, (x, y, z) => pl(x, y, z));
      repaint(sh, (x, y, z) => (y <= 2 ? C.steel : z >= 2 && Math.abs(x - cx) <= 0.5 && y < K - 2 ? C.steel : pl(x, y, z)));
      for (const y of [Math.round(K * 0.42), Math.round(K + (Hp - K) * 0.45)]) {
        const g = y > K ? th : sh, rr = (y > K ? b.thR : b.caR) + 0.8;
        g.disc(cx, 0, rr, y, y + 1, (x, yy, z) => (yy === y ? ironD : C.steel));
      }
      sh.ell(cx, K - 0.5, 2.2, 2.2, 2.2, 1.6, C.steel); sh.set(cx, K, 4, rim); sh.set(cx, K - 1, 4, rim);
      sh.box(cx - 1, 1, 4, cx + 1, 2, 7, C.steel); sh.box(cx - 1, 2, 3, cx + 1, 2, 6, rim);
    }
    return [];
  };
}

// the gatling: a block over the fist, four barrels banded in steel, lit at the muzzles
function gatlingGrid(k) {
  const C = MK[k], g = new VX.Grid(); g.jit = 0.02;
  const lit = VX.glow(C.glow), ink = RG.ink;
  g.box(-1, -1, -1, 1, 1, 1, ink);
  g.box(-6, -5, 2, 6, 7, 16, (x, y, z) => (Math.abs(x) === 6 || y === -5 || y === 7 || z === 16 ? shade(C.iron, 0.8) : C.iron));
  g.box(-5, 8, 4, 5, 8, 14, C.steel); g.box(-1, 9, 6, 1, 9, 12, lit);
  g.box(-9, -3, 5, -7, 5, 13, (x, y, z) => (y % 3 === 0 ? shade(C.steel, 0.8) : C.steel));
  g.box(-4, -3, 17, 4, 5, 18, ink);
  for (const x of [-2, 2]) for (const y of [-1, 3]) { g.box(x - 1, y - 1, 19, x + 1, y + 1, 38, ink); g.set(x, y, 39, lit); }
  for (const z of [25, 33]) g.box(-4, -3, z, 4, 5, z + 1, C.steel);
  return g;
}

// the shields, in the plane beside the left fist (as folk.js draws them): the face outward to the left
function suitShieldGrid(k) {
  const C = MK[k], g = new VX.Grid(); g.jit = 0.03;
  const lit = VX.glow(C.glow);
  g.box(1, -2, 0, 2, 2, 0, RG.ink);
  if (k === 'two') {                                                    // a small square buckler, lit in the middle
    g.box(3, -9, -9, 4, 9, 9, (x, y, z) => (Math.abs(y) === 9 || Math.abs(z) === 9 ? shade(C.steel, 0.82) : C.steel));
    g.box(5, -6, -6, 5, 6, 6, C.iron); g.box(6, -2, -2, 6, 2, 2, RG.ink); g.box(7, -1, -1, 7, 1, 1, lit);
  } else if (k === 'zero') {                                            // a tower shield, a lit stripe down it
    g.box(3, -28, -18, 5, 34, 18, (x, y, z) => (Math.abs(z) === 18 || y === -28 || y === 34 ? shade(C.iron, 0.75) : C.iron));
    g.box(6, -24, -14, 6, 30, 14, C.steel);
    g.box(7, -22, -2, 7, 28, 2, RG.ink); g.box(8, -20, -1, 8, 26, 1, lit);
    for (const y of [-12, 4, 20]) g.box(7, y, -12, 7, y + 1, 12, shade(C.steel, 0.8));
  } else {                                                              // a kite shield (MK III: its edges lit)
    for (let y = -23; y <= 29; y++) {
      const w = Math.max(1, Math.min(15, y + 24, 30 - y));
      for (let z = -w; z <= w; z++) { g.set(3, y, z, C.steel); g.set(4, y, z, Math.abs(z) === w ? shade(C.steel, 0.8) : C.steel); }
      for (let z = -w + 1; z <= w - 1; z++) g.set(5, y, z, C.iron);
      g.set(6, y, 0, RG.rim);
    }
    if (k === 'three') for (const s of [1, -1]) for (let y = -12; y <= 25; y++) g.set(6, y, s * Math.min(11, Math.max(1, Math.min(y + 24, 30 - y) - 3)), lit);
  }
  return g;
}

// ------------------------------------------------------------------------------------------ for guardians.js and folk.js
export const GREY_CANON = {
  ...Object.fromEntries(GREY_LOOKS.map((v) => [v, { look: () => rudeusLook(v), dress: rudeusDress(v) }])),
  ...Object.fromEntries(Object.keys(MK).map((k) => ['magic_frame_' + k, { look: () => suitLook(k), dress: suitDress(k) }])),
};
export const GREY_METALS = new Set(['aqua_heartia', 'mk_one', 'mk_two', 'mk_three', 'mk_zero', 'mk_azuth']);
export const greyWeapon = (metal) => (metal === 'aqua_heartia' ? aquaHeartiaGrid() : gatlingGrid(metal.slice(3)));
export const GREY_SHIELDS = new Set(['mk_one', 'mk_two', 'mk_three', 'mk_zero']); // (Azuth's Powered Suit carries only its gun)
export const greyShield = (name) => suitShieldGrid(name.slice(3));
