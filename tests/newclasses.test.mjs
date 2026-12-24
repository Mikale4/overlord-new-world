// The Samurai, Gunner and Alchemist base classes: each one's battle trait and techniques do what their text says.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES, abilityFacts } from '../js/data/abilities.js';
import { ITEMS } from '../js/data/items.js';
import { startingKit } from '../js/data/kits.js';
import { charTraits } from '../js/rpg/traits.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (cls, equip, race = 'human', lvl = 1) => {
  const c = CH.newCharacter({ fixedKit: true, name: cls, race, cls, isPlayer: true, attrs: { str: 14, dex: 14, con: 12, int: 14, wis: 12, cha: 10 } });
  Object.assign(c.equip, equip);
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  return c;
};
const battle = (u, foes, inv = []) => {
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: foes, inv });
  u.x = 3; u.z = 4; u.fx = 1; u.fz = 0;
  foes.forEach((f, i) => { f.x = 4 + i; f.z = 4; f.fx = -1; f.fz = 0; f.hp = f.maxHp = 9999; });
  b.cur = u; u.acted = u.moved = false; u.sp = u.mp = 999; b.events.length = 0;
  return b;
};

test('Samurai: the blade starts sheathed, the first melee blow is drawn from it, and a turn without one sheathes it again', () => {
  const u = unitFromChar(char('samurai', { main: 'katana_iron' }), 'ally');
  assert.ok(u.traits.has('iaido') && u.traits.has('zoc'));
  const g = unitFromMonster('goblin', 'enemy', { lvl: 2 });
  const b = battle(u, [g]);
  assert.ok(b.has(u, 'sheathed'), 'sheathed at the start of the battle');
  const drawn = b.attackCalc(u, g, ABILITIES.attack, false);
  assert.match(b.forecast(u, g, 'attack').notes.join(' '), /Drawn blade/);
  b.unstat(u, 'sheathed');
  const bare = b.attackCalc(u, g, ABILITIES.attack, false);
  assert.ok(drawn.drawn && !bare.drawn);
  assert.ok(Math.abs(drawn.mult - bare.mult - 0.25) < 1e-9, '+25% damage from the sheath');
  assert.equal(drawn.critChance - bare.critChance, 20, '+20% critical chance from the sheath');
  assert.doesNotMatch(b.forecast(u, g, 'attack').notes.join(' '), /Drawn blade/);
  // strike: the blade leaves the sheath, and stays out at the end of a turn with a blow in it
  u.statuses.push({ id: 'sheathed', turns: 99 });
  b.startTurn(u); b.cur = u; u.acted = u.moved = false;
  assert.ok(b.act(u, 'attack', g.x, g.z));
  assert.ok(!b.has(u, 'sheathed'), 'drawn by the blow');
  b.endTurn(u);
  assert.ok(!b.has(u, 'sheathed'), 'a turn with a blow in it leaves the blade out');
  // a turn without a melee blow puts it back
  b.startTurn(u); b.cur = u; u.acted = u.moved = false;
  b.endTurn(u);
  assert.ok(b.has(u, 'sheathed'), 'sheathed again after a turn of waiting');
  assert.ok(b.events.some((e) => e.type === 'status' && e.status === 'sheathed'));
});

test('Samurai: Bushido makes them fearless, and the katana arts need a katana or sword', () => {
  const c = char('samurai', { main: 'katana_iron' });
  const d = CH.derived(c);
  assert.ok(d.immune.includes('fear'));
  const u = unitFromChar(c, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 2 }), b = battle(u, [g]);
  assert.equal(b.applyStatus(g, u, 'fear', 1, 2), false, 'fear does not take');
  assert.equal(b.canUse(u, 'iaijutsu'), null);
  assert.equal(b.canUse(u, 'instant_slash'), null, 'Brain Unglaus\'s arts work with a katana');
  u.weaponKind = 'axe';
  assert.match(String(b.canUse(u, 'iaijutsu')), /Needs/);
  assert.equal(ITEMS.katana_brain.vis.weapon, 'katana', 'Brain\'s katana is drawn as a katana');
  assert.ok(ITEMS.katana_iron.weapon.sword, 'a katana is a sword for Field and sword crits');
});

test('Gunner: bullets go through armour, cannot be deflected, and only Gunners are trained in guns', () => {
  const u = unitFromChar(char('gunner', { main: 'musket_iron' }), 'ally');
  const k = unitFromMonster('skeleton_warrior', 'enemy', { lvl: 6 }), b = battle(u, [k]);
  k.x = 7; // in musket range
  const withBall = b.attackCalc(u, k, ABILITIES.attack, false);
  u.s.pierce = 0;
  const without = b.attackCalc(u, k, ABILITIES.attack, false);
  u.s.pierce = ITEMS.musket_iron.weapon.pierce;
  assert.ok(k.s.def > 0 && withBall.hi > without.hi, 'the ball ignores 40% of defence');
  // a monk's Deflect Missiles knocks arrows aside, never a bullet
  k.traits.add('deflect');
  assert.doesNotMatch(b.forecast(u, k, 'attack').notes.join(' '), /deflect/i);
  b.rng.chance = () => true; // every chance roll succeeds: a bow shot would be deflected
  let deflected = 0;
  for (let i = 0; i < 20; i++) { b.events.length = 0; b.strike(u, k, ABILITIES.attack, 'attack', { physical: true }); deflected += b.events.filter((e) => e.type === 'deflect').length; }
  assert.equal(deflected, 0);
  // training
  assert.deepEqual(CH.equipWarnings(char('gunner', {}), 'musket_iron'), []);
  assert.match(CH.equipWarnings(char('fighter', {}), 'musket_iron').join(' '), /Not proficient/);
  assert.deepEqual(CH.equipWarnings(char('gunner', {}), 'longsword_iron'), [], 'gunners are trained in martial weapons too');
});

test('Gunner: Steady Aim before moving, and Snipe and Deadeye only before moving', () => {
  const u = unitFromChar(char('gunner', { main: 'musket_iron' }, 'human', 12), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 2 }), b = battle(u, [g]);
  g.x = 7;
  const still = b.attackCalc(u, g, ABILITIES.attack, false);
  u.moved = true;
  const moved = b.attackCalc(u, g, ABILITIES.attack, false);
  assert.ok(still.steady && !moved.steady);
  assert.equal(still.critChance - moved.critChance, 10);
  assert.ok(still.chance >= moved.chance);
  assert.equal(b.canUse(u, 'snipe'), 'Already moved');
  assert.equal(b.canUse(u, 'deadeye'), 'Already moved');
  assert.equal(b.canUse(u, 'crippling_shot'), null, 'ordinary shots still work after moving');
  u.moved = false;
  assert.equal(b.canUse(u, 'snipe'), null);
  assert.ok(abilityFacts('snipe').includes('Only before you move'));
  // the AI never plans a move and then a Snipe
  const plan = b.bestPlan(u, b.aiContext(u));
  if (plan && (plan.id === 'snipe' || plan.id === 'deadeye')) assert.deepEqual([plan.x, plan.z], [u.x, u.z]);
  // Firearms Training: only with a gun in hand
  const c = char('gunner', { main: 'musket_iron' });
  assert.ok(CH.passiveBreakdown(c).find((p) => p.id === 'firearms').active);
  c.equip.main = 'shortbow';
  assert.match(CH.passiveBreakdown(c).find((p) => p.id === 'firearms').why, /musket or pistol/);
});

test('Gunner: Piercing Round hits everyone on its line, allies included', () => {
  const c = char('gunner', { main: 'musket_iron' }, 'human', 2);
  const u = unitFromChar(c, 'ally'), a = unitFromChar(char('fighter', {}), 'ally');
  const g1 = unitFromMonster('goblin', 'enemy', { lvl: 2 }), g2 = unitFromMonster('goblin', 'enemy', { lvl: 2 });
  const b = new Battle({ grid: grid(), seed: 2, allies: [u, a], enemies: [g1, g2], inv: [] });
  u.x = 1; u.z = 4; g1.x = 3; g1.z = 4; a.x = 4; a.z = 4; g2.x = 6; g2.z = 4;
  for (const t of [g1, g2, a]) t.hp = t.maxHp = 9999;
  b.cur = u; u.acted = u.moved = false; u.sp = 99;
  b.rng.float = () => 0.01; // every roll hits
  assert.ok(b.act(u, 'piercing_round', 6, 4));
  assert.ok(g1.hp < 9999 && g2.hp < 9999 && a.hp < 9999, 'the ball went through all three');
});

test('Alchemist: flasks and draughts run on Spell power, an undead alchemist embalms instead, and they count as thrown flasks', () => {
  const c = char('alchemist', { main: 'dagger_iron' }, 'human', 3);
  const u = unitFromChar(c, 'ally');
  assert.ok(u.abilities.includes('acid_flask') && u.abilities.includes('healing_draught') && u.abilities.includes('fire_flask'));
  assert.equal(u.style, 'caster');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 2 }), b = battle(u, [g]);
  g.x = 7;
  const f = b.forecast(u, g, 'acid_flask');
  assert.ok(f.min > 0, 'an acid flask does damage at range');
  const hurt = unitFromChar(char('fighter', {}), 'ally');
  b.units.push(hurt); hurt.side = 'ally'; hurt.x = 3; hurt.z = 6; hurt.hp = 1;
  const before = hurt.hp;
  assert.ok(b.act(u, 'healing_draught', 3, 6));
  const healed = hurt.hp - before, expect = 10 + 0.9 * u.s.matk;
  assert.ok(healed >= Math.floor(expect * 0.9) && healed <= Math.ceil(expect * 1.1), `heals from Spell power (${healed} of ~${expect})`);
  assert.ok(abilityFacts('healing_draught').some((x) => /of Spell power/.test(x)));
  assert.ok(abilityFacts('fire_flask').includes('Thrown flask'));
  const sk = CH.newCharacter({ fixedKit: true, name: 's', race: 'skeleton', cls: 'alchemist' });
  for (let i = 1; i < 3; i++) { sk.pendingLevels = 1; CH.addClassLevel(sk, 'alchemist'); }
  const known = CH.actives(sk);
  assert.ok(known.includes('embalming_draught') && !known.includes('healing_draught'), 'positive energy would burn their own kind');
  // Alchemical Lore shows on the sheet
  const lore = CH.passiveBreakdown(c).find((p) => p.id === 'alchemical_lore');
  assert.ok(lore.active && lore.resist.some((x) => /poison/.test(x)));
});

test('Alchemist: Field Alchemy gets 50% more from potions and 25% more from thrown flasks', () => {
  const mk = (cls) => { const u = unitFromChar(char(cls, {}), 'ally'); return u; };
  const heal = (cls) => {
    const u = mk(cls), g = unitFromMonster('goblin', 'enemy', { lvl: 2 }), b = battle(u, [g], [{ id: 'potion_minor', n: 1 }]);
    u.hp = 1; u.maxHp = 999;
    b.rng.range = () => 1;
    assert.ok(b.useItem(u, 'potion_minor', u.x, u.z));
    return u.hp - 1;
  };
  assert.equal(heal('fighter'), ITEMS.potion_minor.use.heal);
  assert.equal(heal('alchemist'), Math.round(ITEMS.potion_minor.use.heal * 1.5));
  const burn = (cls) => {
    const u = mk(cls), g = unitFromMonster('goblin', 'enemy', { lvl: 2 }), b = battle(u, [g], [{ id: 'alchemist_fire', n: 1 }]);
    b.rng.range = () => 1;
    const hp = g.hp;
    assert.ok(b.useItem(u, 'alchemist_fire', g.x, g.z));
    return hp - g.hp;
  };
  const plain = burn('fighter'), brewed = burn('alchemist');
  assert.ok(brewed > plain, `${brewed} > ${plain}`);
  assert.ok(charTraits({ alchemist: 1 }).has('brew'));
});

test('Alchemist levels count toward Alchemy at the bench, and every new class starts with a working kit', () => {
  const c = char('alchemist', {}, 'human', 4);
  c.skills.alchemy = 2;
  assert.equal(CH.craftSkill(c, 'alchemy'), 2 + 3 * 4);
  assert.equal(CH.craftSkill(c, 'smithing'), c.skills.smithing || 0);
  assert.equal(startingKit('human', 'samurai').equip.main, 'katana_iron');
  assert.equal(startingKit('human', 'gunner').equip.main, 'musket_iron');
  const undead = startingKit('zombie', 'alchemist');
  assert.ok(!undead.items.some(([id]) => /^potion_/.test(id)) && undead.items.some(([id]) => id === 'dark_salve'));
});
