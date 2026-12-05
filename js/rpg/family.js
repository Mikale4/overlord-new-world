// Children (invented: the light novels give no rules for any of this). Who can have a child together, how long it
// takes, how a child grows, what they look like and what they say, and the orphans a temple keeps for anyone with a
// home to give them. Pure rules: the game keeps the state in S.family and the children themselves in S.npcs.
import { RACES } from '../data/races.js';
import { RNG, hashStr } from '../core/math.js';
import { skinsFor, hairsFor, eyesFor, randomLook } from '../data/looks.js';

// The undead are dead, and a few bodies are made, summoned or poured rather than born: none of them bear or father.
const MADE = new Set(['automaton', 'slime', 'angel', 'doppelganger']);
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
export const STAGES = [['baby', 0], ['child', 20], ['youth', 120]]; // by age in days
export const STAGE_NAME = { baby: 'Baby', child: 'Child', youth: 'Youth' };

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
  if (stage === 'baby') { look.baby = true; look.scale = 0.68; } else if (stage === 'child') look.scale = 0.68; else look.teen = true;
  const own = kid.parents?.includes('player');
  const word = kid.sex === 'f' ? 'daughter' : 'son';
  return { sched: stage, look, title: own ? `Your ${word}` : `${you || 'Your'}'s ${word}`, recruit: stage === 'youth' ? { cls: kid.trade || 'fighter', lvl: Math.max(1, kid.lvl || 1) } : undefined };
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
