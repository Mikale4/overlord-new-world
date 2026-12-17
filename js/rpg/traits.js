// Battle traits: the mechanics that make each class and monster family fight in its own way.
// The combat engine reads these; the UI shows the same text in character creation, on the
// character sheet and in battle.

export const TRAITS = {
  zoc: { name: 'Zone of Control', desc: 'Enemies that walk away from you get a free strike in the back (one per round). Each extra copy of this trait (from a racial passive or a personality) gives one more free strike a round.' },
  guardstance: { name: 'Guard Stance', desc: 'Ending your turn without acting raises your guard: +50% counter-attack chance and full-strength strikes against anyone slipping past. Each extra copy adds another +50% counter chance.' },
  block: { name: 'Shield Block', desc: 'With a shield, 25% chance (40% while guarding) to block a frontal blow, taking only a third of it. Each extra copy rolls again (two copies: 44%, or 64% while guarding).' },
  fury: { name: 'Fury', desc: 'Every blow you give or take builds Fury (+0.4% damage per point, up to +40%). It cools each turn, so keep fighting. Each extra copy raises the ceiling by another +40%.' },
  overwatch: { name: 'Overwatch', desc: 'End your turn with Overwatch to shoot the first enemy that moves into range.' },
  highground: { name: 'High Ground', desc: 'Shooting downhill adds 1 range per 2 blocks of height and 15% damage.' },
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
  resonance: { name: 'Resonance', desc: 'From a drum or tambourine: the ills your songs lay on a foe (weakness, a broken guard, slowness) last 1 turn longer. Never sleep, charm, stun or fear.' },
  harmony: { name: 'Harmony', desc: 'From a harp or lyre: your healing songs heal 30% more, and the regeneration your songs give is 30% stronger.' },
  spiritbound: { name: 'Spirit-bound', desc: 'Hexes, fear, slow and every other ill your spirits lay on a foe cling to them 1 turn longer.' },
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

// Default battle behaviour for a character driven by the AI (companions on 'acts alone').
export function charAI(classes, ranged) {
  const lv = (k) => classes?.[k] || 0;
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
