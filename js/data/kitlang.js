// A short way to write a skill (the class tree's kits: js/data/kit_*.js), and the words that say what it does.
//
//   'Name|how it works|what it looks like'
//
// The middle is read here into the same record data/abilities.js keeps, so battle, the AI and every screen treat it as
// any other skill; and the text a player reads is made from that record, so the words can never disagree with the rules.
// Anything a skill costs that is not written is worked out from what it does (costOf), by one rule for every class.
//
// First word, the kind:  m melee · r a shot with the weapon in hand · s spell · h heal · b on yourself · p you and your
//   side · a on an ally · d on a foe · u summon · g on the ground · P passive
// Then, in any order:
//   x1.5 power · +12 flat · *3 hits · r5 range · a1 area · l6 line · c4 charge · fire (or any damage type)
//   stun.4:1  a status: chance, turns, strength (its usual one if not given) · @haste:2  the same, on the user, always
//   acc10 crit20 back.5 ign.3 (ignores that share of defence) · steal.3 (heals by that share) · push2 pull2 · sure
//   exec.25 (a foe under that share of health dies) · low.3:2 (under 30% health, twice the damage) · vs:undead:1.5
//   perill.2 (more for each ill on the foe) · burst (its poison, burn and bleeding all at once) · bounce3 · luck.5:2.5
//   hp.1 (costs health) · again (an ally acts at once) · delay.5 (a foe's turn comes later) · mpsteal.2
//   behind · blink5 · cleanse · cleanall · dispel · reveal · revive.4 · quick · still · uses1 · ground:fire:3 · all
//   sum:wolf:2:5 (who, how many, turns) · need:sword (or melee, shield, unarmed, edged...) · mp sp (which it costs)
//   mp12 sp8 cd3 to say a cost outright
//   later2 (a circle: it goes off two of your turns from now) · fx:beam:arcane (how it is drawn: data/spellooks.js)
// 'pet' before the kind: a guest's partner's (Trap Trick's cat, Rimuru's dragon): a passive it has, a skill it learns.
//   kill>haste:1 (a word with > in it: what it also does if something is so, and what a passive does when something
//   happens: data/knacks.js)
// A passive's words are its numbers: def+2 hp%10 when:shield regen3 trait:zoc resist:fire:25 (see MODS below).

import { GENERAL_WORDS } from './general.js';
import { INF, INF_SAY } from './infinity.js';
import { modsText } from './raceclass.js';
import { WEAPON_ONLY, reachText, atReach } from './reach.js';
import { slug } from './slug.js';
import { TREACHERY, PURGATORY_MONSTERS } from './hellsing.js';
import { isKnack, readKnack, knackText, knackWorth, STATUS_SAY, CALL_OUT, NAMED, CALLED_TOO, CALLED_OF } from './knacks.js';

const DT = ['fire', 'cold', 'lightning', 'acid', 'holy', 'negative', 'arcane', 'poison', 'pierce', 'blunt', 'slash', 'sonic', 'weapon'];
const KIND = { m: 'melee', r: 'ranged', s: 'spell', h: 'heal', b: 'buff', p: 'buff', a: 'buff', d: 'debuff', u: 'summon', g: 'buff', P: 'passive' };
const NEED = { sword: { weapon: ['sword', 'katana', 'greatsword', 'rapier'] }, katana: { weapon: ['katana', 'sword'] }, bow: { weapon: ['bow'] }, gun: { weapon: ['gun', 'pistol'] }, dagger: { weapon: ['dagger', 'kunai'] }, whip: { weapon: ['whip'] }, melee: { melee: true }, edged: { melee: true, edged: true }, shield: { shield: true }, unarmed: { unarmed: true }, staff: { unarmed: true, weapon: ['staff'] }, axe: { weapon: ['axe', 'greataxe'] }, pole: { weapon: ['spear', 'halberd', 'javelin'] }, rapier: { weapon: ['rapier'] }, scythe: { weapon: ['scythe'] }, hammer: { weapon: ['hammer', 'mace', 'club', 'holy'] }, javelin: { weapon: ['javelin', 'spear'] }, fans: { weapon: ['fans'] }, thrown: { weapon: ['shuriken', 'kunai'] }, greatblade: { weapon: ['greatsword', 'greataxe', 'hammer', 'halberd'] }, none: null };
// a status's usual strength
export const VAL = { atk_up: 0.2, atk_down: 0.2, def_up: 0.25, def_down: 0.25, mdef_up: 0.25, mdef_down: 0.25, eva_up: 15, acc_up: 10, regen: 0.05, bleed: 5, burn: 5, poison: 5, empower: 0.2, shield: 'best1', masked: 1, decoy: 2, hatted: 0 };
// what a turn of it is worth, for costOf
export const WORTH = { stun: 8, sleep: 5, charm: 7, frozen: 7, fear: 4, root: 3, slow: 2, silence: 4, blind: 2.5, atk_down: 2, def_down: 2, mdef_down: 2, mark: 2.5, taunt: 1.2, poison: 1.4, burn: 1.4, bleed: 1.4, fester: 1.2, wet: 1,
  atk_up: 1.6, def_up: 1.2, mdef_up: 1, eva_up: 1.2, acc_up: 0.7, haste: 3, regen: 1.6, empower: 1.8, shield: 3, hidden: 4, fortress: 5, guarded: 2, guard: 2, bless: 1.6, rage: 2.4, mindward: 0.8, flameblade: 1.2, masked: 3.5, decoy: 5, hatted: 4,
  infghost: 1, infaway: 6, infdry: 2.4, inflent: 2.4, infhang: 2.4, infwide: 2.4, infpin: 2, infroad: 2, inflock: 1.5, infall: 6, infturn: 3 }; // (what he does with Infinity for a while: data/infinity.js)
const STATUS_IDS = { ...WORTH, ...Object.fromEntries(['fire', 'cold', 'lightning', 'negative', 'holy', 'acid', 'slash', 'pierce', 'blunt', 'arcane', 'poison'].map((d) => [`ward_${d}`, 2])) };
const pc = (v) => `${Math.round(v * 1000) / 10}%`;

export { slug };

// ---------------- Passives ----------------
// word -> [mod, scale]: 'hp%10' is hpPct 0.10, 'def+2' is def 2
const PM = {
  'def+': ['def', 1], 'mdef+': ['mdef', 1], 'acc+': ['acc', 1], 'eva+': ['eva', 1], 'crit+': ['crit', 1], 'critdmg+': ['critDmg', 0.01], 'fort+': ['fort', 1], 'move+': ['move', 1], 'range+': ['range', 1], 'dmg+': ['atkFlat', 1],
  'atk%': ['atkPct', 0.01], 'matk%': ['matkPct', 0.01], 'natk%': ['natkPct', 0.01], 'tatk%': ['tatkPct', 0.01], 'heal%': ['healPct', 0.01], 'pres%': ['presPct', 0.01], 'hp%': ['hpPct', 0.01], 'mp%': ['mpPct', 0.01], 'counter%': ['counter', 0.01], 'drain%': ['drain', 0.01], 'killheal%': ['killHeal', 0.01],
  'regen%': ['regen', 0.01], 'mpregen%': ['mpRegen', 0.01], 'avenge%': ['avenge', 0.01], 'ign%': ['ignoreDef', 0.01], 'str+': ['str', 1], 'dex+': ['dex', 1], 'con+': ['con', 1], 'int+': ['int', 1], 'wis+': ['wis', 1], 'cha+': ['cha', 1],
  // worked by rpg/arts.js, while the battle goes on
  'laststand%': ['lastStand', 0.01], 'hardy%': ['hardy', 0.01], 'opener%': ['opener', 0.01], 'finisher%': ['finisher', 0.01], 'exploit%': ['exploit', 0.01], 'momentum%': ['momentum', 0.01], 'pack%': ['packDmg', 0.01], 'lone%': ['lone', 0.01], 'thorns%': ['thorns', 0.01],
  'thrift%': ['thrift', 0.01], 'fresh%': ['fresh', 0.01], 'echo%': ['echo', 0.01], 'taken%': ['dmgRed', 0.01], 'cover%': ['cover', 0.01], 'inspire%': ['inspire', 0.01], 'ail%': ['ailPct', 0.01], 'ailturns+': ['ailTurns', 1], 'dot%': ['dotPct', 0.01], 'healed%': ['healUp', 0.01],
  'study%': ['study', 0.01], 'swing%': ['swing', 0.01], 'reap%': ['reap', 0.01], 'summon%': ['summonPct', 0.01], 'far%': ['farDmg', 0.01], 'run%': ['runDmg', 0.01], 'killsp%': ['killSp', 0.01], 'critsp+': ['critSp', 1], 'first+': ['first', 1], 'gild%': ['gild', 0.01], 'tenacity%': ['tenacity', 0.01], 'skill%': ['skillPct', 0.01], 'area%': ['areaPct', 0.01], 'big%': ['bigDmg', 0.01],
  'night%': ['night', 0.01], 'crowd%': ['crowd', 0.01], 'mana%': ['mana', 0.01], 'spent%': ['spent', 0.01], 'dressed%': ['dressed', 0.01], 'proud%': ['proud', 0.01], 'duel%': ['duel', 0.01], 'rooted%': ['rooted', 0.01], 'few%': ['few', 0.01], 'small%': ['small', 0.01], 'wade%': ['wade', 0.01], 'grave%': ['grave', 0.01], 'company%': ['company', 0.01], 'wall%': ['wall', 0.01], 'adapt%': ['adapt', 0.01],
  // Gojo's Infinity (rpg/infinity.js)
  'infhold+': ['infHold', 1], 'infpast%': ['infPast', 0.01], 'infsift+': ['infSift', 1], 'infstuck+': ['infStuck', 1], 'infpress%': ['infPress', 0.01], 'infsave+': ['infSave', 1], 'infdomain+': ['infDomain', 1], 'infothers+': ['infOthers', 1], 'infsoon+': ['infSoon', 1],
};
// how each of those battle passives reads
export const ART_TEXT = {
  lastStand: (v) => `the less health you have, the harder you hit (up to +${pc(v)} damage)`, hardy: (v) => `the less health you have, the less you are hurt (up to −${pc(v)} damage taken)`,
  opener: (v) => `+${pc(v)} damage to a foe at full health`, finisher: (v) => `+${pc(v)} damage to a foe under 30% health`, exploit: (v) => `+${pc(v)} damage to a foe with any debuff on them`,
  momentum: (v) => `+${pc(v)} damage for each turn you have taken this battle (up to 5)`, packDmg: (v) => `+${pc(v)} damage for each friend next to your target (up to 3)`, lone: (v) => `+${pc(v)} damage while no friend is within 3 cells of you`,
  thorns: (v) => `whoever hits you up close takes ${pc(v)} of the damage back`, thrift: (v) => `${pc(v)} chance that a skill costs nothing`, fresh: (v) => `${pc(v)} chance that a skill is ready again at once`,
  echo: (v) => `${pc(v)} chance that an attack skill or spell strikes a second time at half strength (the plain Attack aside)`, dmgRed: (v) => `you take ${pc(v)} less damage`, cover: (v) => `friends within 2 cells take ${pc(v)} less damage`,
  inspire: (v) => `friends within 3 cells deal ${pc(v)} more damage`, ailPct: (v) => `your debuffs are ${pc(v)} likelier to land (a 50% chance becomes ${pc(0.5 * (1 + v))})`, ailTurns: (v) => `your debuffs last ${v} turn${v > 1 ? 's' : ''} longer (not stuns, sleep, charm, fear or roots)`,
  dotPct: (v) => `your poison, burns and bleeding hurt ${pc(v)} more`, healUp: (v) => `you get back ${pc(v)} more from any healing`, summonPct: (v) => `what you summon has ${pc(v)} more health and damage`,
  farDmg: (v) => `+${pc(v)} damage for each cell past 3 between you and the foe (up to 5)`, runDmg: (v) => `+${pc(v)} damage for each cell you moved this turn (up to 5)`, killSp: (v) => `a kill gives back ${pc(v)} of your SP and MP`,
  critSp: (v) => `a critical hit gives back ${v} SP`, first: () => 'you take the first turn of the battle, or one of the first', gild: (v) => `+${pc(v)} damage for each time your purse doubles past 100 copper (up to 10)`,
  tenacity: (v) => `stuns, sleep, charm, fear and roots land on you ${pc(v)} less often`, skillPct: (v) => `your skills (not the plain Attack) deal ${pc(v)} more damage`, areaPct: (v) => `your skills that cover an area deal ${pc(v)} more damage`,
  bigDmg: (v) => `+${pc(v)} damage to a foe with more health left than you`,
  study: (v) => `+${pc(v)} damage for each time in a row you have struck the same foe (up to 5)`,
  swing: (v) => `+${pc(v)} damage for each different foe in a row you have struck (up to 5)`,
  reap: (v) => `+${pc(v)} damage for each foe you have felled this battle (up to 5)`,
};
ART_TEXT.adapt = (v) => `each kind of harm that has hurt you hurts you ${pc(v)} less each time after (up to 5 times)`;
Object.assign(ART_TEXT, {
  night: (v) => `+${pc(v)} damage after dark`, crowd: (v) => `+${pc(v)} damage for each foe beside you (up to 4)`, mana: (v) => `the fuller your MP, the harder you hit (up to +${pc(v)} damage)`, spent: (v) => `the more MP you have spent, the harder you hit (up to +${pc(v)} damage)`,
  dressed: (v) => `+${pc(v)} damage for each buff on you (up to 5)`, proud: (v) => `+${pc(v)} damage while you have 90% of your health or more`, duel: (v) => `+${pc(v)} damage to a foe with none of its own beside it`, rooted: (v) => `+${pc(v)} damage on a turn you have not moved`,
  few: (v) => `+${pc(v)} damage for each foe more than there are of you (up to 5)`, small: (v) => `+${pc(v)} damage to a foe with less health left than you`, wade: (v) => `+${pc(v)} damage to a soaked foe, or while you stand in water`, grave: (v) => `+${pc(v)} damage for each body on the field (up to 5)`,
  company: (v) => `+${pc(v)} damage for each of your summons on the field (up to 4)`, wall: (v) => `the more defence you have, the harder you hit (up to +${pc(v)} damage)`,
});
Object.assign(ART_TEXT, { // (what Infinity is, his own passive says: data/infinity.js INF_TEXT)
  infHold: () => 'the first time in each battle that something would take Infinity off you, it stays on', infPast: (v) => `attacks that go straight through Infinity do ${pc(v)} less damage to you while it is on`,
  infSift: () => 'while Infinity is on, the first debuff that would land on you in each round does not', infDomain: () => 'your own domain does not take Infinity off you any more when it closes',
  infStuck: (v) => `a skill or spell that Infinity stops is not ready again until ${v} turns later than usual (the plain Attack aside)`, infPress: (v) => `at the start of each of your turns, while Infinity is on, every foe beside you takes arcane damage, ${pc(v)} of your highest power, and is thrown back ${INF.throw} cells`,
  infSave: () => 'once in each battle, an attack that would kill you while Infinity is off does nothing, because Infinity comes back on at that moment (unless it goes straight through)',
  infOthers: () => 'something that removes or steals only one buff takes another buff of yours while you have one, and Infinity only when you have no other', infSoon: () => 'once something has taken Infinity off you, it is off only for the rest of that round, and not for all of the next one too',
});
for (const [w, [k, scale, say]] of Object.entries(GENERAL_WORDS)) { PM[w] = [k, scale]; ART_TEXT[k] = say; } // (Mahoraga's own: data/general.js)
ART_TEXT.coreMp = () => 'your core\'s extra turns are paid in MP, not HP';
export const ART_KEYS = Object.keys(ART_TEXT);
const MORE_TEXT = { mpRegen: (v) => `you regain ${pc(v)} of your MP each turn`, killHeal: (v) => `a kill heals you ${pc(v)} of your health`, critDmg: (v) => `critical hits deal an extra ${pc(v)} of the blow`, twoWeapon: (v) => (v > 1 ? 'your off-hand blow lands as surely as the first' : 'you can hold a second weapon in your off hand'), presPct: (v) => `Presence +${pc(v)}`, tatkPct: (v) => `Trick power +${pc(v)}`, ignoreDef: (v) => `your attacks ignore ${pc(v)} of a foe's defence, and your spells ${pc(v)} of their magic defence`, avenge: (v) => `when a friend falls, +${pc(v)} damage for 3 turns`, undying: () => 'once a battle, a blow that would kill you leaves you at 1 health', immortal: () => 'once a battle you rise again at full health',
  str: (v) => `Strength +${v}`, dex: (v) => `Dexterity +${v}`, con: (v) => `Constitution +${v}`, int: (v) => `Intelligence +${v}`, wis: (v) => `Wisdom +${v}`, cha: (v) => `Charisma +${v}`, sunproof: () => 'the sun no longer weakens you', armorPenalty: () => 'heavy armour slows you half as much' };
const WHEN = { light: 'In light armour or none', melee: 'With a melee weapon or bare hands', ranged: 'With a ranged weapon', armoured: 'In medium or heavy armour', unarmoured: 'In cloth or nothing', sword: 'With a sword in hand', gun: 'With a gun in hand', shield: 'With a shield', unarmed: 'With bare fists, wraps or knuckles', thrown: 'With a throwing weapon', knife: 'With a dagger or kunai', whip: 'With a whip', axe: 'With an axe', pole: 'With a spear, halberd or javelin', rapier: 'With a rapier', scythe: 'With a scythe', hammer: 'With a warhammer, mace or club', fans: 'With war fans', staff: 'With a staff, wand, scepter, orb or grimoire', katana: 'With a katana', bow: 'With a bow', two: 'With a two-handed weapon', dual: 'With a weapon in each hand' };

export function passiveText(m, traits = {}) {
  const base = { ...m }; delete base.when; delete base.range;
  const parts = [];
  const first = modsText(base, traits).replace(/\.$/, '');
  if (first) parts.push(first.charAt(0).toLowerCase() + first.slice(1));
  if (m.range) parts.push(reachText(m.range, WEAPON_ONLY.has(m.when)));
  for (const [k, f] of [...Object.entries(MORE_TEXT), ...Object.entries(ART_TEXT)]) if (m[k]) parts.push(f(m[k]));
  if (m.immune?.length) parts.push(`you cannot be ${m.immune.map((x) => ({ fear: 'frightened', charm: 'charmed', sleep: 'put to sleep', stun: 'stunned', poison: 'poisoned', bleed: 'made to bleed', burn: 'set alight', slow: 'slowed', root: 'rooted', blind: 'blinded', silence: 'silenced' })[x] || x).join(', ')}`);
  for (const K of m.knacks || []) parts.push(knackText(K, true));
  const s = named(parts.join('; '));
  return m.when ? `${WHEN[m.when] || m.when}: ${s}.` : `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}
const passive = readPassive;
export function readPassive(words, name = '') {
  const mods = {};
  for (const w of words) {
    if (isKnack(w)) { (mods.knacks ||= []).push({ ...readKnack(w, true, STATUS_IDS), by: name }); continue; }
    const t = w.match(/^([a-z]+)([%+-])(-?[\d.]+)$/);
    if (t) {
      const [, k, op, n] = t, e = PM[k + (op === '-' ? '+' : op)] || PM[k + '%'];
      if (!e) throw new Error(`kit: no such passive word: ${w}`);
      mods[e[0]] = Math.round(((mods[e[0]] || 0) + (op === '-' ? -n : +n) * e[1]) * 1e4) / 1e4;
      continue;
    }
    const [k, a, b] = w.split(':');
    if (k === 'when') mods.when = a;
    else if (k === 'trait') (mods.traits ||= []).push(a);
    else if (k === 'immune') (mods.immune ||= []).push(a);
    else if (k === 'resist') (mods.resist ||= {})[a] = Math.round((1 - b / 100) * 1000) / 1000;
    else if (k === 'dtype') (mods.dmgType ||= {})[a] = b / 100;
    else if (k === 'bane') { (mods.bane ||= {})[a] = b / 100; (mods.spellBane ||= {})[a] = b / 100; } // (a class's, not a weapon's: spells too)
    else if (k === 'two') mods.twoWeapon = +(a || 1);
    else if (k === 'undying' || k === 'immortal' || k === 'sunproof') mods[k] = 1;
    else if (k === 'armour') mods.armorPenalty = -1;
    else throw new Error(`kit: no such passive word: ${w}`);
  }
  if (mods.ignoreDef) mods.ignoreMdef = mods.ignoreDef; // ... and so with going through armour
  return mods;
}

// ---------------- What it costs ----------------
const sumW = (list, on) => (list || []).reduce((s, [id, ch, turns, val]) => { const v = typeof val === 'number' && typeof VAL[id] === 'number' ? val / VAL[id] : 1; return s + (WORTH[id] || 2) * ch * Math.min(4, turns) ** 0.8 * v * on; }, 0);
export function costOf(A) {
  const spell = A.stat, area = A.aoe ? 1 + 0.4 * A.aoe : A.line || A.cone ? 1.4 : A.bounce ? 1 + 0.25 * A.bounce : 1;
  let v = (A.power || 0) * (A.hits || 1) * (A.kind === 'heal' ? 6.5 : spell ? 6.5 : 4.2) + (A.base || 0) * 0.08;
  if (A.kind === 'melee' || A.kind === 'ranged') v -= 1.4; // a plain blow is free
  v *= area;
  v += sumW(A.status, area) + sumW(A.selfStatus, A.allies ? 1 + 0.35 * (A.aoe || 1) : 0.9);
  v += (A.critBonus || 0) * 0.05 + (A.acc || 0) * 0.03 + (A.ignoreDef || 0) * 3 + (A.lifesteal || 0) * 6 + (A.push || 0) * 0.5 + (A.pull || 0) * 0.7 + (A.execute || 0) * 14 + (A.mpSteal || 0) * 6 + (A.perIll || 0) * 6 + (A.delay || 0) * 7;
  if (A.lowHp) v += 2; if (A.burst) v += 2; if (A.teleportBehind) v += 3; if (A.blink) v += 4; if (A.cleanse) v += A.cleanse === 'all' ? 4 : 2; if (A.dispel) v += 4; if (A.reveal) v += 1; if (A.charge) v += 1;
  if (A.again) v += 12; if (A.revive) v += 24 + 20 * A.revive; if (A.ground) v += 2.5 * (A.ground[1] || 2) ** 0.7; if (A.summon) v += 5 + 3 * (A.summon.n || 1) + Math.min(8, A.summon.turns) * 0.6; if (A.sure) v += 0.6; if (A.steal) v += 1; if (A.draw) v += 1.2 * A.draw;
  for (const K of A.kn || []) v += knackWorth(K, false, WORTH) * 12;
  if (A.hpCost) v -= A.hpCost * 40; if (A.uses) v *= 0.8; if (A.selfIll) v -= 3;
  return Math.max(2, v);
}
const cdOf = (v, A) => (A.uses ? 0 : v < 4.5 ? 1 : v < 9 ? 2 : v < 15 ? 3 : v < 24 ? 4 : v < 34 ? 5 : 6);

// ---------------- The words ----------------
const UNTIL = (n) => (n === 1 ? 'Until the end of your next turn' : `For ${n} turns`); // (what he does with Infinity: data/infinity.js)
const TURNS = (n) => (n >= 90 ? 'for the rest of the battle' : `for ${n} turn${n === 1 ? '' : 's'}`);
// what a debuff is called, and what it does to them: [the doing of it (#: to whom), what it means]
// what a summon is called, one or many: 'a wolf', '3 lizardmen', 'Old Grey Mother'
const PROPER = new Set(['biscuit', 'number nine', 'colossus']);
const called = ({ id, n, name }) => {
  if (NAMED[id]) return NAMED[id];
  const w = name || id.replace(/_/g, ' ');
  if (n > 1) return `${n} ${/is$/.test(w) ? `${w}es` : /s$/.test(w) ? w : /man$/.test(w) ? w.replace(/man$/, 'men') : /f$/.test(w) ? w.replace(/f$/, 'ves') : /(ch|sh|x)$/.test(w) ? `${w}es` : `${w}s`}`;
  if (PROPER.has(w)) return w === 'colossus' ? 'a colossus' : w.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  if (/^(the|her|his|your|its|one|a|an) /.test(w) || /(Mother|Father|Grandfather|Fury)\b/.test(w)) return w;
  return `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;
};
const ILL = { stun: ['Stun #', 'they lose their turn'], sleep: ['put # to Sleep', 'they miss their turns until something hurts them'], charm: ['Charm #', 'they attack their own side until something hurts them'], fear: ['Frighten #', 'they run away, and deal 20% less damage'], root: ['Root #', 'they cannot move'], slow: ['Slow #', 'their turns come 40% later, and they move 1 cell less'], poison: ['Poison #', 'it hurts them every turn'], burn: ['set # alight', 'fire damage every turn'], bleed: ['make # Bleed', 'it hurts them every turn'], blind: ['Blind #', '−30 accuracy'], silence: ['Silence #', 'they cannot cast spells'], mark: ['Mark #', 'they take 20% more damage'], taunt: ['Taunt #', 'they must attack you'], fester: ['make # Fester', 'healing does half as much for them'], frozen: ['Freeze #', 'they lose a turn'], wet: ['soak #', 'lightning hurts them more, and frost freezes them'], hatted: ['put a hat on #', 'your cards never miss them and strike 25% harder, and they may fumble with it and lose a turn'] };
// ... and the ones that are a number taken off them
const CUT = { atk_down: (it, n) => `make ${it} deal ${pc(n)} less damage`, def_down: (it, n) => `cut ${it === 'them' ? 'their defence' : `the defence of ${it}`} by ${pc(n)}`, mdef_down: (it, n) => `cut ${it === 'them' ? 'their magic defence' : `the magic defence of ${it}`} by ${pc(n)}` };
const say = (id, v, n0) => {
  const n = typeof v === 'number' ? v : VAL[id];
  if (id === 'atk_up') return `+${pc(n)} damage`; if (id === 'atk_down') return `−${pc(n)} damage`; if (id === 'def_up') return `+${pc(n)} defence`; if (id === 'def_down') return `−${pc(n)} defence`;
  if (id === 'mdef_up') return `+${pc(n)} magic defence`; if (id === 'mdef_down') return `−${pc(n)} magic defence`; if (id === 'eva_up') return `+${n} evasion`; if (id === 'acc_up') return `+${n} accuracy`; if (id === 'regen') return `${pc(n)} of health back each turn`;
  if (id === 'empower') return `+${pc(n)} Spell, Nature and Healing power`; if (id === 'shield') return n0?.best ? `a barrier that soaks up about ${Math.round(10 + n0.best[1] * 1.5)} damage` : `a barrier that soaks up damage (10 + 150% of ${HIGHEST})`; if (id === 'haste') return 'Haste'; if (id === 'hidden') return 'Hidden'; if (id === 'fortress') return 'half damage taken';
  if (id === 'masked') return `${n > 1 ? `${n} masks` : 'a mask'} (the ${n > 1 ? `first ${n} blows` : 'first blow'} aimed at them alone strike${n > 1 ? '' : 's'} only the mask)`; if (id === 'decoy') return `${n} double${n > 1 ? 's' : ''} about you (a blow aimed at you alone strikes a double instead)`;
  if (id === 'guard') return 'On Guard (far more likely to strike back)'; if (id === 'bless') return 'a Blessing (+10 accuracy, +10% damage)'; if (id === 'rage') return 'Rage (+50% damage, −25% defence, no fear)'; if (id === 'mindward') return 'a guarded mind (no charm, fear or sleep)'; if (id === 'flameblade') return 'a burning weapon (extra fire damage with every hit)';
  if (id.startsWith('ward_')) return `a ward against ${id.slice(5)} (half damage from it)`;
  return id;
};
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
// The good ones, as a sentence says them. Most are something you get ("+20% damage", "Haste"); these are something that
// you do or are, and have a verb of their own. who: 'you'; 'one' (a friend, that friend); 'many' (friends, you and
// every friend). One who guards others is a sentence apart (GUARDED): it is about two people.
const OWN = {
  fortress: (V) => `${V('take', 'takes')} half damage`, mindward: () => 'cannot be charmed, frightened or put to sleep', hidden: (V) => `${V('are', 'is')} Hidden`,
  guard: (V) => `${V('are', 'is')} On Guard (far more likely to strike back)`, regen: (V, n) => `${V('regain', 'regains')} ${pc(n)} of health each turn`,
};
const own = (id) => OWN[id] || (id.startsWith('ward_') ? (V) => `${V('take', 'takes')} half damage from ${{ cold: 'cold', weapon: 'weapons' }[id.slice(5)] || HARM[id.slice(5)] || id.slice(5)} attacks` : null);
// ids: [[status, strength]...] -> 'get +20% damage and Haste, and take half damage'
const doing = (who, ids, N) => {
  const V = (a, b) => (who === 'one' ? b : a), things = [], acts = [];
  for (const [id, v] of ids) { const f = own(id); if (f) acts.push(f(V, typeof v === 'number' ? v : VAL[id])); else things.push(who === 'you' ? say(id, v, N).replace(/aimed at them alone/, 'aimed at you alone') : say(id, v, N).replace(/about you \(a blow aimed at you alone/, 'about them (a blow aimed at them alone')); }
  const p = [...(things.length ? [`${V('get', 'gets')} ${list(things)}`] : []), ...acts];
  return p.length === 2 && things.length > 1 ? p.join(', and ') : list(p);
};
const GUARDED = (whom, t) => `an attack aimed only at ${whom} hits you instead ${TURNS(t)}, as long as you are right next to them`;
const GUARDS = (t) => `You protect them ${TURNS(t)}: an attack aimed at just one of those friends hits you instead, as long as you are right next to that friend.`;
const SPOIL = { fire: 'it burns whoever stands in it', brambles: 'they are slow to cross, and hurt whoever stands in them', smoke: 'whoever stands in it can only be aimed at from the next cell', holy: 'it mends your side, and hurts the undead and demons', unholy: 'it hurts living foes and mends the undead on your side', spirit: 'it cleanses your side and gives them back MP', bones: 'nobody can pass' };
export const HIGHEST = 'your highest power (whichever is highest of Spell, Nature and Healing power, Presence and Technique)';
const named = (t) => { let n = 0; return t.replace(/your highest power(?! \(whichever)/g, () => (n++ ? 'that power' : HIGHEST)); }; // (said in full once)
export const skillText = (A) => skillLines(A).map(([t]) => t).join(' ');
const HARM = { negative: 'negative-energy', slash: 'slashing', pierce: 'piercing', sonic: 'sound' };
const about = (lo, hi = lo) => (Math.round(lo) === Math.round(hi) ? `about ${Math.round(lo)}` : `about ${Math.round(lo)} to ${Math.round(hi)}`);
// What a skill does, a line at a time: [what happens, how that number is come by]. N: the numbers of whoever uses it
// (data/abilities.js numbersFor), so that it can say how much it is for them: { power: ['Technique', 12, 'it grows with
// Dexterity'], best: the highest of the five, hit: [low, high] of a plain blow }; without them, only the rule.
export function skillLines(A, N = null) {
  if (N?.s) A = atReach(A, N.s); // (how far it reaches for whoever is reading: data/reach.js)
  const lines = [], out = { push: (t, how) => lines.push([t, how || null]) }, P0 = A.school === 'trick' ? 'Trick power' : A.best ? HIGHEST : A.school === 'song' ? 'Presence' : A.stat === 'heal' || A.school === 'divine' ? 'Healing power' : A.school === 'nature' || A.school === 'spirit' ? 'Nature power' : 'Spell power';
  const pw = N?.power, P = A.best || pw ? P0 : `your ${P0}`, sum = (k) => `${A.base ? `${A.base} + ` : ''}${pc(A.power)} of `;
  const from = () => (A.best ? `your ${pw[0]} (${Math.round(pw[1])}), the highest of your powers: ${pw[2]}` : `your ${pw[0]} (${Math.round(pw[1])})`);
  const R = A.requires;
  if (R?.shield) out.push('Needs a shield.');
  else if (R?.weapon) out.push(`Needs ${R.unarmed ? 'bare fists, wraps, knuckles or a staff' : ({ sword: 'a sword', katana: 'a katana or sword', bow: 'a bow', gun: 'a gun', dagger: 'a dagger or kunai', whip: 'a whip', axe: 'an axe', spear: 'a spear, halberd or javelin', rapier: 'a rapier', scythe: 'a scythe', hammer: 'a warhammer, mace or club', javelin: 'a javelin or spear', fans: 'war fans', shuriken: 'shuriken or kunai', greatsword: 'a greatsword, greataxe, warhammer or halberd' })[R.weapon[0]] || `a ${R.weapon[0]}`}.`);
  else if (R?.unarmed) out.push('Needs bare fists, wraps or knuckles.');
  if (A.hpCost) out.push(`Costs you ${pc(A.hpCost)} of your health.`);
  if (A.later) out.push(`You draw a circle now. It goes off ${A.later > 1 ? `${A.later} turns later` : 'at the start of your next turn'}${A.later > 1 ? ', as your turn starts' : ''}.`);
  const n = A.range ?? 1, who = A.later && A.target === 'cell' ? `every foe within ${A.aoe || 0} cell${A.aoe > 1 ? 's' : ''} of where you drew it (up to ${n} cells away)` : A.everyone ? 'every foe on the field' : A.target === 'self' && A.aoe ? `every foe within ${A.aoe} cell${A.aoe > 1 ? 's' : ''} of you` : A.line ? `everyone in a line ${A.line} cells long, friends too` : A.cone ? `every foe in a cone ${A.cone} cells long` : `${A.aoe ? 'a foe' : 'one foe'}${n === 'weapon' ? '' : n <= 1 ? ' beside you' : ` up to ${n} cells away`}${A.aoe ? ` and every other foe within ${A.aoe} cell${A.aoe > 1 ? 's' : ''} of it` : ''}`;
  if (A.teleportBehind) out.push(`Appear behind a foe up to ${n} cells away.`);
  if (A.charge) out.push(`Run up to ${A.range} cells straight at a foe.`);
  if (A.power && A.kind !== 'heal') {
    const kind = A.dtype && A.dtype !== 'weapon' ? `${HARM[A.dtype] || A.dtype} damage` : 'damage', to = A.charge || A.teleportBehind ? (A.aoe ? `it and every other foe within ${A.aoe} cell${A.aoe > 1 ? 's' : ''} of it` : 'it') : who, hits = A.hits === 'missiles' ? '' : A.hits > 1 ? `${A.hits} hits of ` : '';
    const cap = (t) => t[0].toUpperCase() + t.slice(1);
    if (A.stat) {
      if (pw) out.push(cap(`${hits}${about((A.base || 0) + A.power * pw[1])} ${kind} to ${to}.`), `${sum()}${from()}. Their magic defence takes some off.`);
      else out.push(cap(`${hits}${kind} to ${to}: ${sum()}${P}.`));
    } else if (N?.hit) out.push(cap(`${hits}${about(N.hit[0] * A.power, N.hit[1] * A.power)} ${kind} to ${to}.`), `${pc(A.power)} of a normal hit with what you are holding. Their armour takes some off.`);
    else out.push(cap(`${hits}${kind} to ${to}: ${pc(A.power)} of a normal hit${hits ? ' each' : ''}.`));
  }
  if (A.kind === 'heal' && !A.revive) {
    const w = A.target === 'self' ? (A.aoe ? `You and every friend within ${A.aoe} cell${A.aoe > 1 ? 's' : ''} recover` : 'You recover') : `A friend ${n > 1 ? `up to ${n} cells away` : 'beside you'} recovers`;
    if (pw) out.push(`${w} ${about((A.base || 0) + A.power * pw[1])} health.`, `${sum()}${from()}.`);
    else out.push(`${w} health: ${sum()}${P}.`);
  }
  if (A.revive) out.push(`Bring back a fallen friend with ${pc(A.revive)} of their health.`);
  if (A.kind === 'summon') out.push(`Summons ${called(A.summon)} to fight for you ${TURNS(A.summon.turns)}.${PURGATORY_MONSTERS[A.summon.id] ? ` Treacherous: it goes for your foes first, but on a turn when it can reach none of them there is a ${pc(TREACHERY)} chance that it goes for whoever stands nearest, friend or foe.` : ''}${CALLED_TOO[A.summon.id] ? ` ${CALLED_TOO[A.summon.id]}` : ''}`);
  if (A.luck) out.push(`Luck decides its strength: from ×${A.luck[0]} to ×${A.luck[1]}.`);
  if (A.ignoreDef) out.push(`Ignores ${pc(A.ignoreDef)} of their defence.`); if (A.ignoreMdef) out.push(`Ignores ${pc(A.ignoreMdef)} of their magic defence.`);
  if (A.critBonus) out.push(`+${A.critBonus}% critical-hit chance.`); if (A.acc) out.push(`${A.acc > 0 ? '+' : '−'}${Math.abs(A.acc)} accuracy.`); if (A.sure) out.push('Never misses.');
  if (A.backBonus) out.push(`Hits ${pc(A.backBonus / 2)} harder from behind, on top of the 25% that any blow from behind gets.`);
  for (const [k, v] of Object.entries(A.vs || {})) out.push(`Deals ${v} times the damage to ${k === 'undead' ? 'the undead' : `${k}s`}.`);
  if (A.gathers) out.push(`It hits 10% harder for every attack that Infinity has stopped since you last used it, up to 60% harder.`);
  if (A.lowHp) out.push(`Deals ${A.lowHp.mul} times the damage to a foe under ${pc(A.lowHp.under)} health.`); if (A.execute) out.push(`A foe left under ${pc(A.execute)} health dies outright (never a boss).`);
  if (A.perIll) out.push(`+${pc(A.perIll)} damage for each debuff on them.`); if (A.burst) out.push('Their poison, burns and bleeding do all the damage they have left at once.');
  if (A.bounce) out.push(`Leaps on to ${A.bounce} more foe${A.bounce > 1 ? 's' : ''} nearby.`); if (A.push) out.push(`Throws them back ${A.push} cell${A.push > 1 ? 's' : ''}.`); if (A.pull) out.push(`Drags them ${A.pull} cell${A.pull > 1 ? 's' : ''} toward you.`);
  if (A.lifesteal) out.push(`Heals you by ${pc(A.lifesteal)} of the damage.`); if (A.mpSteal) out.push(`Drains MP from them equal to ${pc(A.mpSteal)} of the damage dealt, and you get that MP.`);
  // ills on the foe
  const bare = !A.power || A.kind === 'heal';
  let told = false;
  const them = () => { const t = bare && !told ? who : 'them'; told = true; return t; }; // (a skill that does no damage has not yet said whom it is for)
  if (A.delay) { const t = them(); out.push(`${t === 'them' ? 'Their next turn' : `The next turn of ${t}`} comes ${pc(A.delay)} later (half as much for a boss).`); }
  if (A.dispel) out.push(`Strips every buff from ${them()}${A.power && A.kind !== 'heal' ? ' before the damage is worked out' : ''}.`);
  const spot = A.kind === 'buff' && A.target === 'cell', own1 = A.kind === 'heal' && A.target === 'self';
  if (A.target === 'ally' || own1 || spot) { // (told together: all that lasts as long, in one sentence)
    const T = {}; for (const [id, , t, v] of A.status || []) if (id !== 'guarded' && !INF_SAY[id]) (T[t] ||= []).push([id, v]);
    for (const [t, l] of Object.entries(T)) { out.push(`${spot ? `A friend standing on that spot ${doing('one', l, N)}` : own1 ? `${A.aoe ? 'All of you' : 'You'} ${doing(A.aoe ? 'many' : 'you', l, N)}` : A.kind === 'buff' && !told ? `A friend ${n > 1 ? `up to ${n} cells away` : 'beside you'} ${doing('one', l, N)}` : `They ${doing('many', l, N)}`} ${TURNS(+t)}.`); told = true; }
    const g = (A.status || []).find(([id]) => id === 'guarded'); if (g) { const s = GUARDED(told ? 'that friend' : `a friend ${n > 1 ? `up to ${n} cells away` : 'beside you'}`, g[2]); out.push(`${s[0].toUpperCase()}${s.slice(1)}.`); told = true; }
    for (const [id, , t] of A.status || []) if (INF_SAY[id]) { out.push(INF_SAY[id](UNTIL(t), told ? 'that friend' : `a friend ${n > 1 ? `up to ${n} cells away` : 'beside you'}`)); told = true; }
  } else for (const [id, ch, t, v] of A.status || []) {
    const odds = ch >= 1 ? '' : `${pc(ch)} chance to `, w = ILL[id], it = bare && !told ? who : 'them', up = (t) => t[0].toUpperCase() + t.slice(1);
    told = true;
    if (INF_SAY[id]) { out.push(INF_SAY[id](UNTIL(t), it)); continue; }
    if (w) out.push(up(`${odds}${w[0].replace('#', it)} ${TURNS(t)} (${w[1]}).`));
    else if (CUT[id]) out.push(up(`${odds}${CUT[id](it, typeof v === 'number' ? v : VAL[id])} ${TURNS(t)}.`));
    else out.push(up(`${odds}leave ${it} with ${say(id, v, N)} ${TURNS(t)}.`));
  }
  // what it does for the user, or the side
  const byT = {};
  for (const [id, , t, v] of A.selfStatus || []) if (id !== 'guarded' && id !== 'taunt' && !INF_SAY[id]) (byT[t] ||= []).push([id, v]);
  const side = A.everyone ? 'Everyone on your side' : `You and every friend within ${A.aoe} cell${A.aoe > 1 ? 's' : ''}`;
  for (const [i, [t, l]] of Object.entries(byT).entries()) out.push(`${i ? (A.allies ? 'All of you also' : 'You also') : A.allies ? side : 'You'} ${doing(!A.allies ? 'you' : A.everyone && !i ? 'one' : 'many', l, N)} ${TURNS(+t)}.`.replace(/ also (are|cannot be) /, ' $1 also '));
  for (const [id, , t] of A.selfStatus || []) if (INF_SAY[id]) out.push(named(INF_SAY[id](A.hard ? `For ${t} rounds (this one and the next)` : UNTIL(t))));
  const tn = (A.selfStatus || []).find(([id]) => id === 'taunt'); if (tn) out.push(`Every foe within ${CALL_OUT} cells of you must attack you ${TURNS(tn[2])} (Taunt).`);
  const gd = A.allies && (A.selfStatus || []).find(([id]) => id === 'guarded');
  if (gd) out.push(Object.keys(byT).length ? GUARDS(gd[2]) : GUARDS(gd[2]).replace('protect them', `protect ${A.everyone ? 'your whole side' : `every friend within ${A.aoe} cell${A.aoe > 1 ? 's' : ''}`}`));
  let said = lines.some(([t]) => t.includes(HIGHEST));
  const foes = A.kind === 'heal' ? (A.target === 'self' ? 'near' : 'mend') : ['buff', 'summon'].includes(A.kind) ? 'near' : A.aoe || A.cone || A.line || A.everyone || A.bounce ? 'area' : ''; // (whom 'the foe' means: data/knacks.js)
  if (A.blink) out.push(`Move at once to a free cell up to ${A.blink} away.`); if (A.brings) out.push('If your Infinity is on, every friend beside you comes along.'); // (what else it does, it does once you are there)
  for (const K of A.kn || []) { const t = knackText(K, false, foes, A.kind === 'heal'); out.push(t.includes(HIGHEST) ? t : said ? t.replace(/your highest power/g, 'that power') : named(t)); said ||= t.includes('your highest power'); }
  if (A.cleanse) out.push(A.cleanse === 'all' || A.cleanse.length > 6 ? 'Every debuff is lifted.' : 'Poison, burns, bleeding, blindness and festering are cured.');
  if (A.again) out.push(`${A.kind === 'buff' && !told ? `A friend ${n > 1 ? `up to ${n} cells away` : 'beside you'} takes` : 'They take'} another turn at once.`); if (A.ground) out.push(`Leaves ${({ fire: 'fire', brambles: 'brambles', smoke: 'smoke', holy: 'holy ground', unholy: 'defiled ground', spirit: 'a spirit circle', bones: 'a wall of bones' })[A.ground[0]]} ${A.power || A.target !== 'cell' ? 'there' : `on a spot up to ${n} cells away`} ${TURNS(A.ground[1])} (${SPOIL[A.ground[0]]}).`);
  if (A.needsInf) out.push('You can use it only while Infinity is on.'); if (A.hard) out.push(`It is ready again ${A.cd} rounds after it ends, and nothing can bring it back sooner.`); if (A.reveal) out.push('Reveals the hidden foes near you.'); if (A.draw) out.push(`You draw ${A.draw > 1 ? `${A.draw} cards` : 'a card'}.`); if (A.quick) out.push('It does not use up your action.'); if (A.still) out.push('You can use it only before you move.'); if (A.uses) out.push(A.uses > 1 ? `${A.uses} times a battle.` : 'Once a battle.');
  return lines;
}

const ALL_ILLS = ['poison', 'fester', 'burn', 'bleed', 'blind', 'slow', 'root', 'silence', 'fear', 'atk_down', 'def_down', 'mdef_down', 'mark', 'stun', 'sleep', 'charm'];
// 'Name|spec|look' (with the kit's defaults) -> [id, ability]. A skill renamed since keeps the id that saves know it by: 'k_old_name=Name|...'
export function readSkill(line, o = {}) {
  const [head, spec, look = ''] = line.split('|').map((x) => x.trim()), kept = /^(k_\w+)=(.+)$/.exec(head), name = kept ? kept[2] : head;
  const words = spec.split(/\s+/);
  if (words[0] === 'pet') return petSkill(name, words.slice(1), look, o);
  const k = words.shift(), kind = KIND[k];
  if (!kind) throw new Error(`kit: ${name}: no such kind "${k}"`);
  const id = kept ? kept[1] : slug(name), school = o.school || 'martial';
  if (k === 'P') { const mods = passive(words, name); return [id, { name, kind, school, kit: true, mods, look, desc: '' }]; }
  const A = { name, kind, school, kit: true };
  A.target = { m: 'enemy', r: 'enemy', s: 'enemy', h: 'ally', b: 'self', p: 'self', a: 'ally', d: 'enemy', u: 'cell', g: 'cell' }[k];
  if (k === 'm') { A.range = 1; A.dtype = 'weapon'; A.requires = { melee: true }; }
  if (k === 'r') { A.range = 'weapon'; A.dtype = 'weapon'; A.power = 1; }
  if (k === 's') { A.range = 5; A.stat = school === 'trick' ? 'tatk' : 'matk'; A.dtype = o.dtype || 'arcane'; }
  if (k === 'h') { A.range = 5; A.stat = school === 'trick' ? 'tatk' : 'heal'; if (o.energy) A.energy = o.energy; }
  if (k === 'a') A.range = 4; if (k === 'd') A.range = 4; if (k === 'u' || k === 'g') A.range = 3;
  if (k === 'p') { A.allies = true; A.aoe = 3; }
  let force = null, cost = null, cd = null;
  for (const w of words) {
    let t;
    if (isKnack(w)) (A.kn ||= []).push(readKnack(w, false, STATUS_IDS));
    else if (DT.includes(w)) A.dtype = w;
    else if ((t = w.match(/^x([\d.]+)$/))) A.power = +t[1];
    else if ((t = w.match(/^\+(\d+)$/))) A.base = +t[1];
    else if ((t = w.match(/^\*(\d+)$/))) A.hits = +t[1];
    else if ((t = w.match(/^r(\d+)$/))) A.range = +t[1];
    else if (w === 'rw') A.range = 'weapon';
    else if ((t = w.match(/^a(\d+)$/))) A.aoe = +t[1];
    else if ((t = w.match(/^l(\d+)$/))) { A.line = +t[1]; A.target = 'cell'; if (k === 'm' || k === 's') A.range = +t[1]; }
    else if ((t = w.match(/^cone(\d)$/))) { A.cone = +t[1]; A.range = +t[1]; A.target = 'cell'; }
    else if ((t = w.match(/^c(\d+)$/))) { A.charge = true; A.range = +t[1]; }
    else if (w === 'self') { A.target = 'self'; delete A.range; }
    else if ((t = w.match(/^acc(-?\d+)$/))) A.acc = +t[1];
    else if ((t = w.match(/^crit(\d+)$/))) A.critBonus = +t[1];
    else if ((t = w.match(/^back([\d.]+)$/))) A.backBonus = +t[1];
    else if ((t = w.match(/^ign([\d.]+)$/))) { if (A.stat) A.ignoreMdef = +t[1]; else A.ignoreDef = +t[1]; }
    else if ((t = w.match(/^steal([\d.]+)$/))) A.lifesteal = +t[1];
    else if ((t = w.match(/^mpsteal([\d.]+)$/))) A.mpSteal = +t[1];
    else if ((t = w.match(/^push(\d)$/))) A.push = +t[1];
    else if ((t = w.match(/^pull(\d)$/))) A.pull = +t[1];
    else if ((t = w.match(/^exec([\d.]+)$/))) A.execute = +t[1];
    else if ((t = w.match(/^low([\d.]+):([\d.]+)$/))) A.lowHp = { under: +t[1], mul: +t[2] };
    else if ((t = w.match(/^vs:(\w+):([\d.]+)$/))) (A.vs ||= {})[t[1]] = +t[2];
    else if ((t = w.match(/^perill([\d.]+)$/))) A.perIll = +t[1];
    else if ((t = w.match(/^bounce(\d)$/))) A.bounce = +t[1];
    else if ((t = w.match(/^luck([\d.]+):([\d.]+)$/))) A.luck = [+t[1], +t[2]];
    else if ((t = w.match(/^hp([\d.]+)$/))) A.hpCost = +t[1];
    else if ((t = w.match(/^delay([\d.]+)$/))) A.delay = +t[1];
    else if ((t = w.match(/^revive([\d.]+)$/))) { A.revive = +t[1]; A.field = true; A.range = Math.min(A.range, 3); }
    else if ((t = w.match(/^blink(\d)$/))) { A.blink = +t[1]; A.range = +t[1]; A.target = 'cell'; A.kind = 'utility'; }
    else if ((t = w.match(/^uses(\d)$/))) A.uses = +t[1];
    else if ((t = w.match(/^draw(\d)$/))) A.draw = +t[1];
    else if ((t = w.match(/^later(\d)$/))) A.later = +t[1];
    else if ((t = w.match(/^fx:(\w+):(\w+)(?::(\d))?$/))) A.fx = [t[1], t[2], +(t[3] || 0)];
    else if ((t = w.match(/^ground:(\w+):(\d)$/))) A.ground = [t[1], +t[2]];
    else if ((t = w.match(/^sum:(\w+):(\d):(\d+)(?::(.+))?$/))) A.summon = { id: t[1], n: +t[2], turns: +t[3], ...(t[4] ? { name: t[4].replace(/_/g, ' ') } : {}) };
    else if ((t = w.match(/^need:(\w+)$/))) { if (!(t[1] in NEED)) throw new Error(`kit: ${name}: need ${t[1]}`); if (NEED[t[1]]) A.requires = NEED[t[1]]; else delete A.requires; }
    else if ((t = w.match(/^(mp|sp)(\d+)?$/))) { force = t[1]; if (t[2]) cost = +t[2]; }
    else if ((t = w.match(/^cd(\d+)$/))) cd = +t[1];
    else if (w === 'behind') { A.teleportBehind = true; if (A.range === 1) A.range = 5; }
    else if (['sure', 'quick', 'still', 'dispel', 'reveal', 'again', 'burst', 'steal', 'everyone'].includes(w)) A[w] = true;
    else if (w === 'brings') A.brings = true;
    else if (w === 'hard') A.cdRounds = A.cdAfter = A.hard = true; // it lasts, and is waited for, in rounds; the wait begins when it is over, and nothing shortens it
    else if (w === 'gathers') A.gathers = 0.1; // (Infinity's: rpg/infinity.js)
    else if (w === 'cleanse') A.cleanse = ['poison', 'fester', 'burn', 'bleed', 'blind'];
    else if (w === 'cleanall') A.cleanse = ALL_ILLS;
    else if (w === 'spirit' || w === 'none') A.energy = w;
    else if (w === 'matk') A.stat = 'matk'; // a heal worked by craft, not by prayer
    else if ((t = w.match(/^(@?)([a-z_]+?)(?:(\.\d+|\d(?:\.\d+)?))?:(\d+)(?::([\d.]+))?$/))) {
      const [, me, st, ch, turns, val] = t, v = val != null ? +val : VAL[st];
      const row = v == null ? [st, ch ? +ch : 1, +turns] : [st, ch ? +ch : 1, +turns, v];
      if (!WORTH[st] && !st.startsWith('ward_')) throw new Error(`kit: ${name}: no such status ${st}`);
      ((me || k === 'b' || k === 'p') && !(k === 'a') ? (A.selfStatus ||= []) : (A.status ||= [])).push(row);
    } else throw new Error(`kit: ${name}: "${w}"?`);
  }
  if (k === 'm' && A.requires?.melee && o.need && !words.some((w) => w.startsWith('need:'))) A.requires = NEED[o.need];
  if (k === 'r' && o.need && !words.some((w) => w.startsWith('need:'))) A.requires = NEED[o.need];
  if ((k === 'm' || k === 's' || k === 'd') && A.aoe && words.includes('self')) A.target = 'self';
  if (A.later) { A.aoe ||= 1; if (A.target === 'enemy') A.target = 'cell'; } // drawn on the ground, foe there or not
  if (A.everyone) { A.target = 'self'; A.aoe = 9; delete A.range; } // (combat.js within: the whole field; 9 is how big it looks)
  if (A.teleportBehind && !A.power) A.kind = 'utility';
  if (A.kind === 'buff' && !A.kn && (A.selfStatus || A.status)?.every(([st]) => INF_SAY[st])) A.needsInf = true; // (nothing without it: combat.js canUse)
  if (k === 'h' && A.revive) A.power = undefined;
  if (A.stat && !['arcane', 'necro', 'nature', 'divine', 'song', 'spirit', 'trick'].includes(school)) A.best = true; // worked with whatever they are best at (rpg/arts.js arBest)
  if (A.power && A.kind !== 'heal') for (const K of A.kn || []) for (const D of K.do) if (D.e === 'strip' || D.e === 'rob') D.b = 1; // (before the damage: rpg/knacks.js knFirst, and the card says so)
  if (A.summon) A.summon.of ??= CALLED_OF[A.summon.id] ?? (A.summon.n > 2 ? 0.55 : A.summon.n > 1 ? 0.65 : 0.8); // it grows with whoever calls it
  const v = costOf(A), res = force || o.res || (school === 'martial' ? 'sp' : 'mp');
  A[res] = cost ?? Math.max(2, Math.round(v * (res === 'mp' ? 1.35 : 1)));
  const c = cd ?? cdOf(v, A);
  if (c) A.cd = c;
  // healing magic mends between fights too, as the old healers' did (game.js castField); a fighter's second wind is for a fight
  if (k === 'h' && !A.revive && A.mp && (A.target === 'ally' || A.aoe)) A.field = true;
  A.look = look;
  for (const x of Object.keys(A)) if (A[x] === undefined) delete A[x];
  return [id, A];
}
// A partner's: taught to the guest as a passive (it is the partner's to use), with what it gives the partner beside it:
// pet { mods } a passive of its own, or pet { skill } a skill, which is made a second ability (id + '__pet').
export const PET_NAME = { trick: 'The cat', arcane: 'The dragon' };
function petSkill(name, words, look, o) {
  const id = slug(name), who = o.pet || PET_NAME[o.school] || 'Your partner', A = { name, kind: 'passive', school: o.school || 'arcane', kit: true, mods: {}, look, desc: '', who };
  if (words[0] === 'P') A.pet = { mods: passive(words.slice(1)) };
  else {
    const [, S] = readSkill(`${name}|${words.join(' ')}|`, { school: 'monster', dtype: o.dtype || 'slash', res: 'sp' });
    delete S.look;
    if (S.requires) delete S.requires;
    A.pet = { skill: `${id}__pet` }; A.made = S;
  }
  return [id, A];
}
// A file of kits (data/kits/*.js): '# class need:x school:y', then 'm' and his lines, 'f' and hers, three to a slot;
// a class whose kit is one for both has its lines straight after its name.
export function readKits(text) {
  const out = {};
  let K = null, to = null;
  for (const raw of text.split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('//')) continue;
    if (l.startsWith('# ')) {
      const [cls, ...o] = l.slice(2).split(/\s+/);
      if (out[cls]) throw new Error(`kit: ${cls} written twice`);
      K = out[cls] = { o: Object.fromEntries(o.map((x) => x.split(':'))) }; to = K.s = [];
    } else if (l === 'm' || l === 'f') { delete K.s; to = K[l] = []; } else {
      if (!to.length || to.at(-1).length === 3) to.push([]);
      to.at(-1).push(l);
    }
  }
  return out;
}
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1), petWho = (A) => (A.pet.skill ? `${A.who} learns this: ` : `${A.who}'s own: `);
// What a skill's words say of Sleep and Charm in a succubus's hands (data/races.js beguile; rpg/combat.js applyStatus): each
// lasts a turn longer, and damage does not end it. (Words that say so already are left as they are.)
const HOLDS = /damage does not (wake|end)/;
export function beguiled(t, n = 1) {
  if (!n || !t || HOLDS.test(t)) return t;
  const more = (x) => `${+x + n} turn${+x + n === 1 ? '' : 's'}`;
  return t.replace(/\b((?:Charm|put) [^.;:(]*? for |(?:Charmed|Asleep) for |Charmed and fight for you for )(\d+) turns?/g, (all, a, x) => (/^put /.test(a) && !/ to Sleep for $/.test(a) ? all : a + more(x)))
    .replace(/until something hurts them/g, (_, at, s) => (/miss their turns $/.test(s.slice(0, at)) ? 'and damage does not wake them' : 'and damage does not end it'))
    .replace(/they miss their turns and damage/g, 'they miss their turns, and damage').replace(/they attack their own side and damage/g, 'they attack their own side, and damage')
    .replace(/\(any damage wakes them\)/g, '(damage does not wake them)').replace(/ Any damage wakes a sleeper\./g, ' Damage does not wake them.').replace(/; damage breaks it\)| until damaged\)/g, ', and damage does not end it)').replace(/ Damage breaks (it|the charm)\./g, ' Damage does not end it.');
}
export const HOLDER = 'succubus';
// What it does first; then the sentence that says how it looks.
export const fullText = (A, traits) => [A.pet ? petWho(A) + lower(A.pet.skill ? skillText(A.made) : passiveText(A.pet.mods, traits)) : A.kind === 'passive' ? passiveText(A.mods, traits).replace(/^\.$/, '') : skillText(A), ...(A.also || []), A.look ? A.look.replace(/[.?!…]?$/, (c) => c || '.') : ''].filter(Boolean).join(' ').trim();
// The same, for a card (ui/abtext.js): lines, as skillLines gives them
export function fullLines(A, traits, N = null) { return [...kitLinesOf(A, traits, N), ...(A.also || []).map((x) => [x])]; }
function kitLinesOf(A, traits, N) {
  if (A.pet?.skill) return [[petWho(A)], ...skillLines(A.made)];
  if (A.kind !== 'passive' && !A.pet) return skillLines(A, N);
  const t = passiveText(A.pet ? A.pet.mods : A.mods, traits).replace(/\.$/, ''); if (!t) return [];
  const when = !A.pet && A.mods.when ? t.slice(0, t.indexOf(': ') + 1) : '';
  return [...(A.pet ? [[petWho(A)]] : when ? [[when]] : []), ...t.slice(when ? when.length + 1 : 0).split('; ').map((x) => [`${upper(x)}.`])];
}
// what a knack says of a status (data/knacks.js asks; the words are these)
STATUS_SAY.get = ({ w, e, ch, t, v }) => {
  const odds = ch && ch < 1;
  if (w === '!') {
    const it = 'the foe', I = ILL[e], does = I ? `${I[0].replace('#', it)} ${TURNS(t)}` : CUT[e] ? `${CUT[e](it, v ?? VAL[e])} ${TURNS(t)}` : `leave ${it} with ${say(e, v)} ${TURNS(t)}`;
    return odds ? `you have a ${pc(ch)} chance to ${does}` : `you ${does}`;
  }
  const bad = ILL[e] ? { slow: 'Slowed', root: 'Rooted', stun: 'Stunned', taunt: 'Taunted', mark: 'Marked', blind: 'Blinded', silence: 'Silenced' }[e] || e : null;
  const who = w === '&' ? 'friends within 3 cells' : w === '~' ? 'that friend' : 'you';
  if (e === 'taunt') return `every foe within ${CALL_OUT} cells of you must attack you ${TURNS(t)} (Taunt)`;
  if (bad) return `${who} ${w === '~' ? 'is' : 'are'} ${bad} ${TURNS(t)}`;
  if (e === 'guarded') return GUARDED(w === '~' ? 'that friend' : 'a friend within 3 cells', t);
  const does = doing(w === '&' ? 'many' : w === '~' ? 'one' : 'you', [[e, v]]);
  return `${who} ${odds ? does.replace(/^(gets?) /, `$1 (${pc(ch)} chance) `) : does} ${TURNS(t)}`;
};
