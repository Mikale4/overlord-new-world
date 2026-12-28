// What every skill, spell and art looks like in battle (#368): worked out from what it is. No drawing here, only the
// choosing (tests/spellooks.test.mjs); render/forms.js has the pieces and game/spectacle.js puts them together.
//
// The owner: "A lot of them share this very placeholderish, genericish, small animation... I want spectacular",
// "Just like how they are in the anime. Or in a light novel", and for what the story never shows, "appropriate
// renditions of your own... in theme with Overlord."
//
// lookOf(id, ability) -> { form, el, circle, rank, seed, hits }
//   form    what happens: 'dragon', 'pillar', 'spikes', 'bite'... (one method each in game/spectacle.js)
//   el      its colours (EL below): the element, or what its name says it is made of (blood, bone, stone, shadow, stars)
//   circle  the kind of magic circle its user stands in, by its school (null: none, for arms and beasts)
//   rank    how great it is, 0 (a plain blow) to 4 (super-tier): how big, how long, and how dark the world goes
//   seed    its own number, so two skills of the same form still differ in their circle, count and slant
//
// SIGN: the famous ones, by hand. Those marked (story) are drawn the way the story describes them, in our own shapes;
// the rest of the list, and every form below, is this game's own.
import { ABILITIES } from './abilities.js';
import { TOMB_LOOKS } from './tombkits.js';
import { HELLSING_LOOKS } from './hellsing.js';
import { OVERHAUL } from './overhaul.js';

// main, light, deep (what is dark in it), and the colours of its solid bits
export const EL = {
  fire: { a: 0xff6a1e, b: 0xffd668, c: 0x5a1406, s: [0x3a2620, 0x5a2a1a, 0xff8a2a] },
  hellfire: { a: 0xff2a1a, b: 0xff9a4a, c: 0x140408, s: [0x1a0a0c, 0x3a0a0a, 0xff3a1a] },
  cold: { a: 0x7ad8ff, b: 0xf0fcff, c: 0x1a4a7a, s: [0xc8f2ff, 0x8ad8f8, 0xffffff] },
  lightning: { a: 0x8ab8ff, b: 0xffffff, c: 0x1a2a6a, s: [0xe0ecff, 0xa8c8ff, 0xffffff] },
  holy: { a: 0xffdc7a, b: 0xfffbe6, c: 0x7a5a1a, s: [0xfff4c8, 0xffe08a, 0xffffff] },
  negative: { a: 0x8a3aff, b: 0xd0a0ff, c: 0x12061e, s: [0x2a1040, 0x4a2070, 0x160820] },
  shadow: { a: 0x5a4ab0, b: 0xa8a0e8, c: 0x08060e, s: [0x14101e, 0x241c38, 0x0a0810] },
  arcane: { a: 0x5a9aff, b: 0xd8e8ff, c: 0x101c4a, s: [0x7ab0ff, 0x4a7ae0, 0xd8e8ff] },
  acid: { a: 0x9aff2a, b: 0xe8ffa0, c: 0x1e3a06, s: [0x8ae02a, 0x5ab01a, 0xc8ff6a] },
  poison: { a: 0x7ac84a, b: 0xd0f0a0, c: 0x24341a, s: [0x6aa03a, 0x8a5aa0, 0x4a6a2a] },
  sonic: { a: 0xff8ad0, b: 0xffe0f4, c: 0x4a1a4a, s: [0xffb0e0, 0xe070c0, 0xffffff] },
  nature: { a: 0x7ad04a, b: 0xe0f8b0, c: 0x1e3a14, s: [0x4a7a2a, 0x6a4a2a, 0x8ac04a] },
  spirit: { a: 0x5ae0d0, b: 0xd8fff8, c: 0x0e3a3e, s: [0x8af0e0, 0x4ab0a8, 0xe0fffa] },
  blood: { a: 0xe01a2a, b: 0xff8a8a, c: 0x2a0408, s: [0x8a0e18, 0x5a0810, 0xc02030] },
  bone: { a: 0xc8b8e8, b: 0xf8f0e0, c: 0x2a2438, s: [0xe8e0c8, 0xb8b09a, 0x8a8470] },
  stone: { a: 0xb8bcc4, b: 0xf0f2f6, c: 0x3a3c44, s: [0x8a8e94, 0x6e7278, 0xa8acb2] },
  earth: { a: 0xe0a850, b: 0xffe6b0, c: 0x3a2a18, s: [0x7a6a54, 0x5a4a38, 0x9a8a70] },
  wind: { a: 0xb0f0d8, b: 0xffffff, c: 0x2a4a4a, s: [0xe0f4ec, 0xc0e0d8, 0xffffff] },
  star: { a: 0x9a8aff, b: 0xfff8d8, c: 0x0c0a2a, s: [0x4a4070, 0xfff0b0, 0x6a5aa0] },
  steel: { a: 0xe8ecff, b: 0xffffff, c: 0x3a4050, s: [0xd0d8e8, 0xa0a8b8, 0xffffff] },
  ki: { a: 0x6ae8ff, b: 0xf0feff, c: 0x124a5a, s: [0xa0f0ff, 0x60c0e0, 0xffffff] },
  gold: { a: 0xffb83a, b: 0xfff0c0, c: 0x5a3a0a, s: [0xe8a83a, 0xc08020, 0xfff0c0] },
  trick: { a: 0xf06ad8, b: 0xffe0fa, c: 0x24204a, s: [0xffffff, 0xd42a45, 0x1e2260] },
  // cursed energy and techniques (data/kits/guest_gojo.js, guest_sukuna.js): Blue, Red, the two together, the Void, and Sukuna's own
  lapse: { a: 0x1a5cff, b: 0xbfe0ff, c: 0x04123e, s: [0x3a78ff, 0x9cc4ff, 0x16308a] },
  reversal: { a: 0xff0a28, b: 0xff8a96, c: 0x3c0208, s: [0xff3a3a, 0xc00a1a, 0xffb0a0] },
  hollow: { a: 0x9a24ff, b: 0xf0c8ff, c: 0x1c0440, s: [0xb050ff, 0x6a10d8, 0xf4dcff] },
  void: { a: 0x7ea2ff, b: 0xffffff, c: 0x05030f, s: [0xe8f0ff, 0x5a6ad8, 0x141030] },
  curse: { a: 0xd8102e, b: 0xff7a80, c: 0x120204, s: [0x2a0508, 0x0c0204, 0xe0324a] },
};
const DTYPE = { fire: 'fire', cold: 'cold', lightning: 'lightning', holy: 'holy', negative: 'negative', arcane: 'arcane', acid: 'acid', poison: 'poison', sonic: 'sonic', slash: 'steel', pierce: 'steel', blunt: 'earth', true: 'star' };
const SCHOOL = { arcane: 'arcane', divine: 'holy', worship: 'holy', nature: 'nature', necro: 'negative', song: 'sonic', spirit: 'spirit', ki: 'ki', alchemy: 'acid', trick: 'trick', martial: 'steel', monster: 'blood', racial: 'gold' };
// a sorcerer's cursed energy draws no letters and no stars on the ground: it only burns there (render/forms.js 'cursed')
const CURSED = /^g[baw]_((gojo|sukuna)_|six_|curse_sorcerer|infinity|reversal_red|lapse_blue|hollow_purple|cleave|dismantle|ten_shadows|mahoraga|world_cutting)/;
const CIRCLE = { arcane: 'arcane', divine: 'holy', worship: 'holy', nature: 'nature', necro: 'dark', song: 'song', spirit: 'spirit', trick: 'trick' };

// ------------------------------------------------------------------------------------- the famous ones, by hand
const S = (form, el, rank = 0) => ({ form, el, rank }); // rank: drawn at least this great
export const SIGN = {
  // super-tier, and what shakes the world
  fallen_down: S('fallen', 'holy'),                    // (story) a blinding column that burns everything inside it, and a crater
  ia_shub_niggurath: S('blackrain', 'shadow'),         // (story) they drop where they stand; a black sphere hangs over them and comes down
  creation: S('remake', 'star'), end_of_earth: S('quake', 'earth'), judgement_of_osiris: S('scales', 'gold'), sword_of_damocles: S('greatsword', 'steel'),
  wind_of_corruption: S('vortex', 'negative'), malevolent_locust: S('swarm', 'poison'), dark_dream: S('dream', 'shadow'),
  wish_upon_a_star: S('wish', 'star'), wish_upon_star: S('wish', 'star'), pantheon: S('descend', 'holy'), pandemonium: S('pit', 'hellfire'),
  painted_world: S('painting', 'star'), // a scroll that opens over the field, and one painted country after another until it stops at the worst
  downfall: S('erase', 'star'), ouroboros_downfall: S('erase', 'star'), longinus_erase: S('erase', 'holy', 4), ouroboros_erase: S('erase', 'star', 4),
  // tier magic
  reality_slash: S('cut', 'arcane'),                   // (story) space itself is cut, and what stood in it
  grasp_heart: S('heart', 'negative'),                 // (story) the caster closes a hand on a phantom of the heart
  dragon_lightning: S('dragon', 'lightning'), chain_dragon_lightning: S('dragon', 'lightning'), // (story) lightning in the shape of a dragon
  negative_burst: S('nova', 'negative'),               // (story) a wave of black light out of the caster
  hellflame_spell: S('ignite', 'hellfire'), hellflame: S('ignite', 'hellfire'), // (story) a small black flame, and then all of them burning
  body_of_effulgent_beryl: S('ward', 'nature'),        // (story) the caster shines green
  black_hole: S('blackhole', 'shadow'), implosion: S('implode', 'arcane'), ginnungagap_rift: S('blackhole', 'star'), ouroboros_rift: S('blackhole', 'star'),
  time_stop: S('clock', 'arcane'), time_slip: S('clock', 'arcane'), doom_count: S('clock', 'negative'),
  holy_smite: S('pillar', 'holy'), uriel: S('pillar', 'holy'), meteor_fall: S('meteor', 'fire'), vermilion_nova: S('pillar', 'hellfire'), napalm: S('pillar', 'fire'),
  phoenix_flame: S('bird', 'fire'), flamewing: S('bird', 'fire'), explosion: S('burst', 'fire'), death: S('reaper', 'negative'), true_death: S('reaper', 'shadow'),
  zoltraak: S('beam', 'arcane'), tempest_beelzebuth: S('swarm', 'shadow'), sunlight: S('sun', 'holy'), sp_sun_verdict: S('sun', 'holy'), sp_dawn: S('sun', 'holy'), dawnlight: S('sun', 'holy'),
  spiritual_hammer: S('hammer', 'holy'), prismatic_ray: S('beam', 'star'), light_mote: S('orb', 'holy'), wall_of_skeleton: S('spikes', 'bone'), fly: S('wings', 'wind'), mirror_image: S('veil', 'arcane'),
  // arms
  sixfold_slash: S('multi', 'gold', 3),                   // (story) six cuts of light at once
  instant_slash: S('draw', 'steel'), divine_skill_single_flash: S('draw', 'holy'), instantaneous_flash: S('draw', 'steel'), issen: S('draw', 'steel'),
  nail_clipper: S('multi', 'steel'), billion_blades_storm: S('multi', 'star'), savior_last_blow: S('slam', 'star'), hundred_hands: S('fists', 'gold'), starpiercer_charge: S('thrust', 'star'),
  skyrender_cleave: S('crescent', 'wind'), worldsunder_quake: S('slam', 'earth'), last_toll_peal: S('bell', 'gold'), tithe_reap: S('reaper', 'negative'), horizon_sweep: S('crescent', 'star'),
  myriad_star_storm: S('arrowrain', 'star'), moonless_volley: S('arrowrain', 'shadow'), hundredwind_volley: S('arrowrain', 'wind'), farstar_fall: S('arrowrain', 'star'),
  heartbreak: S('heart', 'blood'), dragon_breath: S('breath', 'fire'), rime_breath: S('breath', 'cold'),
  // Trap Trick's: cards, strings and stage tricks (her own game's things, render/ttprops.js)
  spade_edge: S('cards', 'trick'), club_knock: S('cards', 'trick'), show_hand: S('cards', 'trick'), deal_fate: S('cards', 'trick'), jugglers_volley: S('cards', 'trick'), hat_trick: S('cards', 'trick'), hex_card: S('cards', 'trick'),
  dead_mans_hand: S('cards', 'negative'), fifty_two_pickup: S('cardrain', 'trick'), bad_beat: S('cardrain', 'trick'), pratfall: S('cardrain', 'trick'), off_with_their_heads: S('greatsword', 'trick'), grand_finale: S('fireworks', 'trick'),
  marionette_strings: S('strings', 'trick'), dance_puppet: S('strings', 'trick'), puppet_strings: S('strings', 'shadow'), ring_the_bell: S('bell', 'gold'),
  all_mad_here: S('dream', 'trick'), mistress_of_illusions: S('dream', 'trick'), heart_mend: S('heal', 'trick'), raise_dead: S('revive', 'holy'), elixir_of_life: S('revive', 'gold'), summon_riku: S('ghosts', 'holy'), summon_dragon: S('gate', 'fire'), tea_party: S('healrain', 'trick'), royal_decree: S('halo', 'trick'),
  // the eight new weapon kinds (data/newlegends.js)
  ...(OVERHAUL ? {
    first_morning_rise: S('sun', 'holy'), no_return_thrust: S('thrust', 'star'), worlds_autumn_fall: S('reaper', 'nature'), sunchaser_cast: S('sun', 'fire'),
    worldforge_strike: S('slam', 'fire'), held_moment_stop: S('clock', 'star'), elsewhere_fold: S('cut', 'star'), curtainfall_bow: S('spin', 'gold'),
    long_lunge: S('thrust', 'cold'), thrown_rubbish: S('blade', 'steel'),
    // the guns' World weapons and their guardians (data/gunlegends.js)
    seventh_chamber_fan: S('scatter', 'star'), threshold_stand: S('nova', 'shadow'), thousand_yard_shot: S('powershot', 'arcane'), another_thing_rant: S('bolts', 'lightning'), last_order_fire: S('arrowrain', 'fire'), full_stop_shot: S('blackhole', 'star'),
    marked_card: S('cards', 'gold'), shown_out: S('grip', 'shadow'), heart_shot: S('powershot', 'blood'), sold: S('scatter', 'gold'), dry_fire: S('thrust', 'steel'), picks_up_a_pin: S('sweep', 'earth'),
    // the World shield and its guardian (data/shieldlegends.js)
    room_for_everybody: S('ward', 'gold'), sits_down: S('slam', 'earth'),
  } : {}),
  // the Great Tomb's own, at full strength (data/tombkits.js)
  // Hellsing's own (data/hellsing.js)
  ...Object.fromEntries(Object.entries(HELLSING_LOOKS).map(([id, [form, el, rank]]) => [id, S(form, el, rank)])),
  ...Object.fromEntries(Object.entries(TOMB_LOOKS).map(([id, [form, el, rank]]) => [id, S(form, el, rank)])),
};

// --------------------------------------------------------------------------- what a name says it is made of
const MADE = [
  ['hellfire', /hell|infernal|brimstone|cinder|(^|_)pit(_|$)|imps?_/], ['blood', /blood|crimson|sanguine|vampir|thirst/], ['bone', /bone|skelet|skull|ossuary/],
  ['shadow', /shadow|umbral|night|eclipse|darkness/], ['star', /star|moon|lunar|aeon|cosmic/], ['wind', /wind|gust|gale|downdraft|hurricane/],
  ['earth', /stone|rock|earth|boulder|mud|mountain|quake|cave_in|crag|ore_|gem_|mithril/], ['cold', /frost|ice|icy|rime|glacier|glacial|winter|snow|chill|cold_|_cold|freez/],
  ['fire', /fire|flame|ember|burn|sear|lava|scorch|magma/], ['lightning', /thunder|lightning|shock|storm_breath|static/], ['acid', /acid|bile|corro|caustic|dissolv|digest/],
  ['poison', /poison|venom|plague|rot|spore|toxi|blight|fester|swamp|carrion/], ['holy', /holy|heaven|radiant|divine|angel|light(?!n)|halo|virtue|judge?ment|smite|oath|grace|bless/],
  ['negative', /grave|death|dead|undead|soul|ghoul|unholy|profane|dark|ruin|corpse|curse|necro|reap|doom|fallen/], ['spirit', /spirit|ghost|spectral|ancest|phantom|totem/],
  ['nature', /thorn|bramble|root|wood|leaf|vine|nettle|rose|forest|beast|wild|bark/],
];

// ------------------------------------------------------------------- what its name says it does, by its kind
const HARM = [
  ['bell', /knell|toll|funeral/], ['sun', /sun(?!der)|dawn|daybreak/], ['dragon', /wyrm_nova|dragonfire|draconic_word/],
  ['meteor', /meteor|starfall|avalanche|rockslide|cave_in|boulder|rockfall/], ['rain', /rain|hail|ashfall|shattering|feather_storm|_front$/],
  ['swarm', /swarm|locust|flies|bat_|insect|stinging/], ['vortex', /storm|tempest|maelstrom|cyclone|whirl|vortex|blizzard|squall|gale|tornado|wind(?!_blade)|draft/],
  ['blackhole', /rift|void|gravity|abyss/], ['hand', /grasp|hand|grip|grab|clutch|chill|touch/],
  ['strings', /string|puppet|marionette|unravel/], ['chains', /chain|bind|shackle|snare|coil|seal|suppress|lock|glue|sink|entangle|mire/],
  ['spikes', /thorn(?!_lash)|spikes|bramble|root|call_of_the_wood|earth_surge|glacial|mud/], ['quake', /quake|tremor|stomp|slam/],
  ['reaper', /reap|ending|herald|death_rattle|last_rites|deathly|sentence|the_name/], ['drain', /siphon|drain|drink|leech|devour|feast/],
  ['pillar', /pillar|smite|light_of|verdict|wrath|judg|rebuke|unmaking|descent|banish|purif|holy_light/],
  ['breath', /breath|spray|cough|spit|exhale/], ['wave', /wave|tide|flood|lava|wall_of|_wall|gust|shove/],
  ['mind', /mind|thought|psychic|brain|dream|charm|enthrall|sleep|illus|mesmer|hypno|amnesia|obey|seduce|beguile|honeyed|friendly|doubt|maze|lost|lullaby|drows|intent|allure/],
  ['voice', /scream|wail|shriek|howl|roar|cry(?!s)|banshee|note|word|chord|mantra|shout|bellow|hiss|verse|dirge|requiem|sermon|mockery|refrain|lament|discord|echo|snarl|taunt|challenge|command|song|shame|hum$|finale|whisper/],
  ['gaze', /gaze|eye|glare|glint|stare|regard|glance|presence|awe|spray|sway|sight|disdain|scent|prey|trophy|hunt/],
  ['sigil', /hex|curse|doom|brand|mark|despair|fear|dread|terror|weak|enfeeble|misfortune|silenc|duel|slow|spite|ash_on|pact/],
  ['cloud', /cloud|gas|fog|mist|pollen|spore|smoke|miasma|fever|pheromone|powder|grease|venom|corros|pall|whiteout/],
  ['lance', /lance|spear|javelin|spike|needle|bolt|stake|horn|slug|fang|feather|barb/], ['beam', /beam|ray|mana_howl|halo|lash/], ['darts', /dart|shard|arrow|missile|chitin|scale|stone_round/],
  ['ball', /ball|bubble|globe|flask|orb|mote|wisp|sphere/], ['burst', /burst|explo|blast|nova|mine|discharge|crush|clap|flare/],
];
const MELEE = [
  ['breath', /breath|cloud|cough/], ['drain', /drain|drink|kiss|vampir|soul_rend/], ['bite', /bite|fang|jaw|gnaw|maw|mandible|devour|engulf|gorge|gnash|digest|dissolv|smother|snap|beak/],
  ['claw', /claw|rake|rend|talon|scratch|maul|rip$|gut|disembowel|thrash|savage|feral|paw|pounce/], ['grip', /grab|constrict|coil|choke|squeeze|grip|hold|hug|bind|embrace|grapple|grasp|grasping|limbs|lash_of|hook/],
  ['multi', /flurry|nail_clipper|storm|blades|frenzy|rampage/],
  ['draw', /iaijutsu|draw|instant|flash|issen|ichi|nukitsuke|swallow|_giri|passing|unreturning|mine_uchi|oroshi/],
  ['smite', /smite|judge?ment|oath|heaven|radiant|holy|wrath|divine/], ['spin', /whirl|spin|cyclone|reaving|aura/],
  ['fists', /fist|palm|punch|knuckle|ki_|kick|nerve|backhand|headbutt|low_blow|beast_ki/], ['dash', /charge|rush|dash|dive|leap|ram$|ride|cut_and_run|running|scurry|tunnel|ambush|through/],
  ['sweep', /tail|sweep|lash|whip|hamstring|leg_|trip|hoof|buffet|knee|ankle|wing/], ['slam', /stomp|slam|smash|quake|shaker|earth|crush|hammer|splitter|chop|cleaver|skull|pound|mace|tree|crack|swing|icefall|basher|bash|trample|axe/],
  ['thrust', /thrust|pierc|sting|skewer|stab|tsuki|lance|gore|horn|shiv|needle|spike|throat|assassinat|poison_blade|tusk|stiletto|knife/], ['crescent', /cleave|cut|slash|blade|edge|reap/],
];
const SHOT = [
  ['arrowrain', /volley|barrage|storm|suppress|plunging|plummeting|fall$/], ['scatter', /scatter|splinter|grape|twin|fan_|rolling|sixfold|barrels|frame_/],
  ['boulder', /boulder|hurl|toss|throw|slam|shove/], ['powershot', /pierc|snipe|rifled|execution|killing|heavy|dead|purif|doom|armour|calculated|patient|aimed|still|unshaking|load/],
];
const HELP = [
  ['clock', /time_|clock/], ['wings', /wing|feather|angel|flying/], ['wish', /wish|miracle/], ['moon', /moon|lunar/], ['sun', /sun(?!der)|dawn/],
  ['rage', /rage|fury|frenzy|war_|blood|berserk|fetish|primal|paint|overdrive|overclock|spite|herd|stampede|beast_command/],
  ['veil', /mist|smoke|shadow|veil|cloak|invis|vanish|fade|blur|camouf|unknowable|fog|night|sink|hidden|crouch|stalk|quiet|silent|stolen|borrow|mirror|double|false|crack|bats|after|phantom/],
  ['ward', /shield|ward|barrier|aegis|guard|wall|armour|armor|skin|shell|fortress|plating|bulwark|hide|carapace|harden|protect|shelter|resist|umbrella|horn|bone|iron|scale|mantle|coil|brace|stabil|sanctu|frame|body/],
  ['swift', /haste|quick|flow|stride|speed|slip|evasion|swift|wind|rabbit|bunny|dexter|counter|steps|accel/],
  ['song', /hymn|song|ballad|march|chant|anthem|psalm|choir|chorus|crescendo|battle_|hum|litany|whistle|roar|howl|shout|cry|bellow|rally|call|gibber|courage/],
  ['halo', /light|halo|bless|grace|favou?r|faith|virtue|holy|consecrate|divine|prayer|oath|communion|intercess|steadfast|decree|crown|king|lord|royal|pride|exalt/],
  ['focus', /eye|sense|focus|mind|sight|magic|optic|lock|protocol|core|mental|twin_|triplet|maxim|widen|penetr|possib|enchant|mana/],
  ['power', /strength|might|vigou?r|giant|ability|potential|tonic|draught|elixir|perfect|boost|power|regener|vital|renew|unbroken|surge/],
];
const MEND = [
  ['revive', /raise|resurrect|return|revive|requiem|miracle|embalm/], ['cleanse', /cure_|clean|purge|clear|toxin|disease|smelling|absolut|rest$/], ['wings', /angel|feather/], ['moon', /moon|lunar/],
];
const SUMMON = [
  ['descend', /angel|dominion|good/], ['pit', /hell|imp$|evil|hound|fire/], ['graves', /undead|skelet|bone|ghoul|dead|death_knight|wraith|archer|shield_bearer/], ['wild', /wolf|boar|pack|elf/], ['ghosts', /spirit|ancestor|einherjar|riku/],
];
// A spell of the class tree whose name says nothing of what it looks like ("Overdue", "As Foretold"): what its class
// works with. [form, colours]; which of them, by the spell's own number.
const BY_CLASS = {
  jb_red: [['darts'], ['lance', 'star'], ['beam', 'blood']], ja_magic_sword: [['lance'], ['blade', 'arcane']], ja_sage: [['sigil'], ['beam', 'gold'], ['pillar', 'arcane']], jw_archsage: [['beam', 'gold'], ['pillar', 'arcane']],
  jb_seer: [['gaze', 'star'], ['orb', 'star'], ['mind']], ja_prophet: [['pillar', 'gold'], ['voice', 'gold'], ['gaze', 'holy']], jw_oracle: [['pillar', 'gold'], ['reaper', 'gold']],
  ja_stargazer: [['meteor', 'star'], ['darts', 'star'], ['pillar', 'star']], jw_star_magician: [['meteor', 'star'], ['pillar', 'star']], ja_fortune: [['burst', 'gold'], ['darts', 'gold'], ['orb', 'gold']], jw_fateweaver: [['strings', 'gold'], ['darts', 'gold'], ['orb', 'gold']],
  ja_chronomancer: [['clock'], ['clock', 'star'], ['implode', 'gold']], jw_time_lord: [['clock', 'star'], ['implode', 'star']], ja_illusionist: [['mind'], ['dream', 'spirit'], ['mind', 'trick']], jw_dreamweaver: [['dream', 'star'], ['dream', 'spirit']],
  ja_warlock: [['darts', 'negative'], ['sigil', 'hellfire'], ['hand', 'hellfire']], ja_apothecary: [['ball', 'poison'], ['ball', 'nature']], jw_brewmaster: [['ball', 'blood'], ['ball', 'gold']],
  ja_transmuter: [['spikes', 'steel'], ['implode', 'gold']], jw_worldshaper: [['implode', 'star'], ['spikes', 'gold']], ja_philosopher: [['burst', 'gold'], ['orb', 'gold']], ja_artificer: [['burst', 'star'], ['darts', 'star']], jw_forgemaster: [['darts', 'star'], ['burst', 'gold']],
  ra_gifted: [['orb', 'gold'], ['burst', 'star'], ['voice', 'star']], ra_high: [['orb', 'star'], ['lance', 'star'], ['beam', 'nature']], ra_runesmith: [['sigil', 'gold'], ['burst', 'gold']], ra_dragon_sage: [['breath', 'arcane']], ra_elder_lich: [['skull', 'arcane']],
  ra_phantom_mage: [['skull', 'spirit'], ['orb', 'spirit'], ['hand', 'spirit']], rw_specter: [['hand', 'spirit'], ['skull', 'spirit']], ra_mage_frame: [['beam', 'gold'], ['darts', 'gold'], ['burst', 'arcane']], rw_arcane_core: [['beam', 'star'], ['burst', 'star']],
  ga_mana_specialist: [['lance', 'star'], ['orb', 'star']], gw_ancient_magus: [['beam', 'star']], ga_demonbane: [['lance', 'holy'], ['darts', 'steel']], gb_scholar: [['sigil'], ['orb', 'gold']], ga_researcher: [['burst', 'star']], gw_grand_magus: [['pillar', 'star']],
  ga_grimoire_collector: [['sigil', 'gold'], ['darts', 'gold']], gw_living_library: [['pillar', 'gold']], gb_theorist: [['implode'], ['lance'], ['sigil', 'star']], ga_dispelling: [['strings', 'arcane'], ['implode', 'star']], gw_transcendent: [['pillar', 'star']], ga_spell_architect: [['spikes', 'arcane']],
  ga_magic_disruptor: [['implode', 'negative'], ['strings', 'negative']], gw_spell_eater: [['blackhole', 'negative']],
  gb_magician: [['cards', 'trick']], ga_fate_dealer: [['cards', 'trick']], gw_paradox_magician: [['clock', 'trick']], gb_arcane_harlequin: [['burst', 'trick']], gb_phantom_illusionist: [['mind', 'trick'], ['dream', 'trick'], ['orb', 'trick']], ga_masquerade: [['mind', 'trick'], ['gaze', 'trick']], gw_mistress_illusions: [['dream', 'trick']], ga_phantom_puppeteer: [['strings', 'trick']],
  ca_alley_hunter: [['darts', 'shadow']], ca_lucky_cat: [['burst', 'gold']], cw_nine_lives: [['gaze', 'spirit']],
  ga_split_slime: [['ball', 'cold']], gb_predator: [['drain', 'shadow'], ['blackhole', 'shadow'], ['hand', 'shadow']], ga_gluttony: [['blackhole', 'shadow'], ['drain', 'shadow'], ['swarm', 'shadow']], gw_beelzebuth: [['blackhole', 'negative']], ga_soul_taker: [['skull', 'spirit'], ['drain', 'spirit']], gw_harvest_king: [['reaper', 'spirit']],
  gb_great_sage: [['beam', 'gold'], ['sigil', 'star'], ['orb', 'gold']], ga_skill_fuser: [['burst', 'star'], ['implode', 'star']], gw_raphael: [['beam', 'gold']], ga_covenant_keeper: [['implode', 'holy']], gw_uriel: [['implode', 'holy']],
};
const first = (T, s) => T.find(([, re]) => re.test(s))?.[0] || null;

export function seedOf(id) { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; }

export function rankOf(A) {
  if (!A) return 0;
  if (A.superTier || A.worldPower || A.tier >= 10) return 4;
  if (A.tier) return A.tier >= 7 ? 3 : A.tier >= 4 ? 2 : 1;
  if (A.uq || A.wish || (A.cd ?? 0) >= 6 || A.uses === 1) return 3;
  return (A.cd ?? 0) >= 3 || (A.power ?? 0) * (typeof A.hits === 'number' ? A.hits : 1) >= 1.7 ? 2 : 1;
}

const CACHE = new Map();
export function lookOf(id, A = ABILITIES[id]) {
  const had = CACHE.get(id);
  if (had && had.A === A) return had.L;
  const L = make(String(id), A || {});
  CACHE.set(id, { A, L });
  return L;
}
function make(id, A) {
  const by = SIGN[id] || SIGN[A.pawOf] || (A.fx && S(...A.fx)), s = id.toLowerCase(), hits = typeof A.hits === 'number' ? A.hits : 1;
  const magic = !!A.tier || ['spell', 'debuff', 'heal', 'summon', 'buff', 'utility'].includes(A.kind);
  let el = by?.el || elementOf(s, A);
  const circle = magic && CURSED.test(A.by || '') ? 'cursed' : magic && CIRCLE[A.school] ? (el === 'blood' ? 'blood' : A.worship === 'chant' ? 'song' : CIRCLE[A.school]) : null;
  let form = by?.form || formOf(s, A, el, hits);
  const own = !by && form === 'orb' && el === 'arcane' && BY_CLASS[A.by];
  if (own) { const [f, e] = own[seedOf(s) % own.length]; form = f; el = e || el; }
  if (form === 'swarm' && el === 'steel') el = 'shadow'; // (a cloud of living things is dark, whatever it bites with)
  return { id, form, el, circle, rank: id === 'attack' ? 0 : Math.max(rankOf(A), by?.rank || 0), seed: seedOf(id), hits };
}
function elementOf(s, A) {
  const made = first(MADE, s), d = DTYPE[A.dtype];
  if (A.kind === 'heal') {
    if (made === 'negative' || made === 'shadow' || A.energy === 'negative') return 'negative';
    return ['star', 'nature', 'spirit', 'wind', 'blood'].includes(made) ? made : A.school === 'nature' || A.school === 'spirit' || A.school === 'song' ? SCHOOL[A.school] : 'holy';
  }
  // what it does the harm with is its colour, and its name can only say more about it
  if (d && d !== 'steel' && d !== 'earth') {
    const near = { fire: ['hellfire', 'blood'], negative: ['shadow', 'bone', 'blood'], holy: ['star'], arcane: ['star', 'shadow', 'blood', 'spirit', 'negative'], cold: ['star', 'spirit'], poison: ['blood'], sonic: ['spirit', 'negative'], star: ['holy', 'negative'] }[d] || [];
    return near.includes(made) ? made : d;
  }
  return made || d || SCHOOL[A.school] || 'arcane';
}
function formOf(s, A, el, hits) {
  const wide = (A.aoe || 0) > 0, k = A.kind;
  if (k === 'summon') return first(SUMMON, s) || ({ necro: 'graves', divine: 'descend', nature: 'wild', spirit: 'ghosts' }[A.school] || 'gate');
  if (k === 'heal') return first(MEND, s) || (wide ? 'healrain' : el === 'negative' ? 'darkheal' : 'heal');
  if (k === 'buff' || k === 'utility') return first(HELP, s) || ({ martial: 'power', song: 'song', divine: 'halo', worship: 'halo', nature: 'ward', spirit: 'song', ki: 'power', trick: 'veil', necro: 'veil' }[A.school] || (seedOf(s) % 2 ? 'focus' : 'power'));
  if (s === 'attack') return 'plain';
  if (k === 'ranged') return first(SHOT, s) || (wide ? 'arrowrain' : hits >= 3 ? 'scatter' : 'shot');
  if (k === 'melee') {
    if (hits >= 3 && !/claw|bite|fang|talon|palm|fist|hands/.test(s)) return 'multi';
    const f = first(MELEE, s);
    if (wide && (!f || f === 'crescent' || f === 'sweep')) return f === 'sweep' ? 'sweep' : 'spin';
    if (f) return f;
    if (A.charge) return 'dash';
    if (A.lifesteal) return 'drain';
    return { blunt: 'slam', pierce: 'thrust', slash: 'crescent', holy: 'smite' }[A.dtype] || (A.school === 'ki' ? 'fists' : ['crescent', 'thrust', 'slam'][seedOf(s) % 3]);
  }
  // magic, and anything else sent at a foe: the ground it covers has the last word
  let f = first(HARM, s);
  if (A.line && !['beam', 'wave', 'breath', 'dragon', 'chains'].includes(f)) f = { fire: 'wave', hellfire: 'wave', cold: 'spikes', earth: 'spikes', sonic: 'voice', acid: 'breath', poison: 'breath' }[el] || 'beam';
  if (A.cone && !['voice', 'mind', 'gaze'].includes(f)) f = 'breath';
  if (wide) f = { lance: 'rain', darts: 'rain', hand: 'hands', drain: 'nova', beam: 'nova', breath: 'cloud', ball: 'burst', crescent: 'rain' }[f] || f;
  else f = { rain: 'darts', cloud: 'ball', quake: 'spikes', nova: 'burst' }[f] || f;
  if (!A.power && ['ball', 'lance', 'darts', 'pillar', 'burst', 'rain', 'orb'].includes(f)) f = wide ? 'cloud' : 'sigil';
  if (f) return f;
  if (!A.power) return wide && seedOf(s) % 2 ? 'gaze' : 'sigil';
  if (wide && A.target === 'self') return 'nova';
  if (wide) return { lightning: 'bolts', holy: 'pillar', cold: 'spikes', earth: 'quake', sonic: 'voice', acid: 'cloud', poison: 'cloud', negative: 'hands', blood: 'rain' }[el] || 'burst';
  return { lightning: 'bolts', holy: 'pillar', cold: 'lance', earth: 'darts', sonic: 'voice', acid: 'ball', poison: 'ball', fire: 'ball', hellfire: 'ignite', negative: 'skull', shadow: 'skull', blood: 'drain', bone: 'darts', spirit: 'skull', nature: 'spikes', steel: 'blade', wind: 'blade' }[el] || 'orb';
}
