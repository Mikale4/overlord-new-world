// The Demo's plan (demo/demo.js): what to do next, and doing it.
//
// The story first: its events come at their times in their places (sim/director.js TIMELINE), and one you are not
// near is not put to you (game/live.js), so the plan keeps the next one in view and sets out for it in good time,
// waits there (the rest window) until it is put to it, takes part, and stays while it plays out. In the days between
// it does the rest of what 100% asks (game/completion.js missing), nearest first, as long as it will be back in time
// for the next event: errands (demo/errands.js). With nothing it can do before the next event, it waits for it.
import { TIMELINE, outcome, vicinity } from '../sim/director.js';
import { PLACES } from '../world/geo.js';
import { MIN, HOUR, DAY } from '../sim/time.js';
import { totalLevel } from '../rpg/character.js';
import { routeLength } from './nav.js';
import { completion, missing } from '../game/completion.js';
import { Errands, LAND_DAYS } from './errands.js';
import * as TR from '../rpg/travel.js';

const ORDER = [...TIMELINE].sort((a, b) => a.t - b.t);
const PACE = 6.2; // blocks a second, running (game.js updateExplore)
const FORGET_DAYS = 4; // a failure counts for this many days (planner forget)
const FOREVER = 12; // failed this often in all: let be
const DONE_DAYS = 3; // nothing it can do for this many days on end, the story over: finished

export class Planner {
  constructor(demo) {
    this.d = demo; this.g = demo.g;
    this.fails = new Map(); // what did not work, and how often lately
    this.ever = new Map(); // and how often in all
    this.err = new Errands(this);
  }
  get S() { return this.g.S; }
  lvl() { return totalLevel(this.S.player); }
  fail(key, why = '') {
    const n = (this.fails.get(key) || 0) + 1; this.fails.set(key, n); this.nFails = (this.nFails || 0) + 1;
    this.ever.set(key, (this.ever.get(key) || 0) + 1);
    this.d.note(`failed: ${key}${why ? ` (${why})` : ''} x${n}`);
    return n;
  }
  failed(key, n = 3) { return (this.fails.get(key) || 0) >= n; }
  // What failed is tried again later, stronger, with more coin, or another way: every few days each count goes down
  // by one, until it has failed so often (FOREVER) that it is let be for good.
  forget() {
    const day = Math.floor(this.S.t / DAY);
    if (this.forgotOn == null) this.forgotOn = day;
    if (day - this.forgotOn < FORGET_DAYS) return;
    this.forgotOn = day;
    for (const [k, n] of this.fails) if (n > 0 && (this.ever.get(k) || 0) < FOREVER) this.fails.set(k, n - 1);
  }
  died() { if (this.current) this.fail(this.current, 'died'); }

  // ------------------------------------------------------------------ the story's next event
  // { ev, why, at: {x, z}, near (how near to be put to you), region (abroad: its land), ask (when it is put to you),
  //   t (when it happens) } for the next event there is still something to see of, or null.
  nextEvent() {
    const g = this.g, S = this.S;
    for (const ev of ORDER) {
      if (ev.secret || (!ev.live && !ev.scene)) continue;
      if (S.arcsDone[ev.id] != null || outcome(S, ev.id) != null) continue;
      if (S.eventAsked?.[ev.id] != null || S.eventSkip?.[ev.id] != null || S.eventJoin?.[ev.id] != null) continue;
      if (ev.t < S.t - HOUR) continue;
      let why = null;
      try { why = ev.needs?.(g) || null; } catch { why = null; }
      const scene = why ? ev.altScene?.[why] : ev.scene;
      if (!scene) continue; // it goes a way with nothing to see
      let def = null;
      try { def = ev.live?.(g, why) || null; } catch { def = null; }
      if (ev.live && !def) continue;
      if (def) {
        const start = ev.t + Math.min(0, def.beats[0]?.m || 0) * MIN;
        return { ev, why, at: def.at, near: Math.min(vicinity(def) * 0.6, 120), r: def.r, region: ev.abroad || null, ask: start - (def.lead ?? 60) * MIN, t: ev.t };
      }
      // one with no live version: being there is enough (abroad: anywhere in that land's city)
      const W = ev.where;
      return { ev, why, at: W ? { x: W.x, z: W.z } : null, near: W ? W.r * 0.7 : 0, r: W?.r || 0, region: ev.abroad || null, ask: ev.t - HOUR, t: ev.t };
    }
    return null;
  }
  // Game seconds to get from here to (x, z) in the borderlands (running, or riding).
  travelTime(x, z) { const P = this.g.player.body.pos; return this.travelBetween(P.x, P.z, x, z); }
  travelBetween(ax, az, bx, bz) {
    const L = routeLength(ax, az, bx, bz), speed = PACE * (this.S.horse ? 1.8 : 1);
    return (L / speed) * (this.g.settings.timeScale || 20) * 1.4 + 10 * MIN;
  }

  // Game seconds to get to where an event is put to you: home from abroad first (the long road's days, then from
  // the edge of the map it comes in at), and the long road out to its land.
  tripTime(E) {
    const S = this.S, road = (k) => (LAND_DAYS[k] || 6) * 1.05 * DAY;
    const from = S.abroad?.region || null;
    if (E.region) {
      if (from === E.region) return 0;
      const Q = PLACES[TR.edgeOf(E.region)];
      return (from ? road(from) : 0) + (Q && !from ? this.travelTime(Q.x, Q.z) : HOUR) + road(E.region);
    }
    if (!from) return this.travelTime(E.at.x, E.at.z);
    const Q = PLACES[TR.edgeOf(from)];
    return road(from) + (Q ? (Math.hypot(E.at.x - Q.x, E.at.z - Q.z) / PACE) * (this.g.settings.timeScale || 20) * 1.6 : 2 * HOUR);
  }

  // ------------------------------------------------------------------ the loop
  async run() {
    const d = this.d;
    for (;;) {
      await d.idle();
      d.updatePct();
      this.forget();
      if (this.done()) return;
      const job = this.pick();
      this.current = job.key;
      d.say(job.name, job.sub || '');
      const t0 = this.S.t, k0 = this.fails.get(job.key) || 0;
      let res;
      try {
        res = await job.run();
        // it came back without doing it: counted against the job itself too (what failed inside it may go by another
        // name), so it is not picked over and over
        if (res === false && (this.fails.get(job.key) || 0) === k0) this.fail(job.key, 'not done');
      } catch (e) {
        if (e?.constructor?.name === 'Stop') throw e;
        this.fail(job.key, e?.message || String(e));
        d.note('ERROR job ' + job.key + ': ' + (e?.stack || e));
      }
      this.current = null;
      if (this.S.t === t0 && job.idleOk !== true) await d.sleep(0.2);
    }
  }
  // The story is over and nothing else is left that the demo can do: not just today (a day's hunting that came to
  // nothing, what failed waiting to be tried again), but for days on end, resting between.
  done() {
    const S = this.S;
    if (S.arcsDone?.guild_reform == null) return false;
    if (this.err.next(Infinity)) { this.idleSince = null; return false; }
    if (this.idleSince == null) this.idleSince = S.t;
    return S.t - this.idleSince >= DONE_DAYS * DAY;
  }
  pick() {
    const g = this.g, S = this.S, d = this.d;
    // an event playing out round you: stay for it
    if (g.live.run) return { key: 'attend', name: `Watching: ${g.live.run.ev.label || g.live.run.ev.id}`, run: () => this.attend() };
    // with the expedition to Feo Berkana (a map of its own, its event waiting until you come out): along with it
    if (g.tomb?.berkana) return { key: 'berkana', name: 'With the expedition: Feo Berkana', sub: g.tomb.stage || '', run: () => this.err.berkana() };
    const E = this.nextEvent();
    if (E) {
      const here = this.at(E);
      const travel = here ? 0 : this.tripTime(E);
      const slack = E.ask - S.t - travel;
      if (slack < 2 * HOUR) {
        if (here) return { key: 'wait:' + E.ev.id, name: `Waiting for: ${E.ev.label || E.ev.id}`, sub: `Day ${Math.floor(E.t / DAY) + 1}, ${hm(E.t)}`, run: () => this.waitFor(E) };
        return { key: 'goto:' + E.ev.id, name: `On the way to: ${E.ev.label || E.ev.id}`, sub: E.region ? `abroad: ${E.region}` : `${Math.round(Math.hypot(E.at.x - g.player.body.pos.x, E.at.z - g.player.body.pos.z))} blocks`, run: () => this.goTo(E) };
      }
      const job = this.err.next(slack, E);
      if (job) return job;
      return { key: 'rest', name: 'Waiting for the next event', sub: `${E.ev.label || E.ev.id}: day ${Math.floor(E.t / DAY) + 1}`, run: () => this.err.rest(Math.min(3, Math.max(1, (slack - travel) / HOUR))) };
    }
    const job = this.err.next(Infinity);
    if (job) return job;
    return { key: 'rest', name: 'Waiting', sub: 'for the story to go on', run: () => this.err.rest(3) };
  }
  // Where an event is put to you from.
  at(E) {
    const g = this.g, S = this.S;
    if (E.region) return S.abroad?.region === E.region && g.city?.region === E.region && (!E.at || g.playerNear(E.at.x, E.at.z, E.near + 40, E.region));
    if (S.abroad || g.city) return false;
    return g.playerNear(E.at.x, E.at.z, E.near + 10);
  }
  async goTo(E) {
    if (E.region) return this.err.abroad(E.region, E.at);
    if (this.S.abroad || this.g.city) await this.err.home();
    return this.err.travel(E.at.x, E.at.z, { reach: E.near, label: E.ev.id });
  }
  // Near enough: the hours pass (an hour at a time) until it is put to you, or it is over.
  async waitFor(E) {
    const S = this.S, t0 = S.t;
    const left = E.ask - S.t;
    if (left > 20 * MIN) await this.err.rest(Math.max(1, Math.min(3, Math.floor(left / HOUR))));
    else await this.d.sleep(2); // close to it now: the minutes pass as you stand there
    if (S.t === t0) await this.d.sleep(1);
  }
  // Taking part: stay near where it happens (or whoever it follows), out of the way of those who mind you there.
  async attend() {
    const g = this.g, d = this.d;
    let lastGo = 0;
    while (g.live.run && d.on) {
      await d.idle(600);
      const R = g.live.run;
      if (!R) break;
      const F = g.live.focus(), P = g.player.body.pos, dist = Math.hypot(F.x - P.x, F.z - P.z);
      // something coming for it that it cannot beat (the game's own rating): back off from it, as a watcher would,
      // well past where it would notice you
      const foe = this.err.danger(26);
      if (foe) {
        const e = foe.ents[0].body.pos, k = 34 / (Math.hypot(P.x - e.x, P.z - e.z) || 1);
        await d.go(e.x + (P.x - e.x) * k, e.z + (P.z - e.z) * k, { reach: 3, limit: 10, direct: true, label: 'keeping clear' });
        continue;
      }
      const W = R.watch && !R.allowed ? R.watch : null;
      let want = W ? Math.max(W.near * 1.5, Math.min(R.def.r * 0.7, W.near * 2.5)) : Math.min(R.def.r * 0.5, 25);
      // its scene seen (the game counts you as there), with what it cannot beat about: it watches from further off
      if (this.S.outcomes?.[R.ev.id]?.seen && this.err.danger(80)) want = Math.max(want, 60);
      if (dist > want + 6 && d.t - lastGo > 2) {
        lastGo = d.t;
        const k = (dist - want) / dist;
        await d.go(P.x + (F.x - P.x) * k, P.z + (F.z - P.z) * k, { reach: 4, limit: 30, direct: true, label: 'event' });
      } else if (W && dist < W.near * 1.3) {
        const k = (W.near * 1.8) / (dist || 1);
        await d.go(F.x + (P.x - F.x) * k, F.z + (P.z - F.z) * k, { reach: 3, limit: 15, direct: true, label: 'out of the way' });
      } else await d.sleep(1);
    }
  }

  // ------------------------------------------------------------------ choices put to it
  // A choice that is not an event's (game/live.js): the plan's own answers first (an errand's), then the safe way.
  choose(I) {
    const on = I.buttons.filter((b) => !b.off), by = (re) => on.find((b) => re.test(b.label));
    if (/hours? go by/.test(I.text)) return on[0];
    void by;
    return this.err.sceneChoice(I);
  }
  // A scene's choice: the plan's rules for the scenes it knows (a recruit to spare, a duel to accept), else the first.
  sceneChoice(I) { return this.err.sceneChoice?.(I) || null; }
  report() { const C = completion(this.S, this.d.compCtx()); return missing(C); }
}
const hm = (t) => { const h = Math.floor((t % DAY) / HOUR), m = Math.floor((t % HOUR) / MIN); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
export { PLACES };
