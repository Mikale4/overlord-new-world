// A see-through picture of a far-off land, turning in the air over the place where you set out for it (where they are:
// data/previews.js; the little models: tools/bake_views.mjs). Each is the land's own map as a floating island of small
// cells, drawn as light: one pass writes only its depth, the next its colours half see-through over that, so its near
// side covers its far side and it still reads as a city. It tips toward you as you come near, so you look down on its
// streets from below; a beam rises to it from its stone, rings of marks turn round it, and its name hangs under it.
//   const P = new Previews(renderer); P.update(dt, { map, spots, eye, day }); P.clear();
// spots: [{ V, y (the ground there), words: { title, sub, shut } }]. A model is loaded when you come within FAR, and
// let go again once you are well away.
import * as THREE from '../../vendor/three/three.module.min.js';

export const FAR = 170; // metres: it fades in from here
const DROP = 260;

// ------------------------------------------------------------------------------------------ the model
async function gunzip(buf) {
  if (!(buf[0] === 0x1f && buf[1] === 0x8b)) return buf; // (a server that sent it already unpacked)
  return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
/** A baked file, unzipped, as { nx, ny, nz, pal, cells }. */
export function readView(b) {
  if (String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'OVW1') throw new Error('not a view');
  const n = b[7], at = 8 + n * 3;
  return { nx: b[4], ny: b[5], nz: b[6], pal: b.subarray(8, at), cells: b.subarray(at) };
}
/** Half as fine each way (the Fast setting): a cell is there if half of what it stands for is, in the colour on top. */
export function halfView(V) {
  const nx = V.nx + 1 >> 1, ny = V.ny + 1 >> 1, nz = V.nz + 1 >> 1, cells = new Uint8Array(nx * ny * nz);
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    let n = 0, c = 0;
    for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) for (let i = 0; i < 2; i++) { const X = x * 2 + i, Y = y * 2 + j, Z = z * 2 + k; if (X >= V.nx || Y >= V.ny || Z >= V.nz) continue; const v = V.cells[X + Z * V.nx + Y * V.nx * V.nz]; if (v) { n++; c = v; } }
    if (n >= 3) cells[x + z * nx + y * nx * nz] = c;
  }
  return { nx, ny, nz, pal: V.pal, cells };
}
/** Its faces, those of one colour and one shade side by side joined into rectangles: { pos (x, y, z, 0 bytes),
 *  col (r, g, b, shade bytes), idx, quads }. Tops are shaded darker the more stands round them, so streets show. */
export function viewFaces(V) {
  const { nx, ny, nz, cells, pal } = V, D = [nx, ny, nz], at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : cells[x + z * nx + y * nx * nz]);
  const pos = [], col = [], idx = [];
  const SIDE = [0.8, 0.66, 1, 0.42, 0.74, 0.6]; // +x -x +y -y +z -z
  for (let f = 0; f < 6; f++) {
    const a = f >> 1, s = f & 1 ? -1 : 1, u = (a + 1) % 3, w = (a + 2) % 3, U = D[u], W = D[w], mask = new Int32Array(U * W), p = [0, 0, 0];
    for (let d = 0; d < D[a]; d++) {
      let any = false;
      for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) {
        p[a] = d; p[u] = i; p[w] = j;
        const c = at(p[0], p[1], p[2]); let m = 0;
        if (c) {
          p[a] = d + s;
          if (!at(p[0], p[1], p[2])) {
            let o = 0;
            if (f === 2) { const [x, y, z] = p; for (let e = -1; e <= 1; e++) for (let g = -1; g <= 1; g++) if (at(x + e, y, z + g)) o++; o = Math.min(3, o + 1 >> 1); }
            else if (f !== 3) { const y = p[1]; p[1] = y - 1; o = at(p[0], p[1], p[2]) ? 1 : 0; p[1] = y; }
            m = c | o << 8; any = true;
          }
        }
        mask[i + j * U] = m;
      }
      if (!any) continue;
      for (let j = 0; j < W; j++) for (let i = 0; i < U;) {
        const m = mask[i + j * U];
        if (!m) { i++; continue; }
        let wd = 1; while (i + wd < U && mask[i + wd + j * U] === m) wd++;
        let h = 1; grow: for (; j + h < W; h++) for (let k = 0; k < wd; k++) if (mask[i + k + (j + h) * U] !== m) break grow;
        for (let y = 0; y < h; y++) for (let x = 0; x < wd; x++) mask[i + x + (j + y) * U] = 0;
        const b = pos.length / 4, c = (m & 255) - 1, sh = Math.round(255 * SIDE[f] * (1 - 0.11 * (m >> 8))), q = [0, 0, 0];
        q[a] = d + (s > 0 ? 1 : 0);
        for (const [x, y] of [[0, 0], [wd, 0], [wd, h], [0, h]]) { q[u] = i + x; q[w] = j + y; pos.push(q[0], q[1], q[2], 0); col.push(pal[c * 3], pal[c * 3 + 1], pal[c * 3 + 2], sh); }
        if (s > 0) idx.push(b, b + 1, b + 2, b, b + 2, b + 3); else idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
        i += wd;
      }
    }
  }
  return { pos: new Uint8Array(pos), col: new Uint8Array(col), idx: pos.length / 4 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), quads: idx.length / 6 };
}
const FILES = new Map();
function loadView(model, base = 'assets/views/') {
  if (!FILES.has(model)) {
    const p = fetch(base + model + '.bin.gz').then((r) => { if (!r.ok) throw new Error('no ' + model); return r.arrayBuffer(); }).then((b) => gunzip(new Uint8Array(b))).then(readView);
    p.catch(() => FILES.delete(model));
    FILES.set(model, p);
  }
  return FILES.get(model);
}

// ------------------------------------------------------------------------------------------ the light
const VS = `
attribute vec4 acol; uniform float uCell; uniform vec3 uMid; varying vec4 vC; varying float vH; varying vec3 vW; varying float vR;
void main() { vec3 p = (position - uMid) * uCell; vC = acol; vH = p.y; vR = length(p.xz); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `
precision highp float;
uniform vec3 uTint; uniform float uT; uniform float uA; uniform float uR; uniform float uTop; uniform float uShut; uniform float uNight; uniform float uFine; uniform float uTone; varying vec4 vC; varying float vH; varying vec3 vW; varying float vR;
void main() {
  vec3 c = vC.rgb; float l = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(c, mix(vec3(l), uTint * (0.25 + l), 0.7), uTone + 0.6 * uShut);
  c = clamp(mix(vec3(l), c, 1.22), 0.0, 1.0) * (0.36 + 0.8 * vC.a);
  float lines = 0.5 + 0.5 * sin(vW.y * 46.0 - uT * 2.6);                        // the fine lines of a picture made of light
  c += uTint * (0.03 + 0.06 * lines * uFine);
  float sweep = mod(uT * 0.42, 3.6) - 0.6, band = exp(-pow((vR / uR - sweep) * 9.0, 2.0)); // a ring of light running out over it
  c += uTint * band * 0.24;
  c += uTint * smoothstep(0.86, 1.0, vR / uR) * 0.3;                             // its rim glows
  float under = smoothstep(-uR * 0.2, 0.0, vH);                                 // and the ground beneath thins away
  c = mix(uTint * 0.62, c, 0.25 + 0.75 * under);
  float a = uA * mix(0.3, 0.84, under) * (0.93 + 0.07 * lines * uFine);
  a *= 1.0 - 0.35 * uShut;
  gl_FragColor = vec4(c * mix(1.12, 0.94, uNight), a);
}`;
const BEAM_VS = 'varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const BEAM_FS = `
precision highp float; uniform vec3 uTint; uniform float uT; uniform float uA; uniform float uNight; varying vec2 vUv;
void main() { float s = 0.55 + 0.45 * sin(vUv.x * 62.83 + sin(vUv.x * 25.13 + uT * 0.5) * 2.0 + uT * 0.8); float up = 0.65 + 0.35 * sin(vUv.y * 24.0 - uT * 3.0);
  float a = pow(1.0 - vUv.y, 1.7) * s * up * uA * mix(0.34, 0.5, uNight); gl_FragColor = vec4(uTint, a); }`;
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false };

let RING = null;
function ringTexture() { // a band of small marks, drawn once
  if (RING) return RING;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.translate(256, 256); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 3;
  for (const r of [250, 214]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
  for (let i = 0; i < 72; i++) { x.save(); x.rotate(i / 72 * Math.PI * 2); if (i % 6 === 0) { x.beginPath(); x.moveTo(0, -242); x.lineTo(7, -232); x.lineTo(0, -222); x.lineTo(-7, -232); x.fill(); } else { const h = [6, 14, 9, 14, 6][i % 5]; x.fillRect(-1.5, -232 - h / 2, 3, h); if (i % 3 === 1) x.fillRect(-5, -233, 10, 2); } x.restore(); }
  return (RING = new THREE.CanvasTexture(c));
}
function labelSprite() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 232; // (a name, a line in its light, and a few words)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); // (over you and over leaves: only a wall hides it, `clear` below)
  s.renderOrder = 9; s.userData = { c, t, said: '' };
  return s;
}
function writeLabel(s, W, tint) {
  const { c, t } = s.userData, said = W.title + '|' + W.sub;
  if (s.userData.said === said) return;
  s.userData.said = said;
  const x = c.getContext('2d'), css = getComputedStyle(document.documentElement), disp = css.getPropertyValue('--display') || 'serif', font = css.getPropertyValue('--font') || 'serif';
  x.clearRect(0, 0, 1024, 232); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  const fit = (txt, px, f, w) => { let p = px; do { x.font = `600 ${p}px ${f}`; p -= 2; } while (x.measureText(txt).width > w && p > 20); };
  const put = (txt, y, fill, lw) => { x.strokeStyle = 'rgba(8,6,16,0.86)'; x.lineWidth = lw; x.strokeText(txt, 512, y); x.fillStyle = fill; x.fillText(txt, 512, y); };
  fit(W.title.toUpperCase(), 92, disp, 980); put(W.title.toUpperCase(), 104, '#fff3d2', 16);
  const w = Math.min(420, x.measureText(W.title.toUpperCase()).width * 0.6); x.fillStyle = '#' + new THREE.Color(tint).getHexString(); x.fillRect(512 - w / 2, 126, w, 3);
  fit(W.sub, 60, font, 1000); put(W.sub, 192, '#fff6e2', 14);
  t.needsUpdate = true;
}

export class Previews {
  /** r: the Renderer; o.fine(): whether to draw them at their finest (the graphics setting) */
  constructor(r, o = {}) { this.r = r; this.o = o; this.on = new Map(); this.t = 0; }
  clear() { for (const P of this.on.values()) this.drop(P); this.on.clear(); }
  drop(P) { P.dead = true; this.r.scene.remove(P.root); P.root.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material) { if (q.material.map && q.material.map !== RING) q.material.map.dispose(); q.material.dispose(); } }); }
  make(sp, fine) {
    const V = sp.V, root = new THREE.Group(), R = V.size / 2, tint = new THREE.Color(V.tint), P = { V, root, R, fine, a: 0, tilt: 0.5, face: null };
    const U = P.U = { uTint: { value: new THREE.Vector3(...((h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255])(V.tint)) }, uT: { value: 0 }, uA: { value: 0 }, uR: { value: R }, uTop: { value: 1 }, uShut: { value: 0 }, uNight: { value: 0 }, uFine: { value: fine ? 1 : 0 }, uTone: { value: V.tone ?? 0.14 }, uCell: { value: 1 }, uMid: { value: new THREE.Vector3() } };
    root.name = 'preview:' + V.id; root.position.set(V.x, sp.y, V.z);
    P.lean = new THREE.Group(); P.spin = new THREE.Group(); P.lean.add(P.spin); root.add(P.lean);
    // the beam, from the stone up to its underside
    const y0 = V.bare ? 2.6 : 1.25, h = V.up - y0;
    P.beam = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, 0.1, h, 40, 1, true).translate(0, y0 + h / 2, 0), new THREE.ShaderMaterial({ vertexShader: BEAM_VS, fragmentShader: BEAM_FS, uniforms: { uTint: U.uTint, uT: U.uT, uA: U.uA, uNight: U.uNight }, side: THREE.DoubleSide, ...add }));
    P.beam.renderOrder = 4; root.add(P.beam);
    const ring = (r, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringTexture(), color: tint, side: THREE.DoubleSide, opacity: 0, ...add })); m.userData.o = o; m.renderOrder = 7; return m; };
    P.rim = ring(R * 1.2, 0.75); P.lean.add(P.rim);
    P.foot = ring(1.15, 0.6); P.foot.position.y = 0.04; root.add(P.foot);
    // motes of light climbing the beam
    const n = fine ? 46 : 20, mp = new Float32Array(n * 3); P.seed = Array.from({ length: n }, (_, i) => [Math.random() * 6.28, Math.random(), 0.05 + Math.random() * 0.09, i]);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    P.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: tint.clone().lerp(new THREE.Color(1, 1, 1), 0.4), size: 0.09, sizeAttenuation: true, opacity: 0, ...add })); P.motes.frustumCulled = false; P.motes.renderOrder = 8; P.y0 = y0; P.h = h; root.add(P.motes);
    if (V.cards) { // her cards go round hers
      const cn = 16, cg = new THREE.PlaneGeometry(0.42, 0.6), cc = document.createElement('canvas'); cc.width = 64; cc.height = 92; const x = cc.getContext('2d');
      x.fillStyle = '#fbf4ff'; x.fillRect(0, 0, 64, 92); x.fillStyle = '#7a3fc0'; x.fillRect(5, 5, 54, 82); x.strokeStyle = '#f4d58a'; x.lineWidth = 3; x.strokeRect(9, 9, 46, 74); x.fillStyle = '#f4d58a'; x.beginPath(); x.moveTo(32, 24); x.lineTo(46, 46); x.lineTo(32, 68); x.lineTo(18, 46); x.fill();
      const tx = new THREE.CanvasTexture(cc); tx.colorSpace = THREE.SRGBColorSpace;
      P.cards = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }), cn); P.cards.frustumCulled = false; P.cards.renderOrder = 8; P.lean.add(P.cards);
    }
    P.label = labelSprite(); root.add(P.label);
    this.r.scene.add(root);
    loadView(V.model).then((D) => {
      if (P.dead) return;
      const M = fine ? D : halfView(D), F = viewFaces(M), g = new THREE.BufferGeometry(), cell = V.size / Math.max(M.nx, M.nz);
      g.setAttribute('position', new THREE.BufferAttribute(F.pos, 4)); g.setAttribute('acol', new THREE.BufferAttribute(F.col, 4, true)); g.setIndex(new THREE.BufferAttribute(F.idx, 1));
      const mid = groundOf(M);
      U.uCell.value = cell; U.uMid.value.set(M.nx / 2, mid, M.nz / 2);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); // (its cells are placed in the shader)
      const mk = (o) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, transparent: true, fog: false, ...o });
      const back = new THREE.Mesh(g, mk({ colorWrite: false, depthWrite: true })), front = new THREE.Mesh(g, mk({ depthWrite: false, depthFunc: THREE.LessEqualDepth }));
      back.renderOrder = 5; front.renderOrder = 6;
      P.spin.add(back, front); P.model = front; P.quads = F.quads;
    }).catch((e) => console.warn('preview', V.id, e.message));
    return P;
  }
  /** clear(eye, at): whether nothing solid stands between the two (what hides a name) */
  update(dt, { spots, eye, day = 1, clear = null }) {
    this.t += dt;
    const seen = new Set(), fine = this.o.fine ? this.o.fine() : true;
    for (const sp of spots) {
      const V = sp.V, dx = eye.x - V.x, dz = eye.z - V.z, d = Math.hypot(dx, dz);
      let P = this.on.get(V.id);
      if (!P && d > FAR || P && d > DROP) continue;
      if (P && P.fine !== fine) { this.drop(P); P = null; }
      if (!P) this.on.set(V.id, P = this.make(sp, fine));
      seen.add(V.id);
      const want = P.model ? 1 - Math.min(1, Math.max(0, (d - FAR * 0.72) / (FAR * 0.28))) : 0;
      P.a += (want - P.a) * Math.min(1, dt * 1.6);
      P.root.visible = P.a > 0.01 || !P.model;
      const t = this.t, U = P.U;
      U.uT.value = t; U.uA.value = P.a; U.uShut.value = sp.words.shut ? 1 : 0; U.uNight.value = 1 - day;
      // it leans to you: enough that you look down on it by about thirty-five degrees from wherever you stand
      const cy = sp.y + V.up + Math.sin(t * 0.7) * 0.1, el = Math.atan2(eye.y - cy, Math.max(d, 0.5)), lean = Math.max(0, Math.min(0.95, 0.62 - el)) * Math.min(1, d / 3), yaw = Math.atan2(dx, dz);
      P.tilt += (lean - P.tilt) * Math.min(1, dt * 2.5);
      if (P.face == null) P.face = yaw; { let q = yaw - P.face; q = Math.atan2(Math.sin(q), Math.cos(q)); P.face += q * Math.min(1, dt * 2.5); }
      P.lean.position.y = cy - sp.y; P.lean.rotation.set(P.tilt, P.face, 0, 'YXZ');
      P.spin.rotation.y = t * 0.09 - P.face;
      P.rim.rotation.y = -t * 0.12; P.foot.rotation.y = t * 0.3;
      for (const m of [P.rim, P.foot]) m.material.opacity = m.userData.o * P.a * (0.6 + 0.4 * (1 - day));
      const mp = P.motes.geometry.attributes.position, a = mp.array;
      for (const [ph, f, sp2, i] of P.seed) { const u = (f + t * sp2) % 1, r = 0.12 + u * P.R * 0.55 * (0.5 + 0.5 * Math.sin(ph * 7)), w = ph + t * 0.35; a[i * 3] = Math.cos(w) * r; a[i * 3 + 1] = P.y0 + u * P.h; a[i * 3 + 2] = Math.sin(w) * r; }
      mp.needsUpdate = true; P.motes.material.opacity = 0.9 * P.a;
      if (P.cards) { const m4 = P.m4 ||= new THREE.Matrix4(), q = P.q ||= new THREE.Quaternion(), e = P.e ||= new THREE.Euler(), v = P.v ||= new THREE.Vector3(), s = P.s ||= new THREE.Vector3(1, 1, 1); for (let i = 0; i < P.cards.count; i++) { const w = i / P.cards.count * 6.283 + t * 0.35, r = P.R * 1.12; e.set(Math.sin(t * 0.9 + i * 1.7) * 0.5, w + Math.PI / 2 + t * 0.8 * (i % 2 ? 1 : -1), 0.2); v.set(Math.cos(w) * r, 0.35 + Math.sin(t * 0.8 + i * 2.1) * 0.35, Math.sin(w) * r); m4.compose(v, q.setFromEuler(e), s); P.cards.setMatrixAt(i, m4); } P.cards.instanceMatrix.needsUpdate = true; P.cards.material.opacity = 0.85 * P.a; }
      writeLabel(P.label, sp.words, V.tint);
      const k = Math.max(1, Math.min(3.4, Math.hypot(d, eye.y - cy) / 13)), wd = 6.4 * k; // (it grows as you go off, so you can read it down the road)
      P.label.scale.set(wd, wd * 232 / 1024, 1); 
      if (clear && (P.look = (P.look ?? Math.random() * 0.3) - dt) <= 0) { P.look = 0.3; P.open = clear(eye, { x: V.x, y: sp.y + Math.max(1.6, P.label.position.y), z: V.z }); }
      P.said = (P.said ?? 0) + ((P.open === false ? 0 : 1) - (P.said ?? 0)) * Math.min(1, dt * 5);
      P.label.material.opacity = P.a * P.said;
      P.label.position.y = V.up - Math.sin(P.tilt) * P.R - 0.35 - wd * 0.11 - (k - 1) * 0.1;
      if (P.label.position.y < 1.6) P.label.position.y = 1.6;
    }
    for (const [id, P] of this.on) if (!seen.has(id)) { this.drop(P); this.on.delete(id); }
  }
}
/** The height, in cells, of the ground most of it stands on: it turns and leans about that. */
export function groundOf(M) {
  const n = new Int32Array(M.ny + 1);
  for (let z = 0; z < M.nz; z += 2) for (let x = 0; x < M.nx; x += 2) { let y = M.ny - 1; while (y >= 0 && !M.cells[x + z * M.nx + y * M.nx * M.nz]) y--; if (y >= 0) n[y + 1]++; }
  let b = 0; for (let i = 0; i <= M.ny; i++) if (n[i] > n[b]) b = i;
  return b;
}
