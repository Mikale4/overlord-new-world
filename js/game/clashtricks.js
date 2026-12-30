// The cheap tricks of a domain clash (#485). The owner: "Close-ups on possible cheap tricks each side is trying to do to
// throw the other side off, with their weapons or abilities." Each side tries one while the worlds push. They are to be
// looked at: what a clash comes to is settled in rpg/clash.js, and a trick comes off (ok) just when that strike of theirs
// was a hard one there. Otherwise the foe has seen it coming.
//   TRICKS[world] = [{ id, name, secs, run(S, a, b, ok) }]   S: the stage (game/clashstage.js), a tries it on b. at secs the
//   strike itself lands (or does not)
import { THREE } from '../render/renderer.js';
import { playAction } from '../render/models.js';

const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, PI, max, min, random } = Math, out = (k) => 1 - (1 - k) ** 3;
const box = (w, h, d, col, lit = true) => new T.Mesh(new T.BoxGeometry(w, h, d), lit ? new T.MeshLambertMaterial({ color: col }) : new T.MeshBasicMaterial({ color: col, toneMapped: false }));
const drop = (o) => { o.removeFromParent(); o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose?.(); }); };
// the foe, when it works and when it does not
const caught = (S, b, face = 'shock', secs = 0.9) => { S.mood(b, face, secs); S.act(b, 'stagger', 0.6); };
const saw = (S, a, b) => { S.mood(b, 'smirk', 1); S.mood(a, 'grit', 0.8); S.act(b, 'dodge', 0.45); };

// something that grows in a's hand for so long: a ball of it, and what comes off it
const held = (S, a, col, secs, r = 0.15) => { const g = S.ball(col, 0.02); S.run(secs, (k, dt) => { const p = S.hand(a).add(V(-a.sg * 0.1, 0.12, 0)); g.position.copy(p); g.scale.setScalar(max(0.01, r * out(k) * (1 + 0.08 * sin(S.t * 60)))); if (random() < dt * 60) { const q = V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(); S.vfx.p({ x: p.x + q.x * r * 2.6, y: p.y + q.y * r * 2.6, z: p.z + q.z * r * 2.6, vx: -q.x * 1.4, vy: -q.y * 1.4, vz: -q.z * 1.4, life: 0.22, size: 0.05, size1: 0.01, col }); } }, () => g.userData.off()); };

const blue = { id: 'blue', name: 'Blue, at your back', secs: 1.55, run(S, a, b, ok) {
  const d = -a.sg, at = () => S.at(b, 0.78).add(V(d * 1.5, 0.1, 0)), H = () => S.hand(a);
  S.shot('hand', a, b, 0.6, { far: 0.8 }); S.mood(a, 'smirk', 1.6); playAction(a.fig, 'cast', 0.9); held(S, a, 0x2f74ff, 0.55);
  S.after(0.55, () => {
    S.shot('behind', b, a, 1); S.v.sfx('cast'); const g = S.ball(0x2f74ff, 0.05);
    S.run(1, (k, dt) => { const p = at(), s = 0.3 + 1.1 * out(min(1, k * 2)); g.position.copy(p); g.scale.setScalar(max(0.01, 0.34 * out(min(1, k * 2.4)) * (1 - max(0, (k - 0.85) / 0.15)) * (1 + 0.07 * sin(S.t * 70)))); // (what is near it falls in)
      for (let i = 0; i < 3; i++) { const q = p.clone().add(V(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(2.4)), v = p.clone().sub(q).multiplyScalar(3.6); S.vfx.p({ x: q.x, y: q.y, z: q.z, vx: v.x, vy: v.y, vz: v.z, life: 0.26, size: 0.08, size1: 0.02, col: random() < 0.4 ? 0xffffff : 0x5aa8ff }); }
      if (ok && k > 0.35) b.recoil = min(0.9, b.recoil + dt * 2.4); }, () => g.userData.off());
    if (ok) S.after(0.3, () => caught(S, b)); else S.after(0.25, () => { saw(S, a, b); b.side1 = b.z0 + 0.75; });
  });
  S.after(1.6, () => { b.side1 = null; });
} };
const tap = { id: 'tap', name: 'A tap on the shoulder', secs: 1.6, run(S, a, b, ok) { // there, and then behind them
  const x = S.vfx, gone = (p) => { x.glow(p, 1.8, 0x9ad8ff, 0.18, { size1: 0.2 }); x.burst(p, 16, { col: [0xffffff, 0x7fc8ff], speed: 3, g: 0, life: 0.3, size: 0.07 }); };
  S.shot('face', a, b, 0.5); S.mood(a, 'grin', 1.7); a.quiet = true;
  S.after(0.45, () => { gone(S.at(a)); S.v.sfx('vanish'); a.away = b.px + b.sg * 0.85; a.side1 = b.pz - 0.62; a.pz = a.side1; a.yaw = -b.sg * PI / 2 - b.sg * 0.35; S.shot('behind', b, a, 1.1, { flip: 1 }); S.after(0.02, () => gone(S.at(a))); });
  S.after(0.72, () => { playAction(a.fig, 'cast', 0.6); });
  S.after(0.95, () => { b.turn = ok ? 0.9 : 0; if (ok) caught(S, b); else { S.mood(b, 'smirk', 0.9); S.mood(a, 'shock', 0.5); S.act(b, 'sweep', 0.4); } });
  S.after(1.45, () => { gone(S.at(a)); a.away = null; a.side1 = null; a.pz = a.z0; a.yaw = null; a.quiet = false; b.turn = 0; S.v.sfx('vanish'); });
} };
const red = { id: 'red', name: 'Red, at the feet', secs: 1.35, run(S, a, b, ok) {
  const H = () => S.hand(a), to = () => S.at(b, 0).add(V(a.sg * 0.25, 0.08, 0));
  S.shot('hand', a, b, 0.55, { far: 0.75 }); S.mood(a, 'smirk', 1.4); playAction(a.fig, 'cast', 0.8); held(S, a, 0xff2a18, 0.5);
  S.after(0.5, () => { S.shot('feet', b, a, 0.9); S.v.sfx('release'); const g = S.ball(0xff2a18, 0.16), p0 = H(); S.run(0.2, (k) => { g.position.lerpVectors(p0, to(), k); S.vfx.glow(g.position, 0.6, 0xff3a28, 0.12, { size1: 0.1 }); }, () => { g.userData.off(); if (!S.live) return; const p = to(); const h = S.ball(0xff2a18, 0.2); h.position.copy(p); S.run(0.26, (k) => h.scale.setScalar(0.2 + 1.1 * out(k) * (1 - k * k)), () => h.userData.off()); S.vfx.glow(p, 1.6, 0xff4a30, 0.32, { size1: 4 }); S.vfx.ring(p, 0.2, 3.2, 0xff6a50, 0.4); S.vfx.ring(p, 0.1, 1.8, 0xffffff, 0.25); S.vfx.burst(p, 46, { col: [0xff4a30, 0xffb0a0, 0xffffff], speed: 6.5, up: 3, g: 9, life: 0.7, size: 0.12 }); S.vfx.burst(p, 16, { col: [0x9a90a0, 0x5a5264], glow: false, speed: 4, up: 3, g: 9, life: 0.7, size: 0.16 }); S.v.sfx('explode'); S.shake(0.6);
    if (ok) { caught(S, b); S.run(0.55, (k) => { b.lift = 0.42 * sin(k * PI); }, () => { b.lift = 0; }); } else { saw(S, a, b); S.run(0.4, (k) => { b.lift = 0.75 * sin(k * PI); }, () => { b.lift = 0; }); } }); });
} };

const ankles = { id: 'ankles', name: 'A cut at the ankles', secs: 1.3, run(S, a, b, ok) {
  S.shot('hand', a, b, 0.5, { far: 0.75 }); S.mood(a, 'smirk', 1.4); playAction(a.fig, 'slash', 0.8);
  S.after(0.48, () => { S.shot('feet', b, a, 0.9, { flip: 1 }); const x0 = a.px - a.sg * 0.8, x1 = b.px + b.sg * 0.8; S.v.sfx('swing');
    for (let i = 0; i < 9; i++) S.after(i * 0.035, () => { const x = x0 + (x1 - x0) * i / 8; for (const [c, w, r] of [[0xff2a1a, 0.26, 0.9], [0xffffff, 0.07, 0.84]]) S.vfx.slash(V(x, S.at(b, 0).y - 0.34, b.pz + 0.12), (random() - 0.5) * 0.5, c, { r, width: w, arc: 2, tilt: PI / 2, life: 0.3, sweep: a.sg * 0.9 }); /* (fins of it, along the ground) */ S.vfx.burst(V(x, S.at(b, 0).y + 0.05, b.pz), 4, { col: [0x9a8a8a, 0x5a4a4a], glow: false, speed: 1.6, up: 1.6, g: 7, life: 0.5, size: 0.09 }); });
    S.after(0.24, () => { if (ok) { caught(S, b, 'hurt'); S.shake(0.5); } else { saw(S, a, b); S.run(0.42, (k) => { b.lift = 0.7 * sin(k * PI); }, () => { b.lift = 0; }); } }); });
} };
const slab = { id: 'slab', name: 'The floor, thrown', secs: 1.45, run(S, a, b, ok) { // a square of the ground, cut loose
  const g = new T.Group(), y = S.at(a, 0).y, x = a.px - a.sg * 0.95; for (const [dx, dy, dz, w, h, d, c] of [[0, 0, 0, 1, 0.24, 1, 0x5a4a48], [0, 0.13, 0, 0.94, 0.05, 0.94, 0x7a6662], [0.28, -0.15, 0.2, 0.36, 0.12, 0.4, 0x4a3a38], [-0.26, -0.16, -0.18, 0.4, 0.14, 0.34, 0x40302e]]) { const m = box(w, h, d, c); m.position.set(dx, dy, dz); g.add(m); }
  g.position.set(x, y, a.pz); S.scene.add(g); S.shot('low', a, b, 0.7); S.mood(a, 'grin', 1.4); S.act(a, 'raise', 0.7); S.v.sfx('smash');
  for (let i = 0; i < 4; i++) S.vfx.slash(V(x, y + 0.08, a.pz), i * PI / 2, 0xff4a38, { r: 0.8, width: 0.05, arc: 1.2, life: 0.3 });
  S.run(0.62, (k) => { const e = out(k); g.position.y = y + 1.35 * e; g.rotation.set(0.4 * e, 0.6 * e, a.sg * 0.9 * e); });
  S.after(0.62, () => { S.shot('face', b, a, 0.9, { far: 1.9 }); S.act(a, 'strike', 0.4); const from = g.position.clone(), to = S.head(b); S.v.sfx('swing');
    S.run(0.26, (k) => { g.position.lerpVectors(from, to, k); g.rotation.z += 0.16 * a.sg; g.rotation.y += 0.1; }, () => { const p = g.position.clone(); drop(g); if (!S.live) return; S.vfx.burst(p, 40, { col: [0x7a6662, 0x5a4a48, 0x9a8a84], glow: false, speed: 4.6, up: 1, g: 10, life: 0.8, size: 0.16 }); S.v.sfx('smash'); S.shake(ok ? 0.9 : 0.4); if (ok) caught(S, b, 'hurt'); else { saw(S, a, b); S.act(b, 'strike', 0.4); } }); });
} };
const ear = { id: 'ear', name: 'Fire past the ear', secs: 1.35, run(S, a, b, ok) {
  const H = () => S.hand(a); S.shot('hand', a, b, 0.6, { far: 0.85 }); S.mood(a, 'grin', 1.3); playAction(a.fig, 'draw', 0.8);
  S.run(0.55, (k, dt) => { const p = H(); for (let i = 0; i < 3; i++) S.vfx.p({ x: p.x + (random() - 0.5) * 0.7 * a.sg, y: p.y, z: p.z + (random() - 0.5) * 0.1, vy: 0.6, g: -1.6, life: 0.3, size: 0.14, size1: 0.02, col: [0xffc060, 0xff6a18, 0xffffff][i] }); });
  S.after(0.58, () => { S.shot('face', b, a, 0.9, { far: 1.5 }); const h = S.head(b), z = S.take.flip; S.v.sfx('arrow'); const p0 = H(), p1 = h.clone().add(V(b.sg * 6, 0.1, z * 0.34 + 0)); p1.y = h.y; const m = box(0.7, 0.05, 0.05, 0xffd080, false); S.scene.add(m); p0.y = h.y; p0.z = h.z + z * 0.34;
    S.run(0.34, (k) => { m.position.lerpVectors(p0, p1, k); for (let i = 0; i < 4; i++) S.vfx.p({ x: m.position.x + (random() - 0.5) * 0.6, y: m.position.y + (random() - 0.5) * 0.1, z: m.position.z, vx: a.sg, vy: random(), vz: (random() - 0.5) * 0.6, g: -2, life: 0.5, size: 0.2, size1: 0.02, col: [0xffc060, 0xff6a18, 0xc81e10, 0xffffff][i] }); }, () => drop(m));
    S.after(0.17, () => { b.turn = -0.5 * z * b.sg * (ok ? 1 : 0); if (ok) caught(S, b); else S.mood(b, 'smirk', 0.9); }); S.after(0.7, () => { b.turn = 0; }); });
} };

const eyes = { id: 'eyes', name: 'A card in the eyes', secs: 1.35, run(S, a, b, ok) {
  S.shot('hand', a, b, 0.5, { far: 0.75 }); S.mood(a, 'grin', 1.4); playAction(a.fig, 'cast', 0.7); S.v.sfx('riffle');
  S.after(0.46, () => { S.shot('face', b, a, 1); for (let i = 0; i < 7; i++) S.after(i * 0.04, () => { const h = S.head(b).add(V(-b.sg * 0.34, 0.02 + (random() - 0.5) * 0.3, (random() - 0.5) * 0.4)); S.card(S.hand(a), ok || i % 2 ? h : h.add(V(b.sg * 3, 0.4, (random() - 0.5) * 3)), 190, { size: 1.1 }); });
    if (ok) { const c = S.cardOn(); S.after(0.24, () => { S.scene.add(c); S.v.sfx('hit'); caught(S, b, 'hurt', 1); S.run(0.62, (k) => { const h = S.head(b), d = -b.sg; c.position.set(h.x + d * (0.33 + 0.02 * k), h.y + 0.03 - 0.5 * max(0, k - 0.6), h.z); c.rotation.set(0, d * PI / 2, 0.25 + k * 0.4); }, () => c.removeFromParent()); }); } else S.after(0.2, () => { saw(S, a, b); S.act(b, 'sweep', 0.4); }); });
} };
const door = { id: 'door', name: 'A door in the floor', secs: 1.5, run(S, a, b, ok) {
  const y = S.at(b, 0).y, g = new T.Group(), rim = new T.Mesh(new T.RingGeometry(0.62, 0.74, 28), new T.MeshBasicMaterial({ color: 0xff7ac0, side: T.DoubleSide, toneMapped: false })), hole = new T.Mesh(new T.CircleGeometry(0.64, 28), new T.MeshBasicMaterial({ color: 0x0c0414, side: T.DoubleSide }));
  for (const m of [rim, hole]) { m.rotation.x = -PI / 2; g.add(m); } const lid = box(1.1, 0.05, 1.1, 0xf6f1fb), heart = box(0.36, 0.06, 0.36, 0xd42a45); heart.rotation.y = PI / 4; lid.add(heart); g.add(lid);
  S.shot('face', a, b, 0.45); S.mood(a, 'smirk', 0.5); S.after(0.05, () => S.act(a, 'cheer', 0.7)); S.v.sfx('click');
  S.after(0.45, () => { g.position.set(b.px, y + 0.04, b.pz); S.scene.add(g); S.shot('feet', b, a, 1.1, { far: 1 }); S.v.sfx('door'); S.mood(a, 'grin', 1);
    S.run(1.05, (k) => { g.position.x = b.px; const o = out(min(1, k * 5)) * (1 - max(0, (k - 0.85) / 0.15)); lid.rotation.z = -b.sg * 1.9 * o; lid.position.set(b.sg * 0.55 * (1 + 0.6 * o), 0.03 + 0.5 * sin(1.9 * o) * 1, 0); rim.scale.setScalar(max(0.01, o)); hole.scale.setScalar(max(0.01, o)); b.lift = ok ? -1.0 * sin(min(1, max(0, (k - 0.1) / 0.75)) * PI) : 0.8 * sin(min(1, k / 0.5) * PI); }, () => { b.lift = 0; drop(g); });
    if (ok) S.after(0.12, () => caught(S, b)); else S.after(0.1, () => { S.mood(b, 'smirk', 1); S.mood(a, 'hurt', 0.8); }); });
} };
const grin = { id: 'grin', name: 'A grin with no face', secs: 1.5, run(S, a, b, ok) { // nothing there but the teeth, and then the eyes
  const g = new T.Group(), L = []; for (let i = -6; i <= 6; i++) for (const s of [0, 1]) { const y = 0.021 * i * i * 0.16 * 6 + s * 0.055 * (1 - Math.abs(i) / 9), m = box(0.044, 0.05 * (1 - Math.abs(i) / 9), 0.03, i % 2 ? 0xffffff : 0xf2e6ff, false); m.position.set(i * 0.05, y - 0.1, 0); g.add(m); L.push(m); }
  const E = [-1, 1].map((s) => { const m = box(0.13, 0.09, 0.03, 0xffe24a, false), p = box(0.025, 0.09, 0.04, 0x1a0a24, false); m.position.set(s * 0.17, 0.24, 0); m.rotation.z = s * 0.3; m.add(p); g.add(m); return m; });
  S.shot('face', b, a, 1.5, { far: 1.55 }); S.mood(a, 'grin', 1.5); S.act(a, 'cheer', 0.8); g.scale.setScalar(0.01); S.scene.add(g); S.v.sfx('riffle');
  S.run(1.35, (k) => { const h = S.head(b), f = S.take.flip; g.position.set(h.x - b.sg * 0.62, h.y + 0.02 + 0.03 * sin(S.t * 5), h.z - f * 0.46); g.lookAt(S.cam.position); const s = out(min(1, k * 4)) * (1 - max(0, (k - 0.88) / 0.12)); g.scale.setScalar(max(0.01, 1.25 * s)); for (const e of E) e.visible = k > 0.3; g.rotateZ(0.15 * sin(S.t * 3)); }, () => drop(g));
  S.after(0.42, () => { S.v.sfx('alert'); b.turn = 0.35 * -b.sg * S.take.flip; if (ok) caught(S, b, 'shock', 1); else { S.mood(b, 'focus', 0.5); S.after(0.45, () => { S.mood(b, 'smirk', 0.7); S.act(b, 'sweep', 0.4); }); } }); S.after(1.4, () => { b.turn = 0; });
} };

const grave = { id: 'grave', name: 'Off the headstone', secs: 1.5, run(S, a, b, ok) { // aimed at nothing at all
  const g = new T.Group(), y = S.at(b, 0).y, m = box(0.16, 0.95, 0.66, 0x7a767c), t = box(0.16, 0.2, 0.42, 0x848087), c = box(0.18, 0.4, 0.07, 0x4c484e), c2 = box(0.18, 0.07, 0.26, 0x4c484e); m.position.y = 0.47; t.position.y = 1.02; c.position.y = 0.6; c2.position.y = 0.68; g.add(m, t, c, c2);
  g.position.set(b.px + b.sg * 1.55, y, b.pz + 0.35); S.scene.add(g); const G = () => S.muzzle(a), hit = g.position.clone().setY(y + 0.92);
  S.shot('hand', a, b, 0.62, { far: 1.0, point: G }); S.mood(a, 'focus', 0.7); a.yaw = -a.sg * PI / 2 + 0.22; playAction(a.fig, 'cast', 0.9);
  S.after(0.6, () => { S.v.sfx('gunshot', { kind: a.fig.userData.weapon }); S.vfx.bullet(G(), hit, { kind: 'rifle' }); S.shot('behind', b, a, 1); S.shake(0.3); S.mood(b, 'smirk', 0.25);
    S.after(0.1, () => { S.vfx.burst(hit, 14, { col: [0xffe0a0, 0xffffff, 0x9a969c], speed: 4, g: 7, life: 0.4, size: 0.07 }); S.v.sfx('deflect'); });
    S.after(0.3, () => { const to = ok ? S.at(b, 0.7) : S.at(b, 0.85).add(V(-b.sg * 3, 0.5, -0.9)); S.vfx.beam(hit, to, 0xffd890, 0.05, 0.16); S.vfx.beam(hit, to, 0xffffff, 0.02, 0.2); if (ok) { S.vfx.burst(to, 18, { col: [0xffc060, 0xff6a18], speed: 4, g: 4, life: 0.4, size: 0.09 }); caught(S, b); S.v.sfx('hit'); S.mood(a, 'smirk', 0.9); } else { saw(S, a, b); b.side1 = b.z0 + 0.6; } }); });
  S.after(1.45, () => { a.yaw = null; b.side1 = null; }); S.run(1.9, null, () => drop(g));
} };
const chain = { id: 'chain', name: 'A chain round the ankle', secs: 1.45, run(S, a, b, ok) {
  const y = S.at(b, 0).y, g = S.links(26, 0x8e8896), w = S.links(9, 0xb0a9b8), tie = S.links(9, 0xb0a9b8);
  S.shot('hand', a, b, 0.5, { far: 0.9, off: true }); S.mood(a, 'focus', 1.3); S.act(a, 'sweep', 0.7); S.v.sfx('clink');
  S.after(0.45, () => { S.scene.add(g); S.shot('feet', b, a, 1.05, { near: 1 }); S.v.sfx('equip');
    S.scene.add(w, tie); w.visible = tie.visible = false;
    S.run(1.1, (k) => { // along the ground to them, twice round the leg, and then it goes tight
      const e = out(min(1, k * 3.4)), pull = ok && k > 0.4 ? sin(min(1, (k - 0.4) / 0.5) * PI) : 0, x0 = a.px - a.sg * 0.4, x1 = x0 + (b.px + a.sg * 0.16 - x0) * e, z0 = a.pz, z1 = b.pz + 0.1, lie = 1 - pull * 0.9;
      S.layOn(g, (q) => V(x0 + (x1 - x0) * q, y + 0.05 + (pull * 0.12 + 0.10 * lie * max(0, sin(q * 11 - k * 16)) * (1 - min(1, k * 1.6))) , z0 + (z1 - z0) * q + 0.16 * lie * sin(q * 12)), 1.15);
      const on = ok && e > 0.93; w.visible = tie.visible = on; if (on) [w, tie].forEach((m, i) => S.layOn(m, (q) => V(b.px + 0.17 * cos(q * PI * 2), y + 0.13 + 0.09 * i + 0.03 * sin(q * PI * 2 + i * 2), b.pz + 0.09 + 0.17 * sin(q * PI * 2)), 0.85));
      if (pull > 0) b.recoil = -0.5 * pull;
    }, () => { for (const m of [g, w, tie]) S.unlink(m); });
    S.after(0.34, () => { S.v.sfx('clink'); if (ok) { caught(S, b, 'hurt'); S.shake(0.5); S.mood(a, 'smirk', 0.9); } else { saw(S, a, b); S.run(0.4, (k) => { b.lift = 0.6 * sin(k * PI); }, () => { b.lift = 0; }); } }); });
} };
const flash = { id: 'flash', name: 'One for the eyes', secs: 1.4, run(S, a, b, ok) { // no ball in it: only the light, and the noise
  const G = () => S.muzzle(a); S.shot('hand', a, b, 0.55, { far: 0.95, point: G }); S.mood(a, 'focus', 0.6); playAction(a.fig, 'cast', 0.8);
  S.after(0.55, () => { S.shot('face', b, a, 1); const p = S.head(b).add(V(-b.sg * 0.8, 0.05, S.take.flip * 0.12)); S.v.sfx('gunshot', { kind: a.fig.userData.weapon }); S.vfx.glow(p, 3, 0xffe0a0, 0.45, { size1: 7 }); S.vfx.glow(p, 2.4, 0xffffff, 0.34, { size1: 5 }); S.burst = max(S.burst, 1.5); S.vfx.burst(p, 26, { col: [0xffe8b0, 0xffa040, 0xffffff], speed: 5, g: 2, life: 0.4, size: 0.08, dir: V(b.sg, 0, 0) }); S.vfx.burst(p, 16, { col: [0xe8e8e8, 0xb8b8b8], glow: false, speed: 1.4, up: 0.4, g: -0.3, drag: 2, life: 1, size: 0.24, size1: 0.05 }); S.shake(0.7);
    if (ok) { caught(S, b, 'hurt', 1); b.turn = 0.4; S.mood(a, 'smirk', 1); } else { S.mood(b, 'focus', 1); S.act(b, 'block', 0.6); S.mood(a, 'grit', 0.9); } }); S.after(1.35, () => { b.turn = 0; });
} };

export const TRICKS = { void: [blue, tap, red], shrine: [ankles, slab, ear], wonder: [eyes, door, grin], purgatory: [grave, chain, flash] };
