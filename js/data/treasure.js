// Where the gear of data/gear.js comes from, beyond the plain metal gear in every smithy:
//   - chests left out in the wild, JRPG fashion (WORLD_CHESTS): a few near the villages for a beginner, better ones
//     deep in the forest, the hills, the marsh and the Katze Plains. Some are locked (lockpicks or main strength);
//     some are sealed and only open once something has happened (a boss slain, a guild rank reached, a day of the
//     story passed), and say so when you try them.
//   - the hoards of the dungeons and camps (CACHE_GEAR, added to game.js CHEST_LOOT)
//   - what the bosses and captains drop (monsters.js loot) and what a thief can lift from them in battle (steal)
//   - shops, which bring out their better pieces as your rank with the Adventurers' Guild rises (SHOP_RANKS)
//   - the forge, the anvil and the alchemy table (items.js RECIPES), and tempering at a smith (rpg/smithing.js)
//   - stealing: what is kept in the locked chests of smithies, manors and guild halls (BUILDING_LOOT), and what
//     some people carry in their pockets (POCKETS)
//   - story and guild rewards (sim/quests.js EXAMS and board jobs) and the arenas' prizes (rpg/arena.js)
// All of it, and where it lies, is this game's own invention.

import { dayOf } from '../sim/time.js';

// Each chest: where it stands (x, z on the borderlands map), what it always holds, coin, the lock (0 none, 1
// simple, 2 fair, 3 good), and an optional seal: { slain: monster id } | { rank: guild rank id } | { day: story day }
// | { flag: story flag } with the hint shown while it holds.
export const WORLD_CHESTS = [
  // beginner: an afternoon's walk from Carne and Hollin
  { id: 'carne_meadow', x: 543, z: 427, label: 'Weathered chest', always: ['rusty_blade', 'potion_minor'], coin: [10, 40] },
  { id: 'hollin_brook', x: 365, z: 470, label: 'Mossy chest', always: ['gambeson', 'fur_hat'], coin: [5, 30] },
  { id: 'road_ditch', x: 575, z: 610, label: 'Chest in the ditch', always: ['hunting_knife', 'rabbit_foot', 'bread'], coin: [10, 50] },
  { id: 'forest_edge', x: 425, z: 385, label: 'Woodcutter\'s chest', always: ['ash_quarterstaff', 'buckler'], coin: [5, 25] },
  // early: the Great Forest, the lake, the hills
  { id: 'tob_oak', x: 505, z: 275, label: 'Hunter\'s cache', always: ['hunter_recurve', 'archer_bracers'], coin: [80, 200], lock: 1 },
  { id: 'lake_shore', x: 206, z: 267, label: 'Sunken chest', always: ['snakestone', 'kite_shield'], coin: [60, 180] },
  { id: 'east_hills', x: 820, z: 385, label: 'Smuggler\'s chest', always: ['brigandine', 'steel_sallet'], coin: [150, 400], lock: 2 },
  { id: 'goblin_ridge', x: 650, z: 125, label: 'Goblin-chewed chest', always: ['boots_striding', 'ember_core'], coin: [60, 160], lock: 1 },
  // mid
  { id: 'foothills', x: 725, z: 55, label: 'Dwarf-forged chest', always: ['ogre_gauntlets', 'storm_glass', 'storm_glass', 'mithril_ingot'], coin: [400, 900], lock: 2, seal: { rank: 'gold', hint: 'Dwarven runes ask for a guild plate of gold or better.' } },
  { id: 'lizard_marsh', x: 275, z: 160, label: 'Reed-wrapped chest', always: ['feather_cloak', 'rime_shard'], coin: [200, 500] },
  { id: 'tomb_field', x: 305, z: 655, label: 'Grave-robber\'s chest', always: ['spellward_amulet', 'rime_shard', 'rime_shard'], coin: [300, 700], lock: 2 },
  { id: 'katze_edge', x: 761, z: 851, label: 'Patrol\'s lost chest', always: ['bonebreaker', 'pilgrim_vestments'], coin: [300, 800], lock: 1 },
  // late
  { id: 'katze_deep', x: 940, z: 965, label: 'Fog-bound chest', always: ['aegis_dawn', 'potion_greater'], coin: [1500, 3000], lock: 3, seal: { slain: 'elder_lich', hint: 'A death-ward holds it shut. The thing that set it rules the Sunken Crypt nearby.' } },
  { id: 'far_nw', x: 60, z: 80, label: 'Wind-scoured chest', always: ['windcaller', 'dragon_scale', 'dragon_scale'], coin: [1200, 2500], lock: 3 },
  { id: 'far_east', x: 990, z: 210, label: 'Mercenary paymaster\'s chest', always: ['quicksilver_ring', 'orichalcum_ingot'], coin: [2000, 4000], lock: 3, seal: { rank: 'orichalcum', hint: 'The Death Contract\'s mark: it opens only for an orichalcum plate or better.' } },
  // end
  { id: 'far_sw', x: 45, z: 975, label: 'Chest of the Thirteen', always: ['winged_boots', 'adamantite_ingot'], coin: [5000, 9000], lock: 3, seal: { day: 160, hint: 'Old wards hold it. They will not break while the Kingdom and Empire still march to the Katze Plains (day 160).' } },
  { id: 'black_reliquary', x: 925, z: 915, label: 'Black reliquary', always: ['sword_darkness', 'dragonheart_ring'], coin: [8000, 15000], lock: 3, seal: { slain: 'soul_eater', hint: 'Chains of bone bind it. A Soul Eater, the three-headed bone beast that hunts the Katze Plains, holds the other end.' } },
];

// Extra things in the dungeon and camp hoards (game.js CHEST_LOOT): always, and added to the random pool.
export const CACHE_GEAR = {
  goblin_cache: { always: ['hunting_knife'], pool: ['rabbit_foot', 'buckler', 'ember_core'] },
  bandit_cache: { always: [], pool: ['viper_fang', 'brigandine', 'kite_shield', 'archer_bracers'] },
  brain_chest: { always: ['scout_leathers'], pool: ['moonshadow_katana', 'boots_striding'] },
  mine_cache: { always: ['rime_shard'], pool: ['ogre_gauntlets', 'storm_glass', 'steel_sallet', 'spiked_shield'] },
  crypt_hoard: { always: ['sage_robe'], pool: ['bonebreaker', 'staff_winter', 'spellward_amulet', 'trollblood_ring'] },
};

// What a monster can drop, added to its loot ([item, chance, min, max]), and what a thief can lift from it in
// battle (steal: one item, once a battle).
export const BOSS_GEAR = {
  bandit: { loot: [['hunting_knife', 0.08, 1, 1]], steal: 'hunting_knife' },
  mercenary: { loot: [['gambeson', 0.1, 1, 1]], steal: 'steel_sallet' },
  merc_captain: { loot: [['brigandine', 0.35, 1, 1], ['kite_shield', 0.2, 1, 1]], steal: 'viper_fang' },
  imperial_captain: { loot: [['steel_sallet', 0.3, 1, 1]], steal: 'kite_shield' },
  hobgoblin: { loot: [['buckler', 0.15, 1, 1]], steal: 'rabbit_foot' },
  goblin_shaman: { steal: 'ember_core' },
  cultist: { loot: [['snakestone', 0.08, 1, 1]], steal: 'snakestone' },
  quagoa_lord: { loot: [['ogre_gauntlets', 0.2, 1, 1]], steal: 'storm_glass' },
  ogre: { loot: [['spiked_shield', 0.06, 1, 1]] },
  troll: { loot: [['trollblood_ring', 0.25, 1, 1]], steal: 'trollblood_ring' },
  wraith: { loot: [['rime_shard', 0.4, 1, 1]], steal: 'rime_shard' },
  elder_lich: { loot: [['sage_robe', 0.4, 1, 1], ['staff_winter', 0.25, 1, 1]], steal: 'spellward_amulet' },
  khajit: { loot: [['spellward_amulet', 0.5, 1, 1]], steal: 'sage_robe' },
  clementine: { loot: [['quicksilver_ring', 0.5, 1, 1]], steal: 'nightveil' },
  brain: { loot: [['moonshadow_katana', 0.5, 1, 1]], steal: 'scout_leathers' },
  nigun: { loot: [['saint_vestments', 0.5, 1, 1]], steal: 'pilgrim_vestments' },
  death_knight: { loot: [['flamberge', 0.25, 1, 1]], steal: 'spiked_shield' },
  skeletal_dragon: { steal: 'dragon_scale' }, // only ever raised by a necromancer, and summoned things leave nothing behind
  soul_eater: { loot: [['bloodthirst', 0.3, 1, 1]] },
  vampire_bride: { loot: [['bloodthirst', 0.1, 1, 1]], steal: 'nightveil' },
  eight_edge: { loot: [['nightveil', 0.4, 1, 1]], steal: 'quicksilver_ring' },
};
// Gazef Stronoff carries the Kingdom's treasures only from the muster for the Katze Plains (day 150): at Carne the
// nobles had kept them from him (as in the story, volume 1). Beaten while he has them on, he leaves them to you.
export const GAZEF_TREASURES = { from: 150, items: ['guardian_armor', 'gauntlets_endurance'] };

// Shops bring out their better pieces for adventurers of higher rank (guild rank ids, sim/society.js RANKS).
export const SHOP_RANKS = {
  general: [['copper', ['gambeson', 'fur_hat', 'buckler', 'rabbit_foot', 'hunting_knife', 'ash_quarterstaff']], ['iron', ['wolfskin_cloak', 'snakestone']]],
  village: [['copper', ['gambeson', 'buckler', 'ash_quarterstaff', 'fur_hat']]],
  smith: [['iron', ['kite_shield', 'steel_sallet', 'spiked_knuckles']], ['silver', ['brigandine', 'spiked_shield', 'ember_blade']], ['gold', ['rimebite_axe', 'tiger_claws']], ['platinum', ['thunderhead_spear', 'bonebreaker']]],
  armor: [['iron', ['brigandine', 'archer_bracers', 'hunter_recurve']], ['silver', ['scout_leathers', 'ranger_cloak']], ['gold', ['lion_helm', 'elven_longbow']], ['mithril', ['dragonscale_mail']]],
  magic: [['iron', ['ember_core']], ['silver', ['wand_sparks', 'storm_glass']], ['gold', ['sage_robe', 'spellward_amulet', 'staff_winter']], ['mithril', ['archmage_robe', 'dragon_scale']], ['orichalcum', ['archmage_staff', 'sage_diadem']], ['adamantite', ['staff_sage']]],
  temple: [['silver', ['pilgrim_vestments', 'bonebreaker']], ['mithril', ['saint_vestments']]],
  cloth: [['iron', ['wolfskin_cloak', 'ranger_cloak']], ['gold', ['feather_cloak']]],
  fence: [['copper', ['viper_fang']], ['silver', ['nightveil', 'boots_striding']]],
};

// Locked chests in these kinds of building hold some of the trade's gear: what a burglar finds.
export const BUILDING_LOOT = {
  smithy: { pool: ['iron_ingot', 'steel_ingot', 'kite_shield', 'steel_sallet', 'brigandine', 'ember_blade', 'spiked_knuckles'], n: [1, 3], coin: [30, 200] },
  magic: { pool: ['mana_potion', 'scroll_magic_arrow', 'ember_core', 'storm_glass', 'wand_sparks', 'spellward_amulet'], n: [1, 3], coin: [50, 300] },
  manor: { pool: ['gemstone', 'potion_healing', 'quicksilver_ring', 'spellward_amulet', 'snakestone', 'silk_finery'], n: [1, 3], coin: [200, 900] },
  guild: { pool: ['potion_healing', 'archer_bracers', 'boots_striding', 'snakestone', 'rabbit_foot'], n: [1, 3], coin: [50, 400] },
  barracks: { pool: ['rations', 'gambeson', 'steel_sallet', 'kite_shield', 'brigandine'], n: [1, 3], coin: [20, 150] },
  den: { pool: ['lockpick', 'smoke_pellet', 'viper_fang', 'nightveil', 'dark_salve'], n: [1, 3], coin: [80, 500] },
  temple: { pool: ['holy_water', 'potion_healing', 'pilgrim_vestments', 'bonebreaker'], n: [1, 2], coin: [20, 200] },
};

// What a pickpocket may lift instead of coin (one in five tries that succeed), by who they rob.
export const POCKETS = {
  adventurer: ['snakestone', 'rabbit_foot', 'archer_bracers', 'boots_striding', 'viper_fang'],
  mage: ['ember_core', 'storm_glass', 'spellward_amulet'],
  merchant: ['rabbit_foot', 'snakestone', 'gemstone'],
  priest: ['holy_water', 'snakestone'],
  mercenary: ['viper_fang', 'hunting_knife'],
  guildmaster: ['quicksilver_ring', 'spellward_amulet'],
  mayor: ['gemstone', 'spellward_amulet'],
};

// Whether a seal has broken, and why not: { open, hint }. rankIndex: sim/society.js rankIndex.
export function sealState(S, seal, rankIndex) {
  if (!seal) return { open: true };
  let open = true;
  if (seal.slain) open = (S.slain?.[seal.slain] || 0) > 0;
  else if (seal.rank) open = rankIndex(S.rank) >= rankIndex(seal.rank);
  else if (seal.day != null) open = dayOf(S.t) >= seal.day;
  else if (seal.flag) open = !!S.flags?.[seal.flag];
  return { open, hint: seal.hint };
}
