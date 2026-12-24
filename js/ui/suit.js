// What a character's armour gives as a whole, under the class tree (rpg/sets.js): its kind and what that is strong and
// weak against, the mastery of a full suit of their own kind, and each set they have pieces of. For the inventory's
// equipment panel and the character sheet.
import { armorKind, ARMOR_KIND, masteryOf, wornSets, setBonus } from '../rpg/sets.js';
import { totalLevel, SLOT_NAMES } from '../rpg/character.js';
import { OVERHAUL } from '../data/overhaul.js';
import { ITEMS } from '../data/items.js';
import { SET_SLOTS, setItemId } from '../data/sets.js';
import { SET_SHOPS, SET_CITIES, SET_MARKS, weeksTo } from '../data/setplace.js';
import { DROP_LEVELS } from '../rpg/sets.js';
import { SHOPS } from '../sim/society.js';
import { rankName } from '../sim/quests.js';
import { CITY_SHOPS } from '../rpg/travel.js';
import { REGIONS } from '../data/regions.js';
import { ARENAS } from '../rpg/arena.js';
import { raisePlan } from '../rpg/smithing.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const row = (on, name, text, pips = '') => `<div class="suit-row ${on ? 'on' : ''}"><b>${name}${pips}</b><span>${text}</span></div>`;
export function suitHTML(c) {
  if (!OVERHAUL || !c?.equip) return '';
  const out = [], kind = armorKind(c), M = masteryOf(c, !c.equip.main, totalLevel(c));
  if (kind) out.push(row(true, `${ARMOR_KIND[kind].name} armour`, ARMOR_KIND[kind].text));
  if (M) out.push(row(M.on, `${M.name} mastery`, `${M.text}${M.on ? '' : `. Needs ${M.name.toLowerCase()} armour: ${M.missing.map((s) => SLOT_NAMES[s].toLowerCase()).join(', ')}`}`));
  for (const s of wornSets(c)) {
    const pips = ` <i class="pips">${Array.from({ length: s.need }, (_, i) => `<i class="${i < s.n ? 'on' : ''}"></i>`).join('')}</i>`;
    const line = (which, g, label) => `<em class="${g != null ? 'on' : ''}">${label}${g != null ? ` (${ROMAN[g]})` : ''}: ${setBonus(s.key, which, g ?? s.best).text}</em>`;
    out.push(row(s.two != null, s.name, `${line('two', s.two, '2 pieces')}${line('all', s.all, 'Whole suit')}`, pips));
  }
  return out.length ? `<div class="suit">${out.join('')}</div>` : '';
}

// Where a piece of a set comes from, for the item window (ui.js gearSources): [[label, text], ...]. day: today, to say
// which of the shops that take the sets in turn have it out now and when the others will again (data/setplace.js).
const when = (w) => (w === 0 ? 'out this week' : w === 1 ? 'back next week' : `back in ${w} weeks`);
export function setSources(id, day) {
  const it = ITEMS[id], out = [];
  if (!OVERHAUL || !it?.set) return out;
  const { set: key, grade: g, slot } = it, shops = [];
  const at = (place, V, name) => { for (const [gr, rk] of V.grades) if (gr === g && V.sets.includes(key)) shops.push([weeksTo(place, V, key, day), `${name} (${rk ? `from ${rankName(rk)} rank, ` : ''}${V.sets.length > V.n ? when(weeksTo(place, V, key, day)) : 'always'})`]); };
  for (const [k, V] of Object.entries(SET_SHOPS)) at(k, V, SHOPS[k].name);
  for (const [c, L] of Object.entries(SET_CITIES)) for (const [k, V] of Object.entries(L)) at(`${c}/${k}`, V, `${CITY_SHOPS[c][k].name}, ${REGIONS[c].name}`);
  if (shops.length) out.push(['Sold at', shops.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('; ')]);
  for (const [a, V] of Object.entries(SET_MARKS)) if (V.grades[0][0] === g) out.push(['In the arena', `the quartermaster at ${ARENAS[a].name}, ${ARENAS[a].city}: ${V.marks[SET_SLOTS.indexOf(slot)]} arena marks, always for one whose job it suits, for others ${when(weeksTo(`arena/${a}`, V, key, day))}`]);
  const lo = DROP_LEVELS[g], hi = DROP_LEVELS[g + 1];
  out.push(['Carried by', `what you beat in battle at level ${hi ? `${lo} to ${hi - 1}` : `${lo} and up`}: seldom by the common sort, often by a boss, and oftenest something of your party's own sets`]);
  if (g > 0) {
    const from = setItemId(key, g - 1, slot), P = raisePlan(from);
    out.push(['Raised', `from the ${ITEMS[from].name} (grade ${ROMAN[g - 1]}) at a smith or your own anvil: ${P.need} ${ITEMS[P.ingot].name}${P.need > 1 ? 's' : ''}${P.also.map(([k, n]) => `, ${n} ${ITEMS[k].name}`).join('')}`]);
  }
  if (g < 4) out.push(['Upgrade', `a smith who works ${raisePlan(id).metal} can raise it to grade ${ROMAN[g + 1]}, the ${ITEMS[setItemId(key, g + 1, slot)].name} (level ${ITEMS[setItemId(key, g + 1, slot)].lvl})`]);
  return out;
}
