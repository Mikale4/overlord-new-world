// What some racial advancements and awakenings are by nature (docs/CLASS_PLAN.md, the table of races): taught outright
// with the level, beside the three to choose from (data/tree.js puts them among the class's levels, data/abilities.js
// among the skills). Only the class tree has these classes, so nothing here is met while the overhaul is off.
export const LINE_GIFTS = {
  ra_gifted: { 1: ['the_gift_grows'] },
  rw_demigod: { 1: ['second_gift'] },
  ra_survivor: { 1: ['never_twice'] },
  ra_moon_hunter: { 1: ['feud_vampires'] },
  ra_night_stalker: { 1: ['feud_werewolves'] },
  ra_doppelganger: { 1: ['borrowed_face'] },
  rw_faceless: { 1: ['perfect_copy'] },
  rw_true_vampire: { 1: ['daywalker'], 5: ['true_immortality'] },
  rw_crimson: { 1: ['daywalker'] },
  rw_nosferatu: { 1: ['daywalker'] },
  rw_arcane_core: { 1: ['core_on_mana'] },
};
const P = (name, desc, mods = {}) => ({ name, kind: 'passive', school: 'racial', desc, mods, gift: true });
const A = (name, desc, more) => ({ name, school: 'racial', kind: 'buff', target: 'any', uqAct: 'copy', gift: true, desc, ...more });
export const ADAPT_MOST = 5; // Never Twice: how many blows of one kind it goes on learning from
// (statuses of theirs, merged into STATUS_NAMES / STATUS_HELP)
export const GIFT_STATUS_NAMES = { feudwound: 'Open wound', wears: 'Another\'s shape' };
export const GIFT_STATUS_HELP = { feudwound: 'an old enemy opened it: no healing, no regeneration and no feeding while it lasts', wears: 'wears someone else\'s looks and uses their skills' };
export const GIFT_ABILITIES = {
  the_gift_grows: P('The Gift Grows', 'Your Born Talent is stronger than anyone else\'s (your sheet says what it does now). Someone born without one finds it here.'),
  second_gift: P('A Second Gift', 'A second Born Talent, the one you choose on becoming this.'),
  never_twice: P('Never the Same Way Twice', `Each time a kind of harm hurts you (blades, points, blunt blows, fire, holy light...), you take 7% less of that kind for the rest of the battle, up to ${ADAPT_MOST * 7}%.`, { adapt: 0.07 }),
  feud_vampires: P('Feud: Vampires', '+40% damage to vampires, with weapons and spells. A vampire you wound can neither feed nor heal for 2 turns.', { feud: { vampire: 0.4 } }),
  feud_werewolves: P('Feud: Werewolves', '+40% damage to werewolves, with weapons and spells. A werewolf you wound can neither regenerate nor heal for 2 turns.', { feud: { werewolf: 0.4 } }),
  borrowed_face: A('Borrowed Face', 'Touch anyone next to you and wear their shape for 3 turns: their looks, their race\'s own power, and their strongest skill at 80% strength, whatever weapon it asks for.', { range: 1, cd: 5, copy: { turns: 3, skills: 1, k: 0.8 } }),
  perfect_copy: A('Perfect Copy', 'Become anyone within 4 cells for 5 turns: their looks, their race\'s own power, and every skill they have at full strength, whatever weapon it asks for. Of a boss you get only the looks and the strongest skill.', { range: 4, cd: 7, copy: { turns: 5, skills: 99, k: 1 } }),
  core_on_mana: P('A Core That Drinks Mana', 'Overclocked Core\'s extra turns cost 10% of your maximum MP and no HP. Without the MP there is no extra turn, and your core never burns out.', { coreMp: 1 }),
};
