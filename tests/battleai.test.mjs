// The battle AI plays each class the way it is meant to be played: rangers keep their distance and
// shoot, healers heal whoever is in most danger, the hurt drink potions, area spells spare allies, and
// whole auto-run parties win fights they should win without throwing lives away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster, cheb } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';

function flatGrid(w = 13, h = 11, hgt = 20) {
  return { w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(hgt), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) };
}
const KEY = { fighter: 'str', warrior: 'str', ranger: 'dex', thief: 'dex', cleric: 'wis', mage: 'int', monk: 'dex', druid: 'wis' };
const hero = (cls, lvl = 1, equip) => {
  const c = newCharacter({ name: cls, race: 'human', cls, equip: equip || startingKit('human', cls).equip, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 10, [KEY[cls]]: 16 } });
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
  assert.ok(['attack', 'aimed_shot', 'pinning_shot', 'hunters_mark'].includes(a[0].ability), 'used its bow: ' + a[0].ability);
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
  const gs = [0, 1].map(() => unitFromMonster('goblin', 'enemy', { lvl: 3 }));
  const b = setup([c, f, m], gs, [[c, 5, 3], [f, 3, 5], [m, 7, 5], [gs[0], 7, 6, 0, -1], [gs[1], 8, 6, -1, -1]]);
  f.hp = f.maxHp - 3; // scratched
  m.hp = Math.round(m.maxHp * 0.3); // in trouble, with goblins next to them
  turnOf(b, c);
  b.runAI(c);
  const a = acts(b, c);
  assert.ok(a.length, 'acted');
  assert.equal(a[0].ability, 'light_healing', 'healed: ' + a[0].ability);
  assert.ok(m.hp > Math.round(m.maxHp * 0.3), 'the mage got the heal');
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
