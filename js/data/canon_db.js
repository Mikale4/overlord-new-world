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
//  - `classes`: job and racial class builds, only where the story's character sheets give them, as the fan wiki's
//    build tables set them out (see README). Most builds are partial: a class whose level is not given has no
//    number, `open` marks a build whose remaining classes are not revealed, and ['others', n] counts levels the
//    sheet gives as "etc." without naming the classes. Nobody else's build is filled in.
//  - `name`: a personal name the story gives someone this game lists by their post.
import { ITEMS } from './items.js';
import { MONSTERS } from './monsters.js';
import { MEMBER } from './guild_members.js';
import { FOLK } from './nazarick_folk.js';

const R = (race, level, where, duty, made, o = {}) => ({ race, level, where, duty, made, ...o });
const C = (racial, job, open = false) => ({ racial, job, open });
const MAID = (made, o = {}) => R('Homunculus', 1, 'Ninth Floor', 'General Maid', made, { checked: ['race', 'where', 'duty', ...(made ? ['made'] : [])], ...o });
// made: a guild member id (data/guild_members.js), 'momonga', 'guild' (won, not made), or null (unknown)
export const CANON_DB = {
  albedo: R('Succubus', 100, 'Tenth Floor, by the throne', 'Overseer of the Floor Guardians: runs the Tomb day to day', 'tabula', { checked: ['race', 'classes'],
    classes: C([['Imp', 10], ['Succubus']], [['Guardian', 10], ['Black Guard', 5], ['Unholy Knight', 10], ['Shield Lord', 5], ['Dark Knight']], true) }),
  shalltear: R('True Vampire', 100, 'First to Third Floors, the Tomb proper', 'Guards the upper floors; opens Gates for the Tomb\'s comings and goings', 'peroroncino', { checked: ['classes'],
    classes: C([['Vampire', 10], ['True Vampire', 10]], [['Valkyrie: Lance', 5], ['Cursed Knight', 5], ['Cleric', 10], ['Blood Drinker'], ['Cursed Caster']], true) }),
  gargantua: R('Siege golem', 100, 'Fourth Floor, the underground lake', 'Kept dormant until the Tomb needs it', 'guild', { checked: ['made'] }),
  cocytus: R('Vermin Lord', 100, 'Fifth Floor, the Glacier', 'Guards the Fifth Floor; later governs the lizardmen for the Tomb', 'takemikazuchi', { checked: ['classes'],
    classes: C([['Insect Fighter', 10], ['Vermin Lord', 10], ['others', 10]], [['Sword Saint', 10], ['Asura', 5], ['Knight of Niflheim', 5], ['others', 50]]) }),
  aura: R('Dark elf', 100, 'Sixth Floor, the Jungle and its Amphitheatre', 'Keeps the floor\'s beasts', 'bukubukuchagama', { checked: ['classes'],
    classes: C([], [['Ranger', 5], ['Beast Tamer', 5], ['Shooter', 5], ['Sniper', 5], ['High Tamer', 10], ['others', 70]]) }),
  mare: R('Dark elf', 100, 'Sixth Floor, the Jungle and its Amphitheatre', 'Keeps the floor\'s forest; buried the Tomb\'s walls under earth when it arrived', 'bukubukuchagama', {
    classes: C([], [['Druid']], true) }),
  demiurge: R('Arch Devil', 100, 'Seventh Floor, the Lava', 'Defence commander; carries out the Tomb\'s schemes outside it', 'ulbert', { checked: ['classes'],
    classes: C([['Imp', 10], ['Arch Devil', 5], ['others', 20]], [['Chaos', 10], ['Prince of Darkness', 10], ['Shapeshifter', 10], ['others', 35]]) }),
  victim: R('Angel', 35, 'Eighth Floor, the Wilderness', 'Guards the Eighth Floor; his death is itself a weapon', null, { checked: ['level'] }),
  sebas: R('Dragonoid', 100, 'Ninth Floor, the Royal Suite', 'Butler; head of the Pleiades and the Ninth Floor\'s staff', 'touch_me', { checked: ['classes'],
    classes: C([], [['Monk'], ['Ki Master: Physical'], ['Ki Master: Spiritual'], ['Martial Lord'], ['Striker']], true) }),
  pandora: R('Greater Doppelganger', 100, 'The Treasury', 'Area Guardian of the Treasury', 'momonga', { checked: ['classes'],
    classes: C([['Doppelganger', 15], ['Greater Doppelganger', 10], ['others', 20]], [['Expert', 10], ['Craftsman', 10], ['Lord of a Castle', 15], ['others', 20]]) }),
  yuri: R('Dullahan', 51, 'Ninth Floor, the Royal Suite', 'Eldest of the Pleiades', 'yamaiko', { checked: ['classes'], classes: C([], [['Striker'], ['Single Blow']], true) }),
  lupusregina: R('Werewolf', 59, 'Carne Village, watching it for the Tomb', 'Pleiades; the Tomb\'s eyes on Carne', null, { checked: ['race', 'level', 'classes'], classes: C([], [['Cleric']], true) }),
  narberal: R('Doppelganger', 63, 'E-Rantel, beside Momon as "Nabe"', 'Pleiades; Momon\'s partner in the adventurers\' guild', 'nishikienrai', { checked: ['race', 'level', 'made', 'classes'],
    classes: C([], [['Fighter'], ['War Wizard'], ['Elementalist: Air'], ['Armored Mage']], true) }),
  cz: R('Automaton', 46, 'Ninth Floor, the Royal Suite', 'Pleiades', null),
  solution: R('Slime', 57, 'Ninth Floor, the Royal Suite', 'Pleiades', 'herohero'),
  entoma: R('Arachnoid', 51, 'Ninth Floor, the Royal Suite', 'Pleiades', null, { checked: ['level'] }),
  aurora: R(null, null, null, 'Pleiades, the seventh, kept apart from the other six', null),
  pestonya: R(null, null, 'Ninth Floor', 'Head maid', null),
  head_chef: R(null, null, 'Ninth Floor, the kitchens', 'Cooks for the Tomb', null, { name: 'Shihoutu Tokitu', checked: ['name'] }),
  sous_chef: R('Myconid', null, 'Ninth Floor, the bar', 'Keeps the bar; helps the Head Chef', null, { checked: ['race'] }),
  maids: R('Homunculus', 1, 'Ninth Floor', 'Keep the Tomb, one of them attending the master each day', null),
  // the General Maids the story names (the record above is all forty-one of them)
  cixous: MAID('whitebrim'),
  foire: MAID(null),
  increment: MAID(null),
  lumiere: MAID('coup_de_grace'),
  decrement: MAID(null),
  fith: MAID('whitebrim'),
  foth: MAID('whitebrim'),
  etoile: MAID('coup_de_grace'),
  tuare: R('Human', null, 'Ninth Floor', 'Maid, taken in by Sebas', null),
  nigredo: R(null, null, 'Fifth Floor, the Frozen Prison', 'Area Guardian; finds things and people by magic', 'tabula'),
  rubedo: R(null, null, null, 'Albedo\'s younger sister', 'tabula'),
  neuronist: R('Brain Eater', null, 'Fifth Floor, the Frozen Prison', 'Special Intelligence Officer: questions prisoners', null),
  kyouhukou: R('Insect', null, 'Second Floor, the Black Capsule', 'Area Guardian', null, { checked: ['race', 'where', 'duty'] }),
  grant: R(null, null, 'Areas of several floors, the Third and the Sixth among them', 'Area Guardian', null, { checked: ['where', 'duty'] }),
  eclair: R('Birdman (a penguin)', null, 'Ninth Floor', 'Assistant butler, in charge of keeping the Tomb clean', null, { checked: ['race', 'duty'] }),
  pulcinella: R(null, null, 'Outside the Tomb, at Demiurge\'s farms', 'Demiurge\'s assistant', null, { checked: ['where', 'duty'] }),
  gashokukochuuou: R(null, null, null, 'Area Guardian', null),
  pinison: R('Dryad', null, 'Sixth Floor, its apple orchard', 'Raises an orchard of apple trees for the Tomb', null, { checked: ['race', 'where', 'duty'] }),
  fenrir: R(null, null, 'Sixth Floor', 'Aura\'s wolf and mount', null),
  quadracile: R(null, null, 'Sixth Floor', 'One of Aura\'s beasts', null),
  aura_beasts: R(null, null, 'Sixth Floor', 'Kept, trained and fed by Aura', null),
  evil_lords: R(null, null, 'Seventh Floor', 'Demiurge\'s servants', null),
  hanzo: R(null, null, 'Wherever the master goes', 'Hidden guards', null),
  vampire_brides: R('Vampire', null, 'First to Third Floors', 'Shalltear\'s attendants', null),
};
const FIELDS = ['race', 'level', 'where', 'duty', 'made'];
for (const e of Object.values(CANON_DB)) {
  e.checked ||= [];
  e.unknown = [...FIELDS.filter((k) => e[k] == null), ...(e.classes ? [] : ['classes'])];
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
// A class build as shown: "Imp 10, Succubus (level not given)", the "etc." levels counted, and whether more is hidden.
const classList = (list) => list.map(([n, l]) => (n === 'others' ? `${l} levels in classes not named` : l ? `${n} ${l}` : `${n} (level not given)`)).join(', ');
export function classLines(c) {
  return [
    ...(c.racial.length ? [`Racial classes: ${classList(c.racial)}`] : []),
    ...(c.job.length ? [`Job classes: ${classList(c.job)}`] : []),
    ...(c.open ? ['Classes: the rest of the build is not revealed'] : []),
  ];
}
// The record as shown in the game: each line, or that it is not established.
export function recordLines(id) {
  const e = CANON_DB[id];
  if (!e) return [];
  const row = (label, v) => `${label}: ${v ?? 'not established'}`;
  const gear = carriedBy(id).map((k) => ITEMS[k].name);
  return [
    ...(e.name ? [`Name: ${e.name}`] : []),
    row('Race', e.race),
    row('Level', e.level),
    row('Where', e.where),
    row('Duty', e.duty),
    row('Made by', madeBy(id)),
    ...(e.classes ? classLines(e.classes) : [row('Classes', null)]),
    ...(gear.length ? [`Carries: ${gear.join(', ')}`] : []),
  ];
}
