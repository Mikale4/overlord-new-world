// tools/tt_pack.mjs -- how tools/bake_tt.mjs packs a raw voxel mesh (render/vox.js meshGrid opts.raw) into quads, and
// js/tt/land.js decodePart unpacks them. Apart so a test can pack a mesh and unpack it again (tests/ttland.test.mjs).
// Quads of one raw mesh (vox.js meshGrid opts.raw), packed: for each, its face (and which diagonal it is cut along),
// the plane it lies in and its rectangle in that plane (in 1/L of a voxel of its own size), its colour as painted and
// the shade at each corner, corners in the order (u0,w0) (u1,w0) (u1,w1) (u0,w1) of the face's two in-plane axes.
const AXES = [[1, 2], [1, 2], [0, 2], [0, 2], [0, 1], [0, 1]], NAX = [0, 0, 1, 1, 2, 2];
function faceOf(nx, ny, nz) { return Math.abs(nx) > 0.5 ? (nx > 0 ? 0 : 1) : Math.abs(ny) > 0.5 ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5; }
// The lattice is half a voxel (L = 2) unless the mesh has finer paint (vox.js emitFine: a face split in thirds, say),
// when it is the finest of sixths, twelfths and twenty-fourths that every corner lies on.
export function packQuads(r) {
  for (const L of [2, 6, 12, 24]) { try { return packAt(r, L); } catch (e) { if (!e.lattice) throw e; } }
  throw new Error('a mesh off every lattice');
}
function packAt(r, L) {
  const n = r.i.length / 6, s = r.s;
  const F = new Uint8Array(n), P = new Int16Array(n * 5), C = new Uint8Array(n * 3), K = new Uint8Array(n * 4);
  const h = (v) => { const q = (v / s) * L, k = Math.round(q); if (Math.abs(q - k) > 1e-3) throw Object.assign(new Error('off the lattice'), { lattice: true }); if (Math.abs(k) > 32000) throw new Error('too far: ' + k); return k; };
  for (let j = 0; j < n; j++) {
    const b = j * 4, fi = faceOf(r.n[b * 3], r.n[b * 3 + 1], r.n[b * 3 + 2]), [a0, a1] = AXES[fi], na = NAX[fi];
    const V = [0, 1, 2, 3].map((c) => [h(r.p[(b + c) * 3]), h(r.p[(b + c) * 3 + 1]), h(r.p[(b + c) * 3 + 2])]);
    const u0 = Math.min(...V.map((v) => v[a0])), u1 = Math.max(...V.map((v) => v[a0])), w0 = Math.min(...V.map((v) => v[a1])), w1 = Math.max(...V.map((v) => v[a1]));
    const canon = (v) => (v[a0] === u0 ? (v[a1] === w0 ? 0 : 3) : v[a1] === w0 ? 1 : 2);
    const ci = V.map(canon);
    if (new Set(ci).size !== 4) throw new Error('not a rectangle');
    // the diagonal: the two corners both triangles share
    const t0 = r.i.slice(j * 6, j * 6 + 3).map((x) => ci[x - b]), t1 = r.i.slice(j * 6 + 3, j * 6 + 6).map((x) => ci[x - b]);
    const shared = t0.filter((x) => t1.includes(x)), diag = shared.includes(0) && shared.includes(2) ? 0 : 1;
    F[j] = fi | (diag << 3);
    P.set([V[0][na], u0, w0, u1 - u0, w1 - w0], j * 5);
    for (let c = 0; c < 3; c++) C[j * 3 + c] = Math.round(r.c[b * 3 + c] * 255);
    for (let c = 0; c < 4; c++) K[j * 4 + ci[c]] = Math.min(255, Math.round(r.k[b + c] * 200));
  }
  return { n, L, F, P, C, K };
}
