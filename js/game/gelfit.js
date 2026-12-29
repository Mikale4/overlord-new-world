// How Rimuru's slime body sits on the world (#474). Everybody walks as a narrow upright box (game/physics.js), which is
// how a person fits a stair; but the slime is a dome a metre across, and drawn upright on that box half of him sank
// into the steps ahead while the banister stood through his side. So his body (render/models.js tempestGel) is drawn
// leaning with the stair he is on, and draws itself in and over between a wall and a banister, or in a doorway. Only the
// drawing: where he can go is the same as anyone's.
import { THREE } from '../render/renderer.js';
import { BLOCKS } from '../data/blocks.js';
import { STAIR, DIRS, stairRise, throughRail } from '../world/stairs.js';
import { onStair } from './physics.js';

// HALF: from his middle to his side as he is modelled; WIDE: the room he likes on each side (he spreads when he lands
// from a hop); FREE: nothing there
const HALF = 0.513, WIDE = 0.56, FREE = 1.3, REACH = 0.35, RAIL_IN = 0.1, LEAN = 0.8, LIFT = 0.17, UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3();

// The top of what is underfoot at (x, z) for feet at y, or y itself (a wall, or a drop: nothing to lean on).
function footing(world, x, y, z) {
  const cx = Math.floor(x), cz = Math.floor(z);
  for (let yy = Math.floor(y + 0.6); yy >= Math.floor(y - 0.6); yy--) {
    const b = world.getBlock(cx, yy, cz);
    if (!BLOCKS[b].solid) continue;
    const f = STAIR[b] >= 0 ? stairRise(STAIR[b], x - cx, z - cz) : world.fill ? world.fill(cx, yy, cz) : 1;
    if (f < 0) continue;
    return yy + f > y + 0.6 ? y : yy + f;
  }
  return y;
}
// How steep the stair under him is, and which way it goes up: [rise per metre, dx, dz]. At its foot and its head he is
// half on it and half on the floor, and leans half as much.
export function lean(world, p) {
  for (const k of [0, 1, -1]) for (const [ax, az] of k ? [DIRS[0], DIRS[1]] : [DIRS[0]]) {
    const s = onStair(world, p.x + ax * k * REACH, p.y + (k ? 0.5 : 0), p.z + az * k * REACH);
    if (!s || Math.abs(s[1] + 0.5 - p.y) > 1.1) continue;
    const [dx, dz] = DIRS[s[0]];
    if (k && !(dx * ax + dz * az)) continue; // (a stair beside him, not ahead of him or behind)
    const up = footing(world, p.x + dx * REACH, p.y, p.z + dz * REACH), dn = footing(world, p.x - dx * REACH, p.y, p.z - dz * REACH);
    return [Math.max(0, Math.min(1, (up - dn) / (2 * REACH))), dx, dz];
  }
  return [0, 0, 0];
}
// The room he has to the side (dx, dz) of his middle, up to his whole width: to a wall, or to a banister.
export function room(world, p, dx, dz) {
  const cx = Math.floor(p.x), cz = Math.floor(p.z), s = onStair(world, p.x, p.y, p.z), cy = s ? s[1] + 1 : Math.floor(p.y + 0.01);
  if (s && (DIRS[s[0]][0] === dx || DIRS[s[0]][0] === -dx) && (DIRS[s[0]][1] === dz || DIRS[s[0]][1] === -dz)) return FREE; // (along the flight)
  const edge = dx > 0 ? cx + 1 - p.x : dx < 0 ? p.x - cx : dz > 0 ? cz + 1 - p.z : p.z - cz;
  if (throughRail(world, cx, cy, cz, cx + dx, cy, cz + dz)) return Math.max(0, edge - RAIL_IN);
  const yy = Math.floor(p.y + 0.45), b = world.getBlock(cx + dx, yy, cz + dz);
  if (!BLOCKS[b].solid || STAIR[b] >= 0 || yy + (world.fill ? world.fill(cx + dx, yy, cz + dz) : 1) <= p.y + 0.45) return FREE;
  return edge;
}
// How far over he sits: clear of what is on one side of him, or half way between the two sides where he has to squeeze.
const over = (a, b) => (a + b < 2 * WIDE ? (a - b) / 2 : a < WIDE ? a - WIDE : b < WIDE ? WIDE - b : 0);
// LEAN: a little less than the stair itself, so he does not look about to roll back down it.
// After animate: m is a model anyone may be wearing (nothing is done to a body that is not the slime's), p where its
// feet are. off: not on his own feet (in the saddle, lying down).
export function fitGel(world, m, p, dt, off = false) {
  const R = m?.userData.rig;
  if (R?.kind !== 'gel' || !world) return;
  const F = R.fit ||= { x: 0, z: 0, gx: 0, gz: 0, h: WIDE + 0.1 }, k = Math.min(1, dt * 14), quick = Math.min(1, dt * 32);
  let gx = 0, gz = 0, x = 0, z = 0, h = WIDE + 0.1;
  if (!off) {
    const [g, dx, dz] = lean(world, p);
    gx = g * dx * LEAN; gz = g * dz * LEAN;
    // (the ends of him count as well as the middle: a banister starts beside his front before he is on its stair)
    const at = [p]; if (g > 0.05) for (const i of [REACH, -REACH]) { const x = p.x + dx * i, z = p.z + dz * i; at.push({ x, y: footing(world, x, p.y, z), z }); }
    const least = (ax, az) => Math.min(...at.map((q) => room(world, q, ax, az)));
    const a = least(1, 0), b = least(-1, 0), c = least(0, 1), d = least(0, -1);
    x = over(a, b); z = over(c, d);
    h = Math.min(h, Math.max(0.36, Math.min(a + b, c + d) / 2));
  }
  F.gx += (gx - F.gx) * k; F.gz += (gz - F.gz) * k; F.x += (x - F.x) * quick; F.z += (z - F.z) * quick; F.h += (h - F.h) * (h < F.h ? quick : k);
  const c = Math.cos(m.rotation.y), t = Math.sin(m.rotation.y), to = (a, b) => [a * c - b * t, a * t + b * c]; // the world's ways as his own body has them
  const [lx, lz] = to(F.gx, F.gz), [ox, oz] = to(F.x, F.z), up = LIFT * Math.min(1, Math.hypot(F.gx, F.gz) / LEAN); // (over the lips of the treads)
  N.set(-lx, 1, -lz).normalize();
  R.body.quaternion.setFromUnitVectors(UP, N);
  R.body.position.x = ox; R.body.position.z = oz; R.body.position.y += up;
  const s = Math.min(1, (F.h - 0.005) / (HALF * R.body.scale.x)); // (as wide as there is room for, and the taller for it)
  R.body.scale.x *= s; R.body.scale.z *= s; R.body.scale.y *= 1 + (1 - s) * 0.6;
  const sh = m.userData.shadow;
  if (sh) { sh.quaternion.copy(R.body.quaternion); sh.position.set(ox, 0.03 + up, oz); }
}
