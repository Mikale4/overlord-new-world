// What leaves a weapon used from afar (#441, the owner's ask: "check the projectiles for weapons that have range on them. I
// think my character's Scepter shot an arrow which makes no sense"). Each kind sends out what it is made for:
//   bow an arrow, a gun its ball (battleview loose), a throwing star or kunai itself, a flask its brew
//   axe, javelin, spear, dagger, hammer   itself: it leaves the hand, turns in the air (or flies point first), and is back
//   staff      a ball of the magic in it        wand      a quick dart          scepter   a bolt of light
//   orb        three motes winding round one another          grimoire  pages out of the book
//   strings, pipes   notes          drums   the beat, as rings in the air       fans, swords, claws   a cut that flies on
//   cards      a card               a body with nothing in its hands   what it is made of
// The colour is the kind of damage it does. Pure looks: rpg/combat.js never asks here.
//   const S = shotOf(m, u, id, ab)   { kind, el, E }
//   take(m, S, T, left)              the pose for it, let go T seconds in; true when what they hold has one of its own
//   mouth(m, S, left)                where it leaves from (null: nothing known, the caller's guess)
//   fire(F, m, from, to, S, left)    a promise: it has landed
import { THREE } from './renderer.js';
import { isGun } from '../data/guns.js';
import { EL, lookOf } from '../data/spellooks.js';
import { heldOf, measure } from './kindle.js';
import { chantKind, playAction } from './models.js';
import { cardMesh } from './ttprops.js';
import { heldMesh } from './folk.js';

const SUITS = ['heart', 'spade', 'diamond', 'club'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const HELD = { bow: 'arrow', shuriken: 'star', kunai: 'star', flask: 'flask', cards: 'card', staff: 'ball', wand: 'dart', scepter: 'ray', orb: 'motes', grimoire: 'pages',
  lute: 'notes', fiddle: 'notes', lyre: 'notes', harp: 'notes', flute: 'notes', pipes: 'notes', drum: 'beat', wardrum: 'beat', tambourine: 'beat',
  axe: 'hurl', javelin: 'hurl', spear: 'hurl', dagger: 'hurl', twin_dagger: 'hurl', hammer: 'hurl', mace: 'hurl', club: 'hurl', holy: 'hurl', greataxe: 'hurl' };
const MAGIC = new Set(['ball', 'dart', 'ray', 'motes', 'pages']), SONG = new Set(['notes', 'beat']), POINT = new Set(['javelin', 'spear', 'dagger', 'twin_dagger', 'rapier', 'halberd']);
// skills that send something of their own, whatever is held
const OWN = { ...Object.fromEntries(['hurl_object', 'boulder_toss', 'boulder_hurl', 'rattle_and_slam', 'unseen_shove', 'k_throws_a_log', 'k_throws_them_over_the_wall', 'k_whatever_is_nearest', 'k_kicks_a_stone_at_it', 'k_flick_a_stone', 'k_two_for_the_noise', 'k_quick_draw_shot__paw', 'k_axe_over_the_shoulder__paw'].map((id) => [id, ['stone', 'earth']])),
  k_eye_thrown_up_a_tree: ['stone', 'bone'], bone_ball: ['stone', 'bone'], k_spits_out_the_bones: ['stone', 'bone'], noon_javelin: ['ray', 'holy'], thrown_rubbish: ['sword', 'steel'], insect_acid_spit: ['spit', 'acid'], k_spit_aimed: ['spit', 'acid'], k_spits_the_bullet_back: ['stone', 'stone'],
  k_icicle_spat: ['spike', 'cold'], k_spear_of_icicle: ['spike', 'cold'], k_long_glide_low_pass: ['gust', 'cold'], bullet_bugs: ['bugs', 'shadow'], devil_tentacle_wings: ['feathers', 'hellfire'], borrowed_bowman: ['ray', 'holy'], percussion_wave: ['gust', 'wind'] };
const THROWN = /hurl|throw|over_the_shoulder|whatever_is_nearest/; // ...and those that throw what is held, whatever it is
const DMG = { fire: 'fire', cold: 'cold', lightning: 'lightning', holy: 'holy', negative: 'negative', arcane: 'arcane', acid: 'acid', poison: 'poison', sonic: 'sonic', nature: 'nature' };

export function shotOf(m, u, id = 'attack', ab = null) {
  const w = m.userData.weapon || 'none', R = m.userData.rig, of = (kind, el) => ({ kind, el, E: EL[el] }), look = ab && id !== 'attack' ? lookOf(id, ab).el : 'steel', dmg = DMG[u?.s?.dtype], el = look !== 'steel' ? look : dmg || 'steel';
  if (OWN[id]) return of(...OWN[id]);
  if (R?.tt) return of('card', 'trick');
  if (isGun(w) || w === 'gatling' || u?.mid === 'gun_turret') return of('bullet', el);
  if (R?.kind !== 'humanoid' || w === 'none' || w === 'fist') return el === 'lightning' ? of('bolt', el) : el === 'nature' ? of('dart', el) : el === 'steel' ? of(R?.kind === 'humanoid' && !/claw|paw/.test(id) ? 'gust' : 'cut', R?.kind === 'humanoid' ? 'wind' : 'steel') : of(el === 'wind' || el === 'sonic' ? 'gust' : 'ball', el);
  const kind = THROWN.test(id) && !MAGIC.has(HELD[w]) ? 'hurl' : HELD[w] || 'cut';
  if (MAGIC.has(kind)) { const e = el === 'steel' ? (kind === 'ray' ? 'holy' : u?.s?.dtype === 'blunt' ? 'nature' : 'arcane') : el; return of(e === 'lightning' ? 'bolt' : kind, e); } // (Mare's staff strikes with what grows)
  if (SONG.has(kind)) return of(kind, el === 'steel' ? 'sonic' : el);
  return of(kind, kind === 'cut' && w === 'fans' && el === 'steel' ? 'wind' : el);
}

export function take(m, S, T, left = false) {
  if (S.kind === 'arrow') { playAction(m, 'draw', 0.55); return true; }
  if (!chantKind(m) || !(MAGIC.has(S.kind) || SONG.has(S.kind) || S.kind === 'hurl' || S.kind === 'cut' || S.kind === 'bolt')) { playAction(m, 'shoot', 0.55); return false; }
  playAction(m, S.kind === 'cut' ? 'cast' : 'channel', T + 0.35, { to: 'at', rel: T, hurl: S.kind === 'hurl', left });
  return true;
}

export function mouth(m, S, left = false) {
  if (/^(arrow|bullet|star|flask|card|stone|sword|spit|spike|bugs|feathers|gust)$/.test(S.kind)) return null;
  const H = heldOf(m), q = H[left ? 1 : 0] || H[0], B = q && measure(q); if (!B) return null;
  q.updateWorldMatrix(true, false);
  const p = B.end.clone(); if (SONG.has(S.kind) || S.kind === 'hurl') p.add(B.root).multiplyScalar(0.5);
  return p.applyMatrix4(q.matrixWorld);
}

const glow = (col, a = 1) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
const solid = (col, a = 1) => new THREE.MeshBasicMaterial({ color: col, transparent: a < 1, opacity: a, side: THREE.DoubleSide, toneMapped: false });
let G = null;
const geo = () => G || (G = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.IcosahedronGeometry(1, 2), hoop: new THREE.TorusGeometry(1, 0.055, 5, 26) });
// how long it is in the air: near enough the same for all of them, so a fight keeps its pace
const flight = (d, slow = 1) => Math.min(520, 120 + d * 40) * slow;

// Let go: the whole of it. Everything made here is thrown away when it lands.
export function fire(F, m, from, to, S, left = false) {
  const X = F.x, E = S.E, d = from.distanceTo(to), dir = to.clone().sub(from).normalize(), fly = (o, a, b, ms, p, mats = []) => X.fly(o, a, b, ms, p).then(() => mats.forEach((q) => q.dispose()));
  const puff = (n = 2, r = 0.42) => { X.glow(from, 0.35, E.a, 0.16, { size1: 1 }); if (d > 1.4) F.rings(from, dir, E, n, 0.26, { reach: 0.9, r }); }, land = (n = 9) => { F.sparks(to, n, E, { speed: 3.2, life: 0.4, size: 0.08 }); X.glow(to, 1.1, E.a, 0.18); };
  const after = (sec) => { const o = new THREE.Object3D(); return X.fly(o, from, to, sec * 1000, { arc: 0, orient: false }); };
  switch (S.kind) {
    case 'ball': puff(); return F.orb(from, to, E, 0.3, { arc: Math.min(0.5, d * 0.04) }).then(() => land());
    case 'dart': X.glow(from, 0.3, E.b, 0.14, { size1: 0.8 }); return F.shaft(from, to, E, { len: 0.62, w: 0.075, speed: 1.15, rate: 80 }).then(() => land(7));
    case 'ray': // a bolt of light, and the four-pointed flash where it strikes
      puff(3, 0.5);
      return F.shaft(from, to, E, { len: 1.5, w: 0.13, rate: 110 }).then(() => {
        land(12); X.glow(to, 1.7, E.a, 0.26); const side = V(dir.z, 0, -dir.x);
        F.line(V(to.x, to.y - 0.85, to.z), V(to.x, to.y + 0.85, to.z), 0.05, E, 0.3); F.line(to.clone().addScaledVector(side, -0.55), to.clone().addScaledVector(side, 0.55), 0.045, E, 0.3);
      });
    case 'motes': { // three lights out of the crystal, winding round each other
      const g = geo(), A = glow(E.a, 0.55), B = solid(E.b), hub = new THREE.Group(), ring = new THREE.Group(), all = []; hub.add(ring);
      for (let i = 0; i < 3; i++) { const h = new THREE.Group(), a = new THREE.Mesh(g.ball, A), b = new THREE.Mesh(g.ball, B); a.scale.setScalar(0.13); b.scale.setScalar(0.065); h.add(a, b); ring.add(h); all.push(h); }
      X.glow(from, 0.4, E.a, 0.2, { size1: 1.1 });
      return fly(hub, from, to, flight(d), { arc: Math.min(0.4, d * 0.03), trail: { col: E.a, size: 0.09, rate: 70 }, each(dt, k) { ring.rotation.z += 17 * dt; const r = 0.05 + 0.3 * Math.sin(Math.PI * k); all.forEach((h, i) => h.position.set(Math.cos(i * 2.0944) * r, Math.sin(i * 2.0944) * r, 0)); } }, [A, B]).then(() => land(12));
    }
    case 'pages': { // leaves torn from the book, the writing on them alight
      const g = geo(), P = solid(0xfff2d4), I = glow(E.a), K = solid(E.c); X.glow(from, 0.5, E.a, 0.2, { size1: 1.2 });
      const leaf = (i) => {
        const hub = new THREE.Group(), q = new THREE.Group(), s = new THREE.Mesh(g.box, P); s.scale.set(0.24, 0.32, 0.008); q.add(s); hub.add(q);
        for (let j = 0; j < 4; j++) for (const z of [0.008, -0.008]) { const l = new THREE.Mesh(g.box, K), h = new THREE.Mesh(g.box, I); l.scale.set(j === 3 ? 0.09 : 0.17, 0.018, 0.004); l.position.set(j === 3 ? -0.04 : 0, 0.1 - j * 0.066, z); h.position.copy(l.position); h.scale.set(l.scale.x + 0.03, 0.04, 0.012); q.add(h, l); }
        const a = from.clone().add(V(rnd(-0.12, 0.12), i * 0.1, rnd(-0.12, 0.12))), t0 = rnd(0, 6);
        return X.fly(hub, a, to.clone().add(V(rnd(-0.15, 0.15), (i - 1) * 0.16, rnd(-0.15, 0.15))), flight(d, 1 + i * 0.16), { arc: 0.25 + i * 0.22, trail: { col: E.a, size: 0.07, rate: 45 }, each(dt, k) { q.rotation.set(Math.sin(t0 + k * 9) * 0.7, t0 + k * 7, Math.sin(k * 6 + i) * 0.5); } });
      };
      const L = [0, 1, 2].map(leaf); Promise.all(L).then(() => { P.dispose(); I.dispose(); K.dispose(); });
      return L[0].then(() => land(10));
    }
    case 'notes': { // the tune itself
      const g = geo(), A = solid(E.a), B = glow(E.a, 0.22), C = solid(0xffffff); // (drawn in the colour itself: light alone is lost against a bright sky)
      const note = (i) => {
        const hub = new THREE.Group(), q = new THREE.Group(), put = (mat, sx, sy, sz, x, y, f = 1) => { const o = new THREE.Mesh(g.box, mat); o.scale.set(sx * f, sy * f, sz * f); o.position.set(x, y, 0); q.add(o); };
        for (const [mat, f] of [[A, 1], [B, 1.6]]) { put(mat, 0.13, 0.09, 0.06, 0, 0, f); put(mat, 0.025, 0.3, 0.03, 0.055, 0.15, f === 1 ? 1 : 1.25); if (i !== 1) put(mat, 0.11, 0.04, 0.03, 0.1, 0.28, f === 1 ? 1 : 1.25); else { put(mat, 0.2, 0.04, 0.03, 0.145, 0.29, 1); put(mat, 0.025, 0.3, 0.03, 0.235, 0.15, 1); put(mat, 0.13, 0.09, 0.06, 0.18, 0, f); } }
        for (const x of i === 1 ? [0, 0.18] : [0]) { const o = new THREE.Mesh(g.box, C); o.scale.set(0.06, 0.035, 0.07); o.position.set(x - 0.02, 0.015, 0); q.add(o); }
        hub.add(q); q.scale.setScalar(1.05); const yaw = Math.atan2(dir.x, dir.z);
        return X.fly(hub, from.clone().add(V(0, i * 0.05, 0)), to.clone().add(V(0, (i - 1) * 0.14, 0)), flight(d, 1 + i * 0.18), { arc: 0.15 + i * 0.12, orient: false, trail: { col: E.a, size: 0.07, rate: 40 }, each(dt, k) { const s = Math.sin(k * 9 + i * 2.1) * 0.2 * Math.sin(Math.PI * k); q.position.set(0, s, 0); q.rotation.set(0, yaw + Math.PI / 2 + s, Math.sin(k * 11 + i) * 0.35); } });
      };
      X.ring(from.clone().setY(from.y - 0.5), 0.2, 1, E.a, 0.35, { a: 0.5 });
      const L = [0, 1, 2].map(note); Promise.all(L).then(() => { A.dispose(); B.dispose(); C.dispose(); });
      return L[0].then(() => land(8));
    }
    case 'beat': case 'gust': { // a drum's beat, a wave of air: rings that widen as they go
      const g = geo(), M = [solid(E.b, 0.95), solid(E.a, 0.85), solid(E.a, 0.55)];
      const L = M.map((mat, i) => { const hub = new THREE.Group(), h = new THREE.Mesh(g.hoop, mat); hub.add(h); const a0 = mat.opacity; return X.fly(hub, from, to, flight(d, 0.85 + i * 0.17), { arc: 0, trail: i ? null : { col: E.a, size: 0.08, rate: 50 }, each(dt, k) { h.scale.setScalar(0.16 + (0.62 - i * 0.12) * k); mat.opacity = a0 * (1 - 0.35 * k); } }); });
      Promise.all(L).then(() => M.forEach((q) => q.dispose())); if (S.kind === 'beat') X.glow(from, 0.4, E.a, 0.16, { size1: 1.3 });
      return L[0].then(() => { land(8); X.ring(to.clone().setY(to.y - 0.6), 0.2, 1.2, E.a, 0.3, { a: 0.5 }); });
    }
    case 'cut': { // the swing goes on without the blade
      F.cut(from, Math.atan2(dir.x, dir.z), { E, r: 0.85, arc: 2, w: 0.3, tilt: rnd(-0.5, 0.5), life: 0.32, sweep: 0.35, go: to.clone().sub(from).multiplyScalar(0.94) });
      return after(0.2).then(() => land(6));
    }
    case 'bolt': X.bolt(from, to, E.a, 0.3); X.glow(from, 0.5, E.b, 0.16); return after(0.08).then(() => { land(10); X.glow(to, 1.5, E.a, 0.2); });
    case 'stone': return F.boulder(from, to, 0.26, E);
    case 'spike': return F.shaft(from, to, E, { len: 1.05, w: 0.16, rate: 60 }).then(() => land(10));
    case 'spit': return F.orb(from, to, E, 0.24, { arc: Math.min(1, 0.2 + d * 0.1) }).then(() => land(12));
    case 'bugs': return Promise.all([0, 1, 2, 3].map((i) => F.boulder(from.clone().add(V(rnd(-0.12, 0.12), rnd(-0.1, 0.1), rnd(-0.12, 0.12))), to.clone().add(V(rnd(-0.25, 0.25), rnd(-0.3, 0.3), rnd(-0.25, 0.25))), 0.1 + i * 0.01, E)));
    case 'feathers': return Promise.all([-1, 0, 1].map((i) => F.shaft(from.clone().add(V(dir.z * i * 0.4, 0.2 - Math.abs(i) * 0.15, -dir.x * i * 0.4)), to.clone().add(V(0, i * 0.18, 0)), E, { len: 0.75, w: 0.1 }))).then(() => land(8));
    case 'card': { const c = cardMesh(SUITS[(Math.random() * SUITS.length) | 0]); c.scale.setScalar(2.3); return X.fly(c, from, to, 200 + d * 20, { arc: rnd(0.05, 0.4), orient: false, spin: 18, trail: { col: 0xff8ab0, size: 0.07, rate: 40 } }); }
    case 'sword': { let mat = null; m.traverse((o) => { if (!mat && o.isMesh && o.material?.vertexColors) mat = o.material; }); const b = heldMesh('sword', 'iron', null, mat || new THREE.MeshLambertMaterial({ vertexColors: true })), t = new THREE.Group(), h = new THREE.Group(); b.position.z = -0.35; t.add(b); h.add(t);
      return X.fly(h, from, to, flight(d, 1.1), { arc: 0.1 + d * 0.05, trail: { col: 0xdfe8ff, size: 0.05, rate: 34 }, each(dt) { t.rotation.x += 21 * dt; } }).then(() => land(8)); }
    case 'hurl': return hurl(F, m, from, to, S, left);
  }
  return X.arrow(from, to);
}

// The weapon itself, out of the hand and back in it a moment after it has struck. (Its own meshes drawn a second time, so
// that a Legend flies as itself.) Whatever ends the flight, the hand is never left empty (vfx.js drop calls `off`).
function hurl(F, m, from, to, S, left) {
  m.userData.flung?.(); // (a second throw before the first is back)
  const X = F.x, E = S.E, H = heldOf(m), q = H[left ? 1 : 0] || H[0], B = q && measure(q), d = from.distanceTo(to); if (!B) return fire(F, m, from, to, { ...S, kind: 'cut' });
  const hub = new THREE.Group(), turn = new THREE.Group(), c = new THREE.Group(), s = q.getWorldScale(V()), inv = new THREE.Matrix4(), w = m.userData.weapon, point = POINT.has(w);
  q.updateWorldMatrix(true, true); inv.copy(q.matrixWorld).invert();
  q.traverse((o) => { if (!o.isMesh || o.userData.kindled || !o.visible) return; const n = new THREE.Mesh(o.geometry, o.material); n.matrixAutoUpdate = false; n.matrix.multiplyMatrices(inv, o.matrixWorld); n.castShadow = o.castShadow; c.add(n); });
  const mid = B.end.clone().add(B.root).multiplyScalar(0.5); mid.setComponent(B.ax, point ? (B.lo + B.hi) / 2 : B.hi - B.len * 0.3); // (it turns about its head, where the weight is)
  c.scale.copy(s); c.position.copy(mid).multiply(s).negate(); const lie = new THREE.Group(); if (B.ax === 1) lie.rotation.x = Math.PI / 2; lie.add(c); turn.add(lie); hub.add(turn);
  // (out of sight by its layers as well: those who draw and sheathe, Momon or the Swords, are shown theirs again every frame)
  const hid = []; q.traverse((o) => { hid.push([o, o.layers.mask]); o.layers.mask = 0; });
  q.visible = false; let off = false; const back = () => { if (off) return; off = true; q.visible = true; for (const [o, k] of hid) o.layers.mask = k; if (m.userData.flung === back) m.userData.flung = null; }; m.userData.flung = back;
  const tail = S.el === 'steel' ? { col: 0xdfe8ff, size: 0.05, rate: 34 } : { col: E.a, size: 0.09, rate: 70 };
  return X.fly(hub, from, to, flight(d, point ? 0.95 : 1.12), { arc: Math.min(1.2, 0.1 + d * (point ? 0.08 : 0.06)), trail: tail, each(dt) { if (!point) turn.rotation.x += 21 * dt; else turn.rotation.z += 7 * dt; } }).then(() => {
    if (S.el !== 'steel') F.sparks(to, 9, E, { speed: 3.2, life: 0.4, size: 0.08 });
    const l = X.add(new THREE.Object3D(), 0.3, (k) => { if (k >= 1) back(); }); l.off = back;
  });
}
