import { GUEST_SETS } from './guests.js';
import { TREE, raceTree } from './tree.js';
// The story's people who can join you, and the classes that are theirs under the class tree (docs/CLASS_PLAN.md "Story
// companions"; the owner's rules: they follow a player's rules, each one's whole set comes to exactly level 100, and the
// player chooses which of their classes each level goes into). Nobody has to teach them these; they can take no other.
// Written in the order they grow by themselves (a house team's, or the levels they already have when you meet them):
// the job they are known for and its advancement, their people, the awakening, their people's line, and the rest
// (Hamsuke is a great beast before she is a warlord).
// Clementine alone has more than fits (the owner's choice): in Overlord: Mass for the Dead, the mobile game, another
// timeline's Clementine is met at E-Rantel's gates as a saint, so Cleric is open to her too, and whoever plays her
// decides which 15 levels to leave out. By herself she leaves out that one. Hamsuke has more than fits too (the owner's:
// she holds no weapon, so Martial Artist suits her, "especially Monk", and "they get the full base class"): the base, all
// three of its advancements and an awakening from any of them, as anyone who takes it. Her player may take her down that
// road instead of the warlord's, or beside it as far as the base; by herself she goes the warlord's. (No Druid: nothing in the
// story makes her one, and the owner asked why she was.)
export const FOLLOWS = {
  brain: ['jb_swordsman', 'ja_samurai', 'rb_human', 'jw_sword_saint', 'ra_survivor', 'rw_immortal', 'ja_duelist', 'jb_warrior', 'jb_thief'],
  clementine: ['jb_thief', 'ja_assassin', 'rb_human', 'jw_nightblade', 'ra_champion', 'rw_hero', 'ja_phantom_thief', 'jb_swordsman', 'jb_warrior', 'jb_cleric'],
  hamsuke: ['jb_warrior', 'rb_magical_beast', 'ra_warbeast', 'rw_elder_beast', 'ja_warlord', 'jw_conqueror', 'ja_berserker', 'jb_knight', 'jb_martial', 'ja_monk', 'jw_enlightened', 'ja_brawler', 'jw_pit', 'ja_grappler', 'jw_titan'],
  zenberu: ['jb_martial', 'ja_monk', 'rb_lizardman', 'jw_enlightened', 'ra_lizard_champion', 'rw_lizard_elder', 'ja_brawler', 'jb_warrior', 'jb_ranger'],
  zaryusu: ['jb_swordsman', 'ja_duelist', 'rb_lizardman', 'jw_maestro', 'ra_lizard_champion', 'rw_lizard_elder', 'ja_samurai', 'jb_warrior', 'jb_ranger'],
  hekkeran: ['jb_warrior', 'ja_weapon_master', 'rb_human', 'jw_thousand_arms', 'ra_survivor', 'rw_immortal', 'ja_warlord', 'jb_swordsman', 'jb_thief'],
  imina: ['jb_ranger', 'ja_sharpshooter', 'rb_elf', 'jw_skypiercer', 'ra_wood', 'rw_forest_king', 'ja_beast_tamer', 'jb_thief', 'jb_druid'],
  roberdyck: ['jb_cleric', 'ja_priest', 'rb_human', 'jw_saint', 'ra_champion', 'rw_hero', 'ja_exorcist', 'jb_knight', 'jb_alchemist'],
  arche: ['jb_arcane', 'ja_elemental', 'rb_human', 'jw_archmage', 'ra_gifted', 'rw_demigod', 'ja_illusionist', 'jb_seer', 'jb_alchemist'],
  ninya: ['jb_arcane', 'ja_elemental', 'rb_human', 'jw_archmage', 'ra_gifted', 'rw_demigod', 'ja_chronomancer', 'jb_red', 'jb_alchemist'],
  peter: ['jb_knight', 'ja_defender', 'rb_human', 'jw_aegis', 'ra_champion', 'rw_hero', 'ja_paladin', 'jb_swordsman', 'jb_warrior'],
  lukrut: ['jb_ranger', 'ja_sharpshooter', 'rb_human', 'jw_skypiercer', 'ra_survivor', 'rw_immortal', 'ja_beast_tamer', 'jb_thief', 'jb_bard'],
  dyne: ['jb_druid', 'ja_shaman', 'rb_human', 'jw_spiritwalker', 'ra_survivor', 'rw_immortal', 'ja_summoner', 'jb_cleric', 'jb_alchemist'],
  gondo: ['jb_engineer', 'ja_artificer', 'rb_dwarf', 'jw_forgemaster', 'ra_runesmith', 'rw_runelord', 'ja_machinist', 'jb_warrior', 'jb_thief'],
};
// The set c follows, by who they are: a companion by their story (or their own id), and the same person wherever else
// they fight (a house team's Brain is 'hc_brain').
// (a player who plays as one of the guests, sim/asguest.js: c.guest says which)
const nameOf = (c) => c?.guest || String(c?.id || '').replace(/^(hc|fs)_/, '');
// Who somebody is, where the story's people are asked for by name: the guest a player plays as, or their own id.
export const whoIs = (c) => c?.guest || c?.id;
// A guest somebody plays as in this world is nowhere else in it: nobody of that name is ever put there (sim/asguest.js).
export const isPlayed = (S, id) => S?.player?.guest === id || !!S?.flags?.[`guest.${id}.played`];
export const followsOf = (c) => (c && (FOLLOWS[c.story] || FOLLOWS[nameOf(c)] || GUEST_CLASSES[nameOf(c)])) || null;
// The four guests (data/guests.js): what each may take (their own three bases and their partner's line, some of
// everyone's jobs, their people's), in the order they grow in by themselves first and the rest after.
export const guestOf = (c) => (GUEST_SETS[nameOf(c)] ? nameOf(c) : null);
const GUEST_CLASSES = Object.fromEntries(Object.entries(GUEST_SETS).map(([who, G]) => {
  const line = (L) => [L.id, ...L.adv.flat(), ...(L.masteries || [])], mine = (T) => Object.values(T).filter((L) => L.who === who).flatMap(line);
  return [who, [...new Set([...G.road.map(([k]) => k), ...mine(TREE.own), ...mine(TREE.pet), ...line(raceTree(G.race)), ...G.jobs.flatMap((j) => line(TREE.job[j]))])]];
}));
// The class a guest's next level goes into when nobody chooses it: the first step of their road not yet walked (or, once
// they have left the road, any class of theirs that is open: open(id) says so).
export function guestStep(c, open) {
  const who = guestOf(c), have = (k) => c.classes?.[k] || 0;
  if (!who) return null;
  return GUEST_SETS[who].road.find(([k, to]) => have(k) < to && open(k))?.[0] || GUEST_CLASSES[who].find((k) => open(k)) || null;
}

// People of the world whose own old classes say more than one line of the tree can hold, with a road written out for
// them (the same people wherever they fight): Blue Rose, the Four Imperial Knights, Rigrit and the rest of the houses'.
export const ROADS = {
  lakyus: ['jb_cleric', 'jb_swordsman', 'jb_knight', 'ja_paladin', 'rb_human', 'jw_crusader', 'ra_champion', 'rw_hero'],
  gagaran: ['jb_warrior', 'ja_warlord', 'rb_human', 'jw_conqueror', 'ra_champion', 'rw_hero', 'ja_berserker', 'ja_weapon_master', 'jb_swordsman'], // (a Warlord's plate: her Gaze Bane is heavy)
  tia: ['jb_thief', 'ja_ninja', 'rb_human', 'jw_shinobi', 'ra_survivor', 'rw_immortal', 'ja_assassin', 'jb_swordsman'],
  tina: ['jb_thief', 'ja_ninja', 'rb_human', 'jw_shinobi', 'ra_survivor', 'rw_immortal', 'ja_assassin', 'jb_swordsman'],
  evileye: ['rb_vampire', 'jb_arcane', 'ja_elemental', 'jw_archmage', 'ra_blood_mage', 'rw_crimson', 'ja_chronomancer', 'jb_black'],
  rigrit: ['jb_black', 'ja_necromancer', 'jw_deathlord', 'rb_human', 'jb_arcane', 'ra_gifted', 'rw_demigod', 'jb_druid'],
  azuth: ['jb_ranger', 'ja_gunner', 'rb_human', 'jw_gunslinger', 'ra_survivor', 'rw_immortal', 'jb_engineer', 'jb_swordsman'],
  // the Four Imperial Knights: plate on all four; what each has besides is this game's own
  baziwood: ['jb_knight', 'jb_warrior', 'rb_human', 'ja_defender', 'jw_aegis', 'ra_champion', 'rw_hero', 'jb_swordsman'],
  nimble: ['jb_knight', 'jb_swordsman', 'rb_human', 'ja_paladin', 'jw_crusader', 'ra_survivor', 'rw_immortal', 'jb_warrior'],
  leinas: ['jb_lancer', 'ja_halberdier', 'rb_human', 'jw_sentinel', 'ra_survivor', 'rw_immortal', 'ja_javelineer', 'jb_warrior'],
  nazami: ['jb_knight', 'ja_defender', 'rb_human', 'jw_aegis', 'ra_champion', 'rw_hero', 'jb_warrior', 'jb_swordsman'],
  // people of the borderlands who carry something the trade they were recorded with does not teach any more
  enri: ['jb_lancer', 'rb_human', 'ja_halberdier', 'ra_survivor', 'jw_sentinel', 'rw_immortal', 'ja_javelineer', 'jb_warrior'],
  carne_goblin_0: ['jb_warrior', 'ja_warlord', 'rb_goblin', 'jw_conqueror', 'ra_hobgoblin', 'rw_goblin_king', 'ja_berserker', 'jb_swordsman'],
  carne_goblin_3: ['jb_warrior', 'ja_berserker', 'rb_goblin', 'jw_wrathbringer', 'ra_hobgoblin', 'rw_goblin_king', 'ja_weapon_master', 'jb_swordsman'],
  luisenberg: ['jb_swordsman', 'rb_human', 'jb_knight', 'ja_defender', 'jw_aegis', 'ra_champion', 'rw_hero', 'jb_warrior'],
};
// The dead knights with no will but the fight (rpg/character.js KIND_CLASSES, the owner's rule: warrior and knight classes,
// the Samurai among them, and the Death Knight's own line, nothing more). The first hundred levels in the order they take
// them; the rest are what their commander may choose in place of some. No Paladin: that is no path for the dead.
const DEAD_KNIGHT = ['jb_warrior', 'death_knight', 'jb_knight', 'ja_dark_knight', 'flamberge_knight', 'dread_knight', 'jw_executioner', 'jb_swordsman', 'ja_defender', 'jb_lancer',
  'jw_aegis', 'ja_berserker', 'jw_wrathbringer', 'ja_weapon_master', 'jw_thousand_arms', 'ja_warlord', 'jw_conqueror', 'ja_samurai', 'jw_sword_saint', 'ja_halberdier', 'jw_sentinel'];
export const KIND_SETS = { fog_knight: DEAD_KNIGHT, hollow_marshal: DEAD_KNIGHT };
export const kindSet = (c) => (c?.monster && KIND_SETS[c.monster]) || null;
export const roadFor = (c) => ROADS[String(c?.id || '').replace(/^(hc|fs)_/, '')] || null;
