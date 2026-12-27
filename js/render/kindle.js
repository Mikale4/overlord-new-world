// The magic in the weapon (#440, the owner's ask: "you gotta give some like effects or some sparkle effects on the sword...
// or like for a gun there should be something close to the barrel"). While a spell or a skill is called on (models.js
// chantPose) what they hold is kindled in the spell's own colours: a light climbs it from the grip to the point, sparks run
// with it, and the spell gathers at its end: the muzzle of a gun behind a turning circle, the point of a blade, the head
// of an axe, the string of a bow, the crystal of a staff. Then it is let go from there, and that is where it leaves from.
//   const K = kindle(F, m, E, { sec, rank, el, seed, kind, to })   F: render/forms.js; sec until it is let go
//   K.tip()       where the spell is gathered now
//   K.loose(dir, quiet)  let go: the flash, the trail of the swing, the blast at the muzzle; quiet: it stays in what they
//                 hold (a fighter readying himself), and nothing leaves it
import { THREE } from './renderer.js';
import { isGun } from '../data/guns.js';
import { chantKind } from './models.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const _m = new THREE.Matrix4();

// How each element sits on what it is in: how its sparks move (up, spread, pull), how long they last, and what else it does
const WAY = {
  fire: { vy: 1.1, w: 0.25, g: -0.8, life: 0.45, size: 0.075 }, hellfire: { vy: 1.2, w: 0.3, g: -0.8, life: 0.5, size: 0.085 },
  cold: { vy: -0.15, w: 0.2, g: 0.7, life: 0.6, size: 0.06 }, lightning: { vy: 0.1, w: 0.9, g: 0, life: 0.16, size: 0.05, arcs: true },
  holy: { vy: 0.7, w: 0.12, g: -0.3, life: 0.6, size: 0.06 }, gold: { vy: 0.7, w: 0.15, g: -0.3, life: 0.55, size: 0.06 },
  negative: { vy: 0.35, w: 0.25, g: -0.2, life: 0.6, size: 0.075, dark: true }, shadow: { vy: 0.3, w: 0.25, g: -0.2, life: 0.6, size: 0.08, dark: true },
  poison: { vy: 0, w: 0.12, g: 2.2, life: 0.5, size: 0.06 }, acid: { vy: 0, w: 0.12, g: 2.2, life: 0.5, size: 0.06 }, blood: { vy: 0, w: 0.1, g: 2.6, life: 0.5, size: 0.065 },
  nature: { vy: 0.3, w: 0.4, g: 0.5, life: 0.7, size: 0.065 }, earth: { vy: 0.4, w: 0.3, g: 2, life: 0.5, size: 0.07 }, stone: { vy: 0.4, w: 0.3, g: 2, life: 0.5, size: 0.07 },
  wind: { vy: 0.2, w: 0.8, g: 0, life: 0.35, size: 0.05 }, sonic: { vy: 0.4, w: 0.5, g: 0, life: 0.4, size: 0.055 },
};
const PLAIN = { vy: 0.35, w: 0.3, g: 0, life: 0.45, size: 0.06 };

// What they hold to call it with, in each hand: the meshes render/weaponfx.js knows a weapon by
function heldBy(hand) { let w = null; hand?.traverse((o) => { if (!w && o.userData.wfx && o.visible && !o.userData.fist) w = o; }); return w; }
export function heldOf(m) {
  const R = m.userData.rig;
  if (!R || R.kind !== 'humanoid' || R.tt) return [];
  const a = m.userData.weapon === 'bow' ? heldBy(R.lHand) || heldBy(R.rHand) : heldBy(R.rHand) || (R.rWeapon?.visible ? R.rWeapon : null), b = R.twin ? heldBy(R.lHand) : null;
  return [a, b].filter((o, i, L) => o && shown(o, m) && L.indexOf(o) === i);
}
const shown = (o, m) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === m) return true; } return true; };
// Its own long axis, from where the light starts (just past the fist) to its far end, in its own frame, and the middle of
// what is at that end (a muzzle, a head); measured once for each
export function measure(o) {
  if (o.userData.kindle) return o.userData.kindle;
  o.updateMatrixWorld(true); const inv = _m.copy(o.matrixWorld).invert(), P = [], v = V();
  o.traverse((q) => { const g = q.geometry?.attributes?.position; if (!g || q.userData.kindled) return; const M = new THREE.Matrix4().multiplyMatrices(inv, q.matrixWorld), step = Math.max(1, Math.floor(g.count / 4000)); for (let i = 0; i < g.count; i += step) { v.fromBufferAttribute(g, i).applyMatrix4(M); P.push(v.x, v.y, v.z); } });
  if (!P.length) return null;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], P[i]); hi[a] = Math.max(hi[a], P[i]); }
  const ax = hi[2] - lo[2] >= hi[1] - lo[1] ? 2 : 1, len = hi[ax] - lo[ax], end = V(); let n = 0;
  for (let i = 0; i < P.length; i += 3) if (P[i + ax] > hi[ax] - len * 0.06) { end.x += P[i]; end.y += P[i + 1]; end.z += P[i + 2]; n++; }
  end.multiplyScalar(1 / n); end.setComponent(ax, hi[ax]);
  const from = Math.max(lo[ax], 0) + (hi[ax] - Math.max(lo[ax], 0)) * (len > 1.2 ? 0.3 : 0.08), root = end.clone().setComponent(ax, from);
  if (ax === 2 || lo[1] < -len * 0.2) root.setComponent(0, end.x * 0.4);
  return (o.userData.kindle = { ax, lo: lo[ax], hi: hi[ax], from, end, root, len });
}

// The light on it: the weapon's own faces drawn again a hair outside themselves, lit up to where the light has climbed
const SHELL_V = 'uniform float uFat; uniform int uAx; uniform mat4 uM; varying float vA; varying vec3 vP; void main(){ vec4 q = uM * vec4(position, 1.0); vA = uAx == 2 ? q.z : q.y; vP = q.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uFat, 1.0); }';
const SHELL_F = 'uniform vec3 uA, uB; uniform float uFrom, uTo, uK, uO, uT; varying float vA; varying vec3 vP; void main(){ float s = (vA - uFrom) / max(1e-4, uTo - uFrom); float lit = smoothstep(uK, uK - 0.22, s) * smoothstep(-0.12, 0.06, s); float edge = exp(-pow((s - uK) * 7.0, 2.0)); float run = 0.62 + 0.38 * sin(s * 26.0 - uT * 17.0 + vP.x * 40.0) * sin(s * 11.0 + uT * 9.0); vec3 c = mix(uA, uB, clamp(edge + run * 0.25, 0.0, 1.0)); gl_FragColor = vec4(c, (lit * run * 0.85 + edge * 1.1) * uO); }';
function shells(o, B, E) {
  const U = { uA: { value: new THREE.Color(E.a) }, uB: { value: new THREE.Color(E.b) }, uFrom: { value: B.from }, uTo: { value: B.hi }, uK: { value: 0 }, uO: { value: 0 }, uT: { value: 0 }, uFat: { value: 0.006 }, uAx: { value: B.ax } };
  const parts = [], inv = new THREE.Matrix4(); o.updateMatrixWorld(true); inv.copy(o.matrixWorld).invert();
  o.traverse((q) => { if (q.geometry?.attributes?.normal && !q.userData.kindled) parts.push([q, null]); });
  for (const P of parts) { // (one that is built of several pieces: each lit by where it lies along the whole)
    const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uM: { value: new THREE.Matrix4().multiplyMatrices(inv, P[0].matrixWorld) } }, vertexShader: SHELL_V, fragmentShader: SHELL_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = P[1] = new THREE.Mesh(P[0].geometry, mat); s.userData.kindled = true; s.renderOrder = 5; s.frustumCulled = false; P[0].add(s);
  }
  return { U, off() { for (const [q, s] of parts) { q.remove(s); s.material.dispose(); } } };
}

export function kindle(F, m, E, o = {}) {
  const X = F.x, w = m.userData.weapon || 'none', H = heldOf(m), rk = o.rank ?? 1, sec = Math.max(0.12, o.sec ?? 0.4), gun = isGun(w), bow = w === 'bow', self = o.to === 'self', W = WAY[o.el] || PLAIN;
  const R = m.userData.rig, hold = chantKind(m), circled = !o.plain && (gun || bow || w === 'wand' || w === 'staff' || w === 'scepter'), cols = [E.a, E.a, E.b, 0xffffff], ends = H.map((q) => ({ o: q, B: measure(q) })).filter((q) => q.B);
  for (const q of ends) q.s = bow ? null : shells(q.o, q.B, E);
  const fine = ends.length && !gun && !circled ? 0.62 : 0.85, swell = ends.length && !gun && !circled ? 0.45 : 1; // (along a blade: finer and more, and less of a glare at its point, which is held near the face)
  const heavy = /^(head|axe2|two)$/.test(hold || '') ? 1.5 : 1;
  let gone = false, t = 0, acc = 0, lastArc = 0;
  const at = (q, k, out) => { // a point k of the way up what is lit
    if (bow) { const l = R.lHand.getWorldPosition(out), r = R.rHand.getWorldPosition(V()); return l.lerp(r, 1 - k); }
    return out.copy(q.B.root).lerp(q.B.end, k).applyMatrix4(q.o.matrixWorld);
  };
  const tip = (i = 0, out = V()) => {
    const q = ends[i];
    if (q) return at(q, hold === 'play' ? 0.5 : 1, out); // (an instrument: from its strings)
    if (R?.rHand && R?.lHand && R.kind === 'humanoid') { R.rHand.getWorldPosition(out); return m.userData.weapon && w !== 'none' && w !== 'fist' ? out : out.add(R.lHand.getWorldPosition(V())).multiplyScalar(0.5); } // bare hands: between them
    return out.copy(m.position).setY(m.position.y + (m.userData.height || 1.8) * 0.68);
  };
  const way = (i = 0) => { const q = ends[i], yaw = m.rotation.y; if (!q || bow) return V(Math.sin(yaw), 0, Math.cos(yaw)); return at(q, 1, V()).sub(at(q, 0, V())).normalize(); };
  // ---- gathering
  const life = sec + 0.5, n = Math.max(1, ends.length);
  X.add(new THREE.Object3D(), life, (k, dt) => {
    t += dt; const up = Math.min(1, t / (sec * 0.92)), fade = gone ? Math.max(0, 1 - (t - gone) / 0.35) : Math.min(1, t / 0.08, (life - t) / 0.3);
    ends.forEach((q, i) => {
      if (q.s) { q.s.U.uK.value = -0.05 + 1.25 * up; q.s.U.uO.value = fade * (0.85 + rk * 0.12) * heavy; q.s.U.uT.value += dt; }
      if (gone || t > sec + 0.1) return;
      acc += dt * (70 + rk * 26) / fine / n;
      for (let c = 0; acc >= 1 && c < 10; c++) { // sparks: most where the light has just got to, the rest off what it has passed
        acc--; const lead = Math.random() < 0.45, p = at(q, lead ? up : Math.random() * up, V());
        X.p({ x: p.x + rnd(-0.03, 0.03), y: p.y + rnd(-0.03, 0.03), z: p.z + rnd(-0.03, 0.03), vx: rnd(-1, 1) * W.w * (lead ? 2.2 : 1), vy: W.vy * rnd(0.5, 1.2) + (lead ? rnd(-0.3, 0.6) : 0), vz: rnd(-1, 1) * W.w * (lead ? 2.2 : 1), g: W.g, drag: 1.5, life: W.life * rnd(0.6, 1.1), size: W.size * fine * rnd(0.6, 1.2) * (lead ? 1.15 : 1), size1: 0.012, col: lead ? pick([E.b, 0xffffff]) : pick(cols), glow: !(W.dark && Math.random() < 0.3) });
      }
      if (W.arcs && t - lastArc > 0.05 && up > 0.25) { lastArc = t; const a = Math.random() * up; X.bolt(at(q, a, V()), at(q, Math.min(up, a + rnd(0.25, 0.6)), V()).add(V(rnd(-0.08, 0.08), rnd(-0.08, 0.08), rnd(-0.08, 0.08))), pick([E.a, E.b]), 0.1, { width: 0.022, jag: 0.35 }); }
    });
    if (acc > 6) acc = 0;
  }, [{ dispose() { for (const q of ends) q.s?.off(); } }]);
  // drawn in out of the air to where it gathers, and the light growing there
  const T = V(), lit = []; // (lit: what goes out as it is let go, however long it was meant to gather)
  F.stream(sec * 0.9, 34 + rk * 14, () => {
    if (gone) return; tip((Math.random() * n) | 0, T);
    const d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar((gun ? 0.5 : 0.6) + rk * 0.14), l = 0.22;
    X.p({ x: T.x + d.x, y: T.y + d.y, z: T.z + d.z, vx: -d.x / l, vy: -d.y / l, vz: -d.z / l, g: 0, life: l, size: 0.03 + rk * 0.006, size1: 0.07 * fine + rk * 0.008, col: pick(cols) });
  });
  for (let i = 0; i < n; i++) {
    const g0 = X.glow(tip(i), 0.12, E.a, sec + 0.12, { size1: (0.55 + rk * 0.16) * swell, a: 0.95, follow: () => tip(i, V()) }), draw = g0.update; lit.push(g0);
    g0.update = (k, dt, l) => { draw(k, dt, l); for (const q of g0.mats) q.opacity = (0.5 + 0.45 * swell) * Math.min(1, k * 5) * (k > 0.85 ? (1 - k) / 0.15 : 1); }; // (it swells, not fades)
    // a circle in front of a muzzle, a wand's or a staff's head, an arrow: what the spell goes out through
    if (circled) {
      const face = self && gun ? way(i).setY(-1.2).normalize() : V(Math.sin(m.userData.yawT ?? m.rotation.y), self ? 0.9 : 0, Math.cos(m.userData.yawT ?? m.rotation.y)).normalize();
      const c = { kind: o.kind || 'arcane', seed: (o.seed || 0) + i, dir: face, glow: 0.25, bed: 0.12, close: true, follow: () => tip(i, V()).addScaledVector(face, gun ? 0.06 : 0.12) };
      lit.push(F.circle(tip(i), (gun ? 0.2 : 0.24) + rk * 0.05, E, sec + 0.22, c));
      if (rk >= 1 && gun) lit.push(F.circle(tip(i), 0.32 + rk * 0.08, E, sec + 0.2, { ...c, seed: c.seed + 1, spin: -1.6, follow: () => tip(i, V()).addScaledVector(face, 0.24 + rk * 0.03) }));
    }
  }
  if (bow) F.stream(sec, 60, () => { const p = at(ends[0], Math.random(), V()); X.p({ x: p.x, y: p.y, z: p.z, vy: rnd(-0.1, 0.3), life: 0.14, size: 0.075, size1: 0.03, col: pick([E.b, 0xffffff, E.a]) }); }); // the arrow of light on the string
  // ---- let go
  return {
    tip, circled, swung: ends.length ? { two: 'heavy', axe2: 'heavy', head: 'heavy', blade: 'light', pair: 'light' }[hold] || null : null,
    loose(dir, quiet) {
      if (gone) return; gone = t || 1e-3;
      for (const l of lit) if (l) l.life = Math.min(l.life, Math.max(l.t + 0.05, Math.min(l.t / 0.8, l.t + 0.25)));
      // the trail of the swing it goes out on: a cut across, or a blow brought down
      if (!self && !gun && !o.plain && /^(two|blade|pair|axe2|head)$/.test(hold || '') && ends.length) {
        const yaw = m.userData.yawT ?? m.rotation.y, down = hold === 'head' || hold === 'axe2', c = m.position.clone().add(V(Math.sin(yaw) * 0.25, (m.userData.height || 1.8) * 0.66, Math.cos(yaw) * 0.25)), len = Math.min(1.5, ends[0].B.len + 0.35);
        F.cut(c, yaw, { E, r: len, arc: 2.1, w: 0.22 + rk * 0.04, tilt: down ? Math.PI / 2 : hold === 'pair' ? 0.5 : -0.12, life: 0.3, flip: hold === 'blade' });
        if (hold === 'pair') F.cut(c, yaw, { E, r: len, arc: 2.1, w: 0.22, tilt: -0.5, life: 0.3, flip: true });
      }
      for (let i = 0; i < n; i++) {
        const p = tip(i), d = self && ends[i] ? way(i) : dir || way(i);
        X.glow(p, 0.5 + rk * 0.15, E.b, 0.16, { size1: 1.1 + rk * 0.35, a: 1 });
        if (quiet) { X.burst(p, 10, { col: cols, speed: 1.4, up: 0.8, g: 0, life: 0.4, size: 0.06 }); continue; }
        X.burst(p, 12 + rk * 6, { col: cols, speed: 3.2 + rk * 0.6, dir: d, up: d.y * 3, g: 2.5, life: 0.4, size: 0.08 });
        if (gun) { F.rings(p, d, E, 2 + (rk > 2 ? 1 : 0), 0.32, { reach: 1 + rk * 0.25, r: 0.32 + rk * 0.06 }); X.burst(p, 9, { col: [0xffffff, E.b], speed: 7, dir: d, up: d.y * 6, g: 0, drag: 4, life: 0.2, size: 0.09 }); X.burst(p, 5, { col: [0x8a8a92, 0x6a6a72], glow: false, speed: 0.9, dir: d, up: 0.4, g: -0.4, life: 0.6, size: 0.1, size1: 0.2 }); }
        if (self && ends[i] && !bow && w !== 'wand') { const g = p.clone().setY(m.position.y + 0.02); F.shock(g, 0.9 + rk * 0.25, E, 0.45); F.rise(g, 0.5, 8 + rk * 3, E, { v: 1.1 }); } // struck, or fired, into the ground
      }
    },
  };
}
