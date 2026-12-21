// The Floor Guardians who stand in the Throne Room, built over the people.js body (like Ainz in ainz.js), each
// from the light novels' and the anime's designs.
//
// Demiurge: a red-orange three-piece suit with fine light pinstripes, the lapels faced in pale peach, a white
//   shirt with a red tie and a white pocket square, black gloves and shoes; tanned skin, black hair combed back
//   into points, long pointed ears with silver rings in the left one, round silver spectacles whose lenses show
//   only a white glint, a small smile. Behind him a long tail of lavender-silver plates, tipped with six spikes.
//   His half-demon form keeps the suit and the tail, loses the spectacles, opens a frog's wide mouth under eyes of
//   cut jewel, and spreads two great membranous wings.
// Cocytus: two and a half metres of pale ice-blue insect armour. A small head set low between the shoulders, a
//   horn sweeping up and back from the brow, three blue eyes down the middle of the face, great curved mandibles;
//   layered pauldrons like a samurai's, two ice crystals rising from the back, a ribbed chest set with blue gems,
//   a black waist; four arms (the lower right holds a katana with a gold guard), clawed hands and three-toed feet,
//   spikes at the knees, and a long banded tail that trails on the floor, thorned with ice. Some of his plates
//   glitter with frost. His weapon is the silver halberd Decapitation Fang.
// Shalltear Bloodfallen has three forms:
//   - her gown: a dark purple ball gown with a huge round skirt, its overskirt drawn up at the front over tiers of
//     white and pink ruffles, a crimson sash tied in a great bow on her left hip; a corseted bodice under a short
//     capelet edged in pink frills, a red ribbon at the throat, pink frilled cuffs; a bonnet edged in pink under an
//     enormous striped bow; silver hair in one long ponytail on her left; red eyes and a fang. She carries a black
//     parasol, open over her shoulder, edged with a crimson frill.
//   - her Valkyrie armour: crimson plate from crown to heel, a helm whose brow comes to a point over her nose with
//     small white wings at its sides, round layered pauldrons, segmented arms and clawed gauntlets, a long dome of
//     a skirt pleated in dark red and open at the front over pointed greaves, great white feathered wings, a teal
//     hose looping from her back; in her hand the Spuit Lance.
//   - the True Vampire, as Blood Frenzy takes her: hunched and gaunt, the dress in rags, a lamprey's round mouth
//     ringed with teeth and a long red tongue hanging from it, eyes of red light, long lavender hair hanging in
//     strings and floating out, long claws on her hands and feet, red flames of blood turning about her.
// Albedo has two forms:
//   - her dress: a white off-shoulder gown to the floor, long white opera gloves, a gold spider-web necklace over
//     the collarbones, long straight black hair to the hips with locks either side of the face, slit gold eyes,
//     curled ivory goat's horns at the temples, and black feathered wings folded at her hips. Her weapon is a
//     black bardiche, its crescent blade edged in violet: Ginnungagap, a World Item, in its battle shape.
//   - Hermes Trismegistus: black full plate, layered, a line of violet light down the breastplate, a closed helm
//     with an eye slit and her horns curling over it, tiers of tassets for a skirt, and her wings.
// Aura Bella Fiora and Mare Bello Fiore: dark-elf twins, gold hair (hers short, his a bob), long ears, odd eyes
//   (hers right green, left blue; his the other way about). Both wear a white vest trimmed in gold over sleeves of
//   dragon scale, red for her, blue for him. She wears white trousers, brown boots and a coiled whip, and carries a
//   bow; he wears a short white pleated skirt, scaled blue stockings and a cloak of green leaves, an acorn on a chain,
//   and carries the black twisted staff Shadow of Yggdrasil with a green bud at its head.
// Victim: a pink, unborn-looking angel, curled up with its arms and legs folded, a big head with dark eyes, a cord
//   trailing below, a ring of light over it and two bare branches for wings. It floats.
// Pandora's Actor: a doppelganger whose face is a smooth pink egg with three black holes; a khaki-yellow officer's
//   uniform with a high collar, silver buttons, a black belt and cross strap, breeches and tall black boots, and a
//   peaked cap with the guild's sign on it.
// Gargantua: a castle golem of grey stone thirty metres tall, a small head sunk between boulder shoulders, red eyes,
//   and a red heart of light in its chest with red lines running out over the stone.
import { VX } from './vox.js';
import { GREY_CANON, GREY_METALS, greyWeapon } from './greyvox.js';

const H = VX.hash3, glow = VX.glow, TAU = Math.PI * 2;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };

const carve = (g, test) => { const gone = []; g.each((x, y, z, v) => { if (test(x, y, z, v)) gone.push([x, y, z]); }); for (const q of gone) g.del(...q); };
const frontZ = (g, x, y) => { for (let z = 40; z >= -40; z--) if (g.get(x, y, z) >= 0) return z; return null; };
const backZ = (g, x, y) => { for (let z = -40; z <= 40; z++) if (g.get(x, y, z) >= 0) return z; return null; };
// recolour every voxel of a grid (fn returns the new colour, or null to keep it)
const repaint = (g, fn) => { const up = []; g.each((x, y, z, v) => { const c = fn(x, y, z, v); if (c != null && c !== v) up.push([x, y, z, c]); }); for (const [x, y, z, c] of up) g.set(x, y, z, c); };
// move a part (its voxels and its pivot), or move each voxel of a grid by a rule
function shiftPart(P, dx, dy, dz) { remap(P.grid, (x, y, z) => [x + dx, y + dy, z + dz]); P.pivot = [P.pivot[0] + dx, P.pivot[1] + dy, P.pivot[2] + dz]; }
function remap(g, fn) { const all = []; g.each((x, y, z, v) => all.push([x, y, z, v])); for (const [x, y, z] of all) g.del(x, y, z); for (const [x, y, z, v] of all) g.set(...fn(x, y, z), v); }
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const basis = (d) => { const u = norm(Math.abs(d[1]) > 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])); return [u, cross(d, u)]; };
// a smooth path through control points (Catmull-Rom), sampled every half voxel: { x, y, z, s (distance), k (0..1) }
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
  let L = 0;
  const pts = out.map((p, i) => { if (i) L += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1], p[2] - out[i - 1][2]); return { x: p[0], y: p[1], z: p[2], s: L }; });
  for (const p of pts) p.k = L ? p.s / L : 0;
  return pts;
}
// a tapering spike from p along dir
function spike(g, p, dir, len, r0, col, tip) {
  const n = Math.ceil(len * 2);
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = [p[0] + dir[0] * len * t, p[1] + dir[1] * len * t, p[2] + dir[2] * len * t], rr = r0 * (1 - t);
    const c = tip && t > 0.75 ? tip : col;
    if (rr < 0.45) g.set(...q, c); else g.ell(...q, rr, rr, rr, c);
  }
}
// the outer surface of a row of a grid: its half-width across and its front and back
function rowSize(g, y) { let rx = 0; g.each((x, yy) => { if (yy === y && Math.abs(x) > rx) rx = Math.abs(x); }); return { rx, zf: frontZ(g, 0, y) ?? 3, zb: backZ(g, 0, y) ?? -3 }; }

// ================================================================================================ Demiurge
const D = {
  suit: 0xbc3f2a, suitD: 0x86281a, pin: 0xe2876a, lapel: 0xf2c6a4, lapelD: 0xd4a280, shirt: 0xf6f4f0, tie: 0x9c1822, tieD: 0x6a0e16,
  glove: 0x1c1a22, shoe: 0x141216, skin: 0xc8906a, hair: 0x17131d, sheen: 0x46385e, tail: 0xb6aec8, tailL: 0xdcd6ea, tailD: 0x6e6688, silver: 0xd4d8e2,
};
const demiurgeLook = () => ({ fem: false, h: 2, skin: D.skin, hair: D.hair, style: 'short', ears: 'long', eye: 0xffa020, shirt: D.suit, legs: D.suit, belt: D.suit, gloves: D.glove, shoes: D.shoe, boots: D.shoe });
// fine pinstripes, upright: across the x columns on the front and back, the z columns on the sides
const pinAt = (x, z, ax, az) => (Math.abs(z - az) >= Math.abs(x - ax) * 0.7 ? (x + 60) % 3 === 0 : (z + 60) % 3 === 0);
const suit = (x, y, z, ax = 0, az = 0) => (pinAt(x, z, ax, az) ? D.pin : H(x, y, z) < 0.1 ? shade(D.suit, 0.93) : D.suit);

function demiurge(M, r, demon, masked = false) {
  const P = M.parts, tor = P.torso.grid, hips = P.hips.grid, hd = P.head.grid, { B, W, FZ, Z0, HR, Wt, K } = r, top = r.topRow;
  // ---------------------------------------------------------------- the jacket: lapels, shirt, tie, a button
  const cut = top - 8;
  repaint(tor, (x, y, z) => {
    const ax = Math.abs(x), front = z >= 1 && z === frontZ(tor, x, y);
    if (front && y >= cut) {
      const vw = 1 + (y - cut) * 0.38;
      if (ax <= vw) return ax <= 1 && y < top ? (y >= top - 2 ? D.tieD : D.tie) : D.shirt;
      if (ax <= vw + 2.2) return y === top - 3 && ax > vw + 1.2 ? suit(x, y, z) : ax > vw + 1.4 ? D.lapelD : D.lapel;
    }
    if (front && ax === 0 && y < cut && y > Wt) return y === cut - 2 ? 0x2a1814 : D.suitD;
    return suit(x, y, z);
  });
  // the white pocket square in the breast pocket, over his heart
  const yP = top - 6;
  for (let x = 3; x <= 6; x++) { const z = frontZ(tor, x, yP - 1); if (z != null) tor.set(x, yP - 1, z, D.suitD); }
  for (const [x, y] of [[4, yP], [5, yP], [4, yP + 1], [5, yP + 1], [4, yP + 2]]) { const z = frontZ(tor, x, yP); if (z != null) tor.set(x, y, z + 1, y === yP + 2 ? 0xe4e2de : D.shirt); }
  // the skirts of the jacket over the hips: the fronts part below the button, flapped pockets
  carve(hips, (x, y, z, v) => v === 0x4a2e1c || v === 0x6a4228 || v === 0xc8a24a);
  repaint(hips, (x, y, z) => {
    const ax = Math.abs(x), front = z >= 1 && z === frontZ(hips, x, y), open = Math.round((Wt - 1 - y) * 0.35);
    if (front && y < Wt - 1 && ax <= open) return ax === open ? D.suitD : shade(D.suit, 0.66);
    if (front && y === Wt - 5 && ax >= 3 && ax <= 6) return D.suitD;
    if (front && y === Wt - 4 && ax >= 3 && ax <= 6) return tint(D.suit, 0.14);
    return suit(x, y, z);
  });
  // sleeves to white cuffs and black gloves; trousers straight to the shoe, creased
  const gloves = new Set([D.glove, shade(D.glove, 0.85)]), cuffY = Math.round(r.Wr + 0.5);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', ax = s * r.armX, cx = s * r.b.legX;
    for (const part of ['uArm' + n, 'fArm' + n]) repaint(P[part].grid, (x, y, z, v) => (gloves.has(v) ? null : y === cuffY ? D.shirt : suit(x, y, z, ax, 0)));
    const crease = (x, y, z) => (z >= 2 && x === cx ? tint(D.suit, 0.1) : suit(x, y, z, cx, 0));
    repaint(P['thigh' + n].grid, crease);
    const sh = P['shin' + n].grid;
    carve(sh, (x, y) => y >= 3);
    for (let y = 3; y <= K - 0.5; y++) sh.disc(cx, 0, y < 5 ? 2.3 : 2.05, y, y, crease);
  }
  // ---------------------------------------------------------------- the head
  // the collar round the neck, the tie's knot at its front
  repaint(hd, (x, y) => (y < B - 1.5 ? D.shirt : null));
  hd.set(0, B - 2, 2, D.tieD);
  // no fringe: the hair is combed back from the brow into points behind
  carve(hd, (x, y, z) => z >= FZ + 1 && y >= B + 4);
  const hc = (x, y, z, up) => (up ? D.sheen : H(x, y, z) < 0.3 ? shade(D.hair, 0.72) : D.hair);
  hd.ell(0, B + HR - 0.5, FZ - 3.5, 4.6, 1.8, 2.4, (x, y, z) => hc(x, y, z, y > B + HR + 0.5));
  for (const [x0, len, up] of [[-4, 8, 0.5], [-2, 10, 1.5], [0, 11, 2], [2, 10, 1.5], [4, 8, 0.5], [-5.5, 6, -2], [5.5, 6, -2]]) {
    for (const p of path([[x0, B + HR - 0.5, FZ - 3], [x0 * 1.1, B + HR + up * 0.6, -2], [x0 * 1.2, B + HR - 1 + up, Z0 - len * 0.55]])) {
      const rr = 1.5 * (1 - p.k) + 0.35;
      hd.ell(p.x, p.y, p.z, rr, rr * 0.8, rr, (x, y, z) => hc(x, y, z, y > p.y + rr * 0.4));
    }
  }
  // silver rings along the rim of the left ear
  for (const k of [0.18, 0.42, 0.66]) { const x = W + 1 + 5 * k, y = B + 5 + 3 * k, z = -3 * k; hd.set(x, y - 1, z, D.silver); hd.set(x, y - 2, z, shade(D.silver, 0.78)); }
  if (masked) jaldabaothMask(M, r);
  else if (!demon) {
    // round silver spectacles; the lenses show only a white glint
    for (const s of [1, -1]) {
      for (let x = 1; x <= 4; x++) for (let y = 5; y <= 7; y++) hd.set(s * x, B + y, FZ, D.skin);
      for (let a = 0; a < 20; a++) { const t = (a / 20) * TAU; hd.set(Math.round(s * 2.5 + Math.cos(t) * 1.7), Math.round(B + 6.5 + Math.sin(t) * 1.7), FZ + 1, D.silver); }
      for (const [x, y] of [[2, 6], [3, 6], [2, 7], [3, 7]]) hd.set(s * x, B + y, FZ + 1, x === (s > 0 ? 2 : 3) && y === 7 ? glow(0xffffff) : 0xe4ecf4);
      for (let z = -1; z <= FZ - 1; z++) hd.set(s * (W + 1), B + 7, z, D.silver);
    }
    for (const x of [-1, 0, 1]) hd.set(x, B + 7, FZ + 1, D.silver);
    hd.set(2, B + 3, FZ, shade(D.skin, 0.6));           // a smile at one corner of the mouth
  } else frogHead(M, r);
  const extras = [plateTail(M, r)];
  if (demon) extras.push(...batWings(M, r, 1.15));
  return extras;
}
// As "Jaldabaoth", the demon emperor who came to the royal capital (volume 6), he wears a mask over his face. The books
// give him the mask and no more: this one (bone-white, gold at the brow, slits for eyes and a thin red smile) is this
// game's design.
function jaldabaothMask(M, r) {
  const hd = M.parts.head.grid, { B, W, FZ } = r, m = 0xf2ece0, mD = 0xd8cfbe, gold = 0xc8a040, d = 0x120a0e, red = 0xa01822;
  const cy = B + 6, ry = 5.2, rx = W - 0.2;
  for (let x = -W; x <= W; x++) for (let y = B + 1; y <= B + 11; y++) {
    const q = (x / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (q > 1) continue;
    hd.set(x, y, FZ + 1, q > 0.72 ? mD : m);
  }
  for (let x = -(W - 2); x <= W - 2; x++) hd.set(x, B + 10, FZ + 2, gold);
  hd.set(0, B + 11, FZ + 2, gold);
  for (const s of [1, -1]) {
    hd.box(s * 2, B + 7, FZ + 2, s * 4, B + 7, FZ + 2, d); hd.set(s * 3, B + 8, FZ + 2, d); // the eye slits, tilted up at the corners
    hd.set(s * 4, B + 8, FZ + 2, glow(0xffa020));
    hd.set(s * 3, B + 3, FZ + 2, red); hd.set(s * 2, B + 2, FZ + 2, red); // a smile that goes on too long
  }
  hd.box(-1, B + 2, FZ + 2, 1, B + 2, FZ + 2, red);
}
// his demon's head: a frog's, green and broad, a grin of sharp teeth from ear to ear over a pale swollen throat,
// great red eyes with slit pupils bulging at the top, red-brown marks beneath them, pointed ears, a black tuft of
// hair, the little round spectacles perched on the snout; his hands bare, green and clawed
const FROG = 0x6e8a5c, FROG_D = 0x4e6a42, FROG_L = 0x8eaa78, THROAT = 0xe6dcb2, THROAT_D = 0xc8bc90, EYE_R = 0xd8282a;
function frogHead(M, r) {
  const P = M.parts, hd = P.head.grid, { B } = r;
  carve(hd, (x, y) => y >= B - 1);
  const skin = (x, y, z) => (H(x, y, z) < 0.07 ? FROG_D : y > B + 9 && H(x, y, z) < 0.3 ? FROG_L : FROG);
  hd.ell(0, B + 5.5, -0.5, 7, 4.8, 6, skin);
  hd.ell(0, B + 4.5, 3.5, 5.6, 3.4, 3.2, skin);
  hd.ell(0, B + 1.2, 2, 6.2, 3, 4.6, (x, y, z) => (y < B && H(x, y, z) < 0.25 ? THROAT_D : THROAT));
  // the grin, right round to the jaw, teeth above and below
  for (let x = -7; x <= 7; x++) {
    const z = frontZ(hd, x, B + 3); if (z == null) continue;
    hd.set(x, B + 3, z, 0x2a0a10);
    if (Math.abs(x) <= 6) { if (!(x & 1)) hd.set(x, B + 4, frontZ(hd, x, B + 4), 0xf6f2e8); else hd.set(x, B + 2, frontZ(hd, x, B + 2), 0xf6f2e8); }
  }
  for (const s of [1, -1]) {
    // the eyes: red globes ridged with green lids, a black slit standing in each
    hd.ell(s * 4.4, B + 8.6, 1.6, 2.6, 2.4, 2.4, FROG_D);
    hd.ell(s * 4.6, B + 8.8, 2.4, 2.2, 2.2, 2.2, (x, y, z) => (y > B + 10 && z > 2 ? 0xff8a8a : EYE_R));
    const ez = frontZ(hd, s * 4.6, Math.round(B + 8.8));
    if (ez != null) for (const y of [B + 8, B + 9, B + 10]) hd.set(Math.round(s * 4.6), y, ez, 0x140808);
    for (let k = 0; k < 3; k++) { const x = s * (3 + k), z = frontZ(hd, x, B + 6 - (k >> 1)); if (z != null) hd.set(x, B + 6 - (k >> 1), z, 0x8a3a2a); }
    hd.line(s * 6.5, B + 7, -1, s * 9.5, B + 10, -3, FROG, 0.7); hd.set(s * 7, B + 7.5, 0, 0xc89a88);
  }
  // the silver rings stay in his left ear
  for (const k of [0.3, 0.6]) hd.set(6.5 + 3 * k, B + 6.5 + 3 * k, -1 - 2 * k, D.silver);
  // a black tuft of hair standing up and back
  for (const [x0, h, back] of [[-3, 4, 3], [-1.5, 5, 4], [0, 6, 5], [1.5, 5, 4], [3, 4, 3], [-4.5, 3, 5], [4.5, 3, 5]]) spike(hd, [x0, B + 9.5, -1], norm([x0 * 0.08, h / 6, -back / 6]), h + 1, 1.3, D.hair, D.sheen);
  // the little spectacles on his snout
  for (const s of [1, -1]) {
    const cx = s * 1.6, z = (frontZ(hd, Math.round(cx), B + 6) ?? 5) + 1;
    for (let a = 0; a < 12; a++) { const t = (a / 12) * TAU; hd.set(Math.round(cx + Math.cos(t) * 1.1), Math.round(B + 6 + Math.sin(t) * 1.1), z, D.silver); }
    hd.set(Math.round(cx), B + 6, z, 0xeaf0f6);
  }
  hd.set(0, B + 6.4, (frontZ(hd, 0, B + 6) ?? 5) + 1, D.silver);
  // green clawed hands where the gloves were
  const gl = new Set([D.glove, shade(D.glove, 0.85)]);
  for (const s of [1, -1]) {
    const fa = P[s > 0 ? 'fArmL' : 'fArmR'].grid, ax = s * r.armX;
    repaint(fa, (x, y, z, v) => (gl.has(v) ? FROG : null));
    for (const dz of [-1, 0, 1]) fa.line(ax - s * 0.5, r.Wr - 4, dz, ax - s * 0.6, r.Wr - 5.5, dz + 1, 0xf0ece4);
  }
}

// the tail of lavender-silver plates: down from the small of the back to the floor, curling round, six spikes at its tip
function plateTail(M, r) {
  const hips = M.parts.hips.grid, y0 = r.Wt - 3, zb = (backZ(hips, 0, y0) ?? -4) - 0.5;
  const t = M.part('tail', 'hips', [0, y0, zb]);
  const pts = path([[0, y0, zb], [0, y0 - 6, zb - 6], [2, y0 - 18, zb - 13], [6, 9, zb - 22], [10, 5, zb - 32], [13, 7, zb - 40]]);
  for (const p of pts) {
    const rr = 2.3 - p.k * 1.15, rim = p.s % 3.2 < 0.9, R = rr + (rim ? 0.35 : 0);
    t.ell(p.x, p.y, p.z, R, R, R, (x, y, z) => (y > p.y + rr * 0.45 ? D.tailL : y < p.y - rr * 0.5 ? D.tailD : rim ? D.tailL : D.tail));
  }
  const e = pts[pts.length - 1], f = pts[pts.length - 4], d = norm([e.x - f.x, e.y - f.y, e.z - f.z]), [u, v] = basis(d);
  t.ell(e.x, e.y, e.z, 1.6, 1.6, 1.6, D.tail);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * TAU + 0.3, dir = norm([0, 1, 2].map((i) => u[i] * Math.cos(a) + v[i] * Math.sin(a) + d[i] * 0.55));
    spike(t, [e.x, e.y, e.z], dir, 6, 1.0, D.tailL, D.tailD);
  }
  spike(t, [e.x, e.y, e.z], d, 5, 0.9, D.tailL, D.tailD);
  return 'tail';
}

// membranous wings, bat-like: a green arm up to a clawed hand above his head, four long fingers down to the tips,
// the skin between them scalloped, brown by the body and fading to pale parchment at the edges
function batWings(M, r, f) {
  const tor = M.parts.torso.grid, top = r.topRow, zb = (backZ(tor, 0, top - 4) ?? -3) - 1, out = [];
  const MEM_IN = 0x7a5a48, MEM_MID = 0xb8a088, MEM_OUT = 0xece2cc, MEM_D = 0xd2c2a2, BONE = 0x5a7a4a, CLAW = 0xf0ece4;
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', w = M.part('wing' + n, 'torso', [s * 2, top - 4, zb]);
    const Wp = [13 * f, top + 15 * f], sh = [2, top - 3];
    const tips = [[28, 4], [30, -12], [24, -28], [12, -34], [3, -16]].map(([x, y]) => [x * f, top + y * f]);
    const ring = [...tips, sh].map((p) => ({ a: Math.atan2(p[1] - Wp[1], p[0] - Wp[0]), l: Math.hypot(p[1] - Wp[1], p[0] - Wp[0]) }));
    const zAt = (X) => Math.round(zb - 1 - (X / (34 * f)) * 3);
    const MEM = (X, y) => { const k = Math.hypot(X - 2, (y - top) * 0.5) / (30 * f); return k < 0.3 ? MEM_IN : k < 0.55 ? (H(X, y, 1) < 0.5 ? MEM_IN : MEM_MID) : k < 0.75 ? MEM_MID : MEM_OUT; };
    for (let X = 2; X <= 34 * f; X++) for (let y = Math.floor(top - 40 * f); y <= Math.ceil(top + 18 * f); y++) {
      const a = Math.atan2(y - Wp[1], X - Wp[0]), d = Math.hypot(y - Wp[1], X - Wp[0]);
      let inside = false, edge = false;
      for (let i = 0; i < ring.length - 1; i++) {
        const A = ring[i], Bq = ring[i + 1];
        if (a > A.a || a < Bq.a) continue;
        const u = (A.a - a) / (A.a - Bq.a), sc = i < 3 ? 0.22 : i === 3 ? 0.12 : 0;
        const R = A.l + (Bq.l - A.l) * u - sc * Math.min(A.l, Bq.l) * Math.sin(u * Math.PI);
        inside = d <= R; edge = d > R - 1.2; break;
      }
      if (inside) w.set(s * X, y, zAt(X), edge ? MEM_D : MEM(X, y));
    }
    const bone = (p, q, rad) => w.line(s * p[0], p[1], zAt(p[0]), s * q[0], q[1], zAt(q[0]), BONE, rad);
    bone(sh, Wp, 1.0);
    for (const tp of tips.slice(0, 4)) bone(Wp, tp, 0.5);
    // the hand at the wrist: a green knuckle, three great white claws curling up
    const wz = zAt(Wp[0]);
    w.ell(s * Wp[0], Wp[1], wz, 1.8, 1.8, 1.8, BONE);
    for (const [dx, dz] of [[-1.5, 1], [0, 0], [1.5, -1]]) {
      const base = [s * (Wp[0] + dx), Wp[1] + 1.5, wz + dz];
      w.line(...base, s * (Wp[0] + dx * 1.3), Wp[1] + 4, wz + dz + 1, BONE, 0.7);
      spike(w, [s * (Wp[0] + dx * 1.3), Wp[1] + 4, wz + dz + 1], norm([s * dx * 0.2, 0.6, 0.8]), 4, 0.8, CLAW);
    }
    out.push('wing' + n);
  }
  return out;
}

// ================================================================================================ Cocytus
const C = { ice: 0x9fd8d8, mid: 0x6fb8c0, dark: 0x3f8a96, deep: 0x24515c, hi: 0xe6fbfb, black: 0x161a20, joint: 0x262c34, gem: 0x2f6cff, gemL: 0x6a9aff, eye: 0x3aa8ff, crystal: 0xd4f6ff, crystal2: 0xa8e4f4 };
const cocytusLook = () => ({ big: true, bald: true, skin: C.ice, hair: C.ice, eye: C.eye, shirt: C.ice, legs: C.mid, tunic: false, belt: C.black, gloves: C.dark, boots: C.mid, shoes: C.dark });
// carapace: a few plates darker, a few points glittering with frost
const cara = (c, x, y, z) => { const h = H(x, y, z); return h < 0.004 ? glow(0xe0faff) : h < 0.12 ? shade(c, 0.9) : c; };

function cocytus(M, r) {
  const P = M.parts, tor = P.torso.grid, hips = P.hips.grid, b = r.b, { B, Wt, Hp, K, Sh, E, Wr } = r, top = r.topRow;
  // ---------------------------------------------------------------- the thorax: a narrow black waist, a ribbed chest
  carve(tor, (x, y) => y <= Wt + 2 && Math.abs(x) > 4);
  repaint(tor, (x, y, z) => {
    const ax = Math.abs(x), front = z >= 1 && z === frontZ(tor, x, y), back = z <= -1 && z === backZ(tor, x, y);
    if (y <= Wt + 3) return (y - Wt) & 1 ? C.black : C.joint;
    if (front) { if (ax <= 1 && y < top - 2) return C.hi; return (top - y) % 3 === 0 ? C.dark : cara(y > top - 6 ? tint(C.ice, 0.3) : C.ice, x, y, z); }
    if (back) return ax === 0 ? C.hi : y % 3 === 0 ? C.dark : cara(C.mid, x, y, z);
    return cara(C.mid, x, y, z);
  });
  // the blue gems down the breastbone: one large, two small
  const g1 = top - 7, z1 = frontZ(tor, 0, g1);
  if (z1 != null) {
    for (let a = 0; a < 16; a++) { const t = (a / 16) * TAU; tor.set(Math.round(Math.cos(t) * 2.4), Math.round(g1 + Math.sin(t) * 2.4), z1 + 1, C.hi); }
    tor.ell(0, g1, z1 + 1, 1.5, 1.5, 0.8, (x, y) => ((x + y) & 1 ? glow(C.gem) : glow(C.gemL)));
  }
  for (const y of [top - 11, top - 14]) { const z = frontZ(tor, 0, y); if (z != null) { tor.set(0, y, z + 1, glow(C.gem)); tor.set(0, y + 1, z + 1, glow(C.gemL)); tor.set(-1, y, z + 1, C.hi); tor.set(1, y, z + 1, C.hi); } }
  // a ridge of carapace behind the neck, the head set low into it
  tor.ell(0, top + 1.5, -1.8, 5.5, 2.4, 3.6, (x, y, z) => (y > top + 2.5 ? cara(C.ice, x, y, z) : cara(C.mid, x, y, z)));
  // two great ice crystals rising from the back
  for (const s of [1, -1]) {
    const zb = backZ(tor, s * 3, top - 3) ?? -4, a = [s * 3, top - 4, zb + 0.5], tip = [s * 9, top + 19, zb - 7];
    const d = norm([tip[0] - a[0], tip[1] - a[1], tip[2] - a[2]]), len = Math.hypot(tip[0] - a[0], tip[1] - a[1], tip[2] - a[2]), [u, v] = basis(d);
    for (let t = 0; t <= len; t += 0.5) {
      const k = t / len, R = k < 0.25 ? 2 + k * 3 : 2.75 * (1 - (k - 0.25) / 0.75) + 0.2;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        if (Math.max(Math.abs(i), Math.abs(i * 0.5 + j * 0.866), Math.abs(i * 0.5 - j * 0.866)) > R) continue;
        const q = [0, 1, 2].map((m) => a[m] + d[m] * t + u[m] * i + v[m] * j), facet = Math.floor((Math.atan2(j, i) + Math.PI) / (TAU / 6)) & 1;
        tor.set(...q, H(Math.round(q[0]), Math.round(q[1]), Math.round(q[2])) < 0.05 ? glow(0xeaffff) : facet ? C.crystal : C.crystal2);
      }
    }
  }
  // ---------------------------------------------------------------- the head: low, horned, three eyes, mandibles
  const hd = P.head.grid, hy = B + 2.5;
  carve(hd, () => true);
  hd.ell(0, hy + 1, 0, 4, 4.2, 5.2, (x, y, z) => cara(y > hy + 3 ? C.hi : C.ice, x, y, z));
  hd.ell(0, hy - 0.5, 3.5, 2.8, 3, 2.6, (x, y, z) => cara(C.mid, x, y, z));
  for (const s of [1, -1]) hd.ell(s * 3.6, hy, 1.5, 1.6, 2.4, 2.8, (x, y, z) => cara(C.ice, x, y, z));
  for (const ey of [hy + 2.5, hy + 0.5, hy - 1.5]) {
    const y = Math.round(ey), z = frontZ(hd, 0, y);
    if (z == null) continue;
    hd.set(0, y, z, glow(C.eye)); hd.set(-1, y, frontZ(hd, -1, y), glow(shade(C.eye, 0.7))); hd.set(1, y, frontZ(hd, 1, y), glow(shade(C.eye, 0.7)));
    hd.set(0, y + 1, z, C.deep);
  }
  for (const p of path([[0, hy + 4, 2], [0, hy + 8, -1], [0, hy + 11, -6], [0, hy + 12, -11]])) { const rr = 1.9 - p.k * 1.4; hd.ell(p.x, p.y, p.z, rr * 0.7, rr, rr, (x, y) => (y > p.y + rr * 0.3 ? C.hi : C.ice)); }
  for (const s of [1, -1]) for (const p of path([[s * 2.8, hy - 1, 4], [s * 4.2, hy - 2.5, 6], [s * 3.2, hy - 4.5, 8], [s * 1.2, hy - 5.5, 8.5]])) { const rr = 0.95 - p.k * 0.55; hd.ell(p.x, p.y, p.z, rr, rr, rr, p.k > 0.8 ? C.deep : C.hi); }
  // ---------------------------------------------------------------- the upper arms: banded, spiked elbows, claws
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, ax = s * r.armX;
    repaint(ua, (x, y, z) => (Math.round(y) % 3 === 0 ? C.dark : cara(C.ice, x, y, z)));
    repaint(fa, (x, y, z, v) => (v === C.dark || v === shade(C.dark, 0.85) ? null : Math.round(y) === Math.round(Wr + 0.5) ? C.black : x * s > r.armX && z > -1 ? cara(C.hi, x, y, z) : cara(C.mid, x, y, z)));
    fa.line(ax, E - 0.5, -2, ax + s * 0.6, E + 0.5, -6, C.hi, 0.6);
    for (const dz of [-1, 0, 1]) fa.line(ax - s * 0.5, Wr - 4, dz, ax - s * 0.5, Wr - 6.5, dz + 1.2, C.hi);
    // the layered pauldron
    for (let i = 0; i < 3; i++) {
      const zw = 4.6 + i * 0.7, xo = 5 + i * 1.2;
      for (let X = -2; X <= xo; X++) for (let z = -Math.ceil(zw); z <= Math.ceil(zw); z++) {
        if (Math.abs(z) > zw) continue;
        const y0 = Sh + 3.2 - i * 2.4 - Math.max(0, X) * 0.38 - (z / zw) ** 2 * 1.2, rim = X >= xo - 0.5 || Math.abs(z) >= zw - 0.6;
        ua.set(ax + s * X, y0, z, rim ? C.hi : cara(i & 1 ? C.mid : C.ice, X, Math.round(y0), z));
        ua.set(ax + s * X, y0 - 1, z, rim ? C.ice : C.dark);
      }
    }
  }
  // ---------------------------------------------------------------- the lower arms, from the waist; a katana in the right
  const extras = [];
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', px = s * (r.chestX + 0.5), py = Wt + 4;
    const g = M.part('arm2' + n, 'torso', [px, py, 0]), el = [s * 9.5, Wt - 2, 4.5], wr = [s * 9, Wt - 9, 8.5];
    g.ell(px, py, 0, 2.2, 2.2, 2.2, C.black);
    g.line(px, py, 0, ...el, (x, y, z) => cara(C.ice, x, y, z), 1.9);
    g.ell(...el, 1.9, 1.9, 1.9, C.black);
    g.line(...el, ...wr, (x, y, z) => cara(C.mid, x, y, z), 1.6);
    const fist = [wr[0], wr[1] - 1.5, wr[2]];
    g.ell(...fist, 1.8, 1.8, 1.8, C.dark);
    for (const dz of [-1, 0, 1]) g.line(fist[0] - s * 0.8, fist[1] - 1.5, fist[2] + dz, fist[0] - s * 0.8, fist[1] - 3.5, fist[2] + dz + 1.2, C.hi);
    if (s < 0) katana(g, fist, s);
    extras.push('arm2' + n);
  }
  // ---------------------------------------------------------------- the abdomen and its plates
  repaint(hips, (x, y, z) => cara(y >= Wt - 2 ? C.black : (Wt - y) % 3 === 0 ? C.dark : C.mid, x, y, z));
  const hb = Math.ceil(Hp + 0.5), plateBot = Hp - 8;
  for (let y = Math.floor(plateBot); y <= Wt - 1; y++) {
    const w = Math.floor(Math.max(0, (y - plateBot) * 0.42));
    for (let x = -w; x <= w; x++) {
      const zf = (frontZ(hips, x, Math.max(y, hb)) ?? b.dW + 1) + 1;
      hips.set(x, y, zf, Math.abs(x) === w || y === Math.floor(plateBot) ? C.hi : cara(C.ice, x, y, zf));
    }
  }
  for (const s of [1, -1]) for (let y = Hp - 5; y <= Wt - 1; y++) {
    const X = b.hipW + 1.2 + (Wt - 1 - y) * 0.16;
    for (let z = -4; z <= 4; z++) { hips.set(s * X, y, z, y <= Hp - 4.5 || Math.abs(z) === 4 ? C.hi : cara(C.ice, X, y, z)); hips.set(s * (X - 1), y, z, C.dark); }
  }
  // ---------------------------------------------------------------- the legs: plated, spiked, three-toed
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', cx = s * b.legX, th = P['thigh' + n].grid, sh = P['shin' + n].grid;
    repaint(th, (x, y, z) => (Math.round(y) % 4 === 0 ? C.dark : cara(z >= 1 ? C.ice : C.mid, x, y, z)));
    carve(sh, (x, y) => y <= 2);
    repaint(sh, (x, y, z) => (z >= 2 && Math.abs(x - cx) <= 1 ? cara(C.hi, x, y, z) : Math.round(y) % 4 === 0 ? C.dark : cara(C.mid, x, y, z)));
    sh.ell(cx, K - 0.5, 1.5, 1.8, 1.8, 1.8, (x, y, z) => cara(C.ice, x, y, z));
    sh.line(cx, K - 1, 2.5, cx, K + 3, 5.5, C.hi, 0.7);
    sh.line(cx, 6, -2, cx, 8, -6, C.hi, 0.5);
    sh.ell(cx, 2.5, 0, 2.2, 1.6, 2.2, C.black);
    for (const dx of [-1.6, 0, 1.6]) { sh.line(cx + dx, 1.5, 1, cx + dx * 1.6, 0.6, 6.5, C.dark, 0.85); sh.line(cx + dx * 1.6, 0.6, 6.5, cx + dx * 1.7, 0, 8.5, C.hi, 0.45); }
    sh.line(cx, 1.5, -1, cx, 0.6, -4.5, C.dark, 0.8); sh.set(cx, 0, -5.5, C.hi);
  }
  // ---------------------------------------------------------------- the tail: long, banded, thorned with ice
  const zb = (backZ(hips, 0, Math.round(Hp + 2)) ?? -5) - 0.5, y0 = Hp + 1.5;
  const tl = M.part('tail', 'hips', [0, y0, zb]);
  const pts = path([[0, y0, zb], [0, y0 - 7, zb - 8], [0, 7, zb - 22], [5, 4.4, zb - 40], [15, 4.4, zb - 55], [22, 5, zb - 69], [21, 10, zb - 80]]);
  for (const p of pts) {
    const rr = 3.4 - p.k * 2.4, band = p.s % 3.5 < 0.8, R = rr + (band ? 0.3 : 0);
    tl.ell(p.x, p.y, p.z, R, R, R, (x, y, z) => (band ? (y > p.y ? C.hi : C.ice) : y > p.y + rr * 0.5 ? cara(C.ice, x, y, z) : y < p.y - rr * 0.4 ? C.deep : C.mid));
  }
  for (let i = 14; i < pts.length - 6; i += 14) {
    const p = pts[i], rr = 3.4 - p.k * 2.4, len = 2.5 + (1 - p.k) * 3;
    spike(tl, [p.x, p.y + rr, p.z], norm([0, 1, -0.6]), len, 0.8, C.crystal, glow(0xeaffff));
    if ((i / 14) & 1) for (const sd of [1, -1]) spike(tl, [p.x + sd * rr, p.y + rr * 0.3, p.z], norm([sd, 0.7, -0.3]), len * 0.7, 0.6, C.crystal2, C.crystal);
  }
  const e = pts[pts.length - 1], f = pts[pts.length - 5];
  spike(tl, [e.x, e.y, e.z], norm([e.x - f.x, e.y - f.y, e.z - f.z]), 6, 1.1, C.crystal, glow(0xeaffff));
  extras.push('tail');
  return extras;
}
// a katana held in a fist, the blade forward and down, gently curved, a gold guard
function katana(g, h, s) {
  const d = norm([s * 0.15, -0.45, 0.88]), w = norm(cross(d, [1, 0, 0])), [u, v] = basis(d);
  const at = (t, off = 0) => [h[0] + d[0] * t + w[0] * off, h[1] + d[1] * t + w[1] * off, h[2] + d[2] * t + w[2] * off];
  for (let t = -7; t <= 2; t += 0.5) g.set(...at(t), Math.floor(t * 2) % 3 === 0 ? 0xe8e4dc : 0x1a1a22);
  g.set(...at(-7.5), 0xd4b040);
  for (let a = 0; a < 24; a++) for (const rr of [1, 1.7, 2.3]) { const th = (a / 24) * TAU; g.set(...[0, 1, 2].map((m) => h[m] + d[m] * 2.8 + (u[m] * Math.cos(th) + v[m] * Math.sin(th)) * rr), rr > 2 ? 0xa88420 : 0xd4b040); }
  for (let t = 3.5; t <= 36; t += 0.5) {
    const c = Math.pow((t - 3.5) / 32.5, 2) * 2;
    g.set(...at(t, c), 0xf2f6fa);
    if (t < 34) g.set(...at(t, c + 1), t < 5 ? 0xd4b040 : 0xa8b2bc);
  }
}

// ================================================================================================ Shalltear
const SG = {
  skin: 0xf6eeee, hair: 0xeae2ee, hairD: 0xc6bcd2, gown: 0x4a1c4e, gownD: 0x321238, gownL: 0x6c2e6c, bodice: 0x2a1230, bodiceL: 0x40204a,
  pink: 0xd0457a, pinkD: 0xa02c5a, pinkL: 0xf08ab0, white: 0xf4eef2, whiteD: 0xd4ccd8, sash: 0xb81e44, sashD: 0x7e1230, ribbon: 0xc01838, eye: 0xd0102a,
};
const shalltearLook = () => ({ fem: true, skin: SG.skin, hair: SG.hair, style: 'long', eye: SG.eye, dress: SG.gown, long: true, shirt: SG.bodice, legs: 0xf0e8ec, shoes: 0x1a1018, trim: SG.pink });

// her one long ponytail, from high on the left of her head, down past her waist
function ponytail(hd, r) {
  const { B, W, Z0 } = r;
  for (const p of path([[W - 1, B + r.HR - 2, Z0 + 1], [W + 3, B + r.HR - 4, Z0 - 3], [W + 5, B + 2, Z0 - 5], [W + 5, B - 12, Z0 - 6], [W + 5, B - 24, Z0 - 5], [W + 8, B - 30, Z0 - 7]])) {
    const rr = 2.3 * (1 - p.k) + 0.7;
    hd.ell(p.x, p.y, p.z, rr, rr * 0.9, rr * 0.8, (x, y, z) => ((x * 3 + z + 40) % 4 === 0 ? SG.hairD : SG.hair));
  }
}
// a frilled ring (a ruffle) round a grid at height y
function ruffle(g, y, rx, rzF, rzB, col, col2, n = 18) {
  for (let a = 0; a < 96; a++) {
    const th = (a / 96) * TAU, sc = Math.max(0, Math.sin(th * n)) * 0.7, x = Math.sin(th) * (rx + sc), z = Math.cos(th) * ((Math.cos(th) > 0 ? rzF : rzB) + sc);
    g.set(x, y, z, sc > 0.35 ? col : col2);
  }
}

function shalltearGown(M, r) {
  const P = M.parts, tor = P.torso.grid, hd = P.head.grid, sk = P.skirt.grid, b = r.b, { B, W, FZ, Z0, HR, Wt } = r, top = r.topRow;
  // ---------------------------------------------------------------- the ball gown's skirt
  carve(sk, () => true);
  const st = Wt - 1, span = st - 1;
  const R = (y) => { const t = (st - y) / span; if (t < 0.06) return b.hipW + 0.8 + (t / 0.06) * 2.6; if (t < 0.6) return 8 + 7.5 * Math.sin(((t - 0.06) / 0.54) * Math.PI / 2); return 15.5 - Math.pow((t - 0.6) / 0.4, 1.5) * 2.8; };
  const hemAt = (th) => 8 + 11 * Math.pow(Math.max(0, Math.cos(th)), 4);          // the overskirt is drawn up at the front
  for (let y = 1; y <= st; y++) {
    const rx = R(y), rz = rx * 0.9;
    for (let x = -Math.ceil(rx) - 2; x <= Math.ceil(rx) + 2; x++) for (let z = -Math.ceil(rz) - 2; z <= Math.ceil(rz) + 2; z++) {
      const th = Math.atan2(x, z), hem = hemAt(th), over = y >= hem;
      const frill = !over && y <= 7 ? 0.7 * Math.max(0, Math.sin(th * 22 + y)) : 0;
      const ex = rx + frill - (over ? 0 : 0.4), ez = rz + frill - (over ? 0 : 0.4);
      if ((x / (ex + 0.45)) ** 2 + (z / (ez + 0.45)) ** 2 > 1) continue;
      if (y < st && (x / (ex - 1.4)) ** 2 + (z / (ez - 1.4)) ** 2 < 1) continue;
      let c;
      if (over) {
        const f = Math.cos(th * 7 + 0.4);
        c = y <= hem + 1.2 ? (y <= hem + 0.5 ? SG.white : SG.whiteD) : Math.sin(th - 0.7) > 0.6 && y > 12 && y < 30 ? SG.gownL : f < -0.6 && y < 26 ? SG.gownD : H(x, y, z) < 0.08 ? shade(SG.gown, 0.92) : SG.gown;
      } else c = y <= 2 ? (Math.round((th * 22) / TAU) & 1 ? SG.white : SG.whiteD) : y <= 4 ? (frill > 0.3 ? SG.pinkL : SG.pink) : y <= 6 ? SG.white : y & 1 ? SG.white : SG.whiteD;
      sk.set(x, y, z, c);
    }
  }
  // the crimson sash tied in a great bow on her left hip, its ends hanging down the skirt
  const ky = Wt - 4, kth = 1.0, kr = R(ky) + 0.8, kx = Math.sin(kth) * kr, kz = Math.cos(kth) * kr * 0.9;
  const nrm = norm([Math.sin(kth), 0, Math.cos(kth)]), tan = [nrm[2], 0, -nrm[0]];
  for (const [side, up] of [[1, 1], [-1, 1], [1, -0.4]]) {
    for (let a = 0; a < 40; a++) {
      const t = (a / 40) * TAU, lx = 2.6 + Math.cos(t) * 2.6, ly = Math.sin(t) * 1.9 * up + up * 1.2;
      const q = [kx + tan[0] * lx * side + nrm[0] * (1 + Math.sin(t) * 0.5), ky + ly, kz + tan[2] * lx * side + nrm[2] * (1 + Math.sin(t) * 0.5)];
      sk.ell(...q, 0.7, 0.7, 0.7, Math.sin(t) > 0.3 ? SG.sash : SG.sashD);
    }
  }
  for (const [th0, len, w] of [[0.85, 24, 1.6], [1.18, 20, 1.3]]) for (let i = 0; i <= len; i++) {
    const y = ky - 1 - i, th = th0 + Math.sin(i * 0.25) * 0.05, rr = R(Math.max(1, y)) + 0.8;
    for (let j = -w; j <= w; j += 0.5) { const t2 = th + j / rr; sk.set(Math.sin(t2) * rr, y, Math.cos(t2) * (rr - 0.8) * 0.9 + 0.8 * Math.cos(t2), Math.abs(j) >= w - 0.3 || i % 6 === 0 ? SG.sashD : SG.sash); }
  }
  sk.ell(kx + nrm[0], ky, kz + nrm[2], 1.4, 1.7, 1.2, SG.sashD);
  // ---------------------------------------------------------------- the bodice, the frilled waist, the capelet
  repaint(tor, (x, y, z) => { const ax = Math.abs(x), front = z >= 1 && z === frontZ(tor, x, y); if (front && (ax === 0 || ax === 3)) return SG.bodiceL; return H(x, y, z) < 0.1 ? shade(SG.bodice, 0.86) : SG.bodice; });
  const w0 = rowSize(tor, Wt + 1);
  ruffle(tor, Wt + 1, w0.rx + 1.2, w0.zf + 1.2, -w0.zb + 1.2, SG.pink, SG.pinkD);
  ruffle(tor, Wt, w0.rx + 1.8, w0.zf + 1.8, -w0.zb + 1.8, SG.bodiceL, SG.bodice, 14);
  ruffle(sk, Wt - 1, w0.rx + 2.3, w0.zf + 2.3, -w0.zb + 2.3, SG.pink, SG.pinkD, 16);
  for (let y = top - 6; y <= top + 1; y++) {
    const d = top + 1 - y, rx = 5 + d * 1.0, rzF = 3.4 + d * 0.45, rzB = 3.6 + d * 0.5;
    for (let a = 0; a < 110; a++) {
      const th = (a / 110) * TAU, hemRow = y <= top - 5;
      if (y === top - 6 && Math.sin(th * 18) < 0) continue;
      const x = Math.sin(th) * rx, z = Math.cos(th) * (Math.cos(th) > 0 ? rzF : rzB);
      tor.set(x, y, z, hemRow ? (Math.sin(th * 18) > 0.4 ? SG.pinkL : SG.pink) : y === top - 4 ? SG.pinkD : H(Math.round(x), y, Math.round(z)) < 0.1 ? SG.bodice : SG.bodiceL);
    }
  }
  // pink frills at the cuffs
  const cy = Math.round(r.Wr + 0.5);
  for (const s of [1, -1]) {
    const fa = P[s > 0 ? 'fArmL' : 'fArmR'].grid, ax = s * r.armX;
    for (let a = 0; a < 22; a++) { const th = (a / 22) * TAU, rr = b.foR + 1.1 + (a & 1) * 0.4; fa.set(ax + Math.sin(th) * rr, cy, Math.cos(th) * rr, a & 1 ? SG.pink : SG.pinkD); fa.set(ax + Math.sin(th) * (rr - 0.6), cy + 1, Math.cos(th) * (rr - 0.6), SG.pink); }
  }
  // ---------------------------------------------------------------- the head: a high collar and ribbon, bonnet, bow
  repaint(hd, (x, y) => (y < B - 0.5 ? SG.bodice : null));
  for (const [x, y, c] of [[0, B - 1, SG.sashD], [-1, B - 1, SG.ribbon], [1, B - 1, SG.ribbon], [-2, B - 1, SG.ribbon], [2, B - 1, SG.ribbon], [-1, B - 2, SG.ribbon], [1, B - 2, SG.ribbon]]) hd.set(x, y, 2, c);
  for (const [x, dy] of [[-1, 0], [1, 1], [-1, 2], [1, 3]]) { const y = top - dy, z = frontZ(tor, x, y); if (z != null) tor.set(x, y, z + 1, SG.ribbon); }
  hd.set(-1, B + 1, FZ, 0xffffff);                                                              // a fang
  // the bonnet over the back of her head, its edge a pink frill round her face
  const ex = W + 2.3, ey = HR * 0.5 + 1.2, ez = (FZ - Z0) / 2 + 2.2, cyy = B + HR * 0.6, czz = r.hcz - 0.4;
  for (let x = -W - 4; x <= W + 4; x++) for (let y = B + 3; y <= B + HR + 5; y++) for (let z = Z0 - 5; z <= FZ - 3; z++) {
    const q = (x / ex) ** 2 + ((y - cyy) / ey) ** 2 + ((z - czz) / ez) ** 2;
    if (q > 1 || (q < 0.74 && hd.get(x, y, z) < 0)) continue;
    if (q < 0.74) continue;
    hd.set(x, y, z, z >= FZ - 4 ? ((x + y) & 1 ? SG.pink : SG.pinkD) : H(x, y, z) < 0.1 ? shade(SG.bodice, 0.8) : SG.bodiceL);
  }
  // the great bow on top, striped magenta and purple
  const by = B + HR + 3.5, bz = czz - 1.5, STRIPE = [SG.pink, SG.pink, 0x2a1030, SG.pinkL, 0x2a1030];
  for (const s of [1, -1]) hd.ell(s * 5.8, by + 1.4, bz, 4.8, 3.5, 2.5, (x, y) => (Math.abs(x) >= 9.6 ? 0x2a1030 : STRIPE[((Math.round(y) % 5) + 5) % 5]));
  hd.ell(0, by + 0.4, bz, 1.6, 2.2, 2.2, SG.pinkD);
  // the hair: one long ponytail on the left, a long lock down each side of her face
  ponytail(hd, r);
  for (const s of [1, -1]) for (const p of path([[s * (W + 1), B + 4, 2], [s * (W + 1.5), B - 2, 4], [s * (W + 0.3), B - 8, 7]])) hd.ell(p.x, p.y, p.z, 0.7, 0.7, 0.7, SG.hair);
  return [];
}
// her parasol, open: a black canopy of eight scalloped panels on black ribs, edged with a crimson frill, a gold
// finial and gold rib tips; a black shaft with a crook below the fist. Held like a staff (the fist kept upright), it
// runs up, back and out from her right hand so the canopy rides over her shoulder behind her head.
export const PARASOL = { lean: [-0.3, 1, -0.42], shaft: 33, radius: 13 };
function parasolGrid() {
  const g = new VX.Grid(); g.jit = 0.02;
  const BLACK = 0x18121c, BLACK2 = 0x2a1e30, RIB = 0x0a070c, RED = 0xb01830, REDL = 0xd8406a, GOLD = 0xd4a82a, GOLDL = 0xf8e070;
  const d = norm(PARASOL.lean), [u, v] = basis(d), L = PARASOL.shaft, Rc = PARASOL.radius;
  const at = (t, a = 0, b = 0) => [0, 1, 2].map((m) => d[m] * t + u[m] * a + v[m] * b);
  for (let t = -4; t <= L; t += 0.4) g.set(...at(t), BLACK);
  for (let k = 0; k <= 10; k++) { const th = (k / 10) * Math.PI; g.set(...at(-4 - Math.sin(th) * 2.2, (1 - Math.cos(th)) * 1.5), k === 10 ? GOLD : BLACK); }
  // the canopy: a shallow dome, the panels sagging a little between the ribs
  const drop = (rho, th) => 4.2 * (rho / Rc) ** 1.6 + (1 - Math.abs(Math.cos(4 * th))) * 0.9 * (rho / Rc);
  for (let rho = 0; rho <= Rc + 0.9; rho += 0.33) {
    const n = Math.max(8, Math.ceil((TAU * rho) / 0.33));
    for (let k = 0; k < n; k++) {
      const th = (k / n) * TAU, edge = Rc * (0.92 + 0.08 * Math.abs(Math.cos(4 * th)));
      if (rho > edge + 0.9) continue;
      const frill = rho > edge - 1.1, ruf = frill ? 0.5 * Math.sin(th * 46) : 0;
      const p = at(L - drop(Math.min(rho, edge), th) - ruf, rho * Math.cos(th), rho * Math.sin(th));
      g.set(...p, frill ? (Math.sin(th * 46) > 0 ? REDL : RED) : Math.abs(Math.sin(4 * th)) < 0.07 * (Rc / Math.max(rho, 1)) ? RIB : Math.floor((th * 8) / TAU + 0.5) & 1 ? BLACK : BLACK2);
    }
  }
  // a gold tip at each rib's end, a gold finial on top
  for (let k = 0; k < 8; k++) { const th = (k / 8) * TAU, p = at(L - drop(Rc, th) - 0.6, (Rc + 0.6) * Math.cos(th), (Rc + 0.6) * Math.sin(th)); g.set(...p, GOLD); }
  for (let t = L; t <= L + 3; t += 0.4) g.set(...at(t), t > L + 2.4 ? GOLDL : GOLD);
  return g;
}

// ------------------------------------------------------------------------------------ her Valkyrie armour
const SA = { red: 0xc41c3c, redL: 0xf0607e, redD: 0x861024, redS: 0x3e0812, maroon: 0x5a1226, maroonD: 0x3a0a18, wing: 0xf2eef8, wingD: 0xcfc4e0, wingS: 0xa898c4, hose: 0x2a8a9c, hoseD: 0x185a6a };
const armourLook = () => ({ fem: true, skin: SG.skin, hair: SG.hair, style: 'long', eye: SG.eye, dress: SA.maroon, long: true, shirt: SA.red, legs: SA.redS, gloves: SA.red, shoes: SA.redD, boots: SA.redD, trim: SA.redD });

function shalltearArmour(M, r) {
  const P = M.parts, tor = P.torso.grid, hd = P.head.grid, sk = P.skirt.grid, b = r.b, { B, W, FZ, Z0, HR, Wt, Hp, K, Sh, E, Wr } = r, top = r.topRow;
  // ---------------------------------------------------------------- the breastplate
  repaint(tor, (x, y, z) => {
    const ax = Math.abs(x), front = z >= 1 && z === frontZ(tor, x, y), back = z <= -1 && z === backZ(tor, x, y), vy = Wt + 1 + ax * 1.6;
    if (front) {
      if (ax <= 1 && y < top - 1) return y === Math.round(vy) ? SA.redS : SA.redL;
      if (Math.abs(y - vy) < 0.6) return SA.redS;
      if (y >= top - 5 && y <= top - 3) return ax >= 3 ? SA.redL : SA.red;
      return (y - Wt) % 4 === 0 && y < vy ? SA.redD : SA.red;
    }
    if (back) return ax === 0 ? SA.redL : y % 4 === 0 ? SA.redS : SA.redD;
    return y % 4 === 0 ? SA.redS : SA.redD;
  });
  const oz = frontZ(tor, 3, top - 6);
  if (oz != null) { tor.set(3, top - 6, oz + 1, glow(0xc070e0)); tor.set(3, top - 5, oz + 1, glow(0xe0a0ff)); }
  // the gorget, standing up round her neck to the jaw
  for (let y = B - 2; y <= B + 1; y++) for (let a = 0; a < 40; a++) {
    const th = (a / 40) * TAU, x = Math.sin(th) * 4.6, z = Math.cos(th) * 3.8 + 0.5;
    if (hd.get(x, y, z) >= 0) continue;
    hd.set(x, y, z, y === B + 1 ? SA.redL : a % 5 === 0 ? SA.redS : SA.red);
  }
  // ---------------------------------------------------------------- the helm
  const ex = W + 2.4, ey = HR * 0.5 + 2.2, ez = (FZ - Z0) / 2 + 2.4, cy = B + HR * 0.6, cz = r.hcz;
  for (let x = -W - 4; x <= W + 4; x++) for (let y = B + 1; y <= B + HR + 6; y++) for (let z = Z0 - 5; z <= FZ + 3; z++) {
    const q = (x / ex) ** 2 + ((y - cy) / ey) ** 2 + ((z - cz) / ez) ** 2;
    if (q > 1 || q < 0.72) continue;
    if (z > FZ - 3 && y < B + 9) continue;
    const slot = Math.abs(x) >= W + 1 && (y === B + 4 || y === B + 5) && z >= -1 && z <= 2;
    hd.set(x, y, z, slot ? SA.redS : x === 0 && y > cy ? SA.redL : y <= B + 2 ? SA.redD : H(x, y, z) < 0.08 ? SA.redD : SA.red);
  }
  // its brow comes down to a point over her nose; a dark edge under the brow
  for (let x = -W; x <= W; x++) { const z = frontZ(hd, x, B + 9); if (z != null && z > FZ - 2) hd.set(x, B + 9, z, SA.redD); }
  for (let y = B + 6; y <= B + 9; y++) for (let x = -1; x <= 1; x++) if (Math.abs(x) <= (y - B - 5) * 0.5 + 0.2) hd.set(x, y, FZ + 1, x === 0 ? SA.redL : SA.red);
  // small white wings at its sides
  for (const s of [1, -1]) for (const [dx, dy, dz] of [[3, 7, -3], [4, 5, -5], [4, 3, -7]]) hd.line(s * (W + 1), B + HR, -1, s * (W + dx), B + HR + dy, dz, (x, y) => (y > B + HR + 4 ? SA.wingD : SA.wing), 0.6);
  // silver strands over her face, the ponytail out behind
  hd.line(0, B + 8, FZ + 1, -1, B + 4, FZ + 1, SG.hair); hd.line(5, B + 8, FZ + 1, 6, B + 3, FZ + 1, SG.hair);
  hd.set(-1, B + 1, FZ, 0xffffff);
  ponytail(hd, r);
  // ---------------------------------------------------------------- arms: round pauldrons, segmented, clawed
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, ax = s * r.armX;
    repaint(ua, (x, y) => (Math.round(y) % 3 === 0 ? SA.redS : SA.red));
    repaint(fa, (x, y, z, v) => (v === SA.red || v === shade(SA.red, 0.85) ? null : SA.redS));
    for (let y = Math.round(Wr + 1); y <= E - 1; y++) fa.disc(ax, 0, b.foR + 0.7 + (y <= Wr + 2 ? 0.4 : 0), y, y, y % 3 === 0 ? SA.redS : y % 3 === 1 ? SA.redL : SA.red);
    for (const dz of [-1, 0, 1]) fa.line(ax - s * 0.5, Wr - 4, dz, ax - s * 0.5, Wr - 6, dz + 1, SA.redL);
    ua.ell(ax + s * 0.8, Sh + 0.6, 0, 3.6, 3.0, 3.8, (x, y, z) => (y > Sh + 2.2 && z > -1 ? SA.redL : y < Sh - 1.6 ? SA.redD : SA.red));
    for (const [dy, rr] of [[-3, 3.3], [-5, 3.0]]) for (let a = 0; a < 40; a++) { const th = (a / 40) * TAU; ua.set(ax + s * 0.6 + Math.sin(th) * rr, Sh + dy, Math.cos(th) * rr, SA.red); ua.set(ax + s * 0.6 + Math.sin(th) * (rr - 0.3), Sh + dy - 1, Math.cos(th) * (rr - 0.3), SA.redS); }
    spike(ua, [ax + s * 3.2, Sh - 1, 0], norm([s * 0.6, -0.8, 0]), 6, 1.2, SA.red, SA.redL);
  }
  // ---------------------------------------------------------------- the long armoured skirt, open at the front
  carve(sk, () => true);
  const st = Wt - 1, hemY = 9, R = (y) => b.hipW + 1 + 8.5 * Math.pow(Math.sin(((st - y) / (st - hemY)) * Math.PI / 2), 0.9);
  for (let y = hemY; y <= st; y++) {
    const rx = R(y), rz = rx * 0.92, op = 0.55 * Math.max(0, 1 - (y - hemY) / 14);
    for (let x = -Math.ceil(rx) - 1; x <= Math.ceil(rx) + 1; x++) for (let z = -Math.ceil(rz) - 1; z <= Math.ceil(rz) + 1; z++) {
      const q = (x / (rx + 0.45)) ** 2 + (z / (rz + 0.45)) ** 2, th = Math.atan2(x, z);
      if (q > 1 || Math.abs(th) < op) continue;
      const outer = (x / (rx - 0.6)) ** 2 + (z / (rz - 0.6)) ** 2 >= 1, lining = (x / (rx - 1.6)) ** 2 + (z / (rz - 1.6)) ** 2 >= 1;
      if (!outer && !lining && y < st) continue;
      const base = (st - y) / (st - hemY) > 0.35 ? SA.redD : SA.red, pleat = Math.abs((((th / 0.3) % 1) + 1) % 1 - 0.5) < 0.12;
      sk.set(x, y, z, y === hemY ? SA.maroonD : !outer ? SA.maroon : pleat ? shade(base, 0.8) : base);
    }
  }
  // plates over it: a long point down the front, tassets at the sides and back
  for (const [th0, drop] of [[0, 15], [1.15, 9], [-1.15, 9], [2.4, 7], [-2.4, 7]]) {
    const yb = Hp - drop;
    for (let y = Math.floor(yb); y <= st; y++) {
      const w = 2.6 * (y - yb) / (st - yb) + 0.4, rr = R(Math.max(y, hemY)) + 1;
      for (let j = -w; j <= w; j += 0.25) for (const dr of [0, -0.6]) { const t2 = th0 + j / rr; sk.set(Math.sin(t2) * (rr + dr), y, Math.cos(t2) * (rr + dr) * 0.92, Math.abs(j) >= w - 0.5 ? SA.redL : y === Math.floor(yb) ? SA.redD : SA.red); }
    }
  }
  // ---------------------------------------------------------------- greaves with pointed knee guards
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', cx = s * b.legX, sh = P['shin' + n].grid;
    repaint(P['thigh' + n].grid, (x, y, z) => (z >= 1 ? SA.red : SA.redS));
    repaint(sh, (x, y, z) => (y <= 2 ? null : z >= 2 && Math.abs(x - cx) <= 0.5 ? SA.redL : z < -1 ? SA.redD : SA.red));
    sh.ell(cx, K, 2, 1.8, 2, 1.4, SA.red);
    spike(sh, [cx, K - 1, 2.6], norm([0, 1, 0.12]), 6, 1.1, SA.red, SA.redL);
    for (const sd of [1, -1]) spike(sh, [cx + sd * 1.8, 8, 0], norm([sd * 0.4, 1, 0]), 5, 0.6, SA.red, SA.redL);
    sh.set(cx, 1, 6, SA.redD); sh.set(cx, 1, 7, SA.redL);
  }
  // ---------------------------------------------------------------- white wings; a teal hose looping from her back
  const extras = featherWings(M, r, 1, SA.wing, SA.wingD, SA.wingS);
  const zb = (backZ(tor, 0, top - 6) ?? -3) - 1;
  for (const p of path([[-2, top - 6, zb], [-6, top + 4, zb - 6], [-13, top + 10, zb - 9], [-19, top + 4, zb - 8], [-18, Wt - 4, zb - 5], [-13, Hp - 8, zb - 3]])) tor.ell(p.x, p.y, p.z, 0.9, 0.9, 0.9, Math.floor(p.s / 1.5) & 1 ? SA.hose : SA.hoseD);
  return extras;
}
// feathered wings: the leading edge rises from the shoulder blade to the wrist and falls to the tip; feathers hang
// from it in a sheet, short coverts inside, long primaries at the tip leaning out
function featherWings(M, r, f, col, colD, colS) {
  const tor = M.parts.torso.grid, top = r.topRow, zb = (backZ(tor, 0, top - 4) ?? -3) - 1, out = [];
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', w = M.part('wing' + n, 'torso', [s * 2, top - 4, zb]);
    const edge = path([[2, top - 4, 0], [9 * f, top + 9 * f, 0], [15 * f, top + 13 * f, 0], [27 * f, top + 6 * f, 0]]);
    for (const p of edge) {
      const k = p.k, fi = Math.floor(p.s / 2.2), len = (6 + 22 * Math.pow(k, 1.3)) * f - (fi & 1 ? 1.5 : 0), lean = k > 0.55 ? (k - 0.55) * 0.9 : -0.05, zz = zb - 1 - k * 3;
      for (let j = 0; j <= len; j++) {
        const c = j > len - 2 ? colS : p.s % 2.2 < 0.5 && j > len * 0.35 ? colD : j < len * 0.3 ? col : H(fi, j, 7) < 0.15 ? colD : col;
        w.set(s * (p.x + lean * j), p.y - j, Math.round(zz - (j > len * 0.5 ? 1 : 0)), c);
      }
      w.ell(s * p.x, p.y, zz, 0.9, 0.9, 0.9, col);
    }
    out.push('wing' + n);
  }
  return out;
}
// the Spuit Lance: a long dark lance, a violet orb glowing in a cage above the grip, a long jagged blade
function spuitGrid() {
  const g = new VX.Grid(); g.jit = 0.02;
  const NAVY = 0x2a3448, NAVY2 = 0x3a4a64, STEEL = 0x8a9ab4, EDGE = 0xd0dcec, VIO = 0xb070e8;
  g.box(0, 0, -28, 0, 0, 52, (x, y, z) => (z % 9 === 0 ? NAVY2 : NAVY));
  for (let z = -4; z <= 4; z++) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, 0x1a1e28);
  g.ell(0, 0, -29, 1.2, 1.2, 1.6, STEEL);
  g.ell(0, 0, 10, 3, 3, 3, (x, y, z) => ((x + y + z) & 1 ? glow(VIO) : glow(0xd8b0ff)));
  for (const [x, y] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) g.line(x * 0.4, y * 0.4, 5, x, y, 10, NAVY2, 0.5), g.line(x, y, 10, x * 0.4, y * 0.4, 15, NAVY2, 0.5);
  for (let z = 15; z <= 19; z++) g.disc(0, 0, z === 17 ? 1.8 : 1.3, 0, 0, NAVY2), g.box(-1, -1, z, 1, 1, z, z === 17 ? STEEL : NAVY2);
  for (let z = 52; z <= 84; z++) {
    const t = (z - 52) / 32, w = Math.round(3.5 * (1 - t) + (z % 5 === 0 && t < 0.8 ? 1 : 0));
    for (let y = -w; y <= w; y++) g.set(0, y, z, Math.abs(y) === w ? EDGE : y === 0 && z < 78 ? glow(0xc080ff) : STEEL);
    if (t < 0.5) { g.set(1, 0, z, STEEL); g.set(-1, 0, z, STEEL); }
  }
  g.box(-1, -4, 50, 1, 4, 52, NAVY2);
  return g;
}

// ------------------------------------------------------------------------------------ the True Vampire
const TV = { skin: 0xe2d8ee, skinD: 0xb6a8cc, hair: 0xc8b8e2, hairD: 0x9a88bc, hairL: 0xe8def6, rag: 0x2c1a36, ragD: 0x1a0e22, ragL: 0x4a2c58, lip: 0xa0404e, maw: 0x1a060c, tooth: 0xf6f2f4, tongue: 0xc8463c, tongueD: 0x9a2e2a, claw: 0xf4f0f8, flame: 0xd81818, flameL: 0xff5040 };
const trueLook = () => ({ fem: true, skin: TV.skin, hair: TV.hair, style: 'long', ears: 'long', eye: 0xff2020, dress: TV.rag, shirt: TV.rag, legs: TV.skin, shoes: TV.skin, boots: TV.skin, trim: TV.ragD });

function shalltearTrue(M, r) {
  const P = M.parts, tor = P.torso.grid, hd = P.head.grid, b = r.b, { B, W, FZ, Z0, HR, Wt, Hp, K, E, Wr } = r, top = r.topRow;
  // ---------------------------------------------------------------- the face: a lamprey's mouth, eyes of red light
  const mc = B + 3.5;
  carve(hd, (x, y, z) => y >= B - 1 && y <= B + 8 && z >= FZ - 1 && Math.hypot(x, y - mc) <= 3.2);
  repaint(hd, (x, y, z) => (z >= FZ - 1 && y >= B && y <= B + 11 && hd.get(x, y, z + 1) < 0 ? (y === B + 7 && Math.abs(x) >= 2 && Math.abs(x) <= 5 ? TV.skinD : TV.skin) : null));
  for (let x = -5; x <= 5; x++) for (let y = B - 1; y <= B + 8; y++) {
    const d = Math.hypot(x, y - mc);
    if (d > 4.3) continue;
    if (d > 3.1) { hd.set(x, y, FZ, TV.lip); hd.set(x, y, FZ + 1, d > 3.8 ? shade(TV.lip, 0.8) : TV.lip); }
    else hd.set(x, y, FZ - 2, TV.maw);
  }
  for (let a = 0; a < 14; a++) { const t = (a / 14) * TAU; hd.set(Math.cos(t) * 2.7, mc + Math.sin(t) * 2.7, FZ, TV.tooth); hd.set(Math.cos(t + 0.2) * 1.7, mc + Math.sin(t + 0.2) * 1.7, FZ - 1, TV.tooth); }
  for (const s of [1, -1]) {
    for (let x = 2; x <= 4; x++) for (let y = B + 8; y <= B + 10; y++) hd.set(s * x, y, FZ, 0x3a2848);
    hd.set(s * 3, B + 9, FZ, glow(0xff2a1a)); hd.set(s * 3, B + 10, FZ, glow(0xff6a4a)); hd.set(s * 2, B + 9, FZ, glow(0xc01010)); hd.set(s * 4, B + 9, FZ, glow(0xc01010));
  }
  for (const p of path([[0, mc, FZ - 1], [0, mc - 0.5, FZ + 3], [1, B - 5, FZ + 6], [0.5, B - 13, FZ + 6], [-1, B - 21, FZ + 4], [0, B - 26, FZ + 5]])) {
    const rr = 1.35 - p.k * 0.75;
    hd.ell(p.x, p.y, p.z, rr, rr, rr, Math.floor(p.s) % 3 === 0 ? TV.tongueD : TV.tongue);
  }
  // the hair, hanging in strings to her waist; a few floating out like tendrils
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU + H(i, 1, 2) * 0.2, sa = Math.sin(a), ca = Math.cos(a);
    if (ca > 0.25) continue;
    const len = 10 + H(i, 7, 3) * 13, flare = 1 + H(i, 3, 9) * 3, rz = (FZ - Z0) / 2 + 1;
    let prev = [sa * (W + 1), B + HR, r.hcz + ca * rz];
    for (let j = 1; j <= len; j++) {
      const out = flare * (j / len) * 1.5 + Math.sin(j * 0.45 + i) * 0.8, p = [sa * (W + 1 + out), B + HR - j * 1.1, r.hcz + ca * (rz + out)];
      hd.line(...prev, ...p, (i + j) % 5 === 0 ? TV.hairD : j < 3 ? TV.hairL : TV.hair, 0.55); prev = p;
    }
  }
  for (const [s, up, z0] of [[1, 5, -2], [-1, 7, -3], [1, -3, -5], [-1, 1, -4]]) {
    let prev = [s * 5, B + HR - 1, z0];
    for (let j = 1; j <= 18; j++) { const p = [s * (5 + j * 0.85), B + HR - 1 + up * (j / 18) + Math.sin(j * 0.55 + z0) * 2.2, z0 - j * 0.3]; hd.line(...prev, ...p, j % 4 === 0 ? TV.hairD : TV.hair, 0.6 - j * 0.015); prev = p; }
  }
  // ---------------------------------------------------------------- rags: the dress torn, the sleeves gone below the elbow
  repaint(tor, (x, y, z) => { const ax = Math.abs(x); if (y >= top - 3 && ax <= 3 - (top - y) * 0.6 && z > 0) return TV.skin; const h = H(x, y, z); return h < 0.04 ? TV.skin : h < 0.2 ? TV.ragD : h > 0.92 ? TV.ragL : TV.rag; });
  const sk = P.skirt.grid, hem = Math.round(K - 7);
  carve(sk, (x, y, z) => { const sec = Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 14); return y < hem + Math.floor(H(sec, 2, 5) * 8); });
  repaint(sk, (x, y, z) => { const h = H(x, y, z); return h < 0.2 ? TV.ragD : h > 0.93 ? TV.ragL : TV.rag; });
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', fa = P['fArm' + n].grid, ax = s * r.armX;
    repaint(P['uArm' + n].grid, (x, y, z) => (H(x, y, z) < 0.25 ? TV.ragD : TV.rag));
    repaint(fa, (x, y, z) => (y < E - 2 - Math.floor(H(x, 0, z) * 3) ? TV.skin : TV.rag));
    // long fingers ending in claws
    for (const dz of [-1, 0, 1, 2]) { fa.line(ax - s * 0.3, Wr - 3, dz * 0.8, ax - s * 0.6, Wr - 7, dz * 1.1 + 1, TV.skin); fa.line(ax - s * 0.6, Wr - 7, dz * 1.1 + 1, ax - s * 0.4, Wr - 10, dz * 1.2 + 2.5, TV.claw); }
    // long clawed toes
    const cx = s * b.legX, sh = P['shin' + n].grid;
    carve(sh, (x, y) => y <= 2);
    sh.box(cx - 1, 0, -2, cx + 1, 2, 1, TV.skin);
    for (const dx of [-1.5, -0.5, 0.5, 1.5]) { sh.line(cx + dx * 0.6, 1, 0, cx + dx * 1.4, 0, 7, TV.skin); sh.line(cx + dx * 1.4, 0, 7, cx + dx * 1.5, 0, 9, TV.claw); }
  }
  // ---------------------------------------------------------------- hunched: the back bowed, the head thrust forward
  const lean = (y) => Math.max(0, y - Wt) * 0.32, dz = Math.round(lean(r.Sh));
  remap(tor, (x, y, z) => [x, y, z + Math.round(lean(y))]);
  for (const n of ['uArmL', 'uArmR', 'fArmL', 'fArmR']) shiftPart(P[n], 0, 0, dz);
  hd.line(0, r.Sh + 1.5, 0, 0, B - 1, 2, TV.skin, 1.3);
  shiftPart(P.head, 0, -3, dz + 3);
  // ---------------------------------------------------------------- red flames of blood, turning about her
  const fl = M.part('flames', 'hips', [0, Wt, 0]);
  for (const [x0, y0, z0, h, ph] of [[-13, Hp - 6, 3, 16, 0], [12, Wt + 2, -2, 14, 1.3], [-10, top + 3, -4, 12, 2.1], [14, K - 2, 4, 15, 0.6], [-6, K - 6, 9, 12, 2.8], [8, top - 2, 8, 11, 1.9]]) {
    for (let i = 0; i <= h * 2; i++) {
      const t = i / (h * 2), y = y0 + t * h, x = x0 + Math.sin(t * 5 + ph) * 2 * (0.4 + t), z = z0 + Math.cos(t * 4 + ph) * 0.8;
      const rr = 2.1 * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.1)) * (1 - t * 0.6) + 0.3;
      fl.ell(x, y, z, rr, 0.8, rr * 0.7, t > 0.78 || rr < 0.8 ? glow(TV.flameL) : glow(TV.flame));
    }
  }
  return ['flames'];
}

// ================================================================================================ helpers for the rest
// one eye, laid out as people.js lays it (s: 1 the left eye, -1 the right): the iris dark at the top and light at
// the bottom, two catch-lights; slit: a black upright pupil down the middle (Albedo's)
function paintEye(hd, r, s, col, slit) {
  const { B, FZ } = r, X = (i) => s * (2 + i), d = shade(col, 0.55), l = tint(col, 0.35), PU = 0x120a0c;
  const put = (x, y, c) => hd.set(x, B + y, FZ, c);
  put(X(0), 7, d); put(X(1), 7, slit ? PU : d); put(X(2), 7, d);
  put(X(0), 6, col); put(X(1), 6, slit ? PU : d); put(X(2), 6, col);
  put(X(0), 5, l); put(X(1), 5, slit ? PU : l); put(X(2), 5, col);
  put(s > 0 ? X(0) : X(2), 7, 0xffffff); put(s > 0 ? X(2) : X(0), 5, 0xffffff);
}
// a thin chain round the front of the chest from the sides of the neck, and what hangs on it
function chain(tor, r, col, depth, pend) {
  const top = r.topRow;
  for (let x = -4; x <= 4; x++) {
    const y = Math.round(top - 0.5 - depth * (1 - (x / 4.5) ** 2)), z = frontZ(tor, x, y);
    if (z != null) tor.set(x, y, z + 1, col);
  }
  const py = Math.round(top - 0.5 - depth), z = frontZ(tor, 0, py - 1);
  if (z != null && pend) pend(z + 1, py);
}
// the sign of Ainz Ooal Gown, small, in gold on purple (on a vest, a cap): a ring with a stem and two arms
function guildSign(g, x0, y0, z, gold, purple) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g.set(x0 + dx, y0 + dy, z, purple);
  for (const [dx, dy] of [[0, 1], [0, 0], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]) g.set(x0 + dx, y0 + dy, z, gold);
}
// a wing of feathers hung from a leading edge (ctrl: its points, [x, y] outward from the root), the feathers longest
// at the tip; root: where it joins the body (part, y, z behind)
function wingSheet(M, parent, y0, zb, ctrl, lenOf, cols) {
  const [col, colD, colS] = cols, out = [];
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', w = M.part('wing' + n, parent, [s * 2, y0, zb]);
    for (const p of path(ctrl.map(([x, y]) => [x, y0 + y, 0]))) {
      const k = p.k, fi = Math.floor(p.s / 2), len = lenOf(k) - (fi & 1 ? 1.4 : 0), lean = k > 0.55 ? (k - 0.55) * 0.6 : -0.1, zz = zb - 1 - k * 3;
      for (let j = 0; j <= len; j++) {
        const c = j > len - 2 ? colS : p.s % 2 < 0.5 && j > len * 0.3 ? colD : H(fi, j, 5) < 0.1 ? colS : col;
        w.set(s * (p.x + lean * j), p.y - j, Math.round(zz - (j > len * 0.5 ? 1 : 0)), c);
      }
      w.ell(s * p.x, p.y, zz, 0.9, 0.9, 0.9, col);
    }
    out.push('wing' + n);
  }
  return out;
}

// ================================================================================================ Albedo
const AL = {
  skin: 0xf8ece6, hair: 0x15121c, hairS: 0x302c44, white: 0xfaf8f6, whiteD: 0xe0dce4, whiteS: 0xc6c0cc, gold: 0xe0b842, goldD: 0xa88426,
  horn: 0xf2ead8, hornD: 0xcabfa6, eye: 0xf0b018, wing: 0x1c1a24, wingD: 0x0e0c14, wingS: 0x3c3852,
  plate: 0x1e1c24, plateL: 0x44404e, plateD: 0x0c0b10, vio: 0x9a4ad8,
};
const albedoLook = () => ({ fem: true, h: 2, skin: AL.skin, hair: AL.hair, style: 'long', eye: AL.eye, dress: AL.white, long: true, shirt: AL.white, legs: AL.white, gloves: AL.white, shoes: AL.white, boots: AL.white, trim: AL.white });
const albedoArmourLook = () => ({ fem: true, h: 2, skin: AL.skin, hair: AL.hair, style: 'long', eye: AL.eye, dress: AL.plate, long: true, shirt: AL.plate, legs: AL.plate, gloves: AL.plate, shoes: AL.plateD, boots: AL.plateD, trim: AL.plate });
// her horns: from the temples up and back, round and down, the points turned forward beside her face (o: pushed
// out from the head, as over a helm)
function albedoHorns(hd, r, col, colD, o = 0, tip) {
  const { B, W, HR } = r;
  for (const s of [1, -1]) for (const p of path([[s * (W - 1.5 + o), B + HR - 3.5 + o * 0.5, 1.5], [s * (W + 0.5 + o), B + HR + 0.5 + o, -0.5], [s * (W + 2.2 + o), B + HR + 1 + o, -3.5 - o * 0.5], [s * (W + 3.2 + o), B + HR - 2.5 + o * 0.5, -3.8 - o * 0.5], [s * (W + 3 + o), B + HR - 5.5, -0.8], [s * (W + 2.2 + o), B + HR - 5, 2.6 + o]])) {
    const rr = 1.45 - p.k * 1.0;
    hd.ell(p.x, p.y, p.z, rr, rr, rr, tip && p.k > 0.88 ? tip : Math.floor(p.s * 1.2) % 3 === 0 ? colD : col);
  }
}
// her black wings, from the small of her back, folded down round her hips nearly to the floor
const albedoWings = (M, r) => wingSheet(M, 'hips', r.Wt - 1, (backZ(M.parts.hips.grid, 0, r.Wt - 1) ?? -3) - 0.5,
  [[2, 0], [7, 6], [13, 8], [19, 2]], (k) => 8 + 20 * Math.pow(k, 1.1), [AL.wing, AL.wingD, AL.wingS]);

function albedo(M, r) {
  const P = M.parts, tor = P.torso.grid, hd = P.head.grid, sk = P.skirt?.grid, { B, W, Z0, Wt, E } = r, top = r.topRow;
  // ---------------------------------------------------------------- the white gown: bare shoulders, long gloves
  const edge = (x) => top - 6 - (Math.abs(x) <= 1 ? 1 : 0) + Math.min(2, Math.abs(x) * 0.25);
  repaint(tor, (x, y, z) => (y > edge(x) ? AL.skin : y === Math.floor(edge(x)) ? AL.whiteD : H(x, y, z) < 0.08 ? AL.whiteD : AL.white));
  for (const n of ['L', 'R']) repaint(P['uArm' + n].grid, (x, y) => (y > E + 3 ? AL.skin : y > E + 2 ? AL.whiteD : null));
  if (sk) repaint(sk, (x, y, z) => { const f = Math.cos(Math.atan2(x, z) * 9 + y * 0.05); return y <= 1 ? AL.whiteS : f < -0.55 ? AL.whiteD : AL.white; });
  // the necklace of gold over her collarbones, made like a spider's web; a gold band round her throat
  const cy = top + 1, spokes = [0.5, 0.36, 0.64, 0.22, 0.78, 0.08, 0.92].map((k) => k * Math.PI);
  for (let y = top - 7; y <= top + 1; y++) for (let x = -7; x <= 7; x++) {
    const z = frontZ(tor, x, y); if (z == null || z < 0) continue;
    const dy = (cy - y) * 1.25, rr = Math.hypot(x, dy), a = Math.atan2(dy, x);
    if (rr < 1.2 || rr > 7.8) continue;
    const spoke = spokes.some((s) => Math.abs(a - s) * rr < 0.55), ring = [2.8, 5.2, 7.4].some((R) => Math.abs(rr - R * (1 - 0.06 * Math.cos(a * 7))) < 0.5);
    if (spoke || ring) tor.set(x, y, z, ring && rr > 7 ? AL.goldD : AL.gold);
  }
  const pz = frontZ(tor, 0, top - 8); if (pz != null) { tor.set(0, top - 8, pz + 1, AL.gold); tor.set(0, top - 9, pz + 1, AL.goldD); }
  repaint(hd, (x, y) => (Math.round(y) === B - 2 ? AL.gold : null));
  // ---------------------------------------------------------------- the face: golden eyes, slit like a cat's
  for (const s of [1, -1]) paintEye(hd, r, s, AL.eye, true);
  // ---------------------------------------------------------------- the hair: black, straight, down to her hips
  const hc = (x, y, z) => ((x + 40) % 3 === 0 ? AL.hairS : H(x, y, z) < 0.15 ? shade(AL.hair, 0.8) : AL.hair);
  for (let y = Wt - 6; y <= B + 2; y++) {
    const k = (B + 2 - y) / (B + 8 - Wt), hw = W - 0.5 + k * 1.6;
    for (let x = -Math.floor(hw); x <= Math.floor(hw); x++) {
      if (y < Wt - 6 + 3 * H(x, 3, 7)) continue;                                       // the ends, uneven
      const zb = y >= B - 1 ? Z0 : backZ(y >= Wt ? tor : P.hips.grid, x, y) ?? -3;
      tor.set(x, y, Math.min(zb - 1, Z0 + 0.5), hc(x, y, 1));
    }
  }
  for (const s of [1, -1]) for (const p of path([[s * (W - 0.5), B + 6, 2.5], [s * (W + 0.6), B + 1, 3], [s * (W - 0.2), B - 5, 3.6], [s * (W - 1.6), top - 9, 4.4]])) hd.ell(p.x, p.y, p.z, 0.9, 0.9, 0.8, AL.hair);
  albedoHorns(hd, r, AL.horn, AL.hornD);
  return albedoWings(M, r);
}

// ------------------------------------------------------------------------------------ Hermes Trismegistus
// jet-black plate in three layers from crown to heel, sealed: not even her face shows. The helm wears her horns.
function albedoArmour(M, r) {
  const P = M.parts, tor = P.torso.grid, hd = P.head.grid, sk = P.skirt?.grid, b = r.b, { B, W, FZ, Z0, HR, Wt, Hp, K, Sh, E, Wr } = r, top = r.topRow;
  const pl = (x, y, z) => (H(x, y, z) < 0.05 ? AL.plateL : AL.plate);
  // ---------------------------------------------------------------- the cuirass: three layers down the front
  repaint(tor, (x, y, z) => {
    const ax = Math.abs(x), front = z >= 1 && z === frontZ(tor, x, y), band = (y - Wt) % 5;
    if (front && ax === 0) return y > Wt + 2 ? glow(AL.vio) : AL.plateD;
    if (band === 0) return AL.plateD;
    if (front && band === 1) return AL.plateL;
    return pl(x, y, z);
  });
  for (let y = Wt + 6; y <= top - 2; y++) for (let x = -b.wC + 1; x <= b.wC - 1; x++) { const z = frontZ(tor, x, y); if (z != null && x !== 0) tor.set(x, y, z + 1, (y - Wt) % 5 === 1 ? AL.plateL : pl(x, y, z + 1)); }
  // the gorget, up round her neck to the jaw
  for (let y = B - 2; y <= B + 1; y++) for (let a = 0; a < 40; a++) {
    const th = (a / 40) * TAU, x = Math.sin(th) * 4.6, z = Math.cos(th) * 3.8 + 0.5;
    if (hd.get(x, y, z) < 0) hd.set(x, y, z, y === B + 1 ? AL.plateL : a % 5 === 0 ? AL.plateD : AL.plate);
  }
  // ---------------------------------------------------------------- the helm, closed, a slit for the eyes; her horns
  carve(hd, (x, y) => y >= B + 1);
  const ex = W + 1.6, ey = HR * 0.5 + 1.6, ez = (FZ - Z0) / 2 + 1.8, cy = B + HR * 0.52, cz = r.hcz + 0.4;
  for (let x = -W - 3; x <= W + 3; x++) for (let y = B + 1; y <= B + HR + 4; y++) for (let z = Z0 - 4; z <= FZ + 4; z++) {
    const q = (x / ex) ** 2 + ((y - cy) / ey) ** 2 + ((z - cz) / ez) ** 2;
    if (q > 1) continue;
    const slit = Math.abs(x) >= 1 && Math.abs(x) <= 4 && (y === B + 6 || y === B + 7) && z > FZ - 2;
    hd.set(x, y, z, slit ? (y === B + 6 && Math.abs(x) === 3 ? glow(0x6a2aa8) : 0x060508) : x === 0 && (z > 1 || y > cy) ? AL.plateL : y <= B + 2 ? AL.plateD : pl(x, y, z));
  }
  for (let y = B + 1; y <= B + 5; y++) { const z = frontZ(hd, 0, y); if (z != null) hd.set(0, y, z + 1, AL.plateL); }       // a ridge down the faceplate
  albedoHorns(hd, r, AL.plate, AL.plateD, 1.6, AL.plateL);
  // ---------------------------------------------------------------- the arms: three plates at the shoulder, gauntlets
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, ax = s * r.armX;
    repaint(ua, (x, y) => (Math.round(y) % 3 === 0 ? AL.plateD : AL.plate));
    repaint(fa, (x, y, z) => (Math.round(y) % 3 === 0 ? AL.plateD : pl(x, y, z)));
    for (let y = Math.round(Wr + 1); y <= E - 1; y++) fa.disc(ax, 0, b.foR + 0.6 + (y <= Wr + 2 ? 0.4 : 0), y, y, y % 3 === 0 ? AL.plateD : AL.plate);
    for (let i = 0; i < 3; i++) for (let a = 0; a < 44; a++) {
      const th = (a / 44) * TAU, rr = 3.4 - i * 0.2, y = Sh + 1.6 - i * 2.2;
      if (Math.sin(th) * s < -0.4) continue;
      const x = ax + s * 0.4 + Math.sin(th) * rr, z = Math.cos(th) * (rr + 0.4);
      ua.set(x, y, z, i === 0 ? AL.plateL : AL.plate); ua.set(x, y - 1, z, AL.plateD);
    }
    ua.ell(ax + s * 0.5, Sh + 1.2, 0, 3, 2, 3.4, AL.plate);
  }
  // ---------------------------------------------------------------- three layers of tassets to the knee
  if (sk) {
    carve(sk, () => true);
    for (let i = 0; i < 3; i++) {
      const y1 = Wt - 1 - i * 5, y0 = y1 - 7, R0 = b.hipW + 1.2 + i * 0.9;
      for (let y = y0; y <= y1; y++) {
        const rr = R0 + (y1 - y) * 0.22;
        for (let a = 0; a < 80; a++) {
          const th = (a / 80) * TAU, panel = Math.floor(((th + 0.2) / TAU) * 8);
          if (Math.abs(Math.sin(th * 4 + 0.8)) < 0.08) continue;                        // the gaps between panels
          sk.set(Math.sin(th) * rr, y, Math.cos(th) * rr * 0.9, y === y0 ? AL.plateL : (panel & 1) && y === y1 ? AL.plateD : AL.plate);
        }
      }
    }
  }
  // ---------------------------------------------------------------- greaves, knee cops
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', cx = s * b.legX, sh = P['shin' + n].grid;
    repaint(P['thigh' + n].grid, (x, y, z) => (Math.round(y) % 3 === 0 ? AL.plateD : AL.plate));
    repaint(sh, (x, y, z) => (z >= 2 && Math.abs(x - cx) <= 0.5 ? AL.plateL : Math.round(y) % 4 === 0 ? AL.plateD : AL.plate));
    sh.ell(cx, K, 2, 2, 2.2, 1.6, AL.plate); sh.set(cx, K + 1, 3.6, AL.plateL);
  }
  return albedoWings(M, r);
}

// ================================================================================================ Aura and Mare
// dark-elf twins of the Sixth Floor: brown skin, gold hair, long ears, one green eye and one blue; the same white
// and gold vest with the guild's sign. Aura: short hair, red-black dragon-scale under it, white trousers, a whip
// coiled at her hip, a bow. Mare: a bob, deep blue dragon-scale, a short white skirt, a cloak of green leaves, an
// acorn on a chain, and the staff Shadow of Yggdrasil.
const EL = { skin: 0x9a6846, hair: 0xf2cc58, hairD: 0xc89e34, green: 0x2fb04a, blue: 0x2f6ae0, white: 0xf6f2ea, whiteD: 0xdcd4c8, gold: 0xdcb446, goldD: 0xa88426, purple: 0x5a2a8a };
const AU = { scale: 0x6a1a26, scaleD: 0x3e0e16, glove: 0x3a1a1c, boot: 0x7a4426, whip: 0x4a2c1c, whipD: 0x2e1a10, gem: 0xd0303a };
const MA = { suit: 0x22306e, suitD: 0x141d48, cloak: 0x2f6a34, cloakD: 0x1f4a24, cloakL: 0x56943e, acorn: 0x9a6a2a, cap: 0x5a3a1a };
const auraLook = () => ({ kid: true, h: 2, skin: EL.skin, hair: EL.hair, style: 'short', ears: 'long', eye: EL.blue, shirt: AU.scale, legs: EL.white, gloves: AU.glove, boots: AU.boot, shoes: AU.boot });
const mareLook = () => ({ kid: true, h: 2, skin: EL.skin, hair: EL.hair, style: 'bob', ears: 'long', eye: EL.blue, dress: EL.white, shirt: MA.suit, legs: MA.suit, boots: AU.boot, shoes: AU.boot });
// the vest: white, edged in gold, closed down the front, the guild's sign on the left breast
function elfVest(M, r) {
  const tor = M.parts.torso.grid, { Wt } = r, top = r.topRow;
  repaint(tor, (x, y, z) => {
    const ax = Math.abs(x), front = z >= 1 && z === frontZ(tor, x, y);
    if (front && ax === 0) return EL.gold;
    if (y <= Wt + 1 || y >= top) return y <= Wt ? EL.goldD : EL.gold;
    if (front && ax === 1 && (y - Wt) % 3 === 0) return EL.goldD;
    return H(x, y, z) < 0.07 ? EL.whiteD : EL.white;
  });
  const y = top - 4, z = frontZ(tor, 2, y);
  if (z != null) guildSign(tor, 2, y, z + 1, EL.gold, EL.purple);
}
// the undersuit of dragon scale, wherever its colour shows (people.js shades it a little here and there)
const near = (v, c) => { const [r1, g1, b1] = ch(v), [r2, g2, b2] = ch(c); return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2) < 40; };
function scales(g, a, b) { repaint(g, (x, y, z, v) => (near(v, a) ? (((Math.round(y) * 2 + Math.round(x + z)) & 3) === 0 ? b : a) : null)); }
function twinFace(M, r, right, left) {
  const hd = M.parts.head.grid;
  paintEye(hd, r, -1, right); paintEye(hd, r, 1, left);
}
function aura(M, r) {
  const P = M.parts, hips = P.hips.grid, hd = P.head.grid, b = r.b, { B, Wt, Hp } = r;
  elfVest(M, r);
  for (const n of ['uArmL', 'uArmR', 'fArmL', 'fArmR']) scales(P[n].grid, AU.scale, AU.scaleD);
  repaint(hd, (x, y) => (y < B - 1 ? AU.scale : null));
  twinFace(M, r, EL.green, EL.blue);
  // white trousers, a gold stripe down the outside of each leg; a belt
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', cx = s * b.legX;
    for (const part of ['thigh' + n, 'shin' + n]) repaint(P[part].grid, (x, y, z, v) => (v === AU.boot || v === shade(AU.boot, 0.85) ? null : Math.abs(z) <= 0.5 && (x - cx) * s >= 1.4 ? EL.gold : null));
  }
  repaint(hips, (x, y, z) => (y >= Wt - 2 ? (z >= 1 && Math.abs(x) <= 1 && z === frontZ(hips, x, y) ? EL.gold : AU.whipD) : null));
  // the whip, coiled at her right hip
  const wx = -(b.hipW + 1), wy = Hp + 2;
  for (const [dz, rr] of [[0, 2.2], [0.6, 1.7]]) for (let a = 0; a < 30; a++) { const t = (a / 30) * TAU; hips.set(wx - dz * 0.5, wy + Math.sin(t) * rr, Math.cos(t) * rr + dz, a & 1 ? AU.whip : AU.whipD); }
  hips.line(wx, wy + 2, 0, wx + 1, Wt - 1, 0.5, AU.whipD, 0.5);
  // a chain round her neck, a red stone on it
  chain(P.torso.grid, r, EL.gold, 3, (z, py) => { P.torso.grid.set(0, py - 1, z, AU.gem); P.torso.grid.set(0, py - 2, z, shade(AU.gem, 0.7)); });
  return [];
}
function mare(M, r) {
  const P = M.parts, tor = P.torso.grid, hd = P.head.grid, sk = P.skirt?.grid, b = r.b, { B, Wt, Hp } = r, top = r.topRow;
  elfVest(M, r);
  for (const n of ['uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR']) scales(P[n].grid, MA.suit, MA.suitD);
  repaint(hd, (x, y) => (y < B - 1 ? MA.suit : null));
  twinFace(M, r, EL.blue, EL.green);
  // the short white skirt, pleated, a gold hem
  if (sk) {
    carve(sk, (x, y) => y < Hp - 5);
    repaint(sk, (x, y, z) => (y <= Hp - 5 ? EL.gold : Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 16) & 1 ? EL.white : EL.whiteD));
  }
  // the cloak of green leaves, over the shoulders and down the back to the hips, open in front, its hem in points
  for (let y = Wt - 4; y <= top + 1; y++) {
    const d = top + 1 - y, rx = 5.6 + d * 0.2, rzF = 3.2 + d * 0.08, rzB = 3.6 + d * 0.16;
    for (let a = 0; a < 110; a++) {
      const th = (a / 110) * TAU, c = Math.cos(th);
      if (c > 0.35 + Math.max(0, y - top + 3) * 0.25) continue;
      if (y < Wt - 4 + 3.5 * Math.abs(Math.sin(th * 7))) continue;
      const x = Math.sin(th) * rx, z = c * (c > 0 ? rzF : rzB), row = Math.floor((y + Math.round(th * 7 / Math.PI) * 2) / 2);
      tor.set(x, y, z, (row % 3) === 0 ? MA.cloakD : (row % 3) === 1 ? MA.cloak : H(Math.round(x), y, Math.round(z)) < 0.4 ? MA.cloakL : MA.cloak);
    }
  }
  // the acorn on its chain, glowing faintly
  chain(tor, r, EL.gold, 3.5, (z, py) => { tor.set(0, py - 1, z, MA.cap); tor.set(0, py - 2, z, glow(0xc8e070)); tor.set(0, py - 3, z, glow(0x9ac040)); });
  return [];
}

// ================================================================================================ Victim
// The Guardian of the Eighth Floor: an embryo about a metre long, bright pink, floating curled up in the air; great
// dark eyes under the skin of its head, an angel's ring of light over it, and wings of bare dry sticks, featherless.
// It speaks a language of its own. Its worth is in its death, which binds everything round it.
const VI = { skin: 0xf4a8b6, skinD: 0xd88496, skinL: 0xfcd0d8, vein: 0xc8607c, eye: 0x4a2440, eyeL: 0x7a4a68, cord: 0xd87088, cordD: 0xb05068, halo: 0xffe890, stick: 0x7a6a5a, stickD: 0x4e4236 };
const victimLook = () => ({ kid: true, bald: true, skin: VI.skin, hair: VI.skin, eye: VI.eye, shirt: VI.skin, legs: VI.skin, gloves: VI.skin, boots: VI.skin, shoes: VI.skin });
function victim(M, r) {
  const P = M.parts;
  for (const n of Object.keys(P)) carve(P[n].grid, () => true);
  const tor = P.torso.grid, hd = P.head.grid;
  const sk = (x, y, z) => { const h = H(x, y, z); return h < 0.04 ? VI.vein : h < 0.2 ? VI.skinD : h > 0.92 ? VI.skinL : VI.skin; };
  // the body, curled: the back bowed, the rump tucked under, the knees drawn up to the belly
  for (const p of path([[0, 32, -0.5], [0, 26, -2.5], [0, 20, -2], [0, 15.5, 1], [0, 15, 4.5]])) { const rr = 5.6 - p.k * 1.6; tor.ell(p.x, p.y, p.z, rr * 0.95, rr, rr, sk); }
  for (const s of [1, -1]) {
    tor.line(s * 3, 18, 2, s * 3.6, 21, 7.5, sk, 1.7); tor.line(s * 3.6, 21, 7.5, s * 2.4, 15.5, 7, sk, 1.4);               // a leg folded up
    tor.ell(s * 2.2, 15, 7.4, 1.4, 1.1, 1.6, VI.skinD);
    tor.line(s * 4.6, 30, 1.5, s * 3.6, 26, 5.5, sk, 1.2); tor.line(s * 3.6, 26, 5.5, s * 1.8, 30, 7, sk, 1); tor.ell(s * 1.6, 30.5, 7.3, 1, 1, 1, VI.skinL);   // an arm, the hand by the chin
  }
  // the cord, hanging loose from the belly
  for (const p of path([[0, 21, 5], [1.5, 16, 9], [0, 10, 8.5], [-1.2, 5, 5.5], [1, 1.5, 3]])) tor.ell(p.x, p.y, p.z, 0.8, 0.8, 0.8, Math.floor(p.s * 1.5) & 1 ? VI.cord : VI.cordD);
  // the head: as big as the body, bowed forward, the eyes great dark shapes under the skin
  const hy = 38;
  hd.ell(0, hy, 2.5, 7.2, 7, 7.2, sk);
  hd.ell(0, hy - 3.5, 5, 4.5, 3.5, 4.2, sk);
  for (const s of [1, -1]) {
    const ez = frontZ(hd, s * 3.4, hy) ?? 8;
    hd.ell(s * 3.4, hy, ez - 0.4, 2, 2.3, 1, (x, y) => (y > hy + 1 ? VI.eyeL : VI.eye));
  }
  const mz = frontZ(hd, 0, hy - 4); if (mz != null) for (const x of [-1, 0, 1]) hd.set(x, hy - 4, mz, VI.vein);
  // the ring of light over it
  const ring = M.part('halo', 'head', [0, hy + 11, 2]);
  for (let a = 0; a < 64; a++) for (const rr of [4.4, 5]) { const t = (a / 64) * TAU; ring.set(Math.cos(t) * rr, hy + 11, 2 + Math.sin(t) * rr, glow(rr > 4.6 ? VI.halo : 0xfff6c8)); }
  // the wings: dry sticks, forked like dead branches
  const zb = -6.5, out = ['halo'];
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', w = M.part('wing' + n, 'torso', [s * 2, 29, zb]);
    const br = (a, c, rad) => w.line(s * a[0], a[1], a[2], s * c[0], c[1], c[2], (x, y, z) => (H(x, y, z) < 0.3 ? VI.stickD : VI.stick), rad);
    br([2, 29, zb], [8, 36, zb - 3], 0.8); br([8, 36, zb - 3], [15, 40, zb - 4], 0.6); br([15, 40, zb - 4], [20, 38, zb - 4.5], 0.45);
    br([8, 36, zb - 3], [10, 44, zb - 3.5], 0.5); br([10, 44, zb - 3.5], [9, 48, zb - 3], 0.4);
    br([12, 38.5, zb - 3.6], [16, 33, zb - 4], 0.45); br([16, 33, zb - 4], [19, 30, zb - 4.2], 0.35);
    br([15, 40, zb - 4], [17, 46, zb - 4.5], 0.4); br([5, 33, zb - 2], [6, 27, zb - 2.6], 0.4);
    out.push('wing' + n);
  }
  return out;
}

// ================================================================================================ Pandora's Actor
// The Guardian of the Treasury, a doppelganger made by Ainz Ooal Gown himself: tall and slender, his own face an egg,
// smooth and pink, with three round black holes in it for eyes and a mouth. He wears a uniform of yellow-brown like
// an old soldier's dress uniform, the tunic belted, a strap across the chest, breeches and tall black boots, and a
// peaked cap with the guild's sign on it. He talks like an actor on a stage, and salutes, and speaks German.
const PA = { skin: 0xf2c6b6, skinD: 0xdcaa9a, hole: 0x0c0608, uni: 0xc9a030, uniD: 0x96741a, uniL: 0xe2bc4c, black: 0x161418, blackL: 0x46424e, silver: 0xd4d8e0, gold: 0xe6bc40, purple: 0x5a2a8a };
const pandoraLook = () => ({ fem: false, h: 4, skin: PA.skin, hair: PA.skin, bald: true, eye: PA.hole, shirt: PA.uni, legs: PA.uni, belt: PA.black, gloves: PA.skin, boots: PA.black, shoes: PA.black });
function pandora(M, r) {
  const P = M.parts, tor = P.torso.grid, hips = P.hips.grid, hd = P.head.grid, b = r.b, { B, W, FZ, Z0, HR, Wt, Hp, K, Sh } = r, top = r.topRow;
  const u = (x, y, z) => (H(x, y, z) < 0.08 ? PA.uniD : PA.uni);
  // ---------------------------------------------------------------- the egg, and its three holes
  carve(hd, (x, y) => y >= B - 1);
  const ey = B + 6.2, ery = HR * 0.6, erz = (FZ - Z0) / 2 + 0.3, ecz = r.hcz + 0.3;
  hd.ell(0, ey, ecz, W - 0.3, ery, erz, (x, y, z) => (y < B + 2 && H(x, y, z) < 0.3 ? PA.skinD : PA.skin));
  for (const [cx, cy, rx, ry] of [[-2.6, B + 7.5, 1.2, 1.3], [2.6, B + 7.5, 1.2, 1.3], [0, B + 2.8, 1.1, 1.6]]) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 > 1) continue;
      const z = frontZ(hd, x, y); if (z == null) continue;
      hd.del(x, y, z); hd.set(x, y, z - 1, PA.hole);
    }
  }
  // the high collar, black tabs at the throat
  repaint(hd, (x, y, z) => (y < B - 1 ? (z > 1 && Math.abs(x) >= 1 && Math.abs(x) <= 2 && y >= B - 3 ? PA.black : u(x, y, z)) : null));
  // ---------------------------------------------------------------- the peaked cap
  const capY = ey + ery - 3.2, crz = erz + 0.9;
  for (let y = Math.floor(capY); y <= capY + 4; y++) {
    const band = y < capY + 1.6, up = y - capY, rx = band ? W + 0.6 : W + 0.6 + up * 0.35, rz = band ? crz : crz + up * 0.45;
    for (let a = 0; a < 90; a++) {
      const th = (a / 90) * TAU, front = Math.cos(th) > 0.3;
      if (!band && up > 2.5 && !front && Math.cos(th) < -0.2 && up > 3.2) continue;                     // the crown rises at the front
      hd.set(Math.sin(th) * rx, y, ecz + Math.cos(th) * rz + (front && !band ? up * 0.3 : 0), band ? PA.black : u(a, y, 1));
    }
    const top2 = !band && y >= capY + 3;
    if (top2 || y === Math.floor(capY + 4)) for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++) for (let z = -Math.ceil(rz); z <= Math.ceil(rz); z++) if ((x / rx) ** 2 + (z / rz) ** 2 <= 1) hd.set(x, y, ecz + z, u(x, y, z));
  }
  for (let x = -4; x <= 4; x++) for (let z = 0; z <= 3; z++) if (Math.abs(x) <= 4 - z * 0.6) hd.set(x, Math.floor(capY), ecz + crz + z, z === 3 ? PA.blackL : PA.black);   // the visor
  for (let x = -4; x <= 4; x++) hd.set(x, Math.floor(capY) + 1, ecz + crz + 0.6, PA.silver);                                                       // the cord over it
  const sy = Math.floor(capY) + 3, sz = frontZ(hd, 0, sy);
  if (sz != null) guildSign(hd, 0, sy, sz + 1, PA.gold, PA.purple);
  // ---------------------------------------------------------------- the tunic: buttons, pockets, belt, cross-strap
  repaint(tor, (x, y, z) => {
    const ax = Math.abs(x), front = z >= 1 && z === frontZ(tor, x, y), back = z <= -1 && z === backZ(tor, x, y);
    if (y <= Wt + 1) return y === Wt + 1 && front && ax <= 1 ? PA.silver : PA.black;
    if ((front || back) && Math.abs(x - (-4 + ((top - y) / (top - Wt - 1)) * 8)) < 0.8) return PA.black;              // the strap, right shoulder to left hip
    if (front && ax === 0 && (y - Wt) % 3 === 1) return PA.silver;
    if (front && ax >= 3 && ax <= 5 && (y === top - 4 || y === top - 9)) return PA.uniD;
    if (front && (ax === 3 || ax === 5) && y < top - 4 && y > top - 9) return PA.uniD;
    return u(x, y, z);
  });
  // the tunic's skirts over the hips, pockets, and riding breeches below
  repaint(hips, (x, y, z) => { const ax = Math.abs(x), front = z >= 1 && z === frontZ(hips, x, y); if (front && ax >= 2 && ax <= 4 && y === Wt - 4) return PA.uniD; if (front && ax === 0 && y > Hp - 1) return PA.silver; return u(x, y, z); });
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', cx = s * b.legX, th = P['thigh' + n].grid, sh = P['shin' + n].grid;
    th.ell(cx + s * 1.1, Hp - 7, 0, 2.6, 4.2, 2.6, u);
    repaint(sh, (x, y, z) => (y <= K + 1.5 ? (z >= 2 && Math.abs(x - cx) <= 0.5 ? PA.blackL : PA.black) : null));
    sh.disc(cx, 0, b.knR + 0.5, K + 1, K + 2, PA.black);
    // the shoulder boards
    P['uArm' + n].grid.box(s * r.armX - 1, Sh, -1, s * r.armX + 1, Sh, 1, PA.silver);
  }
  return [];
}

// ================================================================================================ Gargantua
// The Guardian of the Fourth Floor: no one's creation, a gift to the guild, the "Strategic Siege Golem". Stone,
// thirty metres high, a body like a keep: shoulders like boulders, a small head set low between them with two eyes
// of red light, arms that hang to its knees, legs like towers; a red light in its chest like a heart, and red lines
// running out from it through the stone. It rests at the bottom of the lake on the Fourth Floor.
const GA = { stone: 0x8e8c84, stoneD: 0x6a6860, stoneL: 0xb2b0a6, crack: 0x3c3a36, moss: 0x5c6c3c, red: 0xff3a22, redD: 0xc01c10 };
const gargantuaLook = () => ({ big: true, bald: true, skin: GA.stone, hair: GA.stone, eye: GA.red, shirt: GA.stone, legs: GA.stone, gloves: GA.stone, boots: GA.stone, shoes: GA.stone });
function gargantua(M, r) {
  const P = M.parts, b = r.b, { Wt, Hp, K, Sh, E, Wr } = r, top = r.topRow;
  const st = (x, y, z) => { const h = H(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2)), f = H(x, y, z); return f < 0.03 ? GA.crack : h < 0.18 ? GA.stoneD : h > 0.9 ? GA.stoneL : y < K && f > 0.9 ? GA.moss : GA.stone; };
  for (const n of Object.keys(P)) carve(P[n].grid, () => true);
  const tor = P.torso.grid, hips = P.hips.grid, hd = P.head.grid;
  // the chest, a block broader at the shoulders; boulders on them
  for (let y = Wt - 2; y <= top + 3; y++) { const t = (y - Wt + 2) / (top + 5 - Wt), hw = Math.round(7 + t * 6), d = Math.round(5 + t * 1.5); tor.box(-hw, y, -d, hw, y, d, st); }
  for (const s of [1, -1]) tor.ell(s * 12, top + 1.5, 0, 5, 4.5, 5.6, st);
  // the heart, and the red lines running out from it
  const hy = top - 7, hz = (frontZ(tor, 0, hy) ?? 6) + 1;
  tor.ell(0, hy, hz - 1, 2.2, 2.2, 1.4, (x, y) => (Math.hypot(x, y - hy) < 1.2 ? glow(0xff9070) : glow(GA.red)));
  for (let k = 0; k < 9; k++) {
    let x = 0, y = hy, a = (k / 9) * TAU + H(k, 1, 3) * 0.5;
    for (let i = 0; i < 14; i++) {
      a += (H(k, i, 7) - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a) * 0.9;
      const X = Math.round(x), Y = Math.round(y), z = frontZ(tor, X, Y);
      if (z == null || Y < Wt - 1) break;
      tor.set(X, Y, z, glow(i < 6 ? GA.red : GA.redD));
    }
  }
  // the head, low between the shoulders: a heavy brow, two eyes of red light
  hd.box(-4, top + 1, -3, 4, top + 9, 5, st);
  hd.box(-5, top + 7, 2, 5, top + 9, 6, st);
  for (const s of [1, -1]) for (const x of [2, 3]) { hd.set(s * x, top + 5, 6, glow(GA.red)); hd.set(s * x, top + 6, 6, glow(0xff8060)); hd.del(s * x, top + 5, 5); }
  // the hips; the legs, set wide, like towers; great flat feet
  hips.box(-9, Hp - 2, -5, 9, Wt - 2, 5, st);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', cx = s * 5.5;
    P['thigh' + n].grid.box(cx - 4, K, -4, cx + 4, Hp, 4, st);
    const sh = P['shin' + n].grid;
    sh.box(cx - 4.5, 3, -4.5, cx + 4.5, K, 4.5, st);
    sh.box(cx - 5, 0, -5, cx + 5, 3, 7, st);
    // the arms, hanging to the knee, fists like boulders
    shiftPart(P['uArm' + n], s * 5, 0, 0); shiftPart(P['fArm' + n], s * 5, 0, 0);
    const ax = s * (r.armX + 5);
    P['uArm' + n].grid.box(ax - 4, E, -4, ax + 4, Sh + 2, 4, st);
    const fa = P['fArm' + n].grid;
    fa.box(ax - 4.5, Wr - 6, -4.5, ax + 4.5, E, 4.5, st);
    fa.box(ax - 5.5, Wr - 15, -5.5, ax + 5.5, Wr - 6, 5.5, st);
    for (const dz of [-2.5, 0, 2.5]) fa.box(ax - 5.5, Wr - 15, dz, ax + 5.5, Wr - 15, dz, GA.crack);                 // the fingers, folded
  }
  return [];
}

// ================================================================================================ their weapons
// Albedo's bardiche (Ginnungagap, the World Item that is a wand at rest, in its battle shape): a long black shaft; a great crescent blade of black steel fixed along it at two collars
// and running on past its end to a point, its edge violet; a spike at the foot
function bardicheGrid() {
  const g = new VX.Grid(); g.jit = 0.02;
  const SH = 0x1a1820, SH2 = 0x2c2834, BL = 0x24222c, BLL = 0x3e3a4a, EDGE = 0xa878e8, GOLD = 0xb8922a;
  g.box(0, 0, -30, 0, 0, 46, (x, y, z) => (z % 10 === 0 ? SH2 : SH));
  for (let z = -4; z <= 4; z++) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, SH2);
  for (let z = -35; z <= -31; z++) g.set(0, 0, z, z === -35 ? EDGE : BLL);
  for (const z of [30, 44]) g.box(-1, -1, z, 1, 1, z + 1, GOLD);
  for (let z = 28; z <= 68; z++) {
    const w = Math.round(2 + 8 * Math.sin((Math.PI * (z - 28)) / 40));
    for (let y = 1; y <= w; y++) g.set(0, -y, z, y >= w - 1 ? EDGE : y <= 2 ? BLL : BL);
    if (z > 46 && w > 1) g.set(0, 0, z, BLL);
  }
  for (let y = 1; y <= 3; y++) g.set(0, y, 33, BL);
  g.set(0, 4, 34, EDGE);
  return g;
}
// Shadow of Yggdrasil: Mare's staff, black wood twisted round itself, taller than he is, curling over at the top
function yggdrasilGrid() {
  const g = new VX.Grid(); g.jit = 0.03;
  const W1 = 0x1c1a20, W2 = 0x34303c, WL = 0x524a5c;
  for (let y = -24; y <= 34; y += 0.5) for (let k = 0; k < 2; k++) { const a = y * 0.3 + k * Math.PI; g.ell(Math.cos(a) * 0.8, y, Math.sin(a) * 0.8, 0.7, 0.7, 0.7, k ? W1 : (Math.round(y) % 6 === 0 ? WL : W2)); }
  for (const p of path([[0, 34, 0], [1.8, 39, 0], [0.5, 43, 0.5], [-2.4, 41.5, 0.5], [-2, 37.5, 0], [-0.4, 38.5, 0]])) { const rr = 1.1 - p.k * 0.5; g.ell(p.x, p.y, p.z, rr, rr, rr, p.k > 0.9 ? WL : W1); }
  g.ell(-0.3, 40.5, 0.3, 0.9, 0.9, 0.9, glow(0x9ad060));
  return g;
}

// ================================================================================================ the table
// look(sp) gives the people.js description; dress(M, r, sp) builds the rest and names the extra parts.
// Frieren's travel outfit. Keep the fringe, painted eyes and jointed limbs of the townsfolk.
const pearl = 0xfffbf4, fold = 0xdedadf, braid = 0xd9ad56, gilt = 0xffdb86, garnet = 0xb01938, hose = 0x343349;
function tempestLook(lord) {
  const blue=lord?0x191a28:0x304789;
  return {fem:true,skin:0xffdfca,hair:0x92d3f2,style:lord?'long':'bob',eye:0xe5b226,
    shirt:blue,dress:blue,legs:0x242532,boots:lord?0x251c28:0x273765,shoes:0x201e30};
}
function tempestDress(M,r,lord) {
  const {B,Wt,Wr,Hp,topRow:top}=r,P=M.parts,coat=P.torso.grid,hem=P.skirt.grid;
  const fur=lord?0x352532:0xf4e2ba,trim=lord?0xd6b65c:0x202e62;
  carve(hem,(x,y,z)=>y<Hp-10 || (z>0 && Math.abs(x)<(Hp-y)*.32));
  repaint(hem,(x,y,z)=>y<Hp-8 || Math.abs(x)===3?trim:lord?0x1c1d29:0x334d89);
  for(let y=Wt;y<top;y++) coat.set(0,y,5,trim);
  if(lord) {
    coat.ell(0,Wt,0,6,1.4,4.5,0x201924);
    coat.box(-1,Wt-1,5,1,Wt+1,5,0xadadc1);
  }
  for(let i=0;i<28;i++){
    const a=i*TAU/28;
    coat.ell(6*Math.sin(a),B-2+Math.cos(a)*-.8,5*Math.cos(a),2,2+i%2,2,i%3?fur:lord?0x281d2b:0xdfc997);
  }
  for(const s of [-1,1]){
    const side=s>0?'L':'R';
    for(const p of path([[s*6,B+9,4],[s*7,B+3,6],[s*6,B-4,7],[s*5,B-7,7]])){
      P.head.grid.ell(p.x,p.y,p.z,1.55-p.k,1.1,1,0x87c6ee);
      P.head.grid.set(p.x,p.y,p.z+1,0xbfeaff);
    }
    repaint(P['fArm'+side].grid,(x,y)=>y>=Wr && y<=Wr+2?lord?0x15141c:0x839cd2:null);
    repaint(P['shin'+side].grid,(x,y)=>y>=10 && y<=12?lord?0x36374c:0x839cd2:null);
    if(!lord) for(let y=B-3;y>Wt-6;y--) coat.ell(s*(4+Math.sin(y*.3)),y,-6,1.7,1,1,fur);
    else coat.line(s*4,top-2,5,0,top-6,5,trim);
  }
  return [];
}

const frierenLook = () => ({
  fem: true, skin: 0xffdfcb, hair: 0xdddaf0, style: 'pigtails', ribbon: 0xb5accd, eye: 0x278978,
  shirt: pearl, dress: pearl, legs: hose, boots: 0x815637, shoes: 0x69412c,
});
function frieren(M, r) {
  const P = M.parts, head = P.head.grid, coat = P.torso.grid, skirt = P.skirt.grid;
  const { Wt, B, Hp, Wr, W, topRow: top } = r;
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'L' : 'R', hair = P['tuft' + side].grid;
    // Two tapering locks sweep behind the ears and curl forward over the capelet.
    for (const p of path([[9,B+10,-3],[11,B+6,-5],[11,B-3,-5],[10,B-9,0],[8,B-12,5],[7,Wt,7]])) {
      const w = 2.15 * (1 - p.k ** 4) + .32;
      hair.ell(s*p.x,p.y,p.z,w,1.1,w,0xd2cde6);
      hair.ell(s*(p.x-.45),p.y,p.z+w*.6,w*.65,1,w*.55,0xeeeafa);
      hair.set(s*(p.x+w*.7),p.y,p.z+w*.55,0xbab6d4);
    }
    for (let i=0;i<7;i++) {
      const x=s*(W+1+i), y=B+5+Math.round(i*.45);
      for (let j=0;j<=Math.round((6-i)*.55);j++)
        head.set(x,y+j,1,j===1 && i<5 ? 0xd59881 : r.skin);
    }
    head.set(s*8,B+5,2,gilt);
    head.line(s*8,B+4,2,s*8,B+2,2,garnet);
    head.set(s*8,B+3,3,0xf25458);
    const sleeve=P['fArm'+side].grid;
    repaint(sleeve,(x,y,z)=>y>=Wr && y<=Wr+3 ? y===Wr+2 ? gilt : braid : null);
    repaint(P['shin'+side].grid,(x,y,z)=>y<3 ? 0x523325 : y<14 ? y===12||y===5 ? 0x67442e : 0x946646 : hose);
    repaint(P['thigh'+side].grid,()=>hose);
  }
  carve(skirt,(x,y)=>y<Hp-8);
  repaint(skirt,(x,y,z)=>y<=Hp-7 ? braid : Math.cos(14*Math.atan2(x,z))>.65 ? fold : pearl);
  repaint(coat,(x,y,z)=>y<=Wt+1 ? hose : z>0 && Math.abs(x)<2 && y%4<2 ? hose : pearl);
  for (let i=0;i<=11;i++) {
    const y = Math.round(Hp)-8+i, w = 10-i*.35;
    skirt.ell(0,y,0,w,.55,w*.69,(x,_,z)=> i<2 ? (i ? gilt : braid) : Math.cos(14*Math.atan2(x,z))>.64 ? fold : pearl);
  }
  coat.ell(0,Wt+1,0,6,.86,4,hose);
  coat.box(-1,Wt,5,1,Wt+1,5,braid);
  // Flared shoulders, open front and a double gold border.
  for (let y=Wt+2;y<=top+1;y++) {
    const t=(top+1-y)/(top-Wt-1);
    for (let i=0;i<120;i++) {
      const a=i*TAU/120, x=Math.sin(a)*(6+5*t), z=Math.cos(a)*(4.5+2*t);
      if (z>0 && Math.abs(x)<1+1.5*t) continue;
      const edge=z>0 && Math.abs(x)<2+1.5*t;
      coat.set(x,y,z,edge || y===Wt+2 ? braid : y===Wt+3 ? gilt : Math.cos(a*12)>.83 ? fold : pearl);
    }
  }
  for (let y=top;y<B;y++) coat.ell(0,y,0,4,1,4,y===top || y===B-1 ? braid : pearl);
  coat.ell(0,top+1,4,1.1,1.1,1,garnet);
  return ['tuftL','tuftR'];
}

function crescentGrid() {
  const g=new VX.Grid();
  g.jit=.02;
  for (let y=-28;y<=33;y++) {
    g.set(0,y,0,y < -24 || y>29 ? braid : 0x742531);
    g.set(-1,y,0,y < -24 || y>29 ? gilt : 0xac4033);
  }
  g.line(0,32,0,0,47,0,braid);
  for (let i=0;i<=90;i++) {
    const a=.72+i*(TAU-1.44)/90, x=8*Math.cos(a), y=40+8*Math.sin(a);
    g.ell(x,y,0,1.25,1.25,1,i>56 && i<69 ? 0x9f2930 : braid);
    g.set(x,y,1,gilt);
  }
  g.ell(0,40,0,4,4,2,braid);
  g.ell(0,40,0,3.2,3.2,3.2,garnet);
  g.ell(0,39,3,2,1.6,1,0x790e25);
  g.set(-1,42,3,glow(0xffb491));
  g.line(-5,34,0,-6,28,0,garnet);
  g.line(-6,28,0,-4,24,0,0x86202c);
  return g;
}


// ================================================================================================ Trap Trick
// The owner's own character (the Trap Trick game, reference/ character sheets): a mane of bright pink curls under a
// black top hat (a heart card in the band, a big blue bow, a card charm on a thread), a navy puff-sleeved bodice with
// a white jabot and a gem bow tie, a black corset with pink buttons, a navy waist bow with a red gem, a poofy tiered
// skirt (periwinkle pleats, a band of playing cards, then blue, white, navy and lilac ruffles), a big bow at the back
// whose tails end in cards, mismatched stockings (dark argyle on her right, white harlequin lattice on her left), blue
// ankle bows and black platform Mary Janes. Her deck is in her right hand and her umbrella in her left.
const TT = { hair: 0xf2559f, hairL: 0xff8cc6, hairD: 0xb83470, skin: 0xffe2cf, navy: 0x1e2260, navyD: 0x131641, navyL: 0x2f3889,
  black: 0x17151d, blackL: 0x2b2733, pink: 0xff7fb8, white: 0xf7f4fd, whiteD: 0xd6d4e6, peri: 0x8d9ef2, periD: 0x6b7bd4,
  blue: 0x3a5fe0, blueL: 0x6f90ff, blueD: 0x2440a8, lilac: 0xbaa3ea, lilacD: 0x977fcc, red: 0xd8203a, gem: 0xe8284c, gold: 0xe8c040 };
const trapTrickLook = () => ({ fem: true, skin: TT.skin, hair: TT.hair, style: 'long', eye: 0x7a4fc4, dress: TT.navy,
  shirt: TT.navy, legs: TT.white, gloves: TT.white, shoes: TT.black, boots: TT.black, trim: TT.white });
// a playing card standing in a grid at (x, y, z), facing +z (w x h), with a pip of col in the middle
function cardAt(g, x, y, z, w, h, col, nx = 0) {
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    const edge = i === 0 || j === 0 || i === w - 1 || j === h - 1, mid = Math.abs(i - (w - 1) / 2) < 1 && Math.abs(j - (h - 1) / 2) < 1;
    g.set(x + i + nx * 0, y + j, z, edge ? TT.whiteD : mid ? col : TT.white);
  }
}
function trapTrick(M, r) {
  const P = M.parts, tor = P.torso.grid, hd = P.head.grid, sk = P.skirt.grid, b = r.b, { B, W, FZ, Z0, HR, Wt, K } = r, top = r.topRow;
  // ---------------------------------------------------------------- the tiered skirt, to the knee
  carve(sk, () => true);
  const st = Wt - 1, hem = Math.max(2, K + 1), span = Math.max(4, st - hem);
  const R = (t) => b.hipW + 0.8 + 6.4 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) + (t > 0.56 ? (t - 0.56) * 3.2 : 0);
  for (let y = hem; y <= st; y++) {
    const t = (st - y) / span, rx = R(t), rz = rx * 0.86;
    for (let x = -Math.ceil(rx) - 2; x <= Math.ceil(rx) + 2; x++) for (let z = -Math.ceil(rz) - 2; z <= Math.ceil(rz) + 2; z++) {
      const th = Math.atan2(x, z), ruf = t > 0.56 ? 0.7 * Math.max(0, Math.sin(th * 20 + y * 1.3)) : 0;
      const ex = rx + ruf, ez = rz + ruf;
      if ((x / (ex + 0.45)) ** 2 + (z / (ez + 0.45)) ** 2 > 1) continue;
      if (y < st && (x / (ex - 1.4)) ** 2 + (z / (ez - 1.4)) ** 2 < 1) continue;
      let c;
      if (t < 0.42) c = Math.cos(th * 16) > 0.1 ? TT.peri : TT.periD;
      else if (t < 0.56) {
        // a band of cards side by side, each with a red or a black pip
        const k = (th / TAU + 1) * 14, i = Math.floor(k), f = k - i, row = (t - 0.42) / 0.14;
        c = f < 0.12 || row < 0.12 || row > 0.88 ? TT.whiteD : Math.abs(f - 0.55) < 0.2 && Math.abs(row - 0.5) < 0.22 ? (i & 1 ? TT.red : TT.black) : TT.white;
      } else if (t < 0.68) c = ruf > 0.35 ? TT.blueL : TT.blue;
      else if (t < 0.79) c = ruf > 0.35 ? TT.white : TT.whiteD;
      else if (t < 0.9) c = ruf > 0.35 ? TT.navyL : TT.navy;
      else c = ruf > 0.35 ? TT.lilac : TT.lilacD;
      sk.set(x, y, z, c);
    }
  }
  // ---------------------------------------------------------------- the bodice, the corset, the jabot and the bow tie
  repaint(tor, (x, y, z) => (y <= Wt + 5 ? (z > 0 && x === 0 && (y - Wt) % 2 === 1 ? TT.pink : H(x, y, z) < 0.12 ? TT.blackL : TT.black) : H(x, y, z) < 0.1 ? TT.navyL : TT.navy));
  for (let y = Wt + 6; y <= top - 1; y++) for (const x of [-1, 0, 1]) { const z = frontZ(tor, x, y); if (z != null) tor.set(x, y, z + 1, (y + x) & 1 ? TT.white : TT.whiteD); }
  for (let y = top - 4; y <= top - 1; y++) { const z = frontZ(tor, 0, y); if (z != null) { tor.set(-2, y, z, TT.white); tor.set(2, y, z, TT.white); tor.set(0, y, z + 2, TT.whiteD); } }
  { const z = (frontZ(tor, 0, top) ?? 3) + 1;
    for (const s of [-1, 1]) tor.ell(s * 1.8, top, z, 1.3, 0.9, 0.7, TT.blue);
    tor.ell(0, top, z + 0.4, 0.7, 0.7, 0.7, TT.gem); }
  // the navy bow at her waist, a red gem in its knot, its ribbons hanging over the pleats
  { const z = (frontZ(tor, 0, Wt + 1) ?? 3) + 1;
    for (const s of [-1, 1]) tor.ell(s * 2.4, Wt + 1, z, 2, 1.3, 0.8, TT.navyL);
    tor.ell(0, Wt + 1, z + 0.6, 0.9, 0.9, 0.8, TT.gem);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const zz = (frontZ(sk, s * (1 + i * 0.25), st - i) ?? 6) + 1; sk.set(Math.round(s * (1 + i * 0.25)), st - i, zz, TT.navyL); } }
  // the big bow at the back, its two tails ending in cards
  { const zb = (backZ(tor, 0, Wt + 1) ?? -3) - 1;
    for (const s of [-1, 1]) tor.ell(s * 4.2, Wt + 2, zb, 3.6, 2.6, 1.3, (x, y) => (Math.abs(y - Wt - 2) > 1.8 ? TT.navyD : TT.navy));
    tor.ell(0, Wt + 2, zb - 0.5, 1.3, 1.5, 1.2, TT.navyD);
    for (const s of [-1, 1]) {
      let last = null;
      for (let i = 0; i <= 13; i++) { const y = st - i, x = s * (1.5 + i * 0.32), zz = (backZ(sk, Math.round(x), y) ?? -7) - 1; sk.set(Math.round(x), y, zz, TT.navy); sk.set(Math.round(x) + s, y, zz, TT.navyD); last = [Math.round(x), y, zz]; }
      if (last) cardAt(sk, last[0] - 1, last[1] - 4, last[2] - 1, 3, 4, s > 0 ? TT.red : TT.black);
    }
  }
  // puffed sleeves at the shoulders, white cuffs at the wrists
  for (const s of [-1, 1]) {
    const n = s > 0 ? 'L' : 'R', ua = P['uArm' + n].grid, fa = P['fArm' + n].grid, ax = s * r.armX;
    let hi = -99; ua.each((x, y) => { if (y > hi) hi = y; });
    ua.ell(ax, hi - 2, 0, b.uaR + 2.2, 3.2, b.uaR + 2, (x, y, z) => (Math.cos(Math.atan2(x - ax, z) * 6) > 0.4 ? TT.navyL : TT.navy));
    const cy = Math.round(r.Wr + 1);
    for (let a = 0; a < 22; a++) { const th = (a / 22) * TAU, rr = b.foR + 1; fa.set(ax + Math.sin(th) * rr, cy, Math.cos(th) * rr, a & 1 ? TT.white : TT.whiteD); }
  }
  // ---------------------------------------------------------------- her stockings, ankle bows and platform shoes
  for (const s of [-1, 1]) {
    const n = s > 0 ? 'L' : 'R', right = n === 'R';
    const sock = (x, y) => right ? (((x + y) & 3) === 0 || ((x - y) & 3) === 0 ? 0x403a5c : 0x1f1b2c) : (((x + y) & 3) === 0 || ((x - y) & 3) === 0 ? 0x2b2733 : TT.white);
    repaint(P['thigh' + n].grid, (x, y) => sock(x, y));
    repaint(P['shin' + n].grid, (x, y) => (y < 3 ? (y === 0 ? TT.blackL : TT.black) : sock(x, y)));
    const sh = P['shin' + n].grid; let cx = 0, nn = 0; sh.each((x, y) => { if (y === 4) { cx += x; nn++; } }); cx = nn ? cx / nn : s * 2;
    const fz = frontZ(sh, Math.round(cx), 4) ?? 2;
    sh.ell(cx - 1.1, 4, fz + 0.5, 1, 0.7, 0.6, TT.blue); sh.ell(cx + 1.1, 4, fz + 0.5, 1, 0.7, 0.6, TT.blue); sh.set(Math.round(cx), 4, fz + 1, TT.blueD);
  }
  // ---------------------------------------------------------------- her hair: a mane of curls
  let topY = -99; hd.each((x, y) => { if (y > topY) topY = y; });
  const cz = r.hcz ?? (FZ + Z0) / 2;
  for (let i = 0; i < 120; i++) {
    const u = H(i, 3, 7), v = H(i, 11, 2), th = Math.PI * (0.32 + u * 1.36) * (i & 1 ? 1 : -1); // round the sides and the back, not over her face
    const y = topY - 1 - v * (topY - B + 12), down = (topY - y) / (topY - B + 12);
    const rad = W + 1.2 + down * 2.2 + Math.max(0, -Math.cos(th)) * 1.5, rr = 1.5 + H(i, 5, 5) * 0.9;
    const x = Math.sin(th) * rad, z = cz + Math.cos(th) * (rad * 0.9) - down * 1.5;
    hd.ell(x, y, z, rr, rr, rr, (qx, qy, qz) => (H(qx, qy, qz) < 0.18 ? TT.hairL : H(qx + 3, qy, qz) < 0.12 ? TT.hairD : TT.hair));
  }
  // curls across her brow, under the brim
  for (let x = -W; x <= W; x += 1.6) hd.ell(x, topY - 3 - (Math.abs(x) > W - 2 ? 1 : 0), FZ - 1.2, 1.2, 1.1, 1, (qx, qy, qz) => (H(qx, qy, qz) < 0.2 ? TT.hairL : TT.hair));
  // ---------------------------------------------------------------- the top hat
  const hy = topY - 1, hz = cz - 0.6;
  for (let x = -W - 4; x <= W + 4; x++) for (let z = -W - 4; z <= W + 4; z++) {
    const d = Math.hypot(x / (W + 3.6), (z) / (W + 3.2));
    if (d <= 1) hd.set(x, hy, Math.round(hz + z), d > 0.9 ? TT.blackL : TT.black);
  }
  const cr = W - 0.6;
  for (let y = hy + 1; y <= hy + 9; y++) for (let x = -W - 1; x <= W + 1; x++) for (let z = -W - 1; z <= W + 1; z++) {
    const d = Math.hypot(x, z), R2 = cr + (y === hy + 9 ? 0.4 : 0);
    if (d > R2 + 0.5 || (y < hy + 9 && d < R2 - 1)) continue;
    hd.set(x, y, Math.round(hz + z), y <= hy + 2 ? (y === hy + 2 ? TT.blueL : TT.blue) : H(x, y, z) < 0.1 ? TT.blackL : TT.black);
  }
  // the big blue bow on the band, on her left, the heart card in the band in front, a card charm on a thread
  hd.ell(cr + 1.2, hy + 3.4, hz - 1.6, 1.2, 2.2, 2.2, TT.blueL); hd.ell(cr + 1.2, hy + 3.4, hz + 1.6, 1.2, 2.2, 2.2, TT.blue); hd.ell(cr + 1.6, hy + 3.4, hz, 0.9, 1, 1, TT.blueD);
  cardAt(hd, -3, hy + 2, Math.round(hz + cr + 0.6), 3, 5, TT.red);
  for (let i = 1; i <= 4; i++) hd.set(-(W + 3), hy - i, Math.round(hz + 1), 0x8a8494);
  cardAt(hd, -(W + 4), hy - 8, Math.round(hz + 1), 3, 4, TT.black);
  return [];
}
// her deck, in the hand: a little fanned stack of cards with navy argyle backs and a gold heart
function cardsGrid() {
  const g = new VX.Grid(); g.jit = 0.02;
  for (let k = -2; k <= 2; k++) {
    const a = k * 0.22;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) {
      const lx = i - 2, lz = j + 1, x = Math.round(lx * Math.cos(a) - lz * Math.sin(a) * 0.15), z = Math.round(lz * Math.cos(a) + lx * Math.sin(a));
      const back = k < 2, edge = i === 0 || i === 4 || j === 0 || j === 7;
      g.set(x, k * 0.5 + 1, z, edge ? TT.white : back ? (((i + j) & 1) ? TT.navy : TT.navyL) : (Math.abs(i - 2) < 1 && Math.abs(j - 4) < 1 ? TT.red : TT.white));
    }
  }
  g.set(0, 2.5, 5, TT.gold);
  return g;
}
// her umbrella, furled, in the off hand, carried like a cane (drawn in the shield's frame, y up): navy panels of
// playing cards, a curled black handle above her fist, a gold tip at her feet
export function umbrellaGrid() {
  const g = new VX.Grid(); g.jit = 0.02;
  for (let y = -27; y <= 3; y++) g.set(1, y, 0, TT.black);
  for (let k = 0; k <= 12; k++) { const th = (k / 12) * Math.PI; g.set(1, 3 + Math.sin(th) * 2.6, (1 - Math.cos(th)) * 1.7, TT.black); }
  for (let y = -23; y <= -4; y++) {
    const rr = 1.1 + Math.sin(((y + 23) / 19) * Math.PI) * 1.5;
    for (let a = 0; a < 16; a++) {
      const th = (a / 16) * TAU, x = 1 + Math.cos(th) * rr, z = Math.sin(th) * rr, panel = Math.floor((th / TAU) * 6 + (y + 23) * 0.08);
      g.set(x, y, z, ((y + 30) % 6 === 0 && a % 4 === 1) ? (panel & 1 ? TT.red : TT.white) : panel % 3 === 0 ? TT.navyL : TT.navy);
    }
  }
  for (let y = -30; y <= -28; y++) g.set(1, y, 0, TT.gold);
  return g;
}

export const CANON = {
  rimuru_human:{look:()=>tempestLook(false),dress:(M,r)=>tempestDress(M,r,false)},
  rimuru_lord:{look:()=>tempestLook(true),dress:(M,r)=>tempestDress(M,r,true)},
  frieren: { look: frierenLook, dress: frieren },
  trap_trick: { look: trapTrickLook, dress: trapTrick },
  demiurge: { look: demiurgeLook, dress: (M, r) => demiurge(M, r, false) },
  demiurge_demon: { look: demiurgeLook, dress: (M, r) => demiurge(M, r, true) },
  jaldabaoth: { look: demiurgeLook, dress: (M, r) => demiurge(M, r, false, true) },
  cocytus: { look: cocytusLook, dress: cocytus },
  shalltear: { look: shalltearLook, dress: shalltearGown },
  shalltear_armor: { look: armourLook, dress: shalltearArmour },
  shalltear_true: { look: trueLook, dress: shalltearTrue },
  albedo: { look: albedoLook, dress: albedo },
  albedo_armor: { look: albedoArmourLook, dress: albedoArmour },
  aura: { look: auraLook, dress: aura },
  mare: { look: mareLook, dress: mare },
  victim: { look: victimLook, dress: victim },
  pandora: { look: pandoraLook, dress: pandora },
  gargantua: { look: gargantuaLook, dress: gargantua },
  // Rudeus's four outfits and his Magic Armor (render/greyvox.js)
  ...GREY_CANON,
};
// their weapons (named by "metal"): the parasol, Decapitation Fang, the Spuit Lance, Albedo's bardiche, Mare's staff
export const CANON_METALS = new Set(['crescent', 'parasol', 'fang', 'spuit', 'bardiche', 'yggdrasil', 'cards', ...GREY_METALS]);
export function canonWeapon(metal) {
  if (GREY_METALS.has(metal)) return greyWeapon(metal); // Aqua Heartia, the Magic Armor's gatlings
  if (metal === 'crescent') return crescentGrid();
  if (metal === 'cards') return cardsGrid();
  if (metal === 'parasol') return parasolGrid();
  if (metal === 'spuit') return spuitGrid();
  if (metal === 'bardiche') return bardicheGrid();
  if (metal === 'yggdrasil') return yggdrasilGrid();
  return fangGrid();
}
// Decapitation Fang: a silver halberd: a long steel shaft banded in blue, a crescent axe, a hook behind, a long spike
function fangGrid() {
  const g = new VX.Grid(); g.jit = 0.02;
  const ST = 0xb8c0cc, STD = 0x6a7280, STL = 0xeef4fa, BLUE = 0x2a3a5a;
  g.box(0, 0, -26, 0, 0, 50, (x, y, z) => (z % 12 === 0 ? STD : ST));
  for (let z = -4; z <= 4; z++) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, BLUE);
  for (let z = -30; z <= -27; z++) g.set(0, 0, z, STL);
  g.box(-1, -1, 48, 1, 1, 52, STD);
  for (const z of [46, 53]) g.box(-1, -1, z, 1, 1, z, BLUE);
  for (let z = 44; z <= 60; z++) {
    const w = Math.round(9 * Math.sin((Math.PI * (z - 44)) / 16) + 2);
    for (let y = 1; y <= w; y++) g.set(0, -y, z, y >= w - 1 ? STL : y <= 2 ? STD : ST);
  }
  for (let y = 1; y <= 5; y++) g.set(0, y, 52, ST);
  for (let z = 52; z <= 56; z++) g.set(0, 6, z, z === 56 ? STL : ST);
  for (let z = 53; z <= 68; z++) { const w = z < 57 ? 2 : Math.round((2 * (68 - z)) / 11); for (let y = -w; y <= w; y++) g.set(0, y, z, Math.abs(y) === w ? STL : ST); if (w > 0) { g.set(1, 0, z, ST); g.set(-1, 0, z, ST); } }
  return g;
}
