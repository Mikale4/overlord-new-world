// Domain against domain, on screen (#459; the rules are in rpg/clash.js). Two halves of a page, one for each of them: a
// picture of their domain (assets/domains, taken in the game by tools/bake_domains.mjs), whoever it belongs to in front of
// it, and between the two a torn, burning edge that neither will give way on.
//   ask(o)    the question: a foe is opening theirs; answer it or let it open. Resolves to the uid of the one who answers,
//             or '' (o: { who, ab, by: [{ u, ab, id }], note }); close() takes it back (Auto was switched on)
//   show(e)   the clash itself (the 'clash' event): the two meet, hold, and the faster one's runs over the other's
// The halves lie side by side, one above the other on a screen held upright.
import { addFace } from '../render/faces.js';
import { playAction, animate } from '../render/models.js';
import { heianForm } from '../rpg/character.js';

const LIGHT = { void: '#7fd8ff', shrine: '#ff4a38', wonder: '#d9a8ff', purgatory: '#ff9a3c' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ease = (k) => 1 - (1 - k) ** 3, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (k, a, b) => clamp((k - a) / (b - a));
const sp = (v) => (Number.isInteger(v) ? v : v.toFixed(1));

export class ClashView {
  constructor(view) { this.v = view; this.el = null; this.raf = 0; }

  // One half: their domain, them, and the words
  half(side, u, name, world, speed) {
    const h = document.createElement('div');
    h.className = `clash-half ${side}`; h.style.setProperty('--lit', LIGHT[world] || '#fff');
    h.innerHTML = `<img class="clash-art" alt="" src="assets/domains/${world}.webp"><div class="clash-shade"></div><canvas class="clash-face"></canvas>
      <div class="clash-words"><small>${esc(u?.name || '')}</small><b>${esc(name)}</b><span class="clash-speed">Speed <i>${sp(speed)}</i><em></em></span></div>`;
    const cv = h.querySelector('canvas');
    if (!u || !addFace(cv, () => { const m = this.v.modelOf(u); animate(m, 0.01, 'idle'); playAction(m, 'cast', 2.2); return m; }, u.uid, { px: 512, cut: true, turn: side === 'a' ? 0.42 : heianForm(u.ref) ? 0.12 : -0.42 /* (so that what is over half his face is seen) */ })) cv.remove();
    return h;
  }
  begin(a, b, cls = '') {
    this.end();
    const el = this.el = document.createElement('div');
    el.className = 'clash ' + cls;
    this.A = this.half('a', ...a); this.B = this.half('b', ...b);
    this.edge = document.createElement('canvas'); this.edge.className = 'clash-edge';
    el.append(this.A, this.B, this.edge);
    this.v.root.appendChild(el);
    this.lit = [LIGHT[a[2]] || '#fff', LIGHT[b[2]] || '#fff'];
    this.sparks = []; this.last = 0;
    return el;
  }
  end() { cancelAnimationFrame(this.raf); this.raf = 0; this.v.root.querySelectorAll('.clash').forEach((x) => x.remove()); this.el = null; this.asking = null; }

  // The two halves cut along the edge, which stands at a and b of the way across (0 to 1; the same number while they
  // touch), and the edge drawn: t in seconds, heat 0 to 1 how hard they push.
  cut(a, b, t, heat) {
    const el = this.el; if (!el) return;
    const W = el.clientWidth, H = el.clientHeight, up = H > W, long = up ? H : W, wide = up ? W : H, N = 22, lean = 0.13 * wide / long * (up ? 0.6 : 1);
    const at = (base, i) => {
      const f = i / N, j = Math.sin(i * 12.9898) * 43758.5453, r = j - Math.floor(j) - 0.5; // (a torn edge: the same tear, trembling)
      return base + lean * (0.5 - f) * 2 + r * (0.018 + 0.02 * heat) + Math.sin(t * 23 + i * 1.7) * 0.0035 * heat + Math.sin(t * 9 + i * 0.6) * 0.006 * heat;
    };
    const xy = (s, i) => (up ? [i / N * 100, s * 100] : [s * 100, i / N * 100]), P = (l) => 'polygon(' + l.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',') + ')';
    const ea = [], eb = [];
    for (let i = 0; i <= N; i++) { ea.push(xy(at(a, i), i)); eb.push(xy(at(b, i), i)); }
    this.A.style.clipPath = P([...(up ? [[100, -40], [0, -40]] : [[-40, 100], [-40, 0]]).reverse(), ...ea.slice().reverse()].reverse());
    this.B.style.clipPath = P([...(up ? [[0, 140], [100, 140]] : [[140, 0], [140, 100]]), ...eb.slice().reverse()]);
    // the edge itself
    const c = this.edge, k = Math.min(2, devicePixelRatio || 1) * (long > 1400 ? 0.75 : 1);
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    if (Math.abs(a - b) > 0.002) return;
    const pts = ea.map(([px, py]) => [px / 100 * W, py / 100 * H]);
    const line = (o, w, col, blur, tint) => { x.beginPath(); pts.forEach(([px, py], i) => { const n = o ? Math.sin(t * 31 + i * 5.1 + o) * o : 0; const q = up ? [px, py + n] : [px + n, py]; i ? x.lineTo(...q) : x.moveTo(...q); }); x.lineWidth = w; x.strokeStyle = col; x.shadowColor = tint; x.shadowBlur = blur; x.stroke(); };
    x.lineJoin = 'miter'; x.globalCompositeOperation = 'lighter';
    const u = Math.max(0.6, Math.min(1.25, long / 1100));
    line(7 * u, 5 * u, this.lit[0] + '99', 26 * u, this.lit[0]); line(-7 * u, 5 * u, this.lit[1] + '99', 26 * u, this.lit[1]);
    line(0, (3.5 + 3 * heat) * u, '#fffaf0', 18 * u, '#ffffff');
    // what flies off it
    const dt = Math.min(0.05, Math.max(0, t - this.last)); this.last = t;
    for (let n = 0; n < heat * 5 && this.sparks.length < 130; n++) {
      const i = Math.floor(Math.random() * N), f = Math.random(), s = Math.random() < 0.5 ? -1 : 1, v = (120 + Math.random() * 420) * u;
      this.sparks.push({ x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, vx: up ? (Math.random() - 0.5) * 260 * u : s * v, vy: up ? s * v : (Math.random() - 0.65) * 300 * u, life: 0.3 + Math.random() * 0.45, r: (1.5 + Math.random() * 3) * u, c: s < 0 ? this.lit[1] : this.lit[0] });
    }
    x.shadowBlur = 0;
    for (const q of this.sparks) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * u * dt; x.globalAlpha = clamp(q.life * 3); x.fillStyle = q.c; x.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    this.sparks = this.sparks.filter((q) => q.life > 0);
  }

  // ---------------------------------------------------------------- the question
  ask(o) {
    const me = o.by[0], el = this.begin([o.who, o.ab.name, o.world, o.speed], [me.u, me.ab.name, me.world, me.speed], 'asking');
    const box = document.createElement('div'); box.className = 'clash-ask';
    box.innerHTML = `<h3>${esc(o.who.name)} opens ${esc(o.ab.name)}</h3><p></p><div class="clash-b">${o.by.map((x, i) => `<button class="btn${i || x.bad ? '' : ' primary'}" data-by="${esc(x.u.uid)}">${o.by.length > 1 ? `${esc(x.u.name)}: ` : 'Answer with '}${esc(x.ab.name)}${x.ab.mp ? ` <small>${x.ab.mp} MP</small>` : ''}</button>`).join('')}<button class="btn${me.bad ? ' primary' : ''}" data-by="">Let it open</button></div>`;
    el.appendChild(box);
    // what comes of it, for the one the finger or the mouse is on
    const p = box.querySelector('p'), say = (x) => { p.innerHTML = x ? x.note : ''; box.classList.toggle('bad', !!x?.bad); };
    say(me);
    box.querySelectorAll('[data-by]').forEach((bt) => { const x = o.by.find((y) => y.u.uid === bt.dataset.by); if (x) bt.onpointerenter = () => say(x); });
    // (held upright, the box lies over the upper half: that gets more of the page)
    const t0 = performance.now(), tick = () => { if (this.el !== el) return; const t = (performance.now() - t0) / 1000, s = (el.clientHeight > el.clientWidth ? 0.61 : 0.5) + (1 - ease(clamp(t / 0.35))) * 0.75; this.cut(s, s, t, 0.35); this.raf = requestAnimationFrame(tick); };
    tick();
    this.v.sfx('alert');
    return new Promise((res) => {
      this.asking = res;
      box.addEventListener('click', (ev) => { const bt = ev.target.closest('[data-by]'); if (!bt || this.asking !== res) return; this.asking = null; box.remove(); el.classList.remove('asking'); this.v.sfx('click'); res(bt.dataset.by); });
    });
  }
  // (Auto was switched on, or the fight is being skipped to its end, while it asked)
  close() { const r = this.asking; this.end(); r?.(null); }

  // ---------------------------------------------------------------- the clash
  async show(e) {
    const v = this.v, u = v.unit(e.uid), w = v.unit(e.by), first = e.win === e.uid, went = first ? e.b.name : e.a.name;
    if (v.skip || !v.cine.on()) { this.end(); v.sfx('alert'); v.banner('Domain clash', `${went} fails`, 'title'); await v.wait(1.1); return; }
    const kept = this.el, el = this.begin([u, e.a.name, e.a.world, e.a.speed], [w, e.b.name, e.b.world, e.b.speed]);
    const win = first ? this.A : this.B, lose = first ? this.B : this.A, nums = [[this.A, e.a.speed], [this.B, e.b.speed]].map(([h, n]) => [h.querySelector('.clash-speed i'), n]);
    let hit = !!kept, over = false;
    v.sfx(kept ? 'thunder' : 'summon');
    await v.tween(2.7 * v.cine.sc(), (k) => {
      if (this.el !== el) return;
      const t = k * 2.7, come = kept ? 1 : part(t, 0, 0.42), push = part(t, 2.05, 2.55);
      if (come >= 1 && !hit) { hit = true; v.sfx('explode'); v.shake(0.5); el.classList.add('hit'); }
      const hold = 0.5 + (Math.sin(t * 5.3) * 0.022 + Math.sin(t * 11.7) * 0.012) * (1 - push), to = first ? 1.3 : -0.3, s = hold + (to - hold) * push ** 2;
      if (come < 1) this.cut(-0.25 + 0.75 * come ** 2, 1.25 - 0.75 * come ** 2, t, 0);
      else this.cut(s, s, t, push < 1 ? 0.55 + 0.45 * part(t, 0.5, 2) : 0);
      const c = ease(part(t, 0.45, 1.25)); for (const [i, n] of nums) i.textContent = c >= 1 ? sp(n) : Math.round(n * c);
      if (t >= 1.45 && !over) {
        over = true; v.sfx('thunder');
        win.classList.add('win'); lose.classList.add('lose');
        win.querySelector('em').textContent = e.a.speed === e.b.speed ? 'First' : 'Faster'; lose.querySelector('em').textContent = 'Fails';
      }
      if (push > 0 && !el.classList.contains('push')) { el.classList.add('push'); v.sfx('shatter'); v.shake(0.6); }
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
