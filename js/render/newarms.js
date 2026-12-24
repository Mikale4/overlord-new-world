// The weapon kinds the class tree brought with it (docs/CLASS_PLAN.md): warhammer, rapier, javelin, scythe, scepter,
// orb, grimoire and a pair of fans. Drawn in the hand frame of render/folk.js weaponGrid: the grip at the origin, the
// rest along +z, edges up and down (y). A grimoire and an orb are held up on the palm (+z is up there). Every shape is
// this game's own. metal picks the colours: the smith's metals, and for the last four the kind of thing it is.
import { VX } from './vox.js';

const glow = VX.glow, TAU = Math.PI * 2;
const GOLD = [0x9a7414, 0xd4a82a, 0xf8e070];
const TONE = { // [cloth or cover, its darker side, trim, light]
  iron: [0x6a4a2e, 0x4a321e, 0xc8a858, 0xffd890], steel: [0x2a4a8a, 0x1c3464, 0xc8ccd4, 0x8ad0ff], mithril: [0x2a7a8a, 0x1a5464, 0xe8fbff, 0xa8f4ff],
  orichalcum: [0x8a2a2a, 0x5e1a1a, 0xf0c060, 0xffb050], adamantite: [0x24304a, 0x182034, 0x8a9ab8, 0x9ab8ff], dark: [0x241a30, 0x140e1c, 0x7a5aa8, 0xb060ff],
  gold: [0xe8dcc0, 0xc0b490, 0xd4a82a, 0xfff0a0], bone: [0x3a3438, 0x241f24, 0xddd6c3, 0xa8ff90], flame: [0x7a1c10, 0x52100a, 0xffa040, 0xff8a2a],
  cold: [0x9ad0e8, 0x6aa4c4, 0xffffff, 0xc8f4ff], wood: [0x3a6a3a, 0x28482a, 0xb08a50, 0xa0f070], star: [0x1a2050, 0x101436, 0xd8dcff, 0xdce4ff],
  rose: [0xc83a6a, 0x8a2448, 0xf4d0a0, 0xff90c0], void: [0x0e0c14, 0x08060c, 0x5a3a8a, 0x7a30ff], blood: [0x5a0e14, 0x3a080c, 0xc8a050, 0xff3040],
};
export const NEW_ARMS = new Set(['hammer', 'rapier', 'javelin', 'scythe', 'scepter', 'orb', 'grimoire', 'fans']);

// g: an empty grid; M: the metal's three tones [dark, mid, light]; grip: [dark, light] of the leather
export function newArm(g, type, metal, M, wood, grip) {
  const [md, m, ml] = M, T = TONE[metal] || TONE.iron, shaft = (x, y, z) => ((z + 40) % 11 === 0 ? wood[0] : wood[1]);
  const wrap = (z0, z1) => { for (let z = z0; z <= z1; z++) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x, y, z, (z & 1) ? grip[0] : grip[1]); };
  switch (type) {
    case 'hammer': {
      // a long haft and a block of metal on it: a broad face one way, a beak the other, a spike on top
      g.box(0, 0, -14, 0, 0, 24, shaft); wrap(-12, 1);
      g.ell(0, 0, -14.5, 1.2, 1.2, 1.2, md);
      for (let y = -7; y <= 7; y++) for (let x = -3; x <= 3; x++) for (let z = 22; z <= 29; z++) {
        const face = y <= -5, r = face ? 0 : y > 2 ? Math.round((y - 2) * 0.7) : 1;
        if (Math.abs(x) > 3 - r || z < 22 + r || z > 29 - r) continue;
        g.set(x, y, z, face ? (y === -7 ? ml : md) : z === 29 - r || Math.abs(x) === 3 - r ? md : m);
      }
      g.box(-3, -4, 25, 3, -4, 26, GOLD[1]);
      for (let z = 30; z <= 33; z++) g.set(0, 0, z, z > 31 ? ml : m);
      break;
    }
    case 'rapier': {
      // a needle of a blade behind a cup and a sweep of bright wire round the knuckles
      wrap(-6, 0); g.ell(0, 0, -7.6, 1.3, 1.3, 1.3, GOLD[1]);
      for (let a = 0; a < 40; a++) for (let k = 0; k < 3; k++) { const t = (a / 40) * TAU, r = 3.4 - k * 0.9; g.set(Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r), 1 + k, k === 0 ? GOLD[2] : GOLD[1]); }
      g.box(0, -7, 1, 0, 7, 1, GOLD[1]); g.set(0, -8, 1, GOLD[2]); g.set(0, 8, 1, GOLD[2]);
      for (let i = 0; i <= 14; i++) { const t = i / 14; g.set(0, -Math.round(1 + Math.sin(t * Math.PI) * 4), Math.round(1 - t * 8), GOLD[1]); }
      for (let z = 4; z <= 46; z++) { g.set(0, 0, z, z > 42 ? ml : m); if (z < 30) g.set(0, 1, z, ml); }
      break;
    }
    case 'javelin': {
      // shorter and lighter than a spear, a cord wound round it to throw by, a long thin head
      g.box(0, 0, -20, 0, 0, 24, shaft); wrap(-3, 3);
      for (let z = 5; z <= 9; z++) g.set((z & 1) ? 1 : -1, 0, z, 0xb03a2a);
      const W = [1, 1, 2, 2, 2, 1, 1, 1, 1, 0, 0, 0];
      for (let k = 0; k < W.length; k++) for (let y = -W[k]; y <= W[k]; y++) g.set(0, y, 25 + k, Math.abs(y) === W[k] ? ml : k < 6 && y === 0 ? md : m);
      for (let z = -20; z <= -15; z++) for (const s of [1, -1]) g.set(0, s * Math.max(1, Math.round((z + 21) * -0.1 + 2)), z, T[0]);
      break;
    }
    case 'scythe': {
      // the long haft with its side grip, and the blade sweeping out and down from the head of it
      g.box(0, 0, -26, 0, 0, 42, shaft); wrap(-3, 3); g.box(0, -1, 14, 0, -4, 14, wood[0]); g.ell(0, -4.5, 14, 0.9, 0.9, 1.5, grip[0]);
      g.box(-1, -1, 39, 1, 1, 43, md); g.set(0, 0, 44, ml);
      for (let i = 0; i <= 60; i++) {
        const t = i / 60, y = -1 - t * 27, top = 42 + Math.sin(t * Math.PI * 0.72) * 5 - t * t * 17, w = Math.max(0, (1 - t) * 5.2 + 0.8);
        for (let k = 0; k <= w; k++) g.set(0, Math.round(y), Math.round(top - k), k >= w - 1 ? ml : k === 0 ? md : m);
      }
      break;
    }
    case 'scepter': {
      // a short rod of office: a ringed stem and a crown of prongs that hold a light
      g.box(0, 0, -9, 0, 0, 15, GOLD[0]); wrap(-6, 0); g.ell(0, 0, -10, 1.3, 1.3, 1.3, T[2]);
      for (const z of [3, 8, 13]) g.ell(0, 0, z, 1.5, 1.5, 0.8, GOLD[1]);
      g.ell(0, 0, 16, 2.2, 2.2, 1.2, GOLD[1]);
      for (let a = 0; a < 6; a++) for (let k = 0; k <= 7; k++) { const t = (a / 6) * TAU, r = 1.6 + Math.sin((k / 7) * Math.PI) * 2.4; g.set(Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r), 17 + k, k > 5 ? GOLD[2] : GOLD[1]); }
      g.ell(0, 0, 20.5, 1.7, 1.7, 2, glow(T[3])); g.set(0, 0, 25, GOLD[2]); g.set(0, 0, 26, GOLD[2]);
      break;
    }
    case 'orb': {
      // a ball of glass on a claw of metal, something moving in it
      for (let a = 0; a < 4; a++) for (let k = 0; k <= 6; k++) { const t = (a / 4) * TAU + 0.6, r = 1 + Math.sin((k / 6) * Math.PI * 0.55) * 4.4; g.set(Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r), k - 1, k > 4 ? GOLD[2] : GOLD[1]); }
      g.ell(0, 0, -1, 1.6, 1.6, 1, GOLD[0]);
      for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) {
        const r = Math.hypot(x, y, z);
        if (r > 5.6 || r < 4.2) continue;
        const swirl = Math.sin(Math.atan2(y, x) * 2 + z * 0.8) > 0.45, shine = x + y - z < -7.6 && z > 0;
        g.set(x, y, z + 8, shine ? 0xffffff : swirl ? glow(T[3]) : z < -2 ? T[1] : T[0]);
      }
      break;
    }
    case 'grimoire': {
      // a heavy book open on the palm, its pages up (+z is up), corners and a clasp of metal
      for (let x = -9; x <= 9; x++) for (let z = 0; z <= 12; z++) {
        const d = Math.round(Math.abs(x) * 0.28), edge = Math.abs(x) === 9 || z === 0 || z === 12, corner = Math.abs(x) >= 7 && (z <= 2 || z >= 10);
        g.set(x, -d - 1, z, x === 0 ? T[1] : corner ? T[2] : edge ? T[1] : T[0]);
        if (Math.abs(x) <= 8 && z >= 1 && z <= 11) {
          g.set(x, -d, z, 0xd8ccae);
          const ink = x !== 0 && Math.abs(x) > 1 && Math.abs(x) < 8 && z > 1 && z < 11 && (z & 1) && ((x * 7 + z * 13) & 7) > 1;
          g.set(x, -d + 1, z, x === 0 ? 0xb8a888 : ink ? (x < 0 ? glow(T[3]) : 0x6a5848) : 0xf2ead4);
        }
      }
      g.box(0, -1, -2, 0, 0, -1, 0xb02a3a); // the ribbon
      break;
    }
    case 'fans': {
      // one fan of a pair, open: bright ribs, painted silk between them, a tassel at the pivot
      for (let y = -17; y <= 17; y++) for (let z = 0; z <= 20; z++) {
        const r = Math.hypot(y, z), a = Math.atan2(y, z);
        if (r > 19.4 || r < 1 || Math.abs(a) > 1.05) continue;
        const rib = Math.abs(((a + 1.05) / 0.2333) % 1 - 0.5) > 0.5 - Math.min(0.5, 0.75 / Math.max(1, r * 0.2333));
        if (r < 7) { if (rib) g.set(0, y, z, md); continue; }
        g.set(0, y, z, r > 18.4 ? T[2] : rib ? ml : r > 15.5 ? T[1] : Math.hypot(y - 3, z - 12) < 2.6 || Math.hypot(y + 6, z - 10) < 1.8 ? T[2] : T[0]);
      }
      g.ell(0, 0, 0, 1.1, 1.1, 1.1, GOLD[1]); g.box(0, 0, -7, 0, 0, -2, T[0]); g.set(0, 0, -8, T[2]);
      break;
    }
    default: break;
  }
  return g;
}
// The same, blocky, for the classic models (render/models.js weaponGrid: about two and a half of the voxels above to one).
export function newArmClassic(g, type, metal, m, md) {
  const T = TONE[metal] || TONE.iron, wood = 0x5a3a20, grip = 0x3a2a1a, gold = GOLD[1];
  switch (type) {
    case 'hammer': g.box(0, 0, -5, 0, 0, 9, wood).box(-1, -3, 9, 1, 2, 11, m).box(-1, -3, 9, 1, -3, 11, md).set(0, 0, 12, m); break;
    case 'rapier': g.box(0, 0, -2, 0, 0, 0, grip).box(-1, -1, 1, 1, 1, 1, gold).box(0, -2, 1, 0, 2, 1, gold).box(0, 0, 2, 0, 0, 17, m); break;
    case 'javelin': g.box(0, 0, -7, 0, 0, 9, wood).box(0, -1, 10, 0, 1, 11, m).set(0, 0, 12, m).set(0, 0, 13, m); break;
    case 'scythe': g.box(0, 0, -9, 0, 0, 16, wood); for (let i = 1; i <= 10; i++) { const z = 17 - Math.round((i * i) / 16); g.box(0, -i, z - (i < 5 ? 2 : 1), 0, -i, z, i > 7 ? md : m); } break;
    case 'scepter': g.box(0, 0, -3, 0, 0, 6, gold).box(-1, -1, 7, 1, 1, 9, gold).set(0, 0, 10, T[3]).set(0, 0, 8, T[3]); break;
    case 'orb': g.box(-1, -1, 1, 1, 1, 4, T[0]).box(-1, -1, 0, 1, 1, 0, gold).set(-1, 1, 4, 0xffffff).set(0, 1, 2, T[3]); break;
    case 'grimoire': g.box(-3, -1, 0, 3, -1, 4, T[0]).box(-3, 0, 0, 3, 0, 4, 0xf0e8d0).box(0, 0, 0, 0, 0, 4, T[1]); break;
    case 'fans': for (let y = -6; y <= 6; y++) for (let z = 1; z <= 7; z++) { const r = Math.hypot(y, z); if (r < 7.6 && Math.abs(Math.atan2(y, z)) < 1.05) g.set(0, y, z, r > 6.6 ? T[2] : T[0]); } break;
    default: break;
  }
  return g;
}
