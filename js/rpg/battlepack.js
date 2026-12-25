// A battle as plain data, and back again: for another player's game (game/coopbattle.js: a fight joined, watched or put
// right) and for a match of the Ranked Ladder taken up where it stands (game/pglive.js, on a thread of its own through
// game/pgwork.js: so nothing here may need a page). Nothing in it points into the world it was fought in.
import { Battle } from './combat.js';
import { RNG } from '../core/math.js';

// Plain data of anything a battle keeps: sets and maps, at any depth, as { $set } and { $map } (JSON alone would make
// them empty objects), and back. What is not a number JSON can hold (Infinity: a charge that never runs out) is kept too.
const flat = (k, v) => (v instanceof Set ? { $set: [...v] } : v instanceof Map ? { $map: [...v] } : v === Infinity ? { $inf: 1 } : v === -Infinity ? { $inf: -1 } : v);
const full = (k, v) => (v && typeof v === 'object' ? (Array.isArray(v.$set) ? new Set(v.$set) : Array.isArray(v.$map) ? new Map(v.$map) : v.$inf ? v.$inf * Infinity : v) : v);
const plain = (v) => JSON.parse(JSON.stringify(v, flat));
const whole = (v) => JSON.parse(JSON.stringify(v), full);
const copy = (v) => JSON.parse(JSON.stringify(v));

export function packBattle(b) {
  const SKIP = new Set(['grid', 'rng', 'units', 'coming', 'fled', 'cur', 'ground', 'events', 'log', 'onEnd', 'meta', 'inv', 'invs', '_sw', '_swTurn', 'coop', 'blow', 'startBag', 'shared']);
  const f = {};
  for (const [k, v] of Object.entries(b)) if (!SKIP.has(k) && typeof v !== 'function') f[k] = v;
  const chars = {};
  for (const u of [...b.units, ...b.coming]) if (u.ref && typeof u.ref === 'object') chars[u.uid] = copy(u.ref);
  const meta = {};
  for (const [k, v] of Object.entries(b.meta || {})) if (v == null || typeof v !== 'object' && typeof v !== 'function') meta[k] = v;
  return {
    grid: packGrid(b.grid), rng: b.rng.s, units: b.units.map(packUnit), coming: b.coming.map(packUnit), cur: b.cur?.uid || null,
    fled: b.fled.map((u) => u.uid), ground: [...b.ground.entries()], invs: copy(b.invs || {}), f: plain(f), chars, meta,
  };
}
// g: the game that takes it (whose NPCs a unit's record is looked up among), if any. The battle goes on from exactly
// where it stood when it was packed: the same dice, the same turn.
export function unpackBattle(P, g = null) {
  const b = Object.create(Battle.prototype);
  Object.assign(b, whole(P.f));
  b.grid = unpackGrid(P.grid);
  b.rng = new RNG(1); b.rng.s = P.rng >>> 0;
  b.units = P.units.map((p) => unpackUnit(p, P.chars, g));
  b.coming = P.coming.map((p) => unpackUnit(p, P.chars, g));
  b.fled = P.fled.map((uid) => b.units.find((u) => u.uid === uid)).filter(Boolean);
  b.cur = P.cur ? b.units.find((u) => u.uid === P.cur) || null : null;
  b.ground = new Map(P.ground);
  b.invs = P.invs || {};
  b.inv = [];
  b.events = []; b.log = [];
  return b;
}

// A unit as plain data: its sets as lists; what points into this game's world (its character, its NPC's record, its
// body in the world) left out, to be put back by the game that takes it (unpackUnit).
export function packUnit(u) {
  const out = {};
  for (const [k, v] of Object.entries(u)) {
    if (k === 'ref' || k === 'ent' || k === 'startRef' || typeof v === 'function') continue;
    if (k === 'npcRec') { if (v?.id) out.$npc = v.id; continue; }
    out[k] = v;
  }
  return plain(out);
}
export function unpackUnit(p, chars, g) {
  const u = whole(p);
  if (u.$npc) { u.npcRec = g?.S?.npcs?.[u.$npc] || { id: u.$npc, name: u.name, race: u.race || 'human', look: u.look || {} }; delete u.$npc; }
  if (chars?.[u.uid]) u.ref = copy(chars[u.uid]);
  return u;
}
function packGrid(G) {
  const out = {};
  for (const [k, v] of Object.entries(G)) out[k] = ArrayBuffer.isView(v) ? { $ta: v.constructor.name, a: Array.from(v) } : v;
  return out;
}
const TYPED = { Int16Array, Uint8Array, Float32Array, Int32Array, Uint16Array, Float64Array, Int8Array, Uint32Array };
function unpackGrid(P) {
  const out = {};
  for (const [k, v] of Object.entries(P)) out[k] = v && v.$ta ? new (TYPED[v.$ta] || Float32Array)(v.a) : v;
  return out;
}
