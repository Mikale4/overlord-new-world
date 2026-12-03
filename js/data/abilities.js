// Skills, martial arts and spells. The combat engine interprets these fields generically:
// kind melee|ranged|spell|heal|buff|debuff|summon|passive|utility; school; tier (spell tier); mp/sp cost; cd turns;
// range (cells, 'weapon' = weapon reach); minRange; aoe (radius) or line; target enemy|ally|self|cell|any;
// power x stat (atk|matk|heal) + base; dtype (weapon|fire|cold|lightning|acid|holy|negative|arcane|poison|pierce|blunt|slash);
// hits; status [[id, chance, turns, value]]; selfStatus; lifesteal; vs {tag: mult}; summon {id, n, turns}; field (usable outside battle);
// push (knock the target back n cells); charge (run in a straight line, then strike); ground [type, turns] (fire|brambles|smoke|holy left on the cells).

export const SPELL_TIER_CASTER_LEVEL = [0, 1, 4, 8, 14, 20, 28, 38, 50, 64, 80, 999];

export const ABILITIES = {
  attack: { name: 'Attack', kind: 'melee', school: 'basic', range: 'weapon', power: 1, dtype: 'weapon', target: 'enemy', desc: 'A basic attack with your weapon.' },

  // --- Martial (fighters, warriors, knights) ---
  power_strike: { name: 'Power Strike', kind: 'melee', school: 'martial', sp: 5, cd: 1, range: 'weapon', power: 1.6, dtype: 'weapon', target: 'enemy', acc: -5, desc: 'A heavy committed blow: 160% damage.' },
  shield_bash: { name: 'Shield Bash', kind: 'melee', school: 'martial', sp: 6, cd: 2, range: 1, power: 0.7, dtype: 'blunt', target: 'enemy', push: 1, status: [['stun', 0.45, 1]], requires: { shield: true }, desc: 'Strike with your shield and knock the foe back; 45% chance to stun.' },
  shove: { name: 'Shove', kind: 'melee', school: 'martial', sp: 4, cd: 2, range: 1, power: 0.6, dtype: 'blunt', target: 'enemy', push: 2, desc: 'Drive a foe back two cells. Into a wall or another body, they take extra damage and may be stunned; off a ledge, they fall.' },
  charge: { name: 'Charge', kind: 'melee', school: 'martial', sp: 6, cd: 2, range: 5, charge: true, power: 1.3, dtype: 'weapon', target: 'enemy', push: 1, desc: 'Run straight at a foe 2–5 cells away and slam into them: 130% damage and knockback. Uses your move.' },
  fortress: { name: 'Martial Art: Fortress', kind: 'buff', school: 'martial', sp: 6, cd: 3, target: 'self', selfStatus: [['fortress', 1, 1]], desc: 'A New World martial art. Halve all damage taken until your next turn.' },
  ability_boost: { name: 'Martial Art: Ability Boost', kind: 'buff', school: 'martial', sp: 8, cd: 4, target: 'self', selfStatus: [['atk_up', 1, 3, 0.25], ['acc_up', 1, 3, 10]], desc: 'Raise attack 25% and accuracy for 3 turns.' },
  cleave: { name: 'Cleave', kind: 'melee', school: 'martial', sp: 7, cd: 2, range: 1, aoe: 1, power: 1.0, dtype: 'weapon', target: 'enemy', desc: 'A wide swing that hits the target and every enemy next to it.' },
  war_cry: { name: 'War Cry', kind: 'buff', school: 'martial', sp: 8, cd: 4, target: 'self', aoe: 3, allies: true, selfStatus: [['atk_up', 1, 3, 0.15]], desc: 'You and allies within 3 cells gain +15% attack for 3 turns.' },
  taunt: { name: 'Taunt', kind: 'debuff', school: 'martial', sp: 4, cd: 2, range: 4, target: 'enemy', aoe: 1, status: [['taunt', 0.85, 2]], desc: 'Enemies around the target must attack you if they can.' },
  guard: { name: 'Guard', kind: 'buff', school: 'martial', sp: 5, cd: 2, range: 1, target: 'ally', status: [['guarded', 1, 1]], selfStatus: [['def_up', 1, 1, 0.3]], desc: 'Shield an adjacent ally: attacks against them strike you instead.' },
  whirlwind: { name: 'Whirlwind', kind: 'melee', school: 'martial', sp: 12, cd: 3, target: 'self', aoe: 1, power: 1.2, dtype: 'weapon', desc: 'Spin and strike every adjacent enemy for 120%.' },
  rage: { name: 'Berserk Rage', kind: 'buff', school: 'martial', sp: 6, cd: 5, target: 'self', selfStatus: [['rage', 1, 3]], desc: '+50% attack, -25% defence, immune to fear for 3 turns.' },
  bloodlust: { name: 'Bloodlust', kind: 'passive', school: 'martial', mods: { killHeal: 0.15 }, desc: 'Killing a foe restores 15% of your HP.' },
  instant_slash: { name: 'Martial Art: Instant Slash', kind: 'melee', school: 'martial', sp: 10, cd: 2, range: 1, power: 1.5, dtype: 'weapon', target: 'enemy', critBonus: 40, acc: 25, desc: 'A blindingly fast draw-cut with a sword: +25 accuracy, +40% critical chance.', requires: { weapon: ['sword', 'greatsword', 'dagger'] } },
  sixfold_slash: { name: 'Martial Art: Sixfold Slash', kind: 'melee', school: 'martial', sp: 22, cd: 4, range: 1, power: 0.55, hits: 6, dtype: 'weapon', target: 'enemy', desc: 'Gazef Stronoff\'s signature: six cuts at once at 55% each.', requires: { weapon: ['sword', 'greatsword'] } },
  domain: { name: 'Martial Art: Field', kind: 'passive', school: 'martial', mods: { counter: 0.35, eva: 8 }, desc: 'Your awareness fills the space around you: 35% chance to counter melee attacks.' },
  evasion: { name: 'Martial Art: Evasion', kind: 'buff', school: 'martial', sp: 5, cd: 3, target: 'self', selfStatus: [['eva_up', 1, 2, 30]], desc: '+30 evasion for 2 turns.' },
  flow_accel: { name: 'Martial Art: Flow Acceleration', kind: 'buff', school: 'martial', sp: 9, cd: 4, target: 'self', selfStatus: [['haste', 1, 2]], desc: 'Speed up your perception of time: haste for 2 turns.' },
  heavy_armor_training: { name: 'Heavy Armour Training', kind: 'passive', school: 'martial', mods: { armorPenalty: -0.5, def: 2 }, desc: 'Halves heavy armour penalties, +2 defence.' },
  weapon_mastery: { name: 'Weapon Mastery', kind: 'passive', school: 'martial', mods: { atkPct: 0.1, crit: 3 }, desc: '+10% weapon damage, +3% critical chance.' },
  smite_evil: { name: 'Smite Evil', kind: 'melee', school: 'divine', sp: 6, mp: 4, cd: 2, range: 1, power: 1.4, dtype: 'holy', target: 'enemy', vs: { undead: 1.6, demon: 1.6 }, desc: 'A holy strike, devastating against undead and demons.' },
  lay_on_hands: { name: 'Lay on Hands', kind: 'heal', school: 'divine', mp: 6, cd: 3, range: 1, target: 'ally', power: 1.4, base: 14, stat: 'heal', field: true, desc: 'Heal an adjacent ally by touch.' },
  aura_courage: { name: 'Aura of Courage', kind: 'passive', school: 'divine', mods: { immune: ['fear'], mdef: 3 }, desc: 'Immune to fear. +3 magic defence.' },
  drain_strike: { name: 'Draining Strike', kind: 'melee', school: 'necro', sp: 6, cd: 2, range: 1, power: 1.3, dtype: 'negative', lifesteal: 0.5, target: 'enemy', desc: 'Negative energy strike; half the damage heals you.' },
  dread: { name: 'Dread', kind: 'debuff', school: 'necro', sp: 6, cd: 3, target: 'self', aoe: 2, status: [['fear', 0.5, 2]], desc: 'Enemies within 2 cells may be gripped by fear.' },

  // --- Rangers, thieves, assassins, monks ---
  aimed_shot: { name: 'Aimed Shot', kind: 'ranged', school: 'martial', sp: 5, cd: 1, range: 'weapon', power: 1.5, dtype: 'weapon', target: 'enemy', acc: 20, desc: 'A careful shot: 150% damage, +20 accuracy.', requires: { weapon: ['bow'] } },
  volley: { name: 'Volley', kind: 'ranged', school: 'martial', sp: 10, cd: 3, range: 'weapon', aoe: 1, power: 0.8, dtype: 'weapon', target: 'cell', desc: 'Rain arrows on an area.', requires: { weapon: ['bow'] } },
  hunters_mark: { name: 'Hunter\'s Mark', kind: 'debuff', school: 'martial', sp: 3, cd: 2, range: 8, target: 'enemy', status: [['mark', 1, 3]], desc: 'Marked target takes +20% damage for 3 turns.' },
  pinning_shot: { name: 'Pinning Shot', kind: 'ranged', school: 'martial', sp: 6, cd: 2, range: 'weapon', power: 0.9, dtype: 'weapon', target: 'enemy', status: [['root', 0.7, 2]], desc: 'Pin the target to the ground (root).', requires: { weapon: ['bow'] } },
  backstab: { name: 'Backstab', kind: 'melee', school: 'martial', sp: 5, cd: 1, range: 1, power: 1.4, dtype: 'weapon', target: 'enemy', backBonus: 1.0, desc: 'Strike from behind for double the bonus (from the side or rear).' },
  poison_blade: { name: 'Poisoned Blade', kind: 'melee', school: 'martial', sp: 5, cd: 2, range: 1, power: 0.9, dtype: 'weapon', target: 'enemy', status: [['poison', 0.85, 3, 4]], desc: 'Coat your blade: strong poison over 3 turns.' },
  smoke_bomb: { name: 'Smoke Bomb', kind: 'buff', school: 'martial', sp: 6, cd: 4, target: 'self', aoe: 1, ground: ['smoke', 2], selfStatus: [['hidden', 1, 2]], desc: 'Fill the cells around you with smoke for 2 turns. Nobody inside can be targeted from range; you vanish and your next attack is a sneak attack.' },
  steal: { name: 'Pickpocket', kind: 'melee', school: 'martial', sp: 4, cd: 3, range: 1, power: 0, target: 'enemy', steal: true, desc: 'Lift coin or an item from an enemy.' },
  assassinate: { name: 'Assassinate', kind: 'melee', school: 'martial', sp: 14, cd: 4, range: 1, power: 2.2, dtype: 'weapon', target: 'enemy', execute: 0.3, desc: '220% damage; instantly kills a non-boss below 30% HP.' },
  shadow_step: { name: 'Shadow Step', kind: 'utility', school: 'martial', sp: 8, cd: 3, range: 6, target: 'enemy', teleportBehind: true, selfStatus: [['hidden', 1, 1]], desc: 'Step through shadow to the cell behind an enemy.' },
  ki_strike: { name: 'Ki Strike', kind: 'melee', school: 'ki', sp: 5, cd: 1, range: 1, power: 1.3, dtype: 'blunt', target: 'enemy', ignoreDef: 0.5, desc: 'An open-palm strike that ignores half of armour.' },
  flurry: { name: 'Flurry of Blows', kind: 'melee', school: 'ki', sp: 8, cd: 2, range: 1, power: 0.5, hits: 4, dtype: 'blunt', target: 'enemy', desc: 'Four rapid strikes.' },
  iron_body: { name: 'Iron Body', kind: 'buff', school: 'ki', sp: 6, cd: 3, target: 'self', selfStatus: [['def_up', 1, 3, 0.6], ['regen', 1, 3, 0.04]], desc: 'Harden your body: +60% defence and light regeneration.' },
  unarmored: { name: 'Unarmoured Discipline', kind: 'passive', school: 'ki', mods: { unarmoredDef: 1, move: 1 }, desc: 'Without body armour you add WIS/3 to defence and move +1.' },

  // --- Arcane spells (tiered) ---
  magic_arrow: { name: 'Magic Arrow', kind: 'spell', school: 'arcane', tier: 1, mp: 4, range: 7, power: 0.35, base: 4, stat: 'matk', dtype: 'arcane', target: 'enemy', hits: 'missiles', sure: true, desc: '1st tier. Homing bolts that never miss; one more bolt for every 4 caster levels (max 5).' },
  frost_ray: { name: 'Frost Ray', kind: 'spell', school: 'arcane', tier: 2, mp: 7, range: 6, power: 0.6, base: 7, stat: 'matk', dtype: 'cold', target: 'enemy', status: [['slow', 0.7, 2]], desc: '2nd tier. A beam of killing cold that slows. Freezes anyone soaked by water or rain solid.' },
  sleep: { name: 'Sleep', kind: 'spell', school: 'arcane', tier: 1, mp: 5, cd: 2, range: 6, target: 'enemy', aoe: 1, status: [['sleep', 0.6, 2]], desc: '1st tier. Put creatures in an area to sleep; damage wakes them.' },
  magic_shield: { name: 'Lesser Magic Shield', kind: 'buff', school: 'arcane', tier: 1, mp: 5, cd: 2, range: 5, target: 'ally', status: [['shield', 1, 3, 'matk1']], field: false, desc: '1st tier. A barrier that absorbs damage.' },
  light: { name: 'Continual Light', kind: 'utility', school: 'arcane', tier: 1, mp: 2, target: 'self', field: true, fieldOnly: true, lightSpell: true, desc: '1st tier. Conjure light around you for several hours.' },
  charm_person: { name: 'Charm Person', kind: 'spell', school: 'arcane', tier: 1, mp: 6, cd: 3, range: 4, target: 'enemy', status: [['charm', 0.45, 2]], vsTag: ['human', 'demihuman'], desc: '1st tier. A humanoid may be charmed and lose its turns.' },
  acid_arrow: { name: 'Acid Arrow', kind: 'spell', school: 'arcane', tier: 2, mp: 8, range: 7, power: 0.7, base: 8, stat: 'matk', dtype: 'acid', target: 'enemy', status: [['def_down', 0.7, 3, 0.3]], desc: '2nd tier. Acid that eats armour.' },
  invisibility: { name: 'Invisibility', kind: 'buff', school: 'arcane', tier: 2, mp: 8, cd: 4, range: 4, target: 'ally', status: [['hidden', 1, 3]], desc: '2nd tier. An ally becomes unseen until they act.' },
  fireball: { name: 'Fireball', kind: 'spell', school: 'arcane', tier: 3, mp: 14, cd: 1, range: 7, aoe: 1, power: 0.9, base: 14, stat: 'matk', dtype: 'fire', target: 'cell', ground: ['fire', 2], status: [['burn', 0.4, 2, 4]], desc: '3rd tier. An exploding ball of flame that leaves the ground burning for 2 turns. The peak of most human casters.' },
  lightning: { name: 'Lightning', kind: 'spell', school: 'arcane', tier: 3, mp: 13, cd: 1, range: 8, line: 8, power: 0.95, base: 14, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '3rd tier. A bolt that pierces every creature in a line.' },
  haste: { name: 'Haste', kind: 'buff', school: 'arcane', tier: 3, mp: 12, cd: 3, range: 5, target: 'ally', status: [['haste', 1, 3]], desc: '3rd tier. An ally moves and acts faster.' },
  fly: { name: 'Fly', kind: 'utility', school: 'arcane', tier: 3, mp: 10, target: 'self', field: true, fieldOnly: true, flySpell: true, desc: '3rd tier. Rise and glide for a short while (out of battle).' },
  dragon_lightning: { name: 'Dragon Lightning', kind: 'spell', school: 'arcane', tier: 5, mp: 26, cd: 2, range: 9, line: 10, power: 1.2, base: 30, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '5th tier. A coiling dragon of lightning. Beyond almost every human alive.' },
  teleportation: { name: 'Teleportation', kind: 'utility', school: 'arcane', tier: 5, mp: 30, target: 'self', field: true, fieldOnly: true, desc: '5th tier. (Planned: fast travel between known places. Not yet usable.)', unfinished: true },
  chain_dragon_lightning: { name: 'Chain Dragon Lightning', kind: 'spell', school: 'arcane', tier: 7, mp: 45, cd: 2, range: 10, aoe: 2, power: 1.5, base: 60, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '7th tier.' },
  reality_slash: { name: 'Reality Slash', kind: 'spell', school: 'arcane', tier: 10, mp: 90, cd: 3, range: 10, power: 3, base: 300, stat: 'matk', dtype: 'arcane', target: 'enemy', sure: true, desc: '10th tier. Cuts space itself.' },

  // --- Divine ---
  light_healing: { name: 'Light Healing', kind: 'heal', school: 'divine', tier: 1, mp: 5, range: 5, power: 0.8, base: 10, stat: 'heal', target: 'ally', field: true, desc: '1st tier. Close a wound.' },
  consecrate: { name: 'Consecrate', kind: 'buff', school: 'divine', tier: 2, mp: 7, cd: 4, range: 5, target: 'cell', aoe: 1, ground: ['holy', 3], desc: '2nd tier. Sanctify the ground for 3 turns: allies standing on it heal each turn, undead on it burn.' },
  bless: { name: 'Bless', kind: 'buff', school: 'divine', tier: 1, mp: 5, cd: 3, target: 'self', aoe: 3, allies: true, selfStatus: [['bless', 1, 3]], desc: '1st tier. Allies within 3 cells gain accuracy and attack.' },
  holy_smite: { name: 'Holy Smite', kind: 'spell', school: 'divine', tier: 1, mp: 5, range: 6, power: 0.6, base: 7, stat: 'heal', dtype: 'holy', target: 'enemy', vs: { undead: 1.5, demon: 1.5 }, desc: '1st tier. Holy light burns the wicked; strong against undead.' },
  middle_cure: { name: 'Middle Cure Wounds', kind: 'heal', school: 'divine', tier: 2, mp: 9, range: 5, power: 1.3, base: 22, stat: 'heal', target: 'ally', field: true, desc: '2nd tier. A stronger heal.' },
  cure_toxin: { name: 'Cure Toxin', kind: 'heal', school: 'divine', tier: 2, mp: 5, range: 5, power: 0.2, base: 4, stat: 'heal', target: 'ally', cleanse: ['poison', 'burn', 'bleed', 'blind'], field: true, desc: '2nd tier. Purge poison, burns, bleeding and blindness.' },
  protection: { name: 'Protection Energy', kind: 'buff', school: 'divine', tier: 2, mp: 8, cd: 2, range: 5, target: 'ally', status: [['def_up', 1, 3, 0.35], ['mdef_up', 1, 3, 0.35]], desc: '2nd tier. +35% defence and magic defence.' },
  summon_angel: { name: 'Summon Angel (3rd Tier)', kind: 'summon', school: 'divine', tier: 3, mp: 18, cd: 5, target: 'cell', range: 3, summon: { id: 'archangel_flame', n: 1, turns: 5 }, desc: '3rd tier. Call an Archangel Flame to fight for you for 5 turns.' },
  turn_undead: { name: 'Turn Undead', kind: 'spell', school: 'divine', tier: 3, mp: 14, cd: 3, target: 'self', aoe: 3, power: 1.0, base: 18, stat: 'heal', dtype: 'holy', onlyTag: 'undead', status: [['fear', 0.6, 2]], desc: '3rd tier. Holy power blasts all undead within 3 cells.' },
  mass_cure: { name: 'Mass Cure Wounds', kind: 'heal', school: 'divine', tier: 4, mp: 20, cd: 3, target: 'self', aoe: 3, allies: true, power: 1.0, base: 20, stat: 'heal', field: true, desc: '4th tier. Heal all allies within 3 cells.' },
  raise_dead: { name: 'Raise Dead', kind: 'heal', school: 'divine', tier: 5, mp: 40, cd: 6, range: 1, target: 'ally', revive: 0.3, field: true, desc: '5th tier. Return a fallen ally to life (costs them vitality).' },
  heal: { name: 'Heal', kind: 'heal', school: 'divine', tier: 6, mp: 45, cd: 2, range: 5, power: 3, base: 120, stat: 'heal', target: 'ally', field: true, desc: '6th tier. Near-total restoration.' },

  // --- Nature ---
  entangle: { name: 'Entangle', kind: 'spell', school: 'nature', tier: 1, mp: 5, cd: 2, range: 6, aoe: 1, target: 'cell', ground: ['brambles', 3], status: [['root', 0.65, 2]], desc: '1st tier. Roots seize everything in an area, and thorny brambles stay for 3 turns: slow to cross, cutting, and they burn if fire touches them.' },
  thorn_lash: { name: 'Thorn Lash', kind: 'spell', school: 'nature', tier: 1, mp: 3, range: 4, power: 0.45, base: 5, stat: 'matk', dtype: 'pierce', target: 'enemy', status: [['bleed', 0.4, 2, 3]], desc: '1st tier. A whip of thorns.' },
  barkskin: { name: 'Barkskin', kind: 'buff', school: 'nature', tier: 2, mp: 7, cd: 3, range: 4, target: 'ally', status: [['def_up', 1, 4, 0.4]], desc: '2nd tier. Skin hard as bark.' },
  summon_wolf: { name: 'Summon Beast: Wolf', kind: 'summon', school: 'nature', tier: 2, mp: 10, cd: 5, target: 'cell', range: 3, summon: { id: 'wolf', n: 1, turns: 5 }, desc: '2nd tier. A wolf answers your call for 5 turns.' },
  call_lightning: { name: 'Call Lightning', kind: 'spell', school: 'nature', tier: 3, mp: 13, cd: 1, range: 8, aoe: 1, power: 0.85, base: 13, stat: 'matk', dtype: 'lightning', target: 'cell', desc: '3rd tier. Lightning from a clear sky.' },
  regrowth: { name: 'Regrowth', kind: 'heal', school: 'nature', tier: 2, mp: 8, range: 5, target: 'ally', power: 0.5, base: 8, stat: 'heal', status: [['regen', 1, 3, 0.06]], field: true, desc: '2nd tier. Heal now and over 3 turns.' },

  // --- Necromancy ---
  touch_of_undeath: { name: 'Touch of Undeath', kind: 'spell', school: 'necro', tier: 1, mp: 4, range: 1, power: 0.6, base: 8, stat: 'matk', dtype: 'negative', target: 'enemy', status: [['slow', 0.5, 2]], desc: '1st tier. A chilling touch of negative energy.' },
  fear: { name: 'Fear', kind: 'spell', school: 'necro', tier: 2, mp: 7, cd: 2, range: 6, aoe: 1, target: 'cell', status: [['fear', 0.6, 2]], desc: '2nd tier. Terror grips those in an area.' },
  summon_skeleton: { name: 'Summon Undead (2nd Tier)', kind: 'summon', school: 'necro', tier: 2, mp: 10, cd: 4, target: 'cell', range: 3, summon: { id: 'skeleton_warrior', n: 1, turns: 6 }, desc: '2nd tier. A skeleton warrior serves you for 6 turns.' },
  animate_dead: { name: 'Animate Dead', kind: 'summon', school: 'necro', tier: 3, mp: 12, cd: 3, target: 'corpse', range: 5, summon: { id: 'zombie', n: 1, turns: 99, fromCorpse: true }, desc: '3rd tier. Raise a fallen enemy as your zombie for the rest of the battle.' },
  negative_burst: { name: 'Negative Burst', kind: 'spell', school: 'necro', tier: 4, mp: 24, cd: 3, target: 'self', aoe: 2, power: 1.0, base: 26, stat: 'matk', dtype: 'negative', desc: 'A wave of negative energy around you. Heals other undead.' },
  create_death_knight: { name: 'Create Undead: Death Knight', kind: 'summon', school: 'necro', mp: 0, sp: 0, cd: 99, uses: 1, target: 'cell', range: 3, summon: { id: 'death_knight', n: 1, turns: 99 }, desc: 'Racial skill. Raise a Death Knight, once per battle.' },

  // --- Summoner / battle mage / beast tamer ---
  summon_spirit: { name: 'Summon Spirit', kind: 'summon', school: 'arcane', tier: 2, mp: 10, cd: 4, target: 'cell', range: 3, summon: { id: 'fire_spirit', n: 1, turns: 5 }, desc: '2nd tier. Bind a fire spirit for 5 turns.' },
  arcane_strike: { name: 'Arcane Strike', kind: 'melee', school: 'arcane', mp: 5, sp: 3, cd: 1, range: 1, power: 1.2, base: 0, dtype: 'arcane', target: 'enemy', addMatk: 0.6, desc: 'Weapon and spell together: adds 60% of magic attack.' },
  enchant_weapon: { name: 'Flame Blade', kind: 'buff', school: 'arcane', mp: 8, cd: 4, target: 'self', selfStatus: [['flameblade', 1, 3]], desc: 'Your weapon burns: attacks deal extra fire damage for 3 turns.' },
  beast_command: { name: 'Beast Command', kind: 'buff', school: 'nature', sp: 6, cd: 3, range: 6, target: 'ally', onlyTag: 'beast', status: [['atk_up', 1, 3, 0.35], ['haste', 1, 2]], desc: 'Drive an allied beast into a frenzy.' },

  // --- Racial ---
  blood_drain: { name: 'Blood Drain', kind: 'melee', school: 'racial', sp: 5, cd: 2, range: 1, power: 1.1, dtype: 'weapon', lifesteal: 0.6, target: 'enemy', desc: 'Vampire. Bite and drink: heal 60% of damage.' },
  charm_gaze: { name: 'Charming Gaze', kind: 'debuff', school: 'racial', mp: 6, cd: 4, range: 3, target: 'enemy', status: [['charm', 0.5, 2]], desc: 'Vampire. Your eyes bewitch a living target.' },
  mist_form: { name: 'Mist Form', kind: 'buff', school: 'racial', mp: 8, cd: 5, target: 'self', selfStatus: [['eva_up', 1, 2, 50]], desc: 'Vampire. Partly dissolve into mist: +50 evasion.' },
  bone_armor: { name: 'Bone Carapace', kind: 'passive', school: 'racial', mods: { def: 2 }, desc: 'Skeleton. +2 defence.' },
  undead_fortitude: { name: 'Undead Fortitude', kind: 'passive', school: 'racial', mods: { hpPct: 0.1 }, desc: '+10% maximum HP.' },
  infectious_bite: { name: 'Infectious Bite', kind: 'melee', school: 'racial', sp: 4, cd: 2, range: 1, power: 0.9, dtype: 'weapon', target: 'enemy', status: [['poison', 0.75, 3, 3]], desc: 'Zombie. A filthy bite that poisons.' },
  hellflame: { name: 'Hellflame', kind: 'spell', school: 'racial', mp: 7, cd: 1, range: 5, power: 0.7, base: 9, stat: 'matk', dtype: 'fire', target: 'enemy', status: [['burn', 0.5, 2, 4]], desc: 'Demon. Infernal fire.' },
  fear_aura: { name: 'Aura of Despair', kind: 'debuff', school: 'racial', mp: 8, cd: 4, target: 'self', aoe: 2, status: [['fear', 0.45, 2], ['atk_down', 0.6, 2, 0.2]], desc: 'Weaken and terrify nearby enemies.' },
  holy_light: { name: 'Radiance', kind: 'spell', school: 'racial', mp: 6, cd: 1, range: 6, power: 0.6, base: 8, stat: 'heal', dtype: 'holy', target: 'enemy', vs: { undead: 1.5, demon: 1.5 }, desc: 'Angel. A beam of holy light.' },
  wing_shelter: { name: 'Wing Shelter', kind: 'buff', school: 'racial', mp: 6, cd: 3, range: 1, target: 'ally', status: [['shield', 1, 2, 'heal1']], desc: 'Angel. Shelter an ally beneath your wings.' },
  chitin: { name: 'Hardened Chitin', kind: 'passive', school: 'racial', mods: { def: 3, resist: { slash: 0.85 } }, desc: 'Insectoid. +3 defence, slashing damage -15%.' },
  mandible: { name: 'Mandible Crush', kind: 'melee', school: 'racial', sp: 5, cd: 2, range: 1, power: 1.4, dtype: 'pierce', target: 'enemy', ignoreDef: 0.3, desc: 'Insectoid. Crushing bite.' },
  mimic: { name: 'Perfect Mimicry', kind: 'passive', school: 'racial', mods: { cha: 2 }, desc: 'Doppelganger. +2 CHA; harder to see through.' },
  overclock: { name: 'Overclock', kind: 'buff', school: 'racial', sp: 6, cd: 4, target: 'self', selfStatus: [['haste', 1, 2], ['atk_up', 1, 2, 0.2]], desc: 'Automaton. Run your gears past safe limits.' },
  dirty_trick: { name: 'Dirty Trick', kind: 'melee', school: 'racial', sp: 3, cd: 2, range: 1, power: 0.5, dtype: 'weapon', target: 'enemy', status: [['blind', 0.7, 2]], desc: 'Goblin. Sand in the eyes.' },
  war_shout: { name: 'Goblin War Shout', kind: 'buff', school: 'racial', sp: 6, cd: 4, target: 'self', aoe: 3, allies: true, selfStatus: [['atk_up', 1, 3, 0.2]], desc: 'Hobgoblin. Rally your allies.' },
  brutal_swing: { name: 'Brutal Swing', kind: 'melee', school: 'racial', sp: 6, cd: 2, range: 1, power: 1.7, dtype: 'weapon', target: 'enemy', acc: -10, push: 1, desc: 'Orc. A crushing overhead blow that sends the foe flying.' },
  tail_sweep: { name: 'Tail Sweep', kind: 'melee', school: 'racial', sp: 5, cd: 2, target: 'self', aoe: 1, power: 0.8, dtype: 'blunt', status: [['slow', 0.5, 1]], desc: 'Lizardman. Sweep everything around you.' },
  regenerate: { name: 'Regenerate', kind: 'buff', school: 'racial', sp: 6, cd: 4, target: 'self', selfStatus: [['regen', 1, 3, 0.08]], desc: 'Lizardman. Close wounds over 3 turns.' },

  // --- Monster-only ---
  bite: { name: 'Bite', kind: 'melee', school: 'monster', range: 1, power: 1, dtype: 'pierce', target: 'enemy', desc: 'Teeth.' },
  howl: { name: 'Howl', kind: 'buff', school: 'monster', sp: 4, cd: 4, target: 'self', aoe: 3, allies: true, selfStatus: [['atk_up', 1, 2, 0.2]], desc: 'Rally the pack.' },
  tail_lash: { name: 'Tail Lash', kind: 'melee', school: 'monster', sp: 8, cd: 2, range: 3, line: 3, power: 1.2, dtype: 'blunt', target: 'cell', status: [['stun', 0.3, 1]], desc: 'A whip-like tail lashes across a line.' },
  undying: { name: 'Undying', kind: 'passive', school: 'monster', mods: { undying: 1 }, desc: 'Survives one lethal blow with 1 HP.' },
  summon_bones: { name: 'Summon Skeletons', kind: 'summon', school: 'monster', mp: 8, cd: 3, target: 'cell', range: 3, summon: { id: 'skeleton', n: 2, turns: 99 }, desc: 'Raise skeletons from the ground.' },
  summon_dragon: { name: 'Summon Skeletal Dragon', kind: 'summon', school: 'monster', mp: 30, cd: 99, uses: 1, target: 'cell', range: 3, summon: { id: 'skeletal_dragon', n: 1, turns: 99 }, desc: 'The Orb of Death calls a skeletal dragon.' },
  stinger: { name: 'Stiletto Thrust', kind: 'melee', school: 'monster', sp: 6, cd: 1, range: 1, power: 1.6, dtype: 'pierce', critBonus: 30, target: 'enemy', desc: 'Clementine\'s favoured thrust.' },
  nullify: { name: 'Upper Tier Physical Nullification', kind: 'passive', school: 'monster', mods: { nullify: 60 }, desc: 'Attacks from beings below level 60 cannot harm this creature.' },
  regen_troll: { name: 'Troll Regeneration', kind: 'passive', school: 'monster', mods: { regen: 0.06 }, desc: 'Regenerates 6% HP each turn unless burned.' },
  magic_immunity: { name: 'Magic Immunity (6th Tier)', kind: 'passive', school: 'monster', mods: { spellImmune: 6 }, desc: 'Spells of 6th tier and below have no effect.' },
};

export function abilityName(id) { return ABILITIES[id]?.name || id; }
