// What goes on ahead of you when a mentor has sent you after it (game/signs.js; sim/mentors.js `follow`): a hare, a fox, a
// cat, a crow, a moth, a white dove, a beast of the forest, a light, a patch of dark, or nothing but prints; and the glint
// over a thing worth a closer look. The small ones are painted voxel by voxel here, twenty to the metre; +z is the front.
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { quadruped, animate } from './models.js';

const S = 1 / 20, h3 = VX.hash3, glow = VX.glow;
const mix = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return f(16) | f(8) | f(0); };
const dark = (c, k = 0.3) => mix(c, 0, k), pale = (c, k = 0.3) => mix(c, 0xffffff, k);
const fur = (c, belly) => (x, y, z) => (belly != null && y < belly[1] ? belly[0] : h3(x, y, z) < 0.18 ? dark(c, 0.16) : h3(x, y, z) > 0.86 ? pale(c, 0.14) : c);
const blob = (g, cx, cy, cz, rx, ry, rz, fn) => { for (let x = Math.floor(cx - rx); x <= cx + rx; x++) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1.02) { const c = typeof fn === 'function' ? fn(x, y, z) : fn; if (c != null) g.set(x, y, z, c); } };

// Each: the parts by name, painted about the joint they turn on, and where that joint is.
const BEASTS = {
  hare: {
    body(g) { blob(g, 0, 6, -2, 3.4, 4, 5.4, fur(0x9a7650, [0xe8dcc4, 4])); blob(g, 0, 7, 3, 2.6, 3, 3, fur(0x9a7650, [0xe8dcc4, 5])); blob(g, 0, 7, -8, 1.6, 1.8, 1.6, 0xf6f0e2); blob(g, 0, 11, 6, 2.2, 2.3, 2.8, fur(0xa27e58, [0xe8dcc4, 10])); g.set(-2, 12, 7, 0x1a120c).set(2, 12, 7, 0x1a120c).set(0, 11, 9, 0x6a4038); for (const s of [-1, 1]) for (let k = 0; k <= 8; k++) { g.set(s, 13 + k, 5 - Math.round(k * 0.35), k > 6 ? 0x3a2a1c : 0x9a7650); g.set(s * 2, 13 + k, 5 - Math.round(k * 0.35), k > 6 ? 0x3a2a1c : k > 1 ? 0xd8a898 : 0x9a7650); } },
    legs: [[-2, 4, 5, 0x8a6844, 1, 4], [2, 4, 5, 0x8a6844, 1, 4], [-3, 4, -4, 0x8a6844, 2, 4], [3, 4, -4, 0x8a6844, 2, 4]], hop: 0.5, tall: 1.1,
  },
  fox: {
    body(g) { blob(g, 0, 10, 0, 3.2, 3.4, 8, fur(0xd0682a, [0xf2e6d2, 8])); blob(g, 0, 10, 7, 2.6, 3.2, 3, (x, y, z) => (y < 10 || z > 8 ? 0xf6ecda : 0xd0682a)); blob(g, 0, 15, 11, 2.8, 2.5, 2.8, fur(0xd8702e, [0xf6ecda, 14])); g.box(-1, 13, 13, 1, 14, 16, 0xf0dcc0).set(0, 14, 17, 0x1a1210); g.set(-2, 16, 13, 0x201408).set(2, 16, 13, 0x201408); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.box(s * 2 - (k < 2 ? 1 : 0), 17 + k, 10, s * 2 + (k < 2 ? 1 : 0), 17 + k, 11, k > 2 ? 0x1e1612 : 0xd0682a); },
    tail(g) { for (let k = 0; k <= 12; k++) { const r = 1.2 + Math.sin(k / 12 * 3) * 1.8; blob(g, 0, -k * 0.28, -k, r, r, 1.1, k > 9 ? 0xfaf4e8 : fur(0xc8602a)); } }, tailAt: [0, 11, -7],
    legs: [[-2, 9, 6, 0x2a1c16, 1, 9], [2, 9, 6, 0x2a1c16, 1, 9], [-2, 9, -5, 0x2a1c16, 1, 9], [2, 9, -5, 0x2a1c16, 1, 9]], tall: 1.1,
  },
  cat: {
    body(g) { const tab = (x, y, z) => (y < 7 ? 0xe8e2d6 : (z + 40) % 4 === 0 ? 0x4a4642 : h3(x, y, z) < 0.2 ? 0x74706a : 0x8a857c); blob(g, 0, 9, 0, 2.8, 3, 6.6, tab); blob(g, 0, 13, 7, 2.7, 2.5, 2.5, (x, y) => (y < 12 ? 0xf0ebe0 : y > 14 && x === 0 ? 0x4a4642 : 0x8a857c)); g.set(-2, 14, 9, glow(0xc8e060)).set(2, 14, 9, glow(0xc8e060)).set(0, 13, 10, 0xd88a88); for (const s of [-1, 1]) { g.box(s * 2 - 1, 15, 7, s * 2 + 1, 15, 7, 0x8a857c).box(s * 2, 16, 7, s * 2, 17, 7, 0x6a6660); } },
    tail(g) { for (let k = 0; k <= 12; k++) g.box(0, Math.round(k * k * 0.075), -Math.min(k, 6 + k * 0.2), 1, Math.round(k * k * 0.075) + 1, -Math.min(k, 6 + k * 0.2), k % 3 === 2 ? 0x4a4642 : 0x8a857c); }, tailAt: [0, 10, -6],
    legs: [[-2, 7, 5, 0xd8d2c6, 1, 7], [2, 7, 5, 0xd8d2c6, 1, 7], [-2, 7, -4, 0x8a857c, 1, 7], [2, 7, -4, 0x8a857c, 1, 7]], tall: 1,
  },
};
const WINGED = {
  crow: { col: 0x1c1c26, sheen: 0x34406a, beak: 0x3a3630, wing: 11, body: 1 }, dove: { col: 0xf4f2ec, sheen: 0xffffff, beak: 0xe0a070, wing: 10, body: 0.9 }, moth: { col: 0xd8ccb0, sheen: 0xfff2d0, beak: null, wing: 7, body: 0.45 },
};
// lights and the like: [colour, how large, how high it hangs]
// The lights: [colour, how high it hangs, how wide its glow, its own shape, the bits that go round it]. No two of a shape.
const orb = (g, r, c, core = 0xffffff, y = 0) => blob(g, 0, y, 0, r, r, r, (a, b, d) => glow(Math.hypot(a, b - y, d) < r * 0.55 ? core : h3(a, b, d) < 0.3 ? dark(c, 0.12) : c));
const LIGHTS = {
  ghost: [0x8fe8d4, 0.75, 1.7, (g, c) => { for (let y = -9; y <= 9; y++) { const r = y < -2 ? 1 + (y + 9) * 0.42 : 4 * Math.sqrt(Math.max(0, 1 - ((y + 2) / 11.5) ** 2)), sx = Math.round(Math.sin(y * 0.6) * (y > 0 ? 0.9 : 0.4)); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) <= r) g.set(x + sx, y, z, glow(Math.hypot(x, z) < r * 0.5 && y < 4 ? 0xf4fffb : y > 5 ? pale(c, 0.3) : c)); } }, 4],
  spirit: [0x4ab0ff, 0.42, 1.05, (g, c) => { orb(g, 3, c, 0xe6f6ff); g.box(0, 3, 0, 0, 5, 0, glow(pale(c, 0.4))).box(-1, 3, 0, 1, 3, 0, glow(c)); }, 7],
  seed: [0x78e868, 0.95, 0.9, (g, c) => { blob(g, 0, -1, 0, 1.6, 2.6, 1.6, () => glow(pale(c, 0.55))); for (const s of [-1, 1]) for (let k = 1; k <= 8; k++) { const w = k < 3 ? 0 : k < 7 ? 2 : 1; for (let z = -w; z <= w; z++) g.set(s * k, 2 + Math.round(k * 0.45), z + (s > 0 ? 1 : -1), glow(z === 0 ? pale(c, 0.6) : k > 6 ? dark(c, 0.2) : c)); } }, 0],
  moon: [0xe4ecff, 1.0, 2.1, (g, c) => { for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) if (Math.hypot(x, y) <= 8.6 && Math.hypot(x - 4.2, y - 1.6) > 7.2) for (let z = -1; z <= 1; z++) if (z === 0 || Math.hypot(x, y) < 7.8) g.set(x, y, z, glow(h3(x, y, 3) < 0.16 ? 0xb8c4e4 : Math.hypot(x, y) > 7.4 ? 0xffffff : c)); }, 5],
  little: [0xffe0a0, 0.55, 1.0, (g, c) => { orb(g, 4, c, 0xffffff); for (const x of [-2, 1]) g.box(x, 0, 4, x, 1, 4, 0x4a3018).box(x, 0, 3, x, 1, 3, 0x4a3018); g.box(-3, -1, 3, -3, -1, 3, glow(0xffb080)).box(2, -1, 3, 2, -1, 3, glow(0xffb080)); g.box(0, 4, 0, 0, 5, 0, glow(c)).set(1, 6, 0, glow(c)); }, 0],
  star: [0xfff2c0, 1.1, 1.6, (g, c) => { for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { const a = Math.atan2(x, y), r = Math.hypot(x, y), f = Math.abs((((a / (Math.PI * 0.4)) % 1) + 1) % 1 - 0.5) * 2, R = 3.6 + 5.6 * f ** 1.5; if (r <= R) { const d = r < R * 0.45 ? 2 : r < R * 0.75 ? 1 : 0; for (let z = -d; z <= d; z++) g.set(x, y, z, glow(r < 3.4 ? 0xffffff : r > R - 1.2 ? 0xffd060 : c)); } } }, 6],
  shade: [0x6a3aa8, 0.8, 2.6, (g) => { for (let y = -14; y <= 12; y++) for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) { const r = 8.5 * Math.sqrt(Math.max(0, 1 - (y / 14.5) ** 2)) * (0.8 + 0.3 * Math.sin(y * 0.9 + Math.atan2(z, x) * 3)), d = Math.hypot(x, z); if (d <= r && d > r - 1.8 && h3(x, y, z) > (Math.abs(y) > 8 ? 0.6 : 0.24)) g.set(x, y, z, h3(z, x, y) < 0.09 ? glow(0x5a2e94) : h3(y, z, x) < 0.4 ? 0x1c1230 : 0x0c0714); } }, 9],
};
const BIG = { boar: ['boar', 1], bear: ['forest_bear', 1], wolf: ['dire_wolf', 1], grey: ['horse', 0.95] }; // (grey: a horse that is not all there)
export const LEADS = [...Object.keys(BEASTS), ...Object.keys(WINGED), ...Object.keys(LIGHTS), ...Object.keys(BIG), 'tracks'];

const cache = new Map();
const mesh = (key, paint) => { let G = cache.get(key + (VX.LOOK.vivid ? 'v' : 'l')); if (!G) { const g = new VX.Grid(); paint(g); G = VX.meshGrid(g, S, {}); cache.set(key + (VX.LOOK.vivid ? 'v' : 'l'), G); } return VX.meshPair(G); };
let soft = null;
const softTex = () => { if (!soft) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); soft = new THREE.CanvasTexture(c); } return soft; };
const joint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x * S, y * S, z * S); parent.add(j); return j; };

// { obj, height, col (its light, if it has one), step(t, dt, going) }
export function buildLead(kind) {
  const obj = new THREE.Group();
  if (BIG[kind]) {
    const m = quadruped(BIG[kind][0], { seed: 7 }), mats = []; m.scale.setScalar(BIG[kind][1]); obj.add(m);
    if (kind === 'grey') m.traverse((o) => { if (o.isMesh && o.material) { if (o.geometry.type === 'CircleGeometry') { o.visible = false; return; } o.castShadow = false; o.material = [].concat(o.material).map((M) => { const n = M.clone(); n.transparent = true; n.opacity = 0.42; n.color?.set(0xdfe6f4); if (n.emissive) { n.emissive.set(0xa8b4d0); n.emissiveIntensity = 0.75; } mats.push(n); return n; }); if (o.material.length === 1) o.material = o.material[0]; } });
    return { obj, height: m.userData.height || 1.4, col: kind === 'grey' ? 0xc4cee4 : undefined, step(t, dt, going) { animate(m, dt, going ? 'run' : 'idle'); for (const n of mats) n.opacity = 0.38 + Math.sin(t * 1.9) * 0.1; }, dispose() { for (const n of mats) n.dispose(); } };
  }
  if (BEASTS[kind]) {
    const D = BEASTS[kind], all = joint(obj, 0, 0, 0); all.add(mesh(kind, (g) => D.body(g)));
    const tail = D.tail && joint(all, ...D.tailAt); if (tail) tail.add(mesh(kind + 't', (g) => D.tail(g)));
    const legs = D.legs.map(([x, y, z, c, w, len], i) => { const j = joint(all, x, y, z); j.add(mesh(kind + 'l' + i, (g) => { g.box(0, -len, 0, w - 1, 0, 1, (a, b) => (h3(a, b, i) < 0.2 ? dark(c, 0.2) : c)); g.box(0, -len, 1, w - 1, -len, 2, c); })); return j; });
    return { obj, height: D.tall, step(t, dt, going) {
      const w = t * (D.hop ? 9 : 13);
      if (D.hop) { const k = going ? Math.abs(Math.sin(w * 0.5)) : 0; all.position.y = k * D.hop; all.rotation.x = going ? Math.cos(w * 0.5) * -0.3 : Math.sin(t * 1.7) * 0.03; legs.forEach((l, i) => { l.rotation.x = going ? (i < 2 ? 0.9 : -0.9) * k : 0; }); }
      else { legs.forEach((l, i) => { l.rotation.x = going ? Math.sin(w + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.8 : 0; }); all.position.y = going ? Math.abs(Math.sin(w)) * 0.05 : 0; }
      if (tail) { tail.rotation.y = Math.sin(t * (going ? 6 : 2)) * 0.3; tail.rotation.x = going ? 0.25 : 0; }
    } };
  }
  if (WINGED[kind]) {
    const D = WINGED[kind], all = joint(obj, 0, 0, 0), b = D.body;
    all.add(mesh(kind, (g) => {
      blob(g, 0, 0, 0, 2.4 * b, 2.4 * b, 5.5 * b, fur(D.col)); if (kind !== 'moth') { blob(g, 0, 2.6, 5, 1.9, 1.9, 1.9, fur(D.col)); g.box(0, 2, 7, 0, 2, 9, D.beak).set(-2, 3, 6, kind === 'dove' ? 0x3a2018 : 0xd8d0b0).set(2, 3, 6, kind === 'dove' ? 0x3a2018 : 0xd8d0b0); for (let x = -2; x <= 2; x++) g.box(x, 0, -9 + Math.abs(x), x, 0, -5, D.col); } else for (const s of [-1, 1]) g.set(s, 1, 3, D.sheen).set(s * 2, 2, 4, D.sheen);
    }));
    const wings = [-1, 1].map((s) => { const j = joint(all, s, 1, 0); j.add(mesh(kind + 'w' + s, (g) => { for (let x = 0; x <= D.wing; x++) { const L = kind === 'moth' ? 4.4 - Math.abs(x - 3) * 0.7 : 4.2 - x * 0.16, back = kind === 'moth' ? -x * 0.2 : -x * 0.45; for (let z = Math.round(back - L); z <= Math.round(back + L * 0.55); z++) g.set(s * x, 0, z, kind === 'moth' && Math.hypot(x - 4, z + 1) < 1.3 ? 0x6a4a30 : x > D.wing - 3 || (x + z) % 4 === 0 ? D.sheen : D.col); } })); return j; });
    const hang = kind === 'moth' ? 1.3 : 0.45;
    return { obj, height: 1.4, step(t, dt, going) {
      const f = going || kind === 'moth';
      wings.forEach((j, i) => { j.rotation.z = (i ? 1 : -1) * (f ? Math.sin(t * (kind === 'moth' ? 24 : 15)) * 0.9 : -1.25); });
      all.position.y += ((going ? 1.5 : hang) + (f ? Math.sin(t * 3) * 0.12 : 0) - all.position.y) * Math.min(1, dt * 5);
    } };
  }
  if (kind === 'tracks') return { obj, height: 0.4, col: 0xc8b890, step() {} };
  const [col, hang, wide, paint, bits] = LIGHTS[kind] || LIGHTS.ghost, all = joint(obj, 0, 0, 0), shade = kind === 'shade';
  const body = joint(all, 0, 0, 0); body.add(mesh(kind, (g) => paint(g, col))); all.position.y = hang;
  // (its glow is a picture that faces you: a real lamp more in the world would have every material made again)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: shade ? 0x08040e : col, transparent: true, opacity: 0.6, depthWrite: false, blending: shade ? THREE.NormalBlending : THREE.AdditiveBlending })); halo.scale.setScalar(wide); all.add(halo);
  const round = Array.from({ length: bits }, (_, i) => { const b = joint(all, 0, 0, 0); b.add(mesh(kind + 'b', (g) => { if (shade) g.box(0, 0, 0, 1, 1, 1, 0x140b22); else g.set(0, 0, 0, glow(pale(col, 0.4))); })); return [b, i * 2.4, 0.6 + (i % 3) * 0.25]; });
  const still = kind === 'moon' || kind === 'little' || kind === 'ghost'; // (these have a front: it is not always turning)
  return { obj, height: hang + 0.9, col, step(t, dt, going) {
    all.position.y = hang + Math.sin(t * 2.2) * 0.1 + (kind === 'little' && going ? Math.abs(Math.sin(t * 8)) * 0.18 : 0);
    body.rotation.y = still ? Math.sin(t * 0.8) * (kind === 'moon' ? 0.7 : 0.25) : t * (kind === 'seed' ? 7 : shade ? 0.5 : 1.3);
    body.rotation.z = kind === 'ghost' ? Math.sin(t * 3) * 0.12 : 0; // (it limps)
    body.scale.setScalar(1 + Math.sin(t * 5) * 0.04); halo.material.opacity = (shade ? 0.55 : 0.5) + Math.sin(t * 3.1) * 0.12;
    for (const [b, a, v] of round) { const q = (t * v * 0.5 + a) % 1, w = wide * (shade ? 0.24 : 0.3); if (shade || kind === 'ghost' || kind === 'star') b.position.set(Math.cos(a * 3 + t) * w, (kind === 'star' ? -q : q) * 1.1 - (kind === 'star' ? 0 : 0.35), Math.sin(a * 3 + t) * w); else b.position.set(Math.cos(t * v * 2 + a) * w, Math.sin(t * 1.7 + a) * w * 0.5, Math.sin(t * v * 2 + a) * w); b.scale.setScalar(1.1 - q * 0.7); }
  }, dispose() { halo.material.dispose(); } };
}

// Three pads and the claws, twice: a beast's prints, pressed into the ground and dark enough to see.
export function prints() {
  return mesh('prints', (g) => { for (const [x, z] of [[-4, -5], [4, 5]]) { blob(g, x, 0, z, 2.2, 0.6, 1.8, 0x3a2a1c); for (const [a, b] of [[-2, 3], [0, 4], [2, 3]]) { g.box(x + a, 0, z + b, x + a, 0, z + b + 1, 0x2c2016).set(x + a, 0, z + b + 2, 0x5a4634); } } });
}
// A four-pointed star of light, turning, over a ring on the ground.
export function glint(col = 0xffd870) {
  const obj = new THREE.Group(), star = joint(obj, 0, 0, 0);
  star.add(mesh('glint' + col, (g) => { for (let a = -8; a <= 8; a++) { const w = Math.max(0, Math.round((8 - Math.abs(a)) / 3.4)), c = glow(Math.abs(a) < 3 ? 0xffffff : col); g.box(-w, a, -Math.min(w, 1), w, a, Math.min(w, 1), c); g.box(a, -w, -Math.min(w, 1), a, w, Math.min(w, 1), c); } }));
  star.scale.setScalar(0.62); star.position.y = 1.25;
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 28), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; obj.add(ring);
  return { obj, mat, geo: ring.geometry, step(t) { star.rotation.y = t * 2; star.position.y = 1.25 + Math.sin(t * 2.4) * 0.1; const k = (t * 0.6) % 1; ring.scale.setScalar(0.7 + k * 1.1); mat.opacity = 0.6 * (1 - k); }, dispose() { mat.dispose(); ring.geometry.dispose(); } };
}
