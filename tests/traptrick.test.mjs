// Trap Trick, the third guest (the user's own character, from their game Trap Trick): her deck in battle (rpg/trickery.js),
// her class tree and growth road (data/trick.js, sim/traptrick.js), her tour of the towns and her shows, talking to her
// and taking her along (game/dialogue.js trickTalk), her signature gear, and her model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { ITEMS } from '../js/data/items.js';
import { ABILITIES } from '../js/data/abilities.js';
import { TRICK_BUILD, POKER, TRICK_CLASSES, TRICK_ABILITIES } from '../js/data/trick.js';
import { buildTrapTrick, spawnTrapTrick, trickHour, ttStartLevel, TT_LOW, TT_HIGH, TT_HAUNTS, hauntOf, ttHauntNow, nightOf, ttNightHour } from '../js/sim/traptrick.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const flatGrid = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// her (built as she is met at level L), and foes at her level a few cells off
function fight(L, { foes = ['ogre'], seed = 5, at = 9 } = {}) {
  const c = buildTrapTrick(L), T = unitFromChar(c, 'ally', { controlled: false });
  const E = foes.map((m) => unitFromMonster(m, 'enemy', { lvl: L }));
  const b = new Battle({ grid: flatGrid(), seed, allies: [T], enemies: E, inv: [] });
  T.x = 3; T.z = 6; E.forEach((e, i) => { e.x = at; e.z = 4 + i * 2; });
  b.events = [];
  b.tkOf(T);
  return { b, T, E, c };
}
const card = (s, r) => ({ s, r });

test('her build: the growth road, her gear, her own deck and umbrella', () => {
  const c = buildTrapTrick(20);
  assert.equal(CH.totalLevel(c), 20);
  assert.equal(c.equip.main, 'tt_deck'); assert.equal(c.equip.off, 'tt_umbrella'); assert.equal(c.equip.body, 'tt_dress');
  assert.equal(c.preset, 'trap_trick');
  assert.ok(CH.passives(c).includes('magicians_deck'));
  for (const id of ['tt_deck', 'tt_umbrella', 'tt_dress']) assert.equal(ITEMS[id].rarity, 'legend', id);
  // nobody else can use the deck or the umbrella
  const other = CH.newCharacter({ name: 'Ilse', race: 'human', sex: 'f', cls: 'mage' });
  assert.ok(CH.ownerProblem(other, ITEMS.tt_deck));
  assert.ok(CH.ownerProblem(other, ITEMS.tt_umbrella));
  assert.equal(CH.ownerProblem(c, ITEMS.tt_deck), null);
  // the road reaches Grand Trickster 5 by level 100, Long Throw (Grand Prestidigitator 10) early on
  const top = buildTrapTrick(100);
  assert.equal(CH.totalLevel(top), 100);
  assert.equal(top.classes.grand_trickster, 5);
  assert.ok(CH.passives(top).includes('long_throw'));
  assert.ok(TRICK_BUILD.length > 20);
  // Int and Dex are what her points go to (Trick power)
  const A = CH.effAttrs(top);
  assert.ok(A.int > 20 && A.dex > 20, JSON.stringify(A));
});

test('the deck: dealt at the start, drawn each turn, capped hand, played cards come back', () => {
  const { b, T } = fight(20);
  const tk = T.tk;
  assert.equal(tk.hand.length, 3);
  assert.equal(tk.hand.length + tk.deck.length, 54);
  b.tkStartTurn(T);
  assert.equal(tk.hand.length, 3 + (T.passives.includes('card_sharp') ? 2 : 1)); // (Card Sharp, Arcane Harlequin: 2 a turn)
  for (let i = 0; i < 5; i++) b.tkStartTurn(T);
  assert.equal(tk.hand.length, b.tkMax(T), 'the hand stops at its limit');
  // an empty deck shuffles what she has played back in
  tk.disc.push(...tk.deck.splice(0));
  assert.equal(tk.deck.length, 0);
  tk.hand.splice(0);
  b.tkDraw(T, 2);
  assert.equal(tk.hand.length, 2);
  assert.ok(tk.deck.length > 40);
});

test('Show Hand reads her hand as poker, Jokers wild', () => {
  const { b } = fight(20);
  const rank = (H) => POKER[b.tkPoker(H)][0];
  assert.equal(rank([card('S', 2), card('H', 9), card('C', 13)]), 'High card');
  assert.equal(rank([card('S', 9), card('H', 9), card('C', 13)]), 'Pair');
  assert.equal(rank([card('S', 9), card('H', 9), card('C', 13), card('D', 13)]), 'Two pair');
  assert.equal(rank([card('S', 9), card('H', 9), card('C', 9)]), 'Three of a kind');
  assert.equal(rank([card('S', 5), card('H', 6), card('C', 7), card('D', 8), card('S', 9)]), 'Straight');
  assert.equal(rank([card('S', 14), card('H', 2), card('C', 3), card('D', 4), card('S', 5)]), 'Straight');
  assert.equal(rank([card('H', 2), card('H', 6), card('H', 9), card('H', 11), card('H', 4)]), 'Flush');
  assert.equal(rank([card('S', 9), card('H', 9), card('C', 9), card('D', 4), card('S', 4)]), 'Full house');
  assert.equal(rank([card('S', 9), card('H', 9), card('C', 9), card('D', 9)]), 'Four of a kind');
  assert.equal(rank([card('S', 9), card('H', 9), card('J', 15)]), 'Three of a kind');
  assert.equal(rank([card('S', 10), card('S', 11), card('S', 12), card('S', 13), card('J', 15)]), 'Royal flush');
});

test('a card play: the best of its suit, gone from her hand, harm that grows with her', () => {
  const { b, T, E } = fight(20, { at: 6 });
  T.tk.hand = [card('S', 4), card('S', 12), card('H', 9)];
  assert.equal(b.canUse(T, 'spade_edge'), null);
  assert.ok(b.canUse(T, 'club_knock'), 'no club in hand');
  const hp = E[0].hp;
  b.act(T, 'spade_edge', E[0].x, E[0].z);
  assert.ok(!T.tk.hand.some((x) => x.s === 'S' && x.r === 12), 'the Queen was played');
  assert.ok(T.tk.hand.some((x) => x.s === 'S' && x.r === 4), 'the 4 was kept');
  assert.ok(E[0].hp < hp || b.events.some((e) => e.type === 'miss'), 'it struck or was dodged');
  // her act grows with her: the same play from the same stats hurts more at a higher level
  const A = { ...ABILITIES.spade_edge, tk: null, kind: 'spell' };
  const lo = b.attackCalc({ ...T, lvl: 20 }, E[0], A, false).lo, hi = b.attackCalc({ ...T, lvl: 80 }, E[0], A, false).lo;
  assert.ok(hi > lo * 1.4, `${lo} → ${hi}`);
});

test('Long Throw: her attacking plays reach 2 farther; her flips and traps do not', () => {
  const { b, T } = fight(40);
  assert.ok(T.passives.includes('long_throw'));
  assert.equal(b.abilityRange(T, ABILITIES.spade_edge)[1], 7);
  assert.equal(b.abilityRange(T, ABILITIES.hex_card)[1], 7);
  assert.equal(b.abilityRange(T, ABILITIES.harlequin_flip)[1], 3);
  assert.equal(b.abilityRange(T, ABILITIES.trap_card)[1], 4);
  assert.equal(b.abilityRange(T, ABILITIES.heart_mend)[1], 4);
  const young = fight(18).T;
  assert.equal(b.abilityRange(young, ABILITIES.spade_edge)[1], 5);
});

test('Trap Card: laid face down without spending her action, sprung by a foe who steps on it', () => {
  const { b, T, E } = fight(20);
  assert.ok(ABILITIES.trap_card.quick);
  T.tk.hand = [card('D', 9), card('H', 3)];
  b.cur = T;
  b.act(T, 'trap_card', 6, 6);
  assert.ok(!T.acted, 'her action is still free');
  const g = b.groundAt(6, 6);
  assert.equal(g?.type, 'trapcard');
  assert.equal(T.tk.hand.length, 1);
  // a foe steps onto it: the diamond roots it, and the card goes to her played pile
  const disc = T.tk.disc.length;
  E[0].x = 6; E[0].z = 6;
  b.tkLand(E[0]);
  assert.ok(!b.groundAt(6, 6), 'sprung');
  assert.equal(T.tk.disc.length, disc + 1);
  assert.ok(b.events.some((e) => e.label === 'Trap card!'));
  // her own side walks over her cards (a turn or two later: Trap Card waits 2 turns)
  assert.ok(b.canUse(T, 'trap_card'));
  T.cds.trap_card = 0;
  b.act(T, 'trap_card', 5, 5);
  T.x = 5; T.z = 5; b.tkLand(T);
  assert.equal(b.groundAt(5, 5)?.type, 'trapcard');
});

test('Hat Trick: a hatted foe is never missed by her cards, and its hat comes home with 2 cards', () => {
  const { b, T, E } = fight(40, { at: 6 });
  b.act(T, 'hat_trick', E[0].x, E[0].z);
  if (!b.has(E[0], 'hatted')) return; // resisted (a trick against Magic Defence): nothing more to see
  assert.ok(b.tkSure(T, E[0], ABILITIES.spade_edge));
  const n = T.tk.hand.length;
  b.tkKill(E[0]);
  assert.equal(T.tk.hand.length, Math.min(b.tkMax(T), n + 2));
});

test('a double or a mask takes a blow aimed at her alone; an area blow finds her', () => {
  const { b, T, E } = fight(40);
  T.statuses.push({ id: 'decoy', turns: 2, value: 2 });
  assert.ok(b.tkDecoy(E[0], T, ABILITIES.attack || { kind: 'melee' }));
  assert.equal(b.stat(T, 'decoy').value, 1);
  assert.equal(b.tkDecoy(E[0], T, { kind: 'spell', aoe: 2 }), false);
  assert.ok(b.tkDecoy(E[0], T, { kind: 'melee' }));
  assert.equal(b.stat(T, 'decoy'), undefined, 'the last double is gone');
});

test('Paradox: once a battle the blow that would fell her does not happen; 2 turns in the garden', () => {
  const { b, T } = fight(80);
  if (!T.passives.includes('paradox')) T.passives.push('paradox');
  // the last of her side still alive: it cannot happen
  assert.equal(b.tkSave(T), false, 'not when she is the only one of her side alive');
  assert.equal(T.paradoxUsed, undefined);
  // with a friend on the field it does
  const F = unitFromMonster('wolf', 'ally', { lvl: 40 }); F.x = 2; F.z = 2; b.units.push(F);
  assert.ok(b.tkSave(T));
  assert.equal(T.hp, 1);
  assert.ok(T.garden && T.stowed, 'she is in the Wonder Garden');
  assert.equal(b.tkSave(T), false, 'only once');
  // her next turn passes in the garden; she steps out at the start of the one after
  b.skipTurn = false;
  b.tkStartTurn(T);
  assert.ok(T.garden && T.stowed && b.skipTurn, 'the first turn passes in the garden');
  b.skipTurn = false;
  b.tkStartTurn(T);
  assert.ok(!T.garden && !T.stowed, 'out at the start of the second');
  assert.ok(T.hp > 1, 'with 15% of her HP back');
  assert.ok(T.x >= 0 && T.z >= 0);
  // a friend summoned by her side does not count as one still alive
  const g = fight(80); g.T.passives.push('paradox');
  const S = unitFromMonster('wolf', 'ally', { lvl: 40, summoner: g.T.uid }); S.x = 2; S.z = 2; g.b.units.push(S);
  assert.equal(g.b.tkSave(g.T), false);
});

test('Into the Wonder Garden: what ails her stays behind; out within 8 with 30% of her HP and 3 cards', () => {
  const { b, T } = fight(60);
  if (!T.abilities.includes('into_the_garden')) T.abilities.push('into_the_garden');
  assert.deepEqual(b.abilityRange(T, ABILITIES.into_the_garden), [0, 8]);
  T.hp = Math.round(T.maxHp * 0.3);
  T.statuses.push({ id: 'poison', turns: 3, value: 4 }, { id: 'slow', turns: 2 }, { id: 'decoy', turns: 2, value: 1 });
  T.mp = 99; T.acted = false;
  b.act(T, 'into_the_garden', 3, 10);
  assert.ok(T.garden && T.stowed, 'she is in the Wonder Garden');
  assert.ok(!T.statuses.some((s) => s.id === 'poison' || s.id === 'slow'), 'the poison and the slow stay behind');
  assert.ok(T.statuses.some((s) => s.id === 'decoy'), 'her own marks go with her');
  const hp = T.hp, hand = T.tk.hand.length;
  b.skipTurn = false;
  b.tkStartTurn(T);
  assert.ok(!T.garden && !T.stowed, 'out at the start of her next turn');
  assert.equal(T.x, 3); assert.equal(T.z, 10);
  assert.equal(T.hp, Math.min(T.maxHp, hp + Math.round(T.maxHp * 0.3)), '30% of her HP back');
  assert.ok(T.tk.hand.length >= Math.min(b.tkMax(T), hand + 3), '3 cards drawn (then her turn\'s own draw)');
});

test('everything of hers that opens the Wonder Garden sits at the top rank of its class', () => {
  const garden = Object.keys(TRICK_ABILITIES).filter((id) => /Wonder Garden|Wonderland/.test(TRICK_ABILITIES[id].desc) && id !== 'long_throw');
  assert.deepEqual(garden.sort(), ['into_the_garden', 'paradox', 'wonderland']);
  for (const id of garden) {
    const [cid, C] = Object.entries(TRICK_CLASSES).find(([, c]) => Object.values(c.grants).some((l) => l.includes(id)));
    const at = +Object.keys(C.grants).find((k) => C.grants[k].includes(id));
    assert.equal(at, C.max, `${id} at ${cid} ${at}, its top rank is ${C.max}`);
  }
  assert.equal(TRICK_CLASSES.phantom_illusionist.grants[5][0], 'into_the_garden');
  assert.equal(TRICK_CLASSES.wicked_wonder.grants[5][0], 'wonderland');
  assert.equal(TRICK_CLASSES.grand_trickster.grants[5][0], 'paradox');
  assert.ok(!/Wonderland/.test(TRICK_ABILITIES.long_throw.desc), 'Wonderland is not a reach-5 play any more');
});

test('Wonderland, her domain: foes slowed past removing, friends mended, she steps through the garden and dodges once a round', () => {
  const { b, T, E } = fight(90, { foes: ['ogre', 'ogre'] });
  const F = unitFromMonster('wolf', 'ally', { lvl: 60 }); F.x = 2; F.z = 2; b.units.push(F);
  if (!T.abilities.includes('wonderland')) T.abilities.push('wonderland');
  T.mp = T.maxMp = Math.max(T.maxMp, 40);
  b.cur = T;
  assert.equal(b.canUse(T, 'wonderland'), null);
  const sp = b.speedOf(E[0]);
  b.act(T, 'wonderland', T.x, T.z);
  assert.ok(b.tkDom && b.tkDom.uid === T.uid, 'the domain stands');
  assert.ok(b.events.some((e) => e.type === 'phase' && e.title === 'Wonderland'));
  assert.ok(b.tkDomCells().length > 100, 'it covers the field');
  T.acted = false; T.mp = T.maxMp;
  assert.equal(b.canUse(T, 'wonderland'), 'Already used', 'once a battle');
  // every foe is slowed, and taking its statuses away does not help
  assert.ok(b.slowed(E[0]) && b.speedOf(E[0]) < sp);
  assert.ok(b.has(E[0], 'wslow'));
  E[0].statuses = [];
  assert.ok(b.slowed(E[0]), 'nothing removes it');
  b.tkStartTurn(E[0]);
  assert.ok(b.has(E[0], 'wslow'), 'the mark comes back');
  assert.equal(b.slowed(T), false); assert.equal(b.slowed(F), false);
  // her friends: +20 Evasion and 6% of their HP back each turn
  assert.equal(b.tkDomEva(F), 20); assert.equal(b.tkDomEva(T), 0);
  F.hp = Math.round(F.maxHp / 2);
  const fh = F.hp;
  b.tkStartTurn(F);
  assert.equal(F.hp, fh + Math.max(1, Math.round(F.maxHp * 0.06)));
  // her: no Evasion, but once a round the first blow that would land misses
  assert.ok(b.tkDomOwn(T));
  const withDom = b.attackCalc(E[0], T, ABILITIES.attack).chance;
  assert.ok(b.tkDomDodge(E[0], T), 'the first blow misses');
  assert.equal(b.tkDomDodge(E[0], T), false, 'once a round');
  // her move is a step through the garden: any open cell up to 9 steps away (|dx| + |dz|), at once
  const cells = [...b.reachable(T).values()], steps = (n) => Math.abs(n.x - T.x) + Math.abs(n.z - T.z);
  assert.ok(cells.every((n) => steps(n) <= 9), 'no farther than 9 steps');
  const far = cells.find((n) => steps(n) >= 8);
  assert.ok(far, 'cells far beyond her walk');
  T.moved = false;
  assert.ok(b.move(T, far.x, far.z));
  assert.equal(T.x, far.x); assert.equal(T.z, far.z);
  assert.ok(b.events.some((e) => e.type === 'teleport' && e.uid === T.uid));
  // her blows may send 1 to 3 cards after the foes struck
  const chance = b.rng.chance; b.rng.chance = () => true;
  const hp = E[1].hp, pile = T.tk.deck.length + T.tk.disc.length + T.tk.hand.length;
  b.tkDomCards(T, [E[1]]);
  b.rng.chance = chance;
  assert.ok(b.events.some((e) => / flies at /.test(e.text || '')));
  assert.ok(E[1].hp < hp || !E[1].alive || b.events.some((e) => e.type === 'miss' && e.uid === E[1].uid));
  assert.equal(T.tk.deck.length + T.tk.disc.length + T.tk.hand.length, pile, 'the cards go back to her pile');
  // her turns count it down; the dodge comes back each one; it closes at the start of her third, marks and all
  b.tkStartTurn(T);
  assert.ok(b.tkDom.dodge, 'her dodge is back');
  b.tkStartTurn(T);
  assert.ok(b.tkDom, 'still standing');
  b.tkStartTurn(T);
  assert.equal(b.tkDom, null, 'closed at the start of her third turn after');
  assert.ok(!b.units.some((v) => v.statuses.some((x) => x.dom)), 'the marks are gone');
  assert.equal(b.slowed(E[0]), false);
  assert.ok(withDom >= b.attackCalc(E[0], T, ABILITIES.attack).chance, 'her Evasion counts again');
});

test('Wonderland ends at once if she is stunned or falls; Auto opens it', () => {
  const { b, T, E } = fight(90, { foes: ['ogre', 'ogre'] });
  if (!T.abilities.includes('wonderland')) T.abilities.push('wonderland');
  T.mp = T.maxMp = Math.max(T.maxMp, 40);
  b.cur = T;
  b.act(T, 'wonderland', T.x, T.z);
  assert.ok(b.slowed(E[0]));
  T.statuses.push({ id: 'stun', turns: 1 });
  assert.equal(b.slowed(E[0]), false, 'her being stunned lifts it');
  assert.equal(b.tkDom, null);
  // the battle AI opens it when it is worth it
  const g = fight(90, { foes: ['ogre', 'ogre', 'ogre'], at: 6 });
  if (!g.T.abilities.includes('wonderland')) g.T.abilities.push('wonderland');
  g.T.mp = g.T.maxMp = Math.max(g.T.maxMp, 40);
  g.b.cur = g.T;
  g.b.runAI(g.T);
  assert.ok(g.b.events.some((e) => e.type === 'phase' && e.title === 'Wonderland'), 'Auto opens Wonderland');
});

test('the battle AI plays her free deck work first, then a full turn', () => {
  const { b, T } = fight(30, { at: 8 });
  T.tk.hand = [card('S', 3), card('D', 6), card('C', 4)];
  b.cur = T;
  const before = b.events.length;
  b.runAI(T);
  const acts = b.events.slice(before).filter((e) => e.type === 'act' && e.uid === T.uid).map((e) => e.ability);
  assert.ok(acts.length >= 1, JSON.stringify(acts));
  assert.ok(acts.some((id) => ABILITIES[id]?.quick) || T.acted, JSON.stringify(acts));
});

test('whole fights on Auto, at her first level and at her last, end without a fault', () => {
  for (const [L, foes] of [[18, ['ogre', 'wolf']], [60, ['ogre', 'ogre']], [100, ['vampire_bride', 'ogre']]]) {
    for (const seed of [1, 2]) {
      const { b } = fight(L, { foes, seed });
      let turns = 0;
      while (b.state === 'active' && turns < 160) { const u = b.next(); if (!u) break; turns++; b.runAI(u); }
      assert.ok(turns > 0);
    }
  }
});

test('in the world: she starts at level 18 to 23, and is about only at night, mostly at E-Rantel and the Academy', () => {
  const levels = new Set();
  for (let i = 0; i < 40; i++) levels.add(ttStartLevel({ created: 1000 + i * 7919 }));
  assert.ok([...levels].every((l) => l >= TT_LOW && l <= TT_HIGH));
  assert.ok(levels.size >= 4, [...levels].join(','));
  const S = { npcs: {}, created: 4242, t: 0 };
  spawnTrapTrick(S);
  const n = S.npcs.trap_trick;
  assert.ok(n && n.traveler);
  assert.equal(CH.totalLevel(n.traveler), ttStartLevel(S));
  assert.equal(n.preset, 'trap_trick');
  // night is eight in the evening to five in the morning; the small hours belong to the night before
  assert.ok(ttNightHour(20) && ttNightHour(23) && ttNightHour(0) && ttNightHour(4));
  assert.ok(!ttNightHour(5) && !ttNightHour(12) && !ttNightHour(19));
  assert.equal(nightOf(3 * 86400 + 2 * 3600), 2);
  assert.equal(nightOf(3 * 86400 + 22 * 3600), 3);
  // by day she is nowhere; by night in one haunt for the whole night
  S.t = 3 * 86400 + 12 * 3600;
  assert.equal(ttHauntNow(S, n), null);
  S.t = 3 * 86400 + 21 * 3600;
  const h = ttHauntNow(S, n);
  assert.ok(TT_HAUNTS.some(([p]) => p === h), h);
  S.t = 4 * 86400 + 3 * 3600;
  assert.equal(ttHauntNow(S, n), h, 'the same place after midnight');
  // she favours E-Rantel and the Academy
  const count = {};
  for (let k = 0; k < 2000; k++) { const p = hauntOf(S, k); count[p] = (count[p] || 0) + 1; }
  const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([p]) => p).sort();
  assert.deepEqual(top, ['erantel', 'tt_academy']);
  assert.ok(Object.keys(count).length >= 8, Object.keys(count).join(','));
  // with someone, or in a guild, she is not out on the roofs
  n.inParty = true; assert.equal(ttHauntNow(S, n), null); n.inParty = false;
  // the nights go by: each one she has had to herself teaches her something and leaves her a little richer, the same
  // however the hours were skipped
  const g = { S };
  S.t = 0;
  const S2 = structuredClone(S), g2 = { S: S2 };
  const gold = n.gold, xp = n.traveler.xp ?? 0, lvl = CH.totalLevel(n.traveler);
  for (let hh = 0; hh < 24 * 6; hh++) { S.t = hh * 3600; trickHour(g, hh % 24); }
  S2.t = 24 * 6 * 3600 - 3600; trickHour(g2, 23);
  assert.ok(n.gold > gold && n.nights >= 5, `${n.nights} nights`);
  assert.ok(CH.totalLevel(n.traveler) > lvl || (n.traveler.xp ?? 0) > xp);
  assert.equal(S2.npcs.trap_trick.nights, n.nights, 'a long sleep counts the same nights');
  assert.equal(S2.npcs.trap_trick.gold, n.gold);
  // a very long absence only counts her last week
  const S3 = structuredClone(S2); S3.t = 60 * 86400; trickHour({ S: S3 }, 0);
  assert.equal(S3.npcs.trap_trick.nights - S2.npcs.trap_trick.nights, 7);
});

test('talking to her: trust grows, she says her name at 30, and three days together end on their own', async () => {
  const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
  const { World } = await import('../js/world/world.js');
  const { buildDialogue } = await import('../js/game/dialogue.js');
  const { HOUR, DAY } = await import('../js/sim/time.js');
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road', traptrick: false });
  g.mode = 'explore';
  const S = g.S;
  assert.equal(S.npcs.trap_trick, undefined, 'left out of this world');
  g.enableTrapTrick();
  const n = S.npcs.trap_trick;
  assert.ok(n);
  const menu = () => buildDialogue(g, 'npc', { npc: n, ent: {} });
  assert.equal(menu().who, 'Trap Trick');
  // a word a day
  for (let d = 0; d < 4; d++) {
    menu().opts.find((x) => x.label === 'Where are you from?').fn();
    S.t += 24 * HOUR;
  }
  assert.ok(n.trust >= 15, `trust ${n.trust}`);
  // three days on the road together, then she goes back to hers
  const go = menu().opts.find((o) => o.label === 'Travel together for three days');
  assert.ok(go);
  go.fn();
  assert.ok(n.inParty && S.companions.trap_trick);
  assert.ok(n.until > S.t);
  S.t = n.until + 1;
  trickHour(g, 10);
  assert.ok(!n.inParty && !S.companions.trap_trick, 'her three days are up');
  // her name, once she trusts you enough
  n.trust = 30;
  const name = menu().opts.find((o) => o.label === 'What is your real name?');
  assert.ok(name, menu().opts.map((o) => o.label).join(' | '));
  name.fn();
  assert.ok(n.maron);
  assert.equal(menu().who, 'Trap Trick (Maron)');
  assert.ok(DAY > 0);
});

test('her model: drawn in her own dress with her deck and umbrella, on either setting', async () => {
  const { presetModel, classicHumanoid } = await import('../js/render/models.js');
  const m = presetModel('trap_trick');
  assert.ok(m && m.userData.spec?.canon === 'trap_trick');
  assert.equal(m.userData.spec.shield, 'umbrella');
  const c = classicHumanoid(m.userData.spec);
  assert.ok(c.userData.rig.lHand.children.length > 0, 'the umbrella in her off hand');
  assert.ok(c.userData.rig.rHand.children.length > 0, 'the deck in her hand');
});

test('her model is her own, from her game: her joints, faces and hands, animated by this game', async () => {
  const M = await import('../js/render/models.js');
  const { TRAPTRICK } = await import('../js/render/traptrick.js');
  const m = M.presetModel('trap_trick'), R = m.userData.rig, T = R.tt;
  assert.ok(T, 'detailed models on: her own model, not a dressed townswoman');
  const { model } = TRAPTRICK.build();
  for (const n of model.order) assert.ok(T.J[n], 'her joint ' + n);
  assert.equal(T.panels.length, 12, 'twelve skirt panels');
  assert.deepEqual(Object.keys(T.F.active).sort(), ['handL', 'handR', 'head']);
  assert.ok(Math.abs(m.userData.height - 80.5 * 0.024) < 1e-9, '1.92 m to the top of her hat');
  assert.ok(R.rHand.children.length > 0 && R.lHand.children.length > 0, 'deck in her right hand, umbrella in her left');
  // posed by the game's animation: standing, walking (the skirt flares from the knee coming forward), fighting, fallen
  for (const st of ['idle', 'walk', 'run', 'ready', 'sit', 'dead']) for (let i = 0; i < 20; i++) M.animate(m, 0.033, st);
  M.animate(m, 0.033, 'idle'); M.playAction(m, 'attack', 0.5);
  for (let i = 0; i < 20; i++) M.animate(m, 0.033, 'walk');
  assert.ok(Math.max(...T.panels.map((p) => -p.j.rotation.x)) > 0.15, 'a panel flares as she walks');
  assert.equal(T.F.active.handR, 'grip');
  for (let i = 0; i < 30; i++) M.animate(m, 0.033, 'dead');
  assert.equal(T.F.active.head, 'blink', 'eyes shut, fallen');
  // the hips stand at her own pelvis, so her soles meet the ground
  for (let i = 0; i < 90; i++) M.animate(m, 0.033, 'idle'); // (she gets up again over a second or two)
  m.updateMatrixWorld(true);
  const THREE = await import('../vendor/three/three.module.min.js');
  const b = new THREE.Box3(); m.traverseVisible((o) => { if (o.isMesh && o !== m.userData.shadow) b.expandByObject(o); });
  assert.ok(Math.abs(b.min.y) < 0.03, 'soles on the ground: ' + b.min.y.toFixed(3));
  // with Detailed models off she is the classic blocky body, as everyone is
  M.setDetailedPeople(false);
  try { assert.ok(!M.presetModel('trap_trick').userData.rig.tt); } finally { M.setDetailedPeople(true); }
});
