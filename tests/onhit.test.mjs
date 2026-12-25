// On-hit effects: a weapon carries several (Venomous and Serrated on one pistol), the anvil keeps them all, and every
// blow of the weapon rolls each of them: a plain Attack, each hit of a weapon technique, a counter-attack, a free
// strike and an Overwatch shot. The off-hand follow-up rolls the off-hand weapon's own, and a weapon technique both hands'.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import * as FG from '../js/rpg/forge.js';
import * as AF from '../js/data/affixes.js';
import { ITEMS } from '../js/data/items.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const gunner = (lvl, equip) => {
  const c = CH.newCharacter({ fixedKit: true, name: 'Aisha', race: 'human', cls: 'gunner', isPlayer: true, attrs: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'gunner'); }
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  Object.assign(c.equip, equip);
  return c;
};
const kinds = (x) => AF.onHitsOf(x).map((h) => h[0]).sort();
const BOTH = AF.forgeId('pistol_steel', { venomous: 8, serrated: 8 });

test('a weapon keeps poison and bleeding together, and its card shows both', () => {
  let p = FG.infusePlan('pistol_steel', 'essence_venomous_8', 'venomous');
  assert.ok(p.to && !p.why, p.why);
  p = FG.infusePlan(p.to, 'essence_serrated_8', 'serrated');
  assert.ok(p.to && !p.why, 'Serrated goes in beside Venomous: ' + p.why);
  assert.deepEqual(p.replaced, [], 'nothing is burnt away');
  assert.equal(p.to, BOTH);
  const it = ITEMS[BOTH];
  assert.deepEqual(kinds(it), ['bleed', 'poison']);
  const rows = CH.itemStats(it).filter((r) => r.label === 'On hit');
  assert.equal(rows.length, 2, 'one On hit row each');
  assert.ok(rows.every((r) => /\+ 0\.4 × your level a turn/.test(r.value)), 'the rows say the level is added: ' + rows.map((r) => r.value).join(' | '));
  // a third kind joins too, when there is room for it
  const three = ITEMS[AF.forgeId('pistol_mithril', { venomous: 4, serrated: 4, stunning: 4 })];
  assert.deepEqual(kinds(three), ['bleed', 'poison', 'stun']);
  // a named weapon's own poison and a poured-in bleed
  const fang = ITEMS[AF.forgeId('viper_fang', { serrated: 4 })];
  if (fang) assert.deepEqual(kinds(fang), ['bleed', 'poison']);
  // the same kind twice adds up, as before: Venomous on a poisoned blade raises its chance
  // welding two pistols keeps both on-hit affixes; elements still keep one
  const m = FG.mergeAffixes([{ venomous: 4 }, { serrated: 4 }], 'pistol_steel');
  assert.ok(m.aff.venomous && m.aff.serrated && !m.lost.length, JSON.stringify(m));
  const e = FG.mergeAffixes([{ flaming: 4 }, { frost: 2 }], 'pistol_steel');
  assert.ok(e.aff.flaming && !e.aff.frost && e.lost.includes('frost'), 'one element at a time');
  // its essences can be drawn out again, each of them
  assert.ok(FG.ownEssences(ITEMS.viper_fang).includes('venomous'));
});

test('the sheet carries every on-hit effect of each hand', () => {
  const d = CH.derived(gunner(6, { main: BOTH, off: AF.forgeId('pistol_steel', { stunning: 4 }) }));
  assert.deepEqual(kinds(d), ['bleed', 'poison'], 'the main hand');
  assert.ok(d.offhand, 'a Gunner of level 6 fights with two pistols');
  assert.deepEqual(kinds(d.offhand), ['stun'], 'the off hand, its own');
});

// a battle where every roll lands, so what is rolled is what we see
function fight(main, off, seed = 5) {
  const u = unitFromChar(gunner(6, off ? { main, off } : { main }), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed, allies: [u], enemies: [g], inv: [] });
  u.x = 2; u.z = 4; g.x = 4; g.z = 4;
  for (const v of [u, g]) { v.hp = v.maxHp = 99999; v.s.counter = 0; v.s.acc = 999; v.s.eva = -999; }
  const sure = (list) => list?.map((h) => [h[0], 1, ...h.slice(2)]);
  u.s.onHits = sure(u.s.onHits); u.s.onHit = u.s.onHits?.[0] || null;
  if (u.s.offhand) { u.s.offhand.onHits = sure(u.s.offhand.onHits); u.s.offhand.onHit = u.s.offhand.onHits?.[0] || null; }
  b.landOdds = (src, t, c) => c;
  return { b, u, g };
}
const go = (b, a, id, t) => { b.cur = a; a.acted = a.moved = false; b.events.length = 0; b.act(a, id, t.x, t.z, { free: true }); };
const has = (t, id) => t.statuses.some((s) => s.id === id);

test('Searing burns on a hit, like Venomous poisons; Flamberge and Alchemist\'s Fire hold its essence', () => {
  const A = AF.AFFIXES.searing;
  assert.ok(A && A.x === 'onhit' && A.st === 'burn' && A.on.includes('weapon'));
  assert.equal(AF.ONHIT_OF.burn, 'searing');
  const it = ITEMS[AF.forgeId('pistol_adamantite', { searing: 16, serrated: 16, venomous: 16 })];
  assert.deepEqual(kinds(it), ['bleed', 'burn', 'poison']);
  assert.deepEqual(AF.onHitsOf(it).find((h) => h[0] === 'burn'), ['burn', 0.35, 3, 6], 'grade V: 35%, 3 turns, 6 a turn, as Venomous V');
  assert.ok(FG.essencesOf('flamberge').some((e) => e.k === 'searing'), 'the Flamberge\'s own burn');
  assert.ok(FG.essencesOf('flamberge').some((e) => e.k === 'flaming'), 'and its fire');
  assert.ok(FG.essencesOf('alchemist_fire').some((e) => e.k === 'searing' && e.p === 1), 'a flask of Alchemist\'s Fire');
  const p = FG.infusePlan('pistol_adamantite', 'alchemist_fire', 'searing');
  assert.ok(p.to && !p.why, p.why);
  // and in battle: a skill's hit sets the target burning, and the burn ticks as fire
  const { b, u, g } = fight(AF.forgeId('pistol_steel', { searing: 8 }));
  go(b, u, 'snipe', g);
  assert.ok(has(g, 'burn'), `burning (${g.statuses.map((s) => s.id)})`);
});

test('a skill fired from the weapon rolls each of its on-hit effects', () => {
  for (const id of ['snipe', 'crippling_shot', 'quick_draw']) {
    const { b, u, g } = fight(BOTH);
    go(b, u, id, g);
    assert.ok(has(g, 'poison') && has(g, 'bleed'), `${id}: poisoned and bleeding (${g.statuses.map((s) => s.id)})`);
  }
  // a spell carries none of the weapon's
  const { b, u, g } = fight(BOTH);
  go(b, u, 'magic_arrow', g);
  assert.ok(!has(g, 'poison') && !has(g, 'bleed'), 'a spell is no blow of the pistol');
});

test('a counter-attack rolls them too (when it lands)', () => {
  let landed = 0, missed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { b, u, g } = fight(BOTH, null, seed);
    u.s.counter = 1;
    go(b, g, 'attack', u);
    const c = b.events.findIndex((e) => e.react === 'counter' && e.uid === u.uid);
    assert.ok(c >= 0, 'the gunner fires back');
    if (b.events.slice(c).some((e) => e.type === 'miss' && e.src === u.uid)) { // (a 2% miss even so)
      missed++;
      assert.ok(!has(g, 'poison') && !has(g, 'bleed'), 'a counter that misses leaves nothing');
      continue;
    }
    landed++;
    assert.ok(has(g, 'poison') && has(g, 'bleed'), `seed ${seed}: the goblin is poisoned and bleeding (${g.statuses.map((s) => s.id)})`);
  }
  assert.ok(landed > 30, `landed ${landed}, missed ${missed}`);
});

test('free strikes and Overwatch shots roll them too (when they land)', () => {
  for (const kind of ['zoc', 'overwatch']) {
    let landed = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { b, u, g } = fight(BOTH, null, seed);
      b.events.length = 0;
      b.freeStrike(u, g, kind);
      assert.ok(b.events.some((e) => e.react === kind && e.uid === u.uid), `${kind}: the gunner fires`);
      if (b.events.some((e) => e.type === 'miss' && e.src === u.uid)) { assert.ok(!has(g, 'poison') && !has(g, 'bleed'), 'a miss leaves nothing'); continue; }
      landed++;
      assert.ok(has(g, 'poison') && has(g, 'bleed'), `${kind}, seed ${seed}: poisoned and bleeding (${g.statuses.map((s) => s.id)})`);
    }
    assert.ok(landed > 20, `${kind}: landed ${landed}`);
  }
});

test('the off-hand follow-up rolls the off-hand pistol\'s own', () => {
  const { b, u, g } = fight('pistol_steel', BOTH);
  assert.ok(u.s.offhand, 'two pistols');
  go(b, u, 'attack', g);
  assert.ok(b.events.some((e) => e.offhand), 'the off hand fired');
  assert.ok(has(g, 'poison') && has(g, 'bleed'), `from the off-hand pistol (${g.statuses.map((s) => s.id)})`);
});
test('a weapon skill carries the off hand\'s effects too, each hit; a spell and a counter-attack do not', () => {
  // (the owner: "do off-hand weapons not trigger their on-hit affixes effects?": they did only after a plain Attack)
  const HOLY = AF.forgeId('pistol_steel', { venomous: 8, serrated: 8, hallowed: 2 });
  for (const id of ['snipe', 'crippling_shot', 'quick_draw']) {
    const { b, u, g } = fight('pistol_steel', HOLY);
    assert.equal(u.s.offhand.extra?.[0], 'holy');
    go(b, u, id, g);
    assert.ok(has(g, 'poison') && has(g, 'bleed'), `${id}: ${g.statuses.map((s) => s.id)}`);
    const hits = b.events.filter((e) => e.type === 'damage' && e.uid === g.uid && e.dtype === 'pierce').length, holy = b.events.filter((e) => e.type === 'damage' && e.uid === g.uid && e.dtype === 'holy').length;
    assert.ok(hits && holy === hits, `${id}: ${holy} holy of ${hits} hits`);
    assert.ok(!b.events.some((e) => e.offhand), 'and no second blow');
  }
  let f = fight('pistol_steel', BOTH);
  go(f.b, f.u, 'magic_arrow', f.g);
  assert.ok(!has(f.g, 'poison') && !has(f.g, 'bleed'), 'a spell');
  f = fight('pistol_steel', BOTH); f.u.s.counter = 1; f.b.cur = f.g; f.b.counterBlow(f.g, f.u, { kind: 'ranged', power: 1 });
  assert.ok(!has(f.g, 'poison'), 'a counter-attack');
});
test('a roll that comes to nothing is not shown as resisted, and immunity is said once', () => {
  const { b, u, g } = fight('pistol_steel', BOTH);
  b.landOdds = () => 0; go(b, u, 'quick_draw', g);
  assert.ok(!b.events.some((e) => e.type === 'resist'));
  g.immune.push('poison'); let n = 0;
  for (let i = 0; i < 4; i++) { go(b, u, 'quick_draw', g); n += b.events.filter((e) => e.type === 'immune').length; }
  assert.equal(n, 1);
});
