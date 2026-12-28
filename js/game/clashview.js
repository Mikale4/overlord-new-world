// Domains against domains, on screen (#464; the rules are in rpg/clash.js). The page is split between everyone in the
// clash: each has a strip of it with a picture of their domain (assets/domains, taken in the game by tools/bake_domains.mjs)
// and themselves in front of it, and between two strips runs a torn, burning edge. Beat by beat the worlds strike at each
// other, each in its own way (cuts, light, cards, fire); a strip is as wide as what is left of its clash bar, and with an
// empty one it cracks and is crushed between the others. The last one takes the page, and the battlefield after it.
//   ask(o)    the question: may a domain of yours join in? { title, on: [those in it], by: [{ u, ab, world, mp }], note(chosen),
//             pick: [uids chosen to begin with] }. Resolves to the uids of those who go in ([]: nobody); close() takes it back
//   show(e)   the clash itself (the 'clash' event)
// The strips lie side by side, one above the other on a screen held upright.
import { addFace } from '../render/faces.js';
import { playAction, animate } from '../render/models.js';
import { heianForm } from '../rpg/character.js';

const LIGHT = { void: '#7fd8ff', shrine: '#ff4a38', wonder: '#d9a8ff', purgatory: '#ff9a3c' };
const CARDS = ['#f7f2e6', '#e9567b', '#7fb4ff', '#ffd76a'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ease = (k) => 1 - (1 - k) ** 3, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (k, a, b) => clamp((k - a) / (b - a));
const tear = (n) => { const j = Math.sin(n * 12.9898) * 43758.5453; return j - Math.floor(j) - 0.5; };
const N = 22; // (points along an edge)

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
      const lit = LIGHT[x.world] || '#fff', h = document.createElement('div'), c = document.createElement('div');
      h.className = `clash-band${i % 2 ? ' odd' : ''}`; h.style.setProperty('--lit', lit);
      h.innerHTML = `<img class="clash-art" alt="" src="assets/domains/${x.world}.webp"><div class="clash-shade"></div><canvas class="clash-face"></canvas>`;
      const cv = h.querySelector('canvas'), side = n === 2 ? (i ? -1 : 1) : i === 0 ? 1 : i === n - 1 ? -1 : 0;
      if (!x.u || !addFace(cv, () => { const m = this.v.modelOf(x.u); animate(m, 0.01, 'idle'); playAction(m, 'cast', 2.2); return m; }, x.u.uid, { px: 512, cut: true, turn: heianForm(x.u.ref) ? 0.12 * (side || 1) : side * 0.42 /* (so that what is over half his face is seen) */ })) cv.remove();
      c.className = `clash-card${i % 2 ? ' odd' : ''}`; c.style.setProperty('--lit', lit);
      c.innerHTML = `<small>${esc(x.u?.name || '')}</small><b>${esc(x.name)}</b><div class="clash-bar"><s></s><i></i><span>${x.hp}</span></div><em>Clash health</em>`;
      el.append(h);
      return { ...x, lit, h, c, i, w: 1 / n, to: 1 / n, now: x.hp, seen: x.hp, trail: x.hp, out: 0, jerk: 0, art: h.querySelector('.clash-art'), face: h.querySelector('.clash-face'), bar: c.querySelector('i'), ghost: c.querySelector('s'), num: c.querySelector('span'), word: c.querySelector('em') };
    });
    this.fx = document.createElement('canvas'); this.fx.className = 'clash-edge'; el.append(this.fx);
    this.hud = document.createElement('div'); this.hud.className = 'clash-hud'; this.hud.append(...this.bands.map((b) => b.c)); el.append(this.hud);
    this.v.root.appendChild(el);
    this.sparks = []; this.hits = []; this.words = []; this.last = 0; this.jolt = 0;
    for (const b of this.bands) this.bars(b);
    return el;
  }
  end() { cancelAnimationFrame(this.raf); this.raf = 0; this.v.root.querySelectorAll('.clash').forEach((x) => x.remove()); this.el = null; this.asking = null; }
  bars(b) { const f = (v) => `${clamp(v / b.max) * 100}%`; b.bar.style.width = f(b.now); b.ghost.style.width = f(b.trail); const s = String(Math.max(0, Math.round(b.seen))); if (b.num.textContent !== s) b.num.textContent = s; }

  // One frame: t in seconds since it began, dt since the last, come 0 to 1 how far the worlds have met, heat how hard they push
  frame(t, dt, come, heat) {
    const el = this.el; if (!el) return;
    const W = el.clientWidth, H = el.clientHeight, up = H > W, long = up ? H : W, wide = up ? W : H, u = clamp(long / 1100, 0.6, 1.3), B = this.bands;
    // how much of the page each has: towards what it should be, with a jerk at every blow
    let sum = 0;
    for (const b of B) { b.w += (b.to - b.w) * (1 - Math.exp(-dt * (b.out ? 9 : 7))); b.jerk *= Math.exp(-dt * 7); if (b.out && b.w < 0.004) b.w = 0; b.r = Math.max(0, b.w + (b.out ? 0 : b.jerk)); sum += b.r; }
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
      if (b.face) b.face.style.setProperty('--at', `${((b.mid + s) * long + b.jerk * long * 0.5).toFixed(1)}px`);
    }
    this.place(up, W, H, shift);
    // the canvas: what they throw at each other, and the edges over it
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    this.at = (l, w) => (up ? [w * W, l * H] : [l * W, w * H]);
    x.save(); this.strikes(x, dt, u, up, W, H); x.restore();
    if (gap <= 0) for (const e of edges) this.edge(x, e, t, dt, heat * (e.a.side === e.b.side ? 0.25 : 1), u, up);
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
    this.jolt *= Math.exp(-dt * 9);
    el.style.setProperty('--jx', `${(Math.sin(t * 71) * this.jolt * 14 * u).toFixed(1)}px`); el.style.setProperty('--jy', `${(Math.sin(t * 57 + 1) * this.jolt * 10 * u).toFixed(1)}px`);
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
    this.hits.push(H); b.jerk -= (big ? 0.07 : 0.03) / Math.max(1, this.bands.length - 1); a.jerk += big ? 0.03 : 0.012; if (big) this.jolt = 1; else this.jolt = Math.max(this.jolt, 0.35);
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
    for (const b of this.bands) if (b.out && b.r > 0 && b.shape) {
      const f = part(b.outT += dt, 0, 0.16), [cx, cy] = this.at(b.mid, 0.45);
      x.save(); x.beginPath(); b.shape.forEach((q, i) => (i ? x.lineTo(...this.at(...q)) : x.moveTo(...this.at(...q)))); x.closePath(); x.clip();
      x.strokeStyle = '#f4f0ff'; x.shadowColor = b.lit; x.shadowBlur = 12 * u; x.lineJoin = 'miter';
      for (let i = 0; i < 9; i++) { let ang = i / 9 * Math.PI * 2 + tear(i) * 0.6, px = cx, py = cy; x.lineWidth = (3.4 - i % 3) * u; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { ang += tear(i * 9 + j) * 1.1; const L = (0.05 + 0.06 * (tear(i * 5 + j) + 0.5)) * Math.max(W, H) * f; px += Math.cos(ang) * L; py += Math.sin(ang) * L; x.lineTo(px, py); } x.stroke(); }
      x.restore();
    }
  }
  spread() { // how much of the page each has coming to it, by what is left of its bar
    const f = this.bands.map((b) => (b.out ? 0 : 0.34 + b.now / Math.max(1, b.hp))), s = f.reduce((q, v) => q + v, 0) || 1;
    this.bands.forEach((b, i) => { b.to = f[i] / s; });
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
      go.classList.toggle('primary', !N1.bad); out.classList.toggle('primary', !!N1.bad);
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
        this.asking = null; box.remove(); this.top = 0; this.bands.forEach((b) => { b.to = 1 / this.bands.length; }); el.classList.remove('asking'); v.sfx('click'); res(k === 'in' ? [...on] : []);
      });
    });
  }
  // (Auto was switched on, or the fight is being skipped to its end, while it asked)
  close() { const r = this.asking; this.end(); r?.(null); }

  // ---------------------------------------------------------------- the clash
  async show(e) {
    const v = this.v, L = e.who.map((x) => ({ ...x, u: v.unit(x.uid) })), W = L.find((x) => x.uid === e.win);
    if (v.skip || !v.cine.on()) { this.end(); v.sfx('alert'); v.banner('Domain clash', `${W.u?.name || 'Someone'}'s ${W.name} takes the field`, 'title'); await v.wait(1.3); return; }
    const kept = !!this.el, el = this.begin(L), IN = kept ? 0.12 : 0.5, HOLD = 0.4, n = e.beats.length, BEAT = clamp(4.6 / n, 0.36, 0.56), END = 0.75, LEN = IN + HOLD + n * BEAT + END, of = new Map(L.map((x, i) => [x.uid, i]));
    const win = this.bands.find((b) => b.uid === e.win);
    let met = kept, done = 0, ended = false, was = 0;
    v.sfx('summon');
    await v.tween(LEN * v.cine.sc(), (k) => {
      if (this.el !== el) return;
      const t = k * LEN, dt = Math.min(0.08, Math.max(0, t - was)); was = t;
      if (t >= IN && !met) { met = true; v.sfx('explode'); this.jolt = 1; el.classList.add('hit'); }
      // the beats
      while (done < n && t >= IN + HOLD + done * BEAT) {
        const Q = e.beats[done++], alive = this.bands.filter((b) => !b.out);
        for (const a of alive) for (const b of alive) if (a.side !== b.side) this.blow(a, b, !!Q.surge[of.get(a.uid)]);
        for (const b of alive) {
          const i = of.get(b.uid); b.now = Q.hp[i];
          if (Q.hit[i]) this.words.push({ b, text: `-${Q.hit[i]}`, t: 0, life: 0.66, big: alive.some((a) => a.side !== b.side && Q.surge[of.get(a.uid)]), dx: done % 2 ? 74 : -74, dy: 0 });
          b.c.classList.remove('struck'); void b.c.offsetWidth; b.c.classList.add('struck');
          if (b.now <= 0) { b.out = 1; b.outT = 0; b.h.classList.add('lose'); b.c.classList.add('lose'); b.word.textContent = 'Out'; }
        }
        const fell = alive.some((b) => b.out);
        v.sfx(fell ? 'shatter' : Q.surge.some(Boolean) ? 'thunder' : done % 2 ? 'slam' : 'hit');
        if (fell) this.jolt = 1.4;
        this.spread();
      }
      if (done >= n && !ended && t >= IN + HOLD + (n - 1) * BEAT + 0.3) { // it is decided: the rest give way, and the last one's world runs over the page
        ended = true; win.c.classList.add('win'); win.h.classList.add('win'); win.word.textContent = 'Takes the field'; v.sfx('release');
        for (const b of this.bands) if (b !== win && !b.out) { b.out = 1; b.outT = 9; b.c.classList.add('lose', 'yield'); b.word.textContent = 'Gives way'; }
        this.spread(); el.classList.add('push');
      }
      for (const b of this.bands) { const d = b.now - b.seen; b.seen = Math.abs(d) < 1 ? b.now : b.seen + d * (1 - Math.exp(-dt * 16)); b.trail += (b.now - b.trail) * (1 - Math.exp(-dt * 4.5)); this.bars(b); }
      this.frame(t, dt, met ? 1 : ease(part(t, 0, IN)) ** 2, ended ? 0.3 : 0.5 + 0.5 * part(t, IN, IN + HOLD));
    });
    // (the winner's picture stays up until the world itself has come down behind it: battleview.js openWorld)
  }
  // The clash is over and whatever it was about is there to be seen: the picture goes
  leave() {
    const el = this.el;
    if (!el || this.asking || el.classList.contains('gone')) return;
    el.classList.add('gone'); this.el = null; cancelAnimationFrame(this.raf);
    setTimeout(() => el.remove(), 380);
  }
}
