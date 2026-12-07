// How people take a monster: a player whose race is feared (hostile) or shunned where they stand, and who is seen for
// what they are. Not everyone runs. Each person has a temper towards monsters (some are afraid, some always wary, some
// would rather fight one than run, some are kinder to monsters than to their own kind because they have seen how
// monsters are treated, some are drawn to one and would sooner follow it, and some do not care), and how strongly they
// feel it turns on:
//   - level: someone far stronger than you is not afraid of you (twelve levels above you: not at all), and someone far
//     weaker is more afraid;
//   - karma: the better your name, the less they fear you (the worse, the more);
//   - standing: what you have done, which word gets round (karma, your plate, quests, kills, level, and how this
//     place's people stand towards you). Standing is also what opens the doors that were shut to monsters: the King's
//     audience, a title, the armies, a trade licence, the adventurers for hire. A monster can prove its worth.
// The story's people take monsters as they would in the books (CANON below); the lines they say are this game's.
// Pure rules: the game passes in what it knows (game.js monsterCtx).
import { rankIndex } from './society.js';
import { hashStr, clamp } from '../core/math.js';

export const TEMPERS = {
  afraid: 'Afraid of monsters',
  wary: 'Wary of monsters, whatever they do',
  hostile: 'Would rather fight a monster than run from one',
  kind: 'Kinder to monsters than to most people: they know how monsters are treated',
  drawn: 'Drawn to monsters: would sooner follow one',
  indifferent: 'Not bothered by monsters',
};

// What it takes, in standing, for the doors that are shut to monsters to open.
export const NEEDS = {
  register: 0, // the Adventurers' Guild registers anyone who can hold a plate: every receptionist, every race
  licence: 15, // the merchants' guild's trading licence
  empireArmy: 25, // the Empire hires a monster who has shown it can be trusted
  kingdomArmy: 40, // the Royal Army, for a monster that has proved itself
  arwintar: 35, // the Emperor's audience (he wants to know useful people, whatever they are)
  capital: 50, // the King's audience
  ordain: 50, // ordination at a temple of the Four (rpg/careers.js): every undead, and any monster seen for one
  title: 60, // a title from the Crown
};

// Standing: what you are known for, 0 to 100, with its parts. o: { faction (whose people), lvl, writ (a ruler's writ
// of protection holds where you are: the King's in the Kingdom, the Emperor's in the Empire) }
export const WRIT = 20;
export function standing(S, o = {}) {
  const P = S.player || {}, karma = P.karma || 0;
  const rank = Math.max(0, rankIndex(S.rank || 'none'));
  const rep = o.faction ? S.factions?.[o.faction] || 0 : 0;
  const parts = [
    ['karma', clamp(Math.round(karma / 10), -50, 40)],
    ['plate', rank * 4],
    ['quests', Math.min(15, P.deeds?.quests || 0)],
    ['kills', Math.min(15, Math.floor((S.stats?.kills || 0) / 8))],
    ['level', Math.min(20, Math.floor((o.lvl || 1) / 2))],
    ['name here', Math.round(rep / 4)],
    ...(o.writ ? [['royal writ', WRIT]] : []),
  ];
  return { score: clamp(parts.reduce((s, [, v]) => s + v, 0), 0, 100), parts };
}

// ------------------------------------------------------------------ tempers
// The story's people, as the books have them: their temper, and what they say to a monster they can see for one
// (c: the context below, plus temper and reaction). Lines are this game's.
export const CANON = {
  enri: { temper: 'kind', line: () => '"Don\'t look so surprised. I\'ve learnt that what something looks like and what it does are two different things. Come in, if you like."' },
  nemu: { temper: 'kind', line: () => '"Are you a real monster? You don\'t look scary. Well. Only a bit."' },
  nfirea: { temper: 'kind', line: () => '"I won\'t pretend you didn\'t startle me. But I don\'t judge people by what they are. What can I do for you?"' },
  lizzie: { temper: 'indifferent', line: () => '"Monster, man, coin\'s coin. Buying or selling? And don\'t touch the glassware."' },
  ainzach: { temper: 'wary', line: () => '"The guild registers anyone who can do the work. I wrote half of that charter myself. It doesn\'t say I have to like it."' },
  guild_clerk: { temper: 'wary', line: () => 'The receptionist keeps her voice steady and her hands flat on the counter. "Welcome to the Adventurers\' Guild. How can I help?"' },
  gazef: { temper: 'wary', line: (c) => (c.standing >= 40 && c.karma >= 0 ? '"I have heard what you have done. I judge a warrior by deeds, not by face. Well met."' : '"I have fought things that look like you. I judge by what a man does, and I will judge you the same. Do not make me regret it."') },
  climb: { temper: 'wary', line: () => '"...I will be watching you." His hand does not leave his sword, but he does not draw it.' },
  renner: { temper: 'drawn', line: () => '"How interesting." The Princess smiles as if you were the first honest thing she had seen all week. "You needn\'t hide from me."' },
  lakyus: { temper: 'wary', line: (c) => (c.undead && c.karma < 150 ? '"A dead thing walking in the light. I am a priestess of the Water God: give me one reason not to put you back in the ground."' : '"I have seen enough to know a monster isn\'t always the monster. Mind yourself, and we will have no quarrel."') },
  evileye: { temper: 'kind', line: (c) => (c.undead ? 'The masked girl goes very still. Then, quietly: "Keep your hood up. Not everyone here is as forgiving as I am."' : '"Hmph. A monster. I have met worse among the nobles. What do you want?"') },
  gagaran: { temper: 'indifferent', line: () => '"A monster? Ha! Are you any good in a fight? Arm-wrestle me some time."' },
  tia: { temper: 'indifferent', line: () => '"Hm. A monster." She shrugs. "Seen stranger."' },
  tina: { temper: 'indifferent', line: () => '"You\'re not my type. Otherwise, I don\'t care."' },
  ainz: { temper: 'kind', line: () => 'The red lights behind the mask study you for a long moment. "A heteromorph... There was a time when beings like us had a place to belong."' },
  momon: { temper: 'indifferent', line: () => '"What you are matters less to me than what you do." The black helm gives away nothing else.' },
  nabe: { temper: 'kind', line: () => '"...You, at least, are not one of those insects." From her, that is warmth.' },
  lupusregina: { temper: 'kind', line: () => '"Ooh, a heteromorph out among the humans! Aren\'t you brave. Don\'t let them bully you, now."' },
  sebas: { temper: 'kind', line: () => '"Whatever you are, you are welcome to speak with me. A kind heart is not a matter of race."' },
  tuare: { temper: 'kind', line: () => '"I was treated like a thing once, by humans. I won\'t do that to anyone."' },
  brain: { temper: 'indifferent', line: (c) => (c.race === 'vampire' ? 'Brain goes white and his hand flies to his sword. "...You\'re not her. You\'re not her. Keep your distance."' : '"A monster? I\'ve met a real one. You\'re not it."') },
  clementine: { temper: 'drawn', line: () => '"Ooh, what are you? Something fun, I hope."' },
  zaryusu: { temper: 'indifferent' }, shasryu: { temper: 'indifferent' }, sukyu: { temper: 'indifferent' }, kyuku: { temper: 'indifferent' }, crusch: { temper: 'kind' }, zenberu: { temper: 'indifferent' },
  gondo: { temper: 'indifferent', line: () => '"Eh? You\'re no stranger than half the things in the deep tunnels."' },
  arche: { temper: 'afraid' },
  hekkeran: { temper: 'wary', line: () => '"Workers don\'t ask what you are, only what you pay. Still. Hands where I can see them."' },
  imina: { temper: 'kind', line: () => '"Half-elves get spat at here too. I know what it\'s like. Don\'t mind them."' },
  roberdyck: { temper: 'wary' },
  igvarge: { temper: 'hostile', line: () => '"A monster in E-Rantel. You\'d make a fine trophy on Kralgra\'s wall."' },
  moknach: { temper: 'wary' }, belliba: { temper: 'hostile' },
  fluder: { temper: 'drawn', line: () => 'The old wizard leans close, eyes bright. "What magic does a being like you know? Tell me. Tell me everything."' },
  nimble: { temper: 'wary' },
  jircniv: { temper: 'indifferent', line: () => '"A monster. Useful ones are welcome in the Empire; the useless ones are not, whatever their faces."' },
  peter: { temper: 'wary' }, lukrut: { temper: 'wary' }, ninya: { temper: 'afraid' }, dyne: { temper: 'kind', line: () => '"The forest is full of creatures people call monsters. Most of them only want to be left alone."' },
  brita: { temper: 'afraid' },
  panasolei: { temper: 'wary', line: () => '"Pheh. A monster in my city. Keep the peace, pay your taxes, and I don\'t care what you are."' },
  theo: { temper: 'drawn' },
  // Father Anselm of E-Rantel's temple (this game's): the temple hunts the dead, but he hears out whatever stands in it
  // before he judges it, and he is the one who ordains (rpg/careers.js ordinationCheck)
  priest_er: { temper: 'wary', line: (c) => (c.undead
    ? (c.karma >= 150 ? 'Father Anselm\'s hand goes to the holy symbol at his throat, and stays there. "I can feel what you are from here. And yet the Four have not struck you down on their own floor." He lets the symbol go. "Speak, then."' : '"A dead thing, in the house of the Four." Father Anselm does not raise his voice. "Say what you came to say, and then go."')
    : '"The Four made every living thing, I am told, even ones that look like you. What does the temple owe you?"') },
  guard_captain: { temper: 'hostile' },
  den_boss: { temper: 'drawn', line: () => '"Something like you could be worth a lot to the right people. Interested in work?"' },
  carne_chief: { temper: 'wary' },
};

// Everyone else: by what they do. Weights for afraid, wary, hostile, kind, drawn, indifferent.
const ORDER = ['afraid', 'wary', 'hostile', 'kind', 'drawn', 'indifferent'];
const ROLE_W = {
  farmer: [50, 20, 6, 12, 4, 8], villager: [50, 20, 6, 12, 4, 8], laborer: [40, 20, 12, 10, 8, 10], barmaid: [45, 20, 4, 16, 8, 7],
  beggar: [30, 10, 0, 25, 20, 15], tenant: [40, 25, 5, 15, 5, 10], clerk: [45, 35, 0, 10, 2, 8], child: [40, 5, 0, 25, 20, 10],
  chief: [30, 55, 5, 10, 0, 0], mayor: [30, 55, 5, 10, 0, 0],
  shopkeeper: [25, 40, 5, 10, 0, 20], merchant: [25, 35, 5, 10, 0, 25], innkeeper: [20, 40, 10, 10, 0, 20], smith: [15, 35, 20, 10, 0, 20],
  apothecary: [20, 35, 5, 15, 5, 20], stablemaster: [25, 35, 5, 20, 0, 15],
  guard: [5, 35, 55, 0, 0, 5], captain: [0, 35, 60, 0, 0, 5],
  adventurer: [8, 30, 35, 7, 10, 10], mercenary: [5, 15, 30, 0, 25, 25], thug: [15, 10, 30, 0, 30, 15], traveler: [30, 30, 5, 10, 10, 15],
  priest: [5, 30, 40, 20, 0, 5], mage: [15, 30, 5, 5, 20, 25],
  receptionist: [0, 100, 0, 0, 0, 0], guildmaster: [0, 100, 0, 0, 0, 0],
  hero: [0, 0, 0, 0, 0, 100], lizardman: [0, 0, 0, 0, 0, 100], goblin_ally: [0, 0, 0, 60, 0, 40], undead_guard: [0, 0, 0, 0, 0, 100],
};
const DEFAULT_W = [40, 25, 10, 10, 5, 10];

// A person's temper towards monsters: the story's, one set on them by what has happened (n.monsterTemper), or one
// drawn from what they do, the same every time for the same person. Those who are not human themselves are seldom
// afraid of other peoples, and some of them know what it is to be treated as a monster.
export function temperOf(n) {
  if (!n) return 'afraid';
  if (n.monsterTemper) return n.monsterTemper;
  const base = n.id.replace(/_\d+$/, '');
  if (CANON[n.id]) return CANON[n.id].temper;
  if (CANON[base] && n.canon) return CANON[base].temper;
  const w = ROLE_W[n.role] || DEFAULT_W, tot = w.reduce((a, b) => a + b, 0);
  let r = (hashStr(n.id + ':monsters') % 10000) / 10000 * tot, t = ORDER[ORDER.length - 1];
  for (let i = 0; i < ORDER.length; i++) { if (r < w[i]) { t = ORDER[i]; break; } r -= w[i]; }
  if ((n.race || 'human') !== 'human') t = t === 'afraid' ? 'kind' : t === 'hostile' ? 'indifferent' : t;
  return t;
}

// ------------------------------------------------------------------ fear and reaction
// c: { acc ('hostile', 'shunned', ...), ex (how much of you shows, 0-1), lvl (yours), npcLvl, karma, standing,
//      undead, kind (they have been talked round: n.views.kind), role }
// seen: how plainly they can see you for a monster (0 under a good disguise; 1 with little hidden).
export const seenAs = (ex) => (ex <= 0.3 ? 0 : Math.min(1, (ex - 0.3) / 0.4));
const accBase = (acc) => (acc === 'hostile' ? 1 : acc === 'shunned' ? 0.5 : 0);
export const levelFactor = (npcLvl, lvl) => clamp(1 - ((npcLvl || 1) - (lvl || 1)) / 12, 0, 1.25);
export const karmaFactor = (karma) => clamp(1 - (karma || 0) / 700, 0.2, 1.5);
export const standingFactor = (st) => clamp(1 - (st || 0) / 125, 0.2, 1);
// How afraid of you they are, 0 (not at all) and up.
export function fearOf(c) {
  const f = accBase(c.acc) * seenAs(c.ex) * levelFactor(c.npcLvl, c.lvl) * karmaFactor(c.karma) * standingFactor(c.standing);
  return Math.round(f * (c.kind ? 0.5 : 1) * 1000) / 1000;
}
// How much they want you gone, whatever their own strength (the hostile temper: level decides fight or flight).
function hostilityOf(c) {
  const h = accBase(c.acc) * seenAs(c.ex) * karmaFactor(c.karma) * standingFactor(c.standing);
  return h * (c.kind ? 0.5 : 1);
}
export const PANIC = 0.6, WARY = 0.25;

// What they do: { temper, react, fear, why }. react:
//   'calm'  they treat you as anyone (not seen for a monster, or not bothered, or past fearing you);
//   'wary'  they deal with you, at arm's length and a higher price;
//   'panic' they cry out and run;
//   'fight' they stand and want to fight you;
//   'kind'  warmer to you than to anyone, and cheaper;
//   'drawn' warm, curious, and willing to come with you.
// why: 'unseen', 'temper', 'stronger' (far above your level), 'name' (your karma and standing have won them over).
export function reaction(c, temper) {
  const t = temper || 'afraid';
  const seen = accBase(c.acc) * seenAs(c.ex);
  if (!seen) return { temper: t, react: 'calm', fear: 0, why: 'unseen' };
  const fear = fearOf(c), shunned = c.acc !== 'hostile';
  const steady = c.role === 'receptionist' || c.role === 'guildmaster'; // the guild's people do their job, whatever walks in
  const won = karmaFactor(c.karma) * standingFactor(c.standing) < 0.45;
  const out = (react, why = 'temper') => ({ temper: t, react, fear, why });
  if (t === 'indifferent') return out('calm');
  if (t === 'kind') return (c.karma || 0) <= -300 ? out('wary') : out('kind');
  if (t === 'drawn') return out('drawn');
  if (t === 'wary') return !shunned && !steady && fear >= 0.85 ? out('panic') : out('wary'); // some are wary of you whatever you do
  if (t === 'hostile') {
    if (c.role === 'priest' && !c.undead) return fear >= WARY ? out('wary') : out('calm', won ? 'name' : 'temper'); // the temples hunt the dead
    const h = hostilityOf(c);
    if (h >= 0.45 && !shunned) return (c.npcLvl || 1) >= (c.lvl || 1) - 3 ? out('fight') : out('panic');
    if (h >= 0.2) return out('wary');
    return out('calm', won ? 'name' : 'temper');
  }
  // afraid
  if (fear >= PANIC && !shunned) return out('panic');
  if (fear >= WARY) return out('wary');
  return out('calm', levelFactor(c.npcLvl, c.lvl) < 0.5 ? 'stronger' : won ? 'name' : 'temper');
}

// What they charge you, as a multiple of the price.
export function priceFactor(react, acc) {
  if (react === 'wary') return acc === 'shunned' ? 1.5 : 1.35;
  if (react === 'kind') return 0.85;
  if (react === 'drawn') return 0.95;
  return 1;
}
// Who will not deal with you at all (a room, a deed, a charter, a hire).
export const refuses = (react) => react === 'panic' || react === 'fight';

// What they say when they see a monster before them. null: their usual greeting will do.
const LINES = {
  kind: ['"Don\'t mind the stares. I\'ve seen how folk treat your kind, and I\'ve never seen the sense in it."', '"Come in out of the street. You look like you could use a kind word for once."', '"My grandmother used to say the monsters in the stories were mostly people nobody listened to."'],
  drawn: ['"Are you as strong as you look? I\'d follow someone like you a long way from this town."', '"Whatever you are, you\'re more interesting than anyone else round here."', '"If you ever need another pair of hands, I\'m not fussy who I work for."'],
  wary: ['"I\'ll deal with you. I won\'t pretend I like it."', '"Keep your hands where I can see them, and we\'ll get along."', 'They keep something solid between you and them. "...What do you want?"'],
  stronger: ['"Don\'t try to scare me, whatever you are. I\'ve put down worse."', 'They look you over, unimpressed. "A monster. Well? What do you want?"'],
  name: ['"I\'ve heard what you\'ve done. Whatever you are, you\'ve done right by people."', '"You\'re the one they talk about. Monster or not, you\'re welcome here."'],
  fight: ['"A monster, walking in here bold as brass? Not while I\'m standing."', '"You picked the wrong street, creature."', 'They square up to you. "I\'ve wanted a crack at one of you for years."'],
};
export function lineFor(n, r, c, day = 0) {
  const C = CANON[n.id];
  if (C?.line && r.why !== 'unseen') return C.line({ ...c, temper: r.temper, react: r.react });
  const key = r.react === 'calm' ? (r.why === 'stronger' || r.why === 'name' ? r.why : null) : r.react;
  const L = key && LINES[key];
  return L ? L[hashStr(n.id + ':' + day) % L.length] : null;
}

// ------------------------------------------------------------------ caught stealing
// When someone catches your hand in their purse: how likely they are to go for you there and then, rather than only
// shout for the guards. The story's people as the books would have them (a Pleiades maid would not stop at shouting,
// and the Sorcerer King never lets a thief go); everyone else by what they do, how strong they are beside you, and
// what they make of you if they can see you for a monster.
const CATCH_CANON = { ainz: 1, momon: 0.6, nabe: 0.9, lupusregina: 0.85, clementine: 1, brain: 0.5, gazef: 0.45, climb: 0.5, igvarge: 0.8, gagaran: 0.7, tia: 0.5, tina: 0.5, evileye: 0.6, lakyus: 0.3, zenberu: 0.7, den_boss: 0.9, sebas: 0.2 };
const CATCH_ROLE = { guard: 0.65, captain: 0.75, undead_guard: 1, adventurer: 0.45, mercenary: 0.5, thug: 0.7, lizardman: 0.5, goblin_ally: 0.55, hero: 0.6, smith: 0.3, innkeeper: 0.25, laborer: 0.2, mage: 0.25, priest: 0.15, apothecary: 0.15, shopkeeper: 0.15, merchant: 0.15, stablemaster: 0.2, farmer: 0.1, villager: 0.1, traveler: 0.2, barmaid: 0.05, clerk: 0.05, beggar: 0.05, child: 0, receptionist: 0.05, mayor: 0.05, chief: 0.1, guildmaster: 0.4 };
// c: { npcLvl, lvl, react (their reaction to you as a monster, if they can see one) }
export function catchFightChance(n, c = {}) {
  if (CATCH_CANON[n.id] != null) return CATCH_CANON[n.id];
  let p = CATCH_ROLE[n.role] ?? 0.15;
  const d = (c.npcLvl || n.lvl || 1) - (c.lvl || 1);
  if (d >= 5) p *= 1.35; // they know they can take you
  else if (d <= -5) p *= 0.5; // they know they can't
  if (c.react === 'fight') p += 0.25;
  else if (c.react === 'panic') p *= 0.3; // a monster's hand in their purse: they run
  else if (c.react === 'kind' || c.react === 'drawn') p *= 0.6;
  return clamp(Math.round(p * 100) / 100, 0, 0.95);
}
// Twisting free of their grip and getting away: your agility and footwork, against how much stronger they are.
export function breakFreeChance(dexMod, acrobatics, npcLvl, lvl) {
  const gap = Math.max(0, (npcLvl || 1) - (lvl || 1));
  return clamp(0.35 + dexMod * 0.05 + (acrobatics || 0) / 250 - gap * 0.02, 0.03, 0.9);
}
