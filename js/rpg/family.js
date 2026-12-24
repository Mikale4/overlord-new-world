// Children (invented: the light novels give no rules for any of this). Who can have a child together, how long it
// takes, how a child grows, what they look like and what they say, and the orphans a temple keeps for anyone with a
// home to give them. Pure rules: the game keeps the state in S.family and the children themselves in S.npcs.
import { RACES } from '../data/races.js';
import { RNG, hashStr } from '../core/math.js';
import { skinsFor, hairsFor, eyesFor, randomLook } from '../data/looks.js';

// The undead are dead, and a few bodies are made, summoned or poured rather than born: none of them bear or father.
const MADE = new Set(['automaton', 'slime', 'angel', 'fallen_angel', 'doppelganger']);
export const canBear = (race) => !!RACES[race] && !RACES[race].undead && !MADE.has(race);
// Humans and elves are near enough kin for a child between them, a half-elf (as in the story); every other pair of
// peoples are too far apart, and adopt.
const KIN = new Set(['human', 'elf', 'dark_elf', 'half_elf']);
export function childRace(a, b, mother = a) {
  if (!canBear(a) || !canBear(b)) return null;
  if (a === b) return a;
  if (!KIN.has(a) || !KIN.has(b)) return null;
  if (a === 'human' || b === 'human' || a === 'half_elf' || b === 'half_elf') return 'half_elf';
  return mother; // an elf and a dark elf: the mother's people
}

export const GESTATION = 40;      // days from the night it takes to the birth
export const CONCEIVE = 0.25;     // each night together at home while you are trying
export const MAX_CHILDREN = 6;
export const ADOPT_FEE = 300;     // a donation to the temple
export const STAGES = [['baby', 0], ['child', 20], ['youth', 120], ['adult', 200]]; // by age in days
export const STAGE_NAME = { baby: 'Baby', child: 'Child', youth: 'Youth', adult: 'Grown' };
export const ADULT = 200;

// Grown children (all invented). Ten days after coming of age a son or daughter of yours may start walking out with
// someone of the borderlands, and asks your blessing; give it and they marry and move into their spouse's house, refuse
// and they are hurt by it, and they look again later. Say nothing for fifteen days and they marry without it. An
// unmarried grown child goes their own way after a while: to the copper inn in E-Rantel, and the Adventurers' Guild.
export const MATCH_AFTER = 10;    // days after coming of age before anyone catches their eye
export const MATCH_CHANCE = 0.03; // each day after that, while unmarried and at home
export const MATCH_WAIT = 30;     // days before they look again, after you refuse
export const ANSWER_DAYS = 15;    // days they wait for your blessing
export const LEAVE_AFTER = 60;    // days after coming of age that an unmarried child starts to think of leaving
export const LEAVE_CHANCE = 0.04; // each day after that
// Who a grown child of yours may marry: ordinary grown people of the borderlands, of a people close enough to theirs,
// with nobody already (not the story's people, not anyone who is yours, not soldiers on duty or the Tomb's).
const MATCH_ROLES = new Set(['farmer', 'villager', 'shopkeeper', 'merchant', 'smith', 'apothecary', 'adventurer', 'mercenary', 'clerk', 'guard', 'innkeeper', 'barmaid', 'priest', 'mage', 'stablemaster', 'laborer', 'traveler']);
export const MATCH_PLACES = new Set(['erantel', 'carne', 'waystation', 'hollin']);

// A trade (invented). Some days after coming of age, a grown child or grandchild who is not out adventuring may be
// taken on as an apprentice by someone of the trade in the town where they live, and work at that person's place by
// day. The trade follows what they learned growing up (their class), and after a while they are that trade
// themselves. A trade is left behind if they move to another town, and given up when they grow old.
export const TRADE_AFTER = 8;      // days after coming of age
export const TRADE_CHANCE = 0.05;  // each day after that, while they have none
export const APPRENTICE_DAYS = 25; // days as an apprentice before they are one of the trade
const TRADE_BY_CLASS = {
  fighter: ['guard', 'smith', 'laborer'], warrior: ['guard', 'smith', 'laborer'], samurai: ['guard', 'smith'], gunner: ['guard', 'smith'],
  ranger: ['farmer', 'stablemaster', 'laborer'], druid: ['farmer', 'apothecary'], shaman: ['apothecary', 'farmer'],
  thief: ['merchant', 'shopkeeper', 'clerk'], bard: ['innkeeper', 'barmaid', 'merchant'], monk: ['laborer', 'priest'],
  cleric: ['priest', 'apothecary'], mage: ['mage', 'clerk'], alchemist: ['apothecary', 'mage'],
};
// (the class tree's sixteen jobs, data/overhaul.js: the work of the class nearest to each)
for (const [k, as] of Object.entries({ jb_swordsman: 'fighter', jb_warrior: 'warrior', jb_knight: 'fighter', jb_lancer: 'fighter', jb_martial: 'monk', jb_ranger: 'ranger', jb_thief: 'thief', jb_arcane: 'mage', jb_black: 'mage',
  jb_red: 'mage', jb_cleric: 'cleric', jb_druid: 'druid', jb_seer: 'mage', jb_bard: 'bard', jb_alchemist: 'alchemist', jb_engineer: 'fighter' })) TRADE_BY_CLASS[k] = TRADE_BY_CLASS[as];
export const TRADE_ROLES = new Set(Object.values(TRADE_BY_CLASS).flat());
// Who might take them on: someone ordinary of a trade that suits them, working in the place where they live, with a
// place of work to show them. The same choice on a given day however often it is asked. Null if nobody fits.
export function masterFor(kid, npcs, day) {
  const want = TRADE_BY_CLASS[kid.trade] || TRADE_BY_CLASS.fighter;
  const ok = (m) => m && m.alive && !m.away && !m.canon && !m.unique && !m.family && !m.inParty && !m.guildNPC && m.id !== kid.id
    && m.place === kid.place && TRADE_ROLES.has(m.role) && (m.work || m.workAt || m.role === 'farmer' || m.role === 'laborer');
  const all = Object.values(npcs).filter(ok);
  for (const role of want) {
    const list = all.filter((m) => m.role === role);
    if (list.length) return list[hashStr(`${kid.id}:${day}:${role}`) % list.length];
  }
  return null;
}

// Grandchildren (invented). A married son or daughter of yours, of a people who can have children with their
// spouse, may have up to three children of their own, the first some weeks after the wedding. They are born at
// their parents' house, grow up the way your own children do and stay there grown; they do not marry.
export const GRAND_AFTER = 20;    // days after the wedding
export const GRAND_CHANCE = 0.02; // each day after that, while not already expecting
export const MAX_GRAND = 3;       // per couple
export function suitable(m, kid) {
  if (!m || !m.alive || m.away || m.family || m.canon || m.unique || m.guildNPC || m.inParty || m.romance || m.wed || m.city) return false;
  if (!MATCH_ROLES.has(m.role) || !MATCH_PLACES.has(m.place)) return false;
  const a = m.race || 'human', b = kid.race || 'human';
  return a === b || (KIN.has(a) && KIN.has(b));
}
// The heir a death leaves (game.js inherit): your grown children, eldest first.
export const heirs = (kids, day) => kids.filter((k) => k.alive && stageOf(k, day) === 'adult').sort((a, b) => (a.born ?? 0) - (b.born ?? 0));
// What an heir is made of: their own people's measure, and something of the parent who raised them
export function heirAttrs(parent, raceMods = {}) {
  const out = {};
  for (const a of ['str', 'dex', 'con', 'int', 'wis', 'cha']) out[a] = Math.max(8, Math.min(16, Math.round(((parent?.[a] ?? 10) - (raceMods[a] || 0) + 12) / 2)));
  return out;
}

// Can these two have a child together? { carrier: 'a' | 'b', race } or { why } (and you can still adopt).
export function conceivable(a, b) {
  if (!a || !b) return { why: 'There is nobody to have a child with.' };
  if (!canBear(a.race)) return { why: `${RACES[a.race]?.name || 'Your kind'} cannot have children: ${RACES[a.race]?.undead ? 'the dead do not give life' : 'you were made, not born'}.` };
  if (!canBear(b.race)) return { why: `${b.name} cannot have children: ${RACES[b.race]?.undead ? 'the dead do not give life' : 'they were made, not born'}.` };
  if (a.sex === b.sex) return { why: 'The two of you cannot have a child together.' };
  const carrier = a.sex === 'f' ? 'a' : 'b', mother = carrier === 'a' ? a.race : b.race;
  const race = childRace(a.race, b.race, mother);
  if (!race) return { why: `${RACES[a.race].name} and ${RACES[b.race].name.toLowerCase()} are too far apart to have a child together.` };
  return { carrier, race };
}

export function stageOf(kid, day) {
  const age = day - (kid.born ?? day);
  let s = 'baby';
  for (const [k, from] of STAGES) if (age >= from) s = k;
  return s;
}
export const ageText = (kid, day) => { const a = Math.max(0, day - (kid.born ?? day)); return a === 0 ? 'born today' : a === 1 ? 'a day old' : `${a} days old`; };

// The schedule, size and title for a stage (sim/npcs.js scheduleFor: 'baby' never leaves home, 'child' plays in the
// streets by day, 'youth' keeps a young person's hours).
export function stageFields(kid, stage, you) {
  const look = { ...(kid.look || {}) };
  delete look.baby; delete look.teen; delete look.scale;
  if (stage === 'baby') { look.baby = true; look.scale = 0.68; } else if (stage === 'child') look.scale = 0.68; else if (stage === 'youth') look.teen = true;
  const own = kid.parents?.includes('player') || kid.grand;
  const word = kid.sibling ? (kid.sex === 'f' ? 'sister' : 'brother') : kid.grand ? (kid.sex === 'f' ? 'granddaughter' : 'grandson') : kid.sex === 'f' ? 'daughter' : 'son';
  // grown, they keep a grown person's hours: at home, or the adventurer's they chose (kid.out), or their trade's
  // (kid.craft), until they are old
  const working = stage === 'adult' && kid.craft && !kid.craft.retired;
  const sched = stage !== 'adult' ? stage : kid.out === 'guild' ? 'adventurer' : working ? kid.craft.sched : 'villager';
  const craft = kid.craft ? (kid.craft.retired ? `once ${kid.craft.title.toLowerCase()}` : kid.craft.title.toLowerCase()) : null;
  const title = (own ? `Your ${word}` : `${you || 'Your'}'s ${word}`) + (stage === 'adult' && craft ? `, ${craft}` : '');
  return { sched, look, title, recruit: stage === 'youth' || stage === 'adult' ? { cls: kid.trade || 'fighter', lvl: Math.max(1, kid.lvl || 1) } : undefined };
}

// A child's look: the race's own, with one parent's skin, the other's hair and either one's eyes where the child's race
// can have them; no beard, scar, paint or jewellery.
export function childLook(race, sex, a, b, seed) {
  const r = new RNG(seed), L = randomLook(race, sex, seed);
  for (const k of ['beard', 'scar', 'paint', 'glasses', 'earring', 'height', 'build']) delete L[k];
  const from = (k, list) => { const opts = [a?.[k], b?.[k]].filter((v) => v != null && list.includes(v)); if (opts.length) L[k] = r.pick(opts); };
  from('skin', skinsFor(race)); from('hair', hairsFor(race)); from('eyes', eyesFor(race));
  return L;
}

const NAMES = {
  m: ['Anselm', 'Bastian', 'Clemens', 'Dieter', 'Emil', 'Florian', 'Gregor', 'Hannes', 'Jonas', 'Kilian', 'Linus', 'Matthis', 'Nikolas', 'Ottmar', 'Quirin', 'Rupert', 'Simon', 'Till', 'Valentin', 'Wendel'],
  f: ['Adda', 'Bettina', 'Carla', 'Dagny', 'Emma', 'Frauke', 'Gesa', 'Hanna', 'Ina', 'Jutta', 'Katrin', 'Lotte', 'Mara', 'Nele', 'Ortrud', 'Pia', 'Rike', 'Svea', 'Tilda', 'Wiebke'],
};
// A handful of names to choose from, different for each child.
export function nameChoices(sex, seed, n = 6, taken = []) {
  const r = new RNG(seed), list = NAMES[sex === 'f' ? 'f' : 'm'].filter((x) => !taken.includes(x)), out = [];
  while (out.length < n && list.length) out.push(list.splice(r.int(0, list.length - 1), 1)[0]);
  return out;
}

// What a child of yours says, by age: { greet, about, together } (together: after you spend time with them).
const WORDS = {
  baby: {
    greet: ['{n} grabs a fistful of your hair and will not let go.', '{n} looks at you very seriously, then laughs.', '{n} is chewing a wooden spoon with great seriousness.', '{n} babbles at you: a long speech, entirely sure of itself.'],
    together: ['You walk {n} up and down until the crying stops and the eyes close.', '{n} falls asleep on your chest, warm and heavy.', 'You make faces; {n} makes them back, more or less.'],
  },
  child: {
    greet: ['"{p}! You\'re back! Did you fight anything? Was it big?"', '"{p}, look, I can whistle." {n} cannot whistle.', '"Are you staying home tonight? Say you are."', '"I helped. Mostly. Ask {s}."', '"Can I hold your sword? Just hold it."'],
    together: ['You play at adventurers in the street; {n} is the hero and you are, every time, the monster.', 'You teach {n} a song from the road, and {n} sings it for the rest of the day.', 'You walk down to the market together and come back with sticky fingers.', 'You tell {n} about the places you have been, and leave out the worst of it.'],
  },
  adult: {
    greet: ['"{p}. Sit down, I\'ll get you something to eat. You never eat on the road."', '"I heard what you did out there. Everyone has."', '"Don\'t look at me like that. I\'m not a child any more."', '"{s} says you\'re working too hard. I say so too."'],
    together: ['You share a long supper and an argument you both enjoy.', 'You walk out past the walls together and talk about everything but the road.', 'You go over your accounts together; {n} catches a mistake you made.', 'You spar in the yard, and {n} wins one in three now.'],
  },
  youth: {
    greet: ['"{p}. You look tired. Sit down for once."', '"I\'ve been practising. When are you going to take me with you?"', '"{s} worries when you\'re gone. So do I, a bit."', '"The other kids say you\'re famous. Are you?"'],
    together: ['You spar in the yard until {n} lands a blow you did not let through.', 'You talk late into the evening about what {n} wants to be.', 'You walk the walls together, and {n} asks good questions.'],
  },
};
export function childSays(kid, stage, day, what, parent, other) {
  const list = WORDS[stage][what] || WORDS[stage].greet;
  const line = list[(hashStr(kid.id) + day) % list.length];
  return line.replace(/\{n\}/g, kid.name.split(' ')[0]).replace(/\{p\}/g, parent).replace(/\{s\}/g, other || 'everyone');
}

// The orphans a temple keeps this week: children of the Kingdom left with the Four, two to four of them.
export function orphans(templeId, day, taken = []) {
  const week = Math.floor(day / 7), r = new RNG(hashStr(`${templeId}:${week}`)), out = [];
  const n = r.int(2, 4);
  for (let i = 0; i < n; i++) {
    const id = `orphan_${templeId}_${week}_${i}`;
    if (taken.includes(id)) continue;
    const sex = r.chance(0.5) ? 'f' : 'm', age = r.int(3, 160);
    out.push({ id, sex, race: 'human', age, name: nameChoices(sex, hashStr(id), 1)[0], seed: hashStr(id) });
  }
  return out;
}
