// Workers for the house's trial bouts (rpg/trialworker.js), so the tournament's odds and its other matches are fought
// without freezing the game (rpg/arena.js setTrialRunner). trialPool(n) gives run(a, b, seed) -> Promise of
// { winner, rounds, decision }, or null where workers cannot be made; once one fails, every call after fails too,
// and arena.js goes back to fighting them at once.
export function trialPool(n = 2) {
  if (typeof Worker === 'undefined') return null;
  const ws = [], jobs = new Map();
  let seq = 0, next = 0, dead = false;
  const fail = () => {
    if (dead) return;
    dead = true;
    for (const j of jobs.values()) j.reject(new Error('trial worker failed'));
    jobs.clear();
    for (const w of ws) w.terminate();
  };
  try {
    for (let i = 0; i < n; i++) {
      const w = new Worker(new URL('../rpg/trialworker.js', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }) => {
        const j = jobs.get(data?.id);
        if (!j) return;
        jobs.delete(data.id);
        if (data.err) j.reject(new Error(data.err)); else j.resolve(data.res);
      };
      w.onerror = (e) => { e.preventDefault?.(); fail(); };
      w.onmessageerror = fail;
      ws.push(w);
    }
  } catch {
    for (const w of ws) w.terminate();
    return null;
  }
  return (a, b, seed) => {
    if (dead) return Promise.reject(new Error('trial worker failed'));
    return new Promise((resolve, reject) => {
      const id = ++seq;
      jobs.set(id, { resolve, reject });
      try { ws[next++ % ws.length].postMessage({ id, a, b, seed }); } catch (e) { jobs.delete(id); reject(e); }
    });
  };
}
