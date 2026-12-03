// What a class becomes in the hands of each race.
//
// Two layers:
//  1. Energy. Divine and nature magic runs on life energy. An undead caster cannot channel it, so
//     their god (or the rot in the earth) answers with negative energy instead: their healing mends
//     the undead and withers the living, Holy Smite becomes Unholy Smite, Consecrate becomes
//     Desecrate, Turn Undead becomes Rebuke Life. A demon's prayers are answered by the pit: holy
//     fire becomes hellfire. (The spells are swapped in character.knownAbilities.)
//  2. A racial class feature for every class family: a passive with real numbers (and sometimes a
//     battle trait) that a member of that race picks up with their first level in any class of
//     the family. Advanced classes share their family's feature.
// Pure data: abilities.js turns RACE_CLASS into passive abilities, character.js grants them.

export const FAMILY = {
  fighter: 'martial', warrior: 'martial', knight: 'martial', dark_knight: 'martial', berserker: 'martial', swordmaster: 'martial', sword_saint: 'martial',
  ranger: 'hunter',
  thief: 'shadow', assassin: 'shadow', ninja: 'shadow',
  cleric: 'divine', priest: 'divine', paladin: 'divine',
  mage: 'arcane', necromancer: 'arcane', summoner: 'arcane', spellblade: 'arcane', archmage: 'arcane', eclipse: 'arcane',
  druid: 'nature', beast_tamer: 'nature',
  monk: 'monk',
};
export const FAMILY_NAME = { martial: 'Warriors', hunter: 'Rangers', shadow: 'Rogues', divine: 'Priests', arcane: 'Arcane casters', nature: 'Druids', monk: 'Monks' };

// Which spells change for each kind of energy.
export const RACE_ENERGY = { vampire: 'death', skeleton: 'death', zombie: 'death', demon: 'infernal' };
export const ENERGY = {
  death: {
    name: 'Negative energy',
    text: 'Undead cannot channel life. Your divine and nature magic is negative energy: your healing mends the undead (you included) and withers the living, and the holy spells turn dark.',
    swap: {
      light_healing: 'dark_mending', middle_cure: 'dark_cure', mass_cure: 'mass_dark_cure', heal: 'dark_heal', cure_toxin: 'purge',
      regrowth: 'rot_mend', holy_smite: 'unholy_smite', consecrate: 'desecrate', turn_undead: 'rebuke_life', summon_angel: 'summon_wraith', smite_evil: 'grave_smite',
    },
  },
  infernal: {
    name: 'Infernal power',
    text: 'Holy power burns you, so the pit answers your prayers instead: hellfire where others call down holy light, and defiled ground that mends your kind.',
    swap: { holy_smite: 'hellfire_smite', consecrate: 'desecrate', turn_undead: 'hellfire_burst', summon_angel: 'summon_hellfire', smite_evil: 'infernal_smite' },
  },
};

// mods use the passive keys of character.derived(); traits are battle traits (rpg/traits.js);
// when is a PASSIVE_WHEN condition.
export const RACE_CLASS = {
  human: {
    martial: { name: 'Kingdom Drill', flavour: 'Drilled like the Kingdom\'s and the Empire\'s soldiers: steady hands and a shield-wall habit.', mods: { acc: 5, def: 1 } },
    hunter: { name: 'Frontier Scout', flavour: 'Years of guarding caravans on the E-Rantel road.', mods: { when: 'ranged', acc: 4, crit: 4 } },
    shadow: { name: 'City Rat', flavour: 'Schooled in the back streets the Eight Fingers run.', mods: { crit: 5, eva: 3 } },
    divine: { name: 'Faith of the Four', flavour: 'The temples of the Four Great Gods are human temples, and their blessing comes easiest to human hands.', mods: { healPct: 0.15 } },
    arcane: { name: 'Academy Schooling', flavour: 'Taught the way the Imperial Magic Academy teaches: method over talent.', mods: { mpPct: 0.15 } },
    nature: { name: 'Hedge Druid', flavour: 'Village lore: herbs, weather and which mushrooms kill.', mods: { natkPct: 0.1, mdef: 1 } },
    monk: { name: 'Temple Discipline', flavour: 'Morning drills in a temple yard harden body and mind alike.', mods: { fort: 3, mdef: 2 } },
  },
  elf: {
    martial: { name: 'Blade Dance', flavour: 'Elven swordplay is footwork first.', mods: { when: 'sword', eva: 6, crit: 3 } },
    hunter: { name: 'Elven Archery', flavour: 'An elf\'s bow reaches further than a human\'s eye.', mods: { when: 'ranged', acc: 6, range: 1 } },
    shadow: { name: 'Light Step', flavour: 'You leave no prints and make no sound.', mods: { eva: 6, crit: 2 } },
    divine: { name: 'Moon Rites', flavour: 'Old forest worship that steadies the mind.', mods: { mdef: 3, healPct: 0.1 } },
    arcane: { name: 'Old Blood', flavour: 'Magic runs thick in elven lines.', mods: { matkPct: 0.1, mpPct: 0.05 } },
    nature: { name: 'Forest Kin', flavour: 'The trees know you.', mods: { natkPct: 0.1, eva: 3 } },
    monk: { name: 'Wind Step', flavour: 'Long elven legs and long practice.', mods: { move: 1 } },
  },
  dark_elf: {
    martial: { name: 'Whip and Blade', flavour: 'Dark elf warriors keep foes at a distance and punish whoever closes.', mods: { eva: 4, counter: 0.1 } },
    hunter: { name: 'Dusk Hunter', flavour: 'Eyes made for the dark under the canopy.', mods: { when: 'ranged', acc: 5, crit: 4 } },
    shadow: { name: 'Dusk Stalker', flavour: 'Shadows are home.', mods: { eva: 4, crit: 5 } },
    divine: { name: 'Grove Spirits', flavour: 'The spirits of the deep wood answer your prayers with slow, green healing.', mods: { healPct: 0.1, regen: 0.02 } },
    arcane: { name: 'Shadow Weave', flavour: 'Spells woven in the dark are hard to see coming and hard to break.', mods: { matkPct: 0.05, mdef: 3 } },
    nature: { name: 'Beast Caller', flavour: 'Like Aura and Mare, you speak to what lives in the forest.', mods: { natkPct: 0.15, hpPct: 0.05 } },
    monk: { name: 'Silent Feet', flavour: 'You move like the forest floor is part of you.', mods: { eva: 6 } },
  },
  dwarf: {
    martial: { name: 'Mountain Stubbornness', flavour: 'A dwarf plants their feet and does not move. Ending your turn on guard is second nature.', mods: { def: 2, fort: 4, traits: ['guardstance'] } },
    hunter: { name: 'Tunnel Scout', flavour: 'Hunting in the deep roads means fighting close and armoured.', mods: { acc: 4, def: 1 } },
    shadow: { name: 'Deep Delver', flavour: 'You crack vaults and survive the traps on them.', mods: { fort: 3, crit: 4 } },
    divine: { name: 'Rune-Priest', flavour: 'Dwarven priests fight behind a shield carved with runes: they block like a fighter.', mods: { mdef: 3, def: 1, traits: ['block'] } },
    arcane: { name: 'Runesmith', flavour: 'Spells cut into your armour as runes: armour you are not trained for spoils your casting half as often.', mods: { castFailPct: -0.5, mdef: 2 } },
    nature: { name: 'Stone-Speaker', flavour: 'Your nature is the mountain\'s: stone skin and stone patience.', mods: { def: 2, natkPct: 0.05 } },
    monk: { name: 'Iron Skin', flavour: 'Dwarven bodies take a beating.', mods: { def: 2, fort: 2 } },
  },
  goblin: {
    martial: { name: 'Dirty Fighter', flavour: 'Stab, duck, run. You never give a free strike when you back off.', mods: { crit: 5, eva: 3, traits: ['slippery'] } },
    hunter: { name: 'Sniper from Cover', flavour: 'Goblin archers shoot from the bushes: you start every fight hidden.', mods: { when: 'ranged', crit: 6, traits: ['ambush'] } },
    shadow: { name: 'Underfoot', flavour: 'Too small to hit, too quick to catch.', mods: { eva: 4, crit: 6 } },
    divine: { name: 'Goblin Shaman', flavour: 'Tribal spirits are generous with power, stingy with healing.', mods: { mpPct: 0.1, healPct: 0.05 } },
    arcane: { name: 'Hedge Hexer', flavour: 'Crude magic cast from behind bigger allies.', mods: { matkPct: 0.05, eva: 3 } },
    nature: { name: 'Wolf Rider', flavour: 'Goblin druids grow up among the tribe\'s wolves.', mods: { natkPct: 0.05, eva: 3 } },
    monk: { name: 'Scrapper', flavour: 'All elbows and knees.', mods: { eva: 5, crit: 3 } },
  },
  orc: {
    martial: { name: 'Blood Rage', flavour: 'The longer the fight goes on, the angrier you get.', mods: { atkPct: 0.05, traits: ['fury'] } },
    hunter: { name: 'Heavy Draw', flavour: 'Orc bows need orc arms.', mods: { when: 'ranged', atkFlat: 2 } },
    shadow: { name: 'Strangler', flavour: 'Quiet work, done with strength.', mods: { atkFlat: 1, crit: 3 } },
    divine: { name: 'War-Chanter', flavour: 'Orc priests bless the blade before the wound.', mods: { hpPct: 0.1, atkPct: 0.05 } },
    arcane: { name: 'Blood Magic', flavour: 'You fuel your spells with rage: Fury builds with every blow, and spells feel it too.', mods: { hpPct: 0.1, traits: ['fury'] } },
    nature: { name: 'Beast-Blooded', flavour: 'Something of the boar in you.', mods: { hpPct: 0.1, regen: 0.01 } },
    monk: { name: 'Iron Fists', flavour: 'Orc knuckles are a weapon already.', mods: { when: 'unarmed', atkFlat: 2 } },
  },
  lizardman: {
    martial: { name: 'Tail Sweep', flavour: 'Your tail answers anyone who closes in.', mods: { counter: 0.15, def: 1 } },
    hunter: { name: 'Marsh Hunter', flavour: 'Spear-fishing teaches patience and a sure aim.', mods: { acc: 4, eva: 3 } },
    shadow: { name: 'Reed Stalker', flavour: 'You wait in the reeds as long as it takes.', mods: { eva: 5, crit: 3 } },
    divine: { name: 'Ancestor Priest', flavour: 'Like Crusch, you call on the tribe\'s ancestors.', mods: { healPct: 0.1, hpPct: 0.05 } },
    arcane: { name: 'Cold Mind', flavour: 'Lizardman magic is rare and very calm.', mods: { mdef: 2, matkPct: 0.05 } },
    nature: { name: 'Lake Druid', flavour: 'The great lake\'s druids are the tribes\' memory.', mods: { natkPct: 0.1, regen: 0.01 } },
    monk: { name: 'Tail and Claw', flavour: 'Four limbs and a tail make five weapons.', mods: { counter: 0.1, atkFlat: 1 } },
  },
  vampire: {
    martial: { name: 'Blood Fury', flavour: 'Every wound you deal feeds you.', mods: { drain: 0.05, atkPct: 0.05 } },
    hunter: { name: 'Night Eyes', flavour: 'You see the pulse in the dark.', mods: { when: 'ranged', crit: 5, acc: 3 } },
    shadow: { name: 'Predator', flavour: 'You hunt as your kind always has.', mods: { crit: 6, drain: 0.05 } },
    divine: { name: 'Blood Priest', flavour: 'You serve a god of death with blood: the negative energy you channel comes thick, and every blow you land feeds you.', mods: { healPct: 0.1, drain: 0.05 } },
    arcane: { name: 'Blood Sorcery', flavour: 'The old sorcery of the vampire courts, older than the Kingdom.', mods: { matkPct: 0.1 } },
    nature: { name: 'Lord of the Night', flavour: 'Wolves and bats answer you: your summoned beasts stay longer.', mods: { natkPct: 0.05, traits: ['wild'] } },
    monk: { name: 'Unliving Grace', flavour: 'Undead speed and a predator\'s balance.', mods: { eva: 5, drain: 0.03 } },
  },
  skeleton: {
    martial: { name: 'Bone Phalanx', flavour: 'The skeleton soldiers of old fought behind shields: you block like them.', mods: { when: 'shield', def: 2, traits: ['block'] } },
    hunter: { name: 'Hollow Archer', flavour: 'No breath to steady, no heartbeat to spoil the shot.', mods: { when: 'ranged', acc: 6 } },
    shadow: { name: 'Silent Bones', flavour: 'No breath, no smell, no heartbeat.', mods: { crit: 4, eva: 3 } },
    divine: { name: 'Death Priest', flavour: 'A servant of the god of death, deep in negative energy.', mods: { healPct: 0.1, mdef: 2 } },
    arcane: { name: 'Death Magic', flavour: 'Necromancy comes naturally to the dead: your negative-energy spells hit harder.', mods: { dmgType: { negative: 0.15 }, mpPct: 0.05 } },
    nature: { name: 'Grave Druid', flavour: 'The nature you serve is the graveyard\'s: moss, roots and bones.', mods: { natkPct: 0.05, fort: 3 } },
    monk: { name: 'Rattling Strikes', flavour: 'Fists of bare bone.', mods: { crit: 4, fort: 2 } },
  },
  zombie: {
    martial: { name: 'Unfeeling', flavour: 'You do not notice wounds that would drop a living soldier.', mods: { hpPct: 0.1, fort: 4 } },
    hunter: { name: 'Dead Aim', flavour: 'Slow, but you never flinch: poison, pain and fear do not spoil a dead hand.', mods: { acc: 4, fort: 4 } },
    shadow: { name: 'Playing Dead', flavour: 'Nobody checks the corpse twice.', mods: { crit: 4, hpPct: 0.05 } },
    divine: { name: 'Rot Priest', flavour: 'Your god is decay, and decay is patient.', mods: { hpPct: 0.05, healPct: 0.1 } },
    arcane: { name: 'Rotting Mind', flavour: 'A slow, hard mind that holds a spell like a grip.', mods: { hpPct: 0.1, mdef: 2 } },
    nature: { name: 'Blight Druid', flavour: 'Mould, fungus and rot are nature too, and none of it can sicken you.', mods: { natkPct: 0.1, fort: 3 } },
    monk: { name: 'Iron Grip', flavour: 'Dead hands do not let go.', mods: { when: 'unarmed', atkFlat: 2, fort: 2 } },
  },
  demon: {
    martial: { name: 'Infernal Blade', flavour: 'Your weapon runs hot and you shrug off flame.', mods: { atkPct: 0.05, resist: { fire: 0.85 } } },
    hunter: { name: 'Brimstone Arrows', flavour: 'Shafts that smoke as they fly.', mods: { when: 'ranged', crit: 4, atkFlat: 1 } },
    shadow: { name: 'Tempter', flavour: 'A smile, a lie, a knife; and a will no charm of theirs can turn.', mods: { crit: 5, mdef: 3 } },
    divine: { name: 'Profane Priest', flavour: 'You pray to the pit, and it answers with fire.', mods: { healPct: 0.1, dmgType: { fire: 0.1 } } },
    arcane: { name: 'Hellfire', flavour: 'Fire is your native element: your fire spells burn hotter.', mods: { dmgType: { fire: 0.15 } } },
    nature: { name: 'Brimstone Druid', flavour: 'Your wilderness is ash and sulphur.', mods: { dmgType: { fire: 0.1 }, natkPct: 0.05 } },
    monk: { name: 'Infernal Ki', flavour: 'Your blows smoulder.', mods: { atkFlat: 1, resist: { fire: 0.85 } } },
  },
  angel: {
    martial: { name: 'Heaven\'s Soldier', flavour: 'Your weapon carries a sliver of heaven: weapon hits on the undead and demons strike harder.', mods: { bane: { undead: 0.15, demon: 0.15 }, mdef: 2 } },
    hunter: { name: 'Sky Archer', flavour: 'You shoot from the air.', mods: { when: 'ranged', range: 1, acc: 3 } },
    shadow: { name: 'Fallen Feather', flavour: 'An angel who learned to hide.', mods: { eva: 5 } },
    divine: { name: 'Choir Voice', flavour: 'Holy power is what you are made of.', mods: { healPct: 0.2, dmgType: { holy: 0.1 } } },
    arcane: { name: 'Starlight', flavour: 'Your arcane spells shine with a little of heaven.', mods: { mdef: 3, matkPct: 0.05 } },
    nature: { name: 'Dawn Druid', flavour: 'You tend what grows in the light.', mods: { healPct: 0.1, natkPct: 0.05 } },
    monk: { name: 'Wingbeat', flavour: 'Wings for balance and a buffet of air.', mods: { eva: 4, crit: 2 } },
  },
  insectoid: {
    martial: { name: 'Four-Armed Fighter', flavour: 'Like Cocytus: four arms to strike back and to swat arrows out of the air.', mods: { counter: 0.15, acc: 3, traits: ['deflect'] } },
    hunter: { name: 'Compound Eyes', flavour: 'A thousand facets: one on the target, the rest on whatever is coming at you.', mods: { when: 'ranged', acc: 5, eva: 3 } },
    shadow: { name: 'Mandible Ambush', flavour: 'Patient as a mantis.', mods: { crit: 5, def: 1 } },
    divine: { name: 'Hive Priest', flavour: 'The hive\'s faith armours the faithful.', mods: { healPct: 0.05, def: 1, fort: 2 } },
    arcane: { name: 'Hive Mind', flavour: 'A mind that thinks in many directions at once.', mods: { mdef: 3, mpPct: 0.05 } },
    nature: { name: 'Swarm Caller', flavour: 'Every insect in the field is kin.', mods: { natkPct: 0.1 } },
    monk: { name: 'Many Limbs', flavour: 'More limbs than an opponent can watch.', mods: { counter: 0.15 } },
  },
  doppelganger: {
    martial: { name: 'Borrowed Form', flavour: 'You fight with a dozen soldiers\' habits.', mods: { acc: 3, eva: 3, def: 1 } },
    hunter: { name: 'Borrowed Eyes', flavour: 'A hawk\'s eyes, worn for the day.', mods: { acc: 4, crit: 3 } },
    shadow: { name: 'Thousand Faces', flavour: 'Who would suspect that face?', mods: { eva: 4, crit: 4 } },
    divine: { name: 'Mimic Faith', flavour: 'You pray in a borrowed voice, and it works anyway.', mods: { mdef: 2, healPct: 0.1 } },
    arcane: { name: 'Copied Spells', flavour: 'Like Pandora\'s Actor, you remember how others cast.', mods: { mpPct: 0.1, matkPct: 0.05 } },
    nature: { name: 'Shifting Shape', flavour: 'Bark, fur, feathers: whatever suits.', mods: { eva: 3, natkPct: 0.05 } },
    monk: { name: 'Fluid Body', flavour: 'Bones where you want them.', mods: { eva: 5, fort: 2 } },
  },
  automaton: {
    martial: { name: 'Steel Frame', flavour: 'Built to stand in a line.', mods: { def: 2, fort: 3 } },
    hunter: { name: 'Targeting Lens', flavour: 'Like CZ2128 Delta: a gunner\'s eye.', mods: { when: 'ranged', acc: 8 } },
    shadow: { name: 'Silent Gears', flavour: 'Oiled joints and perfect timing.', mods: { crit: 5, acc: 3 } },
    divine: { name: 'Machine Liturgy', flavour: 'Prayer as procedure.', mods: { mdef: 3, healPct: 0.05 } },
    arcane: { name: 'Mana Engine', flavour: 'A mana reservoir built into the frame, and warding runes etched in the plating.', mods: { mpPct: 0.1, mdef: 3 } },
    nature: { name: 'Clockwork Garden', flavour: 'You tend nature the way you tend gears.', mods: { natkPct: 0.05, def: 1 } },
    monk: { name: 'Pistons', flavour: 'Every punch is driven by a spring and timed to the tick.', mods: { when: 'unarmed', atkFlat: 1, acc: 5 } },
  },
};

// Plain words for the numbers, so the text can never disagree with the effect.
const WHEN_TEXT = { ranged: 'With a ranged weapon in hand', sword: 'With a sword in hand', shield: 'With a shield', unarmed: 'Fighting with bare fists (wraps and knuckles count)', armoured: 'In medium or heavy armour', light: 'In light armour or none', unarmoured: 'Wearing nothing heavier than cloth' };
const pct = (v) => Math.round(v * 100);
const sgn = (v) => (v > 0 ? '+' : '−') + Math.abs(v);
const DTYPE = { fire: 'Fire', cold: 'Cold', lightning: 'Lightning', holy: 'Holy', negative: 'Negative-energy', acid: 'Acid', arcane: 'Arcane' };
export function modsText(m, TRAITS = {}) {
  const out = [];
  const add = (k, f) => { if (m[k]) out.push(f(m[k])); };
  add('acc', (v) => `accuracy ${sgn(v)}`);
  add('def', (v) => `defence ${sgn(v)}`);
  add('eva', (v) => `evasion ${sgn(v)}`);
  add('crit', (v) => `critical chance ${sgn(v)}%`);
  add('atkFlat', (v) => `${sgn(v)} damage per hit`);
  add('atkPct', (v) => `weapon damage ${sgn(pct(v))}%`);
  add('matkPct', (v) => `Spell power ${sgn(pct(v))}%`);
  add('natkPct', (v) => `Nature power ${sgn(pct(v))}%`);
  add('healPct', (v) => `Healing power ${sgn(pct(v))}%`);
  add('mpPct', (v) => `max MP ${sgn(pct(v))}%`);
  add('hpPct', (v) => `max HP ${sgn(pct(v))}%`);
  add('move', (v) => `move ${sgn(v)}`);
  add('range', (v) => `range ${sgn(v)}`);
  add('regen', (v) => `regenerate ${pct(v)}% of max HP each turn in battle`);
  add('counter', (v) => `${pct(v)}% chance to strike back at anyone who hits you in melee`);
  add('fort', (v) => `Fortitude ${sgn(v)}`);
  add('mdef', (v) => `magic defence ${sgn(v)}`);
  add('drain', (v) => `weapon hits heal you ${pct(v)}% of the damage dealt`);
  add('castFailPct', (v) => `armour spoils your spells ${pct(-v)}% less often`);
  for (const [k, v] of Object.entries(m.dmgType || {})) out.push(`${DTYPE[k] || k} damage you deal ${sgn(pct(v))}%`);
  const bane = Object.entries(m.bane || {});
  if (bane.length) out.push(`weapon hits ${sgn(pct(bane[0][1]))}% against ${bane.map(([k]) => (k === 'undead' ? 'the undead' : k + 's')).join(' and ')}`);
  for (const [k, v] of Object.entries(m.resist || {})) out.push(`${k} damage taken −${pct(1 - v)}%`);
  for (const t of m.traits || []) out.push(`battle trait ${TRAITS[t]?.name || t}${TRAITS[t] ? ` (${TRAITS[t].desc.replace(/\.$/, '')})` : ''}`);
  const s = out.join(', ');
  const body = s.charAt(0).toUpperCase() + s.slice(1);
  return m.when ? `${WHEN_TEXT[m.when]}: ${s}.` : `${body}.`;
}
// The passive ability id of a race's feature for a class family.
export const rcId = (race, fam) => `rc_${race}_${fam}`;
