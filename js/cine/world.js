// World events: scenes the world plays by its own calendar at a place in the borderlands, whether or not you are
// there to see them. A world event (registry.js registerEvent; the format is in docs/CINEMATICS.md) names a scene,
// when it happens (format.js occurrences: a day, every n days, days of the month, once a year), where, who may
// watch it and from where, the guards who keep people back, and what it changes for good.
//
// Its life, for each time it happens (an "occurrence", keyed `${id}@${start}`):
//   announced   `announce` hours before (24 by default) word reaches you (the journal) and it is marked on the map,
//               unless you would be denied it.
//   guarded     from `guards.from` hours before (1 by default) its guards stand at their posts around it.
//   playing     from its start, for as long as the scene runs (its length in seconds x the game's time scale): it
//               plays out in real time. Near it, at a place you may watch from, you are asked: watch it as a
//               cinematic (its own cameras, from where you stand; the clock moves on by what you watched), watch it
//               live from where you stand (you keep your camera and your feet), or not. Arrive late and you see what
//               is left of it.
//   over        it comes out as its timeline says (compile.js: the same seed, the same outcome, watched or not):
//               what it did to the ground is kept (world edits, saved), its consequences are applied (flags,
//               journal, standing, karma, variables, coin, items, rumours), and it is recorded as done.
// Who may watch is a verdict from your reputation (access): watch (anywhere near it), blocked (the guards bar the
// way in; you may watch from a far place that allows it, or fight your way past), hostile (the guards attack you if
// you come in) or denied (you are turned aside; you never hear of it). Consequences can depend on whether you saw
// it (`{ var: 'seen' }`) and on how the scene came out (`{ var: 'fight.winner', eq: 'a' }`).
// Saves: everything is in S.cine ({ scan, ann, done, vars, beaten }), made when first needed, so older saves load
// as they were; events from before a save first met the engine are not played back.
import { occurrences, test, getPath, resolvePlace } from './format.js';
import { compileScene, hashStr, unitFromSpec } from './compile.js';
import { EVENTS, sceneOf } from './registry.js';
import { destroyCells, buildCells, applyCells } from './terrain.js';
import { totalLevel, addKarma, invAdd } from '../rpg/character.js';
import { presetModel, animate, disposeModel } from '../render/models.js';
import { DAY, HOUR, MONTHS, dayOf, hourOf, fmtDay, fmtHour } from '../sim/time.js';

export const DEFAULTS = { announce: 24, guardsFrom: 1, radius: 30, near: 150, ring: 24, spotR: 6, linger: 0.5 };
const KEEP_DONE = 400;

export function cineState(S) {
  if (!S.cine) S.cine = { since: S.t, scan: S.t, ann: {}, done: {}, vars: {}, beaten: {} };
  const C = S.cine;
  C.ann ||= {}; C.done ||= {}; C.vars ||= {}; C.beaten ||= {};
  if (C.since == null) C.since = S.t;
  if (C.scan == null) C.scan = S.t;
  return C;
}

// The context conditions are tested in (format.js test): who you are to the world
export function condCtx(S, vars = null) {
  const b = Object.values(S.bounty || {});
  return {
    level: S.player ? totalLevel(S.player) : 0, factions: S.factions || {}, karma: S.player?.karma ?? 0, rank: S.rank || 'none',
    stance: S.naz?.stance || 'neutral', flags: S.flags || {}, vars: vars || S.cine?.vars || {}, bounty: b.length ? Math.max(0, ...b) : 0,
    day: dayOf(S.t) + 1, hour: hourOf(S.t), S,
  };
}
// The verdict for you: { v: 'watch'|'blocked'|'hostile'|'denied', why }
export function verdict(ev, X, key = null) {
  const A = ev.access || {};
  if (A.minLevel && (X.level ?? 0) < A.minLevel) return { v: A.belowLevel || 'denied', why: A.levelWhy || `It is no place for anyone under level ${A.minLevel}.` };
  if (key && X.S?.cine?.beaten?.[key]) return { v: 'watch', why: 'You fought your way past the guards.' };
  for (const r of A.rules || []) if (test(r.if, X)) return { v: r.verdict, why: r.why || null };
  return { v: A.default || 'watch', why: A.defaultWhy || null };
}
export const occKey = (ev, start) => `${ev.id}@${start}`;
const fill = (text, vars) => String(text).replace(/\{([\w.]+)\}/g, (m, p) => { const v = getPath(vars, p); return v == null ? m : String(v); });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The places one can watch it from, in world blocks: [{ i, x, z, label, need, r, shot }]
export function spotsOf(ev) {
  const o = { x: ev.where.x, z: ev.where.z };
  return (ev.observe || []).map((s, i) => { const p = resolvePlace(s.at, {}, {}, o) || o; return { i, x: o.x + p.x, z: o.z + p.z, label: s.label || 'a place to watch from', need: s.need || ['watch'], r: s.r || DEFAULTS.spotR }; });
}
// where the guards stand: their own posts, or spread around the ring facing out
export function postsOf(ev) {
  const G = ev.guards; if (!G?.actors) return [];
  const ks = Object.keys(G.actors), ring = G.ring || DEFAULTS.ring, o = { x: ev.where.x, z: ev.where.z };
  return ks.map((k, i) => {
    const a = G.actors[k];
    const p = a.at ? resolvePlace(a.at, {}, {}, o) : null;
    const ang = (G.facing ?? 0) * Math.PI / 180 + (i / ks.length) * Math.PI * 2;
    const x = o.x + (p ? p.x : Math.sin(ang) * ring), z = o.z + (p ? p.z : Math.cos(ang) * ring);
    return { k, spec: a, x, z, yaw: Math.atan2(x - o.x, z - o.z) };
  });
}

// The world events the scheduler runs (enabled, and `requires` met)
const live = (ev, X) => !ev.disabled && test(ev.requires, X);

export class CineWorld {
  constructor(g) {
    this.g = g;
    this.cache = new Map(); // occurrence key -> compiled scene
    this.posts = new Map(); // occurrence key -> guard models standing
    this.asked = new Map(); // occurrence key -> the spot (or 'in') you were last asked at
    this.cool = 0; // seconds before the guards will stop you again
    this.cur = null; // { ev, key, start, how, P }
  }
  get S() { return this.g.S; }
  // a game loaded: nothing of the last one's events stays (their guards, a scene being watched live)
  reset() {
    this.clearPosts(); this.cache.clear(); this.asked.clear(); this.stat = null; this.cool = 0;
    const P = this.cur?.P || this.g.cinema;
    if (P && !P.done) { P.done = true; P.dispose(true); }
    if (P && this.g.cinema === P) this.g.cinema = null;
    this.cur = null; this.brought = null;
  }
  ts() { return this.g.settings?.timeScale || 20; }
  // the scene of an occurrence, compiled once (the same seed every time: the same outcome)
  compiled(ev, start) {
    const key = occKey(ev, start);
    if (this.cache.has(key)) return this.cache.get(key);
    const def = sceneOf(ev);
    if (!def) return null;
    const c = compileScene(def, { origin: { x: ev.where.x, z: ev.where.z }, ctx: condCtx(this.S), seed: hashStr(key), vars: { occurrence: start, day: dayOf(start) + 1 } });
    if (this.cache.size > 24) this.cache.delete(this.cache.keys().next().value);
    this.cache.set(key, c);
    return c;
  }
  runSec(ev, start) { const c = this.compiled(ev, start); return Math.max(60, (c?.length || 60) * this.ts()); }
  // every occurrence that matters now: { ev, key, start, end, phase: 'ahead'|'guarded'|'playing'|'over', verdict }
  status(t = this.S.t) {
    const S = this.S, C = cineState(S), X = condCtx(S), out = [];
    for (const ev of EVENTS.values()) {
      if (!live(ev, X)) continue;
      const ann = (ev.announce ?? DEFAULTS.announce) * HOUR;
      for (const start of occurrences(ev.when, t - 2 * HOUR - 6 * HOUR, t + ann, MONTHS)) {
        const key = occKey(ev, start);
        if (ev.once && Object.keys(C.done).some((k) => k.startsWith(ev.id + '@') && k !== key)) continue;
        const end = start + this.runSec(ev, start);
        const phase = C.done[key] ? 'over' : t < start - (ev.guards?.from ?? DEFAULTS.guardsFrom) * HOUR ? 'ahead' : t < start ? 'guarded' : t < end ? 'playing' : 'over';
        out.push({ ev, key, start, end, phase, done: C.done[key] || null, verdict: verdict(ev, X, key) });
      }
    }
    return out.sort((a, b) => a.start - b.start);
  }
  // ---------------------------------------------------------------------------------------- the clock (each game minute)
  tick() {
    const g = this.g, S = this.S;
    if (!S) return;
    const C = cineState(S), X = condCtx(S), t = S.t;
    for (const ev of EVENTS.values()) {
      if (!live(ev, X)) continue;
      const ann = (ev.announce ?? DEFAULTS.announce) * HOUR;
      // what is to come, and anything that ended since the last look that nobody saw
      for (const start of occurrences(ev.when, Math.max(C.scan - 6 * HOUR, t - 40 * DAY), t + ann, MONTHS)) {
        const key = occKey(ev, start);
        if (C.done[key] || (this.cur?.key === key)) continue;
        if (start < C.since) continue; // before this save met the engine: nobody can have seen it
        if (ev.once && Object.keys(C.done).some((k) => k.startsWith(ev.id + '@'))) continue;
        const v = verdict(ev, X, key).v;
        if (!C.ann[key] && t >= start - ann && t < start && v !== 'denied') {
          C.ann[key] = 1;
          g.journal(fill(ev.announceText || `Word goes round: ${ev.title || ev.id}, at ${ev.where.label || 'a place in the borderlands'}, ${fmtDay(start)} at ${fmtHour(hourOf(start))}.`, { when: `${fmtDay(start)} at ${fmtHour(hourOf(start))}`, where: ev.where.label || '' }), !!ev.important);
        }
        const end = start + this.runSec(ev, start);
        // it begins while you are near: wake you if you are resting, and say so
        if (t >= start && t - start < 120 && !g.city && this.near(ev) && v !== 'denied' && !C.ann[key + '!']) {
          C.ann[key + '!'] = 1; g.interrupt = true;
          g.ui?.toast?.(`${ev.title || 'Something'} is beginning nearby${ev.where.label ? `, at ${ev.where.label}` : ''}.`, 5000);
        }
        if (t >= end && !g.city && !g.stage) this.resolve(ev, start, 'missed');
      }
    }
    C.scan = Math.max(C.scan, t);
  }
  // (sim/chronicle.js) your verdict on a world event, by its id, as you stand now: { v, why }, or null
  verdictOf(id) { const ev = EVENTS.get(id); return ev ? verdict(ev, condCtx(this.S)) : null; }
  // (sim/chronicle.js) when a world event comes, by its id (format.js occurrences)
  whenOf(id) { return EVENTS.get(id)?.when || null; }
  // ... and what the place of it is called
  whereOf(id) { return EVENTS.get(id)?.where?.label || null; }
  near(ev, r = DEFAULTS.near) { const p = this.g.player?.body.pos; return !!p && Math.hypot(p.x - ev.where.x, p.z - ev.where.z) < (ev.near || r); }
  // ---------------------------------------------------------------------------------------- the frame (exploring)
  frame(dt, previous) {
    const g = this.g, S = this.S;
    if (!S || g.city || g.stage) { this.clearPosts(); return; }
    if (this.cur?.how === 'live') this.liveFrame(dt);
    this.cool = Math.max(0, this.cool - dt);
    const p = g.player.body.pos, here = { x: p.x, z: p.z };
    // what is on now (looked at four times a second: there may be hundreds of events)
    this.statT = (this.statT || 0) - dt;
    if (this.statT <= 0 || !this.stat) { this.statT = 0.25; this.stat = this.status().filter((o) => o.phase === 'guarded' || o.phase === 'playing'); }
    const now = this.stat;
    const keep = new Set();
    for (const o of now) {
      const { ev, key } = o;
      const d = dist(here, ev.where);
      if (d < 170 && this.cur?.key !== key) { keep.add(key); this.raisePosts(o); }
      this.animatePosts(key, dt, here);
      if (this.cur || g.mode !== 'explore' || g.ui?.modalOpen?.()) continue;
      const v = o.verdict.v, ring = ev.guards?.ring || DEFAULTS.ring;
      // the guards' line
      if (ev.guards && d < ring && v !== 'watch') {
        if (ev.guards.barEntry && previous) {
          // Reject an inward step at the line, while leaving the player free to retreat.
          if (d < dist(previous, ev.where)) {
            p.x = previous.x; p.z = previous.z;
            g.player.body.vel.x = g.player.body.vel.z = 0;
            g.player.model.position.x = p.x; g.player.model.position.z = p.z;
          }
          if (this.cool <= 0) this.stopped(o, here, false);
          continue;
        }
        if (d < ring - 1 && this.cool <= 0) { this.stopped(o, here); continue; }
      }
      if (o.phase !== 'playing') continue;
      // a place to watch from
      const spot = spotsOf(ev).find((s) => dist(here, s) < s.r && s.need.includes(v));
      const inside = v === 'watch' && d < (ev.radius || DEFAULTS.radius) + ring;
      const at = spot ? 's' + spot.i : inside ? 'in' : null;
      if (!at) { if (this.asked.get(key)) this.asked.delete(key); continue; }
      if (this.asked.get(key) === at) continue;
      this.asked.set(key, at);
      this.prompt(o, spot);
    }
    for (const k of [...this.posts.keys()]) if (!keep.has(k)) this.dropPosts(k);
  }
  // the guards' models, standing at their posts while the occurrence is guarded or playing and you are near
  raisePosts(o) {
    if (this.posts.has(o.key) || this.S.cine.beaten[o.key]) return;
    const g = this.g, list = [];
    for (const p of postsOf(o.ev)) {
      const m = presetModel(p.spec.model, { seed: `${o.ev.id}:${p.k}`, look: p.spec.look });
      const y = g.world.surfaceY(Math.floor(p.x), Math.floor(p.z)) ?? 30;
      m.position.set(p.x, y, p.z); m.rotation.y = p.yaw;
      g.r.scene.add(m);
      list.push({ ...p, model: m, y });
    }
    this.posts.set(o.key, list);
  }
  animatePosts(key, dt, here) {
    const list = this.posts.get(key); if (!list) return;
    for (const p of list) {
      const d = dist(here, p);
      const want = d < 16 ? Math.atan2(here.x - p.x, here.z - p.z) : p.yaw;
      p.model.rotation.y += (((want - p.model.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 4);
      p.model.visible = this.g.mode !== 'battle';
      animate(p.model, dt, d < 16 ? 'ready' : 'idle');
    }
  }
  dropPosts(key) { const list = this.posts.get(key); if (!list) return; for (const p of list) { this.g.r.scene.remove(p.model); disposeModel(p.model); } this.posts.delete(key); }
  clearPosts() { for (const k of [...this.posts.keys()]) this.dropPosts(k); }
  // ---------------------------------------------------------------------------------------- at the guards' line
  pushBack(ev, here, by = 3) {
    const ring = ev.guards?.ring || DEFAULTS.ring, a = Math.atan2(here.x - ev.where.x, here.z - ev.where.z);
    this.g.placePlayer({ x: Math.floor(ev.where.x + Math.sin(a) * (ring + by)), z: Math.floor(ev.where.z + Math.cos(a) * (ring + by)) }, a);
    this.cool = 1.5;
  }
  guardName(ev) { return ev.guards?.name || 'The guards'; }
  stopped(o, here, move = true) {
    const { ev, key } = o, g = this.g, G = ev.guards, v = o.verdict.v, say = G.say || {};
    const who = this.guardName(ev);
    if (v === 'denied') { if (move) this.pushBack(ev, here); else this.cool = 4; g.ui.toast(fill(say.denied || `${who} turn you aside. This is not for you.`, {}), 4500); return; }
    if (v === 'hostile') { g.ui.toast(fill(say.hostile || `${who} draw their weapons: you are not welcome here.`, {}), 4500); this.fightGuards(o); return; }
    // blocked: turn back, or fight your way in
    const far = spotsOf(ev).filter((s) => s.need.includes('blocked'));
    if (move) this.pushBack(ev, here, 1);
    this.cool = 6;
    const opts = [{ label: 'Turn back', fn: () => {} }];
    if (G.fight !== false) opts.push({ label: G.challengeLabel || `Force your way past (${Object.keys(G.actors).length} to fight${G.cost ? ', and it will be remembered' : ''})`, fn: () => this.fightGuards(o) });
    const hint = far.length ? `\n\nYou could watch from ${far.map((s) => s.label).join(' or ')}.` : '';
    g.ui.choice(`${fill(say.blocked || `${who} bar the way. "No closer."`, {})}${o.verdict.why ? `\n\n${o.verdict.why}` : ''}${hint}`, opts);
  }
  fightGuards(o) {
    const { ev, key } = o, g = this.g, S = this.S, list = this.posts.get(key) || postsOf(ev);
    const enemies = [];
    for (const p of list) {
      const u = unitFromSpec(p.spec.unit, 'enemy', { uid: `cine_${p.k}`, name: p.spec.name });
      if (!u) continue;
      if (ev.guards.useActorModels) {
        u.model = p.spec.model;
        u.look = p.spec.look;
        u.noLoot = true;
      } else u.whint = { x: p.x, z: p.z };
      enemies.push(u);
    }
    if (!enemies.length) return;
    // what fighting them costs you, win or lose
    const cost = ev.guards.cost;
    if (cost) this.consequence(cost, { ...cineState(S).vars }, ev, key, true);
    const b = g.startBattle({ enemies, title: ev.guards.title || `${this.guardName(ev)} of ${ev.where.label || ev.title || 'the event'}`, canFlee: true, meta: { cine: key, cineEv: ev.id }, from: ev.where,
      onEnd: (res) => {
        if (res.state !== 'victory') return;
        cineState(S).beaten[key] = 1;
        this.dropPosts(key);
        g.journal(fill(ev.guards.beatenText || `You fought your way past ${this.guardName(ev).replace(/^The /, 'the ')}. Nobody stops you watching now.`, {}), true);
      } });
    if (b) this.dropPosts(key);
    this.cool = b ? 2 : 4;
  }
  // after a lost fight with the guards (game.js defeat): beaten, thrown out, alive
  thrownOut(key) {
    const ev = EVENTS.get(String(key).split('@')[0]);
    if (!ev) return;
    const p = this.g.player.body.pos;
    this.pushBack(ev, { x: p.x, z: p.z }, 12);
    this.g.journal(fill(ev.guards?.lostText || `${this.guardName(ev)} beat you down and leave you outside their line. You will live.`, {}), true);
  }
  // ---------------------------------------------------------------------------------------- watching
  prompt(o, spot) {
    const { ev, key, start } = o, g = this.g, S = this.S;
    const c = this.compiled(ev, start); if (!c) return;
    const late = this.brought === key ? 0 : Math.max(0, (S.t - start) / this.ts()); // (brought there by the Chronicle, or come on your own)
    const left = Math.max(0, c.length - late);
    const what = `${ev.title || c.title || ev.id}${spot ? `\n\nYou are at ${spot.label}.` : ''}${late > 4 ? `\n\nIt began a while ago: about ${Math.round(left)} seconds of it are left to see.` : ''}`;
    g.ui.choice(what, [
      { label: 'Watch it (cinematic)', fn: () => this.play(o, 'cinematic', spot, late) },
      { label: 'Watch from where you stand', fn: () => this.play(o, 'live', spot, late) },
      { label: 'Not now', fn: () => {} },
    ]);
  }
  play(o, how, spot, late = 0) {
    const { ev, key, start } = o, g = this.g;
    const c = this.compiled(ev, start); if (!c || !g.playCinema) return;
    const p = g.player.body.pos;
    const observer = spot ? { x: spot.x, y: g.world.surfaceY(Math.floor(spot.x), Math.floor(spot.z)) ?? p.y, z: spot.z } : { x: p.x, y: p.y, z: p.z };
    const t0 = late > 2 ? late : 0, real0 = g.S.t;
    this.dropPosts(key);
    this.cur = { ev, key, start, how, t0 };
    this.cur.P = g.playCinema(c, { live: how === 'live', persist: true, observer, seek: t0, label: ev.title,
      eventId: ev.id,
      onEnd: ({ skipped, vars }) => {
        const watched = Math.max(0, c.length - t0);
        this.cur = null;
        this.finish(ev, start, vars, how, c);
        // a cinematic stops the clock while it plays: the time it took passes now (live, it passed as you watched)
        if (how !== 'live') { const due = start + this.runSec(ev, start); const to = Math.max(real0 + watched * this.ts(), skipped ? due : 0); if (to > g.S.t) g.advanceTime(to - g.S.t); }
      } });
  }
  // live, the scene plays alongside the world; walk away and it goes on without you
  liveFrame(dt) {
    const cur = this.cur, P = cur?.P;
    if (!P) return;
    if (!this.near(cur.ev, (cur.ev.near || DEFAULTS.near) * 1.4)) { P.dispose(true); this.cur = null; this.g.cinema = null; this.g.ui?.toast?.('You leave it behind you.'); return; }
    P.update(dt);
  }
  // ---------------------------------------------------------------------------------------- how it came out
  // nobody watched (or you left): its timeline happens all the same
  resolve(ev, start, how = 'missed') {
    const c = this.compiled(ev, start), g = this.g;
    if (!c) { cineState(this.S).done[occKey(ev, start)] = { t: this.S.t, how: 'broken' }; return; }
    for (const s of c.steps) {
      if (s.do !== 'destroy' && s.do !== 'build') continue;
      if (s.persist === false) continue;
      const at = { x: c.origin.x + s.at.x, z: c.origin.z + s.at.z, dy: s.at.dy || 0 }, to = s.to ? { x: c.origin.x + s.to.x, z: c.origin.z + s.to.z } : null;
      const cells = s.do === 'destroy' ? destroyCells(g.world, s, at, to) : buildCells(g.world, s, at, to);
      applyCells(g.world, cells, null, true);
    }
    this.finish(ev, start, { ...c.vars }, how, c);
  }
  finish(ev, start, vars, how, c) {
    const S = this.S, C = cineState(S), key = occKey(ev, start);
    if (C.done[key]) return;
    const seen = how === 'cinematic' || how === 'live';
    const V = { ...vars, seen, how };
    // how each fight in it came out ({ result name: 'a' | 'b' | 'none' }), kept with the record of it
    const won = Object.fromEntries(Object.entries(vars).filter(([, v]) => v && typeof v === 'object' && 'winner' in v && 'decided' in v).map(([k, v]) => [k, v.winner]));
    C.done[key] = { t: S.t, how, ...(Object.keys(won).length ? { won } : {}) };
    const keys = Object.keys(C.done); if (keys.length > KEEP_DONE) for (const k of keys.slice(0, keys.length - KEEP_DONE)) delete C.done[k];
    delete C.ann[key]; delete C.ann[key + '!'];
    // the scene's variables, kept by event id (other events and scenes can test them: { var: '<event id>.fight.winner' })
    C.vars[ev.id] = Object.fromEntries(Object.entries(V).filter(([k]) => k !== 'occurrence'));
    for (const q of ev.consequences || []) {
      const X = condCtx(S, { ...C.vars, ...V });
      if (!test(q.if, X)) continue;
      this.consequence(q, V, ev, key);
    }
    this.dropPosts(key);
    this.cache.delete(key);
    void c;
  }
  consequence(q, V, ev, key, quiet = false) {
    const g = this.g, S = this.S, C = cineState(S);
    if (q.flag) { if (typeof q.flag === 'string') g.setFlag(q.flag, true); else for (const [k, v] of Object.entries(q.flag)) g.setFlag(k, v); }
    if (q.faction) for (const [f, n] of Object.entries(q.faction)) g.factionRep(f, n);
    if (q.karma) addKarma(S.player, q.karma);
    if (q.var) for (const [k, v] of Object.entries(q.var)) C.vars[k] = v;
    if (q.coin) S.coin = Math.max(0, (S.coin || 0) + q.coin);
    if (q.item) { const [id, n] = Array.isArray(q.item) ? q.item : [q.item, 1]; invAdd(S.inv, id, n); }
    if (q.bounty) for (const [town, n] of Object.entries(q.bounty)) S.bounty[town] = Math.max(0, (S.bounty[town] || 0) + n);
    if (q.rumor) g.rumor(`cine_${key}_${String(q.rumor).length}`, fill(q.rumor, V), ev.rumorAt || 'erantel');
    if (q.journal && !quiet) g.journal(fill(q.journal, V), !!q.important);
    else if (q.journal) g.journal(fill(q.journal, V));
  }
}

// The minimap's and map's marks (ui/minimap.js questTargets): events you have heard of and may still see
export function cineTargets(g, cols) {
  if (!g.cineWorld || g.city || !g.S) return [];
  const P = g.player.body.pos, out = [];
  for (const o of g.cineWorld.status()) {
    if (o.phase === 'over' || o.verdict.v === 'denied' || !g.S.cine?.ann?.[o.key] && o.phase === 'ahead') continue;
    const ev = o.ev, when = o.phase === 'playing' ? 'happening now' : `${fmtDay(o.start)} at ${fmtHour(hourOf(o.start))}`;
    const where = o.verdict.v === 'watch' ? ev.where.label || 'there' : spotsOf(ev).filter((s) => s.need.includes(o.verdict.v)).map((s) => s.label)[0];
    const what = `${ev.title || ev.id}: ${when}${o.verdict.v === 'watch' ? '' : where ? `. You will not be let in: watch from ${where}` : o.verdict.v === 'hostile' ? '. Its guards will attack you' : '. You will not be let in'}`;
    out.push({ ev, x: ev.where.x, z: ev.where.z, title: ev.title || ev.id, what, col: cols?.[out.length % (cols.length || 1)] || '#c8a0ff', d: Math.hypot(ev.where.x - P.x, ev.where.z - P.z) });
  }
  return out;
}
