// Settings → Colours (render/vox.js LOOK): Vivid, the default, shades every model the way Trap Trick does (face shade,
// occlusion and jitter scale the painted colour, then it is made linear) and lights them half again as brightly;
// Legacy colours keeps this game's earlier look exactly (the scale on the linear colour, the old light).
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const THREE = await import('../vendor/three/three.module.min.js');
const { VX, LOOK, toLin } = await import('../js/render/vox.js');
const M = await import('../js/render/models.js');
const { DEFAULT_SETTINGS } = await import('../js/game/game.js');

const srgbToLin = (x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
// a lone voxel: its six faces, each with its own shade (no occlusion, no jitter)
const cube = (c) => { const g = new VX.Grid(); g.jit = 0; g.set(0, 0, 0, c); return VX.meshGrid(g, 1, {}).lit.attributes.color.array; };

test('Vivid is the default; Legacy colours is the earlier look', () => {
  assert.equal(DEFAULT_SETTINGS.colours, 'vivid');
  assert.equal(LOOK.vivid, true);
});

test('vivid shades the painted colour; legacy shades the linear one', () => {
  const c = 0x7a9ac8, r = 0x7a / 255;
  const v = cube(c);
  const shades = [0.86, 0.86, 1.0, 0.64, 0.95, 0.8]; // vox.js FACES, in order
  for (let f = 0; f < 6; f++) assert.ok(Math.abs(v[f * 12] - srgbToLin(r * shades[f])) < 2e-3, 'face ' + f);
  assert.ok(M.setVividColours(false), 'switching reports a change');
  try {
    const l = cube(c);
    for (let f = 0; f < 6; f++) assert.ok(Math.abs(l[f * 12] - srgbToLin(r) * shades[f]) < 1e-4, 'legacy face ' + f);
    // a shaded face is darker in vivid than in legacy (deeper shadows, as painted), a fully lit one the same
    assert.ok(v[3 * 12] < l[3 * 12] - 0.02);
    assert.ok(Math.abs(v[2 * 12] - l[2 * 12]) < 2e-3);
  } finally { M.setVividColours(true); }
  assert.equal(M.setVividColours(true), false, 'no change, nothing rebuilt');
  assert.equal(toLin(1.2), 1); assert.equal(toLin(-0.1), 0);
});

test('switching forgets the cached meshes, so models rebuilt use the new shading', () => {
  const col = (m) => { let a = null; m.traverse((o) => { if (!a && o.isMesh && o.geometry.attributes.color) a = o.geometry.attributes.color.array; }); return a; };
  const look = M.randomLook('colours_test', 'human', { sex: 'f' });
  const a = col(M.humanoid(look)), a2 = col(M.humanoid(look));
  assert.equal(a, a2, 'cached: the same geometry');
  M.setVividColours(false);
  try { const b = col(M.humanoid(look)); assert.notEqual(a, b); assert.notDeepEqual([...a.slice(0, 30)], [...b.slice(0, 30)]); }
  finally { M.setVividColours(true); }
  // the classic blocky body follows the setting too
  const k = (on) => { M.setDetailedPeople(false); try { M.setVividColours(on); return col(M.humanoid(look)); } finally { M.setDetailedPeople(true); M.setVividColours(true); } };
  assert.notDeepEqual([...k(true).slice(0, 60)], [...k(false).slice(0, 60)]);
});
