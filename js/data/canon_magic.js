// Magic and martial arts from the story: the named spells of every tier (0th to 10th, and super-tier), the
// metamagic that shapes them, and the warriors' martial arts. Names are the story's; what each does here is this
// game's own reading, written so that it really runs in battle or out of it. Where the story gives a name and
// little else, the effect follows the name. Spells already in data/abilities.js (Magic Arrow, Fireball, Heal...)
// are not repeated here.
//
// Fields beyond the usual ones (combat.js, game.js castField):
//   superTier: true     needs total level 70; costs no MP; once a battle; pierces any spell immunity; goes off at the
//                       start of the caster's next turn, and enough damage before then breaks it (rpg/supercast.js)
//   blink: n            the caster appears on a free cell up to n away
//   slay: [strength]    a living, non-boss target that survives may simply die (undead and constructs are spared);
//                       the chance turns on levels (rpg/combat.js slayOdds): strength × 0.3 against an equal, more
//                       for every level the caster has over them
//   dispel: true        strips the target's helpful effects before anything else
//   reveal: true        hidden enemies within the area are seen
//   fieldFx: '...'      what it does outside battle (game.js fieldEffect)
//   xpCost: share       paid in experience (a share of what the next level needs)
// New statuses: ward_<type> (half damage of that type), silence (no spells), mindward (no charm, fear or sleep),
// widen / twin / triplet / penetrate / silentcast (metamagic on your next spell).

const ORD = ['0th', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', 'Super-'];
const BASE = [0, 6, 9, 14, 22, 30, 42, 60, 80, 110, 150, 260];
const POW = [0, 0.5, 0.65, 0.9, 1.05, 1.2, 1.35, 1.5, 1.7, 1.9, 2.2, 3];
export const mpOf = (t) => Math.round(2 + 1.5 * t + 0.75 * t * t);
const STAT_WORD = { matk: 'Spell power', heal: 'Healing power' };
const POWER_WORD = { nature: 'Nature power' };

export const CANON_SPELLS = {};
// Which spells are also written on scrolls (data/items.js): battle spells of the 1st to 5th tier.
export const scrollable = (a) => a.tier >= 1 && a.tier <= 5 && !a.fieldOnly && !a.meta && a.kind !== 'utility' && !a.superTier;
// a damage roll at a tier: base + power x your power, k scaling it
const roll = (t, k = 1, stat = 'matk') => ({ base: Math.round(BASE[t] * k), power: +(POW[t] * k).toFixed(2), stat });
const amt = (o, school) => `${o.base} + ${Math.round(o.power * 100)}% of your ${POWER_WORD[school] || STAT_WORD[o.stat] || 'Spell power'}`;
function sp(id, name, tier, school, kind, o, text) {
  const a = { name, kind, school, tier, mp: o.mp ?? (o.superTier ? 0 : mpOf(tier)), canon: true, ...o };
  a.desc = `${ORD[tier]}${tier > 10 ? '' : ' '}tier. ${typeof text === 'function' ? text(a) : text}`;
  CANON_SPELLS[id] = a;
}
const D = (a) => amt(a, a.school);

// ------------------------------------------------------------------ 0th tier
sp('lifestyle_magic', 'Lifestyle Magic', 0, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'warm' },
  'Warm a meal through. Outside battle: everyone in the party gets back 10 SP, as after a hot meal.');

// ------------------------------------------------------------------ 1st tier
sp('anti_evil_protection', 'Anti-Evil Protection', 1, 'divine', 'buff', { range: 5, target: 'ally', status: [['ward_negative', 1, 3], ['mdef_up', 1, 3, 0.15]] },
  'A ward on an ally within 5 cells for 3 turns: half damage from negative energy, +15% magic defence.');
sp('bunny_tail', 'Bunny Tail', 1, 'arcane', 'buff', { range: 4, target: 'ally', status: [['eva_up', 1, 3, 10]] },
  'A rabbit\'s luck for an ally within 4 cells: +10 evasion for 3 turns.');
sp('rabbit_ears', 'Rabbit Ears', 1, 'arcane', 'buff', { target: 'self', aoe: 5, reveal: true, selfStatus: [['acc_up', 1, 3, 10]] },
  'Hear everything: hidden enemies within 5 cells are found out, and you gain +10 accuracy for 3 turns.');
sp('rabbit_foot', 'Rabbit Foot', 1, 'arcane', 'buff', { range: 4, target: 'ally', status: [['haste', 1, 2]] },
  'Quick feet for an ally within 4 cells: Hasted for 2 turns.');
sp('camouflage', 'Camouflage', 1, 'nature', 'buff', { target: 'self', selfStatus: [['hidden', 1, 2]], field: false },
  'Blend into your surroundings: Hidden for 2 turns.');
sp('clean', 'Clean', 1, 'arcane', 'heal', { range: 5, target: 'ally', base: 0, power: 0, stat: 'heal', energy: 'none', cleanse: ['wet', 'blind'] },
  'Scour an ally within 5 cells clean: dries them and clears grime from their eyes (ends Soaked and Blinded).');
sp('compass', 'Compass', 1, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'compass' },
  'Outside battle: tells you the way and the distance to the nearest town or village.');
sp('create_water', 'Create Water', 1, 'divine', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'water' },
  'Outside battle: fresh water for everyone in the party, 6 SP each.');
sp('floating_board', 'Floating Board', 1, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'board' },
  'Outside battle: a board of force floats behind you and carries 40 more weight for two hours before you are slowed.');
sp('odorless', 'Odorless', 1, 'nature', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'odorless' },
  'Outside battle: you give off no scent for two hours. Anything hunting you notices you half as fast.');
sp('quick_march', 'Quick March', 1, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'march' },
  'Outside battle: you walk and run a quarter faster for an hour.');
sp('lesser_mind_protection', 'Lesser Mind Protection', 1, 'arcane', 'buff', { range: 5, target: 'ally', cleanse: ['charm', 'fear', 'sleep'], status: [['mindward', 1, 3]] },
  'Guard an ally\'s mind (within 5 cells): ends Charm, Fear and Sleep, and none can take hold of them for 3 turns.');
sp('summon_monster_1', 'Summon Monster (1st Tier)', 1, 'arcane', 'summon', { cd: 4, target: 'cell', range: 3, summon: { id: 'wolf', n: 1, turns: 5 } },
  'Call a wolf onto a free cell within 3 cells. It fights for you for 5 turns.');
sp('summon_undead_1', 'Summon Undead (1st Tier)', 1, 'necro', 'summon', { cd: 4, target: 'cell', range: 3, summon: { id: 'skeleton', n: 1, turns: 6 } },
  'Raise a skeleton on a free cell within 3 cells. It fights for you for 6 turns.');
sp('summon_angel_1', 'Summon Angel (1st Tier)', 1, 'divine', 'summon', { cd: 4, target: 'cell', range: 3, summon: { id: 'archangel_flame', lvl: 4, name: 'Lesser Angel', n: 1, turns: 4 } },
  'Call a lesser angel of flame onto a free cell within 3 cells. It fights for you for 4 turns.');

// ------------------------------------------------------------------ 2nd tier
sp('message', 'Message', 2, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'message' },
  'Outside battle: speak mind to mind with each of your companions, wherever they are, and hear how they fare.');
sp('shock_wave', 'Shock Wave', 2, 'arcane', 'spell', { cd: 1, range: 5, line: 5, target: 'cell', dtype: 'blunt', ...roll(2), status: [['stun', 0.25, 1]] },
  (a) => `An unseen wave that crumples armour, down a 5-cell line: ${D(a)} to everyone on it, allies included, with a 25% chance to stun.`);
sp('thunderlance', 'Thunderlance', 2, 'arcane', 'spell', { range: 7, line: 7, target: 'cell', dtype: 'lightning', ...roll(2, 1.05) },
  (a) => `A spear of lightning down a 7-cell line: ${D(a)} to everyone on it, allies included. Soaked targets take 50% more.`);
sp('cure_disease', 'Cure Disease', 2, 'divine', 'heal', { range: 5, target: 'ally', ...roll(2, 0.5, 'heal'), cleanse: ['poison', 'fester', 'bleed'], field: true },
  (a) => `Purge sickness from an ally within 5 cells: ends Poison, Festering and Bleeding and heals ${D(a)}. (There is no disease in this game; this is what it cures here.)`);
sp('hawk_eye', 'Hawk Eye', 2, 'arcane', 'buff', { range: 5, target: 'ally', status: [['acc_up', 1, 4, 15]] },
  'An ally within 5 cells sees like a hawk: +15 accuracy for 4 turns.');
sp('lesser_strength', 'Lesser Strength', 2, 'arcane', 'buff', { range: 5, target: 'ally', status: [['atk_up', 1, 3, 0.15]] },
  'An ally within 5 cells grows stronger: +15% damage for 3 turns.');
sp('lesser_dexterity', 'Lesser Dexterity', 2, 'arcane', 'buff', { range: 5, target: 'ally', status: [['eva_up', 1, 3, 8], ['acc_up', 1, 3, 8]] },
  'An ally within 5 cells grows quicker: +8 evasion and +8 accuracy for 3 turns.');
sp('mass_compass', 'Mass Compass', 2, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'compass_all' },
  'Outside battle: tells you the way and the distance to everything your quests ask of you.');
sp('protection_energy_negative', 'Protection Energy - Negative', 2, 'divine', 'buff', { range: 5, target: 'ally', status: [['ward_negative', 1, 4]] },
  'An ally within 5 cells takes half damage from negative energy for 4 turns.');
sp('silence', 'Silence', 2, 'arcane', 'debuff', { cd: 3, range: 6, aoe: 1, target: 'cell', status: [['silence', 0.6, 2]] },
  'No sound in a 3×3 area within 6 cells: each enemy there has a 60% chance to be Silenced for 2 turns (no spells).');
sp('summon_angel_2', 'Summon Angel (2nd Tier)', 2, 'divine', 'summon', { cd: 4, target: 'cell', range: 3, summon: { id: 'archangel_flame', lvl: 8, name: 'Angel', n: 1, turns: 5 } },
  'Call an angel of flame onto a free cell within 3 cells. It fights for you for 5 turns.');
sp('summon_monster_2', 'Summon Monster (2nd Tier)', 2, 'arcane', 'summon', { cd: 4, target: 'cell', range: 3, summon: { id: 'boar', n: 1, turns: 5 } },
  'Call a boar onto a free cell within 3 cells. It fights for you for 5 turns.');
sp('temperature_change', 'Temperature Change', 2, 'arcane', 'buff', { range: 5, target: 'ally', status: [['ward_fire', 1, 3], ['ward_cold', 1, 3]] },
  'Keep an ally within 5 cells at an even warmth: half damage from fire and cold for 3 turns.');

// ------------------------------------------------------------------ 3rd tier
sp('create_undead', 'Create Undead', 3, 'necro', 'summon', { cd: 3, target: 'corpse', range: 5, summon: { id: 'skeleton_warrior', n: 1, turns: 99, fromCorpse: true } },
  'Raise a corpse within 5 cells as your undead for the rest of the battle.');
sp('dimensional_move', 'Dimensional Move', 3, 'arcane', 'utility', { cd: 2, range: 6, target: 'cell', blink: 6 },
  'Step through space to a free cell within 6 cells, whatever is in between.');
sp('electrosphere', 'Electrosphere', 3, 'arcane', 'spell', { cd: 2, target: 'self', aoe: 2, dtype: 'lightning', ...roll(3, 0.85) },
  (a) => `Lightning crackles out from you: ${D(a)} to every enemy within 2 cells.`);
sp('flame_resistance', 'Flame Resistance', 3, 'arcane', 'buff', { range: 5, target: 'ally', status: [['ward_fire', 1, 5]] },
  'An ally within 5 cells takes half damage from fire for 5 turns.');
sp('heavy_recover', 'Heavy Recover', 3, 'divine', 'heal', { range: 5, target: 'ally', ...roll(3, 1.6, 'heal'), field: true },
  (a) => `Heal an ally within 5 cells for ${D(a)}. Works outside battle too.`);
sp('holy_light_spell', 'Holy Light', 3, 'divine', 'spell', { cd: 1, range: 7, line: 7, target: 'cell', dtype: 'holy', ...roll(3, 1, 'heal'), vs: { undead: 1.5, demon: 1.5 } },
  (a) => `A beam of holy light down a 7-cell line: ${D(a)} to every enemy on it, ×1.5 against undead and demons.`);
sp('hot_spring', 'Hot Spring', 3, 'nature', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'spring' },
  'Outside battle: a hot spring wells up where you stand. Everyone in the party recovers 40% of their HP and all their SP; an hour passes.');
sp('iceball', 'Iceball', 3, 'arcane', 'spell', { cd: 1, range: 7, aoe: 1, target: 'cell', dtype: 'cold', ...roll(3, 0.9), status: [['slow', 0.5, 2]] },
  (a) => `A burst of ice on a 3×3 area within 7 cells: ${D(a)} to everyone in it, allies included, with a 50% chance to Slow. Soaked targets freeze.`);
sp('lopsided_duel', 'Lopsided Duel', 3, 'arcane', 'debuff', { cd: 3, range: 6, target: 'enemy', status: [['mark', 0.8, 3], ['def_down', 0.8, 3, 0.2]] },
  'Tip a fight against one enemy within 6 cells: 80% chance each that they are Marked (take 20% more) and lose 20% defence, for 3 turns.');
sp('slow', 'Slow', 3, 'arcane', 'debuff', { cd: 2, range: 6, aoe: 1, target: 'cell', status: [['slow', 0.7, 3]] },
  'Time drags in a 3×3 area within 6 cells: each enemy there has a 70% chance to be Slowed for 3 turns.');
sp('sunlight', 'Sunlight', 3, 'divine', 'spell', { cd: 2, range: 6, aoe: 1, target: 'cell', dtype: 'holy', ...roll(3, 0.6, 'heal'), status: [['blind', 0.5, 2], ['sunweak', 1, 3]] },
  (a) => `Noon light on a 3×3 area within 6 cells: ${D(a)} holy damage to enemies there, a 50% chance to Blind, and a vampire caught in it burns in the sun for 3 turns.`);
sp('summon_monster_3', 'Summon Monster (3rd Tier)', 3, 'arcane', 'summon', { cd: 5, target: 'cell', range: 3, summon: { id: 'dire_wolf', n: 1, turns: 5 } },
  'Call a dire wolf onto a free cell within 3 cells. It fights for you for 5 turns.');
sp('summon_undead_3', 'Summon Undead (3rd Tier)', 3, 'necro', 'summon', { cd: 5, target: 'cell', range: 3, summon: { id: 'skeleton_warrior', n: 2, turns: 6 } },
  'Raise two skeleton warriors on free cells within 3 cells. They fight for you for 6 turns.');
sp('thunderball', 'Thunderball', 3, 'arcane', 'spell', { cd: 1, range: 8, aoe: 1, target: 'cell', dtype: 'lightning', ...roll(3, 0.95) },
  (a) => `A ball of lightning bursts on a 3×3 area within 8 cells: ${D(a)} to everyone in it, allies included. Soaked targets take 50% more.`);

// ------------------------------------------------------------------ 4th tier
sp('charm_species', 'Charm Species', 4, 'arcane', 'spell', { cd: 3, range: 5, target: 'enemy', status: [['charm', 0.55, 3]] },
  'Any one creature within 5 cells, whatever its kind, has a 55% chance to be Charmed for 3 turns. Damage breaks it.');
sp('holy_ray', 'Holy Ray', 4, 'divine', 'spell', { cd: 1, range: 8, line: 8, target: 'cell', dtype: 'holy', ...roll(4, 1, 'heal'), vs: { undead: 1.5, demon: 1.5 } },
  (a) => `A ray of holy power down an 8-cell line: ${D(a)} to every enemy on it, ×1.5 against undead and demons.`);
sp('summon_angel_4', 'Summon Angel (4th Tier)', 4, 'divine', 'summon', { cd: 5, target: 'cell', range: 3, summon: { id: 'principality_observation', n: 1, turns: 6 } },
  'Call a Principality Observation onto a free cell within 3 cells. It guards your side with protective magic for 6 turns.');
sp('summon_undead_4', 'Summon Undead (4th Tier)', 4, 'necro', 'summon', { cd: 5, target: 'cell', range: 3, summon: { id: 'wraith', n: 1, turns: 6 } },
  'Raise a wraith on a free cell within 3 cells. It fights for you for 6 turns.');
sp('summon_monster_4', 'Summon Monster (4th Tier)', 4, 'arcane', 'summon', { cd: 5, target: 'cell', range: 3, summon: { id: 'dire_wolf', lvl: 13, n: 2, turns: 5 } },
  'Call two great dire wolves onto free cells within 3 cells. They fight for you for 5 turns.');
sp('wall_of_skeleton', 'Wall of Skeleton', 4, 'necro', 'buff', { cd: 4, range: 5, line: 4, target: 'cell', ground: ['bones', 4] },
  'A wall of bones heaves up along a 4-cell line within 5 cells. For 4 turns nobody can step onto it.');

// ------------------------------------------------------------------ 5th tier
sp('summon_undead_5', 'Summon Undead (5th Tier)', 5, 'necro', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'elder_lich', lvl: 20, n: 1, turns: 6 } },
  'Raise an elder lich on a free cell within 3 cells. It casts for you for 6 turns.');
sp('summon_angel_5', 'Summon Angel (5th Tier)', 5, 'divine', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'principality_observation', lvl: 28, n: 2, turns: 6 } },
  'Call two Principality Observations onto free cells within 3 cells. They fight for you for 6 turns.');
sp('summon_monster_5', 'Summon Monster (5th Tier)', 5, 'arcane', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'dire_wolf', lvl: 19, n: 3, turns: 5 } },
  'Call three great dire wolves onto free cells within 3 cells. They fight for you for 5 turns.');

// ------------------------------------------------------------------ 6th tier
sp('control_weather', 'Control Weather', 6, 'nature', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'weather' },
  'Outside battle: clear the sky. No rain, storm or fog for the next six hours wherever you go.');
sp('flamewing', 'Flamewing', 6, 'arcane', 'spell', { cd: 2, range: 8, aoe: 1, target: 'cell', dtype: 'fire', ...roll(6, 0.9), status: [['burn', 0.5, 2, 8]], ground: ['fire', 2] },
  (a) => `Wings of fire sweep down on a 3×3 area within 8 cells: ${D(a)} to everyone in it, allies included, with a 50% chance to set them Burning. The ground burns for 2 turns.`);
sp('locate_object', 'Locate Object', 6, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'locate' },
  'Outside battle: tells you the way and the distance to the nearest treasure chest in the wild you have not opened.');
sp('obey', 'Obey', 6, 'arcane', 'spell', { cd: 4, range: 5, target: 'enemy', status: [['charm', 0.65, 3]] },
  'Command one enemy within 5 cells: a 65% chance they are Charmed for 3 turns.');
sp('summon_undead_6', 'Summon Undead (6th Tier)', 6, 'necro', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'elder_lich', lvl: 28, n: 2, turns: 6 } },
  'Raise two elder liches on free cells within 3 cells. They cast for you for 6 turns.');
sp('summon_angel_6', 'Summon Angel (6th Tier)', 6, 'divine', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'principality_observation', lvl: 34, n: 2, turns: 7 } },
  'Call two strong Principality Observations onto free cells within 3 cells. They fight for you for 7 turns.');
sp('summon_monster_6', 'Summon Monster (6th Tier)', 6, 'arcane', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'troll', lvl: 26, n: 1, turns: 6 } },
  'Call a troll onto a free cell within 3 cells. It fights for you for 6 turns.');
sp('wall_of_hell', 'Wall of Hell', 6, 'necro', 'spell', { cd: 3, range: 6, line: 5, target: 'cell', dtype: 'fire', ...roll(6, 0.6), ground: ['fire', 3] },
  (a) => `A wall of hellfire rises along a 5-cell line: ${D(a)} to everyone on it, and it burns there for 3 turns.`);

// ------------------------------------------------------------------ 7th tier
sp('blasphemy', 'Blasphemy', 7, 'necro', 'spell', { cd: 3, target: 'self', aoe: 3, dtype: 'negative', ...roll(7, 0.7), status: [['fear', 0.5, 2], ['atk_down', 0.6, 3, 0.2]] },
  (a) => `Words that wound the faithful: ${D(a)} to every enemy within 3 cells, a 50% chance to Frighten and a 60% chance to weaken them (−20% damage) for 3 turns.`);
sp('create_greater_item', 'Create Greater Item', 7, 'arcane', 'buff', { uses: 1, target: 'self', selfStatus: [['def_up', 1, 99, 0.4], ['atk_up', 1, 99, 0.15]] },
  'Conjure a full suit of plate and a blade around yourself for the rest of the battle: +40% defence and +15% damage.');
sp('focus_magic', 'Focus Magic', 7, 'arcane', 'buff', { cd: 4, target: 'self', selfStatus: [['empower', 1, 2, 0.4]] },
  'Gather yourself: your spells are 40% stronger for 2 turns.');
sp('greater_teleportation', 'Greater Teleportation', 7, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, teleport: true, instant: true },
  'Outside battle: take yourself and everyone following you to any place you have stood before, at once, with no time spent casting. The Great Tomb\'s wards still turn it aside.');
sp('greater_word_of_curse', 'Greater Word of Curse', 7, 'necro', 'debuff', { cd: 3, range: 7, target: 'enemy', status: [['atk_down', 0.8, 4, 0.3], ['def_down', 0.8, 4, 0.3], ['blind', 0.5, 2]] },
  'A curse on one enemy within 7 cells: 80% chances each to lose 30% damage and 30% defence for 4 turns, and a 50% chance to be Blinded.');
sp('hellflame_spell', 'Hellflame', 7, 'arcane', 'spell', { cd: 2, range: 8, target: 'enemy', dtype: 'fire', ...roll(7, 1.3), status: [['burn', 0.9, 3, 20]] },
  (a) => `A tiny black flame that becomes an inferno on one enemy within 8 cells: ${D(a)}, and a 90% chance to set them Burning hard (20 a turn) for 3 turns.`);
sp('hellfire_wall', 'Hellfire Wall', 7, 'arcane', 'spell', { cd: 3, range: 7, line: 6, target: 'cell', dtype: 'fire', ...roll(7, 0.7), ground: ['fire', 4] },
  (a) => `A wall of black fire along a 6-cell line: ${D(a)} to everyone on it, and it burns there for 4 turns.`);
sp('napalm', 'Napalm', 7, 'arcane', 'spell', { cd: 2, range: 8, aoe: 1, target: 'cell', dtype: 'fire', ...roll(7, 1), status: [['burn', 0.8, 3, 12]], ground: ['fire', 3] },
  (a) => `A pillar of clinging fire on a 3×3 area within 8 cells: ${D(a)} to everyone in it, allies included, and an 80% chance to keep Burning. The ground burns for 3 turns.`);
sp('phoenix_flame', 'Phoenix Flame', 7, 'divine', 'spell', { cd: 3, range: 7, aoe: 1, target: 'cell', dtype: 'fire', ...roll(7, 0.9, 'heal'), vs: { undead: 1.5 } },
  (a) => `A firebird stoops on a 3×3 area within 7 cells: ${D(a)} to everyone in it, ×1.5 against the undead.`);
sp('resurrection', 'Resurrection', 7, 'divine', 'heal', { cd: 6, range: 1, target: 'ally', revive: 1, field: true },
  'In battle: an ally who has fallen in this fight, lying next to you, gets back up at full health, at the back of the turn order. Outside battle: heals a companion\'s battle wound (Injured) and restores them to full health.');
sp('shining_burst', 'Shining Burst', 7, 'divine', 'spell', { cd: 2, range: 8, aoe: 2, target: 'cell', dtype: 'holy', ...roll(7, 0.9, 'heal'), vs: { undead: 1.5, demon: 1.5 }, status: [['blind', 0.4, 2]] },
  (a) => `A blast of light on a 5×5 area within 8 cells: ${D(a)} to every enemy in it (×1.5 against undead and demons) and a 40% chance to Blind.`);
sp('summon_angel_7', 'Summon Angel (7th Tier)', 7, 'divine', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'dominion_authority', n: 1, turns: 6 } },
  'Call a Dominion Authority onto a free cell within 3 cells. It fights for you for 6 turns.');
sp('summon_undead_7', 'Summon Undead (7th Tier)', 7, 'necro', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'death_knight', n: 1, turns: 7 } },
  'Raise a Death Knight on a free cell within 3 cells. It fights for you for 7 turns.');
sp('summon_monster_7', 'Summon Monster (7th Tier)', 7, 'arcane', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'troll', lvl: 36, n: 2, turns: 6 } },
  'Call two trolls onto free cells within 3 cells. They fight for you for 6 turns.');

// ------------------------------------------------------------------ 8th tier
sp('explosion', 'Explosion', 8, 'arcane', 'spell', { cd: 2, range: 9, aoe: 2, target: 'cell', dtype: 'fire', ...roll(8, 0.95), ground: ['fire', 2] },
  (a) => `A huge explosion on a 5×5 area within 9 cells: ${D(a)} to everyone in it, allies included.`);
sp('death', 'Death', 8, 'necro', 'spell', { cd: 3, range: 6, target: 'enemy', dtype: 'negative', ...roll(8, 0.8), slay: [0.35] },
  (a) => `Command one living enemy within 6 cells to die: ${D(a)}, and if they live through it, they may die anyway (instant death by levels: 10% on one of your own level, more for every level you have over them; not bosses, the undead or constructs).`);
sp('astral_smite', 'Astral Smite', 8, 'divine', 'spell', { cd: 2, range: 9, target: 'enemy', dtype: 'holy', ...roll(8, 1.6, 'heal'), sure: true },
  (a) => `A blow from the heavens on one enemy within 9 cells that never misses: ${D(a)}.`);
sp('crystal_monitor', 'Crystal Monitor', 8, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'scry' },
  'Outside battle: watch the land from above. You learn where every band of monsters within 200 paces is, and what it is.');
sp('summon_undead_8', 'Summon Undead (8th Tier)', 8, 'necro', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'skeletal_dragon', n: 1, turns: 7 } },
  'Raise a skeletal dragon on a free cell within 3 cells. It fights for you for 7 turns.');
sp('summon_angel_8', 'Summon Angel (8th Tier)', 8, 'divine', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'dominion_authority', lvl: 52, n: 1, turns: 7 } },
  'Call a mighty Dominion Authority onto a free cell within 3 cells. It fights for you for 7 turns.');
sp('summon_monster_8', 'Summon Monster (8th Tier)', 8, 'arcane', 'summon', { cd: 6, target: 'cell', range: 3, summon: { id: 'troll', lvl: 48, n: 3, turns: 6 } },
  'Call three great trolls onto free cells within 3 cells. They fight for you for 6 turns.');

// ------------------------------------------------------------------ 9th tier
sp('gate', 'Gate', 9, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, teleport: true, instant: true, gate: true },
  'Outside battle: open a portal to any place you have stood before and walk the whole party through at once. Even from abroad.');
sp('grasp_heart', 'Grasp Heart', 9, 'necro', 'spell', { cd: 3, range: 6, target: 'enemy', dtype: 'negative', ...roll(9, 1.1), status: [['stun', 1, 1]], slay: [0.5] },
  (a) => `Crush the heart of one enemy within 6 cells: ${D(a)}; a living one that survives may die anyway (instant death by levels: 15% on one of your own level, 50% on one 20 levels below you; not bosses), and is stunned for a turn if it lives.`);
sp('true_death', 'True Death', 9, 'necro', 'spell', { cd: 4, range: 6, target: 'enemy', dtype: 'negative', ...roll(9, 0.9), slay: [0.6] },
  (a) => `A death that cannot be undone, on one living enemy within 6 cells: ${D(a)}, then they may die (instant death by levels: 18% on one of your own level, more for every level you have over them; not bosses, the undead or constructs).`);
sp('vermilion_nova', 'Vermilion Nova', 9, 'arcane', 'spell', { cd: 2, range: 9, target: 'enemy', dtype: 'fire', ...roll(9, 1.5), status: [['burn', 0.8, 2, 25]] },
  (a) => `A column of crimson fire on one enemy within 9 cells: ${D(a)}, with an 80% chance to set them Burning.`);
sp('summon_undead_9', 'Summon Undead (9th Tier)', 9, 'necro', 'summon', { cd: 7, target: 'cell', range: 3, summon: { id: 'death_knight', lvl: 55, n: 2, turns: 7 } },
  'Raise two greater Death Knights on free cells within 3 cells. They fight for you for 7 turns.');
sp('summon_angel_9', 'Summon Angel (9th Tier)', 9, 'divine', 'summon', { cd: 7, target: 'cell', range: 3, summon: { id: 'dominion_authority', lvl: 58, n: 2, turns: 7 } },
  'Call two mighty Dominion Authorities onto free cells within 3 cells. They fight for you for 7 turns.');
sp('summon_monster_9', 'Summon Monster (9th Tier)', 9, 'arcane', 'summon', { cd: 7, target: 'cell', range: 3, summon: { id: 'ogre', lvl: 60, n: 3, turns: 6, name: 'Giant' } },
  'Call three giants onto free cells within 3 cells. They fight for you for 6 turns.');

// ------------------------------------------------------------------ 10th tier
sp('time_stop', 'Time Stop', 10, 'arcane', 'debuff', { uses: 1, target: 'self', aoe: 30, status: [['stun', 1, 1]], sure: true, irresistible: true },
  'Stop the world. Every enemy on the field loses its next turn (bosses may resist).');
sp('meteor_fall', 'Meteor Fall', 10, 'arcane', 'spell', { cd: 4, range: 10, aoe: 2, target: 'cell', dtype: 'fire', ...roll(10, 1), status: [['blind', 0.6, 1], ['stun', 0.3, 1]], ground: ['fire', 2] },
  (a) => `A shining meteor falls on a 5×5 area within 10 cells: ${D(a)} to everyone in it, allies included; its light blinds and its impact may stun.`);
sp('armageddon_evil', 'Armageddon - Evil', 10, 'necro', 'summon', { uses: 1, target: 'cell', range: 3, summon: { id: 'shadow_demon', lvl: 60, n: 4, turns: 6, name: 'Demon of Armageddon' } },
  'Once a battle: four demons climb out of the ground within 3 cells and fight for you for 6 turns.');
sp('armageddon_good', 'Armageddon - Good', 10, 'divine', 'summon', { uses: 1, target: 'cell', range: 3, summon: { id: 'dominion_authority', lvl: 60, n: 4, turns: 6, name: 'Angel of Armageddon' } },
  'Once a battle: four angels come down within 3 cells and fight for you for 6 turns.');
sp('body_of_effulgent_beryl', 'Body of Effulgent Beryl', 10, 'arcane', 'buff', { cd: 6, target: 'self', selfStatus: [['ward_slash', 1, 4], ['ward_pierce', 1, 4], ['def_up', 1, 4, 0.3]] },
  'Your body turns to shining crystal for 4 turns: half damage from slashing and piercing blows, and +30% defence.');
sp('control_amnesia', 'Control Amnesia', 10, 'arcane', 'debuff', { cd: 5, range: 5, target: 'enemy', dispel: true, status: [['stun', 0.8, 1]] },
  'Reach into one enemy\'s memory (within 5 cells): they forget every spell and blessing on them, and have an 80% chance to forget what they were doing (stunned a turn).');
sp('create_fortress', 'Create Fortress', 10, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'fortress' },
  'Outside battle: a tower rises around the party for the night. Everyone sleeps safe and wakes fully restored; eight hours pass.');
sp('implosion', 'Implosion', 10, 'arcane', 'spell', { cd: 3, range: 8, target: 'enemy', dtype: 'arcane', ...roll(10, 1.6) },
  (a) => `Crush one enemy within 8 cells from the inside: ${D(a)}.`);
sp('ultimate_disturb', 'Ultimate Disturb', 10, 'arcane', 'debuff', { cd: 5, target: 'self', aoe: 4, dispel: true, status: [['silence', 0.6, 2]] },
  'Tear apart the magic around you: every enemy within 4 cells loses its spells and blessings and has a 60% chance to be Silenced for 2 turns.');
sp('uriel', 'Uriel', 10, 'divine', 'spell', { cd: 3, range: 10, aoe: 1, target: 'cell', dtype: 'holy', ...roll(10, 1.1, 'heal'), vs: { undead: 1.5, demon: 1.5 } },
  (a) => `A spear of holy fire from the heavens on a 3×3 area within 10 cells: ${D(a)} to every enemy in it, ×1.5 against undead and demons.`);
sp('stream_of_lava', 'Stream of Lava', 10, 'nature', 'spell', { cd: 3, range: 10, line: 10, target: 'cell', dtype: 'fire', ...roll(10, 0.9), ground: ['fire', 4] },
  (a) => `A river of lava pours down a 10-cell line: ${D(a)} to everyone on it, and it keeps burning there for 4 turns.`);
sp('summon_undead_10', 'Summon Undead (10th Tier)', 10, 'necro', 'summon', { cd: 8, target: 'cell', range: 3, summon: { id: 'skeletal_dragon', lvl: 70, n: 2, turns: 8 } },
  'Raise two great skeletal dragons on free cells within 3 cells. They fight for you for 8 turns.');
sp('summon_angel_10', 'Summon Angel (10th Tier)', 10, 'divine', 'summon', { cd: 8, target: 'cell', range: 3, summon: { id: 'cherubim_gatekeeper', lvl: 74, n: 1, turns: 8 } },
  'Call a Cherubim Gate Keeper onto a free cell within 3 cells. It fights for you for 8 turns.');
sp('summon_monster_10', 'Summon Monster (10th Tier)', 10, 'arcane', 'summon', { cd: 8, target: 'cell', range: 3, summon: { id: 'ogre', lvl: 75, n: 4, turns: 6, name: 'Giant' } },
  'Call four great giants onto free cells within 3 cells. They fight for you for 6 turns.');
// named in the story without a tier: put where their power fits
sp('perfect_warrior', 'Perfect Warrior', 10, 'arcane', 'buff', { uses: 1, target: 'self', selfStatus: [['atk_up', 1, 99, 0.6], ['def_up', 1, 99, 0.4], ['acc_up', 1, 99, 20], ['silence', 1, 99]] },
  'Trade your magic for a warrior\'s body for the rest of the battle: +60% damage, +40% defence and +20 accuracy, but you cannot cast. (The story gives no tier; this game puts it here.)');
sp('greater_full_potential', 'Greater Full Potential', 9, 'arcane', 'buff', { cd: 5, range: 5, target: 'ally', status: [['atk_up', 1, 4, 0.25], ['def_up', 1, 4, 0.25], ['acc_up', 1, 4, 15], ['eva_up', 1, 4, 10]] },
  'Draw out everything an ally within 5 cells has in them for 4 turns: +25% damage and defence, +15 accuracy, +10 evasion. (Tier not given in the story.)');
sp('greater_hardening', 'Greater Hardening', 8, 'arcane', 'buff', { cd: 4, range: 5, target: 'ally', status: [['def_up', 1, 4, 0.5]] },
  'Harden an ally within 5 cells: +50% defence for 4 turns. (Tier not given in the story.)');
sp('freedom', 'Freedom', 8, 'divine', 'buff', { cd: 3, range: 5, target: 'ally', cleanse: ['root', 'slow', 'stun', 'sleep', 'charm', 'frozen'], status: [['mindward', 1, 2]] },
  'Free an ally within 5 cells from anything holding them: ends Rooted, Slowed, Stunned, Asleep, Charmed and Frozen, and guards their mind for 2 turns. (Tier not given in the story.)');
sp('perfect_unknowable', 'Perfect Unknowable', 9, 'arcane', 'buff', { cd: 6, target: 'self', selfStatus: [['hidden', 1, 4]], field: true, fieldFx: 'unknowable' },
  'Become impossible to perceive: Hidden for 4 turns in battle; outside battle, nothing notices you for ten minutes. (Tier not given in the story.)');
sp('explode_mine', 'Explode Mine', 6, 'arcane', 'spell', { cd: 3, range: 6, aoe: 1, target: 'cell', dtype: 'fire', ...roll(6, 0.8), ground: ['fire', 1] },
  (a) => `A trap of fire hidden in the ground goes off on a 3×3 area within 6 cells: ${D(a)} to everyone in it. (Tier not given in the story.)`);
sp('clairvoyance', 'Clairvoyance', 4, 'arcane', 'utility', { target: 'self', field: true, fieldOnly: true, fieldFx: 'scry_near' },
  'Outside battle: see far away. You learn where every band of monsters within 100 paces is. (Tier not given in the story.)');

// ------------------------------------------------------------------ super-tier: total level 70, no MP, once a battle
const SUPER = { superTier: true, uses: 1 };
// Drawing one out takes until the caster's next turn; losing this share of their full HP before then breaks it (rpg/supercast.js)
export const SUPER_BREAK = 0.4;
sp('creation', 'Creation', 11, 'nature', 'debuff', { ...SUPER, target: 'self', aoe: 30, status: [['slow', 1, 3], ['frozen', 0.4, 1]], sure: true },
  'Remake the land itself: the whole field freezes over. Every enemy is Slowed for 3 turns and may be frozen solid for one.');
sp('fallen_down', 'Fallen Down', 11, 'arcane', 'spell', { ...SUPER, range: 12, aoe: 2, target: 'cell', dtype: 'holy', ...roll(11, 1.4), vs: { undead: 1.5 } },
  (a) => `A pillar of blue light burns a 5×5 area within 12 cells to nothing: ${D(a)} to everyone in it, allies included, ×1.5 against the undead.`);
sp('pantheon', 'Pantheon', 11, 'divine', 'summon', { ...SUPER, target: 'cell', range: 4, summon: { id: 'cherubim_gatekeeper', n: 6, turns: 6 } },
  'Call six Cherubim Gate Keepers onto free cells within 4 cells. They fight for you for 6 turns.');
sp('ia_shub_niggurath', 'Iä Shub-Niggurath', 11, 'necro', 'spell', { ...SUPER, target: 'self', aoe: 30, dtype: 'negative', ...roll(11, 0.5), slay: [0.6], summonAfter: { id: 'dark_young', n: 2, turns: 6 } },
  (a) => `A dark sacrifice: ${D(a)} to every living enemy on the field, each of whom may die outright (instant death by levels: 18% on one of your own level, more for every level you have over them; not bosses), and two Dark Young rise to fight for you for 6 turns.`);
sp('wish_upon_a_star', 'Wish Upon a Star', 11, 'arcane', 'buff', { ...SUPER, target: 'self', wish: true, xpCost: 0.5 },
  'A wish, paid for in experience (half of what your next level needs): everyone on your side is healed in full and every debuff lifted.');
sp('dark_dream', 'Dark Dream', 11, 'arcane', 'debuff', { ...SUPER, target: 'self', aoe: 30, status: [['sleep', 1, 3]], sure: true },
  'Every enemy on the field falls into a dark sleep for 3 turns (bosses may resist).');
sp('end_of_earth', 'End of Earth', 11, 'nature', 'spell', { ...SUPER, target: 'self', aoe: 30, dtype: 'blunt', ...roll(11, 0.8), status: [['stun', 0.5, 1]] },
  (a) => `The ground breaks apart: ${D(a)} to every enemy on the field, with a 50% chance to stun.`);
sp('judgement_of_osiris', 'Judgement of Osiris', 11, 'divine', 'spell', { ...SUPER, range: 12, target: 'enemy', dtype: 'holy', ...roll(11, 1.8), vs: { undead: 2, demon: 2 }, sure: true },
  (a) => `Weigh one enemy within 12 cells: ${D(a)}, doubled against the undead and demons. It never misses.`);
sp('pandemonium', 'Pandemonium', 11, 'necro', 'summon', { ...SUPER, target: 'cell', range: 4, summon: { id: 'shadow_demon', lvl: 70, n: 5, turns: 6, name: 'Demon of Pandemonium' } },
  'Throw open the gates of hell: five demons come onto free cells within 4 cells and fight for you for 6 turns.');
sp('sword_of_damocles', 'Sword of Damocles', 11, 'arcane', 'spell', { ...SUPER, range: 12, target: 'enemy', dtype: 'slash', ...roll(11, 2.2), sure: true },
  (a) => `A great blade falls on one enemy within 12 cells: ${D(a)}. It never misses.`);
sp('wind_of_corruption', 'Wind of Corruption', 11, 'necro', 'spell', { ...SUPER, target: 'self', aoe: 30, dtype: 'negative', ...roll(11, 0.7), status: [['poison', 0.8, 4, 30], ['def_down', 0.8, 3, 0.3]] },
  (a) => `A rotting wind over the whole field: ${D(a)} to every enemy, an 80% chance each to be Poisoned and to lose 30% defence.`);
sp('malevolent_locust', 'Book of Revelations: Malevolent Locust', 11, 'necro', 'spell', { ...SUPER, target: 'self', aoe: 30, dtype: 'pierce', ...roll(11, 0.6), status: [['bleed', 0.8, 3, 25], ['blind', 0.5, 2]] },
  (a) => `A plague of locusts covers the field: ${D(a)} to every enemy, an 80% chance each to Bleed and a 50% chance to be Blinded.`);

// ------------------------------------------------------------------ metamagic: shape your next spell
const META = (id, name, tier, o, text) => sp(id, name, tier, 'arcane', 'buff', { target: 'self', cd: 2, meta: true, quick: true, ...o }, text);
META('maximize_magic', 'Maximize Magic', 1, { selfStatus: [['empower', 1, 1, 0.5]] }, 'Metamagic, part of the casting (you still act): your spells this turn and next are maximised, +50% power.');
META('widen_magic', 'Widen Magic', 2, { selfStatus: [['widen', 1, 2]] }, 'Metamagic, part of the casting (you still act): your next spell covers 1 more cell in every direction; a single-target spell also catches those next to its target.');
META('penetrate_magic', 'Penetrate Magic', 3, { selfStatus: [['penetrate', 1, 2]] }, 'Metamagic, part of the casting (you still act): your next spell goes through any immunity to spells, and its effects are much harder to resist.');
META('silent_magic', 'Silent Magic', 1, { selfStatus: [['silentcast', 1, 3]] }, 'Metamagic, part of the casting (you still act): your next spell is cast without a sound or a gesture, so casting it does not give you away if you are hidden.');
META('twin_magic', 'Twin Magic', 5, { cd: 4, selfStatus: [['twin', 1, 2]] }, 'Metamagic, part of the casting (you still act): your next attack spell is cast twice at once, on the same place.');
META('triplet_maximize_magic', 'Triplet Maximize Magic', 9, { cd: 6, selfStatus: [['triplet', 1, 2], ['empower', 1, 1, 0.5]] }, 'Metamagic, part of the casting (you still act): your next attack spell is cast three times at once, each maximised (+50% power).');

// ------------------------------------------------------------------ martial arts from the story
export const CANON_MARTIAL = {};
const ma = (id, name, o, desc) => { CANON_MARTIAL[id] = { name: `Martial Art: ${name}`, school: 'martial', canon: true, ...o, desc }; };
ma('heavy_fortress', 'Heavy Fortress', { kind: 'buff', sp: 10, cd: 4, target: 'self', selfStatus: [['fortress', 1, 2]], requires: { melee: true } },
  'The greater Fortress. For 2 turns every blow on you is deflected into half damage. Needs a melee weapon.');
ma('greater_ability_boost', 'Greater Ability Boost', { kind: 'buff', sp: 14, cd: 5, target: 'self', selfStatus: [['atk_up', 1, 3, 0.3], ['def_up', 1, 3, 0.2], ['acc_up', 1, 3, 10]] },
  'The greater Ability Boost: +30% damage, +20% defence and +10 accuracy for 3 turns.');
ma('instant_counter', 'Instant Counter', { kind: 'buff', sp: 8, cd: 3, target: 'self', selfStatus: [['guard', 1, 2], ['eva_up', 1, 2, 10]], requires: { melee: true } },
  'Snap back into your stance however you are thrown: for 2 turns you are on guard (likely to counter blows) with +10 evasion. Needs a melee weapon.');
ma('possibility_sense', 'Possibility Sense', { kind: 'buff', sp: 6, cd: 4, target: 'self', selfStatus: [['acc_up', 1, 3, 15], ['eva_up', 1, 3, 5]] },
  'Feel out how the fight could go: +15 accuracy and +5 evasion for 3 turns.');
ma('mental_enhancement', 'Mental Enhancement', { kind: 'buff', sp: 6, cd: 4, target: 'self', cleanse: ['fear', 'charm'], selfStatus: [['mindward', 1, 3]] },
  'Sharpen your mind: shrugs off Fear and Charm, and none can take hold of you for 3 turns.');
ma('reinforce_hide', 'Reinforce Hide', { kind: 'buff', sp: 8, cd: 4, target: 'self', selfStatus: [['def_up', 1, 3, 0.3]] },
  'Harden your skin: +30% defence for 3 turns.');
ma('iron_skin', 'Iron Skin', { kind: 'buff', sp: 8, cd: 4, target: 'self', selfStatus: [['atk_up', 1, 3, 0.2], ['def_up', 1, 3, 0.1]] },
  'Iron in the skin and in the fist: +20% damage and +10% defence for 3 turns.');
ma('divine_skill_single_flash', 'Divine Skill Single Flash', { kind: 'melee', sp: 10, cd: 3, range: 1, target: 'enemy', power: 1.5, dtype: 'weapon', status: [['blind', 0.5, 1]], requires: { melee: true } },
  'A single cut so fast it shows as a flash of light: 150% damage to an adjacent enemy, with a 50% chance to dazzle (Blind) them. Needs a melee weapon.');
ma('instantaneous_flash', 'Instantaneous Flash', { kind: 'melee', sp: 12, cd: 3, range: 1, target: 'enemy', power: 1.7, dtype: 'weapon', critBonus: 25, requires: { melee: true } },
  'Brain Unglaus\'s own art, a draw faster than the eye: 170% damage to an adjacent enemy, +25% critical chance. Needs a melee weapon.');
ma('slash', 'Slash', { kind: 'melee', sp: 5, cd: 1, range: 1, target: 'enemy', power: 1.25, dtype: 'weapon', requires: { melee: true } },
  'A cut with everything behind it: 125% damage to an adjacent enemy. Needs a melee weapon.');
ma('greater_evasion', 'Greater Evasion', { kind: 'buff', sp: 8, cd: 4, target: 'self', selfStatus: [['eva_up', 1, 3, 25]] },
  'The greater Evasion: +25 evasion for 3 turns.');
ma('nail_clipper', 'Nail Clipper', { kind: 'melee', sp: 16, cd: 4, range: 1, target: 'enemy', power: 2.1, dtype: 'weapon', critBonus: 40, requires: { melee: true } },
  'Brain Unglaus\'s answer to every opponent: Field to feel every movement inside his reach, and Instantaneous Flash at the one place it must land. 210% damage to an adjacent enemy, +40% critical chance. Needs a melee weapon.');
ma('stride_of_wind', 'Stride of Wind', { kind: 'buff', sp: 6, cd: 3, target: 'self', selfStatus: [['haste', 1, 1], ['eva_up', 1, 1, 10]] },
  'One of Clementine\'s arts: a burst of speed. Hasted (turns come sooner, one more move) and +10 evasion until your next turn ends.');

// ------------------------------------------------------------------ creatures the summons call (generic kinds, existing models)
export const CANON_SUMMONS = {
  principality_observation: { name: 'Principality Observation', lvl: 22, model: 'angel', look: { scale: 1.3 }, tags: ['angel', 'summon'], hp: 1.2, atk: 0.9, def: 1.3, mag: 1.1, move: 4,
    abilities: ['attack', 'holy_light', 'protection'], loot: [], coin: [0, 0], dtype: 'holy', resist: { holy: 0.25, negative: 1.5 }, immune: ['fear', 'sleep', 'charm'], flying: true },
  cherubim_gatekeeper: { name: 'Cherubim Gate Keeper', lvl: 80, model: 'angel', look: { scale: 2 }, tags: ['angel', 'summon'], hp: 1.6, atk: 1.3, def: 1.5, mag: 1.3, move: 5,
    abilities: ['attack', 'holy_light', 'holy_smite', 'guard'], loot: [], coin: [0, 0], dtype: 'holy', resist: { holy: 0.1, fire: 0.5, negative: 1.5 }, immune: ['fear', 'sleep', 'charm'], flying: true },
  dark_young: { name: 'Dark Young', lvl: 90, model: 'horror', look: { scale: 0.7 }, tags: ['demon', 'summon'], hp: 2.5, atk: 2, def: 2, move: 5,
    abilities: ['tail_lash', 'fear_aura'], loot: [], coin: [0, 0], dtype: 'blunt' },
};
