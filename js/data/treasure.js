// Where the gear of data/gear.js comes from, beyond the plain metal gear in every smithy:
//   - chests left out in the wild, JRPG fashion (WORLD_CHESTS): a few near the villages for a beginner, better ones
//     deep in the forest, the hills, the marsh and the Katze Plains. Some are locked (lockpicks or main strength);
//     some are sealed and only open once something has happened (a boss slain, a guild rank reached, a day of the
//     story passed), and say so when you try them.
//     (the other nations, the long roads and Trap Trick's places have chests of their own: data/landchests.js)
//   - the hoards of the dungeons and camps (CACHE_GEAR, added to game.js CHEST_LOOT)
//   - what the bosses and captains drop (monsters.js loot) and what a thief can lift from them in battle (steal)
//   - shops, which bring out their better pieces as your rank with the Adventurers' Guild rises (SHOP_RANKS)
//   - the forge, the anvil and the alchemy table (items.js RECIPES), and tempering at a smith (rpg/smithing.js)
//   - stealing: what is kept in the locked chests of smithies, manors and guild halls (BUILDING_LOOT), and what
//     some people carry in their pockets (POCKETS)
//   - story and guild rewards (sim/quests.js EXAMS and board jobs) and the arenas' prizes (rpg/arena.js)
// All of it, and where it lies, is this game's own invention.

import { dayOf } from '../sim/time.js';
import { OVERHAUL } from './overhaul.js';
import { NEW_RANK_STOCK, NEW_FINDS } from './newgear.js';
import { GUN_FINDS } from './guns.js';
import { CHEST_SETS } from './setplace.js';
import { CANON_SPELLS, CANON_MARTIAL, scrollable } from './canon_magic.js';
import { WILD_MORE } from './landchests.js';
import { RELIC_CHESTS, LEGEND_SHOPS, LEGEND_DROPS, LEGEND_DROP_B, LEGEND_DROP_C, legendOf } from './legends.js';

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
  // two of the lizardmen's four treasures (data/canon_gear.js). Their keepers in the story, the Razor Tail and Dragon
  // Tusk chiefs, are not in this game; that the treasures were hidden here, out of the Tomb's reach, is invented
  { id: 'tribe_hoard', x: 238, z: 118, label: 'Lizardmen\'s hidden hoard', always: ['white_dragon_bone', 'great_wine_pot'], coin: [300, 700], lock: 2 },
  { id: 'tomb_field', x: 305, z: 655, label: 'Grave-robber\'s chest', always: ['spellward_amulet', 'rime_shard', 'rime_shard'], coin: [300, 700], lock: 2 },
  { id: 'katze_edge', x: 761, z: 851, label: 'Patrol\'s lost chest', always: ['bonebreaker', 'pilgrim_vestments'], coin: [300, 800], lock: 1 },
  // late
  { id: 'katze_deep', x: 940, z: 965, label: 'Fog-bound chest', always: ['aegis_dawn', 'potion_greater'], coin: [1500, 3000], lock: 3, seal: { slain: 'elder_lich', hint: 'A death-ward holds it shut. The thing that set it rules the Sunken Crypt nearby.' } },
  { id: 'far_nw', x: 60, z: 80, label: 'Wind-scoured chest', always: ['windcaller', 'dragon_scale', 'dragon_scale'], coin: [1200, 2500], lock: 3 },
  { id: 'far_east', x: 990, z: 210, label: 'Mercenary paymaster\'s chest', always: ['quicksilver_ring', 'orichalcum_ingot'], coin: [2000, 4000], lock: 3, seal: { rank: 'orichalcum', hint: 'The Death Contract\'s mark: it opens only for an orichalcum plate or better.' } },
  // end
  { id: 'far_sw', x: 45, z: 975, label: 'Chest of the Thirteen', always: ['winged_boots', 'adamantite_ingot', 'sfeiz'], coin: [5000, 9000], lock: 3, seal: { day: 160, hint: 'Old wards hold it. They will not break while the Kingdom and Empire still march to the Katze Plains (day 160).' } },
  { id: 'black_reliquary', x: 925, z: 915, label: 'Black reliquary', always: ['sword_darkness', 'hyumilis', 'dragonheart_ring'], coin: [8000, 15000], lock: 3, seal: { slain: 'soul_eater', hint: 'Chains of bone bind it. A Soul Eater, the three-headed bone beast that hunts the Katze Plains, holds the other end.' } },
  // more of them, between those (data/landchests.js, with the chests of the other lands)
  ...WILD_MORE,
  // the World Item that took Shalltear's mind (data/canon_gear.js). That the Black Scripture lost it here, and the seal, are invented
  { id: 'scripture_casket', x: 470, z: 985, label: 'Theocracy reliquary casket', always: ['downfall_castle'], coin: [0, 0], lock: 3, seal: { slain: 'marionette_abbess', hint: 'Silver chains and the Six Gods\' seals, and the strings of something wooden that sits on the lid and will not get off. The Marionette Abbess was left to watch it; it opens once she is beaten.' } },
  // the World Items in data/canon_items.js. The story does not say where any of these are: the places and seals are invented
  { id: 'tob_heartwood', x: 560, z: 180, label: 'Root-bound chest', always: ['seeds_world_tree'], coin: [0, 0], lock: 3, seal: { slain: 'heartwood_warden', hint: 'The roots of an old tree have grown round it and will not let go. A warden of living wood tends them; they part only once it falls.' } },
  // World Savior: its coffer's three chains and the warden under it are a story of their own (sim/savior.js): touch the
  // coffer to find them; it opens only once all three holders and the Chain-Warden (all level 90, as are their escorts) are beaten
  { id: 'katze_coffer', x: 860, z: 960, label: 'Bone-chained coffer', always: ['world_savior'], coin: [0, 0], lock: 3, seal: { flag: 'savior.free', hint: 'Three chains of bone hold it shut, running out into the fog. Whatever holds their far ends has not let go.' } },
  { id: 'serpent_cairn', x: 300, z: 80, label: 'Serpent-carved casket', always: ['ouroboros'], coin: [0, 0], lock: 3, seal: { slain: 'endless_coil', hint: 'A carved serpent eats its own tail around the lid, and a real one, of bone, lies coiled round the cairn. It opens once the Coil Without End is ended.' } },
  { id: 'mandala_shrine', x: 930, z: 520, label: 'Two-faced shrine chest', always: ['two_worlds_mandala'], coin: [0, 0], lock: 3, seal: { slain: 'echo_sage', hint: 'Two painted circles, one inside the other, cover the lid, and a robed figure sits inside them wearing your face. It opens once the Echo-Sage is beaten.' } },
  // this game's own World weapons, one to a weapon type, each in a sealed reliquary behind a level-90 guardian (data/legends.js)
  ...RELIC_CHESTS,
];
if (OVERHAUL) for (const c of WORLD_CHESTS) if (CHEST_SETS[c.id]) c.always.push(CHEST_SETS[c.id]); // a piece of an armour set (data/setplace.js)

// Extra things in the dungeon and camp hoards (game.js CHEST_LOOT): always, and added to the random pool.
export const CACHE_GEAR = {
  goblin_cache: { always: ['hunting_knife'], pool: ['rabbit_foot', 'buckler', 'ember_core'] },
  bandit_cache: { always: [], pool: ['viper_fang', 'brigandine', 'kite_shield', 'archer_bracers', 'songbird_brooch', 'tavern_fiddle'] },
  brain_chest: { always: ['scout_leathers'], pool: ['moonshadow_katana', 'boots_striding'] },
  mine_cache: { always: ['rime_shard'], pool: ['ogre_gauntlets', 'storm_glass', 'steel_sallet', 'spiked_shield'] },
  crypt_hoard: { always: ['sage_robe'], pool: ['bonebreaker', 'staff_winter', 'spellward_amulet', 'trollblood_ring', 'moonwell_amulet', 'cittern_wayfarer'] },
};

// What a monster can drop, added to its loot ([item, chance, min, max]), and what a thief can lift from it in
// battle (steal: one item, once a battle).
export const BOSS_GEAR = {
  bandit: { loot: [['hunting_knife', 0.08, 1, 1], ['cutpurse_knife', 0.05, 1, 1]], steal: 'hunting_knife' },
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
  elder_lich: { loot: [['sage_robe', 0.4, 1, 1], ['staff_winter', 0.25, 1, 1], ['moonwell_amulet', 0.15, 1, 1]], steal: 'spellward_amulet' },
  clementine: { loot: [['quicksilver_ring', 0.5, 1, 1]], steal: 'nightveil' },
  brain: { loot: [['moonshadow_katana', 0.5, 1, 1]], steal: 'scout_leathers' },
  death_knight: { loot: [['flamberge', 0.25, 1, 1]], steal: 'spiked_shield' },
  skeletal_dragon: { steal: 'dragon_scale' }, // only ever raised by a necromancer, and summoned things leave nothing behind
  soul_eater: { loot: [['bloodthirst', 0.3, 1, 1]] },
  vampire_bride: { loot: [['bloodthirst', 0.1, 1, 1], ['velvet_masque', 0.12, 1, 1]], steal: 'nightveil' },
  eight_edge: { loot: [['nightveil', 0.4, 1, 1], ['nightshade_stiletto', 0.2, 1, 1]], steal: 'quicksilver_ring' },
};
if (OVERHAUL) for (const [mid, [id, p]] of [...Object.entries(NEW_FINDS), ...Object.entries(GUN_FINDS)]) ((BOSS_GEAR[mid] ||= {}).loot ||= []).push([id, p, 1, 1]); // (data/newgear.js)
// This game's own Legends (data/legends.js): the strongest monsters that come back now and then drop a tier-B Legend,
// and rarely the same type's tier C (the guardian of that type's World weapon carries the C for certain).
for (const [mid, kinds] of Object.entries(LEGEND_DROPS)) {
  const g = (BOSS_GEAR[mid] ||= {});
  g.loot = [...(g.loot || []), ...kinds.flatMap((k) => [[legendOf(k, 'B'), LEGEND_DROP_B, 1, 1], [legendOf(k, 'C'), LEGEND_DROP_C, 1, 1]])];
}
// Gazef Stronoff carries the Kingdom's treasures only from the muster for the Katze Plains (day 150): at Carne the
// nobles had kept them from him (as in the story, volume 1). Beaten while he has them on, he leaves them to you.
export const GAZEF_TREASURES = { from: 150, items: ['guardian_armor', 'gauntlets_endurance', 'razor_edge', 'amulet_immortality'] };

// ------------------------------------------------------------------ the story's equipment (data/canon_gear.js)
// What the story's people carry into every fight you can have with them: a thief can lift one piece, and the rest
// drop when they fall. Each piece is unique: once one is yours, its holder fights on without it. Only people you
// can really fight are here (Khajit and Nigun never are, so the Orb of Death is with Ainz, who took it after
// Khajit's end in the story, and the Sealing Crystal is on the black market).
export const CANON_HOLDERS = {
  gazef: ['rigrits_ring'],
  clementine: ['crown_wisdom'],
  shalltear: ['spuit_lance', 'shalltear_plate', 'eighth_floor_item'],
  albedo: ['hermes_trismegistus', 'bardiche_3f', 'ginnungagap', 'ring_aog'],
  ainz: ['staff_aog', 'houyi_bow', 'amaterasu_tsukuyomi', 'shooting_star', 'mask_envy', 'avarice_generosity', 'orb_of_death'],
  horror: ['longinus'], // invented: nobody in the story is said to hold Longinus
  // the other Floor Guardians: only what GUARDIAN_ARMS puts in their hands
  aura: ['depiction_nature_society'], mare: ['avarice_generosity'], cocytus: ['billion_blades'], demiurge: ['hygieia_chalice'],
};
// The guild's World Items in its Floor Guardians' hands (#409). As in the story, once Shalltear's mind has been taken by
// a World Item, Ainz arms his Guardians with the guild's own, so that no other can touch them. From the story: Aura has
// Depiction of Nature and Society; Mare has Avarice and Generosity; Shalltear has one that was Aureole Omega's, which it
// never names; Cocytus and Demiurge have Hygieia's Chalice and Billion Blades between them, and it never says which has
// which: that Cocytus has the blades and Demiurge the cup is this game's. Before that day they are where they were kept,
// and Avarice and Generosity is with Ainz (rpg/nazarick.js holdsNow says who has what today).
export const GUARDIAN_ARMS = { aura: 'depiction_nature_society', mare: 'avarice_generosity', shalltear: 'eighth_floor_item', cocytus: 'billion_blades', demiurge: 'hygieia_chalice' };
// People in the world (sim/npcs.js ids) who carry a piece: lifted from their pocket, or dropped when they are beaten.
// (Gazef is not here: nobody can pick a hero's pocket, and he carries Rigrit's Ring into every fight as it is.)
export const CANON_POCKETS = {
  zaryusu: ['frost_pain'],
  momon: ['jarngreipr', 'haste_boots', 'black_belt', 'crown_mental_barriers', 'momon_greatsword'],
  // Blue Rose, in the royal capital (sim/cityfolk.js addCapitalCanon; they fight as sim/teamup.js BUILDS)
  lakyus: ['kilineiram'],
  gagaran: ['fel_iron', 'gaze_bane'],
};
// The Treasury of Nazarick, where the guild keeps its YGGDRASIL gear. Once you are its Honoured Servant, every 100
// favour more earns one of these from the Sorcerer King's hand, in this order (the gifts are invented: in the story
// nobody outside the Tomb is given these). Cocytus's two blades are here, not on him: Takemikazuchi MK 8 did lie in the
// Treasury until Ainz took it out.
export const TREASURY_GIFTS = ['ghillie_cloak', 'sure_hit_glasses', 'gold_acorn', 'silver_acorn', 'necroplasmic_mantle', 'nemean_lion', 'black_widow_clothes',
  'christmas_costume', 'beach_swimsuit', 'cz_scarf', 'jarngreipr', 'haste_boots', 'black_belt', 'crown_mental_barriers', 'earth_recover', 'susanoo', 'shadow_yggdrasil',
  'takemikazuchi_mk8', 'god_slaying_blade', 'mask_envy',
  // data/canon_items.js (the Caloric Stone is not a gift: it is a World Item, under the black silk with the rest: UNDER_SILK)
  'mirror_remote_viewing'];
// Which of the guild's World Items lies under the black silk on which pedestal of the Treasury's Mausoleum
// (world/deep.js PEDESTALS index: two to a row, west then east). The story names Hygieia's Chalice and Billion Blades
// among the guild's World Items and keeps others in the Treasury without naming them; which pedestal each is on, and
// the four it does not name (Tezcatlipoca's Mirror, Kairos' Hourglass, Sisyphus' Crown, Daedalus' Map here), are this
// game's. game/floor.js stages the taking; the item cards (ui.js gearSources) say so.
// Every one of them is behind a level-90 fight (the owner's rule: every World Item behind a boss that strong): the
// Avatara (game/floor.js). The Caloric Stone is the story's; that it lies here, on pedestal 3, is this game's.
// The first pedestal's has no silk over it: its name is on the plate. (Three of the ten are the Guardians' in the end:
// GUARDIAN_ARMS.)
export const UNDER_GLASS = { 0: 'depiction_nature_society' };
export const UNDER_SILK = { 3: 'caloric_stone', 4: 'hygieia_chalice', 5: 'billion_blades', 6: 'silk_mirror', 7: 'silk_hourglass', 8: 'silk_crown', 9: 'silk_map' };
// For sale behind the brothel in the capital (rpg/travel.js BLACKMARKET), one only: a Theocracy sealing crystal like
// the one Nigun broke at Carne. There is no fight with Nigun in this game; how the Eight Fingers came by it is
// invented. (Blue Rose's gear was sold here too while Lakyus and Gagaran were not in the game; they carry it now.)
export const BLACKMARKET_CANON = ['sealing_crystal'];

// Shops bring out their better pieces for adventurers of higher rank (guild rank ids, sim/society.js RANKS).
export const SHOP_RANKS = {
  general: [['copper', ['gambeson', 'fur_hat', 'buckler', 'rabbit_foot', 'hunting_knife', 'ash_quarterstaff', 'cutpurse_knife']], ['iron', ['wolfskin_cloak', 'snakestone']]],
  village: [['copper', ['gambeson', 'buckler', 'ash_quarterstaff', 'fur_hat']]],
  smith: [['iron', ['kite_shield', 'steel_sallet', 'spiked_knuckles', 'parrying_dagger', 'braided_bullwhip']], ['silver', ['brigandine', 'spiked_shield', 'ember_blade']], ['gold', ['rimebite_axe', 'tiger_claws', 'barbed_lash']], ['platinum', ['thunderhead_spear', 'bonebreaker', 'carrion_hook']], ['mithril', ['blightbarb_spear', 'chain_whip']], ['adamantite', ['dragonsinew_whip']]],
  armor: [['iron', ['brigandine', 'archer_bracers', 'hunter_recurve', 'battle_dress']], ['silver', ['scout_leathers', 'ranger_cloak', 'war_dress']], ['gold', ['lion_helm', 'elven_longbow']], ['platinum', ['thornvine_whip', 'mithril_dress']], ['mithril', ['dragonscale_mail']], ['orichalcum', ['orichalcum_war_dress']]],
  magic: [['iron', ['ember_core', 'wellspring_ring']], ['silver', ['wand_sparks', 'storm_glass', 'spellweave_dress']], ['gold', ['sage_robe', 'spellward_amulet', 'staff_winter']], ['platinum', ['moonlace_gown']], ['mithril', ['archmage_robe', 'dragon_scale', 'moonwell_amulet']], ['orichalcum', ['archmage_staff', 'sage_diadem', 'starlight_gown']], ['adamantite', ['staff_sage']]],
  temple: [['iron', ['temple_dress']], ['silver', ['pilgrim_vestments', 'bonebreaker']], ['mithril', ['saint_vestments']]],
  // the clothier dresses a Bard for the stage (data/gear.js), as well as for the road
  cloth: [['copper', ['minstrel_doublet', 'motley_cloak', 'dancers_dress']], ['iron', ['wolfskin_cloak', 'ranger_cloak', 'kid_gloves', 'slashed_silks', 'ball_gown']], ['silver', ['troupe_coat', 'dancing_shoes', 'spidersilk_dress']],
    ['gold', ['feather_cloak', 'plumed_hat']], ['platinum', ['court_livery']], ['mithril', ['virtuoso_gloves', 'stage_boots', 'peacock_mantle']]],
  // the Golden Pavilion in E-Rantel keeps a musicians' gallery, and sells instruments and a Bard's finery to
  // adventurers its guild rank vouches for; the general store has a plain lute, pipes and a tambourine
  inn_fine: [['copper', ['lute', 'shepherd_pipes', 'tambourine', 'minstrel_doublet', 'troubadour_ring', 'dancers_dress']], ['iron', ['feathered_cap', 'songbird_brooch', 'tavern_fiddle', 'lyre']],
    ['silver', ['lute_fine', 'silver_flute']], ['gold', ['troupe_coat', 'cittern_wayfarer', 'tabor', 'chorus_locket']], ['platinum', ['performers_cape', 'travelling_harp', 'muse_pendant']],
    ['mithril', ['velvet_masque', 'lute_moonwood', 'windsinger_flute', 'tuning_charm']], ['orichalcum', ['maestro_regalia', 'thunderskin_drum', 'starstrung_harp', 'virtuoso_signet']], ['adamantite', ['swansong_lute', 'golden_voice_circlet']]],
  fence: [['copper', ['viper_fang', 'scout_kunai']], ['silver', ['nightveil', 'boots_striding', 'shadowpetal_star']], ['gold', ['gravethorn_dirk', 'serpent_kunai']],
    ['platinum', ['moonsilver_kris', 'windmill_shuriken']], ['mithril', ['nightshade_stiletto', 'black_lotus_kunai']], ['adamantite', ['kingsbane_dirk', 'eclipse_star']]],
  // the Bareares' purple potion once you are known (data/canon_items.js); the red one when Nfirea has finally made it
  alchemy: [['gold', ['potion_purple']], ['adamantite', ['potion_red']]],
};
// and the tier-A Legends of this game's own, for the guild's best (data/legends.js LEGEND_SHOPS)
for (const [shop, rank, ids] of LEGEND_SHOPS) (SHOP_RANKS[shop] ||= []).push([rank, ids]);
if (OVERHAUL) for (const [shop, rank, ids] of NEW_RANK_STOCK) (SHOP_RANKS[shop] ||= []).push([rank, ids]); // named weapons of the new kinds (data/newgear.js)

// The story's spellbooks, scrolls and martial-arts manuals (data/canon_magic.js, items.js). Too many to lay out at
// once, so a shop shows a dozen of what your guild rank opens to you, a different dozen each week; everything comes
// round in time. The Magician Guild has the 0th to 5th tiers (beyond that, the story says, is the stuff of legend
// among humans); the Armoury has the martial arts; the Tomb's buyer has the great magic (rpg/nazarick.js).
const tomesOf = (lo, hi) => Object.entries(CANON_SPELLS).filter(([, a]) => a.tier >= lo && a.tier <= hi).map(([id]) => 'tome_' + id);
const scrollsOf = (lo, hi) => Object.entries(CANON_SPELLS).filter(([, a]) => a.tier >= lo && a.tier <= hi && scrollable(a)).map(([id]) => 'scroll_' + id);
const manuals = (...ids) => ids.filter((id) => CANON_MARTIAL[id]).map((id) => 'manual_' + id);
export const SPELL_STOCK = {
  magic: [['copper', [...tomesOf(0, 1), ...scrollsOf(1, 1)]], ['iron', [...tomesOf(2, 2), ...scrollsOf(2, 2)]], ['silver', [...tomesOf(3, 3), ...scrollsOf(3, 3)]], ['gold', tomesOf(4, 4)], ['platinum', tomesOf(5, 5)]],
  armor: [['copper', manuals('slash', 'possibility_sense')], ['iron', manuals('reinforce_hide', 'iron_skin', 'greater_evasion')], ['silver', manuals('heavy_fortress', 'mental_enhancement', 'instant_counter')], ['gold', manuals('greater_ability_boost', 'divine_skill_single_flash', 'stride_of_wind')]],
};
// The Tomb's library: [Nazarick rank needed, lowest tier, highest tier] (rank 4 opens the 10th tier and super-tier).
export const NAZ_BOOKS = [[1, 4, 5], [2, 6, 7], [3, 8, 9], [4, 10, 11]];
export const nazBookList = (rank) => NAZ_BOOKS.filter(([r]) => rank >= r).flatMap(([, lo, hi]) => [...tomesOf(lo, hi), ...scrollsOf(lo, hi)]);
// n of the list, the same all week and different the next (a shuffle seeded by the week).
export function weekly(list, n, day, salt = 0) {
  if (list.length <= n) return list;
  const wk = Math.floor(day / 7) + salt * 101;
  const keyed = list.map((id, i) => [((i + 1) * 2654435761 ^ (wk + 1) * 40503) >>> 0, id]);
  keyed.sort((a, b) => (a[0] % 9973) - (b[0] % 9973) || a[0] - b[0]);
  return keyed.slice(0, n).map(([, id]) => id);
}
export function spellStock(shopId, rankIdx, rankIndex, day) {
  const open = (SPELL_STOCK[shopId] || []).filter(([rk]) => rankIdx >= rankIndex(rk)).flatMap(([, ids]) => ids);
  return weekly(open, 12, day, shopId.length);
}

// Locked chests in these kinds of building hold some of the trade's gear: what a burglar finds.
export const BUILDING_LOOT = {
  smithy: { pool: ['iron_ingot', 'steel_ingot', 'kite_shield', 'steel_sallet', 'brigandine', 'ember_blade', 'spiked_knuckles'], n: [1, 3], coin: [30, 200] },
  magic: { pool: ['mana_potion', 'scroll_magic_arrow', 'ember_core', 'storm_glass', 'wand_sparks', 'spellward_amulet', 'wellspring_ring'], n: [1, 3], coin: [50, 300] },
  manor: { pool: ['gemstone', 'potion_healing', 'quicksilver_ring', 'spellward_amulet', 'snakestone', 'silk_finery', 'ball_gown', 'dancers_dress', 'feathered_cap', 'lute_fine', 'slashed_silks', 'silver_flute'], n: [1, 3], coin: [200, 900] },
  guild: { pool: ['potion_healing', 'archer_bracers', 'boots_striding', 'snakestone', 'rabbit_foot'], n: [1, 3], coin: [50, 400] },
  barracks: { pool: ['rations', 'gambeson', 'steel_sallet', 'kite_shield', 'brigandine'], n: [1, 3], coin: [20, 150] },
  den: { pool: ['lockpick', 'smoke_pellet', 'viper_fang', 'gravethorn_dirk', 'nightveil', 'dark_salve', 'cutpurse_knife', 'scout_kunai', 'shadowpetal_star'], n: [1, 3], coin: [80, 500] },
  temple: { pool: ['holy_water', 'potion_healing', 'pilgrim_vestments', 'bonebreaker'], n: [1, 2], coin: [20, 200] },
};

// What a pickpocket may lift instead of coin (one in five tries that succeed), by who they rob.
export const POCKETS = {
  adventurer: ['snakestone', 'rabbit_foot', 'archer_bracers', 'boots_striding', 'viper_fang'],
  mage: ['ember_core', 'storm_glass', 'spellward_amulet', 'wellspring_ring'],
  merchant: ['rabbit_foot', 'snakestone', 'gemstone'],
  priest: ['holy_water', 'snakestone'],
  mercenary: ['viper_fang', 'hunting_knife', 'cutpurse_knife'],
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
