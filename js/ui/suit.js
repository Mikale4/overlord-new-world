// What a character's armour gives as a whole, under the class tree (rpg/sets.js): its kind and what that is strong and
// weak against, the mastery of a full suit of their own kind, and each set they have pieces of. For the inventory's
// equipment panel and the character sheet.
import { armorKind, ARMOR_KIND, masteryOf, wornSets, setBonus } from '../rpg/sets.js';
import { totalLevel, SLOT_NAMES } from '../rpg/character.js';
import { OVERHAUL } from '../data/overhaul.js';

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
