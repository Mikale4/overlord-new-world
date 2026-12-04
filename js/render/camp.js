// A traveller's camp by the road: a small ridge tent of weathered canvas, a bedroll, a pack, and a fire in a ring of
// stones with a pot on a tripod. Plain props only: whoever keeps the camp is not drawn (game/game.js guildCamp).
// Built from 6 cm voxels, facing +z, the origin on the ground at the fire.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { VX } from './vox.js';

const S = 0.06;
const H = VX.hash3;
const ch = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const rgb = (r, g, b) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v))); return (f(r) << 16) | (f(g) << 8) | f(b); };
const shade = (c, k) => { const [r, g, b] = ch(c); return rgb(r * k, g * k, b * k); };
const grain = (c, x, y, z, k = 0.16) => { const h = H(x, y, z); return h < k ? shade(c, 0.85) : h > 1 - k * 0.6 ? shade(c, 1.08) : c; };

const CANVAS = 0x9c8f6e, POLE = 0x6a4a2a, STONE = 0x7a7670, LOG = 0x5a3c22, ASH = 0x3a3634, ROLL = 0x5a4632, PACK = 0x6e5a3a, IRON = 0x3a3a3e;

export function campModel(seed = 1) {
  const M = new VX.Model(S);
  const g = M.part('camp', null, [0, 0, 0]);
  const tint = 0.86 + H(seed, 3, 9) * 0.22, cloth = shade(CANVAS, tint);
  // the tent, behind the fire: an A-frame 1.4 m wide, 2 m long, 1.1 m high, open at the front
  const tz0 = -50, tz1 = -18, half = 12, top = 18;
  for (let z = tz0; z <= tz1; z++) for (let y = 0; y <= top; y++) {
    const w = Math.round(half * (1 - y / (top + 1)));
    for (const sx of [-1, 1]) g.set(sx * w, y, z, (z - tz0) % 8 === 0 ? shade(cloth, 0.8) : grain(cloth, sx * w, y, z, 0.2));
  }
  for (let y = 0; y <= top; y++) { const w = Math.round(half * (1 - y / (top + 1))); for (let x = -w; x <= w; x++) g.set(x, y, tz0, grain(shade(cloth, 0.9), x, y, tz0)); }
  for (const z of [tz0 - 1, tz1 + 1]) g.box(0, 0, z, 0, top + 2, z, POLE); // poles at both ends, the ridge between
  g.box(0, top + 1, tz0 - 1, 0, top + 1, tz1 + 1, POLE);
  for (const [x, z] of [[-half - 3, tz1 + 3], [half + 3, tz1 + 3], [-half - 3, tz0 - 2], [half + 3, tz0 - 2]]) g.line(x, 0, z, Math.sign(x) * (half - 2), 4, z, 0xb09a6a, 0.4); // guy lines
  // inside: a bedroll and a pack by the door
  g.box(-6, 1, tz0 + 3, 2, 2, tz1 - 3, (x, y, z) => grain(ROLL, x, y, z));
  g.ell(-8, 4, tz1 + 4, 3, 4, 3, (x, y, z) => (y === 6 ? shade(PACK, 0.7) : grain(PACK, x, y, z)));
  // a log to sit on, to one side of the fire
  g.box(9, 0, -6, 12, 3, 8, (x, y, z) => grain(LOG, x, y, z, 0.3));
  // the fire: a ring of stones, ash, crossed logs and the flames themselves
  for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; g.ell(Math.round(Math.cos(t) * 6), 1, Math.round(Math.sin(t) * 6), 1.6, 1.4, 1.6, (x, y, z) => shade(STONE, 0.85 + H(x, y, z) * 0.3)); }
  g.box(-4, 0, -4, 4, 0, 4, ASH);
  g.line(-4, 1, -3, 4, 2, 3, LOG, 0.9); g.line(-4, 1, 3, 4, 2, -3, LOG, 0.9);
  const fire = M.part('fire', 'camp', [0, 0, 0]);
  for (let y = 2; y <= 8; y++) { const r = Math.max(0, 3.2 - (y - 2) * 0.5); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) <= r && H(x, y, z) < 0.8) fire.set(x, y, z, VX.glow(y < 4 ? 0xffd070 : y < 6 ? 0xff9a30 : 0xd85a20)); }
  // a tripod and pot over it
  for (const t of [0, 2.1, 4.2]) g.line(Math.round(Math.cos(t) * 7), 0, Math.round(Math.sin(t) * 7), 0, 15, 0, POLE, 0.4);
  g.line(0, 15, 0, 0, 11, 0, IRON, 0.3);
  g.ell(0, 9, 0, 2.6, 2, 2.6, IRON);
  const rig = M.build({});
  const root = new THREE.Group();
  root.add(rig.root);
  root.userData = { height: 1.2, fire: rig.parts.fire };
  return root;
}
