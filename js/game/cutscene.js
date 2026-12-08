// A cutscene: the camera is taken from you and flown through a run of shots, between black bars, the words at the
// bottom. Things happen on cue (people kneel, a king rises, the lights go down). Space, Enter or a tap on the words
// moves on to the next shot; Esc or the Skip button ends it, with everything it would have done done.
//
// A shot: { dur, eye: [from, to], at: [from, to] (points [x, y, z], or functions of the scene giving one),
//   who, text (a speaker and the words), cue(cs) (at its start), cues: [[t, fn(cs)]] (part-way through),
//   shake }
// Options: { tick(cs, T, dt) (every frame, T the time since it began), onEnd(skipped), mood (music) }
import * as THREE from '../../vendor/three/three.module.min.js';

const ease = (k) => k * k * (3 - 2 * k);
// a shot is on screen long enough to read its words: about four words a second, and a breath after
export const readTime = (text) => (text ? text.split(/\s+/).length / 4 + 1.3 : 0);

let styled = false;
function style() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.cine { position: fixed; inset: 0; z-index: 60; pointer-events: none; }
.cine-dim { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, rgba(20, 0, 30, 0.15) 0%, rgba(8, 0, 14, 0.75) 55%, rgba(0, 0, 0, 0.97) 100%); opacity: 0; }
.cine-flash { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, rgba(150, 40, 200, 0.55), rgba(60, 0, 90, 0.2) 60%, transparent 100%); opacity: 0; mix-blend-mode: screen; }
.cine-bar { position: absolute; left: 0; right: 0; background: #000; transition: height 0.9s ease; height: 0; pointer-events: auto; }
.cine-bar.top { top: 0; } .cine-bar.bot { bottom: 0; }
.cine.on .cine-bar.top { height: 11vh; } .cine.on .cine-bar.bot { height: max(19vh, 96px); }
.cine-skip { position: absolute; right: max(14px, env(safe-area-inset-right)); top: 50%; transform: translateY(-50%); background: none; border: 1px solid #4a3d2c; color: #b8a888; font: 13px var(--ui, sans-serif); padding: 5px 12px; border-radius: 4px; cursor: pointer; opacity: 0; transition: opacity 1s; }
.cine.on .cine-skip { opacity: 0.85; }
.cine-cap { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 6px max(18px, 7vw); text-align: center; cursor: pointer; }
.cine-who { font: 13px var(--font, serif); color: var(--gold, #d8b46a); letter-spacing: 0.22em; text-transform: uppercase; min-height: 1.2em; opacity: 0; transition: opacity 0.6s; }
.cine-txt { font: clamp(14px, 2.1vw, 20px)/1.45 var(--font, serif); color: #ece4d4; max-width: 58em; opacity: 0; transition: opacity 0.6s; }
.cine-txt.aside { font-style: italic; color: #b8b0a4; }
.cine-cap.show .cine-who, .cine-cap.show .cine-txt { opacity: 1; }
.cine-hint { position: absolute; left: max(14px, env(safe-area-inset-left)); top: 50%; transform: translateY(-50%); font: 12px var(--ui, sans-serif); color: #6a6258; }
`;
  document.head.appendChild(s);
}

export class Cutscene {
  constructor(g, shots, o = {}) {
    this.g = g; this.o = o; this.shots = shots.map((s) => ({ ...s, dur: Math.max(s.dur || 0, readTime(s.text)) }));
    this.i = -1; this.t = 0; this.T = 0; this.done = false; this.shake = 0; this.mood = o.mood || null;
    this.eye = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.dom();
    this.next();
  }
  // the start of each shot, from the start of the whole (for things that run across shots: someone walking)
  startOf(name) { let T = 0; for (const s of this.shots) { if (s.name === name) return T; T += s.dur; } return T; }
  get length() { return this.shots.reduce((a, s) => a + s.dur, 0); }
  dom() {
    if (typeof document === 'undefined') return;
    style();
    const el = this.el = document.createElement('div');
    el.className = 'cine';
    el.innerHTML = '<div class="cine-dim"></div><div class="cine-flash"></div><div class="cine-bar top"><div class="cine-hint"></div><button class="cine-skip">Skip ▸▸</button></div><div class="cine-bar bot"><div class="cine-cap"><div class="cine-who"></div><div class="cine-txt"></div></div></div>';
    document.body.appendChild(el);
    el.querySelector('.cine-skip').addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });
    el.querySelector('.cine-cap').addEventListener('click', () => this.advance());
    el.querySelector('.cine-hint').textContent = this.g.input?.touch ? 'Tap the words to go on' : 'Space: go on · Esc: skip';
    requestAnimationFrame(() => el.classList.add('on'));
  }
  caption(s) {
    if (!this.el) return;
    const cap = this.el.querySelector('.cine-cap'), who = this.el.querySelector('.cine-who'), txt = this.el.querySelector('.cine-txt');
    cap.classList.remove('show');
    clearTimeout(this.capT);
    this.capT = setTimeout(() => {
      who.textContent = s.who || '';
      txt.textContent = s.text || '';
      txt.classList.toggle('aside', !!s.aside);
      if (s.text) cap.classList.add('show');
    }, this.i ? 350 : 700);
  }
  // fire what is left of this shot's cues (moving on early, or skipping, still does everything)
  flush(s) { for (const c of s.cues || []) if (!c.fired) { c.fired = true; c[1](this); } }
  next() {
    const prev = this.shots[this.i];
    if (prev) this.flush(prev);
    this.i++; this.t = 0;
    if (this.i >= this.shots.length) return this.finish(false);
    const s = this.shots[this.i];
    s.cues = (s.cues || []).map((c) => [c[0], c[1]]);
    if (s.shake) this.shake = Math.max(this.shake, s.shake);
    s.cue?.(this);
    this.caption(s);
  }
  // Space, Enter or a tap: on to the next shot (whoever was walking gets where they were going on the way: o.tick
  // is given the time the next shot starts)
  advance() {
    if (this.done) return;
    const s = this.shots[this.i];
    if (this.t < 0.6) return; // a double tap is not two shots
    this.T += Math.max(0, s.dur - this.t);
    this.next();
    if (!this.done) this.o.tick?.(this, this.T, 0);
  }
  skip() {
    if (this.done) return;
    for (let j = this.i; j < this.shots.length; j++) { const s = this.shots[j]; if (j > this.i) { s.cues = (s.cues || []).map((c) => [c[0], c[1]]); s.cue?.(this); } this.flush(s); }
    this.T = this.length;
    this.o.tick?.(this, this.T, 0);
    this.finish(true);
  }
  finish(skipped) {
    if (this.done) return;
    this.done = true;
    clearTimeout(this.capT);
    if (this.el) { const el = this.el; el.classList.remove('on'); el.querySelector('.cine-cap').classList.remove('show'); setTimeout(() => el.remove(), 900); }
    this.o.onEnd?.(skipped);
  }
  point(p, k) { const a = typeof p[0] === 'function' ? p[0](this) : p[0], b = typeof p[1] === 'function' ? p[1](this) : p[1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  // a frame: where the camera is, and what has happened by now
  update(dt, camera) {
    if (this.done) return;
    const inp = this.g.input;
    if (inp?.was?.('Escape')) return this.skip();
    if (inp?.was?.(' ') || inp?.was?.('Enter')) return this.advance();
    const s = this.shots[this.i];
    this.t += dt; this.T += dt;
    for (const c of s.cues) if (!c.fired && this.t >= c[0]) { c.fired = true; c[1](this); }
    this.o.tick?.(this, this.T, dt);
    const k = ease(Math.min(1, this.t / s.dur));
    this.eye.set(...this.point(s.eye, k)); this.look.set(...this.point(s.at, k));
    if (this.shake > 0.001) {
      const a = this.shake * 0.06, q = this.T * 37;
      this.eye.x += Math.sin(q) * a; this.eye.y += Math.sin(q * 1.3 + 1) * a; this.look.x += Math.sin(q * 0.9 + 2) * a * 0.5;
      this.shake *= Math.exp(-dt * 1.6);
    }
    if (camera) { camera.position.copy(this.eye); camera.lookAt(this.look); }
    // the light going out of the hall (a vignette over the picture: the Tomb's lanterns are in the blocks, and a
    // scene's own lights would not dim them), and a flash of colour when something terrible happens
    this.light = (this.light ?? 1) + ((this.lightWant ?? 1) - (this.light ?? 1)) * Math.min(1, dt * 2.2);
    this.flash = Math.max(0, (this.flash || 0) - dt * 0.8);
    if (this.el) { this.el.firstChild.style.opacity = (Math.min(1, (1 - this.light) * 1.4)).toFixed(3); this.el.children[1].style.opacity = Math.min(1, this.flash).toFixed(3); }
    if (this.t >= s.dur) this.next();
  }
}
