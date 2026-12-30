// Trap Trick (Maron), the third guest: a card magician from the owner's own game, Trap Trick. Everything here is this
// game's own. Her classes are hers alone (only: 'trap_trick'); her card magic works through her deck (rpg/trickery.js),
// with Trick power (character.js derived tatk: her Intelligence and Dexterity, the two the same, her trick levels and her gear).
//
// Her tree, from the owner's class sheet. Magician is her racial class (a human's); its four evolutions are the
// Arcane Harlequin, the Phantom Illusionist, the Fate Dealer and the Wicked Wonder. The sheet's fifteen job classes
// overlapped, so they are nine here: the Carnival Arcanist is in the Grand Prestidigitator, the Court of Fools in the
// Arcane Jester, the Black Card Sorceress in the Hex Dealer, the Wonderland Witch in the Mad Hatter, the Mistress of
// Illusions in the Masquerade Sorceress, and the Paradox Magician in the Grand Trickster.

import { CLASH_TEXT, DOMAIN_ROUNDS } from './domains.js';

export const TRICK_ID = 'trap_trick';
const T = { only: TRICK_ID, trick: true };

export const TRICK_CLASSES = {
  // ---------------- her racial line (a human's racial class and its evolutions)
  magician: { ...T, name: 'Magician', racial: true, max: 5, hp: 5, mp: 3, sp: 2, bab: 0.3, growth: { int: 0.3, dex: 0.3 }, caster: 'arcane', casterMult: 0.5,
    req: [{ race: ['human'] }], grants: { 1: ['magicians_deck', 'spade_edge', 'heart_mend'], 2: ['club_knock'], 3: ['diamond_guard'], 4: ['show_hand'], 5: ['watch_closely'] },
    desc: 'Trap Trick\'s own: a stage magician\'s hands and a deck that does what she tells it. Every card she plays is her deck\'s: spades cut, hearts mend, clubs knock, diamonds guard, and the higher the card the stronger the play.' },
  arcane_harlequin: { ...T, name: 'Arcane Harlequin', racial: true, max: 5, hp: 6, mp: 1, sp: 3, bab: 0.35, growth: { dex: 0.5, cha: 0.2 },
    req: [{ cls: 'magician', lvl: 5 }, { level: 12 }], grants: { 1: ['harlequin_flip'], 3: ['card_sharp'], 5: ['evasion'] },
    desc: 'The magician as acrobat: a flip out of reach, and hands fast enough to draw two cards for every one.' },
  phantom_illusionist: { ...T, name: 'Phantom Illusionist', racial: true, max: 5, hp: 5, mp: 4, sp: 1, bab: 0.3, growth: { int: 0.5, cha: 0.2 }, caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'magician', lvl: 5 }, { level: 25 }], grants: { 1: ['phantom_double'], 3: ['smoke_and_mirrors'], 5: ['into_the_garden'] },
    desc: 'The magician as illusionist: doubles that take the blows meant for her, and a door into the Wonder Garden, which is hers.' },
  fate_dealer: { ...T, name: 'Fate Dealer', racial: true, max: 5, hp: 5, mp: 3, sp: 2, bab: 0.3, growth: { int: 0.3, wis: 0.2, cha: 0.2 },
    req: [{ cls: 'magician', lvl: 5 }, { level: 35 }], grants: { 1: ['stack_the_deck'], 3: ['loaded_deck'], 5: ['deal_fate'] },
    desc: 'The magician as dealer: a deck that never gives her a bad card twice, and a hand dealt to everyone else.' },
  wicked_wonder: { ...T, name: 'Wicked Wonder', racial: true, max: 5, hp: 7, mp: 5, sp: 3, bab: 0.35, growth: { int: 0.4, dex: 0.4, cha: 0.3 }, caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'magician', lvl: 5 }, { anyOf: [{ cls: 'arcane_harlequin', lvl: 5 }, { cls: 'phantom_illusionist', lvl: 5 }], text: 'Arcane Harlequin 5 or Phantom Illusionist 5' }, { level: 50 }],
    grants: { 1: ['full_sleeve'], 3: ['jokers_wild'], 5: ['wonderland'] },
    desc: 'Where the magician ends up: a sleeve with no bottom, more Jokers than any honest deck holds, and at the top of it Wonderland, her domain: the Wonder Garden brought down over the whole field.' },

  // ---------------- her jobs
  grand_prestidigitator: { ...T, name: 'Grand Prestidigitator', tier: 'advanced', max: 15, hp: 5, mp: 3, sp: 2, bab: 0.35, growth: { dex: 0.35, int: 0.35, cha: 0.1 }, armor: 'light', weapons: 'simple', caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'magician', lvl: 1 }], grants: { 1: ['sleight_of_hand'], 3: ['trap_card'], 5: ['shuffle_up'], 8: ['ability_boost'], 10: ['long_throw'], 11: ['fifty_two_pickup'], 14: ['encore'] },
    desc: 'Sleight of hand made into a profession (with the Carnival Arcanist\'s showmanship in it): cards left face down as traps, a deck reshuffled mid-fight, and fifty-two of them in the air at once.' },
  arcane_jester: { ...T, name: 'Arcane Jester', tier: 'advanced', max: 10, hp: 6, mp: 1, sp: 3, bab: 0.4, growth: { dex: 0.45, cha: 0.25 }, armor: 'light', weapons: 'simple',
    req: [{ cls: 'grand_prestidigitator', lvl: 5 }, { level: 15 }], grants: { 1: ['jugglers_volley'], 3: ['pratfall'], 6: ['fools_licence'], 9: ['court_of_fools'] },
    desc: 'The fool who is never hit (with the Court of Fools in it): juggled cards, a pratfall nobody can look away from, and a court of fools that runs rings round the enemy.' },
  hex_dealer: { ...T, name: 'Hex Dealer', tier: 'advanced', max: 10, hp: 5, mp: 4, sp: 1, bab: 0.3, growth: { int: 0.45, cha: 0.2 }, armor: 'light', weapons: 'simple', caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'grand_prestidigitator', lvl: 8 }, { level: 20 }], grants: { 1: ['hex_card'], 4: ['black_card'], 7: ['bad_beat'], 10: ['dead_mans_hand'] },
    desc: 'Cursed cards (with the Black Card Sorceress in it): the low cards she would rather not hold, dealt to the enemy instead, each with its own bad luck.' },
  mad_hatter: { ...T, name: 'Mad Hatter', tier: 'advanced', max: 10, hp: 6, mp: 3, sp: 2, bab: 0.35, growth: { int: 0.3, cha: 0.35, dex: 0.1 }, armor: 'light', weapons: 'simple',
    req: [{ cls: 'grand_prestidigitator', lvl: 10 }, { level: 25 }], grants: { 1: ['hat_trick'], 4: ['tea_party'], 7: ['hat_stand'], 10: ['mad_as_a_hatter'] },
    desc: 'Trap Trick puts hats on things at night; this is what the hats do (with the Wonderland Witch in it). A hatted foe fumbles, her cards find it, and her friends get tea.' },
  phantom_puppeteer: { ...T, name: 'Phantom Puppeteer', tier: 'advanced', max: 10, hp: 5, mp: 4, sp: 1, bab: 0.3, growth: { int: 0.4, dex: 0.3 }, armor: 'light', weapons: 'simple', caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'arcane_jester', lvl: 5 }, { cls: 'phantom_illusionist', lvl: 3 }, { level: 35 }], grants: { 1: ['marionette_strings'], 4: ['dance_puppet'], 8: ['tangled_strings'] },
    desc: 'Strings nobody can see: a foe pulled across the field and held, or made to dance for her side.' },
  masquerade_sorceress: { ...T, name: 'Masquerade Sorceress', tier: 'advanced', max: 10, hp: 5, mp: 5, sp: 1, bab: 0.3, growth: { int: 0.45, cha: 0.3 }, armor: 'light', weapons: 'simple', caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'phantom_illusionist', lvl: 5 }, { level: 40 }], grants: { 1: ['masquerade'], 5: ['mistress_of_illusions'], 10: ['masked_ball'] },
    desc: 'Masks for everyone (with the Mistress of Illusions in it): the first blow at each of her friends strikes only a mask, and the enemy cannot trust its eyes.' },
  cheshire_trickster: { ...T, name: 'Cheshire Trickster', tier: 'advanced', max: 10, hp: 6, mp: 2, sp: 3, bab: 0.4, growth: { dex: 0.5, cha: 0.2 }, armor: 'light', weapons: 'simple',
    req: [{ cls: 'mad_hatter', lvl: 5 }, { cls: 'arcane_jester', lvl: 5 }, { level: 45 }], grants: { 1: ['vanishing_grin'], 5: ['all_mad_here'], 10: ['grin_without_a_cat'] },
    desc: 'Gone, and then somewhere else, smiling. (She has a cat. This is not about the cat.)' },
  queen_of_spades: { ...T, name: 'Queen of Spades', tier: 'rare', max: 5, hp: 7, mp: 4, sp: 3, bab: 0.4, growth: { int: 0.4, dex: 0.3, cha: 0.3 }, armor: 'light', weapons: 'simple', caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'hex_dealer', lvl: 10 }, { cls: 'fate_dealer', lvl: 5 }, { level: 60 }], grants: { 1: ['off_with_their_heads'], 3: ['royal_decree'], 5: ['spade_court'] },
    desc: 'The highest card in the deck, by her reckoning. A spade that ends fights, and a decree that her side wins them.' },
  grand_trickster: { ...T, name: 'Grand Trickster', tier: 'rare', max: 5, hp: 8, mp: 5, sp: 3, bab: 0.4, growth: { int: 0.5, dex: 0.5, cha: 0.3 }, armor: 'light', weapons: 'simple', caster: 'arcane', casterMult: 0.5,
    req: [{ cls: 'wicked_wonder', lvl: 3 }, { cls: 'cheshire_trickster', lvl: 5 }, { cls: 'queen_of_spades', lvl: 3 }, { level: 75 }], grants: { 1: ['the_prestige'], 3: ['grand_finale'], 5: ['paradox'] },
    desc: 'The last trick (with the Paradox Magician in it): two places traded in a blink, every card in her hand played at once, and at the top of it a fall that did not happen.' },
  // the black cat from her own game (it sits by the garden door, works for herrings, and has never been asked its name):
  // a class that is all about the cat (rpg/trickery.js catArrives and the rest; the cat is data/monsters.js tt_cat)
  cats_paw: { ...T, name: 'Cat\'s Paw', tier: 'advanced', max: 10, hp: 5, mp: 2, sp: 3, bab: 0.35, growth: { dex: 0.35, wis: 0.2, cha: 0.15 }, armor: 'light', weapons: 'simple',
    req: [{ cls: 'magician', lvl: 1 }], grants: { 1: ['the_black_cat'], 2: ['two_herrings'], 3: ['by_scent'], 4: ['go_on_then'], 5: ['ring_the_bell'], 6: ['nine_lives'], 7: ['by_that_door'], 8: ['three_herrings'], 9: ['black_cat_crossing'], 10: ['whats_your_name'] },
    desc: 'Her black cat: a wine collar, a bell, four white feet and a white tip to its tail. It is at her feet when every fight begins and stays to the end, and everything in this class is the cat\'s: what it is fed, what it can smell, what it guards, and the lives it has to spare.' },
};
// the order she grows into them on her own (sim/traptrick.js), once each is open to her
export const TRICK_PATH = ['grand_prestidigitator', 'cats_paw', 'arcane_harlequin', 'arcane_jester', 'hex_dealer', 'mad_hatter', 'phantom_illusionist', 'fate_dealer', 'phantom_puppeteer',
  'masquerade_sorceress', 'cheshire_trickster', 'wicked_wonder', 'queen_of_spades', 'grand_trickster'];
// The road she grows along while she travels alone (sim/traptrick.js trickNext): each step is a class and the level to
// take it to, in order; a step whose gate is not open yet waits while the next open one is taken. Her tree has 120
// levels in it and she reaches 100, so this is where she leaves the 20 out: the cat from her second level, the Grand
// Trickster by level 88, then the rest. (Once she travels with you for good, her levels are yours to choose.)
export const TRICK_BUILD = [['magician', 1], ['cats_paw', 1], ['magician', 5], ['grand_prestidigitator', 8], ['cats_paw', 3], ['arcane_harlequin', 5], ['arcane_jester', 3], ['grand_prestidigitator', 10],
  ['hex_dealer', 4], ['mad_hatter', 5], ['cats_paw', 5], ['phantom_illusionist', 5], ['fate_dealer', 5], ['arcane_jester', 5], ['phantom_puppeteer', 4],
  ['masquerade_sorceress', 5], ['wicked_wonder', 3], ['cats_paw', 7], ['cheshire_trickster', 5], ['hex_dealer', 10], ['queen_of_spades', 3], ['grand_prestidigitator', 14],
  ['mad_hatter', 7], ['grand_trickster', 5], ['cats_paw', 10], ['queen_of_spades', 5], ['wicked_wonder', 5], ['mad_hatter', 10], ['arcane_jester', 9], ['phantom_puppeteer', 8],
  ['masquerade_sorceress', 9], ['grand_prestidigitator', 15], ['cheshire_trickster', 10], ['arcane_jester', 10], ['phantom_puppeteer', 10], ['masquerade_sorceress', 10]];
// Her black cat in battle (rpg/trickery.js catArrives): as strong as her level makes a tt_cat, times 0.6 and 4% more for
// every Cat's Paw level (64% at the first, 100% at the tenth), and a quarter more once she has asked its name.
export const BLACK_CAT = { base: 0.6, perLevel: 0.04, named: 1.25, lives: 0.4, livesNamed: 0.6, herring: 0.25, herrings3: 0.4, fed: 0.5, scent: 3, bell: 2, go: 5 };
export const catMul = (catLv, named) => (BLACK_CAT.base + BLACK_CAT.perLevel * catLv) * (named ? BLACK_CAT.named : 1);

// ---------------- the cards
export const SUITS = { S: 'spade', H: 'heart', C: 'club', D: 'diamond' };
export const SUIT_ICON = { S: '♠', H: '♥', C: '♣', D: '♦', J: '★' };
export const RANK_NAME = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 15: 'Joker', 16: 'Joker' };
export const cardName = (c) => (c.s === 'J' ? 'Joker' : `${RANK_NAME[c.r] || c.r}${SUIT_ICON[c.s]}`);
// how strong a card plays: a 2 at 65%, a 10 at 105%, an Ace at 125%, a Joker 130% (135% with Jokers Wild)
export const cardK = (r) => 0.55 + r * 0.05;
export const court = (c) => c.r >= 11;
// hand ranks of Show Hand: [name, power]
export const POKER = [['High card', 0.7], ['Pair', 1.0], ['Two pair', 1.3], ['Three of a kind', 1.6], ['Straight', 1.9], ['Flush', 2.1], ['Full house', 2.5], ['Four of a kind', 2.9], ['Straight flush', 3.4], ['Five of a kind', 3.7], ['Royal flush', 4.0]];

const TK = { school: 'trick', stat: 'tatk' };
// What Long Throw (Grand Prestidigitator 10) sends 2 cells farther: her attacking plays and curses that reach 5 or more,
// not the ones that move her or someone else, nor what she asks of her cat (rpg/combat.js abilityRange; the tags,
// data/abilities.js abilityFacts)
const TK_NEAR = new Set(['flip', 'grin', 'garden', 'trap', 'strings', 'prestige']);
export const longThrows = (ab) => ab?.school === 'trick' && typeof ab.range === 'number' && ab.range >= 5 && ab.target !== 'ally' && !ab.cat && !TK_NEAR.has(ab.tk);
// (aim: what a tag says she aims it at, where the usual words would be wrong; facts: tags of what it does, where the
// usual tags cannot tell it. data/abilities.js abilityFacts)
const DECK = { requires: { weapon: ['cards'] } };
export const TRICK_ABILITIES = {
  // ---- Magician
  magicians_deck: { ...TK, name: 'Magician\'s Deck', kind: 'passive', mods: {}, desc: 'Her deck in battle: 52 cards and 2 Jokers, shuffled when the fight begins. She starts with 3 in hand and draws 1 at the start of each of her turns, up to 5 in hand; when the deck runs out, what she has played is shuffled back in. Spade Edge, Heart Mend, Club Knock and Diamond Guard each play the highest card of their suit she holds: the higher the card, the stronger the play (a 2 at 65%, a 10 at 105%, an Ace at 125%), and a court card (Jack, Queen, King, Ace or Joker) adds its suit\'s flourish. A Joker is wild: it is played when she holds none of the suit, at 130%. Her cards need her deck in hand. All of it works with Trick power (her Intelligence and Dexterity, her trick levels and her gear). Her cards are half steel and half magic: the mean of a foe\'s Defence and Magic Defence turns them, they are not spells (no Silence, no armour to fumble them, no magic immunity), and her spades and clubs can strike critically, at her critical chance +5% (Spade Edge, Club Knock, Off With Their Heads, and the spades and clubs she juggles or throws in the Grand Finale; her other plays cannot). Her act grows with her: every card she throws in harm hits 0.8% harder for each level she has (+40% at level 50, +80% at 100).' },
  spade_edge: { ...TK, facts: ['Court spade: Bleeding, 3 turns'], ...DECK, name: 'Spade Edge', kind: 'spell', tk: 'card', card: 'S', range: 5, power: 0.7, base: 4, critBonus: 5, dtype: 'slash', target: 'enemy', desc: 'Plays her highest spade at a foe within 5: 4 + 70% of Trick power as slashing damage, by the card. A court spade leaves it Bleeding for 3 turns.' },
  heart_mend: { ...TK, facts: ['Court heart: cures poison, bleeding, burning, festering, blindness, slowness and fear', 'Court heart: Regenerating, 2 turns'], ...DECK, name: 'Heart Mend', kind: 'heal', tk: 'card', card: 'H', range: 4, power: 0.7, base: 6, target: 'ally', energy: 'none', desc: 'Plays her highest heart on a friend within 4 (or herself): heals 6 + 70% of Trick power, by the card. A court heart also draws out poison, bleeding, burning, festering, blindness, slowness and fear, and leaves them Regenerating for 2 turns.' },
  club_knock: { ...TK, odds: true, facts: ['Court club: 50% chance: Stunned, 1 turn'], ...DECK, name: 'Club Knock', kind: 'spell', tk: 'card', card: 'C', range: 4, power: 0.6, base: 3, critBonus: 5, dtype: 'blunt', target: 'enemy', push: 1, desc: 'Plays her highest club at a foe within 4: 3 + 60% of Trick power as blunt damage, by the card, and knocks it back a cell. A court club may stun it for a turn.' },
  diamond_guard: { ...TK, facts: ['Barrier of 6 + 70% of Trick power, 3 turns', 'Court diamond: +25% magic defence, 3 turns'], ...DECK, name: 'Diamond Guard', kind: 'buff', tk: 'card', card: 'D', range: 4, target: 'ally', desc: 'Plays her highest diamond on a friend within 4 (or herself): a barrier of 6 + 70% of Trick power, by the card, for 3 turns. A court diamond also raises their Magic Defence by 25%.' },
  show_hand: { ...TK, facts: ['8 + 70% to 400% of Trick power, by the hand', 'Arcane damage', 'A straight flush or better: area 5×5', 'Needs 3 cards in hand'], ...DECK, name: 'Show Hand', kind: 'spell', tk: 'showhand', cd: 2, range: 5, aoe: 1, target: 'cell', dtype: 'arcane', desc: 'Lays down her whole hand (3 cards at least) as a poker hand, and it goes off on the foes within 1 of a cell within 5: 8 + Trick power × the hand (high card 70%, a pair 100%, two pair 130%, three of a kind 160%, a straight 190%, a flush 210%, a full house 250%, four of a kind 290%, a straight flush 340%, five of a kind 370%, a royal flush 400%; a straight flush or better reaches 2 cells). Jokers are wild. Her hand is empty after.' },
  // (Grand Prestidigitator 10; rpg/combat.js abilityRange: TK_LONG)
  long_throw: { ...TK, name: 'Long Throw', kind: 'passive', mods: {}, desc: 'A flick of the wrist that sends a card the length of a stage: her attacking plays and curses that reach 5 or more (Spade Edge, Show Hand, Off With Their Heads, Deal Fate, Juggler\'s Volley, Hex Card, Bad Beat, Dead Man\'s Hand, Hat Trick, Dance Puppet, Mistress of Illusions) reach 2 cells farther.' },
  watch_closely: { ...TK, name: 'Watch Closely', kind: 'passive', mods: { eva: 5, crit: 5 }, desc: 'Look at this hand, not that one: +5 Evasion and +5% critical-hit chance.' },
  // ---- Arcane Harlequin
  harlequin_flip: { ...TK, facts: ['You: +15 evasion until your next turn'], name: 'Harlequin Flip', kind: 'utility', tk: 'flip', quick: true, sp: 4, cd: 3, range: 3, target: 'cell', desc: 'A flip to an empty cell within 3, and +15 Evasion until her next turn. It leaves her action free.' },
  card_sharp: { ...TK, name: 'Card Sharp', kind: 'passive', mods: {}, desc: 'She draws 2 cards at the start of each of her turns, not 1.' },
  // ---- Phantom Illusionist
  phantom_double: { ...TK, facts: ['2 doubles (3 with Masked Ball), 3 turns'], name: 'Phantom Double', kind: 'buff', tk: 'double', mp: 6, cd: 4, target: 'self', desc: 'Two doubles of her flicker about her for 3 turns: each of the next 2 blows aimed at her alone strikes a double instead, and it vanishes. (Area attacks find the real one.)' },
  into_the_garden: { ...TK, facts: ['Out at the start of your next turn: 30% HP back, 3 cards drawn'], name: 'Into the Wonder Garden', kind: 'utility', tk: 'garden', mp: 8, cd: 5, range: 8, target: 'cell', desc: 'She steps into the Wonder Garden, which is hers, and nothing on the field can touch her; poison, bleeding, burning, festering, blindness, slowness and fear stay behind on the field. At the start of her next turn she steps out at the cell she chose (within 8), with 30% of her HP back and 3 cards drawn.' },
  smoke_and_mirrors: { ...TK, aim: 'You and friends within 2 cells', name: 'Smoke and Mirrors', kind: 'buff', mp: 6, cd: 4, target: 'self', aoe: 2, allies: true, selfStatus: [['eva_up', 1, 2, 20]], desc: 'Her friends within 2 (and she) flicker and double: +20 Evasion for 2 turns.' },
  // ---- Fate Dealer
  stack_the_deck: { ...TK, facts: ['Draws 2'], name: 'Stack the Deck', kind: 'utility', tk: 'stack', quick: true, mp: 3, cd: 3, target: 'self', desc: 'She draws 2, then slips her lowest card to the bottom of the deck. It leaves her action free.' },
  loaded_deck: { ...TK, name: 'Loaded Deck', kind: 'passive', mods: {}, desc: 'A card under 5 she draws goes straight back, and she draws again (once for each draw).' },
  deal_fate: { ...TK, odds: true, facts: ['A card to each foe: 4 + 50% of Trick power', 'Arcane damage', 'A court card: its suit\'s worst'], ...DECK, name: 'Deal Fate', kind: 'spell', tk: 'fate', mp: 8, cd: 4, range: 5, aoe: 2, target: 'cell', dtype: 'arcane', desc: 'Deals a card off the top of her deck to every foe within 2 of a cell within 5: each takes 4 + 50% of Trick power by its card, and a court card does its suit\'s worst to it (a spade bleeds it for 3 turns, a heart may charm it for a turn, a club may stun it for a turn, a diamond may crack its armour, −30% Defence for 3 turns; a Joker does one of the four).' },
  // ---- Wicked Wonder
  // her domain: the Wonder Garden over the whole field, once a battle (rpg/trickery.js tkDomTurn). Everything of hers that
  // opens the garden sits at the top rank of its class (Into the Wonder Garden, Wonderland, Paradox).
  wonderland: { ...TK, aim: 'The whole field, for 5 rounds', facts: ['Foes: Slowed, unresisted', 'A foe\'s debuff on you: 50% chance it turns into the opposite buff', 'Friends: each holds a card of yours, a new one every turn, that goes with their weapon attacks', 'You: move by teleport, up to 9 steps', 'Your attacks: 60% chance of 1 to 3 cards at those struck, 5 + 45% of Trick power each', 'Your Evasion counts for nothing; once a round the first blow at you misses', 'Ready again 5 rounds after it ends'], name: 'Wonderland', kind: 'spell', tk: 'wonder', mp: 20, cd: 5, cdRounds: true, cdAfter: true, target: 'self', desc: 'Her domain. The whole field becomes the Wonder Garden for 5 rounds, and she can open it again 5 rounds after it has ended. While it stands, every foe is slowed, and nothing resists or removes it. Whenever a foe tries to put a debuff on her, there is a 50% chance that it turns into the opposite buff instead: Defence down becomes Defence up, Slowed becomes Hasted, and Poisoned becomes resistance to poison. Each of her friends holds a random card from her deck, and gets a new one at the start of each of their turns. The card goes with every attack they make with their weapon, plain attacks and skills alike. A spade cuts the foe for 5 + 45% of her Trick power, and a club strikes it for as much and knocks it back a cell. A heart heals the friend who attacks for as much, and a diamond puts a barrier of as much round them for 3 turns. The higher the card, the stronger it is. A court card (Jack, Queen, King, Ace or Joker) does more: the spade leaves the foe Bleeding, the club may stun it, the heart also cures debuffs and leaves the friend Regenerating, and the diamond raises Magic Defence. Her own move becomes a teleport onto any open cell up to 9 steps away. Each time she attacks, 60% of the time 1 to 3 cards off her deck fly at the foes she struck (5 + 45% of Trick power each, by the card). Her Evasion counts for nothing, but once a round the first attack that would hit her (spells too) misses. Wonderland ends at once if she falls or is stunned, asleep or frozen. ' + CLASH_TEXT + ' (In a clash, 80% of her Trick power counts as her weapon power.)' },
  full_sleeve: { ...TK, name: 'Full Sleeve', kind: 'passive', mods: {}, desc: 'She can hold 7 cards, and starts each fight with 4.' },
  jokers_wild: { ...TK, name: 'Jokers Wild', kind: 'passive', mods: {}, desc: 'Two more Jokers in her deck (4), and a Joker plays at 135%.' },
  // ---- Grand Prestidigitator
  sleight_of_hand: { ...TK, name: 'Sleight of Hand', kind: 'passive', mods: { tatkPct: 0.1, acc: 5 }, desc: 'Trick power +10% and +5 Accuracy.' },
  trap_card: { ...TK, odds: true, facts: ['Lies 6 rounds · 3 at most at once', 'The first foe to step on it springs it, by its suit'], ...DECK, name: 'Trap Card', kind: 'utility', tk: 'trap', quick: true, cd: 2, range: 4, target: 'cell', desc: 'Lays her lowest card face down on an empty cell within 4, for 6 rounds (3 at most at once). The first foe to step on it springs it: a spade cuts it (6 + 60% of Trick power, by the card, and it never misses), a heart may charm it, a club may stun it and knocks it back, a diamond roots it there. Whatever it does lasts through the foe\'s next turn, and the foe\'s move ends on the card. Laying it leaves her action free.' },
  shuffle_up: { ...TK, name: 'Shuffle Up', kind: 'utility', tk: 'shuffle', quick: true, cd: 3, target: 'self', desc: 'Her hand goes back in the deck, the deck is shuffled, and she draws as many as she held and one more (3 at least). It leaves her action free.' },
  fifty_two_pickup: { ...TK, aim: '8 cards at random foes within 3 cells of you', facts: ['2 + 25% of Trick power each', 'Slashing damage'], ...DECK, name: 'Fifty-Two Pickup', kind: 'spell', tk: 'pickup', mp: 8, cd: 4, target: 'self', aoe: 3, dtype: 'slash', desc: 'The top 8 cards of her deck go flying: each strikes a random foe within 3 for 2 + 25% of Trick power, by the card.' },
  encore: { ...TK, name: 'Encore', kind: 'passive', mods: {}, desc: 'Makes Show Hand better, the skill that plays every card she holds at once. She keeps the highest card afterwards, so she never starts again with an empty hand.' },
  // ---- Arcane Jester
  jugglers_volley: { ...TK, aim: '3 cards at random foes and friends within 5 (7 with Long Throw)', facts: ['Each plays its suit at 55%'], ...DECK, name: 'Juggler\'s Volley', kind: 'spell', tk: 'volley', sp: 4, cd: 2, range: 5, target: 'self', desc: 'The top 3 cards of her deck, juggled and let go: each plays its suit at 55% (a spade or club at a random foe within 5, a heart on the most hurt friend within 5, a diamond as a barrier on her). A Joker plays as a heart if a friend in reach is under half their HP, else as a spade. A spade or club with no foe in reach, or a heart with nobody hurt, is wasted.' },
  pratfall: { ...TK, aim: 'Foes within 2 cells of you', name: 'Pratfall', kind: 'debuff', sp: 3, cd: 3, target: 'self', aoe: 2, status: [['taunt', 0.7, 2]], selfStatus: [['eva_up', 1, 1, 25]], desc: 'A fall nobody can look away from: foes within 2 may be Taunted into coming at her for 2 turns, and she gains +25 Evasion until her next turn.' },
  fools_licence: { ...TK, name: 'Fool\'s Licence', kind: 'passive', mods: { immune: ['fear', 'charm'], mdef: 3 }, desc: 'Nobody takes the fool seriously, least of all the fool: she cannot be made Afraid or Charmed, and +3 Magic Defence.' },
  court_of_fools: { ...TK, aim: 'You and friends within 3 cells', name: 'Court of Fools', kind: 'buff', mp: 8, cd: 5, target: 'self', aoe: 3, allies: true, selfStatus: [['haste', 1, 2]], desc: 'Her friends within 3 (and she) run rings round the enemy: Hasted for 2 turns.' },
  // ---- Hex Dealer
  hex_card: { ...TK, odds: true, facts: ['Your lowest card: a curse by its suit (90%)', 'Bleeding, Festering, Slowed or −30% defence'], ...DECK, name: 'Hex Card', kind: 'debuff', tk: 'hex', mp: 3, cd: 1, range: 5, target: 'enemy', desc: 'Deals her lowest card to a foe within 5 as a curse, by its suit: a spade bleeds it for 3 turns, a heart festers its wounds for 3, a club slows it for 2, a diamond cracks its armour (−30% Defence) for 3. A Joker curses as a suit at random. The curse takes 90% of the time, less against a strong Magic Defence.' },
  black_card: { ...TK, name: 'Black Card', kind: 'passive', mods: {}, desc: 'Makes Hex Card better, the skill that curses a foe with a card. The card now hurts the foe as well: 4 + 40% of Trick power as negative energy.' },
  bad_beat: { ...TK, name: 'Bad Beat', kind: 'debuff', mp: 6, cd: 3, range: 5, aoe: 1, target: 'cell', status: [['atk_down', 0.75, 3, 0.25], ['mark', 0.6, 3]], desc: 'Their luck turns: foes within 1 of a cell within 5 may deal 25% less damage, and be Marked (+20% damage taken), for 3 turns.' },
  dead_mans_hand: { ...TK, facts: ['3 + 40% of Trick power per black card in hand', 'Negative damage', 'An Ace and an 8 among them: may kill outright (not bosses)'], ...DECK, name: 'Dead Man\'s Hand', kind: 'spell', tk: 'deadman', mp: 10, cd: 5, range: 5, target: 'enemy', dtype: 'negative', desc: 'Every black card in her hand (spades and clubs), played at one foe within 5: each strikes for 3 + 40% of Trick power, by the card. Aces and eights among them both, and a foe that is not a boss may simply die.' },
  // ---- Mad Hatter
  hat_trick: { ...TK, odds: true, facts: ['90% chance: Hatted, 3 turns'], name: 'Hat Trick', kind: 'debuff', tk: 'hat', mp: 4, cd: 2, range: 5, target: 'enemy', desc: 'A top hat on a foe within 5 (it takes 90% of the time, less against a strong Magic Defence), for 3 turns (one hat out at a time; the old one comes back). Her card plays against a hatted foe never miss and strike 25% harder; at the start of its turn it may fumble with the hat (30%) and lose the turn; and if it falls while hatted, the hat comes home with 2 cards in it.' },
  tea_party: { ...TK, aim: 'You and friends within 2 cells', facts: ['+20% for every heart in your hand', 'Cures fear, charm, slowness and blindness'], name: 'Tea Party', kind: 'heal', tk: 'tea', mp: 8, cd: 4, target: 'self', aoe: 2, allies: true, power: 0.6, base: 8, energy: 'none', desc: 'Tea for everyone within 2: each friend (and she) heals 8 + 60% of Trick power, 20% more for every heart in her hand, and sheds fear, charm, slowness and blindness.' },
  hat_stand: { ...TK, name: 'Hat Stand', kind: 'passive', mods: {}, desc: 'Makes Hat Trick better, the skill that puts a top hat on a foe. She can have two foes hatted at once (it was one).' },
  mad_as_a_hatter: { ...TK, name: 'Mad as a Hatter', kind: 'passive', mods: {}, desc: 'Makes Hat Trick better, the skill that puts a top hat on a foe. When a hatted foe fumbles with the hat, it no longer just loses its turn: it is Charmed for that turn, and attacks its own side.' },
  // ---- Phantom Puppeteer
  marionette_strings: { ...TK, facts: ['Pulls up to 3 cells toward you', 'Rooted, 1 turn', 'Not giants or bosses'], name: 'Marionette Strings', kind: 'debuff', tk: 'strings', mp: 5, cd: 2, range: 6, target: 'enemy', desc: 'Strings on a foe within 6 that she can see (not a giant or a boss): pulled up to 3 cells toward her, and Rooted for a turn. A dwarf, or a foe under an open umbrella, will not be pulled, but is Rooted all the same.' },
  dance_puppet: { ...TK, name: 'Dance, Puppet', kind: 'debuff', mp: 8, cd: 4, range: 5, target: 'enemy', status: [['charm', 0.6, 2]], desc: 'A foe within 5 may dance for her side for 2 turns (Charmed).' },
  tangled_strings: { ...TK, name: 'Tangled Strings', kind: 'passive', mods: {}, desc: 'Her card plays strike a Rooted or Charmed foe 30% harder.' },
  // ---- Masquerade Sorceress
  masquerade: { ...TK, aim: 'You and friends within 2 cells', facts: ['Masked, 3 turns: the first blow aimed at them strikes the mask'], name: 'Masquerade', kind: 'buff', tk: 'masque', mp: 6, cd: 4, target: 'self', aoe: 2, desc: 'Masks for her friends within 2 (and her), for 3 turns: the first blow aimed at each of them alone strikes only the mask.' },
  mistress_of_illusions: { ...TK, name: 'Mistress of Illusions', kind: 'debuff', mp: 8, cd: 4, range: 5, aoe: 1, target: 'cell', status: [['blind', 0.8, 2], ['charm', 0.3, 1]], desc: 'Foes within 1 of a cell within 5 cannot trust their eyes: Blinded for 2 turns, and some Charmed for 1.' },
  masked_ball: { ...TK, name: 'Masked Ball', kind: 'passive', mods: {}, desc: 'Makes Phantom Double and Masquerade better, the skills that make foes hit an illusion instead of the real target. Phantom Double makes 3 doubles (it was 2), and each mask from Masquerade stops 2 blows (it was 1).' },
  // ---- Cheshire Trickster
  vanishing_grin: { ...TK, facts: ['You: Hidden, 2 turns'], name: 'Vanishing Grin', kind: 'utility', tk: 'grin', sp: 4, cd: 3, range: 4, target: 'cell', desc: 'Gone, and then on an empty cell within 4, Hidden for 2 turns: no one can aim at her from range, and her next blow is a sneak attack.' },
  all_mad_here: { ...TK, aim: 'Foes within 3 cells of you', name: 'We\'re All Mad Here', kind: 'debuff', mp: 10, cd: 5, target: 'self', aoe: 3, status: [['charm', 0.4, 1], ['slow', 0.6, 2]], desc: 'Foes within 3 may be Charmed for a turn and Slowed for 2.' },
  grin_without_a_cat: { ...TK, name: 'Grin Without a Cat', kind: 'passive', mods: { eva: 8, move: 1 }, desc: '+8 Evasion and +1 move.' },
  // ---- Queen of Spades
  off_with_their_heads: { ...TK, ...DECK, name: 'Off With Their Heads', kind: 'spell', tk: 'card', card: 'S', queen: true, mp: 6, cd: 3, range: 5, power: 1.3, base: 8, critBonus: 5, dtype: 'slash', target: 'enemy', desc: 'Plays her highest spade at a foe within 5: 8 + 130% of Trick power, by the card (a court spade bleeds it, as Spade Edge). A foe that is not a boss and is under 2.5% of its HP for every pip of the card (35% for an Ace) loses its head.' },
  royal_decree: { ...TK, aim: 'You and friends within 3 cells', facts: ['+10% damage, +5% for every court card in your hand, 3 turns'], name: 'Royal Decree', kind: 'buff', tk: 'decree', mp: 8, cd: 4, target: 'self', aoe: 3, desc: 'Her friends within 3 (and she) deal 10% more damage for 3 turns, and 5% more for every court card in her hand.' },
  spade_court: { ...TK, name: 'Spade Court', kind: 'passive', mods: {}, desc: 'Every spade she plays counts as a court card.' },
  // ---- Grand Trickster
  the_prestige: { ...TK, facts: ['A foe moved: Off Guard, 1 turn', 'Not bosses'], name: 'The Prestige', kind: 'utility', tk: 'prestige', mp: 10, cd: 4, range: 8, target: 'any', desc: 'She and anyone within 8 trade places in a blink: a friend, or a foe that is not a boss and that she can see (unless it is beside her). A foe moved so is Off Guard for a turn.' },
  paradox: { ...TK, name: 'Paradox', kind: 'passive', mods: {}, desc: 'Once a battle, the blow that would fell her did not happen, instant death too: she is left at 1 HP, rid of poison, burning, bleeding and festering, in the Wonder Garden for 2 turns: she sits out her next turn there and steps out at the start of the one after, with 50% of her HP back and 2 cards drawn. It cannot happen when she is the last of her side still alive.' },
  grand_finale: { ...TK, aim: 'Every card in your hand, at foes and friends within 6', facts: ['Each at full strength', 'Then draws 5'], ...DECK, name: 'Grand Finale', kind: 'spell', tk: 'finale', mp: 16, cd: 6, target: 'self', aoe: 6, desc: 'Every card in her hand at once, at full strength: spades and clubs at random foes within 6, hearts on the most hurt friend within 6, diamonds as barriers on the friend within 6 with the least. A Joker plays as a heart if a friend is under half their HP, else as a spade. A spade or club with no foe in reach, or a heart with nobody hurt, is wasted. Then she draws a fresh hand of 5.' },
  // ---- her umbrella (data/items.js tt_umbrella grants it)
  open_umbrella: { ...TK, facts: ['Shots, throws and spells at you: −40%', 'No knockback'], name: 'Open the Umbrella', kind: 'buff', sp: 2, cd: 3, target: 'self', selfStatus: [['brolly', 1, 2]], desc: 'Raincheck, open over her shoulder for 2 turns: arrows, shots, thrown things and spells do 40% less to her, and nothing can knock her back.' },
  // ---- Cat's Paw: her black cat (rpg/trickery.js, the cat's part). What she asks of it needs it on the field and on its
  // feet; none of it needs her deck.
  the_black_cat: { ...TK, name: 'The Black Cat', kind: 'passive', mods: {}, desc: 'When every fight begins, her black cat is sitting at her feet, and it stays for the whole fight (if she falls, it stays by her). It fights on her side and is led as she is: by you, or on Auto. It is as strong as a cat of her level can be, at 64% with the first Cat\'s Paw level and 4% more for every level after (100% at the tenth). It claws (a blow that may leave the foe Bleeding) and pounces (a leap of 2 or 3 cells at a foe, 120%, that may Blind it). If it falls, it is gone for the rest of the fight.' },
  two_herrings: { ...TK, aim: 'Your cat, wherever it is', facts: ['Cat heals 25% HP', 'Its next blow that lands in 3 turns: +50%'], name: 'Two Herrings', kind: 'utility', tk: 'herring', cat: true, quick: true, sp: 3, cd: 3, target: 'self', desc: '"And what do I get?" "Two herrings." The cat, wherever it is on the field, eats: it heals 25% of its HP, and its next blow that lands in its next 3 turns strikes 50% harder. It leaves her action free.' },
  by_scent: { ...TK, name: 'By Scent', kind: 'passive', mods: {}, desc: 'The cat goes by its nose: +15 Accuracy for it, and at the start of each of its turns every Hidden foe within 3 cells of it is found (no longer Hidden).' },
  go_on_then: { ...TK, aim: 'A foe within 5 cells of your cat', facts: ['Cat pounces: 120% weapon damage, 30% chance: Blinded, 1 turn'], name: 'Go On, Then', kind: 'utility', tk: 'catgo', cat: true, quick: true, sp: 4, cd: 3, range: 5, target: 'enemy', desc: 'She points; the cat goes. It streaks to a foe within 5 cells of the cat (anyone it can reach a cell beside), lands there and pounces (120%, and it may Blind the foe for a turn), without spending its own turn. It leaves her action free.' },
  ring_the_bell: { ...TK, odds: true, aim: 'Within 2 cells of your cat', facts: ['Friends: cures charm, fear and sleep', 'Foes: 60% chance: Silenced, 1 turn'], name: 'Ring the Bell', kind: 'debuff', tk: 'bell', cat: true, mp: 5, cd: 4, target: 'self', desc: 'The bell on the cat\'s collar, rung hard ("like having a bell go off in there"): friends within 2 cells of the cat (she too, if she is there) shake off Charm, Fear and Sleep, and foes within 2 cells of it may be Silenced for a turn.' },
  nine_lives: { ...TK, name: 'Nine Lives', kind: 'passive', mods: {}, desc: 'Once a fight, the blow that would fell the cat does not: it lands on its feet with 40% of its HP, rid of poison, burning and bleeding. Instant death too.' },
  by_that_door: { ...TK, name: 'I Sit by That Door', kind: 'passive', mods: {}, desc: '"I sit by that door for a living. Nobody came through it." While the cat is beside her, a foe that strikes at her from beside her is struck back by the cat, if it can reach it (once between the cat\'s turns).' },
  three_herrings: { ...TK, name: '...Three Herrings', kind: 'passive', mods: {}, desc: 'Makes Two Herrings better, the skill she feeds her cat with. When she uses it, the cat now heals 40% of its HP (it was 25%). The cat\'s next two blows that land then strike 50% harder (it was only the next one), if they land within its next 3 turns.' },
  black_cat_crossing: { ...TK, name: 'Black Cat Crossing', kind: 'passive', mods: {}, desc: 'Bad luck to cross it: every blow the cat lands may leave the foe Marked for 2 turns (50%), taking 20% more damage from everyone.' },
  whats_your_name: { ...TK, name: 'What\'s Your Name?', kind: 'passive', mods: {}, desc: '"One of these days you\'ll ask me what my name is." She asked. (It told her. It is not telling you.) The cat is a quarter stronger in everything (HP, blows, Defence and Magic Defence), has +10 Evasion and +1 move, and Nine Lives sets it on its feet with 60% of its HP.' },
  // the cat's own (data/monsters.js tt_cat)
  cat_pounce: { name: 'Pounce', kind: 'melee', school: 'monster', sp: 5, cd: 3, range: 3, charge: true, power: 1.2, dtype: 'slash', target: 'enemy', status: [['blind', 0.3, 1]], desc: 'The black cat\'s: a leap in a straight line at a foe 2 or 3 cells away, all claws: 120% damage as slashing damage, with a 30% chance to Blind it for 1 turn. The leap is its move, so it pounces before moving.' },
};

export const TRICK_STATUS_NAMES = { decoy: 'Phantom double', masked: 'Masked', hatted: 'Hatted', brolly: 'Under the umbrella', wslow: 'Slowed in Wonderland', wgarden: 'Trap Trick\'s card', wland: 'Wonderland', herring: 'Fed herrings',
  res_poison: 'Resists poison', res_burn: 'Resists burning', res_bleed: 'Resists bleeding', wideawake: 'Wide awake', elude: 'Hard to catch' };
// Wonderland, her domain (rpg/trickery.js tkDom...): its numbers. (rounds, #375, the owner: "Wonderland skills should last
// 5 rounds", and not once a battle. #470, the owner: "she can cast Wonderland again 5 rounds after it's been used up": its
// wait, the skill's own cd, starts when it ends, however it ends. Both go by the battle's round counter and not by her
// turns: quick as she is, she takes several to a round.) turn: how often a debuff meant for her comes out the other way round.
export const WONDERLAND = { rounds: DOMAIN_ROUNDS, blink: 9, turn: 0.5, cardChance: 0.6, cardsMax: 3, cardPower: 0.45, cardBase: 5 };
// What each debuff turns into on her in Wonderland (#470, the owner: "defense down is placed on her, it gets defense up. If
// poison is placed on her, she gets a buff that makes her more likely to resist poison instead, and stuff like that"):
// [the buff, how much of it: a number, or nothing for as much as the debuff would have been]
export const TURNED = {
  def_down: ['def_up'], mdef_down: ['mdef_up'], atk_down: ['atk_up'], dented: ['def_up', 0.2], blind: ['acc_up', 30], slow: ['haste', 0], root: ['haste', 0], dimlock: ['haste', 0],
  poison: ['res_poison', 0], burn: ['res_burn', 0], bleed: ['res_bleed', 0], fester: ['regen', 0.05], rot: ['regen', 0.05], feudwound: ['regen', 0.05],
  stun: ['wideawake', 0], sleep: ['wideawake', 0], frozen: ['wideawake', 0], charm: ['mindward', 0], fear: ['bless', 0], silence: ['empower', 0.2], mark: ['elude', 0], taunt: ['hidden', 0], hatted: ['masked', 1], wet: ['ward_lightning', 0],
  infaway: ['haste', 0], infroad: ['haste', 0], infpin: ['elude', 0], // (Gojo's: data/infinity.js)
};
export const TRICK_STATUS_HELP = {
  decoy: 'the next blow aimed at them alone strikes a double or a mask instead',
  masked: 'the first blow aimed at them alone strikes only the mask',
  hatted: 'Trap Trick\'s cards never miss it and strike 25% harder; it may fumble with the hat and lose its turn',
  brolly: 'ranged blows and spells do 40% less; cannot be knocked back',
  wslow: 'slowed while Trap Trick\'s Wonderland stands; nothing resists or removes it',
  wgarden: 'holds a card from Trap Trick\'s deck while Wonderland stands, a new one at the start of each of their turns. It goes with every attack they make with their weapon: a spade cuts the foe, a club strikes it and knocks it back, a heart heals them, a diamond puts a barrier round them',
  res_poison: 'Poisoned takes hold of them half as often, and poison does them half damage each turn',
  res_burn: 'Burning takes hold of them half as often, and it does them half damage each turn',
  res_bleed: 'Bleeding takes hold of them half as often, and it does them half damage each turn',
  wideawake: 'cannot be stunned, frozen or put to sleep by an enemy',
  elude: 'takes 20% less damage',
  wland: 'moves by stepping through the garden (any open cell up to 9 steps away); half the debuffs foes try to put on her turn into the opposite buff; 60% of the time her attacks send 1 to 3 cards after the foes struck; no Evasion, but the first attack each round that would hit her misses',
  herring: 'its next blow that lands (or next two, with three herrings) strikes 50% harder',
};
