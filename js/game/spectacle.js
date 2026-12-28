import {signature,holdTechnique,technique} from "./techniqueFx.js";
import { SHADOWS, shadowCall } from './shadowcalls.js';
// Skills and spells as something to look at (#368): how each one is played out in battle. What a skill looks like is
// data/spellooks.js (its form, its colours, its circle, how great it is); the pieces are render/forms.js. The battle
// view asks for four things, each done when the blow lands, so the numbers come up with it:
//   gather(u, m, ab)              a great skill gathering, for battlecine.js's shot of its user
//   magic(e, u, m, tm, tp, ab, out)   anything cast, sung, prayed or willed
//   melee(m, dir, ab, id, ...)    the trail of an arm, a claw, a jaw
//   shot(...)                     what leaves a bow, a gun or a hand
// The greater the skill the longer and larger it is, and from tier 7 up the light goes out of the field round it
// (renderer.dusk). At ×4 all of it is faster with the rest. Settings → Battle graphics → Skill and spell effects:
// Spectacular, or Simple for the small ones of before.
import { THREE } from '../render/renderer.js';
import { kindle } from '../render/kindle.js';
import { shotOf, fire } from '../render/shots.js';
import { cardMesh } from '../render/ttprops.js';
import { Forms } from '../render/forms.js';
import { EL, lookOf } from '../data/spellooks.js';
import { ABILITIES } from '../data/abilities.js';
import { isGun } from '../data/guns.js';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const up = (p, h) => p.clone().setY(p.y + h);
const SUITS = ['heart', 'spade', 'diamond', 'club'];

export class Spectacle {
  constructor(view) {
    this.v = view; this.F = new Forms(view.vfx); this.dk = 0; this.dkT = 0; this.gathered = null;
    // the spell's own light on whoever is near it. There for the whole fight, dark: a light that came and went would make
    // every material be built again
    this.kin = null; // what is lit in somebody's hands and not let go of yet (render/kindle.js)
    this.lamp = null; this.lk = 0; this.lkT = 0; this.lk0 = 1;
    if (this.on()) { this.lamp = new THREE.PointLight(0xffffff, 0, 15, 1.3); view.r.scene.add(this.lamp); }
  }
  light(at, col, a, sec) { if (!this.lamp) return; this.lamp.position.copy(at); this.lamp.color.setHex(col); this.lk = a; this.lkT = this.v.clock + sec; this.lk0 = Math.max(0.05, sec); }
  on() { return (this.v.g.settings?.spellFx || 'Spectacular') === 'Spectacular'; }
  // ---------------------------------------------------------------- the light of the field
  dusk(a, sec) { this.dk = Math.max(this.dk, a); this.dkT = Math.max(this.dkT, this.v.clock + sec); }
  step(dt) { const r = this.v.r, want = this.v.clock < this.dkT && !this.v.skip ? this.dk : 0; if (!want) this.dk = 0; r.dusk = (r.dusk || 0) + (want - (r.dusk || 0)) * (1 - Math.exp(-dt * (want ? 9 : 4))); if (r.dusk < 0.004) r.dusk = 0; if (this.lamp) { const k = Math.max(0, Math.min(1, (this.lkT - this.v.clock) / this.lk0)); this.lamp.intensity = this.lk * 26 * Math.sqrt(k) * (0.92 + Math.random() * 0.16); } }
  // ---------------------------------------------------------------- super-tier magic being cast (rpg/supercast.js)
  // The dome of circles round its caster, standing and turning until it goes off or comes apart. Called for every unit
  // on every frame: id is the spell it is casting as shown so far, or null. The dome's parts are the ordinary short-lived
  // ones, held halfway through their time while it stands and left to run out when it does not.
  castDome(uid, m, id) {
    const D = (this.domes ||= new Map()), d = D.get(uid);
    if (d?.held) { if (id===d.id && m===d.m && !this.v.skip) { d.held.t=Math.min(d.held.t,.18); return; } D.delete(uid); return; }
    if (!d && signature(id) && this.on() && !this.v.skip) { D.set(uid,{id,m,held:holdTechnique(this.v,m,id)}); return; }
    if (d) {
      if (d.id !== id || d.m !== m) { D.delete(uid); if (d.m !== m || !id) return; }
      else { for (const l of d.parts) { l.obj.position.set(m.position.x, m.position.y + l.up, m.position.z); if (l.t > l.life * 0.5) l.t = l.life * 0.5; } if (this.v.clock > d.next) { d.next = this.v.clock + 0.35; this.F.rise(m.position, 1.6, 5, d.E, { v: 1.2 }); } return; }
    }
    if (!id || this.v.skip) return;
    const L = lookOf(id, ABILITIES[id]), E = EL[L.el], X = this.v.vfx, n = X.live.length, o = { kind: L.circle || 'arcane', seed: L.seed }, p = m.position.clone();
    if (this.on()) this.F.dome(p, 2.9, E, 2.2, o); else { this.F.circle(p, 2.4, E, 2.2, o); this.F.circle(p, 1.3, E, 2.2, { ...o, y: 1.1, spin: -1.4 }); }
    const parts = X.live.slice(n); for (const l of parts) l.up = l.obj.position.y - p.y;
    D.set(uid, { id, m, E, parts, next: 0 });
  }
  castBroken(m, id) {
    const L = lookOf(id, ABILITIES[id]), E = EL[L.el], p = m.position.clone();
    this.F.shell(up(p, 0.6), 3, E, 0.5, { a: 0.5 }); this.F.shock(p, 3.4, E, 0.5); this.F.sparks(this.v.chest(m), 46, E, { speed: 6, size: 0.12 });
  }
  end() { this.domes?.clear(); this.dk = this.dkT = 0; this.gathered = this.kin = null; this.v.r.dusk = 0; if (this.lamp) this.lamp.intensity = 0; }
  dispose() { this.end(); if (this.lamp) { this.v.r.scene.remove(this.lamp); this.lamp.dispose(); this.lamp = null; } }

  // ---------------------------------------------------------------- gathering
  async gather(u, m, id, ab, self = false) {
    if (signature(id)) return;
    const v = this.v, F = this.F, L = lookOf(id, ab), E = EL[L.el], p = m.position.clone(), T = 1.2 * v.cine.sc();
    const to = v.castAct(m, ab, 1.1, { self, hold: T });
    this.kin = this.kindle(m, L, E, T + 0.1, to);
    v.sfx('cast', { dtype: ab.dtype || 'arcane' }, m);
    this.dusk(L.rank >= 4 ? 0.78 : 0.55, T + 0.8); this.light(v.chest(m).add(V(Math.sin(m.rotation.y), 0.6, Math.cos(m.rotation.y))), E.a, 1.2, T + 0.4);
    if (L.circle && L.rank >= 4) F.dome(p, 3.4, E, T + 0.9, { kind: L.circle, seed: L.seed });
    else if (L.circle) F.stack(p, 2.1, E, T + 0.5, { kind: L.circle, seed: L.seed, n: 3 });
    else { // arms and beasts gather it out of the ground and themselves
      F.cracks(p, 1.7, E, T + 0.5, { seed: L.seed }); F.shock(p, 2.4, E, 0.6);
      F.column(p, 0.75, 4.2, E, T, { rise: true }); F.stream(T, 26, () => F.rubble(p, 1, 1.4, [0x7a6a58, 0x5a4a3a], { up: 0.8 }));
    }
    F.stream(T, 60, () => F.gather(v.chest(m), 2.4, 1, E, 0.5)); F.rise(p, 1.2, 26, E, { v: 1.4 });
    v.vfx.glow(v.chest(m), 2.4, E.a, T, { a: 0.6 });
    this.gathered = m;
    await v.cine.gather();
  }
  // what they hold lit with it (a beast, or Trap Trick with her own ways, has nothing to light)
  kindle(m, L, E, sec, to) { return to ? kindle(this.F, m, E, { sec, rank: L.rank, el: L.el, seed: L.seed, kind: L.circle, to }) : null; }
  light1(m, id, ab, sec, to, plain) { const L = lookOf(id, ab); return to ? kindle(this.F, m, EL[L.el], { sec, rank: plain ? 0 : Math.min(2, L.rank), el: L.el, seed: L.seed, kind: L.circle, to, plain: plain || !this.on() }) : null; }
  castFx(m, hand, fwd, L, E, T, K) {
    const F = this.F, rk = L.rank, p = m.position.clone(), o = { kind: L.circle || 'arcane', seed: L.seed };
    if (L.circle) {
      if (rk >= 4) F.dome(p, 3.2, E, T + 0.5, o);
      else if (rk === 3) F.stack(p, 1.7, E, T + 0.2, o);
      else F.circle(p, 0.85 + rk * 0.25, E, T, o);
      if (rk >= 2 && L.circle !== 'cursed' && !K?.circled && /lance|beam|orb|ball|dragon|bird|ignite|breath|wave|darts|skull|burst|bolts/.test(L.form)) F.circle(hand.clone().addScaledVector(fwd, 0.35), 0.45 + rk * 0.16, E, T * 0.9, { ...o, seed: L.seed + 1, dir: fwd, glow: 0.3 });
    }
    if (!K) { F.gather(hand, 1 + rk * 0.35, 10 + rk * 8, E, 0.3); this.v.vfx.glow(hand, 0.3, E.a, 0.35, { size1: 1 + rk * 0.3, a: 0.9 }); }
    if (rk >= 2) this.dusk([0, 0, 0.22, 0.5, 0.75][rk], 1.1 + rk * 0.1);
    this.light(up(hand, 0.2).addScaledVector(fwd, 0.4), E.a, 0.35 + rk * 0.18, 0.5);
  }
  // it lands: the sound, the shake, the held instant
  boom(C, k = 1, at = C.c) { const v = this.v; this.light(up(at, 1.4), C.E.a, (0.7 + C.rk * 0.3) * k, 0.55 + C.rk * 0.08); v.sfx('explode', { dtype: C.ab.dtype || 'arcane', size: Math.max(0.6, C.r) }, at); v.shake(Math.min(0.75, (0.16 + C.rk * 0.09) * k)); v.hitstop(0.03 + C.rk * 0.022); }

  // ---------------------------------------------------------------- magic
  async magic(e, u, m, tm, tp, ab, out) {
    if (signature(e.ability)) {
      const held = this.domes?.get(u.uid)?.held;
      if (held) held.obj.visible = false;
      return technique(this, m, ab, e.ability, this.v.wpos(e.tx, e.tz));
    }
    const v = this.v, F = this.F, L = lookOf(e.ability, ab), E = EL[L.el], rk = L.rank, did = this.gathered === m;
    const wide = (ab.aoe || 0) > 0, self = tm === m || ab.target === 'self' || (e.tx === u.x && e.tz === u.z), T = did ? 0.14 : v.castTime(m, rk);
    this.gathered = null;
    const to = v.castAct(m, ab, T, { self, rk, did });
    const yaw = m.userData.yawT ?? m.rotation.y, fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), hand = v.chest(m).addScaledVector(fwd, 0.45);
    if (ab.school === 'divine') hand.y += 0.5;
    if (ab.school === 'song') { v.sfx('song', { down: !!ab.power || ab.target === 'enemy' }, m); v.vfx.notes(m.position, E.a, 12); }
    else if (ab.school === 'spirit') v.sfx('chant', {}, m);
    else v.sfx('cast', { dtype: ab.kind === 'heal' ? 'heal' : ab.dtype }, m);
    const K = (did && this.kin) || this.kindle(m, L, E, T, to); this.kin = null;
    if (!did) this.castFx(m, hand, fwd, L, E, T + 0.55, K);
    await v.wait(T);
    if (ab.power && ab.kind !== 'heal' && ab.kind !== 'summon') v.sfx('release', { dtype: ab.dtype }, m);
    const c = self ? m.position.clone() : v.wpos(e.tx, e.tz);
    // a skill that covers the whole field is drawn a good way out, not to its last cell
    const r = Math.min(7, (ab.aoe || 0) + 0.6), len = ab.line || ab.cone || 0, dir = len && !self ? c.clone().sub(m.position).setY(0).normalize() : fwd;
    const C = { e, u, m, tm, ab, L, E, rk, hand, fwd: dir, yaw, out, wide, self, c, r, len, at: tm ? tm.position.clone() : c, to: tm ? v.chest(tm) : up(c, 1), seed: L.seed };
    if (e.stop) for (const x of new Set([C.at, C.to, ...(wide || len ? [] : [C.c])])) x.add(e.stop); // (stopped by Infinity: battleview playAct)
    if (K) this.letGo(K, C, self && ab.school === 'martial');
    if (ab.hits === 'missiles') return this.missiles(C);
    // (what comes up out of Sukuna's shadow does the thing itself, and only then the light of it)
    const beast = SHADOWS[e.ability] && !v.skip ? await shadowCall(this, C, e.ability) : null;
    if (beast !== '') await (this['f_' + (beast || L.form)] || this.f_orb).call(this, C, beast === 'burst');
    if (ab.ground?.[0] === 'smoke') F.smoke(m.position, 24, 1.4, { cols: [0x9a9aa0, 0x7a7a80] });
  }
  // it leaves by what it was gathered in: the point of the blade, the muzzle of the gun, between the hands
  letGo(K, C, quiet) {
    const v = this.v, m = C.m, w = m.userData.weapon;
    if (!C.self) { K.tip(0, C.hand); K.loose(C.to.clone().sub(C.hand).normalize()); } else K.loose(null, quiet);
    if (quiet) return;
    if (isGun(w) && !C.self) { v.sfx('gunshot', { pistol: w === 'pistol', kind: w }, m); v.shake(0.1 + C.rk * 0.04); } else if (K.swung) v.sfx('swing', { heavy: K.swung === 'heavy' }, m);
  }
  // one missile per blow; each blow's number waits for its own missile (battleview followUp)
  async missiles(C) {
    const { v, F } = this, n = Math.max(1, new Set(C.out.filter((q) => q.blow != null && q.bsrc === C.u.uid).map((q) => q.blow)).size), cards = C.L.el === 'trick' || C.L.form === 'cards';
    const lands = Array.from({ length: n }, (_, k) => v.wait(k * 0.08).then(() => (cards ? this.card(C.hand, C.to, k + C.seed) : /lance|darts/.test(C.L.form) ? F.shaft(C.hand, C.to, C.E, { len: 0.8, w: 0.09, arc: rnd(0, 0.8) }) : F.orb(C.hand, C.to, C.E, 0.34, { arc: rnd(0.3, 1.3) }))));
    if (v.actCtx) Object.assign(v.actCtx, { kind: 'missiles', lands });
    await lands[0];
  }
  card(a, b, i, ms) { const m = cardMesh(SUITS[i % 4]); m.scale.setScalar(2.3); return this.v.vfx.fly(m, a, b, ms || 240 + a.distanceTo(b) * 20, { arc: rnd(0.1, 0.7), orient: false, spin: 18, trail: { col: i % 2 ? 0x8ab0ff : 0xff8ab0, size: 0.07, rate: 40 } }); }
  // points round a place, on the ground
  spots(c, r, n, ring) { return Array.from({ length: n }, (_, i) => { const a = i * 2.4 + 0.3, d = ring ? r * (0.8 + 0.2 * Math.sin(i * 5)) : r * Math.sqrt((i + 0.4) / n); return V(c.x + Math.cos(a) * d, c.y, c.z + Math.sin(a) * d); }); }
  along(C, n, w = 0.35) { const d = C.fwd, L = C.len || 4; return Array.from({ length: n }, (_, i) => { const k = (i + 0.7) / n; return V(C.m.position.x + d.x * L * k + d.z * rnd(-w, w), C.c.y, C.m.position.z + d.z * L * k - d.x * rnd(-w, w)); }); }
  end3(C) { return C.m.position.clone().addScaledVector(C.fwd, C.len || C.m.position.distanceTo(C.c)).setY(C.hand.y); }

  // a flask, a bomb, a brew: what it does where it breaks (battleview flaskAct, itemAct)
  splash(e, m, tm, to, ab, id) {
    const L = lookOf(id, ab), c = this.v.wpos(e.tx ?? 0, e.tz ?? 0), wide = (ab.aoe || 0) > 0, at = tm && !wide ? tm.position.clone() : e.tx == null ? up(to, -0.4) : c, fwd = at.clone().sub(m.position).setY(0).normalize();
    const C = { e, u: this.v.unit(e.uid), m, tm: tm || m, ab, L, E: EL[L.el], rk: L.rank, hand: this.v.chest(m), fwd, yaw: Math.atan2(fwd.x, fwd.z), wide, self: false, c: at, r: (ab.aoe || 0) + 0.6, len: 0, at, to, seed: L.seed };
    if (ab.kind === 'heal' || ab.kind === 'buff') return (this['f_' + L.form] || this.f_heal).call(this, C);
    return this.f_burst(C, true);
  }
  // a Spiritualist kneels, or begins to sing: the circle that will stand till it lands
  pray(m, ab, id, chant) { const L = lookOf(id, ab), E = EL[L.el], p = m.position.clone(); this.F.circle(p, 1.2, E, 1.2, { kind: chant ? 'song' : 'holy', seed: L.seed }); this.F.shafts(p, 0.8, 3.4, E, 5, 1.1); this.F.rise(p, 0.8, 20, E); }

  // -- thrown
  async f_orb(C) { await this.F.orb(C.hand, C.to, C.E, 0.6 + C.rk * 0.14); this.pop(C); }
  pop(C) { this.light(C.to, C.E.a, 0.6 + C.rk * 0.2, 0.35); this.F.shell(C.to, 1 + C.rk * 0.3, C.E, 0.36, { a: 0.6 }); this.F.sparks(C.to, 20 + C.rk * 8, C.E, { speed: 5, size: 0.13 }); this.F.shock(C.at, 1.1 + C.rk * 0.3, C.E, 0.4, { h: 0.4 }); this.v.shake(0.08 + C.rk * 0.05); }
  async f_ball(C) {
    await this.F.orb(C.hand, C.to, C.E, 0.75 + C.rk * 0.17, { rate: 120 }); this.pop(C);
    if (/acid|poison/.test(C.L.el)) { this.v.vfx.burst(C.to, 22, { col: C.E.s, glow: false, speed: 3, up: 1.6, g: 9, life: 0.9, size: 0.13, floor: C.at.y }); this.F.scorch(C.at, 0.8, 1.5, C.E.c); this.F.smoke(C.at, 6, 0.5, { cols: C.E.s }); }
    else if (/fire|hell/.test(C.L.el)) { this.F.smoke(C.to, 7, 0.3); this.F.scorch(C.at, 0.8, 1.6); }
  }
  async f_lance(C) { const F = this.F; await F.shaft(C.hand, C.to, C.E, { len: 1.9 + C.rk * 0.35, w: 0.2 + C.rk * 0.05 }); this.pop(C); F.streaks(C.hand, C.to, C.E, 8, 0.25); if (/cold|earth|bone/.test(C.L.el)) this.v.vfx.burst(C.to, 16, { col: C.E.s, glow: false, speed: 4, up: 1, g: 9, life: 0.7, size: 0.12, floor: C.at.y }); }
  async f_darts(C) { const n = 3 + (C.seed % 3) + C.rk, side = V(C.fwd.z, 0, -C.fwd.x), all = []; for (let i = 0; i < n; i++) all.push(this.v.wait(i * 0.05).then(() => this.F.shaft(C.hand.clone().addScaledVector(side, (i - (n - 1) / 2) * 0.22).setY(C.hand.y + rnd(-0.1, 0.35)), C.to.clone().add(V(rnd(-0.15, 0.15), rnd(-0.25, 0.25), rnd(-0.15, 0.15))), C.E, { len: 1, w: 0.12, rate: 40 })).then(() => this.F.sparks(C.to, 5, C.E, { size: 0.07 }))); await all[0]; }
  async f_skull(C) { const T = 0.42; this.F.skull(C.hand, C.to, 1.15 + C.rk * 0.2, C.E, T); await this.v.wait(T); this.pop(C); this.F.smoke(C.to, 8, 0.4, { cols: C.E.s }); }
  async f_blade(C) { const T = 0.3, go = C.to.clone().sub(C.hand); for (let i = 0; i < 1 + (C.seed % 2) + (C.rk > 1 ? 1 : 0); i++) this.F.cut(C.hand, C.yaw, { E: C.E, r: 1.5, arc: 2.2, w: 0.34, life: T, go, tilt: i ? -0.7 : 0.4 + (C.seed % 5) * 0.12, sweep: 0.3 }); await this.v.wait(T * 0.7); this.pop(C); }
  async f_cards(C) { const { v } = this, n = 3 + C.rk * 2; const all = Array.from({ length: n }, (_, i) => v.wait(i * 0.05).then(() => this.card(C.hand, C.to.clone().add(V(rnd(-0.3, 0.3), rnd(-0.4, 0.4), rnd(-0.3, 0.3))), i + C.seed))); if (C.L.el === 'negative') this.F.hand(C.at, 1, EL.negative, 0.9, { yaw: C.yaw }); await all[0]; this.F.cut(C.to, C.yaw, { E: C.E, r: 0.9, tilt: rnd(-0.6, 0.6) }); this.F.sparks(C.to, 14, C.E); }
  async f_cardrain(C) { const { v } = this, n = 26 + C.rk * 6; for (let i = 0; i < n; i++) v.wait(i * 0.014).then(() => { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * C.r, q = V(C.c.x + Math.cos(a) * d, C.c.y + 0.1, C.c.z + Math.sin(a) * d); if (v.b) this.card(up(q, 6).add(V(1, 0, 1)), q, i, 380); }); await v.wait(0.45); this.boom(C, 0.6); }

  // -- rays, streams
  async f_beam(C) { const F = this.F, b = C.len ? this.end3(C) : C.to, T = 0.42 + C.rk * 0.08; F.beam(C.hand, b, 0.2 + C.rk * 0.08, C.E, T); this.v.shake(0.1 + C.rk * 0.08); if (C.L.el === 'lightning') for (let i = 0; i < 3; i++) this.v.vfx.bolt(C.hand, b, C.E.b, T * 0.8, { jag: 1.3 }); await this.v.wait(0.1); F.shell(b, 0.6 + C.rk * 0.3, C.E, 0.35); F.sparks(b, 20, C.E); if (C.L.el === 'cold') F.spikes(C.len ? this.along(C, 9) : this.spots(C.at, 0.6, 5), C.E, 0.9, { h: 0.7, seed: C.seed }); }
  async f_breath(C) {
    const { v, F } = this, d = C.fwd, L = C.len || Math.max(2.5, C.m.position.distanceTo(C.c)), T = 0.45 + C.rk * 0.08, from = up(C.hand, 0.15), solid = /acid|poison|cold/.test(C.L.el);
    F.stream(T, 260, () => { const s = rnd(-0.36, 0.36), sp = L * rnd(1.8, 2.5), cx = d.x * Math.cos(s) + d.z * Math.sin(s), cz = d.z * Math.cos(s) - d.x * Math.sin(s); v.vfx.p({ x: from.x, y: from.y, z: from.z, vx: cx * sp, vy: rnd(-1.6, 0.9), vz: cz * sp, g: solid ? 1.5 : -0.8, drag: 1.7, life: rnd(0.4, 0.7), size: 0.14, size1: 0.5, col: pick([C.E.a, C.E.a, C.E.b]), glow: !(solid && Math.random() < 0.4), floor: C.c.y }); });
    F.rings(from, d, C.E, 4, T, { reach: L, r: 1.2 }); v.shake(0.14 + C.rk * 0.06);
    await v.wait(T * 0.6); if (!C.len) this.pop(C); if (C.L.el === 'cold') F.spikes(this.along(C, 12, 0.9), C.E, 1, { h: 0.8, seed: C.seed });
  }
  async f_wave(C) { // a wall of it that rolls out along the ground
    const { v, F } = this, L = C.len || Math.max(2, C.m.position.distanceTo(C.c)), T = 0.5, n = 16 + C.rk * 5, pts = this.along({ ...C, len: L }, n, 0.8);
    if (/fire|hell/.test(C.L.el)) { pts.forEach((p, i) => F.later((i / n) * T, () => { F.column(p, 0.36, 2 + C.rk * 0.4, C.E, 0.55, { rise: true }); F.smoke(p, 2, 0.3); })); F.stream(T, 90, (k) => { const p = pts[Math.min(n - 1, (k * n) | 0)]; F.sparks(up(p, 0.4), 2, C.E, { g: -1, up: 2 }); }); }
    else { const a = up(C.m.position, 0.9), g = C.fwd.clone().multiplyScalar(L); for (let i = 0; i < 3; i++) F.later(i * 0.07, () => F.cut(a, C.yaw, { E: C.E, r: 1.3 + i * 0.2, arc: 2.2, w: 0.35, life: T, go: g, sweep: 0.2 })); pts.forEach((p, i) => F.later((i / n) * T, () => F.rubble(p, 2, 0.4, C.E.s))); }
    v.shake(0.2 + C.rk * 0.06); await v.wait(T * 0.62); this.boom(C, 0.8, up(C.at, 0.2));
  }
  async f_dragon(C) { // lightning (or fire, or ice) in the shape of a dragon; the chained kind leaps on from one to the next
    const { v, F } = this, hit = (p) => { F.shell(p, 1, C.E, 0.35); F.sparks(p, 26, C.E, { speed: 6 }); if (C.L.el === 'lightning') for (let i = 0; i < 3; i++) v.vfx.bolt(p, V(p.x + rnd(-1.4, 1.4), C.c.y, p.z + rnd(-1.4, 1.4)), C.E.b, 0.3); };
    this.dusk(0.35 + C.rk * 0.08, 1.2);
    const foes = C.wide ? v.b.units.filter((q) => q.alive && q.side !== C.u.side && Math.hypot(q.x - C.e.tx, q.z - C.e.tz) <= (C.ab.aoe || 0) + 0.7).slice(0, 5).map((q) => v.models.get(q.uid)).filter(Boolean) : [], end = C.len ? this.end3(C) : C.to, T = 0.75;
    F.dragon(C.hand, end, C.E, T, { w: 0.24 + C.rk * 0.05, seed: C.seed % 7 }); v.shake(0.2);
    if (C.L.el === 'lightning') F.stream(T * 0.62, 26, (k) => { const q = C.hand.clone().lerp(end, k).add(V(rnd(-0.6, 0.6), rnd(-0.2, 0.9), rnd(-0.6, 0.6))); v.vfx.bolt(q, V(q.x + rnd(-1.6, 1.6), C.c.y + rnd(0, 0.6), q.z + rnd(-1.6, 1.6)), pick([C.E.a, C.E.b]), 0.16, { jag: 1.2 }); });
    await v.wait(T * 0.62); hit(end);
    let from = end; for (const f of foes) { const p = v.chest(f); if (p.distanceTo(from) < 0.4) continue; F.dragon(from, p, C.E, 0.4, { w: 0.2, seed: 2 }); F.later(0.25, () => hit(p)); from = p; }
    if (foes.length > 1) await v.wait(0.2); this.boom(C);
  }
  async f_bird(C) { const T = 0.62, F = this.F; this.dusk(0.45, 1.3); F.bird(up(C.hand, 0.8), up(C.at, 0.5), C.E, T); await this.v.wait(T); await this.f_burst(C, true); }
  async f_bolts(C) { const { v, F } = this, n = C.wide ? 4 + C.rk * 2 : 1 + C.rk, S = C.wide ? this.spots(C.c, C.r, n) : Array.from({ length: n }, () => C.at); this.dusk(0.4, 0.9); F.circle(up(C.c, 6.5), C.r + 0.6, C.E, 0.9, { kind: C.L.circle || 'arcane', seed: C.seed, y: 0 }); await v.wait(0.16); S.forEach((p, i) => F.later(i * 0.05, () => { v.vfx.bolt(up(p, 6.6), up(p, 0.1), C.E.b, 0.32, { width: 0.07, jag: 1.3 }); v.vfx.bolt(up(p, 6.6), up(p, 0.1), C.E.a, 0.36, { width: 0.035, jag: 2 }); v.vfx.glow(up(p, 0.8), 2.6, C.E.a, 0.22); F.sparks(up(p, 0.2), 8, C.E, { speed: 6 }); F.scorch(p, 0.5, 1.4); })); await v.wait(0.08); this.boom(C); }
  async f_ignite(C) { // a flame no bigger than a fingertip, and then the whole of them
    const { v, F } = this; const s = new THREE.Vector3().copy(C.hand); await F.orb(s, C.to, { ...C.E, b: 0x1a0406 }, 0.2, { rate: 30, arc: 0.15 }); await v.wait(0.14); this.dusk(0.55, 1);
    F.column(C.at, 0.75 + (C.wide ? C.r * 0.5 : 0), 4.4, { a: 0xff2a1a, b: 0x2a0406 }, 0.9, { rise: true }); F.column(C.at, 0.45, 3, { a: 0xff7a2a, b: 0xff3a1a }, 0.8, { rise: true }); F.shock(C.at, 1.8, C.E, 0.5); F.stream(0.7, 70, () => F.sparks(up(C.at, rnd(0.2, 2)), 1, C.E, { g: -2, up: 2, speed: 1.4, size: 0.15 })); F.scorch(C.at, 1.1, 2.4); F.smoke(up(C.at, 2), 10, 0.5); this.boom(C, 1.1, C.at);
  }
  // -- out of the sky
  async f_pillar(C) {
    const { v, F } = this, r = C.wide ? C.r : 0.7, dark = /neg|shad/.test(C.L.el), E = C.E; if (C.rk >= 2) this.dusk(0.3 + C.rk * 0.1, 1.1);
    F.circle(C.wide ? C.c : C.at, r + 0.5, E, 1.1, { kind: C.L.circle || 'arcane', seed: C.seed }); F.circle(up(C.wide ? C.c : C.at, 7), r + 0.7, E, 1.1, { kind: C.L.circle || 'arcane', seed: C.seed + 1, y: 0 });
    await v.wait(0.18 + C.rk * 0.05); const p = C.wide ? C.c : C.at;
    F.column(p, r, 9, dark ? { ...E, b: E.c } : E, 0.7 + C.rk * 0.08, /fire|hell/.test(C.L.el) ? { rise: true } : {}); F.shock(p, r + 1, E); F.rise(p, r, 24 + C.rk * 8, E, { v: 2 }); if (/fire|hell/.test(C.L.el)) { F.scorch(p, r + 0.4); F.smoke(p, 12, r); } else F.shafts(p, r + 0.6, 7, E, 5, 0.9);
    if (C.e.ability === 'uriel') F.wings(up(p, 1.2), C.yaw + Math.PI, 2, E, 1.3, { s: 2.6 });
    this.boom(C, 1, p);
  }
  async f_meteor(C) { const { v, F } = this, small = C.L.el !== 'fire' || C.rk < 4, n = small ? 4 + C.rk : 1, S = small ? this.spots(C.c, C.r * 0.8, n) : [C.c]; this.dusk(0.2 + C.rk * 0.12, 1.4); F.circle(up(C.c, 11), C.r + 1, C.E, 1.1, { kind: C.L.circle || 'arcane', seed: C.seed, y: 0 }); const T = small ? 0.42 : 0.72;
    const land = (p) => { F.shock(p, small ? 1.6 : C.r + 2.2, C.E, 0.6); F.cracks(p, small ? 0.9 : C.r + 1, C.E, 1.8, { seed: C.seed }); F.rubble(p, small ? 10 : 44, small ? 0.6 : C.r, C.E.s, { up: small ? 0.8 : 1.4 }); F.shell(p, small ? 0.9 : C.r + 0.8, C.E, 0.45, { half: true }); F.smoke(p, small ? 4 : 26, small ? 0.4 : C.r); v.shake(small ? 0.2 : 0.8); };
    S.forEach((p, i) => F.later(i * 0.07, () => { F.meteor(p, small ? 0.55 : 1.7, C.E, T, { seed: C.seed + i, from: small ? V(p.x + 3, p.y + 9, p.z - 2) : null }); F.later(T, () => land(p)); })); await v.wait(T + 0.03); this.boom(C, small ? 0.8 : 1.6); }
  async f_rain(C) { const { v, F } = this, k = { cold: 'hail', earth: 'stone', blood: 'drop', steel: 'blade', holy: 'blade', negative: 'needle', hellfire: 'stone', fire: 'stone' }[C.L.el] || 'needle', E = C.E; this.dusk(0.2 + C.rk * 0.1, 1); F.circle(up(C.c, 8), C.r + 0.8, E, 1.1, { kind: C.L.circle || 'arcane', seed: C.seed, y: 0 }); await v.wait(0.14); F.fall(C.c, C.r, 26 + C.rk * 14, E, { kind: k, light: k === 'needle' || C.L.el === 'holy', span: 0.55 }); await v.wait(0.26); this.boom(C, 0.7); F.shock(C.c, C.r + 0.5, E, 0.5); }
  async f_hammer(C) { const { v, F } = this; const T = 0.95, t = F.great(C.at, 0.75 + C.rk * 0.12, C.E, T, 'hammer', C.yaw + 1.57); await v.wait(t); F.shock(C.at, 2, C.E); F.cracks(C.at, 1.3, C.E); F.rubble(C.at, 12, 0.7, [0x7a6a58, 0x5a4a3a]); this.boom(C, 1.2, C.at); }
  async f_greatsword(C) { const { v, F } = this, axe = C.L.el === 'trick', p = C.wide ? C.c : C.at, T = 1.35; this.dusk(0.7, 1.7); F.circle(p, C.r + 1, C.E, T + 0.3, { kind: C.L.circle || 'arcane', seed: C.seed }); const t = F.great(p, axe ? 1.1 : 1.35, C.E, T, axe ? 'axe' : 'sword', C.yaw + 1.57); await v.wait(t); F.shock(p, 3.4, C.E, 0.6); F.cracks(p, 2.4, C.E, 1.8, { seed: C.seed }); F.column(p, 0.35, 8, C.E, 0.4); F.rubble(p, 30, 1.4, [0x7a6a58, 0x5a4a3a]); if (axe) for (let i = 0; i < 12; i++) this.card(up(p, 0.5), V(p.x + rnd(-3, 3), p.y + rnd(0.2, 2), p.z + rnd(-3, 3)), i, 500); this.boom(C, 1.7, p); }
  async f_sun(C) { const { v, F } = this, dark = /neg/.test(C.L.el); F.orbAbove(C.c, 0.7 + C.rk * 0.12, C.E, 1.5, { h: 4.6 }); F.shafts(C.c, C.r + 0.8, 5, C.E, 12, 1.3); await v.wait(0.4); F.shell(C.c, C.r + 1, C.E, 0.6, { half: true, dark }); F.rise(C.c, C.r, 30, C.E); if (C.ab.power) this.boom(C, 0.8); }

  // -- out of the ground
  async f_spikes(C) { const { v, F } = this, pts = C.len ? this.along(C, 14 + C.rk * 3, 0.5) : this.spots(C.wide ? C.c : C.at, C.wide ? C.r : 0.75, C.wide ? 18 + C.rk * 6 : 8 + C.rk), n = pts.length; F.cracks(C.wide ? C.c : C.at, C.wide ? C.r : 1, C.E, 1.2, { seed: C.seed }); F.spikes(pts, C.E, 1.25 + C.rk * 0.1, { h: (/nature|poison/.test(C.L.el) ? 1.1 : 1.45) + C.rk * 0.2, w: /nature|poison/.test(C.L.el) ? 0.17 : 0.36, lean: /nature|poison/.test(C.L.el) ? 1.3 : 0.6, seed: C.seed, delay: (i) => (C.len ? (i / n) * 0.32 : (i / n) * 0.16) }); await v.wait(C.len ? 0.3 : 0.16); F.rubble(C.wide ? C.c : C.at, 14, C.r, C.E.s); this.boom(C, 0.9, C.at); }
  async f_quake(C) { const { v, F } = this, E = C.L.el === 'gold' || C.L.el === 'steel' ? EL.earth : C.E, big = C.rk >= 4 ? 1.5 : 1; F.cracks(C.c, C.r + 0.6, E, 1.6 * big, { seed: C.seed }); v.shake(0.35 * big); for (let i = 0; i < 3 * big; i++) F.later(i * 0.12, () => { F.shock(C.c, C.r + 0.6 + i * 0.5, E, 0.5); F.rubble(C.c, 14, C.r, E.s); }); await v.wait(0.2 * big); F.spikes(this.spots(C.c, C.r, 14 + C.rk * 6), E, 1.2 * big, { h: 0.9 * big, w: 0.5, seed: C.seed }); this.boom(C, 1.2 * big); }
  async f_hand(C) { const { v, F } = this; F.circle(C.at, 0.95, C.E, 1, { kind: C.L.circle || 'dark', seed: C.seed }); F.hand(C.at, 1.05 + C.rk * 0.12, C.E, 1, { light: /light|spirit/.test(C.L.el), yaw: C.yaw }); await v.wait(0.42); F.sparks(C.to, 18, C.E); F.smoke(C.at, 6, 0.5, { cols: C.E.s }); this.boom(C, 0.7, C.at); }
  async f_hands(C) { const { v, F } = this; F.scorch(C.c, C.r, 1.6, C.E.c); F.circle(C.c, C.r, C.E, 1.2, { kind: C.L.circle || 'dark', seed: C.seed }); this.spots(C.c, C.r, 6 + C.rk * 2).forEach((p, i) => F.later(i * 0.035, () => F.hand(p, 0.6 + (i % 3) * 0.15, C.E, 0.95, { yaw: i }))); await v.wait(0.4); this.boom(C, 0.8); }
  async f_chains(C) { const { v, F } = this; const who = C.wide ? v.b.units.filter((q) => q.alive && q.side !== C.u.side && Math.hypot(q.x - (C.self ? C.u.x : C.e.tx), q.z - (C.self ? C.u.z : C.e.tz)) <= C.ab.aoe + 0.7).slice(0, 5).map((q) => v.models.get(q.uid)).filter(Boolean).map((q) => v.chest(q)) : [C.to]; for (const p of who) F.chains(p, 4 + C.rk, C.E, 1.15 + C.rk * 0.1, { light: /holy|spirit|arcane|gold/.test(C.L.el) }); F.circle(C.wide ? C.c : C.at, C.wide ? C.r : 1.2, C.E, 1.1, { kind: C.L.circle || 'dark', seed: C.seed }); await v.wait(0.32); v.shake(0.16); for (const p of who) F.sparks(p, 8, C.E); }
  async f_graves(C) { const { v, F } = this, E = EL.negative; F.circle(C.c, 1.25 + C.rk * 0.2, E, 1.4, { kind: 'dark', seed: C.seed }); F.scorch(C.c, 1.1, 1.6, 0x0a0410); F.spikes(this.spots(C.c, 1.1, 9, true), EL.bone, 1.2, { h: 0.9 + C.rk * 0.15, w: 0.2, lean: 1, seed: C.seed }); F.hand(C.c, 0.8, EL.bone, 0.9, { yaw: C.yaw }); F.column(C.c, 0.5, 3.4, { a: E.a, b: E.c }, 0.8, { rise: true }); F.rubble(C.c, 12, 0.7, [0x3a3028, 0x5a4a3a]); if (C.rk >= 3) this.dusk(0.5, 1.4); await v.wait(0.4); }

  // -- opening outward, drawn inward
  async f_burst(C, fast) { // it draws in, holds, and goes off
    const { v, F } = this, p = up(C.wide ? C.c : C.at, 0.7), R = C.wide ? C.r + 0.5 : 1.3, solid = /fire|hell/.test(C.L.el); if (!fast) { await F.orb(C.hand, p, C.E, 0.45 + C.rk * 0.12); if (C.rk >= 2) { F.gather(p, R + 1, 24, C.E, 0.16); F.ball(p, 0.3, C.E, 0.18); await v.wait(0.16); } }
    if (C.rk >= 2) this.dusk(0.2 + C.rk * 0.1, 0.8);
    F.ball(p, R * 0.8, C.E, 0.34, { shape: (k) => (k < 0.4 ? 1 - (1 - k / 0.4) ** 3 : 1 - ((k - 0.4) / 0.6) ** 2) }); F.shell(p, R + 0.4, C.E, 0.45); F.shock(C.wide ? C.c : C.at, R + 0.8, C.E, 0.55); F.sparks(p, 34 + C.rk * 10, C.E, { speed: 6, up: 2, size: 0.14 });
    v.vfx.burst(p, 22 + C.rk * 6, { col: [C.E.a, C.E.b, ...C.E.s], glow: false, speed: 5, up: 2.4, g: 5, drag: 1.8, life: 0.75, size: 0.3, size1: 0.06, floor: C.c.y });
    if (solid) { F.smoke(p, 14 + C.rk * 5, R * 0.6); F.scorch(C.wide ? C.c : C.at, R, 2.4); F.rubble(C.wide ? C.c : C.at, 10 + C.rk * 5, R * 0.6, C.E.s); } else if (C.L.el === 'cold') F.spikes(this.spots(C.wide ? C.c : C.at, R, 12), C.E, 1, { h: 0.9, seed: C.seed }); else if (C.L.el === 'lightning') for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; v.vfx.bolt(p, V(p.x + Math.cos(a) * R, C.c.y + 0.1, p.z + Math.sin(a) * R), C.E.b, 0.32); } else if (/acid|poison/.test(C.L.el)) { F.scorch(C.c, R, 2, C.E.c); v.vfx.burst(p, 26, { col: C.E.s, glow: false, speed: 4, up: 2, g: 9, life: 1, size: 0.15, floor: C.c.y }); }
    this.boom(C, 1.1);
  }
  async f_nova(C) { const { v, F } = this, p = up(C.c, 0.9), dark = /neg|shad|blood/.test(C.L.el); F.gather(p, C.r + 1, 40, C.E, 0.2); if (C.rk >= 2) this.dusk(0.4, 0.9); await v.wait(0.18); F.shell(p, C.r + 0.7, C.E, 0.55, { dark }); F.later(0.08, () => F.shell(p, C.r + 0.3, C.E, 0.5, { dark })); F.shock(C.c, C.r + 0.9, C.E, 0.55); F.sparks(p, 40, C.E, { speed: 7, g: 1 }); await v.wait(0.1); this.boom(C); }
  async f_implode(C) { const { v, F } = this, p = up(C.at, 1); this.dusk(0.65, 1.2); const blue = C.L.el === 'lapse'; F.ball(p, blue ? 1.25 : 1.6, blue ? C.E : { ...C.E, b: C.E.c }, 0.6, { shape: (k) => 1 - k * (blue ? 0.7 : 0.92), dark: !blue }); // (Blue is a light that pulls, not a hole)
    F.stream(0.5, 160, () => F.gather(p, 3, 1, C.E, 0.35)); for (let i = 0; i < 3; i++) F.later(i * 0.12, () => v.vfx.ring(C.at, 2.6, 0.1, C.E.a, 0.4)); await v.wait(0.58); F.shell(p, 2.2, C.E, 0.4); F.sparks(p, 50, C.E, { speed: 8 }); this.boom(C, 1.5, C.at); }
  async f_blackhole(C) { const { v, F } = this, p = up(C.wide ? C.c : C.at, 1.5), T = 1.1 + C.rk * 0.08, E = C.E; this.dusk(0.6, T + 0.3); F.ball(p, 0.75 + C.rk * 0.1, { ...E, c: 0x000000 }, T, { dark: true }); for (let i = 0; i < 3; i++) F.circle(p, 1.3 + i * 0.45, E, T, { kind: 'spirit', seed: C.seed + i, y: 0, spin: 7 - i * 2, dir: V(0.25 * (i - 1), 1, 0.3), glow: 0.1 }); F.stream(T * 0.85, 150, () => { const a = Math.random() * TAU, d = C.r + 1.4, t = 0.5; v.vfx.p({ x: p.x + Math.cos(a) * d, y: C.c.y + rnd(0, 1.5), z: p.z + Math.sin(a) * d, vx: (-Math.cos(a) * d - Math.sin(a) * 2) / t, vy: 1.2 / t * rnd(0.3, 1), vz: (-Math.sin(a) * d + Math.cos(a) * 2) / t, life: t, size: 0.15, size1: 0.03, col: pick([E.a, E.b, 0xffffff]) }); }); F.stream(T * 0.6, 30, () => F.rubble(C.c, 1, C.r, [0x5a4a3a, 0x3a3028], { up: 0.9 })); await v.wait(T * 0.62); this.boom(C, 1.2); await v.wait(0.05); }
  async f_vortex(C) { const { v, F } = this, c = C.wide ? C.c : C.at, R = C.wide ? C.r : 0.9, T = 0.95 + C.rk * 0.12; if (C.rk >= 2) this.dusk(0.15 + C.rk * 0.12, T); F.vortex(c, R, 3.4 + C.rk * 0.8, C.E, T, { seed: C.seed }); if (C.L.el === 'lightning') for (let i = 0; i < 5; i++) F.later(i * 0.1, () => { const a = Math.random() * TAU; v.vfx.bolt(up(c, 5), V(c.x + Math.cos(a) * R, c.y, c.z + Math.sin(a) * R), C.E.b, 0.25, { jag: 1.5 }); }); if (C.L.el === 'cold') F.fall(c, R, 22, C.E, { kind: 'hail', span: 0.7 }); v.shake(0.15); await v.wait(T * 0.42); if (C.ab.power) this.boom(C, 0.8); }
  async f_swarm(C) { const { v, F } = this, c = C.wide ? C.c : C.at, T = 1 + C.rk * 0.12; if (C.rk >= 3) this.dusk(0.6, T); F.swarm(c, C.wide ? C.r : 0.8, 2.2, C.E, T, { n: 90 + C.rk * 40, from: C.self ? null : C.hand, cols: C.L.el === 'spirit' || C.L.el === 'poison' ? C.E.s : [0x14101a, 0x2a2430, C.E.s[1]] }); F.scorch(c, C.wide ? C.r : 1, T, C.E.c); await v.wait(0.42); if (C.ab.power) this.boom(C, 0.5); }
  async f_cloud(C) { const { v, F } = this, c = C.wide ? C.c : C.at, R = C.wide ? C.r : 0.8, cols = C.L.el === 'arcane' || C.L.el === 'gold' ? [C.E.a, C.E.b, 0xffffff] : [...C.E.s]; if (!C.self) await F.orb(C.hand, up(c, 0.4), C.E, 0.35); F.stream(0.7, 70 + R * 14, () => { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R; v.vfx.p({ x: c.x + Math.cos(a) * d * 0.5, y: c.y + rnd(0.1, 0.5), z: c.z + Math.sin(a) * d * 0.5, vx: Math.cos(a) * d, vz: Math.sin(a) * d, vy: rnd(0.2, 0.9), g: -0.15, drag: 1.2, life: rnd(0.9, 1.5), size: 0.18, size1: 0.62, col: pick(cols), glow: false }); }); F.shell(up(c, 0.3), R, C.E, 0.7, { half: true, a: 0.25 }); v.sfx('debuff', {}, c); await v.wait(0.22); if (C.ab.power) this.boom(C, 0.4); }

  // -- on the mind, by the voice, by a look
  async f_voice(C) { const { v, F } = this, a = up(C.m.position, (C.m.userData.height || 1.8) * 0.85), foe = C.ab.kind !== 'buff'; if (C.self || (C.wide && !C.len && C.ab.target === 'self')) { for (let i = 0; i < 3; i++) F.later(i * 0.1, () => { F.shock(C.m.position, C.r + 0.4, C.E, 0.55, { dust: i === 0, h: 1.2 }); F.shell(a, C.r * (0.7 + i * 0.15), C.E, 0.5, { a: 0.18 }); }); } else { const d = C.to.clone().sub(a), L = d.length(); d.normalize(); F.rings(a, d, C.E, 6, 0.65, { reach: C.len || L, r: 1.2 + C.r * 0.8 }); } v.shake(0.12 + C.rk * 0.06); if (C.ab.school === 'song') v.vfx.notes(C.wide ? C.c : C.at, C.E.a, 16); await v.wait(0.3); if (C.ab.power) { F.shell(C.wide ? up(C.c, 0.8) : C.to, C.wide ? C.r : 0.8, C.E, 0.35); this.boom(C, 0.6); } else if (foe) v.sfx('debuff', {}, C.at); }
  who(C) { const v = this.v; return C.wide ? v.b.units.filter((q) => q.alive && q.side !== C.u.side && Math.hypot(q.x - (C.self ? C.u.x : C.e.tx), q.z - (C.self ? C.u.z : C.e.tz)) <= C.ab.aoe + 0.7).slice(0, 6).map((q) => v.models.get(q.uid)).filter(Boolean) : C.tm ? [C.tm] : []; }
  async f_mind(C) { const { v, F } = this, W = this.who(C); if (C.wide) F.circle(C.c, C.r, C.E, 1.1, { kind: 'spirit', seed: C.seed }); for (const t of W) { const h = up(t.position, (t.userData.height || 1.8) + 0.25), eye = up(C.hand, 0.5); F.many(F.g.hoop, new THREE.MeshBasicMaterial({ color: C.E.a, transparent: true, depthWrite: false, toneMapped: false }), 6, 0.95, (d, i, k, tt) => { const u = (k * 1.6 + i * 0.2) % 1; d.position.copy(h); d.position.y -= u * 0.9; d.rotation.set(Math.PI / 2 + Math.sin(tt * 3 + i) * 0.25, 0, 0); d.scale.setScalar((0.25 + Math.sin(u * Math.PI) * 0.75) * Math.sin(Math.min(1, k * 1.02) * Math.PI) + 1e-4); }); F.beam(eye, h, 0.05, C.E, 0.45); F.sigil(h, 0.9, C.E, 0.9, { kind: C.L.circle || 'spirit', seed: C.seed }); F.rise(t.position, 0.6, 12, C.E); } v.sfx('debuff', {}, C.at); await v.wait(0.35); if (C.ab.power) for (const t of W) { F.shell(up(t.position, 1.6), 0.6, C.E, 0.3); F.sparks(up(t.position, 1.6), 12, C.E); } }
  async f_gaze(C) { const { v, F } = this, back = C.m.position.clone().addScaledVector(C.fwd, -0.9); back.y += (C.m.userData.height || 1.8) + 1.1; const s = 0.8 + C.rk * 0.35; if (C.rk >= 2) this.dusk(0.45, 1.1); F.eyes(back, C.fwd, s, C.E, 1); F.smoke(up(C.m.position, 1), 8, 0.7, { cols: C.E.s }); await v.wait(0.32); for (const t of this.who(C)) { F.circle(t.position.clone(), 0.75, C.E, 0.8, { kind: C.L.circle || 'dark', seed: C.seed }); F.gather(v.chest(t), 1.4, 14, C.E, 0.3); } v.sfx('debuff', {}, C.at); }
  async f_sigil(C) { const { v, F } = this; for (const t of this.who(C).length ? this.who(C) : [null]) { const p = t ? up(t.position, (t.userData.height || 1.8) * 0.75) : C.to; F.sigil(p, 2.1 + C.rk * 0.3, C.E, 0.85, { kind: C.L.circle || 'dark', seed: C.seed }); if (t) F.gather(p, 1.3, 10, C.E, 0.3); } if (C.rk >= 3) this.dusk(0.5, 1); v.sfx('debuff', {}, C.at); await v.wait(0.45); }
  async f_strings(C) { const { v, F } = this; for (const t of this.who(C)) F.strings(v.chest(t), 3, C.E, 1.3); await v.wait(0.4); v.sfx('debuff', {}, C.at); }
  async f_dream(C) { const { v, F } = this, E = C.E; this.dusk(0.7, 1.6); F.orbAbove(C.c, 1, E, 1.6, { moon: true, h: 5 }); for (let i = 0; i < 3; i++) F.circle(up(C.c, i * 0.8), Math.min(5, C.r) * (1 - i * 0.2), E, 1.5, { kind: C.L.circle || 'spirit', seed: C.seed + i, spin: i % 2 ? 2 : -2, glow: 0.2 }); F.swarm(C.c, Math.min(5, C.r), 2.6, E, 1.4, { n: 80, s: 0.8, cols: [E.a, E.b, E.s[0]] }); for (const t of this.who(C)) F.sigil(up(t.position, 1.7), 1.2, E, 1.2, { kind: C.L.circle || 'spirit', seed: C.seed }); v.sfx('debuff', {}, C.c); await v.wait(0.7); if (C.ab.power) this.boom(C, 0.6); }

  // -- death, blood, time, and the great ones
  async f_drain(C) { const { v, F } = this, a = C.to, b = v.chest(C.m), T = 0.75, mid = up(a.clone().add(b).multiplyScalar(0.5), 0.7); F.sigil(a, 1.6, C.E, 0.7, { kind: C.L.circle || 'blood', seed: C.seed }); await v.wait(0.12); F.stream(T, 120, () => { const t = 0.5, u = Math.random(), g = 3; v.vfx.p({ x: a.x + rnd(-0.2, 0.2), y: a.y + rnd(-0.3, 0.3), z: a.z + rnd(-0.2, 0.2), vx: (b.x - a.x) / t, vy: (b.y - a.y) / t + g * t / 2 + (mid.y - a.y) * u * 0.5, vz: (b.z - a.z) / t, g, life: t, size: 0.2, size1: 0.07, col: pick([C.E.a, C.E.b, C.E.a]) }); }); if (C.wide) for (const t of this.who(C)) F.gather(v.chest(t), 1, 8, C.E, 0.3); await v.wait(0.22); F.later(0.4, () => v.vfx.glow(b, 1.6, C.E.a, 0.4)); if (C.ab.power) this.v.shake(0.12); }
  async f_reaper(C) { // a shape in the dark behind them, and one stroke
    const { v, F } = this, p = C.wide ? C.c : C.at, back = up(p.clone().addScaledVector(C.fwd, 0.9), 0); this.dusk(0.55 + C.rk * 0.06, 1.3); F.circle(p, C.wide ? C.r : 1.3, C.E, 1.3, { kind: 'dark', seed: C.seed }); F.eyes(up(back, 2.75), C.fwd.clone().negate(), 0.34, { a: C.E.a, b: 0xffffff }, 1.1); F.stream(0.7, 60, () => v.vfx.p({ x: back.x + rnd(-0.45, 0.45), y: back.y + rnd(0, 2.9), z: back.z + rnd(-0.45, 0.45), vy: rnd(0, 0.5), g: 0, drag: 1, life: 0.7, size: 0.38, size1: 0.6, col: pick([0x08060c, 0x140c1c, 0x1c1228]), glow: false })); await v.wait(0.42); F.cut(up(p, 1.2), C.yaw + Math.PI, { E: C.E, r: 2.2, arc: 3.4, w: 0.4, tilt: 0.35, life: 0.36, sweep: 2.4 }); await v.wait(0.08); F.gather(up(p, 1), 1.6, 26, C.E, 0.3); this.boom(C, 1, p); }
  async f_heart(C) { const { v, F } = this, p = C.hand.clone().addScaledVector(C.fwd, 0.35); p.y += 1.35; this.dusk(0.78, 1.3); this.light(p, 0xff2040, 1.1, 0.7); const T = 1; F.heart(p, 1.3, C.E, T); F.many(F.g.box, new THREE.MeshBasicMaterial({ color: 0xc01030, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), 16, 0.6, (d, i, k, t) => { const f = (i + (t * 9) % 1) / 16; d.position.copy(p).lerp(C.to, f); d.position.y += Math.sin(f * Math.PI) * 0.5 + Math.sin(f * 20 + t * 12) * 0.06; d.scale.setScalar(0.07 * Math.min(1, k * 5)); }); F.circle(C.at, 0.9, C.E, 1.1, { kind: 'dark', seed: C.seed }); v.sfx('heartbeat', {}, C.m); await v.wait(T * 0.6); v.vfx.burst(p, 34, { col: [0xb01024, 0x6a0814, 0xe03040], glow: false, speed: 3.4, up: 1, g: 9, life: 0.8, size: 0.1, floor: C.m.position.y }); v.vfx.burst(C.to, 26, { col: [0xb01024, 0x6a0814], glow: false, speed: 2.6, up: 1.4, g: 9, life: 0.8, size: 0.11, floor: C.at.y }); F.shell(C.to, 0.9, C.E, 0.35, { dark: true }); this.boom(C, 1, C.at); }
  async f_clock(C) { const { v, F } = this, d = C.fwd, p = C.m.position.clone().addScaledVector(d, -1.4), T = 1.35 + C.rk * 0.08; p.y += 2.7; this.dusk(0.72, T); F.clock(p, d, 2.1 + C.rk * 0.15, C.E, T, { stop: C.e.ability === 'time_stop' }); F.circle(C.m.position.clone(), 1.6, C.E, T, { kind: C.L.circle || 'arcane', seed: C.seed }); v.sfx('clock', {}, C.m); await v.wait(T * 0.62); F.shell(up(C.m.position, 1), Math.min(9, C.r + 2), C.E, 0.7, { a: 0.3 }); v.shake(0.2); v.hitstop(C.rk >= 4 ? 0.4 : 0.1); for (const t of C.ab.kind === 'buff' ? [] : this.who(C)) F.circle(t.position.clone(), 0.8, C.E, 1, { kind: C.L.circle || 'arcane', seed: C.seed, spin: 0 }); }
  async f_bell(C) { const { v, F } = this, p = up(C.at, 2.9), T = 1.2; F.bell(p, 0.85 + C.rk * 0.12, C.E, T); v.sfx('bell', {}, C.at); for (let i = 0; i < 3; i++) F.later(0.22 + i * 0.24, () => { v.vfx.ring(up(C.at, 2.4), 0.4, 3, C.E.b, 0.5, { inner: 0.92 }); F.shock(C.at, 1.8, C.E, 0.4, { dust: false }); }); await v.wait(0.46); if (C.ab.power) this.boom(C, 0.8, C.at); else v.sfx('debuff', {}, C.at); }
  // cuts nobody sees coming: thin, one after another, over everyone they are meant for. No two skills lay them the same
  // way (crossed, side by side, or all about), and one that takes in ground cuts the ground too
  async f_slash(C) {
    const { v, F } = this, many = typeof C.ab.hits === 'number' ? C.ab.hits : 0, st = C.e.stop, W = this.who(C).map((m) => (st ? v.chest(m).add(st) : v.chest(m))), len = (1.7 + C.rk * 0.3) * (st ? 0.55 : 1), first = (C.seed % 9) * Math.PI / 9 - 1.2, how = (C.seed >> 4) % 3;
    if (C.len) this.along(C, 5 + C.rk).forEach((p) => W.push(up(p, 0.7))); else if (C.wide) this.spots(C.c, C.r, 3 + C.rk * 2).forEach((p) => W.push(up(p, 0.5 + (p.x * 7 % 1) * 0.9))); else if (!W.length) W.push(C.to);
    const n = many > 1 ? Math.min(5, many) : C.wide || C.len ? 1 : 2 + (C.rk > 1 ? 1 : 0), side = V().setFromMatrixColumn(v.r.camera.matrixWorld, 0).setY(0).normalize(); // (laid across the eye: edge on, a cut is only a stroke)
    this.dusk(0.3 + C.rk * 0.1, 0.9);
    const one = (p, i, j) => { const a = first + (how === 0 ? i * Math.PI / 2 + (i > 1 ? 0.5 : 0) : how === 1 ? 0 : i * 2.4) + (C.wide || C.len ? j * 1.9 : 0), at = how === 1 ? up(p.clone().addScaledVector(side, (i - (n - 1) / 2) * 0.35), (i - (n - 1) / 2) * 0.3) : p, d = side.clone().multiplyScalar(Math.cos(a)).add(V(0, Math.sin(a), 0)).addScaledVector(C.fwd, rnd(-0.25, 0.25)).multiplyScalar(len * rnd(0.85, 1.15)); F.line(at.clone().add(d), at.clone().sub(d), 0.075 + C.rk * 0.018, C.E, 0.5, { open: true, black: true, flat: 0.5 }); F.sparks(at, 7, C.E, { speed: 5, size: 0.1 }); };
    await v.wait(0.1);
    for (let i = 0; i < n; i++) { W.forEach((p, j) => F.later(j * 0.035 + 0.01, () => one(p, i, j))); v.sfx('swing', { heavy: i === n - 1 }, C.m); await v.wait(many > 1 ? 0.09 : 0.07); if (i === 0) v.hitstop(0.05); }
    F.cracks(C.wide ? C.c : C.at, C.wide ? Math.min(3.4, C.r) : 1.1, C.E, 1.1, { seed: C.seed }); this.boom(C, 0.8, C.wide ? C.c : C.at);
  }
  async f_cut(C) { // the space itself is cut, and hangs open
    const { v, F } = this, p = C.to, s = (C.seed % 2 ? 1 : -1), side = V(C.fwd.z, 0, -C.fwd.x), a = p.clone().addScaledVector(side, 2.7 * s).add(V(0, 4.2, 0)), b = p.clone().addScaledVector(side, -2.1 * s).add(V(0, -1.6, 0)); this.dusk(0.82, 1.2); await v.wait(0.16); v.sfx('swing', { heavy: true }, C.m); F.line(a, b, 0.5, C.E, 1.15, { open: true, black: true, flat: 0.4 }); v.hitstop(0.16); await v.wait(0.13); F.streaks(a, b, C.E, 14, 0.4); for (let i = 0; i < 40; i++) { const q = a.clone().lerp(b, Math.random()); v.vfx.p({ ...q, vx: C.fwd.x * rnd(-3, 3) + rnd(-1, 1), vy: rnd(-1.5, 2.5), vz: C.fwd.z * rnd(-3, 3) + rnd(-1, 1), g: 0, drag: 1.6, life: 0.8, size: 0.13, col: pick([0x020108, 0x1a1440, 0x5a9aff]), glow: Math.random() < 0.4 }); } F.cracks(C.at, 1.8, C.E, 1.4, { seed: C.seed }); this.boom(C, 1.5, C.at); }
  async f_erase(C) { const { v, F } = this, p = C.at; this.dusk(0.92, 1.6); F.dome(p, 1.8, C.E, 1.2, { kind: C.L.circle || 'holy', seed: C.seed }); F.stream(0.7, 120, () => F.gather(up(p, 1), 3, 1, C.E, 0.4)); await v.wait(0.72); F.column(p, 1, 14, C.E, 0.8); F.shell(up(p, 1), 4, C.E, 0.7); for (let i = 0; i < 60; i++) v.vfx.p({ x: p.x + rnd(-0.5, 0.5), y: p.y + rnd(0, 2), z: p.z + rnd(-0.5, 0.5), vy: rnd(0.5, 3), vx: rnd(-0.6, 0.6), vz: rnd(-0.6, 0.6), g: -0.5, life: rnd(0.8, 1.6), size: 0.1, size1: 0.01, col: pick([0xffffff, C.E.b]) }); this.boom(C, 1.8, p); }
  async f_fallen(C) { // a dome of circles over the place, then a light nothing can be seen in, and the ground gone to glass
    const { v, F } = this, p = C.c, E = { a: 0x7ab8ff, b: 0xeaf6ff, c: C.E.c, s: C.E.s }, R = C.r + 0.4; this.dusk(0.86, 2); for (let i = 0; i < 4; i++) F.circle(up(p, 9 - i * 2.4), R * (1.7 - i * 0.2), E, 1.7, { kind: 'arcane', seed: C.seed + i, y: 0, spin: i % 2 ? 2.2 : -2.2, glow: 0.2 }); F.circle(p, R + 0.6, E, 1.7, { kind: 'arcane', seed: C.seed }); F.column(p, 0.12, 16, E, 0.6); await v.wait(0.6); v.shake(0.8); F.column(p, R, 18, E, 1.3); F.ball(up(p, 0.5), R * 1.05, E, 1); F.stream(0.9, 130, () => { const a = Math.random() * TAU; v.vfx.p({ x: p.x + Math.cos(a) * R, y: p.y + rnd(0, 1), z: p.z + Math.sin(a) * R, vy: rnd(5, 12), g: 0, life: 0.6, size: 0.16, size1: 0.03, col: pick([E.a, E.b, 0xffffff]) }); }); for (let i = 0; i < 3; i++) F.later(i * 0.14, () => F.shock(p, R + 2.4 + i, E, 0.6)); await v.wait(0.3); F.cracks(p, R + 0.8, EL.fire, 2.8, { seed: C.seed }); F.scorch(p, R + 0.6, 3.4); this.boom(C, 2); }
  async f_blackrain(C) { // a black breath over the field; then the dark that gathers above the fallen, and comes down
    const { v, F } = this, p = C.c, R = C.r + 0.4; this.dusk(0.74, 2.8); F.stream(0.5, 200, (k) => { const s = rnd(-R - 1, R + 1), d = (k * 2 - 1) * (R + 2); v.vfx.p({ x: p.x + C.fwd.x * d + C.fwd.z * s, y: p.y + rnd(0.1, 1.8), z: p.z + C.fwd.z * d - C.fwd.x * s, vx: C.fwd.x * 6, vz: C.fwd.z * 6, vy: rnd(-0.2, 0.6), g: 0, drag: 1.5, life: 0.7, size: 0.35, size1: 0.65, col: pick([0x050308, 0x0c0814, 0x160c24]), glow: false }); }); await v.wait(0.5);
    const top = up(p, 4), fall = (k) => (k < 0.62 ? top : top.clone().lerp(p, ((k - 0.62) / 0.38) ** 2)), T = 1.25; F.ball(top, 1.9, { a: 0x5a2ae0, c: 0x000000, b: 0xb090ff }, T, { dark: true, at: fall, shape: (k) => Math.min(1, k * 1.8) }); F.stream(T * 0.55, 90, () => { const a = Math.random() * TAU, d = Math.random() * R; v.vfx.p({ x: p.x + Math.cos(a) * d, y: p.y + 0.2, z: p.z + Math.sin(a) * d, vx: -Math.cos(a) * d * 1.6, vy: 7.5, vz: -Math.sin(a) * d * 1.6, g: 0, life: 0.6, size: 0.09, size1: 0.04, col: pick([0xb0a0ff, 0xe8e0ff]) }); }); await v.wait(T); v.shake(0.8);
    F.scorch(p, R + 1, 3.2, 0x000000); F.shock(p, R + 2, EL.negative, 0.7, { dust: false }); v.vfx.burst(up(p, 0.3), 60, { col: [0x050308, 0x100a18, 0x1c1030], glow: false, speed: 6, up: 5, g: 11, life: 1.2, size: 0.26, floor: p.y }); F.spikes(this.spots(p, R, 26), { a: 0x3a1a6a, s: [0x08050c, 0x100a16, 0x180e22] }, 1.7, { h: 3.2, w: 0.55, lean: 1.1, seed: C.seed, glow: 0.5 }); this.boom(C, 1.8); }
  async f_remake(C) { const { v, F } = this, R = 6, E = C.E; this.dusk(0.8, 2); for (let i = 0; i < 4; i++) F.circle(C.c, R * (0.35 + i * 0.22), E, 1.7, { kind: 'arcane', seed: C.seed + i, spin: i % 2 ? 1.5 : -1.5, glow: 0.2 }); await v.wait(0.45); for (let i = 0; i < 4; i++) F.later(i * 0.13, () => { F.shock(C.c, 2 + i * 1.8, [EL.earth, EL.cold, EL.fire, EL.nature][i], 0.6); F.spikes(this.spots(C.c, 1.5 + i * 1.5, 12, true), [EL.earth, EL.cold, EL.hellfire, EL.nature][i], 1.2, { h: 1.2, seed: i }); }); v.shake(0.6); await v.wait(0.5); v.sfx('debuff', {}, C.c); }
  async f_painting(C) { // a scroll let down over the whole field, one painted country after another, and then the frame shuts
    const { v, F } = this, p = C.m.position.clone(), R = 6.5, T = 2, G = EL.gold, at = (x, y, z) => V(p.x + x, p.y + y, p.z + z); this.dusk(0.72, T + 0.3);
    for (const s of [-1, 1]) { F.line(at(-R, 5.6, s * R), at(R, 5.6, s * R), 0.24, G, T, { open: true }); F.later(0.25, () => { for (const q of [-1, 1]) F.line(at(q * R, 5.6, s * R), at(q * R, 0, s * R), 0.16, G, T - 0.25, { open: true }); }); }
    F.stream(0.6, 130, (k) => { const s = Math.random() < 0.5 ? -1 : 1, side = Math.random() < 0.5, d = rnd(-R, R); v.vfx.p({ x: p.x + (side ? s * R : d), y: p.y + 5.6 * (1 - k), z: p.z + (side ? d : s * R), vy: -1.5, g: 0, life: 0.8, size: 0.16, size1: 0.02, col: pick([0xe8dcc0, 0xc8a860, 0xfff4d8]), glow: true }); });
    v.sfx('cast', {}, C.m); await v.wait(0.5);
    [EL.nature, EL.cold, EL.lightning, EL.fire].forEach((E, i) => F.later(i * 0.2, () => { F.circle(p, R, E, 0.5, { kind: 'nature', seed: C.seed + i, glow: 0.35 }); F.shock(p, R, E, 0.45, { dust: false }); F.spikes(this.spots(p, R - 0.6, 14, true), E, 0.9, { h: 0.9 + i * 0.35, seed: i }); }));
    v.shake(0.5); await v.wait(0.85); F.shell(up(p, 1), R, C.E, 0.7, { a: 0.4 }); this.boom(C, 1.5, p); }
  async f_scales(C) { const { v, F } = this, d = C.fwd.clone().negate(), p = C.at.clone().addScaledVector(C.fwd, 1.5); this.dusk(0.78, 1.9); F.circle(C.at, 1.6, C.E, 1.8, { kind: 'holy', seed: C.seed }); F.scales(p, d, 1.15, C.E, 1.6); v.sfx('bell', {}, C.at); await v.wait(0.95); F.column(C.at, 0.8, 11, C.E, 0.7); F.shock(C.at, 2.4, C.E); F.cracks(C.at, 1.6, C.E); this.boom(C, 1.5, C.at); }
  async f_wish(C) { const { v, F } = this, p = C.m.position.clone(); this.dusk(0.8, 1.8); if (C.rk < 4) F.dome(p, 2.6, C.E, 1.5, { kind: 'arcane', seed: C.seed }); for (let i = 0; i < 26; i++) F.later(i * 0.03, () => { const a = Math.random() * TAU, d = rnd(1, 5); F.shaft(V(p.x + Math.cos(a) * d + 3, p.y + 9, p.z + Math.sin(a) * d), V(p.x + Math.cos(a) * d, p.y + rnd(1.5, 4), p.z + Math.sin(a) * d), C.E, { len: 0.5, w: 0.05, rate: 40 }); }); await v.wait(0.9); F.shell(up(p, 1), 4, C.E, 0.8, { a: 0.3 }); F.rise(p, 2, 40, C.E, { v: 2 }); v.sfx('buff', {}, C.m); }
  async f_fireworks(C) { const { v, F } = this; this.dusk(0.72, 1.7); for (let i = 0; i < 9; i++) F.later(i * 0.09, () => { const a = Math.random() * TAU, q = V(C.c.x + Math.cos(a) * rnd(0, C.r), C.c.y + rnd(2.6, 5), C.c.z + Math.sin(a) * rnd(0, C.r)), E = [EL.trick, EL.gold, EL.lightning, EL.blood, EL.ki][i % 5]; F.shaft(C.c, q, E, { len: 0.5, w: 0.06 }).then(() => { v.vfx.burst(q, 46, { col: [E.a, E.b], speed: 5.5, up: 0.5, g: 2.6, drag: 1.4, life: 1, size: 0.12 }); v.vfx.glow(q, 2.4, E.a, 0.3); v.sfx('explode', { dtype: 'arcane', size: 0.5 }, q); }); }); await this.f_cardrain(C); }

  // -- for one's own
  async f_heal(C) { const { v, F } = this, t = C.tm || C.m, p = t.position.clone(); F.circle(p, 0.95 + C.rk * 0.15, C.E, 1.1, { kind: C.L.circle || 'holy', seed: C.seed }); F.shafts(p, 0.6, 3.2, C.E, 5, 0.9); F.rise(p, 0.6, 20 + C.rk * 8, C.E); if (C.L.el === 'trick') for (let i = 0; i < 5; i++) F.later(i * 0.06, () => this.card(up(p, 3), up(p, 0.6).add(V(rnd(-0.5, 0.5), 0, rnd(-0.5, 0.5))), i * 4, 420)); if (C.L.el === 'nature') F.spikes(this.spots(p, 0.9, 10, true), C.E, 1.2, { h: 0.55, w: 0.1, lean: 1.2, seed: C.seed }); await v.wait(0.22); v.vfx.glow(v.chest(t), 1.6, C.E.a, 0.6, { a: 0.7 }); }
  async f_healrain(C) { const { v, F } = this, R = Math.min(5, C.r); F.circle(C.c, R, C.E, 1.3, { kind: C.L.circle || 'holy', seed: C.seed }); F.shafts(C.c, R, 5, C.E, 14, 1.2); F.stream(0.8, 70, () => { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R; v.vfx.p({ x: C.c.x + Math.cos(a) * d, y: C.c.y + rnd(2.4, 4), z: C.c.z + Math.sin(a) * d, vy: -rnd(1.6, 3), g: 0, life: 1.1, size: 0.09, size1: 0.05, col: pick([C.E.a, C.E.b, 0xffffff]) }); }); await v.wait(0.35); F.shell(up(C.c, 0.2), R, C.E, 0.7, { half: true, a: 0.2 }); }
  async f_darkheal(C) { const { v, F } = this, t = C.tm || C.m, p = t.position.clone(); F.circle(p, 1, C.E, 1.1, { kind: 'dark', seed: C.seed }); F.stream(0.6, 60, () => F.gather(v.chest(t), 1.5, 1, C.E, 0.4)); F.column(p, 0.5, 2.6, { a: C.E.a, b: C.E.c }, 0.8, { rise: true }); await v.wait(0.3); }
  async f_cleanse(C) { const { v, F } = this, t = C.tm || C.m, p = C.wide ? C.c : t.position.clone(), r = C.wide ? Math.min(5, C.r) : 0.8, h = t.userData.height || 1.8; for (let i = 0; i < 3; i++) F.mesh(F.g.ring, new THREE.MeshBasicMaterial({ color: i ? C.E.a : 0xffffff, transparent: true, side: 2, depthWrite: false, toneMapped: false }), 0.8, (m, k) => { const u = Math.max(0, k * 1.3 - i * 0.12); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + 0.1 + Math.min(1, u) * (h + 0.3), p.z); m.scale.setScalar(r * (1 - 0.2 * Math.sin(u * 3))); m.material.opacity = u <= 0 || u > 1 ? 0 : 0.9; }); F.rise(p, r, 24, C.E, { v: 1.6 }); await v.wait(0.35); }
  async f_revive(C) { const { v, F } = this, p = C.at; this.dusk(0.6, 1.6); F.circle(p, 1.5, C.E, 1.6, { kind: 'holy', seed: C.seed }); F.column(p, 0.7, 12, C.E, 1.4); F.shafts(p, 1.3, 9, C.E, 9, 1.5); F.wings(p, C.yaw + Math.PI, 2, C.E, 1.5, { s: 1.5 }); F.rise(p, 1, 40, C.E, { v: 1.8 }); await v.wait(0.6); }
  // Frieren's walls: six-sided panels of light, never a shield (data/kits/guest_frieren.js). One in front of whoever it is
  // for, bowed toward the enemy; round everyone, all the way when it covers the party
  async f_hexwall(C) {
    const { v, F } = this, T = 1.15 + C.rk * 0.1, hurt = !!C.ab.power;
    if (C.wide) {
      const p = C.self ? C.m.position : C.c, r = Math.min(4.6, Math.max(1.6, C.r)); F.hexwall(p, C.yaw, r, C.E, T, { span: Math.PI * 2, rows: 3 + (r > 2.6 ? 1 : 0), dome: true, size: r > 3 ? 0.6 : 0.46 });
      F.circle(p, r * 0.96, C.E, T, { kind: 'arcane', seed: C.seed, glow: 0.3 }); if (hurt) F.shock(p, r + 0.8, C.E, 0.5);
    } else {
      const t = hurt ? C.m : C.tm || C.m, to = hurt || t !== C.m ? C.at : null, foe = this.v.b?.units.filter((u) => u.alive && u.side !== C.u?.side).map((u) => v.models.get(u.uid)).filter(Boolean).sort((a, b) => a.position.distanceToSquared(t.position) - b.position.distanceToSquared(t.position))[0], q = to && hurt ? to : foe?.position;
      const yaw = q ? Math.atan2(q.x - t.position.x, q.z - t.position.z) : t === C.m ? C.yaw : t.rotation.y, h = t.userData.height || 1.8;
      F.hexwall(t.position, yaw, 0.95 + (h > 2.4 ? h * 0.25 : 0), C.E, T, { span: 2.3, rows: Math.max(3, Math.round(h / 0.62)), size: 0.38 });
      if (hurt) F.shock(C.at, 1.3, C.E, 0.45);
    }
    for (let i = 0; i < 3; i++) v.wait(0.05 + i * 0.09).then(() => v.sfx('block', {}, C.m));
    await v.wait(hurt ? 0.22 : 0.36);
  }
  // the wall opens a panel, or every panel, and Zoltraak goes out through it
  async f_hexbeam(C) {
    const { v, F } = this, p = C.m.position, T = 0.5 + C.rk * 0.08, big = C.rk >= 3 || (C.ab.power || 0) > 3, yaw = C.wide ? C.yaw : Math.atan2(C.to.x - p.x, C.to.z - p.z), tall = C.hand.y - p.y;
    const opts = { span: C.wide ? 2.9 : 2.5, rows: 4, size: 0.42 }, rad = 1.15, near = (P) => P.map((q) => [Math.hypot(q.x - p.x - Math.sin(yaw) * rad, q.y - p.y - tall, q.z - p.z - Math.cos(yaw) * rad), q.i]).sort((a, b) => a[0] - b[0]);
    if (C.wide) {
      const P = F.hexwall(p, yaw, rad, C.E, 1.5, opts); await v.wait(0.42);
      const at = this.v.b?.units.filter((u) => u.alive && u.side !== C.u?.side).map((u) => v.models.get(u.uid)).filter(Boolean).map((m) => v.chest(m)); const to = at?.length ? at : this.spots(C.c, C.r, 6).map((q) => up(q, 0.8));
      P.forEach((q, i) => v.wait((i % 7) * 0.05).then(() => { if (!v.b) return; const b = to[i % to.length].clone().add(V(rnd(-0.25, 0.25), rnd(-0.3, 0.3), rnd(-0.25, 0.25))); F.beam(V(q.x, q.y, q.z), b, 0.075, C.E, 0.4); if (i % 3 === 0) F.shell(b, 0.6, C.E, 0.3); }));
      v.shake(0.3); this.light(C.hand, C.E.a, 1.1, 0.6); await v.wait(0.16); return;
    }
    const P = F.hexwall(p, yaw, rad, C.E, 0.01, opts), gap = new Set(near(P).slice(0, big ? 3 : 1).map((q) => q[1]));
    F.hexwall(p, yaw, rad, C.E, 0.95 + T, { ...opts, open: gap }); await v.wait(0.3);
    const b = C.len ? this.end3(C) : C.to; F.gather(C.hand, 0.8, 14, C.E, 0.15); await v.wait(0.12);
    F.beam(C.hand, b, big ? 0.42 : 0.22, C.E, T); F.rings(C.hand, V(Math.sin(yaw), 0, Math.cos(yaw)), C.E, big ? 4 : 2, 0.4, { reach: 2.4, r: big ? 1 : 0.6 });
    v.shake(big ? 0.4 : 0.18); this.light(C.to, C.E.a, big ? 1.4 : 0.8, 0.5); await v.wait(0.1); F.shell(b, big ? 1.7 : 0.9, C.E, 0.4); F.sparks(b, big ? 44 : 20, C.E); if (big) F.shock(C.at, 2, C.E, 0.5);
  }
  async f_ward(C) { const { v, F } = this, W = C.wide ? [C.m] : [C.tm || C.m]; for (const t of W) { const h = t.userData.height || 1.8; F.ward(up(t.position, h * 0.5), Math.max(1, h * 0.68) * (C.wide ? 1.25 : 1), C.E, 1); if (/earth|bone|cold|nature/.test(C.L.el)) F.spikes(this.spots(t.position, 1.05, 11, true), C.E, 1.1, { h: 0.8, w: 0.3, lean: 0.3, seed: C.seed }); else F.shock(t.position, 1.3, C.E, 0.5, { dust: false }); } if (C.wide) F.circle(C.c, Math.min(5, C.r), C.E, 1.1, { kind: C.L.circle || 'arcane', seed: C.seed }); await v.wait(0.3); }
  async f_wings(C) { const { v, F } = this, t = C.tm || C.m, dark = /neg|shad/.test(C.L.el); F.wings(t.position, t.rotation.y, t.userData.height || 1.8, C.E, 1.2, dark ? { solid: true, cols: [0x14101c, 0x241a34, 0x0c0a12], s: 1.2 } : { s: 1.2 }); if (C.wide) F.circle(C.c, Math.min(5, C.r), C.E, 1.1, { kind: C.L.circle || 'holy', seed: C.seed }); if (C.ab.kind === 'heal') await this.f_heal(C); else await v.wait(0.4); }
  async f_rage(C) { const { v, F } = this, t = C.tm || C.m, p = t.position.clone(), E = /blood|hell|fire|neg|shad/.test(C.L.el) ? C.E : { ...EL.blood, a: 0xff3a20, b: 0xffa050 }; F.cracks(p, 1.2, E, 1.1, { seed: C.seed }); F.shock(p, 1.9, E, 0.5); F.column(p, 0.65, 3, E, 0.8, { rise: true }); F.stream(0.7, 50, () => F.sparks(up(p, rnd(0.1, 1.6)), 1, E, { g: -2.5, up: 2, speed: 0.9, size: 0.14 })); v.shake(0.16); if (/howl|roar|cry|shout/.test(C.L.id)) F.rings(up(p, 1.5), C.fwd, E, 4, 0.6, { reach: 3 }); await v.wait(0.3); }
  async f_veil(C) { const { v, F } = this, t = C.tm || C.m, p = t.position.clone(), cols = /arcane|trick|star/.test(C.L.el) ? [C.E.a, C.E.b, C.E.s[0]] : /wind|nature|cold/.test(C.L.el) ? [0xe0e8ec, 0xc0ccd4, C.E.a] : [0x16121e, 0x2a2436, 0x0c0a12]; F.stream(0.6, 80, (k) => { const a = k * 14 + rnd(0, 1.5), r = 1.1 - k * 0.45; v.vfx.p({ x: p.x + Math.cos(a) * r, y: p.y + rnd(0, 1.9), z: p.z + Math.sin(a) * r, vx: -Math.sin(a) * 2.2, vz: Math.cos(a) * 2.2, vy: 0.3, g: 0, drag: 2, life: 0.8, size: 0.24, size1: 0.44, col: pick(cols), glow: false }); }); F.circle(p, 1, C.E, 0.9, { kind: C.L.circle || 'dark', seed: C.seed, glow: 0.1 }); await v.wait(0.32); }
  async f_swift(C) { const { v, F } = this, t = C.tm || C.m, p = t.position, d = V(Math.sin(t.rotation.y), 0, Math.cos(t.rotation.y)); F.streaks(up(p, 0.9).addScaledVector(d, -1.6), up(p, 0.9).addScaledVector(d, 1.6), C.E, 18, 0.55); for (let i = 0; i < 3; i++) F.later(i * 0.07, () => v.vfx.ring(p, 0.3, 1.2, i % 2 ? C.E.b : C.E.a, 0.35)); F.many(F.g.box, new THREE.MeshBasicMaterial({ color: C.E.b, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), 16, 0.7, (o, i, k, tt) => { const a = i * 0.8 + tt * 16, y = ((i / 16 + tt * 0.9) % 1) * 2; o.position.set(p.x + Math.cos(a) * 0.65, p.y + y, p.z + Math.sin(a) * 0.65); o.rotation.y = -a + Math.PI / 2; const s = Math.sin(k * Math.PI) + 1e-4; o.scale.set(0.5 * s, 0.03 * s, 0.05 * s); }); await v.wait(0.26); }
  async f_song(C) { const { v, F } = this, R = Math.min(5, Math.max(1.6, C.r)); F.circle(C.c, R, C.E, 1.3, { kind: 'song', seed: C.seed }); for (let i = 0; i < 3; i++) F.later(i * 0.13, () => F.shock(C.c, R, C.E, 0.5, { dust: false, h: 0.5 })); v.vfx.notes(C.c, C.E.a, 18); await v.wait(0.35); }
  async f_halo(C) { const { v, F } = this, t = C.tm || C.m, h = t.userData.height || 1.8; F.circle(up(t.position, h + 0.35), 0.42, C.E, 1.2, { kind: C.L.circle || 'holy', seed: C.seed, y: 0, glow: 0.7 }); F.circle(C.wide ? C.c : t.position.clone(), C.wide ? Math.min(5, C.r) : 1, C.E, 1.1, { kind: C.L.circle || 'holy', seed: C.seed }); F.shafts(t.position, 0.7, h + 2, C.E, 5, 1); F.rise(t.position, 0.6, 16, C.E); if (C.L.el === 'trick') for (let i = 0; i < 8; i++) this.card(up(t.position, 0.2), up(t.position, 3).add(V(rnd(-1.4, 1.4), 0, rnd(-1.4, 1.4))), i, 600); await v.wait(0.32); }
  async f_focus(C) { const { v, F } = this, t = C.tm || C.m, d = V(Math.sin(t.rotation.y), 0, Math.cos(t.rotation.y)), p = up(t.position, (t.userData.height || 1.8) * 0.88).addScaledVector(d, 0.5); F.circle(p, 0.62, C.E, 0.9, { kind: C.L.circle || 'arcane', seed: C.seed, dir: d, glow: 0.3 }); if (/eye|sight|sense|optic|hawk|lock/.test(C.L.id)) F.eyes(up(p, 0.75), d, 0.5, C.E, 0.9); else F.circle(up(t.position, 0), 1, C.E, 0.9, { kind: C.L.circle || 'arcane', seed: C.seed + 1 }); F.gather(p, 1.1, 18, C.E, 0.35); await v.wait(0.32); }
  async f_power(C) { const { v, F } = this, t = C.tm || C.m, p = t.position.clone(); F.column(p, 0.6, 2.8, C.E, 0.75, { rise: true }); F.shock(p, 1.5, C.E, 0.45); F.rise(p, 0.6, 26, C.E, { v: 1.8 }); if (C.rk >= 2) F.cracks(p, 1, C.E, 0.9, { seed: C.seed }); await v.wait(0.28); }
  async f_moon(C) { const { v, F } = this; this.dusk(0.6, 1.4); F.orbAbove(C.c, 0.9, C.E, 1.5, { moon: true, h: 4.4 }); F.shafts(C.c, 1.4, 4.4, C.E, 6, 1.2); await v.wait(0.45); F.rise((C.tm || C.m).position, 0.7, 24, C.E); }

  // -- called up
  async f_gate(C) { const { v, F } = this, R = 1.1 + C.rk * 0.3; F.stack(C.c, R, C.E, 1.3, { kind: C.L.circle || 'arcane', seed: C.seed, n: 2 + (C.rk > 1 ? 1 : 0), gap: 1 }); F.column(C.c, R * 0.6, 4.5 + C.rk, C.E, 0.9, { rise: true }); F.rise(C.c, R, 30, C.E, { v: 2 }); if (C.rk >= 3) { this.dusk(0.55, 1.4); F.shock(C.c, 3, C.E); v.shake(0.3); } await v.wait(0.4); }
  async f_descend(C) { const { v, F } = this, R = 1 + C.rk * 0.25; this.dusk(0.2 + C.rk * 0.12, 1.3); F.circle(up(C.c, 6), R + 0.5, C.E, 1.4, { kind: 'holy', seed: C.seed, y: 0 }); F.circle(C.c, R, C.E, 1.4, { kind: 'holy', seed: C.seed + 1 }); await v.wait(0.16); F.column(C.c, R * 0.6, 8, C.E, 1); F.wings(up(C.c, 0.4), C.yaw, 2, C.E, 1.1, { s: 1.2 + C.rk * 0.3 }); await v.wait(0.34); }
  async f_pit(C) { const { v, F } = this, R = 1.1 + C.rk * 0.35; this.dusk(0.25 + C.rk * 0.12, 1.3); F.scorch(C.c, R + 0.4, 1.8, 0x000000); F.cracks(C.c, R + 0.6, C.E, 1.6, { seed: C.seed }); F.circle(C.c, R, C.E, 1.3, { kind: 'dark', seed: C.seed }); F.column(C.c, R * 0.6, 4, C.E, 0.9, { rise: true }); F.spikes(this.spots(C.c, R, 10, true), C.E, 1.1, { h: 1, w: 0.24, lean: 0.8, seed: C.seed }); F.smoke(C.c, 14, R, { size: 0.09, size1: 0.24 }); v.shake(0.2); await v.wait(0.42); }
  async f_wild(C) { const { v, F } = this; F.circle(C.c, 1.2, C.E, 1.2, { kind: 'nature', seed: C.seed }); F.stream(0.5, 90, (k) => { const a = k * 15; v.vfx.p({ x: C.c.x + Math.cos(a) * 1.2, y: C.c.y + 0.2 + k * 1.6, z: C.c.z + Math.sin(a) * 1.2, vx: -Math.sin(a) * 2, vz: Math.cos(a) * 2, vy: 0.6, g: 0, drag: 1.4, life: 0.8, size: 0.24, col: pick(C.E.s), glow: false }); }); F.spikes(this.spots(C.c, 1.25, 12, true), EL.nature, 1.2, { h: 0.9, w: 0.16, lean: 1.2, seed: C.seed }); F.eyes(up(C.c, 1.4), C.fwd.clone().negate(), 0.7, C.E, 1); await v.wait(0.4); }
  async f_ghosts(C) { const { v, F } = this; F.circle(C.c, 1.3, C.E, 1.3, { kind: 'spirit', seed: C.seed }); for (let i = 0; i < 4; i++) F.later(i * 0.06, () => { const a = (i / 4) * TAU; F.skull(up(V(C.c.x + Math.cos(a) * 2.2, C.c.y, C.c.z + Math.sin(a) * 2.2), 0.4), up(C.c, 1.6), 0.4, C.E, 0.5); }); F.column(C.c, 0.5, 3.4, C.E, 0.9, { rise: true }); await v.wait(0.45); }

  // ---------------------------------------------------------------- arms, claws and jaws
  // Drawn as the blow goes in (battleview meleeAct, followUp). n: which blow of the same attack this is.
  async melee(m, dir, ab, id, anim, tm, tp, reach, n = 0, u = null) {
    const v = this.v, F = this.F, L = lookOf(id, ab), rk = L.rank, did = this.gathered === m; this.gathered = null;
    let E = EL[L.el]; if (u && v.b.has(u, 'flameblade') && L.el === 'steel') E = EL.fire;
    if ((L.el === 'steel' || L.el === 'gold') && u?.kind === 'monster' && u.tags?.includes('undead')) E = EL.negative;
    const h = m.userData.height || 1.8, yaw = Math.atan2(dir.x, dir.z), p = m.position.clone().addScaledVector(dir, 0.3); p.y += h * 0.55;
    const at = tm ? tm.position.clone() : tp.clone(), to = tm ? v.chest(tm) : up(at, 1); if (v.stopBy) { at.add(v.stopBy); to.add(v.stopBy); p.addScaledVector(dir, -0.85); } // (stopped by Infinity: no arc of it runs past him)
    const M = { m, dir, ab, L, E, rk, did, h, yaw, p, at, to, anim, reach, n, tm, r: (ab.aoe || 0) + 0.7 };
    if (did) this.dusk(0.5, 0.7);
    if (n > 0) { if (/bite/.test(L.form)) F.jaws(to, yaw, 0.7, E, 0.3); else if (/claw/.test(L.form)) this.rake(M, 3, 0.75); else if (/fists|slam/.test(L.form) || anim === 'punch') this.fist(M); else F.cut(p, yaw, { E, r: 1.05, tilt: [0.8, -0.8, 0.2, 1.4, -0.3][n % 5], flip: n % 2, life: 0.22 }); return; }
    const f = this['m_' + L.form]; if (f) await f.call(this, M); else this.m_plain(M);
  }
  rake(M, n, r = 1) { const s = V(M.dir.z, 0, -M.dir.x); for (let i = 0; i < n; i++) this.F.cut(M.p.clone().add(V(0, (i - (n - 1) / 2) * 0.24, 0)).addScaledVector(s, (i - (n - 1) / 2) * 0.05), M.yaw, { E: M.E, r: r * 1.4, arc: 1.9, w: 0.17, tilt: M.n % 2 ? -0.75 : 0.75, life: 0.34, flip: M.n % 2, sweep: 1.8 }); }
  fist(M) { const v = this.v, q = M.to.clone().addScaledVector(M.dir, -0.25).add(V(rnd(-0.2, 0.2), rnd(-0.3, 0.3), rnd(-0.2, 0.2))); v.vfx.glow(q, 0.7, M.E.a, 0.16, { size1: 1.3 }); this.F.rings(q, M.dir, M.E, 2, 0.25, { reach: 0.7, r: 0.9 }); this.F.sparks(q, 7, M.E, { size: 0.06 }); }
  m_plain(M) { const F = this.F, a = M.anim; if (M.m.userData.rig?.kind === 'quad') this.rake(M, 3, 0.65); else if (a === 'punch') this.fist(M); else if (a === 'thrust') { F.line(M.p.clone().addScaledVector(M.dir, -0.3), M.p.clone().addScaledVector(M.dir, 1.3), 0.05, M.E, 0.18); F.rings(M.p.clone().addScaledVector(M.dir, 0.6), M.dir, M.E, 2, 0.2, { reach: 0.5, r: 0.35 }); } else F.cut(M.p, M.yaw, { E: M.E, r: 1.25, arc: a === 'smash' ? 2.2 : 2.6, tilt: a === 'smash' ? 1.5 : rnd(-0.6, 0.6), life: 0.27, w: 0.3 }); }
  async m_crescent(M) { const F = this.F, t = [0.35, -0.5, 0.9, 1.3][M.L.seed % 4]; F.cut(M.p, M.yaw, { E: M.E, r: 1.25 + M.rk * 0.2, arc: 2.8, w: 0.34, tilt: t, life: 0.32 }); if (M.rk >= 2) F.cut(M.p, M.yaw, { E: M.E, r: 1.1, arc: 2, w: 0.2, tilt: t, life: 0.4, go: M.dir.clone().multiplyScalar(2 + M.rk), sweep: 0.4 }); if (M.rk >= 3) { F.cracks(M.at, 1.5, M.E); this.v.shake(0.3); } F.sparks(M.to, 8 + M.rk * 5, M.E); }
  async m_multi(M) { // every cut at once, as light
    const { v, F } = this, n = Math.min(12, Math.max(3, M.L.hits, M.L.id === 'billion_blades_storm' ? 12 : 0)), E = M.E; if (M.rk >= 2) this.dusk(0.35, 0.6); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + 0.2, s = V(M.dir.z, 0, -M.dir.x), d = s.clone().multiplyScalar(Math.cos(a) * 2.3).add(V(0, Math.sin(a) * 1.8, 0)); F.later(i * 0.012, () => F.line(M.to.clone().add(d), M.to.clone().sub(d), 0.1, E, 0.5, { open: true })); } F.cut(M.p, M.yaw, { E, r: 1.2, tilt: 0.6 }); await v.wait(0.07); F.sparks(M.to, 24, E, { speed: 6 }); v.vfx.glow(M.to, 1.6, E.b, 0.2); }
  async m_draw(M) { // nothing, and then the line, and then the blade is home
    const { v, F } = this, s = V(M.dir.z, 0, -M.dir.x), k = M.L.seed % 2 ? 1 : -1, t = 0.35 + (M.L.seed % 3) * 0.35, w = 2.1 + M.rk * 0.5, a = M.to.clone().addScaledVector(s, w * k).add(V(0, t, 0)), b = M.to.clone().addScaledVector(s, -w * k).add(V(0, -t, 0)); if (M.rk >= 2) this.dusk(0.5, 0.6); F.streaks(M.m.position.clone().setY(M.p.y), M.to, M.E, 10, 0.25); F.line(a, b, 0.07 + M.rk * 0.02, M.E, 0.5, { open: true }); v.hitstop(0.04 + M.rk * 0.02); await v.wait(0.06); F.sparks(M.to, 16, M.E, { speed: 7, g: 3 }); if (M.rk >= 2) for (let i = 0; i < 14; i++) v.vfx.p({ x: M.to.x + rnd(-1.2, 1.2), y: M.to.y + rnd(0, 1.2), z: M.to.z + rnd(-1.2, 1.2), vx: rnd(-0.6, 0.6), vy: -rnd(0.2, 0.7), vz: rnd(-0.6, 0.6), g: 0, drag: 0.4, life: 1.2, size: 0.08, col: pick([0xffd0e0, 0xffffff, M.E.b]), glow: false }); }
  async m_slam(M) { const { v, F } = this, r = 1.3 + M.rk * 0.45 + (M.r > 1 ? M.r - 0.7 : 0), E = M.L.el === 'steel' ? EL.earth : M.E, p = M.r > 1 && !M.tm ? M.at : M.at; F.cut(M.p, M.yaw, { E: M.E, r: 1.2 + M.rk * 0.12, arc: 2.2, tilt: 1.5, w: 0.32, life: 0.28 }); await v.wait(0.03); F.shock(p, r, E, 0.5); F.cracks(p, r * 0.8, E, 1.2, { seed: M.L.seed }); F.rubble(p, 10 + M.rk * 8, r * 0.5, [0x7a6a58, 0x5a4a3a, 0x9a8a70]); if (M.rk >= 3) { F.spikes(this.spots(p, r * 0.8, 10, true), E, 0.9, { h: 1, w: 0.45, seed: M.L.seed }); F.column(p, 0.5, 5, M.E, 0.45, { rise: true }); } v.shake(0.16 + M.rk * 0.12); v.sfx('slam', {}, M.m); }
  async m_thrust(M) { const F = this.F, a = M.p.clone().addScaledVector(M.dir, -0.4), b = M.to.clone().addScaledVector(M.dir, 0.9 + M.rk * 0.5); F.line(a, b, 0.07 + M.rk * 0.03, M.E, 0.3); F.rings(a, M.dir, M.E, 3 + M.rk, 0.32, { reach: a.distanceTo(b), r: 0.45 + M.rk * 0.15 }); F.sparks(M.to, 10 + M.rk * 6, M.E, { dir: M.dir, speed: 6 }); if (/poison|acid/.test(M.L.el)) this.v.vfx.burst(M.to, 10, { col: M.E.s, glow: false, speed: 2, g: 8, life: 0.7, size: 0.09, floor: M.at.y }); if (M.rk >= 3) this.v.shake(0.3); }
  async m_bite(M) { const { v, F } = this; F.jaws(M.to, M.yaw, 1.25 + M.rk * 0.25, M.E, 0.55); await v.wait(0.12); v.vfx.burst(M.to, 14 + M.rk * 5, { col: /cold|acid|poison|fire|light/.test(M.L.el) ? M.E.s : [0x8a1420, 0x5a0c14, 0xb02030], glow: false, speed: 3, up: 1, g: 9, life: 0.7, size: 0.1, floor: M.at.y }); }
  async m_claw(M) { this.rake(M, 3 + Math.min(2, M.rk), 1 + M.rk * 0.12); if (M.rk >= 2) { await this.v.wait(0.05); this.rake({ ...M, n: 1 }, 3, 1.1); } this.F.sparks(M.to, 10, M.E); }
  async m_fists(M) { const { v, F } = this, n = M.L.id === 'hundred_hands' ? 26 : 2 + M.rk * 2; for (let i = 0; i < n; i++) F.later(i * (n > 20 ? 0.014 : 0.03), () => this.fist(M)); if (M.rk >= 2) { F.shell(M.to, 1 + M.rk * 0.2, M.E, 0.35); F.beam(M.to, M.to.clone().addScaledVector(M.dir, 1.8 + M.rk), 0.16, M.E, 0.3); v.shake(0.2); } }
  async m_dash(M) { const { v, F } = this, a = M.m.position.clone().addScaledVector(M.dir, -2.2); F.streaks(a.setY(M.p.y), M.to, M.E, 16 + M.rk * 6, 0.35); F.shock(M.at, 1.2 + M.rk * 0.3, M.E, 0.45); v.vfx.dust(M.m.position.clone().setY(M.m.position.y + 0.1), 14, { speed: 2.4 }); this.m_plain(M); v.shake(0.14 + M.rk * 0.06); }
  async m_sweep(M) { const F = this.F, p = M.m.position.clone(); p.y += 0.35; F.cut(p, M.yaw, { E: M.E, r: 1.3 + M.r * 0.35, arc: 3.6, w: 0.36, tilt: 0.06, life: 0.36, sweep: 2.4 }); this.v.vfx.dust(M.m.position.clone().addScaledVector(M.dir, 0.8).setY(M.m.position.y + 0.1), 16, { speed: 2.8 }); F.sparks(M.to, 8, M.E); }
  async m_spin(M) { const F = this.F, p = M.m.position.clone(); p.y += M.h * 0.5; const r = 1 + M.r * 0.6; for (let i = 0; i < 2 + (M.rk > 1 ? 1 : 0); i++) F.later(i * 0.05, () => F.cut(p.clone().add(V(0, (i - 1) * 0.3, 0)), M.yaw + i * 2, { E: M.E, r, arc: 5.6, w: 0.3, tilt: (i - 1) * 0.12, life: 0.4, sweep: 3 })); F.shock(M.m.position, r + 0.5, M.E, 0.45); }
  async m_smite(M) { const F = this.F; F.cut(M.p, M.yaw, { E: M.E, r: 1.3, tilt: 1.3, w: 0.34, life: 0.32 }); F.column(M.at, 0.5 + M.rk * 0.12, 6 + M.rk, M.E, 0.5); F.circle(M.at, 1 + M.rk * 0.15, M.E, 0.9, { kind: /neg|shad/.test(M.L.el) ? 'dark' : 'holy', seed: M.L.seed }); F.rise(M.at, 0.7, 18, M.E, { v: 2 }); this.v.shake(0.12 + M.rk * 0.08); }
  async m_drain(M) { const E = /neg|shad|cold/.test(M.L.el) ? M.E : EL.blood; this.m_plain({ ...M, E }); await this.f_drain({ ...M, E, to: M.to, ab: { ...M.ab, power: 0 }, L: { ...M.L, circle: 'blood' }, seed: M.L.seed, wide: false }); }
  async m_grip(M) { const F = this.F; if (/hand|grasp|grab/.test(M.L.id) && !/steel/.test(M.L.el)) F.hand(M.at, 0.95, M.E, 0.8, { yaw: M.yaw }); else { const E = M.E, c = M.to; F.many(F.g.coil, new THREE.MeshLambertMaterial({ color: E.s[0], emissive: E.a, emissiveIntensity: 0.35 }), 4, 0.7, (d, i, k) => { const s = 1.3 - 0.8 * Math.min(1, k * 3.4) ** 2; d.position.set(c.x, c.y + (i - 1.5) * 0.32, c.z); d.rotation.set(Math.PI / 2 + Math.sin(i * 2) * 0.2, 0, 0); d.scale.setScalar(s * (k > 0.75 ? 1 - (k - 0.75) * 4 : 1) * Math.min(1, k * 8) + 1e-4); }); } await this.v.wait(0.14); this.v.vfx.dust(M.at, 8); this.v.shake(0.14); }
  async m_breath(M) { await this.f_breath({ ...M, hand: up(M.p, 0.2), fwd: M.dir, c: M.at, len: M.ab.line || M.ab.cone || 0 }); }
  async m_reaper(M) { await this.f_reaper({ ...M, c: M.at, fwd: M.dir, wide: false, seed: M.L.seed }); }
  async m_heart(M) { await this.f_heart({ ...M, hand: M.p, fwd: M.dir, seed: M.L.seed }); }
  async m_erase(M) { this.m_plain(M); await this.f_erase({ ...M, seed: M.L.seed }); }
  async m_bell(M) { this.m_plain(M); await this.f_bell({ ...M, seed: M.L.seed }); }

  // ---------------------------------------------------------------- bows, guns, thrown things
  // Before the missile leaves (battleview shotAct). True: it has all been shown here, land and all.
  async shot(m, from, to, tm, tp, ab, id, e) {
    const { v, F } = this, L = lookOf(id, ab), E = EL[L.el], rk = L.rank, dir = to.clone().sub(from).normalize(), did = this.gathered === m; this.gathered = null;
    if (id === 'attack') return false;
    if (L.form === 'arrowrain') {
      const c = v.wpos(e.tx, e.tz), r = (ab.aoe || 0) + 0.7, gun = (isGun(m.userData.weapon) || m.userData.weapon === 'gatling'); if (rk >= 3) this.dusk(0.6, 1.5);
      F.circle(c, r, E, 1.2, { kind: 'arcane', seed: L.seed, glow: 0.2 });
      const S = shotOf(m, v.unit(e.uid), id, ab), rain = { arrow: 'arrow', hurl: 'arrow', star: 'blade', cut: 'blade', stone: 'stone', spike: 'hail', gust: 'blade' }[S.kind] || 'drop'; // (what comes down is what went up)
      for (let i = 0; i < (S.kind === 'hurl' ? 1 : 3); i++) { v.loose(m, from, up(from, 9).addScaledVector(dir, 3 + i), null, S); await v.wait(0.05); }
      await v.wait(0.16); F.fall(c, r, 24 + rk * 14, E, { kind: gun ? 'drop' : rain, s: S.kind === 'star' ? 0.4 : S.kind === 'hurl' ? 1.35 : 1, light: L.el !== 'steel' || rain === 'drop', span: 0.5 }); await v.wait(0.26); v.shake(0.2 + rk * 0.08); F.shock(c, r + 0.5, E, 0.5); if (rk >= 3) F.shell(c, r, E, 0.5, { half: true });
      return true;
    }
    if (L.form === 'boulder') { const S = shotOf(m, v.unit(e.uid), id, ab); if (S.kind === 'hurl') await v.loose(m, from, to, tm, S); else if (S.kind === 'gust') { v.sfx('swing', { heavy: true }, m); await fire(F, m, from, to, S); } else if (L.el === 'earth') await F.boulder(from, to, 0.75 + rk * 0.12, E); else await F.shaft(from, to, E, { len: 1.8, w: 0.18, arc: Math.min(1.8, from.distanceTo(to) * 0.16), speed: 0.8 }); F.shock(tm ? tm.position : tp, 1.4, E); F.rubble(tm ? tm.position : tp, 14, 0.5, E.s); v.shake(0.24); return true; }
    // (only what flies fast and straight leaves a streak from end to end: a thrown axe or a page does not)
    if (L.form === 'powershot') { if (!did) { F.gather(from, 1.3, 20 + rk * 8, E, 0.22); F.circle(from.clone().addScaledVector(dir, 0.35), 0.5 + rk * 0.12, E, 0.6, { kind: 'arcane', seed: L.seed, dir, glow: 0.3 }); v.vfx.glow(from, 0.3, E.a, 0.24, { size1: 1.2 }); await v.wait(0.18 + rk * 0.04); } F.rings(from, dir, E, 6, 0.45, { reach: from.distanceTo(to), r: 1.1 }); F.line(from, to.clone().addScaledVector(dir, 0.8), 0.1 + rk * 0.025, E, 0.4); }
    else if (L.form === 'scatter') { const s = V(dir.z, 0, -dir.x); for (let i = -2; i <= 2; i++) if (i) F.line(from, to.clone().addScaledVector(s, i * 0.5).addScaledVector(dir, 0.4), 0.045, E, 0.26); }
    else { if (/^(arrow|bullet|star|ray|bolt|spike|dart)$/.test(shotOf(m, v.unit(e.uid), id, ab).kind)) F.line(from, to, 0.05, E, 0.28); F.rings(from, dir, E, 3, 0.3, { reach: 1.6, r: 0.7 }); }
    this.after = () => { F.sparks(to, 10 + rk * 6, E, { dir, speed: 5 }); if (rk >= 2 || L.form === 'powershot') { F.shell(to, 0.6 + rk * 0.15, E, 0.3); v.shake(0.1 + rk * 0.06); } if (/fire|cold|acid|poison|neg|holy|light/.test(L.el)) v.vfx.hit(to, ab.dtype === 'weapon' ? { holy: 'holy', fire: 'fire', cold: 'cold', negative: 'negative', lightning: 'lightning', acid: 'acid', poison: 'poison' }[L.el] || 'arcane' : ab.dtype, {}); };
    return false;
  }
  shotLands() { const f = this.after; this.after = null; f?.(); }
  // what a hard blow does to whoever takes it, over the ordinary sparks (battleview onDamage)
  struck(e, m) {
    if (!this.on() || !(e.crit || e.kill)) return;
    const p = this.v.chest(m), E = EL[{ fire: 'fire', cold: 'cold', lightning: 'lightning', holy: 'holy', negative: 'negative', arcane: 'arcane', acid: 'acid', poison: 'poison', sonic: 'sonic' }[e.dtype]] || EL.steel, s = rnd(0, 3);
    for (let i = 0; i < 2; i++) { const a = s + i * 1.57 + rnd(-0.3, 0.3), d = V(Math.cos(a) * 1.2, Math.sin(a) * 1.2, rnd(-0.4, 0.4)); this.F.line(p.clone().add(d), p.clone().sub(d), 0.04, E, 0.22); }
    if (e.kill) this.F.shell(p, 1.3, E, 0.4, { a: 0.3 });
  }
}
