// Ryomen Sukuna's Malevolent Shrine as the game shows it (#460): the parts painted in shrinePaint.js, loaded from
// assets/domains/shrine.bin.gz (tools/bake_shrine.mjs), and the heap of skulls they stand on.
//   loadShrine()              fetched once and kept; null if it cannot be had (the domain is drawn without it)
//   shrineModel(kit, {lean})  a Group: the front looks to +z, the ground at y 0, the middle of the house at the origin
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { decodePart } from '../tt/land.js';

const H = VX.hash3;
export const SHRINE = { half: 8.3, front: 5.8, eaveX: 10.6, eaveZ: 8, high: 20, heap: 5 }; // metres: its foot, its eaves, its height, how far the heap lies out
export const heapH = (d) => (d < 0 ? 1.9 : 1.9 * Math.max(0, 1 - d / SHRINE.heap) ** 1.25);  // how high the bones lie, so far from the foot
export const footDist = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - SHRINE.half), Math.max(0, Math.abs(z) - SHRINE.front));

// where the skulls lie: mostly at the front, each looking out of the heap its own way
export function heapSpots(n) {
  const out = []; let k = 0; const r = () => H(k++, 91, 7);
  while (out.length < n && k < 9000) {
    const front = r() < 0.62, x = (r() * 2 - 1) * 13, z = front ? 5.6 + r() * 5.2 : (r() * 2 - 1) * 10.5, d = footDist(x, z);
    if (d < 0.35 || d > SHRINE.heap * 0.94 || (Math.abs(x) < 3.6 && z > 0 && d < 1.1)) continue;
    const size = 0.62 + r() * 0.62 + (d > 2.6 ? 0.2 : 0); if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.95 * (o.size + size) / 2)) continue;
    out.push({ x, z, y: heapH(d) * 0.86 - 0.12, size, yaw: Math.atan2(x * 0.7, z) + (r() - 0.5) * 1.9, pitch: 0.12 + r() * 0.34, roll: (r() - 0.5) * 0.7, dark: r() < 0.45 });
  }
  return out;
}

// The blocks' own grain: their faces are joined into big ones, so each block's slight shade is put back here.
let MAT = null;
const grain = () => {
  if (MAT) return MAT;
  MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
  MAT.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp; varying vec3 vGn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position * 8.0; vGn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp; varying vec3 vGn;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 gw = fwidth(vGp); float gf = clamp(1.6 - max(gw.x, max(gw.y, gw.z)), 0.0, 1.0);
        vec3 gq = mod(floor(vGp + 0.5 - vGn * 0.5), 289.0);
        diffuseColor.rgb *= 1.0 + (fract(sin(dot(gq, vec3(12.9898, 78.233, 37.719))) * 43758.5453) - 0.5) * 0.2 * gf; }`);
  };
  return MAT;
};

let kit = null;
export function readShrine(bytes) {                                      // [length of the list][the list, JSON][the quads]
  const n = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), bin = bytes.slice(4 + n), K = {};
  for (const [name, L] of Object.entries(list)) K[name] = { list: L, bin };
  return K;
}
export function loadShrine(base = 'assets/domains/') {
  return (kit ||= fetch(base + 'shrine.bin.gz').then((r) => { if (!r.ok) throw new Error('no shrine'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })
    .then((b) => readShrine(new Uint8Array(b))).catch(() => { kit = null; return null; }));
}
// a part's geometry, made when it is first wanted (coloured Vivid or Legacy as the game is then)
function part(K, name) {
  const P = K[name], key = VX.LOOK.vivid ? 'vivid' : 'legacy';
  return (P[key] ||= Object.fromEntries(['lit', 'glow'].filter((k) => P.list[k]).map((k) => [k, decodePart(P.bin, P.list[k], P.list.s)])));
}

export const skullGeo = (K, lean) => (K ? part(K, lean ? 'skull~' : 'skull').lit : null);

export function shrineModel(K, { lean = false, bare = false } = {}) {
  const root = new THREE.Group(), lit = grain(), t = (k) => part(K, lean && K[k + '~'] ? k + '~' : k);
  for (const k of bare ? ['house', 'horns'] : ['house', 'horns', 'trees', 'heap']) { const P = t(k); if (P.lit) root.add(new THREE.Mesh(P.lit, lit)); if (P.glow) root.add(new THREE.Mesh(P.glow, VX.glowMat())); }
  if (bare) return root;
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  const many = (P, L) => { const m = new THREE.InstancedMesh(P.lit, lit, L.length); L.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(s.pitch || 0, s.yaw || 0, s.roll || 0); o.scale.setScalar(s.size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; root.add(m); };
  // (the finer skulls only at the front, where the eye is)
  for (const near of lean ? [false] : [true, false]) for (const dark of [false, true]) many(part(K, (dark ? 'skullDark' : 'skull') + (near ? '' : '~')), heapSpots(lean ? 64 : 100).filter((s) => s.dark === dark && (lean ? s.z > -5 : near === (s.z > 7.5 && Math.abs(s.x) < 9))));
  const hang = []; for (const s of lean ? [1] : [-1, 1]) for (let i = 0; i < 7; i++) if (i !== 3) hang.push({ x: (i - 3) * 2.9, z: s * 7.75, y: 8.1 + (Math.abs(i - 3) === 3 ? 0.35 : 0) - H(i, 2, s) * 0.5, size: 0.8 + H(i, 3, s) * 0.35, yaw: (s > 0 ? 0 : Math.PI) + (H(i, 4, s) - 0.5) * 0.9 });
  many(t('hung'), hang);
  return root;
}
