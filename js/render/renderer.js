// three.js scene: terrain chunks with a custom light model, sky, clouds, weather and model lighting.
import * as THREE from '../../vendor/three/three.module.min.js';
import { meshChunk } from '../world/mesher.js';
import { WORLD } from '../world/geo.js';
import { clamp, lerp, smoothstep, hash2 } from '../core/math.js';
import { profileOf, renderScale, viewChunks } from './quality.js';
import { LOOK } from './vox.js';

const TERRAIN_VS = `
attribute vec3 acol; attribute vec2 lit; attribute float apat;
varying vec3 vCol; varying vec2 vLit; varying vec3 vN; varying float vDepth; varying vec3 vW; varying float vPat;
void main(){
  vCol = pow(acol, vec3(2.2)); vLit = lit; vN = normal; vPat = apat;
  vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
  vec4 mv = viewMatrix * w; vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
// Fine paint for the blocks (Trap Trick paints its faces this finely): each face is 16 x 16 texels of 1/16 m, coloured by
// the block's pattern (mesher.js PAT) - bricks, boards, tiles, thatch, cobbles, bark, leaves, book spines. It fades out
// where a texel is smaller than a pixel, so far blocks keep their plain colour and nothing shimmers. Crossed plants
// (grass, flowers, wheat) are cut into blades and stems here.
const PAINT = `
float hh(vec3 p){ p = mod(p, 241.0); return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float lumi(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 paint(vec3 c, vec3 n, vec3 w, inout float alpha){
  float pv = vPat + 0.001; float id = floor(pv * 0.5); float ht = clamp(vPat - id * 2.0, 0.0, 1.0);
  int m = int(id);
  if (m == 0) return c;
  float fw = max(fwidth(w.x), max(fwidth(w.y), fwidth(w.z))) * 16.0;
  float f = clamp(1.6 - fw, 0.0, 1.0);
  vec3 q = w - n * 0.01; vec3 bp = floor(q); vec3 lp = q - bp;
  #ifdef CROSS
  // blades, stems and heads cut out of the crossed quads (ht runs 0 at the root to 1 at the tip)
  float s = fract(w.x + 0.001);
  if (m == 23) { float col = floor(s * 20.0); float hc = 0.45 + 0.55 * hh(vec3(col, 3.0, 0.0) + bp); if (ht > hc || hh(vec3(col, 5.0, 1.0) + bp) < 0.22) { discard; return c; } return c * (0.8 + 0.35 * hh(vec3(col, 7.0, 2.0) + bp)); }
  if (m == 24) {
    vec2 hd = vec2((s - 0.5) * 1.1, (ht - 0.8) * 1.0); float r = length(hd);
    if (r < 0.15) return r < 0.05 ? vec3(0.8, 0.6, 0.1) * lumi(c) * 2.5 : c * (1.0 - r * 1.5);
    if (abs(s - 0.5) < 0.035 && ht < 0.8) return vec3(0.07, 0.16, 0.04) * (0.5 + ht);
    if (ht > 0.25 && ht < 0.38 && abs(s - 0.5 - (ht - 0.25) * (s > 0.5 ? 1.0 : -1.0)) < 0.13 && abs(s - 0.5) > 0.03) return vec3(0.08, 0.2, 0.05);
    discard; return c;
  }
  if (m == 25) { float col = floor(s * 16.0); if (mod(col, 2.0) > 0.5 || ht > 0.85 + 0.15 * hh(vec3(col, 1.0, 0.0) + bp)) { discard; return c; } if (ht > 0.62) return c * (mod(floor(ht * 24.0), 2.0) > 0.5 ? 1.15 : 0.92); return c * vec3(0.8, 0.95, 0.6); }
  return c;
  #else
  bool up = n.y > 0.5, side = abs(n.y) < 0.5;
  // too far for the pattern to show: the plain colour, without working it out (grass keeps its fringe, below)
  if (f <= 0.0 && m != 1 && m < 29) return c;
  // the side of a low top of grass (a quarter to three quarters high): the grass drawn as if moved down to it
  float sh = 0.0; if (m >= 29 && m <= 31) { sh = 1.0 - float(m - 28) * 0.25; m = 1; }
  vec2 uv = side ? vec2(abs(n.x) > 0.5 ? lp.z : lp.x, min(lp.y + sh, 0.999)) : lp.xz;
  vec2 t = min(floor(uv * 16.0), 15.0);
  float fs = n.x + n.y * 2.0 + n.z * 4.0;
  float r = hh(vec3(t, fs) + bp * 16.0);
  vec3 d = c; vec3 far = c;
  float L = lumi(c);
  if (m == 1) {                                         // grass: blades on top, a ragged green fringe over the soil on the sides
    vec3 G = vec3(0.74, 3.4, 1.19);
    if (up) { float cl = hh(vec3(floor(t / 4.0), 3.0) + bp * 4.0); d = c * (0.84 + 0.16 * cl + 0.18 * (r - 0.5)); if (r > 0.9) d *= 1.18; }
    else if (side) {
      float len = 3.0 + floor(hh(vec3(t.x, 9.0, fs) + bp) * 3.0);
      far = mix(c, c * G, smoothstep(0.72, 0.86, uv.y));
      d = t.y >= 16.0 - len ? c * G * (0.82 + 0.3 * r) : c * (0.84 + 0.3 * r) * (t.y == 15.0 - len ? 0.72 : 1.0);
    } else d = c * (0.84 + 0.3 * r);
  }
  else if (m == 2 || m == 17 && !up) { d = c * (0.84 + 0.3 * r) * (0.92 + 0.12 * hh(vec3(floor(t / 3.0), 4.0) + bp)); if (hh(vec3(t, 7.0) + bp * 16.0) > 0.95) d = c * 1.3; }
  else if (m == 3) { d = c * (0.8 + 0.14 * hh(vec3(floor(t / 4.0), 1.0) + bp) + 0.1 * hh(vec3(floor((t + 2.0) / 5.0), 2.0) + bp) + 0.1 * (r - 0.5)); if (r > 0.96) d *= 1.25; }
  else if (m == 4) {                                    // cobbles: rounded stones in mortar
    float row = floor(t.y / 4.0), off = mod(row, 2.0) * 2.0; vec2 cell = vec2(floor((t.x + off) / 4.0), row); vec2 l = vec2(mod(t.x + off, 4.0), mod(t.y, 4.0));
    if (l.x == 0.0 || l.y == 0.0) d = c * 0.62; else { d = c * (0.78 + 0.32 * hh(vec3(cell, 6.0) + bp * 8.0)); if (l.y == 3.0) d *= 1.14; if (l.x == 3.0) d *= 0.88; }
  }
  else if (m == 5) { vec2 cell = floor(t / 2.0); float pr = hh(vec3(cell, 8.0) + bp * 8.0); d = c * (0.8 + 0.36 * pr + 0.06 * (r - 0.5)); if (hh(vec3(cell, 9.0) + bp * 8.0) < 0.22) d = c * 0.7; }
  else if (m == 6) {                                    // bricks in running bond, pale mortar
    float row = floor(t.y / 4.0), off = mod(row, 2.0) * 4.0; float bx = floor((t.x + off) / 8.0);
    if (mod(t.x + off, 8.0) == 0.0 || mod(t.y, 4.0) == 0.0) d = vec3(L * 1.5 + 0.02); else d = c * (0.84 + 0.26 * hh(vec3(bx, row, 4.0) + bp * 4.0) + 0.06 * (r - 0.5));
  }
  else if (m == 7) {                                    // boards: seams, butt joints, nails, grain
    float row = floor(t.y / 4.0), rr = hh(vec3(row, 2.0, fs) + bp * 4.0), jx = floor(hh(vec3(row, 5.0, fs) + bp * 4.0) * 16.0);
    d = c * (0.86 + 0.22 * rr) * (0.94 + 0.06 * sin(uv.x * 37.0 + rr * 20.0 + t.y * 1.7));
    if (mod(t.y, 4.0) == 0.0) d = c * 0.55; else if (t.x == jx) d = c * 0.62; else if (mod(t.y, 4.0) == 2.0 && t.x == jx + 1.0) d = c * 0.6;
  }
  else if (m == 8) {                                    // bark on the sides, growth rings on the ends
    if (side) { float st = hh(vec3(t.x, floor(t.y / 5.0 + hh(vec3(t.x, 1.0, 0.0) + bp) * 3.0), 3.0) + bp); d = c * (0.72 + 0.36 * st); if (hh(vec3(t.x, 2.0, fs) + bp) < 0.2) d = c * 0.55; }
    else { float rd = length(t + 0.5 - 8.0); d = rd > 7.0 ? c * 0.6 : c * (mod(floor(rd), 2.0) > 0.5 ? 0.86 : 1.06); if (rd < 1.2) d = c * 0.75; }
  }
  else if (m == 9) { d = c * (0.78 + 0.3 * hh(vec3(floor(t / 3.0), 5.0) + bp * 6.0)); if (r < 0.14) d = c * 0.45; else if (r > 0.9) d *= 1.25; }
  else if (m == 10) {                                   // roof tiles: rows that overlap, each tile shaded
    float row = floor(t.y / 4.0), off = mod(row, 2.0) * 2.0, tx = floor((t.x + off) / 4.0); vec2 l = vec2(mod(t.x + off, 4.0), mod(t.y, 4.0));
    d = c * (0.86 + 0.24 * hh(vec3(tx, row, 2.0) + bp * 4.0)); if (l.y == 0.0) d = c * 0.55; else if (l.y == 3.0) d *= 1.12; if (l.x == 0.0) d *= 0.72;
  }
  else if (m == 11) { d = c * (0.91 + 0.09 * hh(vec3(floor(t / 2.0), 1.0) + bp * 8.0) + 0.05 * (r - 0.5) + 0.03 * sin(uv.y * 9.0 + uv.x * 2.0 + hh(bp) * 6.0)); }
  else if (m == 12) {                                   // thatch: straw in bundles
    float a = side ? t.x : t.x, b = side ? t.y : t.y;
    d = c * (0.76 + 0.36 * hh(vec3(a, floor(b / 6.0), 4.0) + bp * 4.0) + 0.06 * (r - 0.5)); if (mod(b, 4.0) == 0.0) d *= 0.76;
  }
  else if (m == 13) { d = c * (mod(t.x + t.y, 2.0) > 0.5 ? 1.05 : 0.93) * (0.97 + 0.06 * r); }
  else if (m == 14) { vec2 u = (t + 0.5) / 16.0; float v = sin(u.x * 5.0 + u.y * 3.0 + hh(bp) * 6.0) + 0.3 * sin(u.y * 13.0 + u.x * 4.0); d = abs(v) < 0.09 ? c * 0.78 : c * (0.97 + 0.05 * r); }
  else if (m == 15) {                                   // barrel: staves and iron hoops
    if (side) { d = mod(t.x, 4.0) == 0.0 ? c * 0.55 : c * (0.88 + 0.2 * hh(vec3(floor(t.x / 4.0), 1.0, fs) + bp)); if (t.y == 2.0 || t.y == 3.0 || t.y == 12.0 || t.y == 13.0) d = vec3(L * 0.5) * vec3(0.9, 0.9, 1.0); }
    else { float rd = length(t + 0.5 - 8.0); d = rd > 6.5 ? vec3(L * 0.5) : (mod(t.x, 4.0) == 0.0 ? c * 0.6 : c); }
  }
  else if (m == 16) {                                   // a bookshelf: shelves and rows of spines
    if (side) {
      float sh = t.y >= 8.0 ? 1.0 : 0.0, base = sh * 8.0 + 1.0;
      if (t.y == 0.0 || t.y == 7.0 || t.y == 8.0 || t.y == 15.0 || t.x == 0.0 || t.x == 15.0) d = c * 1.1;
      else {
        float bid = floor(t.x / 2.0) + sh * 9.0 + fs * 3.0, hb = 4.0 + floor(hh(vec3(bid, 2.0, 0.0) + bp) * 3.0), k = hh(vec3(bid, 3.0, 1.0) + bp);
        vec3 pal = k < 0.2 ? vec3(0.4, 0.05, 0.04) : k < 0.4 ? vec3(0.06, 0.2, 0.08) : k < 0.6 ? vec3(0.05, 0.08, 0.3) : k < 0.8 ? vec3(0.42, 0.26, 0.06) : vec3(0.22, 0.1, 0.05);
        d = t.y - base > hb ? c * 0.22 : pal * (L / 0.08) * 0.9 * (mod(t.x, 2.0) > 0.5 ? 0.85 : 1.0);
        if (t.y - base == hb - 1.0 && t.y - base <= hb) d = vec3(0.6, 0.45, 0.1) * (L / 0.08) * 0.9;
      }
    } else d = c * (mod(t.y, 4.0) == 0.0 ? 0.6 : 0.95 + 0.08 * r);
  }
  else if (m == 17) { float l = mod(t.y, 4.0); d = c * ((l == 1.0 || l == 2.0) ? 1.08 : 0.72) * (0.9 + 0.2 * r); }
  else if (m == 18) { d = c * (0.95 + 0.08 * r); if (up) d *= 0.96 + 0.05 * sin(uv.x * 20.0 + sin(uv.y * 6.0) * 2.0); if (r > 0.97) d *= 1.15; }
  else if (m == 19) {                                   // a window: frame and mullions, opaque; the panes stay glass
    if (t.x == 0.0 || t.x == 15.0 || t.y == 0.0 || t.y == 15.0 || t.x == 8.0 || t.y == 8.0) { d = vec3(0.07, 0.045, 0.025) * (0.6 + L * 2.0); alpha = 1.0; }
    else if (abs(t.x - t.y - 3.0) < 1.0 || abs(t.x - t.y + 6.0) < 0.6) d = c * 1.35;
  }
  else if (m == 20) { d = c * (0.85 + 0.25 * hh(vec3(0.0, t.y, fs) + bp)); if (t.y == 15.0) d *= 1.2; }
  else if (m == 21) {                                   // a crate: frame, brace, boards
    if (t.x < 2.0 || t.x > 13.0 || t.y < 2.0 || t.y > 13.0) d = c * 1.1; else if (abs(t.x - t.y) < 1.5) d = c * 1.04; else d = mod(t.x, 4.0) == 0.0 ? c * 0.6 : c * (0.86 + 0.12 * hh(vec3(floor(t.x / 4.0), 3.0, fs) + bp));
    if (t.x == 2.0 || t.y == 2.0) d *= 0.75;
  }
  else if (m == 22) { d = c * (0.88 + 0.16 * hh(vec3(0.0, floor(t.y / 2.0), bp.y)) + 0.05 * (r - 0.5)); }
  else if (m == 26) { float l = mod(t.x, 4.0); d = (l == 1.0 || l == 2.0 || t.y == 1.0 || t.y == 14.0) ? c * (l == 1.0 ? 1.2 : 0.95) : c * 0.15; }
  else if (m == 28) {                                   // a lantern: an iron frame round glowing panes
    bool fr = t.x < 2.0 || t.x > 13.0 || t.y < 2.0 || t.y > 13.0 || (side && t.x == 8.0);
    d = fr || !side ? vec3(0.035, 0.032, 0.03) * (up && length(t + 0.5 - 8.0) < 3.0 ? 3.0 : 1.0) : c * (1.05 + 0.15 * (1.0 - abs(uv.y - 0.5) * 2.0));
  }
  else if (m == 27) {                                   // ashlar: big dressed stones
    float row = floor(t.y / 8.0), off = mod(row, 2.0) * 4.0; vec2 l = vec2(mod(t.x + off, 8.0), mod(t.y, 8.0)); float sid = hh(vec3(floor((t.x + off) / 8.0), row, 5.0) + bp * 4.0);
    d = (l.x == 0.0 || l.y == 0.0) ? c * 0.58 : c * (0.84 + 0.22 * sid + 0.08 * (r - 0.5)) * (l.y == 7.0 ? 1.08 : 1.0);
  }
  return mix(far, d, f);
  #endif
}
`;
const TERRAIN_FS = `
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmb; uniform vec3 uTorch; uniform vec3 uFogCol;
uniform float uFogNear; uniform float uFogFar; uniform float uOpacity; uniform vec4 uPlayer; uniform vec3 uPlayerCol; uniform float uTime;
uniform vec4 uCutBox; uniform float uCutY; uniform vec4 uLeafBox; uniform float uLeafY; uniform vec4 uFocus; uniform vec3 uHaze; uniform float uGrade;
varying vec3 vCol; varying vec2 vLit; varying vec3 vN; varying float vDepth; varying vec3 vW; varying float vPat;
${PAINT}
void main(){
  // Dollhouse cutaway: inside a building, everything of it above head height is not drawn.
  if (vW.y > uCutY && vW.x > uCutBox.x && vW.x < uCutBox.z && vW.z > uCutBox.y && vW.z < uCutBox.w) discard;
  // In a fight under trees, the leaves over the field (and between it and the camera) are not drawn either.
  // (whole blocks: the block a face belongs to is just behind it)
  if (uLeafY < 9000.0 && int(floor((vPat + 0.001) * 0.5)) == 9) {
    vec3 lb = floor(vW - normalize(vN) * 0.01);
    if (lb.y >= uLeafY && lb.x >= uLeafBox.x && lb.x < uLeafBox.z && lb.z >= uLeafBox.y && lb.z < uLeafBox.w) discard;
  }
  // and a trunk standing between the camera and the fight is drawn see-through (every other pixel)
  if (uFocus.w > 0.0 && int(floor((vPat + 0.001) * 0.5)) == 8) {
    vec3 cf = uFocus.xyz - cameraPosition; float L = length(cf); vec3 dir = cf / L;
    float t = dot(vW - cameraPosition, dir);
    if (t > 0.0 && t < L - 1.0 && length(vW - cameraPosition - dir * t) < uFocus.w * (0.35 + 0.65 * t / L) && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard;
  }
  float s = vLit.x, b = vLit.y;
  vec3 n = normalize(vN);
  float ndl = max(dot(n, uSunDir), 0.0);
  float s2 = s * s;
  vec3 light = uAmb * (0.28 + 0.72 * s2) * (0.82 + 0.18 * n.y) + uSunCol * ndl * s2 * s + uTorch * b * b * 1.25;
  float pd = distance(vW, uPlayer.xyz);
  if (uPlayer.w > 0.0) light += uPlayerCol * pow(max(0.0, 1.0 - pd / uPlayer.w), 1.5);
  float alpha = uOpacity;
  vec3 c = paint(vCol, n, vW, alpha) * light;
  vec3 vd = normalize(vW - cameraPosition);
  #ifdef WATER
  c += vec3(0.02, 0.04, 0.06) * (0.5 + 0.5 * sin(vW.x * 0.7 + uTime * 1.3) * sin(vW.z * 0.6 + uTime));
  if (n.y > 0.5) { // the surface: sky reflected at grazing angles, and the sun glinting on small waves
    vec3 wn = normalize(vec3(sin(vW.x * 1.3 + uTime * 1.1) * 0.05 + sin(vW.z * 0.8 - uTime * 0.7) * 0.04, 1.0, cos(vW.z * 1.2 + uTime * 0.9) * 0.05 + cos(vW.x * 0.6 + uTime * 0.6) * 0.03));
    float fres = pow(1.0 - max(dot(-vd, wn), 0.0), 4.0);
    c = mix(c, uFogCol * 0.95, fres * 0.6 * s);
    float spec = pow(max(dot(reflect(vd, wn), uSunDir), 0.0), 90.0) * s2;
    c += uSunCol * spec * 2.2;
    alpha = min(1.0, uOpacity + fres * 0.2 + spec * 0.5);
  }
  #endif
  // gentle grade: a touch more contrast and saturation in the mid-tones
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(lum), c, 1.0 - 0.06 * uGrade);
  // aerial perspective: distance haze takes on the sun's colour when you look toward it
  float sunward = pow(max(dot(vd, uSunDir), 0.0), 5.0);
  vec3 fogc = mix(uFogCol, uHaze, sunward * 0.55 * uGrade);
  float f = smoothstep(uFogNear, uFogFar, vDepth);
  gl_FragColor = vec4(mix(c, fogc, f), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FS = `
uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uNight; uniform vec3 uFogCol; uniform float uMist; uniform float uLandFog;
varying vec3 vDir;
float h(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vDir);
  float t = clamp(d.y * 1.6, 0.0, 1.0);
  vec3 c = mix(uHor, uTop, pow(t, 0.7));
  float sd = dot(d, uSunDir);
  c += uSunCol * (pow(max(sd, 0.0), 12.0) * 0.35 + smoothstep(0.9993, 0.9996, sd) * 2.5);
  float md = dot(d, -uSunDir);
  c += vec3(0.8, 0.85, 1.0) * smoothstep(0.9990, 0.9993, md) * uNight * 1.2;
  if (uNight > 0.01 && d.y > 0.0) { vec3 q = floor(d * 220.0); float st = step(0.9965, h(q)); c += vec3(st) * uNight * (0.6 + 0.4 * h(q + 3.0)); }
  if (d.y < 0.0) c = mix(c, uHor * 0.6, clamp(-d.y * 4.0, 0.0, 1.0));
  if (d.y < 0.0 && uLandFog > 0.5) c = mix(c, uFogCol, clamp(-d.y * 8.0, 0.0, 1.0)); // Fast: the land not drawn past the fog
  c = mix(c, uFogCol, uMist);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Renderer {
  constructor(canvas, settings) {
    this.settings = settings;
    this.canvas = canvas;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, renderScale(settings)));
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.08, 900);
    this.scene.fog = new THREE.Fog(0x8899aa, 50, 160);
    this.fwd = new THREE.Vector3();
    this.U = {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0.5, 0.5, 0.5) },
      uTorch: { value: new THREE.Color(1, 0.7, 0.4) }, uFogCol: { value: new THREE.Color(0.6, 0.7, 0.8) }, uFogNear: { value: 50 }, uFogFar: { value: 160 },
      uPlayer: { value: new THREE.Vector4(0, 0, 0, 0) }, uPlayerCol: { value: new THREE.Color(0.9, 0.65, 0.35) }, uTime: { value: 0 },
      uCutBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutY: { value: 9999 }, uLeafBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uLeafY: { value: 9999 }, uFocus: { value: new THREE.Vector4(0, 0, 0, 0) },
      uHaze: { value: new THREE.Color(1, 0.8, 0.6) }, uGrade: { value: 1 },
    };
    const mk = (opacity, extra = {}) => new THREE.ShaderMaterial({ vertexShader: TERRAIN_VS, fragmentShader: TERRAIN_FS, uniforms: { ...this.U, uOpacity: { value: opacity } }, ...extra });
    this.matOpaque = mk(1);
    this.matTrans = mk(0.72, { transparent: true, depthWrite: false, defines: { WATER: 1 } });
    this.matCross = mk(1, { side: THREE.DoubleSide, defines: { CROSS: 1 } });
    this.chunkMeshes = new Map();
    this.terrain = new THREE.Group();
    this.scene.add(this.terrain);
    // Lights for character models (Lambert).
    this.sun = new THREE.DirectionalLight(0xffffff, 1.6);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x50402a, 0.9);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.playerLamp = new THREE.PointLight(0xffb060, 0, 9, 1.4);
    this.scene.add(this.playerLamp);
    this.buildSky();
    this.buildClouds();
    this.buildRain();
    this.flash = 0;
    this.applyLook();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.gl.setSize(w, h, false);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  // The film look: filmic tone mapping and a light grade (Settings can turn it off).
  applyLook() {
    const on = this.settings.filmLook !== false;
    this.gl.toneMapping = on ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    this.gl.toneMappingExposure = on ? 1.12 : 1;
    if (this.U) this.U.uGrade.value = on ? 1 : 0;
    for (const m of [this.matOpaque, this.matTrans, this.matCross, this.sky?.material]) if (m) m.needsUpdate = true;
    // the vignette is a page layer the browser blends over the whole screen every frame: not on the Fast setting
    const Q = profileOf(this.settings);
    document.body.classList.toggle('film', on && Q.fx);
    document.body.classList.toggle('lowfx', !Q.fx);
    if (this.clouds) this.clouds.count = Math.min(Q.clouds, this.cloudData.length);
    if (this.skyU) this.skyU.uLandFog.value = Q.fogCull ? 1 : 0;
  }
  setPixelRatio() { this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, renderScale(this.settings))); this.resize(); }

  buildSky() {
    this.skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: this.U.uSunDir, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uFogCol: this.U.uFogCol, uMist: { value: 0 }, uLandFog: { value: 0 } };
    const geo = new THREE.SphereGeometry(700, 24, 16);
    this.sky = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false }));
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
  }
  buildClouds() {
    const n = 220;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    this.cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, fog: true });
    this.clouds = new THREE.InstancedMesh(geo, this.cloudMat, n);
    this.clouds.frustumCulled = false;
    this.cloudData = [];
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const c = { x: (hash2(i, 1, 9) - 0.5) * 1400, z: (hash2(i, 2, 9) - 0.5) * 1400, sx: 14 + hash2(i, 3, 9) * 40, sz: 12 + hash2(i, 4, 9) * 30, sy: 3 + hash2(i, 5, 9) * 3, y: 112 + hash2(i, 6, 9) * 10 };
      this.cloudData.push(c);
      m.makeScale(c.sx, c.sy, c.sz); m.setPosition(c.x, c.y, c.z);
      this.clouds.setMatrixAt(i, m);
    }
    this.scene.add(this.clouds);
    this.cloudOffset = 0;
  }
  buildRain() {
    const n = 1400;
    const pos = new Float32Array(n * 6);
    this.rainDrops = [];
    for (let i = 0; i < n; i++) this.rainDrops.push({ x: (Math.random() - 0.5) * 50, y: Math.random() * 30, z: (Math.random() - 0.5) * 50, v: 18 + Math.random() * 8 });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9ab0c8, transparent: true, opacity: 0.45 }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.scene.add(this.rain);
  }

  // Environment: time of day (hours, fractional), weather intensities, region effects.
  updateEnv(hours, weather, opts = {}) {
    const a = ((hours - 6) / 24) * Math.PI * 2;
    const sd = new THREE.Vector3(Math.cos(a), Math.sin(a), 0.32).normalize();
    const day = smoothstep(-0.1, 0.22, sd.y);
    const dusk = clamp(1 - Math.abs(sd.y) / 0.28, 0, 1) * smoothstep(-0.25, 0.0, sd.y);
    const rain = weather.rain || 0, cloud = Math.max(weather.cloud || 0, rain), fogW = weather.fog || 0;
    const mist = clamp(Math.max(fogW, opts.mist || 0), 0, 1);
    const nv = opts.nightVision || 0;
    const lightDir = day > 0.05 ? sd : sd.clone().multiplyScalar(-1);
    this.U.uSunDir.value.copy(lightDir);
    const sunCol = new THREE.Color().setRGB(1.0, 0.94, 0.84).lerp(new THREE.Color(1.0, 0.55, 0.3), dusk).multiplyScalar(lerp(0.32, 1.05, day) * (1 - cloud * 0.6));
    if (day < 0.05) sunCol.setRGB(0.26, 0.31, 0.45).multiplyScalar(1 - cloud * 0.7);
    this.U.uSunCol.value.copy(sunCol);
    const amb = new THREE.Color(0.08, 0.09, 0.15).lerp(new THREE.Color(0.58, 0.62, 0.7), day).lerp(new THREE.Color(0.5, 0.5, 0.52).multiplyScalar(0.4 + day * 0.6), cloud * 0.5);
    if (nv) amb.lerp(new THREE.Color(0.32, 0.36, 0.42), nv * (1 - day));
    if (this.flash > 0) amb.lerp(new THREE.Color(1.4, 1.4, 1.6), this.flash);
    this.U.uAmb.value.copy(amb);
    this.U.uTorch.value.setRGB(1.0, 0.68, 0.36).multiplyScalar(0.55 + (1 - day) * 0.75);
    const top = new THREE.Color(0.015, 0.02, 0.05).lerp(new THREE.Color(0.28, 0.5, 0.86), day);
    const hor = new THREE.Color(0.04, 0.05, 0.1).lerp(new THREE.Color(0.68, 0.78, 0.9), day).lerp(new THREE.Color(0.95, 0.52, 0.28), dusk * 0.8);
    const grey = new THREE.Color(0.45, 0.48, 0.52).multiplyScalar(0.25 + 0.75 * day);
    top.lerp(grey, cloud * 0.75); hor.lerp(grey, cloud * 0.6);
    const mistCol = new THREE.Color(0.52, 0.52, 0.55).multiplyScalar(0.2 + 0.8 * day);
    const fogCol = hor.clone().lerp(mistCol, mist);
    // under a mountain: the dark beyond the lamps is dark, and neither sun nor sky light the people; the lamps,
    // crystals and forges light the rock through the blocks' own light (vox.js)
    const cave = clamp(opts.cave || 0, 0, 1);
    if (cave) {
      fogCol.lerp(new THREE.Color(0.035, 0.03, 0.03), cave);
      sunCol.lerp(new THREE.Color(0.3, 0.22, 0.14), cave); this.U.uSunCol.value.copy(sunCol);
      amb.lerp(new THREE.Color(0.5, 0.44, 0.38).lerp(new THREE.Color(0.5, 0.54, 0.6), nv), cave); this.U.uAmb.value.copy(amb);
      top.lerp(new THREE.Color(0.02, 0.02, 0.02), cave); hor.lerp(new THREE.Color(0.035, 0.03, 0.03), cave);
      this.U.uTorch.value.setRGB(1.0, 0.68, 0.36).multiplyScalar(1.3);
    }
    // a place under rock with a light of its own (game.js tombLight): the blocks', the people's, from one side, and the far dark
    const own = opts.under;
    if (own) {
      this.U.uAmb.value.setRGB(...own.rock); amb.setRGB(...own.body); sunCol.setRGB(...own.sun); this.U.uSunCol.value.copy(sunCol);
      for (const c of [fogCol, top, hor]) c.setRGB(...own.far);
      this.U.uTorch.value.setRGB(1.0, 0.68, 0.36).multiplyScalar(own.torch);
      if (this.flash > 0) { amb.lerp(new THREE.Color(1.4, 1.4, 1.6), this.flash); this.U.uAmb.value.copy(amb); }
    }
    if (this.flash > 0) { top.lerp(new THREE.Color(0.9, 0.9, 1), this.flash * 0.6); }
    this.U.uFogCol.value.copy(fogCol);
    this.U.uHaze.value.copy(fogCol).lerp(new THREE.Color(1.0, 0.78, 0.5), clamp(day * (1 - cloud) * 0.5 + dusk * 0.8, 0, 1)).lerp(mistCol, mist * 0.6);
    this.skyU.uTop.value.copy(top); this.skyU.uHor.value.copy(hor);
    this.skyU.uSunCol.value.setRGB(1, 0.85, 0.6).multiplyScalar(day * (1 - cloud * 0.8) + dusk * 0.5);
    this.skyU.uNight.value = (1 - day) * (1 - cloud);
    this.skyU.uMist.value = mist * 0.85;
    const vd = this.viewDist();
    const far = vd * (1 - mist * 0.72) * (1 - rain * 0.3);
    this.U.uFogFar.value = far; this.U.uFogNear.value = far * (mist > 0.3 ? 0.05 : 0.45);
    this.scene.fog.color.copy(fogCol); this.scene.fog.near = this.U.uFogNear.value; this.scene.fog.far = far;
    this.sun.position.copy(lightDir).multiplyScalar(60);
    // tone mapping darkens the lit models; give them back their light. Vivid colours (vox.js LOOK, the default) shade the
    // models the way Trap Trick does, deeper in the creases and the sides away from the light, and light them half again
    // as brightly, so a lit face shows its colour as it was painted
    const gain = (this.settings.filmLook !== false ? 1.3 : 1) * (LOOK.vivid ? 1.5 : 1);
    this.sun.color.copy(sunCol); this.sun.intensity = 1.5 * gain;
    this.hemi.color.copy(amb).multiplyScalar(1.4); this.hemi.groundColor.copy(amb).multiplyScalar(0.55); this.hemi.intensity = 1.2 * gain;
    this.cloudMat.color.copy(new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.55, 0.57, 0.6), cloud)).multiplyScalar(0.25 + 0.75 * day + dusk * 0.2);
    this.clouds.visible = cloud > 0.05 || true;
    this.cloudMat.opacity = 0.45 + cloud * 0.5;
    this.rain.visible = rain > 0.05 && !opts.shelter;
    this.rainAmount = rain;
    this.dayFactor = day;
    this.storm = !!weather.storm;
    this.scenery?.(this); // a fight in a place of its own (game/domain.js): its own light and sky, over all of this
    if (this.dusk > 0) this.dim(this.dusk);
  }
  // The light goes out of the world round a great spell, so that its own is what is seen (game/spectacle.js sets dusk, 0..1).
  dim(k) {
    const q = (1 - k) ** 1.4 + 0.05, p = q ** 0.7, tint = this._dusk || (this._dusk = new THREE.Color(0.02, 0.015, 0.05));
    for (const c of [this.U.uSunCol.value, this.U.uAmb.value, this.cloudMat.color]) c.multiplyScalar(q);
    for (const c of [this.sun.color, this.hemi.color, this.hemi.groundColor]) c.multiplyScalar(p); // the people a little less, so they are still seen
    for (const c of [this.U.uFogCol.value, this.U.uHaze.value, this.skyU.uTop.value, this.skyU.uHor.value, this.skyU.uSunCol.value, this.scene.fog.color]) c.lerp(tint, k * 0.9);
  }
  viewDist() { return viewChunks(this.settings) * WORLD.CS + 8; }

  update(dt, time, camPos) {
    this.U.uTime.value = time;
    // Fast: a chunk wholly past the end of the fog would be drawn as nothing but fog colour: it is not drawn at all (in
    // mist or rain the fog closes in to a third of the view, and most of the land is past it). The fog is measured
    // along the line of sight, so this is too: the nearest corner of the chunk's box, ahead of the camera.
    const lim = this.U.uFogFar.value + 1, CS = WORLD.CS, f = this.camera.getWorldDirection(this.fwd);
    const cull = profileOf(this.settings).fogCull; // the Fast setting only (render/quality.js)
    for (const g of this.chunkMeshes.values()) {
      if (this.away) { g.visible = false; continue; } // (a fight taken out of the world, game/domain.js)
      if (!cull) { g.visible = true; continue; }
      const x0 = g.position.x - camPos.x, z0 = g.position.z - camPos.z, y0 = (g.userData.y0 ?? 0) - camPos.y, y1 = (g.userData.y1 ?? 128) - camPos.y;
      const near = f.x * (f.x > 0 ? x0 : x0 + CS) + f.z * (f.z > 0 ? z0 : z0 + CS) + f.y * (f.y > 0 ? y0 : y1);
      g.visible = near < lim;
    }
    this.sky.position.copy(camPos);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
    if (this.storm && Math.random() < dt * 0.06) this.flash = 1;
    // clouds drift east and wrap around the camera
    const m = new THREE.Matrix4();
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      c.x += dt * 2.2;
      if (c.x - camPos.x > 700) c.x -= 1400; if (c.x - camPos.x < -700) c.x += 1400;
      if (c.z - camPos.z > 700) c.z -= 1400; if (c.z - camPos.z < -700) c.z += 1400;
      m.makeScale(c.sx, c.sy, c.sz); m.setPosition(c.x, c.y, c.z);
      this.clouds.setMatrixAt(i, m);
    }
    this.clouds.instanceMatrix.needsUpdate = true;
    if (this.rain.visible) {
      const p = this.rain.geometry.attributes.position.array;
      const n = Math.floor(this.rainDrops.length * clamp(this.rainAmount, 0.2, 1));
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y -= d.v * dt;
        if (d.y < -8) { d.y = 22 + Math.random() * 6; d.x = (Math.random() - 0.5) * 50; d.z = (Math.random() - 0.5) * 50; }
        const o = i * 6;
        if (i >= n) { p[o] = p[o + 3] = 0; p[o + 1] = p[o + 4] = -999; p[o + 2] = p[o + 5] = 0; continue; }
        p[o] = camPos.x + d.x; p[o + 1] = camPos.y + d.y; p[o + 2] = camPos.z + d.z;
        p[o + 3] = camPos.x + d.x + 0.1; p[o + 4] = camPos.y + d.y + 0.7; p[o + 5] = camPos.z + d.z;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
  }

  // box = {x0, z0, x1, z1} in world units, or null to draw everything.
  setCutaway(box, y) {
    if (!box) { this.U.uCutY.value = 9999; this.cut = null; return; }
    this.U.uCutBox.value.set(box.x0, box.z0, box.x1, box.z1); this.U.uCutY.value = y;
    this.cut = { ...box, y };
  }
  // Leaves over a fight: inside box = {x0, z0, x1, z1} (whole blocks), every leaf block at y and above is not drawn
  // (null: draw them all).
  // focus: the point the camera looks at, and the radius round it within which trunks in the way are see-through
  setLeafCut(box, y, focus, radius = 3.5) {
    if (!box) { this.U.uLeafY.value = 9999; this.U.uFocus.value.w = 0; return; }
    this.U.uLeafBox.value.set(box.x0, box.z0, box.x1, box.z1); this.U.uLeafY.value = y;
    if (focus) this.U.uFocus.value.set(focus.x, focus.y + 0.9, focus.z, radius); else this.U.uFocus.value.w = 0;
  }
  setPlayerLight(pos, radius) {
    this.U.uPlayer.value.set(pos.x, pos.y + 1, pos.z, radius);
    this.playerLamp.position.set(pos.x, pos.y + 1.6, pos.z);
    this.playerLamp.intensity = radius > 0 ? 2.2 : 0;
  }

  // Build, rebuild and drop chunk meshes around a point within a time budget.
  updateChunks(world, px, pz, budgetMs = 6) {
    const R = viewChunks(this.settings);
    const pcx = Math.floor(px / WORLD.CS), pcz = Math.floor(pz / WORLD.CS);
    const need = [];
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const cx = pcx + dx, cz = pcz + dz;
      if (cx < 0 || cz < 0 || cx >= (world.X || WORLD.X) / WORLD.CS || cz >= (world.Z || WORLD.Z) / WORLD.CS) continue;
      if (dx * dx + dz * dz > (R + 0.5) * (R + 0.5)) continue;
      const k = cx + cz * 64;
      const g = this.chunkMeshes.get(k), has = !!g;
      // props in full detail in the 3 x 3 chunks round the player (32 m at least), coarse further out or with detail off
      const far = this.settings.detailed === false || dx * dx + dz * dz > 2;
      if (!has || world.dirty.has(k)) need.push({ cx, cz, k, far, d: dx * dx + dz * dz - (has ? 0 : 1000) });
      else if (g.userData.far !== far) need.push({ cx, cz, k, far, d: dx * dx + dz * dz + 400 });
    }
    need.sort((a, b) => a.d - b.d);
    const t0 = performance.now();
    let built = 0;
    for (const n of need) {
      if (built > 0 && performance.now() - t0 > budgetMs) break;
      this.buildChunk(world, n.cx, n.cz, n.far);
      world.dirty.delete(n.k);
      built++;
    }
    for (const [k, g] of this.chunkMeshes) {
      const dx = k % 64 - pcx, dz = Math.floor(k / 64) - pcz;
      if (dx * dx + dz * dz > (R + 1) * (R + 1)) this.dropChunk(k, g); // half a chunk past where they are built
    }
    return need.length - built;
  }
  buildChunk(world, cx, cz, far = false) {
    const k = cx + cz * 64;
    const old = this.chunkMeshes.get(k);
    const m = meshChunk(world, cx, cz, { far });
    const g = new THREE.Group();
    g.userData.far = far;
    g.position.set(cx * WORLD.CS, 0, cz * WORLD.CS);
    for (const [part, mat] of [['opaque', this.matOpaque], ['trans', this.matTrans], ['cross', this.matCross]]) {
      const d = m[part];
      if (!d) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3, true));
      geo.setAttribute('acol', new THREE.BufferAttribute(d.col, 3, true));
      geo.setAttribute('lit', new THREE.BufferAttribute(d.lit, 2, true));
      geo.setAttribute('apat', new THREE.BufferAttribute(d.pat, 1));
      geo.setIndex(new THREE.BufferAttribute(d.idx, 1));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      g.userData.y0 = Math.min(g.userData.y0 ?? Infinity, geo.boundingBox.min.y); g.userData.y1 = Math.max(g.userData.y1 ?? -Infinity, geo.boundingBox.max.y);
      const mesh = new THREE.Mesh(geo, mat);
      if (part === 'trans') mesh.renderOrder = 2;
      mesh.matrixAutoUpdate = false; // terrain never moves: its matrices are worked out once
      g.add(mesh);
    }
    g.matrixAutoUpdate = false; g.updateMatrix();
    if (old) this.dropChunk(k, old);
    this.terrain.add(g);
    this.chunkMeshes.set(k, g);
  }
  dropChunk(k, g) {
    this.terrain.remove(g);
    g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.chunkMeshes.delete(k);
  }
  clearChunks() { for (const [k, g] of this.chunkMeshes) this.dropChunk(k, g); }
  render() {
    if (this.stage) this.stage.render(this.gl); // (two domains fighting it out, game/clashstage.js)
    else if (this.purgatoryPull) this.purgatoryPull.render(this.gl, this.scene, this.camera);
    else this.gl.render(this.scene, this.camera);
  }
}

// the terrain's shaders, for pictures of buildings drawn apart from the world (render/thumbs.js, render/purgatoryPull.js)
export { THREE, TERRAIN_VS, TERRAIN_FS, PAINT };
