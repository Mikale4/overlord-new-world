import * as MK from './frames.js';
// Turn-based tactical squad combat on a height-mapped grid cut from the voxel world.
// Pure logic: produces event lists that the battle view animates.
import { TWO_HANDS } from './twohands.js';
import { ABILITIES, STATUS_NAMES, isSpellAb, FESTER_HEAL } from '../data/abilities.js';
import { longThrows, TURNED, WONDERLAND } from '../data/trick.js';
import { fartherBy, reachesFar } from '../data/reach.js';
import { ITEMS, WEAPONS, flaskHurts, flaskDamage, rootOf } from '../data/items.js';
import { MONSTERS, monsterStats, monsterXP, rollLoot } from '../data/monsters.js';
import { RACES } from '../data/races.js';
import { derived, actives, passives, totalLevel, chargesLeft, spendCharge, xpToNext, noHands, heldText } from './character.js';
import { RNG, clamp } from '../core/math.js';
import { charTraits, monsterTraits, charAI, traitN, stackChance, HAND_TRAITS, encoreCut, SONG_LOCKS, HARMONY } from './traits.js';
import { BattleAI } from './battleai.js';
import { Worship } from './worship.js';
import { Racial, wildBeastFor } from './racial.js';
import { BossRules } from './bossrules.js';
import { Trickery } from './trickery.js';
import { ECLIPSE, PURGATORY } from '../data/hellsing.js';
import { DOMAIN_ROUNDS } from '../data/domains.js';
import { Revenant } from './revenant.js';
import { TombArts, refitCarried } from './tombarts.js';
import { SuperCast } from './supercast.js';
import { Arts } from './arts.js';
import { Knacks } from './knacks.js';
import { General, generalTaught } from './general.js';
import { Infinite, infinityOf } from './infinity.js';
import { Clash, domainOf, domainName } from './clash.js';
import { setMaker } from './latemon.js';
import { talentOf, talentsOf, practiceBonus, fallenHost } from '../data/unique.js';
import { BREAKS } from '../data/spiritualist.js';
import { SAVIOR, saviorMul, saviorLastMul } from '../data/canon_items.js';
import { onHitsOf } from '../data/affixes.js';
import { OVERHAUL } from '../data/overhaul.js';
import { CALL_OUT } from '../data/knacks.js';
import { ELEMENTS, FORM, formHit, elementOf } from '../data/wyrm.js';
import { outAsDragon } from './wyrmform.js';
import { setDrop } from './sets.js';
import { asked, suits } from '../data/guns.js';

const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export { STATUS_NAMES };
const DISABLING = new Set(['stun', 'sleep', 'charm', 'frozen', 'shutdown']); // shutdown: (the old Overclocked Core's; kept for a battle saved with it on)
const STANCES = new Set(['defend', 'fortress', 'guard', 'overwatch']); // last until the unit's next turn starts
const MAGIC_SCHOOL = { arcane: 1, necro: 1, nature: 1, divine: 1, song: 1, spirit: 1, worship: 1, trick: 1 }; // trick: Trap Trick's card magic (rpg/trickery.js)
const MENTAL = new Set(['fear', 'charm', 'sleep', 'taunt', 'atk_down']);
// The longer a fight drags on, the harder everyone in it hits (the owner's rule): past round 20, every fifth round
// (25, 30, 35...) adds 15% to all the damage dealt on the field, by either side and by the ground itself, until it ends.
export const RAMP = { after: 20, every: 5, step: 0.15 };
export const rampAt = (round) => 1 + RAMP.step * Math.max(0, Math.floor(((round || 0) - RAMP.after) / RAMP.every));
// Festering: what a heal restores on a festering body (the rest is lost)
export { FESTER_HEAL };
const BAD = new Set(['frozen', 'stun', 'sleep', 'charm', 'fear', 'root', 'slow', 'wslow', 'poison', 'burn', 'bleed', 'fester', 'blind', 'atk_down', 'def_down', 'mdef_down', 'mark', 'taunt', 'silence', 'rot', 'feudwound', 'coiled', 'engulfed', 'hatted', 'dimlock', 'purgfoe', 'infaway', 'infpin', 'infroad']);
// What it costs in experience to cast a spell paid for in experience (Wish Upon a Star): a share of the next level.
export const xpCostOf = (c, ab) => (ab?.xpCost && c ? Math.round(xpToNext(totalLevel(c) + (c.pendingLevels || 0)) * ab.xpCost) : 0);
const MIND = new Set(['charm', 'fear', 'sleep']);
const SHARES = new Set(['def_down', 'def_up', 'mdef_down', 'mdef_up']); // statuses whose value is a share of a defence (attackCalc)
// A Bard's odds (landOdds): Presence against Magic Defence × over; each point past it is 1/per of the listed chance,
// the multiplier kept between lo and hi, and the chance never past cap.
export const BARD_ODDS = { over: 1.5, per: 50, lo: 0.35, hi: 1.5, cap: 0.95 };
// instant death by levels (trySlay, slayOdds): the share of a spell's strength against an equal, the share added per
// level of difference, the most that share can be, and the most any chance can be
export const SLAY = { even: 0.3, per: 0.035, top: 2, max: 0.95 };
// The longest a succubus's charm or sleep can hold through blows (Beguiling); a longer one breaks on a blow as any other.
export const HELD_MAX = 6;
// Song of the Fall (a Fallen Angel Bard's): a charm's chance on an angel or a human, and how much of its Magic Defence it resists with
export const FALLEN_MUSE = { chance: 1.25, resist: 0.75 };

export const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
// Which side of t a weapon's blow from cell (x, z) comes at: 2 from behind, 1 its flank, 0 its front. Next to it, by the
// eight cells round it (the three behind the way it faces are behind it). From further off (a bow, a gun, a thrown
// blade, a long reach), by the angle between the way it faces and the way the blow comes, in the same eight slices of
// 45°: a shot into its back is from behind however far off the shooter stands, so a gunner need not walk up to it
// (#360: Aisha, a Ghost Gunner with two pistols, walked up behind her mark to shoot it in the back).
export function sideOf(t, x, z) {
  const dx = x - t.x, dz = z - t.z;
  if (Math.max(Math.abs(dx), Math.abs(dz)) <= 1) { const dot = Math.sign(dx) * t.fx + Math.sign(dz) * t.fz; return dot > 0 ? 0 : dot === 0 ? 1 : 2; }
  if (!t.fx && !t.fz) return 0;
  const cos = (dx * t.fx + dz * t.fz) / (Math.hypot(dx, dz) * Math.hypot(t.fx, t.fz));
  return cos >= 0.3827 ? 0 : cos > -0.3827 ? 1 : 2; // cos 67.5° and 112.5°: the slices' edges
}
// "2 Grey Wolves, an Ogre and a Troll": units (or anything with a name) counted by name, in the order first seen.
export const plural = (n) => (/man$/.test(n) ? n.slice(0, -3) + 'men' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : /f$/.test(n) ? n.slice(0, -1) + 'ves' : /(s|x|ch|sh)$/.test(n) ? n + 'es' : /quagoa$/i.test(n) ? n : n + 's');
export function countNames(list) {
  const m = new Map();
  for (const x of list) { const n = typeof x === 'string' ? x : x.name; m.set(n, (m.get(n) || 0) + 1); }
  const parts = [...m].map(([n, k]) => (k > 1 ? `${k} ${plural(n)}` : `${/^[AEIOU]/.test(n) ? 'an' : 'a'} ${n}`));
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || '';
}

// ---------------------------------------------------------------------------------------------
// Units
// Player races that count as monster kinds for holy ground, smites and negative energy.
const RACE_TAG = { demon: 'demon', angel: 'angel', fallen_angel: 'fallen', automaton: 'construct' };
// What a weapon's own on-hit status is rolled as: a blow (the wielder's technique against the foe's Fortitude).
const WEAPON_BLOW = { kind: 'melee', school: 'martial', quiet: true }; // (quiet: applyStatus does not say each roll that came to nothing)
export function unitFromChar(c, side, o = {}) {
  const d = derived(c, o.ctx || {});
  const u = {
    uid: o.uid || c.id, side, name: c.name, kind: 'char', ref: c, lvl: d.L, castL: Math.max(1, d.cast.arcane + d.cast.divine + d.cast.nature), isPlayer: !!c.isPlayer,
    hp: Math.max(1, Math.round(Math.min(c.hp, d.maxHp))), maxHp: d.maxHp, mp: Math.floor(Math.min(c.mp, d.maxMp)), maxMp: d.maxMp, sp: Math.floor(Math.min(c.sp, d.maxSp)), maxSp: d.maxSp,
    s: { train: d.train, both: d.both, atkFlat: d.atkFlat, atkPct: d.atkPct, dmg: d.dmg, matk: d.matk, natk: d.natk, heal: d.heal, patk: d.patk, pres: d.pres, worship: d.worship || 0, tatk: d.tatk || 0, fort: d.fort, def: d.def, mdef: d.mdef, acc: d.acc, eva: d.eva, crit: d.crit, critMult: d.critMult, move: d.move, speed: d.speed, range: d.range, farther: d.farther || 0, minRange: d.minRange, ranged: d.ranged, dtype: d.dtype, castFail: d.castFail, gun: d.gun, shot: d.shot, heft: d.heft, pierce: d.pierce, ignoreDef: d.ignoreDef, regen: d.regen, mpRegen: d.mpRegen || 0, drain: d.drain, dtypePct: d.dmgTypePct, bane: d.bane, sneakDmg: d.sneakDmg, counter: d.counter, killHeal: d.killHeal, nullify: d.nullify, spellImmune: d.spellImmune, standoff: d.standoff || 0, avenge: d.avenge, foodPct: d.foodPct, panic: d.panic, endless: d.endless, extra: d.extra, onHit: d.onHit, onHits: d.onHits, offhand: d.offhand, brew: d.brew || null, art: d.art || null },
    weaponKind: d.weapon.weapon?.vis, unarmed: !!d.weapon.weapon?.unarmed, shield: d.shield, sword: !!d.weapon.weapon?.sword,
    abilities: actives(c), passives: passives(c), tags: [...(d.undead ? ['undead', 'humanoid'] : ['humanoid', c.race === 'human' ? 'human' : 'demihuman']), ...(RACE_TAG[c.race] ? [RACE_TAG[c.race]] : [])],
    resist: d.resist, immune: d.immune, flying: d.flying, undying: d.undying || 0, immortal: d.immortal || 0, statuses: d.sunWeak ? [{ id: 'sunweak', turns: 99, value: 0 }] : [],
    worldItem: d.worldItem, thrall: d.thrall, // a World Item worn; the Crown of Wisdom's hold on its wearer (no orders reach them)
    wor: d.wor && Object.keys(d.wor).length ? d.wor : null, // a Spiritualist's passives that work while a prayer or chant gathers (rpg/worship.js)
    controlled: d.thrall ? false : o.controlled ?? side === 'ally', ai: c.tactic || 'balanced', look: c.look, race: c.race, cds: {}, uses: {}, ct: 0, alive: true, deeds: {}, x: 0, z: 0, fx: 0, fz: 1,
    traits: new Set([...charTraits(c.classes), ...d.traits]), traitN: d.traitN, style: d.traits.includes('coward') ? 'coward' : charAI(c.classes, d.ranged), fury: 0, combo: null, extraMove: 0,
  };
  if (elementOf(c)) u.element = elementOf(c); // which dragon a Wyrmling is (data/wyrm.js); one already in the form goes in as it stands
  if (outAsDragon(c)) u.statuses.push({ id: 'dragon', turns: 99 });
  if (noHands(c)) { u.noHands = true; u.claws = true; for (const t of HAND_TRAITS) u.traits.delete(t); if (u.traits.has('block')) u.shield = true; } // (character.js handsNeed) no bow, gun, sword, staff or flask; claws serve for a blade
  if (u.traits.has('iaido')) u.statuses.push({ id: 'sheathed', turns: 99 }); // Drawn Blade: every battle starts with the blade in its sheath
  infinityOf(c, u); // Gojo's Infinity is up before anybody has moved (rpg/infinity.js)
  const R = RACES[c.race];
  if (R?.squires) u.squires = true; // a Death Knight's kills rise as its squires
  if (R?.beguile) u.beguile = R.beguile;
  u.talent = talentOf(c); // Born Talent (a human's Unique race passive, data/unique.js)
  if (c.classes?.ra_gifted > 0) u.talents = Object.fromEntries(talentsOf(c)); // (the Gifted's, stronger; a Demigod's second)
  if (R?.noGear || R?.beast) u.wingShield = true; // no shield to hold: a dragon's wing, or a magical beast's brow, serves for a Shield Bash
  return u;
}

export function unitFromMonster(id, side, o = {}) {
  const m = MONSTERS[id];
  const st = monsterStats(id, o.lvl);
  const ranged = m.ranged || 0;
  const boss = m.tags.includes('boss');
  const pas = (m.abilities || []).filter((a) => ABILITIES[a]?.kind === 'passive');
  const P = (k) => pas.reduce((s, a) => s + (ABILITIES[a].mods?.[k] || 0), 0);
  const tr = monsterTraits(id, m);
  const acts = (m.abilities || []).filter((a) => ABILITIES[a] && ABILITIES[a].kind !== 'passive');
  if (tr.has('brute') && !acts.includes('charge')) acts.push('charge');
  const u = {
    uid: o.uid || `${id}_${Math.random().toString(36).slice(2, 7)}`, side, name: o.name || m.name, kind: 'monster', mid: id, lvl: st.lvl, boss, allOut: !!m.allOut, // allOut: the Tomb's own, who open with their best (rpg/battleai.js bestPlan)
    hp: st.hp, maxHp: st.hp, mp: st.mp, maxMp: st.mp, sp: st.sp, maxSp: st.sp,
    s: { atkFlat: 0, atkPct: 0, dmg: [st.atk * 0.85, st.atk * 1.15], matk: st.matk, natk: st.matk, heal: st.heal, patk: st.matk, pres: st.matk, fort: st.mdef, def: st.def, mdef: st.mdef, acc: st.acc, eva: st.eva, crit: st.crit, critMult: 1.5, move: st.move, speed: st.speed, range: ranged || 1, minRange: ranged ? 2 : 0, ranged: !!ranged, dtype: m.dtype || 'blunt', ...(WEAPONS[m.gun]?.gun ? { gun: true, pierce: WEAPONS[m.gun].pierce, shot: WEAPONS[m.gun].shot } : {}), castFail: 0, regen: P('regen'), drain: m.drain || 0, endless: P('endless'), counter: P('counter'), killHeal: 0, nullify: P('nullify'), spellImmune: P('spellImmune') },
    abilities: acts, passives: pas, traits: tr, style: monsterStyle(tr), shield: tr.has('block'), fury: 0, combo: null, extraMove: 0, tags: m.tags, resist: m.resist || {}, immune: m.immune || [],
    flying: !!m.flying, undying: P('undying'), statuses: [], controlled: o.controlled ?? false, ai: o.ai || (ranged ? 'ranged' : 'balanced'),
    carries: [...(m.carries || [])], // the story's equipment it has on it (data/treasure.js CANON_HOLDERS)
    ...(m.worldItem ? { worldItem: true } : {}), // a World Item that is part of them (Ainz)
    model: o.model || m.model, look: m.look, morph: o.morph || null, cds: {}, uses: {}, ct: 0, alive: true, deeds: {}, x: 0, z: 0, fx: 0, fz: side === 'enemy' ? -1 : 1, flee: m.flee || 0, summonTurns: o.summonTurns || 0, summoner: o.summoner || null,
  };
  // the story's weapon in its hand (data/canon_gear.js): what that blade does on every blow it lands goes with it
  // (Zaryusu's Frost Pain: cold on each blow, and a chance to slow). Its granted art is in its abilities already.
  const w = m.wields && ITEMS[m.wields];
  if (w) { if (w.extra) u.s.extra = [...w.extra]; if (w.onHit) u.s.onHit = [...w.onHit]; if (w.onHits) u.s.onHits = w.onHits.map((x) => [...x]); }
  if (m.stays) u.stays = true; // no going away with whoever called it, nor by a spell: Mahoraga (checkEnd)
  if (m.art) u.s.art = { ...m.art }; // a passive it has by nature (rpg/arts.js): Mahoraga gets used to what hurts it
  return refitCarried(u); // the Spuit Lance drinks while she holds it (rpg/tombarts.js)
}

export function makeNeutral(name, o = {}) {
  return {
    uid: o.uid || 'n_' + Math.random().toString(36).slice(2, 7), side: 'neutral', name, kind: 'npc', npcId: o.npcId, lvl: o.lvl || 1,
    hp: o.hp || 18, maxHp: o.hp || 18, mp: 0, maxMp: 0, sp: 0, maxSp: 0,
    s: { atkFlat: 0, atkPct: 0, dmg: [1, 3], matk: 1, natk: 1, heal: 1, patk: 1, pres: 1, fort: 1, def: 1, mdef: 1, acc: 60, eva: 5, crit: 0, critMult: 1.5, move: 4, speed: 9, range: 1, minRange: 0, ranged: false, dtype: 'blunt', castFail: 0, regen: 0, drain: 0, counter: 0, killHeal: 0, nullify: 0, spellImmune: 0 },
    abilities: [], passives: [], tags: ['humanoid', 'human'], resist: {}, immune: [], flying: false, undying: 0, statuses: [], controlled: false, ai: 'civilian',
    look: o.look, model: o.model, cds: {}, uses: {}, ct: 0, alive: true, deeds: {}, x: 0, z: 0, fx: 0, fz: 1,
    traits: new Set(), style: 'civilian', fury: 0, combo: null, extraMove: 0,
  };
}
function monsterStyle(tr) {
  for (const s of ['brute', 'pack', 'skirmish', 'coward', 'relentless']) if (tr.has(s)) return s;
  return tr.has('focus') ? 'caster' : 'balanced';
}
// Trap Trick's arts Long Throw does not carry farther: where she flips, grins or steps to, a trap laid, strings, the Prestige
const isWeaponShot = (u, ab, id, t) => ab.kind === 'ranged' || (((ab.range === 'weapon' && u.s.ranged) || (id === 'attack' && u.s.ranged)) && !(u.s.both && t && cheb(u.x, u.z, t.x, t.z) <= 1)); // (a hand axe or a staff up close is no shot)

// ---------------------------------------------------------------------------------------------
export class Battle {
  // grid: {w, h, ox, oz, height: Int16Array, blocked: Uint8Array, water: Uint8Array}
  constructor(o) {
    this.grid = o.grid;
    this.rng = new RNG(o.seed || 1234);
    this.units = [];
    this.ctx = o.ctx || {};
    this.inv = o.inv || [];
    this.log = [];
    this.state = 'active';
    this.turn = 0;
    this.canFlee = o.canFlee !== false;
    this.fleeBonus = o.fleeBonus || 0; // foes who would rather see you go than chase you (the watch on the Tomb)
    this.title = o.title || 'Battle';
    this.corpses = [];
    this.coinLoot = 0;
    this.itemLoot = [];
    this.xpPool = 0;
    this.fled = [];
    this.round = 0;
    this.protect = o.protect || false;
    this.ground = new Map(); // 'x,z' -> {type: fire|brambles|smoke|holy, until, src, side, lvl}
    this.rain = !!this.ctx.rain;
    this.events = [];
    for (const u of o.allies || []) this.add(u);
    for (const u of o.enemies || []) this.add(u);
    for (const u of o.neutrals || []) this.add(u);
    this.place(o.placement);
    for(const unit of [...this.units]) if(MK.deploy(this,unit,makeNeutral)?.occupied) MK.tellInside(this,unit);
    this.cur = null;
    this.surprise = o.surprise || null; // the side that caught the other unaware: it takes the first turns
    // Others who heard the fight and are on their way (game.js: whoHears). Each is a unit with .at, the tick of
    // the charge clock when it reaches the edge of the field, and .hint, the cell (often off the grid) it comes
    // from. They are not on the field, and cannot be hit or caught off guard, until they arrive.
    this.clock = 0;
    this.coming = (o.coming || []).slice().sort((a, b) => a.at - b.at);
    // A field battle of the war (rpg/war.js): see warSetup.
    this.war = o.war ? this.warSetup(o.war) : null;
    for (const u of [...this.units]) this.generalStands(u);
    this.opening();
    // only the enemy's reinforcements are heard coming; help for your side (a war battle's ally wave) is a surprise
    const theirs = this.coming.filter((u) => u.side !== 'ally');
    if (theirs.length) this.emit({ type: 'text', text: `The noise carries. More are on their way: ${countNames(theirs)}.` });
    this.begun = true;
    this.bqSetup(o); // a level-90 guardian's own rules, and what the game before the fight left (rpg/bossrules.js)
  }
  // Effects of the starting positions: rain and water soak, ambushers begin hidden, and a side that struck
  // before the other knew it was there gets a full round before anyone on the other side moves. Those it caught
  // are off guard until their own first turn: every blow against them lands like a sneak attack, and they can
  // barely dodge (u.alert: one who had already half-noticed you is not caught).
  opening() {
    if (this.surprise) {
      for (const u of this.units) u.ct = u.side === this.surprise ? 100 + this.speedOf(u) / 100 : 0; // one free round, fastest first
      for (const u of this.units) if (u.side === this.surprise) this.emit({ type: 'callout', uid: u.uid, label: 'Surprise!' });
      for (const u of this.units) if (u.side !== this.surprise && u.side !== 'neutral' && !u.alert) {
        u.statuses.push({ id: 'offguard', turns: 99 });
        this.emit({ type: 'status', uid: u.uid, status: 'offguard', text: `${u.name} is caught off guard.` });
      }
    }
    for (const u of this.units) {
      if ((this.rain || this.grid.water[this.idx(u.x, u.z)]) && !u.flying) this.soak(u, true);
      // Ambush: hidden unless a foe starts within two squares; with two copies or more, hidden all the same
      const close = this.units.some((v) => v.alive && this.hostile(u, v) && cheb(u.x, u.z, v.x, v.z) <= 2);
      if (u.traits.has('ambush') && (!close || traitN(u, 'ambush') >= 2)) {
        u.statuses.push({ id: 'hidden', turns: 2 });
        this.emit({ type: 'status', uid: u.uid, status: 'hidden', text: close ? `${u.name} melts into the fight unseen, right under the enemy's nose. (Ambush ×${traitN(u, 'ambush')})` : `${u.name} starts the fight unseen. (Ambush)` });
      }
    }
    this.uqOpening(); // the race passives that work from the first moment (rpg/racial.js)
    this.tkOpening(); // Trap Trick's deck, shuffled and dealt (rpg/trickery.js)
    for (const u of this.units) this.arJoin(u); // quick off the mark (rpg/arts.js)
  }
  // ---------------------------------------------------------------- the war: lines, morale, routs
  // A battle of the war is fought between two lines of soldiers (u.line) under their banners (u.standard), with
  // the party in among them. w.dir points from your side of the field toward theirs (grid cells): each side came
  // from its own edge and runs back to it. Every soldier lost shakes the rest; a banner falling shakes them badly.
  // When a side's morale is gone its line breaks: every soldier of it still standing routs, running for its own
  // edge and leaving the field, and the enemy's reinforcements on their way turn back. w.hold: the party only has
  // to hold out that long (charge clock ticks; one turn of an ordinary soldier is about 10). w.escape: there is no
  // fight to win (the rout at Katze): your side's soldiers start routing, and get off the field by your own edge,
  // as fast as they can only if one of the party is beside them to lead them; the party leaves the same way.
  warSetup(w) {
    const W = { ...w, morale: { ally: 100, enemy: 100 }, line0: { ally: 0, enemy: 0 }, broken: { ally: false, enemy: false }, wavered: {}, saved: 0, lost: 0, killed: 0 };
    for (const u of [...this.units, ...this.coming]) if (u.line && W.line0[u.side] != null) W.line0[u.side]++;
    const d = W.dir || { x: 1, z: 0 };
    W.axis = Math.abs(d.x) >= Math.abs(d.z) ? 'x' : 'z';
    W.sign = Math.sign(W.axis === 'x' ? d.x : d.z) || 1;
    if (W.escape) for (const u of this.units) if (u.side === 'ally' && u.line) u.statuses.push({ id: 'rout', turns: 999 });
    return W;
  }
  // How many cells (x,z) is from the edge side's soldiers came from (0: on it).
  edgeDist(side, x, z) {
    const W = this.war, max = (W.axis === 'x' ? this.grid.w : this.grid.h) - 1, v = W.axis === 'x' ? x : z;
    const allyEdge = W.sign > 0 ? 0 : max, edge = side === 'ally' ? allyEdge : max - allyEdge;
    return Math.abs(v - edge);
  }
  // the cells of your own edge (where the party leaves the field in an escape)
  exitCells() {
    if (!this.war) return [];
    const out = [];
    for (let z = 0; z < this.grid.h; z++) for (let x = 0; x < this.grid.w; x++) if (!this.edgeDist('ally', x, z) && !this.grid.blocked[this.idx(x, z)]) out.push([x, z]);
    return out;
  }
  // rounds left to hold, counted in an ordinary soldier's turns
  holdLeft() { return this.war?.hold ? Math.max(0, Math.ceil((this.war.hold - this.clock) / 10)) : 0; }
  // A piece of an armour set on something beaten (rpg/sets.js setDrop): one a battle at most.
  setLoot(t) {
    if (!OVERHAUL || this.setFound || t.summoner) return;
    const id = setDrop(this.rng, MONSTERS[t.mid], t.lvl, this.units.filter((u) => u.side === 'ally' && u.kind === 'char' && u.ref?.classes).map((u) => u.ref));
    if (id) { this.setFound = true; this.itemLoot.push([id, 1]); }
  }
  warLoss(t) {
    const W = this.war;
    if (t.side === 'enemy') W.killed++;
    if (t.side === 'ally' && t.line) W.lost++;
    if (t.standard) this.emit({ type: 'callout', uid: t.uid, label: 'Banner down!', text: `${t.side === 'enemy' ? 'The enemy\'s' : 'Your side\'s'} banner falls!` });
    // their commander (u.head): with him gone nobody is giving orders, and the whole line breaks at once
    if (t.head && !W.escape && !W.broken[t.side]) {
      this.emit({ type: 'callout', uid: t.uid, label: 'Commander down!', text: `${t.name} is cut down. Nobody is giving orders any more.` });
      this.rout(t.side);
      return;
    }
    if (t.line || t.standard) this.moraleHit(t.side, (t.standard ? 40 : 0) + (t.line ? 100 / Math.max(2, W.line0[t.side] * 0.65) : 0));
  }
  moraleHit(side, amount) {
    const W = this.war;
    if (!W || W.escape || W.broken[side] || W.morale[side] == null) return;
    W.morale[side] = Math.max(0, W.morale[side] - amount);
    if (W.morale[side] <= 0) { this.rout(side); return; }
    if (W.morale[side] < 40 && !W.wavered[side]) {
      W.wavered[side] = true;
      this.emit({ type: 'text', text: side === 'enemy' ? 'The enemy line wavers.' : 'Your line wavers. Men are looking over their shoulders.' });
    }
  }
  rout(side) {
    const W = this.war;
    W.broken[side] = true; W.morale[side] = 0;
    for (const u of this.units) if (u.alive && u.side === side && u.line && !this.has(u, 'rout')) u.statuses.push({ id: 'rout', turns: 999 });
    const back = side === 'enemy' && this.coming.some((u) => u.side === 'enemy');
    if (back) this.coming = this.coming.filter((u) => u.side !== 'enemy');
    this.emit({ type: 'rout', side, text: side === 'enemy' ? `The enemy line breaks! They throw down their weapons and run.${back ? ' The men coming up behind them turn back.' : ''}` : 'Your line breaks! The soldiers around you throw down their weapons and run.' });
  }
  // A unit steps off the field by its own edge: a routing soldier gone, or one of yours out of the rout.
  leave(u) {
    u.alive = false; u.left = true; this.fled.push(u);
    if (u.side === 'ally' && u.line) this.war.saved++;
    this.emit({ type: 'flee', uid: u.uid, run: true, text: this.war.escape && u.side === 'ally' ? `${u.name} gets clear of the field.` : `${u.name} runs from the field.` });
    if (this.cur === u) this.cur = null;
    this.checkEnd();
  }

  // A unit onto the field. One called up once the fight is on (a summons, the risen dead) gets a name counted from
  // the battle's own tally, not a random one, so every game playing the same fight (a co-op battle: game/coopbattle.js)
  // knows it by the same name; it answers to whoever its summoner answers to.
  add(u) {
    if (this.begun && u.summoner) {
      u.uid = `${u.uid.replace(/_[a-z0-9]{1,6}$/, '')}_b${(this.addSeq = (this.addSeq || 0) + 1)}`;
      this.likeCaller(u, this.units.find((v) => v.uid === u.summoner));
    }
    this.units.push(u);
    return u;
  }
  // u was called up by s: whose it is, and what a foe calls up is as hard as the world's difficulty made the foe
  // (rpg/difficulty.js toughen)
  likeCaller(u, s) {
    if (s?.owner) u.owner = s.owner;
    if (!s?.foeTough || u.foeTough || u.side !== s.side) return;
    u.foeTough = true;
    if (s.foeHpK) { u.maxHp = Math.max(1, Math.round(u.maxHp * s.foeHpK)); u.hp = Math.max(1, Math.round(u.hp * s.foeHpK)); u.foeHpK = s.foeHpK; }
    if (s.foeK) u.foeK = s.foeK;
    if (s.easyAI) u.easyAI = true;
  }
  idx(x, z) { return z * this.grid.w + x; }
  inside(x, z) { return x >= 0 && z >= 0 && x < this.grid.w && z < this.grid.h; }
  h(x, z) { return this.grid.height[this.idx(x, z)]; }
  free(x, z, ignore) {
    if (!this.inside(x, z) || this.grid.blocked[this.idx(x, z)]) return false;
    return !this.units.some((u) => u.alive && u !== ignore && u.x === x && u.z === z);
  }
  // the one standing at (x,z): a beast, not the rider on its back (Mount, rpg/racial.js)
  unitAt(x, z) { return this.units.find((u) => u.alive && u.x === x && u.z === z && !u.mount) || this.units.find((u) => u.alive && u.x === x && u.z === z) || null; }
  alive(side) { return this.units.filter((u) => u.alive && (!side || u.side === side)); }
  // not one swallowed or inside another (rpg/racial.js), nor a guardian's bell, keg or crown-prop (rpg/bossrules.js)
  // unless it is one worth going for (a beacon, a scarecrow, a bell that has just chimed, a decoy that looks like the boss)
  foesOf(u) { return this.units.filter((v) => v.alive && !v.stowed && this.hostile(u, v) && (!v.prop || v.aiTarget)); }
  isBad(id) { return BAD.has(id); }
  hostile(a, b) {
    if (a === b) return this.mirror === a; // only while its own attack comes back on it (rpg/trickery.js tkReflect)
    // charmed (Charm Person, Enthrall, a succubus's gaze...): until the charm runs out or a blow wakes it, it turns on
    // its own side and leaves everyone else be. Only its own view changes: its friends still take it for one of theirs.
    // (Free strikes and overwatch need it both ways: a charmed one walks past those who charmed it unharmed.)
    // possessed (a ghost's Possession, rpg/racial.js): the same, for its one turn
    if (a !== b && a.statuses.length && a.statuses.some((s) => s.id === 'charm' || s.id === 'possessed')) return a.side === b.side;
    if (a.side === b.side) return false;
    if (a.side === 'neutral') return b.side === 'enemy';
    if (b.side === 'neutral') return a.side === 'enemy';
    return true;
  }

  // Initial placement. pl.anchor is the player's cell, pl.dir points toward the enemy; a unit with a
  // hint {x,z} (grid cells) starts at the free cell nearest to where it actually stood. Only cells the
  // player can reach are used (see connectGrid), so nobody starts on the far side of a wall.
  place(pl = {}) {
    const g = this.grid;
    const used = new Set();
    const put = (u, zone) => {
      let best = null, bd = 1e9;
      for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) {
        if (used.has(x + ',' + z) || g.blocked[this.idx(x, z)] || (g.water[this.idx(x, z)] && !u.flying)) continue;
        const d = zone(x, z) + this.rng.float() * 0.3;
        if (d < bd) { bd = d; best = [x, z]; }
      }
      if (!best) return false;
      u.x = best[0]; u.z = best[1]; used.add(best.join(','));
      return true;
    };
    const A = pl.anchor || { x: Math.floor(g.w / 2), z: 2 };
    const dir = pl.dir || { x: 0, z: 1 };
    const dl = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / dl, dz = dir.z / dl;
    const F = { x: clamp(Math.round(A.x + dx * 5), 1, g.w - 2), z: clamp(Math.round(A.z + dz * 5), 1, g.h - 2) };
    const dist = (x, z, p) => Math.hypot(x - p.x, z - p.z);
    const sides = { ally: [], enemy: [], neutral: [] };
    for (const u of this.units) sides[u.side].push(u);
    const placed = new Set();
    sides.ally.forEach((u, i) => { if (put(u, (x, z) => (u.hint ? dist(x, z, u.hint) * 3 : dist(x, z, A) * (i ? 1 : 4)) + (i ? Math.max(0, 3 - dist(x, z, F)) * 2 : 0))) placed.add(u); });
    sides.enemy.forEach((u) => { if (put(u, (x, z) => (u.hint ? dist(x, z, u.hint) * 3 : dist(x, z, F) * 2) + Math.max(0, 2.5 - dist(x, z, A)) * 4)) placed.add(u); });
    sides.neutral.forEach((u) => { if (put(u, (x, z) => (u.hint ? dist(x, z, u.hint) * 2 : dist(x, z, { x: (A.x + F.x) / 2, z: (A.z + F.z) / 2 }) + this.rng.float() * 4))) placed.add(u); });
    // anyone who cannot fit into the reachable space stays out of this fight
    this.units = this.units.filter((u) => placed.has(u));
    // Standoff (Ranger and Gunner with a ranged weapon in hand): start at least that many cells from every foe,
    // stepping back as little as will do it, on ground this fight can reach; where there is no such room (a small
    // room, a crowd), as far from them as there is. With others on your side to hold the front you hang further
    // back: a cell more with one or two of them, two with three or more.
    for (const u of this.units) {
      if (!u.s?.standoff) continue;
      const mates = this.units.filter((v) => v !== u && v.side === u.side).length;
      const want = u.s.standoff + (mates >= 3 ? 2 : mates >= 1 ? 1 : 0);
      const foes = this.units.filter((v) => this.hostile(u, v));
      if (!foes.length) continue;
      const near = (x, z) => foes.reduce((m, f) => Math.min(m, cheb(x, z, f.x, f.z)), 1e9);
      if (near(u.x, u.z) >= want) continue;
      let best = null, bc = 1e9;
      for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) {
        const here = x === u.x && z === u.z;
        if (!here && (used.has(x + ',' + z) || g.blocked[this.idx(x, z)] || (g.water[this.idx(x, z)] && !u.flying))) continue;
        const c = Math.max(0, want - near(x, z)) * 10 + Math.hypot(x - u.x, z - u.z) + this.rng.float() * 0.1;
        if (c < bc) { bc = c; best = [x, z]; }
      }
      if (!best || (best[0] === u.x && best[1] === u.z)) continue;
      used.delete(u.x + ',' + u.z);
      u.x = best[0]; u.z = best[1]; used.add(best.join(','));
    }
    for (const u of this.units) {
      const t = this.units.filter((v) => this.hostile(u, v)).sort((a, b) => cheb(u.x, u.z, a.x, a.z) - cheb(u.x, u.z, b.x, b.z))[0];
      if (t) { u.fx = Math.sign(t.x - u.x); u.fz = Math.sign(t.z - u.z); if (!u.fx && !u.fz) u.fz = 1; } else { u.fx = 0; u.fz = u.side === 'enemy' ? -1 : 1; }
    }
  }

  // ---------------------------------------------------------------- turn order (charge time)
  speedOf(u) {
    let s = u.s.speed;
    if (this.has(u, 'haste')) s *= 1.5;
    if (this.slowed(u)) s *= 0.6;
    return Math.max(3, s);
  }
  // who is ready for a turn now, first in line first: a prop never takes a turn; an automaton's extra turn
  // (Overclocked Core, rpg/racial.js) comes before anyone's
  readyNow(but = []) { return this.alive().filter((u) => u.ct >= 100 && !u.prop && !but.includes(u.uid)).sort((a, b) => (b.ocNow ? 1 : 0) - (a.ocNow ? 1 : 0) || b.ct - a.ct); }
  next() {
    if (this.state !== 'active') return null;
    while (this.clash) { this.clashAnswer(null); if (this.state !== 'active') return null; } // (nobody was there to be asked: judged for them)
    // turns taken together (a fight between players' games: openTogether) still open: the first of them
    if (this.open?.length) {
      const left = this.openUnits();
      this.open = left.map((u) => u.uid);
      if (left.length) { this.cur = left[0]; return left[0]; }
    }
    for (let guard = 0; guard < 2000; guard++) {
      // (won or lost at the start of a turn: the last of them bled out, or fell to what its own spell provoked)
      if (this.state !== 'active') { this.cur = null; return null; }
      const ready = this.readyNow();
      if (ready.length) {
        const u = ready[0];
        u.ct -= 100; u.ocNow = false;
        this.cur = u; u.moved = false; u.acted = false; this.turn++;
        this.countRound(u);
        this.startTurn(u);
        if (!u.alive || this.state !== 'active') { this.cur = null; continue; }
        if (this.skipTurn) { this.skipTurn = false; this.endTurn(u, true); continue; }
        if (this.shared) this.openTogether(u);
        return u;
      }
      this.clock++;
      if (this.war?.hold && this.clock >= this.war.hold) {
        this.war.held = true; this.state = 'victory';
        this.emit({ type: 'end', text: this.war.holdText || 'Horns sound across the field: the enemy is pulling back. The line held.' });
        return null;
      }
      if (this.coming.length && this.coming[0].at <= this.clock) this.arrive();
      for (const u of this.alive()) u.ct += this.speedOf(u);
      this.uqBones(); // a skeleton's bones, gathering themselves (Reassemble)
    }
    return null;
  }
  // The round, shown on the battle screen (a long fight offers to skip to its end, game/battleview.js). A round ends
  // once everyone on the field has had a turn in it; one quick enough to come round again first (hasted, a fast
  // beast) takes that turn in the same round. The uids that have had theirs are a plain list, so a co-op battle
  // packs it like the rest (game/coopbattle.js pack).
  // Turns taken together (a fight shared between players' games, game/coopbattle.js): when the turns next in line
  // after u's are other players' own (one each, on u's side, theirs to command), they all begin now, at once, and
  // each player gives the orders for their own as they like. The orders are still played one at a time, in the one
  // order the fight's owner puts them in, on every game alike; u stays the current turn until an order for another
  // comes (applyOrder makes the turn an order is for the current one while it is played).
  openTogether(u) {
    const theirs = (v) => v.controlled && v.owner && v.side === u.side && !this.charmed(v);
    if (!theirs(u)) return;
    const owners = new Set([u.owner]), open = [u.uid];
    for (let guard = 0; guard < 16; guard++) {
      const v = this.readyNow(open)[0];
      if (!v || !theirs(v) || owners.has(v.owner)) break;
      v.ct -= 100; v.ocNow = false;
      v.moved = false; v.acted = false; this.turn++;
      this.countRound(v);
      this.cur = v;
      this.startTurn(v);
      if (this.state !== 'active') { this.cur = u.alive ? u : null; return; }
      if (v.alive && this.skipTurn) { this.skipTurn = false; this.endTurn(v, true); }
      else if (v.alive) { owners.add(v.owner); open.push(v.uid); }
      this.cur = u;
    }
    if (open.length < 2) return;
    this.open = open;
    this.emit({ type: 'together', uids: [...open], text: `${open.map((id) => this.units.find((w) => w.uid === id).name).join(' and ')} act at the same time.` });
  }
  // the turns open together now (openTogether), those still standing
  openUnits() { return (this.open || []).map((id) => this.units.find((u) => u.uid === id)).filter((u) => u?.alive); }
  isOpen(u) { return !!u && (u === this.cur || !!this.open?.includes(u.uid)); }
  // What the battle AI weighs once a turn is weighed once for each of the turns open together (openTogether).
  get turnKey() { return this.open?.length ? this.turn + ':' + (this.cur?.uid || '') : this.turn; }
  // What everyone's damage is multiplied by in this round (RAMP)
  get ramp() { return rampAt(this.round); }
  countRound(u) {
    const seen = (this.roundIn ||= []);
    if (!this.round) this.round = 1;
    else if (seen.includes(u.uid) && this.alive().every((v) => v.prop || seen.includes(v.uid))) {
      const was = this.ramp;
      this.round++; seen.length = 0;
      if (this.ramp > was) this.emit({ type: 'ramp', pct: Math.round((this.ramp - 1) * 100), text: `Round ${this.round}, and still no end to it: everyone's damage is now +${Math.round((this.ramp - 1) * 100)}%.` });
    }
    if (!seen.includes(u.uid)) seen.push(u.uid);
    for (const v of this.units) if (v.inf) this.infSync(v); // Gojo's Infinity: back on, once the rounds it is off for are over (rpg/infinity.js)
  }
  // Those on their way step onto the field at the free cell nearest where they come from, and wait for their
  // first turn like everyone else (they arrive with an empty charge, having run). If the field is cleared before
  // they get there they arrive at once: they were coming anyway. With no room left, they hang back.
  arrive(all = false) {
    const g = this.grid;
    while (this.coming.length && (all || this.coming[0].at <= this.clock)) {
      const u = this.coming.shift();
      const h = u.hint || { x: g.w / 2, z: g.h };
      let best = null, bd = 1e9;
      for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) {
        if (!this.free(x, z) || (g.water[this.idx(x, z)] && !u.flying)) continue;
        const d = Math.hypot(x - h.x, z - h.z);
        if (d < bd) { bd = d; best = [x, z]; }
      }
      if (!best) continue;
      u.x = best[0]; u.z = best[1]; u.ct = 0;
      const t = this.foesOf(u).sort((a, b) => cheb(u.x, u.z, a.x, a.z) - cheb(u.x, u.z, b.x, b.z))[0];
      if (t) { u.fx = Math.sign(t.x - u.x); u.fz = Math.sign(t.z - u.z); if (!u.fx && !u.fz) u.fz = 1; }
      this.add(u);
      const frame=MK.deploy(this,u,makeNeutral);
      if(frame&&!frame.occupied)this.emit({type:'arrive',uid:frame.uid,unit:frame,from:{x:frame.x,z:frame.z}});
      if (u.waveText) this.emit({ type: 'wave', side: u.side, text: u.waveText }); // the first of a battle's reinforcements (rpg/war.js)
      if ((this.rain || g.water[this.idx(u.x, u.z)]) && !u.flying) this.soak(u, true);
      const verb = u.tags?.includes('undead') ? 'lurches out of the dark, drawn by the living' : u.tags?.includes('beast') ? 'comes bounding in to the sound of the fight' : 'comes running to join the fight';
      this.emit({ type: 'arrive', uid: u.uid, unit: u, from: { x: h.x, z: h.z }, text: `${u.name} ${verb}!` });
      if (frame?.occupied) MK.tellInside(this, u);
      this.catArrives(u); // her black cat comes with her (rpg/trickery.js)
      this.generalStands(u); // and Mahoraga with Sukuna
    }
  }
  preview(n = 8) {
    const sim = this.alive().filter((u) => !u.prop).map((u) => ({ u, ct: u.ct }));
    const out = [];
    if (this.cur && this.cur.alive) out.push(this.cur);
    for (const u of this.openUnits()) if (!out.includes(u)) out.push(u);
    for (let g = 0; g < 500 && out.length < n; g++) {
      const ready = sim.filter((s) => s.ct >= 100).sort((a, b) => b.ct - a.ct);
      if (ready.length) { ready[0].ct -= 100; out.push(ready[0].u); continue; }
      for (const s of sim) s.ct += this.speedOf(s.u);
    }
    return out;
  }

  // Every event carries what everyone's vitals and statuses were at that moment, so the battle view can show the
  // bars changing as each hit lands rather than as soon as the rules have worked the whole action out.
  // Events caused by one attack roll (its miss, block, absorb, damage, death...) also carry that blow's number and
  // whose blow it was, so the view plays one swing, shot or missile per blow and shows its results as it lands.
  emit(e) { if (this.blow && e.blow == null) { e.blow = this.blow.id; e.bsrc = this.blow.src; } e.snap = this.snap(); this.events.push(e); if (e.text) this.log.push(e.text); }
  snap() {
    const o = {};
    for (const u of this.units) o[u.uid] = { hp: u.hp, maxHp: u.maxHp, mp: u.mp, maxMp: u.maxMp, sp: u.sp, maxSp: u.maxSp, fury: u.fury, combo: u.combo ? { n: u.combo.n } : null, casting: u.casting ? { id: u.casting.id, need: u.casting.need, took: u.casting.took } : null, alive: u.alive, statuses: u.statuses.map((s) => (s.card ? { id: s.id, turns: s.turns, card: s.card } : { id: s.id, turns: s.turns })) };
    return o;
  }
  has(u, id) { return !!this.stat(u,id); }
  stat(u, id) { return u.statuses.find((s) => s.id === id) || (u.insideFrame ? MK.hull(this,u).statuses.find(s=>s.id===id) : undefined); }
  undispelled(st) { return BAD.has(st.id) || st.id === 'deathclock' || st.id === 'infdown' || st.id === 'inflock' || st.id === 'infall' || (st.id === 'dragon' && st.turns > 20); } // what a dispel leaves be (a True Dragon is no spell)
  unstat(u, id) { u.statuses = u.statuses.filter((s) => s.id !== id); }
  disabled(u) { return u.statuses.some((s) => DISABLING.has(s.id)); }
  charmed(u) { return u.statuses.some((s) => s.id === 'charm'); }
  addFury(u, n) { if (u.traits.has('fury') && u.alive) u.fury = Math.min(100 * traitN(u, 'fury'), (u.fury || 0) + n); }

  // ---------------------------------------------------------------- terrain effects and elements
  soak(u, quiet) {
    if (u.flying || u.tags.includes('construct') || !u.alive) return;
    const w = this.stat(u, 'wet');
    if (w) { w.turns = Math.max(w.turns, 3); return; }
    u.statuses.push({ id: 'wet', turns: 3 });
    if (!quiet) this.emit({ type: 'status', uid: u.uid, status: 'wet', text: `${u.name} is soaked.` });
  }
  groundAt(x, z) { return this.ground.get(x + ',' + z) || null; }
  addGround(cells, type, turns, src) {
    const n = Math.max(2, this.alive().length);
    let any = false;
    for (const [x, z] of cells) {
      if (!this.inside(x, z) || this.grid.blocked[this.idx(x, z)]) continue;
      if (type === 'fire' && this.grid.water[this.idx(x, z)]) continue;
      const old = this.groundAt(x, z);
      if (type === 'brambles' && old?.type === 'fire') continue;
      this.ground.set(x + ',' + z, { type, x, z, until: this.turn + turns * n, src: src?.uid, side: src?.side, lvl: src?.lvl || 1 });
      any = true;
    }
    if (any) this.emit({ type: 'ground' });
  }
  tickGround() {
    let ch = false;
    for (const [k, g] of this.ground) if (this.turn >= g.until) { if (g.card) this.tkLost(g); this.ground.delete(k); ch = true; } // a card face down goes back to her (rpg/trickery.js)
    if (ch) this.emit({ type: 'ground' });
  }
  // Fire touching brambles: the whole connected thicket goes up.
  ignite(x, z, src) {
    const q = [[x, z]], seen = new Set();
    const burnt = [];
    while (q.length) {
      const [cx, cz] = q.pop(), k = cx + ',' + cz;
      if (seen.has(k)) continue;
      seen.add(k);
      if (this.groundAt(cx, cz)?.type !== 'brambles') continue;
      burnt.push([cx, cz]);
      for (const [dx, dz] of DIRS8) q.push([cx + dx, cz + dz]);
    }
    if (!burnt.length) return;
    this.emit({ type: 'react', react: 'ignite', x, z, text: 'The brambles go up in flames!' });
    this.addGround(burnt, 'fire', 2, src);
    for (const [bx, bz] of burnt) { const v = this.unitAt(bx, bz); if (v) this.hazard(v, this.groundAt(bx, bz)); }
  }
  // What the ground g would do to u in HP, as hazard() does it: more than 0 is harm, less than 0 good for it. entering:
  // stepping onto it (only fire and thorns act then); otherwise a turn begun standing on it. Resistances, wards,
  // Fortress and being soaked count; a fire-drinker is fed by the flames. How the pathing (reachable) walks round fire
  // and thorns, and how the battle AI (rpg/battleai.js posValue) weighs where it ends its move.
  groundHarm(u, g, entering) {
    if (!g || !u.alive) return 0;
    const k = (dt) => { const r = u.resist?.[dt]; let m = r == null ? 1 : r; if (m > 0 && this.has(u, 'ward_' + dt)) m *= 0.5; if (m > 0 && this.has(u, 'fortress')) m *= 0.5; return m; };
    if (g.type === 'fire') {
      const m = k('fire') * (this.has(u, 'wet') ? 0.6 : 1);
      return (4 + g.lvl * 0.6) * m + (m > 0 && !u.immune?.includes('burn') ? 3 * m : 0); // and half the time a burn: 3 a turn for 2 turns
    }
    if (g.type === 'brambles') return u.flying ? 0 : (2 + g.lvl * 0.35) * Math.max(0, k('pierce'));
    if (entering) return 0;
    if (g.type === 'wonder') return this.tkGroundHarm(u, g); // the Wonder Garden (rpg/trickery.js)
    const dark = u.tags.includes('undead') || u.tags.includes('demon'), mend = -(3 + u.maxHp * 0.06);
    if (g.type === 'holy') return dark ? (5 + g.lvl * 0.7) * Math.max(0, k('holy')) : u.side === g.side ? mend : 0;
    if (g.type === 'unholy') return dark ? (u.side === g.side ? mend : 0) : u.side !== g.side && !u.tags.includes('construct') ? (5 + g.lvl * 0.7) * Math.max(0, k('negative')) : 0;
    if (g.type === 'spirit' && u.side === g.side) {
      const bad = u.statuses.filter((s) => ['poison', 'fester', 'burn', 'bleed', 'fear', 'charm', 'slow', 'blind'].includes(s.id)).length;
      return -(bad * 4 + (u.maxMp > 0 && u.mp < u.maxMp ? 2 : 0));
    }
    return 0;
  }
  // The straight run of a charge from where u stands to the cell before (tx,tz), and what the ground along it does to u
  // (fire and thorns run through: the battle AI weighs a charge by it, as it weighs a walk by reachable's harm).
  chargePath(u, tx, tz) {
    const sx = Math.sign(tx - u.x), sz = Math.sign(tz - u.z);
    const path = [[u.x, u.z]];
    for (let x = u.x, z = u.z; cheb(x, z, tx, tz) > 1;) { x += sx; z += sz; path.push([x, z]); }
    return path;
  }
  pathHarm(u, path) { let h = 0; for (const [x, z] of path.slice(1)) { const g = this.groundAt(x, z); if (g) h += Math.max(0, this.groundHarm(u, g, true)); } return h; }
  // Whether the ground g will still be there when u's next turn begins (each of the others has had a turn by then).
  groundLasts(g) { return !!g && g.until > this.turn + this.alive().length; }
  // Damage or healing from the ground a unit enters or starts its turn on.
  hazard(u, g, entering) {
    if (!g || !u.alive) return;
    const src = this.units.find((v) => v.uid === g.src) || null;
    if (g.type === 'fire') {
      this.damage(u, Math.round(4 + g.lvl * 0.6), 'fire', src, { env: true, text: `${u.name} is caught in the flames.` });
      if (u.alive && this.rng.chance(0.5)) this.applyStatus(src || u, u, 'burn', 1, 2, 3);
    } else if (g.type === 'brambles' && !u.flying) {
      this.damage(u, Math.round(2 + g.lvl * 0.35), 'pierce', src, { env: true, text: `Thorns tear at ${u.name}.` });
    } else if (g.type === 'holy' && !entering) {
      if (u.tags.includes('undead') || u.tags.includes('demon')) this.damage(u, Math.round(5 + g.lvl * 0.7), 'holy', src, { env: true, text: `The sanctified ground burns ${u.name}.` });
      else if (u.side === g.side) this.heal(u, Math.round(3 + u.maxHp * 0.06), null);
    } else if (g.type === 'spirit' && !entering) {
      if (u.side !== g.side) return;
      const bad = ['poison', 'fester', 'burn', 'bleed', 'fear', 'charm', 'slow', 'blind'], had = u.statuses.filter((s) => bad.includes(s.id));
      if (had.length) { u.statuses = u.statuses.filter((s) => !bad.includes(s.id)); this.emit({ type: 'text', uid: u.uid, text: `The spirits draw ${had.map((s) => STATUS_NAMES[s.id]?.toLowerCase() || s.id).join(', ')} out of ${u.name}.` }); }
      if (u.maxMp > 0 && u.mp < u.maxMp) { const got = Math.min(u.maxMp - u.mp, Math.round(3 + u.maxMp * 0.05)); u.mp += got; this.emit({ type: 'text', uid: u.uid, text: `${u.name} draws ${got} MP from the circle.` }); }
    } else if (g.type === 'unholy' && !entering) {
      const dark = u.tags.includes('undead') || u.tags.includes('demon');
      if (dark && u.side === g.side) this.heal(u, Math.round(3 + u.maxHp * 0.06), null);
      else if (!dark && u.side !== g.side && !u.tags.includes('construct')) this.damage(u, Math.round(5 + g.lvl * 0.7), 'negative', src, { env: true, text: `The defiled ground withers ${u.name}.` });
    } else if (g.type === 'wonder' || g.type === 'trapcard') this.tkGround(u, g, entering); // Trap Trick's (rpg/trickery.js)
  }

  startTurn(u) {
    if(u.frameId) MK.upkeep(this,u);
    u.turnsTaken = (u.turnsTaken || 0) + 1; u.ran = 0; // (rpg/arts.js: momentum, a run-up)
    u.reacted = 0; u.warded = false; u.quickNow = false; u.extraMove = 0; u.drew = false; u.oppActs = 0; u.knSteady = false;
    u.statuses = u.statuses.filter((s) => s.id !== 'offguard'); // they have their wits about them now
    if (u.fury) u.fury = Math.max(0, u.fury - 12);
    this.tickGround();
    if (this.rain && !u.flying) this.soak(u, true);
    const gr = this.groundAt(u.x, u.z);
    if (gr) this.hazard(u, gr, false);
    if (!u.alive) return;
    this.taClockTick(u); // Ainz's clock over them (rpg/tombarts.js)
    // damage over time, regeneration. Festering (the owner's anti-heal ailment: a Festering weapon's blow, and the
    // like) stops regeneration of every kind while it lasts: the passive kind (a troll's, Nature's Bond, Troll Hide,
    // gear) and the Regenerating status of a heal over time (Regrowth, Blessed Rest, Mending Prayer, Bolster...). A
    // burn does not (the owner's rule): it only burns.
    const noRegen = (this.has(u, 'fester') || (this.hsDom && u.tags.includes('undead') && this.hsDomLive())) && (u.s.regen > 0 || this.has(u, 'regen')); // (nor do the undead in Purgatory: rpg/revenant.js)
    for (const s of [...u.statuses]) {
      if (s.id === 'poison' || s.id === 'burn' || s.id === 'bleed') {
        this.damage(u, Math.max(1, Math.round((s.value || 3) * (this.has(u, `res_${s.id}`) ? 0.5 : 1))), s.id === 'burn' ? 'fire' : s.id === 'poison' ? 'poison' : 'bleed', null, { dot: true });
      }
      if (s.id === 'regen' && !noRegen && u.alive) this.heal(u, Math.round(u.maxHp * (s.value || 0.05)), null, true);
      if (s.id === 'grace' && s.value > 0) this.heal(u, Math.round(s.value), null); // a Spiritualist's grace (rpg/worship.js)
    }
    // at least 1 HP, as MP regeneration gives at least 1 MP (1% of a level-1 vampire's 30 HP would round to nothing)
    const mends = this.art(u, 'genMend') && !(this.hsDom && u.tags.includes('undead') && this.hsDomLive()); // (Closes Up While You Look: festering or not)
    if (noRegen && !mends && u.alive && u.hp < u.maxHp) this.emit({ type: 'text', uid: u.uid, text: this.has(u, 'fester') ? `${u.name}'s wounds are festering: no regeneration this turn.` : `Nothing dead grows back in Purgatory: ${u.name} does not regenerate.` });
    if (u.alive && u.s.regen && (!noRegen || mends) && u.hp < u.maxHp) this.heal(u, Math.max(1, Math.round(u.maxHp * u.s.regen * (this.has(u, 'glutton') ? 2 : 1) / (mends && this.has(u, 'fester') ? FESTER_HEAL : 1))), null, true); // a troll's Glutton: twice over
    // MP regeneration (the casters' first passives, a Wellspring Ring, a Moonwell Amulet): a share of max MP each turn
    if (u.alive && u.s.mpRegen > 0 && u.maxMp > 0 && u.mp < u.maxMp) u.mp = Math.min(u.maxMp, u.mp + Math.max(1, Math.round(u.maxMp * u.s.mpRegen)));
    if (!u.alive) return;
    this.wingCut = null;
    if (!this.uqStartTurn(u) || !u.alive) return; // the race passives (rpg/racial.js): coils, acid, allure, a ghost inside
    this.arCircles(u); // circles drawn earlier that go off now (rpg/arts.js)
    if (!u.alive || this.state !== 'active') return;
    this.tkStartTurn(u); // out of the Wonder Garden, a hat fumbled, a card drawn (rpg/trickery.js)
    if (!u.alive || this.state !== 'active') return;
    if (this.jjDom) this.jjTurn(u);
    if (!u.alive || this.state !== "active") return;
    this.hsStartTurn(u); // up out of Purgatory, the Thirst, a demon that forgets its side (rpg/revenant.js)
    if (!u.alive || this.state !== 'active') return;
    // Cowardly (personality): badly hurt, they may lose their nerve
    if (u.s.panic && u.hp < u.maxHp * 0.3 && !u.immune.includes('fear') && !this.has(u, 'rage') && !this.has(u, 'fear') && this.rng.float() < 1 / 3) {
      if (this.applyStatus(u, u, 'fear', 1, 1)) this.emit({ type: 'callout', uid: u.uid, label: 'Panic', text: `${u.name} panics!` });
    }
    // a Spiritualist's choir sings on; a prayer or chant gathers, or lands (rpg/worship.js)
    this.choirTick(u);
    if (u.worship) this.worshipTick(u);
    if (!u.alive || this.state !== 'active') return;
    if (u.casting) { this.superTick(u); if (!u.alive || this.state !== 'active') return; } // super-tier magic goes off (rpg/supercast.js)
    if (this.bq) { this.bqStartTurn(u); if (!u.alive || this.state !== 'active') return; } // a guardian's rules (rpg/bossrules.js)
    if (this.kn) { this.knTurn(u); if (!u.alive || this.state !== 'active') return; } // what a turn brings some (rpg/knacks.js)
    if (u.inf) { this.infTurn(u); if (!u.alive || this.state !== 'active') return; } // what hung in the air, and who stands too near (rpg/infinity.js)
    // cooldowns
    for (const k in u.cds) if (u.cds[k] > 0) u.cds[k] = ABILITIES[k]?.cdRounds ? Math.max(0, ABILITIES[k].cd - (this.round - (u.cdFrom?.[k] ?? this.round))) : u.cds[k] - 1;
    // summoned creatures expire
    // (90 turns or more is the whole battle: it is not counted down, and it outlives whoever called it, unless it is bound to them)
    if (u.summonTurns && u.summonTurns < 90) { u.summonTurns--; if (u.summonTurns <= 0) { u.alive = false; this.emit({ type: 'vanish', uid: u.uid, text: `${u.name} fades away.` }); this.checkEnd(); return; } }
    // small SP regen each turn
    u.sp = u.s.endless ? u.maxSp : Math.min(u.maxSp, u.sp + Math.max(1, Math.round(u.maxSp * 0.06))); // the Gauntlets of Endurance: no fatigue
    // stunned, asleep or frozen: the turn is lost. Charmed (and nothing worse): it takes its turn against its own side,
    // run by the battle AI whoever it belongs to (rpg/battleai.js runAI)
    const dis = u.statuses.find((s) => DISABLING.has(s.id) && s.id !== 'charm');
    if (dis) { this.emit({ type: 'skip', uid: u.uid, text: `${u.name} is ${STATUS_NAMES[dis.id].toLowerCase()} and cannot act.` }); this.skipTurn = true; }
    else if (this.charmed(u) && !u.statuses.some((s) => s.turncoat)) this.emit({ type: 'callout', uid: u.uid, label: 'Charmed', text: `${u.name} is charmed and turns on ${u.side === 'ally' ? 'their own party' : 'its own side'}!` });
    // stances from the previous round end; one held longer (Heavy Fortress, Instant Counter: 2 turns) counts a turn off
    u.statuses = u.statuses.filter((s) => !STANCES.has(s.id) || --s.turns > 0);
  }
  endTurn(u, forced = false) {
    if (this.bq) this.bqEndTurn(u, forced);
    // an action Opportunist gave back and left unused is still a turn in which you acted: no guard, no early turn
    const acted = u.acted || u.oppActs > 0;
    if (!forced) this.knEnd(u);
    if (!forced && !acted && !u.moved) u.statuses.push({ id: 'defend', turns: 1 });
    // Drawn Blade: a samurai who made no melee blow this turn puts the blade back in its sheath
    if (u.traits.has('iaido') && u.alive && !u.drew && !this.has(u, 'sheathed')) {
      u.statuses.push({ id: 'sheathed', turns: 99 });
      this.emit({ type: 'status', uid: u.uid, status: 'sheathed', text: `${u.name} sheathes their blade.` });
    }
    if (!forced && !acted && u.traits.has('guardstance') && u.alive) {
      u.statuses.push({ id: 'guard', turns: 1, value: 0.5 * traitN(u, 'guardstance') });
      this.emit({ type: 'status', uid: u.uid, status: 'guard', text: `${u.name} raises their guard.` });
    }
    // a status put on a unit during its own turn starts counting from its next turn, so "3 turns" means three turns of benefit
    for (const s of u.statuses) if (!STANCES.has(s.id)) { if (s.fresh) s.fresh = false; else if (s.over == null) s.turns--; } // (over: counted in rounds, rpg/revenant.js)
    const due = u.statuses.find((s) => s.id === 'deathclock' && s.turns <= 0); // their time is up (below)
    u.statuses = u.statuses.filter((s) => s.turns > 0 || STANCES.has(s.id));
    u.ct += (u.moved ? 0 : 20) + (acted ? 0 : 20); // waiting brings your next turn sooner
    this.hsEndTurn(u); // what Eclipse Form burns, and its end (rpg/revenant.js)
    this.uqEndTurn(u, forced); // Mountain's Root, Overclocked Core, a possession's end (rpg/racial.js)
    if (this.open?.length) this.open = this.open.filter((id) => id !== u.uid); // (turns taken together: the rest go on)
    this.cur = null;
    if (due) this.taClockDue(u, due);
    if (this.war?.escape && u.alive && u.side === 'ally' && !this.edgeDist('ally', u.x, u.z)) this.leave(u); // off the field
    this.checkEnd();
  }

  canOverwatch(u) { return u.traits.has('overwatch') && u.s.ranged && !u.acted; }
  setOverwatch(u) {
    if (!this.canOverwatch(u)) return false;
    u.acted = true;
    u.statuses.push({ id: 'overwatch', turns: 1 });
    this.emit({ type: 'status', uid: u.uid, status: 'overwatch', text: `${u.name} takes aim and watches for movement. (Overwatch)` });
    return true;
  }
  canMove(u) { return !u.casting && !this.has(u, 'root') && !this.has(u, 'coiled') && !u.stowed && (!u.moved || u.extraMove > 0); }
  // Range of a weapon shot from (fx,fz) at (x,z): rangers on high ground reach further.
  shotRange(u, fx, fz, x, z) {
    return u.s.range + (u.traits.has('highground') ? Math.floor(Math.max(0, this.h(fx, fz) - this.h(x, z)) / 2) : 0);
  }

  // ---------------------------------------------------------------- movement
  // slowed: the Slow status, or a foe under Trap Trick's Wonderland (rpg/trickery.js), which nothing resists or removes
  slowed(u) { return this.has(u, 'slow') || this.tkDomSlowed(u); }
  moveRange(u) {
    if (this.has(u, 'root')) return 0;
    let m = u.s.move + (this.has(u, 'haste') ? 1 : 0) + (this.has(u, 'dragon') ? FORM.move : 0) - (this.slowed(u) ? 1 : 0) + (u.worship?.kind === 'chant' ? u.wor?.danceMove || 0 : 0);
    return Math.max(1, this.uqMove(u, m)); // wolf form, Blood Scent
  }
  // Every cell u can end its move on, each with the way there (prev), what it costs in move (cost) and what the ground
  // on the way does to u (harm: fire and thorns stepped into, the last cell's included; groundHarm). Of the ways to a
  // cell within u's move, the one that hurts least is kept, then the shortest: a unit walks round a burning cell or a
  // thicket when it has the move to, instead of straight through. (Every label of cost and harm not beaten on both is
  // kept while searching, so a longer, safer way to a cell never costs the cells beyond it.)
  reachable(u) {
    const out = new Map();
    const start = { x: u.x, z: u.z, cost: 0, harm: 0, prev: null };
    out.set(u.x + ',' + u.z, start);
    if (!this.canMove(u)) return out;
    if (this.tkBlinks(u)) return this.tkBlinkCells(u, out); // her own move in Wonderland: a step through the garden (rpg/trickery.js)
    const max = u.moved ? u.extraMove : this.moveRange(u);
    const wide = this.infWides(u); // (Gojo's Interval: rpg/infinity.js)
    const through = traitN(u, 'slippery') >= 2 || this.infGhost(u); // Slippery twice over: through the enemy's squares (never stopping on one)
    const sure = this.uqHas(u, 'bafolk'); // Sure-Footed: a cell higher up, twice as far down, no cost to climb
    const labels = new Map([[u.x + ',' + u.z, [start]]]);
    const q = [start];
    while (q.length) {
      q.sort((a, b) => a.cost - b.cost || a.harm - b.harm);
      const c = q.shift();
      if (c.dead) continue;
      for (const [dx, dz] of DIRS4) {
        const nx = c.x + dx, nz = c.z + dz;
        if (!this.inside(nx, nz) || this.grid.blocked[this.idx(nx, nz)]) continue;
        const occ = this.unitAt(nx, nz);
        if (occ && this.hostile(u, occ) && !through) continue;
        if (wide.length && this.infBarred(wide, nx, nz, c.x, c.z)) continue;
        if (!u.flying && this.groundAt(nx, nz)?.type === 'bones') continue; // Wall of Skeleton
        const dh = this.h(nx, nz) - this.h(c.x, c.z);
        if (!u.flying && (dh > (sure ? 3 : 2) || dh < (sure ? -8 : -4))) continue;
        let cost = c.cost + 1 + (!u.flying && !sure && dh === 2 ? 1 : 0) + (!u.flying && this.grid.water[this.idx(nx, nz)] && !RACES[u.race]?.swim ? 1 : 0)
          + (!u.flying && this.groundAt(nx, nz)?.type === 'brambles' ? 1 : 0) + (this.frostSlows(u, nx, nz) ? 1 : 0); // a frost giant's frozen wake
        if (cost > max) continue;
        const g = this.groundAt(nx, nz);
        const harm = c.harm + (g ? Math.max(0, this.groundHarm(u, g, true)) : 0);
        const k = nx + ',' + nz;
        const here = labels.get(k) || [];
        if (here.some((l) => l.cost <= cost && l.harm <= harm)) continue;
        for (const l of here) if (l.cost >= cost && l.harm >= harm) l.dead = true;
        const n = { x: nx, z: nz, cost, harm, prev: c };
        labels.set(k, [...here.filter((l) => !l.dead), n]);
        q.push(n);
        const best = out.get(k);
        if (!best || harm < best.harm - 1e-9 || (Math.abs(harm - best.harm) <= 1e-9 && cost < best.cost)) out.set(k, n);
      }
    }
    // cannot end on an occupied cell
    for (const [k, n] of out) { const occ = this.unitAt(n.x, n.z); if (occ && occ !== u && !MK.canBoard(u,occ)) out.delete(k); }
    return out;
  }
  move(u, x, z) {
    if (!this.canMove(u)) return false;
    const r = this.reachable(u).get(x + ',' + z);
    if (!r) return false;
    if (this.tkBlinks(u)) return this.tkBlink(u, x, z);
    const path = [];
    for (let n = r; n; n = n.prev) path.unshift([n.x, n.z]);
    if (u.moved) u.extraMove = 0;
    u.moved = true;
    this.walk(u, path);
    return true;
  }
  // Walk a path cell by cell. Enemies with Zone of Control strike at a unit that walks out of their reach,
  // units on Overwatch shoot at the first enemy that moves into range, and the ground can burn, cut or soak.
  walk(u, path) {
    this.walkOn(u, path);
    this.knStep(u, path[0]); // walked up beside someone (rpg/knacks.js)
  }
  walkOn(u, path) {
    this.tkStop = false;
    if (u === this.cur) u.ran = (u.ran || 0) + path.length - 1; // cells crossed this turn (a run-up, rpg/arts.js)
    this.uqWalkStart(u, path); // a run, a dwarf off its root, coils let go, a rider getting down (rpg/racial.js)
    let seg = [path[0]];
    const flush = () => { if (seg.length > 1) this.emit({ type: 'move', uid: u.uid, path: seg, rider: u.rider || undefined }); seg = [seg[seg.length - 1]]; };
    for (let i = 1; i < path.length; i++) {
      const [px, pz] = path[i - 1], [x, z] = path[i];
      u.fx = Math.sign(x - px); u.fz = Math.sign(z - pz);
      const ghost = u.inf && this.infGhost(u);
      if (ghost) { const v = this.unitAt(x, z); if (v && v !== u && this.hostile(u, v)) this.infWalked(u, v); }
      if (!u.traits.has('slippery') && !this.has(u, 'hidden') && !ghost) {
        const strikers = this.units.filter((h) => h.alive && h !== u && this.hostile(h, u) && this.hostile(u, h) && (h.reacted || 0) < traitN(h, 'zoc') && (!h.s.ranged || h.s.both) && !this.disabled(h)
          && cheb(h.x, h.z, px, pz) <= 1 && cheb(h.x, h.z, x, z) > 1 && Math.abs(this.h(h.x, h.z) - this.h(px, pz)) <= 2 && !this.feeds(h, u));
        if (strikers.length) {
          flush();
          for (const h of strikers) if (u.alive) this.freeStrike(h, u, 'zoc');
          if (!u.alive || this.state !== 'active') return this.checkEnd();
        }
      }
      seg.push([x, z]);
      if(u.frameId && i===path.length-1) MK.board(this,u,this.unitAt(x,z));
      u.x = x; u.z = z;
      if (u.rider) this.carry(u, x, z); // the one on its back comes too (Mount)
      const g = this.groundAt(x, z);
      const hurt = g && (g.type === 'fire' || (g.type === 'brambles' && !u.flying) || this.tkSprings(u, g)); // or a card face down (rpg/trickery.js)
      const soak = this.grid.water[this.idx(x, z)] && !u.flying && !this.has(u, 'wet');
      const watchers = this.has(u, 'hidden') || g?.type === 'smoke' ? [] : this.units.filter((w) => w.alive && this.hostile(w, u) && this.hostile(u, w) && this.has(w, 'overwatch') && !this.disabled(w)
        && cheb(w.x, w.z, x, z) <= this.shotRange(w, w.x, w.z, x, z) && cheb(w.x, w.z, x, z) >= (w.s.minRange || 0) && this.los(w.x, w.z, x, z) && !this.feeds(w, u));
      const wardens = this.has(u, 'hidden') ? [] : this.wardens(u, px, pz, x, z); // halberds (rpg/twohands.js)
      if (hurt || soak || watchers.length || wardens.length) {
        flush();
        if (soak) this.soak(u);
        if (hurt) this.hazard(u, g, true);
        if (this.tkStop) { this.tkStop = false; if (u.alive) this.uqWalkEnd(u, path.slice(0, i + 1)); return this.checkEnd(); } // a trap card springs: the walk ends there
        for (const w of watchers) if (u.alive) { this.unstat(w, 'overwatch'); this.freeStrike(w, u, 'overwatch'); }
        let held = false;
        for (const h of wardens) if (u.alive && h.alive) held = this.wardStrike(h, u) || held;
        if (!u.alive || this.state !== 'active') return this.checkEnd();
        if (held && i < path.length - 1) { this.uqWalkEnd(u, path.slice(0, i + 1)); return this.checkEnd(); } // brought up short
      }
    }
    flush();
    this.uqWalkEnd(u, path); // a frost giant's frozen wake
  }
  // Whether h's own blows would mend t instead of hurting it (a wraith's negative touch on a lich): then h holds back
  // from the blows it does not choose, free strikes, overwatch shots and counters.
  feeds(h, t) { const r = t.resist?.[h.s.dtype]; return r != null && r < 0; }
  // A reaction attack outside the attacker's turn (Zone of Control's free strike, an Overwatch shot). One that lands
  // carries the weapon's riders like any blow of it: added damage, Flame Blade, each on-hit status.
  freeStrike(h, u, kind) {
    if (kind === 'zoc') h.reacted = (h.reacted || 0) + 1;
    h.fx = Math.sign(u.x - h.x); h.fz = Math.sign(u.z - h.z);
    this.emit({ type: 'act', uid: h.uid, ability: 'attack', tx: u.x, tz: u.z, tuid: u.uid, anim: kind === 'overwatch' || isWeaponShot(h, ABILITIES.attack, 'attack', u) ? 'shoot' : 'attack', react: kind,
      text: kind === 'overwatch' ? `${h.name} fires at the movement! (Overwatch)` : `${h.name} strikes as ${u.name} breaks away! (Free strike)` });
    // an Overwatch shot at Trap Trick may come back off her umbrella (rpg/trickery.js tkReflect)
    if (this.tkReflects(h, u, ABILITIES.attack, 'attack')) { this.tkReflect(h, u, () => { if (this.strike(h, h, ABILITIES.attack, 'attack', {}) != null && h.alive) this.weaponRiders(h, h); }); return; }
    const landed = this.strike(h, u, ABILITIES.attack, 'attack', { scale: kind === 'zoc' && !this.has(h, 'guard') ? 0.75 : 1 });
    if (landed != null && h.alive && u.alive) { this.weaponRiders(h, u); this.tkAllyCard(h, u); }
  }
  // Knock t back n cells away from src. Walls and bodies stop it hard; ledges drop it.
  push(src, t, n) {
    if (!t.alive) return;
    if (this.bq && this.bqPush(src, t)) return; // the Heaven-Shaker's peak (rpg/bossrules.js)
    if (t.prop) { this.emit({ type: 'text', text: `${t.name} does not move.` }); return; }
    if (t.boss) { this.emit({ type: 'text', text: `${t.name} does not budge.` }); return; }
    if (this.infKeeps(src, t)) { this.emit({ type: 'text', text: `Nothing touches ${t.name} to push him. (Infinity)` }); return; }
    if (this.infFar(src, t)) return; // (where nothing gets to)
    if (src.s?.art && this.hostile(src, t)) this.knack(src, 'shove', { foe: t });
    if (this.uqHas(t, 'dwarf')) { this.emit({ type: 'text', text: `${t.name} does not move an inch. (Mountain's Root)` }); return; }
    if (t.s?.art?.genFirm) { this.emit({ type: 'text', text: `${t.name} does not move. (Taller Than the Gatehouse)` }); return; }
    if (t.knSteady) { this.emit({ type: 'text', text: `${t.name} stands firm.` }); return; } // (made steady: rpg/knacks.js)
    if (this.has(t, 'brolly')) { this.emit({ type: 'text', text: `${t.name} holds her ground under the umbrella.` }); return; } // Raincheck (data/items.js)
    if (t.mount) this.dismount(t); // knocked off the beast's back
    if (t.traits.has('brute')) n -= 1;
    if (n <= 0) { this.emit({ type: 'text', text: `${t.name} stands firm.` }); return; }
    let dx = Math.sign(t.x - src.x), dz = Math.sign(t.z - src.z);
    if (!dx && !dz) { dx = src.fx; dz = src.fz; }
    const path = [[t.x, t.z]];
    let x = t.x, z = t.z, slam = null, fell = 0;
    for (let i = 0; i < n; i++) {
      const nx = x + dx, nz = z + dz;
      if (!this.inside(nx, nz) || this.grid.blocked[this.idx(nx, nz)]) { slam = { left: n - i }; break; }
      const occ = this.unitAt(nx, nz);
      if (occ) { slam = { unit: occ, left: n - i }; break; }
      const dh = this.h(nx, nz) - this.h(x, z);
      if (dh > 1 && !t.flying) { slam = { left: n - i }; break; }
      if (dh < 0 && !t.flying) fell += -dh;
      x = nx; z = nz; path.push([x, z]);
    }
    if (path.length > 1) { t.x = x; t.z = z; this.emit({ type: 'push', uid: t.uid, path, text: `${t.name} is knocked back!` }); if (t.worship) this.worshipShaken(t, 'push'); const r = this.carry(t, x, z); if (r) this.emit({ type: 'push', uid: r.uid, path }); }
    if (fell >= 3 && t.alive && !this.uqHas(t, 'bafolk') && !this.tkBrolly(t)?.noFall) this.damage(t, Math.round((fell - 2) * 5 + t.maxHp * 0.03 * fell), 'blunt', src, { env: true, text: `${t.name} falls ${fell} blocks.` });
    if (slam && t.alive) {
      const dmg = Math.round(4 + src.lvl * 0.9 + slam.left * 3);
      this.emit({ type: 'react', react: 'slam', uid: t.uid, text: slam.unit ? `${t.name} crashes into ${slam.unit.name}!` : `${t.name} slams into the wall!` });
      this.damage(t, dmg, 'blunt', src, { env: true });
      if (slam.unit) this.damage(slam.unit, Math.round(dmg * 0.6), 'blunt', src, { env: true });
      if (t.alive && this.rng.chance(0.35)) this.applyStatus(src, t, 'stun', 1, 1);
    }
    if (t.alive && path.length > 1) {
      if (this.grid.water[this.idx(x, z)] && !t.flying) this.soak(t);
      const g = this.groundAt(x, z);
      if (g && (g.type === 'fire' || g.type === 'brambles' || this.tkSprings(t, g))) this.hazard(t, g, true);
    }
  }

  // ---------------------------------------------------------------- abilities
  ability(id) { return ABILITIES[id]; }
  abilityRange(u, ab) {
    const R = this.abilityReach(u, ab);
    return this.has(u, 'infroad') ? [Math.min(R[0], this.infHalf(R[1])), this.infHalf(R[1])] : R; // (Gojo's Runs Out of Road)
  }
  infHalf(n) { return n > 1 ? Math.max(1, Math.floor(n / 2)) : n; }
  abilityReach(u, ab) {
    if (ab.range === 'weapon') return [u.s.minRange || 0, u.s.range];
    if (ab.target === 'self' && !ab.range) return [0, 0];
    if (ab.worship === 'prayer' && u.wor?.far) return [0, (ab.range ?? 1) + u.wor.far]; // Far Prayer (rpg/worship.js)
    if (ab.school === 'song' && typeof ab.range === 'number' && u.traits?.has('carry')) return [0, ab.range + 1]; // a pipe or flute's Carrying Note
    if (longThrows(ab) && u.passives?.includes('long_throw')) return [0, ab.range + 2 + fartherBy(ab, u.s)]; // Trap Trick's Long Throw
    return [0, (ab.range ?? 1) + fartherBy(ab, u.s)]; // (reaches farther: data/reach.js)
  }
  canUse(u, id) {
    if(id==='frame_exit')return u.insideFrame?null:'On foot';
    if(MK.FIRE.has(id)&&!u.insideFrame)return 'On foot';
    const ab = ABILITIES[id];
    if (!ab) return 'Unknown';
    if (u.casting) return 'Casting'; // super-tier magic: nothing else until it goes off (rpg/supercast.js)
    if (u.acted) return 'Already acted';
    if (ab.worship) { const w = this.worshipWhy(u, ab, id); if (w) return w; } // a prayer or chant: its MP by how long it gathers
    else if ((ab.mp || 0) > u.mp) return 'Not enough MP';
    if ((ab.sp || 0) > u.sp) return 'Not enough SP';
    if (ab.cdAfter && (ab.hard ? this.has(u, 'infall') : this.tkDom?.uid === u.uid)) return `Up now: ready again ${ab.cd} rounds after it ends`; // (Wonderland: rpg/trickery.js; Infinite Distance: rpg/infinity.js)
    if (u.cds[id] > 0) return `Ready in ${u.cds[id]} ${ab.cdRounds ? 'round' : 'turn'}${ab.cdRounds && u.cds[id] === 1 ? '' : 's'}`;
    if (ab.uses && (u.uses[id] || 0) >= ab.uses) return ab.summon && this.units.some((v) => v.alive && v.summoner === u.uid && v.mid === ab.summon.id) ? 'Already on the field' : 'Already used';
    if (ab.superFamily && Object.keys(u.uses).some(k=>u.uses[k]>0 && ABILITIES[k]?.superFamily===ab.superFamily)) return 'Already used';
    if (ab.hpCost) { const w = this.arWhy(u, ab); if (w) return w; }
    if (ab.superTier && !this.taSuperLeft(u)) return 'No more super-tier magic today'; // a monster's four a battle (rpg/tombarts.js)
    if (ab.superTier && this.taSuperWait(u)) return `No super-tier magic for ${this.taSuperWait(u)} more round${this.taSuperWait(u) > 1 ? 's' : ''}`; // and never one straight after another
    if ((ab.blink || ab.teleportBehind) && this.has(u, 'dimlock')) return 'Space is locked';
    if (ab.needsInf && !this.has(u, 'infinity')) return 'Infinity is off'; // (rpg/infinity.js)
    if (ab.steal && !ab.power && this.noSteal) return 'Nothing can be stolen here'; // the Ranked Ladder (Mug still hits)
    if (ab.itemCharges && u.ref && chargesLeft(u.ref, ab.itemCharges) <= 0) return 'No charges left';
    if (ab.copies && !this.sideHolds(u, ab.copies)) return `Your side holds no ${ITEMS[ab.copies]?.name || ab.copies}`;
    if (this.has(u, 'silence') && isSpellAb(ab)) return 'Silenced';
    if (u.risen && id !== 'attack') return 'Risen: no spells or skills'; // True Immortality's price
    if (ab.superTier && u.kind === 'char' && totalLevel(u.ref) < 70) return 'Needs level 70';
    if (ab.xpCost && u.kind === 'char' && (u.ref.xp || 0) < xpCostOf(u.ref, ab)) return 'Not enough experience';
    if (ab.requires?.shield && !u.shield && !u.wingShield && !u.mimic?.any?.includes(id)) return 'Needs a shield';
    if ((ab.charge || ab.still) && u.moved) return 'Already moved';
    if (ab.charge && this.has(u, 'root')) return 'Rooted';
    if (u.noHands && ab.school === 'alchemy') return 'No hands to throw or pour a flask';
    if (u.noVoice && ab.school === 'song') return 'No voice to sing with';
    if (u.stowed) return 'Swallowed';
    if (this.has(u, 'wolfform') && isSpellAb(ab) && !ab.uq) return 'In wolf form: no spells'; // Moon-Change
    // what is in hand: a person's, or a monster in your service's (game.js monsterAlly), not a wild monster's
    const need = (u.kind === 'char' || u.handsCheck) && !u.mimic?.any?.includes(id) && this.gearNeeds(u, ab.requires); // (a borrowed shape's hands hold what it holds)
    if (need) return need;
    if (ab.hs || ab.form) { const w = this.hsWhy(u, ab); if (w) return w; } // Hellsing's own (rpg/revenant.js)
    if (ab.tk) { const w = this.tkWhy(u, ab); if (w) return w; } // her cards: the right one in hand (rpg/trickery.js)
    if (ab.target === 'corpse' && !this.corpses.length) return 'No corpses';
    if (ab.revive && !this.corpses.some((c) => this.fallenAt(u, c.x, c.z))) return 'No one has fallen';
    if (ab.kind === 'summon' && this.units.filter((v) => v.alive && v.summoner === u.uid).length >= 3) return 'Too many summons';
    return null;
  }
  // What a healing spell does to a creature. Life energy (the usual kind) heals the living and burns the undead;
  // negative energy (an undead caster's) mends the undead and withers the living, or leaves them be.
  // (tends: an undead healer's under the class tree, for friends living or dead: data/abilities.js. u: whose it is)
  healEffect(ab, t, u = null) {
    const undead = t.tags.includes('undead');
    if (ab.tends && !undead && !(u && this.hostile(u, t))) return t.tags.includes('construct') ? 'none' : 'heal';
    if (ab.energy === 'spirit') return t.tags.includes('construct') ? 'none' : 'heal'; // spirits mend the living and the dead
    if (ab.energy === 'none') return 'heal'; // no energy at all (Clean): it does the same for anyone
    if (ab.energy === 'negative') return undead || this.uqHas(t, 'dhampir') ? 'heal' : ab.harmLiving && !t.tags.includes('construct') ? 'harm' : 'none';
    return undead ? 'harm' : 'heal';
  }
  // Who an area heal around the caster touches: allies it can heal (a life-energy wave skips nobody friendly;
  // a negative wave mends the undead among them) and, for negative energy, the living enemies it withers.
  healArea(u, ab) {
    const near = this.units.filter((v) => v.alive && this.within(u, v, ab));
    if (ab.energy !== 'negative') return near.filter((v) => !this.hostile(u, v));
    return near.filter((v) => (this.hostile(u, v) ? this.healEffect(ab, v, u) === 'harm' : this.healEffect(ab, v, u) === 'heal'));
  }
  // A status strength given as 'matk1' / 'heal1' / 'tatk1' scales with the caster's Spell, Healing or Trick power.
  statusAmount(src, value) {
    if (typeof value !== 'string') return value;
    const m = value.match(/^(matk|heal|tatk|best)(\d+)/);
    return m ? Math.round(10 + (m[1] === 'best' ? this.arBest(src) : src.s[m[1]] || 0) * +m[2] * 1.5) : 0;
  }
  // Out of reach for the whole battle because of what is in hand or what you are: the wrong weapon, no shield, no
  // hands to throw a flask, no voice to sing. Gear does not change mid-fight, so the battle panel leaves these skills
  // out instead of showing them greyed (game/battleview.js skillList). The same checks as canUse makes.
  outOfReach(u, id) {
    const ab = ABILITIES[id];
    if (!ab) return null;
    if (ab.requires?.shield && !u.shield && !u.wingShield && !u.mimic?.any?.includes(id)) return 'Needs a shield';
    if (u.noHands && ab.school === 'alchemy') return 'No hands to throw or pour a flask';
    if (u.noVoice && ab.school === 'song') return 'No voice to sing with';
    return ((u.kind === 'char' || u.handsCheck) && !u.mimic?.any?.includes(id) && this.gearNeeds(u, ab.requires)) || null;
  }
  // What a technique needs in hand (people only: a monster's claws and jaws are always to hand).
  gearNeeds(u, R) {
    if (!R) return null;
    if (R.unarmed && u.unarmed) return null; // bare fists, wraps or knuckles
    if (R.weapon && suits(R.weapon, u.weaponKind)) return null;
    if (R.unarmed || R.weapon) return u.noHands && R.weapon ? `No hands to hold ${heldText(R.weapon)}` : `Needs: ${[R.unarmed && 'bare fists', ...asked(R.weapon || [])].filter(Boolean).join('/')}`;
    if (R.melee && u.s.ranged && !u.s.both) return 'Needs a melee weapon';
    if (R.edged && !u.claws && !(u.s.dtype === 'slash' || u.s.dtype === 'pierce')) return 'Needs a blade or point'; // claws and fangs serve
    return null;
  }
  // Cells the ability can be aimed at from (fx,fz).
  // free cells within 3 where a horn's troop can appear (data/canon_items.js)
  summonCells(u) {
    const out = [];
    for (let z = u.z - 3; z <= u.z + 3; z++) for (let x = u.x - 3; x <= u.x + 3; x++) if (this.inside(x, z) && this.free(x, z)) out.push([x, z]);
    return out;
  }
  // Does u's side hold this item: worn by someone on it, or in the party's pack (Ouroboros copies a World Item's power)?
  sideHolds(u, id) {
    if (this.bag(u)?.some((s) => rootOf(s.id) === id && s.n > 0) && (u.side === 'ally' || u.owner)) return true; // (tempered or worked, still the piece)
    return this.units.some((v) => v.alive && v.side === u.side && ((v.ref?.equip && Object.values(v.ref.equip).some((e) => rootOf(e) === id)) || v.carries?.includes(id)));
  }
  // want(x, z), if given, leaves out cells the asker has no use for before the dear checks (battleai.js bestPlan).
  targetCells(u, id, fx = u.x, fz = u.z, want = null) {
    const ab = ABILITIES[id];
    const [mn, mx] = this.abilityRange(u, ab);
    const out = [];
    if (ab.target === 'self') return [[fx, fz]];
    if (ab.charge) return this.chargeTargets(u, ab, fx, fz);
    if (ab.revive) return this.reviveCells(u, ab, fx, fz);
    if (ab.uqAct) { const c = this.uqTargets(u, id, ab, fx, fz); if (c) return c; } // a race power's own reach (rpg/racial.js)
    if (ab.hs) { const c = this.hsTargets(u, id, ab, fx, fz); if (c) return c; } // (rpg/revenant.js)
    if (ab.tk) { const c = this.tkTargets(u, id, ab, fx, fz); if (c) return c; } // a card play's own reach (rpg/trickery.js)
    const hg = u.traits.has('highground') && (isWeaponShot(u, ab, id) || reachesFar(ab));
    const ext = hg ? 4 : 0;
    // what is aimed at somebody is only looked for where somebody stands, in the order the cells are walked
    const R = mx + ext, near = (x, z) => cheb(fx, fz, x, z) <= R;
    const cells = [];
    if (ab.target === 'enemy' || ab.target === 'ally' || ab.target === 'any') {
      for (const v of this.units) if (v.alive && near(v.x, v.z) && !cells.some((c) => c[0] === v.x && c[1] === v.z)) cells.push([v.x, v.z]);
      cells.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    } else for (let z = fz - R; z <= fz + R; z++) for (let x = fx - R; x <= fx + R; x++) if (!want || want(x, z)) cells.push([x, z]);
    for (const [x, z] of cells) {
      if (!this.inside(x, z)) continue;
      const d = cheb(fx, fz, x, z);
      const lim = hg && !this.has(u, 'infroad') ? this.shotRange(u, fx, fz, x, z) - u.s.range + mx : mx;
      if (d > lim || d < mn) continue;
      const t = this.unitAt(x, z);
      if (ab.target === 'enemy' && d > 1 && this.groundAt(x, z)?.type === 'smoke') continue;
      if (ab.target === 'enemy' && !(t && t !== u && this.hostile(u, t))) continue;
      if (ab.target === 'ally' && !(t && !this.hostile(u, t))) continue;
      if (ab.target === 'any' && !t) continue;
      if (ab.target === 'corpse' && !this.corpses.some((c) => c.x === x && c.z === z && !this.unitAt(x, z))) continue;
      if ((ab.kind === 'summon' || ab.blink) && ab.target === 'cell' && !this.free(x, z)) continue;
      if (ab.target === 'enemy' && t && this.has(t, 'hidden') && d > 1 && !this.scents(u, t)) continue; // a beastman smells the wounded
      if (t && (ab.target === 'enemy' || ab.target === 'any') && this.uqBarred(u, t)) continue; // coiled round, or allured
      if (d > 1 && (ab.kind === 'ranged' || ab.kind === 'spell' || u.s.ranged) && !this.los(fx, fz, x, z)) continue;
      if (d === 1 && ab.kind === 'melee' && Math.abs(this.h(x, z) - this.h(fx, fz)) > 2 && !u.flying) continue;
      out.push([x, z]);
    }
    // Head Watch (a dullahan): ranged blows and spells are aimed from its head as well as from its body
    if (u.head && !this.fromHead && (ab.kind === 'ranged' || ab.kind === 'spell' || (u.s.ranged && (id === 'attack' || ab.range === 'weapon')))) {
      this.fromHead = true;
      try { for (const c of this.targetCells(u, id, u.head.x, u.head.z)) if (!out.some(([x, z]) => x === c[0] && z === c[1])) out.push(c); } finally { this.fromHead = false; }
    }
    return out;
  }
  // Charge: an enemy 2..range cells away in a straight or diagonal line with a clear run up.
  chargeTargets(u, ab, fx, fz) {
    const out = [], wide = this.infWides(u); // (nobody runs at Gojo through his Interval either)
    for (const t of this.units) {
      if (!t.alive || !this.hostile(u, t) || this.has(t, 'hidden')) continue;
      const dx = t.x - fx, dz = t.z - fz, d = cheb(fx, fz, t.x, t.z);
      if (d < 2 || d > ab.range || (dx && dz && Math.abs(dx) !== Math.abs(dz))) continue;
      const sx = Math.sign(dx), sz = Math.sign(dz);
      let ok = true, px = fx, pz = fz;
      for (let i = 1; i < d && ok; i++) {
        const x = fx + sx * i, z = fz + sz * i;
        const dh = this.h(x, z) - this.h(px, pz);
        if (!this.free(x, z, u) || (!u.flying && (dh > 1 || dh < -3)) || (wide.length && this.infBarred(wide, x, z, px, pz))) ok = false;
        px = x; pz = z;
      }
      if (ok && (u.flying || Math.abs(this.h(t.x, t.z) - this.h(px, pz)) <= 2)) out.push([t.x, t.z]);
    }
    return out;
  }
  los(ax, az, bx, bz) {
    const n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
    const ha = this.h(ax, az) + 1.5, hb = this.h(bx, bz) + 1.5;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = Math.round(ax + (bx - ax) * t), z = Math.round(az + (bz - az) * t);
      const hl = ha + (hb - ha) * t;
      if (this.grid.blocked[this.idx(x, z)] && (this.grid.blockH?.[this.idx(x, z)] ?? 99) >= hl - 0.5) return false;
      if (this.h(x, z) > hl) return false;
    }
    return true;
  }
  // Cells affected when the ability is aimed at (tx,tz).
  // Whether v is in the reach of what u does around itself with ab (everyone: the whole field)
  within(u, v, ab) { return !!ab.everyone || cheb(v.x, v.z, u.x, u.z) <= (ab.aoe || 0); }
  area(u, id, tx, tz) {
    const ab = ABILITIES[id];
    const cells = [];
    if (ab.everyone) return this.units.filter((v) => v.alive && this.hostile(u, v) !== !!ab.allies).map((v) => [v.x, v.z]); // every foe on the field, or every friend
    if (ab.cone) return this.coneCells(u, tx, tz, ab.cone + fartherBy(ab, u.s)); // Bloodline Breath
    if (ab.line) {
      const dx = Math.sign(tx - u.x), dz = Math.sign(tz - u.z);
      if (!dx && !dz) return [[tx, tz]];
      const len = ab.line + fartherBy(ab, u.s);
      for (let i = 1, n = this.has(u, 'infroad') ? this.infHalf(len) : len; i <= n; i++) { const x = u.x + dx * i, z = u.z + dz * i; if (!this.inside(x, z)) break; cells.push([x, z]); }
      return cells;
    }
    const r = (ab.aoe || 0) + (this.widened(u, ab) ? 1 : 0);
    const cx = ab.target === 'self' ? u.x : tx, cz = ab.target === 'self' ? u.z : tz;
    for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) if (this.inside(x, z)) cells.push([x, z]);
    return cells;
  }

  // Widen Magic (metamagic) on u: its next spell that has a place to spread from covers 1 more cell all round.
  widened(u, ab) {
    return this.has(u, 'widen') && isSpellAb(ab) && !ab.meta && !ab.line && ab.kind !== 'summon' && ab.kind !== 'utility' && !(ab.target === 'self' && !ab.aoe);
  }
  // Use an ability. Returns false if invalid.
  // An action, and then the counter-attacks it draws (counterBlow): once it is over, each one it struck at, landed or
  // dodged, has one chance to answer, however many blows or casts it took (Sixfold Slash, Twin Magic) and however many
  // it caught (an area spell answers from everyone in it who can reach the caster).
  act(u, id, tx, tz, opts = {}) {
    if (!opts.free && !opts.clash && domainOf(ABILITIES[id])) { const r = this.clashAt(u, id, tx, tz, opts); if (r !== undefined) return r; } // a domain: those with one of their own may join in (rpg/clash.js)
    return this.withCounters(u, ABILITIES[id], () => this.knAct(u, id, tx, tz, opts, () => this.actNow(u, id, tx, tz, opts))); // (knAct: what the skill does if something is so, rpg/knacks.js)
  }
  // what using it takes: MP, SP, the wait before the next, a use of it
  payFor(u, id, ab) {
    u.mp -= ab.mp || 0; u.sp -= ab.sp || 0;
    if (ab.cdRounds) { u.cds[id] = ab.cd; (u.cdFrom ||= {})[id] = this.round; } // waits by the battle's rounds, not its user's turns
    else if (ab.cd) u.cds[id] = ab.cd + 1 - encoreCut(u, ab);
    if (ab.uses) u.uses[id] = (u.uses[id] || 0) + 1;
    if (ab.superTier && u.kind === 'monster') { u.superCast = (u.superCast || 0) + 1; u.superAt = this.round; }
    if (u.knFree && id !== 'attack' && ((ab.mp || 0) || (ab.sp || 0))) { u.knFree = false; u.mp = Math.min(u.maxMp, u.mp + (ab.mp || 0)); u.sp = Math.min(u.maxSp, u.sp + (ab.sp || 0)); } // (rpg/knacks.js: the next one is free)
    if (ab.hpCost || u.s.art) this.arPay(u, id, ab); // a price in blood; a skill that comes free, or ready again (rpg/arts.js)
  }
  withCounters(u, ab, fn) {
    const outer = this.ctrQ, q = this.ctrQ = { by: u, list: [] };
    let r;
    try { r = fn(); } finally { this.ctrQ = outer; }
    // Finish the paid shot at the original coordinates, eject before retaliation.
    if(u.insideFrame && u.mp<=0 && MK.drains(this,u)) MK.exit(this,u,true);
    if (q.inf) for (const x of q.inf) if (outer) this.infWhen(...x); else this.infDoes(...x); // (what Gojo's Infinity does about an attack it stopped: rpg/infinity.js)
    if (q.list.length && this.tkDom?.uid === u.uid && u.alive && this.state === 'active') this.tkDomCards(u, q.list.map((e) => e[0])); // Wonderland's cards (rpg/trickery.js)
    if (q.list.length && this.state === 'active') { for (const [t, dodged] of q.list) { this.counterBlow(u, t, ab || {}, dodged); this.catDoor(u, t); this.genChase(u, t); } this.checkEnd(); } // (the cat by Trap Trick's side: rpg/trickery.js catDoor)
    return r;
  }
  // an attack in progress marks each one it struck at (by damage, or a blow that missed) for its one chance to answer
  ctrMark(src, t, dodged) {
    const q = this.ctrQ;
    if (!q || !src || src !== q.by || !t || t === src) return;
    const e = q.list.find((x) => x[0] === t);
    if (e) e[1] = e[1] && dodged; else q.list.push([t, dodged]);
  }
  actNow(u, id, tx, tz, opts = {}) {
    if(id==='frame_exit')return MK.exit(this,u);
    const ab = ABILITIES[id];
    if (ab?.worship) { const r = this.beginWorship(u, id, tx, tz, opts); if (r && this.bq) this.bqUse(u, id, ab); return r; } // a Spiritualist's prayer or chant (rpg/worship.js)
    const why = opts.free ? null : this.canUse(u, id);
    if (why) return false;
    if (!opts.free) {
      const cells = this.targetCells(u, id);
      if (!cells.some(([x, z]) => x === tx && z === tz)) return false;
      this.payFor(u, id, ab);
    }
    if (!ab.quick) u.acted = true; // metamagic is part of the casting: it leaves you your action for the spell
    // Centuries of Practice (an elf's): every use of a skill or spell counts toward its mastery
    if (!opts.free && id !== 'attack' && u.ref && this.uqRace(u) === 'elf') { u.ref.practice ||= {}; u.ref.practice[id] = (u.ref.practice[id] || 0) + 1; }
    if (ab.superTier && !opts.free) { if (this.superSlow(u, ab)) return this.beginSuper(u, id, ab, tx, tz); u.hurry = false; } // drawn out first, unless an hourglass was turned (rpg/supercast.js)
    const wasHidden = this.has(u, 'hidden');
    if (ab.charge) {
      const path = this.chargePath(u, tx, tz);
      u.moved = true; u.extraMove = 0;
      this.emit({ type: 'text', text: `${u.name} charges!` });
      this.unstat(u, 'hidden');
      this.walk(u, path);
      if (!u.alive || this.state !== 'active') return true;
    }
    if (tx !== u.x || tz !== u.z) { u.fx = Math.sign(tx - u.x); u.fz = Math.sign(tz - u.z); }
    const isSpell = isSpellAb(ab);
    // Silent Magic: the spell is cast without a sound or a gesture, and a hidden caster stays hidden
    const silent = isSpell && !ab.meta && this.has(u, 'silentcast');
    if (silent) this.unstat(u, 'silentcast');
    else if (ab.kind !== 'buff' || ab.target !== 'self') u.statuses = u.statuses.filter((s) => s.id !== 'hidden');
    if (ab.xpCost && u.kind === 'char') { const cost = xpCostOf(u.ref, ab); u.ref.xp = Math.max(0, (u.ref.xp || 0) - cost); this.emit({ type: 'text', text: `${u.name} pays ${cost} experience for the spell.` }); }
    this.emit({ type: 'act', uid: u.uid, ability: id, tx, tz, tuid: this.unitAt(tx, tz)?.uid, charge: !!ab.charge, anim: isWeaponShot(u, ab, id, { x: tx, z: tz }) ? 'shoot' : ab.kind === 'melee' ? 'attack' : 'cast', text: id === 'attack' ? null : `${u.name} uses ${ab.name}.` });
    if (u.s.heft?.quick) this.heftShot(u, ab); // a short bow is ready again sooner (rpg/twohands.js)
    if (this.bq && !ab.quick) this.bqUse(u, id, ab); // a guardian that watches what is done (rpg/bossrules.js)
    if (ab.uqAct) { this.uqAct(u, id, ab, tx, tz); this.checkEnd(); return true; } // a race power (rpg/racial.js)
    if (ab.hs) { this.hsAct(u, id, ab, tx, tz, wasHidden); this.checkEnd(); return true; } // Hellsing's own (rpg/revenant.js)
    if (ab.tk) { this.tkAct(u, id, ab, tx, tz, wasHidden); this.checkEnd(); return true; } // a card play (rpg/trickery.js)
    if (ab.tombAct) { this.taAct(u, id, ab); return true; } // the cash-shop hourglass (rpg/tombarts.js)
    if (ab.tier >= 6 || ab.superTier) {
      const actor = u.ref || u.npcRec || u;
      if (actor.suppression) actor.suppression = 0;
    }
    if (u.kind === 'char' && isSpell && ab.tier) u.deeds.spells = (u.deeds.spells || 0) + 1;
    // spell failure from untrained armour
    if (isSpell && u.s.castFail && this.rng.chance(u.s.castFail)) { this.emit({ type: 'text', text: `${u.name}'s armour disrupts the spell. It fizzles.` }); return true; }

    if (ab.domain) this.jjOpen(u,ab);
    if (ab.amplify) this.applyStatus(u, u, 'amplify', 1, ab.amplify); // Domain Amplification: past Infinity (rpg/infinity.js)
    // the story's equipment (data/canon_gear.js): a charge of a worn item spent (a wish)
    if (ab.saviorLast && u.ref) u.saviorHand = ITEMS[u.ref.equip?.main]?.savior ? 'main' : ITEMS[u.ref.equip?.off]?.savior ? 'off' : u.saviorHand;
    if (ab.itemCharges && u.ref) this.spendItemCharge(u, ab.itemCharges);
    if (ab.later) return this.arDraw(u, id, ab, tx, tz), true; // a circle that goes off some turns on (rpg/arts.js)
    if (ab.kind === 'summon') return this.doSummon(u, ab, tx, tz), true;
    if (ab.revive) return this.revive(u, ab, tx, tz), true;
    if (ab.blink) { // Dimensional Move: step through space to a free cell
      const along = ab.brings && this.has(u, 'infinity') ? this.units.filter((v) => v !== u && v.alive && !v.stowed && !v.prop && v.side === u.side && !v.mount && cheb(v.x, v.z, u.x, u.z) <= 1) : []; // Gojo's Folded Step
      if (this.free(tx, tz)) {
        u.x = tx; u.z = tz; this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z, text: `${u.name} steps through space.` });
        for (const v of along) { const c = this.knCell(u.x, u.z, 2); if (c) { v.x = c[0]; v.z = c[1]; this.emit({ type: 'teleport', uid: v.uid, x: v.x, z: v.z, text: `${v.name} comes along. (${ab.name})` }); } }
      }
      for (const [sid, ch, turns, val] of ab.selfStatus || []) this.applyStatus(u, u, sid, ch, turns, val, ab);
      return true;
    }
    if (ab.reveal) for (const v of this.units) if (v.alive && this.hostile(u, v) && this.has(v, 'hidden') && this.within(u, v, ab)) {
      this.unstat(v, 'hidden'); this.emit({ type: 'text', text: `${u.name} hears ${v.name}: no longer hidden.` });
    }
    if (ab.wish) { this.wish(u); return true; }
    if (ab.erase) return this.erase(u, this.unitAt(tx, tz), ab.item), true;
    if (ab.swallow) { // Black Hole: a summoned creature is pulled in whole; anything else only takes the damage
      const t = this.unitAt(tx, tz);
      if (t && t.alive && t.summoner && this.hostile(u, t) && !this.bearsWorldItem(t) && !t.stays) {
        this.emit({ type: 'text', text: `A sphere of darkness opens on ${t.name} and swallows it whole.` });
        t.undying = 0; t.immortal = 0;
        this.kill(t, u);
        this.checkEnd();
        return true;
      }
    }
    if (ab.teleportBehind) {
      const t = this.unitAt(tx, tz);
      if (t) {
        const bx = t.x - t.fx, bz = t.z - t.fz;
        const spots = [[bx, bz], ...DIRS8.map(([dx, dz]) => [t.x + dx, t.z + dz])];
        const s = spots.find(([x, z]) => this.free(x, z));
        if (s) { u.x = s[0]; u.z = s[1]; u.fx = Math.sign(t.x - u.x); u.fz = Math.sign(t.z - u.z); this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z, fx: 'shadow' }); }
      }
      if (!ab.power) { for (const [sid, ch, turns, val] of ab.selfStatus || []) this.applyStatus(u, u, sid, ch, turns, val); return true; } // (with a blow of its own, it goes on below)
    }
    if (id === 'true_dragon_form' && this.has(u, 'dragon')) { this.unstat(u, 'dragon'); this.emit({ type: 'form', uid: u.uid, on: false, text: `${u.name} folds the dragon away.` }); return true; }
    if (ab.selfStatus) {
      const targets = ab.allies ? this.units.filter((v) => v.alive && !this.hostile(u, v) && v.side === u.side && this.within(u, v, ab)) : [u];
      for (const t of targets) for (const [sid, ch, turns, val] of ab.selfStatus) this.applyStatus(u, t, sid, ch, turns, val, ab);
    }
    if (ab.kit && ab.kind === 'buff' && (ab.cleanse || ab.again)) this.arBlessed(u, ab, ab.allies ? this.units.filter((v) => v.alive && v.side === u.side && this.within(u, v, ab)) : [this.unitAt(tx, tz) || u]);
    const wide = this.widened(u, ab);
    const cells = ab.target === 'self' && !ab.aoe ? (ab.kit && ab.kind === 'heal' ? [[u.x, u.z]] : []) : (ab.aoe || ab.line || ab.cone || wide ? this.area(u, id, tx, tz) : [[tx, tz]]);
    if (wide) this.unstat(u, 'widen');
    let targets = cells.map(([x, z]) => this.unitAt(x, z)).filter(Boolean);
    if ((ab.kind === 'heal' && ab.target !== 'any') || ab.kind === 'buff') targets = targets.filter((t) => !this.hostile(u, t));
    else if (ab.target === 'cell' && ab.power && (ab.aoe || ab.line)) targets = targets.filter((t) => t !== u); // area spells hit everyone caught in them
    else if (ab.target !== 'ally' && ab.target !== 'any') targets = targets.filter((t) => this.hostile(u, t));
    if (ab.onlyTag) targets = targets.filter((t) => t.tags.includes(ab.onlyTag));
    if (ab.skipTags) targets = targets.filter((t) => !ab.skipTags.some((g) => t.tags.includes(g)));
    if (ab.allies && ab.kind === 'heal') targets = this.healArea(u, ab);
    // Mount: one on a beast's back is caught by anything that covers the cell, and a blow aimed at the beast finds the
    // rider half the time
    if (ab.aoe || ab.line || wide) for (const t of [...targets]) { const r = this.riderOf(t); if (r && !targets.includes(r) && (ab.target === 'ally' || ab.target === 'any' || this.hostile(u, r) || (ab.target === 'cell' && ab.power && r !== u))) targets.push(r); }
    else if (targets.length === 1 && this.hostile(u, targets[0])) { const r = this.riderOf(targets[0]); if (r && this.hostile(u, r) && this.rng.chance(0.5)) targets = [r]; }
    // Twin and Triplet Magic: an attack spell cast two or three times at once (never a super-tier one: as in the story,
    // metamagic cannot touch super-tier magic, and the boost waits for the next tiered spell). Penetrate Magic (and
    // any super-tier spell) goes through magic immunity, and what it inflicts is harder to resist.
    let casts = 1;
    if (isSpell && ab.power && ab.kind === 'spell' && !ab.superTier) {
      if (this.has(u, 'triplet')) { casts = 3; this.unstat(u, 'triplet'); } else if (this.has(u, 'twin')) { casts = 2; this.unstat(u, 'twin'); }
      if (casts > 1) this.emit({ type: 'callout', uid: u.uid, label: casts === 3 ? 'Triplet Magic' : 'Twin Magic', text: `${u.name} casts it ${casts === 3 ? 'three times' : 'twice'} at once!` });
    }
    this.pen = !!ab.superTier || (isSpell && !ab.meta && this.has(u, 'penetrate'));
    if (this.pen && !ab.superTier) this.unstat(u, 'penetrate');
    const [does, on] = ab.painting ? this.taPaint(u, ab, targets) : [ab, targets]; // which painted world it is, and who is in it
    try {
      for (let k = 0; k < casts && u.alive; k++) for (const t of on) this.resolveOn(u, t, does, id, wasHidden && k === 0);
    } finally { this.pen = false; this.wingCut = null; }
    if (ab.slay && this.has(u, 'eclipse')) this.unstat(u, 'eclipse'); // the Goal of All Life: spent on this one death
    if (ab.summonAfter && u.alive) this.doSummon(u, { summon: ab.summonAfter }, u.x, u.z);
    if (ab.steal) this.steal(u, targets[0], ab.steal === true ? 0.55 : ab.steal);
    if (ab.ground) {
      const gc = ab.target === 'self' ? this.area(u, id, u.x, u.z) : cells;
      this.addGround(gc, ab.ground[0], ab.ground[1] + (ab.ground[0] === 'brambles' ? 2 * traitN(u, 'wild') : 0), u);
    }
    if (ab.dtype === 'fire' && ab.power) for (const [x, z] of cells) if (this.groundAt(x, z)?.type === 'brambles') this.ignite(x, z, u);
    this.checkEnd();
    return true;
  }

  jjEnd() {
    if (!this.jjDom) return;
    const {world,name}=this.jjDom;
    this.emit({type:'text',text:`The barrier comes down, and the field is only a field again. (${name||(world==='void'?'Unlimited Void':'Malevolent Shrine')} ends)`});
    this.emit({type:'ground',dom:'close',world});
    const who=this.units.find(v=>v.uid===this.jjDom.uid);
    this.jjDom=null;
    // (his technique is burnt out for a while after his own domain: rpg/infinity.js)
    this.infBurn(who);
  }
  jjOpen(u,ab) {
    if (this.hsDom) this.hsDomEnd('The expansion consumes Purgatory.');
    if (this.tkDom) this.tkDomEnd('The expansion consumes the Wonder Garden.');
    this.jjEnd();
    const world=ab.domain, title=domainName(ab);
    this.jjDom={world,name:title,uid:u.uid,from:this.round,power:this.spellPower(u,ab)};
    this.emit({type:'phase',dom:'open',world,uid:u.uid,title,sub:u.name,text:u.name+' expands '+title+'.'});
  }
  jjTurn(t) {
    const d=this.jjDom, caster=this.units.find(v=>v.uid===d.uid);
    // (DOMAIN_ROUNDS from the round it opened: over on the caster's own turn, so that every foe has had as many of theirs in it)
    if (!caster?.alive || (this.round-d.from>=DOMAIN_ROUNDS && t.uid===d.uid) || this.round-d.from>DOMAIN_ROUNDS) return this.jjEnd();
    if (!this.hostile(caster,t) || this.has(t,'mindward')) return;
    if (d.world==='shrine') this.damage(t,Math.max(1,Math.round(d.power*.65)),'slash',caster,{spell:true,dot:true});
    else {
      this.applyStatus(caster,t,'slow',1,1,.5,{irresistible:true});
      this.applyStatus(caster,t,'silence',1,1,1,{irresistible:true});
    }
  }

  resolveOn(u, t, ab, id, sneak) {
    if (!t.alive) return;
    if (ab.sever) {
      this.strike(u,t,ab,id,{physical:false,sneak});
      return;
    }
    // guarded allies: redirect single-target hostile actions to the guardian
    if (this.hostile(u, t) && !ab.aoe && !ab.line) {
      const g = this.stat(t, 'guarded');
      const guard = g && this.units.find((v) => v.uid === g.src && v.alive && cheb(v.x, v.z, t.x, t.z) <= 1);
      if (guard && guard !== t) { this.emit({ type: 'text', text: `${guard.name} steps in front of ${t.name}!` }); t = guard; }
    }
    // ... or to Gojo's Infinity, wherever he stands (Lends You the Gap: rpg/infinity.js); and where nothing gets to at all (Slower and Slower)
    if (this.hostile(u, t) && !ab.aoe && !ab.line && !ab.cone) {
      const L = this.infLender(u, t);
      if (L) { this.emit({ type: 'callout', uid: t.uid, label: 'Lends You the Gap', text: `It was meant for ${t.name}. ${L.name} is in the way, all the same. (Lends You the Gap)` }); t = L; }
    }
    if (this.infFar(u, t, ab)) { this.emit({ type: 'infinity', uid: t.uid, src: u.uid, far: true, text: `It goes towards ${t.name}, slower and slower, and never gets there. (Slower and Slower)` }); return; }
    this.wingCut = null;
    t = this.uqWings(u, t, ab); // an angel's Sheltering Wings (rpg/racial.js)
    // Raincheck held (data/items.js tt_umbrella): a shot, a throw or a spell at her goes back on whoever sent it, 1 in 5
    if (this.tkReflects(u, t, ab, id)) { this.tkReflect(u, t, () => this.resolveOn(u, u, ab, id, false)); return; }
    if (this.taReturns(u, t, ab, id)) { this.taReturn(u, t, () => this.resolveOn(u, u, ab, id, false)); return; } // Albedo's Counter Arrow (rpg/tombarts.js)
    if (ab.kind === 'heal') {
      if (ab.revive) return;
      const prac = u.ref && this.uqHas(u, 'elf') ? practiceBonus(u.ref, id) : 0; // Centuries of Practice
      const amt = Math.round(((ab.base || 0) + (ab.power || 0) * (this.spellPower(u, ab) || 0)) * (1 + prac) * this.knHealMult(u, t, ab) * (u.mimicSkill === id ? 0.8 : 1) * this.rng.range(0.9, 1.1));
      const fx = this.healEffect(ab, t, u);
      if (fx === 'harm') {
        this.damage(t, Math.round(amt * (1 + this.trainOf(u, ab))), ab.energy === 'negative' ? 'negative' : 'holy', u, { spell: true });
        if (t.alive) for (const [sid, ch, turns, val] of ab.harmStatus || []) this.applyStatus(u, t, sid, ch, turns, val, ab);
        this.uqRot(u, t, id, false); // a zombie's hand laid on in harm: Rotting Bite (rpg/racial.js HAND_SKILLS)
      } else if (fx === 'heal') {
        const got = this.heal(t, amt, u); if (u.kind === 'char') u.deeds.healed = (u.deeds.healed || 0) + got;
        for (const [sid, ch, turns, val] of ab.status || []) this.applyStatus(u, t, sid, ch, turns, val, ab);
      } else this.emit({ type: 'text', text: `Negative energy cannot mend ${t.name}.` });
      if (ab.cleanse && !this.hostile(u, t)) t.statuses = t.statuses.filter((s) => !ab.cleanse.includes(s.id));
      return;
    }
    if (ab.kind === 'buff' || (ab.kind === 'debuff' && !this.hostile(u, t))) {
      for (const [sid, ch, turns, val] of ab.status || []) this.applyStatus(u, t, sid, ch, turns, val, ab);
      return;
    }
    // Offensive
    if (ab.dispel && this.hostile(u, t)) { // Control Amnesia, Ultimate Disturb: spells and blessings torn away
      const n = t.statuses.length;
      this.knSteeled(t); // (what it does to a foe that was shielded, it still does)
      t.statuses = t.statuses.filter((st) => this.undispelled(st) || st.id === 'infinity');
      if (t.statuses.length < n) this.emit({ type: 'text', text: `${t.name}'s spells and blessings are torn away.` });
      this.infTorn(t, u); // (Gojo's Infinity with them, for a while: rpg/infinity.js)
      if (!u.alive) return; // (that was the end of them: Infinite Distance)
    }
    const hits = MK.FIRE.has(id) ? MK.hull(this,u).hits : ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : (this.burstOf(u, t, ab, id)?.burst || ab.hits || 1);
    const physical = ab.kind === 'melee' || ab.kind === 'ranged' || (ab.power && !ab.stat);
    const gun = this.gunOf(u, t, ab, id), burst = this.burstOf(u, t, ab, id); // how the gun in hand fires (data/guns.js)
    let anyHit = false, dealtAll = 0, crit = false;
    this.knWasCrit = false;
    let ridden = false;
    let kept = this.infKeeps(u, t, ab); // Infinity: no harm comes of it, but the debuffs that go with it land (rpg/infinity.js)
    const gored = this.goring(u, t, ab, physical); // Gore Charge: worked out before the blow can move anyone
    for (let i = 0; i < hits && t.alive && u.alive; i++) {
      if (ab.power == null || ab.power === 0) break;
      const dealt = this.strike(u, t, ab, id, { sneak: sneak && i === 0, physical, scale: burst?.burstK, first: true });
      kept = kept && this.has(t, 'infinity'); // (it may have taken that off him)
      if (dealt == null) { this.ctrMark(u, t, true); continue; } // dodged (a miss, Lucky Star, Deflect): it can still be answered
      anyHit = true; dealtAll += dealt;
      const ls = (ab.lifesteal || 0) + (physical ? u.s.drain || 0 : 0);
      if (ls && dealt > 0 && t !== u && !t.tags.includes('undead') && !t.tags.includes('construct')) this.drink(u, Math.round(dealt * ls)); // a vampire keeps what overflows (Blood Pool)
      // Flame Blade, and the weapon's own added damage and on-hit statuses, with every blow of a weapon art too
      if (physical && !(burst && ridden)) this.weaponRiders(u, t); // (a burst: with the first shot of it to land)
      ridden = true;
      if (physical && id !== 'attack') this.offhandRiders(u, t);
      // execute
      if (ab.execute && !kept && t.alive && t !== u && !t.boss && t.hp / t.maxHp < ab.execute) { this.emit({ type: 'text', text: `${u.name} finishes ${t.name}!` }); this.damage(t, t.hp + 999, 'true', u, { execute: true }); }
    }
    crit = this.knWasCrit;
    this.knBlow(u, t, ab, id, anyHit || ab.power == null || ab.power === 0); // (rpg/knacks.js)
    if (gun && anyHit) this.gunAfter(u, t, ab, id, gun, crit);
    if (anyHit && physical && !kept && this.tkDom && !ab.tk) this.tkAllyCard(u, t); // Trap Trick's card, in her Wonderland (rpg/trickery.js)
    if (anyHit && physical && u.s.heft) this.heftAfter(u, t, ab, id, dealtAll); // what a two-handed weapon does besides (rpg/twohands.js)
    // Two-Weapon Fighting: a plain Attack follows up with the weapon in the off hand, at the same foe if it is in reach
    if (id === 'attack' && u.s.offhand && t.alive && u.alive && t !== u && this.hostile(u, t) && cheb(u.x, u.z, t.x, t.z) <= u.s.offhand.range) this.offhandBlow(u, t);
    if (!u.alive) return;
    if (anyHit && t !== u) this.uqOnHit(u, t, ab, id, physical, gored); // Hive Mark, Rotting Bite, Gore Charge's knockback
    if (gored) u.run = null; // the run is spent on one blow
    // Death, True Death, Grasp Heart: a living foe that lives through the blow may die all the same
    if (ab.slay && !kept && t.alive && (anyHit || !ab.power) && this.hostile(u, t)) this.trySlay(u, t, ab, id);
    if ((anyHit || ab.power == null || ab.power === 0) && t.alive) for (const [sid, ch, turns, val] of ab.status || []) this.applyStatus(u, t, sid, ch, turns, val, ab);
    // knockback: abilities that shove, and brutes' plain blows
    const push = ab.push || (id === 'attack' && u.kind === 'monster' && u.traits.has('brute') && !u.s.ranged ? 1 : 0);
    if (anyHit && push && t.alive && t !== u && (ab.kit || cheb(u.x, u.z, t.x, t.z) <= 1)) this.push(u, t, push);
    if (anyHit && t !== u && (u.s.art?.study || u.s.art?.swing)) this.arStruck(u, t);
    if (anyHit && t !== u) this.genTear(u, t); // (rpg/general.js)
    if (ab.kit && t !== u && u.alive && (anyHit || !ab.power)) this.arAfterHit(u, t, ab, id, dealtAll); // (rpg/arts.js)
    if (anyHit && id !== 'attack' && u.s.art?.echo && t !== u) this.arEcho(u, t, ab, id, physical);
    // a monk flows away after landing a blow
    if (anyHit && u === this.cur && u.traits.has('flow') && ab.kind === 'melee') u.extraMove = Math.max(u.extraMove, 2);
  }
  // How the gun u shoots t with fires (data/guns.js), or null for anything that is not a shot from one; and, for a plain
  // Attack, how many shots it is.
  gunOf(u, t, ab, id) { return u.s.shot && t !== u && (ab.kind === 'melee' || ab.kind === 'ranged') && isWeaponShot(u, ab, id, t) ? u.s.shot : null; }
  burstOf(u, t, ab, id) { const g = id === 'attack' || id === 'attack_off' ? this.gunOf(u, t, ab, 'attack') : null; return g?.burst ? g : null; }
  // Once a gun's shot has landed: a revolver that struck true fires again, a shotgun's pellets and a hand cannon's blast
  // catch whoever stands beside the one it hit (once an attack, each with its own roll), and the cannon may throw them back.
  gunAfter(u, t, ab, id, gun, crit) {
    if (!u.alive || !this.hostile(u, t)) return;
    if (gun.again && crit && t.alive) {
      this.emit({ type: 'act', uid: u.uid, ability: 'attack', tx: t.x, tz: t.z, tuid: t.uid, anim: 'shoot', again: true, text: `${u.name}'s next chamber is already round: another shot!` });
      const d = this.strike(u, t, ABILITIES.attack, 'attack', { physical: true });
      if (d != null) { if (u.s.drain && d > 0 && !t.tags.includes('undead') && !t.tags.includes('construct')) this.drink(u, Math.round(d * u.s.drain)); this.weaponRiders(u, t); }
    }
    if (gun.spread && !ab.aoe && !ab.line) for (const v of this.units) if (v !== t && v.alive && !v.stowed && this.hostile(u, v) && v.spare !== u.side && cheb(v.x, v.z, t.x, t.z) <= 1) this.strike(u, v, ab, id, { physical: true, scale: gun.spread });
    if (gun.kick && t.alive && this.rng.chance(gun.kick)) this.push(u, t, 1);
  }
  // The off-hand weapon's blow: rolled like a plain Attack, with the off-hand weapon's dice, damage type, critical
  // chance, accuracy and enchantment in place of the main hand's (character.js derived().offhand). No counter-attack
  // answers it; the main blow already drew one if it was coming.
  // u's stats with the off-hand weapon in place of the main hand's
  offStats(u) {
    const s = u.s, o = s.offhand;
    return { ...s, train: { ...s.train, hit: o.train || 0 }, dmg: o.dmg, dtype: o.dtype, acc: o.acc, atkFlat: o.atkFlat, crit: o.crit, critMult: o.critMult, range: o.range, ranged: o.ranged, both: o.both, gun: o.gun, shot: o.shot, heft: null, pierce: o.pierce, extra: o.extra, onHit: o.onHit, onHits: o.onHits, offhand: null, brew: null };
  }
  // What a weapon blow that landed carries besides its damage (u's sheet as it stands: the main hand's, or the off
  // hand's in offhandBlow): Flame Blade's fire, an enchanted weapon's added damage of its kind (data/gear.js extra),
  // and a chance at each status the weapon leaves (data/affixes.js onHitsOf: a Venomous, Serrated pistol rolls poison
  // and bleeding both). Plain attacks, weapon arts, the off-hand blow and counter-attacks all carry them.
  weaponRiders(u, t) {
    if (this.has(u, 'flameblade') && t.alive) this.damage(t, Math.round(4 + u.lvl * 0.6), 'fire', u, {});
    if (this.has(u, 'dragon') && t.alive) this.damage(t, formHit(u.lvl), ELEMENTS[u.element]?.d || 'fire', u, {});
    if (u.s.extra && t.alive) this.damage(t, u.s.extra[1], u.s.extra[0], u, {});
    for (const [sid, ch, turns, val] of onHitsOf(u.s)) if (t.alive) this.applyStatus(u, t, sid, ch, turns, val, WEAPON_BLOW);
    if (u.s.brew) this.brewSplash(u);
    if (u.catOf) this.catFed(u); // a fed cat's herring spent (rpg/trickery.js)
  }
  // A weapon skill is made with both hands: each hit of it carries the off-hand weapon's added damage and on-hit statuses too,
  // besides the main hand's (#401). A plain Attack has the off hand's own blow instead (offhandBlow). Counter-attacks, free
  // strikes and Overwatch shots stay single blows of the main hand.
  offhandRiders(u, t) {
    const o = u.s.offhand;
    if (!o || !u.alive || t === u || !this.hostile(u, t)) return;
    if (o.extra && t.alive) this.damage(t, o.extra[1], o.extra[0], u, {});
    for (const [sid, ch, turns, val] of onHitsOf(o)) if (t.alive) this.applyStatus(u, t, sid, ch, turns, val, WEAPON_BLOW);
  }
  // An Alchemist's held brew (character.js brewWeapon, data/items.js BREWS): what the flask does for the thrower's
  // side when it lands. A healing brew's spray reaches the most hurt living ally within 3 cells of the thrower (never
  // the undead, whom it would burn); an antidote's lifts poison, festering or bleeding off one ally there; a mana or
  // stamina brew's fumes give the thrower a little back.
  brewSplash(u) {
    const B = u.s.brew, near = (v) => v.alive && !v.stowed && v.side === u.side && cheb(u.x, u.z, v.x, v.z) <= 3;
    if (B.mend) {
      const t = this.units.filter((v) => near(v) && v.hp < v.maxHp && !v.tags.includes('undead')).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (t) this.heal(t, Math.round(B.mend * (u.traits.has('brew') ? 1.5 : 1)), u); // Field Alchemy gets more out of it, as out of any potion
    }
    if (B.cleanse) {
      const BAD = ['poison', 'fester', 'bleed'], t = this.units.find((v) => near(v) && v.statuses.some((x) => BAD.includes(x.id)));
      if (t) { t.statuses = t.statuses.filter((x) => !BAD.includes(x.id)); this.emit({ type: 'text', text: `The spray of ${u.name}'s antidote washes ${t === u ? 'their own' : t.name + '\'s'} wounds clean.` }); }
    }
    if (B.mana && u.mp < u.maxMp) u.mp = Math.min(u.maxMp, u.mp + B.mana);
    if (B.vigor && u.sp < u.maxSp) u.sp = Math.min(u.maxSp, u.sp + B.vigor);
  }
  offhandBlow(u, t) {
    const o = u.s.offhand, s0 = u.s;
    u.s = this.offStats(u);
    try {
      this.emit({ type: 'act', uid: u.uid, ability: 'attack', tx: t.x, tz: t.z, tuid: t.uid, anim: o.ranged ? 'shoot' : 'attack', offhand: true, text: `${u.name} follows up with ${o.name}.` });
      const was = this.knWasCrit; this.knWasCrit = false;
      const dealt = this.strike(u, t, ABILITIES.attack, 'attack', { physical: true, offhand: true }), crit = this.knWasCrit;
      this.knWasCrit = was;
      if (dealt == null) return;
      if (u.s.drain && dealt > 0 && !t.tags.includes('undead') && !t.tags.includes('construct')) this.drink(u, Math.round(dealt * u.s.drain));
      this.weaponRiders(u, t);
      const gun = this.gunOf(u, t, ABILITIES.attack, 'attack');
      if (gun) this.gunAfter(u, t, ABILITIES.attack, 'attack', gun, crit);
    } finally { u.s = s0; }
  }
  // Counter-attack: t, attacked by u (a weapon blow, a shot, a skill or a spell that harms; landed or dodged), may answer
  // once the attack is over with a plain Attack of its own weapon, if u stands where that Attack reaches: beside it with
  // a sword or fists, out to its range with a bow or gun (not closer than a bow's least range, and only with a clear
  // line), much likelier On Guard. A blow from a friend caught in an area spell is never answered. The counter drains
  // like any blow of t's own (never from the undead or constructs).
  counterBlow(u, t, ab, dodged) {
    if (!t.alive || !u.alive || t === u || this.state !== 'active' || !this.hostile(t, u)) return;
    if (u.spare === t.side) return; // one your side would have alive (game/treasury.js: Pandora's Actor): not answered by reflex
    const cc = (t.s.counter || 0) + (this.has(t, 'guard') ? this.stat(t, 'guard').value || 0.5 : 0);
    if (!cc || this.disabled(t) || this.feeds(t, u) || this.noCounter(u, t, ab) || !this.answers(t, u) || !this.rng.chance(cc)) return;
    const shot = t.s.ranged && !(t.s.both && cheb(t.x, t.z, u.x, u.z) <= 1);
    this.emit({ type: 'act', uid: t.uid, ability: 'attack', tx: u.x, tz: u.z, tuid: u.uid, anim: shot ? 'shoot' : 'attack', react: 'counter',
      text: shot ? (dodged ? `${t.name} slips it and fires back!` : `${t.name} fires back!`) : dodged ? `${t.name} slips the blow and counters!` : `${t.name} counters!` });
    // a shot answered at Trap Trick may come back off her umbrella (rpg/trickery.js tkReflect)
    if (this.tkReflects(t, u, ABILITIES.attack, 'attack')) { this.tkReflect(t, u, () => { if (this.strike(t, t, ABILITIES.attack, 'attack', { physical: true }) != null && t.alive) this.weaponRiders(t, t); }); return; }
    const back = this.strike(t, u, ABILITIES.attack, 'attack', { physical: true });
    if (back != null) this.knack(t, 'counter', { foe: u });
    if (back > 0 && t.s.drain && t.alive && !u.tags.includes('undead') && !u.tags.includes('construct')) this.drink(t, Math.round(back * t.s.drain));
    // a counter is a blow of the weapon like any other: its added damage and on-hit statuses go with it
    if (back != null && t.alive && u.alive) { this.weaponRiders(t, u); this.tkAllyCard(t, u); }
    if (back != null && t.alive && u.alive) this.uqRot(t, u, 'attack', true); // a zombie's Rotting Bite, bare-handed (rpg/racial.js)
  }
  // whether t's plain Attack reaches u from where t stands (its weapon's reach, a bow's least range, a clear line for a
  // shot, smoke, a hidden caster): what a counter-attack needs
  answers(t, u) { return this.targetCells(t, 'attack').some(([x, z]) => this.unitAt(x, z) === u); }
  // One attack roll and its consequences (deflect, block, combo, fury). Returns damage dealt or null on a miss.
  strike(u, t, ab, id, o = {}) {
    const outer = this.blow;
    this.blow = { id: (this.blowSeq = (this.blowSeq || 0) + 1), src: u.uid };
    const club = ab.saviorLast && u.saviorHand === 'off' && u.s.offhand, s0 = u.s;
    if (club) u.s = this.offStats(u); // a Last Blow from the off hand is the club's blow, with its own dice
    try { return this.strikeRoll(u, t, ab, id, o); } finally { this.blow = outer; u.s = s0; }
  }
  // Whether u's World Savior is in the off hand, and its Last Blow struck from there.
  lastFromOff(u) { return u.kind === 'char' && !!u.s.offhand && !ITEMS[u.ref?.equip?.main]?.savior && !!ITEMS[u.ref?.equip?.off]?.savior; }
  // Whether a blow by u with ab is World Savior's (data/canon_items.js): a person's, struck with the club in that hand,
  // or its Last Blow (not an off-hand follow-up).
  saviorIn(u, ab, hand = 'main') {
    if (u.kind !== 'char') return false;
    return ab.saviorLast ? hand === 'main' : !!ITEMS[u.ref?.equip?.[hand]]?.savior;
  }
  strikeRoll(u, t, ab, id, o) {
    const physical = o.physical ?? (ab.kind === 'melee' || ab.kind === 'ranged' || (ab.power && !ab.stat));
    let r = this.attackRoll(u, t, ab, !!o.sneak);
    if (r.hit && !ab.sever && this.lucky(u, t)) return null; // Lucky Star (Born Talent)
    if (r.hit && !ab.sever && this.tkDecoy(u, t, ab)) return null; // a double or a mask takes it (rpg/trickery.js)
    if (r.hit && !ab.sever && this.tkDomDodge(u, t)) return null; // once a round in her Wonderland, the first blow that would land on her misses
    if (physical && !isWeaponShot(u, ab, id, t) && this.has(u, 'sheathed')) { this.unstat(u, 'sheathed'); u.drew = true; } // drawn, hit or miss
    if (!r.hit) {
      this.emit({ type: 'miss', uid: t.uid, src: u.uid, text: `${u.name} misses ${t.name}.` });
      if (this.kn && this.hostile(u, t)) { this.knack(t, 'dodge', { foe: u }); this.knack(u, 'miss', { foe: t }); }
      return null;
    }
    if (physical && isWeaponShot(u, ab, id, t) && !u.s.gun && t.traits.has('deflect') && !this.disabled(t) && this.rng.chance(stackChance(0.3, traitN(t, 'deflect')))) {
      this.emit({ type: 'deflect', uid: t.uid, src: u.uid, text: `${t.name} knocks the missile aside! (Deflect)` });
      return null;
    }
    if (physical && this.taParries(u, t, ab, id)) return null; // Albedo's Parry and Parry Missile (rpg/tombarts.js)
    if (o.first && ab.kn && this.knFirst(u, t, ab, r.crit)) r.dmg = r.again(); // a buff it takes off them goes before the damage is worked out (rpg/knacks.js)
    if (!u.alive) return null; // (and that was the end of the one who took it: Infinite Distance, rpg/infinity.js)
    let dmg = r.dmg * (o.scale || 1);
    // World Savior (data/canon_items.js): stronger for every blow it has ever landed, in either hand (an off-hand blow
    // is the off hand's weapon); its Last Blow, once a battle, puts all of it into one (the owner's
    // rule, #403: the club stays, with all it has grown into)
    const savior = physical && this.saviorIn(u, ab, o.offhand ? 'off' : 'main');
    if (savior) dmg *= ab.saviorLast ? saviorLastMul(u.ref) : saviorMul(u.ref);
    if (physical && this.blocks(u, t)) {
      dmg /= 3;
      this.emit({ type: 'block', uid: t.uid, src: u.uid, text: `${t.name} takes the blow on a shield. (Block)` });
    }
    const dealt = this.damage(t, Math.max(1, Math.round(dmg)), r.dtype, u, { sever: ab.sever, crit: r.crit, spell: !physical, tier: ab.tier, ab: id, flank: r.flank, sneak: o.sneak });
    if (this.undone) { this.undone = false; return null; } // Shalltear's Time Reverse: it never landed
    if (r.crit) { this.knWasCrit = true; if (this.knNow?.u === u) this.knNow.crit = true; }
    if (u.knNext || u.knCrit) { u.knNext = 0; u.knCrit = false; } // (a blow made ready is spent)
    if (r.crit && u.kind === 'char') { u.deeds.crits = (u.deeds.crits || 0) + 1; if (u.sword) u.deeds.crits_sword = (u.deeds.crits_sword || 0) + 1; }
    if (dealt > 0) this.addFury(u, 8);
    if (savior && dealt > 0) u.ref.saviorBlows = Math.min(SAVIOR.cap, (u.ref.saviorBlows || 0) + 1);
    if (savior && ab.saviorLast) this.emit({ type: 'text', text: `Everything World Savior has become goes into one blow.` });
    if (physical && u.traits.has('combo') && cheb(u.x, u.z, t.x, t.z) <= 1) {
      if (u.combo?.uid === t.uid) u.combo.n = Math.min(4, u.combo.n + 1); else u.combo = { uid: t.uid, n: 1 };
      if (u.combo.n >= 2) this.emit({ type: 'callout', uid: u.uid, label: `Combo ×${u.combo.n}` });
    }
    return dealt;
  }
  blocks(a, t) {
    if (!t.shield || !t.traits.has('block') || this.disabled(t) || t === a) return false;
    const dx = Math.sign(a.x - t.x), dz = Math.sign(a.z - t.z);
    if (dx * t.fx + dz * t.fz <= 0) return false; // only blows from the front
    return this.rng.chance(stackChance(this.has(t, 'guard') || this.has(t, 'defend') ? 0.4 : 0.25, traitN(t, 'block')));
  }

  // Everything about an attack except the dice: hit chance, damage range, multipliers, crit chance, flank.
  attackCalc(u, t, ab, sneak) {
    const physical = ab.kind === 'melee' || ab.kind === 'ranged';
    const shot = physical && isWeaponShot(u, ab, undefined, t);
    // Steady Aim (gunners): a weapon shot before moving this turn is steadier and finds the weak spot more often
    const steady = shot && u.traits.has('steadyaim') && !u.moved;
    // Drawn Blade (samurai): the first melee blow from the sheath
    const drawn = physical && !shot && u.traits.has('iaido') && this.has(u, 'sheathed');
    let acc = u.s.acc + (steady ? 10 : 0) + (ab.acc || 0) + (this.stat(u, 'acc_up')?.value || 0) + (this.has(u, 'bless') ? 10 : 0) - (this.has(u, 'blind') ? 30 : 0) + this.worshipAcc(u);
    const offguard = this.has(t, 'offguard');
    // in her own Wonderland Trap Trick has no Evasion (her once-a-round dodge stands in for it: rpg/trickery.js)
    const eva = this.tkDomOwn(t) ? 0 : t.s.eva + (this.stat(t, 'eva_up')?.value || 0) + (this.has(t, 'dragon') ? FORM.eva : 0) - (this.disabled(t) ? 100 : 0) + (this.has(t, 'defend') ? 10 : 0) - (offguard ? 20 : 0) + (t.worship?.kind === 'chant' ? t.wor?.danceEva || 0 : 0);
    // flanking: from its side or its back, next to it or from afar (sideOf)
    let flank = physical ? sideOf(t, u.x, u.z) : 0;
    if (sneak || offguard) flank = 2;
    const mirrored = this.mirror === u && t === u; // its own attack, turned back on it (rpg/trickery.js tkReflect): it lands, straight on
    if (mirrored) flank = 0;
    if (flank === 2 && !sneak && this.uqHas(t, 'dullahan')) flank = 1; // Head Watch: nobody gets behind a dullahan
    if (flank === 2) acc += 15;
    const dh = this.h(u.x, u.z) - this.h(t.x, t.z);
    if (dh >= 2) acc += 5;
    const gun = this.gunOf(u, t, ab), gap = gun ? cheb(u.x, u.z, t.x, t.z) : 0, tight = gun?.near && gap <= 1 ? gun.near : 0; // (data/guns.js)
    acc -= tight;
    acc += this.hsAcc(u, t); // Bloodsense; lost in Purgatory (rpg/revenant.js)
    acc += this.uqAcc(u, t, dh); // Hive Mark, Born Leader, a beast's back, Sure-Footed
    const chance = mirrored || (physical && ab.sure) ? 100 : physical ? clamp(acc - eva, 5, 98) : ab.sure || this.tkSure(u, t, ab) ? 100 : clamp(92 - eva * 0.25 + (this.spellPower(u, ab) - t.s.mdef) * 0.3, 55, 99);
    let lo, hi, dtype;
    if (ab.stat === 'matk' || ab.stat === 'heal' || ab.stat === 'tatk') {
      let arm = t.s.mdef * (1 - Math.min(1, (ab.ignoreMdef || 0) + (u.s.art?.ignoreMdef || 0))) * (this.has(t, 'mdef_up') ? 1 + this.stat(t, 'mdef_up').value : 1) * (1 - (this.stat(t, 'mdef_down')?.value || 0)) * (this.has(t, 'dragon') ? 1 + FORM.def : 1);
      // Trap Trick's cards (rpg/trickery.js) are half steel and half magic: the mean of Defence and Magic Defence turns them
      if (ab.stat === 'tatk') arm = (arm + t.s.def * (1 + (this.stat(t, 'def_up')?.value || 0) - (this.stat(t, 'def_down')?.value || 0))) / 2;
      // and her act grows with her (Magician's Deck): +0.8% to every card's harm for each level she has
      const act = ab.stat === 'tatk' ? 1 + Math.min(100, u.lvl || 1) * 0.008 : 1;
      lo = hi = ((ab.base || 0) + (ab.power || 0) * this.spellPower(u, ab)) * act * 22 / (22 + Math.max(0, arm));
      dtype = ab.dtype;
    } else {
      const [a, b] = u.s.dmg;
      const add = ab.addMatk ? ab.addMatk * u.s.matk : 0;
      // a gun's ball goes through part of the armour; so does a blade like Razor Edge (item mods.ignoreDef)
      let def = t.s.def * (1 - Math.min(1, (ab.ignoreDef || 0) + (shot && u.s.pierce ? u.s.pierce : 0) + (u.s.ignoreDef || 0)));
      const du = this.stat(t, 'def_up'), dd = this.stat(t, 'def_down');
      if (du) def *= 1 + du.value; if (dd) def *= 1 - dd.value;
      if (this.has(t, 'defend')) def *= 1.5;
      if (this.has(t, 'rage')) def *= 0.75;
      if (this.has(t, 'dragon')) def *= 1 + FORM.def;
      def *= this.uqDefMul(t); // Mountain's Root, Molt
      const f = 20 / (20 + Math.max(0, def));
      lo = ((a + u.s.atkFlat) * (ab.power ?? 1) + add) * f;
      hi = ((b + u.s.atkFlat) * (ab.power ?? 1) + add) * f;
      dtype = ab.dtype === 'weapon' || !ab.dtype ? u.s.dtype : ab.dtype;
    }
    dtype = this.hsKind(u, dtype); // Eclipse Form: his holy harm is dark (rpg/revenant.js)
    let mult = 1 + (ab.stat === 'matk' || ab.stat === 'heal' || ab.stat === 'tatk' ? 0 : u.s.atkPct || 0); // weapon training does not sharpen spells
    const au = this.stat(u, 'atk_up'), ad = this.stat(u, 'atk_down');
    if (au) mult += au.value || 0.2; if (ad) mult -= ad.value || 0.2;
    if (this.has(u, 'rage')) mult += 0.5;
    if (this.has(u, 'dragon')) mult += FORM.atk; // Dragon Form (data/wyrm.js)
    if (this.has(u, 'bless')) mult += 0.1;
    if (this.has(u, 'fear')) mult -= 0.2;
    if (this.has(t, 'mark')) mult += 0.2;
    if (this.has(t, 'elude')) mult -= 0.2; // (a mark turned round: rpg/trickery.js tkTurned)
    const HM = this.heftMul(u, t, ab, physical); // a two-handed weapon's own way of hitting, and dented armour (rpg/twohands.js)
    mult += HM.m;
    if (this.has(u, 'sunweak')) mult -= 0.15;
    mult += u.s.dtypePct?.[dtype] || 0;
    if (physical) for (const [tag, v] of Object.entries(u.s.bane || {})) if (t.tags.includes(tag)) mult += v;
    if (flank === 2 && u.s.sneakDmg) mult += u.s.sneakDmg;
    // Ambush: every copy past the first makes a sneak attack from hiding +25% harder
    const ambushPct = sneak ? 0.25 * Math.max(0, traitN(u, 'ambush') - 1) : 0;
    mult += ambushPct;
    if (flank === 1) mult += 0.1;
    if (flank === 2) mult += 0.25 + (ab.backBonus || 0) * 0.5;
    if (dh >= 2 && physical) mult += 0.1;
    const highground = dh >= 2 && u.traits.has('highground') && (ab.kind === 'ranged' || u.s.ranged || reachesFar(ab));
    if (highground) mult += 0.15;
    if (u.fury) mult += u.fury * 0.004;
    const combo = physical && u.combo && u.combo.uid === t.uid && cheb(u.x, u.z, t.x, t.z) <= 1 ? u.combo.n : 0;
    mult += 0.12 * combo;
    const focus = !physical && ab.stat === 'matk' && u.traits.has('focus') && !u.moved;
    if (focus) mult += 0.2;
    if (this.has(t, 'frozen') && dtype === 'blunt') mult += 0.3;
    if (drawn) mult += 0.25;
    const closeUp = gun?.close ? (gap <= 1 ? gun.close : gap === 2 ? gun.close / 2 : 0) : 0, braced = gun?.brace && !u.moved ? gun.brace : 0;
    mult += closeUp + braced;
    const UQ = this.uqMult(u, t, ab, physical, dh); // the race passives (rpg/racial.js)
    mult += ab.sever ? Math.max(0,UQ.m) : UQ.m;
    const AR = this.arMult(u, t, ab); // the class tree's (rpg/arts.js)
    mult += ab.sever ? Math.max(0,AR.m) : AR.m;
    const TK = this.tkMult(u, t, ab, physical, shot); // a hat, strings, an umbrella (rpg/trickery.js)
    mult = ab.sever ? (mult + Math.max(0,TK.m)) * Math.max(1,TK.k) : (mult + TK.m) * TK.k;
    if (ab.hsMul) mult *= ab.hsMul; // the Requiem, by how many answer it
    if (u.mimicSkill && ab === ABILITIES[u.mimicSkill]) mult *= 0.8; // Copycat: a borrowed skill at 80%
    for (const [tag, m] of Object.entries(ab.vs || {})) if (t.tags.includes(tag)) mult *= m;
    // a Spiritualist's (rpg/worship.js): a dancer's Chorus; a prayer or chant landing, by how long it gathered; Final Verdict
    mult += this.worshipChorus(u);
    if (ab.school === 'worship' && this.wl?.u === u) mult *= this.wl.k;
    if (ab.lowHp && t.hp < t.maxHp * ab.lowHp.under) mult *= ab.lowHp.mul;
    if (u.ecl) mult *= 1 + ECLIPSE.dmg; // Eclipse Form (data/hellsing.js): on top of everything else, so that he really hits that much harder
    mult *= 1 + this.trainOf(u, ab); // the attribute points spent on what it works with
    const hallowed = t.worship && t.wor?.hallowed; // no blow against one at prayer is a critical one
    const critChance = (physical || ab.critBonus) && !hallowed ? u.s.crit + (ab.critBonus || 0) + (flank === 2 ? 10 : 0) + (offguard ? 10 : 0) + (steady ? 10 : 0) + (drawn ? 20 : 0) + this.hsCrit(u, t) + (u.knCrit ? 100 : 0) : u.knCrit && !hallowed ? 100 : 0; // (knCrit: made sure of, rpg/knacks.js)
    return { physical, chance, lo, hi, mult: Math.max(0.1, mult), critChance, critMult: u.s.critMult, flank, dtype, dh, highground, combo, focus, steady, drawn, ambushPct, gun, tight, closeUp, braced, pierce: shot && u.s.pierce ? u.s.pierce : 0, uqNotes: TK.notes.length || AR.notes.length || HM.notes.length ? [...HM.notes, ...(UQ.notes || []), ...TK.notes, ...AR.notes] : UQ.notes };
  }
  attackRoll(u, t, ab, sneak) {
    const c = this.attackCalc(u, t, ab, sneak);
    if (!(this.rng.float() * 100 < c.chance)) return { hit: false };
    const at = this.rng.float(), crit = !!c.critChance && this.rng.float() * 100 < c.critChance;
    let k = this.rng.range(0.9, 1.1);
    if (ab.luck) k *= this.rng.range(ab.luck[0], ab.luck[1]);
    const come = (c) => Math.max(1, Math.round((c.lo + at * (c.hi - c.lo)) * c.mult * (crit ? c.critMult : 1) * k));
    if (crit) this.arCrit(u);
    if (sneak && u.kind === 'char') u.lastSneak = true;
    return { hit: true, dmg: come(c), again: () => come(this.attackCalc(u, t, ab, sneak)), dtype: c.dtype, crit, flank: c.flank }; // (again: the same roll, as things stand now)
  }
  // What the player sees before committing: chance, damage range and the reasons behind them.
  forecast(u, t, id, fx = u.x, fz = u.z) {
    return this.knBared(u, t, ABILITIES[id], (off) => {
      const f = this.forecastAs(u, t, id, fx, fz);
      if (off.some((s) => s.id === 'infinity') && this.has(t, 'infall') && f?.notes) f.notes.unshift('Infinite Distance: dispelling it hurts you badly and heals them');
      if (off.length && f?.notes) f.notes.unshift(off.length === 1 ? `Takes ${STATUS_NAMES[off[0].id] || 'a buff'} off them first` : 'Takes every buff off them first');
      return f;
    });
  }
  forecastAs(u, t, id, fx, fz) {
    let ab = ABILITIES[id];
    // a card play (rpg/trickery.js): the card it would play, at that card's strength
    if (ab?.tk === 'card' && u.tk) { const c = this.tkBest(u, ab.card); if (c) ab = this.tkCardAb(u, ab, c, ab.card); }
    if (!ab || !t) return null;
    const save = [u.x, u.z, u.fx, u.fz];
    u.x = fx; u.z = fz;
    try {
      // a Spiritualist's prayer or chant (rpg/worship.js), as it would land (this.wl: the charge chosen): it mends the living
      // and the dead alike; what it leaves besides is listed
      if (ab.worship && (ab.kind === 'heal' || ab.kind === 'buff' || ab.both)) {
        const k = this.wl?.u === u ? this.wl.k : 1, P = this.spellPower(u, ab) || 0;
        const amt = Math.round(((ab.base || 0) + (ab.power || 0) * P) * k), B = ab.both;
        const tags = [ab.grace || B?.grace ? 'Grace' : '', ab.shield ? 'Barrier' : '', ab.cleanseN || ab.chargeCleanse || B?.cleanse || ab.miracle ? 'Cleanse' : '', ab.intercede ? 'Intercession' : '', ab.choir ? 'Choir of Heaven' : '',
          ...(ab.status || []).map(([sid]) => STATUS_NAMES[sid] || sid)].filter(Boolean);
        if (B && this.hostile(u, t)) {
          const hurt = B.harm && (!B.harmTags || B.harmTags.some((g) => t.tags.includes(g)));
          return hurt ? { harm: Math.round((B.harm.base + B.harm.power * P) * k * (1 + this.trainOf(u, { school: 'worship', stat: 'matk' })) * this.ramp), notes: [] } : { status: (B.foeStatus || []).map(([sid]) => STATUS_NAMES[sid] || sid), notes: [] };
        }
        const heal = ab.miracle ? t.maxHp : B?.heal ? Math.round((B.heal.base + B.heal.power * P) * k) : amt;
        if (!heal || (ab.kind !== 'heal' && !B)) return { status: tags, notes: [] };
        return { heal: Math.min(heal, t.maxHp - t.hp), over: Math.max(0, heal - (t.maxHp - t.hp)), notes: tags };
      }
      if (ab.kind === 'heal') {
        const amt = Math.round(((ab.base || 0) + (ab.power || 0) * (this.spellPower(u, ab) || 0)) * this.knHealMult(u, t, ab));
        const fx = this.healEffect(ab, t, u), hurts = amt * (1 + this.trainOf(u, ab));
        if (fx === 'none') return { heal: 0, notes: ['Negative energy cannot mend the living'] };
        if (fx === 'harm' && ab.energy === 'negative') return { heal: 0, harm: Math.round(hurts * this.ramp * Math.max(0, t.resist?.negative ?? 1)), notes: ['Negative energy withers the living'] };
        return fx === 'harm' ? { heal: 0, harm: Math.round(hurts * this.ramp), notes: ['Positive energy burns the undead'] } : { heal: Math.min(amt, t.maxHp - t.hp), over: Math.max(0, amt - (t.maxHp - t.hp)), notes: [...(ab.tkCard ? [`Plays ${ab.tkCard}`] : []), ...(u.traits.has('overheal') && amt > t.maxHp - t.hp ? ['Excess becomes a ward'] : [])] };
      }
      if (!ab.power) { const rf = this.tkReflectOdds(u, t, ab, id); return { status: (ab.status || []).map(([sid, ch]) => `${STATUS_NAMES[sid] || sid} ${Math.round(ch * 100)}%`), notes: [...(ab.tkCard ? [`Plays ${ab.tkCard}`] : []), ...(rf ? [`Raincheck: ${Math.round(rf * 100)}% it comes back at you`] : [])] }; }
      const sneak = this.has(u, 'hidden');
      // World Savior's Last Blow from the off hand is struck with the club's own dice (strike)
      const offClub = ab.saviorLast && this.lastFromOff(u), s0 = u.s;
      if (offClub) u.s = this.offStats(u);
      let c;
      try { c = this.attackCalc(u, t, ab, sneak); } finally { u.s = s0; }
      const notes = ab.tkCard ? [`Plays ${ab.tkCard}`] : [];
      let k = c.mult * this.ramp;
      if (this.ramp > 1) notes.push(`Long fight +${Math.round((this.ramp - 1) * 100)}%`);
      // World Savior: what its blows have made it (strikeRoll)
      if (c.physical && this.saviorIn(u, ab)) {
        const m = ab.saviorLast ? saviorLastMul(u.ref) : saviorMul(u.ref);
        if (m !== 1) { k *= m; notes.push(`${ab.saviorLast ? 'Last Blow' : 'World Savior'} ×${+m.toFixed(2)} (${Math.min(SAVIOR.cap, u.ref.saviorBlows || 0)} blows)`); }
      }
      const r = ab.sever ? null : t.resist?.[c.dtype];
      if (ab.sever) notes.push("Bypasses all defenses");
      if (r != null) { k *= Math.max(0, r); notes.push(r === 0 ? 'Immune' : r < 0 ? 'Heals it' : r < 1 ? 'Resists' : r > 1 ? 'Weak to it' : ''); }
      if (this.has(t, 'wet') && c.dtype === 'lightning') { k *= 1.5; notes.push('Soaked: arcs and may stun'); }
      if (this.has(t, 'wet') && c.dtype === 'fire') { k *= 0.6; notes.push('Soaked: fire dulled'); }
      if (this.has(t, 'wet') && c.dtype === 'cold') notes.push('Soaked: will freeze');
      if (!ab.sever && this.has(t, 'fortress')) k *= 0.5;
      if (sneak) notes.push(c.ambushPct ? `Sneak attack, Ambush ×${traitN(u, 'ambush')} +${Math.round(c.ambushPct * 100)}%` : 'Sneak attack');
      else if (this.has(t, 'offguard')) notes.push('Off guard: like a sneak attack');
      else if (c.flank === 2) notes.push('From behind +25%');
      else if (c.flank === 1) notes.push('Flank +10%');
      if (c.highground) notes.push('High ground +15%');
      else if (c.dh >= 2 && c.physical) notes.push('Higher ground');
      if (c.combo) notes.push(`Combo ×${c.combo} +${c.combo * 12}%`);
      if (c.drawn) notes.push('Drawn blade +25%, +20% crit');
      if (c.steady) notes.push('Steady aim +10 acc, +10% crit');
      if (c.pierce) notes.push(`Bullet: ${Math.round(c.pierce * 100)}% of armour ignored`);
      if (c.closeUp) notes.push(`Close range +${Math.round(c.closeUp * 100)}%`);
      if (c.braced) notes.push(`Not moved +${Math.round(c.braced * 100)}%`);
      if (c.tight) notes.push(`Too close for a rifle: −${c.tight} accuracy`);
      if (c.gun?.spread && !ab.aoe && !ab.line) { const n = this.units.filter((v) => v !== t && v.alive && this.hostile(u, v) && cheb(v.x, v.z, t.x, t.z) <= 1).length; if (n) notes.push(`${n} more beside it take ${Math.round(c.gun.spread * 100)}%`); }
      if (c.gun?.again) notes.push('A critical hit fires again');
      if (c.physical && u.s.heft) notes.push(...this.heftNotes(u, t, ab));
      if (c.gun?.kick) notes.push(`May throw it back (${Math.round(c.gun.kick * 100)}%)`);
      if (u.fury >= 5) notes.push(`Fury +${Math.round(u.fury * 0.4)}%`);
      if (c.focus) notes.push('Focused +20%');
      notes.push(...(c.uqNotes || []));
      if (this.has(t, 'stood') && this.uqHas(t, 'dwarf') && c.physical) notes.push('Rooted dwarf: Defence +30%');
      if (!ab.sever) {
        if (t.luck > 0 && this.hostile(u, t)) notes.push('Lucky Star: the first blow that lands misses');
        { const ms = !c.physical && this.talent(t, 'mana_sight'); if (ms) notes.push(`Mana Sight: −${ms > 1 ? 25 : 15}%`); }
        if (t.shield && t.traits.has('block') && c.physical) { const fx2 = Math.sign(u.x - t.x), fz2 = Math.sign(u.z - t.z); if (fx2 * t.fx + fz2 * t.fz > 0) notes.push(`Shield may block (${Math.round(100 * stackChance(this.has(t, 'guard') || this.has(t, 'defend') ? 0.4 : 0.25, traitN(t, 'block')))}%)`); }
        { const rf = this.tkReflectOdds(u, t, ab, id); if (rf) notes.push(`Raincheck: ${Math.round(rf * 100)}% it comes back at you`); }
        if (this.hostile(u, t)) notes.push(...this.taNotes(u, t, ab, id));
        if (t.traits.has('deflect') && isWeaponShot(u, ab, id, t) && !u.s.gun) notes.push(`May deflect (${Math.round(100 * stackChance(0.3, traitN(t, 'deflect')))}%)`);
        if (this.has(t, 'guard') && c.physical && cheb(u.x, u.z, t.x, t.z) <= 1) notes.push('On guard: likely counter');
        if (t.s.nullify && u.lvl < t.s.nullify && c.physical) { k = 0; notes.push('Too weak to pierce its defences'); }
        if (ab.tier && t.s.spellImmune >= ab.tier) { k = 0; notes.push('Immune to this tier'); }
      }
      const hits = MK.FIRE.has(id) ? MK.hull(this,u).hits : ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : (this.burstOf(u, t, ab, id)?.burst || ab.hits || 1);
      { const b = this.burstOf(u, t, ab, id); if (b) { k *= b.burstK; notes.push(`${b.burst} shots`); } }
      const min = Math.max(k ? 1 : 0, Math.round(c.lo * k * 0.9)) * hits, max = Math.round(c.hi * k * 1.1 * hits);
      if (this.infFar(u, t, ab)) return { chance: Math.round(c.chance), min: 0, max: 0, crit: 0, hits, lethal: false, maybe: false, notes: ['Out of reach: nothing gets there (Slower and Slower)'] };
      const lent = !ab.aoe && !ab.line && !ab.cone && this.hostile(u, t) && this.infLender(u, t);
      if (lent && this.infKeeps(u, lent, ab)) return { chance: Math.round(c.chance), min: 0, max: 0, crit: 0, hits, lethal: false, maybe: false, notes: [`It goes to ${lent.name} instead, and Infinity stops it (Lends You the Gap)`] };
      if (t.inf && this.hostile(u, t) && this.has(t, 'infinity')) { // (rpg/infinity.js)
        const past = this.infPast(u, t, ab);
        if (past) notes.push(`Goes through Infinity: ${past}`);
        else return { chance: Math.round(c.chance), min: 0, max: 0, crit: 0, hits, lethal: false, maybe: false, stopped: [min, max], notes: ['Infinity stops the damage, until something removes it', ...(ab.status || []).map(([sid, ch]) => `${STATUS_NAMES[sid] || sid} ${Math.round(ch * 100)}%`)] };
      }
      if (c.physical && this.tkDom && !ab.tk) notes.push(this.tkHeldNote(u, t)); // Trap Trick's card
      if (ab.push) notes.push(`Knockback ${ab.push}`);
      for (const [sid, ch] of ab.status || []) notes.push(`${STATUS_NAMES[sid] || sid} ${Math.round(ch * 100)}%`);
      return { chance: Math.round(c.chance), min, max, crit: Math.round(c.critChance), hits, lethal: min >= t.hp, maybe: max >= t.hp, notes: notes.filter(Boolean) };
    } finally { [u.x, u.z, u.fx, u.fz] = save; }
  }
  // Free strikes and overwatch shots a path would provoke (for the move preview).
  pathThreats(u, path) {
    const out = [];
    if (u.traits.has('slippery') || this.has(u, 'hidden') || this.infGhost(u)) return out;
    for (let i = 1; i < path.length; i++) {
      const [px, pz] = path[i - 1], [x, z] = path[i];
      for (const h of this.units) {
        if (!h.alive || h === u || !this.hostile(h, u) || !this.hostile(u, h) || this.disabled(h)) continue;
        if ((h.reacted || 0) < traitN(h, 'zoc') && (!h.s.ranged || h.s.both) && cheb(h.x, h.z, px, pz) <= 1 && cheb(h.x, h.z, x, z) > 1 && !out.some((o) => o.uid === h.uid)) out.push({ uid: h.uid, kind: 'zoc', at: i });
        if (this.has(h, 'overwatch') && cheb(h.x, h.z, x, z) <= this.shotRange(h, h.x, h.z, x, z) && this.los(h.x, h.z, x, z) && !out.some((o) => o.uid === h.uid)) out.push({ uid: h.uid, kind: 'overwatch', at: i });
      }
      for (const h of this.wardens(u, px, pz, x, z)) if (!out.some((o) => o.uid === h.uid)) out.push({ uid: h.uid, kind: 'ward', at: i });
    }
    return out;
  }

  // Apply damage after resistances. Returns damage dealt (negative-energy healing returns 0).
  // o.grown: harm that is a share of a blow already dealt (an arc, a lash back), which the long fight has grown once
  damage(t, amount, dtype, src, o = {}) {
    if (amount > 0 && !o.grown && !o.execute) amount *= this.ramp;
    if(!o.sever && t.insideFrame && t.alive && amount>0){
      const shock=MK.intercept(this,t,amount);
      if(!shock)return amount;
      amount=shock; dtype='true'; o={env:true};
    }
    if (!t.alive) return 0;
    // one the other side would have alive (u.spare: game/treasury.js, Pandora's Actor with the Treasury in him) is not
    // killed by what lingers on him (poison, fire, bleeding): only by a blow someone chose to strike at him
    if (o.dot && t.spare && amount >= t.hp) amount = Math.max(0, t.hp - 1);
    // the world's difficulty (rpg/difficulty.js): a foe's harm, on every blow, spell and lingering hurt it deals another
    if (src?.foeK && src !== t && amount > 0) amount *= src.foeK;
    if (!o.dot && !o.env) this.ctrMark(src, t, false); // struck at by an attack in progress: it may answer once it is over (act)
    if (o.text) this.emit({ type: 'text', text: o.text });
    // Elements meeting water: lightning arcs and stuns, fire turns to steam, frost freezes.
    let shock = false, freeze = false;
    if (!o.dot && this.has(t, 'wet')) {
      if (dtype === 'lightning') { amount *= 1.5; shock = true; }
      else if (dtype === 'fire') { amount *= 0.6; this.unstat(t, 'wet'); this.emit({ type: 'react', react: 'steam', uid: t.uid, text: `Steam bursts off ${t.name}: the water dulls the fire.` }); }
      else if (dtype === 'cold' && !t.immune.includes('frozen')) freeze = true;
    }
    if (!o.sever) {
      if (dtype !== 'true' && dtype !== 'poison' && dtype !== 'bleed') {
        if (t.s.nullify && src && src.lvl < t.s.nullify && !o.dot && !o.spell && !o.env) { this.emit({ type: 'immune', uid: t.uid, text: `${src.name}'s attack has no effect on ${t.name}. (Its power is too low to pierce ${t.name}'s defences.)` }); return 0; }
        if (o.spell && o.tier && t.s.spellImmune >= o.tier && !this.pen) { this.emit({ type: 'immune', uid: t.uid, text: `The spell dissolves against ${t.name}'s magic immunity.` }); return 0; }
      }
      let r = t.resist?.[dtype];
      if (dtype === 'poison' && t.immune.includes('poison')) r = 0;
      if (dtype === 'bleed' && t.immune.includes('bleed')) r = 0;
      if (r != null) {
        if (r < 0) { this.heal(t, Math.round(amount * -r), src, true); this.emit({ type: 'text', text: `${t.name} drinks in the ${dtype} energy.` }); return 0; }
        amount *= r;
      }
      if (this.has(t, 'fortress')) amount *= 0.5;
      if (dtype !== 'true') amount *= this.arTaken(t, src, o, dtype); // hardened, or covered by a friend (rpg/arts.js)
      if (this.has(t, 'mist') && dtype !== 'true' && !o.dot && !o.env) amount *= o.spell ? 0.6 : 0.25; // Shalltear's Mist Form
      if (o.spell && this.talent(t, 'mana_sight')) amount *= this.talent(t, 'mana_sight') > 1 ? 0.75 : 0.85; // Mana Sight (Born Talent): seen coming
      if (this.wingCut === t) amount *= 0.75; // Sheltering Wings: the wings take a quarter
      if (this.has(t, 'ward_' + dtype)) amount *= 0.5; // a ward against this kind of harm (Flame Resistance, Anti-Evil Protection...)
      if (dtype !== 'true') amount *= this.worshipGuard(t); // kneeling in prayer, beside one who kneels, on sanctuary (rpg/worship.js)
    }
    if (this.bq && !o.bq && !o.sever) { amount = this.bqDamage(t, amount, dtype, src, o); if (amount <= 0) { this.bqFlush(); return 0; } } // a guardian's rules (rpg/bossrules.js)
    amount = Math.round(amount);
    if (amount <= 0) { this.emit({ type: 'immune', uid: t.uid, text: `${t.name} is unaffected.` }); return 0; }
    // Infinity (rpg/infinity.js): what is on him already (poison, fire, a wound) is past it
    if (this.infOut && !o.dot && this.infFar(src, t, ABILITIES[o.ab], o)) { if (this.bq) this.bqFlush(); return 0; } // (where nothing gets to: Slower and Slower)
    if (t.inf && !o.dot && this.infStop(src, t, ABILITIES[o.ab], o, amount, dtype)) { if (this.bq) this.bqFlush(); return 0; }
    if (t.inf && src !== t && this.has(t, 'infinity')) {
      const dry = o.dot && (this.has(t, 'infall') ? 'Infinite Distance' : this.has(t, 'infdry') && ['fire', 'poison', 'bleed'].includes(dtype) ? 'Umbrella, Unnecessary' : null);
      if (dry) { this.emit({ type: 'immune', uid: t.uid, text: `The ${{ fire: 'burning', bleed: 'bleeding' }[dtype] || dtype} does not reach ${t.name}. (${dry})` }); return 0; }
      const pin = o.dot ? null : this.infPinOf(t, ABILITIES[o.ab]);
      if (pin) { if (this.bq) this.bqFlush(); this.infHurts(t, pin, amount, 'true'); return 0; } // (Pinned to the Air)
      if (!o.dot && this.art(t, 'infPast')) amount = Math.max(1, Math.round(amount * (1 - this.art(t, 'infPast')))); // (what goes straight through it: Half, and Half Again)
    }
    const sh = this.stat(t, 'shield');
    if (!o.sever && sh && sh.value > 0) {
      const ab = Math.min(sh.value, amount);
      sh.value -= ab; amount -= ab;
      this.emit({ type: 'absorb', uid: t.uid, amount: ab });
      if (sh.value <= 0) t.statuses = t.statuses.filter((s) => s !== sh);
      if (amount <= 0) { if (this.bq) this.bqFlush(); return 0; }
    }
    if (!o.sever && this.uqShed(t, amount, o)) return 0; // a lizardman's Shed Tail
    if (t.inf && !o.dot && amount >= t.hp && this.infSaves(src, t, ABILITIES[o.ab], o)) { this.infStop(src, t, ABILITIES[o.ab], o, amount, dtype); if (this.bq) this.bqFlush(); return 0; } // Once Was Enough (rpg/infinity.js)
    if (!o.sever && this.taSave(t, amount, dtype, src, o)) { if (this.bq) this.bqFlush(); return 0; } // Time Reverse, Hermes Trismegistus (rpg/tombarts.js)
    t.hp -= amount;
    t.statuses = t.statuses.filter((s) => s.id !== 'sleep' && s.id !== 'charm' || o.dot || s.held); // a blow wakes them (not a succubus's hold)
    // Intercession (a Spiritualist's prayer): held back from death at 1 HP while it lasts
    const held = t.hp <= 0 && this.has(t, 'intercede') && !t.ecl; // (ecl: nothing keeps Hellsing up in Eclipse Form, holdsOn)
    if (held) t.hp = 1;
    const dmgEv = { type: 'damage', uid: t.uid, amount, crit: !!o.crit, dtype, src: src?.uid, flank: o.flank || 0, sneak: !!o.sneak, env: !!o.env, kill: t.hp <= 0 && (!(t.undying > 0) || !!t.ecl),
      text: `${t.name} takes ${amount}${o.crit ? ' (critical)' : ''} ${dtype === 'true' ? '' : dtype + ' '}damage.` };
    this.emit(dmgEv);
    if (held) this.emit({ type: 'callout', uid: t.uid, label: 'Interceded', text: `Something holds ${t.name} back from death. (Intercession)` });
    if (t.casting) this.superHurt(t, amount); // enough of it breaks a super-tier spell being cast (rpg/supercast.js)
    if (dtype === 'negative' && amount > 0 && this.uqHas(t, 'dhampir')) t.otherHalf = (t.otherHalf || 0) + amount * 0.25; // (Between Two Bloods: rpg/revenant.js hsStartTurn)
    this.uqHurt(t); // Blood Pool, Molt
    if (this.bq) {
      // a guardian's rules: one kept standing at 0 HP (the Cinder Crown, the Coil's tail, Snickerglass playing dead)
      if (t.hp <= 0 && this.bqSave(t, src, o)) { dmgEv.kill = false; this.bqFlush(); return amount; }
      this.bqHurt(t); this.bqFlush();
    }
    if (t.hp <= 0 && this.holdsOn(t, dmgEv)) return amount;
    const ruin = this.uqRuinOf(t, src, amount, o); // Wings of Ruin: paid back once the blow is done (rpg/racial.js)
    if (t.hp <= 0) this.kill(t, src);
    if (ruin) this.uqRuin(ruin, src, amount);
    if (t.morph && t.alive && !t.morphed && t.hp <= t.maxHp * t.morph.at) this.morph(t);
    this.addFury(t, 6);
    if (t.s.art?.thorns) this.arThorns(t, src, amount, o);
    this.knHurt(t, src, o, amount); // (rpg/knacks.js)
    this.arHurt(t, src, dtype, o); // Never the Same Way Twice; an old feud's wound (rpg/arts.js)
    this.genHurt(t, src, amount, dtype, o); // (Mahoraga's own: rpg/general.js)
    if (dtype === 'fire' && !o.dot && !o.env && this.groundAt(t.x, t.z)?.type === 'brambles') this.ignite(t.x, t.z, src);
    if (shock && t.alive) {
      if (this.rng.chance(0.4)) this.applyStatus(src || t, t, 'stun', 1, 1);
    }
    if (shock && !o.arc) {
      for (const v of this.units) {
        if (v === t || v === src || !v.alive || !this.has(v, 'wet') || cheb(v.x, v.z, t.x, t.z) > 1) continue;
        this.emit({ type: 'arc', uid: v.uid, from: t.uid, text: `Lightning arcs through the water into ${v.name}!` });
        this.damage(v, Math.round(amount * 0.5), 'lightning', src, { arc: true, spell: o.spell, grown: true });
      }
    }
    if (freeze && t.alive) {
      this.unstat(t, 'wet');
      if (this.tkTurned(src, t, 'frozen', 1)) { /* it is the other way round in the Wonder Garden */ } else if (this.genHad(t, 'frozen')) this.genShrug(t, 'frozen'); else if (!t.boss || this.rng.chance(0.4)) { this.genHas(t, 'frozen'); t.statuses.push({ id: 'frozen', turns: 1, src: src?.uid }); this.emit({ type: 'status', uid: t.uid, status: 'frozen', text: `${t.name}, soaked through, freezes solid!` }); if (t.worship) this.worshipShaken(t, 'frozen'); }
    }
    return amount;
  }
  // A second form that breaks loose when the unit is hurt badly enough (Shalltear's Blood Frenzy): a new model, harder
  // hits, a longer stride and a thirst that heals her with every blow.
  morph(t) {
    const M = t.morph, b = M.boost || {};
    t.morphed = true;
    if (M.model) t.model = M.model;
    if (b.dmg) t.s.dmg = t.s.dmg.map((v) => v * b.dmg);
    if (b.move) t.s.move += b.move;
    if (b.acc) t.s.acc += b.acc;
    if (b.eva) t.s.eva += b.eva;
    if (b.drain) t.s.drain = (t.s.drain || 0) + b.drain;
    if (b.cleanse) t.statuses = t.statuses.filter((s) => !['stun', 'sleep', 'charm', 'fear', 'slow', 'frozen'].includes(s.id));
    this.emit({ type: 'morph', uid: t.uid, model: t.model, label: M.label, col: M.col, text: M.text });
  }
  heal(t, amount, src, quiet = false) {
    if (!t.alive || amount <= 0) return 0;
    if (this.has(t, 'feudwound')) { if (!quiet) this.emit({ type: 'text', text: `The wound in ${t.name} will not close: it was dealt by an old enemy.` }); return 0; }
    if (this.has(t, 'rot')) { if (!quiet) this.emit({ type: 'text', text: `The rot in ${t.name}'s wounds will not let them close. (Rotting Bite)` }); return 0; }
    if (this.hsShut(t)) { if (!quiet) this.emit({ type: 'text', text: `Nothing but blood heals ${t.name} in Eclipse Form.` }); return 0; }
    if (this.hsDom && this.hsDomLive()) amount = Math.max(1, Math.round(amount * PURGATORY.heal)); // (rpg/revenant.js)
    // Festering (the anti-heal ailment): every heal restores half
    if (this.has(t, 'fester')) amount = Math.max(1, Math.round(amount * FESTER_HEAL));
    if (t.s.art?.healUp) amount = Math.round(amount * (1 + t.s.art.healUp));
    const before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + amount);
    const got = t.hp - before;
    if (got > 0) this.emit({ type: 'heal', uid: t.uid, amount: got, text: quiet ? null : `${t.name} recovers ${got} HP.` });
    if (!quiet) this.knHeal(t, src, got);
    if (src?.traits?.has('overheal') && !quiet && amount > got) {
      const cap = Math.round(t.maxHp * 0.3), sh = this.stat(t, 'shield');
      const ward = Math.min(Math.round((amount - got) * 0.5), cap - (sh?.value || 0));
      if (ward > 0) {
        if (sh) { sh.value += ward; sh.turns = Math.max(sh.turns, 3); } else t.statuses.push({ id: 'shield', turns: 3, value: ward, src: src.uid });
        this.emit({ type: 'ward', uid: t.uid, amount: ward, text: `A divine ward forms around ${t.name} (${ward}).` });
      }
    }
    return got;
  }
  // Raise Dead, Resurrection: an ally of u who fell in this fight and lies at (x,z). Not a summoned thing (it is gone
  // when it falls), and not one whose body is no longer there (Animate Dead took it for the other side).
  fallenAt(u, x, z) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      if (c.x !== x || c.z !== z || !c.uid || c.side !== u.side) continue;
      const v = this.units.find((w) => w.uid === c.uid && !w.alive && !w.summoner && !w.left && !w.lost && w.side === u.side); // (lost: fell in Eclipse Form)
      if (v && this.revivePlace(x, z)) return v;
    }
    return null;
  }
  // where one raised at (x,z) stands: where they fell, or beside it if someone stands there now
  revivePlace(x, z) {
    if (this.free(x, z)) return [x, z];
    for (const [dx, dz] of DIRS8) if (this.free(x + dx, z + dz)) return [x + dx, z + dz];
    return null;
  }
  reviveCells(u, ab, fx, fz) {
    const [, mx] = this.abilityRange(u, ab), out = [];
    for (const c of this.corpses) if (cheb(fx, fz, c.x, c.z) <= mx && !out.some(([x, z]) => x === c.x && z === c.z) && this.fallenAt(u, c.x, c.z)) out.push([c.x, c.z]);
    return out;
  }
  reviveHp(v, ab) { return Math.max(1, Math.round(v.maxHp * Math.min(1, ab.revive))); }
  // Back on their feet where they fell, with a share of their health (all of it from Resurrection), their spells and
  // ailments gone, and at the back of the turn order. Out of battle the same spells mend a fall's wound (game.js).
  revive(u, ab, x, z) {
    const v = this.fallenAt(u, x, z), at = v && this.revivePlace(x, z);
    if (!v || !at) return false;
    const ci = this.corpses.findLastIndex((c) => c.uid === v.uid && c.x === x && c.z === z);
    if (ci >= 0) this.corpses.splice(ci, 1);
    v.alive = true; v.x = at[0]; v.z = at[1];
    v.hp = this.reviveHp(v, ab);
    v.statuses = []; v.combo = null; v.ct = 0; v.acted = false; v.moved = false; v.extraMove = 0; v.worship = null; v.casting = null;
    this.emit({ type: 'revive', uid: v.uid, src: u.uid, x: v.x, z: v.z, amount: v.hp, text: ab.revive >= 1 ? `${v.name} rises again, whole.` : `${v.name} rises again, weak but standing.` });
    return true;
  }
  // True Immortality (a vampire with every vampire racial class at max: data/abilities.js): once a battle it dies and
  // rises at once with full HP, its spells and skills gone for the rest of the fight (canUse, useItem: u.risen)
  riseImmortal(t) {
    if (t.dissolved || t.left || t.stowed) return false;
    t.immortal = 0; t.risen = true;
    if (t.worship) this.endWorship(t); // what it was gathering dies with it
    if (t.casting) this.superStop(t);
    this.emit({ type: 'death', uid: t.uid, text: `${t.name} falls.` });
    t.hp = t.maxHp; t.alive = true;
    t.statuses = [{ id: 'risen', turns: 999 }]; t.combo = null;
    this.emit({ type: 'revive', uid: t.uid, src: t.uid, x: t.x, z: t.z, amount: t.hp, label: 'True Immortality',
      text: `${t.name} rises again with full HP! (True Immortality: no spells or skills for the rest of the battle)` });
    return true;
  }
  // What keeps someone up when they should have died, or brings them straight back: Paradox (once), the cat's Nine
  // Lives, Undying (1 HP). ev: the harm as it was told of, which did not kill after all. True Immortality is in kill.
  // (Eclipse Form, the owner's rule: whoever falls in it stays down. Nothing holds them up, and nobody raises them.)
  holdsOn(t, ev = null) {
    if (t.ecl) return false;
    if (this.hsSave(t) || this.tkSave(t) || this.catSave(t) || this.genSave(t, ev)) { if (ev) ev.kill = false; return true; } // (rpg/trickery.js)
    if (!(t.undying > 0)) return false;
    t.undying--; t.hp = 1; if (ev) ev.kill = false;
    this.emit({ type: 'text', uid: t.uid, text: `${t.name} refuses to fall! (Undying${t.undying ? `: ${t.undying} more this battle` : ''})` });
    return true;
  }
  // Death itself, not a blow: instant death, the clock run out, a banishing. No shield, ward or level takes anything off
  // it. What keeps the dying up still does (the owner's rule: "instant death can't kill through passives like that, but
  // it does trigger the passives"): they are left with what it leaves them, and it is spent. True if t is dead.
  endLife(t, src, o = {}) {
    if (!t.alive) return true;
    const held = this.has(t, 'intercede') && !t.ecl, ev = { type: 'damage', uid: t.uid, amount: Math.max(1, Math.round(t.hp)), dtype: o.dtype || 'negative', src: src?.uid, flank: 0, kill: !held && (!(t.undying > 0) || !!t.ecl), text: o.text || `${t.name}'s life simply ends.` };
    t.hp = held ? 1 : 0;
    this.emit(ev);
    if (held) { this.emit({ type: 'callout', uid: t.uid, label: 'Interceded', text: `Something holds ${t.name} back from death. (Intercession)` }); return false; }
    if (this.bq) { const up = this.bqSave(t, src, { execute: true }); this.bqFlush(); if (up) { ev.kill = false; return false; } } // a guardian's rules (rpg/bossrules.js)
    if (this.holdsOn(t, ev)) return false;
    this.kill(t, src);
    return !t.alive;
  }
  kill(t, src) {
    if (t.immortal > 0 && !t.ecl && this.riseImmortal(t)) return; // True Immortality: it falls, and rises at once
    if (src === t && this.mirrorBy) src = this.mirrorBy; // felled by its own attack off Trap Trick's umbrella: hers (tkReflect)
    if (t.worship) this.endWorship(t); // a prayer or chant dies with the one who gathered it
    if (t.casting) this.superStop(t); // and a super-tier spell with its caster
    this.uqDying(t); // the swallowed spill out, a ghost is thrown out, a rider gets down (rpg/racial.js)
    t.alive = false; t.hp = 0;
    this.emit({ type: 'death', uid: t.uid, text: `${t.name} falls.` });
    // one raised (Raise Dead) and cut down again is not worth its experience, loot or a loss to its army twice
    const first = !t.fellOnce; t.fellOnce = true;
    if (t.side === 'enemy' && first) {
      // a person fighting as a character (a rival adventurer) has no monster's loot table: what they carry is
      // settled by whoever started the fight (game/dialogue.js). In a battle of the war only what the party kills
      // is theirs to strip; the army has the rest, and the party learns a little from watching it fall.
      const ours = !this.war || !!(src && src.side === 'ally' && (src.controlled || src.summoner || src.kind === 'char'));
      t.ours = ours; // game.js endBattle: the experience of a kill the army made is the party's only in part
      if (!t.summoner && t.mid) {
        this.xpPool += (monsterXP(t.mid, t.lvl) || 0) * (ours ? 1 : 0.35);
        if (ours && !t.noLoot) { const l = rollLoot(this.rng, t.mid, this.lootK || 1); this.coinLoot += l.coin; this.itemLoot.push(...l.items); this.setLoot(t); }
      }
      if (ours && !t.summoner && !t.noLoot) for (const id of t.carries || []) this.itemLoot.push([id, 1]); // the story's gear it had on it
      if (t.carries) t.carries = [];
    }
    if (this.war && t.side !== 'neutral' && first) this.warLoss(t);
    if (!t.summoner && !t.dissolved) this.corpses.push({ x: t.x, z: t.z, name: t.name, mid: t.mid, lvl: t.lvl, side: t.side, uid: t.uid });
    this.heftFall(t); // a scythe's harvest (rpg/twohands.js)
    this.uqKill(t, src); // Warpath, Soul Harvest, Brain Feast, Reassemble
    this.tkKill(t); // a hat comes home (rpg/trickery.js)
    if (this.jjDom?.uid === t.uid) this.jjEnd();
    this.hsKill(t); // what gets up beside the dead in Purgatory (rpg/revenant.js)
    if (this.bq) this.bqKill(t, src); // a guardian's rules (rpg/bossrules.js)
    if (src && src.kind === 'char') {
      const d = src.deeds;
      d.kills = (d.kills || 0) + 1;
      if (t.tags.includes('undead')) d.kills_undead = (d.kills_undead || 0) + 1;
      if (t.tags.includes('beast')) d.kills_beast = (d.kills_beast || 0) + 1;
      if (t.tags.includes('human') || t.tags.includes('demihuman')) d.kills_human = (d.kills_human || 0) + 1;
      if (t.boss) d.boss_kills = (d.boss_kills || 0) + 1;
      if (src.hp / src.maxHp < 0.3) d.low_hp_kills = (d.low_hp_kills || 0) + 1;
      if (src.lastSneak) d.sneak_kills = (d.sneak_kills || 0) + 1;
      if (t.side === 'neutral') d.murders = (d.murders || 0) + 1;
    }
    if (src) src.lastSneak = false;
    if (src && src === this.cur && src.alive && src.traits.has('opportunist') && t.side !== 'neutral') {
      src.extraMove = Math.max(src.extraMove || 0, this.moveRange(src));
      const copies = traitN(src, 'opportunist');
      const again = src.acted && !src.oppActs;
      let recovered = 0;
      if (again) {
        src.oppActs = 1;
        src.acted = false;
        if (copies > 1) {
          const amount = Math.max(1, Math.round(src.maxSp * (copies - 1) * 0.02));
          recovered = Math.min(amount, src.maxSp - src.sp);
          src.sp += recovered;
        }
      }
      const bonus = recovered > 0 ? ` (+${recovered} SP)` : '';
      this.emit({ type: 'callout', uid: src.uid, label: 'Opportunist', text: again ? `${src.name} can move and act again. (Opportunist ×${copies})${bonus}` : `${src.name} can move again. (Opportunist)` });
    }
    if (src?.s.art) this.arKill(src);
    this.knKill(t, src); // (rpg/knacks.js)
    if (src && src.s.killHeal) this.heal(src, Math.round(src.maxHp * src.s.killHeal), src);
    // Vengeful (personality): the fall of anyone on their side drives them on
    if (!t.summoner && t.side !== 'neutral') for (const a of this.units) if (a.alive && a !== t && a.side === t.side && a.s.avenge) {
      this.applyStatus(a, a, 'atk_up', 1, 3, a.s.avenge);
      this.emit({ type: 'callout', uid: a.uid, label: 'Vengeance', text: `${a.name} swears vengeance for ${t.name}! (+${Math.round(a.s.avenge * 100)}% damage, 3 turns)` });
    }
    // A Death Knight's victims rise as squire zombies.
    if (src && (src.mid === 'death_knight' || src.squires) && t.tags.includes('humanoid') && !t.tags.includes('undead')) {
      const z = unitFromMonster('squire_zombie', src.side, { lvl: Math.max(5, t.lvl), summoner: src.uid, summonTurns: 99 });
      z.x = t.x; z.z = t.z; z.ct = 0;
      this.add(z);
      this.emit({ type: 'summon', uid: z.uid, unit: z, text: `${t.name} rises again as a squire zombie!` });
    }
    // Victim, Guardian of the Eighth Floor: its death is itself a weapon. Everyone hostile to it nearby is bound where
    // they stand (rooted and slowed; a boss throws it off half the time). (That its death binds is the books'; the
    // reach, how long, and what it does in a fight here, are this game's.)
    const DB = t.mid && MONSTERS[t.mid]?.deathBind;
    if (DB) {
      const bound = [];
      for (const v of this.units) if (v.alive && this.hostile(t, v) && Math.max(Math.abs(v.x - t.x), Math.abs(v.z - t.z)) <= DB.r) {
        const ab = { irresistible: true, superTier: true };
        if (this.applyStatus(t, v, 'root', 1, DB.turns, 0, ab)) { this.applyStatus(t, v, 'slow', 1, DB.turns, 0, ab); bound.push(v.name); }
      }
      this.emit({ type: 'text', uid: t.uid, text: bound.length ? `As ${t.name} dies, threads of pink light run out of it into everyone round it: ${bound.join(', ')} ${bound.length === 1 ? 'is' : 'are'} bound where they stand.` : `As ${t.name} dies, threads of pink light run out of it, and find nobody near enough to hold.` });
    }
    // Summons vanish with their master (an empty armour he moved falls still: data/monsters.js hollow)
    for (const v of this.units) if (v.alive && v.summoner === t.uid && (v.summonTurns < 90 || v.bound)) { v.alive = false; this.emit({ type: 'vanish', uid: v.uid, text: MONSTERS[v.mid]?.hollow ? `${v.name} falls still, an empty suit of armour with no one to move it.` : `${v.name} vanishes.` }); }
  }

  // What the attribute points u has spent on what ab works with add to the harm it does (character.js TRAIN), read as
  // spellPower and attackCalc read the power itself: Intelligence for a spell, the weapon's own attribute for a blow.
  trainOf(u, ab) {
    const T = u.s.train;
    if (!T) return 0;
    const st = ab?.stat;
    if (st !== 'matk' && st !== 'heal' && st !== 'tatk' && ab?.kind !== 'heal') return T.hit || 0; // (kind heal: mending that burns the undead)
    if (ab.school === 'trick') return T.tatk || 0;
    if (ab.school === 'worship') return T.worship || 0;
    if (ab.best) { const s = u.s, m = this.arBest(u); return (m === s.matk ? T.matk : m === s.natk ? T.natk : m === s.heal ? T.heal : m === s.pres ? T.pres : T.hit) || 0; }
    if (st === 'heal' || ab.school === 'divine') return T.heal || 0;
    if (ab.school === 'nature' || ab.school === 'spirit') return T.natk || 0;
    if (ab.school === 'song') return T.pres || 0;
    return T.matk || 0;
  }
  // The power a spell works with: healing power for heals and divine spells, nature power (Wisdom) for nature
  // spells, spell power (Intelligence) for arcane and necromantic ones and for monsters' magic.
  spellPower(u, ab) {
    const emp = 1 + (this.stat(u, 'empower')?.value || 0); // Empowered: blood offered up, a mana core overdriven
    if (ab?.school === 'trick') return (u.s.tatk || 0) * emp; // Trap Trick's cards: Trick power (rpg/trickery.js)
    if (ab?.school === 'worship') return (u.s.worship || 0) * emp * (this.wl?.u === u ? this.wl.rap : 1); // a Spiritualist's: Worship power (Rapture as it lands)
    if (ab?.best) return this.arBest(u) * emp; // a race's or a craftsman's own: whatever they are best at (rpg/arts.js)
    if (ab?.stat === 'heal' || ab?.school === 'divine') return u.s.heal * emp;
    if (ab?.school === 'nature' || ab?.school === 'spirit') return (u.s.natk ?? u.s.matk) * emp;
    if (ab?.school === 'song') return (u.s.pres ?? u.s.matk) * emp * (ab.kind === 'heal' && u.traits?.has('harmony') ? HARMONY : 1); // a bard's songs: Presence (a harp's Harmony: healing songs)
    return u.s.matk * emp;
  }
  // What a status put on a foe is driven by, and what resists it: [power, resistance].
  // Spells: the caster's power in that tradition against magic defence. Weapon and body techniques: bodily
  // effects (stun, root, poison, bleed, blind, slow...) use the power of the weapon in hand against fortitude;
  // mind effects (fear, charm, sleep, taunts, demoralising) use presence against magic defence.
  statusOdds(src, t, id, ab) {
    if (!ab) return [src.s.matk, t.s.mdef]; // bombs, burning ground, collisions
    const muse = this.fallenMuse(src, t, id) ? FALLEN_MUSE.resist : 1;
    if (this.pen) { const [p, r] = this.statusOddsRaw(src, t, id, ab); return [p, r * 0.5 * muse]; } // Penetrate Magic
    const [p, r] = this.statusOddsRaw(src, t, id, ab);
    return [p, r * muse];
  }
  // Song of the Fall (a Fallen Angel Bard's own, data/abilities.js fallen_muse): a charm on a hostile angel or human
  fallenMuse(src, t, id) {
    return id === 'charm' && !!src?.passives?.includes('fallen_muse') && (t.tags?.includes('angel') || t.tags?.includes('human')) && this.hostile(src, t);
  }
  // The odds a status lands on a foe, before the caster's Focus: the listed chance, by how the power behind it measures
  // up to what resists it; less on a boss, or on a foe far above the caster. A Bard's skills (ab.bardic: any a Bard
  // level can hold, character.js BARD_SKILLS) are a performance, and Presence counts for far more there: each point of
  // it over half again the foe's Magic Defence adds 2% of the listed chance, up to half as much again (never past 95%);
  // each point short of it takes 2% off, down to a third.
  landOdds(src, t, chance, id, ab) {
    const [pw, rs] = this.statusOdds(src, t, id, ab);
    let c = ab?.bardic ? chance * clamp(1 + (pw - rs * BARD_ODDS.over) / BARD_ODDS.per, BARD_ODDS.lo, BARD_ODDS.hi)
      : chance * clamp(1 - (rs - pw * 0.5) / 60, 0.35, 1.1);
    if (t.boss) c *= 0.4;
    if (t.lvl > src.lvl + 10) c *= 0.5;
    if (this.fallenMuse(src, t, id)) c *= FALLEN_MUSE.chance;
    if (src.s?.art || t.s?.art) c *= this.arOdds(src, t, id); // (rpg/arts.js)
    if (this.has(t, `res_${id}`)) c *= 0.5; // (poison, burning or bleeding, turned round in Wonderland)
    // a guarded mind (resist.mental below 1: an elf's, a Spellward Amulet's) turns charm, fear and sleep aside that much
    // more often; a dull one (above 1) less. 0 is immunity, handled before this (character.js derived)
    if (MIND.has(id) && this.hostile(src, t)) { const m = t.resist?.mental; if (m != null && m !== 1) c *= clamp(m, 0, 2); }
    return ab?.bardic ? Math.min(c, BARD_ODDS.cap) : c;
  }
  statusOddsRaw(src, t, id, ab) {
    const spell = ab.kind === 'spell' || ab.stat || (MAGIC_SCHOOL[ab.school] && (ab.mp || 0) > 0 && !ab.sp);
    if (spell && MAGIC_SCHOOL[ab.school]) return [this.spellPower(src, ab), t.s.mdef];
    if (MENTAL.has(id)) return [src.s.pres ?? src.s.matk, t.s.mdef];
    if (spell) return [Math.max(src.s.matk, src.s.natk ?? 0, src.s.heal ?? 0), t.s.mdef]; // racial and monster magic
    return [src.s.patk ?? src.s.matk, t.s.fort ?? t.s.mdef];
  }
  // whom u calls out when a skill of its own has it Taunt all round: every foe within CALL_OUT cells
  calledOut(u) { return this.units.filter((v) => v !== u && v.alive && !v.stowed && this.hostile(u, v) && cheb(v.x, v.z, u.x, u.z) <= CALL_OUT); }
  applyStatus(src, t, id, chance, turns, value, ab) {
    // a Taunt somebody has about themselves ("Come on, then"): it is every foe near them that must come at them. (It was
    // put on the one who called, and did nothing but harm.)
    if (id === 'taunt' && src && t === src) { let any = false; for (const v of this.calledOut(src)) if (this.applyStatus(src, v, 'taunt', chance, turns, value, ab)) any = true; return any; }
    if (id === 'taunt' && src && !this.hostile(src, t)) return false;
    if(t.insideFrame && BAD.has(id) && !['sleep','stun','fear','charm'].includes(id)){
      const f=MK.hull(this,t);
      if(f.immune.includes(id)||this.rng.float()>=chance)return false;
      f.statuses=f.statuses.filter(s=>s.id!==id);
      f.statuses.push({id,turns,value});
      return true;
    }
    if (!t.alive) return false;
    // Gojo's Infinite Distance and his Umbrella (rpg/infinity.js): stopped, or straight back to whoever threw it
    const shut = t.inf && src && src !== t && BAD.has(id) && this.hostile(src, t) && this.infShuts(src, t, ab);
    if (shut === 'gone') { if (!ab?.quiet) this.emit({ type: 'resist', uid: t.uid, text: `It stops in front of ${t.name}, and so does what came with it. (Infinite Distance)` }); return false; }
    if (shut === 'back') { if (!ab?.bounced && src.alive && this.applyStatus(t, src, id, chance, turns, value, { bounced: true })) this.emit({ type: 'callout', uid: t.uid, label: 'Umbrella', text: `${STATUS_NAMES[id] || id} was meant for ${t.name}. It lands on ${src.name}. (Umbrella, Unnecessary)` }); return false; }
    // a World Item's power (Downfall of Castle and Country): nothing resists it but another World Item. The target's
    // mind is taken: it changes sides for the rest of the battle and fights on its own, as Shalltear did
    if (ab?.worldPower && this.hostile(src, t)) {
      if (this.bearsWorldItem(t)) { this.emit({ type: 'immune', uid: t.uid, text: `The World Item ${t.name} bears turns the power aside.` }); return false; }
      t.statuses = t.statuses.filter((st) => !BAD.has(st.id));
      t.side = src.side; t.controlled = false; t.turned = src.uid; t.summoner = t.summoner || null;
      this.emit({ type: 'status', uid: t.uid, status: 'charm', text: `${t.name}'s mind is taken. ${t.name} fights for ${src.name}'s side until the battle ends.` });
      this.checkEnd();
      return true;
    }
    if (t.immune.includes(id) || (id === 'fear' && (this.has(t, 'rage') || this.has(t, 'dragon') || t.traits.has('relentless')))) {
      const told = `${t.uid}:${id}`; // (what a weapon carries rolls with every hit: that a foe is immune to it is said once a battle)
      if (BAD.has(id) && !(ab?.quiet && (this.toldImmune ||= new Set()).has(told))) { this.emit({ type: 'immune', uid: t.uid, text: `${t.name} is immune to ${STATUS_NAMES[id]?.toLowerCase() || id}.` }); if (ab?.quiet) this.toldImmune.add(told); }
      return false;
    }
    // an order only the weaker must obey (Command Mantra): nobody of level ab.below or more is held by it
    if (ab?.below && this.hostile(src, t) && t.lvl >= ab.below) { this.emit({ type: 'resist', uid: t.uid, text: `${t.name} is too strong to be ordered.` }); return false; }
    if (this.infOut && src && BAD.has(id) && this.infFar(src, t, ab)) { if (!ab?.quiet) this.emit({ type: 'resist', uid: t.uid, text: `It never gets to ${t.name}. (Slower and Slower)` }); return false; }
    // in her own Wonderland, half the debuffs a foe tries to put on Trap Trick come out as the opposite buff, whether or not
    // she would have resisted (rpg/trickery.js tkTurned); one that is only sometimes left is only tried that often, and of
    // those that would have landed just half do
    if (this.tkDom && src && TURNED[id] && this.hostile(src, t) && this.tkDomOwn(t)) {
      const tries = Math.min(1, chance ?? 1) * WONDERLAND.turn;
      if (this.tkTurned(src, t, id, turns, value, tries)) return false;
      chance *= (1 - WONDERLAND.turn) / (1 - tries);
    }
    if (this.genHad(t, id)) return this.genShrug(t, id, ab); // (rpg/general.js)
    if (this.has(t, 'wideawake') && ['stun', 'sleep', 'frozen'].includes(id) && this.hostile(src, t)) { if (!ab?.quiet) this.emit({ type: 'resist', uid: t.uid, text: `${t.name} is wide awake.` }); return false; }
    if (MIND.has(id) && this.has(t, 'mindward') && this.hostile(src, t)) { if (!ab?.quiet) this.emit({ type: 'resist', uid: t.uid, text: `${t.name}'s mind is guarded.` }); return false; }
    if (ab?.painting && this.hostile(src, t)) { // Depiction of Nature and Society: only a World Item turns it aside, and whoever bears one is not in it (taPaint)
      if (!this.rng.chance(chance)) return false;
    } else if (BAD.has(id) && this.hostile(src, t) && (ab?.superTier || ab?.irresistible)) { // the world itself bends: only the mightiest stand
      if (!this.rng.chance(chance * (t.boss ? 0.5 : 1))) { this.emit({ type: 'resist', uid: t.uid, text: `${t.name} resists.` }); return false; }
    } else if (BAD.has(id) && this.hostile(src, t)) {
      let c = this.landOdds(src, t, chance, id, ab);
      if (src.traits?.has('focus') && src === this.cur && !src.moved) c *= 1.25;
      if (ab?.bardic) c = Math.min(c, BARD_ODDS.cap);
      if (!this.rng.chance(c)) { if (!ab?.quiet) this.emit({ type: 'resist', uid: t.uid, text: `${t.name} resists.` }); return false; }
    }
    if (t.inf && src && BAD.has(id) && this.hostile(src, t) && this.infSifts(src, t, ab)) { this.emit({ type: 'callout', uid: t.uid, label: 'Sorts the Pebbles', text: `${STATUS_NAMES[id] || id} does not land on ${t.name}. (Sorts the Pebbles From the Knives, once a round)` }); return false; }
    if (id === 'infaway') this.infOut = true;
    value = this.statusAmount(src, value);
    if (value == null && SHARES.has(id)) value = 0.2; // (a share of Defence with none written would make every blow after it no number at all)
    // a virtuoso's songs ring on a turn longer; a spirit-bound shaman's curses cling a turn longer
    if (ab?.school === 'song' && src.traits?.has('virtuoso') && !BAD.has(id)) turns += 1;
    if (ab?.school === 'spirit' && src.traits?.has('spiritbound') && BAD.has(id)) turns += 1;
    // a drum's Resonance: the ills a song lays on a foe last a turn longer (never what takes them out of the fight);
    // a harp's Harmony: the regeneration a song gives is stronger
    if (ab?.school === 'song' && src.traits?.has('resonance') && BAD.has(id) && !SONG_LOCKS.has(id) && this.hostile(src, t)) turns += 1;
    if (ab?.school === 'song' && src.traits?.has('harmony') && id === 'regen' && value) value *= HARMONY;
    // a succubus's charms and sleeps (Beguiling) hold a turn longer, and a blow does not break them: they last every turn
    // they were given (damage). Never one meant to last the battle out (a World Item's charm is its own thing, above):
    // one held only for as long as a skill gives, never for good.
    const beguiled = (id === 'charm' || id === 'sleep') && src.beguile && this.hostile(src, t);
    if (beguiled) turns += src.beguile;
    const held = beguiled && turns <= HELD_MAX;
    if ((id === 'poison' || id === 'burn' || id === 'bleed') && value) value = Math.round((value + src.lvl * 0.4) * this.arDot(src, id));
    if (src.s?.art && BAD.has(id) && this.hostile(src, t)) turns += this.arTurns(src, id);
    const ex = this.stat(t, id);
    const fresh = this.isOpen(t); // (its own turn: or one of the turns open together, openTogether)
    if (ex) { ex.turns = Math.max(ex.turns, turns); ex.value = Math.max(ex.value || 0, value || 0); ex.src = src.uid; if (fresh) ex.fresh = true; if (held) ex.held = true; }
    else t.statuses.push({ id, turns, value, src: src.uid, fresh, ...(held ? { held: true } : {}) });
    this.genHas(t, id);
    if (id === 'infall') this.stat(t, id).over = (this.round || 1) + turns; // (counted in rounds: rpg/infinity.js infSync)
    this.emit({ type: 'status', uid: t.uid, status: id, text: `${t.name}: ${STATUS_NAMES[id] || id}.` });
    if (t.worship && BREAKS.has(id)) this.worshipShaken(t, id); // a prayer or chant broken (rpg/worship.js)
    this.knStatus(src, t, id);
    return true;
  }

  // An instant death (Death, True Death, Grasp Heart, Despair Aura V, Iä Shub-Niggurath): only the living, never a
  // boss. (owner's rule, for fairness) It turns on levels: ab.slay[0] is the spell's strength, and the chance is
  // ab.slay[0] × SLAY.even against a foe of the caster's own level, SLAY.per more for every level the caster has over
  // them (and as much less for every level under), up to SLAY.max. So Grasp Heart (0.5) lands 15% of the time on an
  // equal, 50% on one 20 levels down, 85% on one 40 down, and never on one 9 or more levels up. A strong will takes
  // a little off (to 70%), a weak one adds a little (to 110%).
  // With the Goal of All Life Is Death behind the caster (the eclipse status; Ainz's, data/tombkits.js) it takes the
  // undead, constructs and the immune too, and twice as likely: only a boss at the plain odds, and still nobody who
  // bears a World Item. Whoever it does not kill then dies a few rounds later (taClockOn). (eclipse: ask as if it were on.)
  slayOdds(u, t, ab, eclipse = this.has(u, 'eclipse')) {
    if (!ab?.slay || this.bearsWorldItem(t)) return 0;
    if (!eclipse && (t.boss || t.tags.includes('undead') || t.tags.includes('construct') || t.immune.includes('death'))) return 0;
    const [pw, rs] = this.statusOdds(u, t, 'slay', ab);
    const lv = clamp(SLAY.even + SLAY.per * ((u.castL ?? u.lvl) - t.lvl), 0, SLAY.top);
    return clamp(ab.slay[0] * lv * clamp(1 - (rs - pw * 0.5) / 60, 0.7, 1.1) * (eclipse && !t.boss ? 2 : 1), 0, SLAY.max);
  }
  trySlay(u, t, ab, id) {
    const c = this.slayOdds(u, t, ab), clock = this.has(u, 'eclipse'); // (it leaves a clock on whoever it does not kill: rpg/tombarts.js)
    if (c <= 0) { if (clock) this.taClockOn(u, t, id); return false; }
    if (!this.rng.chance(c)) { this.emit({ type: 'resist', uid: t.uid, text: `${t.name} clings to life.` }); if (clock) this.taClockOn(u, t, id); return false; }
    if (t.inf && this.infSaves(u, t, ab)) return false; // Once Was Enough
    const text = `${t.name}'s life is simply ended.`;
    if (t.insideFrame) { this.emit({ type: 'text', text }); this.damage(t, t.hp + 999, 'true', u, { execute: true }); } // (the suit is what it touches)
    else this.endLife(t, u, { text });
    return true;
  }
  // Call of the Wild (a dark elf's): the beast of the land fought on (rpg/racial.js wildBeastFor)
  wildSummon(u, sm) { return sm?.wild ? { ...sm, id: wildBeastFor(this.ctx.land, u.lvl) } : sm; }
  // The i-th of what a summon of u's calls up, as strong as u makes it; not on the field yet
  summoned(u, sm, i = 0, more = {}) {
    const z = unitFromMonster(MONSTERS[sm.id].pair?.[i % 2] || sm.id, u.side, { lvl: this.summonLevel(u, sm), summoner: u.uid, summonTurns: sm.turns + 2 * traitN(u, 'wild'), controlled: u.controlled, ...(sm.name ? { name: sm.name } : {}), ...more });
    if (u.kind === 'char' && u.ref?.race === 'dark_elf' && MONSTERS[sm.id].tags.includes('beast')) { z.maxHp = Math.round(z.maxHp * 1.2); z.hp = z.maxHp; z.s.dmg = z.s.dmg.map((v) => v * 1.2); }
    if (z.mid === 'einherjar' && u.passives?.includes('spuit_drain') && !u.spuit) z.s.drain = 0; // (she has lost the lance, so her double has none)
    if (MONSTERS[sm.id].mirror) this.asDouble(u, z);
    if (sm.bound) z.bound = true; // there for the whole battle, but not a moment past its summoner (Shalltear's double)
    this.fallSummon(u, z);
    this.arSummoned(u, z);
    generalTaught(u, z); // (Mahoraga's own: rpg/general.js)
    if (z.s.art?.genShare) this.anyShare = true;
    return z;
  }
  // Already Here (Mahoraga 10; the owner: "Maharaga should automatically start on the field once that class is maxed"): he
  // stands beside Sukuna when the battle begins, or comes with him into one that is going on. No turn and no MP, and it is
  // his one time that battle. With no room for him anywhere near, Sukuna has the call left.
  generalStands(u) {
    const id = 'k_mahoraga';
    if (!u.alive || u.stowed || u.uses?.[id] || !u.passives?.includes('k_already_here')) return null;
    const at = this.cellBeside(u);
    if (!at) return null;
    const z = this.summoned(u, ABILITIES[id].summon, 0, { uid: `${u.uid}_general` });
    [z.x, z.z] = at; z.fx = u.fx; z.fz = u.fz;
    if (!this.begun) this.likeCaller(z, u); // (add does it from then on)
    this.add(z);
    u.uses[id] = 1;
    this.emit({ type: 'summon', uid: z.uid, unit: z, text: `${z.name} is standing beside ${u.name}. (${ABILITIES.k_already_here.name})` });
    return z;
  }
  doSummon(u, ab, tx, tz) {
    const sm = this.wildSummon(u, ab.summon);
    if (sm.fromCorpse) {
      const ci = this.corpses.findIndex((c) => c.x === tx && c.z === tz);
      if (ci < 0) return;
      const c = this.corpses.splice(ci, 1)[0];
      const z = unitFromMonster('zombie', u.side, { lvl: Math.max(3, Math.round(c.lvl * 0.8)), summoner: u.uid, summonTurns: sm.turns, name: `Risen ${c.name}`, controlled: u.controlled });
      z.x = tx; z.z = tz; z.ct = 50; this.add(z);
      this.emit({ type: 'summon', uid: z.uid, unit: z, text: `${c.name} rises to serve ${u.name}.` });
      return;
    }
    const spots = [[tx, tz], ...DIRS8.map(([dx, dz]) => [tx + dx, tz + dz])].filter(([x, z]) => this.free(x, z));
    for (let i = 0; i < sm.n && i < spots.length; i++) {
      const z = this.summoned(u, sm, i);
      z.x = spots[i][0]; z.z = spots[i][1]; z.ct = 40;
      z.fx = u.fx; z.fz = u.fz;
      this.add(z);
      this.emit({ type: 'summon', uid: z.uid, unit: z, text: `${u.name} summons ${z.name}!` });
    }
  }
  // A double (data/called.js mirror_self): called after whoever called it, drawn as they are (game/battleview.js addModel),
  // and it fights at their reach and with the kind of harm they do.
  asDouble(u, z) {
    z.name = `${u.name}'s double`; z.mirrorOf = u.uid; z.s.dtype = u.s.dtype;
    if (u.s.ranged) { z.s.ranged = true; z.s.range = u.s.range; z.s.minRange = u.s.minRange; z.s.both = u.s.both; z.s.gun = u.s.gun; z.s.pierce = u.s.pierce; z.s.shot = u.s.shot; }
    z.s.heft = u.s.heft;
  }
  // A summoned creature's level: its own, raised by a quarter of a character summoner's level.
  // (sm.of: a share of the summoner's own level instead, the Platinum Dragon Lord's armour, so it grows as he does)
  summonLevel(u, sm) { if (sm.of) return Math.max(1, Math.round(u.lvl * sm.of)); return (sm.lvl ?? MONSTERS[sm.id].lvl) + (u.kind === 'char' ? Math.floor(u.lvl * 0.25) : 0); }
  // What a summon would bring, without putting it on the field (the AI weighs a summon by this).
  // corpse: the body Animate Dead would raise (the first lying, if none is named).
  summonPreview(u, ab, corpse = null) {
    const sm = this.wildSummon(u, ab.summon);
    if (!sm) return [];
    if (sm.fromCorpse) { const c = corpse || this.corpses[0]; return c ? [unitFromMonster('zombie', u.side, { lvl: Math.max(3, Math.round(c.lvl * 0.8)) })] : []; }
    if (!MONSTERS[sm.id]) return [];
    const z = generalTaught(u, this.fallSummon(u, unitFromMonster(sm.id, u.side, { lvl: this.summonLevel(u, sm) })));
    return Array(sm.n || 1).fill(z);
  }
  // A Fallen Angel's summons (this game's own; data/raceclass.js ENERGY.fallen): the angels it calls come black-winged,
  // as strong as any, but fallen: holy light turned to ruin, and holy harm burns them as it burns their summoner.
  fallSummon(u, z) {
    if (u?.kind !== 'char' || u.race !== 'fallen_angel' || !z.tags.includes('angel')) return z;
    const SWAP = { holy_light: 'ruin_bolt', holy_smite: 'unholy_smite' };
    z.name = `Fallen ${z.name}`;
    z.tags = z.tags.map((t) => (t === 'angel' ? 'fallen' : t));
    z.resist = { ...z.resist, holy: 1.25, negative: 0.5 };
    if (z.s.dtype === 'holy') z.s.dtype = 'negative';
    z.abilities = z.abilities.map((a) => SWAP[a] || a);
    z.look = { ...(z.look || {}), race: 'fallen_angel', armorCol: 0x2a2a30, metal: 'iron' };
    return z;
  }
  // The Fallen Host (Wings of Ruin, a fallen angel's): Lesser Fallen Angels at its side from the first moment of the
  // battle, as many and as strong as its racial classes taken to the full make them (data/unique.js fallenHost).
  fallenHostArrives(u) {
    const H = fallenHost(u.ref), m = H.mul;
    const spots = [];
    for (let r = 1; r <= 3 && spots.length < H.n; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || spots.length >= H.n) continue;
      const x = u.x + dx, z = u.z + dz;
      if (this.free(x, z) && !spots.some(([a, b]) => a === x && b === z)) spots.push([x, z]);
    }
    for (const [x, zz] of spots) {
      const z = unitFromMonster('lesser_fallen_angel', u.side, { lvl: H.lvl, summoner: u.uid, summonTurns: 99, controlled: u.controlled });
      z.maxHp = Math.round(z.maxHp * m); z.hp = z.maxHp;
      z.s.dmg = z.s.dmg.map((v) => v * m);
      for (const k of ['matk', 'natk', 'heal', 'patk', 'pres']) z.s[k] *= m;
      z.s.def = Math.round(z.s.def * m); z.s.mdef = Math.round(z.s.mdef * m);
      z.abilities = H.abilities.filter((a) => ABILITIES[a]);
      z.x = x; z.z = zz; z.fx = u.fx; z.fz = u.fz;
      if (u.owner) z.owner = u.owner;
      this.add(z);
    }
    if (spots.length) this.emit({ type: 'text', text: `${spots.length === 1 ? 'A Lesser Fallen Angel descends' : `${spots.length} Lesser Fallen Angels descend`} at ${u.name}'s side. (Wings of Ruin${H.full && !OVERHAUL ? `: ${H.full} racial class${H.full > 1 ? 'es' : ''} taken to the full` : ''})` });
  }

  // ---------------------------------------------------------------- the story's equipment (data/canon_gear.js)
  // A World Item, worn or carried, shields its bearer from other World Items' powers.
  bearsWorldItem(t) { return !!(t.worldItem || t.carries?.some((id) => ITEMS[id]?.worldItem)); }
  // A worn item's charge spent. When the last goes, the item is used up: a ring with no wishes left is only a ring,
  // and Longinus is gone from the world (taken out of its wearer's hands).
  spendItemCharge(u, id) {
    const left = spendCharge(u.ref, id);
    if (left > 0) return;
    if (ITEMS[id]?.grants && !ITEMS[id].keepSpent) {
      for (const [k, v] of Object.entries(u.ref.equip || {})) if (rootOf(v) === id) u.ref.equip[k] = null;
      this.emit({ type: 'text', text: `${ITEMS[id].name} is spent and gone.` });
    }
  }
  // Wish Upon a Star (Shooting Star): everyone on the wisher's side healed in full and freed of every ailment.
  wish(u) {
    this.emit({ type: 'text', text: `${u.name} makes a wish upon a falling star. Light pours over the field.` });
    for (const v of this.units) if (v.alive && v.side === u.side) {
      v.statuses = v.statuses.filter((st) => !BAD.has(st.id));
      if (v.hp < v.maxHp) this.heal(v, v.maxHp - v.hp, u);
      v.mp = v.maxMp; v.sp = v.maxSp;
    }
  }
  // Longinus: the target is erased, however strong, unless it bears a World Item; the one who used it falls too.
  erase(u, t, by) {
    if (!t || !t.alive || !this.hostile(u, t)) return;
    if (t.inf && this.has(t, 'infall') && this.has(t, 'infinity')) { this.emit({ type: 'infinity', uid: t.uid, src: u.uid, text: `Longinus stops in front of ${t.name}. (Infinite Distance)` }); return; }
    if (this.bearsWorldItem(t)) { this.emit({ type: 'immune', uid: t.uid, text: `The World Item ${t.name} bears holds against Longinus. The spear is spent for nothing.` }); return; }
    this.emit({ type: 'text', text: `${by === 'ouroboros' ? 'Longinus\'s power, copied by Ouroboros,' : 'Longinus'} pierces ${t.name}, and ${t.name} is erased from the world.` });
    t.undying = 0; t.immortal = 0;
    this.kill(t, u);
    this.emit({ type: 'text', text: `The spear takes ${u.name} with it.` });
    u.undying = 0; u.immortal = 0;
    this.kill(u, null);
    this.checkEnd();
  }

  steal(u, t, odds = 0.55) {
    if (!t || !t.alive) return;
    if (this.noSteal) { this.emit({ type: 'text', text: 'Nothing can be stolen on the Ranked Ladder.' }); return; }
    if (t.kind !== 'monster' || this.rng.chance(1 - odds)) { this.emit({ type: 'text', text: `${u.name} finds nothing to steal.` }); return; }
    const m = MONSTERS[t.mid];
    // the story's equipment it has on it: lift a piece and it can no longer use it (data/treasure.js CANON_HOLDERS)
    if (t.carries?.length && this.rng.chance(0.4)) {
      const id = this.rng.pick(t.carries);
      t.carries.splice(t.carries.indexOf(id), 1);
      refitCarried(t);
      this.itemLoot.push([id, 1]);
      this.emit({ type: 'text', text: `${u.name} steals ${ITEMS[id]?.name || id} from ${t.name}!` });
      return;
    }
    // what it carries that is worth a thief's while (data/treasure.js), once a battle
    if (m.steal && !t.robbed && this.rng.chance(0.5)) { t.robbed = true; this.itemLoot.push([m.steal, 1]); this.emit({ type: 'text', text: `${u.name} steals ${ITEMS[m.steal]?.name || m.steal}!` }); return; }
    const coin = this.rng.int(m.coin?.[0] || 0, (m.coin?.[1] || 5) * 1.5);
    if (m.loot?.length && this.rng.chance(0.5)) { const [it] = this.rng.pick(m.loot); this.itemLoot.push([it, 1]); this.emit({ type: 'text', text: `${u.name} steals ${ITEMS[it]?.name || it}!` }); }
    else { this.coinLoot += coin; this.emit({ type: 'text', text: `${u.name} lifts ${coin} copper.` }); }
  }

  // ---------------------------------------------------------------- items
  // The bag a unit's items come out of: the party's, or in a co-op battle (game/coopbattle.js) its own player's.
  bag(u) { return this.invs ? (this.invs[u.owner] ||= []) : this.inv; }
  useItem(u, itemId, tx, tz) {
    const it = ITEMS[itemId];
    if (!it?.use?.battle || u.acted || u.stowed || this.has(u, 'wolfform')) return false; // a wolf has no hands for a flask
    const aff = [1, 1.5, 2][this.talent(u, 'affinity')]; // Item Affinity (Born Talent)
    const inv = this.bag(u), stack = inv.find((s) => s.id === itemId);
    if (!stack) return false;
    const U = it.use;
    const t = this.unitAt(tx, tz);
    if (U.cast) {
      const abId = U.cast;
      const ab = ABILITIES[abId];
      if (this.has(u, 'silence') || u.risen) return false; // a scroll is read aloud (and is magic: none after True Immortality)
      const cells = this.targetCells(u, abId);
      if (!cells.some(([x, z]) => x === tx && z === tz)) return false;
      stack.n--; if (stack.n <= 0) inv.splice(inv.indexOf(stack), 1);
      u.acted = true;
      // a scroll carries its own power: anyone reading it casts at least as well as its tier
      const save = { matk: u.s.matk, natk: u.s.natk, heal: u.s.heal }, floor = (4 + ab.tier * 6) * aff;
      for (const k in save) u.s[k] = Math.max(u.s[k] ?? 0, floor);
      u.acted = false;
      try { this.act(u, abId, tx, tz, { free: true }); } finally { Object.assign(u.s, save); }
      return true;
    }
    // the Goblin General's Horn (data/canon_items.js): a troop answers and fights for the rest of the battle
    if (U.summon) {
      if (!this.summonCells(u).some(([x, z]) => x === tx && z === tz)) return false;
      stack.n--; if (stack.n <= 0) inv.splice(inv.indexOf(stack), 1);
      u.acted = true;
      this.emit({ type: 'act', uid: u.uid, ability: 'item', item: itemId, tx, tz, anim: 'cast', text: `${u.name} blows the ${it.name}.` });
      this.doSummon(u, { summon: U.summon }, tx, tz);
      return true;
    }
    // the cash-shop Hourglass: the next super-tier spell needs no casting time, and those already cast this battle can be
    // cast again; it costs no turn. Nothing for it to do: kept.
    if (U.hourglass) {
      const spent = Object.keys(u.uses).filter((id) => ABILITIES[id]?.superTier && u.uses[id] > 0);
      if (!spent.length && (u.hurry || !u.abilities.some((id) => ABILITIES[id]?.superTier && !this.canUse(u, id)))) return false;
      stack.n--; if (stack.n <= 0) inv.splice(inv.indexOf(stack), 1);
      for (const id of spent) u.uses[id] = 0;
      u.hurry = true;
      this.emit({ type: 'text', text: `${u.name} turns the ${it.name}. The time a super-tier spell needs runs out in a moment: the next one goes off at once.${spent.length ? ' What was already cast can be cast again.' : ''}` });
      return true;
    }
    if (U.flee) {
      if (!this.canFlee) return false;
      stack.n--; if (stack.n <= 0) inv.splice(inv.indexOf(stack), 1);
      u.acted = true;
      this.emit({ type: 'text', text: 'Smoke billows across the field. Your party slips away.' });
      this.state = 'fled';
      return true;
    }
    if (U.dmg) {
      if (cheb(u.x, u.z, tx, tz) > (U.range || 4)) return false;
      stack.n--; if (stack.n <= 0) inv.splice(inv.indexOf(stack), 1);
      u.acted = true;
      this.emit({ type: 'act', uid: u.uid, ability: 'item', item: itemId, dtype: U.dtype, aoe: U.aoe || 0, tx, tz, anim: 'shoot', text: `${u.name} throws ${it.name}.` });
      for (let z = tz - (U.aoe || 0); z <= tz + (U.aoe || 0); z++) for (let x = tx - (U.aoe || 0); x <= tx + (U.aoe || 0); x++) {
        const v = this.unitAt(x, z);
        if (v && this.hostile(u, v)) {
          if (!flaskHurts(U, v)) { this.emit({ type: 'immune', uid: v.uid, text: `The ${it.name.toLowerCase()} splashes harmlessly over ${v.name}.` }); continue; }
          this.damage(v, Math.round(flaskDamage(U, v) * (u.traits.has('brew') ? 1.25 : 1) * aff * this.rng.range(0.9, 1.1)), U.dtype, u, {});
          if (U.status && v.alive) this.applyStatus(u, v, ...U.status);
        }
      }
      this.checkEnd();
      return true;
    }
    if (!t || this.hostile(u, t) || cheb(u.x, u.z, tx, tz) > 1) return false;
    stack.n--; if (stack.n <= 0) inv.splice(inv.indexOf(stack), 1);
    u.acted = true;
    this.emit({ type: 'act', uid: u.uid, ability: 'item', item: itemId, tx, tz, tuid: t.uid, anim: 'cast', text: `${u.name} uses ${it.name}${t !== u ? ' on ' + t.name : ''}.` });
    const undead = t.tags.includes('undead');
    let amt = Math.round(((U.heal || 0) + (U.healPct ? t.maxHp * U.healPct : 0)) * (u.traits.has('brew') ? 1.5 : 1) * aff * (U.food && t.s.foodPct ? 1 + t.s.foodPct : 1)); // Field Alchemy: an alchemist gets more out of every potion; a glutton out of every meal
    if (amt) {
      if (U.negative ? !undead : undead) { this.damage(t, Math.round(amt * 0.6), U.negative ? 'negative' : 'holy', null, {}); this.emit({ type: 'text', text: undead ? `The potion's positive energy burns ${t.name}!` : `The salve sickens ${t.name}.` }); }
      else this.heal(t, amt, u);
    }
    if (U.mp) t.mp = Math.min(t.maxMp, t.mp + U.mp);
    if (U.sp) t.sp = Math.min(t.maxSp, t.sp + U.sp);
    if (U.cure) t.statuses = t.statuses.filter((s) => !U.cure.includes(s.id));
    this.checkEnd();
    return true;
  }

  tryFlee(u) {
    if (!this.canFlee || u.acted) return false;
    if (this.taShutIn(u)) { this.emit({ type: 'text', text: 'You run, and there is only more of the painting. Nobody gets out of it yet.' }); return true; }
    u.acted = true;
    // (a fight between players, game/cooppvp.js: either side can run)
    const mine = this.alive(u.side), theirs = this.foesOf(u);
    const avg = (a) => a.reduce((s, v) => s + this.speedOf(v), 0) / Math.max(1, a.length);
    const ch = clamp(0.45 + (avg(mine) - avg(theirs)) * 0.05 + this.fleeBonus, 0.1, 0.9);
    if (this.rng.chance(ch)) {
      if (this.shared) return this.fleeOne(u);
      this.state = 'fled'; this.emit({ type: 'text', text: 'You break away and flee!' }); return true;
    }
    this.emit({ type: 'text', text: 'You try to flee, but the enemy cuts you off!' });
    return true;
  }

  // A co-op battle (game/coopbattle.js): the player who broke away goes, with all of theirs; the fight goes on for the
  // others. Once nobody of your side is left on the field, it is over for everyone: they got away.
  fleeOne(u) {
    const who = u.owner, side = u.side;
    for (const v of this.units) if (v.alive && v.side === side && v.owner === who) {
      v.alive = false; v.left = true; this.fled.push(v);
      this.emit({ type: 'flee', uid: v.uid, run: true, text: `${v.name} breaks away from the fight.` });
    }
    (this.gone ||= []).push(who);
    if (this.cur && !this.cur.alive) this.cur = null;
    if (!this.units.some((v) => v.alive && v.side === side && !v.summoner)) { this.state = 'fled'; this.emit({ type: 'text', text: side === 'ally' ? 'Everyone has broken away from the fight.' : 'They have broken away from the fight.' }); }
    return true;
  }

  checkEnd() {
    if (this.state !== 'active') return;
    if (this.war) return this.warEnd();
    const foes = this.alive('enemy').filter((u) => !u.prop); // a guardian's bells and kegs are not foes still standing
    const friends = this.units.filter((u) => u.alive && u.side === 'ally' && (!u.summoner || u.stays) && !u.pilot); // (stays: Mahoraga fights on alone)
    if (!foes.length && this.coming.length) { this.arrive(true); if (this.alive('enemy').length) return; }
    if (!foes.length) { this.state = 'victory'; this.emit({ type: 'end', text: 'Victory!' }); }
    else if (!friends.length) { this.state = 'defeat'; this.emit({ type: 'end', text: 'Your party has fallen.' }); }
  }

  // A battle of the war is won when nobody on the other side is still fighting (dead, gone, or running), and lost
  // when the party is down, whoever else is still standing. In an escape it ends when the party is off the field.
  warEnd() {
    const W = this.war;
    const party = this.units.filter((u) => u.alive && u.side === 'ally' && (u.controlled || u.thrall) && (!u.summoner || u.stays && !W.escape) && !u.turned);
    if (W.escape) {
      if (party.length) return;
      const out = this.fled.some((u) => u.isPlayer);
      this.state = out ? 'fled' : 'defeat';
      this.emit({ type: 'end', text: out ? `You are out of it. ${W.saved ? `${W.saved} of the men made it out with you.` : 'You came out alone.'}` : 'The black shapes are everywhere.' });
      return;
    }
    let foes = this.units.filter((u) => u.alive && u.side === 'enemy' && !this.has(u, 'rout'));
    if (!foes.length && this.coming.length && !W.broken.enemy) { this.arrive(true); foes = this.units.filter((u) => u.alive && u.side === 'enemy' && !this.has(u, 'rout')); if (foes.length) return; }
    if (!foes.length) { this.state = 'victory'; this.emit({ type: 'end', text: W.broken.enemy ? 'The field is yours.' : 'Victory!' }); }
    else if (!party.length) { this.state = 'defeat'; this.emit({ type: 'end', text: 'Your party has fallen.' }); }
  }

  // ---------------------------------------------------------------- AI: see battleai.js (mixed in below)

  // ---------------------------------------------------------------- results
  results() {
    const W = this.war;
    return { state: this.state, xp: Math.round(this.xpPool), coin: this.coinLoot, items: this.itemLoot, units: this.units,
      war: W ? { saved: W.saved, lost: W.lost, killed: W.killed, broken: { ...W.broken }, held: !!W.held, morale: { ...W.morale } } : null };
  }
}

Object.assign(Battle.prototype, BattleAI, Worship, Racial, BossRules, Trickery, Revenant, TombArts, SuperCast, Arts, Knacks, General, Infinite, Clash, TWO_HANDS, { mkMonster: unitFromMonster, mkChar: unitFromChar });

// Build a battle grid from the voxel world around (cx, cz) at height near ny.
export function gridFromWorld(world, cx, cz, ny, w = 13, h = 11, isBlockSolid) {
  const ox = Math.round(cx - w / 2), oz = Math.round(cz - h / 2);
  const height = new Int16Array(w * h), blocked = new Uint8Array(w * h), water = new Uint8Array(w * h), blockH = new Float32Array(w * h);
  const floor = new Float32Array(w * h); // where feet really stand in each cell (lower over a low top of ground)
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x, wx = ox + x, wz = oz + z;
    let y = world.surfaceY(wx, wz, ny, 5, 8);
    if (y == null) { blocked[i] = 1; height[i] = ny; floor[i] = ny; blockH[i] = ny + 3; continue; }
    height[i] = y; floor[i] = world.floorY ? world.floorY(wx, y, wz) : y;
    if (world.isWater(wx, y - 1, wz)) { water[i] = 1; if (world.isWater(wx, y - 2, wz)) { blocked[i] = 1; blockH[i] = y - 1; } }
    if (world.isWater(wx, y, wz)) { water[i] = 1; }
    // a 'roof' directly above (cave ceiling) is fine; trees and walls next to the cell are what matter
    if (Math.abs(y - ny) > 6) { blocked[i] = 1; blockH[i] = Math.max(y, ny) + 1; }
  }
  return { w, h, ox, oz, height, blocked, water, blockH, floor };
}

// Keep only the cells connected to (sx, sz) by walkable steps; the rest are blocked. Walls stay walls for
// line of sight; open ground beyond them only blocks movement and placement.
export function connectGrid(grid, sx, sz) {
  const { w, h, height, blocked, blockH } = grid;
  const seen = new Uint8Array(w * h);
  const s0 = sz * w + sx;
  if (sx < 0 || sz < 0 || sx >= w || sz >= h) return grid;
  blocked[s0] = 0;
  seen[s0] = 1;
  const q = [s0];
  while (q.length) {
    const i = q.pop(), x = i % w, z = (i - x) / w;
    for (const [dx, dz] of DIRS4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
      const j = nz * w + nx;
      if (seen[j] || blocked[j]) continue;
      const dh = height[j] - height[i];
      if (dh > 2 || dh < -4) continue;
      seen[j] = 1; q.push(j);
    }
  }
  for (let i = 0; i < w * h; i++) if (!seen[i] && !blocked[i]) { blocked[i] = 1; blockH[i] = height[i]; }
  grid.reach = seen;
  return grid;
}

// Party XP share.
// Experience is not divided: every member of the party gets the whole of it, as if they had fought alone.
export function xpShare(total, n) { return Math.round(total); } // eslint-disable-line no-unused-vars

// A fight nobody is there to see (robbers and a wagon's guards on a road out of sight, the coach's guard while you keep
// your head down inside): the two sides fight it out on a bare floor with the battle engine itself, every unit played
// by the battle AI, as a fight you watch would be. allies against enemies; returns { won, turns, allies, enemies } with
// each side's units as the fight left them (alive, hp).
export function fightUnseen(allies, enemies, seed = 1, o = {}) {
  const W = o.w || 13, H = o.h || 9, grid = { w: W, h: H, ox: 0, oz: 0, height: new Int16Array(W * H).fill(20), blocked: new Uint8Array(W * H), water: new Uint8Array(W * H), blockH: new Float32Array(W * H) };
  allies.forEach((u, i) => { u.controlled = false; u.hint = { x: 2 + Math.floor(i / H), z: 1 + (i % (H - 2)) }; });
  enemies.forEach((u, i) => { u.hint = { x: W - 3 - Math.floor(i / H), z: 1 + (i % (H - 2)) }; });
  const bt = new Battle({ grid, allies, enemies, seed, inv: [], canFlee: false, title: o.title || 'Out of sight' });
  const n = allies.length + enemies.length, cap = (o.rounds || 60) * n;
  for (let guard = 0; guard < 4000 && bt.state === 'active' && bt.turn < cap; guard++) {
    const u = bt.next(); bt.events.length = 0;
    if (!u) break;
    if (!u.alive || bt.cur !== u) continue;
    bt.runAI(u); bt.events.length = 0;
  }
  // still standing at the end: whichever side has more of its health left holds the road
  const hp = (us) => us.reduce((a, u) => a + (u.alive ? u.hp / u.maxHp : 0), 0);
  const side = (k) => bt.units.filter((u) => u.side === k);
  const won = bt.state === 'victory' || (bt.state === 'active' && hp(side('ally')) >= hp(side('enemy')));
  return { won, turns: bt.turn, allies: side('ally'), enemies: side('enemy') };
}
setMaker(unitFromMonster); // (rpg/latemon.js)
