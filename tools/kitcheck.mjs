// Checks the class tree's kits: every id exists, no name is used twice, three options a slot, sane numbers.
//   node tools/kitcheck.mjs [class prefix to print]
import { ABILITIES } from '../js/data/abilities.js';
import { KIT_ABILITIES, OPTIONS, RACE_OWN, KIT_ERRORS, unwritten, kitWords, treeOptions } from '../js/data/treekit.js';
import { KIT_RACES, NO_KIT, raceSlots } from '../js/data/racekits.js';
import { TREE_CLASSES, SLOTS_AT } from '../js/data/tree.js';
import { TRAITS } from '../js/rpg/traits.js';
import { MONSTERS } from '../js/data/monsters.js';
kitWords(TRAITS);
const bad = [...KIT_ERRORS], names = {};
for (const [id, a] of Object.entries(ABILITIES)) if (!a.kit) names[a.name.toLowerCase()] = id;
for (const [id, a] of Object.entries(KIT_ABILITIES)) {
  if (id.endsWith('__pet')) continue; // (a partner's own skill, by the name of the passive that taught it)
  const n = a.name.toLowerCase();
  if (names[n]) bad.push(`name in use: "${a.name}" (${a.by}) is ${names[n]}`);
  names[n] = id;
  if (a.summon && !MONSTERS[a.summon.id]) bad.push(`${a.name}: no monster ${a.summon.id}`);
  for (const t of a.mods?.traits || []) if (!TRAITS[t]) bad.push(`${a.name}: no trait ${t}`);
  if (/undefined|NaN/.test(a.desc)) bad.push(`${a.name}: ${a.desc}`);
}
for (const [cls, by] of Object.entries(OPTIONS)) {
  const c = TREE_CLASSES[cls];
  if (!c) { bad.push(`no such class: ${cls}`); continue; }
  for (const sex of ['m', 'f']) {
    const seen = new Set(), n = Object.keys(by[sex]).length;
    if (n !== SLOTS_AT[c.tree.step].length) bad.push(`${cls} ${sex}: ${n} slots`);
    for (const [s, ids] of Object.entries(by[sex])) {
      if (ids.length !== 3) bad.push(`${cls} ${sex} ${s}: ${ids.length} options`);
      for (const id of ids) { if (!ABILITIES[id] && !KIT_ABILITIES[id]) bad.push(`${cls} ${sex} ${s}: no skill "${id}"`); if (seen.has(id)) bad.push(`${cls} ${sex}: ${id} twice`); seen.add(id); }
    }
  }
}
for (const race of KIT_RACES) for (const cls of Object.keys(TREE_CLASSES).filter((k) => k.startsWith('jb_'))) for (const s of raceSlots(cls)) {
  if (NO_KIT[cls]?.includes(race)) continue; // (no hands for it)
  const own = RACE_OWN[race]?.[cls]?.[s]?.id, o = treeOptions(cls, s, 'm', race);
  if (!own || o.length !== 3 || new Set(o).size !== 3 || !o.includes(own)) bad.push(`${race} ${cls} ${s}: nothing of its own`);
  if (own && (KIT_ABILITIES[own].kind === 'passive') !== (KIT_ABILITIES[o.find((x) => x !== own && KIT_ABILITIES[x])]?.kind === 'passive') && o.some((x) => x !== own && KIT_ABILITIES[x])) bad.push(`${race} ${cls} ${s}: a passive among skills`);
}
console.log(bad.length ? bad.join('\n') : 'all good');
console.log(`${Object.keys(KIT_ABILITIES).length} new skills, ${Object.keys(OPTIONS).length} of ${Object.keys(TREE_CLASSES).length} classes written`);
const show = process.argv[2];
if (show) for (const [cls, by] of Object.entries(OPTIONS)) if (cls.startsWith(show)) for (const sex of by.m === by.f ? ['m'] : ['m', 'f']) {
  console.log(`\n## ${TREE_CLASSES[cls].names[sex === 'f' ? 1 : 0]} (${sex})`);
  for (const [s, ids] of Object.entries(by[sex])) for (const id of ids) { const a = KIT_ABILITIES[id] || ABILITIES[id]; console.log(`${s} ${a.name} [${a.kind}${a.mp ? ` ${a.mp}MP` : ''}${a.sp ? ` ${a.sp}SP` : ''}${a.cd ? ` cd${a.cd}` : ''}] ${a.kit ? a.desc : '(in the game)'}`); }
}
if (bad.length) process.exitCode = 1;
void unwritten;
