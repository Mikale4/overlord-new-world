// Breaking into the Great Tomb of Nazarick (this game's own rules; the story has its intruders come in by the
// surface and die on the upper floors, and says nothing of this). Pure rules on the save state S; game/tomb.js,
// game/household.js and game/floor.js run them.
//
//  - The way in. Whoever beats the Tomb's watch on the grassland (rpg/nazarick.js WATCH, or Lupusregina when she
//    warns you off) has broken it for a while: until the watch is back, two hours later (the same two hours
//    NZ.watchComes leaves you alone for), the black doors of the mausoleum open to them. Going down the stair that
//    way is forcing your way in: from then on you are the Tomb's enemy.
//  - Inside. Every floor a guest of the highest standing could reach is open to you, by its stairs and by the Gates
//    that stand on each floor; the Eighth Floor and the Treasury still open only to the Ring of Ainz Ooal Gown. The
//    Tomb does not close to you at night: you are not its guest.
//  - Its people. All of them are hostile to you, and none of them refuses you for that alone. Talk them round (a
//    roll on Charisma, and your skill at persuasion) or cow them (a roll on Strength), and they deal with you for the
//    rest of the day as they would with a guest. Fail to talk them round and they shout for the Tomb's defenders;
//    fail to cow them and they fight you, with whoever of the floor is near enough to join in (those who cannot
//    fight run for the defenders instead). The mindless guards and the beasts have nothing to give, and need no roll.
//  - Violence. Anyone in the Tomb can be attacked, as anyone in the world can (by a guest too, who is its enemy from
//    then on). Whoever dies is raised by its master a day or two later (rpg/nazarick.js fallen, this game's rule):
//    until then they are missing from their floor. The story's own people who die there count as the Tomb's fallen,
//    and the Tomb takes its revenge for them as it does for any of them.
import { naz, fallen, intruder } from './nazarick.js';
import { FOLK } from '../data/nazarick_folk.js';

const DAY = 86400, HOUR = 3600;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dayOf = (t) => Math.floor(t / DAY);

export const BREACH_HOURS = 2;
// You beat the watch: its doors are open to you for a while.
export function breach(S, now) { naz(S).breach = now; }
export const breachOpen = (S, now) => { const b = naz(S).breach; return b != null && now >= b && now - b < BREACH_HOURS * HOUR; };
// How long the doors stay open from now, in seconds (0: shut).
export const breachLeft = (S, now) => (breachOpen(S, now) ? naz(S).breach + BREACH_HOURS * HOUR - now : 0);

// Down the stair by force: the Tomb's enemy from now on. Returns the stance you had.
export function forceIn(S, now) {
  const N = naz(S), was = N.stance;
  N.stance = 'enemy'; N.met ||= now || 1; N.forcedIn = true; N.forced = (N.forced || 0) + 1;
  N.heat = clamp(Math.max(N.heat || 0, 50) + 10, 0, 100);
  S.factions ||= {};
  S.factions.nazarick = Math.min(S.factions.nazarick || 0, -60);
  return was || null;
}
// Out again (and on every load: a game is never saved inside the Tomb, so nobody is ever still in it then).
export function leftTomb(S) { delete naz(S).forcedIn; }
export const forcedIn = (S) => !!naz(S).forcedIn;
// Whoever is inside on the Tomb's wrong side: forced in, or its enemy on the Ring.
export const hostileVisit = (S) => forcedIn(S) || intruder(S);

// ------------------------------------------------------------------ who fights as what
// Each of the Tomb's people, as this game fights them: a body of data/monsters.js to fight with, a level, and
// whether they can fight at all (civ: they run for the defenders instead). The story gives the levels of the
// Pleiades, of Sebas, of the Guardians and of the General Maids (data/canon_db.js); every other number here is this
// game's own, set by what they are and the post they keep. Keyed by the id of a resident (data/deep_folk.js,
// ninth_folk.js, sixth_folk.js), or of one of the story's people put on a floor (game/floor.js things).
const F = (mid, lvl, o = {}) => ({ mid, lvl, ...o });
export const FOES = {
  // the catacombs
  stairguard: F('skeleton_warrior', 22), glaive: F('skeleton_warrior', 22), shield: F('skeleton_warrior', 22), mace: F('skeleton_warrior', 22),
  capsuleguard: F('skeleton_warrior', 24), stair3guard: F('skeleton_warrior', 24), axe: F('skeleton_warrior', 24),
  archer: F('skeleton_archer', 20), sexton: F('ghoul', 14), digger: F('zombie', 8),
  vorlund: F('vampire_bride', 48), ink: F('vampire_bride', 40), ash: F('vampire_bride', 40), rose: F('vampire_bride', 40), husk: F('ghoul', 32),
  pitwraith: F('wraith', 26), hallwraith: F('wraith', 26),
  // the lake and the Glacier
  wick: F('wraith', 30), doorwraith: F('wraith', 28), housewraith: F('wraith', 28),
  frostdome: F('imperial_mage', 34), frostnorth: F('imperial_mage', 34), frostsouth: F('imperial_mage', 34), halvard: F('imperial_mage', 42),
  // the lava
  leftguard: F('shadow_demon', 38), rightguard: F('shadow_demon', 38), fireimp: F('imp', 14), ledgerimp: F('imp', 12, { civ: true }),
  scribe: F('shadow_demon', 30), watcher: F('shadow_demon', 34), orvhal: F('shadow_demon', 52), cinder: F('shadow_demon', 40), slag: F('shadow_demon', 40), ember: F('shadow_demon', 36),
  // the wilderness
  tegmen: F('mercenary', 45), sentinel: F('death_knight', 60), hollis: F('cultist', 40),
  // the Hall of Statues and the Great Library
  westknight: F('death_knight', 35), eastknight: F('death_knight', 35),
  westlich: F('elder_lich', 22), eastlich: F('elder_lich', 22), summoner: F('elder_lich', 22), copyist: F('elder_lich', 22), cataloguer: F('elder_lich', 22),
  northgolem: F('avatara', 45), southgolem: F('avatara', 45), mehren: F('elder_lich', 48),
  tallyman: F('avatara', 50),
  // the Ninth Floor (levels from the story: Sebas 100, Yuri 51, CZ 46, Solution 57, Entoma 51, the General Maids 1)
  sebas: F('sebas', 100), yuri: F('yuri', 51), cz: F('cz', 46), solution: F('solution', 57), entoma: F('entoma', 51),
  pestonya: F('cultist', 45), head_chef: F('mercenary', 20, { civ: true }), sous_chef: F('mercenary', 15, { civ: true }),
  cixous: F('bandit', 1, { civ: true }), foire: F('bandit', 1, { civ: true }), increa: F('bandit', 1, { civ: true }), lumiere: F('bandit', 1, { civ: true }),
  tuare: F('bandit', 1, { civ: true }), eclair: F('bandit', 1, { civ: true }),
  wingmaid: F('bandit', 1, { civ: true }), // the maids who keep the east wing's rooms (game/ninth.js)
  // the Sixth Floor (the Guardians at the level the story gives them)
  aura: F('aura', 100), mare: F('mare', 100), fenrir: F('fenrir', 90, { beast: true }),
  b6_horned: F('aura_beast', 30, { beast: true }), b6_boar: F('aura_beast', 30, { beast: true }), b6_wolf: F('aura_beast', 30, { beast: true }),
  pinison: F('imperial_mage', 30),
  // the story's people put on a floor by their day (game/floor.js things), who fight as themselves
  cocytus: F('cocytus', 100), albedo: F('albedo', 100), pandora: F('pandora', 100), shalltear: F('shalltear', 100), demiurge: F('demiurge', 100), victim: F('victim', 35),
};
// Whoever is not in the table fights by what they are (record race / figure), at a level by their standing.
export function foeOf(id, p = {}) {
  if (FOES[id]) return FOES[id];
  const race = `${(p.record || [])[0] || ''} ${p.figure || ''}`.toLowerCase(), lvl = 10 + 8 * (p.rank || 0);
  if (p.beast) return F('aura_beast', 30, { beast: true });
  if (/wraith|ghost/.test(race)) return F('wraith', lvl);
  if (/skeleton/.test(race)) return F('skeleton_warrior', lvl);
  if (/ghoul|zombie|mummy/.test(race)) return F('ghoul', lvl);
  if (/lich/.test(race)) return F('elder_lich', lvl);
  if (/vampire/.test(race)) return F('vampire_bride', lvl);
  if (/demon|imp/.test(race)) return F('shadow_demon', lvl);
  if (/golem|automaton/.test(race)) return F('avatara', lvl);
  return F('mercenary', lvl);
}
// The story's people among them: their deaths are the Tomb's fallen (rpg/nazarick.js fallen, and its revenge).
export const storyPerson = (id) => !!FOLK[id] && !['maids', 'vampire_brides', 'aura_beasts', 'evil_lords', 'hanzo'].includes(id);

// ------------------------------------------------------------------ talking them round, or cowing them
// rank: their standing on the floor (data/household.js, 0..5); lvl: as above. The same shape as the game's own
// persuading and intimidating (game/dialogue.js): Charisma and the persuasion skill talk; Strength and your level
// over theirs cow.
export function forceChance(c, how, lvl, rank, A, L) {
  const lv = L ?? 1, r = rank || 0;
  if (how === 'cha') return clamp(0.3 + (A.cha - 10) * 0.035 + (c.skills?.persuasion || 0) / 220 + (lv - lvl) * 0.012 - r * 0.04, 0.04, 0.92);
  return clamp(0.25 + (lv - lvl) * 0.04 + (A.str - 10) * 0.03 - r * 0.03, 0.05, 0.9);
}
// Talked round or cowed today: they deal with you until the day is out.
export function wonOver(S, id, now) { const w = naz(S).wonOver?.[id]; return !!w && w.d === dayOf(now); }
export function winOver(S, id, now, how) { (naz(S).wonOver ||= {})[id] = { d: dayOf(now), how }; }
export const howWon = (S, id) => naz(S).wonOver?.[id]?.how || null;

// ------------------------------------------------------------------ the dead
// Killed in the Tomb: missing from their floor until its master raises them, a day or two later. The story's own
// people go through rpg/nazarick.js fallen (the Tomb's revenge); everyone else is quieter about it.
export function slain(S, id, now, rng = Math.random) {
  if (storyPerson(id)) return fallen(S, id, now, rng);
  const N = naz(S), back = now + (24 + Math.floor(rng() * 25)) * HOUR;
  (N.fallen ||= {})[id] = { t: now, back, minor: true };
  N.heat = clamp((N.heat || 0) + 10, 0, 100);
  return back;
}
