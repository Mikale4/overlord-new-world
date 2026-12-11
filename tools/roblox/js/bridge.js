// The Roblox renderer's (tools/roblox/js/renderer.js) way to the screen: a few calls that take numbers and give back
// handles, so the translated game never touches a Roblox object itself.
//
// This file is the reference: run under Node it keeps what would be on screen as plain data (dump() returns it, for
// the tests and the preview in tools/roblox/preview). In the Roblox place the module is replaced by the same calls
// written in Luau over real Instances (tools/roblox/roblox/Bridge.luau), so both must behave alike.
//
// Units are the game's metres; the Luau side turns them into studs. Positions are three.js's world space, which has
// the same axes as Roblox's (y up, a camera looking down -z).
//
// A part list is a flat array, PART numbers per part: centre x, y, z; size x, y, z; its turn about x, y and z
// (radians, in that order as three.js's 'XYZ' Euler angles, which is Roblox's CFrame.Angles); colour (0xRRGGBB);
// material (an index into render/boxes.js MATERIALS); kind (render/boxes.js KIND); shape (SHAPE).
export const PART = 13;
export const SHAPE = { BLOCK: 0, BALL: 1, CYLINDER: 2 }; // a cylinder's axis is the part's own y

let next = 1;
const folders = new Map(); // id -> {name, parent}
const statics = new Map(); // folder id -> [part lists]
const templates = new Map(); // id -> part list
const things = new Map(); // id -> {tid, parent, m: [12 numbers], tint: [7], on}
let cam = null, env = null;

// a folder of things in the world, inside another (0: the world itself)
export function folder(name, parent = 0) { const id = next++; folders.set(id, { name, parent }); statics.set(id, []); return id; }
// parts that never move, in world space
export function parts(f, list) { statics.get(f).push(list.slice()); }
// a model's parts in its own space, to be placed as many times as wanted with instance()
export function template(list) { const id = next++; templates.set(id, list.slice()); return id; }
// a copy of a template in the world, hidden until it is moved
export function instance(tid, parent = 0) { const id = next++; things.set(id, { tid, parent, m: null, tint: null, on: true }); return id; }
// where an instance stands: three.js's world matrix (column-major), its first three columns and the translation
export function move(id, a, b, c, d, e, f, g, h, i, x, y, z) { things.get(id).m = [a, b, c, d, e, f, g, h, i, x, y, z]; }
// its material: a colour to multiply the parts' own by, a glow to add, and how opaque it is
export function tint(id, r, g, b, er, eg, eb, opacity) { things.get(id).tint = [r, g, b, er, eg, eb, opacity]; }
export function show(id, on) { const t = things.get(id); if (t) t.on = !!on; }
// an instance, a template or a folder (with everything in it)
export function destroy(id) {
  if (things.delete(id) || templates.delete(id)) return;
  if (!folders.has(id)) return;
  for (const [k, t] of things) if (t.parent === id) things.delete(k);
  for (const [k, f] of folders) if (f.parent === id) destroy(k);
  folders.delete(id); statics.delete(id);
}
// the camera: its world matrix as for move(), the vertical field of view in degrees
export function camera(a, b, c, d, e, f, g, h, i, x, y, z, fov) { cam = { m: [a, b, c, d, e, f, g, h, i, x, y, z], fov }; }
// the light: the hour, the fog's colour (0xRRGGBB) and its near and far ends in metres, the ambient light's colour,
// the sun's colour and brightness, cloud cover and rain (0..1), a lightning flash (0..1), the film look (0/1)
export function light(hour, fog, near, far, amb, sun, bright, cloud, rain, flash, film) { env = { hour, fog, near, far, amb, sun, bright, cloud, rain, flash, film }; }
// the size of the screen in pixels
export function viewport() { return [1280, 720]; }
// sends the frame's moves to the screen together (Roblox moves many parts at once faster than one by one)
export function flush() {}
// long work that the platform may spread over several frames (Roblox pauses it for a frame now and then, so the screen
// keeps moving); returns what fn returns
export function heavy(fn) { return fn(); }
// let the platform breathe during a long build (Roblox stops a script that runs too long without yielding)
export function breathe() {}

// What would be on screen (for the tests and the preview): every part in world space as {p: centre, x, y, z: its
// three edges as vectors (size and turn together), colour, material, kind, shape, opacity}, the camera and the light.
export function dump() {
  const out = [];
  const shown = (f) => { for (let p = f; p; p = folders.get(p)?.parent) if (!folders.has(p)) return false; return true; };
  // the part's three edges: its size along its own axes, turned by its angles
  const edges = (l, i) => {
    const a = Math.cos(l[i + 6]), b = Math.sin(l[i + 6]), c = Math.cos(l[i + 7]), d = Math.sin(l[i + 7]), e = Math.cos(l[i + 8]), f = Math.sin(l[i + 8]);
    const sx = l[i + 3], sy = l[i + 4], sz = l[i + 5];
    return [[c * e * sx, (a * f + b * e * d) * sx, (b * f - a * e * d) * sx], [-c * f * sy, (a * e - b * f * d) * sy, (b * e + a * f * d) * sy], [d * sz, -b * c * sz, a * c * sz]];
  };
  for (const [f, lists] of statics) {
    if (!shown(f)) continue;
    for (const l of lists) for (let i = 0; i < l.length; i += PART) {
      const [x, y, z] = edges(l, i);
      out.push({ p: [l[i], l[i + 1], l[i + 2]], x, y, z, colour: l[i + 9], material: l[i + 10], kind: l[i + 11], shape: l[i + 12], opacity: 1 });
    }
  }
  for (const t of things.values()) {
    if (!t.on || !t.m || !shown(t.parent)) continue;
    const l = templates.get(t.tid);
    if (!l) continue;
    const [a, b, c, d, e, f, g, h, i, X, Y, Z] = t.m, [tr, tg, tb, er, eg, eb, op] = t.tint || [1, 1, 1, 0, 0, 0, 1];
    const M = (v) => [a * v[0] + d * v[1] + g * v[2], b * v[0] + e * v[1] + h * v[2], c * v[0] + f * v[1] + i * v[2]];
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v)));
    for (let k = 0; k < l.length; k += PART) {
      const col = l[k + 9], [x, y, z] = edges(l, k);
      const colour = (ch(((col >> 16) & 255) * tr + er * 255) << 16) | (ch(((col >> 8) & 255) * tg + eg * 255) << 8) | ch((col & 255) * tb + eb * 255);
      const P = M([l[k], l[k + 1], l[k + 2]]);
      out.push({ p: [P[0] + X, P[1] + Y, P[2] + Z], x: M(x), y: M(y), z: M(z), colour, material: l[k + 10], kind: l[k + 11], shape: l[k + 12], opacity: op });
    }
  }
  return { parts: out, camera: cam, light: env };
}
// how many parts are on screen
export function count() { return dump().parts.length; }
export function reset() { next = 1; folders.clear(); statics.clear(); templates.clear(); things.clear(); cam = env = null; }
