// Gojo and Sukuna on their feet (#455): now and then one of them says something to the other, over their heads (low on the
// screen, with a name to it, when whoever speaks is out of the picture). With you, wherever you walk; and on the road, if
// you come near enough to overhear the two of them. What they say is data/banter.js; how sharp it is follows how far the
// two of them have come to trust you (sim/jujutsu.js easyShare). In a battle it is game/battletalk.js instead.
import { THREE } from '../render/renderer.js';
import { ROAD, ALLIED, duets, counted } from '../data/banter.js';
import { easyShare, PAIR } from '../sim/jujutsu.js';
import { biomeAt, heightAt, BIOME } from '../world/geo.js';
import { hourOf } from '../sim/time.js';
import { beside } from './rivals.js';

export const FIRST = [18, 32], EVERY = [75, 140]; // seconds: until the first once they are together, and between one and the next
const NEAR = 14, HEARD = 11;
const say = (line) => 0.95 + line.length * 0.038;

// What there is for them to say where they are. c: { mood, party, night, rain, fog, forest, town, outside, g, s }
export function fitting(c, said = []) {
  if (c.after) return [...duets(ALLIED, c.g + c.s === 0 ? 'winNone' : c.g > c.s ? 'winMoreG' : c.s > c.g ? 'winMoreS' : 'winEven', c.mood), ...ROAD.filter((x) => x.after && x.mood === c.mood && x.when(c))];
  const L = ROAD.filter((x) => !x.after && (!x.mood || x.mood === c.mood) && (!x.you || c.party) && (!x.when || x.when(c))), fresh = L.filter((x) => !said.includes(x.id));
  const here = fresh.filter((x) => x.when); // (what only fits here comes first, half the time)
  return here.length && Math.random() < 0.5 ? here : fresh;
}

export class Banter {
  constructor(g) { this.g = g; this.wait = null; this.lines = []; this.bubbles = new Map(); this.v = new THREE.Vector3(); }
  // The two of them, if they are together and near you: [gojo's entity, sukuna's], and whether they are with you
  two() {
    const g = this.g, S = g.S, E = g.entities, P = g.player?.body.pos;
    if (!S?.npcs || !P || !E || !S.player.metSorcerers) return null;
    const me = PAIR.find((id) => S.player.guest === id); // (you are one of the two yourself, sim/asguest.js: then it is you and the other, with you)
    const party = PAIR.every((id) => id === me || beside(S, id)), es = PAIR.map((id) => (id === me ? { model: g.player.model, body: g.player.body } : (party ? E.comp : E.npc)?.get(id)));
    if (es.some((e) => !e?.model?.visible || e.talking || e.sceneHidden || e.unseen || e.lying || e.battleHidden)) return null;
    if (!party && me) return null;
    if (!party && PAIR.some((id) => !S.npcs[id]?.traveler || S.npcs[id].inParty)) return null;
    const [a, b] = es.map((e) => e.body.pos), off = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) + Math.abs(p.y - q.y) * 2;
    if (off(a, b) > NEAR || Math.min(off(a, P), off(b, P)) > (party ? NEAR : HEARD)) return null;
    return { es, party, me };
  }
  here(party) {
    const g = this.g, S = g.S, P = g.player.body.pos, h = hourOf(S.t), w = g.weather || {}, out = !g.city && !g.tomb && !g.interior?.(), b = out ? biomeAt(P.x, P.z, heightAt(P.x, P.z)) : null;
    return { party, mood: Math.random() < easyShare(S) ? 'easy' : 'sharp', night: h < 5 || h > 21, rain: (w.rain || 0) > 0.25 && !g.interior?.() && !g.tomb, fog: (w.fog || 0) > 0.55 && out, forest: b === BIOME.FOREST, town: b === BIOME.TOWN || (!!g.city && !g.city.road && !g.city.estate), outside: out };
  }
  begin(T, after = null) {
    const J = (this.g.S.player.jj ||= {}), c = this.here(T.party && !T.me), L = fitting({ ...c, ...(after || {}), after: !!after }, J.said);
    if (!L.length) { if (!after) J.said = (J.said || []).slice(-6); return false; }
    const x = L[(Math.random() * L.length) | 0];
    if (x.id && !after) J.said = [...(J.said || []).filter((id) => id !== x.id), x.id];
    let t = 0.1;
    this.lines = x.lines.map(([id, line]) => { const text = after ? counted(line, after.g, after.s) : line, q = { id, text, at: t }; t += say(text); return q; });
    return true;
  }
  update(dt) {
    const g = this.g, live = g.mode === 'explore' && !g.cinema && !g.ui?.modalOpen?.();
    if (!live) { for (const b of this.bubbles.values()) b.el.style.display = 'none'; return; }
    const T = this.two();
    if (!T) { this.lines = []; this.wait = null; this.clear(); return; }
    const D = g.duoTally;
    if (D && T.party && !this.lines.length) { // straight after a battle: whose it was
      g.duoTally = null;
      if (performance.now() - D.at < 45000) { this.begin(T, D); this.lines.forEach((q) => { q.at += 1.2; }); this.wait = null; }
    }
    if (!this.lines.length) {
      this.wait ??= rnd(...FIRST);
      this.wait -= dt;
      if (this.wait <= 0 && performance.now() >= (g.rivalWait || 0)) { this.wait = rnd(...EVERY); this.begin(T); }
    }
    for (const q of [...this.lines]) if ((q.at -= dt) <= 0) { this.lines.splice(this.lines.indexOf(q), 1); this.speak(T.es[PAIR.indexOf(q.id)], q); }
    this.draw(dt);
  }
  // over their head if they can be seen, and otherwise low on the screen with their name
  speak(e, q) {
    if (!this.at(e)) { this.g.ui.subtitle(this.g.S.npcs[q.id]?.name || (q.id === 'gojo' ? 'Satoru Gojo' : 'Ryomen Sukuna'), `"${q.text}"`); return; }
    this.drop(q.id);
    const el = document.createElement('div'), host = document.getElementById('ui');
    if (!host) return;
    el.className = 'callout say walksay'; el.textContent = `"${q.text}"`; host.appendChild(el);
    this.bubbles.set(q.id, { el, e, t: 2.1 + q.text.length * 0.05, w: el.offsetWidth });
  }
  // where a word over their head goes on the screen, or null when that is not on it
  at(e) {
    const p = e.body.pos;
    this.v.set(p.x, p.y + 2.12, p.z).project(this.g.r.camera);
    return this.v.z > 1 || Math.abs(this.v.x) > 0.95 || this.v.y > 0.92 || this.v.y < -0.9 ? null : { x: (this.v.x + 1) / 2 * innerWidth, y: (1 - this.v.y) / 2 * innerHeight };
  }
  draw(dt) {
    for (const [id, b] of this.bubbles) {
      if ((b.t -= dt) <= 0) { this.drop(id); continue; }
      const p = this.at(b.e);
      b.el.style.display = p ? '' : 'none';
      if (!p) continue;
      const x = Math.max(b.w / 2 + 8, Math.min(innerWidth - b.w / 2 - 8, p.x));
      b.el.style.opacity = Math.min(1, b.t * 3);
      b.el.style.transform = `translate(${x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
  drop(id) { this.bubbles.get(id)?.el.remove(); this.bubbles.delete(id); }
  clear() { for (const id of [...this.bubbles.keys()]) this.drop(id); }
}
const rnd = (a, b) => a + Math.random() * (b - a);
