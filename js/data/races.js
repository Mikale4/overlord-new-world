// Playable races, following the New World's split into humanoids, demi-humans and heteromorphs.
// acceptance: how human settlements treat an undisguised member: accepted | shunned | hostile | awe
// resist: damage-type multipliers (0.5 = takes half, 0 = immune, 1.5 = weak, -1 = healed by it)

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
    attr: { str: 2, dex: 1, cha: 1 }, traits: ['Undead: immune to poison, sleep and fear; negative energy heals', 'Life drain: melee hits heal 10%', 'Sunlight weakness: -15% stats outdoors by day unless hooded', 'Darkvision'],
    resist: { holy: 1.5, fire: 1.25, negative: -1, poison: 0 }, immune: ['poison', 'sleep', 'fear', 'bleed'], darkvision: true, drain: 0.1, sunWeak: true,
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
    attr: { str: 2, con: 3, dex: -2, int: -2, cha: -2 }, traits: ['Undead: immune to poison, sleep, fear; negative energy heals', 'Relentless: regenerate 3% HP per turn', 'Flammable: fire and holy +50%'],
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
    desc: 'Born between two peoples, at home in neither. Half-elves have no racial levels to spend, like humans, and something of an elf\'s eye and an elf\'s calm.',
    attr: { dex: 1, int: 1 }, freePoints: 1, xpMult: 1.05, traits: ['Two worlds: +5% experience and +1 attribute point at creation', 'Elven eye: +4 accuracy', 'Even temper: mind-affecting effects 10% weaker'],
    resist: { mental: 0.9 }, immune: [], acc: 4,
  },
  werewolf: {
    name: 'Werewolf', cat: 'Heteromorph', acceptance: 'shunned',
    desc: 'A wolf in a person\'s shape, like the battle maid Lupusregina Beta. The ears and the tail give you away, so towns watch you closely; the wolf\'s blood closes your wounds.',
    attr: { str: 1, dex: 1, con: 1, int: -1 }, traits: ['Wolf\'s stride: +1 move in battle', 'Keen nose: +5 accuracy', 'Wolf\'s blood: regenerate 2% of max HP each turn in battle', 'Darkvision'],
    resist: {}, immune: [], acc: 5, move: 1, regen: 0.02, darkvision: true,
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
};

export const RACE_ORDER = ['human', 'half_elf', 'elf', 'dark_elf', 'dwarf', 'goblin', 'orc', 'ogre', 'minotaur', 'lizardman', 'werewolf', 'dragonoid', 'vampire', 'skeleton', 'zombie', 'dullahan', 'demon', 'angel', 'insectoid', 'slime', 'brain_eater', 'doppelganger', 'automaton'];

// Where a new character can wake up.
export const ORIGINS = {
  carne: { name: 'Edge of the Great Forest, near Carne Village', x: 482, z: 392, desc: 'A quiet meadow on the forest\'s southern edge. A farming village is close by.' },
  road: { name: 'The E-Rantel road', x: 560, z: 560, desc: 'A rutted road through grassland between a village and the fortress city.' },
  forest: { name: 'Deep in the Great Forest of Tob', x: 560, z: 250, desc: 'Ancient trees, goblin trails, and things that hunt in the dark.' },
  lake: { name: 'Shore of the Great Lake', x: 300, z: 222, desc: 'Reeds and mudflats near a lizardman village on stilts.' },
  katze: { name: 'Edge of the Katze Plains', x: 760, z: 905, desc: 'Grey earth under permanent mist. The dead walk here.' },
  grassland: { name: 'The western grassland', x: 300, z: 640, desc: 'Open, empty country. Something strange stands on the horizon to the west.' },
};
