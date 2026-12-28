// Affixes: what combining equipment at an anvil puts into a piece (rpg/forge.js). All of it this game's own.
//
// Every piece of equipment holds an essence, read off what it is: a dagger is keen, a greataxe brutal, a fur hat
// keeps out the frost, a Ring of Might makes its wearer mighty. Combining pours the essence of one piece (or of an
// essence shard drawn out of one earlier, or of a material such as an Ember Core) into another, where it stays as an
// affix. An affix is held in essence points: grade I at 1 point, II at 2, III at 4, IV at 8 and V at 16, the most it
// can hold. Pour in an essence the piece already has and the points add up, so two grade II essences make a III.
//
// A piece has room for so many affixes, by its rarity before any combining (FORGE_SLOTS). Some affixes are of a kind
// that only one at a time can hold (a blade burns or freezes, not both: EXCLUSIVE). And some pairs and triples ring
// together, a resonance, which adds something of its own and gives the piece its name (RESONANCES).
//
// A combined piece keeps its own id with the affixes written after a '~': 'longsword_steel~flaming4.keen2', and a
// tempered one its '+N' after that: 'longsword_steel~flaming4.keen2+1'. data/items.js makes each one the first time
// anything asks for it, so a save holding one finds it waiting. Essence shards are 'essence_keen_5' (5 points).

import { affixTimes } from './twohands.js';

export const MAX_POINTS = 16;
export const GRADE_POINTS = [0, 1, 2, 4, 8, 16];
export const gradeOf = (p) => (p >= 16 ? 5 : p >= 8 ? 4 : p >= 4 ? 3 : p >= 2 ? 2 : p >= 1 ? 1 : 0);
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
// Points still wanted for the next grade (0 at grade V).
export const toNextGrade = (p) => { const g = gradeOf(p); return g >= 5 ? 0 : GRADE_POINTS[g + 1] - p; };

// Which affixes a piece can take: weapons, armour (body, shield, head, hands, feet, cloak) and trinkets (rings,
// amulets and the like).
export const GROUPS = { weapon: 'Weapons', armour: 'Armour', trinket: 'Trinkets' };
export function groupOf(it) {
  if (!it) return null;
  if (it.type === 'weapon') return 'weapon';
  if (['armor', 'shield', 'head', 'hands', 'feet', 'cloak'].includes(it.type)) return 'armour';
  if (it.type === 'acc') return 'trinket';
  return null;
}
// Room for affixes, by the rarity of the piece as it was made: a Legendary piece 4, a World piece 5.
export const FORGE_SLOTS = { common: 2, fine: 3, rare: 3, legend: 4, divine: 4, world: 5 };
const RARITY = ['common', 'fine', 'rare', 'legend', 'divine', 'world'];

// ---------------------------------------------------------------------------------------------- what each one does
const half = (g) => Math.ceil(g / 2);
const r2 = (v) => Math.round(v * 1000) / 1000;
const add = (t, k, v) => { t[k] = r2((t[k] || 0) + v); };
const addW = (t, k, v, dflt = 0) => { t.weapon[k] = r2((t.weapon[k] ?? dflt) + v); };
const mod = (t, k, v) => { t.mods[k] = r2((t.mods[k] || 0) + v); };
const attr = (a) => (t, g) => { t.attr[a] = (t.attr[a] || 0) + half(g); };
const ward = (k) => (t, g) => { t.resist[k] = r2((t.resist[k] ?? 1) * (1 - 0.08 * g)); };
// one added element to a weapon: the same element adds up; another is refused before it gets here (rpg/forge.js)
const element = (dtype) => (t, g) => { if (!t.extra) t.extra = [dtype, 2 * g + 1]; else if (t.extra[0] === dtype) t.extra = [dtype, t.extra[1] + 2 * g + 1]; };
// Every status a weapon (or a fighter's sheet: rpg/character.js derived) leaves with a blow, each [status, chance,
// turns, value]: its onHits when it has several, else its one onHit. A weapon can carry several kinds (Venomous and
// Serrated: poison and bleed), each rolled with every blow (rpg/combat.js weaponRiders).
export const onHitsOf = (x) => (x?.onHits?.length ? x.onHits : x?.onHit ? [x.onHit] : []);
// (one kind of on-hit status changed on a piece, or added to it: its onHit stays the first, for what reads only one)
function setOnHit(t, st, f) {
  const list = onHitsOf(t).map((h) => [...h]), i = list.findIndex((h) => h[0] === st);
  const now = f(i >= 0 ? list[i] : null);
  if (!now) return;
  if (i >= 0) list[i] = now; else list.push(now);
  t.onHit = list[0];
  if (list.length > 1) t.onHits = list; else delete t.onHits;
}
const onHit = (st, ch, turns, val) => (t, g) => {
  const o = [st, r2(ch(g)), turns, val ? val(g) : undefined].filter((x) => x !== undefined);
  setOnHit(t, st, (h) => (h ? [st, r2(Math.min(0.6, h[1] + o[1])), Math.max(h[2], turns), ...(val ? [(h[3] || 0) + val(g)] : [])] : o));
};
const byGroup = (w, other) => (t, g, grp) => (grp === 'weapon' ? w(t, g) : other(t, g, grp));

// name: the word before the piece's name; of: the words after it; on: the groups it goes on; slots: only these
// equipment slots (boots); x: its exclusive kind; text(g, group, n): what it does at grade g, for the windows (n: how many
// times over it counts, data/twohands.js affixTimes).
export const AFFIXES = {
  // ---- the edge
  keen: { name: 'Keen', of: 'of Keenness', on: ['weapon', 'trinket'], apply: byGroup((t, g) => addW(t, 'crit', 2 * g), (t, g) => add(t, 'crit', g)), text: (g, grp, n = 1) => `+${grp === 'weapon' ? 2 * g * n : g}% critical chance` },
  cruel: { name: 'Cruel', of: 'of Cruelty', on: ['weapon'], apply: (t, g) => { t.dmg = [t.dmg[0] + g, t.dmg[1] + g]; }, text: (g, grp, n = 1) => `+${g * n} damage` },
  true: { name: 'True', of: 'of True Aim', on: ['weapon', 'armour', 'trinket'], apply: byGroup((t, g) => addW(t, 'acc', 3 * g), (t, g) => add(t, 'acc', 2 * g)), text: (g, grp, n = 1) => `+${grp === 'weapon' ? 3 * g * n : 2 * g} accuracy` },
  brutal: { name: 'Brutal', of: 'of Brutality', on: ['weapon'], apply: (t, g) => addW(t, 'critMult', 0.1 * g, 1.5), text: (g, grp, n = 1) => `+×${(0.1 * g * n).toFixed(1)} critical damage` },
  sundering: { name: 'Sundering', of: 'of Sundering', on: ['weapon'], apply: (t, g) => mod(t, 'ignoreDef', 0.04 * g), text: (g, grp, n = 1) => `ignores ${4 * g * n}% of Defence` },
  // ---- an element (one to a blade)
  flaming: { name: 'Flaming', of: 'of Flame', on: ['weapon'], x: 'element', el: 'fire', apply: element('fire'), text: (g, grp, n = 1) => `+${(2 * g + 1) * n} fire damage a blow` },
  frost: { name: 'Rimed', of: 'of Rime', on: ['weapon'], x: 'element', el: 'cold', apply: element('cold'), text: (g, grp, n = 1) => `+${(2 * g + 1) * n} cold damage a blow` },
  shocking: { name: 'Storm-touched', of: 'of Storms', on: ['weapon'], x: 'element', el: 'lightning', apply: element('lightning'), text: (g, grp, n = 1) => `+${(2 * g + 1) * n} lightning damage a blow` },
  hallowed: { name: 'Hallowed', of: 'of Light', on: ['weapon'], x: 'element', el: 'holy', apply: element('holy'), text: (g, grp, n = 1) => `+${(2 * g + 1) * n} holy damage a blow` },
  accursed: { name: 'Grave', of: 'of the Grave', on: ['weapon'], x: 'element', el: 'negative', apply: element('negative'), text: (g, grp, n = 1) => `+${(2 * g + 1) * n} negative damage a blow` },
  // ---- a blow that leaves something behind (a blade can carry several, each rolled on its own)
  venomous: { name: 'Venomous', of: 'of Venom', on: ['weapon'], x: 'onhit', st: 'poison', apply: onHit('poison', (g) => 0.1 + 0.05 * g, 3, (g) => 1 + g), text: (g, grp, n = 1) => `${Math.min(60, (10 + 5 * g) * n)}% to poison (${(1 + g) * n} + 0.4 × your level a turn, 3 turns)` },
  serrated: { name: 'Serrated', of: 'of Bleeding', on: ['weapon'], x: 'onhit', st: 'bleed', apply: onHit('bleed', (g) => 0.1 + 0.05 * g, 3, (g) => 1 + g), text: (g, grp, n = 1) => `${Math.min(60, (10 + 5 * g) * n)}% to make bleed (${(1 + g) * n} + 0.4 × your level a turn, 3 turns)` },
  searing: { name: 'Searing', of: 'of Cinders', on: ['weapon'], x: 'onhit', st: 'burn', apply: onHit('burn', (g) => 0.1 + 0.05 * g, 3, (g) => 1 + g), text: (g, grp, n = 1) => `${Math.min(60, (10 + 5 * g) * n)}% to set burning (${(1 + g) * n} + 0.4 × your level a turn, 3 turns)` },
  // (the owner's anti-heal ailment: no regeneration while it lasts, and every heal restores half)
  festering: { name: 'Festering', of: 'of Festering', on: ['weapon'], x: 'onhit', st: 'fester', apply: onHit('fester', (g) => 0.1 + 0.05 * g, 3), text: (g, grp, n = 1) => `${Math.min(60, (10 + 5 * g) * n)}% to make wounds fester (3 turns: no regeneration, heals restore half)` },
  stunning: { name: 'Stunning', of: 'of Concussion', on: ['weapon'], x: 'onhit', st: 'stun', apply: onHit('stun', (g) => 0.02 + 0.02 * g, 1), text: (g, grp, n = 1) => `${(2 + 2 * g) * n}% to stun for a turn` },
  vampiric: { name: 'Vampiric', of: 'of the Leech', on: ['weapon'], apply: (t, g) => mod(t, 'drain', 0.03 * g), text: (g, grp, n = 1) => `drains ${3 * g * n}% of weapon damage as HP` },
  // ---- magic
  arcane: { name: 'Arcane', of: 'of the Magi', on: ['weapon', 'armour', 'trinket'], apply: byGroup((t, g) => add(t, 'matk', 2 * g), (t, g) => add(t, 'matk', g)), text: (g, grp, n = 1) => `+${grp === 'weapon' ? 2 * g * n : g} spell power` },
  blessed: { name: 'Blessed', of: 'of Mercy', on: ['weapon', 'armour', 'trinket'], apply: (t, g) => add(t, 'heal', g), text: (g, grp, n = 1) => `+${g * n} healing power` },
  sage: { name: 'Sage\'s', of: 'of Mana', on: ['weapon', 'armour', 'trinket'], apply: (t, g) => add(t, 'mp', 4 * g), text: (g, grp, n = 1) => `+${4 * g * n} max MP` },
  flowing: { name: 'Flowing', of: 'of Flowing Mana', on: ['armour', 'trinket'], apply: (t, g) => mod(t, 'mpRegen', 0.005 * g), text: (g) => `+${(0.5 * g).toFixed(1)}% MP a turn` },
  commanding: { name: 'Commanding', of: 'of Command', on: ['weapon', 'armour', 'trinket'], apply: (t, g) => add(t, 'pres', 2 * g), text: (g, grp, n = 1) => `+${2 * g * n} Presence` },
  // ---- the body
  guarding: { name: 'Sturdy', of: 'of Guarding', on: ['armour', 'trinket'], apply: byGroup(() => {}, (t, g, grp) => add(t, 'def', grp === 'trinket' ? half(g) : g)), text: (g, grp) => `+${grp === 'trinket' ? half(g) : g} Defence` },
  warded: { name: 'Warded', of: 'of Warding', on: ['armour', 'trinket'], apply: (t, g) => add(t, 'mdef', g), text: (g) => `+${g} magic defence` },
  nimble: { name: 'Nimble', of: 'of Evasion', on: ['armour', 'trinket'], apply: (t, g, grp) => add(t, 'eva', grp === 'trinket' ? g : 2 * g), text: (g, grp) => `+${grp === 'trinket' ? g : 2 * g} Evasion` },
  vital: { name: 'Vital', of: 'of Vigour', on: ['armour', 'trinket'], apply: (t, g) => add(t, 'hpPct', 0.03 * g), text: (g) => `+${3 * g}% max HP` },
  mending: { name: 'Mending', of: 'of Mending', on: ['armour', 'trinket'], apply: (t, g) => mod(t, 'regen', 0.005 * g), text: (g) => `+${(0.5 * g).toFixed(1)}% HP a turn` },
  countering: { name: 'Riposting', of: 'of Riposte', on: ['weapon', 'armour'], apply: (t, g) => mod(t, 'counter', 0.03 * g), text: (g, grp, n = 1) => `+${3 * g * n}% counter chance` },
  striding: { name: 'Striding', of: 'of Striding', on: ['armour'], slots: ['feet'], apply: (t, g) => { add(t, 'eva', g); if (g >= 3) mod(t, 'move', 1); }, text: (g) => `+${g} Evasion${g >= 3 ? ', +1 Move' : ' (+1 Move from grade III)'}` },
  // ---- wards: a share of one kind of damage turned aside
  emberward: { name: 'Fireproof', of: 'of Fire Warding', on: ['armour', 'trinket'], apply: ward('fire'), text: (g) => `−${8 * g}% fire damage taken` },
  frostward: { name: 'Frostproof', of: 'of Frost Warding', on: ['armour', 'trinket'], apply: ward('cold'), text: (g) => `−${8 * g}% cold damage taken` },
  stormward: { name: 'Grounded', of: 'of Storm Warding', on: ['armour', 'trinket'], apply: ward('lightning'), text: (g) => `−${8 * g}% lightning damage taken` },
  deathward: { name: 'Lifebound', of: 'of Life Warding', on: ['armour', 'trinket'], apply: ward('negative'), text: (g) => `−${8 * g}% negative damage taken` },
  // ---- the attributes
  mighty: { name: 'Mighty', of: 'of Might', on: ['armour', 'trinket'], apply: attr('str'), text: (g) => `+${half(g)} Strength` },
  deft: { name: 'Deft', of: 'of Deftness', on: ['armour', 'trinket'], apply: attr('dex'), text: (g) => `+${half(g)} Dexterity` },
  hardy: { name: 'Hardy', of: 'of Hardiness', on: ['armour', 'trinket'], apply: attr('con'), text: (g) => `+${half(g)} Constitution` },
  clever: { name: 'Clever', of: 'of Cleverness', on: ['armour', 'trinket'], apply: attr('int'), text: (g) => `+${half(g)} Intelligence` },
  wise: { name: 'Wise', of: 'of Wisdom', on: ['armour', 'trinket'], apply: attr('wis'), text: (g) => `+${half(g)} Wisdom` },
  charming: { name: 'Charming', of: 'of Charm', on: ['armour', 'trinket'], apply: attr('cha'), text: (g) => `+${half(g)} Charisma` },
};
for (const [k, a] of Object.entries(AFFIXES)) a.id = k;
export const EXCLUSIVE = { element: 'an added element (fire, cold, lightning, holy or negative)', onhit: 'something a blow leaves behind (poison, bleeding, burning, festering or a stun)' };
export const ELEMENT_OF = Object.fromEntries(Object.values(AFFIXES).filter((a) => a.el).map((a) => [a.el, a.id]));
export const ONHIT_OF = Object.fromEntries(Object.values(AFFIXES).filter((a) => a.st).map((a) => [a.st, a.id]));
// Can affix k go on a piece of this group in this equipment slot?
export const affixFits = (k, grp, slot) => { const a = AFFIXES[k]; return !!a && a.on.includes(grp) && (!a.slots || a.slots.includes(slot)); };

// ---------------------------------------------------------------------------------------------- resonances
// m: the lowest grade among the affixes it needs. Checked in this order; a piece can ring with several.
export const RESONANCES = [
  { id: 'bulwark', name: 'Bulwark', needs: ['guarding', 'warded', 'vital'], apply: (t, m) => { add(t, 'def', m); add(t, 'mdef', m); }, text: (m) => `+${m} Defence and +${m} magic defence` },
  { id: 'prismatic', name: 'Prismatic', needs: ['emberward', 'frostward', 'stormward'], apply: (t, m) => { for (const k of ['fire', 'cold', 'lightning']) t.resist[k] = r2((t.resist[k] ?? 1) * (1 - 0.03 * m)); add(t, 'mdef', m); }, text: (m) => `a further −${3 * m}% fire, cold and lightning damage taken, +${m} magic defence` },
  { id: 'duellist', name: 'Duellist\'s', needs: ['keen', 'true'], apply: (t, m) => (t.weapon ? (addW(t, 'crit', m), addW(t, 'acc', 2 * m)) : (add(t, 'crit', m), add(t, 'acc', 2 * m))), text: (m) => `+${m}% critical chance, +${2 * m} accuracy` },
  { id: 'executioner', name: 'Executioner\'s', needs: ['keen', 'brutal'], apply: (t, m) => { addW(t, 'critMult', 0.05 * m, 1.5); addW(t, 'crit', m); }, text: (m) => `+×${(0.05 * m).toFixed(2)} critical damage, +${m}% critical chance` },
  { id: 'volcanic', name: 'Volcanic', needs: ['flaming', 'cruel'], apply: (t, m) => { if (t.extra) t.extra = [t.extra[0], t.extra[1] + 2 * m]; }, text: (m) => `+${2 * m} more added damage` },
  { id: 'glacial', name: 'Glacial', needs: ['frost', 'stunning'], apply: (t, m) => { if (t.extra) t.extra = [t.extra[0], t.extra[1] + m]; setOnHit(t, 'stun', (h) => h && ['stun', r2(h[1] + 0.02 * m), ...h.slice(2)]); }, text: (m) => `+${m} more added damage, +${2 * m}% to stun` },
  { id: 'tempest', name: 'Tempest', needs: ['shocking', 'true'], apply: (t, m) => { if (t.extra) t.extra = [t.extra[0], t.extra[1] + m]; addW(t, 'acc', 2 * m); }, text: (m) => `+${m} more added damage, +${2 * m} accuracy` },
  { id: 'sunforged', name: 'Sunforged', needs: ['hallowed', 'blessed'], apply: (t, m) => { add(t, 'heal', m); t.mods.bane = { ...(t.mods.bane || {}), undead: r2((t.mods.bane?.undead || 0) + 0.04 * m) }; }, text: (m) => `+${m} healing power, +${4 * m}% damage to the undead` },
  { id: 'blighted', name: 'Blighted', needs: ['accursed', 'venomous'], apply: (t, m) => { if (t.extra) t.extra = [t.extra[0], t.extra[1] + m]; setOnHit(t, 'poison', (h) => h && ['poison', h[1], h[2], (h[3] || 0) + m]); }, text: (m) => `+${m} more added damage, poison +${m} a turn` },
  { id: 'bloodletter', name: 'Bloodletter\'s', needs: ['serrated', 'vampiric'], apply: (t, m) => mod(t, 'drain', 0.02 * m), text: (m) => `drains a further ${2 * m}%` },
  { id: 'archmage', name: 'Archmage\'s', needs: ['arcane', 'sage'], apply: (t, m) => { add(t, 'matk', m); mod(t, 'mpPct', 0.02 * m); }, text: (m) => `+${m} spell power, +${2 * m}% max MP` },
  { id: 'wallbreaker', name: 'Wallbreaker', needs: ['sundering', 'cruel'], apply: (t, m) => mod(t, 'ignoreDef', 0.02 * m), text: (m) => `ignores a further ${2 * m}% of Defence` },
  { id: 'phoenix', name: 'Phoenix', needs: ['mending', 'emberward'], apply: (t, m) => { mod(t, 'regen', 0.004 * m); t.resist.fire = r2((t.resist.fire ?? 1) * (1 - 0.04 * m)); }, text: (m) => `+${(0.4 * m).toFixed(1)}% HP a turn, a further −${4 * m}% fire damage taken` },
  { id: 'wayfarer', name: 'Wayfarer\'s', needs: ['nimble', 'striding'], apply: (t, m) => add(t, 'eva', m), text: (m) => `+${m} Evasion` },
  { id: 'warden', name: 'Warden\'s', needs: ['countering', 'guarding'], apply: (t, m) => mod(t, 'counter', 0.02 * m), text: (m) => `+${2 * m}% counter chance` },
  { id: 'saint', name: 'Saint\'s', needs: ['blessed', 'wise'], apply: (t, m) => add(t, 'heal', m), text: (m) => `+${m} healing power` },
  { id: 'mystic', name: 'Mystic\'s', needs: ['sage', 'flowing'], apply: (t, m) => mod(t, 'mpRegen', 0.004 * m), text: (m) => `+${(0.4 * m).toFixed(1)}% MP a turn` },
  { id: 'titan', name: 'Titan\'s', needs: ['mighty', 'hardy'], apply: (t, m) => add(t, 'hpPct', 0.02 * m), text: (m) => `+${2 * m}% max HP` },
  { id: 'scholar', name: 'Scholar\'s', needs: ['clever', 'arcane'], apply: (t, m) => add(t, 'matk', m), text: (m) => `+${m} spell power` },
  { id: 'silver', name: 'Silver-tongued', needs: ['charming', 'commanding'], apply: (t, m) => add(t, 'pres', 2 * m), text: (m) => `+${2 * m} Presence` },
  { id: 'assassin', name: 'Assassin\'s', needs: ['deft', 'keen'], apply: (t, m) => add(t, 'crit', m), text: (m) => `+${m}% critical chance` },
  { id: 'deathless', name: 'Deathless', needs: ['vital', 'deathward'], apply: (t, m) => { add(t, 'hpPct', 0.02 * m); t.resist.negative = r2((t.resist.negative ?? 1) * (1 - 0.04 * m)); }, text: (m) => `+${2 * m}% max HP, a further −${4 * m}% negative damage taken` },
];
// The resonances a set of affixes ({ key: points }) rings with: [{ R, m }]
export function resonancesOf(aff) {
  return RESONANCES.filter((R) => R.needs.every((k) => aff[k] > 0)).map((R) => ({ R, m: Math.min(...R.needs.map((k) => gradeOf(aff[k]))) }));
}

// ---------------------------------------------------------------------------------------------- ids
export const FORGED_RE = /^([^~+]+)~([a-z]+\d+(?:\.[a-z]+\d+)*)$/;
export const ESSENCE_RE = /^essence_([a-z]+)_(\d+)$/;
export function parseCode(code) {
  const out = {};
  for (const part of (code || '').split('.')) { const m = /^([a-z]+)(\d+)$/.exec(part); if (m && AFFIXES[m[1]]) out[m[1]] = Math.min(MAX_POINTS, +m[2]); }
  return out;
}
export const affixCode = (aff) => Object.keys(aff).filter((k) => aff[k] > 0).sort().map((k) => `${k}${Math.min(MAX_POINTS, aff[k])}`).join('.');
// The parts of any equipment id: { plain, aff, temper }. plain: the id it was made as.
export function forgeParts(id) {
  const t = /\+([1-4])$/.exec(id || '');
  const temper = t ? +t[1] : 0, rest = t ? id.slice(0, -2) : id || '';
  const m = FORGED_RE.exec(rest);
  return m ? { plain: m[1], aff: parseCode(m[2]), temper } : { plain: rest, aff: {}, temper };
}
// The id for a plain piece with these affixes and temper.
export function forgeId(plain, aff, temper = 0) {
  const code = affixCode(aff || {});
  return `${plain}${code ? '~' + code : ''}${temper ? '+' + temper : ''}`;
}
export const essenceId = (k, p) => `essence_${k}_${Math.max(1, Math.min(MAX_POINTS, Math.round(p)))}`;

// ---------------------------------------------------------------------------------------------- making them
// The piece p (a plain item record) with the affixes aff ({ key: points }) worked into it.
export function forgedItem(p, aff, id) {
  const grp = groupOf(p), times = affixTimes(p); // (twice over on a two-handed weapon: data/twohands.js)
  const t = { ...p, id, plain: p.id, affixes: { ...aff }, forged: true, attr: { ...(p.attr || {}) }, resist: { ...(p.resist || {}) }, mods: { ...(p.mods || {}) } };
  if (p.weapon) t.weapon = { ...p.weapon };
  if (p.dmg) t.dmg = [...p.dmg];
  if (p.onHits) t.onHits = p.onHits.map((h) => [...h]);
  const keys = Object.keys(aff).filter((k) => AFFIXES[k] && aff[k] > 0).sort((a, b) => aff[b] - aff[a] || a.localeCompare(b));
  for (let i = 0; i < times; i++) for (const k of keys) if (AFFIXES[k].on.includes(grp)) AFFIXES[k].apply(t, gradeOf(aff[k]), grp);
  const res = resonancesOf(aff);
  for (const { R, m } of res) R.apply(t, m * times);
  t.resonances = res.map(({ R, m }) => ({ id: R.id, m }));
  if (!Object.keys(t.attr).length) delete t.attr;
  if (!Object.keys(t.resist).length) delete t.resist;
  if (!Object.keys(t.mods).length) delete t.mods;
  // the name: a resonance's (or the strongest affix's) word before it, the next strongest's words after it
  const lead = res[0]?.R.name || (keys[0] ? AFFIXES[keys[0]].name : '');
  const tail = keys.find((k) => !(res[0]?.R.needs.includes(k)) && k !== (res[0] ? null : keys[0]));
  t.name = `${lead ? lead + ' ' : ''}${p.name}${tail ? ' ' + AFFIXES[tail].of : ''}`;
  const sumG = keys.reduce((s, k) => s + gradeOf(aff[k]), 0), pts = keys.reduce((s, k) => s + aff[k], 0);
  const power = sumG + 3 * res.length, bi = RARITY.indexOf(p.rarity || 'common');
  t.rarity = RARITY[Math.max(bi, Math.min(3, power >= 16 ? 3 : power >= 9 ? 2 : power >= 4 ? 1 : 0))];
  t.value = Math.round((p.value || 1) * (1 + 0.15 * sumG + 0.3 * res.length)) + 20 * pts;
  t.desc = `${p.desc ? p.desc + ' ' : ''}Combined at an anvil: ${keys.map((k) => `${AFFIXES[k].name} ${ROMAN[gradeOf(aff[k])]}`).join(', ')}${res.length ? `, ringing ${res.map(({ R }) => R.name).join(' and ')}` : ''}.`;
  return t;
}
// An essence shard: so many points of one affix, drawn out of a piece and kept for later.
export function essenceItem(k, p, id) {
  const A = AFFIXES[k], g = gradeOf(p);
  const on = A.on.map((x) => GROUPS[x].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' or $1');
  return {
    id, name: `${A.name} Essence (${p} pt${p === 1 ? '' : 's'})`, type: 'material', stack: true, weight: 0, value: 30 * p, essence: { k, p },
    rarity: g >= 5 ? 'legend' : g >= 4 ? 'rare' : g >= 3 ? 'fine' : 'common',
    desc: `${p} point${p === 1 ? '' : 's'} of ${A.name.toLowerCase()} essence (grade ${ROMAN[g]} on its own), drawn out of a piece of equipment at an anvil and caught in a sliver of glass. Combine it into ${on} to give it the affix ${A.name} ${A.of}: ${A.text(g, A.on[0])} at grade ${ROMAN[g]}.`,
  };
}
