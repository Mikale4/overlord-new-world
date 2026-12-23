// A worker that fights the house's trial bouts (rpg/arena.js simulate) off the game's thread, for game/trialpool.js.
// It is sent { id, a, b, seed } (the two sides as the draw keeps them) and answers { id, res } or { id, err }.
import { simulate } from './arena.js';

self.onmessage = ({ data }) => {
  const { id, a, b, seed } = data || {};
  try {
    const r = simulate(a, b, seed);
    self.postMessage({ id, res: { winner: r.winner, rounds: r.rounds, decision: r.decision } });
  } catch (e) {
    self.postMessage({ id, err: String(e?.message || e) });
  }
};
