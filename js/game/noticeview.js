// The notice meter: an eye over a monster group you are near, or over a guard while you are wanted, so you can
// tell whether you are sneaking up on them (or past them) unseen.
//   closed eye, faint   you are near the edge of their senses, but not inside them
//   open eye, empty     they could notice you here, and have not yet
//   filling bar         they are noticing you (sim/senses.js); past half way a monster group stops and turns to
//                       look ("?"), and when the bar is full they have seen you ("!"): monsters come for you,
//                       guards come to arrest you
//   grey "?"            a monster group lost you and is going back
// And the stare (violet), in a town that takes you for a monster: over the people who can see you, filling while
// they work out what you are under your disguise (Game.exposureCheck), "?" past half way, "!" when they cry out.
// Out of everyone's sight it shows over your own head, eye shut, while it fades.
// Drawn in the #labels layer, only while you explore.
import { THREE } from '../render/renderer.js';
import { GUARD_ROLES, GUARD_RANGE } from './entities.js';

const EYE_OPEN = '<svg viewBox="0 0 24 14" aria-hidden="true"><path d="M1 7C5 1.5 19 1.5 23 7C19 12.5 5 12.5 1 7Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="7" r="3.2" fill="currentColor"/></svg>';
const EYE_SHUT = '<svg viewBox="0 0 24 14" aria-hidden="true"><path d="M1 6C5 11 19 11 23 6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 9.2 4.6 11.4M12 10.4V12.8M18 9.2l1.4 2.2" stroke="currentColor" stroke-width="1.3"/></svg>';

export class NoticeView {
  constructor(g) {
    this.g = g;
    this.els = new Map();
    this.v = new THREE.Vector3();
    this.box = null;
  }
  host() {
    const labels = document.getElementById('labels');
    if (!labels) return null;
    if (!this.box || !this.box.isConnected) { this.box = document.createElement('div'); this.box.className = 'noticebox'; labels.appendChild(this.box); }
    return this.box;
  }
  clear() { for (const el of this.els.values()) el.remove(); this.els.clear(); }
  headHeight(e) {
    if (e.headH == null) { const b = new THREE.Box3().setFromObject(e.model); e.headH = Number.isFinite(b.max.y) ? Math.max(1.2, b.max.y - e.body.pos.y) : 2.2; }
    return e.headH;
  }
  update() {
    const g = this.g;
    if (g.mode !== 'explore' || !g.S || g.ui.modalOpen?.()) { this.clear(); return; }
    const host = this.host();
    if (!host) return;
    const cam = g.r.camera, P = g.player.body.pos;
    cam.updateMatrixWorld();
    const keep = new Set();
    for (const pack of g.entities.packs) {
      const lead = pack.ents[0];
      if (!lead || pack.hostile === false || pack.tk) continue; // (pack.tk: after another player of a co-op world, game/coopmon.js)
      const p = lead.body.pos, d = Math.hypot(p.x - P.x, p.z - P.z), range = g.entities.aggroOf(pack);
      const chase = pack.state === 'chase', lost = pack.state === 'return' && pack.cool <= 0, n = pack.notice || 0;
      if (!chase && !lost && n <= 0.001 && d > range * 1.5 + 2) continue;
      const state = chase ? 'seen' : lost ? 'lost' : n > 0.001 ? (n >= 0.5 ? 'sus look' : 'sus') : d <= range ? 'calm' : 'far';
      if (this.draw(host, cam, pack.id, lead, d, chase ? 1 : n, state, chase ? '!' : lost || n >= 0.5 ? '?' : '')) keep.add(pack.id);
    }
    // guards, while you are wanted here (and while what they noticed fades after)
    const wanted = !!g.wantedHere?.();
    for (const e of g.entities.list) {
      if (e.kind !== 'npc' || !GUARD_ROLES.has(g.S.npcs[e.npcId]?.role) || e.state === 'sleep') continue;
      const n = e.notice || 0, p = e.body.pos, d = Math.hypot(p.x - P.x, p.z - P.z);
      if (n <= 0.001 && (!wanted || d > GUARD_RANGE * 1.5)) continue;
      const state = n >= 1 ? 'seen' : n > 0.001 ? (n >= 0.5 ? 'sus look' : 'sus') : d <= GUARD_RANGE ? 'calm' : 'far';
      const key = 'g:' + e.npcId;
      if (this.draw(host, cam, key, e, d, n, state, n >= 1 ? '!' : n >= 0.5 ? '?' : '')) keep.add(key);
    }
    // the stare: townsfolk working out what you are (not over a guard already showing his own meter)
    const st = g.stareView?.();
    if (st) {
      let shown = false;
      for (const e of st.who) {
        if (!e?.body || keep.has('g:' + e.npcId) || !g.entities.list.includes(e)) continue;
        const p = e.body.pos, d = Math.hypot(p.x - P.x, p.z - P.z), key = 's:' + e.npcId;
        const state = st.cried ? 'stare seen' : st.fill >= 0.5 ? 'stare look' : 'stare';
        if (this.draw(host, cam, key, e, d, st.fill, state, st.cried ? '!' : st.fill >= 0.5 ? '?' : '')) { keep.add(key); shown = true; }
      }
      if (!shown && !st.cried && g.player.model && this.draw(host, cam, 's:me', g.player, 0, st.fill, 'stare fade', '')) keep.add('s:me');
    }
    for (const [id, el] of this.els) if (!keep.has(id)) { el.remove(); this.els.delete(id); }
  }
  draw(host, cam, key, e, d, fill, state, mark) {
    if (!e.model?.visible) return false;
    const p = e.body.pos;
    if (Math.abs(p.y - this.g.player.body.pos.y) > 12) return false;
    this.v.set(p.x, p.y + this.headHeight(e) + 0.35, p.z).project(cam);
    if (this.v.z > 1 || this.v.z < -1) return false;
    const W = innerWidth, H = innerHeight, x = (this.v.x * 0.5 + 0.5) * W, y = (-this.v.y * 0.5 + 0.5) * H;
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) return false;
    let el = this.els.get(key);
    if (!el) {
      el = document.createElement('div'); el.className = 'notice';
      el.innerHTML = '<span class="eye"></span><b class="mk"></b><span class="bar"><i></i></span>';
      host.appendChild(el); this.els.set(key, el);
    }
    if (el.dataset.s !== state || el.dataset.m !== mark) {
      el.dataset.s = state; el.dataset.m = mark; el.className = `notice ${state}`;
      el.querySelector('.eye').innerHTML = state === 'far' || state === 'stare fade' ? EYE_SHUT : EYE_OPEN;
      el.querySelector('.mk').textContent = mark;
    }
    el.querySelector('.bar i').style.width = `${Math.round(Math.min(1, fill) * 100)}%`;
    // nearer ones draw a little larger, and over farther ones
    const s = Math.max(0.85, Math.min(1.15, 1.25 - d / 40));
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${s.toFixed(2)})`;
    el.style.zIndex = String(1000 - Math.round(d * 10));
    return true;
  }
}
