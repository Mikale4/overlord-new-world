// Pictures of what you can build: the lair's rooms, the guild's rooms, every building on your land and its palisade.
// Each is the game's own blocks and furniture (the land's buildings exactly as world/estate.js stands them on a lot,
// the rooms as small cutaway rooms furnished with the props they hold: beds in the sleeping dens, racks and armour
// stands in the armoury, chests and coin in the hoard), meshed by the world's mesher and lit by the terrain's own
// shader, then drawn once from a three-quarter view into a little image. One renderer of its own, made when the
// first picture is asked for, draws them one at a time between frames and goes again once it has had nothing to do
// for a while (a WebGL context each would run out on a phone); the images are kept for the rest of the session.
import * as THREE from '../../vendor/three/three.module.min.js';
import { meshChunk } from '../world/mesher.js';
import { WORLD, BIOME } from '../world/geo.js';
import { computeTop } from '../world/gen.js';
import { Painter } from '../world/structures.js';
import { B } from '../data/blocks.js';
import { hash2 } from '../core/math.js';
import { lotPicture, lotRect, EST } from '../world/estate.js';
import { TERRAIN_VS, TERRAIN_FS } from './renderer.js';
import { drawClass, hasClassPic } from './classpic.js';
import { drawGear, hasGearPic } from './gearpic.js';

const { CS, H } = WORLD;
const PW = 288, PH = 192; // pixels (shown at about half that: sharp on a phone's dense screen)
const BASE = EST.base;
const LOT_I = 7; // the lot the land's pictures stand a building on: it lies inside one chunk, its front to the south
const cache = new Map(), queue = [];
let R = null, busy = false, idleTimer = 0;

// A picture of key ('land:manor', 'land:palisade', 'lair:dens', 'guild:vault'): a promise of an image URL, or of
// null when there is no such picture or this device cannot draw it.
export function picture(key) {
  if (cache.has(key)) return cache.get(key);
  const p = stored(key).then((url) => url || new Promise((res) => { queue.push({ key, res }); pump(); }));
  cache.set(key, p);
  return p;
}
// Kept on the device too (the browser's cache storage, apart from the game's own files), so each is drawn once.
// Raise PIC_V when a building or a room changes, and they are all drawn again.
const PIC_V = 2, STORE = 'pics-' + PIC_V, at = (key) => new URL('__pic/' + encodeURIComponent(key) + '.webp', document.baseURI).href;
let tidied = false;
async function stored(key) {
  try {
    if (typeof caches === 'undefined') return null;
    if (!tidied) { tidied = true; caches.keys().then((ks) => ks.filter((k) => k.startsWith('pics-') && k !== STORE).forEach((k) => caches.delete(k))).catch(() => {}); }
    const r = await (await caches.open(STORE)).match(at(key));
    return r ? URL.createObjectURL(await r.blob()) : null;
  } catch (e) { return null; }
}
function keep(key, url) {
  if (typeof caches === 'undefined') return;
  fetch(url).then((r) => r.blob()).then((b) => caches.open(STORE).then((c) => c.put(at(key), new Response(b, { headers: { 'content-type': b.type } })))).catch(() => {});
}
export const hasPicture = (key) => !!SCENES[key.split(':')[0]]?.(key.split(':')[1], true);

// Fill every [data-pic] in root with its picture as it comes (the element gets the image as its background and
// the class 'lit').
const fill = (el) => {
  if (el.dataset.picDone) return;
  el.dataset.picDone = '1';
  picture(el.dataset.pic).then((url) => { if (url && el.isConnected) { el.style.backgroundImage = `url(${url})`; el.classList.add('lit'); } });
};
export function fillPictures(root) {
  if (root) for (const el of root.querySelectorAll('[data-pic]')) fill(el);
}
// The same for a long list (the pack): a picture is drawn only once its line is on the screen, or nearly.
export function watchPictures(root) {
  if (!root) return null;
  if (typeof IntersectionObserver === 'undefined') { fillPictures(root); return null; }
  const eye = new IntersectionObserver((seen) => { for (const s of seen) if (s.isIntersecting) { eye.unobserve(s.target); fill(s.target); } }, { rootMargin: '160px' });
  for (const el of root.querySelectorAll('[data-pic]')) eye.observe(el);
  return eye;
}

function pump() {
  if (busy || !queue.length) return;
  busy = true;
  clearTimeout(idleTimer);
  const next = () => {
    const job = queue.shift();
    let url = null;
    try { url = draw(job.key); } catch (e) { console.warn('picture', job.key, e); }
    if (!url) cache.delete(job.key); else keep(job.key, url);
    job.res(url);
    if (queue.length) setTimeout(next, 0);
    else { busy = false; idleTimer = setTimeout(release, 8000); }
  };
  requestAnimationFrame(() => setTimeout(next, 0));
}
function release() {
  if (!R || busy) return;
  R.mat.forEach((m) => m.dispose());
  R.gl.dispose(); R.gl.forceContextLoss?.();
  R = null;
}

function begin() {
  if (R) return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
    gl.setPixelRatio(1); gl.setSize(PW, PH, false); gl.setClearColor(0x000000, 0);
    const U = {
      uSunDir: { value: new THREE.Vector3(0.45, 0.8, 0.55).normalize() }, uSunCol: { value: new THREE.Color(1.0, 0.94, 0.84) }, uAmb: { value: new THREE.Color(0.6, 0.63, 0.7) },
      uTorch: { value: new THREE.Color(1.0, 0.68, 0.36).multiplyScalar(0.8) }, uFogCol: { value: new THREE.Color(0.6, 0.7, 0.8) }, uFogNear: { value: 4000 }, uFogFar: { value: 5000 },
      uPlayer: { value: new THREE.Vector4(0, 0, 0, 0) }, uPlayerCol: { value: new THREE.Color(0, 0, 0) }, uTime: { value: 0 },
      uCutBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutY: { value: 9999 }, uLeafBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uLeafY: { value: 9999 }, uFocus: { value: new THREE.Vector4(0, 0, 0, 0) },
      uHaze: { value: new THREE.Color(1, 0.8, 0.6) }, uGrade: { value: 1 },
    };
    const mk = (opacity, extra = {}) => new THREE.ShaderMaterial({ vertexShader: TERRAIN_VS, fragmentShader: TERRAIN_FS, uniforms: { ...U, uOpacity: { value: opacity } }, ...extra });
    const mat = [mk(1), mk(0.72, { transparent: true, depthWrite: false, defines: { WATER: 1 } }), mk(1, { side: THREE.DoubleSide, defines: { CROSS: 1 } })];
    R = { gl, canvas, mat, U, cam: new THREE.PerspectiveCamera(30, PW / PH, 0.5, 400) };
    return true;
  } catch (e) { return false; }
}

// ------------------------------------------------------------------------------------------ a few chunks of world
const blankChunk = () => ({ cx: -99, cz: -99, data: new Uint8Array(CS * CS * H), biome: new Uint8Array(CS * CS), heights: new Int16Array(CS * CS), part: new Uint16Array(CS * CS), top: new Int16Array(CS * CS), version: 0 });
let BLANK = null;
class PicWorld {
  constructor() { this.X = EST.X; this.Z = EST.Z; this.c = new Map(); }
  getChunk(cx, cz) { return this.c.get(cx + cz * 64) || (BLANK ||= blankChunk()); }
  // paint(p) over the chunks that cover x0..x1, z0..z1 (world blocks)
  paint(x0, z0, x1, z1, paint, biome = BIOME.TOWN) {
    for (let cz = Math.floor(z0 / CS); cz <= Math.floor(z1 / CS); cz++) for (let cx = Math.floor(x0 / CS); cx <= Math.floor(x1 / CS); cx++) {
      const k = cx + cz * 64;
      let c = this.c.get(k);
      if (!c) { c = { ...blankChunk(), cx, cz }; c.biome.fill(biome); this.c.set(k, c); }
      paint(new Painter(c));
    }
  }
}

const LIGHT = {
  day: { amb: [0.46, 0.49, 0.56], sun: [0.92, 0.86, 0.76], torch: [0.6, 0.4, 0.22] },
  cellar: { amb: [0.4, 0.4, 0.44], sun: [0.78, 0.72, 0.62], torch: [0.9, 0.6, 0.32] },
  cave: { amb: [0.36, 0.35, 0.38], sun: [0.74, 0.66, 0.56], torch: [0.95, 0.62, 0.32] },
};
// mesh what was painted and draw it from the front (dir: from the middle of it toward the camera)
function shoot(w, dir, o = {}) {
  if (!begin()) return null;
  const scene = new THREE.Scene(), box = new THREE.Box3();
  for (const c of w.c.values()) {
    computeTop(c);
    const m = meshChunk(w, c.cx, c.cz);
    m && ['opaque', 'trans', 'cross'].forEach((part, j) => {
      const d = m[part];
      if (!d || !d.idx?.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3, true));
      geo.setAttribute('acol', new THREE.BufferAttribute(d.col, 3, true));
      geo.setAttribute('lit', new THREE.BufferAttribute(d.lit, 2, true));
      geo.setAttribute('apat', new THREE.BufferAttribute(d.pat, 1));
      geo.setIndex(new THREE.BufferAttribute(d.idx, 1));
      geo.computeBoundingBox();
      const mesh = new THREE.Mesh(geo, R.mat[j]);
      mesh.position.set(c.cx * CS, 0, c.cz * CS);
      if (part === 'trans') mesh.renderOrder = 2;
      mesh.updateMatrixWorld();
      scene.add(mesh);
      if (part !== 'opaque') return;
      if (o.above == null) { box.union(geo.boundingBox.clone().translate(mesh.position)); return; }
      // framed on what stands above the ground (the ground round it runs out of the picture)
      const P = d.pos, v = new THREE.Vector3();
      for (let i = 0; i < P.length; i += 3) if (P[i + 1] > o.above) box.expandByPoint(v.set(P[i] + mesh.position.x, P[i + 1], P[i + 2] + mesh.position.z));
    });
  }
  if (box.isEmpty()) return null;
  // frame it: every corner of its box inside the picture, with a little room round it
  const ctr = box.getCenter(new THREE.Vector3()), v = new THREE.Vector3(...dir).normalize(), cam = R.cam;
  if (o.lift) ctr.y += o.lift;
  const corners = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
  let d = box.getSize(new THREE.Vector3()).length();
  for (let it = 0; it < 6; it++) {
    cam.position.copy(ctr).addScaledVector(v, d); cam.lookAt(ctr); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let m = 0;
    for (const p of corners) { const q = p.clone().project(cam); m = Math.max(m, Math.abs(q.x), Math.abs(q.y)); }
    d *= 0.35 + 0.65 * (m / (o.fill || 0.92));
  }
  const L = LIGHT[o.light || 'day'];
  R.U.uAmb.value.setRGB(...L.amb); R.U.uSunCol.value.setRGB(...L.sun); R.U.uTorch.value.setRGB(...L.torch);
  R.gl.render(scene, cam);
  scene.traverse((ob) => ob.geometry?.dispose());
  try { return R.canvas.toDataURL('image/webp', 0.9); } catch (e) { return R.canvas.toDataURL(); }
}

// ------------------------------------------------------------------------------------------ the land's buildings
const r7 = lotRect(LOT_I);
function landScene(kind, test) {
  if (kind === 'palisade') return test ? true : palisade();
  if (test) return true;
  const S = lotPicture(LOT_I, kind);
  if (!S) return null;
  const w = new PicWorld(), r = r7;
  w.paint(r.x0 - 2, r.z0, r.x1 + 2, r.z1 + 4, (p) => {
    // the lot's ground, the lane in front of it, then the building and what stands round it
    for (let x = r.x0 - 1; x <= r.x1 + 1; x++) for (let z = r.z0; z <= r.z1 + 3; z++) {
      p.set(x, BASE - 1, z, B.DIRT);
      p.set(x, BASE, z, z > r.z1 + 1 ? B.PATH : B.GRASS);
    }
    S.paint(p, {});
  });
  return shoot(w, [0.55, 0.62, 1], { fill: 0.88, above: BASE + 1.2 });
}
function palisade() {
  const w = new PicWorld(), x0 = 36, z0 = 66, n = 13;
  w.paint(x0 - 2, z0 - 2, x0 + n + 2, z0 + n, (p) => {
    for (let x = x0 - 1; x <= x0 + n + 1; x++) for (let z = z0 - 1; z <= z0 + n - 2; z++) {
      p.set(x, BASE - 1, z, B.DIRT);
      p.set(x, BASE, z, Math.abs(x - (x0 + 6)) <= 1 && z > z0 ? B.PATH : B.GRASS);
    }
    // a stretch of the wall with its gate on the road, and the corner it turns
    const post = (x, z, gate) => { for (let y = BASE + 1; y <= BASE + 4; y++) p.set(x, y, z, gate ? (y === BASE + 4 ? B.LOG : 0) : B.LOG); if (!gate) p.set(x, BASE + 5, z, (x + z) % 2 ? B.FENCE : 0); };
    for (let x = x0; x <= x0 + n; x++) post(x, z0, Math.abs(x - (x0 + 6)) <= 2);
    for (let z = z0; z <= z0 + 7; z++) post(x0, z, false);
    p.set(x0 + 3, BASE + 1, z0 + 3, B.LOG); p.set(x0 + 4, BASE + 1, z0 + 3, B.LOG); p.set(x0 + 3, BASE + 2, z0 + 3, B.LOG);
  });
  return shoot(w, [0.6, 0.7, 1]);
}

// ------------------------------------------------------------------------------------------ rooms, cut away
// A room 7 wide and 5 deep with its back and left walls (the camera looks in from the front right), furnished by
// fill(put, cut): put(x, y, z, block) from the room's own corner (y 1 is the first block above its floor).
const OX = 40, OZ = 72;
function room(style, fill, o = {}) {
  const w = new PicWorld(), cave = style === 'cave', yard = style === 'yard';
  w.paint(OX - 8, OZ - 8, OX + 10, OZ + 7, (p) => {
    const at = (x, y, z, b) => p.set(OX + x, BASE + y, OZ + z, b);
    for (let x = -1; x <= 7; x++) for (let z = -1; z <= 4; z++) {
      for (let y = o.deep ? -2 : 0; y < 0; y++) at(x, y, z, B.STONE);
      const q = hash2(x, z, 71);
      at(x, 0, z, cave ? (q < 0.25 ? B.GRAVEL : q < 0.45 ? B.DIRT : B.STONE) : yard ? (q < 0.25 ? B.PATH : B.GRASS) : B.PLANKS);
    }
    if (yard) { for (let x = -1; x <= 7; x++) at(x, 1, -1, B.FENCE); for (let z = -1; z <= 4; z++) at(-1, 1, z, B.FENCE); }
    else {
      for (let x = -1; x <= 7; x++) for (let z = -1; z <= 4; z++) {
        if (x !== -1 && z !== -1) continue;
        const top = cave ? 2 + Math.floor(hash2(x, z, 73) * 3) : 3;
        for (let y = 1; y <= top; y++) at(x, y, z, cave ? (hash2(x * 7 + y, z, 75) < 0.25 ? B.COBBLE : B.STONE) : y === 1 ? B.COBBLE : B.STONEBRICK);
      }
    }
    fill(at, (x, y, z) => at(x, y, z, 0));
  }, yard ? BIOME.TOWN : BIOME.PLAINS);
  return shoot(w, [0.85, 0.85, 1], { fill: 1.1, light: cave ? 'cave' : yard ? 'day' : 'cellar', ...o });
}
const bed = (put, x, z) => { put(x, 1, z, B.BED); put(x, 1, z + 1, B.BED); };
const each = (list, b, put, y = 1) => { for (const [x, z, yy] of list) put(x, yy ?? y, z, b); };
const LAIR = {
  dens: (put) => { bed(put, 0, 0); bed(put, 2, 0); bed(put, 4, 0); put(0, 1, 3, B.BED); put(1, 1, 3, B.BED); each([[6, 0], [6, 1]], B.HAY, put); put(4, 1, 3, B.CAMPFIRE); put(6, 1, 4, B.BONE); put(3, 2, 0, B.LANTERN); },
  larder: (put) => { each([[0, 0], [1, 0], [0, 0, 2]], B.BARREL, put); each([[2, 0], [2, 0, 2], [5, 3]], B.SACKS, put); put(3, 1, 0, B.APPLES); each([[4, 0], [5, 0]], B.SHELF, put); put(6, 1, 0, B.POTS); each([[0, 2], [0, 3], [0, 2, 2]], B.CRATE, put); put(3, 1, 3, B.TABLE); put(3, 2, 3, B.APPLES); },
  armoury: (put) => { each([[1, 0], [2, 0], [3, 0]], B.RACK, put); each([[0, 2], [0, 4], [5, 0]], B.ARMORSTAND, put); put(3, 1, 3, B.ANVIL); put(6, 1, 0, B.CRATE); put(5, 1, 3, B.BARREL); put(4, 2, 0, B.LANTERN); },
  hoard: (put) => { put(0, 1, 0, B.CRYSTAL); each([[1, 0], [3, 0], [4, 4]], B.CHEST, put); each([[2, 0], [2, 1], [1, 1], [3, 1], [4, 2], [2, 3]], B.COINS, put); each([[5, 0], [6, 0], [5, 0, 2], [6, 1], [5, 1]], B.GOLD, put); put(0, 1, 3, B.STRONGBOX); },
  traps: (put, cut) => {
    for (let x = 1; x <= 3; x++) for (let z = 1; z <= 2; z++) { cut(x, 0, z); cut(x, -1, z); }
    each([[1, 1], [3, 1], [2, 2], [1, 2]], B.FENCE, put, -1); put(2, -1, 1, B.BONE); put(3, -1, 2, B.BONE);
    for (const x of [5, 6]) { cut(x, 0, 3); cut(x, -1, 3); put(x, -1, 3, B.FENCE); }
    put(5, 1, 1, B.ROCKS); put(0, 1, 0, B.CRATE); put(5, 1, 0, B.RACK); put(4, 2, 0, B.LANTERN);
  },
  walls: (put) => {
    for (let x = 0; x <= 6; x++) { if (x === 3) continue; put(x, 1, 2, B.STONEBRICK); put(x, 2, 2, B.STONEBRICK); if (x % 2 === 0) put(x, 3, 2, B.STONEBRICK); }
    put(3, 3, 2, B.LOG); put(2, 3, 2, B.STONEBRICK); put(4, 3, 2, B.STONEBRICK);
    each([[1, 4], [5, 4]], B.FENCE, put); each([[0, 0], [1, 0], [0, 0, 2]], B.CRATE, put); put(5, 1, 0, B.BARREL); put(3, 2, 0, B.LANTERN);
  },
  cells: (put) => {
    for (let x = 0; x <= 6; x++) for (let y = 1; y <= 3; y++) put(x, y, 2, x === 3 ? B.STONE : (x === 1 || x === 5) && y === 2 ? 0 : B.CELL_BARS);
    each([[3, 0], [3, 1], [3, 0, 2], [3, 1, 2]], B.STONE, put);
    each([[0, 0], [4, 0]], B.HAY, put); put(2, 1, 1, B.BONE); put(6, 1, 0, B.POTS); put(1, 1, 4, B.BENCH); put(5, 1, 4, B.TABLE);
  },
  tunnel: (put) => {
    // a passage out through the back wall, shored with timber, into the dark
    for (let z = -1; z >= -6; z--) for (let x = 1; x <= 5; x++) for (let y = 0; y <= 4; y++) {
      const edge = x === 1 || x === 5 || y === 4;
      put(x, y, z, y === 0 ? B.GRAVEL : edge ? (z % 3 === -1 && y < 4 ? B.LOG : y === 4 && z % 3 === -1 ? B.PLANKS : B.STONE) : 0);
    }
    for (let x = 1; x <= 5; x++) put(x, 4, -1, B.LOG);
    each([[0, 1], [6, 2], [5, 4], [1, 3]], B.ROCKS, put); put(3, 3, -3, B.LANTERN); put(6, 1, 0, B.BARREL);
  },
};
const GUILD = {
  barracks: (put) => { bed(put, 0, 0); bed(put, 2, 0); bed(put, 4, 0); each([[0, 2], [2, 2]], B.CHEST, put); put(5, 1, 3, B.TABLE); each([[4, 3], [6, 3]], B.CHAIR, put); put(6, 1, 0, B.RACK); put(1, 2, 0, B.LANTERN); },
  infirmary: (put) => { bed(put, 0, 0); bed(put, 2, 0); each([[4, 0], [5, 0]], B.SHELF, put); put(6, 1, 0, B.POTS); put(2, 1, 3, B.TABLE); put(2, 2, 3, B.POTS); put(1, 1, 3, B.CHAIR); put(6, 1, 2, B.ALCHEMY); put(0, 1, 3, B.BARREL); put(3, 2, 0, B.LANTERN); },
  workshop: (put) => { put(0, 1, 0, B.FORGE); put(2, 1, 1, B.ANVIL); put(3, 1, 0, B.ALCHEMY); put(5, 1, 0, B.KITCHEN); put(6, 1, 0, B.BARREL); put(0, 1, 3, B.CRATE); put(0, 1, 4, B.SACKS); put(4, 1, 3, B.TABLE); },
  yard: (put) => { each([[1, 2], [3, 2]], B.DUMMY, put); each([[5, 1], [6, 3]], B.TARGET, put); each([[0, 0], [1, 0]], B.RACK, put); put(0, 1, 3, B.BENCH); put(5, 1, 4, B.BARREL); },
  office: (put) => { each([[0, 0], [1, 0], [0, 0, 2], [1, 0, 2]], B.BOOKSHELF, put); put(3, 1, 0, B.BOARD); put(3, 1, 2, B.DESK); put(3, 1, 3, B.CHAIR); for (let x = 2; x <= 4; x++) for (let z = 1; z <= 4; z++) put(x, 0, z, B.CARPET); put(6, 1, 0, B.STRONGBOX); put(6, 1, 3, B.BENCH); put(5, 2, 0, B.LANTERN); },
  vault: (put) => { each([[1, 0], [3, 0]], B.STRONGBOX, put); each([[4, 0], [0, 3]], B.CHEST, put); each([[2, 0], [2, 1], [1, 1], [3, 1], [4, 2]], B.COINS, put); each([[5, 0], [6, 0], [5, 0, 2], [6, 1]], B.GOLD, put); for (let z = 0; z <= 4; z++) for (let y = 1; y <= 3; y++) put(7, y, z, z === 2 && y === 3 ? B.STONEBRICK : z === 2 && y === 2 ? 0 : B.CELL_BARS); put(2, 2, 0, B.LANTERN); },
};
const SCENES = {
  land: landScene,
  lair: (k, test) => (LAIR[k] ? test || room('cave', LAIR[k], k === 'traps' ? { deep: true } : {}) : null),
  class: (k, test) => (hasClassPic(k) ? test || (begin() ? drawClass(R, k) : null) : null), // a job class's weapons (render/classpic.js)
  item: (k, test) => (hasGearPic(k) ? test || (begin() ? drawGear(R, k) : null) : null), // a piece of equipment (render/gearpic.js)
  guild: (k, test) => (GUILD[k] ? test || room(k === 'yard' ? 'yard' : 'cellar', GUILD[k]) : null),
};
function draw(key) {
  const [kind, id] = key.split(':');
  return SCENES[kind]?.(id) || null;
}
