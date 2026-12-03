// Skills, martial arts and spells. The combat engine interprets these fields generically:
// kind melee|ranged|spell|heal|buff|debuff|summon|passive|utility; school; tier (spell tier); mp/sp cost; cd turns;
// range (cells, 'weapon' = weapon reach); minRange; aoe (radius) or line; target enemy|ally|self|cell|any;
// power x stat (atk|matk|heal) + base; dtype (weapon|fire|cold|lightning|acid|holy|negative|arcane|poison|pierce|blunt|slash);
// hits; status [[id, chance, turns, value]]; selfStatus; lifesteal; vs {tag: mult}; summon {id, n, turns}; field (usable outside battle);
// push (knock the target back n cells); charge (run in a straight line, then strike); ground [type, turns] (fire|brambles|smoke|holy left on the cells).

import { RACE_CLASS, rcId, modsText } from './raceclass.js';
import { TRAITS } from '../rpg/traits.js';

export const SPELL_TIER_CASTER_LEVEL = [0, 1, 4, 8, 14, 20, 28, 38, 50, 64, 80, 999];

export const ABILITIES = {
  attack: { name: 'Attack', kind: 'melee', school: 'basic', range: 'weapon', power: 1, dtype: 'weapon', target: 'enemy', desc: 'Strike one enemy with your weapon, or shoot if you hold a bow or wand.' },

  // --- Base-class passives (every starting class has one from level 1) ---
  // mods.when: a condition the passive needs (see character.js PASSIVE_WHEN); the character sheet shows when it is off and why.
  combat_training: { name: 'Combat Training', kind: 'passive', school: 'martial', mods: { def: 2, acc: 5 }, desc: 'Years of drill with arms and armour: +2 Defence and +5 Accuracy.' },
  brawn: { name: 'Brawn', kind: 'passive', school: 'martial', mods: { atkFlat: 2, hpPct: 0.1 }, desc: 'Every weapon hit deals +2 damage (before the skill\'s damage %), and +10% maximum HP.' },
  keen_eye: { name: 'Keen Eye', kind: 'passive', school: 'martial', mods: { when: 'ranged', range: 1, acc: 8 }, desc: 'While you hold a bow (or any ranged weapon): +1 range and +8 Accuracy.' },
  nimble: { name: 'Nimble', kind: 'passive', school: 'martial', mods: { when: 'light', eva: 8, crit: 5 }, desc: 'While you wear light armour or none: +8 Evasion and +5% critical-hit chance.' },
  devotion: { name: 'Devotion', kind: 'passive', school: 'divine', mods: { healPct: 0.25, mdef: 2 }, desc: 'Healing power +25% (it also powers your holy attack spells), and +2 Magic Defence.' },
  arcane_well: { name: 'Arcane Well', kind: 'passive', school: 'arcane', mods: { mpPct: 0.2, matkPct: 0.1 }, desc: '+20% maximum MP and +10% Spell power.' },
  natures_bond: { name: 'Nature\'s Bond', kind: 'passive', school: 'nature', mods: { regen: 0.03, resist: { poison: 0.75 } }, desc: 'In battle you regain 3% of your maximum HP at the start of each of your turns (not while burning), and poison deals 25% less damage to you.' },

  // --- Martial (fighters, warriors, knights) ---
  power_strike: { name: 'Power Strike', kind: 'melee', school: 'martial', sp: 5, cd: 1, range: 'weapon', power: 1.6, dtype: 'weapon', target: 'enemy', acc: -5, requires: { melee: true }, desc: 'Needs a melee weapon. A heavy, committed blow at one enemy in reach: 160% of your weapon damage, but 5 less accuracy.' },
  shield_bash: { name: 'Shield Bash', kind: 'melee', school: 'martial', sp: 6, cd: 2, range: 1, power: 0.7, dtype: 'blunt', target: 'enemy', push: 1, status: [['stun', 0.45, 1]], requires: { shield: true }, desc: 'Needs a shield. Slam one adjacent enemy for 70% weapon damage (blunt) and knock them back 1 cell. 45% chance to stun them, so they lose their next turn.' },
  shove: { name: 'Shove', kind: 'melee', school: 'martial', sp: 4, cd: 2, range: 1, power: 0.6, dtype: 'blunt', target: 'enemy', push: 2, desc: 'Push an adjacent enemy back 2 cells (60% weapon damage, blunt). If they hit a wall or another body, both take extra damage and they may be stunned; if they go off a ledge, they fall and take falling damage.' },
  charge: { name: 'Charge', kind: 'melee', school: 'martial', sp: 6, cd: 2, range: 5, charge: true, power: 1.3, dtype: 'weapon', target: 'enemy', push: 1, requires: { melee: true }, desc: 'Needs a melee weapon. Run in a straight line at an enemy 2–5 cells away and slam into them: 130% weapon damage and 1 cell of knockback. The run is your move, so charge before moving.' },
  fortress: { name: 'Martial Art: Fortress', kind: 'buff', school: 'martial', sp: 6, cd: 3, target: 'self', selfStatus: [['fortress', 1, 1]], desc: 'Brace yourself: all damage you take is halved until your next turn starts.' },
  ability_boost: { name: 'Martial Art: Ability Boost', kind: 'buff', school: 'martial', sp: 8, cd: 4, target: 'self', selfStatus: [['atk_up', 1, 3, 0.25], ['acc_up', 1, 3, 10]], desc: 'For 3 turns you deal 25% more damage and have +10 accuracy.' },
  cleave: { name: 'Cleave', kind: 'melee', school: 'martial', sp: 7, cd: 2, range: 1, aoe: 1, power: 1.0, dtype: 'weapon', target: 'enemy', requires: { melee: true }, desc: 'Needs a melee weapon. A wide swing at an adjacent enemy that also hits every other enemy standing next to them: 100% weapon damage to each.' },
  war_cry: { name: 'War Cry', kind: 'buff', school: 'martial', sp: 8, cd: 4, target: 'self', aoe: 3, allies: true, selfStatus: [['atk_up', 1, 3, 0.15]], desc: 'You and every ally within 3 cells deal 15% more damage for 3 turns.' },
  taunt: { name: 'Taunt', kind: 'debuff', school: 'martial', sp: 4, cd: 2, range: 4, target: 'enemy', aoe: 1, status: [['taunt', 0.85, 2]], desc: 'Provoke an enemy within 4 cells and every enemy next to it (85% chance each): for 2 turns they must attack you if they can reach you.' },
  guard: { name: 'Guard', kind: 'buff', school: 'martial', sp: 5, cd: 2, range: 1, target: 'ally', status: [['guarded', 1, 1]], selfStatus: [['def_up', 1, 1, 0.3]], desc: 'Stand over an adjacent ally: until your next turn, single-target attacks aimed at them hit you instead (while you stay next to them), and your defence is 30% higher.' },
  whirlwind: { name: 'Whirlwind', kind: 'melee', school: 'martial', sp: 12, cd: 3, target: 'self', aoe: 1, power: 1.2, dtype: 'weapon', requires: { melee: true }, desc: 'Needs a melee weapon. Spin and strike every enemy in the 8 cells around you for 120% weapon damage each.' },
  rage: { name: 'Berserk Rage', kind: 'buff', school: 'martial', sp: 6, cd: 5, target: 'self', selfStatus: [['rage', 1, 3]], desc: 'For 3 turns: +50% damage and immune to fear, but 25% less defence.' },
  bloodlust: { name: 'Bloodlust', kind: 'passive', school: 'martial', mods: { killHeal: 0.15 }, desc: 'Each time you kill a foe you recover 15% of your maximum HP.' },
  instant_slash: { name: 'Martial Art: Instant Slash', kind: 'melee', school: 'martial', sp: 10, cd: 2, range: 1, power: 1.5, dtype: 'weapon', target: 'enemy', critBonus: 40, acc: 25, desc: 'Needs a sword, greatsword or dagger. A lightning-fast draw-cut at an adjacent enemy: 150% weapon damage, +25 accuracy and +40% critical chance.', requires: { weapon: ['sword', 'greatsword', 'dagger'] } },
  sixfold_slash: { name: 'Martial Art: Sixfold Slash', kind: 'melee', school: 'martial', sp: 22, cd: 4, range: 1, power: 0.55, hits: 6, dtype: 'weapon', target: 'enemy', desc: 'Needs a sword or greatsword. Gazef Stronoff\'s signature art: six cuts at one adjacent enemy, each rolled separately for 55% weapon damage (330% if all six land).', requires: { weapon: ['sword', 'greatsword'] } },
  domain: { name: 'Martial Art: Field', kind: 'passive', school: 'martial', mods: { when: 'sword', counter: 0.35, eva: 8 }, desc: 'With a sword in hand, your awareness fills the space around you: 35% chance to strike back at anyone who hits you in melee, and +8 evasion.' },
  evasion: { name: 'Martial Art: Evasion', kind: 'buff', school: 'martial', sp: 5, cd: 3, target: 'self', selfStatus: [['eva_up', 1, 2, 30]], desc: 'For 2 turns your evasion rises by 30, so attacks are far more likely to miss you.' },
  flow_accel: { name: 'Martial Art: Flow Acceleration', kind: 'buff', school: 'martial', sp: 9, cd: 4, target: 'self', selfStatus: [['haste', 1, 2]], desc: 'Speed up your perception of time: Hasted for 2 turns (your turns come 50% sooner and you move 1 cell further).' },
  heavy_armor_training: { name: 'Heavy Armour Training', kind: 'passive', school: 'martial', mods: { when: 'armoured', armorPenalty: -0.5, def: 2 }, desc: 'While you wear medium or heavy armour: it costs you only half its usual evasion penalty, and you gain +2 defence.' },
  weapon_mastery: { name: 'Weapon Mastery', kind: 'passive', school: 'martial', mods: { atkPct: 0.1, crit: 3 }, desc: 'Your weapon attacks and techniques (not spells) deal 10% more damage, and your critical-hit chance rises by 3%.' },
  smite_evil: { name: 'Smite Evil', kind: 'melee', school: 'divine', sp: 6, mp: 4, cd: 2, range: 1, power: 1.4, dtype: 'holy', target: 'enemy', vs: { undead: 1.6, demon: 1.6 }, requires: { melee: true }, desc: 'Needs a melee weapon. A holy blow at an adjacent enemy: 140% weapon damage as holy damage, and ×1.6 against undead and demons.' },
  lay_on_hands: { name: 'Lay on Hands', kind: 'heal', school: 'divine', mp: 6, cd: 3, range: 1, target: 'ally', power: 1.4, base: 14, stat: 'heal', field: true, desc: 'Touch an adjacent ally or yourself to heal 14 + 140% of your Healing power. Works outside battle too.' },
  aura_courage: { name: 'Aura of Courage', kind: 'passive', school: 'divine', mods: { immune: ['fear'], mdef: 3 }, desc: 'You cannot be frightened, and you gain +3 magic defence.' },
  drain_strike: { name: 'Draining Strike', kind: 'melee', school: 'necro', sp: 6, cd: 2, range: 1, power: 1.3, dtype: 'negative', lifesteal: 0.5, target: 'enemy', requires: { melee: true }, desc: 'Needs a melee weapon. Strike an adjacent enemy with negative energy: 130% weapon damage, and half of the damage dealt heals you (not from undead or constructs).' },
  dread: { name: 'Dread', kind: 'debuff', school: 'necro', sp: 6, cd: 3, target: 'self', aoe: 2, status: [['fear', 0.5, 2]], desc: 'Radiate menace: each enemy within 2 cells has a 50% chance to become Afraid for 2 turns (they run from you and deal 20% less damage).' },

  // --- Rangers, thieves, assassins, monks ---
  aimed_shot: { name: 'Aimed Shot', kind: 'ranged', school: 'martial', sp: 5, cd: 1, range: 'weapon', power: 1.5, dtype: 'weapon', target: 'enemy', acc: 20, desc: 'Needs a bow. A careful shot at one enemy in bow range: 150% weapon damage and +20 accuracy.', requires: { weapon: ['bow'] } },
  volley: { name: 'Volley', kind: 'ranged', school: 'martial', sp: 10, cd: 3, range: 'weapon', aoe: 1, power: 0.8, dtype: 'weapon', target: 'cell', desc: 'Needs a bow. Rain arrows on a 3×3 area in bow range: 80% weapon damage to everyone in it, allies included.', requires: { weapon: ['bow'] } },
  hunters_mark: { name: 'Hunter\'s Mark', kind: 'debuff', school: 'martial', sp: 3, cd: 2, range: 8, target: 'enemy', status: [['mark', 1, 3]], desc: 'Mark an enemy within 8 cells for 3 turns: every attack and spell against it deals 20% more damage, from you and your allies.' },
  pinning_shot: { name: 'Pinning Shot', kind: 'ranged', school: 'martial', sp: 6, cd: 2, range: 'weapon', power: 0.9, dtype: 'weapon', target: 'enemy', status: [['root', 0.7, 2]], desc: 'Needs a bow. A shot for 90% weapon damage with a 70% chance to pin the target to the ground (Rooted: cannot move) for 2 turns.', requires: { weapon: ['bow'] } },
  backstab: { name: 'Backstab', kind: 'melee', school: 'martial', sp: 5, cd: 1, range: 1, power: 1.4, dtype: 'weapon', target: 'enemy', backBonus: 1.0, requires: { melee: true, edged: true }, desc: 'Needs a blade or point (dagger, sword, axe, spear...). Stab an adjacent enemy for 140% weapon damage. From the side +10%; from behind, or while you are hidden, +75% (instead of the usual +25%).' },
  poison_blade: { name: 'Poisoned Blade', kind: 'melee', school: 'martial', sp: 5, cd: 2, range: 1, power: 0.9, dtype: 'weapon', target: 'enemy', status: [['poison', 0.85, 3, 4]], requires: { melee: true, edged: true }, desc: 'Needs a blade or point to carry the poison (dagger, sword, axe, spear...). Strike an adjacent enemy for 90% weapon damage with an 85% chance to Poison them: about 4 damage (more as you level) at the start of each of their next 3 turns.' },
  smoke_bomb: { name: 'Smoke Bomb', kind: 'buff', school: 'martial', sp: 6, cd: 4, target: 'self', aoe: 1, ground: ['smoke', 2], selfStatus: [['hidden', 1, 2]], desc: 'Smoke fills the 3×3 area around you for 2 turns: nobody inside can be targeted from more than 1 cell away. You become Hidden, so your next attack is a sneak attack (+15 accuracy, +25% damage, +10% critical chance).' },
  steal: { name: 'Pickpocket', kind: 'melee', school: 'martial', sp: 4, cd: 3, range: 1, power: 0, target: 'enemy', steal: true, desc: 'Try to lift coin or an item from an adjacent monster (roughly a 55% chance). Deals no damage.' },
  assassinate: { name: 'Assassinate', kind: 'melee', school: 'martial', sp: 14, cd: 4, range: 1, power: 2.2, dtype: 'weapon', target: 'enemy', execute: 0.3, requires: { melee: true }, desc: 'Needs a melee weapon. Strike an adjacent enemy for 220% weapon damage. If that leaves a non-boss below 30% HP, they die outright.' },
  shadow_step: { name: 'Shadow Step', kind: 'utility', school: 'martial', sp: 8, cd: 3, range: 6, target: 'enemy', teleportBehind: true, selfStatus: [['hidden', 1, 1]], desc: 'Vanish and reappear behind an enemy up to 6 cells away, then stay Hidden until your next turn ends, so your next attack is a sneak attack. This uses your action.' },
  ki_strike: { name: 'Ki Strike', kind: 'melee', school: 'ki', sp: 5, cd: 1, range: 1, power: 1.3, dtype: 'blunt', target: 'enemy', ignoreDef: 0.5, requires: { unarmed: true }, desc: 'Needs bare fists (hand wraps and knuckles count). An open-palm strike at an adjacent enemy: 130% damage (blunt) that ignores half of their defence.' },
  flurry: { name: 'Flurry of Blows', kind: 'melee', school: 'ki', sp: 8, cd: 2, range: 1, power: 0.5, hits: 4, dtype: 'blunt', target: 'enemy', requires: { unarmed: true, weapon: ['staff'] }, desc: 'Needs bare fists (wraps and knuckles count) or a staff. Four rapid blows at one adjacent enemy, each rolled separately for 50% damage (200% if all four land). Every hit builds your combo.' },
  iron_body: { name: 'Iron Body', kind: 'buff', school: 'ki', sp: 6, cd: 3, target: 'self', selfStatus: [['def_up', 1, 3, 0.6], ['regen', 1, 3, 0.04]], desc: 'For 3 turns: +60% defence, and you regain 4% of your maximum HP at the start of each of your turns.' },
  unarmored: { name: 'Unarmoured Discipline', kind: 'passive', school: 'ki', mods: { when: 'unarmoured', unarmoredDef: 1, move: 1 }, desc: 'While your body slot holds nothing heavier than cloth (a robe or a monk\'s gi still counts; light, medium or heavy armour switches this off): Defence + your Dexterity modifier + 1 for every 3 character levels (trained footwork turns blows that armour would stop), and Move +1.' },

  // --- Arcane spells (tiered) ---
  magic_arrow: { name: 'Magic Arrow', kind: 'spell', school: 'arcane', tier: 1, mp: 4, range: 7, power: 0.35, base: 4, stat: 'matk', dtype: 'arcane', target: 'enemy', hits: 'missiles', sure: true, desc: '1st tier. Homing bolts at one enemy within 7 cells that never miss: 1 bolt, plus 1 more for every 4 caster levels (up to 5). Each bolt deals 4 + 35% of your Spell power.' },
  frost_ray: { name: 'Frost Ray', kind: 'spell', school: 'arcane', tier: 2, mp: 7, range: 6, power: 0.6, base: 7, stat: 'matk', dtype: 'cold', target: 'enemy', status: [['slow', 0.7, 2]], desc: '2nd tier. A beam of cold at one enemy within 6 cells: 7 + 60% of your Spell power, with a 70% chance to Slow them for 2 turns. A soaked target freezes solid and loses a turn.' },
  sleep: { name: 'Sleep', kind: 'spell', school: 'arcane', tier: 1, mp: 5, cd: 2, range: 6, target: 'enemy', aoe: 1, status: [['sleep', 0.6, 2]], desc: '1st tier. Each enemy in a 3×3 area within 6 cells has a 60% chance to fall Asleep for 2 turns (they skip their turns). Any damage wakes a sleeper.' },
  magic_shield: { name: 'Lesser Magic Shield', kind: 'buff', school: 'arcane', tier: 1, mp: 5, cd: 2, range: 5, target: 'ally', status: [['shield', 1, 3, 'matk1']], field: false, desc: '1st tier. Wrap an ally or yourself (within 5 cells) in a barrier for 3 turns. It soaks up 10 + 150% of your Spell power in damage before HP is touched.' },
  light: { name: 'Continual Light', kind: 'utility', school: 'arcane', tier: 1, mp: 2, target: 'self', field: true, fieldOnly: true, lightSpell: true, desc: '1st tier. Conjure a floating light around you that lasts several hours. Outside battle only.' },
  charm_person: { name: 'Charm Person', kind: 'spell', school: 'arcane', tier: 1, mp: 6, cd: 3, range: 4, target: 'enemy', status: [['charm', 0.45, 2]], vsTag: ['human', 'demihuman'], desc: '1st tier. An enemy within 4 cells has a 45% chance to be Charmed for 2 turns, losing their turns. Damage breaks the charm.' },
  acid_arrow: { name: 'Acid Arrow', kind: 'spell', school: 'arcane', tier: 2, mp: 8, range: 7, power: 0.7, base: 8, stat: 'matk', dtype: 'acid', target: 'enemy', status: [['def_down', 0.7, 3, 0.3]], desc: '2nd tier. Acid at one enemy within 7 cells: 8 + 70% of your Spell power, with a 70% chance to eat their armour (defence −30%) for 3 turns.' },
  invisibility: { name: 'Invisibility', kind: 'buff', school: 'arcane', tier: 2, mp: 8, cd: 4, range: 4, target: 'ally', status: [['hidden', 1, 3]], desc: '2nd tier. An ally within 4 cells becomes Hidden for 3 turns: they cannot be targeted from range, and their next attack is a sneak attack. Attacking ends it.' },
  fireball: { name: 'Fireball', kind: 'spell', school: 'arcane', tier: 3, mp: 14, cd: 1, range: 7, aoe: 1, power: 0.9, base: 14, stat: 'matk', dtype: 'fire', target: 'cell', ground: ['fire', 2], status: [['burn', 0.4, 2, 4]], desc: '3rd tier. An explosion on a 3×3 area within 7 cells: 14 + 90% of your Spell power to everyone in it, allies included, with a 40% chance to set them Burning. The ground burns for 2 turns and brambles ignite.' },
  lightning: { name: 'Lightning', kind: 'spell', school: 'arcane', tier: 3, mp: 13, cd: 1, range: 8, line: 8, power: 0.95, base: 14, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '3rd tier. A bolt from you along a straight line 8 cells long: 14 + 95% of your Spell power to everyone on the line, allies included. Soaked targets take 50% more and may be stunned.' },
  haste: { name: 'Haste', kind: 'buff', school: 'arcane', tier: 3, mp: 12, cd: 3, range: 5, target: 'ally', status: [['haste', 1, 3]], desc: '3rd tier. An ally within 5 cells is Hasted for 3 turns: their turns come 50% sooner and they move 1 cell further.' },
  fly: { name: 'Fly', kind: 'utility', school: 'arcane', tier: 3, mp: 10, target: 'self', field: true, fieldOnly: true, flySpell: true, desc: '3rd tier. Rise into the air and glide for a short while. Outside battle only.' },
  dragon_lightning: { name: 'Dragon Lightning', kind: 'spell', school: 'arcane', tier: 5, mp: 26, cd: 2, range: 9, line: 10, power: 1.2, base: 30, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '5th tier. A coiling dragon of lightning down a 10-cell line: 30 + 120% of your Spell power to everyone on it, allies included.' },
  teleportation: { name: 'Teleportation', kind: 'utility', school: 'arcane', tier: 5, mp: 30, target: 'self', field: true, fieldOnly: true, teleport: true, desc: '5th tier. Take yourself and everyone following you to a place you have stood in before, or to your own house or guild base. Takes 5 minutes to cast. Not abroad, and the Great Tomb\'s wards turn it aside. Outside battle only.' },
  chain_dragon_lightning: { name: 'Chain Dragon Lightning', kind: 'spell', school: 'arcane', tier: 7, mp: 45, cd: 2, range: 10, aoe: 2, power: 1.5, base: 60, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '7th tier. Lightning leaps through a 5×5 area within 10 cells: 60 + 150% of your Spell power to everyone in it.' },
  reality_slash: { name: 'Reality Slash', kind: 'spell', school: 'arcane', tier: 10, mp: 90, cd: 3, range: 10, power: 3, base: 300, stat: 'matk', dtype: 'arcane', target: 'enemy', sure: true, desc: '10th tier. Cut space itself: 300 + 300% of your Spell power to one enemy within 10 cells. It never misses.' },

  // --- Divine ---
  light_healing: { name: 'Light Healing', kind: 'heal', school: 'divine', tier: 1, mp: 5, range: 5, power: 0.8, base: 10, stat: 'heal', target: 'ally', field: true, desc: '1st tier. Heal an ally or yourself (within 5 cells) for 10 + 80% of your Healing power. It burns undead instead. Works outside battle too.' },
  consecrate: { name: 'Consecrate', kind: 'buff', school: 'divine', tier: 2, mp: 7, cd: 4, range: 5, target: 'cell', aoe: 1, ground: ['holy', 3], desc: '2nd tier. Sanctify a 3×3 patch of ground within 5 cells for 3 turns. Allies who start a turn on it recover 3 + 6% of their max HP; undead and demons who start a turn on it take holy damage.' },
  bless: { name: 'Bless', kind: 'buff', school: 'divine', tier: 1, mp: 5, cd: 3, target: 'self', aoe: 3, allies: true, selfStatus: [['bless', 1, 3]], desc: '1st tier. You and every ally within 3 cells are Blessed for 3 turns: +10 accuracy and +10% damage.' },
  holy_smite: { name: 'Holy Smite', kind: 'spell', school: 'divine', tier: 1, mp: 5, range: 6, power: 0.6, base: 7, stat: 'heal', dtype: 'holy', target: 'enemy', vs: { undead: 1.5, demon: 1.5 }, desc: '1st tier. Holy light strikes one enemy within 6 cells for 7 + 60% of your Healing power, ×1.5 against undead and demons.' },
  middle_cure: { name: 'Middle Cure Wounds', kind: 'heal', school: 'divine', tier: 2, mp: 9, range: 5, power: 1.3, base: 22, stat: 'heal', target: 'ally', field: true, desc: '2nd tier. Heal an ally or yourself (within 5 cells) for 22 + 130% of your Healing power. Works outside battle too.' },
  cure_toxin: { name: 'Cure Toxin', kind: 'heal', school: 'divine', tier: 2, mp: 5, range: 5, power: 0.2, base: 4, stat: 'heal', target: 'ally', cleanse: ['poison', 'burn', 'bleed', 'blind'], field: true, desc: '2nd tier. Cure an ally within 5 cells of poison, burning, bleeding and blindness, and heal them a little (4 + 20% of your Healing power).' },
  protection: { name: 'Protection Energy', kind: 'buff', school: 'divine', tier: 2, mp: 8, cd: 2, range: 5, target: 'ally', status: [['def_up', 1, 3, 0.35], ['mdef_up', 1, 3, 0.35]], desc: '2nd tier. An ally within 5 cells gains +35% defence and +35% magic defence for 3 turns.' },
  summon_angel: { name: 'Summon Angel (3rd Tier)', kind: 'summon', school: 'divine', tier: 3, mp: 18, cd: 5, target: 'cell', range: 3, summon: { id: 'archangel_flame', n: 1, turns: 5 }, desc: '3rd tier. Call an Archangel Flame onto a free cell within 3 cells. It fights for you for 5 turns.' },
  turn_undead: { name: 'Turn Undead', kind: 'spell', school: 'divine', tier: 3, mp: 14, cd: 3, target: 'self', aoe: 3, power: 1.0, base: 18, stat: 'heal', dtype: 'holy', onlyTag: 'undead', status: [['fear', 0.6, 2]], desc: '3rd tier. Holy power bursts from you: every undead enemy within 3 cells takes 18 + 100% of your Healing power and has a 60% chance to flee in fear for 2 turns. The living are untouched.' },
  mass_cure: { name: 'Mass Cure Wounds', kind: 'heal', school: 'divine', tier: 4, mp: 20, cd: 3, target: 'self', aoe: 3, allies: true, power: 1.0, base: 20, stat: 'heal', field: true, desc: '4th tier. Heal yourself and every ally within 3 cells for 20 + 100% of your Healing power. Works outside battle too.' },
  raise_dead: { name: 'Raise Dead', kind: 'heal', school: 'divine', tier: 5, mp: 40, cd: 6, range: 1, target: 'ally', revive: 0.3, field: true, fieldOnly: true, desc: '5th tier. Return a fallen companion to life after a battle, at the cost of some of their vitality. Outside battle only.' },
  heal: { name: 'Heal', kind: 'heal', school: 'divine', tier: 6, mp: 45, cd: 2, range: 5, power: 3, base: 120, stat: 'heal', target: 'ally', field: true, desc: '6th tier. Heal an ally within 5 cells for 120 + 300% of your Healing power.' },

  // --- Nature ---
  entangle: { name: 'Entangle', kind: 'spell', school: 'nature', tier: 1, mp: 5, cd: 2, range: 6, aoe: 1, target: 'cell', ground: ['brambles', 3], status: [['root', 0.65, 2]], desc: '1st tier. Roots burst from a 3×3 area within 6 cells: each enemy there has a 65% chance to be Rooted (cannot move) for 2 turns. Thorny brambles cover the ground for 3 turns; they cost an extra move to cross, cut anyone walking in, and go up in flames if fire touches them.' },
  thorn_lash: { name: 'Thorn Lash', kind: 'spell', school: 'nature', tier: 1, mp: 3, range: 4, power: 0.45, base: 5, stat: 'matk', dtype: 'pierce', target: 'enemy', status: [['bleed', 0.4, 2, 3]], desc: '1st tier. A whip of thorns at one enemy within 4 cells: 5 + 45% of your Nature power, with a 40% chance to make them Bleed for 2 turns.' },
  barkskin: { name: 'Barkskin', kind: 'buff', school: 'nature', tier: 2, mp: 7, cd: 3, range: 4, target: 'ally', status: [['def_up', 1, 4, 0.4]], desc: '2nd tier. An ally or yourself (within 4 cells) gains +40% defence for 4 turns.' },
  summon_wolf: { name: 'Summon Beast: Wolf', kind: 'summon', school: 'nature', tier: 2, mp: 10, cd: 5, target: 'cell', range: 3, summon: { id: 'wolf', n: 1, turns: 5 }, desc: '2nd tier. A wolf appears on a free cell within 3 cells and fights for you for 5 turns.' },
  call_lightning: { name: 'Call Lightning', kind: 'spell', school: 'nature', tier: 3, mp: 13, cd: 1, range: 8, aoe: 1, power: 0.85, base: 13, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '3rd tier. Lightning strikes a 3×3 area within 8 cells: 13 + 85% of your Nature power to everyone in it, allies included. Soaked targets take 50% more.' },
  regrowth: { name: 'Regrowth', kind: 'heal', school: 'nature', tier: 2, mp: 8, range: 5, target: 'ally', power: 0.5, base: 8, stat: 'heal', status: [['regen', 1, 3, 0.06]], field: true, desc: '2nd tier. Heal an ally within 5 cells for 8 + 50% of your Healing power now, then 6% of their max HP at the start of each of their next 3 turns.' },

  // --- Necromancy ---
  touch_of_undeath: { name: 'Touch of Undeath', kind: 'spell', school: 'necro', tier: 1, mp: 4, range: 1, power: 0.6, base: 8, stat: 'matk', dtype: 'negative', target: 'enemy', status: [['slow', 0.5, 2]], desc: '1st tier. Negative energy through your touch on an adjacent enemy: 8 + 60% of your Spell power, with a 50% chance to Slow them for 2 turns.' },
  fear: { name: 'Fear', kind: 'spell', school: 'necro', tier: 2, mp: 7, cd: 2, range: 6, aoe: 1, target: 'cell', status: [['fear', 0.6, 2]], desc: '2nd tier. Terror grips a 3×3 area within 6 cells: each enemy there has a 60% chance to become Afraid for 2 turns (they run from you and deal 20% less damage).' },
  summon_skeleton: { name: 'Summon Undead (2nd Tier)', kind: 'summon', school: 'necro', tier: 2, mp: 10, cd: 4, target: 'cell', range: 3, summon: { id: 'skeleton_warrior', n: 1, turns: 6 }, desc: '2nd tier. Raise a skeleton warrior on a free cell within 3 cells. It serves you for 6 turns.' },
  animate_dead: { name: 'Animate Dead', kind: 'summon', school: 'necro', tier: 3, mp: 12, cd: 3, target: 'corpse', range: 5, summon: { id: 'zombie', n: 1, turns: 99, fromCorpse: true }, desc: '3rd tier. Raise a corpse within 5 cells as your zombie for the rest of the battle.' },
  negative_burst: { name: 'Negative Burst', kind: 'spell', school: 'necro', tier: 4, mp: 24, cd: 3, target: 'self', aoe: 2, power: 1.0, base: 26, stat: 'matk', dtype: 'negative', desc: '4th tier. A wave of negative energy hits every enemy within 2 cells of you for 26 + 100% of your Spell power.' },
  create_death_knight: { name: 'Create Undead: Death Knight', kind: 'summon', school: 'necro', mp: 0, sp: 0, cd: 99, uses: 1, target: 'cell', range: 3, summon: { id: 'death_knight', n: 1, turns: 99 }, desc: 'Racial skill. Raise a Death Knight on a free cell within 3 cells. It serves you until the battle ends. Once per battle.' },

  // --- Summoner / battle mage / beast tamer ---
  summon_spirits: { name: 'Summon Spirits (3rd Tier)', kind: 'summon', school: 'arcane', tier: 3, mp: 18, cd: 5, target: 'cell', range: 3, summon: { id: 'fire_spirit', n: 2, turns: 5 }, desc: '3rd tier. Bind two fire spirits on free cells within 3 cells. They fight for you for 5 turns.' },
  summon_spirit: { name: 'Summon Spirit', kind: 'summon', school: 'arcane', tier: 2, mp: 10, cd: 4, target: 'cell', range: 3, summon: { id: 'fire_spirit', n: 1, turns: 5 }, desc: '2nd tier. Bind a fire spirit on a free cell within 3 cells. It fights for you for 5 turns.' },
  arcane_strike: { name: 'Arcane Strike', kind: 'melee', school: 'arcane', mp: 5, sp: 3, cd: 1, range: 1, power: 1.2, base: 0, dtype: 'arcane', target: 'enemy', addMatk: 0.6, requires: { melee: true }, desc: 'Needs a melee weapon. Weapon and spell at once: strike an adjacent enemy for 120% weapon damage plus 60% of your Spell power, as arcane damage.' },
  enchant_weapon: { name: 'Flame Blade', kind: 'buff', school: 'arcane', mp: 8, cd: 4, target: 'self', selfStatus: [['flameblade', 1, 3]], desc: 'Your weapon burns for 3 turns: every weapon hit also deals 4 fire damage (+0.6 per level).' },
  beast_command: { name: 'Beast Command', kind: 'buff', school: 'nature', sp: 6, cd: 3, range: 6, target: 'ally', onlyTag: 'beast', status: [['atk_up', 1, 3, 0.35], ['haste', 1, 2]], desc: 'Drive an allied beast within 6 cells into a frenzy: +35% damage for 3 turns and Hasted for 2 turns.' },

  // --- Racial ---
  blood_drain: { name: 'Blood Drain', kind: 'melee', school: 'racial', sp: 5, cd: 2, range: 1, power: 1.1, dtype: 'pierce', lifesteal: 0.6, target: 'enemy', desc: 'Vampire. Bite an adjacent enemy for 110% weapon damage as piercing damage; 60% of the damage dealt heals you.' },
  charm_gaze: { name: 'Charming Gaze', kind: 'debuff', school: 'racial', mp: 6, cd: 4, range: 3, target: 'enemy', status: [['charm', 0.5, 2]], desc: 'Vampire. Lock eyes with an enemy within 3 cells: 50% chance to Charm them for 2 turns (they lose their turns; damage breaks it).' },
  mist_form: { name: 'Mist Form', kind: 'buff', school: 'racial', mp: 8, cd: 5, target: 'self', selfStatus: [['eva_up', 1, 2, 50]], desc: 'Vampire. Partly dissolve into mist: +50 evasion for 2 turns.' },
  bone_armor: { name: 'Bone Carapace', kind: 'passive', school: 'racial', mods: { def: 2 }, desc: 'Skeleton. Hardened bones: +2 defence.' },
  undead_fortitude: { name: 'Undead Fortitude', kind: 'passive', school: 'racial', mods: { hpPct: 0.1 }, desc: 'A body that will not stop: +10% maximum HP.' },
  infectious_bite: { name: 'Infectious Bite', kind: 'melee', school: 'racial', sp: 4, cd: 2, range: 1, power: 0.9, dtype: 'pierce', target: 'enemy', status: [['poison', 0.75, 3, 3]], desc: 'Zombie. A filthy bite at an adjacent enemy: 90% weapon damage (piercing) and a 75% chance to Poison them for 3 turns.' },
  hellflame: { name: 'Hellflame', kind: 'spell', school: 'racial', mp: 7, cd: 1, range: 5, power: 0.7, base: 9, stat: 'matk', dtype: 'fire', target: 'enemy', status: [['burn', 0.5, 2, 4]], desc: 'Demon. Infernal fire at one enemy within 5 cells: 9 + 70% of your Spell power, with a 50% chance to set them Burning for 2 turns.' },
  fear_aura: { name: 'Aura of Despair', kind: 'debuff', school: 'racial', mp: 8, cd: 4, target: 'self', aoe: 2, status: [['fear', 0.45, 2], ['atk_down', 0.6, 2, 0.2]], desc: 'Each enemy within 2 cells has a 45% chance to become Afraid for 2 turns, and a 60% chance to deal 20% less damage for 2 turns.' },
  holy_light: { name: 'Radiance', kind: 'spell', school: 'racial', mp: 6, cd: 1, range: 6, power: 0.6, base: 8, stat: 'heal', dtype: 'holy', target: 'enemy', vs: { undead: 1.5, demon: 1.5 }, desc: 'Angel. A beam of holy light at one enemy within 6 cells: 8 + 60% of your Healing power, ×1.5 against undead and demons.' },
  wing_shelter: { name: 'Wing Shelter', kind: 'buff', school: 'racial', mp: 6, cd: 3, range: 1, target: 'ally', status: [['shield', 1, 2, 'heal1']], desc: 'Angel. Shelter an adjacent ally or yourself beneath your wings: a barrier that soaks up 10 + 150% of your Healing power in damage for 2 turns.' },
  chitin: { name: 'Hardened Chitin', kind: 'passive', school: 'racial', mods: { def: 3, resist: { slash: 0.85 } }, desc: 'Insectoid. +3 defence, and slashing damage against you is reduced by 15%.' },
  mandible: { name: 'Mandible Crush', kind: 'melee', school: 'racial', sp: 5, cd: 2, range: 1, power: 1.4, dtype: 'pierce', target: 'enemy', ignoreDef: 0.3, desc: 'Insectoid. A crushing bite at an adjacent enemy: 140% weapon damage (piercing) that ignores 30% of their defence.' },
  mimic: { name: 'Perfect Mimicry', kind: 'passive', school: 'racial', mods: { cha: 2 }, desc: 'Doppelganger. Practised mimicry of voice and manner: +2 Charisma.' },
  overclock: { name: 'Overclock', kind: 'buff', school: 'racial', sp: 6, cd: 4, target: 'self', selfStatus: [['haste', 1, 2], ['atk_up', 1, 2, 0.2]], desc: 'Automaton. Run your gears past safe limits: Hasted and +20% damage for 2 turns.' },
  dirty_trick: { name: 'Dirty Trick', kind: 'melee', school: 'racial', sp: 3, cd: 2, range: 1, power: 0.5, dtype: 'weapon', target: 'enemy', status: [['blind', 0.7, 2]], desc: 'Goblin. Throw sand in an adjacent enemy\'s eyes: 50% weapon damage and a 70% chance to Blind them (−30 accuracy) for 2 turns.' },
  war_shout: { name: 'Goblin War Shout', kind: 'buff', school: 'racial', sp: 6, cd: 4, target: 'self', aoe: 3, allies: true, selfStatus: [['atk_up', 1, 3, 0.2]], desc: 'Hobgoblin. You and every ally within 3 cells deal 20% more damage for 3 turns.' },
  brutal_swing: { name: 'Brutal Swing', kind: 'melee', school: 'racial', sp: 6, cd: 2, range: 1, power: 1.7, dtype: 'weapon', target: 'enemy', acc: -10, push: 1, requires: { melee: true }, desc: 'Orc. Needs a melee weapon. A crushing overhead blow at an adjacent enemy: 170% weapon damage with −10 accuracy, knocking them back 1 cell.' },
  tail_sweep: { name: 'Tail Sweep', kind: 'melee', school: 'racial', sp: 5, cd: 2, target: 'self', aoe: 1, power: 0.8, dtype: 'blunt', status: [['slow', 0.5, 1]], desc: 'Lizardman. Sweep your tail around you: 80% damage (blunt) to every adjacent enemy, each with a 50% chance to be Slowed for 1 turn.' },
  regenerate: { name: 'Regenerate', kind: 'buff', school: 'racial', sp: 6, cd: 4, target: 'self', selfStatus: [['regen', 1, 3, 0.08]], desc: 'Lizardman. Close your wounds: regain 8% of your max HP at the start of each of your next 3 turns.' },

  // --- Monster-only ---
  bite: { name: 'Bite', kind: 'melee', school: 'monster', range: 1, power: 1, dtype: 'pierce', target: 'enemy', desc: 'Teeth: 100% damage, piercing.' },
  howl: { name: 'Howl', kind: 'buff', school: 'monster', sp: 4, cd: 4, target: 'self', aoe: 3, allies: true, selfStatus: [['atk_up', 1, 2, 0.2]], desc: 'The caster and every ally within 3 cells deal 20% more damage for 2 turns.' },
  tail_lash: { name: 'Tail Lash', kind: 'melee', school: 'monster', sp: 8, cd: 2, range: 3, line: 3, power: 1.2, dtype: 'blunt', target: 'cell', status: [['stun', 0.3, 1]], desc: 'A tail lashes along a 3-cell line: 120% damage to everyone on it, with a 30% chance to stun.' },
  undying: { name: 'Undying', kind: 'passive', school: 'monster', mods: { undying: 1 }, desc: 'Survives the first lethal blow of a battle with 1 HP.' },
  summon_bones: { name: 'Summon Skeletons', kind: 'summon', school: 'monster', mp: 8, cd: 3, target: 'cell', range: 3, summon: { id: 'skeleton', n: 2, turns: 99 }, desc: 'Raise two skeletons from the ground nearby.' },
  summon_dragon: { name: 'Summon Skeletal Dragon', kind: 'summon', school: 'monster', mp: 30, cd: 99, uses: 1, target: 'cell', range: 3, summon: { id: 'skeletal_dragon', n: 1, turns: 99 }, desc: 'The Orb of Death calls a skeletal dragon. Once per battle.' },
  stinger: { name: 'Stiletto Thrust', kind: 'melee', school: 'monster', sp: 6, cd: 1, range: 1, power: 1.6, dtype: 'pierce', critBonus: 30, target: 'enemy', desc: 'Clementine\'s favoured thrust: 160% damage, piercing, with +30% critical chance.' },
  nullify: { name: 'Upper Tier Physical Nullification', kind: 'passive', school: 'monster', mods: { nullify: 60 }, desc: 'Attacks from beings below level 60 cannot harm this creature.' },
  regen_troll: { name: 'Troll Regeneration', kind: 'passive', school: 'monster', mods: { regen: 0.06 }, desc: 'Regenerates 6% HP each turn unless burned.' },
  magic_immunity: { name: 'Magic Immunity (6th Tier)', kind: 'passive', school: 'monster', mods: { spellImmune: 6 }, desc: 'Spells of 6th tier and below have no effect.' },

  // --- Divine and nature magic in undead hands: negative energy (data/raceclass.js swaps these in) ---
  // energy 'negative': the undead are healed, the living hurt (harmLiving) or left alone; target 'any' = any creature in range
  dark_mending: { name: 'Dark Mending', kind: 'heal', school: 'divine', tier: 1, mp: 5, range: 5, power: 0.8, base: 10, stat: 'heal', target: 'any', energy: 'negative', harmLiving: true, field: true, desc: '1st tier. Negative energy: heal an undead ally or yourself (within 5 cells) for 10 + 80% of your Healing power, or turn it on a living creature as negative damage. Works outside battle too, on the undead.' },
  dark_cure: { name: 'Dark Cure Wounds', kind: 'heal', school: 'divine', tier: 2, mp: 9, range: 5, power: 1.3, base: 22, stat: 'heal', target: 'any', energy: 'negative', harmLiving: true, field: true, desc: '2nd tier. Negative energy: heal an undead ally or yourself (within 5 cells) for 22 + 130% of your Healing power, or turn it on a living creature as negative damage. Works outside battle too, on the undead.' },
  mass_dark_cure: { name: 'Mass Dark Cure', kind: 'heal', school: 'divine', tier: 4, mp: 20, cd: 3, target: 'self', aoe: 3, allies: true, power: 1.0, base: 20, stat: 'heal', energy: 'negative', harmLiving: true, field: true, desc: '4th tier. A wave of negative energy: you and every undead ally within 3 cells heal 20 + 100% of your Healing power, and every living enemy within 3 cells takes as much negative damage. You hold it back from living allies. Works outside battle too, on the undead.' },
  dark_heal: { name: 'Dark Heal', kind: 'heal', school: 'divine', tier: 6, mp: 45, cd: 2, range: 5, power: 3, base: 120, stat: 'heal', target: 'any', energy: 'negative', harmLiving: true, field: true, desc: '6th tier. Negative energy: heal an undead creature within 5 cells for 120 + 300% of your Healing power, or turn it on a living one as negative damage.' },
  purge: { name: 'Purge', kind: 'heal', school: 'divine', tier: 2, mp: 5, range: 5, power: 0.2, base: 4, stat: 'heal', target: 'ally', energy: 'negative', cleanse: ['poison', 'burn', 'bleed', 'blind'], field: true, desc: '2nd tier. Strip poison, burning, bleeding and blindness from an ally within 5 cells. An undead ally is also mended a little (4 + 20% of your Healing power); a living one is cleansed but not healed.' },
  rot_mend: { name: 'Rot and Renewal', kind: 'heal', school: 'nature', tier: 2, mp: 8, range: 5, target: 'any', power: 0.5, base: 8, stat: 'heal', energy: 'negative', harmLiving: true, status: [['regen', 1, 3, 0.06]], harmStatus: [['poison', 0.6, 2]], field: true, desc: '2nd tier. Rot that mends the dead: an undead creature within 5 cells heals 8 + 50% of your Healing power now, then 6% of their max HP at the start of each of their next 3 turns. A living one takes it as negative damage instead, with a 60% chance to be Poisoned for 2 turns.' },
  unholy_smite: { name: 'Unholy Smite', kind: 'spell', school: 'divine', tier: 1, mp: 5, range: 6, power: 0.6, base: 7, stat: 'heal', dtype: 'negative', target: 'enemy', vs: { angel: 1.5 }, desc: '1st tier. Negative energy strikes one enemy within 6 cells for 7 + 60% of your Healing power, ×1.5 against angels. It mends undead enemies instead of hurting them.' },
  desecrate: { name: 'Desecrate', kind: 'buff', school: 'divine', tier: 2, mp: 7, cd: 4, range: 5, target: 'cell', aoe: 1, ground: ['unholy', 3], desc: '2nd tier. Defile a 3×3 patch of ground within 5 cells for 3 turns. Undead and demons on your side who start a turn on it recover 3 + 6% of their max HP; living enemies who start a turn on it take negative damage (5, +0.7 per level of yours). Living allies feel only a chill.' },
  rebuke_life: { name: 'Rebuke Life', kind: 'spell', school: 'divine', tier: 3, mp: 14, cd: 3, target: 'self', aoe: 3, power: 1.0, base: 18, stat: 'heal', dtype: 'negative', skipTags: ['undead', 'construct'], status: [['fear', 0.6, 2]], desc: '3rd tier. Negative energy bursts from you: every living enemy within 3 cells takes 18 + 100% of your Healing power as negative damage, with a 60% chance to be Frightened for 2 turns. The undead and constructs are untouched.' },
  summon_wraith: { name: 'Summon Undead Spirit (3rd Tier)', kind: 'summon', school: 'divine', tier: 3, mp: 18, cd: 5, target: 'cell', range: 3, summon: { id: 'wraith', n: 1, turns: 5 }, desc: '3rd tier. Call a wraith onto a free cell within 3 cells. It fights for you for 5 turns.' },
  grave_smite: { name: 'Grave Smite', kind: 'melee', school: 'divine', sp: 6, mp: 4, cd: 2, range: 1, power: 1.4, dtype: 'negative', target: 'enemy', vs: { angel: 1.6 }, requires: { melee: true }, desc: 'Needs a melee weapon. A blow full of negative energy at an adjacent enemy: 140% weapon damage as negative damage, ×1.6 against angels. It mends undead enemies instead of hurting them.' },
  // --- Divine magic in demon hands: the pit answers ---
  hellfire_smite: { name: 'Hellfire Smite', kind: 'spell', school: 'divine', tier: 1, mp: 5, range: 6, power: 0.6, base: 7, stat: 'heal', dtype: 'fire', target: 'enemy', vs: { angel: 1.5 }, desc: '1st tier. Hellfire strikes one enemy within 6 cells for 7 + 60% of your Healing power as fire damage, ×1.5 against angels.' },
  hellfire_burst: { name: 'Hellfire Burst', kind: 'spell', school: 'divine', tier: 3, mp: 14, cd: 3, target: 'self', aoe: 3, power: 0.7, base: 12, stat: 'heal', dtype: 'fire', status: [['burn', 0.3, 2]], desc: '3rd tier. Hellfire bursts from you: every enemy within 3 cells takes 12 + 70% of your Healing power as fire damage, with a 30% chance to be set Burning for 2 turns.' },
  summon_hellfire: { name: 'Summon Hellfire Spirits (3rd Tier)', kind: 'summon', school: 'divine', tier: 3, mp: 18, cd: 5, target: 'cell', range: 3, summon: { id: 'fire_spirit', n: 2, turns: 5 }, desc: '3rd tier. Two spirits of hellfire rise on free cells within 3 cells and fight for you for 5 turns.' },
  infernal_smite: { name: 'Infernal Smite', kind: 'melee', school: 'divine', sp: 6, mp: 4, cd: 2, range: 1, power: 1.4, dtype: 'fire', target: 'enemy', vs: { angel: 1.6 }, requires: { melee: true }, desc: 'Needs a melee weapon. A blow wreathed in hellfire at an adjacent enemy: 140% weapon damage as fire damage, ×1.6 against angels.' },
};

// Racial class features (data/raceclass.js): one passive per race and class family.
for (const [race, fams] of Object.entries(RACE_CLASS)) for (const [fam, f] of Object.entries(fams)) {
  ABILITIES[rcId(race, fam)] = { name: f.name, kind: 'passive', school: 'racial', race, family: fam, mods: f.mods, desc: `${f.flavour} ${modsText(f.mods, TRAITS)}` };
}

// Battle statuses (combat.js applies them; the names and help text live here so the UI and skill text agree).
export const STATUS_NAMES = {
  stun: 'Stunned', sleep: 'Asleep', charm: 'Charmed', fear: 'Afraid', root: 'Rooted', slow: 'Slowed', haste: 'Hasted', poison: 'Poisoned', burn: 'Burning',
  bleed: 'Bleeding', regen: 'Regenerating', blind: 'Blinded', atk_up: 'Attack up', atk_down: 'Attack down', def_up: 'Defence up', def_down: 'Defence down',
  mdef_up: 'Magic defence up', eva_up: 'Evasion up', acc_up: 'Accuracy up', shield: 'Shielded', hidden: 'Hidden', mark: 'Marked', taunt: 'Taunted',
  guarded: 'Guarded', fortress: 'Fortress', rage: 'Rage', bless: 'Blessed', flameblade: 'Flame blade', defend: 'Defending', sunweak: 'Sunlight weakness',
  wet: 'Soaked', frozen: 'Frozen', guard: 'On guard', overwatch: 'Overwatch',
};
export const STATUS_HELP = {
  stun: 'loses their next turn', sleep: 'skips turns until damaged', charm: 'loses their turns until damaged', frozen: 'loses a turn', fear: 'runs away and deals 20% less damage',
  root: 'cannot move', slow: 'turns come 40% later, 1 less move', haste: 'turns come 50% sooner, 1 more move', poison: 'takes damage each turn', burn: 'takes fire damage each turn',
  bleed: 'takes damage each turn', regen: 'recovers HP each turn', blind: '−30 accuracy', mark: 'takes 20% more damage', taunt: 'must attack whoever taunted them',
  hidden: 'cannot be targeted from range; next attack is a sneak attack', guarded: 'attacks on them hit the guardian', fortress: 'takes half damage', bless: '+10 accuracy, +10% damage',
  rage: '+50% damage, −25% defence, fearless', flameblade: 'weapon hits add fire damage', shield: 'a barrier absorbs damage', wet: 'lightning hurts more, frost freezes, fire is dulled',
};

export function abilityName(id) { return ABILITIES[id]?.name || id; }

const DTYPE_NAME = { fire: 'Fire', cold: 'Cold', lightning: 'Lightning', acid: 'Acid', holy: 'Holy', negative: 'Negative', arcane: 'Arcane', poison: 'Poison', pierce: 'Piercing', blunt: 'Blunt', slash: 'Slashing' };
const GROUND_NAME = { fire: 'Burning ground', brambles: 'Brambles', smoke: 'Smoke', holy: 'Holy ground', unholy: 'Defiled ground' };
const pct = (v) => Math.round(v * 100) + '%';
const turnsTxt = (n) => `${n} turn${n === 1 ? '' : 's'}`;
function statusTxt(sid, val) {
  if (sid === 'atk_up') return `+${pct(val || 0.2)} damage`;
  if (sid === 'atk_down') return `−${pct(val || 0.2)} damage`;
  if (sid === 'def_up') return `+${pct(val)} defence`;
  if (sid === 'def_down') return `−${pct(val)} defence`;
  if (sid === 'mdef_up') return `+${pct(val)} magic defence`;
  if (sid === 'eva_up') return `+${val} evasion`;
  if (sid === 'acc_up') return `+${val} accuracy`;
  if (sid === 'regen') return `regain ${pct(val || 0.05)} HP per turn`;
  if (sid === 'shield') return 'barrier';
  return STATUS_NAMES[sid] || sid;
}
// The hard numbers behind a skill, generated from its data so they can never disagree with the rules:
// cost, cooldown, reach, area, damage or healing formula, statuses with chance and duration, ground effects.
export function abilityFacts(id) {
  const A = ABILITIES[id];
  if (!A) return [];
  if (A.kind === 'passive') return [A.mods?.when ? 'Passive · only while its condition holds' : 'Passive · always on'];
  const f = [];
  f.push([A.mp ? `${A.mp} MP` : '', A.sp ? `${A.sp} SP` : ''].filter(Boolean).join(' + ') || 'No cost');
  if (A.cd && A.cd < 90) f.push(`Cooldown ${turnsTxt(A.cd)}`);
  if (A.uses) f.push(`Once per battle`);
  if (A.fieldOnly) f.push('Outside battle only');
  else if (A.charge) f.push(`Charge 2–${A.range} cells`);
  else if (A.target === 'self') f.push(A.aoe ? `Everyone within ${A.aoe} cell${A.aoe > 1 ? 's' : ''} of you` : 'Yourself');
  else if (A.range === 'weapon') f.push('Weapon range');
  else f.push((A.range ?? 1) <= 1 ? 'Adjacent' : `Range ${A.range}`);
  if (A.aoe && A.target !== 'self') f.push(`Area ${2 * A.aoe + 1}×${2 * A.aoe + 1}`);
  if (A.line) f.push(`Line of ${A.line}`);
  if (A.kind === 'heal' && A.power != null && !A.revive) f.push(`Heals ${A.base || 0} + ${pct(A.power)} of Healing power`);
  else if (A.power && A.stat) f.push(`${A.base || 0} + ${pct(A.power)} of ${A.stat === 'heal' || A.school === 'divine' ? 'Healing' : A.school === 'nature' ? 'Nature' : 'Spell'} power${A.hits === 'missiles' ? ' per bolt' : ''}`);
  else if (A.power) f.push(`${pct(A.power)} weapon damage${A.hits > 1 ? ` × ${A.hits} hits` : ''}`);
  if (A.addMatk) f.push(`+ ${pct(A.addMatk)} of Spell power`);
  if (A.power && A.dtype && A.dtype !== 'weapon' && DTYPE_NAME[A.dtype]) f.push(`${DTYPE_NAME[A.dtype]} damage`);
  for (const [tag, m] of Object.entries(A.vs || {})) f.push(`×${m} vs ${tag}`);
  if (A.acc) f.push(`${A.acc > 0 ? '+' : ''}${A.acc} accuracy`);
  if (A.critBonus) f.push(`+${A.critBonus}% critical`);
  if (A.ignoreDef) f.push(`Ignores ${pct(A.ignoreDef)} of defence`);
  if (A.lifesteal) f.push(`Heals you ${pct(A.lifesteal)} of damage`);
  if (A.execute) f.push(`Kills non-bosses below ${pct(A.execute)} HP`);
  for (const [sid, ch, turns, val] of A.status || []) f.push(`${ch < 1 ? pct(ch) + ' chance: ' : ''}${statusTxt(sid, val)}, ${turnsTxt(turns)}`);
  for (const [sid, , turns, val] of A.selfStatus || []) f.push(`${A.allies ? 'You and allies' : 'You'}: ${statusTxt(sid, val)}, ${turnsTxt(turns)}`);
  if (A.cleanse) f.push(`Cures ${A.cleanse.join(', ')}`);
  if (A.ground) f.push(`${GROUND_NAME[A.ground[0]] || A.ground[0]}, ${turnsTxt(A.ground[1])}`);
  if (A.push) f.push(`Knockback ${A.push}`);
  if (A.summon) f.push(A.summon.turns >= 90 ? 'Lasts the whole battle' : `Lasts ${turnsTxt(A.summon.turns)}`);
  const R = A.requires || {};
  if (R.unarmed || R.weapon) f.push(`Needs ${[R.unarmed && 'bare fists', ...(R.weapon || [])].filter(Boolean).join(' / ')}`);
  else if (R.edged) f.push('Needs a melee blade or point');
  else if (R.melee) f.push('Needs a melee weapon');
  if (R.shield) f.push('Needs a shield');
  if (A.field && !A.fieldOnly) f.push('Also outside battle');
  return f;
}
