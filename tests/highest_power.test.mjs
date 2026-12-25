// "Your highest power" (data/abilities.js highestPower): what the skill's window names is what the battle works with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABILITIES, abilityFacts, abilityLines, highestPower } from '../js/data/abilities.js';
import { Battle } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';

const KEYS = ['matk', 'natk', 'heal', 'pres', 'patk'];
const NAME = { matk: 'Spell power', natk: 'Nature power', heal: 'Healing power', pres: 'Presence', patk: 'Technique' };
const B = { __proto__: Battle.prototype, stat: () => null, wl: null };

test('the window names the power the battle uses, and its number', () => {
  const best = Object.entries(ABILITIES).filter(([, A]) => highestPower(A));
  assert.ok(best.length > 300, best.length + ' skills');
  for (const top of KEYS) {
    const s = Object.fromEntries(KEYS.map((k) => [k, k === top ? 41 : 12]));
    for (const [id, A] of best) {
      assert.equal(Battle.prototype.spellPower.call(B, { s, traits: new Set() }, A), 41, id);
      assert.ok(abilityFacts(id, s).includes(`Highest power now: ${NAME[top]}, 41`), id);
    }
  }
  for (const [id, A] of best) { assert.match(A.desc, /your highest power/, id); assert.ok(!/best power/.test(A.desc)); assert.ok(abilityFacts(id).some((f) => /^Highest power: the best of/.test(f)), id); }
});
test('a character\'s own numbers, and nothing said of a skill that works with one power only', () => {
  const c = CH.newCharacter({ name: 'H', race: 'vampire', isPlayer: true, rollSeed: 7, attrs: { str: 18, dex: 10, con: 12, int: 8, wis: 8, cha: 8 } });
  c.equip.main = 'club';
  const id = Object.keys(ABILITIES).find((k) => highestPower(ABILITIES[k])), d = CH.derived(c);
  const n = Math.max(...KEYS.map((k) => d[k] || 0));
  assert.ok(highestPower(ABILITIES[id], d).endsWith(', ' + Math.round(n)));
  assert.equal(highestPower(ABILITIES.fireball, d), '');
  assert.ok(!Object.keys(ABILITIES).some((k) => abilityFacts(k).some((f) => /^(Heals )?0 \+/.test(f))), 'no "0 +"');
});
test('a debuff likelier to land: what is left after resistance, times that much', () => {
  const u = (o = {}) => ({ lvl: 30, immune: [], traits: new Set(), passives: [], tags: [], resist: {}, s: { patk: 20, pres: 20, matk: 20, natk: 20, heal: 20, fort: 10, mdef: 10 }, ...o });
  const odds = (src, t, ch) => Battle.prototype.landOdds.call(B, src, t, ch, 'poison', { school: 'natural', sp: 5 });
  const plain = u(), keen = u({ s: { ...u().s, art: { ailPct: 0.2 } } }), tough = u({ s: { ...u().s, fort: 40 } });
  assert.ok(Math.abs(odds(plain, u(), 0.5) - 0.5) < 1e-9); assert.ok(Math.abs(odds(keen, u(), 0.5) - 0.6) < 1e-9, '50% becomes 60%, not 70%');
  assert.ok(Math.abs(odds(plain, tough, 0.5) - 0.25) < 1e-9, 'Fortitude halves it here'); assert.ok(Math.abs(odds(keen, tough, 0.5) - 0.3) < 1e-9, 'and the passive counts after that');
  const said = Object.values(ABILITIES).filter((A) => /likelier to land/.test(A.desc || '')); assert.ok(said.length > 5); assert.ok(said.every((A) => /a 50% chance becomes \d/.test(A.desc)));
  assert.ok(!Object.values(ABILITIES).some((A) => /\bills\b|\bailments?\b/.test(A.desc || '')));
});
test('a card says what a skill comes to for you, what each debuff does, and never leaves "highest power" unexplained', () => {
  const c = CH.newCharacter({ name: 'H', race: 'automaton', isPlayer: true, rollSeed: 7, attrs: { str: 10, dex: 24, con: 12, int: 8, wis: 8, cha: 8 } });
  c.equip.main = 'shortbow';
  const d = CH.derived(c), [hit, stun] = abilityLines('k_loose_current', d).lines, P = Math.round(d.patk), n = Math.round(6 + 0.7 * d.patk);
  assert.equal(hit[0], `About ${n} lightning damage to one foe up to 4 cells away.`);
  assert.ok(hit[1].startsWith(`6 + 70% of your Technique (${P}), the highest of your powers: it grows with Dexterity`), hit[1]);
  assert.equal(stun[0], '15% chance to Stun them for 1 turn (they lose their turn).');
  // the number told is the number fought with, before the foe's magic defence
  const u = { s: d, traits: new Set() }, A = ABILITIES.k_loose_current;
  assert.equal(Math.round(A.base + A.power * Battle.prototype.spellPower.call(B, u, A)), n);
  // a blow says nothing of the weapon in hand when it needs another
  const sword = Object.keys(ABILITIES).find((k) => ABILITIES[k].kit && ABILITIES[k].kind === 'melee' && ABILITIES[k].requires?.weapon?.includes('sword'));
  assert.equal(CH.fitsHand(c, sword), false); assert.ok(!abilityLines(sword, d, false).lines.some(([t]) => /^About/.test(t)));
  for (const [id, X] of Object.entries(ABILITIES)) {
    if (!X.kit) continue;
    assert.ok(!/your highest power(?! \(whichever)/.test(X.desc), `${id}: ${X.desc}`);
    for (const s of [null, d]) { const { lines, look } = abilityLines(id, s); assert.ok(lines.length && lines.every(([t]) => t && !/undefined|NaN|\[object|null/.test(t)), id); assert.ok(!look || !lines.some(([t]) => t.includes(look)), id + ': the look is told apart'); }
  }
});
