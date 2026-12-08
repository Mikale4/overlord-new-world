// Everyone holds what they carry the right way round: staffs and bows stay upright, spears are levelled
// at the foe, long two-handers ride on the shoulder at rest and take both hands in a fight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import { humanoid, animate, playAction } from '../js/render/models.js';
import { FOLK_S } from '../js/render/folk.js';

// Pose a model: state, optionally mid-way through an action, then read the world matrices.
function pose(weapon, state, act, p = 0.5, extra = {}) {
  const m = humanoid({ race: 'human', armor: 'leather', weapon, metal: 'steel', helm: 'none', ...extra });
  if (act) playAction(m, act, 1);
  for (let k = 0; k < 40; k++) animate(m, act ? p / 40 : 0.05, state);
  m.updateMatrixWorld(true);
  return m;
}
const axis = (obj, x, y, z) => new THREE.Vector3(x, y, z).transformDirection(obj.matrixWorld);
const at = (obj, x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(obj.matrixWorld);

test('a staff stays upright in the fist while walking, at the ready and while casting', () => {
  for (const [state, act] of [['walk'], ['ready'], ['ready', 'cast'], ['ready', 'raise']]) {
    const R = pose('staff', state, act).userData.rig;
    assert.ok(axis(R.rHand, 0, 1, 0).y > 0.9, `${state} ${act || ''}: staff upright (${axis(R.rHand, 0, 1, 0).y.toFixed(2)})`);
  }
});

test('a bow stays upright in the left fist, drawn or not', () => {
  for (const [state, act] of [['idle'], ['ready'], ['ready', 'draw'], ['ready', 'shoot']]) {
    const R = pose('bow', state, act).userData.rig;
    assert.ok(axis(R.lHand, 0, 1, 0).y > 0.9, `${state} ${act || ''}: bow upright (${axis(R.lHand, 0, 1, 0).y.toFixed(2)})`);
  }
});

test('a spear stands upright at rest and is levelled at the foe in a fight', () => {
  const rest = pose('spear', 'idle').userData.rig, ready = pose('spear', 'ready').userData.rig, thrust = pose('spear', 'ready', 'thrust').userData.rig;
  assert.ok(axis(rest.rHand, 0, 0, 1).y > 0.9, 'upright at rest');
  for (const [n, R] of [['ready', ready], ['thrust', thrust]]) {
    const d = axis(R.rHand, 0, 0, 1);
    assert.ok(Math.abs(d.y) < 0.25 && d.z > 0.9, `${n}: levelled forward (${d.y.toFixed(2)}, ${d.z.toFixed(2)})`);
  }
});

// how far (in voxels) the left fist is from the part of the weapon a hand can hold, [g0, g1] along it from the right fist
function gripGap(R, g0, g1) {
  const line = new THREE.Line3(at(R.rHand, 0, 0, g0 * FOLK_S), at(R.rHand, 0, 0, g1 * FOLK_S)), cp = new THREE.Vector3(), L = at(R.lHand);
  line.closestPointToPoint(L, true, cp);
  return cp.distanceTo(L) / (FOLK_S * R.scale);
}
test('long two-handers ride on the shoulder at rest and take both hands in a fight', () => {
  for (const weapon of ['greatsword', 'greataxe', 'flamberge']) {
    const rest = pose(weapon, 'walk').userData.rig;
    const d = axis(rest.rHand, 0, 0, 1);
    assert.ok(d.y > 0.5 && d.z < -0.3, `${weapon}: blade up and back over the shoulder at rest (${d.y.toFixed(2)}, ${d.z.toFixed(2)})`);
  }
  const SEG = { greatsword: [-12, 0], greataxe: [-16, 6], flamberge: [-12, 0], halberd: [-20, 28], spear: [-20, 30] }; // a pole can be held anywhere along the shaft
  for (const [weapon, acts] of [['greatsword', [null, 'attack', 'smash']], ['greataxe', [null, 'smash']], ['flamberge', [null, 'smash']], ['halberd', [null, 'smash']], ['spear', [null, 'thrust']]]) {
    for (const act of acts) for (const p of [0.3, 0.55, 0.8]) {
      const R = pose(weapon, 'ready', act, p).userData.rig;
      const gap = gripGap(R, ...SEG[weapon]);
      assert.ok(gap < 3, `${weapon} ${act || 'ready'} at ${p}: left fist on the grip (${gap.toFixed(1)} voxels off)`);
    }
  }
});

test('a two-hander with a shield keeps the shield hand on the shield; twin blades are each in a hand', () => {
  const R = pose('flamberge', 'ready', null, 0.5, { shield: 'tower' }).userData.rig;
  const grip = at(R.rHand, 0, 0, -7 * FOLK_S), left = at(R.lHand);
  assert.ok(grip.distanceTo(left) / (FOLK_S * R.scale) > 6, 'the shield hand stays out of the grip');
  const T = pose('twin', 'walk').userData.rig;
  for (const h of [T.rHand, T.lHand]) assert.ok(axis(h, 0, 0, 1).y > 0.5, 'both blades shouldered');
});

// A pole at rest: the fist out in front of the shoulder, the shaft standing on its butt by the foot and clear of
// the arm (it used to run up inside the arm from a hand hanging at the side, and through Cocytus's shoulder plate).
test('a spear or halberd at rest stands on the floor in front of the shoulder, clear of the arm', async () => {
  const { presetModel } = await import('../js/render/models.js');
  const cases = [['spear', () => humanoid({ race: 'human', armor: 'leather', weapon: 'spear', metal: 'steel', helm: 'none' })], ['halberd', () => humanoid({ race: 'human', armor: 'chain', weapon: 'halberd', metal: 'steel', helm: 'none' })], ['cocytus', () => presetModel('cocytus', { seed: 'tomb_cocytus' })], ['albedo', () => presetModel('albedo', { seed: 'tomb_albedo' })]];
  for (const [name, make] of cases) for (const state of ['idle', 'walk']) {
    const m = make(), R = m.userData.rig;
    for (let k = 0; k < 60; k++) animate(m, 0.05, state);
    m.updateMatrixWorld(true);
    const w = R.rWeapon, g = w.children[0].geometry;
    g.computeBoundingBox();
    const vox = FOLK_S * R.scale, butt = at(w, 0, 0, g.boundingBox.min.z), up = axis(R.rHand, 0, 0, 1);
    assert.ok(up.y > 0.95, `${name} ${state}: upright (${up.y.toFixed(2)})`);
    if (state === 'idle') assert.ok(Math.abs(butt.y) < 2.5 * vox, `${name}: the butt on the floor (${(butt.y / vox).toFixed(1)} voxels)`);
    // where the shaft passes the shoulder: in front of it, not through it
    const sh = at(R.armR), line = new THREE.Line3(at(w, 0, 0, g.boundingBox.min.z), at(w, 0, 0, g.boundingBox.max.z)), cp = new THREE.Vector3();
    line.closestPointToPoint(sh, true, cp);
    const fwd = axis(R.body, 0, 0, 1), ahead = cp.clone().sub(sh).dot(fwd) / vox;
    assert.ok(ahead > (name === 'cocytus' ? 6 : 3), `${name} ${state}: the shaft passes ${ahead.toFixed(1)} voxels in front of the shoulder`);
  }
});

test('Shalltear carries her parasol open over her shoulder, the canopy above her head', async () => {
  const { presetModel } = await import('../js/render/models.js');
  const m = presetModel('shalltear', { seed: 'tomb_shalltear' }), R = m.userData.rig;
  for (let k = 0; k < 60; k++) animate(m, 0.05, 'idle');
  m.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(R.rWeapon), head = at(R.head);
  assert.ok(box.max.y > head.y + 0.3, `the canopy up over her head (${box.max.y.toFixed(2)} against ${head.y.toFixed(2)})`);
  assert.ok(box.max.x - box.min.x > 0.4, `and open (${(box.max.x - box.min.x).toFixed(2)} wide)`);
});
