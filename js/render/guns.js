// The six kinds of gun that joined the musket and the pistol (data/guns.js), in the hand frame of render/folk.js
// weaponGrid: the grip at the origin, the barrel along +z over the fist at y = 2, the butt dropping away behind. Every
// shape is this game's own. The metal gives each its colours: walnut and iron, blued steel, white mithril, copper-bright
// orichalcum, night-dark adamantite.
import { VX } from './vox.js';

const shade = (c, k) => { const f = (s) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };

export const GUN_ARMS = new Set(['revolver', 'shotgun', 'rifle', 'repeater', 'assault_rifle', 'hand_cannon']);
const BR = 0xb8902a, BRL = 0xe8c860, DK = 0x24262c, DKL = 0x3a3e46;
// [the stock, its darker grain, the fittings, the fittings lit]
const STOCK = {
  iron: [0x7a4e2a, 0x563618, BR, BRL], steel: [0x5a3420, 0x3e2212, 0xa8aeb8, 0xe0e4ea], mithril: [0xe4e0d4, 0xc4bca8, 0x5a98b0, 0xe8fbff],
  orichalcum: [0x6a2018, 0x48120e, 0xe0b070, 0xffe4a8], adamantite: [0x2a2632, 0x1a1720, 0x8a9ab8, 0xc8d4ec], dark: [0x1a161e, 0x100d14, 0x6a3a8a, 0xa060d0],
  gold: [0xf0e8d8, 0xcfc4ac, 0xd4a82a, 0xf8e070], flame: [0x3a1410, 0x260c0a, 0xd0601a, 0xffb050], cold: [0xd4e4ee, 0xa8c0d0, 0x3a7aa8, 0xe8ffff],
  bone: [0xddd6c3, 0xa89e88, 0x3a3438, 0xf4efe0], silver: [0x3a1216, 0x260a0c, 0xb8bec8, 0xf4f6fa],
};

// A shoulder stock from the wrist back to its butt plate, dropping as it goes: w 1 wide at the wrist, 2 at the butt.
export function stock(g, o) {
  const z0 = o.z0 ?? -17, [a, b] = o.wood;
  for (let z = z0; z <= 0; z++) {
    const k = -z / -z0, drop = Math.round(k * (o.drop ?? 4)), h = 1 + Math.round(k * (o.deep ?? 3)), w = k > 0.35 ? 1 : 0;
    for (let y = -drop - h; y <= 1 - drop; y++) for (let x = -w; x <= w; x++) {
      if (w && (y === -drop - h || y === 1 - drop) && x) continue; // (rounded edges)
      g.set(x, y, z, z <= z0 + 1 ? o.butt : (y * 2 + z + 60) % 7 === 0 ? b : a);
    }
  }
}
// A round barrel of radius r about (0, y) from z0 to z1.
const barrel = (g, y, r, z0, z1, col, x0 = 0) => { for (let z = z0; z <= z1; z++) for (let x = -r; x <= r; x++) for (let dy = -r; dy <= r; dy++) if (x * x + dy * dy <= r * r + (r > 1 ? 1 : 0)) g.set(x0 + x, y + dy, z, typeof col === 'function' ? col(z, x, dy) : dy === r ? shade(col, 1.25) : dy === -r ? shade(col, 0.75) : col); };
const guard = (g, z0, z1, col, low = -3) => { g.box(0, low, z0, 0, low, z1, col); for (let y = low; y <= 0; y++) { g.set(0, y, z0, col); g.set(0, y, z1, col); } g.set(0, -1, z0 + 2, DK); g.set(0, low + 1, z0 + 2, DK); };

export function gunArm(g, type, metal, M) {
  const [md, m, ml] = M, S = STOCK[metal] || STOCK.iron, [wood, grain, fit, fitL] = S, W = [wood, grain];
  switch (type) {
    case 'revolver': {
      // a curved grip, a fat fluted cylinder, the barrel over its ejector rod, a hammer thumbed back
      for (let y = -6; y <= 1; y++) { const z = Math.round(y * 0.42); for (let x = -1; x <= 1; x++) g.box(x, y, z - 2, x, y, z, y === -6 ? fit : x && y % 2 ? grain : wood); }
      g.box(-1, 1, -2, 1, 4, 0, m); g.box(-1, 1, 1, 1, 1, 8, md); g.box(0, 5, 1, 0, 5, 7, m); g.box(-1, 1, 7, 1, 4, 8, m);
      for (let z = 1; z <= 6; z++) for (let x = -2; x <= 2; x++) for (let y = 1; y <= 5; y++) { const r = Math.hypot(x, y - 3); if (r <= 2.3) g.set(x, y, z, z === 1 || z === 6 ? md : (Math.abs(x) + Math.abs(y - 3)) % 2 ? md : ml); }
      barrel(g, 4, 1, 8, 19, m); g.box(0, 2, 9, 0, 2, 16, md); g.set(0, 6, 18, fitL); g.set(0, 4, 19, DK);
      g.box(0, 5, -3, 0, 6, -2, md); g.set(0, 7, -3, ml); guard(g, 1, 5, fit, -2);
      break;
    }
    case 'shotgun': {
      // two short barrels side by side over a deep fore-end, a break action with a hammer to each, a thick stock
      stock(g, { wood: W, butt: fit, z0: -17, drop: 5, deep: 4 });
      g.box(-2, -1, 0, 2, 3, 6, m); for (const s of [-1, 1]) { g.box(s * 2, 0, 1, s * 2, 2, 5, fit); g.box(s, 4, 0, s, 5, 0, md); g.set(s, 6, -1, fitL); }
      for (const s of [-1, 1]) { barrel(g, 2, 1, 7, 37, (z, x, dy) => (z >= 36 ? ml : dy > 0 ? m : md), s * 1.5 > 0 ? 2 : -1); g.set(s > 0 ? 2 : -1, 2, 37, DK); }
      g.box(0, 3, 7, 1, 3, 36, ml); g.set(0, 4, 36, fitL);
      for (let z = 8; z <= 22; z++) for (let x = -2; x <= 3; x++) for (let y = -1; y <= 1; y++) if (!((x === -2 || x === 3) && y === -1)) g.set(x, y, z, z === 8 || z === 22 ? fit : (z + x) % 4 === 0 ? grain : wood);
      guard(g, 1, 7, fit); g.box(0, -1, 2, 0, -2, 2, DK);
      break;
    }
    case 'rifle': {
      // a long slender barrel, a stock that runs most of its length, a bolt with a ball at the end, a brass-ringed glass
      stock(g, { wood: W, butt: DK, z0: -18, drop: 4, deep: 3 });
      g.box(-1, 0, 1, 1, 1, 32, (x, y, z) => (z >= 31 ? fit : (z * 3 + x) % 8 === 0 ? grain : wood)); g.box(0, -1, 3, 0, -1, 26, grain);
      g.box(-1, 2, -1, 1, 3, 8, md); barrel(g, 2, 1, 9, 24, (z, x, dy) => (dy > 0 ? ml : m)); g.box(0, 2, 25, 0, 3, 56, m); g.box(0, 2, 25, 0, 2, 56, md); g.box(-1, 2, 53, 1, 3, 56, ml); g.set(0, 4, 54, fitL);
      g.box(1, 3, 0, 3, 3, 0, ml); g.set(3, 2, 0, ml); // the bolt
      for (let z = -3; z <= 14; z++) { const r = z < 0 || z > 10 ? 1.5 : 1; for (let x = -1; x <= 1; x++) for (let y = 5; y <= 7; y++) if (Math.hypot(x, y - 6) <= r) g.set(x, y, z, z === -3 || z === 14 ? 0x6ac8e8 : z === 0 || z === 10 ? fitL : DK); }
      g.set(0, 4, 1, fit); g.set(0, 4, 9, fit); guard(g, 0, 5, fit, -3);
      for (const z of [18, 30]) g.box(-1, 2, z, 1, 2, z, fit);
      break;
    }
    case 'repeater': {
      // a bright flat-sided receiver, a loop of a lever under the hand, an eight-sided barrel with the shells in a tube below
      stock(g, { wood: W, butt: fit, z0: -16, drop: 5, deep: 3 });
      g.box(-1, 0, 0, 1, 4, 10, (x, y, z) => (x && y >= 1 && y <= 3 && z >= 3 && z <= 7 && (y + z) % 3 === 0 ? fitL : fit)); g.box(-1, 2, 4, -1, 3, 6, DK); // the loading gate
      for (let a = 0; a < 26; a++) { const t = (a / 26) * Math.PI * 2; g.set(0, Math.round(-3.4 + Math.cos(t) * 2.4), Math.round(2.2 + Math.sin(t) * 4.4), a % 3 ? md : m); } // the lever's loop
      g.set(0, -1, 5, DK); g.box(0, 5, -1, 0, 6, 0, md); g.set(0, 6, -2, m);
      for (let z = 11; z <= 42; z++) { for (let x = -1; x <= 1; x++) for (let y = 2; y <= 4; y++) g.set(x, y, z, y === 4 ? ml : x === 0 && y === 3 ? m : md); g.set(0, 1, z, z > 39 ? fit : m); g.set(0, 0, z, z > 39 ? fit : md); }
      g.box(-2, 0, 12, 2, 2, 24, (x, y, z) => (z === 12 || z === 24 ? fit : (z + x + y) % 5 === 0 ? grain : wood)); g.set(0, 5, 41, fitL); g.set(0, 3, 42, DK); g.box(-1, 1, 33, 1, 1, 33, fit);
      break;
    }
    case 'assault_rifle': {
      // YGGDRASIL's idea of a gun: a slab-sided body, a sight along the top, a curved magazine, a shroud with vents cut in it
      const [a, b, L] = metal === 'iron' ? [DKL, DK, m] : metal === 'white' ? [0xe4e8ec, 0xaab2bc, 0xf8fafc] : [m, md, ml];
      for (let y = -6; y <= 0; y++) { const z = Math.round(y * 0.4); g.box(-1, y, z - 2, 1, y, z + 1, y % 2 ? DK : DKL); }
      g.box(-2, 1, -8, 2, 6, 14, (x, y, z) => (Math.abs(x) === 2 && y === 3 && z > -6 && z < 12 ? b : y === 6 ? L : y === 1 ? b : a)); g.box(-2, 2, 3, -2, 4, 8, DK);
      g.box(-1, 2, -20, 1, 5, -9, (x, y, z) => (y === 5 || y === 2 || z < -18 ? a : DK)); g.box(-1, -2, -21, 1, 6, -20, (x, y) => (y % 2 ? DKL : DK)); // the stock
      for (let y = 0; y >= -9; y--) { const z = 8 + Math.round((-y) * (-y) * 0.045); g.box(-1, y, z, 1, y, z + 4, y === -9 ? L : y % 3 === 0 ? b : a); } // the magazine
      g.box(-2, 1, 15, 2, 5, 32, (x, y, z) => (Math.abs(x) === 2 && y === 3 && z % 4 < 2 ? DK : y === 5 ? L : z === 32 ? b : a));
      g.box(0, 3, 33, 0, 4, 44, b); g.box(-1, 2, 41, 1, 5, 45, (x, y, z) => (z === 43 ? DK : L));
      g.box(0, 7, -5, 0, 7, 24, (x, y, z) => (z % 2 ? DK : DKL)); g.box(-1, 8, 0, 1, 10, 6, (x, y, z) => (y === 10 ? L : z === 6 && x === 0 && y === 9 ? VX.glow(metal === 'adamantite' ? 0xff4030 : 0x60e8ff) : DK)); g.box(0, 8, 23, 0, 9, 23, L);
      guard(g, 1, 7, b, -2);
      break;
    }
    case 'hand_cannon': {
      // a ship's gun somebody put a handle on: a fat banded barrel that flares at the mouth, a burning match over the touch-hole
      stock(g, { wood: W, butt: fit, z0: -14, drop: 5, deep: 4 });
      for (let z = -1; z <= 32; z++) { const r = z < 1 ? 2.6 : z > 27 ? 3.4 + (z - 27) * 0.38 : 3.4; for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d > r || (z > 24 && d < r - 1.4)) continue; g.set(x, y + 3, z, z === 32 ? ml : [3, 4, 14, 15, 26].includes(z) ? fit : y > 2 ? ml : y < -2 ? md : m); } }
      for (let x = -1; x <= 1; x++) for (let y = 2; y <= 4; y++) g.set(x, y, 25, DK);
      g.box(0, 7, 5, 0, 8, 5, fitL); g.set(0, 9, 5, VX.glow(0xffa030)); g.box(0, 7, 2, 0, 8, 3, md);
      g.box(-1, -3, 14, 1, -1, 18, (x, y, z) => ((y + z) % 3 === 0 ? grain : wood)); guard(g, -1, 4, fit, -4);
      break;
    }
    default: break;
  }
  return g;
}

// The same, blocky, for the classic models (render/models.js weaponGrid: about two and a half of the voxels above to one).
export function gunArmClassic(g, type, metal, m, md) {
  const [wood, , fit] = STOCK[metal] || STOCK.iron, dk = 0x2a2c32;
  if (metal === 'white') { m = 0xe4e8ec; md = 0xaab2bc; }
  switch (type) {
    case 'revolver': g.box(0, -2, -1, 0, 0, 0, wood).box(-1, 0, 1, 1, 2, 2, md).box(0, 1, -1, 0, 1, 7, m).set(0, 2, -1, dk).set(0, 2, 7, fit); break;
    case 'shotgun': g.box(0, -3, -7, 0, -1, -4, wood).box(0, -1, -3, 0, 0, 0, wood).box(0, 0, 0, 1, 1, 2, fit).box(0, 1, 3, 1, 1, 14, m).box(0, 0, 3, 1, 0, 9, wood); break;
    case 'rifle': g.box(0, -2, -7, 0, -1, -3, wood).box(0, -1, -3, 0, 0, 0, wood).box(0, 0, 0, 0, 0, 13, wood).box(0, 1, -1, 0, 1, 22, md).box(0, 3, 0, 0, 3, 5, dk).set(0, 2, 1, fit).set(0, 2, 4, fit).set(0, 3, 5, 0x6ac8e8); break;
    case 'repeater': g.box(0, -2, -6, 0, -1, -2, wood).box(0, -1, -2, 0, 0, 0, wood).box(0, 0, 0, 0, 2, 3, fit).box(0, 1, 4, 0, 1, 16, md).box(0, 0, 4, 0, 0, 9, wood).box(0, -2, 0, 0, -2, 3, md).set(0, -1, 3, md); break;
    case 'assault_rifle': g.box(0, -2, -1, 0, 0, 0, dk).box(0, 0, -8, 0, 1, -4, md).box(0, 0, -3, 0, 2, 6, m).box(0, -3, 3, 0, -1, 4, md).box(0, 0, 7, 0, 1, 12, md).box(0, 1, 13, 0, 1, 17, dk).box(0, 3, 0, 0, 3, 3, dk); break;
    case 'hand_cannon': g.box(0, -2, -5, 0, 0, -1, wood).box(-1, 0, 0, 1, 2, 11, m).box(-1, 0, 4, 1, 2, 4, fit).box(-2, -1, 12, 2, 3, 12, md).box(0, 0, 13, 0, 2, 13, dk); break;
    default: break;
  }
  return g;
}
