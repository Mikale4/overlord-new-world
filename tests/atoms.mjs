// What a skill or a passive does, taken apart: { what: how much }, whatever order it was written in. For the tests that
// compare one with another (tests/every_level.test.mjs).
const SAYS = new Set(['name', 'look', 'desc', 'by', 'petOf', 'fx', 'made', 'school', 'who', 'kit', 'res', 'element', 'darkOf', 'formOf', 'also', 'raceOf', 'class', 'classes', 'cost', 'lvl', 'req']);
export const COSTS = new Set(['mp', 'sp', 'cd']); // (what it costs is no reason to call two skills different)
export function atoms(A) {
  const out = {};
  const put = (k, v) => {
    if (v === undefined || v === null || v === false) return;
    if (typeof v === 'number') out[k] = Math.max(out[k] ?? -1e9, v); else if (v === true) out[k] = k === 'steal' ? 0.55 : 1; else if (typeof v === 'string') out[`${k}=${v}`] = 1; else if (Array.isArray(v)) list(k, v); else all(k, v);
  };
  const all = (k, o) => { for (const [q, v] of Object.entries(o)) if (!SAYS.has(q)) put(k ? `${k}.${q}` : q, v); };
  const list = (k, L) => {
    if (typeof L[0] === 'string' && L.some((x) => typeof x === 'number')) return L.slice(1).forEach((v, i) => put(`${k}.${L[0]}#${i}`, v));
    for (const x of L) {
      if (Array.isArray(x) && typeof x[0] === 'string') { out[`${k}.${x[0]}`] = 1; x.slice(1).forEach((v, i) => put(`${k}.${x[0]}#${i}`, v)); } else if (x?.do) { // a knack (js/data/knacks.js)
        const when = Object.entries(x).filter(([q]) => !['do', 'by', 'ch'].includes(q)).map(([q, v]) => `${q}:${JSON.stringify(v)}`).join();
        for (const D of x.do) {
          const what = `${k}{${when}}${Object.entries(D).filter(([, v]) => typeof v === 'string').map(([q, v]) => `${q}:${v}`).join()}`;
          out[what] = 1; put(`${what}~ch`, x.ch ?? 1);
          for (const [q, v] of Object.entries(D)) if (typeof v !== 'string') put(`${what}~${q}`, v);
        }
      } else if (x && typeof x === 'object') all(k, x); else put(`${k}[]`, x);
    }
  };
  all('', A);
  for (const k of COSTS) delete out[k];
  return out;
}
// Whether b does all that a does and does it no worse: then nobody would ever take a. (A price in health is a price.)
export function covers(b, a) {
  const A = atoms(a), B = atoms(b);
  if (B.hpCost && !(A.hpCost >= B.hpCost)) return false;
  return Object.entries(A).every(([k, v]) => k === 'hpCost' || (k in B && B[k] >= v));
}
// What it does, whatever the order it is written in; its numbers, and what it asks for (a kind of weapon, health, once a
// battle), are left out. Two that do the same by this are one skill with two names.
export const does = (A) => [...new Set(Object.keys(atoms(A)).filter((k) => !/^(requires|hpCost|minRange|uses)|~\w+$/.test(k)).map((k) => k.replace(/#\d$/, '')))].sort().join();
