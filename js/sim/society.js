// Nations, factions, settlement economies, adventurer teams, rumours and the chronicle.
import { clamp, RNG, hash2 } from '../core/math.js';
import { ITEMS, GONE } from '../data/items.js';
import { OVERHAUL } from '../data/overhaul.js';
import { NEW_STOCK } from '../data/newgear.js';

// ---------------------------------------------------------------------------------------------
// Nations
export function initNations() {
  return {
    kingdom: { name: 'Re-Estize Kingdom', ruler: 'King Ramposa III', capital: 'Re-Estize (royal capital, off-map)', military: 62, economy: 55, stability: 46, exists: true,
      desc: 'An old kingdom split between the royal faction and the Noble faction. Corrupt, divided and bled every year by the Empire.' },
    empire: { name: 'Baharuth Empire', ruler: 'Emperor Jircniv Rune Farlord El Nix', capital: 'Arwintar (off-map)', military: 74, economy: 72, stability: 78, exists: true,
      desc: 'A centralised empire with a professional army of knights. Its Emperor, the "Bloody Emperor", purged the old nobility.' },
    theocracy: { name: 'Slane Theocracy', ruler: 'The Supreme Pontiff', capital: 'Holy City (off-map)', military: 80, economy: 64, stability: 82, exists: true,
      desc: 'Worshippers of the Six Great Gods who believe humanity must be protected at any cost. Its Scriptures act in secret.' },
    argland: { name: 'Argland Council State', ruler: 'The Council (incl. the Platinum Dragon Lord)', capital: 'off-map', military: 85, economy: 60, stability: 80, exists: true,
      desc: 'A federation of many races ruled by a council that includes dragon lords. Wary of beings from beyond the world.' },
    draconic: { name: 'Draconic Kingdom', ruler: 'The Dragon Queen', capital: 'off-map', military: 30, economy: 40, stability: 35, exists: true,
      desc: 'A small kingdom besieged by the beastmen. It depends on the Theocracy\'s help.' },
    // The Roble Holy Kingdom (the books): a peninsula south-west of the Kingdom, walled against the demi-humans of the
    // Abelion Hills, its paladins and priests under the Holy Queen. These numbers are this game's.
    holy: { name: 'Roble Holy Kingdom', ruler: 'Holy Queen Calca Bessarez', capital: 'Hoburns (off-map)', military: 66, economy: 58, stability: 64, exists: true,
      desc: 'A peninsula kingdom of paladins and priests, walled off from the demi-humans of the Abelion Hills by its Great Wall.' },
    sorcerer: { name: 'Sorcerer Kingdom', ruler: 'Sorcerer King Ainz Ooal Gown', capital: 'E-Rantel', military: 0, economy: 0, stability: 0, exists: false,
      desc: 'Not yet founded.' },
  };
}
export const RELATION_PAIRS = [['kingdom', 'empire'], ['kingdom', 'theocracy'], ['empire', 'theocracy'], ['kingdom', 'sorcerer'], ['empire', 'sorcerer'], ['theocracy', 'sorcerer'], ['argland', 'sorcerer'], ['theocracy', 'draconic'], ['holy', 'sorcerer']];
export function initRelations() {
  return { 'kingdom|empire': -55, 'kingdom|theocracy': -10, 'empire|theocracy': 10, 'kingdom|sorcerer': 0, 'empire|sorcerer': 0, 'theocracy|sorcerer': 0, 'argland|sorcerer': 0, 'theocracy|draconic': 50, 'holy|sorcerer': -10 };
}
export function relLabel(v) { return v <= -60 ? 'At war' : v <= -25 ? 'Hostile' : v < 10 ? 'Tense' : v < 40 ? 'Cordial' : 'Allied'; }

// Periodic national drift (every few days).
export function tickNations(S, rng) {
  const N = S.nations;
  for (const k in N) {
    const n = N[k];
    if (!n.exists) continue;
    n.economy = clamp(n.economy + rng.float(-1.2, 1.2) + (n.stability - 50) * 0.01, 5, 100);
    n.stability = clamp(n.stability + rng.float(-1, 1) + (n.economy - 50) * 0.008, 5, 100);
    n.military = clamp(n.military + rng.float(-0.6, 0.8) + (n.economy - 55) * 0.01, 0, 100);
  }
  // The Kingdom's factions bicker; the Empire grows stronger
  N.kingdom.stability = clamp(N.kingdom.stability - 0.25, 5, 100);
}

// ---------------------------------------------------------------------------------------------
// Factions the player can have standing with (reputation -100..100)
export const FACTIONS = {
  erantel: { name: 'Citizens of E-Rantel' }, carne: { name: 'Carne Village' }, hollin: { name: 'Hollin Hamlet' }, guild: { name: 'Adventurers\' Guild' },
  crown: { name: 'Re-Estize Crown' }, temple: { name: 'Temples of the Four Gods' }, underworld: { name: 'E-Rantel Underworld' }, lizardmen: { name: 'Green Claw Tribe' },
  nazarick: { name: 'Great Tomb of Nazarick' }, theocracy: { name: 'Slane Theocracy' }, empire: { name: 'Baharuth Empire' }, deathcontract: { name: 'Death Contract' },
  argland: { name: 'Argland Council State' }, dwarves: { name: 'Dwarf Kingdom' }, holy: { name: 'Roble Holy Kingdom' },
};
export function initFactions() { const f = {}; for (const k in FACTIONS) f[k] = 0; f.deathcontract = -30; return f; }

// ---------------------------------------------------------------------------------------------
// Settlement markets. Each item category has a supply level 0..2 (1 = normal). Price = base * demand factor.
export const CATEGORIES = { food: 'Food', herb: 'Herbs', potion: 'Potions', weapon: 'Weapons', armor: 'Armour', ore: 'Ore & metal', hide: 'Hides & bone', magic: 'Magic goods', misc: 'Goods' };
export function categoryOf(it) {
  if (!it) return 'misc';
  if (it.gone) return 'magic'; // (the Magicians' Guild takes back what it no longer sells: data/items.js GONE)
  if (it.use?.food) return 'food';
  if (['enfine_herb', 'mushroom', 'wheat'].includes(it.id)) return 'herb';
  if (it.type === 'consumable') return 'potion';
  if (it.type === 'weapon') return 'weapon';
  if (['armor', 'shield', 'head', 'hands', 'feet', 'cloak'].includes(it.type)) return 'armor';
  if (/ore|ingot|stone/.test(it.id)) return 'ore';
  if (/pelt|hide|leather|bone|tusk|ear|silk|meat/.test(it.id)) return 'hide';
  if (it.type === 'scroll' || it.type === 'book' || it.type === 'acc' || /dust|ectoplasm|gem/.test(it.id)) return 'magic';
  return 'misc';
}
// The sections a chest's contents and your pack are shown in when you store things (UI.openChest): the trade
// categories, with tools apart and raw meat counted as food.
export const STORE_SECTIONS = [['weapon', 'Weapons'], ['armor', 'Armour & clothing'], ['potion', 'Potions & remedies'], ['food', 'Food & drink'], ['herb', 'Herbs & crops'], ['hide', 'Hides, pelts & bone'], ['ore', 'Timber, ore, metal & stone'], ['magic', 'Magic, books & scrolls'], ['tool', 'Tools'], ['misc', 'Other goods']];
export function storeSection(id) {
  const it = ITEMS[id];
  if (!it) return 'misc';
  if (it.type === 'tool') return 'tool';
  if (/meat/.test(id)) return 'food';
  if (id === 'wood') return 'ore'; // building materials together
  return categoryOf({ ...it, id });
}
export function initMarkets() {
  const base = () => Object.fromEntries(Object.keys(CATEGORIES).map((k) => [k, 1]));
  return { erantel: base(), carne: { ...base(), food: 1.1, weapon: 0.6, magic: 0.3 }, hollin: { ...base(), food: 1.1, weapon: 0.5 }, waystation: base(), greenclaw: { ...base(), food: 1.2 } };
}
export function priceFactor(S, place, cat) {
  const sup = S.markets[place]?.[cat] ?? 1;
  return clamp(1 + (1 - sup) * 0.6, 0.55, 2.4);
}
export function tickMarkets(S) {
  for (const place in S.markets) for (const cat in S.markets[place]) {
    const m = S.markets[place];
    const target = S.marketTargets?.[place]?.[cat] ?? 1;
    m[cat] += (target - m[cat]) * 0.12;
  }
}
// Buying/selling moves supply.
export function tradeImpact(S, place, it, n, selling) {
  const cat = categoryOf(it);
  const m = S.markets[place];
  if (!m) return;
  const v = Math.min(0.4, (it.value * n) / 4000 + 0.01 * n);
  m[cat] = clamp(m[cat] + (selling ? v : -v), 0.2, 2);
}

// ---------------------------------------------------------------------------------------------
// Adventurer ranks
export const RANKS = [
  { id: 'none', name: 'Unregistered', pts: 0, lvl: 0 },
  { id: 'copper', name: 'Copper', pts: 0, lvl: 1 },
  { id: 'iron', name: 'Iron', pts: 25, lvl: 4 },
  { id: 'silver', name: 'Silver', pts: 70, lvl: 8, exam: 'exam_silver' },
  { id: 'gold', name: 'Gold', pts: 160, lvl: 13 },
  { id: 'platinum', name: 'Platinum', pts: 320, lvl: 18, exam: 'exam_platinum' },
  { id: 'mithril', name: 'Mithril', pts: 600, lvl: 24 },
  { id: 'orichalcum', name: 'Orichalcum', pts: 1100, lvl: 30, exam: 'exam_orichalcum' },
  { id: 'adamantite', name: 'Adamantite', pts: 2000, lvl: 38 },
];
export const rankIndex = (id) => RANKS.findIndex((r) => r.id === id);

// ---------------------------------------------------------------------------------------------
// Adventurer teams of E-Rantel (simulated off-screen)
export function initTeams() {
  return {
    swords: { name: 'Swords of Darkness', rank: 'silver', members: ['peter', 'lukrut', 'ninya', 'dyne'], status: 'town', until: 0, fame: 40, alive: true },
    kralgra: { name: 'Kralgra', rank: 'mithril', members: ['igvarge'], status: 'town', until: 0, fame: 400, alive: true },
    rainbow: { name: 'Rainbow', rank: 'mithril', members: ['moknach'], status: 'town', until: 0, fame: 380, alive: true },
    heavenwolf: { name: 'Heavenly Wolf', rank: 'mithril', members: ['belliba'], status: 'town', until: 0, fame: 370, alive: true },
    // Blue Rose live in the royal capital (sim/cityfolk.js addCapitalCanon): they take no jobs off E-Rantel's board
    bluerose: { name: 'Blue Rose', rank: 'adamantite', members: ['lakyus', 'gagaran', 'tia', 'tina', 'evileye'], status: 'town', until: 0, fame: 900, alive: true, region: 'capital' },
    darkwarrior: { name: 'Darkness (Momon & Nabe)', rank: 'copper', members: ['momon', 'nabe'], status: 'absent', until: 0, fame: 0, alive: true, hidden: true },
  };
}

// ---------------------------------------------------------------------------------------------
// Rumours spread between settlements over time.
export const TRAVEL_DAYS = { 'carne|erantel': 1.0, 'carne|hollin': 0.4, 'erantel|hollin': 1.2, 'erantel|waystation': 0.4, 'carne|waystation': 0.6, 'hollin|waystation': 0.8, 'erantel|greenclaw': 4, 'carne|greenclaw': 3, 'greenclaw|hollin': 2.5, 'greenclaw|waystation': 3.5 };
export const RUMOR_PLACES = ['erantel', 'carne', 'hollin', 'waystation', 'greenclaw'];
export function travelDays(a, b) { if (a === b) return 0; return TRAVEL_DAYS[[a, b].sort().join('|')] ?? 2; }
export function addRumor(S, r) {
  // r: {id, text, origin, t, weight}
  if (S.rumors.some((x) => x.id === r.id)) return;
  S.rumors.push({ weight: 1, offmap: false, ...r });
}
export function rumorsKnownAt(S, place, t) {
  return S.rumors.filter((r) => {
    if (r.t > t) return false;
    const origin = r.origin || 'erantel';
    const days = r.offmap ? (place === 'greenclaw' ? 6 : 1.5) : travelDays(origin, place);
    return t >= r.t + days * 86400 * (r.slow || 1);
  });
}
export function addChronicle(S, e) {
  // e: {id, t, text, place, seen}
  if (e.id && S.chronicle.some((x) => x.id === e.id)) return;
  S.chronicle.push({ seen: false, heard: false, ...e });
}

export function rumorFlavor(r, rng) {
  const pre = ['They say', 'I heard', 'Word from the road is', 'A merchant told me', 'People are whispering that', 'Rumour has it'];
  return `${rng.pick(pre)} ${r.text.charAt(0).toLowerCase()}${r.text.slice(1)}`;
}

// Shop stock lists by shop type.
export const SHOPS = {
  general: { name: 'General Goods', buys: ['food', 'herb', 'hide', 'misc', 'ore', 'potion'], items: ['bread', 'rations', 'ale', 'bedroll', 'lantern', 'pickaxe', 'woodaxe', 'lockpick', 'cloak', 'boots', 'leather_cap', 'leather_gloves', 'clothes', 'antidote', 'potion_minor', 'whip', 'torch_dummy', 'hood_mask', 'lute', 'shepherd_pipes', 'tambourine', 'book_history', 'book_gods', 'sundress', 'day_dress'] },
  village: { name: 'Village Store', buys: ['food', 'herb', 'hide', 'misc'], items: ['bread', 'rations', 'ale', 'roast_meat', 'club', 'spear_crude', 'clothes', 'boots', 'cloak', 'woodaxe', 'potion_minor', 'antidote', 'hood_mask', 'shepherd_pipes', 'day_dress', 'pinafore'] },
  smith: { name: 'Smithy', buys: ['weapon', 'armor', 'ore'], items: ['dagger_iron', 'dagger_steel', 'shuriken_iron', 'kunai_iron', 'whip', 'shortsword_iron', 'longsword_iron', 'longsword_steel', 'greatsword_iron', 'handaxe_iron', 'battleaxe_iron', 'greataxe_iron', 'mace_iron', 'mace_steel', 'spear_iron', 'halberd_iron', 'knuckles_iron', 'katana_iron', 'iron_shield', 'wooden_shield', 'iron_ingot', 'pickaxe'] },
  armor: { name: 'Armoury', buys: ['weapon', 'armor'], items: ['leather_armor', 'studded_armor', 'hide_armor', 'chainshirt_iron', 'chainmail_iron', 'chainmail_steel', 'banded_iron', 'fullplate_iron', 'iron_helm', 'greathelm', 'gauntlets', 'iron_boots', 'tower_shield', 'shortbow', 'longbow_iron', 'gi', 'mask_of_envy', 'riding_habit'] },
  alchemy: { name: 'Bareare Apothecary', buys: ['herb', 'potion', 'magic'], items: ['potion_minor', 'potion_healing', 'potion_greater', 'mana_potion', 'antidote', 'stamina_draught', 'holy_water', 'alchemist_fire', 'smoke_pellet'] },
  magic: { name: 'Magician Guild', buys: ['magic'], items: ['robe', 'magerobe', 'wizard_hat', 'staff_oak', 'staff_magus', 'staff_wayfarer', 'wand', 'scroll_magic_arrow', 'scroll_healing', 'scroll_fireball', 'tome_charm_person', 'tome_sleep', 'tome_magic_shield', 'tome_flower_field', 'tome_mana_suppression', 'tome_mana_sight', 'tome_acid_arrow', 'tome_invisibility', 'tome_fear', 'ring_mana', 'ring_protection', 'charm_luck', 'page_unmaking', 'codex_unmaking', 'codex_rebirth', 'die_renewal', 'seal_choice', 'mirror_remaking', 'draught_other_self'] },
  temple: { name: 'Temple Offerings', buys: [], items: ['holy_water', 'potion_minor', 'potion_healing', 'antidote', 'holy_symbol', 'vestments', 'holy_mace', 'scroll_healing'] },
  inn_cheap: { name: 'Innkeeper', buys: ['food'], items: ['ale', 'bread', 'roast_meat', 'herb_stew', 'rations'] },
  inn_fine: { name: 'Golden Pavilion', buys: [], items: ['ale', 'roast_meat', 'herb_stew', 'potion_minor'] },
  inn_road: { name: 'Waystation Inn', buys: ['food', 'hide'], items: ['ale', 'bread', 'rations', 'roast_meat', 'antidote', 'potion_minor', 'bedroll'] },
  food: { name: 'Food Stall', buys: ['food', 'herb'], items: ['bread', 'rations', 'roast_meat', 'ale', 'herb_stew'] },
  herbs: { name: 'Herb Stall', buys: ['herb'], items: ['enfine_herb', 'mushroom', 'antidote', 'potion_minor'] },
  naz_store: { name: 'The General Store (Ninth Floor)', buys: ['food', 'herb', 'potion'], items: ['potion_minor', 'potion_healing', 'potion_greater', 'mana_potion', 'antidote', 'stamina_draught', 'holy_water', 'smoke_pellet', 'rations', 'bread', 'roast_meat', 'herb_stew', 'lantern', 'bedroll'] },
  naz_cloth: { name: 'The Clothier (Ninth Floor)', buys: [], items: ['clothes', 'robe', 'magerobe', 'vestments', 'gi', 'cloak', 'boots', 'leather_gloves', 'hood_mask', 'wizard_hat', 'spidersilk_shirt', 'silk_finery', 'ball_gown', 'spellweave_dress', 'spidersilk_dress', 'moonlace_gown'] },
  cloth: { name: 'Clothier', buys: ['hide'], items: ['clothes', 'robe', 'cloak', 'hood_mask', 'boots', 'leather_gloves', 'gi', 'wizard_hat', 'sundress', 'day_dress', 'pinafore', 'travelling_dress', 'riding_habit'] },
  fence: { name: 'The Den', buys: ['weapon', 'armor', 'magic', 'misc', 'potion', 'ore', 'hide'], fence: true, items: ['lockpick', 'smoke_pellet', 'dagger_steel', 'shuriken_steel', 'kunai_steel', 'pistol_iron', 'musket_iron', 'cloak_shadow', 'dark_salve', 'unholy_water', 'dark_symbol', 'hood_mask', 'tome_negative_energy'] },
};
SHOPS.magic.items = SHOPS.magic.items.filter((id) => !GONE.includes(id)); // (data/items.js GONE: none while the tree is off)
if (OVERHAUL) for (const [id, ids] of Object.entries(NEW_STOCK)) SHOPS[id].items.push(...ids); // the new weapon kinds (data/newgear.js)
for (const s of Object.values(SHOPS)) s.items = s.items.filter((i) => ITEMS[i]);

export function noiseFor(day, k) { return hash2(day, k, 31); }
export function rngFor(t) { return new RNG((t / 3600) | 0); }
