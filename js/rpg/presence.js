import { ABILITIES, SPELL_TIER_CASTER_LEVEL } from '../data/abilities.js';
// Only observers see these values. Never scale a combatant in place.
export function visibleLevel(level, actor, observer, time) {
  if (!actor?.suppression || actor.exposedUntil > time) return level;
  const sight = observer?.sightUntil > time ? observer.sight || 0 : 0;
  const veil = Math.min(1, Math.max(0, actor.suppression - sight));
  return Math.max(1, Math.round(level - level * veil));
}

export function estimate(u, observer, time) {
  const lvl = visibleLevel(u.lvl, u.ref || u.npcRec || u, observer, time);
  if (lvl === u.lvl) return u;
  const ratio = lvl / u.lvl, s = { ...u.s };
  for (const k of ['matk','natk','atkFlat','def','mdef','heal']) if (s[k]) s[k] *= ratio;
  const abilities = (u.abilities || []).filter(id => (SPELL_TIER_CASTER_LEVEL[ABILITIES[id]?.tier] || 0) <= lvl);
  return { ...u, abilities, estimated: true, lvl, s, hp: Math.ceil(u.hp * ratio), maxHp: Math.ceil(u.maxHp * ratio),
    mp: Math.floor(u.mp * ratio), maxMp: Math.floor(u.maxMp * ratio), castL: Math.min(lvl, u.castL || lvl) };
}
