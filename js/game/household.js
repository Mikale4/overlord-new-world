// A floor of the Tomb with its people on it, while you are there (game/tomb.js): each of them is a figure on the
// floor keeping a day of their own (data/household.js): they walk from place to place along the floor's main way,
// keep their watch, work, sit down to eat, sleep, gather when their day says so, and stop to bow to their betters as
// they pass. You can speak to any of them, and they answer as who they are and what they are doing.
// game/ninth.js and game/sixth.js are floors like this, each adding what only happens there.
//
// Levels of detail: within sight (NEAR) they walk every step and collide with the floor; further off they go
// straight to where they are going; and while you are not on the floor nobody is simulated at all: where each of
// them is comes from their day when something asks (data/household.js whereNow).
import { humanoid, randomLook, playAction } from '../render/models.js';
import { HAIR_STYLES } from '../render/folk.js';
import { TOMB } from '../world/tomb.js';
import { FOLK, FAVOURS } from '../data/nazarick_folk.js';
import { recordLines, CANON_DB } from '../data/canon_db.js';
// whose record a figure's page shows: their own by name where there is one (a named General Maid), else their folk's
export const recOf = (p) => p.rec || (CANON_DB[p.id] ? p.id : p.folk);
import * as NZ from '../rpg/nazarick.js';
import * as INV from '../rpg/invasion.js';
import { dayOf, hourOf, HOUR } from '../sim/time.js';
import { moveBody } from './physics.js';
import { CONVOS } from '../data/convos.js';
import * as CV from './convo.js';

const BASE = TOMB.base;
export const NEAR = 48; // within this many blocks of you, people walk every step
export const turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); };
export const short = (p) => (p.name.startsWith('The ') ? p.name.charAt(0).toLowerCase() + p.name.slice(1) : p.name.split(' ')[0]);
export const Short = (p) => (p.name.startsWith('The ') ? p.name : p.name.split(' ')[0]);
export const quoted = (s) => (s.startsWith('"') ? s : `"${s}"`);

// How this game draws someone (their look): render/models.js randomLook, hair styles by name.
export function lookOf(p) {
  const sex = p.sex || p.look.sex || 'f', o = { ...p.look, sex };
  if (typeof o.hairStyle === 'string') o.hairStyle = Math.max(0, HAIR_STYLES[sex === 'f' ? 'f' : 'm'].indexOf(o.hairStyle));
  return randomLook('ninth_' + p.id, p.figure, o);
}

export class Household {
  // v: the visit (game/tomb.js); H: the floor's household (data/household.js); prefix: of their entity ids; tag: the
  // entity field naming who they are (e.ninth, e.sixth); y: the floor's level.
  constructor(v, H, { prefix, tag, y = BASE + 1 }) {
    this.v = v; this.g = v.g; this.H = H; this.prefix = prefix; this.tag = tag; this.y = y;
    this.min = -1; this.lay = {}; this.seenMeet = {}; this.bows = new Map(); this.toastAt = -1e9; this.closing = false;
  }
  get S() { return this.g.S; }
  get P() { return this.H.places; }

  // ------------------------------------------------------------------ on the floor
  ent(id) { return this.v.find(this.prefix + id); }
  // Everyone leaves the scene (you have gone to another floor); where they are is their day's business again.
  despawn() {
    for (const p of this.H.folk) { const e = this.ent(p.id); if (e) this.v.drop(e.tid); }
    this.lay = {}; this.min = -1;
  }
  // Where everyone should be this minute of the day: who has come onto the floor appears, who has left it goes;
  // snap: everyone is put straight where they should be (arriving, or after an hour's wait).
  refresh(snap = false) {
    const m = Math.floor(this.S.t / 60);
    if (m === this.min && !snap) return;
    this.min = m; this.lay = this.H.layout(this.S.t);
    // whoever was killed here is missing until the Tomb's master raises them (rpg/invasion.js slain)
    for (const id of Object.keys(this.lay)) if (NZ.isFallen(this.S, id, this.S.t)) delete this.lay[id];
    const h = hourOf(this.S.t);
    for (const p of this.H.folk) {
      const want = this.lay[p.id], e = this.ent(p.id);
      if (want && !e) this.make(p, want, snap ? null : this.doorFor(p, h, true));
      else if (!want && e) {
        const door = !snap && !e.leaving && this.doorFor(p, h, false);
        if (door) this.leave(e, door);
        else if (snap || !e.leaving) this.v.drop(e.tid);
      } else if (e && snap) { e.tour = null; e.leaving = false; this.place(e, want); }
      else if (e && e.leaving) { e.leaving = false; e.path = null; } // back before they reached the stair
    }
  }
  // The door someone comes onto the floor by, or leaves it by, when their day takes them to another floor
  // (data/household.js out and within). null: they simply appear or go (no such door on this floor).
  doorFor(p, h, coming) {
    const wins = p.within || p.out;
    if (!wins) return null;
    const cur = wins.find(([a, b]) => h >= a && h < b), last = wins.filter(([, b]) => b <= h).sort((x, y) => y[1] - x[1])[0];
    const w = p.within ? (coming ? cur : last) : (coming ? last : cur), id = w?.[p.within ? 2 : 3];
    return id && this.P[id] ? id : null;
  }
  // Off to another floor: they walk to the stair, and are gone (tick drops them there, or at once out of sight).
  leave(e, door) {
    e.leaving = true; e.tour = null; e.talking = false;
    this.route(e, { place: door, spot: 0, kind: 'stand', act: null });
  }
  model(p) { return humanoid(lookOf(p)); }
  make(p, want, door = null) {
    const e = this.g.entities.makeEnt('scene', this.model(p), 0, this.y, 0, { name: p.name, talkable: true, reach: p.reach || 3, update: (e, dt) => this.tick(e, dt) });
    e.tid = this.prefix + p.id; e.who = p.id; e[this.tag] = p.id; e.tomb = { id: e.tid, label: `${p.beast || p.mute ? 'Look at' : 'Speak to'} ${p.name}` }; e.speed = p.speed;
    this.v.ents.push(e);
    if (door) { e.at = { place: door, spot: 0 }; this.pose(e, this.P[door].spots[0], { kind: 'stand' }); } // in by the stair; tick walks them on
    else this.place(e, want);
    return e;
  }
  // Put someone exactly on their spot, in its pose: in the chair, in bed, standing their watch.
  place(e, want) {
    e.at = { place: want.place, spot: want.spot }; e.path = null; e.goal = null;
    this.pose(e, this.P[want.place].spots[want.spot], want);
  }
  pose(e, s, want) {
    const b = e.body.pos;
    b.x = s.x + 0.5; b.z = s.z + 0.5; b.y = this.y; e.body.vel = { x: 0, y: 0, z: 0 };
    e.lying = false; e.state = 'idle';
    if (s.yaw != null) e.yaw = s.yaw;
    if (want.kind === 'sit') e.state = 'sit';
    if (want.kind === 'sleep' && s.bed) { b.x = s.bed.x + 0.5; b.z = s.bed.z + 0.05; b.y = this.y + 0.6; e.yaw = s.bedYaw ?? Math.PI; e.state = 'sleep'; e.lying = true; }
    else if (want.kind === 'sleep' || want.act === 'sleep') { e.state = 'sleep'; e.lying = true; } // curled up on the ground
    e.work = want.kind === 'stand' && (want.act === 'work' || s.act === 'work');
  }
  // The way from where they are to where they are going: back out of their place to the floor's main way, along
  // it, and in (each place's `via` runs from the main way into it).
  route(e, goal) {
    const A = this.P[e.at.place], B = this.P[goal.place], sA = A.spots[e.at.spot], sB = B.spots[goal.spot];
    const rev = (a) => [...(a || [])].reverse();
    const pts = e.at.place === goal.place ? [...rev(sA.via), A.at, ...(sB.via || []), sB] : [...rev(sA.via), A.at, ...rev(A.via), ...B.via, B.at, ...(sB.via || []), sB];
    if (e.lying) { e.body.pos.x = sA.x + 0.5; e.body.pos.z = sA.z + 0.5; e.body.pos.y = this.y; e.lying = false; } // up first
    const path = [];
    for (const q of pts) { const c = { x: q.x + 0.5, z: q.z + 0.5 }, l = path[path.length - 1]; if (!l || Math.hypot(l.x - c.x, l.z - c.z) > 0.2) path.push(c); }
    e.path = path; e.goal = goal; e.state = 'walk'; e.work = false; e.best = 1e9; e.stuck = 0;
  }
  arrive(e) {
    if (e.leaving) return this.v.drop(e.tid); // at the stair, and away to the next floor
    const goal = e.goal;
    e.path = null; e.at = { place: goal.place, spot: goal.spot };
    this.pose(e, this.P[goal.place].spots[goal.spot], goal);
    e.tourSaid = false; e.tourT = 0;
  }

  // ------------------------------------------------------------------ a frame, for each of them
  tick(e, dt) {
    this.refresh();
    if (!this.v.ents.includes(e)) return; // gone off the floor this minute
    const want = this.lay[e.who], P = this.g.player.body.pos, d = Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z);
    if (e.leaving) return !e.path || d > NEAR ? this.v.drop(e.tid) : this.walk(e, dt, P, d);
    if (!want) return;
    if (e.talking) { if (!e.lying && e.state !== 'sit') { e.state = 'idle'; e.yaw = turn(e.yaw, Math.atan2(P.x - e.body.pos.x, P.z - e.body.pos.z), dt * 6); } return; }
    if (e.pause > 0) { e.pause -= dt; if (e.state === 'walk') e.state = 'idle'; return; }
    // showing you round comes before the day's plan
    const goal = e.tour ? { place: e.tour[0][0], spot: this.P[e.tour[0][0]].spots.findIndex((s) => s.act !== 'sit' && s.act !== 'sleep'), kind: 'stand', act: null } : want;
    if (!e.path && (e.at.place !== goal.place || e.at.spot !== goal.spot)) this.route(e, goal);
    if (e.path) {
      if (d > NEAR && !e.tour) return this.arrive(e); // out of sight: they are simply there
      return this.walk(e, dt, P, d);
    }
    if (e.tour) return this.tourStop(e, dt, P, d);
    if (e.work && d < NEAR) { e.workT = (e.workT ?? Math.random() * 3) - dt; if (e.workT <= 0) { playAction(e.model, this.H.F[e.who].beast ? 'attack' : 'work', 1.6); e.workT = 3 + Math.random() * 4; } }
    if (want.meeting && !e.lying && e.state !== 'sit') this.faceLead(e, want, dt);
  }
  walk(e, dt, P, d) {
    const q = e.path[0], b = e.body.pos, dx = q.x - b.x, dz = q.z - b.z, dist = Math.hypot(dx, dz);
    if (dist < 0.3) { e.path.shift(); e.best = 1e9; e.stuck = 0; if (!e.path.length) this.arrive(e); return; }
    if (e.tour && d > 7) { e.state = 'idle'; e.yaw = turn(e.yaw, Math.atan2(P.x - b.x, P.z - b.z), dt * 4); return; } // they wait for you to catch up
    e.state = 'walk'; e.yaw = turn(e.yaw, Math.atan2(dx, dz), dt * 8);
    moveBody(this.g.world, e.body, { x: (dx / dist) * e.speed, z: (dz / dist) * e.speed }, dt, {});
    // caught on something: after a few seconds without getting any closer, they step past it
    if (dist < e.best - 0.05) { e.best = dist; e.stuck = 0; } else if ((e.stuck += dt) > 2.5) { b.x = q.x; b.z = q.z; b.y = this.y; e.best = 1e9; e.stuck = 0; }
  }
  faceLead(e, want, dt) {
    const m = this.H.meetings.find((x) => x.id === want.meeting), lid = m?.who.find((id) => this.lay[id]?.meeting === m.id), lead = lid && this.ent(lid);
    if (!lead || lead === e) return;
    e.yaw = turn(e.yaw, Math.atan2(lead.body.pos.x - e.body.pos.x, lead.body.pos.z - e.body.pos.z), dt * 3);
  }
  // Showing you round (e.tour: [[place, what they say there], ...]): they walk ahead, wait for you at each stop,
  // and say what it is.
  tourStop(e, dt, P, d) {
    const stop = e.tour[0];
    e.yaw = turn(e.yaw, Math.atan2(P.x - e.body.pos.x, P.z - e.body.pos.z), dt * 4);
    if (d > 6) return; // waiting for you to come up
    if (!e.tourSaid) { e.tourSaid = true; e.tourT = 0; this.g.ui.toast(stop[1], 8000); return; }
    if ((e.tourT += dt) < 7) return;
    e.tour.shift(); e.tourSaid = false;
    if (!e.tour.length) { e.tour = null; this.tourDone(e); }
  }
  tourDone() {}

  // ------------------------------------------------------------------ about the floor, every second or so
  check() {
    const S = this.S, P = this.g.player.body.pos, h = hourOf(S.t), day = dayOf(S.t);
    this.refresh();
    // (the Tomb's enemy is no guest: nobody sees it out at night, or asks it down to watch the workers)
    if (!this.closing && !this.v.hostile && (h >= 22 || h < 6)) { this.closing = true; const ev = this.v.raidTonight?.(); return ev ? this.v.raidInvite(ev) : this.closingTime(); }
    this.meetings(P, day, h);
    this.greetings(P);
  }
  // A gathering you are close enough to see: told once a day, when its leader has got there.
  meetings(P, day, h) {
    for (const m of this.H.meetings) {
      if (h < m.from || h >= m.to || this.seenMeet[m.id] === day) continue;
      const here = m.who.filter((id) => this.lay[id]?.meeting === m.id), lead = here.length >= 2 && this.ent(here[0]);
      if (!lead || lead.path) continue;
      const at = this.P[m.place].at;
      if (Math.hypot(P.x - at.x - 0.5, P.z - at.z - 0.5) > 13) continue;
      this.seenMeet[m.id] = day;
      NZ.meetFolk(this.S, here.flatMap((id) => [this.H.F[id].folk, recOf(this.H.F[id])]));
      this.g.ui.toast(m.text, 9000);
    }
  }
  // Something said where you can hear it (within 10 blocks of either of them), at most every 400 game seconds.
  overheard(P, a, b, text) {
    const now = this.S.t;
    const near = Math.min(Math.hypot(P.x - a.body.pos.x, P.z - a.body.pos.z), Math.hypot(P.x - b.body.pos.x, P.z - b.body.pos.z)) < 10;
    if (near && now - this.toastAt > 400) { this.toastAt = now; this.g.ui.toast(text, 4000); }
  }
  // Passing one another: whoever stands lower on the floor stops and bows to whoever stands higher (once an hour for
  // each pair). aside(): what else two of them do when they meet (a floor's own; true if something happened).
  greetings(P) {
    const now = this.S.t, F = this.H.F, list = this.H.folk.map((p) => this.ent(p.id)).filter(Boolean);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.lying || b.lying || a.state === 'sit' || b.state === 'sit' || a.talking || b.talking) continue;
      if (Math.hypot(a.body.pos.x - b.body.pos.x, a.body.pos.z - b.body.pos.z) > 2.2) continue;
      const pa = F[a.who], pb = F[b.who];
      if (this.aside(P, a, b, pa, pb, now)) continue;
      if (!a.path && !b.path) continue; // only in passing
      if (pa.rank === pb.rank || pa.beast || pb.beast || pa.mute || pb.mute) continue; // the mindless keep their posts and bow to nobody
      const [lo, hi] = pa.rank < pb.rank ? [a, b] : [b, a], key = lo.who + '>' + hi.who;
      if (now - (this.bows.get(key) ?? -1e9) < HOUR) continue;
      this.bows.set(key, now);
      lo.pause = 1.1; lo.state = 'idle'; lo.yaw = Math.atan2(hi.body.pos.x - lo.body.pos.x, hi.body.pos.z - lo.body.pos.z);
      playAction(lo.model, 'bow', 1.1);
      this.overheard(P, lo, hi, `${Short(F[lo.who])} stops and bows to ${short(F[hi.who])} in passing.`);
    }
  }
  aside() { return false; }
  closingTime() {}

  // ------------------------------------------------------------------ talking
  // A conversation with one of them: they stop and turn to you while it lasts.
  chat(e, title, text, opts) {
    e.talking = true;
    this.v.say(title, text, opts.map((o) => ({ ...o, fn: () => { e.talking = false; o.fn?.(); } })));
  }
  talk(id, e) {
    const S = this.S, p = this.H.F[id], N = NZ.naz(S), w = this.lay[id];
    // the Tomb's enemy: hostile to it, and not refused for that alone (game/tomb.js confront)
    if (this.v.hostile && !p.beast && !p.mute && !INV.wonOver(S, id, S.t)) return this.v.confront(this.v.personOf(e), () => this.talk(id, e));
    NZ.meetFolk(S, [p.folk, recOf(p)]);
    const spoke = (N.spoke ||= {}), first = !spoke[id];
    spoke[id] = (spoke[id] || 0) + 1;
    let gain = '';
    if (first && N.stance === 'servant' && !p.beast && !p.mute && FOLK[p.folk]) { const up = NZ.addFavor(S, 2); gain = `\n\n(+2 favour with the Tomb: ${short(p)} has received you.${up.length ? ` You are now ${NZ.RANKS[N.rank].name}.` : ''})`; }
    const met = p.lines.met && p.metFlag && S.flags?.[p.metFlag];
    const line = NZ.ringBearer(S) ? p.lines.ring : met && first ? p.lines.met : S.player.race === 'human' && p.lines.human && first ? p.lines.human : first ? p.lines.first : p.lines.again;
    this.menu(id, e, `${w ? `${p.name} is ${w.doing}.\n\n` : ''}${line}${gain}`);
  }
  menu(id, e, text) {
    const g = this.g, S = this.S, p = this.H.F[id], day = dayOf(S.t), w = this.lay[id];
    const back = (t) => () => this.menu(id, e, t), dumb = p.beast || p.mute;
    const opts = [
      { label: dumb ? 'Watch it a while' : 'Ask about their work', fn: back(`${dumb ? p.duty : quoted(p.duty)}\n\n${p.name}'s day on the floor:\n${(p.homeH ? p.homeH.dayPlan(p.homeH.F[p.id], day) : this.H.dayPlan(p, day)).join('\n')}`) },
      { label: 'Their record', fn: back(`${(p.record || recordLines(recOf(p))).join('\n')}${p.unknown.length ? `\nNot established by the story: ${p.unknown.join(', ')}.` : ''}\n\nHow this game draws them (its own design, not the official artwork): ${p.drawn}`) },
    ];
    const f = FOLK[p.folk];
    if (f?.favour && p.folk !== 'maids' && !this.v.hostile) opts.push({ label: `Ask a favour: ${FAVOURS[f.favour]}`, off: !!NZ.favourReady(S, p.folk, S.t), fn: () => { const r = g.nazFavour(p.folk); this.menu(id, e, r.err || r.text); } });
    this.extras(id, e, w, opts, back);
    if (!dumb && CONVOS[p.folk]) {
      const t = CV.talkOption(g, CV.talkRec(S, p.folk, p.name), (a, b, c) => this.chat(e, a, b, c), { label: 'Back', fn: () => this.menu(id, e, text) });
      if (t) opts.push(t);
    }
    // anyone here can be fought, as anyone in the world can (game/tomb.js attackOpt)
    const who = this.v.personOf(e);
    if (who) opts.push(...this.v.workOpts(who, () => this.menu(id, e, text), !!w?.meeting || w?.kind === 'sleep' || w?.place === 'master'), ...this.v.mindOpts(who, () => this.menu(id, e, text)), this.v.attackOpt(who));
    opts.push({ label: dumb ? 'Leave it be' : 'Leave them be', fn: () => null });
    this.chat(e, p.name, text, opts);
  }
  extras() {}
}
