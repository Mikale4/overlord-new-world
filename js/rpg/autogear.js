// Auto-equip, auto-sell and auto-buy, each with its own settings kept in the save (S.auto). All of it this game's own.
//
// Everything is judged on the character's own sheet (character.js derived): a piece is better if it makes that
// character better at what they do, with their training, their passives (a sword for Sword Mastery, no armour for
// Unarmoured Discipline), a two-handed weapon putting the shield away, and so on. What "better at what they do" means
// is a profile: weights on a handful of measures (STATS). Each character has one: worked out from their classes
// ('auto'), one of the presets, or weights you set yourself ('custom').
//
//   planEquip  the best gear each character can put on from the pack and what they wear, never taking what another
//              of the party has on. Slots can be locked, characters skipped, and there are rules (untrained weapons
//              and armour, disguise, cursed pieces, the least gain worth a swap).
//   planSell   what to sell to a shop, by rules: kinds of thing, rarity, value, pieces that would be an upgrade for
//              someone, spares to keep for each slot, consumables to keep, crafting materials, combined, tempered,
//              story and locked pieces.
//   planBuy    what to buy from a shop for whom: upgrades that beat what they could put on from the pack by enough,
//              within a budget, best gain or best value first, and consumables topped up to the counts you set.
import * as CH from './character.js';
import { ITEMS, RECIPES, isEquip } from '../data/items.js';
import { groupOf, onHitsOf } from '../data/affixes.js';
import { charAI, treeTop, TRAITS } from './traits.js';
import { foldPlan, forgeable } from './forge.js';
import { SETS, SET_SLOTS } from '../data/sets.js';
import { OVERHAUL } from '../data/overhaul.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RARITY = ['common', 'fine', 'rare', 'legend', 'divine', 'world'];
export const RARITY_NAMES = { common: 'Common', fine: 'Fine', rare: 'Rare', legend: 'Legendary', divine: 'Divine', world: 'World' };

// ---------------------------------------------------------------------------------------------- scoring
export const STATS = {
  atk: 'Weapon damage (a blow, with accuracy and criticals)', def: 'Defence', mdef: 'Magic defence', eva: 'Evasion', hp: 'Max HP', mp: 'Max MP',
  matk: 'Spell power', natk: 'Nature power', heal: 'Healing power', pres: 'Presence', fort: 'Fortitude', move: 'Move', range: 'Range (bows, guns)',
  sustain: 'Regeneration, life drain and counters', resist: 'Resistances and immunities', disguise: 'Disguise', fail: 'Spell failure in armour (a penalty)',
};
const W = (o) => ({ atk: 0, def: 0, mdef: 0, eva: 0, hp: 0, mp: 0, matk: 0, natk: 0, heal: 0, pres: 0, fort: 0, move: 0, range: 0, sustain: 0, resist: 0, disguise: 0, fail: 0, ...o });
export const PROFILES = {
  striker: { name: 'Striker', desc: 'Hits hard up close; keeps enough armour to stay standing.', w: W({ atk: 3, def: 0.8, mdef: 0.4, eva: 0.6, hp: 1, mp: 0.1, move: 1, sustain: 1, resist: 0.3, fort: 0.3 }) },
  tank: { name: 'Defender', desc: 'Holds the line: armour, HP and magic defence first.', w: W({ atk: 1, def: 2, mdef: 1, eva: 0.8, hp: 2, sustain: 1, resist: 0.6, fort: 0.6, move: 0.5, pres: 0.3 }) },
  archer: { name: 'Archer', desc: 'Damage at range, and keeping out of reach.', w: W({ atk: 3, range: 1.5, eva: 1, def: 0.5, hp: 0.8, move: 1, sustain: 0.6, resist: 0.3 }) },
  rogue: { name: 'Skirmisher', desc: 'Quick and evasive: criticals, Evasion and Move.', w: W({ atk: 2.5, eva: 1.5, move: 1.2, def: 0.4, hp: 0.7, sustain: 0.8, disguise: 0.3, resist: 0.3 }) },
  arcanist: { name: 'Arcane caster', desc: 'Spell power and MP; no armour that spoils casting.', w: W({ matk: 3, mp: 1.5, mdef: 0.8, hp: 0.8, def: 0.4, eva: 0.4, sustain: 1, fail: 2, resist: 0.4 }) },
  healer: { name: 'Healer', desc: 'Healing power and MP, and lasting the fight.', w: W({ heal: 3, mp: 1.5, mdef: 0.8, hp: 0.9, def: 0.6, eva: 0.4, sustain: 1, pres: 0.3, fail: 2, resist: 0.4 }) },
  druid: { name: 'Nature caster', desc: 'Nature power and healing, MP to cast them.', w: W({ natk: 2.5, heal: 1, mp: 1.5, mdef: 0.8, hp: 0.9, def: 0.5, eva: 0.4, sustain: 1, fail: 2, resist: 0.4 }) },
  bard: { name: 'Bard', desc: 'Presence for songs and words, then staying alive.', w: W({ pres: 3, mp: 0.3, hp: 0.8, def: 0.5, eva: 0.7, atk: 0.6, mdef: 0.5, sustain: 0.6, fail: 1 }) },
  // spell and blade both: Rimuru, whose swords strike with Intelligence. With a sword in hand he is only ever given another
  // sword (keepsSword); with a staff, or nothing, whatever is best for him
  spellsword: { name: 'Magic swordsman', desc: 'Spell power first, then the blow of the blade. A sword in hand is only changed for a better sword.', sword: true, w: W({ matk: 3, atk: 2, mp: 1, mdef: 0.8, hp: 1, def: 0.6, eva: 0.6, move: 0.8, sustain: 1, fail: 2, resist: 0.4 }) },
  balanced: { name: 'Balanced', desc: 'A little of everything.', w: W({ atk: 1.5, def: 1, mdef: 0.7, eva: 0.7, hp: 1, mp: 0.5, matk: 0.7, natk: 0.4, heal: 0.4, pres: 0.3, move: 0.8, sustain: 0.8, resist: 0.5, fort: 0.4, fail: 0.5 }) },
};
// The profile a character's classes call for.
export function autoProfile(c, d = CH.derived(c)) {
  if (CH.swordMind(c)) return 'spellsword'; // Rimuru (his evolutions are no class the lists below know)
  // (under the class tree, by the job they are: rpg/traits.js treeTop)
  const top = { jb_ranger: 'ranger', jb_bard: 'bard', jb_druid: 'shaman' }[treeTop(c.classes)] || Object.entries(c.classes || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
  // a ranger or gunner fights at range whatever is in hand now; anyone else holding a bow fights as an archer too
  const st = charAI(c.classes, d.ranged || top === 'ranger' || top === 'gunner');
  if (st === 'skirmish') return 'archer';
  if (st === 'support') return top === 'bard' ? 'bard' : top === 'shaman' ? 'druid' : 'healer';
  if (st === 'caster') return (d.cast?.nature || 0) > (d.cast?.arcane || 0) ? 'druid' : 'arcanist';
  if (st === 'flanker') return 'rogue';
  if (st === 'defender') return 'tank';
  return 'striker';
}
// What a Bard's instrument traits are worth, in Presence: a song back sooner most of all.
const SONG_GEAR = { encore: 6, carry: 4, resonance: 4, harmony: 4 };
const songGear = (traits = []) => [...new Set(traits)].reduce((s, t) => s + (SONG_GEAR[t] || 0), 0);
// The measures a profile weighs, read off a derived sheet.
export function statVector(c, d) {
  const h = CH.hitDamage(d, true), avg = (h[0] + h[1]) / 2 + (d.extra ? d.extra[1] : 0); // World Savior as it has grown
  const hitP = clamp((d.acc - 20) / 100, 0.25, 0.97), critF = 1 + clamp(d.crit, 0, 100) / 100 * Math.max(0, d.critMult - 1);
  let atk = avg * hitP * critF * (1 + 0.5 * ((d.pierce || 0) + (d.ignoreDef || 0)));
  for (const h of onHitsOf(d)) atk += h[1] * 10;
  // the class tree's battle passives, from an armour set (rpg/sets.js) or a class: roughly what each comes to in a fight
  const X = d.art || {}, x = (k) => X[k] || 0;
  const hitK = 1 + x('skillPct') * 0.7 + x('momentum') * 2 + x('opener') * 0.3 + x('finisher') * 0.25 + x('exploit') * 0.5 + x('packDmg') + x('lone') * 0.3 + x('farDmg') * 2 + x('runDmg') * 2 + x('echo') * 0.4 + x('areaPct') * 0.3 + x('bigDmg') * 0.4 + x('lastStand') * 0.35 + x('dotPct') * 0.25 + x('ailPct') * 0.2 + x('fresh') * 0.4 + x('thrift') * 0.2;
  const o = CH.offHit(d, true);
  if (o) atk += ((o.dmg[0] + o.dmg[1]) / 2) * clamp((o.acc - 20) / 100, 0.25, 0.97);
  if (d.offhand) atk += (d.offhand.extra?.[1] || 0) * hitP + onHitsOf(d.offhand).reduce((n, h) => n + h[1] * 10, 0); // (its skills carry them)
  // each kind of damage taken: 1 is normal, 0.5 half, 0 none, below 0 healed by it
  const resist = Object.values(d.resist || {}).reduce((s, v) => s + clamp(1 - v, -1, 1.5), 0) * 4 + (d.immune?.length || 0) * 1.5;
  return {
    // an instrument's trait (rpg/traits.js) is worth Presence to someone with songs to sing
    atk: atk * hitK, def: d.def + x('dmgRed') * 60 + x('cover') * 25 + x('thorns') * 15 + x('hardy') * 12, mdef: d.mdef, eva: d.eva, hp: d.maxHp / 8, mp: (d.maxMp / 8) * (1 + x('thrift')), matk: d.matk * hitK, natk: d.natk * hitK, heal: d.heal * (1 + x('fresh') * 0.4 + x('thrift') * 0.2), pres: d.pres + x('inspire') * 60 + x('summonPct') * 20 + x('tenacity') * 8 + x('first') * 2 + (c.classes?.bard ? songGear(d.traits) : 0), fort: d.fort,
    move: d.move * 2, range: d.ranged ? 4 + d.range : 0, sustain: ((d.regen || 0) + (d.mpRegen || 0) + (d.drain || 0) * 0.5 + (d.counter || 0) * 0.5) * 100,
    resist, disguise: CH.disguiseLevel(c) * 10, fail: -(d.castFail || 0) * 100,
  };
}

// ---------------------------------------------------------------------------------------------- settings
export const EQUIP_DEFAULTS = { minGain: 0.5, untrainedWeapons: false, untrainedArmour: false, keepDisguise: true, noCursed: true, share: false, shareFollowers: true, shareLair: true };
export const SELL_DEFAULTS = {
  cats: { weapon: true, armour: true, trinket: true, essence: false, material: false, consumable: false, scroll: false, book: false, tool: false, trade: false },
  maxRarity: 'fine', keepUpgrades: true, upgradeGain: 1, keepSpares: 0, keepFold: false, keepConsumables: 5, keepCrafting: true,
  keepCombined: true, keepTempered: true, keepStory: true, minValue: 0, maxValue: 0,
};
export const BUY_DEFAULTS = {
  equip: true, restock: true, budgetPct: 50, reserve: 1000, maxEach: 0, minGain: 3, rank: 'gain', maxPerChar: 3, equipNow: true, trainedOnly: true,
  stock: { potion_minor: 5, potion_healing: 3, mana_potion: 3, antidote: 2, rations: 5 },
};
export const CHAR_DEFAULTS = { profile: 'auto', w: null, skip: false };
// The settings in the save, filled in with defaults (and kept there, so changes stick).
export function autoCfg(S) {
  const A = S.auto ||= {};
  A.equip = { ...EQUIP_DEFAULTS, ...(A.equip || {}) };
  A.sell = { ...SELL_DEFAULTS, ...(A.sell || {}), cats: { ...SELL_DEFAULTS.cats, ...(A.sell?.cats || {}) } };
  A.buy = { ...BUY_DEFAULTS, ...(A.buy || {}), stock: { ...(A.buy?.stock || BUY_DEFAULTS.stock) } };
  A.chars ||= {};
  return A;
}
export const charKey = (c) => (c.isPlayer ? 'player' : c.id);
export function charCfg(A, c) {
  const k = charKey(c);
  // each its own object (a shared default would lock one slot for everyone)
  const was = A.chars[k];
  if (!was || was.profile === undefined) A.chars[k] = { ...CHAR_DEFAULTS, ...(was || {}), locked: { ...(was?.locked || {}) } };
  else was.locked ||= {};
  return A.chars[k];
}
// The weights a character is judged by, and the profile they come from.
export function weightsFor(A, c) {
  const cc = charCfg(A, c);
  if (cc.profile === 'custom') return { id: 'custom', w: W(cc.w || PROFILES.balanced.w) };
  const id = cc.profile === 'auto' || !PROFILES[cc.profile] ? autoProfile(c) : cc.profile;
  return { id, w: PROFILES[id].w };
}
// Is this weapon one a sword profile (PROFILES.sword) leaves alone? Only while a sword is in hand: he used to be given a sword
// whatever he held, and the Aeonwell was put away for one that made him weaker (#400).
const isSword = (id) => !!ITEMS[id]?.weapon?.sword;
const keepsSword = (A, c) => isSword(c.equip.main) && !!PROFILES[weightsFor(A, c).id]?.sword;
const notHisBlade = (A, c, id) => ITEMS[id]?.type === 'weapon' && !isSword(id) && keepsSword(A, c);
export function score(c, w, equip = c.equip) {
  const sim = equip === c.equip ? c : { ...c, equip };
  const v = statVector(sim, CH.derived(sim));
  let s = 0;
  for (const k in w) s += (w[k] || 0) * (v[k] || 0);
  return s;
}
const gainPct = (a, b) => ((b - a) / Math.max(1, Math.abs(a))) * 100;
// A piece on a shop's shelf, for the party it would go to (every shop shows it, ui.js shelfHTML): the level it needs,
// and for each of chars (those who wear gear), why they can't put it on (equipProblem), or how much stronger it would
// make them than what they have on now: auto-equip's own measure (explainGain, their profile's weights, in %), and
// the slot that is measured in (a second weapon can be best in the off hand). null if it is not equipment.
export function shelfGear(chars, A, id) {
  const it = ITEMS[id];
  if (!isEquip(it)) return null;
  return {
    lv: it.lvl || 1,
    who: chars.map((c) => {
      const why = CH.equipProblem(c, id), ex = why ? null : explainGain(c, A, id);
      return { c, why, gain: ex ? ex.gain : null, slot: ex?.slot || CH.slotFor(it, c) };
    }),
  };
}
// Why auto-equip rates item id as it does for c (the ▲ +n% in the pack): the slot it would go in, the gain, and each
// measure's share of it in points of that gain, largest first. A Bard's instrument trait is its own line (it is
// counted as Presence: SONG_GEAR). null if it cannot be worn.
export function explainGain(c, A, id) {
  const it = ITEMS[id];
  if (!c || c.form || !CH.wearsGear(c) || !isEquip(it) || notHisBlade(A, c, id)) return null;
  const { id: prof, w } = weightsFor(A, c);
  const da = CH.derived(c), va = statVector(c, da), base = Object.keys(w).reduce((s, k) => s + (w[k] || 0) * (va[k] || 0), 0);
  const slots = it.type === 'acc' ? ['acc1', 'acc2'] : it.type === 'weapon' ? ['main', 'off'] : [CH.slotFor(it, c)];
  let best = null;
  for (const slot of slots) {
    if (!slot || !fitsSlot(it, slot, c) || CH.equipProblem(c, id, slot)) continue;
    const [e, freed] = put(c, c.equip, slot, id), sim = { ...c, equip: e }, db = CH.derived(sim), vb = statVector(sim, db);
    const parts = [], per = (x) => (x / Math.max(1, Math.abs(base))) * 100;
    const bard = CH.bardLevels(c) > 0, song = (d) => (bard ? songGear(d.traits) : 0);
    for (const k of Object.keys(w)) {
      if (!w[k]) continue;
      let dv = (vb[k] || 0) - (va[k] || 0);
      if (k === 'pres' && bard) {
        const ds = song(db) - song(da);
        if (ds) {
          const tn = (d) => [...new Set(d.traits || [])].filter((t) => SONG_GEAR[t]);
          const on = tn(db).filter((t) => !tn(da).includes(t)), off = tn(da).filter((t) => !tn(db).includes(t));
          const name = (t) => `${TRAITS[t]?.name || t} (worth ${SONG_GEAR[t]} Presence to a Bard's songs)`;
          parts.push({ k: 'song', label: [on.length ? `gains ${on.map(name).join(', ')}` : '', off.length ? `loses ${off.map(name).join(', ')}` : ''].filter(Boolean).join('; '), pts: per(w[k] * ds) });
          dv -= ds;
        }
      }
      if (Math.abs(dv) > 1e-9) parts.push({ k, label: STATS[k] || k, pts: per(w[k] * dv) });
    }
    parts.sort((x, y) => Math.abs(y.pts) - Math.abs(x.pts));
    const gain = gainPct(base, base + parts.reduce((s, p) => s + p.pts * Math.max(1, Math.abs(base)) / 100, 0));
    if (!best || gain > best.gain) best = { slot, gain, parts: parts.filter((p) => Math.abs(p.pts) >= 0.05), freed, profile: PROFILES[prof]?.name || 'Your own weights' };
  }
  return best;
}

// ---------------------------------------------------------------------------------------------- auto-equip
const ORDER = ['main', 'off', 'body', 'head', 'hands', 'feet', 'cloak', 'acc1', 'acc2'];
// Could the item go in this slot at all (before the character's own problems)?
function fitsSlot(it, slot, c) {
  if (!isEquip(it)) return false;
  if (slot === 'main') return it.type === 'weapon';
  if (slot === 'off') return it.type === 'shield' || (it.type === 'weapon' && CH.canDualWield(c));
  if (slot === 'acc1' || slot === 'acc2') return it.type === 'acc';
  return CH.slotFor(it, c) === slot;
}
// Would the rules let this character wear it here?
function allowed(c, id, slot, cfg, cur) {
  const it = ITEMS[id];
  if (CH.equipProblem(c, id, slot)) return false;
  if (cfg.noCursed && it.cursed) return false;
  const warn = CH.equipWarnings(c, id);
  if (!cfg.untrainedWeapons && warn.some((x) => x.startsWith('Not proficient'))) return false;
  if (!cfg.untrainedArmour && warn.some((x) => x.startsWith('Untrained'))) return false;
  const was = ITEMS[cur];
  if (cfg.keepDisguise && was?.disguise && !((it.disguise || 0) >= was.disguise)) return false;
  return true;
}
// Put id in slot on a copy of equip; returns [equip, ids freed]
function put(c, equip, slot, id) {
  const e = { ...equip }, freed = [];
  if (e[slot]) freed.push(e[slot]);
  e[slot] = id;
  if (slot === 'main' && ITEMS[id]?.weapon?.two && e.off) { freed.push(e.off); e.off = null; }
  if (slot === 'main' && ITEMS[e.off]?.type === 'weapon' && CH.offHandProblem({ ...c, equip: e }, e.off, id)) { freed.push(e.off); e.off = null; }
  return [e, freed];
}
const take = (pool, id) => { pool.set(id, (pool.get(id) || 0) - 1); };
const give = (pool, id) => { if (id) pool.set(id, (pool.get(id) || 0) + 1); };
// Improve one character's gear from the pool (a Map id -> count, shared and changed as they take and give back).
// blades: only swords for them (keepsSword). Never ends below what they started with. Returns { equip, before, after }.
function bestFor(c, pool, A, blades = keepsSword(A, c)) {
  const cfg = A.equip, cc = charCfg(A, c), { w } = weightsFor(A, c);
  let equip = { ...c.equip };
  const memo = new Map(), sc = (e) => { const k = ORDER.map((s) => e[s] || '').join('|'); if (!memo.has(k)) memo.set(k, score(c, w, e)); return memo.get(k); };
  const before = sc(equip);
  const lockedSlot = (s) => cc.locked[s] || ITEMS[equip[s]]?.cursed;
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const slot of ORDER) {
      if (lockedSlot(slot)) continue;
      const sim = { ...c, equip };
      const cur = sc(equip);
      let best = null;
      for (const [id, n] of pool) {
        if (n <= 0 || id === equip[slot]) continue;
        const it = ITEMS[id];
        if (!it || (blades && it.type === 'weapon' && !isSword(id)) || !fitsSlot(it, slot, sim) || !allowed(sim, id, slot, cfg, equip[slot])) continue;
        if (slot === 'main' && it.weapon?.two && lockedSlot('off') && equip.off) continue;
        let [e, freed] = put(sim, equip, slot, id), s = sc(e), extra = null;
        // a one-handed weapon with the off hand empty: try it with the best shield or off-hand weapon there is
        if (slot === 'main' && !e.off && !lockedSlot('off')) {
          for (const [oid, on] of pool) {
            const avail = on - (oid === id ? 1 : 0) + (freed.includes(oid) ? 1 : 0);
            if (avail <= 0) continue;
            const sim2 = { ...c, equip: e };
            if ((blades && ITEMS[oid]?.type === 'weapon' && !isSword(oid)) || !fitsSlot(ITEMS[oid], 'off', sim2) || !allowed(sim2, oid, 'off', cfg, null)) continue;
            const e2 = { ...e, off: oid }, s2 = sc(e2);
            if (s2 > s) { s = s2; extra = oid; }
          }
          if (extra) e = { ...e, off: extra };
        }
        if (!best || s > best.s) best = { id, s, e, freed, extra };
      }
      if (best && best.s > cur && gainPct(cur, best.s) >= cfg.minGain) {
        take(pool, best.id);
        if (best.extra) take(pool, best.extra);
        for (const f of best.freed) give(pool, f);
        equip = best.e;
        changed = true;
      }
    }
    if (OVERHAUL && wearSet()) changed = true;
    if (!changed) break;
  }
  // The class tree's armour sets (data/sets.js): one piece alone may not be worth it when two or all of them are, so each
  // set in reach is tried together: every piece there is, or the best two.
  function wearSet() {
    const free = SET_SLOTS.filter((s) => !lockedSlot(s)), cur = sc(equip), sim = { ...c, equip };
    let best = null;
    for (const key of Object.keys(SETS)) {
      const pick = {};
      for (const [id, n] of [...pool, ...free.map((s) => [equip[s], 1])]) {
        const it = ITEMS[id];
        if (n <= 0 || it?.set !== key || !free.includes(it.slot) || (pick[it.slot] && ITEMS[pick[it.slot]].grade >= it.grade)) continue;
        if (id === equip[it.slot] || allowed(sim, id, it.slot, cfg, equip[it.slot])) pick[it.slot] = id;
      }
      const have = Object.keys(pick);
      if (have.length < 2) continue;
      const tries = [have, ...have.flatMap((a, i) => have.slice(i + 1).map((b) => [a, b]))];
      for (const l of tries) { const e = { ...equip }; for (const s of l) e[s] = pick[s]; const v = sc(e); if (v > (best?.v ?? cur)) best = { v, e }; }
    }
    if (!best || gainPct(cur, best.v) < cfg.minGain) return false;
    for (const s of SET_SLOTS) if (best.e[s] !== equip[s]) { give(pool, equip[s]); take(pool, best.e[s]); }
    equip = best.e;
    return true;
  }
  return { equip, before, after: sc(equip) };
}
// The best gear for each character (in order: who chooses first), from the pack and what each has on.
// Returns { rows: [{ c, from, to, before, after, gain, changes: [{ slot, from, to }] }] }.
// share: pool what those listed wear (the setting for the party unless given: the Followers and Lair tabs give their own).
export function planEquip(chars, inv, A, share = A.equip.share) {
  const pool = new Map();
  for (const s of inv) if (isEquip(ITEMS[s.id])) pool.set(s.id, (pool.get(s.id) || 0) + s.n);
  const who = chars.filter((c) => !c.form && CH.wearsGear(c) && !charCfg(A, c).skip);
  // Share: everything the party wears (but locked slots and cursed pieces) goes in the pool first, and the first in line
  // takes the best of it, starting from their own pieces that nobody before them took (from nothing, a piece worth less than
  // the least gain was taken off them and not put back: #400). Otherwise each keeps what they have on unless the pack holds better.
  const fixed = (c, s) => charCfg(A, c).locked[s] || ITEMS[c.equip[s]]?.cursed;
  if (share) for (const c of who) for (const s of ORDER) if (!fixed(c, s)) give(pool, c.equip[s]);
  const rows = [];
  for (const c of who) {
    // (bestFor takes what it puts on from the pool and gives back what it takes off, for those after)
    const own = (s) => { const id = c.equip[s]; if (!id || fixed(c, s)) return id || null; if (!(pool.get(id) > 0)) return null; take(pool, id); return id; };
    const start = share ? { ...c, equip: Object.fromEntries(ORDER.map((s) => [s, own(s)])) } : c;
    const r = bestFor(start, pool, A, keepsSword(A, c));
    const { w } = weightsFor(A, c), before = score(c, w), after = score(c, w, r.equip);
    const changes = ORDER.filter((s) => (r.equip[s] || null) !== (c.equip[s] || null)).map((s) => ({ slot: s, from: c.equip[s] || null, to: r.equip[s] || null }));
    rows.push({ c, from: { ...c.equip }, to: { ...c.equip, ...r.equip }, before, after, gain: gainPct(before, after), changes });
  }
  return { rows };
}
// Carry out a plan: everything that changes comes off into the pack first, then the new goes on (so a piece can pass
// from one character to another). Returns the problems met (normally none).
export function applyEquip(plan, inv) {
  const errs = [];
  for (const r of plan.rows) for (const ch of r.changes) if (r.c.equip[ch.slot] && ITEMS[r.c.equip[ch.slot]]?.cursed !== 'breaks') CH.unequip(r.c, inv, ch.slot);
  for (const r of plan.rows) {
    for (const s of ORDER) {
      const id = r.to[s];
      if (!id || r.c.equip[s] === id) continue;
      const e = CH.equipItem(r.c, inv, id, s);
      if (e) errs.push(`${r.c.name}: ${ITEMS[id].name}: ${e}`);
    }
  }
  return errs;
}

// ---------------------------------------------------------------------------------------------- auto-sell
export const SELL_CATS = { weapon: 'Weapons', armour: 'Armour and clothing', trinket: 'Rings, amulets and trinkets', essence: 'Essence shards', material: 'Materials', consumable: 'Potions, food and remedies', scroll: 'Scrolls', book: 'Books and tomes', tool: 'Tools', trade: 'Trade goods' };
export function sellCat(it) {
  const g = groupOf(it);
  if (g) return g;
  if (it.essence) return 'essence';
  if (it.trade) return 'trade';
  if (it.type === 'material') return 'material';
  if (it.type === 'consumable') return 'consumable';
  return ['scroll', 'book', 'tool'].includes(it.type) ? it.type : null;
}
// Pack pieces that would make a character better if they put them on (each in its best slot): id -> who.
export function upgradesIn(chars, inv, A, minGain = 1) {
  const out = new Map();
  for (const c of chars) {
    if (c.form || !CH.wearsGear(c) || charCfg(A, c).skip) continue;
    const { w } = weightsFor(A, c), base = score(c, w);
    for (const id of new Set(inv.map((s) => s.id))) {
      const it = ITEMS[id];
      if (!isEquip(it) || out.has(id) || notHisBlade(A, c, id)) continue;
      for (const slot of it.type === 'acc' ? ['acc1', 'acc2'] : [CH.slotFor(it, c)]) {
        if (!slot || charCfg(A, c).locked[slot] || !fitsSlot(it, slot, c) || !allowed(c, id, slot, A.equip, c.equip[slot])) continue;
        const [e] = put(c, c.equip, slot, id);
        if (gainPct(base, score(c, w, e)) >= minGain) { out.set(id, c); break; }
      }
    }
  }
  return out;
}
// For the pack: each piece of gear in it, whether this character could put it on at all, and how much better it would
// make them (in its best slot, by their profile; 0 or less is no better). id -> { ok, gain }
export function gearFor(c, inv, A) {
  const out = new Map();
  if (!c || c.form || !CH.wearsGear(c)) return out;
  const { w } = weightsFor(A, c), base = score(c, w);
  for (const id of new Set(inv.map((s) => s.id))) {
    const it = ITEMS[id];
    if (!isEquip(it)) continue;
    if (notHisBlade(A, c, id)) { out.set(id, { ok: !CH.equipProblem(c, id), gain: 0 }); continue; }
    let ok = false, gain = -Infinity, at = null;
    const slots = it.type === 'acc' ? ['acc1', 'acc2'] : it.type === 'weapon' ? ['main', 'off'] : [CH.slotFor(it, c)];
    for (const slot of slots) {
      if (!slot || !fitsSlot(it, slot, c) || CH.equipProblem(c, id, slot)) continue;
      ok = true;
      const [e] = put(c, c.equip, slot, id);
      const x = gainPct(base, score(c, w, e));
      if (x > gain) { gain = x; at = slot; }
    }
    // one they only lack the levels for: what it will be worth to them once they have them
    const why = ok ? null : CH.equipProblem(c, id), would = /^Requires level/.test(why || '') ? gainPct(base, score(c, w, put(c, c.equip, CH.slotFor(it, c), id)[0])) : null;
    // (why: what keeps it off them; the slot it is measured in, and so what it is measured against)
    out.set(id, { ok, gain: ok ? gain : 0, slot: at || CH.slotFor(it, c), why, would });
  }
  return out;
}
// What to sell. market.sellPrice(id): what this shop pays for one (0: it won't buy it).
// Returns { rows: [{ id, n, price, why }], kept: [{ id, n, why }] }.
export function planSell(chars, inv, A, market, locked = {}) {
  const cfg = A.sell, rows = [], kept = [];
  const counts = new Map();
  for (const s of inv) counts.set(s.id, (counts.get(s.id) || 0) + s.n);
  const upg = cfg.keepUpgrades ? upgradesIn(chars, inv, A, cfg.upgradeGain) : new Map();
  const crafted = new Set(RECIPES.flatMap((r) => Object.keys(r.in)));
  const maxR = RARITY.indexOf(cfg.maxRarity);
  for (const [id, n] of counts) {
    const it = ITEMS[id];
    if (!it || it.type === 'quest') continue;
    const keep = (why) => kept.push({ id, n, why });
    const cat = sellCat(it), price = market.sellPrice(id);
    if (!cat || !cfg.cats[cat]) continue;
    if (price <= 0) { keep('this shop doesn\'t buy it'); continue; }
    if (locked[id]) { keep('locked'); continue; }
    if (RARITY.indexOf(it.rarity || 'common') > maxR) { keep(`${RARITY_NAMES[it.rarity]}: rarer than you sell`); continue; }
    if (cfg.keepStory && (it.canon || it.worldItem)) { keep('from the story'); continue; }
    if (cfg.keepCombined && it.affixes) { keep('combined'); continue; }
    if (cfg.keepTempered && it.temper) { keep('tempered'); continue; }
    if (cfg.minValue && it.value < cfg.minValue) { keep('worth too little to bother'); continue; }
    if (cfg.maxValue && it.value > cfg.maxValue) { keep('worth more than you sell without asking'); continue; }
    let sellN = n, why = '';
    if (cat === 'consumable' || cat === 'scroll') { sellN = Math.max(0, n - cfg.keepConsumables); if (!sellN) { keep(`keeping ${cfg.keepConsumables}`); continue; } why = `keeping ${Math.min(n, cfg.keepConsumables)}`; }
    if ((cat === 'material' || cat === 'essence') && cfg.keepCrafting && (crafted.has(id) || it.essence)) { keep(it.essence ? 'for combining' : 'used in crafting'); continue; }
    if (groupOf(it)) {
      if (upg.has(id)) { keep(`an upgrade for ${upg.get(id).isPlayer ? 'you' : upg.get(id).name}`); continue; }
      if (cfg.keepFold && forgeable(id) && !foldPlan(id, [{ id, n: 3 }]).why) { const k = Math.min(sellN, 3); sellN -= k; if (!sellN) { keep('three to fold'); continue; } why = 'keeping three to fold'; }
    }
    if (sellN > 0) rows.push({ id, n: sellN, price, why });
  }
  // spares: of what would be sold, the best of each kind of gear (by value) stay back
  if (cfg.keepSpares > 0) {
    const byKind = {};
    for (const r of rows) { const it = ITEMS[r.id]; if (isEquip(it)) for (let i = 0; i < r.n; i++) (byKind[it.type] ||= []).push(r); }
    for (const list of Object.values(byKind)) {
      for (const r of list.sort((a, b) => ITEMS[b.id].value - ITEMS[a.id].value).slice(0, cfg.keepSpares)) {
        r.n--; r.spare = (r.spare || 0) + 1;
      }
    }
    for (const r of rows) if (r.spare) { kept.push({ id: r.id, n: r.spare, why: r.spare > 1 ? `${r.spare} spares` : 'a spare' }); if (r.n) r.why = [r.why, `keeping ${r.spare} spare`].filter(Boolean).join(', '); delete r.spare; }
    for (let i = rows.length - 1; i >= 0; i--) if (rows[i].n <= 0) rows.splice(i, 1);
  }
  rows.sort((a, b) => b.price * b.n - a.price * a.n);
  return { rows, kept };
}

// ---------------------------------------------------------------------------------------------- auto-buy
// What to buy from a shop. market.stock: [{ id, price }]. coin: money now. Returns { rows: [{ id, n, price, who,
// slot, gain, kind }], budget, spent }.
export function planBuy(chars, inv, A, market, coin) {
  const cfg = A.buy, rows = [];
  const budget = Math.max(0, Math.min(coin - cfg.reserve, Math.floor(coin * cfg.budgetPct / 100)));
  let left = budget;
  if (cfg.equip) {
    // first what they could put on from the pack, so a purchase has to beat that
    const base = planEquip(chars, inv, A);
    const sims = new Map(base.rows.map((r) => [r.c, { ...r.c, equip: r.to }]));
    const bought = new Map();
    const eq = market.stock.filter((x) => isEquip(ITEMS[x.id]) && (!cfg.maxEach || x.price <= cfg.maxEach));
    const cands = [];
    const best = (c, x) => {
      const sim = sims.get(c), { w } = weightsFor(A, c), cc = charCfg(A, c), it = ITEMS[x.id];
      const cfgE = { ...A.equip, untrainedWeapons: !cfg.trainedOnly && A.equip.untrainedWeapons, untrainedArmour: !cfg.trainedOnly && A.equip.untrainedArmour };
      if (notHisBlade(A, c, x.id)) return null;
      const cur = score(sim, w);
      let b = null;
      for (const slot of it.type === 'acc' ? ['acc1', 'acc2'] : it.type === 'weapon' ? ['main', ...(CH.canDualWield(sim) ? ['off'] : [])] : [CH.slotFor(it, sim)]) {
        if (!slot || cc.locked[slot] || ITEMS[sim.equip[slot]]?.cursed || !fitsSlot(it, slot, sim) || !allowed(sim, x.id, slot, cfgE, sim.equip[slot])) continue;
        const [e] = put(sim, sim.equip, slot, x.id), s = score(sim, w, e), gn = gainPct(cur, s);
        if (!b || gn > b.gain) b = { c, id: x.id, price: x.price, slot, gain: gn, e };
      }
      return b;
    };
    for (const r of base.rows) for (const x of eq) { const b = best(r.c, x); if (b && b.gain >= cfg.minGain) cands.push(b); }
    const key = (b) => (cfg.rank === 'value' ? b.gain / Math.max(1, b.price) : b.gain);
    while (cands.length) {
      cands.sort((a, b) => key(b) - key(a));
      const b0 = cands.shift();
      const n = bought.get(b0.c) || { count: 0, slots: new Set() };
      if (n.count >= cfg.maxPerChar || n.slots.has(b0.slot) || b0.price > left) continue;
      const b = best(b0.c, b0);   // against what they have now (an earlier purchase may have changed it)
      if (!b || b.gain < cfg.minGain || b.slot !== b0.slot) { if (b && b.gain >= cfg.minGain) cands.push(b); continue; }
      rows.push({ kind: 'equip', id: b.id, n: 1, price: b.price, who: b.c, slot: b.slot, gain: b.gain });
      left -= b.price;
      sims.set(b.c, { ...sims.get(b.c), equip: b.e });
      n.count++; n.slots.add(b.slot); bought.set(b.c, n);
    }
  }
  if (cfg.restock) {
    for (const [id, want] of Object.entries(cfg.stock || {})) {
      const x = market.stock.find((y) => y.id === id);
      if (!x || !want) continue;
      const have = inv.filter((s) => s.id === id).reduce((a, s) => a + s.n, 0), n = Math.min(want - have, Math.floor(left / Math.max(1, x.price)));
      if (n > 0) { rows.push({ kind: 'stock', id, n, price: x.price, have, want }); left -= n * x.price; }
    }
  }
  return { rows, budget, spent: budget - left };
}
