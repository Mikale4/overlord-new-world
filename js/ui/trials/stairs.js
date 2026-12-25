// The back stairs: the last test of Crispin Knock, who teaches the Poltergeist (rules: sim/puzzles.js Stairs; frame:
// frame.js; #398). His own dream: a flight of steps in the dark, three to a row and one of them real, a lamp that shows
// the way down and goes out, and a tray of eleven glasses that floats along before you.
import { THREE } from '../../render/trialstage.js';
import { prop } from '../../render/trialprops.js';
import { humanoid, randomLook, playAction } from '../../render/models.js';
import { hash2, clamp } from '../../core/math.js';
import { el } from '../dom.js';
import { icon } from '../icons.js';
import { Screen } from './screen.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CX = 1.2, DZ = 1.12, DY = 0.36, PAD = 0.32; // between columns, between rows, down a row, more before a landing
const NOTE = [392, 523, 659]; // a sound to each column: left, middle, right
const flat = (w, d, col, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; return m; };
// a soft round light, brightest in the middle
let SOFT = null;
const halo = (col) => {
  if (!SOFT) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#ffffff88'); g.addColorStop(0.6, '#ffffff22'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); SOFT = new THREE.CanvasTexture(c); }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
};
// where the glasses stand on the tray
const SET = [[-0.42, -0.1], [-0.42, 0.12], [-0.25, -0.22], [-0.23, 0.02], [-0.2, 0.25], [0, -0.13], [0, 0.13], [0.2, -0.24], [0.23, 0.02], [0.21, 0.25], [0.41, 0]];

class StairsScreen extends Screen {
  set() { return { set: 'void', light: 'dream', home: null, field: { x0: -4, x1: 4, z0: -4, z1: 30 } }; }
  how() {
    const R = this.R;
    return [['sun', 'Three steps in each row, and only one is really there. The lamp shows you the way, then it goes out.'],
      ['boot', 'Tap a step in the next row to walk down from memory. The way never moves more than one step to the side.', '<kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd> to walk, <kbd>Space</kbd> for the lamp'],
      ['flask', `You carry ${R.full} glasses. A step that is not there costs you one, and so does asking for the lamp again.`],
      ['check', `${R.flights.length} flights. Reach the bottom with ${R.need} glasses or more. There is no clock.`]];
  }
  // a step's place: row -1 is the landing at the top of flight f, row n the one at its foot
  spot(f, row, col = 1) { const F = this.F[f], n = this.R.flights[f].length; return V((col - 1) * CX, F.y - (row + 1) * DY, F.z + (row < 0 ? 0 : (row + 1) * DZ + PAD + (row >= n ? PAD : 0))); }
  dress() {
    const R = this.R; let y = 0, z = 0;
    this.F = R.flights.map((p) => { const F = { y, z }; y -= (p.length + 1) * DY; z += (p.length + 1) * DZ + PAD * 2; return F; });
    this.end = V(0, y, z);
    this.flight = R.flights.map((p, f) => {
      const g = new THREE.Group(), steps = [];
      const land = (at) => { const a = prop('landing'); a.position.copy(at); g.add(a); for (const s of [-1, 1]) { const q = prop('newel'); q.position.set(s * 1.82, at.y, at.z); g.add(q); } };
      if (!f) land(this.spot(0, -1)); land(this.spot(f, p.length));
      for (let r = 0; r < p.length; r++) for (let c = 0; c < 3; c++) { const at = this.spot(f, r, c), o = prop('tread'), l = flat(1, 0.92, 0xffc860, 0); o.position.copy(at); l.position.set(at.x, at.y + 0.075, at.z); g.add(o, l); steps.push({ r, c, o, l, at, a: 0, to: 0, fall: 0 }); }
      this.stage.add(g); g.visible = f === 0; return { g, steps };
    });
    // which steps you may tap now
    this.hints = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 32), new THREE.MeshBasicMaterial({ color: 0xd8c8ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; this.stage.add(m); return m; });
    // you, the butler at your shoulder, whoever has the lamp, and the table at the very bottom
    this.me = this.you({ weapon: 'none', offWeapon: null, shield: false }, 0, 0, 0); this.pos = this.spot(0, -1); this.to = [];
    this.them = this.mentor(-1.25, -0.25, 0.35);
    this.boy = this.stage.actor(this.sized(humanoid({ ...randomLook('julian', 'human', { sex: 'm', hair: 0xc9c9d2, shirt: 0x3a3450, pants: 0x2a2638, cape: 0x2c2446 }), weapon: 'none', offWeapon: null, shield: false }), 1.8), 0, 0, Math.PI);
    this.lamp = this.stage.add(prop('lantern', undefined, { scale: 0.62 })); this.shine = this.stage.add(halo(0xffb850));
    this.pool = this.stage.add(flat(3.8, 1.6, 0xffb850, 0)); this.up = 0;
    this.table = this.stage.add(prop('sidetable'), 0, this.end.y, this.end.z + 0.25); this.table.visible = false;
    this.tray = this.stage.add(new THREE.Group()); this.tray.scale.setScalar(0.74); this.tray.add(prop('tray')); this.cups = SET.map(([x, z]) => { const c = prop('goblet', undefined, { scale: 0.42 }); c.position.set(x, 0.06, z); this.tray.add(c); return c; }); this.drops = []; this.tilt = 0;
    // what goes round in the dark
    this.sky = this.stage.add(new THREE.Group());
    this.drift = Array.from({ length: 26 }, (_, i) => { const h = (k) => hash2(i, k, 17), kind = ['door', 'plate', 'goblet', 'newel', 'plate'][i % 5], o = new THREE.Group(), m = prop(kind, kind === 'plate' ? [0xc8382c, 0x2f6ae0, 0x8a6ac0][i % 3] : undefined); if (kind === 'plate') m.scale.setScalar(0.8); o.add(m); this.sky.add(o); return { o, x: (i % 2 ? 1 : -1) * (3.1 + h(1) * 5.5), y: -6 + h(2) * 7, z: -6 + h(3) * 9, s: 0.2 + h(4) * 0.5, p: h(5) * 6.28 }; });
    this.at = -1; this.place(0);
  }
  pads(node) {
    const b = el('button', 'tr-pad wide two'); b.innerHTML = `${icon('sun')}<span>Show me again<small>costs a glass</small></span>`; b.dataset.lamp = ''; node.appendChild(b); this.btn = b;
    this.f.press(b, () => this.ask());
  }
  ask() { if (this.to.length) return; if (this.R.lamp()) this.sfx('page'); }
  // the flight you are on, all of it, from in front and above
  fit(time = 0.4) {
    const f = this.R.f, a = this.spot(f, -1), b = this.spot(f, this.R.flights[f].length), w = 2.2;
    this.stage.view({ dir: [0, this.f.wide ? 1.02 : 1.25, 1], pts: [[-w, a.y + 1.9, a.z - 0.7], [w, a.y + 1.9, a.z - 0.7], [-w, a.y, a.z], [w, a.y, a.z], [-w, b.y, b.z + 0.8], [w, b.y, b.z + 0.8]], rect: this.f.free(), fov: 40, pad: 0.02, time });
  }
  bar() { const R = this.R, all = R.flights.reduce((n, p) => n + p.length, 0), done = R.flights.slice(0, R.f).reduce((n, p) => n + p.length, 0) + R.i; return { k: done / all, cls: 'good' }; }
  // onto a step: the one of the next row nearest to the finger
  tap(x, y) {
    const R = this.R; if (R.phase !== 'walk') { if (R.phase === 'show') this.f.say('Wait until the lamp goes out.', 1.4); return; }
    const q = [0, 1, 2].map((c) => { const s = this.spot(R.f, R.i, c), p = this.stage.px(s.x, s.y, s.z), e = this.stage.px(s.x + CX / 2, s.y, s.z); return { c, d: Math.hypot(p.x - x, (p.y - y) * 0.9), w: Math.abs(e.x - p.x) }; }).sort((a, b) => a.d - b.d)[0];
    if (q.d > q.w * 1.5) { this.f.say('One row at a time: the ringed steps are the next.', 1.8); return; }
    this.walk(q.c);
  }
  key(k) {
    const R = this.R, c = k === 'ArrowLeft' || k === 'a' ? -1 : k === 'ArrowRight' || k === 'd' ? 1 : k === 'ArrowDown' || k === 's' ? 0 : null;
    if (k === ' ' || k === 'l') return this.ask();
    if (c != null && R.phase === 'walk' && R.col + c >= 0 && R.col + c <= 2) this.walk(R.col + c);
  }
  walk(c) {
    const r = this.R.tread(c);
    if (r === 'far') this.f.say('That is too far to step. One to the side at the most.', 1.8); else if (r === 'gone') this.f.say('That one is not there. You have tried it.', 1.6);
  }
  tick() {
    const R = this.R;
    this.f.stat('g', `glasses (${R.need} needed)`, R.glasses, R.glasses <= R.need ? 'bad' : R.glasses <= R.need + 2 ? 'warn' : ''); this.f.stat('f', 'flight', `${R.f + 1} of ${R.flights.length}`);
    this.btn.disabled = R.phase !== 'walk' || R.glasses <= R.need;
  }
  // everything to its place for this flight
  place(f) {
    this.at = f; const n = this.R.flights[f].length, b = this.spot(f, n), last = f === this.R.flights.length - 1; this.flight.forEach((q, i) => { q.g.visible = i === f || i === f - 1; if (i < f) for (const s of q.steps) s.o.visible = s.l.visible = false; }); // (what you have walked down is gone behind you: only its landing is left)
    this.boy.m.position.set(last ? 1.35 : 1.3, b.y, b.z + 0.1); this.boy.m.rotation.y = -Math.PI * 0.64; this.pool.position.set(0, b.y + 0.02, b.z); this.table.visible = last; this.sky.position.set(0, (this.F[f].y + b.y) / 2, (this.F[f].z + b.z) / 2);
    const a = this.spot(f, -1); this.them.m.position.set(-1.25, a.y, a.z - 0.25);
  }
  after(dt) {
    const R = this.R, t = this.stage.t, play = this.f.phase === 'play', m = this.me.m;
    // the steps: alight, dark, walked on, or falling away
    for (const q of this.flight) if (q.g.visible) for (const s of q.steps) { s.a += (s.to - s.a) * Math.min(1, dt * 9); s.l.material.opacity = s.a * (0.85 + Math.sin(t * 5 + s.r) * 0.08); if (s.fall) { s.fall += dt; s.o.position.y = s.at.y - s.fall * s.fall * 6; s.o.rotation.set(s.fall * 1.6, 0, (s.c - 1 || 0.6) * s.fall * 1.4); if (s.fall > 1.6) s.o.visible = false; } }
    this.hints.forEach((h, c) => { const on = play && R.phase === 'walk' && !this.to.length && !(R.i && Math.abs(c - R.col) > 1) && !R.gone.has(R.i + ':' + c); if (on) { const s = this.spot(R.f, R.i, c); h.position.set(s.x, s.y + 0.09, s.z); } h.material.opacity += ((on ? 0.5 + Math.sin(t * 4) * 0.2 : 0) - h.material.opacity) * Math.min(1, dt * 12); });
    // you, step by step
    const to = this.to[0]; let moving = false;
    if (to) { to.t += dt * (1 + (this.to.length - 1) * 0.8) / to.d; to.from ||= this.pos.clone(); const k = clamp(to.t, 0, 1); this.pos.lerpVectors(to.from, to.p, k); this.pos.y += Math.sin(k * Math.PI) * 0.16; moving = true; if (k >= 1) { this.pos.copy(to.p); this.to.shift(); to.then?.(); } }
    m.position.copy(this.pos); m.rotation.y = 0; this.me.state = moving ? 'walk' : 'idle';
    // the tray before you, or on the table
    const G = this.tray, h = Math.min(2.1, m.userData.height || 1.7); this.tilt *= Math.max(0, 1 - dt * 3.2);
    if (this.down) { this.down.t = Math.min(1, this.down.t + dt * 1.3); const k = this.down.t; G.position.lerpVectors(this.down.from, this.down.to, k * k * (3 - 2 * k)); } else G.position.set(this.pos.x, this.pos.y + h * 0.36 + Math.sin(t * 2.2) * 0.02, this.pos.z + 0.44);
    G.rotation.set(Math.sin(t * 17) * this.tilt * 0.25, 0, Math.sin(t * 13) * this.tilt + (this.spill || 0));
    for (const d of this.drops) { d.t += dt; d.v.y -= 9 * dt; d.o.position.addScaledVector(d.v, dt); d.o.rotation.x += dt * 7; d.o.rotation.z += dt * 5; if (d.t > 0.55 && !d.hit) { d.hit = 1; this.sfx('shatter'); this.fx.burst(d.o.position.clone(), 18, { col: [0xffffff, 0xbfe4f6, 0x8ac0e8], speed: 2.6, g: 7, life: 0.7, size: 0.08, size1: 0.02 }); d.o.visible = false; } }
    this.drops = this.drops.filter((d) => { if (d.t < 1) return true; this.stage.world.remove(d.o); return false; });
    // the lamp: held up while it shows the way
    this.up += ((R.phase === 'show' || this.f.phase === 'card' || R.over?.pass ? 1 : 0) - this.up) * Math.min(1, dt * 5); const L = this.boy.m.position; this.lamp.position.set(L.x - 0.42, L.y + 0.75 + this.up * 0.95, L.z - 0.1); this.shine.position.copy(this.lamp.position).add(V(0, 0.18, 0.1)); this.shine.scale.setScalar(1.1 + this.up * (3.4 + Math.sin(t * 9) * 0.12)); this.shine.material.opacity = 0.25 + this.up * 0.6; this.pool.material.opacity = 0.05 + this.up * 0.2;
    for (const d of this.drift) { d.o.position.set(d.x + Math.sin(t * d.s * 0.5 + d.p) * 0.6, d.y + Math.sin(t * d.s + d.p) * 0.5, d.z + Math.cos(t * d.s * 0.4 + d.p) * 0.6); d.o.rotation.set(Math.sin(t * d.s * 0.7 + d.p) * 0.5, t * d.s * 0.6 + d.p, Math.cos(t * d.s * 0.6) * 0.4); }
  }
  steps(row, col) { return this.flight[this.R.f].steps.find((s) => s.r === row && s.c === col); }
  on = {
    show: (e) => { if (this.at !== e.f) { this.place(e.f); this.fit(0.7); } for (const s of this.flight[e.f].steps) s.to = 0; this.f.say(e.f === this.R.flights.length - 1 && this.R.i === 0 ? 'The last flight. This is where it always goes wrong. Watch the lamp.' : 'Watch the lamp.', 1.8); },
    lit: (e) => { const s = this.steps(e.row, e.col); s.to = 0.95; this.tone({ f: NOTE[e.col], type: 'triangle', d: 0.24, g: 0.09 }); this.fx.burst(V(s.at.x, s.at.y + 0.15, s.at.z), 7, { col: [0xffe8a0, 0xffc860], speed: 0.7, up: 1.1, g: -0.4, life: 0.8, size: 0.07 }); },
    dark: () => { for (const s of this.flight[this.R.f].steps) s.to = s.r < this.R.i && this.R.path[s.r] === s.c ? 0.4 : 0; this.tone({ f: 196, type: 'sine', d: 0.3, g: 0.08 }); this.f.say('Now you.', 1.1); },
    step: (e) => { const s = this.steps(e.row, e.col); this.to.push({ p: s.at.clone(), t: 0, d: 0.26, then: () => { s.to = 0.4; this.sfx('step'); } }); this.tone({ f: NOTE[e.col], type: 'triangle', d: 0.16, g: 0.06 }); },
    creak: (e) => { const s = this.steps(e.row, e.col), home = (this.to[this.to.length - 1]?.p || this.pos).clone(), lean = home.clone().lerp(s.at, 0.4); s.fall = 0.01; s.to = 0; this.to.push({ p: lean, t: 0, d: 0.16 }, { p: home, t: 0, d: 0.24 }); this.tilt = 0.5; this.stage.shake(0.16, 0.25); this.f.hurt(); this.sfx('error'); this.f.pop(s.at.x, s.at.y + 0.5, s.at.z, 'Not there!', 'bad'); },
    glass: () => { const c = this.cups.pop(); if (!c) return; const p = V(0, 0, 0); c.getWorldPosition(p); p.x -= 0.5; p.z -= 0.5; this.tray.remove(c); this.stage.add(c, p.x, p.y, p.z); this.drops.push({ o: c, t: 0, v: V((this.cups.length % 2 ? 1 : -1) * 1.1, 1.4, 1.2) }); this.tilt = Math.max(this.tilt, 0.25); this.f.pop(p.x, p.y + 0.4, p.z, '-1 glass', 'bad'); },
    landing: (e) => { const b = this.spot(e.f, this.R.flights[e.f].length); this.to.push({ p: b.clone(), t: 0, d: 0.4 }); this.sfx('quest'); this.f.say('A landing. He has gone on ahead with the lamp.', 1.6); },
  };
  ended(ok) {
    if (ok) { const b = this.spot(this.R.f, this.R.path.length); b.z -= 0.45; this.to.push({ p: b, t: 0, d: 0.45, then: () => { this.down = { from: this.tray.position.clone(), to: this.end.clone().add(V(0, 0.95, 0.25)), t: 0 }; playAction(this.me.m, 'cheer', 1.4); playAction(this.boy.m, 'cheer', 1.4); this.sfx('coin'); } }); } else {
      this.spill = 0.7; while (this.cups.length) this.on.glass(); playAction(this.me.m, 'stagger', 1.2); this.stage.shake(0.3, 0.4);
    }
  }
}
export const STAIRS = { stairs: StairsScreen };
