// What anyone outside saw of the night the northern forest lit up (sim/director.js god_battle; sim/live_events.js):
// whatever fought there was shut off from the world under a dome of black, so that nobody could watch, and all you
// see from the trees is the dome, the light that breaks out of it, the ground shaking, and in the morning a burnt
// clearing where it stood (world/structures.js tobScarPlan). Walk at it while it stands and it turns you back.
// The dome, the lights and the clearing are this game's.
import { THREE } from '../render/renderer.js';
import { heightAt } from '../world/geo.js';

import { SCAR, WARD, SHOW_TO, domeUp, outsideWard, intensity } from '../sim/tobscar.js';

export { SCAR, WARD };
const COLS = [0xff7a2a, 0xfff0a0, 0x9a4aff, 0x7ab0ff, 0xd8ecff, 0xff4a4a];
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let glowTex = null;
function glow() {
  if (glowTex || typeof document === 'undefined') return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false };

export class SkyShow {
  constructor(g) {
    this.g = g; this.fx = []; this.wait = 0.5; this.clock = 0; this.boom = 0;
    this.turnedText = 'You walk into the black and come out of it facing the way you came. Try again, and it happens again. Whatever is in there, you are not to see it.';
    const y = Math.floor(heightAt(SCAR.x, SCAR.z)) + 1;
    this.base = new THREE.Vector3(SCAR.x + 0.5, y, SCAR.z + 0.5);
    this.group = new THREE.Group();
    g.r.scene.add(this.group);
    // the dome: black, but lit at its edge, and from inside when something goes off in there
    this.U = { uA: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 }, uCol: { value: new THREE.Color(0x9a4aff) } };
    const geo = new THREE.SphereGeometry(WARD, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.U, transparent: true, depthWrite: false, side: THREE.FrontSide, fog: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uA; uniform float uLit; uniform float uTime; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vY;'
        + 'void main(){ float f = 1.0 - abs(dot(vN, vV)); float edge = pow(f, 3.0); float ripple = 0.5 + 0.5 * sin(vY * 0.6 - uTime * 1.7);'
        + ' vec3 c = vec3(0.015, 0.008, 0.03) + uCol * (edge * (0.3 + 0.2 * ripple) + uLit * (0.12 + 0.45 * edge));'
        + ' gl_FragColor = vec4(c, uA * (0.86 + 0.14 * edge)); }',
    });
    this.dome = new THREE.Mesh(geo, mat);
    this.dome.position.copy(this.base); this.dome.position.y -= 3; this.dome.renderOrder = 5;
    this.group.add(this.dome);
    this.disposables = [geo, mat];
  }
  // One frame: m is the game minute (from the event's time), dt real seconds.
  update(dt, m) {
    this.clock += dt;
    const up = domeUp(m);
    this.U.uTime.value = this.clock;
    this.U.uA.value += ((up ? 0.92 : 0) - this.U.uA.value) * Math.min(1, dt * (up ? 0.6 : 3));
    this.U.uLit.value = Math.max(0, this.U.uLit.value - dt * 2.2);
    this.dome.visible = this.U.uA.value > 0.01;
    // the lights: more of them as it goes on
    const k = intensity(m);
    if (k > 0) {
      this.wait -= dt * k;
      if (this.wait <= 0) { this.wait = rnd(0.6, 1.6); this.burst(k); }
    }
    // the very end: one light brighter than all the rest, then nothing
    if (up && m >= SHOW_TO - 1.5 && !this.last) { this.last = true; this.burst(4, true); }
    for (const f of this.fx) { f.t += dt; f.step(Math.min(1, f.t / f.life)); }
    for (const f of this.fx.filter((x) => x.t >= x.life)) { this.group.remove(f.obj); for (const d of f.trash) d.dispose(); }
    this.fx = this.fx.filter((x) => x.t < x.life);
  }
  // Something goes off inside: a pillar of light up out of the dome, a burst above it, rings across the sky; the
  // night lights up with it and the ground shakes.
  burst(k, last = false) {
    const g = this.g, B = this.base, col = last ? 0xffffff : pick(COLS);
    const x = B.x + rnd(-WARD * 0.45, WARD * 0.45), z = B.z + rnd(-WARD * 0.45, WARD * 0.45);
    const kind = last ? 'last' : pick(['pillar', 'pillar', 'burst', 'ring', 'burst']);
    if (kind === 'pillar' || kind === 'last') {
      const r = last ? 16 : rnd(2, 6), h = last ? 160 : rnd(70, 130);
      const geo = new THREE.CylinderGeometry(r, r * 1.3, h, 18, 1, true), mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, opacity: 0, ...add });
      const o = new THREE.Mesh(geo, mat); o.position.set(x, B.y + h / 2 - 4, z); o.renderOrder = 8;
      this.fx.push({ obj: o, t: 0, life: last ? 3.5 : rnd(1.6, 2.8), trash: [geo, mat], step: (q) => { mat.opacity = Math.min(1, q * 8) * (1 - q) * 0.9; o.scale.x = o.scale.z = 1 + q * 0.5; } });
      this.group.add(o);
    }
    if (kind === 'burst' || kind === 'last') {
      const tex = glow(), mat = new THREE.SpriteMaterial({ map: tex, color: col, opacity: 1, ...add });
      const s = new THREE.Sprite(mat), y0 = B.y + (last ? WARD * 0.6 : rnd(WARD * 0.7, WARD * 1.6)), s0 = last ? 60 : rnd(14, 26), s1 = s0 * (last ? 4 : 2.6);
      s.position.set(x, y0, z); s.renderOrder = 8;
      this.fx.push({ obj: s, t: 0, life: last ? 2.6 : rnd(0.9, 1.5), trash: [mat], step: (q) => { s.scale.setScalar(s0 + (s1 - s0) * (1 - (1 - q) * (1 - q))); mat.opacity = 1 - q; } });
      this.group.add(s);
    }
    if (kind === 'ring' || kind === 'last') {
      const geo = new THREE.RingGeometry(0.9, 1, 64), mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, opacity: 0.9, ...add });
      const o = new THREE.Mesh(geo, mat), r1 = last ? 260 : rnd(60, 140); o.rotation.x = -Math.PI / 2; o.position.set(B.x, B.y + WARD * rnd(0.8, 1.1), B.z); o.renderOrder = 8;
      this.fx.push({ obj: o, t: 0, life: last ? 3 : 2, trash: [geo, mat], step: (q) => { o.scale.setScalar(WARD * 0.5 + (r1 - WARD * 0.5) * (1 - (1 - q) * (1 - q))); mat.opacity = 0.9 * (1 - q); } });
      this.group.add(o);
    }
    this.U.uCol.value.setHex(col === 0xffffff ? 0xc8b8ff : col);
    this.U.uLit.value = last ? 1.6 : 0.8 + Math.random() * 0.4;
    // the night itself lights up (render/renderer.js flash), less from far away
    const P = g.player?.body.pos, d = P ? Math.hypot(P.x - B.x, P.z - B.z) : 100;
    if (last || Math.random() < 0.3) g.r.flash = Math.max(g.r.flash || 0, Math.min(1, (last ? 1.4 : 0.25 + k * 0.08) * Math.min(1, 140 / Math.max(40, d))));
    this.boom -= 1;
    if (last || this.boom <= 0) { this.boom = 2; g.sfx?.(last ? 'explode' : pick(['explode', 'slam', 'aura'])); }
  }
  // Walking at the dome: you come up against it and go no further (p is moved back outside). Returns true when it
  // turned you back.
  ward(p, m) {
    const at = outsideWard(p, m);
    if (!at) return false;
    p.x = at.x; p.z = at.z;
    return true;
  }
  dispose() {
    for (const f of this.fx) { this.group.remove(f.obj); for (const d of f.trash) d.dispose(); }
    this.fx = [];
    this.g.r.scene.remove(this.group);
    for (const d of this.disposables) d.dispose();
  }
}
