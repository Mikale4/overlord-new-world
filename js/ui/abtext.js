// A skill told on a card: what it is and what it costs, then what it does, a line for each thing, with the numbers it comes
// to for whoever is choosing; and last, set apart, the sentence that says how it looks (data/abilities.js abilityLines).
import { ABILITIES, abilityLines } from '../data/abilities.js';
import * as CH from '../rpg/character.js';
import { MONSTERS } from '../data/monsters.js';
import { pawText } from '../data/paws.js';
import { TRAITS } from '../rpg/traits.js';
import { monsterAllyUnit } from '../rpg/monsterally.js';
import { RACES } from '../data/races.js';
import { esc } from './dom.js';

// The numbers somebody's skills work with: a person's own (character.js derived), or, for a monster in your service, those
// of the body it fights in (rpg/monsterally.js). Kept for a moment, for a page asks once for every card on it.
let kept = null;
export function numbersOf(c) {
  if (!c?.attrs) return null;
  if (!c.monster || !MONSTERS[c.monster]) return CH.derived(c);
  const now = performance.now();
  if (kept?.c !== c || now - kept.at > 300) kept = { c, at: now, s: monsterAllyUnit(c).s };
  return kept.s;
}

const KIND = { melee: 'Melee attack', ranged: 'Ranged attack', heal: 'Healing', buff: 'Buff', debuff: 'Debuff', summon: 'Summon', utility: 'Utility' };
export const kindOf = (A) => (A.kind === 'passive' ? 'Passive · always working' : A.kind === 'spell' ? (A.mp ? 'Attack spell' : 'Special attack') : KIND[A.kind] || 'Skill');
export const costText = (A) => [A.mp ? `${A.mp} MP` : '', A.sp ? `${A.sp} SP` : '', A.cd && A.cd < 90 ? `cooldown ${A.cd} ${A.cdRounds ? 'round' : 'turn'}${A.cd > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
export const abMeta = (id, more = '') => { const A = ABILITIES[id]; return [kindOf(A), A.tier ? `tier ${A.tier}` : '', A.kind === 'passive' ? '' : costText(A), more].filter(Boolean).join(' · '); };
// whose it is, for a skill of a base class that one race alone learns (data/racekits.js): "Elf only"
export const raceTag = (id) => { const r = ABILITIES[id]?.raceOf; return r ? `<em class="race-only">${esc(RACES[r]?.name || r)} only</em>` : ''; };
// c: the character it is for; s: their numbers, if they are at hand already (a unit's, in battle)
// bare: they have no hands to hold anything with (data/paws.js)
// hold: what a succubus's nature adds to a Sleep or a Charm (data/races.js beguile)
export const holdOf = (c) => RACES[c?.race]?.beguile || 0;
export function abBody(id, c = null, s = null, bare = CH.noHands(c), hold = holdOf(c)) {
  const A = ABILITIES[id], num = A.kind !== 'passive' && (s || numbersOf(c)), { lines, look } = abilityLines(id, num || null, !c?.equip || bare || CH.fitsHand(c, id), bare, hold);
  return `<div class="ab-tell">${lines.map(([t, how]) => (/:$/.test(t.trim()) ? `<p class="ab-if">${esc(t)}</p>` : `<p class="ab-line">${esc(t)}${how ? `<small>${esc(how)}</small>` : ''}</p>`)).join('')}${look ? `<p class="ab-look">${esc(look.replace(/[.?!…]?$/, (x) => x || '.'))}</p>` : ''}</div>`;
}
// a battle trait, as it is told to whoever has it
export const traitText = (t, c) => (CH.noHands(c) ? pawText(TRAITS[t].desc) : TRAITS[t].desc);
