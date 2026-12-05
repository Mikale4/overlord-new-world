// The story's people who can be beaten and then join your guild instead of dying. Who joins, and when, is this game's
// own rule (the story has none of it): Brain Unglaus yields to whoever beats him before the Katze Plains; Hamsuke, the
// Wise King of the Forest, submits to whoever beats it before Momon comes for it; Clementine, spared, comes back for
// revenge, and gives up when she cannot win. Each joins only someone who has a guild of their own.
//
// What they carry and fight with is the story's, as far as it is told:
//   Brain: a katana; a chain shirt, with a necklace and a ring of protection; the martial arts Field (here "domain"),
//     his own Instantaneous Flash, and Nail Clipper, the two together. (The gear: https://myanimelist.net/character/118347
//     and the Overlord wiki as summarised by a search; the arts' names from the novels, not checked against a source.)
//   Clementine: orichalcum-coated mithril stilettos (two, one in each hand, as in the anime: main and off hand), a morning
//     star for skeletons and armour that a point will not go through, armour hung with the adventurer
//     plates of the people she has killed, and the arts Flow Acceleration, Ability Boost, Greater Ability Boost,
//     Evasion, Greater Evasion, Fortress and Stride of Wind. She stole the Crown of Wisdom from the Theocracy.
//     (Her weapons: https://myanimelist.net/character/119087; the list of arts is a fan's, not the novels'.)
//   Hamsuke: a giant silver beast with a scaled tail like a whip (it fights as itself, data/monsters.js hamsuke).
// Their class levels are this game's guess at a level-30 build for each.
//
// Four more, who are people of the world before they are yours (their records are in sim/npcs.js and
// sim/cityfolk.js, and joining moves them to your guild's house):
//   Zenberu Gugu, chief of the Dragon Tusk: beat him in single combat (game/game.js zenberuDuel) and, before the tribes
//     of the lake submit to the Tomb, he asks to come with you. The story: level 18 (lizardman 5; Fighter 1, Monk 10,
//     Single Blow 1, Ki Master 1), bare-handed, his body hardened with ki, epithet "Rampaging Giant Arm"
//     (https://anibase.net/en/character/ly08b/Zenberu-Gugu). This game has no Single Blow or Ki Master: his 13 class
//     levels here are Monk 10 and Fighter 3, with the lizardman's own 5 as Lizardman Warrior.
//   Foresight, the worker team of Arwintar (Hekkeran Termite, its leader, who fights with two blades; Imina; the cleric
//     Roberdyck Goltron; the magic caster Arche Eeb Rile Furt, whose family owes three hundred gold coins and who meant
//     this to be her last job: https://anibase.net/en/character/mOp5R/Hekkeran-Termite,
//     https://overlordmaruyama.fandom.com/wiki/Furt_Family). In the story they die in the Tomb with the other workers;
//     here, hire them away from that job (game.js hireForesight) and, once the others have gone in and not come out,
//     any of the four will join your guild. Their classes and levels are this game's.
//   Gondo Firebeard of Feo Jera, the son of a master runesmith who calls himself a "rune developer", though his own
//     rune-cutting is below an apprentice's. The story gives him total level 11: Weapon Smith 4, Armor Smith 3, Item
//     Smith 3, Rune Smith 1 (https://grand-library-of-nazarick.fandom.com/wiki/Gondo_Firebeard). This game has no
//     smith classes, so he fights as the dwarf he is (Fighter and Warrior, 11 levels) and works as a smith: paid for,
//     his research brings runes back (rpg/smithing.js runePlan).
export const STORY_RECRUITS = {
  brain: {
    name: 'Brain Unglaus', race: 'human', sex: 'm', preset: 'brain', karma: -20,
    classes: [['fighter', 12], ['samurai', 8], ['swordmaster', 10]],
    equip: { main: 'katana_brain', body: 'chainshirt_mithril', acc1: 'ring_protection', acc2: 'amulet_brain' },
    learned: ['domain', 'instantaneous_flash', 'nail_clipper', 'ability_boost', 'evasion'],
    traits: ['stoic', 'diligent'],
    personality: 'A swordsman who has given his whole life to one question: how strong can a man become with a sword? Blunt, proud, short with fools, and honest about his own defeats.',
    bio: 'Once the rival of Gazef Stronoff, who beat him in the royal tournament. He trained without rest for years after, and led the mercenaries of the Death Contract while he did. Beaten again, by you, he asked to follow you instead.',
  },
  clementine: {
    name: 'Clementine', race: 'human', sex: 'f', preset: 'clementine', karma: -260,
    classes: [['thief', 10], ['fighter', 10], ['assassin', 10]],
    equip: { main: 'stiletto_clem', off: 'stiletto_clem', body: 'clementine_mail' },
    items: [['morningstar_clem', 1]],
    learned: ['stinger', 'flow_accel', 'ability_boost', 'greater_ability_boost', 'evasion', 'greater_evasion', 'fortress', 'stride_of_wind'],
    traits: ['cruel', 'vengeful', 'hotheaded'],
    personality: 'Cheerful, chatty and cruel. Enjoys pain, other people\'s more than her own. Respects nothing but strength, and has found someone stronger than her.',
    bio: 'Once the Ninth Seat of the Slane Theocracy\'s Black Scripture. She deserted it, stole the Crown of Wisdom, and threw in her lot with the cult Zurrernorn. You beat her, let her go, and beat her every time she came back for you. In the end she asked to follow you instead.',
  },
  hamsuke: {
    name: 'Hamsuke', race: 'human', sex: 'f', monster: 'hamsuke', karma: 0, // a beast that talks: not c.beast, so you can speak to it
    classes: [['warrior', 15], ['fighter', 15]],
    traits: ['loyal', 'glutton'],
    personality: 'Talks like an old-fashioned retainer, ends half her sentences with "de gozaru", and is fiercely proud of serving someone strong enough to beat her.',
    bio: 'The Wise King of the Forest, who ruled the south of the Great Forest of Tob for two hundred years. You beat her before anyone else could, and she swore to serve you. You named her Hamsuke.',
  },
  zenberu: {
    name: 'Zenberu Gugu', race: 'lizardman', sex: 'm', preset: 'zenberu', karma: 10, world: true,
    classes: [['monk', 10], ['fighter', 3], ['lizard_warrior', 5]],
    learned: ['iron_skin', 'ability_boost'],
    traits: ['fearless', 'hotheaded'],
    personality: 'Loud, cheerful and blunt. Respects strength and nothing else, and says so. Loves a fight, a feast and a good opponent, in that order.',
    bio: 'Chief of the Dragon Tusk, who rules a tribe made of the losers of the old war by being the strongest of them. You beat him in single combat, fist to fist, and he wanted to see the world that made you.',
  },
  hekkeran: {
    name: 'Hekkeran Termite', race: 'human', sex: 'm', preset: 'hekkeran', karma: 0, world: true,
    classes: [['fighter', 10], ['warrior', 6]],
    equip: { main: 'shortsword_steel', off: 'shortsword_steel', body: 'chainshirt_steel' },
    learned: ['two_weapon', 'ability_boost'],
    traits: ['charming', 'protective'],
    personality: 'Easy-going and quick to grin, and the first one into a fight with a blade in each hand. Keeps his team alive and his promises kept.',
    bio: 'The leader of Foresight, a worker team of the Empire. You paid them more than a noble offered for a tomb in the Kingdom, and none of the teams who went to that tomb came back.',
  },
  imina: {
    name: 'Imina', race: 'half_elf', sex: 'f', preset: 'imina', karma: 0, world: true,
    classes: [['ranger', 12], ['thief', 3]],
    equip: { main: 'longbow_steel', body: 'leather_armor' },
    traits: ['cautious', 'loyal'],
    personality: 'Sharp-eyed, sharp-tongued and suspicious of anyone who smiles too much. Hekkeran is the exception.',
    bio: 'Foresight\'s scout, and Hekkeran\'s partner. You hired her team away from a job none of the other workers came back from.',
  },
  roberdyck: {
    name: 'Roberdyck Goltron', race: 'human', sex: 'm', preset: 'roberdyck', karma: 60, world: true,
    classes: [['cleric', 13], ['fighter', 2]],
    equip: { main: 'mace_steel', body: 'chainmail_steel' },
    traits: ['devoted', 'stoic'],
    personality: 'Calm, courteous and the oldest head on the team. Once a priest of a temple; now he heals for pay, and gives half of it away.',
    bio: 'Foresight\'s cleric, who left his temple to work with them. You hired his team away from the tomb job, and they lived.',
  },
  arche: {
    name: 'Arche Eeb Rile Furt', race: 'human', sex: 'f', preset: 'arche', karma: 30, world: true,
    classes: [['mage', 14]],
    equip: { main: 'staff_oak', body: 'robe' },
    learned: ['fly'],
    traits: ['diligent', 'protective'],
    personality: 'Quiet, serious and older than her years. Every coin she earns goes to her little sisters. She does not talk about her parents.',
    bio: 'The youngest of Foresight, a magic caster of a fallen noble house whose parents spent the family into debt. She meant the tomb job to be her last, to take her sisters away; you paid her team more not to go, and the job was a grave.',
  },
  gondo: {
    name: 'Gondo Firebeard', race: 'dwarf', sex: 'm', preset: 'gondo', karma: 20, world: true,
    classes: [['fighter', 6], ['warrior', 5]],
    equip: { main: 'mace_iron', body: 'leather_armor' },
    skills: { smithing: 40 },
    traits: ['studious', 'diligent'],
    personality: 'Gruff, proud and a little drunk. Talks about runes the way other dwarves talk about gold. Knows exactly how bad he is at cutting them, and will not give up.',
    bio: 'A dwarf of Feo Jera, son of a master runesmith, who calls himself a "rune developer". Nobody under the mountain believes runecraft has a future. You did, and you paid for it.',
  },
};
