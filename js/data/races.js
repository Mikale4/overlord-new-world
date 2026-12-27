// Playable races, following the New World's split into humanoids, demi-humans and heteromorphs.
// acceptance: how human settlements treat an undisguised member: accepted | shunned | hostile | awe
// resist: damage-type multipliers (0.5 = takes half, 0 = immune, 1.5 = weak, -1 = healed by it)

import { OVERHAUL } from './overhaul.js';

export const RACES = {
  human: {
    name: 'Human', cat: 'Humanoid', acceptance: 'accepted',
    desc: 'Short-lived and numerous. Humans have no racial levels to spend, so every level goes to a job class, and they learn quickly.',
    attr: { cha: 1 }, freePoints: 2, xpMult: 1.1, traits: ['Adaptable: +10% experience', 'Versatile: +2 attribute points at creation'],
    resist: {}, immune: [],
  },
  elf: {
    name: 'Elf', cat: 'Humanoid', acceptance: 'accepted',
    desc: 'Graceful forest folk. Rare in the Kingdom; in the Slane Theocracy many are enslaved, so some elves meet humans warily.',
    attr: { dex: 2, int: 1, con: -1 }, traits: ['Keen senses: +8 accuracy', 'Forest-born: +10 evasion in battles fought in the forest'], resist: { mental: 0.75 }, immune: [], acc: 8, forestEva: 10,
  },
  dark_elf: {
    name: 'Dark Elf', cat: 'Humanoid', acceptance: 'accepted',
    desc: 'Dusky-skinned elves of the deep woods, at home with beasts and nature magic. See in darkness.',
    attr: { dex: 2, wis: 1, cha: -1 }, traits: ['Darkvision', 'Beast affinity: summoned and tamed beasts +20% stats'], resist: { mental: 0.85 }, immune: [], darkvision: true,
  },
  dwarf: {
    name: 'Dwarf', cat: 'Humanoid', acceptance: 'accepted',
    desc: 'Stout mountain folk from beyond the Azerlisia range. Tough, poison-hardy and gifted at the forge.',
    attr: { con: 2, str: 1, dex: -1 }, traits: ['Darkvision', 'Stoneborn: mining and smithing +25%', 'Short legs: -1 move'], resist: { poison: 0.5, blunt: 0.9 }, immune: [], darkvision: true, move: -1, craft: { smithing: 1.25, mining: 1.25 },
  },
  goblin: {
    name: 'Goblin', cat: 'Demi-human', acceptance: 'shunned',
    desc: 'Small, quick and underestimated. Human towns distrust goblins: guards watch you and merchants charge more.',
    attr: { dex: 2, str: -1, cha: -1 }, traits: ['Small: +6 evasion', 'Sneaky: 15% harder to notice, and +15% damage when striking from behind or from hiding', 'Darkvision'], resist: {}, immune: [], darkvision: true, eva: 6, sneakDmg: 0.15, stealth: 0.85,
    racial: ['goblin_kin', 'hobgoblin'],
  },
  orc: {
    name: 'Orc', cat: 'Demi-human', acceptance: 'shunned',
    desc: 'Powerful and brutal. Few humans will deal fairly with an orc.',
    attr: { str: 3, con: 1, int: -2, cha: -1 }, traits: ['Brutal: critical hits deal +25% damage', 'Thick hide: +1 defence'], resist: {}, immune: [], critDmg: 0.25, def: 1,
    racial: ['orc_blood', 'orc_warlord'],
  },
  lizardman: {
    name: 'Lizardman', cat: 'Demi-human', acceptance: 'shunned',
    desc: 'Scaled warriors of the great lake. Strong swimmers with natural armour; the cold slows them.',
    attr: { con: 2, str: 1, int: -1, cha: -1 }, traits: ['Scales: +2 defence', 'Swimmer: swims 60% faster, and water costs no extra movement in battle', 'Cold-blooded: weak to cold'], resist: { cold: 1.25, poison: 0.8 }, immune: [], def: 2, swim: true,
    racial: ['lizard_warrior', 'lizard_elder'],
  },
  vampire: {
    name: 'Vampire', cat: 'Heteromorph (Undead)', acceptance: 'hostile', undead: true,
    desc: 'An undead predator who can pass for human at a distance. Drinks life, fears the sun and holy light.',
    attr: { str: 2, dex: 1, cha: 1 }, traits: ['Undead: immune to poison, sleep and fear; negative energy heals', 'Life drain: weapon hits heal 10% of the damage dealt', 'Undying flesh: regenerate 1% of max HP each turn in battle (not while festering)', 'Sunlight weakness: -15% damage and defence outdoors by day unless hooded (gone for good with True Vampire, the last vampire racial class: Daywalker)', 'Darkvision'],
    resist: { holy: 1.5, fire: 1.25, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'bleed'], darkvision: true, drain: 0.1, regen: 0.01, sunWeak: true,
    racial: ['vampire', 'true_vampire'],
  },
  skeleton: {
    name: 'Skeleton', cat: 'Heteromorph (Undead)', acceptance: 'hostile', undead: true,
    desc: 'Animated bones. Arrows pass between your ribs; maces and holy power shatter you. The path that leads, one day, toward Elder Lich and Overlord.',
    attr: { dex: 1, con: 1, cha: -2 }, traits: ['Undead: immune to poison, sleep, fear and bleeding; negative energy heals', 'Hollow frame: piercing damage halved', 'Brittle: blunt and holy damage +50%', 'Darkvision'],
    resist: { pierce: 0.5, blunt: 1.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'bleed', 'charm'], darkvision: true,
    racial: ['skeleton', 'skeleton_warrior', 'skeleton_mage', 'elder_lich', 'overlord'],
  },
  zombie: {
    name: 'Zombie', cat: 'Heteromorph (Undead)', acceptance: 'hostile', undead: true,
    desc: 'Rotting, relentless and very hard to put down. Slow, but nothing short of fire stops you for long.',
    attr: { str: 2, con: 3, dex: -2, int: -2, cha: -2 }, traits: ['Undead: immune to poison, sleep, fear; negative energy heals', 'Relentless: regenerate 3% HP per turn (not while festering)', 'Flammable: fire and holy +50%'],
    resist: { fire: 1.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'charm'], regen: 0.03, move: -1,
    racial: ['zombie', 'ghoul', 'ghast'],
  },
  demon: {
    name: 'Demon', cat: 'Heteromorph', acceptance: 'hostile',
    desc: 'A being of the lower planes, horned and tailed. Fire is a friend; holy light is not.',
    attr: { str: 1, int: 1, cha: 1 }, traits: ['Infernal: fire damage halved', 'Unholy: holy damage +50%', 'Darkvision'],
    resist: { fire: 0.5, holy: 1.5 }, immune: [], darkvision: true,
    racial: ['imp', 'demon', 'arch_devil'],
  },
  angel: {
    name: 'Angel', cat: 'Heteromorph', acceptance: 'awe',
    desc: 'A winged being of light. The Theocracy summons lesser angels to war, so humans react with awe and suspicion in equal measure.',
    attr: { wis: 2, cha: 1 }, traits: ['Radiant: holy damage halved', 'Dark-touched: negative damage +50%', 'Winged: ignore height when moving in battle'],
    resist: { holy: 0.5, negative: 1.5 }, immune: [], flying: true,
    racial: ['angel', 'archangel', 'principality'],
  },
  // this game's own: the story never shows a race of fallen angels (README "Fallen Angel")
  fallen_angel: {
    name: 'Fallen Angel', cat: 'Heteromorph', acceptance: 'shunned',
    desc: 'An angel that fell, or was cast down: black or ash-grey wings, a halo cracked and dim or gone, and no heaven left to answer to. A fallen angel grows by giving itself to its own nature rather than to any trade: each of its racial classes taken to the full brings another Lesser Fallen Angel to its side in battle. People step aside for it in the street. (This game\'s own race: the story names no fallen angels.)',
    attr: { cha: 2, wis: 1, dex: 1, con: -1 },
    traits: ['Fallen light: your holy spells and prayers turn dark (Unholy Smite, Desecrate, Grave Smite), but your healing still mends the living', 'Ruin-born: negative damage halved', 'Cast down: holy damage +25%, and Holy Water burns you', 'Winged: ignore height when moving in battle', 'Darkvision', 'Ageless: never grows old, and has no children the way mortals do', 'Unbound song: a Fallen Angel Bard keeps whatever it holds and wears (no Bard\'s-gear rule), and its charms take angels and humans more easily (Song of the Fall)'],
    resist: { negative: 0.5, holy: 1.25 }, immune: [], flying: true, darkvision: true,
    racial: ['fallen_angel', 'fallen_archangel', 'lord_of_the_fall'],
  },
  insectoid: {
    name: 'Insectoid', cat: 'Heteromorph', acceptance: 'hostile',
    desc: 'A chitin-armoured vermin-kin, like the warrior Cocytus. Hard to wound; fire cracks your shell.',
    attr: { con: 2, str: 1, cha: -2 }, traits: ['Chitin: +3 defence', 'Compound eyes: +5 accuracy', 'Fire weakness'],
    resist: { poison: 0.5, fire: 1.25 }, immune: [], def: 3, acc: 5,
    racial: ['insect_warrior', 'vermin_lord'],
  },
  doppelganger: {
    name: 'Doppelganger', cat: 'Heteromorph', acceptance: 'accepted', mimic: true,
    desc: 'A faceless shape-shifter. You wear a human face by default, so towns accept you, but sharp-eyed people may notice something wrong.',
    attr: { cha: 2, int: 1, con: -1 }, traits: ['Mimicry: pass as human without a disguise (close inspection can reveal you)', 'Mental resistance'],
    resist: { mental: 0.5 }, immune: [],
    racial: ['doppelganger', 'greater_doppelganger'],
  },
  automaton: {
    name: 'Automaton', cat: 'Heteromorph (Construct)', acceptance: 'shunned',
    desc: 'A made thing of brass and steel, like the gunner CZ2128 Delta. No need to eat or breathe; lightning scrambles you.',
    attr: { con: 2, int: 1, cha: -2, wis: -1 }, traits: ['Construct: immune to poison, bleed, sleep and charm', 'Plated: +2 defence', 'Conductive: lightning +50%'],
    resist: { lightning: 1.5, poison: 0 }, immune: ['poison', 'bleed', 'sleep', 'charm'], def: 2,
    racial: ['automaton', 'war_automaton'],
  },
  half_elf: {
    name: 'Half-Elf', cat: 'Humanoid', acceptance: 'accepted',
    desc: 'Born between two peoples, at home in neither. A half-elf has no racial class, so every level goes to a job class; and something of an elf\'s eye and an elf\'s calm comes with the blood.',
    attr: { dex: 1, int: 1 }, freePoints: 1, xpMult: 1.05, traits: ['Two worlds: +5% experience and +1 attribute point at creation', 'Elven eye: +4 accuracy', 'Even temper: mind-affecting effects 10% weaker'],
    resist: { mental: 0.9 }, immune: [], acc: 4,
  },
  werewolf: {
    name: 'Werewolf', cat: 'Heteromorph', acceptance: 'shunned',
    desc: 'A wolf in a person\'s shape, like the battle maid Lupusregina Beta. The ears and the tail give you away, so towns watch you closely; the wolf\'s blood closes your wounds.',
    attr: { str: 1, dex: 1, con: 1, int: -1 }, traits: ['Wolf\'s stride: +1 move in battle', 'Keen nose: +5 accuracy', 'Wolf\'s blood: regenerate 2% of max HP each turn in battle (not while festering)', 'Blood hunger: weapon hits heal 5% of the damage dealt', 'Darkvision'],
    resist: {}, immune: [], acc: 5, move: 1, regen: 0.02, drain: 0.05, darkvision: true,
    racial: ['werewolf', 'alpha_werewolf'],
  },
  dragonoid: {
    name: 'Dragonoid', cat: 'Heteromorph', acceptance: 'accepted',
    desc: 'A dragon wearing a human body, like Sebas Tian, Nazarick\'s butler. You pass for human but for a few scales and a dragon\'s eyes; inside the body is a dragon\'s strength and hide.',
    attr: { str: 2, con: 1, wis: 1, dex: -1, int: -1 }, traits: ['Dragon\'s hide: +2 defence', 'Dragon\'s vigour: +10% max HP', 'Fire-blooded: fire damage −25%'],
    resist: { fire: 0.75 }, immune: [], def: 2, hpPct: 0.1,
    racial: ['dragonoid', 'elder_dragonoid'],
  },
  slime: {
    name: 'Slime', cat: 'Heteromorph', acceptance: 'hostile',
    desc: 'A living ooze holding a person\'s shape, like the battle maid Solution Epsilon. Blades pass through you; acid is what you are made of; the cold sets you solid.',
    attr: { con: 2, dex: 1, str: -1, cha: -1 }, traits: ['Gel body: piercing damage halved, slashing −25%', 'Acidic: immune to acid and poison', 'No blood, no eyes: cannot bleed or be blinded', 'Congeals: cold damage +50%'],
    resist: { pierce: 0.5, slash: 0.75, acid: 0, poison: 0, cold: 1.5 }, immune: ['poison', 'bleed', 'blind'],
    racial: ['slime', 'predatory_slime'],
  },
  dullahan: {
    name: 'Dullahan', cat: 'Heteromorph (Undead)', acceptance: 'hostile', undead: true,
    desc: 'A headless knight of the dead whose head is held on by will and a high collar, like the battle maid Yuri Alpha. Undead, tireless, and able to look where the body cannot.',
    attr: { str: 2, con: 1, cha: -1 }, traits: ['Undead: immune to poison, sleep, fear and bleeding; negative energy heals', 'Head apart: +4 accuracy', 'Holy damage +50%', 'Darkvision'],
    resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'bleed'], acc: 4, darkvision: true,
    racial: ['dullahan', 'headless_knight'],
  },
  brain_eater: {
    name: 'Brain Eater', cat: 'Heteromorph', acceptance: 'hostile',
    desc: 'A swollen-headed thing with feelers for a mouth that feeds on minds, like Neuronist Painkill, Nazarick\'s torturer. A brilliant, cold intellect in a soft body.',
    attr: { int: 3, wis: 1, str: -1, con: -1 }, traits: ['Mind-eater: mind-affecting effects halved', 'Darkvision', 'Soft body: blunt damage +25%'],
    resist: { mental: 0.5, blunt: 1.25 }, immune: [], darkvision: true,
    racial: ['brain_eater', 'elder_brain'],
  },
  ogre: {
    name: 'Ogre', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'A huge, hungry brute from the forests and the mountain foothills. Humans fight ogres on sight; ogres usually start it.',
    attr: { str: 4, con: 2, int: -2, dex: -1, cha: -2 }, traits: ['Huge: +15% max HP', 'Thick hide: +1 defence', 'Dull: mind-affecting effects 25% stronger'],
    resist: { mental: 1.25 }, immune: [], def: 1, hpPct: 0.15,
    racial: ['ogre_brute', 'ogre_chieftain'],
  },
  minotaur: {
    name: 'Minotaur', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'Bull-headed demi-humans of the Great Minotaur Nation far to the south, who keep humans as livestock. Horns, hide and a sense of direction no maze can fool.',
    attr: { str: 3, con: 2, int: -1, cha: -2 }, traits: ['Horns: critical hits deal +15% damage', 'Bull\'s hide: +10% max HP', 'Labyrinth sense: darkvision'],
    resist: {}, immune: [], critDmg: 0.15, hpPct: 0.1, darkvision: true,
    racial: ['minotaur', 'minotaur_lord'],
  },
  // ---------------- the peoples of the mountains, the hills and the forest's edges ----------------
  // (each race's place and canon figure is the books'; the numbers, and anything a description marks as this game's, are not)
  troll: {
    name: 'Troll', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'A huge, long-nosed brute, like Gu the War Troll who ruled the east of the forest of Tob. Your wounds close as you watch (this game gives trolls regeneration, as old stories do, and the fear of fire that goes with it).',
    attr: { str: 3, con: 3, dex: -1, int: -2, cha: -2 }, traits: ['Regeneration: regain 3% of max HP each turn in battle (not while festering)', 'Huge: +10% max HP', 'Burns: fire and acid damage +50%', 'Darkvision'],
    resist: { fire: 1.5, acid: 1.5 }, immune: [], regen: 0.03, hpPct: 0.1, darkvision: true,
    racial: ['troll_kin', 'war_troll'],
  },
  beastman: {
    name: 'Beastman', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'A demi-human with the head of a great cat, lion or tiger, from the Beastman nation that raids the Dragon Kingdom and eats the people it takes. Fast, strong, and a hunter\'s nose.',
    attr: { str: 2, dex: 2, con: 1, int: -2, cha: -2 }, traits: ['Claws and fangs: critical hits deal +15% damage', 'Pounce: +1 move in battle', 'Keen nose: +4 accuracy', 'Darkvision'],
    resist: {}, immune: [], critDmg: 0.15, move: 1, acc: 4, darkvision: true,
    racial: ['beastman', 'beast_lord'],
  },
  bafolk: {
    name: 'Bafolk', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'A goat-headed demi-human of the Abelion Hills, one of the hill tribes Jaldabaoth drove against the Holy Kingdom. Their lord Buser wore children\'s skulls; most bafolk are only fierce, sure-footed and hard to surprise.',
    attr: { str: 2, con: 1, dex: 1, int: -1, cha: -2 }, traits: ['Horns: critical hits deal +10% damage', 'Thick fleece: +1 defence, cold damage −25%', 'Wide eyes: +5 evasion'],
    resist: { cold: 0.75 }, immune: [], critDmg: 0.1, def: 1, eva: 5,
    racial: ['bafolk', 'bafolk_lord'],
  },
  birdman: {
    name: 'Birdman', cat: 'Heteromorph', acceptance: 'shunned',
    desc: 'A winged, beaked heteromorph, like Peroroncino, the guild\'s great archer and the maker of Shalltear. Light bones and a hawk\'s eye: you see far and strike from above.',
    attr: { dex: 3, wis: 1, str: -1, con: -1 }, traits: ['Winged: ignore height when moving in battle', 'Hawk-eyed: +8 accuracy', 'Hollow bones: blunt damage +25%'],
    resist: { blunt: 1.25 }, immune: [], flying: true, acc: 8,
    racial: ['birdman', 'sky_lord'],
  },
  naga: {
    name: 'Naga', cat: 'Demi-human', acceptance: 'hostile', noLegs: true,
    desc: 'A serpent from the waist down, like Ryraryus, the "Demonic Serpent of the West" of the forest of Tob: long-lived, cunning and patient. You swim like a snake and shrug off venom; boots are no use to you.',
    attr: { int: 2, wis: 1, con: 1, dex: -1, cha: -1 }, traits: ['Serpent body: swims 60% faster, and water costs no extra movement in battle', 'Venom-proof: poison damage halved', 'Old cunning: mind-affecting effects 25% weaker', 'Cold-blooded: cold damage +25%'],
    resist: { poison: 0.5, mental: 0.75, cold: 1.25 }, immune: [], swim: true,
    racial: ['naga', 'naga_elder'],
  },
  frost_giant: {
    name: 'Frost Giant', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'A giant of the frozen peaks of the Azerlisia Mountains, where the frost giant tribes hunt everything else. Half again a man\'s height, untroubled by the cold, and too big to miss.',
    attr: { str: 4, con: 3, dex: -2, int: -1, cha: -2 }, traits: ['Giant: +20% max HP', 'Frost-born: cold damage −75%', 'Thaws: fire damage +25%', 'Too big to miss: −6 evasion'],
    resist: { cold: 0.25, fire: 1.25 }, immune: [], hpPct: 0.2, eva: -6,
    racial: ['frost_giant', 'giant_jarl'],
  },
  quagoa: {
    name: 'Quagoa', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'A mole-like burrower of the Azerlisia Mountains, whose people took the dwarven capital Feo Berkana and raise food lizards in the deep. A quagoa\'s fur takes the strength of the ore it ate as a child.',
    attr: { con: 2, str: 1, dex: 1, int: -1, cha: -2 }, traits: ['Ore-hardened fur: +2 defence', 'Burrower: mining +25%', 'Darkvision'],
    resist: {}, immune: [], def: 2, darkvision: true, craft: { mining: 1.25 },
    racial: ['quagoa', 'quagoa_clanlord'],
  },
  zern: {
    name: 'Zern', cat: 'Demi-human', acceptance: 'hostile',
    desc: 'An insect-like demi-human of the hive-towns under the Abelion Hills, where males are few and a prince is precious. Colour-blind and hard-shelled; the zern were the first of Jaldabaoth\'s slaves to rise against him.',
    attr: { dex: 2, con: 1, int: 1, cha: -2 }, traits: ['Shell: +2 defence', 'Faceted eyes: +4 accuracy', 'Hive-minded: mind-affecting effects 25% weaker', 'Brittle in fire: fire damage +25%', 'Darkvision'],
    resist: { mental: 0.75, fire: 1.25 }, immune: [], def: 2, acc: 4, darkvision: true,
    racial: ['zern', 'hive_lord'],
  },
  // ---------------- a dragon, two more of the dead, and another of the devils' kind ----------------
  // (each race and its canon figures are the books'; the numbers, and anything a description marks as this game's, are not)
  frost_dragon: {
    name: 'Frost Dragon', cat: 'Dragon', acceptance: 'hostile', beast: 'frost_dragon', noGear: true, natural: true,
    gearSlots: ['acc1', 'acc2'], gearWhy: 'A dragon wears nothing but rings and an amulet',
    desc: 'A young dragon of the frozen peaks of the Azerlisia Mountains, of the brood of Olasird\'arc Haylilyal, who took the dwarves\' old capital Feo Berkana. Dragons are the strongest race of the New World and masters of the sky; frost dragons can learn tier magic, and fear fire. You fight with claws, teeth and breath and wear nothing but rings and an amulet. You can take up any calling and learn all it teaches, but have no hands for what is done with something held (a bow, a gun, a sword or katana, a staff, a flask, a lockpick); your claws serve for fists and blades.',
    attr: { str: 3, con: 3, int: 1, dex: -2, cha: -2 },
    traits: ['Dragon: +3 defence and +20% max HP', 'Claws and teeth: you always fight with them, and they hit harder as you grow', 'Winged: ignore height when moving in battle', 'Frost-born: cold damage −75%', 'Fire weakness: fire damage +50%', 'No hands: only rings and an amulet; any calling, but no skill done with a bow, gun, sword, staff, flask or lockpick', 'Big: −4 evasion', 'Darkvision'],
    resist: { cold: 0.25, fire: 1.5 }, immune: [], def: 3, hpPct: 0.2, eva: -4, flying: true, darkvision: true,
    racial: ['young_dragon', 'dragon_lord'],
  },
  death_knight: {
    name: 'Death Knight', cat: 'Heteromorph (Undead)', acceptance: 'hostile', undead: true, undying: true, squires: true,
    desc: 'A towering undead knight of the kind the Sorcerer King raises from corpses, risen on its own in the New World and, unlike his, able to grow. Rotting and red-eyed: the first killing blow of each fight leaves you standing, and the people you cut down rise again as your squire zombies, as the books\' Death Knights do.',
    attr: { str: 3, con: 2, dex: -1, int: -1, cha: -2 },
    traits: ['Undead: immune to poison, sleep, fear and bleeding; negative energy heals', 'Undying: once a battle, a killing blow leaves you at 1 HP (stacks with other last stands, such as a Shaman\'s Ancestors\' Watch)', 'Squires: the people you kill rise as squire zombies on your side', 'Huge: +10% max HP', 'Holy damage +50%', 'Darkvision'],
    resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'bleed'], hpPct: 0.1, darkvision: true,
    racial: ['death_knight', 'dread_knight'],
  },
  ghost: {
    name: 'Ghost', cat: 'Heteromorph (Undead)', acceptance: 'hostile', undead: true, noLegs: true, ghost: true,
    desc: 'The pale, drifting shade of someone dead, one of the ethereal undead of YGGDRASIL. Blades, arrows and clubs pass half through you; holy light does not. You float on a wisp where your legs were, so boots are no use, and in poor light you are hard to see at all.',
    attr: { dex: 2, wis: 1, str: -2, con: -1 },
    traits: ['Undead: immune to poison, sleep, fear and bleeding; negative energy heals', 'Ethereal: slashing, piercing and blunt damage halved', 'Floating: ignore height when moving in battle', 'Faint: 20% harder to notice', 'Holy damage +50%', 'No feet: no boots', 'Darkvision'],
    resist: { slash: 0.5, pierce: 0.5, blunt: 0.5, holy: 1.5, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'bleed'], flying: true, stealth: 0.8, darkvision: true,
    racial: ['ghost', 'wraith'],
  },
  succubus: {
    name: 'Succubus', cat: 'Heteromorph', acceptance: 'hostile',
    desc: 'A devil of desire, the race of Albedo, Overseer of the Floor Guardians: horns at the temples, black wings at the hips and gold eyes. (A man of this race is an incubus.) Your beauty is a weapon and your mind is hard to touch; holy light burns you.',
    attr: { cha: 3, dex: 1, int: 1, str: -1, con: -1 },
    traits: ['Beguiling: Charm and Sleep you cause last a turn longer, and a blow does not break them', 'Devil\'s mind: mind-affecting effects halved', 'Winged: ignore height when moving in battle', 'Unholy: holy damage +50%', 'Darkvision'],
    resist: { mental: 0.5, holy: 1.5 }, immune: [], flying: true, darkvision: true, beguile: 1,
    racial: ['succubus', 'night_queen'],
  },
  // ---------------- a magical beast ----------------
  // (the kind is the books': the Wise King of the Forest is one, and she had to be registered at the Adventurers' Guild
  // before E-Rantel would let her in; how one you play looks, what it can wear, and the numbers, are this game's)
  magical_beast: {
    name: 'Magical Beast', cat: 'Magical Beast', acceptance: 'shunned', beast: 'magical_beast', natural: 'Claws and fangs',
    gearSlots: ['body', 'acc1', 'acc2'], gearWhy: 'A magical beast has no hands: only armour made into barding, rings and an amulet',
    desc: 'An animal in which mana has pooled over a long life, the kind the Wise King of the Forest is: grown big, long-lived, able to speak and, the cleverest, to cast. (She is the only one of her shape; you are your own.) You walk on four legs, fight with claws, fangs and tail, and grow as you gain levels. Towns are wary of a beast that walks in alone, but most people only stare. You can wear armour made into barding, rings and an amulet. You can take up any calling and learn all it teaches, but have no hands for what is done with something held (a bow, a gun, a sword or katana, a staff, a flask, a lockpick); your claws serve for fists and blades.',
    attr: { str: 2, con: 2, wis: 1, int: -2, cha: -1 },
    traits: ['Magical beast: +10% max HP and +1 defence', 'Claws and fangs: you always fight with them, and they hit harder as you grow', 'Four legs: +1 move in battle', 'Beast senses: +5 accuracy', 'Mana-steeped: mind-affecting effects 25% weaker', 'No hands: barding, rings and an amulet only; any calling, but no skill done with a bow, gun, sword, staff, flask or lockpick', 'Big: −3 evasion', 'Darkvision'],
    resist: { mental: 0.75 }, immune: [], hpPct: 0.1, def: 1, move: 1, acc: 5, eva: -3, darkvision: true,
    racial: ['magical_beast', 'elder_beast'],
  },
};

// (the class tree: every people has a line of classes of its own, and a vampire's way out of the sun lies in it)
if (OVERHAUL) {
  RACES.human.desc = 'Short-lived, numerous and quick to learn. No claws, no hide, no long years: a human gets up again, and that has been enough so far.';
  RACES.skeleton.desc = 'Animated bones. Arrows pass between your ribs; maces and holy power shatter you. A few of the dead go on from here to Elder Lich, and to Overlord.';
  RACES.vampire.traits = RACES.vampire.traits.map((t) => (/^Sunlight weakness/.test(t) ? 'Sunlight weakness: -15% damage and defence outdoors by day unless hooded (a True Vampire can learn to walk in it)' : t));
}
// Half a vampire: this game's own, and Hellsing the Revenant's alone (data/guests.js). Not in RACE_ORDER, so nobody else
// wakes up as one. What the owner asked of it: "enhanced strength, speed, senses, longevity, regeneration, blood
// manipulation and resistance to negative energy. Unlike a pure vampire, he can operate during daylight... greater
// tolerance for holy magic, but not complete immunity."
RACES.dhampir = {
  name: 'Dhampir', cat: 'Heteromorph (half human)', acceptance: 'accepted',
  desc: 'A vampire\'s child by a human mother: warm, breathing, and hard to finish. A dhampir walks by day like anyone, and is a good deal more dangerous by night. It passes for human until it smiles.',
  attr: { str: 1, dex: 1, cha: 1 }, traits: ['Walks by day: the sun does nothing to a dhampir', 'A father\'s strength: +4 accuracy and +4 evasion', 'Quick flesh: regenerate 2% of max HP each turn in battle (not while festering)', 'The thirst: weapon hits heal 5% of the damage dealt', 'Not quite alive: negative energy does 40% less', 'Holy magic stings: 15% more damage from it, where a vampire takes 50%', 'Darkvision'],
  resist: { holy: 1.15, negative: 0.6 }, immune: [], acc: 4, eva: 4, regen: 0.02, drain: 0.05, darkvision: true,
  racial: [],
};
export const RACE_ORDER = ['human', 'half_elf', 'elf', 'dark_elf', 'dwarf', 'goblin', 'orc', 'ogre', 'minotaur', 'troll', 'beastman', 'bafolk', 'quagoa', 'frost_giant', 'naga', 'zern', 'lizardman', 'birdman', 'werewolf', 'dragonoid', 'frost_dragon', 'magical_beast', 'vampire', 'skeleton', 'zombie', 'dullahan', 'death_knight', 'ghost', 'demon', 'succubus', 'angel', 'fallen_angel', 'insectoid', 'slime', 'brain_eater', 'doppelganger', 'automaton'];

// Where a new character can wake up.
export const ORIGINS = {
  carne: { name: 'Edge of the Great Forest, near Carne Village', x: 482, z: 392, desc: 'A quiet meadow on the forest\'s southern edge. A farming village is close by.' },
  road: { name: 'The E-Rantel road', x: 560, z: 560, desc: 'A rutted road through grassland between a village and the fortress city.' },
  forest: { name: 'Deep in the Great Forest of Tob', x: 560, z: 250, desc: 'Ancient trees, goblin trails, and things that hunt in the dark.' },
  lake: { name: 'Shore of the Great Lake', x: 300, z: 222, desc: 'Reeds and mudflats near a lizardman village on stilts.' },
  katze: { name: 'Edge of the Katze Plains', x: 760, z: 905, desc: 'Grey earth under permanent mist. The dead walk here.' },
  grassland: { name: 'The western grassland', x: 300, z: 640, desc: 'Open, empty country. Something strange stands on the horizon to the west.' },
};
