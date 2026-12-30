// Battle traits: the mechanics that make each class and monster family fight in its own way.
// The combat engine reads these; the UI shows the same text in character creation, on the
// character sheet and in battle.

import { OVERHAUL } from '../data/overhaul.js';
import { TREE_CLASSES } from '../data/tree.js';

export const TRAITS = {
  zoc: { name: 'Zone of Control', desc: 'Enemies that walk away from you get a free strike in the back (one per round). Each extra copy of this trait (from a racial passive or a personality) gives one more free strike a round.' },
  guardstance: { name: 'Guard Stance', desc: 'Ending your turn without acting raises your guard: +50% counter-attack chance and full-strength strikes against anyone slipping past. Each extra copy adds another +50% counter chance.' },
  block: { name: 'Shield Block', desc: 'With a shield, 25% chance (40% while guarding) to block a frontal blow, taking only a third of it. Each extra copy rolls again (two copies: 44%, or 64% while guarding).' },
  fury: { name: 'Fury', desc: 'Every blow you give or take builds Fury (+0.4% damage per point, up to +40%). It cools each turn, so keep fighting. Each extra copy raises the ceiling by another +40%.' },
  overwatch: { name: 'Overwatch', desc: 'End your turn with Overwatch to shoot the first enemy that comes close enough for your weapon to reach.' },
  highground: { name: 'High Ground', desc: 'When a foe stands at least 2 blocks lower than you, what you aim at them from a distance (weapon, skill or spell) does 15% more damage and reaches 1 cell farther for every 2 blocks of height.' },
  ambush: { name: 'Ambush', desc: 'You begin every battle hidden unless an enemy starts within two squares of you. Your first strike is a sneak attack. Each extra copy makes your sneak attacks hit another +25% harder, and with two or more copies you start hidden even with an enemy right beside you.' },
  slippery: { name: 'Slippery', desc: 'You never provoke free strikes when moving away from enemies. Each extra copy gives +1 movement, and with two or more copies you can walk through enemies\' squares (you still cannot stop on one).' },
  opportunist: { name: 'Opportunist', desc: 'Killing a foe on your turn lets you move again and restores your spent action once per turn. Each additional copy restores 2% of maximum SP when the action returns. Normal costs and cooldowns apply.' },
  overheal: { name: 'Divine Ward', desc: 'Healing beyond full health becomes a protective ward (half the excess, up to 30% of max HP).' },
  focus: { name: 'Spell Focus', desc: 'Casting without moving first adds 20% spell damage and makes your spells harder to resist.' },
  combo: { name: 'Combo Chain', desc: 'Each consecutive hit on the same foe adds 12% damage (up to 4 stacks). Switching targets resets the chain.' },
  flow: { name: 'Flowing Step', desc: 'After a melee hit you can always take 2 more steps, even if you already moved.' },
  deflect: { name: 'Deflect Missiles', desc: '30% chance to knock arrows and thrown weapons aside. Each extra copy rolls again (two copies: 51%).' },
  wild: { name: 'Wild Bond', desc: 'Your summoned beasts stay 2 turns longer and the brambles you grow last longer. Each extra copy adds 2 more turns.' },
  pack: { name: 'Pack Hunter', desc: 'Circles to strike from the side and behind, and gangs up on one target.' },
  skirmish: { name: 'Skirmisher', desc: 'Shoots and then falls back to keep its distance.' },
  brute: { name: 'Brute', desc: 'Charges the nearest foe and smashes them aside.' },
  coward: { name: 'Cowardly', desc: 'Picks on the weakest and runs when hurt.' },
  relentless: { name: 'Relentless', desc: 'Mindless: never afraid, never careful.' },
  iaido: { name: 'Drawn Blade', desc: 'You start every battle with your blade in its sheath, and sheathe it again after any turn in which you make no melee blow. Your next melee blow comes from the sheath: +25% damage and +20% critical chance.' },
  steadyaim: { name: 'Steady Aim', desc: 'Weapon shots you take before moving in a turn: +10 accuracy and +10% critical chance.' },
  virtuoso: { name: 'Virtuoso', desc: 'The good things your songs give (courage, haste, rest) last 1 turn longer on everyone they touch.' },
  encore: { name: 'Encore', desc: 'From a stringed instrument: a song comes back a turn sooner, unless it puts a foe to sleep, charms, stuns or frightens it. A song already ready every other turn stays so.' },
  carry: { name: 'Carrying Note', desc: 'From a pipe or flute: a song you aim at someone or somewhere reaches 1 cell further.' },
  resonance: { name: 'Resonance', desc: 'From a drum or tambourine: the debuffs your songs put on a foe (weakness, a broken guard, slowness) last 1 turn longer. Never sleep, charm, stun or fear.' },
  harmony: { name: 'Harmony', desc: 'From a harp or lyre: your healing songs heal 30% more, and the regeneration your songs give is 30% stronger.' },
  spiritbound: { name: 'Spirit-bound', desc: 'Hexes, fear, slow and every other debuff your spirits put on a foe cling to them 1 turn longer.' },
  brew: { name: 'Field Alchemy', desc: 'Potions and salves you use (on yourself or an ally) heal 50% more, and flasks you throw (Alchemist\'s Fire, holy water) hit 25% harder.' },
};

export const CLASS_TRAITS = {
  fighter: ['zoc', 'guardstance', 'block'],
  warrior: ['zoc', 'fury'],
  ranger: ['overwatch', 'highground'],
  thief: ['ambush', 'slippery', 'opportunist'],
  cleric: ['overheal'],
  mage: ['focus'],
  monk: ['combo', 'flow', 'deflect', 'slippery'],
  druid: ['wild'],
  samurai: ['zoc', 'iaido'],
  gunner: ['overwatch', 'steadyaim'],
  alchemist: ['brew'],
  bard: ['virtuoso', 'slippery'],
  shaman: ['spiritbound', 'wild'],
  knight: ['zoc', 'guardstance', 'block'],
  paladin: ['zoc', 'block', 'overheal'],
  dark_knight: ['zoc', 'fury'],
  berserker: ['zoc', 'fury'],
  swordmaster: ['zoc', 'guardstance'],
  assassin: ['ambush', 'slippery', 'opportunist'],
  ninja: ['ambush', 'slippery', 'opportunist', 'flow'],
  priest: ['overheal'],
  necromancer: ['focus'],
  summoner: ['focus', 'wild'],
  spellblade: ['zoc', 'focus'],
  beast_tamer: ['wild', 'highground'],
  sword_saint: ['zoc', 'guardstance'],
  archmage: ['focus'],
  eclipse: ['focus'],
};

// The jobs of the class tree (data/tree.js): a base has what its old class had, and most advancements add the one trait
// that is most their own (a trait a class gives twice still counts once, so none repeats its base's).
const TREE_TRAITS = {
  jb_martial: ['combo', 'flow', 'deflect', 'slippery'], ja_monk: ['guardstance'], ja_brawler: ['fury'], ja_grappler: ['zoc'],
  jb_ranger: ['overwatch', 'highground'], ja_gunner: ['steadyaim'], ja_beast_tamer: ['wild'], ja_sharpshooter: ['steadyaim'],
  jb_knight: ['zoc', 'guardstance', 'block'], ja_paladin: ['overheal'], ja_dark_knight: ['fury'], ja_defender: ['deflect'],
  jb_warrior: ['zoc', 'fury'], ja_berserker: ['opportunist'], ja_warlord: ['guardstance'], ja_weapon_master: ['flow'],
  jb_swordsman: ['zoc', 'guardstance'], ja_samurai: ['iaido'], ja_duelist: ['slippery'], ja_blade_dancer: ['flow'],
  jb_lancer: ['zoc', 'flow'], ja_dragoon: ['slippery'], ja_halberdier: ['guardstance'], ja_javelineer: ['highground'],
  jb_thief: ['ambush', 'slippery', 'opportunist'], ja_assassin: ['combo'], ja_ninja: ['flow'], ja_phantom_thief: ['deflect'],
  jb_arcane: ['focus'], ja_chronomancer: ['flow'], ja_illusionist: ['slippery'],
  jb_black: ['focus'], ja_necromancer: ['wild'], ja_warlock: ['spiritbound'], ja_voidcaller: ['deflect'],
  jb_red: ['zoc', 'focus'], ja_magic_sword: ['guardstance'], ja_sage: ['overheal'], ja_arcane_archer: ['highground', 'steadyaim'],
  jb_cleric: ['overheal'], ja_spiritualist: ['virtuoso'], ja_exorcist: ['zoc'],
  jb_druid: ['wild'], ja_shaman: ['spiritbound'], ja_summoner: ['focus'], ja_shapeshifter: ['fury'],
  jb_seer: ['focus'], ja_stargazer: ['highground'], ja_fortune: ['slippery'],
  jb_bard: ['virtuoso', 'slippery'], ja_dancer: ['flow'], ja_war_drummer: ['guardstance'],
  jb_alchemist: ['brew'], ja_transmuter: ['focus'],
  jb_engineer: ['overwatch', 'steadyaim'], ja_artificer: ['focus'], ja_golemsmith: ['wild'],
  // the guests' own bases (data/guests.js)
  gb_battle_mage: ['focus'], gb_scholar: ['focus'], gb_theorist: ['focus'], gb_silent_caster: ['focus'], gb_magical_engineer: ['steadyaim'], gb_demon_eyes: ['deflect'],
  gb_tempest_slime: ['flow'], gb_predator: ['opportunist'], gb_great_sage: ['focus'], cb_tempest_dragon: ['wild'],
  gb_magician: ['focus'], gb_arcane_harlequin: ['slippery'], gb_phantom_illusionist: ['deflect'], cb_cats_paw: ['wild'],
};
if (OVERHAUL) for (const [id, l] of Object.entries(TREE_TRAITS)) if (TREE_CLASSES[id]) CLASS_TRAITS[id] = l;

// How each base class plays, shown in character creation.
export const CLASS_STYLE = {
  fighter: { role: 'Front line · defender', style: 'Holds the line. Enemies who try to walk past you get struck; guard instead of attacking to counter everything that comes at you. Shove foes into walls and each other.' },
  warrior: { role: 'Front line · aggressor', style: 'Charges across the field to slam into the enemy and knock them back. Fury builds with every blow given or taken, so the longer the fight, the harder you hit.' },
  ranger: { role: 'Ranged · marksman', style: 'Fights from range and height. Climb for extra range and damage, mark targets for the party, and set Overwatch to shoot whatever moves.' },
  thief: { role: 'Skirmisher · striker', style: 'Starts every fight hidden. Strike from behind for huge damage, slip away without provoking free strikes, and move again after every kill. Your first kill after acting also restores your action each turn.' },
  cleric: { role: 'Support · healer', style: 'Keeps the party standing. Overhealing turns into protective wards, holy fire burns the undead, and blessings strengthen everyone nearby.' },
  mage: { role: 'Ranged · spellcaster', style: 'Fragile but devastating. Stand still to focus your spells for extra power, and combine elements: lightning arcs through water and rain, fire ignites brambles, frost freezes the wet.' },
  monk: { role: 'Skirmisher · duelist', style: 'Chains hit after hit on one foe for rising damage, then flows two steps away. Deflects arrows and never provokes free strikes.' },
  druid: { role: 'Control · summoner', style: 'Shapes the battlefield: brambles that tangle and cut, beasts that fight beside you, storms from a clear sky. Set brambles alight with fire for a burning trap.' },
  samurai: { role: 'Front line · duelist', style: 'Fights from the sheath: the first cut of a battle, and the first after a turn spent waiting, hits far harder and crits far more. Strike, hold a turn to re-sheathe, strike again. Fear cannot touch you.' },
  gunner: { role: 'Ranged · marksman', style: 'Guns go through armour and cannot be deflected. Stand still to shoot: aimed shots before you move are steadier, and the strongest shots only work if you have not moved. Set Overwatch to shoot whatever moves.' },
  alchemist: { role: 'Support · bomber', style: 'Throws acid, fire and poison flasks at clusters of foes and healing draughts to friends, and gets half again out of every potion in the pack. Brews better at the alchemy bench than anyone.' },
  bard: { role: 'Support · controller', style: 'Sings from the second rank: songs that make your friends hit harder, heal over time and move faster, and lullabies, mockery and charm that take foes out of the fight. Slips away from melee without provoking free strikes.' },
  shaman: { role: 'Support · hexer', style: 'Curses the strongest foe, calls an ancestor spirit and draws circles that cleanse your friends and give back their MP. Spirit healing works on the living and the undead, so a shaman can mend any party. Its curses cling a turn longer.' },
};

// ... and each base job of the class tree, shown by a mentor and in battle.
if (OVERHAUL) Object.assign(CLASS_STYLE, {
  jb_martial: { role: 'Skirmisher · duelist', style: CLASS_STYLE.monk.style },
  jb_ranger: { role: 'Ranged · marksman', style: CLASS_STYLE.ranger.style },
  jb_knight: { role: 'Front line · defender', style: 'Holds the line behind a shield. Enemies who try to walk past you get struck, and guarding instead of attacking turns their blows back on them.' },
  jb_warrior: { role: 'Front line · aggressor', style: CLASS_STYLE.warrior.style },
  jb_swordsman: { role: 'Front line · duelist', style: 'Fights blade to blade. Nobody walks away from you for free, and a turn spent on guard makes every counter-attack likelier and full-strength.' },
  jb_lancer: { role: 'Front line · reach', style: 'Strikes from a step further out than anyone with a sword, then takes two steps away again before the answer comes.' },
  jb_thief: { role: 'Skirmisher · striker', style: CLASS_STYLE.thief.style },
  jb_arcane: { role: 'Ranged · spellcaster', style: CLASS_STYLE.mage.style },
  jb_black: { role: 'Ranged · curses and the dead', style: 'Weakens, frightens and drains, and grows stronger as the other side falls apart. Stand still to focus your spells for extra power.' },
  jb_red: { role: 'Front line · blade and spell', style: 'Cuts and casts in the same fight, with Intelligence behind both. Close enough to hold a foe, clever enough not to need to.' },
  jb_cleric: { role: 'Support · healer', style: CLASS_STYLE.cleric.style },
  jb_druid: { role: 'Control · summoner', style: CLASS_STYLE.druid.style },
  jb_seer: { role: 'Support · foresight', style: 'Reads what is about to happen and tells your side first: foes easier to hit, friends harder to, and stars where they are needed.' },
  jb_bard: { role: 'Support · controller', style: CLASS_STYLE.bard.style },
  jb_alchemist: { role: 'Support · bomber', style: CLASS_STYLE.alchemist.style },
  jb_engineer: { role: 'Ranged · builder', style: 'Puts machines on the field and lets the enemy walk into them. Shoot before you move: steady hands aim best.' },
});

const ZOC_MONSTERS = new Set(['soldier', 'guard', 'imperial', 'mercenary', 'merc_captain', 'knight_disguised', 'hobgoblin', 'ogre', 'troll', 'skeleton_warrior', 'death_knight', 'lizardman', 'gazef', 'brain', 'cocytus', 'shalltear']);
export function monsterTraits(id, m) {
  const t = new Set();
  const tags = m.tags || [];
  if (tags.includes('beast')) { if (!tags.includes('dragon')) t.add('pack'); t.add('zoc'); } // a dragon hunts alone
  if (tags.includes('dragon')) t.add('brute');
  if (!m.ranged && (ZOC_MONSTERS.has(id) || tags.includes('boss'))) t.add('zoc');
  if (['soldier', 'guard', 'imperial', 'knight_disguised', 'mercenary', 'skeleton'].includes(id)) t.add('block');
  if (m.ranged) t.add('skirmish');
  if (['ogre', 'troll', 'hobgoblin', 'boar', 'death_knight'].includes(id)) t.add('brute');
  if (['goblin', 'goblin_archer', 'goblin_shaman', 'bandit', 'bandit_archer', 'cultist'].includes(id)) t.add('coward');
  if (tags.includes('undead') && !tags.includes('boss')) t.add('relentless');
  if (id === 'clementine') { t.add('slippery'); t.add('opportunist'); t.add('ambush'); }
  if (id === 'brain' || id === 'gazef') t.add('guardstance');
  if (['scripture', 'nigun', 'khajit', 'elder_lich', 'goblin_shaman', 'cultist'].includes(id)) t.add('focus');
  return t;
}

// How many copies of a trait a unit carries. A class gives each of its traits once; every passive that grants the
// same trait again adds a copy, and copies stack: Block and Deflect roll once per copy, Fury's ceiling rises +40% per
// copy, Zone of Control strikes once per copy each round, Guard Stance adds +50% counter chance per copy, and Wild
// Bond keeps summons and brambles 2 turns longer per copy, Ambush adds +25% to sneak attacks per copy (and from two
// copies you start hidden even beside an enemy), Slippery adds +1 movement per copy (and from two copies you walk
// through enemies), and extra Opportunist copies recover SP on the single action refund.
export const traitN = (u, t) => u.traitN?.[t] ?? (u.traits?.has(t) ? 1 : 0);
// chance that at least one of n independent rolls at p succeeds: two 25% blocks are 44%, never 100%
export const stackChance = (p, n) => 1 - (1 - p) ** Math.max(0, n);
export function traitCounts(classTraits, passiveTraits) {
  const n = {};
  for (const t of classTraits) n[t] = 1;
  for (const t of passiveTraits) n[t] = (n[t] || 0) + 1;
  return n;
}

// Class traits done with something held: a blade drawn from its sheath, a weapon's aimed shot, a shot from
// overwatch. A body with no hands (character.js noHands) does without them.
export const HAND_TRAITS = new Set(['iaido', 'steadyaim', 'overwatch']);
export function charTraits(classes) {
  const t = new Set();
  for (const k of Object.keys(classes || {})) for (const tr of CLASS_TRAITS[k] || []) t.add(tr);
  return t;
}

// How each job of the class tree plays on its own: by its base, but for the advancements that change it.
const TREE_AI = { jb_martial: 'flanker', jb_ranger: 'brute', jb_knight: 'defender', jb_warrior: 'brute', jb_swordsman: 'defender', jb_lancer: 'brute', jb_thief: 'flanker', jb_arcane: 'caster', jb_black: 'caster', jb_red: 'brute',
  jb_cleric: 'support', jb_druid: 'caster', jb_seer: 'support', jb_bard: 'support', jb_alchemist: 'caster', jb_engineer: 'caster', ja_sage: 'caster', ja_shaman: 'support', ja_shapeshifter: 'brute', ja_exorcist: 'brute', ja_samurai: 'brute', ja_grappler: 'defender', ja_warlord: 'defender' };
// (the guests' own, as they fought before: the casters stand and cast, Rimuru holds the line with his sword, Trap Trick
// keeps her distance)
Object.assign(TREE_AI, { gb_battle_mage: 'caster', gb_scholar: 'caster', gb_theorist: 'caster', gb_silent_caster: 'caster', gb_magical_engineer: 'caster', gb_demon_eyes: 'caster',
  gb_tempest_slime: 'defender', gb_predator: 'defender', gb_great_sage: 'defender', gb_magician: 'skirmish', gb_arcane_harlequin: 'skirmish', gb_phantom_illusionist: 'skirmish' });
// The job of the tree someone is (the line with the most levels, a guest's own among them), or null.
export function treeTop(classes) {
  const n = {};
  for (const [k, l] of Object.entries(classes || {})) { const T = TREE_CLASSES[k]?.tree; if (T?.side === 'job' || T?.side === 'own') n[T.root] = (n[T.root] || 0) + l; }
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
// Default battle behaviour for a character driven by the AI (companions on 'acts alone').
export function charAI(classes, ranged) {
  const lv = (k) => classes?.[k] || 0;
  const root = OVERHAUL && treeTop(classes);
  if (root) {
    if (ranged && !['support', 'caster'].includes(TREE_AI[root])) return 'skirmish';
    const adv = Object.keys(classes).filter((k) => TREE_CLASSES[k]?.tree.step === 'adv' && TREE_CLASSES[k].tree.root === root && TREE_AI[k]).sort((a, b) => lv(b) - lv(a))[0];
    return TREE_AI[adv] || (root === 'jb_engineer' && ranged ? 'skirmish' : TREE_AI[root]);
  }
  const best = Object.entries(classes || {}).filter(([k]) => CLASS_TRAITS[k]).sort((a, b) => b[1] - a[1])[0]?.[0] || 'fighter';
  if (ranged) return 'skirmish';
  if (['cleric', 'priest'].includes(best) || lv('cleric') + lv('priest') > 3) return 'support';
  if (['bard', 'shaman'].includes(best)) return 'support';
  if (['mage', 'necromancer', 'summoner', 'archmage', 'eclipse', 'druid', 'alchemist'].includes(best)) return 'caster';
  if (['thief', 'assassin', 'ninja', 'monk'].includes(best)) return 'flanker';
  if (['fighter', 'knight', 'paladin', 'samurai'].includes(best)) return 'defender';
  return 'brute';
}

// A Bard's instruments (data/gear.js), each family its own trait: strings Encore, pipes and flutes Carrying Note,
// drums Resonance, harps Harmony (combat.js abilityRange, applyStatus, spellPower). None of them lengthens or
// hastens what takes a foe out of the fight (SONG_LOCKS), so nobody can be kept asleep or charmed for good.
export const SONG_LOCKS = new Set(['sleep', 'charm', 'stun', 'fear']);
export const HARMONY = 1.3;
// Encore: a song's cooldown a turn shorter, for songs of 2 turns or more that lock no foe. Returns the turns taken off
// (0 or 1); combat.js act and battleai.js's lookahead both use it.
export const encoreCut = (u, ab) => (ab?.school === 'song' && (ab.cd || 0) >= 2 && u?.traits?.has?.('encore') && !(ab.status || []).some(([s]) => SONG_LOCKS.has(s)) ? 1 : 0);
