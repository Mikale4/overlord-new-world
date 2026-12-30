// Live portraits for lists of characters (the Online screen's rows, ui/coopui.js): a small bust of each, head and
// shoulders, alive: breathing, looking about on its own, now and then a nod or a tilt of the head, back to you.
// One renderer, made when the first portrait is added, draws them all in turn, each into its own little canvas
// (a WebGL context each would run out on a phone), about 24 times a second, only those on screen, and none while the
// page is hidden. It frees itself, and the figures, once none of its canvases are left on the page.
import * as THREE from '../../vendor/three/three.module.min.js';
import { animate, disposeModel } from './models.js';

const PX = 128, BIG = 256; // each bust is drawn this many pixels square; one asked for large (o.big), twice that
const FPS = 24;
let R = null;

// Draw make() (a figure: entities.modelForChar of a character) in canvas, alive. seed: anything that tells one
// character from another (its mark), so each looks about in its own way. o.whole: all of it from the side (a horse). False when this device can't draw it.
// o.still: a name for a still picture instead (a long list's faces, the Ranked Ladder's board): drawn once, when it
// first comes into view, and kept by that name, so the next time it is put up at once and costs nothing.
const STILLS = new Map(), STILLS_MAX = 400;
export function addFace(canvas, make, seed = '', o = {}) {
  const kept = o.still && STILLS.get(o.still);
  if (kept) {
    canvas.width = kept.width; canvas.height = kept.height;
    canvas.getContext('2d')?.drawImage(kept, 0, 0);
    canvas.parentElement?.classList.add('has-face');
    return true;
  }
  if (!R && !begin()) return false;
  const px = o.px || (o.big ? BIG : PX);
  if (px > R.size) { R.size = px; R.gl.setSize(px, px, false); } // (one asked for larger than that, o.px: the one canvas grows to it)
  canvas.width = px; canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  R.list.push({ act: o.act || null, px, cut: !!o.cut, turn: o.turn || 0, body: !!o.body, whole: !!o.whole, cv: canvas, ctx, make, rnd, model: null, failed: false, t: rnd() * 3, next: 0.6 + rnd() * 1.5, cur: { x: 0, y: 0, z: 0 }, tgt: { x: 0, y: 0, z: 0 }, nod: 0, side: rnd() < 0.5 ? -1 : 1, still: o.still || null });
  return true;
}

function begin() {
  try {
    const canvas = document.createElement('canvas');
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.setPixelRatio(1); gl.setSize(BIG, BIG, false); gl.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    // (light enough from below: a dark ground turned every downward edge near black, specks through fair hair and
    // stripes along a jaw like stubble, #444)
    scene.add(new THREE.HemisphereLight(0xfff2dc, 0xb09a8c, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 3, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ab8ff, 0.8); rim.position.set(-3, 2, -2); scene.add(rim);
    const cam = new THREE.PerspectiveCamera(24, 1, 0.02, 60);
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    R = { gl, scene, cam, size: BIG, list: [], last: performance.now(), acc: 1, still, raf: requestAnimationFrame(frame) };
    return true;
  } catch (e) {
    console.warn('Portraits are not drawn on this device:', e);
    return false;
  }
}
function end() {
  cancelAnimationFrame(R.raf);
  for (const e of R.list) if (e.model) disposeModel(e.model);
  R.gl.dispose(); R.gl.forceContextLoss?.();
  R = null;
}

function frame(now) {
  if (!R) return;
  R.list = R.list.filter((e) => { if (e.cv.isConnected && !e.kept) return true; if (e.model) disposeModel(e.model); return false; });
  if (!R.list.length) { end(); return; }
  R.raf = requestAnimationFrame(frame);
  R.acc += Math.min(0.25, (now - R.last) / 1000); R.last = now;
  if (R.acc < 1 / FPS || document.hidden) return;
  const dt = Math.min(0.15, R.acc); R.acc = 0;
  let built = false;
  for (const e of R.list) {
    if (e.failed || e.kept) continue;
    if (e.still && !e.model) { const r = e.cv.getBoundingClientRect(); if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue; } // (built only once it is seen)
    if (!e.model) {
      if (built) continue; // (one new figure a frame, so opening the screen doesn't stall)
      built = true;
      try { e.model = e.make(); frameBust(e); } catch (err) { e.failed = true; console.warn('portrait', err); continue; }
      e.cv.parentElement?.classList.add('has-face');
    }
    const r = e.cv.getBoundingClientRect();
    if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
    if (e.act) e.act(e, dt); else if (!e.still) pose(e, dt); // (o.act: whoever asked for it moves it, and may set e.zoom, 0 to 1: how close on the face)
    R.scene.add(e.model);
    R.cam.position.copy(e.eye);
    if (e.zoom && e.near) { R.cam.position.lerp(e.near.eye, e.zoom); R.cam.lookAt(v.copy(e.aim).lerp(e.near.aim, e.zoom)); } else R.cam.lookAt(e.aim);
    R.gl.setViewport(0, 0, e.px, e.px); // (the corner of the one canvas that this face needs: its foot is at the canvas's foot)
    R.gl.render(R.scene, R.cam);
    R.scene.remove(e.model);
    e.ctx.clearRect(0, 0, e.px, e.px);
    e.ctx.drawImage(R.gl.domElement, 0, R.size - e.px, e.px, e.px, 0, 0, e.px, e.px);
    if (e.still) {
      const c = document.createElement('canvas');
      c.width = e.px; c.height = e.px;
      c.getContext('2d')?.drawImage(e.cv, 0, 0);
      STILLS.set(e.still, c);
      if (STILLS.size > STILLS_MAX) STILLS.delete(STILLS.keys().next().value);
      e.kept = true; // (its figure is let go at the next frame)
    }
  }
}

// Where the camera stands for a bust of this figure: in front of its head, a little to one side, looking at the
// face and down to the shoulders (from the head's own box, so a horned, hooded or small figure is framed too).
const box = new THREE.Box3(), v = new THREE.Vector3(), size = new THREE.Vector3();
function frameBust(e) {
  const m = e.model, rig = m.userData.rig, ht = m.userData.height || 1.8;
  m.rotation.y = 0.28 * e.side;
  animate(m, 0.01, 'idle');
  m.updateMatrixWorld(true);
  if (e.whole) {
    m.rotation.y = 0.95; m.updateMatrixWorld(true);
    box.setFromObject(m.userData.rig?.body || m); box.getCenter(v); box.getSize(size);
    const d = (Math.max(size.y, size.x) * 0.53) / Math.tan(THREE.MathUtils.degToRad(12));
    e.aim = v.clone(); e.eye = new THREE.Vector3(v.x, v.y + d * 0.12, v.z + d);
    return;
  }
  if (e.body && rig?.head && rig.kind !== 'gel' && rig.kind !== 'static') {
    // (o.body) the figure from the knee up, with room for its horns and wings
    box.setFromObject(m); box.getSize(size);
    const top = box.max.y + ht * 0.04, span = Math.min(top - box.min.y, Math.max((top - box.min.y) * 0.66, Math.min(size.x, ht * 1.2) * 0.84)), d = (span / 2) / Math.tan(THREE.MathUtils.degToRad(12));
    e.aim = new THREE.Vector3(0, top - span / 2, 0); e.eye = new THREE.Vector3(0, top - span * 0.42, d + Math.max(0, box.max.z) * 0.6);
    return;
  }
  if (e.cut && rig?.head && rig.kind !== 'gel' && rig.kind !== 'static') {
    // (o.cut) head, chest and hands, turned by o.turn and seen from a little below: one half of a clash (game/clashview.js)
    m.rotation.y = e.turn; m.updateMatrixWorld(true);
    box.setFromObject(rig.head); box.getCenter(v); box.getSize(size);
    // (from a little above whatever is on the head, a hat and all, to below the hands)
    const head = Math.max(0.12, Math.min(size.y, ht * 0.3)), span = Math.max(head * 3.1, ht * 0.62), d = (span / 2) / Math.tan(THREE.MathUtils.degToRad(12)), y = box.max.y + head * 0.22 - span / 2;
    e.aim = new THREE.Vector3(v.x, y, v.z); e.eye = new THREE.Vector3(v.x, y - head * 0.4, v.z + d);
    const nd = head * 1.7 / 2 / Math.tan(THREE.MathUtils.degToRad(12)), ny = v.y - head * 0.1; // (close on the face)
    e.near = { aim: new THREE.Vector3(v.x, ny, v.z), eye: new THREE.Vector3(v.x, ny - head * 0.12, v.z + Math.max(nd, size.z * 1.5)) };
    return;
  }
  if (rig?.head && rig.kind !== 'gel' && rig.kind !== 'static') {
    box.setFromObject(rig.head);
    box.getCenter(v); box.getSize(size);
    const head = Math.max(0.12, Math.min(size.y, ht * 0.35));
    const span = head * 1.6; // the head (its box runs from the neck) and the tops of the shoulders
    const d = (span / 2) / Math.tan(THREE.MathUtils.degToRad(12));
    e.aim = new THREE.Vector3(v.x, v.y - head * 0.14, v.z);
    e.eye = new THREE.Vector3(v.x, v.y - head * 0.02, v.z + Math.max(d, size.z * 1.5));
  } else {
    // (no head to turn: a slime, a statue) the whole figure
    box.setFromObject(m); box.getCenter(v); box.getSize(size);
    const d = (Math.max(size.y, size.x) * 0.6) / Math.tan(THREE.MathUtils.degToRad(12));
    e.aim = v.clone(); e.eye = new THREE.Vector3(v.x, v.y, v.z + d);
  }
}

// Alive: the figure's own idle (breathing, its arms at rest), and the head looking about: somewhere new every
// second or few, often back at you, now and then a nod.
function pose(e, dt) {
  const m = e.model, rig = m.userData.rig;
  animate(m, dt, 'idle');
  if (!rig?.head || R.still) return;
  e.t += dt;
  if (e.t > e.next) {
    const r = e.rnd();
    e.tgt = r < 0.3 ? { x: 0, y: 0, z: 0 } // back at you
      : { x: (e.rnd() * 2 - 1) * 0.2 - 0.02, y: (e.rnd() * 2 - 1) * 0.65, z: (e.rnd() * 2 - 1) * 0.14 };
    if (e.rnd() < 0.18) e.nod = 0.7;
    e.next = e.t + 1 + e.rnd() * 2.6;
  }
  const k = 1 - Math.exp(-dt * 3.5);
  for (const a of ['x', 'y', 'z']) e.cur[a] += (e.tgt[a] - e.cur[a]) * k;
  let nod = 0;
  if (e.nod > 0) { e.nod = Math.max(0, e.nod - dt); nod = Math.sin((1 - e.nod / 0.7) * Math.PI * 2) * 0.16; }
  rig.head.rotation.x += e.cur.x + nod;
  rig.head.rotation.y = e.cur.y;
  rig.head.rotation.z = e.cur.z;
  if (rig.torso) rig.torso.rotation.y = e.cur.y * 0.18; // the shoulders follow a little
}
