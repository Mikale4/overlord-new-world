// Ages and old age. This is this game's own: the books give no lifespans for most peoples. The one thing taken from
// the story is that elves are very long-lived (Aura and Mare are 76 and still children). The undead, angels and
// demons, and bodies that were made rather than born, do not age.
//
// The game's years are short, the same as its children's (rpg/family.js): a child is grown at 200 days, which is 18
// years, so a year is a little over 11 days. Ageing applies only to your children and grandchildren and to the
// people of your land. Nobody else in the world ages, you and your spouse included, so the story's people stay as
// the story has them.
import { RACES } from '../data/races.js';
import { ADULT } from './family.js';

export const YEAR = ADULT / 18;
// a people's span of life in years (null: they do not age)
const SPAN = {
  human: 70, half_elf: 140, elf: 400, dark_elf: 400, dwarf: 200, goblin: 35, orc: 50, ogre: 60, minotaur: 60, troll: 90,
  beastman: 50, bafolk: 50, birdman: 45, naga: 120, frost_giant: 150, quagoa: 40, zern: 50, lizardman: 55, insectoid: 30,
  werewolf: 80, dragonoid: 500, brain_eater: 150, frost_dragon: 1500,
  dhampir: 400, // (this game's own race: Hellsing's; long-lived, and still half a man)
  magical_beast: 300, // the Wise King of the Forest had held her wood for some two hundred years and was nowhere near old
};
const AGELESS = new Set(['automaton', 'slime', 'doppelganger', 'angel', 'fallen_angel', 'demon', 'succubus']);
export function lifespan(race) {
  const R = RACES[race];
  if (!R || R.undead || AGELESS.has(race)) return null;
  return SPAN[race] || 70;
}
// years of age on a day (n.born: the day they were born; it can lie before day 0 for someone already grown)
export const yearsOld = (n, day) => Math.max(0, (day - (n.born ?? day)) / YEAR);
// Old from three quarters of the span: a human at 52.
export const oldFrom = (race) => { const s = lifespan(race); return s == null ? Infinity : s * 0.75; };
export const isOld = (n, day) => yearsOld(n, day) >= oldFrom(n.race || 'human');
// The chance, each day, of dying of old age. It is nothing before 85% of the span, then rises to 1 in 100 at the
// full span and to 1 in 20 by 115%, and stays there. Half of them are gone a little after the span.
export function deathChance(n, day) {
  const s = lifespan(n.race || 'human');
  if (s == null) return 0;
  const y = yearsOld(n, day), f = (y - 0.85 * s) / (0.15 * s);
  if (f <= 0) return 0;
  return f <= 1 ? 0.01 * f : Math.min(0.05, 0.01 + 0.04 * (f - 1));
}
// Grey hair for the old (kept beside what it was, look.wasHair, so the look can be read back).
export const GREY = 0xc8c6c0;
export function greyed(look) {
  if (!look || 'wasHair' in look) return look;
  return { ...look, wasHair: look.hair ?? null, hair: GREY };
}
// "34", for the screens
export const ageLabel = (n, day) => `${Math.floor(yearsOld(n, day))}`;
// The day someone of a given age in years was born, seen from `day`.
export const bornFor = (years, day) => Math.round(day - years * YEAR);
