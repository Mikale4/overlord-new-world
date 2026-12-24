// Whose body has changed, and into what: the body a racial advancement or awakening gives the one who has it
// (data/bodies.js says what each looks like; render/evolve.js draws it; Settings → Evolved bodies turns it off).
import { CLASSES } from '../data/classes.js';
import { WAS } from '../data/tree.js';
import { BODIES } from '../data/bodies.js';

const known = new Map();
// The body this class gives (a data/bodies.js id), or null. A racial class from before the class tree gives the body of
// the class of the tree that takes its place (data/tree.js WAS), unless it has one of its own.
export function bodyOfClass(id) {
  if (!known.has(id)) known.set(id, BODIES[id] ? id : CLASSES[id]?.racial ? (WAS[id] || []).find((t) => BODIES[t]) || null : null);
  return known.get(id);
}
// How far along its line a racial class lies: one more than the racial class it is built on.
const depth = (id, seen = new Set()) => { if (seen.has(id)) return 0; seen.add(id); return 1 + Math.max(0, ...(CLASSES[id]?.req || []).filter((r) => r.cls && CLASSES[r.cls]?.racial).map((r) => depth(r.cls, seen))); };
// The body c stands in: that of the awakening they have, or else of the advancement furthest along, then highest, then
// taken last. c.bodyAs (a class id) asks for that class's own instead (the picture on its level-up tile).
export function evolvedBody(c) {
  if (c?.bodyAs) return bodyOfClass(c.bodyAs);
  let best = null, top = -1, n = 0;
  for (const [id, l] of Object.entries(c?.classes || {})) {
    n++;
    const b = l > 0 ? bodyOfClass(id) : null;
    if (!b) continue;
    const v = (b.startsWith('rw_') ? 1e6 : 0) + depth(id) * 1e4 + l * 100 + n;
    if (v > top) { top = v; best = b; }
  }
  return best;
}
