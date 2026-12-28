// The picture of every job class (the owner's request): what it is known by, laid out as the game's own models. No two
// are alike (tests/classpics.test.mjs). Drawn by render/thumbs.js ('class:<id>'); a racial class shows the character
// themselves instead (ui/ui.js classCard).
//   layout | what, what, what | light
// layout: one (aslant), up (standing), cross (two crossed), pair (side by side), shield (a weapon behind a shield, the
//   shield last), fan (spread like a hand of cards), row (side by side, small), trio (the first large, two before it)
// what:  kind:metal (data/items.js WEAPONS vis), sig:<a named weapon's own model>, shield:<shape>:<colour>, or one of
//   render/classprops.js's: fist arrow paw crown mask coin hourglass skull crystal moon horns leaf totem feather star
//   dice gear cannon card anvil hat hexwall zoltraak circle
//   render/graveprops.js's: rood round sunrise chain cage syringe beak gravehand heart coffin shade pierced pitgate key ferry chalice sevenfires
//   blooddrop bloodblade fangs tombstone spade lantern candle tollbell flamelet muzzle hellmouth judgeeye
//   nova rift books flowers cap mirror door marionette spiral tent mushroom cat slash panther bell lives grin trapeze bigtop elements mud cloud wave snow mech gatling figurine eye echo scope slug absorb maw
// light: the colour behind it.
const J = {
  // Jujutsu techniques
  gb_six_sorcerer: 'pair|fist:monk,eye:blue|74caff',
  gb_curse_sorcerer: 'pair|fist:dark,mask:red|ed5260',
  ga_gojo_reverse: 'pair|heart:red,star:gold|88edff',
  ga_sukuna_reverse: 'pair|heart:red,blooddrop:red|ff5340',
  ga_gojo_amplification: 'pair|hexwall:blue,fist:monk|56aaff',
  ga_sukuna_amplification: 'pair|hexwall:red,fist:dark|f63f62',
  ga_gojo_simple: 'pair|circle:blue,star:gold|afefff',
  ga_sukuna_simple: 'pair|circle:red,moon:gold|ff8974',
  gw_gojo_domain: 'trio|spiral:violet,eye:blue,star:gold|9980ff',
  gw_sukuna_domain: 'trio|hellmouth:red,skull:bone,skull:bone|da1638',
  gb_infinity: 'pair|spiral:blue,spiral:violet|99deff',
  gb_six_eyes: 'trio|eye:blue,eye:blue,eye:blue|50ccff',
  gb_reversal_red: 'pair|nova:red,crystal:red|ff2244',
  gb_lapse_blue: 'pair|absorb:blue,crystal:blue|2266ff',
  gw_hollow_purple: 'trio|nova:violet,crystal:red,crystal:blue|ae4aff',
  gb_cleave: 'pair|fist:dark,slash:red|ec4848',
  gb_dismantle: 'cross|slash:red,slash:red|ff8770',
  gb_ten_shadows: 'trio|shade:dark,paw:wolf,paw:wolf|685fa8',
  ga_mahoraga: 'trio|gear:gold,horns:bone,sword:steel|ffe7a3',
  gw_world_cutting_slash: 'cross|rift:violet,slash:red|ff224f',
  // the class tree (data/tree.js)
  jb_martial: 'pair|fist:cloth,fist:cloth|c8a870', ja_monk: 'cross|staff:iron,fist:monk|e0b060', jw_enlightened: 'trio|fist:gold,star:gold,star:gold|ffd860',
  ja_brawler: 'pair|fist:iron,fist:iron|c86a40', jw_pit: 'trio|fist:flame,crown:gold,fist:iron|ff7030', ja_grappler: 'cross|fist:leather,fist:leather|a87048', jw_titan: 'one|fist:stone|b0a898',
  jb_ranger: 'cross|bow:wood,arrow:iron|7ab060', ja_gunner: 'cross|gun:steel,pistol:steel|c0a070', jw_gunslinger: 'cross|sig:sixfold_verdict,sig:hellcat|ffb040', ja_beast_tamer: 'trio|whip:dark,paw:wolf,paw:wolf|a8804a',
  jw_beast_king: 'trio|sig:dominion_leash,crown:gold,paw:lion|ffc050', ja_sharpshooter: 'fan|arrow:steel,sig:yewheart,arrow:steel|60b088', jw_skypiercer: 'cross|sig:farstar,arrow:star|80c8ff',
  jb_knight: 'shield|sword:steel,shield:heater:2a4a8a|7090c8', ja_paladin: 'shield|sword:gold,shield:heater:e8e4d8|ffe8a0', jw_crusader: 'shield|sig:hyumilis,shield:heater:d4a82a|fff0c0', ja_dark_knight: 'one|flamberge:dark|8a3040',
  jw_executioner: 'trio|sig:gravewarden,skull:bone,skull:bone|b03050', ja_defender: 'shield|mace:steel,shield:tower:5a5a62|90a0b0', jw_aegis: 'row|shield:tower:2a2630,shield:heater:3a7ab0|80d0ff',
  jb_warrior: 'cross|axe:iron,axe:iron|c88050', ja_berserker: 'one|greataxe:steel|d04030', jw_wrathbringer: 'cross|sig:red_harvest,sig:ironwake|ff3020', ja_warlord: 'cross|banner:kingdom,hammer:steel|c06040', jw_conqueror: 'trio|sig:worldsunder,crown:gold,shield:round:8a1a1a|ffa040',
  ja_weapon_master: 'fan|spear:steel,axe:steel,sword:steel,mace:steel,katana:steel|a0b0c8', jw_thousand_arms: 'fan|sig:herons_bill,sig:thornbark,sig:razor_edge,sig:falling_petal,sig:crescent_moon,sig:thundercall,sig:susanoo|ffe080',
  jb_swordsman: 'one|sword:steel|a0b8d0', ja_samurai: 'one|katana:steel|d05050', jw_sword_saint: 'one|sig:unreturning_edge|f0f4ff', ja_duelist: 'one|rapier:steel|c0a0d0', jw_maestro: 'cross|rapier:gold,rapier:mithril|ffd0e0',
  ja_blade_dancer: 'cross|sword:mithril,sword:mithril|80e0e8', jw_tempest: 'cross|sig:stormsplitter,sig:stormfall_katana|70c0ff',
  jb_lancer: 'one|spear:steel|80a8a0', ja_dragoon: 'cross|spear:orichalcum,spear:orichalcum|e08040', jw_dragon_rider: 'trio|sig:dragonsbane_pike,horns:dragon,paw:dragon|ff6040', ja_halberdier: 'one|halberd:steel|90a0c0', jw_sentinel: 'shield|sig:watchmans_vigil,shield:tower:24304a|a0c0ff',
  ja_javelineer: 'fan|javelin:steel,javelin:steel,javelin:steel|b0c080', jw_thunderspear: 'cross|sig:stormlance,javelin:cold|a0d8ff',
  jb_thief: 'cross|dagger:iron,dagger:iron|909080', ja_assassin: 'trio|dagger:dark,flask:green,dagger:steel|70a060', jw_nightblade: 'cross|sig:last_breath,sig:widows_kiss|8050c0', ja_ninja: 'trio|kunai:steel,shuriken:steel,shuriken:steel|6080a0',
  jw_shinobi: 'trio|sig:moonless_step,sig:myriad_star,sig:thunder_lotus|a070ff', ja_phantom_thief: 'trio|mask:white,card:red,coin:gold|e0d0ff', jw_king_thieves: 'trio|crown:gold,sig:mirrorfang,coin:gold|ffd040',
  jb_arcane: 'cross|staff:iron,wand:iron|60a8e8', ja_elemental: 'row|crystal:flame,crystal:cold,crystal:storm|80d0ff', jw_archmage: 'up|sig:aeonwell|ffffff', ja_chronomancer: 'trio|hourglass:brass,gear:brass,gear:steel|e0c080', jw_time_lord: 'trio|sig:starwell_staff,hourglass:gold,hourglass:gold|fff0a0',
  ja_illusionist: 'cross|wand:iron,mask:violet|c080ff', jw_dreamweaver: 'cross|sig:tidemoon_staff,moon:gold|a0a0ff',
  jb_black: 'one|scythe:iron|7060a0', ja_necromancer: 'trio|grimoire:bone,skull:bone,skull:bone|90e080', jw_deathlord: 'cross|scythe:dark,scythe:dark|60ff90', ja_warlock: 'trio|grimoire:blood,horns:demon,wand:iron|d03050', jw_archfiend: 'trio|scythe:flame,horns:demon,crown:dark|ff5020',
  ja_voidcaller: 'up|orb:void|7030ff', jw_oblivion: 'trio|sig:word_of_ending,orb:void,orb:dark|a040ff',
  jb_red: 'cross|rapier:steel,wand:iron|e05060', ja_magic_sword: 'cross|sword:flame,sword:cold|ff9060', jw_runeblade: 'one|sig:billion_blades|80ffe0', ja_sage: 'trio|grimoire:mithril,crystal:heal,crystal:arcane|80e0c0', jw_archsage: 'cross|sig:ginnungagap,grimoire:gold|fff0b0',
  ja_arcane_archer: 'cross|bow:wood,arrow:arcane|b080ff', jw_astral_shot: 'trio|sig:houyi_bow,star:silver,arrow:star|c0d8ff',
  jb_cleric: 'one|scepter:gold|ffe8b0', ja_priest: 'cross|scepter:cold,grimoire:gold|fff8e0', jw_saint: 'trio|sig:pilgrims_mercy,star:gold,scepter:gold|fffbe8', ja_spiritualist: 'trio|scepter:mithril,orb:mithril,orb:cold|a0f0f0', jw_spirit_sage: 'cross|sig:staff_sage,orb:cold|c8ffff',
  ja_exorcist: 'cross|holy:gold,dagger:gold|fff0a0', jw_inquisitor: 'cross|sig:reliquary_mace,grimoire:blood|ffb080',
  jb_druid: 'trio|staff:iron,leaf:green,leaf:green|80c860', ja_shaman: 'trio|totem:wood,feather:red,feather:blue|c09060', jw_spiritwalker: 'trio|totem:spirit,moon:silver,feather:blue|90e8ff', ja_summoner: 'trio|grimoire:wood,crystal:wood,paw:wolf|90e080', jw_worldcaller: 'trio|orb:wood,grimoire:star,leaf:gold|a0ffb0',
  ja_shapeshifter: 'cross|paw:wolf,paw:lion|b09060', jw_apex: 'trio|paw:dragon,horns:beast,feather:gold|ffb060',
  jb_seer: 'up|orb:cold|a0d0ff', ja_prophet: 'trio|orb:gold,scepter:gold,grimoire:iron|ffe090', jw_oracle: 'trio|orb:rose,leaf:gold,leaf:gold|ffb0e0', ja_stargazer: 'trio|orb:star,star:silver,star:gold|9098ff', jw_star_magician: 'fan|star:gold,sig:quillwand,star:silver|c0c8ff',
  ja_fortune: 'fan|card:blue,card:violet,card:red|ff90c0', jw_fateweaver: 'trio|orb:dark,dice:ivory,card:gold|ffc0ff',
  jb_bard: 'one|lute:wood|e0b070', ja_dancer: 'cross|fans:rose,fans:rose|ff90b0', jw_prima: 'cross|fans:gold,fans:cold|ffe0f0', ja_minstrel: 'cross|fiddle:fine,flute:silver|e0a060', jw_virtuoso: 'one|sig:starstrung_harp|d0b0ff', ja_war_drummer: 'trio|wardrum:wood,club:iron,club:iron|d08040',
  jw_battle_herald: 'cross|sig:earthsong_drum,banner:empire|ffc060',
  jb_alchemist: 'row|flask:flame,flask:blue,flask:green|a0d080', ja_apothecary: 'cross|flask:green,leaf:green|80e090', jw_brewmaster: 'fan|flask:mana,flask:flame,flask:stamina,flask:blue,flask:dark|ffb0ff', ja_transmuter: 'trio|crystal:gold,coin:gold,coin:gold|ffd860', jw_worldshaper: 'fan|crystal:wood,crystal:cold,crystal:arcane,crystal:gold,crystal:flame|b0ffd0',
  ja_philosopher: 'trio|crystal:blood,flask:smoke,grimoire:iron|ff7070', jw_grand_alchemist: 'trio|crystal:blood,star:gold,flask:stamina|ff5050',
  jb_engineer: 'cross|hammer:iron,gear:steel|b0a080', ja_machinist: 'cross|gun:iron,gear:brass|c09050', jw_siege_master: 'one|cannon:iron|ff9050', ja_artificer: 'trio|gear:brass,crystal:arcane,wand:iron|90d0ff', jw_forgemaster: 'trio|anvil:steel,hammer:flame,sword:flame|ff8030',
  ja_golemsmith: 'cross|hammer:steel,fist:stone|b0a890', jw_colossus: 'trio|fist:rune,crystal:cold,gear:steel|80f0ff',
};
// The classes of today (data/classes.js), until the tree takes their place: each its successor's picture, or its own.
const NOW = {
  monk: 'jb_martial', ranger: 'jb_ranger', gunner: 'ja_gunner', beast_tamer: 'ja_beast_tamer', knight: 'jb_knight', paladin: 'ja_paladin', dark_knight: 'ja_dark_knight', warrior: 'jb_warrior', berserker: 'ja_berserker',
  fighter: 'jb_swordsman', samurai: 'ja_samurai', sword_saint: 'jw_sword_saint', thief: 'jb_thief', assassin: 'ja_assassin', ninja: 'ja_ninja', mage: 'jb_arcane', archmage: 'jw_archmage', necromancer: 'ja_necromancer',
  spellblade: 'ja_magic_sword', priest: 'ja_priest', spiritualist: 'ja_spiritualist', druid: 'jb_druid', shaman: 'ja_shaman', summoner: 'ja_summoner', bard: 'jb_bard', alchemist: 'jb_alchemist',
  swordmaster: 'cross|sword:steel,greatsword:steel|b0c0e0', cleric: 'one|mace:steel|ffe8b0', eclipse: 'trio|sig:staff_aog,skull:dark,skull:dark|ff4060',
};
// Classes made for one person (data/greyrat.js, data/trick.js, Frieren's own studies): theirs alone.
const OWN = {
  elementalist: 'fan|crystal:flame,staff:iron,crystal:cold|a0c8ff', magic_scholar: 'up|grimoire:steel|a0b8ff', mana_specialist: 'up|crystal:arcane|c0a0ff', ancient_magus: 'cross|staff:iron,moon:gold|ffe0a0', arcane_researcher: 'trio|orb:star,grimoire:steel,wand:iron|90c0ff',
  grand_magus: 'up|nova:vermilion|ff9040', magical_theorist: 'trio|grimoire:star,gear:brass,gear:brass|b0c0ff', spellbreaker: 'up|circle:broken|60d8ff', transcendent_mage: 'up|rift:reality|70c8ff',
  flamme_apprentice: 'trio|staff:iron,leaf:green,star:gold|ffd0a0', demon_slayer: 'cross|staff:iron,horns:demon|ff9090',
  grand_prestidigitator: 'pair|fist:cloth,card:red|ffb0c0', arcane_jester: 'pair|cap:pink,dice:ivory|ff90e0', hex_dealer: 'fan|card:violet,card:blue,card:violet|a060ff', mad_hatter: 'one|hat:green|90ff90', phantom_puppeteer: 'up|marionette:doll|d0a0ff',
  masquerade_sorceress: 'fan|mask:white,mask:violet,mask:gold|ffb0f0', cheshire_trickster: 'up|grin:cheshire|ff70e0', queen_of_spades: 'cross|crown:gold,card:black|e04070', grand_trickster: 'fan|card:red,card:blue,card:violet,card:gold,card:violet,card:blue,card:red|ffe0a0', cats_paw: 'up|cat:sit|ffb0c0',
  silent_magic: 'up|elements:four|a0b0ff', earth_magic: 'row|crystal:stone,fist:stone|c0a070', storm_magic: 'up|cloud:storm|80b0ff', water_magic: 'up|wave:water|60b0ff', engineering: 'trio|anvil:iron,gear:brass,gear:steel|e0a060', mk_pilot: 'up|mech:one|90a8d0',
};
// The guests' own classes in the tree (data/guests.js), as their owner approved them.
const G = {
  // Hellsing's (this game's own: data/hellsing.js)
  gb_vampire_hunter: 'cross|shotgun:steel,rood:silver|c04050', ga_silver_executioner: 'fan|round:silver,round:silver,round:silver|c0d4e8', gw_dawnbringer: 'trio|sunrise:dawn,round:gold,round:gold|ffc870', ga_chainbearer: 'up|chain:hook|a8b4c8',
  gw_warden_penance: 'up|cage:silver|ffe0a0', ga_silver_chemist: 'trio|syringe:silver,flask:smoke,flask:smoke|b0d8e8', gw_doctor_dead: 'trio|beak:leather,syringe:blood,flask:green|80d0a0',
  gb_revenant: 'up|gravehand:earth|90a878', ga_deathless: 'up|heart:sewn|e04058', gw_who_returns: 'up|coffin:open|ffc880', ga_vengeful_shade: 'up|shade:grey|90b0d0', gw_wrath_returned: 'up|shade:wrath|ff4838', ga_iron_corpse: 'up|coffin:iron|98a4b8', gw_unkillable: 'up|pierced:skull|ff6a58',
  gb_purgatory_wanderer: 'up|pitgate:ajar|c84838', ga_gatekeeper: 'cross|key:black,key:bone|c09060', gw_black_gate: 'up|pitgate:wide|ff6030', ga_soul_ferryman: 'up|ferry:boat|70a0c0', gw_ferryman_damned: 'up|ferry:damned|60e0a0', ga_sin_eater: 'up|chalice:sin|a060d0', gw_seven_sins: 'up|sevenfires:ring|ff80b0',
  gb_blood_manipulator: 'up|blooddrop:one|d83048', ga_blood_armorer: 'one|bloodblade:sword|e04050', gw_crimson_arsenal: 'fan|bloodblade:sword,bloodblade:sword,bloodblade:sword,bloodblade:sword,bloodblade:sword|ff5060', ga_haemomancer: 'up|blooddrop:orbit|ff4060', gw_sovereign_blood: 'trio|crown:gold,blooddrop:one,blooddrop:one|ff7060',
  ga_blood_drinker: 'up|chalice:blood|e08050', gw_red_thirst: 'up|fangs:open|ff3048',
  gb_gravebound: 'up|tombstone:moss|90a890', ga_gravedigger: 'cross|spade:iron,lantern:old|c09858', gw_lord_boneyard: 'trio|crown:dark,skull:bone,skull:bone|b8d098', ga_coffin_bearer: 'one|coffin:chained|a08068', gw_last_pallbearer: 'trio|coffin:plain,candle:white,candle:white|ffe0a8', ga_bell_toller: 'up|tollbell:iron|b8a890', gw_final_toll: 'trio|tollbell:broken,skull:dark,skull:dark|90f0d8',
  gb_hellfire_specialist: 'cross|revolver:steel,flamelet:hell|ff6828', ga_gravefire_gunslinger: 'trio|flamelet:grave,revolver:steel,revolver:steel|60e8a0', gw_abyss_gunslinger: 'up|muzzle:abyss|a050ff', ga_hellmouth_gunner: 'cross|shotgun:steel,hand_cannon:steel|ff8038', gw_mouth_hell: 'up|hellmouth:open|ff5018',
  ga_cinder_marksman: 'cross|rifle:steel,round:fire|ff9848', gw_eye_judgment: 'up|judgeeye:fire|ffd090',
  gb_battle_mage: OWN.elementalist, ga_mana_specialist: OWN.mana_specialist, gw_ancient_magus: OWN.ancient_magus, ga_demonbane: 'up|horns:demon|ff7070', gw_slayer: 'trio|staff:gold,skull:dark,skull:dark|ff6a6a', ga_barrage_mage: 'up|zoltraak:barrage|b0a0ff',
  gw_zoltraak_master: 'up|zoltraak:master|b090ff', gb_scholar: OWN.magic_scholar, ga_researcher: OWN.arcane_researcher, gw_grand_magus: OWN.grand_magus, ga_grimoire_collector: 'up|books:heap|d0a870', gw_living_library: 'up|books:shelf|ffe0a0',
  ga_folk_mage: 'cross|wand:iron,leaf:green|b0e090', gw_flammes_heir: 'up|flowers:blue|b0c8ff', gb_theorist: OWN.magical_theorist, ga_dispelling: OWN.spellbreaker, gw_transcendent: OWN.transcendent_mage, ga_barrier_mage: 'up|hexwall:blue|90c8ff',
  gw_warden_ages: 'up|hexwall:zoltraak|c0a8ff', ga_spell_architect: 'up|circle:draft|70b0ff', gw_origin_mage: 'up|circle:origin|ffe0a0', gb_silent_caster: OWN.silent_magic, ga_earth_mage: OWN.earth_magic, gw_quagmire: 'up|mud:mire|c09060',
  ga_storm_mage: OWN.storm_magic, gw_storm_emperor: 'up|cloud:emperor|a090ff', ga_water_mage: OWN.water_magic, gw_lord_winter: 'up|snow:flake|a0d0ff', gb_magical_engineer: OWN.engineering, ga_armor_pilot: OWN.mk_pilot, gw_zero_pilot: 'up|mech:zero|a0f0ff',
  ga_stone_gunner: 'up|gatling:steel|ffb060', gw_arsenal: 'trio|gatling:gold,cannon:iron,cannon:iron|ffd070', ga_figurine_carver: 'up|figurine:stone|d8c8a0', gw_stone_legion: 'trio|figurine:gold,figurine:dark,figurine:stone|e8d0a0',
  gb_demon_eyes: 'up|eye:demon|e060ff', ga_foresight_fighter: 'pair|eye:demon,fist:leather|ff90d0', gw_untouchable: 'up|echo:three|80e0ff', ga_farsight_marksman: 'up|scope:glass|90c8f0', gw_horizon_breaker: 'up|slug:stone|ffc080',
  ga_magic_disruptor: 'up|absorb:stone|b080ff', gw_spell_eater: 'up|maw:hydra|60e0c0', gb_tempest_slime: 'up|slime:blue|70b8ff', ga_demon_slime: 'up|slime:demon|d060ff', gw_master_slime: 'up|slime:master|ffe080', ga_mimic_slime: 'up|gel:wolf|8098d0',
  gw_thousand_shapes: 'up|gel:beasts|ffb060', ga_split_slime: 'up|gel:split|80d0ff', gw_slime_swarm: 'up|gel:swarm|ffe080', gb_predator: 'up|swallow:horns|50a0ff', ga_gluttony: 'up|glutton:black|a040ff', gw_beelzebuth: 'up|flylord:crown|e04080',
  ga_soul_taker: 'up|merciless:hand|60a0e0', gw_harvest_king: 'up|harvest:scythe|c080ff', ga_thread_weaver: 'up|spider:web|a0b0d0', gw_world_weaver: 'up|weaver:world|90c0ff', gb_great_sage: 'up|mind:sage|60d0ff', ga_skill_fuser: 'up|fuse:two|d090ff',
  gw_raphael: 'up|seraph:six|ffd890', ga_covenant_keeper: 'up|covenant:lock|70c8ff', gw_uriel: 'up|bastion:cube|ffd870', ga_lens_mage: 'up|lens:drop|ffd070', gw_megiddo: 'up|judgment:noon|ffb840', cb_tempest_dragon: 'up|stormwyrm:head|80b0ff',
  ca_thunder_dragon: 'up|blackstorm:eye|9060ff', cw_storm_dragon: 'up|deathstorm:eyes|8080ff', ca_black_flame: 'up|dragonclaw:flame|c060ff', cw_hellfire: 'up|hellwyrm:fire|e060ff', ca_armored_dragon: 'up|dragonmail:storm|ffd060',
  cw_colossal_dragon: 'up|truedragon:storm|ffd060', gb_magician: 'cross|wand:iron,hat:black|ff90d0', ga_fate_dealer: 'cross|dice:ivory,card:gold|ffe090', gw_queen_spades: 'cross|crown:gold,card:black|e04070', ga_hex_dealer: OWN.hex_dealer,
  gw_black_card: 'trio|card:black,skull:dark,skull:dark|b060ff', ga_grand_prestidigitator: OWN.grand_prestidigitator, gw_paradox_magician: 'trio|hourglass:gold,card:violet,card:red|ffd0a0', gb_arcane_harlequin: 'one|cap:blue|90b0ff',
  ga_arcane_jester: OWN.arcane_jester, gw_court_fools: 'fan|cap:pink,cap:gold,cap:blue|ffd0f0', ga_carnival_arcanist: 'up|tent:red|ffb060', gw_grand_trickster: OWN.grand_trickster, ga_trapeze_artist: 'up|trapeze:swing|80b0ff',
  gw_big_top: 'up|bigtop:star|ffd070', gb_phantom_illusionist: 'up|door:garden|ffb0e0', ga_masquerade: 'pair|mask:gold,mask:white|ffc0e0', gw_mistress_illusions: 'up|mirror:eye|d0a0ff', ga_mad_hatter: OWN.mad_hatter,
  gw_wonderland_witch: 'trio|mushroom:red,card:red,moon:gold|90ffb0', ga_phantom_puppeteer: OWN.phantom_puppeteer, gw_wicked_wonder: 'up|spiral:violet|ff70e0', cb_cats_paw: OWN.cats_paw, ca_alley_hunter: 'pair|slash:pink,paw:cat|ff80a0',
  cw_shadow_panther: 'up|panther:night|b060ff', ca_lucky_cat: 'up|bell:gold|ffd070', cw_nine_lives: 'up|lives:nine|ff90b8', ca_moonlight_stray: 'cross|moon:silver,cat:sit|b0c0ff', cw_cheshire: OWN.cheshire_trickster,
};
// The four plain weapons everyone can use (data/kits.js PLAIN_KITS; ui/newcreate.js).
const ARMS = { arm_dagger: 'one|dagger:steel|90a0b8', arm_shortsword: 'one|sword:iron|b0a070', arm_club: 'one|club:wood|a87850', arm_staff: 'one|staff:wood|80a0d0',
  // ... and every kind somebody who begins with a job may choose (startingArms)
  arm_longsword: 'one|sword:iron|9ab0c8', arm_greatsword: 'one|greatsword:iron|8898b0', arm_katana: 'one|katana:iron|c86060', arm_rapier: 'one|rapier:iron|b898c8', arm_handaxe: 'one|axe:iron|b88858', arm_battleaxe: 'one|axe:steel|c06a40', arm_greataxe: 'one|greataxe:iron|b85038', arm_mace: 'one|mace:iron|a8a088', arm_warhammer: 'one|hammer:iron|a07850', arm_spear: 'one|spear:iron|78a898', arm_halberd: 'one|halberd:iron|7890b8', arm_javelin: 'one|javelin:iron|a0b070', arm_scythe: 'one|scythe:iron|7a68b0', arm_shortbow: 'one|bow:wood|80b068', arm_longbow: 'cross|bow:iron,arrow:steel|58a080', arm_pistol: 'one|pistol:iron|c09a60', arm_musket: 'one|gun:iron|a88a58', arm_revolver: 'one|revolver:steel|c8a068', arm_shotgun: 'one|shotgun:iron|b87848', arm_rifle: 'one|rifle:steel|88a070', arm_repeater: 'one|repeater:gold|d0a050', arm_assault_rifle: 'one|assault_rifle:mithril|80b8c8', arm_hand_cannon: 'one|hand_cannon:iron|c88050', arm_whip: 'one|whip:dark|a87848', arm_kunai: 'one|kunai:iron|6888a8', arm_shuriken: 'one|shuriken:iron|7078b8', arm_knuckles: 'one|fist:iron|c87850', arm_wraps: 'one|fist:cloth|c8b080', arm_wand: 'one|wand:iron|a078e0', arm_grimoire: 'one|grimoire:iron|9068c0', arm_orb: 'one|orb:iron|60b0d8', arm_scepter: 'one|scepter:iron|e0c070', arm_instrument: 'one|lute:wood|e09868', arm_fans: 'one|fans:iron|e08aa0', arm_brew: 'one|flask:flame|f08040',
};
export const CLASS_PICS = { ...J, ...OWN, ...G, ...ARMS };
for (const [k, v] of Object.entries(NOW)) CLASS_PICS[k] = J[v] || v;
export const TREE_PICS = J;
// 'cross|a:b,c|ffffff' → { layout, parts: [{ kind, metal, extra }], light }
export function readPic(s) {
  const [layout, what, light] = s.split('|');
  return { layout, light: parseInt(light, 16), parts: what.split(',').map((x) => { const [kind, metal, extra] = x.split(':'); return { kind, metal, extra }; }) };
}
// The light behind a people's own picture (a racial class's tile), by race.
const RACE_LIGHTS = { human: 0xd8b070, elf: 0x80d080, half_elf: 0x90c8a0, dark_elf: 0x9070d0, dwarf: 0xd08848, goblin: 0x90b848, hobgoblin: 0x90b848, orc: 0x80a058, ogre: 0xb08858, troll: 0x70a080, lizardman: 0x60b8a0, beastman: 0xd09050, werewolf: 0x90a0c0, vampire: 0xd03058, dhampir: 0xc85060, skeleton: 0xb8c8a8, zombie: 0x88a868, ghost: 0xa0d8e8, death_knight: 0x9858c0, dullahan: 0x7888a8, demon: 0xe04838, succubus: 0xe060a0, angel: 0xffe8a0, fallen_angel: 0x8068c0, dragonoid: 0xf08048, frost_dragon: 0x88d0f8, magical_beast: 0xb0a070, automaton: 0x80b0d0, slime: 0x68c8f0, doppelganger: 0xc0b8d0, naga: 0x58b898, birdman: 0xa8c8e0, insectoid: 0xb0c040, merfolk: 0x58b0e0 };
export const raceLight = (race) => '#' + (RACE_LIGHTS[race] || 0xc8a868).toString(16).padStart(6, '0');
