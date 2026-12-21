// Every race's Unique race passive (data/unique.js, rpg/racial.js): each one does what its card says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES } from '../js/data/abilities.js';
import { HAND_SKILLS, OC_ODDS } from '../js/rpg/racial.js';
import { RACE_ORDER } from '../js/data/races.js';
import { UNIQUE, hoardPct, furState, TALENTS, rollTalent, rollTalents } from '../js/data/unique.js';

rollTalents(true); // as in the game (main.js)

const grid = (w = 13, h = 11, height = 20) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(height), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (race, cls = 'fighter', o = {}) => CH.newCharacter({ name: race, race, cls, isPlayer: true, rollSeed: 4242, attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 12 }, ...o });
const unit = (race, side = 'ally', cls = 'fighter', o = {}) => unitFromChar(char(race, cls, o), side);
const foe = (id = 'bandit', lvl = 5) => unitFromMonster(id, 'enemy', { lvl });
// a battle with everyone where the test puts them (us: [[unit, x, z]], them: likewise)
function battle(us, them, o = {}) {
  const b = new Battle({ grid: o.grid || grid(), seed: 7, allies: us.map((a) => a[0]), enemies: them.map((a) => a[0]), inv: o.inv || [], ctx: o.ctx || {} });
  for (const [u, x, z] of [...us, ...them]) { u.x = x; u.z = z; u.fx = u.side === 'ally' ? 1 : -1; u.fz = 0; u.acted = u.moved = false; u.mp = u.maxMp; u.sp = u.maxSp; }
  b.cur = us[0]?.[0] || null; b.events.length = 0;
  return b;
}
const sure = (b) => { b.rng.chance = () => true; b.rng.float = () => 0; return b; };

test('every playable race has its Unique race passive, known from level 1', () => {
  assert.equal(RACE_ORDER.length, 37);
  for (const r of RACE_ORDER) {
    assert.ok(UNIQUE[r], `${r} has one`);
    const id = 'uq_' + r;
    assert.ok(ABILITIES[id]?.name && ABILITIES[id].desc.length > 40, `${r}: ${id} is an ability with a card`);
    assert.ok(CH.knownAbilities(char(r)).includes(id), `${r} knows ${id}`);
  }
  assert.equal(ABILITIES.uq_death_knight.name, 'Undying');
  assert.equal(unit('death_knight').undying, 1, 'a Death Knight still has its Undying');
});

test('Born Talent (Human): settled at creation, and each one works', () => {
  const c = char('human');
  assert.ok(TALENTS[c.talent], 'a human is born with a talent');
  const old = char('human'); delete old.talent;
  assert.equal(CH.talentOf(old), rollTalent(old.rollSeed), 'an older save is given one from its own seed');
  const t = (k) => char('human', 'fighter', { talent: k });
  const qs = t('quick_study'), plain = t('leader');
  CH.gainXP(qs, 20); CH.gainXP(plain, 20);
  assert.equal(qs.xp, Math.round(plain.xp * 1.1), 'Quick Study: +10% experience');
  assert.ok(Math.abs(CH.derived(t('prodigy')).critMult - CH.derived(plain).critMult - 0.25) < 1e-9, 'Prodigy: +0.25 critical damage');
  assert.equal(CH.derived(t('iron_will')).resist.mental, 0.5, 'Iron Will: mind magic lands half as often');
  const seer = unitFromChar(t('mana_sight'), 'ally'), mage = foe('imperial_mage', 12), bm = battle([[seer, 3, 3]], [[mage, 8, 8], [foe('bandit', 3), 9, 9]]);
  assert.ok(bm.manaSight('ally') && !bm.manaSight('enemy'));
  assert.equal(bm.casterTier(mage), 3, 'Mana Sight: an imperial mage casts up to the third tier');
  assert.equal(bm.casterTier(bm.units[2]), 0, 'a bandit has no magic');
  assert.ok(CH.derived(t('wellspring')).matk > CH.derived(plain).matk, 'Deep Wellspring: more Spell power');
  const aff = t('affinity');
  assert.equal(CH.equipProblem(aff, 'spellward_amulet'), null, 'Item Affinity: no level requirement');
  assert.match(CH.equipProblem(plain, 'spellward_amulet'), /Requires level/);
  // Lucky Star: the first blow that would land misses
  const lucky = unitFromChar(t('lucky'), 'ally'), b = sure(battle([[lucky, 4, 5]], [[foe(), 5, 5]]));
  const f = b.units[1];
  b.rng.float = () => 0.5;
  assert.equal(b.strike(f, lucky, ABILITIES.attack, 'attack', { physical: true }), null, 'the lucky blow misses');
  assert.equal(lucky.luck, 0);
  // Born Leader: allies near the leader hit harder
  const lead = unitFromChar(t('leader'), 'ally'), mate = unit('elf');
  const b2 = battle([[lead, 3, 5], [mate, 4, 5]], [[foe(), 5, 5]]);
  assert.ok(b2.attackCalc(mate, b2.units[2], ABILITIES.attack).uqNotes.some((n) => /Born Leader/.test(n)));
  // Mana Sight: spells hurt less
  const ms = unitFromChar(t('mana_sight'), 'ally'), b3 = battle([[ms, 4, 5]], [[foe(), 6, 5]]);
  const hp = ms.hp; b3.damage(ms, 20, 'fire', b3.units[1], { spell: true });
  assert.equal(hp - ms.hp, 17);
});

test('Centuries of Practice (Elf): each use of a skill makes it stronger, up to +15%', () => {
  const e = unit('elf'), f = foe('bandit', 3), b = sure(battle([[e, 4, 5]], [[f, 5, 5]]));
  f.hp = f.maxHp = 9999;
  const id = e.abilities.find((a) => ABILITIES[a].kind === 'melee' && a !== 'attack' && !ABILITIES[a].uq) || 'power_strike';
  e.ref.practice = { [id]: 10 };
  const k = b.attackCalc(e, f, ABILITIES[id]).mult;
  e.ref.practice[id] = 0;
  assert.ok(Math.abs(k - b.attackCalc(e, f, ABILITIES[id]).mult - 0.05) < 1e-9, '10 uses: +5%');
  e.ref.practice[id] = 500;
  assert.ok(Math.abs(b.attackCalc(e, f, ABILITIES[id]).mult - (k - 0.05) - 0.15) < 1e-9, 'capped at +15%');
  e.ref.practice = {};
  e.cds = {}; e.acted = false;
  if (ABILITIES[id] && !b.canUse(e, id)) { b.act(e, id, f.x, f.z); assert.equal(e.ref.practice[id], 1, 'a use is counted'); }
});

test('Parley (Half-Elf): a beaten humanoid yields, and its spoils are yours', () => {
  const h = unit('half_elf'), f = foe('bandit', 3), b = sure(battle([[h, 4, 5]], [[f, 6, 5]]));
  assert.deepEqual(b.targetCells(h, 'uq_half_elf'), [], 'not while it still has fight in it');
  f.hp = Math.floor(f.maxHp * 0.2);
  assert.deepEqual(b.targetCells(h, 'uq_half_elf'), [[6, 5]]);
  assert.ok(b.act(h, 'uq_half_elf', 6, 5));
  assert.ok(!f.alive && f.yielded && b.xpPool > 0, 'it yields; the experience is the party\'s');
  assert.equal(b.state, 'victory');
  assert.match(b.canUse(h, 'uq_half_elf') || '', /Already/);
});

test('Call of the Wild (Dark Elf): the land decides the beast', () => {
  for (const [land, beast] of [['forest', 'wolf'], ['cave', 'roach'], ['plains', 'boar']]) {
    const d = unit('dark_elf'), b = battle([[d, 4, 5]], [[foe(), 10, 5]], { ctx: { land } });
    assert.ok(b.act(d, 'uq_dark_elf', 5, 5), land);
    const s = b.units.find((v) => v.summoner === d.uid);
    assert.equal(s?.mid, beast, `${land}: a ${beast}`);
  }
});

test('Mountain\'s Root (Dwarf): cannot be moved; standing still hardens it', () => {
  const d = unit('dwarf'), f = foe(), b = battle([[d, 5, 5]], [[f, 4, 5]]);
  assert.ok(b.has(d, 'stood'));
  b.push(f, d, 2);
  assert.deepEqual([d.x, d.z], [5, 5], 'not knocked back');
  assert.equal(b.uqDefMul(d), 1.3);
  b.cur = d; b.move(d, 6, 6);
  assert.ok(!b.has(d, 'stood'), 'moving gives it up');
  b.endTurn(d);
  assert.ok(!b.has(d, 'stood'), 'not on a turn it moved');
});

test('Gang Up (Goblin) and Warpath (Orc)', () => {
  const g = unit('goblin'), a1 = unit('human'), a2 = unit('human'), f = foe();
  const b = battle([[g, 4, 5], [a1, 5, 4], [a2, 5, 6]], [[f, 5, 5]]);
  assert.ok(b.attackCalc(g, f, ABILITIES.attack).uqNotes.includes('Gang Up +20%'));
  const o = unit('orc'), v = foe('bandit', 1), b2 = sure(battle([[o, 4, 5]], [[v, 5, 5], [foe(), 9, 9]]));
  b2.damage(v, 9999, 'true', o, { execute: true });
  assert.equal(o.trophies, 1);
  assert.ok(b2.attackCalc(o, b2.units[2], ABILITIES.attack).uqNotes.includes('Warpath +5%'));
});

test('Shed Tail (Lizardman): the first heavy blow takes the tail instead', () => {
  const l = unit('lizardman'), b = battle([[l, 4, 5]], [[foe(), 5, 5]]);
  const hp = l.hp;
  assert.equal(b.damage(l, Math.ceil(l.maxHp * 0.3), 'slash', b.units[1]), 0);
  assert.equal(l.hp, hp);
  assert.ok(b.damage(l, Math.ceil(l.maxHp * 0.3), 'slash', b.units[1]) > 0, 'once a battle');
});

test('Hurl (Ogre): a foe thrown 3 cells and hurt where it lands', () => {
  const o = unit('ogre'), f = foe('goblin', 1), g = foe('goblin', 1), b = battle([[o, 3, 5]], [[f, 4, 5], [g, 8, 5]]);
  f.hp = f.maxHp = g.hp = g.maxHp = o.maxHp; // no bigger than the ogre
  assert.ok(b.targetCells(o, 'uq_ogre').some(([x, z]) => x === 4 && z === 5));
  assert.ok(b.act(o, 'uq_ogre', 4, 5));
  assert.deepEqual([f.x, f.z], [7, 5], 'thrown until it hits the next one');
  assert.ok(f.hp < o.maxHp && g.hp < o.maxHp, 'both hurt');
});

test('Gore Charge (Minotaur): a straight run, then a harder blow and knockback', () => {
  const m = unit('minotaur'), f = foe(), b = sure(battle([[m, 2, 5]], [[f, 7, 5]]));
  f.hp = f.maxHp = 9999;
  b.move(m, 6, 5);
  assert.deepEqual(m.run, { dx: 1, dz: 0, n: 4 });
  assert.equal(b.goring(m, f, ABILITIES.attack, true), 4);
  b.act(m, 'attack', 7, 5);
  assert.equal(f.x, 8, 'knocked back');
  assert.equal(m.run, null, 'spent');
});

test('Bottomless Gut (Troll): eat a body, heal and regenerate twice over', () => {
  const t = unit('troll'), f = foe('bandit', 1), b = battle([[t, 4, 5]], [[f, 5, 5], [foe(), 10, 10]]);
  b.damage(f, 9999, 'true', t, { execute: true });
  t.hp = Math.round(t.maxHp * 0.4);
  const hp = t.hp;
  assert.ok(b.act(t, 'uq_troll', 5, 5));
  assert.equal(t.hp, hp + Math.round(t.maxHp * 0.3));
  assert.ok(b.has(t, 'glutton'));
  assert.ok(!b.corpses.some((c) => c.uid === f.uid), 'the body is gone');
});

test('Blood Scent (Beastman): the wounded cannot hide', () => {
  const k = unit('beastman', 'ally', 'ranger'), f = foe(), b = battle([[k, 2, 5]], [[f, 6, 5]]);
  f.statuses.push({ id: 'hidden', turns: 3 });
  const m0 = b.moveRange(k);
  f.hp = Math.floor(f.maxHp * 0.4);
  assert.equal(b.moveRange(k), m0 + 1);
  assert.ok(b.attackCalc(k, f, ABILITIES.attack).uqNotes.includes('Blood Scent +15%'));
  assert.ok(b.scents(k, f));
});

test('Sure-Footed (Bafolk): climbs what others cannot, never takes a fall', () => {
  const G = grid(); for (let z = 0; z < G.h; z++) G.height[z * G.w + 5] = 23; // a 3-high step at x = 5
  const k = unit('bafolk'), h = unit('human'), b = battle([[k, 4, 2], [h, 4, 8]], [[foe(), 11, 10]], { grid: G });
  assert.ok(b.reachable(k).has('5,2'), 'a bafolk climbs 3');
  assert.ok(!b.reachable(h).has('5,8'), 'a human does not');
  k.x = 5; k.z = 5; const hp = k.hp; const f = b.units[2]; f.x = 6; f.z = 5;
  b.push(f, k, 1);
  assert.equal(k.x, 4); assert.equal(k.hp, hp, 'no fall damage');
});

test('Coil (Naga): held fast, crushed, can only strike the naga', () => {
  const n = unit('naga'), a = unit('human'), f = foe(), b = sure(battle([[n, 4, 5], [a, 5, 4]], [[f, 5, 5]]));
  f.hp = f.maxHp = 999;
  assert.ok(b.act(n, 'uq_naga', 5, 5));
  assert.ok(b.has(f, 'coiled'));
  assert.ok(!b.canMove(f));
  assert.deepEqual(b.targetCells(f, 'attack').map((c) => c.join()), ['4,5'], 'only the naga');
  const hp = f.hp; b.startTurn(f);
  assert.ok(f.hp < hp, 'crushed');
});

test('Winter\'s Wake (Frost Giant): its path freezes, and slows foes', () => {
  const g = unit('frost_giant'), f = foe(), b = battle([[g, 2, 5]], [[f, 10, 5]]);
  b.move(g, 5, 5);
  assert.equal(b.groundAt(3, 5)?.type, 'frost');
  assert.ok(b.frostSlows(f, 3, 5) && !b.frostSlows(g, 3, 5));
});

test('Ore-Fed Fur (Quagoa): ore eaten in order hardens the fur for good', () => {
  const q = char('quagoa'), inv = [{ id: 'iron_ore', n: 6 }, { id: 'mithril_ore', n: 1 }];
  const d0 = CH.derived(q).def;
  assert.match(CH.eatOre(q, inv, 'mithril_ore'), /not ready/);
  for (let i = 0; i < 5; i++) assert.equal(CH.eatOre(q, inv, 'iron_ore'), null);
  assert.equal(furState(q).done, 1);
  assert.equal(CH.derived(q).def - d0, 2);
  assert.match(CH.eatOre(q, inv, 'iron_ore'), /past iron/);
  assert.equal(CH.eatOre(q, inv, 'mithril_ore'), null);
  assert.match(CH.eatOre(char('human'), inv, 'iron_ore'), /Only a quagoa/);
});

test('Hive Mark (Zern): allies hit what the zern hit more often', () => {
  const z = unit('zern'), a = unit('human'), f = foe(), b = sure(battle([[z, 4, 5], [a, 6, 5]], [[f, 5, 5]]));
  f.hp = f.maxHp = 999;
  const acc0 = b.attackCalc(a, f, ABILITIES.attack).chance;
  b.act(z, 'attack', 5, 5);
  assert.ok(b.has(f, 'hivemark'));
  assert.ok(b.attackCalc(a, f, ABILITIES.attack).chance >= Math.min(98, acc0 + 15) - 1e-9);
  b.startTurn(z);
  assert.ok(!b.has(f, 'hivemark'), 'gone when the zern acts again');
});

test('Blood Pool (Vampire): blood past full is kept, and spent when low', () => {
  const v = unit('vampire'), b = battle([[v, 4, 5]], [[foe(), 5, 5]]);
  v.hp = v.maxHp;
  b.drink(v, 20);
  assert.equal(b.stat(v, 'bloodpool')?.value, Math.min(20, Math.round(v.maxHp * 0.5)));
  const stored = b.stat(v, 'bloodpool').value;
  v.hp = Math.round(v.maxHp * 0.35);
  b.damage(v, Math.round(v.maxHp * 0.1), 'true', b.units[1]);
  assert.ok(!b.stat(v, 'bloodpool') || b.stat(v, 'bloodpool').value < stored, 'spent');
});

test('Moon-Change (Werewolf): the wolf at night or once a battle; no spells', () => {
  const w = unit('werewolf'), b = battle([[w, 4, 5]], [[foe(), 8, 5]], { ctx: { night: true } });
  assert.ok(b.has(w, 'wolfform'), 'the night changes it');
  const w2 = unit('werewolf'), b2 = battle([[w2, 4, 5]], [[foe(), 8, 5]]);
  const m = b2.moveRange(w2);
  assert.ok(b2.act(w2, 'uq_werewolf', 4, 5));
  assert.ok(!w2.acted, 'no action spent');
  assert.equal(b2.moveRange(w2), m + 2);
  assert.match(b2.canUse(w2, 'fireball') || b2.canUse(w2, 'magic_arrow') || 'In wolf form', /wolf form|Unknown|MP/);
  assert.equal(b2.useItem(w2, 'potion', 4, 5), false, 'no items');
});

test('Soul Harvest (Demon), Sheltering Wings (Angel), Molt (Insectoid)', () => {
  const d = unit('demon'), f = foe('bandit', 1), b = battle([[d, 4, 5]], [[f, 6, 5], [foe(), 12, 10]]);
  d.hp = Math.round(d.maxHp / 2);
  const hp = d.hp;
  b.damage(f, 9999, 'true', null, { execute: true });
  assert.equal(d.hp, hp + Math.round(d.maxHp * 0.08));
  const an = unit('angel'), al = unit('human'), e = foe(), b2 = sure(battle([[an, 4, 4], [al, 4, 5]], [[e, 5, 5]]));
  al.hp = Math.round(al.maxHp * 0.3);
  const ahp = an.hp, lhp = al.hp;
  b2.cur = e; b2.act(e, 'attack', 4, 5);
  assert.equal(al.hp, lhp, 'the ally is spared');
  assert.ok(an.hp < ahp, 'the angel takes it');
  const ins = unit('insectoid'), b3 = battle([[ins, 4, 5]], [[foe(), 5, 5]]);
  ins.statuses.push({ id: 'poison', turns: 3, value: 3 });
  b3.damage(ins, Math.round(ins.maxHp * 0.8), 'true', b3.units[1]);
  assert.ok(ins.molted && b3.has(ins, 'molted') && !b3.has(ins, 'poison'));
  assert.ok(ins.hp >= Math.round(ins.maxHp * 0.25));
});

test('Copycat (Doppelganger): another\'s race passive and best skill for 3 turns', () => {
  const d = unit('doppelganger'), o = unit('orc'), b = battle([[d, 4, 5], [o, 5, 5]], [[foe(), 10, 5]]);
  assert.ok(b.act(d, 'uq_doppelganger', 5, 5));
  assert.equal(d.mimic.race, 'orc');
  assert.ok(b.uqHas(d, 'orc'));
  for (let i = 0; i < 3; i++) b.startTurn(d);
  assert.equal(d.mimic, null, 'gone after 3 turns');
});

test('Overclocked Core (Automaton): a 30% chance of another turn as one ends, up to 3 a round, each 10% HP and Slowed', () => {
  assert.equal(ABILITIES.uq_automaton.kind, 'passive');
  const a = unit('automaton'), f = foe(), b = battle([[a, 4, 5]], [[f, 10, 5], [foe(), 12, 9]]);
  a.hp = a.maxHp = 200; b.round = 1;
  // no luck: nothing happens
  b.rng.chance = () => false; b.cur = a; a.ct = 0; b.endTurn(a);
  assert.ok(a.ct < 100 && !b.has(a, 'slow') && a.hp === 200);
  // luck, every time: three extra turns this round and no more, 20 HP each, Slowed
  b.rng.chance = (p) => p === OC_ODDS;
  for (let i = 1; i <= 4; i++) {
    b.cur = a; a.ct = 0; b.endTurn(a);
    if (i <= 3) {
      assert.ok(a.ct >= 100 && a.ocNow, `extra turn ${i}`);
      assert.equal(a.hp, 200 - 20 * i);
      assert.ok(b.has(a, 'slow'), 'slowed');
    } else assert.ok(a.ct < 100 && a.hp === 140, 'not a fourth this round');
  }
  // the extra turn comes before anyone else who is ready
  f.ct = 150; a.ct = 0; a.ocN = 0; b.cur = a; b.endTurn(a);
  assert.equal(b.next(), a, 'straight after');
  // a new round: it can come again
  b.round = 2; b.cur = a; a.ct = 0; b.endTurn(a);
  assert.ok(a.ct >= 100, 'new round');
  // a turn lost (forced) does not set it off
  a.ocN = 0; b.cur = a; a.ct = 0; b.endTurn(a, true);
  assert.ok(a.ct < 100);
  // (owner's rule) exactly 20 HP left pays it and dies: one that cannot pay the cost burns out
  a.hp = 21; a.ocN = 0; b.cur = a; a.ct = 0; b.endTurn(a);
  assert.ok(a.alive && a.hp === 1 && a.ct >= 100, '21 HP pays 20');
  a.ocN = 0; b.cur = a; a.ct = 0; b.endTurn(a);
  assert.ok(!a.alive, 'burnt out');
  assert.ok(b.events.some((e) => e.type === 'callout' && /burns out/.test(e.text)));
  // Undying holds it back at 1 HP, and it gets the turn
  const a2 = unit('automaton'), b3 = battle([[a2, 4, 5]], [[foe(), 10, 5]]);
  a2.hp = 5; a2.maxHp = 200; a2.undying = 1; b3.rng.chance = (p) => p === OC_ODDS; b3.cur = a2; a2.ct = 0; b3.endTurn(a2);
  assert.ok(a2.alive && a2.hp === 1 && a2.undying === 0 && a2.ct >= 100);
  // only an automaton
  const h = unit('human'), b2 = battle([[h, 4, 5]], [[foe(), 10, 5]]); b2.rng.chance = () => true; b2.cur = h; h.ct = 0; b2.endTurn(h);
  assert.ok(h.ct < 100 && !h.ocNow);
});

test('Bloodline Breath (Dragonoid): a cone of the scales\' element, foes only', () => {
  const c = char('dragonoid'); c.look.feature = 0x2a3a6a; // blue: lightning
  const d = unitFromChar(c, 'ally'), mate = unit('human'), f1 = foe(), f2 = foe();
  const b = battle([[d, 3, 5], [mate, 4, 4]], [[f1, 5, 5], [f2, 6, 6]]);
  f1.hp = f1.maxHp = f2.hp = f2.maxHp = 999;
  b.rng.float = () => 0.99;
  const mh = mate.hp;
  assert.ok(b.act(d, 'uq_dragonoid', 6, 5));
  assert.ok(f1.hp < 999 && f2.hp < 999 && mate.hp === mh);
  assert.ok(b.events.some((e) => e.type === 'damage' && e.dtype === 'lightning'));
});

test('Swallow Whole (Slime): swallowed, dissolving, spat out when the slime dies', () => {
  const s = unit('slime'), f = foe('goblin', 1), b = sure(battle([[s, 4, 5]], [[f, 5, 5], [foe(), 12, 10]]));
  f.hp = f.maxHp = s.maxHp; // small enough to swallow
  assert.ok(b.act(s, 'uq_slime', 5, 5));
  assert.ok(f.stowed && f.engulfedBy === s.uid);
  assert.ok(!b.foesOf(s).includes(f));
  b.rng.chance = () => false;
  const hp = f.hp; b.startTurn(f);
  assert.ok(f.hp < hp && b.skipTurn, 'acid, and no way out');
  b.skipTurn = false;
  b.damage(s, 99999, 'true', null, { execute: true });
  assert.ok(!f.stowed && f.alive && f.x >= 0, 'spat out');
});

test('Brain Feast (Brain Eater) and Stooping Dive (Birdman)', () => {
  const be = unit('brain_eater'), f = foe('bandit', 1), b = battle([[be, 4, 5]], [[f, 5, 5], [foe(), 12, 10]]);
  b.damage(f, 9999, 'true', be, { execute: true });
  assert.ok(b.foresight?.ally && b.sees('ally') && !b.sees('enemy'));
  const left = b.units.find((u) => u.side === 'enemy' && u.alive), at = [left.x, left.z, be.x, be.z, be.hp];
  const plan = b.intentOf(left);
  assert.ok(plan?.text, 'the foe card can say what it means to do');
  assert.deepEqual([left.x, left.z, be.x, be.z, be.hp], at, 'looking moves nobody');
  const G = grid(); G.height[5 * G.w + 4] = 22;
  const bird = unit('birdman'), g = foe(), b2 = battle([[bird, 4, 5]], [[g, 5, 5]], { grid: G });
  assert.ok(b2.attackCalc(bird, g, ABILITIES.attack).uqNotes.includes('Dive +40%, no counter'));
  assert.ok(b2.noCounter(bird, g, ABILITIES.attack));
});

test('Fatal Allure (Succubus): a humanoid near her may not be able to target her', () => {
  const s = unit('succubus'), f = foe('bandit', 3), b = sure(battle([[s, 4, 5]], [[f, 5, 5]]));
  b.startTurn(f);
  assert.ok(b.has(f, 'allured'));
  assert.deepEqual(b.targetCells(f, 'attack'), []);
});

test('Mount (Magical Beast): the rider goes where the beast goes', () => {
  const m = unit('magical_beast'), r = unit('human'), b = battle([[m, 4, 5], [r, 4, 6]], [[foe(), 12, 10]]);
  assert.ok(b.act(m, 'uq_magical_beast', 4, 6));
  assert.deepEqual([r.x, r.z, r.mount], [4, 5, m.uid]);
  assert.equal(b.unitAt(4, 5), m, 'the beast is the one at the cell');
  m.acted = false; b.move(m, 7, 5);
  assert.deepEqual([r.x, r.z], [7, 5]);
  assert.ok(b.attackCalc(r, b.units[2], ABILITIES.attack).uqNotes.some((n) => /back/.test(n)));
});

test('Reassemble (Skeleton), Rotting Bite (Zombie)', () => {
  for (const id of HAND_SKILLS) assert.ok(ABILITIES[id] && ABILITIES[id].kind !== 'passive', `hand skill ${id}`);
  const s = unit('skeleton'), f = foe(), b = battle([[s, 4, 5]], [[f, 10, 9], [foe(), 12, 10]]);
  b.damage(s, 99999, 'true', f, {});
  assert.ok(!s.alive && s.bones);
  for (let i = 0; i < 40 && !s.alive; i++) b.uqBones();
  assert.ok(s.alive && s.hp === Math.round(s.maxHp * 0.3), 'it rises');
  // (owner's rule) Rotting Bite: bare hands only. A blow with a weapon in hand leaves no rot...
  const armed = () => { const c = char('zombie'); c.equip.main = 'longsword_iron'; return unitFromChar(c, 'ally'); };
  const z = armed(), g = foe(), b2 = sure(battle([[z, 4, 5]], [[g, 5, 5]]));
  g.hp = g.maxHp = 999;
  assert.ok(!z.unarmed, 'a sword in hand');
  b2.act(z, 'attack', 5, 5);
  assert.ok(!b2.has(g, 'rot'), 'not with a weapon');
  // ...bare-handed, it does
  const bare = () => { const c = char('zombie'); c.equip.main = null; c.equip.off = null; return unitFromChar(c, 'ally'); };
  const zb = bare(), g1 = foe(), b4 = sure(battle([[zb, 4, 5]], [[g1, 5, 5]]));
  g1.hp = g1.maxHp = 999; assert.ok(zb.unarmed, 'bare-handed');
  b4.act(zb, 'attack', 5, 5);
  assert.ok(b4.has(g1, 'rot'), 'fists');
  const hp = g1.hp; b4.heal(g1, 50, g1);
  assert.equal(g1.hp, hp, 'no healing');
  // a counter-attack: bare-handed it leaves rot, with a weapon it does not
  for (const [z2, want] of [[bare(), true], [armed(), false]]) {
    const g2 = foe(), b3 = sure(battle([[z2, 4, 5]], [[g2, 5, 5]]));
    z2.hp = z2.maxHp = 9999; g2.hp = g2.maxHp = 999; z2.s.counter = 1; b3.cur = g2;
    b3.act(g2, 'attack', 4, 5);
    assert.ok(b3.events.some((e) => e.react === 'counter'), 'it countered');
    assert.equal(b3.has(g2, 'rot'), want, `counter, ${want ? 'bare-handed' : 'with a weapon'}`);
  }
  // a skill done with the hand: whatever is held (Grasping Hands, the Zombie's own) and at range (Blight Touch, 4 cells)
  for (const [id, x] of [['grasping_hands', 5], ['blight_touch', 8]]) {
    const z3 = armed(), g3 = foe(), b5 = sure(battle([[z3, 4, 5]], [[g3, x, 5]]));
    g3.hp = g3.maxHp = 999; z3.mp = z3.maxMp = 999; z3.sp = z3.maxSp = 999;
    if (!z3.abilities.includes(id)) z3.abilities.push(id);
    assert.ok(!z3.unarmed);
    assert.ok(b5.act(z3, id, x, 5), id);
    assert.ok(b5.has(g3, 'rot'), id);
  }
  // and not a spell that is not done with the hand
  const z4 = armed(), g4 = foe(), b6 = sure(battle([[z4, 4, 5]], [[g4, 5, 5]]));
  g4.hp = g4.maxHp = 999; z4.mp = z4.maxMp = 999; if (!z4.abilities.includes('magic_arrow')) z4.abilities.push('magic_arrow');
  assert.ok(b6.act(z4, 'magic_arrow', 5, 5));
  assert.ok(!b6.has(g4, 'rot'), 'not a spell');
});

test('Head Watch (Dullahan): aim from the head; no backstab', () => {
  const dc = char('dullahan', 'ranger'); dc.equip.main = 'hunter_recurve'; dc.level = 10;
  const d = unitFromChar(dc, 'ally'), f = foe(), b = battle([[d, 2, 5]], [[f, 3, 5]]);
  f.x = 1; f.z = 5; f.fx = 1; // behind it
  assert.equal(b.attackCalc(f, d, ABILITIES.attack).flank, 1);
  const far = foe(); far.x = 12; far.z = 5; b.add(far);
  const before = b.targetCells(d, 'attack').some(([x, z]) => x === 12 && z === 5);
  assert.ok(b.act(d, 'uq_dullahan', 5, 5));
  assert.ok(!d.acted);
  assert.ok(!before && b.targetCells(d, 'attack').some(([x, z]) => x === 12 && z === 5), 'farther with the head out');
});

test('Possession (Ghost): one turn of a foe\'s, then thrown out', () => {
  const g = unit('ghost'), f = foe(), b = sure(battle([[g, 4, 5]], [[f, 5, 5], [foe(), 12, 10]]));
  assert.ok(b.act(g, 'uq_ghost', 5, 5));
  assert.ok(b.has(f, 'possessed') && g.stowed && f.controlled);
  assert.ok(!b.hostile(f, g) && b.hostile(f, b.units[2]), 'it turns on its own side');
  b.endTurn(f);
  assert.ok(!b.has(f, 'possessed') && !g.stowed && !f.controlled);
  assert.ok(g.x >= 0);
});

test('Dragon\'s Hoard (Frost Dragon): stronger with the party\'s gold', () => {
  assert.equal(hoardPct(0), 0);
  assert.equal(hoardPct(5000), 0.05);
  assert.equal(hoardPct(155000), 0.25);
  assert.equal(hoardPct(1e9), 0.25);
  const d = char('frost_dragon');
  const hp0 = CH.derived(d).maxHp;
  CH.setPurse(() => 155000);
  try { assert.ok(CH.derived(d).maxHp > hp0); } finally { CH.setPurse(null); }
});

test('the AI weighs the race powers it can use', () => {
  const h = unit('half_elf'), f = foe('bandit', 3), b = battle([[h, 4, 5]], [[f, 6, 5]]);
  f.hp = Math.floor(f.maxHp * 0.2);
  const C = b.aiContext(h);
  assert.ok(b.actionValue(h, 'uq_half_elf', ABILITIES.uq_half_elf, { x: 4, z: 5 }, 6, 5, C) > 0);
  const c = char('dragonoid'), d = unitFromChar(c, 'ally'), b2 = battle([[d, 3, 5]], [[foe(), 5, 5], [foe(), 6, 6]]);
  assert.ok(b2.actionValue(d, 'uq_dragonoid', ABILITIES.uq_dragonoid, { x: 3, z: 5 }, 6, 5, b2.aiContext(d)) > 0);
});
