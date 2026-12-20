// Legend, Divine and World weapons have models of their own; every weapon's affinities show as particles around it
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { ITEMS } from '../js/data/items.js';
import { SIGNATURE, SIG_OPTS, sigOf, signatureGrid, weaponAffinities, weaponTier } from '../js/render/signature.js';
import { WeaponFx, weaponFxOptions } from '../js/render/weaponfx.js';
import { lookForChar } from '../js/game/entities.js';
import { humanoid } from '../js/render/models.js';

const high = Object.values(ITEMS).filter((i) => i.type === 'weapon' && (['legend', 'divine', 'world'].includes(i.rarity) || i.worldItem));

test('every Legend, Divine and World weapon has a model of its own, and no two share one', () => {
  assert.ok(high.length >= 24);
  for (const it of high) {
    assert.ok(SIGNATURE[it.id], `${it.id} (${it.name}) needs a model in render/signature.js`);
    assert.ok(signatureGrid(it.id).size > 60, it.id);
  }
  assert.equal(new Set(high.map((i) => SIGNATURE[i.id].build)).size, high.length);
  // a forged copy keeps its plain piece's model
  assert.equal(sigOf({ id: 'frost_pain_f1', plain: 'frost_pain' }), 'frost_pain');
  assert.equal(sigOf(ITEMS.longsword_iron), null);
});

test('a weapon shows its affinities: damage type, added element, what its blows leave, drain, a glowing metal', () => {
  assert.deepEqual(weaponAffinities({ weapon: { dtype: 'slash' } }), []);
  assert.deepEqual(weaponAffinities({ weapon: { dtype: 'slash' }, extra: ['fire', 3] }), ['fire']);
  assert.deepEqual(weaponAffinities({ weapon: { dtype: 'pierce' }, onHits: [['burn', 0.2, 2], ['poison', 0.2, 3], ['stun', 0.1, 1]] }), ['fire', 'poison']);
  assert.deepEqual(weaponAffinities({ weapon: { dtype: 'slash' }, extra: ['cold', 3], onHit: ['bleed', 0.2, 3] }), ['cold', 'blood']);
  assert.deepEqual(weaponAffinities({ weapon: { dtype: 'slash' }, mods: { drain: 0.03 } }), ['blood']);
  assert.deepEqual(weaponAffinities({ weapon: { dtype: 'slash' }, vis: { metal: 'frost' } }), ['cold']);
  assert.deepEqual(weaponAffinities({ weapon: { dtype: 'negative' } }), ['dark']);
  assert.ok(weaponAffinities(ITEMS.frost_pain).includes('cold'));
  assert.ok(weaponAffinities(ITEMS.takemikazuchi_mk8).includes('lightning'));
  assert.equal(weaponTier(ITEMS.frost_pain), 'legend');
  assert.equal(weaponTier(ITEMS.god_slaying_blade), 'legend');
  assert.equal(weaponTier(ITEMS.longinus), 'world');
  assert.equal(weaponTier({ rarity: 'rare' }), '');
});

const hero = (main, off) => ({ id: 'h', race: 'human', sex: 'f', look: {}, classes: { fighter: 10 }, equip: { main, ...(off ? { off } : {}) } });

test('the equipped character carries it: its own model and its effects; Plain keeps the effects only', () => {
  const L = lookForChar(hero('frost_pain', 'kilineiram'));
  assert.equal(L.weapon, 'sword');
  assert.equal(L.sig, 'frost_pain');
  assert.equal(L.offSig, 'kilineiram');
  assert.deepEqual(L.fx, weaponAffinities(ITEMS.frost_pain));
  assert.equal(L.fxTier, 'legend');
  SIG_OPTS.own = false;
  try {
    const P = lookForChar(hero('frost_pain'));
    assert.equal(P.sig, undefined);
    assert.deepEqual(P.fx, weaponAffinities(ITEMS.frost_pain));
  } finally { SIG_OPTS.own = true; }
  const m = humanoid(L), tagged = [];
  for (const h of [m.userData.rig.rHand, m.userData.rig.lHand]) for (const o of h.children) if (o.userData.wfx) tagged.push(o.userData.wfx);
  assert.deepEqual(tagged.sort(), ['main', 'off']);
});

test('the effects draw around the weapon, only where the setting allows', () => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, 0.1, 100);
  cam.position.set(0, 1.5, 3); scene.add(cam);
  const model = humanoid(lookForChar(hero('frost_pain')));
  scene.add(model); scene.updateMatrixWorld(true);
  const settings = Object.fromEntries(weaponFxOptions.map(([k, , , d]) => [k, d]));
  const g = { S: {}, settings, mode: 'explore', r: { scene, camera: cam }, player: { model }, entities: { list: [] } };
  const fx = new WeaponFx();
  fx.update(g, 1);
  assert.equal(fx.rows.length, 1);
  assert.ok(fx.glow.count > 30, `particles: ${fx.glow.count}`);
  for (let i = 0; i < fx.glow.count; i++) {
    const d = Math.hypot(fx.glow.pos[i * 3], fx.glow.pos[i * 3 + 1] - 1, fx.glow.pos[i * 3 + 2]);
    assert.ok(d < 2.5, 'a particle strayed from the weapon');
  }
  // an ordinary burning sword shows under Everything, not under Legend and up
  const plain = humanoid(lookForChar(hero('longsword_steel')));
  scene.add(plain);
  g.player.model = plain; g.settings.weaponFx = 'Legend and up';
  plain.userData.spec.fx = ['fire']; plain.userData.spec.fxTier = '';
  fx.rows = null; fx.update(g, 1);
  assert.equal(fx.rows?.length ?? 0, 0);
  g.settings.weaponFx = 'Everything'; fx.rows = null; fx.update(g, 1);
  assert.equal(fx.rows.length, 1);
  g.settings.weaponFx = 'Off'; fx.update(g, 1);
  assert.equal(fx.glow.points.visible, false);
});
