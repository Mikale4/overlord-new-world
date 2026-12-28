// The pieces battle effects are made of (#368): magic circles, domes, spikes, meteors, dragons of lightning, clocks,
// chains, jaws... Each is put into the battle's effects (render/vfx.js VFX.add), lives on the battle's own clock and
// takes itself away. What goes with what is game/spectacle.js; what each skill gets is data/spellooks.js.
// Every shape and every mark in the circles is this game's own: the glyphs are strokes on a small lattice, no script.
import { THREE } from './renderer.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
export const eo = (k) => 1 - (1 - k) * (1 - k), eb = (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const inOut = (k, i = 0.18, o = 0.7) => Math.min(1, k / i) * (k > o ? Math.max(0, 1 - (k - o) / (1 - o)) : 1); // in, held, out
const rng = (seed) => { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

// ------------------------------------------------------------------------------------------ textures (made once each)
const TEX = new Map();
function canvasTex(key, w, h, draw, wrap) {
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (wrap) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = wrap; }
  TEX.set(key, t);
  return t;
}
// one glyph: a few strokes between the points of a 3 by 3 lattice, sz across
function glyph(x, R, sz) {
  const P = () => [(((R() * 3) | 0) - 1) * sz * 0.42, (((R() * 3) | 0) - 1) * sz * 0.5];
  let [a, b] = P();
  x.beginPath(); x.moveTo(a, b);
  for (let i = 2 + ((R() * 3) | 0); i > 0; i--) { const [c, d] = P(); if (R() < 0.25) x.quadraticCurveTo(a, d, c, d); else x.lineTo(c, d); a = c; b = d; }
  x.stroke();
  if (R() < 0.3) { x.beginPath(); x.arc(0, 0, sz * 0.13, 0, TAU); x.stroke(); }
}
function circleTex(kind, v) {
  return canvasTex(`circle/${kind}/${v}`, 512, 512, (x) => {
    const R = rng(v * 977 + kind.length * 131 + kind.charCodeAt(0) * 17), C = 256;
    x.translate(C, C); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
    const ring = (r, w = 3, dash) => { x.setLineDash(dash || []); x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.setLineDash([]); };
    const star = (r, n, step, w = 3, rot = 0) => { x.lineWidth = w; const g = step > 1 && n % step === 0 ? step : 1; for (let q = 0; q < g; q++) { x.beginPath(); for (let i = 0; i <= n / g; i++) { const a = rot + ((q + i * step) % n) / n * TAU; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.stroke(); } };
    const round = (r, n, f) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * TAU); x.translate(0, -r); f(i); x.restore(); } };
    const glyphs = (r, n, sz) => { x.lineWidth = 2.6; round(r, n, () => glyph(x, R, sz)); };
    if (kind === 'holy') {
      ring(250, 4); ring(240, 1.5); ring(196, 2.5); glyphs(218, 26, 26);
      const n = 12 + (v % 2) * 4; round(166, n, (i) => { x.beginPath(); x.moveTo(-9, 22); x.lineTo(0, i % 2 ? -6 : -24); x.lineTo(9, 22); x.closePath(); x.fill(); });
      ring(138, 3); star(134, 8, v % 2 ? 3 : 2, 2.4); ring(64, 3);
      for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(0, -58); x.quadraticCurveTo(6, -8, 10, 0); x.lineTo(-10, 0); x.quadraticCurveTo(-6, -8, 0, -58); x.fill(); x.restore(); }
    } else if (kind === 'dark') {
      ring(246, 5, [70, 16]); ring(200, 2.5); glyphs(222, 22, 28);
      round(186, 15 + v * 3, () => { x.beginPath(); x.moveTo(-7, 0); x.quadraticCurveTo(-4, 22, 8, 40); x.quadraticCurveTo(6, 16, 7, 0); x.fill(); });
      star(150, 3, 1, 4, Math.PI); if (v) star(150, 3, 1, 2, 0); star(118, 7, 3, 2); ring(152, 2);
      ring(60, 4, [26, 9]); x.beginPath(); x.arc(0, 0, 40, 0.5, TAU - 0.5); x.arc(16, 0, 28, TAU - 0.9, 0.9, true); x.fill();
    } else if (kind === 'nature') {
      ring(248, 3); round(228, 30, (i) => { x.rotate(0.6); x.beginPath(); x.ellipse(0, 0, 7, 17, 0, 0, TAU); i % 2 ? x.fill() : x.stroke(); });
      ring(204, 2.5); for (let i = 0; i < 6; i++) { x.save(); x.rotate((i / 6) * TAU); x.lineWidth = 4; x.beginPath(); x.moveTo(0, -200); x.bezierCurveTo(90, -170, 70, -80, 0, -70); x.stroke(); x.beginPath(); x.arc(46, -128, 12, 0, TAU); x.fill(); x.restore(); }
      ring(70, 3); round(34, 6, () => { x.beginPath(); x.ellipse(0, 0, 12, 26, 0, 0, TAU); x.fill(); });
    } else if (kind === 'spirit') {
      ring(246, 2, [2, 14]); ring(234, 4);
      for (let i = 0; i < 3 + v; i++) { x.save(); x.rotate((i / (3 + v)) * TAU); x.lineWidth = 7; x.beginPath(); for (let k = 0; k <= 40; k++) { const a = (k / 40) * 3.6, r = 30 + k * 4.8; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); x.restore(); }
      round(206, 18, () => { x.beginPath(); x.arc(0, 0, 5, 0, TAU); x.fill(); }); ring(26, 5);
    } else if (kind === 'song') {
      for (let i = 0; i < 5; i++) ring(150 + i * 18, 2); ring(248, 4); ring(130, 4);
      round(186, 16, (i) => { const h = ((R() * 5) | 0) * 18 - 36; x.beginPath(); x.ellipse(0, h, 11, 8, -0.4, 0, TAU); x.fill(); x.lineWidth = 3.5; x.beginPath(); x.moveTo(9, h); x.lineTo(9, h - 42); if (i % 3 === 0) x.quadraticCurveTo(26, h - 30, 20, h - 16); x.stroke(); });
      star(122, 9, 4, 2); ring(40, 4);
    } else if (kind === 'trick') {
      ring(250, 4); ring(206, 3); ring(200, 1.5);
      const suit = [() => { x.beginPath(); x.moveTo(0, 16); x.bezierCurveTo(-26, -4, -14, -22, 0, -9); x.bezierCurveTo(14, -22, 26, -4, 0, 16); x.fill(); }, () => { x.beginPath(); x.moveTo(0, -18); x.bezierCurveTo(-30, 6, -10, 16, -2, 6); x.lineTo(-6, 18); x.lineTo(6, 18); x.lineTo(2, 6); x.bezierCurveTo(10, 16, 30, 6, 0, -18); x.fill(); },
        () => { x.beginPath(); x.moveTo(0, -18); x.lineTo(12, 0); x.lineTo(0, 18); x.lineTo(-12, 0); x.fill(); }, () => { x.beginPath(); for (const [a, b] of [[0, -9], [-9, 3], [9, 3]]) { x.moveTo(a + 8, b); x.arc(a, b, 8, 0, TAU); } x.fill(); x.fillRect(-3, 4, 6, 14); }];
      round(227, 16, (i) => suit[i % 4]()); star(196, 12, 5, 2); ring(112, 4);
      round(92, 12, (i) => { x.fillRect(-2, -10, 4, i % 3 ? 10 : 20); }); x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -64); x.moveTo(0, 0); x.lineTo(40, 18); x.stroke();
    } else if (kind === 'cursed') { // no writing: tongues of it, leaning one way, in three broken rings
      for (const [r, n, hh, lw] of [[196, 34, 52, 5], [134, 24, 40, 4], [74, 14, 30, 3]]) {
        ring(r, lw, [40 + v * 14, 22, 90, 16]);
        round(r, n, (i) => { const h = hh * (0.4 + R() * 0.8), w = 7 + R() * 7, lean = h * (0.35 + R() * 0.3); x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(-w * 0.4, -h * 0.5, lean, -h); x.quadraticCurveTo(w * 0.9 + lean * 0.3, -h * 0.35, w, 0); x.fill(); });
      }
    } else if (kind === 'blood') {
      ring(236, 9, [180, 10, 60, 8]); ring(206, 3); round(236, 20, (i) => { const h = 8 + R() * 26; x.beginPath(); x.moveTo(-5, 0); x.lineTo(0, h * (i % 2 ? 1 : -0.6)); x.lineTo(5, 0); x.fill(); }); star(200, 5, 2, 5); glyphs(118, 10, 30); ring(74, 5); star(70, 5, 2, 3, Math.PI);
    } else {
      ring(250, 4); ring(200, 3); ring(193, 1.5); glyphs(225, 28, 28);
      const n = [6, 7, 8][v % 3]; star(190, n, [2, 3, 3][v % 3], 3); star(190, n, 1, 1.5);
      round(190, n, () => { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.stroke(); x.lineWidth = 2.4; glyph(x, R, 20); });
      ring(96, 3); glyphs(76, 12, 22); ring(56, 2.5); star(52, 4 + (v % 2), 1 + (v % 2), 2.5);
    }
  });
}
const bandTex = (kind) => canvasTex('band/' + kind, 1024, 96, (x, w, h) => { const R = rng(kind.charCodeAt(1) * 71 + 5); x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineCap = 'round'; for (const y of [5, 12, h - 12, h - 5]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } x.lineWidth = 4; for (let i = 0; i < 20; i++) { x.save(); x.translate((i + 0.5) * (w / 20), h / 2); glyph(x, R, 46); x.restore(); } }, 4);
const crackTex = (v) => canvasTex('crack/' + v, 256, 256, (x) => {
  const R = rng(v * 37 + 11); x.translate(128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round';
  const go = (a, r, w) => { let px = Math.cos(a) * r, py = Math.sin(a) * r; while (r < 122 && w > 0.5) { r += 8 + R() * 12; a += (R() - 0.5) * 0.5; const qx = Math.cos(a) * r, qy = Math.sin(a) * r; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; w *= 0.86; if (R() < 0.3) go(a + (R() - 0.5) * 1.2, r, w * 0.7); } };
  for (let i = 0; i < 9; i++) go((i / 9) * TAU + R() * 0.4, 4, 7);
});
const softTex = () => canvasTex('soft', 128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const fadeTex = () => canvasTex('fade', 8, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); });
const eyeTex = () => canvasTex('eye', 256, 128, (x) => {
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(8, 64); x.quadraticCurveTo(128, -34, 248, 64); x.quadraticCurveTo(128, 162, 8, 64); x.fill();
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(128, 64, 15, 46, 0, 0, TAU); x.fill(); x.lineWidth = 3; x.beginPath(); x.arc(128, 64, 40, 0, TAU); x.stroke();
});
const clockTex = () => canvasTex('clock', 512, 512, (x) => {
  x.translate(256, 256); x.strokeStyle = x.fillStyle = '#fff'; const R = rng(12);
  for (const [r, w] of [[250, 6], [238, 2], [180, 3], [70, 3]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 60; i++) { x.save(); x.rotate((i / 60) * TAU); x.fillRect(-1.5, -236, 3, i % 5 ? 10 : 22); x.restore(); }
  x.lineWidth = 5; for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * TAU); x.translate(0, -204); glyph(x, R, 30); x.restore(); }
});
const wardTex = () => canvasTex('ward', 256, 256, (x) => { x.strokeStyle = '#fff'; x.fillStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 3; const s = 26; for (let j = -1; j < 8; j++) for (let i = -1; i < 8; i++) { const cx = i * s * 1.732 + (j % 2 ? s * 0.866 : 0), cy = j * s * 1.5; x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k + 0.5) * TAU / 6; x.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); } x.closePath(); x.stroke(); if ((i * 7 + j * 3) % 4 === 0) x.fill(); } }, 2);

// ------------------------------------------------------------------------------------------ shapes (made once, shared)
let G = null;
const geos = () => G || (G = {
  plane: new THREE.PlaneGeometry(1, 1), flat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.CylinderGeometry(0, 0.5, 1, 4, 1).translate(0, 0.5, 0),
  tube: new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0), ball: new THREE.IcosahedronGeometry(1, 3), rock: new THREE.IcosahedronGeometry(1, 1), hemi: new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2), link: new THREE.TorusGeometry(0.5, 0.17, 5, 8),
  hex: new THREE.CircleGeometry(1, 6), hexrim: new THREE.RingGeometry(0.88, 1, 6, 1), hexlip: new THREE.RingGeometry(0.98, 1.2, 6, 1), dart: new THREE.CylinderGeometry(0, 0.5, 1, 4, 1).rotateX(Math.PI / 2), ring: new THREE.RingGeometry(0.86, 1, 48), thin: new THREE.RingGeometry(0.955, 1, 48), hoop: new THREE.TorusGeometry(1, 0.05, 4, 24), coil: new THREE.TorusGeometry(1, 0.13, 5, 18),
});
// a crescent: a cut's trail, thin at both ends and lit at its leading edge (vertex colours: additive black is nothing)
const CRES = new Map();
function crescentGeo(arc, w) {
  const key = arc.toFixed(1) + '/' + w.toFixed(2);
  if (CRES.has(key)) return CRES.get(key);
  const N = 30, p = [], c = [], ix = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N, a = -arc / 2 + arc * k, t = Math.sin(Math.min(1, k * 1.08) * Math.PI) ** 0.7 * w, lit = k ** 1.6;
    for (const r of [1 - t, 1 - t * 0.35, 1]) { p.push(Math.sin(a) * r, 0, Math.cos(a) * r); }
    c.push(lit * 0.15, lit * 0.15, lit * 0.15, lit * 0.7, lit * 0.7, lit * 0.7, lit, lit, lit);
    if (i < N) { const o = i * 3; ix.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  CRES.set(key, g);
  return g;
}
const lum = (col, o = {}) => new THREE.MeshBasicMaterial({ color: col, map: o.map || null, transparent: true, opacity: o.a ?? 1, blending: o.ink ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, vertexColors: !!o.vc, fog: false });
// A ball of the stuff itself: churning, white at its heart and its colour at the edge (dark: black, with a burning rim;
// hollow: only the rim, for a wave going out). One program for all of them.
const PLASMA = {
  vertexShader: 'varying vec3 vN, vV, vP; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-q.xyz); vP = position; gl_Position = projectionMatrix * q; }',
  fragmentShader: `uniform vec3 uA, uB, uC; uniform float uT, uO, uKind; varying vec3 vN, vV, vP;
    void main() {
      float e = 1.0 - abs(dot(normalize(vN), normalize(vV)));
      vec3 p = floor(vP * 7.0) / 7.0;
      float n = sin(p.x * 9.0 + uT * 7.0) * sin(p.y * 11.0 - uT * 9.0) + sin(p.z * 10.0 + uT * 6.0) * sin((p.x + p.y) * 7.0 - uT * 5.0);
      vec3 c; float a;
      if (uKind < 0.5) { float h = clamp(1.05 - e * 1.15 + n * 0.22, 0.0, 1.0); c = mix(uA, uB, smoothstep(0.25, 0.7, h)); c = mix(c, vec3(1.0), smoothstep(0.72, 1.0, h)); a = smoothstep(0.0, 0.3, h + 0.12); }
      else if (uKind < 1.5) { float h = pow(e, 2.6) + n * 0.07; c = mix(uC * 0.35, uA, smoothstep(0.18, 0.55, h)); c = mix(c, uB, smoothstep(0.55, 1.0, h)); a = 0.97; }
      else { float h = pow(e, 2.2) + n * 0.1 * e; c = mix(uA, uB, smoothstep(0.3, 0.9, h)); a = clamp(0.1 + h, 0.0, 1.0); }
      gl_FragColor = vec4(c, a * uO);
      #include <colorspace_fragment>
    }`,
};
const plasma = (E, o = {}) => { const m = new THREE.ShaderMaterial({ ...PLASMA, uniforms: { uA: { value: new THREE.Color(E.a) }, uB: { value: new THREE.Color(E.b) }, uC: { value: new THREE.Color(E.c ?? 0) }, uT: { value: Math.random() * 9 }, uO: { value: 1 }, uKind: { value: o.dark ? 1 : o.hollow ? 2 : 0 } }, transparent: true, depthWrite: false, side: o.hollow ? THREE.DoubleSide : THREE.FrontSide }); return m; };
const body = (col, o = {}) => new THREE.MeshLambertMaterial({ color: col, emissive: o.glow ? col : 0x000000, emissiveIntensity: o.glow || 0, transparent: !!o.a, opacity: o.a || 1 });
const _d = new THREE.Object3D(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Forms {
  constructor(vfx) { this.x = vfx; }
  get g() { return geos(); }
  // ------------------------------------------------------------------------------------ helpers
  // n copies of a shape, placed anew each frame by put(d, i, k, t): d an Object3D to set (scale 0 hides it)
  many(geo, mat, n, life, put, col) {
    const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.renderOrder = 6;
    if (col) for (let i = 0; i < n; i++) im.setColorAt(i, _c.setHex(col(i)));
    const step = (k, dt, l) => { for (let i = 0; i < n; i++) { _d.position.set(0, 0, 0); _d.rotation.order = 'XYZ'; _d.rotation.set(0, 0, 0); _d.scale.set(1, 1, 1); put(_d, i, k, l.t); _d.updateMatrix(); im.setMatrixAt(i, _d.matrix); } im.instanceMatrix.needsUpdate = true; };
    step(0, 0, { t: 0 });
    return this.x.add(im, life, step, [mat, { dispose: () => im.dispose() }]);
  }
  mesh(geo, mat, life, fn, own = []) { const m = new THREE.Mesh(geo, mat); m.renderOrder = 6; const l = this.x.add(m, life, (k, dt, l2) => fn(m, k, l2.t, dt), [mat, ...own]); fn(m, 0, 0, 0); return l; }
  // f(k) called rate times a second for a while: a stream of sparks, smoke, blood...
  stream(life, rate, f) { let acc = 0; return this.x.add(new THREE.Object3D(), life, (k, dt) => { acc += dt * rate; let n = 0; while (acc >= 1 && n++ < 12) { acc--; f(k); } if (acc > 3) acc = 0; }); }
  later(sec, f) { let done = false; return this.x.add(new THREE.Object3D(), Math.max(0.01, sec), (k) => { if (k >= 1 && !done) { done = true; f(); } }); }

  // ------------------------------------------------------------------------------------ magic circles
  // on the ground (or facing dir), its rings turning against each other
  circle(pos, r, E, life, o = {}) {
    const kind = o.kind || 'arcane', v = (o.seed || 0) % 3, g = geos(), grp = new THREE.Group();
    const A = lum(E.b, { map: circleTex(kind, v), ink: true }), B = lum(E.a, { map: circleTex(kind, v) }), C = lum(E.a, { map: softTex(), a: 0.4 }), D = lum(E.c, { map: softTex(), ink: true, a: 0.6 });
    const a = new THREE.Mesh(g.plane, A), b = new THREE.Mesh(g.plane, B), c = new THREE.Mesh(g.plane, C), dd = new THREE.Mesh(g.plane, D);
    dd.position.z = -0.02; dd.scale.setScalar(1.35); b.position.z = 0.02; b.scale.setScalar(1.05); c.position.z = -0.01; c.scale.setScalar(1.25); grp.add(dd, c, a, b);
    grp.position.copy(pos); if (o.dir) grp.lookAt(pos.clone().add(o.dir)); else { grp.position.y += o.y ?? 0.07; grp.rotation.x = -Math.PI / 2; }
    grp.children.forEach((m, i) => { m.renderOrder = i ? 5 : 4; });
    const spin = o.spin ?? (o.seed & 4 ? -0.9 : 0.9);
    return this.x.add(grp, life, (k, dt) => {
      const s = r * 2 * (o.close && k > 0.75 ? 1 - (k - 0.75) * 3.6 : eb(Math.min(1, k / 0.22))); grp.scale.setScalar(Math.max(0.001, s));
      a.rotation.z += dt * spin; b.rotation.z -= dt * spin * 0.6;
      const q = inOut(k, 0.12, 0.72); A.opacity = 0.95 * q; B.opacity = 0.8 * q; C.opacity = (o.glow ?? 0.4) * q; D.opacity = (o.bed ?? (o.dir || o.y != null ? 0.25 : 0.62)) * q;
      if (o.follow) { const p = o.follow(); if (p) { grp.position.copy(p); if (!o.dir) grp.position.y += o.y ?? 0.07; } }
    }, [A, B, C, D]);
  }
  // circles one over another, climbing
  stack(pos, r, E, life, o = {}) { for (let i = 0; i < (o.n || 3); i++) this.circle(pos, r * (1 - i * 0.22), E, life - i * 0.06, { ...o, seed: (o.seed || 0) + i, y: 0.07 + i * (o.gap || 0.75), glow: i ? 0.05 : 0.4, spin: (i % 2 ? -1 : 1) * (1 + i * 0.4) }); }
  // super-tier magic: a dome of circles and turning bands of glyphs, the caster in the middle of it
  dome(pos, r, E, life, o = {}) {
    const kind = o.kind || 'arcane', g = geos(), grp = new THREE.Group(), mats = [], turn = [];
    const put = (m, w) => { m.renderOrder = 6; grp.add(m); if (w) turn.push([m, w]); return m; };
    const shell = lum(E.a, { a: 0.1 }); mats.push([shell, 0.13]); put(new THREE.Mesh(g.hemi, shell)).scale.setScalar(0.985);
    for (let i = 0; i < 4; i++) {
      const f = 0.12 + i * 0.27, rr = Math.cos(f), t = bandTex(kind), M = lum(i % 2 ? E.a : E.b, { map: t }); mats.push([M, 0.85 - i * 0.1]);
      const b = put(new THREE.Mesh(g.tube, M), (i % 2 ? -1 : 1) * (0.5 + i * 0.3)); b.scale.set(rr, 0.13, rr); b.position.y = Math.sin(f);
    }
    for (let i = 0; i < 6; i++) {
      const M = lum(i % 2 ? E.b : E.a, { map: circleTex(kind, i % 3) }); mats.push([M, 0.75]);
      const hub = new THREE.Group(), c = new THREE.Mesh(g.plane, M), a = (i / 6) * TAU, up = i % 2 ? 0.75 : 0.42;
      hub.position.set(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)); hub.lookAt(hub.position.clone().multiplyScalar(2)); c.scale.setScalar(0.62); c.renderOrder = 6; hub.add(c); grp.add(hub); turn.push([c, (i % 2 ? 1 : -1) * 1.1, 'z']);
    }
    grp.position.copy(pos);
    this.circle(pos, r, E, life, { kind, seed: o.seed, glow: 0.5 }); this.circle(pos, r * 0.55, E, life, { kind, seed: (o.seed || 0) + 1, y: 0.1, spin: -1.6 });
    return this.x.add(grp, life, (k, dt) => { const q = inOut(k, 0.2, 0.8); for (const [M, a] of mats) M.opacity = a * q; for (const [m, w, ax] of turn) m.rotation[ax || 'y'] += dt * w; grp.scale.setScalar(r * (k > 0.85 ? 1 + (k - 0.85) * 1.5 : eb(Math.min(1, k / 0.25)))); }, mats.map((m) => m[0]));
  }

  // ------------------------------------------------------------------------------------ light and dark
  column(pos, r, h, E, life, o = {}) {
    const g = geos();
    for (const [s, col, a, ink] of [[1, E.a, 0.8], [0.6, E.b, 0.8], [0.24, 0xffffff, 0.95, true]]) this.mesh(g.tube, lum(col, { a, map: fadeTex(), ink }), life, (m, k, t) => {
      const w = (k < 0.16 ? eo(k / 0.16) : k > 0.6 ? 1 - ((k - 0.6) / 0.4) ** 1.5 : 1) * r * s * (1 + Math.sin(t * 40 + s * 9) * 0.05);
      m.position.copy(pos); m.scale.set(Math.max(0.001, w), h * (o.rise ? eo(Math.min(1, k * 5)) : 1), Math.max(0.001, w)); m.material.opacity = a * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1); m.rotation.y = t * 3;
    });
  }
  // a shell opening outward: nova, burst, wave of force. dark: the black kind
  shell(pos, r, E, life, o = {}) {
    const g = geos();
    if (o.dark) this.mesh(o.half ? g.hemi : g.ball, plasma(E, { dark: true }), life, (m, k, t, dt) => { m.position.copy(pos); m.scale.setScalar(Math.max(0.01, r * 0.96 * eo(k))); m.material.uniforms.uT.value += dt; m.material.uniforms.uO.value = 0.9 * (1 - k) ** 1.2; });
    this.mesh(o.half ? g.hemi : g.ball, plasma(E, { hollow: true }), life, (m, k, t, dt) => { m.position.copy(pos); m.scale.setScalar(Math.max(0.01, r * eo(k))); m.material.uniforms.uT.value += dt; m.material.uniforms.uO.value = Math.min(1, (o.a ?? 0.45) * 2) * (1 - k); });
    this.mesh(g.rock, new THREE.MeshBasicMaterial({ color: E.b, wireframe: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), life, (m, k, t) => { m.position.copy(pos); m.rotation.set(t, t * 1.3, 0); m.scale.setScalar(Math.max(0.01, r * 1.02 * eo(k))); m.material.opacity = 0.35 * (1 - k); });
  }
  // the wave of a blow running out along the ground, with the dirt it lifts
  shock(pos, r, E, life = 0.5, o = {}) {
    const g = geos();
    this.mesh(g.tube, lum(E.a, { map: fadeTex() }), life, (m, k) => { const s = Math.max(0.01, r * eo(k)); m.position.copy(pos); m.scale.set(s, (o.h ?? 0.7) * (1 - k) + 0.02, s); m.material.opacity = 0.9 * (1 - k); });
    this.mesh(g.ring, lum(E.b), life, (m, k) => { m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y += 0.08; m.scale.setScalar(Math.max(0.01, r * eo(k))); m.material.opacity = 0.9 * (1 - k); });
    if (o.dust !== false) for (let i = 0; i < 18 * Math.min(2, r); i++) { const a = Math.random() * TAU; this.x.p({ x: pos.x + Math.cos(a) * 0.4, y: pos.y + 0.12, z: pos.z + Math.sin(a) * 0.4, vx: Math.cos(a) * r * 3.2, vz: Math.sin(a) * r * 3.2, vy: rnd(0.3, 1.4), g: 2.4, drag: 2.6, life: rnd(0.5, 0.9), size: 0.13, size1: 0.26, col: pick([0x9a8a70, 0x7a6a58, 0xb0a088]), glow: false, floor: pos.y }); }
  }
  // the ground split: dark cracks, lit from under
  cracks(pos, r, E, life = 1.4, o = {}) {
    const t = crackTex((o.seed || 0) % 4), g = geos(), a = rnd(0, 6);
    for (const [col, ink, y, s] of [[0x0a0608, true, 0.05, 1.04], [E.a, false, 0.06, 1]]) this.mesh(g.flat, lum(col, { map: t, ink }), life, (m, k) => { m.position.copy(pos); m.position.y += y; m.rotation.y = a; m.scale.setScalar(r * 2 * s * eo(Math.min(1, k * 7))); m.material.opacity = (ink ? 0.9 : 1) * (k > 0.5 ? 1 - (k - 0.5) * 2 : 1); });
  }
  scorch(pos, r, life = 2.2, col = 0x060406) { this.mesh(geos().flat, lum(col, { map: softTex(), ink: true }), life, (m, k) => { m.position.copy(pos); m.position.y += 0.045; m.scale.setScalar(r * 2.2); m.material.opacity = 0.85 * (k > 0.4 ? 1 - (k - 0.4) / 0.6 : 1); }); }
  rubble(pos, n, r, cols, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; this.x.p({ x: pos.x + Math.cos(a) * d, y: pos.y + 0.15, z: pos.z + Math.sin(a) * d, vx: Math.cos(a) * rnd(0.5, 2.4), vz: Math.sin(a) * rnd(0.5, 2.4), vy: rnd(2.5, 6) * (o.up || 1), g: 12, drag: 0.4, life: rnd(0.7, 1.2), size: rnd(0.1, 0.26), size1: 0.08, col: pick(cols), glow: false, floor: pos.y + 0.05 }); } }
  smoke(pos, n, r, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.random() * r; this.x.p({ x: pos.x + Math.cos(a) * d, y: pos.y + rnd(0.1, 0.8), z: pos.z + Math.sin(a) * d, vx: rnd(-0.5, 0.5), vy: rnd(0.8, 2.4), vz: rnd(-0.5, 0.5), g: -0.3, drag: 0.9, life: rnd(0.9, 1.8), size: o.size || 0.2, size1: o.size1 || 0.55, col: pick(o.cols || [0x2a2624, 0x4a4440, 0x3a3432]), glow: false }); } }
  sparks(pos, n, E, o = {}) { this.x.burst(pos, n, { col: [E.a, E.b, 0xffffff], speed: 4, up: 1, g: 4, life: 0.6, size: 0.1, ...o }); }
  // drawn in from round about to one point
  gather(pos, r, n, E, life) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = rnd(-0.4, 1.2), d = r * rnd(0.6, 1), x = Math.cos(a) * Math.cos(e) * d, y = Math.sin(e) * d, z = Math.sin(a) * Math.cos(e) * d, t = life * rnd(0.6, 1); this.x.p({ x: pos.x + x, y: pos.y + y, z: pos.z + z, vx: -x / t, vy: -y / t, vz: -z / t, life: t, size: 0.1, size1: 0.04, col: pick([E.a, E.b]) }); } }
  rise(pos, r, n, E, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = r * Math.sqrt(Math.random()); this.x.p({ x: pos.x + Math.cos(a) * d, y: pos.y + rnd(0, 0.5), z: pos.z + Math.sin(a) * d, vy: rnd(0.8, 2.4) * (o.v || 1), g: 0, drag: 0.5, life: rnd(0.7, 1.4), size: o.size || 0.08, size1: 0.01, col: pick([E.a, E.b, 0xffffff]) }); } }
  ball(pos, r, E, life, o = {}) {
    const g = geos(), size = (k) => (o.shape ? o.shape(k) : eo(Math.min(1, k * 4)) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1)), M = plasma(E, { dark: o.dark });
    this.mesh(g.ball, M, life, (m, k, t, dt) => { M.uniforms.uT.value += dt; M.uniforms.uO.value = Math.min(1, (1 - k) * 5); m.position.copy(o.at ? o.at(k) : pos); m.scale.setScalar(Math.max(0.001, r * size(k) * (1 + Math.sin(t * 30) * 0.02))); });
    if (!o.dark) this.mesh(g.ball, plasma(E, { hollow: true }), life, (m, k, t, dt) => { m.material.uniforms.uT.value += dt; m.material.uniforms.uO.value = 0.6; m.position.copy(o.at ? o.at(k) : pos); m.scale.setScalar(Math.max(0.001, r * 1.25 * size(k))); });
  }
  beam(a, b, w, E, life) {
    const g = geos(), len = a.distanceTo(b), q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
    for (const [s, col, ink] of [[1, E.a], [0.6, E.b], [0.3, 0xffffff, true]]) this.mesh(g.tube, lum(col, { ink, a: 0.85 }), life, (m, k, t) => { const u = w * s * (k < 0.15 ? k / 0.15 : k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1) * (1 + Math.sin(t * 50) * 0.08); m.position.copy(a); m.quaternion.copy(q); m.scale.set(Math.max(0.001, u), len * Math.min(1, k * 9), Math.max(0.001, u)); });
    const n = Math.min(9, Math.ceil(len / 1.1)); this.many(g.ring, lum(E.b), n, life, (d, i, k) => { const f = ((i + k * 5) % n) / n; d.position.copy(a).lerp(b, f); d.lookAt(b.x + (b.x - a.x), b.y + (b.y - a.y), b.z + (b.z - a.z)); d.scale.setScalar(w * (2 + Math.sin(f * 9 + k * 12) * 0.4) * (1 - k)); });
  }

  // ------------------------------------------------------------------------------------ things that come out of the ground, or down on it
  // spikes: at: list of points; each comes up in its turn. solid: ice, stone, bone; or light
  spikes(at, E, life, o = {}) {
    const n = at.length, R = rng((o.seed || 1) + n), S = at.map((p, i) => ({ p, d: o.delay ? o.delay(i, p) : rnd(0, 0.12), h: (o.h || 1.3) * (0.6 + R() * 0.7), w: (o.w || 0.34) * (0.7 + R() * 0.6), tx: (R() - 0.5) * (o.lean ?? 0.6), tz: (R() - 0.5) * (o.lean ?? 0.6), ry: R() * 6 }));
    const m = o.light ? lum(0xffffff, { a: 0.9 }) : body(0xffffff, { glow: 0 }); if (!o.light) { m.emissive.setHex(E.a); m.emissiveIntensity = o.glow ?? 0.18; }
    return this.many(geos().cone, m, n, life, (d, i, k, t) => { const s = S[i], u = Math.min(1, Math.max(0, (t - s.d) / 0.13)), e = k > 0.72 ? 1 - (k - 0.72) / 0.28 : 1, h = eb(u) * u * e; d.position.copy(s.p); d.position.y -= 0.05; d.rotation.set(s.tx, s.ry, s.tz); d.scale.set(s.w * Math.min(1, h * 1.4) + 1e-4, s.h * h + 1e-4, s.w * Math.min(1, h * 1.4) + 1e-4); }, (i) => E.s[i % E.s.length]);
  }
  // things falling on a place: blades, hail, arrows, needles, stones
  fall(pos, r, n, E, o = {}) {
    const g = geos(), T = { blade: [g.box, 0.1, 1.5, 0.03], arrow: [g.box, 0.08, 1.05, 0.08], hail: [g.rock, 0.13, 0.13, 0.13], stone: [g.rock, 0.3, 0.3, 0.3], drop: [g.box, 0.06, 0.4, 0.06], needle: [g.box, 0.04, 0.8, 0.04] }[o.kind || 'needle'], sp = o.span ?? 0.5, ft = 0.2, stick = o.stick ?? 0.3, life = sp + ft + stick;
    const S = Array.from({ length: n }, (_, i) => { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; return { x: pos.x + Math.cos(a) * d, z: pos.z + Math.sin(a) * d, t: (i / n) * sp, hit: false, r: Math.random() * 6 }; });
    const m = o.light ? lum(0xffffff) : body(0xffffff); if (!o.light) { m.emissive.setHex(E.a); m.emissiveIntensity = 0.3; }
    return this.many(T[0], m, n, life, (d, i, k, t) => {
      const s = S[i], u = (t - s.t) / ft, off = 1 - u;
      if (u < 0 || t > s.t + ft + stick) { d.scale.setScalar(1e-4); return; }
      if (u >= 1 && !s.hit) { s.hit = true; if (i % 2 === 0) this.x.burst(V(s.x, pos.y + 0.1, s.z), 4, { col: [E.a, E.b], speed: 2.2, up: 1.5, g: 6, life: 0.35, size: 0.07, floor: pos.y }); }
      d.position.set(s.x + Math.max(0, off) * 1.6, pos.y + T[2] * 0.4 + Math.max(0, off) * 9, s.z); d.rotation.set(0, s.r, u < 1 ? -0.17 : 0); const f = u > 1 ? 1 - Math.min(1, (t - s.t - ft) / stick) ** 3 : 1; d.scale.set(T[1] * (o.s || 1), T[2] * (o.s || 1) * f + 1e-4, T[3] * (o.s || 1));
    }, (i) => E.s[i % E.s.length]);
  }
  // a great stone out of the sky, trailing fire. Lands at the end of its life
  meteor(pos, r, E, life, o = {}) {
    const from = o.from || V(pos.x + 7, pos.y + 15, pos.z - 5), g = geos(), at = (k) => from.clone().lerp(pos, k * k * 0.6 + k * 0.4), m = body(E.s[0]); m.emissive.setHex(E.a); m.emissiveIntensity = 0.45;
    const R = rng(o.seed || 3), P = Array.from({ length: 15 }, () => [R() - 0.5, R() - 0.5, R() - 0.5, 0.5 + R() * 0.5]);
    this.many(g.box, m, P.length, life, (d, i, k, t) => { const p = at(k), q = P[i]; d.position.set(p.x + q[0] * r, p.y + r * 0.4 + q[1] * r, p.z + q[2] * r); d.rotation.set(t * 5 + i, t * 4, i); d.scale.setScalar(k >= 1 ? 1e-4 : r * q[3]); }, (i) => E.s[i % E.s.length]);
    this.mesh(g.ball, plasma(E, { hollow: true }), life, (q, k, t, dt) => { q.material.uniforms.uT.value += dt * 2; q.position.copy(at(k)); q.position.y += r * 0.4; q.scale.setScalar(r * 1.25); });
    this.stream(life, 90, (k) => { const p = at(k); this.x.p({ x: p.x + rnd(-r, r) * 0.5, y: p.y + rnd(0, r), z: p.z + rnd(-r, r) * 0.5, vx: 2.5, vy: 4, vz: -1.8, g: 0, drag: 2, life: 0.5, size: r * 0.26, size1: 0.04, col: pick([E.a, E.b]) }); });
  }
  vortex(pos, r, h, E, life, o = {}) {
    const g = geos(), n = 84, m = lum(0xffffff, { a: 0.62, ink: true }), S = Array.from({ length: n }, () => ({ f: Math.random(), a: Math.random() * TAU, w: rnd(0.2, 0.6), v: rnd(0.8, 1.2) }));
    this.many(g.box, m, n, life, (d, i, k, t) => { const s = S[i], f = (s.f + t * 0.7 * s.v) % 1, rr = r * (0.25 + f * 0.85) * eo(Math.min(1, k * 4)), a = s.a + t * (9 - f * 4) * s.v; d.position.set(pos.x + Math.cos(a) * rr, pos.y + f * h, pos.z + Math.sin(a) * rr); d.rotation.y = -a; d.scale.set(0.06, 0.07 + f * 0.1, s.w * (1 + f) * inOut(k, 0.1, 0.75) * Math.sin(Math.min(1, f * 8) * 1.57)); }, (i) => (i % 4 ? E.a : E.b));
    this.stream(life * 0.85, 46, () => { const a = Math.random() * TAU, rr = r * rnd(0.5, 1.1); this.x.p({ x: pos.x + Math.cos(a) * rr, y: pos.y + 0.1, z: pos.z + Math.sin(a) * rr, vx: -Math.sin(a) * 4 - Math.cos(a) * 2, vz: Math.cos(a) * 4 - Math.sin(a) * 2, vy: rnd(1.5, 5), g: 0, drag: 0.6, life: 0.8, size: 0.16, size1: 0.08, col: pick(E.s), glow: false }); });
    this.circle(pos, r, E, life, { kind: 'spirit', seed: o.seed, spin: 5, glow: 0.2 });
  }
  swarm(pos, r, h, E, life, o = {}) {
    const n = o.n || 130, S = Array.from({ length: n }, () => ({ a: Math.random() * TAU, d: Math.sqrt(Math.random()), y: Math.random(), w: rnd(3, 8) * (Math.random() < 0.5 ? -1 : 1), p: Math.random() * 6 })), m = body(0xffffff), from = o.from;
    return this.many(geos().box, m, n, life, (d, i, k, t) => { const s = S[i], a = s.a + t * s.w * 0.55, rr = r * s.d * (0.8 + Math.sin(t * 3 + s.p) * 0.3), x = pos.x + Math.cos(a) * rr, z = pos.z + Math.sin(a) * rr, y = pos.y + 0.2 + s.y * h + Math.sin(t * s.w + s.p) * 0.2, u = from ? eo(Math.min(1, Math.max(0, k * 4 - s.d * 0.5))) : 1; if (from) d.position.set(from.x + (x - from.x) * u, from.y + (y - from.y) * u, from.z + (z - from.z) * u); else d.position.set(x, y, z); d.rotation.set(0, -a, Math.sin(t * 38 + s.p) * 0.9); const q = inOut(k, 0.1, 0.8) * (o.s || 1); d.scale.set(0.15 * q + 1e-4, 0.025, 0.08 * q + 1e-4); }, (i) => (o.cols || E.s)[i % 3]);
  }
  // ------------------------------------------------------------------------------------ shapes of beasts and tools
  // a serpent of light (or fire, or ice) from a to b, its head jawed and horned; arrives at 0.62 of its life
  dragon(a, b, E, life, o = {}) {
    const g = geos(), n = 46, dir = b.clone().sub(a), len = dir.length() || 1; dir.divideScalar(len); const side = V(dir.z, 0, -dir.x), w = o.w || 0.3, reach = 0.62;
    const at = (f) => { const q = Math.max(0, f), near = Math.min(1, q * 3) * Math.max(0, Math.min(1, (1.02 - q) * 3)), s = Math.sin(q * 11 + (o.seed || 0)) * near, c = Math.cos(q * 9) * near; return a.clone().lerp(b, Math.min(1.06, q)).addScaledVector(side, s * 0.95).setY(a.y + (b.y - a.y) * Math.min(1, q) + c * 0.75 + near * 0.9 + 0.1); };
    for (const [col, k0, ink, al] of [[E.a, 2.1, false, 0.4], [E.a, 1.35, true, 0.75], [E.b, 0.8, true, 0.95]]) this.many(g.box, lum(col, { a: al, ink }), n, life, (d, i, k, t) => { const head = Math.min(1, k / reach), f = head - (i / n) * 0.85 * Math.min(1, len / 5 + 0.4); if (f < 0) { d.scale.setScalar(1e-4); return; } const p = at(f), q = at(f + 0.02), e = k > reach ? 1 - (k - reach) / (1 - reach) : 1, s = w * k0 * (1 - (i / n) * 0.75) * e; d.position.copy(p); d.position.x += rnd(-0.03, 0.03); d.position.y += rnd(-0.03, 0.03); d.lookAt(q); d.rotateZ(i * 0.5 + t * 3); d.scale.set(s, s, w * 1.3 * e + 1e-4); });
    // head: snout, jaw, two horns, two eyes
    const H = [[0, 0.1, 0.25, 0.8, 0.5, 1.1, 0], [0, -0.32, 0.3, 0.6, 0.18, 0.95, 0.35], [0.3, 0.5, -0.5, 0.14, 0.14, 0.9, -0.5], [-0.3, 0.5, -0.5, 0.14, 0.14, 0.9, -0.5], [0.3, 0.25, 0.45, 0.16, 0.14, 0.16, 0], [-0.3, 0.25, 0.45, 0.16, 0.14, 0.16, 0]], grp = new THREE.Group(), M = lum(E.b, { ink: true }), I = lum(0x101020, { ink: true });
    for (const [x, y, z, sx, sy, sz, rx] of H) { const m = new THREE.Mesh(g.box, sy === 0.14 && z > 0 ? I : M); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.renderOrder = 7; grp.add(m); }
    const halo = new THREE.Mesh(g.ball, lum(E.a, { a: 0.35 })); halo.scale.setScalar(1.1); grp.add(halo);
    this.x.add(grp, life, (k) => { const f = Math.min(1, k / reach); grp.position.copy(at(f)); grp.lookAt(at(f + 0.03)); const e = k > reach ? Math.max(0.001, 1 - (k - reach) / (1 - reach)) : 1; grp.scale.setScalar(w * 2.7 * e); grp.children[1].rotation.x = 0.2 + f * 0.5; }, [M, I, halo.material]);
    this.stream(life * reach, 60, (k) => { const p = at(k); this.x.p({ ...p, vx: rnd(-2, 2), vy: rnd(-1, 2), vz: rnd(-2, 2), g: 2, drag: 2, life: 0.35, size: 0.09, col: pick([E.a, E.b, 0xffffff]) }); });
    return reach * life;
  }
  // a great bird of flame, wings beating, from a to b
  bird(a, b, E, life) {
    const g = geos(), M = lum(E.a, { a: 0.85 }), N = lum(E.b, { ink: true, a: 0.95 }), grp = new THREE.Group(), wing = [];
    const bod = new THREE.Mesh(g.box, N); bod.scale.set(0.35, 0.35, 1.2); const hd = new THREE.Mesh(g.dart, N); hd.scale.set(0.3, 0.3, 0.6); hd.position.z = 0.85; grp.add(bod, hd);
    for (const s of [1, -1]) { const w = new THREE.Group(); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(g.box, i % 2 ? M : N); f.scale.set(0.34, 0.07, 1.25 - i * 0.12); f.position.set(s * (0.3 + i * 0.32), 0, -0.25 - i * 0.12); f.rotation.y = s * -0.25 * (i / 3); w.add(f); } grp.add(w); wing.push([w, s]); }
    for (let i = -1; i <= 1; i++) { const t = new THREE.Mesh(g.box, M); t.scale.set(0.14, 0.05, 1.3); t.position.set(i * 0.2, 0, -1.1); t.rotation.y = i * 0.25; grp.add(t); }
    this.x.add(grp, life, (k, dt, l) => { grp.position.copy(a).lerp(b, k * k * 0.5 + k * 0.5); grp.position.y += Math.sin(k * Math.PI) * 1.8; grp.lookAt(b.x, b.y - (k > 0.5 ? 0.5 : -1.5), b.z); grp.scale.setScalar(1.5 * eb(Math.min(1, k * 4))); for (const [w, s] of wing) w.rotation.z = s * (0.2 + Math.sin(l.t * 16) * 0.55); }, [M, N]);
    this.stream(life, 80, () => { const p = grp.position; this.x.p({ x: p.x + rnd(-1, 1), y: p.y + rnd(-0.2, 0.3), z: p.z + rnd(-1, 1), vy: rnd(0, 1.5), g: -0.5, drag: 1, life: 0.6, size: 0.18, size1: 0.02, col: pick([E.a, E.b]) }); });
  }
  jaws(at, yaw, s, E, life) {
    const n = 14, m = body(0xffffff); m.emissive.setHex(E.a); m.emissiveIntensity = 0.35;
    this.many(geos().cone, m, n, life, (d, i, k) => { const up = i < n / 2, j = (i % (n / 2)) / (n / 2 - 1) - 0.5, a = yaw + j * 2.6, shut = k < 0.35 ? eo(k / 0.35) : 1, gap = (1 - shut) * s * 1.1, e = k > 0.6 ? 1 - (k - 0.6) / 0.4 : Math.min(1, k * 8); d.position.set(at.x - Math.sin(a) * s * 0.55 + Math.sin(yaw) * s * 0.2, at.y + (up ? 1 : -1) * (gap + s * 0.42), at.z - Math.cos(a) * s * 0.55 + Math.cos(yaw) * s * 0.2); d.rotation.set(up ? Math.PI : 0, a, 0); d.scale.set(s * 0.26 * e + 1e-4, s * (0.5 + 0.2 * Math.cos(j * 6)) * e + 1e-4, s * 0.26 * e + 1e-4); }, (i) => (i % 3 ? 0xf4ecd8 : E.b));
  }
  cut(pos, yaw, o = {}) {                                       // one trail of a blade: E, r, arc, tilt, w, life, sweep
    const E = o.E, arc = o.arc || 2.6, geo = crescentGeo(arc, o.w || 0.3), life = o.life || 0.26, dir = o.flip ? -1 : 1;
    for (const [col, s, ink] of [[E.a, 1.06], [E.b, 1], [0xffffff, 0.97, true]]) {
      const M = lum(col, { vc: !ink, a: ink ? 0.5 : 1, ink }), hub = new THREE.Group(), m = new THREE.Mesh(ink ? crescentGeo(arc, (o.w || 0.3) * 0.25) : geo, M); hub.add(m); hub.position.copy(pos); hub.rotation.set(0, yaw, 0); m.rotation.order = 'ZYX'; m.rotation.z = o.tilt || 0; m.scale.set((o.r || 1) * s * dir, 1, (o.r || 1) * s); m.renderOrder = 7;
      const spin = o.sweep ?? 1.5;
      this.x.add(hub, life, (k) => { m.rotation.y = dir * spin * (eo(k) - 0.75); M.opacity = (ink ? 0.7 : 1) * (1 - k * k); const g2 = 1 + k * 0.18; m.scale.set((o.r || 1) * s * dir * g2, 1, (o.r || 1) * s * g2); if (o.go) hub.position.copy(pos).addScaledVector(o.go, eo(k)); }, [M]);
    }
  }
  // a line of light straight through: the draw cut, the space that is cut
  line(a, b, w, E, life, o = {}) {
    const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b), q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), b.clone().sub(a).normalize());
    const lay = (col, s, ink, z) => this.mesh(geos().rock, lum(col, { ink, a: ink ? 1 : 0.8 }), life, (m, k) => { const u = o.open ? (k < 0.12 ? eo(k / 0.12) : k > 0.5 ? 1 - ((k - 0.5) / 0.5) ** 0.7 : 1) : 1 - k; m.position.copy(mid); m.quaternion.copy(q); m.scale.set(len * 0.5 * Math.min(1, k * 14 + 0.1) * (s > 1 ? 1.02 : 1), Math.max(1e-4, w * s * u), Math.max(1e-4, w * s * u * (o.flat || 1))); m.renderOrder = z; });
    lay(E.a, 1.9, false, 6); lay(E.b, 1.25, false, 7); lay(o.black ? 0x020108 : 0xffffff, o.black ? 0.85 : 0.55, true, 8);
  }
  chains(at, n, E, life, o = {}) {
    const L = 11, g = geos(), m = body(0xffffff); m.emissive.setHex(E.a); m.emissiveIntensity = o.light ? 0.75 : 0.5;
    const roots = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + rnd(-0.3, 0.3); return V(at.x + Math.cos(a) * (o.r || 1.7), at.y - 1.05, at.z + Math.sin(a) * (o.r || 1.7)); });
    this.many(g.link, m, n * L, life, (d, i, k, t) => { const c = (i / L) | 0, j = (i % L) / (L - 1), u = Math.min(1, Math.max(0, (t - c * 0.05) / 0.16)), e = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1, a = roots[c]; if (j > u) { d.scale.setScalar(1e-4); return; } d.position.copy(a).lerp(at, j); d.position.y += Math.sin(j * Math.PI) * 0.25 * (1 - Math.min(1, k * 3)) + (u >= 1 ? Math.sin(t * 40 + i) * 0.015 : 0); d.lookAt(at); d.rotateY(Math.PI / 2); d.rotateX((i % 2) * Math.PI / 2); d.scale.set(0.3 * e + 1e-4, 0.2 * e + 1e-4, 0.2 * e + 1e-4); }, (i) => E.s[i % 2]);
    this.many(g.link, m.clone(), 10, life, (d, i, k, t) => { const u = 1.4 * Math.min(1, Math.max(0, (t - 0.16) / 0.15)), a = (i / 10) * TAU + t * 0.5, e = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1; d.position.set(at.x + Math.cos(a) * 0.42, at.y + Math.sin(a * 2) * 0.12, at.z + Math.sin(a) * 0.42); d.rotation.set((i % 2) * 1.57, -a + 1.57, 0); d.scale.setScalar(0.2 * u * e + 1e-4); }, (i) => E.s[i % 2]);
  }
  // threads from above, to wrists, head and feet
  strings(at, h, E, life) { const P = [[0, 0.5, 0], [0.4, 0.1, 0.1], [-0.4, 0.1, -0.1], [0.15, -0.8, 0], [-0.15, -0.8, 0]]; this.many(geos().box, lum(E.b, { ink: true, a: 0.9 }), P.length, life, (d, i, k, t) => { const p = P[i], u = eo(Math.min(1, k * 5)), y0 = at.y + h, y1 = at.y + p[1], y = y0 + (y1 - y0) * u, sw = Math.sin(t * 5 + i) * 0.05; d.position.set(at.x + p[0] + sw, (y0 + y) / 2, at.z + p[2]); d.scale.set(0.045, Math.max(1e-3, y0 - y) * (k > 0.8 ? 1 - (k - 0.8) * 5 : 1), 0.045); }); const M = body(0x6a4a2a); this.many(geos().box, M, 2, life, (d, i, k, t) => { d.position.set(at.x, at.y + h + 0.1, at.z); d.rotation.set(Math.sin(t * 5) * 0.12, i * Math.PI / 2, Math.cos(t * 4) * 0.12); d.scale.set(1.5 * inOut(k, 0.15, 0.8) + 1e-4, 0.13, 0.16); }); }
  eyes(at, dir, s, E, life) { const side = V(dir.z, 0, -dir.x); for (const q of [-1, 1]) for (const [col, ink, z] of [[E.a, false, 1.15], [E.b, true, 1]]) this.mesh(geos().plane, lum(col, { map: eyeTex(), ink }), life, (m, k) => { m.position.copy(at).addScaledVector(side, q * s * 0.75); m.lookAt(m.position.clone().add(dir)); m.rotateZ(q * 0.22); const o = k < 0.2 ? eo(k / 0.2) : k > 0.8 ? 1 - (k - 0.8) / 0.2 : k > 0.45 && k < 0.52 ? 0.15 : 1; m.scale.set(s * z, s * 0.5 * o * z + 1e-4, 1); m.renderOrder = 7; m.material.opacity = ink ? 0.95 : 0.7; }); }
  sigil(at, s, E, life, o = {}) { // a mark over someone, that comes down on them and breaks
    const T = circleTex(o.kind || 'dark', (o.seed || 0) % 3);
    for (const [col, ink] of [[E.b, true], [E.a, false]]) { const M = new THREE.SpriteMaterial({ map: T, color: col, transparent: true, depthWrite: false, depthTest: false, blending: ink ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false, fog: false }), sp = new THREE.Sprite(M); sp.renderOrder = 8; this.x.add(sp, life, (k, dt) => { M.rotation += dt * (ink ? 2 : -1.4); const u = k < 0.7 ? eb(Math.min(1, k / 0.25)) : 1 + (k - 0.7) * 2.4; sp.position.copy(at); sp.position.y += (1 - eo(Math.min(1, k * 1.6))) * 1.1; sp.scale.setScalar(s * u); M.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; }, [M]); }
    this.later(life * 0.7, () => this.sparks(at, 16, E, { g: 1, speed: 2.4 }));
  }
  wings(pos, yaw, h, E, life, o = {}) { // feathers of light, opening from the back
    const n = 9, back = V(-Math.sin(yaw), 0, -Math.cos(yaw)), side = V(Math.cos(yaw), 0, -Math.sin(yaw)), m = o.solid ? body(0xffffff) : lum(0xffffff, { a: 0.9 }); if (o.solid) { m.emissive.setHex(E.a); m.emissiveIntensity = 0.25; }
    this.many(geos().box, m, n * 2, life, (d, i, k, t) => { const s = i < n ? 1 : -1, j = (i % n) / (n - 1), u = eb(Math.min(1, k * 3.2)), e = inOut(k, 0.08, 0.75), ang = (1.25 - j * 1.75) * u + Math.sin(t * 5) * 0.06, len = (1.5 - Math.abs(j - 0.3) * 0.7) * (o.s || 1); d.position.copy(pos).addScaledVector(back, 0.18 + j * 0.08); d.position.y += h * 0.68; d.position.addScaledVector(side, s * (0.12 + Math.cos(ang) * len * 0.55 * u)); d.position.y += Math.sin(ang) * len * 0.55; d.rotation.set(0, yaw, s * ang); d.scale.set(len * u * e + 1e-4, 0.13 * e + 1e-4, 0.03); }, (i) => (o.cols ? o.cols[i % o.cols.length] : i % 2 ? E.b : E.a));
    for (let i = 0; i < 12; i++) this.x.p({ x: pos.x + rnd(-1, 1), y: pos.y + rnd(1, 2.4), z: pos.z + rnd(-1, 1), vx: rnd(-0.4, 0.4), vy: -rnd(0.2, 0.7), vz: rnd(-0.4, 0.4), g: 0, drag: 0.3, life: rnd(1, 1.7), size: 0.1, size1: 0.06, col: pick(o.cols || [E.a, E.b, 0xffffff]), glow: !o.solid });
  }
  ward(pos, r, E, life) { // a shell of plates closing round someone
    const t = wardTex(); this.mesh(geos().ball, lum(E.a, { map: t, a: 0.6 }), life, (m, k, tt) => { m.position.copy(pos); m.rotation.y = tt * 0.7; m.scale.setScalar(r * (k < 0.25 ? 1.7 - 0.7 * eo(k / 0.25) : 1)); m.material.opacity = 0.7 * inOut(k, 0.2, 0.55); });
    this.mesh(geos().ball, lum(E.b, { a: 0.16 }), life, (m, k) => { m.position.copy(pos); m.scale.setScalar(r * 0.97 * eo(Math.min(1, k * 4))); m.material.opacity = 0.2 * inOut(k, 0.2, 0.5); });
  }
  // Frieren's defensive magic: a wall of six-sided panels of light on a bow round `at`, facing yaw. It goes up panel by
  // panel from the middle, each clicking into place, and goes the way it came. span: how far round it goes (TAU: all the
  // way); open: panels left out (a set of indexes), for what is fired out through them. Returns where the panels stand.
  hexwall(at, yaw, rad, E, life, o = {}) {
    const clamp01 = (x) => Math.max(0, Math.min(1, x));
    const g = geos(), s = o.size || 0.44, dx = s * 1.5, dy = s * Math.sqrt(3), span = o.span || 2, all = span > 6, rows = o.rows || 3, cols = all ? Math.max(8, Math.round(TAU * rad / dx / 2) * 2) : Math.max(3, Math.round(span * rad / dx) | 1), st = all ? TAU / cols : dx / rad, P = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const odd = i & 1, a = yaw + (i - (all ? 0 : (cols - 1) / 2)) * st, y = s * 0.95 + (j + (odd ? 0.5 : 0)) * dy, edge = !all && (i === 0 || i === cols - 1);
      if (edge && (j === 0) === !odd && rows > 2 && (i + j) % 2) continue; // a ragged edge: it is made of panels, not cut from a sheet
      const lean = o.dome ? Math.max(0, (y - s * 2) / (rows * dy)) * 0.7 : 0, rr = rad * Math.cos(lean), k = all ? Math.abs(((i / cols + 0.5) % 1) - 0.5) * 2 : Math.abs(i - (cols - 1) / 2) / cols;
      P.push({ x: at.x + Math.sin(a) * rr, y: at.y + y, z: at.z + Math.cos(a) * rr, a, lean, t: k * 0.55 + j * 0.09 + ((i * 7 + j * 3) % 5) * 0.02, i: P.length });
    }
    const on = o.open ? P.filter((p) => !o.open.has(p.i)) : P, n = on.length, inn = 0.3 / life, out = 1 - 0.28 / life;
    const put = (z, grow) => (d, i, k, t) => {
      const p = on[i], u = clamp01((k - p.t * inn) / (inn * 0.55)), w = clamp01((k - out - p.t * (1 - out) * 0.5) / ((1 - out) * 0.5)), q = (u < 1 ? eo(u) * (1 + Math.sin(u * Math.PI) * 0.22) : 1) * (1 - w) * (1 + Math.sin(t * 5 + p.x + p.y * 2) * 0.012);
      d.rotation.order = 'YXZ'; d.rotation.set(-p.lean, p.a, 0); const push = z + (1 - u) * 0.5 + w * 0.35;
      d.position.set(p.x + Math.sin(p.a) * push, p.y, p.z + Math.cos(p.a) * push); d.scale.setScalar(Math.max(1e-4, s * grow * q));
    };
    this.many(g.hex, lum(E.a, { a: 0.26 }), n, life, put(0, 0.93), (i) => [E.a, 0xffffff, E.b][(i * 5) % 3]);
    this.many(g.hexrim, lum(E.b, { ink: true, a: 0.95 }), n, life, put(0.01, 0.96));
    this.many(g.hexlip, lum(E.a, { a: 0.5 }), n, life, put(0.02, 0.96));
    return P;
  }
  streaks(a, b, E, n, life) { this.many(geos().box, lum(0xffffff, { a: 0.8 }), n, life, (d, i, k) => { const s = ((i * 37) % n) / n, u = (i * 0.618) % 1; d.position.copy(a).lerp(b, 0.15 + u * 0.6 + k * 0.3); d.position.y += (s - 0.3) * 1.6; d.lookAt(b.x + (b.x - a.x) * 2, d.position.y, b.z + (b.z - a.z) * 2); d.position.x += Math.sin(i * 9) * 0.35; d.scale.set(0.02, 0.02, (0.5 + u) * (1 - k) + 1e-4); }, (i) => (i % 2 ? E.a : E.b)); }
  // a heart in the hand, that beats twice and is crushed at 0.6 of its life
  heart(at, s, E, life) {
    const P = []; for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -1; z <= 1; z++) { const u = x / 2.9, v = (y + 0.4) / 2.9; if ((u * u + v * v - 1) ** 3 - u * u * v ** 3 < 0 && (z === 0 || Math.hypot(x, y) < 2.6)) P.push([x, y, z]); }
    const m = body(0xffffff); m.emissive.setHex(0x60000c); m.emissiveIntensity = 1;
    this.many(geos().box, m, P.length, life, (d, i, k) => { const p = P[i], beat = 1 + 0.16 * Math.max(0, Math.sin(k * 21)) * (k < 0.58 ? 1 : 0), c = k < 0.58 ? eb(Math.min(1, k * 6)) * beat : Math.max(0, 1 - (k - 0.58) * 9), q = s * 0.15; d.position.set(at.x + p[0] * q * (k < 0.58 ? beat : c * 0.5), at.y + p[1] * q * beat, at.z + p[2] * q * 1.2 * beat); d.scale.setScalar(q * c * 1.02 + 1e-4); }, (i) => [0xb01024, 0x8a0c1c, 0xd02a3a][i % 3]);
    // five fingers, closing
    const F = body(E.s[2] ?? 0x160820); F.emissive.setHex(E.a); F.emissiveIntensity = 0.4;
    this.many(geos().box, F, 15, life, (d, i, k) => { const f = (i / 3) | 0, j = i % 3, a = -0.9 + f * 0.45, shut = k < 0.5 ? 0.25 * k : 0.12 + 0.88 * eo(Math.min(1, (k - 0.5) * 9)), r = s * (0.75 - shut * 0.32), b = -1.1 + j * (0.55 + shut * 0.5), e = inOut(k, 0.15, 0.85); d.position.set(at.x + Math.sin(a) * r * Math.cos(b), at.y + Math.sin(b) * r, at.z + Math.cos(a) * r * Math.cos(b)); d.rotation.set(-b, a, 0); d.scale.set(s * 0.13 * e + 1e-4, s * 0.36 * e + 1e-4, s * 0.12 * e + 1e-4); });
  }
  clock(pos, dir, r, E, life, o = {}) {
    const g = geos(), grp = new THREE.Group(), A = lum(E.b, { map: clockTex(), ink: true }), B = lum(E.a, { map: clockTex() }), D = lum(E.c, { map: softTex(), ink: true, a: 0.5 }), W = lum(0xffffff, { ink: true });
    const d = new THREE.Mesh(g.plane, D), a = new THREE.Mesh(g.plane, A), b = new THREE.Mesh(g.plane, B); d.scale.setScalar(1.25); d.position.z = -0.03; b.scale.setScalar(1.03); b.position.z = 0.02; grp.add(d, a, b);
    const hand = (len, w) => { const h = new THREE.Group(), m = new THREE.Mesh(g.box, W); m.scale.set(w, len, 0.01); m.position.set(0, len / 2 - 0.04, 0.04); h.add(m); grp.add(h); return h; }, h1 = hand(0.4, 0.016), h2 = hand(0.26, 0.026);
    grp.position.copy(pos); grp.lookAt(pos.clone().add(dir)); grp.children.forEach((m) => { m.renderOrder = 7; });
    this.x.add(grp, life, (k) => { const q = inOut(k, 0.15, 0.85); A.opacity = q; B.opacity = q * 0.7; D.opacity = q * 0.55; W.opacity = q; grp.scale.setScalar(r * 2 * eb(Math.min(1, k * 4))); const t = o.to != null ? o.from + (o.to - o.from) * inOut(Math.min(1, k / 0.55), 1, 1) : o.stop ? Math.min(1, k / 0.6) : k, tick = Math.floor(t * 12) / 12 + (o.stop ? 0 : 0); h1.rotation.z = -tick * TAU; h2.rotation.z = -t * 0.9; }, [A, B, D, W]);
  }
  // a great blade (axe: a headsman's; hammer) point down over a place, that falls at 0.55 of its life
  great(pos, s, E, life, kind = 'sword', yaw = 0) {
    const P = { sword: [[0, 2.2, 0, 0.5, 3.6, 0.12, 0], [0, 0.25, 0, 0.32, 0.6, 0.1, 1], [0, 4.1, 0, 1.6, 0.2, 0.24, 2], [0, 4.7, 0, 0.18, 1, 0.18, 2], [0, 5.3, 0, 0.36, 0.3, 0.3, 2]], hammer: [[0, 0.6, 0, 1.2, 1, 2.1, 0], [0, 0.6, 1.1, 1.35, 1.15, 0.2, 2], [0, 0.6, -1.1, 1.35, 1.15, 0.2, 2], [0, 2.6, 0, 0.22, 3.2, 0.22, 1]], axe: [[0.2, 0.7, 0, 1.6, 1.3, 0.12, 0], [0.2, 0.05, 0, 1.9, 0.25, 0.08, 1], [-0.1, 2.6, 0, 0.18, 3.6, 0.18, 2]] }[kind];
    const cols = [E.s[0], E.b, E.s[1]], m = body(0xffffff); m.emissive.setHex(E.a); m.emissiveIntensity = 0.3; const hit = 0.55, up = 2.4 * s;
    this.many(geos().box, m, P.length, life, (d, i, k) => { const p = P[i], y = k < hit ? up * (1 - ((Math.max(0, k - 0.36) / (hit - 0.36)) ** 3)) : 0, e = eb(Math.min(1, k * 5)) * (k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1); d.position.set(pos.x + Math.cos(yaw) * p[0] * s + Math.sin(yaw) * p[2] * s, pos.y + y + p[1] * s * e, pos.z - Math.sin(yaw) * p[0] * s + Math.cos(yaw) * p[2] * s); d.rotation.y = yaw; d.scale.set(p[3] * s * e + 1e-4, p[4] * s * e + 1e-4, p[5] * s * e + 1e-4); }, (i) => cols[P[i][6]]);
    return hit * life;
  }
  bell(pos, s, E, life) { const P = [[0, 0.9, 0.5], [0, 0.65, 0.75], [0, 0.35, 0.85], [0, 0, 1], [0, -0.25, 1.2]], m = body(0xffffff); m.emissive.setHex(E.a); m.emissiveIntensity = 0.35; this.many(geos().box, m, 11, life, (d, i, k, t) => { const e = inOut(k, 0.12, 0.8) * s, sw = Math.sin(t * 6.5) * 0.45 * Math.min(1, k * 4), top = pos.y + 1.1 * s, set = (x, y) => { d.position.set(pos.x + Math.cos(sw) * x - Math.sin(-sw) * y, top + Math.sin(sw) * x + Math.cos(sw) * y, pos.z); d.rotation.z = sw; }; if (i < 5) { set(0, (P[i][1] - 1.1) * e); d.scale.set(P[i][2] * e + 1e-4, 0.32 * e + 1e-4, P[i][2] * e + 1e-4); } else if (i < 10) { set(0, (P[i - 5][1] - 1.1) * e); d.rotation.y = Math.PI / 4; d.scale.set(P[i - 5][2] * e * 0.93 + 1e-4, 0.3 * e + 1e-4, P[i - 5][2] * e * 0.93 + 1e-4); } else { set(Math.sin(t * 6.5 + 1) * 0.3 * e, -1.5 * e); d.scale.setScalar(0.26 * e + 1e-4); } }, (i) => (i === 10 ? E.s[1] : i % 2 ? E.s[0] : E.a)); }
  // a set of scales, one pan going down
  scales(pos, dir, s, E, life) { const side = V(dir.z, 0, -dir.x), m = body(0xffffff); m.emissive.setHex(E.a); m.emissiveIntensity = 0.55; this.many(geos().box, m, 10, life, (d, i, k) => { const e = eb(Math.min(1, k * 4)) * inOut(k, 0.1, 0.85), tip = 0.42 * eo(Math.min(1, Math.max(0, (k - 0.35) * 3))), w = s * 1.5, y = pos.y + s * 2.6, q = (x, yy, sx, sy, sz, rz = 0) => { d.position.copy(pos).addScaledVector(side, x); d.position.y = yy; d.rotation.set(0, Math.atan2(dir.x, dir.z), rz); d.scale.set(sx * e + 1e-4, sy * e + 1e-4, sz * e + 1e-4); }; if (i === 0) q(0, pos.y + s * 1.3, 0.14 * s, 2.7 * s, 0.14 * s); else if (i === 1) q(0, pos.y + 0.1, 1 * s, 0.2 * s, 0.5 * s); else if (i === 2) q(0, y, w * 2, 0.12 * s, 0.12 * s, tip); else if (i === 3) q(0, y + 0.2 * s, 0.35 * s, 0.35 * s, 0.35 * s); else { const r = i < 7 ? 1 : -1, j = (i - 4) % 3, py = y + r * Math.sin(tip) * w; if (j === 2) q(r * w * Math.cos(tip), py - s * 1.05, 0.95 * s, 0.1 * s, 0.7 * s); else q(r * w * Math.cos(tip) + (j ? 0.2 : -0.2) * s, py - s * 0.5, 0.04 * s, 1.05 * s, 0.04 * s, (j ? 1 : -1) * 0.38); } }, (i) => E.s[i % 2]); }
  hand(at, s, E, life, o = {}) { // a great hand up out of the ground (or down), that closes
    const m = o.light ? lum(E.a, { a: 0.75 }) : body(E.s[0]); if (!o.light) { m.emissive.setHex(E.a); m.emissiveIntensity = 0.45; } const ya = o.yaw ?? 0;
    this.many(geos().box, m, 16, life, (d, i, k) => { const u = eo(Math.min(1, k * 4)), shut = eo(Math.min(1, Math.max(0, (k - 0.28) * 4.5))), e = k > 0.78 ? 1 - (k - 0.78) / 0.22 : 1, base = at.y - s * 1.6 + u * s * 1.25; if (i === 0) { d.position.set(at.x, base, at.z); d.rotation.y = ya; d.scale.set(s * 0.95 * e + 1e-4, s * 0.45 * e + 1e-4, s * 0.8 * e + 1e-4); return; } const f = ((i - 1) / 3) | 0, j = (i - 1) % 3, a = ya + [0.9, 0.3, -0.3, -0.9, Math.PI][f], b = 0.95 - shut * 0.5 - 0, r0 = s * 0.42, len = s * 0.42; let x = r0, y = 0.2 * s, ang = b; for (let q = 0; q < j; q++) { x += Math.cos(ang) * len * 0.4; y += Math.sin(ang) * len; ang += 0.25 + shut * 0.75; } const px = x + Math.cos(ang) * len * 0.2 * (1 - shut), py = y + Math.sin(ang) * len * 0.5; d.position.set(at.x + Math.sin(a) * px, base + py, at.z + Math.cos(a) * px); d.rotation.order = 'YXZ'; d.rotation.set(Math.PI / 2 - ang, a, 0); d.scale.set(s * 0.2 * e + 1e-4, len * 1.12 * e + 1e-4, s * 0.2 * e + 1e-4); }, (i) => E.s[i % 2]);
  }
  skull(from, to, s, E, life) { // a skull of dark light flying jaw first
    const g = geos(), grp = new THREE.Group(), A = body(new THREE.Color(E.b).lerp(new THREE.Color(0xe8dcc0), 0.6), { glow: 0.22 }), D = lum(0x08040e, { ink: true }), H = plasma(E, { hollow: true }), put = (M, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(g.box, M); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.renderOrder = 7; grp.add(m); return m; };
    put(A, 0, 0.12, 0, 0.8, 0.7, 0.8); put(A, 0, -0.26, 0.12, 0.55, 0.2, 0.5); const jaw = put(A, 0, -0.5, 0.1, 0.5, 0.16, 0.48); for (const q of [-0.2, 0.2]) put(D, q, 0.08, 0.4, 0.2, 0.22, 0.06); put(D, 0, -0.14, 0.4, 0.1, 0.12, 0.06); const h = new THREE.Mesh(g.ball, H); h.scale.setScalar(1.05); grp.add(h);
    this.x.add(grp, life, (k, dt, l) => { grp.position.copy(from).lerp(to, k); grp.position.y += Math.sin(k * Math.PI) * 0.5; grp.lookAt(to); grp.scale.setScalar(s * (k > 0.8 ? 1 + (k - 0.8) * 2 : eb(Math.min(1, k * 4)))); jaw.position.y = -0.5 - Math.abs(Math.sin(l.t * 14)) * 0.16; }, [A, D, H]);
    this.stream(life, 50, () => { const p = grp.position; this.x.p({ x: p.x + rnd(-0.2, 0.2), y: p.y + rnd(-0.2, 0.2), z: p.z + rnd(-0.2, 0.2), vy: rnd(0, 0.8), g: 0, drag: 1, life: 0.6, size: 0.18, size1: 0.03, col: pick([E.a, E.b]) }); });
  }
  // something hard thrown: a lance, a dart, a stone, with its trail. Resolves when it lands
  shaft(from, to, E, o = {}) {
    const g = geos(), grp = new THREE.Group(), A = lum(E.b, { ink: true }), H = lum(E.a, { a: 0.55 }), L = o.len || 1.5, w = o.w || 0.16, d = from.distanceTo(to);
    const tip = new THREE.Mesh(g.dart, A); tip.scale.set(w * 2, w * 2, L * 0.45); tip.position.z = L * 0.35; const st = new THREE.Mesh(g.box, A); st.scale.set(w * 0.8, w * 0.8, L * 0.8); st.position.z = -L * 0.2; const hl = new THREE.Mesh(g.dart, H); hl.scale.set(w * 2.8, w * 2.8, L * 1.7); hl.rotation.y = Math.PI; hl.position.z = -L * 0.35; grp.add(tip, st, hl);
    return this.x.fly(grp, from, to, Math.min(420, 90 + d * 30) / (o.speed || 1), { arc: o.arc ?? 0, trail: { col: E.a, size: w * 0.9, rate: o.rate ?? 50 } }).then(() => { A.dispose(); H.dispose(); });
  }
  boulder(from, to, s, E) { // a rock (or a lump of whatever it is), turning over as it flies
    const grp = new THREE.Group(), g = geos(), M = E.s.map((c) => body(c)), R = rng(5), d = from.distanceTo(to); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(g.box, M[i % M.length]); m.position.set((R() - 0.5) * s, (R() - 0.5) * s, (R() - 0.5) * s); m.rotation.set(R() * 6, R() * 6, R() * 6); m.scale.setScalar(s * (0.45 + R() * 0.35)); grp.add(m); }
    return this.x.fly(grp, from, to, 200 + d * 36, { arc: Math.min(2.4, d * 0.2), orient: false, spin: 9, trail: { col: E.a, size: 0.1, rate: 40 } }).then(() => { for (const m of M) m.dispose(); });
  }
  orb(from, to, E, s, o = {}) { // a ball of the element itself, with its own core and tail
    const g = geos(), grp = new THREE.Group(), A = plasma(E), H = lum(E.a, { a: 0.35 }), c = new THREE.Mesh(g.ball, A), h = new THREE.Mesh(g.rock, H); c.scale.setScalar(s * 0.7); h.scale.setScalar(s); c.onBeforeRender = () => { A.uniforms.uT.value += 0.02; }; grp.add(c, h); const d = from.distanceTo(to);
    return this.x.fly(grp, from, to, Math.min(520, 130 + d * 38), { arc: o.arc ?? Math.min(1, d * 0.07), trail: { col: E.a, size: s * 0.42, rate: o.rate ?? 70 } }).then(() => { A.dispose(); H.dispose(); });
  }
  rings(from, dir, E, n, life, o = {}) { const reach = o.reach || 5; this.many(geos().thin, lum(0xffffff, { a: 0.9 }), n, life, (d, i, k) => { const u = k * 1.35 - i * 0.09; if (u <= 0 || u >= 1) { d.scale.setScalar(1e-4); return; } d.position.copy(from).addScaledVector(dir, u * reach); d.lookAt(d.position.x + dir.x, d.position.y + dir.y, d.position.z + dir.z); d.scale.setScalar((0.25 + u * (o.r || 1.6)) * (1 - u * 0.2)); }, (i) => (i % 2 ? E.a : E.b)); }
  // light held over a place: a small sun or a moon
  orbAbove(pos, r, E, life, o = {}) { this.mesh(geos().ball, lum(o.moon ? 0xf4f0ff : 0xfffbe0, { ink: true }), life, (m, k, t) => { m.position.copy(pos); m.position.y += (o.h || 5) * (o.moon ? 1 : 0.8 + 0.2 * eo(k)); m.scale.setScalar(r * eb(Math.min(1, k * 4)) * inOut(k, 0.1, 0.85) + 1e-3); m.rotation.y = t * 0.4; }); const c = pos.clone(); c.y += o.h || 5; this.x.glow(c, r * 4, E.a, life, { size1: r * 7, a: 0.9 }); if (!o.moon) { this.many(geos().box, lum(E.b, { a: 0.55 }), 14, life, (d, i, k, t) => { const a = (i / 14) * TAU + t * 0.5, l = r * (2 + (i % 2)); d.position.set(c.x + Math.cos(a) * l * 0.9, c.y + Math.sin(a) * l * 0.9, c.z); d.rotation.z = a; d.scale.set(l * inOut(k, 0.2, 0.7) + 1e-4, 0.07, 0.07); }); } }
  shafts(pos, r, h, E, n, life) { this.many(geos().box, lum(0xffffff, { a: 0.5, map: fadeTex() }), n, life, (d, i, k) => { const a = i * 2.4, q = r * Math.sqrt((i + 0.5) / n), u = inOut(k, 0.15 + (i % 3) * 0.08, 0.6); d.position.set(pos.x + Math.cos(a) * q, pos.y + h / 2, pos.z + Math.sin(a) * q); d.scale.set(0.16 * u + 1e-4, h, 0.16 * u + 1e-4); }, (i) => (i % 2 ? E.a : E.b)); }
}
