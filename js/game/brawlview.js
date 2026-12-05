// What you see of a fight you only watch (game/brawl.js): a small bar of hit points over each one still standing
// in it (green for a wagon's side, red for the robbers), and the damage of each blow rising off whoever took it.
// Drawn in the #labels layer, only while you explore.
import { THREE } from '../render/renderer.js';

export class BrawlView {
  constructor(g) { this.g = g; this.els = new Map(); this.pops = []; this.v = new THREE.Vector3(); this.box = null; }
  host() {
    const labels = document.getElementById('labels');
    if (!labels) return null;
    if (!this.box || !this.box.isConnected) { this.box = document.createElement('div'); this.box.className = 'brawlbox'; labels.appendChild(this.box); }
    return this.box;
  }
  clear() { for (const el of this.els.values()) el.remove(); this.els.clear(); for (const p of this.pops) p.el.remove(); this.pops = []; }
  // where a point over someone's head is on the screen, or null
  screen(e, up) {
    const g = this.g, p = e.body.pos;
    if (!e.model?.visible || Math.abs(p.y - g.player.body.pos.y) > 12) return null;
    if (e.headH == null) { const b = new THREE.Box3().setFromObject(e.model); e.headH = Number.isFinite(b.max.y) ? Math.max(1.2, b.max.y - p.y) : 2.2; }
    this.v.set(p.x, p.y + e.headH + up, p.z).project(g.r.camera);
    if (this.v.z > 1 || this.v.z < -1) return null;
    const W = innerWidth, H = innerHeight, x = (this.v.x * 0.5 + 0.5) * W, y = (-this.v.y * 0.5 + 0.5) * H;
    return x < -40 || x > W + 40 || y < -40 || y > H + 40 ? null : { x, y };
  }
  // the damage of a blow (a number), or 'miss', rising off e for a moment
  pop(e, what, crit = false) {
    const host = this.host();
    if (!host || !e?.body) return;
    const el = document.createElement('div');
    el.className = `brawlpop${what === 'miss' ? ' miss' : ''}${crit ? ' crit' : ''}`;
    el.textContent = what === 'miss' ? 'miss' : String(what);
    host.appendChild(el);
    this.pops.push({ e, el, t: 0, dx: (Math.random() - 0.5) * 24 });
  }
  update(dt = 1 / 60) {
    const g = this.g;
    if (g.mode !== 'explore' || !g.S || g.ui.modalOpen?.()) { this.clear(); return; }
    const host = this.host();
    if (!host) return;
    g.r.camera.updateMatrixWorld();
    const keep = new Set(), P = g.player.body.pos;
    for (const v of g.loneViews?.values() || []) {
      const B = v.brawl;
      if (!B) continue;
      for (const f of B.f) {
        if (f.down || f.fled || !f.ent) continue;
        const d = Math.hypot(f.pos.x - P.x, f.pos.z - P.z);
        if (d > 60) continue;
        const at = this.screen(f.ent, 0.12);
        if (!at) continue;
        const key = f.key;
        let el = this.els.get(key);
        if (!el) { el = document.createElement('div'); el.className = `brawlhp ${f.side === 'a' ? 'ours' : 'foe'}`; el.innerHTML = '<i></i>'; host.appendChild(el); this.els.set(key, el); }
        el.firstChild.style.width = `${Math.round(Math.max(0, f.hp / f.maxHp) * 100)}%`;
        const s = Math.max(0.8, Math.min(1.15, 1.25 - d / 40));
        el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%) scale(${s.toFixed(2)})`;
        el.style.zIndex = String(900 - Math.round(d * 10));
        keep.add(key);
      }
    }
    for (const [k, el] of this.els) if (!keep.has(k)) { el.remove(); this.els.delete(k); }
    this.pops = this.pops.filter((p) => {
      p.t += dt;
      const at = p.t < 1.1 && p.e.model?.parent ? this.screen(p.e, 0.3) : null;
      if (!at) { p.el.remove(); return false; }
      p.el.style.transform = `translate(${(at.x + p.dx).toFixed(1)}px, ${(at.y - p.t * 38).toFixed(1)}px) translate(-50%, -100%)`;
      p.el.style.opacity = String(Math.min(1, 2.2 - p.t * 2));
      return true;
    });
  }
}
