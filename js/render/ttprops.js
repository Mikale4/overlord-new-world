// Trap Trick's own props from her own game (Mikale4/trap-trick, js/props.js and js/fx.js), ported to an ES module for
// this game: her playing-card umbrella as a jointed voxel object (eight panels on hinges that open into a dome and fold
// back along the shaft, a canopy that spins for a twirl, the big four-loop bow on top), the little voxel playing cards
// of her magic puffs, and the effects made of them: the puff when something appears or vanishes, the fan of five
// cards from her fist, and (this game's own) a flight of cards from one place to another when she teleports.
// Trap Trick is the owner's own character; this is her real umbrella.
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { TRAPTRICK } from './traptrick.js';

const T = TRAPTRICK, C = T.C, S = T.S, TAU = Math.PI * 2;
const PURPLE = 0x4a3a8f, PURPLE_L = 0x7a65c8;
const SUITS = ['heart', 'spade', 'diamond', 'club'];

/* --------------------------------------------------------- umbrella -- */
// Built around its GRIP: its origin is where her fist closes, its +Y runs up the shaft toward the canopy.
export const CAN_R = 17, HUB_Y = 32;
const SPAN = TAU / 8;
const drop = (r) => -(0.03 * r * r + 0.16 * r);
function panelGrid(kind) {
  // kind 0..3: navy+club, blue+heart, navy+spade, blue+diamond
  const g = new VX.Grid(); g.jit = 0.04;
  const dark = (kind & 1) === 0, suit = ['club', 'heart', 'spade', 'diamond'][kind];
  const base = dark ? C.NAVY : 0x2b2670, base2 = dark ? 0x262b74 : 0x352f80, rib = dark ? C.NAVY_D : 0x1a1650;
  const face = T.cardFace(7, 7, suit, ['A', 'K', 'Q', 'J'][kind], { index: 'pip', big: 0.62, bigH: 0.56 });
  g.tex = {
    test: (x, y, r) => (r >= 7 && r <= 13 && Math.abs(x) <= 3) ? 3 : 0,
    color: (px, py, pz) => { const c = face(px + 3.5, pz - 6.5); return c < 0 ? base : c; },
  };
  const prev = {};
  for (let r = 1; r <= CAN_R; r++) {
    const w = r * Math.tan(SPAN / 2) + 0.35, y = Math.round(drop(r));
    for (let x = -Math.floor(w); x <= Math.floor(w); x++) {
      let c = (Math.abs(x) >= Math.floor(w) && r > 2) ? rib : ((x + r) % 4 === 0 ? base2 : base);
      if (r <= 3) c = r === 1 ? C.BLUE_D : C.BLUE;
      else if (r === 14) c = C.LILAC;
      else if (r >= 15) c = r === 15 ? C.PINKL : ((x + r) % 3 === 0 ? C.PINKL : C.WHT);
      else if (r >= 7 && r <= 13 && Math.abs(x) <= 3) c = C.WHT;
      const y0 = prev[x] != null ? prev[x] : y;
      for (let yy = Math.min(y, y0); yy <= Math.max(y, y0); yy++) g.set(x, yy, r, c);
      prev[x] = y;
      if (r >= 16) {
        const sc = ((x + 40) % 3) !== 0;
        if (sc) { g.set(x, y - 1, r, r === CAN_R ? C.PINKL : C.WHT); if (r === CAN_R) g.set(x, y - 2, r, C.PINKL); }
      }
    }
  }
  return g;
}
let PANEL_GEO = null, BODY_GEO = null, TOP_GEO = null, BOW_GEO = null;
let glowShared = null;
const pair = (G, mat) => VX.meshPair(G, mat, { glowMat: glowShared || (glowShared = new THREE.MeshBasicMaterial({ vertexColors: true })) });
function bodyGrid() {
  const g = new VX.Grid(); g.jit = 0.04;
  for (let y = -2; y <= HUB_Y; y++) g.set(0, y, 0, (y % 5 === 0) ? PURPLE_L : PURPLE);
  // the crook: a candy-striped J below the grip, opening forward (+z), with red heart dots
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let p;
    if (t < 0.3) p = [0, -2 - t / 0.3 * 3.5, 0];
    else { const a = (t - 0.3) / 0.7 * Math.PI * 1.15; p = [0, -5.5 - Math.sin(a) * 3.2, 3.2 - Math.cos(a) * 3.2]; }
    const stripe = Math.floor(t * 9) & 1;
    g.ell(p[0], p[1], p[2], 0.75, 0.75, 0.75, (x, y, z) => g.has(x, y, z) ? -1 : (stripe ? C.PINKL : C.WHT));
  }
  for (const [y, z] of [[-4, 0], [-8, 2], [-7, 6]]) { g.set(1, y, z, C.RED); g.set(-1, y, z, C.RED); }
  // a blue bow tied on the shaft (where the closed canopy ends)
  for (let i = -3; i <= 3; i++) { const a = Math.abs(i); if (!a) continue; for (let j = -Math.min(2, a); j <= Math.min(2, a); j++) g.set(i, 13 + j, 1, a === 3 || Math.abs(j) === 2 ? C.BLUE_D : (j > 0 ? C.BLUE_L : C.BLUE)); }
  g.set(0, 13, 2, C.BLUE_D); g.box(-1, 10, 1, -1, 11, 1, C.BLUE); g.box(1, 10, 1, 1, 11, 1, C.BLUE);
  return g;
}
function topGrid() {
  const top = new VX.Grid();
  top.disc(0, 0, 1.6, 0, 1, C.BLUE_D); top.disc(0, 0, 0.8, 2, 2, C.BLUE);
  for (let y = 3; y <= 6; y++) top.set(0, y, 0, y >= 5 ? C.ICE : PURPLE_L);
  top.set(0, 7, 0, VX.glow(0xfff4ff)); top.set(0, 3, 1, VX.glow(C.RED));
  return top;
}
function bowGrid() {
  const bw = new VX.Grid(); bw.jit = 0.05;
  const HW = [1, 2, 2, 2, 2, 1];
  for (let q = 0; q < 4; q++) {
    const a = q * Math.PI / 2 + Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a), px = Math.cos(a), pz = -Math.sin(a);
    for (let t = 1; t <= 6; t++) for (let k = -HW[t - 1]; k <= HW[t - 1]; k += 0.5) {
      const x = Math.round(dx * t + px * k), z = Math.round(dz * t + pz * k), r = Math.hypot(x, z);
      const y = Math.round(drop(r)) + 1, edge = Math.abs(k) >= HW[t - 1] - 0.25 || t === 6;
      bw.set(x, y, z, edge ? C.BLUE_D : (Math.abs(k) < 0.6 ? C.BLUE_L : C.BLUE));
      if (!edge) bw.set(x, y + 1, z, Math.abs(k) < 0.6 ? C.BLUE_L : C.BLUE);
    }
  }
  bw.box(-1, 1, -1, 1, 3, 1, C.BLUE_D); bw.set(0, 4, 0, VX.glow(C.RED)); bw.set(0, 3, 1, C.BLUE); bw.set(0, 3, -1, C.BLUE); bw.set(1, 3, 0, C.BLUE); bw.set(-1, 3, 0, C.BLUE);
  return bw;
}
// The umbrella, in the material given (her own). U.setOpen(0 closed .. 1 open); U.canopy turns for a twirl.
export function umbrella(mat) {
  mat = mat || new THREE.MeshLambertMaterial({ vertexColors: true });
  if (!PANEL_GEO) {
    PANEL_GEO = [0, 1, 2, 3].map((k) => VX.meshGrid(panelGrid(k), S, {}));
    BODY_GEO = VX.meshGrid(bodyGrid(), S, {}); TOP_GEO = VX.meshGrid(topGrid(), S, {}); BOW_GEO = VX.meshGrid(bowGrid(), S, {});
  }
  const root = new THREE.Group(); root.name = 'umbrella';
  root.add(pair(BODY_GEO, mat));
  const canopy = new THREE.Group(); canopy.position.y = HUB_Y * S; root.add(canopy);
  canopy.add(pair(TOP_GEO, mat));
  const bowTop = pair(BOW_GEO, mat); canopy.add(bowTop);
  const panels = [];
  for (let i = 0; i < 8; i++) {
    const frame = new THREE.Group(); frame.rotation.y = i * SPAN; canopy.add(frame);
    const fold = new THREE.Group(); frame.add(fold);
    fold.add(pair(PANEL_GEO[i % 4], mat));
    panels.push(fold);
  }
  const U = { kind: 'umbrella', root, canopy, panels, open: 0, length: (HUB_Y + 8) * S };
  U.setOpen = (t) => {
    U.open = t;
    const e = t * t * (3 - 2 * t);
    const ang = (1 - e) * 0.98, sq = 0.13 + 0.87 * Math.pow(e, 0.7);
    for (const p of panels) { p.rotation.x = ang; p.scale.set(sq, 1, 1 - (1 - e) * 0.08); }
    bowTop.scale.setScalar(0.25 + 0.75 * e);
  };
  U.setOpen(0);
  return U;
}

/* -------------------------------------------- a single playing card -- */
const CARD_GEO = {};
let cardMat = null;
export function cardMesh(suit, mat) {
  if (!CARD_GEO[suit]) {
    const g = new VX.Grid(); g.jit = 0.02;
    g.box(-3, -4, 0, 3, 4, 0, C.WHT);
    const face = T.cardFace(7, 9, suit, 'A', {});
    g.tex = { test: () => 3, color: (px, py) => { const c = face(px + 3.5, py + 4.5); return c < 0 ? C.WHT_D : c; } };
    CARD_GEO[suit] = VX.meshGrid(g, S * 1.1, { ao: false });
  }
  return new THREE.Mesh(CARD_GEO[suit].lit, mat || cardMat || (cardMat = new THREE.MeshLambertMaterial({ vertexColors: true })));
}

/* ------------------------------------------------------------ effects -- */
// One list of flying cards for every scene. step(dt) moves them (game.js calls it every frame); each knows its scene.
const PARTS = [];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const ttFx = {
  // the magic puff: n cards burst from pos and tumble away
  cardPuff(scene, pos, n = 9) {
    if (!scene || !pos) return;
    for (let i = 0; i < n; i++) {
      const m = cardMesh(SUITS[i % 4]);
      m.position.copy(pos);
      const a = Math.random() * TAU, up = 0.6 + Math.random() * 1.6, sp = 0.6 + Math.random() * 1.2;
      scene.add(m);
      PARTS.push({ scene, m, v: V3(Math.cos(a) * sp, up, Math.sin(a) * sp), w: V3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 8 - 4), life: 0.75, t: 0, g: 3.5, scale: 1 });
    }
  },
  // a whirl of cards round a body (her vanishing): they spin up round the point and scatter
  cardWhirl(scene, pos, n = 16, h = 1.7) {
    if (!scene || !pos) return;
    for (let i = 0; i < n; i++) {
      const m = cardMesh(SUITS[i % 4]);
      const a = (i / n) * TAU, r = 0.45 + Math.random() * 0.2;
      m.position.set(pos.x + Math.cos(a) * r, pos.y + (i / n) * h, pos.z + Math.sin(a) * r);
      scene.add(m);
      PARTS.push({ scene, m, swirl: { c: pos.clone(), a, r, y: m.position.y, va: 7 + Math.random() * 3, vy: 1.2 + Math.random() * 0.6 }, v: V3(0, 0, 0), w: V3(Math.random() * 10 - 5, Math.random() * 10 - 5, 0), life: 0.95, t: 0, g: 0, scale: 1 });
    }
  },
  // a stream of cards from a to b along a high arc over dur seconds (her teleport: the deck goes ahead of her)
  cardFlight(scene, a, b, n = 14, dur = 0.7) {
    if (!scene || !a || !b) return;
    const lift = Math.min(6, 1.2 + a.distanceTo(b) * 0.18);
    for (let i = 0; i < n; i++) {
      const m = cardMesh(SUITS[i % 4]);
      m.position.copy(a); scene.add(m);
      const jit = V3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.8);
      PARTS.push({ scene, m, arc: { a: a.clone(), b: b.clone().add(jit), lift, delay: (i / n) * dur * 0.45, dur: dur * 0.55 }, v: V3(0, 0, 0), w: V3(Math.random() * 16 - 8, Math.random() * 16 - 8, 0), life: dur + 0.15, t: 0, g: 0, scale: 1 });
    }
  },
  // throw a card from a to b (a trick: a card flicked into a hat, a card to someone's ear); it lands and stays a beat
  flick(scene, a, b, suit = 'heart', dur = 0.45) {
    if (!scene) return null;
    const m = cardMesh(suit); m.position.copy(a); scene.add(m);
    const P = { scene, m, arc: { a: a.clone(), b: b.clone(), lift: 0.5, delay: 0, dur }, v: V3(0, 0, 0), w: V3(0, 14, 0), life: dur + 0.5, t: 0, g: 0, scale: 1, stay: true };
    PARTS.push(P);
    return P;
  },
  step(dt) {
    for (let i = PARTS.length - 1; i >= 0; i--) {
      const p = PARTS[i];
      p.t += dt;
      if (p.arc) {
        const k = Math.max(0, Math.min(1, (p.t - p.arc.delay) / p.arc.dur));
        p.m.visible = p.t >= p.arc.delay;
        p.m.position.lerpVectors(p.arc.a, p.arc.b, k);
        p.m.position.y += Math.sin(k * Math.PI) * p.arc.lift;
        if (!(p.stay && k >= 1)) { p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; }
      } else if (p.swirl) {
        const s = p.swirl;
        s.a += s.va * dt; s.r += dt * 1.4; s.y += s.vy * dt;
        p.m.position.set(s.c.x + Math.cos(s.a) * s.r, s.y, s.c.z + Math.sin(s.a) * s.r);
        p.m.rotation.y = -s.a; p.m.rotation.x += p.w.x * dt;
      } else {
        p.v.y -= p.g * dt; p.v.multiplyScalar(Math.exp(-dt * 1.5));
        p.m.position.addScaledVector(p.v, dt);
        p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt;
      }
      const k = 1 - p.t / p.life;
      p.m.scale.setScalar(Math.max(0.001, p.scale * Math.min(1, k * 2.5)));
      if (p.t >= p.life) { p.scene.remove(p.m); PARTS.splice(i, 1); }
    }
  },
  // everything in flight in one scene (a map unloaded, a battle over)
  clear(scene) { for (let i = PARTS.length - 1; i >= 0; i--) if (!scene || PARTS[i].scene === scene) { PARTS[i].scene.remove(PARTS[i].m); PARTS.splice(i, 1); } },
  get count() { return PARTS.length; },
};
// the scene an object is in (an effect goes where she is drawn)
export function sceneOf(o) { while (o && !o.isScene) o = o.parent; return o || null; }
export { SUITS };
