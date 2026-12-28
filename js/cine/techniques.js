// Gojo's and Sukuna's techniques as they are used in a scene, out of a fight (#455): the step `technique`. In a battle they
// are game/techniqueFx.js and game/spectacle.js; these are the same things small and quick enough to be thrown about by two
// people standing in a field. Every one puts itself into the scene's own effects and takes itself away.
import { THREE as T } from '../render/renderer.js';
import { Forms } from '../render/forms.js';
import { EL } from '../data/spellooks.js';
import { orb, effect } from '../game/techniqueFx.js';

const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), smooth = T.MathUtils.smoothstep;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const WHITE = [0xffffff, 0xffd8dc, 0xff2a48];
// (these are seen by daylight, so what matters is drawn solid, not as light)
const solid = (col, a = 1) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: a, side: T.DoubleSide, depthWrite: false, toneMapped: false, fog: false });

// one flying cut: thin, curved, white with a red back edge. It goes from a to b and is gone (or is stopped there: `stop`).
let CUT = null;
function cutGeo() {
  if (CUT) return CUT;
  const shape = (w) => { const p = [], ix = [], N = 18; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, t = (1 - u * u) * w, z = -0.32 * u * u; p.push(u, 0, z, u, 0, z - t); if (i < N) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  return (CUT = [shape(0.16), shape(0.055)]);
}
function flying(P, a, b, len, sec, stop, after) {
  const [wide, thin] = cutGeo(), A = solid(0xe4142f, 0.85), B = solid(0xffffff), g = new T.Group(), hub = new T.Group();
  g.add(new T.Mesh(wide, A), new T.Mesh(thin, B)); for (const m of g.children) m.renderOrder = 7; g.children[1].position.y = 0.004; hub.add(g); hub.position.copy(a); hub.lookAt(b); g.rotation.z = rnd(-1.3, 1.3); g.scale.setScalar(len);
  let done = false;
  P.vfx.add(hub, sec * 1.16, (k) => {
    const u = Math.min(1, k * 1.16); hub.position.copy(a).lerp(b, u);
    if (u >= 1) { if (!done) { done = true; after?.(b, hub); } const e = 1 - (k - 1 / 1.16) / (1 - 1 / 1.16); A.opacity = 0.85 * e; B.opacity = e; if (stop) g.scale.set(len * (1 + (1 - e) * 0.25), len, len * e); }
  }, [A, B]);
}
// Infinity: whatever was coming at him has stopped, and the space in front of him shows where
// (P: a scene, or a battle: { forms, vfx })
export function ripple(P, at, dir, r = 0.6, life = 0.55) {
  const F = P.forms, q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
  for (let i = 0; i < 3; i++) { const m = solid(i === 1 ? 0xffffff : 0x3f86ff, 0.9); F.mesh(F.g.thin, m, life, (o, k) => { const u = Math.max(0, (k - i * 0.13) / (1 - i * 0.13)); o.position.copy(at).addScaledVector(dir, 0.02 * i); o.quaternion.copy(q); o.scale.setScalar(Math.max(0.001, r * (0.12 + 0.88 * Math.sqrt(u)))); m.opacity = u <= 0 ? 0 : 0.85 * (1 - u) ** 1.3; }); }
  const h = solid(0x9cc4ff, 0.35); F.mesh(F.g.hex, h, life * 0.7, (o, k) => { o.position.copy(at); o.quaternion.copy(q); o.scale.setScalar(r * (0.3 + 0.3 * k)); h.opacity = 0.4 * (1 - k); });
  P.vfx.burst(at, 5, { col: [0xffffff, 0x9cc4ff], dir: dir.clone(), speed: 2.2, g: 5, life: 0.35, size: 0.05 });
}
// The same in a fight, to be read from any side: the rings run out over the round of it, and a piece of the round itself
// shows for a moment. mid: the middle of him, dir: towards whatever was stopped.
let CAP = null;
export function shell(P, mid, dir, R = 0.95, life = 0.7) {
  const F = P.forms, q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dir), most = 1.25; // (how far round it runs, in radians)
  CAP ||= new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, most).rotateX(Math.PI / 2);
  const cap = solid(0x8fc0ff, 0.34); F.mesh(CAP, cap, life, (o, k) => { o.position.copy(mid); o.quaternion.copy(q); o.scale.setScalar(R * (1 + 0.04 * k)); cap.opacity = 0.34 * Math.min(1, k * 9) * (1 - k) ** 1.2; });
  for (let i = 0; i < 4; i++) {
    const m = solid(i % 2 ? 0xffffff : 0x2f78ff, 0.95);
    F.mesh(F.g.thin, m, life, (o, k) => {
      const u = Math.max(0.001, (k - i * 0.12) / (1 - i * 0.12)), a = most * Math.sqrt(u);
      o.position.copy(mid).addScaledVector(dir, R * Math.cos(a) * 1.01); o.quaternion.copy(q); o.scale.set(R * Math.sin(a), R * Math.sin(a), 1.4); m.opacity = u <= 0.002 ? 0 : 0.95 * (1 - u) ** 0.9;
    });
  }
  P.vfx.burst(mid.clone().addScaledVector(dir, R), 9, { col: [0xffffff, 0x9cc4ff], dir: dir.clone(), speed: 2.4, g: 3, life: 0.4, size: 0.06 });
}
// a cut in the ground from a to b, along whatever the ground does
function gash(P, a, b, life = 5, w = 0.11) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(4, Math.ceil(L * 4)), sx = -(b.z - a.z) / L, sz = (b.x - a.x) / L;
  const strip = (width, y) => { const p = [], ix = []; for (let i = 0; i <= n; i++) { const u = i / n, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, h = P.groundAt(x, z) + y, t = width * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 4)); p.push(x + sx * t, h, z + sz * t, x - sx * t, h, z - sz * t); if (i < n) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  const G = [strip(w * 2.1, 0.045), strip(w, 0.055)], M = [solid(0xe8152f, 0.9), solid(0x0a0408, 0.95)], grp = new T.Group();
  G.forEach((g, i) => { const m = new T.Mesh(g, M[i]); m.renderOrder = 2 + i; m.frustumCulled = false; M[i].polygonOffset = true; M[i].polygonOffsetFactor = -3 - i; grp.add(m); });
  let at = 0;
  P.vfx.add(grp, life, (k) => {
    const run = Math.min(1, k * life / 0.16), c = Math.round(run * n) * 6; for (const g of G) g.setDrawRange(0, c);
    for (; at < run * n; at++) { const u = at / n; if (at % 2) continue; const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; P.vfx.p({ x, y: P.groundAt(x, z) + 0.1, z, vx: sx * rnd(-1.6, 1.6), vz: sz * rnd(-1.6, 1.6), vy: rnd(1.5, 3.8), g: 11, drag: 0.4, life: rnd(0.4, 0.8), size: rnd(0.07, 0.15), size1: 0.05, col: pick([0x5a4326, 0x6e8a3a, 0x3f3020]), glow: false, floor: P.groundAt(x, z) }); }
    const hot = Math.max(0, 1 - k * life / 1.5); M[0].opacity = 0.9 * hot; M[1].opacity = 0.95 * (k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1);
  }, [...G, ...M]);
}
const handOf = (P, a) => { const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)); return P.chest(a).addScaledVector(f, 0.62).add(V(0, 0.22, 0)); };

// (their names: cine/format.js TECHNIQUES)
const DO = {
  // a flight of cuts from one to the other, one after another; `stop`: they get as far as his Infinity
  flurry(P, s, from, to, dur) {
    const n = s.count ?? 12, r = s.size ?? 1;
    for (let i = 0; i < n; i++) P.forms.later(i / n * dur, () => {
      const a = from().add(V(rnd(-0.35, 0.35), rnd(-0.35, 0.5), rnd(-0.35, 0.35))), t = to().add(V(rnd(-0.3, 0.3), rnd(-0.45, 0.45), rnd(-0.3, 0.3))), d = t.clone().sub(a), L = d.length() || 1; d.divideScalar(L);
      const b = s.stop ? t.addScaledVector(d, -0.85) : t.addScaledVector(d, 1.2);
      flying(P, a, b, rnd(0.45, 0.8) * r, Math.max(0.09, L / 26), s.stop, (p) => { if (s.stop) { ripple(P, p, d.clone().negate(), rnd(0.35, 0.6)); if (i % 2 === 0) P.sfx('clink', {}); } });
      if (i % 2 === 0) P.sfx('swing', {});
    });
  },
  infinity(P, s, from, to) { const p = to(), d = from().sub(p).setY(0).normalize(); ripple(P, p.addScaledVector(d, 0.7), d, (s.size ?? 1) * 0.95, 0.7); P.sfx('deflect', {}); },
  gash(P, s, from, to) { gash(P, P.wp(s.from), P.wp(s.to), s.life ?? 6, 0.1 * (s.size ?? 1)); P.sfx('shatter', {}); },
  // cut to pieces all at once: a net of cuts, there and gone
  cleave(P, s, from, to) {
    const c = to(), d = c.clone().sub(from()).setY(0).normalize(), side = V(d.z, 0, -d.x), R = 0.95 * (s.size ?? 1);
    for (let i = 0; i < 9; i++) P.forms.later(i * 0.022, () => { const a = (i % 2 ? 0.8 : -0.75) + rnd(-0.16, 0.16), o = (((i / 2) | 0) - 2) * 0.3, dir = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP, Math.sin(a)), n = side.clone().multiplyScalar(-Math.sin(a)).addScaledVector(UP, Math.cos(a)), m = c.clone().addScaledVector(n, o).addScaledVector(d, -0.25);
      const A = solid(0xe4142f, 0.8), B = solid(0xffffff), q = new T.Quaternion().setFromUnitVectors(V(1, 0, 0), dir); for (const [M, w, k0] of [[A, 0.06, 6], [B, 0.022, 7]]) P.forms.mesh(P.forms.g.rock, M, 0.3, (o2, k) => { o2.position.copy(m); o2.quaternion.copy(q); o2.renderOrder = k0; o2.scale.set(R * Math.min(1, 0.2 + k * 8), Math.max(1e-4, w * (1 - k)), Math.max(1e-4, w * (1 - k))); }); });
    P.vfx.burst(c, 26, { col: WHITE, speed: 5, g: 6, life: 0.45, size: 0.07 }); P.sfx('hit', { dtype: 'slash', crit: true }); P.sfx('shatter', {}); P.shake = Math.max(P.shake, 0.35);
  },
  // Lapse Blue: a point that pulls everything in
  blue(P, s, from, to, dur) {
    const c = to(), R = 0.42 * (s.size ?? 1), f = P.groundAt(c.x, c.z); P.sfx('aura', {});
    effect(P.vfx, dur, (g) => { const o = orb(g, 0x0a4cff); return (k) => o(c, R * smooth(k, 0, 0.28) * (1 - smooth(k, 0.86, 1)), k * dur * 2.4); });
    P.forms.stream(dur * 0.86, 70, () => { const a = rnd(0, 6.28), d = rnd(1.4, 3), x = Math.cos(a) * d, z = Math.sin(a) * d, low = Math.random() < 0.55, y = low ? f + 0.1 : c.y + rnd(-0.8, 1.2), v = 3.1; P.vfx.p({ x: c.x + x, y, z: c.z + z, vx: -x * v, vz: -z * v, vy: (c.y - y) * v, drag: 0, life: 0.31, size: rnd(0.05, 0.12), size1: 0.02, glow: !low, col: low ? pick([0x5a4326, 0x6e8a3a, 0x8fae4a]) : pick([0x3a78ff, 0xbfe0ff, 0xffffff]) }); });
    P.forms.mesh(P.forms.g.thin, solid(0x3f86ff, 0.8), dur * 0.9, (o, k, t) => { o.rotation.x = -Math.PI / 2; o.position.set(c.x, f + 0.09, c.z); const u = 1 - (t * 1.9 % 1); o.scale.setScalar(0.1 + 2.6 * u); o.material.opacity = 0.75 * (1 - u) * (1 - k); });
  },
  // Reversal Red: held at a fingertip, let go, and everything in front of it is pushed away
  red(P, s, from, to, dur) {
    const hold = dur * 0.45, a = from(); let shot = false, hit = false, at = null; P.sfx('aura', {});
    effect(P.vfx, dur, (g) => { const o = orb(g, 0xff0a1c); return (k) => {
      const t = k * dur; if (t < hold) { at = from(); o(at, 0.2 * smooth(t, 0, hold * 0.6), t * 3); return; }
      if (!shot) { shot = true; a.copy(at || from()); P.sfx('release', {}); }
      const u = Math.min(1, (t - hold) / Math.max(0.08, dur * 0.2)), b = to(); o(a.clone().lerp(b, u), 0.2 + 0.28 * u + (u >= 1 ? 0.5 * smooth(t, hold + dur * 0.2, dur) : 0) - (u >= 1 ? 0.98 * smooth(t, hold + dur * 0.3, dur) : 0), t * 3);
      if (u >= 1 && !hit) { hit = true; const G = b.clone().setY(P.groundAt(b.x, b.z)); P.forms.shock(G, 2.6 * (s.size ?? 1), EL.reversal, 0.5, { h: 0.6 }); P.forms.shell(b, 1.5 * (s.size ?? 1), EL.reversal, 0.4, {}); P.vfx.burst(b, 46, { col: [0xff0a28, 0xff8a96, 0xffffff], speed: 7, g: 5, life: 0.55, size: 0.1 }); P.sfx('explode', { dtype: 'arcane' }); P.shake = Math.max(P.shake, 0.75); }
    }; });
  },
  // the next one, ready in his hand, until it is let go of or put away: `what` red, blue or cut
  hold(P, s, from, to, dur, a) {
    if (s.what === 'cut') effect(P.vfx, dur, (g) => { const B = []; for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.OctahedronGeometry(), solid(i % 3 ? 0xe4142f : 0xffffff)); m.renderOrder = 6 + (i % 3 ? 0 : 1); g.add(m); B.push(m); } return (k) => { const t = k * dur, on = smooth(t, 0, 0.35) * (1 - smooth(k, 0.85, 1)), c = handOf(P, a); B.forEach((b, i) => { const q = i * 2.4 + t * 1.6; b.position.copy(c).add(V(Math.sin(q) * 0.6, Math.cos(q) * 0.56, 0.4 * Math.sin(q * 2))); b.rotation.set(q, 0.4, q + 0.55); b.scale.set(0.034, 0.4 + 0.18 * Math.sin(t * 6 + i), 0.028).multiplyScalar(Math.max(0.001, on)); }); }; });
    else effect(P.vfx, dur, (g) => { const o = orb(g, s.what === 'blue' ? 0x0a4cff : 0xff0a1c); return (k) => { const t = k * dur; o(handOf(P, a).add(V(0, 0.12, 0)), (s.size ?? 1) * 0.26 * smooth(t, 0, 0.4) * (1 - smooth(k, 0.85, 1)) * (1 + 0.05 * Math.sin(t * 21)), t * 2.4); }; });
    P.sfx('aura', {});
  },
  // the air comes apart like glass where that is
  break(P, s, from, to) {
    const c = to(), F = P.forms, m = solid(0xffffff), n = s.count ?? 34, R = s.size ?? 1, S = Array.from({ length: n }, () => ({ v: V(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2.5, 7) * R), r: rnd(0, 6), z: rnd(0.07, 0.24) }));
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.4, 0, 0.6, -0.2, 0, -0.1, 0.6, 0], 3));
    F.many(tri, m, n, 1.3, (d, i, k, t) => { const q = S[i]; d.position.copy(c).addScaledVector(q.v, (1 - Math.exp(-t * 2.6)) / 2.6); d.position.y -= 2.2 * t * t; d.rotation.set(q.r + t * 7, q.r * 2 + t * 5, q.r); d.scale.setScalar(q.z * (1 - k * k)); }, (i) => pick([0xffffff, 0x8088b8, 0x30345c]));
    F.x.live[F.x.live.length - 1].mats.push(tri); P.sfx('shatter', {});
  },
};
// s: the step (cine/format.js `technique`), its places worked out; A: who does it, B: who it is done to (either may be missing)
export const KINDS = Object.keys(DO);
export function technique(P, s, a, b) {
  const f = DO[s.kind]; if (!f) return; P.forms ||= new Forms(P.vfx);
  const spot = (p) => (p.dy ? P.wp(p) : P.aim(p));
  const from = () => (s.from ? spot(s.from) : a ? handOf(P, a) : P.wp(null, 1.2)), to = () => (b ? P.chest(b) : s.to ? spot(s.to) : from());
  f(P, s, from, to, s.dur, a);
}
