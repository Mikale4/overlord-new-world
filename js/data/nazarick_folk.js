// The people of the Great Tomb of Nazarick, beyond the ones you meet in the Tomb itself (game/tomb.js). Every name
// here is from the story. What they say is this game's own writing, and so is every favour they do you; who they
// are and what they do in the Tomb follows the story, in this game's words.
//
// You hear of them from Lupusregina in Carne Village once you serve or supply the Tomb, more of them as your rank
// with it rises (rank: the Nazarick rank, rpg/nazarick.js RANKS, at which she starts talking about them). The
// Guardians you stand before at the audience are known from then on. Some of them do you a favour, once a day,
// if you serve the Tomb (favour: game.js nazFavour; favourRank: the rank you need).
//
// group: who they belong with, for the list.

export const FOLK_GROUPS = [
  ['guardians', 'The Floor Guardians and the Overseer'],
  ['pleiades', 'The Pleiades, the battle maids'],
  ['ninth', 'The Ninth Floor'],
  ['general_maids', 'The General Maids, by name'],
  ['area', 'Area Guardians and others'],
  ['beasts', 'Beasts and servants'],
];

export const NAZ_FOLK = [
  // ---------------------------------------------------------------- the Floor Guardians and the Overseer
  { id: 'albedo', group: 'guardians', name: 'Albedo', title: 'Overseer of the Floor Guardians', rank: 0, audience: true,
    desc: 'A succubus in white with black wings at her hips, who runs the Tomb day to day and stands at the master\'s side in the Throne Room. Every Guardian answers to her.',
    line: '"You may speak. Briefly." She does not look up from the papers in her hand.' },
  { id: 'shalltear', group: 'guardians', name: 'Shalltear Bloodfallen', title: 'Guardian of the First, Second and Third Floors', rank: 0, audience: true,
    desc: 'A True Vampire in the shape of a pale girl in a ball gown, the strongest single fighter among the Guardians. Peroroncino made her. Her floors are the catacombs every intruder sees first.',
    line: 'She tilts her parasol to look at you. "Mortal visitors on my floors usually stay. You are lucky to be invited, de arinsu."' },
  { id: 'gargantua', group: 'guardians', name: 'Gargantua', title: 'Guardian of the Fourth Floor', rank: 0,
    desc: 'A stone golem the size of a castle tower, standing in the Underground Lake. The guild won it rather than made it, so it has no mind of its own to speak with.',
    line: 'It says nothing. It has never said anything. The water laps at its knees.' },
  { id: 'cocytus', group: 'guardians', name: 'Cocytus', title: 'Guardian of the Fifth Floor', rank: 0, audience: true,
    desc: 'An insect warrior of pale blue armour plate with four arms and a weapon for each, Warrior Takemikazuchi\'s creation. He guards the Glacier and loves an honourable fight.',
    line: '"A. WARRIOR\'S. EYES. GOOD." Frost creeps from his feet across the floor.' },
  { id: 'aura', group: 'guardians', name: 'Aura Bella Fiora', title: 'Guardian of the Sixth Floor (with her brother)', rank: 0, audience: true,
    desc: 'A dark-elf girl who keeps the Sixth Floor\'s great forest and its arena, and every beast in them. Bukubukuchagama made her and her twin.',
    line: '"You want to see my animals? Hm. Maybe. If you\'re useful."' },
  { id: 'mare', group: 'guardians', name: 'Mare Bello Fiore', title: 'Guardian of the Sixth Floor (with his sister)', rank: 0, audience: true,
    desc: 'Aura\'s twin, a shy dark-elf druid in a skirt, whose magic can bury an army under the earth. He hides the Tomb itself under grass and hills.',
    line: '"I-I\'m supposed to say you\'re welcome. S-so... welcome?"' },
  { id: 'demiurge', group: 'guardians', name: 'Demiurge', title: 'Guardian of the Seventh Floor', rank: 0, audience: true,
    desc: 'An archdevil in a fine suit, the Tomb\'s cleverest mind, who keeps the burning Seventh Floor. Ulbert Alain Odle made him. He runs the Tomb\'s schemes abroad.',
    line: '"How interesting. I wonder what you will become useful for." He smiles as if he already knows.' },
  { id: 'victim', group: 'guardians', name: 'Victim', title: 'Guardian of the Eighth Floor', rank: 2,
    desc: 'An angelic creature like an unborn child with small wings, who speaks in a tongue of its own. Its strength lies in its death, which holds back everyone near it.',
    line: 'It speaks to you in words that do not seem to be words. Someone translates: it wishes you well.' },
  { id: 'sebas', group: 'guardians', name: 'Sebas Tian', title: 'Butler of Nazarick, head of the Pleiades', rank: 0,
    desc: 'A grey-haired butler who is in truth a dragonoid of terrible strength, Touch Me\'s creation. He is kind where the Tomb is cruel, and the master trusts him for it.',
    line: 'He bows, exactly as deep as courtesy asks. "Please take care on the road. Good deeds should be rewarded."' },
  { id: 'pandora', group: 'guardians', name: 'Pandora\'s Actor', title: 'Area Guardian of the Treasury', rank: 3,
    desc: 'A doppelganger in a military uniform, made by the master himself, who keeps the Treasury and can take the form of any of the guild\'s members. The gifts from the Treasury come by his hand.',
    line: 'He snaps his heels together, salutes with far too much flourish, and bows lower than anyone needs to. "The Treasury is honoured by your interest!"' },

  // ---------------------------------------------------------------- the Pleiades
  { id: 'yuri', group: 'pleiades', name: 'Yuri Alpha', title: 'Pleiades, the eldest', rank: 0,
    desc: 'A dullahan in spectacles who fights with her fists, the strict eldest sister of the battle maids. She later teaches the children of E-Rantel.',
    line: '"Please mind your manners in front of my sisters." She straightens her glasses.' },
  { id: 'lupusregina', group: 'pleiades', name: 'Lupusregina Beta', title: 'Pleiades, the second', rank: 0,
    desc: 'A werewolf cleric who smiles all the time and enjoys other people\'s misfortune. She watches over Carne Village for the master, and it is she who gives you the Tomb\'s orders.',
    line: '"That\'s me! Your favourite maid. Don\'t answer that."' },
  { id: 'narberal', group: 'pleiades', name: 'Narberal Gamma', title: 'Pleiades, the third', rank: 1,
    desc: 'A doppelganger caster in the shape of a black-haired beauty, who travels with Momon as the adventurer Nabe and despises every human she meets.',
    line: '"A mosquito," she says, to someone else, about you.' },
  { id: 'cz', group: 'pleiades', name: 'CZ2128 Delta', title: 'Pleiades, the fourth', rank: 1,
    desc: 'An automaton gunner who speaks in as few words as she can, and is fond of cute things. She keeps the Tomb\'s traps and its doors.',
    line: '"...hello." A pause. "...that is all."' },
  { id: 'solution', group: 'pleiades', name: 'Solution Epsilon', title: 'Pleiades, the fifth', rank: 1,
    desc: 'A slime in the shape of a golden-haired lady, who can hold a person inside her body for as long as she likes. She played a merchant\'s daughter beside Sebas in the capital.',
    line: 'She looks at you the way a cat looks at a bird.' },
  { id: 'entoma', group: 'pleiades', name: 'Entoma Vasilissa Zeta', title: 'Pleiades, the sixth', rank: 2,
    desc: 'An arachnoid in the shape of a small maid, whose face is a mask of insects and whose voice is borrowed. She commands bugs and eats people, and does not much hide either.',
    line: '"You look very... crunchy," says the voice that is not hers.' },
  { id: 'aurora', group: 'pleiades', name: 'Aureole Omega', title: 'Pleiades, the hidden seventh', rank: 4,
    desc: 'The seventh battle maid, whom the others call their youngest sister. She is posted away from them, on the Eighth Floor, and almost nobody outside the Tomb knows she exists.',
    line: 'You never meet her. Lupusregina only says, "There\'s seven of us, you know. Don\'t tell anyone."' },

  // ---------------------------------------------------------------- the Ninth Floor
  { id: 'pestonya', group: 'ninth', name: 'Pestonya Shortcake Wanko', title: 'Head maid', rank: 1, favour: 'mend', favourRank: 1,
    desc: 'The head of the Tomb\'s maids, a woman with the head of a dog and a cleric\'s healing magic. She is gentle, and she ends her sentences with a bark.',
    line: '"Do come back if anything hurts. Woof."' },
  { id: 'head_chef', group: 'ninth', name: 'The Head Chef', title: 'Kitchens of the Ninth Floor', rank: 2, favour: 'feast', favourRank: 2,
    desc: 'The master of the Tomb\'s kitchens, Shihoutu Tokitu by name, who cooks for the maids and the Guardians from YGGDRASIL ingredients the New World has never tasted.',
    line: 'A basket arrives with no note in it: bread still warm, and something in a jar that glows faintly.' },
  { id: 'sous_chef', group: 'ninth', name: 'The Sous Chef', title: 'The bar of the Ninth Floor', rank: 1, favour: 'gossip', favourRank: 1,
    desc: 'A mushroom-headed myconid who keeps the bar on the Ninth Floor, where the Tomb\'s servants drink and talk, and so hears everything.',
    line: '"Something to drink? Something to hear? It is the same counter."' },
  { id: 'maids', group: 'ninth', name: 'The Forty-One General Maids', title: 'Homunculus maids of the Ninth Floor', rank: 1,
    desc: 'Homunculi made by the guild\'s members, Cixous, Foire, Increment, Lumière and the rest. They clean the Tomb and fight over whose turn it is to attend the master.',
    line: 'One of them bows to you. Then she sees a speck of dust over your shoulder, and forgets you exist.' },
  { id: 'tuare', group: 'ninth', name: 'Tuareninya Veyron', title: 'Maid', rank: 3,
    desc: 'A human girl Sebas pulled out of an Eight Fingers brothel in the capital. The master let her stay, and she works now among the Tomb\'s maids.',
    line: '"Lord Sebas says to be kind to visitors." She smiles, a little afraid of you.' },

  // ---------------------------------------------------------------- the General Maids, by name
  // The story names these among the forty-one, and for some of them who made them (data/canon_db.js). Nothing else
  // about them is established that this game could confirm, so what they are like here is this game's own, and
  // only four of them are drawn (data/ninth_folk.js); the rest are only talked about.
  { id: 'cixous', group: 'general_maids', name: 'Cixous', title: 'General Maid, made by Whitebrim', rank: 1,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor, and one of the three Whitebrim made. You can find her about the floor most days, dusting something that was already clean.',
    line: 'Lupusregina: "Cixous? Sweet girl. Cleans the same vase four times if she thinks the master might walk past it."' },
  { id: 'foire', group: 'general_maids', name: 'Foire', title: 'General Maid', rank: 1,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor. In this game she takes the great bath as her own, whatever week it is.',
    line: 'Lupusregina: "Foire will tell you about the bath tiles. Do not ask about the bath tiles."' },
  { id: 'increment', group: 'general_maids', name: 'Increment', title: 'General Maid', rank: 1,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor. In this game she is the one always half a room ahead of you, already on her way to the next job.',
    line: 'Lupusregina: "Increment? You\'ll see the back of her. That\'s all anyone sees."' },
  { id: 'lumiere', group: 'general_maids', name: 'Lumière', title: 'General Maid, made by Coup de Grâce', rank: 1,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor, and one of the two Coup de Grâce made. In this game she keeps the dining hall, and is very correct about it.',
    line: 'Lupusregina: "Lumière does things properly. She\'ll correct the way you hold your fork. Nicely."' },
  { id: 'decrement', group: 'general_maids', name: 'Decrement', title: 'General Maid', rank: 2,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor. The story names her; this game knows no more of her than that, and does not draw her.',
    line: 'Lupusregina: "Decrement? Busy. They\'re all busy. The day there\'s nothing to clean in this Tomb, they\'ll riot."' },
  { id: 'fith', group: 'general_maids', name: 'Fith', title: 'General Maid, made by Whitebrim', rank: 2,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor, one of the three Whitebrim made, with Cixous and Foth. The story names her; this game does not draw her.',
    line: 'Lupusregina: "Fith? One of Whitebrim\'s three. Polishes the silver as if it owes her money."' },
  { id: 'foth', group: 'general_maids', name: 'Foth', title: 'General Maid, made by Whitebrim', rank: 2,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor, one of the three Whitebrim made, with Cixous and Fith. The story names her; this game does not draw her.',
    line: 'Lupusregina: "Foth? Out on the floor somewhere with a duster, like the rest of them."' },
  { id: 'etoile', group: 'general_maids', name: 'Etoile', title: 'General Maid, made by Coup de Grâce', rank: 2,
    desc: 'One of the forty-one homunculus maids of the Ninth Floor, one of the two Coup de Grâce made, with Lumière. The story names her; this game does not draw her.',
    line: 'Lupusregina: "Etoile? On the rota somewhere. Pestonya would know. Pestonya always knows."' },

  // ---------------------------------------------------------------- Area Guardians and others
  { id: 'nigredo', group: 'area', name: 'Nigredo', title: 'Area Guardian of the Frozen Prison', rank: 3, favour: 'scry', favourRank: 3,
    desc: 'Albedo\'s elder sister, who keeps the Frozen Prison on the Fifth Floor and is the Tomb\'s finest at finding and watching from afar. Her face has no skin.',
    line: 'Through the Message spell, a cracked voice: "Where shall I look for you?"' },
  { id: 'rubedo', group: 'area', name: 'Rubedo', title: 'Albedo\'s younger sister', rank: 4,
    desc: 'The third of Tabula Smaragdina\'s daughters, said to be the strongest being in the Tomb, stronger than the master. She is kept apart, and the Tomb does not speak of her lightly.',
    line: 'Lupusregina stops smiling. "We don\'t talk about her. Ask someone else."' },
  { id: 'neuronist', group: 'area', name: 'Neuronist Painkill', title: 'Special Intelligence Officer', rank: 1,
    desc: 'A brain eater who runs the Tomb\'s torture chamber in the Frozen Prison and thinks of herself as a great beauty. Whoever the Tomb catches talks to her.',
    line: 'She waves at you with too many fingers. "Do drop in. Everyone does, sooner or later."' },
  { id: 'kyouhukou', group: 'area', name: 'Kyouhukou', title: 'Area Guardian of the Black Capsule', rank: 2,
    desc: 'A cockroach about a foot tall who stands on his hind legs, with a small gold crown, a red cape and a sceptre, and rules the Black Capsule: a room full of his kin, and a punishment the Tomb keeps for its worst offenders.',
    line: 'Something with a great many legs bows to you. You would rather it had not.' },
  { id: 'grant', group: 'area', name: 'Grant', title: 'Area Guardian', rank: 3,
    desc: 'One of the Tomb\'s Area Guardians, whose charge takes in parts of several floors, the Third and the Sixth among them. The story names her and shows little more, so this game does not guess at what she is or how she fights.',
    line: 'Lupusregina: "Grant? Down there somewhere. Several somewheres. She gets about."' },
  { id: 'eclair', group: 'area', name: 'Eclair Ecleir Eicler', title: 'Assistant butler, keeper of the Tomb\'s cleaning', rank: 2,
    desc: 'A penguin, a birdman of no fighting strength to speak of, who is the Tomb\'s assistant butler and sees to it that the place is spotless. He means to rule Nazarick one day. A servant has to carry him about.',
    line: '"When I rule this Tomb, you may be my footstool." The man carrying him does not react at all.' },
  { id: 'pulcinella', group: 'area', name: 'Pulcinella', title: 'Demiurge\'s assistant', rank: 3,
    desc: 'A masked jester who helps Demiurge run his farms abroad. By the Tomb\'s standards he is merciful; what he thinks makes outsiders happy is another matter.',
    line: '"Happiness! Everyone deserves it," says the mask. You do not ask what he means by it.' },
  { id: 'pinison', group: 'area', name: 'Pinison Pol Perlia', title: 'The dryad of the Sixth Floor\'s orchard', rank: 3,
    desc: 'A dryad from the Great Forest of Tob, brought into the Tomb\'s service and set to raise an orchard of apple trees on the Sixth Floor. Quiet, and a little nervous of everyone in it.',
    line: 'Lupusregina grins. "The tree girl? She grows apples down there now. Jumps a foot in the air if you say hello."' },
  { id: 'gashokukochuuou', group: 'area', name: 'Gashokukochuuou', title: 'Area Guardian', rank: 3,
    desc: 'One of the Tomb\'s Area Guardians. The story names it and shows very little more, so this game does not guess.',
    line: 'Lupusregina shrugs. "Busy. Somewhere down there."' },

  // ---------------------------------------------------------------- beasts and servants
  { id: 'fenrir', group: 'beasts', name: 'Fenrir', title: 'Aura\'s wolf', rank: 1,
    desc: 'A giant black wolf, Aura\'s favourite of her beasts, who carries her wherever she goes.',
    line: 'It sniffs you, once, and loses interest.' },
  { id: 'quadracile', group: 'beasts', name: 'Quadracile', title: 'One of Aura\'s beasts', rank: 2,
    desc: 'One of the beasts Aura keeps on the Sixth Floor. The story names it among her beasts; what kind of creature it is and what it looks like are not something this game could confirm, so it does not guess.',
    line: 'Lupusregina waves a hand. "One of Aura\'s. Ask her. She\'ll tell you about it for an hour."' },
  { id: 'aura_beasts', group: 'beasts', name: 'Aura\'s other beasts', title: 'The beasts of the Sixth Floor', rank: 1,
    desc: 'Aura keeps a great many beasts on the Sixth Floor besides Fenrir, and knows every one of them. The story names a few; the three this game puts on the floor, a horned beast, a tusked boar and a grey wolf, are its own, unnamed, and none of the story\'s named ones.',
    line: 'Lupusregina laughs. "Ask Aura how many she\'s got. Go on. Bring a chair."' },
  { id: 'evil_lords', group: 'beasts', name: 'The Evil Lords', title: 'Demiurge\'s servants', rank: 3,
    desc: 'High demons who serve Demiurge, named for sins: Wrath, Envy, Greed. They do the work on his schemes that he cannot be seen doing.',
    line: 'Lupusregina lowers her voice. "If you ever meet one, you did something very good or very bad."' },
  { id: 'hanzo', group: 'beasts', name: 'Hanzo and the Eight Edge Assassins', title: 'Shadow guards', rank: 2,
    desc: 'Ninja-like summoned servants and many-bladed insect killers who stand guard unseen on the master and the Tomb, and on its friends abroad.',
    line: 'You have the feeling, suddenly, that you are being watched. You probably are.' },
  { id: 'vampire_brides', group: 'beasts', name: 'The Vampire Brides', title: 'Shalltear\'s attendants', rank: 1,
    desc: 'Beautiful, deadly vampires in white who serve Shalltear on her floors, and sometimes in her bed.',
    line: 'One of them smiles at you, and her teeth are very long.' },
];

export const FOLK = Object.fromEntries(NAZ_FOLK.map((f) => [f.id, f]));

// What the Sous Chef's bar has heard about what is coming (sim/director.js TIMELINE ids), in the servants' words.
// Events not here are told the way a scout tells them (game.js SCOUT_WARN).
export const BAR_TALK = {
  world_item: 'one of the Guardians has gone out on an errand in the north, and the maids are worried about it',
  god_battle: 'the master will settle something in the northern forest himself. Aura and Mare are keeping the clearing secure',
  adamantite: 'the master\'s adventurer, Momon, is about to be given the guild\'s highest plate',
  momon_hero: 'Momon of Darkness will be the hero of the Royal Capital before long, and Demiurge is very pleased about it',
  muster: 'the Kingdom is calling up every man it has for the Katze Plains',
  massacre: 'the master will cast something at the Katze Plains that the New World will never forget',
  sorcerer_kingdom: 'E-Rantel is to be handed over, and the master will be its king',
  guild_reform: 'the master has plans for the Adventurers\' Guild: explorers, not monster-killers',
};

// What each favour does (game.js nazFavour).
export const FAVOURS = {
  mend: 'Pestonya mends your whole party: full health, and every injury healed.',
  feast: 'The Head Chef sends a meal: everyone in your party has full SP and MP.',
  gossip: 'The Sous Chef tells you what is coming next, and when.',
  scry: 'Nigredo finds the nearest unopened chest in the wild for you, and what holds it shut.',
};
