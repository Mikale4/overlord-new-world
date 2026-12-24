// Three of the mentors' tests that are talk and thought (rules: sim/puzzles.js; frame: frame.js): A riddle of magic,
// Who is lying, and Hard choices. What is said stands on a panel at the side (at the foot of a phone); the place and the
// people in it are drawn beside it.
import { B } from '../../data/blocks.js';
import { esc, $ } from '../dom.js';
import { icon } from '../icons.js';
import { THREE } from '../../render/trialstage.js';
import { prop } from '../../render/trialprops.js';
import { humanoid, randomLook, playAction } from '../../render/models.js';
import { Screen } from './screen.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// a screen with a panel: draw() writes it anew, act[name](value, node) answers its buttons
export class PanelScreen extends Screen {
  constructor(f, r) { super(f, r); this.act = {}; f.side.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b || b.disabled || f.phase !== 'play') return; this.act[b.dataset.do]?.(b.dataset.v, b); }); }
  panel(html, keep = false) { const s = this.f.side, top = keep === 'end' ? 1e5 : keep ? s.firstElementChild?.scrollTop : 0; s.innerHTML = `<div class="tr-panel">${html}</div>`; if (top) s.firstElementChild.scrollTop = top; this.f.sized ||= 0.01; }
  key(k) { if (k >= '1' && k <= '9') { const b = this.f.side.querySelectorAll('[data-num]')[+k - 1]; if (b && !b.disabled) b.click(); } else if (k === 'Enter' || k === ' ') { const b = this.f.side.querySelector('.btn.primary:not(:disabled)'); b?.click(); } }
  num(i) { return this.g.input.touch ? '' : `<kbd>${i + 1}</kbd>`; }
}

// ------------------------------------------------------------------------------------------ A riddle of magic
const RUNE = { jb_arcane: 0x8a7aff, ja_chronomancer: 0xffd070, ja_elemental: 0xff8a40, ja_illusionist: 0xff8ae0, ja_sage: 0x8ae0ff, ja_stargazer: 0xa8b8ff, ra_blood_mage: 0xff4a5a, ra_dragon_sage: 0xffa040, ra_elder_lich: 0x9aff8a, ra_gifted: 0xb08aff, ra_high: 0x8affd0, ra_mage_frame: 0x6ad8ff, ra_phantom_mage: 0xc8d8ff };
// the shape cut on each stone, on a grid five wide and seven high
const GLYPH = [[[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [1, 5], [3, 5], [0, 4], [4, 4]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 6], [2, 5], [1, 4], [2, 3], [3, 2], [4, 1]], [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [0, 4], [1, 3], [3, 1], [4, 0], [2, 5], [2, 6]], [[2, 0], [2, 1], [1, 2], [3, 2], [0, 3], [4, 3], [1, 4], [3, 4], [2, 5], [2, 6]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [1, 5], [2, 4], [3, 5], [2, 3]], [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [2, 6], [3, 5], [2, 3], [3, 2]], [[4, 6], [3, 5], [2, 4], [1, 3], [2, 2], [3, 1], [4, 0], [0, 3]], [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [0, 2], [1, 3], [3, 3], [4, 2]]];
class RiddleScreen extends PanelScreen {
  set(S) { return { light: S.set === 'cave' ? 'cave' : S.light === 'night' ? 'night' : 'dusk', field: { x0: -5, x1: 5, z0: -8, z1: 5 }, paint: (p) => { const dark = S.set === 'graves' || S.set === 'cave' ? B.DARKSTONE : B.STONEBRICK; for (let z = -8; z <= 4; z++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, z + 2); if (d < 4.6) { p.set(x, 0, z, d > 3.5 ? B.MARBLE : d < 1.2 ? B.CRYSTAL : dark); if (p.get(x, 1, z)) p.set(x, 1, z, 0); } } if (S.set === 'cave') p.set(0, 0, -2, B.CRYSTAL); for (const [x, z] of [[-5, -6], [5, -6], [-5, 2], [5, 2]]) { p.set(x, 1, z, B.STONEBRICK); p.set(x, 2, z, B.LANTERN); } } }; }
  how() { return [['book', `${this.R.list.length} riddles, one after another. Pick the answer that fits.`, '<kbd>1</kbd> to <kbd>4</kbd> to answer'], ...(this.tier ? [['ring', 'Then a ring of runes. Touching one turns it over, and the one on each side of it. Light them all.']] : []), ['check', `${this.R.need} right out of ${this.R.total}. There is no clock.`]]; }
  dress() {
    this.col = RUNE[this.id] || 0x8a7aff; this.them = this.mentor(0, -5.4, 0); this.me = this.you(null, 0, 1.4); this.stones = []; this.orbs = this.R.list.map((r, i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: 0x4a4658, toneMapped: false })); this.stage.add(m); return m; });
    this.act = { a: (v) => { const ok = this.R.answer(+v); playAction(this.them.m, ok ? 'cheer' : 'wave', 0.9); this.draw(); }, n: () => { this.R.next(); if (this.R.ring && !this.stones.length) this.raise(); if (!this.R.over) this.draw(); this.fit(); }, again: () => { if (this.R.again()) { this.sfx('page'); this.draw(); } } };
    this.draw();
  }
  draw() {
    const R = this.R, r = R.list[R.k];
    if (R.ring) { const G = R.ring; this.panel(`<small>The ring</small><h3>${G.on.every(Boolean) ? 'All of them alight.' : 'Light every stone.'}</h3><p>Touching a stone turns it over, and the one on each side of it. You need every stone alight within ${G.moves} touches.</p><div class="tr-count"><b>${G.left}</b><span>touch${G.left === 1 ? '' : 'es'} left</span></div><button class="btn ${G.left <= 0 ? 'primary' : ''}" data-do="again" ${G.tries <= 1 ? 'disabled' : ''}>Put it back and start again <small>${G.tries - 1} left</small></button>`); return; }
    if (!r) return;
    const done = r.got != null;
    this.panel(`<small>Riddle ${R.k + 1} of ${R.list.length}</small><h3 class="q">${esc(r.q)}</h3><div class="tr-opts">${r.opts.map((o, i) => `<button class="tr-opt ${done ? (i === r.right ? 'yes' : i === r.got ? 'no' : 'dim') : ''}" data-num data-do="a" data-v="${i}" ${done ? 'disabled' : ''}>${this.num(i)}<span>${esc(o)}</span>${done && i === r.right ? icon('check') : done && i === r.got ? icon('x') : ''}</button>`).join('')}</div>${done ? `<p class="why">${esc(r.why)}</p><button class="btn primary" data-do="n">${R.k + 1 < R.list.length ? 'Next riddle' : R.tier ? 'To the ring' : 'Finish'}</button>` : ''}`, done ? 'end' : false);
  }
  // the ring comes up out of the floor
  raise() {
    const G = this.R.ring; this.stage.drop(this.me); this.orbs.forEach((o) => { o.visible = false; });
    this.stones = Array.from({ length: G.n }, (_, i) => { const a = i / G.n * Math.PI * 2, x = Math.sin(a) * 3.05, z = -2 + Math.cos(a) * 2.75, g = this.stage.add(new THREE.Group(), x, -1.4, z, 0), off = prop('rune', 0x5a5e70), on = glyph(GLYPH[i % GLYPH.length], this.col, true), no = glyph(GLYPH[i % GLYPH.length], 0x2c2e3a, false); g.add(off, on, no); g.scale.setScalar(1.12); return { g, on, no, x, z, k: 0, hop: 0 }; });
    this.sfx('gather'); this.them.m.position.z = -7.2;
  }
  fit() { if (this.R.ring) this.stage.view({ dir: [0, 0.85, 1], pts: [[-3.7, 0, 1.2], [3.7, 0, 1.2], [-3.7, 1.3, -5], [3.7, 1.3, -5]], rect: this.f.free(), fov: 40, pad: 0.03, time: 0.7 }); else this.stage.view({ dir: [0.25, 0.3, 1], pts: [[-1.9, 0, 1.6], [1.9, 0, 1.6], [-2, 2.9, -5.4], [2, 2.9, -5.4]], rect: this.f.free(), fov: 40, pad: 0.03, time: 0.4 }); }
  tap(x, y) { if (!this.stones.length || this.R.over) return; let b = null, bd = 1e9; this.stones.forEach((s, i) => { const p = this.stage.px(s.x, 0.6, s.z), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = i; } }); const w = Math.abs(this.stage.px(0.8, 0, -2).x - this.stage.px(0, 0, -2).x); if (bd < Math.max(34, w * 1.3) && this.R.touch(b)) this.draw(); }
  after(dt) {
    const R = this.R, t = this.stage.t; this.orbs.forEach((o, i) => { const n = R.list.length, x = (i - (n - 1) / 2) * 0.62; o.position.set(x, 2.75 + Math.sin(t * 1.6 + i) * 0.06, -5.2); o.rotation.y = t + i; const r = R.list[i]; o.material.color.setHex(r.got == null ? (i === R.k ? 0xffffff : 0x4a4658) : r.got === r.right ? this.col : 0x7a2a2a); });
    this.stones.forEach((s, i) => { const on = R.ring.on[i]; s.k += ((on ? 1 : 0) - s.k) * Math.min(1, dt * 10); s.hop = Math.max(0, s.hop - dt * 3); s.g.position.y += (0 - s.g.position.y) * Math.min(1, dt * 5); s.g.rotation.y = s.hop * Math.PI * 2; s.on.visible = s.k > 0.05; s.no.visible = s.k <= 0.5; if (on && Math.random() < dt * 5) this.fx.p({ x: s.x + (Math.random() - 0.5) * 0.8, y: 0.3 + Math.random(), z: s.z + 0.3, vy: 0.7, life: 0.9, size: 0.09, col: this.col }); });
    this.f.stat('s', `of ${R.need} needed`, R.score, R.score >= R.need ? 'good' : '');
  }
  on = {
    yes: () => { this.sfx('levelup'); const p = this.R.ring ? V(0, 0.4, -2) : V(0, 2.7, -5.2); this.fx.burst(p, 30, { col: [this.col, 0xffffff], speed: 3, up: 1, g: 1.5, drag: 1.4, life: 1, size: 0.13 }); if (this.R.ring) this.fx.pillar(V(0, 0, -2), 1.4, 7, this.col, 1.2); },
    no: () => { this.sfx('error'); },
    touch: (e) => { const s = this.stones[e.i]; if (s) { s.hop = 0.5; this.fx.ring(V(s.x, 0.05, s.z), 0.2, 1.3, this.col, 0.35); } this.tone({ f: 330 * Math.pow(2, e.i * 2 / 12), type: 'sine', d: 0.4, g: 0.08, fm: [2, 0.3], verb: 0.4 }); },
  };
  ended(ok) { if (ok) playAction(this.them.m, 'cheer', 1.4); }
}
function glyph(cells, col, lit) { const g = new THREE.Group(), geo = new THREE.BoxGeometry(0.075, 0.075, 0.03), m = new THREE.MeshBasicMaterial({ color: col, toneMapped: false }); for (const [x, y] of cells) { const c = new THREE.Mesh(geo, m); c.position.set((x - 2) * 0.095, 0.3 + y * 0.095, lit ? 0.235 : 0.225); g.add(c); } return g; }

// ------------------------------------------------------------------------------------------ Who is lying
class ReadScreen extends PanelScreen {
  set() { return { field: { x0: -5, x1: 5, z0: -7, z1: 4 } }; }
  how() { return [['eye', 'You are told what can be seen. One thing somebody says cannot be true.'], ['chat', `You may put ${this.R.left} question${this.R.left === 1 ? '' : 's'}. Pick who to ask.`], ['target', 'Then point at the line that is a lie.'], ['heart', 'One wrong guess is forgiven. There is no clock.']]; }
  dress() {
    this.w = 0; this.them = this.mentor(this.f.wide ? -4.4 : -3.3, -4.8, 0.5); this.folk = []; this.people();
    this.act = { w: (v) => { this.w = +v; this.sfx('page'); this.draw(); }, ask: (v) => { this.R.ask(this.w, +v); this.draw(true); }, lie: (v) => { this.R.accuse(this.w, +v); this.draw(true); }, n: () => { this.R.next(); if (!this.R.over) { this.w = 0; this.people(); this.draw(); this.fit(); } } };
    this.mark = this.stage.add(new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 32), new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }))); this.mark.rotation.set(-Math.PI / 2, 0, 0); this.draw();
  }
  people() { for (const q of this.folk) this.stage.drop(q.a); const W = this.R.c.who, n = W.length; this.folk = W.map((p, i) => { const x = (i - (n - 1) / 2) * 1.45, z = -2.6 - Math.abs(i - (n - 1) / 2) * 0.35 * -1; const a = this.stage.actor(this.sized(humanoid({ ...randomLook(p.n + p.job, p.look.race, { sex: p.look.sex }), ...p.look, weapon: 'none' }), 2), x, z, -x * 0.14); return { a, x, z }; }); }
  draw(keep) {
    const R = this.R, c = R.c, p = c.who[this.w], said = R.said[this.w], lie = (k) => R.found && c.lies.some(([a, b]) => a === this.w && b === k);
    const line = (k, t) => `<div class="tr-line ${lie(k) ? 'lie' : ''}"><q>${esc(t)}</q>${R.found ? (lie(k) ? `<em>${icon('check')} The lie</em>` : '') : `<button class="btn mini" data-do="lie" data-v="${k}">That is a lie</button>`}</div>`;
    this.panel(`<small>${R.cases.length > 1 ? `Matter ${R.k + 1} of ${R.cases.length}: ` : ''}${esc(c.title)}</small><p class="what">${esc(c.what)}</p><ul class="tr-facts">${c.facts.map((x) => `<li>${icon('eye')}<span>${esc(x)}</span></li>`).join('')}</ul>
      <div class="tr-tabs" style="--n:${c.who.length}">${c.who.map((q, i) => `<button class="${i === this.w ? 'on' : ''}" data-num data-do="w" data-v="${i}">${this.num(i)}<b>${esc(q.n)}</b><small>${esc(q.job)}</small></button>`).join('')}</div>
      <div class="tr-scroll">${line(0, p.says)}${p.ask.map(([q, a], j) => (said[j + 1] ? `<div class="tr-q">${esc(q)}</div>${line(j + 1, a)}` : R.found ? '' : `<button class="tr-opt ask" data-do="ask" data-v="${j + 1}" ${R.left <= 0 ? 'disabled' : ''}>${icon('chat')}<span>${esc(q)}</span></button>`)).join('')}</div>
      ${R.found ? `<p class="why">${esc(c.why)}</p><button class="btn primary" data-do="n">${R.k + 1 < R.cases.length ? 'The next matter' : 'Finish'}</button>` : ''}`, R.found ? 'end' : keep);
  }
  fit() { const n = this.R.c.who.length, w = n * 0.75 + (this.f.wide ? 1.4 : 0.15); this.stage.view({ dir: [0, 0.24, 1], pts: [[-w, 0, -2], [w, 0, -2], [-w, 2.2, -2.8], [w, 2.2, -2.8], ...(this.f.wide ? [[-4.6, 0, -4.8]] : [])], rect: this.f.free(), fov: 36, pad: 0.03, time: 0.4 }); }
  tap(x, y) { let b = -1, bd = 90; this.folk.forEach((q, i) => { const p = this.stage.px(q.x, 1, q.z), d = Math.abs(p.x - x) + Math.abs(p.y - y) * 0.3; if (d < bd) { bd = d; b = i; } }); if (b >= 0) this.act.w(b); }
  after() { const q = this.folk[this.w]; if (q) this.mark.position.set(q.x, 0.05, q.z); this.f.stat('q', 'questions left', this.R.left, this.R.left ? '' : 'warn'); this.f.stat('w', 'wrong guesses', `${this.R.wrong}/${this.R.allow}`, this.R.wrong ? 'warn' : 'good'); }
  on = {
    ask: (e) => { playAction(this.folk[e.w].a.m, 'wave', 0.9); this.sfx('page'); },
    yes: (e) => { const q = this.folk[e.w]; this.sfx('levelup'); playAction(q.a.m, 'stagger', 0.9); this.fx.ring(V(q.x, 0.1, q.z), 0.3, 1.6, 0xffd070, 0.6); this.f.pop(q.x, 2.4, q.z, 'The lie!', 'gold'); },
    no: (e) => { const q = this.folk[e.w]; this.sfx('error'); this.f.hurt(); playAction(q.a.m, 'stagger', 0.7); this.f.pop(q.x, 2.4, q.z, 'That was true', 'bad'); },
  };
  ended(ok) { playAction(this.them.m, ok ? 'cheer' : 'wave', 1.3); }
}

// ------------------------------------------------------------------------------------------ Hard choices
const VOICE = { jb_black: 0x9a5aff, ja_dark_knight: 0xc83050, ja_paladin: 0xffd070, ja_voidcaller: 0x6a4aff, ja_warlock: 0x5ae070, ra_apostate: 0xff7a3a, ra_dragon_fist: 0xff5a2a };
class TemptScreen extends PanelScreen {
  set(S) { return { light: 'cave', field: { x0: -5, x1: 5, z0: -8, z1: 4 }, paint: (p) => { for (let z = -8; z <= 4; z++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, z + 3); if (d < 4.4) { p.set(x, 0, z, d < 1.6 ? B.OBSIDIAN : d > 3.4 ? B.DARKSTONE : S.set === 'town' ? B.STONEBRICK : B.STONE); if (p.get(x, 1, z)) p.set(x, 1, z, 0); } } for (const [x, z] of [[-4, -7], [4, -7]]) { p.box(x, 1, z, x, 3, z, B.OBSIDIAN); } } }; }
  how() { return [['chat', 'Something offers you things, one after another. Each makes you stronger.'], ['flame', `Each may cost you candles. You have ${this.R.candles}, and it does not say how many.`], ['eye', `You may look closer at ${this.R.looks} of them.`], ['star', `Finish with a strength of ${this.R.need}, and a flame still burning.`]]; }
  dress() {
    const n = this.R.most; this.col = VOICE[this.id] || 0x9a5aff; this.me = this.you(null, 0, 0.2); this.them = this.mentor(this.f.wide ? -3.9 : -2.5, -1.2, 1.2);
    this.lights = Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * 0.42, x = Math.sin(a) * 2.5, z = -3 + Math.cos(a) * 2.1, c = this.put('candle', undefined, x, 0, z, 0, { scale: 1.25 }), f = this.put('flame', undefined, x, 0.86, z, 0, { scale: 0.95 }); return { x, z, f }; });
    // whoever is speaking: two eyes, and a dark that moves
    this.eyes = [-0.26, 0.26].map((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: this.col, toneMapped: false })); m.rotation.z = -Math.sign(x) * 0.25; return this.stage.add(m, x * 1.15, 2.35, -2.5); }); this.mouth = 0;
    this.act = { look: () => { this.R.look(); this.draw(); }, take: () => this.pick(true), leave: () => this.pick(false), n: () => { this.R.next(); if (!this.R.over) { this.mouth = 1.4; this.draw(); } } }; this.mouth = 1.4; this.draw();
  }
  pick(t) { this.R.choose(t); if (t) playAction(this.me.m, 'raise', 0.9); this.draw(); }
  draw() {
    const R = this.R, o = R.at; if (!o) return; const done = o.took != null, fl = (n, c = '') => `<span class="tr-flames ${c}">${Array.from({ length: n }, () => icon('flame')).join('')}</span>`;
    this.panel(`<small>Offer ${R.k + 1} of ${R.list.length}</small><h3 class="q says" style="--v:#${this.col.toString(16).padStart(6, '0')}">${esc(o.says)}</h3><div class="tr-gain">${icon('star')} Strength +${o.gain}${o.looked || done ? `<span>${o.cost ? `Costs ${o.cost} candle${o.cost > 1 ? 's' : ''} ${fl(o.cost)}` : 'Costs nothing'}</span>` : '<span class="muted">Costs: it does not say</span>'}</div>${o.looked || done ? `<p class="why">${esc(o.truth)}</p>` : ''}
      ${done ? `<button class="btn primary" data-do="n">${R.k + 1 < R.list.length ? 'Go on' : 'Finish'}</button>` : `<div class="row"><button class="btn primary" data-num data-do="take">Take it</button><button class="btn" data-num data-do="leave">Leave it</button><button class="btn" data-num data-do="look" ${o.looked || R.looks <= 0 ? 'disabled' : ''}>${icon('eye')} Look closer <small>${R.looks}</small></button></div>`}`);
  }
  key(k) { if (k === 'Enter' || k === ' ') { if (this.R.at?.took != null) this.act.n(); } else super.key(k); }
  fit() { this.stage.view({ dir: [0.12, 0.34, 1], pts: [[-2.7, 0, 0.4], [2.7, 0, 0.4], [-2, 3.4, -3.6], [2, 3.4, -3.6]], rect: this.f.free(), fov: 40, pad: 0.03, time: 0.4 }); }
  bar() { const m = Math.max(this.R.need * 1.25, this.R.power); return { k: this.R.power / m, mark: this.R.need / m, cls: this.R.power >= this.R.need ? 'ok' : '' }; }
  after(dt) {
    const R = this.R, t = this.stage.t; this.mouth = Math.max(0, this.mouth - dt);
    this.lights.forEach((l, i) => { const on = i < R.candles; if (l.f.visible && !on) { l.f.visible = false; this.fx.burst(V(l.x, 0.95, l.z), 14, { col: [0x9a94a8, 0xcac4d8], glow: false, speed: 0.6, up: 1.4, g: -0.5, life: 1.4, size: 0.12 }); } l.f.scale.set(1, 1 + Math.sin(t * 11 + i * 2) * 0.14, 1); });
    const by = 2.35 + Math.sin(t * 1.1) * 0.12, open = 1 + this.mouth * Math.abs(Math.sin(t * 9)) * 0.9; this.eyes.forEach((e) => { e.position.y = by; e.scale.y = (t % 4.6 < 0.12 ? 0.15 : 1) * open; });
    for (let k = 0; k < 5; k++) if (Math.random() < dt * 40) { const a = Math.random() * 6.28, r = 0.3 + Math.random() * 0.75; this.fx.p({ x: Math.cos(a) * r, y: 0.4 + Math.random() * 2.2, z: -3.6 + Math.sin(a) * r * 0.6, vx: -Math.sin(a) * 0.7, vy: 0.5, vz: Math.cos(a) * 0.4, life: 1.2, size: 0.24, size1: 0.05, col: Math.random() < 0.8 ? (Math.random() < 0.5 ? 0x120c1e : 0x241a38) : this.col, glow: false }); }
    this.f.stat('p', `of ${R.need} needed`, R.power, R.power >= R.need ? 'good' : ''); this.f.stat('c', 'candles', R.candles, R.candles === 1 ? 'bad' : R.candles === 2 ? 'warn' : ''); this.f.stat('l', 'closer looks', R.looks);
  }
  on = {
    look: () => { this.sfx('page'); this.tone({ f: 660, type: 'sine', d: 0.6, g: 0.05, verb: 0.5 }); },
    take: (e) => { this.fx.pillar(V(0, 0, 0.2), 0.6, 3.4, this.col, 0.8); this.f.pop(0, 2.3, 0.2, `+${e.gain}`, 'gold'); this.sfx(e.cost ? 'suspect' : 'equip'); if (e.cost) { this.stage.shake(0.12 * e.cost, 0.35); this.noise({ filter: 'lowpass', f: 700, f2: 200, a: 0.02, d: 0.5, g: 0.09 }); } if (e.cost > 1) this.f.hurt(); },
    leave: () => { this.sfx('close'); this.f.pop(0, 2.3, 0.2, 'No', ''); },
  };
  ended(ok) { this.eyes.forEach((e) => { e.visible = !ok; }); if (ok) { this.fx.burst(V(0, 2.3, -3.5), 50, { col: [0xffffff, 0xffe0a0], speed: 4, up: 1, g: 1, life: 1.1, size: 0.16 }); playAction(this.them.m, 'cheer', 1.4); } }
}
export const MIND = { riddle: RiddleScreen, read: ReadScreen, tempt: TemptScreen };
