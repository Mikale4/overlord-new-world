// Rolled skills. What a level in a job class teaches is not fixed: every skill and passive it gives is a roll among
// three things it might be, a third each, and which three depends on who is learning. A human cleric, a vampire
// cleric and a ghost cleric are offered different things; an orc berserker is offered things a human never is. The
// roll is made once, when the level is taken, and kept (character.js rollSlot): a build is the dice it was dealt.
//
// Three layers, the most particular first:
//   RACE_POOLS[race][slot]  what only that people learn (an orc's Red Fury, an insectoid's four arms)
//   KIN_POOLS[kin][slot]    what a kind of people learns (the dead, the ghosts, the brutes, the beasts...)
//   POOLS[slot]             what anyone learns: the class's own skill and two others like it
// A racial class's level is rolled too, first among its own race's three (data/roll_racial.js RACIAL_POOLS).
// A slot is the skill the class's table names (data/classes.js grants), or 'class:skill' for one class only. The
// options of every layer go first and the rest are filled from the layers under it, so a pool is always three.
// And a body bars some classes outright: a dragon on four legs cannot hold a katana, a bow or a lute.
// Pure data and pure functions: character.js applies the energy swaps (raceswap) and the dice.

import { RACES } from './races.js';
import { RACIAL_POOLS } from './roll_racial.js';
import { SPIRIT_POOLS } from './spiritualist.js';

// ---------------- Kinds of people ----------------
export const KIN_OF = {
  human: 'folk', dhampir: 'folk', half_elf: 'folk', elf: 'folk', dark_elf: 'folk', dwarf: 'folk',
  orc: 'brute', ogre: 'brute', troll: 'brute', minotaur: 'brute', frost_giant: 'brute', beastman: 'brute', bafolk: 'brute',
  goblin: 'small', quagoa: 'small',
  lizardman: 'wild', naga: 'wild', werewolf: 'wild', birdman: 'wild', insectoid: 'wild', zern: 'wild', dragonoid: 'wild',
  vampire: 'undead', skeleton: 'undead', zombie: 'undead', dullahan: 'undead', death_knight: 'undead',
  ghost: 'ghost',
  demon: 'fiend', succubus: 'fiend',
  angel: 'celestial', fallen_angel: 'fallen',
  frost_dragon: 'beast', magical_beast: 'beast',
  automaton: 'strange', slime: 'strange', doppelganger: 'strange', brain_eater: 'strange',
};
export const KINS = {
  folk: { name: 'Humans and their near kin', text: 'The classes as the Kingdom, the Empire and the Theocracy teach them.' },
  brute: { name: 'Brutes', text: 'Big, strong peoples who fight with weight and fury: a brute\'s warrior swings harder and a brute\'s priest blesses the blade.' },
  small: { name: 'Small folk', text: 'Small, quick peoples who never fight fair: low blows, stink-pots and the whole tribe at once.' },
  wild: { name: 'The wild-blooded', text: 'Peoples with claws, tails, wings or shells, who fight with what they were born with as much as with what they hold.' },
  undead: { name: 'The dead', text: 'The dead learn the classes the dead way: negative energy, fearless drill and the cold of the grave.' },
  ghost: { name: 'Ghosts', text: 'A sword in a hand that is not there passes through guard and armour; a ghost\'s every class goes through things.' },
  fiend: { name: 'Fiends', text: 'Demons and devils learn the classes from the pit: fire, contracts and temptation.' },
  celestial: { name: 'Angels', text: 'Angels learn the classes as the heavenly host fights: light, wings and order.' },
  fallen: { name: 'The Fallen', text: 'Fallen angels learn the classes as the host fights, turned: ruin where there was light, black wings, and no order but their own. (This game\'s own.)' },
  beast: { name: 'Beasts', text: 'Four legs and no hands: claws, jaws, tail, wings and bulk instead of anything held. Some classes are closed to a beast altogether.' },
  strange: { name: 'The strange', text: 'Made things, oozes, mimics and mind-eaters each bend a class their own way.' },
};
export const kinOf = (race) => KIN_OF[race] || 'folk';

// ---------------- Bodies, and the classes a body bars ----------------
// beast: no hands (gearSlots without a main hand); ethereal: a ghost; serpent: no legs; ooze: a slime.
export function bodyOf(race) {
  const R = RACES[race];
  if (!R) return 'hands';
  if (R.gearSlots && !R.gearSlots.includes('main')) return 'beast';
  if (R.ghost) return 'ethereal';
  if (R.slime || race === 'slime') return 'ooze';
  if (R.noLegs) return 'serpent';
  return 'hands';
}
export const BODY_NAME = { beast: 'a body with no hands', ethereal: 'a ghost\'s body', serpent: 'a serpent\'s body', ooze: 'a body of ooze', hands: 'hands' };
// Why each class is closed to a body (a class you already hold stays yours).
export const BARRED = {
  beast: {
    samurai: 'No hands to hold a katana: the samurai\'s whole art is the drawn blade',
    gunner: 'No hands to load and fire a gun',
    bard: 'No hands for a lute or a drum, and a roar is not a song',
    alchemist: 'No hands to mix, stopper or throw a flask',
    thief: 'No hands to pick a lock or a pocket',
    ninja: 'No hands for the ninja\'s tools and signs',
    ranger: 'No hands to draw a bow',
    swordmaster: 'No hands to hold a sword',
    sword_saint: 'No hands to hold a sword',
    spellblade: 'No hands to hold the blade a spellblade casts through',
    assassin: 'No hands for the assassin\'s knives',
  },
};
export function barredWhy(race, cls) { return BARRED[bodyOf(race)]?.[cls] || null; }

// ---------------- What anyone learns ----------------
export const POOLS = {
  // Fighter
  power_strike: ['power_strike', 'slash', 'sundering_blow'],
  shove: ['shove', 'leg_sweep', 'pommel_strike'],
  combat_training: ['combat_training', 'drilled_footwork', 'iron_grip'],
  fortress: ['fortress', 'reinforce_hide', 'instant_counter'],
  shield_bash: ['shield_bash', 'shield_wall', 'shield_hook'],
  weapon_mastery: ['weapon_mastery', 'armour_breaker', 'battle_hardened'],
  ability_boost: ['ability_boost', 'iron_skin', 'possibility_sense'],
  evasion: ['evasion', 'greater_evasion', 'stride_of_wind'],
  // Warrior
  cleave: ['cleave', 'crushing_blow', 'brutal_hack'],
  charge: ['charge', 'bull_rush', 'running_cut'],
  brawn: ['brawn', 'thick_skinned', 'savage'],
  war_cry: ['war_cry', 'battle_roar', 'rallying_shout'],
  whirlwind: ['whirlwind', 'earthshaker', 'reaving_spin'],
  // Ranger
  aimed_shot: ['aimed_shot', 'twin_arrows', 'hunting_arrow'],
  keen_eye: ['keen_eye', 'eagle_eye', 'woodcraft'],
  two_weapon: ['two_weapon', 'ambidextrous_guard', 'weapon_finesse'],
  // a weapon art (Assassin, Ninja, Beast Tamer): every one of the three works with the class's own weapon
  knife_work: ['knife_work', 'between_the_ribs', 'quick_knife'],
  shuriken_arts: ['shuriken_arts', 'rain_of_steel', 'hidden_blades'],
  whip_crack: ['whip_crack', 'lash_mastery', 'cracking_guard'],
  steady_draw: ['steady_draw', 'stave_guard', 'weapon_finesse'],
  standoff: ['standoff', 'hide_in_brush', 'field_dressing'],
  hunters_mark: ['hunters_mark', 'flush_out', 'predators_focus'],
  pinning_shot: ['pinning_shot', 'hamstring_shot', 'blinding_shot'],
  volley: ['volley', 'piercing_arrow', 'barrage'],
  two_weapon_mastery: ['two_weapon_mastery', 'deadly_precision', 'swift_hunter'],
  bow_mastery: ['bow_mastery', 'deadly_precision', 'swift_hunter'],
  // Thief
  backstab: ['backstab', 'dirty_strike', 'throat_slit'],
  nimble: ['nimble', 'quick_fingers', 'light_feet'],
  steal: ['steal', 'mug', 'distract'],
  poison_blade: ['poison_blade', 'crippling_cut', 'bleeding_cut'],
  smoke_bomb: ['smoke_bomb', 'vanish', 'flash_powder'],
  // Cleric
  light_healing: ['light_healing', 'healing_word', 'mending_prayer'],
  holy_smite: ['holy_smite', 'spiritual_hammer', 'word_of_rebuke'],
  devotion: ['devotion', 'serene_faith', 'temple_vigil'],
  bless: ['bless', 'anti_evil_protection', 'shield_of_faith'],
  consecrate: ['consecrate', 'halo', 'rebuke'],
  cure_toxin: ['cure_toxin', 'cure_disease', 'clear_mind'],
  middle_cure: ['middle_cure', 'renewing_light', 'prayer_of_mending'],
  protection: ['protection', 'protection_energy_negative', 'divine_favor'],
  summon_angel: ['summon_angel', 'guardian_spirit', 'divine_armour'],
  turn_undead: ['turn_undead', 'battle_hymn', 'restoration'],
  faint_dark_mending: ['faint_dark_mending', 'sacred_seal', 'bolster'],
  faint_dark_cure: ['faint_dark_cure', 'aegis', 'mass_cleanse'],
  mass_cure: ['mass_cure', 'mass_protection', 'sanctuary_of_life'],
  // Priest
  raise_dead: ['raise_dead', 'breath_of_life', 'greater_heal'],
  // Mage
  magic_arrow: ['magic_arrow', 'shocking_grasp', 'frost_dart'],
  light: ['light', 'floating_board', 'quick_march'],
  arcane_well: ['arcane_well', 'quickened_mind', 'potent_spells'],
  magic_shield: ['magic_shield', 'lesser_mind_protection', 'blur'],
  sleep: ['sleep', 'grease', 'color_spray'],
  frost_ray: ['frost_ray', 'shock_wave', 'thunderlance'],
  acid_arrow: ['acid_arrow', 'scorching_ray', 'silence'],
  fireball: ['fireball', 'iceball', 'thunderball'],
  lightning: ['lightning', 'electrosphere', 'slow'],
  haste: ['haste', 'dimensional_move', 'stoneskin'],
  // Monk
  ki_strike: ['ki_strike', 'palm_strike', 'nerve_strike'],
  unarmored: ['unarmored', 'stone_stance', 'wind_stance'],
  flurry: ['flurry', 'rising_dragon', 'stunning_fist'],
  iron_body: ['iron_body', 'diamond_mind', 'healing_breath'],
  flow_accel: ['flow_accel', 'afterimage', 'possibility_sense'],
  // Druid
  thorn_lash: ['thorn_lash', 'gust', 'frostbite'],
  entangle: ['entangle', 'camouflage', 'fog_cloud'],
  natures_bond: ['natures_bond', 'wild_vigour', 'green_mind'],
  summon_wolf: ['summon_wolf', 'summon_boar', 'summon_dire_wolf'],
  regrowth: ['regrowth', 'wild_renewal', 'herbal_poultice'],
  barkskin: ['barkskin', 'thornhide', 'wind_ward'],
  call_lightning: ['call_lightning', 'hailstorm', 'earthquake'],
  // Samurai
  iaijutsu: ['iaijutsu', 'nukitsuke', 'mine_uchi'],
  bushido: ['bushido', 'zanshin', 'budo'],
  kesa_giri: ['kesa_giri', 'do_giri', 'tsuki'],
  minds_eye: ['minds_eye', 'seigan', 'mental_enhancement'],
  swallow_cut: ['swallow_cut', 'kiri_oroshi', 'happo_giri'],
  issen: ['issen', 'shinku_giri', 'ichi_no_tachi'],
  // Gunner
  snipe: ['snipe', 'hip_shot', 'called_shot'],
  firearms: ['firearms', 'gun_kata', 'powder_burns'],
  piercing_round: ['piercing_round', 'scattershot', 'armour_piercer'],
  crippling_shot: ['crippling_shot', 'suppressing_fire', 'flash_round'],
  quick_draw: ['quick_draw', 'fan_the_hammer', 'point_blank'],
  deadeye: ['deadeye', 'execution_shot', 'killing_line'],
  // Alchemist
  acid_flask: ['acid_flask', 'frost_flask', 'glue_flask'],
  alchemical_lore: ['alchemical_lore', 'steady_hands', 'iron_stomach'],
  healing_draught: ['healing_draught', 'tonic_of_vigour', 'smelling_salts'],
  fire_flask: ['fire_flask', 'thunder_flask', 'naphtha_flask'],
  noxious_flask: ['noxious_flask', 'sleep_gas', 'corrosive_mist'],
  quicksilver_tonic: ['quicksilver_tonic', 'giants_draught', 'ironhide_elixir'],
  alkahest: ['alkahest', 'philosophers_fire', 'wyvern_venom'],
  // Bard
  vicious_mockery: ['vicious_mockery', 'cutting_verse', 'dirge'],
  bardic_lore: ['bardic_lore', 'stage_presence', 'jack_of_all_trades'],
  ballad_of_valor: ['ballad_of_valor', 'march_of_heroes', 'battle_chant'],
  lullaby: ['lullaby', 'requiem_of_dread', 'siren_song'],
  song_of_rest: ['song_of_rest', 'hymn_of_warding', 'song_of_healing'],
  discordant_chord: ['discordant_chord', 'thunderous_chord', 'shatter'],
  enthrall: ['enthrall', 'word_of_command', 'echoing_refrain'],
  crescendo: ['crescendo', 'finale', 'anthem_of_glory'],
  // Shaman
  spirit_bolt: ['spirit_bolt', 'ancestral_flame', 'ghost_wind'],
  spirit_ward: ['spirit_ward', 'spirit_sight', 'totem_bond'],
  hex: ['hex', 'curse_of_weakness', 'binding_hex'],
  spirit_mend: ['spirit_mend', 'ancestral_vigour', 'spirit_shell'],
  call_ancestor: ['call_ancestor', 'spirit_wolf', 'spirit_swarm'],
  spirit_circle: ['spirit_circle', 'totem_of_warding', 'spirit_chains'],
  ancestors_watch: ['ancestors_watch', 'ancestral_fury', 'spirit_shield'],
  spirit_storm: ['spirit_storm', 'ancestral_wrath', 'storm_of_souls'],
  // Knight
  taunt: ['taunt', 'challenge', 'intimidating_presence'],
  heavy_armor_training: ['heavy_armor_training', 'unyielding', 'sentinel'],
  guard: ['guard', 'rally', 'protective_stance'],
  // Paladin
  smite_evil: ['smite_evil', 'oathstrike', 'judgement'],
  lay_on_hands: ['lay_on_hands', 'aura_of_vitality', 'martyrs_ward'],
  aura_courage: ['aura_courage', 'aura_of_protection', 'aura_of_resolve'],
  // Dark Knight and Berserker
  drain_strike: ['drain_strike', 'soul_rend', 'blood_price'],
  dread: ['dread', 'dark_presence', 'terrorize'],
  rage: ['rage', 'battle_trance', 'blood_frenzy'],
  bloodlust: ['bloodlust', 'savage_vigour', 'hard_to_kill'],
  // Swordmaster and Sword Saint
  instant_slash: ['instant_slash', 'instantaneous_flash', 'flowing_cut'],
  domain: ['domain', 'sword_sense', 'blade_wall'],
  sixfold_slash: ['sixfold_slash', 'heavenly_cleave', 'nail_clipper'],
  // Assassin and Ninja
  assassinate: ['assassinate', 'mark_for_death', 'heart_piercer'],
  shadow_step: ['shadow_step', 'shadow_cloak', 'quiet_steps'],
  // Necromancer and Summoner
  touch_of_undeath: ['touch_of_undeath', 'chill_touch', 'bone_dart'],
  fear: ['fear', 'enfeeblement', 'death_rattle'],
  summon_skeleton: ['summon_skeleton', 'raise_ghoul', 'raise_archer'],
  animate_dead: ['animate_dead', 'create_undead', 'summon_undead_3'],
  negative_burst: ['negative_burst', 'summon_undead_4', 'wall_of_skeleton'],
  summon_spirit: ['summon_spirit', 'summon_imp', 'summon_monster_2'],
  summon_spirits: ['summon_spirits', 'summon_hound', 'summon_monster_3'],
  // Spellblade and Beast Tamer
  arcane_strike: ['arcane_strike', 'frost_strike', 'shock_strike'],
  enchant_weapon: ['enchant_weapon', 'arcane_armour', 'blade_ward'],
  beast_command: ['beast_command', 'pack_tactics', 'feral_bond'],
  howl: ['howl', 'snarl', 'call_the_pack'],
  iceball: ['iceball', 'fireball', 'lightning'],
  thunderball: ['thunderball', 'iceball', 'electrosphere'],
  electrosphere: ['electrosphere', 'thunderball', 'slow'],
  flamewing: ['flamewing', 'explode_mine', 'maelstrom'],
  napalm: ['napalm', 'chain_dragon_lightning', 'hellfire_wall'],
  flower_field: ['flower_field', 'light', 'clean'],
  mana_sight: ['mana_sight', 'hawk_eye', 'message'],
  fly: ['fly', 'dimensional_move', 'haste'],
  clairvoyance: ['clairvoyance', 'mass_compass', 'invisibility'],
  locate_object: ['locate_object', 'teleportation', 'time_slip'],
  mana_suppression: ['mana_suppression', 'silence', 'invisibility'],
  focus_magic: ['focus_magic', 'create_greater_item', 'penetrate_magic'],
  arcane_bulwark: ['arcane_bulwark', 'stoneskin', 'flame_resistance'],
  deep_veil: ['deep_veil', 'crystal_monitor', 'greater_hardening'],
  crystal_monitor: ['crystal_monitor', 'greater_teleportation', 'deep_veil'],
  explosion: ['explosion', 'hellflame_spell', 'chain_dragon_lightning'],
  clear_sight: ['clear_sight', 'perfect_unknowable', 'crystal_monitor'],
  greater_teleportation: ['greater_teleportation', 'teleportation', 'locate_object'],
  gate: ['gate', 'greater_full_potential', 'clear_sight'],
  greater_hardening: ['greater_hardening', 'deep_veil', 'arcane_bulwark'],
  greater_full_potential: ['greater_full_potential', 'perfect_unknowable', 'triplet_maximize_magic'],
  vermilion_nova: ['vermilion_nova', 'explosion', 'hellflame_spell'],
  twin_magic: ['twin_magic', 'widen_magic', 'penetrate_magic'],
  triplet_maximize_magic: ['triplet_maximize_magic', 'greater_full_potential', 'focus_magic'],
  time_stop: ['time_stop', 'control_amnesia', 'create_fortress'],
  ultimate_disturb: ['ultimate_disturb', 'time_stop', 'control_amnesia'],
  body_of_effulgent_beryl: ['body_of_effulgent_beryl', 'greater_hardening', 'greater_full_potential'],
  reality_slash: ['reality_slash', 'implosion', 'meteor_fall'],
  meteor_fall: ['meteor_fall', 'reality_slash', 'vermilion_nova'],
  implosion: ['implosion', 'meteor_fall', 'reality_slash'],
  // Archmage
  dragon_lightning: ['dragon_lightning', 'crystal_lance', 'maelstrom'],
  teleportation: ['teleportation', 'time_slip', 'arcane_bulwark'],
};
// The Spiritualist's own (data/spiritualist.js)
Object.assign(POOLS, SPIRIT_POOLS);

// ---------------- What a kind of people learns ----------------
export const KIN_POOLS = {
  brute: {
    power_strike: ['brute_smash'], combat_training: ['pit_fighter'],
    cleave: ['skull_splitter'], brawn: ['raw_might'], whirlwind: ['rampage'],
    rage: ['war_frenzy'], bloodlust: ['gorge_on_battle'], 'berserker:two_weapon': ['great_weapon_grip'],
    ki_strike: ['headbutt'], devotion: ['war_priest'], arcane_well: ['blood_magic'],
    nimble: ['heavy_hands'], aimed_shot: ['heavy_draw'], taunt: ['bellow'], spirit_circle: ['blood_fetish'],
  },
  small: {
    backstab: ['shiv'], nimble: ['scurry'], power_strike: ['knee_breaker'], combat_training: ['swarm_tactics'],
    keen_eye: ['swarm_tactics'], acid_flask: ['stinkpot'], magic_arrow: ['hex_bolt'], devotion: ['tribal_spirits'],
  },
  wild: {
    ki_strike: ['claw_strike'], flurry: ['rending_flurry'], unarmored: ['scaled_hide'],
    hunters_mark: ['scent_the_prey'], keen_eye: ['predator_senses'], natures_bond: ['blood_of_the_wild'],
    charge: ['predators_leap'], brawn: ['feral_strength'],
  },
  undead: {
    light_healing: ['siphon_life'], holy_smite: ['bone_curse'], devotion: ['unholy_devotion'], bless: ['dark_benediction'],
    turn_undead: ['command_undead'], mass_cure: ['death_ward'], cure_toxin: ['grave_plating'],
    power_strike: ['grave_strike'], combat_training: ['deathless_drill'], brawn: ['unfeeling_flesh'],
    arcane_well: ['necrotic_well'], magic_arrow: ['grave_dart'],
    backstab: ['cold_knife'], nimble: ['silent_dead'], ki_strike: ['death_fist'],
    natures_bond: ['rot_bond'], thorn_lash: ['grave_thorns'],
  },
  ghost: {
    iaijutsu: ['phantom_draw'], bushido: ['unfinished_oath'], kesa_giri: ['spectral_cut'], minds_eye: ['fade'],
    swallow_cut: ['ghost_double'], issen: ['passing_cut'],
    light_healing: ['ecto_mend', 'siphon_life'], devotion: ['restless_devotion'], holy_smite: ['wail_of_the_lost'],
    bless: ['dark_benediction'], cure_toxin: ['veil_of_the_dead'], mass_cure: ['death_ward'], turn_undead: ['command_undead'],
    backstab: ['through_the_wall'], nimble: ['incorporeal_grace'], steal: ['ghostly_hands'], smoke_bomb: ['fade'],
    magic_arrow: ['spectral_bolt'], arcane_well: ['echo_of_magic'],
    ki_strike: ['chilling_palm'], unarmored: ['drifting_form'],
    power_strike: ['phantom_strike'], combat_training: ['dead_mans_drill'],
    vicious_mockery: ['banshee_note'], bardic_lore: ['haunting_voice'],
  },
  fiend: {
    devotion: ['infernal_pact'], holy_smite: ['brand_of_sin'], bless: ['unholy_vigour'],
    magic_arrow: ['hellfire_bolt'], arcane_well: ['pit_born'],
    power_strike: ['infernal_strike'], brawn: ['demonic_might'], combat_training: ['demonic_might'],
    vicious_mockery: ['honeyed_word'], enthrall: ['seduce'], bardic_lore: ['devils_charm'],
    drain_strike: ['hellfire_drain'],
  },
  celestial: {
    devotion: ['seraphic_grace'], holy_smite: ['radiant_lance'], light_healing: ['angels_touch'], bless: ['wings_of_shelter'],
    smite_evil: ['heavens_wrath'], power_strike: ['radiant_blow'], combat_training: ['host_discipline'],
    magic_arrow: ['light_mote'], guard: ['guardian_wings'],
  },
  fallen: {
    devotion: ['unheard_prayers'], holy_smite: ['ruin_lance'], bless: ['wings_of_ash'], power_strike: ['ruinous_blow'],
    combat_training: ['fallen_discipline'], magic_arrow: ['mote_of_ruin'], guard: ['black_feather_guard'],
  },
  beast: {
    power_strike: ['maul'], shove: ['shoulder_slam'], combat_training: ['predator_hide'], weapon_mastery: ['honed_claws'],
    cleave: ['raking_claws'], charge: ['predators_leap'], brawn: ['great_bulk'], whirlwind: ['thrash'],
    rage: ['primal_rage'], two_weapon: ['frenzied_claws', 'thick_skinned', 'honed_claws'], two_weapon_mastery: ['honed_claws'],
    ki_strike: ['beast_ki'],
  },
  strange: {},
};

// ---------------- What only one people learns ----------------
export const RACE_POOLS = {
  orc: { rage: ['orc_blood_fury', 'war_frenzy'], bloodlust: ['orc_bloodlust', 'gorge_on_battle'], 'berserker:two_weapon': ['great_weapon_grip'] },
  troll: { bloodlust: ['troll_hide'], brawn: ['troll_hide'] },
  ogre: { bloodlust: ['troll_hide'], brawn: ['troll_hide'] },
  minotaur: { charge: ['horns_down'] },
  bafolk: { charge: ['horns_down'] },
  quagoa: { combat_training: ['ore_hide'], charge: ['tunnel_rush'], brawn: ['ore_hide'] },
  lizardman: { shove: ['tail_slap'] },
  naga: { shove: ['tail_slap'], unarmored: ['coiled_stance'], ki_strike: ['coil_crush'] },
  dragonoid: { shove: ['tail_slap'], combat_training: ['dragon_scale_guard'] },
  birdman: { shove: ['feather_storm'], keen_eye: ['hawk_sight'], aimed_shot: ['stoop_shot'] },
  insectoid: { shove: ['pincer_snap'], two_weapon: ['four_armed_style'], combat_training: ['carapace_guard'] },
  zern: { shove: ['pincer_snap'], combat_training: ['carapace_guard'] },
  werewolf: { shove: ['wolfs_jaw'], rage: ['moonlit_frenzy'] },
  vampire: { light_healing: ['blood_siphon', 'siphon_life'], devotion: ['blood_sacrament', 'unholy_devotion'], bless: ['crimson_communion'] },
  death_knight: { taunt: ['grave_challenge'] },
  dullahan: { taunt: ['grave_challenge'], combat_training: ['headless_vigil'] },
  succubus: { nimble: ['temptress_grace'] },
  frost_dragon: { charge: ['wing_dive'], power_strike: ['crushing_jaws', 'maul'], magic_arrow: ['rime_bolt'], arcane_well: ['dragon_mana'] },
  magical_beast: { shove: ['tail_whip'], devotion: ['old_wood_blessing'] },
  automaton: { snipe: ['calculated_shot'], firearms: ['targeting_array'], combat_training: ['reinforced_frame'], ability_boost: ['overdrive'] },
  slime: { ki_strike: ['acid_palm'], nimble: ['gel_body'], cleave: ['slow_digestion'], backstab: ['dissolving_touch'], combat_training: ['gel_body'] },
  doppelganger: { bardic_lore: ['mimicry'], smoke_bomb: ['borrowed_face'], arcane_well: ['stolen_spell'] },
  brain_eater: { arcane_well: ['devoured_knowledge'], magic_arrow: ['mind_spike'], backstab: ['brain_tap'] },
};

// The three a slot offers this race (before energy swaps and hands): race first, then kin, then anyone's.
// Only ids of the same kind as the slot's own count (a passive is rolled against passives, a skill against skills),
// so a layer can name the same id for several slots without a passive ever turning up in a skill's roll.
export function poolFor(race, cls, id, ABILITIES) {
  const kin = kinOf(race), passive = ABILITIES[id]?.kind === 'passive';
  const fits = (x) => ABILITIES[x] && (ABILITIES[x].kind === 'passive') === passive;
  const layers = [RACE_POOLS[race], KIN_POOLS[kin]].map((L) => L?.[`${cls}:${id}`] || L?.[id] || []);
  // a racial line's own two others come first of anything (data/roll_racial.js): they are that race's alone
  const own = RACIAL_POOLS[`${cls}:${id}`] || RACIAL_POOLS[id];
  const out = [];
  for (const x of [...(own || []), ...layers[0], ...layers[1], ...(POOLS[`${cls}:${id}`] || POOLS[id] || [id])]) if (fits(x) && !out.includes(x)) out.push(x);
  return out;
}
