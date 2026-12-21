// Live group pictures for the menu's picture tiles (ui/menuhub.js): a few figures side by side, full length, alive
// (each its own idle, breathing, weight shifting), the leader in front and the rest fanned out behind to either side.
// One renderer, made when the first picture is added, draws them all in turn, each into its own 2D canvas (a WebGL
// context each would run out on a phone), about 15 times a second, only those on screen and none while the page is
// hidden. It frees itself, and the figures, once none of its canvases are left on the page.
import * as THREE from '../../vendor/three/three.module.min.js';
import { animate, disposeModel } from './models.js';

const N = 512, FPS = 15; // the renderer is N square; each picture uses the part of it its shape needs
let R = null;

// Draw the figures makers() make (entities.modelForChar of each, leader first) in canvas, alive, in a picture of
// the given shape (width / height: 1.5 wide, 0.8 tall). False when this device can't draw them (the tile keeps its
// painted backdrop).
export function addGroup(canvas, makers, aspect = 1.5) {
  if (!makers?.length) return false;
  if (!R && !begin()) return false;
  const a = Math.max(0.5, Math.min(2.5, aspect || 1.5));
  const w = a >= 1 ? N : Math.round(N * a), h = a >= 1 ? Math.round(N / a) : N;
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  R.list.push({ cv: canvas, ctx, w, h, a, makers: makers.slice(0, 5), models: null, failed: false, t: Math.random() * 6 });
  return true;
}

function begin() {
  try {
    const canvas = document.createElement('canvas');
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.setPixelRatio(1); gl.setSize(N, N, false); gl.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff2dc, 0x3a2a4a, 1.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(2, 4, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xb89aff, 1.1); rim.position.set(-4, 3, -3); scene.add(rim);
    const warm = new THREE.DirectionalLight(0xffc878, 0.6); warm.position.set(4, 1, -2); scene.add(warm);
    const cam = new THREE.PerspectiveCamera(24, 1.5, 0.05, 80);
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    R = { gl, scene, cam, list: [], last: performance.now(), acc: 1, still, raf: requestAnimationFrame(frame) };
    return true;
  } catch (e) {
    console.warn('Group pictures are not drawn on this device:', e);
    return false;
  }
}
function end() {
  cancelAnimationFrame(R.raf);
  for (const e of R.list) for (const m of e.models || []) disposeModel(m);
  R.gl.dispose(); R.gl.forceContextLoss?.();
  R = null;
}

// The leader in the middle and a step forward; the others to the right, the left, the right... each a little further
// back and turned a little toward the middle, so the group reads as a band standing together.
const box = new THREE.Box3(), v = new THREE.Vector3(), size = new THREE.Vector3();
function build(e) {
  e.models = [];
  for (const make of e.makers) { try { e.models.push(make()); } catch (err) { console.warn('group figure', err); } }
  if (!e.models.length) { e.failed = true; return; }
  const n = e.models.length, gap = n > 3 ? 0.86 : 0.98;
  e.models.forEach((m, i) => {
    const k = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    const ht = m.userData.height || 1.8, wide = Math.max(1, ht / 1.8); // (a big beast takes more room)
    m.position.set(k * gap * Math.min(1.6, wide), 0, -Math.abs(k) * 0.42 + (i === 0 ? 0.25 : 0));
    m.rotation.y = -k * 0.2;
    m.userData.phase = i * 1.7;
    animate(m, 0.01, 'idle');
  });
  // the camera takes in the whole band, feet to the tallest head, with a little air; in a tall picture the band
  // stands at the foot of it, the backdrop above
  box.makeEmpty();
  for (const m of e.models) { m.updateMatrixWorld(true); box.expandByObject(m); }
  box.getCenter(v); box.getSize(size);
  const tan = Math.tan(THREE.MathUtils.degToRad(R.cam.fov) / 2);
  const dh = (size.y * 1.12 / 2) / tan, dw = (size.x * 1.15 / 2) / (tan * e.a);
  const d = Math.max(dh, dw) + size.z * 0.5, seen = 2 * (Math.max(dh, dw)) * tan;
  const y = box.min.y - seen * 0.05 + seen / 2;
  e.aim = new THREE.Vector3(v.x, y - size.y * 0.02, v.z);
  e.eye = new THREE.Vector3(v.x, y + size.y * 0.1, v.z + d);
  e.cv.parentElement?.classList.add('has-group');
}

function frame(now) {
  if (!R) return;
  R.list = R.list.filter((e) => { if (e.cv.isConnected) return true; for (const m of e.models || []) disposeModel(m); return false; });
  if (!R.list.length) { end(); return; }
  R.raf = requestAnimationFrame(frame);
  R.acc += Math.min(0.25, (now - R.last) / 1000); R.last = now;
  if (R.acc < 1 / FPS || document.hidden) return;
  const dt = Math.min(0.2, R.acc); R.acc = 0;
  let built = false;
  for (const e of R.list) {
    if (e.failed) continue;
    if (!e.models) { if (built) continue; built = true; build(e); if (e.failed) continue; } // (one group a frame)
    const r = e.cv.getBoundingClientRect();
    if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
    e.t += R.still ? 0 : dt;
    for (const m of e.models) { animate(m, R.still ? 0 : dt, 'idle'); R.scene.add(m); }
    // a slow drift of the eye, side to side, so the picture lives even while they stand
    const sway = Math.sin(e.t * 0.35) * 0.35;
    R.cam.position.set(e.eye.x + sway, e.eye.y, e.eye.z);
    R.cam.aspect = e.a; R.cam.updateProjectionMatrix();
    R.cam.lookAt(e.aim);
    // into the top-left w×h of the renderer (GL counts from the bottom), then that part into the picture
    R.gl.setViewport(0, N - e.h, e.w, e.h);
    R.gl.render(R.scene, R.cam);
    for (const m of e.models) R.scene.remove(m);
    e.ctx.clearRect(0, 0, e.w, e.h);
    e.ctx.drawImage(R.gl.domElement, 0, 0, e.w, e.h, 0, 0, e.w, e.h);
  }
}
