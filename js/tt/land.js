// Trap Trick's places as this game draws them: what tools/bake_tt.mjs baked from her own game's town, Wonder Garden,
// farm and Academy (js/tt/town.js, garden.js, farm.js, academy.js), loaded and unpacked here.
//
//   const place = await loadPlace('town');            // assets/tt/town.json and town.bin.gz
//   const stage = new TTStage(place, scene);          // every piece in her scene, as she placed it
//   stage.update(camera.position, dt);                // each frame: levels of detail, small things, clouds, sails
//   stage.dispose();
//
// A piece's mesh is unpacked from its quads only when it is first needed, at the level of detail its distance asks
// for: her full detail close by (within 12 m: her desktop version's own switch is at 10), coarsened once beyond it and
// twice far off (40 m). Small things (her "near" pieces: a cup, a chair) are drawn only within 24 m, as she draws them;
// meshes no piece has used for a while are let go again. Colours are made Vivid or Legacy as they are unpacked
// (render/vox.js LOOK), so a switch in Settings needs only recolor().
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from '../render/vox.js';

export const TT_LOD = { near: 12, far: 40, small: 24, keep: 20, apart: 300 };

// ------------------------------------------------------------------------------------------ loading
async function gunzip(buf) {
  if (!(buf[0] === 0x1f && buf[1] === 0x8b)) return buf; // (a server that sent it already unpacked)
  const out = new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')));
  return new Uint8Array(await out.arrayBuffer());
}
const CACHE = new Map();
export function loadPlace(name, base = 'assets/tt/') {
  if (!CACHE.has(name)) {
    const p = (async () => {
      const [json, bin] = await Promise.all([
        fetch(base + name + '.json').then((r) => { if (!r.ok) throw new Error('no ' + name + '.json'); return r.json(); }),
        fetch(base + name + '.bin.gz').then((r) => { if (!r.ok) throw new Error('no ' + name + '.bin.gz'); return r.arrayBuffer(); }).then((b) => gunzip(new Uint8Array(b))),
      ]);
      return { ...json, bin, base };
    })();
    p.catch(() => CACHE.delete(name));
    CACHE.set(name, p);
  }
  return CACHE.get(name);
}
// (tests: the place from its files' contents)
export function placeFrom(json, bin, base = 'assets/tt/') { return { ...json, bin: new Uint8Array(bin), base }; }

// ------------------------------------------------------------------------------------------ unpacking
// Faces as the bake numbers them: +x -x +y -y +z -z; the two axes each lies across (u, w), and the one it faces along.
const AXES = [[1, 2], [1, 2], [0, 2], [0, 2], [0, 1], [0, 1]], NAX = [0, 0, 1, 1, 2, 2];
const NORM = [[127, 0, 0], [-127, 0, 0], [0, 127, 0], [0, -127, 0], [0, 0, 127], [0, 0, -127]];
// Corners go round (u0,w0) (u1,w0) (u1,w1) (u0,w1); that runs anticlockwise seen from outside where u x w is the
// face's own way (+x, -y, +z), clockwise on the others. Each quad is cut along the diagonal it was baked with.
const CCW = [true, false, false, true, true, false];
const TRI = [[0, 1, 2, 0, 2, 3], [1, 2, 3, 1, 3, 0], [0, 2, 1, 0, 3, 2], [1, 3, 2, 1, 0, 3]];
let LIN = null; // (a painted 0..255 as the renderer's linear colour, the way Legacy colours read it: THREE.Color.setHex)
const linOf = () => LIN || (LIN = Float32Array.from({ length: 256 }, (_, i) => new THREE.Color().setHex(i * 0x010101).r));

/** One part (lit or glow) of one level of detail of one kind, as a geometry: positions in metres, normals as bytes,
 *  colours as 16-bit shares of one. `vivid` follows render/vox.js: the shade scales the colour as painted, then it is
 *  made linear (Vivid), or the linear colour is scaled (Legacy). */
export function decodePart(bin, rec, s, vivid = VX.LOOK.vivid) {
  const n = rec.n, L = rec.L || 2, u = s / L, buf = bin.buffer, o = bin.byteOffset;
  const F = new Uint8Array(buf, o + rec.F, n), P = new Int16Array(buf, o + rec.P, n * 5), C = new Uint8Array(buf, o + rec.C, n * 3), K = new Uint8Array(buf, o + rec.K, n * 4);
  const pos = new Float32Array(n * 12), nor = new Int8Array(n * 12), col = new Uint16Array(n * 12);
  const idx = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6);
  const lin = linOf(), toLin = VX.toLin, v = [0, 0, 0];
  for (let j = 0; j < n; j++) {
    const f = F[j] & 7, diag = (F[j] >> 3) & 1, [a0, a1] = AXES[f], na = NAX[f], b = j * 4;
    const pl = P[j * 5] * u, u0 = P[j * 5 + 1], w0 = P[j * 5 + 2], u1 = u0 + P[j * 5 + 3], w1 = w0 + P[j * 5 + 4];
    const c0 = C[j * 3], c1 = C[j * 3 + 1], c2 = C[j * 3 + 2], nn = NORM[f];
    for (let c = 0; c < 4; c++) {
      v[na] = pl; v[a0] = (c === 0 || c === 3 ? u0 : u1) * u; v[a1] = (c < 2 ? w0 : w1) * u;
      const q = (b + c) * 3;
      pos[q] = v[0]; pos[q + 1] = v[1]; pos[q + 2] = v[2];
      nor[q] = nn[0]; nor[q + 1] = nn[1]; nor[q + 2] = nn[2];
      const k = K[b + c] / 200;
      if (vivid) { col[q] = toLin((c0 / 255) * k) * 65535; col[q + 1] = toLin((c1 / 255) * k) * 65535; col[q + 2] = toLin((c2 / 255) * k) * 65535; }
      else { col[q] = Math.min(1, lin[c0] * k) * 65535; col[q + 1] = Math.min(1, lin[c1] * k) * 65535; col[q + 2] = Math.min(1, lin[c2] * k) * 65535; }
    }
    const t = TRI[(CCW[f] ? 0 : 2) + diag];
    for (let i = 0; i < 6; i++) idx[j * 6 + i] = b + t[i];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}

// How far a kind reaches from where it is placed (metres, before any scale): the corners of its quads at its coarsest
// level, which bound the rest closely enough, read straight from the packed numbers.
function reach(place, k) {
  const kind = place.kinds[k];
  if (kind.reach != null) return kind.reach;
  const L = kind.lods[kind.lods.length - 1], bin = place.bin;
  let r2 = 0;
  for (const part of ['lit', 'glow']) {
    const rec = L[part]; if (!rec) continue;
    const P = new Int16Array(bin.buffer, bin.byteOffset + rec.P, rec.n * 5), F = new Uint8Array(bin.buffer, bin.byteOffset + rec.F, rec.n);
    for (let j = 0; j < rec.n; j++) {
      const f = F[j] & 7, [a0, a1] = AXES[f], na = NAX[f], v = [0, 0, 0];
      v[na] = P[j * 5];
      for (const [du, dw] of [[0, 0], [1, 1]]) { v[a0] = P[j * 5 + 1] + du * P[j * 5 + 3]; v[a1] = P[j * 5 + 2] + dw * P[j * 5 + 4]; r2 = Math.max(r2, v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
    }
    r2 = Math.sqrt(r2) * (L.s / (rec.L || 2)); r2 *= r2;
  }
  return (kind.reach = Math.sqrt(r2));
}

// ------------------------------------------------------------------------------------------ the stage
const glowMat = () => VX.glowMat();
// her streets: a pixel to each 2.4 cm voxel, each its own slight shade, as her desktop version's ground.gdshader
function groundMaterial(map) {
  const m = new THREE.MeshLambertMaterial({ map });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGq = (modelMatrix * vec4(position, 1.0)).xz / 0.024;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGq;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 gw = fwidth(vGq); float gf = clamp(1.7 - max(gw.x, gw.y), 0.0, 1.0);
        vec2 gq = mod(floor(vGq), 289.0); float gh = fract(sin(dot(gq, vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb *= 1.0 + (gh - 0.5) * 0.12 * gf; }`);
  };
  return m;
}

export class TTStage {
  constructor(place, scene, opts = {}) {
    this.place = place; this.scene = scene; this.data = place.data || {};
    this.root = new THREE.Group(); this.root.name = 'tt:' + place.place;
    if (opts.offset) this.root.position.set(opts.offset[0], opts.offset[1] || 0, opts.offset[2]);
    scene.add(this.root);
    this.geos = new Map(); // "kind/lod" -> { lit, glow, used }
    this.t = 0; this.tick = 0;
    this.pieces = place.pieces.map((p) => {
      const g = new THREE.Group();
      g.position.set(p.p[0], p.p[1], p.p[2]);
      if (p.rxz) g.rotation.set(p.rxz[0], p.ry, p.rxz[1], 'YXZ'); else g.rotation.y = p.ry;
      if (p.s) g.scale.setScalar(p.s);
      g.visible = false;
      this.root.add(g);
      const kind = place.kinds[p.k];
      // how far it reaches from where it stands, so a big house is near when its nearest wall is
      return { rec: p, g, kind, k: p.k, lod: -1, lit: null, glow: null, r: reach(place, p.k) * (p.s || 1), near: !!p.near, name: p.name || null };
    });
    this.named = {}; for (const pc of this.pieces) if (pc.name) this.named[pc.name] = pc.g;
    this.clouds = this.pieces.filter((pc) => pc.rec.cloud);
    this.sails = this.named.sails || null;
    this.texture = opts.texture || ((url) => new THREE.TextureLoader().load(url));
    this.planes = [];
    for (const pl of place.planes) this.addPlane(pl);
    this.patches = [];
    for (const it of place.inst) this.addInstances(it);
  }
  // her ground pictures (or a plain colour far off), flat on the ground
  addPlane(pl) {
    let mat;
    if (pl.img) {
      const tex = this.texture(this.place.base + pl.img);
      tex.colorSpace = THREE.SRGBColorSpace;
      if (pl.nearest) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4; }
      mat = pl.core ? groundMaterial(tex) : new THREE.MeshLambertMaterial({ map: tex });
    } else mat = new THREE.MeshLambertMaterial({ color: pl.color });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pl.w, pl.h), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pl.p[0] ?? 0, pl.p[1] ?? 0, pl.p[2] ?? 0);
    m.renderOrder = -1;
    this.root.add(m); this.planes.push(m);
  }
  // her scattered things (grass, flowers, stones): one instanced mesh to each 9 m patch, so far ones or those behind
  // aren't drawn, at her full detail (they are small); those she draws only close by, only within their reach
  addInstances(it) {
    const cells = new Map();
    for (const e of it.list) { const key = Math.floor(e[0] / 9) + ',' + Math.floor(e[1] / 9); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(e); }
    for (const [key, list] of cells) {
      const [cx, cz] = key.split(',').map(Number);
      this.patches.push({ k: it.k, list, c: [(cx + 0.5) * 9, (cz + 0.5) * 9], near: it.near || 0, meshes: null });
    }
  }
  geo(k, lod) {
    const key = k + '/' + lod;
    let G = this.geos.get(key);
    if (!G) {
      const L = this.place.kinds[k].lods[lod];
      G = { lit: L.lit ? decodePart(this.place.bin, L.lit, L.s) : null, glow: L.glow ? decodePart(this.place.bin, L.glow, L.s) : null, used: 0 };
      this.geos.set(key, G);
    }
    G.used = this.t;
    return G;
  }
  setLod(pc, lod) {
    const G = this.geo(pc.k, lod);
    if (G.lit) { if (!pc.lit) { pc.lit = new THREE.Mesh(G.lit, VX.grainMat()); pc.g.add(pc.lit); } else pc.lit.geometry = G.lit; }
    if (G.glow) {
      if (!pc.glow) { pc.glow = new THREE.Mesh(G.glow, pc.rec.nofog ? new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }) : glowMat()); pc.g.add(pc.glow); }
      else pc.glow.geometry = G.glow;
    }
    pc.lod = lod;
  }
  /** Each frame, with where the camera is (in the scene). The levels of detail are looked at a few times a second. */
  update(cam, dt = 0) {
    this.t += dt;
    for (const c of this.clouds) { c.g.position.x += dt * 0.6; if (c.g.position.x > 200) c.g.position.x -= 400; }
    if (this.sails) this.sails.rotation.z += dt * 0.35;
    if ((this.tick -= dt) > 0 && this.ready) return;
    this.tick = 0.25; this.ready = true;
    const x = cam.x - this.root.position.x, y = cam.y - this.root.position.y, z = cam.z - this.root.position.z;
    for (const pc of this.pieces) {
      const P = pc.g.position, d = Math.max(0, Math.hypot(P.x - x, P.y - y, P.z - z) - pc.r);
      if (pc.near && d > TT_LOD.small) { pc.g.visible = false; continue; }
      // her rooms kept far off from the rest (the farm's kitchen, the Academy's boarding houses, at x 600): only the
      // side you are on is drawn
      if (!pc.rec.cloud && Math.abs(P.x - x) > TT_LOD.apart) { pc.g.visible = false; continue; }
      const n = pc.kind.lods.length, lod = pc.rec.cloud || pc.rec.nofog ? n - 1 : Math.min(n - 1, pc.rec.fine ?? 9, d < TT_LOD.near ? 0 : d < TT_LOD.far ? 1 : 2);
      if (lod !== pc.lod) this.setLod(pc, lod); else this.geo(pc.k, lod);
      pc.g.visible = true;
    }
    for (const pt of this.patches) {
      const d = Math.hypot(pt.c[0] - x, pt.c[1] - z) - 6.4;
      const show = (!pt.near || d < pt.near) && Math.abs(pt.c[0] - x) < TT_LOD.apart;
      if (show && !pt.meshes) this.buildPatch(pt);
      if (pt.meshes) for (const m of pt.meshes) m.visible = show;
    }
    // what nothing has used for a while
    for (const [key, G] of this.geos) {
      if (this.t - G.used < TT_LOD.keep) continue;
      if (this.pieces.some((pc) => pc.lod >= 0 && pc.k + '/' + pc.lod === key) || this.patches.some((pt) => pt.meshes && pt.k + '/0' === key)) { G.used = this.t; continue; }
      G.lit?.dispose(); G.glow?.dispose(); this.geos.delete(key);
    }
  }
  buildPatch(pt) {
    const G = this.geo(pt.k, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    pt.meshes = [];
    for (const [part, mat] of [['lit', VX.grainMat()], ['glow', glowMat()]]) {
      if (!G[part]) continue;
      const im = new THREE.InstancedMesh(G[part], mat, pt.list.length);
      pt.list.forEach((e, i) => { q.setFromAxisAngle(up, e[2]); sc.setScalar(e[3] || 1); p.set(e[0], e[4] || 0, e[1]); m4.compose(p, q, sc); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere?.();
      this.root.add(im); pt.meshes.push(im);
    }
  }
  /** Vivid or Legacy colours changed (Settings): unpack again what is drawn. */
  recolor() {
    for (const G of this.geos.values()) { G.lit?.dispose(); G.glow?.dispose(); }
    this.geos.clear();
    for (const pc of this.pieces) if (pc.lod >= 0) { const l = pc.lod; pc.lod = -1; this.setLod(pc, l); }
    for (const pt of this.patches) if (pt.meshes) { for (const m of pt.meshes) this.root.remove(m); pt.meshes = null; }
    this.ready = false;
  }
  dispose() {
    this.scene.remove(this.root);
    for (const G of this.geos.values()) { G.lit?.dispose(); G.glow?.dispose(); }
    this.geos.clear();
    for (const m of this.planes) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
    for (const pt of this.patches) if (pt.meshes) for (const m of pt.meshes) m.dispose?.();
    for (const pc of this.pieces) if (pc.glow && pc.rec.nofog) pc.glow.material.dispose();
  }
}
