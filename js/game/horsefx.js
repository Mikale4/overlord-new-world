// What a horse leaves behind it in the open (rpg/horses.js trail): the embers of a nightmare, the spray under a water
// horse, the light that streams off the Falling Star, and the dust any horse kicks up at a gallop. Drawn with the
// world's own particles (g.wvfx, render/vfx.js) for your horse (entities.js updateHorse) and other players' (coop.js).
// Half as much of it on Fast graphics, and no dust.
import { VFX } from '../render/vfx.js';
import { profileOf } from '../render/quality.js';
import { waterTop } from './physics.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
// idle, run: particles a second standing and at a gallop. at: 'mane' (over its neck), 'hoof', 'body' or 'tail'.
const TRAIL = {
  ember: [{ at: 'mane', idle: 9, run: 34, col: [0xff7a20, 0xffb040, 0xff4010], size: 0.09, life: 0.9, up: 1.5, spread: 0.5 }, { at: 'hoof', idle: 0, run: 16, col: [0xff5a10, 0xffa030], size: 0.12, life: 0.6, up: 0.5, spread: 0.6 }],
  spray: [{ at: 'mane', idle: 2, run: 5, col: [0x9adcf0, 0xd8f4ff], size: 0.06, life: 0.7, up: 0.2, g: 5, spread: 0.6, glow: false }],
  sun: [{ at: 'mane', idle: 5, run: 22, col: [0xffd860, 0xfff0b0, 0xffb830], size: 0.08, life: 1.1, up: 0.5, spread: 0.7 }],
  spark: [{ at: 'hoof', idle: 0, run: 42, col: [0xffe040, 0xfff8b0, 0xffc020], size: 0.08, life: 0.4, up: 2.4, g: 9, spread: 1.6 }],
  mist: [{ at: 'hoof', idle: 6, run: 24, col: [0x3a444c, 0x4a545c, 0x2e383e], size: 0.2, size1: 0.55, life: 1.4, up: 0.25, spread: 0.7 }],
  storm: [{ at: 'hoof', idle: 0, run: 30, col: [0x9ac8ff, 0xffffff, 0x6aa0ff], size: 0.08, life: 0.35, up: 1.8, g: 5, spread: 1.8 }, { at: 'mane', idle: 4, run: 14, col: [0xbcdcff, 0xffffff], size: 0.06, life: 0.4, up: 0.6, spread: 0.9 }],
  holy: [{ at: 'body', idle: 5, run: 20, col: [0xffffff, 0xffd8f0, 0xd8f0ff], size: 0.08, life: 1.1, up: 0.5, spread: 0.7 }],
  rune: [{ at: 'hoof', idle: 0, run: 32, col: [0xff8a30, 0xffd080, 0x60e0ff], size: 0.08, life: 0.45, up: 1.6, g: 8, spread: 1.3 }],
  feather: [{ at: 'body', idle: 0, run: 3, col: [0xffffff, 0xeef2fa], size: 0.12, size1: 0.1, life: 1.8, up: 0.3, g: 0.5, spread: 0.8, glow: false }],
  star: [{ at: 'tail', idle: 6, run: 70, col: [0xcfe0ff, 0x8ab0ff, 0xc8a0ff, 0xffffff], size: 0.07, life: 1.7, up: 0.15, spread: 0.35 }, { at: 'hoof', idle: 0, run: 20, col: [0x90b8ff, 0xffffff], size: 0.09, life: 0.8, up: 0.6, spread: 0.7 }],
};
const DUST = { at: 'hoof', idle: 0, run: 12, col: [0x9a8a70, 0x7a6a58, 0xb0a088], size: 0.12, size1: 0.22, life: 0.6, up: 0.9, g: 2, spread: 0.7, glow: false };
const SPLASH = { at: 'hoof', idle: 0, run: 46, col: [0xbfe8f8, 0xffffff, 0x7ac0dc], size: 0.1, life: 0.55, up: 2.6, g: 9, spread: 1.4, glow: false };

const PLACE = { mane: [0.5, 1.9], hoof: [0, 0.08], body: [0, 1.2], tail: [-1.1, 1.3] }; // [forward, up] from under its middle

// kind: HORSES[…].trail or undefined. p: where it stands; yaw; spd: how fast it goes (m/s).
export function horseTrail(g, kind, p, yaw, spd, dt) {
  const fine = !!profileOf(g.settings).fx, list = [...(TRAIL[kind] || [])];
  if (spd > 10) {
    const top = waterTop(g.world, p.x, p.y, p.z), wet = top != null && p.y < top + 0.1;
    if (wet) list.push(SPLASH); else if (fine && !TRAIL[kind]) list.push(DUST);
  }
  if (!list.length || !g.r?.scene) return;
  const fx = (g.wvfx ||= new VFX(g.r.scene)), s = Math.sin(yaw), c = Math.cos(yaw), k = Math.min(1, spd / 12) * (fine ? 1 : 0.5);
  for (const T of list) {
    const want = (T.idle * (fine ? 1 : 0.5) + (T.run - T.idle) * k) * dt, n = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0), [f, u] = PLACE[T.at];
    for (let i = 0; i < n; i++) {
      const ff = f + rnd(-0.9, 0.9) * (T.at === 'mane' || T.at === 'tail' ? 0.35 : 1), side = rnd(-0.35, 0.35), back = Math.random() * spd * dt; // (spread along the way it came this frame, not in clumps)
      fx.p({ x: p.x + s * (ff - back) + c * side, y: p.y + u + rnd(-0.1, 0.2), z: p.z + c * (ff - back) - s * side,
        vx: rnd(-1, 1) * T.spread, vy: rnd(0.4, 1) * T.up, vz: rnd(-1, 1) * T.spread, g: T.g || 0, drag: 1.2, life: T.life * rnd(0.6, 1), size: T.size * rnd(0.7, 1.4), size1: T.size1 ?? 0, col: pick(T.col), glow: T.glow });
    }
  }
}
