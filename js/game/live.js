// Events you see as they happen. When one of the story's events begins (never before), you are asked (check), wherever
// you are: near it, go there and see it, carry on with what you were doing, or let the time pass until it is over;
// anywhere else, the Chronicle opens on it (ui.js tab_chronicle, sim/chronicle.js): it takes you there at once, with no
// time passing on the way (Game.chronicleGo), or it happens without you. Busy when it comes (a fight, the Tomb, the long
// road), you are asked once you are free (sim/director.js HOLD). Go, and it is played out where it happens, from its
// first moment as you get there (timeOf): its people walk in, fight and talk, and its choices come at their moment (the event's
// scene, game/scenes.js). Walk away before its turning point and it goes on without you, to the end it would have
// had. Carry on, or let the hours pass, and it resolves by itself (sim/director.js), as it always did.
//
// What an event shows is data (sim/live_events.js): ev.live(G, why) gives { at: {x,z}, r, focus, beats }. A beat is
// due m game minutes after the event's time (negative: before it: its opening, a minute or so of play, no more than
// OPENING game minutes) and can
//   put:  [[key, preset, place, o]]      someone appears (place: {x,z}, or [dx,dz] from at); o: { name, scale, face, state }
//   go:   [[key, place, o]]              they walk there (o.run: they run)
//   say:  [who, line] or a list of them  a line, as a subtitle
//   act:  [[key, action]]                an action ('attack', 'cast', 'block'...) or a pose ('dead', 'sit', 'idle')
//   drop: [key...]                       they leave
//   pack: [{ members, place, r, aggro }] enemies who will fight you (real ones, on the ground)
//   watch: { who, near, secs, warn, fight } | null   people who take it badly if you stay too close to them
//   near: [a, b, d, wait]                 the beat waits (up to wait game minutes, default 4) for a and b to be within d
//   scene: true                          the turning point: the event's own scene, with its choices
//   do(G, live)                          anything else (live.run.fx: something with update(dt, minute), ward(pos,
//                                        minute) and dispose(), run every frame until it is over: game/skyshow.js)
import { presetModel, playAction } from '../render/models.js';
import { findPath, moveBody } from './physics.js';
import { MIN, HOUR, hourOf, dayOf, fmtClock } from '../sim/time.js';
import { resolveEvent, outcome, dueSoon, cameTo, EVENT_BY_ID } from '../sim/director.js';
import { MONSTERS } from '../data/monsters.js';
import { modelForNPC } from './entities.js';
import { minded } from '../rpg/mind.js';

export const OPENING = 30; // the longest an event's opening may be (tests/events.test.mjs)
const hm = fmtClock;

export class Live {
  constructor(g) { this.g = g; this.run = null; this.here = null; this.again = new Set(); }

  // ------------------------------------------------------------------ the prompt
  // Called every second or so: an event worth seeing is put to you once, as it begins.
  check() {
    const g = this.g, S = g.S;
    if (!S || this.run || g.mode !== 'explore' || g.ui.modalOpen?.() || g.scenes.active || g.chronicleBusy()) return;
    this.resume();
    if (this.run) return;
    const due = dueSoon(g, S.t);
    if (!due) { if (!this.came()) this.askCine(); return; }
    (S.eventAsked ||= {})[due.ev.id] = S.t;
    if (!due.near) { g.ui.openChronicle(due.ev.id, due.how); return; } // the Chronicle opens on it (ui.js tab_chronicle)
    this.here = due.ev.id;
    this.ask(due);
  }
  // You put off deciding (or said no) and came to where it happens all the same, and it is going on: it is put to you
  // there, once each time you come (after a no, once more and no further). true if it was.
  came() {
    const g = this.g, S = g.S, c = cameTo(g, S.t);
    if (!c) { this.here = null; return false; }
    if (this.here === c.ev.id || S.t < c.start) return false;
    this.here = c.ev.id;
    if (S.eventSkip?.[c.ev.id] != null) { if (this.again.has(c.ev.id)) return false; this.again.add(c.ev.id); }
    this.ask(c);
    return true;
  }
  // A world event of the story (cine/world.js: Ainz and Shalltear in the northern clearing), as it begins: put to
  // you through the Chronicle once, if you could see it at all and are not there already.
  askCine() {
    const g = this.g, S = g.S, d = this.cineDue();
    if (!d) return;
    (S.eventAsked ||= {})[d.ev.id] = S.t;
    if (!g.cineWorld.near(d.o.ev)) g.ui.openChronicle(d.ev.id);
  }
  // the one playing now that you have not been asked about: { ev, o }, or null
  cineDue() {
    const S = this.g.S;
    for (const o of this.g.cineWorld?.status?.() || []) {
      if (o.phase !== 'playing' || o.verdict.v === 'denied') continue;
      const ev = Object.values(EVENT_BY_ID).find((e) => e.cine === o.ev.id);
      if (ev && S.eventAsked?.[ev.id] == null && outcome(S, ev.id) == null) return { ev, o };
    }
    return null;
  }
  // Something you went to see, after a reload: if you are still there, it goes on.
  resume() {
    const g = this.g, S = g.S;
    for (const id of Object.keys(S.eventJoin || {})) {
      const ev = EVENT_BY_ID[id];
      if (!ev || outcome(S, id) != null || S.arcsDone?.[id] != null) { delete S.eventJoin[id]; continue; }
      const def = ev.live?.(g, ev.needs?.(g) || null);
      if (!def) { delete S.eventJoin[id]; continue; }
      if (S.t >= ev.t + (def.beats[0]?.m || 0) * MIN && g.playerNear(def.at.x, def.at.z, def.r * 1.5, ev.abroad || null)) { this.start(ev, ev.needs?.(g) || null); return; }
    }
  }
  ask({ ev, why, def, how }) {
    const g = this.g, S = g.S, p = g.player.body.pos;
    const d = Math.hypot(def.at.x - p.x, def.at.z - p.z), here = d < def.r * 0.9;
    const spoil = !!S.settings?.spoilers || !!g.settings?.spoilers;
    const late = !!ev.late && S.t > ev.t + 10 * MIN; // (one that goes on for hours: what has been has been)
    const text = `${ev.tease(g, why)}\n\n${late ? `It began at about ${hm(ev.t)}, and is going on still` : 'It is happening now'}${here ? ', right here' : ` ${def.where || 'nearby'}`}.${how ? ` You hear of it because ${how}.` : ''}${spoil && ev.label ? `\n\n(The story: ${ev.label}.)` : ''}`;
    // (a co-op world: the clock never jumps, so time cannot be let pass; and taking part makes it yours, played out
    // on your game, once the host's game says nobody else has it: game/coopstory.js)
    const co = S.coop && g.coop?.story;
    g.ui.choice(text, [
      { label: here ? 'Stay and take part' : 'Take part (go there at once)', fn: () => (co ? co.takePart(ev, () => this.go(ev, why, def)) : this.go(ev, why, def)) },
      { label: 'Carry on as usual (it happens without you)', fn: () => { (S.eventSkip ||= {})[ev.id] = S.t; } },
      ...(co ? [] : [{ label: 'Let the time pass until it is over', fn: () => this.pass(ev) }]),
    ]);
  }
  // Go and see it: you are there at once, and it plays out around you.
  go(ev, why, def) {
    const g = this.g, S = g.S, p = g.player.body.pos;
    delete S.eventSkip?.[ev.id];
    (S.eventJoin ||= {})[ev.id] = S.t;
    const dx = p.x - def.at.x, dz = p.z - def.at.z, d = Math.hypot(dx, dz);
    if (d > def.r * 0.9) {
      const k = Math.min(def.view ?? def.r * 0.45, d) / (d || 1), at = def.stand || { x: Math.round(def.at.x + dx * k), z: Math.round(def.at.z + dz * k) };
      g.placePlayer(at, Math.atan2(def.at.x - at.x, def.at.z - at.z));
      if (g.camera) g.camera.yaw = g.player.yaw - Math.PI; // (looking the way you face: at what is happening)
      g.entities.syncT = 0;
      g.journal(`You make your way ${def.where || 'there'}.`);
    }
    this.start(ev, why);
  }
  // Let the time pass: the clock runs on, ten minutes at a time, until the event is over (or something happens to you).
  pass(ev) {
    const g = this.g, S = g.S, t0 = S.t, seen = S.chronicle.length;
    (S.eventSkip ||= {})[ev.id] = S.t;
    g.resting = true;
    for (let i = 0; i < 6 * 24 && outcome(S, ev.id) == null; i++) {
      if (!g.advanceTime(600, { interruptible: true }) || g.mode !== 'explore') break;
    }
    g.resting = false;
    g.entities.syncT = 0;
    const news = S.chronicle.slice(seen).filter((c) => !c.spoiler).map((c) => c.text);
    const how = S.outcomes?.[ev.id]?.note;
    const mins = Math.max(1, Math.round((S.t - t0) / MIN)), took = mins < 90 ? `${mins} minutes` : `${Math.round(mins / 60)} hours`;
    if (g.mode !== 'explore') return;
    g.ui.choice(`${took} go by.${news.length ? `\n\nWhat happened while you waited:\n• ${news.slice(-4).join('\n• ')}` : '\n\nWhatever happened, it happened out of your sight. You will hear about it.'}${how ? `\n\n(${how})` : ''}`, [{ label: 'Continue', fn: () => {} }]);
  }

  // ------------------------------------------------------------------ playing it out
  start(ev, why) {
    const g = this.g;
    if (this.run) { if (this.run.ev.id === ev.id && this.run.why === why) return true; this.stop(); }
    if (!(why ? ev.altScene?.[why] : ev.scene)) return false; // going a way there is nothing to see
    const def = ev.live?.(g, why);
    if (!def) return false;
    this.run = { ev, why, def, t0: this.timeOf(ev, def), i: 0, actors: {}, packs: [], watch: null, close: 0, warned: 0, allowed: false };
    this.catchUp();
    return true;
  }
  // The time it plays at for you: its own; or, if you came after it had begun, as much later as you came, so that you
  // see it from its first moment whenever you get there. (One that goes on for hours, ev.late, does not wait for you
  // once its time has come: come late to that, and what has been has been.)
  timeOf(ev, def) {
    const came = this.g.S.eventJoin?.[ev.id], opening = -Math.min(0, def.beats[0]?.m || 0) * MIN;
    return came == null || (ev.late && came > ev.t) ? ev.t : Math.max(ev.t, came + opening);
  }
  // Whatever happened before you got here is just where it is now: people stand where they walked to, lines unsaid.
  // (What is due this very moment is not past: update() plays it.)
  catchUp() {
    const R = this.run, S = this.g.S, B = R.def.beats;
    while (R.i < B.length && S.t > R.t0 + (B[R.i].m + 2) * MIN && !B[R.i].scene) this.beat(B[R.i++], true);
  }
  // The place it is centred on: the person it follows, if any (a party on the move), or where it happens.
  focus() {
    const R = this.run, e = R.def.focus && R.actors[R.def.focus];
    return e ? e.body.pos : R.def.at;
  }
  update(dt) {
    const R = this.run, g = this.g;
    if (!R || g.mode === 'battle' || g.mode === 'dead' || g.mode === 'title') return;
    const S = g.S, P = g.player.body.pos, F = this.focus();
    // gone from where it happens: out of the city it is in, or (one of the borderlands) into a city, the Tomb or abroad
    if (R.ev.abroad ? g.city?.region !== R.ev.abroad || g.tomb : g.city || g.tomb || S.abroad) return this.leave();
    if (g.mode === 'explore' && Math.hypot(P.x - F.x, P.z - F.z) > R.def.r * 1.8) return this.leave();
    // what it shows that is not people (a beat's do sets R.fx: game/skyshow.js), every frame, choices open or not;
    // and where you may not go while it lasts
    if (R.fx) {
      const m = (S.t - R.t0) / MIN;
      R.fx.update(dt, m);
      if (g.mode === 'explore' && R.fx.ward?.(P, m) && S.t - (R.turned || -1e9) > 20 * MIN) { R.turned = S.t; R.fx.turnedText && g.ui.toast?.(R.fx.turnedText); }
    }
    if (g.mode !== 'explore' || g.ui.modalOpen?.() || g.scenes.active) return;
    const B = R.def.beats;
    while (R.i < B.length && S.t >= R.t0 + B[R.i].m * MIN) {
      const b = B[R.i];
      // the turning point waits for the event itself (sim/director.js fires it at its time and calls back here)
      if (b.scene && S.eventPending?.[R.ev.id] == null && outcome(S, R.ev.id) == null) return;
      // a blow waits for the two to be face to face (for a few game minutes at most)
      if (b.near && !this.close(b.near) && S.t < R.t0 + (b.m + (b.near[3] ?? 4)) * MIN) return;
      R.i++;
      this.beat(b, false);
      // a beat that puts a choice to you (or starts a fight or a scene) holds the rest until it is answered
      if (!this.run || g.mode !== 'explore' || g.ui.modalOpen?.() || g.scenes.active) return;
    }
    if (R.watch && !R.allowed) this.watching(dt);
    this.pointOut();
    if (R.i >= B.length && S.eventPending?.[R.ev.id] != null) resolveEvent(g, R.ev.id, true);
    if (R.i >= B.length && outcome(S, R.ev.id) != null) this.end();
  }
  // The one it follows is a way off still (a party coming through the trees): you are told where, once. The mini-map
  // shows them all the while (ui/minimap.js).
  pointOut() {
    const R = this.run, g = this.g, e = R?.def.focus && R.actors[R.def.focus];
    if (!e || R.pointed) return;
    R.pointed = true;
    const P = g.player.body.pos, dx = e.body.pos.x - P.x, dz = e.body.pos.z - P.z, d = Math.hypot(dx, dz);
    if (d < 25) return;
    const way = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8];
    g.ui.toast?.(`${g.S.npcs[R.def.focus]?.name || e.name} is about ${Math.round(d / 10) * 10} blocks to the ${way}: the gold arrow on the mini-map.`, 8000);
  }
  // [a, b, d]: the actors a and b are within d of each other (or one of them is not there)
  close([a, b, d]) {
    const R = this.run, A = R.actors[a], B = R.actors[b];
    return !A || !B || Math.hypot(A.body.pos.x - B.body.pos.x, A.body.pos.z - B.body.pos.z) <= d;
  }
  watching(dt) {
    const R = this.run, W = R.watch, e = R.actors[W.who], P = this.g.player.body.pos;
    if (!e) return;
    const d = Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z);
    R.close = d < (R.warned ? W.near * 1.5 : W.near) ? R.close + dt : Math.max(0, R.close - dt * 0.5);
    if (R.close < W.secs) return;
    R.close = 0;
    if (!R.warned++) W.warn(this.g, this); else W.fight(this.g, this);
  }
  beat(b, quick) {
    const g = this.g, R = this.run;
    for (const [key, preset, place, o = {}] of b.put || []) this.put(key, preset, this.where(place), o);
    for (const [key, place, o = {}] of b.go || []) {
      const e = R.actors[key]; if (!e) continue;
      const p = this.where(place);
      if (quick) this.stand(e, p);
      else { e.goal = { x: p.x, z: p.z }; e.run = !!o.run; e.path = null; e.needPath = true; }
    }
    for (const key of b.drop || []) { const e = R.actors[key]; if (e) { g.entities.remove(e); delete R.actors[key]; } }
    for (const [key, a] of b.act || []) {
      const e = R.actors[key]; if (!e) continue;
      if (['dead', 'sit', 'idle', 'sleep'].includes(a)) e.state = a, e.pose = a;
      else if (!quick) playAction(e.model, a, 0.7);
    }
    for (const pk of b.pack || []) {
      const p = this.where(pk.place), y = g.entities.groundY(Math.floor(p.x), Math.floor(p.z), g.player.body.pos.y);
      const members = pk.members.map(([mid, lvl]) => [mid, lvl || MONSTERS[mid].lvl]);
      R.packs.push(g.entities.addPack({ members, home: { x: p.x, y: y ?? g.player.body.pos.y, z: p.z }, r: pk.r || 6, wander: false, aggro: pk.aggro || 10, live: R.ev.id }));
    }
    if ('watch' in b) { R.watch = b.watch; R.close = 0; }
    if (!quick) {
      const lines = !b.say ? [] : Array.isArray(b.say[0]) ? b.say : [b.say];
      for (const [who, line] of lines) if (who && line) g.ui.subtitle?.(who, line);
    }
    if (b.do) b.do(g, this, quick);
    if (b.scene && !quick) {
      const ev = R.ev, why = R.why, id = why ? ev.altScene?.[why] : ev.scene;
      if (!id || !g.scenes.start(id, ev)) resolveEvent(g, ev.id, true);
    }
  }
  where(place) {
    const A = this.run.def.at;
    if (Array.isArray(place)) return { x: A.x + place[0], z: A.z + place[1] };
    return place || A;
  }
  put(key, preset, p, o = {}) {
    const g = this.g, R = this.run;
    if (R.actors[key]) { this.stand(R.actors[key], p); return R.actors[key]; }
    if (minded(g.S, preset === 'nabe' ? 'narberal' : preset)) return null; // (one of the Tomb's, under someone's control: rpg/mind.js)
    // a wagon standing on the road (a caravan's): the coach's wagon and team, cover in a fight like the coach's
    if (preset === 'wagon') return (R.actors[key] = g.coachOnRoad(p.x + 0.5, p.z + 0.5, o.yaw ?? 0, null, o.name || 'A caravan wagon'));
    const P = g.player.body.pos, y = g.entities.groundY(Math.floor(p.x), Math.floor(p.z), o.y ?? P.y) ?? P.y;
    const n = preset[0] === '@' ? g.S.npcs[preset.slice(1)] : null;
    const model = n ? modelForNPC(n) : presetModel(preset, { seed: (o.seed || preset) + key, look: o.look });
    if (o.scale) model.scale.setScalar(o.scale);
    const face = o.face ? (R.actors[o.face]?.body.pos || this.where(o.face)) : P;
    const e = g.entities.makeEnt('scene', model, p.x + 0.5, y, p.z + 0.5, { yaw: Math.atan2(face.x - p.x, face.z - p.z), name: o.name || n?.name || preset, live: true, speed: o.speed || 2.6, preset });
    e.state = o.state || 'idle'; e.pose = o.state || 'idle';
    e.update = (ent, dt) => this.step(ent, dt);
    R.actors[key] = e;
    return e;
  }
  stand(e, p) {
    e.body.pos.x = p.x + 0.5; e.body.pos.z = p.z + 0.5;
    e.body.pos.y = this.g.entities.groundY(Math.floor(p.x), Math.floor(p.z), e.body.pos.y) ?? e.body.pos.y;
    e.goal = null; e.path = null; e.state = e.pose || 'idle';
  }
  // Walking where a beat sent them: a path if one can be found, straight on (climbing what is in the way) if not.
  step(e, dt) {
    const g = this.g, E = g.entities;
    if (!e.goal) { if (e.state === 'walk' || e.state === 'run') e.state = e.pose || 'idle'; moveBody(g.world, e.body, { x: 0, z: 0 }, dt, {}); return; }
    if (g.mode !== 'explore' && g.mode !== 'scene') return;
    const p = e.body.pos, d = Math.hypot(e.goal.x + 0.5 - p.x, e.goal.z + 0.5 - p.z);
    if (d < 0.8) { e.goal = null; e.path = null; e.state = e.pose || 'idle'; return; }
    if (d > 90) { this.stand(e, e.goal); return; }
    if (e.needPath && E.pathBudget > 0) {
      E.pathBudget--; e.needPath = false;
      const ty = E.groundY(e.goal.x, e.goal.z, p.y) ?? p.y;
      e.path = d < 70 ? findPath(g.world, p.x, p.y, p.z, e.goal.x, ty, e.goal.z, 3000) : null;
      e.pi = 1;
      if (e.path && e.path.length < 2) e.path = null;
    }
    if (e.path) { if (E.followPath(e, dt, e.run ? 1.7 : 1)) { e.path = null; e.needPath = false; if (d > 1.5) e.straight = true; } return; }
    if (e.needPath) return;
    const sp = e.speed * (e.run ? 1.7 : 1), dx = e.goal.x + 0.5 - p.x, dz = e.goal.z + 0.5 - p.z;
    moveBody(g.world, e.body, { x: (dx / d) * sp, z: (dz / d) * sp }, dt, { jump: e.body.onGround && Math.hypot(e.body.vel.x, e.body.vel.z) < sp * 0.3 });
    e.yaw = E.lerpYaw(e.yaw, Math.atan2(dx, dz), dt * 8);
    e.state = e.run ? 'run' : 'walk';
    e.stuck = (e.stuck || 0) + (Math.hypot(e.body.vel.x, e.body.vel.z) < 0.15 ? dt : -(e.stuck || 0));
    if (e.stuck > 3) { this.stand(e, e.goal); e.stuck = 0; }
  }
  // An actor of the event by the model it wears (a scene that starts in the middle of it uses who is already there).
  // The scene takes it over (and clears it away with its own when it is done).
  actorFor(preset) {
    const R = this.run;
    const key = R && Object.keys(R.actors).find((k) => R.actors[k].preset === preset);
    if (!key) return null;
    const e = R.actors[key];
    delete R.actors[key];
    e.wasGoing = e.goal; // where a beat had sent them: they go on there when they are given back
    e.update = null; e.goal = null; e.borrowed = key;
    return e;
  }
  // and given back when the scene is over, if the event is still going on (false: the scene clears it away)
  giveBack(e) {
    const R = this.run, key = e.borrowed;
    if (!key) return false;
    delete e.borrowed;
    if (!R || R.actors[key]) return false;
    R.actors[key] = e;
    e.update = (ent, dt) => this.step(ent, dt);
    if (e.wasGoing && e.state !== 'dead' && e.pose !== 'dead') { e.goal = e.wasGoing; e.path = null; e.needPath = true; }
    delete e.wasGoing;
    return true;
  }
  // You walked away before it was over: it goes on without you, unless you come back while it lasts (came).
  leave() {
    const g = this.g, R = this.run, S = g.S;
    if (!R) return;
    this.stop();
    delete S.eventJoin?.[R.ev.id];
    (S.eventSkip ||= {})[R.ev.id] = S.t;
    this.here = null; this.again.delete(R.ev.id);
    if (S.eventPending?.[R.ev.id] != null) resolveEvent(g, R.ev.id, false);
    else if (outcome(S, R.ev.id) == null) g.journal(`You leave ${R.def.where || 'the place'} before it is over: it goes on without you. Come back while it lasts and you can still be part of it.`);
  }
  end() {
    const g = this.g, R = this.run;
    this.stop();
    delete g.S.eventJoin?.[R.ev.id];
  }
  stop() {
    const g = this.g, R = this.run;
    if (!R) return;
    for (const e of Object.values(R.actors)) g.entities.remove(e);
    for (const p of R.packs) if (g.entities.packs.includes(p)) g.entities.removePack(p);
    R.fx?.dispose();
    this.run = null;
  }
  get dayNow() { return dayOf(this.g.S.t); }
}
