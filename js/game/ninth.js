// The Ninth Floor with its people on it: a guest's visit (game/tomb.js 'guest'). Each of them is a figure on the
// floor keeping a day of their own (data/ninth_folk.js): they walk the gallery from room to room, stand their watch,
// work, sit down to eat, sleep, gather for the briefing, the rota and the meals, and stop to bow to their betters as
// they pass. You can speak to any of them, and they answer as who they are and what they are doing.
//
// Levels of detail: within sight (NEAR) they walk every step and collide with the floor; further off they go
// straight to where they are going; and while you are not on the floor nobody is simulated at all: where each of
// them is comes from their day when something asks (data/ninth_folk.js whereNow).
import { THREE } from '../render/renderer.js';
import { humanoid, randomLook, playAction } from '../render/models.js';
import { HAIR_STYLES } from '../render/folk.js';
import { penguinModel } from '../render/penguin.js';
import { NINTH_PLACES, NINTH_DOORS, NINTH_BENCH, TOMB } from '../world/tomb.js';
import { NINTH_FOLK, NF, MEETINGS, layout, maidOfDay, dayPlan } from '../data/ninth_folk.js';
import { FOLK, FAVOURS } from '../data/nazarick_folk.js';
import { recordLines } from '../data/canon_db.js';
import * as NZ from '../rpg/nazarick.js';
import * as SUP from '../rpg/supreme.js';
import * as CH from '../rpg/character.js';
import { dayOf, hourOf, HOUR, fmtClock } from '../sim/time.js';
import { fmtCoins } from '../core/math.js';
import { moveBody } from './physics.js';

const BASE = TOMB.base;
export const NEAR = 48;   // within this many blocks of you, people walk every step
export const DRINK = 20;  // a drink at the bar, in copper
const turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); };
const short = (p) => (p.name.startsWith('The ') ? p.name.charAt(0).toLowerCase() + p.name.slice(1) : p.name.split(' ')[0]);
const Short = (p) => (p.name.startsWith('The ') ? p.name : p.name.split(' ')[0]);
const quoted = (s) => (s.startsWith('"') ? s : `"${s}"`);

// How this game draws someone (data/ninth_folk.js look): render/models.js randomLook, hair styles by name.
export function lookOf(p) {
  const sex = p.sex || p.look.sex || 'f', o = { ...p.look, sex };
  if (typeof o.hairStyle === 'string') o.hairStyle = Math.max(0, HAIR_STYLES[sex === 'f' ? 'f' : 'm'].indexOf(o.hairStyle));
  return randomLook('ninth_' + p.id, p.figure, o);
}

// Sebas's round of the floor, if you ask him for one: each stop, and what he says there.
const TOUR = [
  ['dining', '"The dining hall. The maids eat here, and a great deal: they were made that way. The Head Chef has never let a plate go out cold."'],
  ['kitchen', '"The kitchen. Please keep your hands away from the ovens. The Head Chef does not allow hands near them, mine included."'],
  ['bar_seat', '"The bar. The Sous Chef keeps it in the evenings. If you want to know what the household is saying, sit here for an hour."'],
  ['spa', '"The great bath. It was built for the Supreme Beings, and it is made ready for them every day, whether anyone comes or not."'],
  ['maids', '"The maids\' hall: their beds, their table, and Pestonya\'s desk. Guests do not usually come this far. I am making an exception."'],
  ['station', '"And back to the Pleiades\' station. The way up is behind them, and it is not for guests." He bows. "I hope the floor was to your liking."'],
];
const TUARE = 'She looks down at her hands. "I was in the capital, in a bad house. Lord Sebas found me in the street, where they had thrown me out with the rubbish, and he carried me away and would not let them have me back. Then the master said I could stay." She looks up again. "So I stay. And I work. I am going to be good at it."';

export class NinthFloor {
  constructor(v) { this.v = v; this.g = v.g; this.min = -1; this.lay = {}; this.seenMeet = {}; this.bows = new Map(); this.toastAt = -1e9; this.closing = false; this.thrown = false; this.toured = false; }
  get S() { return this.g.S; }

  // ------------------------------------------------------------------ on the floor
  spawn() {
    this.refresh(true);
    // the doors down the gallery (knocked on, never opened), and the bench at the station
    for (const [i, d] of NINTH_DOORS.entries()) {
      const e = this.v.put(null, { x: d.x, y: BASE + 1, z: d.z, yaw: -Math.PI / 2 }, { model: new THREE.Group(), talk: d.kind === 'master' ? 'The master\'s door' : 'Knock at the door', id: 'door9_' + i, name: 'a door', reach: 1.7 });
      e.state = 'mark'; e.door9 = d; e.doorIdx = i;
    }
    const b = this.v.put(null, { x: NINTH_BENCH.x, y: BASE + 1, z: NINTH_BENCH.z }, { model: new THREE.Group(), talk: 'Sit on the bench and let an hour go by', id: 'bench9', name: 'the bench', reach: 1.8 });
    b.state = 'mark'; b.bench9 = true;
  }
  ent(id) { return this.v.find('n9_' + id); }
  // Where everyone should be this minute of the day: who has come onto the floor appears, who has left it goes;
  // snap: everyone is put straight where they should be (arriving, or after an hour on the bench).
  refresh(snap = false) {
    const m = Math.floor(this.S.t / 60);
    if (m === this.min && !snap) return;
    this.min = m; this.lay = layout(this.S.t);
    for (const p of NINTH_FOLK) {
      const want = this.lay[p.id], e = this.ent(p.id);
      if (want && !e) this.make(p, want);
      else if (!want && e) this.v.drop(e.tid);
      else if (e && snap) { e.tour = null; this.place(e, want); }
    }
  }
  make(p, want) {
    const model = humanoid(lookOf(p));
    if (p.carried) { const pg = penguinModel(); pg.position.set(0, 0.86, 0.34); model.add(pg); }
    const e = this.g.entities.makeEnt('scene', model, 0, BASE + 1, 0, { name: p.name, talkable: true, reach: 3, update: (e, dt) => this.tick(e, dt) });
    e.tid = 'n9_' + p.id; e.ninth = p.id; e.tomb = { id: e.tid, label: `Speak to ${p.name}` }; e.speed = p.speed;
    this.v.ents.push(e);
    this.place(e, want);
    return e;
  }
  // Put someone exactly on their spot, in its pose: in the chair, in bed, standing their watch.
  place(e, want) {
    e.at = { place: want.place, spot: want.spot }; e.path = null; e.goal = null;
    this.pose(e, NINTH_PLACES[want.place].spots[want.spot], want);
  }
  pose(e, s, want) {
    const b = e.body.pos;
    b.x = s.x + 0.5; b.z = s.z + 0.5; b.y = BASE + 1; e.body.vel = { x: 0, y: 0, z: 0 };
    e.lying = false; e.state = 'idle';
    if (s.yaw != null) e.yaw = s.yaw;
    if (want.kind === 'sit') e.state = 'sit';
    if (want.kind === 'sleep' && s.bed) { b.x = s.bed.x + 0.5; b.z = s.bed.z + 0.05; b.y = BASE + 1.6; e.yaw = Math.PI; e.state = 'sleep'; e.lying = true; }
    e.work = want.kind === 'stand' && (want.act === 'work' || s.act === 'work');
  }
  // The way from where they are to where they are going: back out of their place to the gallery, along it, and in.
  route(e, goal) {
    const A = NINTH_PLACES[e.at.place], B = NINTH_PLACES[goal.place], sA = A.spots[e.at.spot], sB = B.spots[goal.spot];
    const rev = (a) => [...(a || [])].reverse();
    const pts = e.at.place === goal.place ? [...rev(sA.via), A.at, ...(sB.via || []), sB] : [...rev(sA.via), A.at, ...rev(A.via), ...B.via, B.at, ...(sB.via || []), sB];
    if (e.lying) { e.body.pos.x = sA.x + 0.5; e.body.pos.z = sA.z + 0.5; e.body.pos.y = BASE + 1; e.lying = false; } // out of bed first
    const path = [];
    for (const q of pts) { const c = { x: q.x + 0.5, z: q.z + 0.5 }, l = path[path.length - 1]; if (!l || Math.hypot(l.x - c.x, l.z - c.z) > 0.2) path.push(c); }
    e.path = path; e.goal = goal; e.state = 'walk'; e.work = false; e.best = 1e9; e.stuck = 0;
  }
  arrive(e) {
    const goal = e.goal;
    e.path = null; e.at = { place: goal.place, spot: goal.spot };
    this.pose(e, NINTH_PLACES[goal.place].spots[goal.spot], goal);
    e.tourSaid = false; e.tourT = 0;
  }

  // ------------------------------------------------------------------ a frame, for each of them
  tick(e, dt) {
    this.refresh();
    const want = this.lay[e.ninth];
    if (!want) return;
    const P = this.g.player.body.pos, d = Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z);
    if (e.talking) { if (!e.lying && e.state !== 'sit') { e.state = 'idle'; e.yaw = turn(e.yaw, Math.atan2(P.x - e.body.pos.x, P.z - e.body.pos.z), dt * 6); } return; }
    if (e.pause > 0) { e.pause -= dt; if (e.state === 'walk') e.state = 'idle'; return; }
    // showing you round comes before the day's plan
    const goal = e.tour ? { place: e.tour[0][0], spot: NINTH_PLACES[e.tour[0][0]].spots.findIndex((s) => s.act !== 'sit' && s.act !== 'sleep'), kind: 'stand', act: null } : want;
    if (!e.path && (e.at.place !== goal.place || e.at.spot !== goal.spot)) this.route(e, goal);
    if (e.path) {
      if (d > NEAR && !e.tour) return this.arrive(e); // out of sight: they are simply there
      return this.walk(e, dt, P, d);
    }
    if (e.tour) return this.tourStop(e, dt, P, d);
    if (e.work && d < NEAR) { e.workT = (e.workT ?? Math.random() * 3) - dt; if (e.workT <= 0) { playAction(e.model, 'work', 1.6); e.workT = 3 + Math.random() * 4; } }
    if (want.meeting && !e.lying && e.state !== 'sit') this.faceLead(e, want, dt);
  }
  walk(e, dt, P, d) {
    const q = e.path[0], b = e.body.pos, dx = q.x - b.x, dz = q.z - b.z, dist = Math.hypot(dx, dz);
    if (dist < 0.3) { e.path.shift(); e.best = 1e9; e.stuck = 0; if (!e.path.length) this.arrive(e); return; }
    if (e.tour && d > 7) { e.state = 'idle'; e.yaw = turn(e.yaw, Math.atan2(P.x - b.x, P.z - b.z), dt * 4); return; } // he waits for you to catch up
    e.state = 'walk'; e.yaw = turn(e.yaw, Math.atan2(dx, dz), dt * 8);
    moveBody(this.g.world, e.body, { x: (dx / dist) * e.speed, z: (dz / dist) * e.speed }, dt, {});
    // caught on something: after a few seconds without getting any closer, they step past it
    if (dist < e.best - 0.05) { e.best = dist; e.stuck = 0; } else if ((e.stuck += dt) > 2.5) { b.x = q.x; b.z = q.z; b.y = BASE + 1; e.best = 1e9; e.stuck = 0; }
  }
  faceLead(e, want, dt) {
    const m = MEETINGS.find((x) => x.id === want.meeting), lid = m?.who.find((id) => this.lay[id]?.meeting === m.id), lead = lid && this.ent(lid);
    if (!lead || lead === e) return;
    e.yaw = turn(e.yaw, Math.atan2(lead.body.pos.x - e.body.pos.x, lead.body.pos.z - e.body.pos.z), dt * 3);
  }

  // ------------------------------------------------------------------ about the floor, every second or so
  check() {
    const S = this.S, P = this.g.player.body.pos, h = hourOf(S.t), day = dayOf(S.t);
    this.refresh();
    if (!this.closing && (h >= 22 || h < 6)) { this.closing = true; return this.closingTime(); }
    this.meetings(P, day, h);
    this.greetings(P);
  }
  // A gathering you are close enough to see: told once a day, when its leader has got there.
  meetings(P, day, h) {
    for (const m of MEETINGS) {
      if (h < m.from || h >= m.to || this.seenMeet[m.id] === day) continue;
      const here = m.who.filter((id) => this.lay[id]?.meeting === m.id), lead = here.length >= 2 && this.ent(here[0]);
      if (!lead || lead.path) continue;
      const at = NINTH_PLACES[m.place].at;
      if (Math.hypot(P.x - at.x - 0.5, P.z - at.z - 0.5) > 13) continue;
      this.seenMeet[m.id] = day;
      NZ.meetFolk(this.S, here.map((id) => NF[id].folk));
      this.g.ui.toast(m.text, 9000);
    }
  }
  // Passing one another: whoever stands lower in the household stops and bows to whoever stands higher (once in a
  // while for each pair); and Eclair finds fault with the maids at their work.
  greetings(P) {
    const now = this.S.t, list = NINTH_FOLK.map((p) => this.ent(p.id)).filter(Boolean);
    const say = (a, b, text) => {
      const near = Math.min(Math.hypot(P.x - a.body.pos.x, P.z - a.body.pos.z), Math.hypot(P.x - b.body.pos.x, P.z - b.body.pos.z)) < 10;
      if (near && now - this.toastAt > 400) { this.toastAt = now; this.g.ui.toast(text, 4000); }
    };
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.lying || b.lying || a.state === 'sit' || b.state === 'sit' || a.talking || b.talking) continue;
      if (Math.hypot(a.body.pos.x - b.body.pos.x, a.body.pos.z - b.body.pos.z) > 2.2) continue;
      const pa = NF[a.ninth], pb = NF[b.ninth];
      // Eclair and a maid at work
      const ec = pa.carried ? [a, b] : pb.carried ? [b, a] : null;
      if (ec && NF[ec[1].ninth].maid && ec[1].work) {
        const key = 'eclair>' + ec[1].ninth;
        if (now - (this.bows.get(key) ?? -1e9) < 2 * HOUR) continue;
        this.bows.set(key, now);
        ec[1].pause = 1.4; playAction(ec[1].model, 'bow', 1.2);
        say(ec[0], ec[1], `"You missed a spot," Eclair tells ${NF[ec[1].ninth].name}, from his manservant's arms. She curtseys, and goes over it again.`);
        continue;
      }
      if (!a.path && !b.path) continue; // only in passing
      if (pa.rank === pb.rank) continue;
      const [lo, hi] = pa.rank < pb.rank ? [a, b] : [b, a], key = lo.ninth + '>' + hi.ninth;
      if (now - (this.bows.get(key) ?? -1e9) < HOUR) continue;
      this.bows.set(key, now);
      lo.pause = 1.1; lo.state = 'idle'; lo.yaw = Math.atan2(hi.body.pos.x - lo.body.pos.x, hi.body.pos.z - lo.body.pos.z);
      playAction(lo.model, 'bow', 1.1);
      say(lo, hi, `${Short(NF[lo.ninth])} stops and bows to ${short(NF[hi.ninth])} in passing.`);
    }
  }
  closingTime() {
    const g = this.g, who = this.lay.sebas ? 'Sebas Tian' : 'Pestonya';
    this.v.say(who, `${who === 'Sebas Tian' ? 'Sebas' : 'Pestonya'} finds you. "${who === 'Sebas Tian' ? 'Forgive me. The floor keeps its own hours at night, and guests do not stay for them.' : 'It is very late, and the maids are going to bed. Guests too! Woof.'} Allow me to see you out."\n\nThe Gate over the gold ring is waiting.`,
      [{ label: 'Step through the Gate', fn: () => g.leaveTomb('back') }]);
  }

  // ------------------------------------------------------------------ talking
  use(e) {
    if (e.bench9) return this.bench();
    if (e.door9) return this.door(e);
    if (e.ninth) return this.talk(e.ninth, e);
  }
  // A conversation with one of them: they stop and turn to you while it lasts.
  chat(e, title, text, opts) {
    e.talking = true;
    this.v.say(title, text, opts.map((o) => ({ ...o, fn: () => { e.talking = false; o.fn?.(); } })));
  }
  talk(id, e) {
    const S = this.S, p = NF[id], N = NZ.naz(S), w = this.lay[id];
    NZ.meetFolk(S, [p.folk]);
    const spoke = (N.spoke ||= {}), first = !spoke[id];
    spoke[id] = (spoke[id] || 0) + 1;
    let gain = '';
    if (first && N.stance === 'servant') { const up = NZ.addFavor(S, 2); gain = `\n\n(+2 favour with the Tomb: ${short(p)} has received you.${up.length ? ` You are now ${NZ.RANKS[N.rank].name}.` : ''})`; }
    const line = NZ.ringBearer(S) ? p.lines.ring : S.player.race === 'human' && p.lines.human && first ? p.lines.human : first ? p.lines.first : p.lines.again;
    this.menu(id, e, `${w ? `${p.name} is ${w.doing}.\n\n` : ''}${line}${gain}`);
  }
  menu(id, e, text) {
    const g = this.g, S = this.S, p = NF[id], day = dayOf(S.t), w = this.lay[id];
    const back = (t) => () => this.menu(id, e, t);
    const opts = [
      { label: 'Ask about their work', fn: back(`${quoted(p.duty)}\n\n${p.name}'s day on the floor:\n${dayPlan(p, day).join('\n')}`) },
      { label: 'Their record', fn: back(`${recordLines(p.folk).join('\n')}${p.unknown.length ? `\nNot established by the story: ${p.unknown.join(', ')}.` : ''}\n\nHow this game draws them (its own design, not the official artwork): ${p.drawn}`) },
    ];
    const f = FOLK[p.folk];
    if (f?.favour && p.folk !== 'maids') opts.push({ label: `Ask a favour: ${FAVOURS[f.favour]}`, off: !!NZ.favourReady(S, p.folk, S.t), fn: () => { const r = g.nazFavour(p.folk); this.menu(id, e, r.err || r.text); } });
    if (id === 'sous_chef' && w?.place === 'bar') opts.push({ label: `Buy a drink (${fmtCoins(DRINK)})`, off: S.coin < DRINK, fn: () => this.menu(id, e, this.drink()) });
    if (id === 'sebas' && !this.toured && w?.place !== 'master' && !w?.meeting) opts.push({ label: 'Would you show me the floor?', fn: () => this.startTour(e) });
    if (id === 'tuare') opts.push({ label: 'How did you come to be here?', fn: back(TUARE) });
    if (p.maid && maidOfDay(day) === id && w?.place === 'master') opts.push({ label: 'Could I see the master?', fn: back('"No," she says, perfectly pleasantly, and does not move from in front of the door. "Today is my day to attend him. Nobody goes in that he has not sent for."') });
    opts.push({ label: 'Leave them be', fn: () => null });
    this.chat(e, p.name, text, opts);
  }
  drink() {
    const S = this.S;
    if (S.coin < DRINK) return '"Ah. Next time, perhaps."';
    S.coin -= DRINK;
    for (const c of this.g.partyChars()) c.sp = CH.derived(c).maxSp;
    const pours = ['something the colour of a summer evening, which tastes of a fruit you have never eaten', 'something cold and green that fizzes on your tongue and leaves your head very clear', 'something dark and warm with spice in it, from a bottle with no label'];
    return `He pours you ${pours[dayOf(S.t) % pours.length]}. "From home," he says, as if that explains it.\n\n(Your party is rested: full SP.)`;
  }
  // Sebas shows you round: he walks ahead from room to room, waits for you at each, and says what it is.
  startTour(e) {
    this.toured = true;
    e.tour = TOUR.map((x) => [...x]);
    this.v.say('Sebas Tian', '"It would be a pleasure. This way, please." He sets off down the gallery at a pace that lets you keep up without hurrying.');
  }
  tourStop(e, dt, P, d) {
    const g = this.g, stop = e.tour[0];
    e.yaw = turn(e.yaw, Math.atan2(P.x - e.body.pos.x, P.z - e.body.pos.z), dt * 4);
    if (d > 6) return; // he waits for you to come up
    if (!e.tourSaid) { e.tourSaid = true; e.tourT = 0; g.ui.toast(stop[1], 8000); return; }
    if ((e.tourT += dt) < 7) return;
    e.tour.shift(); e.tourSaid = false;
    if (!e.tour.length) { e.tour = null; g.journal('Sebas Tian showed you round the Ninth Floor of the Great Tomb of Nazarick.'); }
  }
  // The members' doors: shut. As the guild comes home (rpg/supreme.js), there is light under more of them.
  door(e) {
    const S = this.S, d = e.door9, day = dayOf(S.t);
    if (d.kind === 'master') return this.masterDoor();
    const h = SUP.homeSoFar(S, day), home = h.named.length + h.unnamed, lit = e.doorIdx < home;
    const tail = home ? `\n\n(${home} of the Forty-One have come home so far. There is light under ${Math.min(home, NINTH_DOORS.length - 1)} of the doors on this wall.)` : '';
    this.v.say('A member\'s door', lit
      ? `There is light under this door now. You knock, and after a moment a voice on the other side asks who it is; then it says, not unkindly, that it is resting, and hopes you are enjoying the floor.${tail}`
      : `A door of dark wood framed in gold, under a banner. You knock. Nobody answers. One of the Forty-One lived here, and the maids clean the room every morning all the same, in case whoever it was comes home tonight.${tail}`);
  }
  masterDoor() {
    const g = this.g, S = this.S, day = dayOf(S.t), mid = maidOfDay(day), maid = this.lay[mid]?.place === 'master' ? NF[mid] : null;
    const guard = maid || (this.lay.sebas?.place === 'master' ? NF.sebas : null);
    if (!guard) return this.v.say('The master\'s door', 'The widest door on the floor, under the guild\'s banner. It is shut, and nobody waits beside it at this hour. You do not knock.');
    if (NZ.ringBearer(S)) return this.v.say('The master\'s door', `${Short(guard)} bows to you before you reach it. "The master is not in his rooms just now. I will tell him you came by." The door stays shut.`);
    this.v.say('The master\'s door', `${Short(guard)} is in front of the door before you reach it. "The master is not receiving. Forgive me."`, [
      { label: 'Leave it', fn: () => null },
      { label: 'Push past', fn: () => this.pushPast(guard) },
    ]);
  }
  // Pushing past to the master's door: the visit is over, and it costs you with the Tomb.
  pushPast(guard) {
    const g = this.g, S = this.S, N = NZ.naz(S);
    NZ.addFavor(S, -15);
    N.visitBan = dayOf(S.t) + 7;
    this.thrown = true;
    g.journal(`You tried to push past ${guard.name} to the master's door on the Ninth Floor of Nazarick, and were shown out of the Tomb. Its favour has cooled (-15), and it will not have you back as a guest for a week.`, true);
    this.v.say('Shown out', `You take one step. ${guard.id === 'sebas' ? 'Sebas' : 'Sebas, who was not there a moment ago,'} has your arm, very gently, in a grip like a closed door. "I am afraid," he says, "that the visit is over."\n\nHe walks you to the gold ring, and the Gate.`, [
      { label: 'Step through the Gate', fn: () => g.leaveTomb('back') },
    ]);
  }
  bench() {
    const g = this.g, S = this.S;
    this.v.say('The station', 'You sit on the bench by the wall and watch the floor go about its day.', [
      { label: 'Wait an hour', fn: () => { g.advanceTime(HOUR); this.refresh(true); g.ui.toast(`An hour goes by. It is ${fmtClock(S.t)}.`, 3000); } },
      { label: 'Get up', fn: () => null },
    ]);
  }

  // ------------------------------------------------------------------ arriving, and leaving
  welcome() {
    const S = this.S, N = NZ.naz(S), ring = NZ.ringBearer(S), first = !N.ninthSeen;
    N.ninthSeen = true;
    if (first) this.g.journal('You were received as a guest on the Ninth Floor of the Great Tomb of Nazarick, the Royal Suite where its household lives.', true);
    // whoever of the Pleiades has the watch at the station just now (data/ninth_folk.js: there always is one by day)
    const w = ['yuri', 'cz', 'solution', 'entoma'].map((id) => NF[id]).find((p) => this.lay[p.id]?.place === 'station');
    const who = w ? `${w.name}, on watch at the station, turns to look at you.${ring ? ' When she sees the ring on your hand she goes very still, and then bows lower than you have ever seen anyone bow.' : ' "A guest," she says. "Welcome."'}` : '';
    return `The Gate lets you out onto a floor of white marble in a hall of gold and dark wood, lit from above: the Ninth Floor, the Royal Suite, where the guild lived and its household lives still. To the south a long gallery runs away between doors under banners; the household goes up and down it, and nobody runs.\n\n${who}\n\n(You may go anywhere on this floor except up, and through the doors. Speak to anyone. The Gate over the gold ring takes you back when you want to go; the floor closes to guests at ten at night.)`;
  }
  afterword() {
    if (this.thrown) return this.v.say('Shown out', 'The Gate sets you down where you stood. A little later a message arrives from Carne Village in Lupusregina\'s round hand: "You did WHAT? Don\'t come asking to visit for a week. Honestly."');
    return this.v.say('Back', 'The Gate lets you out where you stood. For a while everything outside seems very loud, and not quite clean.');
  }
}
