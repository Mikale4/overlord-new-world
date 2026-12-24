// Tailors: clothes made to measure from the cloth, leather, pelts and silk you bring, and a fitting that changes
// what someone wears and its colours. Pure rules; the game layer (Game.tailorMake, Game.tailorRedress) moves the
// items, coin and time, and ui.openWardrobe shows them.
//
// Who tailors (TAILORS): the clothier's stall in E-Rantel's market square, the silk merchant on Arwintar's plaza and
// the cloth-and-silk stall on Re-Estize's plaza. They work while you wait: an hour for a fitting, one to six for a
// garment. Whoever is fitted must be there: you, your party, or one of your people standing with you. A garment
// made for someone who is not there goes into your pack, to put on them later (Equipment) or to give away.
//
// Colours belong to the garment (this game's own rule; rpg/character.js GARMENT_COLS): the clothes carry the shirt,
// trousers and the dye of a robe, gi or silk gown; a cloak carries its own colour. A fitting dyes what someone has on,
// and it keeps those colours when it comes off; one never worn is first worn in the wearer's present colours.
import { ITEMS } from '../data/items.js';

export const TAILORS = {
  stall_4: { title: 'Clothier and Tailor', bio: 'Sells clothes off a stall in the market square, and cuts and sews to measure from whatever cloth, leather or silk you bring.' },
  arw_stall_0: { title: 'Silk Merchant and Tailor', bio: 'Sells silks and glass from the south from a stall on the Central Plaza, and cuts and sews silk to measure for those who can pay.' },
  cap_stall_2: { title: 'Clothier', bio: 'Sells cloth and silk from a stall on the Central Plaza, and sews to measure from what you bring.' },
  feo_stall_2: { title: 'Tailor', bio: 'Sells cloth and furs from a stall in the market of Feo Jera, and cuts clothes to measure for a dwarf or anyone else.' },
  cc_stall_2: { title: 'Tailor', bio: 'Sells cloth from a stall on the market square of the Council City, and cuts clothes to measure for every shape of body, wings and tails allowed for.' },
  elm_stall_1: { title: 'Sailmaker and Tailor', bio: 'Sells cloth and rope from a stall on the market square of Elmsport, and sews clothes to measure with the same needle that mends the sails.' },
  holy_stall_2: { title: 'Vestment-maker', bio: 'Sells cloth from a stall on the market square of the Holy City, and sews vestments and plain clothes to measure from what you bring.' },
};
export const isTailor = (id) => !!TAILORS[id];
// The tailors' titles and words, on a roster built before they tailored (or as a roster is built).
export function applyTailors(npcs) {
  for (const [id, T] of Object.entries(TAILORS)) {
    const n = npcs[id];
    if (!n) continue;
    n.title = T.title; n.bio = T.bio;
  }
}

// What a tailor makes, from what, for how much labour (copper, before the price adjustments for who you are) and
// in how many hours. Materials and labour come to a little less than the garment costs in a shop.
export const PATTERNS = {
  clothes: { in: { cloth: 2 }, labour: 2, hours: 2 },
  gi: { in: { cloth: 3 }, labour: 6, hours: 2 },
  robe: { in: { cloth: 4 }, labour: 8, hours: 3 },
  cloak: { in: { cloth: 3 }, labour: 3, hours: 2 },
  hood_mask: { in: { cloth: 2 }, labour: 10, hours: 2 },
  leather_cap: { in: { leather: 1 }, labour: 4, hours: 1 },
  leather_gloves: { in: { leather: 1 }, labour: 2, hours: 1 },
  boots: { in: { leather: 1 }, labour: 5, hours: 2 },
  spidersilk_shirt: { in: { silk: 8 }, labour: 40, hours: 6 },
  silk_cloak: { in: { fine_silk: 1, cloth: 2 }, labour: 30, hours: 4 },
  silk_finery: { in: { fine_silk: 2, cloth: 1 }, labour: 60, hours: 6 },
  // dresses (data/items.js DRESSES; a woman's)
  sundress: { in: { cloth: 2 }, labour: 8, hours: 2 },
  day_dress: { in: { cloth: 2 }, labour: 4, hours: 2 },
  pinafore: { in: { cloth: 3 }, labour: 10, hours: 2 },
  travelling_dress: { in: { cloth: 3, leather: 1 }, labour: 18, hours: 3 },
  dancers_dress: { in: { cloth: 3 }, labour: 40, hours: 4 },
  temple_dress: { in: { cloth: 4 }, labour: 60, hours: 4 },
  ball_gown: { in: { fine_silk: 2, cloth: 2 }, labour: 120, hours: 8 },
  spidersilk_dress: { in: { silk: 10 }, labour: 160, hours: 8 },
};
// Raw pelts the tailor has tanned when you bring them for leather work: two leather each, as at an anvil
// (data/items.js RECIPES 'leather'), for a fee per pelt. Leather you carry is used first; leather left over from a
// pelt comes back to you.
export const TAN = { wolf_pelt: 2, boar_hide: 2 };
export const TAN_FEE = 2;

// The tailor's dyes: the creation screen's eight, and seven a dyer has that a weaver's loom does not.
export const PALETTE = [0x7a5a3a, 0x5a6a7a, 0x8a3a2a, 0x4a6a3a, 0x9a8a6a, 0x6a4a6a, 0x3a4a6a, 0x2a2a2a,
  0xe8e0d0, 0x8a1a2a, 0x2a3a7a, 0x2a4a2a, 0xb08a3a, 0x1a1a1e, 0x4a2a5a];
export const PANTS = [0x4a3a2a, 0x3a3a4a, 0x5a4a3a, 0x2a2a2a, 0x6a5a48, 0x1a1a1e, 0x3a4a3a, 0x5a2a2a];

// The dyes' names, for telling garments apart in lists ("Robe, crimson"). A colour not on either list is named by
// the nearest one.
const COLOUR_NAMES = [[0x7a5a3a, 'brown'], [0x5a6a7a, 'slate'], [0x8a3a2a, 'rust'], [0x4a6a3a, 'moss green'], [0x9a8a6a, 'sand'],
  [0x6a4a6a, 'plum'], [0x3a4a6a, 'dusk blue'], [0x2a2a2a, 'charcoal'], [0xe8e0d0, 'white'], [0x8a1a2a, 'crimson'], [0x2a3a7a, 'royal blue'],
  [0x2a4a2a, 'forest green'], [0xb08a3a, 'ochre'], [0x1a1a1e, 'black'], [0x4a2a5a, 'violet'], [0x4a3a2a, 'dark brown'], [0x3a3a4a, 'grey'],
  [0x5a4a3a, 'dun'], [0x6a5a48, 'fawn'], [0x3a4a3a, 'olive'], [0x5a2a2a, 'maroon']];
export function colourName(v) {
  if (v == null) return '';
  let best = null, bd = Infinity;
  for (const [c, name] of COLOUR_NAMES) {
    const d = Math.abs((c >> 16) - (v >> 16)) + Math.abs(((c >> 8) & 255) - ((v >> 8) & 255)) + Math.abs((c & 255) - (v & 255));
    if (d < bd) { bd = d; best = name; }
  }
  return best;
}
// A garment and its own colours, for lists: "Robe, crimson"; "Clothes, rust and grey"; "Cloak, navy"; and "new" for
// one never worn (it takes the wearer's colours).
export function garmentLabel(id, col) {
  const it = ITEMS[id];
  if (!it) return id;
  if (!isClothing(id) || !(it.type === 'armor' || it.type === 'cloak')) return it.name;
  if (!col) return `${it.name}, new`;
  if (it.type === 'cloak') return col.capeCol != null ? `${it.name}, ${colourName(col.capeCol)}` : it.name;
  if (DYED.has(it.vis?.armor) && col.dye != null) return `${it.name}, ${colourName(col.dye)}`;
  const a = colourName(col.shirt), b = colourName(col.pants);
  return a || b ? `${it.name}, ${[a, b].filter(Boolean).join(' and ')}` : it.name;
}

// What a fitting charges for each piece changed (copper, before price adjustments), and how long it takes.
export const FITTING = { shirt: 3, pants: 2, cape: 3, dye: 5, silk: 12 };
export const FITTING_HOURS = 1;

// Clothing: what a tailor dresses people in. Armour (anything with a weight class above cloth) is the armourer's.
export function isClothing(id) {
  const it = ITEMS[id];
  if (!it) return false;
  if (it.type === 'armor') return it.wc === 'cloth';
  if (it.type === 'cloak' || it.type === 'hands' || it.type === 'feet' || it.type === 'head') return !it.wc;
  return false;
}
export const WEAR_SLOTS = ['body', 'cloak', 'head', 'hands', 'feet'];
export const SLOT_NAME = { body: 'Clothes', cloak: 'Cloak', head: 'Hat or hood', hands: 'Gloves', feet: 'Footwear' };

// A garment whose cloth takes a dye: robes, vestments, a gi and silk; plain clothes show the shirt.
const DYED = new Set(['robe', 'priest', 'gi', 'fine', 'dress']);
export function dyeable(c) {
  const it = ITEMS[c?.equip?.body];
  return !!it && it.wc === 'cloth' && DYED.has(it.vis?.armor);
}
export const silkWorn = (c) => !!ITEMS[c?.equip?.body]?.silk;
// Which colours show on someone, by what they wear (render/folk.js describe): plain clothes and leather show the
// shirt; a robe, vestments, a gi, hide or metal cover it; a gown covers the trousers too.
export function colourParts(c) {
  const it = ITEMS[c?.equip?.body], a = it ? it.vis?.armor || 'cloth' : 'cloth', bare = c?.race === 'skeleton' && a === 'cloth' && !c?.form;
  return {
    shirt: (a === 'cloth' || a === 'leather') && !bare,
    pants: (a === 'cloth' || a === 'leather' || a === 'chain' || ((a === 'fine' || a === 'dress') && c?.sex !== 'f')) && !bare, // (under a dress, hose of its own)
    cape: !!c?.equip?.cloak,
    dye: dyeable(c),
  };
}
export const DYE_NAME = { robe: 'Robe', priest: 'Vestments', gi: 'Gi', fine: 'Silk', dress: 'Dress' };

// The materials a pattern takes from what you carry: { use: {id: n}, spare: {id: n}, short: {id: n}, tanned }.
// have(id) is how many you carry.
export function materialsFor(pid, have) {
  const P = PATTERNS[pid], use = {}, spare = {}, short = {};
  let tanned = 0;
  if (!P) return null;
  for (const [m, n] of Object.entries(P.in)) {
    let need = n;
    const own = Math.min(have(m), need);
    if (own > 0) { use[m] = own; need -= own; }
    if (m === 'leather') for (const [p, k] of Object.entries(TAN)) {
      while (need > 0 && have(p) - (use[p] || 0) > 0) { use[p] = (use[p] || 0) + 1; tanned++; need -= k; }
    }
    if (need < 0) spare[m] = -need;
    else if (need > 0) short[m] = need;
  }
  return { use, spare, short, tanned };
}

// The whole of an order: materials, labour and time. mods is the price adjustment for who you are (Game.priceMods).
export function makeQuote(pid, have, mods = 1) {
  const P = PATTERNS[pid], m = materialsFor(pid, have);
  if (!P || !ITEMS[pid]) return null;
  return { pid, ...m, fee: Math.max(1, Math.round((P.labour + m.tanned * TAN_FEE) * mods)), hours: P.hours, ok: !Object.keys(m.short).length };
}

// A fitting: which colours change and what it costs. want = { shirt, pants, cape, dye } (numbers, or undefined to
// leave as it is). Colours that would not show (colourParts: a shirt under a robe, a cloak's colour with no cloak)
// are left alone and cost nothing. Returns { changes: [[field, value, fee]], fee, hours }.
export function fittingQuote(c, want, mods = 1) {
  const L = c.look || {}, changes = [], show = colourParts(c);
  const add = (field, v, fee) => { if (v != null && v !== L[field]) changes.push([field, v, fee]); };
  if (show.shirt) add('shirt', want.shirt, FITTING.shirt);
  if (show.pants) add('pants', want.pants, FITTING.pants);
  if (show.cape) add('capeCol', want.cape, FITTING.cape);
  if (show.dye) add('dye', want.dye, silkWorn(c) ? FITTING.silk : FITTING.dye);
  const base = changes.reduce((s, x) => s + x[2], 0);
  return { changes, fee: base ? Math.max(1, Math.round(base * mods)) : 0, hours: changes.length ? FITTING_HOURS : 0 };
}

// What someone given a garment wears from then on, for townsfolk who have no equipment of their own: their look,
// changed. null when the garment is not something they would wear. col: the garment's own colours, which they are
// seen in (a garment never worn keeps theirs).
export function lookWithGift(look, id, col = null) {
  const it = ITEMS[id];
  if (!it || !isClothing(id)) return null;
  if (it.type === 'armor') {
    const armor = it.vis?.armor || 'cloth';
    const out = { ...look, armor };
    if (armor === 'cloth') delete out.armorCol;
    if (col?.shirt != null) out.shirt = col.shirt;
    if (col?.pants != null) out.pants = col.pants;
    if (col?.dye != null && DYED.has(armor)) out.armorCol = col.dye;
    return out;
  }
  if (it.type === 'cloak') return { ...look, cape: col?.capeCol ?? (look.cape || 0x4a3a2a) };
  if (it.type === 'head' && it.vis?.helm) return { ...look, helm: it.vis.helm };
  return null;
}
