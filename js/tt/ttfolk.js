// Drawing Thistlewick's townsfolk and its hens, posed the way Trap Trick's own game poses them (the owner's game:
// godot/scripts/town.gd _npc, _hold, _reach, say; stage.gd _hen). js/tt/walk.js keeps their state (where they are, which
// way they face, what they are saying); this puts their bodies on it each frame: a walk, the work of their job, a turn
// of the head to whoever is near, both hands on whatever they hold, and their words over their heads.
//
// Each of them is built by her own people builder (render/people.js, the same 2.4 cm voxels as her and everyone in this
// game) from the look the bake kept (assets/tt/town.json, data.npcs), a few each frame so a phone never stalls on it.
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from '../render/vox.js';
import { PEOPLE } from '../render/people.js';
import { cachedGeo, meshModel, assemble, BEAST_OPTS } from '../render/folk.js';

const PARTS = ['torso', 'head', 'uArmL', 'uArmR', 'fArmL', 'fArmR', 'thighL', 'thighR', 'shinL', 'shinR'];
const HOLDS = ['chop', 'strum', 'hammer', 'sweep'];
const BUSY = ['knead', 'hammer', 'chop', 'fold', 'strum', 'read', 'sit'];
const clampf = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const rad = (d) => (d * Math.PI) / 180;
// scratch
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** A person's meshes from their look (cached with the game's other people). */
function personGeo(look) {
  return cachedGeo('tt:folk:' + JSON.stringify(look) + (BEAST_OPTS.merge ? ':m' : ''), () => {
    const M = PEOPLE.build(look);
    return { ...meshModel(M), info: M.info, s: M.s };
  });
}

// ------------------------------------------------------------------------------------------ speech bubbles
// her game's: a warm white word-wrapped label with a dark plum outline, always on top, facing the camera
function bubbleSprite(text) {
  if (typeof document === 'undefined') return null; // (no page to draw words on: the tests)
  const font = 'bold 44px Georgia, "Times New Roman", serif', W = 900, pad = 18;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = font;
  const words = String(text).split(/\s+/), lines = [];
  let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > W && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  const lw = Math.min(W, Math.max(...lines.map((l) => g.measureText(l).width)));
  c.width = Math.ceil(lw + pad * 2); c.height = Math.ceil(lines.length * 52 + pad * 2);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  lines.forEach((l, i) => {
    const y = pad + 26 + i * 52;
    g.lineWidth = 14; g.strokeStyle = 'rgb(41,28,51)'; g.strokeText(l, c.width / 2, y);
    g.fillStyle = '#fff6e6'; g.fillText(l, c.width / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, fog: false }));
  sp.center.set(0.5, 0);
  sp.scale.set(c.width * 0.0034, c.height * 0.0034, 1);
  sp.renderOrder = 10;
  return sp;
}
function dropBubble(v) { if (!v.bubble) return; v.bubble.parent?.remove(v.bubble); v.bubble.material.map.dispose(); v.bubble.material.dispose(); v.bubble = null; }

// ------------------------------------------------------------------------------------------ the townsfolk
export class TTFolkView {
  /** folk: a TTFolk (js/tt/walk.js); parent: the group they stand in (the stage's root, in her place's own metres) */
  constructor(folk, parent) {
    this.folk = folk; this.parent = parent;
    this.group = new THREE.Group(); this.group.name = 'tt:folk';
    parent.add(this.group);
    this.views = folk.list.map(() => null);
    this.mat = VX.grainMat();
    this.t = 0;
  }
  /** Build those not built yet, a few at a time (within `budget` milliseconds). */
  build(budget = 6) {
    const t0 = performance.now();
    for (let i = 0; i < this.views.length; i++) {
      if (this.views[i]) continue;
      if (performance.now() - t0 > budget) return false;
      this.views[i] = this.makeView(this.folk.list[i]);
    }
    return true;
  }
  makeView(n) {
    const data = personGeo(n.spec.look);
    const { root, frames, joints } = assemble(data, this.mat);
    root.name = 'tt:person:' + n.i;
    root.position.set(n.x, 0, n.z); root.rotation.y = n.yaw;
    this.group.add(root);
    const info = data.info;
    return { root, frames, joints, info, s: data.s, hipsY: frames.hips.position.y, head: 0, swing: 0, carry: 0, fret: null, bubble: null };
  }
  /** Each frame, after TTFolk.update. cam: the camera in her place's metres (those far off aren't posed). */
  update(dt, cam) {
    this.t += dt;
    const L = this.folk.list;
    for (let i = 0; i < L.length; i++) {
      const n = L[i], v = this.views[i];
      if (!v) continue;
      v.root.visible = !n.hidden;
      if (n.hidden) { dropBubble(v); continue; }
      v.root.position.set(n.x, 0, n.z);
      v.root.rotation.y = n.yaw;
      this.speech(n, v);
      if (cam && Math.hypot(cam.x - n.x, cam.z - n.z) > 45) continue; // (too far off to see them move)
      this.pose(n, v, dt);
    }
  }
  speech(n, v) {
    if (n.saidNew) {
      n.saidNew = false; dropBubble(v);
      if (n.said) {
        v.bubble = bubbleSprite(n.said);
      }
      if (v.bubble) {
        const sitDrop = n.job === 'sit' ? v.hipsY - (0.5 + v.info.seat * v.s) : 0;
        v.bubble.position.set(0, (v.info.top || 1.8) + 0.2 - sitDrop, 0);
        v.root.add(v.bubble);
      }
    }
    if (v.bubble) {
      if (!n.said) dropBubble(v);
      else v.bubble.material.opacity = clampf(n.saidT / 0.4, 0, 1);
    }
  }
  // town.gd _npc: the pose each joint eases toward, as Euler angles (x, y, z; her game's XYZ order)
  pose(n, v, dt) {
    const E = {}, job = n.job, moving = n.moving, run = job === 'run', hips = v.frames.hips;
    if (moving > 0) {
      const ph = n.phase, sw = Math.sin(ph), k = (run ? 1.25 : 1) * (v.info.dress ? 0.6 : 1); // (a skirt takes shorter steps)
      E.thighL = [-sw * 0.5 * k, 0, 0]; E.thighR = [sw * 0.5 * k, 0, 0];
      E.shinL = [Math.max(0, Math.cos(ph)) * 0.9 * k, 0, 0]; E.shinR = [Math.max(0, -Math.cos(ph)) * 0.9 * k, 0, 0];
      E.uArmL = [sw * 0.45 * k, 0, 0.08]; E.uArmR = [-sw * 0.45 * k, 0, -0.08];
      E.fArmL = [-0.2 - (run ? 0.9 : 0), 0, 0]; E.fArmR = [-0.2 - (run ? 0.9 : 0), 0, 0];
      E.torso = [run ? 0.18 : 0.04, sw * 0.08, 0];
      hips.position.y = v.hipsY + Math.abs(Math.cos(ph)) * (run ? 0.05 : 0.025) - 0.02;
    } else {
      E.torso = [Math.sin(n.t * 1.6) * 0.02, 0, 0];
      E.uArmL = [0, 0, 0.06]; E.uArmR = [0, 0, -0.06];
      hips.position.y = v.hipsY;
    }
    const t = n.t;
    switch (job) {
      case 'knead': { const k = Math.sin(t * 4); E.torso = [0.32 + k * 0.05, 0, 0]; E.uArmL = [-0.95 - k * 0.12, 0, 0.12]; E.uArmR = [-0.95 + k * 0.12, 0, -0.12]; E.fArmL = [-0.45 + k * 0.2, 0, 0]; E.fArmR = [-0.45 - k * 0.2, 0, 0]; E.head = [0.25, 0, 0]; break; }
      case 'hammer': {
        const p = (t % 1.15) / 1.15, up = ease(clampf(p / 0.62, 0, 1)), down = ease(clampf((p - 0.62) / 0.1, 0, 1));
        v.swing = p < 0.62 ? up : 1 - down; // 0: on the iron, 1: the hammer raised
        E.torso = [0.32 - 0.12 * v.swing, -0.1 * v.swing, 0]; E.head = [0.22, 0, 0];
        break;
      }
      case 'chop': {
        const p = (t % 1.8) / 1.8, up = ease(clampf(p / 0.6, 0, 1)), down = ease(clampf((p - 0.6) / 0.12, 0, 1));
        v.swing = p < 0.62 ? up : 1 - down; // 0: the axe in the wood, 1: up over the shoulder
        E.torso = [0.45 - 0.55 * v.swing, 0, 0]; E.head = [0.2, 0, 0];
        break;
      }
      case 'fold': { const k = Math.sin(t * 2.2); E.uArmL = [-0.9, 0, 0.2 + k * 0.3]; E.uArmR = [-0.9, 0, -0.2 - k * 0.3]; E.fArmL = [-0.5, 0, 0]; E.fArmR = [-0.5, 0, 0]; E.torso = [0.2, 0, 0]; E.head = [0.2, 0, 0]; break; }
      case 'strum': E.torso = [0.02, Math.sin(t * 1.1) * 0.1, Math.sin(t * 2.2) * 0.04]; E.head = [0.1 + Math.sin(t * 2.2) * 0.07, 0.15, Math.sin(t * 1.1) * 0.1]; break;
      case 'read': { const turn = t % 7 > 6.3; E.uArmL = [-0.5, 0, 0.15]; E.uArmR = [-0.5 - (turn ? 0.3 : 0), 0, -0.15]; E.fArmL = [-1.25, 0, 0]; E.fArmR = [-1.25 - (turn ? 0.3 : 0), 0, 0]; E.head = [0.38, 0, 0]; break; }
      case 'sit': {
        E.thighL = [-1.5, 0, 0.06]; E.thighR = [-1.5, 0, -0.06]; E.shinL = [1.45, 0, 0]; E.shinR = [1.45, 0, 0];
        hips.position.y = 0.5 + v.info.seat * v.s - 0.02;
        const toss = t % 5 > 4.4;
        E.uArmR = [-0.7 - (toss ? 0.6 : 0), 0, -0.2]; E.fArmR = [-0.6, 0, 0]; E.uArmL = [-0.35, 0, 0.1]; E.fArmL = [-0.9, 0, 0];
        E.torso = [0.12, 0, 0]; E.head = [0.1, Math.sin(t * 0.4) * 0.4, 0];
        break;
      }
      case 'hawk':
        if (t % 9 > 7.2) { E.uArmR = [-1.2, 0, -0.9 - Math.sin(t * 7) * 0.15]; E.fArmR = [-0.8, 0, 0]; E.head = [-0.1, 0, 0]; } // calling out, a hand up
        else { E.uArmL = [-0.3, 0, 0.1]; E.uArmR = [-0.3, 0, -0.1]; E.fArmL = [-1.1, 0, 0]; E.fArmR = [-1.1, 0, 0]; E.head = [0.05, Math.sin(t * 0.5) * 0.5, 0]; }
        break;
      case 'sweep': if (moving > 0 || n.wait > 0) { E.torso = [0.22, Math.sin(t * 2.6) * 0.16, 0]; E.head = [0.2, 0, 0]; } break;
      case 'tray': E.uArmL = [-0.55, 0, 0.05]; E.uArmR = [-0.55, 0, -0.05]; E.fArmL = [-1.0, 0, 0]; E.fArmR = [-1.0, 0, 0]; break;
      case 'carry': E.uArmL = [0, 0, 0.15]; E.uArmR = [0, 0, -0.15]; E.fArmL = [0, 0, 0]; E.fArmR = [0, 0, 0]; break;
      case 'sack': E.uArmR = [-2.7, 0, -0.35]; E.fArmR = [-1.6, 0, 0]; break;
      case 'patrol': if (E.uArmL) E.uArmL = [E.uArmL[0] * 0.7, E.uArmL[1], E.uArmL[2]]; break; // (the right hand keeps the spear upright)
      case 'shop':
        if (moving === 0 && n.wait > 0) { // at a stall: weighing things up, a gesture now and then
          const g = t % 4 > 3.2;
          E.uArmR = [g ? -0.8 : -0.1, 0, -0.1]; E.fArmR = [g ? -0.9 : -0.2, 0, 0]; E.head = [0.18, Math.sin(t * 0.7) * 0.3, 0];
        }
        break;
    }
    // the head turns to whom they mind (walk.js decides: n.look)
    v.head = lerp(v.head, n.look || 0, 1 - Math.exp(-(n.heed ? 5 : 3) * dt));
    const hv = E.head || [0, 0, 0];
    E.head = [hv[0] * (1 - Math.abs(v.head) * 0.5), hv[1] * (1 - Math.min(1, Math.abs(v.head) * 2)) + v.head, hv[2]];
    // every joint eases to its target
    const k = 1 - Math.exp(-14 * dt), holds = HOLDS.includes(job);
    for (const part of PARTS) {
      const j = v.joints[part]; if (!j) continue;
      if ((holds && part.includes('Arm')) || (job === 'patrol' && (part === 'uArmR' || part === 'fArmR'))) continue;
      const e = E[part] || [0, 0, 0];
      _q.setFromEuler(_e.set(e[0], e[1], e[2], 'XYZ'));
      j.quaternion.slerp(_q, k);
    }
    if (holds || job === 'patrol') this.hold(n, v, dt);
  }
  // town.gd _hold: things held in both hands. The axe swings on its own arc, the lute rests across the body, and each arm
  // reaches to it: the hands stay on the handle, on the strings and the neck, whatever the body does.
  hold(n, v, dt) {
    const J = v.joints, F = v.frames, root = v.root, vs = v.s;
    root.updateMatrixWorld(true);
    const rootW = root.matrixWorld, torsoW = J.torso.matrixWorld, toTorso = _m3.copy(torsoW).invert();
    // put a part where it should be in the person's own space (root-local transform `m`)
    const place = (part, m) => {
      const j = J[part]; if (!j) return null;
      const want = _m.multiplyMatrices(rootW, m), local = _m2.copy(j.parent.matrixWorld).invert().multiply(want);
      local.decompose(j.position, j.quaternion, _v2); j.scale.set(1, 1, 1);
      j.updateMatrixWorld(true);
      return j;
    };
    const at = (x, y, z) => new THREE.Vector3(x, y, z);
    if (n.job === 'chop') {
      if (!J.axe) return;
      const u = v.swing, sh = at(0, 0, 0).addVectors(F.uArmL.position, F.uArmR.position).multiplyScalar(0.5);
      const c = sh.applyMatrix4(torsoW).applyMatrix4(_m2.copy(rootW).invert());
      const a = rad(lerp(-48, 72, u)), b = rad(lerp(-32, 138, u)); // where the hands are round the shoulders; which way the handle points
      const m = new THREE.Matrix4().makeRotationAxis(X, -b).setPosition(c.x, c.y + Math.sin(a) * 0.41, c.z + Math.cos(a) * 0.41);
      const axe = place('axe', m);
      const w = axe.matrixWorld;
      this.reach(v, 'R', at(0, 0, 0).applyMatrix4(w).applyMatrix4(toTorso), at(-1, -0.35, 0));
      this.reach(v, 'L', at(0, 0, -7 * vs).applyMatrix4(w).applyMatrix4(toTorso), at(1, -0.35, 0));
    } else if (n.job === 'hammer') {
      // the tongs hold the iron on the anvil, the hammer comes down on it
      if (!J.hammer || !J.tongs) return;
      const u = v.swing, b = rad(lerp(-4, 104, u)), p = at(-0.1, 1.0, 0.31).lerp(at(-0.27, 1.5, 0.2), u);
      const m = new THREE.Matrix4().makeRotationAxis(Y, -0.12).multiply(_m.makeRotationAxis(X, -b)).setPosition(p);
      const ham = place('hammer', m);
      this.reach(v, 'R', at(0, 0, 0).applyMatrix4(ham.matrixWorld).applyMatrix4(toTorso), at(-0.9, -0.6, -0.3));
      const grip = at(0.31, 1.0, 0.36), jaw = at(0.17, 0.9, 0.62);
      const mt = new THREE.Matrix4().lookAt(at(0, 0, 0), _v.subVectors(grip, jaw), Y).setPosition(grip); // (her Basis.looking_at: -z toward it)
      const tg = place('tongs', mt);
      this.reach(v, 'L', at(0, 0, 0).applyMatrix4(tg.matrixWorld).applyMatrix4(toTorso), at(0.8, -0.7, -0.3));
    } else if (n.job === 'sweep') {
      // both hands on the broom, its foot swinging across the flags before her
      if (!J.broom) return;
      const k = Math.sin(n.t * 2.6);
      const foot = at(k * 0.3, 0.01 + Math.max(0, Math.cos(n.t * 2.6)) * 0.03, 0.52 - Math.abs(k) * 0.06);
      const up = at(-0.1 + k * 0.05, 1.35, 0.1).sub(foot).normalize(), side = at(0, 0, 0).crossVectors(up, Z).normalize(), fwd = at(0, 0, 0).crossVectors(side, up);
      const m = new THREE.Matrix4().makeBasis(side, up, fwd).setPosition(foot);
      const br = place('broom', m);
      this.reach(v, 'R', at(0, 47 * vs, 0).applyMatrix4(br.matrixWorld).applyMatrix4(toTorso), at(-1, -0.5, -0.3));
      this.reach(v, 'L', at(0, 36 * vs, 0).applyMatrix4(br.matrixWorld).applyMatrix4(toTorso), at(1, -0.5, -0.3));
    } else if (n.job === 'patrol') {
      // upright at his side, a forearm's reach before him: carried clear of the ground with each stride, grounded when he stands
      if (!J.spear) return;
      v.carry = lerp(v.carry, n.moving > 0 ? 1 : 0, 1 - Math.exp(-6 * dt));
      const side = F.uArmR.position.x - 2.5 * vs, bob = v.carry * (0.07 + Math.abs(Math.cos(n.phase)) * 0.02), tilt = v.carry * 0.07 + (1 - v.carry) * 0.02;
      const m = new THREE.Matrix4().makeRotationAxis(X, tilt).multiply(_m.makeRotationAxis(Z, 0.02)).setPosition(side, 44 * vs + bob, 0.15);
      const sp = place('spear', m);
      this.reach(v, 'R', at(0, 0, 0).applyMatrix4(sp.matrixWorld).applyMatrix4(toTorso), at(-0.35, -1, -0.5));
    } else {
      // the lute: the left hand on the neck at the chord's fret, the right strumming over its body
      const lute = J.lute; if (!lute) return;
      _q.setFromAxisAngle(X, -0.12); lute.quaternion.setFromAxisAngle(Z, -1.08 + Math.sin(n.t * 1.1) * 0.03).premultiply(_q);
      lute.updateMatrixWorld(true);
      const chord = [15, 12, 17, 13.5][Math.floor(n.t / 1.7) % 4];
      v.fret = lerp(v.fret ?? chord, chord, 0.15);
      if (J.frets) { J.frets.position.set(0, v.fret * vs, 0); J.frets.updateMatrixWorld(true); }
      const toLute = new THREE.Matrix4().multiplyMatrices(toTorso, lute.matrixWorld);
      this.reach(v, 'L', at(1.0 * vs, v.fret * vs, -1.4 * vs).applyMatrix4(toLute), at(0.6, -1, 0.1)); // the palm behind the neck
      this.reach(v, 'R', at(Math.sin(n.t * 10) * 1.6 * vs, -2.0 * vs, 5.2 * vs).applyMatrix4(toLute), at(-0.55, 0.15, 1.0)); // over the body, clear of its face
    }
  }
  // town.gd _reach: bend one arm so its fist comes to a point (in the torso's space), the elbow out toward `pole`
  reach(v, side, tgt, pole) {
    const a = v.info.ua, b = v.info.fa, sh = v.frames['uArm' + side].position;
    const d = _v.subVectors(tgt, sh), l = clampf(d.length(), Math.abs(a - b) + 0.01, a + b - 0.004);
    const bend = Math.PI - Math.acos(clampf((a * a + b * b - l * l) / (2 * a * b), -1, 1));
    const u1 = new THREE.Vector3(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize();
    const e = new THREE.Vector3(0, -a, 0), p1 = e.clone().sub(u1.clone().multiplyScalar(e.dot(u1))).normalize();
    const u2 = d.clone().normalize(), p2 = pole.clone().sub(u2.clone().multiplyScalar(pole.dot(u2))).normalize();
    const B1 = new THREE.Matrix4().makeBasis(u1, p1, new THREE.Vector3().crossVectors(u1, p1));
    const B2 = new THREE.Matrix4().makeBasis(u2, p2, new THREE.Vector3().crossVectors(u2, p2));
    B2.multiply(B1.transpose());
    v.joints['uArm' + side].quaternion.setFromRotationMatrix(B2);
    v.joints['fArm' + side].quaternion.setFromAxisAngle(X, -bend);
  }
  dispose() {
    for (const v of this.views) if (v) dropBubble(v);
    this.parent.remove(this.group);
  }
}

// ------------------------------------------------------------------------------------------ the hens
/** The hens in a stage (its pieces named hen_0, hen_1, ...), as TTHens list them: where they start. */
export function hensOf(stage) {
  const out = [];
  for (let i = 0; stage.named['hen_' + i]; i++) { const g = stage.named['hen_' + i]; out.push([g.position.x, g.position.z, g.rotation.y]); }
  return out;
}
/** Put the hens' pieces where TTHens has them: a hop as they run, a dip of the head as they peck. */
export function poseHens(stage, hens) {
  hens.list.forEach((h, i) => {
    const g = stage.named['hen_' + i]; if (!g) return;
    g.position.set(h.x, h.y, h.z);
    g.rotation.set(h.pitch, h.yaw, 0, 'YXZ');
  });
}
