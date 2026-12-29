// Trap Trick, the third guest (the user's own character, from their game Trap Trick): her deck in battle (rpg/trickery.js),
// her class tree and growth road (data/trick.js, sim/traptrick.js), her tour of the towns and her shows, talking to her
// and taking her along (game/dialogue.js trickTalk), her signature gear, and her model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import * as CH from '../js/rpg/character.js';
import { ITEMS } from '../js/data/items.js';
import { ABILITIES, STATUS_NAMES, STATUS_HELP } from '../js/data/abilities.js';
import { TRICK_BUILD, POKER, TRICK_CLASSES, TRICK_ABILITIES, WONDERLAND, TURNED, cardName, cardK } from '../js/data/trick.js';
import { buildTrapTrick, spawnTrapTrick, trickHour, ttStartLevel, TT_LOW, TT_HIGH, TT_HAUNTS, hauntOf, ttHauntNow, nightOf, ttNightHour, ttWhere, TT_HAUNT_NAMES } from '../js/sim/traptrick.js';
import { OLD } from './when.mjs';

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

test('her build: the growth road, her gear, her own deck and umbrella', OLD, () => {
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
  T.statuses.push({ id: 'fester', turns: 9 }, { id: 'bleed', turns: 9, value: 4 });
  assert.ok(b.tkSave(T));
  assert.ok(!b.has(T, 'fester') && !b.has(T, 'bleed'), 'festering stays behind, so her healing is whole');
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
  assert.equal(T.hp, 1 + Math.round(T.maxHp * 0.5), 'with 50% of her HP back');
  assert.match(TRICK_ABILITIES.paradox.desc, /with 50% of her HP back/);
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

test('Wonderland, her domain: foes slowed past removing, a card for every friend, she steps through the garden and dodges once a round', () => {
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
  assert.match(b.canUse(T, 'wonderland'), /ready again 5 rounds after it ends/, 'a wait, not once a battle');
  // every foe is slowed, and taking its statuses away does not help
  assert.ok(b.slowed(E[0]) && b.speedOf(E[0]) < sp);
  assert.ok(b.has(E[0], 'wslow'));
  E[0].statuses = [];
  assert.ok(b.slowed(E[0]), 'nothing removes it');
  b.tkStartTurn(E[0]);
  assert.ok(b.has(E[0], 'wslow'), 'the mark comes back');
  assert.equal(b.slowed(T), false); assert.equal(b.slowed(F), false);
  // her friends: a card off her deck each, another at the start of each of their turns (no Evasion, no regeneration: #470)
  const held = b.tkDom.cards[F.uid], all = () => T.tk.deck.length + T.tk.disc.length + T.tk.hand.length + Object.keys(b.tkDom?.cards || {}).length;
  assert.ok(held && b.stat(F, 'wgarden')?.card === cardName(held), 'a friend holds a card as it opens');
  assert.equal(b.tkDom.cards[T.uid], undefined, 'she has her own hand');
  assert.equal(b.tkDom.cards[E[0].uid], undefined);
  F.hp = Math.round(F.maxHp / 2);
  const fh = F.hp, count = all();
  b.tkStartTurn(F);
  assert.equal(F.hp, fh, 'the garden does not mend them any more');
  assert.notEqual(b.tkDom.cards[F.uid], held, 'another card'); assert.ok(T.tk.disc.includes(held) || T.tk.deck.includes(held));
  assert.equal(all(), count, 'no card is lost');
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
  const hp = E[1].hp, pile = all();
  b.tkDomCards(T, [E[1]]);
  b.rng.chance = chance;
  assert.ok(b.events.some((e) => / flies at /.test(e.text || '')));
  assert.ok(E[1].hp < hp || !E[1].alive || b.events.some((e) => e.type === 'miss' && e.uid === E[1].uid));
  assert.equal(all(), pile, 'the cards go back to her pile');
  // the rounds count it down; the dodge comes back each one; it closes when five rounds have gone by, marks and all
  b.tkStartTurn(T);
  assert.ok(b.tkDom.dodge, 'her dodge is back');
  for (let i = 0; i < 4; i++) { b.round++; b.tkStartTurn(T); b.tkStartTurn(T); assert.ok(b.tkDom, 'still standing, however many turns she takes'); }
  b.round++; b.tkStartTurn(T);
  assert.equal(b.tkDom, null, 'closed once five rounds have gone by');
  assert.equal(all(), count, 'and her friends\' cards are hers again');
  assert.ok(!b.units.some((v) => v.statuses.some((x) => x.dom)), 'the marks are gone');
  assert.equal(b.slowed(E[0]), false);
  assert.ok(withDom >= b.attackCalc(E[0], T, ABILITIES.attack).chance, 'her Evasion counts again');
});

test('Wonderland lasts 5 rounds and can be opened again 5 rounds after it has ended; Paradox stays once a battle', () => {
  const open = () => {
    const { b, T, E } = fight(90, { foes: ['ogre'] });
    if (!T.abilities.includes('wonderland')) T.abilities.push('wonderland');
    T.mp = T.maxMp = 200; T.maxHp = T.hp = 1e6; for (const e of b.units) if (e !== T) { e.maxHp = e.hp = 1e6; }
    b.cur = T;
    b.act(T, 'wonderland', T.x, T.z);
    assert.ok(b.tkDom);
    return { b, T, E, turn: () => { T.acted = T.moved = false; T.mp = T.maxMp; T.hp = T.maxHp; T.statuses = T.statuses.filter((x) => x.dom); b.startTurn(T); T.acted = false; } };
  };
  // (two of her turns to a round: it goes by the battle's rounds, not by hers)
  const { b, T, turn } = open();
  let up = 1;
  for (let i = 1; i <= 9; i++) { b.round++; turn(); turn(); if (b.tkDom) up++; assert.match(String(b.canUse(T, 'wonderland')), i < 5 ? /5 rounds after it ends/ : new RegExp(`^Ready in ${10 - i} round`)); }
  assert.equal(up, 5, 'it stood for five rounds');
  b.round++; turn(); T.statuses = [];
  assert.equal(b.canUse(T, 'wonderland'), null, 'ready again, five rounds after it ended');
  b.act(T, 'wonderland', T.x, T.z);
  assert.ok(b.tkDom && b.tkDom.uid === T.uid, 'and it opens again');
  // one that is cut short is waited for from there
  const g = open();
  g.b.round++; g.turn();
  g.T.statuses.push({ id: 'stun', turns: 1 });
  assert.equal(g.b.slowed(g.E[0]), false); assert.equal(g.b.tkDom, null, 'cut short in its second round');
  g.T.statuses = [];
  for (let i = 1; i <= 4; i++) { g.b.round++; g.turn(); assert.match(String(g.b.canUse(g.T, 'wonderland')), new RegExp(`^Ready in ${5 - i} round`)); }
  g.b.round++; g.turn();
  assert.equal(g.b.canUse(g.T, 'wonderland'), null, 'five rounds after that');
  assert.match(TRICK_ABILITIES.paradox.desc, /^Once a battle/);
});

// #470, the owner: "whenever someone tries to put a debuff onto Trap Trick has a 50% chance to turn that debuff into a buff
// instead. So, defense down is placed on her, it gets defense up. If poison is placed on her, she gets a buff that makes
// her more likely to resist poison instead, and stuff like that."
test('Wonderland: half the debuffs a foe puts on her come out as the opposite buff', () => {
  const { b, T, E } = fight(90, { foes: ['ogre'] }), O = E[0];
  T.mp = T.maxMp = 200; T.immune = []; O.lvl = 100;
  const sure = { kind: 'spell', irresistible: true, name: 'x' }, put = (id, ch = 1, turns = 3, value = 0.25) => { T.statuses = T.statuses.filter((x) => x.dom); return b.applyStatus(O, T, id, ch, turns, value, sure); };
  const roll = b.rng.float.bind(b.rng), chance = b.rng.chance.bind(b.rng);
  // not outside it
  b.rng.chance = () => true; put('def_down'); assert.ok(b.has(T, 'def_down'), 'nothing turns without it');
  b.rng.chance = chance; T.statuses = []; b.cur = T;
  if (!T.abilities.includes('wonderland')) T.abilities.push('wonderland');
  b.act(T, 'wonderland', T.x, T.z); assert.ok(b.tkDom);
  // each into its own opposite
  b.rng.chance = () => true;
  const BAD = ['frozen', 'stun', 'sleep', 'charm', 'fear', 'root', 'slow', 'poison', 'burn', 'bleed', 'fester', 'blind', 'atk_down', 'def_down', 'mdef_down', 'mark', 'taunt', 'silence', 'rot', 'feudwound', 'hatted', 'dimlock', 'dented'];
  for (const id of BAD) {
    assert.ok(TURNED[id], `${id} has an opposite`);
    const [to] = TURNED[id];
    assert.ok(!b.isBad(to), `${to} is a buff`); assert.ok(STATUS_NAMES[to] && (STATUS_HELP[to] || /_up$/.test(to)), `${to} is named and explained`);
    put(id);
    assert.ok(b.has(T, to), `${id} turns into ${to}`); assert.ok(!b.has(T, id), `and she has no ${id}`); assert.ok(b.tkDom, 'Wonderland stands');
  }
  put('def_down', 1, 3, 0.3); assert.equal(b.stat(T, 'def_up').value, 0.3); assert.equal(b.stat(T, 'def_up').turns, 3, 'as much of it, for as long');
  assert.ok(b.events.some((e) => e.type === 'callout' && e.uid === T.uid && e.label === 'Turned around'));
  // half the time
  b.rng.chance = chance;
  let up = 0, down = 0; for (let i = 0; i < 1200; i++) { put('atk_down'); if (b.has(T, 'atk_up')) up++; if (b.has(T, 'atk_down')) down++; }
  assert.ok(Math.abs(up / 1200 - 0.5) < 0.05, `turned ${up} of 1200`); assert.equal(up + down, 1200);
  // one that is only sometimes left is not turned more often than it would come at all
  up = down = 0; for (let i = 0; i < 1500; i++) { put('atk_down', 0.4); if (b.has(T, 'atk_up')) up++; if (b.has(T, 'atk_down')) down++; }
  assert.ok(Math.abs(up / 1500 - 0.2) < 0.04 && Math.abs(down / 1500 - 0.2) < 0.04, `${up} turned, ${down} landed of 1500 at 40%`);
  // what the new ones do: resisting poison, wide awake, hard to catch
  T.statuses = T.statuses.filter((x) => x.dom);
  const odds = b.landOdds(O, T, 0.5, 'poison', null); T.statuses.push({ id: 'res_poison', turns: 3 });
  assert.equal(b.landOdds(O, T, 0.5, 'poison', null), odds / 2, 'half as likely to be poisoned');
  T.statuses.push({ id: 'poison', turns: 3, value: 100 }); T.s.regen = 0; T.maxHp = T.hp = 5000; b.startTurn(T);
  assert.ok(5000 - T.hp <= 60 && T.hp < 5000, `poison does half its harm (${5000 - T.hp} of 100)`);
  T.statuses = T.statuses.filter((x) => x.dom);
  const full = b.attackCalc(O, T, ABILITIES.attack).mult; T.statuses.push({ id: 'elude', turns: 3 });
  assert.ok(b.attackCalc(O, T, ABILITIES.attack).mult < full, 'hard to catch: less damage');
  T.statuses = T.statuses.filter((x) => x.dom); T.statuses.push({ id: 'wideawake', turns: 3 });
  b.rng.chance = (n) => n > 0.6; // (nothing is turned; what would land, lands)
  b.applyStatus(O, T, 'stun', 1, 1, 0, sure); assert.ok(!b.has(T, 'stun'), 'wide awake: no stun'); assert.ok(b.tkDom);
  // a friend of hers has nothing of the kind, and what she does to herself is not turned
  const F = unitFromMonster('wolf', 'ally', { lvl: 60 }); F.x = 2; F.z = 2; b.units.push(F); F.immune = [];
  b.rng.chance = () => true; b.applyStatus(O, F, 'def_down', 1, 3, 0.2, sure); assert.ok(b.has(F, 'def_down'));
  void roll;
});

// #470: "Her allies gain a card from her deck, a random card from her deck, and that card is applied to their attacks ... to any
// skill or spell or whatever that uses their weapon. If it doesn't use their weapon, then it doesn't count ... it won't heal the
// enemy when they attack them. It'll heal the user."
test('Wonderland: a friend\'s card goes with every attack of their weapon', () => {
  const { b, T, E } = fight(90, { foes: ['ogre', 'ogre'] });
  if (!T.abilities.includes('wonderland')) T.abilities.push('wonderland');
  T.mp = T.maxMp = 200;
  const F = unitFromChar(CH.newCharacter({ name: 'Fen', sex: 'm', race: 'human', cls: 'fighter', isPlayer: false }), 'ally', { uid: 'fen' });
  F.x = 6; F.z = 6; F.maxHp = 4000; F.hp = 1000; b.units.push(F);
  const G = E[0]; G.x = 7; G.z = 6; G.maxHp = G.hp = 1e6; G.traits = new Set(); G.s = { ...G.s, eva: -500, mdef: 0 }; E[1].x = 14; E[1].z = 14; E[1].maxHp = E[1].hp = 1e6;
  G.immune = []; G.boss = false;
  b.cur = T; b.act(T, 'wonderland', T.x, T.z);
  F.traits = new Set(); F.passives = []; F.s = { ...F.s, acc: 500 };
  const hit = (c, id = 'attack') => { b.tkDom.cards[F.uid] = c; b.tkDomMark(F); G.x = 7; G.z = 6; G.hp = G.maxHp; F.hp = 1000; F.statuses = F.statuses.filter((x) => x.dom); G.statuses = []; F.acted = false; F.sp = F.maxSp; F.mp = 999; b.cur = F; const n = b.events.length; b.act(F, id, G.x, G.z, { free: true }); const ev = b.events.slice(n); return ev.some((e) => e.type === 'miss' && e.uid === G.uid) ? hit(c, id) : ev; };
  const n = (r) => Math.round((WONDERLAND.cardBase + WONDERLAND.cardPower * T.s.tatk) * cardK(r));
  const plays = (ev) => ev.filter((e) => e.type === 'wcard' && !e.deal);
  // a spade cuts
  let ev = hit(card('S', 9));
  assert.equal(plays(ev).length, 1); assert.equal(plays(ev)[0].tuid, G.uid);
  assert.ok(ev.some((e) => e.type === 'damage' && e.uid === G.uid && e.dtype === 'slash' && e.src === F.uid), 'its harm is the friend\'s doing');
  assert.ok(b.forecast(F, G, 'attack').notes.some((x) => /^9♠: \+\d+ to \d+$/.test(x)), 'the aim panel says so');
  // a heart mends whoever attacks, never the foe
  ev = hit(card('H', 9)); assert.ok(ev.some((e) => e.type === 'heal' && e.uid === F.uid)); assert.ok(!ev.some((e) => e.type === 'heal' && e.uid === G.uid));
  assert.equal(F.hp, 1000 + n(9)); assert.equal(plays(ev)[0].tuid, F.uid);
  // a club knocks back, a diamond guards
  hit(card('C', 9)); assert.equal(G.x, 8, 'knocked back a cell');
  hit(card('D', 9)); assert.equal(b.stat(F, 'shield')?.value, n(9)); assert.ok(!b.has(G, 'shield'));
  // the court does more
  const chance = b.rng.chance; b.rng.chance = () => true;
  hit(card('S', 13)); assert.ok(b.has(G, 'bleed'));
  hit(card('C', 13)); assert.ok(b.has(G, 'stun'));
  F.statuses.push({ id: 'poison', turns: 3, value: 1 }); hit(card('H', 13)); assert.ok(b.has(F, 'regen') && !b.has(F, 'poison'));
  hit(card('D', 13)); assert.ok(b.has(F, 'mdef_up'));
  hit({ s: 'J', r: 15 }); assert.ok(F.hp > 1000, 'a Joker mends one who is badly hurt');
  b.rng.chance = chance;
  // a skill of the weapon counts too, once however many blows it strikes; a spell does not
  ABILITIES.test_twice = { name: 'Twice', kind: 'melee', target: 'enemy', range: 1, power: 1, hits: 2, sp: 0, mp: 0 }; F.abilities.push('test_twice', 'fireball');
  assert.equal(plays(hit(card('S', 5), 'test_twice')).length, 1);
  assert.equal(plays(hit(card('S', 5), 'fireball')).length, 0); delete ABILITIES.test_twice;
  // a counter-attack is a blow of the weapon as well
  b.tkDom.cards[F.uid] = card('S', 9); const at = b.events.length; b.tkAllyCard(F, G); assert.equal(plays(b.events.slice(at)).length, 1);
  // Auto sees what it adds
  b.tkDom.cards[F.uid] = card('S', 9); const w = b.expectedDamage(F, G, ABILITIES.attack, 'attack', false); b.tkDom.cards[F.uid] = card('H', 9); assert.ok(w > b.expectedDamage(F, G, ABILITIES.attack, 'attack', false));
  // and none of it once Wonderland is over
  b.tkDomEnd('over'); assert.equal(b.tkHeld(F), null);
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

test('the People screen says where she is in words: Thistlewick\'s town and its Academy apart, by night and by day (#358)', () => {
  const S = { npcs: {}, created: 4242, t: 0 };
  spawnTrapTrick(S);
  const n = S.npcs.trap_trick, names = { erantel: 'E-Rantel' }, nameOf = (k) => names[k];
  const night = (p) => { for (let d = 1; d < 400; d++) if (hauntOf(S, d) === p) return d; return -1; };
  for (const p of ['tt_academy', 'tt_town']) {
    const d = night(p);
    S.t = d * 86400 + 22 * 3600;
    assert.equal(ttWhere(S, n, nameOf), `${TT_HAUNT_NAMES[p]}, tonight till five`);
    assert.ok(!ttWhere(S, n, nameOf).includes('tt_'));
    // by day: nobody sees her, and where she will be tonight
    S.t = d * 86400 + 13 * 3600;
    assert.equal(ttWhere(S, n, nameOf), `nobody sees her by day; tonight, from eight: ${TT_HAUNT_NAMES[p]}`);
  }
  assert.notEqual(TT_HAUNT_NAMES.tt_academy, TT_HAUNT_NAMES.tt_town);
  const d = night('erantel'); S.t = d * 86400 + 21 * 3600;
  assert.equal(ttWhere(S, n, nameOf), 'E-Rantel, tonight till five');
  n.inParty = true; assert.equal(ttWhere(S, n, nameOf), null); n.inParty = false;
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
  const go = menu().opts.find((o) => o.label.startsWith('Travel together for three days'));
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

// ---------------------------------------------------------------- her black cat (Cat's Paw)
// her, with the passives of the Cat's Paw levels asked for (on top of her road at level L), her cat beside her
function catFight(L, extra = [], opts = {}) {
  const r = fight(L, opts), { b, T } = r;
  for (const p of extra) if (!T.passives.includes(p)) T.passives.push(p);
  if (T.cat) { const c = b.units.find((v) => v.uid === T.cat); b.units = b.units.filter((v) => v !== c); T.cat = null; }
  const C = b.catArrives(T);
  return { ...r, C };
}

test('the black cat: Cat\'s Paw 1, at her feet from the start of every fight to its end, as strong as her Cat\'s Paw levels', OLD, async () => {
  const { catMul, BLACK_CAT } = await import('../js/data/trick.js');
  assert.equal(TRICK_CLASSES.cats_paw.grants[1][0], 'the_black_cat');
  assert.equal(TRICK_BUILD[1][0], 'cats_paw', 'her second level is Cat\'s Paw');
  assert.ok(!CH.passives(buildTrapTrick(1)).includes('the_black_cat'));
  // a level 20 Trap Trick comes into the fight with her cat
  const c = buildTrapTrick(20), T = unitFromChar(c, 'ally', { controlled: false });
  const E = [unitFromMonster('ogre', 'enemy', { lvl: 20 })];
  T.x = 3; T.z = 6; E[0].x = 10; E[0].z = 6;
  const b = new Battle({ grid: flatGrid(), seed: 3, allies: [T], enemies: E, inv: [] });
  const cat = b.units.find((v) => v.mid === 'tt_cat');
  assert.ok(cat, 'her cat is on the field');
  assert.equal(cat.catOf, T.uid); assert.equal(T.cat, cat.uid);
  assert.equal(cat.side, 'ally');
  assert.equal(cat.summonTurns, 999, 'for the whole fight');
  assert.ok(Math.max(Math.abs(cat.x - T.x), Math.abs(cat.z - T.z)) <= 1, 'at her feet');
  assert.ok(b.events.some((e) => e.type === 'summon' && e.uid === cat.uid));
  const plain = unitFromMonster('tt_cat', 'ally', { lvl: 20 });
  const lv = c.classes.cats_paw;
  assert.ok(lv >= 1);
  assert.equal(cat.maxHp, Math.round(plain.maxHp * catMul(lv, false)));
  assert.ok(cat.s.onHits.some((h) => h[0] === 'bleed'), 'claws that leave a foe bleeding');
  assert.ok(catMul(10, true) > catMul(10, false) && catMul(10, false) > catMul(1, false));
  assert.equal(BLACK_CAT.lives, 0.4);
  // a summon whose time never runs out, and is not gone when she falls
  for (let i = 0; i < 5; i++) b.tickStatuses?.(cat);
  T.hp = 0; T.alive = false; b.kill?.(T, null);
  assert.ok(cat.alive, 'the cat stays when she falls');
  // with only the cat left on her side, the fight is lost
  b.checkEnd();
  assert.equal(b.state, 'defeat');
});

test('Two Herrings: no action of hers, the cat mended, its next blow that lands +50%, then gone', () => {
  const { b, T, C, E } = catFight(30, ['two_herrings']);
  const ab = ABILITIES.two_herrings;
  assert.ok(ab.quick && ab.cat);
  C.hp = Math.round(C.maxHp / 2);
  const hp = C.hp;
  b.cur = T; T.acted = false;
  assert.equal(b.canUse(T, 'two_herrings'), null);
  b.actNow(T, 'two_herrings', T.x, T.z);
  assert.ok(C.hp > hp, 'mended');
  assert.equal(b.stat(C, 'herring')?.value, 1);
  assert.ok(!T.acted, 'her action is not spent');
  // fed: +50% on a physical blow at a foe
  const { m, notes } = b.tkMult(C, E[0], ABILITIES.attack, true, false);
  assert.ok(notes.includes('Herrings +50%'), JSON.stringify(notes));
  assert.equal(m, 0.5);
  assert.equal(b.tkMult(C, E[0], ABILITIES.attack, false, false).m, 0, 'blows only, not spells');
  b.catFed(C);
  assert.ok(!b.has(C, 'herring'), 'eaten');
  // with her cat gone, she cannot ask it of the cat
  C.alive = false; T.cds.two_herrings = 0;
  assert.match(b.canUse(T, 'two_herrings') || '', /cat/);
});

test('Go On, Then: the cat runs to a foe she points at and pounces', () => {
  const { b, T, C, E } = catFight(30, ['go_on_then'], { at: 8 });
  const foe = E[0];
  foe.x = C.x + 4; foe.z = C.z;
  const cells = b.targetCells(T, 'go_on_then');
  assert.ok(cells.some(([x, z]) => x === foe.x && z === foe.z), JSON.stringify(cells));
  const hp = foe.hp;
  b.cur = T; T.acted = false; T.sp = 99;
  b.actNow(T, 'go_on_then', foe.x, foe.z);
  assert.ok(Math.max(Math.abs(C.x - foe.x), Math.abs(C.z - foe.z)) <= 1, 'the cat is beside the foe');
  assert.ok(b.events.some((e) => e.type === 'act' && e.uid === C.uid && e.ability === 'cat_pounce'));
  assert.ok(foe.hp < hp || b.events.some((e) => e.type === 'miss' || e.miss), 'pounced');
  // a foe farther than 5 from the cat cannot be sent for
  foe.x = C.x + 9 > 14 ? 14 : C.x + 9; foe.z = C.z;
  if (Math.max(Math.abs(C.x - foe.x), Math.abs(C.z - foe.z)) > 5) assert.ok(!b.targetCells(T, 'go_on_then').some(([x, z]) => x === foe.x && z === foe.z));
});

test('Ring the Bell: friends near the cat shake off charm, fear and sleep; foes near it may fall silent', () => {
  const { b, T, C, E } = catFight(40, ['ring_the_bell'], { seed: 2 });
  T.x = C.x + 1; T.z = C.z;
  T.statuses.push({ id: 'sleep', turns: 2 }, { id: 'fear', turns: 2 });
  const foe = E[0]; foe.x = C.x - 1; foe.z = C.z;
  b.cur = T; T.acted = false; T.mp = 99;
  b.actNow(T, 'ring_the_bell', T.x, T.z);
  assert.ok(!b.has(T, 'sleep') && !b.has(T, 'fear'));
  assert.ok(b.events.some((e) => e.label === 'Ring the Bell'));
});

test('Nine Lives: once a fight the cat lands on its feet with 40% of its HP; the next fall is real', OLD, () => {
  const { b, T, C } = catFight(50, ['nine_lives']);
  C.statuses.push({ id: 'bleed', turns: 3, value: 4 });
  b.damage(C, C.hp + 50, { physical: true });
  assert.ok(C.alive, 'saved');
  assert.equal(C.hp, Math.round(C.maxHp * 0.4));
  assert.ok(!b.has(C, 'bleed'));
  b.damage(C, C.hp + 50, { physical: true });
  assert.ok(!C.alive || C.hp <= 0, 'only once');
  // What's Your Name: 60%, and a quicker, harder-to-hit cat
  const r = catFight(60, ['nine_lives', 'whats_your_name']);
  const plain = catFight(60, ['nine_lives']).C;
  assert.ok(r.C.s.eva >= plain.s.eva + 10 && r.C.s.move === plain.s.move + 1 && r.C.maxHp > plain.maxHp);
  r.b.damage(r.C, r.C.hp + 50, { physical: true });
  assert.equal(r.C.hp, Math.round(r.C.maxHp * 0.6));
});

test('I Sit by That Door: a foe that strikes her from beside her, with the cat beside her, takes the cat\'s claws', () => {
  const { b, T, C, E } = catFight(60, ['by_that_door']);
  const foe = E[0];
  C.x = T.x; C.z = T.z - 1; foe.x = T.x + 1; foe.z = T.z;
  b.state = 'active';
  const before = b.events.length;
  b.catDoor(foe, T);
  assert.ok(b.events.slice(before).some((e) => e.type === 'act' && e.uid === C.uid && e.react === 'counter'));
  // once a turn of the cat's
  const n = b.events.length;
  b.catDoor(foe, T);
  assert.equal(b.events.length, n);
  b.catTurn(C);
  b.catDoor(foe, T);
  assert.ok(b.events.length > n, 'ready again on its turn');
});

test('By Scent: the hidden within 3 of the cat are found when its turn begins', () => {
  const { b, C, E } = catFight(40, ['by_scent']);
  const foe = E[0]; foe.x = C.x + 2; foe.z = C.z;
  foe.statuses.push({ id: 'hidden', turns: 3 });
  b.catTurn(C);
  assert.ok(!b.has(foe, 'hidden'));
  assert.ok(b.events.some((e) => e.label === 'Found'));
});

test('an older save: a Trap Trick met before the cat is rebuilt on her road, same level, with Cat\'s Paw', OLD, async () => {
  const { catTrapTrick } = await import('../js/sim/traptrick.js');
  const c = buildTrapTrick(40);
  // as she was built before Cat's Paw: its levels in Magician's place
  const k = c.classes.cats_paw; delete c.classes.cats_paw;
  const n = { id: 'trap_trick', lvl: 40, traveler: c };
  c.preset = 'trap_trick';
  c.classes.magician = (c.classes.magician || 0) + k;
  catTrapTrick(n);
  assert.equal(CH.totalLevel(c), 40);
  assert.ok(c.classes.cats_paw >= 1, JSON.stringify(c.classes));
  assert.ok(CH.passives(c).includes('the_black_cat'));
  // with her in the party, she is left as she is
  const d = buildTrapTrick(40); delete d.classes.cats_paw;
  catTrapTrick({ id: 'trap_trick', lvl: 40, traveler: d, inParty: true });
  assert.ok(!d.classes.cats_paw);
});

test('her cat\'s model is the cat from her game, walking, running and lying down by this game\'s beast animation', async () => {
  const M = await import('../js/render/models.js');
  const m = M.presetModel('tt_cat'), R = m.userData.rig;
  assert.equal(R.kind, 'quad'); assert.ok(R.cat);
  assert.equal(R.legs.length, 4); assert.equal(R.shins.length, 4); assert.equal(R.tails.length, 3);
  assert.ok(m.userData.height > 0.3 && m.userData.height < 0.8, 'cat-sized: ' + m.userData.height);
  for (const st of ['idle', 'walk', 'run', 'ready', 'dead']) for (let i = 0; i < 20; i++) M.animate(m, 0.033, st);
  M.playAction(m, 'attack', 0.5);
  for (let i = 0; i < 10; i++) M.animate(m, 0.033, 'ready');
});

test('Raincheck held: 1 time in 5 a shot or a spell aimed at her comes back at its sender; melee and friends never', () => {
  const { b, T, E } = fight(40, { foes: ['ogre', 'ogre'] });
  const [o, o2] = E;
  assert.equal(b.tkReflectOdds(o, T, ABILITIES.attack, 'attack'), 0, 'a club in the face is not turned back');
  o.s.ranged = true;
  assert.equal(b.tkReflectOdds(o, T, ABILITIES.attack, 'attack'), 0.2, 'a shot is');
  o.s.ranged = false;
  assert.equal(b.tkReflectOdds(o, T, ABILITIES.magic_arrow, 'magic_arrow'), 0.2, 'a spell is');
  assert.equal(b.tkReflectOdds(o, T, ABILITIES.sleep, 'sleep'), 0.2, 'a spell that only puts to sleep is too');
  assert.equal(b.tkReflectOdds(T, T, ABILITIES.magic_arrow, 'magic_arrow'), 0, 'her own');
  const off = T.ref.equip.off; T.ref.equip.off = null;
  assert.equal(b.tkReflectOdds(o, T, ABILITIES.magic_arrow, 'magic_arrow'), 0, 'not held, no reflect');
  T.ref.equip.off = off;
  // the roll is the battle's own seeded dice: about 1 in 5 over many tries
  let n = 0; for (let i = 0; i < 2000; i++) if (b.tkReflects(o, T, ABILITIES.magic_arrow, 'magic_arrow')) n++;
  assert.ok(n > 320 && n < 480, String(n));
  // forced: the arrow turns back. She takes nothing; the sender takes the hit; no ping-pong; her kill
  b.tkReflects = function (u, t, ab, id) { return this.tkReflectOdds(u, t, ab, id) > 0; };
  const th = T.hp, oh = o.hp; b.events = [];
  b.resolveOn(o, T, ABILITIES.magic_arrow, 'magic_arrow', false);
  assert.equal(T.hp, th, 'she takes nothing');
  assert.ok(o.hp < oh, 'the sender is hit by its own spell');
  assert.ok(b.events.some((e) => e.type === 'reflect' && e.uid === T.uid && e.src === o.uid));
  assert.ok(!b.mirror); assert.equal(b.hostile(o, o), false, 'the mirror is closed after');
  assert.equal(b.events.filter((e) => e.type === 'reflect').length, 1, 'no ping-pong');
  // a spell that only puts to sleep lands on the sender, resisted as a foe would resist it
  b.resolveOn(o2, T, ABILITIES.sleep, 'sleep', false);
  assert.ok(!b.has(T, 'sleep'), 'she is not put to sleep');
  // her kill when it fells its sender
  o.hp = 1; const kills = T.deeds?.kills || 0;
  b.resolveOn(o, T, ABILITIES.magic_arrow, 'magic_arrow', false);
  assert.equal(o.alive, false);
  if (T.deeds) assert.equal(T.deeds.kills, kills + 1, 'the kill is hers');
  assert.ok(T.alive && T.hp === th);
});

test('Raincheck held: a shot answered by its counter or its overwatch can come back too; the AI weighs the odds', () => {
  const { b, T, E } = fight(40, { foes: ['skeleton_archer'], at: 8 });
  const [o] = E;
  assert.ok(o.s.ranged);
  const plain = b.expectedDamage(o, T, ABILITIES.magic_arrow, 'magic_arrow', false, {});
  const out = {};
  const off = T.ref.equip.off; T.ref.equip.off = null;
  const bare = b.expectedDamage(o, T, ABILITIES.magic_arrow, 'magic_arrow', false, {});
  T.ref.equip.off = off;
  b.expectedDamage(o, T, ABILITIES.magic_arrow, 'magic_arrow', false, out);
  assert.ok(Math.abs(plain - bare * 0.8) <= Math.max(1, bare * 0.02), `${plain} vs ${bare}`);
  assert.ok(out.risk > 0, 'the AI counts what comes back at it');
  // counter: she strikes at o from range and o answers with its bow; forced reflect bounces it back
  b.tkReflects = function (u, t, ab, id) { return this.tkReflectOdds(u, t, ab, id) > 0; };
  o.s.counter = 1; // it always answers
  const th = T.hp, oh = o.hp; b.events = [];
  b.counterBlow(T, o);
  assert.ok(b.events.some((e) => e.type === 'act' && e.react === 'counter' && e.uid === o.uid), 'it fires back');
  assert.ok(b.events.some((e) => e.type === 'reflect' && e.uid === T.uid && e.src === o.uid), 'off her umbrella');
  assert.equal(T.hp, th, 'she takes nothing');
  assert.ok(o.hp < oh, 'its own shot hits it');
  // Overwatch: a shot at her as she moves
  const oh2 = o.hp; b.events = [];
  b.freeStrike(o, T, 'overwatch');
  assert.ok(b.events.some((e) => e.type === 'reflect'));
  assert.equal(T.hp, th); assert.ok(o.hp < oh2);
  // a club swung back at her from beside her is not turned
  const club = unitFromMonster('ogre', 'enemy', { lvl: 40 }); club.x = 4; club.z = 6; club.s.counter = 1;
  b.units.push(club); b.events = [];
  b.counterBlow(T, club);
  assert.ok(b.events.some((e) => e.type === 'act' && e.react === 'counter' && e.uid === club.uid));
  assert.ok(!b.events.some((e) => e.type === 'reflect'));
});

test('Raincheck held: no harm from a fall when knocked off a ledge; without it the fall hurts', () => {
  const { b, T, E } = fight(40);
  const g = b.grid;
  for (let z = 0; z < g.h; z++) for (let x = 0; x <= 2; x++) g.height[z * g.w + x] = 14;
  const o = E[0]; o.x = 4; o.z = 6;
  const hp = T.hp;
  b.push(o, T, 1);
  assert.equal(T.x, 2, 'knocked off the ledge');
  assert.equal(T.hp, hp, 'no harm from the fall');
  T.x = 3; T.z = 6; T.ref.equip.off = null;
  b.push(o, T, 1);
  assert.equal(T.x, 2);
  assert.ok(T.hp < hp, 'without the umbrella the fall hurts');
});

test('Trap Trick takes only her own classes: none of the ones everyone else has, at any level or after a respec (#362)', OLD, () => {
  const own = new Set(Object.keys(TRICK_CLASSES));
  for (const L of [1, 40, 100]) {
    const c = buildTrapTrick(L), ch = CH.levelChoices(c);
    assert.deepEqual(ch.filter((s) => !own.has(s.id)).map((s) => s.id), [], `level ${L}: nothing but hers offered`);
    for (const id of ['fighter', 'shaman', 'spiritualist', 'mage', 'thief']) assert.match(CH.classBar(c, id) || '', /her own/, id + ' is barred to her');
  }
  // all her levels to choose again (a respec): her racial class to start, and nothing else
  const r = CH.newCharacter({ id: 'trap_trick', name: 'Trap Trick', race: 'human', sex: 'f', fixedKit: true, attrs: { str: 9, dex: 15, con: 12, int: 15, wis: 11, cha: 14 } });
  assert.deepEqual(CH.levelChoices(r).filter((s) => !s.hidden).map((s) => s.id), ['magician']);
  // anyone else still has the common classes, and none of hers
  const o = CH.newCharacter({ name: 'Other', race: 'human', sex: 'f', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 } });
  const och = CH.levelChoices(o).map((s) => s.id);
  assert.ok(och.includes('fighter') && och.includes('shaman') && !och.some((id) => own.has(id)));
});

test('a Trap Trick from before the rule with levels in common classes has them chosen again from her own tree (#362)', OLD, async () => {
  const { ownTrapTrick } = await import('../js/sim/traptrick.js');
  // with you: levels in Shaman and Fighter, taken back with the rest, to be chosen from hers alone
  const c = buildTrapTrick(20);
  assert.equal(ownTrapTrick(c), null, 'her own road leaves nothing to undo');
  c.classes.shaman = 3; c.classes.fighter = 2;
  const st = ownTrapTrick(c);
  assert.deepEqual(st.sort(), ['fighter', 'shaman']);
  assert.equal(CH.totalLevel(c), 20, 'her own levels stay'); assert.equal(c.pendingLevels, 5, 'the five common ones wait to be chosen');
  assert.ok(!c.classes.shaman && !c.classes.fighter);
  const ch = CH.levelChoices(c).filter((s) => s.ok && !s.hidden).map((s) => s.id);
  assert.ok(ch.length && ch.every((id) => TRICK_CLASSES[id]), 'chosen from hers: ' + ch.join(', '));
  assert.ok(CH.addClassLevel(c, ch[0]));
  // out on her own: taken again along her road at once
  const t = buildTrapTrick(30); t.classes.mage = 4;
  ownTrapTrick(t, true);
  assert.equal(CH.totalLevel(t), 34);
  assert.ok(Object.keys(t.classes).every((k) => TRICK_CLASSES[k]), 'only hers: ' + Object.keys(t.classes).join(', '));
});

// #363: a tag that names a power names the one battle uses (combat.js spellPower), for every ability, hers and all
test('every heal and spell tag names the power battle uses for it', async () => {
  const { abilityFacts } = await import('../js/data/abilities.js');
  const u = { s: { tatk: 1, worship: 2, heal: 3, natk: 4, pres: 5, matk: 6 }, traits: new Set() };
  const name = { 1: 'Trick power', 2: 'Worship power', 3: 'Healing power', 4: 'Nature power', 5: 'Presence', 6: 'Spell power' };
  const B = { __proto__: Battle.prototype, stat: () => null, wl: null };
  let n = 0;
  for (const [id, A] of Object.entries(ABILITIES)) {
    if (A.kind === 'passive') continue;
    const tags = abilityFacts(id).filter((t) => !t.startsWith('Highest power') && / of (Trick|Worship|Healing|Nature|Spell|your highest) power|of Presence/.test(t));
    if (!tags.length) continue;
    const want = A.best && A.school !== 'trick' && A.school !== 'worship' ? 'your highest power' : name[Battle.prototype.spellPower.call(B, u, A)];
    for (const t of tags) { assert.ok(t.includes(want), `${id}: "${t}" should name ${want}`); n++; }
  }
  assert.ok(n > 50, 'tags checked');
  // hers in particular, and the Long Throw reach on the ones it lengthens
  assert.ok(abilityFacts('heart_mend').some((t) => t === 'Heals 6 + 70% of Trick power'));
  assert.ok(abilityFacts('spade_edge').includes('Range 5 (7 with Long Throw)'));
  assert.ok(abilityFacts('club_knock').includes('Range 4'));
  assert.ok(abilityFacts('marionette_strings').includes('Range 6'));
  assert.ok(!abilityFacts('go_on_then').some((t) => /Long Throw/.test(t)));
  assert.ok(abilityFacts('fifty_two_pickup').some((t) => t.startsWith('8 cards at random foes within 3')));
});
