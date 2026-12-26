// Where a group of creatures stands. Every one of them is put on open floor that can be walked to from the group's
// own spot, with room for its body, never inside a wall, a tree or a hillside (#415: the ogres and trolls of the Old
// Iron Mine stood in solid rock, because their spots were taken on a straight line from the mouth to the far room).
import { findPath } from './physics.js';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, z) => x * 4096 + z;

// The open floor joined to a cell: every cell that can be walked to from it within `steps` steps, the nearest first,
// as { x, y, z, d }. One step up or down at a time, with head room, as people walk.
export function openFloor(world, at, steps = 7, max = 400) {
  const out = [{ x: at.x, y: at.y, z: at.z, d: 0 }], seen = new Set([key(at.x, at.z)]);
  for (let i = 0; i < out.length && out.length < max; i++) {
    const c = out[i];
    if (c.d >= steps) continue;
    for (const [dx, dz] of SIDES) {
      const x = c.x + dx, z = c.z + dz;
      if (seen.has(key(x, z))) continue;
      for (const dy of [0, 1, -1]) {
        const y = c.y + dy;
        if (!world.standable(x, y, z)) continue;
        if (dy > 0 && world.isSolid(c.x, c.y + 2, c.z)) continue;
        if (dy < 0 && world.isSolid(x, c.y + 1, z)) continue;
        seen.add(key(x, z)); out.push({ x, y, z, d: c.d + 1 });
        break;
      }
    }
  }
  return out;
}
// The floor nearest to a point (within r columns, up 3 and down 6) that someone can stand on and walk about from: a
// lone step, a headstone or the top of a monument is passed over for the ground beside it. null when there is none.
export function floorAt(world, p, r = 3, room = 14) {
  const px = Math.floor(p.x), pz = Math.floor(p.z), py = Math.round(p.y);
  let best = null, most = 0;
  for (let d = 0; d <= r; d++) for (let dx = -d; dx <= d; dx++) for (let dz = -d; dz <= d; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== d) continue;
    const y = world.surfaceY(px + dx, pz + dz, py, 3, 6);
    if (y == null) continue;
    const at = { x: px + dx, y, z: pz + dz }, n = openFloor(world, at, room, room).length;
    if (n >= room) return at;
    if (n > most) { most = n; best = at; }
  }
  return best;
}
// How well a body `tall` and `wide` blocks fits standing in a cell: 0 is well, more is worse (its head through the
// roof, its shoulders in the walls).
export function squeeze(world, c, tall = 1.8, wide = 0.7) {
  let bad = 0;
  for (let h = 2; h < Math.min(6, Math.ceil(tall - 0.15)); h++) if (world.isSolid(c.x, c.y + h, c.z)) { bad += 4 * (Math.ceil(tall - 0.15) - h); break; }
  if (wide > 1.1) for (const [dx, dz] of [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (world.isSolid(c.x + dx, c.y + 1, c.z + dz)) bad += dx && dz ? 0.7 : 1.6;
  return bad;
}
// Is there room at an exact spot for the body that walks (0.3 to each side, two high)?
const clearAt = (world, x, y, z) => {
  for (const ox of [-0.3, 0.3]) for (const oz of [-0.3, 0.3]) for (const h of [0, 1]) if (world.isSolid(Math.floor(x + ox), y + h, Math.floor(z + oz))) return false;
  return true;
};
// The spots a group takes: `want` is where each would like to stand, in order, as { x, z, tall, wide }; `cells` the
// open floor round it (openFloor); `taken` spots others hold already, { x, z, wide }. Each gets { x, y, z }: where it
// would like to be when there is floor and room there, or else the best open cell near it, apart from the others.
export function takeSpots(world, cells, want, taken = []) {
  const at = new Map(cells.map((c) => [key(c.x, c.z), c])), held = [...taken], fits = new Map();
  const crowd = (x, z, wide) => held.reduce((n, h) => { const gap = Math.max(0.9, (wide + h.wide) / 2 + 0.1), d = Math.hypot(h.x - x, h.z - z); return n + (d < gap ? 5 * (gap - d) / gap + 3 : 0); }, 0);
  const tight = (c, m) => { const k = key(c.x, c.z) + '|' + m.tall + '|' + m.wide; if (!fits.has(k)) fits.set(k, squeeze(world, c, m.tall, m.wide)); return fits.get(k); };
  return want.map((m) => {
    const own = at.get(key(Math.floor(m.x), Math.floor(m.z)));
    let spot = null;
    if (own && clearAt(world, m.x, own.y, m.z) && !tight(own, m) && !crowd(m.x, m.z, m.wide) && !world.isWater(own.x, own.y, own.z)) spot = { x: m.x, y: own.y, z: m.z };
    if (!spot) {
      let best = null, bs = Infinity;
      for (const c of cells) {
        const x = c.x + 0.5, z = c.z + 0.5;
        const s = Math.hypot(x - m.x, z - m.z) + tight(c, m) + crowd(x, z, m.wide) + (world.isWater(c.x, c.y, c.z) ? 6 : 0);
        if (s < bs) { bs = s; best = c; }
      }
      spot = best && { x: best.x + 0.5, y: best.y, z: best.z + 0.5 };
    }
    if (spot) held.push({ x: spot.x, z: spot.z, wide: m.wide });
    return spot;
  });
}
// The cells of the way on foot from a place's mouth to its heart. In a place dug into the ground only the part along
// its floor, past the stair down, counts. null when there is no way on foot.
export function wayThrough(world, from, to) {
  const a = floorAt(world, from), b = floorAt(world, to);
  if (!a || !b) return null;
  const way = findPath(world, a.x, a.y, a.z, b.x, b.y, b.z, 6000);
  if (!way?.complete) return null;
  const cells = way.map((p) => ({ x: Math.floor(p.x), y: p.y, z: Math.floor(p.z) }));
  if (a.y - b.y < 4) return cells;
  const foot = cells.findIndex((c) => c.y <= b.y + 1);
  return cells.slice(Math.min(cells.length - 1, foot + 2));
}
