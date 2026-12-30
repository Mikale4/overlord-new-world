// What a class becomes in the hands of each race.
//
// Two layers:
//  1. Energy. Divine and nature magic runs on life energy. An undead caster cannot channel it, so
//     their god (or the rot in the earth) answers with negative energy instead: their healing mends
//     the undead and withers the living, Holy Smite becomes Unholy Smite, Consecrate becomes
//     Desecrate, Turn Undead becomes Rebuke Life. A demon's prayers are answered by the pit: holy
//     fire becomes hellfire. (The spells are swapped in character.knownAbilities.)
//  2. A racial class feature for every class family: a passive with real numbers (and sometimes a
//     battle trait) that a member of that race picks up with their first level in any class of
//     the family. Advanced classes share their family's feature.
// Pure data: abilities.js turns RACE_CLASS into passive abilities, character.js grants them.

import { reachText } from './reach.js';
import { FALLEN_PRAYERS } from './spiritualist.js';
import { TREE } from './tree.js';
import { OVERHAUL } from './overhaul.js';

export const FAMILY = {
  fighter: 'martial', warrior: 'martial', knight: 'martial', dark_knight: 'martial', berserker: 'martial', swordmaster: 'martial', sword_saint: 'martial', samurai: 'martial',
  ranger: 'hunter', gunner: 'hunter',
  thief: 'shadow', assassin: 'shadow', ninja: 'shadow', bard: 'shadow',
  cleric: 'divine', priest: 'divine', paladin: 'divine', spiritualist: 'divine',
  elementalist: 'arcane',
  magic_scholar: 'arcane',
  mana_specialist: 'arcane',
  ancient_magus: 'arcane',
  arcane_researcher: 'arcane',
  grand_magus: 'arcane',
  magical_theorist: 'arcane',
  spellbreaker: 'arcane',
  transcendent_mage: 'arcane',
  mage: 'arcane', alchemist: 'arcane', necromancer: 'arcane', summoner: 'arcane', spellblade: 'arcane', archmage: 'arcane', eclipse: 'arcane',
  druid: 'nature', beast_tamer: 'nature', shaman: 'nature',
  // Trap Trick's own job classes (data/trick.js, hers alone): card magic, counted with the arcane casters
  grand_prestidigitator: 'arcane', arcane_jester: 'arcane', hex_dealer: 'arcane', mad_hatter: 'arcane', phantom_puppeteer: 'arcane',
  masquerade_sorceress: 'arcane', cheshire_trickster: 'arcane', queen_of_spades: 'arcane', grand_trickster: 'arcane',
  cats_paw: 'nature', // her black cat (data/trick.js): a beast-companion class, counted with Beast Tamer
  // Rudeus's job classes (data/greyrat.js): mana shaped by study, counted with the arcane casters
  silent_magic: 'arcane', earth_magic: 'arcane', storm_magic: 'arcane', engineering: 'arcane', mk_pilot: 'arcane',
  monk: 'monk',
};
// The jobs of the class tree (data/tree.js), each whole line in its base's kind of work, but for the few advancements that
// lead somewhere else.
const TREE_FAMILY = { jb_martial: 'monk', jb_ranger: 'hunter', jb_knight: 'martial', jb_warrior: 'martial', jb_swordsman: 'martial', jb_lancer: 'martial', jb_thief: 'shadow', jb_arcane: 'arcane', jb_black: 'arcane', jb_red: 'arcane',
  jb_cleric: 'divine', jb_druid: 'nature', jb_seer: 'arcane', jb_bard: 'shadow', jb_alchemist: 'arcane', jb_engineer: 'arcane', ja_paladin: 'divine', ja_beast_tamer: 'nature',
  // the guests' own (data/guests.js): Frieren's, Rudeus's and Trap Trick's count with the arcane casters, her cat with the
  // beasts' keepers; what Rimuru grows into is no trade, and never was one
  gb_battle_mage: 'arcane', gb_scholar: 'arcane', gb_theorist: 'arcane', gb_silent_caster: 'arcane', gb_magical_engineer: 'arcane', gb_demon_eyes: 'arcane',
  gb_magician: 'arcane', gb_arcane_harlequin: 'arcane', gb_phantom_illusionist: 'arcane', cb_cats_paw: 'nature',
  gb_vampire_hunter: 'hunter', gb_revenant: 'martial', gb_purgatory_wanderer: 'arcane', gb_blood_manipulator: 'arcane', gb_gravebound: 'martial', gb_hellfire_specialist: 'hunter', ga_silver_chemist: 'arcane' };
if (OVERHAUL) for (const L of [TREE.job, TREE.own, TREE.pet].flatMap((s) => Object.values(s)).filter((l) => TREE_FAMILY[l.id])) { FAMILY[L.id] = TREE_FAMILY[L.id]; for (const [a, w] of L.adv) FAMILY[a] = FAMILY[w] = TREE_FAMILY[a] || TREE_FAMILY[L.id]; }
export const FAMILY_NAME = { martial: 'Warriors', hunter: 'Rangers', shadow: 'Rogues', divine: 'Priests', arcane: 'Arcane casters', nature: 'Druids', monk: 'Monks' };

// Which spells change for each kind of energy.
export const RACE_ENERGY = { vampire: 'death', skeleton: 'death', zombie: 'death', dullahan: 'death', death_knight: 'death', ghost: 'death', demon: 'infernal', fallen_angel: 'fallen' };
export const ENERGY = {
  death: {
    name: 'Negative energy',
    text: 'Undead cannot channel life. Your divine and nature magic is negative energy: your healing mends the undead (you included) and withers the living, and the holy spells turn dark.',
    swap: {
      light_healing: 'dark_mending', middle_cure: 'dark_cure', mass_cure: 'mass_dark_cure', heal: 'dark_heal', cure_toxin: 'purge',
      heavy_recover: 'dark_recover', cure_disease: 'purge', lay_on_hands: 'grave_touch',
      regrowth: 'rot_mend', healing_draught: 'embalming_draught', holy_smite: 'unholy_smite', consecrate: 'desecrate', turn_undead: 'rebuke_life', summon_angel: 'summon_wraith', smite_evil: 'grave_smite',
      // the other way about: what a living cleric learns faintly of negative energy, an undead one learns of life
      faint_dark_mending: 'faint_light', faint_dark_cure: 'faint_cure',
    },
  },
  infernal: {
    name: 'Infernal power',
    text: 'Holy power burns you, so the pit answers your prayers instead: hellfire where others call down holy light, and defiled ground that mends your kind.',
    swap: { holy_smite: 'hellfire_smite', consecrate: 'desecrate', turn_undead: 'hellfire_burst', summon_angel: 'summon_hellfire', smite_evil: 'infernal_smite' },
  },
  // a Fallen Angel's (this game's own; data/races.js fallen_angel): heaven's light left it, but life did not, so its
  // healing still mends the living; what was holy turns dark (Turn Undead becomes Rebuke Life), and a Spiritualist's prayers burn with fallen light
  // (data/spiritualist.js FALLEN_PRAYERS). The angels it calls come black-winged (rpg/combat.js fallenSummon).
  fallen: {
    name: 'Fallen light',
    text: 'Heaven no longer answers you, but life still does: your healing mends the living as an angel\'s does, while what was holy in your spells turns dark (Unholy Smite, Desecrate, Grave Smite) and a Spiritualist\'s prayers burn with fallen light, which nobody resists. The angels you summon come black-winged.',
    swap: { holy_smite: 'unholy_smite', consecrate: 'desecrate', smite_evil: 'grave_smite', turn_undead: 'rebuke_life', ...Object.fromEntries(Object.keys(FALLEN_PRAYERS).map((f) => [FALLEN_PRAYERS[f].fallenOf, f])) },
  },
};

// mods use the passive keys of character.derived(); traits are battle traits (rpg/traits.js);
// when is a PASSIVE_WHEN condition.
export const RACE_CLASS = {
  human: {
    martial: { name: 'Kingdom Drill', flavour: 'Drilled like the Kingdom\'s and the Empire\'s soldiers: steady hands and a shield-wall habit.', mods: { acc: 5, def: 1 } },
    hunter: { name: 'Frontier Scout', flavour: 'Years of guarding caravans on the E-Rantel road.', mods: { when: 'ranged', acc: 4, crit: 4 } },
    shadow: { name: 'City Rat', flavour: 'Schooled in the back streets the Eight Fingers run.', mods: { crit: 5, eva: 3 } },
    divine: { name: 'Faith of the Four', flavour: 'The temples of the Four Great Gods are human temples, and their blessing comes easiest to human hands.', mods: { healPct: 0.15 } },
    arcane: { name: 'Academy Schooling', flavour: 'Taught the way the Imperial Magic Academy teaches: method over talent.', mods: { mpPct: 0.15 } },
    nature: { name: 'Hedge Druid', flavour: 'Village lore: herbs, weather and which mushrooms kill.', mods: { natkPct: 0.1, mdef: 1 } },
    monk: { name: 'Temple Discipline', flavour: 'Morning drills in a temple yard harden body and mind alike.', mods: { fort: 3, mdef: 2 } },
  },
  elf: {
    martial: { name: 'Blade Dance', flavour: 'Elven swordplay is footwork first.', mods: { when: 'sword', eva: 6, crit: 3 } },
    hunter: { name: 'Elven Archery', flavour: 'An elf\'s bow reaches further than a human\'s eye.', mods: { when: 'ranged', acc: 6, range: 1 } },
    shadow: { name: 'Light Step', flavour: 'You leave no prints and make no sound.', mods: { eva: 6, crit: 2 } },
    divine: { name: 'Moon Rites', flavour: 'Old forest worship that steadies the mind.', mods: { mdef: 3, healPct: 0.1 } },
    arcane: { name: 'Old Blood', flavour: 'Magic runs thick in elven lines.', mods: { matkPct: 0.1, mpPct: 0.05 } },
    nature: { name: 'Forest Kin', flavour: 'The trees know you.', mods: { natkPct: 0.1, eva: 3 } },
    monk: { name: 'Wind Step', flavour: 'Long elven legs and long practice.', mods: { move: 1 } },
  },
  dark_elf: {
    martial: { name: 'Whip and Blade', flavour: 'Dark elf warriors keep foes at a distance and punish whoever closes.', mods: { eva: 4, counter: 0.1 } },
    hunter: { name: 'Dusk Hunter', flavour: 'Eyes made for the dark under the canopy.', mods: { when: 'ranged', acc: 5, crit: 4 } },
    shadow: { name: 'Dusk Stalker', flavour: 'Shadows are home.', mods: { eva: 4, crit: 5 } },
    divine: { name: 'Grove Spirits', flavour: 'The spirits of the deep wood answer your prayers with slow, green healing.', mods: { healPct: 0.1, regen: 0.02 } },
    arcane: { name: 'Shadow Weave', flavour: 'Spells woven in the dark are hard to see coming and hard to break.', mods: { matkPct: 0.05, mdef: 3 } },
    nature: { name: 'Beast Caller', flavour: 'Like Aura and Mare, you speak to what lives in the forest.', mods: { natkPct: 0.15, hpPct: 0.05 } },
    monk: { name: 'Silent Feet', flavour: 'You move like the forest floor is part of you.', mods: { eva: 6 } },
  },
  dwarf: {
    martial: { name: 'Mountain Stubbornness', flavour: 'A dwarf plants their feet and does not move. Ending your turn on guard is second nature.', mods: { def: 2, fort: 4, traits: ['guardstance'] } },
    hunter: { name: 'Tunnel Scout', flavour: 'Hunting in the deep roads means fighting close and armoured.', mods: { acc: 4, def: 1 } },
    shadow: { name: 'Deep Delver', flavour: 'You crack vaults and survive the traps on them.', mods: { fort: 3, crit: 4 } },
    divine: { name: 'Rune-Priest', flavour: 'Dwarven priests fight behind a shield carved with runes: they block like a fighter.', mods: { mdef: 3, def: 1, traits: ['block'] } },
    arcane: { name: 'Runesmith', flavour: 'Spells cut into your armour as runes: armour you are not trained for spoils your casting half as often.', mods: { castFailPct: -0.5, mdef: 2 } },
    nature: { name: 'Stone-Speaker', flavour: 'Your nature is the mountain\'s: stone skin and stone patience.', mods: { def: 2, natkPct: 0.05 } },
    monk: { name: 'Iron Skin', flavour: 'Dwarven bodies take a beating.', mods: { def: 2, fort: 2 } },
  },
  goblin: {
    martial: { name: 'Dirty Fighter', flavour: 'Stab, duck, run. You never give a free strike when you back off.', mods: { crit: 5, eva: 3, traits: ['slippery'] } },
    hunter: { name: 'Sniper from Cover', flavour: 'Goblin archers shoot from the bushes: you start every fight hidden.', mods: { when: 'ranged', crit: 6, traits: ['ambush'] } },
    shadow: { name: 'Underfoot', flavour: 'Too small to hit, too quick to catch.', mods: { eva: 4, crit: 6 } },
    divine: { name: 'Goblin Shaman', flavour: 'Tribal spirits are generous with power, stingy with healing.', mods: { mpPct: 0.1, healPct: 0.05 } },
    arcane: { name: 'Hedge Hexer', flavour: 'Crude magic cast from behind bigger allies.', mods: { matkPct: 0.05, eva: 3 } },
    nature: { name: 'Wolf Rider', flavour: 'Goblin druids grow up among the tribe\'s wolves.', mods: { natkPct: 0.05, eva: 3 } },
    monk: { name: 'Scrapper', flavour: 'All elbows and knees.', mods: { eva: 5, crit: 3 } },
  },
  orc: {
    martial: { name: 'Blood Rage', flavour: 'The longer the fight goes on, the angrier you get.', mods: { atkPct: 0.05, traits: ['fury'] } },
    hunter: { name: 'Heavy Draw', flavour: 'Orc bows need orc arms.', mods: { when: 'ranged', atkFlat: 2 } },
    shadow: { name: 'Strangler', flavour: 'Quiet work, done with strength.', mods: { atkFlat: 1, crit: 3 } },
    divine: { name: 'War-Chanter', flavour: 'Orc priests bless the blade before the wound.', mods: { hpPct: 0.1, atkPct: 0.05 } },
    arcane: { name: 'Blood Magic', flavour: 'You fuel your spells with rage: Fury builds with every blow, and spells feel it too.', mods: { hpPct: 0.1, traits: ['fury'] } },
    nature: { name: 'Beast-Blooded', flavour: 'Something of the boar in you.', mods: { hpPct: 0.1, regen: 0.01 } },
    monk: { name: 'Iron Fists', flavour: 'Orc knuckles are a weapon already.', mods: { when: 'unarmed', atkFlat: 2 } },
  },
  lizardman: {
    martial: { name: 'Tail Sweep', flavour: 'Your tail answers anyone who closes in.', mods: { counter: 0.15, def: 1 } },
    hunter: { name: 'Marsh Hunter', flavour: 'Spear-fishing teaches patience and a sure aim.', mods: { acc: 4, eva: 3 } },
    shadow: { name: 'Reed Stalker', flavour: 'You wait in the reeds as long as it takes.', mods: { eva: 5, crit: 3 } },
    divine: { name: 'Ancestor Priest', flavour: 'Like Crusch, you call on the tribe\'s ancestors.', mods: { healPct: 0.1, hpPct: 0.05 } },
    arcane: { name: 'Cold Mind', flavour: 'Lizardman magic is rare and very calm.', mods: { mdef: 2, matkPct: 0.05 } },
    nature: { name: 'Lake Druid', flavour: 'The great lake\'s druids are the tribes\' memory.', mods: { natkPct: 0.1, regen: 0.01 } },
    monk: { name: 'Tail and Claw', flavour: 'Four limbs and a tail make five weapons.', mods: { counter: 0.1, atkFlat: 1 } },
  },
  vampire: {
    martial: { name: 'Blood Fury', flavour: 'Every wound you deal feeds you.', mods: { drain: 0.05, atkPct: 0.05 } },
    hunter: { name: 'Night Eyes', flavour: 'You see the pulse in the dark.', mods: { when: 'ranged', crit: 5, acc: 3 } },
    shadow: { name: 'Predator', flavour: 'You hunt as your kind always has.', mods: { crit: 6, drain: 0.05 } },
    divine: { name: 'Blood Priest', flavour: 'You serve a god of death with blood: the negative energy you channel comes thick, and every blow you land feeds you.', mods: { healPct: 0.1, drain: 0.05 } },
    arcane: { name: 'Blood Sorcery', flavour: 'The old sorcery of the vampire courts, older than the Kingdom.', mods: { matkPct: 0.1 } },
    nature: { name: 'Lord of the Night', flavour: 'Wolves and bats answer you: your summoned beasts stay longer.', mods: { natkPct: 0.05, traits: ['wild'] } },
    monk: { name: 'Unliving Grace', flavour: 'Undead speed and a predator\'s balance.', mods: { eva: 5, drain: 0.03 } },
  },
  skeleton: {
    martial: { name: 'Bone Phalanx', flavour: 'The skeleton soldiers of old fought behind shields: you block like them.', mods: { when: 'shield', def: 2, traits: ['block'] } },
    hunter: { name: 'Hollow Archer', flavour: 'No breath to steady, no heartbeat to spoil the shot.', mods: { when: 'ranged', acc: 6 } },
    shadow: { name: 'Silent Bones', flavour: 'No breath, no smell, no heartbeat.', mods: { crit: 4, eva: 3 } },
    divine: { name: 'Death Priest', flavour: 'A servant of the god of death, deep in negative energy.', mods: { healPct: 0.1, mdef: 2 } },
    arcane: { name: 'Death Magic', flavour: 'Necromancy comes naturally to the dead: your negative-energy spells hit harder.', mods: { dmgType: { negative: 0.15 }, mpPct: 0.05 } },
    nature: { name: 'Grave Druid', flavour: 'The nature you serve is the graveyard\'s: moss, roots and bones.', mods: { natkPct: 0.05, fort: 3 } },
    monk: { name: 'Rattling Strikes', flavour: 'Fists of bare bone.', mods: { crit: 4, fort: 2 } },
  },
  zombie: {
    martial: { name: 'Unfeeling', flavour: 'You do not notice wounds that would drop a living soldier.', mods: { hpPct: 0.1, fort: 4 } },
    hunter: { name: 'Dead Aim', flavour: 'Slow, but you never flinch: poison, pain and fear do not spoil a dead hand.', mods: { acc: 4, fort: 4 } },
    shadow: { name: 'Playing Dead', flavour: 'Nobody checks the corpse twice.', mods: { crit: 4, hpPct: 0.05 } },
    divine: { name: 'Rot Priest', flavour: 'Your god is decay, and decay is patient.', mods: { hpPct: 0.05, healPct: 0.1 } },
    arcane: { name: 'Rotting Mind', flavour: 'A slow, hard mind that holds a spell like a grip.', mods: { hpPct: 0.1, mdef: 2 } },
    nature: { name: 'Blight Druid', flavour: 'Mould, fungus and rot are nature too, and none of it can sicken you.', mods: { natkPct: 0.1, fort: 3 } },
    monk: { name: 'Iron Grip', flavour: 'Dead hands do not let go.', mods: { when: 'unarmed', atkFlat: 2, fort: 2 } },
  },
  demon: {
    martial: { name: 'Infernal Blade', flavour: 'Your weapon runs hot and you shrug off flame.', mods: { atkPct: 0.05, resist: { fire: 0.85 } } },
    hunter: { name: 'Brimstone Arrows', flavour: 'Shafts that smoke as they fly.', mods: { when: 'ranged', crit: 4, atkFlat: 1 } },
    shadow: { name: 'Tempter', flavour: 'A smile, a lie, a knife; and a will no charm of theirs can turn.', mods: { crit: 5, mdef: 3 } },
    divine: { name: 'Profane Priest', flavour: 'You pray to the pit, and it answers with fire.', mods: { healPct: 0.1, dmgType: { fire: 0.1 } } },
    arcane: { name: 'Hellfire', flavour: 'Fire is your native element: your fire spells burn hotter.', mods: { dmgType: { fire: 0.15 } } },
    nature: { name: 'Brimstone Druid', flavour: 'Your wilderness is ash and sulphur.', mods: { dmgType: { fire: 0.1 }, natkPct: 0.05 } },
    monk: { name: 'Infernal Ki', flavour: 'Your blows smoulder.', mods: { atkFlat: 1, resist: { fire: 0.85 } } },
  },
  angel: {
    martial: { name: 'Heaven\'s Soldier', flavour: 'Your weapon carries a sliver of heaven: weapon hits on the undead and demons strike harder.', mods: { bane: { undead: 0.15, demon: 0.15 }, mdef: 2 } },
    hunter: { name: 'Sky Archer', flavour: 'You shoot from the air.', mods: { when: 'ranged', range: 1, acc: 3 } },
    shadow: { name: 'Fallen Feather', flavour: 'An angel who learned to hide.', mods: { eva: 5 } },
    divine: { name: 'Choir Voice', flavour: 'Holy power is what you are made of.', mods: { healPct: 0.2, dmgType: { holy: 0.1 } } },
    arcane: { name: 'Starlight', flavour: 'Your arcane spells shine with a little of heaven.', mods: { mdef: 3, matkPct: 0.05 } },
    nature: { name: 'Dawn Druid', flavour: 'You tend what grows in the light.', mods: { healPct: 0.1, natkPct: 0.05 } },
    monk: { name: 'Wingbeat', flavour: 'Wings for balance and a buffet of air.', mods: { eva: 4, crit: 2 } },
  },
  // this game's own race (data/races.js fallen_angel)
  fallen_angel: {
    martial: { name: 'Ruin-Edged', flavour: 'Your blade carries what heaven took back from you: weapon hits on angels strike harder.', mods: { bane: { angel: 0.15 }, mdef: 2 } },
    hunter: { name: 'Plummeting Shot', flavour: 'You shoot as you fell: from above, and without mercy.', mods: { when: 'ranged', crit: 4, acc: 3 } },
    shadow: { name: 'Shadow of the Fall', flavour: 'Black wings fold into any shadow, and a fallen voice carries.', mods: { eva: 4, crit: 3, presPct: 0.05 } },
    divine: { name: 'Fallen Grace', flavour: 'Your prayers reach nobody, and still they mend; what you strike with is dark.', mods: { healPct: 0.15, dmgType: { negative: 0.1 } } },
    arcane: { name: 'Black Halo', flavour: 'The cracked ring over your head still hums with power.', mods: { matkPct: 0.08, mdef: 2 } },
    nature: { name: 'Ash and Thorn', flavour: 'What grows where you landed grows dark and hardy.', mods: { natkPct: 0.07, healPct: 0.05 } },
    monk: { name: 'Falling Strike', flavour: 'Every blow lands like the fall did: all at once.', mods: { eva: 3, crit: 3 } },
  },
  insectoid: {
    martial: { name: 'Four-Armed Fighter', flavour: 'Like Cocytus: four arms to strike back and to swat arrows out of the air.', mods: { counter: 0.15, acc: 3, traits: ['deflect'] } },
    hunter: { name: 'Compound Eyes', flavour: 'A thousand facets: one on the target, the rest on whatever is coming at you.', mods: { when: 'ranged', acc: 5, eva: 3 } },
    shadow: { name: 'Mandible Ambush', flavour: 'Patient as a mantis.', mods: { crit: 5, def: 1 } },
    divine: { name: 'Hive Priest', flavour: 'The hive\'s faith armours the faithful.', mods: { healPct: 0.05, def: 1, fort: 2 } },
    arcane: { name: 'Hive Mind', flavour: 'A mind that thinks in many directions at once.', mods: { mdef: 3, mpPct: 0.05 } },
    nature: { name: 'Swarm Caller', flavour: 'Every insect in the field is kin.', mods: { natkPct: 0.1 } },
    monk: { name: 'Many Limbs', flavour: 'More limbs than an opponent can watch.', mods: { counter: 0.15 } },
  },
  doppelganger: {
    martial: { name: 'Borrowed Form', flavour: 'You fight with a dozen soldiers\' habits.', mods: { acc: 3, eva: 3, def: 1 } },
    hunter: { name: 'Borrowed Eyes', flavour: 'A hawk\'s eyes, worn for the day.', mods: { acc: 4, crit: 3 } },
    shadow: { name: 'Thousand Faces', flavour: 'Who would suspect that face?', mods: { eva: 4, crit: 4 } },
    divine: { name: 'Mimic Faith', flavour: 'You pray in a borrowed voice, and it works anyway.', mods: { mdef: 2, healPct: 0.1 } },
    arcane: { name: 'Copied Spells', flavour: 'Like Pandora\'s Actor, you remember how others cast.', mods: { mpPct: 0.1, matkPct: 0.05 } },
    nature: { name: 'Shifting Shape', flavour: 'Bark, fur, feathers: whatever suits.', mods: { eva: 3, natkPct: 0.05 } },
    monk: { name: 'Fluid Body', flavour: 'Bones where you want them.', mods: { eva: 5, fort: 2 } },
  },
  automaton: {
    martial: { name: 'Steel Frame', flavour: 'Built to stand in a line.', mods: { def: 2, fort: 3 } },
    hunter: { name: 'Targeting Lens', flavour: 'Like CZ2128 Delta: a gunner\'s eye.', mods: { when: 'ranged', acc: 8 } },
    shadow: { name: 'Silent Gears', flavour: 'Oiled joints and perfect timing.', mods: { crit: 5, acc: 3 } },
    divine: { name: 'Machine Liturgy', flavour: 'Prayer as procedure.', mods: { mdef: 3, healPct: 0.05 } },
    arcane: { name: 'Mana Engine', flavour: 'A mana reservoir built into the frame, and warding runes etched in the plating.', mods: { mpPct: 0.1, mdef: 3 } },
    nature: { name: 'Clockwork Garden', flavour: 'You tend nature the way you tend gears.', mods: { natkPct: 0.05, def: 1 } },
    monk: { name: 'Pistons', flavour: 'Every punch is driven by a spring and timed to the tick.', mods: { when: 'unarmed', atkFlat: 1, acc: 5 } },
  },
  half_elf: {
    martial: { name: 'Two-School Fencing', flavour: 'Taught the human drill and the elven footwork both.', mods: { acc: 3, eva: 3 } },
    hunter: { name: 'Half-Elven Eye', flavour: 'An elf\'s sight and a human\'s patience.', mods: { when: 'ranged', acc: 5, crit: 2 } },
    shadow: { name: 'Belongs Nowhere', flavour: 'Nobody remembers the half-elf in the corner, and nobody\'s spells find you easily.', mods: { eva: 3, crit: 3, mdef: 1 } },
    divine: { name: 'Bridge Between', flavour: 'You pray in two tongues, and both gods listen.', mods: { healPct: 0.1, mpPct: 0.05 } },
    arcane: { name: 'Mixed Blood', flavour: 'Half an elf\'s magic and all of a human\'s method.', mods: { matkPct: 0.08, mpPct: 0.08 } },
    nature: { name: 'Edge of the Wood', flavour: 'Raised where the farms meet the forest.', mods: { natkPct: 0.08, acc: 3 } },
    monk: { name: 'Patient Mind', flavour: 'Discipline comes easily to someone used to keeping calm.', mods: { mdef: 3, eva: 2 } },
  },
  werewolf: {
    martial: { name: 'Wolf\'s Jaws', flavour: 'You fight like the pack: low, fast and for the throat.', mods: { crit: 4, atkFlat: 1 } },
    hunter: { name: 'Scent Tracker', flavour: 'You follow blood by smell, and one kill puts you on the next scent: killing a foe lets you move again and restores a spent action once per turn. Each extra copy restores 2% of maximum SP with that action.', mods: { acc: 3, traits: ['opportunist'] } },
    shadow: { name: 'Night Prowler', flavour: 'Silent paws that never give anyone a free strike.', mods: { eva: 3, crit: 4, traits: ['slippery'] } },
    divine: { name: 'Moon\'s Grace', flavour: 'Like Lupusregina Beta, a cleric with a wolf\'s grin: the moon blesses your healing and your own wounds.', mods: { healPct: 0.1, regen: 0.01 } },
    arcane: { name: 'Feral Sorcery', flavour: 'Spells howled more than spoken, by a body that shrugs off what comes back.', mods: { matkPct: 0.05, hpPct: 0.05 } },
    nature: { name: 'Pack Mother', flavour: 'Wolves know you as one of theirs: your summoned beasts stay longer.', mods: { natkPct: 0.05, hpPct: 0.05, traits: ['wild'] } },
    monk: { name: 'Claw and Fang', flavour: 'Your hands are claws already.', mods: { when: 'unarmed', crit: 5, atkFlat: 1 } },
  },
  dragonoid: {
    martial: { name: 'Dragon\'s Strength', flavour: 'A dragon\'s muscles under a man\'s coat.', mods: { atkPct: 0.1 } },
    hunter: { name: 'Dragon\'s Eyes', flavour: 'Slit pupils that see the heat of living things.', mods: { acc: 5, crit: 3 } },
    shadow: { name: 'Coiled Strike', flavour: 'Still as a sleeping wyrm, then very fast.', mods: { crit: 6, def: 1 } },
    divine: { name: 'Dragon Faith', flavour: 'Dragons were worshipped once; something of that answers your prayers.', mods: { healPct: 0.1, def: 1 } },
    arcane: { name: 'Draconic Blood', flavour: 'Magic was a dragon\'s first language, and fire its first word.', mods: { matkPct: 0.1, dmgType: { fire: 0.1 } } },
    nature: { name: 'Wyrm Druid', flavour: 'The land remembers the dragons.', mods: { natkPct: 0.1, def: 1 } },
    monk: { name: 'Iron Butler', flavour: 'Like Sebas Tian: a monk\'s bare fists with a dragon behind them.', mods: { when: 'unarmed', atkFlat: 3 } },
  },
  slime: {
    martial: { name: 'Absorbing Body', flavour: 'Blows sink into you, and you close around the weapon and strike back.', mods: { counter: 0.1, fort: 3 } },
    hunter: { name: 'Acid Spitter', flavour: 'You aim with your whole body.', mods: { when: 'ranged', acc: 4, crit: 3 } },
    shadow: { name: 'Swallowed Whole', flavour: 'Like Solution Epsilon, you hide what you take inside yourself and slowly digest it.', mods: { crit: 3, eva: 3, drain: 0.05 } },
    divine: { name: 'Gel Chalice', flavour: 'Your body holds blessed water like a vessel.', mods: { healPct: 0.1, fort: 2 } },
    arcane: { name: 'Living Solvent', flavour: 'Your body is a reagent: acid magic comes easily.', mods: { dmgType: { acid: 0.2 }, mpPct: 0.05 } },
    nature: { name: 'Mould and Ooze', flavour: 'Kin to every damp thing that grows, and as hard to kill.', mods: { natkPct: 0.05, regen: 0.02 } },
    monk: { name: 'Boneless', flavour: 'No bones to break and no joints to lock.', mods: { eva: 3, fort: 4 } },
  },
  dullahan: {
    martial: { name: 'Headless Rider', flavour: 'A knight of the dead who fought on after losing his head.', mods: { def: 1, fort: 3, acc: 2 } },
    hunter: { name: 'Head Held High', flavour: 'Lift your head above the battle line to see further.', mods: { when: 'ranged', range: 1, crit: 3 } },
    shadow: { name: 'Eyes Around Corners', flavour: 'Your head peers around corners while your body waits.', mods: { crit: 4, acc: 4 } },
    divine: { name: 'Herald of Death', flavour: 'You announce deaths, and your god of death listens closely.', mods: { healPct: 0.15, mdef: 1 } },
    arcane: { name: 'Grave Lantern', flavour: 'Your head shines with cold witch-light.', mods: { dmgType: { negative: 0.1 }, mdef: 2 } },
    nature: { name: 'Barrow Warden', flavour: 'You guard the old burial mounds and what grows on them.', mods: { natkPct: 0.05, def: 1, fort: 2 } },
    monk: { name: 'Gauntlet Brawler', flavour: 'Like Yuri Alpha, you fight with spiked gauntlets and a straight back.', mods: { when: 'unarmed', atkFlat: 2, def: 1 } },
  },
  brain_eater: {
    martial: { name: 'Cold Calculation', flavour: 'You see where each blow will land before it is thrown.', mods: { acc: 4, eva: 2 } },
    hunter: { name: 'Predicted Path', flavour: 'You shoot where the mind behind the target means to go.', mods: { when: 'ranged', acc: 7 } },
    shadow: { name: 'Torturer\'s Hands', flavour: 'Like Neuronist Painkill, you know exactly where it hurts most.', mods: { crit: 7 } },
    divine: { name: 'Mind Priest', flavour: 'You pray with the whole of a vast mind, and no will can be forced on it.', mods: { healPct: 0.05, mdef: 4 } },
    arcane: { name: 'Vast Intellect', flavour: 'A head swollen with thought.', mods: { matkPct: 0.15 } },
    nature: { name: 'Fungal Mind', flavour: 'You think with the moulds, and they think with you.', mods: { natkPct: 0.1, mdef: 2 } },
    monk: { name: 'Mind over Body', flavour: 'A soft body driven by a hard will.', mods: { mdef: 3, fort: 3 } },
  },
  ogre: {
    martial: { name: 'Overwhelming Size', flavour: 'You do not dodge; you are too big to need to.', mods: { hpPct: 0.1, atkFlat: 2 } },
    hunter: { name: 'Boulder Arm', flavour: 'Ogres throw rocks; you draw a bow like you are throwing one.', mods: { when: 'ranged', atkFlat: 3 } },
    shadow: { name: 'Club from the Dark', flavour: 'Big things can wait quietly too.', mods: { crit: 3, atkFlat: 2 } },
    divine: { name: 'Gut Priest', flavour: 'Your god is hunger, and hunger is generous to the well fed.', mods: { healPct: 0.05, hpPct: 0.15 } },
    arcane: { name: 'Brute Magic', flavour: 'Your spells are crude and loud, and you can take a beating while you cast them.', mods: { matkPct: 0.05, hpPct: 0.15 } },
    nature: { name: 'Hill Shaman', flavour: 'You know the bogs and the bone-heaps of the foothills.', mods: { natkPct: 0.05, hpPct: 0.1, def: 1 } },
    monk: { name: 'Stone Fists', flavour: 'Fists the size of a man\'s head.', mods: { when: 'unarmed', atkFlat: 4 } },
  },
  minotaur: {
    martial: { name: 'Bull\'s Charge', flavour: 'Head down and through: anyone who backs away from you gets the horns.', mods: { atkFlat: 1, def: 1, traits: ['zoc'] } },
    hunter: { name: 'Herdsman\'s Aim', flavour: 'Your nation drives herds of men; you never lose one.', mods: { acc: 3, def: 1, crit: 2 } },
    shadow: { name: 'Maze Lurker', flavour: 'A minotaur in the dark of the maze waits where the passages meet: you start every fight hidden.', mods: { crit: 4, traits: ['ambush'] } },
    divine: { name: 'Horned God', flavour: 'You worship the bull of the labyrinth, who blesses the horns.', mods: { healPct: 0.1, atkFlat: 1 } },
    arcane: { name: 'Maze Geometry', flavour: 'The geometry of labyrinths is a kind of magic, and a kind of armour.', mods: { matkPct: 0.05, def: 1, mdef: 1 } },
    nature: { name: 'Pasture Druid', flavour: 'Grass, cattle and blood.', mods: { natkPct: 0.05, hpPct: 0.1 } },
    monk: { name: 'Horn and Hoof', flavour: 'Butt, kick and stamp.', mods: { crit: 3, atkFlat: 1, fort: 2 } },
  },
  troll: {
    martial: { name: 'Long Reach', flavour: 'Arms that hang to your knees: you hit hard and keep hitting.', mods: { atkFlat: 2, regen: 0.01 } },
    hunter: { name: 'Rock Hurler', flavour: 'Trolls throw what comes to hand; you have learned to aim it.', mods: { when: 'ranged', atkFlat: 2, hpPct: 0.05 } },
    shadow: { name: 'Under the Bridge', flavour: 'A troll waiting in the dark under a bridge is very hard to see until it moves.', mods: { crit: 3, hpPct: 0.05, traits: ['ambush'] } },
    divine: { name: 'Mountain Blood', flavour: 'Your god is old and made of stone, and it mends what it owns.', mods: { healPct: 0.05, regen: 0.01 } },
    arcane: { name: 'Thick Skull', flavour: 'Spells come slowly to you, and spells aimed at you bounce off.', mods: { matkPct: 0.04, mdef: 3, hpPct: 0.05 } },
    nature: { name: 'Rot and Moss', flavour: 'Trolls sleep under the moss; the moss answers when you call.', mods: { natkPct: 0.05, regen: 0.015 } },
    monk: { name: 'Knuckle-Walker', flavour: 'Your fists are where your feet would be on a smaller creature.', mods: { when: 'unarmed', atkFlat: 3, hpPct: 0.05 } },
  },
  beastman: {
    martial: { name: 'Pride Warrior', flavour: 'You fight in the front of the raiding band, where the first blood is.', mods: { atkFlat: 1, crit: 3 } },
    hunter: { name: 'Night Hunter', flavour: 'A cat\'s eyes on the trail and a cat\'s patience at the end of it.', mods: { acc: 5, crit: 2 } },
    shadow: { name: 'Silent Paws', flavour: 'Padded feet on any ground: nothing hears you come.', mods: { eva: 3, crit: 4, traits: ['ambush'] } },
    divine: { name: 'Sun-Mane Priest', flavour: 'You pray to the great cat in the sun, and it gives its strength.', mods: { healPct: 0.05, atkFlat: 1, eva: 2 } },
    arcane: { name: 'Feral Spark', flavour: 'Your magic comes in bounds, like you do.', mods: { matkPct: 0.08, eva: 2 } },
    nature: { name: 'Pride of the Plains', flavour: 'The grasslands know their hunters.', mods: { natkPct: 0.05, move: 1 } },
    monk: { name: 'Claw Style', flavour: 'You fight with what you were born with, and train it every day.', mods: { when: 'unarmed', atkFlat: 3, crit: 2 } },
  },
  bafolk: {
    martial: { name: 'Hill Charger', flavour: 'Head down, horns first, downhill: there is no better way to start a fight.', mods: { atkFlat: 1, def: 1, eva: 2 } },
    hunter: { name: 'Crag Watcher', flavour: 'From a rock high on the hill a goat sees everything coming.', mods: { acc: 4, eva: 2 } },
    shadow: { name: 'Goat Path', flavour: 'You know the ways along the cliffs that nobody else can follow.', mods: { eva: 4, traits: ['slippery'] } },
    divine: { name: 'Hill Gods\' Horns', flavour: 'The gods of the Abelion Hills are horned too.', mods: { healPct: 0.05, def: 2 } },
    arcane: { name: 'Storm-Struck', flavour: 'Lightning finds the high places, and you were standing on one.', mods: { matkPct: 0.06, mdef: 2 } },
    nature: { name: 'Herd Shaman', flavour: 'Every hill-goat is your kin, and the grass grows where you walk.', mods: { natkPct: 0.06, def: 1 } },
    monk: { name: 'Horn and Knee', flavour: 'Butt, knee, kick: the hill tribes\' way of fighting with no weapons.', mods: { when: 'unarmed', atkFlat: 2, eva: 3 } },
  },
  birdman: {
    martial: { name: 'Taloned Fighter', flavour: 'You strike from above, so there is no shield in the way.', mods: { acc: 3, atkFlat: 1, eva: 1 } },
    hunter: { name: 'Hawk\'s Eye', flavour: 'Like Peroroncino, you shoot from heights where no arrow comes back at you.', mods: { when: 'ranged', acc: 6, crit: 4 } },
    shadow: { name: 'Silent Wings', flavour: 'An owl\'s feathers make no sound: you are on them before they look up.', mods: { eva: 4, crit: 3 } },
    divine: { name: 'Sky Priest', flavour: 'You pray in the open sky, nearer the gods than anyone.', mods: { healPct: 0.08, eva: 2 } },
    arcane: { name: 'Wind-Taught', flavour: 'The winds carry spells further when they are yours.', mods: { matkPct: 0.06, eva: 3 } },
    nature: { name: 'Eyrie Druid', flavour: 'Every bird of the cliffs is your kin.', mods: { natkPct: 0.06, eva: 2, acc: 2 } },
    monk: { name: 'Crane Style', flavour: 'Balance on one leg, wings out, then the other leg in the face.', mods: { when: 'unarmed', atkFlat: 2, eva: 4 } },
  },
  naga: {
    martial: { name: 'Serpent Coil', flavour: 'Whatever you hit, your tail holds: nobody walks away from you.', mods: { def: 1, atkFlat: 1, traits: ['zoc'] } },
    hunter: { name: 'Patient Strike', flavour: 'A snake waits, and waits, and strikes once.', mods: { acc: 3, crit: 4 } },
    shadow: { name: 'Hidden Coil', flavour: 'In reeds and shadows you are only another root, until you move.', mods: { crit: 3, eva: 2, traits: ['ambush'] } },
    divine: { name: 'Shedding Faith', flavour: 'Each year you shed your skin, and your god renews you.', mods: { healPct: 0.08, regen: 0.01 } },
    arcane: { name: 'Old Cunning', flavour: 'Ryraryus lived long by thinking faster than his enemies.', mods: { matkPct: 0.12, mdef: 1 } },
    nature: { name: 'Marsh Serpent', flavour: 'The fens and the forest pools are yours.', mods: { natkPct: 0.08, eva: 2 } },
    monk: { name: 'Coil Style', flavour: 'You strike with the whole length of your body.', mods: { when: 'unarmed', atkFlat: 2, def: 2 } },
  },
  frost_giant: {
    martial: { name: 'Giant\'s Swing', flavour: 'A weapon the length of a man, swung by something twice the size of one.', mods: { atkFlat: 3, eva: -2 } },
    hunter: { name: 'Boulder Thrower', flavour: 'Giants throw rocks the size of a cart; you have learned to throw smaller ones well.', mods: { when: 'ranged', atkFlat: 3, acc: 2 } },
    shadow: { name: 'Snowdrift', flavour: 'Something that big should not be able to hide in the snow, and yet.', mods: { crit: 3, def: 2 } },
    divine: { name: 'Priest of the Cold', flavour: 'The cold gods keep their children alive in the worst of winter.', mods: { healPct: 0.06, hpPct: 0.08 } },
    arcane: { name: 'Rime Runes', flavour: 'Runes cut in ice hold their magic as long as the cold does.', mods: { matkPct: 0.06, def: 2 } },
    nature: { name: 'Peak Shaman', flavour: 'The avalanche and the glacier answer to you.', mods: { natkPct: 0.06, hpPct: 0.08 } },
    monk: { name: 'Glacier Fists', flavour: 'Fists like blocks of ice, and as cold.', mods: { when: 'unarmed', atkFlat: 4, def: 1 } },
  },
  quagoa: {
    martial: { name: 'Tunnel Fighter', flavour: 'Quagoa fight shoulder to shoulder in narrow places, and hold them.', mods: { def: 2, traits: ['block'] } },
    hunter: { name: 'Deep-Eyed', flavour: 'Eyes made for the dark see the smallest movement.', mods: { acc: 5, def: 1 } },
    shadow: { name: 'From Below', flavour: 'You come from below, where nobody looks.', mods: { crit: 4, def: 1, traits: ['ambush'] } },
    divine: { name: 'Stone Mother', flavour: 'The quagoa pray to the deep rock, and it shelters them.', mods: { healPct: 0.05, def: 2, mdef: 1 } },
    arcane: { name: 'Ore-Fed Mind', flavour: 'What you ate as a child hardened more than your fur.', mods: { matkPct: 0.06, mdef: 2, def: 1 } },
    nature: { name: 'Lizard-Herder', flavour: 'You raise the food lizards in the dark, and the dark is kind to you.', mods: { natkPct: 0.05, def: 1, hpPct: 0.05 } },
    monk: { name: 'Digging Claws', flavour: 'Claws that go through rock go through people.', mods: { when: 'unarmed', atkFlat: 3, def: 1 } },
  },
  zern: {
    martial: { name: 'Hive Soldier', flavour: 'You were made for the front rank, shell first.', mods: { def: 2, acc: 2 } },
    hunter: { name: 'Faceted Aim', flavour: 'A thousand eyes see the target from a thousand angles.', mods: { acc: 6, def: 1 } },
    shadow: { name: 'Shell-Gap Stinger', flavour: 'You know where shells part, yours and everyone else\'s.', mods: { crit: 5, acc: 1 } },
    divine: { name: 'Hive Queen\'s Faith', flavour: 'The hive is a temple and its queen its god.', mods: { healPct: 0.05, mdef: 3 } },
    arcane: { name: 'Hive Calculation', flavour: 'Many small minds working one problem, all of them yours.', mods: { matkPct: 0.08, acc: 2 } },
    nature: { name: 'Hive Keeper', flavour: 'The hive grows what it eats, and you tend it.', mods: { natkPct: 0.06, def: 1, acc: 1 } },
    monk: { name: 'Mantis Style', flavour: 'Forelimbs folded, waiting, then struck out faster than eyes follow.', mods: { when: 'unarmed', atkFlat: 2, crit: 3 } },
  },
  frost_dragon: {
    martial: { name: 'Tooth and Claw', flavour: 'A dragon needs no weapon: claws, teeth and a tail are better than anything a smith makes.', mods: { atkFlat: 3, crit: 2 } },
    hunter: { name: 'Sky Hunter', flavour: 'You hunt from the air, as dragons do, and nothing on the ground sees you first.', mods: { acc: 5, eva: 3 } },
    shadow: { name: 'Snowblind', flavour: 'White scales on white snow: you are on them before they know the drift has moved.', mods: { crit: 5, eva: 1, traits: ['ambush'] } },
    divine: { name: 'Old Worship', flavour: 'Men once prayed to dragons; something of the habit answers you.', mods: { healPct: 0.06, def: 2, mdef: 2 } },
    arcane: { name: 'Draconic Tier Magic', flavour: 'Frost dragons learn tier magic; their great lord reached the third tier.', mods: { matkPct: 0.08, resist: { cold: 0.9 } } },
    nature: { name: 'Glacier-Born', flavour: 'The ice of the peaks is your kin, and it answers.', mods: { natkPct: 0.06, dmgType: { cold: 0.1 } } },
    monk: { name: 'Wyrm Style', flavour: 'Claws, wings and tail turned to a discipline.', mods: { when: 'unarmed', atkFlat: 3, eva: 2 } },
  },
  death_knight: {
    martial: { name: 'Flamberge and Tower Shield', flavour: 'The Death Knight\'s two tools since it first rose.', mods: { def: 2, atkFlat: 2, fort: 2 } },
    hunter: { name: 'Corpse-Eyed', flavour: 'Dead eyes do not blink, or water, or look away.', mods: { acc: 4, fort: 3 } },
    shadow: { name: 'Silent Rot', flavour: 'Nothing that big should move so quietly; but the dead do not breathe.', mods: { crit: 4, fort: 2 } },
    divine: { name: 'Knight of the Grave', flavour: 'You serve the god of death as you once served a lord.', mods: { healPct: 0.1, def: 1, fort: 1 } },
    arcane: { name: 'Dead Knight\'s Hex', flavour: 'Your spells come out of the grave with you.', mods: { dmgType: { negative: 0.12 }, def: 1 } },
    nature: { name: 'Grave Mould', flavour: 'What grows on the dead grows for you.', mods: { natkPct: 0.05, dmgType: { negative: 0.05 } } },
    monk: { name: 'Gauntlets of the Dead', flavour: 'Dead fists do not feel the bones they break.', mods: { when: 'unarmed', atkFlat: 3, fort: 2 } },
  },
  ghost: {
    martial: { name: 'Phantom Blade', flavour: 'A sword in a hand that is not quite there is hard to parry.', mods: { acc: 3, eva: 3, crit: 1 } },
    hunter: { name: 'Drifting Archer', flavour: 'You shoot from where nobody stands.', mods: { when: 'ranged', acc: 4, eva: 3 } },
    shadow: { name: 'Through the Wall', flavour: 'Locks were for the living.', mods: { eva: 5, crit: 3, acc: 1 } },
    divine: { name: 'Restless Prayer', flavour: 'You prayed when you died, and you never finished.', mods: { healPct: 0.07, eva: 3 } },
    arcane: { name: 'Ectoplasm', flavour: 'Your spells come out of you like mist.', mods: { matkPct: 0.07, eva: 2, dmgType: { negative: 0.05 } } },
    nature: { name: 'Will-o\'-the-Wisp', flavour: 'Marsh lights follow you, and lead others astray.', mods: { natkPct: 0.05, eva: 4 } },
    monk: { name: 'Cold Hands', flavour: 'A blow from a dead hand goes deeper than flesh.', mods: { when: 'unarmed', atkFlat: 1, eva: 5 } },
  },
  succubus: {
    martial: { name: 'Black Wings', flavour: 'Your wings are a second guard, and a second blow.', mods: { atkPct: 0.04, eva: 3 } },
    hunter: { name: 'Heart-Seeker', flavour: 'You always know where the heart is.', mods: { when: 'ranged', crit: 5, acc: 2 } },
    shadow: { name: 'Sweet Poison', flavour: 'A smile first, then the knife.', mods: { crit: 6, mdef: 2 } },
    divine: { name: 'Fallen Choir', flavour: 'Devils pray too, to powers that like being asked.', mods: { healPct: 0.06, mdef: 3 } },
    arcane: { name: 'Allure', flavour: 'Minds open for you before your spells reach them.', mods: { matkPct: 0.1, mdef: 1 } },
    nature: { name: 'Night Garden', flavour: 'Night-flowers open as you pass.', mods: { natkPct: 0.07, mdef: 2 } },
    monk: { name: 'Dancer\'s Kick', flavour: 'Every blow looks like a step in a dance.', mods: { when: 'unarmed', atkFlat: 1, crit: 4 } },
  },
  // a magical beast: one you play (data/races.js), and the Wise King of the Forest, who is one too (her class cards
  // read these through character.featureRace, and in battle they count through game.js monsterAlly)
  magical_beast: {
    martial: { name: 'Beast of Legend', flavour: 'Mana pooled over a long life makes a magical beast big, tough and hard to shift; the Wise King held the south of the forest for two hundred years by strength alone.', mods: { hpPct: 0.1, def: 2, fort: 2 } },
    hunter: { name: 'Twitching Whiskers', flavour: 'Whiskers, ears and a nose that feel the air move before any eye sees what moved it.', mods: { acc: 6, eva: 2 } },
    shadow: { name: 'Den and Pounce', flavour: 'A beast that digs its own den knows every fold of the ground to hide in, and how to come out of it fast.', mods: { eva: 5, crit: 4 } },
    divine: { name: 'Blessing of the Old Wood', flavour: 'The spirits of the wild places favour the old beasts that rule them, and their favour mends you slowly.', mods: { regen: 0.02, mdef: 2 } },
    arcane: { name: 'Mana-Steeped', flavour: 'Mana has pooled in your body for years: spells slide off what is already full of it, and your own come stronger.', mods: { mdef: 3, matkPct: 0.06 } },
    nature: { name: 'Ruler of the Wood', flavour: 'The wood a magical beast rules answers it: its roots and herbs keep you strong.', mods: { hpPct: 0.05, regen: 0.02 } },
    monk: { name: 'Lashing Tail', flavour: 'Your tail is a weapon of its own, and lashes at anyone who comes close.', mods: { when: 'unarmed', counter: 0.15, atkFlat: 2 } },
  },
  beast: { // a tamed or lair beast: wolves, boars and the like
    martial: { name: 'Thick Hide', flavour: 'Trained to fight beside soldiers, it learns to take a blow and keep coming.', mods: { hpPct: 0.1, def: 1 } },
    hunter: { name: 'Hunting Instinct', flavour: 'It knows how to run prey down and where to bite.', mods: { acc: 5, crit: 4 } },
    shadow: { name: 'Stalker', flavour: 'Low to the ground and silent until it strikes.', mods: { eva: 4, crit: 5 } },
    divine: { name: 'Temple Beast', flavour: 'Raised near a shrine, it stands steadier than a wild animal against what is not natural.', mods: { mdef: 3, fort: 2 } },
    arcane: { name: 'Familiar\'s Sense', flavour: 'Kept close to magic, it has learned to shake spells off.', mods: { mdef: 4 } },
    nature: { name: 'Wild Heart', flavour: 'Still close to the wild it came from: its wounds close fast.', mods: { regen: 0.02, hpPct: 0.05 } },
    monk: { name: 'Fang and Claw', flavour: 'Every part of it is a weapon.', mods: { atkFlat: 2, counter: 0.1 } },
  },
};
// The kinds above that are not races (data/races.js): their names, and how a class card says "as one of them".
// (A tamed or lair beast is kept as a person of no race in particular: it fights in its own body, game.js monsterAlly.)
export const KINDS = {
  beast: { name: 'Beast', as: 'a beast' },
};
// A monster in your service whose class features are a race's (character.featureRace): Hamsuke is a magical beast.
export const MONSTER_KIND = { hamsuke: 'magical_beast' };

// Plain words for the numbers, so the text can never disagree with the effect.
const WHEN_TEXT = { ranged: 'With a ranged weapon in hand', sword: 'With a sword in hand', shield: 'With a shield', unarmed: 'Fighting with bare fists (wraps and knuckles count)', armoured: 'In medium or heavy armour', light: 'In light armour or none', unarmoured: 'Wearing nothing heavier than cloth' };
const pct = (v) => Math.round(v * 1000) / 10; // 1.5% stays 1.5%, not 2%
const sgn = (v) => (v > 0 ? '+' : '−') + Math.abs(v);
const DTYPE = { fire: 'Fire', cold: 'Cold', lightning: 'Lightning', holy: 'Holy', negative: 'Negative-energy', acid: 'Acid', arcane: 'Arcane' };
export function modsText(m, TRAITS = {}) {
  const out = [];
  const add = (k, f) => { if (m[k]) out.push(f(m[k])); };
  add('acc', (v) => `accuracy ${sgn(v)}`);
  add('def', (v) => `defence ${sgn(v)}`);
  add('eva', (v) => `evasion ${sgn(v)}`);
  add('crit', (v) => `critical chance ${sgn(v)}%`);
  add('atkFlat', (v) => `${sgn(v)} damage per hit`);
  add('atkPct', (v) => `weapon damage ${sgn(pct(v))}%`);
  add('matkPct', (v) => `Spell power ${sgn(pct(v))}%`);
  add('natkPct', (v) => `Nature power ${sgn(pct(v))}%`);
  add('healPct', (v) => `Healing power ${sgn(pct(v))}%`);
  add('mpPct', (v) => `max MP ${sgn(pct(v))}%`);
  add('hpPct', (v) => `max HP ${sgn(pct(v))}%`);
  add('move', (v) => `move ${sgn(v)}`);
  add('range', (v) => reachText(v, true));
  add('regen', (v) => `regenerate ${pct(v)}% of max HP each turn in battle`);
  add('counter', (v) => `${pct(v)}% chance to strike back at anyone who attacks you within reach of your weapon, hit or dodged`);
  add('fort', (v) => `Fortitude ${sgn(v)}`);
  add('mdef', (v) => `magic defence ${sgn(v)}`);
  add('drain', (v) => `weapon hits heal you ${pct(v)}% of the damage dealt`);
  add('castFailPct', (v) => `armour spoils your spells ${pct(-v)}% less often`);
  for (const [k, v] of Object.entries(m.dmgType || {})) out.push(`${DTYPE[k] || k} damage you deal ${sgn(pct(v))}%`);
  const bane = Object.entries(m.bane || {});
  if (bane.length) out.push(`${m.spellBane ? 'damage' : 'weapon hits'} ${sgn(pct(bane[0][1]))}% against ${bane.map(([k]) => (k === 'undead' ? 'the undead' : k + 's')).join(' and ')}`);
  for (const [k, v] of Object.entries(m.resist || {})) out.push(`${k} damage taken ${v > 1 ? '+' : '−'}${pct(Math.abs(1 - v))}%`);
  for (const t of m.traits || []) out.push(`battle trait ${TRAITS[t]?.name || t}${TRAITS[t] ? ` (${TRAITS[t].desc.replace(/\.$/, '')})` : ''}`);
  const s = out.join(', ');
  const body = s.charAt(0).toUpperCase() + s.slice(1);
  return m.when ? `${WHEN_TEXT[m.when]}: ${s}.` : `${body}.`;
}
// The passive ability id of a race's feature for a class family.
export const rcId = (race, fam) => `rc_${race}_${fam}`;
