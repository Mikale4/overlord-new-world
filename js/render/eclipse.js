// Eclipse Form, seen (#429, rpg/revenant.js 'eclipse'): what is under Hellsing's skin let out for a few turns. His hair
// lifts and streams, his coat fills as if with wind, his hat and shades are gone and his eyes burn, and red and
// black fire goes up off his shoulders; the light near him goes the colour of old blood. The two shapes of him are the model's own (render/
// hellsing.js R.eclipse: `calm` parts and `wild` ones); this turns one into the other and keeps the fire going.
import { setGlow } from './models.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = (L) => L[(Math.random() * L.length) | 0];
const RED = [0xff2a1a, 0xc8101a, 0xff6a3a], BLACK = [0x14060a, 0x2a0810, 0x0a0408];

export function setEclipse(model, on) {
  const u = model.userData, E = u.rig?.eclipse;
  if (E) { for (const m of E.calm) m.visible = !on; for (const m of E.wild) m.visible = on; }
  u.eclipse = !!on;
  if (on) setGlow(model, 0.02, 0.0008, 0.0016); else setGlow(model, 0, 0, 0);
}
// the moment of it: everything drawn in, and then out
export function eclipseBurst(vfx, model, on) {
  const p = model.position.clone(), h = model.userData.height || 1.8, chest = p.clone().setY(p.y + h * 0.55);
  if (on) {
    vfx.disc?.(p, 2.4, 0x1a0408, 1.4, { a: 0.85, fadeIn: true });
    vfx.ring(p, 0.3, 3.4, 0xff2a1a, 0.7, { a: 0.95 }); vfx.ring(p, 0.2, 2.2, 0x8a0a14, 0.95, { a: 0.8 });
    vfx.pillar(p, 0.9, h * 2.6, 0xc8101a, 0.9, { a: 0.7 });
    vfx.glow(chest, h * 2.2, 0xff2a1a, 0.6, { size1: h * 3, a: 0.9 });
    vfx.burst(chest, 70, { col: RED, speed: 5, up: 2.2, g: -0.6, drag: 2, life: 1.1, size: 0.13, size1: 0.02 });
    vfx.burst(chest, 60, { col: BLACK, glow: false, speed: 3.4, up: 2.4, g: -0.8, drag: 1.4, life: 1.2, size: 0.1, size1: 0.03 });
  } else {
    vfx.burst(chest, 34, { col: BLACK, glow: false, speed: 1.6, up: -0.4, g: 1.4, drag: 1.4, life: 1.1, size: 0.09, size1: 0.03 });
    vfx.ring(p, 1.8, 0.2, 0x8a0a14, 0.6, { a: 0.7 });
  }
}
// each frame while it lasts
export function stepEclipse(vfx, model, dt, t) {
  const u = model.userData, R = u.rig, h = u.height || 1.8, p = model.position;
  if (R?.eclipse?.stream) R.eclipse.stream.forEach((m, i) => { m.rotation.x = m.userData.rx0 + Math.sin(t * 5.2 + i * 1.3) * 0.07; m.rotation.y = (m.userData.ry0 || 0) + Math.sin(t * 3.7 + i) * 0.09; });
  const F = R?.eclipse?.flames; if (F) F.scale.y = F.userData.sy0 * (1 + 0.07 * Math.sin(t * 11) + 0.04 * Math.sin(t * 17.3)); // it is fire: never still
  u.eclAcc = (u.eclAcc || 0) + dt;
  while (u.eclAcc > 0.022) {
    u.eclAcc -= 0.022;
    const a = Math.random() * 6.283, r = rnd(0.25, 0.62), black = Math.random() < 0.42;
    vfx.p({ x: p.x + Math.sin(a) * r, y: p.y + rnd(0.02, h * 0.7), z: p.z + Math.cos(a) * r, vx: Math.cos(a) * 0.7, vy: rnd(1.1, 2.6), vz: -Math.sin(a) * 0.7, g: -0.8, drag: 0.9,
      life: rnd(0.4, 0.85), size: black ? rnd(0.06, 0.11) : rnd(0.05, 0.12), size1: 0.01, col: pick(black ? BLACK : RED), glow: !black });
  }
}
