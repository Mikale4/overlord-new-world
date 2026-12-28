// Item templates. Prices are in copper (1 platinum = 100 gold; 1 gold = 10 silver = 100 copper).
// Weapons and armour are generated per material: iron, steel, mithril, orichalcum, adamantite (the New World's metals).

import { hellsingGear } from './hellsing.js';
import { OVERHAUL } from './overhaul.js';
import { defineGear, GEAR_MATS } from './gear.js';
import { defineCanonGear } from './canon_gear.js';
import { defineCanonItems } from './canon_items.js';
import { defineLegends } from './legends.js';
import { defineSets } from './sets.js';
import { NEW_RECIPES, STONE_RECIPES, NEW_KIND_TEXT } from './newgear.js';
import { NEW_GUNS, GUN_TEXT } from './guns.js';
import { HEFT } from './twohands.js';
import { CANON_SPELLS, CANON_MARTIAL, scrollable } from './canon_magic.js';
import { AFFIXES, FORGE_SLOTS, FORGED_RE, ESSENCE_RE, groupOf, parseCode, forgeId, forgeParts, essenceId, forgedItem, essenceItem } from './affixes.js';

// Tempered gear (rpg/smithing.js temperPlan) has its own id, the plain id with '+1' to '+3' on the end. Those are
// made the first time anything asks for one, so a save that holds a 'longsword_steel+2' finds it waiting. A piece
// tempered to +3 can take one thing more, a rune cut into it by a runesmith (rpg/smithing.js runePlan; Gondo
// Firebeard, once your guild has paid for his research): '+4', a fourth level, written "rune-carved".
// Combined gear (data/affixes.js, rpg/forge.js) is made the same way: 'longsword_steel~flaming4.keen2' is the steel
// longsword with those affixes worked into it, and 'longsword_steel~flaming4.keen2+1' that, tempered once. Essence
// shards drawn out of gear are 'essence_keen_5'.
const STORE = {};
export const MAX_TEMPER = 3;
export const RUNE_TEMPER = 4;
const TEMPERABLE = new Set(['weapon', 'armor', 'shield', 'head', 'hands', 'feet']);
// Legendary and World equipment (rarity legend, divine or world): every piece of it can be tempered to +3 and take
// affixes (4 for a Legendary piece, 5 for a World one), the story's own and the World Items too, the Floor Guardians'
// own arms among them, and rings, amulets and cloaks as well as arms and armour. Below that, the story's own pieces
// and World Items stay as they are, and only arms and armour take a temper.
export const HIGH_RARITY = new Set(['legend', 'divine', 'world']);
const temperable = (b) => !!b && (TEMPERABLE.has(b.type) || (HIGH_RARITY.has(b.rarity) && (b.type === 'acc' || b.type === 'cloak')));
const sealed = (b) => !b || ((b.canon || b.worldItem) && !HIGH_RARITY.has(b.rarity));
export const temperOf = (id) => +(/\+([1-4])$/.exec(id || '')?.[1] || 0);
export const baseOf = (id) => (id || '').replace(/\+[1-4]$/, '');
// The id a piece was made as, whatever has been tempered or worked into it since ('ring_aog~warded4+2' -> 'ring_aog').
export const rootOf = (id) => forgeParts(id || '').plain;
export const canTemper = (id) => { const b = resolve(baseOf(id)); return temperable(b) && !sealed(b) && temperOf(id) < MAX_TEMPER; };
export const canRune = (id) => { const b = resolve(baseOf(id)); return TEMPERABLE.has(b?.type) && !b.canon && !b.worldItem && temperOf(id) === MAX_TEMPER; };
// A plain piece that affixes can be worked into: any Legendary or World piece; below that, equipment that is not the
// story's own, nor cursed, nor a World Item, nor an instrument (a Bard's, weak to strike with by design).
export const forgeableBase = (p) => !!p && !!groupOf(p) && (HIGH_RARITY.has(p.rarity) || (!p.instrument && !p.canon && !p.worldItem && !p.cursed)) && !p.forged && !p.temper && !p.essence && (FORGE_SLOTS[p.rarity || 'common'] || 0) > 0;
function tempered(b, n) {
  const base = b.id, rune = n === RUNE_TEMPER;
  const t = { ...b, id: `${base}+${n}`, name: rune ? `Rune-carved ${b.name} +${MAX_TEMPER}` : `${b.name} +${n}`, base, temper: n, value: Math.round(b.value * (1 + 0.5 * n) * (rune ? 1.5 : 1)) };
  if (rune) { t.rune = true; t.desc = `${b.desc ? b.desc + ' ' : ''}Tempered three times, and cut with a dwarven rune of strength: as good as a fourth temper.`; }
  if (b.type === 'weapon') {
    t.dmg = [b.dmg[0] + n, Math.max(b.dmg[1] + n, Math.round(b.dmg[1] * (1 + 0.1 * n)))]; // +n and +10% a level at the top
    if (b.matk) t.matk = b.matk + n;
  } else t.def = (b.def || 0) + n;
  return t;
}
// Look an id up, making a tempered, combined or essence id the first time it is asked for. Only the one canonical
// spelling of each is made (affixes in order, points within bounds), so every copy of the same piece is one id.
function resolve(k) {
  if (typeof k !== 'string') return undefined;
  if (Object.prototype.hasOwnProperty.call(STORE, k)) return STORE[k];
  let m = /^(.+)\+([1-4])$/.exec(k);
  if (m) { const b = resolve(m[1]); if (b && temperable(b) && !b.temper) return (STORE[k] = tempered(b, +m[2])); return undefined; }
  m = FORGED_RE.exec(k);
  if (m) {
    const p = Object.prototype.hasOwnProperty.call(STORE, m[1]) ? STORE[m[1]] : null, aff = parseCode(m[2]);
    if (forgeableBase(p) && Object.keys(aff).length && forgeId(m[1], aff) === k) return (STORE[k] = forgedItem(p, aff, k));
    return undefined;
  }
  m = ESSENCE_RE.exec(k);
  if (m && AFFIXES[m[1]] && essenceId(m[1], +m[2]) === k) return (STORE[k] = essenceItem(m[1], +m[2], k));
  return undefined;
}
export const ITEMS = new Proxy(STORE, {
  get(t, k) { return typeof k === 'string' ? resolve(k) ?? t[k] : t[k]; },
  has(t, k) { return k in t || resolve(k) !== undefined; },
});
const add = (id, o) => { STORE[id] = { id, stack: false, weight: 1, value: 1, ...o }; return STORE[id]; };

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
  // a curved single-edged sword of the southern lands: keener than a longsword and quicker to the crit, never crude work
  katana: { name: 'Katana', vis: 'katana', dmg: [4, 9], range: 1, cls: 'martial', dtype: 'slash', crit: 10, critMult: 1.75, price: 280, weight: 2, sword: true },
  // black-powder guns (gun: true): a ball goes through armour (pierce: the share of defence it ignores) and is too fast to
  // knock aside. Only a Gunner is trained in them (cls 'gun'); anyone else fires one at -15 accuracy.
  musket: { name: 'Musket', vis: 'gun', dmg: [6, 12], range: 6, cls: 'gun', dtype: 'pierce', two: true, ranged: true, gun: true, pierce: 0.4, critMult: 2, price: 480, weight: 5 },
  pistol: { name: 'Pistol', vis: 'pistol', dmg: [4, 9], range: 4, cls: 'gun', dtype: 'pierce', ranged: true, gun: true, pierce: 0.3, critMult: 2, price: 320, weight: 2 },
  // thrown: true — a Ninja's or an Assassin's throwing steel. Thrown from the hand at range (Dexterity, like any ranged
  // weapon), with no point-blank penalty, and a pair can be thrown one from each hand (Two-Weapon Fighting).
  shuriken: { name: 'Shuriken', vis: 'shuriken', dmg: [2, 5], range: 5, cls: 'simple', dtype: 'slash', crit: 12, critMult: 2, ranged: true, thrown: true, price: 45, weight: 0 },
  kunai: { name: 'Kunai', vis: 'kunai', dmg: [3, 6], range: 4, cls: 'simple', dtype: 'pierce', crit: 10, critMult: 2, ranged: true, thrown: true, price: 55, weight: 1 },
  // a braided lash: one hand, reaches two cells like a spear, and a nimble hand wields it with finesse (a Beast Tamer's)
  whip: { name: 'Whip', vis: 'whip', dmg: [2, 5], range: 2, cls: 'simple', dtype: 'slash', crit: 6, finesse: true, price: 30, weight: 1, noMetal: true },
};
// The class overhaul (data/overhaul.js): eight new kinds, what each kind's damage uses (stat: one attribute, or half
// and half of two), and the kinds that are melee weapons up close and ranged ones from further off (both).
export const NEW_WEAPONS = {
  // a holy bolt from the hand, or a blow with the gold head of it: Wisdom, and holy either way
  scepter: { name: 'Scepter', vis: 'scepter', dmg: [3, 6], range: 4, cls: 'simple', dtype: 'holy', ranged: true, both: true, magic: true, heal: 1, matk: 1, price: 110, weight: 2 },
  // a long needle of a sword: quicker to the crit than anything else with an edge
  rapier: { name: 'Rapier', vis: 'rapier', dmg: [3, 8], range: 1, cls: 'martial', dtype: 'pierce', crit: 12, critMult: 1.75, price: 160, weight: 2, sword: true },
  // reaches over a shield, next to you or two cells away
  scythe: { name: 'Scythe', vis: 'scythe', dmg: [6, 13], range: 2, cls: 'martial', dtype: 'slash', two: true, acc: -4, crit: 6, critMult: 1.75, matk: 1, price: 210, weight: 5 },
  // thrown like a hand axe, further, and a short spear up close
  javelin: { name: 'Javelin', vis: 'javelin', dmg: [4, 9], range: 5, cls: 'simple', dtype: 'pierce', ranged: true, both: true, thrown: true, price: 55, weight: 2 },
  warhammer: { name: 'Warhammer', vis: 'hammer', dmg: [7, 14], range: 1, cls: 'martial', dtype: 'blunt', two: true, acc: -5, price: 230, weight: 7 },
  orb: { name: 'Crystal Orb', grades: { iron: 'Clouded Orb', steel: 'Crystal Orb', mithril: 'Moonlit Orb', orichalcum: 'Sunfire Orb', adamantite: 'Midnight Orb' }, vis: 'orb', dmg: [2, 5], range: 5, cls: 'simple', dtype: 'arcane', ranged: true, magic: true, matk: 2, price: 120, weight: 1 },
  grimoire: { name: 'Grimoire', grades: { iron: 'Apprentice\'s Grimoire', steel: 'Clasped Grimoire', mithril: 'Silver-leaf Grimoire', orichalcum: 'Gilded Grimoire', adamantite: 'Black Grimoire' }, vis: 'grimoire', dmg: [2, 5], range: 5, cls: 'simple', dtype: 'arcane', ranged: true, magic: true, matk: 2, price: 130, weight: 2 },
  fans: { name: 'War Fans', vis: 'fans', dmg: [4, 8], range: 1, cls: 'martial', dtype: 'slash', crit: 9, critMult: 1.75, two: true, price: 150, weight: 1 },
  ...NEW_GUNS, // six more kinds of gun (data/guns.js)
};
export const WEAPON_STATS = {
  shortsword: ['str'], longsword: ['str'], greatsword: ['str'], halberd: ['str'], battleaxe: ['str'], greataxe: ['str'], spear: ['str'], club: ['str'], warhammer: ['str'],
  katana: ['str', 'dex'], handaxe: ['str', 'dex'], javelin: ['str', 'dex'], mace: ['str', 'wis'], scythe: ['str', 'int'],
  dagger: ['dex'], whip: ['dex'], knuckles: ['dex'], wraps: ['dex'], shortbow: ['dex'], longbow: ['dex'], pistol: ['dex'], musket: ['dex'], kunai: ['dex'], shuriken: ['dex'], rapier: ['dex'],
  staff: ['int', 'wis'], wand: ['int', 'wis'], orb: ['int', 'wis'], scepter: ['wis'], grimoire: ['int'], fans: ['dex', 'cha'],
  ...Object.fromEntries(Object.keys(NEW_GUNS).map((k) => [k, ['dex']])),
};
if (OVERHAUL) {
  Object.assign(WEAPONS, NEW_WEAPONS);
  Object.assign(WEAPONS.handaxe, { range: 3, ranged: true, both: true, thrown: true });
  Object.assign(WEAPONS.kunai, { both: true });
  Object.assign(WEAPONS.staff, { range: 6, ranged: true, both: true, magic: true, dtype: 'arcane' });
  Object.assign(WEAPONS.wand, { both: true });
  for (const [k, st] of Object.entries(WEAPON_STATS)) WEAPONS[k].stat = st;
  for (const [k, h] of Object.entries(HEFT)) WEAPONS[k].heft = h; // what each two-handed kind does besides (data/twohands.js)
}
// the metals each weapon is made in (crude to adamantite unless listed): no smith makes a katana or a gun of crude iron
const FROM_IRON = ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite'];
const WEAPON_MATS = { ...Object.fromEntries(Object.keys(NEW_GUNS).map((k) => [k, FROM_IRON])), scepter: FROM_IRON, rapier: FROM_IRON, scythe: FROM_IRON, warhammer: FROM_IRON, fans: FROM_IRON, orb: FROM_IRON, grimoire: FROM_IRON, knuckles: ['iron', 'steel', 'mithril'], katana: ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite'], musket: ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite'], pistol: ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite'], shuriken: ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite'], kunai: ['iron', 'steel', 'mithril', 'orichalcum', 'adamantite'] };
for (const [k, w] of Object.entries(WEAPONS)) {
  w.kind = k;
  const mats = w.noMetal ? ['iron'] : WEAPON_MATS[k] || ['crude', 'iron', 'steel', 'mithril', 'orichalcum', 'adamantite'];
  for (const m of mats) {
    const M = MATERIALS[m];
    const id = w.noMetal ? k : `${k}_${m}`;
    add(id, {
      name: w.noMetal ? w.name : w.grades?.[m] || `${M.name} ${w.name}`, type: 'weapon', slot: 'main', kind: k, weapon: w, mat: m,
      dmg: [Math.max(1, Math.round(w.dmg[0] * M.mult)), Math.max(2, Math.round(w.dmg[1] * M.mult))],
      value: Math.round(w.price * M.price), weight: Math.max(0, Math.round(w.weight * (M.lighter ? 0.6 : 1))), lvl: M.lvl,
      vis: { weapon: w.vis, metal: M.metal }, matk: w.matk ? Math.round(w.matk * M.mult) : 0, ...(w.heal ? { heal: Math.round(w.heal * M.mult) } : {}),
      rarity: m === 'adamantite' || m === 'orichalcum' ? 'rare' : m === 'mithril' ? 'fine' : 'common',
    });
  }
}
// Special weapons
add('staff_oak', { name: 'Oak Staff', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [2, 5], matk: 3, value: 40, weight: 3, vis: { weapon: 'staff', metal: 'wood' } });
add('frieren_staff', { name: 'Frieren’s Crescent Staff', type:'weapon', slot:'main', kind:'staff', weapon:WEAPONS.staff, dmg:[3,6], matk:18, mp:45, value:23000, weight:3, lvl:45, vis:{weapon:'staff',metal:'gold'}, rarity:'rare', desc:'A crimson stone hangs in a crescent of gold above a lacquered shaft.' });
add('frieren_coat', { name:'White Traveling Mantle',type:'armor',slot:'body',wc:'cloth',def:5,mdef:8,mp:15,weight:2,value:6200,lvl:25,rarity:'rare',vis:{armor:'robe',armorCol:0xfffbf5},desc:'Gold braid edges a light, warded traveling coat.' });
add('frieren_drops', { name:'Garnet Drops',type:'acc',slot:'acc',mdef:3,mp:10,weight:0,value:1400,rarity:'fine',desc:'A pair of narrow red earrings.' });
// Trap Trick's signature pieces (this game's own; data/trick.js): Legendary, hers alone (only), each one of a kind (no
// other deck or umbrella exists). They grow with her level (it.grow, character.js grown), and like any Legendary piece
// they take 4 affixes and a temper to +3. The deck is the hand her card magic is played from (rpg/trickery.js).
add('tt_deck', { name: 'Fifty-Two Wonders', type: 'weapon', slot: 'main', kind: 'cards', only: 'trap_trick', rarity: 'legend',
  weapon: { name: 'Deck of Cards', vis: 'cards', dmg: [3, 6], range: 5, cls: 'simple', dtype: 'slash', crit: 10, critMult: 1.75, ranged: true, price: 0, weight: 0 },
  dmg: [3, 6], tatk: 6, acc: 5, grow: { dmg: 0.25, tatk: 0.3 }, value: 42000, weight: 0, lvl: 1, vis: { weapon: 'cards', metal: 'cards' },
  desc: 'A deck of fifty-two cards and two Jokers with navy argyle backs and a gold heart in the middle. Thrown, its cards cut like knives, and it is the hand her card magic is dealt from. She says it is an ordinary deck. It is not an ordinary deck.' });
add('tt_umbrella', { name: 'Raincheck', type: 'shield', slot: 'off', only: 'trap_trick', rarity: 'legend',
  def: 2, eva: 6, mdef: 3, grow: { def: 0.08, eva: 0.06, mdef: 0.06 }, grants: ['open_umbrella'], value: 36000, weight: 1, lvl: 1, vis: { shield: 'umbrella' },
  // held, open or furled (rpg/trickery.js tkBrolly): no harm from a fall, and a shot, a throw or a spell at her comes back on its sender 1 time in 5
  reflect: 0.2, noFall: true,
  desc: 'A navy umbrella whose panels are playing cards, hearts and spades and the Queen of Diamonds, with a curled black handle. While she holds it she takes no harm from a fall, and 1 time in 5 an arrow, a shot, a thrown thing or a spell aimed at her bounces off it and hits whoever sent it instead. Open, it turns arrows, shots and spells aside; closed, it keeps the rain off nothing at all.' });
add('tt_dress', { name: 'Curtain Call', type: 'armor', slot: 'body', wc: 'cloth', dress: true, only: 'trap_trick', rarity: 'legend',
  def: 4, mdef: 4, eva: 4, tatk: 4, grow: { def: 0.12, mdef: 0.1, eva: 0.05, tatk: 0.1 }, value: 38000, weight: 1, lvl: 1,
  vis: { armor: 'dress', armorCol: 0x1e2260, gown: { bodice: 0x131641, trim: 0xf7f4fd, band: 0x3a5fe0, sleeve: 0x1e2260 } },
  desc: 'Her stage dress: a navy puff-sleeved bodice with a jabot and a gem bow tie, a black corset with pink buttons, and a tiered skirt of periwinkle pleats, a band of playing cards, and blue, white, navy and lilac ruffles, with a big bow at the back whose tails end in cards.' });
// Hellsing's own seven (data/hellsing.js; this game's own): Legendary, his alone, growing with him as hers do with her
for (const [id, it] of Object.entries(hellsingGear(WEAPONS))) add(id, it);
// what he gives you when the Tally is settled (data/hunter.js, chapter five): anyone's
add('struck_name', { name: 'The Struck-Out Name', type: 'acc', slot: 'acc', rarity: 'legend', gift: true, lvl: 50, mdef: 6, hpPct: 0.05, mods: { undying: 1 }, resist: { negative: 0.5 }, value: 120000, weight: 0, grade: 'Hellsing\'s gift',
  desc: 'A scrap of old paper folded into a square of silver: a name, with a line through it. Something that came for you with a list would look at this, and look again, and lose its place.' });
add('staff_wayfarer', { name: 'Wayfarer’s Astrolabe', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [4, 8], matk: 14, mp: 30, value: 9500, weight: 3, lvl: 35, vis: { weapon: 'staff', metal: 'gold' }, rarity: 'rare', desc: 'A wandering scholar’s staff. Brass rings turn around a fleck of sky glass.' });
add('aqua_heartia', { name: 'Aqua Heartia', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [4, 8], matk: 14, mp: 30, value: 9500, weight: 3, lvl: 35, vis: { weapon: 'staff', metal: 'gold' }, rarity: 'rare', desc: 'A blue sphere suspended in a forked staff.' });
add('staff_magus', { name: 'Magus Staff', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [3, 6], matk: 8, mp: 10, value: 900, weight: 3, lvl: 6, vis: { weapon: 'staff', metal: 'iron' }, rarity: 'fine' });
add('staff_deathcult', { name: 'Staff of the Zurrernorn', type: 'weapon', slot: 'main', kind: 'staff', weapon: WEAPONS.staff, dmg: [4, 8], matk: 14, mp: 20, value: 4000, weight: 3, lvl: 14, vis: { weapon: 'staff', metal: 'dark' }, rarity: 'rare' });
add('holy_mace', { name: 'Blessed Mace', type: 'weapon', slot: 'main', kind: 'mace', weapon: { ...WEAPONS.mace, dtype: 'holy' }, dmg: [5, 9], heal: 3, value: 600, weight: 3, lvl: 4, vis: { weapon: 'holy', metal: 'gold' }, rarity: 'fine' });
add('katana_brain', { name: 'Brain Unglaus\'s Katana', type: 'weapon', slot: 'main', kind: 'katana', weapon: { ...WEAPONS.katana, crit: 15 }, dmg: [14, 22], value: 9000, weight: 2, lvl: 20, vis: { weapon: 'katana', metal: 'mithril' }, rarity: 'rare', canon: true, holder: 'Brain Unglaus', desc: 'The katana from the southern lands that Brain Unglaus bought at great cost and honed his Domain and Instant Slash with. The story never names it (Razor Edge is the Kingdom\'s sword, which he only held later). +15% critical chance.' });
add('stiletto_clem', { name: 'Clementine\'s Stiletto', type: 'weapon', slot: 'main', kind: 'dagger', weapon: { ...WEAPONS.dagger, crit: 20 }, dmg: [10, 16], value: 7000, weight: 1, lvl: 18, vis: { weapon: 'dagger', metal: 'orichalcum' }, rarity: 'rare' });
add('amulet_brain', { name: 'Brain Unglaus\'s Warding Necklace', type: 'acc', slot: 'acc', def: 2, mdef: 3, value: 2600, weight: 0, lvl: 15, rarity: 'rare', canon: true, holder: 'Brain Unglaus' });
add('clementine_mail', { name: 'Clementine\'s Plated Mail', type: 'armor', slot: 'body', wc: 'light', vis: { armor: 'leather', armorCol: 0x2a2a30 }, def: 7, eva: 4, value: 5200, weight: 6, lvl: 18, rarity: 'rare', canon: true, holder: 'Clementine' });
add('morningstar_clem', { name: 'Clementine\'s Morning Star', type: 'weapon', slot: 'main', kind: 'mace', weapon: { ...WEAPONS.mace }, dmg: [9, 15], value: 3000, weight: 3, lvl: 16, vis: { weapon: 'mace', metal: 'mithril' }, rarity: 'rare', canon: true, holder: 'Clementine' });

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
      name: a.noMetal ? a.name : `${M.name} ${a.name}`, type: 'armor', slot: 'body', mat: m, def: Math.round(a.def * M.mult), wc: M.lighter ? WC_DOWN[a.wc] : a.wc,
      mp: a.mp || 0, matk: a.matk || 0, heal: a.heal || 0, eva: a.eva || 0, value: Math.round(a.price * M.price), weight: a.wc === 'heavy' ? 8 : a.wc === 'medium' ? 5 : 2,
      lvl: Math.max(a.lvl || 1, M.lvl), vis: { armor: a.vis, armorCol: m === 'mithril' ? 0xb8d8e8 : m === 'adamantite' ? 0x3a4458 : m === 'orichalcum' ? 0xc8a060 : m === 'steel' ? 0xc8ccd4 : undefined },
      rarity: m === 'adamantite' || m === 'orichalcum' ? 'rare' : m === 'mithril' ? 'fine' : 'common',
    });
  }
}
// Made only to measure, by a tailor (rpg/tailor.js PATTERNS), from silk you bring.
add('spidersilk_shirt', { name: 'Spider-silk Shirt', type: 'armor', slot: 'body', def: 3, wc: 'cloth', value: 300, weight: 1, lvl: 3, vis: { armor: 'cloth' }, rarity: 'fine',
  desc: 'A shirt woven close from giant spider silk. It moves like linen and turns a blade almost as well as leather, and it still counts as cloth.' });
add('silk_finery', { name: 'Silk Finery', type: 'armor', slot: 'body', def: 1, wc: 'cloth', attr: { cha: 2 }, value: 360, weight: 1, vis: { armor: 'fine' }, silk: true, rarity: 'fine',
  desc: 'Imperial silk cut to measure: a doublet over a linen shirt, or a gown to the floor. People treat whoever wears it as somebody, and prices and persuasion follow.' });
// Dresses (this game's own): worn by women only (rpg/character.js equipProblem; a man cannot put one on, and one that
// no longer can takes it off: settleGear). vis.armor 'dress', drawn as a dress (render/folk.js describe) by vis.gown:
// long (to the floor), sleeve (long sleeves of its own colour, a caster's gown), bodice (its own colour), trim (at the
// hem), band (the waist), apron, mail (mail sleeves).
// Cloth ones are a tailor's (rpg/tailor.js) and take a dye; light and medium ones are an armourer's.
export const DRESSES = {
  sundress: { name: 'Linen Sundress', wc: 'cloth', def: 1, attr: { cha: 1 }, lvl: 1, value: 24, col: 0xe8d48a, gown: {},
    desc: 'Light linen in a summer yellow, cool on the road and pleasant to look at.' },
  day_dress: { name: 'Townswoman\'s Dress', wc: 'cloth', def: 1, lvl: 1, value: 18, col: 0x7a5a6a, gown: { apron: 0xf0ece2 },
    desc: 'A plain wool dress with a linen apron over it: what most of E-Rantel\'s women wear to market.' },
  pinafore: { name: 'Pinafore Dress', wc: 'cloth', def: 2, heal: 1, lvl: 2, value: 34, col: 0x4a5a7a, gown: { apron: 0xf4f0e6 },
    desc: 'A sturdy working dress under a long white pinafore with deep pockets for bandages and herbs. +1 healing.' },
  travelling_dress: { name: 'Travelling Dress', wc: 'cloth', def: 2, eva: 2, lvl: 3, value: 60, col: 0x5a6a4a, gown: { bodice: 0x5a3a24, band: 0x3a2818 },
    desc: 'Wool cut short enough to walk in, under a leather bodice. Made for a long road. +2 evasion.' },
  dancers_dress: { name: 'Dancer\'s Dress', wc: 'cloth', def: 1, eva: 4, attr: { cha: 1 }, lvl: 4, value: 140, col: 0xb03a4a, rarity: 'fine', gown: { band: 0xd4a82a, trim: 0xd4a82a },
    desc: 'Red silk that swirls when she turns, gold at the hem. A dancer\'s feet are hard to catch. +4 evasion.' },
  ball_gown: { name: 'Velvet Ball Gown', wc: 'cloth', def: 1, attr: { cha: 3 }, lvl: 5, value: 480, col: 0x5a1a3a, rarity: 'fine', gown: { long: true, trim: 0xc0a040, band: 0xc0a040 },
    desc: 'Wine-dark velvet to the floor, trimmed in gold thread. Doors open for whoever wears it.' },
  riding_habit: { name: 'Riding Habit', wc: 'light', def: 3, eva: 1, lvl: 4, value: 120, col: 0x2a3a4a, rarity: 'fine', gown: { bodice: 0x1e2a36, band: 0x6a4a2a },
    desc: 'A divided skirt and a fitted jacket of heavy twill, made for the saddle and good against brambles.' },
  temple_dress: { name: 'Temple Vestment Dress', wc: 'cloth', def: 2, mp: 6, heal: 3, lvl: 6, value: 240, col: 0xe8e2d4, rarity: 'fine', gown: { long: true, band: 0xc0a040, trim: 0xc0a040 },
    desc: 'The long white dress of a temple\'s sisters, girded in gold. +3 healing, +6 MP.' },
  battle_dress: { name: 'Battle Dress', wc: 'light', def: 5, eva: 2, lvl: 8, value: 380, col: 0x7a2a2a, rarity: 'fine', gown: { bodice: 0x5a3a24, band: 0x2a1a10 },
    desc: 'A boiled-leather bodice laced over a short, layered skirt: as good as leather armour, and freer at the knee.' },
  spellweave_dress: { name: 'Spellweave Dress', wc: 'cloth', def: 2, mp: 12, matk: 3, lvl: 10, value: 640, col: 0x3a2a6a, rarity: 'fine', gown: { long: true, sleeve: true, trim: 0xc8ccd4, band: 0xc8ccd4 },
    desc: 'Violet cloth woven with silver thread that holds a little mana. +3 spell power, +12 MP.' },
  spidersilk_dress: { name: 'Spider-silk Dress', wc: 'cloth', def: 4, eva: 3, lvl: 12, value: 760, col: 0xe8e8f0, rarity: 'fine', gown: { trim: 0xc8c8d4 },
    desc: 'Giant spider silk woven close: it moves like linen and turns a blade like leather, and still counts as cloth.' },
  war_dress: { name: 'Mail-skirted War Dress', wc: 'medium', def: 8, lvl: 14, value: 980, col: 0x3a3a5a, rarity: 'fine', gown: { mail: true, bodice: 0x8a8e94, band: 0x5a5e64 },
    desc: 'A knight\'s gambeson and mail cut as a dress, the mail falling to the knee over a wool skirt.' },
  mithril_dress: { name: 'Mithril-thread Dress', wc: 'light', def: 9, eva: 3, mdef: 3, lvl: 22, value: 5400, col: 0xb8d8e8, rarity: 'rare', gown: { long: true, sleeve: true, trim: 0xe8f4ff, band: 0xe8f4ff },
    desc: 'Mithril drawn as fine as hair and woven into silk. It shimmers like water and stops a sword. +3 evasion, +3 magic defence.' },
  moonlace_gown: { name: 'Moonlace Gown', wc: 'cloth', def: 3, mdef: 5, mp: 18, matk: 5, lvl: 25, value: 6400, col: 0x8aa0d8, rarity: 'rare', gown: { long: true, sleeve: true, trim: 0xf0f4ff, band: 0xf0f4ff },
    desc: 'Pale blue lace said to be worked only by moonlight. +5 spell power, +18 MP, +5 magic defence.' },
  starlight_gown: { name: 'Starlight Gown', wc: 'cloth', def: 5, mdef: 8, mp: 30, matk: 8, lvl: 40, value: 19000, col: 0x1a1a3a, rarity: 'rare', gown: { long: true, sleeve: true, trim: 0xe8e0a0, band: 0xe8e0a0 },
    desc: 'Midnight silk sewn with tiny crystals that catch any light like stars. +8 spell power, +30 MP, +8 magic defence.' },
  orichalcum_war_dress: { name: 'Orichalcum War Dress', wc: 'medium', def: 18, lvl: 45, value: 26000, col: 0xc8a060, rarity: 'rare', gown: { mail: true, bodice: 0xc8a060, band: 0x8a6a30 },
    desc: 'Orichalcum scale laid over a long mail skirt: a queen\'s armour, made to be seen on a battlefield.' },
};
for (const [id, d] of Object.entries(DRESSES)) {
  const { col, gown, wc, ...o } = d;
  add(id, { type: 'armor', slot: 'body', wc, mp: 0, matk: 0, heal: 0, eva: 0, ...o, weight: wc === 'medium' ? 4 : wc === 'light' ? 2 : 1, dress: true,
    rarity: d.rarity || 'common', vis: { armor: 'dress', armorCol: col, gown } });
}
add('silk_cloak', { name: 'Silk-lined Cloak', type: 'cloak', slot: 'cloak', def: 1, eva: 2, value: 200, weight: 0, silk: true, rarity: 'fine',
  desc: 'Wool outside and Imperial silk within, cut to swing clear of the legs. Light enough to fight in.' });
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
add('spirit_fetish', { name: 'Spirit Fetish', type: 'acc', slot: 'acc', matk: 2, mdef: 1, value: 110, weight: 0, desc: 'Feathers, a bird skull and knotted cord: a shaman\'s way to the spirits. Spell and Nature power +2, Magic Defence +1.' });
add('charm_luck', { name: 'Lucky Charm', type: 'acc', slot: 'acc', crit: 3, value: 300, weight: 0 });
add('holy_symbol', { name: 'Holy Symbol', type: 'acc', slot: 'acc', heal: 3, mdef: 1, value: 120, weight: 0 });
add('dark_symbol', { name: 'Death\'s-Head Fetish', type: 'acc', slot: 'acc', heal: 3, mdef: 1, value: 120, weight: 0, desc: 'A bone charm of the dark powers. Focuses negative or infernal prayer as a holy symbol focuses holy prayer.' });
add('nazarick_ring', { name: 'Ring of the Sorcerer King\'s Favour', type: 'acc', slot: 'acc', def: 3, mdef: 3, hpPct: 0.1, mp: 10, value: 8000, weight: 0, rarity: 'rare', desc: 'A plain ring of black metal, given by the Sorcerer King\'s own hand. Those of Nazarick who see it treat you differently.' });
add('ring_mental', { name: 'Ring of Clear Mind', type: 'acc', slot: 'acc', resist: { mental: 0 }, value: 2500, weight: 0, rarity: 'rare', desc: 'Grants immunity to mind-affecting magic.' });
// Named gear for every stage of the game, beginner to end (data/gear.js); where to find it is in data/treasure.js.
defineGear(add, WEAPONS);
defineCanonGear(add, WEAPONS); // the story's own equipment
defineCanonItems(add, WEAPONS); // and its other items: World Items, YGGDRASIL tools, the New World's potions
if (OVERHAUL) defineSets(add); // the class tree's armour sets (data/sets.js)
defineLegends(add, WEAPONS); // this game's own Legends and World weapons, three and one for every weapon type (data/legends.js)

// Consumables. use: {heal, healPct, mp, sp, cure:[], dmg, dtype, aoe, flee, buff, field, battle}
add('potion_minor', { name: 'Minor Healing Potion', type: 'consumable', stack: true, value: 110, weight: 0, use: { heal: 40, battle: true, field: true }, desc: 'A blue potion brewed in the New World by herbal alchemy.' });
add('potion_healing', { name: 'Healing Potion', type: 'consumable', stack: true, value: 320, weight: 0, use: { heal: 100, battle: true, field: true } });
add('potion_greater', { name: 'Greater Healing Potion', type: 'consumable', stack: true, value: 1400, weight: 0, use: { heal: 260, battle: true, field: true }, rarity: 'fine' });
add('potion_red', { name: 'Red Healing Potion', type: 'consumable', stack: true, value: 3000, weight: 0, use: { healPct: 0.6, battle: true, field: true }, rarity: 'rare', canon: true, grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown', desc: 'A blood-red potion from YGGDRASIL that never spoils. Ainz gave one to a hurt adventurer, and the Bareares spent years trying to brew it; the Slane Theocracy calls such potions the Blood of God. Heals 60% of max HP.' });
add('mana_potion', { name: 'Mana Potion', type: 'consumable', stack: true, value: 220, weight: 0, use: { mp: 30, battle: true, field: true } });
add('dark_salve', { name: 'Grave Salve', type: 'consumable', stack: true, value: 150, weight: 0, use: { heal: 45, negative: true, battle: true, field: true }, desc: 'A black paste of grave-dust and negative energy. Heals the undead; sickens the living.' });
add('stamina_draught', { name: 'Stamina Draught', type: 'consumable', stack: true, value: 60, weight: 0, use: { sp: 25, battle: true, field: true } });
add('antidote', { name: 'Antidote', type: 'consumable', stack: true, value: 40, weight: 0, use: { cure: ['poison', 'fester', 'bleed'], heal: 5, battle: true, field: true } });
add('holy_water', { name: 'Holy Water', type: 'consumable', stack: true, value: 80, weight: 0, use: { dmg: 26, dtype: 'holy', aoe: 1, range: 4, battle: true, only: ['undead', 'demon', 'fallen'], mult: 1.6 }, desc: 'Thrown: burns undead, demons and fallen angels in a small area. The living are only splashed.' });
add('unholy_water', { name: 'Unholy Water', type: 'consumable', stack: true, value: 80, weight: 0, use: { dmg: 26, dtype: 'negative', aoe: 1, range: 4, battle: true }, desc: 'Thrown: negative energy withers the living in a small area, and sears angels worst. The undead are untouched.' });
add('alchemist_fire', { name: 'Alchemist\'s Fire', type: 'consumable', stack: true, value: 90, weight: 0, use: { dmg: 20, dtype: 'fire', aoe: 1, range: 4, battle: true, status: ['burn', 0.6, 2, 4] } });
// the story's (data/canon_items.js has the rest): Ainz gave two of these horns to Enri Emmot of Carne Village
add('horn_goblin', { name: 'Horn of the Goblin General', type: 'consumable', stack: true, value: 5000, weight: 0, rarity: 'rare', canon: true, grade: 'YGGDRASIL', holder: 'Ainz Ooal Gown, who gave two to Enri Emmot',
  use: { summon: { id: 'goblin', n: 6, turns: 99, lvl: 10, name: 'Goblin of the Troop' }, battle: true },
  desc: 'A YGGDRASIL horn that calls a troop of goblins who serve whoever blew it. Ainz gave two to Enri Emmot of Carne Village, and the first brought her nineteen. In battle: blow it toward a free cell within 3 and six goblins answer and fight for you until the battle ends. One use.' });
add('smoke_pellet', { name: 'Smoke Pellet', type: 'consumable', stack: true, value: 60, weight: 0, use: { flee: true, battle: true }, desc: 'Guarantees escape from an ordinary battle.' });
add('bread', { name: 'Bread', type: 'consumable', stack: true, value: 2, weight: 0, use: { heal: 6, field: true, food: true } });
add('rations', { name: 'Travel Rations', type: 'consumable', stack: true, value: 5, weight: 0, use: { heal: 12, field: true, food: true } });
add('nazarick_apple', { name: 'Apple from the Sixth Floor', type: 'consumable', stack: true, value: 40, weight: 0, use: { heal: 30, sp: 15, field: true, food: true }, desc: 'A red apple from the orchard Pinison Pol Perlia keeps on the Sixth Floor of Nazarick, under a sky that never burns it. Crisp, and sweeter than anything grown outside.' });
add('great_tree_leaf', { name: 'Leaf of the Great Tree', type: 'consumable', stack: true, value: 60, weight: 0, use: { heal: 20, mp: 25, field: true }, desc: 'A broad green leaf from the one living tree on the Eighth Floor of Nazarick, given by the beetle who tends it. Chewed, it tastes of rain, and clears the head (restores 20 HP and 25 MP).' });
add('roast_meat', { name: 'Roast Meat', type: 'consumable', stack: true, value: 8, weight: 0, use: { heal: 20, sp: 10, field: true, food: true } });
add('herb_stew', { name: 'Herb Stew', type: 'consumable', stack: true, value: 15, weight: 0, use: { heal: 30, mp: 8, field: true, food: true } });
add('ale', { name: 'Ale', type: 'consumable', stack: true, value: 3, weight: 0, use: { sp: 5, field: true, food: true } });

// An Alchemist's brews (this game's own): an Alchemist can hold one of these flasks in the weapon hand and fight
// with it. Each blow is a flask of it thrown (range 4, aimed and powered by Intelligence); the one in hand is the
// sample they brew from, so none is used up. dmg: the splash's dice before the Alchemist's levels add to them
// (character.js brewWeapon); col: the colour of the flask and its burst. What else each does when it hits:
// onHits, statuses on the foe hit (as a weapon's); mend [base, per Alchemist level], heal the most hurt living ally
// within 3 cells of the thrower; mana / vigor [base, per level], back to the thrower's MP / SP; cleanse, lift
// poison, festering or bleeding off one ally within 3. Holy Water is not one: it harms only the undead, demons and
// fallen angels, and is kept for throwing as it is.
export const BREWS = {
  smoke_pellet: { dmg: [1, 3], dtype: 'blunt', col: 'smoke', onHits: [['blind', 0.35, 2]], text: 'Bursts in a choking cloud that can blind the foe it hits' },
  alchemist_fire: { dmg: [4, 9], dtype: 'fire', col: 'flame', onHits: [['burn', 0.4, 2, 4]], text: 'Bursts into flame and can set the foe alight' },
  unholy_water: { dmg: [3, 7], dtype: 'negative', col: 'dark', text: 'Withers the living with negative energy' },
  dark_salve: { dmg: [2, 6], dtype: 'negative', col: 'dark', onHits: [['fester', 0.3, 2]], text: 'Grave-dust that sickens the living and can leave a festering wound' },
  antidote: { dmg: [1, 4], dtype: 'acid', col: 'green', cleanse: true, text: 'Its spray lifts poison, festering or bleeding off one ally near you' },
  potion_minor: { dmg: [1, 3], dtype: 'blunt', col: 'blue', mend: [5, 1], text: 'Its spray heals the most hurt ally near you' },
  potion_healing: { dmg: [1, 3], dtype: 'blunt', col: 'blue', mend: [9, 1.5], text: 'Its spray heals the most hurt ally near you' },
  potion_greater: { dmg: [1, 4], dtype: 'blunt', col: 'blue', mend: [14, 2], text: 'Its spray heals the most hurt ally near you' },
  mana_potion: { dmg: [1, 3], dtype: 'arcane', col: 'mana', mana: [2, 0.5], text: 'The fumes give you back a little mana' },
  stamina_draught: { dmg: [1, 3], dtype: 'blunt', col: 'stamina', vigor: [2, 0.4], text: 'The fumes give you back a little stamina' },
};
for (const [id, b] of Object.entries(BREWS)) if (STORE[id]) STORE[id].brew = b;
// What a brew is as a weapon (character.js brewWeapon fills in its dice and damage type)
export const BREW_W = { name: 'Brew', vis: 'flask', range: 4, cls: 'simple', ranged: true, brew: true, crit: 5, critMult: 1.5, weight: 0 };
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
const TOMES = { flower_field: 200, mana_suppression: 2200, mana_sight: 1200, charm_person: 400, sleep: 300, invisibility: 900, fly: 2500, fireball: 3500, lightning: 3200, haste: 2800, magic_shield: 350, acid_arrow: 900, fear: 900, touch_of_undeath: 500 };
for (const [sp, v] of Object.entries(TOMES)) add('tome_' + sp, { name: 'Tome: ' + sp.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '), type: 'book', value: v, weight: 1, teaches: sp });
// The story's spells, metamagic and martial arts (data/canon_magic.js): a tome for every spell, a manual for every
// martial art, and a scroll for each battle spell up to the 5th tier (data/treasure.js says where each is sold).
const TOME_VALUE = [80, 300, 800, 2500, 5000, 9000, 16000, 28000, 45000, 70000, 110000, 200000];
const ORDW = ['0th', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
for (const [id, a] of Object.entries(CANON_SPELLS)) {
  const what = a.superTier ? `the super-tier spell ${a.name}` : `the ${ORDW[a.tier]}-tier spell ${a.name}`;
  const rarity = a.superTier ? 'legend' : a.tier >= 8 ? 'rare' : a.tier >= 5 ? 'fine' : 'common';
  add('tome_' + id, { name: 'Tome: ' + a.name, type: 'book', value: TOME_VALUE[a.tier], weight: 1, teaches: id, canon: true, rarity,
    desc: `A spellbook of ${what}. Study it (two hours) to learn it for good, ${a.superTier ? 'if your total level is 70 or more' : 'if your magic reaches its tier'}.` });
  if (scrollable(a)) add('scroll_' + id, { name: 'Scroll: ' + a.name, type: 'scroll', stack: true, value: Math.round(TOME_VALUE[a.tier] * 0.35), weight: 0, use: { cast: id, battle: true }, canon: true, rarity: a.tier >= 4 ? 'fine' : 'common',
    desc: `A scroll with ${what} written in it. Read it aloud in battle to cast the spell once, at least as strongly as its tier, whoever you are; the scroll is used up.` });
}
for (const [id, a] of Object.entries(CANON_MARTIAL)) {
  const name = a.name.replace('Martial Art: ', '');
  add('manual_' + id, { name: 'Manual: ' + name, type: 'book', value: 400 + (a.sp || 6) * 120, weight: 1, teaches: id, canon: true, rarity: (a.sp || 0) >= 12 ? 'fine' : 'common',
    desc: `The martial art ${name}, written down by someone who had mastered it, drills and all. Two hours of practice teach it to anyone who fights by trade.` });
}
add('tome_negative_energy', { name: 'Tome of Negative Energy', type: 'book', value: 2400, weight: 1, desc: OVERHAUL ? 'Forbidden study of death magic. It teaches nothing to a reader without a teacher, but somebody who works with the dead would be glad of it.' : 'Forbidden study of death magic. A requirement for the Necromancer class.', rarity: 'fine' });
add('die_renewal', { name: 'Die of Renewal', type: 'material', stack: true, value: 1000, weight: 0.1, rarity: 'fine', desc: 'Carry to unlock Reroll beside Keep at level-up. Each reroll spends one die to change this level’s skills and passives wherever another result is possible.' });
add('seal_choice', { name: 'Seal of Choice', type: 'material', stack: true, value: 1500, weight: 0.1, rarity: 'rare', desc: 'Carry to choose each skill and passive at one level-up. Takes priority over the Die of Renewal. One seal is spent when you confirm.' });
// (the class tree: nothing is left to the dice, so neither has a use; the Magicians' Guild no longer sells them, and
// gives their whole price back for them: GONE below, game.js sellPrice, rpg/moveover.js)
export const GONE = OVERHAUL ? ['die_renewal', 'seal_choice'] : [];
for (const id of GONE) Object.assign(ITEMS[id], { gone: true, desc: 'It has no use now: every skill and passive is chosen, never rolled. The Magicians\' Guild gives its whole price back for it.' });
add('codex_unmaking', { name: 'Codex of Unmaking', type: 'book', value: 20000, weight: 1, respec: true, rarity: 'rare', desc: 'Read aloud to someone, it unwrites every racial and job level they have taken, but not the experience behind them. They keep their character level and choose their classes again, one level at a time. Every attribute point they spent comes back to be spent again; crafts and spells learned from tomes stay. The book crumbles once read.' });
// this game's own (the owner's request): one page of it, for one level (game/game.js unmakeOne)
add('page_unmaking', { name: 'Page of Unmaking', type: 'book', value: 1000, weight: 0.1, unlevel: true, rarity: 'fine', desc: 'A single black page cut from a Codex of Unmaking. Choose one class of whoever it is read to: its latest level is unwritten, with what that level taught, and given back to be chosen again in any class open to them. Everything else stays as it is, the character level too. The page burns away once read.' });
// this game's own: a sister to the Codex of Unmaking that unwrites the race as well (game/game.js rebirth)
add('codex_rebirth', { name: 'Codex of Rebirth', type: 'book', value: 30000, weight: 1, rebirth: true, rarity: 'rare', desc: 'A codex bound in pale, seamless leather (this game\'s own invention, a sister to the Codex of Unmaking). Read aloud to someone, it unwrites their race with every racial and job level they have taken: they are born again as the race the reader chooses, body and all, keeping their character level and the experience behind it, and choose every level again, racial and job alike, as the new race can take them. Every attribute point they spent comes back to be spent again; crafts and spells learned from tomes stay. Not for those the story made as they are. The book crumbles once read.' });
// This game's own invention, in the manner of YGGDRASIL's appearance items (rpg/barber.js).
// This game's own inventions, in the manner of YGGDRASIL's appearance and race-change items (rpg/barber.js): the
// Draught of the Other Self (the Magician Guild, the Tomb's buyer) and the Incense of Rebirth (the Tomb's buyer only).
add('draught_other_self', { name: 'Draught of the Other Self', type: 'consumable', use: { special: 'othersex', field: true }, value: 2500, weight: 0.2, rarity: 'rare',
  desc: 'A violet draught in a stoppered vial (this game\'s own invention). Whoever drinks it is remade as the other sex: body, face, voice. Race, levels, name, memories and everything learned stay; whatever the new body cannot have (a beard, say) is gone. One draught. Use it outside battle on yourself or someone with you.' });
add('incense_rebirth', { name: 'Incense of Rebirth', type: 'consumable', use: { special: 'rebirth', field: true }, value: 20000, weight: 0.3, rarity: 'legend',
  desc: 'A cone of black incense in a silver dish (this game\'s own invention): whoever breathes all its smoke is reborn as a race of their choosing, as the Seeds of the World Tree would make them. Job levels stay; racial levels the new race cannot hold are unmade and wait to be chosen again. It burns once. Use it outside battle on yourself or someone in your party.' });
add('mirror_remaking', { name: 'Mirror of Remaking', type: 'tool', value: 6000, weight: 1, remake: true, rarity: 'rare', desc: 'A hand mirror in a silver frame. Whoever looks into it is remade as they choose, as at their making: skin, height, build, eyes, the marks of the face, hair, and the features of their race. Not their race, their sex or their clothes. The glass clouds over after one use.' });
add('book_history', { name: 'History of the Kingdom', type: 'book', value: 60, weight: 1, lore: 'The Re-Estize Kingdom was founded some two hundred years ago. Its nobles now fight the royal faction more than they fight its enemies, and every autumn the Baharuth Empire marches on the Katze Plains to bleed it further.' });
add('book_gods', { name: 'The Six Great Gods', type: 'book', value: 60, weight: 1, lore: 'The Slane Theocracy worships Six Great Gods who appeared six hundred years ago and saved humanity. The Kingdom honours four of them. Every hundred years, it is said, beings of great power appear in the world.' });

// Materials
const MATS = {
  wood: ['Wood', 2], stone: ['Stone', 1], iron_ore: ['Iron Ore', 8], iron_ingot: ['Iron Ingot', 22], steel_ingot: ['Steel Ingot', 60], mithril_ore: ['Mithril Ore', 160], mithril_ingot: ['Mithril Ingot', 420], orichalcum_ingot: ['Orichalcum Ingot', 1600], adamantite_ingot: ['Adamantite Ingot', 6000],
  leather: ['Leather', 12], wolf_pelt: ['Wolf Pelt', 18], boar_hide: ['Boar Hide', 15], cloth: ['Cloth', 6], enfine_herb: ['Enfine Herb', 14], mushroom: ['Forest Mushroom', 3], wheat: ['Wheat', 1],
  raw_meat: ['Raw Meat', 3], bone: ['Bone', 1], bone_dust: ['Bone Dust', 6], goblin_ear: ['Goblin Ear', 3], ogre_tusk: ['Ogre Tusk', 40], troll_hide: ['Troll Hide', 120],
  ectoplasm: ['Ectoplasm', 30], lich_dust: ['Lich Dust', 300], dirt: ['Dirt', 0], sand: ['Sand', 0], gemstone: ['Gemstone', 250], silk: ['Spider Silk', 25],
};
for (const [id, [name, v]] of Object.entries(MATS)) add(id, { name, type: 'material', stack: true, value: v, weight: 0 });
for (const [id, [name, v, desc]] of Object.entries(GEAR_MATS)) add(id, { name, type: 'material', stack: true, value: v, weight: 0, desc });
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


// ------------------------------------------------------------------------------------------ descriptions
// What each thing is, in a line or two. The numbers are on the item's stat grid (rpg/character.js itemStats);
// where it comes from and what it makes are worked out from the loot tables and recipes (ui/ui.js itemSources).
const KIND_TEXT = {
  dagger: 'A short stabbing blade. Quick in the hand and easy to hide, it finds the gaps in armour more often than anything else.',
  shortsword: 'A short, light blade for a thrust or a quick cut. A nimble fighter wields it with finesse, from Dexterity.',
  longsword: 'A straight double-edged sword. The weapon of knights, and of most adventurers who can afford one.',
  greatsword: 'A two-handed blade nearly as long as a man is tall. Slow to bring round, but one blow can end a fight.',
  handaxe: 'A woodsman\'s axe balanced for fighting. Cheap, sturdy, and found in every village.',
  battleaxe: 'A heavy bearded axe for one hand. It bites deep through mail.',
  greataxe: 'A two-handed axe with a broad crescent head. Clumsy, brutal, and very hard to stop.',
  mace: 'A flanged metal head on a short haft. It crushes through armour where a blade would turn, and priests favour it.',
  club: 'A length of seasoned hardwood. Anyone can swing one.',
  spear: 'A long ash shaft with a leaf-shaped head. It reaches over a friend\'s shoulder to the enemy behind.',
  halberd: 'An axe blade, a spike and a hook on a long pole. The weapon of city guards and pikemen, it reaches past the front rank.',
  shortbow: 'A small hunting bow of yew. It shoots across a field, but is useless against an enemy standing at your side.',
  longbow: 'A tall war bow that takes a strong arm to draw. It shoots further than any other, but not point-blank.',
  staff: 'A plain walking staff shod at both ends. Magic casters carry one to steady their spells.',
  wand: 'A short rod of carved wood that spits a bolt of raw magic at a distance.',
  wraps: 'Cloth strips bound round the knuckles. A monk fights bare-handed; these add a little to each blow.',
  knuckles: 'Metal knuckles for a monk\'s fists. They add to bare-handed damage, which grows with monk training.',
  katana: 'A curved, single-edged sword of the southern lands, rare in the Kingdom. Light and very sharp: it finds a critical cut more often than any straight sword, and cuts deeper when it does.',
  musket: 'A long black-powder gun. Guns came into this world with the players of YGGDRASIL; a few southern and dwarven smiths copy them. The ball goes through 40% of armour and is too fast to knock aside, but only a Gunner is trained to shoot one well.',
  pistol: 'A short black-powder gun for one hand. Less reach than a musket, but it leaves the other hand free. The ball goes through 30% of armour and cannot be deflected; only a Gunner is trained to shoot one well.',
  shuriken: 'A flat throwing star of sharpened steel. A Ninja throws them from the hand faster than the eye can follow; they are thrown at range, with Dexterity, and land a critical cut more often than most.',
  kunai: 'A short leaf-bladed throwing knife with a ring at the pommel. Heavier than a shuriken and shorter in reach, it goes in deeper. Thrown at range, with Dexterity.',
  whip: 'A braided leather lash. It cracks two cells away, over an ally\'s shoulder, and a nimble hand uses it with finesse (Str or Dex, the better). The tool of a Beast Tamer.',
};
if (OVERHAUL) Object.assign(KIND_TEXT, NEW_KIND_TEXT, GUN_TEXT); // (data/newgear.js)
const MAT_TEXT = {
  crude: 'Crude work: soft, badly tempered iron from a goblin\'s forge or a village smith in a hurry.',
  iron: 'Plain iron, what most soldiers and copper-plate adventurers carry.',
  steel: 'Good steel, harder and keener than iron. Silver-plate adventurers save for it.',
  mithril: 'Mithril: a silvery metal, lighter than steel and far stronger. The Guild\'s mithril plate is named for it.',
  orichalcum: 'Orichalcum: a rare golden metal that only master smiths can work. Few outside the highest-ranked teams ever hold any.',
  adamantite: 'Adamantite: the hardest metal known in this world. Its name is the highest rank the Adventurers\' Guild gives.',
};
const BODY_TEXT = {
  clothes: 'A wool shirt, breeches and a jerkin. They keep the weather off and do nothing else.',
  robe: 'A simple robe for an apprentice of magic, stitched with a few focusing sigils.',
  magerobe: 'A robe woven with mana-conducting thread. Arcane casters wear it for the extra mana and spell power.',
  vestments: 'A priest\'s robes of office, blessed in a temple. They strengthen healing prayers.',
  gi: 'A monk\'s loose training clothes. The body moves freely in them, so dodging comes easier.',
  leather_armor: 'Boiled leather over chest and shoulders. Light, quiet, and enough to turn a glancing blow.',
  studded_armor: 'Leather armour riveted with metal studs. A little heavier, a lot tougher.',
  hide_armor: 'Thick furred hides stitched by hunters. Rough, warm, and good against teeth and claws.',
  chainshirt: 'A short shirt of riveted rings worn under a tunic. It stops cuts without weighing you down much.',
  chainmail: 'A hauberk of rings to the knee, with a coif for the head. Proper soldier\'s armour.',
  banded: 'Overlapping metal bands riveted to leather. Heavy, noisy, and hard to get through.',
  fullplate: 'A complete harness of fitted plates from foot to throat. The best protection a warrior can wear, if they can carry it.',
};
const DESC = {
  staff_oak: 'A staff cut from a living oak and dried for a year. It focuses a caster\'s magic better than a plain staff.',
  staff_magus: 'A magus\'s staff capped with a mana-stone. It adds to its wielder\'s mana and spell power.',
  staff_deathcult: 'The staff of a high priest of Zurrernorn, the death cult that plotted under E-Rantel\'s cemetery. Black wood, cold to the touch, thick with negative energy.',
  holy_mace: 'A mace blessed at the altar of the Four. It strikes with holy force and strengthens its bearer\'s healing.',
  stiletto_clem: 'One of a pair of slim orichalcum-coated mithril stilettos from Clementine\'s collection. Made for finding the heart between the ribs. She fights with one in each hand; anyone trained in Two-Weapon Fighting can do the same, with the second in the off hand. (In the story her blades hold spells that go off on a hit; this game does not model that.)',
  amulet_brain: 'A plain necklace with a protective enchantment, the kind Brain Unglaus wore over his chain shirt with a ring of the same kind.',
  clementine_mail: 'Light scale armour hung all over with the plates of adventurers she has killed: copper, iron, silver, gold, and more. It rattles when she walks. That is the point.',
  morningstar_clem: 'The spiked mace Clementine carries for the dead: a stiletto is no use against a skeleton.',
  wooden_shield: 'A round shield of planks bound in rawhide. Cheap; it will split, but not today.',
  iron_shield: 'An iron-faced heater shield over a wooden core. A soldier\'s shield.',
  mithril_shield: 'A mithril shield, as light as wood and harder than steel.',
  tower_shield: 'A shield as tall as its bearer: a wall to hide behind. It is heavy, and you dodge badly behind it.',
  leather_cap: 'A padded leather cap. Better than nothing.',
  iron_helm: 'An open-faced iron helm with a nasal guard.',
  wizard_hat: 'A wide-brimmed hat of the kind travelling magic casters wear. Something in the stitching holds a little extra mana.',
  leather_gloves: 'Supple leather gloves for the road and for work.',
  gauntlets: 'Articulated plate gauntlets: heavy armour for the hands.',
  boots: 'Stout leather boots, resoled more than once.',
  iron_boots: 'Boots with iron plates over the shins and toes.',
  cloak: 'A heavy wool cloak with a hood. Keeps off the rain and the cold on the road.',
  cloak_shadow: 'A cloak of grey cloth that seems to blur at the edges. Its wearer is harder to hit.',
  ring_protection: 'A silver ring with a faint warding enchantment, against blows and spells alike.',
  amulet_health: 'A red stone set in bronze. It strengthens the wearer\'s body and vitality.',
  ring_mana: 'A ring with a blue stone that holds a reserve of mana.',
  ring_might: 'A heavy iron ring enchanted to lend its wearer strength.',
  charm_luck: 'A four-leafed clover pressed in a brass locket. Superstition, mostly; but blows do seem to land true a little more often.',
  holy_symbol: 'The sign of the gods in silver on a chain. It focuses a priest\'s prayers.',
  potion_healing: 'A healing potion brewed from Enfine herbs and forest mushrooms by a skilled alchemist. Blue, like every potion made in this world.',
  potion_greater: 'A strong blue potion that only master alchemists can brew. Very expensive.',
  mana_potion: 'Enfine herbs and ectoplasm, brewed to a pale violet. It restores a magic caster\'s mana.',
  stamina_draught: 'A bitter draught that brings back a fighter\'s wind.',
  antidote: 'An extract of mushroom and Enfine herb. It cures poison, cleans a festering wound and stops bleeding.',
  alchemist_fire: 'A clay flask of sticky liquid that bursts into flame when it breaks. Thrown, it burns everyone in a small area and can set them alight.',
  bread: 'A round loaf from a village oven.',
  rations: 'Hard bread, dried meat and cheese wrapped for the road. A journey on foot beyond the map eats them by the day.',
  roast_meat: 'Meat roasted over a fire. Filling, and it puts some strength back in your legs.',
  herb_stew: 'A stew of meat, mushroom and Enfine herb. It restores health and a little mana.',
  ale: 'A mug of village ale.',
  scroll_magic_arrow: 'A scroll with the first-tier spell Magic Arrow written in it. Read it aloud in battle to cast the spell once; the scroll is used up.',
  scroll_fireball: 'A scroll with the third-tier spell Fireball written in it. Read it aloud in battle to cast the spell once; the scroll is used up.',
  scroll_healing: 'A scroll with the first-tier prayer Light Healing written in it. Read it aloud to cast it once; the scroll is used up.',
  scroll_summon_angel: 'A scroll with the third-tier spell Summon Angel written in it. Read it aloud in battle to call an angel to fight beside you.',
  book_history: 'A worn history of the Re-Estize Kingdom, from its founding to the quarrels of its nobles. Read it, or have its learning worked into armour or a trinket at an anvil (Clever, 2 points).',
  book_gods: 'A primer on the Six Great Gods, as the Slane Theocracy teaches them. Read it, or have its teaching worked into armour or a trinket at an anvil (Wise, 2 points).',
  wood: 'Split logs. Chop them from trees outside towns with a woodcutter\'s axe; builders always need them.',
  stone: 'Rough-cut building stone. Quarry it with a pickaxe from bare grey rock (the Azerlisia foothills, stony hills), pick up loose stones lying in the grass, or set labourers to gather it.',
  iron_ore: 'Rust-red rock threaded with iron. Mine it from ore veins with a pickaxe; a forge smelts two into an ingot.',
  iron_ingot: 'A bar of smelted iron, ready for the anvil.',
  steel_ingot: 'Iron worked twice through the forge into steel.',
  mithril_ore: 'Rock with silvery threads of mithril through it, found deep underground and in the old mine. Mine it with a pickaxe.',
  mithril_ingot: 'A bar of pure mithril. Few smiths in the Kingdom can work it.',
  orichalcum_ingot: 'A bar of orichalcum, the gold-red metal of legendary arms. Only the Imperial Armoury of Arwintar works it, or a master smith (smithing 45).',
  adamantite_ingot: 'A bar of adamantite, the hardest metal known. No smith in human lands will touch it; a master smith (smithing 60) might.',
  leather: 'Tanned hide, made at the anvil from wolf pelts or boar hides. Used for grips, straps and armour.',
  wolf_pelt: 'A grey wolf\'s pelt. Tan it into leather, or sell it to a furrier.',
  boar_hide: 'The bristly hide of a wild boar. It tans into good leather.',
  cloth: 'Woven wool cloth, sold by the bolt.',
  mushroom: 'An edible forest mushroom, picked where it grows. Cooks use it, and alchemists put it in potions and antidotes.',
  wheat: 'A sheaf of wheat. Three make two loaves at a kitchen. Taking it from someone\'s field is theft.',
  raw_meat: 'Fresh meat from a beast. Roast it over a campfire before you eat it.',
  bone: 'Bones from the dead, or the restless dead. Worth almost nothing.',
  bone_dust: 'Bone ground fine by necromantic magic, left in the remains of skeletons. Alchemists use it in holy and unholy water.',
  ogre_tusk: 'A yellowed tusk from an ogre\'s jaw: proof of the kill, and carvers buy them.',
  troll_hide: 'Grey-green troll hide that keeps trying to knit itself whole even after it is cut away. Scroll-makers value it.',
  ectoplasm: 'The cold, faintly glowing residue a wraith or a soul eater leaves when it is destroyed. Alchemists need it for mana potions and unholy water.',
  lich_dust: 'What is left of an elder lich when its body is destroyed: grey dust that still hums with negative energy. Magic guilds pay well for it.',
  dirt: 'A clod of earth. Worthless.',
  sand: 'A handful of sand. Worthless.',
  gemstone: 'A cut gemstone. Gems hold enchantments well; creating golems and binding spirits both call for them.',
  silk: 'Fine, strong thread from the webs of giant marsh spiders. The lizardmen of Green Claw gather it and trade it cheaply.',
  letter_carne: 'A letter sealed for delivery. It is not yours to open.',
  package: 'A parcel wrapped in oilcloth and twine, to be delivered. What is inside is the sender\'s business.',
};
for (const it of Object.values(ITEMS)) {
  if (it.desc) continue;
  if (DESC[it.id]) it.desc = DESC[it.id];
  else if (it.teaches) it.desc = 'A spellbook. Study it to learn the spell written in it, if your magic can reach its tier.';
  else if (it.type === 'weapon' && KIND_TEXT[it.kind]) it.desc = KIND_TEXT[it.kind] + (it.weapon?.noMetal ? '' : ' ' + MAT_TEXT[it.mat]);
  else if (it.type === 'armor') {
    const k = Object.keys(BODY_TEXT).find((b) => it.id === b || it.id.startsWith(b + '_'));
    if (k) it.desc = BODY_TEXT[k] + (BODY[k].noMetal ? '' : ' ' + MAT_TEXT[it.mat] + (MATERIALS[it.mat].lighter ? ' Light enough to wear as one class lighter armour.' : ''));
  }
}

export const RARITY_COLOR = { common: '#d8d0c0', fine: '#6ab0ff', rare: '#d08aff', legend: '#ffb040', divine: '#ff5050', world: '#7af0e0' };

export function itemName(id) { return ITEMS[id]?.name || id; }
export function isEquip(it) { return it && ['weapon', 'armor', 'shield', 'head', 'hands', 'feet', 'acc', 'cloak'].includes(it.type); }
// What raises Presence (the owner's rule): Presence itself, Charisma (Presence is drawn from it), or a share of Presence.
export const raisesPresence = (it) => !!it && ((it.pres || 0) > 0 || (it.attr?.cha || 0) > 0 || (it.mods?.presPct || 0) > 0);
// A Bard's gear (rpg/character.js, the Bard's rule): the Bard line (data/gear.js, bard: true), and anything else worn
// that raises Presence (Silk Finery, a Laurel Crown, a Royal Tabard...). What is held stays an instrument: a weapon or a
// shield counts only if it is of the Bard line. (A pair of war fans, data/newgear.js, is a dancer's, and so a Bard's.)
export const bardGear = (it) => !!it && (!!it.bard || it.kind === 'fans' || (raisesPresence(it) && it.type !== 'weapon' && it.type !== 'shield'));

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
  // named gear (data/gear.js): enchanting materials at the alchemy table, then the anvil
  { id: 'ember_core', out: 'ember_core', n: 1, in: { alchemist_fire: 2, gemstone: 1 }, station: 'alchemy', skill: 'alchemy', lvl: 20, mins: 120 },
  { id: 'storm_glass', out: 'storm_glass', n: 1, in: { gemstone: 1, mana_potion: 2 }, station: 'alchemy', skill: 'alchemy', lvl: 30, mins: 150 },
  { id: 'snakestone', out: 'snakestone', n: 1, in: { gemstone: 1, antidote: 3 }, station: 'alchemy', skill: 'alchemy', lvl: 15, mins: 120 },
  { id: 'trollblood_ring', out: 'trollblood_ring', n: 1, in: { troll_hide: 2, gemstone: 1, potion_healing: 2 }, station: 'alchemy', skill: 'alchemy', lvl: 40, mins: 240 },
  { id: 'wolfskin_cloak', out: 'wolfskin_cloak', n: 1, in: { wolf_pelt: 2 }, station: 'anvil', skill: 'smithing', lvl: 0, mins: 60 },
  { id: 'fur_hat', out: 'fur_hat', n: 1, in: { wolf_pelt: 1 }, station: 'anvil', skill: 'smithing', lvl: 0, mins: 30 },
  { id: 'gambeson', out: 'gambeson', n: 1, in: { cloth: 4 }, station: 'anvil', skill: 'smithing', lvl: 0, mins: 90 },
  { id: 'buckler', out: 'buckler', n: 1, in: { iron_ingot: 1, wood: 1 }, station: 'anvil', skill: 'smithing', lvl: 2, mins: 60 },
  { id: 'spiked_knuckles', out: 'spiked_knuckles', n: 1, in: { knuckles_iron: 1, iron_ingot: 1 }, station: 'anvil', skill: 'smithing', lvl: 8, mins: 90 },
  { id: 'steel_sallet', out: 'steel_sallet', n: 1, in: { steel_ingot: 2, leather: 1 }, station: 'anvil', skill: 'smithing', lvl: 15, mins: 150 },
  { id: 'kite_shield', out: 'kite_shield', n: 1, in: { steel_ingot: 3, wood: 1, leather: 1 }, station: 'anvil', skill: 'smithing', lvl: 18, mins: 180 },
  { id: 'brigandine', out: 'brigandine', n: 1, in: { steel_ingot: 3, leather: 3, cloth: 2 }, station: 'anvil', skill: 'smithing', lvl: 20, mins: 240 },
  { id: 'ranger_cloak', out: 'ranger_cloak', n: 1, in: { wolf_pelt: 2, cloth: 3, leather: 1 }, station: 'anvil', skill: 'smithing', lvl: 12, mins: 120 },
  { id: 'ember_blade', out: 'ember_blade', n: 1, in: { longsword_steel: 1, ember_core: 2 }, station: 'anvil', skill: 'smithing', lvl: 22, mins: 240 },
  { id: 'rimebite_axe', out: 'rimebite_axe', n: 1, in: { battleaxe_steel: 1, rime_shard: 2 }, station: 'anvil', skill: 'smithing', lvl: 24, mins: 240 },
  { id: 'spiked_shield', out: 'spiked_shield', n: 1, in: { iron_shield: 1, steel_ingot: 2 }, station: 'anvil', skill: 'smithing', lvl: 25, mins: 180 },
  { id: 'thunderhead_spear', out: 'thunderhead_spear', n: 1, in: { spear_mithril: 1, storm_glass: 2 }, station: 'anvil', skill: 'smithing', lvl: 38, mins: 300 },
  { id: 'flamberge', out: 'flamberge', n: 1, in: { greatsword_mithril: 1, ember_core: 4 }, station: 'anvil', skill: 'smithing', lvl: 45, mins: 360 },
  { id: 'dragonscale_mail', out: 'dragonscale_mail', n: 1, in: { dragon_scale: 6, mithril_ingot: 2, leather: 4 }, station: 'anvil', skill: 'smithing', lvl: 55, mins: 600 },
  { id: 'dragontooth_halberd', out: 'dragontooth_halberd', n: 1, in: { halberd_orichalcum: 1, dragon_scale: 2, ember_core: 3 }, station: 'anvil', skill: 'smithing', lvl: 58, mins: 480 },
  ...(OVERHAUL ? [...NEW_RECIPES, ...STONE_RECIPES] : []), // (data/newgear.js)
];

// Thrown flasks: some only harm certain kinds (holy water burns undead and demons, nothing else).
export const flaskHurts = (U, v) => !U.only || U.only.some((t) => v.tags.includes(t));
export const flaskDamage = (U, v) => U.dmg * ((U.only && U.mult) || (U.dtype === 'negative' && v.tags.includes('angel') ? 1.6 : 1));

// Tiers: how far into the game a piece of gear belongs, by the level it asks for.
export const TIERS = ['beginner', 'early', 'mid', 'late', 'end'];
export const TIER_NAMES = { beginner: 'Beginner', early: 'Early game', mid: 'Mid game', late: 'Late game', end: 'End game' };
export const tierOf = (lvl = 1) => (lvl <= 3 ? 'beginner' : lvl <= 9 ? 'early' : lvl <= 19 ? 'mid' : lvl <= 31 ? 'late' : 'end');
for (const it of Object.values(STORE)) if (isEquip(it)) it.tier = tierOf(it.lvl || 1);
