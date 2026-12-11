// The page's GUI bridge (see tools/roblox/js/web/gui.js for the calls): how the web engine's screens reach Roblox's
// GUI objects, and how the player's mouse, touches and keys come back.
//
// This file is the reference: under Node it keeps the objects as plain data (dump() returns them) and takes input
// pushed by a test (push()). In the Roblox place the module is replaced by the same calls written in Luau over real
// Instances (tools/roblox/roblox/WebGui.luau), so both must behave alike.
//
// Input comes back from poll() as a list of events, each a list whose first item says what it is:
//   ['move', x, y]                      the mouse moved (page pixels)
//   ['down', x, y, button]              a mouse button went down (0 left, 1 middle, 2 right)
//   ['up', x, y, button]
//   ['wheel', x, y, dy]                 the wheel turned (dy > 0: towards the player, as the web's deltaY)
//   ['touch', phase, id, x, y]          a finger: phase 'start' | 'move' | 'end' | 'cancel'
//   ['key', down, key, code, shift, ctrl, alt, repeat]   key and code as the web's KeyboardEvent has them
//   ['focus', objectId]                 the player started typing in a TextBox
//   ['text', objectId, text]            the TextBox's text changed
//   ['blur', objectId, enter]           the player stopped typing (enter: by pressing Enter)
//   ['scroll', objectId, x, y]          the player scrolled a ScrollingFrame to x, y
//   ['size', w, h]                      the screen changed size

let next = 1;
const objs = new Map(); // id -> { c, name, parent, p }
let queue = [];
let size = [1280, 720];

export function make(cls, parent, name) {
  const id = next++;
  if (parent !== 0 && !objs.has(parent)) throw new Error(`webgui: no object ${parent} to put a ${cls} in`);
  objs.set(id, { c: cls, name, parent, p: {} });
  return id;
}
export function set(id, prop, value) {
  const o = objs.get(id);
  if (!o) throw new Error(`webgui: no object ${id} to set ${prop} on`);
  o.p[prop] = value;
}
export function kill(id) {
  if (!objs.has(id)) throw new Error(`webgui: no object ${id} to destroy`);
  for (const o of objs.values()) if (o.parent === id) throw new Error(`webgui: object ${id} destroyed before its children`);
  objs.delete(id);
}
export function screen() { return size.slice(); }
export function poll() { const q = queue; queue = []; return q; }
// the fonts: widths of text as Roblox would set it. The reference guesses (a fixed share of the size per letter);
// the Luau side measures with TextService.
export function fonts() {
  return {
    width(cs, s) { return String(s).length * cs.fontSize * 0.55; },
    metrics(cs) { const z = cs.fontSize; return { ascent: z * 0.9, descent: z * 0.22, normal: z * 1.15, xh: z * 0.5 }; },
  };
}
// once a frame, after the page is drawn (the Luau side has nothing to do here either: Roblox draws at the frame's end)
export function flush() {}
// A question the page puts to the player and waits for, as a browser's confirm(), alert() and prompt() do: kind
// 'confirm' | 'alert' | 'prompt'. Returns the answer (true or false; nothing; the text typed, or null when cancelled),
// or undefined when it cannot be asked (the page then goes on as if declined). The reference answers from the list a
// test gives with answer(), and keeps what was asked in asked.
let answers = [];
export const asked = [];
export function ask(kind, message, dflt) { asked.push([kind, message, dflt]); return answers.length ? answers.shift() : undefined; }
export function answer(...a) { answers.push(...a); }

// ------------------------------------------------------------------------------------------ for tests (Node only)
export function push(ev) { queue.push(ev); }
export function resize(w, h) { size = [w, h]; queue.push(['size', w, h]); }
export function count() { return objs.size; }
export function reset() { objs.clear(); queue = []; next = 1; size = [1280, 720]; answers = []; asked.length = 0; }
// the objects as a tree: { id, c, name, p, kids }
export function dump() {
  const kids = new Map();
  for (const [id, o] of objs) { if (!kids.has(o.parent)) kids.set(o.parent, []); kids.get(o.parent).push(id); }
  const tree = (id) => { const o = objs.get(id); return { id, c: o.c, name: o.name, p: o.p, kids: (kids.get(id) || []).map(tree) }; };
  return (kids.get(0) || []).map(tree);
}
