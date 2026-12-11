// Keeps Roblox's GUI objects in step with the painter's tree (paint.js): each paint gives a new tree of plain nodes;
// apply() changes the objects already made only where the tree differs (the same node keeps its object from paint to
// paint, found by its key and its parents' keys), makes the new ones and destroys the gone ones.
//
// The objects are made through a bridge of four calls, so this file runs the same under Node (the reference bridge,
// tools/roblox/js/webgui.js, which keeps the objects as data) and in Roblox (tools/roblox/roblox/WebGui.luau, over real
// Instances):
//   make(className, parentId, name) -> id    (parent 0: the page's ScreenGui)
//   set(id, property, value)                  values as paint.js describes them (UDim2 [xs, xo, ys, yo], ...)
//   kill(id)                                  destroys the object (its children have been killed first)
// The bridge reports what the player did to an object by its id (a TextBox's text, a ScrollingFrame's position):
// elementOf(id) gives the page element it shows.

// what a property goes back to when the painter stops giving it (a property not here makes the object again)
const RESET = {
  TextTruncate: 'None', ClipsDescendants: false, Rotation: 0, AnchorPoint: [0, 0], TextStrokeTransparency: 1,
  BackgroundTransparency: 0, Visible: true, TextTransparency: 0, ZIndex: 1, LineJoinMode: 'Round', Enabled: true,
};

function same(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false;
  return true;
}

export class Gui {
  constructor(bridge) {
    this.b = bridge;
    this.live = new Map(); // path -> { id, c, p, el, gen, depth }
    this.byId = new Map(); // id -> record
    this.gen = 0;
    this.ops = 0; // calls made to the bridge by the last apply (for tests and the frame-time readout)
  }
  apply(root) {
    const gen = ++this.gen;
    this.ops = 0;
    this.node(root, 0, '', 0, gen);
    // the objects no longer painted: children first, so each kill finds its object
    const dead = [];
    for (const r of this.live.values()) if (r.gen !== gen) dead.push(r);
    if (dead.length) {
      dead.sort((p, q) => q.depth - p.depth);
      for (const r of dead) this.drop(r);
    }
    return this.ops;
  }
  node(n, parentId, parentPath, depth, gen) {
    const path = parentPath + '/' + n.c + ':' + n.k;
    let rec = this.live.get(path);
    if (rec) {
      for (const name of Object.keys(n.p)) {
        const v = n.p[name];
        if (!same(rec.p[name], v)) { this.b.set(rec.id, name, v); rec.p[name] = v; this.ops++; }
      }
      let remake = false;
      for (const name of Object.keys(rec.p)) {
        if (name in n.p) continue;
        if (!(name in RESET)) { remake = true; break; }
        this.b.set(rec.id, name, RESET[name]); delete rec.p[name]; this.ops++;
      }
      if (remake) {
        // a property that cannot be put back: the object and everything in it are made again
        const prefix = path + '/';
        const gone = [];
        for (const [p, r] of this.live) if (p === path || p.startsWith(prefix)) gone.push(r);
        gone.sort((p, q) => q.depth - p.depth);
        for (const r of gone) this.drop(r);
        rec = undefined;
      }
    }
    if (!rec) {
      const id = this.b.make(n.c, parentId, n.k);
      this.ops++;
      rec = { id, c: n.c, p: {}, el: null, gen, depth, path };
      // the properties first, then the object goes on screen (the bridge parents it when made: Roblox draws nothing
      // until the frame ends, so the order does not show)
      for (const name of Object.keys(n.p)) { this.b.set(id, name, n.p[name]); rec.p[name] = n.p[name]; this.ops++; }
      this.live.set(path, rec);
      this.byId.set(id, rec);
    }
    rec.gen = gen;
    rec.el = n.el || null;
    for (const k of n.kids) this.node(k, rec.id, path, depth + 1, gen);
  }
  drop(r) {
    this.b.kill(r.id);
    this.ops++;
    this.live.delete(r.path);
    this.byId.delete(r.id);
  }
  // the page element an object shows (TextBoxes and ScrollingFrames), or null
  elementOf(id) { const r = this.byId.get(id); return r ? r.el : null; }
  // the player changed a property of an object (typed in it, scrolled it): remember it, so the next apply does not
  // set it back to the same value the frame after
  heard(id, name, v) { const r = this.byId.get(id); if (r) r.p[name] = v; }
  idOf(el, cls) { for (const r of this.live.values()) if (r.el === el && (!cls || r.c === cls)) return r.id; return 0; }
  clear() {
    const all = [...this.live.values()].sort((p, q) => q.depth - p.depth);
    for (const r of all) this.drop(r);
  }
}
