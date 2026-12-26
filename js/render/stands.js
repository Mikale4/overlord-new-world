// The crowd in an arena's stands (#411): how many come is rpg/crowd.js attendance, where they sit is its seatPlan. They
// are people of the city to look at, not people of the world: nobody to talk to, nothing on the clock. (The few
// regulars, who are people of the world, sit among them: sim/npcs.js, sim/cityfolk.js.)
//
// A stand full of people costs a phone very little: there are a dozen or so looks, each baked once in two poses (in
// their seat; on their feet with both arms up), and everyone who shares a look is drawn in one go (InstancedMesh).
// Near the camera a look is the full model (the classic blocky body on the Fast setting), farther off the classic body
// (plain blocks on Fast).
import * as THREE from '../../vendor/three/three.module.min.js';
import { RNG, hashStr } from '../core/math.js';
import { humanoid, classicHumanoid, animate, randomLook } from './models.js';
import { mergeModel, blocksGeometry } from './lod.js';
import { profileOf } from './quality.js';
import { attendance, seatPlan } from '../rpg/crowd.js';
import { hourOf } from '../sim/time.js';

const NEAR = 95, DROP = 120; // how near the arena you are for its crowd to be there, and how far for it to be let go
// What each city wears to a fight.
const WEAR = {
  erantel: { shirts: [0x7a5a3a, 0x5a6a7a, 0x8a3a2a, 0x4a6a3a, 0x9a8a6a, 0x6a4a6a, 0x3a4a6a, 0xa87838], rich: 0.1 },
  arwintar: { shirts: [0x8a2f3a, 0x2f4a86, 0xc9a24a, 0xd9d0bc, 0x3f6f62, 0x6d4a86, 0x9c5a2c, 0x4a4f5c], rich: 0.3 },
  capital: { shirts: [0x9a2f2f, 0x2f5a8a, 0xcfc2a0, 0x4f7a42, 0xb8862f, 0x5a3f78, 0x7a5a3a, 0x3c4656], rich: 0.25 },
};
export function lookOf(id, i) {
  const W = WEAR[id] || WEAR.erantel, r = new RNG(hashStr(`stands:${id}:${i}`)), sex = i % 5 < 2 ? 'f' : 'm', rich = r.chance(W.rich), col = W.shirts[i % W.shirts.length];
  const L = randomLook(`stands:${id}:${i}`, 'human', { sex, shirt: col, ...(sex === 'm' && r.chance(0.4) ? { beard: true } : {}), ...(sex === 'm' && r.chance(0.2) ? { bulky: true } : {}) });
  return rich ? { ...L, cape: r.pick([0x5a1f2a, 0x2a3358, 0x3a3a3a]) } : L;
}
// the two poses, as angles of the rig both bodies have: on the step they sit on, the full body with its knees at the edge
// and its shins hanging over it (the classic one has no knees: its legs lie straight out); or up, arms in the air
export function pose(m, up) {
  animate(m, 3 + (up ? 0.4 : 0), up ? 'idle' : 'sit');
  const R = m.userData.rig, mx = R.mirror ? -1 : 1, knees = !!R.shinL;
  if (up) { R.armL.rotation.set(-2.75, 0, -0.32 * mx); R.armR.rotation.set(-2.85, 0, 0.32 * mx); if (R.head) R.head.rotation.x = -0.12; } else { R.armL.rotation.set(-0.72, 0, 0.1 * mx); R.armR.rotation.set(-0.66, 0, -0.1 * mx); R.hips.position.y = 0.11; if (knees) R.hips.position.z += 0.16; }
  if (R.foreL) { R.foreL.rotation.set(up ? -0.25 : -0.5, 0, 0); R.foreR.rotation.set(up ? -0.15 : -0.55, 0, 0); }
  m.updateMatrixWorld(true);
  return m;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), K = new THREE.Vector3(), C = new THREE.Color();

export class Stands {
  constructor(g) { this.g = g; this.root = null; this.world = null; this.people = []; this.last = null; this.shown = 0; }
  // the share of a full house that should be here now (0..1)
  want() {
    const g = this.g, S = g.S, A = this.arena, b = g.mode === 'battle' ? g.battle : null;
    if (b?.meta?.arena && (A.id || 'arwintar') === b.meta.arena) {
      this.last = { share: b.meta.attend ?? attendance('card'), t: S.t };
      return this.last.share;
    }
    // for an hour after a fight most of them are still talking about it
    const kept = this.last && S.t >= this.last.t && S.t - this.last.t < 3600 ? this.last.share : 0;
    return attendance('idle', { hour: hourOf(S.t), next: g.arenaNext?.(A.id || 'arwintar') || 0, last: kept });
  }
  update(dt) {
    const g = this.g, A = g.S && g.world?.plan?.meta?.arena, at = A?.floor || A?.fight;
    if (g.mode === 'title' || g.mode === 'create') { this.clear(); return; }
    const p = g.player?.body?.pos, d = at && p ? Math.hypot(p.x - at.x, p.z - at.z) : Infinity;
    if (this.root && (this.world !== g.world || d > DROP)) this.clear();
    if (!A?.stands || d > (this.root ? DROP : NEAR)) return;
    const fast = !!profileOf(g.settings).fogCull;
    if (this.root && this.fast !== fast) this.clear();
    if (!this.root) this.open(A, fast);
    if (this.jobs.length) this.jobs.shift()();
    this.frame(dt);
  }
  // take the seats: who sits where, in what look, and the looks to be baked (one a frame)
  open(A, fast) {
    const g = this.g, id = A.id || 'arwintar', at = A.floor || A.fight, N = fast ? 8 : 14;
    this.arena = A; this.world = g.world; this.fast = fast; this.t = 0; this.lodT = 0; this.shown = 0; this.fresh = true;
    this.root = new THREE.Group(); this.root.name = 'stands'; g.r.scene.add(this.root);
    const r = new RNG(hashStr(`seats:${id}`)), n = new Array(N).fill(0);
    this.people = seatPlan(A.stands, at, A.full || 90, id.length * 31 + 7).map((s, i) => {
      const look = i % N; n[look]++;
      return { x: s.x, y: s.y, z: s.z, yaw: s.yaw + r.range(-0.1, 0.1), a: Math.atan2(s.z - at.z, s.x - at.x), look, k: 0, size: r.range(0.94, 1.07), ph: r.range(0, 6.3), sp: r.range(0.5, 1), light: r.range(0.86, 1.1), up: 0, wait: 0, dur: 0, far: true, hid: false };
    });
    this.looks = n.map((count) => ({ count, rest: [null, null], up: [null, null] }));
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.jobs = [];
    // first everybody as they are from afar, so the stands fill at once, then close up
    for (const near of [false, true]) for (let i = 0; i < N; i++) if (this.looks[i].count) this.jobs.push(() => this.bake(i, near));
    this.jobs.splice(0, 4).forEach((f) => f());
  }
  bake(i, near) {
    const L = this.looks[i], sp = lookOf(this.arena.id || 'arwintar', i), full = near && !this.fast, m = full ? humanoid(sp) : classicHumanoid(sp);
    for (const up of [false, true]) {
      pose(m, up);
      const geo = !near && this.fast ? blocksGeometry(m) : mergeModel(m, new Set([m.userData.shadow, m.userData.far, m.userData.far2].filter(Boolean)))?.sort((a, b) => b[1].index.count - a[1].index.count)[0]?.[1];
      if (!geo) continue;
      const mesh = new THREE.InstancedMesh(geo, this.mat, L.count);
      mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.count * 3), 3);
      (up ? L.up : L.rest)[near ? 0 : 1] = mesh; this.root.add(mesh);
    }
    // the model was only there to be baked: its geometries are the shared, cached ones, its materials its own
    m.traverse((o) => { if (o.material && o !== m.userData.shadow) o.material.dispose?.(); });
  }
  // Something happened on the sand (rpg/crowd.js crowdHear): a share of them jump up, all at once or, for the great
  // moments, in a wave that runs round the ring.
  hear(r, n = 0) {
    const share = r.kind === 'roar' ? 0.24 + 0.22 * r.size : r.kind === 'gasp' ? 0.22 : 0.12, wave = r.kind === 'roar' && r.size >= 3;
    this.people.forEach((q, i) => {
      if (i >= this.shown || ((i * 7 + n * 3) % 20) >= share * 20) return;
      q.wait = wave ? ((q.a + Math.PI) / (Math.PI * 2)) * 0.9 : Math.random() * 0.35;
      q.dur = (r.kind === 'roar' ? 0.9 + 0.55 * r.size : 0.8) + Math.random() * 0.5; q.t = 0;
    });
  }
  // one of them, to put a shout over: something with a place in the world, as a model has
  one(n = 0) {
    const here = this.people.filter((q, i) => i < this.shown && !q.hid);
    if (!here.length) return null;
    const q = here[(n * 5) % here.length];
    return { position: new THREE.Vector3(q.x, q.y, q.z), userData: { height: 1.7 } };
  }
  frame(dt) {
    const g = this.g, cam = g.r.camera.position, fight = g.mode === 'battle' && !!g.battle?.meta?.arena, want = Math.round(this.want() * this.people.length);
    this.t += dt;
    // a fight finds them in their places; between fights they come and go a few at a time
    if (fight || this.fresh) { this.shown = want; this.fresh = false; } else if (want !== this.shown && (this.stepT = (this.stepT || 0) + dt) > 0.14) { this.stepT = 0; this.shown += Math.sign(want - this.shown); }
    this.root.visible = !g.r.away; // (a fight taken out of the world, game/domain.js)
    if (!this.root.visible) return;
    this.lodT -= dt;
    if (this.lodT <= 0) {
      this.lodT = 0.25;
      const near = this.fast ? 14 : 24, me = g.player?.body?.pos, body = g.player?.model?.visible !== false;
      const folk = (g.entities?.list || []).filter((e) => e.body && e.model?.visible && Math.abs(e.body.pos.x - this.arena.floor.x) < 40 && Math.abs(e.body.pos.z - this.arena.floor.z) < 40).map((e) => e.body.pos);
      for (const q of this.people) {
        q.far = Math.hypot(q.x - cam.x, q.y - cam.y, q.z - cam.z) > near + (q.far ? 0 : 1.5);
        // (nobody sits in anybody's lap, yours included, nor in front of the camera's eye)
        q.hid = Math.hypot(q.x - cam.x, q.y + 1 - cam.y, q.z - cam.z) < 2.4 || (body && me && Math.hypot(q.x - me.x, q.z - me.z) < 0.9 && Math.abs(q.y - me.y) < 2) || folk.some((o) => Math.hypot(q.x - o.x, q.z - o.z) < 0.8 && Math.abs(q.y - o.y) < 2);
      }
    }
    for (const L of this.looks) for (const m of [...L.rest, ...L.up]) if (m) m.count = 0;
    const ex = fight ? (g.battle.meta.crowd?.ex || 20) / 100 : 0, stir = dt * (0.004 + ex * ex * 0.14), t = this.t;
    this.people.forEach((q, i) => {
      q.k += ((i < this.shown ? 1 : 0) - q.k) * Math.min(1, fight ? 1 : dt * 4);
      if (q.k < 0.03 || q.hid) return;
      if (!q.dur && Math.random() < stir) { q.dur = 0.9 + Math.random() * (0.6 + ex); q.wait = 0; q.t = 0; }
      let up = false, hop = 0, roll = 0;
      if (q.dur) {
        if (q.wait > 0) q.wait -= dt;
        else { q.t += dt; up = true; hop = Math.abs(Math.sin(q.t * 8 + q.ph)) * 0.11; roll = Math.sin(q.t * 5 + q.ph) * 0.07; if (q.t >= q.dur) q.dur = 0; }
      }
      const L = this.looks[q.look], set = up ? L.up : L.rest, m = set[q.far ? 1 : 0] || set[1] || set[0];
      if (!m) return;
      E.set(up ? 0 : Math.sin(t * q.sp + q.ph) * 0.035, q.yaw + Math.sin(t * q.sp * 0.6 + q.ph * 2) * 0.13, roll);
      const s = q.size * (0.3 + 0.7 * q.k);
      M.compose(P.set(q.x, q.y + hop, q.z), Q.setFromEuler(E), K.set(s, s, s));
      const j = m.count++;
      m.setMatrixAt(j, M); m.setColorAt(j, C.setScalar(q.light));
    });
    for (const L of this.looks) for (const m of [...L.rest, ...L.up]) if (m) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
  clear() {
    if (!this.root) return;
    this.g.r.scene.remove(this.root);
    for (const m of this.root.children) { m.geometry.dispose(); m.dispose(); }
    this.mat.dispose();
    this.root = null; this.world = null; this.arena = null; this.people = []; this.looks = []; this.jobs = []; this.shown = 0;
  }
}
