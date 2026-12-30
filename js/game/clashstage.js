// The domain clash in the round (#485). The owner: "Dramatic 3D 360 degree view of the clash, with camera moving dynamically",
// "close-ups on face expressions", "close-ups on possible cheap tricks each side is trying to do to throw the other side off".
//
// Each world is the real one (game/domain.js, purgatory.js, jujutsuDomain.js), built whole round the same small field in a
// scene of its own, its great thing at its owner's back. What is seen of it is cut off where the next one begins, so that
// the line between them can run to and fro, and with it everything that is on either side: ground, sky and all. The fighters
// stand on the field face to face, with the line between them; they, the line and what they throw are one more scene,
// drawn over the worlds. game/clashview.js says what happens and when; this shows it.
//   raiseStage(view, bands)   resolves to a stage, or null where it can't be had (Settings: Domains, or something missing)
//   update(dt, heat)          a frame: heat is how hard they push
//   render(gl)                called by the renderer in place of the world (render/renderer.js)
//   shot(name, a, b, secs)    the camera: orbit, low, over (a's shoulder), face, hand, feet, top, rush, back, wide; two(a, b): both faces
//   mood(b, name, secs), act(b, kind, secs), crack(b), shatter(b); how they fight (exchange, finisher) is game/clashduel.js
//   trick(a, b, ok)           a cheap trick (game/clashtricks.js): how long it takes, and what it is called
import { THREE } from '../render/renderer.js';
import { VFX } from '../render/vfx.js';
import { NOISE, noiseMap } from '../render/realms.js';
import { animate, playAction, attackAnim, disposeModel } from '../render/models.js';
import { cardMesh } from '../render/ttprops.js';
import { setMood } from '../render/moods.js';
import { graphicsOf } from '../render/quality.js';
import { WonderDomain, LIFT } from './domain.js';
import { PurgatoryDomain } from './purgatory.js';
import { Expansion } from './jujutsuDomain.js';
import { TRICKS } from './clashtricks.js';
import { duel } from './clashduel.js';

const T = THREE, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, PI, max, min, abs, exp, random, hypot } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, soft = (k) => k * k * (3 - 2 * k), out3 = (k) => 1 - (1 - k) ** 3;
export const FLOOR = LIFT, REACH = 2; // the ground; how far the line can run
export const TONE = { void: 0x7fd8ff, shrine: 0xff3a28, wonder: 0xff9ad8, purgatory: 0xff8a2c };
const PALE = { void: 0xe8f6ff, shrine: 0xffd8d0, wonder: 0xfff0fa, purgatory: 0xffe2b0 };
const MOVES = { void: ['cast', 'sweep'], shrine: ['slash', 'sweep'], wonder: ['cast', 'raise'], purgatory: ['weapon', 'cast'] };

// ---- one world, whole, in a scene of its own. The domains build themselves round a battle view: this gives them one
function world(v, id, turn, G, cam, fx) {
  const scene = new T.Scene(), hold = new T.Group(), R = v.r, own = id === 'void' || id === 'shrine';
  const copy = (U) => Object.fromEntries(Object.entries(U).filter(([, u]) => u).map(([k, u]) => [k, { value: u.value?.clone && !u.value.isTexture ? u.value.clone() : u.value }]));
  scene.fog = hold.fog = new T.Fog(0, 1, 200); scene.add(hold);
  const U = copy({ uSunDir: R.U.uSunDir, uSunCol: R.U.uSunCol, uAmb: R.U.uAmb, uFogCol: R.U.uFogCol, uHaze: R.U.uHaze }), skyU = copy(R.skyU); skyU.uSunDir = U.uSunDir; skyU.uFogCol = U.uFogCol;
  const sun = new T.DirectionalLight(0xffffff, R.sun.intensity), hemi = new T.HemisphereLight(0xffffff, 0x888888, R.hemi.intensity); hold.add(sun, sun.target, hemi);
  const r = { gl: R.gl, scene: hold, camera: own ? cam : { position: V3(), aspect: 1 }, U, skyU, sun, hemi, clouds: {}, rain: {}, settings: R.settings, fwd: V3() };
  const view = { g: v.g, r, b: { grid: G, units: [] }, models: new Map(), camYawT: turn, camYaw: turn, center: V3(0, 1, 0), camCenter: V3(0, 1, 0), vfx: { p: fx, setGround() {}, setDomain() {} }, syncGround() {}, sfx() {}, skip: false, cine: { on: () => false } };
  const D = id === 'purgatory' ? new PurgatoryDomain(view) : own ? new Expansion(view, id) : new WonderDomain(view), real = own || id === 'purgatory' ? v.worlds[id] : v.wonder;
  if (real.place) D.place = real.place; if (real.kit) D.kit = real.kit;
  if (!D.enter()) throw new Error('no world: ' + id);
  hold.rotation.y = own ? 0 : turn; // (those two turn themselves)
  let sky = null;
  if (!own) { sky = new T.Mesh(R.sky.geometry, new T.ShaderMaterial({ vertexShader: R.sky.material.vertexShader, fragmentShader: R.sky.material.fragmentShader, uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); }
  // what is drawn by a shader of its own learns to stop at the line as the rest does
  scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.isShaderMaterial && !m.clipping) {
    m.clipping = true;
    m.vertexShader = '#include <clipping_planes_pars_vertex>\n' + m.vertexShader.replace(/\}\s*$/, `
#if NUM_CLIPPING_PLANES > 0
#ifdef USE_INSTANCING
vClipPosition=-(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
#else
vClipPosition=-(modelViewMatrix*vec4(position,1.)).xyz;
#endif
#endif
}`);
    m.fragmentShader = '#include <clipping_planes_pars_fragment>\n' + m.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, 'void main(){\n#include <clipping_planes_fragment>\n'); m.needsUpdate = true;
  } });
  return { D, scene, planes: [new T.Plane(V3(1, 0, 0), 0), new T.Plane(V3(0, 0, 1), 1e4), new T.Plane(V3(0, 0, -1), 1e4)],
    step(dt) { if (sky) sky.position.copy(cam.position); if (!own) hold.worldToLocal(r.camera.position.copy(cam.position)); r.scenery?.(r); D.step(dt); },
    end() { D.end(); sky?.material.dispose(); } };
}

// ---- the line between them, and what they pour into it
const wallFS = `${NOISE}
uniform float time,heat,burst;uniform vec3 ca,cb;varying vec2 q;
float vein(vec2 p){float a=noise(p),b=noise(p*2.3+7.);return smoothstep(.075,.0,abs(a*.65+b*.35-.5));}
void main(){
  float y=max(q.y,0.); vec2 p=vec2(q.x*.55,q.y*.42-time*1.7); p.x+=(noise(vec2(q.y*.3-time*2.,q.x*.2))-.5)*1.6;
  float low=exp(-y*.42),core=exp(-dot((q-vec2(0.,1.25))*vec2(.42,.5),(q-vec2(0.,1.25))*vec2(.42,.5)));
  float w=vein(p)*(.10+.75*low+.25*core)+vein(p*.37+3.)*(.16+.25*low), fog=cloud(p*.6)*(.035+.30*low*low+.05*core);
  float far=smoothstep(4.,30.,length(q)); w=mix(w,vein(p*.16)*.5+.05,far*.7);
  vec3 c=mix(ca,cb,smoothstep(.35,.65,noise(p*.8+11.))); c=mix(c,vec3(1.),clamp(w*.5+burst*.25,0.,1.));
  float near=smoothstep(.6,3.4,length(cameraPosition-vec3(cameraPosition.x,0.,0.)-vec3(0.,q.y+HIGH,q.x)));
  gl_FragColor=vec4(min(c*(w+fog)*(.24+.42*heat+burst*.32),vec3(.6))*(.35+.65*near),1.);
}`;
const seamFS = `${NOISE}
uniform float time,heat,burst;uniform vec3 ca,cb;varying vec2 q;
void main(){ float j=(noise(vec2(q.x*1.7,time*5.))-.5)*.55+(noise(vec2(q.x*5.,time*9.))-.5)*.22,d=q.y+j*.8; vec3 c=mix(ca,cb,smoothstep(-.12,.12,d));
  float k=.030/(abs(d)+.022)+.35*exp(-abs(d)*3.2); k*=smoothstep(1.4,.6,abs(q.y)); gl_FragColor=vec4(mix(c,vec3(1.),clamp(.55-abs(d)*4.,0.,1.))*min(k,3.)*(.3+.5*heat+burst*.6),1.); }`;
const wallAt = wallFS.replace('HIGH', FLOOR + '.');
const flat = 'varying vec2 q;void main(){vec4 w=modelMatrix*vec4(position,1.);q=QQ;gl_Position=projectionMatrix*viewMatrix*w;}';

export async function raiseStage(v, bands) {
  if (!v.wonder?.full?.() || !v.r?.sky || bands.some((b) => !b.u) || new Set(bands.map((b) => b.side)).size < 2) return null;
  const load = { wonder: () => v.wonder.place || v.wonder.load(), shrine: () => v.worlds.shrine.kit || v.worlds.shrine.load() };
  await Promise.race([Promise.all(bands.map((b) => load[b.world]?.())), new Promise((r) => setTimeout(r, 2500))]);
  if (!v.b || (bands.some((b) => b.world === 'wonder') && !v.wonder.place)) return null;
  let S = null;
  try { S = new ClashStage(v, bands); return S; } catch (e) { console.warn('The clash could not be staged; the flat page is shown.', e); S?.end(); return null; }
}

export class ClashStage {
  constructor(v, bands) {
    this.v = v; this.live = true; this.floor = FLOOR; this.t = 0; this.line = 0; this.jolt = 0; this.punch = 0; this.slow = 1; this.slowT = 0; this.freezeT = 0; this.burst = 0; this.ang = 0.9; this.todo = []; this.parts = [];
    this.fast = graphicsOf(v.g.settings) === 'fast'; this.lower = this.low = 0; this.dark = this.veilK = 0;
    const cam = this.cam = new T.PerspectiveCamera(48, v.r.camera.aspect, 0.06, 420), cam2 = this.cam2 = cam.clone(); cam.position.set(0, FLOOR + 2, 8);
    const S = this.scene = new T.Scene(), g = v.b.grid, w = max(11, g.w), h = max(11, g.h);
    const G = this.G = { w, h, ox: -w / 2, oz: -h / 2, blockH: 1, blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), height: new Float32Array(w * h) };
    this.vfx = new VFX(S); this.own = []; this.bands = bands; this.worlds = new Map();
    const first = bands[0].side, sides = [bands.filter((b) => b.side === first), bands.filter((b) => b.side !== first)];
    sides.forEach((L, s) => L.forEach((b, k) => {
      b.sg = s ? 1 : -1; b.z0 = (k - (L.length - 1) / 2) * 2.5; b.recoil = 0; b.rv = 0; b.px = b.bx = b.sg * 2.75; b.sz = 0; b.hop = 0; b.spot = b.goal = null; b.speed = 0; b.pz = b.z0; b.lift = 0; b.face3 = 'calm'; b.zl = -1e4; b.zh = 1e4; b.tone = TONE[b.world] || 0xffffff; b.pale = PALE[b.world] || 0xffffff;
      this.worlds.set(b.uid, world(v, b.world, b.sg < 0 ? PI / 2 : -PI / 2, G, cam, (o) => { if (this.inside(b, o)) this.vfx.p(o); }));
      const m = b.fig = b.u ? v.modelOf(b.u) : new T.Group(); S.add(m); m.rotation.y = -b.sg * PI / 2; m.userData.t = random() * 9; animate(m, 0.01, 'idle'); b.tall = m.userData.height || 1.8;
    }));
    // the light they stand in: a key, the colour of the foe's world on their faces, and what comes off the line
    const R = v.r; S.add(new T.HemisphereLight(0xd8dcf0, 0x584a62, R.hemi.intensity * 1.15)); const key = new T.DirectionalLight(0xfff4e8, R.sun.intensity * 0.95); key.position.set(3, 9, 7); const rim = new T.DirectionalLight(0xc8d4ff, R.sun.intensity * 0.5); rim.position.set(-2, 6, -9); S.add(key, rim);
    this.glare = new T.PointLight(0xffffff, 0, 9, 1.4); S.add(this.glare);
    const pair = [sides[0][0], sides[1][0]], U = this.U = { time: { value: 0 }, heat: { value: 0 }, burst: { value: 0 }, grain: { value: noiseMap() }, ca: { value: new T.Color(pair[0].tone) }, cb: { value: new T.Color(pair[1]?.tone ?? 0xffffff) } };
    const add = (geo, fs, q, extra = {}) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: flat.replace('QQ', q), fragmentShader: fs, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; S.add(m); this.own.push(geo, m.material); return m; };
    const wg = new T.PlaneGeometry(250, 130); wg.rotateY(PI / 2); this.wall = add(wg, wallAt, `vec2(w.z,w.y-${FLOOR}.)`); this.wall.renderOrder = 4;
    const sg = new T.PlaneGeometry(3, 250); sg.rotateX(-PI / 2); this.seam = add(sg, seamFS, 'vec2(w.z,position.x)'); this.seam.renderOrder = 3;
    // rubble going up along the line
    const n = this.fast ? 26 : 64, rm = new T.MeshLambertMaterial({ color: 0xffffff }), rg = new T.BoxGeometry(1, 1, 1), rub = this.rubble = new T.InstancedMesh(rg, rm, n), C = new T.Color(); this.own.push(rm, rg);
    const GROUND = { void: 0x1c2c56, shrine: 0x4a2c2c, wonder: 0xcfc6e2, purgatory: 0x3a3236 };
    this.bits = Array.from({ length: n }, (_, i) => ({ z: (random() - 0.5) * 11, x: (random() - 0.5) * 1.5, s: 0.05 + random() ** 2 * 0.26, f: random(), v: 0.16 + random() * 0.22, r: random() * 6 }));
    this.bits.forEach((_, i) => rub.setColorAt(i, C.setHex(GROUND[pair[i % 2]?.world] || 0x444444))); rub.frustumCulled = false; S.add(rub);
    const vm = new T.MeshBasicMaterial({ color: 0x030106, transparent: true, opacity: 0, depthTest: false, depthWrite: false }), vg = new T.PlaneGeometry(2, 2), veil = this.veil = new T.Mesh(vg, vm); this.own.push(vm, vg); veil.frustumCulled = false; this.veilScene = new T.Scene(); this.veilScene.add(veil); this.veilCam = new T.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    this.sides = sides; this.shot('orbit'); this.views = null; v.r.stage = this;
  }
  end() {
    if (!this.live) return; this.live = false; if (this.v.r.stage === this) this.v.r.stage = null;
    for (const p of this.parts) p.off?.(); this.parts = []; this.todo = []; this.vfx.dispose(); for (const w of this.worlds.values()) w.end(); for (const b of this.bands) { if (b.fig) disposeModel(b.fig); b.fig = null; }
    for (const o of this.own) o.dispose?.(); this.rubble.dispose();
  }
  inside(b, o) { return b.sg < 0 ? o.x < this.line : o.x > this.line; }

  // ---------------------------------------------------------------- where things are
  at(b, h = 0.72) { return V3(b.px, FLOOR + b.lift + b.tall * h, b.pz); }
  head(b) { const h = b.fig.userData.rig?.head; if (!h) return this.at(b, 0.9); const p = h.getWorldPosition(V3()); p.y += 0.12 * b.tall / 1.8; return p; }
  hand(b, off = false) { const R = b.fig.userData.rig, h = R?.[off ? 'lHand' : 'rHand']; return h ? h.getWorldPosition(V3()) : this.at(b, 0.6); }
  muzzle(b) { const w = b.fig.userData.rig?.rWeapon; if (!w) return this.hand(b); const x = new T.Box3().setFromObject(w), p = this.hand(b); p.x = b.sg < 0 ? x.max.x : x.min.x; return p; }
  middle() { return V3(this.line, FLOOR + 1.25, 0); }
  foe(b) { return this.bands.find((q) => q.side !== b.side && !q.out) || this.bands.find((q) => q.side !== b.side); }

  // ---------------------------------------------------------------- the camera
  shot(name, a = null, b = null, secs = 1.4, o = {}) { if (CLOSE.has(name)) this.apart(o.keep); this.views = null; this.take = { name, a, b: b || (a && this.foe(a)), t: 0, secs, seed: random(), flip: name === 'face' && a && this.clear(a) || (random() < 0.5 ? 1 : -1), ...o }; }
  // the side (1 or -1 along z) a face is seen from with nothing tall that they hold before it. 0: either
  clear(b) {
    const R = b.fig.userData.rig, H = this.head(b), box = this.box ||= new T.Box3(); let n = 0;
    for (const w of [R?.rWeapon, R?.lWeapon, ...(R?.extraArms || []).map((q) => q.held)]) { if (!w?.visible) continue; box.setFromObject(w); if (box.isEmpty() || box.max.y < H.y - 0.12) continue; const z = (box.min.z + box.max.z) / 2 - H.z; if (abs(z) > 0.12) n -= Math.sign(z) * (box.max.y - H.y + 0.2); }
    return n > 0 ? 1 : n < 0 ? -1 : 0;
  }
  two(a, b, secs = 1.6) { this.apart(); this.take = { name: 'face', a, b, t: 0, secs, seed: 0.3, flip: 1, split: true }; const k = a.sg < 0 ? [a, b] : [b, a]; this.views = k.map((q) => ({ name: 'face', a: q, b: this.foe(q), secs, seed: 0.3, flip: this.clear(q) || 1, split: true })); }
  // where it stands for a shot, k of the way through it
  frame(cam, q, k, aspect) {
    const P = aspect < 1 ? 1 : 0, M = this.middle(), { a, b, flip = 1 } = q; if (this.bands.length === 2 && !this.gone) { const [p, r] = this.bands; M.x = mix(M.x, (p.px + r.px) / 2, 0.75); M.z = (p.pz + r.pz) / 2; } let eye, look = M.clone(), fov = P ? 64 : 48, roll = 0;
    const d = a ? -a.sg : 1; // (the way a looks, along x)
    const round = (ang, r, h) => V3(M.x * 0.6 + cos(ang) * r, FLOOR + h, sin(ang) * r);
    if (q.name === 'face') {
      const H = this.head(a), s = a.tall / 1.85, f = (q.far || 1.25) * s * mix(1.18, 0.94, soft(k)); H.y += (q.rise || 0) * s;
      eye = V3(H.x + d * f * (q.split ? 0.86 : 0.93), H.y + (q.high ?? -0.10) * s + 0.02 * sin(this.t * 2.1), H.z + flip * f * (q.split ? 0.56 : 0.42)); look = V3(H.x, H.y + 0.02, H.z); fov = q.split ? (P ? 40 : 44) : P ? 44 : 34; roll = q.split ? 0 : 0.07 * flip * (0.4 + k);
    } else if (q.name === 'hand') {
      const H = q.point?.() || this.hand(a, q.off), f = (q.far || 0.95) * mix(1.1, 0.8, soft(k)); eye = V3(H.x + d * f * 0.75, H.y + f * 0.22, H.z + flip * f * 0.7); look = H; fov = P ? 52 : 42; roll = -0.1 * flip;
    } else if (q.name === 'over') {
      const A = this.at(a, 0.9), B = this.at(b, 0.62), h = mix(1.75, 1.3, soft(k)), side = a.fig.userData.rig?.extraArms ? 1.75 : 1.08; eye = V3(A.x - d * h, A.y + 0.3, A.z + flip * side); look = B.lerp(M, 0.25); fov = P ? 62 : 46; roll = 0.05 * flip;
    } else if (q.name === 'feet') {
      const B = this.at(a, 0), c = q.near ? 0.62 : 1; eye = V3(B.x + d * mix(1.5, 1.1, k) * c, FLOOR + 0.3, B.z + flip * mix(2.3, 1.9, k) * c); look = V3(B.x + d * 0.35 * c, FLOOR + 0.55 * c, B.z); fov = P ? 62 : 46; roll = 0.09 * flip;
    } else if (q.name === 'back') { // from behind a, low, up at what stands over the foe
const A = this.at(a, 0.5), B = this.at(b, 0.5), wide = a.fig.userData.rig?.extraArms ? 0.6 : 0; eye = V3(A.x - d * mix(2.6, 2.0, k), FLOOR + 0.62, A.z + flip * (mix(2.0, 1.75, k) + wide)); look = V3(mix(A.x, B.x, 0.6) + d * 0.5, FLOOR + 1.6, (A.z + B.z) / 2 - flip * 0.2); fov = P ? 74 : 58;
    } else if (q.name === 'low') {
      const an = this.ang + flip * 0.5 * k; eye = round(an, 4.6 + P * 1.6, 0.35); look.y += 0.25; fov = P ? 74 : 60; roll = 0.06 * flip;
    } else if (q.name === 'top') {
      const an = this.ang * 1.3 + flip * 1.4 * k; eye = round(an, 3.0, mix(5.2, 3.9, soft(k)) + P * 2); look.y -= 0.35; fov = P ? 66 : 54; roll = flip * 0.35 * (1 - k);
    } else if (q.name === 'rush') { // along the line, down on them
      const e = out3(k); eye = V3(M.x + 0.5 * flip, FLOOR + mix(3.2, 1.05, e), flip * mix(10, 3.6 + P * 1.8, e)); fov = mix(80, P ? 70 : 52, e); roll = -flip * 0.12 * (1 - e);
    } else if (q.name === 'wide') {
      const an = PI / 2 + flip * (0.35 - 0.5 * k); eye = round(an, mix(11.5, 9.2, soft(k)) + P * 2, mix(4.6, 3.1, k)); look.y += 1.4; fov = P ? 76 : 60;
    } else if (q.name === 'behind') { // over the shoulder of whoever has gone round behind a
      const A = this.head(a); eye = V3(A.x + d * 1.7, A.y - 0.05, A.z + flip * 0.75); look = V3(A.x - d * 0.35, A.y - 0.06, A.z); fov = P ? 50 : 36;
    } else { eye = round(this.ang, 5.7 + P * 2.6 + 0.5 * sin(this.t * 0.7), 1.7 + 0.9 * sin(this.t * 0.43 + 1)); }
    if (['orbit', 'low', 'wide', 'rush', 'top'].includes(q.name)) look.y -= P ? 0.1 : 0.3; // (their cards are along the foot of the page)
    // a hand holds it, and everything that lands is felt in it
    const j = this.jolt * (q.name === 'face' || q.name === 'hand' ? 0.05 : 0.16), n = q.name === 'face' ? 0.006 : 0.02, t = this.t;
    eye.x += sin(t * 71) * j + sin(t * 1.9 + q.seed * 9) * n; eye.y += sin(t * 57 + 1) * j + sin(t * 2.3) * n; eye.z += sin(t * 63 + 2) * j; eye.y = max(FLOOR + 0.12, eye.y);
    cam.position.copy(eye); cam.lookAt(look); cam.rotateZ(roll + sin(t * 47) * this.jolt * 0.018);
    cam.fov = fov * (1 - 0.11 * this.punch); cam.aspect = aspect; if (!q.split && this.low > 0.01) cam.setViewOffset(1000 * aspect, 1000, 0, 480 * this.low, 1000 * aspect, 1000); else if (cam.view) cam.clearViewOffset(); // (what is asked lies over the foot of the page)
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
  render(gl) {
    const z = gl.getSize(this.size ||= new T.Vector2()), auto = gl.autoClear, V = this.views, up = z.y > z.x;
    gl.autoClear = false; gl.setScissorTest(!!V); gl.setViewport(0, 0, z.x, z.y); gl.setScissor(0, 0, z.x, z.y); gl.setClearColor(0x020106, 1); gl.clear();
    const pass = (cam, q) => { const off = this.inTheWay(cam, q); for (const b of [...this.bands].sort((p, q) => (p.sg - q.sg) * (cam.position.x < this.line ? -1 : 1))) { const w = this.worlds.get(b.uid); if (b.gone) continue; gl.clippingPlanes = w.planes; gl.render(w.scene, cam); } gl.clippingPlanes = NONE; if (this.veilK > 0.01) { this.veil.material.opacity = this.veilK * 0.82; gl.render(this.veilScene, this.veilCam); } gl.render(this.scene, cam); for (const b of off) b.fig.visible = true; };
    if (!V) pass(this.cam, this.take);
    else V.forEach((q, i) => {
      const y0 = z.y * this.low, hh = z.y - y0, r = up ? [0, y0 + (i ? 0 : hh / 2), z.x, hh / 2] : [i * z.x / 2, y0, z.x / 2, hh], k = clamp(this.take.t / q.secs); this.frame(this.cam2, q, k, r[2] / r[3]);
      gl.setViewport(...r); gl.setScissor(...r); this.cam.position.copy(this.cam2.position); pass(this.cam2, q);
    });
    gl.setScissorTest(false); gl.setViewport(0, 0, z.x, z.y); gl.setScissor(0, 0, z.x, z.y); gl.autoClear = auto; if (this.cut) this.sliced(gl.domElement);
  }
  // Sukuna's last cut goes through the picture itself: a line from edge to edge, then the two halves of it slip apart, and it is whole again
  slice(b, tilt) {
    const c = document.createElement('canvas'), q = this.cut = { c, b, tilt, t: 0, pic: null }; c.className = 'clash-slice'; this.v.clashV.el?.prepend(c);
    this.run(0.95, (k) => { q.t = k * 0.95; }, () => { c.remove(); if (this.cut === q) this.cut = null; });
  }
  sliced(src) {
    const q = this.cut, c = q.c, t = q.t, r = min(1, 1280 / src.width); if (!q.w) { c.width = q.w = Math.round(src.width * r); c.height = q.h = Math.round(src.height * r); const p = this.spot(this.at(q.b, 0.6)) || [0.5, 0.5]; q.x = p[0] * q.w; q.y = p[1] * q.h; if (q.b.sg > 0) q.tilt = -q.tilt; }
    const g = c.getContext('2d'), { w, h } = q, D = w + h, dir = -q.b.sg; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, h);
    const line = (from, to, a, wide) => { g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; for (const [col, hh] of [['rgba(255,30,16,.35)', 5], ['rgba(255,60,40,.7)', 2.2], ['#fff', 1]]) { g.fillStyle = col; const n = hh * wide * h / 520; g.fillRect(Math.min(from, to), -n / 2, Math.abs(to - from), n); } };
    if (t < 0.14) { g.translate(q.x, q.y); g.rotate(q.tilt); const f = out3(clamp(t / 0.07)); line(dir * D, dir * D * (1 - 2 * f), 1, 1 + 0.6 * clamp((t - 0.07) / 0.07)); return; }
    if (!q.pic) { const p = q.pic = document.createElement('canvas'); p.width = w; p.height = h; p.getContext('2d').drawImage(src, 0, 0, w, h); }
    const k = out3(clamp((t - 0.14) / 0.3)), fade = 1 - clamp((t - 0.72) / 0.22), s = 0.05 * w * k, gap = 0.012 * h * k; if (fade <= 0) return;
    g.globalAlpha = fade; g.drawImage(q.pic, 0, 0);
    for (const up of [-1, 1]) { g.save(); g.translate(q.x, q.y); g.rotate(q.tilt); g.translate(up * s, up * gap); g.beginPath(); g.rect(-D, up < 0 ? -D : 0, 2 * D, D); g.clip(); g.rotate(-q.tilt); g.translate(-q.x, -q.y); g.drawImage(q.pic, 0, 0); g.restore(); }
    g.translate(q.x, q.y); g.rotate(q.tilt); g.fillStyle = '#0a0003'; g.fillRect(-D, -gap, 2 * D, 2 * gap); line(-D, D, fade * (1 - 0.75 * clamp((t - 0.2) / 0.3)), 0.8 + gap / h * 60);
  }
  // a close-up is of one of them: whoever else stands between them and the camera is not in it
  inTheWay(cam, q) {
    if (!q?.a || (q.name !== 'face' && q.name !== 'hand')) return NONE; const e = cam.position, h = this.head(q.a), dx = h.x - e.x, dz = h.z - e.z, n = dx * dx + dz * dz || 1;
    return this.bands.filter((b) => { if (b === q.a || !b.fig.visible) return false; const u = clamp(((b.px - e.x) * dx + (b.pz - e.z) * dz) / n), r = b.fig.userData.rig?.extraArms ? 1.25 : 0.7; if (hypot(b.px - e.x - dx * u, b.pz - e.z - dz * u) > r) return false; b.fig.visible = false; return true; });
  }
  // where a point is on the page, 0 to 1 (null: behind the camera, or two pictures are up)
  spot(p) { if (this.views) return null; const q = p.clone().project(this.cam); return q.z > 1 ? null : [q.x / 2 + 0.5, 0.5 - q.y / 2]; }

  // ---------------------------------------------------------------- a frame
  after(s, fn) { this.todo.push([this.t + s, fn]); }
  // something that goes on for a while: fn(0 to 1, dt), and what to put away after it
  run(secs, fn, off) { this.parts.push({ t: 0, secs, fn, off }); }
  update(dt, heat) {
    if (!this.live) return;
    this.low += (this.lower - this.low) * (1 - exp(-dt * 9)); this.veilK += (this.dark - this.veilK) * (1 - exp(-dt * 7));
    this.take.t += dt; // (the camera moves on while all else holds its breath)
    if (this.freezeT > 0) { this.freezeT -= dt; dt *= 0.04; } else if (this.slowT > 0) { this.slowT -= dt; dt *= this.slow; }
    this.t += dt; const t = this.t, B = this.bands;
    if (this.todo.length) { const due = this.todo.filter((q) => q[0] <= t); this.todo = this.todo.filter((q) => q[0] > t); for (const q of due) q[1](); }
    for (const p of this.parts) { p.t += dt; p.fn?.(clamp(p.t / p.secs), dt); if (p.t >= p.secs) p.off?.(); } this.parts = this.parts.filter((p) => p.t < p.secs);
    this.jolt *= exp(-dt * 6.5); this.punch *= exp(-dt * 7); this.burst *= exp(-dt * 5); this.heat = heat;
    // the line: to whoever has less left. All of it to one side, once nobody there still stands
    const sum = (L) => L.reduce((s, b) => s + (b.out ? 0 : max(0, b.w)), 0), a = sum(this.sides[0]), c = sum(this.sides[1]), over = !this.sides[0].some((b) => !b.out) ? -1 : !this.sides[1].some((b) => !b.out) ? 1 : 0;
    if (over) { this.gone = (this.gone || 0) + dt; this.line += over * dt * (6 + this.gone * 190); } else this.line = clamp((a / (a + c || 1) - 0.5) * 2, -1, 1) * REACH + 0.07 * heat * sin(t * 9) + 0.035 * heat * sin(t * 23);
    const seen = clamp(this.line, -REACH - 0.3, REACH + 0.3);
    for (const L of this.sides) { // a world gives its part of their side to the one beside it
      const live = L.filter((b) => !b.out); live.forEach((b, i) => { b.tl = i ? (live[i - 1].z0 + b.z0) / 2 : -1e4; b.th = i < live.length - 1 ? (b.z0 + live[i + 1].z0) / 2 : 1e4; });
      for (const b of live) for (const k of ['l', 'h']) { const to = b['t' + k], was = b['z' + k]; b['z' + k] = abs(to - was) > 500 ? (abs(was) > 500 || abs(to) < 500 ? to : was + Math.sign(to) * dt * 60 + (abs(was) > 60 ? to : 0)) : was + (to - was) * (1 - exp(-dt * 5)); }
    }
    for (const b of B) {
      const W = this.worlds.get(b.uid), [x, l, h] = W.planes; b.gone = b.out && !this.sides[b.sg < 0 ? 0 : 1].some((q) => !q.out) ? abs(this.line) > 100 : b.out; if (b.gone) continue;
      x.normal.set(b.sg, 0, 0); x.constant = -b.sg * this.line; l.constant = -b.zl; h.constant = b.zh; W.step(dt);
    }
    this.wall.position.set(this.line, FLOOR + 62, 0); this.seam.position.set(this.line, FLOOR + 0.035, 0); this.wall.visible = this.seam.visible = !over || abs(this.line) < 100;
    this.U.time.value = t; this.U.heat.value = heat; this.U.burst.value = this.burst;
    // the fighters
    const M = this.middle(); M.x = seen;
    for (const b of B) {
      const m = b.fig, R = m.userData.rig, d = -b.sg;
      b.rv += (-b.recoil * 60 - b.rv * 9) * dt; b.recoil += b.rv * dt;
      const strain = heat * (b.calm ? 0.2 : 1), v = this.walk(b, dt, strain > 0.5 && !b.beaten && !b.quiet), way = b.goal?.hop;
      b.px = b.away ?? b.bx + b.sg * b.recoil; b.pz += ((b.side1 ?? b.z0 + b.sz) - b.pz) * (1 - exp(-dt * 14));
      m.position.set(b.px, FLOOR + b.lift + b.hop, b.pz); m.rotation.y = this.aim(b, dt);
      b.tip = mix(b.tip || 0, b.beaten ? -0.10 : 0.07 * strain + clamp(v * 0.045, -0.22, 0.3) - 0.24 * clamp(b.recoil, -0.4, 1), 1 - exp(-dt * 12)); m.rotation.order = 'YXZ'; m.rotation.x = b.tip;
      const run = v > 1.5 && !way, close = this.views || this.take.name === 'face' && this.take.a === b; // (a close-up: the arms come down, clear of the face)
      animate(m, run ? dt * 1.5 : dt, b.state || (b.beaten ? 'hit' : run ? 'run' : close ? 'idle' : 'ready')); if (run && random() < dt * 30) this.dirt(b, 2, 1.2);
      if (R?.head) { R.head.rotation.x += (b.beaten ? 0.42 : -0.06) + 0.012 * strain * sin(t * 41 + b.i); if (b.turn) R.head.rotation.y += b.turn; }
      // the face: what they feel, what they feel this moment, and the mouth going while they talk
      if (b.moodT > 0) b.moodT -= dt; if (b.talkT > 0) b.talkT -= dt;
      const base = b.moodT > 0 ? b.moodNow : b.face3, talk = b.talkT > 0 && sin(t * 23 + 3 * sin(t * 7.7)) > -0.15;
      setMood(m, talk ? (['grit', 'shout', 'snarl', 'focus'].includes(base) ? 'snarl' : 'talk') : base, { bare: b.bare });
      if (strain > 0.5 && abs(b.rv) > 1.4 && random() < dt * 40) this.vfx.p({ x: b.px + d * 0.25, y: FLOOR + 0.06, z: b.pz + (random() - 0.5) * 0.5, vx: d * 1.4, vy: 0.7 + random(), vz: (random() - 0.5) * 1.4, g: 2, drag: 1.5, life: 0.6, size: 0.16, size1: 0.02, col: 0x9a90a0, glow: false });
    }
    // along the line, where the one world grinds on the other
    const hot = heat * (over ? 0 : 1); this.glare.position.set(M.x, M.y, M.z); this.glare.intensity = hot * (3 + 2 * random()) + this.burst * 11; this.glare.color.copy(this.U.ca.value).lerp(this.U.cb.value, random()).lerp(WHITE, 0.45);
    if (hot > 0.45) {
      const p = V3(M.x, FLOOR + 0.05, (random() - 0.5) * 9);
      if (random() < dt * (this.fast ? 2.5 : 6)) this.vfx.bolt(p, V3(M.x + (random() - 0.5) * 0.9, FLOOR + 0.8 + random() * 2.8, p.z + (random() - 0.5) * 1.6), random() < 0.5 ? B[0].pale : B[1].pale, 0.14, { width: 0.022, jag: 0.6 });
      if (random() < dt * 24) this.vfx.burst(p, 2, { col: [B[0].tone, B[1].tone, 0xffffff], speed: 2.4, up: 2, g: 5, life: 0.5, size: 0.06 });
    }
    const O = this.dummy ||= new T.Object3D(), flood = over ? max(0, 1 - this.gone * 2) : 1;
    this.bits.forEach((q, i) => { q.f += dt * q.v * (0.25 + heat); if (q.f > 1) { q.f = 0; q.z = (random() - 0.5) * 11; } O.position.set(seen + q.x * (0.4 + q.f), FLOOR + q.f * 4.6, q.z); const s = q.s * sin(min(1, q.f * 1.15) * PI) * flood * clamp(heat * 1.6) * (this.views ? 1 : clamp((O.position.distanceTo(this.cam.position) - 1) / 2.6)); O.rotation.set(q.r + t * q.v * 4, q.r * 2 + t * 1.3 * q.v, 0); O.scale.setScalar(max(0.0001, s)); O.updateMatrix(); this.rubble.setMatrixAt(i, O.matrix); }); this.rubble.instanceMatrix.needsUpdate = true;
    this.vfx.eye = this.views ? null : this.cam.position; this.vfx.update(dt, t);
    this.ang += dt * (0.42 + 0.35 * heat);
    if (!this.views) this.frame(this.cam, this.take, clamp(this.take.t / this.take.secs), this.v.r.camera.aspect);
  }
  cardOn(suit = null) { // (their shapes are everyone's: nothing of them is ours to let go but the material)
    if (!this.cardMat) this.own.push(this.cardMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
    const g = new T.Group(); g.add(cardMesh(suit || ['heart', 'spade', 'diamond', 'club'][Math.floor(random() * 4)], this.cardMat)); return g;
  }
  card(from, to, ms, o = {}) {
    const g = this.cardOn(); g.scale.setScalar(o.size || 1);
    const spin = 8 + random() * 14; return this.vfx.fly(g, from, to, ms, { arc: o.arc ?? 0.15, orient: false, each: (_, dt) => { g.rotation.x += spin * dt; g.rotation.y += spin * 0.6 * dt; g.visible = !!this.views || g.position.distanceTo(this.cam.position) > 1.1; }, ...o });
  }

  // ---------------------------------------------------------------- what they do
  mood(b, name, secs = 0) { if (secs) { b.moodNow = name; b.moodT = secs; } else { b.face3 = name; b.moodT = 0; } }
  talk(b, secs) { b.talkT = secs; }
  act(b, kind, secs = 0.55) { const m = b.fig; if (!m || b.beaten && kind !== 'stagger') return; const k = kind === 'strike' ? MOVES[b.world]?.[(b.nth = (b.nth || 0) + 1) % 2] || 'cast' : kind; playAction(m, k === 'weapon' ? attackAnim(m) : k, secs); }
  shake(a, punch = a) { this.jolt = max(this.jolt, a); this.punch = max(this.punch, punch); this.burst = max(this.burst, a * 0.8); }
  knock(b, v) { b.rv += v; }
  // a chain of n real links (for a trick, for Purgatory's last word): lay() puts it from here to there
  links(n, col = 0x7a7680) {
    if (!this.linkGeo) { // four bars round a hole
      const P = [], N = []; for (const [w, h, x, y] of [[0.2, 0.035, 0, 0.045], [0.2, 0.035, 0, -0.045], [0.035, 0.125, 0.0825, 0], [0.035, 0.125, -0.0825, 0]]) { const q = new T.BoxGeometry(w, h, 0.035).toNonIndexed(); q.translate(x, y, 0); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); q.dispose(); }
      const g = this.linkGeo = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); this.own.push(g);
    }
    const m = new T.InstancedMesh(this.linkGeo, new T.MeshLambertMaterial({ color: col }), n); m.frustumCulled = false; return m;
  }
  // at(0 to 1): where along it
  layOn(m, at, size = 1) { const O = this.dummy ||= new T.Object3D(), n = m.count; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); O.position.copy(p).lerp(q, 0.5); O.rotation.set(0, 0, 0); O.scale.setScalar(size); O.up.set(0, 1, 0); O.lookAt(q); O.rotateY(PI / 2); if (i % 2) O.rotateX(PI / 2); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true; }
  lay(m, from, to, sag = 0) { const size = max(0.02, from.distanceTo(to) / m.count / 0.15); this.layOn(m, (k) => { const p = from.clone().lerp(to, k); p.y += sag * sin(k * PI); return p; }, min(1.7, size)); }
  unlink(m) { m.removeFromParent(); m.material.dispose(); m.dispose(); }
  // the sky behind them, as a sheet of glass in triangles with its picture on it: first the cracks, then all of it comes down
  sheet(b) {
    if (b.sheet) return b.sheet;
    const nx = this.fast ? 9 : 14, ny = this.fast ? 5 : 8, W = 40, H = 21, x0 = b.sg * 10.5, R = (n) => { const j = sin(n * 12.9898) * 43758.5453; return j - Math.floor(j) - 0.5; };
    const P = (i, j) => [(i / nx - 0.5) * W + (i && i < nx ? R(i * 7 + j * 13) * W / nx * 0.8 : 0), (j / ny) * H + (j && j < ny ? R(i * 11 + j * 5) * H / ny * 0.8 : 0) - 1], pos = [], uv = [], mid = [], vel = [], lines = [];
    const bow = (z) => b.sg * -(z * z) * 0.012; // (it bends round behind them)
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const t of [[P(i, j), P(i + 1, j), P(i, j + 1)], [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]]) {
      const c = [0, 1].map((q) => (t[0][q] + t[1][q] + t[2][q]) / 3), s = random();
      for (const [z, y] of t) { pos.push(bow(z), y, z); uv.push(b.sg < 0 ? 0.5 - z / W : 0.5 + z / W, clamp((y + 1) / H)); mid.push(bow(c[0]), c[1], c[0]); vel.push(-b.sg * (2 + random() * 7) * 0 + b.sg * (1 + s * 4), (random() - 0.2) * 5 + (c[1] - 6) * 0.3, c[0] * 0.35 + (random() - 0.5) * 3); }
      for (let q = 0; q < 3; q++) for (const [z, y] of [t[q], t[(q + 1) % 3]]) lines.push(bow(z), y, z);
    }
    for (let i = 0; i < vel.length; i += 9) for (let q = 3; q < 9; q++) vel[i + q] = vel[i + (q % 3)]; // (a piece flies as one)
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('mid', new T.Float32BufferAttribute(mid, 3)); g.setAttribute('vel', new T.Float32BufferAttribute(vel, 3));
    const map = new T.TextureLoader().load(`assets/domains/${b.world}.webp`); map.colorSpace = T.SRGBColorSpace;
    const mat = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, map: { value: map }, tone: { value: new T.Color(b.tone) } }, transparent: true, side: T.DoubleSide, depthWrite: false,
      vertexShader: 'attribute vec3 mid;attribute vec3 vel;uniform float t;varying vec2 u;varying float e;void main(){u=uv;float a=t*(1.5+fract(vel.x*7.)*4.);vec3 o=position-mid,k=normalize(vel+vec3(.2,.6,.1));o=o*cos(a)+cross(k,o)*sin(a)+k*dot(k,o)*(1.-cos(a));o*=1.-.25*t;vec3 p=mid+o+vel*t+vec3(0.,-6.5*t*t,0.);e=abs(sin(a*1.7));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform sampler2D map;uniform float t;uniform vec3 tone;varying vec2 u;varying float e;void main(){vec3 c=texture2D(map,u).rgb;gl_FragColor=vec4(c*(.75+.5*e)+tone*.10+vec3(1.)*pow(e,14.)*.5,1.-smoothstep(1.15,1.7,t));}' });
    const m = new T.Mesh(g, mat); m.position.set(x0, FLOOR, b.z0 * 0.5); m.frustumCulled = false; m.renderOrder = 2; m.visible = false;
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lines, 3)); const lm = new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), l = new T.LineSegments(lg, lm); l.position.copy(m.position); l.position.x -= b.sg * 0.05; l.frustumCulled = false; l.renderOrder = 3; lg.setDrawRange(0, 0);
    this.scene.add(m, l); this.own.push(g, mat, map, lg, lm); return (b.sheet = { m, mat, l, lg, lm, n: lines.length / 3 });
  }
  crack(b, secs = 0.6, to = 1) { const s = this.sheet(b), from = s.k || 0; s.k = to; this.run(secs, (k) => { const f = mix(from, to, out3(k)); s.lg.setDrawRange(0, Math.floor(s.n * f / 6) * 6); s.lm.opacity = 0.9 * min(1, f * 1.5); }); this.shake(0.5); }
  shatter(b) { const s = this.sheet(b); s.m.visible = true; s.lm.opacity = 0; s.l.visible = false; this.run(1.7, (k) => { s.mat.uniforms.t.value = k * 1.7; }, () => { s.m.visible = false; }); this.shake(1.3); for (let i = 0; i < 40; i++) this.vfx.p({ x: b.px + b.sg * (2 + random() * 6), y: FLOOR + 1 + random() * 7, z: (random() - 0.5) * 14, vx: (random() - 0.5) * 3, vy: random() * 2, vz: (random() - 0.5) * 3, g: 5, life: 1.2, size: 0.12, size1: 0.02, col: random() < 0.5 ? 0xffffff : b.tone }); }
  trick(a, b, ok) { this.apart(); const L = TRICKS[a.world] || TRICKS.void, i = (this.tricks ||= {})[a.uid] ?? Math.floor(random() * L.length); this.tricks[a.uid] = (i + 1) % L.length; return L[i % L.length]; }
}
const NONE = [], WHITE = new T.Color(0xffffff), CLOSE = new Set(['face', 'hand', 'feet', 'behind']); // (close-ups are taken with them back in their own places)
Object.assign(ClashStage.prototype, duel);
