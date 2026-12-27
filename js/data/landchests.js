// More chests left lying about (the owner's: "sprinkle more treasure chests around the world, even in other nations and
// areas"): more of them across the borderlands (WILD_MORE, joined onto data/treasure.js WORLD_CHESTS), and chests of
// their own in every other land you can walk (LAND_CHESTS): the seven cities and the north of the Holy Kingdom, the long
// roads that lead there, and Trap Trick's places. Not in the Tomb or in Feo Berkana, where you are somebody's guest and
// nothing is yours to take, and not on your own land, which holds only what you put there.
//
// WILD_MORE rows are WORLD_CHESTS rows (data/treasure.js). A LAND_CHESTS row adds y: the block it stands in, on that
// land's own map. The places were picked from cells you can walk to and past (tests/land_chests.test.mjs walks to every
// one); world/world.js sets them out as the land's chunks are made. What they hold, and where, is this game's own.
export const WILD_MORE = [
  // beginner: near Carne, Hollin and the Waystation
  { id: 'carne_south', x: 534, z: 534, label: 'Woodsman\'s chest', always: ['woodaxe', 'leather_cap', 'rations', 'potion_minor'], coin: [15, 60] },
  { id: 'meadow_knoll', x: 425, z: 450, label: 'Shepherd\'s chest', always: ['wolfskin_cloak', 'antidote'], coin: [10, 40] },
  { id: 'hollin_wood', x: 333, z: 342, label: 'Chest under two trees', always: ['boar_javelin', 'enfine_herb'], coin: [15, 50] },
  { id: 'hollin_far', x: 273, z: 377, label: 'Trapper\'s chest', always: ['leather_gloves', 'braided_bullwhip'], coin: [20, 70] },
  { id: 'way_bend', x: 607, z: 517, label: 'Pedlar\'s lost box', always: ['songbird_brooch', 'spices', 'fine_silk'], coin: [40, 120] },
  { id: 'way_south', x: 642, z: 602, label: 'Coachman\'s chest', always: ['riding_habit', 'coach_guards_repeater'], coin: [60, 160], lock: 1 },
  // early: a morning's ride from a town
  { id: 'proving_wood', x: 528, z: 662, label: 'Hopeful\'s chest', always: ['proving_gladius', 'pit_wraps'], coin: [50, 140] },
  { id: 'erantel_north', x: 762, z: 577, label: 'Tollman\'s strongbox', always: ['spiked_shield', 'set_knight1_head'], coin: [120, 320], lock: 1 },
  { id: 'south_fields', x: 685, z: 866, label: 'Chest in the long grass', always: ['haycutter', 'deerstalker'], coin: [80, 200], lock: 1 },
  { id: 'west_downs', x: 310, z: 557, label: 'Traveller\'s chest', always: ['pilgrims_scepter', 'holy_water', 'holy_water'], coin: [60, 160] },
  { id: 'old_ford', x: 411, z: 555, label: 'Half-buried chest', always: ['second_opinion', 'smoke_pellet', 'smoke_pellet'], coin: [90, 220], lock: 1 },
  // mid
  { id: 'cave_road', x: 922, z: 348, label: 'Mercenary\'s chest', always: ['gravethorn_dirk', 'set_thief1_head'], coin: [200, 480], lock: 2 },
  { id: 'elder_glade', x: 361, z: 95, label: 'Moss-grown chest', always: ['elven_longbow', 'great_tree_leaf', 'great_tree_leaf'], coin: [150, 420], lock: 1 },
  { id: 'red_eye_snow', x: 170, z: 37, label: 'Chest frozen shut', always: ['staff_winter', 'rime_shard', 'rime_shard'], coin: [220, 520], lock: 2 },
  { id: 'fang_marsh', x: 121, z: 291, label: 'Mud-sunk chest', always: ['barbed_lash', 'snakestone'], coin: [160, 420] },
  { id: 'goblin_east', x: 764, z: 181, label: 'Raiders\' chest', always: ['thunderhead_spear', 'set_warlord1_body'], coin: [220, 520], lock: 2 },
  { id: 'tomb_moor', x: 183, z: 543, label: 'Chest on the moor', always: ['staff_deathcult', 'unholy_water', 'dark_salve'], coin: [180, 460], lock: 1 },
  { id: 'katze_road', x: 917, z: 766, label: 'Sutler\'s chest', always: ['set_warrior2_hands', 'potion_healing', 'potion_healing'], coin: [320, 760], lock: 2 },
  // late: the corners of the map
  { id: 'far_nook', x: 950, z: 78, label: 'Rime-crusted chest', always: ['moonlace_gown', 'storm_glass', 'scroll_iceball'], coin: [900, 1800], lock: 3 },
  { id: 'west_edge', x: 49, z: 885, label: 'Sea-coal chest', always: ['crowfield_scythe', 'seal_choice'], coin: [900, 1900], lock: 2 },
  { id: 'south_edge', x: 297, z: 995, label: 'Exile\'s chest', always: ['foxfire_orb', 'tome_haste'], coin: [1000, 2200], lock: 3 },
  { id: 'far_west', x: 98, z: 517, label: 'Chest nobody came back for', always: ['moonsilver_kris', 'set_samurai2_head', 'potion_greater'], coin: [1100, 2400], lock: 2 },
];

// Each land's name as a sentence has it ("in …"), for the Journal, the item window and the hints
export const LAND_IN = {
  arwintar: 'Arwintar', capital: 'Re-Estize', theocracy: 'the Holy City', argland: 'the Council City', dwarves: 'Feo Jera', holy: 'Elmsport', holy_north: 'the north of the Holy Kingdom',
  road_capital: 'the West Road to Re-Estize', road_holy: 'the West Road to the Holy Kingdom', road_arwintar: 'the East Road to Arwintar', road_argland: 'the East Road to the Council State', road_theocracy: 'the South Road to the Theocracy', road_dwarves: 'the mountain trail to Feo Jera',
  tt_town: 'Thistlewick', tt_farm: 'Reiner\'s farm', tt_academy: 'the Mage Academy', tt_garden: 'the Wonder Garden',
};

export const LAND_CHESTS = {
  arwintar: [
    { id: 'arw_artisans', x: 102, y: 27, z: 178, label: 'Toolmaker\'s chest', always: ['quarrymans_maul', 'steel_ingot', 'steel_ingot'], coin: [150, 400], lock: 1 },
    { id: 'arw_old_town', x: 70, y: 27, z: 72, label: 'Chest behind the old wall', always: ['glassblowers_eye', 'glassware'], coin: [120, 360] },
    { id: 'arw_garden', x: 187, y: 27, z: 178, label: 'Gardener\'s lockbox', always: ['set_druid2_head', 'enfine_herb', 'enfine_herb'], coin: [300, 800], lock: 2 },
    { id: 'arw_arena', x: 183, y: 27, z: 108, label: 'Gladiator\'s kit chest', always: ['retiarius_trident', 'victors_wreath'], coin: [400, 900], lock: 2 },
    { id: 'arw_academy', x: 150, y: 27, z: 179, label: 'Student\'s forgotten trunk', always: ['students_crib', 'tome_electrosphere'], coin: [80, 240], lock: 1 },
    { id: 'arw_palace', x: 163, y: 27, z: 56, label: 'Courier\'s dispatch chest', always: ['imperial_gladius', 'plumed_hat'], coin: [900, 1800], lock: 3 },
    { id: 'arw_hills', x: 213, y: 28, z: 215, label: 'Highwayman\'s chest', always: ['six_of_clubs', 'set_thief2_body'], coin: [600, 1400], lock: 2 },
    { id: 'arw_corner', x: 33, y: 29, z: 38, label: 'Rain-stained chest', always: ['flamberge', 'potion_greater'], coin: [500, 1200], lock: 2 },
  ],
  capital: [
    { id: 'cap_wall', x: 30, y: 25, z: 164, label: 'Chest under the wall', always: ['cloak_shadow', 'lockpick', 'lockpick', 'lockpick'], coin: [80, 260], lock: 1 },
    { id: 'cap_temple', x: 63, y: 25, z: 146, label: 'Pilgrim\'s chest', always: ['holy_mace', 'holy_water', 'potion_healing'], coin: [100, 280] },
    { id: 'cap_lists', x: 116, y: 25, z: 166, label: 'Chest behind the Royal Lists', always: ['parrying_dagger', 'smoke_pellet'], coin: [120, 340], lock: 1 },
    { id: 'cap_slums', x: 75, y: 25, z: 210, label: 'Smugglers\' chest', always: ['travelling_harp', 'spices', 'fine_silk'], coin: [300, 800], lock: 2 },
    { id: 'cap_mud', x: 127, y: 25, z: 220, label: 'Mud-caked chest', always: ['carrion_hook', 'dark_salve'], coin: [200, 520] },
    { id: 'cap_nobles', x: 212, y: 25, z: 93, label: 'Servant\'s hidden chest', always: ['court_livery', 'velvet_masque'], coin: [800, 1700], lock: 3 },
    { id: 'cap_deserter', x: 47, y: 24, z: 33, label: 'Deserter\'s chest', always: ['kings_champion_sword', 'set_swordsman2_hands'], coin: [400, 1000], lock: 2 },
    { id: 'cap_poacher', x: 201, y: 26, z: 224, label: 'Poacher\'s chest', always: ['far_side', 'set_ranger2_head'], coin: [300, 780], lock: 2 },
  ],
  theocracy: [
    { id: 'the_novice', x: 84, y: 27, z: 199, label: 'Novice\'s chest', always: ['temple_dress', 'holy_water', 'holy_water'], coin: [120, 320], lock: 1 },
    { id: 'the_pilgrims', x: 73, y: 27, z: 97, label: 'Pilgrim\'s travelling chest', always: ['moonwell_amulet', 'bread'], coin: [200, 500], lock: 1 },
    { id: 'the_merchant', x: 178, y: 27, z: 98, label: 'Bankrupt merchant\'s chest', always: ['gemstone', 'gemstone', 'chorus_locket'], coin: [900, 2000], lock: 3 },
    { id: 'the_garden', x: 114, y: 27, z: 204, label: 'Chest in the garden wall', always: ['sunwheel', 'potion_greater'], coin: [400, 900], lock: 2 },
    { id: 'the_exile', x: 48, y: 27, z: 78, label: 'Heretic\'s chest', always: ['last_rites', 'tome_fear'], coin: [300, 800], lock: 2 },
    { id: 'the_field', x: 173, y: 27, z: 184, label: 'Field chaplain\'s chest', always: ['saint_vestments', 'scroll_holy_ray'], coin: [500, 1200], lock: 2 },
    { id: 'the_patrol', x: 31, y: 27, z: 164, label: 'Lost patrol\'s chest', always: ['set_cleric3_body', 'scroll_summon_angel_4'], coin: [1200, 2600], lock: 3 },
  ],
  argland: [
    { id: 'arg_market', x: 111, y: 25, z: 132, label: 'Beastfolk trader\'s chest', always: ['tiger_claws', 'wolf_pelt', 'troll_hide'], coin: [200, 560], lock: 1 },
    { id: 'arg_north', x: 77, y: 25, z: 37, label: 'Feather-lined chest', always: ['windsinger_flute', 'feathered_cap'], coin: [300, 800], lock: 1 },
    { id: 'arg_east', x: 187, y: 25, z: 152, label: 'Scale-marked chest', always: ['dragontooth_halberd', 'dragon_scale'], coin: [900, 2000], lock: 3 },
    { id: 'arg_bridge', x: 132, y: 25, z: 160, label: 'Ferryman\'s chest', always: ['thornvine_whip', 'salt'], coin: [400, 1000], lock: 2 },
    { id: 'arg_wall', x: 187, y: 25, z: 56, label: 'Chest by the east wall', always: ['set_martial3_hands', 'potion_greater'], coin: [500, 1200], lock: 2 },
    { id: 'arg_south', x: 136, y: 25, z: 187, label: 'Gravel-buried chest', always: ['rattlebone', 'bone_dust', 'bone_dust'], coin: [400, 900] },
    { id: 'arg_woods', x: 43, y: 25, z: 28, label: 'Hunter-clan\'s chest', always: ['black_lotus_kunai', 'set_ranger3_body'], coin: [1000, 2200], lock: 3 },
  ],
  dwarves: [
    { id: 'dwf_farm', x: 174, y: 41, z: 115, label: 'Mushroom farmer\'s chest', always: ['dwarf_ale', 'dwarf_ale', 'mushroom', 'leechbook'], coin: [100, 320] },
    { id: 'dwf_south', x: 147, y: 41, z: 134, label: 'Stonecutter\'s chest', always: ['door_knocker', 'mithril_ore', 'mithril_ore'], coin: [300, 800], lock: 1 },
    { id: 'dwf_north', x: 172, y: 41, z: 33, label: 'Tunnel guard\'s chest', always: ['pocket_mortar', 'thunder_jug'], coin: [400, 900], lock: 2 },
    { id: 'dwf_halls', x: 217, y: 41, z: 66, label: 'Rune-locked chest', always: ['set_engineer3_hands', 'mithril_ingot', 'mithril_ingot'], coin: [1000, 2200], lock: 3 },
    { id: 'dwf_rift', x: 66, y: 11, z: 34, label: 'Chest at the bottom of the Great Rift', always: ['nightwatch', 'orichalcum_ingot', 'gemstone'], coin: [1600, 3200], lock: 3 },
    { id: 'dwf_slope', x: 82, y: 74, z: 133, label: 'Avalanche-battered chest', always: ['slow_winter', 'rime_shard'], coin: [500, 1200], lock: 2 },
    { id: 'dwf_peak', x: 28, y: 68, z: 37, label: 'Climber\'s last chest', always: ['patched_relic', 'wolfskin_cloak', 'potion_greater'], coin: [400, 1000], lock: 1 },
  ],
  holy: [
    { id: 'elm_quay', x: 58, y: 27, z: 145, label: 'Sailor\'s sea-chest', always: ['whalers_barb', 'ale', 'salt'], coin: [150, 420], lock: 1 },
    { id: 'elm_light', x: 24, y: 27, z: 144, label: 'Lighthouse keeper\'s chest', always: ['starlight_gown', 'lantern'], coin: [500, 1200], lock: 2 },
    { id: 'elm_chapel', x: 89, y: 27, z: 51, label: 'Bell-ringer\'s chest', always: ['gravetender', 'holy_water'], coin: [300, 780], lock: 2 },
    { id: 'elm_sailors', x: 86, y: 27, z: 145, label: 'Press-ganged man\'s chest', always: ['thunderskin_drum', 'rations'], coin: [120, 360] },
    { id: 'elm_hill', x: 124, y: 27, z: 47, label: 'Squire\'s chest', always: ['set_knight2_body', 'potion_healing'], coin: [400, 900], lock: 2 },
    { id: 'elm_beach', x: 157, y: 27, z: 151, label: 'Chest the tide left', always: ['bottled_squall', 'gemstone'], coin: [600, 1500], lock: 2 },
    { id: 'elm_cliff', x: 61, y: 27, z: 44, label: 'Wrecker\'s chest', always: ['last_word', 'silk'], coin: [700, 1700], lock: 3 },
  ],
  holy_north: [
    { id: 'hno_varrow', x: 64, y: 25, z: 109, label: 'Chest left on the road out of Varrow', always: ['potion_healing', 'potion_healing', 'fur_hat'], coin: [60, 200] },
    { id: 'hno_meadow', x: 94, y: 25, z: 19, label: 'Refugee\'s chest', always: ['spellweave_dress', 'bread', 'rations'], coin: [120, 360] },
    { id: 'hno_west', x: 74, y: 25, z: 72, label: 'Deserted picket\'s chest', always: ['held_breath', 'set_ranger3_head'], coin: [600, 1500], lock: 2 },
    { id: 'hno_wall', x: 183, y: 25, z: 213, label: 'Wall guard\'s chest', always: ['kingsbane_dirk', 'set_lancer3_hands'], coin: [700, 1700], lock: 2 },
    { id: 'hno_abelion', x: 193, y: 25, z: 65, label: 'Demihuman raiders\' chest', always: ['dragonsinew_whip', 'ogre_tusk', 'ogre_tusk'], coin: [1200, 2600], lock: 3 },
    { id: 'hno_shade', x: 188, y: 25, z: 121, label: 'Chest in the Wall\'s shadow', always: ['blightbarb_spear', 'potion_greater'], coin: [900, 2000], lock: 2 },
    { id: 'hno_south', x: 123, y: 23, z: 198, label: 'Paymaster\'s chest', always: ['orichalcum_ingot', 'set_warlord3_head'], coin: [2000, 4000], lock: 3 },
  ],
  // ------------------------------------------------------------------ the long roads (world/longroad.js)
  road_capital: [
    { id: 'rwc_tower', x: 73, y: 28, z: 28, label: 'Watchman\'s chest', always: ['tourney_shield', 'smoke_pellet', 'potion_healing'], coin: [200, 520], lock: 1 },
    { id: 'rwc_shrine', x: 241, y: 28, z: 39, label: 'Shrine-keeper\'s chest', always: ['staff_magus', 'holy_water'], coin: [120, 340] },
    { id: 'rwc_bridge', x: 180, y: 26, z: 25, label: 'Chest by the river', always: ['scout_kunai', 'potion_minor'], coin: [100, 300] },
  ],
  road_arwintar: [
    { id: 'rea_tower', x: 105, y: 26, z: 41, label: 'Border guard\'s chest', always: ['mithril_shield', 'steel_sallet'], coin: [240, 600], lock: 2 },
    { id: 'rea_field', x: 157, y: 26, z: 71, label: 'Tax farmer\'s lost chest', always: ['gemstone', 'kid_gloves'], coin: [500, 1200], lock: 2 },
    { id: 'rea_wood', x: 348, y: 27, z: 63, label: 'Chest against a tree', always: ['kestrel', 'smoke_pellet'], coin: [300, 700], lock: 1 },
  ],
  road_argland: [
    { id: 'reg_tower', x: 342, y: 26, z: 35, label: 'Chest in the fallen tower', always: ['serpent_kunai', 'set_martial2_body'], coin: [400, 900], lock: 2 },
    { id: 'reg_river', x: 228, y: 24, z: 59, label: 'Drowned chest', always: ['iron_petals', 'antidote'], coin: [300, 760] },
    { id: 'reg_hill', x: 50, y: 29, z: 76, label: 'Chest on the hill', always: ['lute_moonwood', 'wine'], coin: [200, 520], lock: 1 },
  ],
  road_theocracy: [
    { id: 'rso_tower', x: 36, y: 26, z: 308, label: 'Chest among the old stones', always: ['set_cleric2_hands', 'scroll_holy_light_spell'], coin: [300, 760], lock: 2 },
    { id: 'rso_bridge', x: 68, y: 26, z: 134, label: 'Chest above the bridge', always: ['wasp', 'antidote'], coin: [200, 520], lock: 1 },
    { id: 'rso_wood', x: 40, y: 27, z: 267, label: 'Penitent\'s chest', always: ['lute_fine', 'cloth'], coin: [80, 240] },
  ],
  road_dwarves: [
    { id: 'rmt_tower', x: 29, y: 34, z: 206, label: 'Toll-dwarf\'s chest', always: ['gravel_rain', 'dwarf_ale'], coin: [400, 900], lock: 2 },
    { id: 'rmt_snow', x: 20, y: 47, z: 70, label: 'Snowed-in chest', always: ['dragonscale_mail', 'stamina_draught'], coin: [700, 1600], lock: 3 },
    { id: 'rmt_low', x: 29, y: 27, z: 393, label: 'Prospector\'s chest', always: ['pickaxe', 'iron_ore', 'iron_ore', 'mithril_ore'], coin: [100, 300] },
  ],
  road_holy: [
    { id: 'rho_tower', x: 62, y: 27, z: 39, label: 'Chest in the tower\'s shade', always: ['tuning_charm', 'potion_healing'], coin: [300, 760], lock: 1 },
    { id: 'rho_shrine', x: 189, y: 26, z: 62, label: 'Offering chest', always: ['set_seer2_hands', 'holy_water'], coin: [240, 620], lock: 2 },
    { id: 'rho_wood', x: 250, y: 28, z: 34, label: 'Bard\'s lost trunk', always: ['performers_cape', 'muse_pendant'], coin: [500, 1200], lock: 2 },
  ],
  // ------------------------------------------------------------------ Trap Trick's places (world/thistlewick.js)
  tt_town: [
    { id: 'ttt_alley', x: 68, y: 24, z: 73, label: 'Chest with a card in the lock', always: ['tome_bunny_tail', 'scroll_rabbit_ears'], coin: [77, 177], lock: 1 },
    { id: 'ttt_forge', x: 91, y: 24, z: 85, label: 'Smith\'s spare chest', always: ['ember_blade', 'steel_ingot'], coin: [100, 300], lock: 1 },
    { id: 'ttt_gate', x: 82, y: 24, z: 106, label: 'Hawker\'s chest', always: ['festival_fans', 'spices', 'roast_meat'], coin: [60, 200] },
  ],
  tt_farm: [
    { id: 'ttf_hens', x: 36, y: 24, z: 52, label: 'Chest the hens sit on', always: ['dancers_dress', 'wheat', 'wheat'], coin: [10, 60] },
    { id: 'ttf_oak', x: 25, y: 24, z: 29, label: 'Chest behind the old oak', always: ['wellspring_ring', 'great_tree_leaf'], coin: [40, 160] },
    { id: 'ttf_field', x: 60, y: 24, z: 53, label: 'Reiner\'s old toolbox', always: ['barn_door', 'woodaxe'], coin: [30, 120], lock: 1 },
  ],
  tt_academy: [
    { id: 'tta_owl', x: 24, y: 24, z: 92, label: 'Owl House prankster\'s chest', always: ['tome_invisibility', 'smoke_pellet', 'smoke_pellet'], coin: [77, 230], lock: 1 },
    { id: 'tta_hare', x: 108, y: 24, z: 89, label: 'Hare House snack chest', always: ['tabor', 'roast_meat', 'mana_potion'], coin: [60, 200], lock: 2 },
    { id: 'tta_observatory', x: 102, y: 24, z: 36, label: 'Star-charter\'s chest', always: ['eclipse_star', 'tome_mana_sight'], coin: [700, 1700], lock: 3 },
    { id: 'tta_yard', x: 19, y: 24, z: 24, label: 'Expelled student\'s trunk', always: ['set_arcane2_body', 'tome_slow'], coin: [300, 780], lock: 2 },
  ],
  tt_garden: [
    { id: 'ttg_teapot', x: 32, y: 24, z: 41, label: 'A chest that was not there a moment ago', always: ['peacock_mantle', 'draught_other_self'], coin: [777, 777] },
  ],
};
for (const [land, list] of Object.entries(LAND_CHESTS)) for (const c of list) c.land = land;

// The land a map is, as LAND_CHESTS names it: a city's or a place's region, or the road by where it leads ('road_capital').
export const landOf = (gen) => (gen?.region === 'road' ? 'road_' + (gen.C?.region || gen.plan?.meta?.road?.region) : gen?.region);
export const landChests = (gen) => LAND_CHESTS[landOf(gen)] || [];
export const LAND_CHEST_LIST = Object.values(LAND_CHESTS).flat();
// How one is kept in the save (S.chests), as game.js openChest names it: by the map's region, and where it stands. Every
// road's map is called 'road': no two roads have a chest in the same cell (tests/land_chests.test.mjs).
export const landChestKey = (c) => `${c.land.startsWith('road_') ? 'road' : c.land}:${c.x},${c.y},${c.z}`;
