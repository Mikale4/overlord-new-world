// Where the armour sets (data/sets.js) come from while the class tree is on (data/overhaul.js):
//   grades I and II   sold: a shop has a set or two of its own craft out for a week at a time, then the next in turn
//   grades I to III   an arena's quartermaster, for marks, the same way
//   some pieces       in the world's chests (CHEST_SETS)
//   every grade       on the strong things you beat, by their level (rpg/sets.js setDrop)
//   II to V           raised from the grade below at a smith (rpg/smithing.js raisePlan)
// All of it this game's own.
import { SETS, SET_SLOTS, setItemId } from './sets.js';

export const GRADE = ['I', 'II', 'III', 'IV', 'V'];
// shop: { sets: whose craft it is, n: how many are out at once, grades: [[grade, guild rank it takes], ...] }
export const SET_SHOPS = { // the borderlands' shops (sim/society.js SHOPS)
  armor: { sets: ['knight', 'warrior', 'swordsman', 'lancer', 'ranger', 'red', 'engineer', 'samurai', 'warlord'], n: 3, grades: [[0, null], [1, 'silver']] },
  cloth: { sets: ['bard', 'thief', 'martial', 'druid'], n: 2, grades: [[0, null], [1, 'silver']] },
  magic: { sets: ['arcane', 'black', 'seer'], n: 1, grades: [[0, null], [1, 'silver']] },
  temple: { sets: ['cleric'], n: 1, grades: [[0, null], [1, 'silver']] },
  alchemy: { sets: ['alchemist'], n: 1, grades: [[0, null], [1, 'silver']] },
};
export const SET_CITIES = { // the cities' (rpg/travel.js CITY_SHOPS)
  arwintar: { armoury: { sets: ['knight', 'warrior', 'lancer', 'ranger', 'engineer', 'warlord'], n: 2, grades: [[1]] }, academy: { sets: ['arcane', 'black', 'seer', 'red'], n: 1, grades: [[1]] }, market: { sets: ['bard', 'thief', 'alchemist'], n: 1, grades: [[1]] } },
  capital: { smith: { sets: ['knight', 'swordsman', 'lancer', 'red', 'samurai', 'warlord'], n: 2, grades: [[1]] }, books: { sets: ['arcane', 'black', 'seer'], n: 1, grades: [[1]] }, apothecary: { sets: ['alchemist', 'druid'], n: 1, grades: [[1]] }, market: { sets: ['bard', 'thief', 'martial'], n: 1, grades: [[1]] } },
  dwarves: { smith: { sets: ['warrior', 'knight', 'engineer', 'samurai', 'warlord', 'lancer'], n: 2, grades: [[1]] } },
  argland: { arcana: { sets: ['druid', 'seer', 'alchemist', 'black'], n: 1, grades: [[1]] }, market: { sets: ['martial', 'ranger', 'samurai', 'swordsman'], n: 1, grades: [[1]] } },
  theocracy: { relics: { sets: ['cleric'], n: 1, grades: [[1]] }, market: { sets: ['martial', 'bard', 'red'], n: 1, grades: [[1]] } },
  holy: { quartermaster: { sets: ['cleric', 'knight', 'ranger'], n: 1, grades: [[1]] } },
};
// An arena's quartermaster (rpg/arena.js): your own job's set, and two others in turn, for marks: [body, head, hands, feet]
const ALL = Object.keys(SETS);
export const SET_MARKS = {
  erantel: { sets: ALL, n: 2, grades: [[0]], marks: [14, 9, 6, 6] },
  capital: { sets: ALL, n: 2, grades: [[1]], marks: [34, 22, 15, 15] },
  arwintar: { sets: ALL, n: 2, grades: [[2]], marks: [80, 52, 36, 36] },
};
// One piece of a set in some of the world's chests (data/treasure.js WORLD_CHESTS)
export const CHEST_SETS = {
  tob_oak: 'set_ranger1_body', lake_shore: 'set_lancer1_head', east_hills: 'set_thief1_body', goblin_ridge: 'set_warrior1_hands', foothills: 'set_engineer2_body',
  lizard_marsh: 'set_druid2_body', tomb_field: 'set_seer2_head', katze_edge: 'set_cleric2_body', katze_deep: 'set_knight3_body', far_nw: 'set_lancer3_body',
  far_east: 'set_warlord3_body', far_sw: 'set_samurai4_body', black_reliquary: 'set_black4_body',
};

const salt = (s) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7);
// The sets a shop has out in the week of this day: they go round in turn, so each is back within a known time.
export function setsOut(place, V, day) {
  if (V.sets.length <= V.n) return V.sets;
  const at = Math.floor(day / 7) * V.n + salt(place);
  return Array.from({ length: V.n }, (_, i) => V.sets[(at + i) % V.sets.length]);
}
// Weeks until a set is out there (0: now).
export function weeksTo(place, V, key, day) {
  for (let w = 0; w <= V.sets.length; w++) if (setsOut(place, V, day + w * 7).includes(key)) return w;
  return null;
}
const pieces = (keys, g) => keys.flatMap((k) => SET_SLOTS.map((s) => setItemId(k, g, s)));
export function setStock(shopId, day, ranked = () => true) {
  const V = SET_SHOPS[shopId];
  return V ? V.grades.filter(([, rk]) => !rk || ranked(rk)).flatMap(([g]) => pieces(setsOut(shopId, V, day), g)) : [];
}
export function citySetStock(city, shop, day) {
  const V = SET_CITIES[city]?.[shop];
  return V ? V.grades.flatMap(([g]) => pieces(setsOut(`${city}/${shop}`, V, day), g)) : [];
}
export function markSetStock(arena, day, own = []) { // own: the sets of your own job, which are always out for you
  const V = SET_MARKS[arena];
  return V ? pieces([...new Set([...own, ...setsOut(`arena/${arena}`, V, day)])], V.grades[0][0]).map((id, i) => [id, V.marks[i % 4]]) : [];
}
