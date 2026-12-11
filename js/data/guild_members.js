// The Forty-One: the members of Ainz Ooal Gown, who built the Great Tomb of Nazarick. As in the story, none of them
// is in the New World but Momonga (Ainz Ooal Gown himself): the rest had stopped coming long before the end. They
// appear nowhere in the game. The Tomb's people speak of them (game/dialogue.js: Lupusregina, "Tell me about the
// Supreme Beings"), and the records of who made whom name them (data/canon_db.js), and that is all.
//
// Names, who made which of the Tomb's people, and what each was known for are the story's, and only what I could
// confirm. Each description is written for this game.
export const MEMBERS = [
  { id: 'touch_me', name: 'Touch Me', title: 'World Champion, one of the nine founders', made: 'Sebas Tian',
    desc: 'He held World Champion, the warrior title YGGDRASIL gave to the winner of a whole world\'s tournament, and he brought together the first players who became the guild. He made Sebas Tian.' },
  { id: 'ulbert', name: 'Ulbert Alain Odle', title: 'World Disaster', made: 'Demiurge',
    desc: 'A goat-horned demon who took World Disaster, the caster class made for nothing but destruction. He and Touch Me disagreed about everything, and the guild learned to seat them far apart. He made Demiurge.' },
  { id: 'takemikazuchi', name: 'Warrior Takemikazuchi', title: 'Warrior', made: 'Cocytus',
    desc: 'One of the guild\'s front-line fighters, a lover of fine weapons and of the fight itself. He made Cocytus, and gave him the same love.' },
  { id: 'tabula', name: 'Tabula Smaragdina', title: 'Brain Eater and lore-keeper', made: 'Albedo, Nigredo and Rubedo',
    desc: 'A brain-eating horror with a scholar\'s taste for old legends and for characters with a twist in them. He made Albedo and her two sisters and wrote each of them far more history than anyone ever read.' },
  { id: 'herohero', name: 'Herohero', title: 'The last guest of the final night', made: 'Solution Epsilon',
    desc: 'An ooze of the blackest kind, which eats through nearly anything it touches. Worn thin by his work in the real world, he still came back to see the Tomb in its last hours, then left before the end. He made Solution Epsilon.' },
  { id: 'nishikienrai', name: 'Nishikienrai', title: 'Ninja, one of the nine founders', made: 'Narberal Gamma',
    desc: 'A ninja and one of the nine who founded the guild. He made Narberal Gamma.' },
  { id: 'peroroncino', name: 'Peroroncino', title: 'Birdman archer', made: 'Shalltear Bloodfallen',
    desc: 'A birdman with a bow, the guild\'s best shot at range, cheerful and shameless in equal measure. He made Shalltear Bloodfallen, and his elder sister never let him forget it.' },
  { id: 'bukubukuchagama', name: 'Bukubukuchagama', title: 'Pink slime, the guild\'s shield', made: 'Aura Bella Fiora and Mare Bello Fiore',
    desc: 'A pink slime who held the line for the guild as one of its toughest shields, and Peroroncino\'s elder sister. She made the twins Aura and Mare.' },
  { id: 'amanomahitotsu', name: 'Amanomahitotsu', title: 'The guild\'s smith', made: null,
    desc: 'The guild\'s blacksmith, never happier than in front of a forge.' },
  { id: 'blue_planet', name: 'Blue Planet', title: 'Maker of the Sixth Floor\'s sky', made: null,
    desc: 'A lover of the natural world, which was all but gone from the Earth he knew. He built the false sky over the Sixth Floor, stars and all.' },
  { id: 'punitto_moe', name: 'Punitto Moe', title: 'The guild\'s strategist', made: null,
    desc: 'The guild\'s planner, whose habit of thinking a fight through before it started became the whole guild\'s way of fighting.' },
  { id: 'bellriver', name: 'Bellriver', title: 'One of the founders, a designer of the Tomb\'s spa', made: null,
    desc: 'One of the guild\'s founders, and one of those who drew up the spa resort on the Tomb\'s Ninth Floor.' },
  { id: 'yamaiko', name: 'Yamaiko', title: 'Brawler, one of the guild\'s three women', made: 'Yuri Alpha',
    desc: 'One of the guild\'s three women, a fighter who preferred her fists, and a teacher in the world she came from. She made Yuri Alpha.' },
  { id: 'ankoro', name: 'Ankoro Mochi Mochi', title: 'One of the guild\'s three women', made: null,
    desc: 'One of the guild\'s three women, with Yamaiko and Bukubukuchagama.' },
  { id: 'lucifer', name: 'Luci★Fer', title: 'The guild\'s troublemaker', made: null,
    desc: 'The guild\'s prankster, whose jokes were built into the Tomb itself more than once, to the lasting regret of everyone else.' },
  { id: 'variable_talisman', name: 'Variable Talisman', title: 'One of the Forty-One', made: null,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.' },
  { id: 'whitebrim', name: 'Whitebrim', title: 'One of the Forty-One', made: 'Cixous, Fith and Foth, three of the General Maids',
    desc: 'One of the guild\'s members, who made three of the Ninth Floor\'s General Maids: Cixous, Fith and Foth. Of what they were in YGGDRASIL, little is told.' },
  { id: 'garnet', name: 'Garnet', title: 'One of the Forty-One', made: null,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.' },
  { id: 'genjiro', name: 'Genjiro', title: 'One of the Forty-One', made: null,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.' },
  { id: 'coup_de_grace', name: 'Coup de Grâce', title: 'One of the Forty-One', made: 'Lumière and Etoile, two of the General Maids',
    desc: 'One of the guild\'s members, who made two of the Ninth Floor\'s General Maids: Lumière and Etoile. Of what they were in YGGDRASIL, little is told.' },
];
export const MEMBER = Object.fromEntries(MEMBERS.map((m) => [m.id, m]));
// The guild had forty-one members, Momonga among them; the ones this game cannot name are counted but not named.
export const GUILD_SIZE = 41;
