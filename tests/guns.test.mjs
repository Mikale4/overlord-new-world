// The newer kinds of gun (data/guns.js, the owner's #429): each fires its own way, any skill that asks for a gun takes
// any of them, they are sold, made and found, and the models hold them.
import test from 'node:test';
import assert from 'node:assert/strict';
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS, WEAPONS, RECIPES } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { NEW_GUNS, GUN_KINDS, NAMED_GUNS, GUN_FINDS, LONG_GUNS, HAND_GUNS, isGun, suits, shotRows } = await import('../js/data/guns.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { SHOPS } = await import('../js/sim/society.js');
const { CITY_SHOPS } = await import('../js/rpg/travel.js');
const { SHOP_RANKS } = await import('../js/data/treasure.js');
const { gunArm, gunArmClassic, GUN_ARMS } = await import('../js/render/guns.js');
const { VX } = await import('../js/render/vox.js');

const W = 16, flat = () => ({ w: W, h: W, ox: 0, oz: 0, height: new Int16Array(W * W).fill(20), blocked: new Uint8Array(W * W), water: new Uint8Array(W * W), blockH: new Float32Array(W * W) });
function shooter(main, off = null) {
  const c = CH.newCharacter({ fixedKit: true, name: 'Gunner', sex: 'm', race: 'human', cls: 'jb_ranger', isPlayer: true, attrs: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 } });
  for (let i = 0; i < 9; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'jb_ranger'); }
  c.equip.main = main; c.equip.off = off; CH.restore(c);
  return c;
}
// a fight with everybody where the test puts them, and the dice fixed
function fight(main, foes, { off = null, seed = 3, foe = 'ogre' } = {}) {
  const me = unitFromChar(shooter(main, off), 'ally', { uid: 'me' });
  const es = foes.map(([x, z], i) => unitFromMonster(foe, 'enemy', { uid: 'e' + i, lvl: 40 }));
  const b = new Battle({ grid: flat(), seed, allies: [me], enemies: es, inv: [] });
  const u = b.units.find((q) => q.uid === 'me'); u.x = 4; u.z = 8; u.s.acc = 500;
  foes.forEach(([x, z], i) => { const e = b.units.find((q) => q.uid === 'e' + i); e.x = x; e.z = z; e.s.eva = 0; e.s.counter = 0; });
  b.cur = u; u.acted = false; b.events.length = 0;
  const E = (i) => b.units.find((q) => q.uid === 'e' + i);
  return { b, u, E, hits: (uid) => b.events.filter((e) => e.t === 'hit' && e.uid === uid) };
}


test('six new kinds, each made in every metal from iron up, each driven by Dexterity', () => {
  assert.deepEqual(Object.keys(NEW_GUNS), ['revolver', 'shotgun', 'rifle', 'repeater', 'assault_rifle', 'hand_cannon']);
  for (const k of GUN_KINDS) {
    assert.ok(WEAPONS[k].gun && WEAPONS[k].ranged && WEAPONS[k].cls === 'gun', k);
    for (const m of ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite']) assert.ok(ITEMS[`${k}_${m}`]?.desc, `${k}_${m}`);
    assert.equal(ITEMS[`${k}_wood`], undefined);
  }
  for (const k of ['shotgun', 'rifle', 'repeater', 'assault_rifle', 'hand_cannon']) assert.ok(WEAPONS[k].two && LONG_GUNS.has(k), k);
  assert.ok(!WEAPONS.revolver.two && HAND_GUNS.has('revolver'));
  for (const k of Object.keys(NEW_GUNS)) { const r = shotRows(WEAPONS[k].shot); assert.ok(r.length && r.every(([a, t]) => a && t), k); }
});

test('a skill that needs a gun takes any gun, and nothing else', () => {
  for (const k of [...LONG_GUNS, ...HAND_GUNS]) { assert.ok(isGun(k) && suits(['gun', 'pistol'], k), k); assert.ok(!suits(['bow'], k)); }
  assert.ok(!suits(['gun', 'pistol'], 'bow') && !isGun('bow'));
  for (const k of GUN_KINDS) {
    const F = fight(`${k}_steel`, [[6, 8]]);
    F.u.abilities = [...new Set([...F.u.abilities, 'crippling_shot'])];
    assert.ok(!F.b.whyNot?.(F.u, 'crippling_shot'), k);
  }
});

// how many times the plain attack strikes
const blows = (kind, at = [7, 8], n = 24) => { let t = 0; for (let s = 1; s <= n; s++) { const F = fight(`${kind}_steel`, [at], { seed: s * 7 }); let hits = 0; const D = F.b.damage.bind(F.b); F.b.damage = (...a) => { if (a[0]?.uid === 'e0') hits++; return D(...a); }; F.b.act(F.u, 'attack', at[0], at[1]); t += hits; } return t / n; };
test('a repeater fires twice and an assault rifle three times; the others once', () => {
  assert.ok(blows('repeater') > 1.7 && blows('repeater') <= 2);
  assert.ok(blows('assault_rifle') > 2.5 && blows('assault_rifle') <= 3);
  for (const k of ['musket', 'pistol', 'rifle']) assert.ok(blows(k) <= 1, k);
});

test('a shotgun\'s shot spreads to the foe beside the one aimed at, and hurts most right up close', () => {
  const F = fight('shotgun_steel', [[6, 8], [6, 9], [6, 12]]), h = [0, 1, 2].map((i) => F.E(i).hp);
  F.b.act(F.u, 'attack', 6, 8);
  assert.ok(F.E(0).hp < h[0] && F.E(1).hp < h[1] && F.E(2).hp === h[2]);
  assert.ok(h[1] - F.E(1).hp < h[0] - F.E(0).hp);
  const avg = (z) => { let t = 0; for (let s = 1; s <= 30; s++) { const G = fight('shotgun_steel', [[4 + z, 8]], { seed: s * 11 }), a = G.E(0).hp; G.b.act(G.u, 'attack', 4 + z, 8); t += a - G.E(0).hp; } return t; };
  assert.ok(avg(1) > avg(3) * 1.12, 'close');
});

test('a hand cannon knocks its target back; a rifle is steadier for standing still and clumsy against a foe beside you', () => {
  let moved = 0; for (let s = 1; s <= 30; s++) { const F = fight('hand_cannon_steel', [[6, 8]], { seed: s * 5, foe: 'bandit' }); F.b.act(F.u, 'attack', 6, 8); if (F.E(0).x !== 6) moved++; }
  assert.ok(moved > 2 && moved < 25, String(moved));
  const F = fight('rifle_steel', [[9, 8]]); F.u.moved = false; const still = F.b.forecast(F.u, F.E(0), 'attack'); F.u.moved = true; const after = F.b.forecast(F.u, F.E(0), 'attack');
  assert.ok(still.max > after.max * 1.1, JSON.stringify([still, after]));
  const N = fight('rifle_steel', [[5, 8]]); N.u.s.acc = 60; N.E(0).s.eva = 20; const near = N.b.forecast(N.u, N.E(0), 'attack').chance; N.E(0).x = 9; const far = N.b.forecast(N.u, N.E(0), 'attack').chance;
  assert.ok(near < far, `${near} ${far}`);
});

test('a revolver goes in either hand, and a critical shot fires once more', () => {
  const c = shooter('pistol_steel'); CH.addClassLevel; assert.equal(CH.equipProblem(c, 'revolver_steel', 'main'), null);
  const F = fight('revolver_steel', [[6, 8]]); F.u.s.crit = 100; let n = 0; const D = F.b.damage.bind(F.b); F.b.damage = (...a) => { if (a[0]?.uid === 'e0') n++; return D(...a); };
  F.b.act(F.u, 'attack', 6, 8);
  assert.equal(n, 2);
});

test('three named guns of every kind, sold, found or made, and every place that names one knows it', () => {
  for (const k of Object.keys(NEW_GUNS)) assert.equal(NAMED_GUNS.filter((n) => n[0] === k).length, 3, k);
  const sold = new Set([...Object.values(SHOPS).flatMap((s) => s.items), ...Object.values(CITY_SHOPS).flatMap((c) => Object.values(c).flatMap((s) => s.sells || [])), ...Object.values(SHOP_RANKS).flatMap((l) => l.flatMap((r) => r[1]))]);
  for (const id of sold) assert.ok(ITEMS[id], id);
  for (const [, id] of NAMED_GUNS) assert.ok(sold.has(id) || Object.values(GUN_FINDS).some((f) => f[0] === id), id);
  for (const [mid, [id]] of Object.entries(GUN_FINDS)) assert.ok(MONSTERS[mid] && ITEMS[id], mid);
  for (const k of Object.keys(NEW_GUNS)) assert.ok([...sold].some((id) => ITEMS[id].weapon?.kind === k || id.startsWith(`${k}_`)), k);
  for (const r of RECIPES) for (const i of Object.keys(r.in || {})) assert.ok(ITEMS[i], i);
});

test('CZ Delta carries an assault rifle, and it fires as one', () => {
  const cz = Object.keys(MONSTERS).find((id) => MONSTERS[id].gun === 'assault_rifle');
  assert.ok(cz);
  const u = unitFromMonster(cz, 'enemy', { uid: 'cz' });
  assert.equal(u.s.shot.burst, 3);
});

test('every kind has a shape of its own, detailed and blocky, with the barrel forward and a stock on the long ones', () => {
  const seen = new Set();
  for (const k of GUN_ARMS) for (const [draw, name] of [[(g) => gunArm(g, k, 'steel', [0x606870, 0x9098a0, 0xc0c8d0]), 'detailed'], [(g) => gunArmClassic(g, k, 'steel', 0x9098a0, 0x606870), 'classic']]) {
    const g = new VX.Grid(); draw(g); let z0 = 99, z1 = -99, key = 0; g.each((x, y, z, c) => { z0 = Math.min(z0, z); z1 = Math.max(z1, z); key = (key * 31 + x * 7 + y * 131 + z * 1013 + c) | 0; });
    assert.ok(g.size > 20 && z1 > 5, `${k} ${name}`);
    if (LONG_GUNS.has(k)) assert.ok(z0 < -3, `${k} ${name}`);
    assert.ok(!seen.has(key), k); seen.add(key);
  }
});
