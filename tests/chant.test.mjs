// Casting with what is in hand (#440): the weapon takes part in it, nobody aims a gun at the sky for a spell, and the magic
// is on the weapon itself and leaves by its point or its muzzle.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/rpg/arena.js');
const THREE = await import('../vendor/three/three.module.min.js');
const M = await import('../js/render/models.js');
const { kindle, heldOf } = await import('../js/render/kindle.js');
const { EL } = await import('../js/data/spellooks.js');
const { isGun } = await import('../js/data/guns.js');

const person = (weapon, more = {}) => M.humanoid({ race: 'human', sex: 'f', armor: 'leather', armorCol: 0x5a4030, hair: 0x6a3a20, hairStyle: 2, weapon, metal: 'steel', ...more });
// the pose at t seconds of an act that lets go at `rel`
function at(m, type, o, t, dur = 1.1) { M.playAction(m, type, dur, o); const n = 24; for (let i = 0; i < n; i++) M.animate(m, t / n, 'ready', 0); m.updateMatrixWorld(true); return m; }
const X = () => { const live = []; return { live, p() {}, burst() {}, bolt() {}, add(o, life, update, mats = []) { const e = { t: 0, life, update, mats }; live.push(e); return e; }, glow() { const e = { update() {}, mats: [] }; return e; },
  run(dt) { for (const e of [...live]) { e.t += dt; if (e.t >= e.life) { live.splice(live.indexOf(e), 1); for (const q of e.mats) q.dispose?.(); } else e.update(e.t / e.life, dt, e); } } }; };
const forms = () => { const x = X(), did = {}, F = { x }; for (const k of ['circle', 'cut', 'rings', 'shock', 'rise', 'stream', 'gather', 'sparks']) F[k] = () => { did[k] = (did[k] || 0) + 1; }; F.did = did; return F; };
const way = (m) => { const K = kindle(forms(), m, EL.fire, { sec: 0.4, rank: 1, el: 'fire', to: 'at' }); const tip = K.tip(), hand = m.userData.rig.rHand.getWorldPosition(new THREE.Vector3()); K.loose(null, true); return tip.sub(hand).normalize(); };

for (const detailed of [true, false]) test(`${detailed ? 'the detailed people' : 'the plain ones'}: guns stay down out of the sky, blades and heads go at the foe`, () => {
  M.setDetailedPeople(detailed);
  try {
    for (const w of ['gun', 'rifle', 'shotgun', 'hand_cannon', 'pistol', 'revolver']) {
      for (const type of ['cast', 'channel', 'raise', 'cheer']) for (const to of ['at', 'self']) for (const t of [0.2, 0.3, 0.42, 0.6]) {
        const d = way(at(person(w), type, { to, rel: 0.42 }, t));
        assert.ok(d.y < 0.55, `${w} ${type} ${to} at ${t}s points up: ${d.y.toFixed(2)}`);
      }
      assert.ok(way(at(person(w), 'cast', { to: 'at', rel: 0.42 }, 0.36)).z > 0.9, `${w} is levelled at the foe`);
      assert.ok(way(at(person(w), 'cast', { to: 'self', rel: 0.42 }, 0.36)).y < -0.5, `${w} is fired into the ground for himself`);
    }
    for (const w of ['sword', 'dagger', 'katana', 'greatsword', 'spear', 'mace', 'wand']) assert.ok(way(at(person(w), 'cast', { to: 'at', rel: 0.42 }, 0.44)).z > 0.6, `${w} is at the foe as it is let go`);
    assert.ok(way(at(person('staff'), 'cast', { to: 'at', rel: 0.42 }, 0.44)).z > 0.35, 'a staff leans at the foe');
  } finally { M.setDetailedPeople(true); }
});

test('it begins and ends where they stood: nothing jumps', () => {
  const m = person('sword'), q = () => { const R = m.userData.rig; return [R.armR.rotation.x, R.armL.rotation.x, R.torso.rotation.y]; };
  for (let i = 0; i < 40; i++) M.animate(m, 0.03, 'ready', 0);
  let was = q(), worst = 0; M.playAction(m, 'cast', 0.92, { to: 'at', rel: 0.42 });
  for (let i = 0; i < 80; i++) { M.animate(m, 1 / 60, 'ready', 0); const now = q(); worst = Math.max(worst, ...now.map((v, k) => Math.abs(v - was[k]))); was = now; }
  assert.ok(worst < 0.45, 'the most a joint turns in one frame: ' + worst.toFixed(2));
});

test('the light is on the weapon while it gathers, leaves by its end, and nothing of it stays', () => {
  for (const w of ['sword', 'rifle', 'pistol', 'staff', 'bow', 'greataxe', 'spear', 'whip', 'fans', 'lute', 'orb', 'none']) {
    const m = at(person(w), 'cast', { to: 'at', rel: 0.42 }, 0.3), F = forms(), count = () => { let n = 0; m.traverse((o) => { if (o.userData.kindled) n++; }); return n; };
    const K = kindle(F, m, EL.fire, { sec: 0.42, rank: 2, el: 'fire', to: 'at' }), held = heldOf(m).length;
    if (held && w !== 'bow') assert.ok(count() > 0, `${w}: its own shape is lit`);
    const hand = m.userData.rig.rHand.getWorldPosition(new THREE.Vector3()), far = K.tip().distanceTo(hand);
    if (['sword', 'rifle', 'staff', 'greataxe', 'spear'].includes(w)) assert.ok(far > 0.45, `${w}: it goes out at the end, ${far.toFixed(2)} from the fist`);
    for (let i = 0; i < 14; i++) F.x.run(0.03);
    K.loose(new THREE.Vector3(0, 0, 1));
    if (isGun(w)) assert.ok(F.did.rings && F.did.circle, `${w}: a circle at the muzzle, and the blast out of it`);
    if (w === 'sword' || w === 'greataxe') assert.ok(F.did.cut, `${w}: the trail of its swing`);
    for (let i = 0; i < 40; i++) F.x.run(0.03);
    assert.equal(count(), 0, `${w}: put out again`); assert.equal(F.x.live.length, 0);
  }
});

test('Trap Trick and beasts keep their own ways', () => {
  assert.equal(M.chantKind(M.presetModel('trap_trick')), null);
  assert.equal(M.chantKind(M.presetModel('hellsing')), 'gun');
});
