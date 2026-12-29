// Voxel movement for the player and walking entities, plus A* pathfinding over standable cells.
import { BLOCKS, B } from '../data/blocks.js';
import { STAIR, SIDE, DIRS, stairRise, railed, overEdge, throughRail } from '../world/stairs.js';

const R = 0.3, HEIGHT = 1.75;

function solidAt(world, x, y, z) {
  const b = world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
  return BLOCKS[b].solid;
}
// How high the block at (x, y, z) stands: 1, or less for a low top of ground (world/gen.js).
const fillAt = (world, x, y, z) => (world.fill ? world.fill(x, y, z) : 1);
// Stairs (world/stairs.js): how high one stands under the body's middle, not under its edge, so you go up a flight as up
// a slope. While you are on one, what is ahead of you and no higher than its head (the boards under the next stair, the
// floor the flight comes up to) is not in your way: the flight goes up over it.
// The stair the middle of a body at (x, y, z) is over, as [its way up, its cell's y], or null.
export function onStair(world, x, y, z) {
  const cx = Math.floor(x), cz = Math.floor(z), cy = Math.floor(y + 1e-3);
  for (const yy of [cy, cy - 1]) { const r = STAIR[world.getBlock(cx, yy, cz)]; if (r >= 0) return [r, yy]; }
  return null;
}
const ahead = (s, x, z, xx, yy, zz) => s && yy <= s[1] && (xx - Math.floor(x)) * DIRS[s[0]][0] + (zz - Math.floor(z)) * DIRS[s[0]][1] > 0;
// The banisters: thin, along the edge of a cell, and too high to step over. RR: how near your middle comes to one.
const RAIL = 1.2, RT = 0.06, RR = 0.22;
function railHits(world, b, xx, yy, zz, x, y, z, h) {
  const at = (a, c, e) => world.getBlock(xx + a, yy + c, zz + e);
  const near = (dx, dz) => (dx ? Math.abs(x - (dx > 0 ? xx + 1 - RT / 2 : xx + RT / 2)) < RR + RT / 2 && z + RR > zz && z - RR < zz + 1 : Math.abs(z - (dz > 0 ? zz + 1 - RT / 2 : zz + RT / 2)) < RR + RT / 2 && x + RR > xx && x - RR < xx + 1);
  if (b === B.BANISTER) {
    if (y >= yy + RAIL || y + h <= yy) return false;
    for (const [dx, dz] of DIRS) if (near(dx, dz) && overEdge(at, dx, dz)) return true;
    return false;
  }
  const r = STAIR[b], [sx, sz] = SIDE[r], t = yy + Math.max(0, stairRise(r, x - xx, z - zz));
  if (y >= t + RAIL || y + h <= t) return false;
  return (near(sx, sz) && railed(at, r, sx, sz)) || (near(-sx, -sz) && railed(at, r, -sx, -sz));
}
// Is a banister in the way of the body?
function atRail(world, x, y, z, h = HEIGHT) {
  const x0 = Math.floor(x - R), x1 = Math.floor(x + R), z0 = Math.floor(z - R), z1 = Math.floor(z + R);
  for (let yy = Math.floor(y) - 2; yy <= Math.floor(y + h - 0.01); yy++) for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) {
    const b = world.getBlock(xx, yy, zz);
    if ((b === B.BANISTER || STAIR[b] >= 0) && railHits(world, b, xx, yy, zz, x, y, z, h)) return true;
  }
  return false;
}
function boxHits(world, x, y, z, h = HEIGHT) {
  const x0 = Math.floor(x - R), x1 = Math.floor(x + R), z0 = Math.floor(z - R), z1 = Math.floor(z + R);
  const y0 = Math.floor(y), y1 = Math.floor(y + h - 0.01), s = onStair(world, x, y, z);
  if (atRail(world, x, y, z, h)) return true;
  for (let yy = y0; yy <= y1; yy++) for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) {
    const b = world.getBlock(xx, yy, zz);
    if (!BLOCKS[b].solid || ahead(s, x, z, xx, yy, zz)) continue;
    if (STAIR[b] >= 0) { const f = stairRise(STAIR[b], x - xx, z - zz); if (f < 0 || y >= yy + f - 1e-4) continue; return true; }
    // a low block in the bottom row is only in the way below its top
    if (yy === y0 && y >= yy + fillAt(world, xx, yy, zz) - 1e-4) continue;
    return true;
  }
  return false;
}
// The highest top of ground under the body's footprint from `y` down to `y - reach`, or null (none that near).
function groundUnder(world, x, y, z, reach) {
  const x0 = Math.floor(x - R), x1 = Math.floor(x + R), z0 = Math.floor(z - R), z1 = Math.floor(z + R), s = onStair(world, x, y, z);
  for (let yy = Math.floor(y - 1e-4); yy >= Math.floor(y - reach); yy--) {
    let top = null;
    for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) {
      const b = world.getBlock(xx, yy, zz);
      if (!BLOCKS[b].solid || ahead(s, x, z, xx, yy, zz)) continue;
      const f = STAIR[b] >= 0 ? stairRise(STAIR[b], x - xx, z - zz) : fillAt(world, xx, yy, zz);
      if (f < 0) continue;
      const t = yy + f;
      if (t <= y + 1e-4 && (top == null || t > top)) top = t;
    }
    if (top != null) return top >= y - reach ? top : null;
  }
  return null;
}
// The highest top of what stands in the body's way at (x, z), between its feet and a step's height above them.
function stepTop(world, x, y, z, rise) {
  const x0 = Math.floor(x - R), x1 = Math.floor(x + R), z0 = Math.floor(z - R), z1 = Math.floor(z + R), s = onStair(world, x, y, z);
  let top = null;
  for (let yy = Math.floor(y); yy <= Math.floor(y + rise); yy++) for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) {
    const b = world.getBlock(xx, yy, zz);
    if (!BLOCKS[b].solid || ahead(s, x, z, xx, yy, zz)) continue;
    const f = STAIR[b] >= 0 ? stairRise(STAIR[b], x - xx, z - zz) : fillAt(world, xx, yy, zz);
    if (f < 0) continue;
    const t = yy + f;
    if (t > y && (top == null || t > top)) top = t;
  }
  return top;
}
// Up onto what is in the way, if it is no higher than a step and there is room: by just as much as it stands
// (a quarter of a block of ground, or a whole stair).
function stepUp(world, body, nx, nz) {
  const p = body.pos;
  if (!body.onGround) return false;
  const rise = body.rise || 1.05; // (a ramhorn under you takes a higher ledge: rpg/horses.js leap)
  const t = stepTop(world, nx, p.y, nz, rise);
  if (t == null || t - p.y > rise) return false;
  const lift = t - p.y + 0.001;
  if (boxHits(world, nx, p.y + lift, nz) || boxHits(world, p.x, p.y + lift, p.z)) return false;
  p.y += lift; body.stepped = 0.12 * Math.min(1, lift);
  return true;
}
// Walking into the end of a banister beside the way you are going (the foot of a stair, seldom met square): shouldered
// round it, toward whichever side is clear, no faster than you walk. (ax: the way you were going, along x or along z)
function roundRail(world, body, ax, nx, nz, step) {
  const p = body.pos;
  if (!atRail(world, nx, p.y, nz) || atRail(world, p.x, p.y, p.z)) return;
  for (let k = 0.05; k <= 0.45; k += 0.05) for (const s of [1, -1]) {
    const x = nx + (ax ? 0 : s * k), z = nz + (ax ? s * k : 0);
    if (atRail(world, x, p.y, z)) continue;
    const m = Math.min(k, step), qx = p.x + (ax ? 0 : s * m), qz = p.z + (ax ? s * m : 0);
    if (!boxHits(world, qx, p.y, qz)) { p.x = qx; p.z = qz; }
    return;
  }
}
// Room for a body (a person, or a horse under you) to stand at (x, y, z) without its box inside any block.
export function bodyFits(world, x, y, z) { return !boxHits(world, x, y, z); }
// The top of the water over the feet at (x, y, z), or null: from a little under them up to two blocks over them.
export function waterTop(world, x, y, z) {
  const cx = Math.floor(x), cz = Math.floor(z);
  for (let yy = Math.floor(y + 2); yy >= Math.floor(y - 0.95); yy--) if (world.getBlock(cx, yy, cz) === B.WATER && world.getBlock(cx, yy + 1, cz) !== B.WATER) return yy + 0.9;
  return null;
}
// A water horse (rpg/horses.js water: body.onWater) comes down on top of water as on a floor.
function stayUp(world, body) {
  const p = body.pos, s = body.vel.y > 0.01 ? null : waterTop(world, p.x, p.y, p.z);
  if (s == null || p.y > s + 0.02 || boxHits(world, p.x, s, p.z)) return;
  p.y = s; body.vel.y = 0; body.onGround = true;
}
export function inWater(world, p) {
  return world.getBlock(Math.floor(p.x), Math.floor(p.y + 0.6), Math.floor(p.z)) === B.WATER;
}

// Climbing out of water. Swimming alone never lifts you over an edge as high as the water's own surface (you leave
// the water before your feet clear it), so a swimmer pushing against an edge pulls up onto it, as out of a pond or
// a well, when its top is no more than a block above the surface. From deep water you rise along the wall first.
// (dx, dz): the direction being pushed. Returns true when it moved the body, by a climb or a rise toward one.
function climbOut(world, body, dx, dz) {
  // the next column along: a long frame can stop you a little short of the wall, so not from where your edge is
  const p = body.pos, cx = Math.floor(p.x), cz = Math.floor(p.z), nx = cx + dx, nz = cz + dz;
  if (nx === cx && nz === cz) return false;
  let surf = Math.floor(p.y + 0.6);
  while (world.getBlock(cx, surf, cz) === B.WATER && surf < 255) surf++;
  let ledge = null;
  for (let ty = Math.floor(p.y) + 1; ty <= surf + 1; ty++) {
    if (solidAt(world, nx + 0.5, ty - 1, nz + 0.5) && !solidAt(world, nx + 0.5, ty, nz + 0.5) && !solidAt(world, nx + 0.5, ty + 1, nz + 0.5)) { ledge = ty; break; }
  }
  if (ledge == null) return false;
  if (ledge - p.y > 2.1) { body.vel.y = Math.max(body.vel.y, 3); return true; }
  if (boxHits(world, p.x, ledge, p.z)) return false; // no room overhead to pull up through
  // onto the ledge, just past its lip; or onto the middle of it, if the lip is crowded
  const at = [[dx > 0 ? nx + R + 0.02 : dx < 0 ? nx + 1 - R - 0.02 : p.x, dz > 0 ? nz + R + 0.02 : dz < 0 ? nz + 1 - R - 0.02 : p.z], [nx + 0.5, nz + 0.5]];
  for (const [x, z] of at) {
    if (boxHits(world, x, ledge, z)) continue;
    p.x = x; p.z = z; p.y = ledge;
    body.vel.y = 0; body.onGround = true; body.stepped = 0.2; body.climbed = true;
    return true;
  }
  return false;
}

// Wedged inside blocks, where every way you turn is refused: a tree's needles built round you after you walked in
// (a tree on the next chunk reaches over into this one when that chunk is made). Out to the nearest place close by
// with room for you, on its ground, the way you were heading first. Returns true when it moved you.
export function unwedge(world, body, wish = { x: 0, z: 0 }) {
  const p = body.pos;
  if (!boxHits(world, p.x, p.y, p.z)) return false;
  const a0 = Math.hypot(wish.x, wish.z) > 0.1 ? Math.atan2(wish.z, wish.x) : 0;
  for (const r of [0.5, 1, 1.5, 2, 3, 4]) {
    for (let i = 0; i < 16; i++) {
      const a = a0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 8);
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      for (const up of [0.5, 1.5]) {
        const gy = groundUnder(world, x, p.y + up, z, up + 2);
        if (gy == null || boxHits(world, x, gy, z)) continue;
        p.x = x; p.z = z; p.y = gy; body.vel.x = body.vel.z = body.vel.y = 0; body.onGround = true;
        return true;
      }
    }
  }
  return false;
}

// body: {pos:{x,y,z}, vel:{x,y,z}, onGround}. wish: desired horizontal velocity {x,z}. Returns body.
// o.unwedge: out of blocks you are wedged in first (the player: unwedge above).
// world.after (a map with rules of its own: Trap Trick's places, game/ttland.js): told of each step once it is taken,
// with where the body was and whether it stood on something then, to keep it out of what that map has in the way.
export function moveBody(world, body, wish, dt, o = {}) {
  const p = body.pos, v = body.vel;
  if (o.unwedge && !o.fly && unwedge(world, body, wish)) return body;
  const prev = world.after ? { x: p.x, y: p.y, z: p.z } : null, wasGround = body.onGround;
  if (body.onWater && !o.fly) stayUp(world, body);
  const water = inWater(world, p);
  body.inWater = water;
  const accel = body.onGround ? 14 : water ? 5 : 3;
  v.x += (wish.x - v.x) * Math.min(1, accel * dt);
  v.z += (wish.z - v.z) * Math.min(1, accel * dt);
  if (o.fly) { v.y += ((o.flyUp || 0) * 5 - v.y) * Math.min(1, 4 * dt); }
  else if (water) { v.y += (o.swimUp ? 4 : -1.5) * dt; v.y *= Math.pow(0.15, dt); }
  else v.y -= 24 * dt;
  if (o.jump && (body.onGround || (water && !o.fly))) { v.y = water ? 4.2 : body.spring || 7.6; body.onGround = false; }
  v.y = Math.max(v.y, -40);
  // moved along a stair by something else than your own feet: up onto it, not into it
  if (!o.fly) { const s = onStair(world, p.x, p.y, p.z), f = s && s[1] + stairRise(s[0], p.x - Math.floor(p.x), p.z - Math.floor(p.z)); if (s && f > p.y + 1e-4 && !boxHits(world, p.x, f, p.z)) p.y = f; }
  // X
  let nx = p.x + v.x * dt;
  if (boxHits(world, nx, p.y, p.z)) {
    if (stepUp(world, body, nx, p.z)) { /* up the step */ }
    else if (water && !o.fly && climbOut(world, body, Math.sign(v.x), 0)) nx = p.x;
    else { roundRail(world, body, true, nx, p.z, Math.abs(v.x) * dt); nx = p.x; v.x = 0; }
  }
  p.x = nx;
  let nz = p.z + v.z * dt;
  if (boxHits(world, p.x, p.y, nz)) {
    if (stepUp(world, body, p.x, nz)) { /* up the step */ }
    else if (water && !o.fly && climbOut(world, body, 0, Math.sign(v.z))) nz = p.z;
    else { roundRail(world, body, false, p.x, nz, Math.abs(v.z) * dt); nz = p.z; v.z = 0; }
  }
  p.z = nz;
  // walking down a step (a stair, or a quarter block of ground): keep your feet on the ground instead of dropping
  // off it, so stairs and slopes go down as easily as they go up
  let kept = false;
  if (body.onGround && v.y <= 0 && !o.fly && !water && !(body.onWater && waterTop(world, p.x, p.y, p.z) != null)) {
    const g = groundUnder(world, p.x, p.y, p.z, 1.3);
    if (g != null && g < p.y - 0.01 && !boxHits(world, p.x, g, p.z)) { body.stepped = 0.12 * Math.min(1, p.y - g); p.y = g; v.y = 0; kept = true; }
  }
  // Y
  const ny = p.y + v.y * dt;
  if (boxHits(world, p.x, ny, p.z)) {
    if (v.y < 0) { const g = groundUnder(world, p.x, p.y, p.z, p.y - ny + 1); p.y = g != null && g >= ny - 1e-3 ? g : Math.floor(ny) + 1; body.onGround = true; }
    else p.y = Math.min(p.y, Math.floor(ny + HEIGHT) - HEIGHT - 0.001);
    body.fallSpeed = -v.y;
    v.y = 0;
  } else { p.y = ny; body.onGround = kept; }
  if (body.onWater && !o.fly) stayUp(world, body);
  if (p.y < 1) p.y = 1;
  if (prev) world.after(body, prev, wasGround, o);
  return body;
}

// ---------------------------------------------------------------------------------------------
// A* over the voxel surface. Nodes are standable cells (x, y, z). Steps: 4 directions, up 1, down up to 3.
export function findPath(world, sx, sy, sz, tx, ty, tz, maxIter = 3000, avoid = null) {
  sx = Math.floor(sx); sz = Math.floor(sz); tx = Math.floor(tx); tz = Math.floor(tz);
  sy = Math.round(sy); ty = Math.round(ty);
  const fix = (x, y, z) => { if (world.standable(x, y, z)) return y; return world.surfaceY(x, z, y, 2, 3); };
  sy = fix(sx, sy, sz); ty = fix(tx, ty, tz);
  if (sy == null || ty == null) return null;
  const key = (x, y, z) => (x * 1024 + z) * 128 + y;
  const open = [{ x: sx, y: sy, z: sz, g: 0, f: 0, k: key(sx, sy, sz), p: null }];
  const best = new Map([[open[0].k, 0]]);
  const closed = new Set();
  let it = 0, near = open[0], nearD = 1e9;
  while (open.length && it++ < maxIter) {
    // pop lowest f (binary-ish: linear scan acceptable for small searches)
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const c = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (closed.has(c.k)) continue;
    closed.add(c.k);
    const h = Math.abs(c.x - tx) + Math.abs(c.z - tz) + Math.abs(c.y - ty);
    if (h < nearD) { nearD = h; near = c; }
    if (c.x === tx && c.z === tz && Math.abs(c.y - ty) <= 1) { near = c; nearD = 0; break; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + dx, z = c.z + dz;
      if (avoid?.(x,z)) continue;
      for (const dy of [0, 1, -1, -2, -3]) {
        const y = c.y + dy;
        if (!world.standable(x, y, z)) continue;
        if (dy > 0 && world.isSolid(c.x, c.y + 2, c.z)) continue; // head room to step up
        if (dy < 0 && world.isSolid(x, c.y + 1, z)) continue;
        if (throughRail(world, c.x, c.y, c.z, x, y, z)) continue; // (a banister in between)
        const k = key(x, y, z);
        if (closed.has(k)) break;
        const water = world.isWater(x, y, z) ? 3 : 0;
        const g = c.g + 1 + (dy > 0 ? 0.5 : 0) + water;
        if ((best.get(k) ?? 1e9) <= g) break;
        best.set(k, g);
        open.push({ x, y, z, g, f: g + (Math.abs(x - tx) + Math.abs(z - tz) + Math.abs(y - ty)) * 1.2, k, p: c });
        break;
      }
    }
  }
  const out = [];
  for (let n = near; n; n = n.p) out.push({ x: n.x + 0.5, y: n.y, z: n.z + 0.5 });
  out.reverse();
  out.complete = nearD === 0;
  return out;
}

// moveBody in pieces no longer than half a block: a fast horse (rpg/horses.js) covers a block and a half in one frame, and
// in one piece would be through a wall. A jump belongs to the first piece; fallSpeed is the hardest landing of them all.
export function stride(world, body, wish, dt, o = {}) {
  const fast = Math.max(Math.hypot(wish.x, wish.z), Math.hypot(body.vel.x, body.vel.z)), bits = Math.min(8, Math.max(1, Math.ceil(fast * dt / 0.45)));
  let fell = 0;
  for (let i = 0; i < bits; i++) { moveBody(world, body, wish, dt / bits, i ? { ...o, jump: false } : o); fell = Math.max(fell, body.fallSpeed || 0); }
  body.fallSpeed = fell;
  return body;
}
