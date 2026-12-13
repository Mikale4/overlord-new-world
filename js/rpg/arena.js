// The arenas of the three great cities, and every kind of fight in them. Pure rules on the save state S: the game
// layer (game/game.js arenaFight) fights each match on the arena's own floor, and ui.js openArena shows the card.
//
//   the Imperial Arena, Arwintar (world/arwintar.js): from the story. The Empire's Grand Arena, where workers fight
//     between jobs, beasts are brought in from every border and the house takes bets on everything; its champion is
//     Go Gin the Martial Lord, a war troll, whom Ainz Ooal Gown fought there. The Emperor's Games, the marks, the
//     gauntlet and the rest of what happens there in this game are invented.
//   the Royal Lists, Re-Estize (world/reestize.js): the King's Tournament is from the story (Gazef Stronoff won it
//     as a commoner, beating Brain Unglaus in the final, and became Warrior Captain); the tilt-yard itself, its
//     champion and everything held there between tournaments are invented.
//   the Proving Ground, E-Rantel (world/structures.js): invented, an old amphitheatre outside the West Gate.
//
// Every fight is real: the gladiators are characters with a race, a class, levels and gear (fighterChar), the
// beasts are the game's monsters, and the bouts you bet on and the tournament matches you don't fight in are
// fought out by the battle engine itself (simulate), not rolled.
import { RNG, hashStr, clamp, fmtCoins } from '../core/math.js';
import { dayOf, HOUR } from '../sim/time.js';
import * as CH from './character.js';
import { ITEMS, canTemper } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { startingKit } from '../data/kits.js';
import { reworkPlan } from './smithing.js';
import { Battle, unitFromChar, unitFromMonster, plural, connectGrid } from './combat.js';

// ------------------------------------------------------------------------------------------ the arenas
// band: the levels of its fighters; purse: how well it pays; beasts: [monster, lowest level it is put in at];
// cup: its tournament, held every `every` days on day `at` of the cycle; shop: what its quartermaster gives for marks.
export const ARENAS = {
  erantel: {
    name: 'the Proving Ground', short: 'Proving Ground', city: 'E-Rantel', canon: false, band: [1, 18], purse: 1, master: 'the Master of the Ring',
    about: 'An old stone amphitheatre outside E-Rantel\'s West Gate, built for the garrison\'s drills when the city was young. The council lets it out now: most days there are bouts for copper and iron plates, sellswords and anyone else with nerve, and beasts brought down from the hills. Fights are to submission; the garrison\'s surgeon and a priest from the temple keep the losers alive.',
    races: ['human', 'human', 'human', 'human', 'dwarf', 'half_elf', 'elf'],
    classes: ['fighter', 'warrior', 'warrior', 'thief', 'ranger', 'monk', 'cleric', 'mage', 'bard', 'shaman'],
    beasts: [['goblin', 1], ['wolf', 2], ['boar', 3], ['hobgoblin', 5], ['dire_wolf', 7], ['ogre', 9], ['wraith', 12], ['quagoa_lord', 12, 'dwarf_visit'], ['troll', 16],
      ['elder_lich', 22, 'erantel.sorcerer'], ['frost_dragon', 28, 'feo_berkana'], ['soul_eater', 34, 'erantel.sorcerer'], ['death_knight', 35, 'erantel.sorcerer'],
      ['skeletal_dragon', 38, 'erantel.sorcerer'], ['fog_knight', 74, 'erantel.sorcerer'], ['grave_lich', 78, 'erantel.sorcerer'], ['elder_soul_eater', 84, 'erantel.sorcerer']],
    names: 'kingdom',
    // it grows (growth below): what each turn of the story adds to the levels of its fighters, and why
    grows: [
      ['dance_of_death', 2, 'Since the night the dead rose in the cemetery, the garrison drills here in earnest.'],
      ['adamantite', 2, 'Momon\'s adamantite plate has drawn sellswords from all over the Kingdom to E-Rantel, and they come here to be seen.'],
      ['god_battle', 2, 'Every fighter in the city wants to try their arm since the tale of Momon\'s fight with the vampire got about.'],
      ['capital_riot', 3, 'Fighters who held the line against Jaldabaoth\'s demons in the capital have come here looking for work.'],
      ['massacre', 4, 'The few who lived through the Katze Plains fight like people with nothing left to fear.'],
      ['erantel.sorcerer', 4, 'The city is the Sorcerer King\'s now: his undead fill the beast pens, and only the hardest fighters stayed.'],
      ['dwarf_visit', 1, 'Dwarves from the Azerlisia Mountains come down to fight here, and quagoa are brought down in chains.'],
      ['feo_berkana', 2, 'Since Feo Berkana fell, frost dragons are brought down from the mountains for the beast hunts.'],
      ['guild_reform', 2, 'The new Adventurers\' Guild sends its trainees here to be tested against the best.'],
    ],
    champion: { kind: 'char', id: 'champ_erantel', name: 'Hilde Brandt', epithet: 'the Anvil', race: 'human', sex: 'f', cls: 'warrior', lvl: 18, solo: true,
      equip: { main: 'flamberge', body: 'brigandine', head: 'steel_sallet', hands: 'ogre_gauntlets' }, look: { hair: 0x8a5a2a, hairStyle: 1, armor: 'plate', armorCol: 0x8a8a90 },
      about: 'A sergeant of the E-Rantel garrison who has held the Proving Ground for six years. She fights for the joy of it and gives her purses to the garrison widows.' },
    championPrize: { coin: 1500, items: ['champions_torc'] },
    cup: { name: 'the Garrison Cup', every: 10, at: 4, fee: 40, need: 1, prize: 600, items: ['victors_wreath'] },
    shop: [['potion_minor', 1], ['potion_healing', 3], ['buckler', 3], ['pit_wraps', 8], ['gambeson', 3], ['spiked_knuckles', 18], ['archer_bracers', 16], ['proving_gladius', 22], ['kite_shield', 20]],
  },
  capital: {
    name: 'the Royal Lists', short: 'Royal Lists', city: 'Re-Estize', canon: 'partly', band: [6, 30], purse: 2.2, master: 'the Herald of the Lists',
    about: 'The tilt-yard in the Old Town where the King\'s Tournament is fought under the banners of the great houses. Gazef Stronoff won the King\'s Tournament as a commoner, beating Brain Unglaus in the final, and King Ramposa made him Warrior Captain. Between tournaments the lists are let out for bouts and wagers, which the Eight Fingers\' bookmakers would very much like to fix.',
    races: ['human', 'human', 'human', 'human', 'human', 'half_elf', 'dwarf'],
    classes: ['fighter', 'fighter', 'warrior', 'ranger', 'thief', 'cleric', 'mage', 'monk', 'bard', 'samurai'],
    beasts: [['dire_wolf', 7], ['ogre', 9], ['hobgoblin', 5], ['troll', 16]],
    names: 'kingdom',
    champion: { kind: 'char', id: 'champ_capital', name: 'Sir Roland Ashworth', epithet: 'the King\'s Lance', race: 'human', sex: 'm', cls: 'fighter', lvl: 30, solo: true,
      equip: { main: 'longsword_mithril+2', off: 'tourney_shield', body: 'fullplate_mithril', head: 'jousting_helm' }, look: { hair: 0xc8a060, cape: 0xa32b2b, armor: 'plate', armorCol: 0xd0d0d8 },
      about: 'A knight of a minor house, three times winner of the King\'s Tournament since Gazef Stronoff left the lists for the Royal Army. He has never forgiven Gazef for being born a commoner.' },
    championPrize: { coin: 9000, items: ['champion_spurs'] },
    cup: { name: 'the King\'s Tournament', every: 30, at: 15, fee: 250, need: 2, prize: 5000, items: ['kings_champion_sword'] },
    shop: [['potion_healing', 3], ['potion_greater', 9], ['kite_shield', 14], ['lion_helm', 40], ['tourney_shield', 30], ['jousting_helm', 34], ['royal_tabard', 45], ['spellward_amulet', 38]],
  },
  arwintar: {
    name: 'the Imperial Arena', short: 'Imperial Arena', city: 'Arwintar', canon: true, band: [8, 40], purse: 3, master: 'the Master of the Arena',
    about: 'The Grand Arena of Arwintar, where the Empire comes to watch blood spilt for money. Workers fight between jobs, monsters are brought in from every border, and the house takes bets on everything. Its champion is Go Gin, the Martial Lord: a war troll, a rare kind of troll bred for battle, who has learned the martial arts as only seasoned warriors do. Fights are to submission; the arena\'s priests keep the losers alive, mostly.',
    races: ['human', 'human', 'human', 'elf', 'dwarf', 'half_elf', 'human'],
    classes: ['fighter', 'warrior', 'thief', 'ranger', 'monk', 'samurai', 'gunner', 'mage', 'cleric', 'bard', 'shaman', 'druid'],
    beasts: [['dire_wolf', 8], ['ogre', 9], ['quagoa_lord', 12], ['troll', 16], ['wraith', 14]],
    names: 'empire',
    champion: { kind: 'beast', id: 'champ_arwintar', mid: 'go_gin', lvl: 33, name: 'Go Gin, the Martial Lord', solo: false },
    championPrize: { coin: 25000, items: ['champion_belt'] },
    cup: { name: 'the Emperor\'s Games', every: 15, at: 9, fee: 600, need: 2, prize: 14000, items: ['laurel_crown'] },
    shop: [['potion_greater', 8], ['mana_potion', 3], ['imperial_gladius', 40], ['retiarius_trident', 48], ['quicksilver_ring', 60], ['nightveil', 70], ['longsword_mithril', 30]],
  },
};
export const ARENA_IDS = Object.keys(ARENAS);
// What the crowd knows you as at each arena, by the fame you have won there; and what each rank lets you enter.
export const RANKS = [
  { id: 'unknown', name: 'Unknown', fame: 0 }, { id: 'novice', name: 'Novice', fame: 10 }, { id: 'contender', name: 'Contender', fame: 40 },
  { id: 'veteran', name: 'Veteran', fame: 100 }, { id: 'favourite', name: 'Crowd Favourite', fame: 220 },
];
export const rankOf = (fame) => { let k = 0; RANKS.forEach((r, i) => { if (fame >= r.fame) k = i; }); return k; };
export const MODES = {
  bout: { name: 'Bout', need: 0, desc: 'Today\'s card: three bouts, easy, even and hard. Your whole party fights.' },
  beasts: { name: 'Beast hunt', need: 0, desc: 'Beasts from the hills and beyond, starved for a day. Your whole party fights.' },
  duel: { name: 'Single combat', need: 1, desc: 'You alone against one fighter. Your companions watch from the gate. The crowd pays more to see it.' },
  team: { name: 'Team match', need: 1, desc: 'Your party against a team of the same size.' },
  gauntlet: { name: 'Gauntlet', need: 1, desc: 'Five fights back to back with no rest between them. Take the pot after any of them, or lose it all by falling.' },
  cup: { name: 'Tournament', need: 1, desc: 'Eight fighters, single combat, three rounds. The arena\'s priests heal you between rounds.' },
  wager: { name: 'Wager', need: 0, desc: 'Bet on today\'s exhibition bouts between other fighters: single combat, pairs, a fighter against a beast, and three against three. The house pays out at the odds it set.' },
  champion: { name: 'Champion', need: 3, desc: 'Challenge the champion of the arena. Once a week.' },
};
const DIFF = { easy: { off: -3, more: 0, mul: 0.6, marks: 2, fame: 3 }, even: { off: 0, more: 0, mul: 1, marks: 4, fame: 6 }, hard: { off: 1, more: 1, mul: 1.7, marks: 7, fame: 10 } };
export const GAUNTLET_WAVES = 5;
export const CHAMP_DAYS = 7;

// ------------------------------------------------------------------------------------------ your record there
export function rec(S, id) {
  S.arenas ||= {};
  const r = (S.arenas[id] ||= { fame: 0, marks: 0, wins: 0, losses: 0, day: -1, done: {}, champ: 0, champTry: -99, cups: 0, bets: 0, won: 0 });
  // the old one-bout-a-day ladder at the Imperial Arena (saves from before this): its wins count as fame
  if (id === 'arwintar' && S.arena && !S.arena.moved) { const w = S.arena.wins || 0; r.fame += 15 * w; r.wins += w; if (w >= 5) r.champ = 1; S.arena.moved = true; }
  const d = dayOf(S.t);
  if (r.day !== d) { r.day = d; r.done = {}; }
  return r;
}
export const rankName = (r) => RANKS[rankOf(r.fame)].name;
export const canEnter = (r, mode) => rankOf(r.fame) >= MODES[mode].need;

// ------------------------------------------------------------------------------------------ the fighters
const NAMES = {
  kingdom: {
    m: ['Aldo', 'Bram', 'Cort', 'Dunstan', 'Egon', 'Fenn', 'Garret', 'Hob', 'Ivo', 'Jory', 'Kaspar', 'Lothar', 'Merek', 'Nils', 'Osric', 'Piet', 'Rufus', 'Sten', 'Tam', 'Ulf', 'Varek', 'Wendel'],
    f: ['Ada', 'Berta', 'Cora', 'Dagny', 'Elke', 'Frida', 'Greta', 'Hanne', 'Ilse', 'Jutta', 'Kara', 'Lene', 'Marit', 'Nell', 'Orla', 'Runa', 'Sigrun', 'Tilde', 'Ute', 'Wilma'],
  },
  empire: {
    m: ['Adalbert', 'Bertolt', 'Conrad', 'Dietrich', 'Eckhart', 'Falk', 'Gerhard', 'Heino', 'Jost', 'Kuno', 'Leopold', 'Manfred', 'Norbert', 'Ortwin', 'Reinold', 'Sigbert', 'Theobald', 'Volkmar', 'Wolfram'],
    f: ['Adelind', 'Brunhild', 'Clothilde', 'Dietlind', 'Edeltraud', 'Gerlinde', 'Hildegard', 'Irmgard', 'Kunigunde', 'Liutgard', 'Mechthild', 'Ortrun', 'Roswitha', 'Sieglinde', 'Walburga'],
  },
};
const EPITHETS = ['the Red', 'Ironhide', 'the Butcher', 'Quickstep', 'the Wall', 'Two-Knives', 'the Hound', 'Lucky', 'the Bear', 'Stonefist', 'the Fox', 'the Grin', 'the Ox', 'Half-Ear',
  'the Viper', 'Iron-Jaw', 'the Hammer', 'Blackthorn', 'the Lark', 'Gallows', 'the Mule', 'Smiling', 'the Widow', 'Bonesetter', 'the Ghost', 'Cold-Eye', 'the Bull', 'Redhand'];
const TEAMS = ['the Iron Tusks', 'the Gallows Crew', 'the Red Lanterns', 'the Mudlarks', 'the Six Spears', 'the Black Dogs', 'the Lucky Ones', 'the Ashen Hand', 'the Broken Wheel',
  'the Salt Wolves', 'the Copper Crows', 'the Long Knives', 'the Grey Company', 'the Butcher\'s Boys', 'the Last Laugh', 'the Thornbacks'];
const HAIR = [0x1a1a1a, 0x3a2a1a, 0x5a3a1a, 0x8a5a2a, 0xb08040, 0xd8c890, 0x8a8a8a, 0x6a2a1a];
// the armour look of a class's kit, so a gladiator looks like what they are
const LOOK_ARMOR = { fighter: 'chain', warrior: 'hide', thief: 'leather', ranger: 'leather', monk: 'gi', cleric: 'priest', mage: 'robe', bard: 'fine', shaman: 'hide', samurai: 'plate', gunner: 'leather', druid: 'hide', alchemist: 'robe' };
const ATTRS = {
  fighter: { str: 15, con: 14, dex: 12 }, warrior: { str: 15, con: 15, dex: 11 }, thief: { dex: 15, int: 12, cha: 12 }, ranger: { dex: 15, wis: 12, con: 12 },
  mage: { int: 15, wis: 12, dex: 12 }, cleric: { wis: 15, con: 12, cha: 12 }, monk: { dex: 14, wis: 13, con: 13 }, samurai: { str: 14, dex: 14, con: 12 },
  gunner: { dex: 15, int: 12, con: 12 }, bard: { cha: 15, dex: 13, int: 11 }, shaman: { wis: 15, con: 13, cha: 11 }, druid: { wis: 15, con: 12, dex: 12 }, alchemist: { int: 15, dex: 12, con: 12 },
};
// A class's kit, worked up to what a fighter of this level would carry: a better metal once they can wield it, and
// tempered (+1 from level 7, +2 from 15, +3 from 26), the way the smith would do it for you (rpg/smithing.js).
export function workUp(id0, lvl) {
  let id = String(id0).replace(/\+\d+$/, ''), had = +(String(id0).match(/\+(\d+)$/)?.[1] || 0);
  for (let k = 0; k < 4; k++) { const p = reworkPlan(id); if (!p || (ITEMS[p.to]?.lvl || 1) > lvl) break; id = p.to; }
  const n = Math.max(had, lvl >= 26 ? 3 : lvl >= 15 ? 2 : lvl >= 7 ? 1 : 0);
  if (n && canTemper(id)) id = `${id}+${n}`;
  return ITEMS[id] ? id : ITEMS[id0] ? id0 : null;
}
export function gearFor(race, cls, lvl) {
  const out = {};
  for (const [slot, id0] of Object.entries(startingKit(race, cls).equip)) { const id = workUp(id0, lvl); if (id) out[slot] = id; }
  return out;
}
// One gladiator, the same every time for the same key.
export function gladiator(id, key, lvl) {
  lvl = Math.max(1, Math.round(lvl)); // nobody fights below level 1, however low the card is set
  const A = ARENAS[id], r = new RNG(hashStr(`${id}:${key}`));
  const sex = r.chance(0.4) ? 'f' : 'm', race = r.pick(A.races), cls = r.pick(A.classes);
  const nm = r.pick(NAMES[A.names][sex]), ep = r.pick(EPITHETS);
  return {
    kind: 'char', id: `glad_${id}_${key}`.replace(/[^a-z0-9_]/gi, '_'), name: `${nm} ${ep}`, race, sex, cls, lvl,
    equip: gearFor(race, cls, lvl), look: { hair: r.pick(HAIR), hairStyle: r.int(0, 3), beard: sex === 'm' && r.chance(0.4), armor: LOOK_ARMOR[cls] || 'cloth' },
  };
}
// The character a gladiator fights as: their class and every level of it, their gear, fresh.
export function fighterChar(f) {
  const c = CH.newCharacter({ id: f.id, name: f.name, race: f.race, sex: f.sex, look: { seed: f.id, ...f.look }, cls: f.cls, attrs: ATTRS[f.cls], rollSeed: CH.seedOf(f.id) }); // rebuilt for every bout: the same dice each time
  for (let i = 1; i < f.lvl; i++) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, f.cls); }
  for (const [slot, id] of Object.entries(f.equip || {})) if (ITEMS[id]) c.equip[slot] = id;
  c.tactic = 'balanced';
  CH.restore(c);
  return c;
}
const beast = (mid, lvl, i, tag) => ({ kind: 'beast', id: `beast_${tag}_${i}`, mid, lvl, name: MONSTERS[mid].name });
// The beasts an arena can put in at this level: the strongest few it has that are not far above it.
function beastsFor(A, L, S = null) {
  const ok = A.beasts.filter(([mid, from, need]) => from <= L + 2 && MONSTERS[mid] && (!need || happened(S, need)));
  return (ok.length ? ok : [A.beasts[0]]).slice(-3).map(([mid]) => mid);
}
// How many fighters' worth a beast is: a wolf or a goblin is one, a troll about two, a frost dragon nearly three
// (its hit points and blows against a gladiator's of the same level), and half as much again for the great ones
// (an elder lich's fire, a soul eater's dread).
export const beastWorth = (mid) => {
  const m = MONSTERS[mid];
  return Math.max(1, ((m?.hp || 1) * Math.max(m?.atk || 1, m?.mag || 0)) ** 0.8) * (m?.tags?.includes('boss') ? 1.5 : 1);
};
// A pen's worth of beasts from the pool, `want` fighters' worth of them (one at least, six at most): many wolves,
// or a few dragons; the great ones only where there is room for them (else the lightest the pens have).
function beastPack(pool, lvl, want, rr, tag) {
  const out = [];
  let room = want + 0.4;
  for (let k = 0; k < 6; k++) {
    const fit = pool.filter((mid) => beastWorth(mid) <= room);
    if (!fit.length) {
      if (!out.length) out.push(beast([...pool].sort((a, b) => beastWorth(a) - beastWorth(b))[0], lvl, k, tag));
      break;
    }
    const mid = rr.pick(fit);
    out.push(beast(mid, lvl, k, tag)); room -= beastWorth(mid);
  }
  return out;
}
// The battle units for a list of foes (each fight builds them fresh).
export function foeUnits(foes, side = 'enemy', o = {}) {
  return foes.map((f, i) => {
    const u = f.kind === 'beast' ? unitFromMonster(f.mid, side, { lvl: f.lvl, name: f.name, uid: `${f.id}_${i}`, ...o }) : unitFromChar(fighterChar(f), side, { uid: `${f.id}_${i}`, ...o });
    u.arenaFoe = f.id;
    return u;
  });
}
// The level of a fight for you here: your level, within the arena's band as it is today (growth). Without S, the
// band as it was built.
export const levelIn = (A, L, S = null) => { const [lo, hi] = S ? bandOf(S, A) : A.band; return clamp(Math.round(L), lo, hi); };
export const prizeFor = (A, L, mul) => Math.max(5, Math.round(((20 + L * 12 + L * L * 2.2) * A.purse * mul) / 5) * 5);
export const foeNames = (foes) => foes.map((f) => (f.kind === 'beast' ? f.name : f.name)).join(', ');

// ------------------------------------------------------------------------------------------ an arena that grows
// (this game's own) The Proving Ground does not stay a ring for copper plates. It grows stronger three ways:
//   by the day: every GROW.perDays days the Master of the Ring has a little more money to bring better fighters in;
//   by the story: each turn of it in A.grows brings harder people to E-Rantel (and, once the city is the Sorcerer
//     King's, his undead to the beast pens: the beasts with a third entry come only once that has happened);
//   by you: the house always finds someone a little better than you (GROW.follow levels), however strong you get,
//     and every time you beat its champion she trains harder and the house raises its stakes.
// Its weakest fights climb too (a third of what was added), so a ring that has grown is no place for a beginner.
// growth(S, id): { add, days, story, wins, floor, top, champ, why[] }; bandOf: [floor, top].
export const GROW = { perDays: 6, dayCap: 60, follow: 2, champWins: 2, champWinsCap: 5, floorShare: 1 / 3, cap: CH.MAX_LEVEL };
export const happened = (S, k) => !!S && (S.arcsDone?.[k] != null || !!S.flags?.[k]);
export function growth(S, idOrA) {
  const A = typeof idOrA === 'string' ? ARENAS[idOrA] : idOrA, id = typeof idOrA === 'string' ? idOrA : ARENA_IDS.find((k) => ARENAS[k] === A);
  const C = A.champion;
  if (!A.grows || !S) return { add: 0, days: 0, story: 0, wins: 0, floor: A.band[0], top: A.band[1], champ: C.lvl, why: [], you: 0 };
  const days = Math.min(GROW.dayCap, Math.floor(Math.max(0, dayOf(S.t || 0)) / GROW.perDays));
  const why = [];
  let story = 0;
  for (const [k, w, line] of A.grows) if (happened(S, k)) { story += w; why.push(line); }
  const wins = Math.min(GROW.champWinsCap, S.arenas?.[id]?.champ || 0) * GROW.champWins;
  const add = days + story + wins, grown = A.band[1] + add;
  const you = S.player ? CH.totalLevel(S.player) : 1;
  const top = Math.min(GROW.cap, Math.max(grown, you + GROW.follow));
  const floor = Math.max(1, Math.min(top - 8, A.band[0] + Math.floor(add * GROW.floorShare)));
  const champ = Math.min(GROW.cap, Math.max(C.lvl + add, you + GROW.follow));
  return { add, days, story, wins, floor, top, champ, why, you: Math.max(0, top - grown) };
}
export const bandOf = (S, idOrA) => { const g = growth(S, idOrA); return [g.floor, g.top]; };

// ------------------------------------------------------------------------------------------ what is on today
// L: your party's level (the player's alone for single combat); P: how many of you fight.
export function offers(S, id, L, P, Lsolo = L) {
  const A = ARENAS[id], r = rec(S, id), d = dayOf(S.t), out = [];
  const tag = (k) => `${d}_${k}`;
  // the card: three bouts
  ['easy', 'even', 'hard'].forEach((diff, i) => {
    const D = DIFF[diff], lvl = Math.max(1, levelIn(A, L, S) + D.off), n = clamp(P + D.more, 1, 6);
    const foes = Array.from({ length: n }, (_, k) => gladiator(id, tag(`b${i}_${k}`), lvl));
    const name = n === 1 ? foes[0].name : new RNG(hashStr(id + tag('t' + i))).pick(TEAMS);
    out.push({ key: `bout${i}`, mode: 'bout', diff, title: `${diff[0].toUpperCase() + diff.slice(1)} bout: ${n === 1 ? foes[0].name : `${cap(name)} (${n})`}`, foes, solo: false,
      prize: prizeFor(A, lvl, D.mul), marks: D.marks, fame: D.fame });
  });
  // beasts
  {
    const lvl = Math.max(1, levelIn(A, L, S) - 1), pool = beastsFor(A, lvl, S), rr = new RNG(hashStr(id + tag('beasts')));
    const foes = beastPack(pool, lvl, clamp(P + 1, 2, 6), rr, `${id}_${d}`);
    out.push({ key: 'beasts', mode: 'beasts', title: `Beast hunt: ${countOf(foes)}`, foes, solo: false, prize: prizeFor(A, lvl, 0.9), marks: 4, fame: 5 });
  }
  // single combat
  {
    const lvl = levelIn(A, Lsolo + 1, S), foes = [gladiator(id, tag('duel'), lvl)];
    out.push({ key: 'duel', mode: 'duel', title: `Single combat: ${foes[0].name}`, foes, solo: true, prize: prizeFor(A, lvl, 1.3), marks: 6, fame: 9 });
  }
  // a team match
  {
    const lvl = levelIn(A, L, S), foes = Array.from({ length: P }, (_, k) => gladiator(id, tag(`team_${k}`), lvl));
    const name = new RNG(hashStr(id + tag('team'))).pick(TEAMS);
    out.push({ key: 'team', mode: 'team', title: `Team match: ${cap(name)}`, team: name, foes, solo: false, prize: prizeFor(A, lvl, 1.2), marks: 6, fame: 8 });
  }
  for (const o of out) { o.done = !!r.done[o.key]; o.locked = canEnter(r, o.mode) ? null : `Needs the rank of ${RANKS[MODES[o.mode].need].name} here`; o.lvl = o.foes[0].lvl; }
  return out;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const countOf = (foes) => {
  const m = new Map(); for (const f of foes) m.set(f.name, (m.get(f.name) || 0) + 1);
  return [...m].map(([n, k]) => (k > 1 ? `${k} ${plural(n).toLowerCase()}` : n)).join(', ');
};

// A fight won or lost. o: the offer (or a gauntlet wave, a cup round, the champion). Returns what you got.
export function won(S, id, o) {
  const r = rec(S, id);
  if (o.key) r.done[o.key] = true;
  r.wins++;
  if (o.mode) (r.kinds ||= {})[o.mode] = (r.kinds[o.mode] || 0) + 1; // wins of each kind (game/completion.js)
  r.fame += o.fame || 0; r.marks += o.marks || 0;
  return { coin: o.prize || 0, marks: o.marks || 0, fame: o.fame || 0, items: o.items || [] };
}
export function lost(S, id, o) {
  const r = rec(S, id);
  if (o.key) r.done[o.key] = true;
  r.losses++;
  r.fame = Math.max(0, r.fame - 1);
}

// ------------------------------------------------------------------------------------------ the gauntlet
// Five fights in a row, harder each time, beasts and gladiators by turns, with no rest between them: what you
// have left after one is what you start the next with (the game copies it back after every battle). Each fight
// won adds to the pot; take it after any of them. Fall, and the pot is lost.
export function gauntletWave(S, id, L, P, wave) {
  const A = ARENAS[id], d = dayOf(S.t), lvl = Math.max(1, levelIn(A, L, S) - 3 + wave), tag = `${id}_${d}_g${wave}`;
  let foes;
  if (wave === GAUNTLET_WAVES) { // the last: the biggest beast the arena has for you, and its keepers
    const pool = beastsFor(A, lvl, S);
    foes = [beast(pool[pool.length - 1], lvl + 1, 0, tag), ...Array.from({ length: Math.max(0, P - 1) }, (_, k) => gladiator(id, `${d}_g${wave}_${k}`, lvl - 1))];
  } else if (wave % 2) {
    const pool = beastsFor(A, lvl, S), rr = new RNG(hashStr(tag));
    foes = beastPack(pool, lvl, clamp(P + (wave >= 3 ? 1 : 0), 1, 6), rr, tag);
  } else foes = Array.from({ length: clamp(P + (wave >= 4 ? 1 : 0), 1, 6) }, (_, k) => gladiator(id, `${d}_g${wave}_${k}`, lvl));
  return { key: null, mode: 'gauntlet', wave, title: `Gauntlet, fight ${wave} of ${GAUNTLET_WAVES}: ${countOf(foes)}`, foes, solo: false, prize: prizeFor(A, lvl, 0.45 + 0.2 * wave), marks: 2 + wave, fame: 3 + wave, lvl };
}
export function gauntletState(S, id) {
  const r = rec(S, id), g = r.gauntlet;
  return g && g.day === dayOf(S.t) ? g : null;
}
export function gauntletStart(S, id) {
  const r = rec(S, id);
  if (r.done.gauntlet) return 'You have run the gauntlet today.';
  if (!canEnter(r, 'gauntlet')) return `The gauntlet is for fighters of the rank of ${RANKS[MODES.gauntlet.need].name} and up.`;
  r.gauntlet = { day: dayOf(S.t), wave: 0, pot: 0, marks: 0, fame: 0, at: S.t };
  r.done.gauntlet = true;
  return null;
}
// Backing yourself through the gauntlet (this game's own): before the first fight, a stake that you will win your way
// through to a fight of your choosing (GAUNTLET_MARKS: the third, or all five). The house prices it by sizing you up
// against each of those fights in turn (the danger rating's reckoning, as for backing yourself in one fight: edges,
// one a fight), and pays up to 25 times. It is paid the moment you win that fight, and lost if you fall or take the
// pot before it.
export const GAUNTLET_MARKS = [3, 5];
export const gauntletOdds = (edges) => clamp(edges.reduce((p, e) => p * selfOdds(e), 1), 0.03, 0.94);
export const gauntletPays = (p) => Math.round(clamp(0.9 / p, 1.1, 25) * 10) / 10;
export function gauntletBack(S, id, target, stake, edges) {
  const g = gauntletState(S, id);
  if (!g) return 'The gauntlet has not begun.';
  if (g.wave > 0 || g.bet) return 'Bets on the gauntlet are taken before the first fight.';
  if (!GAUNTLET_MARKS.includes(target)) return 'Back yourself to the third fight or the fifth.';
  if (!(stake > 0) || S.coin < stake) return 'You don\'t have that much.';
  S.coin -= stake;
  const p = gauntletOdds(edges.slice(0, target));
  g.bet = { target, stake, p, pays: gauntletPays(p) };
  return g.bet;
}
// The bet settled (hit: you won the fight it was on), once.
function gauntletBetSettle(S, r, g, hit) {
  const b = g?.bet;
  if (!b || b.settled) return null;
  b.settled = true;
  const pay = hit ? Math.round(b.stake * b.pays) : 0;
  S.coin += pay; r.won += pay - b.stake; r.bets++;
  return { pay, stake: b.stake, hit, target: b.target };
}
// after each fight: won adds the wave to the pot; lost loses it all (and a bet on a fight not yet won)
export function gauntletResult(S, id, wave, ok) {
  const r = rec(S, id), g = gauntletState(S, id);
  if (!g) return null;
  if (!ok) { r.losses++; r.fame = Math.max(0, r.fame - 1); r.gauntlet = null; const bet = gauntletBetSettle(S, r, g, false); return bet ? { lost: g.pot, bet } : { lost: g.pot }; }
  r.wins++;
  g.wave = wave.wave; g.pot += wave.prize; g.marks += wave.marks; g.fame += wave.fame; g.at = S.t;
  const bet = g.bet && g.wave >= g.bet.target ? gauntletBetSettle(S, r, g, true) : null;
  if (g.wave >= GAUNTLET_WAVES) return { done: true, ...gauntletCash(S, id), ...(bet ? { bet } : {}) };
  return bet ? { next: g.wave + 1, bet } : { next: g.wave + 1 };
}
// No rest between the fights: walk off the sand for long (to sleep, or to a temple) and the master pays you the pot
// as it stands and closes your gauntlet.
export const gauntletLeft = (S, id) => { const g = gauntletState(S, id); return !!g && g.wave > 0 && S.t - (g.at ?? S.t) > 2 * HOUR; };
export function gauntletCash(S, id) {
  const r = rec(S, id), g = r.gauntlet;
  if (!g) return null;
  r.gauntlet = null;
  const lostBet = g.bet && !g.bet.settled ? gauntletBetSettle(S, r, g, false) : null;
  r.fame += g.fame; r.marks += g.marks;
  if (g.wave >= GAUNTLET_WAVES) { r.fame += 10; r.marks += 5; r.runs = (r.runs || 0) + 1; }
  return { coin: g.pot, marks: g.marks + (g.wave >= GAUNTLET_WAVES ? 5 : 0), fame: g.fame + (g.wave >= GAUNTLET_WAVES ? 10 : 0), waves: g.wave, ...(lostBet ? { lostBet } : {}) };
}

// ------------------------------------------------------------------------------------------ the champion
export function champion(S, id) {
  const A = ARENAS[id], r = rec(S, id), d = dayOf(S.t);
  const C = A.champion, lvl = growth(S, id).champ;
  const grown = lvl > C.lvl && C.equip ? { equip: Object.fromEntries(Object.entries(C.equip).map(([slot, it]) => [slot, workUp(it, lvl) || it])) } : {};
  const foes = [C.kind === 'beast' ? { ...C, lvl } : { ...C, lvl, ...grown, name: `${C.name} ${C.epithet}` }];
  const first = !r.champ;
  return {
    key: 'champion', mode: 'champion', title: `The champion: ${foes[0].name}`, foes, solo: !!C.solo, lvl,
    prize: first ? A.championPrize.coin : Math.round(A.championPrize.coin / 5), marks: first ? 30 : 8, fame: first ? 50 : 12, items: first ? A.championPrize.items : [],
    done: d - r.champTry < CHAMP_DAYS, again: r.champTry > -99 ? r.champTry + CHAMP_DAYS : null,
    locked: canEnter(r, 'champion') ? null : `The champion only fights a challenger the crowd knows: the rank of ${RANKS[MODES.champion.need].name} here`,
  };
}
export function championTried(S, id, ok) {
  const r = rec(S, id), o = champion(S, id);
  r.champTry = dayOf(S.t);
  if (!ok) { r.losses++; r.fame = Math.max(0, r.fame - 1); return null; }
  r.champ++;
  return won(S, id, { ...o, key: null });
}

// ------------------------------------------------------------------------------------------ the tournament
export const cupDay = (A, d) => d % A.cup.every === A.cup.at;
export function nextCup(A, d) { let k = d; while (!cupDay(A, k)) k++; return k; }
export const ROUNDS = ['the quarter-final', 'the semi-final', 'the final'];
// The field: seven fighters at the arena's level for you (the band caps it), each a real gladiator.
export function cupField(S, id, L, n = 7) {
  const A = ARENAS[id], d = dayOf(S.t), lvl = levelIn(A, L, S), [lo, hi] = bandOf(S, A);
  return [-3, -2, -1, 0, 0, 1, 2, 1].slice(0, n).map((off, i) => gladiator(id, `${d}_cup${i}`, clamp(lvl + off, Math.max(1, lo - 2), hi + 2)));
}
export function cupState(S, id) { const c = rec(S, id).cup; return c && c.day === dayOf(S.t) ? c : null; }
// Enter: pays the fee and draws the bracket (eight slots, you in one of them).
export function cupEnter(S, id, L, you) {
  const A = ARENAS[id], r = rec(S, id), d = dayOf(S.t);
  if (!cupDay(A, d)) return `${cap(A.cup.name)} is not today.`;
  if (r.done.cup) return 'You have fought in it today.';
  if (rankOf(r.fame) < A.cup.need) return `${cap(A.cup.name)} takes fighters of the rank of ${RANKS[A.cup.need].name} and up.`;
  if (S.coin < A.cup.fee) return 'You can\'t pay the entry fee.';
  S.coin -= A.cup.fee;
  r.done.cup = true;
  const field = cupField(S, id, L), rr = new RNG(hashStr(`${id}:${d}:draw`));
  const slots = rr.shuffle([{ you: true, name: you, id: 'you' }, ...field]);
  r.cup = { day: d, slots, alive: slots.map((_, i) => i), round: 0, log: [], out: false, champion: null };
  return null;
}
// The player's next match: who, and which round. null when out or finished.
export function cupNext(S, id) {
  const c = cupState(S, id);
  if (!c || c.out || c.champion != null) return null;
  const me = c.slots.findIndex((s) => s.you), k = c.alive.indexOf(me);
  const opp = c.slots[c.alive[k ^ 1]];
  return { opp, round: c.round, name: ROUNDS[c.round] };
}
// After the player's match: the rest of the round is fought out by the battle engine (or was already, in front of
// you: c.decided), and the next drawn. If you lost, you go up into the stands and can watch the rest of it.
export function cupAfter(S, id, ok, decided = {}) {
  const A = ARENAS[id], r = rec(S, id), c = cupState(S, id);
  if (!c) return null;
  const me = c.slots.findIndex((s) => s.you);
  const lines = [];
  lines.push(...cupRound(S, id, c, me, ok, decided));
  if (ok) { r.wins++; r.fame += 6; r.marks += 5; } else { r.losses++; c.out = true; if (c.alive.length > 1) { c.watching = true; lines.push('The rest of it goes on without you: you can watch it from the stands.'); } }
  let res = null;
  if (c.alive.length === 1) {
    c.champion = c.alive[0];
    if (c.champion === me) { r.cups++; r.fame += 30; r.marks += 20; res = { coin: A.cup.prize, items: A.cup.items, marks: 25, fame: 36 }; lines.push(`You won ${A.cup.name}!`); }
    else lines.push(`${c.slots[c.champion].name} won ${A.cup.name}.`);
  }
  c.log.push(...lines);
  return { lines, won: res, out: c.out, next: cupNext(S, id) };
}

// ------------------------------------------------------------------------------------------ wagers
// The house takes bets on every fight it puts on. Its odds come from its own trials (the same two sides fought out
// a few times by the battle engine), or, when you fight, from sizing up you and your foes (rpg/threat.js, the danger
// rating's reckoning). It pays 0.9 over the chance it gives, between 1.1× and 9×.
export const STAKES = [20, 100, 500, 2000, 10000];
export const payAt = (p) => Math.round(clamp(0.9 / p, 1.1, 9) * 10) / 10;
const trialOdds = (a, b, key, N) => { let wa = 0; for (let k = 0; k < N; k++) if (simulate(a, b, hashStr(`${key}:trial${k}`)).winner === 'A') wa++; return clamp((wa + 0.5) / (N + 1), 0.08, 0.92); };
const sideName = (s) => (s.length === 1 ? s[0].name : `${s.slice(0, -1).map((f) => f.name).join(', ')} and ${s.at(-1).name}`);
function settle(S, r, stake, p, hit) {
  const pay = hit ? Math.round(stake * payAt(p)) : 0;
  S.coin += pay; r.won += pay - stake; r.bets++;
  if (hit && stake > 0) r.hits = (r.hits || 0) + 1; // wagers won (game/completion.js)
  return pay;
}
// Today's card of exhibition bouts between fighters who are not you: single combat, pairs, a fighter against a
// beast, and three against three. One bet on each.
export const WAGER_KINDS = { single: 'Single combat', pairs: 'Pairs', beast: 'Fighter against beast', team: 'Three against three' };
function wagerSides(A, id, d, lvl, kind, rr, S = null) {
  const gl = (k, l) => gladiator(id, `${d}_${k}`, l);
  if (kind === 'single') return [[gl('wa', lvl + rr.int(-1, 1))], [gl('wb', lvl + rr.int(-1, 1))]];
  if (kind === 'pairs') return [[gl('wa0', lvl), gl('wa1', lvl - 1)], [gl('wb0', lvl), gl('wb1', lvl - 1)]];
  if (kind === 'beast') return [[gl('wx', lvl + 2)], [beast(rr.pick(beastsFor(A, lvl, S)), lvl, 0, `${id}_${d}_w`)]];
  return [[gl('wt0', lvl - 1), gl('wt1', lvl - 1), gl('wt2', lvl - 2)], [gl('wu0', lvl - 1), gl('wu1', lvl - 1), gl('wu2', lvl - 2)]];
}
export function wagerCard(S, id, L) {
  const A = ARENAS[id], d = dayOf(S.t), r = rec(S, id), lvl = levelIn(A, L, S);
  if (!r.lines || r.lines.day !== d || r.lines.lvl !== lvl) r.lines = { day: d, lvl, p: {} };
  return Object.entries(WAGER_KINDS).map(([kind, title], i) => {
    const key = `w${i}`, rr = new RNG(hashStr(`${id}:${d}:wager:${kind}`)), [a, b] = wagerSides(A, id, d, lvl, kind, rr, S);
    if (r.lines.p[key] == null) r.lines.p[key] = trialOdds(a, b, `${id}:${d}:${key}`, kind === 'team' ? 3 : 4);
    const pA = r.lines.p[key];
    return { key, kind, title, a, b, nameA: sideName(a), nameB: sideName(b), pA, payA: payAt(pA), payB: payAt(1 - pA), done: !!r.done[`wager_${key}`], result: (r.betLog?.day === d && r.betLog.list.find((x) => x.key === key)) || null };
  });
}
// The first bout of the card (saves and callers from when there was only one).
export const wagerBout = (S, id, L) => wagerCard(S, id, L)[0];
// Bet on one bout of today's card (or only watch it: side null, stake 0). Each bout is fought once a day, so a bout
// you watch without a bet cannot be bet on afterwards. Returns { W, bet } or an error; the bout is then fought
// (watched in the stands, game.js spectateBout, or fought out unseen, wager) and wagerSettle pays.
export function wagerOpen(S, id, L, key, side, stake) {
  const r = rec(S, id), W = wagerCard(S, id, L).find((x) => x.key === key);
  if (!W) return 'That bout is not on the card.';
  if (W.done) return 'That bout has been fought today.';
  if (side != null || stake) {
    if (side !== 'a' && side !== 'b') return 'Back one side or the other.';
    if (!(stake > 0) || S.coin < stake) return 'You don\'t have that much.';
    S.coin -= stake;
  }
  r.done[`wager_${key}`] = true;
  return { W, bet: side ? { side, stake, p: side === 'a' ? W.pA : 1 - W.pA } : null };
}
// The bout fought: winSide 'a' or 'b'; res { rounds, decision }.
export function wagerSettle(S, id, W, bet, winSide, res = {}) {
  const r = rec(S, id), d = dayOf(S.t), hit = !!bet && winSide === bet.side;
  const pay = bet ? settle(S, r, bet.stake, bet.p, hit) : 0;
  const out = { ...res, key: W.key, title: W.title, winner: winSide === 'a' ? W.nameA : W.nameB, loser: winSide === 'a' ? W.nameB : W.nameA, side: bet?.side || null, hit, pay, stake: bet?.stake || 0, watched: !!res.watched };
  if (r.betLog?.day !== d) r.betLog = { day: d, list: [] };
  r.betLog.list.push({ key: W.key, title: W.title, winner: out.winner, loser: out.loser, side: out.side, hit, pay, stake: out.stake, rounds: res.rounds, decision: res.decision, watched: out.watched });
  if (bet) r.lastBet = { day: d, ...r.betLog.list.at(-1) };
  return out;
}
// The seed a bout is fought with, watched or not.
export const boutSeed = (S, id, key) => hashStr(`${id}:${dayOf(S.t)}:${key}:bout`);
// Bet on a bout and have it fought out at once, unseen.
export function wager(S, id, L, key, side, stake) {
  const o = wagerOpen(S, id, L, key, side, stake);
  if (typeof o === 'string') return o;
  const res = simulate(o.W.a, o.W.b, boutSeed(S, id, key));
  return wagerSettle(S, id, o.W, o.bet, res.winner === 'A' ? 'a' : 'b', res);
}

// Backing yourself: a stake on your own fight, at the odds the house gives you from sizing you up. edge: the
// reckoning's edge (rpg/threat.js, -1 to 1). Paid when you win; kept by the house when you lose.
export const selfOdds = (edge) => clamp(0.5 + (edge || 0) * 0.45, 0.06, 0.94);
export function backSelf(S, id, stake, edge) {
  if (!stake) return null;
  if (!(stake > 0) || S.coin < stake) return 'You don\'t have that much.';
  S.coin -= stake;
  return { stake, p: selfOdds(edge), pays: payAt(selfOdds(edge)) };
}
export function backSelfSettle(S, id, bet, won) {
  if (!bet) return null;
  const r = rec(S, id), pay = settle(S, r, bet.stake, bet.p, won);
  return { pay, stake: bet.stake, hit: won };
}

// The tournament's other matches: the house's odds on each pair in the round, and a bet on either side. Settled as
// the round is fought (cupAfter, cupWatchRound).
export function cupMatches(S, id) {
  const c = cupState(S, id);
  if (!c || c.champion != null) return [];
  const out = [];
  c.lines ||= {}; c.bets ||= {};
  for (let k = 0; k + 1 < c.alive.length; k += 2) {
    const a = c.alive[k], b = c.alive[k + 1];
    if (c.slots[a].you || c.slots[b].you) continue;
    const key = `${c.round}:${k}`;
    if (c.decided?.[key]) continue; // fought already, in front of you
    if (c.lines[key] == null) c.lines[key] = trialOdds([c.slots[a]], [c.slots[b]], `${id}:${c.day}:cup:${key}`, 3);
    const pA = c.lines[key];
    out.push({ key, a: c.slots[a], b: c.slots[b], pA, payA: payAt(pA), payB: payAt(1 - pA), bet: c.bets[key] || null });
  }
  return out;
}
export function cupBet(S, id, key, side, stake) {
  const c = cupState(S, id), m = cupMatches(S, id).find((x) => x.key === key);
  if (!c || !m) return c?.decided?.[key] ? 'That match has been fought.' : 'That match is not being fought now.';
  if (m.bet) return 'You have bet on that match.';
  if (side !== 'a' && side !== 'b') return 'Back one side or the other.';
  if (!(stake > 0) || S.coin < stake) return 'You don\'t have that much.';
  S.coin -= stake;
  c.bets[key] = { side, stake, p: side === 'a' ? m.pA : 1 - m.pA, name: side === 'a' ? m.a.name : m.b.name };
  return null;
}
// Watch the tournament from the stands instead of fighting in it: eight fighters, none of them you.
export function cupWatch(S, id, L) {
  const A = ARENAS[id], r = rec(S, id), d = dayOf(S.t);
  if (!cupDay(A, d)) return `${cap(A.cup.name)} is not today.`;
  if (cupState(S, id)) return null;
  r.done.cup = true;
  const field = cupField(S, id, L, 8), rr = new RNG(hashStr(`${id}:${d}:draw`));
  r.cup = { day: d, slots: rr.shuffle(field), alive: field.map((_, i) => i), round: 0, log: [], out: true, watching: true, champion: null, lines: {}, bets: {} };
  return null;
}
// A match of the tournament you watched from the stands (game.js spectateBout): its result stands for the round,
// and nobody can bet on it now. res { winner: 'a' | 'b', rounds, decision }.
export function cupDecide(S, id, key, res) {
  const c = cupState(S, id);
  if (!c) return;
  (c.decided ||= {})[key] = { winner: res.winner, rounds: res.rounds, decision: !!res.decision };
}
// The fighters of a match of this round (for watching it): [A, B] or null.
export function cupPair(S, id, key) {
  const c = cupState(S, id), [rd, k] = key.split(':').map(Number);
  if (!c || rd !== c.round || c.champion != null || c.decided?.[key]) return null;
  const a = c.alive[k], b = c.alive[k + 1];
  if (a == null || b == null || c.slots[a].you || c.slots[b].you) return null;
  return [c.slots[a], c.slots[b]];
}
// The matches of this round you have bet on and not yet watched.
export const cupBetsOpen = (S, id) => { const c = cupState(S, id); return c ? Object.keys(c.bets || {}).filter((key) => !c.bets[key].settled && cupPair(S, id, key)) : []; };
// From the stands: the next round fought out.
export function cupWatchRound(S, id, decided = {}) {
  const c = cupState(S, id);
  if (!c || !c.watching || c.champion != null) return null;
  const lines = cupRound(S, id, c, -1, false, decided);
  if (c.alive.length === 1) { c.champion = c.alive[0]; lines.push(`${c.slots[c.champion].name} won ${ARENAS[id].cup.name}.`); }
  c.log.push(...lines);
  return { lines, champion: c.champion != null ? c.slots[c.champion].name : null };
}
// One round of the tournament: every pair fights (yours already decided by youWon), bets on the others settled.
// decided: matches already fought in front of you (game.js spectateBout), { key: { winner: 'a' | 'b', rounds } }.
export const cupSeed = (c, id, k) => hashStr(`${id}:${c.day}:${c.round}:${k}`);
function cupRound(S, id, c, me, youWon, decided = {}) {
  const r = rec(S, id), next = [], lines = [];
  for (let k = 0; k < c.alive.length; k += 2) {
    const a = c.alive[k], b = c.alive[k + 1];
    let w;
    if (a === me || b === me) w = youWon ? me : a === me ? b : a;
    else {
      const seen = decided[`${c.round}:${k}`] || c.decided?.[`${c.round}:${k}`];
      const res = seen ? { winner: seen.winner === 'a' ? 'A' : 'B', rounds: seen.rounds, decision: seen.decision } : simulate([c.slots[a]], [c.slots[b]], cupSeed(c, id, k));
      w = res.winner === 'A' ? a : b;
      lines.push(`${cap(ROUNDS[c.round])}: ${c.slots[w].name} beat ${c.slots[w === a ? b : a].name}${res.decision ? ' on the judges\' decision' : res.rounds ? ` in ${res.rounds} round${res.rounds === 1 ? '' : 's'}` : ''}${seen ? ' (you watched it)' : ''}.`);
      const bet = c.bets?.[`${c.round}:${k}`];
      if (bet && !bet.settled) {
        const hit = (bet.side === 'a') === (w === a), pay = settle(S, r, bet.stake, bet.p, hit);
        bet.settled = true; bet.hit = hit; bet.pay = pay;
        lines.push(hit ? `Your ${fmtCoins(bet.stake)} on ${bet.name} paid ${fmtCoins(pay)}.` : `Your ${fmtCoins(bet.stake)} on ${bet.name} is the house's.`);
      }
    }
    next.push(w);
  }
  c.alive = next; c.round++;
  return lines;
}

// ------------------------------------------------------------------------------------------ the quartermaster
export function buy(S, id, itemId) {
  const r = rec(S, id), e = ARENAS[id].shop.find(([i]) => i === itemId);
  if (!e) return 'Not sold here.';
  if (r.marks < e[1]) return `That takes ${e[1]} marks; you have ${r.marks}.`;
  r.marks -= e[1];
  CH.invAdd(S.inv, itemId, 1);
  return null;
}

// ------------------------------------------------------------------------------------------ fought out
// Two sides that are not you fight to the end with the battle engine on a bare floor, each unit played by the
// same AI as your foes. winner: 'A' or 'B'; rounds; who was left standing.
// A bout's rounds, counted in turns of the fighters who walked out (a battle's own counter is its turns): at the bell,
// the judges decide.
export const BELL = 80;
export const boutRounds = (turn, n) => Math.max(1, Math.ceil(turn / Math.max(1, n)));
// A bout between two sides on a floor round (c.x, c.z) of grid, as game.js spectateBout sets it out: side a at the
// west end, side b at the east, every unit played by the AI. hintAt(u): where a unit already standing in the world
// starts instead (or null). o: { seed, sun, title }.
export function boutBattle(grid, c, a, b, o = {}) {
  for (const u of a) { u.side = 'ally'; u.controlled = false; }
  for (const u of b) u.side = 'enemy';
  a.forEach((u, i) => { u.uid += '_a'; u.hint = o.hintAt?.(u) || { x: c.x - 3, z: c.z - (a.length >> 1) + i }; });
  b.forEach((u, i) => { u.uid += '_b'; u.hint = o.hintAt?.(u) || { x: c.x + 3, z: c.z - (b.length >> 1) + i }; });
  return new Battle({ grid, allies: a, enemies: b, neutrals: [], seed: o.seed ?? 1, inv: [], canFlee: false, title: o.title || 'Exhibition', ctx: { sun: !!o.sun, rain: false }, placement: { anchor: c, dir: { x: 1, z: 0 } } });
}
// A level floor of w x h cells round (cx, cz), its ground at y: a fight out in the open where nothing stands in the
// way (game/coopaway.js: the fights of players' characters while they are away, fought unseen and watched alike).
export function flatFloor(cx, cz, y, w = 13, h = 11) {
  const ox = Math.round(cx - w / 2), oz = Math.round(cz - h / 2), n = w * h;
  return { w, h, ox, oz, height: new Int16Array(n).fill(y), blocked: new Uint8Array(n), water: new Uint8Array(n), blockH: new Float32Array(n), floor: new Float32Array(n).fill(y) };
}
// The centre cell of a bout round mid, on its grid.
export const boutCentre = (grid, mid) => ({ x: Math.floor(mid.x) - grid.ox, z: Math.floor(mid.z) - grid.oz });
// A bout fought to its end unseen, turn for turn as the battle view plays one that is watched (game/battleview.js
// advance and watchEnd): the same units, the same order, the bell at BELL rounds unless o.bell is false.
// { winner: 'a' | 'b', rounds, decision }.
export function fightOut(bt, o = {}) {
  const n = bt.units.filter((u) => /_[ab]$/.test(u.uid)).length;
  for (let guard = 0; guard < 6000 && bt.state === 'active'; guard++) {
    if (o.bell !== false && bt.turn >= BELL * n) break;
    const u = bt.next(); bt.events.length = 0;
    if (!u) break;
    if (!u.alive || bt.cur !== u) continue;
    bt.runAI(u); bt.events.length = 0;
  }
  const mine = (k) => bt.units.filter((u) => u.uid.endsWith('_' + k));
  const hp = (us) => us.reduce((t, u) => t + (u.alive ? u.hp / u.maxHp : 0), 0);
  const st = bt.state, winner = st === 'victory' ? 'a' : st === 'defeat' ? 'b' : hp(mine('a')) >= hp(mine('b')) ? 'a' : 'b';
  return { winner, rounds: boutRounds(bt.turn, n), decision: st === 'active' };
}
// A bout on a level floor round mid (x, y, z), fought unseen: boutBattle on flatFloor, then fightOut.
export function boutUnseen(mid, a, b, o = {}) {
  const grid = flatFloor(Math.floor(mid.x), Math.floor(mid.z), Math.floor(mid.y)), c = boutCentre(grid, mid);
  connectGrid(grid, c.x, c.z);
  return fightOut(boutBattle(grid, c, a, b, o), o);
}
export function simulate(A, B, seed = 1) {
  const W = 11, H = 9, grid = { w: W, h: H, ox: 0, oz: 0, height: new Int16Array(W * H).fill(20), blocked: new Uint8Array(W * H), water: new Uint8Array(W * H), blockH: new Float32Array(W * H) };
  const a = foeUnits(A, 'ally', { controlled: false }), b = foeUnits(B, 'enemy');
  a.forEach((u, i) => { u.uid += '_a'; u.hint = { x: 2, z: 3 + i }; }); b.forEach((u, i) => { u.uid += '_b'; u.hint = { x: 8, z: 3 + i }; });
  const bt = new Battle({ grid, allies: a, enemies: b, seed, inv: [], canFlee: false, title: 'Exhibition' });
  const n = a.length + b.length;
  for (let guard = 0; guard < 3000 && bt.state === 'active' && bt.turn < BELL * n; guard++) {
    const u = bt.next(); bt.events.length = 0;
    if (!u) break;
    if (!u.alive || bt.cur !== u) continue;
    bt.runAI(u); bt.events.length = 0;
  }
  let winner = bt.state === 'victory' ? 'A' : bt.state === 'defeat' ? 'B' : null;
  if (!winner) { const hp = (us) => us.reduce((s, u) => s + (u.alive ? u.hp / u.maxHp : 0), 0); winner = hp(a) >= hp(b) ? 'A' : 'B'; } // the judges' call at the bell
  const standing = [...a, ...b].filter((u) => u.alive).map((u) => ({ name: u.name, hp: u.hp, maxHp: u.maxHp }));
  return { winner, rounds: boutRounds(bt.turn, n), standing, decision: bt.state === 'active' };
}
