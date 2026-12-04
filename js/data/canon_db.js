// The character reference for the Great Tomb's people (Stage 1 of the Nazarick expansion): what the story
// establishes about each of them, kept in one place so the rest of the game stays consistent with it.
//
// Rules for this file:
//  - Only facts. Personality and background are in data/nazarick_folk.js, in this game's own words.
//  - Every field is either filled or listed in `unknown`. Nothing is filled in on a guess: a field the sources I
//    could check do not establish stays unknown.
//  - `checked` names the fields confirmed against a source during this work (see README); the other filled
//    fields are the story's widely stated facts, not re-checked against a source here.
//  - Appearance is not recorded: this game does not reproduce the official character designs.
//  - Job and racial class builds are almost entirely unrevealed in what I could check, so they are left unknown.
import { ITEMS } from './items.js';
import { MONSTERS } from './monsters.js';
import { MEMBER } from './guild_members.js';
import { FOLK } from './nazarick_folk.js';

const R = (race, level, where, duty, made, o = {}) => ({ race, level, where, duty, made, ...o });
// made: a guild member id (data/guild_members.js), 'momonga', 'guild' (won, not made), or null (unknown)
export const CANON_DB = {
  albedo: R('Succubus', 100, 'Tenth Floor, by the throne', 'Overseer of the Floor Guardians: runs the Tomb day to day', 'tabula', { checked: ['race'] }),
  shalltear: R('True Vampire', 100, 'First to Third Floors, the Tomb proper', 'Guards the upper floors; opens Gates for the Tomb\'s comings and goings', 'peroroncino'),
  gargantua: R('Siege golem', 100, 'Fourth Floor, the underground lake', 'Kept dormant until the Tomb needs it', 'guild', { checked: ['made'] }),
  cocytus: R('Vermin Lord', 100, 'Fifth Floor, the Glacier', 'Guards the Fifth Floor; later governs the lizardmen for the Tomb', 'takemikazuchi'),
  aura: R('Dark elf', 100, 'Sixth Floor, the Jungle and its Amphitheatre', 'Keeps the floor\'s beasts', 'bukubukuchagama'),
  mare: R('Dark elf', 100, 'Sixth Floor, the Jungle and its Amphitheatre', 'Keeps the floor\'s forest; buried the Tomb\'s walls under earth when it arrived', 'bukubukuchagama'),
  demiurge: R('Arch Devil', 100, 'Seventh Floor, the Lava', 'Defence commander; carries out the Tomb\'s schemes outside it', 'ulbert'),
  victim: R('Angel', 35, 'Eighth Floor, the Wilderness', 'Guards the Eighth Floor; his death is itself a weapon', null, { checked: ['level'] }),
  sebas: R('Dragonoid', 100, 'Ninth Floor, the Royal Suite', 'Butler; head of the Pleiades and the Ninth Floor\'s staff', 'touch_me'),
  pandora: R('Greater Doppelganger', 100, 'The Treasury', 'Area Guardian of the Treasury', 'momonga'),
  yuri: R('Dullahan', 51, 'Ninth Floor, the Royal Suite', 'Eldest of the Pleiades', 'yamaiko'),
  lupusregina: R('Werewolf', 59, 'Carne Village, watching it for the Tomb', 'Pleiades; the Tomb\'s eyes on Carne', null, { checked: ['race', 'level'] }),
  narberal: R('Doppelganger', 63, 'E-Rantel, beside Momon as "Nabe"', 'Pleiades; Momon\'s partner in the adventurers\' guild', 'nishikienrai', { checked: ['race', 'level', 'made'] }),
  cz: R('Automaton', 46, 'Ninth Floor, the Royal Suite', 'Pleiades', null),
  solution: R('Slime', 57, 'Ninth Floor, the Royal Suite', 'Pleiades', 'herohero'),
  entoma: R('Arachnoid', 51, 'Ninth Floor, the Royal Suite', 'Pleiades', null, { checked: ['level'] }),
  aurora: R(null, null, null, 'Pleiades, the seventh, kept apart from the other six', null),
  pestonya: R(null, null, 'Ninth Floor', 'Head maid', null),
  head_chef: R(null, null, 'Ninth Floor, the kitchens', 'Cooks for the Tomb', null),
  sous_chef: R('Myconid', null, 'Ninth Floor, the bar', 'Keeps the bar; helps the Head Chef', null, { checked: ['race'] }),
  maids: R('Homunculus', 1, 'Ninth Floor', 'Keep the Tomb, one of them attending the master each day', null),
  tuare: R('Human', null, 'Ninth Floor', 'Maid, taken in by Sebas', null),
  nigredo: R(null, null, 'Fifth Floor, the Frozen Prison', 'Area Guardian; finds things and people by magic', 'tabula'),
  rubedo: R(null, null, null, 'Albedo\'s younger sister', 'tabula'),
  neuronist: R('Brain Eater', null, 'Fifth Floor, the Frozen Prison', 'Special Intelligence Officer: questions prisoners', null),
  kyouhukou: R(null, null, 'Second Floor, the Black Capsule', 'Area Guardian', null),
  eclair: R(null, null, 'Ninth Floor', 'Head of the Tomb\'s cleaning', null),
  pulcinella: R(null, null, 'Outside the Tomb, at Demiurge\'s farms', 'Demiurge\'s assistant', null, { checked: ['where', 'duty'] }),
  gashokukochuuou: R(null, null, null, 'Area Guardian', null),
  pinison: R('Dryad', null, 'Sixth Floor, its apple orchard', 'Raises an orchard of apple trees for the Tomb', null, { checked: ['race', 'where', 'duty'] }),
  fenrir: R(null, null, 'Sixth Floor', 'Aura\'s wolf and mount', null),
  quadracile: R(null, null, 'Sixth Floor', 'One of Aura\'s beasts', null),
  evil_lords: R(null, null, 'Seventh Floor', 'Demiurge\'s servants', null),
  hanzo: R(null, null, 'Wherever the master goes', 'Hidden guards', null),
  vampire_brides: R('Vampire', null, 'First to Third Floors', 'Shalltear\'s attendants', null),
};
const FIELDS = ['race', 'level', 'where', 'duty', 'made'];
for (const e of Object.values(CANON_DB)) {
  e.checked ||= [];
  e.unknown = FIELDS.filter((k) => e[k] == null);
}

// What they carry in the story: every piece of the story's equipment whose holder names them first.
export function carriedBy(id) {
  const name = FOLK[id]?.name;
  if (!name) return [];
  const first = name.startsWith('The ') ? name : name.split(' ')[0];
  return Object.entries(ITEMS).filter(([, it]) => it.canon && it.holder && (it.holder.startsWith(name) || it.holder.startsWith(first + ' ') || it.holder === first)).map(([k]) => k);
}
// What they fight with in this game, where they are fought or fight beside you (data/monsters.js).
export const abilitiesOf = (id) => MONSTERS[id]?.abilities || [];
export function madeBy(id) {
  const m = CANON_DB[id]?.made;
  if (!m) return null;
  if (m === 'momonga') return 'Momonga (Ainz)';
  if (m === 'guild') return 'won by the guild, not made by any member';
  return MEMBER[m]?.name || null;
}
// The record as shown in the game: each line, or that it is not established.
export function recordLines(id) {
  const e = CANON_DB[id];
  if (!e) return [];
  const row = (label, v) => `${label}: ${v ?? 'not established'}`;
  const gear = carriedBy(id).map((k) => ITEMS[k].name);
  return [
    row('Race', e.race),
    row('Level', e.level),
    row('Where', e.where),
    row('Duty', e.duty),
    row('Made by', madeBy(id)),
    row('Classes', null),
    ...(gear.length ? [`Carries: ${gear.join(', ')}`] : []),
  ];
}
