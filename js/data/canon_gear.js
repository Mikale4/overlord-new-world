// Equipment from the story. Every piece here is named in Overlord's light novels (or the guides drawn from them),
// with what the story says it does turned into rules that really run in this game. Where the story gives a name
// but no effect, the effect is this game's guess and the description says so; every number is this game's.
//
// Extra fields this file uses (character.js derived/itemStats, combat.js):
//   canon: true              from the story
//   grade: 'Divine'          its item class in YGGDRASIL or the New World (shown on the item card)
//   holder: '...'            who has it in the story
//   grants: [ability ids]    abilities you can use while it is worn, whatever your classes and spell tier
//   charges: n               a grant that can be used n times in all, then the item is spent (Shooting Star)
//   worldItem: true          a World Item: its wearer is untouched by other World Items' powers
//   mods.ignoreDef: 0.6      every weapon blow ignores that much of the target's Defence
//   mods.thrall: 1           in battle you act on your own, beyond your orders (the Crown of Wisdom)
//   cursed: 'breaks'         taking it off destroys it
//   boneArmour: true         each victory worn takes 1 Intelligence for good and hardens it (White Dragon Bone)
//   avarice: true            stores the experience its wearer earns; Generosity pours it into anyone
// Who carries each piece, and so how you get it, is in data/treasure.js (CANON_HOLDERS and the rest).

export function defineCanonGear(add, W) {
  const wpn = (id, kind, { w, ...o }) => add(id, { type: 'weapon', slot: 'main', kind, weapon: { ...W[kind], ...(w || {}) }, weight: W[kind].weight, canon: true, ...o });
  const gear = (id, o) => add(id, { canon: true, weight: 0, ...o });

  // ---------------------------------------------------------------- the Re-Estize Kingdom's treasures
  // Five treasures, one lost long ago. The Guardian Armour and the Gauntlets of Endurance are in data/gear.js.
  wpn('razor_edge', 'longsword', { name: 'Razor Edge', dmg: [15, 30], mods: { ignoreDef: 0.6 }, value: 220000, lvl: 32, rarity: 'legend', grade: 'Kingdom treasure', holder: 'Gazef Stronoff, then Brain Unglaus, then Climb',
    vis: { weapon: 'sword', metal: 'mithril' },
    desc: 'One of the Re-Estize Kingdom\'s treasures: a sword sharp enough that armour and protective magic barely slow it. Gazef Stronoff carried it at the Katze Plains. Every weapon blow ignores 60% of the target\'s Defence.' });
  gear('amulet_immortality', { name: 'Amulet of Immortality', type: 'acc', slot: 'acc', hpPct: 0.05, mods: { regen: 0.05 }, value: 150000, lvl: 30, rarity: 'legend', grade: 'Kingdom treasure', holder: 'Gazef Stronoff',
    desc: 'One of the Kingdom\'s treasures (some translations call it the Undying Talisman). It keeps closing its wearer\'s wounds: 5% of max HP back at the start of each of your turns, and +5% max HP.' });

  // ---------------------------------------------------------------- the New World
  gear('rigrits_ring', { name: 'Rigrit\'s Ring', type: 'acc', slot: 'acc', def: 1, grants: ['rigrit_surge'], value: 60000, lvl: 16, rarity: 'legend', grade: 'New World', holder: 'Gazef Stronoff, who gave it to Climb',
    desc: 'A silver ring set with an emerald, made by Rigrit Bers Caurau of the Thirteen Heroes. Its wild magic pushes a fighter past their limit for a short while. Once a battle: Surge (+30% damage and +20% Defence for 3 turns).' });
  gear('orb_of_death', { name: 'Orb of Death', type: 'acc', slot: 'acc', matk: 8, mp: 20, mods: { dmgType: { negative: 0.25 } }, grants: ['summon_skeleton', 'animate_dead'], value: 90000, lvl: 20, rarity: 'legend', grade: 'Intelligent Item', holder: 'Khajit Dale Badantel, then Ainz Ooal Gown',
    desc: 'A black orb with a mind of its own that wants the living dead. Khajit Dale Badantel used it to raise the E-Rantel cemetery. It strengthens command over the undead and stores negative energy: +25% negative damage, Spell power +8, Max MP +20, and you can cast Summon Undead (2nd Tier) and Animate Dead from it.' });
  gear('sealing_crystal', { name: 'Magic Sealing Crystal', type: 'consumable', stack: true, use: { cast: 'summon_dominion', battle: true }, value: 80000, rarity: 'legend', grade: 'YGGDRASIL', holder: 'Nigun Grid Luin',
    desc: 'A crystal from YGGDRASIL holding one high-tier spell. The Theocracy gave Nigun Grid Luin one sealed with a Dominion Authority, his last card at Carne Village. Break it and the angel fights for you for 6 turns. One use.' });
  gear('crown_wisdom', { name: 'Crown of Wisdom', type: 'head', slot: 'head', matk: 12, mp: 30, mdef: 4, mods: { thrall: 1 }, grants: ['undead_army'], cursed: 'breaks', value: 120000, lvl: 18, rarity: 'legend', grade: 'Theocracy treasure', holder: 'The Slane Theocracy, stolen by Clementine',
    desc: 'The Slane Theocracy\'s treasure, which turns its wearer into a vessel for high-tier magic and takes their will. Clementine stole it; Khajit put it on Nfirea Bareare to cast Undead Army. Spell power +12, Max MP +30, and Undead Army once a battle. While you wear it you act on your own in battle (it plays you), and taking it off breaks it.' });
  wpn('frost_pain', 'longsword', { name: 'Frost Pain', dmg: [8, 15], extra: ['cold', 6], onHit: ['slow', 0.25, 2], grants: ['icy_burst'], value: 30000, lvl: 14, rarity: 'legend', grade: 'Lizardman treasure', holder: 'Zaryusu Shasha',
    vis: { weapon: 'sword', metal: 'frost' },
    desc: 'One of the lizardmen\'s four treasures, an ice-blue blade carried by Zaryusu Shasha. +6 cold damage per hit and a 25% chance to Slow. Icy Burst three times a battle (cold around you). The story calls it an ice blade; the numbers and the burst here are this game\'s.' });
  gear('white_dragon_bone', { name: 'White Dragon Bone', type: 'armor', slot: 'body', def: 12, wc: 'heavy', mdef: 2, boneArmour: true, value: 40000, weight: 6, lvl: 16, rarity: 'legend', grade: 'Lizardman treasure', holder: 'Kyuku Zuzu, chief of the Razor Tails',
    vis: { armor: 'plate', armorCol: 0xe8e4d8 },
    desc: 'One of the lizardmen\'s four treasures, armour carved from a white dragon\'s bones. It feeds on its wearer\'s mind: every battle you win in it takes 1 Intelligence from you for good (not below 3) and makes it 2 Defence harder for you (up to +16).' });
  gear('great_wine_pot', { name: 'Great Wine Pot', type: 'consumable', use: { sp: 15, heal: 5, field: true, food: true, keep: true }, value: 25000, rarity: 'legend', grade: 'Lizardman treasure', holder: 'the Dragon Tusk tribe',
    desc: 'One of the lizardmen\'s four treasures, a pot that never runs dry of strong drink. Drink from it as often as you like: +15 SP and 5 HP each time, and the pot stays.' });

  // the Black Knight of the Thirteen Heroes carried four Swords of Darkness. Lakyus of Blue Rose has Kilineiram; the
  // story does not say where the other three are, or what each does (the third, Crocdabal, is in data/gear.js)
  wpn('kilineiram', 'longsword', { name: 'Demon Sword Kilineiram', dmg: [14, 28], extra: ['negative', 6], grants: ['dark_blade_impact'], value: 180000, lvl: 30, rarity: 'legend', grade: 'Sword of Darkness', holder: 'Lakyus Alvein Dale Aindra of Blue Rose',
    vis: { weapon: 'sword', metal: 'dark' },
    desc: 'One of the four Swords of Darkness, the black sword Lakyus of Blue Rose fights with. She pours her strength through it in a single blast of darkness. +6 negative damage per hit, and Dark Blade Mega Impact (a crushing blow that hits everyone next to the target).' });
  wpn('sfeiz', 'longsword', { name: 'Sfeiz', dmg: [14, 29], extra: ['negative', 6], onHit: ['fear', 0.2, 1], value: 160000, lvl: 34, rarity: 'legend', grade: 'Sword of Darkness', holder: 'lost since the Thirteen Heroes',
    vis: { weapon: 'sword', metal: 'dark' },
    desc: 'One of the four Swords of Darkness, lost since the Black Knight\'s day. The story names it and no more: its powers here are this game\'s. +6 negative damage per hit, and a 20% chance to Frighten.' });
  wpn('hyumilis', 'longsword', { name: 'Hyumilis', dmg: [13, 28], w: { crit: 14 }, extra: ['negative', 6], onHit: ['blind', 0.2, 1], value: 160000, lvl: 34, rarity: 'legend', grade: 'Sword of Darkness', holder: 'lost since the Thirteen Heroes',
    vis: { weapon: 'sword', metal: 'dark' },
    desc: 'One of the four Swords of Darkness, lost since the Black Knight\'s day. The story names it and no more: its powers here are this game\'s. +6 negative damage per hit, +14% critical chance, and a 20% chance to Blind.' });
  // Gagaran of Blue Rose
  wpn('fel_iron', 'greataxe', { name: 'Fel Iron', dmg: [16, 30], w: { dtype: 'pierce' }, mods: { atkPct: 0.1 }, onHit: ['stun', 0.15, 1], value: 120000, lvl: 30, rarity: 'legend', grade: 'Adamantite gear', holder: 'Gagaran of Blue Rose',
    vis: { weapon: 'greataxe', metal: 'dark' },
    desc: 'Gagaran\'s huge war pick. A spike that goes through plate: +10% damage, and a 15% chance to Stun. The story names it; the powers here are this game\'s.' });
  gear('gaze_bane', { name: 'Gaze Bane', type: 'armor', slot: 'body', def: 26, wc: 'heavy', mdef: 4, mods: { immune: ['charm', 'fear'] }, value: 120000, weight: 8, lvl: 30, rarity: 'legend', grade: 'Adamantite gear', holder: 'Gagaran of Blue Rose',
    vis: { armor: 'plate', armorCol: 0x5a4a3a },
    desc: 'Gagaran\'s armour. Going by its name, it shields the wearer from gazes that bewitch or terrify: immune to Charm and Fear. The story names it; that power is this game\'s reading of the name.' });

  // ---------------------------------------------------------------- the Great Tomb of Nazarick (YGGDRASIL)
  wpn('spuit_lance', 'spear', { name: 'Spuit Lance', dmg: [26, 44], eva: -8, mods: { drain: 0.3 }, value: 900000, lvl: 60, rarity: 'divine', grade: 'Divine', holder: 'Shalltear Bloodfallen (a gift from Peroroncino)',
    vis: { weapon: 'spear', metal: 'spuit' },
    desc: 'Shalltear Bloodfallen\'s lance, made for her by Peroroncino. It heals its wielder in proportion to the damage it deals, but it is clumsy to move with. 30% of the damage you deal with weapons comes back as HP; −8 Evasion.' });
  gear('shalltear_plate', { name: 'Shalltear\'s Armour', type: 'armor', slot: 'body', def: 40, wc: 'heavy', mdef: 8, value: 700000, weight: 8, lvl: 55, rarity: 'divine', grade: 'Legendary', holder: 'Shalltear Bloodfallen',
    vis: { armor: 'plate', armorCol: 0xa01828 },
    desc: 'The crimson full plate Shalltear Bloodfallen puts on for real fights. The story ranks it Legendary but does not say what it does: here it is simply very hard armour.' });
  gear('hermes_trismegistus', { name: 'Hermes Trismegistus', type: 'armor', slot: 'body', def: 44, wc: 'heavy', mdef: 6, resist: { slash: 0.6, pierce: 0.6, blunt: 0.6 }, value: 1200000, weight: 8, lvl: 70, rarity: 'divine', grade: 'Divine', holder: 'Albedo',
    vis: { armor: 'plate', armorCol: 0x1a1a22 },
    desc: 'Albedo\'s black full plate, which turns physical blows aside. 40% less damage from slashing, piercing and crushing attacks.' });
  wpn('bardiche_3f', 'halberd', { name: '3F', dmg: [28, 48], mods: { atkPct: 0.15 }, value: 800000, lvl: 65, rarity: 'divine', grade: 'Divine', holder: 'Albedo',
    vis: { weapon: 'halberd', metal: 'bardiche' },
    desc: 'Albedo\'s bardiche. The story names it and shows her cutting through anything in her way with it; +15% damage is this game\'s.' });
  wpn('ginnungagap', 'wand', { name: 'Ginnungagap', dmg: [4, 8], matk: 30, grants: ['ginnungagap_rift'], worldItem: true, value: 5000000, lvl: 80, rarity: 'world', grade: 'World Item', holder: 'Albedo',
    vis: { weapon: 'wand', metal: 'dark' },
    desc: 'A World Item, the staff Albedo was entrusted with. It cannot be destroyed, and its power is meant for places and things, not people: its bolt is weak, but Primordial Rift tears open a 7×7 area. Its wearer is untouched by other World Items\' powers.' });
  wpn('god_slaying_blade', 'greatsword', { name: 'God Slaying Emperor Blade', dmg: [34, 58], mods: { bane: { angel: 0.5, demon: 0.25 } }, value: 1100000, lvl: 75, rarity: 'divine', grade: 'Divine', holder: 'Cocytus (a gift from Warrior Takemikazuchi)',
    vis: { weapon: 'greatsword', metal: 'frost' },
    desc: 'A Divine-class blade Warrior Takemikazuchi left to Cocytus. Going by its name, it is made to kill gods: +50% damage to angels and +25% to demons (that reading is this game\'s).' });
  wpn('takemikazuchi_mk8', 'katana', { name: 'Takemikazuchi MK 8', dmg: [26, 46], extra: ['lightning', 12], value: 1100000, lvl: 75, rarity: 'divine', grade: 'Divine', holder: 'Warrior Takemikazuchi, then Cocytus',
    vis: { weapon: 'katana', metal: 'mithril' },
    desc: 'Warrior Takemikazuchi\'s own great katana. Ainz used it against Shalltear, and later gave it to Cocytus. +12 lightning damage per hit (the thunder is this game\'s nod to its maker\'s name).' });
  wpn('amaterasu_tsukuyomi', 'shortsword', { name: 'Amaterasu & Tsukuyomi', dmg: [20, 36], w: { crit: 15 }, extra: ['fire', 8], value: 1000000, lvl: 70, rarity: 'divine', grade: 'Divine', holder: 'Nishikienrai, now Ainz Ooal Gown',
    vis: { weapon: 'sword', metal: 'gold' },
    desc: 'A pair of kodachi made for the ninja Nishikienrai, sun and moon. Ainz keeps them now. +8 fire damage per hit and +15% critical chance (those numbers are this game\'s).' });
  wpn('susanoo', 'greatsword', { name: 'Susanoo', dmg: [32, 56], w: { acc: 10 }, eva: -4, mods: { atkPct: 0.2 }, value: 1000000, lvl: 70, rarity: 'divine', grade: 'Divine', holder: 'Nishikienrai',
    vis: { weapon: 'greatsword', metal: 'dark' },
    desc: 'Nishikienrai\'s great sword, for when a ninja has to go straight through the front. +20% damage and +10 accuracy, −4 Evasion (this game\'s numbers).' });
  wpn('houyi_bow', 'longbow', { name: 'Houyi\'s Bow', dmg: [24, 44], w: { pierce: 0.6 }, extra: ['holy', 14], value: 1200000, lvl: 75, rarity: 'divine', grade: 'Divine', holder: 'Peroroncino, who gave it to Momonga',
    vis: { weapon: 'bow', metal: 'gold' },
    desc: 'Peroroncino\'s bow, which he gave to Momonga. Its arrows are beams of sunlight that pay no heed to protection against missiles: every shot ignores 60% of the target\'s Defence and adds 14 holy damage.' });
  gear('ring_aog', { name: 'Ring of Ainz Ooal Gown', type: 'acc', slot: 'acc', mdef: 3, value: 500000, lvl: 1, rarity: 'divine', grade: 'Guild ring', holder: 'every member of the guild; Albedo was given one',
    desc: 'The guild ring. Nazarick blocks teleportation, except for whoever wears one of these. Use it (outside battle) to teleport into the Tomb at any hour, onto the Ninth Floor or any other floor, or to the grass at its doors; use it again inside to go to another floor or back out to where you were. While you wear it, the Tomb\'s watch on the grassland never comes for you. Inside, the Tomb knows whose hand it is on: its enemy is met by its defenders wherever it arrives.' });
  gear('shooting_star', { name: 'Shooting Star', type: 'acc', slot: 'acc', mdef: 2, grants: ['wish_upon_star'], charges: 3, value: 2000000, lvl: 1, rarity: 'divine', grade: 'Super-rare', holder: 'Ainz Ooal Gown',
    desc: 'A ring Momonga won from a gacha that cost him his bonus. It lets its wearer cast the super-tier Wish Upon a Star three times without paying the experience it costs. Here the wish is your whole side healed in full and every debuff lifted; three wishes in all, then the ring is spent.' });
  gear('mask_envy', { name: 'Mask of Envy', type: 'head', slot: 'head', disguise: 0.7, value: 10, lvl: 1, rarity: 'rare', grade: 'Event item', holder: 'Ainz Ooal Gown',
    desc: 'YGGDRASIL gave this mask to everyone who logged in alone on Christmas Eve. It does nothing at all, which is why Ainz wears it: it hides a skull. No stats, but it hides your face (Disguise 70%).' });
  wpn('staff_aog', 'staff', { name: 'Staff of Ainz Ooal Gown', dmg: [12, 22], matk: 60, mp: 120, grants: ['summon_primal_fire'], value: 9000000, lvl: 90, rarity: 'world', grade: 'Guild weapon', holder: 'Ainz Ooal Gown',
    vis: { weapon: 'staff', metal: 'gold' },
    desc: 'The guild weapon, made by all forty-one members with seven serpents and seven gems. A dark red aura clings to it. Spell power +60, Max MP +120, and Summon Primal Fire Elemental. If it were destroyed, the guild would fall.' });
  gear('avarice_generosity', { name: 'Avarice and Generosity', type: 'hands', slot: 'hands', def: 6, avarice: true, worldItem: true, value: 5000000, lvl: 60, rarity: 'world', grade: 'World Item', holder: 'the Great Tomb of Nazarick (Ainz Ooal Gown, then Mare Bello Fiore)',
    desc: 'A World Item: a black gauntlet and a white one. Avarice stores the experience its wearer earns; Generosity spends it. While worn, the XP you earn goes into the gauntlets, and you can pour what they hold into anyone in your party (Use, outside battle).' });
  gear('downfall_castle', { name: 'Downfall of Castle and Country', type: 'armor', slot: 'body', def: 4, wc: 'cloth', mdef: 10, grants: ['downfall'], worldItem: true, value: 5000000, lvl: 1, rarity: 'world', grade: 'World Item', holder: 'the Slane Theocracy (worn by Kaire)',
    vis: { armor: 'robe', armorCol: 0xe8e0d0 },
    desc: 'A World Item, a white dress embroidered with a silver dragon. Its power took Shalltear Bloodfallen\'s mind. Once a battle: Downfall. One enemy is yours for the rest of the battle, whatever their resistance, unless they bear a World Item too. Outside battle, once ever: Mind Control, an option in anyone\'s talk. If it takes (60%, more the higher your level is over theirs and the higher your Charisma), they join your party with no trust, guild or lair asked, and stay until they fall in a real fight or your side is beaten in one. It has no hold on Ainz, Momon or Albedo, nor on anyone with a World Item equipped. Try it on any of the Tomb\'s people, and you are the Tomb\'s enemy from that moment.' });
  wpn('longinus', 'spear', { name: 'Longinus', dmg: [10, 20], grants: ['longinus_erase'], charges: 1, worldItem: true, value: 1, lvl: 1, rarity: 'world', grade: 'World Item (one of the Twenty)', holder: 'unknown',
    vis: { weapon: 'spear', metal: 'gold' },
    desc: 'One of the Twenty, the strongest World Items, each usable once. It erases its target from existence, and its user with it. Once ever: Longinus erases one foe, however strong (unless it bears a World Item), and you fall with it, and the spear is gone.' });

  // ---------------------------------------------------------------- Momon, the Dark Warrior (Ainz in black armour)
  gear('jarngreipr', { name: 'Járngreipr', type: 'hands', slot: 'hands', def: 3, attr: { str: 4 }, value: 300000, lvl: 30, rarity: 'divine', grade: 'Relic', holder: 'Momon',
    desc: 'Iron gauntlets named for Thor\'s. They raise strength, and they hide the bones of Momon\'s hands. Strength +4.' });
  gear('haste_boots', { name: 'Haste Boots', type: 'feet', slot: 'feet', def: 2, eva: 4, mods: { move: 1 }, value: 250000, lvl: 30, rarity: 'divine', grade: 'Relic', holder: 'Momon',
    desc: 'Momon\'s boots. +1 Move and +4 Evasion (the story names them; these numbers are this game\'s).' });
  gear('black_belt', { name: 'Black Belt', type: 'acc', slot: 'acc', def: 4, hpPct: 0.08, value: 200000, lvl: 30, rarity: 'divine', grade: 'Relic', holder: 'Momon',
    desc: 'Part of Momon\'s gear. The story names it but not its power: here, Defence +4 and Max HP +8%.' });
  gear('crown_mental_barriers', { name: 'Crown of Mental Barriers', type: 'head', slot: 'head', def: 2, mdef: 6, resist: { mental: 0 }, value: 300000, lvl: 30, rarity: 'divine', grade: 'Relic', holder: 'Momon',
    desc: 'Part of Momon\'s gear. Going by its name it walls off the mind: immune to Charm, Fear and Sleep, Magic Defence +6.' });
  wpn('momon_greatsword', 'greatsword', { name: 'Dark Warrior\'s Greatsword', dmg: [22, 40], grants: ['hurl_greatsword'], value: 100000, lvl: 35, rarity: 'legend', grade: 'Made by magic', holder: 'Momon',
    vis: { weapon: 'greatsword', metal: 'dark' },
    desc: 'One of the two greatswords Momon carries, which Ainz makes with magic and can throw and make again. Hurl Greatsword throws it at a foe up to 5 cells away and it is back in your hand by your next turn.' });

  // ---------------------------------------------------------------- more of Nazarick's YGGDRASIL gear
  gear('cz_scarf', { name: 'CZ\'s Scarf', type: 'cloak', slot: 'cloak', def: 2, eva: 6, acc: 6, value: 400000, lvl: 40, rarity: 'divine', grade: 'Legendary', holder: 'CZ2128 Delta of the Pleiades',
    desc: 'The scarf CZ2128 Delta wears. The story ranks it Legendary but says nothing of its power: here +6 accuracy and +6 Evasion.' });
  gear('gold_acorn', { name: 'Gold Acorn Necklace', type: 'acc', slot: 'acc', eva: 5, crit: 3, value: 150000, lvl: 30, rarity: 'legend', grade: 'Legacy', holder: 'Aura Bella Fiora',
    desc: 'A necklace with a golden acorn, which Aura wears. The story ranks it Legacy and no more: +5 Evasion and +3% critical chance here.' });
  gear('silver_acorn', { name: 'Silver Acorn Necklace', type: 'acc', slot: 'acc', mdef: 5, mp: 15, value: 150000, lvl: 30, rarity: 'legend', grade: 'Legacy', holder: 'Mare Bello Fiore',
    desc: 'A necklace with a silver acorn, which Mare wears. The story ranks it Legacy and no more: Magic Defence +5 and Max MP +15 here.' });
  wpn('shadow_yggdrasil', 'staff', { name: 'Shadow of Yggdrasil', dmg: [10, 18], matk: 40, eva: -6, mods: { move: -1, natkPct: 0.2 }, grants: ['earth_surge'], value: 1200000, lvl: 75, rarity: 'divine', grade: 'Divine', holder: 'Mare Bello Fiore',
    vis: { weapon: 'staff', metal: 'wood' },
    desc: 'Mare\'s druid staff, the heaviest weapon on the Sixth Floor: powerful, and it slows its bearer. Spell power +40, Nature power +20%, Earth Surge (the ground heaves under a 5×5 area), −1 Move and −6 Evasion.' });
  gear('ghillie_cloak', { name: 'Ghillie Cloak', type: 'cloak', slot: 'cloak', def: 1, eva: 8, value: 120000, lvl: 25, rarity: 'legend', grade: 'Legacy', holder: 'the Great Tomb of Nazarick',
    desc: 'A hunter\'s cloak of rags and leaves. The story ranks it Legacy and no more: +8 Evasion here.' });
  gear('necroplasmic_mantle', { name: 'Necroplasmic Mantle', type: 'cloak', slot: 'cloak', def: 3, mdef: 4, resist: { negative: 0.5, holy: 1.15 }, value: 250000, lvl: 35, rarity: 'divine', grade: 'Relic', holder: 'the Great Tomb of Nazarick',
    desc: 'A mantle of dead flesh and shadow. The story ranks it Relic and no more: here it halves negative-energy damage, but holy light finds it (+15% holy damage taken).' });
  gear('nemean_lion', { name: 'Nemean Lion', type: 'cloak', slot: 'cloak', def: 4, resist: { slash: 0.8, pierce: 0.8 }, value: 250000, lvl: 35, rarity: 'divine', grade: 'Relic', holder: 'the Great Tomb of Nazarick',
    desc: 'A lion pelt named for the beast whose hide no blade could cut. The story ranks it Relic and no more: 20% less slashing and piercing damage here.' });
  gear('sure_hit_glasses', { name: 'Sure Hit Glasses', type: 'head', slot: 'head', acc: 15, value: 200000, lvl: 30, rarity: 'divine', grade: 'Relic', holder: 'the Great Tomb of Nazarick',
    desc: 'Spectacles that make every aim true, going by the name. +15 accuracy.' });
  gear('black_widow_clothes', { name: 'Black Widow Spider Clothes', type: 'armor', slot: 'body', def: 7, wc: 'cloth', eva: 4, mods: { immune: ['poison'] }, value: 250000, lvl: 35, rarity: 'divine', grade: 'Relic', holder: 'the Great Tomb of Nazarick',
    vis: { armor: 'robe', armorCol: 0x16121a },
    desc: 'Black silk with a red hourglass. The story ranks it Relic and no more: +4 Evasion and immunity to poison here.' });
  gear('christmas_costume', { name: 'Christmas Costume', type: 'armor', slot: 'body', def: 2, wc: 'cloth', attr: { cha: 2 }, value: 50000, lvl: 1, rarity: 'legend', grade: 'Relic', holder: 'the Great Tomb of Nazarick',
    vis: { armor: 'robe', armorCol: 0xc01818 },
    desc: 'A red and white seasonal costume from a YGGDRASIL event. Charisma +2, and that is all.' });
  gear('beach_swimsuit', { name: 'Beach\'s Most Beautiful Girl Swimsuit', type: 'armor', slot: 'body', def: 0, wc: 'cloth', eva: 3, attr: { cha: 3 }, value: 80000, lvl: 1, rarity: 'divine', grade: 'Legendary', holder: 'the Great Tomb of Nazarick',
    vis: { armor: 'cloth', armorCol: 0x3a8ad8 },
    desc: 'A summer-event costume ranked Legendary, for reasons only YGGDRASIL\'s makers knew. Charisma +3 and +3 Evasion; no protection at all.' });
  gear('earth_recover', { name: 'Earth Recover', type: 'acc', slot: 'acc', mods: { regen: 0.04 }, mdef: 4, value: 900000, lvl: 60, rarity: 'divine', grade: 'Divine', holder: 'unknown',
    desc: 'A Divine-class item the story names without its owner or its power. Going by the name, it mends: 4% of max HP back each turn, Magic Defence +4 (both this game\'s reading).' });
}
