// Far stand-ins for models. A detailed person is a dozen meshes, one draw call each, and on a phone it is the calls
// that cost, more than the triangles. On the Fast setting (render/quality.js) someone past 30 m is drawn as the
// classic blocky body (render/models.js classicHumanoid: a fifth of the triangles) merged into one mesh in their own
// material, so a hit flash or a glow still shows; a monster or anything else without a look to rebuild from is
// merged as it stands. Built once per model, a few each frame, and only from plain meshes: a model with anything
// else in it (instanced, skinned, lines, sprites) keeps its own parts.
import * as THREE from '../../vendor/three/three.module.min.js';
import { classicHumanoid, animate } from './models.js';

const M = new THREE.Matrix4(), INV = new THREE.Matrix4(), NM = new THREE.Matrix3(), V = new THREE.Vector3();

// The visible meshes under src (but not those in skip), merged in src's own space: one geometry per material,
// [[material, geometry], ...], or null if src holds something that cannot be merged.
export function mergeModel(src, skip = new Set()) {
  src.updateMatrixWorld(true);
  INV.copy(src.matrixWorld).invert();
  const groups = new Map();
  let ok = true;
  src.traverseVisible((o) => {
    if (!ok || o === src || skip.has(o)) return;
    if (o.isInstancedMesh || o.isSkinnedMesh || o.isPoints || o.isLine || o.isSprite) { ok = false; return; }
    if (!o.isMesh) return;
    const g = o.geometry, mat = o.material;
    if (Array.isArray(mat) || !g.attributes.position || !g.attributes.normal || g.morphAttributes?.position) { ok = false; return; }
    if ((mat.vertexColors && !g.attributes.color) || (mat.map && !g.attributes.uv)) { ok = false; return; }
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push(o);
  });
  if (!ok || !groups.size) return null;
  const out = [];
  for (const [mat, meshes] of groups) {
    let nv = 0, ni = 0;
    for (const o of meshes) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3);
    const col = mat.vertexColors ? new Float32Array(nv * 3) : null, uv = mat.map ? new Float32Array(nv * 2) : null;
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const o of meshes) {
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv;
      M.multiplyMatrices(INV, o.matrixWorld); NM.getNormalMatrix(M);
      for (let i = 0; i < P.count; i++) {
        const k = (vo + i) * 3;
        V.fromBufferAttribute(P, i).applyMatrix4(M); pos[k] = V.x; pos[k + 1] = V.y; pos[k + 2] = V.z;
        V.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); nrm[k] = V.x; nrm[k + 1] = V.y; nrm[k + 2] = V.z;
        if (col) { col[k] = C.getX(i); col[k + 1] = C.getY(i); col[k + 2] = C.getZ(i); }
        if (uv) { uv[(vo + i) * 2] = U.getX(i); uv[(vo + i) * 2 + 1] = U.getY(i); }
      }
      // a mirrored part (negative scale) turns its triangles inside out once its matrix is baked in: wind them back
      const flip = M.determinant() < 0;
      const n = g.index ? g.index.count : P.count, at = (i) => (g.index ? g.index.getX(i) : i) + vo;
      for (let i = 0; i + 2 < n; i += 3) { idx[io++] = at(i); idx[io++] = at(flip ? i + 2 : i + 1); idx[io++] = at(flip ? i + 1 : i + 2); }
      vo += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx.subarray(0, io), 1));
    geo.computeBoundingSphere();
    out.push([mat, geo]);
  }
  return out;
}

const lyingOf = (model) => (model.userData.rig?.body?.rotation?.x ?? 0) < -0.7;

// Build the stand-in for a model: a group of one mesh per material, or null if it cannot have one.
function buildFar(model) {
  const U = model.userData, lying = lyingOf(model);
  let parts, mine = [];
  if (U.spec) {
    // the classic body in the same look, standing or lying as they are; drawn in this model's own material
    const src = classicHumanoid(U.spec), srcMat = src.userData.mat;
    if (lying) animate(src, 1, 'sleep');
    parts = mergeModel(src, new Set([src.userData.shadow]));
    if (parts && U.mat?.vertexColors) parts = parts.map(([m, g]) => [m === srcMat ? U.mat : m, g]);
    // the classic body's own materials: kept with the stand-in if it uses them (a halo's), else let go now
    const used = new Set((parts || []).map(([m]) => m)), all = new Set();
    src.traverse((o) => { if (o.material && o !== src.userData.shadow) all.add(o.material); });
    for (const m of all) if (used.has(m)) mine.push(m); else m.dispose();
  } else {
    // anything else, merged as it stands now (without its shadow blob)
    parts = mergeModel(model, new Set([U.shadow, U.far, U.far2].filter(Boolean)));
  }
  if (!parts) { for (const m of mine) m.dispose(); return null; }
  const grp = new THREE.Group();
  grp.name = 'far';
  for (const [m, g] of parts) grp.add(new THREE.Mesh(g, m));
  U.farGeos = (U.farGeos || []).concat(parts.map(([, g]) => g));
  U.farMats = (U.farMats || []).concat(mine);
  U.farLying = lying;
  return grp;
}

// The farther stand-in (Fast, past 35 m): plain blocks, each the colour most of its part is (weighted by the area of
// its faces). A person is their classic body as seven, one each for the head, the trunk, the hips, two arms and two
// legs, standing or lying as they are: about a hundred triangles, where the classic body is five hundred to a few
// thousand, and in a city full of people most of them are this far off. Anything else (a horse at the stable, a
// wolf, the coach) is a block for each of its parts as it stands, a big one cut into a few each way so a horse's
// neck still rises at the front and the coach's canvas is pale over its brown bed: a couple of hundred triangles
// for a beast of twenty thousand, a few hundred for the coach's hundred and twenty thousand.
const PARTS = ['head', 'armL', 'armR', 'legL', 'legR', 'torso', 'hips'];
const VA = new THREE.Vector3(), VB = new THREE.Vector3(), VC = new THREE.Vector3(), TB = new THREE.Box3(), EB = new THREE.Box3();
const MAX_BLOCKS = 48, AX = ['x', 'y', 'z'];
// Each part of a model that is not a person, as it stands: [{ box (in the part's own space), T (to the model's), r, g, b, w }]
function partBlocks(model) {
  const U = model.userData, skip = new Set([U.shadow, U.far, U.far2].filter(Boolean)), out = [];
  model.updateMatrixWorld(true);
  INV.copy(model.matrixWorld).invert();
  model.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    for (let p = o; p && p !== model; p = p.parent) if (skip.has(p)) return;
    const g = o.geometry, P = g.attributes.position;
    if (!P || !P.count) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const T = new THREE.Matrix4().multiplyMatrices(INV, o.matrixWorld), bb = g.boundingBox, sz = bb.getSize(new THREE.Vector3()), k = T.getMaxScaleOnAxis();
    const long = sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z', n = {}, step = {};
    // cells about 45 cm across, in a part more than 90 cm that way: four at most along its length, three across
    for (const a of AX) { const len = sz[a] * k; n[a] = len <= 0.9 ? 1 : Math.min(a === long ? 4 : 3, Math.max(2, Math.round(len / 0.45))); step[a] = sz[a] / n[a] || 1; }
    const cells = new Map(), cellAt = (i, j, l) => { const id = (i * 4 + j) * 4 + l; let c = cells.get(id); if (!c) cells.set(id, (c = { box: new THREE.Box3(), T, r: 0, g: 0, b: 0, w: 0 })); return c; };
    const span = (a) => { const top = n[a] - 1, f = (v) => Math.min(top, Math.max(0, v)), s0 = f(Math.floor((TB.min[a] - bb.min[a]) / step[a] + 1e-6)); return [s0, Math.max(s0, f(Math.ceil((TB.max[a] - bb.min[a]) / step[a] - 1e-6) - 1))]; };
    const Cl = g.attributes.color, mc = o.material?.color, N = g.index ? g.index.count : P.count, at = (i) => (g.index ? g.index.getX(i) : i);
    for (let t = 0; t + 2 < N; t += 3) {
      const i0 = at(t), i1 = at(t + 1), i2 = at(t + 2);
      VA.fromBufferAttribute(P, i0); VB.fromBufferAttribute(P, i1); VC.fromBufferAttribute(P, i2);
      TB.makeEmpty().expandByPoint(VA).expandByPoint(VB).expandByPoint(VC);
      const w = VB.sub(VA).cross(VC.sub(VA)).length();
      const cr = Cl ? (Cl.getX(i0) + Cl.getX(i1) + Cl.getX(i2)) / 3 : mc?.r ?? 1, cg = Cl ? (Cl.getY(i0) + Cl.getY(i1) + Cl.getY(i2)) / 3 : mc?.g ?? 1, cb = Cl ? (Cl.getZ(i0) + Cl.getZ(i1) + Cl.getZ(i2)) / 3 : mc?.b ?? 1;
      // the face's extent cut to each cell it crosses (the faces are the model's flat sides, so this is exact), and its
      // colour shared out by how much of it is in each
      const [x0, x1] = span('x'), [y0, y1] = span('y'), [z0, z1] = span('z');
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let l = z0; l <= z1; l++) {
        EB.copy(TB);
        let frac = 1;
        for (const [a, s] of [['x', i], ['y', j], ['z', l]]) {
          EB.min[a] = Math.max(TB.min[a], bb.min[a] + s * step[a]); EB.max[a] = Math.min(TB.max[a], bb.min[a] + (s + 1) * step[a]);
          const d = TB.max[a] - TB.min[a];
          if (d > 1e-9) frac *= Math.max(0, EB.max[a] - EB.min[a]) / d;
        }
        const c = cellAt(i, j, l);
        c.box.union(EB); c.r += w * frac * cr; c.g += w * frac * cg; c.b += w * frac * cb; c.w += w * frac;
      }
    }
    for (const c of cells.values()) if (!c.box.isEmpty() && c.w > 0) out.push(c);
  });
  return out;
}
// The vertex-coloured material most of a model is drawn in (for one with none of its own: the coach, a wrapper
// around its wagon).
function mainMaterial(model) {
  const U = model.userData, n = new Map();
  if (U.mat?.vertexColors) return U.mat;
  model.traverse((o) => { if (o.isMesh && o.material?.vertexColors && o !== U.shadow) n.set(o.material, (n.get(o.material) || 0) + (o.geometry.index?.count || o.geometry.attributes.position?.count || 0)); });
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
function buildBlocks(model) {
  const U = model.userData;
  if (!U.spec) {
    const mat = mainMaterial(model);
    return mat && blocksMesh(U, partBlocks(model).sort((a, b) => b.w - a.w).slice(0, MAX_BLOCKS), mat);
  }
  if (!U.mat?.vertexColors) return null;
  const src = classicHumanoid(U.spec), rig = src.userData.rig || {}, srcMat = src.userData.mat;
  if (lyingOf(model)) animate(src, 1, 'sleep');
  src.updateMatrixWorld(true);
  INV.copy(src.matrixWorld).invert();
  // what is held in the hands (a sword, a shield, a staff) is left out: a few pixels across at that distance, it
  // would only stretch the arm's block into a slab
  const partOf = (o) => {
    for (let p = o; p && p !== src; p = p.parent) {
      if (p === rig.lHand || p === rig.rHand) return null;
      const k = PARTS.find((q) => rig[q] === p);
      if (k) return k;
    }
    return 'torso';
  };
  const acc = new Map();
  src.traverseVisible((o) => {
    if (!o.isMesh || o === src.userData.shadow || o.material !== srcMat) return;
    const g = o.geometry, P = g.attributes.position, Cl = g.attributes.color;
    if (!P || !Cl) return;
    const k = partOf(o);
    if (!k) return;
    if (!acc.has(k)) acc.set(k, { box: new THREE.Box3(), r: 0, g: 0, b: 0, w: 0 });
    const a = acc.get(k);
    M.multiplyMatrices(INV, o.matrixWorld);
    for (let i = 0; i < P.count; i++) a.box.expandByPoint(V.fromBufferAttribute(P, i).applyMatrix4(M));
    const n = g.index ? g.index.count : P.count, at = (i) => (g.index ? g.index.getX(i) : i);
    for (let t = 0; t + 2 < n; t += 3) {
      const i0 = at(t), i1 = at(t + 1), i2 = at(t + 2);
      VA.fromBufferAttribute(P, i0); VB.fromBufferAttribute(P, i1).sub(VA); VC.fromBufferAttribute(P, i2).sub(VA);
      const w = VB.cross(VC).length();
      a.r += w * (Cl.getX(i0) + Cl.getX(i1) + Cl.getX(i2)) / 3;
      a.g += w * (Cl.getY(i0) + Cl.getY(i1) + Cl.getY(i2)) / 3;
      a.b += w * (Cl.getZ(i0) + Cl.getZ(i1) + Cl.getZ(i2)) / 3;
      a.w += w;
    }
  });
  src.traverse((o) => { if (o.material && o !== src.userData.shadow) o.material.dispose?.(); });
  return blocksMesh(U, [...acc.values()], U.mat);
}
// The blocks as one mesh in the model's own material: a box for each { box, T?, r, g, b, w }.
function blocksMesh(U, blocks, mat) {
  const pos = [], nrm = [], col = [], idx = [];
  for (const a of blocks) {
    if (a.box.isEmpty()) continue;
    const s = a.box.getSize(new THREE.Vector3()), c = a.box.getCenter(new THREE.Vector3()), w = a.w || 1, o = pos.length / 3;
    const box = new THREE.BoxGeometry(Math.max(s.x, 0.02), Math.max(s.y, 0.02), Math.max(s.z, 0.02));
    box.translate(c.x, c.y, c.z);
    if (a.T) box.applyMatrix4(a.T);
    const flip = a.T && a.T.determinant() < 0; // a mirrored part: wind its faces back outward
    const bp = box.attributes.position, bn = box.attributes.normal, bi = box.index;
    for (let i = 0; i < bp.count; i++) { pos.push(bp.getX(i), bp.getY(i), bp.getZ(i)); nrm.push(bn.getX(i), bn.getY(i), bn.getZ(i)); col.push(a.r / w, a.g / w, a.b / w); }
    for (let i = 0; i + 2 < bi.count; i += 3) idx.push(bi.getX(i) + o, bi.getX(flip ? i + 2 : i + 1) + o, bi.getX(flip ? i + 1 : i + 2) + o);
    box.dispose();
  }
  if (!idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const grp = new THREE.Group();
  grp.name = 'far2';
  grp.add(new THREE.Mesh(geo, mat));
  U.farGeos = (U.farGeos || []).concat([geo]);
  return grp;
}

let budget = 0;
// How many stand-ins may be built this frame (each costs a little; the rest wait for the next frames).
export function lodBudget(n) { budget = n; }

const TIER = { 1: ['far', 'farLying', buildFar], 2: ['far2', 'far2Lying', buildBlocks] };
const lose = (model, key) => {
  const U = model.userData, f = U[key];
  model.remove(f);
  for (const m of f.children) { m.geometry.dispose(); U.farGeos = U.farGeos.filter((g) => g !== m.geometry); }
  U[key] = null;
};
// Draw a model as one of its stand-ins or as itself: far false (itself), true (the merged body) or 2 (the blocks).
// Returns whether a stand-in is showing. While one shows, the model's own parts are taken off it (not just hidden),
// so nobody works out where its arms and legs are.
export function setFar(model, far) {
  const U = model.userData;
  const want = !far || U.noFar ? 0 : far === 2 && !U.noBlocks ? 2 : 1;
  if (!want) {
    if (U.farOn) { for (const c of U.farHid) model.add(c); for (const k of ['far', 'far2']) if (U[k]) U[k].visible = false; U.farOn = 0; U.farHid = null; }
    return false;
  }
  if (U.farOn === want) return true;
  const [key, lyKey, build] = TIER[want];
  // a stand-in built standing for someone now lying down (or the other way round) is built again
  if (U[key] && U[lyKey] !== lyingOf(model)) lose(model, key);
  if (!U[key]) {
    if (budget <= 0) return !!U.farOn; // none to spare this frame: whatever shows now stays
    budget--;
    // built from the whole model: its own parts back on it first, if the other stand-in has them off
    if (U.farOn) { for (const c of U.farHid) model.add(c); for (const k of ['far', 'far2']) if (U[k]) U[k].visible = false; U.farOn = 0; U.farHid = null; }
    const f = build(model);
    if (!f) {
      if (want === 2) { U.noBlocks = true; return setFar(model, true); }
      U.noFar = true;
      return setFar(model, false);
    }
    U[key] = f; U[lyKey] = lyingOf(model); model.add(f);
  }
  if (!U.farOn) {
    U.farHid = model.children.filter((c) => c !== U.far && c !== U.far2 && c !== U.shadow);
    for (const c of U.farHid) model.remove(c);
  }
  for (const k of ['far', 'far2']) if (U[k]) U[k].visible = k === key;
  U.farOn = want;
  return true;
}
