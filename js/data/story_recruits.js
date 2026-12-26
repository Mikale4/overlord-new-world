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
//   Zenberu Gugu, chief of the Dragon Tusk: nobody can recruit him any more (the owner's rule: he does not leave his
//     tribe without its chief; game/tombmission.js has what he does with you instead). This is kept for whoever already
//     has him, and for the ladder's house team. The story: level 18 (lizardman 5; Fighter 1, Monk 10,
//     Single Blow 1, Ki Master 1), bare-handed, his body hardened with ki, epithet "Rampaging Giant Arm"
//     (https://anibase.net/en/character/ly08b/Zenberu-Gugu). This game has no Single Blow or Ki Master: his 13 class
//     levels here are Monk 10 and Fighter 3, with the lizardman's own 5 as Lizardman Warrior.
//   Zaryusu Shasha of the Green Claw, who carries Frost Pain and once left his tribe to travel. In the story he stays,
//     and lives under Cocytus; here he goes with anyone who leads a guild or a lair and has won his trust, before the
//     tribes submit to the Tomb and never after (the owner's rule for the lake's lizardmen; game/dialogue.js
//     zaryusuOptions). His 14 levels
//     are this game's own (sim/npcs.js has him at 14): Fighter 9, and the lizardman's own 5 as Lizardman Warrior.
//   Foresight, the worker team of Arwintar (Hekkeran Termite, its leader, who fights with two blades; Imina; the cleric
//     Roberdyck Goltron; the magic caster Arche Eeb Rile Furt, whose family owes three hundred gold coins and who meant
//     this to be her last job: https://anibase.net/en/character/mOp5R/Hekkeran-Termite,
//     https://overlordmaruyama.fandom.com/wiki/Furt_Family). In the story they die in the Tomb with the other workers;
//     here, go in with them, or stop them at its doors, and save them from its master, and the four of them will ask to
//     join your guild together (the owner's rule: game/owed.js). Their classes and levels are this game's.
//   The Swords of Darkness, the silver-plate team of E-Rantel (Peter Mork, its leader; the ranger Lukrut Volve; Ninya,
//     who learns magic in half the time it takes others; the druid Dyne Woodwonder). In the story Clementine kills all
//     four at the Bareare shop; here, fight beside them there, against her or against Khajit, and win, and they will ask
//     to join your guild together (the same rule). Their classes and levels are this game's (sim/teamup.js has the same).
//   Gondo Firebeard of Feo Jera, the son of a master runesmith who calls himself a "rune developer", though his own
//     rune-cutting is below an apprentice's. The story gives him total level 11: Weapon Smith 4, Armor Smith 3, Item
//     Smith 3, Rune Smith 1 (https://grand-library-of-nazarick.fandom.com/wiki/Gondo_Firebeard). This game has no
//     smith classes, so he fights as the dwarf he is (Fighter and Warrior, 11 levels) and works as a smith: paid for,
//     his research brings runes back (rpg/smithing.js runePlan).
import { OVERHAUL } from './overhaul.js';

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
  zaryusu: {
    name: 'Zaryusu Shasha', race: 'lizardman', sex: 'm', karma: 60, world: true,
    classes: [['fighter', 9], ['lizard_warrior', 5]],
    equip: { main: 'frost_pain', body: 'hide_armor' }, spare: { main: 'longsword_steel' }, // (spare: if Frost Pain is yours already)
    learned: ['ability_boost'],
    traits: ['cautious', 'protective'],
    personality: 'Quiet, level and curious. Listens longer than he talks, and thinks about what people will eat next winter. Once he has given his word he does not take it back.',
    bio: 'The traveller of the Green Claw, who went out into the world alone and came home with fish farming. He won Frost Pain, one of the four treasures of the lake, in the old war. He never could stay in one village, and when somebody he trusted asked him, he went.',
  },
  hekkeran: {
    name: 'Hekkeran Termite', race: 'human', sex: 'm', preset: 'hekkeran', karma: 0, world: true,
    classes: [['fighter', 10], ['warrior', 6]],
    equip: { main: 'shortsword_steel', off: 'shortsword_steel', body: 'chainshirt_steel' },
    learned: ['two_weapon', 'ability_boost'],
    traits: ['charming', 'protective'],
    personality: 'Easy-going and quick to grin, and the first one into a fight with a blade in each hand. Keeps his team alive and his promises kept.',
    join: 'Saved all four of us from the master of the Great Tomb, and took us into the guild',
    bio: 'The leader of Foresight, a worker team of the Empire. A noble paid them to go into a tomb in the Kingdom, and they would have died there with the rest, if you had not stood between them and its master.',
  },
  imina: {
    name: 'Imina', race: 'half_elf', sex: 'f', preset: 'imina', karma: 0, world: true,
    classes: [['ranger', 12], ['thief', 3]],
    equip: { main: 'longbow_steel', body: 'leather_armor' },
    traits: ['cautious', 'loyal'],
    personality: 'Sharp-eyed, sharp-tongued and suspicious of anyone who smiles too much. Hekkeran is the exception.',
    join: 'Saved all four of us from the master of the Great Tomb, and took us into the guild',
    bio: 'Foresight\'s scout, and Hekkeran\'s partner. Her team should have died in the Great Tomb. You are why they did not.',
  },
  roberdyck: {
    name: 'Roberdyck Goltron', race: 'human', sex: 'm', preset: 'roberdyck', karma: 60, world: true,
    classes: [['cleric', 13], ['fighter', 2]],
    equip: { main: 'mace_steel', body: 'chainmail_steel' },
    traits: ['devoted', 'stoic'],
    personality: 'Calm, courteous and the oldest head on the team. Once a priest of a temple; now he heals for pay, and gives half of it away.',
    join: 'Saved all four of us from the master of the Great Tomb, and took us into the guild',
    bio: 'Foresight\'s cleric, who left his temple to work with them. He prayed to every god he knew in the Great Tomb, and it was you who answered.',
  },
  arche: {
    name: 'Arche Eeb Rile Furt', race: 'human', sex: 'f', preset: 'arche', karma: 30, world: true,
    classes: [['mage', 14]],
    equip: { main: 'staff_oak', body: 'robe' },
    learned: ['fly'],
    traits: ['diligent', 'protective'],
    personality: 'Quiet, serious and older than her years. Every coin she earns goes to her little sisters. She does not talk about her parents.',
    bio: 'The youngest of Foresight, a magic caster of a fallen noble house whose parents spent the family into debt. She meant the tomb job to be her last, to take her sisters away; it would have been, but for you.',
    join: 'Saved all four of us from the master of the Great Tomb, and took us into the guild',
  },
  peter: {
    name: 'Peter Mork', race: 'human', sex: 'm', karma: 60, world: true,
    classes: [['fighter', 9]],
    equip: { main: 'longsword_steel', off: 'kite_shield', body: 'chainmail_iron' },
    traits: ['protective', 'diligent'],
    personality: 'Steady, fair and a little earnest. The kind of leader who takes the last watch himself, and thanks people for small things.',
    join: 'Saved all four of us at the Bareare shop, and took us into the guild',
    bio: 'The leader of the Swords of Darkness, a silver-plate team named after the four swords of the Black Knight. They would have died at the Bareare shop. You stood in the street beside them instead.',
  },
  lukrut: {
    name: 'Lukrut Volve', race: 'human', sex: 'm', karma: 40, world: true,
    classes: [['ranger', 8]],
    equip: { main: 'shortbow', body: 'leather_armor' },
    traits: ['charming', 'fearless'],
    personality: 'Never stops talking and never misses a track. Flirts with everyone and means about half of it.',
    join: 'Saved all four of us at the Bareare shop, and took us into the guild',
    bio: 'The ranger of the Swords of Darkness, their eyes and ears. He had one arrow left when you came round the corner of the Bareare shop.',
  },
  ninya: {
    name: 'Ninya', race: 'human', sex: 'm', karma: 50, world: true,
    classes: [['mage', 8]],
    equip: { main: 'staff_oak', body: 'robe' },
    traits: ['studious', 'loyal'],
    personality: 'Quiet, clever and careful. Learns magic in half the time it takes anyone else, and never says what the hurry is.',
    join: 'Saved all four of us at the Bareare shop, and took us into the guild',
    bio: 'The arcane caster of the Swords of Darkness, called "The Spellcaster": a talented youth with a hidden past, and somebody still to find. You are the reason there is time left to look.',
  },
  dyne: {
    name: 'Dyne Woodwonder', race: 'human', sex: 'm', karma: 60, world: true,
    classes: [['druid', 8]],
    equip: { main: 'staff_oak', body: 'hide_armor' },
    traits: ['stoic', 'devoted'],
    personality: 'Formal, gentle and very large. Greets trees. Heals first and asks questions afterwards.',
    join: 'Saved all four of us at the Bareare shop, and took us into the guild',
    bio: 'The druid of the Swords of Darkness, who speaks like an old book and knows every herb in the Great Forest. He would have died at the door of an apothecary.',
  },
  gondo: {
    name: 'Gondo Firebeard', race: 'dwarf', sex: 'm', preset: 'gondo', karma: 20, world: true,
    classes: [['fighter', 6], ['warrior', 5]],
    equip: { main: OVERHAUL ? 'warhammer_iron' : 'mace_iron', body: 'leather_armor' }, // (an Engineer's hammer, once the class tree is on)
    skills: { smithing: 40 },
    traits: ['studious', 'diligent'],
    personality: 'Gruff, proud and a little drunk. Talks about runes the way other dwarves talk about gold. Knows exactly how bad he is at cutting them, and will not give up.',
    bio: 'A dwarf of Feo Jera, son of a master runesmith, who calls himself a "rune developer". Nobody under the mountain believes runecraft has a future. You did, and you paid for it.',
  },
};
