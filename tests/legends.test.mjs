// This game's own Legends and World weapons (data/legends.js): three Legends and one World weapon of every weapon kind,
// each World weapon sealed in a reliquary behind a level-90 guardian; each with a model of its own (render/legend_models.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { ITEMS, canTemper, canRune } from '../js/data/items.js';
import { ABILITIES } from '../js/data/abilities.js';
import { MONSTERS } from '../js/data/monsters.js';
import { LOCATIONS } from '../js/sim/quests.js';
import { WORLD_CHESTS, SHOP_RANKS, BOSS_GEAR, sealState } from '../js/data/treasure.js';
import { LEGEND_IDS, LEGEND_KINDS, LEGEND_TIERS, LEGEND_ABILITIES, RELIC_SITES, RELIC_MONSTERS, LEGEND_SHOPS, LEGEND_DROPS, legendOf } from '../js/data/legends.js';
import { SIGNATURE, sigOf, signatureGrid } from '../js/render/signature.js';
import { WeaponFx, weaponFxOptions } from '../js/render/weaponfx.js';
import { lookForChar } from '../js/game/entities.js';
import { humanoid } from '../js/render/models.js';

test('every weapon kind has three Legends (A, B, C) and one World weapon', () => {
  assert.equal(LEGEND_IDS.length, LEGEND_KINDS.length * 4);
  assert.equal(new Set(LEGEND_IDS).size, LEGEND_IDS.length);
  for (const kind of LEGEND_KINDS) {
    const tiers = LEGEND_IDS.filter((id) => ITEMS[id].kind === kind).map((id) => ITEMS[id].legendTier).sort();
    assert.deepEqual(tiers, ['A', 'B', 'C', 'W'], kind);
    // a tier's level, staggered by up to three between kinds; every World weapon is level 85
    for (const t of ['A', 'B', 'C']) { const lv = ITEMS[legendOf(kind, t)].lvl; assert.ok(lv >= LEGEND_TIERS[t] && lv <= LEGEND_TIERS[t] + 3, kind + t); }
    assert.equal(ITEMS[legendOf(kind, 'W')].lvl, LEGEND_TIERS.W, kind);
  }
  for (const id of LEGEND_IDS) {
    const it = ITEMS[id];
    if (it.kind === 'shield') assert.ok(it.type === 'shield' && it.def && it.mdef && !it.weapon, id); // (the one kind that is not a weapon)
    else { assert.equal(it.type, 'weapon', id); assert.ok(it.weapon && it.dmg, id); }
    assert.equal(it.rarity, it.legendTier === 'W' ? 'world' : 'legend', id);
    assert.equal(!!it.worldItem, it.legendTier === 'W', id);
    assert.ok(it.desc && it.name, id);
  }
  // a stronger tier hits harder (a shield keeps more off)
  for (const kind of LEGEND_KINDS) {
    const avg = (t) => { const { dmg: d, def } = ITEMS[legendOf(kind, t)]; return kind === 'shield' ? def : (d[0] + d[1]) / 2; };
    assert.ok(avg('A') <= avg('B') && avg('B') <= avg('C') && avg('C') <= avg('W'), kind);
  }
});

test('every power a Legend or World weapon grants is a real ability, granted by that weapon', () => {
  for (const [id, a] of Object.entries(LEGEND_ABILITIES)) {
    assert.equal(ABILITIES[id], a, id);
    assert.ok(ITEMS[a.item]?.grants?.includes(id), `${a.item} grants ${id}`);
  }
  for (const id of LEGEND_IDS) for (const g of ITEMS[id].grants || []) assert.ok(ABILITIES[g], `${id}: ${g}`);
  // every World weapon has a power of its own
  for (const s of RELIC_SITES) assert.ok(ITEMS[s.weapon].grants?.length, s.weapon);
});

test('a World weapon is tempered to +3 like any Legendary or World piece, but takes no rune', () => {
  for (const s of RELIC_SITES) {
    assert.equal(canTemper(s.weapon), true, s.weapon);
    assert.equal(canTemper(s.weapon + '+3'), false, s.weapon);
    assert.equal(canRune(s.weapon + '+3'), false, s.weapon);
  }
});

test('each World weapon lies in a sealed reliquary behind a level-90 guardian and level-90 escorts', () => {
  assert.equal(RELIC_SITES.length, LEGEND_KINDS.length);
  for (const s of RELIC_SITES) {
    const boss = MONSTERS[s.boss];
    assert.ok(boss, s.boss);
    assert.equal(boss.lvl, 90, s.boss);
    assert.ok(boss.tags.includes('boss'), s.boss);
    for (const a of boss.abilities) assert.ok(ABILITIES[a], `${s.boss}: ${a}`);
    // the guardian always drops the kind's tier C Legend
    assert.ok(boss.loot.some(([id, p]) => id === legendOf(s.kind, 'C') && p === 1), s.boss);
    const loc = LOCATIONS['relic_' + s.kind];
    assert.ok(loc, s.kind);
    assert.equal(loc.relic, s.weapon);
    assert.equal(loc.respawn, 0);
    for (const g of loc.groups) for (const [mid, n, lv] of g) {
      assert.ok(MONSTERS[mid], mid);
      assert.equal(lv, 90, `${s.kind}: ${mid}`);
      if (mid !== s.boss) assert.ok(!MONSTERS[mid].unique, `escort ${mid} is not unique`);
    }
    const chest = WORLD_CHESTS.find((c) => c.id === 'relic_' + s.kind);
    assert.ok(chest, s.kind);
    assert.deepEqual(chest.always, [s.weapon]);
    assert.equal(sealState({ slain: {} }, chest.seal).open, false, 'sealed until the guardian falls');
    assert.equal(sealState({ slain: { [s.boss]: 1 } }, chest.seal).open, true);
  }
  for (const [id, m] of Object.entries(RELIC_MONSTERS)) for (const a of m.abilities || []) assert.ok(ABILITIES[a], `${id}: ${a}`);
  // the reliquaries are spread apart
  for (const a of RELIC_SITES) for (const b of RELIC_SITES) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 30, `${a.kind} / ${b.kind}`);
});

test('the Legends come from shops (A), monsters (B and C) and the guardians (C)', () => {
  const inShop = new Set();
  for (const [shop, rank, ids] of LEGEND_SHOPS) {
    assert.ok(SHOP_RANKS[shop].some(([r, list]) => r === rank && list === ids), shop);
    for (const id of ids) { assert.ok(ITEMS[id], id); inShop.add(id); }
  }
  for (const kind of LEGEND_KINDS) assert.ok(inShop.has(legendOf(kind, 'A')), `${kind} A is sold`);
  const dropped = new Set();
  for (const mid of Object.keys(LEGEND_DROPS)) {
    assert.ok(MONSTERS[mid], mid);
    for (const [id] of BOSS_GEAR[mid]?.loot || MONSTERS[mid].loot || []) dropped.add(id);
  }
  for (const kind of LEGEND_KINDS) assert.ok(dropped.has(legendOf(kind, 'B')), `${kind} B drops`);
});

test('every one has its own model, shown on the character who holds it, knuckles and wraps on both fists', () => {
  const builds = new Set();
  for (const id of LEGEND_IDS) {
    assert.ok(SIGNATURE[id], id);
    assert.equal(!!SIGNATURE[id].world, !!ITEMS[id].worldItem, id);
    assert.ok(signatureGrid(id).size > 60, id);
    builds.add(SIGNATURE[id].build);
  }
  assert.equal(builds.size, LEGEND_IDS.length);
  // a tempered copy keeps its plain piece's model
  assert.equal(sigOf({ id: 'mirrorfang+2', base: 'mirrorfang' }), 'mirrorfang');
  const hero = (main) => ({ id: 'h', race: 'human', sex: 'f', look: {}, classes: { monk: 10 }, equip: { main } });
  for (const id of ['heavenshaker', 'hundred_hand_bindings']) {
    const L = lookForChar(hero(id));
    assert.equal(L.sig, id);
    const m = humanoid(L), tags = [];
    for (const h of [m.userData.rig.rHand, m.userData.rig.lHand]) for (const o of h.children) if (o.userData.wfx) tags.push(o.userData.wfx);
    assert.deepEqual(tags.sort(), ['main', 'off'], id);
    // and its particles gather round the fists
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, 0.1, 100);
    cam.position.set(0, 1.5, 3); scene.add(cam); scene.add(m); scene.updateMatrixWorld(true);
    const settings = Object.fromEntries(weaponFxOptions.map(([k, , , d]) => [k, d]));
    const fx = new WeaponFx();
    fx.update({ S: {}, settings, mode: 'explore', r: { scene, camera: cam }, player: { model: m }, entities: { list: [] } }, 1);
    assert.equal(fx.rows.length, 2, id);
    assert.ok(fx.glow.count > 20, `${id} particles: ${fx.glow.count}`);
  }
});
