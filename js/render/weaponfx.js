// Weapon effects (the owner's ask: "a weapon that has a burning affinity should have fiery effects... overlapping
// affinities... should show as particles. That way, they're not covering the weapons too much"). Every weapon held
// by someone dressed from their equipment (entities.js lookForChar: you, companions, the people you made) shows its
// affinities (render/signature.js weaponAffinities) as small particles around the blade, interleaved when it has
// several; a Legend, Divine or World weapon also has a glow of its own colour along it (its aura), and a World Item
// a shimmer of every colour. Story characters keep the look the story gives them (presetModel: no spec, no effects).
// Two batches of points (render/auras.js Batch): glow (added light) and smoke (dark puffs). Settings → Weapon graphics.
import * as T from '../../vendor/three/three.module.min.js';
import { Batch } from './auras.js';
import { SIGNATURE } from './signature.js';

export const weaponFxOptions = [
  ['weaponModels', 'Models', ['Own', 'Plain'], 'Own'],
  ['weaponFx', 'Effects', ['Everything', 'Legend and up', 'Off'], 'Everything'],
  ['weaponFxAmount', 'Amount', ['Light', 'Normal', 'Heavy'], 'Normal'],
  ['weaponFxRange', 'Distance', [8, 16, 24], 16],
  ['weaponFxLimit', 'How many weapons', [4, 8, 12], 8],
];

const TAU = Math.PI * 2;
const fr = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const RGB = new Map();
const rgb = (hex) => { let v = RGB.get(hex); if (!v) { const c = new T.Color(hex); v = [c.r, c.g, c.b]; RGB.set(hex, v); } return v; };
const HUE = new T.Color(), HUE_RGB = [0, 0, 0], TMP = [0, 0, 0];
const mix = (a, b, k) => { TMP[0] = a[0] + (b[0] - a[0]) * k; TMP[1] = a[1] + (b[1] - a[1]) * k; TMP[2] = a[2] + (b[2] - a[2]) * k; return TMP; };

// What each affinity looks like: colours [a, b], how its particles move (style) and how fast
export const WEAPON_FX = {
  fire: { col: [0xffd060, 0xff3a10], style: 'rise', speed: 0.9, size: 0.034, flick: true },
  cold: { col: [0xffffff, 0x48b4ff], style: 'fall', speed: 0.35, size: 0.03, twinkle: true },
  lightning: { col: [0xf0f8ff, 0x3a78ff], style: 'crackle', size: 0.026 },
  holy: { col: [0xfff4c0, 0xffd060], style: 'rise', speed: 0.3, size: 0.03, twinkle: true },
  dark: { col: [0xb070ff, 0x5a2a9a], style: 'smoke', speed: 0.35, size: 0.022, smoke: 0x140a1c },
  fear: { col: [0xb8ffd8, 0x4ad890], style: 'spiral', speed: 0.5, size: 0.026 },
  poison: { col: [0xb0ff60, 0x40c020], style: 'drip', speed: 0.6, size: 0.024 },
  blood: { col: [0xff4050, 0x9a0818], style: 'drip', speed: 0.55, size: 0.026 },
  rot: { col: [0xd8e060, 0x8a9a30], style: 'smoke', speed: 0.25, size: 0.02, smoke: 0x2a2a10 },
  arcane: { col: [0xe0b0ff, 0x8a50ff], style: 'orbit', speed: 1.4, size: 0.024, twinkle: true },
  sonic: { col: [0xe8f4ff, 0x6a98ff], style: 'pulse', speed: 0.9, size: 0.022 },
  acid: { col: [0xe0ff80, 0x7ad020], style: 'rise', speed: 0.45, size: 0.022 },
  nature: { col: [0x9ae060, 0x3a9a30], style: 'fall', speed: 0.3, size: 0.03, sway: true },
  water: { col: [0xd8f0ff, 0x3a90e0], style: 'spray', speed: 0.8, size: 0.022 },
  glint: { col: [0xffffff, 0xfff0c0], style: 'glint', size: 0.05 },
  star: { col: [0xfff8d0, 0xffe080], style: 'star', size: 0.03 },
};

const _m = new T.Vector3(), _a = new T.Vector3(), _u = new T.Vector3(), _v = new T.Vector3(), _p = new T.Vector3();
// The weapon's box in its own frame (all the meshes under it): which axis it is long along, and how far it reaches
function bladeBox(obj, bow) {
  if (obj.userData.wbox) return obj.userData.wbox;
  const box = new T.Box3();
  obj.traverse((o) => { if (o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } });
  if (box.isEmpty()) return (obj.userData.wbox = null);
  // knuckles or wraps: along the hand, from the knuckles (-y) to the wrist
  if (obj.userData.fist) return (obj.userData.wbox = { ax: 1, from: box.min.y, to: Math.max(box.min.y + 0.01, Math.min(box.max.y, (box.max.y + box.min.y) / 2, 0)), len: box.max.y - box.min.y });
  const ext = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z];
  const ax = ext[2] >= ext[1] ? 2 : 1; // along z (a blade, a spear, a lute) or y (a staff, a bow)
  const lo = ax === 2 ? box.min.z : box.min.y, hi = ax === 2 ? box.max.z : box.max.y;
  // the working end: past the grip (the positive side), the head of a long weapon nearest the tip
  // (a bow: both limbs)
  const from = bow ? lo + (hi - lo) * 0.06 : Math.max(lo, 0) + (hi - Math.max(lo, 0)) * (hi - lo > 1.2 ? 0.45 : 0.12);
  return (obj.userData.wbox = { ax, from, to: hi, len: hi - lo });
}

export class WeaponFx {
  init(scene) {
    this.glow = new Batch(2400, true);
    this.smoke = new Batch(1600, false);
    scene.add(this.glow.points); scene.add(this.smoke.points);
  }
  hide() { if (this.glow) { this.glow.points.visible = false; this.smoke.points.visible = false; } }
  // the weapons to draw: [{ obj, fx, tier, col, model, d }], nearest first
  select(g, s, battle) {
    const out = [], eye = g.r.camera.position, only = s.weaponFx === 'Legend and up';
    const take = (model) => {
      const sp = model?.userData?.spec, rig = model?.userData?.rig;
      if (!sp || !rig || !model.visible || !model.parent) return;
      const d = model.position.distanceToSquared(eye);
      if (d > (s.weaponFxRange || 16) ** 2) return;
      for (const hand of [rig.rHand, rig.lHand]) for (const obj of hand?.children || []) {
        const tag = obj.userData?.wfx;
        if (!tag || !obj.visible || !hand.visible) continue; // (put away while nobody fights)
        const own = tag === 'off' && (sp.offWeapon || sp.offSig), fx = (own ? sp.offFx : sp.fx) || [], tier = (own ? sp.offFxTier : sp.fxTier) || '';
        if (only && !tier) continue;
        if (!fx.length && !tier) continue;
        const sig = SIGNATURE[own ? sp.offSig : sp.sig];
        out.push({ obj, fx, tier, col: rgb(sig?.col ?? (tier === 'world' ? 0xfff0c0 : 0xffe6a0)), model, d, bow: tag === 'main' && sp.weapon === 'bow' });
      }
    };
    if (battle) { for (const m of g.battleView?.models?.values?.() || []) take(m); }
    else {
      take(g.player?.model);
      for (const e of g.entities?.list || []) take(e.model);
    }
    return out.sort((a, b) => a.d - b.d).slice(0, s.weaponFxLimit || 8);
  }
  update(g, dt) {
    const s = g.settings, battle = g.mode === 'battle';
    if (!g.S || !s || s.weaponFx === 'Off' || (!battle && g.mode !== 'explore')) { this.hide(); this.rows = null; return; }
    this.delay = (this.delay || 0) - dt;
    if (!this.rows || this.delay <= 0 || this.battle !== battle) { this.rows = this.select(g, s, battle); this.delay = 0.25; this.battle = battle; }
    if (!this.rows.length) { this.hide(); return; }
    if (!this.glow) this.init(g.r.scene);
    for (const b of [this.glow, this.smoke]) if (b.points.parent !== g.r.scene) g.r.scene.add(b.points);
    const cam = g.r.camera, hpx = g.r.gl?.domElement?.height || 800, k = hpx / (2 * Math.tan(((cam.fov || 62) * Math.PI) / 360));
    this.glow.uni.uScale.value = this.smoke.uni.uScale.value = k;
    this.glow.uni.uMax.value = Math.max(20, hpx * 0.05); this.smoke.uni.uMax.value = Math.max(24, hpx * 0.07);
    this.glow.count = this.smoke.count = 0;
    const t = performance.now() / 1000, q = { Light: 0.55, Normal: 1, Heavy: 1.6 }[s.weaponFxAmount] || 1;
    let n = 0;
    for (const row of this.rows) {
      if (!row.model.visible || !row.model.parent || !row.obj.parent) continue;
      drawWeapon(this.glow, this.smoke, row, t, q, n++);
    }
    this.glow.flush(); this.smoke.flush();
  }
}

// One weapon: particles along its working end, in world space
export function drawWeapon(G, Sm, row, t, q, idx) {
  const box = bladeBox(row.obj, row.bow);
  if (!box) return;
  const M = row.obj.matrixWorld;
  // the blade's axis in the world, and two directions across it
  _a.setFromMatrixColumn(M, box.ax); const sc = _a.length(); _a.normalize();
  _u.setFromMatrixColumn(M, 0).normalize(); _v.crossVectors(_a, _u).normalize();
  _m.setFromMatrixPosition(M);
  const at = (u, r, ang) => { // a point a share u along the working end, r out from the axis at angle ang
    const z = (box.from + (box.to - box.from) * u) * sc, c = Math.cos(ang) * r, s = Math.sin(ang) * r;
    return _p.set(_m.x + _a.x * z + _u.x * c + _v.x * s, _m.y + _a.y * z + _u.y * c + _v.y * s, _m.z + _a.z * z + _u.z * c + _v.z * s);
  };
  const reach = (box.to - box.from) * sc, W = Math.max(0.035, Math.min(0.09, reach * 0.09));
  const fx = row.fx, nf = fx.length, legend = !!row.tier, world = row.tier === 'world';
  // its own aura: a soft glow of its colour along it, brighter at a World Item
  if (legend) {
    const n = Math.max(3, Math.round(6 * q));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = at(u, 0, 0); G.put(p.x, p.y, p.z, row.col, (world ? 0.3 : 0.22) * (0.8 + 0.2 * Math.sin(t * 2 + i)), Math.max(0.14, reach * 0.24)); }
    if (world) { // a World Item: a ring of every colour turning around its tip
      const k = Math.max(6, Math.round(10 * q));
      for (let i = 0; i < k; i++) {
        const ang = (i / k) * TAU + t * 1.6, p = at(0.92, W * 2.4, ang);
        HUE.setHSL((i / k + t * 0.2) % 1, 0.95, 0.6); HUE_RGB[0] = HUE.r; HUE_RGB[1] = HUE.g; HUE_RGB[2] = HUE.b;
        Sm.put(p.x, p.y, p.z, HUE_RGB, 0.85, 0.03); G.put(p.x, p.y, p.z, HUE_RGB, 0.9, 0.05);
      }
    }
    const m = Math.max(3, Math.round((world ? 16 : 6) * q));
    for (let i = 0; i < m; i++) {
      const s = idx * 97 + i, u = fr(s, 1), ang = fr(s, 2) * TAU + t * 0.8, r = W * (0.9 + 0.6 * fr(s, 3)), p = at(u, r, ang);
      let c = row.col;
      if (world) { HUE.setHSL((fr(s, 4) + t * 0.15) % 1, 0.9, 0.65); HUE_RGB[0] = HUE.r; HUE_RGB[1] = HUE.g; HUE_RGB[2] = HUE.b; c = HUE_RGB; }
      const a = 0.6 + 0.4 * Math.sin(t * 4 + i * 1.7);
      Sm.put(p.x, p.y, p.z, c, a * 0.8, 0.028); G.put(p.x, p.y, p.z, c, a, 0.045);
    }
  }
  if (!nf) return;
  // a thin sheen of each affinity's colour hugging the edge (fire licks along it in tongues), in turn along the blade
  const sheen = Math.max(4, Math.round(9 * q));
  for (let i = 0; i < sheen; i++) {
    const K = WEAPON_FX[fx[i % nf]];
    if (!K) continue;
    const u = (i + 0.5) / sheen, wob = Math.sin(t * (K.flick ? 9 : 2.5) + i * 1.9), up = K.flick ? 0.03 * (0.5 + 0.5 * wob) : 0;
    const p = at(u, W * 0.55, (i & 1 ? 0 : Math.PI) + 0.3 * wob); p.y += up;
    G.put(p.x, p.y, p.z, rgb(K.flick ? K.col[1] : K.col[0]), (K.flick ? 0.42 : 0.24) * (0.75 + 0.25 * wob), K.flick ? 0.075 : 0.06);
  }
  // the affinities, their particles interleaved
  const total = Math.round((22 + 8 * nf) * q * (legend ? 1.3 : 1));
  for (let i = 0; i < total; i++) {
    const K = WEAPON_FX[fx[i % nf]];
    if (!K) continue;
    const s = idx * 131 + i, c0 = rgb(K.col[0]), c1 = rgb(K.col[1]), u0 = fr(s, 5), ang0 = fr(s, 6) * TAU, size = K.size * 1.5;
    const ph = (fr(s, 7) + t * (K.speed || 1) * (0.7 + 0.6 * fr(s, 8))) % 1;
    let p, b = 1, c = c0, sz = size;
    switch (K.style) {
      case 'rise': { // embers and motes rising off the edge
        p = at(u0, W * (0.8 + 0.5 * fr(s, 9)), ang0); p.y += ph * 0.22; p.x += Math.sin(t * 3 + i) * 0.015 * ph;
        b = Math.sin(ph * Math.PI); c = mix(c0, c1, ph); sz = size * (1 - 0.5 * ph); break;
      }
      case 'fall': { // frost or leaves drifting down from it
        p = at(u0, W * (0.8 + 0.6 * fr(s, 9)), ang0); p.y -= ph * 0.2;
        if (K.sway) { p.x += Math.sin(t * 2 + i) * 0.04 * ph; p.z += Math.cos(t * 1.7 + i) * 0.04 * ph; }
        b = Math.sin(ph * Math.PI); c = mix(c0, c1, fr(s, 10)); break;
      }
      case 'drip': { // drops gathering at the edge and falling
        const hang = ph < 0.4, f = hang ? 0 : (ph - 0.4) / 0.6;
        p = at(u0, W * 0.7, ang0); p.y -= f * f * 0.35;
        b = hang ? 0.4 + ph * 1.5 : 1 - f; c = hang ? c0 : c1; sz = size * (hang ? 0.7 + ph : 1); break;
      }
      case 'crackle': { // arcs jumping along the edge
        const step = Math.floor(t * 12 + fr(s, 11) * 12), j = s * 7 + step * 13;
        const u = fr(j, 12), r = W * (0.6 + 0.9 * fr(j, 13)), ang = fr(j, 14) * TAU;
        b = fr(j, 15) < 0.65 ? 1 : 0; c = fr(j, 16) < 0.5 ? c0 : c1;
        if (b && i % 3 === 0) for (let k = 1; k <= 3; k++) { // a little forked arc running on from the spark
          const q2 = at(u + k * 0.035, r + (fr(j, 20 + k) - 0.5) * W * 1.4, ang + (fr(j, 30 + k) - 0.5) * 0.9);
          Sm.put(q2.x, q2.y, q2.z, c1, 0.8, size * 0.45); G.put(q2.x, q2.y, q2.z, c0, 0.9, size * 0.7);
        }
        p = at(u, r, ang); break;
      }
      case 'smoke': { // dark wisps off it, with a few sparks
        p = at(u0, W * (0.7 + 0.4 * fr(s, 9)), ang0); p.y += ph * 0.18;
        if (i % 3) { Sm.put(p.x, p.y, p.z, rgb(K.smoke), Math.sin(ph * Math.PI) * 0.45, 0.07 + 0.06 * ph); continue; }
        b = Math.sin(ph * Math.PI); c = mix(c0, c1, ph); break;
      }
      case 'spiral': { // pale wisps winding up around it
        p = at((u0 + ph * 0.5) % 1, W * 1.2, ang0 + t * 2.5); p.y += ph * 0.08; b = Math.sin(ph * Math.PI); c = mix(c0, c1, ph); break;
      }
      case 'orbit': { // motes circling the blade
        p = at(u0, W * 1.3, ang0 + t * (K.speed || 1) * 2); b = 0.6 + 0.4 * Math.sin(t * 5 + i * 2.1); c = i & 1 ? c0 : c1; break;
      }
      case 'pulse': { // rings of sound spreading out from it
        p = at(u0, W * (0.6 + 2.2 * ph), ang0); b = 1 - ph; c = mix(c0, c1, ph); break;
      }
      case 'spray': { // droplets thrown off in little arcs
        p = at(u0, W * (0.8 + 1.6 * ph), ang0); p.y += Math.sin(ph * Math.PI) * 0.06 - ph * 0.05; b = 1 - ph; c = mix(c0, c1, ph); break;
      }
      case 'glint': { // a bright glint running up the edge now and then, and a few sparkles
        if (i % 4 === 0) { const g = (t * 0.45 + fr(idx, 17)) % 1.6; if (g > 1) continue; p = at(g, W * 0.5, 0); b = Math.sin(g * Math.PI); sz = size; }
        else { p = at(u0, W * 0.9, ang0); b = Math.max(0, Math.sin(t * 3 + i * 2.3)) ** 4; sz = size * 0.5; }
        break;
      }
      case 'star': { // twinkling four-pointed stars
        p = at(u0, W * (1 + 0.8 * fr(s, 9)), ang0 + t * 0.3); b = Math.max(0, Math.sin(t * 2.2 + i * 1.9)); const d = 0.018;
        G.put(p.x + d, p.y, p.z, c1, b * 0.7, size * 0.5); G.put(p.x - d, p.y, p.z, c1, b * 0.7, size * 0.5); G.put(p.x, p.y + d, p.z, c1, b * 0.7, size * 0.5); G.put(p.x, p.y - d, p.z, c1, b * 0.7, size * 0.5);
        break;
      }
      default: p = at(u0, W, ang0);
    }
    if (K.flick) b *= 0.7 + 0.3 * Math.sin(t * 17 + i * 5.3);
    if (K.twinkle) b *= 0.6 + 0.4 * Math.sin(t * 4 + i * 3.1);
    // a solid core of the deeper colour under the light, so the particle still shows against bright ground by day
    Sm.put(p.x, p.y, p.z, K.style === 'star' || K.style === 'glint' ? c : rgb(K.col[1]), Math.min(0.85, b * 0.85), sz * 0.6);
    G.put(p.x, p.y, p.z, c, Math.min(1, b), sz);
  }
}
