// The detailed models build for every animal and a spread of people, with the joints models.js animates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import { buildBeast, BEASTS } from '../js/render/beasts.js';
import { buildFolk, rigFolk } from '../js/render/folk.js';
import { buildHorror } from '../js/render/horror.js';

const tris = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh && m.geometry.index) n += m.geometry.index.count / 3; }); return n; };
const GRAND = (type, v) => type === 'platinum_dragon' || type === 'sebas_dragon' || (type === 'frost_dragon' && v % 3 === 0); // (three frost dragon variants: 0, and 3 which wraps to 0, is the lord)

test('every animal and colour variant builds a quad rig with knees, a head and a tail', () => {
  for (const type of BEASTS) for (let v = 0; v < 4; v++) {
    const B = buildBeast(type, { variant: v }, new THREE.MeshLambertMaterial({ vertexColors: true }));
    assert.ok(B, type);
    const R = B.rig;
    assert.equal(R.kind, 'quad');
    assert.equal(R.legs.length, 4); assert.equal(R.shins.length, 4);
    for (const j of [...R.legs, ...R.shins, R.head, R.torso, R.tail]) assert.ok(j && j.isObject3D, type + ' joint');
    // a roach is as long as your arm, and low; Kyouhukou stands about 30 cm tall (the story's)
    if (type === 'roach_king') assert.ok(B.height > 0.3 && B.height < 0.6, type + ' height ' + B.height);
    else if (type === 'skeletal_dragon') assert.ok(B.height > 3 && B.height < 6, type + ' height ' + B.height); // a dragon's bones tower over a man
    else if (type === 'house_tortoise') assert.ok(B.height > 4 && B.height < 5.5, type + ' height ' + B.height); // Grandfather Underhouse, with the first house on his back and its smoke
    else if (type === 'shadow_deer' || type === 'shadow_elephant') assert.ok(B.height > 3 && B.height < 3.8, type + ' height ' + B.height); // out of Sukuna's shadow: a deer to the tips of its antlers, an elephant to the top of its head
    // the greater dragons (render/beasts.js grandDragon: the frost dragons' lord, variant 0, and the Platinum Dragon Lord)
    // are far bigger than the rest, and allowed more triangles: there are only ever one or two of them about
    else if (GRAND(type, v)) assert.ok(B.height > 3 && B.height < 7.5, type + ' height ' + B.height);
    else assert.ok(B.height > (type === 'roach' ? 0.15 : 0.5) && B.height < 3.2, type + ' height ' + B.height);
    const n = tris(B.body);
    assert.ok(n > (type === 'roach_king' ? 800 : 2000) && n < (GRAND(type, v) || type === 'house_tortoise' ? 65000 : 40000), type + ' triangles ' + n); // Kyouhukou is a foot tall
  }
  // the knees hang under the hips: each shin joint sits below its leg joint
  const W = buildBeast('wolf', { variant: 0 }, new THREE.MeshLambertMaterial());
  W.body.updateMatrixWorld(true);
  const y = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).y;
  W.rig.legs.forEach((l, i) => assert.ok(y(W.rig.shins[i]) < y(l)));
});

test('an unknown animal gives no model (the caller falls back to the blocky one)', () => {
  assert.equal(buildBeast('dragon', {}, new THREE.MeshLambertMaterial()), null);
});

test('people of several races, armours and weapons rig with hands and a weapon', () => {
  const cases = [
    [{ race: 'human', sex: 'm', armor: 'plate', helm: 'greathelm', weapon: 'greatsword', metal: 'steel', cape: 0x8a1a1a }, {}],
    [{ race: 'elf', sex: 'f', armor: 'robe', helm: 'hood', weapon: 'staff' }, {}],
    [{ race: 'skeleton', sex: 'm', armor: 'chain', helm: 'none', weapon: 'mace', shield: true }, { bones: true, noHair: true, eyes: 0xff4030 }],
    [{ race: 'angel', sex: 'f', armor: 'priest', helm: 'none', weapon: 'holy' }, { wings: 0xf4f0e8, halo: true }],
  ];
  for (const [sp, R] of cases) {
    const b = buildFolk(sp, R);
    const rig = rigFolk(b, new THREE.MeshLambertMaterial({ vertexColors: true }));
    assert.ok(rig.handR.children.length + rig.handL.children.length > 0, sp.race + ' holds something');
    assert.ok(tris(rig.root) > 3000, sp.race + ' detail');
  }
});

test('Ainz builds in his regalia, masked and unmasked, with a cloak and the guild staff', () => {
  const bones = { bones: true, noHair: true, eyes: 0xff4030 };
  for (const helm of ['mask', 'none']) {
    const sp = { race: 'skeleton', sex: 'm', armor: 'robe', armorCol: 0x1c1a28, trim: 0xd6b040, helm, weapon: 'staff', metal: 'guild', cape: 0x1c1a28, skin: 0xe8e4da, regalia: true };
    const b = buildFolk(sp, bones);
    assert.ok(b.data.parts.cape, helm + ': a cloak part');
    const rig = rigFolk(b, new THREE.MeshLambertMaterial({ vertexColors: true }));
    assert.ok(rig.joints.cape, helm + ': the cloak is jointed so it can sway');
    assert.equal(rig.handR.children.length, 1, helm + ': holds the staff');
    // the staff is far bigger than a plain one: the serpent basket and gems
    const plain = buildFolk({ ...sp, regalia: false, metal: 'iron' }, bones);
    const vc = (w) => [w.lit, w.glow].reduce((n, g) => n + (g?.index ? g.index.count : 0), 0); // meshGrid gives a lit and a glowing geometry
    assert.ok(vc(b.weapon) > vc(plain.weapon) * 3, 'the staff of Ainz Ooal Gown is detailed');
    assert.ok(tris(rig.root) > 15000, helm + ': detail ' + tris(rig.root));
  }
});

test('the Dark Young builds with goat legs, a jaw, and jointed tentacles that can writhe', () => {
  const B = buildHorror({}, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const R = B.rig;
  assert.equal(R.kind, 'horror');
  assert.equal(R.legs.length, 4); assert.equal(R.shins.length, 4);
  assert.ok(R.crown.length >= 6 && R.crown.every((c) => c.length >= 4 && c.every((j) => j && j.isObject3D)), 'a crown of jointed tentacles');
  assert.ok(R.arms.length >= 2 && R.arms.every((c) => c.every((j) => j && j.isObject3D)), 'arms to lash with');
  assert.ok(R.jaw?.isObject3D && R.head?.isObject3D);
  // each segment hangs off the one before it, so the motion travels down the tentacle
  for (const c of R.crown) for (let k = 1; k < c.length; k++) { let p = c[k].parent, ok = false; while (p) { if (p === c[k - 1]) { ok = true; break; } p = p.parent; } assert.ok(ok, 'chained'); }
  assert.ok(B.height > 5 && B.height < 9, 'height ' + B.height);
  const n = tris(B.body);
  assert.ok(n > 30000 && n < 150000, 'triangles ' + n);
  // it stands on its hooves: nothing below the ground
  B.body.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(B.body);
  assert.ok(box.min.y > -0.05 && box.min.y < 0.1, 'feet on the ground ' + box.min.y);
});

test('Frieren uses the articulated staff rig up close and can still use classic graphics', async () => {
  const { presetModel, setDetailedPeople, detailedPeople, animate, playAction } = await import('../js/render/models.js');
  const prior = detailedPeople();
  try {
    setDetailedPeople(true);
    const mage = presetModel('frieren'), rig = mage.userData.rig;
    assert.equal(mage.userData.spec.canon, 'frieren');
    assert.ok(rig.foreL && rig.foreR && rig.shinL && rig.shinR);
    assert.equal(rig.rWeapon.parent, rig.rHand);
    assert.ok(tris(rig.rWeapon) > 0);
    for (const act of ['raise', 'cast']) {
      playAction(mage, act, 1);
      for (let i = 0; i < 30; i++) {
        animate(mage, 1/30, 'idle');
        mage.updateMatrixWorld(true);
        assert.ok(rig.rWeapon.matrixWorld.elements.every(Number.isFinite));
      }
    }
    setDetailedPeople(false);
    const classic = presetModel('frieren');
    assert.equal(classic.userData.weapon, 'staff');
    assert.ok(!classic.userData.rig.foreR);
  } finally {
    setDetailedPeople(prior);
  }
});

test('the greater dragons are grander than the rest: the lord over his wives and Hejinmal, and the Platinum Dragon Lord over all', () => {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const h = (t, v, scale) => buildBeast(t, { variant: v, scale }, mat).height;
  // as Feo Berkana draws them (data/monsters.js looks): the lord at 1.6, a wife at 1.3, Hejinmal at 1.2
  const lord = h('frost_dragon', 0, 1.6), wife = h('frost_dragon', 1, 1.3), hej = h('frost_dragon', 2, 1.2), plat = h('platinum_dragon', 0, 1);
  assert.ok(lord > wife * 1.5 && lord > hej * 1.5, `the lord ${lord} over a wife ${wife} and Hejinmal ${hej}`);
  assert.ok(plat > lord, `Tsaindorcus ${plat} over Olasird'arc ${lord}`);
});

test('both pairs of Heian elbows bend during combat', async () => {
  const {presetModel,animate,playAction}=await import('../js/render/models.js');
  const m=presetModel('sukuna_heian'), r=m.userData.rig;
  assert.equal(r.extraArms.length,2);
  const elbows=[r.foreL,r.foreR,...r.extraArms.map(a=>a.elbow)];
  animate(m,.1,'idle');
  const rest=elbows.map(e=>e.rotation.x);
  playAction(m,'cast',1);
  animate(m,.35,'idle');
  elbows.forEach((e,i)=>assert.notEqual(e.rotation.x,rest[i]));
});

test('Megumi Sukuna keeps either outfit in combat until reincarnation', async () => {
  const {BattleView}=await import('../js/game/battleview.js');
  const view=Object.create(BattleView.prototype);
  const ref={preset:'sukuna',classes:{}};
  const unit={kind:'char',ref};
  assert.equal(view.modelOf(unit).userData.jujutsuPreset,'sukuna');
  ref.preset='sukuna_battle';
  assert.equal(view.modelOf(unit).userData.jujutsuPreset,'sukuna_battle');
  ref.classes.ga_heian_incarnation=1;
  assert.equal(view.modelOf(unit).userData.jujutsuPreset,'sukuna_heian');
});

test('all four of his arms are arms: upper arm, elbow, forearm and hand, each long enough to reach past his belt (#485)', async () => {
  const { presetModel, animate, playAction } = await import('../js/render/models.js'), m = presetModel('sukuna_heian'), r = m.userData.rig, V = () => new THREE.Vector3();
  animate(m, 0.1, 'idle'); m.updateMatrixWorld(true);
  const arms = [[r.armL, r.foreL], [r.armR, r.foreR], ...r.extraArms.map((a) => [a.arm || a.elbow.parent, a.elbow])]; assert.equal(arms.length, 4); assert.equal(new Set(arms.map((a) => a[1])).size, 4);
  const box = (o) => new THREE.Box3().setFromObject(o), tall = m.userData.height;
  for (const [up, fore] of arms) {
    const S = up.getWorldPosition(V()), E = fore.getWorldPosition(V()), F = box(fore), end = Math.max(...[F.min, F.max].flatMap((a) => [F.min, F.max].map((b) => E.distanceTo(V().set(a.x, b.y, E.z)))));
    assert.ok(S.distanceTo(E) > tall * 0.11, `upper arm ${S.distanceTo(E) / tall}`); assert.ok(end > tall * 0.13, `forearm and hand ${end / tall}`);
  }
  // the lower pair joins in when he strikes
  const low = r.extraArms.map((a) => a.elbow.parent.rotation.x + a.elbow.rotation.x); playAction(m, 'slash', 1); let moved = 0; for (let i = 0; i < 8; i++) { animate(m, 0.1, 'idle'); r.extraArms.forEach((a, k) => { moved = Math.max(moved, Math.abs(a.elbow.parent.rotation.x + a.elbow.rotation.x - low[k])); }); } assert.ok(moved > 0.3, `${moved}`);
});

test('the four who can open a domain have a look for every turn of a clash, and nobody else changes face (#485)', async () => {
  const { presetModel } = await import('../js/render/models.js'), { setMood } = await import('../js/render/moods.js');
  const MOODS = ['calm', 'smirk', 'grin', 'focus', 'grit', 'shout', 'shock', 'hurt', 'talk', 'snarl', 'wild'];
  for (const id of ['gojo', 'gojo_shinjuku', 'sukuna', 'sukuna_battle', 'sukuna_heian']) {
    const m = presetModel(id), R = m.userData.rig, face = () => { let k = ''; m.traverse((o) => { if (o.isMesh && o.userData.calm && o.visible) k += o.geometry.uuid; }); return k; }, seen = new Set();
    for (const w of MOODS) { setMood(m, w); assert.equal(R.moodNow, w); if (face()) seen.add(face()); } assert.ok(seen.size >= 8, `${id}: ${seen.size} looks`);
    setMood(m, null); setMood(m, 'calm'); let calm = true; m.traverse((o) => { if (o.isMesh && o.userData.calm && o.visible && o.geometry !== o.userData.calm) calm = false; }); assert.ok(calm, `${id} ends as he always is`);
  }
  const g = presetModel('gazef'); if (g) setMood(g, 'shout'); setMood(null, 'shout');
});

test('what the fighters of a clash can do never has the name of something the stage keeps (#485: it cost a whole ending)', async () => {
  const { duel } = await import('../js/game/clashduel.js'), { ClashStage } = await import('../js/game/clashstage.js'), { readFileSync } = await import('node:fs');
  const of = (L) => L.map((f) => readFileSync(new URL(`../js/game/${f}.js`, import.meta.url), 'utf8')).join('\n'), own = of(['clashstage', 'clashduel']), others = of(['clashview', 'clashtricks', 'clashduel']);
  for (const k of new Set([...Object.keys(duel), ...Object.getOwnPropertyNames(ClashStage.prototype)])) if (k !== 'constructor') { assert.doesNotMatch(own, new RegExp(`\\bthis\\.${k}\\s*=[^=>]`), k); assert.doesNotMatch(others, new RegExp(`(?:\\bS|\\bstage)\\.${k}\\s*=[^=>]`), k); }
});
