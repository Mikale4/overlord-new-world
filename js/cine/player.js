// The cinematic player: a compiled scene (js/cine/compile.js) played out in the voxel world with the game's own
// models (render/models.js presets, or a person of the save by '@id'), its animations, its battle effects
// (render/vfx.js), its sounds and its blocks. It owns its actors (they are not the world's people), its camera
// (unless it plays `live`, while you watch from where you stand), its words on screen and its effects, and it can
// be scrubbed: seek(t) puts the scene exactly as it is t seconds in, because the timeline is fixed and every step
// says what it does at any moment of itself (start, tick(k), end).
//
// What each step type does on screen is in RUNTIME, by type: { start(P, s, quick), tick(P, s, k, quick), end(P, s,
// quick) }. quick: fast-forwarding (a seek, a skip) - set the state, show nothing in passing. registerRuntime adds
// a new type (with format.js registerStep for its parameters) without touching the player.
import { THREE } from '../render/renderer.js';
import { presetModel, animate, playAction, chantKind, flash, setGlow, disposeModel } from '../render/models.js';
import { technique } from './techniques.js';
import { isGate, setGate, throughGate, leaveGate, beyondGate } from '../render/hellgate.js';
import { VFX } from '../render/vfx.js';
import { Forms } from '../render/forms.js';
import { kindle } from '../render/kindle.js';
import { shotOf, take, mouth, fire } from '../render/shots.js';
import { isGun } from '../data/guns.js';
import { ABILITIES } from '../data/abilities.js';
import { EL, lookOf } from '../data/spellooks.js';
import { WARP, warpShape, warpOutFx, warpInFx } from '../render/warp.js';
import { modelForNPC } from '../game/entities.js';
import { destroyCells, buildCells, applyCells, undoCells, blockColor } from './terrain.js';
import { toColor } from './compile.js';

export const RUNTIME = {};
export function registerRuntime(type, impl) { RUNTIME[type] = impl; return impl; }

const ease = (k) => k * k * (3 - 2 * k);
const lerpAngle = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

let styled = false;
function style() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.cn { position: fixed; inset: 0; z-index: 60; pointer-events: none; font-family: var(--font, serif); }
.cn-dim { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, rgba(10, 4, 20, 0.1) 0%, rgba(6, 2, 12, 0.7) 60%, rgba(0, 0, 0, 0.95) 100%); opacity: 0; }
.cn-flash { position: absolute; inset: 0; opacity: 0; mix-blend-mode: screen; }
.cn-fade { position: absolute; inset: 0; background: #000; opacity: 0; }
.cn-bar { position: absolute; left: 0; right: 0; background: #000; transition: height 0.8s ease; height: 0; }
.cn-bar.top { top: 0; } .cn-bar.bot { bottom: 0; }
.cn.on:not(.live) .cn-bar.top { height: 10vh; } .cn.on:not(.live) .cn-bar.bot { height: max(18vh, 92px); }
.cn-cap { position: absolute; left: 0; right: 0; bottom: 0; height: max(18vh, 92px); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 6px max(18px, 7vw); text-align: center; pointer-events: auto; cursor: pointer; }
.cn.live .cn-cap { height: auto; bottom: 7vh; pointer-events: none; }
.cn.live .cn-cap.show { background: rgba(8, 6, 4, 0.62); padding: 8px 18px; left: 10vw; right: 10vw; border-radius: 6px; }
.cn-who { font-size: 13px; color: var(--gold, #d8b46a); letter-spacing: 0.22em; text-transform: uppercase; min-height: 1.2em; opacity: 0; transition: opacity 0.4s; }
.cn-txt { font-size: clamp(14px, 2.1vw, 20px); line-height: 1.45; color: #ece4d4; max-width: 58em; opacity: 0; transition: opacity 0.4s; }
.cn-txt.aside { font-style: italic; color: #b8b0a4; }
.cn-cap.show .cn-who, .cn-cap.show .cn-txt { opacity: 1; }
.cn-title { position: absolute; left: 0; right: 0; top: 38%; text-align: center; opacity: 0; transition: opacity 0.9s; }
.cn-title.show { opacity: 1; }
.cn-title b { display: block; font-size: clamp(22px, 4.4vw, 46px); color: #f0e2c0; letter-spacing: 0.12em; font-weight: normal; text-shadow: 0 2px 18px #000; }
.cn-title i { display: block; margin-top: 8px; font-size: clamp(12px, 1.8vw, 17px); color: #b8a888; letter-spacing: 0.3em; text-transform: uppercase; font-style: normal; text-shadow: 0 1px 8px #000; }
.cn-spell { position: absolute; left: 0; right: 0; top: calc(10vh + 14px); text-align: center; font-size: clamp(16px, 2.6vw, 26px); color: #fff; letter-spacing: 0.08em; opacity: 0; transition: opacity 0.25s; text-shadow: 0 0 10px var(--spell, #7ab0ff), 0 0 22px var(--spell, #7ab0ff), 0 2px 4px #000; }
.cn.live .cn-spell { top: 14vh; }
.cn-spell.show { opacity: 1; }
.cn-float { position: absolute; left: 0; top: 0; font: bold 17px var(--ui, sans-serif); color: #fff; text-shadow: 0 1px 3px #000, 0 0 6px #000; white-space: nowrap; will-change: transform; }
.cn-float.crit { font-size: 23px; color: #ffd860; }
.cn-float.heal { color: #8affa0; }
.cn-float.react { font-size: 13px; color: #d8d0c0; font-style: italic; }
.cn-skip { position: absolute; right: max(14px, env(safe-area-inset-right)); top: 5vh; transform: translateY(-50%); background: none; border: 1px solid #4a3d2c; color: #b8a888; font: 13px var(--ui, sans-serif); padding: 5px 12px; border-radius: 4px; cursor: pointer; pointer-events: auto; opacity: 0; transition: opacity 1s; }
.cn.on:not(.live):not(.preview) .cn-skip { opacity: 0.85; }
.cn.preview .cn-skip, .cn.live .cn-skip { display: none; }
`;
  document.head.appendChild(s);
}

// one-shot casting animations by kind of spell (game/battleview.js castAnim)
const castAnim = (L) => (L?.school === 'martial' ? 'cheer' : L?.school === 'divine' ? 'raise' : L?.school === 'nature' || L?.dtype === 'negative' ? 'sweep' : 'channel');

export class CinemaPlayer {
  // c: a compiled scene. o: { world, live (you keep your camera), preview (the stage: no skipping, stops at the
  //   end), persist (blocks it changes are kept and saved), observer: { x, y, z } (where you watch from),
  //   onEnd({ skipped, vars }), onStep(s) }
  constructor(g, c, o = {}) {
    this.g = g;
    // Runtime steps keep progress flags. The compiled scene can be reused by the stage or a later observer.
    this.c = { ...c, steps: c.steps.map((step) => ({ ...step })) };
    this.o = o;
    this.world = o.world || g.world;
    this.origin = c.origin || { x: 0, z: 0 };
    this.persist = !!o.persist; this.live = !!o.live; this.preview = !!o.preview;
    this.speed = 1; this.paused = false; this.done = false;
    this.vfx = new VFX(g.r.scene);
    this.journal = [];
    this.actors = {};
    this.eye = V(); this.look = V(); this.fov = 50;
    this.floats = [];
    // (an origin with a height of its own: under a roof of rock, say, and not on top of it)
    this.baseY = (this.origin.y != null ? this.world.surfaceY(Math.floor(this.origin.x), Math.floor(this.origin.z), this.origin.y, 4, 4) : null) ?? this.world.surfaceY(Math.floor(this.origin.x), Math.floor(this.origin.z)) ?? 30;
    this.dom();
    this.reset();
  }
  // ---------------------------------------------------------------------------------------------- the stage set
  reset() {
    for (const a of Object.values(this.actors)) this.dropModel(a);
    this.actors = {};
    this.vfx.clear();
    if (!this.persist) undoCells(this.world, this.journal); else this.journal.length = 0;
    this.T = 0; this.first = 0;
    this.st = new Uint8Array(this.c.steps.length);
    this.vars = { ...this.c.vars };
    this.light = 1; this.lightFrom = 1; this.fade = 0; this.fadeFrom = 0; this.flash = 0; this.flashCol = '#ffffff'; this.shake = 0;
    this.mood = null; this.env = this.c.env ? { ...this.c.env } : null;
    this.shot = null; this.shotFrom = null; this.terrainV = 0; this.gates = {};
    this.caption(null); this.titleCard(null);
    for (const f of this.floats) f.el.remove();
    this.floats = [];
    for (const [k, spec] of Object.entries(this.c.actors)) if (!spec.hidden) this.addActor(k, spec, spec.at, spec.yaw);
    this.cameraNow(0, true);
  }
  makeModel(id, look, seed) {
    if (id && id[0] === '@') {
      const n = this.g.S?.npcs?.[id.slice(1)];
      if (n) return modelForNPC(look ? { ...n, look: { ...(n.look || {}), ...look } } : n);
      id = 'adventurer';
    }
    return presetModel(id, { seed: String(seed || id), look: look || undefined });
  }
  addActor(k, spec, at, yaw = 0) {
    const old = this.actors[k];
    if (old) { old.hidden = false; old.model.visible = true; if (at) { old.x = at.x; old.z = at.z; old.dy = at.dy || 0; } return old; }
    const model = this.makeModel(spec.model, spec.look, spec.seed);
    const base = model.scale.x;
    model.scale.setScalar(base * (spec.scale || 1));
    this.g.r.scene.add(model);
    const a = { key: k, spec, model, modelId: spec.model, look: spec.look ? { ...spec.look } : null, base, scale: spec.scale || 1, x: at?.x ?? 0, z: at?.z ?? 0, dy: at?.dy || 0, yaw, state: spec.state || 'idle', pose: spec.state || 'idle', hidden: false, mv: null, aura: null, auraCols: [], auraT: 0, gy: null, gk: '' , name: spec.name || spec.model };
    if (spec.color != null) { const c = new THREE.Color(toColor(spec.color)); setGlow(model, c.r * 0.35, c.g * 0.35, c.b * 0.35); }
    this.actors[k] = a;
    this.place(a);
    this.passGates(k);
    return a;
  }
  // the gates now open (the step `gate`), and who can be half way in each: also somebody who only comes into the scene later
  passGates(k) { for (const [gk, keys] of Object.entries(this.gates || {})) { const G = this.actors[gk]?.model; if (keys.includes(k) && this.actors[k] && isGate(G)) throughGate(G, this.actors[k].model); } }
  dropModel(a) { this.g.r.scene.remove(a.model); disposeModel(a.model); }
  swapModel(a, id, look) {
    const m = this.makeModel(id, look, a.spec.seed);
    const base = m.scale.x;
    this.dropModel(a);
    a.model = m; a.modelId = id; a.look = look ? { ...look } : null; a.base = base;
    m.scale.setScalar(base * a.scale);
    m.visible = !a.hidden;
    this.g.r.scene.add(m);
    this.place(a);
  }
  // the ground under a point of the scene (world coordinates), remembered until the blocks change
  groundAt(wx, wz, near) {
    const y = this.world.surfaceY(Math.floor(wx), Math.floor(wz), near ?? this.baseY, 8, 16);
    return y ?? this.world.surfaceY(Math.floor(wx), Math.floor(wz)) ?? this.baseY;
  }
  place(a) {
    const wx = this.origin.x + a.x, wz = this.origin.z + a.z, key = `${Math.floor(wx)},${Math.floor(wz)},${this.terrainV}`;
    if (a.gk !== key) { a.gy = this.groundAt(wx, wz, a.gy ?? this.baseY); a.gk = key; }
    a.model.position.set(wx, a.gy + a.dy, wz);
    a.model.rotation.y = a.yaw;
    a.model.visible = !a.hidden;
  }
  // world points
  wp(p, up = 0) {
    if (!p) return V(this.origin.x, this.baseY + up, this.origin.z);
    if (p.key && this.actors[p.key] && !this.actors[p.key].hidden) return this.chest(this.actors[p.key]).add(V(0, up - 0.9, 0));
    const wx = this.origin.x + p.x, wz = this.origin.z + p.z;
    return V(wx, this.groundAt(wx, wz) + (p.dy || 0) + up, wz);
  }
  feet(a) { return V(a.model.position.x, a.model.position.y, a.model.position.z); }
  height(a) { return (a.model.userData.height || 1.8) * (a.model.scale.x / (a.base || 1)); }
  chest(a) { return this.feet(a).add(V(0, this.height(a) * 0.55, 0)); }
  head(a) { return this.feet(a).add(V(0, this.height(a) * 0.88, 0)); }
  hand(a) { const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)); return this.chest(a).addScaledVector(f, 0.45); }
  // a point to aim at: an actor's chest, or a place a little above the ground
  aim(p) {
    if (p?.key && this.actors[p.key] && !this.actors[p.key].hidden) return this.chest(this.actors[p.key]);
    return this.wp(p, 0.9);
  }
  sfx(name, o) { try { this.g.sfx?.(name, o || {}); } catch { /* no sound */ } }
  // ---------------------------------------------------------------------------------------------- the clock
  update(dt) {
    if (this.done) return;
    const inp = this.g.input;
    if (!this.preview && !this.live) {
      if (inp?.was?.('Escape')) { inp.pressed?.delete('Escape'); return this.skip(); }
      if (inp?.was?.(' ') || inp?.was?.('Enter')) this.advance();
    }
    const d = this.paused ? 0 : dt * this.speed;
    this.T = Math.min(this.c.length, this.T + d);
    this.process(this.T, false);
    this.animateActors(d);
    this.vfx.update(d, this.T);
    this.cameraNow(dt, false);
    this.overlay(dt);
    if (this.T >= this.c.length) { if (this.preview) this.paused = true; else this.finish(false); }
  }
  process(T, quick) {
    this.T = T;
    const S = this.c.steps;
    while (this.first < S.length && this.st[this.first] === 2) this.first++;
    for (let i = this.first; i < S.length; i++) {
      const s = S[i];
      if (s.t0 > T) break;
      const R = RUNTIME[s.do];
      if (this.st[i] === 0) { this.st[i] = 1; R?.start?.(this, s, quick); this.o.onStep?.(s); }
      if (this.st[i] === 1) {
        const k = s.dur > 0 ? Math.min(1, (T - s.t0) / s.dur) : 1;
        R?.tick?.(this, s, k, quick);
        if (T >= s.t0 + s.dur) { this.st[i] = 2; R?.end?.(this, s, quick); }
      }
    }
  }
  // put the scene as it is at t (the stage's scrubbing)
  seek(t) {
    t = Math.max(0, Math.min(this.c.length, t));
    if (t < this.T) this.reset();
    this.process(t, true);
    for (const a of Object.values(this.actors)) this.place(a);
    this.cameraNow(0, true);
    this.overlay(0);
  }
  // Space: on past the words now showing
  advance() {
    const S = this.c.steps;
    let end = null;
    for (let i = this.first; i < S.length && S[i].t0 <= this.T; i++) if (this.st[i] === 1 && (S[i].do === 'say' || S[i].do === 'narrate' || S[i].do === 'title')) end = Math.max(end ?? 0, S[i].t0 + S[i].dur);
    if (end != null && end - this.T > 0.3) { this.process(end, true); this.onAdvance?.(end); }
  }
  skip() { if (this.done) return; this.process(this.c.length, true); this.finish(true); }
  finish(skipped) {
    if (this.done) return;
    this.done = true;
    this.dispose(true);
    this.o.onEnd?.({ skipped, vars: this.vars });
  }
  // keepBlocks: a finished world event keeps what it did to the ground
  dispose(keepBlocks = this.persist) {
    for (const a of Object.values(this.actors)) this.dropModel(a);
    this.actors = {};
    this.vfx.dispose();
    if (!keepBlocks) undoCells(this.world, this.journal);
    this.g.r.flash = 0;
    if (this.el) { const el = this.el; el.classList.remove('on'); setTimeout(() => el.remove(), 700); this.el = null; }
  }
  // ---------------------------------------------------------------------------------------------- actors
  animateActors(dt) {
    for (const a of Object.values(this.actors)) {
      if (a.hidden) { a.model.visible = false; continue; }
      if (a.slide) {
        a.slide.t += dt; const k = Math.min(1, a.slide.t / a.slide.dur);
        a.x = a.slide.from.x + (a.slide.to.x - a.slide.from.x) * ease(k); a.z = a.slide.from.z + (a.slide.to.z - a.slide.from.z) * ease(k);
        if (k >= 1) a.slide = null;
      }
      this.place(a);
      if (a.lunge) { const f = a.lunge; a.model.position.x += Math.sin(a.yaw) * f; a.model.position.z += Math.cos(a.yaw) * f; }
      animate(a.model, dt, a.moving && a.dy <= 0.05 ? (a.run ? 'run' : 'walk') : a.state);
      // an aura: sparks rising round them in its colours, and a ring on the ground now and then
      const cols = a.aura ? [a.aura.color, ...a.auraCols] : a.auraCols;
      if (cols.length && dt > 0) {
        a.auraT -= dt;
        if (a.auraT <= 0) {
          a.auraT = 0.07;
          const p = this.feet(a), r = (a.aura?.size || 0.7) * (a.model.scale.x / (a.base || 1));
          for (let i = 0; i < 2; i++) { const ang = Math.random() * 6.28, rr = rnd(0.2, r); this.vfx.p({ x: p.x + Math.cos(ang) * rr, y: p.y + rnd(0, 0.4), z: p.z + Math.sin(ang) * rr, vy: rnd(0.8, 1.8), g: 0, drag: 0.6, life: rnd(0.6, 1), size: 0.07, size1: 0.01, col: cols[(Math.random() * cols.length) | 0] }); }
          if (Math.random() < 0.08) this.vfx.ring(p, 0.2, r + 0.5, cols[0], 0.7, { a: 0.5 });
        }
      }
    }
  }
  // ---------------------------------------------------------------------------------------------- the camera
  // A shot's eye and look at a moment (tl: seconds into the shot). See format.js SHOTS and docs/CINEMATICS.md.
  shotPose(s, tl) {
    const vis = (keys) => keys.map((k) => this.actors[k]).filter((a) => a && !a.hidden);
    const on = s?.on == null ? [] : [].concat(s.on);
    let subj = vis(on);
    if (!subj.length) subj = vis(Object.keys(this.actors));
    const centre = subj.length ? subj.reduce((c, a) => c.add(this.chest(a)), V()).multiplyScalar(1 / subj.length) : this.wp(null, 1.2);
    const spread = subj.reduce((m, a) => Math.max(m, Math.hypot(a.model.position.x - centre.x, a.model.position.z - centre.z)), 0);
    const deg = (d) => (d * Math.PI) / 180;
    const dir = (ang) => V(Math.sin(ang), 0, Math.cos(ang));
    const sh = s?.shot || (s?.eye ? 'fixed' : 'wide');
    const ly = s?.lookY ?? 0;
    const a0 = subj[0];
    let eye, look;
    if (sh === 'fixed') {
      eye = this.wp(s.eye, s.eye?.dy ? 0 : 1.7); look = s.look ? this.aim(s.look) : centre.clone();
      if (s.to) {
        const k = ease(Math.min(1, tl / Math.max(0.01, s.dur || 3)));
        if (s.to.eye) eye.lerp(this.wp(s.to.eye, s.to.eye.dy ? 0 : 1.7), k);
        if (s.to.look) look.lerp(this.aim(s.to.look), k);
      }
    } else if (sh === 'close' || sh === 'low') {
      const a = a0, low = sh === 'low';
      if (!a) return this.shotPose({ shot: 'wide' }, tl);
      const ang = a.yaw + deg(s.angle ?? (low ? 15 : 28)), d = s.dist ?? (low ? 3.4 : 2.5);
      const h = this.head(a);
      eye = this.feet(a).addScaledVector(dir(ang), d).add(V(0, low ? 0.35 : this.height(a) * 0.82 + (s.height ?? 0), 0));
      look = low ? h.add(V(0, 0.3, 0)) : h.add(V(0, -0.12, 0));
    } else if (sh === 'over') {
      const A = this.actors[s.from], B = subj.find((x) => x !== A) || subj[0];
      if (!A || !B) return this.shotPose({ shot: 'wide' }, tl);
      const d = this.feet(A).sub(this.feet(B)).setY(0).normalize(), right = V(d.z, 0, -d.x);
      eye = this.head(A).addScaledVector(d, s.dist ?? 1.7).addScaledVector(right, 0.7).add(V(0, 0.25 + (s.height ?? 0), 0));
      look = this.chest(B);
    } else if (sh === 'track') {
      const a = a0; if (!a) return this.shotPose({ shot: 'wide' }, tl);
      const ang = a.yaw + Math.PI + deg(s.angle ?? 0), d = s.dist ?? 4.5;
      eye = this.feet(a).addScaledVector(dir(ang), d).add(V(0, s.height ?? 2.2, 0));
      look = this.feet(a).addScaledVector(dir(a.yaw), 3).add(V(0, 1.3, 0));
    } else if (sh === 'orbit') {
      const ang = deg((s.angle ?? 0) + (s.speed ?? 18) * tl), d = s.dist ?? spread * 1.5 + 6;
      eye = centre.clone().addScaledVector(dir(ang), d).add(V(0, s.height ?? 3, 0)); look = centre.clone();
    } else if (sh === 'top') {
      eye = centre.clone().add(V(0.01, s.height ?? 18, 0.5)); look = centre.clone();
    } else if (sh === 'observer' && this.o.observer) {
      eye = V(this.o.observer.x, this.o.observer.y + 1.7, this.o.observer.z); look = centre.clone();
    } else { // wide and high
      let ang;
      if (s?.angle != null) ang = deg(s.angle);
      else if (subj.length >= 2) { const p = this.feet(subj[0]), q = this.feet(subj[1]); ang = Math.atan2(q.x - p.x, q.z - p.z) + Math.PI / 2; }
      else ang = (a0?.yaw ?? 0) + deg(30);
      const d = s?.dist ?? spread * 1.6 + 6.5, h = s?.height ?? (sh === 'high' ? d * 1.1 : d * 0.32 + 1.2);
      eye = centre.clone().addScaledVector(dir(ang), d).add(V(0, h, 0)); look = centre.clone();
    }
    look.y += ly;
    return { eye, look, fov: s?.fov ?? 50 };
  }
  cameraNow(dt, snap) {
    if (this.live) return;
    const s = this.shot, tl = s ? this.T - s.t0 : this.T;
    const P = this.freeCam ? this.freePose() : this.shotPose(s, tl);
    if (!this.freeCam && s && s.blend && this.shotFrom && tl < s.blend) {
      const k = ease(Math.max(0, tl / s.blend));
      P.eye = this.shotFrom.eye.clone().lerp(P.eye, k); P.look = this.shotFrom.look.clone().lerp(P.look, k);
    }
    this.eye.copy(P.eye); this.look.copy(P.look); this.fov = P.fov;
    if (this.shake > 0.001 && !snap) {
      const a = this.shake * 0.07, q = this.T * 37;
      this.eye.x += Math.sin(q) * a; this.eye.y += Math.sin(q * 1.3 + 1) * a; this.look.x += Math.sin(q * 0.9 + 2) * a * 0.5;
      this.shake *= Math.exp(-dt * 2.2);
    }
    const cam = this.g.r.camera;
    cam.position.copy(this.eye); cam.lookAt(this.look);
    if (cam.fov !== this.fov) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
  }
  // the stage's free camera (js/cine/stage.js drives it)
  freePose() { const f = this.freeCam; const t = V(f.x, f.y, f.z); return { eye: t.clone().add(V(Math.sin(f.yaw) * Math.cos(f.pitch) * f.dist, Math.sin(f.pitch) * f.dist, Math.cos(f.yaw) * Math.cos(f.pitch) * f.dist)), look: t, fov: 55 }; }
  // ---------------------------------------------------------------------------------------------- the screen
  dom() {
    if (typeof document === 'undefined') return;
    style();
    const el = this.el = document.createElement('div');
    el.className = 'cn' + (this.live ? ' live' : '') + (this.preview ? ' preview' : '');
    el.innerHTML = '<div class="cn-dim"></div><div class="cn-flash"></div><div class="cn-bar top"></div><div class="cn-bar bot"></div><div class="cn-title"><b></b><i></i></div><div class="cn-spell"></div><div class="cn-cap"><div class="cn-who"></div><div class="cn-txt"></div></div><div class="cn-fade"></div><button class="cn-skip">Skip ▸▸</button><div class="cn-floats"></div>';
    document.body.appendChild(el);
    el.querySelector('.cn-skip').addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });
    el.querySelector('.cn-cap').addEventListener('click', () => { if (!this.preview && !this.live) this.advance(); });
    requestAnimationFrame(() => el.classList.add('on'));
  }
  caption(s) {
    if (!this.el) return;
    const cap = this.el.querySelector('.cn-cap'), who = this.el.querySelector('.cn-who'), txt = this.el.querySelector('.cn-txt');
    if (!s) { cap.classList.remove('show'); this.capOwner = null; return; }
    who.textContent = s.who || ''; txt.textContent = s.text || ''; txt.classList.toggle('aside', !!s.aside);
    cap.classList.add('show'); this.capOwner = s.owner;
  }
  titleCard(s) {
    if (!this.el) return;
    const t = this.el.querySelector('.cn-title');
    if (!s) { t.classList.remove('show'); return; }
    t.querySelector('b').textContent = s.text || ''; t.querySelector('i').textContent = s.sub || '';
    t.classList.add('show');
  }
  banner(name, col) {
    if (!this.el || !name) return;
    const b = this.el.querySelector('.cn-spell');
    b.textContent = `〈 ${name} 〉`;
    b.style.setProperty('--spell', '#' + (col ?? 0x7ab0ff).toString(16).padStart(6, '0'));
    b.classList.add('show');
    clearTimeout(this.bannerT);
    this.bannerT = setTimeout(() => b.classList.remove('show'), 1500 / Math.max(0.25, this.speed));
  }
  float(a, text, cls = '') {
    if (!this.el || !a || a.hidden) return;
    const f = document.createElement('div');
    f.className = 'cn-float ' + cls; f.textContent = text;
    this.el.querySelector('.cn-floats').appendChild(f);
    this.floats.push({ el: f, a, t: 0, life: cls === 'crit' ? 1.5 : 1.1, dx: rnd(-16, 16) });
  }
  overlay(dt) {
    if (!this.el) return;
    const E = this.el;
    E.children[0].style.opacity = Math.min(1, (1 - this.light) * 1.3).toFixed(3);
    this.flash = Math.max(0, this.flash - dt * 1.4);
    E.children[1].style.opacity = Math.min(1, this.flash).toFixed(3);
    E.children[1].style.background = `radial-gradient(ellipse at 50% 45%, ${this.flashCol}, transparent 85%)`;
    E.querySelector('.cn-fade').style.opacity = this.fade.toFixed(3);
    const cam = this.g.r.camera, W = innerWidth, Hh = innerHeight;
    this.floats = this.floats.filter((f) => {
      f.t += dt * this.speed;
      if (f.t >= f.life || !f.a.model) { f.el.remove(); return false; }
      const p = this.head(f.a).add(V(0, 0.3 + f.t * 0.7, 0)).project(cam);
      if (p.z > 1) { f.el.style.opacity = 0; return true; }
      f.el.style.transform = `translate(${((p.x + 1) / 2) * W + f.dx - 20}px, ${((1 - p.y) / 2) * Hh}px)`;
      f.el.style.opacity = (1 - (f.t / f.life) ** 2).toFixed(3);
      return true;
    });
  }
  // the blocks
  blocks(cells, persist) {
    const before = applyCells(this.world, cells, this.journal, persist);
    this.terrainV++;
    return before;
  }
}

// =================================================================================================== the steps
const A = (P, k) => P.actors[k];
const R = registerRuntime;
const fxSpawn = (P, a, fx, col, quick) => {
  if (quick || !a || !fx || fx === 'none') return;
  const p = P.feet(a), c = toColor(col, 0x9a7aff);
  if (fx === 'summon') { P.vfx.summon(p, c); P.sfx('summon', {}); }
  else if (fx === 'portal') { P.vfx.ring(p.clone().add(V(0, 1, 0)), 0.2, 1.6, c, 0.9, { a: 0.9 }); P.vfx.disc(p, 1.3, c, 1, { a: 0.5, fadeIn: true }); P.vfx.glow(p.clone().add(V(0, 1, 0)), 2.2, c, 0.8); P.sfx('summon', {}); }
  else if (fx === 'smoke') { P.vfx.burst(p.clone().add(V(0, 0.6, 0)), 26, { col: [0x8a8a90, 0x5a5a60, 0x3a3a40], glow: false, speed: 1.6, up: 1, g: -0.5, drag: 1.8, life: 1, size: 0.2, size1: 0.45 }); P.sfx('vanish', {}); }
  else if (fx === 'flash') { P.vfx.glow(p.clone().add(V(0, 1, 0)), 2.4, c, 0.35, { size1: 3.5 }); P.sfx('vanish', {}); }
  else if (fx === 'rise') { P.vfx.dust(p, 14); P.vfx.burst(p.clone().add(V(0, 0.2, 0)), 16, { col: [0x5a4a3a, 0x3a3028], glow: false, speed: 2, up: 2, g: 8, life: 0.8, size: 0.12, floor: p.y }); P.sfx('summon', {}); }
};
R('spawn', {
  start(P, s, quick) {
    const spec = P.c.actors[s.who] || { model: s.model, look: s.look, seed: s.who, scale: s.scale };
    const a = P.addActor(s.who, spec, s.at, s.yaw ?? 0);
    a.hidden = false; a.yaw = s.yaw ?? a.yaw;
    if (s.at) { a.x = s.at.x; a.z = s.at.z; a.dy = s.at.dy || 0; }
    if (s.state) a.state = a.pose = s.state;
    a.state = a.state === 'dead' ? 'idle' : a.state;
    if (s.fx === 'rise' && !quick) a.dy = -1.8;
    fxSpawn(P, a, s.fx, s.color, quick);
  },
  tick(P, s, k) { const a = A(P, s.who); if (!a) return; if (s.fx === 'rise') a.dy = (s.at?.dy || 0) - 1.8 * (1 - ease(k)); if (s.fx === 'fade') a.model.scale.setScalar(a.base * a.scale * Math.max(0.05, ease(k))); },
  end(P, s) { const a = A(P, s.who); if (!a) return; a.dy = s.at?.dy || 0; a.model.scale.setScalar(a.base * a.scale); },
});
R('remove', {
  start(P, s, quick) { fxSpawn(P, A(P, s.who), s.fx, s.color, quick); },
  tick(P, s, k) { const a = A(P, s.who); if (a && s.fx === 'fade') a.model.scale.setScalar(a.base * a.scale * Math.max(0.05, 1 - k)); },
  end(P, s) { const a = A(P, s.who); if (a) { a.hidden = true; a.model.visible = false; a.aura = null; a.auraCols = []; a.model.scale.setScalar(a.base * a.scale); } },
});
R('move', {
  start(P, s) { const a = A(P, s.who); if (a) { a.moving = !(s.slide || s.knock); a.run = !!s.run; } },
  tick(P, s, k) {
    const a = A(P, s.who); if (!a) return;
    // along the path by distance
    const pts = [s.from, ...s.pts];
    let L = 0; const seg = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); seg.push(d); L += d; }
    let want = L * (s.knock ? ease(k) : s.slide ? 1 - (1 - k) ** 2.2 : k), i = 0;
    while (i < seg.length - 1 && want > seg[i]) { want -= seg[i]; i++; }
    const p = pts[i], q = pts[i + 1] || pts[i], f = seg[i] ? Math.min(1, want / seg[i]) : 1;
    a.x = p.x + (q.x - p.x) * f; a.z = p.z + (q.z - p.z) * f; a.dy = (p.dy || 0) + ((q.dy || 0) - (p.dy || 0)) * f + (s.hop ? s.hop * 4 * k * (1 - k) : 0);
    if (!s.slide && !s.knock && seg[i] > 0.01) a.yaw = lerpAngle(a.yaw, Math.atan2(q.x - p.x, q.z - p.z), 0.35);
    a.moving = !s.slide && !s.knock && k < 1;
  },
  end(P, s) { const a = A(P, s.who); if (!a) return; a.x = s.to.x; a.z = s.to.z; a.dy = s.to.dy || 0; a.moving = false; if (s.yawEnd != null) a.yaw = s.yawEnd; },
});
// A teleport (the default 'flash', or one of render/warp.js's looks): never a cut. The actor is drawn up into a
// thread of light over the first half and out of it at the other end over the second (render/warp.js). The other
// fx (smoke, portal, ...) still play their own puff at each end.
const warpStyle = (s) => (!s.fx || s.fx === 'flash' ? 'arcane' : WARP[s.fx] ? s.fx : null);
const warpBody = (a, k, out) => { const w = warpShape(k, out), b = a.base * a.scale; a.model.scale.set(b * w.sx, b * w.sy, b * w.sx); };
R('teleport', {
  start(P, s, quick) {
    const a = A(P, s.who), st = warpStyle(s);
    if (a) s.h = P.height(a);
    if (st && a && !quick) { warpOutFx(P.vfx, P.g.r.scene, P.feet(a), s.h, st, P.g.r.camera); P.sfx('vanish', {}); }
    else fxSpawn(P, a, s.fx || 'flash', s.color, quick);
  },
  tick(P, s, k, quick) {
    const a = A(P, s.who); if (!a) return;
    const st = !quick && warpStyle(s);
    if (st) warpBody(a, k < 0.5 ? k * 2 : (k - 0.5) * 2, k < 0.5);
    if (k >= 0.5 && !s.moved) {
      s.moved = true; a.x = s.to.x; a.z = s.to.z; a.dy = s.to.dy || 0; if (s.yawEnd != null) a.yaw = s.yawEnd;
      if (st) { P.place(a); warpInFx(P.vfx, P.g.r.scene, P.feet(a), s.h || 1.8, st); P.sfx('summon', {}); }
    }
  },
  end(P, s, quick) {
    const a = A(P, s.who); if (!a) return;
    const st = !quick && warpStyle(s), was = s.moved;
    a.x = s.to.x; a.z = s.to.z; a.dy = s.to.dy || 0; if (s.yawEnd != null) a.yaw = s.yawEnd; s.moved = false; P.place(a);
    a.model.scale.setScalar(a.base * a.scale);
    if (!st) fxSpawn(P, a, s.fx || 'flash', s.color, quick);
    else if (!was) warpInFx(P.vfx, P.g.r.scene, P.feet(a), s.h || P.height(a), st);
  },
});
R('face', {
  tick(P, s, k) { const a = A(P, s.who); if (a && s.yawEnd != null) a.yaw = lerpAngle(s.yawFrom ?? a.yaw, s.yawEnd, ease(k)); },
  end(P, s) { const a = A(P, s.who); if (a && s.yawEnd != null) a.yaw = s.yawEnd; },
});
R('pose', { start(P, s) { const a = A(P, s.who); if (a) a.state = a.pose = s.state; } });
R('act', { start(P, s, quick) { const a = A(P, s.who); if (!a) return; if (s.yawEnd != null) a.yaw = s.yawEnd; if (!quick) { if (s.own) take(a.model, shotOf(a.model, null), s.own); else playAction(a.model, s.anim, s.dur || 0.7, s.left ? { left: true } : {}); } } }); // (own: a shot out of a fight, in the way of what they hold)
R('fly', {
  tick(P, s, k) { const a = A(P, s.who); if (a) a.dy = s.from + (s.height - s.from) * ease(k); },
  end(P, s) { const a = A(P, s.who); if (a) a.dy = s.height; },
});
R('transform', {
  start(P, s, quick) {
    const a = A(P, s.who); if (!a) return;
    s.swapped = false;
    if (quick) return;
    const c = toColor(s.color, 0xc070ff), p = P.chest(a);
    P.vfx.glow(p, 2.6, c, s.dur * 0.5, { size1: 4 }); P.vfx.pillar(P.feet(a), 0.9, 4, c, s.dur * 0.6);
    P.vfx.burst(p, 40, { col: [c, 0xffffff], speed: 4, up: 1, g: 0, drag: 2, life: 0.9, size: 0.12 });
    P.flash = 0.6; P.flashCol = '#' + c.toString(16).padStart(6, '0');
    P.sfx('aura', {}); P.shake = Math.max(P.shake, 0.6);
  },
  tick(P, s, k) {
    const a = A(P, s.who); if (!a || s.swapped || k < 0.45) return;
    s.swapped = true;
    if (s.scale) a.scale = s.scale;
    P.swapModel(a, s.into, s.look || null);
    if (s.name) a.name = s.name;
  },
  end(P, s) { if (!s.swapped) RUNTIME.transform.tick(P, s, 1); s.swapped = false; },
});
R('equip', {
  tick(P, s, k, quick) {
    const a = A(P, s.who); if (!a || k < 0.35 || s.swapped) return;
    s.swapped = true;
    P.swapModel(a, a.modelId, { ...(a.look || {}), ...s.look });
    if (!quick) { P.vfx.glow(P.hand(a), 1.2, 0xfff0c0, 0.4); P.vfx.burst(P.hand(a), 12, { col: [0xffffff, 0xfff0a0], speed: 2, g: 0, life: 0.4, size: 0.05 }); P.sfx('equip', {}); }
  },
  end(P, s, quick) { if (!s.swapped) RUNTIME.equip.tick(P, s, 1, quick); s.swapped = false; },
});
R('scale', {
  start(P, s) { const a = A(P, s.who); if (a) s.from = a.scale; },
  tick(P, s, k) { const a = A(P, s.who); if (!a) return; a.scale = (s.from ?? 1) + (s.to - (s.from ?? 1)) * ease(k); a.model.scale.setScalar(a.base * a.scale); },
});
R('glow', { start(P, s) { const a = A(P, s.who); if (!a) return; if (s.color == null || s.color === 0) { setGlow(a.model, 0, 0, 0); return; } const c = new THREE.Color(toColor(s.color)), k = s.strength ?? 0.5; setGlow(a.model, c.r * k, c.g * k, c.b * k); } });
R('aura', { start(P, s) { const a = A(P, s.who); if (!a) return; if (s.on === false) { a.aura = null; a.auraCols = []; } else a.aura = { color: toColor(s.color, 0x9a4aff), size: s.size ?? 0.8 }; } });
// a blow landing on someone: how they take it
function react(P, a, how, o = {}, quick) {
  if (!a || a.hidden || how === 'none') return;
  if (how === 'fall') { a.state = a.pose = 'dead'; }
  if (quick) return;
  const c = P.chest(a);
  if (how === 'hit' || how === 'stagger' || how === 'fall') {
    if (how !== 'fall') playAction(a.model, 'stagger', 0.4);
    flash(a.model);
    P.vfx.hit(c, o.dtype || 'slash', { crit: !!o.crit });
    P.sfx('hit', { dtype: o.dtype || 'slash', crit: !!o.crit });
    if (o.damage != null) P.float(a, String(o.damage), o.crit ? 'crit' : '');
    if (o.crit) P.shake = Math.max(P.shake, 0.4);
  } else if (how === 'block') { playAction(a.model, 'block', 0.45); P.vfx.hit(c, 'blunt', { blocked: true }); P.sfx('block', {}); if (!o.wordless) P.float(a, 'Blocked', 'react'); }
  else if (how === 'dodge') { playAction(a.model, 'dodge', 0.45, { dir: Math.random() < 0.5 ? 1 : -1 }); P.sfx('miss', {}); P.float(a, 'Dodged', 'react'); }
  else if (how === 'miss') P.sfx('miss', {});
}
R('melee', {
  start(P, s, quick) {
    const a = A(P, s.who); if (!a) return;
    if (s.yawEnd != null) a.yaw = s.yawEnd;
    s.struck = false;
    if (!quick) { playAction(a.model, s.anim || 'slash', s.dur * 0.85); P.sfx('swing', { heavy: s.anim === 'smash' }); }
  },
  tick(P, s, k, quick) {
    const a = A(P, s.who); if (!a) return;
    const reach = s.reach ?? 0.5;
    a.lunge = k < 0.3 ? -0.09 * Math.sin((k / 0.3) * Math.PI / 2) : k < 0.45 ? -0.09 + (reach + 0.09) * ((k - 0.3) / 0.15) : k < 0.8 ? reach : reach * (1 - (k - 0.8) / 0.2);
    if (quick) a.lunge = 0;
    if (!s.struck && k >= 0.45) {
      s.struck = true;
      const t = A(P, s.target);
      if (!quick && t) {
        const yaw = a.yaw, cp = P.chest(a).addScaledVector(V(Math.sin(yaw), 0, Math.cos(yaw)), 0.35 + reach), col = toColor(s.color, 0xf4f4ff);
        if (s.anim === 'smash') P.vfx.slash(cp, yaw, col, { tilt: Math.PI / 2, arc: 1.7, r: 1.0, sweep: -1 });
        else if (s.anim === 'thrust') P.vfx.beam(cp.clone().addScaledVector(V(Math.sin(yaw), 0, Math.cos(yaw)), -0.3), cp.clone().addScaledVector(V(Math.sin(yaw), 0, Math.cos(yaw)), 0.75), col, 0.06, 0.12);
        else if (s.anim === 'punch') P.vfx.glow(cp, 0.5, 0xffe8c0, 0.12);
        else P.vfx.slash(cp, yaw, col, { tilt: rnd(-0.6, 0.6), r: 0.95 });
      }
      if (t) {
        react(P, t, s.hit || 'hit', s, quick);
        if (s.knockTo) { if (quick) { t.x = s.knockTo.x; t.z = s.knockTo.z; } else t.slide = { from: { x: t.x, z: t.z }, to: s.knockTo, t: 0, dur: 0.25 }; }
      }
    }
  },
  end(P, s) { const a = A(P, s.who); if (a) a.lunge = 0; const t = A(P, s.target); if (t && s.knockTo) { t.slide = null; t.x = s.knockTo.x; t.z = s.knockTo.z; } s.struck = false; },
});
R('cast', {
  start(P, s, quick) {
    const a = A(P, s.who); if (!a) return;
    if (s.yawEnd != null) a.yaw = s.yawEnd;
    s.released = false; s.landed = false;
    if (s.banner !== false && s.spellName) P.banner(s.spellName, s.color);
    if (quick) return;
    // what they hold takes part in it (render/models.js chantPose, render/kindle.js), and the spell leaves from it
    const self = !s.target || s.target.key === s.who, ab = ABILITIES[s.spell], own = !chantKind(a.model);
    playAction(a.model, castAnim(s.look), s.charge + 0.5, own ? {} : { to: self ? 'self' : 'at', rel: s.charge });
    s.lit = null;
    if (own) P.vfx.charge(P.hand(a), s.color, s.charge * 1000);
    else { const L = ab ? lookOf(s.spell, ab) : { el: 'arcane', rank: 1, seed: 1 }; s.lit = kindle(P.forms ||= new Forms(P.vfx), a.model, EL[L.el], { sec: s.charge, rank: L.rank, el: L.el, seed: L.seed, kind: L.circle, to: self ? 'self' : 'at' }); }
    P.sfx(s.look?.school === 'spirit' || s.chant ? 'chant' : 'cast', { dtype: s.dtype });
  },
  tick(P, s, k, quick) {
    const a = A(P, s.who); if (!a) return;
    const t = (P.T - s.t0);
    const keepAura = () => { if (s.keepAura && s.show === 'buff' && !a.auraCols.includes(s.color)) a.auraCols.push(s.color); };
    if (!s.released && t >= s.charge) {
      s.released = true;
      keepAura();
      if (!quick) {
        const self = !s.target || s.target.key === s.who, to = self ? P.chest(a) : P.aim(s.target), hand = s.lit && !self ? s.lit.tip() : P.hand(a);
        s.lit?.loose(self ? null : to.clone().sub(hand).normalize()); s.lit = null;
        const feet = s.target?.key ? P.feet(A(P, s.target.key) || a) : P.wp(s.target);
        const col = s.color;
        P.sfx('release', { dtype: s.dtype });
        if (s.show === 'buff') { const tgt = s.target?.key ? A(P, s.target.key) || a : a; P.vfx.buff(P.feet(tgt), col); P.vfx.glow(P.chest(tgt), 1.6, col, 0.5); P.vfx.pillar(P.feet(tgt), 0.6, 2.6, col, 0.5); P.sfx('buff', {}); }
        else if (s.show === 'heal') { P.vfx.heal(feet); }
        else if (s.show === 'summon') { P.vfx.summon(feet, col); }
        else if (s.show === 'projectile') { P.vfx.orb(hand, to, col, { size: 0.6 + (s.look?.tier || 1) * 0.06 }); }
        else if (s.show === 'beam') { P.vfx.beam(hand, to, col, 0.25, 0.45); }
        else if (s.show === 'bolt') { P.vfx.bolt(hand, to, col, 0.32); P.vfx.glow(to, 1.6, col, 0.2); }
        else if (s.show === 'pillar') { P.vfx.pillar(feet, 0.7 + (s.look?.aoe || 0) * 0.6, 7, col, 0.6, { drop: true }); }
        else if (s.show === 'nova') { const f = P.feet(a); P.vfx.ring(f, 0.3, (s.look?.aoe || 2) + 1.5, col, 0.55); P.vfx.disc(f, (s.look?.aoe || 2) + 1, col, 0.6, { a: 0.3, fadeIn: true }); P.vfx.burst(P.chest(a), 30, { col: [col, 0xffffff], speed: 6, g: 0, drag: 2, life: 0.5, size: 0.1 }); }
      }
    }
    if (!s.landed && t >= s.impact) {
      s.landed = true;
      const tg = s.target?.key ? A(P, s.target.key) : null;
      const harm = !['buff', 'heal', 'summon', 'none'].includes(s.show);
      if (!quick && harm) {
        const aoe = s.look?.aoe || 0, at = tg ? P.feet(tg) : P.wp(s.target);
        if (aoe) { P.vfx.explode(at, aoe, s.dtype); P.sfx('explode', { dtype: s.dtype, size: aoe }); P.shake = Math.max(P.shake, 0.35 + aoe * 0.1); }
        else P.vfx.hit(P.aim(s.target), s.dtype, { crit: !!s.crit });
        if (s.look?.tier >= 6) { P.flash = 0.5; P.flashCol = '#' + s.color.toString(16).padStart(6, '0'); }
      }
      if (tg && tg !== a && harm) react(P, tg, s.hit || 'hit', { ...s, damage: s.damage }, quick);
    }
  },
  end(P, s, quick) { if (!s.released || !s.landed) RUNTIME.cast.tick(P, s, 1, quick); s.released = s.landed = false; },
});
R('projectile', {
  start(P, s, quick) {
    s.landed = false;
    if (quick) return;
    const from = P.aim(s.from), to = P.aim(s.to);
    const by = s.own && s.from?.key ? A(P, s.from.key) : null, S = by && shotOf(by.model, null, s.own, ABILITIES[s.own]), w = by?.model.userData.weapon;
    if (S && isGun(w)) { P.vfx.bullet(from, to, { pistol: w === 'pistol' || w === 'revolver', kind: w }); P.sfx('gunshot', { pistol: w === 'pistol', kind: w }); }
    else if (S?.kind === 'star') { P.vfx.thrown(from, to, { kind: w }); P.sfx('swing', {}); }
    else if (S && S.kind !== 'arrow' && S.kind !== 'bullet' && S.kind !== 'flask') { fire(P.forms ||= new Forms(P.vfx), by.model, mouth(by.model, S) || from, to, S); P.sfx(S.kind === 'notes' || S.kind === 'beat' ? 'song' : /^(hurl|cut|gust|stone|card|sword)$/.test(S.kind) ? 'swing' : 'release', { dtype: S.el }); }
    else if (s.kind === 'arrow') { P.vfx.arrow(from, to); P.sfx('arrow', {}); }
    else if (s.kind === 'bullet') { P.vfx.bullet(from, to); P.sfx('gunshot', {}); }
    else if (s.kind === 'bolt') { P.vfx.bolt(from, to, s.color, 0.3); P.sfx('release', { dtype: 'lightning' }); }
    else if (s.kind === 'beam') { P.vfx.beam(from, to, s.color, 0.2, 0.4); P.sfx('release', { dtype: s.dtype }); }
    else { P.vfx.orb(from, to, s.color, { size: s.size || 0.6 }); P.sfx('release', { dtype: s.dtype }); }
  },
  tick(P, s, k, quick) {
    if (s.landed || P.T - s.t0 < (s.flight ?? 0.3)) return;
    s.landed = true;
    const tg = s.to?.key ? A(P, s.to.key) : null;
    if (!quick && !tg) P.vfx.hit(P.aim(s.to), s.dtype || 'pierce');
    if (tg && s.hit && s.hit !== 'none') react(P, tg, s.hit, s, quick);
  },
  end(P, s, quick) { if (!s.landed) RUNTIME.projectile.tick(P, s, 1, quick); s.landed = false; },
});
R('hit', {
  start(P, s, quick) { react(P, A(P, s.who), s.react || 'stagger', s, quick); const a = A(P, s.who); if (a && s.knockTo) { if (quick) { a.x = s.knockTo.x; a.z = s.knockTo.z; } else a.slide = { from: { x: a.x, z: a.z }, to: s.knockTo, t: 0, dur: 0.25 }; } },
  end(P, s) { const a = A(P, s.who); if (a && s.knockTo) { a.slide = null; a.x = s.knockTo.x; a.z = s.knockTo.z; } },
});
R('die', {
  start(P, s, quick) {
    const a = A(P, s.who); if (!a) return;
    a.state = a.pose = 'dead'; a.aura = null; a.auraCols = [];
    if (quick) return;
    P.sfx('death', {});
    if (s.fx === 'smoke' || s.fx === 'burst') fxSpawn(P, a, 'smoke', null, quick);
    P.vfx.dust(P.feet(a), 10);
  },
  end(P, s) { const a = A(P, s.who); if (a && s.fx === 'fade') { a.hidden = true; a.model.visible = false; } },
});
R('revive', { start(P, s, quick) { const a = A(P, s.who); if (!a) return; a.state = a.pose = 'idle'; if (!quick) { P.vfx.heal(P.feet(a), toColor(s.color, 0xfff0a0)); P.vfx.pillar(P.feet(a), 0.6, 4, toColor(s.color, 0xfff0a0), 0.8); P.sfx('heal', {}); } } });
R('heal', { start(P, s, quick) { const a = A(P, s.who); if (!a || quick) return; P.vfx.heal(P.feet(a), toColor(s.color, 0x80ff90)); P.sfx('heal', {}); if (s.amount != null) P.float(a, `+${s.amount}`, 'heal'); } });
R('summon', {
  start(P, s, quick) {
    const a = A(P, s.who);
    s.shown = 0;
    if (a && !quick) { playAction(a.model, 'raise', 0.9); P.sfx('summon', {}); P.vfx.charge(P.hand(a), toColor(s.color, 0x9a7aff), 500); }
  },
  tick(P, s, k, quick) {
    if (k < 0.35) return;
    for (let i = s.shown; i < s.spots.length; i++) {
      const sp = s.spots[i], spec = P.c.actors[sp.key] || { model: s.model, look: s.look, seed: sp.key };
      const b = P.addActor(sp.key, spec, sp, sp.yaw);
      b.yaw = sp.yaw; b.state = b.pose = 'idle';
      const fx = s.fx || 'rise';
      if (fx === 'rise' && !quick) { b.dy = -1.8; b.rise = { t0: P.T }; }
      fxSpawn(P, b, fx, s.color, quick);
    }
    s.shown = s.spots.length;
    for (const sp of s.spots) { const b = A(P, sp.key); if (b?.rise) { const kk = Math.min(1, (P.T - b.rise.t0) / Math.max(0.2, s.dur * 0.6)); b.dy = -1.8 * (1 - ease(kk)); if (kk >= 1) b.rise = null; } }
  },
  end(P, s, quick) { RUNTIME.summon.tick(P, s, 1, quick); for (const sp of s.spots) { const b = A(P, sp.key); if (b) { b.rise = null; b.dy = sp.dy || 0; } } s.shown = 0; },
});
R('fx', {
  start(P, s, quick) {
    if (quick) return;
    const c = toColor(s.color, 0x9ab8ff), at = P.wp(s.at, s.y ?? 0.1), size = s.size ?? 1, life = s.life ?? 0.8;
    const from = s.from ? P.aim(s.from) : at, to = s.to ? P.aim(s.to) : at;
    const v = P.vfx;
    switch (s.kind) {
      case 'burst': v.burst(at, s.count ?? 30, { col: [c, 0xffffff], speed: 3 * size, up: 1, g: 2, life, size: 0.1 * size }); break;
      case 'glow': v.glow(at, size * 2, c, life); break;
      case 'ring': v.ring(at, 0.2, size * 2, c, life); break;
      case 'disc': v.disc(at, size * 1.5, c, life, { a: 0.4, fadeIn: true }); break;
      case 'pillar': v.pillar(at, size * 0.7, s.height ?? 8, c, life, { drop: true }); break;
      case 'explode': v.explode(at, size * 1.5, s.dtype || 'fire'); P.shake = Math.max(P.shake, 0.4 * size); P.sfx('explode', { dtype: s.dtype || 'fire', size }); break;
      case 'bolt': v.bolt(s.from ? from : at.clone().add(V(0, 14, 0)), s.to ? to : at, c, life); P.sfx('thunder', {}); break;
      case 'beam': v.beam(from, to, c, 0.2 * size, life); break;
      case 'orb': v.orb(from, to, c, { size: 0.6 * size }); break;
      case 'charge': v.charge(at, c, life * 1000); break;
      case 'summon': v.summon(at, c); break;
      case 'heal': v.heal(at, c); break;
      case 'buff': v.buff(at, c); break;
      case 'notes': v.notes(at, c); break;
      case 'dust': v.dust(at, s.count ?? 12); break;
      case 'hit': v.hit(at, s.dtype || 'slash', {}); break;
      case 'freeze': v.freeze(at); break;
      case 'steam': v.steam(at); break;
      default: break;
    }
  },
});
R('destroy', {
  start(P, s, quick) {
    const at = { x: P.origin.x + s.at.x, z: P.origin.z + s.at.z, dy: s.at.dy || 0 }, to = s.to ? { x: P.origin.x + s.to.x, z: P.origin.z + s.to.z } : null;
    const cells = destroyCells(P.world, s, at, to);
    const before = P.blocks(cells, s.persist ?? P.persist);
    if (quick || s.debris === false) return;
    const c = V(at.x, P.groundAt(at.x, at.z) + 0.5, at.z), r = s.r ?? 4;
    const cols = [...new Set(before.filter(Boolean).slice(0, 60).map(blockColor))];
    P.vfx.explode(c, Math.min(4, r * 0.5), 'fire');
    for (let i = 0; i < Math.min(6, 1 + r); i++) P.vfx.burst(c.clone().add(V(rnd(-r, r) * 0.5, 0.3, rnd(-r, r) * 0.5)), 18, { col: cols.length ? cols : [0x7a6a58], glow: false, speed: 5 + r * 0.6, up: 4, g: 12, drag: 0.6, life: 1.4, size: 0.22, size1: 0.12, floor: c.y - 2 });
    P.vfx.burst(c, 30, { col: [0x9a8a70, 0x6a5a48, 0xb0a088], glow: false, speed: 2.4, up: 1.6, g: -0.2, drag: 1.2, life: 2.2, size: 0.35, size1: 0.9 });
    P.shake = Math.max(P.shake, Math.min(1.4, 0.4 + r * 0.12)); P.sfx('explode', { dtype: 'fire', size: r }); P.sfx('slam', {});
  },
});
R('build', {
  start(P, s) {
    const at = { x: P.origin.x + s.at.x, z: P.origin.z + s.at.z }, to = s.to ? { x: P.origin.x + s.to.x, z: P.origin.z + s.to.z } : null;
    s.cells = buildCells(P.world, s, at, to); s.placed = 0;
  },
  tick(P, s, k, quick) {
    const n = quick ? s.cells.length : Math.floor(s.cells.length * ease(k));
    if (n <= s.placed) return;
    P.blocks(s.cells.slice(s.placed, n), s.persist ?? P.persist);
    if (!quick && s.cells[n - 1]) { const [x, y, z] = s.cells[n - 1]; P.vfx.dust(V(x + 0.5, y, z + 0.5), 4); if (!s.rumble) { s.rumble = true; P.sfx('slam', {}); P.shake = Math.max(P.shake, 0.3); } }
    s.placed = n;
  },
  end(P, s, quick) { RUNTIME.build.tick(P, s, 1, true); s.placed = 0; s.rumble = false; void quick; },
});
// a gate somebody can walk out of (render/hellgate.js)
R('gate', {
  start(P, s) {
    const a = A(P, s.who); if (!isGate(a?.model)) return;
    s.from = a.model.userData.rig.open; P.g.r.gl && (P.g.r.gl.localClippingEnabled = true);
    P.place(a); animate(a.model, 0, 'idle');
    if (s.through) { P.gates[s.who] = s.through; for (const k of s.through) P.passGates(k); }
  },
  tick(P, s, k) { const a = A(P, s.who); if (isGate(a?.model)) setGate(a.model, (s.from ?? 0) + (s.open - (s.from ?? 0)) * (s.open < (s.from ?? 0) ? k * k : ease(k))); },
  end(P, s) {
    const a = A(P, s.who); if (!isGate(a?.model)) return;
    setGate(a.model, s.open); if (s.open > 0) return;
    delete P.gates[s.who];
    for (const x of [...a.model.userData.rig.inside]) {
      const o = Object.values(P.actors).find((q) => q.model === x.model);
      if (o && beyondGate(a.model, P.origin.x + o.x, P.origin.z + o.z)) { o.hidden = true; o.model.visible = false; }
      leaveGate(a.model, x.model);
    }
  },
});
R('light', {
  start(P, s, quick) { s.from = P.light; if (s.flash && !quick) { P.flash = s.flash; P.flashCol = '#' + toColor(s.color, 0xffffff).toString(16).padStart(6, '0'); P.g.r.flash = Math.max(P.g.r.flash || 0, Math.min(1, s.flash)); } },
  tick(P, s, k) {
    const level = s.level ?? (s.dim == null ? null : 1 - s.dim);
    if (level != null) P.light = s.from + (Math.max(0, level) - s.from) * ease(k);
  },
});
// Gojo's and Sukuna's techniques (cine/techniques.js)
R('technique', { start(P, s, quick) { if (!quick) technique(P, s, A(P, s.who), A(P, s.target)); } });
R('shake', { start(P, s, quick) { if (!quick) P.shake = Math.max(P.shake, s.amount ?? 0.6); } });
R('sound', { start(P, s, quick) { if (!quick) P.sfx(s.name, { dtype: s.dtype }); } });
R('music', { start(P, s) { P.mood = s.mood === 'none' ? null : s.mood; } });
R('fade', {
  start(P, s) { s.from = P.fade; },
  tick(P, s, k) { P.fade = s.from + ((s.to === 'black' ? 1 : 0) - s.from) * ease(k); },
});
R('env', { start(P, s) { P.env = { ...(P.env || {}), ...(s.hour != null ? { hour: s.hour } : {}), ...(s.weather ? { weather: s.weather } : {}) }; } });
R('say', {
  start(P, s, quick) { const a = A(P, s.who); P.caption({ who: a?.name || s.name || s.who, text: s.text, aside: s.aside, owner: s.i }); if (a && s.anim && !quick) playAction(a.model, s.anim, 0.8); },
  end(P, s) { if (P.capOwner === s.i) P.caption(null); },
});
R('narrate', { start(P, s) { P.caption({ who: '', text: s.text, aside: s.aside, owner: s.i }); }, end(P, s) { if (P.capOwner === s.i) P.caption(null); } });
R('title', { start(P, s) { P.titleCard(s); }, end(P) { P.titleCard(null); } });
R('camera', { start(P, s, quick) { P.shotFrom = quick ? null : { eye: P.eye.clone(), look: P.look.clone() }; P.shot = s; if (s.shake && !quick) P.shake = Math.max(P.shake, s.shake); } });
R('set', { start(P, s) { P.vars[s.var] = s.value; } });
