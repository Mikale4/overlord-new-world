// The Treasury of Nazarick against the Tomb's enemy, and the Tomb's last answer to whoever beat its Overseer
// (game/treasury.js plays all of it; the owner's design):
//   - the Treasury always has a watch of four of the Tomb's own, Pandora's Actor one of them (treasuryWatch);
//   - with the enemy in the Tomb, Pandora's Actor has taken the Treasury into himself: kill him and all of it goes
//     with him (lose); kill the rest and leave him standing, and he offers a piece of it a day to be spared (spare,
//     pactGive);
//   - once the Tomb's enemy has beaten Albedo, its master lets Rubedo and Gargantua out after them (release*), and
//     Sebas, in his true form, looks for them in the Tomb and in the great cities (sebas*).
// Who is on the watch, the pact's terms and the hunters' timings are this game's own.
import { naz, isFallen } from './nazarick.js';
import { orderFor, namedAt, cocytusOnSnow } from '../data/named_days.js';
import { TREASURY_GIFTS } from '../data/treasure.js';
import { ITEMS } from '../data/items.js';
import { DAY, HOUR, dayOf } from '../sim/time.js';

export const WATCH_SIZE = 4;
// The Guardians who can stand the Treasury's watch (Gargantua is too big for its halls, Victim is the Eighth Floor's
// last defence and Rubedo is kept apart); and those of the Pleiades who stand in when too few of them are free.
export const WATCH_GUARDIANS = ['shalltear', 'cocytus', 'aura', 'mare', 'demiurge', 'albedo', 'sebas'];
export const WATCH_STANDINS = ['yuri', 'cz', 'entoma', 'narberal', 'solution', 'lupusregina'];
// How each of them fights: [monster, level, model]. The Pleiades at the levels the story gives them.
export const WATCH_UNITS = {
  pandora: ['pandora', 100], shalltear: ['shalltear', 100, 'shalltear_armor'], cocytus: ['cocytus', 100], aura: ['aura', 100], mare: ['mare', 100],
  demiurge: ['demiurge', 100], albedo: ['albedo', 100, 'albedo_armor'], sebas: ['sebas', 100],
  yuri: ['yuri'], cz: ['cz'], entoma: ['entoma'], narberal: ['narberal'], solution: ['solution'], lupusregina: ['lupusregina'],
};
// The model each stands on the watch as, out of a fight (render/models.js presets)
export const WATCH_LOOKS = { pandora: 'pandora', shalltear: 'shalltear', cocytus: 'cocytus', aura: 'aura', mare: 'mare', demiurge: 'demiurge', albedo: 'albedo', sebas: 'sebas', yuri: 'yuri', cz: 'shizu', entoma: 'entoma', narberal: 'narberal', solution: 'solution', lupusregina: 'lupusregina' };
export const WATCH_NAMES = { pandora: 'Pandora\'s Actor', shalltear: 'Shalltear Bloodfallen', cocytus: 'Cocytus', aura: 'Aura Bella Fiora', mare: 'Mare Bello Fiore', demiurge: 'Demiurge', albedo: 'Albedo', sebas: 'Sebas Tian', yuri: 'Yuri Alpha', cz: 'CZ2128 Delta', entoma: 'Entoma Vasilissa Zeta', narberal: 'Narberal Gamma', solution: 'Solution Epsilon', lupusregina: 'Lupusregina Beta' };

const hash = (s, d) => { let h = 2166136261 ^ (d * 7919); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// In the Tomb and free to stand a watch now: not dead, not out on an order, not at a post this game draws elsewhere
// (Cocytus on his snow or in his dome, Albedo by the throne).
export function atHand(S, id, t) {
  if (isFallen(S, id, t)) return false;
  const arcs = S.arcsDone, o = orderFor(id, dayOf(t), arcs)?.task;
  if (o && (o.away || (!o.home && !/Floor|Tomb|Nazarick|Amphitheatre|Treasury|Lake|Glacier|Lava|Wilderness|Jungle/i.test(o.where || '')))) return false;
  if (id === 'cocytus' && (cocytusOnSnow(t, arcs) || /dome/.test(namedAt('cocytus', t, arcs)?.[0] || ''))) return false;
  if (id === 'albedo' && /Throne Room/.test(namedAt('albedo', t, arcs)?.[0] || '')) return false;
  return true;
}
// The watch now: four ids, Pandora's Actor first unless he is dead (then four others). The day decides who of those
// free stands it; whoever is dead or away is replaced, by a Guardian if one is free and by one of the Pleiades if not,
// so that it is always four.
export function treasuryWatch(S, t) {
  const d = dayOf(t), out = [];
  if (!isFallen(S, 'pandora', t)) out.push('pandora');
  for (const list of [WATCH_GUARDIANS, WATCH_STANDINS]) {
    const free = list.filter((id) => atHand(S, id, t)).sort((a, b) => hash(a, d) - hash(b, d));
    for (const id of free) if (out.length < WATCH_SIZE) out.push(id);
  }
  // (with nearly the whole Tomb dead or away, whoever is left of the Pleiades, alive, stands it anyway)
  for (const id of WATCH_STANDINS) if (out.length < WATCH_SIZE && !out.includes(id) && !isFallen(S, id, t)) out.push(id);
  return out;
}

// ------------------------------------------------------------------ Pandora's Actor's bargain
// High enough in one of these and he lets you choose the piece yourself instead of drawing it: cowed (Strength), quick
// enough to take it before he can close up again (Dexterity), or talked into it (Charisma). Counted as the battle
// counts them (character.js effAttrs: gear and all).
export const PICK_AT = 40;
export const PICK_WAYS = [
  { attr: 'str', name: 'Strength', label: 'Make him let you choose (Strength)' },
  { attr: 'dex', name: 'Dexterity', label: 'Take the one you want before he can close up (Dexterity)' },
  { attr: 'cha', name: 'Charisma', label: 'Talk him into letting you choose (Charisma)' },
];
export const PACT_GOLD = 50000; // once there is no piece of it left that you have not had: a chest of its gold
// You beat his watch and let him live: from today he hands you a piece of the Treasury once a day.
export function spare(S, t) { const N = naz(S); N.pact = { t, last: -1, n: 0 }; N.pactBroken = null; }
export const hasPact = (S) => !!naz(S).pact && !naz(S).treasuryLost;
export const pactReady = (S, t) => hasPact(S) && naz(S).pact.last !== dayOf(t);
// What of the Treasury there is to give: the YGGDRASIL pieces of its stores you have not had (data/treasure.js
// TREASURY_GIFTS; the World Items under the silk in the Mausoleum are not his to hand out).
export function treasurePool(S) {
  const worn = new Set(Object.values(S.player?.equip || {}));
  return TREASURY_GIFTS.filter((id) => ITEMS[id] && !ITEMS[id].worldItem && !S.canonGot?.[id] && !worn.has(id) && !(S.inv || []).some((s) => s.id === id));
}
// The day's piece: the one chosen, or one drawn from what is left. { id } or { gold }; counts the day as had.
export function pactGive(S, t, id = null, rng = Math.random) {
  const N = naz(S), pool = treasurePool(S);
  N.pact.last = dayOf(t); N.pact.n = (N.pact.n || 0) + 1;
  if (id && pool.includes(id)) return { id };
  if (!pool.length) return { gold: PACT_GOLD };
  return { id: pool[Math.floor(rng() * pool.length) % pool.length] };
}
// Pandora's Actor died with the Treasury in him: all of it is gone, for good (his master raises him again; not what
// he carried). The gifts and loans stop, and the heaps and racks are bare.
export function lose(S, t) { const N = naz(S); N.treasuryLost = t; N.pact = null; }
export const treasuryLost = (S) => !!naz(S).treasuryLost;

// ------------------------------------------------------------------ Rubedo, Gargantua and Sebas
export const RELEASE_HOURS = 12; // from the Overseer beaten (or from turning enemy, if she was beaten before) until they come
export const RELEASE_AGAIN = 3 * DAY; // after you live through them, until they come again
export const RELEASE = { title: 'Rubedo and Gargantua', units: [['rubedo', 100], ['gargantua', 100]] };
export const SEBAS = { title: 'Sebas Tian, in his true form', units: [['sebas_dragon', 100]] };
export const SEBAS_AGAIN = 2 * DAY;
// The Tomb's enemy has beaten Albedo (anywhere: its watch, its revenge, the Throne Room, the Treasury).
export function albedoBeaten(S, t) { const N = naz(S); N.albedoBeaten ??= t; releaseCheck(S, t); }
// Once the Tomb's enemy has beaten Albedo, its master lets them out; while it stays its enemy they keep coming.
export function releaseCheck(S, t) {
  const N = naz(S);
  if (N.stance !== 'enemy' || N.albedoBeaten == null) return false;
  if (!N.release) { N.release = { at: t + RELEASE_HOURS * HOUR, n: 0 }; N.sebasAt ??= t + RELEASE_HOURS * HOUR; return true; }
  return false;
}
export const hunted = (S) => naz(S).stance === 'enemy' && naz(S).albedoBeaten != null;
export const releaseDue = (S, t) => hunted(S) && !!naz(S).release && t >= naz(S).release.at && !isFallen(S, 'rubedo', t) && !isFallen(S, 'gargantua', t);
export function releaseSurvived(S, t) { const R = naz(S).release; R.n++; R.at = t + RELEASE_AGAIN; }
export function releaseEscaped(S, t) { naz(S).release.at = t + DAY; }
// Sebas looks for the Tomb's enemy only in the Tomb and in the great cities; each hour spent in one he may find you.
export const SEBAS_FIND = 0.4;
export const sebasLooking = (S, t) => hunted(S) && t >= (naz(S).sebasAt ?? Infinity) && !isFallen(S, 'sebas', t);
export function sebasHour(S, t, here, rng = Math.random) {
  if (!here || !sebasLooking(S, t)) return false;
  if (rng() < SEBAS_FIND) { naz(S).sebasFound = t; return true; }
  return false;
}
export const sebasDue = (S, t, here) => here && sebasLooking(S, t) && naz(S).sebasFound != null;
export function sebasDone(S, t, won) { const N = naz(S); N.sebasFound = null; N.sebasAt = t + (won ? SEBAS_AGAIN : DAY); }
