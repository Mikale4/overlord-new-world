// The Ten Shadows in a fight (data/kits/guest_sukuna.js gb_ten_shadows). What Sukuna calls with one of these skills
// comes up out of a pool of his shadow, does what it was called for, and goes down into it again; the blow, and the
// numbers with it, land when the beast does (game/spectacle.js magic). Only the drawing: the rules do not know of it.
// Bodies: render/tenshadows.js. The ones that stay and fight (the dogs, the winged toads, Agito, Mahoraga) are summons
// like any other, and come up the same way (rise, from battleview.js onSummon).
import { THREE } from '../render/renderer.js';
import { presetModel, animate, playAction } from '../render/models.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { sin, cos, PI, min, max, atan2 } = Math;
const ease = (k) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const INK = [0x050308, 0x0c0814, 0x160c24];

// the pool it comes up out of
function pool(S, p, r, life) {
  const { F, v } = S; F.scorch(p, r * 1.15, life, 0x000000); F.scorch(p, r * 0.8, life, 0x000000);
  F.stream(min(0.5, life), 46, () => { const a = Math.random() * PI * 2, d = r * (0.5 + 0.5 * Math.random()); v.vfx.p({ x: p.x + cos(a) * d, y: p.y + 0.06, z: p.z + sin(a) * d, vy: 0.7 + Math.random() * 1.6, g: 0.6, drag: 0.8, life: 0.7, size: 0.16, size1: 0.02, col: INK[(Math.random() * 3) | 0], glow: false }); });
}
// One beast, for `life` seconds: up out of the ground, where at(t) says it is, and down again at the end.
//   at(t) → { p, yaw, state, up }   up: metres off the ground; acts: [[when, action, how long]]
function beast(S, name, life, at, { variant, acts = [], rise = 0.32, sink = 0.34, depth = 1, scale = 1, wet = true, pose = null } = {}) {
  const v = S.v, m = presetModel(name, { battle: true, variant, scale }), h = m.userData.height || 1.8, sh = m.userData.shadow, y0 = new THREE.Group(); y0.add(m);
  let t = 0, i = 0; const first = at(0); if (wet) pool(S, first.p, max(0.7, (sh?.scale.x || 0.8) * 1.05), rise + 0.5);
  const l = v.vfx.add(y0, life, (k, dt) => {
    t = k * life; const w = at(t), down = 1 - ease(t / rise), out = ease((t - (life - sink)) / sink), sunk = max(down, out) * depth;
    m.position.copy(w.p); m.position.y += (w.up || 0) - sunk * (h * 1.04 + (w.up || 0)); m.rotation.y = w.yaw;
    if (sh) { sh.visible = sunk < 0.25; }
    while (i < acts.length && t >= acts[i][0]) { playAction(m, acts[i][1], acts[i][2] || 0.5); i++; }
    animate(m, dt || 0.016, w.state || 'idle', w.speed); pose?.(m.userData.rig, t);
  }, [m.userData.mat]);
  if (wet) S.F.later(max(0, life - sink - 0.05), () => { const e = at(life); pool(S, e.p, max(0.7, (sh?.scale.x || 0.8) * 1.05), 0.7); });
  return { m, l };
}
// something that comes up to stay (battleview.js onSummon)
export async function riseUp(v, m) {
  const S = v.spec, p = m.position.clone(), h = (m.userData.height || 1.8) * 1.05; pool(S, p, max(0.7, (m.userData.shadow?.scale.x || 0.8) * 1.05), 1);
  if (m.userData.shadow) m.userData.shadow.visible = false;
  await v.tween(0.55, (k) => { m.position.y = p.y - h * (1 - ease(k)); }); m.position.copy(p);
  if (m.userData.shadow) m.userData.shadow.visible = true;
}

// where things stand to one another: from the one who calls to the one it is for
function field(S, C) {
  const v = S.v, P = C.m.position.clone(), A = (C.tm && C.tm !== C.m && !C.wide ? C.tm.position : C.c).clone(), d = A.clone().sub(P).setY(0), far = d.length(), f = far > 0.2 ? d.multiplyScalar(1 / far) : C.fwd.clone(), s = V(f.z, 0, -f.x), G = v.b.grid;
  const on = (p) => p.setY(v.wpos(p.x - G.ox, p.z - G.oz).y); // (on the ground wherever it is)
  return { v, P, A, f, s, far, yaw: atan2(f.x, f.z), on, from: (o, a, b) => on(o.clone().addScaledVector(f, a).addScaledVector(s, b)), face: (a, b) => atan2(b.x - a.x, b.z - a.z) };
}
const lerp = (a, b, k) => a.clone().lerp(b, max(0, min(1, k)));

// each: what comes, how, and which of the ordinary effects goes with it when it lands ('' for none)
export const SHADOWS = {
  // white rabbits, pouring out from under him and away on every side
  k_rabbit_escape: async (S, C) => {
    const { v, P, on } = field(S, C), n = 11; pool(S, P, 1.5, 1.7);
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2 + (i % 2) * 0.3, wait = (i % 4) * 0.07, r0 = 0.35, r1 = 1.9 + (i * 0.37 % 1) * 1.7, bend = i % 2 ? 0.7 : -0.7;
      v.wait(wait).then(() => v.skip || beast(S, 'shadow_rabbit', 1.55, (t) => { const k = min(1, t / 1.35), q = a + bend * k, r = r0 + (r1 - r0) * k, p = on(V(P.x + sin(q) * r, 0, P.z + cos(q) * r)); return { p, yaw: q + bend * 0.5, up: Math.abs(sin(t * 9 + i)) * 0.34, state: 'run' }; }, { wet: false, rise: 0.18, sink: 0.24, scale: 0.85 + (i % 3) * 0.12 }));
    }
    v.sfx('land', {}, C.m); await v.wait(0.55);
  },
  // the toad, at his side: its tongue goes round them and has them back
  k_toads_tongue: async (S, C) => {
    const { v, P, A, from, face } = field(S, C), at = from(P, 0.35, 1.35), yaw = face(at, A), b = beast(S, 'shadow_toad', 1.75, () => ({ p: at, yaw }), { acts: [[0.38, 'cast', 0.6]] });
    await v.wait(0.42); v.sfx('swing', {}, C.m);
    const mouth = at.clone().add(V(sin(yaw) * 0.55, (b.m.userData.height || 1.4) * 0.62, cos(yaw) * 0.55)), mat = new THREE.MeshLambertMaterial({ color: 0xd84a62, emissive: 0x3a0a14 }), g = new THREE.CylinderGeometry(0.055, 0.085, 1, 8); g.rotateX(PI / 2); g.translate(0, 0, 0.5);
    const tongue = new THREE.Mesh(g, mat), tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat), T = 0.75, both = new THREE.Group(); both.add(tongue, tip);
    v.vfx.add(both, T, (k) => { const to = C.tm ? v.chest(C.tm) : C.to, out = k < 0.22 ? ease(k / 0.22) : k < 0.7 ? 1 : 1 - ease((k - 0.7) / 0.3), e = mouth.clone().lerp(to, out); tongue.position.copy(mouth); tongue.lookAt(e); tongue.scale.set(1, 1, max(0.01, mouth.distanceTo(e))); tip.position.copy(e); }, [mat, g, tip.geometry]);
    await v.wait(0.17); for (let i = 0; i < 3; i++) S.F.later(i * 0.06, () => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 18), new THREE.MeshLambertMaterial({ color: 0xd84a62, emissive: 0x3a0a14 })); h.rotation.x = PI / 2; v.vfx.add(h, 0.5, () => { const c = C.tm ? v.chest(C.tm) : C.to; h.position.set(c.x, c.y - 0.22 + i * 0.2, c.z); }, [h.geometry, h.material]); });
    S.F.sparks(C.to, 14, { a: 0xd84a62, b: 0xffb0bc }, { speed: 3 }); v.shake(0.14);
  },
  // the owl: up over his head, and down on them with the storm under its wings
  k_nue_lightning: async (S, C) => {
    const { v, P, A, f, from } = field(S, C), a = from(P, -0.6, 0), b = A.clone().addScaledVector(f, 3.4); S.dusk(0.5, 1.5);
    const b1 = beast(S, 'shadow_owl', 1.5, (t) => { const k = ease((t - 0.42) / 0.7); return { p: lerp(a, b, k), yaw: atan2(f.x, f.z), up: -0.9 + 0.7 * ease(t / 0.4) - 0.9 * sin(PI * min(1, k * 1.05)) + 2 * max(0, k - 0.6), state: t > 0.4 ? 'run' : 'idle' }; }, { acts: [[0.5, 'slash', 0.6]], sink: 0.15 });
    S.F.stream(1.1, 22, () => { const c = v.chest(b1.m), side = Math.random() < 0.5 ? 1 : -1; c.y += 0.5; v.vfx.bolt(c.clone().add(V(f.z * side * 1.4, 0.3, -f.x * side * 1.4)), c.clone().add(V(f.z * side * 2 + Math.random() - 0.5, -1.4, -f.x * side * 2 + Math.random() - 0.5)), 0xaee4ff, 0.16, { width: 0.04 }); });
    v.sfx('fled', {}, C.m); await v.wait(0.78); return 'bolts';
  },
  // the serpent: out of the ground behind them, over the top, and shut
  k_great_serpent: async (S, C) => {
    const { v, A, from, yaw } = field(S, C), at = from(A, 1.35, 0.1); beast(S, 'shadow_serpent', 1.7, () => ({ p: at, yaw: yaw + PI }), { rise: 0.4, acts: [[0.4, 'smash', 0.55]] });
    S.F.rubble(at, 16, 0.9, [0x3a342c, 0x5a4a3a]); v.shake(0.24); v.sfx('land', {}, C.m); await v.wait(0.66); return 'burst';
  },
  // the elephant, behind him, and the water over his head
  k_max_elephant: async (S, C) => {
    const { v, P, f, from, yaw } = field(S, C), at = from(P, -2.4, -1.8); beast(S, 'shadow_elephant', 2.1, () => ({ p: at, yaw }), { rise: 0.42, pose: (R, t) => { if (R.head) R.head.rotation.x -= 0.86 * ease((t - 0.36) / 0.3) * (1 - ease((t - 1.5) / 0.35)); } }); // (the trunk up)
    v.shake(0.3); v.sfx('slam', {}, C.m); await v.wait(0.62);
    const nose = at.clone().addScaledVector(f, 3.1).setY(at.y + 2.05), L = C.c.distanceTo(nose);
    S.F.stream(0.75, 320, () => { const d = C.c.clone().sub(nose).setY(0).normalize(), q = (Math.random() - 0.5) * 0.3, sp = L * (1.5 + Math.random() * 0.7); v.vfx.p({ x: nose.x, y: nose.y, z: nose.z, vx: (d.x + d.z * q) * sp, vy: 1.6 + Math.random() * 1.6, vz: (d.z - d.x * q) * sp, g: 9, drag: 0.25, life: 0.8, size: 0.17, size1: 0.1, col: [0x9adcff, 0x4aa8e8, 0xe8f8ff][(Math.random() * 3) | 0], glow: false, floor: C.c.y }); });
    await v.wait(0.4); return 'wave';
  },
  // the deer, stood over whoever is to be mended
  k_round_deer: async (S, C) => {
    const { v } = field(S, C), t = C.tm || C.m, yaw = t.rotation.y, at = t.position.clone().add(V(-sin(yaw) * 1.7, 0, -cos(yaw) * 1.7)), G = v.b.grid; at.y = v.wpos(at.x - G.ox, at.z - G.oz).y;
    beast(S, 'shadow_deer', 2, () => ({ p: at, yaw }), { rise: 0.45, acts: [[0.5, 'bow', 0.8]] }); await v.wait(0.62); return 'heal';
  },
  // the ox, that only runs straight
  k_piercing_ox: async (S, C) => {
    const { v, P, f, from, yaw } = field(S, C), L = (C.len || 6) + 0.8, a = from(P, -0.4, 1.1), b = from(P, L, 0), T = 0.55;
    beast(S, 'shadow_ox', 0.45 + T + 0.45, (t) => { const k = max(0, min(1, (t - 0.4) / T)); return { p: lerp(a, b, k * k * 0.4 + k * 0.6), yaw, state: k > 0 && k < 1 ? 'run' : 'idle', speed: 2 }; }, { rise: 0.3, sink: 0.3 });
    v.sfx('slam', {}, C.m); await v.wait(0.42); S.F.stream(T, 80, (k) => { const p = lerp(a, b, k); S.F.rubble(p, 1, 0.5, [0x6a5a48, 0x3a2e26]); S.F.smoke(p, 1, 0.5, { cols: [0x6a6056, 0x8a8074] }); }); v.shake(0.34);
    await v.wait(T * 0.6); for (const m of S.who ? S.who(C) : []) v.vfx.burst(v.chest(m), 14, { col: [0xffffff, 0xff5a3a], speed: 5, life: 0.3, size: 0.12 });
  },
  // the tiger, at their backs
  k_tiger_funeral: async (S, C) => {
    const { v, A, f, from, yaw } = field(S, C), a = from(A, 2.5, -0.8), b = from(A, 0.95, -0.15), y = atan2(b.x - a.x, b.z - a.z), to = y + atan2(sin(yaw + PI - y), cos(yaw + PI - y)); S.dusk(0.35, 1.2);
    beast(S, 'shadow_tiger', 1.65, (t) => { const k = ease((t - 0.42) / 0.24); return { p: lerp(a, b, k), yaw: y * (1 - k) + to * k, up: sin(PI * k) * 0.7, state: k > 0 && k < 1 ? 'run' : 'idle' }; }, { acts: [[0.52, 'slash', 0.5]] });
    await v.wait(0.66); return 'slash';
  },
  // three owls, one storm
  k_chimera_thunder: async (S, C) => {
    const { v, A, f } = field(S, C); S.dusk(0.6, 1.7);
    for (let i = 0; i < 3; i++) beast(S, 'shadow_owl', 1.75, (t) => { const a = i / 3 * PI * 2 + t * 2.6, r = 3.1 - ease((t - 0.5) / 0.5) * 1.1; return { p: V(A.x + sin(a) * r, A.y, A.z + cos(a) * r), yaw: a + PI / 2 + 0.35, up: 0.5 * ease(t / 0.45), state: 'run' }; }, { sink: 0.2 });
    v.sfx('fled', {}, C.m); await v.wait(0.72); return 'bolts';
  },
  // everything he keeps in there, up to its neck in it, all round them
  k_shadow_garden: async (S, C) => {
    const { v, A, on, face } = field(S, C), R = (C.r || 3) * 0.72, P = C.self ? C.m.position.clone() : A;
    [['divine_dog', 0], ['shadow_toad'], ['divine_dog', 1], ['shadow_serpent'], ['shadow_tiger'], ['shadow_rabbit'], ['shadow_ox'], ['shadow_rabbit']].forEach(([id, variant], i) => { const a = i / 8 * PI * 2 + 0.4, p = on(V(P.x + sin(a) * R, 0, P.z + cos(a) * R)); beast(S, id, 1.8 + (i % 3) * 0.1, () => ({ p, yaw: face(P, p) }), { variant, rise: 0.4 + (i % 3) * 0.08, acts: [[0.6 + (i % 4) * 0.08, 'slash', 0.5]] }); });
    await v.wait(0.45); return 'pit';
  },
  // the door open, and all of them through it at once
  k_all_ten_and_none_of_them_tame: async (S, C) => {
    const { v, P, A, on } = field(S, C); S.dusk(0.6, 1.8);
    [['shadow_ox', 0, -1], ['shadow_tiger', 0, 1.5], ['divine_dog', 0, -2.6], ['divine_dog', 1, 3], ['shadow_elephant', 0, 0.2, -1.8]].forEach(([id, variant, o, back = 0], i) => {
      const { from, yaw } = field(S, C), a = from(P, 0.4 + back, o), b = from(A, -0.7 + (id === 'shadow_elephant' ? -1.6 : 0), o * 0.45), y = atan2(b.x - a.x, b.z - a.z) || yaw;
      beast(S, id, 1.75, (t) => { const k = ease((t - 0.45 - i * 0.03) / 0.5); return { p: on(lerp(a, b, k)), yaw: y, state: k > 0.02 && k < 0.98 ? 'run' : 'idle', speed: 2 }; }, { variant, rise: 0.36, acts: [[0.85, 'slash', 0.5]] });
    });
    beast(S, 'shadow_serpent', 1.7, () => ({ p: on(A.clone().add(V(0, 0, 0)).addScaledVector(A.clone().sub(P).setY(0).normalize(), 1.7)), yaw: atan2(P.x - A.x, P.z - A.z) }), { rise: 0.45, acts: [[0.75, 'smash', 0.5]] });
    v.shake(0.35); v.sfx('slam', {}, C.m); await v.wait(0.92); return 'slash';
  },
};
// → the effect that goes with the blow, or null when the skill calls nothing up
export async function shadowCall(S, C, id) { const f = SHADOWS[id]; if (!f) return null; try { return (await f(S, C)) || ''; } catch (e) { console.warn('a shadow did not come up', e); return null; } }
