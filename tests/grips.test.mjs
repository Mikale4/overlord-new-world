// Everyone holds what they carry the right way round: staffs stand on the floor and bows upright, spears are levelled
// at the foe, long two-handers ride on the shoulder at rest and take both hands in a fight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import { humanoid, animate, playAction, presetModel, attackAnim } from '../js/render/models.js';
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

// a staff is built standing (along its own y) and mounted lying through the fist: which way its head points
const staffUp = (R) => axis(R.rWeapon, 0, 1, 0);
// the ends of its shaft in the world, and where the fist closes on it
function shaft(R) {
  const box = new THREE.Box3();
  R.rWeapon.traverse((o) => { if (o.geometry) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } });
  return new THREE.Line3(at(R.rWeapon, 0, box.min.y, 0), at(R.rWeapon, 0, box.max.y, 0));
}
const STAFFS = [['a plain staff', () => pose0({ weapon: 'staff', metal: 'wood' })], ['a robe and a gold staff', () => pose0({ weapon: 'staff', metal: 'gold', armor: 'robe', sex: 'f' })],
  ['a goblin', () => pose0({ race: 'goblin', weapon: 'staff', metal: 'wood', armor: 'robe' })], ['frieren', 'frieren'], ['rudeus', 'rudeus'], ['mare', 'mare'], ['fluder', 'fluder'], ['crusch', 'crusch']];
const pose0 = (o) => humanoid({ race: 'human', armor: 'leather', helm: 'none', ...o });

test('a staff at rest stands on its butt by the foot, in a closed fist, clear of the arm', async () => {
  const { presetModel } = await import('../js/render/models.js');
  for (const [name, make] of STAFFS) for (const state of ['idle', 'walk']) {
    const m = typeof make === 'string' ? presetModel(make, {}) : make(), R = m.userData.rig;
    let low = Infinity, high = -Infinity;
    for (let k = 0; k < 60; k++) {
      animate(m, 0.05, state);
      if (k < 30) continue;
      m.updateMatrixWorld(true);
      const vox = FOLK_S * R.scale, L = shaft(R), cp = new THREE.Vector3(), butt = L.start.y / vox;
      low = Math.min(low, butt); high = Math.max(high, butt);
      assert.ok(staffUp(R).y > (state === 'idle' ? 0.95 : 0.9), `${name} ${state}: upright (${staffUp(R).y.toFixed(2)})`);
      L.closestPointToPoint(at(R.rHand), true, cp);
      assert.ok(cp.distanceTo(at(R.rHand)) < 1.2 * vox, `${name} ${state}: the shaft goes through the fist (${(cp.distanceTo(at(R.rHand)) / vox).toFixed(1)} voxels off)`);
      // the fingers close round it: the shaft runs across the forearm, never up inside it
      assert.ok(Math.abs(staffUp(R).dot(axis(R.foreR, 0, 1, 0))) < 0.7, `${name} ${state}: across the forearm (${staffUp(R).dot(axis(R.foreR, 0, 1, 0)).toFixed(2)})`);
      const sh = at(R.armR); L.closestPointToPoint(sh, true, cp);
      assert.ok(cp.sub(sh).dot(axis(R.body, 0, 0, 1)) / vox > 3, `${name} ${state}: passes in front of the shoulder`);
    }
    assert.ok(low > -2.5 && high < (state === 'idle' ? 2.5 : 9), `${name} ${state}: the butt on the floor, lifted a little on a stride (${low.toFixed(1)} to ${high.toFixed(1)})`);
  }
});

test('a staff in a fight: both hands on it, its head toward the foe, and brought down in front for a blow', async () => {
  const { presetModel, attackAnim } = await import('../js/render/models.js');
  for (const [name, make] of STAFFS) for (const [act, p] of [[null, 0], ['cast', 0.5], ['raise', 0.5], ['smash', 0.6], ['smash', 0.45], ['attack', 0.55]]) {
    const m = typeof make === 'string' ? presetModel(make, {}) : make(), R = m.userData.rig;
    for (let k = 0; k < 20; k++) animate(m, 0.05, 'ready');
    if (act) { playAction(m, act, 1); for (let k = 0; k < 20; k++) animate(m, p / 20, 'ready'); }
    m.updateMatrixWorld(true);
    const d = staffUp(R), fwd = d.dot(axis(R.body, 0, 0, 1)), vox = FOLK_S * R.scale, L = shaft(R), cp = new THREE.Vector3(), what = `${name} ${act || 'ready'} ${p}`;
    if (!act || act === 'cast') assert.ok(d.y > 0.6 && fwd > 0.2, `${what}: up, leaning at the foe (${d.y.toFixed(2)}, ${fwd.toFixed(2)})`);
    else if (act === 'raise') assert.ok(d.y > 0.95, `${what}: held high and straight (${d.y.toFixed(2)})`);
    else if (p > 0.5) assert.ok(fwd > 0.7, `${what}: the head out in front (${fwd.toFixed(2)})`);
    if (act !== 'cast' && act !== 'raise') { L.closestPointToPoint(at(R.lHand), true, cp); const gap = cp.distanceTo(at(R.lHand)) / vox; assert.ok(gap < 3, `${what}: the left fist on it too (${gap.toFixed(1)} voxels off)`); }
    if (act === 'smash' && p < 0.5) { // raised: past the head, not through it
      const hd = new THREE.Box3().setFromObject(R.head).getCenter(new THREE.Vector3()); L.closestPointToPoint(hd, true, cp);
      assert.ok(cp.distanceTo(hd) / vox > 4.4, `${what}: clear of the head (${(cp.distanceTo(hd) / vox).toFixed(1)} voxels from its middle)`);
    }
    assert.equal(attackAnim(m), 'smash');
  }
});

test('a wand points at the foe in a fight, and levels as it casts', () => {
  for (const [act, lo, hi] of [[null, 0.1, 0.6], ['cast', -0.1, 0.35]]) {
    const R = pose('wand', 'ready', act).userData.rig, d = axis(R.rHand, 0, 0, 1);
    assert.ok(d.z > 0.75 && d.y > lo && d.y < hi, `${act || 'ready'}: ${d.y.toFixed(2)} up, ${d.z.toFixed(2)} forward`);
  }
});

// An axe is held with its edge toward what it falls on: below the haft (-y in the hand), as a katana's is. Drawn on
// top of the haft, as they once were, the back of the head came down first.
test('every axe is held edge down, the legends too', async () => {
  const { ITEMS } = await import('../js/data/items.js'), { SIGNATURE } = await import('../js/render/signature.js');
  const seen = new Set();
  for (const [id, it] of Object.entries(ITEMS)) {
    const v = it.vis; if (!['axe', 'greataxe', 'halberd'].includes(v?.weapon)) continue;
    const key = SIGNATURE[id] ? id : v.weapon + (v.metal === 'bardiche' ? v.metal : ''); if (seen.has(key)) continue; seen.add(key);
    const w = pose0({ weapon: v.weapon, metal: v.metal, ...(SIGNATURE[id] ? { sig: id } : {}) }).userData.rig.rWeapon;
    let lo = 0, hi = 0, top = -Infinity;
    w.traverse((o) => { const P = o.geometry?.attributes.position; if (!P) return; for (let i = 0; i < P.count; i++) top = Math.max(top, P.getZ(i)); });
    w.traverse((o) => { const P = o.geometry?.attributes.position; if (!P) return; for (let i = 0; i < P.count; i++) if (P.getZ(i) > top * 0.35) { lo = Math.min(lo, P.getY(i)); hi = Math.max(hi, P.getY(i)); } });
    assert.ok(-lo >= hi * 0.95, `${key}: the edge below (${(-lo / FOLK_S).toFixed(0)} down, ${(hi / FOLK_S).toFixed(0)} up)`);
  }
  assert.ok(seen.size > 14, `${seen.size} looked at`);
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

// #418: blades in a thrust and a parry, shields toward the foe, and the three who carry a blade in the story
const mid = (id, act, p = 0.5, state = 'ready') => {
  const m = typeof id === 'string' ? presetModel(id, { battle: true }) : humanoid({ race: 'human', armor: 'leather', helm: 'none', metal: 'steel', ...id });
  for (let k = 0; k < 40; k++) animate(m, 0.05, state);
  if (act) { playAction(m, act, 1); for (let k = 0; k < 40; k++) animate(m, p / 40, state); }
  m.updateMatrixWorld(true);
  return m;
};
const inBody = (R, v) => v.applyQuaternion(R.body.getWorldQuaternion(new THREE.Quaternion()).invert());
const blade = (R, hand = R.rHand) => inBody(R, axis(hand, 0, 0, 1));

test('every blade goes in point first on a thrust, and is laid across the front to parry', () => {
  const who = [['sword', { weapon: 'sword' }], ['katana', { weapon: 'katana' }], ['greatsword', { weapon: 'greatsword' }], ['rapier', { weapon: 'rapier' }], ['dagger', { weapon: 'dagger' }], ['brain', 'brain'], ['ainz_warrior', 'ainz_warrior'], ['momon', 'momon']];
  for (const [n, w] of who) {
    const T = mid(w, 'thrust').userData.rig, d = blade(T);
    assert.ok(d.z > 0.95, `${n}: the point leads the thrust (${d.z.toFixed(2)})`);
    if (n === 'ainz_warrior') continue; // (he parries with the shield)
    const P = mid(w, 'block').userData.rig, b = blade(P), off = P.mirror ? 1 : -1;
    assert.ok(b.y > 0.6 && b.x * off > 0.3, `${n}: up and across the front to parry (${b.x.toFixed(2)}, ${b.y.toFixed(2)})`);
  }
});

test('two hands stay on a two-handed blade when it thrusts and when it parries', () => {
  for (const w of ['katana', 'greatsword', 'brain']) for (const act of ['thrust', 'block']) {
    const R = mid(w === 'brain' ? w : { weapon: w }, act).userData.rig, vox = FOLK_S * R.scale;
    const grip = new THREE.Line3(at(R.rHand, 0, 0, -12 * FOLK_S), at(R.rHand)), cp = new THREE.Vector3();
    grip.closestPointToPoint(at(R.lHand), true, cp);
    assert.ok(cp.distanceTo(at(R.lHand)) < 2.5 * vox, `${w} ${act}: the left hand is on the hilt (${(cp.distanceTo(at(R.lHand)) / vox).toFixed(1)} voxels off)`);
  }
});

test('a shield hangs at the side at rest, and its face is to the foe in a fight', () => {
  for (const w of [{ weapon: 'sword', shield: true }, { weapon: 'mace', shield: 'tower' }, 'ainz_warrior', 'nazami']) {
    const n = typeof w === 'string' ? w : w.weapon;
    // (its outer face is the outside of the arm: +x on the detailed people's left, -x on the classic body's)
    const face = (R) => inBody(R, axis(R.lHand, R.mirror ? 1 : -1, 0, 0));
    const rest = mid(w, null, 0, 'idle').userData.rig;
    assert.ok(Math.abs(face(rest).x) > 0.9, `${n}: at the side at rest`);
    for (const act of [null, 'block', 'smash']) {
      const R = mid(w, act, 0.42).userData.rig, up = inBody(R, axis(R.lHand, 0, 1, 0));
      assert.ok(face(R).z > 0.85 && up.y > 0.9, `${n} ${act}: turned to the foe, upright (${face(R).z.toFixed(2)}, ${up.y.toFixed(2)})`);
      assert.ok(at(R.lHand).y > at(R.hips).y, `${n} ${act}: held up`);
    }
  }
});

test('Ainz without his magic: a slim straight sword, point down at rest and up at the foe in a fight', () => {
  const rest = mid('ainz_warrior', null, 0, 'idle').userData.rig, w = rest.rHand.children[0];
  w.geometry.computeBoundingBox();
  const s = w.geometry.boundingBox.getSize(new THREE.Vector3());
  let wide = 0; // (the blade alone, past the guard)
  const P = w.geometry.attributes.position, z0 = s.z * 0.35;
  for (let i = 0; i < P.count; i++) if (P.getZ(i) > z0) wide = Math.max(wide, Math.abs(P.getY(i)) * 2);
  assert.ok(s.z / wide > 11, `long for its width (${(s.z / wide).toFixed(1)})`);
  assert.ok(blade(rest).y < -0.6 && blade(rest).z > 0.2, 'point down and forward at rest');
  assert.ok(at(w, 0, 0, w.geometry.boundingBox.max.z).y > -0.02, 'and clear of the floor');
  const up = blade(mid('ainz_warrior').userData.rig);
  assert.ok(up.y > 0.4 && up.z > 0.4, 'up at the foe in a fight');
  assert.ok(rest.foreR && rest.shinL, 'his elbows and knees bend');
});

test('Momon wears his two blades on his back and Brain his katana at the hip until there is a fight', () => {
  for (const id of ['momon', 'brain']) {
    for (const [state, away] of [['idle', true], ['walk', true], ['ready', false], ['idle', true]]) {
      const m = presetModel(id, {});
      for (let k = 0; k < 3; k++) animate(m, 0.05, state);
      const { swords, brain } = m.userData;
      const on = swords ? swords.travel : [brain.grip], off = swords ? swords.combat : [brain.sword];
      assert.ok(on.length && off.length, `${id}: something to wear and something to draw`);
      for (const w of on) assert.equal(w.visible, away, `${id} ${state}: worn`);
      for (const h of off) assert.equal(h.visible, !away, `${id} ${state}: in the hand`);
    }
  }
});

// #419: the redrawn story figures (tailor.js) hold, strike and stand like everyone else
const CAST = ['yuri', 'lupusregina', 'shizu', 'solution', 'narberal', 'entoma', 'nabe', 'sebas', 'momon', 'ainz_warrior', 'brain', 'climb', 'gazef', 'nfirea', 'clementine', 'khajit', 'peter', 'lukrut', 'dyne', 'ninya', 'lakyus', 'gagaran', 'evileye', 'tia', 'tina', 'hekkeran', 'imina', 'roberdyck', 'arche'];
test('every redrawn figure is right-handed, with elbows and knees that bend', () => {
  for (const id of CAST) {
    const m = presetModel(id, { battle: true }), R = m.userData.rig;
    m.updateMatrixWorld(true);
    assert.ok(R.mirror && R.foreL && R.foreR && R.shinL && R.shinR, id);
    assert.ok(m.worldToLocal(at(R.rHand)).x < 0 && m.worldToLocal(at(R.lHand)).x > 0, `${id}: the weapon hand is the right one`);
  }
});

const lowest = (o) => {
  const b = new THREE.Box3(); o.updateWorldMatrix(true, true);
  o.traverse((c) => { if (c.isMesh && c.visible) b.expandByObject(c, true); });
  return b.min.y;
};
test('nobody stands with a foot in the floor or in the air, at rest or in a fight', () => {
  for (const id of CAST) for (const act of [null, 'slash', 'block', 'thrust', 'hit']) {
    const m = act === 'hit' ? mid(id, null, 0, 'hit') : mid(id, act, 0.45), R = m.userData.rig;
    const L = lowest(R.shinL), Q = lowest(R.shinR);
    assert.ok(Math.min(L, Q) > -0.025 && Math.min(L, Q) < 0.03, `${id} ${act}: on the floor (${(L * 100).toFixed(1)}, ${(Q * 100).toFixed(1)} cm)`);
    assert.ok(Math.max(L, Q) < 0.06, `${id} ${act}: both of them (${(L * 100).toFixed(1)}, ${(Q * 100).toFixed(1)} cm)`);
  }
});

test('a staff at rest stands out at the side, clear of the face', () => {
  for (const id of ['khajit', 'lupusregina', 'ninya', 'dyne']) {
    const m = mid(id, null, 0, 'idle'), R = m.userData.rig;
    const hand = m.worldToLocal(at(R.rHand)), pole = axis(R.rHand, 0, 0, 1);
    assert.ok(pole.y > 0.95, `${id}: upright (${pole.y.toFixed(2)})`);
    assert.ok(hand.x < -0.24, `${id}: out at the side (${hand.x.toFixed(2)})`);
  }
});

test('the weapon of someone who has fallen lies along the ground', () => {
  for (const id of ['climb', 'gazef', 'clementine', 'khajit', 'momon', 'peter']) {
    const m = presetModel(id, { battle: true });
    for (let k = 0; k < 60; k++) animate(m, 0.05, 'dead');
    m.updateMatrixWorld(true);
    assert.ok(Math.abs(axis(m.userData.rig.rHand, 0, 0, 1).y) < 0.45, `${id}: flat (${axis(m.userData.rig.rHand, 0, 0, 1).y.toFixed(2)})`);
  }
});

test('a long skirt goes over the lap of someone sitting down, and hangs again when they stand', () => {
  for (const id of ['yuri', 'solution_dress', 'narberal', 'khajit', 'renner', 'fluder']) {
    const m = presetModel(id, {}), R = m.userData.rig, cloth = [];
    R.skirt.traverse((c) => { if (c.isMesh) cloth.push(c); });
    const hang = cloth.map((c) => c.geometry), out = (o) => { m.updateMatrixWorld(true); const b = new THREE.Box3(); o.traverse((c) => { if (c.isMesh) b.expandByObject(c, true); }); return b.max.z; };
    for (let k = 0; k < 20; k++) animate(m, 0.05, 'sit');
    const knees = R.shinL.children.filter((c) => c.isMesh).length ? at(R.shinL).z : 0;
    assert.ok(out(R.skirt) > knees + 0.05, `${id}: the cloth reaches past the knees (${out(R.skirt).toFixed(2)}, ${knees.toFixed(2)})`);
    animate(m, 0.05, 'idle');
    cloth.forEach((c, i) => assert.equal(c.geometry, hang[i], `${id}: as it was`));
  }
});

test('a long cloak lies along the floor behind someone sitting, never through it', () => {
  for (const id of ['arche', 'ninya']) {
    const m = presetModel(id, {}), R = m.userData.rig, hang = R.trail.geometry;
    const low = (o) => { m.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true).min.y; };
    for (let k = 0; k < 30; k++) animate(m, 0.05, 'sit');
    assert.notEqual(R.trail.geometry, hang);
    assert.ok(low(R.trail) > low(R.shinL) - 0.08, `${id}: ${low(R.trail).toFixed(2)} against the feet at ${low(R.shinL).toFixed(2)}`);
    animate(m, 0.05, 'idle');
    assert.equal(R.trail.geometry, hang, `${id}: as it was`);
  }
});

test('Clementine fights with both daggers, and Nabe casts instead of punching', () => {
  const C = mid('clementine').userData.rig;
  assert.ok(C.twin && C.rHand.children.length && C.lHand.children.length);
  assert.equal(attackAnim(presetModel('nabe', { battle: true })), 'cast');
});
