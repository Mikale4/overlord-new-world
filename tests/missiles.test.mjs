// What leaves a weapon used from afar (#441, js/render/shots.js): every kind has its own, and only a bow shoots arrows.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ||= { createElement: () => ({ width: 64, height: 64, style: {}, getContext: () => pen }) };
await import('../js/rpg/arena.js');
const { THREE } = await import('../js/render/renderer.js');
const M = await import('../js/render/models.js');
const { shotOf, take, mouth, fire } = await import('../js/render/shots.js');
const { Forms } = await import('../js/render/forms.js');
const { heldOf } = await import('../js/render/kindle.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { isGun } = await import('../js/data/guns.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const C = await import('../js/rpg/combat.js');
const { setDetailedPeople } = M;

const who = (weapon, metal = 'steel', o = {}) => M.humanoid({ race: 'human', sex: 'f', hair: 0x553322, skin: 0xe8c0a0, armor: 'cloth', armorCol: 0x446688, weapon, metal, ...o });
const seen = (o) => o.visible && o.layers.mask !== 0;
const FAR = { arrow: new Set(['bow']) };

test('every weapon that reaches past a pole sends out its own; only a bow sends an arrow', () => {
  const seen = {};
  for (const [id, it] of Object.entries(ITEMS)) {
    const W = it.weapon, w = it.vis?.weapon || W?.vis; if (!w || !(W.range > 2) || w === 'whip') continue;
    const S = shotOf({ userData: { weapon: w, rig: { kind: 'humanoid', tt: w === 'cards' } } }, { s: { dtype: W.dtype } });
    (seen[w] ||= new Set()).add(S.kind);
    assert.equal(S.kind === 'arrow', FAR.arrow.has(w), `${id} (${w}) sends ${S.kind}`);
    assert.ok(S.E?.a != null, `${id}: no colours for ${S.el}`);
    if (isGun(w)) assert.equal(S.kind, 'bullet', id);
  }
  assert.ok(Object.keys(seen).length > 20, Object.keys(seen).join());
  assert.deepEqual([...seen.scepter], ['ray']); assert.deepEqual([...seen.staff], ['ball']); assert.deepEqual([...seen.orb], ['motes']);
  assert.deepEqual([...seen.grimoire], ['pages']); assert.deepEqual([...seen.axe], ['hurl']); assert.deepEqual([...seen.javelin], ['hurl']);
  assert.equal(shotOf({ userData: { weapon: 'scepter', rig: { kind: 'humanoid' } } }, { s: { dtype: 'holy' } }).el, 'holy');
});

test('monsters too: whoever has no bow in hand shoots no arrow', () => {
  let n = 0;
  for (const [id, d] of Object.entries(MONSTERS)) {
    const u = C.unitFromMonster(id, 'enemy', { lvl: d.lvl || 10, uid: 'x' }), abs = ['attack', ...(u.abilities || [])].filter((a) => (a === 'attack' && u.s.ranged) || ABILITIES[a]?.kind === 'ranged'); if (!abs.length) continue;
    const m = M.presetModel(u.model, { seed: 'x', look: u.look });
    for (const a of abs) { const S = shotOf(m, u, a, ABILITIES[a]); n++; assert.equal(S.kind === 'arrow', m.userData.weapon === 'bow', `${id} ${a}: ${S.kind} from ${m.userData.weapon}`); assert.ok(S.E, `${id} ${a}: ${S.el}`); }
    M.disposeModel?.(m);
  }
  assert.ok(n > 40, String(n));
});

test('it is let go from the weapon, all of it lands, and a thrown weapon is back in the hand', async () => {
  for (const real of [true, false]) {
    setDetailedPeople(real);
    for (const w of ['scepter', 'staff', 'wand', 'orb', 'grimoire', 'lute', 'drum', 'axe', 'javelin', 'spear', 'sword', 'dagger']) {
      const { VFX } = await import('../js/render/vfx.js'), scene = new THREE.Scene(), X = new VFX(scene), F = new Forms(X), m = who(w), S = shotOf(m, { s: { dtype: w === 'scepter' ? 'holy' : 'slash' } }, 'k_long_grass_shot', ABILITIES.k_long_grass_shot);
      scene.add(m); take(m, S, 0.36);
      for (let t = 0; t < 0.36; t += 1 / 60) M.animate(m, 1 / 60, 'ready', 0);
      m.updateMatrixWorld(true);
      const from = mouth(m, S) || new THREE.Vector3(0, 1.2, 0.3), to = new THREE.Vector3(0, 1.1, 5), held = heldOf(m)[0], base = scene.children.length;
      assert.ok(from.distanceTo(new THREE.Vector3(0, 1.2, 0)) < 2.2, `${w}: leaves from ${from.toArray().map((x) => x.toFixed(2))}`);
      let done = false; fire(F, m, from, to, S).then(() => { done = true; });
      if (S.kind === 'hurl') { M.animate(m, 1 / 60, 'ready', 0); assert.ok(!seen(held), `${w}: still in the hand as it flies`); }
      for (let t = 0; t < 2.4; t += 1 / 30) { X.update(1 / 30); await null; await null; }
      assert.ok(done, `${w}: never lands`); assert.equal(X.flights.length, 0, w); assert.ok(scene.children.length <= base + 1, `${w}: ${scene.children.length - base} left in the scene`);
      if (S.kind === 'hurl') {
        assert.ok(seen(held), `${w}: not back in the hand`);
        fire(F, m, from, to, S); assert.ok(!seen(held)); X.update(1 / 30); X.clear(); await null; await null; await null; // (a fight that ends as it flies)
        for (let i = 0; i < 4; i++) await null; X.clear(); assert.ok(seen(held), `${w}: lost when the fight ended`);
      }
      scene.remove(m);
    }
  }
  setDetailedPeople(true);
});

test('Momon throws one of his two and has only the other while it flies', async () => {
  const { VFX } = await import('../js/render/vfx.js'), scene = new THREE.Scene(), X = new VFX(scene), F = new Forms(X), u = C.unitFromMonster('momon', 'ally', { lvl: 50, uid: 'm' }), m = M.presetModel(u.model, { seed: 'x' }), S = shotOf(m, u, 'hurl_greatsword', ABILITIES.hurl_greatsword);
  scene.add(m); M.animate(m, 0.02, 'ready', 0); m.updateMatrixWorld(true); const two = heldOf(m); assert.equal(two.length, 2); assert.equal(S.kind, 'hurl');
  fire(F, m, new THREE.Vector3(0, 1, 0.3), new THREE.Vector3(0, 1, 5), S); M.animate(m, 0.02, 'ready', 0); // (he is one of those whose drawn swords are shown again every frame)
  assert.equal(two.filter(seen).length, 1); for (let t = 0; t < 2.4; t += 1 / 30) { X.update(1 / 30); await null; await null; }
  assert.equal(two.filter(seen).length, 2);
});
