// Item templates. Prices are in copper (1 gold = 10 silver = 100 copper).
// Weapons and armour are generated per material: iron, steel, mithril, orichalcum, adamantite (the New World's metals).

export const ITEMS = {};
const add = (id, o) => { ITEMS[id] = { id, stack: false, weight: 1, value: 1, ...o }; return ITEMS[id]; };

export const MATERIALS = {
  crude: { name: 'Crude', mult: 0.8, price: 0.5, lvl: 1, metal: 'iron' },
  iron: { name: 'Iron', mult: 1.0, price: 1, lvl: 1, metal: 'iron' },
  steel: { name: 'Steel', mult: 1.25, price: 3, lvl: 5, metal: 'steel' },
  mithril: { name: 'Mithril', mult: 1.6, price: 14, lvl: 12, metal: 'mithril', lighter: true },
  orichalcum: { name: 'Orichalcum', mult: 2.0, price: 55, lvl: 22, metal: 'orichalcum', lighter: true },
  adamantite: { name: 'Adamantite', mult: 2.5, price: 200, lvl: 32, metal: 'adamantite' },
};

// Base weapon kinds. dmg [min,max], range (cells), class 'simple' | 'martial' | 'monk', two-handed, damage type.
export const WEAPONS = {
  dagger: { name: 'Dagger', vis: 'dagger', dmg: [2, 5], range: 1, cls: 'simple', dtype: 'pierce', crit: 10, critMult: 2, finesse: true, price: 25, weight: 1 },
  shortsword: { name: 'Shortsword', vis: 'sword', dmg: [3, 7], range: 1, cls: 'simple', dtype: 'slash', crit: 5, finesse: true, price: 60, weight: 2, sword: true },
  longsword: { name: 'Longsword', vis: 'sword', dmg: [4, 9], range: 1, cls: 'martial', dtype: 'slash', crit: 5, price: 120, weight: 3, sword: true },
  greatsword: { name: 'Greatsword', vis: 'greatsword', dmg: [7, 14], range: 1, cls: 'martial', dtype: 'slash', two: true, acc: -5, price: 220, weight: 6, sword: true },
  handaxe: { name: 'Hand Axe', vis: 'axe', dmg: [3, 8], range: 1, cls: 'simple', dtype: 'slash', price: 40, weight: 2 },
  battleaxe: { name: 'Battle Axe', vis: 'axe', dmg: [5, 10], range: 1, cls: 'martial', dtype: 'slash', price: 130, weight: 4 },
  greataxe: { name: 'Greataxe', vis: 'greataxe', dmg: [8, 15], range: 1, cls: 'martial', dtype: 'slash', two: true, acc: -6, crit: 3, price: 240, weight: 7 },
  mace: { name: 'Mace', vis: 'mace', dmg: [4, 8], range: 1, cls: 'simple', dtype: 'blunt', price: 70, weight: 3 },
  club: { name: 'Club', vis: 'club', dmg: [3, 6], range: 1, cls: 'simple', dtype: 'blunt', price: 8, weight: 3, noMetal: true },
  spear: { name: 'Spear', vis: 'spear', dmg: [4, 9], range: 2, cls: 'simple', dtype: 'pierce', two: true, price: 50, weight: 4 },
  halberd: { name: 'Halberd', vis: 'halberd', dmg: [7, 13], range: 2, cls: 'martial', dtype: 'slash', two: true, acc: -4, price: 200, weight: 6 },
  shortbow: { name: 'Short Bow', vis: 'bow', dmg: [3, 7], range: 6, minRange: 2, cls: 'simple', dtype: 'pierce', two: true, ranged: true, price: 60, weight: 2, noMetal: true },
  longbow: { name: 'Longbow', vis: 'bow', dmg: [5, 10], range: 8, minRange: 2, cls: 'martial', dtype: 'pierce', two: true, ranged: true, price: 150, weight: 3 },
  staff: { name: 'Staff', vis: 'staff', dmg: [2, 5], range: 1, cls: 'simple', dtype: 'blunt', two: true, matk: 2, price: 30, weight: 3, noMetal: true },
  wand: { name: 'Wand', vis: 'wand', dmg: [2, 4], range: 4, cls: 'simple', dtype: 'arcane', ranged: true, magic: true, matk: 1, price: 90, weight: 1, noMetal: true },
  // unarmed: true — wraps and knuckles ADD their dmg to the wearer's bare-fist damage (which grows with monk levels)
  wraps: { name: 'Hand Wraps', vis: 'none', dmg: [1, 2], range: 1, cls: 'monk', dtype: 'blunt', price: 10, weight: 0, noMetal: true, unarmed: true },
  knuckles: { name: 'Knuckles', vis: 'fist', dmg: [2, 3], range: 1, cls: 'monk', dtype: 'blunt', price: 60, weight: 1, unarmed: true },
};
for (const [k, w] of Object.entries(WEAPONS)) {
  const mats = w.noMetal ? ['iron'] : k === 'knuckles' ? ['iron', 'steel', 'mithril'] : ['crude', 'iron', 'steel', 'mithril', 'orichalcum', 'adamantite'];
  for (const m of mats) {
    const M = MATERIALS[m];
    const id = w.noMetal ? k : `${k}_${m}`;
    add(id, {
      name: w.noMetal ? w.name : `${M.name} ${w.name}`, type: 'weapon', slot: 'main', kind: k, weapon: w, mat: m,
      dmg: [Math.max(1, Math.round(w.dmg[0] * M.mult)), Math.max(2, Math.round(w.dmg[1] * M.mult))],
      value: Math.round(w.price * M.price), weight: Math.max(0, Math.round(w.weight * (M.lighter ? 0.6 : 1))), lvl: M.lvl,
      vis: { weapon: w.vis, metal: M.metal }, matk: w.matk ? Math.round(w.matk * M.mult) : 0,
      rarity: m === 'adamantite' || m === 'orichalcum' ? 'rare' : m === 'mithril' ? 'fine' : 'common',
    });
  }
}
// Special weapons
add('staff_oak', { name: 'Oak Staff', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [2, 5], matk: 3, value: 40, weight: 3, vis: { weapon: 'staff', metal: 'wood' } });
add('staff_magus', { name: 'Magus Staff', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [3, 6], matk: 8, mp: 10, value: 900, weight: 3, lvl: 6, vis: { weapon: 'staff', metal: 'iron' }, rarity: 'fine' });
add('staff_deathcult', { name: 'Staff of the Zurrernorn', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [4, 8], matk: 14, mp: 20, value: 4000, weight: 3, lvl: 14, vis: { weapon: 'staff', metal: 'dark' }, rarity: 'rare' });
add('holy_mace', { name: 'Blessed Mace', type: 'weapon', slot: 'main', kind: 'mace', weapon: { ...WEAPONS.mace, dtype: 'holy' }, dmg: [5, 9], heal: 3, value: 600, weight: 3, lvl: 4, vis: { weapon: 'holy', metal: 'gold' }, rarity: 'fine' });
add('katana_brain', { name: 'Razor Edge (katana)', type: 'weapon', slot: 'main', kind: 'longsword', weapon: { ...WEAPONS.longsword, crit: 15 }, dmg: [14, 22], value: 9000, weight: 2, lvl: 20, vis: { weapon: 'sword', metal: 'mithril' }, rarity: 'rare', desc: 'A blade from the southern lands. Brain Unglaus\'s treasure.' });
add('stiletto_clem', { name: 'Clementine\'s Stiletto', type: 'weapon', slot: 'main', kind: 'dagger', weapon: { ...WEAPONS.dagger, crit: 20 }, dmg: [10, 16], value: 7000, weight: 1, lvl: 18, vis: { weapon: 'dagger', metal: 'orichalcum' }, rarity: 'rare' });

// Armour bodies: def, weight class, eva penalty, mp bonus, matk, disguise.
const BODY = {
  clothes: { name: 'Traveller\'s Clothes', def: 1, wc: 'cloth', price: 15, vis: 'cloth', noMetal: true },
  robe: { name: 'Apprentice Robe', def: 1, wc: 'cloth', price: 40, mp: 4, vis: 'robe', noMetal: true },
  magerobe: { name: 'Magic Caster\'s Robe', def: 2, wc: 'cloth', price: 400, mp: 10, matk: 3, vis: 'robe', noMetal: true, lvl: 5 },
  vestments: { name: 'Priest\'s Vestments', def: 2, wc: 'cloth', price: 150, mp: 5, heal: 2, vis: 'priest', noMetal: true },
  gi: { name: 'Monk\'s Gi', def: 1, wc: 'cloth', price: 30, vis: 'gi', noMetal: true, eva: 3 },
  leather_armor: { name: 'Leather Armour', def: 3, wc: 'light', price: 80, vis: 'leather', noMetal: true },
  studded_armor: { name: 'Studded Leather', def: 4, wc: 'light', price: 200, vis: 'leather', noMetal: true, lvl: 3 },
  hide_armor: { name: 'Hide Armour', def: 4, wc: 'light', price: 90, vis: 'hide', noMetal: true },
  chainshirt: { name: 'Chain Shirt', def: 5, wc: 'medium', price: 260, vis: 'chain' },
  chainmail: { name: 'Chainmail', def: 6, wc: 'medium', price: 420, vis: 'chain' },
  banded: { name: 'Banded Mail', def: 8, wc: 'heavy', price: 700, vis: 'plate' },
  fullplate: { name: 'Full Plate', def: 10, wc: 'heavy', price: 1500, vis: 'plate', lvl: 4 },
};
const WC_DOWN = { heavy: 'medium', medium: 'light', light: 'light', cloth: 'cloth' };
for (const [k, a] of Object.entries(BODY)) {
  const mats = a.noMetal ? ['iron'] : ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite'];
  for (const m of mats) {
    const M = MATERIALS[m];
    const id = a.noMetal ? k : `${k}_${m}`;
    add(id, {
      name: a.noMetal ? a.name : `${M.name} ${a.name}`, type: 'armor', slot: 'body', def: Math.round(a.def * M.mult), wc: M.lighter ? WC_DOWN[a.wc] : a.wc,
      mp: a.mp || 0, matk: a.matk || 0, heal: a.heal || 0, eva: a.eva || 0, value: Math.round(a.price * M.price), weight: a.wc === 'heavy' ? 8 : a.wc === 'medium' ? 5 : 2,
      lvl: Math.max(a.lvl || 1, M.lvl), vis: { armor: a.vis, armorCol: m === 'mithril' ? 0xb8d8e8 : m === 'adamantite' ? 0x3a4458 : m === 'orichalcum' ? 0xc8a060 : m === 'steel' ? 0xc8ccd4 : undefined },
      rarity: m === 'adamantite' || m === 'orichalcum' ? 'rare' : m === 'mithril' ? 'fine' : 'common',
    });
  }
}
add('wooden_shield', { name: 'Wooden Shield', type: 'shield', slot: 'off', def: 2, eva: 2, value: 30, weight: 3, vis: { shield: true } });
add('iron_shield', { name: 'Iron Shield', type: 'shield', slot: 'off', def: 3, eva: 2, value: 110, weight: 5, vis: { shield: true } });
add('mithril_shield', { name: 'Mithril Shield', type: 'shield', slot: 'off', def: 5, eva: 3, value: 1600, weight: 3, lvl: 12, vis: { shield: true }, rarity: 'fine' });
add('tower_shield', { name: 'Tower Shield', type: 'shield', slot: 'off', def: 5, eva: -3, wc: 'heavy', value: 300, weight: 9, lvl: 3, vis: { shield: 'tower' } });
add('leather_cap', { name: 'Leather Cap', type: 'head', slot: 'head', def: 1, value: 20, weight: 1 });
add('iron_helm', { name: 'Iron Helm', type: 'head', slot: 'head', def: 2, value: 90, weight: 2, wc: 'medium', vis: { helm: 'helm' } });
add('greathelm', { name: 'Steel Great Helm', type: 'head', slot: 'head', def: 3, value: 260, weight: 3, wc: 'heavy', disguise: 0.8, vis: { helm: 'greathelm' }, desc: 'A closed helm. Hides your face completely.' });
add('wizard_hat', { name: 'Wide-brimmed Hat', type: 'head', slot: 'head', def: 0, mp: 4, value: 60, weight: 0 });
add('hood_mask', { name: 'Traveller\'s Hood & Mask', type: 'head', slot: 'head', def: 0, disguise: 0.7, value: 30, weight: 0, vis: { helm: 'cowl' }, desc: 'A deep hood and a plain mask. Hides what you are from casual eyes.' });
add('mask_of_envy', { name: 'Crying Mask', type: 'head', slot: 'head', def: 0, disguise: 0.75, value: 50, weight: 0, vis: { helm: 'mask' }, desc: 'A mask from a seasonal event long ago. It looks like it is crying with rage.' });
add('leather_gloves', { name: 'Leather Gloves', type: 'hands', slot: 'hands', def: 1, value: 15, weight: 0 });
add('gauntlets', { name: 'Gauntlets', type: 'hands', slot: 'hands', def: 2, wc: 'heavy', value: 120, weight: 2 });
add('boots', { name: 'Travel Boots', type: 'feet', slot: 'feet', def: 1, value: 20, weight: 1 });
add('iron_boots', { name: 'Iron Boots', type: 'feet', slot: 'feet', def: 2, wc: 'medium', value: 90, weight: 2 });
add('cloak', { name: 'Wool Cloak', type: 'cloak', slot: 'cloak', def: 1, value: 25, weight: 1 });
add('cloak_shadow', { name: 'Shadowweave Cloak', type: 'cloak', slot: 'cloak', def: 1, eva: 5, value: 800, weight: 0, lvl: 6, rarity: 'fine' });
add('ring_protection', { name: 'Ring of Protection', type: 'acc', slot: 'acc', def: 2, mdef: 2, value: 1200, weight: 0, rarity: 'fine' });
add('amulet_health', { name: 'Amulet of Vigour', type: 'acc', slot: 'acc', hpPct: 0.12, value: 1500, weight: 0, rarity: 'fine' });
add('ring_mana', { name: 'Ring of Mana', type: 'acc', slot: 'acc', mp: 12, value: 1300, weight: 0, rarity: 'fine' });
add('ring_might', { name: 'Ring of Might', type: 'acc', slot: 'acc', attr: { str: 2 }, value: 1400, weight: 0, rarity: 'fine' });
add('charm_luck', { name: 'Lucky Charm', type: 'acc', slot: 'acc', crit: 3, value: 300, weight: 0 });
add('holy_symbol', { name: 'Holy Symbol', type: 'acc', slot: 'acc', heal: 3, mdef: 1, value: 120, weight: 0 });
add('dark_symbol', { name: 'Death\'s-Head Fetish', type: 'acc', slot: 'acc', heal: 3, mdef: 1, value: 120, weight: 0, desc: 'A bone charm of the dark powers. Focuses negative or infernal prayer as a holy symbol focuses holy prayer.' });
add('nazarick_ring', { name: 'Ring of the Sorcerer King\'s Favour', type: 'acc', slot: 'acc', def: 3, mdef: 3, hpPct: 0.1, mp: 10, value: 8000, weight: 0, rarity: 'rare', desc: 'A plain ring of black metal, given by the Sorcerer King\'s own hand. Those of Nazarick who see it treat you differently.' });
add('ring_mental', { name: 'Ring of Clear Mind', type: 'acc', slot: 'acc', resist: { mental: 0 }, value: 2500, weight: 0, rarity: 'rare', desc: 'Grants immunity to mind-affecting magic.' });

// Consumables. use: {heal, healPct, mp, sp, cure:[], dmg, dtype, aoe, flee, buff, field, battle}
add('potion_minor', { name: 'Minor Healing Potion', type: 'consumable', stack: true, value: 110, weight: 0, use: { heal: 40, battle: true, field: true }, desc: 'A blue potion brewed in the New World by herbal alchemy.' });
add('potion_healing', { name: 'Healing Potion', type: 'consumable', stack: true, value: 320, weight: 0, use: { heal: 100, battle: true, field: true } });
add('potion_greater', { name: 'Greater Healing Potion', type: 'consumable', stack: true, value: 1400, weight: 0, use: { heal: 260, battle: true, field: true }, rarity: 'fine' });
add('potion_red', { name: 'Red Healing Potion', type: 'consumable', stack: true, value: 3000, weight: 0, use: { healPct: 0.6, battle: true, field: true }, rarity: 'rare', desc: 'A blood-red potion from YGGDRASIL. It does not spoil. New World alchemists have never managed to brew one.' });
add('mana_potion', { name: 'Mana Potion', type: 'consumable', stack: true, value: 220, weight: 0, use: { mp: 30, battle: true, field: true } });
add('dark_salve', { name: 'Grave Salve', type: 'consumable', stack: true, value: 150, weight: 0, use: { heal: 45, negative: true, battle: true, field: true }, desc: 'A black paste of grave-dust and negative energy. Heals the undead; sickens the living.' });
add('stamina_draught', { name: 'Stamina Draught', type: 'consumable', stack: true, value: 60, weight: 0, use: { sp: 25, battle: true, field: true } });
add('antidote', { name: 'Antidote', type: 'consumable', stack: true, value: 40, weight: 0, use: { cure: ['poison', 'bleed'], heal: 5, battle: true, field: true } });
add('holy_water', { name: 'Holy Water', type: 'consumable', stack: true, value: 80, weight: 0, use: { dmg: 26, dtype: 'holy', aoe: 1, range: 4, battle: true, only: ['undead', 'demon'], mult: 1.6 }, desc: 'Thrown: burns undead and demons in a small area. The living are only splashed.' });
add('unholy_water', { name: 'Unholy Water', type: 'consumable', stack: true, value: 80, weight: 0, use: { dmg: 26, dtype: 'negative', aoe: 1, range: 4, battle: true }, desc: 'Thrown: negative energy withers the living in a small area, and sears angels worst. The undead are untouched.' });
add('alchemist_fire', { name: 'Alchemist\'s Fire', type: 'consumable', stack: true, value: 90, weight: 0, use: { dmg: 20, dtype: 'fire', aoe: 1, range: 4, battle: true, status: ['burn', 0.6, 2, 4] } });
add('smoke_pellet', { name: 'Smoke Pellet', type: 'consumable', stack: true, value: 60, weight: 0, use: { flee: true, battle: true }, desc: 'Guarantees escape from an ordinary battle.' });
add('bread', { name: 'Bread', type: 'consumable', stack: true, value: 2, weight: 0, use: { heal: 6, field: true, food: true } });
add('rations', { name: 'Travel Rations', type: 'consumable', stack: true, value: 5, weight: 0, use: { heal: 12, field: true, food: true } });
add('roast_meat', { name: 'Roast Meat', type: 'consumable', stack: true, value: 8, weight: 0, use: { heal: 20, sp: 10, field: true, food: true } });
add('herb_stew', { name: 'Herb Stew', type: 'consumable', stack: true, value: 15, weight: 0, use: { heal: 30, mp: 8, field: true, food: true } });
add('ale', { name: 'Ale', type: 'consumable', stack: true, value: 3, weight: 0, use: { sp: 5, field: true, food: true } });
add('scroll_magic_arrow', { name: 'Scroll: Magic Arrow', type: 'scroll', stack: true, value: 150, weight: 0, use: { cast: 'magic_arrow', battle: true } });
add('scroll_fireball', { name: 'Scroll: Fireball', type: 'scroll', stack: true, value: 900, weight: 0, use: { cast: 'fireball', battle: true }, rarity: 'fine' });
add('scroll_healing', { name: 'Scroll: Light Healing', type: 'scroll', stack: true, value: 140, weight: 0, use: { cast: 'light_healing', battle: true, field: true } });
add('scroll_summon_angel', { name: 'Scroll: Summon Angel (3rd Tier)', type: 'scroll', stack: true, value: 1800, weight: 0, use: { cast: 'summon_angel', battle: true }, rarity: 'fine' });

// Tools
add('bedroll', { name: 'Bedroll', type: 'tool', value: 40, weight: 2, desc: 'Lets you sleep in the open. The wilds are not always safe at night.' });
add('lantern', { name: 'Hooded Lantern', type: 'tool', value: 80, weight: 1, desc: 'Press L to light or shutter it.' });
add('pickaxe', { name: 'Pickaxe', type: 'tool', value: 120, weight: 4, desc: 'Mine ore and stone (outside towns).' });
add('woodaxe', { name: 'Woodcutter\'s Axe', type: 'tool', value: 60, weight: 3, desc: 'Fell trees for wood (outside towns).' });
add('lockpick', { name: 'Lockpick', type: 'tool', stack: true, value: 15, weight: 0, desc: 'Used up when a pick breaks.' });

// Tomes teach a spell to a caster who can reach its tier.
const TOMES = { charm_person: 400, sleep: 300, invisibility: 900, fly: 2500, fireball: 3500, lightning: 3200, haste: 2800, magic_shield: 350, acid_arrow: 900, fear: 900, touch_of_undeath: 500 };
for (const [sp, v] of Object.entries(TOMES)) add('tome_' + sp, { name: 'Tome: ' + sp.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '), type: 'book', value: v, weight: 1, teaches: sp });
add('tome_negative_energy', { name: 'Tome of Negative Energy', type: 'book', value: 2400, weight: 1, desc: 'Forbidden study of death magic. A requirement for the Necromancer class.', rarity: 'fine' });
add('book_history', { name: 'History of the Kingdom', type: 'book', value: 60, weight: 1, lore: 'The Re-Estize Kingdom was founded some two hundred years ago. Its nobles now fight the royal faction more than they fight its enemies, and every autumn the Baharuth Empire marches on the Katze Plains to bleed it further.' });
add('book_gods', { name: 'The Six Great Gods', type: 'book', value: 60, weight: 1, lore: 'The Slane Theocracy worships Six Great Gods who appeared six hundred years ago and saved humanity. The Kingdom honours four of them. Every hundred years, it is said, beings of great power appear in the world.' });

// Materials
const MATS = {
  wood: ['Wood', 2], stone: ['Stone', 1], iron_ore: ['Iron Ore', 8], iron_ingot: ['Iron Ingot', 22], steel_ingot: ['Steel Ingot', 60], mithril_ore: ['Mithril Ore', 160], mithril_ingot: ['Mithril Ingot', 420],
  leather: ['Leather', 12], wolf_pelt: ['Wolf Pelt', 18], boar_hide: ['Boar Hide', 15], cloth: ['Cloth', 6], enfine_herb: ['Enfine Herb', 14], mushroom: ['Forest Mushroom', 3], wheat: ['Wheat', 1],
  raw_meat: ['Raw Meat', 3], bone: ['Bone', 1], bone_dust: ['Bone Dust', 6], goblin_ear: ['Goblin Ear', 3], ogre_tusk: ['Ogre Tusk', 40], troll_hide: ['Troll Hide', 120],
  ectoplasm: ['Ectoplasm', 30], lich_dust: ['Lich Dust', 300], dirt: ['Dirt', 0], sand: ['Sand', 0], gemstone: ['Gemstone', 250], silk: ['Spider Silk', 25],
};
for (const [id, [name, v]] of Object.entries(MATS)) add(id, { name, type: 'material', stack: true, value: v, weight: 0 });
// Trade goods: carried by caravans. Imported goods fetch more in the towns of this map than where they are made.
const TRADE = {
  salt: ['Salt', 10, 'Coarse grey salt from the coast, in a sealed crock.'], wine: ['Cask of Wine', 40, 'A small cask of red wine from the south.'],
  fine_silk: ['Bolt of Silk', 120, 'Imperial silk, dyed deep blue. Nobles pay well for it.'], spices: ['Spices', 70, 'Pepper and cinnamon in waxed paper packets.'],
  glassware: ['Glassware', 55, 'Clear Imperial glass, packed in straw.'], dwarf_ale: ['Dwarven Stout', 18, 'A heavy brown keg-ale from the mountains.'],
};
for (const [id, [name, v, desc]] of Object.entries(TRADE)) add(id, { name, type: 'material', stack: true, value: v, weight: 0, trade: true, import: true, desc });
ITEMS.goblin_ear.desc = 'Proof of a goblin slain. The Adventurers\' Guild pays a bounty per ear.';
ITEMS.enfine_herb.desc = 'A pale blue-green herb from the Great Forest of Tob. Essential for healing potions.';

// Quest items
add('letter_carne', { name: 'Sealed Letter', type: 'quest', value: 0, weight: 0 });
add('sealed_order', { name: 'Letter Sealed in Black Wax', type: 'quest', value: 0, weight: 0, desc: 'The seal shows a sigil you have only seen on banners in the Tomb. You do not open it.' });
add('sealed_report', { name: 'Sealed Report on the Tomb', type: 'quest', value: 0, weight: 0, desc: 'Everything the resistance knows about the white tomb in the grassland, sealed with the sun of the Six Great Gods.' });
add('package', { name: 'Wrapped Package', type: 'quest', value: 0, weight: 1 });
add('horn_goblin', { name: 'Horn of the Goblin General', type: 'quest', value: 5000, weight: 0, rarity: 'rare', desc: 'A YGGDRASIL horn that calls a troop of goblins. Ainz gave two to a village girl.' });

export const RARITY_COLOR = { common: '#d8d0c0', fine: '#6ab0ff', rare: '#d08aff', legend: '#ffb040', divine: '#ff5050' };

export function itemName(id) { return ITEMS[id]?.name || id; }
export function isEquip(it) { return it && ['weapon', 'armor', 'shield', 'head', 'hands', 'feet', 'acc', 'cloak'].includes(it.type); }

// Crafting recipes. station: forge | anvil | alchemy | kitchen | campfire. skill: profession used.
export const RECIPES = [
  { id: 'smelt_iron', out: 'iron_ingot', n: 1, in: { iron_ore: 2 }, station: 'forge', skill: 'smithing', lvl: 0, mins: 30 },
  { id: 'smelt_steel', out: 'steel_ingot', n: 1, in: { iron_ingot: 2 }, station: 'forge', skill: 'smithing', lvl: 10, mins: 60 },
  { id: 'smelt_mithril', out: 'mithril_ingot', n: 1, in: { mithril_ore: 2 }, station: 'forge', skill: 'smithing', lvl: 30, mins: 90 },
  { id: 'dagger_iron', out: 'dagger_iron', n: 1, in: { iron_ingot: 1, leather: 1 }, station: 'anvil', skill: 'smithing', lvl: 0, mins: 60 },
  { id: 'longsword_iron', out: 'longsword_iron', n: 1, in: { iron_ingot: 3, leather: 1 }, station: 'anvil', skill: 'smithing', lvl: 5, mins: 120 },
  { id: 'mace_iron', out: 'mace_iron', n: 1, in: { iron_ingot: 2, wood: 1 }, station: 'anvil', skill: 'smithing', lvl: 3, mins: 90 },
  { id: 'spear_iron', out: 'spear_iron', n: 1, in: { iron_ingot: 1, wood: 2 }, station: 'anvil', skill: 'smithing', lvl: 2, mins: 90 },
  { id: 'chainshirt_iron', out: 'chainshirt_iron', n: 1, in: { iron_ingot: 5 }, station: 'anvil', skill: 'smithing', lvl: 12, mins: 240 },
  { id: 'longsword_steel', out: 'longsword_steel', n: 1, in: { steel_ingot: 3, leather: 1 }, station: 'anvil', skill: 'smithing', lvl: 20, mins: 180 },
  { id: 'chainmail_steel', out: 'chainmail_steel', n: 1, in: { steel_ingot: 6, leather: 2 }, station: 'anvil', skill: 'smithing', lvl: 28, mins: 300 },
  { id: 'longsword_mithril', out: 'longsword_mithril', n: 1, in: { mithril_ingot: 3, leather: 1 }, station: 'anvil', skill: 'smithing', lvl: 45, mins: 300 },
  { id: 'iron_shield', out: 'iron_shield', n: 1, in: { iron_ingot: 2, wood: 2 }, station: 'anvil', skill: 'smithing', lvl: 6, mins: 120 },
  { id: 'leather', out: 'leather', n: 2, in: { wolf_pelt: 1 }, station: 'anvil', skill: 'smithing', lvl: 0, mins: 30 },
  { id: 'leather2', out: 'leather', n: 2, in: { boar_hide: 1 }, station: 'anvil', skill: 'smithing', lvl: 0, mins: 30 },
  { id: 'potion_minor', out: 'potion_minor', n: 1, in: { enfine_herb: 2 }, station: 'alchemy', skill: 'alchemy', lvl: 0, mins: 60 },
  { id: 'potion_healing', out: 'potion_healing', n: 1, in: { enfine_herb: 4, mushroom: 1 }, station: 'alchemy', skill: 'alchemy', lvl: 15, mins: 120 },
  { id: 'antidote', out: 'antidote', n: 2, in: { mushroom: 2, enfine_herb: 1 }, station: 'alchemy', skill: 'alchemy', lvl: 5, mins: 60 },
  { id: 'holy_water', out: 'holy_water', n: 2, in: { bone_dust: 1, enfine_herb: 1 }, station: 'alchemy', skill: 'alchemy', lvl: 10, mins: 60 },
  { id: 'unholy_water', out: 'unholy_water', n: 2, in: { bone_dust: 1, ectoplasm: 1 }, station: 'alchemy', skill: 'alchemy', lvl: 10, mins: 60 },
  { id: 'alchemist_fire', out: 'alchemist_fire', n: 1, in: { mushroom: 2, bone_dust: 1 }, station: 'alchemy', skill: 'alchemy', lvl: 12, mins: 60 },
  { id: 'mana_potion', out: 'mana_potion', n: 1, in: { enfine_herb: 3, ectoplasm: 1 }, station: 'alchemy', skill: 'alchemy', lvl: 20, mins: 90 },
  { id: 'roast_meat', out: 'roast_meat', n: 1, in: { raw_meat: 1 }, station: 'campfire', skill: 'cooking', lvl: 0, mins: 20 },
  { id: 'bread', out: 'bread', n: 2, in: { wheat: 3 }, station: 'kitchen', skill: 'cooking', lvl: 0, mins: 40 },
  { id: 'herb_stew', out: 'herb_stew', n: 1, in: { raw_meat: 1, mushroom: 1, enfine_herb: 1 }, station: 'kitchen', skill: 'cooking', lvl: 8, mins: 40 },
];

// Thrown flasks: some only harm certain kinds (holy water burns undead and demons, nothing else).
export const flaskHurts = (U, v) => !U.only || U.only.some((t) => v.tags.includes(t));
export const flaskDamage = (U, v) => U.dmg * ((U.only && U.mult) || (U.dtype === 'negative' && v.tags.includes('angel') ? 1.6 : 1));
