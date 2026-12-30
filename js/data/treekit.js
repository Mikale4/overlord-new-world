// What the class tree teaches: every kit (data/kit_*.js) read into skills, and which three each level of each class
// offers him or her. A base class has one kit for both; from the advancement on there is his (m) and hers (f).
import { CLASH_TEXT, DOMAIN_ROUNDS } from './domains.js';
import { readSkill, readKits, fullText, fullLines, beguiled, HOLDER, slug } from './kitlang.js';
import { readForms } from './wyrm.js';
import { TREE_CLASSES } from './tree.js';
import { OVERHAUL } from './overhaul.js';
import { JOB_KITS } from './kit_jobs.js';
import { RACE_KITS } from './kit_races.js';
import { KIT_TEXTS } from './kits/index.js';
import { OLD_LINES } from './oldraces.js';
import { RACE_LINES, raceSlots, givesWay, kitRace } from './racekits.js';
import spare from './kits/spare.js';
import { GIVEN as SUKUNAS, STANDS, STANDS_TEXT } from './kits/guest_sukuna.js';
import { GIVEN as GOJOS } from './kits/guest_gojo.js';
import { GIVEN as RUDEUS, INSIDE, INSIDE_TEXT } from './kits/guest_rudeus.js';
import { INF_TEXT, INF_PAST, INF_THROUGH } from './infinity.js';

export const KITS = { ...JOB_KITS, ...RACE_KITS, ...(OVERHAUL ? Object.assign({}, ...KIT_TEXTS.map(readKits)) : {}) };
// The new skills by id, for data/abilities.js to take in; and the three options: OPTIONS[class][sex][slot] = [id, id, id]
export const KIT_ABILITIES = {};
export const OPTIONS = {};
export const KIT_ERRORS = []; // lines that could not be read (tools/kitcheck.mjs, tests/tree.test.mjs: there are none)
const line = (l, o, cls) => {
  if (!l.includes('|')) return l; // a skill the game has already
  let id, A;
  try { [id, A] = readSkill(l, o); } catch (e) { KIT_ERRORS.push(`${cls}: ${e.message}`); return 'attack'; }
  if (KIT_ABILITIES[id]) { KIT_ERRORS.push(`"${A.name}" twice (${cls} and ${KIT_ABILITIES[id].by})`); return id; }
  A.by = cls;
  // (also: whole sentences said after what its words come to, kitlang.js fullText and fullLines)
  if (INF_TEXT[id]) A.also = INF_TEXT[id]; // Gojo's Infinity, and what has to do with it (data/infinity.js)
  if (id === STANDS) A.also = STANDS_TEXT;
  if (id === INSIDE) A.also = INSIDE_TEXT;
  if (id === 'k_domain_amplification') A.amplify = 2;
  if (cls === 'gw_world_cutting_slash' && ['World Cutting Slash','Sever Space'].includes(A.name)) {
    A.sever = true;
    A.ignoreDef = A.ignoreMdef = 1;
    A.also = ['It also cuts through resistances, guards, shields and barriers.'];
  }
  if (A.sever || (cls === 'gw_hollow_purple' && ['Hollow Purple','Unrestricted Purple'].includes(A.name))) {
    Object.assign(A,{superTier:true,tier:11,mp:0,cd:0,uses:1,superFamily:cls});
    A.also = [...(A.also || []), `${cls === 'gw_hollow_purple' ? 'Hollow Purple and Unrestricted Purple' : 'World Cutting Slash and Sever Space'} share one cast per battle between them, and it is spent even if the casting is broken off.`];
  }
  if (['gw_gojo_domain','gw_sukuna_domain'].includes(cls) && A.sure && A.aoe) {
    A.domain = cls === 'gw_gojo_domain' ? 'void' : 'shrine';
    A.also = [A.domain === 'void' ? `The domain then stays for ${DOMAIN_ROUNDS} rounds: every foe on the field is slowed and silenced at the start of each of their turns.` :
      `The domain then stays for ${DOMAIN_ROUNDS} rounds: every foe on the field is cut again at the start of each of their turns.`, CLASH_TEXT];
  }
  if (A.superTier || INF_PAST.has(id)) { A.through = true; A.also = [...(A.also || []), INF_THROUGH]; }
  KIT_ABILITIES[id] = A;
  if (A.pet?.skill) KIT_ABILITIES[A.pet.skill] = Object.assign(A.made, { by: cls, petOf: id, look: A.look }); // the partner's own skill
  return id;
};
if (OVERHAUL) for (const [cls, K] of Object.entries(KITS)) { // (nothing is read while the switch is off)
  const read = (rows) => Object.fromEntries((rows || []).map((r, i) => [`s${i + 1}`, r.map((l) => line(l, K.o || {}, cls))]));
  if (K.s) { const r = read(K.s); OPTIONS[cls] = { m: r, f: r }; } else OPTIONS[cls] = { m: read(K.m), f: read(K.f) };
}
// What a race learns in a base class that no other does (data/racekits.js): RACE_OWN[race][class][slot] = { id, at }, at:
// which of the class's three it takes the place of.
export const RACE_OWN = {};
if (OVERHAUL) for (const [race, of] of Object.entries(RACE_LINES)) Object.entries(of).forEach(([cls, lines], n) => raceSlots(cls).forEach((slot, i) => {
  const id = line(lines[i], KITS[cls].o || {}, cls), A = KIT_ABILITIES[id];
  if (!A) return;
  A.raceOf = race;
  ((RACE_OWN[race] ||= {})[cls] ||= {})[slot] = { id, at: givesWay(race, cls, slot, A.kind === 'heal', n) };
}));
// What stands in for one of a slot's three that is no use to whoever is choosing (data/kits/spare.js): SPARE[class][slot] = [ids]
// (any: a slot of the short lines of a race, which several of them share; all: a skill or a passive that does for anybody)
export const SPARE = {};
if (OVERHAUL) {
  let at = null;
  for (const l of spare.split('\n').map((x) => x.trim())) {
    if (l.startsWith('# ')) { const [cls, slot] = l.slice(2).split(' '); at = [cls, (SPARE[cls] ||= {})[slot] = []]; } else if (l) at[1].push(line(l, KITS[at[0]]?.o || {}, at[0]));
  }
}
if (OVERHAUL) for (const [cls, lines] of Object.entries({ ...GOJOS, ...SUKUNAS, ...RUDEUS })) for (const l of lines) line(l, KITS[cls].o || {}, cls); // (Infinity, Mahoraga, and Rudeus already in his armor, which come with their classes)
// (the short lines of the races with no long one, data/oldraces.js: skills like the rest, offered by data/rolls.js)
for (const [cls, rows] of Object.entries(OLD_LINES)) for (const l of rows.flat()) line(l, { school: 'racial', res: 'sp' }, cls);
// Heaven's light in other hands: any people may learn any job, so a skill of holy light has a dark form for the undead
// and the fallen (negative energy, worst for angels instead of the undead and demons), and an undead healer's art mends
// the living and the dead alike, a little less (life itself would burn them). DARK[energy][skill] = its dark form's id
// (data/raceclass.js ENERGY; rpg/character.js raceSwap). The dark forms are skills of their own, kept with the rest.
export const DARK = { death: {}, fallen: {}, infernal: {} };
const DARK_HEAL = 0.85;
function darken(A, dead) {
  const kn = [...(A.kn || []), ...(A.mods?.knacks || [])], lit = kn.some((K) => K.do.some((D) => D.a === 'holy' || D.e === 'ward_negative' && !D.w));
  const holy = lit || A.dtype === 'holy' || A.ground?.[0] === 'holy' || A.mods?.dmgType?.holy, heals = dead && A.kind === 'heal' && !A.energy;
  if (!holy && !heals) return null;
  const D = structuredClone(A);
  D.name = `${A.name} (dark)`;
  if (D.dtype === 'holy') D.dtype = 'negative';
  if (D.ground?.[0] === 'holy') D.ground[0] = 'unholy';
  for (const K of [...(D.kn || []), ...(D.mods?.knacks || [])]) for (const X of K.do) if (X.a === 'holy') X.a = X.e === 'ground' ? 'unholy' : 'negative'; else if (X.e === 'ward_negative' && !X.w) X.e = 'ward_holy';
  if (D.mods?.dmgType?.holy) { const { holy: h, ...rest } = D.mods.dmgType; D.mods.dmgType = { ...rest, negative: (rest.negative || 0) + h }; }
  if (holy && D.vs) { const { undead, demon, ...rest } = D.vs; if (undead || demon) D.vs = { ...rest, angel: Math.max(undead || 1, demon || 1) }; }
  if (heals) { D.energy = 'none'; if (D.power) D.power = Math.round(D.power * DARK_HEAL * 100) / 100; if (D.base) D.base = Math.round(D.base * DARK_HEAL); }
  return D;
}
for (const [id, A] of Object.entries(KIT_ABILITIES)) {
  const dead = darken(A, true), fallen = darken(A, false);
  if (dead) { KIT_ABILITIES[`${id}__dead`] = Object.assign(dead, { darkOf: id }); DARK.death[id] = `${id}__dead`; }
  if (fallen) DARK.fallen[id] = DARK.infernal[id] = dead && JSON.stringify(fallen) === JSON.stringify({ ...dead, darkOf: undefined }) ? `${id}__dead` : (KIT_ABILITIES[`${id}__fell`] = Object.assign(fallen, { darkOf: id }), `${id}__fell`);
}
// The Wyrmling's line in the five elements that are not fire (data/wyrm.js): skills of their own, kept with the rest.
if (OVERHAUL) readForms((id, A) => { if (KIT_ABILITIES[id]) KIT_ERRORS.push(`"${A.name}" twice (data/wyrm.js and ${KIT_ABILITIES[id].by})`); KIT_ABILITIES[id] = A; return id; }, slug, { school: 'racial', res: 'sp' });
let WORDS = {};
export const kitWords = (traits) => { WORDS = traits; for (const A of Object.values(KIT_ABILITIES)) A.desc = A.raceOf === HOLDER ? beguiled(fullText(A, traits)) : fullText(A, traits); };
export const kitLines = (A, N) => fullLines(A, WORDS, N);
// the three a slot offers, for him or her, and for the race (one of the three is its own where it has one)
const THREE = new Map();
export function treeOptions(cls, slot, sex, race = null) {
  const three = OPTIONS[cls]?.[sex === 'f' ? 'f' : 'm']?.[slot] || [], own = race && RACE_OWN[kitRace(race)]?.[cls]?.[slot];
  if (!own) return three;
  if (!THREE.has(own)) THREE.set(own, three.map((x, i) => (i === own.at ? own.id : x)));
  return THREE.get(own);
}
// Someone's race has changed: a skill that was the old race's own becomes the new one's in the same place, or what the
// class teaches everybody there. null if the skill is not a race's own.
export function ownInstead(id, cls, slot, race) {
  const A = KIT_ABILITIES[id];
  if (!A?.raceOf || A.raceOf === kitRace(race)) return null;
  const own = RACE_OWN[kitRace(race)]?.[cls]?.[slot], was = RACE_OWN[A.raceOf]?.[cls]?.[slot];
  return own?.id || (was && OPTIONS[cls].m[slot][was.at]) || null;
}
// classes whose kit is not written yet (the overhaul cannot go live while there is one)
export const unwritten = () => Object.entries(TREE_CLASSES).filter(([id, c]) => ['m', 'f'].some((x) => Object.keys(OPTIONS[id]?.[x] || {}).length !== c.tree.slots)).map(([id]) => id);
