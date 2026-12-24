// The battle AI plays each class the way it is meant to be played: rangers keep their distance and
// shoot, healers heal whoever is in most danger, the hurt drink potions, area spells spare allies, and
// whole auto-run parties win fights they should win without throwing lives away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster, cheb, sideOf } from '../js/rpg/combat.js';
import { ABILITIES } from '../js/data/abilities.js';
import { newCharacter, addClassLevel, gainXP, spendAttr } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { OLD } from './when.mjs';

function flatGrid(w = 13, h = 11, hgt = 20) {
  return { w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(hgt), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) };
}
const KEY = { fighter: 'str', warrior: 'str', ranger: 'dex', thief: 'dex', cleric: 'wis', mage: 'int', monk: 'dex', druid: 'wis' };
const hero = (cls, lvl = 1, equip) => {
  const c = newCharacter({ fixedKit: true, name: cls, race: 'human', cls, equip: equip || startingKit('human', cls).equip, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 10, [KEY[cls]]: 16 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0; c.hp = 9999; c.mp = 9999; c.sp = 9999;
  return c;
};
const ally = (cls, lvl, equip) => { const u = unitFromChar(hero(cls, lvl, equip), 'ally', { controlled: false }); u.cls = cls; return u; };
function setup(allies, enemies, at, inv = []) {
  const b = new Battle({ grid: flatGrid(), seed: 5, allies, enemies, inv });
  for (const [u, x, z, fx = 0, fz = 1] of at) { u.x = x; u.z = z; u.fx = fx; u.fz = fz; }
  b.events = [];
  return b;
}
const turnOf = (b, u) => { b.cur = u; u.moved = false; u.acted = false; u.extraMove = 0; };
const acts = (b, u) => b.events.filter((e) => e.type === 'act' && e.uid === u.uid && !e.react);

test('a ranger caught in melee steps back out of reach and shoots', () => {
  const r = ally('ranger', 3), f = ally('fighter', 3);
  const g = unitFromMonster('goblin', 'enemy', { lvl: 3 });
  g.hp = g.maxHp = 300;
  const b = setup([r, f], [g], [[r, 6, 5], [f, 2, 2], [g, 6, 6, 0, -1]]);
  turnOf(b, r);
  b.runAI(r);
  const a = acts(b, r);
  assert.ok(a.length, 'it acted');
  assert.ok(['attack', 'aimed_shot', 'pinning_shot', 'hunters_mark'].includes(a[0].ability) || ABILITIES[a[0].ability].kind === 'ranged', 'used its bow: ' + a[0].ability);
  assert.ok(cheb(r.x, r.z, g.x, g.z) >= 2, `ended out of the goblin's reach (at ${r.x},${r.z})`);
});

test('a ranger with a clear shot shoots first and then backs away, keeping its distance', () => {
  const r = ally('ranger', 3), f = ally('fighter', 3);
  const gs = [0, 1, 2].map(() => unitFromMonster('goblin', 'enemy', { lvl: 3 }));
  for (const g of gs) g.hp = g.maxHp = 300;
  const b = setup([r, f], gs, [[r, 6, 4], [f, 6, 5], [gs[0], 5, 7, 0, -1], [gs[1], 6, 7, 0, -1], [gs[2], 7, 7, 0, -1]]);
  turnOf(b, r);
  b.runAI(r);
  assert.ok(acts(b, r).length, 'it shot');
  const near = Math.min(...gs.map((g) => cheb(r.x, r.z, g.x, g.z)));
  assert.ok(near >= 3, 'at least three cells from the nearest goblin: ' + near);
});

test('a badly hurt character with no healer drinks a potion instead of trading blows', () => {
  const w = ally('warrior', 3);
  const gs = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 4 }));
  const b = setup([w], gs, [[w, 6, 5], [gs[0], 6, 6, 0, -1], [gs[1], 7, 6, -1, -1]], [{ id: 'potion_minor', n: 2 }]);
  w.hp = Math.round(w.maxHp * 0.22);
  turnOf(b, w);
  b.runAI(w);
  const a = acts(b, w);
  assert.equal(a[0]?.ability, 'item', 'used an item: ' + a.map((e) => e.ability));
  assert.equal(a[0].item, 'potion_minor');
  assert.equal(b.inv.find((s) => s.id === 'potion_minor')?.n, 1, 'one potion spent');
});

test('a cleric heals the ally in most danger rather than attacking or topping up a scratch', () => {
  const c = ally('cleric', 3), f = ally('fighter', 3), m = ally('mage', 3);
  if (!c.abilities.some((a) => ABILITIES[a]?.kind === 'heal')) c.abilities.push('light_healing'); // (chosen, in the class tree)
  const gs = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 3 }));
  const b = setup([c, f, m], gs, [[c, 5, 3], [f, 3, 5], [m, 7, 5], [gs[0], 7, 6, 0, -1], [gs[1], 8, 6, -1, -1]]);
  f.hp = f.maxHp - 3; // scratched
  m.hp = Math.round(m.maxHp * 0.3); // in trouble, with goblins next to them
  turnOf(b, c);
  b.runAI(c);
  const a = acts(b, c);
  assert.ok(a.length, 'acted');
  assert.equal(ABILITIES[a[0].ability].kind, 'heal', 'healed: ' + a[0].ability);
  assert.ok(m.hp > Math.round(m.maxHp * 0.3), 'the mage got the heal');
});

test('a ghost cleric on Auto mends a living friend under a third with her faint life heals rather than conjuring a wraith', OLD, () => {
  // Undead clerics heal the living only with Faint Light Healing and Faint Cure Wounds, half their dark heals. Weighed HP
  // for HP against a wraith or Dark Cure on a foe, they never won, and a ghost cleric watched her party bleed.
  const gc = newCharacter({ fixedKit: true, name: 'ghost', race: 'ghost', cls: 'cleric', equip: startingKit('ghost', 'cleric').equip, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 16, cha: 10 } });
  for (let i = 1; i < 15; i++) { gainXP(gc, 1e6); addClassLevel(gc, 'cleric'); }
  gc.pendingLevels = 0; gc.hp = 9999; gc.mp = 9999;
  const c = unitFromChar(gc, 'ally', { controlled: false });
  const f = ally('fighter', 15), r = ally('ranger', 15);
  const gs = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 15 }));
  for (const g of gs) g.hp = g.maxHp = 300;
  const b = setup([c, f, r], gs, [[c, 1, 2], [r, 2, 3], [f, 6, 6], [gs[0], 2, 1], [gs[1], 7, 6]]);
  assert.equal(c.style, 'support');
  assert.ok(c.abilities.includes('faint_cure'), 'has the faint life heals');
  f.hp = Math.round(f.maxHp * 0.3);
  turnOf(b, c);
  b.runAI(c);
  const a = acts(b, c);
  assert.ok(a.length, 'acted');
  assert.ok(['faint_light', 'faint_cure'].includes(a[0].ability), 'mended the fighter: ' + a[0].ability);
  assert.ok(f.hp > Math.round(f.maxHp * 0.3), 'the fighter got the heal');
});

test('area spells are aimed so they do not catch allies', () => {
  const m = ally('mage', 9), f = ally('fighter', 9);
  const gs = [0, 1, 2, 3].map(() => unitFromMonster('goblin', 'enemy', { lvl: 8 }));
  for (const g of gs) g.hp = g.maxHp = 400;
  // the fighter is in the middle of the goblins; two more stand together away from him
  const b = setup([m, f], gs, [[m, 6, 1], [f, 4, 7], [gs[0], 3, 7], [gs[1], 5, 7], [gs[2], 9, 7], [gs[3], 9, 8]]);
  turnOf(b, m);
  const hpF = f.hp;
  b.runAI(m);
  assert.ok(acts(b, m).length, 'cast something');
  assert.equal(f.hp, hpF, 'the fighter was not caught in the blast');
});

test('auto-run parties win fair fights and rarely lose anyone', () => {
  const PARTIES = [['ranger', 'cleric', 'fighter', 'mage'], ['thief', 'druid', 'warrior', 'monk']];
  const FOES = [['goblin', 'goblin', 'goblin', 'goblin_archer', 'hobgoblin'], ['wolf', 'wolf', 'wolf', 'dire_wolf'], ['skeleton', 'skeleton', 'skeleton_archer', 'zombie']];
  let won = 0, deaths = 0, n = 0, items = 0;
  for (let k = 0; k < 6; k++) {
    const allies = PARTIES[k % 2].map((c) => ally(c, 3));
    for (const u of allies) { u.hp = u.maxHp; u.mp = u.maxMp; u.sp = u.maxSp; }
    const enemies = FOES[k % 3].map((id) => unitFromMonster(id, 'enemy', { lvl: 5 }));
    const inv = [{ id: 'potion_minor', n: 3 }, { id: 'antidote', n: 1 }];
    const b = new Battle({ grid: flatGrid(), seed: 40 + k, allies, enemies, inv });
    let g = 0;
    while (b.state === 'active' && g++ < 500) { const u = b.next(); if (!u) break; b.runAI(u); b.events.length = 0; }
    n++;
    if (b.state === 'victory') won++;
    deaths += allies.filter((u) => !u.alive).length;
    items += 4 - b.inv.reduce((s, x) => s + x.n, 0);
  }
  assert.ok(won >= 5, `won ${won}/${n}`);
  assert.ok(deaths <= 3, `party members lost: ${deaths}`);
});

// A summon is weighed by what it brings. A flat guess rated a Death Knight like a 1st-tier skeleton and below any
// damage spell, so a necromancer on Auto never raised anything and lost to the bandits it should beat.
const necro30 = () => {
  const order = ['mage', 'mage', 'skeleton', 'skeleton', 'skeleton', 'skeleton_mage', 'cleric', 'mage', 'necromancer', 'druid', 'shaman',
    ...Array(4).fill('skeleton_mage'), ...Array(5).fill('necromancer'), ...Array(10).fill('elder_lich')];
  const c = newCharacter({ fixedKit: true, name: 'Lich', race: 'skeleton', cls: 'mage', attrs: { str: 8, dex: 10, con: 12, int: 16, wis: 12, cha: 8 } });
  for (const id of order.slice(1)) { gainXP(c, 1e6); addClassLevel(c, id); while (c.attrPoints > 0) spendAttr(c, 'int'); }
  c.pendingLevels = 0; c.hp = 9999; c.mp = 9999; c.sp = 9999;
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  Object.assign(c.equip, { main: 'archmage_staff', body: 'archmage_robe' });
  return c;
};
const bandits = (n, lvl) => Array.from({ length: n }, (_, i) => { const m = unitFromMonster('bandit', 'enemy', { lvl }); m.hint = { x: 10 + (i % 3), z: 2 + i }; return m; });

test('the AI weighs a summon by what it brings: a Death Knight is worth far more than a 1st-tier skeleton', () => {
  const u = unitFromChar(necro30(), 'ally', { controlled: false });
  const b = new Battle({ grid: flatGrid(15, 11), seed: 1, allies: [u], enemies: bandits(5, 30), inv: [] });
  const C = { foes: b.units.filter((v) => v.side === 'enemy') };
  const dk = b.summonWorth(u, { name: 'dk', summon: { id: 'death_knight', n: 1, turns: 99 } }, C);
  const bones = b.summonWorth(u, { name: 'bones', summon: { id: 'skeleton', n: 1, turns: 6 } }, C);
  const pair = b.summonWorth(u, { name: 'pair', summon: { id: 'skeleton', n: 2, turns: 6 } }, C);
  assert.ok(dk > bones * 2, `Death Knight ${Math.round(dk)} vs skeleton ${Math.round(bones)}`);
  assert.ok(pair > bones * 1.5, 'two bodies are worth about twice one');
});

test('a necromancer on Auto raises its Death Knight first and wins a fight it lost before', OLD, () => {
  let won = 0, raisedFirst = 0;
  for (const seed of [1, 2, 3]) {
    const u = unitFromChar(necro30(), 'ally', { controlled: false }); u.hint = { x: 2, z: 5 };
    const es = bandits(5, 30);
    const b = new Battle({ grid: flatGrid(15, 11), seed, allies: [u], enemies: es, inv: [] });
    let first = true;
    for (let g = 0; g < 400 && b.state === 'active'; g++) {
      const cur = b.next(); if (!cur) break;
      b.runAI(cur);
      if (cur === u && first) { first = false; if (b.units.some((v) => v.alive && v.summoner === u.uid)) raisedFirst++; }
    }
    if (b.state === 'victory' || (es.every((e) => !e.alive) && u.alive)) won++;
  }
  assert.equal(raisedFirst, 3, 'raises an undead on its first turn');
  assert.ok(won >= 2, `won ${won}/3`);
});

test('dodging is weighed against the blows coming in, not the spells: no Evasion against an elder lich\'s Magic Arrows', () => {
  // two liches cast at a thief from range: their Magic Arrows never miss and their fire barely cares how quick it is,
  // so raising its evasion is worth next to nothing (thieves and rangers on Auto once spent a turn in five on it)
  const th = ally('thief', 20), liches = [0, 1].map(() => unitFromMonster('elder_lich', 'enemy', { lvl: 20 }));
  const b = setup([th], liches, [[th, 6, 2], [liches[0], 6, 7, 0, -1], [liches[1], 7, 7, 0, -1]]);
  const spells = b.harmSplit(th);
  assert.ok(spells.blows < 0.05, `blows ${spells.blows}`);
  const C = { foes: liches, look: false };
  const vsSpells = b.statusValue(th, th, 'eva_up', 1, 2, 30, C, null);
  // against wolves at its throat, all of it is blows, and evasion is worth a good deal
  const wolves = [0, 1].map(() => unitFromMonster('dire_wolf', 'enemy', { lvl: 20 }));
  const b2 = setup([ally('thief', 20)], wolves, []);
  const t2 = b2.units.find((u) => u.side === 'ally');
  t2.x = 6; t2.z = 5; wolves[0].x = 6; wolves[0].z = 6; wolves[1].x = 7; wolves[1].z = 5;
  assert.equal(b2.harmSplit(t2).blows, 1);
  const vsBlows = b2.statusValue(t2, t2, 'eva_up', 1, 2, 30, { foes: wolves, look: false }, null);
  assert.ok(vsBlows > 0 && vsSpells < vsBlows * 0.25, `against spells ${vsSpells.toFixed(1)}, against blows ${vsBlows.toFixed(1)}`);
});

// Charm and sleep end on the first blow that hurts (combat.js), so a held foe is left alone while another is fighting.
// (Auto charmed a foe and then cut at it, since it could neither dodge nor answer.)
test('Auto strikes the foe still fighting, not the one it just charmed or put to sleep', () => {
  for (const sid of ['charm', 'sleep']) {
    const w = ally('warrior', 4);
    const [held, awake] = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 4 }));
    held.hp = held.maxHp = awake.hp = awake.maxHp = 200;
    held.hp = 90; // hurt, and unable to dodge or answer: the easier target, before
    held.statuses.push({ id: sid, turns: 2, fresh: true });
    const b = setup([w], [held, awake], [[w, 6, 5], [held, 5, 6, 0, -1], [awake, 7, 6, 0, -1]]);
    turnOf(b, w);
    b.runAI(w);
    const a = acts(b, w);
    assert.ok(a.length, sid + ': it acted');
    assert.equal(a[0].tuid, awake.uid, sid + ': struck the foe still fighting');
    assert.ok(held.statuses.some((s) => s.id === sid), sid + ': the held foe is still held');
  }
});

test('with every foe held, Auto still finishes the fight', () => {
  const w = ally('warrior', 4);
  const g = unitFromMonster('goblin', 'enemy', { lvl: 4 });
  g.hp = g.maxHp = 200;
  g.statuses.push({ id: 'charm', turns: 2, fresh: true });
  const b = setup([w], [g], [[w, 6, 5], [g, 6, 6, 0, -1]]);
  turnOf(b, w);
  b.runAI(w);
  assert.ok(acts(b, w).length, 'it struck the only foe there is');
});

test('a charmed foe takes its turn against its own side, and leaves the one who charmed it alone', () => {
  const w = ally('warrior', 4);
  const [turned, mate] = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 4 }));
  turned.hp = turned.maxHp = mate.hp = mate.maxHp = 200;
  turned.statuses.push({ id: 'charm', turns: 2, fresh: true });
  // the warrior stands right beside it; its friend is two cells off
  const b = setup([w], [turned, mate], [[w, 6, 5], [turned, 6, 6, 0, -1], [mate, 6, 8, 0, -1]]);
  for (const u of b.units) u.ct = 0;
  turned.ct = 100;
  const u = b.next();
  assert.equal(u, turned, 'a charmed foe is not skipped: it acts');
  assert.ok(b.hostile(turned, mate) && !b.hostile(turned, w), 'it takes its own side for foes and the warrior for a friend');
  assert.ok(!b.hostile(mate, turned) && b.hostile(w, turned), 'the others still see it as it was');
  b.runAI(turned);
  const a = acts(b, turned);
  assert.ok(a.length, 'it struck');
  assert.equal(a[0].tuid, mate.uid, 'at its own side');
  assert.equal(w.hp, w.maxHp, 'the warrior is unhurt');
});

test('a party member charmed by a foe turns on the party, and is not the player\'s to move that turn', () => {
  const [w, f] = [ally('warrior', 4), ally('fighter', 4)];
  w.controlled = true;
  const g = unitFromMonster('goblin', 'enemy', { lvl: 4 });
  g.hp = g.maxHp = 200;
  w.statuses.push({ id: 'charm', turns: 2, fresh: true });
  const b = setup([w, f], [g], [[w, 6, 5], [f, 5, 5], [g, 6, 7, 0, -1]]);
  assert.ok(b.charmed(w), 'charmed');
  turnOf(b, w);
  b.runAI(w);
  const a = acts(b, w);
  assert.ok(a.length && a[0].tuid === f.uid, 'struck its own friend');
  assert.equal(g.hp, g.maxHp, 'and left the goblin be');
});

test('Auto goes for the foes still fighting before a stunned or frozen one', () => {
  for (const sid of ['stun', 'frozen']) {
    const w = ally('warrior', 4);
    const [held, awake] = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 4 }));
    held.hp = held.maxHp = awake.hp = awake.maxHp = 200;
    held.hp = 90;
    held.statuses.push({ id: sid, turns: 1, fresh: true });
    const b = setup([w], [held, awake], [[w, 6, 5], [held, 5, 6, 0, -1], [awake, 7, 6, 0, -1]]);
    turnOf(b, w);
    b.runAI(w);
    const a = acts(b, w);
    assert.ok(a.length, sid + ': it acted');
    assert.equal(a[0].tuid, awake.uid, sid + ': struck the foe still fighting');
  }
});

test('a charm is worth more now that the charmed one turns on its friends', () => {
  const w = ally('warrior', 4);
  const [g, mate] = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 4 }));
  const b = setup([w], [g, mate], [[w, 6, 5], [g, 6, 7, 0, -1], [mate, 6, 8, 0, -1]]);
  const C = b.aiContext(w);
  const near = b.statusValue(w, g, 'charm', 1, 2, 0, C), alone = (mate.alive = false, b.statusValue(w, g, 'charm', 1, 2, 0, b.aiContext(w)));
  assert.ok(near > alone, `with a friend of its beside it to strike (${near.toFixed(1)} > ${alone.toFixed(1)})`);
});

test('a blow into the back counts from afar too: a shot from behind is from behind however far off (#360)', () => {
  const t = { x: 5, z: 5, fx: 0, fz: -1 }; // facing -z: its back is to +z
  // next to it, as before: the three cells behind, the two beside, the three in front
  assert.deepEqual([[4, 6], [5, 6], [6, 6]].map(([x, z]) => sideOf(t, x, z)), [2, 2, 2]);
  assert.deepEqual([[4, 5], [6, 5]].map(([x, z]) => sideOf(t, x, z)), [1, 1]);
  assert.deepEqual([[4, 4], [5, 4], [6, 4]].map(([x, z]) => sideOf(t, x, z)), [0, 0, 0]);
  // from four cells off: straight behind and a little to one side are behind, square to its side is its flank
  assert.equal(sideOf(t, 5, 9), 2); assert.equal(sideOf(t, 7, 9), 2); assert.equal(sideOf(t, 9, 6), 1); assert.equal(sideOf(t, 5, 1), 0);
  // a gunner's shot from four cells behind lands as from behind (+15 accuracy, +25%), a spell from there does not flank
  const c = newCharacter({ fixedKit: true, name: 'Gun', race: 'human', cls: 'gunner', equip: { main: 'pistol_iron', off: 'pistol_iron' }, attrs: { str: 10, dex: 16, con: 13, int: 10, wis: 10, cha: 10 } });
  const g = unitFromChar(c, 'ally', { controlled: false }), o = unitFromMonster('ogre', 'enemy', { lvl: 5 });
  const b = setup([g], [o], [[g, 5, 9], [o, 5, 5, 0, -1]]);
  assert.equal(b.attackCalc(g, o, ABILITIES.attack).flank, 2, 'from behind, four cells off');
  g.z = 1; assert.equal(b.attackCalc(g, o, ABILITIES.attack).flank, 0, 'in front of it');
  g.z = 9; assert.equal(b.attackCalc(g, o, { ...ABILITIES.attack, kind: 'spell', stat: 'matk' }).flank, 0, 'a spell does not flank');
});

test('a gunner with two pistols on Auto shoots her mark in the back from where she stands off, not from beside it (#360)', OLD, () => {
  const c = newCharacter({ fixedKit: true, name: 'Aisha', sex: 'f', race: 'human', cls: 'gunner', equip: { main: 'pistol_adamantite', off: 'pistol_adamantite', body: 'leather_armor' }, attrs: { str: 10, dex: 18, con: 13, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < 20; i++) { gainXP(c, 1e7); addClassLevel(c, 'gunner'); }
  c.pendingLevels = 0; c.hp = 9999; c.mp = 9999; c.sp = 9999;
  const a = unitFromChar(c, 'ally', { controlled: false }), f = ally('fighter', 3);
  const os = [0, 1].map(() => unitFromMonster('ogre', 'enemy', { lvl: 20 }));
  for (const o of os) o.hp = o.maxHp = 5000;
  // the ogres face the fighter to the south; their backs are to the north, where she comes in from the east
  const b = setup([a, f], os, [[a, 13, 2], [f, 7, 3], [os[0], 7, 5, 0, -1], [os[1], 8, 5, 0, -1]]);
  let behind = 0;
  for (let turn = 1; turn <= 4; turn++) {
    b.events = []; turnOf(b, a);
    for (const o of os) { o.fx = 0; o.fz = -1; } // still facing the fighter
    b.runAI(a);
    behind += b.events.filter((e) => e.type === 'damage' && e.src === a.uid && e.flank === 2).length;
    assert.ok(Math.min(...os.map((o) => cheb(a.x, a.z, o.x, o.z))) >= 3, `turn ${turn}: she keeps her distance (at ${a.x},${a.z})`);
  }
  assert.ok(behind >= 2, 'and shoots them in the back: ' + behind);
});
