// Experience for firsts: what you change in the story, where you go, what you beat, what you make. Each is paid
// once a game, never again, so none of it can be farmed. Fighting stays the main way up; these reward the rest of
// the game, a little at a time:
//   turning points: an outcome the story would not have had without you (Hollin spared, Enri's parents alive,
//     Gazef's men backed against the angels, a boss beaten) — the flags the scenes set when you change it
//   places: the first time you stand somewhere named (game/game.js periodic), more for the dangerous ones
//   foes: the first time you kill each kind of monster, half again what that kill was worth
//   crafts and locks: the first time you make each recipe, and the first lock of each grade you pick
// Most are sized against the level the character is working towards (xpToNext), so they matter as much at level
// 20 as at level 2 and never stand in for a level on their own. A first kill is sized by the kill itself.
//
// Pure rules on the save state S (S.firsts); the game layer pays them out and writes the journal.
import * as CH from './character.js';

// Each turning point once, by key: some have more than one way to happen (Clementine beaten and spared, or killed).
// flags: the story flags that mark it (val: only when the flag is set to this); w: share of a level.
export const TURNS = {
  hollin: { flags: ['hollin.saved'], w: 0.3, text: 'You stood in the knights\' way, and Hollin still stands' },
  emmots: { flags: ['carne.emmots'], w: 0.25, text: 'Enri Emmot\'s parents are alive because you fought at Carne' },
  sunlight: { flags: ['gazef.friend'], w: 0.25, text: 'You rode out with Gazef Stronoff\'s men against the angels' },
  swords: { flags: ['swords.hired'], w: 0.15, text: 'The Swords of Darkness are out of Clementine\'s way, on your coin' },
  nfirea: { flags: ['nfirea.kept'], w: 0.3, text: 'Nfirea Bareare is safe from the cult' },
  clementine: { flags: ['clementine.spared'], kill: 'clementine', w: 0.35, text: 'You beat Clementine' },
  khajit: { kill: 'khajit', w: 0.3, text: 'You destroyed Khajit Dale Badantel' },
  nigun: { kill: 'nigun', w: 0.35, text: 'You brought down Nigun Grid Luin' },
  wiseking: { flags: ['hamsuke.player', 'hamsuke.fled'], kill: 'hamsuke', w: 0.35, text: 'You beat the Wise King of the Forest' },
  brain: { flags: ['brain.beaten'], kill: 'brain', w: 0.35, text: 'You beat Brain Unglaus' },
  hideout: { flags: ['hideout.cleared'], w: 0.35, text: 'You broke the Death Contract in their own cave' },
  zenberu: { flags: ['zenberu.beaten'], w: 0.2, text: 'You beat Zenberu Gugu fist to fist' },
  gondo: { flags: ['gondo.stays'], w: 0.15, text: 'You talked Gondo Firebeard out of going with the Sorcerer King' },
  tenmu: { flags: ['tenmu.saved'], w: 0.2, text: 'You got one of the workers out of the Tomb alive' },
  heavymasher: { flags: ['heavymasher.saved'], w: 0.2, text: 'You got Heavy Masher out of the Tomb' },
  fifth: { flags: ['heavymasher.fifth_saved'], w: 0.2, text: 'You got Heavy Masher\'s fifth man out of the Room of Truth' },
  foresight: { flags: ['foresight.saved'], w: 0.25, text: 'Foresight are alive because of you' },
  dragonhunt: { flags: ['dragonhunt.saved'], w: 0.2, text: 'Dragon Hunt are alive because of you' },
  zero: { flags: ['sixarms.zero'], val: 'you', w: 0.3, text: 'You beat Zero of Six Arms to his knees' },
  succulent: { flags: ['sixarms.succulent'], val: 'you', w: 0.2, text: 'You beat Succulent of Six Arms' },
  holy_wall: { flags: ['holy.wall_held'], w: 0.3, text: 'You held a gate yard of the Great Wall the night it fell, and its garrison got away alive' },
  caravan: { flags: ['caravan.saved'], w: 0.25, text: 'You stood with a caravan under the Sorcerer Kingdom\'s flag on the West Road, and its drivers came home' },
  border_watch: { flags: ['border.watch_saved'], w: 0.2, text: 'You held the West Road on the night the dead crossed, and the Kingdom\'s border watch got away' },
  border_marched: { flags: ['border.marched'], w: 0.2, text: 'You marched into the Kingdom with the Sorcerer King\'s army on the night it crossed' },
  refugees: { flags: ['refugees.safe'], w: 0.2, text: 'You broke the robbers on the West Road, and a column of the fallen Kingdom\'s people came safe to E-Rantel' },
  holy_camp: { flags: ['holy.camp_you'], w: 0.3, text: 'You broke a prison camp in the north of the Holy Kingdom with its liberation army, and every prisoner walked out' },
  carne_gate: { flags: ['carne.held'], w: 0.3, text: 'You held the south gate of Carne against Prince Barbro\'s army, and Carne still stands' },
  bluerose: { flags: ['bluerose.saved'], w: 0.35, text: 'You got Gagaran and Tia out of Jaldabaoth\'s fire' },
  jaldabaoth: { flags: ['jaldabaoth.beaten'], w: 0.5, text: 'You beat Jaldabaoth' },
  shalltear: { flags: ['shalltear.killed'], w: 0.5, text: 'You killed Shalltear Bloodfallen' },
};
const BY_FLAG = {}, BY_KILL = {};
for (const [k, T] of Object.entries(TURNS)) { for (const f of T.flags || []) BY_FLAG[f] = k; if (T.kill) BY_KILL[T.kill] = k; }
// The turning point a flag being set marks, if any (val: what it was set to).
export function turnForFlag(flag, val) {
  const k = BY_FLAG[flag];
  if (!k || !val) return null;
  const T = TURNS[k];
  return T.val == null || T.val === val ? k : null;
}
export const turnForKill = (mid) => BY_KILL[mid] || null;

// The first visit to a named place (world/geo.js PLACES kind), as a share of a level: lairs and dungeons pay most.
// The roads off the map are not places to find. Abroad (another land: game/game.js) pays as much as a dungeon.
export const PLACE_W = { village: 0.05, inn: 0.04, arena: 0.04, city: 0.07, forest: 0.06, lake: 0.05, region: 0.08, camp: 0.08, lair: 0.1, cave: 0.1, dungeon: 0.12, tomb: 0.12 };
export const ABROAD_W = 0.12;
export const placeW = (P) => (P ? PLACE_W[P.kind] || 0 : 0);

// The first kill of each kind of monster: this much again of what that kill was worth.
export const FIRST_KILL = 0.5;
// The first time you make each recipe (more for the harder ones), and the first lock of each grade you pick.
export const craftW = (r) => 0.02 + Math.min(0.05, (r.lvl || 0) / 1000);
export const lockW = (grade) => 0.02 * Math.max(1, grade);

// Has this first already happened? If not, it has now. kind: 'turn' | 'place' | 'craft' | 'lock'.
export function claim(S, kind, key) {
  const F = (S.firsts ||= {});
  const m = (F[kind] ||= {});
  if (m[key] != null) return false;
  m[key] = S.t ?? 0;
  return true;
}
export const had = (S, kind, key) => S.firsts?.[kind]?.[key] != null;
// What w of a level is to c: a share of what c needs for their next level, and never less than 5.
export function amount(c, w) { return Math.max(5, Math.round(CH.xpToNext(CH.totalLevel(c) + (c.pendingLevels || 0)) * w)); }
