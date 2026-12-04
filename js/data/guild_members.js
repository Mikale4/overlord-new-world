// The Forty-One: the members of Ainz Ooal Gown. INVENTED PREMISE (non-canon): in the story only Momonga is in the
// New World, and nothing says the others came. Here, the ones who were logged in or near it when YGGDRASIL shut down
// woke up scattered across the borderlands, and each makes their way to the Great Tomb over the months. You can find
// their camps on the way (game/game.js guildCamps) and talk with them there.
//
// Names, who made which of the Tomb's people, and what each was known for are the story's, and only what I could
// confirm: members I could not confirm a name for are counted but not named (UNNAMED_HOME). Every description, line
// of dialogue, route, date and kind of help below is my own invention.
import { heightAt, settlementAt, PLACES, WORLD } from '../world/geo.js';

// help: what a member does for you once, the first time you sit at their fire.
//   train: coaching for you and everyone with you, mul × what the next level takes (CH.xpToNext)
//   gift: items [[id, n], ...]
//   mend: everyone with you healed whole, injuries and all
//   chest: the nearest World Item cache no one has opened (data/treasure.js WORLD_CHESTS), and its seal
//   event: what is coming in the borderlands, and about when (sim/director.js upcoming)
// stops: [x, z, day] camps on the way, each held from its day until the next; home: the day they reach the Tomb
// if no one shows them the way (being told the way gets them there in TOLD_DAYS).
export const MEMBERS = [
  { id: 'touch_me', name: 'Touch Me', title: 'World Champion, one of the nine founders', made: 'Sebas Tian',
    desc: 'He held World Champion, the warrior title YGGDRASIL gave to the winner of a whole world\'s tournament, and he brought together the first players who became the guild. He made Sebas Tian.',
    line: 'I woke in a field with my sword and none of my friends. If the Tomb came over with us, that is where I am going, and I would rather not walk it alone.',
    help: { kind: 'train', mul: 0.6, text: 'He spends an hour taking your guard apart and showing you how to put it back.' },
    stops: [[905, 420, 1], [690, 470, 12], [420, 560, 24]], home: 34 },
  { id: 'ulbert', name: 'Ulbert Alain Odle', title: 'World Disaster', made: 'Demiurge',
    desc: 'A goat-horned demon who took World Disaster, the caster class made for nothing but destruction. He and Touch Me disagreed about everything, and the guild learned to seat them far apart. He made Demiurge.',
    line: 'The kings here think they are frightening. I find I am curious how long that belief survives contact with me.',
    help: { kind: 'gift', items: [['tome_explosion', 1]], text: 'He tosses you a book of spells he no longer needs. "Burn something worth burning."' },
    stops: [[960, 820, 3], [800, 560, 20], [560, 380, 40]], home: 55 },
  { id: 'takemikazuchi', name: 'Warrior Takemikazuchi', title: 'Warrior', made: 'Cocytus',
    desc: 'One of the guild\'s front-line fighters, a lover of fine weapons and of the fight itself. He made Cocytus, and gave him the same love.',
    line: 'All I ask of a new world is one person who can still swing a blade after the first exchange. So far it owes me.',
    help: { kind: 'train', mul: 0.5, text: 'He spars with you until neither of you can lift an arm, and you are the better for it.' },
    stops: [[700, 120, 2], [560, 330, 18], [380, 470, 32]], home: 44 },
  { id: 'tabula', name: 'Tabula Smaragdina', title: 'Brain Eater and lore-keeper', made: 'Albedo, Nigredo and Rubedo',
    desc: 'A brain-eating horror with a scholar\'s taste for old legends and for characters with a twist in them. He made Albedo and her two sisters and wrote each of them far more history than anyone ever read.',
    line: 'Every ruin in this land has a story under it, and some of them have something else. I have been reading them on my way.',
    help: { kind: 'chest', text: 'He tells you what he has found under the ruins he passed.' },
    stops: [[150, 880, 4], [330, 820, 22], [300, 700, 45]], home: 62 },
  { id: 'herohero', name: 'Herohero', title: 'The last guest of the final night', made: 'Solution Epsilon',
    desc: 'An ooze of the blackest kind, which eats through nearly anything it touches. Worn thin by his work in the real world, he still came back to see the Tomb in its last hours, then left before the end. He made Solution Epsilon.',
    line: 'I logged out. I am sure I logged out. And then I was lying in a ditch here, and I was still very tired.',
    help: { kind: 'gift', items: [['potion_purple', 2]], text: 'He oozes two potions out of somewhere and hands them over. "I never drank these. Go on."' },
    stops: [[620, 860, 1], [470, 690, 9]], home: 20 },
  { id: 'nishikienrai', name: 'Nishikienrai', title: 'Ninja, one of the nine founders', made: 'Narberal Gamma',
    desc: 'A ninja and one of the nine who founded the guild. He made Narberal Gamma.',
    line: 'I have been walking these roads without being seen. You hear a great deal that way, most of it about war.',
    help: { kind: 'event', text: 'He tells you what he overheard on the roads.' },
    stops: [[980, 200, 5], [760, 300, 25], [520, 500, 48]], home: 70 },
  { id: 'peroroncino', name: 'Peroroncino', title: 'Birdman archer', made: 'Shalltear Bloodfallen',
    desc: 'A birdman with a bow, the guild\'s best shot at range, cheerful and shameless in equal measure. He made Shalltear Bloodfallen, and his elder sister never let him forget it.',
    line: 'Have you seen a pink slime around here? About so high, very loud? If you do, you have not seen me.',
    help: { kind: 'gift', items: [['scroll_hawk_eye', 3]], text: 'He hands you three scrolls. "For spotting things a long way off. Trust me on this one."' },
    stops: [[100, 300, 3], [330, 250, 16], [380, 560, 30]], home: 41 },
  { id: 'bukubukuchagama', name: 'Bukubukuchagama', title: 'Pink slime, the guild\'s shield', made: 'Aura Bella Fiora and Mare Bello Fiore',
    desc: 'A pink slime who held the line for the guild as one of its toughest shields, and Peroroncino\'s elder sister. She made the twins Aura and Mare.',
    line: 'If my idiot brother turned up in this world as well, I will find him. Then the Tomb, and my two kids.',
    help: { kind: 'mend', text: 'She looks you all over, tuts, and patches up everyone with you.' },
    stops: [[120, 420, 8], [200, 330, 20], [360, 520, 34]], home: 46 },
  { id: 'amanomahitotsu', name: 'Amanomahitotsu', title: 'The guild\'s smith',
    desc: 'The guild\'s blacksmith, never happier than in front of a forge.',
    line: 'No forge, no anvil, no ore worth the name. I have been reduced to mending farmers\' hoes for my supper.',
    help: { kind: 'gift', items: [['mithril_ingot', 3]], text: 'He gives you the best metal he has found in this country. "Have someone decent work it."' },
    stops: [[720, 60, 6], [560, 140, 30], [400, 380, 60]], home: 80 },
  { id: 'blue_planet', name: 'Blue Planet', title: 'Maker of the Sixth Floor\'s sky',
    desc: 'A lover of the natural world, which was all but gone from the Earth he knew. He built the false sky over the Sixth Floor, stars and all.',
    line: 'Look up. A real sky, and nobody had to make it. I could sit here for a year and not get tired of it.',
    help: { kind: 'gift', items: [['tome_control_weather', 1]], text: 'He gives you a book about the sky. "You may as well have some say in it."' },
    stops: [[540, 960, 2], [400, 820, 40], [300, 720, 75]], home: 95 },
  { id: 'punitto_moe', name: 'Punitto Moe', title: 'The guild\'s strategist',
    desc: 'The guild\'s planner, whose habit of thinking a fight through before it started became the whole guild\'s way of fighting.',
    line: 'Before we go anywhere: who is strongest here, and what do they want? Tell me what you know and I will tell you what it means.',
    help: { kind: 'event', text: 'He reads the borderlands for you like a board.' },
    stops: [[880, 600, 10], [640, 620, 35], [420, 650, 70]], home: 90 },
  { id: 'bellriver', name: 'Bellriver', title: 'One of the founders, a designer of the Tomb\'s spa',
    desc: 'One of the guild\'s founders, and one of those who drew up the spa resort on the Tomb\'s Ninth Floor.',
    line: 'I have slept in three ditches and a barn. I am owed a very long bath, and I know exactly where to get one.',
    help: { kind: 'gift', items: [['tome_hot_spring', 1]], text: 'He gives you a spell for drawing up a hot spring. "Everyone deserves one."' },
    stops: [[60, 960, 12], [180, 820, 50], [160, 700, 90]], home: 110 },
  { id: 'yamaiko', name: 'Yamaiko', title: 'Brawler, one of the guild\'s three women', made: 'Yuri Alpha',
    desc: 'One of the guild\'s three women, a fighter who preferred her fists, and a teacher in the world she came from. She made Yuri Alpha.',
    line: 'Lesson one in this world: nobody is coming to rescue you. Lesson two: walk anyway.',
    help: { kind: 'train', mul: 0.5, text: 'She drills you and yours like a class that will not settle down.' },
    stops: [[980, 980, 3], [760, 900, 24], [520, 780, 50]], home: 66 },
  { id: 'ankoro', name: 'Ankoro Mochi Mochi', title: 'One of the guild\'s three women',
    desc: 'One of the guild\'s three women, with Yamaiko and Bukubukuchagama.',
    line: 'If the other two are here too, I will find them before I find the Tomb. Priorities.',
    help: { kind: 'mend', text: 'She shares her fire, her food and her healing with everyone with you.' },
    stops: [[960, 700, 6], [720, 820, 30], [450, 760, 58]], home: 72 },
  { id: 'lucifer', name: 'Luci★Fer', title: 'The guild\'s troublemaker',
    desc: 'The guild\'s prankster, whose jokes were built into the Tomb itself more than once, to the lasting regret of everyone else.',
    line: 'Do not step there. Or do. I am not your mother.',
    help: { kind: 'gift', items: [['scroll_rabbit_ears', 2]], text: 'He gives you two scrolls and will not stop grinning about it.' },
    stops: [[300, 60, 15], [200, 250, 60], [140, 480, 100]], home: 130 },
  // Members whose names I could confirm and little else: they say little about themselves.
  { id: 'variable_talisman', name: 'Variable Talisman', title: 'One of the Forty-One', quiet: true,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.',
    line: 'Is the Tomb still standing? Then I am not as late as I feared.',
    help: { kind: 'train', mul: 0.4, text: 'They show you a trick or two from a long career.' },
    stops: [[860, 140, 20], [600, 300, 70]], home: 120 },
  { id: 'whitebrim', name: 'Whitebrim', title: 'One of the Forty-One', quiet: true,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.',
    line: 'I keep thinking someone will tell us it is all a server fault. Nobody has yet.',
    help: { kind: 'gift', items: [['potion_greater', 2]], text: 'They press two potions on you. "I have more than I can carry."' },
    stops: [[100, 640, 30], [150, 540, 80]], home: 140 },
  { id: 'garnet', name: 'Garnet', title: 'One of the Forty-One', quiet: true,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.',
    line: 'The people here are kind to strangers, until they see what the stranger looks like.',
    help: { kind: 'event', text: 'They tell you what the villages have been afraid of.' },
    stops: [[640, 980, 40], [500, 900, 90], [380, 760, 130]], home: 160 },
  { id: 'genjiro', name: 'Genjiro', title: 'One of the Forty-One', quiet: true,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.',
    line: 'I am in no hurry. The Tomb has waited this long.',
    help: { kind: 'train', mul: 0.4, text: 'They talk you through a fight they once lost, and why.' },
    stops: [[960, 520, 45], [700, 380, 100]], home: 175 },
  { id: 'coup_de_grace', name: 'Coup de Grâce', title: 'One of the Forty-One', quiet: true,
    desc: 'One of the guild\'s members, who says little about what they were in YGGDRASIL.',
    line: 'The last thing I remember is the countdown. Then birdsong. Real birdsong.',
    help: { kind: 'chest', text: 'They tell you about a sealed place they could not open.' },
    stops: [[400, 980, 60], [260, 900, 120]], home: 200 },
];
export const MEMBER = Object.fromEntries(MEMBERS.map((m) => [m.id, m]));
// The guild had forty-one members, Momonga among them; the ones this game cannot name come home on these days.
export const GUILD_SIZE = 41;
export const UNNAMED_HOME = [28, 39, 52, 58, 77, 84, 99, 105, 118, 126, 137, 148, 155, 166, 179, 188, 196, 207, 215, 230];
// Shown the way to the Tomb, a member gets there this many days later (never later than they would have anyway).
export const TOLD_DAYS = 3;

// A camp's real spot near the one written above: dry land, not in or beside a settlement, and fairly level, found
// by walking out in a spiral. Worked out once per stop.
const spots = new Map();
const SETTLED = Object.values(PLACES).filter((p) => ['village', 'city', 'tomb', 'inn', 'arena', 'camp', 'lair', 'cave', 'dungeon'].includes(p.kind));
function okSpot(x, z) {
  if (x < 24 || z < 24 || x > WORLD.X - 24 || z > WORLD.Z - 24) return false;
  const h = heightAt(x, z);
  if (h <= WORLD.SEA + 1) return false;
  if (settlementAt(x, z, 30)) return false;
  for (const p of SETTLED) if (Math.hypot(p.x - x, p.z - z) < (p.r || Math.max(p.rx || 0, p.rz || 0) || 40) + 30) return false;
  for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const k = heightAt(x + dx, z + dz); if (k <= WORLD.SEA + 1 || Math.abs(k - h) > 2) return false; }
  return true;
}
export function campSpot(x, z) {
  const key = x + ',' + z;
  if (spots.has(key)) return spots.get(key);
  let at = null;
  for (let r = 0; r <= 120 && !at; r += 4) {
    const n = Math.max(1, Math.round((r * Math.PI * 2) / 6));
    for (let i = 0; i < n && !at; i++) {
      const a = (i / n) * Math.PI * 2, px = Math.round(x + Math.cos(a) * r), pz = Math.round(z + Math.sin(a) * r);
      if (okSpot(px, pz)) at = { x: px, z: pz };
    }
  }
  spots.set(key, at);
  return at;
}
