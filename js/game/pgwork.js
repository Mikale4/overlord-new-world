// The Ranked Ladder's unseen bouts, on a thread of their own (a module Worker, started by game/pground.js boutAway): at
// high levels a bout can go to the bell, eighty rounds of the battle AI, and take half a minute, which on the page's
// own thread would stall the game. The sides come as the ladder gives them ({ kit } a player's defence or four, { house }
// a house team, game/pghouse.js), with the ids of the story's people in the asking player's service (you: a house team
// is faced without them); they are built and fought exactly as on the page (pground.js sideUnits, rpg/arena.js
// boutUnseen; nothing stolen), so the same seed gives the same fight. What it taught side a comes back with the result
// (tally: rpg/arena.js boutTally) for the page to keep (pground.js learned).
//
// A match of the house's that people may come to watch (game/pglive.js) is shown as it goes, every o.every turns, packed
// (rpg/battlepack.js): { id, mark: { turn, P } }. And { seat: turn, from } takes a match on from where it was packed (or
// from its first turn) to the turn it stands at now, and hands it back packed, for the watcher to see from there.
import { sideUnits, PG_MID } from './pground.js';
import { boutStart, fightOut, fightOn } from '../rpg/arena.js';
import { packBattle, unpackBattle } from '../rpg/battlepack.js';
import { monsterAllyUnit } from '../rpg/monsterally.js';

self.onmessage = (e) => {
  const { id, a, b, seed, you, every, seat, from, n } = e.data || {};
  try {
    const g = { S: { companions: Object.fromEntries((you || []).map((k) => [k, true])) }, monsterAlly: monsterAllyUnit };
    const start = () => boutStart(PG_MID, sideUnits(g, a, 'pga', 'ally'), sideUnits(g, b, 'pgb', 'enemy'), { seed, noSteal: true });
    if (seat != null) {
      const bt = from ? unpackBattle(JSON.parse(from)) : start(), on = fightOn(bt, seat, n || undefined);
      self.postMessage({ id, r: { on, P: JSON.stringify(packBattle(bt)) } });
      return;
    }
    const r = fightOut(start(), every ? { every, mark: (bt) => self.postMessage({ id, mark: { turn: bt.turn, P: JSON.stringify(packBattle(bt)) } }) } : {});
    self.postMessage({ id, r: { winner: r.winner, rounds: r.rounds, decision: r.decision, turns: r.turns, n: r.n, tally: r.tally } });
  } catch (err) {
    self.postMessage({ id, err: String(err?.message || err) });
  }
};
