// The Ranked Ladder's unseen bouts, on a thread of their own (a module Worker, started by game/pground.js boutAway): at
// high levels a bout can go to the bell, eighty rounds of the battle AI, and take half a minute, which on the page's
// own thread would stall the game. The sides come as the ladder gives them ({ kit } a player's defence or four, { house }
// a house team, game/pghouse.js), with the ids of the story's people in the asking player's service (you: a house team
// is faced without them); they are built and fought exactly as on the page (pground.js sideUnits, rpg/arena.js
// boutUnseen; nothing stolen), so the same seed gives the same fight. What it taught side a comes back with the result
// (tally: rpg/arena.js boutTally) for the page to keep (pground.js learned).
import { sideUnits, PG_MID } from './pground.js';
import { boutUnseen } from '../rpg/arena.js';
import { monsterAllyUnit } from '../rpg/monsterally.js';

self.onmessage = (e) => {
  const { id, a, b, seed, you } = e.data || {};
  try {
    const g = { S: { companions: Object.fromEntries((you || []).map((k) => [k, true])) }, monsterAlly: monsterAllyUnit };
    const r = boutUnseen(PG_MID, sideUnits(g, a, 'pga', 'ally'), sideUnits(g, b, 'pgb', 'enemy'), { seed, noSteal: true });
    self.postMessage({ id, r: { winner: r.winner, rounds: r.rounds, decision: r.decision, tally: r.tally } });
  } catch (err) {
    self.postMessage({ id, err: String(err?.message || err) });
  }
};
