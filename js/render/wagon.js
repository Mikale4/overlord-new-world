// A covered freight wagon and its team, for a caravan you ride with (game/convoy.js). Built from 4 cm voxels
// (the props in the world are 12.5 cm, the people 2.4 cm): plank bed on two runner beams, stake sides bound in
// iron, spoked wheels with iron tyres that turn as it rolls, canvas over five bent hoops, cargo you can see
// through the open back, a driver's bench and footboard, the tongue and traces out to two harnessed horses, and
// the driver himself. Facing +z; the origin is on the ground under the middle of the bed.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { presetModel, humanoid, randomLook } from './models.js';

const S = 0.04; // metres per voxel
const H = VX.hash3;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const tint = (c, k) => { const [r, g, b] = ch(c); return rgb(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const grain = (c, x, y, z, k = 0.14) => { const h = H(x, y, z); return h < k ? shade(c, 0.86) : h > 1 - k * 0.6 ? tint(c, 0.08) : c; };

const OAK = 0x8a6038, OAK_D = 0x5e3e22, PLANK = 0x9c7446, IRON = 0x45464c, IRON_L = 0x6a6c72, CANVAS = 0xd9cfb2, ROPE = 0xb09a6a, LEATHER = 0x4a2e1a;
// planks run the length of the bed, 5 voxels wide, each its own shade, with a dark seam between
const plank = (x, y, z) => { const i = Math.floor((x + 40) / 5); if ((x + 40) % 5 === 0) return shade(PLANK, 0.7); return grain(shade(PLANK, 0.9 + (H(i, 7, 3) - 0.5) * 0.16), x, y, z); };

// Wheel radius and axle positions, in voxels; the convoy turns the wheels by the distance rolled.
export const WAGON = { len: 3.0, half: 0.8, rear: { z: -22, r: 13 }, front: { z: 24, r: 11 }, wheelX: 20, seat: { x: 0.36, y: 1.32, z: 1.34 }, horses: 2.75 };

function wheel(g, sx, zc, r) {
  const yc = r, x0 = sx * 19, x1 = sx * 21, step = (Math.PI * 2) / 12;
  for (let y = 0; y <= 2 * r; y++) for (let z = zc - r; z <= zc + r; z++) {
    const d = Math.hypot(y - yc, z - zc);
    if (d > r + 0.4) continue;
    const rim = d > r - 2.2, tyre = d > r - 0.8;
    // twelve spokes about two voxels wide, from the hub out to the felloe
    const k = Math.atan2(y - yc, z - zc) / step, spoke = Math.abs(k - Math.round(k)) * step * d < 1.05;
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      if (tyre) g.set(x, y, z, H(x, y, z) < 0.2 ? IRON_L : IRON);
      else if (rim || d < 2.6) g.set(x, y, z, grain(OAK_D, x, y, z));
      else if (spoke && x === sx * 20) g.set(x, y, z, grain(OAK, x, y, z));
    }
  }
  // the hub sticks out past the wheel, capped in iron
  for (let i = 0; i <= 6; i++) { const x = sx * (17 + i); g.ell(x, yc, zc, 0.1, i >= 5 ? 1.6 : 2.3, i >= 5 ? 1.6 : 2.3, (xx, y, z) => (i >= 5 ? IRON : grain(OAK_D, xx, y, z))); }
}

export function wagonModel(seed = 1) {
  const M = new VX.Model(S);
  const R = WAGON.rear, F = WAGON.front, X = WAGON.wheelX;
  const bed = M.part('bed', null, [0, 0, 0]);
  const BED = 19; // the floor's top row: 0.8 m up
  // runner beams and axle trees
  bed.box(-11, BED - 3, -38, -9, BED - 1, 36, (x, y, z) => grain(OAK_D, x, y, z));
  bed.box(9, BED - 3, -38, 11, BED - 1, 36, (x, y, z) => grain(OAK_D, x, y, z));
  bed.box(-X + 1, R.r - 1, R.z - 1, X - 1, R.r + 1, R.z + 1, (x, y, z) => grain(OAK_D, x, y, z));
  bed.box(-X + 1, F.r - 1, F.z - 1, X - 1, F.r + 1, F.z + 1, (x, y, z) => grain(OAK_D, x, y, z));
  for (const z of [R.z, F.z]) for (const sx of [-1, 1]) bed.line(sx * 10, BED - 3, z, sx * 10, z === R.z ? R.r + 1 : F.r + 1, z, OAK_D, 0.8); // bolsters
  // the floor, and the sides: stakes every 9 voxels, two boards, an iron strap along the top
  bed.box(-17, BED, -37, 17, BED + 1, 35, plank);
  for (const sx of [-1, 1]) {
    bed.box(sx * 17, BED + 2, -37, sx * 17, BED + 9, 35, (x, y, z) => (y === BED + 5 ? shade(PLANK, 0.66) : grain(shade(PLANK, 0.95), x, y, z)));
    bed.box(sx * 18, BED + 9, -37, sx * 18, BED + 9, 35, (x, y, z) => (H(x, y, z) < 0.15 ? IRON_L : IRON));
    for (let z = -37; z <= 35; z += 9) bed.box(sx * 18, BED - 2, z, sx * 18, BED + 10, z + 1, (x, y, z2) => grain(OAK, x, y, z2));
  }
  // tailboard with its chains, and the front board
  bed.box(-17, BED + 2, -38, 17, BED + 8, -38, (x, y, z) => (y === BED + 5 ? shade(PLANK, 0.66) : grain(PLANK, x, y, z)));
  for (const sx of [-1, 1]) bed.line(sx * 16, BED + 8, -38, sx * 17, BED + 11, -35, IRON);
  bed.box(-17, BED + 2, 35, 17, BED + 9, 36, (x, y, z) => grain(PLANK, x, y, z));
  // the driver's bench, its back rail and the footboard
  bed.box(-16, BED + 12, 30, 16, BED + 13, 36, (x, y, z) => grain(OAK, x, y, z));
  for (const sx of [-1, 1]) for (const z of [31, 35]) bed.box(sx * 15, BED + 2, z, sx * 15, BED + 11, z, OAK_D);
  bed.box(-16, BED + 14, 29, 16, BED + 17, 29, (x, y, z) => grain(OAK_D, x, y, z));
  bed.line(-15, BED + 1, 37, 15, BED + 1, 37, OAK_D); bed.box(-15, BED - 1, 38, 15, BED, 42, (x, y, z) => grain(OAK, x, y, z));
  // the tongue out between the horses, a doubletree with two singletrees, the traces up to each horse's collar
  bed.line(0, F.r, F.z + 2, 0, BED - 2, 96, (x, y, z) => grain(OAK_D, x, y, z), 0.9);
  bed.box(-12, BED - 3, 52, 12, BED - 2, 53, (x, y, z) => grain(OAK, x, y, z));
  for (const sx of [-1, 1]) {
    bed.box(sx * 13 - 5, BED - 3, 55, sx * 13 + 5, BED - 3, 55, OAK_D);
    for (const dx of [-4, 4]) bed.line(sx * 13 + dx, BED - 3, 55, sx * 13 + dx * 0.8, 33, 76, LEATHER);
  }
  // canvas on five hoops: an arch 1 m above the sides, sagging a voxel between hoops, puckered at the back
  const HOOPS = [-34, -17, 0, 17, 33], TOP = BED + 9;
  const arch = (x, z) => { const near = Math.min(...HOOPS.map((h) => Math.abs(z - h))), sag = near > 3 ? 1 : 0, back = z < -32 ? (-32 - z) * 1.2 : 0; return { rx: 18.6 - sag - back, ry: 24 - sag - back }; };
  for (let z = -36; z <= 34; z++) {
    const { rx, ry } = arch(0, z);
    for (let x = -19; x <= 19; x++) for (let y = TOP; y <= TOP + 26; y++) {
      const o = (x / rx) ** 2 + ((y - TOP) / ry) ** 2, i = (x / (rx - 1.2)) ** 2 + ((y - TOP) / (ry - 1.2)) ** 2;
      if (o > 1 || i <= 1) continue;
      const hoop = HOOPS.includes(z);
      bed.set(x, y, z, hoop ? grain(OAK_D, x, y, z) : z <= -35 || z >= 34 ? shade(CANVAS, 0.86) : grain(shade(CANVAS, 0.95 + Math.sin(z * 0.7) * 0.04 + (y > TOP + 18 ? 0.04 : 0)), x, y, z, 0.08));
    }
  }
  // the drawstring at the back, and rope ties down the sides
  for (let k = 0; k < 40; k++) { const a = (k / 39) * Math.PI, { rx, ry } = arch(0, -36); bed.set(Math.cos(a) * (rx - 0.5), TOP + Math.sin(a) * (ry - 0.5), -37, ROPE); }
  for (const sx of [-1, 1]) for (let z = -30; z <= 30; z += 12) bed.line(sx * 18.5, TOP + 1, z, sx * 18.5, BED + 3, z + 1, ROPE);
  // cargo: crates with dark corners, a barrel with hoops, burlap sacks
  const crate = (x0, y0, z0, w, h, d, c) => bed.box(x0, y0, z0, x0 + w, y0 + h, z0 + d, (x, y, z) => { const e = (x === x0 || x === x0 + w) + (y === y0 || y === y0 + h) + (z === z0 || z === z0 + d); return e >= 2 ? shade(c, 0.62) : grain(c, x, y, z); });
  crate(-15, BED + 2, -35, 11, 9, 10, 0xa88a5a);
  crate(-14, BED + 12, -33, 8, 6, 7, 0xb4966a);
  crate(5, BED + 2, -20, 10, 8, 11, 0x9a7c4c);
  bed.disc(8, -31, 4.6, BED + 2, BED + 13, (x, y, z) => (y === BED + 4 || y === BED + 11 ? IRON : y === BED + 13 ? shade(OAK, 0.8) : grain(OAK, x, y, z)));
  for (const [x, z] of [[-6, -22], [-11, -14], [-3, -8]]) bed.ell(x, BED + 5, z, 4.5, 3.6, 4, (xx, y, zz) => grain(0xa08c62, xx, y, zz, 0.3));
  // a lantern on a hook at the front hoop (lit at night by the convoy)
  bed.box(13, TOP + 15, 33, 13, TOP + 17, 33, IRON);
  bed.box(12, TOP + 11, 32, 14, TOP + 14, 34, (x, y, z) => (y === TOP + 11 || y === TOP + 14 ? IRON : VX.glow(0xffc060)));
  // wheels, each its own part so it can turn about its axle
  for (const [id, sx, w] of [['wBL', -1, R], ['wBR', 1, R], ['wFL', -1, F], ['wFR', 1, F]]) wheel(M.part(id, 'bed', [sx * 20, w.r, w.z]), sx, w.z, w.r);
  const rig = M.build({});
  const root = new THREE.Group();
  root.add(rig.root);
  // the team: two horses side by side, and the driver on the bench
  const horses = [-0.52, 0.52].map((x, i) => { const h = presetModel('horse', { seed: seed * 7 + i }); h.position.set(x, 0, WAGON.horses); root.add(h); return h; });
  const driver = humanoid(randomLook('driver' + seed, 'human', { armor: 'cloth', shirt: 0x6a5a3a, pants: 0x3a3226, helm: 'hood', armorCol: 0x5a4a32 }));
  driver.position.set(-WAGON.seat.x, WAGON.seat.y - 0.46, WAGON.seat.z - 0.05);
  root.add(driver);
  root.userData = { wheels: ['wBL', 'wBR', 'wFL', 'wFR'].map((id) => rig.parts[id]), radii: [R.r, R.r, F.r, F.r].map((r) => r * S), horses, driver, height: 2.0, mat: rig.mat };
  return root;
}
