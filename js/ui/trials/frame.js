// The frame round a mentor's test (docs/CLASS_PLAN.md "Mentors"; #372): the curtain, the card that says what to do, the
// bar at the top, the buttons at the bottom, giving up, and how it went. The rules are sim/trials.js (the six that run
// in real time) and sim/puzzles.js (the seven that wait for you); each has a screen here (field.js, quiet.js, table.js,
// mind.js, stairs.js) that draws them on a little place of their own (render/trialstage.js) and passes on what you press.
// Loaded only when a test begins (ui/ui.js openMentorTest). While it is up the game's mode is 'trial': the world stands
// still behind it (in a co-op world its clock goes on), and nothing else is drawn.
import { el, esc, $ } from '../dom.js';
import { icon } from '../icons.js';
import { addFace } from '../../render/faces.js';
import { TrialStage, countryOf } from '../../render/trialstage.js';
import { modelForNPC } from '../../game/entities.js';
import { MENTORS } from '../../data/mentors.js';
import { TREE_CLASSES } from '../../data/tree.js';
import { nameOf, againAtOnce } from '../../sim/mentors.js';
import { TRIALS } from '../../sim/trials.js';
import { PUZZLES } from '../../sim/puzzles.js';
import { MAKE_OF } from '../../data/trialwords.js';
import { RNG, hash2 } from '../../core/math.js';
import { B } from '../../data/blocks.js';
import { FIELD } from './field.js';
import { QUIET } from './quiet.js';
import { TABLE } from './table.js';
import { MIND } from './mind.js';
import { STAIRS } from './stairs.js';

const SCREENS = { ...FIELD, ...QUIET, ...TABLE, ...MIND, ...STAIRS };
export const TEST_NAME = { hold: 'Hold the line', marks: 'Hit the marks', rhythm: 'Keep time', heal: 'Keep them alive', stealth: 'Unseen', calm: 'Win it over', riddle: 'A riddle of magic', read: 'Who is lying?', tempt: 'Hard choices', make: 'Make it right', command: 'Command', trade: 'A day at market', stairs: 'The back stairs' };
const TIER = ['A first test', 'A full test', 'The last test'];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let css = null;
const loadCSS = () => (css ||= new Promise((res) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../../css/trials.css', import.meta.url).href; l.onload = l.onerror = res; document.head.appendChild(l); }));

export class TrialFrame {
  constructor(ui, o) {
    this.ui = ui; this.g = ui.g; this.o = o; this.id = o.id; this.m = MENTORS[o.id]; this.tier = o.tier; this.npc = o.npc; this.test = o.test || this.m.test; this.timed = !!TRIALS[this.test]; this.theme = o.theme || MAKE_OF[o.id] || 'potion';
    this.phase = 'curtain'; this.t = 0; this.speed = 1; this.stats = new Map(); this.pops = []; this.held = new Set();
    const g = this.g;
    ui.close?.(true); g.mode = 'trial'; ui.hideHUD(); g.input.clearMove?.(); document.body.classList.add('trialon');
    const r = this.root = el('div', `trial t-${this.test}`); r.innerHTML = `
      <div class="tr-lay"></div>
      <div class="tr-top"><div class="tr-name"><b>${esc(TEST_NAME[this.test])}</b><span>${esc(this.m.name)}</span></div><div class="tr-stats"></div><button class="tr-quit" aria-label="Stop">${icon('x')}</button><div class="tr-bar"><i></i><u></u></div></div>
      <div class="tr-side"></div><div class="tr-pads"></div><div class="tr-card hidden"></div><div class="tr-veil"><div><small>${esc(TIER[this.tier])}</small><h2>${esc(TEST_NAME[this.test])}</h2><span>${esc(this.m.name)}</span></div></div>`;
    ui.root.appendChild(r);
    for (const k of ['lay', 'top', 'side', 'pads', 'card', 'veil']) this[k] = $('.tr-' + k, r);
    this.statsEl = $('.tr-stats', r); this.barEl = $('.tr-bar i', r); this.markEl = $('.tr-bar u', r);
    $('.tr-quit', r).addEventListener('click', () => this.askQuit());
    this.fingers(); this.resize = () => { this.sized = 0.01; }; addEventListener('resize', this.resize);
    loadCSS().then(() => setTimeout(() => this.build(), 40));
  }
  // the place, the figures, the rules
  build() {
    const seed = this.o.seed ?? (Math.random() * 1e9) | 0, rng = new RNG(seed), Rules = TRIALS[this.test] || PUZZLES[this.test], rec = this.o.rec || {};
    const args = { rhythm: [undefined], stealth: [null], riddle: [{ asked: rec.asked }], read: [{ asked: rec.asked }], make: [{ theme: this.theme }] }[this.test] || [];
    try {
      this.rules = new Rules(this.tier, rng, ...args);
      this.scr = new SCREENS[this.test](this, this.rules);
      const land = countryOf(this.m), S = this.scr.set(land) || {}, home = S.home === undefined && this.m.g ? { kind: this.m.g, x: 0, z: S.field.z0 - 7, rot: 0, ...Object.fromEntries(Object.entries(this.m.g2 || {}).map(([k, v]) => [k, B[v]])) } : S.home;
      this.stage = new TrialStage(this.g.r, this.g.settings, { ...land, seed: Math.floor(hash2(this.id.length * 13, this.id.charCodeAt(4) * 7 + this.id.charCodeAt(5), 3) * 900) + 3, ...S, home });
      this.scr.pads(this.pads); this.scr.dress(); this.fit();
    } catch (e) { console.error(e); this.close(null); this.ui.toast?.('The test could not be set up on this device.'); return; }
    this.phase = 'card'; this.intro();
    requestAnimationFrame(() => this.veil.classList.add('gone'));
    this.ready = true;
  }
  fit() { this.scr.fit(); this.sized = 0; }
  // what of the page is free between the bar at the top and the buttons at the bottom
  free(pad = 0) {
    const t = this.top.getBoundingClientRect().bottom, p = this.pads.getBoundingClientRect(), s = this.side.childElementCount ? this.side.getBoundingClientRect() : null, W = innerWidth, H = innerHeight;
    const b = p.height > 4 ? p.top : H, wide = W > H * 1.15, x1 = s && wide ? s.left : W, b2 = s && !wide ? Math.min(b, s.top) : b;
    return { x: pad, y: t + pad, w: Math.max(80, x1 - pad * 2), h: Math.max(80, b2 - t - pad * 2) };
  }
  get wide() { return innerWidth > innerHeight * 1.15; }
  get touch() { return this.g.input.touch; }

  // ---------------------------------------------------------------- cards
  show(html, cls = '') { this.card.className = 'tr-card ' + cls; this.card.innerHTML = html; }
  hide() { this.card.className = 'tr-card hidden'; this.card.innerHTML = ''; }
  face(node, big = true) { const cv = $('.tr-face canvas', node); if (cv) addFace(cv, () => modelForNPC(this.npc), this.id, { big }); }
  intro() {
    const how = this.scr.how(), keys = this.touch ? [] : how.filter((h) => h[2]);
    this.show(`<div class="tr-face"><canvas></canvas></div><div class="tr-in"><small>${esc(TIER[this.tier])}: ${esc(nameOf(this.o.cls, this.g.S.player))}</small><h2>${esc(TEST_NAME[this.test])}</h2>
      <ul>${how.map(([ic, t]) => `<li><i>${icon(ic)}</i><span>${esc(t)}</span></li>`).join('')}</ul>${keys.length ? `<p class="tr-keys">${keys.map((h) => h[2]).join(' ')}</p>` : ''}
      <div class="row"><button class="btn primary big" data-go>Begin</button><button class="btn" data-no>Not today</button></div></div>`, 'intro');
    this.face(this.card);
    $('[data-go]', this.card).addEventListener('click', () => this.go()); $('[data-no]', this.card).addEventListener('click', () => this.close(null));
  }
  go() {
    if (this.phase !== 'card') return;
    this.hide(); this.phase = 'count'; this.count = this.timed ? 1.9 : 0.01; this.g.sfx?.('confirm');
    this.fit(); this.scr.begin?.();
  }
  askQuit() {
    if (this.phase === 'over' || this.phase === 'curtain') return;
    if (this.phase === 'card' && !this.wasPlaying) return this.close(null);
    if (this.phase === 'paused') return this.resume();
    this.was = this.phase; this.phase = 'paused';
    this.show(`<div class="tr-in"><h2>Stop here?</h2><p>Leaving now counts as falling short. You can try again ${againAtOnce(this.id, this.tier) ? 'whenever you like' : 'tomorrow'}.</p><div class="row"><button class="btn primary" data-on>Keep going</button><button class="btn danger" data-stop>Leave</button></div></div>`, 'ask');
    $('[data-on]', this.card).addEventListener('click', () => this.resume());
    $('[data-stop]', this.card).addEventListener('click', () => this.close({ pass: false, how: 'You walked away from it.' }));
  }
  resume() { this.phase = this.was || 'play'; this.hide(); }
  finish() {
    if (this.phase === 'over') return;
    this.phase = 'over'; const o = this.rules.over; this.overT = 0; this.wait = this.timed ? 1.5 : 0.9; this.scr.ended(o.pass);
    this.g.sfx?.(o.pass ? 'quest' : 'error');
  }
  result() {
    const o = this.rules.over; this.shown = true; this.root.classList.add('done');
    this.show(`<div class="tr-seal ${o.pass ? 'yes' : 'no'}">${icon(o.pass ? 'check' : 'hourglass')}</div><div class="tr-in"><h2>${o.pass ? 'You passed' : 'Not this time'}</h2><p>${esc(o.how)}</p><div class="row"><button class="btn primary big" data-end>Go to ${esc(this.m.name.split(' ').length > 2 ? this.m.name.split(' ').slice(-2).join(' ') : this.m.name)}</button></div></div>`, 'end');
    $('[data-end]', this.card).addEventListener('click', () => this.close(o));
  }
  // res: { pass, how }, or null: it was never begun, and costs nothing
  close(res) {
    if (this.closed) return; this.closed = true;
    removeEventListener('resize', this.resize);
    try { this.scr?.gone?.(); this.stage?.dispose(); } catch (e) { console.error(e); }
    this.root.remove(); document.body.classList.remove('trialon');
    this.ui.trial = null; this.g.mode = 'explore'; this.ui.showHUD?.();
    if (res) this.o.done?.({ pass: !!res.pass, how: res.how, asked: this.rules?.asked }); else this.o.left?.();
  }

  // ---------------------------------------------------------------- the bar, the numbers, words that float
  stat(k, label, v, cls = '') {
    let s = this.stats.get(k);
    if (!s) { s = { e: el('div', 'tr-stat') }; s.e.innerHTML = '<b></b><small></small>'; this.statsEl.appendChild(s.e); this.stats.set(k, s); }
    if (s.v !== v) { if (s.v !== undefined && !still()) { s.e.classList.remove('bump'); void s.e.offsetWidth; s.e.classList.add('bump'); } s.v = v; s.e.firstChild.textContent = v; }
    if (s.l !== label) { s.l = label; s.e.lastChild.textContent = label; }
    if (s.c !== cls) { s.c = cls; s.e.className = 'tr-stat ' + cls; }
  }
  pop(x, y, z, text, cls = '') { const p = this.stage.px(x, y, z); if (!p.off) this.popAt(p.x, p.y, text, cls); }
  popAt(px, py, text, cls = '') { const e = el('div', 'tr-pop ' + cls, esc(text)); e.style.left = Math.max(40, Math.min(innerWidth - 40, px)) + 'px'; e.style.top = py + 'px'; this.lay.appendChild(e); setTimeout(() => e.remove(), 1100); }
  say(text, secs = 2.6) { let e = $('.tr-say', this.root); if (!e) { e = el('div', 'tr-say'); this.root.appendChild(e); } e.textContent = text; e.style.top = this.top.getBoundingClientRect().bottom + 10 + 'px'; e.classList.add('on'); clearTimeout(this.sayT); this.sayT = setTimeout(() => e.classList.remove('on'), secs * 1000); }
  hurt() { this.root.classList.remove('hurt'); void this.root.offsetWidth; this.root.classList.add('hurt'); }

  // ---------------------------------------------------------------- fingers
  fingers() {
    const L = this.lay, at = (e) => [e.clientX, e.clientY];
    L.addEventListener('pointerdown', (e) => { e.preventDefault(); this.g.sound?.unlock?.(); if (this.phase !== 'play') return; this.held.add(e.pointerId); this.scr.tap(...at(e), e); });
    L.addEventListener('pointermove', (e) => { this.mouse = at(e); if (this.phase === 'play') this.scr.drag(...at(e), this.held.has(e.pointerId), e); });
    const up = (e) => { if (!this.held.delete(e.pointerId)) return; if (this.phase === 'play') this.scr.lift(...at(e), e); };
    L.addEventListener('pointerup', up); L.addEventListener('pointercancel', up);
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());
    this.root.addEventListener('touchmove', (e) => { if (!e.target.closest('.tr-panel, .tr-card')) e.preventDefault(); }, { passive: false });
  }
  // a button that acts the moment it is touched, not when it is let go
  press(node, fn, up = null) { node.addEventListener('pointerdown', (e) => { e.preventDefault(); this.g.sound?.unlock?.(); if (this.phase === 'play' && !node.disabled) { node.classList.add('down'); fn(e); } }); const off = () => { if (node.classList.contains('down')) { node.classList.remove('down'); up?.(); } }; for (const k of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(k, off); }

  // ---------------------------------------------------------------- each frame (Game.update, mode 'trial')
  update(dt) {
    const inp = this.g.input;
    if (inp.was('Escape') || inp.was('Backspace')) this.askQuit();
    if (!this.ready || this.closed) return;
    if ((this.phase === 'card' || this.phase === 'over' && this.shown) && (inp.was('Enter') || inp.was(' '))) { $('.btn.primary', this.card)?.click(); if (this.closed) return; }
    if (this.sized) { this.sized += dt; if (this.sized > 0.12) this.fit(); }
    if (this.phase === 'paused') return;
    if (this.phase === 'count') {
      const a = Math.ceil(this.count / 0.6); this.count -= dt; const b = Math.ceil(this.count / 0.6);
      if (this.timed && a !== b && b > 0) { this.popAt(innerWidth / 2, innerHeight * 0.4, String(b), 'big'); this.scr.tone({ f: 520, type: 'triangle', d: 0.12, g: 0.07 }); }
      if (this.count <= 0) { this.phase = 'play'; if (this.timed) { this.popAt(innerWidth / 2, innerHeight * 0.4, 'Go!', 'big go'); this.scr.tone({ f: 784, type: 'triangle', d: 0.25, g: 0.08 }); } }
    }
    if (this.phase === 'play') {
      for (const k of inp.pressed) this.scr.key(k);
      if (this.closed) return;
      this.rules.step?.(dt);
      this.scr.tick(dt);
      if (this.rules.over) this.finish();
    }
    for (const e of this.rules.drain?.() || []) this.scr.on[e.k]?.(e);
    if (this.phase === 'over') { this.overT += dt; if (!this.shown && this.overT > this.wait) this.result(); }
    if (this.phase !== 'play') this.scr.idle?.(dt);
    this.stage.step(dt); this.scr.after(dt);
    const b = this.scr.bar(); this.root.classList.toggle('nobar', !b); if (b) { this.barEl.style.width = Math.max(0, Math.min(100, b.k * 100)) + '%'; this.barEl.className = b.cls || ''; this.markEl.style.display = b.mark == null ? 'none' : ''; if (b.mark != null) this.markEl.style.left = b.mark * 100 + '%'; }
  }
  draw() { if (this.stage && !this.closed) this.stage.render(); else { this.g.r.gl.setClearColor(0x07060b); this.g.r.gl.clear(); } }
}
