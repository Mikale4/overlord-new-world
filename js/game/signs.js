// What a mentor has sent you out for, as it stands in the world (sim/mentors.js):
//   find:place:n     n things to look at, about the place: each a glint you walk up to, and what you saw there in words
//   follow:place:n   something that goes on ahead of you, from spot to spot, and waits for you at each
// They are laid the first time you come to the place (T.spots, kept with the quest), only where you can walk from where
// you stand: the ground is searched outward from your feet, so nothing is ever put behind a wall or across the water.
import * as THREE from '../../vendor/three/three.module.min.js';
import * as M from '../sim/mentors.js';
import { B, BLOCKS } from '../data/blocks.js';
import { bodyFits } from './physics.js';
import { buildLead, prints, glint } from '../render/leads.js';
import { prop } from '../render/trialprops.js';
import { VFX } from '../render/vfx.js';
import { whereOf, moved } from './mentortalk.js';

const REACH = 46, SPEED = 7.4, NEAR = 3.4;
const TREES = new Set([B.LOG, B.BIRCH_LOG, B.DEAD_WOOD, B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES]);
const PROP_COL = { herb: 0x5aa84a, lump: 0x8c8c94, heap: 0xe4dcc8, scroll: 0xe8d8b0, tuft: 0x8a6a48, scale: 0x5a8ac0, shroom: 0xb05038, bolt_cloth: 0xe8e4da, shard: 0x8a6048, plate: 0x7a8494, planks: 0x9a6c40 };
const key = (x, z) => x * 4096 + z;

// Every cell you can walk to from p (one step up or down at a time), within `reach` of it and `far` steps:
// Map cell -> { x, y, z, d (steps), from }.
export function flood(W, p, reach = REACH, far = 70) {
  const x0 = Math.floor(p.x), z0 = Math.floor(p.z), y0 = Math.floor(p.y + 0.3), seen = new Map(), Q = [];
  const stand = (x, y, z) => W.standable(x, y, z) && !W.isWater(x, y, z);
  let s = null;
  for (let r = 0; r <= 4 && !s; r++) for (let dx = -r; dx <= r && !s; dx++) for (let dz = -r; dz <= r && !s; dz++) if (Math.max(Math.abs(dx), Math.abs(dz)) === r) for (const dy of [0, 1, -1, 2, -2, -3]) if (stand(x0 + dx, y0 + dy, z0 + dz)) { s = { x: x0 + dx, y: y0 + dy, z: z0 + dz, d: 0, from: null }; break; }
  if (!s) return seen;
  seen.set(key(s.x, s.z), s); Q.push(s);
  for (let i = 0; i < Q.length; i++) {
    const c = Q[i];
    if (c.d >= far) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + dx, z = c.z + dz, k = key(x, z);
      if (seen.has(k) || Math.abs(x - x0) > reach || Math.abs(z - z0) > reach || x < 2 || z < 2 || x >= W.X - 2 || z >= W.Z - 2) continue;
      const y = stand(x, c.y, z) ? c.y : stand(x, c.y + 1, z) && !W.isSolid(c.x, c.y + 2, c.z) ? c.y + 1 : stand(x, c.y - 1, z) && !W.isSolid(x, c.y + 1, z) ? c.y - 1 : null;
      if (y == null) continue;
      const n = { x, y, z, d: c.d + 1, from: c };
      seen.set(k, n); Q.push(n);
    }
  }
  return seen;
}
export const roofed = (W, c) => { for (let dy = 2; dy <= 14; dy++) { const b = W.getBlock(c.x, c.y + dy, c.z); if (BLOCKS[b]?.solid && !TREES.has(b)) return true; } return false; };
const wetBy = (W, c) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (W.isWater(c.x + dx, c.y - 1, c.z + dz) || W.isWater(c.x + dx, c.y, c.z + dz)) return true; return false; };
const clear = (W, c) => bodyFits(W, c.x + 0.5, c.y, c.z + 0.5) && !BLOCKS[W.getBlock(c.x, c.y, c.z)]?.liquid;
const shuffled = (L, rnd) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
// Where n things lie, or the n places one that goes on ahead of you stops at: [[x, y, z], …]. Under the sky where there
// is any (in the dwarves' halls there is none), apart from each other, and by the water if it is a matter of the water.
export function lay(W, p, kind, n, { wet = false, rnd = Math.random } = {}) {
  const all = flood(W, p), out = [];
  if (all.size < 500) return null; // (shut in: a pit, a yard, a room. It waits until you are out of it)
  let cells = [...all.values()].filter((c) => c.d >= 6 && clear(W, c));
  const open = cells.filter((c) => !roofed(W, c)); if (open.length >= n * 6) cells = open;
  if (wet) { const shore = cells.filter((c) => wetBy(W, c)); if (shore.length >= n * 2) cells = shore; }
  const bare = cells.filter((c) => !W.getBlock(c.x, c.y, c.z)); if (bare.length >= n * 6) cells = bare; // (not in the tall grass)
  if (!cells.length) cells = [...all.values()];
  if (!cells.length) return null;
  shuffled(cells, rnd);
  const far = (c, sep) => out.every((o) => Math.hypot(o[0] - c.x, o[2] - c.z) >= sep);
  if (kind === 'find') {
    for (let sep = 17; out.length < n && sep > 1; sep *= 0.8) for (const c of cells) { if (out.length >= n) break; if (far(c, sep)) out.push([c.x, c.y, c.z]); }
  } else {
    let at = cells.filter((c) => c.d >= 7 && c.d <= 12)[0] || cells.reduce((a, c) => (c.d < a.d ? c : a));
    out.push([at.x, at.y, at.z]);
    const good = new Set(cells.map((c) => key(c.x, c.z)));
    while (out.length < n) {
      const L = shuffled([...flood(W, { x: at.x + 0.5, y: at.y, z: at.z + 0.5 }, 24, 22).values()].filter((c) => c.d >= 11 && good.has(key(c.x, c.z)) && all.has(key(c.x, c.z))), rnd);
      let c = null;
      for (let sep = 14; !c && sep > 3; sep -= 3) c = L.find((k) => far(k, sep));
      c ||= L.reduce((a, k) => { const m = Math.min(...out.map((o) => Math.hypot(o[0] - k.x, o[2] - k.z))); return m > (a?.m ?? -1) ? { k, m } : a; }, null)?.k; if (!c) break;
      out.push([c.x, c.y, c.z]); at = c;
    }
  }
  while (out.length < n) out.push([...out[out.length % Math.max(1, out.length)]]); // (hardly any ground: some lie together)
  return out;
}
// The way from one spot to the next, cell by cell, as it can be walked; straight there if the ground has changed since.
function wayTo(W, a, b) {
  const F = flood(W, { x: a[0] + 0.5, y: a[1], z: a[2] + 0.5 }, 40, 60), L = [];
  for (let c = F.get(key(b[0], b[2])); c; c = c.from) L.unshift([c.x, c.y, c.z]);
  return L.length ? L : [a, b];
}

export class Signs {
  constructor(g) { this.g = g; this.views = new Map(); this.t = 0; this.acc = 9; this.root = new THREE.Group(); this.world = null; }
  clear() { for (const v of this.views.values()) this.drop(v); this.views.clear(); }
  drop(v) { for (const m of v.marks || []) { m.glint?.dispose(); this.root.remove(m.obj); } for (const o of v.trail || []) this.root.remove(o); if (v.lead) { this.root.remove(v.lead.obj); v.lead.dispose?.(); } }
  floor(x, y, z) { return this.g.world.floorY ? this.g.world.floorY(x, y, z) : y; }
  // What of it is here, now and then: laid the first time, put up, taken away.
  sync() {
    const g = this.g, S = g.S, here = whereOf(g), want = new Set();
    if (this.root.parent !== g.r.scene) g.r.scene.add(this.root);
    if (this.world !== g.world) { this.clear(); this.world = g.world; }
    if (!g.tomb && S) for (const kind of ['find', 'follow']) for (const q of M.sentOut(S, kind)) {
      const T = q.target, P = M.placeAt(S, T.at);
      if (!P || P.map !== here.map) continue;
      if (!T.spots) {
        const f = g.player.body.pos;
        if (!M.isHere(S, T.at, here) || !g.player.body.onGround || (here.map === 'land' && roofed(g.world, { x: Math.floor(f.x), y: Math.floor(f.y), z: Math.floor(f.z) }))) continue; // (out of doors, in the borderlands)
        T.spots = lay(g.world, g.player.body.pos, kind, T.n, { wet: T.at === 'lake' });
        if (!T.spots) { delete T.spots; this.acc = -2.5; continue; }
        g.sfx?.('toast');
        g.ui.toast(kind === 'find' ? `${q.title}: ${T.n} things here are worth a closer look.` : `${q.title}: there it is. Go after it.`, 5200);
      }
      want.add(q.id);
      if (!this.views.has(q.id)) this.views.set(q.id, kind === 'find' ? this.putFind(q) : this.putFollow(q));
    }
    for (const [id, v] of this.views) if (!want.has(id) && !(v.leaving > 0)) { this.drop(v); this.views.delete(id); }
  }
  place(o, [x, y, z], up = 0) { o.position.set(x + 0.5, this.floor(x, y, z) + up, z + 0.5); return o; }
  putFind(q) {
    const v = { q, marks: [] }, T = q.target;
    T.spots.forEach((s, i) => {
      const at = T.seen.indexOf(i), obj = new THREE.Group(), m = { i, s, obj, glint: null };
      if (at < 0) { m.glint = glint(); obj.add(m.glint.obj); } else this.reveal(m, q, at);
      this.place(obj, s); this.root.add(obj); v.marks.push(m);
    });
    return v;
  }
  // the thing itself, once you have looked: what the words are about, where it is a thing
  reveal(m, q, nth) {
    const id = M.sightOf(q, this.g.S, nth)?.[1]; if (!id) return;
    const o = id === 'prints' ? prints() : prop(id, PROP_COL[id], { scale: id === 'plate' || id === 'skull' || id === 'rune' ? 1 : 0.8 });
    if (id === 'prints') o.position.y = 0.03;
    o.rotation.y = (m.s[0] * 7 + m.s[2] * 3) % 6; m.obj.add(o);
  }
  putFollow(q) {
    const T = q.target, v = { q, lead: buildLead(T.what || 'ghost'), way: null, k: 0, trail: [] };
    this.place(v.lead.obj, T.spots[q.progress] || T.spots[0]); this.root.add(v.lead.obj);
    if (T.what === 'tracks') this.tread(v, T.spots[q.progress] || T.spots[0]);
    return v;
  }
  // one print more of something you cannot see, and the oldest gone
  tread(v, at, yaw = 0) { const o = prints(); this.place(o, at, 0.03); o.rotation.y = yaw; o.scale.setScalar(1.25); this.root.add(o); v.trail.push(o); if (v.trail.length > 16) this.root.remove(v.trail.shift()); }
  update(dt) {
    const g = this.g;
    this.t += dt; this.acc += dt;
    this.root.visible = true;
    if (this.acc >= 0.5) { this.acc = 0; this.sync(); }
    if (!this.views.size) return;
    const p = g.player.body.pos, fx = (g.wvfx ||= new VFX(g.r.scene)), spark = (this.spark = (this.spark || 0) + dt) > 0.35;
    if (spark) this.spark = 0;
    for (const v of [...this.views.values()]) {
      for (const m of v.marks || []) if (m.glint) {
        m.glint.step(this.t + m.i);
        const o = m.obj.position, d = Math.hypot(o.x - p.x, o.z - p.z); m.obj.visible = d < 90;
        if (spark && d < 28) fx.burst({ x: o.x, y: o.y + 0.3, z: o.z }, 1, { col: [0xffe6a0, 0xffffff], speed: 0.4, up: 1, g: -0.3, life: 1.1, size: 0.07 });
      }
      if (v.lead) this.run(v, dt, p, fx, spark);
    }
  }
  run(v, dt, p, fx, spark) {
    const o = v.lead.obj.position, T = v.q.target, d = Math.hypot(o.x - p.x, o.z - p.z), seen = d < 90;
    v.lead.obj.visible = seen;
    if (v.leaving > 0) { // it has shown you what it had to show
      v.leaving -= dt; v.lead.step(this.t, dt, false);
      const k = Math.max(0.01, Math.min(1, v.leaving / 1.2)); v.lead.obj.scale.setScalar(k);
      if (v.leaving <= 0) { this.drop(v); this.views.delete(v.q.id); }
      return;
    }
    if (v.way) {
      let left = SPEED * (d > 26 ? 0.6 : 1) * dt; // (not out of sight, if it can help it)
      while (left > 0 && v.k < v.way.length) {
        const w = v.way[v.k], tx = w[0] + 0.5, tz = w[2] + 0.5, dx = tx - o.x, dz = tz - o.z, l = Math.hypot(dx, dz);
        if (l <= left) { o.x = tx; o.z = tz; left -= l; v.k++; if (T.what === 'tracks' && v.k % 2 === 0) this.tread(v, w, v.lead.obj.rotation.y); } else { o.x += dx / l * left; o.z += dz / l * left; left = 0; }
        if (l > 0.01) { const a = Math.atan2(dx, dz), r = v.lead.obj.rotation; let q = a - r.y; q = Math.atan2(Math.sin(q), Math.cos(q)); r.y += q * Math.min(1, dt * 10); }
        const y = this.floor(w[0], w[1], w[2]); o.y += (y - o.y) * Math.min(1, dt * 12);
      }
      if (v.k >= v.way.length) v.way = null;
    } else if (d < NEAR && Math.abs(o.y - p.y) < 4 && this.g.mode === 'explore') this.reached(v);
    else if (d < 14) { const a = Math.atan2(p.x - o.x, p.z - o.z), r = v.lead.obj.rotation; const q = Math.atan2(Math.sin(a - r.y), Math.cos(a - r.y)); r.y += q * Math.min(1, dt * 3); } // it looks round for you
    if (seen) v.lead.step(this.t, dt, !!v.way);
    if (spark && d < 40 && v.lead.col != null) fx.burst({ x: o.x, y: o.y + v.lead.height * 0.6, z: o.z }, v.way ? 3 : 1, { col: [v.lead.col, 0xffffff], speed: 0.5, up: 0.7, g: -0.2, life: 1.2, size: 0.08 });
  }
  // You have caught it up: it goes on, or that was the last of it.
  reached(v) {
    const g = this.g, q = v.q, T = q.target;
    q.progress++; g.sfx?.('pickup');
    if (q.progress < T.n) { v.way = wayTo(g.world, T.spots[q.progress - 1], T.spots[q.progress]); v.k = 0; return; }
    v.leaving = 2.4;
    this.tell(q, M.replyOf(q, g.S), `${T.n} of ${T.n}`);
  }
  tell(q, text, sub) { const g = this.g; g.sfx?.('quest'); g.ui.openDialogue({ who: q.title, sub, text: String(text || ''), opts: [{ label: M.questDone(g.S, q) ? 'That was the last of it' : 'Go on', fn: () => null }] }); moved(g, q); }
  // A glint at your feet: { label, sign }.
  ahead(pos) {
    let best = null, bd = 2.5;
    for (const v of this.views.values()) for (const m of v.marks || []) if (m.glint) { const o = m.obj.position, d = Math.hypot(o.x - pos.x, o.z - pos.z); if (d < bd && Math.abs(o.y - pos.y) < 3) { bd = d; best = { label: 'Look closer', sign: { v, m } }; } }
    return best;
  }
  use({ v, m }) {
    const T = v.q.target;
    if (!m.glint || T.seen.includes(m.i)) return;
    const nth = T.seen.length; T.seen.push(m.i); v.q.progress = T.seen.length;
    m.glint.dispose(); m.obj.remove(m.glint.obj); m.glint = null;
    this.reveal(m, v.q, nth);
    this.tell(v.q, M.sightOf(v.q, this.g.S, nth)?.[0], `${T.seen.length} of ${T.n}`);
  }
  // Where the map should point: the nearest thing not yet looked at, or the one you are going after.
  target(q) {
    const T = q.target, P = this.g.player.body.pos;
    if (!T.spots) return null;
    const lead = this.views.get(q.id)?.lead?.obj.position; if (lead) return { x: lead.x - 0.5, z: lead.z - 0.5 };
    const L = T.do === 'follow' ? [T.spots[q.progress]] : T.spots.filter((s, i) => !T.seen.includes(i));
    const s = L.filter(Boolean).sort((a, b) => Math.hypot(a[0] - P.x, a[2] - P.z) - Math.hypot(b[0] - P.x, b[2] - P.z))[0];
    return s ? { x: s[0], z: s[2] } : null;
  }
}
