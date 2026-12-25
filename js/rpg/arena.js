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
import { ITEMS, canTemper, MAX_TEMPER, RUNE_TEMPER } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { AFFIXES, MAX_POINTS, FORGE_SLOTS, groupOf, affixFits, forgeParts, forgeId } from '../data/affixes.js';
import { MONSTERS } from '../data/monsters.js';
import { startingKit } from '../data/kits.js';
import { reworkPlan } from './smithing.js';
import { OVERHAUL } from '../data/overhaul.js';
import { markSetStock } from '../data/setplace.js';
import { setsFor } from './sets.js';
import { Battle, unitFromChar, unitFromMonster, plural, connectGrid } from './combat.js';
import { cupPool, cupSlot, cupUnit } from '../game/pghouse.js'; // (the ladder's people in the tournaments: only ever called, never at load)

// ------------------------------------------------------------------------------------------ the arenas
// band: the levels of its fighters; purse: how well it pays; beasts: [monster, lowest level it is put in at];
// cup: its tournament, held every day; shop: what its quartermaster gives for marks. champion.grow: what its champion
// takes up as it comes back stronger from every bout (champKit below): martial arts, gear, the attributes it drills.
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
    champion: { kind: 'char', id: 'champ_erantel', name: 'Hilde Brandt', short: 'Hilde', epithet: 'the Anvil', race: 'human', sex: 'f', cls: 'warrior', lvl: 18, solo: true,
      equip: { main: 'flamberge', body: 'brigandine', head: 'steel_sallet', hands: 'ogre_gauntlets' }, look: { hair: 0x8a5a2a, hairStyle: 1, armor: 'plate', armorCol: 0x8a8a90 },
      about: 'A sergeant of the E-Rantel garrison who has held the Proving Ground for six years. She fights for the joy of it and gives her purses to the garrison widows.',
      grow: { skills: ['weapon_mastery', 'instant_slash', 'combat_training', 'heavy_armor_training', 'flow_accel', 'bloodlust', 'evasion', 'sixfold_slash', 'rage', 'taunt'],
        gear: ['main', 'body', 'feet', 'hands', 'acc1', 'head', 'cloak', 'acc2'], extra: { feet: 'iron_boots', acc1: 'trollblood_ring', cloak: 'wolfskin_cloak', acc2: 'ring_might' },
        affix: { weapon: ['cruel', 'brutal', 'keen'], armour: ['vital', 'guarding', 'hardy'], trinket: ['mighty', 'hardy'] }, train: ['str', 'con', 'dex'] } },
    championPrize: { coin: 1500, items: ['champions_torc'] },
    cup: { name: 'the Garrison Cup', fee: 40, need: 1, prize: 600, items: ['victors_wreath'] },
    shop: [['potion_minor', 1], ['potion_healing', 3], ['buckler', 3], ['pit_wraps', 8], ['gambeson', 3], ['spiked_knuckles', 18], ['archer_bracers', 16], ['proving_gladius', 22], ['kite_shield', 20]],
  },
  capital: {
    name: 'the Royal Lists', short: 'Royal Lists', city: 'Re-Estize', canon: 'partly', band: [6, 30], purse: 2.2, master: 'the Herald of the Lists',
    about: 'The tilt-yard in the Old Town where the King\'s Tournament is fought under the banners of the great houses. Gazef Stronoff won the King\'s Tournament as a commoner, beating Brain Unglaus in the final, and King Ramposa made him Warrior Captain. Between tournaments the lists are let out for bouts and wagers, which the Eight Fingers\' bookmakers would very much like to fix.',
    races: ['human', 'human', 'human', 'human', 'human', 'half_elf', 'dwarf'],
    classes: ['fighter', 'fighter', 'warrior', 'ranger', 'thief', 'cleric', 'mage', 'monk', 'bard', 'samurai'],
    beasts: [['dire_wolf', 7], ['ogre', 9], ['hobgoblin', 5], ['troll', 16]],
    names: 'kingdom',
    champion: { kind: 'char', id: 'champ_capital', name: 'Sir Roland Ashworth', short: 'Sir Roland', epithet: 'the King\'s Lance', race: 'human', sex: 'm', cls: 'fighter', lvl: 30, solo: true,
      equip: { main: 'longsword_mithril+2', off: 'tourney_shield', body: 'fullplate_mithril', head: 'jousting_helm' }, look: { hair: 0xc8a060, cape: 0xa32b2b, armor: 'plate', armorCol: 0xd0d0d8 },
      about: 'A knight of a minor house, three times winner of the King\'s Tournament since Gazef Stronoff left the lists for the Royal Army. He has never forgiven Gazef for being born a commoner.',
      grow: { skills: ['heavy_armor_training', 'instant_slash', 'guard', 'domain', 'war_cry', 'flow_accel', 'taunt', 'sixfold_slash', 'charge', 'bloodlust'],
        gear: ['main', 'body', 'off', 'feet', 'head', 'acc1', 'cloak', 'acc2'], extra: { feet: 'iron_boots', acc1: 'ring_protection', cloak: 'royal_tabard', acc2: 'spellward_amulet' },
        affix: { weapon: ['true', 'keen', 'sundering'], armour: ['guarding', 'warded', 'vital'], trinket: ['warded', 'vital'] }, train: ['str', 'dex', 'con'] } },
    championPrize: { coin: 9000, items: ['champion_spurs'] },
    cup: { name: 'the King\'s Tournament', fee: 250, need: 2, prize: 5000, items: ['kings_champion_sword'] },
    shop: [['potion_healing', 3], ['potion_greater', 9], ['kite_shield', 14], ['lion_helm', 40], ['tourney_shield', 30], ['jousting_helm', 34], ['royal_tabard', 45], ['spellward_amulet', 38]],
  },
  arwintar: {
    name: 'the Imperial Arena', short: 'Imperial Arena', city: 'Arwintar', canon: true, band: [8, 40], purse: 3, master: 'the Master of the Arena',
    about: 'The Grand Arena of Arwintar, where the Empire comes to watch blood spilt for money. Workers fight between jobs, monsters are brought in from every border, and the house takes bets on everything. Its champion is Go Gin, the Martial Lord: a war troll, a rare kind of troll bred for battle, who has learned the martial arts as only seasoned warriors do. Fights are to submission; the arena\'s priests keep the losers alive, mostly.',
    races: ['human', 'human', 'human', 'elf', 'dwarf', 'half_elf', 'human'],
    classes: ['fighter', 'warrior', 'thief', 'ranger', 'monk', 'samurai', 'gunner', 'mage', 'cleric', 'bard', 'shaman', 'druid'],
    beasts: [['dire_wolf', 8], ['ogre', 9], ['quagoa_lord', 12], ['troll', 16], ['wraith', 14]],
    names: 'empire',
    champion: { kind: 'beast', id: 'champ_arwintar', mid: 'go_gin', lvl: 33, name: 'Go Gin, the Martial Lord', short: 'Go Gin', sex: 'm', solo: false,
      // (a beast wears no gear: what the house does for it instead, in turn; and the martial arts a war troll can take up)
      grow: { skills: ['war_cry', 'cleave', 'charge', 'flow_accel', 'whirlwind', 'evasion', 'rage', 'taunt', 'shove'],
        beastGear: [['def', 0.1, 'the house riveted iron plates over {his} hide'], ['dmg', 0.08, '{he} swings a heavier, iron-shod club'], ['mdef', 0.1, 'an arena priest worked a ward into {his} plates']] } },
    championPrize: { coin: 25000, items: ['champion_belt'] },
    cup: { name: 'the Emperor\'s Games', fee: 600, need: 2, prize: 14000, items: ['laurel_crown'] },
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
  gauntlet: { name: 'Gauntlet', need: 1, desc: 'Five fights back to back, each harder than the last. Take the pot after any of them, or lose it all by falling.' },
  cup: { name: 'Tournament', need: 1, desc: 'Held every day, single combat. You choose the draw: eight fighters and three rounds, or sixteen and four. Put down up to two names, yours and any of your people\'s, from your party, your guild or your lair, each a fighter of their own: they can be drawn against each other. Those with you, you can play; the rest fight on their own while you watch. If any of yours wins it, the purse is yours. Everyone starts every match fresh.' },
  wager: { name: 'Wager', need: 0, desc: 'Bet on today\'s exhibition bouts between other fighters: single combat, pairs, a fighter against a beast, and three against three. The house pays out at the odds it set.' },
  champion: { name: 'Champion', need: 3, desc: 'Challenge the champion of the arena, once a day. Win or lose, the champion comes back stronger from every bout: a level, better gear, a new martial art or harder drills.' },
};
const DIFF = { easy: { off: -3, more: 0, mul: 0.6, marks: 2, fame: 3 }, even: { off: 0, more: 0, mul: 1, marks: 4, fame: 6 }, hard: { off: 1, more: 1, mul: 1.7, marks: 7, fame: 10 } };
export const GAUNTLET_WAVES = 5;
export const CHAMP_DAYS = 1; // the champion fights every day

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
  CH.suitSkills(c);
  // a champion who has come back stronger (champKit): the martial arts taken up, the attributes drilled
  if (f.learned?.length) c.learned = [...new Set([...(c.learned || []), ...f.learned])];
  for (const [a, v] of Object.entries(f.train || {})) c.attrs[a] = (c.attrs[a] || 0) + v;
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
    const u = f.kind === 'house' ? cupUnit(f, side, { uid: `${f.id}_${i}`, ...o }) : f.kind === 'beast' ? unitFromMonster(f.mid, side, { lvl: f.lvl, name: f.name, uid: `${f.id}_${i}`, ...o }) : unitFromChar(fighterChar(f), side, { uid: `${f.id}_${i}`, ...o });
    if (f.kind === 'beast') beastGrown(u, f);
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
  r.fame = Math.max(0, r.fame + (o.lostFame ?? -1)); // a bout lost costs a point of fame (one of the Ranked Ladder's pays some: game/pground.js)
}

// ------------------------------------------------------------------------------------------ the gauntlet
// Five fights in a row, harder each time, beasts and gladiators by turns. You start each of them fresh, like every fight
// in an arena (Game.startBattle). Each fight won adds to the pot; take it after any of them. Fall, and the pot is lost.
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
// Walk off the sand for long (to sleep, or to a temple) and the master pays you the pot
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
// (this game's own) The champion fights every day, and comes back stronger from every bout with you, won or lost:
// each bout is one step, and the steps come six to a block, shuffled by the champion's own dice so no two blocks run
// alike: two levels, two pieces of better gear, a martial art taken up and a week of drills (+2 to an attribute). Gear
// goes round the slots of champion.grow.gear: a piece for a slot that had none (grow.extra), then a better metal, a
// temper, a dwarven rune, and grades of the affixes in grow.affix worked in at the anvil (data/affixes.js), the way
// the smiths would do it for you. A beast wears no gear: the house does what grow.beastGear says instead. When there
// are no martial arts left to learn, the step is drills.
// champKit(S, id): { lvl, equip, learned, train, boost, steps: [{ kind, text }] }, for champion() and the arena screen.
export const CHAMP_STEPS = ['level', 'level', 'gear', 'gear', 'skill', 'train'];
export function champSteps(id, n) {
  const out = [];
  for (let b = 0; out.length < n; b++) out.push(...new RNG(hashStr(`${id}:grow:${b}`)).shuffle([...CHAMP_STEPS]));
  return out.slice(0, n);
}
export const champBouts = (S, id) => S?.arenas?.[id]?.champBouts || 0;
// One more step of better gear for a piece: a better metal, a temper, the rune, then the next grade of an affix.
export function gearUp(id, aff) {
  const P = forgeParts(id), plain = ITEMS[P.plain];
  if (!plain || plain.canon || plain.worldItem || plain.cursed) return id;
  const re = !Object.keys(P.aff).length && reworkPlan(P.plain), metal = re && forgeId(re.to, {}, P.temper);
  if (metal && ITEMS[metal]) return metal;
  const tempers = canTemper(P.plain);
  if (tempers && P.temper < MAX_TEMPER) return forgeId(P.plain, P.aff, P.temper + 1);
  if (tempers && P.temper === MAX_TEMPER) return forgeId(P.plain, P.aff, RUNE_TEMPER);
  const grp = groupOf(plain), room = FORGE_SLOTS[plain.rarity || 'common'] || 0;
  for (const k of aff?.[grp] || []) {
    if (!AFFIXES[k] || !affixFits(k, grp, plain.type)) continue;
    const had = P.aff[k] || 0;
    if (had >= MAX_POINTS || (!had && Object.keys(P.aff).length >= room)) continue;
    const to = forgeId(P.plain, { ...P.aff, [k]: had ? Math.min(MAX_POINTS, had * 2) : 2 }, P.temper);
    if (ITEMS[to]) return to;
  }
  return id;
}
const pron = (C) => (C.sex === 'f' ? { he: 'she', his: 'her', He: 'She' } : { he: 'he', his: 'his', He: 'He' });
const fillPron = (t, C) => t.replace(/\{(he|his|He)\}/g, (_, k) => pron(C)[k]);
export function champKit(S, id, n = champBouts(S, id)) {
  const A = ARENAS[id], C = A.champion, G = C.grow || {}, base = growth(S, id).champ, P = pron(C);
  const who = C.short || C.name;
  const has = new Set(C.kind === 'beast' ? MONSTERS[C.mid]?.abilities || [] : []);
  const pool = (G.skills || []).filter((a) => ABILITIES[a] && !has.has(a) && (C.kind !== 'beast' || ABILITIES[a].kind !== 'passive'));
  const kit = { lvl: base, learned: [], train: {}, boost: {}, steps: [], ups: {}, added: {} };
  let gearN = 0;
  // a piece as it would be at this level and with these steps on it
  const piece = (slot, lvl) => {
    const id0 = C.equip?.[slot] || (kit.added[slot] ? G.extra[slot] : null);
    if (!id0 || !ITEMS[id0]) return null;
    let it = lvl > C.lvl ? workUp(id0, lvl) || id0 : id0;
    for (let k = 0; k < (kit.ups[slot] || 0); k++) it = gearUp(it, G.affix);
    return it;
  };
  for (const k0 of champSteps(id, n)) {
    let k = k0;
    if (k === 'skill' && kit.learned.length >= pool.length) k = 'train';
    if (k === 'gear' && C.kind !== 'beast' && !G.gear?.length) k = 'level';
    if (k === 'level') {
      if (kit.lvl >= CH.MAX_LEVEL) k = 'train';
      else { kit.lvl++; kit.steps.push({ kind: k, text: `${who} trained for the next bout as never before: a level higher.` }); continue; }
    }
    if (k === 'skill') { const a = pool[kit.learned.length]; kit.learned.push(a); kit.steps.push({ kind: k, text: `${who} took up ${ABILITIES[a].name}.` }); continue; }
    if (k === 'train') {
      if (C.kind === 'beast') { kit.boost.hp = (kit.boost.hp || 0) + 0.06; kit.steps.push({ kind: k, text: `${who} was worked harder in the pens: +6% hit points.` }); continue; }
      const T = G.train || ['str'], a = T[Object.values(kit.train).reduce((t, v) => t + v / 2, 0) % T.length];
      kit.train[a] = (kit.train[a] || 0) + 2;
      kit.steps.push({ kind: k, text: `${who} drilled ${P.his} ${CH.ATTR_NAMES[a]} (+2).` });
      continue;
    }
    // gear
    if (C.kind === 'beast') {
      const B = G.beastGear || [['def', 0.1, 'the house riveted iron plates over {his} hide']], [stat, v, line] = B[gearN++ % B.length];
      kit.boost[stat] = (kit.boost[stat] || 0) + v;
      kit.steps.push({ kind: k, text: `${cap(fillPron(line, C))}: +${Math.round(v * 100)}% ${stat === 'def' ? 'Defence' : stat === 'mdef' ? 'magic defence' : stat === 'dmg' ? 'damage' : 'hit points'}.` });
      continue;
    }
    const slot = G.gear[gearN++ % G.gear.length];
    if (!C.equip?.[slot] && G.extra?.[slot] && !kit.added[slot]) {
      kit.added[slot] = true;
      const it = piece(slot, kit.lvl);
      kit.steps.push({ kind: k, text: `${who} took to wearing ${ITEMS[it]?.name || 'something new'}.` });
      continue;
    }
    const before = piece(slot, kit.lvl);
    kit.ups[slot] = (kit.ups[slot] || 0) + 1;
    const after = piece(slot, kit.lvl);
    if (!before || before === after) { kit.ups[slot]--; kit.lvl = Math.min(CH.MAX_LEVEL, kit.lvl + 1); kit.steps.push({ kind: 'level', text: `${who} trained for the next bout as never before: a level higher.` }); continue; }
    kit.steps.push({ kind: k, text: `${who} had ${P.his} ${ITEMS[before].name} made into ${ITEMS[after].name}.` });
  }
  if (C.kind !== 'beast') {
    kit.equip = {};
    for (const slot of new Set([...Object.keys(C.equip || {}), ...Object.keys(kit.added)])) { const it = piece(slot, kit.lvl); if (it) kit.equip[slot] = it; }
  }
  return kit;
}
// What the house has done for a beast that fights as champion (champKit boost, learned), on its battle unit.
function beastGrown(u, f) {
  for (const a of f.learned || []) if (ABILITIES[a] && ABILITIES[a].kind !== 'passive' && !u.abilities.includes(a)) u.abilities.push(a);
  const b = f.boost || {};
  if (b.hp) u.maxHp = u.hp = Math.round(u.maxHp * (1 + b.hp));
  if (b.dmg) u.s.dmg = u.s.dmg.map((x) => x * (1 + b.dmg));
  if (b.def) u.s.def = Math.round(u.s.def * (1 + b.def) * 10) / 10;
  if (b.mdef) u.s.mdef = Math.round(u.s.mdef * (1 + b.mdef) * 10) / 10;
}
export function champion(S, id) {
  const A = ARENAS[id], r = rec(S, id), d = dayOf(S.t);
  const C = A.champion, K = champKit(S, id), lvl = K.lvl;
  const { grow, ...C0 } = C;
  const foes = [C.kind === 'beast' ? { ...C0, lvl, learned: K.learned, boost: K.boost } : { ...C0, lvl, equip: K.equip, learned: K.learned, train: K.train, name: `${C.name} ${C.epithet}` }];
  const first = !r.champ;
  return {
    key: 'champion', mode: 'champion', title: `The champion: ${foes[0].name}`, foes, solo: !!C.solo, lvl, kit: K, bouts: champBouts(S, id),
    // a rematch pays a fifth of the first purse, and more as the champion grows
    prize: first ? A.championPrize.coin : Math.round((A.championPrize.coin / 5) * Math.max(1, lvl / C.lvl) / 5) * 5, marks: first ? 30 : 8, fame: first ? 50 : 12, items: first ? A.championPrize.items : [],
    done: d - r.champTry < CHAMP_DAYS, again: r.champTry > -99 ? r.champTry + CHAMP_DAYS : null,
    locked: canEnter(r, 'champion') ? null : `The champion only fights a challenger the crowd knows: the rank of ${RANKS[MODES.champion.need].name} here`,
  };
}
// A bout with the champion fought: won or lost, the champion takes the next step (champKit).
export function championTried(S, id, ok) {
  const r = rec(S, id), o = champion(S, id);
  r.champTry = dayOf(S.t);
  r.champBouts = (r.champBouts || 0) + 1;
  if (!ok) { r.losses++; r.fame = Math.max(0, r.fame - 1); return null; }
  r.champ++;
  return won(S, id, { ...o, key: null });
}
// What the last bout made of the champion: the words for its step (after championTried).
export const champGrew = (S, id) => champKit(S, id).steps.at(-1)?.text || null;

// ------------------------------------------------------------------------------------------ the tournament
// Held every day at every arena (this game's own: in the story the King's Tournament is a rare thing). You put down
// up to two names (CUP_MINE): yours and any of your people's, from your party, your guild or your lair, a fee each,
// and every one of them is a fighter of their own in the draw: two of yours can be drawn against each other, and if
// any of yours wins it the purse is yours. You choose the draw, eight or sixteen (CUP_SIZES); with sixteen there is a
// first round before the quarter-finals.
export const cupDay = () => true;
export const CUP_SIZES = [8, 16];
export const CUP_MINE = 2;
export const nextCup = (A, d) => d;
export const ROUNDS = ['the quarter-final', 'the semi-final', 'the final'];
export const cupRounds = (c) => ((c?.size || c?.slots?.length || 8) > 8 ? ['the first round', ...ROUNDS] : ROUNDS);
export const cupRoundName = (c, k = c.round) => cupRounds(c)[k] || 'the tournament';
// a slot that is yours: you, or one of your party (s.char: 'player' or the companion's id)
export const cupOwn = (s) => !!(s && (s.you || s.ours));
// The field: fighters at the arena's level for you (the band caps it). (owner's rule) Everyone on the ladder is in the
// tournaments too, and the story's fighters on no team (game/pghouse.js cupPool): those of them near the level of the
// fight (within CUP_NEAR levels of it) and inside the arena's band as the gladiators are
// (a ring for copper plates asks nobody far above it in), drawn for the day, and the arena's own gladiators in the
// places left. They are who they are: their levels are their own (growth aside), the band only says who comes.
const CUP_OFFS = [-3, -2, -1, 0, 0, 1, 2, 1, -2, -1, 0, 1, 0, -1, 2, 1];
export const CUP_NEAR = 4;
export function cupField(S, id, L, n = 7) {
  const A = ARENAS[id], d = dayOf(S.t), lvl = levelIn(A, L, S), [lo, hi] = bandOf(S, A);
  const them = cupPool(S).filter((p) => p.lvl >= Math.max(1, lo - 2) && p.lvl <= hi + 2 && Math.abs(p.lvl - lvl) <= CUP_NEAR);
  const picked = new RNG(hashStr(`${id}:${d}:cupfolk`)).shuffle(them).slice(0, n).map(cupSlot);
  return [...picked, ...CUP_OFFS.slice(picked.length, n).map((off, i) => gladiator(id, `${d}_cup${picked.length + i}`, clamp(lvl + off, Math.max(1, lo - 2), hi + 2)))];
}
// One of the ladder's people beaten in a tournament in your world: they come back stronger for it (pghouse cupFighter)
export function cupBeat(S, f) {
  if (f?.kind !== 'house' || !f.key) return;
  S.cupBeaten ||= {};
  S.cupBeaten[f.key] = (S.cupBeaten[f.key] | 0) + 1;
}
export function cupState(S, id) { const c = rec(S, id).cup; return c && c.day === dayOf(S.t) ? c : null; }
// Enter: pays the fees and draws the bracket. you: your name (or null to put down only others); others: those of your
// party you put down, [{ char, name }]. L: the level of those you put down (the field is drawn round it). size: the
// draw, 8 or 16 (CUP_SIZES).
export function cupEnter(S, id, L, you, others = [], size = 8) {
  const A = ARENAS[id], r = rec(S, id), d = dayOf(S.t);
  if (!cupDay(A, d)) return `${cap(A.cup.name)} is not today.`;
  if (r.done.cup) return 'You have fought in it today.';
  if (rankOf(r.fame) < A.cup.need) return `${cap(A.cup.name)} takes fighters of the rank of ${RANKS[A.cup.need].name} and up.`;
  const own = [...(you ? [{ you: true, ours: true, char: 'player', name: you, id: 'you' }] : []), ...others.map((o) => ({ ours: true, char: o.char, name: o.name, id: `own_${o.char}` }))];
  if (!own.length) return 'Put at least one name down.';
  if (own.length > CUP_MINE) return `No more than ${CUP_MINE} of yours can go in.`;
  if (!CUP_SIZES.includes(size)) return 'The draw is of eight or sixteen.';
  const fee = A.cup.fee * own.length;
  if (S.coin < fee) return own.length > 1 ? `The fees for ${own.length} come to ${fmtCoins(fee)}: you can't pay them.` : 'You can\'t pay the entry fee.';
  S.coin -= fee;
  r.done.cup = true;
  const field = cupField(S, id, L, size - own.length), rr = new RNG(hashStr(`${id}:${d}:draw`));
  const slots = rr.shuffle([...own, ...field]);
  r.cup = { day: d, size, slots, alive: slots.map((_, i) => i), round: 0, log: [], out: false, champion: null, party: own.length > 1, fee };
  return null;
}
// Your matches of this round not yet fought: [{ key, k, a, b, mine: 'a' | 'b' | 'both', me, opp, round, name }]
// (me: your fighter in it, opp: who they face; both yours, me is a and opp b).
export function cupMine(S, id) {
  const c = cupState(S, id);
  if (!c || c.out || c.champion != null) return [];
  const out = [];
  for (let k = 0; k + 1 < c.alive.length; k += 2) {
    const sa = c.slots[c.alive[k]], sb = c.slots[c.alive[k + 1]], key = `${c.round}:${k}`;
    if ((!cupOwn(sa) && !cupOwn(sb)) || c.decided?.[key]) continue;
    const mine = cupOwn(sa) && cupOwn(sb) ? 'both' : cupOwn(sa) ? 'a' : 'b';
    out.push({ key, k, a: sa, b: sb, mine, me: mine === 'b' ? sb : sa, opp: mine === 'b' ? sa : sb, round: c.round, name: cupRoundName(c) });
  }
  return out;
}
// Your next match: who, and which round. null when none of yours is left in it, or it is over.
export const cupNext = (S, id) => cupMine(S, id)[0] || null;
const cupHow = (res) => (res?.decision ? ' on the judges\' decision' : res?.rounds ? ` in ${res.rounds} round${res.rounds === 1 ? '' : 's'}` : '');
// One of your matches fought (by you, watched, or fought out unseen): winSide 'a' or 'b'; res { rounds, decision }.
// Once every match of yours in the round is decided, the rest of the round is fought out by the battle engine (or was
// already, in front of you: c.decided) and the next drawn. If none of yours is left, you go up into the stands and can
// watch the rest of it. Returns { lines, won, out, next, roundDone }; won: the purse when one of yours took it.
export function cupFought(S, id, key, winSide, res = {}) {
  const A = ARENAS[id], r = rec(S, id), c = cupState(S, id), m = cupMine(S, id).find((x) => x.key === key);
  if (!c || !m) return null;
  (c.decided ||= {})[key] = { winner: winSide, rounds: res.rounds, decision: !!res.decision, own: true };
  const W = winSide === 'a' ? m.a : m.b, Lo = winSide === 'a' ? m.b : m.a, lines = [];
  if (m.mine !== 'both') { if (cupOwn(W)) { r.wins++; r.fame += 6; r.marks += 5; } else r.losses++; }
  cupBeat(S, Lo);
  const nm = (x) => (x.you ? 'you' : `${x.name}${cupOwn(x) ? ' (yours)' : ''}`);
  if (c.party) lines.push(`${cap(m.name)}: ${nm(W)} beat ${nm(Lo)}${cupHow(res)}.`.replace(': you beat', ': You beat'));
  if (cupMine(S, id).length) { c.log.push(...lines); return { lines, won: null, out: false, next: cupNext(S, id), roundDone: false }; }
  lines.push(...cupRound(S, id, c));
  if (!c.alive.some((i) => cupOwn(c.slots[i]))) {
    c.out = true;
    if (c.alive.length > 1) { c.watching = true; lines.push(c.party ? 'None of yours is left in it. The rest goes on without you: you can watch it from the stands.' : 'The rest of it goes on without you: you can watch it from the stands.'); }
  }
  let won = null;
  if (c.alive.length === 1) {
    c.champion = c.alive[0];
    const w = c.slots[c.champion];
    if (cupOwn(w)) {
      r.cups++; r.fame += 30; r.marks += 20;
      // the purse every time; the trophy the first time (one of yours has it already after that)
      won = { coin: A.cup.prize, items: r.cups === 1 ? A.cup.items : [], marks: 25, fame: 36, by: w.char || 'player', name: w.name };
      lines.push(w.you ? `You won ${A.cup.name}!` : `${w.name} won ${A.cup.name} for you!`);
    } else lines.push(`${w.name} won ${A.cup.name}.`);
  }
  c.log.push(...lines);
  return { lines, won, out: c.out, next: cupNext(S, id), roundDone: true };
}
// Your next match decided (ok: yours won it; with two of yours in it, the first of them), the way the game played it
// before there could be more than one of you in the draw. decided: matches already fought in front of you.
export function cupAfter(S, id, ok, decided = {}) {
  const c = cupState(S, id), nx = cupNext(S, id);
  if (!c || !nx) return null;
  for (const [k, v] of Object.entries(decided)) (c.decided ||= {})[k] ||= v;
  return cupFought(S, id, nx.key, (nx.mine === 'b') === !!ok ? 'b' : 'a');
}

// ------------------------------------------------------------------------------------------ wagers
// The house takes bets on every fight it puts on. Its odds come from its own trials (the same two sides fought out
// a few times by the battle engine), or, when you fight, from sizing up you and your foes (rpg/threat.js, the danger
// rating's reckoning). It pays 0.9 over the chance it gives, between 1.1× and 9×.
export const STAKES = [20, 100, 500, 2000, 10000];
export const payAt = (p) => Math.round(clamp(0.9 / p, 1.1, 9) * 10) / 10;
const oddsOf = (wa, N) => clamp((wa + 0.5) / (N + 1), 0.08, 0.92);
const trialOdds = (a, b, key, N) => { let wa = 0; for (let k = 0; k < N; k++) if (simulate(a, b, hashStr(`${key}:trial${k}`)).winner === 'A') wa++; return oddsOf(wa, N); };
// The house's trials off the game's thread (owner's report: putting a name down for a draw of sixteen froze the game
// for about 15 seconds, while 21 trial bouts were fought for the odds on the other seven matches). With a runner
// (game/trialpool.js: workers that fight simulate), odds not yet tried come back null and are filled in when their
// trials come back, and the tournament's other matches are fought there too, ahead of time (c.pre), each with the
// seed it is fought with anyway. Without one (the tests, or a browser that cannot), they are fought at once, as before.
let RUN = null, ON_READY = null;
const ASKED = new Map();
export function setTrialRunner(run, onReady = null) { RUN = typeof run === 'function' ? run : null; ON_READY = onReady; }
export const trialsOffThread = () => !!RUN;
const runnerLost = () => { RUN = null; ASKED.clear(); ON_READY?.(); }; // a worker that fails: back to fighting them at once
// store[k]: the odds (0-1), or null while their trials are out
function oddsFor(store, k, a, b, key, N) {
  if (store[k] != null) return store[k];
  if (!RUN) return (store[k] = trialOdds(a, b, key, N));
  if (!ASKED.has(key)) {
    ASKED.set(key, Promise.all(Array.from({ length: N }, (_, i) => RUN(a, b, hashStr(`${key}:trial${i}`))))
      .then((rs) => { store[k] ??= oddsOf(rs.filter((r) => r.winner === 'A').length, N); ASKED.delete(key); ON_READY?.(); }, runnerLost));
  }
  return null;
}
// a tournament match no one of yours is in, fought ahead of time (cupRound takes it from c.pre)
function preFight(c, id, k, key) {
  if (!RUN || c.pre?.[key] || ASKED.has(`pre:${id}:${c.day}:${key}`)) return;
  const ak = `pre:${id}:${c.day}:${key}`, pair = [c.slots[c.alive[k]], c.slots[c.alive[k + 1]]];
  ASKED.set(ak, RUN([pair[0]], [pair[1]], cupSeed(c, id, k)).then((res) => {
    ASKED.delete(ak);
    // still the same two in that place of the same round
    if (c.slots[c.alive[k]] === pair[0] && c.slots[c.alive[k + 1]] === pair[1]) (c.pre ||= {})[key] = { winner: res.winner, rounds: res.rounds, decision: res.decision };
  }, runnerLost));
}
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
    const pA = oddsFor(r.lines.p, key, a, b, `${id}:${d}:${key}`, kind === 'team' ? 3 : 4); // null: still being tried
    return { key, kind, title, a, b, nameA: sideName(a), nameB: sideName(b), pA, payA: pA == null ? null : payAt(pA), payB: pA == null ? null : payAt(1 - pA), done: !!r.done[`wager_${key}`], result: (r.betLog?.day === d && r.betLog.list.find((x) => x.key === key)) || null };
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
  if (side != null && W.pA == null) return 'The house is still setting its odds on that bout.';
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
    if (cupOwn(c.slots[a]) || cupOwn(c.slots[b])) continue;
    const key = `${c.round}:${k}`;
    if (c.decided?.[key]) continue; // fought already, in front of you
    const pA = oddsFor(c.lines, key, [c.slots[a]], [c.slots[b]], `${id}:${c.day}:cup:${key}`, 3); // null: still being tried
    preFight(c, id, k, key);
    out.push({ key, a: c.slots[a], b: c.slots[b], pA, payA: pA == null ? null : payAt(pA), payB: pA == null ? null : payAt(1 - pA), bet: c.bets[key] || null });
  }
  return out;
}
export function cupBet(S, id, key, side, stake) {
  const c = cupState(S, id), m = cupMatches(S, id).find((x) => x.key === key);
  if (!c || !m) return c?.decided?.[key] ? 'That match has been fought.' : 'That match is not being fought now.';
  if (m.bet) return 'You have bet on that match.';
  if (m.pA == null) return 'The house is still setting its odds on that match.';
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
  r.cup = { day: d, size: 8, slots: rr.shuffle(field), alive: field.map((_, i) => i), round: 0, log: [], out: true, watching: true, champion: null, lines: {}, bets: {} };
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
  if (a == null || b == null || cupOwn(c.slots[a]) || cupOwn(c.slots[b])) return null;
  return [c.slots[a], c.slots[b]];
}
// The matches of this round you have bet on and not yet watched.
export const cupBetsOpen = (S, id) => { const c = cupState(S, id); return c ? Object.keys(c.bets || {}).filter((key) => !c.bets[key].settled && cupPair(S, id, key)) : []; };
// From the stands: the next round fought out.
export function cupWatchRound(S, id, decided = {}) {
  const c = cupState(S, id);
  if (!c || !c.watching || c.champion != null) return null;
  const lines = cupRound(S, id, c, decided);
  if (c.alive.length === 1) { c.champion = c.alive[0]; lines.push(`${c.slots[c.champion].name} won ${ARENAS[id].cup.name}.`); }
  c.log.push(...lines);
  return { lines, champion: c.champion != null ? c.slots[c.champion].name : null };
}
// One round of the tournament: every pair fights (yours already decided: c.decided), bets on the others settled.
// decided: matches already fought in front of you (game.js spectateBout), { key: { winner: 'a' | 'b', rounds } }.
export const cupSeed = (c, id, k) => hashStr(`${id}:${c.day}:${c.round}:${k}`);
function cupRound(S, id, c, decided = {}) {
  const r = rec(S, id), next = [], lines = [];
  for (let k = 0; k < c.alive.length; k += 2) {
    const a = c.alive[k], b = c.alive[k + 1], key = `${c.round}:${k}`;
    const seen = decided[key] || c.decided?.[key];
    let w;
    // yours: decided already, and told (cupFought), which sees that none is left undecided
    if (cupOwn(c.slots[a]) || cupOwn(c.slots[b])) w = seen ? (seen.winner === 'a' ? a : b) : cupOwn(c.slots[a]) ? a : b;
    else {
      const res = seen ? { winner: seen.winner === 'a' ? 'A' : 'B', rounds: seen.rounds, decision: seen.decision } : c.pre?.[key] || simulate([c.slots[a]], [c.slots[b]], cupSeed(c, id, k)); // c.pre: fought ahead (preFight)
      w = res.winner === 'A' ? a : b;
      cupBeat(S, c.slots[w === a ? b : a]);
      lines.push(`${cap(cupRoundName(c))}: ${c.slots[w].name} beat ${c.slots[w === a ? b : a].name}${res.decision ? ' on the judges\' decision' : res.rounds ? ` in ${res.rounds} round${res.rounds === 1 ? '' : 's'}` : ''}${seen ? ' (you watched it)' : ''}.`);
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
// (with the class tree on, a set of armour or two as well, different ones each week: data/setplace.js)
export const shopOf = (S, id) => [...ARENAS[id].shop, ...(OVERHAUL ? markSetStock(id, dayOf(S.t), setsFor(S.player)) : [])];
export function buy(S, id, itemId) {
  const r = rec(S, id), e = shopOf(S, id).find(([i]) => i === itemId);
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
  const bt = new Battle({ grid, allies: a, enemies: b, neutrals: [], seed: o.seed ?? 1, inv: [], canFlee: false, title: o.title || 'Exhibition', ctx: { sun: !!o.sun, rain: false }, placement: { anchor: c, dir: { x: 1, z: 0 } } });
  if (o.noSteal) bt.noSteal = true; // the Ranked Ladder: nothing is stolen (rpg/combat.js steal)
  return bt;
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
// { winner: 'a' | 'b', rounds, decision, turns, n (how many walked out) }. o.every, o.mark(bt): the battle as it stands,
// shown every so many turns (the Ranked Ladder's live matches, game/pglive.js, are taken up from these).
export function fightOut(bt, o = {}) {
  const n = bout2(bt);
  let next = o.every || Infinity;
  for (let guard = 0; guard < 6000 && bt.state === 'active'; guard++) {
    if (o.bell !== false && bt.turn >= BELL * n) break;
    boutTurn(bt);
    if (bt.turn >= next && bt.state === 'active') { next = bt.turn + o.every; o.mark(bt); }
  }
  return boutEnd(bt, n);
}
// A bout fought on from where it stands to turn `to` (or its end, if that comes first), unseen. False: it is over.
export function fightOn(bt, to, n = bout2(bt)) {
  for (let guard = 0; guard < 6000 && bt.state === 'active' && bt.turn < Math.min(to, BELL * n); guard++) boutTurn(bt);
  return bt.state === 'active' && bt.turn < BELL * n;
}
export async function fightOnSliced(bt, to, n = bout2(bt), slice = 12) {
  let t = Date.now();
  for (let guard = 0; guard < 6000 && bt.state === 'active' && bt.turn < Math.min(to, BELL * n); guard++) {
    if (Date.now() - t > slice) { await new Promise((r) => setTimeout(r, 0)); t = Date.now(); }
    boutTurn(bt);
  }
  return bt.state === 'active' && bt.turn < BELL * n;
}
// A bout on a level floor taken to another level floor, round mid: it goes on just as it would have where it was.
export function moveFloor(bt, mid) {
  const G = bt.grid, to = flatFloor(Math.floor(mid.x), Math.floor(mid.z), Math.floor(mid.y), G.w, G.h), up = to.floor[0] - (G.floor ? Math.min(...G.floor) : Math.min(...G.height));
  G.ox = to.ox; G.oz = to.oz;
  for (let i = 0; i < G.height.length; i++) { G.height[i] += up; if (G.floor) G.floor[i] += up; }
  return bt;
}
// fightOut a few turns at a time, the page handed back between them (o.slice: milliseconds of turns at a time): the same
// fight, for one that may be long (high levels can fight to the bell) where nothing may stall the page.
export async function fightOutSliced(bt, o = {}) {
  const n = bout2(bt), slice = o.slice || 12;
  let t = Date.now();
  for (let guard = 0; guard < 6000 && bt.state === 'active'; guard++) {
    if (o.bell !== false && bt.turn >= BELL * n) break;
    if (Date.now() - t > slice) { await new Promise((r) => setTimeout(r, 0)); t = Date.now(); }
    boutTurn(bt);
  }
  return boutEnd(bt, n);
}
export const bout2 = (bt) => bt.units.filter((u) => /_[ab]$/.test(u.uid)).length;
export function boutTurn(bt) {
  const u = bt.next(); bt.events.length = 0;
  if (!u || !u.alive || bt.cur !== u) return;
  bt.runAI(u); bt.events.length = 0;
}
function boutEnd(bt, n) {
  const mine = (k) => bt.units.filter((u) => u.uid.endsWith('_' + k));
  const hp = (us) => us.reduce((t, u) => t + (u.alive ? u.hp / u.maxHp : 0), 0);
  const st = bt.state, winner = st === 'victory' ? 'a' : st === 'defeat' ? 'b' : hp(mine('a')) >= hp(mine('b')) ? 'a' : 'b';
  return { winner, rounds: boutRounds(bt.turn, n), decision: st === 'active', turns: bt.turn, n, tally: boutTally(bt) };
}
// What a bout teaches those of side a who fought it, for them to keep (game/pground.js learned: a bout of the Ranked
// Ladder is fought by copies of your people): fell, the kinds of monster of side b that went down in it (not anything
// summoned); stood, side a's own still on their feet at the end (by the id after the side's key: 'player' or a
// companion's); practice, what each of side a has practised (an elf's Centuries of Practice, rpg/combat.js).
export function boutTally(bt) {
  const own = (u, k) => u.uid.endsWith('_' + k), id = (u) => u.uid.slice(0, -2).split('~').slice(1).join('~');
  const fell = bt.units.filter((u) => own(u, 'b') && !u.alive && u.kind === 'monster' && u.mid).map((u) => u.mid);
  const stood = bt.units.filter((u) => own(u, 'a') && u.alive).map(id);
  const practice = {};
  for (const u of bt.units) if (own(u, 'a') && u.ref?.practice && Object.keys(u.ref.practice).length) practice[id(u)] = { ...u.ref.practice };
  return { fell, stood, practice };
}
// A bout on a level floor round mid (x, y, z), before anyone has moved: boutBattle on flatFloor.
export function boutStart(mid, a, b, o = {}) {
  const grid = flatFloor(Math.floor(mid.x), Math.floor(mid.z), Math.floor(mid.y)), c = boutCentre(grid, mid);
  connectGrid(grid, c.x, c.z);
  return boutBattle(grid, c, a, b, o);
}
// A bout on a level floor round mid, fought unseen: boutStart, then fightOut.
export function boutUnseen(mid, a, b, o = {}) {
  return fightOut(boutStart(mid, a, b, o), o);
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
