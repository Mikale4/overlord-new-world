// "Reaches N cells farther" (kit word range+N, data/kitlang.js; the passives of the class tree): it lengthens whatever its
// owner can aim at a foe from two or more cells away, be it the weapon in hand, a skill or a spell. The owner's rule (#488):
// a line on a card must do something for whoever takes it, and say what it does. Before, it only ever lengthened bows, guns
// and the like, so for someone who fights with skills (Sukuna's Reach of a Look) it did nothing at all.
// A passive that asks for a weapon that shoots, or an item's own range, still speaks of that weapon alone.
export const WEAPON_ONLY = new Set(['ranged', 'bow', 'gun', 'thrown']);
// a skill or spell it works on: aimed at a foe, or at a spot to hurt whoever is there, 2 cells off or more. Not a run at
// somebody, a leap, a friend's blessing or a summons
export const reachesFar = (ab) => !!ab && typeof ab.range === 'number' && ab.range >= 2 && !ab.charge && !ab.blink && !ab.uqAct && !['heal', 'buff', 'summon', 'utility', 'passive'].includes(ab.kind)
  && (ab.target === 'enemy' || (ab.target === 'cell' && !ab.allies && !!(ab.power || ab.later || ab.kind === 'debuff')));
// how much farther ab reaches for someone with these numbers (character.js derived().farther; a unit's u.s)
export const fartherBy = (ab, s) => (s?.farther && reachesFar(ab) ? s.farther : 0);
// the skill as it is for them: what its card should say
const MADE = new WeakMap(); // (one of each, so that whoever keeps something by the skill finds it again)
export function atReach(ab, s) {
  const n = fartherBy(ab, s); if (!n) return ab;
  const K = MADE.get(ab) || MADE.set(ab, {}).get(ab);
  return K[n] ||= { ...ab, range: ab.range + n, ...(ab.line ? { line: ab.line + n } : {}), ...(ab.cone ? { cone: ab.cone + n } : {}) };
}
export const reachText = (n, weapon) => { const far = `reaches ${n} cell${n > 1 ? 's' : ''} farther`; return weapon ? `your weapon ${far}` : `everything you can aim at a foe 2 or more cells away (weapon, skill or spell) ${far}`; };
