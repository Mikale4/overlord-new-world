// How everything carried but not worn looks in the pack's pictures (the owner's request: "add pictures to the pack list
// too"): [a shape of render/goods.js, how, how far it leans towards us]. Shapes and colours follow each thing's own
// description; a book or a scroll is known by the sign of its spell, in the spell's own colour, and by its metal, which
// grows finer with the tier. packPic(item) answers for any of them, the made-up ones (essence shards) too.
import { ABILITIES } from './abilities.js';

const BLUE = 0x3a7ae0, GOLD = 0xe0b040, SILVER = 0xc8ced8, BRONZE = 0xb07a48;
export const PACK_PICS = {
  // bottles
  potion_minor: ['bottle', { shape: 'squat', col: 0x5a9af0, full: 0.55 }],
  potion_healing: ['bottle', { shape: 'round', col: BLUE, label: true }],
  potion_greater: ['bottle', { shape: 'tall', col: 0x2a5ae8, stop: 'gold', band: true, gem: 0x9ac8ff, glow: true }],
  potion_red: ['bottle', { shape: 'slim', col: 0xc8142a, stop: 'gold', band: true, glow: true, gem: 0xff5a5a }],
  potion_purple: ['bottle', { shape: 'cone', col: 0x8a3ac8, neck: GOLD, glow: true }],
  mana_potion: ['bottle', { shape: 'round', col: 0xa890f0, glow: true, stop: 'wax', neck: 0xd8c8ff, full: 0.86 }],
  stamina_draught: ['bottle', { shape: 'cone', col: 0xe0a030, label: true }],
  antidote: ['bottle', { shape: 'squat', col: 0x52b848, label: true, neck: 0x3a6a2a }],
  holy_water: ['bottle', { shape: 'tall', col: 0xd8f0ff, sign: 'sun', mark: 0xffe070, stop: 'gold', gem: 0xfff0b0, full: 0.9 }],
  unholy_water: ['bottle', { shape: 'tall', col: 0x3a1a4a, sign: 'skull', mark: 0xb060ff, stop: 'black', glass: 0x9a90a8, full: 0.9 }],
  alchemist_fire: ['bottle', { shape: 'round', col: 0xc05a28, glass: 0xa86a48, sign: 'flame', mark: 0xffb030, stop: 'wax', full: 1 }],
  draught_other_self: ['bottle', { shape: 'slim', col: 0xb03ad8, glow: true, stop: 'gold', gem: 0xff90d8, neck: 0xffb0e0 }],
  dark_salve: ['jar', { pot: 0x6a6472, col: 0x1c161e, open: true, stripe: 0x3a3042 }],
  salt: ['jar', { pot: 0x8a7a68, col: 0xf0f0f4, open: true, stripe: 0x3a5a7a }],
  lich_dust: ['jar', { pot: 0x4a4258, col: 0x9a94a0, open: true, stripe: 0x8a4ad0, glow: 0xb070ff }],
  // food and drink
  great_wine_pot: ['winepot', { col: 0xa8583a }], ale: ['mug', { col: 0xe0a030 }], bread: ['loaf', {}, 0.45], rations: ['rations', {}, 0.45], nazarick_apple: ['apple', { col: 0xd01e2a }],
  great_tree_leaf: ['leaf', { col: 0x4aa83a, glow: 0xd0ff90 }], roast_meat: ['haunch', {}], herb_stew: ['stew', {}, 0.75], raw_meat: ['steak', {}, 0.2],
  // things with something in them
  sealing_crystal: ['sealed', { col: 0x5ab0f0, sign: 'wing', mark: 0xfff0b0 }], seeds_world_tree: ['seeds', {}], caloric_stone: ['hotstone', { col: 0x5a2a1c, vein: 0xff7a20 }],
  hourglass_cash: ['timeglass', { col: GOLD, glass: 0xc8e8f8 }], horn_goblin: ['horn', {}], smoke_pellet: ['smokeball', {}], incense_rebirth: ['incense', {}],
  // tools
  infinite_backpack: ['pack', {}], exchange_box: ['coffer', {}, 0.35], mirror_remote_viewing: ['farglass', {}], mirror_remaking: ['handglass', { col: SILVER, glass: 0xc8b0f0 }],
  bedroll: ['bedroll', {}, 0.3], lantern: ['lantern', {}], pickaxe: ['pick', {}], woodaxe: ['axe', {}], lockpick: ['picks', {}],
  // what things are made from
  die_renewal: ['die', {}, 0.45], seal_choice: ['seal', {}], wood: ['logs', {}, 0.25], stone: ['blocks', { col: 0x8c8a86 }, 0.4], iron_ore: ['ore', { col: 0x6a5a54, vein: 0xb05a34 }], mithril_ore: ['ore', { col: 0x4e5462, vein: 0xb8e4f0, live: true }],
  iron_ingot: ['ingots', { col: 0x8a8e98 }, 0.5], steel_ingot: ['ingots', { col: 0xb8c4d4 }, 0.5], mithril_ingot: ['ingots', { col: 0x9adcea, glow: 0xd8f8ff }, 0.5], orichalcum_ingot: ['ingots', { col: 0xe08a3c, glow: 0xffd080 }, 0.5], adamantite_ingot: ['ingots', { col: 0x3a8a78, glow: 0x80ffd8 }, 0.5],
  leather: ['folded', { col: 0xa06a3c }, 0.5], cloth: ['bolt', { col: 0x9a6a5a, two: 0xd8ccb0 }, 0.35], fine_silk: ['bolt', { col: 0x2a4ab8, trim: GOLD }, 0.35], silk: ['spool', { col: 0xf0ecf8 }],
  wolf_pelt: ['hide', { col: 0x8a8e98, fur: true, back: 0xc8b0a0 }], boar_hide: ['hide', { col: 0x6a4630, fur: true, back: 0xa88060 }], troll_hide: ['hide', { col: 0x6a8a62, warts: 0x9ab070, back: 0x4a5a40 }],
  enfine_herb: ['herb', { col: 0x4ab8a0, bud: 0xb0f0ff }], mushroom: ['shroom', { col: 0xa85a34 }, 0.25], wheat: ['sheaf', {}],
  bone: ['bones', {}], bone_dust: ['heap', { col: 0xe8e2d2, bits: 0xd0c4a8, dish: 0x4a4050 }, 0.35], goblin_ear: ['ear', {}], ogre_tusk: ['tusk', {}], ectoplasm: ['ooze', { col: 0x7ae0d8 }],
  dirt: ['heap', { col: 0x6a4a30, bits: 0x8a8278, dish: 0x4a3826, grass: true }, 0.3], sand: ['heap', { col: 0xe8d098, bits: 0xf8f0e0, dish: 0xb89a62 }, 0.35],
  gemstone: ['cutgem', { col: 0x2ab86a }, 0.3], ember_core: ['hotstone', { col: 0x2a1a18, vein: 0xff5a18 }], rime_shard: ['crystals', { col: 0x7ac8f8, glow: true }], storm_glass: ['orb', { col: 0x3a3a8a, glow: 0x9ab8ff, bolts: true }], dragon_scale: ['scale', { col: 0xa82a24, glow: 0xffb040 }],
  wine: ['cask', { col: 0x7a4428, hoop: 0x8a6a3a, sign: 'drop', mark: 0xc02a4a, tap: 0xb01a3a }], dwarf_ale: ['cask', { col: 0x5a3a24, hoop: 0x7a828e, sign: 'peak', mark: 0xe0c070 }], spices: ['packets', {}, 0.45], glassware: ['glasses', {}],
  // sealed things
  letter_carne: ['letter', { wax: 0xb02a2a, sign: 'leaf' }, 0.25], sealed_order: ['letter', { wax: 0x1a161e, sign: 'crown', paper: 0xd8d0c4, ribbon: 0x4a1a5a }, 0.25], sealed_report: ['letter', { wax: 0xe0a830, sign: 'sun', ribbon: 0xf4f0e4 }, 0.25], package: ['parcel', {}, 0.4],
  // books that teach no spell
  tome_negative_energy: ['book', { col: 0x1e1626, sign: 'skull', ink: 0xb060ff, shine: true, trim: 0x5a5466, strap: 0x3a2a3a }], codex_unmaking: ['book', { col: 0x14121c, sign: 'chain', ink: 0xff5a4a, shine: true, trim: 0x8a2a2a, gem: 0xff3a2a }],
  page_unmaking: ['page', { col: 0x1c1826, ink: 0xff5a4a, sign: 'chain', edge: 0xff7a30 }], codex_rebirth: ['book', { col: 0xe8dccc, sign: 'circle', ink: 0xd89a30, shine: true, trim: GOLD, gem: 0x7affc0 }], book_history: ['book', { col: 0x6a3a28, sign: 'crown', ink: 0xe0b858, mark: 0xb02a2a }], book_gods: ['book', { col: 0xf0ece0, sign: 'sun', ink: 0xc89030, trim: GOLD, mark: 0x3a6ab0 }],
};

// the sign of a spell: its own where it has one, else by what it does
export const SPELL_SIGN = {
  magic_arrow: 'arrow', light_healing: 'heart', heavy_recover: 'heart', cure_disease: 'drop', clean: 'drop', resurrection: 'sun', flower_field: 'leaf', mana_suppression: 'moon', mana_sight: 'eye', charm_person: 'heart', charm_species: 'heart', sleep: 'moon', invisibility: 'mask', perfect_unknowable: 'mask', fly: 'wing', haste: 'boot', quick_march: 'boot', stride_of_wind: 'boot',
  magic_shield: 'shield', anti_evil_protection: 'shield', protection_energy_negative: 'shield', flame_resistance: 'shield', greater_hardening: 'shield', body_of_effulgent_beryl: 'gem', lesser_mind_protection: 'shield', fear: 'mask', lifestyle_magic: 'key', bunny_tail: 'rabbit', rabbit_ears: 'rabbit', rabbit_foot: 'rabbit', camouflage: 'leaf', odorless: 'leaf',
  compass: 'star', mass_compass: 'star', create_water: 'drop', hot_spring: 'pool', floating_board: 'door', message: 'note', shock_wave: 'burst', hawk_eye: 'eye', clairvoyance: 'eye', crystal_monitor: 'gem', locate_object: 'key', lesser_strength: 'fist', lesser_dexterity: 'hand', silence: 'note', silent_magic: 'note', temperature_change: 'flake', dimensional_move: 'door', greater_teleportation: 'door', gate: 'door',
  lopsided_duel: 'sword', slow: 'glass', time_stop: 'glass', wall_of_skeleton: 'skull', control_weather: 'wave', obey: 'crown', flamewing: 'wing', create_greater_item: 'gem', focus_magic: 'eye', maximize_magic: 'burst', widen_magic: 'circle', penetrate_magic: 'arrow', twin_magic: 'star', triplet_maximize_magic: 'burst', greater_word_of_curse: 'chain', explosion: 'burst', explode_mine: 'burst', implosion: 'burst', meteor_fall: 'star', phoenix_flame: 'wing',
  grasp_heart: 'heart', control_amnesia: 'mask', ultimate_disturb: 'burst', create_fortress: 'tower', perfect_warrior: 'sword', greater_full_potential: 'crown', freedom: 'key', creation: 'peak', fallen_down: 'sun', wish_upon_a_star: 'star', dark_dream: 'moon', end_of_earth: 'peak', judgement_of_osiris: 'crown', sword_of_damocles: 'sword', wind_of_corruption: 'wave', malevolent_locust: 'bug', armageddon_good: 'wing', armageddon_evil: 'claw', pantheon: 'wing', pandemonium: 'claw', uriel: 'wing', stream_of_lava: 'pool', ia_shub_niggurath: 'claw',
  heavy_fortress: 'tower', greater_ability_boost: 'fist', instant_counter: 'shield', possibility_sense: 'eye', mental_enhancement: 'star', reinforce_hide: 'claw', iron_skin: 'shield', divine_skill_single_flash: 'sun', instantaneous_flash: 'bolt', slash: 'cut', greater_evasion: 'wave', nail_clipper: 'claw',
};
const TYPE = { fire: ['flame', 0xff8a30, 0x8a2418], cold: ['flake', 0x9ae0ff, 0x1e4a7a], lightning: ['bolt', 0xffe860, 0x2c3a7e], acid: ['drop', 0xa8f050, 0x3a5a24], holy: ['sun', 0xffe890, 0xd8cca8], negative: ['skull', 0xb070ff, 0x2a1c38], arcane: ['star', 0xe0a0ff, 0x4a2a7a], blunt: ['burst', 0xd8dce8, 0x4e5262], slash: ['sword', 0xe0e8f4, 0x46506a], pierce: ['arrow', 0xe0d8b0, 0x4a4434] };
const SCHOOL = { arcane: [0xc8a8ff, 0x3e3478], divine: [0xffe8a0, 0x9a7a34], necro: [0xa0f0a0, 0x26302c], nature: [0xb8f080, 0x2e5a34], martial: [0xf0e0c0, 0x7a4a2a] };
const SUMMON = { undead: ['skull', 0xb0ffb0, 0x222c2c], angel: ['wing', 0xfff0b0, 0xb89448], monster: ['claw', 0xff9a70, 0x5a2a34] };
// [sign, ink, cover] of a spell or an art
export function spellMark(id) {
  const A = ABILITIES[id] || {}, m = /^summon_(undead|angel|monster)|^create_(undead)/.exec(id);
  if (m) return SUMMON[m[1] || m[2]];
  const t = TYPE[A.dtype], s = SCHOOL[A.school] || SCHOOL.arcane;
  return [SPELL_SIGN[id] || t?.[0] || { heal: 'heart', buff: 'shield', debuff: 'chain', summon: 'circle' }[A.kind] || 'star', t?.[1] ?? s[0], t?.[2] ?? s[1]];
}
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// a cover a little darker or lighter, warmer or cooler than its kin's, so two on a shelf can be told apart
const vary = (c, id) => { const h = hash(id), k = 0.84 + (h % 9) * 0.045, f = (s, n) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k + n))); return (f(16, (h >> 4) % 26 - 8) << 16) | (f(8, (h >> 9) % 22 - 8) << 8) | f(0, (h >> 14) % 30 - 8); };
const AFFIX = { flaming: ['flame', 0xff7a28], frost: ['flake', 0x80d0ff], shocking: ['bolt', 0xffe040], hallowed: ['sun', 0xffe890], accursed: ['skull', 0x9a50e0], venomous: ['drop', 0x70d040], emberward: ['shield', 0xff9a50], frostward: ['shield', 0xa0e0ff], stormward: ['shield', 0xf0e070], deathward: ['shield', 0xb080f0], vampiric: ['drop', 0xd02040], festering: ['bug', 0x98a040], searing: ['flame', 0xffb060], stunning: ['burst', 0xf0f080], arcane: ['star', 0xc080ff], blessed: ['heart', 0xfff0c0], sage: ['eye', 0x80b0ff], flowing: ['wave', 0x60d0e0], commanding: ['crown', 0xf0c040], charming: ['heart', 0xff80b8], guarding: ['tower', 0xa0b0c8], warded: ['circle', 0x90a0ff], nimble: ['rabbit', 0xb0f0a0], vital: ['heart', 0xf04848], mending: ['leaf', 0x60e080], countering: ['sword', 0xd8d8e8], striding: ['boot', 0xc8a070], mighty: ['fist', 0xf08040], deft: ['hand', 0x70e0b0], hardy: ['peak', 0xb09070], clever: ['key', 0x70a0f0], wise: ['moon', 0xa0d0b0], keen: ['cut', 0xe8f0ff], cruel: ['claw', 0xe04058], true: ['arrow', 0xf0e0a0], brutal: ['fist', 0xc83030], sundering: ['chain', 0xb8a890], serrated: ['claw', 0xd85030] };
// [shape, how, lean] for any item that is carried but not worn
export function packPic(I) {
  if (!I) return null;
  if (PACK_PICS[I.id]) return PACK_PICS[I.id];
  if (I.essence) { const [sign, col] = AFFIX[I.essence.k] || ['star', 0xc0a0ff]; return ['sliver', { sign, col, n: Math.min(5, I.essence.p) }]; }
  const spell = I.teaches || I.use?.cast, t = ABILITIES[spell]?.tier || 0;
  if (I.type === 'scroll') { const [sign, ink] = spellMark(spell), dim = (c) => [16, 8, 0].reduce((a, s) => a | (Math.round(((c >> s) & 255) * 0.62) << s), 0); return ['scroll', { sign, ink: dim(ink), rod: t >= 5 ? GOLD : t >= 3 ? SILVER : 0x7a4a28, ring: t >= 3, knob: t >= 3 ? ink : undefined, wax: spellMark(spell)[2], paper: vary(0xeadcb8, I.id) }]; }
  if (I.type === 'book') {
    const [sign, ink, cover] = spellMark(spell);
    if (/^manual/.test(I.id)) return ['book', { thin: true, col: vary(0x7a4a2a, I.id), sign, ink: 0xf4e4c0, strap: 0x3a2418 }];
    return ['book', { col: vary(cover, I.id), sign, ink, shine: t >= 4, trim: t >= 8 ? GOLD : t >= 5 ? SILVER : t >= 3 ? BRONZE : undefined, gem: t >= 10 ? ink : undefined, strap: t && t < 3 ? 0x4a3020 : undefined, mark: t % 2 ? ink : undefined }];
  }
  // anything new that has no picture of its own yet: a parcel for the road, a bottle, a heap
  return { consumable: ['bottle', { col: vary(0x8a8ac0, I.id), label: true }], tool: ['coffer', {}, 0.35], quest: ['parcel', {}, 0.4] }[I.type] || ['parcel', {}, 0.4];
}
