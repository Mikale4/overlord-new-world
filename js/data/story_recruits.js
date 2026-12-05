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
};
