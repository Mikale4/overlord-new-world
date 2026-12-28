// A job class's picture (data/classpics.js): its weapons as the game's own models, laid out, lit from the front and set
// on a dark ground with the class's light behind them; a true awakening has rays in it and an advancement a ring.
// Drawn once by render/thumbs.js (which keeps them) with the one renderer it already has.
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { heldGeos } from './folk.js';
import { PROPS } from './classprops.js';
import { CLASS_PICS, readPic } from '../data/classpics.js';
import { TREE_CLASSES } from '../data/tree.js';

export const CP = 288; // pixels square
const UPRIGHT = new Set(['staff', 'bow', 'shield']); // held along y, not z
const STAFFS = new Set(['staff_sage', 'shadow_yggdrasil', 'staff_aog', 'ashen_crook', 'tidemoon_staff', 'starwell_staff', 'aeonwell', 'yewheart', 'houyi_bow', 'emberfletch', 'moonsilver_longbow', 'farstar', 'sparrowhawk', 'nightjar', 'galeharp', 'hundredwind']);

const POLES = new Set(['spear', 'halberd', 'scythe', 'staff', 'javelin', 'banner', 'arrow']); // long and thin: the picture closes in on the head of it

function geos(p) {
  if (p.pair) return { pair: p.pair() };
  if (p.draw) { const g = new VX.Grid(); g.jit = 0.03; p.draw(g); return { pair: VX.meshGrid(g, 1, {}), own: true }; } // (a trinket: render/gearpic.js)
  if (PROPS[p.kind]) { const g = new VX.Grid(); g.jit = 0.03; PROPS[p.kind](g, p.metal); return { pair: VX.meshGrid(g, 1, {}), own: true }; }
  if (p.kind === 'shield') return { pair: heldGeos({ shield: p.metal === 'tower' ? 'tower' : true, armor: p.metal === 'heater' ? 'plate' : 'leather', cape: parseInt(p.extra, 16) }).shield };
  if (p.kind === 'sig') return { pair: heldGeos({ weapon: 'sword', sig: p.metal }).weapon };
  return { pair: heldGeos({ weapon: p.kind, metal: p.metal }).weapon };
}
// one thing, turned to face the camera with its length up, a unit tall (or wide), about its own middle
function piece(p, mats, turn) {
  const { pair, own } = geos(p), g = new THREE.Group(), inner = new THREE.Group();
  if (pair.lit) inner.add(new THREE.Mesh(pair.lit, mats[0]));
  if (pair.glow) inner.add(new THREE.Mesh(pair.glow, mats[1]));
  const m = new THREE.Matrix4(), X = new THREE.Vector3(0, 0, 1);
  if (UPRIGHT.has(p.kind) || p.pair || STAFFS.has(p.metal)) m.makeBasis(X, new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));
  else if (p.kind === 'grimoire') m.makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
  else m.makeBasis(X, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  inner.quaternion.setFromRotationMatrix(m);
  g.add(inner); g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const k = (p.kind === 'wand' ? 0.55 : 1) / Math.max(s.x, s.y, s.z * 0.8); // (a wand stays a slip of a thing beside a sword)
  inner.position.sub(c);
  const flat = new THREE.Group(); flat.add(g); g.scale.setScalar(k);
  g.rotation.set(p.tilt ?? 0.12, turn, 0);
  if (own) flat.userData.own = pair;
  flat.userData.pole = POLES.has(p.kind) || STAFFS.has(p.metal) && !/bow|yew|fletch|farstar|hawk|jar|harp|wind/.test(p.metal) || /pike|lance|bill|piercer|bardiche|vigil|moon$|reaper|crook/.test(p.kind === 'sig' ? p.metal : '');
  return flat;
}
const FAN = { 3: 0.62, 5: 0.42, 7: 0.33 };
export function lay(pic, mats) {
  const root = new THREE.Group(), n = pic.parts.length;
  const put = (i, x, y, z, rot, size, turn = 0.42) => { const o = piece(pic.parts[i], mats, turn); o.position.set(x, y, z); o.rotation.z = rot; o.scale.setScalar(size); root.add(o); };
  const long = (p) => !p.draw && !p.flat && (p.kind === 'cannon' || p.kind === 'arrow' || !PROPS[p.kind]) && !['orb', 'grimoire', 'flask', 'shield', 'shuriken', 'wardrum', 'fans'].includes(p.kind) && !['myriad_star', 'thunder_lotus', 'earthsong_drum'].includes(p.metal);
  switch (pic.layout) {
    case 'one': long(pic.parts[0]) ? put(0, 0, 0, 0, -0.72, 1.36) : put(0, 0, 0, 0, 0, 1); break;
    case 'up': put(0, 0, 0, 0, long(pic.parts[0]) ? -0.2 : 0, long(pic.parts[0]) ? 1.3 : 1); break;
    case 'pair': put(1, 0.27, -0.1, -0.2, -0.16, 0.86, 0.5); put(0, -0.25, 0.08, 0.2, 0.12, 0.9, 0.3); break;
    case 'cross': {
      const [a, b] = pic.parts, both = long(a) && long(b);
      if (both) { put(0, 0, 0, -0.1, 0.68, 1.3); put(1, 0, 0, 0.1, -0.68, 1.3); }
      else { const l = long(a) ? 0 : long(b) ? 1 : -1; if (l < 0) { put(1, 0.26, 0.12, -0.2, -0.2, 0.8, 0.5); put(0, -0.22, -0.1, 0.2, 0.16, 0.82, 0.3); } else { put(l, 0, 0, -0.2, l ? -0.62 : 0.62, 1.3); put(1 - l, l ? -0.2 : 0.2, -0.17, 0.35, l ? 0.1 : -0.1, 0.68); } }
      break;
    }
    // (a sword goes behind it hilt up, as on a coat of arms; anything with a head to it, head up)
    case 'shield': { const blade = pic.parts[0].kind === 'sword' || pic.parts[0].metal === 'hyumilis'; put(0, 0.02, 0.05, -0.3, blade ? -0.66 + Math.PI : -0.62, 1.46); put(1, -0.02, -0.04, 0.2, 0, 0.72, 0.3); break; }
    case 'row': { const w = n > 2 ? 0.56 : 0.62; pic.parts.forEach((_, i) => { const x = (i - (n - 1) / 2) * w; put(i, x, n > 2 ? (i === 1 ? 0.14 : -0.12) : i ? -0.06 : 0.06, i === 1 ? -0.2 : 0.1, -x * 0.25, n > 2 ? 0.68 : 0.86); }); break; }
    case 'fan': { const st = FAN[n] || 0.45; pic.parts.forEach((p, i) => { const a = -(i - (n - 1) / 2) * st, r = long(p) ? 0.42 : n > 3 ? 0.5 : 0.44; put(i, -Math.sin(a) * r * 1.05, Math.cos(a) * r - (long(p) ? 0.42 : 0.4), (i - n / 2) * 0.09, a, long(p) ? 1.12 : n > 3 ? 0.56 : 0.72); }); break; }
    default: { // trio
      const big = long(pic.parts[0]);
      put(0, 0, big ? 0 : 0.14, -0.3, big ? -0.6 : 0, big ? 1.35 : 0.86);
      put(1, big ? 0.32 : -0.36, big ? -0.3 : -0.3, 0.3, 0.14, long(pic.parts[1]) ? 0.72 : 0.5); put(2, big ? -0.34 : 0.38, big ? 0.28 : -0.28, 0.35, long(pic.parts[2]) ? -0.5 : -0.12, long(pic.parts[2]) ? 0.72 : 0.46);
    }
  }
  return root;
}
const css = (c, a) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
function ground(x, c, step) {
  const h = CP / 2, r = x.createRadialGradient(h, h * 0.94, 4, h, h, CP * 0.74);
  r.addColorStop(0, css(c, step === 'wake' ? 0.72 : 0.6)); r.addColorStop(0.45, css(c, step === 'wake' ? 0.32 : 0.26)); r.addColorStop(1, css(c, 0.05));
  x.fillStyle = '#15111c'; x.fillRect(0, 0, CP, CP); x.fillStyle = r; x.fillRect(0, 0, CP, CP);
  x.save(); x.translate(h, h * 0.96);
  if (step === 'wake') {
    for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); const g = x.createLinearGradient(0, 0, 0, -CP * 0.7); g.addColorStop(0, css(c, 0.34)); g.addColorStop(1, css(c, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-CP * (i & 1 ? 0.035 : 0.075), -CP * 0.72); x.lineTo(CP * (i & 1 ? 0.035 : 0.075), -CP * 0.72); x.fill(); }
  }
  if (step !== 'base') { x.strokeStyle = css(c, 0.5); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, CP * 0.4, 0, 7); x.stroke(); x.strokeStyle = css(c, 0.22); x.lineWidth = 6; x.beginPath(); x.arc(0, 0, CP * 0.435, 0, 7); x.stroke(); for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = css(c, i % 6 ? 0.35 : 0.8); x.fillRect(-1, -CP * 0.4 - (i % 6 ? 4 : 9), 2, i % 6 ? 4 : 9); } }
  x.restore();
}
export const hasClassPic = (id) => !!CLASS_PICS[id];
const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 40);
// R: render/thumbs.js's { gl, canvas }. Returns the picture's URL.
export function drawClass(R, id) {
  const pic = readPic(CLASS_PICS[id]);
  return shoot(R, (mats) => lay(pic, mats), pic.light, TREE_CLASSES[id]?.tree.step || 'base');
}
// Whatever build(mats) stands up, framed and lit on a ground of that light (step: 'adv' puts a ring in it, 'wake' rays).
export function shoot(R, build, light, step = 'base') {
  const { gl } = R, mats = [new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true })];
  const scene = new THREE.Scene(), root = build(mats);
  scene.add(root, new THREE.HemisphereLight(0xfff4e4, 0x544860, 2.1));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.3); key.position.set(-1.5, 2.6, 3.4); scene.add(key);
  const rim = new THREE.DirectionalLight(light, 2.2); rim.position.set(2.5, 1.2, -2.5); scene.add(rim);
  root.updateMatrixWorld(true);
  // every corner of every mesh inside the frame, about the middle of them all
  const pts = [], v = new THREE.Vector3();
  for (const part of root.children) part.traverse((o) => { if (!o.isMesh) return; const pole = part.userData.pole && part.scale.x > 1, up = v.clone(); const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 400)); for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (pole && part.worldToLocal(up.copy(v)).y < -0.16) continue; pts.push(v.clone()); } });
  const c = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
  let d = 4;
  for (let k = 0; k < 6; k++) {
    cam.position.set(c.x, c.y + d * 0.04, c.z + d); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let m = 0; for (const p of pts) { v.copy(p).project(cam); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); }
    d *= 0.3 + 0.7 * (m / 0.86);
  }
  const was = gl.getSize(new THREE.Vector2()), out = document.createElement('canvas');
  gl.setSize(CP, CP, false); gl.render(scene, cam);
  out.width = out.height = CP;
  const x = out.getContext('2d');
  ground(x, light, step);
  x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 12; x.shadowOffsetY = 6; x.drawImage(R.canvas, 0, 0, CP, CP);
  gl.setSize(was.x, was.y, false);
  root.traverse((o) => { if (o.userData.own) for (const g of [o.userData.own.lit, o.userData.own.glow]) g?.dispose(); });
  mats.forEach((m) => m.dispose());
  try { return out.toDataURL('image/webp', 0.88); } catch (e) { return out.toDataURL(); }
}
