// Cinematic moments in battle (#366). The owner: "impressive camera angles, dynamic, cinematic. It's got to be in
// clutch moments where it could be anything. Like I said, when a character is just gonna die, or when a character is
// gonna die, but they end up dodging, or they end up surviving, or they end up coming back... but not all the time
// because then fights would just take too long."
//
// The battle view (game/battleview.js) asks clutchOf about every act before it is drawn, with the events the act made
// (they are all known by then: the battle is played out first and shown after). A moment worth a shot gets one: the
// camera leaves its place over the field for a close one beside the fighters, black bars close in top and bottom,
// the names and bars over the heads give way, and the blow that decides it lands in slow motion. Then the camera goes
// back to where it was. The moments, most important first:
//   finale   the last of a side falls (the fight is won or lost with this blow)
//   fall     one of yours goes down (not a summoned thing)
//   boss     a boss, someone of the story, or anyone fighting for you, killed
//   revive   someone comes back (Raise Dead, Resurrection, a second life): the camera rises with them
//   survive  a blow leaves someone standing on a sliver of life (12% or less, from more than that)
//   dodge    someone on their last legs (25% or less) slips a blow meant for them
//   big      a great skill: tier 8 magic and above, super-tier, a race's own once-a-fight art, a World power, a
//            domain (Wonderland), a skill on a long wait: the camera circles its user as it gathers
//   kill     any other killing blow: on "Every kill" always; on "Clutch moments" only a one-blow kill from more than
//            half life, or a critical one, and not within a few seconds of the last shot
// Settings → Battle graphics → Cinematic camera: Clutch moments (the default), Every kill, or Off.
import { THREE } from '../render/renderer.js';
import { ABILITIES } from '../data/abilities.js';
import { MONSTERS } from '../data/monsters.js';

// [settings key, label, choices, default] (game.js DEFAULT_SETTINGS, ui.js Settings)
export const battleFxOptions = [
  ['battleCine', 'Cinematic camera', ['Clutch moments', 'Every kill', 'Off'], 'Clutch moments'],
  ['domainFx', 'Domains (Wonderland, Purgatory)', ['Full', 'Simple'], 'Full'],
  ['spellFx', 'Skill and spell effects', ['Spectacular', 'Simple'], 'Spectacular'],
  ['battleTalk', 'Characters speak in battle', ['Everyone', 'Not my own character', 'Off'], 'Everyone'],
];

// A great skill: worth a shot of its own as it is used.
export const bigSkill = (A) => !!A && A.kind !== 'passive' && !!(A.superTier || (A.tier ?? 0) >= 8 || A.worldPower || A.uq || A.wish || A.tk === 'wonder' || (A.cd ?? 0) >= 6 || (A.kit && A.uses === 1));

// Someone whose fall matters: a boss, someone of the story, or one of the people (not a summoned thing or a prop).
export function notable(u) {
  if (!u || u.prop || u.summoner) return false;
  const M = u.mid ? MONSTERS[u.mid] : null;
  return !!(u.boss || M?.unique || M?.tags?.includes('boss') || u.kind === 'char' || u.npcRec || u.side === 'ally');
}

const PRIO = { finale: 9, fall: 8, boss: 7, revive: 6, survive: 5, dodge: 4, big: 3, kill: 2 };
const HURTS = new Set(['damage', 'miss', 'deflect', 'infinity']);

// The moment an act makes, if any: { kind, focus (uid shown), from (uid acting), prio }. e: the act event; out: the
// events after it up to the next act; unit(uid): the battle's unit; o.mode: the setting; o.cool: true while a shot was
// too recent for an ordinary one.
export function clutchOf(e, out, unit, o = {}) {
  const mode = o.mode || 'Clutch moments';
  if (mode === 'Off' || !e || e.type !== 'act') return null;
  const before = e.snap || {}, A = ABILITIES[e.ability] || {};
  const after = (out.length ? out[out.length - 1].snap : null) || before;
  const found = [];
  for (const x of out) {
    if ((!HURTS.has(x.type) && x.type !== 'revive') || x.slide || x.hurl) continue;
    const v = unit(x.uid), b = before[x.uid];
    if (!v || v.prop || !b) continue;
    const max = b.maxHp || v.maxHp || 1;
    if (x.type === 'revive') { found.push({ kind: 'revive', focus: x.uid }); continue; }
    if (x.type === 'damage' && x.kill) {
      // the last of a side, or one of yours, or someone who matters
      const sideLeft = Object.entries(after).some(([id, s]) => s.alive && id !== x.uid && unit(id)?.side === v.side && !unit(id)?.prop && !unit(id)?.summoner);
      if (!sideLeft && (v.side === 'enemy' || v.side === 'ally')) found.push({ kind: 'finale', focus: x.uid });
      else if (v.side === 'ally' && !v.summoner) found.push({ kind: 'fall', focus: x.uid });
      else if (notable(v)) found.push({ kind: 'boss', focus: x.uid });
      else if (mode === 'Every kill' || x.crit || b.hp > max * 0.5) found.push({ kind: 'kill', focus: x.uid, plain: true });
      continue;
    }
    if (x.uid === e.uid) continue;
    const now = after[x.uid];
    if (x.type === 'damage' && now?.alive && now.hp > 0 && now.hp <= max * 0.12 && b.hp > max * 0.12) found.push({ kind: 'survive', focus: x.uid });
    else if ((x.type === 'miss' || x.type === 'deflect') && b.alive && b.hp <= max * 0.25 && unit(e.uid) && unit(e.uid).side !== v.side) found.push({ kind: 'dodge', focus: x.uid });
  }
  // an ordinary kill waits its turn after another shot; the moments that decide a fight do not
  const best = found.filter((f) => !(o.cool && f.kind === 'kill')).sort((a, b) => PRIO[b.kind] - PRIO[a.kind])[0];
  const big = bigSkill(A) && !!e.uid && !e.gather; // (a super-tier spell only begun: its moment is when it goes off)
  if (!best && !big) return null;
  const top = best || { kind: 'big', focus: e.uid };
  return { ...top, from: e.uid, prio: PRIO[top.kind], big, kill: out.some((x) => x.type === 'damage' && x.kill && x.uid === top.focus) };
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const COOL = 7; // seconds (real ones) between an ordinary killing blow's shot and the shot before it
const now = () => performance.now() / 1000;

// The director: one shot at a time, laid over the battle view's own camera.
export class BattleCine {
  constructor(view) { this.v = view; this.shot = null; this.last = -99; this.blend = 0; this.fov0 = null; this.bars = null; }
  mode() { return this.v.g.settings?.battleCine || 'Clutch moments'; }
  // Shots are timed on the battle's clock, stretched at the faster speeds so a moment is still seen at ×4 (half as
  // long as at ×1, not a quarter).
  sc() { return Math.sqrt(Math.max(1, this.v.speed || 1)); }
  on() { return this.mode() !== 'Off' && !this.v.skip; }
  attach(root) {
    this.bars = document.createElement('div'); this.bars.className = 'bt-cinebars';
    this.bars.innerHTML = '<i></i><i></i><div class="bt-cutin"><b></b><small></small></div>';
    root.appendChild(this.bars);
  }
  reset() { this.shot = null; this.blend = 0; this.last = -99; this.showBars(false); }
  showBars(on) { this.bars?.classList.toggle('on', !!on); document.body.classList.toggle('bt-cine', !!on); }
  cutIn(title, sub) {
    const c = this.bars?.querySelector('.bt-cutin'); if (!c) return;
    c.querySelector('b').textContent = title; c.querySelector('small').textContent = sub || '';
    c.classList.remove('go'); void c.offsetWidth; c.classList.add('go');
  }
  // Is there a moment in this act? (called by playAct, before anything of it is drawn)
  plan(e, out) {
    if (!this.on() || this.shot) return null;
    const v = this.v, c = clutchOf(e, out, (id) => v.unit(id), { mode: this.mode(), cool: now() - this.last < COOL });
    if (!c) return null;
    // a great skill: first the shot of it gathering, then (release) the moment it makes, if it makes one
    if (c.big && c.kind !== 'big' && this.begin({ kind: 'big', focus: e.uid, from: e.uid, prio: PRIO.big, ability: e.ability })) { this.shot.next = { ...c, ability: e.ability }; return c; }
    const ok = this.begin({ ...c, ability: e.ability });
    return ok ? c : null;
  }
  begin(c, hold = null) {
    const v = this.v, fm = v.models.get(c.focus), am = v.models.get(c.from) || fm;
    if (!fm) return false;
    const rig = this.rigFor(c.kind, am, fm);
    if (!rig) return false;
    this.shot = { ...c, rig, t0: v.clock, until: v.clock + (hold ?? 4.5) * this.sc(), landed: false };
    this.last = now();
    this.showBars(true);
    return true;
  }
  // A moment that only shows once it happens (someone comes back: the 'revive' event).
  moment(kind, uid, hold = 1.5) {
    if (!this.on() || this.shot) return false;
    return this.begin({ kind, focus: uid, from: uid, prio: PRIO[kind] }, hold);
  }
  // A shot of a scene (game/domain.js): eye and look as functions of its time 0..1 over dur; it stands until the next
  // one or cut(). hard: a straight cut to it, not a glide from where the camera was.
  scene(o, uid) {
    this.shot = { kind: 'scene', focus: uid, from: uid, rig: { eye: o.eye, look: o.look, fov: o.fov || 46 }, t0: this.v.clock, until: this.v.clock + 90, dur: o.dur || 1.5, landed: true };
    if (o.hard) this.blend = 1;
    this.showBars(true);
  }
  // (straight: the field again at once, no glide back; the way out of a domain, a world away from the shot)
  cut(straight) { if (this.shot?.kind === 'scene') { this.shot = null; this.showBars(false); this.last = now(); } if (straight) this.blend = 0; }
  // The blow lands (battleview onDamage / onMiss / onDeath): the slow part of the shot, then it holds a moment more.
  land(e) {
    const s = this.shot, v = this.v;
    if (!s || s.landed || e.uid !== s.focus) return;
    if (s.kind === 'big') return; // a great skill's shot ends as it is let go (release)
    s.landed = true;
    const deadly = s.kind === 'finale' || s.kind === 'fall' || s.kind === 'boss' || s.kind === 'kill';
    v.slowmo(s.kind === 'finale' ? 0.18 : 0.28, s.kind === 'finale' ? 1.3 : 0.8);
    s.until = v.clock + (s.kind === 'finale' ? 1.6 : deadly ? 1.1 : 1.0) * this.sc();
    if (s.kind === 'survive') v.callout(v.models.get(s.focus), 'Still standing', 'gold');
    if (s.kind === 'dodge') v.callout(v.models.get(s.focus), 'Close call', 'gold');
  }
  // A great skill is let go: the gathering shot gives way to the field, so its landing can be seen.
  release() {
    const s = this.shot;
    if (s?.kind !== 'big') return;
    this.shot = null;
    if (!(s.next && this.begin(s.next))) this.showBars(false);
  }
  async gather() {
    const s = this.shot;
    if (s?.kind !== 'big') return;
    const u = this.v.unit(s.from), A = ABILITIES[s.ability] || null;
    this.cutIn(A?.name || '', u?.name || '');
    // (the name stays up for a second and a quarter, whatever the speed: the gathering waits a good part of it)
    await this.v.wait(Math.max(0.9 * this.sc(), 0.75 * (this.v.speed || 1)));
  }
  // Where the camera stands and looks for a kind of shot: functions of the shot's time k (0..1 over its first second
  // and a half), so it moves. Each is tried on both sides and higher up, so it is not put inside a wall or a tree.
  rigFor(kind, am, fm) {
    const v = this.v, F = fm.position.clone(), A = am.position.clone(), hF = fm.userData.height || 1.8, hA = am.userData.height || 1.8;
    const big = Math.max(1, hF / 1.8);
    const dir = F.clone().sub(A).setY(0); let d = dir.length();
    if (d < 0.01) { const y = fm.rotation.y; dir.set(Math.sin(y), 0, Math.cos(y)); d = 0; } else dir.divideScalar(d);
    const side = new THREE.Vector3(dir.z, 0, -dir.x);
    const chest = (p, h) => p.clone().setY(p.y + h * 0.6);
    const tries = [];
    for (const s of [1, -1]) for (const up of [0, 1.4]) {
      let eye, look, fov = 46;
      if (kind === 'big' || kind === 'revive') {
        // circling the one it is about, low and rising (a revive) or level (a skill gathering)
        const r = (kind === 'big' ? 3.2 : 2.8) * big, base = Math.atan2(-dir.x, -dir.z) + s * 0.6;
        eye = (k) => { const a = base + s * k * (kind === 'big' ? 0.9 : 1.2); return _a.set(F.x + Math.sin(a) * r, F.y + (kind === 'revive' ? 0.4 + k * 1.8 : 1.3 * big) + up, F.z + Math.cos(a) * r).clone(); };
        look = () => chest(F, hF);
        fov = 44;
      } else if (kind === 'finale' || kind === 'fall') {
        // low, looking up at the one who falls, sweeping round them
        const r = 3.4 * big, base = Math.atan2(side.x * s, side.z * s);
        eye = (k) => { const a = base + s * k * 0.7; return _a.set(F.x + Math.sin(a) * r, F.y + 0.55 + up, F.z + Math.cos(a) * r).clone(); };
        look = () => chest(F, hF);
        fov = 42;
      } else if ((kind === 'kill' || kind === 'boss') && d > 0 && d <= 3.5) {
        // over the striker's shoulder, well to one side so both are seen, pushing in on the one struck
        const mid = chest(A, hA).lerp(chest(F, hF), 0.72);
        eye = (k) => A.clone().addScaledVector(dir, -2.2 - (1 - k) * 0.8).addScaledVector(side, (1.7 + (1 - k) * 0.3) * s * Math.max(1, hA / 1.8)).setY(A.y + hA * 1.05 + up);
        look = () => mid;
        fov = 50;
      } else {
        // beside the one it is about: a hit from afar, a blow survived, a blow slipped
        const r = 3 * big;
        eye = (k) => F.clone().addScaledVector(side, r * s).addScaledVector(dir, -1.1 + k * 0.5).setY(F.y + 1.1 * big + up);
        look = () => chest(F, hF);
        fov = 44;
      }
      tries.push({ eye, look, fov });
    }
    const w = v.domain?.on ? null : v.g.world, D = v.domain?.on ? v.domain : null;
    const clear = (p) => { if (D) return !D.solid(p) && !D.solid(_b.copy(p).setY(p.y - 0.4)); if (!w?.isSolid) return true; for (const dy of [0, -0.6]) if (w.isSolid(Math.floor(p.x), Math.floor(p.y + dy), Math.floor(p.z))) return false; return true; };
    const sight = (p, q) => { if (D) { for (let i = 1; i < 8; i++) if (D.solid(_b.lerpVectors(p, q, i / 8))) return false; return true; } if (!w?.isSolid) return true; for (let i = 1; i < 8; i++) { _b.lerpVectors(p, q, i / 8); if (w.isSolid(Math.floor(_b.x), Math.floor(_b.y), Math.floor(_b.z))) return false; } return true; };
    for (const t of tries) {
      const ok = [0, 0.5, 1].every((k) => clear(t.eye(k))) && sight(t.eye(0), t.look()) && sight(t.eye(1), t.look());
      if (ok) return t;
    }
    return null;
  }
  // Laid over the battle view's camera every frame (after it has placed its own).
  apply(cam, dt) {
    const v = this.v, s = this.shot;
    if (this.fov0 == null) this.fov0 = cam.fov;
    if (s && (v.clock > s.until || !v.b || v.skip)) { this.shot = null; this.showBars(false); }
    const live = this.shot;
    this.blend += ((live ? 1 : 0) - this.blend) * (1 - Math.exp(-dt * (live ? 7 : 5)));
    if (this.blend < 0.002 && !live) { if (cam.fov !== this.fov0) { cam.fov = this.fov0; cam.updateProjectionMatrix(); } this.blend = 0; return; }
    if (live) {
      const k = Math.min(1, (v.clock - live.t0) / ((live.dur || 1.5) * this.sc()));
      this.eye = live.rig.eye(k); this.look = live.rig.look(k); this.fov = live.rig.fov;
    }
    if (!this.eye) return;
    // from where the battle view put it to the shot, by how far in (or out) of the shot we are
    const b = this.blend * this.blend * (3 - 2 * this.blend);
    _a.copy(cam.position).lerp(this.eye, b);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const lookNow = cam.position.clone().addScaledVector(fwd, 8).lerp(this.look, b);
    cam.position.copy(_a);
    if (v.shakeA > 0) { const q = v.shakeA * 0.12; cam.position.x += (Math.random() - 0.5) * q; cam.position.y += (Math.random() - 0.5) * q; }
    cam.lookAt(lookNow);
    const f = this.fov0 + (this.fov - this.fov0) * b;
    if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  // The fight is over (battleview finish): a shot still running ends soon, so the outcome can be read.
  wrap() { if (this.shot) this.shot.until = Math.min(this.shot.until, this.v.clock + 1.2 * this.sc()); }
  end() { this.shot = null; this.blend = 0; this.eye = null; this.showBars(false); this.bars?.remove(); this.bars = null; }
}
