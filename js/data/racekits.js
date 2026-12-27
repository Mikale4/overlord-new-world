// What each race learns in the sixteen base classes that no other race does (the owner: "different races have different
// skills and passives on classes, on generic classes"). Thirty-six races, sixteen classes, four lines to each: the first
// skill, the first passive, a later passive and the great skill at level 15. A race's own takes the place of one of the
// class's three (treekit.js treeOptions), so there are still three to choose from, and which of the three it is changes
// from race to race and class to class. The lines are in data/kits/race/, in the language of data/kitlang.js.
import folk from './kits/race/folk.js';
import small from './kits/race/small.js';
import scaled from './kits/race/scaled.js';
import dead from './kits/race/dead.js';
import unearthly from './kits/race/unearthly.js';
import brutes from './kits/race/brutes.js';
import wild from './kits/race/wild.js';
import cold from './kits/race/cold.js';
import shells from './kits/race/shells.js';
import infernal from './kits/race/infernal.js';

export const KIT_RACES = ['human', 'elf', 'dark_elf', 'dwarf', 'goblin', 'werewolf', 'dragonoid', 'slime', 'vampire', 'skeleton', 'zombie', 'ghost', 'angel', 'fallen_angel', 'automaton',
  'orc', 'ogre', 'troll', 'frost_giant', 'minotaur', 'beastman', 'bafolk', 'birdman', 'lizardman', 'naga', 'quagoa', 'frost_dragon', 'insectoid', 'zern', 'doppelganger', 'brain_eater', 'demon', 'succubus', 'dullahan', 'death_knight', 'magical_beast']; // (new ones go at the end: givesWay counts by the place in it)
// The two that are near enough to one of these to have been taught the same things.
const KIN = { half_elf: 'elf', hobgoblin: 'goblin', dhampir: 'vampire' };
// A body with no hands cannot take up the Alchemist's work (rpg/character.js handsBar), so it has no lines of its own there.
export const NO_KIT = { jb_alchemist: ['frost_dragon', 'magical_beast'] };
export const kitRace = (race) => (KIT_RACES.includes(race) ? race : KIN[race] || null);
// Where the four go: a class's first level, its second lesson, its later passive, its last.
const LATER = { jb_knight: 's4', jb_arcane: 's6' };
export const raceSlots = (cls) => ['s1', 's2', LATER[cls] || 's5', 's8'];
// Which of the three may give way (0, 1, 2; h: when the race's own is a healing art), where it is not any of them: a
// Cleric is left a healing art and a blow to choose from, and always Raise Dead; a Thief the second blade.
const GIVE = { 'jb_cleric:s1': { h: [0, 1], x: [2] }, 'jb_cleric:s8': { h: [0, 2], x: [2] }, 'jb_thief:s5': { x: [1, 2] } };
export function givesWay(race, cls, slot, heals, classAt) {
  const G = GIVE[`${cls}:${slot}`], of = (heals && G?.h) || G?.x || [0, 1, 2];
  return of[(KIT_RACES.indexOf(race) + classAt + raceSlots(cls).indexOf(slot)) % of.length];
}
// { race: { class: [four lines] } }
export const RACE_LINES = {};
for (const text of [folk, small, scaled, dead, unearthly, brutes, wild, cold, shells, infernal]) {
  let race = null, cls = null;
  for (const l of text.split('\n').map((x) => x.trim())) {
    if (!l) continue;
    if (l.startsWith('# ')) { race = RACE_LINES[l.slice(2)] = {}; continue; }
    if (l.includes('|')) race[cls].push(l); else race[cls = `jb_${l}`] = [];
  }
}
