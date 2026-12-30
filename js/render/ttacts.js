// Trap Trick's own way of moving, from her own game (Mikale4/trap-trick, js/anim.js, and the bow and the hat from
// godot/scripts/trap_trick.gd), laid over this game's animation of her own model (render/models.js trapTrickOwn):
//  - her idle: her hips swaying, her weight on one leg, her head tilted, her arms a little out from her sides, and
//    every so often a fidget of her own (a look round, her hat set straight, a rock on her heels, a twirl of her
//    umbrella on her shoulder);
//  - her umbrella, the jointed one from her game (render/ttprops.js), held in her fist her way (like a cane, closed;
//    over her shoulder, over her head or in front of her, open), opened and closed on its hinges, twirled;
//  - her actions, each exactly as in her game: wave, point, curtsy, spin, peace sign, hat tip, the bow with her hat
//    swept off, look around, hat fix, heel rock, lazy twirl, umbrella twirl, en garde, the card fan; her hat off and
//    on in a puff of cards; sitting with her legs swinging;
//  - and this game's own few for her scenes (her being caught watched, her vanishing and arriving, a snap of her
//    fingers, a card offered, a "ta-da").
// Nothing here is a menu of emotes: the game plays these when she is idle, when she talks (game/dialogue.js), in her
// scenes (game/ttscenes.js) and in a fight (her flourish when it is won).
import * as THREE from '../../vendor/three/three.module.min.js';
import { TRAPTRICK } from './traptrick.js';
import { ttFx, sceneOf, cardMesh, SUITS } from './ttprops.js';

const T = TRAPTRICK, S = T.S, J0 = T.J, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const qE = (x, y, z, out) => (out || new THREE.Quaternion()).setFromEuler(_e.set(x || 0, y || 0, z || 0, 'XYZ'));
const env = (t, dur, fi, fo) => smooth(Math.min(t / fi, (dur - t) / fo, 1));
const basisQ = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z));

export const DRIVEN = ['hips', 'spine', 'chest', 'neck', 'head', 'hat', 'uArmL', 'fArmL', 'handL', 'uArmR', 'fArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
// the joints this game's animation never turns (they are hers alone, set back to rest every frame before she poses them)
const UNDRIVEN = ['hips', 'chest', 'neck', 'hat', 'handL', 'handR', 'footL', 'footR'];
// which axes this game sets on the joints it does turn (render/models.js animate)
const KEEP = [['thighL', 1, 0, 1], ['thighR', 1, 0, 1], ['uArmL', 1, 0, 1], ['uArmR', 1, 0, 1], ['spine', 1, 1, 0], ['head', 1, 1, 0], ['shinL', 1, 0, 0], ['shinR', 1, 0, 0], ['fArmL', 1, 0, 0], ['fArmR', 1, 0, 0]];
const SH = { L: V3(8, J0.shoulder - J0.chest, 0), R: V3(-8, J0.shoulder - J0.chest, 0) };
const UPPER = J0.shoulder - J0.elbow, FORE = J0.elbow - J0.wrist, GRIP = 2;

/* side 'L'|'R'; g: where the fist closes (chest space, voxels); d: which way the item (and the thumb side of the fist)
   points; f: roughly where the fingers point. Local rotations for uArm, fArm, hand. (Her game's, unchanged.) */
export function solveArm(side, g, d, f, pole) {
  const sx = side === 'L' ? 1 : -1;
  const zH = d.clone().normalize();
  const yH = f.clone().multiplyScalar(-1); yH.sub(_v.copy(zH).multiplyScalar(yH.dot(zH)));
  if (yH.lengthSq() < 1e-6) yH.set(0, 1, 0).sub(_v.copy(zH).multiplyScalar(zH.y));
  yH.normalize();
  const xH = new THREE.Vector3().crossVectors(yH, zH);
  const Qh = basisQ(xH, yH, zH);
  const W = g.clone().sub(_v.set(0, -GRIP, 0).applyQuaternion(Qh));
  const Sh = SH[side], D = W.clone().sub(Sh);
  const d0 = clamp(D.length(), 2, UPPER + FORE - 0.05), u = D.normalize();
  const P = pole ? pole.clone() : V3(sx * 0.55, -0.35, -0.75);
  const v = P.sub(_v.copy(u).multiplyScalar(P.dot(u)));
  if (v.lengthSq() < 1e-6) v.set(0, 0, -1); v.normalize();
  const cA = clamp((UPPER * UPPER + d0 * d0 - FORE * FORE) / (2 * UPPER * d0), -1, 1), sA = Math.sqrt(1 - cA * cA);
  const E = Sh.clone().addScaledVector(u, UPPER * cA).addScaledVector(v, UPPER * sA);
  const Wc = Sh.clone().addScaledVector(u, d0);
  const down = E.clone().sub(Sh).normalize(), fa = Wc.sub(E).normalize();
  let zU = fa.clone().addScaledVector(down, -fa.dot(down));
  if (zU.lengthSq() < 1e-5) zU = V3(0, 0, 1).addScaledVector(down, -down.z);
  zU.normalize();
  const yU = down.clone().multiplyScalar(-1), xU = new THREE.Vector3().crossVectors(yU, zU);
  const qU = basisQ(xU, yU, zU);
  const beta = Math.acos(clamp(fa.dot(down), -1, 1));
  const qF = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -beta);
  const qH = qU.clone().multiply(qF).invert().multiply(Qh);
  return { uArm: qU, fArm: qF, hand: qH };
}
const mir = (side, x, y, z) => V3(side === 'L' ? x : -x, y, z);

// the chest-space transform {p (voxels), q} of an object's world matrix, and back
function toChest(c, M) { _m2.copy(c.J.chest.matrixWorld).invert().multiply(M); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); _m2.decompose(p, q, s); return { p: p.divideScalar(S), q }; }
function lerpX(A, B, k) { return { p: A.p.clone().lerp(B.p, k), q: A.q.clone().slerp(B.q, k) }; }
const xform = (X, v) => v.clone().applyQuaternion(X.q).add(X.p);

/* =========================================================== actions == */
// Each runs every frame it is on: O.e[joint] = [x, y, z] (Euler), O.ik[side] = {g, d, f, pole}, O.hands[side], O.face,
// O.spin (her whole turn), O.lift (voxels up), O.hips (voxels up), O.hat (her hat lifted, voxels). c is her state.
export const ACTIONS = {
  // a real wave: the elbow out at her side, the forearm swinging about it, the hand trailing a little
  wave: {
    dur: 2.2, fi: 0.25, fo: 0.3, run(c, t, O) {
      const s = c.freeSide(), sx = s === 'L' ? 1 : -1;
      const w = 12.5, ph = Math.max(0, t - 0.2) * w, ramp = Math.min(1, t / 0.35);
      const a = 0.42 * Math.sin(ph) * ramp, b = a + 0.2 * Math.sin(ph - 1.2) * ramp;
      const Sh = SH[s], E = Sh.clone().add(V3(sx * 0.6, -0.65, 0.45).normalize().multiplyScalar(UPPER));
      const fore = V3(sx * Math.sin(a), Math.cos(a), 0.12).normalize();
      const W = E.clone().addScaledVector(fore, FORE);
      const f = V3(sx * Math.sin(b), Math.cos(b), 0.12).normalize(), d = V3(-sx * Math.cos(b), Math.sin(b), 0);
      O.ik[s] = { g: W.clone().addScaledVector(f, GRIP), d, f, pole: E.clone().sub(Sh.clone().add(W).multiplyScalar(0.5)) };
      O.hands[s] = 'open'; O.face = 'smile';
      O.e.head = [-0.03, sx * 0.12, sx * 0.16]; O.e.chest = [0, sx * 0.08, -sx * 0.04];
    },
  },
  point: {
    dur: 1.8, run(c, t, O) {
      const s = 'R', sx = -1, o = 'L', thrust = Math.min(1, t / 0.25);
      O.ik[s] = { g: mir(s, 8, 4.5, 10 + thrust * 7), d: V3(0, 1, 0), f: V3(0, -0.1, 1), pole: V3(sx, -0.5, -0.5) };
      O.hands[s] = 'point';
      if (c.holdW[o] < 0.5) { O.ik[o] = { g: mir(o, 7.5, -5, 1.5), d: V3(0, 1, -0.4), f: V3(-1, -0.4, 0), pole: V3(1, 0.2, -0.6) }; O.hands[o] = 'relax'; }
      O.e.chest = [0, sx * 0.25, 0]; O.e.head = [0.02, -sx * 0.15, -sx * 0.1];
      O.face = 'smug';
    },
  },
  curtsy: {
    dur: 2.3, lock: true, run(c, t, O, dur) {
      const k = Math.sin(clamp((t - 0.25) / (dur - 0.6), 0, 1) * Math.PI);
      for (const s of ['L', 'R']) if (c.holdW[s] < 0.5) { O.ik[s] = { g: mir(s, 13.5, -10 + k * 3, 4.5), d: V3(0, 0.3, 1), f: V3(0, -1, 0.2), pole: V3(s === 'L' ? 1 : -1, -0.2, -0.6) }; O.hands[s] = 'grip'; }
      O.e.thighR = [0.35 * k, 0.2 * k, 0.15 * k]; O.e.shinR = [0.9 * k, 0, 0]; O.e.footR = [0.3 * k, 0, 0];
      O.e.thighL = [-0.3 * k, 0, 0]; O.e.shinL = [0.75 * k, 0, 0]; O.e.footL = [-0.45 * k, 0, 0];
      O.e.spine = [0.18 * k, 0, 0]; O.e.chest = [0.08 * k, 0, 0]; O.e.head = [0.3 * k, 0, 0.1 * k];
      O.face = k > 0.3 ? 'happy' : 'smile';
      c.panelLift = (p) => (Math.abs(p.dx) > 0.6 ? 0.45 * k : 0);
    },
    end(c) { c.panelLift = null; },
  },
  spin: {
    dur: 1.25, lock: true, fi: 0.1, fo: 0.15, run(c, t, O, dur) {
      const k = smooth(clamp((t - 0.08) / (dur - 0.2), 0, 1));
      O.spin = k * TAU;
      const up = Math.sin(clamp(t / dur, 0, 1) * Math.PI);
      if (c.holdW.L < 0.5) { O.e.uArmL = [-0.2, 0, 1.2 * up + 0.4]; O.e.fArmL = [-0.3, 0, 0]; O.hands.L = 'open'; }
      if (c.holdW.R < 0.5) { O.e.uArmR = [-0.2, 0, -1.2 * up - 0.4]; O.e.fArmR = [-0.3, 0, 0]; O.hands.R = 'open'; }
      O.e.footL = [0.5 * up, 0, 0]; O.e.footR = [0.5 * up, 0, 0];
      O.e.thighR = [0.1, 0, -0.1 * up]; O.e.shinR = [0.6 * up, 0, 0];
      O.e.head = [-0.08 * up, 0, 0.12]; O.lift = 2.2 * up;
      O.face = 'happy';
      const U = c.U; if (U.open > 0.5) U.spinV = Math.max(U.spinV, 9);
    },
  },
  peace: {
    dur: 2.4, lock: true, run(c, t, O) {
      const s = c.holdW.R > 0.5 ? 'L' : 'R', sx = s === 'L' ? 1 : -1, o = s === 'L' ? 'R' : 'L';
      O.ik[s] = { g: mir(s, 6.5, 13, 9), d: V3(-sx * 0.4, 0.1, 1), f: V3(0, 1, 0.1), pole: V3(sx, -0.8, 0) };
      O.hands[s] = 'peace';
      if (c.holdW[o] < 0.5) O.ik[o] = { g: mir(o, 8, -5, 1.5), d: V3(0, 1, -0.4), f: V3(o === 'L' ? -1 : 1, -0.4, 0), pole: V3(o === 'L' ? 1 : -1, 0.2, -0.6) };
      const kick = smooth(clamp((t - 0.1) / 0.3, 0, 1)), leg = s === 'R' ? 'L' : 'R';
      O.e['thigh' + leg] = [0.35 * kick, 0, 0]; O.e['shin' + leg] = [1.4 * kick, 0, 0]; O.e['foot' + leg] = [0.5 * kick, 0, 0];
      O.e.spine = [0.04, 0, sx * 0.08]; O.e.head = [0.02, -sx * 0.1, sx * 0.22];
      O.face = 'wink';
    },
  },
  hatTip: {
    dur: 1.5, run(c, t, O, dur) {
      if (!c.hatOn) return ACTIONS.hatBow.run(c, t * 3.6 / 1.5, O, 3.6);
      const s = c.holdW.L > 0.5 && c.holdW.R < 0.5 ? 'R' : 'L', sx = s === 'L' ? 1 : -1;
      const k = Math.sin(clamp(t / dur, 0, 1) * Math.PI);
      O.e.spine = [0.1 * k, 0, 0]; O.e.neck = [0.08 * k, 0, 0]; O.e.head = [0.26 * k, 0, -sx * 0.22 * k];
      O.e.hat = [0.1 * k, 0, sx * 0.06 * k]; O.hat = 1.3 * k;
      const wp = c.J.hat.localToWorld(V3(sx * 5.9 * S, 0.9 * S, 7.0 * S));
      O.ik[s] = { g: c.J.chest.worldToLocal(wp).divideScalar(S), d: V3(-sx, 0.1, 0.2), f: V3(0, 0.3, 1), pole: V3(sx * 0.7, -0.35, 0.8) };
      O.hands[s] = 'grip';
      O.face = 'smug';
    },
  },
  // the bow: her hat lifted off, swept out low in front of her crown down, her other hand on her heart; and back on.
  // Bare-headed, one arm sweeps out to the side, palm up. (Her Godot game's.)
  hatBow: {
    dur: 3.6, lock: true, fi: 0.3, fo: 0.35, run(c, t, O, dur) {
      const s = c.holdW.L > 0.5 && c.holdW.R < 0.5 ? 'R' : 'L', o = s === 'L' ? 'R' : 'L', sx = s === 'L' ? 1 : -1, p = t / dur;
      if (!c.hatOn) {
        const bb = smooth((p - 0.08) / 0.25) * (1 - smooth((p - 0.72) / 0.2));
        O.e.spine = [0.22 * bb, 0, 0]; O.e.chest = [0.14 * bb, 0, 0]; O.e.neck = [0.06 * bb, 0, 0]; O.e.head = [0.3 * bb, 0, 0];
        if (c.holdW[s] < 0.5) { O.ik[s] = { g: V3(sx * 13.5, -8.5, 2.5).lerp(V3(sx * 19, 0.5, -3.5), bb), d: V3(0, 0.3, 1), f: V3(sx, 0, 0), pole: V3(sx * 0.3, -0.6, -0.6) }; O.hands[s] = 'open'; }
        if (c.holdW[o] < 0.5) { O.ik[o] = { g: V3(-sx * 13.5, -8.5, 2.5).lerp(V3(sx * 1.5, 2.5, 7), bb), d: V3(0, 1, 0.3), f: V3(sx, 0, -0.3), pole: V3(-sx, -0.6, -0.4) }; O.hands[o] = 'open'; }
        O.face = bb > 0.5 ? 'happy' : 'smile';
        return;
      }
      const GRIP_L = V3(sx * 5.9, 0.9, 7.0);
      const H0 = c.hatHome();                                  // the hat on her head (chest space)
      const H1 = { p: H0.p.clone().add(V3(sx * 1.5, 3.5, 2.0)), q: H0.q.clone() };
      const G2 = V3(sx * 11, -0.5, 12);
      const cdir = V3(sx * 0.3, -0.85, 0.45).normalize();
      let A = SH[s].clone().sub(G2); A = A.sub(cdir.clone().multiplyScalar(A.dot(cdir))).normalize();
      const Pv = cdir.clone().cross(A);
      const gd = V3(GRIP_L.x, 0, GRIP_L.z).normalize();
      const X = A.clone().multiplyScalar(gd.x).addScaledVector(Pv, gd.z), Z = A.clone().multiplyScalar(gd.z).addScaledVector(Pv, -gd.x);
      const q2 = basisQ(X, cdir, Z);
      const H2 = { p: G2.clone().sub(GRIP_L.clone().applyQuaternion(q2)), q: q2 };
      const s1 = smooth((p - 0.14) / 0.12), s2 = smooth((p - 0.26) / 0.18), r2 = smooth((p - 0.7) / 0.14), r1 = smooth((p - 0.84) / 0.1);
      const Tt = lerpX(lerpX(lerpX(lerpX(H0, H1, s1), H2, s2), H1, r2), H0, r1);
      c.hatPose = Tt; c.hatHoldTgt = 1;
      if (p > 0.22 && p < 0.84) c.crownTgt = 1;
      const tangent = V3(gd.z, 0, -gd.x);
      const pole = V3(sx * 0.7, -0.35, 0.8).lerp(V3(sx, -0.45, -0.2), s2 * (1 - r2));
      O.ik[s] = { g: xform(Tt, GRIP_L), d: tangent.clone().negate().applyQuaternion(Tt.q), f: gd.clone().negate().applyQuaternion(Tt.q), pole };
      O.hands[s] = 'grip';
      const b = s2 * (1 - r2), near = 1 - b;
      O.e.spine = [0.22 * b + 0.06 * near, 0, 0]; O.e.chest = [0.14 * b, 0, 0]; O.e.neck = [0.06 * b + 0.06 * near, 0, 0]; O.e.head = [0.3 * b + 0.22 * near, 0, -sx * 0.2 * near];
      if (c.holdW[o] < 0.5) { O.ik[o] = { g: V3(-sx * 13.5, -8.5, 2.5).lerp(V3(sx * 1.5, 2.5, 7), b), d: V3(0, 1, 0.3), f: V3(sx, 0, -0.3), pole: V3(-sx, -0.6, -0.4) }; O.hands[o] = 'open'; }
      O.face = b > 0.5 ? 'happy' : 'smug';
    },
  },
  lookAround: {
    dur: 3.2, run(c, t, O, dur) {
      const p = t / dur;
      O.e.head = [0.02, Math.sin(p * TAU) * 0.6, Math.sin(p * TAU) * 0.08 + 0.05];
      O.e.chest = [0, Math.sin(p * TAU) * 0.12, 0];
      O.face = p > 0.35 && p < 0.6 ? 'surprised' : null;
    },
  },
  hatFix: {
    dur: 1.6, run(c, t, O, dur) {
      if (!c.hatOn) return;
      const s = c.holdW.L > 0.5 ? 'R' : 'L'; if (c.holdW[s] > 0.5) return;
      const sx = s === 'L' ? 1 : -1, k = Math.sin(clamp(t / dur, 0, 1) * Math.PI);
      const wp = c.J.hat.localToWorld(V3(sx * 5.9 * S, 0.9 * S, (7.0 + Math.sin(t * 8) * 0.8) * S));
      O.ik[s] = { g: c.J.chest.worldToLocal(wp).divideScalar(S), d: V3(-sx, 0.3, 0), f: V3(0, 1, 0.3), pole: V3(sx * 0.7, -0.35, 0.8) };
      O.hands[s] = 'grip';
      O.e.hat = [0, 0, sx * 0.12 * k + Math.sin(t * 8) * 0.04 * k]; O.e.head = [-0.06 * k, 0, -sx * 0.1 * k]; O.hat = 1.0 * k;
      O.face = 'smile';
    },
  },
  heelRock: {
    dur: 2.6, run(c, t, O) {
      const r = Math.sin(t * 4.8);
      O.e.footL = [Math.max(0, r) * 0.45 - Math.max(0, -r) * 0.25, 0, 0]; O.e.footR = [Math.max(0, r) * 0.45 - Math.max(0, -r) * 0.25, 0, 0];
      if (c.holdW.L < 0.5) { O.ik.L = { g: V3(3, -9, -6), d: V3(0, 0, -1), f: V3(-1, 0, 0) }; O.hands.L = 'relax'; }
      if (c.holdW.R < 0.5) { O.ik.R = { g: V3(-3, -9, -6), d: V3(0, 0, -1), f: V3(1, 0, 0) }; O.hands.R = 'relax'; }
      O.e.head = [0, 0, Math.sin(t * 2.4) * 0.1]; O.face = 'smile';
      O.hips = Math.max(0, r) * 1.3;
    },
  },
  lazyTwirl: { dur: 3.0, run(c, t, O) { c.U.spinV = Math.max(c.U.spinV, 4); O.e.head = [0, 0.2, 0.15]; O.face = 'smile'; } },
  umbrellaTwirl: {
    dur: 2.6, lock: true, start(c) { c.U.openT = 1; }, run(c, t, O) {
      const U = c.U; U.spinV = 14;
      const sw = Math.sin(t * 5);
      O.e.hips = [0, sw * 0.15, sw * 0.06]; O.e.spine = [0, -sw * 0.1, -sw * 0.08]; O.e.head = [0, sw * 0.2, 0.15 * sw];
      const o = U.side === 'R' ? 'L' : 'R';
      if (c.holdW[o] < 0.5) { O.e['uArm' + o] = [-0.3, 0, (o === 'L' ? 1 : -1) * (0.9 + sw * 0.2)]; O.e['fArm' + o] = [-0.5, 0, 0]; O.hands[o] = 'open'; }
      O.e.footL = [0.25 * Math.max(0, sw), 0, 0]; O.e.footR = [0.25 * Math.max(0, -sw), 0, 0];
      O.face = 'happy';
    },
    end(c) { if (c.keepOpen !== true) c.U.openT = 0; },
  },
  enGarde: {
    dur: 2.2, lock: true, fi: 0.12, start(c) { c.U.openT = 0; }, run(c, t, O) {
      const U = c.U, s = U.side, sx = s === 'L' ? 1 : -1, o = s === 'L' ? 'R' : 'L';
      const thr = t > 0.5 && t < 1.5 ? Math.max(0, Math.sin((t - 0.5) * Math.PI * 4)) : 0;
      O.ik[s] = { g: mir(s, 6, 3, 11 + thr * 6), d: V3(0, 0.08, 1), f: V3(-sx, 0, 0), pole: V3(sx, -0.6, -0.3) };
      if (c.holdW[o] < 0.5) { O.ik[o] = { g: mir(o, 9, 16, -6), d: V3(0, 1, 0), f: V3(0, 1, -0.3), pole: V3(o === 'L' ? 1 : -1, -0.2, 0.3) }; O.hands[o] = 'open'; }
      const lg = s, bk = o;
      O.e['thigh' + lg] = [-0.55 - thr * 0.15, 0, 0]; O.e['shin' + lg] = [0.6 + thr * 0.15, 0, 0]; O.e['foot' + lg] = [-0.05, 0, 0];
      O.e['thigh' + bk] = [0.35, 0, 0]; O.e['shin' + bk] = [0.25, 0, 0]; O.e['foot' + bk] = [0, 0, 0];
      O.e.hips = [0, sx * 0.5, 0]; O.e.spine = [0.05, sx * 0.3, 0]; O.e.chest = [0, sx * 0.25, 0]; O.e.head = [0, -sx * 0.95, 0];
      O.face = t > 0.5 && t < 1.6 ? 'pout' : 'smug';
    },
  },
  // the card fan: five cards spread from her right fist, then flicked away
  cardFan: {
    dur: 2.4, lock: true, start(c) { c.fanEnd(false); c.fanDone = false; }, run(c, t, O, dur) {
      O.ik.R = { g: V3(-7, 9 + Math.min(1, t * 2) * 2, 11), d: V3(0.3, 0.2, 1), f: V3(0, 1, 0.2), pole: V3(-1, -0.6, -0.2) };
      O.hands.R = 'grip';
      if (c.holdW.L < 0.5) O.ik.L = { g: V3(7.5, -5, 1.5), d: V3(0, 1, -0.4), f: V3(-1, -0.4, 0), pole: V3(1, 0.2, -0.6) };
      O.e.head = [0.05, 0.12, -0.15]; O.face = t < 1.6 ? 'smug' : 'wink';
      c.fan(t, dur);
    },
    end(c) { c.fanEnd(false); },
  },
  // ---- this game's own, for her scenes
  // caught: she freezes, turns her head to whoever is looking (c.lookYaw, her own yaw to them), and then smirks
  notice: {
    dur: 2.0, fi: 0.08, run(c, t, O) {
      const k = smooth((t - 0.25) / 0.35), yaw = clamp(c.lookYaw || 0, -1.3, 1.3);
      O.e.head = [-0.05 * k, yaw * 0.7 * k, 0.05]; O.e.neck = [0, yaw * 0.25 * k, 0]; O.e.chest = [0, yaw * 0.2 * k, 0];
      O.e.spine = [-0.04 * (1 - k), 0, 0];
      if (c.holdW.R < 0.5 && t < 0.9) { O.e.uArmR = [-0.25, 0, -0.55]; O.e.fArmR = [-0.9, 0, 0]; O.hands.R = 'open'; }
      O.face = t < 0.25 ? null : t < 1.05 ? 'surprised' : 'smug';
      O.hips = -0.6 * Math.sin(clamp(t / 0.3, 0, 1) * Math.PI);
    },
  },
  // her going: up on her toes, a half turn, arms in; the caller puts the card whirl round her and hides her at the end
  vanish: {
    dur: 0.75, lock: true, fi: 0.06, fo: 0.05, run(c, t, O, dur) {
      const k = smooth(t / dur);
      O.spin = k * Math.PI * 1.5; O.lift = 2.5 * k;
      if (c.holdW.R < 0.5) { O.e.uArmR = [-0.1, 0, -0.15]; O.e.fArmR = [-1.4, 0, 0]; }
      O.e.footL = [0.6 * k, 0, 0]; O.e.footR = [0.6 * k, 0, 0];
      O.face = 'wink';
    },
  },
  // her arrival: dropped in on bent knees, then up, both arms out: here she is
  appear: {
    dur: 1.6, lock: true, fi: 0.02, fo: 0.3, run(c, t, O) {
      const land = 1 - smooth(t / 0.45), up = smooth((t - 0.3) / 0.5) * (1 - smooth((t - 1.15) / 0.4));
      O.e.thighL = [-0.6 * land, 0, 0]; O.e.shinL = [1.1 * land, 0, 0]; O.e.footL = [-0.5 * land, 0, 0];
      O.e.thighR = [-0.55 * land, 0, 0]; O.e.shinR = [1.05 * land, 0, 0]; O.e.footR = [-0.5 * land, 0, 0];
      O.e.spine = [0.2 * land - 0.06 * up, 0, 0]; O.e.head = [-0.1 * up, 0, 0.08 * up];
      if (c.holdW.R < 0.5) { O.e.uArmR = [-0.4 * up, 0, -0.3 - 1.0 * up]; O.e.fArmR = [-0.25, 0, 0]; O.hands.R = up > 0.3 ? 'open' : null; }
      if (c.holdW.L < 0.5) { O.e.uArmL = [-0.4 * up, 0, 0.3 + 1.0 * up]; O.e.fArmL = [-0.25, 0, 0]; O.hands.L = up > 0.3 ? 'open' : null; }
      O.hips = -9 * land;
      O.face = t < 0.35 ? 'blink' : 'happy';
    },
  },
  // a snap of her fingers by her cheek (something happens on the snap, at 0.45 s)
  snap: {
    dur: 1.1, run(c, t, O) {
      const flick = t > 0.42 && t < 0.6 ? 1 : 0;
      O.ik.R = { g: V3(-9, 10 + flick, 8), d: V3(0.2, 0.3, 1), f: V3(0, 1, 0.2), pole: V3(-1, -0.6, -0.3) };
      O.hands.R = flick ? 'open' : 'grip';
      O.e.head = [0.02, -0.15, -0.12]; O.face = t > 0.45 ? 'wink' : 'smug';
    },
  },
  // a card held out to you between two fingers, palm up
  offer: {
    dur: 2.2, run(c, t, O) {
      const k = smooth(t / 0.4);
      O.ik.R = { g: V3(-5, 2 + k * 3, 8 + k * 6), d: V3(0, 0.2, 1), f: V3(0.2, 0.9, 0.3), pole: V3(-1, -0.6, -0.4) };
      O.hands.R = 'peace';
      O.e.chest = [0.05, 0.15, 0]; O.e.head = [0.12, 0, -0.1];
      O.face = 'smile';
    },
  },
  // ta-da: both arms flung up and out, a little hop
  tada: {
    dur: 1.6, lock: true, run(c, t, O) {
      const up = smooth(t / 0.25) * (1 - smooth((t - 1.2) / 0.35));
      if (c.holdW.R < 0.5) { O.e.uArmR = [-0.6 * up, 0, -0.4 - 1.5 * up]; O.e.fArmR = [-0.2, 0, 0]; O.hands.R = 'open'; }
      if (c.holdW.L < 0.5) { O.e.uArmL = [-0.6 * up, 0, 0.4 + 1.5 * up]; O.e.fArmL = [-0.2, 0, 0]; O.hands.L = 'open'; }
      O.e.head = [-0.15 * up, 0, 0.1 * up]; O.e.spine = [-0.08 * up, 0, 0];
      O.lift = 1.5 * Math.sin(clamp(t / 0.5, 0, 1) * Math.PI);
      O.face = 'happy';
    },
  },
  // a parasol on her shoulder for a while, turned idly (an idle of hers, when her umbrella would otherwise stay shut)
  parasol: {
    dur: 6.5, start(c) { c.U.openT = 1; c.U.tilt = 0; }, run(c, t, O) { c.U.spinV = Math.max(c.U.spinV, 3.5); O.e.head = [0, 0.2, 0.15]; O.face = 'smile'; },
    end(c) { if (!c.keepOpen) c.U.openT = 0; },
  },
};

/* ============================================================== state == */
const IDLE_POOL = ['lookAround', 'hatFix', 'heelRock', 'lookAround', 'heelRock', 'hatFix', 'parasol'];
// her state on a model (made the first time it is wanted)
function stateOf(model) {
  const R = model.userData.rig, X = R?.tt;
  if (!X) return null;
  if (X.A) return X.A;
  const J = X.J, A = X.A = {
    model, R, J, F: X.F, t: 0, act: null, actT: 0, idleT: 3 + Math.random() * 4, idleW: 0, holdW: { L: 0, R: 0 }, faceBase: 'smug', actFace: null,
    hatOn: true, hatLift: 0, hatHold: 0, hatHoldTgt: 0, hatPose: null, crownTgt: 0, crown: 0, lift: 0, hipsCur: 0, panelLift: null, lookYaw: 0, keepOpen: false, sit: null, sitK: 0,
    tq: Object.fromEntries(DRIVEN.map((n) => [n, new THREE.Quaternion()])), queue: [],
  };
  A.freeSide = () => (A.holdW.L > 0.5 ? 'R' : 'L');
  // her umbrella, if she carries hers (render/models.js trapTrickOwn hung it in her left fist)
  A.U = { open: 0, openT: 0, spinV: 0, cspin: 0, tilt: 0, side: 'L', st: X.umb ? 'hold' : 'away', vis: 1 };
  A.hatHome = () => {
    // the hat as it sits on her head (its frame, the joint at rest), in chest space
    const fr = J.hat.parent; fr.updateMatrixWorld(true);
    return toChest(A, fr.matrixWorld);
  };
  A.handWorld = (side) => J['hand' + side].localToWorld(V3(0, -GRIP * S, 0));
  A.scene = () => sceneOf(model);
  A.fanCards = null;
  A.fan = (t, dur) => {
    const hand = X.F.handR;
    if (!A.fanCards && !A.fanDone && t > 0.25) {
      A.fanCards = [];
      for (let i = 0; i < 5; i++) { const m = cardOf(i); hand.add(m); A.fanCards.push(m); }
      ttFx.cardPuff(A.scene(), A.handWorld('R'), 5);
    }
    if (A.fanCards) {
      const open = Math.min(1, (t - 0.25) / 0.45);
      A.fanCards.forEach((m, i) => {
        const a = (i - 2) * 0.32 * open;
        m.position.set(0, -3 * S, 1.5 * S); m.rotation.set(0, 0, Math.PI); m.rotateZ(a); m.translateY(4 * S * open); m.translateZ(i * 0.004);
        m.scale.setScalar(Math.min(1, open * 1.5) / 1.1);
      });
      if (t > dur - 0.75) { A.fanEnd(true); A.fanDone = true; }
    }
  };
  A.fanEnd = (fling) => {
    if (!A.fanCards) return;
    const sc = A.scene();
    for (const m of A.fanCards) { const p = m.getWorldPosition(new THREE.Vector3()); m.parent?.remove(m); if (fling && sc) ttFx.cardPuff(sc, p, 1); }
    A.fanCards = null;
  };
  return A;
}
const cardOf = (i) => cardMesh(SUITS[i % 4]);

/* ========================================================= public API == */
// Play one of her actions on her model (o: { lookYaw, then(fn at the end) }). Returns false when the model is not hers.
export function ttPlay(model, name, o = {}) {
  const A = model && stateOf(model), D = ACTIONS[name];
  if (!A || !D) return false;
  if (A.act) { A.act.end?.(A); }
  if (o.lookYaw != null) A.lookYaw = o.lookYaw;
  A.act = { name, ...D, dur: o.dur || D.dur, then: o.then || null };
  A.actT = 0; A.idleT = 0;
  D.start?.(A);
  return true;
}
export const ttActing = (model) => !!stateOf(model)?.act;
export const ttActName = (model) => stateOf(model)?.act?.name || null;
// her face when nothing else says otherwise (smug, smile, happy, pout, surprised, wink)
export function ttFace(model, face) { const A = model && stateOf(model); if (A) A.faceBase = face || 'smug'; }
// her umbrella open (over her shoulder: tilt 0; overhead against the rain: 1; in front: 2) or shut
export function ttUmbrella(model, open, tilt = 0) { const A = model && stateOf(model); if (!A) return; A.U.openT = open ? 1 : 0; A.U.tilt = tilt; A.keepOpen = !!open; }
// her hat off or back on, in a puff of cards (her own key 2)
export function ttHat(model, on) {
  const A = model && stateOf(model); if (!A || A.hatOn === !!on) return;
  A.hatOn = !!on;
  model.updateMatrixWorld(true);
  ttFx.cardPuff(A.scene(), A.J.hat.getWorldPosition(new THREE.Vector3()).add(V3(0, 4 * S, 0)), 7);
}
// sitting on a ledge, her legs over the edge and swinging (h: the seat's height above her feet, m); null stands her up
export function ttSit(model, h) { const A = model && stateOf(model); if (A) A.sit = h == null ? null : { h }; }
// the world point of her right fist (where a card leaves her hand) and of her hat
export function ttHand(model, side = 'R') { const A = model && stateOf(model); if (!A) return null; model.updateMatrixWorld(true); return A.handWorld(side); }
export function ttHatPos(model) { const A = model && stateOf(model); if (!A) return null; model.updateMatrixWorld(true); return A.J.hat.getWorldPosition(new THREE.Vector3()); }

/* ============================================================== frame == */
// After this game's pose (render/models.js animate), every frame: her idle under it, her umbrella in her fist, her
// action on top, her hat, her face. act: this game's own action on the model (an attack, a cast), which wins.
export function ttUpdate(model, R, dt, state, act) {
  const A = stateOf(model); if (!A) return;
  const J = A.J, X = R.tt, U = A.U;
  dt = Math.min(dt, 1 / 20);
  A.t += dt;
  const t = A.t;
  const lying = state === 'dead' || state === 'sleep' || state === 'doze', moving = state === 'walk' || state === 'run';
  const calm = (state === 'idle' || state === 'talk') && !act;
  // a fight's win (this game's cheer) is a flourish of hers
  if (act && act.type === 'cheer' && !A.act && !A.cheered) { A.cheered = true; ttPlay(model, ['spin', 'peace', 'curtsy', 'hatTip'][Math.floor(Math.random() * 4)]); }
  if (!act) A.cheered = false;
  // the joints this game leaves alone start from rest, and the turns this game does not set on the rest are cleared
  // (it sets only some axes of each, so what she did last frame would otherwise stay in the others)
  for (const n of UNDRIVEN) J[n].quaternion.identity();
  J.hips.position.set(0, 0, 0);
  for (const [n, x, y, z] of KEEP) { const r = J[n].rotation; r.set(x ? r.x : 0, y ? r.y : 0, z ? r.z : 0); }
  // how much of her own idle is under this game's pose, and how firmly her left fist holds her umbrella her way
  A.idleW += ((calm && !A.sit ? 1 : 0) - A.idleW) * (1 - Math.exp(-6 * dt));
  const holdL = X.umb && U.st !== 'away' && !lying && state !== 'kneel' && state !== 'sit' && !A.sit && !(act && act.left) ? 1 : 0;
  A.holdW.L += (holdL - A.holdW.L) * (1 - Math.exp(-10 * dt));
  A.holdW.R = 0;
  A.sitK += ((A.sit ? 1 : 0) - A.sitK) * (1 - Math.exp(-5 * dt));
  // fidgets, now and then, while she stands about
  if (calm && !A.act && !A.sit) {
    A.idleT -= dt;
    if (A.idleT <= 0) { A.idleT = 7 + Math.random() * 6; const pool = U.open > 0.5 ? ['lazyTwirl', 'lazyTwirl', 'lookAround', 'heelRock'] : IDLE_POOL.filter((n) => n !== 'parasol' || X.umb); ttPlay(model, pool[Math.floor(Math.random() * pool.length)]); A.idleT = 7 + Math.random() * 6; }
  }

  /* her pose: E is what she would do on her own (her idle), w how much of it */
  const E = {}, set = (n, x, y, z) => { E[n] = [x || 0, y || 0, z || 0]; };
  const br = Math.sin(t * 2.1), sw = Math.sin(t * 0.7);
  set('hips', 0, sw * 0.04, sw * 0.035); set('spine', 0.02, -sw * 0.03, -sw * 0.02); set('chest', br * 0.018, 0, 0);
  set('neck'); set('head', -0.02, Math.sin(t * 0.37) * 0.08, 0.07 + Math.sin(t * 0.5) * 0.02); set('hat');
  set('uArmL', -0.08, 0, 0.4 + br * 0.015); set('fArmL', -0.55); set('handL', 0, 0.2, -0.15);
  set('uArmR', -0.08, 0, -0.4 - br * 0.015); set('fArmR', -0.55); set('handR', 0, -0.2, 0.15);
  set('thighL', 0.02, -0.08, 0.04 - sw * 0.035); set('shinL', 0.04); set('footL', -0.06, 0.08, sw * 0.035 - 0.04);
  set('thighR', -0.05, 0.08, -0.04 - sw * 0.035); set('shinR', 0.22); set('footR', -0.17, -0.08, sw * 0.035 + 0.04);
  // sitting on a ledge: her legs over it, swinging
  if (A.sitK > 0.001) {
    const k = smooth(A.sitK), sL = Math.sin(t * 2.2), sR = Math.sin(t * 2.2 + 1.3);
    const L = (n, x, y, z) => { const e = E[n]; e[0] = lerp(e[0], x, k); e[1] = lerp(e[1], y, k); e[2] = lerp(e[2], z, k); };
    L('hips', -0.05, 0, 0); L('spine', 0.06, 0, 0); L('chest', -0.03, 0, 0);
    L('thighL', -1.45, -0.08, 0.06); L('shinL', 1.25 + sL * 0.25, 0, 0); L('footL', 0.15, 0, 0);
    L('thighR', -1.45, 0.08, -0.06); L('shinR', 1.35 + sR * 0.25, 0, 0); L('footR', 0.15, 0, 0);
    L('uArmL', 0.25, 0, 0.55); L('fArmL', -0.35, 0, 0); L('uArmR', 0.25, 0, -0.55); L('fArmR', -0.35, 0, 0);
    L('head', 0.04, Math.sin(t * 0.4) * 0.15, 0.12);
  }
  const tq = A.tq, own = Math.max(A.idleW, A.sitK);
  for (const n of DRIVEN) {
    qE(E[n][0], E[n][1], E[n][2], tq[n]);
    // this game's pose (for its own joints) with hers over it as far as she is at ease
    J[n].quaternion.slerp(tq[n], n === 'handL' || n === 'handR' ? Math.max(own, 0.6) : own);
  }
  const hands = { L: null, R: null };
  /* her umbrella in her left fist, her way */
  if (A.holdW.L > 0.001 && X.umb) {
    const H = holdTarget(A, 'L', moving ? (state === 'run' ? 1 : 0.6) : 0, t), Q = solveArm('L', H.g, H.d, H.f);
    const hw = A.holdW.L;
    J.uArmL.quaternion.slerp(Q.uArm, hw); J.fArmL.quaternion.slerp(Q.fArm, hw); J.handL.quaternion.slerp(Q.hand, hw);
    if (hw > 0.5) hands.L = 'grip';
  }
  /* her action on top */
  let bodySpin = 0, bodyLift = 0, hipsExtra = 0, hatTgt = 0;
  A.actFace = null; A.hatHoldTgt = 0; A.crownTgt = A.hatOn ? 0 : 1;
  if (A.act && act && !A.act.lock) { A.act.end?.(A); A.act = null; } // this game's own move (an attack) cuts in
  if (A.act) {
    const D = A.act;
    A.actT += dt;
    if (A.actT >= D.dur) { D.end?.(A); const then = D.then; A.act = null; then?.(); }
    else {
      const w = env(A.actT, D.dur, D.fi || 0.18, D.fo || 0.25);
      const O = { e: {}, ik: {}, hands: {}, face: null, spin: 0, lift: 0, hips: 0, hat: 0 };
      model.updateMatrixWorld(true);
      D.run(A, A.actT, O, D.dur);
      for (const n in O.e) if (J[n]) { qE(O.e[n][0], O.e[n][1], O.e[n][2], _q); J[n].quaternion.slerp(_q, w); }
      for (const side in O.ik) {
        const K = O.ik[side], Q = solveArm(side, K.g, K.d, K.f, K.pole);
        J['uArm' + side].quaternion.slerp(Q.uArm, w); J['fArm' + side].quaternion.slerp(Q.fArm, w); J['hand' + side].quaternion.slerp(Q.hand, w);
      }
      for (const side in O.hands) if (w > 0.4 && O.hands[side]) hands[side] = O.hands[side];
      if (O.face && w > 0.3) A.actFace = O.face;
      bodySpin = O.spin; bodyLift = O.lift * w; hipsExtra += O.hips * w; hatTgt = O.hat * w;
    }
  }
  R.body.rotation.y = bodySpin;
  A.lift += (bodyLift - A.lift) * (1 - Math.exp(-14 * dt));
  R.body.position.y += A.lift * S * (R.scale || 1);
  A.hatLift += (hatTgt - A.hatLift) * (1 - Math.exp(-14 * dt));
  J.hat.position.set(0, A.hatLift * S, 0);
  /* her feet on the ground under her own pose; on a ledge, her seat on it */
  let drop = groundDrop(J);
  if (A.sitK > 0.001) drop = lerp(drop, (A.sit ? A.sit.h / S : 0) + 5.5 - J0.pelvis, smooth(A.sitK));
  const wantY = (drop + hipsExtra) * Math.max(own, A.act ? 1 : 0, A.sitK);
  A.hipsCur += (wantY - A.hipsCur) * (1 - Math.exp(-22 * dt));
  J.hips.position.y = A.hipsCur * S;
  /* the hat: on her head, or in her hand for the bow; off altogether */
  A.hatHold += (A.hatHoldTgt - A.hatHold) * (1 - Math.exp(-20 * dt));
  if (A.hatHold > 0.001 && A.hatPose) {
    const fr = J.hat.parent; fr.updateWorldMatrix(true, false);
    const onHead = toChest(A, fr.matrixWorld), cur = lerpX(onHead, A.hatPose, A.hatHold);
    // back into the hat joint's own space (its frame's): chest × pose, under the frame
    _m.compose(cur.p.clone().multiplyScalar(S), cur.q, _v2.set(1, 1, 1));
    _m2.copy(J.chest.matrixWorld).multiply(_m);
    _m.copy(fr.matrixWorld).invert().multiply(_m2);
    _m.decompose(J.hat.position, J.hat.quaternion, _v2);
  }
  A.crown += (A.crownTgt - A.crown) * (1 - Math.exp(-12 * dt));
  J.hat.visible = A.hatOn || A.hatHold > 0.5;
  if (J.crown) J.crown.visible = A.crown > 0.5 && !(A.hatOn && A.hatHold < 0.5);
  /* the umbrella: open or shut, turning, its grip */
  if (X.umb) items(A, X, dt);
  /* hands and face */
  for (const side of ['L', 'R']) if (hands[side]) X.F.setVariant('hand' + side, hands[side]);
  // the deck stays in her right fist only while it is closed on it
  if (X.F.weapon) X.F.weapon.visible = !hands.R || hands.R === 'grip';
  // skirt panels lifted (her curtsy)
  if (A.panelLift) for (const p of X.panels) p.j.rotation.x -= A.panelLift(p);
  let face = X.mood || A.actFace; // (mood: a look somebody has asked for, moods.js)
  if (!face && !act && !lying && state !== 'hit' && state !== 'ready') face = A.faceBase;
  if (face) {
    if (X.blink > 0 && (face === 'smug' || face === 'smile' || face === 'pout' || face === 'surprised')) face = 'blink';
    X.F.setVariant('head', face);
  }
}
// where her fist holds her umbrella (chest space, voxels): her game's _holdTarget, for the left hand
function holdTarget(A, side, mk, t) {
  const U = A.U, sx = side === 'L' ? 1 : -1, swing = Math.sin(t * 5.2 + (side === 'R' ? 0 : Math.PI)) * mk;
  if (U.open < 0.35 && U.openT < 0.5) return { g: mir(side, 10.5, -7 + swing * 1.2, 10.5 + swing * 3.5), d: V3(sx * 0.03, -1, 0.1 - swing * 0.1), f: V3(-sx, 0, 0.35) };
  const bob = Math.sin(t * 1.7) * 0.4 + swing * 0.6;
  if (U.tilt === 1) return { g: mir(side, 11, 17 + bob, 4), d: V3(-sx * 0.28, 1, -0.05), f: V3(-sx, 0, 0.3) };
  if (U.tilt === 2) return { g: mir(side, 7, 3 + bob, 9.5), d: V3(sx * 0.2, 0.78, 0.6), f: V3(-sx, 0, 0) };
  return { g: mir(side, 7, 0.5 + bob, 7.5), d: V3(sx * 0.38, 0.84, -0.42), f: V3(-sx, -0.1, 0.25) };
}
// her umbrella's hinges and twirl, and which way it sits in her fist (hers, item +Y along the fist's +Z; this game's
// own poses, held like the cane it was drawn as, canopy down)
const GRIP_HERS = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), GRIP_GAME = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI));
function items(A, X, dt) {
  const U = A.U, I = X.umb;
  const target = U.st === 'hold' ? U.openT : 0;
  U.open += clamp(target - U.open, -dt * 3.2, dt * 3.2);
  I.obj.setOpen(clamp(U.open, 0, 1));
  U.cspin += U.spinV * dt; U.spinV *= Math.exp(-dt * 1.2);
  I.obj.canopy.rotation.y = U.cspin;
  I.grip.quaternion.copy(GRIP_GAME).slerp(GRIP_HERS, A.holdW.L);
  // out of her hand and back in a puff of cards
  if (U.st === 'leaving') { U.vis -= dt * 4.5; if (U.vis <= 0) { U.vis = 0; U.st = 'away'; I.grip.visible = false; ttFx.cardPuff(A.scene(), A.handWorld('L'), 7); } }
  else if (U.st !== 'away') U.vis = Math.min(1, U.vis + dt * 4);
  const sc = U.vis <= 0 ? 0.001 : (U.vis < 1 ? smooth(U.vis) * (1 + Math.sin(U.vis * Math.PI) * 0.25) : 1);
  I.obj.root.scale.setScalar(Math.max(0.001, sc));
}
// her umbrella put away (in a puff of cards) or brought back out
export function ttUmbrellaOut(model, out) {
  const A = model && stateOf(model), I = model?.userData.rig?.tt?.umb; if (!A || !I) return;
  if (out && A.U.st !== 'hold') { A.U.st = 'hold'; A.U.vis = Math.max(A.U.vis, 0.001); I.grip.visible = true; ttFx.cardPuff(A.scene(), A.handWorld('L'), 9); }
  else if (!out && A.U.st === 'hold') { A.U.st = 'leaving'; A.U.openT = 0; }
}
// how far her hips must drop (voxels) for the lowest point of either foot to touch the ground (her game's)
function groundDrop(J) {
  let low = 1e9;
  const q = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const s of ['L', 'R']) {
    const hx = s === 'L' ? 3 : -3;
    q.copy(J.hips.quaternion).multiply(J['thigh' + s].quaternion);
    const knee = a.set(0, -(J0.hip - J0.knee), 0).applyQuaternion(q).add(b.set(hx, J0.hip - J0.pelvis, 0));
    q.multiply(J['shin' + s].quaternion);
    const ankle = knee.clone().add(b.set(0, -(J0.knee - J0.ankle), 0).applyQuaternion(q));
    q.multiply(J['foot' + s].quaternion);
    for (const z of [-3.5, 6.5]) { const p = b.set(0, -J0.ankle - 0.5, z).applyQuaternion(q).add(ankle); low = Math.min(low, p.y); }
  }
  return (-J0.pelvis - 0.5) - low;
}
