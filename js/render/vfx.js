// Battle effects: pooled voxel particles, soft glows, slash arcs, rings, beams, lightning, pillars, arrows,
// spell orbs and the persistent hazards on the ground (fire, brambles, smoke, consecrated earth).
// Everything advances with the battle view's own clock, so impact freezes and slow motion slow it too.
import { THREE } from './renderer.js';

// wmark: the mark of a Spiritualist's prayer gathering on the ground, that foes can see and step out of; wmarks: one
// that will be made sanctuary; sanctuary: ground that is (rpg/worship.js)
const GROUND_COL = { fire: 0xff6a1a, holy: 0xffe8a0, unholy: 0x7a2ad0, spirit: 0x5ad8c8, sanctuary: 0xfff4d0, wmark: 0xffc63a, wmarks: 0xa8e0ff, frost: 0x9ad8ff, head: 0xd04a3a, bmark: 0xff2a1a, seed: 0x6ad83a, peak: 0xffd27a, wonder: 0xe86ad8 }; // frost: Winter's Wake; head: a Dullahan's head set down (rpg/racial.js); bmark: where a guardian's blow will land, seed: one of its seeds, peak: the Heaven-Shaker's peak (rpg/bossrules.js)
const GLOW_GROUND = new Set(['fire', 'holy', 'unholy', 'spirit', 'sanctuary', 'wmark', 'wmarks', 'frost', 'head', 'bmark', 'seed', 'peak', 'wonder']);
export const ELEM = {
  sonic: 0xff9ad8, spirit: 0x8af0e0, fire: 0xff7a2a, holy: 0xfff0a0, negative: 0x9a4aff, arcane: 0x7ab0ff, lightning: 0xd8ecff, acid: 0x9aff3a, cold: 0xa8f0ff,
  pierce: 0xe8e0d0, slash: 0xf4f4ff, blunt: 0xffe0b0, poison: 0x7ae05a, bleed: 0xd02020, true: 0xffffff, nature: 0x8ad050, weapon: 0xf4f4ff,
};
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const easeOut = (k) => 1 - (1 - k) * (1 - k);

let glowTex = null, puffTex = null;
function textures() {
  if (glowTex) return;
  const mk = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  };
  glowTex = mk([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']]);
  puffTex = mk([[0, 'rgba(255,255,255,0.9)'], [0.6, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
}

function pool(max, additive) {
  const mat = additive
    ? new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    : new THREE.MeshLambertMaterial({});
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, new THREE.Color(1, 1, 1));
  mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = 6;
  return { mesh, max, list: [], additive };
}

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _c = new THREE.Color(), _ax = new THREE.Vector3(0.5, 1, 0.3).normalize();

export class VFX {
  constructor(scene) {
    textures();
    this.scene = scene;
    this.GLOW = pool(1400, true);
    this.SOLID = pool(500, false);
    scene.add(this.GLOW.mesh, this.SOLID.mesh);
    this.live = [];      // one-off meshes with an update(k, dt)
    this.flights = [];   // projectiles with promises
    this.groundFx = new Map();
    this.budget = 1;
    this.eye = null;     // where the camera is, for a picture taken from very near (game/clashstage.js): what comes close to it is drawn small
  }
  dispose() {
    this.clear();
    for (const P of [this.GLOW, this.SOLID]) { this.scene.remove(P.mesh); P.mesh.geometry.dispose(); P.mesh.material.dispose(); }
  }
  clear() {
    for (const l of this.live) this.drop(l);
    this.live = [];
    for (const f of this.flights) { this.scene.remove(f.obj); f.done(); }
    this.flights = [];
    this.setGround([]);
    this.setDomain([]);
    this.GLOW.list.length = 0; this.SOLID.list.length = 0;
  }

  // --------------------------------------------------------------- particles
  p(o) {
    const P = o.glow === false ? this.SOLID : this.GLOW;
    if (P.list.length >= P.max || (this.budget < 1 && Math.random() > this.budget)) return;
    P.list.push({ x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, drag: o.drag || 0, t: 0, life: o.life || 0.5,
      s0: o.size || 0.1, s1: o.size1 ?? 0, col: o.col ?? 0xffffff, spin: o.spin ?? rnd(-8, 8), r: Math.random() * 6, floor: o.floor ?? -1e9 });
  }
  burst(pos, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = (Math.random() - 0.3) * (o.flat ? 0.3 : 1.4), sp = rnd(0.4, 1) * (o.speed || 3);
      const dir = o.dir;
      let vx = Math.cos(a) * Math.cos(e) * sp, vy = Math.sin(e) * sp + (o.up || 0), vz = Math.sin(a) * Math.cos(e) * sp;
      if (dir) { vx = vx * 0.45 + dir.x * sp; vz = vz * 0.45 + dir.z * sp; }
      this.p({ x: pos.x + rnd(-0.05, 0.05), y: pos.y, z: pos.z + rnd(-0.05, 0.05), vx, vy, vz, g: o.g ?? 6, drag: o.drag ?? 1.5, life: rnd(0.6, 1) * (o.life || 0.5),
        size: (o.size || 0.1) * rnd(0.6, 1.3), size1: o.size1, col: Array.isArray(o.col) ? pick(o.col) : o.col, glow: o.glow, floor: o.floor });
    }
  }
  stepPool(P, dt) {
    const L = P.list; let n = 0;
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; q.t += dt;
      if (q.t >= q.life) continue;
      const d = Math.exp(-q.drag * dt);
      q.vx *= d; q.vy = q.vy * d - q.g * dt; q.vz *= d;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.y < q.floor) { q.y = q.floor; q.vy *= -0.3; q.vx *= 0.6; q.vz *= 0.6; }
      q.r += q.spin * dt;
      const k = q.t / q.life; let s = q.s0 + (q.s1 - q.s0) * k; const E = this.eye; if (E) s *= Math.min(1, Math.max(0, (Math.hypot(q.x - E.x, q.y - E.y, q.z - E.z) - 0.7) / 1.9)); // (none of it in the camera's face)
      _q.setFromAxisAngle(_ax, q.r); _s.set(s, s, s);
      _m.compose(_v.set(q.x, q.y, q.z), _q, _s); P.mesh.setMatrixAt(n, _m);
      _c.setHex(q.col); if (P.additive) _c.multiplyScalar(1 - k * k);
      P.mesh.setColorAt(n, _c);
      L[n++] = q;
    }
    L.length = n; P.mesh.count = n;
    P.mesh.instanceMatrix.needsUpdate = true; if (P.mesh.instanceColor) P.mesh.instanceColor.needsUpdate = true;
  }

  // --------------------------------------------------------------- one-off meshes
  add(obj, life, update, mats = []) { this.scene.add(obj); const l = { obj, life, t: 0, update, mats }; this.live.push(l); return l; }
  drop(l) { this.scene.remove(l.obj); for (const m of l.mats) m.dispose?.(); l.off?.(); }
  glow(pos, size, col, life, o = {}) {
    const mat = new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: o.depthTest !== false, opacity: o.a || 1, toneMapped: false });
    const s = new THREE.Sprite(mat); s.position.copy(pos); s.scale.setScalar(size); s.renderOrder = 7;
    const s1 = o.size1 ?? size * 1.6;
    return this.add(s, life, (k) => { s.scale.setScalar(size + (s1 - size) * easeOut(k)); mat.opacity = (o.a || 1) * (1 - k); if (o.follow) { const p = o.follow(); if (p) s.position.copy(p); } }, [mat]);
  }
  // A slash arc around pos facing yaw. tilt rolls the plane of the cut.
  slash(pos, yaw, col, o = {}) {
    const arc = o.arc || 2.2, r = o.r || 0.9, w = o.width || 0.28, tilt = o.tilt || 0, life = o.life || 0.22;
    const geo = new THREE.RingGeometry(r - w, r, 24, 1, -arc / 2, arc);
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat);
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = yaw; g.add(m);
    m.rotation.x = -Math.PI / 2 + tilt; m.rotation.z = Math.PI / 2;
    return this.add(g, life, (k) => { mat.opacity = 1 - k; m.scale.setScalar(1 + k * 0.25); m.rotation.z = Math.PI / 2 + (o.sweep ?? 0.7) * (k - 0.5); }, [mat, geo]);
  }
  ring(pos, r0, r1, col, life, o = {}) {
    const geo = new THREE.RingGeometry(o.inner ?? 0.82, 1, 40), mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: o.a || 0.9 });
    const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y += 0.06;
    return this.add(m, life, (k) => { m.scale.setScalar(r0 + (r1 - r0) * easeOut(k)); mat.opacity = (o.a || 0.9) * (1 - k); }, [mat, geo]);
  }
  disc(pos, r, col, life, o = {}) {
    const geo = new THREE.CircleGeometry(r, 32), mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: o.a ?? 0.35 });
    const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y += 0.05;
    return this.add(m, life, (k) => { mat.opacity = (o.a ?? 0.35) * (o.fadeIn ? Math.sin(k * Math.PI) : 1 - k); m.rotation.z += 0.02; }, [mat, geo]);
  }
  beam(a, b, col, width, life) {
    const len = a.distanceTo(b), geo = new THREE.BoxGeometry(width, width, len), mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b);
    return this.add(m, life, (k) => { mat.opacity = 1 - k; m.scale.x = m.scale.y = 1 - k * 0.7; }, [mat, geo]);
  }
  // Jagged lightning between two points, re-forked a few times while it lives.
  bolt(a, b, col = ELEM.lightning, life = 0.3, o = {}) {
    const n = Math.max(4, Math.round(a.distanceTo(b) * 2.2));
    const g = new THREE.Group();
    const mats = [];
    const build = () => {
      while (g.children.length) { const c = g.children.pop(); c.geometry.dispose(); }
      let p = a.clone();
      for (let i = 1; i <= n; i++) {
        const q = a.clone().lerp(b, i / n);
        if (i < n) q.add(new THREE.Vector3(rnd(-0.35, 0.35), rnd(-0.35, 0.35), rnd(-0.35, 0.35)).multiplyScalar(o.jag || 1));
        const len = p.distanceTo(q), geo = new THREE.BoxGeometry(o.width || 0.07, o.width || 0.07, len);
        const m = new THREE.Mesh(geo, mats[0]); m.position.copy(p).add(q).multiplyScalar(0.5); m.lookAt(q);
        g.add(m); p = q;
      }
    };
    mats.push(new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    build();
    let next = 0.07;
    return this.add(g, life, (k, dt, l) => { mats[0].opacity = 1 - k * k; if (l.t > next) { next += 0.07; build(); } }, mats);
  }
  pillar(pos, r, hgt, col, life, o = {}) {
    const geo = new THREE.CylinderGeometry(r, r * 1.2, hgt, 20, 1, true), mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const m = new THREE.Mesh(geo, mat); m.position.set(pos.x, pos.y + hgt / 2, pos.z);
    return this.add(m, life, (k) => { mat.opacity = (o.a || 0.75) * (o.drop ? Math.min(1, k * 6) * (1 - k) * 1.3 : 1 - k); m.scale.x = m.scale.z = (o.drop ? 1 - k * 0.5 : 1 + k * 0.6); }, [mat, geo]);
  }

  // --------------------------------------------------------------- projectiles (resolve when they land)
  fly(obj, from, to, ms, o = {}) {
    this.scene.add(obj);
    return new Promise((done) => {
      this.flights.push({ obj, from: from.clone(), to: to.clone(), t: 0, dur: ms / 1000, arc: o.arc ?? 0.5, trail: o.trail, spin: o.spin, orient: o.orient !== false, each: o.each, done, last: from.clone() });
    });
  }
  arrow(from, to, o = {}) {
    const g = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: o.col || 0x8a6a42 }), tip = new THREE.MeshLambertMaterial({ color: 0xc8c8d0 }), fl = new THREE.MeshLambertMaterial({ color: 0xe8e0d0 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.62), wood);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.1), tip); head.position.z = 0.34;
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.12), fl); f1.position.z = -0.27;
    const f2 = f1.clone(); f2.rotation.z = Math.PI / 2;
    g.add(shaft, head, f1, f2);
    g.userData.mats = [wood, tip, fl];
    const d = from.distanceTo(to);
    return this.fly(g, from, to, Math.min(520, 120 + d * 42) / (o.speed || 1), { arc: Math.min(1.4, 0.15 + d * 0.09), trail: o.trail }).then(() => {
      for (const m of g.userData.mats) m.dispose(); g.traverse((c) => c.geometry?.dispose());
    });
  }
  // A thrown blade (data/items.js shuriken, kunai): a star spins flat as it flies; a kunai flies point first.
  thrown(from, to, o = {}) {
    const g = new THREE.Group(), steel = new THREE.MeshLambertMaterial({ color: o.col || 0xc0c6cc }), dark = new THREE.MeshLambertMaterial({ color: 0x2a2a30 });
    const star = o.kind === 'shuriken';
    if (star) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.06), steel), b = a.clone(); b.rotation.y = Math.PI / 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.1), dark); c.rotation.y = Math.PI / 4;
      g.add(a, b, c);
    } else {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.2), steel); blade.position.z = 0.08;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.12), dark); grip.position.z = -0.08;
      g.add(blade, grip);
    }
    const d = from.distanceTo(to);
    return this.fly(g, from, to, Math.min(420, 100 + d * 34), { arc: Math.min(0.5, 0.05 + d * 0.04), orient: !star, spin: star ? 26 : 0 }).then(() => {
      steel.dispose(); dark.dispose(); g.traverse((x) => x.geometry?.dispose());
    });
  }
  // A gunshot: a flash and a gout of white smoke at the muzzle, then a lead ball too fast to follow, with a faint streak.
  // kind: a gun of its own look (data/guns.js): a shotgun's fan of pellets, a rifle's long bright streak, an assault rifle's
  // light tracer, a hand cannon's round shot that bursts where it lands
  bullet(from, to, o = {}) {
    const dir = to.clone().sub(from).normalize();
    if (o.kind === 'shotgun') {
      this.glow(from, 1.7, 0xffb050, 0.11, { size1: 0.4 });
      this.burst(from, 14, { col: [0xffe0a0, 0xffa040, 0xff7020], speed: 6, g: 0, drag: 6, life: 0.14, size: 0.07, dir });
      this.burst(from, 16, { col: [0xe8e8e8, 0xb8b8b8, 0xf4f4f4], glow: false, speed: 2, up: 0.4, g: -0.3, drag: 2.2, life: 1.3, size: 0.22, size1: 0.04, dir });
      const side = new THREE.Vector3(dir.z, 0, -dir.x), far = from.distanceTo(to), all = [];
      for (let i = 0; i < 8; i++) {
        const p = to.clone().addScaledVector(side, (i - 3.5) / 3.5 * (0.25 + far * 0.16)).add(new THREE.Vector3(0, ((i * 5) % 8 - 3.5) * 0.07, 0));
        this.beam(from, p, 0xffd890, 0.012, 0.08);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 3), new THREE.MeshBasicMaterial({ color: 0x4a4a4a }));
        all.push(this.fly(ball, from, p, Math.min(130, 40 + far * 10), { arc: 0, orient: false }).then(() => { ball.geometry.dispose(); ball.material.dispose(); if (i % 2) this.burst(p, 2, { col: 0xffd080, speed: 2.4, g: 5, life: 0.2, size: 0.04 }); }));
      }
      return Promise.all(all);
    }
    if (o.kind === 'hand_cannon') {
      this.glow(from, 2.2, 0xffa040, 0.14, { size1: 0.5 });
      this.burst(from, 18, { col: [0xffe0a0, 0xff8020], speed: 6, g: 0, drag: 5, life: 0.18, size: 0.09, dir });
      this.burst(from, 22, { col: [0xe0e0e0, 0xa8a8a8, 0xf4f4f4], glow: false, speed: 2.2, up: 0.5, g: -0.3, drag: 2, life: 1.6, size: 0.3, size1: 0.05, dir });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0x26262a }));
      return this.fly(ball, from, to, Math.min(300, 90 + from.distanceTo(to) * 26), { arc: Math.min(0.5, from.distanceTo(to) * 0.06), orient: false, trail: { col: 0xffa050, size: 0.1, rate: 70 } }).then(() => {
        ball.geometry.dispose(); ball.material.dispose();
        this.glow(to, 2.4, 0xffb060, 0.2, { size1: 0.6 });
        this.burst(to, 22, { col: [0xffe0a0, 0xff8020, 0xff5010], speed: 5, g: 4, life: 0.4, size: 0.1 });
        this.burst(to, 14, { col: [0x6a6460, 0x8a8480], glow: false, speed: 2.4, up: 1, g: 1, drag: 1.6, life: 1, size: 0.26, size1: 0.05 });
        this.ring?.(to.clone().setY(to.y - 0.9), 0.2, 1.9, 0xffb060, 0.35, { a: 0.6 });
      });
    }
    if (o.kind === 'assault_rifle' || o.kind === 'rifle' || o.kind === 'repeater') {
      const R = o.kind === 'rifle', A = o.kind === 'assault_rifle';
      this.glow(from, R ? 1.2 : 0.7, 0xffe0a0, 0.07, { size1: 0.25 });
      this.burst(from, R ? 8 : 4, { col: [0xffe8b0, 0xffb050], speed: 5, g: 0, drag: 6, life: 0.1, size: 0.05, dir });
      this.burst(from, R ? 10 : 3, { col: [0xe8e8e8, 0xd0d0d0], glow: false, speed: 1.4, up: 0.3, g: -0.3, drag: 2.4, life: 0.8, size: 0.14, size1: 0.03, dir });
      if (!R) this.burst(from.clone().addScaledVector(dir, -0.7), 1, { col: 0xd8a840, glow: false, speed: 1.6, up: 2, g: 9, life: 0.6, size: 0.05 }); // the spent shell
      this.beam(from, to, A ? 0xffe890 : 0xfff4d0, R ? 0.045 : 0.03, R ? 0.14 : 0.06);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: A ? 0xffe080 : 0x4a4a4a }));
      return this.fly(ball, from, to, Math.min(110, 30 + from.distanceTo(to) * 6), { arc: 0, orient: false }).then(() => { ball.geometry.dispose(); ball.material.dispose(); });
    }
    this.glow(from, o.pistol ? 0.8 : 1.1, 0xffd080, 0.09, { size1: 0.3 });
    this.burst(from, 6, { col: [0xffe0a0, 0xffa040], speed: 4, g: 0, drag: 6, life: 0.12, size: 0.06, dir });
    this.burst(from, o.pistol ? 7 : 12, { col: [0xe8e8e8, 0xc8c8c8, 0xf4f4f4], glow: false, speed: 1.4, up: 0.3, g: -0.3, drag: 2.4, life: 1.1, size: 0.17, size1: 0.03, dir });
    this.beam(from, to, 0xfff0c0, 0.025, 0.07);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0x3a3a3a }));
    return this.fly(ball, from, to, Math.min(140, 40 + from.distanceTo(to) * 9), { arc: 0, orient: false }).then(() => { ball.geometry.dispose(); ball.material.dispose(); });
  }
  // A glowing orb with a particle trail (magic missiles, fire bolts, acid).
  orb(from, to, col, o = {}) {
    const mat = new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat); s.scale.setScalar(o.size || 0.6);
    const d = from.distanceTo(to);
    return this.fly(s, from, to, Math.min(560, 140 + d * 40) / (o.speed || 1), { arc: o.arc ?? Math.min(1.2, d * 0.08), orient: false, trail: { col, size: (o.size || 0.6) * 0.25, rate: o.rate || 60 } }).then(() => mat.dispose());
  }

  // --------------------------------------------------------------- ground hazards
  // cells: [{x, y, z, type}] in world coordinates (cell centres, y = floor).
  setGround(cells) {
    const want = new Map(cells.map((c) => [c.key || c.x + ',' + c.z, c]));
    for (const [k, g] of this.groundFx) {
      const w = want.get(k);
      if (!w || w.type !== g.type) { if (g.obj) { this.scene.remove(g.obj); g.dispose?.(); } this.groundFx.delete(k); if (g.type === 'fire' && w?.type !== 'fire') this.burst(g.pos.clone().setY(g.pos.y + 0.3), 8, { col: 0x5a5a5a, glow: false, up: 1.5, g: -0.5, speed: 0.6, life: 1, size: 0.14 }); }
    }
    for (const [k, c] of want) {
      if (this.groundFx.has(k)) continue;
      const pos = new THREE.Vector3(c.x, c.y, c.z);
      const g = { type: c.type, pos, acc: Math.random() };
      if (c.type === 'brambles' || c.type === 'bones') {
        // brambles: low thorny scrub; bones (Wall of Skeleton): a tall heap of grey-white bones nobody can cross
        const bones = c.type === 'bones';
        const grp = new THREE.Group();
        const mats = (bones ? [0xe8e0c8, 0xb8b09a, 0x6a6458] : [0x3a5a22, 0x4a3a22, 0x8a2020]).map((color) => new THREE.MeshLambertMaterial({ color }));
        const geo = new THREE.BoxGeometry(1, 1, 1);
        for (let i = 0; i < 11; i++) {
          const m = new THREE.Mesh(geo, mats[i < 7 ? 0 : i < 10 ? 1 : 2]);
          const h = i < 10 ? rnd(0.1, 0.5) * (bones ? 2.6 : 1) : 0.06;
          m.scale.set(i < 10 ? rnd(0.1, 0.22) : 0.06, h, i < 10 ? rnd(0.1, 0.22) : 0.06);
          m.position.set(rnd(-0.38, 0.38), h / 2 + (i === 10 ? 0.35 : 0), rnd(-0.38, 0.38));
          m.rotation.y = rnd(0, 3); m.rotation.z = rnd(-0.4, 0.4);
          grp.add(m);
        }
        grp.position.copy(pos); grp.scale.setScalar(0.01);
        this.scene.add(grp);
        g.obj = grp; g.grow = 0;
        g.dispose = () => { geo.dispose(); for (const m of mats) m.dispose(); };
      } else if (GLOW_GROUND.has(c.type)) {
        const mat = new THREE.MeshBasicMaterial({ map: glowTex, color: GROUND_COL[c.type], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.6 });
        const geo = new THREE.PlaneGeometry(1.15, 1.15);
        const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y += c.type === 'wmark' || c.type === 'wmarks' || c.type === 'bmark' || c.type === 'seed' || c.type === 'peak' ? 0.09 : 0.07;
        this.scene.add(m);
        g.obj = m; g.mat = mat;
        g.dispose = () => { geo.dispose(); mat.dispose(); };
      } else if (c.type === 'trapcard') {
        // Trap Trick's card laid face down (rpg/trickery.js): a navy back with a gold diamond, lying flat a hand above the ground
        const mats = [new THREE.MeshLambertMaterial({ color: 0x1e2260 }), new THREE.MeshBasicMaterial({ color: 0xd8b040, toneMapped: false }), new THREE.MeshLambertMaterial({ color: 0xf4f0e8 })];
        const geo = new THREE.BoxGeometry(1, 1, 1), grp = new THREE.Group();
        const back = new THREE.Mesh(geo, mats[2]); back.scale.set(0.36, 0.025, 0.5); grp.add(back);
        const face = new THREE.Mesh(geo, mats[0]); face.scale.set(0.3, 0.03, 0.44); face.position.y = 0.004; grp.add(face);
        const gem = new THREE.Mesh(geo, mats[1]); gem.scale.set(0.1, 0.035, 0.1); gem.rotation.y = Math.PI / 4; gem.position.y = 0.008; grp.add(gem);
        grp.position.copy(pos); grp.position.y += 0.05; grp.rotation.y = rnd(-0.5, 0.5); grp.scale.setScalar(0.01);
        this.scene.add(grp);
        g.obj = grp; g.grow = 0; g.spin = grp.rotation.y;
        g.dispose = () => { geo.dispose(); for (const m of mats) m.dispose(); };
      } else if (c.type === 'smoke') {
        const grp = new THREE.Group(); const mats = [];
        for (let i = 0; i < 3; i++) {
          const mat = new THREE.SpriteMaterial({ map: puffTex, color: 0x8a8a90, transparent: true, depthWrite: false, opacity: 0.55 });
          const s = new THREE.Sprite(mat); s.scale.setScalar(rnd(1.1, 1.6)); s.position.set(rnd(-0.2, 0.2), rnd(0.4, 1.2), rnd(-0.2, 0.2));
          s.userData.ph = Math.random() * 6; grp.add(s); mats.push(mat);
        }
        grp.position.copy(pos); this.scene.add(grp);
        g.obj = grp; g.dispose = () => mats.forEach((m) => m.dispose());
      }
      this.groundFx.set(k, g);
    }
  }
  // Trap Trick's domain (Wonderland, rpg/trickery.js): the Wonder Garden's glow over every open cell of the field, drawn
  // as one instanced mesh (a field can be hundreds of cells), with petals drifting down at a steady rate over all of it
  setDomain(points, kind = 'garden') {
    const hell = kind === 'purgatory', key = points.length ? kind + points.length + ':' + points.map((p) => p.x.toFixed(1) + ',' + p.z.toFixed(1)).join(';') : '';
    if (this.domFx?.key === key) return;
    if (this.domFx) { this.scene.remove(this.domFx.mesh); this.domFx.mesh.geometry.dispose(); this.domFx.mesh.material.dispose(); this.domFx = null; }
    if (!points.length) return;
    const geo = new THREE.PlaneGeometry(1.15, 1.15); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: glowTex, color: hell ? 0xff4a1a : GROUND_COL.wonder, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.3 });
    const mesh = new THREE.InstancedMesh(geo, mat, points.length), M = new THREE.Matrix4();
    points.forEach((p, i) => { M.makeTranslation(p.x, p.y + 0.06, p.z); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.domFx = { key, mesh, mat, points, acc: 0, hell };
  }
  stepGround(dt, time) {
    const D = this.domFx;
    if (D) {
      D.mat.opacity = 0.26 + Math.sin(time * 1.4) * 0.06;
      D.acc += dt;
      while (D.acc > 0.03) {
        D.acc -= 0.03;
        const P = D.points[(Math.random() * D.points.length) | 0];
        if (D.hell) { this.p({ x: P.x + rnd(-0.5, 0.5), y: P.y + 0.05, z: P.z + rnd(-0.5, 0.5), vx: rnd(-0.2, 0.2), vy: rnd(0.7, 1.7), vz: rnd(-0.2, 0.2), g: -0.3, drag: 0.4, life: rnd(1, 1.9), size: 0.07, size1: 0.01, col: pick([0xff6a1c, 0xffc25a, 0xc82a10]) }); continue; } // (Purgatory, drawn simply: sparks up out of the ground)
        this.p({ x: P.x + rnd(-0.5, 0.5), y: P.y + rnd(1.4, 2.4), z: P.z + rnd(-0.5, 0.5), vx: rnd(-0.3, 0.3), vy: -rnd(0.3, 0.6), vz: rnd(-0.3, 0.3), g: 0, drag: 0.4, life: rnd(2, 3), size: 0.07, size1: 0.05, col: pick([0xff9ad8, 0xffe08a, 0xc89aff, 0xffffff]) });
      }
    }
    for (const g of this.groundFx.values()) {
      g.acc += dt;
      const P = g.pos;
      if (g.type === 'fire') {
        g.mat.opacity = 0.45 + Math.sin(time * 13 + P.x * 3) * 0.12 + Math.sin(time * 7.3 + P.z) * 0.1;
        while (g.acc > 0.05) {
          g.acc -= 0.05;
          this.p({ x: P.x + rnd(-0.42, 0.42), y: P.y + 0.1, z: P.z + rnd(-0.42, 0.42), vy: rnd(0.8, 2.2), vx: rnd(-0.2, 0.2), vz: rnd(-0.2, 0.2), g: -0.6, drag: 1, life: rnd(0.35, 0.8), size: rnd(0.08, 0.2), size1: 0.01, col: pick([0xff8a2a, 0xffb040, 0xff5a1a, 0xffd070]) });
        }
      } else if (g.type === 'holy' || g.type === 'unholy' || g.type === 'spirit') {
        g.mat.opacity = 0.32 + Math.sin(time * 3 + P.x) * 0.08;
        const mote = g.type === 'holy' ? 0xfff0b0 : g.type === 'unholy' ? 0xa86aff : 0xb0fff0;
        while (g.acc > 0.16) { g.acc -= 0.16; this.p({ x: P.x + rnd(-0.4, 0.4), y: P.y + 0.1, z: P.z + rnd(-0.4, 0.4), vy: rnd(0.4, 0.9) * (g.type === 'unholy' ? 0.5 : 1), g: 0, drag: 0.2, life: rnd(0.9, 1.5), size: 0.06, size1: 0.01, col: mote }); }
      } else if (g.type === 'wmark' || g.type === 'wmarks' || g.type === 'sanctuary') {
        // a mark breathes as the prayer gathers; sanctuary only glows, softly
        g.mat.opacity = g.type === 'sanctuary' ? 0.28 + Math.sin(time * 1.6 + P.x * 0.7) * 0.05 : 0.38 + Math.sin(time * 4.2 + (P.x + P.z) * 0.6) * 0.16;
        while (g.acc > 0.3) { g.acc -= 0.3; this.p({ x: P.x + rnd(-0.4, 0.4), y: P.y + 0.12, z: P.z + rnd(-0.4, 0.4), vy: rnd(0.5, 1.2), g: 0, drag: 0.3, life: rnd(0.7, 1.2), size: 0.05, size1: 0.01, col: GROUND_COL[g.type] }); }
      } else if (g.type === 'bmark') {
        // a warning: pulses fast, red, with sparks rising: get out of it
        g.mat.opacity = 0.5 + Math.sin(time * 9 + (P.x + P.z) * 0.4) * 0.25;
        while (g.acc > 0.18) { g.acc -= 0.18; this.p({ x: P.x + rnd(-0.4, 0.4), y: P.y + 0.12, z: P.z + rnd(-0.4, 0.4), vy: rnd(1, 2), g: 0, drag: 0.3, life: rnd(0.4, 0.7), size: 0.06, size1: 0.01, col: pick([0xff3a1a, 0xffa040]) }); }
      } else if (g.type === 'seed' || g.type === 'peak') {
        g.mat.opacity = g.type === 'seed' ? 0.45 + Math.sin(time * 2.4 + P.x) * 0.15 : 0.35 + Math.sin(time * 1.5) * 0.08;
      } else if (g.type === 'frost' || g.type === 'head') {
        g.mat.opacity = g.type === 'head' ? 0.5 + Math.sin(time * 5) * 0.2 : 0.42 + Math.sin(time * 1.3 + P.x) * 0.06;
        if (g.type === 'frost') while (g.acc > 0.4) { g.acc -= 0.4; this.p({ x: P.x + rnd(-0.4, 0.4), y: P.y + 0.1, z: P.z + rnd(-0.4, 0.4), vy: rnd(0.1, 0.3), g: 0, drag: 0.5, life: rnd(0.8, 1.3), size: 0.05, size1: 0.01, col: 0xe8f6ff }); }
      } else if (g.type === 'brambles' || g.type === 'bones') {
        if (g.grow < 1) { g.grow = Math.min(1, g.grow + dt * 4); g.obj.scale.setScalar(easeOut(g.grow)); }
      } else if (g.type === 'wonder') {
        // the Wonder Garden: a pink-violet glow, and petals that drift down out of nowhere
        g.mat.opacity = 0.34 + Math.sin(time * 2 + (P.x - P.z) * 0.8) * 0.1;
        while (g.acc > 0.35) { g.acc -= 0.35; this.p({ x: P.x + rnd(-0.45, 0.45), y: P.y + rnd(1.2, 1.9), z: P.z + rnd(-0.45, 0.45), vx: rnd(-0.3, 0.3), vy: -rnd(0.3, 0.6), vz: rnd(-0.3, 0.3), g: 0, drag: 0.4, life: rnd(1.6, 2.4), size: 0.07, size1: 0.04, col: pick([0xff8ad8, 0xc89aff, 0xfff0f8, 0xff5aa8]) }); }
      } else if (g.type === 'trapcard') {
        if (g.grow < 1) { g.grow = Math.min(1, g.grow + dt * 5); g.obj.scale.setScalar(easeOut(g.grow)); }
        g.obj.position.y = P.y + 0.05 + Math.sin(time * 2.2 + P.x) * 0.015;
      } else if (g.type === 'smoke') {
        for (const s of g.obj.children) { s.position.y = 0.6 + Math.sin(time * 0.8 + s.userData.ph) * 0.3; s.material.opacity = 0.45 + Math.sin(time * 1.1 + s.userData.ph) * 0.1; }
      }
    }
  }

  // A bard's song: glowing notes that bob up from the singer in a few waves.
  notes(pos, col, n = 10) {
    for (let i = 0; i < n; i++) this.p({ x: pos.x + rnd(-0.35, 0.35), y: pos.y + rnd(1.2, 1.7), z: pos.z + rnd(-0.35, 0.35), vx: rnd(-0.4, 0.4), vy: rnd(0.5, 1.1), vz: rnd(-0.4, 0.4), g: 0, drag: 0.6, life: rnd(0.9, 1.5), size: rnd(0.07, 0.11), size1: 0.02, col: pick([col, 0xffffff, 0xffe0a0]) });
  }
  // --------------------------------------------------------------- named composites
  hit(pos, dtype, o = {}) {
    const col = ELEM[dtype] || 0xffffff;
    const n = o.crit ? 26 : 14;
    const dir = o.dir;
    if (dtype === 'fire') { this.burst(pos, n, { col: [0xff8a2a, 0xffc040, 0xff4a1a], speed: 3, up: 1.5, g: -1, life: 0.5, size: 0.14, dir }); this.glow(pos, 1.2, 0xff7a2a, 0.3); }
    else if (dtype === 'cold') { this.burst(pos, n, { col: [0xc8f4ff, 0xffffff, 0x88d8ff], speed: 3.5, g: 5, life: 0.6, size: 0.1, glow: false, floor: pos.y - 1.1, dir }); this.glow(pos, 1, 0xa8f0ff, 0.3); }
    else if (dtype === 'holy') { this.burst(pos, n, { col: [0xfff0a0, 0xffffff], speed: 2.5, up: 2, g: -1, life: 0.6, size: 0.08 }); this.glow(pos, 1.4, 0xfff0a0, 0.35); }
    else if (dtype === 'negative') { this.burst(pos, n, { col: [0x9a4aff, 0x3a1a5a, 0x6a2aa0], speed: 1.8, up: 0.6, g: -0.6, drag: 2, life: 0.8, size: 0.16, size1: 0.3 }); this.glow(pos, 1.2, 0x7a3aff, 0.35); }
    else if (dtype === 'lightning') { this.burst(pos, n, { col: [0xffffff, 0xc8e0ff], speed: 6, g: 2, life: 0.25, size: 0.06 }); this.glow(pos, 1.6, 0xd8ecff, 0.18); }
    else if (dtype === 'acid' || dtype === 'poison') { this.burst(pos, n, { col: [0x9aff3a, 0x5ad02a], speed: 2.5, g: 7, life: 0.6, size: 0.1, glow: false, floor: pos.y - 1.1 }); }
    else if (dtype === 'arcane') { this.burst(pos, n, { col: [0x7ab0ff, 0xc0d8ff], speed: 3, g: 0, drag: 3, life: 0.45, size: 0.09 }); this.glow(pos, 1.1, 0x7ab0ff, 0.25); }
    else {
      // physical: sparks and a puff of dust or blood-dark chips
      this.burst(pos, n, { col: o.blocked ? [0xffe080, 0xffffff] : [0xffffff, 0xffe8c0, col], speed: o.crit ? 6 : 4.5, g: 8, life: 0.3, size: 0.05, dir });
      if (!o.blocked) this.burst(pos, o.crit ? 8 : 4, { col: [0x8a1a1a, 0x5a1010], speed: 2.5, g: 9, life: 0.5, size: 0.07, glow: false, floor: pos.y - 1.15, dir });
    }
    if (o.crit) { this.glow(pos, 2.2, 0xffffff, 0.16, { size1: 3 }); this.ring(pos.clone().setY(pos.y - 0.9), 0.3, 1.6, col, 0.35); }
  }
  dust(pos, n = 8, o = {}) { this.burst(pos, n, { col: [0x9a8a70, 0x7a6a58, 0xb0a088], glow: false, speed: o.speed || 1.6, up: 0.8, g: 2, drag: 2.5, life: 0.7, size: 0.12, size1: 0.22, flat: true, floor: pos.y }); }
  charge(pos, col, ms) { this.glow(pos, 0.25, col, ms / 1000, { size1: 0.9, a: 0.9 }); for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, r = rnd(0.5, 0.9); this.p({ x: pos.x + Math.cos(a) * r, y: pos.y + rnd(-0.3, 0.3), z: pos.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.2, vz: -Math.sin(a) * r * 2.2, vy: 0, life: ms / 1000, size: 0.06, col }); } }
  heal(pos, col = 0x80ff90) {
    this.ring(pos, 0.2, 0.9, col, 0.6, { a: 0.7 });
    for (let i = 0; i < 16; i++) this.p({ x: pos.x + rnd(-0.45, 0.45), y: pos.y + rnd(0, 0.8), z: pos.z + rnd(-0.45, 0.45), vy: rnd(0.8, 1.6), g: 0, drag: 0.5, life: rnd(0.7, 1.1), size: 0.07, size1: 0.01, col: pick([col, 0xffffff]) });
  }
  buff(pos, col) {
    this.ring(pos, 0.3, 1.1, col, 0.55, { a: 0.8 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.p({ x: pos.x + Math.cos(a) * 0.5, y: pos.y + 0.1, z: pos.z + Math.sin(a) * 0.5, vy: rnd(1.5, 2.5), g: 0, drag: 1, life: 0.7, size: 0.06, size1: 0.01, col }); }
  }
  summon(pos, col = 0x9a7aff) {
    this.disc(pos, 1.1, col, 0.9, { a: 0.45, fadeIn: true });
    this.ring(pos, 1.2, 0.2, col, 0.6, { a: 0.9 });
    this.pillar(pos, 0.45, 3, col, 0.6);
  }
  explode(pos, r, dtype) {
    const col = ELEM[dtype] || 0xffaa40;
    this.glow(pos.clone().setY(pos.y + 0.5), r * 1.6, col, 0.4, { size1: r * 3 });
    this.ring(pos, 0.3, r + 0.6, col, 0.45);
    this.burst(pos.clone().setY(pos.y + 0.3), 40, { col: dtype === 'fire' ? [0xff8a2a, 0xffc040, 0xff4a1a, 0xffe0a0] : [col, 0xffffff], speed: 5, up: 2, g: 3, life: 0.6, size: 0.14 });
    this.burst(pos.clone().setY(pos.y + 0.2), 12, { col: [0x5a5048, 0x3a3430], glow: false, speed: 1.5, up: 2, g: -0.4, drag: 1.5, life: 1.2, size: 0.25, size1: 0.45 });
  }
  steam(pos) { this.burst(pos, 14, { col: [0xe0e8f0, 0xffffff], glow: false, speed: 0.8, up: 1.6, g: -0.6, drag: 1.2, life: 1, size: 0.15, size1: 0.35 }); }
  freeze(pos) { this.burst(pos, 22, { col: [0xc8f4ff, 0xffffff, 0x88d8ff], speed: 2, g: 3, life: 0.8, size: 0.12, glow: false, floor: pos.y - 1 }); this.ring(pos.clone().setY(pos.y - 0.9), 0.2, 1.1, 0xa8f0ff, 0.5); }

  // --------------------------------------------------------------- per frame
  update(dt, time) {
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const p = _v.copy(f.from).lerp(f.to, k);
      p.y += Math.sin(k * Math.PI) * f.arc;
      f.obj.position.copy(p);
      if (f.orient && p.distanceToSquared(f.last) > 1e-6) f.obj.lookAt(p.clone().add(p.clone().sub(f.last)));
      else if (f.spin) f.obj.rotation.y += f.spin * dt; // a throwing star turns flat as it flies
      f.each?.(dt, k);
      if (f.trail) {
        f.trail.acc = (f.trail.acc || 0) + dt * f.trail.rate;
        while (f.trail.acc > 1) { f.trail.acc--; this.p({ x: p.x + rnd(-0.05, 0.05), y: p.y + rnd(-0.05, 0.05), z: p.z + rnd(-0.05, 0.05), vx: rnd(-0.3, 0.3), vy: rnd(-0.3, 0.3), vz: rnd(-0.3, 0.3), life: 0.35, size: f.trail.size, size1: 0, col: f.trail.col }); }
      }
      f.last.copy(p);
      if (k >= 1) { this.scene.remove(f.obj); this.flights.splice(i, 1); f.done(); }
    }
    for (let i = this.live.length - 1; i >= 0; i--) {
      const l = this.live[i];
      l.t += dt;
      const k = Math.min(1, l.t / l.life);
      l.update(k, dt, l);
      if (k >= 1) { this.drop(l); this.live.splice(i, 1); }
    }
    this.stepGround(dt, time);
    this.stepPool(this.GLOW, dt);
    this.stepPool(this.SOLID, dt);
  }
}
