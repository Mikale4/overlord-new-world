// A skill told on a card: what it is and what it costs, then what it does, a line for each thing, with the numbers it comes
// to for whoever is choosing; and last, set apart, the sentence that says how it looks (data/abilities.js abilityLines).
import { ABILITIES, abilityLines } from '../data/abilities.js';
import * as CH from '../rpg/character.js';
import { esc } from './dom.js';

const KIND = { melee: 'Melee attack', ranged: 'Ranged attack', heal: 'Healing', buff: 'Buff', debuff: 'Debuff', summon: 'Summon', utility: 'Utility' };
export const kindOf = (A) => (A.kind === 'passive' ? 'Passive · always working' : A.kind === 'spell' ? (A.mp ? 'Attack spell' : 'Special attack') : KIND[A.kind] || 'Skill');
export const costText = (A) => [A.mp ? `${A.mp} MP` : '', A.sp ? `${A.sp} SP` : '', A.cd && A.cd < 90 ? `cooldown ${A.cd} turn${A.cd > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
export const abMeta = (id, more = '') => { const A = ABILITIES[id]; return [kindOf(A), A.tier ? `tier ${A.tier}` : '', A.kind === 'passive' ? '' : costText(A), more].filter(Boolean).join(' · '); };
// c: the character it is for; s: their numbers, if they are at hand already (a unit's, in battle)
export function abBody(id, c = null, s = null) {
  const A = ABILITIES[id], num = A.kind !== 'passive' && (s || (c?.attrs ? CH.derived(c) : null)), { lines, look } = abilityLines(id, num || null, !c?.equip || CH.fitsHand(c, id));
  return `<div class="ab-tell">${lines.map(([t, how]) => (/:$/.test(t.trim()) ? `<p class="ab-if">${esc(t)}</p>` : `<p class="ab-line">${esc(t)}${how ? `<small>${esc(how)}</small>` : ''}</p>`)).join('')}${look ? `<p class="ab-look">${esc(look.replace(/[.?!…]?$/, (x) => x || '.'))}</p>` : ''}</div>`;
}
