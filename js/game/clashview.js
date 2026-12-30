// Domains against domains, on screen (#464, #485; the rules are in rpg/clash.js). The page is split between everyone in the
// clash: each has a strip of it with a picture of their domain (assets/domains, taken in the game by tools/bake_domains.mjs)
// and themselves in front of it, alive (render/faces.js), and between two strips runs a torn, burning edge. The owner, of
// #485: "more dynamic and dramatic and cinematic. Like a real struggle between sides. Voice lines and everything too."
//   - It opens close on each face, with a word from each (data/clashlines.js), and then the two worlds are thrown together.
//   - Beat by beat they strike at each other, each in its own way (cuts, light, cards, fire), and the edge is shoved to and
//     fro between them: a strip is as wide as what is left of its clash bar, and it swings past that at every blow.
//   - Push, brace or feint: everything holds its breath, close on both, both choices come up at once, and whoever read the
//     other breaks through.
//   - A last stand: the rest goes dark, a heart beats, and either a blow lands that shoves the edge across the page, or the
//     world behind them cracks from top to bottom.
//   - An empty bar: that world cracks, its owner has a last word, it comes down in pieces, and the winner's runs over the page.
// All of that in the round (the owner: "Dramatic 3D 360 degree view of the clash, with camera moving dynamically"): once
// the two flat worlds have slammed into each other, game/clashstage.js takes the picture over: both worlds whole, the fighters
// between them, a camera that goes round them, their faces close (render/moods.js), and a cheap trick from each side
// (game/clashtricks.js). The cards, the lines and the questions stay on the page over it. Without it (Settings: Domains:
// Simple; a device that can't) the strips go on as above. What happens, and when, is one list for both (show).
//   ask(o)    the question: may a domain of yours join in? { title, on: [those in it], by: [{ u, ab, world, mp }], note(chosen),
//             pick: [uids chosen to begin with] }. Resolves to the uids of those who go in ([]: nobody); close() takes it back
//   choose(L, o)  a choice in the middle of it, over the page as it stands. L: everyone in it now (battleview.js clashNow).
//             o: { title, html, opts: [[key, name, note]], best, cls }. Resolves to the key
//   hold(L, text) somebody on another screen is choosing: the page waits, and says so
//   show(e, words)  a stretch of the clash (a 'clash' event): up to the next question, or to the end of it. words: what the
//             winner and the loser say of it ([{ uid, line }], game/battletalk.js)
// The strips lie side by side, one above the other on a screen held upright. A tap on the page plays the rest faster.
import { addFace } from '../render/faces.js';
import { playAction, animate, attackAnim } from '../render/models.js';
import { heianForm } from '../rpg/character.js';
import { setMood } from '../render/moods.js';
import { raiseStage } from './clashstage.js';
import { LEAD, BLOW } from './clashduel.js';
import { TRICK_LINES } from '../data/clashlines.js';

const LIGHT = { void: '#7fd8ff', shrine: '#ff4a38', wonder: '#d9a8ff', purgatory: '#ff9a3c' };
const CARDS = ['#f7f2e6', '#e9567b', '#7fb4ff', '#ffd76a'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ease = (k) => 1 - (1 - k) ** 3, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (k, a, b) => clamp((k - a) / (b - a));
const tear = (n) => { const j = Math.sin(n * 12.9898) * 43758.5453; return j - Math.floor(j) - 0.5; };
const N = 22; // (points along an edge)
// how each strikes, in the flesh (render/models.js playAction)
// a last stand that lands (game/clashduel.js finisher): seen first from here, then from there
const FINISH_CAM = { void: ['hand', 'back'], shrine: ['hand', 'low'], wonder: ['over', 'low'], purgatory: ['over', 'low'] };
const MOVES = { void: ['cast', 'sweep'], shrine: ['slash', 'sweep'], wonder: ['cast', 'raise'], purgatory: ['weapon', 'cast'] };
const WAYS = { // how the next blow is met: a mark and a word
  push: ['Push', 'M4 24h26M20 12l14 12-14 12M34 10v28'],
  brace: ['Brace', 'M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11z'],
  feint: ['Feint', 'M6 36c4-20 16-26 26-20M24 8l10 8-8 10M14 40c6-10 16-14 26-10'],
};
const mark = (w) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${WAYS[w][1]}"/></svg>`;
const reading = (s) => clamp(0.75 + s.length * 0.026, 1.15, 2.3); // seconds a line is up before the next thing

export class ClashView {
  constructor(view) { this.v = view; this.el = null; this.raf = 0; }
  get up() { return this.el.clientHeight > this.el.clientWidth; }

  // Who stands next to whom: the two sides by turns, so that every world has a foe's beside it as far as that goes
  order(L) {
    const s = L[0].side, A = L.filter((x) => x.side === s), B = L.filter((x) => x.side !== s), out = [], first = B.length > A.length ? B : A, then = first === A ? B : A;
    for (let i = 0; i < first.length; i++) { out.push(first[i]); if (then[i]) out.push(then[i]); }
    return out;
  }
  // The page for these: { uid, side, name (of the domain), world, hp, max, u }
  begin(L, cls = '') {
    this.end();
    const el = this.el = document.createElement('div'), n = L.length;
    el.className = `clash n${Math.min(n, 4)} ${cls}`; el.style.setProperty('--n', n);
    this.bands = this.order(L).map((x, i) => {
      const lit = LIGHT[x.world] || '#fff', h = document.createElement('div'), c = document.createElement('div'), full = x.full || x.hp;
      h.className = `clash-band${i % 2 ? ' odd' : ''}`; h.style.setProperty('--lit', lit);
      h.innerHTML = `<img class="clash-art" alt="" src="assets/domains/${x.world}.webp"><div class="clash-shade"></div><canvas class="clash-face"></canvas>`;
      const cv = h.querySelector('canvas'), side = n === 2 ? (i ? -1 : 1) : i === 0 ? 1 : i === n - 1 ? -1 : 0;
      c.className = `clash-card${i % 2 ? ' odd' : ''}`; c.style.setProperty('--lit', lit);
      c.innerHTML = `<div class="clash-say"></div><small>${esc(x.u?.name || '')}</small><b>${esc(x.name)}</b><div class="clash-bar"><s></s><i></i><span>${x.hp}</span></div><em>Clash health</em>`;
      const way = document.createElement('div'); way.className = `clash-way${i % 2 ? ' odd' : ''}`; way.style.setProperty('--lit', lit); way.style.setProperty('--wx', `${(i + 0.5) / n * 100}%`);
      const b = { ...x, full, lit, h, c, way, i, face1: side, w: 1 / n, to: 1 / n, v: 0, now: x.hp, seen: x.hp, trail: x.hp, out: 0, zoom: 0, lean: 0, push: 0, art: h.querySelector('.clash-art'), bar: c.querySelector('i'), ghost: c.querySelector('s'), num: c.querySelector('span'), word: c.querySelector('em'), saying: c.querySelector('.clash-say') };
      if (!x.u || !addFace(cv, () => { const m = b.model = this.v.modelOf(x.u); animate(m, 0.01, 'idle'); playAction(m, 'cast', 1.6); return m; }, x.u.uid, { px: 512, cut: true, act: (e, dt) => this.pose(b, e, dt), turn: heianForm(x.u.ref) ? 0.12 * (side || 1) : side * 0.42 /* (so that what is over half his face is seen) */ })) cv.remove();
      b.face = h.querySelector('.clash-face');
      el.append(h);
      return b;
    });
    this.fx = document.createElement('canvas'); this.fx.className = 'clash-edge'; el.append(this.fx);
    this.hud = document.createElement('div'); this.hud.className = 'clash-hud'; this.hud.append(...this.bands.flatMap((b) => [b.way, b.c])); el.append(this.hud);
    this.bars2 = document.createElement('div'); this.bars2.className = 'clash-box'; this.bars2.innerHTML = '<i></i><i></i><div class="clash-title"></div>'; el.append(this.bars2); this.title = this.bars2.querySelector('.clash-title');
    this.sub = document.createElement('div'); this.sub.className = 'clash-sub'; el.append(this.sub); this.stage = null; this.tried = new Set(); this.flat = false;
    el.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('.clash-ask')) this.hurry = true; });
    this.v.root.appendChild(el);
    this.sparks = []; this.hits = []; this.words = []; this.rings = []; this.shards = []; this.motes = []; this.last = 0; this.jolt = 0; this.tilt = 0; this.top = 0; this.hurry = false; this.dim = 0;
    this.spread(); for (const b of this.bands) { b.w = b.to; this.bars(b); }
    return el;
  }
  // is the page up for these already?
  // (the stage has the whole picture: nothing of the battle's own page over it)
  cover(on) { for (const q of [this.v.root, this.v.labels]) q?.classList?.toggle('clashing', on); }
  same(L) { return !!this.el && !this.el.classList.contains('gone') && this.bands.length === L.length && L.every((x) => this.bands.some((b) => b.uid === x.uid)); }
  // A figure on the page: its head to the foe, leaning into it, shaking with the strain of it, and thrown back when it is hit
  pose(b, e, dt) {
    const m = e.model, rig = m.userData.rig, t = this.now || 0, strain = this.heat || 0;
    animate(m, dt, 'idle'); const say = b.until && Math.sin(t * 23 + 3 * Math.sin(t * 7.7)) > -0.15, look = b.lookT > t ? b.lookNow : b.look || 'calm'; setMood(m, say ? (/grit|shout|snarl|focus/.test(look) ? 'snarl' : 'talk') : look, { bare: b.bare });
    e.zoom = (e.zoom || 0) + (b.zoom - (e.zoom || 0)) * (1 - Math.exp(-dt * 11));
    if (!rig?.head) return;
    const to = clamp(b.face1, -1, 1);
    rig.head.rotation.x += 0.07 + 0.012 * strain * Math.sin(t * 41 + b.i); rig.head.rotation.y = 0.16 * to + 0.02 * Math.sin(t * 1.7 + b.i * 2); rig.head.rotation.z = 0.03 * to + 0.01 * strain * Math.sin(t * 37 + b.i);
    if (rig.torso) rig.torso.rotation.z = -0.05 * to * strain;
  }
  end() { cancelAnimationFrame(this.raf); this.raf = 0; this.stage?.end(); this.stage = null; this.cover(false); this.v.root.querySelectorAll('.clash').forEach((x) => x.remove()); this.el = null; this.asking = null; }
  bars(b) { const f = (v) => `${clamp(v / b.max) * 100}%`; b.bar.style.width = f(b.now); b.ghost.style.width = f(b.trail); const s = String(Math.max(0, Math.round(b.seen))); if (b.num.textContent !== s) b.num.textContent = s; }

  // One frame: t in seconds since it began, dt since the last, come 0 to 1 how far the worlds have met, heat how hard they push
  frame(t, dt, come, heat) {
    const el = this.el; if (!el) return;
    const W = el.clientWidth, H = el.clientHeight, up = H > W, long = up ? H : W, wide = up ? W : H, u = clamp(long / 1100, 0.6, 1.3), B = this.bands;
    // how much of the page each has: towards what it should be, with a jerk at every blow
    let sum = 0;
    this.now = t; this.heat = heat;
    for (const b of B) {
      if (b.out) { b.w += (0 - b.w) * (1 - Math.exp(-dt * 7)); if (b.w < 0.004) b.w = 0; }
      else for (let q = 0; q < 2; q++) { b.v += ((b.to - b.w) * 95 - b.v * 8.5) * dt / 2; b.w = Math.max(0.05, b.w + b.v * dt / 2); } // (a spring: shoved, it swings past where it will settle)
      b.r = b.w + (b.out ? 0 : 0.011 * heat * Math.sin(t * 7.3 + b.i * 2.1) + 0.006 * heat * Math.sin(t * 17 + b.i)); sum += b.r;
      b.push += (0 - b.push) * (1 - Math.exp(-dt * 5)); b.lean += ((heat * 2.4 + b.push * 9) - b.lean) * (1 - Math.exp(-dt * 12));
    }
    if (this.stage) { this.staged(t, dt, heat, W, H, u, up); return; }
    let p = 0; for (const b of B) { b.a = p; p += b.r / (sum || 1); b.b = p; b.mid = (Math.max(b.a, up ? (this.top || 0) / H : 0) + b.b) / 2; } // (the middle of what can be seen of it)
    // the edges between them
    const lean = Math.min(0.13 * wide / long * (up ? 0.6 : 1), 0.3 / B.length), k = Math.min(2, devicePixelRatio || 1) * (long > 1400 ? 0.75 : 1), c = this.fx;
    const at = (base, i, s) => base + lean * (0.5 - i / N) * 2 + tear(i + s * 37) * (0.018 + 0.02 * heat) + Math.sin(t * 23 + i * 1.7 + s) * 0.0035 * heat + Math.sin(t * 9 + i * 0.6 + s * 2) * 0.007 * heat;
    const live = B.filter((b) => b.r > 0), edges = live.slice(1).map((b, i) => { const a = live[i], s = b.i; return { a, b, pts: Array.from({ length: N + 1 }, (_, q) => [at(b.a, q, s), q / N]) }; });
    const n = live.length, gap = 1 - come; // (before they meet, each comes in from its own end of the page)
    const shift = (b) => { const q = live.indexOf(b); return gap <= 0 ? 0 : (n === 2 ? (q ? 1 : -1) : q === 0 ? -1 : q === n - 1 ? 1 : 0) * 0.75 * gap; };
    const xy = ([l, w]) => (up ? [w * 100, l * 100] : [l * 100, w * 100]), poly = (l) => 'polygon(' + l.map((q) => xy(q).map((v) => v.toFixed(2) + '%').join(' ')).join(',') + ')';
    for (const b of B) {
      const q = live.indexOf(b); b.h.style.display = q < 0 ? 'none' : '';
      if (q < 0) continue;
      const s = shift(b), mid = gap > 0 && n > 2 && s === 0, x = mid ? 0.5 * gap * b.r : 0; // (one in the middle opens from a crack)
      const L = q ? edges[q - 1].pts.map(([l, w]) => [l + s + x, w]) : [[-0.4, 0], [-0.4, 1]], R = q < n - 1 ? edges[q].pts.map(([l, w]) => [l + s - x, w]) : [[1.4, 0], [1.4, 1]];
      b.shape = [...L, ...R.reverse()]; b.h.style.clipPath = poly(b.shape);
      const size = Math.min(1.12, b.r / (sum || 1) + 0.24), pos = ((b.a + b.b) / 2 + s - size / 2) * 100; // its picture grows with it, and stays behind it
      if (up) { b.art.style.top = pos + '%'; b.art.style.height = size * 100 + '%'; } else { b.art.style.left = pos + '%'; b.art.style.width = size * 100 + '%'; }
      if (b.face) {
        const z = this.zoomed(b), y = b.face.style, k = b.face1 || 0;
        y.setProperty('--at', `${((b.mid + s) * long).toFixed(1)}px`); y.setProperty('--lr', `${(b.lean * k * (up ? 0.5 : 1)).toFixed(2)}deg`); y.setProperty('--ls', (1 + 0.1 * z + 0.02 * b.push).toFixed(3));
        y.setProperty('--dx', `${((b.push * 46 + Math.sin(t * 47 + b.i) * 1.6 * heat) * k * u).toFixed(1)}px`);
      }
    }
    this.place(up, W, H, shift);
    this.dim += ((this.dark ? 0.72 : 0) - this.dim) * (1 - Math.exp(-dt * 8));
    // the canvas: what they throw at each other, and the edges over it
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    this.at = (l, w) => (up ? [w * W, l * H] : [l * W, w * H]);
    x.save(); this.under(x, t, dt, heat, u, up, W, H, gap); this.strikes(x, dt, u, up, W, H); x.restore();
    if (gap <= 0) for (const e of edges) this.edge(x, e, t, dt, heat * (e.a.side === e.b.side ? 0.25 : 1), u, up);
    this.edges = edges; this.over(x, t, dt, u, up, W, H);
    x.shadowBlur = 0; x.globalCompositeOperation = 'lighter';
    for (const q of this.sparks) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * u * dt; x.globalAlpha = clamp(q.life * 3); x.fillStyle = q.c; x.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); }
    this.sparks = this.sparks.filter((q) => q.life > 0);
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    // the numbers that fly off whoever was struck
    x.textAlign = 'center'; x.lineJoin = 'round';
    for (const q of this.words) {
      q.t += dt; const f = q.t / q.life, b = q.b, [cx, cy] = this.at(b.mid, up ? (b.i % 2 ? 0.36 : 0.64) : 0.63), s = (q.big ? 42 : 28) * u * (1 + 0.5 * (1 - part(f, 0, 0.16)));
      x.globalAlpha = 1 - part(f, 0.6, 1); x.font = `700 ${s}px Cinzel, Georgia, serif`; x.lineWidth = 6 * u; x.strokeStyle = 'rgba(8,3,12,.9)'; x.fillStyle = q.big ? '#ffd76a' : '#fff';
      const px = clamp(cx + q.dx * u * (up ? 0.35 : 1), 50 * u, W - 50 * u), py = cy + (up && q.dx > 0 ? 30 * u : 0) - 46 * u * ease(clamp(f)); x.strokeText(q.text, px, py); x.fillText(q.text, px, py);
    }
    x.globalAlpha = 1; this.words = this.words.filter((q) => q.t < q.life);
    this.jolt *= Math.exp(-dt * 7);
    // (the page tips toward whoever is being driven back, and leans in when it is close on somebody)
    if (B.length === 2 && !up) this.tilt += (((B[1].b - B[1].a) - (B[0].b - B[0].a)) * 1.6 * heat - this.tilt) * (1 - Math.exp(-dt * 3));
    el.style.setProperty('--tilt', `${(this.tilt + Math.sin(t * 63) * this.jolt * 0.35).toFixed(3)}deg`); el.style.setProperty('--grow', (1.02 + 0.035 * this.jolt + Math.abs(this.tilt) * 0.012).toFixed(3));
    el.style.setProperty('--jx', `${(Math.sin(t * 71) * this.jolt * 14 * u).toFixed(1)}px`); el.style.setProperty('--jy', `${(Math.sin(t * 57 + 1) * this.jolt * 10 * u).toFixed(1)}px`);
  }
  // the same frame, with the stage up: it draws itself; over it only the numbers that fly off whoever was struck
  staged(t, dt, heat, W, H, u, up) {
    const S = this.stage, c = this.fx, k = Math.min(2, devicePixelRatio || 1);
    this.jolt = 0; S.update(dt, heat); if (!this.words.length && !this.inked) return; this.inked = this.words.length > 0;
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.textAlign = 'center'; x.lineJoin = 'round';
    for (const q of this.words) {
      q.t += dt; const f = q.t / q.life, at = S.spot(S.at(q.b, 0.96)); if (!at) continue;
      const s = (q.big ? 50 : 30) * u * (1 + 0.6 * (1 - part(f, 0, 0.16))), px = clamp(at[0] * W + q.dx * u * 0.4, 50 * u, W - 50 * u), py = clamp(at[1] * H, H * 0.24, H * 0.8) - 46 * u * ease(clamp(f));
      x.globalAlpha = 1 - part(f, 0.6, 1); x.font = `700 ${s}px Cinzel, Georgia, serif`; x.lineWidth = 6 * u; x.strokeStyle = 'rgba(8,3,12,.9)'; x.fillStyle = q.big ? '#ffd76a' : '#fff'; x.strokeText(q.text, px, py); x.fillText(q.text, px, py);
    }
    x.globalAlpha = 1; this.words = this.words.filter((q) => q.t < q.life);
  }
  // The two flat worlds slam together while the stage is put up behind them; it takes over in the flash of it.
  async raise(el, held) {
    const v = this.v; if (this.stage || this.flat || !v.wonder?.full?.()) return;
    cancelAnimationFrame(this.raf); let last = performance.now(), s = 0; const base = this.now || 0;
    const tick = () => { if (this.el !== el || this.stage) return; const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n; s += dt; this.frame(base + s, dt, held ? 1 : ease(clamp(s / 0.45)) ** 2, held ? 0.6 : s < 0.45 ? 0.5 : 1); this.raf = requestAnimationFrame(tick); };
    tick(); if (!held) await new Promise((r) => setTimeout(r, 420));
    const S = this.el === el && !v.skip ? await raiseStage(v, this.bands) : null;
    cancelAnimationFrame(this.raf);
    if (this.el !== el || v.skip || !v.b) { S?.end(); return; }
    if (!S) { this.flat = true; return; } // (not on this device, or not now: the strips it is)
    this.stage = S; for (const b of this.bands) { b.h.remove(); b.model = null; b.face = null; } el.classList.add('staged'); this.cover(true);
    // (the bars along the top: one side on the left, the other on the right, as they stand)
    [...this.bands].sort((a, b) => a.sg - b.sg).forEach((b, i, all) => { for (const x of [b.c, b.way]) x.classList.toggle('odd', b.sg > 0); b.c.style.order = i; b.way.style.setProperty('--wx', `${(i + 0.5) / all.length * 100}%`); });
    this.now = base + s; v.sfx('explode'); this.flash(true); S.shake(1.2);
  }
  // Each one's card keeps to the middle of its strip, never over another's and never off the page
  place(up, W, H, shift) {
    const L = this.bands.filter((b) => b.r > 0 || !b.out); if (!L.length) return;
    const size = up ? L[0].c.offsetHeight : L[0].c.offsetWidth, long = up ? H : W, pad = up ? 8 : 10, top = up ? this.top || 0 : 0, at = L.map((b) => (b.mid + (up ? 0.1 * b.r : 0)) * long);
    for (let i = 0; i < at.length; i++) at[i] = Math.max(at[i], i ? at[i - 1] + size + pad : top + size / 2 + pad);
    for (let i = at.length - 1; i >= 0; i--) at[i] = Math.min(at[i], i < at.length - 1 ? at[i + 1] - size - pad : long - size / 2 - pad);
    L.forEach((b, i) => b.c.style.setProperty('--at', `${(at[i] + shift(b) * long).toFixed(1)}px`));
  }
  edge(x, { a, b, pts }, t, dt, heat, u, up) {
    const P = pts.map(([l, w]) => this.at(l, w));
    const line = (o, w, col, blur, tint) => { x.beginPath(); P.forEach(([px, py], i) => { const n = o ? Math.sin(t * 31 + i * 5.1 + o) * o : 0; const q = up ? [px, py + n] : [px + n, py]; i ? x.lineTo(...q) : x.moveTo(...q); }); x.lineWidth = w; x.strokeStyle = col; x.shadowColor = tint; x.shadowBlur = blur; x.stroke(); };
    x.lineJoin = 'miter'; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1;
    line(7 * u, 5 * u, a.lit + '99', 26 * u, a.lit); line(-7 * u, 5 * u, b.lit + '99', 26 * u, b.lit);
    line(0, (3 + 3.5 * heat) * u, '#fffaf0', 18 * u, '#ffffff');
    for (let n = 0; n < heat * 5 && this.sparks.length < 170; n++) {
      const i = Math.floor(Math.random() * N), f = Math.random(), s = Math.random() < 0.5 ? -1 : 1, v = (120 + Math.random() * 420) * u;
      this.sparks.push({ x: P[i][0] + (P[i + 1][0] - P[i][0]) * f, y: P[i][1] + (P[i + 1][1] - P[i][1]) * f, vx: up ? (Math.random() - 0.5) * 260 * u : s * v, vy: up ? s * v : (Math.random() - 0.65) * 300 * u, life: 0.3 + Math.random() * 0.45, r: (1.5 + Math.random() * 3) * u, c: s < 0 ? b.lit : a.lit });
    }
  }

  // ---- what a world does to its foes'. One blow: from a, into b's strip
  blow(a, b, big) {
    const R = Math.random, back = a.mid > b.mid ? 1 : -1, H = { a, b, t: 0, big, back, kind: a.world, life: big ? 0.62 : 0.46, set: [] }, n = big ? 1.8 : 1;
    if (a.world === 'shrine') for (let i = 0; i < 3 * n; i++) H.set.push({ l: 0.15 + 0.7 * R(), w: 0.12 + 0.6 * R(), ang: (R() - 0.5) * 1.5 + (R() < 0.5 ? 0.5 : -0.5), len: 0.5 + R() * 0.55, at: i * 0.07 });
    else if (a.world === 'void') { for (let i = 0; i < 2 * n; i++) H.set.push({ ring: 1, w: 0.25 + 0.45 * R(), at: i * 0.09 }); for (let i = 0; i < 12 * n; i++) H.set.push({ w: R(), at: R() * 0.3, len: 0.2 + R() * 0.4 }); }
    else if (a.world === 'wonder') for (let i = 0; i < 9 * n; i++) H.set.push({ w: 0.08 + 0.8 * R(), at: R() * 0.3, spin: (R() - 0.5) * 16, bow: (R() - 0.5) * 0.4, c: CARDS[i % 4], pet: i % 3 === 2 });
    else for (let i = 0; i < 5 * n; i++) H.set.push({ w: 0.1 + 0.75 * R(), at: R() * 0.25, bow: (R() - 0.5) * 0.3, r: 0.7 + R() * 0.8 });
    const m = Math.max(1, this.bands.length - 1);
    this.hits.push(H); b.v -= (big ? 1.5 : 0.7) / m; a.v += (big ? 1.2 : 0.5) / m; a.push = Math.max(a.push, big ? 1 : 0.55); b.push = Math.min(b.push, big ? -0.9 : -0.35);
    this.rings.push({ e: [a, b], w: 0.25 + 0.5 * R(), t: 0, life: big ? 0.6 : 0.4, big, c: a.lit });
    if (big) this.jolt = 1; else this.jolt = Math.max(this.jolt, 0.4);
  }
  strikes(x, dt, u, up, W, H) {
    const wide = up ? W : H, long = up ? H : W;
    for (const S of this.hits) {
      S.t += dt; const { a, b, back } = S;
      if (b.r <= 0 || !b.shape) continue;
      const w0 = b.b - b.a, near = back > 0 ? b.b : b.a, into = (f) => near - back * f * w0; // (f 0 at the edge it comes over, 1 at the far side)
      x.save(); x.beginPath(); b.shape.forEach((q, i) => (i ? x.lineTo(...this.at(...q)) : x.moveTo(...this.at(...q)))); x.closePath(); x.clip();
      x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      const f0 = S.t / S.life; x.fillStyle = a.lit; x.globalAlpha = (S.big ? 0.22 : 0.09) * (1 - clamp(f0)) ** 2; x.fillRect(0, 0, W, H); // the whole strip lit for a moment
      for (const q of S.set) {
        const f = (f0 - q.at) / (1 - q.at); if (f <= 0 || f >= 1) continue;
        x.globalAlpha = 1 - part(f, 0.55, 1);
        if (S.kind === 'shrine') { // a cut: there at once, and thinning
          const [cx, cy] = this.at(b.a + w0 * q.l, q.w + 0.05), L = q.len * wide * 0.62, g = part(f, 0, 0.25), dx = Math.cos(q.ang), dy = Math.sin(q.ang), th = (S.big ? 11 : 7) * u * (1 - part(f, 0.25, 1));
          for (const [m, col] of [[2.6, '#ff2a1c'], [1, '#fff2ea']]) { x.fillStyle = col; x.shadowColor = '#ff2a1c'; x.shadowBlur = 16 * u; x.beginPath(); const e = L * g; x.moveTo(cx - dx * L, cy - dy * L); x.quadraticCurveTo(cx - dy * th * m, cy + dx * th * m, cx - dx * L + dx * 2 * e, cy - dy * L + dy * 2 * e); x.quadraticCurveTo(cx + dy * th * m, cy - dx * th * m, cx - dx * L, cy - dy * L); x.fill(); }
        } else if (S.kind === 'void') {
          if (q.ring) { const [cx, cy] = this.at(near, q.w); x.strokeStyle = '#d8f4ff'; x.shadowColor = '#5cc8ff'; x.shadowBlur = 20 * u; x.lineWidth = (S.big ? 9 : 5.5) * u * (1 - f); x.beginPath(); x.arc(cx, cy, ease(f) * Math.max(0.9 * w0 * long, 0.4 * wide), 0, 7); x.stroke(); }
          else { const h = ease(f) * 1.15, p0 = this.at(into(h), q.w), p1 = this.at(into(Math.max(0, h - q.len * (1 - f))), q.w); x.strokeStyle = '#ffffff'; x.shadowColor = '#7fd8ff'; x.shadowBlur = 10 * u; x.lineWidth = 2.6 * u; x.beginPath(); x.moveTo(...p0); x.lineTo(...p1); x.stroke(); }
        } else if (S.kind === 'wonder') { // cards and petals, turning as they come
          const [cx, cy] = this.at(into(f * 1.1), q.w + q.bow * Math.sin(f * Math.PI)), s = (q.pet ? 9 : 20) * u * (S.big ? 1.25 : 1);
          x.save(); x.globalCompositeOperation = 'source-over'; x.translate(cx, cy); x.rotate(q.spin * f + q.w * 6); x.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(q.spin * f * 0.8))); x.shadowColor = a.lit; x.shadowBlur = 16 * u;
          if (q.pet) { x.fillStyle = '#ff9ec4'; x.beginPath(); x.ellipse(0, 0, s, s * 0.55, 0, 0, 7); x.fill(); }
          else { x.fillStyle = '#fffaf0'; x.fillRect(-s * 0.66, -s, s * 1.32, s * 2); x.shadowBlur = 0; x.fillStyle = q.c === CARDS[0] ? '#2a1c3e' : q.c; x.beginPath(); x.moveTo(0, -s * 0.52); x.lineTo(s * 0.36, 0); x.lineTo(0, s * 0.52); x.lineTo(-s * 0.36, 0); x.fill(); }
          x.restore();
        } else { // fire, thrown
          const h = f * 1.1;
          for (let j = 0; j < 7; j++) { const g = h - j * 0.045; if (g < 0) break; const [cx, cy] = this.at(into(g), q.w + q.bow * Math.sin(clamp(f - j * 0.04) * Math.PI) + tear(j + q.w * 50) * 0.02), r = (S.big ? 24 : 16) * u * q.r * (1 - j / 8); const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, j ? '#ffb347' : '#fff6d8'); gr.addColorStop(0.45, j ? '#ff6a1a' : '#ffb347'); gr.addColorStop(1, 'rgba(160,20,0,0)'); x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
        }
        x.shadowBlur = 0;
      }
      x.restore();
    }
    this.hits = this.hits.filter((S) => S.t < S.life);
    // a world with nothing left cracks, before it is crushed
    for (const b of this.bands) if (b.broken && b.r > 0 && b.shape) {
      const f = part(b.outT += dt, 0, b.out ? 0.16 : 0.7), [cx, cy] = this.at(b.mid, 0.45);
      x.save(); x.beginPath(); b.shape.forEach((q, i) => (i ? x.lineTo(...this.at(...q)) : x.moveTo(...this.at(...q)))); x.closePath(); x.clip();
      x.strokeStyle = '#f4f0ff'; x.shadowColor = b.lit; x.shadowBlur = 12 * u; x.lineJoin = 'miter';
      for (let i = 0; i < 9; i++) { let ang = i / 9 * Math.PI * 2 + tear(i) * 0.6, px = cx, py = cy; x.lineWidth = (3.4 - i % 3) * u; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { ang += tear(i * 9 + j) * 1.1; const L = (0.05 + 0.06 * (tear(i * 5 + j) + 0.5)) * Math.max(W, H) * f; px += Math.cos(ang) * L; py += Math.sin(ang) * L; x.lineTo(px, py); } x.stroke(); }
      x.restore();
    }
  }
  spread() { // how much of the page each has coming to it, by what is left of its bar
    // (what is asked on a screen held upright lies over the uppermost strip: that is longer by as much)
    const up = this.up, top = up ? (this.top || 0) / (this.el.clientHeight || 1) : 0, hero = this.bands.find((b) => b.hero), first = this.bands.findIndex((b) => !b.out);
    const f = this.bands.map((b) => (b.out ? 0 : (0.2 + b.now / Math.max(1, b.full)) * (hero ? (b === hero ? 1.9 : 0.7) : 1))), s = f.reduce((q, v) => q + v, 0) || 1;
    this.bands.forEach((b, i) => { b.to = f[i] / s * (1 - top) + (i === first ? top : 0); });
  }

  // ---------------------------------------------------------------- the question
  ask(o) {
    const one = o.by.length === 1, on = new Set(o.pick?.length || !one ? o.pick : [o.by[0].u.uid]);
    const card = (x) => ({ uid: x.u.uid, side: x.u.side, name: x.name, world: x.world, hp: Math.max(1, Math.round(x.u.hp)), max: x.u.maxHp, u: x.u });
    const el = this.begin([...o.on.map(card), ...o.by.map(card)], 'asking'), v = this.v;
    const box = document.createElement('div'); box.className = 'clash-ask';
    const cost = (x) => (x.ab.mp ? ` <small>${x.ab.mp} MP</small>` : '');
    box.innerHTML = `<h3>${o.title}</h3>${one ? '' : `<div class="clash-pick">${o.by.map((x) => `<button class="btn" data-pick="${esc(x.u.uid)}"><i></i>${esc(x.u.name)}: ${esc(x.name)}${cost(x)}</button>`).join('')}</div>`}<p></p>
      <div class="clash-b"><button class="btn primary" data-k="in">${one ? `Join with ${esc(o.by[0].name)}${cost(o.by[0])}` : 'Join the clash'}</button><button class="btn" data-k="out">Stay out</button></div>`;
    el.appendChild(box);
    const go = box.querySelector('[data-k="in"]'), out = box.querySelector('[data-k="out"]');
    const say = () => {
      const N1 = o.note([...on]); box.querySelector('p').innerHTML = N1.html; box.classList.toggle('bad', !!N1.bad); go.disabled = !on.size;
      go.classList.toggle('primary', !!on.size); out.classList.toggle('primary', !on.size); // (staying out only hands them the field: #484)
      box.querySelectorAll('[data-pick]').forEach((b) => b.classList.toggle('on', on.has(b.dataset.pick)));
      for (const b of this.bands) { const x = o.by.some((q) => q.u.uid === b.uid), off = x && !one && !on.has(b.uid); b.h.classList.toggle('aside', off); b.c.classList.toggle('aside', off); }
      // (held upright, the box lies over the upper strip: that is longer by as much, and what it shows comes below it)
      this.top = this.up ? box.offsetTop + box.offsetHeight : 0; const f = this.top / (el.clientHeight || 1); this.bands.forEach((b, i) => { b.to = (1 - f) / this.bands.length + (i ? 0 : f); });
    };
    say();
    let t0 = performance.now(), last = t0;
    const tick = () => { if (this.el !== el) return; const n = performance.now(), t = (n - t0) / 1000; this.frame(t, Math.min(0.05, (n - last) / 1000), ease(clamp(t / 0.35)), 0.35); last = n; this.raf = requestAnimationFrame(tick); };
    tick(); v.sfx('alert');
    return new Promise((res) => {
      this.asking = res;
      box.addEventListener('click', (ev) => {
        const p = ev.target.closest('[data-pick]')?.dataset.pick, k = ev.target.closest('[data-k]')?.dataset.k;
        if (p) { on.has(p) ? on.delete(p) : on.add(p); v.sfx('click'); say(); return; }
        if (!k || this.asking !== res || (k === 'in' && !on.size)) return;
        this.asking = null; box.remove(); this.top = 0; this.spread(); el.classList.remove('asking'); v.sfx('click'); res(k === 'in' ? [...on] : []);
      });
    });
  }

  // ---- over and under the blows: what streams toward the edge, the rings where blows meet, a beam, a world in pieces
  under(x, t, dt, heat, u, up, W, H, gap) {
    if (gap > 0) return;
    const live = this.bands.filter((b) => b.r > 0), wide = up ? W : H;
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (let i = 0; i < live.length; i++) {
      const b = live[i], ends = [live[i - 1] && [b.a, 1], live[i + 1] && [b.b, -1]].filter(Boolean);
      // everything in a world leans on the edge of it
      if (ends.length && !b.broken && Math.random() < dt * 34 * heat && this.motes.length < 90) { const [at, d] = ends[Math.floor(Math.random() * ends.length)]; this.motes.push({ at, d, f: 1, w: Math.random(), s: 1.3 + Math.random() * 1.6, r: (1 + Math.random() * 2.2) * u, L: b.b - b.a, c: b.lit }); }
      // close on somebody: the air rushes past them
      const z = this.zoomed(b);
      if (z > 0.08 && b.shape) {
        const [cx, cy] = this.at(b.mid, 0.42), R0 = wide * (0.34 + 0.05 * Math.sin(t * 30));
        x.save(); x.beginPath(); b.shape.forEach((q, j) => (j ? x.lineTo(...this.at(...q)) : x.moveTo(...this.at(...q)))); x.closePath(); x.clip();
        for (let j = 0; j < 30; j++) { const n = tear(j * 3.7 + Math.floor(t * 16) * 1.31), a = (j + n) / 30 * Math.PI * 2, r0 = R0 * (1.05 + 0.5 * (n + 0.5)), r1 = r0 + Math.max(W, H) * 0.5; x.globalAlpha = 0.34 * z * (0.5 + n + 0.5); x.strokeStyle = j % 3 ? '#ffffff' : b.lit; x.lineWidth = (1 + 3.4 * (n + 0.5)) * u; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke(); }
        x.restore();
      }
    }
    for (const q of this.motes) { q.f -= dt * q.s; const l = q.at + q.d * q.f * q.L, p0 = this.at(l, q.w), p1 = this.at(l + q.d * 0.05, q.w); x.globalAlpha = clamp(1.2 - q.f) * 0.5; x.strokeStyle = q.c; x.lineWidth = q.r; x.beginPath(); x.moveTo(...p0); x.lineTo(...p1); x.stroke(); }
    this.motes = this.motes.filter((q) => q.f > 0); x.globalAlpha = 1;
  }
  over(x, t, dt, u, up, W, H) {
    x.save(); x.globalCompositeOperation = 'lighter';
    for (const q of this.rings) {
      q.t += dt; const e = this.edges.find((k) => q.e.includes(k.a) && q.e.includes(k.b)); if (!e) continue;
      const [cx, cy] = this.at(...e.pts[clamp(Math.round(q.w * N), 0, N)]), f = clamp(q.t / q.life), r = ease(f) * (q.big ? 330 : 150) * u;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r * 0.8)); g.addColorStop(0, `rgba(255,250,235,${0.85 * (1 - f) ** 2})`); g.addColorStop(1, 'rgba(255,250,235,0)'); x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, Math.max(1, r * 0.8), 0, 7); x.fill();
      x.globalAlpha = 1 - f; x.strokeStyle = '#fff'; x.shadowColor = q.c; x.shadowBlur = 22 * u; x.lineWidth = (q.big ? 10 : 5) * u * (1 - f) + 0.5; x.beginPath(); x.ellipse(cx, cy, up ? r : r * 0.62, up ? r * 0.62 : r, 0, 0, 7); x.stroke(); x.shadowBlur = 0;
    }
    this.rings = this.rings.filter((q) => q.t < q.life);
    x.restore();
    // what a broken world comes down as
    for (const q of this.shards) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1500 * u * dt; q.a += q.va * dt;
      const f = clamp(q.t / q.life); x.save(); x.globalAlpha = 1 - part(f, 0.7, 1); x.translate(q.x, q.y); x.rotate(q.a); x.scale(1, Math.max(0.15, Math.cos(q.t * q.turn)));
      x.beginPath(); q.p.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.strokeStyle = '#fff'; x.lineWidth = 2.2 * u; x.stroke(); x.clip();
      if (q.im) x.drawImage(q.im, q.ix, q.iy, q.iw, q.ih); else { x.fillStyle = q.c; x.fill(); }
      x.fillStyle = q.c; x.globalAlpha *= 0.16; x.fill(); x.restore();
    }
    this.shards = this.shards.filter((q) => q.t < q.life);
  }
  zoomed(b) { return clamp(b.zoomNow = (b.zoomNow || 0) + (b.zoom - (b.zoomNow || 0)) * 0.12); }
  // its strip in pieces, each with its bit of the picture
  shatter(b) {
    const el = this.el, W = el.clientWidth, H = el.clientHeight, up = H > W, u = clamp((up ? H : W) / 1100, 0.6, 1.3), a = clamp(b.a), z = clamp(b.b), x0 = up ? 0 : a * W, y0 = up ? a * H : 0, w = up ? W : (z - a) * W, h = up ? (z - a) * H : H;
    if (w < 4 || h < 4) return;
    const o = el.getBoundingClientRect(), r = b.art.getBoundingClientRect(), nw = b.art.naturalWidth, nh = b.art.naturalHeight, k = nw ? Math.max(r.width / nw, r.height / nh) : 0, ox = r.left - o.left + (r.width - nw * k) / 2, oy = r.top - o.top + (r.height - nh * k) * 0.4;
    const nx = clamp(Math.round(w / (120 * u)), 2, 6), ny = clamp(Math.round(h / (120 * u)), 2, 6), pt = (i, j) => [x0 + w * clamp((i + (i > 0 && i < nx ? tear(i * 7 + j * 13) * 0.8 : 0)) / nx), y0 + h * clamp((j + (j > 0 && j < ny ? tear(i * 11 + j * 5) * 0.8 : 0)) / ny)];
    const cx = x0 + w / 2, cy = y0 + h * 0.45, from = this.bands.find((q) => q.side !== b.side && !q.out), d = from && from.mid > b.mid ? -1 : 1;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const tri of [[pt(i, j), pt(i + 1, j), pt(i, j + 1)], [pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]]) {
      const mx = tri.reduce((s, p) => s + p[0], 0) / 3, my = tri.reduce((s, p) => s + p[1], 0) / 3, R = Math.random;
      this.shards.push({ p: tri.map((p) => [p[0] - mx, p[1] - my]), x: mx, y: my, vx: ((mx - cx) * 1.6 + (up ? 0 : d * 260 * u) + (R() - 0.5) * 260 * u), vy: ((my - cy) * 1.3 + (up ? d * 200 * u : 0) - R() * 420 * u), a: 0, va: (R() - 0.5) * 5, turn: 1 + R() * 3, t: 0, life: 0.95 + R() * 0.45, im: k ? b.art : null, ix: ox - mx, iy: oy - my, iw: nw * k, ih: nh * k, c: b.lit });
    }
  }

  // ---------------------------------------------------------------- what happens in it
  // the camera (clashstage.js shot), and nothing where there is none
  cam(name, a, b, secs, o) { if (this.stage) { if (name === 'two') this.stage.two(a, b, secs); else this.stage.shot(name, a, b, secs, o); } }
  // the look on a face: for good, or for a while
  mood(b, name, secs = 0) { if (!b) return; if (secs) { b.lookNow = name; b.lookT = (this.now || 0) + secs; } else { b.look = name; b.lookT = 0; } this.stage?.mood(b, name, secs); }
  hit(n) { this.jolt = Math.max(this.jolt, n); this.stage?.shake(n); }
  act(b, kind, dur = 0.55) { if (this.stage && b) { this.stage.act(b, kind, dur); return; } const m = b?.model; if (!m) return; const k = kind === 'strike' ? MOVES[b.world]?.[(b.nth = (b.nth || 0) + 1) % 2] || 'cast' : kind; playAction(m, k === 'weapon' ? attackAnim(m) : k, dur); }
  flash(strong = false) { if (this.stage?.cut) return; if (this.quiet ??= matchMedia?.('(prefers-reduced-motion: reduce)').matches) return; const d = document.createElement('div'); d.className = `clash-flash${strong ? ' strong' : ''}`; this.el.append(d); setTimeout(() => d.remove(), 520); }
  // close on one of them, the rest dark and pushed aside (null: back to all of them)
  focus(b, dark = false) {
    for (const q of this.bands) { q.hero = q === b; q.zoom = q === b ? 1 : 0; q.h.classList.toggle('dimmed', !!b && q !== b); q.c.classList.toggle('dimmed', !!b && q !== b); }
    this.el.classList.toggle('boxed', !!b); this.el.classList.toggle('last', !!b && dark); this.dark = !!b && dark; if (this.stage) this.stage.dark = this.dark ? 1 : 0; this.spread();
  }
  say(b, line, secs) {
    if (!b || (b.out && !this.stage)) return;
    if (this.stage) { this.sub.innerHTML = `<small>${esc(b.u?.name || '')}</small><span>${esc(line)}</span>`; this.sub.style.setProperty('--lit', b.lit); this.sub.classList.remove('on'); void this.sub.offsetWidth; this.sub.classList.add('on'); for (const q of this.bands) q.until = 0; b.until = this.now + secs; this.stage.talk(b, secs - 0.35); return; }
    b.saying.textContent = line; b.saying.classList.remove('on'); void b.saying.offsetWidth; b.saying.classList.add('on'); b.until = this.now + secs;
  }
  hushed() { for (const b of this.bands) if (b.until && this.now > b.until) { b.until = 0; (this.stage ? this.sub : b.saying).classList.remove('on'); } }
  // big words across the middle of the page ('' for none)
  tell(big, small = '', lit = '') { const q = this.title; q.classList.remove('on'); if (!big) return; q.style.setProperty('--lit', lit || '#ffd76a'); q.innerHTML = `<b>${esc(big)}</b>${small ? `<small>${esc(small)}</small>` : ''}`; void q.offsetWidth; q.classList.add('on'); }
  // One beat, landed. B: everyone, in the order of the event
  // (on a stage the blows themselves have been seen by now: game/clashduel.js, called a moment before)
  trade(Q, B) {
    const v = this.v, alive = B.filter((b) => b && !b.broken), won = Q.won || [], good = (a, b) => won.some(([i, j]) => B[i] === a && B[j] === b);
    if (!this.stage) for (const a of alive) for (const b of alive) {
      const i = B.indexOf(a), j = B.indexOf(b);
      if (a.side === b.side) continue;
      if (Q.stand) { if (Q.stand[i]?.ok) { for (let q = 0; q < 4; q++) this.blow(a, b, true); this.act(b, 'stagger', 0.8); } continue; }
      if (Q.way) { if (!Q.way[i] || !Q.way[j] || good(b, a)) continue; if (good(a, b)) { this.blow(a, b, true); this.blow(a, b, true); this.act(b, 'stagger', 0.7); } else this.blow(a, b, !!Q.surge[i]); continue; }
      this.blow(a, b, !!Q.surge[i]);
    }
    for (const b of alive) {
      const i = B.indexOf(b); b.now = Q.hp[i];
      if (!this.stage && (!Q.stand || Q.stand[i]?.ok)) this.act(b, 'strike', 0.5);
      if (Q.hit[i] && !(Q.stand?.[i] && !Q.stand[i].ok)) this.words.push({ b, text: `-${Q.hit[i]}`, t: 0, life: 0.75, big: !!Q.stand || won.some(([, j]) => j === i) || alive.some((a) => a.side !== b.side && Q.surge[B.indexOf(a)]), dx: (b.nth || 0) % 2 ? 74 : -74, dy: 0 });
      if (Q.hit[i]) { b.c.classList.remove('struck'); void b.c.offsetWidth; b.c.classList.add('struck'); }
      if (b.now <= 0) { b.broken = 1; b.outT = 0; b.h.classList.add('broken'); b.c.classList.add('broken'); b.word.textContent = 'Breaks'; this.act(b, 'stagger', 1.2); b.beaten = true; this.mood(b, 'hurt'); }
      else if (Q.hit[i] && !Q.stand && !Q.way) this.mood(b, alive.some((a) => a.side !== b.side && Q.surge[B.indexOf(a)]) ? 'hurt' : 'grit', 0.4);
    }
    if (!Q.stand && !Q.way) for (const b of alive) if (!b.broken) this.mood(b, this.feels(b)); // (and how it goes shows on them)
    const fell = alive.some((b) => b.broken), big = !!Q.stand || won.length > 0;
    v.sfx(fell ? 'shatter' : big || Q.surge.some(Boolean) ? 'thunder' : (this.nth = (this.nth || 0) + 1) % 2 ? 'slam' : 'hit');
    if (big) { v.sfx('explode'); this.flash(!!Q.stand); this.hit(1.5); }
    if (fell) this.hit(1.3);
    this.spread();
  }
  // how it goes for one of them, on the face: by what is left of their bar, and of the best of the foes'
  feels(b) {
    const mine = b.now / Math.max(1, b.full), theirs = Math.max(0, ...this.bands.filter((q) => q.side !== b.side && !q.out).map((q) => q.now / Math.max(1, q.full))), d = mine - theirs;
    return d > 0.28 ? 'grin' : d > 0.1 ? 'smirk' : mine < 0.34 ? 'snarl' : d < -0.12 ? 'grit' : 'focus';
  }
  // out of it: a broken world comes down, one that gives way is only pushed off the page
  fall(b, last = false) { if (b.out) return; if (this.stage) { const S = this.stage; if (b.broken) { S.shatter(b); b.w = 0; } if (!last) S.after(b.broken ? 0.9 : 0.1, () => { S.vfx.glow(S.at(b), 1.8, b.tone, 0.3, { size1: 0.2 }); b.fig.visible = false; }); } else if (b.broken) { this.shatter(b); b.w = 0; } b.out = 1; b.hero = false; b.c.classList.add('lose'); if (!b.broken) { b.c.classList.add('yield'); b.word.textContent = 'Gives way'; } b.v = 0; this.spread(); }

  async show(e, words = []) {
    const v = this.v, L = e.who.map((x) => ({ ...x, u: v.unit(x.uid) })), w = L.findIndex((x) => x.uid === e.win);
    if (v.skip || !v.cine.on()) { this.end(); if (w < 0) return; v.sfx('alert'); v.banner('Domain clash', `${L[w].u?.name || 'Someone'}'s ${L[w].name} takes the field`, 'title'); await v.wait(1.3); return; }
    const held = !!this.el, el = this.same(L) ? this.el : this.begin(L), B = L.map((x) => this.bands.find((b) => b.uid === x.uid)), at0 = !e.on;
    cancelAnimationFrame(this.raf); el.querySelector('.clash-ask')?.remove(); el.classList.remove('asking'); this.top = 0; this.hurry = false; this.tell(''); this.focus(null);
    B.forEach((b, i) => { b.full = L[i].full || L[i].hp; });
    if (!held) v.sfx('summon');
    if (!this.stage) { await this.raise(el, held); if (this.el !== el) return; if (v.skip) { this.end(); return; } }
    const S = this.stage; if (S) S.lower = 0;
    // everything that happens, and when (seconds)
    const T = [], at = (s, f) => T.push([s, f, T.length]), n = L.length, line = (i, moment, j, from) => (L[i].u && v.talk?.clashLine(L[i].u, moment, L[j]?.u, from)) || null, foeOf = (i) => { const F = L.map((x, j) => j).filter((j) => L[j].side !== L[i].side); return F.find((j) => !gone.has(j)) ?? F[0]; }, idx = (uid) => L.findIndex((x) => x.uid === uid);
    let said = 0; // (until when somebody is still being read)
    const speak = (s, i, text) => { const d = reading(text); said = Math.max(said, s + d + 0.2); at(s, () => this.say(B[i], text, d + 0.35)); return d; };
    // close on one of them, with a look on their face
    const close = (s, i, look, secs, o) => at(s, () => { this.focus(B[i], o?.dark); this.cam('face', B[i], B[foeOf(i)], secs, o); if (look) this.mood(B[i], look); });
    const gone = new Set();
    let t = 0.2, met = !!e.on || held || !!S, calm = false, ended = false;
    if (at0) {
      const IN = held || S ? 0.1 : 0.5;
      if (!held && !S) at(IN, () => { met = true; v.sfx('explode'); this.hit(1); this.flash(); });
      t = IN + 0.3;
      if (S) { // first all of it: the one world, and the other
        const a = this.bands[0], b = this.bands.find((q) => q.side !== a.side); at(0, () => { calm = true; this.cam('wide', a, b, 1.6); this.tell(a.name, `against ${b.name}`, a.lit); for (const q of B) this.mood(q, 'focus'); }); t = 1.45; at(t - 0.05, () => this.tell(''));
      }
      const open = v.talk?.clashOpening?.(L.map((x) => x.u).filter(Boolean)) || [];
      open.forEach((x, q) => { const i = idx(x.uid), d = reading(x.line); close(t, i, q ? 'grin' : 'smirk', d + 0.2); at(t, () => { if (!S) this.act(B[i], 'raise', 1.4); v.sfx('swing'); }); this.unveil(at, t + 0.3, B[i]); speak(t + 0.12, i, x.line); t += d + 0.15; });
      if (!open.length) { at(t, () => { for (const b of B) b.zoom = 0.8; this.cam('two', ...this.pair(), 1); }); for (const b of B) this.unveil(at, t + 0.3, b); t += 0.9; }
      at(t, () => { this.focus(null); this.cam('rush', this.bands[0], null, 1.5); if (S) S.exchange(B, [], [], 'meet'); for (const b of B) { if (!S) this.act(b, 'strike', 0.6); b.push = -0.8; this.mood(b, 'shout'); } });
      at(t + 0.26, () => { calm = false; v.sfx('thunder'); v.sfx('explode'); this.hit(1.5); this.flash(true); if (!S) for (const a of B) { a.push = 1; for (const b of B) if (a.side < b.side) this.rings.push({ e: [a, b], w: 0.5, t: 0, life: 0.75, big: true, c: '#fff' }); } });
      at(t + 0.8, () => { for (const b of B) this.mood(b, this.feels(b)); }); t += S ? 1.05 : 0.62;
    }
    const plain = e.beats.filter((Q) => !Q.way && !Q.stand).length, BEAT = clamp((S ? 6.4 : 4.2) / Math.max(1, plain), S ? 0.6 : 0.42, S ? 0.85 : 0.6);
    // where the camera is while they push: another place about every second, never the same twice running
    const VIEWS = ['orbit', 'over', 'low', 'back', 'orbit', 'top', 'rush', 'over', 'wide']; let view = Math.floor((v.talk?.roll?.('clashview') ?? 0.4) * VIEWS.length), cutAt = -9;
    const cut = (s, i = null, force = false) => { if (!S || (!force && s - cutAt < 1.0)) return; cutAt = s; const name = i != null ? 'face' : VIEWS[view++ % VIEWS.length], a = i ?? view % n; if (!gone.has(a)) at(s, () => this.cam(name, B[a], B[foeOf(a)], i != null ? 0.8 : 1.5, i != null ? { far: 1.4, keep: true } : undefined)); };
    // they go on fighting while somebody is still being read (nothing is struck off a bar for it)
    const wait = () => { while (S && said - t > 0.35) { if (!going) { going = true; t += LEAD; } const q = t; cut(q - LEAD - 0.02); at(q - LEAD, () => S.exchange(B)); t += Math.min(0.85, Math.max(0.6, said - t)); } t = Math.max(t, said); };
    let k = 0, broke = -1, since = 0, going = true; // (going: they are at it, so that a blow can be on its way before its beat)
    e.beats.forEach((Q, q) => {
      const last = w >= 0 && q === e.beats.length - 1, was = q ? e.beats[q - 1].hp : L.map((x) => x.hp), fell = L.map((_, i) => i).filter((i) => Q.hp[i] <= 0 && was[i] > 0);
      if (Q.way || Q.stand) { wait(); going = false; }
      if (Q.way) {
        const M = Q.way.map((m, i) => (m ? i : -1)).filter((i) => i >= 0), [i, j] = Q.won[0] || [], p0 = i ?? M[0], p1 = j ?? M.find((x) => L[x].side !== L[p0].side) ?? foeOf(p0);
        at(t, () => { calm = true; el.classList.add('boxed'); this.cam('two', B[p0], B[p1], 1.8); for (const i of M) { B[i].zoom = 0.7; this.mood(B[i], 'focus'); } v.sfx('heartbeat'); });
        at(t + 0.5, () => { v.sfx('equip'); this.hit(0.6); for (const i of M) { const b = B[i], m = Q.way[i]; b.way.innerHTML = `${mark(m)}<b>${WAYS[m][0]}</b>`; b.way.className = `clash-way on${this.bands.indexOf(b) % 2 ? ' odd' : ''}`; this.act(b, m === 'brace' ? 'block' : m === 'feint' ? 'dodge' : 'channel', 1.1); this.mood(b, m === 'push' ? 'shout' : m === 'brace' ? 'grit' : 'smirk'); } });
        if (S) { at(t + 1.3, () => { calm = false; el.classList.remove('boxed'); for (const b of B) b.zoom = 0; this.cam(i != null ? 'over' : 'low', B[p0], B[p1], 1.1); S.exchange(B, L.map((_, x) => Q.won.some(([a]) => a === x)), fell, i != null ? 'charge' : 'meet'); }); t += LEAD; }
        at(t + 1.3, () => { calm = false; el.classList.remove('boxed'); if (i != null) { if (!S) this.cam('over', B[i], B[j], 0.9); for (const [a, z] of Q.won) { this.mood(B[a], 'grin', 1.6); this.mood(B[z], 'shock', 0.8); } } for (const b of B) b.zoom = 0; for (const [a, z] of Q.won) { B[a].way.classList.add('good'); B[z].way.classList.add('bad'); } this.trade(Q, B); if (i != null) this.tell(`${WAYS[Q.way[i]][0]} beats ${WAYS[Q.way[j]][0]}`, `${L[i].u?.name || ''} read it right`, B[i].lit); else if (M.length) this.tell('Of one mind', 'an ordinary strike each'); });
        if (S && i != null) { at(t + 1.9, () => this.cam('face', B[j], B[i], 0.8, { keep: true })); t += 0.6; }
        t += 1.75; at(t - 0.1, () => { for (const b of B) b.way.classList.remove('on', 'good', 'bad'); });
        if (i != null) {
          const a = line(i, 'clashread', j), b = line(j, 'clashfool', i);
          if (a) { close(t, i, null, 1.4); at(t, () => { this.focus(null); this.mood(B[i], 'grin', 1.6); this.tell(''); }); t += speak(t, i, a.line); }
          if (b && !fell.includes(j)) { at(t, () => { this.cam('face', B[j], B[i], 1.3); this.mood(B[j], 'grit', 1.4); }); t += speak(t, j, b.line) * 0.8; } if (!a && !b) t += 0.5;
        } else t += 0.5;
        at(t, () => { this.tell(''); for (const b of B) if (!b.broken) this.mood(b, this.feels(b)); }); cutAt = -9; since = 0;
      } else if (Q.stand) {
        for (const key of Object.keys(Q.stand)) {
          const i = +key, D = Q.stand[i], x = line(i, 'laststand', foeOf(i)), d = Math.max(1.5, x ? reading(x.line) + 0.25 : 0);
          at(t, () => { calm = true; this.focus(B[i], true); this.cam('face', B[i], B[foeOf(i)], d); this.mood(B[i], 'focus'); this.act(B[i], 'channel', d + 0.4); this.tell('Last stand', `${L[i].u?.name || ''} burns ${D.cost} ${D.pay.toUpperCase()}`, B[i].lit); v.sfx('heartbeat'); });
          at(t + 0.6, () => v.sfx('heartbeat')); at(t + 1.15, () => v.sfx('heartbeat')); if (x) speak(t + 0.2, i, x.line);
          at(t + d - 0.3, () => { this.mood(B[i], 'shout'); this.cam('hand', B[i], B[foeOf(i)], 0.5, { far: 1.2 }); });
          t += d;
        }
        const one = +Object.keys(Q.stand)[0], D = Q.stand[one], foe = foeOf(one), x = D && line(one, D.ok ? 'standhit' : 'standbreak', foe);
        if (S && D.ok) { const [c0, c1] = FINISH_CAM[B[one].world] || FINISH_CAM.void; at(t, () => { calm = false; this.tell(''); this.focus(null); this.cam(c0, B[one], B[foe], 0.6, { far: 1.9 }); this.mood(B[foe], 'shock'); S.finisher(B[one], B[foe]); }); at(t + 0.4, () => this.cam(c1, B[one], B[foe], 1.5, { keep: true })); t += BLOW; }
        at(t, () => { calm = false; this.tell(''); this.focus(null); if (!S || !D.ok) this.cam(D.ok ? 'back' : 'low', B[one], B[foe], 1.1); if (D.ok) { this.mood(B[foe], 'shock'); if (!S) this.act(B[one], 'strike', 0.9); } else { S?.crack(B[one], 0.5, 0.75); this.mood(B[one], 'shock', 0.8); } this.trade(Q, B); });
        if (S && D.ok) { at(t + 0.95, () => { this.cam('face', B[foe], B[one], 0.9, { far: 1.6 }); this.mood(B[foe], 'hurt', 1.4); }); t += 1.15; }
        t += S ? 0.6 : 0.45;
        if (!D?.ok) broke = one;
        if (x) { close(t, one, D.ok ? 'grin' : 'hurt', 1.6); t += speak(t, one, x.line) + 0.1; at(t, () => this.focus(null)); }
        cutAt = -9; since = 0;
      } else {
        k++; since++;
        // a cheap trick, from a side that has not tried one yet: first from whoever is losing it. It comes off if this strike of theirs is a hard one
        if (S && since > 2 && !last && !fell.length && this.tried.size < 2) {
          const share = (i) => was[i] / (L[i].full || L[i].hp), can = L.map((_, i) => i).filter((i) => was[i] > 0 && !this.tried.has(L[i].side)).sort((a, b) => share(a) - share(b)), a = can[0], b = a == null ? -1 : foeOf(a);
          if (a != null && was[b] > 0) {
            this.tried.add(L[a].side); since = 0; wait(); going = false; t += 0.15; const ok = !!Q.surge[a], X = S.trick(B[a], B[b]), x = v.talk?.roll?.('clashtrick') < 0.7 ? line(a, 'clashtrick', b, TRICK_LINES[X.id]) : null, y = !ok || !x ? line(b, 'clashsaw', a) : null;
            at(t, () => { calm = true; this.tell(X.name, `${L[a].u?.name || ''} tries a trick`, B[a].lit); X.run(S, B[a], B[b], ok); }); if (x) speak(t + 0.1, a, x.line);
            t += X.secs; at(t - 0.45, () => { this.tell(ok ? 'It works' : 'Seen coming', '', (ok ? B[a] : B[b]).lit); }); at(t, () => { calm = false; });
            if (!ok && y) { at(t, () => this.cam('face', B[b], B[a], 1.2)); t += speak(t, b, y.line) * 0.75; }
            at(t + 0.35, () => this.tell('')); cutAt = -9;
          }
        }
        if (S && !going) { going = true; t += LEAD; }
        const now = t, hard = L.map((_, i) => i).find((i) => Q.surge[i] && was[i] > 0);
        const word = (k === 2 || k === 6) && !last && !fell.length;
        if (S) { cut(now - LEAD - 0.02); at(now - LEAD, () => S.exchange(B, Q.surge, fell)); if (!word && !fell.length && hard != null && !last) cut(now + 0.2, foeOf(hard)); }
        at(now, () => this.trade(Q, B)); t += BEAT;
        if (word) { // a word in the middle of it: from the one who is losing it, or the one who is not
          const share = (i) => Q.hp[i] / (L[i].full || L[i].hp), up = L.map((_, i) => i).filter((i) => Q.hp[i] > 0).sort((a, b) => share(b) - share(a)), hi = up[0], lo = up.filter((i) => L[i].side !== L[hi].side).at(-1), pick = lo == null ? null : v.talk?.roll?.('clashside') < 0.5 ? [hi, 'clashup', lo] : [lo, 'clashdown', hi], x = pick && line(...pick);
          if (x) { speak(now + 0.15, pick[0], x.line); if (S) { cut(now + 0.15, pick[0], true); cutAt += 0.35; t = Math.max(t, now + 1.05); } }
        }
      }
      if (fell.length && !last) { for (const i of fell) { at(t, () => { this.cam('back', B[foeOf(i)], B[i], 1.2); this.mood(B[i], 'hurt'); }); gone.add(i); at(t + 0.1, () => { this.fall(B[i]); v.sfx('shatter'); this.hit(1.3); }); } t += S ? 1.1 : 0.55; cutAt = -9; }
    });
    if (w >= 0) { // it is decided: a last word, it comes down, and the last one's world runs over the page
      const say = words.filter((x) => idx(x.uid) >= 0 && !(x.uid === L[broke]?.uid && e.beats.at(-1).stand)), lost = say.filter((x) => x.uid !== e.win), foe = foeOf(w);
      if (say.length === 2 && lost.length === 1 && !words.duet) say.sort((a) => (a.uid === e.win ? 1 : -1)); // (the loser's first)
      const after = say.at(-1)?.uid === e.win ? say.pop() : null;
      t = Math.max(t + (S ? 0.45 : 0.1), said);
      if (S && B[foe]) at(t, () => { calm = true; this.cam('face', B[foe], B[w], 1.6); for (const b of B) if (b.broken && !b.out) { this.mood(b, 'hurt'); S.crack(b, 0.8, 1); } v.sfx('freeze'); });
      for (const x of say) { const i = idx(x.uid); if (gone.has(i)) continue; close(t, i, i === w ? 'grin' : 'hurt', 1.6); at(t, () => { calm = true; }); t += speak(t + 0.1, i, x.line) + 0.1; }
      if (!say.length) t += S ? 0.9 : 0.35;
      at(t, () => {
        calm = false; ended = true; this.focus(null); const win = B[w]; win.c.classList.add('win'); win.h.classList.add('win'); win.word.textContent = 'Takes the field'; this.cam('back', win, B[foe], 1.7); this.mood(win, 'shout', 0.7); this.mood(win, 'smirk'); this.act(win, 'strike', 0.7); win.push = 1;
        const down = B.some((b) => b !== win && b.broken && !b.out); for (const b of B) if (b !== win) this.fall(b, true);
        v.sfx(down ? 'shatter' : 'slam'); v.sfx('release'); this.hit(1.6); this.flash(true); el.classList.add('push'); this.tell(L[w].name, 'takes the field', win.lit);
      });
      if (S) { at(t + 1.35, () => { this.tell(''); this.cam('face', B[w], B[foe], 2.4, { far: 1.5 }); }); t += 1.1; }
      t += Math.max(1.35, after ? 0.45 + speak(t + 0.45, w, after.line) + 0.2 : 0);
      at(t - 0.35, () => { B[w].zoom = 0.35; });
    }
    const LEN = t + 0.1; T.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
    let was = 0, q = 0, tw = null;
    const base = this.now || 0;
    const p = v.tween(LEN * v.cine.sc(), (f) => {
      if (this.el !== el) return;
      const s = f * LEN, dt = Math.min(0.08, Math.max(0, s - was)); was = s; this.now = base + s;
      while (q < T.length && T[q][0] <= s) T[q++][1]();
      for (const b of this.bands) { const d = b.now - b.seen; b.seen = Math.abs(d) < 1 ? b.now : b.seen + d * (1 - Math.exp(-dt * 16)); b.trail += (b.now - b.trail) * (1 - Math.exp(-dt * 4.5)); this.bars(b); }
      this.hushed();
      this.frame(base + s, dt, met ? 1 : ease(part(s, 0, 0.5)) ** 2, ended ? 0.3 : calm ? 0.35 : met ? 1 : 0.5);
      if (this.hurry && tw && !v.skip) tw.t += dt * 1.8 * v.cine.sc(); // (a tap: the rest of it goes by faster)
    });
    tw = v.tweens?.at(-1) || null;
    await p;
    if (this.el === el && (w < 0 || this.stage)) this.linger(el, w < 0 ? 0.4 : 0.15); // (a question follows, or the stage stands until the world itself does: it goes on breathing)
    // (the winner's picture stays up until the world itself has come down behind it: battleview.js openWorld)
  }
  // The page goes on, with nothing happening in it, while somebody chooses
  linger(el, heat = 0.4) {
    cancelAnimationFrame(this.raf); let last = performance.now(); const base = this.now || 0, t0 = last;
    const tick = () => { if (this.el !== el) return; const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n; this.hushed(); this.frame(base + (n - t0) / 1000, dt, 1, heat); this.raf = requestAnimationFrame(tick); };
    tick();
  }
  // a box over the page as it stands
  over1(L, html, cls = '') {
    const el = this.same(L) ? this.el : this.begin(L);
    el.querySelector('.clash-ask')?.remove(); el.classList.add('asking'); el.classList.remove('hit');
    const box = document.createElement('div'); box.className = `clash-ask mid ${cls}`; box.innerHTML = html; el.append(box);
    if (this.stage) this.stage.lower = clamp((el.clientHeight - box.offsetTop) / (el.clientHeight || 1), 0, 0.62); // (the box lies along the foot of the page: they are shown above it)
    else this.top = this.up ? box.offsetTop + box.offsetHeight : 0;
    this.spread(); this.linger(el);
    return { el, box };
  }
  choose(L, o) {
    const { el, box } = this.over1(L, `<h3>${o.title}</h3>${o.html}<div class="clash-b">${o.opts.map(([k, name, note]) => `<button class="btn${o.best === k ? ' primary' : ''}" data-k="${k}">${WAYS[k] ? mark(k) : ''}<span>${name}</span>${note ? ` <small>${note}</small>` : ''}</button>`).join('')}</div>`, o.cls || 'way');
    const v = this.v, one = o.who && this.bands.find((b) => b.uid === o.who);
    if (one) { this.focus(one, true); this.cam('face', one, this.stage?.foe(one), 9, { far: 1.6 }); this.mood(one, 'grit'); } else { this.focus(null); this.cam('two', ...this.pair(), 9); for (const b of this.bands) { b.zoom = 0.4; if (!b.out) this.mood(b, 'focus'); } }
    v.sfx(o.cls === 'stand' ? 'heartbeat' : 'alert');
    return new Promise((res) => {
      this.asking = res;
      box.addEventListener('click', (ev) => {
        const k = ev.target.closest('[data-k]')?.dataset.k;
        if (!k || this.asking !== res) return;
        this.asking = null; box.remove(); el.classList.remove('asking'); this.top = 0; if (this.stage) this.stage.lower = 0; this.spread(); v.sfx('click'); res(k);
      });
    });
  }
  hold(L, text) { this.over1(L, `<h3>${text}</h3>`, 'wait'); this.cam('orbit', this.bands[0], null, 9); }
  // two who still stand, one of each side
  pair() { const a = this.bands.find((b) => !b.out) || this.bands[0]; return [a, this.bands.find((b) => b.side !== a.side && !b.out) || this.bands.find((b) => b !== a)]; }
  // Gojo takes the blindfold off for this
  unveil(at, s, b) { if (b.world === 'void') at(s, () => { if (b.bare) return; b.bare = true; const S = this.stage; if (S) { const h = S.head(b); S.vfx.glow(h, 0.5, 0x9ae0ff, 0.35, { size1: 1.6 }); S.vfx.burst(h, 14, { col: [0xffffff, 0x7fd8ff], speed: 1.6, g: 0, life: 0.5, size: 0.04 }); } }); }
  // (Auto was switched on, or the fight is being skipped to its end, while it asked)
  close() { const r = this.asking, mid = this.el?.querySelector('.clash-ask.mid'); this.asking = null; if (mid && !this.v.skip) { mid.remove(); this.el.classList.remove('asking'); this.top = 0; if (this.stage) this.stage.lower = 0; } else this.end(); r?.(null); }
  // The clash is over and whatever it was about is there to be seen: the picture goes
  leave() {
    const el = this.el;
    if (!el || this.asking || el.classList.contains('gone')) return;
    el.classList.add('gone'); this.el = null; cancelAnimationFrame(this.raf); if (this.stage) { this.flash.call({ el, quiet: this.quiet }, true); this.stage.end(); this.stage = null; } this.cover(false);
    setTimeout(() => el.remove(), 380);
  }
}
