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
    parts = mergeModel(model, new Set([U.shadow, U.far].filter(Boolean)));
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

let budget = 0;
// How many stand-ins may be built this frame (each costs a little; the rest wait for the next frames).
export function lodBudget(n) { budget = n; }

// Draw a model as its stand-in (far) or as itself. Returns whether the stand-in is showing. While it shows, the
// model's own parts are taken off it (not just hidden), so nobody works out where its arms and legs are.
export function setFar(model, far) {
  const U = model.userData;
  if (!far || U.noFar) {
    if (U.farOn) { for (const c of U.farHid) model.add(c); U.far.visible = false; U.farOn = false; U.farHid = null; }
    return false;
  }
  if (U.farOn) return true;
  // a stand-in built standing for someone now lying down (or the other way round) is built again
  if (U.far && U.farLying !== lyingOf(model)) {
    model.remove(U.far);
    for (const m of U.far.children) { m.geometry.dispose(); U.farGeos = U.farGeos.filter((g) => g !== m.geometry); }
    U.far = null;
  }
  if (!U.far) {
    if (budget <= 0) return false;
    budget--;
    const f = buildFar(model);
    if (!f) { U.noFar = true; return false; }
    U.far = f; model.add(f);
  }
  U.farHid = model.children.filter((c) => c !== U.far && c !== U.shadow);
  for (const c of U.farHid) model.remove(c);
  U.far.visible = true; U.farOn = true;
  return true;
}
