// A piece of equipment's picture (the equipment slots, ui/ui.js tab_inv): the weapon or shield itself, a trinket's own
// little model (render/trinkets.js), or what is worn, on a plain dark stand, exactly as the game dresses people in it.
// Lit and framed like the classes' pictures (render/classpic.js), on a ground of its rarity's colour: a ring behind a
// Legendary or Divine piece, rays behind a World one. Drawn once and kept by render/thumbs.js ('item:<id>', and
// 'item:<id>~<hex>' for clothes in their wearer's own colour).
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { dressedFigure, heldGeos, BREW_COL, FOLK_S as S } from './folk.js';
import { setLook, wearSets, KIT } from './setgear.js';
import { WORN } from './worn.js';
import { shoot, lay } from './classpic.js';
import { sigOf, SIGNATURE } from './signature.js';
import { TRINKETS } from './trinkets.js';
import { GOODS } from './goods.js';
import { packPic, PACK_PICS } from '../data/packpics.js';
import { WORN_PICS, TRINKET_PICS, SHIELD_PICS } from '../data/gearpics.js';
import { ITEMS, RARITY_COLOR, isEquip } from '../data/items.js';

const { sin, cos, PI, hypot, abs, round, max, min } = Math, TAU = PI * 2, H = VX.hash3, lit = VX.glow;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], cl = (v) => max(0, min(255, round(v)));
const rgb = (r, g, b) => (cl(r) << 16) | (cl(g) << 8) | cl(b);
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };

// the stand: a smooth dark figure with no face
const STAND = { blank: true, noHair: true, eyes: 0x101010 }, SKIN = 0x3e3a4c;
const stand = (sp) => ({ race: 'doppelganger', face: 'smooth', sex: 'm', skin: SKIN, hair: SKIN, shirt: SKIN, pants: SKIN, armor: 'cloth', armorCol: SKIN, helm: 'none', weapon: 'none', ...sp });

// What people are not drawn wearing, put on the stand (data/gearpics.js WORN_PICS)
const PUT = {
  spurs(M, r, col) { for (const [n, s] of [['L', 1], ['R', -1]]) { const g = M.parts['foot' + n]?.grid || M.parts['shin' + n].grid, x = s * r.b.legX; g.line(x, 3, -3, x, 3, -6, col); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.set(x, 3 + sin(a) * 1.8, -7 + cos(a) * 1.8, tint(col, 0.35)); } } },
  // on the face: a velvet half-mask, the weeping mask, spectacles
  facepiece(M, r, kind, col, trim) {
    const g = M.parts.head.grid, W = r.W, eye = r.B + 7, at = (x, y) => (r.frontOf(g, round(x), round(y)) ?? r.FZ) + 1;
    if (kind === 'glasses') { for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.set(s * 3.4 + sin(a) * 2.6, eye + cos(a) * 2.6, r.FZ + 2, col); } for (const s of [-1, 1]) { for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (hypot(x, y) < 2.3) g.set(round(s * 3.4 + x), eye + y, r.FZ + 2, x - y < -1 ? 0xffffff : lit(trim)); g.box(s * (W + 1), eye + 1, r.hcz, s * (W + 1), eye + 1, r.FZ + 2, col); } g.box(-1, eye, r.FZ + 2, 1, eye, r.FZ + 2, col); return; }
    const up = [];
    if (kind === 'half') for (let x = -W; x <= W; x++) for (let y = eye - 4; y <= eye + 4; y++) { const low = eye - 3 + abs(abs(x) - 3) * 0.5, hi = eye + 2 + abs(x) * 0.28; if (y < low || y > hi) continue; if (hypot(abs(x) - 3, (y - eye) * 1.5) < 1.7) continue; up.push([x, y, at(x, y), y >= hi - 1 || y <= low + 0.6 ? trim : col]); }
    if (kind === 'envy') for (let x = -W; x <= W; x++) for (let y = r.B; y <= eye + 6; y++) { if (hypot(x / (W + 0.4), (y - eye + 0.5) / 7.6) > 1) continue; const ax = abs(x), e = ax >= 2 && ax <= 4 && abs(y - eye - 0.5 + (ax - 3) * 0.6) < 1, tear = ax === 3 && y < eye - 1 && y > r.B + 1, mouth = ax <= 3 && abs(y - (r.B + 3) + ax * 0.5) < 0.8, brow = ax >= 1 && ax <= 5 && abs(y - (eye + 2.4 + (ax - 3) * 0.5)) < 0.6; up.push([x, y, at(x, y), e || mouth ? 0x1a0808 : tear ? trim : brow ? 0x6a3a2a : hypot(x / (W + 0.4), (y - eye + 0.5) / 7.6) > 0.86 ? shade(col, 0.78) : col]); }
    for (const q of up) g.set(...q);
  },
  // a cloak, seen from behind, and what it is made of
  cloak(M, r, col, kind, b) {
    const zb = (r.backOf(M.parts.torso.grid, 0, r.topRow - 3) ?? -3) - 1, g = M.part('cape', 'torso', [0, r.topRow, zb]).grid || M.parts.cape.grid, bot = round(r.K - 2), trim = shade(col, 0.62), h = r.topRow - bot, P = [];
    for (let y = bot; y <= r.topRow + 1; y++) {
      const t = min(1, max(0, (r.topRow - y) / h)), hw = round(r.chestX + 1.4 + t * 5);
      for (let x = -hw; x <= hw; x++) {
        const fold = cos(x * 0.85 + t * 0.6), z = round(zb - 0.6 - t * 2 - fold * 0.7 * t + (abs(x) / hw) ** 3 * 3), n = H(x, y, 1), low = y <= bot + 1;
        let c = low ? trim : fold < -0.5 ? shade(col, 0.8) : fold > 0.85 ? tint(col, 0.12) : n < 0.1 ? shade(col, 0.9) : col;
        if (kind === 'lined' && (low || abs(x) >= hw - 1)) c = b;
        if (kind === 'mist') { if (t > 0.6 && n < (t - 0.6) * 1.7) continue; if (n > 0.86) c = tint(col, 0.3); else if ((y + round(sin(x * 0.4) * 2)) % 7 === 0) c = b; }
        if (kind === 'mottle') { const m = H(x >> 2, y >> 2, 5); if (m < 0.3) c = b; else if (m > 0.82) c = shade(col, 0.68); }
        if (kind === 'fur' || kind === 'mane') { if (low && n < 0.4) continue; c = n < 0.2 ? shade(col, 0.72) : n > 0.8 ? tint(col, 0.3) : col; if (abs(x) < 2 && kind === 'fur') c = shade(col, 0.62); }
        if (kind === 'patches') c = [col, b, 0xe8c040, 0x4a9a50, 0xf0e8d8, 0x8a4aa0][Math.floor(H((x + 40) >> 2, (y + (((x + 40) >> 2) & 1) * 2) >> 2, 9) * 6)], (((x + 40) & 3) === 0 || ((y + (((x + 40) >> 2) & 1) * 2) & 3) === 0) && n < 0.55 && (c = shade(c, 0.66));
        if (kind === 'feathers') { const w = (y & 3), k = (x + ((y >> 2) & 1) * 2 + 80) & 3; c = w === 0 ? (k === 0 ? shade(b, 0.9) : b) : k === 0 ? tint(b, 0.3) : tint(col, 0.2); }
        if (kind === 'leaves' || kind === 'rot') { if (low && n < 0.55) continue; }
        if (kind === 'leaves') c = [col, b, shade(col, 0.7), tint(col, 0.2)][Math.floor(H(x >> 1, y >> 1, 4) * 4)];
        if (kind === 'rot') { const m = sin(x * 0.7 + y * 0.35) + sin(y * 0.6 - x * 0.2); c = abs(m) < 0.12 ? lit(b) : m > 1 ? shade(col, 0.6) : n < 0.16 ? 0x5a4a50 : col; if (t > 0.5 && H(x >> 1, y >> 2, 8) < (t - 0.5) * 0.6) continue; }
        g.set(x, y, z, c); if (t < 0.12) g.set(x, y, z + 1, col);
        P.push([x, y, z]);
      }
    }
    const on = (q) => P[Math.floor(H(q, 7, 3) * P.length)];
    if (kind === 'eyes') for (let j = 0; j < 7; j++) for (let i = -2; i <= 2; i++) { const y = round(r.topRow - 5 - j * h / 7.4), x = round((i + (j & 1) * 0.5) * (4 + j * 0.5)), p = P.find((q) => q[0] === x && q[1] === y); if (!p) continue; for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const q = hypot(u, v * 0.85); if (q < 2.3) g.set(x + u, y + v, p[2] - 1, q < 0.8 ? 0x141a5a : q < 1.5 ? lit(0x40a8ff) : 0xe0b040); } }
    if (kind === 'leaves') for (let i = 0; i < 90; i++) { const [x, y, z] = on(i), c = [0x6a8a3a, b, 0x4a5a2a][i % 3]; for (let k = 0; k < 4; k++) g.set(x + (k & 1), y - k, z - 1 - (k >> 1), k ? c : tint(c, 0.25)); }
    if (kind === 'fur' || kind === 'mane') for (let i = 0; i < 120; i++) { const [x, y, z] = on(i); g.set(x, y, z - 1, tint(col, 0.2)); g.set(x, y - 1, z - 1, shade(col, 0.85)); }
    // what goes over the shoulders: a hood laid back, a ruff of fur, a mane
    const T = M.parts.torso.grid, big = kind === 'mane' ? 1.5 : kind === 'fur' ? 1.15 : 1;
    T.ell(0, r.topRow + 0.5, -0.5, r.chestX + 2.6, 3.4 * big, r.b.dC + 2.6 * big, (x, y, z) => (y < r.topRow - 2.6 * big ? -1 : kind === 'fur' || kind === 'mane' ? (H(x, y, z) < 0.35 ? shade(b, 0.78) : b) : kind === 'feathers' ? ((x + y) & 1 ? b : 0xffffff) : kind === 'rot' ? (H(x, y, z) < 0.12 ? lit(b) : shade(col, 0.8)) : H(x, y, z) < 0.12 ? shade(col, 0.85) : kind === 'lined' && y > r.topRow + 2 ? b : tint(col, 0.06)));
    if (['plain', 'mottle', 'mist', 'leaves'].includes(kind)) T.ell(0, r.topRow + 1.6, -r.b.dC - 2.4, 5.4, 3.8, 3.2, (x, y, z) => (H(x, y, z) < 0.14 ? shade(col, 0.8) : y > r.topRow + 3 ? trim : tint(col, 0.05)));
    if (kind === 'mane') for (const s of [-1, 1]) T.ell(s * 4, r.topRow + 5, -3, 1.8, 2, 1.4, col);
  },
};
const put = (M, r, pieces) => { for (const [k, ...how] of pieces) (PUT[k] || WORN[k] || KIT[k]).call({ extras: [] }, M, r, ...how); };

// what of the figure each slot's picture shows, and how it is turned to us
const SHOW = {
  body: [['torso', 'hips', 'skirt', 'skirtF', 'skirtB', 'uArmL', 'uArmR', 'fArmL', 'fArmR'], -0.42],
  head: [['head', 'hat', 'tuftL', 'tuftR'], -0.55],
  feet: [['shinL', 'shinR', 'footL', 'footR'], -0.75],
  cloak: [['torso', 'cape'], PI - 0.42],
  front: [['torso', 'hips'], -0.42], // a tabard, a scarf
};
const slotOf = (I) => (I.type === 'acc' ? 'acc' : I.slot);
function figure(I, col) {
  const slot = slotOf(I), v = I.vis || {}, pieces = WORN_PICS[plain(I)] || [];
  const sp = stand({});
  if (slot === 'body') { sp.armor = v.armor || 'cloth'; sp.armorCol = v.armorCol ?? col ?? (I.wc === 'cloth' ? 0x8a7452 : undefined); delete sp.shirt; if (col != null) sp.shirt = col; else if (sp.armor === 'cloth') sp.shirt = 0x8a7452; if (v.gown) sp.gown = v.gown; if (sp.armor === 'dress') sp.sex = 'f'; }
  if (slot === 'head' && v.helm) sp.helm = v.helm;
  if (slot === 'cloak' && !pieces.length) pieces.push(['cloak', v.cape ?? 0x4a3a2a, 'plain', 0x3a2a1a]);
  const worn = I.set ? { ...sp, sets: { [slot]: [I.set, I.grade] } } : sp, full = I.set ? setLook(worn) : worn;
  const { M, r } = dressedFigure(full, STAND);
  put(M, r, pieces);
  // a boot is cut off where it ends: at the highest row with much on it that is not the bare stand's
  if (slot === 'feet') {
    const bare = dressedFigure(stand({}), STAND).M, names = SHOW[slot][0].filter((n) => M.parts[n]);
    const rows = new Map(); let top = -99;
    for (const n of names) M.parts[n].grid.each((x, y, z, c) => { if (bare.parts[n]?.grid.get(x, y, z) !== c) rows.set(y, (rows.get(y) || 0) + 1); });
    for (const [y, n] of rows) if (n > 14 && y > top) top = y;
    for (const n of names) { const g = M.parts[n].grid, gone = []; g.each((x, y, z) => { if (y > top) gone.push([x, y, z]); }); for (const q of gone) g.del(...q); }
  }
  return { M, r, slot: slot === 'cloak' && !M.parts.cape ? 'front' : slot };
}
function build(I, col, mats) {
  const { M, r, slot } = figure(I, col), [names, turn] = SHOW[slot], root = new THREE.Group(), inner = new THREE.Group();
  for (const n of names) {
    const P = M.parts[n]; if (!P?.grid.size) continue;
    const pair = VX.meshGrid(P.grid, S, { offset: P.pivot, yaw: P.yaw }), side = n.endsWith('L') ? 1 : n.endsWith('R') ? -1 : 0, g = new THREE.Group();
    if (pair.lit) g.add(new THREE.Mesh(pair.lit, mats[0])); if (pair.glow) g.add(new THREE.Mesh(pair.glow, mats[1]));
    g.position.set(P.pivot[0] * S, P.pivot[1] * S, P.pivot[2] * S); g.rotation.y = P.yaw || 0;
    // a pair of boots, one a little before the other
    if (slot === 'feet') { g.position.x += side * 0.8 * S; g.position.z += side * -2.4 * S; }
    g.userData.own = pair; inner.add(g);
  }
  inner.rotation.y = turn; root.add(inner);
  return root;
}
// the id its picture is found by: the plain piece it was made from (tempered, combined and rune-carved ones look the same)
const plain = (I) => { let k = I; for (let i = 0; i < 4 && k; i++) { const b = ITEMS[k.plain] || ITEMS[k.base]; if (!b || b === k) break; k = b; } return (k || I).id; };
const parse = (key) => { const [id, col] = key.split('~'); return [ITEMS[id], col ? parseInt(col, 16) : null]; };
export const hasGearPic = (key) => { const I = parse(key)[0]; return !!I; };
// What to ask render/thumbs.js for: a plain cloth garment is shown in the wearer's own colour, as on them.
export const gearKey = (id, look) => { const I = ITEMS[id]; if (!I) return null; const c = I.slot === 'body' && I.wc === 'cloth' && !I.set ? (I.vis?.armor === 'dress' ? look?.dye : I.vis?.armorCol == null ? look?.dye ?? look?.shirt : null) : null; return `item:${plain(I)}${c != null ? '~' + c.toString(16) : ''}`; };

// The gloves of an armour set, in the colours its wearer's are drawn in (render/setgear.js): what most of the hand is,
// its cuff, and any light on it.
function setGloves(I) {
  const sp = stand({ sets: { hands: [I.set, I.grade] } }), on = dressedFigure(setLook(sp), STAND).M, off = dressedFigure(stand({}), STAND).M, all = new Map(), rows = new Map(); let gem = null, top = -99, low = 99;
  for (const n of ['fArmL', 'handL']) on.parts[n]?.grid.each((x, y, z, c) => {
    if (off.parts[n]?.grid.get(x, y, z) === c) return;
    if (c > 0xffffff || c < 0) { gem = c & 0xffffff; return; }
    if (!rows.has(y)) rows.set(y, new Map()); const R = rows.get(y); R.set(c, (R.get(c) || 0) + 1); all.set(c, (all.get(c) || 0) + 1); if (y > top) top = y; if (y < low) low = y;
  });
  const most = (m) => [...m].sort((a, b) => b[1] - a[1])[0]?.[0], col = most(all) ?? 0x7a5032, cuff = most(rows.get(top) || all) ?? col, h = max(3, min(9, round((top - low) * 0.8)));
  return { col, cuff: cuff === col ? shade(col, 0.72) : cuff, h, plate: I.wc === 'heavy', flare: I.wc === 'heavy' ? 1 : 0.5, ...(I.wc === 'heavy' && I.grade > 0 ? { back: cuff === col ? tint(col, 0.3) : cuff } : {}), ...(gem != null ? { gem } : {}) };
}
// a weapon, shield or trinket as parts laid out by render/classpic.js; null for what is worn
export function gearParts(I) {
  const id = plain(I), v = I.vis || {}, one = (p, layout = 'one') => ({ layout, parts: Array.isArray(p) ? p : [p] });
  if (I.brew && I.type !== 'weapon' && !PACK_PICS[id]) return one({ kind: 'trinket', draw: (g) => TRINKETS.flask(g, { col: BREW_COL[I.brew.col] ?? 0x3a7ae0 }) });
  if (!isEquip(I)) { const [k, o, tilt] = packPic(I); return one({ kind: 'trinket', tilt, draw: (g) => (GOODS[k] || TRINKETS[k])(g, o) }); }
  if (TRINKET_PICS[id]) { const [k, o] = TRINKET_PICS[id]; return one({ kind: 'trinket', draw: (g) => TRINKETS[k](g, o) }); }
  if (I.type === 'acc') return one({ kind: 'trinket', draw: (g) => TRINKETS.ring(g, { band: 0xc8ccd8, gem: 0x8ab8e0, cut: 'round' }) });
  if (I.type === 'shield') {
    const s = SHIELD_PICS[id];
    if (Array.isArray(s)) return one({ kind: 'trinket', draw: (g) => TRINKETS[s[0]](g, s[1]) });
    if (SIGNATURE[v.shield]?.shield) return one({ kind: 'trinket', flat: true, pair: () => heldGeos({ shield: v.shield }).shield }); // (render/legend_shields.js)
    if (v.shield === 'umbrella') return one({ kind: 'trinket', long: true, pair: () => heldGeos({ shield: 'umbrella' }).shield });
    const [k, c] = (s || 'round').split(':');
    return one({ kind: 'shield', metal: k, extra: c || '7a5032' });
  }
  if (I.slot === 'hands') { const own = WORN_PICS[id]?.[0], o = I.set ? setGloves(I) : own ? { col: own[1], ...own[2] } : { col: 0x7a5032 }; return one({ kind: 'trinket', draw: (g) => TRINKETS.gloves(g, o) }); }
  if (I.type !== 'weapon') return null;
  if (v.weapon === 'cards') return one([{ kind: 'card', metal: 'red' }, { kind: 'card', metal: 'blue' }, { kind: 'card', metal: 'violet' }], 'fan');
  if (sigOf(I)) return one({ kind: 'sig', metal: sigOf(I) });
  if (!v.weapon || v.weapon === 'none') return one([{ kind: 'fist', metal: 'cloth' }, { kind: 'fist', metal: 'cloth' }], 'pair');
  if (v.weapon === 'fist') return one([{ kind: 'fist', metal: 'iron' }, { kind: 'fist', metal: 'iron' }], 'pair');
  return one({ kind: v.weapon, metal: v.metal || 'iron' });
}
export function drawGear(R, key) {
  const [I, col] = parse(key), light = parseInt((RARITY_COLOR[I.rarity] || RARITY_COLOR.common).slice(1), 16), pic = gearParts(I);
  const step = I.rarity === 'world' || I.worldItem ? 'wake' : I.rarity === 'legend' || I.rarity === 'divine' ? 'adv' : 'base';
  return shoot(R, (mats) => (pic ? lay(pic, mats) : build(I, col, mats)), light, step);
}
export const GEAR_PIC = { figure, PUT };
