// The cut in the world that Gojo and Sukuna fall out of (#455; this game's own invention): Sukuna's slashes cut space,
// and here one of them has gone all the way through. A long leaning slash with straight broken edges, as if the air were
// glass; pieces of it hang round the hole, thinner cuts run off across the air and the ground, and on the other side is the
// city the two of them have been fighting in, at night, with the tops of its towers sliding off.
//   presetModel('prop_rift')       a gate like the one Hellsing uses (render/hellgate.js: setGate, throughGate, leaveGate,
//                                  the scene's step `gate`), with this file's shape, picture and pieces
// open 0..1: a hairline runs the whole length of it (to 0.12), the other cuts follow one by one (to 0.4), and it bursts.
import * as THREE from '../../vendor/three/three.module.min.js';
import { farFS, setGate } from './hellgate.js';

// the slash: its middle this high, leaning this much (radians), this far up and down from the middle, half as wide as this
const CY = 1.62, LEAN = 0.4, UP = 3.0, DOWN = 2.35, WIDE = 1.62, FACET = 2.1; // (FACET: broken edges to a metre)
const C = Math.cos(LEAN), S = Math.sin(LEAN), fl = (n) => n.toFixed(4);
const EDGE = /* glsl */`
uniform float uOpen, uT;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// how far inside the hole a point is (less than nothing: outside it)
float riftIn(vec2 p) {
  float x = p.x, y = p.y - ${fl(CY)}, a = x * ${fl(C)} - y * ${fl(S)}, b = x * ${fl(S)} + y * ${fl(C)}, s = a < 0.0 ? -1.0 : 1.0;
  float tall = smoothstep(0.0, 0.1, uOpen), wide = smoothstep(0.38, 1.0, uOpen), v = abs(b) / ((b > 0.0 ? ${fl(UP)} : ${fl(DOWN)}) * max(tall, 0.001));
  if (v >= 1.0 || uOpen <= 0.0) return -1.0;
  float q = b * ${fl(FACET)} + s * 3.7, i = floor(q), f = q - i, j = mix(h1(i + s * 31.0), h1(i + 1.0 + s * 31.0), f) + (f > 0.55 ? 0.22 : 0.0) * h1(i * 3.0 + s);
  return (1.0 - v * v) * (0.012 + 0.012 * uOpen + ${fl(WIDE)} * wide * (0.72 + 0.5 * j)) - abs(a);
}`;
const h1 = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// half its width, on one side, this far along it
function half(b, s, open) {
  const tall = sm(0, 0.1, open), wide = sm(0.38, 1, open), v = Math.abs(b) / ((b > 0 ? UP : DOWN) * Math.max(tall, 0.001));
  if (v >= 1 || open <= 0) return -1;
  const q = b * FACET + s * 3.7, i = Math.floor(q), f = q - i, j = h1(i + s * 31) * (1 - f) + h1(i + 1 + s * 31) * f + (f > 0.55 ? 0.22 : 0) * h1(i * 3 + s);
  return (1 - v * v) * (0.012 + 0.012 * open + WIDE * wide * (0.72 + 0.5 * j));
}
// along the slash and across it, to where that is in the air
const at = (a, b) => [a * C + b * S, CY - a * S + b * C];

const VS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
void main() { vP = position; vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const OUT = `#include <tonemapping_fragment>
  #include <colorspace_fragment>`;
// The other side: a ray from your eye through the hole, down a street.
const PLACE_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
const vec3 TOP = vec3(0.012, 0.016, 0.055), HOR = vec3(0.26, 0.17, 0.30), HAZE = vec3(0.115, 0.095, 0.185);
void main() {
  float edge = riftIn(vP.xy); if (edge < 0.0) discard;
  vec3 d = normalize(vP - vCam); if (vCam.z <= 0.0) d.z = -d.z;
  // near the edge the picture is broken, a piece at a time
  vec2 pc = floor(vec2(vP.x * 2.2 + vP.y * 0.9, vP.y * 1.7 - vP.x * 0.8)); d.xy += (vec2(h2(pc), h2(pc + 7.0)) - 0.5) * 0.22 * smoothstep(0.42, 0.05, edge); d = normalize(d);
  float away = max(0.02, -d.z), up = d.y / away; vec2 r = d.xy / away;
  vec3 c = mix(HOR, TOP, smoothstep(-0.02, 0.62, up));
  c += vec3(0.60, 0.22, 0.06) * exp(-abs(up) * 9.0) * (0.5 + 0.5 * sin(r.x * 3.0 + 1.0)) * 0.55; // (what is burning, on the underside of the smoke)
  float cl = sin(r.x * 7.0 + uT * 0.12 + sin(up * 17.0)) * sin(up * 23.0 - r.x * 4.0 + uT * 0.07); c = mix(c, HAZE * 0.8, 0.45 * smoothstep(0.1, 0.9, cl) * smoothstep(0.02, 0.2, up));
  if (h2(floor(r * 130.0)) > 0.994 && up > 0.3) c += vec3(0.5, 0.55, 0.7);
  // three rows of towers, one behind another; what he has cut has slid
  for (int i = 0; i < 3; i++) {
    float K = i == 0 ? 78.0 : i == 1 ? 44.0 : 23.0, W = i == 0 ? 13.0 : i == 1 ? 10.0 : 7.5, G = i == 0 ? 5.0 : i == 1 ? 2.8 : 1.6, sd = float(i) * 17.0;
    vec2 p = vP.xy + r * K; p = floor(p * G) / G;
    float cell = floor(p.x / W), k = h1(cell + sd), x = p.x - (cell + 0.5) * W, y = p.y, tall = W * (1.25 + 2.2 * k), hf = W * (0.30 + 0.15 * h1(cell + sd + 5.0));
    if (i > 0 && abs(cell + 0.5) < 1.0) continue; // (the street)
    float lean = h1(cell + sd + 9.0) > 0.5 ? 1.0 : -1.0, line = tall * (0.36 + 0.34 * h1(cell + sd + 11.0)) + 0.62 * lean * x, over = y - line; bool cutUp = h1(cell + sd + 2.0) > 0.38;
    if (cutUp && abs(over) < 0.028 * W) continue;
    if (cutUp && over > 0.0) { x += 0.17 * W * lean; y += 0.105 * W; }
    if (abs(x) > hf || y > tall || y < -1.5) continue;
    float fog = i == 0 ? 0.74 : i == 1 ? 0.46 : 0.16; vec3 wall = mix(vec3(0.022, 0.026, 0.050), vec3(0.050, 0.052, 0.080), step(0.0, x * lean));
    vec2 w = vec2(x + hf, y) / vec2(W * 0.105, W * 0.125), id = floor(w), f = fract(w); float on = step(0.2, f.x) * step(f.x, 0.82) * step(0.28, f.y) * step(f.y, 0.78), lit = h2(id + cell * 3.1 + sd);
    if (on > 0.0) wall = lit > 0.80 ? vec3(1.15, 0.70, 0.28) * (0.55 + 0.6 * h2(id + 4.0)) : lit > 0.74 ? vec3(0.45, 0.75, 1.0) * 0.8 : vec3(0.030, 0.042, 0.085);
    c = mix(wall, HAZE, fog);
    if (cutUp && abs(over) < 0.07 * W) c += vec3(0.9, 0.10, 0.16) * 0.35 * (1.0 - fog); // (the cut is still warm)
  }
  // the street
  if (d.y < 0.0) {
    float t = vCam.y / -d.y; vec3 g = vCam + d * t; float far = max(0.0, vCam.z > 0.0 ? -g.z : g.z);
    if (far < 60.0) {
      vec2 q = floor(g.xz * 6.0) / 6.0; vec3 road = mix(vec3(0.030, 0.032, 0.046), vec3(0.052, 0.054, 0.072), h2(q));
      float z = far;
      if (abs(q.x) < 5.2) { if (z > 3.0 && z < 6.4 && mod(q.x + 20.0, 1.1) < 0.6) road = vec3(0.36, 0.36, 0.40) * (0.6 + 0.4 * h2(q + 3.0)); else if (abs(q.x) < 0.12 && mod(z, 3.2) < 1.8 && z > 7.4) road = vec3(0.34, 0.33, 0.30); }
      else road = mix(vec3(0.075, 0.075, 0.095), vec3(0.055, 0.055, 0.075), step(0.5, fract((q.x + q.y) * 0.5)));
      if (h2(floor(g.xz * 1.6)) > 0.88) road = mix(road, vec3(0.13, 0.125, 0.15), 0.8); // (what has come down)
      float gash = min(abs(q.x * 0.9 + q.y * 0.34 + 2.1), min(abs(q.x * 0.7 - q.y * 0.42 - 3.4), abs(q.x + q.y * 0.12 - 0.9)));
      road = mix(road, vec3(0.008, 0.004, 0.010), smoothstep(0.17, 0.07, gash)); road += vec3(1.1, 0.10, 0.16) * smoothstep(0.10, 0.0, gash) * 0.5;
      c = mix(road, HAZE, smoothstep(5.0, 60.0, far));
    }
  }
  // dust going by, and now and then another cut
  for (int i = 0; i < 2; i++) { float K = 2.0 + float(i) * 3.5; vec2 p = vP.xy + r * K; p.x += uT * (0.35 + 0.2 * float(i)); p.y += 0.15 * sin(p.x * 1.1); vec2 e = floor(p * 2.2), f = fract(p * 2.2) - 0.5 - 0.6 * (vec2(h2(e), h2(e + 9.0)) - 0.5); if (h2(e + 21.0) > 0.72 && length(f) < 0.07) c = mix(c, vec3(0.55, 0.52, 0.66), 0.7); }
  for (int i = 0; i < 3; i++) {
    float tt = uT * 0.85 + float(i) * 0.41, id = floor(tt) + float(i) * 57.0, ph = fract(tt); if (ph > 0.2) continue;
    float a = (h1(id) - 0.5) * 2.4, l = abs((r.x - (h1(id + 3.0) - 0.5) * 0.7) * sin(a) - (up - 0.16 - 0.2 * h1(id + 5.0)) * cos(a)), k = 1.0 - ph / 0.2;
    c += (vec3(1.0, 0.10, 0.20) * exp(-l * 130.0) + vec3(1.2) * exp(-l * 620.0)) * k;
  }
  // the edge: first nothing at all, then the light that comes off the cut
  float dark = smoothstep(0.17, 0.06, edge); vec2 st = floor(vP.xy * 26.0); vec3 none = vec3(0.010, 0.002, 0.028) + step(0.965, h2(st)) * vec3(0.55, 0.48, 0.8);
  c = mix(c, none, dark * 0.94); c += vec3(1.5, 0.05, 0.16) * exp(-edge * 34.0) + vec3(0.30, 0.10, 0.55) * exp(-edge * 11.0) * 0.5;
  if (edge < 0.021) c = vec3(2.6, 2.2, 2.4);
  gl_FragColor = vec4(c, 1.0);
  ${OUT}
}`;
const SEAL_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
void main() { if (riftIn(vP.xy) < 0.0) discard; gl_FragColor = vec4(0.0); }`;
const HALO_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
void main() {
  float e = riftIn(vP.xy); if (e > 0.0) discard;
  float y = vP.y - ${fl(CY)}, b = clamp(vP.x * ${fl(S)} + y * ${fl(C)}, ${fl(-DOWN + 0.35)}, ${fl(UP - 0.35)}); vec2 on = vec2(b * ${fl(S)}, ${fl(CY)} + b * ${fl(C)}), side = vec2(${fl(C)}, ${fl(-S)});
  float a = dot(vP.xy - on, side), v = abs(b) / (b > 0.0 ? ${fl(UP)} : ${fl(DOWN)}), over = length(vec2(max(0.0, abs(a) - (1.0 - v * v) * ${fl(WIDE)} * smoothstep(0.38, 1.0, uOpen)), length(vP.xy - on - side * a)));
  float k = smoothstep(0.02, 0.1, uOpen) * (0.88 + 0.12 * sin(uT * 23.0 + vP.y * 5.0)) * smoothstep(3.9, 2.4, abs(vP.x)) * smoothstep(5.9, 4.6, vP.y);
  // (by day a glow would only be white: the air goes dark round the cut, with a red line where it is torn)
  float red = exp(-over * 15.0), dim = exp(-over * 2.6) * (0.25 + 0.75 * smoothstep(0.3, 0.7, uOpen)); vec3 c = mix(vec3(0.030, 0.012, 0.075), vec3(1.25, 0.05, 0.17), red);
  float a2 = k * max(dim * 0.62, red * 0.95); if (a2 < 0.01) discard; gl_FragColor = vec4(c, a2);
  ${OUT}
}`;
// the cuts in the ground
const GROUND_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
uniform float uBurn;
float line(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return length(p - a - d * t) - 0.055 * (1.0 - pow(abs(t * 2.0 - 1.0), 3.0)); }
void main() {
  vec2 q = floor(vP.xz * 22.0) / 22.0;
  float l = min(min(line(q, vec2(-0.75, -0.1), vec2(-2.5, 4.2)), line(q, vec2(-0.2, 0.2), vec2(1.5, 5.0))), min(line(q, vec2(-2.9, 1.3), vec2(2.6, 0.7)), min(line(q, vec2(0.4, -0.2), vec2(3.0, 2.8)), line(q, vec2(-3.0, 3.1), vec2(0.7, 3.6)))));
  float a = smoothstep(0.03, -0.01, l) * uBurn, glow = exp(-max(l, 0.0) * 16.0) * uBurn * (0.25 + 0.75 * uOpen), lit = exp(-length(q * vec2(0.7, 0.9)) * 1.2) * smoothstep(0.4, 1.0, uOpen);
  vec3 c = mix(vec3(1.2, 0.07, 0.16) * glow + vec3(0.12, 0.10, 0.30) * lit, vec3(0.006, 0.003, 0.010) + vec3(1.6, 0.35, 0.45) * smoothstep(-0.028, -0.055, l) * uOpen, a);
  float k = max(a, max(glow * 0.8, lit * 0.5)); if (k < 0.01) discard;
  gl_FragColor = vec4(c, k);
  ${OUT}
}`;
// thinner cuts, run off across the air from it: each has its moment (th) as the hole is made
const SCAR_VS = /* glsl */`
attribute vec3 along; varying vec3 vS; void main() { vS = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SCAR_FS = /* glsl */`
varying vec3 vS; uniform float uOpen, uT;
void main() {
  float grow = smoothstep(vS.z, vS.z + 0.045, uOpen), u = abs(vS.x), w = (1.0 - u * u) * 0.9; if (grow <= 0.0 || vS.x * 0.5 + 0.5 > grow * 1.01) discard;
  float y = abs(vS.y), core = smoothstep(w * 0.22, w * 0.08, y), red = smoothstep(w, 0.0, y); float k = (0.55 + 0.45 * sin(uT * 9.0 + vS.z * 90.0)) * (1.0 - 0.5 * smoothstep(0.5, 1.0, uOpen));
  gl_FragColor = vec4(vec3(1.0, 0.06, 0.18) * red * red * k + vec3(1.5) * core * (0.6 + 0.4 * k), 1.0);
  ${OUT}
}`;
// [x, y, z, lean, half its length, its moment]
const SCARS = [[0.1, 1.7, 0.03, -1.05, 2.5, 0.13], [-0.3, 2.6, -0.05, 0.12, 2.0, 0.2], [0.5, 0.9, 0.05, 0.42, 1.9, 0.2], [-1.0, 1.4, 0.25, 1.25, 1.5, 0.27], [1.3, 2.2, 0.2, -0.75, 1.5, 0.27], [0.9, 3.4, -0.1, -0.2, 1.3, 0.33], [-1.5, 3.1, 0.1, 0.85, 1.2, 0.33], [1.7, 0.9, 0.35, 1.0, 1.0, 0.36], [-1.9, 0.7, 0.3, -0.5, 1.1, 0.36]];
// a piece of the air: a sliver of dark glass with a white edge
const PANE_VS = /* glsl */`
attribute vec3 rim; varying vec3 vR, vN2, vV;
void main() { vR = rim; mat4 m = modelViewMatrix * instanceMatrix; vec4 p = m * vec4(position, 1.0); vN2 = normalize(mat3(m) * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`;
const PANE_FS = /* glsl */`
varying vec3 vR, vN2, vV;
void main() {
  float e = min(vR.x, min(vR.y, vR.z)), g = abs(dot(normalize(vN2), normalize(vV))), sheen = pow(1.0 - g, 2.0) + smoothstep(0.93, 1.0, abs(sin(g * 5.0 + vR.x * 2.0)));
  vec3 c = mix(vec3(0.020, 0.022, 0.060), vec3(0.42, 0.44, 0.72), clamp(0.15 + 0.6 * sheen, 0.0, 1.0)); c = mix(c, vec3(1.5, 1.35, 1.5), smoothstep(0.075, 0.03, e));
  gl_FragColor = vec4(c, 1.0);
  ${OUT}
}`;
function pane() {
  const T = [[-0.5, -0.42], [0.62, -0.2], [-0.12, 0.6]], z = 0.018, pos = [], nor = [], rim = [];
  for (const s of [1, -1]) for (const i of s > 0 ? [0, 1, 2] : [0, 2, 1]) { pos.push(...T[i], s * z); nor.push(0, 0, s); rim.push(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0); }
  for (let i = 0; i < 3; i++) { const [a, b] = [T[i], T[(i + 1) % 3]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L, 0]; for (const [p, s] of [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]]) { pos.push(...p, s * z); nor.push(...n); rim.push(0, 0, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 3)); return g;
}
const MOTE_VS = /* glsl */`
attribute vec4 seed; varying float vA; uniform float uOpen, uT;
void main() {
  float k = fract(uT * (0.10 + 0.14 * seed.w) + seed.z), b = (seed.x * 2.0 - 1.0) * 2.0, a = (seed.y - 0.5) * 2.0; vA = sin(k * 3.1416) * smoothstep(0.45, 0.8, uOpen);
  vec3 p = vec3(a * ${fl(C)} + b * ${fl(S)}, ${fl(CY)} - a * ${fl(S)} + b * ${fl(C)}, 0.1) + vec3(0.5 * sin(uT * 0.6 + seed.y * 30.0), -0.9 * k, 0.3 + 3.2 * k * (0.4 + seed.w)); p.y = max(p.y, 0.05);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((8.0 + 12.0 * seed.y) / max(0.3, -mv.z), 1.0, 6.0);
}`;
const MOTE_FS = /* glsl */`varying float vA; void main() { if (vA < 0.1) discard; gl_FragColor = vec4(vec3(0.62, 0.60, 0.78) * vA, 1.0);
  ${OUT}
}`;
const FAR = farFS(EDGE, 'riftIn(P.xy) < 0.02', '0.34, 0.30, 0.62', '0.105, 0.088, 0.170');

const PANES = 84, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(), E = new THREE.Euler(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
export function rift() {
  const root = new THREE.Group(), u = { uOpen: { value: 0 }, uT: { value: 0 }, uBurn: { value: 0 } }, geos = [], mats = [];
  const sh = (vs, fs, o = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, fog: false, ...o }); mats.push(m); return m; };
  const add = (geo, mat, order = 0) => { geos.push(geo); const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; root.add(m); return m; };
  const plane = (w, h, y) => new THREE.PlaneGeometry(w, h).translate(0, y, 0), both = { side: THREE.DoubleSide }, light = { ...both, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  add(plane(6.2, 5.0, 2.45), sh(VS, PLACE_FS, { ...both, depthWrite: false }), 2); // (the order of these: render/hellgate.js)
  add(plane(6.2, 5.0, 2.45), sh(VS, SEAL_FS, { ...both, colorWrite: false }), 3.5);
  add(plane(8.4, 6.2, 3.05).translate(0, 0, -0.05), sh(VS, HALO_FS, { ...both, transparent: true, depthWrite: false }), 1);
  const floor = add(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(0, 0.05, 2.4), sh(VS, GROUND_FS, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1);
  // the thin cuts
  const sp = [], sa = [], si = [];
  for (const [x, y, z, a, L, th] of SCARS) { const n = sp.length / 3, c = Math.cos(a), s = Math.sin(a); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { sp.push(x + i * L * c - j * 0.075 * s, y + i * L * s + j * 0.075 * c, z + i * 0.12); sa.push(i, j, th); } si.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('along', new THREE.Float32BufferAttribute(sa, 3)); sg.setIndex(si); add(sg, sh(SCAR_VS, SCAR_FS, light), 4.5);
  const pg = pane(); geos.push(pg); const panes = new THREE.InstancedMesh(pg, sh(PANE_VS, PANE_FS, both), PANES); panes.frustumCulled = false; panes.renderOrder = 4; root.add(panes);
  const mg = new THREE.BufferGeometry(), N = 70, sd = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) sd[i] = h1(i * 1.37 + 5);
  mg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); mg.setAttribute('seed', new THREE.Float32BufferAttribute(sd, 4)); geos.push(mg);
  const motes = new THREE.Points(mg, sh(MOTE_VS, MOTE_FS)); motes.frustumCulled = false; motes.renderOrder = 5; root.add(motes);
  root.userData.rig = { kind: 'gate', u, open: 0, burn: 0, floor, panes, since: 0, step, farFS: FAR, light: [0.62, 0.52, 1.25], plane: new THREE.Plane(), inv: { value: new THREE.Matrix4() }, where: { value: new THREE.Vector3() }, fire: { value: new THREE.Color(0, 0, 0) }, inside: [], geos, mats };
  root.userData.mats = []; root.userData.height = CY + UP;
  setGate(root, 0);
  return root;
}
// the pieces: thrown out of the edge as it bursts, and left hanging, turning; drawn back in as it shuts
function step(R, t, dt) {
  const o = R.open, wide = sm(0.38, 1, o), w = 1 - Math.exp(-R.since * 4.5);
  R.since = o > 0.42 ? R.since + dt : 0;
  for (let i = 0; i < PANES; i++) {
    const s = i % 2 ? 1 : -1, b = -DOWN * 0.86 + h1(i * 1.7 + 2) * (UP + DOWN) * 0.9, h = half(b, s, o);
    if (wide <= 0.01 || h < 0) { R.panes.setMatrixAt(i, NONE); continue; }
    const far = h1(i + 90) ** 2.2, out = h + 0.02 + (0.1 + far * 1.5) * w * (0.35 + 0.65 * wide), [x, y] = at(s * out, b), big = (0.12 + 0.34 * h1(i + 12) * (1 - 0.55 * far)) * sm(0.38, 0.6, o), slow = 0.25 + far;
    const yy = y + 0.06 * Math.sin(t * 1.1 + i * 2);
    if (yy < 0.04) { R.panes.setMatrixAt(i, NONE); continue; }
    M.compose(P.set(x, yy, (h1(i + 60) - 0.35) * (0.25 + 1.5 * far) * w), Q.setFromEuler(E.set((h1(i + 1) - 0.5) * 1.4 + slow * t * 0.35, (h1(i + 2) - 0.5) * 1.8 + slow * t * 0.5, h1(i + 3) * 6.3)), Z.set(big * (0.55 + 0.9 * h1(i + 4)), big * (0.8 + 1.1 * h1(i + 5)), big));
    R.panes.setMatrixAt(i, M);
  }
  R.panes.instanceMatrix.needsUpdate = true;
}
