// What a spell or skill does, as one word: the compartments of the Character sheet's spells and skills (ui.js
// abShelf) and of the battle command panel (game/battleview.js) use the same kinds in the same order.
export const AB_ROLES = [['attack', 'Attacks'], ['heal', 'Healing'], ['support', 'Support'], ['control', 'Hexes and control'], ['summon', 'Summoning'], ['utility', 'Utility'], ['passive', 'Passives']];
export function abRole(A) {
  if (A.kind === 'passive') return 'passive';
  if (A.kind === 'heal') return 'heal';
  if (A.kind === 'buff') return 'support';
  if (A.kind === 'summon') return 'summon';
  if (A.kind === 'debuff') return 'control';
  if (A.kind === 'melee' || A.kind === 'ranged') return 'attack';
  if (A.kind === 'spell') return A.power || A.base || A.dtype ? 'attack' : 'control';
  return 'utility';
}
