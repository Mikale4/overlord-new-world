// The tear Hellsing walks out of (#434; this game's own invention, like Purgatory itself: game/purgatory.js): a ragged
// hole standing in the air, an arch a man can step through, with teeth down both sides, chains that hold it open, and
// Purgatory on the other side of it: a real window, so the moon, the cathedral and the graves shift as you move.
//   const gate = hellgate();            a model like any other (render/models.js presetModel 'prop_hellgate')
//   setGate(gate, 0..1)                 shut .. open: a crack runs up the air first, then it is pulled apart
//   throughGate(gate, model)            that model can be half way in it: what is past the opening is only seen through
//                                       it, darkened by the air in there, and nothing sticks out of its back
//   leaveGate(model)                    done with it
// The scene's step `gate` (cine/player.js) does all three. animateGate(model, rig, t) every frame.
// The other hole people come through, the cut Gojo and Sukuna fall out of, is render/rift.js: its own picture and its own
// shape, put through the same door.
import * as THREE from '../../vendor/three/three.module.min.js';

const MID = 1.45, UP = 2.6, DOWN = 2.0, WIDE = 1.5; // metres: where it is widest, how far up and down from there, half its width
const fl = (n) => n.toFixed(3); // (a number the shaders take for a float)
// Half its width at a height (the shaders have the same sum): an arch, torn, in steps the size of the voxels it is made of.
const EDGE = /* glsl */`
uniform float uOpen, uT;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gateHalf(float y, float s) {
  float tall = smoothstep(0.0, 0.32, uOpen), wide = smoothstep(0.16, 1.0, uOpen);
  float v = (y - ${fl(MID)}) / ((y > ${fl(MID)} ? ${fl(UP)} : ${fl(DOWN)}) * max(tall, 0.001));
  if (abs(v) >= 1.0 || uOpen <= 0.0) return -1.0;
  float w = pow(1.0 - v * v, 0.74), q = floor(y * 9.0);
  float torn = 0.17 * sin(y * 4.3 + s * 1.9) + 0.09 * sin(y * 9.7 - s) + 0.13 * (h1(q + s * 57.0) - 0.5) + 0.05 * (h1(q * 3.0 + s + floor(uT * 9.0)) - 0.5);
  return w * (0.05 * tall + ${fl(WIDE)} * wide) * (1.0 + torn);
}`;
const h1 = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function gateHalf(y, s, open) {
  const tall = sm(0, 0.32, open), wide = sm(0.16, 1, open), v = (y - MID) / ((y > MID ? UP : DOWN) * Math.max(tall, 0.001));
  if (Math.abs(v) >= 1 || open <= 0) return -1;
  return Math.pow(1 - v * v, 0.74) * (0.05 * tall + WIDE * wide) * (1 + 0.17 * Math.sin(y * 4.3 + s * 1.9) + 0.09 * Math.sin(y * 9.7 - s) + 0.13 * (h1(Math.floor(y * 9) + s * 57) - 0.5));
}

const VS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
void main() { vP = position; vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const OUT = `#include <tonemapping_fragment>
  #include <colorspace_fragment>`;
// What is on the other side. A ray from your eye through the hole, out over the ash.
const PLACE_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
const vec3 TOP = vec3(0.035, 0.010, 0.020), HOR = vec3(0.62, 0.115, 0.05), HAZE = vec3(0.30, 0.062, 0.042);
float box(vec2 p, vec2 a, vec2 b) { return step(a.x, p.x) * step(p.x, b.x) * step(a.y, p.y) * step(p.y, b.y); }
float spire(vec2 p, float x, float w, float body, float tip) { float d = abs(p.x - x); return step(p.y, body) * step(d, w) + step(body, p.y) * step(d, w * 0.9 * (1.0 - (p.y - body) / (tip - body))) * step(p.y, tip); }
void main() {
  float s = sign(vP.x) == 0.0 ? 1.0 : sign(vP.x), edge = gateHalf(vP.y, s) - floor(abs(vP.x) * 18.0) / 18.0;
  if (edge < 0.0) discard;
  vec3 d = normalize(vP - vCam);
  // the air near the edge swims
  float swim = exp(-edge * 7.0);
  d.x += swim * 0.05 * sin(vP.y * 17.0 + uT * 5.0); d.y += swim * 0.04 * sin(vP.x * 19.0 - uT * 4.0); d = normalize(d);
  vec3 c; float away = max(0.02, -d.z);
  if (vCam.z <= 0.0) { d.z = -d.z; away = max(0.02, -d.z); }
  // sky and the moon with something in front of it
  float up = d.y / away;
  c = mix(HOR, TOP, smoothstep(-0.02, 0.62, up));
  vec2 m = (vec2(d.x / away, up) - vec2(-0.225, 0.205)); float r = length(m), bite = length(m - vec2(0.030, 0.018));
  c += vec3(0.95, 0.12, 0.05) * exp(-r * 9.0) * 0.55;
  vec2 mq = floor(m * 150.0) / 150.0;
  if (length(mq) < 0.105) c = length(mq - vec2(0.030, 0.018)) < 0.074 ? vec3(0.030, 0.006, 0.010) : vec3(1.25, 0.24, 0.10) * (0.82 + 0.36 * h2(floor(m * 60.0)));
  // clouds of ash, streaming
  float cl = sin(d.x / away * 9.0 + uT * 0.15 + sin(up * 21.0)) * sin(up * 34.0 + d.x / away * 5.0 - uT * 0.1); c = mix(c, TOP * 1.5, 0.35 * smoothstep(0.25, 0.9, cl) * smoothstep(0.03, 0.2, up));
  // the cathedral
  vec2 p = floor((vP.xy + d.xy / away * 70.0) * 1.6) / 1.6;
  float on = box(p, vec2(-9.0, -4.0), vec2(5.0, 6.5)) + spire(p, -8.0, 1.8, 9.0, 18.0) + spire(p, 4.0, 1.8, 8.0, 16.0) + spire(p, -2.0, 3.4, 7.5, 12.5) + spire(p, 11.0, 0.9, 4.0, 8.5) + spire(p, -30.0, 1.1, 5.0, 10.0) + spire(p, 24.0, 2.0, 8.0, 16.5) + box(p, vec2(24.0, -4.0), vec2(33.0, 5.0)) + spire(p, 45.0, 1.6, 6.0, 13.0);
  if (on > 0.0) { c = mix(vec3(0.035, 0.008, 0.012), HAZE, 0.42 + 0.3 * smoothstep(9.0, 0.0, p.y)); if (length(p - vec2(-2.0, 6.0)) < 1.5 || (abs(mod(p.x, 3.4) - 1.7) < 0.5 && p.y > 1.2 && p.y < 4.0 && ((p.x > -9.0 && p.x < 5.0 && abs(p.x + 2.0) > 1.6) || (p.x > 26.0 && p.x < 33.0)))) c = vec3(1.5, 0.46, 0.09) * (0.75 + 0.25 * sin(uT * 3.0 + p.x)); }
  // dead trees and hills, half as far
  p = floor((vP.xy + d.xy / away * 34.0) * 4.0) / 4.0;
  float hill = 1.4 + 1.1 * sin(p.x * 0.23) + 0.6 * sin(p.x * 0.61 + 1.0);
  if (p.y < hill) c = mix(vec3(0.030, 0.010, 0.012), HAZE, 0.34);
  // the ones who wait, one behind another
  p = vP.xy + d.xy / away * 24.0; p.x -= uT * 0.25; float who = floor(p.x / 1.5), lx = mod(p.x, 1.5) - 0.75, tall = 1.45 + 0.3 * h1(who); p.y += 0.25 - 0.05 * abs(sin(uT * 2.0 + who * 2.0));
  if ((abs(lx) < 0.24 * smoothstep(tall * 1.5, 0.0, p.y) + 0.05 && p.y < tall - 0.28 && p.y > -0.3) || length((vec2(lx, p.y) - vec2(0.0, tall - 0.14)) * vec2(1.0, 0.9)) < 0.15) c = vec3(0.050, 0.014, 0.016);
  // the ground: ash, with the fire showing through where it has split
  if (d.y < 0.0) {
    float t = vCam.y / -d.y; vec3 g = vCam + d * t;
    float far = max(0.0, vCam.z > 0.0 ? -g.z : g.z);
    if (far < 34.0) {
      vec2 q = floor(g.xz * 4.0) / 4.0; vec3 ash = mix(vec3(0.085, 0.048, 0.048), vec3(0.15, 0.085, 0.078), h2(q));
      float split = abs(sin(q.x * 0.9 + 1.7 * sin(q.y * 0.55)) * sin(q.y * 0.8 + 1.3 * sin(q.x * 0.7)));
      if (split < 0.045) ash = vec3(1.7, 0.42, 0.06) * (0.7 + 0.3 * sin(uT * 2.0 + q.x));
      ash *= 1.0 - 0.35 * smoothstep(1.3, 0.5, abs(g.x + 0.4 * sin(g.z * 0.4))) * step(0.05, split); // a path, worn by one pair of boots
      c = mix(ash, HAZE, smoothstep(2.0, 34.0, far));
    }
  }
  // graves on both sides of it
  for (int i = 0; i < 2; i++) {
    float K = i == 0 ? 15.0 : 7.5; p = vP.xy + d.xy / away * K; p = floor(p * 14.0) / 14.0;
    float cell = floor(p.x / 1.7 + float(i) * 0.4), x = p.x - (cell + 0.5 - float(i) * 0.4) * 1.7, k = h2(vec2(cell, K)); x += (k - 0.5) * 0.5 + p.y * (h1(cell + K) - 0.5) * 0.35;
    if (abs(cell) < 1.0 + float(1 - i) || k < 0.25) continue;
    float g = k > 0.62 ? step(abs(x), 0.08) * step(p.y, 1.35) + step(abs(x), 0.36) * step(abs(p.y - 0.95), 0.08) : step(abs(x), 0.32) * step(p.y, 0.85) + step(length(vec2(x, p.y - 0.85)), 0.32);
    if (g > 0.0 && p.y > -0.4) c = mix(vec3(0.028, 0.012, 0.014), HAZE, i == 0 ? 0.36 : 0.14);
  }
  // chains hanging out of the sky
  p = vP.xy + d.xy / away * 11.0; float ch = floor(p.x / 3.1), cx = p.x - (ch + 0.5) * 3.1 + (h1(ch) - 0.5) * 1.6 + 0.10 * sin(uT * 0.7 + ch * 2.0) * (6.0 - p.y) * 0.3, ln = mod(p.y, 0.36);
  if (p.y > 2.3 + 2.0 * h1(ch + 7.0)) { float link = mod(floor(p.y / 0.36), 2.0) < 1.0 ? step(abs(abs(cx) - 0.07), 0.028) + step(abs(cx), 0.09) * step(abs(ln - 0.18), 0.18) * step(0.15, abs(ln - 0.18)) : step(abs(cx), 0.032); if (link > 0.0) c = mix(vec3(0.03, 0.014, 0.016), HAZE, 0.2); }
  // embers going up
  for (int i = 0; i < 3; i++) { float K = 2.0 + float(i) * 3.0; p = vP.xy + d.xy / away * K; p.y -= uT * (0.5 + 0.2 * float(i)); p.x += 0.2 * sin(p.y * 1.3 + float(i)); vec2 e = floor(p * 1.6), f = fract(p * 1.6) - 0.5 - 0.6 * (vec2(h2(e), h2(e + 9.0)) - 0.5); if (h2(e + 31.0) > 0.72 && max(abs(f.x), abs(f.y)) < 0.028) c += vec3(2.4, 0.75, 0.12) * (0.6 + 0.4 * sin(uT * 9.0 + e.x)); }
  // the edge of the hole burns
  c = mix(c, vec3(1.5, 0.22, 0.03), smoothstep(0.42, 0.0, edge) * 0.75);
  if (edge < 0.115) c = vec3(2.3, 0.80, 0.12); if (edge < 0.058) c = vec3(3.0, 2.0, 0.95);
  gl_FragColor = vec4(c, 1.0);
  ${OUT}
}`;
const SEAL_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
void main() { if (gateHalf(vP.y, vP.x < 0.0 ? -1.0 : 1.0) - floor(abs(vP.x) * 18.0) / 18.0 < 0.0) discard; gl_FragColor = vec4(0.0); }`;
// the light it throws on the air round it
const HALO_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
void main() {
  if (gateHalf(vP.y, sign(vP.x)) > abs(vP.x)) discard; // (never over what is seen through it)
  float y = clamp(vP.y, ${fl(MID - DOWN + 0.05)}, ${fl(MID + UP - 0.05)}), over = length(vec2(max(0.0, abs(vP.x) - max(0.0, gateHalf(clamp(vP.y, 0.1, ${fl(MID + UP - 0.4)}), sign(vP.x)))), max(0.0, vP.y - ${fl(MID + UP - 0.4)}) * 0.8));
  float a = exp(-over * 3.6) * smoothstep(0.02, 0.2, uOpen) * (0.86 + 0.14 * sin(uT * 7.0 + vP.y * 3.0)) * smoothstep(3.4, 2.1, abs(vP.x)) * smoothstep(5.4, 4.0, vP.y);
  gl_FragColor = vec4(vec3(1.0, 0.16, 0.035) * a * 0.62, 1.0);
  ${OUT}
}`;
// the ground under it: scorched, split, and lit from inside the hole
const GROUND_FS = /* glsl */`
varying vec3 vP; varying vec3 vCam;
${EDGE}
uniform float uBurn;
void main() {
  vec2 q = floor(vP.xz * 9.0) / 9.0; float r = length(q * vec2(0.82, 1.0)), rag = 1.75 + 0.35 * sin(atan(q.y, q.x) * 5.0) + 0.3 * h2(q);
  float a = smoothstep(rag, rag * 0.35, r); if (a <= 0.01) discard;
  float split = abs(sin(q.x * 3.1 + 1.9 * sin(q.y * 2.3)) * sin(q.y * 2.7 + 1.5 * sin(q.x * 2.9)));
  float hot = smoothstep(0.11, 0.0, split) * uBurn, lit = exp(-r * 1.1) * smoothstep(0.1, 0.8, uOpen);
  vec3 c = vec3(0.022, 0.014, 0.014) + vec3(2.2, 0.55, 0.07) * hot + vec3(0.42, 0.055, 0.015) * lit;
  gl_FragColor = vec4(c, a * max(0.82 * uBurn, 0.0));
  ${OUT}
}`;
// embers thrown out of it
const EMBER_VS = /* glsl */`
attribute vec4 seed; varying float vA; uniform float uOpen, uT;
void main() {
  float k = fract(uT * (0.22 + 0.22 * seed.w) + seed.z), a = seed.x * 6.2832; vA = (1.0 - k) * smoothstep(0.1, 0.6, uOpen) * (0.55 + 0.45 * sin(uT * 14.0 + seed.y * 40.0));
  vec3 p = vec3(cos(a) * ${fl(WIDE)} * smoothstep(0.16, 1.0, uOpen), ${fl(MID)} + sin(a) * ${fl(UP - 0.3)}, 0.05);
  p += vec3(0.35 * sin(uT + seed.y * 30.0), 0.5 + seed.y, 0.7 + 1.9 * seed.w) * k; p.y = max(p.y, 0.05);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((14.0 + 22.0 * seed.y) / max(0.3, -mv.z), 1.0, 9.0) * (0.4 + 0.6 * vA);
}`;
const EMBER_FS = /* glsl */`varying float vA; void main() { if (vA < 0.12) discard; gl_FragColor = vec4(mix(vec3(0.45, 0.03, 0.01), vec3(1.5, 0.42, 0.05), vA), 1.0);
  ${OUT}
}`;
// somebody still on the far side: seen through the hole and nowhere else, a dark shape with the fire behind it
const FAR_VS = /* glsl */`
varying vec3 vL, vN, vE, vC; uniform mat4 uInv; uniform vec3 uTint;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0); vL = (uInv * w).xyz; vE = (uInv * vec4(cameraPosition, 1.0)).xyz; vN = normalize(mat3(uInv) * mat3(modelMatrix) * normal);
  #ifdef USE_COLOR
    vC = color * uTint;
  #else
    vC = uTint;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// (edge: the GLSL of the hole's own shape; shut: true, in it, outside the hole; rim, air: the light on them from behind and what the air makes of them)
export const farFS = (edge, shut, rim, air) => /* glsl */`
varying vec3 vL, vN, vE, vC; uniform float uGlow;
${edge}
void main() {
  if (vL.z > 0.0 || vE.z <= 0.0) discard;
  vec3 P = mix(vE, vL, vE.z / (vE.z - vL.z));
  if (${shut}) discard;
  float air = 1.0 - exp(vL.z * 0.075), rim = smoothstep(-0.2, -1.0, vN.z) * 0.5 + 0.35 * max(0.0, abs(vN.x) - 0.5);
  vec3 c = vC * (0.10 + 0.62 * exp(vL.z * 1.1)) * (0.65 + 0.35 * vN.y) + vec3(${rim}) * rim; c = mix(c, vec3(${air}), air);
  c = mix(c, vC * 2.6, uGlow);
  gl_FragColor = vec4(c, 1.0);
  ${OUT}
}`;
const FAR_FS = farFS(EDGE, 'gateHalf(P.y, P.x < 0.0 ? -1.0 : 1.0) - floor(abs(P.x) * 18.0) / 18.0 < 0.03', '0.55, 0.09, 0.03', '0.20, 0.036, 0.026');

// ------------------------------------------------------------------------------------------------ what it is made of
// boxes: [x0, y0, z0, x1, y1, z1, colour, how far it glows]
function boxes(list) {
  const p = [], n = [], c = [], ix = [], C = new THREE.Color();
  const F = [[[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]], [[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[0, -1, 0], [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]];
  for (const [x0, y0, z0, x1, y1, z1, col, k = 1] of list) for (const [N, V] of F) {
    const b = p.length / 3; C.set(col).multiplyScalar(k);
    for (const [u, v, w] of V) { p.push(u ? x1 : x0, v ? y1 : y0, w ? z1 : z0); n.push(...N); c.push(C.r, C.g, C.b); }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  return g;
}
const IRON = 0x2c2328, DARK = 0x17121a, BONE = 0xb9a58c, HOT = 0xff6a1c;
// a tooth, root at the origin and pointing along +x; a lump of torn air; a link of chain along +y
const tooth = () => boxes([[-0.10, -0.11, -0.09, 0.06, 0.11, 0.09, IRON], [0.06, -0.08, -0.07, 0.20, 0.08, 0.07, 0x5c4a44], [0.20, -0.055, -0.05, 0.34, 0.055, 0.05, 0x8a7666], [0.34, -0.03, -0.03, 0.46, 0.03, 0.03, BONE], [-0.02, -0.115, -0.03, 0.03, 0.115, 0.095, HOT]]);
const lump = () => boxes([[-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, DARK], [-0.52, -0.12, -0.3, 0.52, 0.02, 0.52, 0x7a2410]]);
const link = () => boxes([[-0.055, -0.085, -0.018, -0.022, 0.085, 0.018, 0x4a4248], [0.022, -0.085, -0.018, 0.055, 0.085, 0.018, 0x4a4248], [-0.055, 0.06, -0.018, 0.055, 0.092, 0.018, 0x5e545a], [-0.055, -0.092, -0.018, 0.055, -0.06, 0.018, 0x5e545a]]);
const spike = () => boxes([[-0.09, 0, -0.09, 0.09, 0.16, 0.09, IRON], [-0.055, 0.16, -0.055, 0.055, 0.34, 0.055, 0x4a4248], [-0.10, 0.34, -0.10, 0.10, 0.42, 0.10, IRON]]);

const TEETH = 30, LUMPS = 64, LINKS = 13;
// the four chains: which side, the height on the rim they are hooked to, where in the ground they are driven
const CHAINS = [[-1, 2.35, -2.75, 0.55], [1, 2.35, 2.75, 0.55], [-1, 1.0, -2.45, -0.75], [1, 1.0, 2.45, -0.75]];

export function hellgate() {
  const root = new THREE.Group(), u = { uOpen: { value: 0 }, uT: { value: 0 }, uBurn: { value: 0 } }, geos = [], mats = [];
  const sh = (vs, fs, o = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, fog: false, ...o }); mats.push(m); return m; };
  const add = (geo, mat, order = 0) => { geos.push(geo); const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; root.add(m); return m; };
  const plane = (w, h, y) => new THREE.PlaneGeometry(w, h).translate(0, y, 0);
  // (drawn after the world and before whoever is past it, without a depth of its own: they are behind it, and must show)
  add(plane(4.4, 4.3, 2.1), sh(VS, PLACE_FS, { side: THREE.DoubleSide, depthWrite: false }), 2);
  // (...and once they are drawn, its depth: the world's own clouds and mist stay behind it)
  add(plane(4.4, 4.3, 2.1), sh(VS, SEAL_FS, { side: THREE.DoubleSide, colorWrite: false }), 3.5);
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  add(plane(7.4, 5.8, 2.88).translate(0, 0, -0.06), sh(VS, HALO_FS, { ...glow, side: THREE.DoubleSide }), 1);
  const floor = add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(0, 0.05, 0.25), sh(VS, GROUND_FS, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1);
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a0a04 }); mats.push(lit);
  const many = (geo, n) => { geos.push(geo); const m = new THREE.InstancedMesh(geo, lit, n); m.frustumCulled = false; m.renderOrder = 4; root.add(m); return m; };
  const teeth = many(tooth(), TEETH), lumps = many(lump(), LUMPS), links = many(link(), CHAINS.length * LINKS), spikes = many(spike(), CHAINS.length);
  const eg = new THREE.BufferGeometry(), N = 90, sd = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) sd[i] = h1(i * 1.37 + 5);
  eg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); eg.setAttribute('seed', new THREE.Float32BufferAttribute(sd, 4)); geos.push(eg);
  const em = new THREE.Points(eg, sh(EMBER_VS, EMBER_FS)); em.frustumCulled = false; em.renderOrder = 5; root.add(em);
  root.userData.rig = { kind: 'gate', u, open: 0, burn: 0, teeth, lumps, links, spikes, floor, plane: new THREE.Plane(), inv: { value: new THREE.Matrix4() }, where: { value: new THREE.Vector3() }, fire: { value: new THREE.Color(0, 0, 0) }, inside: [], geos, mats, at: -1 };
  root.userData.mats = []; root.userData.height = MID + UP;
  setGate(root, 0);
  return root;
}
export const isGate = (m) => m?.userData?.rig?.kind === 'gate';
export function setGate(model, open) { const R = model.userData.rig; R.open = Math.min(1, Math.max(0, open)); R.u.uOpen.value = R.open; }

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Q2 = new THREE.Quaternion();
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
export function animateGate(model, R, t, dt) {
  const u = R.u, o = R.open; u.uT.value = t;
  // the ground catches as it opens, and goes on smoking a while after it has shut
  R.burn += ((o > 0.05 ? 1 : 0) - R.burn) * Math.min(1, dt * (o > 0.05 ? 3 : 0.9)); u.uBurn.value = R.burn;
  model.updateWorldMatrix(true, false); R.inv.value.copy(model.matrixWorld).invert();
  R.plane.setFromNormalAndCoplanarPoint(P.set(0, 0, 1).transformDirection(model.matrixWorld), A.setFromMatrixPosition(model.matrixWorld));
  const fl2 = sm(0.1, 0.9, o) * (0.92 + 0.08 * Math.sin(t * 11)); const F = R.light || [2.1, 0.62, 0.2]; R.fire.value.setRGB(F[0] * fl2, F[1] * fl2, F[2] * fl2); R.where.value.copy(A).setY(A.y + 1.7);
  for (const X of R.inside) if (X.shadow) { X.model.updateWorldMatrix(true, false); X.shadow.visible = R.plane.distanceToPoint(A.setFromMatrixPosition(X.model.matrixWorld)) > 0.25; }
  if (R.step) { R.step(R, t, dt); return; } // (another kind of hole, with its own things round it: render/rift.js)
  const wide = sm(0.16, 1, o), on = o > 0.03;
  for (let i = 0; i < TEETH; i++) {
    const s = i % 2 ? 1 : -1, y = 0.22 + (i >> 1) / (TEETH / 2) * 3.4 + (s > 0 ? 0.1 : 0), w = gateHalf(y, s, o);
    if (!on || w < 0) { R.teeth.setMatrixAt(i, NONE); continue; }
    const k = 0.72 + 0.62 * h1(i + 3), lean = (h1(i + 40) - 0.5) * 0.7 + (y - MID) * 0.16 * s;
    M.compose(P.set(s * (w + 0.06), y + 0.015 * Math.sin(t * 5 + i), 0.05 * Math.sin(i * 2.1)), Q.setFromEuler(E.set(h1(i) * 3, 0, (s > 0 ? Math.PI : 0) + lean)), S.set(k, k * 0.85, k * 0.9)); R.teeth.setMatrixAt(i, M);
  }
  for (let i = 0; i < LUMPS; i++) {
    const s = i % 2 ? 1 : -1, y = 0.05 + h1(i * 1.7) * 3.85, w = gateHalf(y, s, o), far = h1(i + 90) ** 2;
    if (!on || w < 0) { R.lumps.setMatrixAt(i, NONE); continue; }
    const k = (0.27 - 0.18 * far) * (0.6 + 0.5 * h1(i + 12)), out = 0.05 + far * 0.62 * (0.4 + 0.6 * wide);
    M.compose(P.set(s * (w + out), y + 0.05 * far * Math.sin(t * 1.7 + i * 2), (h1(i + 60) - 0.5) * 0.36), Q.setFromEuler(E.set(h1(i + 1) * 3 + far * t * 0.5, h1(i + 2) * 3, far * t * 0.7)), S.setScalar(k)); R.lumps.setMatrixAt(i, M);
  }
  CHAINS.forEach(([s, y, gx, gz], c) => {
    const w = gateHalf(y, s, o), here = wide > 0.02 && w > 0, slack = (1 - wide) * 0.9 + 0.05;
    M.compose(P.set(gx, -0.06, gz), Q.setFromEuler(E.set(0, c, s * -0.28)), S.setScalar(here ? 1 : 0)); R.spikes.setMatrixAt(c, M);
    A.set(s * (Math.max(0, w) + 0.1), y, 0); B.set(gx - s * 0.05, 0.32, gz);
    const at = (k, V) => V.lerpVectors(A, B, k).setY(Math.max(0.04, A.y + (B.y - A.y) * k - slack * Math.sin(k * Math.PI) + 0.02 * Math.sin(t * 9 + k * 7 + c)));
    for (let i = 0; i < LINKS; i++) {
      const n = c * LINKS + i; if (!here) { R.links.setMatrixAt(n, NONE); continue; }
      at((i + 0.5) / LINKS, P); at(i / LINKS, D); at((i + 1) / LINKS, S); const L = S.sub(D).length(); D.copy(S).normalize();
      M.compose(P, Q.setFromUnitVectors(Y, D).multiply(Q2.setFromAxisAngle(Y, i % 2 ? Math.PI / 2 : 0)), S.set(1, Math.max(0.9, L / 0.135), 1)); R.links.setMatrixAt(n, M);
    }
  });
  for (const m of [R.teeth, R.lumps, R.links, R.spikes]) m.instanceMatrix.needsUpdate = true;
}
// Somebody who may be on either side of it: their own model is cut off at the opening, and a dark twin of every piece of
// it is drawn on the far side, only where the hole shows it. (The renderer needs localClippingEnabled.)
export function throughGate(gate, model) {
  const R = gate.userData.rig, own = new Map(), far = new Map(); if (R.inside.some((x) => x.model === model)) return;
  const X = { model, shadow: model.userData.shadow, twins: [], was: [] }, list = [];
  model.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o !== X.shadow && o.geometry?.attributes?.normal) list.push(o); });
  for (const o of list) {
    const m = o.material; if (Array.isArray(m)) continue;
    // the piece itself: its own material, cut at the plane (the materials a figure flashes and glows with stay the ones it has)
    let k = own.get(m); if (!k) { k = model.userData.mats?.includes(m) || model.userData.mat === m ? m : m.clone(); own.set(m, k); k.clippingPlanes = [R.plane]; k.clipShadows = true; litByGate(k, R); }
    X.was.push([o, m]); o.material = k;
    const key = m.uuid + !!o.geometry.attributes.color; let f = far.get(key);
    if (!f) { f = new THREE.ShaderMaterial({ vertexShader: FAR_VS, fragmentShader: R.farFS || FAR_FS, fog: false, vertexColors: !!m.vertexColors && !!o.geometry.attributes.color, side: m.side, uniforms: { ...R.u, uInv: R.inv, uTint: { value: m.color ? m.color.clone() : new THREE.Color(1, 1, 1) }, uGlow: { value: m.isMeshBasicMaterial ? 1 : 0 } } }); far.set(key, f); R.mats.push(f); }
    const tw = new THREE.Mesh(o.geometry, f); tw.renderOrder = 3; tw.frustumCulled = false; o.add(tw); X.twins.push(tw);
  }
  R.inside.push(X);
}
// The light of the hole on whoever has come through it: from behind them, and a little of it back off the ground.
function litByGate(m, R) {
  if (!m.isMeshLambertMaterial || m.userData.byGate) return;
  m.userData.byGate = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uGate = R.where; s.uniforms.uFire = R.fire;
    s.fragmentShader = 'uniform vec3 uGate, uFire;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `vec3 gd = (viewMatrix * vec4(uGate, 1.0)).xyz + vViewPosition; float gk = length(gd);
  outgoingLight += diffuseColor.rgb * uFire * (0.34 + 1.5 * max(0.0, dot(normalize(normal), gd / gk))) / (1.0 + 0.10 * gk * gk) + uFire * 0.045 * pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'gate'; m.needsUpdate = true;
}
function unlit(m) { if (!m.userData.byGate) return; delete m.userData.byGate; delete m.onBeforeCompile; delete m.customProgramCacheKey; m.needsUpdate = true; }
// done: whole again, on this side
export function leaveGate(gate, model) {
  const R = gate.userData.rig, i = R.inside.findIndex((x) => x.model === model); if (i < 0) return;
  const X = R.inside.splice(i, 1)[0];
  for (const t of X.twins) t.removeFromParent();
  for (const [o, m] of X.was) { if (o.material !== m) o.material.dispose(); o.material = m; m.clippingPlanes = null; unlit(m); }
  if (X.shadow) X.shadow.visible = true;
}
export const beyondGate = (gate, x, z) => gate.userData.rig.plane.distanceToPoint(A.set(x, gate.position.y, z)) < 0;
export function disposeGate(gate) {
  const R = gate.userData.rig;
  for (const X of [...R.inside]) leaveGate(gate, X.model);
  for (const g of R.geos) g.dispose(); for (const m of R.mats) m.dispose();
}
