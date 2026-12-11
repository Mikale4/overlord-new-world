// The Roblox build's renderer. It answers the same calls as js/render/renderer.js, so the game runs unchanged, but it
// draws with Parts (through ./bridge.js) instead of WebGL:
//   - the land: each chunk's blocks merged into boxes (js/render/boxes.js), its plants as crossed slabs and its props
//     as the boxes of their small voxels; a building you are inside is cut away above head height, as on the web
//   - everything else: the game still builds its people, beasts and effects as a three.js scene; every frame this
//     walks that scene and mirrors each visible mesh as a set of Parts (a voxel model as the boxes of its voxels, a
//     box, ball, cylinder, disc or ring as one or a few Parts), moving them as the meshes move
//   - the camera, and the light, fog, clouds and rain as Roblox's own (Lighting, Atmosphere, Clouds)
import * as THREE from '../../../vendor/three/three.module.min.js';
import { WORLD } from '../../../js/world/geo.js';
import { clamp, lerp, smoothstep } from '../../../js/core/math.js';
import { viewChunks } from '../../../js/render/quality.js';
import { chunkBoxes, gridBoxes, BOX, KIND } from '../../../js/render/boxes.js';
import { propVoxels, propSegVoxels, PROP_N } from '../../../js/world/props.js';
import * as RB from './bridge.js';

const { PART, SHAPE } = RB;
const { CS } = WORLD;
const LEAFY = 9; // render/boxes.js MATERIALS: LeafyGrass, the leaves' material (what setLeafCut takes away)

// A part list from boxes (render/boxes.js: corners, colour, material, kind), scaled by k and moved by (ox, oy, oz)
function boxParts(out, boxes, k = 1, ox = 0, oy = 0, oz = 0) {
  for (let i = 0; i < boxes.length; i += BOX) {
    const x0 = boxes[i], y0 = boxes[i + 1], z0 = boxes[i + 2], x1 = boxes[i + 3], y1 = boxes[i + 4], z1 = boxes[i + 5];
    out.push(ox + (x0 + x1) / 2 * k, oy + (y0 + y1) / 2 * k, oz + (z0 + z1) / 2 * k, (x1 - x0) * k, (y1 - y0) * k, (z1 - z0) * k,
      0, 0, 0, boxes[i + 6], boxes[i + 7], boxes[i + 8], SHAPE.BLOCK);
  }
  return out;
}

// the parts of a prop's shape in its block (0..1 on each side), by the shape's key
const PROPS = new Map();
function propParts(id, key, ctx) {
  let l = PROPS.get(key);
  if (!l) { const g = propVoxels(id, ctx); l = boxParts([], gridBoxes((fn) => g.each(fn)), 1 / PROP_N); PROPS.set(key, l); }
  return l;
}
function segParts(kind) {
  const key = 'seg:' + kind;
  let l = PROPS.get(key);
  if (!l) { const g = propSegVoxels(kind); l = boxParts([], gridBoxes((fn) => g.each(fn)), 1 / PROP_N); PROPS.set(key, l); }
  return l;
}
function addAt(out, l, x, y, z) {
  for (let i = 0; i < l.length; i += PART) {
    out.push(l[i] + x, l[i + 1] + y, l[i + 2] + z);
    for (let j = 3; j < PART; j++) out.push(l[i + j]);
  }
}

// Everything a chunk shows, as one part list in world space. far: no plants (they are small, and many).
export function chunkParts(world, cx, cz, far = false) {
  const { boxes, plants, props } = chunkBoxes(world, cx, cz);
  const out = boxParts([], boxes);
  if (!far) {
    for (let i = 0; i < plants.length; i += 6) {
      const x = plants[i] + 0.5, y = plants[i + 1], z = plants[i + 2] + 0.5, h = plants[i + 4], col = plants[i + 5];
      for (const turn of [Math.PI / 4, -Math.PI / 4]) out.push(x, y + h / 2, z, 0.9, h, 0.06, 0, turn, 0, col, 0, KIND.SOLID, SHAPE.BLOCK);
    }
  }
  for (let i = 0; i < props.length; i += 6) {
    const x = props[i], y = props[i + 1], z = props[i + 2], id = props[i + 3], key = props[i + 4], ctx = props[i + 5];
    addAt(out, propParts(id, key, ctx), x, y, z);
    // a lantern's chain up to its ceiling, a lamp's post down to the ground (as the web build's mesher draws them)
    for (let j = 1; j <= (ctx.chain || 0); j++) addAt(out, segParts('chain'), x, y + j, z);
    for (let j = 1; j <= (ctx.post || 0); j++) addAt(out, segParts(j === ctx.post ? 'foot' : 'post'), x, y - j, z);
  }
  return out;
}

// A part list with a region taken out: everything above y within x0..x1, z0..z1 (only parts for which keep(i) says
// so are cut; turned parts are kept or dropped whole by their centre). Parts cut through are split into the pieces
// that stay: the part below y, and the four sides of the region above it.
export function cutParts(list, cut, only = null) {
  const out = [];
  const piece = (i, ax, ay, az, bx, by, bz) => {
    if (bx - ax < 1e-6 || by - ay < 1e-6 || bz - az < 1e-6) return;
    out.push((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, bx - ax, by - ay, bz - az);
    for (let j = 6; j < PART; j++) out.push(list[i + j]);
  };
  for (let i = 0; i < list.length; i += PART) {
    const cx = list[i], cy = list[i + 1], cz = list[i + 2], hx = list[i + 3] / 2, hy = list[i + 4] / 2, hz = list[i + 5] / 2;
    const turned = list[i + 6] || list[i + 7] || list[i + 8];
    const x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
    const outside = (only && !only(list, i)) || y1 <= cut.y || x1 <= cut.x0 || x0 >= cut.x1 || z1 <= cut.z0 || z0 >= cut.z1;
    if (outside) { for (let j = 0; j < PART; j++) out.push(list[i + j]); continue; }
    if (turned) { if (cy < cut.y || cx < cut.x0 || cx > cut.x1 || cz < cut.z0 || cz > cut.z1) for (let j = 0; j < PART; j++) out.push(list[i + j]); continue; }
    piece(i, x0, y0, z0, x1, Math.min(y1, cut.y), z1);
    const ya = Math.max(y0, cut.y);
    piece(i, x0, ya, z0, Math.min(x1, cut.x0), y1, z1);
    piece(i, Math.max(x0, cut.x1), ya, z0, x1, y1, z1);
    const xa = Math.max(x0, cut.x0), xb = Math.min(x1, cut.x1);
    piece(i, xa, ya, z0, xb, y1, Math.min(z1, cut.z0));
    piece(i, xa, ya, Math.max(z0, cut.z1), xb, y1, z1);
  }
  return out;
}

// --------------------------------------------------------------------------------------------- the scene's meshes
const BB = new THREE.Box3();
const hexOf = (c) => (c ? c.getHex() : 0xffffff);
// A mesh's geometry as a part list in the mesh's own space, or null when it cannot be drawn with Parts.
export function geometryParts(geo) {
  const vox = geo.userData?.vox;
  if (vox) {
    const { grid, s, off, yaw } = vox;
    const cy = Math.cos(-yaw), sy = Math.sin(-yaw), out = [];
    const boxes = gridBoxes((fn) => grid.each(fn));
    for (let i = 0; i < boxes.length; i += BOX) {
      // voxels are centred on whole numbers: a box over cells x0..x1 spans x0 - 0.5 .. x1 - 0.5
      const px = (boxes[i] + boxes[i + 3]) / 2 - 0.5 - off[0], py = (boxes[i + 1] + boxes[i + 4]) / 2 - 0.5 - off[1], pz = (boxes[i + 2] + boxes[i + 5]) / 2 - 0.5 - off[2];
      out.push((px * cy + pz * sy) * s, py * s, (-px * sy + pz * cy) * s, (boxes[i + 3] - boxes[i]) * s, (boxes[i + 4] - boxes[i + 1]) * s, (boxes[i + 5] - boxes[i + 2]) * s,
        0, -yaw, 0, boxes[i + 6], boxes[i + 7], boxes[i + 8], SHAPE.BLOCK);
    }
    return out;
  }
  if (!geo.attributes?.position) return null;
  if (!geo.boundingBox) geo.computeBoundingBox();
  BB.copy(geo.boundingBox);
  const c = BB.getCenter(new THREE.Vector3()), d = BB.getSize(new THREE.Vector3());
  const p = geo.parameters || {};
  const white = 0xffffff, thin = 0.02;
  // which axis a flat shape faces (its thinnest side): rotations take a part's own y (a disc's axis) to it
  const flatAxis = d.y < 1e-4 ? 'y' : d.x < 1e-4 ? 'x' : 'z';
  const toAxis = { y: [0, 0, 0], z: [Math.PI / 2, 0, 0], x: [0, 0, Math.PI / 2] }[flatAxis];
  switch (geo.type) {
    case 'SphereGeometry': { const r = Math.max(d.x, d.y, d.z); return [c.x, c.y, c.z, r, r, r, 0, 0, 0, white, 0, KIND.SOLID, SHAPE.BALL]; }
    case 'CylinderGeometry': return [c.x, c.y, c.z, d.x, d.y, d.z, 0, 0, 0, white, 0, KIND.SOLID, SHAPE.CYLINDER];
    case 'CircleGeometry': {
      const r = Math.max(d.x, d.y, d.z);
      return [c.x, c.y, c.z, r, thin, r, ...toAxis, white, 0, KIND.SOLID, SHAPE.CYLINDER];
    }
    case 'RingGeometry': case 'TorusGeometry': {
      // a ring of short slabs round the circle, in the plane it lies in
      const r0 = geo.type === 'RingGeometry' ? p.innerRadius ?? 0.5 : (p.radius ?? 1) - (p.tube ?? 0.4);
      const r1 = geo.type === 'RingGeometry' ? p.outerRadius ?? 1 : (p.radius ?? 1) + (p.tube ?? 0.4);
      const t0 = p.thetaStart ?? 0, tl = geo.type === 'RingGeometry' ? p.thetaLength ?? Math.PI * 2 : p.arc ?? Math.PI * 2;
      const rm = (r0 + r1) / 2, n = Math.max(3, Math.round(16 * tl / (Math.PI * 2))), step = tl / n, out = [];
      const depth = geo.type === 'TorusGeometry' ? r1 - r0 : thin;
      for (let k = 0; k < n; k++) {
        const a = t0 + step * (k + 0.5), u = Math.cos(a) * rm, v = Math.sin(a) * rm, len = 2 * rm * Math.sin(step / 2) * 1.08;
        // in the xy plane (as made): along the circle is the part's x, across it y, through the plane z
        if (flatAxis === 'z') out.push(u, v, 0, len, r1 - r0, depth, 0, 0, a + Math.PI / 2, white, 0, KIND.SOLID, SHAPE.BLOCK);
        else if (flatAxis === 'y') out.push(u, 0, -v, len, depth, r1 - r0, 0, a + Math.PI / 2, 0, white, 0, KIND.SOLID, SHAPE.BLOCK);
        else out.push(0, v, u, depth, r1 - r0, len, a + Math.PI / 2, 0, 0, white, 0, KIND.SOLID, SHAPE.BLOCK);
      }
      return out;
    }
    default: {
      // a box, plane, shape or anything else: its bounds, in its vertices' average colour if they have colours
      let col = white;
      const C = geo.attributes.color;
      if (C && C.count) {
        let r = 0, g = 0, b = 0;
        for (let k = 0; k < C.count; k++) { r += C.getX(k); g += C.getY(k); b += C.getZ(k); }
        col = new THREE.Color(r / C.count, g / C.count, b / C.count).getHex();
      }
      return [c.x, c.y, c.z, Math.max(d.x, thin), Math.max(d.y, thin), Math.max(d.z, thin), 0, 0, 0, col, 0, KIND.SOLID, SHAPE.BLOCK];
    }
  }
}

const M4 = new THREE.Matrix4(), COL = new THREE.Color();

export class Renderer {
  constructor(canvas, settings) {
    this.settings = settings;
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.08, 900);
    this.terrain = new THREE.Group(); // (the land is drawn apart from the scene; kept for code that looks for it)
    this.scene.add(this.terrain);
    // the lights the game turns up and down in its scenes (their intensities scale Roblox's light)
    this.sun = new THREE.DirectionalLight(0xffffff, 1.6);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x50402a, 0.9);
    this.playerLamp = new THREE.PointLight(0xffb060, 0, 9, 1.4);
    this.flash = 0;
    this.frame = 0;
    this.land = RB.folder('Land');
    this.root = RB.folder('Scene');
    this.chunks = new Map(); // key -> {folder, list (uncut), far, cut: the cut it was drawn with}
    this.things = new Map(); // mesh -> what draws it
    this.templates = new Map(); // geometry -> template id (0: not drawn)
    this.cut = null; this.leaf = null;
    this.env = { hour: 12, fog: 0x8899aa, near: 50, far: 160, amb: 0x808080, sun: 0xffffff, cloud: 0, rain: 0 };
    this.skipped = new Set(); // kinds of objects not drawn (sprites, lines), for the tests
    this.resize();
    if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const [w, h] = RB.viewport();
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  applyLook() {}
  setPixelRatio() {}
  viewDist() { return viewChunks(this.settings) * CS + 8; }

  // The light of the hour and the weather, as the web build works it out (its sky and fog colours), for Roblox's
  // Lighting to show.
  updateEnv(hours, weather, opts = {}) {
    const a = ((hours - 6) / 24) * Math.PI * 2;
    const sd = new THREE.Vector3(Math.cos(a), Math.sin(a), 0.32).normalize();
    const day = smoothstep(-0.1, 0.22, sd.y);
    const dusk = clamp(1 - Math.abs(sd.y) / 0.28, 0, 1) * smoothstep(-0.25, 0.0, sd.y);
    const rain = weather.rain || 0, cloud = Math.max(weather.cloud || 0, rain), fogW = weather.fog || 0;
    const mist = clamp(Math.max(fogW, opts.mist || 0), 0, 1);
    const nv = opts.nightVision || 0;
    const sunCol = new THREE.Color().setRGB(1.0, 0.94, 0.84).lerp(new THREE.Color(1.0, 0.55, 0.3), dusk).multiplyScalar(lerp(0.32, 1.05, day) * (1 - cloud * 0.6));
    if (day < 0.05) sunCol.setRGB(0.26, 0.31, 0.45).multiplyScalar(1 - cloud * 0.7);
    const amb = new THREE.Color(0.08, 0.09, 0.15).lerp(new THREE.Color(0.58, 0.62, 0.7), day).lerp(new THREE.Color(0.5, 0.5, 0.52).multiplyScalar(0.4 + day * 0.6), cloud * 0.5);
    if (nv) amb.lerp(new THREE.Color(0.32, 0.36, 0.42), nv * (1 - day));
    const hor = new THREE.Color(0.04, 0.05, 0.1).lerp(new THREE.Color(0.68, 0.78, 0.9), day).lerp(new THREE.Color(0.95, 0.52, 0.28), dusk * 0.8);
    hor.lerp(new THREE.Color(0.45, 0.48, 0.52).multiplyScalar(0.25 + 0.75 * day), cloud * 0.6);
    const mistCol = new THREE.Color(0.52, 0.52, 0.55).multiplyScalar(0.2 + 0.8 * day);
    const fogCol = hor.clone().lerp(mistCol, mist);
    const cave = clamp(opts.cave || 0, 0, 1);
    if (cave) {
      fogCol.lerp(new THREE.Color(0.035, 0.03, 0.03), cave);
      sunCol.lerp(new THREE.Color(0.3, 0.22, 0.14), cave);
      amb.lerp(new THREE.Color(0.5, 0.44, 0.38).lerp(new THREE.Color(0.5, 0.54, 0.6), nv), cave);
    }
    const far = this.viewDist() * (1 - mist * 0.72) * (1 - rain * 0.3);
    const gain = this.settings.filmLook !== false ? 1.3 : 1;
    this.sun.intensity = 1.5 * gain; this.hemi.intensity = 1.2 * gain;
    this.env = { hour: hours, fog: fogCol.getHex(), near: far * (mist > 0.3 ? 0.05 : 0.45), far, amb: amb.getHex(), sun: sunCol.getHex(),
      cloud, rain: opts.shelter ? 0 : rain, cave, gain };
    this.storm = !!weather.storm;
  }
  update(dt) {
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
    if (this.storm && Math.random() < dt * 0.06) this.flash = 1;
  }

  // box = {x0, z0, x1, z1} in world units, or null to draw everything.
  setCutaway(box, y) {
    const cut = box ? { x0: box.x0, z0: box.z0, x1: box.x1, z1: box.z1, y } : null;
    if (sameCut(cut, this.cut)) return;
    const was = this.cut;
    this.cut = cut;
    this.recut(was, cut);
  }
  // Leaves over a fight: inside box (whole blocks), every leaf at y and above is not drawn (null: draw them all).
  setLeafCut(box, y) {
    const leaf = box ? { x0: box.x0, z0: box.z0, x1: box.x1, z1: box.z1, y } : null;
    if (sameCut(leaf, this.leaf)) return;
    const was = this.leaf;
    this.leaf = leaf;
    this.recut(was, leaf);
  }
  setPlayerLight(pos, radius) { this.playerLamp.position.set(pos.x, pos.y + 1.6, pos.z); this.playerLamp.intensity = radius > 0 ? 2.2 : 0; }
  // redraw the chunks a cut covered or covers now
  recut(a, b) {
    for (const [k, ch] of this.chunks) {
      const x0 = (k % 64) * CS, z0 = Math.floor(k / 64) * CS;
      const hits = (c) => c && c.x1 > x0 && c.x0 < x0 + CS && c.z1 > z0 && c.z0 < z0 + CS;
      if (hits(a) || hits(b)) this.drawChunk(k, ch);
    }
  }

  // Build, rebuild and drop chunks around a point within a time budget (as the web renderer does).
  updateChunks(world, px, pz, budgetMs = 6) {
    const R = viewChunks(this.settings);
    const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS);
    const need = [];
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const cx = pcx + dx, cz = pcz + dz;
      if (cx < 0 || cz < 0 || cx >= (world.X || WORLD.X) / CS || cz >= (world.Z || WORLD.Z) / CS) continue;
      if (dx * dx + dz * dz > (R + 0.5) * (R + 0.5)) continue;
      const k = cx + cz * 64;
      const ch = this.chunks.get(k);
      const far = this.settings.detailed === false || dx * dx + dz * dz > 2;
      if (!ch || world.dirty.has(k)) need.push({ cx, cz, k, far, d: dx * dx + dz * dz - (ch ? 0 : 1000) });
      else if (ch.far !== far) need.push({ cx, cz, k, far, d: dx * dx + dz * dz + 400 });
    }
    need.sort((a, b) => a.d - b.d);
    const t0 = performance.now();
    let built = 0;
    for (const n of need) {
      if (built > 0 && performance.now() - t0 > budgetMs) break;
      RB.heavy(() => this.buildChunk(world, n.cx, n.cz, n.far));
      world.dirty.delete(n.k);
      built++;
    }
    for (const k of [...this.chunks.keys()]) {
      const dx = k % 64 - pcx, dz = Math.floor(k / 64) - pcz;
      if (dx * dx + dz * dz > (R + 1) * (R + 1)) this.dropChunk(k);
    }
    // (kept for the loading screen: how many chunks around the view are still to build)
    this.left = need.length - built;
    return this.left;
  }
  buildChunk(world, cx, cz, far = false) {
    const k = cx + cz * 64;
    const ch = { folder: 0, list: chunkParts(world, cx, cz, far), far };
    this.drawChunk(k, ch);
    this.chunks.set(k, ch);
  }
  // (re)draws a chunk's parts with the cuts as they are now
  drawChunk(k, ch) {
    let list = ch.list;
    if (this.cut) list = cutParts(list, this.cut);
    if (this.leaf) list = cutParts(list, this.leaf, (l, i) => l[i + 10] === LEAFY);
    const old = ch.folder;
    ch.folder = RB.folder('Chunk ' + (k % 64) + ',' + Math.floor(k / 64), this.land);
    RB.parts(ch.folder, list);
    if (old) RB.destroy(old);
  }
  dropChunk(k) { const ch = this.chunks.get(k); if (ch) { RB.destroy(ch.folder); this.chunks.delete(k); } }
  clearChunks() { for (const k of [...this.chunks.keys()]) this.dropChunk(k); }

  // Every frame: the camera, the light, and the scene's meshes as Parts.
  render() {
    this.frame++;
    this.scene.updateMatrixWorld();
    if (!this.camera.parent) this.camera.updateMatrixWorld();
    const e = this.camera.matrixWorld.elements;
    RB.camera(e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14], this.camera.fov);
    const E = this.env, bright = (this.sun.intensity / (1.5 * (E.gain || 1))) || 0;
    RB.light(E.hour, E.fog, E.near, E.far, E.amb, E.sun, bright, E.cloud, E.rain, this.flash, this.settings.filmLook !== false ? 1 : 0);
    this.walk(this.scene);
    // what was not seen this frame is hidden, and let go after a few seconds out of sight
    for (const [o, r] of this.things) {
      if (r.seen === this.frame) continue;
      if (r.on) { this.showThing(r, false); }
      if (this.frame - r.seen > 300) { this.dropThing(r); this.things.delete(o); }
    }
    RB.flush();
  }
  walk(o) {
    if (!o.visible) return;
    if (o.isMesh) this.drawMesh(o);
    else if (o.isSprite || o.isLine || o.isPoints) this.skipped.add(o.type);
    const ch = o.children;
    for (let i = 0; i < ch.length; i++) this.walk(ch[i]);
  }
  templateOf(geo) {
    let t = this.templates.get(geo);
    if (t === undefined) {
      const l = geo.userData?.voxWith ? null : geometryParts(geo);
      t = l && l.length ? RB.template(l) : 0;
      this.templates.set(geo, t);
    }
    return t;
  }
  drawMesh(o) {
    let r = this.things.get(o);
    if (r && r.geo !== o.geometry) { this.dropThing(r); r = null; }
    if (!r) { r = { geo: o.geometry, tid: this.templateOf(o.geometry), ids: [], ms: [], on: false, seen: 0, tint: null }; this.things.set(o, r); }
    r.seen = this.frame;
    if (!r.tid) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mat && mat.visible === false) { if (r.on) this.showThing(r, false); return; }
    if (o.isInstancedMesh) {
      const n = o.count, arr = o.instanceMatrix.array;
      while (r.ids.length < n) { r.ids.push(RB.instance(r.tid, this.root)); r.ms.push(null); }
      for (let i = 0; i < r.ids.length; i++) {
        if (i >= n) { RB.show(r.ids[i], false); continue; }
        M4.fromArray(arr, i * 16).premultiply(o.matrixWorld);
        this.place(r, i, M4.elements);
        RB.show(r.ids[i], true);
        if (o.instanceColor) { o.getColorAt(i, COL); this.tintOne(r.ids[i], mat, COL); }
        else this.tintOne(r.ids[i], mat, null);
      }
      r.on = true;
      return;
    }
    if (!r.ids.length) { r.ids.push(RB.instance(r.tid, this.root)); r.ms.push(null); }
    this.place(r, 0, o.matrixWorld.elements);
    if (!r.on) this.showThing(r, true);
    // the material's colour, glow and opacity, sent when they change
    const c = mat?.color, em = mat?.emissive, k = mat?.emissiveIntensity ?? 1;
    const op = mat && mat.transparent ? mat.opacity : 1;
    const t = r.tint || (r.tint = [NaN, 0, 0, 0, 0, 0, 0]);
    const cr = c ? c.r : 1, cg = c ? c.g : 1, cb = c ? c.b : 1, er = em ? em.r * k : 0, eg = em ? em.g * k : 0, eb = em ? em.b * k : 0;
    if (t[0] !== cr || t[1] !== cg || t[2] !== cb || t[3] !== er || t[4] !== eg || t[5] !== eb || t[6] !== op) {
      t[0] = cr; t[1] = cg; t[2] = cb; t[3] = er; t[4] = eg; t[5] = eb; t[6] = op;
      RB.tint(r.ids[0], cr, cg, cb, er, eg, eb, op);
    }
  }
  tintOne(id, mat, col) {
    const c = mat?.color, op = mat && mat.transparent ? mat.opacity : 1;
    RB.tint(id, (c ? c.r : 1) * (col ? col.r : 1), (c ? c.g : 1) * (col ? col.g : 1), (c ? c.b : 1) * (col ? col.b : 1), 0, 0, 0, op);
  }
  // moves one of a thing's instances when its matrix has changed
  place(r, i, e) {
    let m = r.ms[i];
    if (m && m[0] === e[0] && m[1] === e[1] && m[2] === e[2] && m[3] === e[4] && m[4] === e[5] && m[5] === e[6] && m[6] === e[8] && m[7] === e[9] && m[8] === e[10] && m[9] === e[12] && m[10] === e[13] && m[11] === e[14]) return;
    if (!m) m = r.ms[i] = [];
    m[0] = e[0]; m[1] = e[1]; m[2] = e[2]; m[3] = e[4]; m[4] = e[5]; m[5] = e[6]; m[6] = e[8]; m[7] = e[9]; m[8] = e[10]; m[9] = e[12]; m[10] = e[13]; m[11] = e[14];
    RB.move(r.ids[i], e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]);
  }
  showThing(r, on) { r.on = on; for (const id of r.ids) RB.show(id, on); }
  dropThing(r) { for (const id of r.ids) RB.destroy(id); r.ids = []; r.ms = []; r.on = false; }
}
function sameCut(a, b) {
  if (!a || !b) return a === b;
  return a.x0 === b.x0 && a.z0 === b.z0 && a.x1 === b.x1 && a.z1 === b.z1 && a.y === b.y;
}

export { THREE };
