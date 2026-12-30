// The guardians' own rules (data/bosses.js BOSSES[mid].rule): one each, and no two alike. Mixed into Battle
// (rpg/combat.js) like rpg/racial.js. A rule is a set of hooks, each called with the boss it belongs to first:
//   init(B)                 when the battle starts
//   turn(B)                 at the start of the boss's own turn (not when it is stunned, asleep or frozen: stunned(B))
//   any(B, u) / end(B, u)   at the start / end of anyone else's turn (end: the boss's own too)
//   dmg(B, t, n, dtype, src, o) -> n    any blow about to land on anyone (n: after resistances, before shields)
//   save(B, t, src) -> true  t would die: the rule keeps it standing
//   kill(B, t, src)          anyone has died
//   use(B, u, id, ab)       anyone has used a skill (not a quick one)
//   push(B, src, t) -> true  something tried to shove t (bosses never move for a shove otherwise)
//   marks(B) -> cells        cells to draw on the ground ({x, z, type}: bmark = danger, wmarks = safe, seed, peak)
// The game before the fight (game/guardtalk.js) leaves its outcome in battle.bq.mods. All of it is this game's own.
import { BOSSES } from '../data/bosses.js';
import { ITEMS } from '../data/items.js';
import { STATUS_NAMES } from '../data/abilities.js';
import { NEW_RULES } from './newrules.js';
import { GUN_RULES } from './gunrules.js';
import { SHIELD_RULES } from './shieldrules.js';

// (the unit factories come in as this.mkMonster / this.mkChar: rpg/combat.js mixes them in, so there is no import loop)
const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const WIND = { '1,0': 'west', '-1,0': 'east', '0,1': 'north', '0,-1': 'south' }; // where the wind blows FROM, by the way it pushes
const frac = (u) => u.hp / Math.max(1, u.maxHp);
const pct = (u, f) => Math.max(1, Math.round(u.maxHp * f));

export const BossRules = {
  // ---------------------------------------------------------------- setup and hooks (called from combat.js)
  bqSetup(o) {
    const bosses = this.units.filter((u) => u.alive && u.side === 'enemy' && u.mid && BOSSES[u.mid] && R[BOSSES[u.mid].rule]);
    if (!bosses.length) { this.bq = null; return; }
    // (plain data only: a co-op battle is sent to the other players as JSON, game/coopbattle.js; the bosses are found
    // again by their own .rule each time, bqBosses)
    this.bq = { mods: JSON.parse(JSON.stringify(o.bossMods || {})) };
    const M = this.bq.mods, lead = this.bqLeader();
    for (const B of bosses) { B.rule = BOSSES[B.mid].rule; B.bqd = { turns: 0 }; }
    // what the game before the fight left (game/guardtalk.js)
    for (const B of bosses) {
      if (M.bossHp) B.hp = Math.max(1, Math.round(B.maxHp * M.bossHp));
      for (const [id, turns, value] of M.bossStatus || []) this.bqForce(B, id, turns, value, B);
      for (const a of M.dropAbilities || []) B.abilities = B.abilities.filter((x) => x !== a);
    }
    for (const u of this.units) if (u.alive && u.side === 'enemy' && !u.prop) for (const [id, turns, value] of M.foeStatus || []) this.bqForce(u, id, turns, value, u);
    for (const u of this.bqParty()) {
      if (M.partyHp) u.hp = Math.max(1, Math.min(u.hp, Math.round(u.maxHp * M.partyHp)));
      for (const [id, turns, value] of M.partyStatus || []) this.bqForce(u, id, turns, value, bosses[0]);
    }
    if (lead) {
      if (M.leaderHp) lead.hp = Math.max(1, Math.round(lead.hp * M.leaderHp));
      for (const [id, turns, value] of M.leaderStatus || []) this.bqForce(lead, id, turns, value, bosses[0]);
    }
    for (const B of bosses) {
      const D = BOSSES[B.mid];
      this.emit({ type: 'phase', uid: B.uid, title: B.name, sub: D.title, text: `${B.name}, ${D.title.replace(/^./, (c) => c.toLowerCase())}.` });
      this.bqSay(B, D.lines.start);
      this.emit({ type: 'text', text: D.tell });
      R[B.rule].init?.call(this, B);
    }
    this.bqSync();
  },
  // the view redraws the ground on a 'ground' event: send one whenever the guardians' marks have changed
  bqSync() {
    const k = this.bqMarks().map((c) => c.type + c.x + ',' + c.z).join(' ');
    if (k !== this.bq.marked) { this.bq.marked = k; this.emit({ type: 'ground' }); }
  },
  bqStartTurn(u) {
    if (!this.bq) return;
    for (const B of this.bqBosses()) if (B !== u && B.alive && R[B.rule].any) R[B.rule].any.call(this, B, u);
    if (!u.rule || !u.alive || this.state !== 'active') return;
    u.bqd.turns++;
    if (this.disabled(u)) R[u.rule].stunned?.call(this, u);
    else R[u.rule].turn?.call(this, u);
    if (this.state === 'active') this.bqSync();
  },
  bqEndTurn(u, forced) {
    if (!this.bq) return;
    for (const B of this.bqBosses()) if (R[B.rule].end && (B.alive || B === u)) R[B.rule].end.call(this, B, u, forced);
    this.bqSync();
  },
  bqDamage(t, n, dtype, src, o) {
    if (!this.bq || o.bq) return n;
    for (const B of this.bqBosses()) {
      const r = R[B.rule];
      if (r.dmg && B.alive) n = r.dmg.call(this, B, t, n, dtype, src, o);
      if (n <= 0) return 0;
    }
    return Math.round(n);
  },
  bqUse(u, id, ab) {
    for (const B of this.bqBosses()) if (B.alive && R[B.rule].use) R[B.rule].use.call(this, B, u, id, ab);
  },
  bqHurt(t) {
    if (!this.bq || !t.rule || !t.alive) return;
    const D = BOSSES[t.mid];
    for (const [at, k] of [[0.5, 'half'], [0.2, 'low']]) if (frac(t) <= at && !t.bqd['said_' + k] && t.hp > 0) { t.bqd['said_' + k] = 1; this.bqSay(t, D.lines[k]); }
    R[t.rule].hurt?.call(this, t);
  },
  bqSave(t, src, o) {
    if (!this.bq) return false;
    for (const B of this.bqBosses()) if (R[B.rule].save?.call(this, B, t, src, o)) return true;
    return false;
  },
  bqKill(t, src) {
    if (!this.bq) return;
    if (t.rule) this.bqSay(t, BOSSES[t.mid].lines.death);
    for (const B of this.bqBosses()) R[B.rule].kill?.call(this, B, t, src);
    this.bqSync();
  },
  bqPush(src, t) {
    if (!this.bq) return false;
    for (const B of this.bqBosses()) if (B.alive && R[B.rule].push?.call(this, B, src, t)) return true;
    return false;
  },
  // what to draw on the ground (game/battleview.js syncGround)
  bqMarks() {
    if (!this.bq) return [];
    const out = [];
    for (const B of this.bqBosses()) if (B.alive && R[B.rule].marks) for (const c of R[B.rule].marks.call(this, B) || []) if (this.inside(c.x, c.z)) out.push(c);
    return out;
  },

  // ---------------------------------------------------------------- helpers
  bqBosses() { return this.units.filter((u) => u.rule && R[u.rule]); },
  bqSay(u, line) { if (line) this.emit({ type: 'say', uid: u.uid, text: `${u.name}: "${line}"`, line }); },
  bqLeader() { return this.units.find((u) => u.alive && u.side === 'ally' && u.isPlayer) || this.units.find((u) => u.alive && u.side === 'ally' && u.controlled) || this.bqParty()[0] || null; },
  bqParty() { return this.units.filter((u) => u.alive && u.side === 'ally' && !u.prop); },
  bqFoes(B) { return this.units.filter((u) => u.alive && this.hostile(B, u) && !u.prop && !u.stowed); },
  // a status laid by a rule: no roll, but a unit immune to that kind of thing is still immune
  bqForce(t, id, turns, value, src) {
    if (!t?.alive) return false;
    if (t.immune?.includes(id) && t !== src) { this.emit({ type: 'immune', uid: t.uid, text: `${t.name} is immune to ${STATUS_NAMES[id]?.toLowerCase() || id}.` }); return false; }
    if (this.tkTurned(src, t, id, turns, value)) return false; // (Trap Trick, in her Wonderland)
    if (t !== src && this.genHad(t, id)) return this.genShrug(t, id);
    this.genHas(t, id);
    const ex = this.stat(t, id), fresh = this.isOpen(t);
    if (ex) { ex.turns = Math.max(ex.turns, turns); if (value != null) ex.value = value; ex.src = src?.uid; if (fresh) ex.fresh = true; }
    else t.statuses.push({ id, turns, value, src: src?.uid, fresh, bq: 1 });
    this.emit({ type: 'status', uid: t.uid, status: id, text: `${t.name}: ${STATUS_NAMES[id] || id}.` });
    return true;
  },
  // the free cell nearest (x, z), ties broken at random; null if there is none within r
  bqCell(x, z, r = 4, ok = null) {
    let best = [], bd = 1e9;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const cx = x + dx, cz = z + dz;
      if (!this.free(cx, cz) || this.grid.water[this.idx(cx, cz)] || (ok && !ok(cx, cz))) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dz));
      if (d < bd) { bd = d; best = [[cx, cz]]; } else if (d === bd) best.push([cx, cz]);
    }
    return best.length ? this.rng.pick(best) : null;
  },
  bqSpawn(B, mid, at, o = {}) {
    const c = at && this.bqCell(at[0], at[1], o.r ?? 4, o.ok);
    if (!c) return null;
    this.bq.seq = (this.bq.seq || 0) + 1; // a name every game playing this fight gives it alike (a co-op battle)
    const u = this.mkMonster(mid, o.side || B.side, { uid: `${mid}_q${this.bq.seq}`, lvl: o.lvl ?? 85, summoner: o.side && o.side !== B.side ? null : B.uid, summonTurns: o.side && o.side !== B.side ? 0 : 80, ...(o.name ? { name: o.name } : {}) });
    if (o.prop || u.tags.includes('prop')) { u.prop = true; u.immune = [...new Set([...u.immune, 'fear', 'charm', 'sleep', 'stun', 'root', 'slow', 'blind', 'silence', 'taunt', 'mark'])]; }
    if (o.aiTarget) u.aiTarget = true;
    u.x = c[0]; u.z = c[1]; u.ct = o.ct ?? 30;
    u.fx = Math.sign(B.x - u.x) || 0; u.fz = Math.sign(B.z - u.z) || 1;
    this.add(u);
    this.emit({ type: 'summon', uid: u.uid, unit: u, text: o.text || `${u.name} appears.` });
    return u;
  },
  bqMove(u, x, z, text) { if (u.x === x && u.z === z) return; u.x = x; u.z = z; this.emit({ type: 'teleport', uid: u.uid, x, z, ...(text ? { text } : {}) }); },
  // one step along (dx, dz) if the cell is free and not a climb (the wind, a shove off a peak)
  bqStep(u, dx, dz) {
    const nx = u.x + dx, nz = u.z + dz;
    if (!this.free(nx, nz, u) || (this.grid.water[this.idx(nx, nz)] && !u.flying) || (this.h(nx, nz) - this.h(u.x, u.z) > 1 && !u.flying)) return false;
    this.emit({ type: 'push', uid: u.uid, path: [[u.x, u.z], [nx, nz]] });
    u.x = nx; u.z = nz;
    const g = this.groundAt(nx, nz);
    if (g && (g.type === 'fire' || g.type === 'brambles')) this.hazard(u, g, true);
    return true;
  },
  bqMelee(B, src, o) { return !!src && !o.spell && !o.env && !o.dot && cheb(src.x, src.z, B.x, B.z) <= 1; },
  // what a rule's dmg hook left to happen once the blow has landed (a thread's pull, a riposte from the bench...)
  bqFlush() { const p = this.bqPending; if (!p?.length) return; this.bqPending = null; for (const f of p) f(); },
  // (grown: a share of a blow already dealt, which a long fight has grown once: combat.js RAMP)
  bqHit(t, n, dtype, src, text, grown) { return t?.alive ? this.damage(t, Math.max(1, Math.round(n)), dtype, src, { env: true, bq: true, text, grown }) : 0; },
  bqProps(B, mid) { return this.units.filter((u) => u.alive && u.mid === mid && u.summoner === B.uid); },

  // ---------------------------------------------------------------- for Auto (rpg/battleai.js): what the rules mean
  // What u's blow at t is worth (HP), its expected damage e given: nothing where a rule swallows it (a parry, a star
  // overhead, a guardian playing dead), less where it costs, more where it is the way through (the crown, the tail,
  // the bell it chimed), below nothing where it does harm (a bell struck out of turn, a duel broken).
  bqAiBlow(u, t, ab, id, e) {
    if (!this.bq) return e;
    for (const B of this.bqBosses()) { const r = R[B.rule]; if (B.alive && r.aiBlow && this.hostile(u, B)) e = r.aiBlow.call(this, B, u, t, ab, e, id); }
    return e;
  },
  // What ending a move on (x, z) costs u (HP) before the guardian's next turn: where a star will fall, outside the eye
  // of the storm, beside a keg; below nothing where it does good (a seed to tread on, the peak to stand on).
  bqAiCell(u, x, z) {
    if (!this.bq) return 0;
    let h = 0;
    for (const B of this.bqBosses()) { const r = R[B.rule]; if (B.alive && r.aiCell && this.hostile(u, B)) h += r.aiCell.call(this, B, u, x, z); }
    return h;
  },
  bqAiMelee(u, B, ab) { return ab.kind !== 'spell' && !ab.aoe && cheb(u.x, u.z, B.x, B.z) <= 1; },
  bqAiNear(u, x, z, r) { return this.units.filter((v) => v.alive && !v.prop && v.side === u.side && cheb(v.x, v.z, x, z) <= r); },
};

// ------------------------------------------------------------------ the rules
const R = {};

// The Thread-Cutter: a thread on one of you shares what it takes; the threaded one striking it snaps the thread.
R.fate_thread = {
  init(B) { if (this.bq.mods.knotted) { const L = this.bqLeader(); if (L) R.fate_thread.tie.call(this, B, L); } },
  tie(B, v) {
    B.bqd.thread = v.uid;
    this.bqForce(v, 'thread', 99, 0, B);
    this.emit({ type: 'callout', uid: v.uid, label: 'Threaded', text: `${B.name} ties a grey thread to ${v.name}. What hurts the Cutter now pulls on ${v.name} too.` });
  },
  threaded(B) { const v = B.bqd.thread && this.units.find((u) => u.uid === B.bqd.thread); return v?.alive && this.has(v, 'thread') ? v : null; },
  turn(B) {
    if (R.fate_thread.threaded.call(this, B)) return;
    if (B.bqd.turns % 2 === 1 || !B.bqd.tied) { const p = this.bqParty(); if (p.length) { B.bqd.tied = 1; R.fate_thread.tie.call(this, B, this.rng.pick(p)); this.bqSay(B, 'There. Now we are tied.'); } }
  },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || o.dot) return n;
    const v = R.fate_thread.threaded.call(this, B);
    if (!v) return n;
    if (src === v) {
      this.unstat(v, 'thread'); B.bqd.thread = null;
      this.bqForce(B, 'stun', 1, 0, v);
      this.emit({ type: 'callout', uid: B.uid, label: 'Thread snapped', text: `${v.name} strikes the Cutter themselves, and the thread snaps. ${B.name} reels.` });
      this.bqSay(B, 'You cut your own thread? ...Remarkable.');
      return n;
    }
    B.bqd.pull = (B.bqd.pull || 0) + 1;
    this.bqPending = [...(this.bqPending || []), () => this.bqHit(v, n * 0.35, 'true', B, `The thread pulls: ${v.name} feels it too.`, true)];
    return n;
  },
  aiBlow(B, u, t, ab, e) {
    if (t !== B) return e;
    const v = R.fate_thread.threaded.call(this, B);
    return !v ? e : v === u ? e * 1.3 + 15 : e * 0.65; // the threaded one snaps it; anyone else pulls on them
  },
};

// The Noon Sentinel: dawn, noon (harder blows, a blinding flare), dusk, night (it dozes, and takes more).
const HOURS = ['Dawn', 'Noon', 'Dusk', 'Night'];
R.sundial = {
  init(B) { B.bqd.hour = this.bq.mods.startHour ?? 0; },
  turn(B) {
    this.unstat(B, 'dozing');
    const h = B.bqd.hour % 4;
    B.bqd.hour = h + 1;
    this.emit({ type: 'phase', uid: B.uid, title: HOURS[h], sub: B.name, text: `${B.name} calls the hour: ${HOURS[h].toUpperCase()}.` });
    if (h === 1) {
      this.bqForce(B, 'atk_up', 1, 0.4, B);
      const hit = [];
      for (const v of this.bqFoes(B)) {
        if (cheb(v.x, v.z, B.x, B.z) > 3) continue;
        const behind = (v.x - B.x) * (B.fx || 0) + (v.z - B.z) * (B.fz || 0) < 0;
        if (!behind && this.bqForce(v, 'blind', 2, 0, B)) hit.push(v.name);
      }
      this.emit({ type: 'react', react: 'flare', uid: B.uid, text: hit.length ? `Evernoon flares: ${hit.join(', ')} ${hit.length === 1 ? 'is' : 'are'} blinded. (Only those behind it are spared.)` : 'Evernoon flares, and finds nobody in front of it.' });
      this.bqSay(B, 'NOON.');
    }
    if (h === 3) {
      this.bqForce(B, 'dozing', 2, 0, B);
      this.bqSay(B, 'Night... watch... resting... eyes...');
      this.skipTurn = true;
    }
  },
  dmg(B, t, n) { return t === B && this.has(B, 'dozing') ? n * 1.5 : n; },
  aiBlow(B, u, t, ab, e) { return t === B && this.has(B, 'dozing') ? e * 1.5 : e; },
};

// The Sky-Cleaver: High Guard parries and answers blows struck up close; Sky Guard cuts arrows, shot and spells out
// of the air, and a blade up close lands harder.
R.stances = {
  init(B) { R.stances.set.call(this, B, 'high'); },
  set(B, g) {
    B.bqd.guard = g;
    this.unstat(B, 'high_guard'); this.unstat(B, 'sky_guard');
    B.statuses.push({ id: g === 'high' ? 'high_guard' : 'sky_guard', turns: 99, bq: 1 });
    this.emit({ type: 'callout', uid: B.uid, label: g === 'high' ? 'High Guard' : 'Sky Guard', text: g === 'high' ? `${B.name} raises its blade high: it will parry anything struck at arm's length.` : `${B.name} lays its blade flat: arrows, shot and spells will be cut out of the air.` });
  },
  turn(B) { R.stances.set.call(this, B, B.bqd.guard === 'high' ? 'sky' : 'high'); },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || !src || o.env || o.dot) return n;
    const melee = this.bqMelee(B, src, o);
    if (B.bqd.guard === 'high' && melee) {
      this.emit({ type: 'block', uid: B.uid, text: `${B.name} parries.` });
      this.bqHit(src, ((B.s.dmg[0] + B.s.dmg[1]) / 2) * 0.6, B.s.dtype, B, `${B.name} cuts back at ${src.name}.`);
      return 0;
    }
    if (B.bqd.guard === 'sky' && !melee) { this.emit({ type: 'deflect', uid: B.uid, text: `${B.name} cuts it out of the air.` }); return 0; }
    if (B.bqd.guard === 'sky' && melee) return n * 1.3;
    return n;
  },
  aiBlow(B, u, t, ab, e) {
    if (t !== B) return e;
    const melee = this.bqAiMelee(u, B, ab);
    if (B.bqd.guard === 'high' && melee) return -((B.s.dmg[0] + B.s.dmg[1]) / 2) * 0.6 - 5; // parried, and cut back at
    if (B.bqd.guard === 'sky') return melee ? e * 1.3 : 0;
    return e;
  },
};

// The Sundered King: the Cinder Crown will not let him fall. Break it and he kneels.
R.burning_crown = {
  init(B) {
    B.undying = 0; B.abilities = B.abilities.filter((a) => a !== 'undying'); // the crown is what will not let him fall now: once it breaks, he can
    const c = this.bqSpawn(B, 'cinder_crown', [B.x, B.z], { lvl: 90, r: 2, ct: 50, text: 'The Cinder Crown lifts off the king\'s head and hangs burning in the air.' });
    B.bqd.crown = c?.uid;
  },
  crown(B) { const c = this.units.find((u) => u.uid === B.bqd.crown); return c?.alive ? c : null; },
  save(B, t) {
    if (t !== B || !R.burning_crown.crown.call(this, B)) return false;
    t.hp = 1;
    if (!B.bqd.dragged) { B.bqd.dragged = 1; this.heal(B, pct(B, 0.25), null); this.bqSay(B, 'NOT YET. (the crown)'); this.emit({ type: 'text', text: `The Cinder Crown drags the king back to his feet. He cannot fall while it burns.` }); }
    else this.emit({ type: 'text', text: `The king should be dead. The crown will not let him.` });
    return true;
  },
  kill(B, t) {
    if (t === B) { R.burning_crown.reward.call(this, B); return; }
    if (t.uid !== B.bqd.crown || !B.alive) return;
    B.bqd.kneel = 1;
    this.bqForce(B, 'kneeling', 99, 0, B);
    this.emit({ type: 'phase', uid: B.uid, title: 'The crown breaks', sub: B.name, text: `The Cinder Crown breaks. ${B.name} lets his sword fall and goes down on one knee.` });
    this.bqSay(B, 'Thank you. Now, please. Quickly.');
  },
  turn(B) { if (B.bqd.kneel) { this.emit({ type: 'text', uid: B.uid, text: `${B.name} kneels with his head bowed, and does not lift his sword.` }); this.skipTurn = true; } },
  dmg(B, t, n) { return t === B && B.bqd.kneel ? n * 2 : n; },
  reward(B) {
    if (B.bqd.paid || !B.bqd.kneel) return;
    B.bqd.paid = 1;
    if (this.bq.mods.promised) {
      this.coinLoot += 20000;
      this.itemLoot.push(['gemstone', 4]);
      this.emit({ type: 'text', text: 'You kept your promise. Under the throne, where the crack began, the king kept a little of his kingdom: 20,000 in old gold and four stones.' });
    }
  },
  aiBlow(B, u, t, ab, e) {
    if (t === B) return B.bqd.kneel ? e * 2 : R.burning_crown.crown.call(this, B) ? e * 0.3 : e; // he cannot fall while it burns
    return t.uid === B.bqd.crown ? e * 1.6 + 10 : e;
  },
};

// The Moon-Hunter: hunts the most hurt of you, from hiding every other turn, harder as the moon climbs; the prey
// that bites back staggers it.
R.the_hunt = {
  init(B) { if (this.bq.mods.smelled) { this.bqForce(B, 'hidden', 2, 0, B); } },
  turn(B) {
    B.bqd.moon = Math.min(6, (B.bqd.moon || 0) + 1);
    const prey = this.bqFoes(B).filter((v) => v.side === 'ally').sort((a, b) => frac(a) - frac(b))[0];
    const old = B.bqd.prey && this.units.find((u) => u.uid === B.bqd.prey);
    if (prey && prey !== old) {
      if (old) this.unstat(old, 'prey');
      B.bqd.prey = prey.uid; B.bqd.bit = 0;
      this.bqForce(prey, 'prey', 99, 0, B);
      this.emit({ type: 'callout', uid: prey.uid, label: 'Hunted', text: `${B.name} has the scent of ${prey.name}.` });
    }
    if (prey) { this.unstat(B, 'taunt'); B.statuses.push({ id: 'taunt', turns: 2, src: prey.uid, bq: 1 }); }
    if (B.bqd.turns % 2 === 0) { this.bqForce(B, 'hidden', 2, 0, B); this.emit({ type: 'text', uid: B.uid, text: `${B.name} sinks into the long grass and is gone.` }); }
  },
  dmg(B, t, n, dtype, src, o) {
    if (src === B && t.side !== B.side) return n * (1 + 0.06 * (B.bqd.moon || 0));
    if (t === B && src && !o.dot && src.uid === B.bqd.prey && !B.bqd.bit) {
      B.bqd.bit = 1;
      this.unstat(src, 'prey'); B.bqd.prey = null;
      this.bqForce(B, 'stun', 1, 0, src);
      this.emit({ type: 'callout', uid: B.uid, label: 'Prey bites back', text: `${src.name} turns on the hunter! ${B.name} staggers back and loses the scent.` });
    }
    return n;
  },
  aiBlow(B, u, t, ab, e) { return t === B && u.uid === B.bqd.prey && !B.bqd.bit ? e + 15 : e; },
};

// The Horned Exarch: his horn calls the warband; every warrior lost makes him angrier; a last stand when hurt badly.
R.warband = {
  init(B) {
    B.bqd.called = 0; B.bqd.rage = 0;
    if (this.bq.mods.lostHorns) for (let i = 0; i < 2; i++) if (this.bqSpawn(B, 'bafolk_warrior', [B.x, B.z], { r: 4, text: 'A warrior of the hill-tribes steps up beside him, laughing at you.' })) B.bqd.called++;
  },
  turn(B) {
    if (this.bq.mods.alone || B.bqd.turns % 3 !== 0 || B.bqd.called >= 4) return;
    this.bqSay(B, 'HORNS! To me, my brothers!');
    for (let i = 0; i < 2 && B.bqd.called < 4; i++) if (this.bqSpawn(B, 'bafolk_warrior', [B.x, B.z], { r: 5, text: 'A warrior of the hill-tribes comes running to the horn.' })) B.bqd.called++;
  },
  kill(B, t) {
    if (!B.alive || t === B || t.side !== B.side || t.prop) return;
    B.bqd.rage = Math.min(0.48, (B.bqd.rage || 0) + 0.08);
    this.emit({ type: 'callout', uid: B.uid, label: 'Rage', text: `${B.name} roars for his fallen warrior. (+${Math.round(B.bqd.rage * 100)}% damage)` });
  },
  dmg(B, t, n, dtype, src) { return src === B && t.side !== B.side ? n * (1 + (B.bqd.rage || 0)) : n; },
  hurt(B) {
    if (B.bqd.last || frac(B) > 0.4) return;
    B.bqd.last = 1;
    this.bqForce(B, 'atk_up', 99, 0.3, B); this.bqForce(B, 'haste', 99, 0, B); B.statuses.push({ id: 'def_down', turns: 99, value: 0.3, bq: 1 });
    this.emit({ type: 'phase', uid: B.uid, title: 'Last Stand', sub: B.name, text: `${B.name} tears off his cloak: faster and stronger, and open to every blow.` });
  },
};

// The Red Harvester: reaps the weak, grows on every life it takes, and its scarecrows feed it.
R.reaping = {
  init(B) {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; this.bqSpawn(B, 'scarecrow', [B.x + Math.round(Math.cos(a) * 3), B.z + Math.round(Math.sin(a) * 3)], { r: 2, aiTarget: true, text: 'A red scarecrow stands in the field.' }); }
    if (this.bq.mods.fed) { this.bqForce(B, 'slow', 3, 0, B); this.emit({ type: 'text', uid: B.uid, text: `${B.name} is full of your tithe, and slow with it.` }); }
  },
  turn(B) {
    const crows = this.bqProps(B, 'scarecrow');
    if (crows.length && B.hp < B.maxHp) { this.heal(B, pct(B, 0.04 * crows.length), null); this.emit({ type: 'text', uid: B.uid, text: `The scarecrows drink from the field and feed ${B.name}.` }); }
    const weak = this.bqFoes(B).filter((v) => v.side === 'ally' && frac(v) < 0.35).sort((a, b) => frac(a) - frac(b))[0];
    if (weak) {
      B.bqd.reap = weak.uid;
      this.unstat(B, 'taunt'); B.statuses.push({ id: 'taunt', turns: 1, src: weak.uid, bq: 1 });
      this.emit({ type: 'callout', uid: weak.uid, label: 'Ripe', text: `${B.name} looks at ${weak.name} the way a farmer looks at wheat.` });
      this.bqSay(B, 'That one\'s ripe.');
    }
  },
  dmg(B, t, n, dtype, src) {
    if (src === B && t.uid === B.bqd.reap) { B.bqd.reap = null; this.emit({ type: 'callout', uid: t.uid, label: 'Reaped', text: `${B.name} reaps.` }); return n * 2 * (this.bq.mods.fed ? 0.75 : 1); }
    if (src === B && t.side !== B.side) return n * (1 + 0.1 * (B.bqd.grown || 0));
    return n;
  },
  kill(B, t, src) {
    if (src !== B || !B.alive || t.side === B.side) return;
    B.bqd.grown = (B.bqd.grown || 0) + 1;
    this.heal(B, pct(B, 0.2), null);
    this.emit({ type: 'callout', uid: B.uid, label: 'Harvest', text: `${B.name} gathers in ${t.name} and grows stronger. (+${B.bqd.grown * 10}% damage)` });
    this.bqSay(B, 'Good harvest!');
  },
  aiBlow(B, u, t, ab, e) { return t.mid === 'scarecrow' && t.summoner === B.uid ? e * 1.4 + 5 : e; },
};

// The Bell-Warden: three bells; strike the one it chimed and it cracks, a wrong one and the bell peals at you.
const BELLS = ['The Deep Bell', 'The Middle Bell', 'The High Bell'];
R.three_bells = {
  init(B) {
    B.bqd.bells = [];
    // round it, and not among you when the fight begins
    const clear = (x, z) => this.bqParty().every((v) => cheb(v.x, v.z, x, z) >= 4);
    BELLS.forEach((name, i) => { const a = (i / 3) * Math.PI * 2 + 0.5; const b = this.bqSpawn(B, 'relic_bell', [B.x + Math.round(Math.cos(a) * 3), B.z + Math.round(Math.sin(a) * 3)], { r: 3, ok: clear, name, text: `${name} stands on the field.` }) || this.bqSpawn(B, 'relic_bell', [B.x, B.z], { r: 4, name, text: `${name} stands on the field.` }); if (b) B.bqd.bells.push(b.uid); });
    if (this.bq.mods.bellWin) { B.statuses.push({ id: 'def_down', turns: 3, value: 0.3, bq: 1 }); this.emit({ type: 'text', uid: B.uid, text: `${B.name} bows to you, as it promised. Its bronze is still ringing from your answer. (Defence down, 3 turns)` }); }
  },
  turn(B) {
    if (B.bqd.turns % 2 !== 1) return;
    const bells = B.bqd.bells.map((id) => this.units.find((u) => u.uid === id)).filter((u) => u?.alive);
    if (!bells.length) return;
    for (const b of bells) { this.unstat(b, 'chiming'); b.aiTarget = false; }
    const c = this.rng.pick(bells);
    B.bqd.chime = c.uid; c.aiTarget = true;
    c.statuses.push({ id: 'chiming', turns: 99, bq: 1 });
    this.emit({ type: 'callout', uid: c.uid, label: 'Chimes', text: `${B.name} strikes ${c.name}: DONG. That is the one to answer.` });
  },
  dmg(B, t, n, dtype, src) {
    if (t.mid !== 'relic_bell' || t.summoner !== B.uid) return n;
    if (t.uid === B.bqd.chime && B.alive) {
      B.bqd.chime = null; this.unstat(t, 'chiming'); t.aiTarget = false;
      this.bqForce(B, 'stun', 1, 0, src || B); B.statuses.push({ id: 'def_down', turns: 2, value: 0.3, bq: 1 });
      this.emit({ type: 'callout', uid: B.uid, label: 'Cracked', text: `${t.name} answers true. ${B.name} shudders, and a crack runs through its bronze. (Stunned; defence down for 2 turns)` });
      this.bqSay(B, 'D-DONG. THE ORDER... IS... KEPT.');
      return 0;
    }
    if (t.bqPeal === this.turnKey) return 0; // one peal for a blow, however many cuts it strikes
    t.bqPeal = this.turnKey;
    this.emit({ type: 'react', react: 'peal', uid: t.uid, text: `${t.name} peals out of turn!` });
    for (const v of this.units) if (v.alive && !v.prop && v !== B && cheb(v.x, v.z, t.x, t.z) <= 2) this.bqHit(v, v.maxHp * 0.08, 'sonic', B, `The peal deafens ${v.name}.`);
    return 0;
  },
  marks(B) { const c = B.bqd.chime && this.units.find((u) => u.uid === B.bqd.chime && u.alive); return c ? [{ x: c.x, z: c.z, type: 'wmark' }] : []; },
  aiBlow(B, u, t, ab, e) {
    if (t.mid !== 'relic_bell' || t.summoner !== B.uid) return e;
    if (t.uid === B.bqd.chime) return 25 + this.dps(B) * 1.5; // it reels, and its bronze cracks
    return -this.bqAiNear(u, t.x, t.z, 2).reduce((s, v) => s + v.maxHp * 0.08, 0) - 5; // the bell peals at your own
  },
};

// The Root-Giant: never moves; its roots spread and heal it; fire runs down them into it.
R.spreading_roots = {
  init(B) {
    if (this.bq.mods.gentle) { for (const a of ['earthquake', 'rootquake']) B.cds[a] = Math.max(B.cds[a] || 0, 4); this.emit({ type: 'text', uid: B.uid, text: `${B.name} is in no hurry to shake the ground under someone who woke it kindly.` }); }
    R.spreading_roots.grow.call(this, B, 4);
  },
  grow(B, n) {
    const have = [...this.ground.values()].filter((g) => g.type === 'brambles' && g.src === B.uid);
    const from = have.length ? have.map((g) => [g.x, g.z]) : [[B.x, B.z]];
    const want = [];
    for (const [x, z] of from) for (const [dx, dz] of [...DIRS, [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const cx = x + dx, cz = z + dz;
      if (!this.inside(cx, cz) || this.grid.blocked[this.idx(cx, cz)] || this.ground.has(cx + ',' + cz) || (cx === B.x && cz === B.z) || cheb(cx, cz, B.x, B.z) > 4) continue;
      want.push([cx, cz]);
    }
    n = Math.min(n, 18 - have.length); // a thicket, with ways through it
    const cells = n > 0 ? this.rng.shuffle([...new Map(want.map((c) => [c.join(','), c])).values()]).slice(0, n) : [];
    if (cells.length) { this.addGround(cells, 'brambles', 99, B); this.emit({ type: 'text', uid: B.uid, text: `Thorny roots push up through the ground round ${B.name}.` }); }
  },
  turn(B) {
    B.moved = true; // rooted where it stands
    R.spreading_roots.grow.call(this, B, 5);
    const near = [...this.ground.values()].filter((g) => cheb(g.x, g.z, B.x, B.z) <= 2);
    if (near.some((g) => g.type === 'brambles' && cheb(g.x, g.z, B.x, B.z) <= 1) && B.hp < B.maxHp) { this.heal(B, pct(B, 0.05), null); this.emit({ type: 'text', uid: B.uid, text: `${B.name} drinks through its roots.` }); }
    const burning = near.filter((g) => g.type === 'fire').length;
    if (burning) this.bqHit(B, B.maxHp * 0.03 * burning, 'fire', null, `Fire runs down ${burning} of its roots into ${B.name}.`);
    // it cannot walk to you, so its roots fetch you: the nearest out of its reach is dragged two steps closer
    const far = this.bqFoes(B).filter((v) => cheb(v.x, v.z, B.x, B.z) > 1 && cheb(v.x, v.z, B.x, B.z) <= 7 && !v.flying).sort((a, b) => cheb(a.x, a.z, B.x, B.z) - cheb(b.x, b.z, B.x, B.z))[0];
    if (far && B.alive) {
      this.emit({ type: 'callout', uid: far.uid, label: 'Dragged', text: `A root bursts out of the ground, wraps round ${far.name}'s ankle and drags them toward ${B.name}.` });
      this.bqHit(far, far.maxHp * 0.05, 'pierce', B);
      for (let i = 0; i < 2 && far.alive && cheb(far.x, far.z, B.x, B.z) > 1; i++) {
        const dx = Math.sign(B.x - far.x), dz = Math.sign(B.z - far.z);
        if (!this.bqStep(far, dx, dz) && !(dx && this.bqStep(far, dx, 0)) && !(dz && this.bqStep(far, 0, dz))) break;
      }
    }
  },
  dmg(B, t, n, dtype, src) {
    if (t === B && dtype === 'fire') for (const g of [...this.ground.values()]) if (g.type === 'brambles' && cheb(g.x, g.z, B.x, B.z) <= 1) this.ignite(g.x, g.z, src);
    return n;
  },
  aiBlow(B, u, t, ab, e) { return t === B && ab.dtype === 'fire' ? e + 10 : e; },
};

// The Star-Lancer: climbs out of reach, marks where it will fall, falls there, and stands stunned where it landed.
R.skyfall = {
  turn(B) {
    if (B.bqd.cells) {
      const cells = B.bqd.cells; B.bqd.cells = null;
      this.unstat(B, 'aloft');
      const [cx, cz] = cells[4] || cells[0];
      const land = this.bqCell(cx, cz, 3) || [B.x, B.z];
      this.bqMove(B, land[0], land[1], `${B.name} falls out of the sky like a star!`);
      const struck = this.units.filter((v) => v.alive && !v.prop && this.hostile(B, v) && cells.some(([x, z]) => v.x === x && v.z === z));
      for (const v of struck) this.bqHit(v, v.maxHp * 0.32, 'holy', B, `The star crashes down on ${v.name}!`);
      if (!struck.length) this.emit({ type: 'text', text: 'The star crashes down on empty ground.' });
      B.statuses.push({ id: 'grounded', turns: 2, bq: 1 }); this.bqForce(B, 'root', 1, 0, B);
      this.bqSay(B, struck.length ? 'Fall before me.' : 'Where... where did you go?');
      this.skipTurn = true;
      return;
    }
    this.unstat(B, 'grounded');
    if (B.bqd.turns % 3 !== 0) return;
    // the 3x3 that holds the most of them
    let best = null, bn = -1;
    for (const v of this.bqFoes(B)) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = v.x + dx, z = v.z + dz;
      const n = this.bqFoes(B).filter((w) => Math.abs(w.x - x) <= 1 && Math.abs(w.z - z) <= 1).length;
      if (n > bn) { bn = n; best = [x, z]; }
    }
    if (!best) return;
    B.bqd.cells = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) B.bqd.cells.push([best[0] + dx, best[1] + dz]);
    B.statuses.push({ id: 'aloft', turns: 99, bq: 1 });
    this.emit({ type: 'phase', uid: B.uid, title: 'Skyfall', sub: B.name, text: `${B.name} climbs into the sky, out of reach. A ring of starlight marks where it means to come down.` });
    this.bqSay(B, 'Look up.');
    this.skipTurn = true;
  },
  dmg(B, t, n) {
    if (t !== B) return n;
    if (this.has(B, 'aloft')) { this.emit({ type: 'immune', uid: B.uid, text: `${B.name} is far overhead, out of reach.` }); return 0; }
    return this.has(B, 'grounded') ? n * 1.3 : n;
  },
  marks(B) { return (B.bqd.cells || []).map(([x, z]) => ({ x, z, type: 'bmark' })); },
  aiBlow(B, u, t, ab, e) { return t !== B ? e : this.has(B, 'aloft') ? 0 : this.has(B, 'grounded') ? e * 1.3 : e; },
  aiCell(B, u, x, z) { return (B.bqd.cells || []).some(([cx, cz]) => cx === x && cz === z) ? u.maxHp * 0.32 : 0; },
};

// The Horizon Watch: its beacons call the fog's knights every third turn, until they are put out.
R.signal_fires = {
  init(B) {
    if (this.bq.mods.noArmy) { this.emit({ type: 'text', uid: B.uid, text: `${B.name} does not light the beacons. "Nobody is coming," it says. "You told me so."` }); return; }
    for (const side of [-1, 1]) this.bqSpawn(B, 'signal_beacon', [B.x + side * 4, B.z - 2 * Math.sign(B.fz || -1)], { r: 3, aiTarget: true, text: 'A signal beacon blazes up.' });
    if (this.bq.mods.alarm) { B.bqd.called = 0; for (const f of this.bqProps(B, 'signal_beacon')) if (this.bqSpawn(B, 'fog_knight', [f.x, f.z], { r: 3, text: 'The beacons were lit before you drew: a knight of the fog is already here.' })) B.bqd.called++; }
  },
  turn(B) {
    if (B.bqd.turns % 3 !== 0) return;
    const fires = this.bqProps(B, 'signal_beacon');
    if (!fires.length) return;
    B.bqd.called = B.bqd.called || 0;
    for (const f of fires) if (B.bqd.called < 4 && this.bqSpawn(B, 'fog_knight', [f.x, f.z], { r: 3, text: `A beacon roars up, and a knight of the fog marches out of the mist to answer it.` })) B.bqd.called++;
    this.bqSay(B, 'The beacons are lit! They are coming!');
  },
  kill(B, t) {
    if (t.mid !== 'signal_beacon' || t.summoner !== B.uid || !B.alive || this.bqProps(B, 'signal_beacon').length) return;
    B.statuses.push({ id: 'def_down', turns: 99, value: 0.2, bq: 1 });
    this.emit({ type: 'phase', uid: B.uid, title: 'The beacons are out', sub: B.name, text: `The last beacon dies. ${B.name} stands very still.` });
    this.bqSay(B, 'No one is coming. No one ever was.');
  },
  dmg(B, t, n, dtype) { return t.mid === 'signal_beacon' && (dtype === 'cold' || dtype === 'water') ? n * 2 : n; },
  aiBlow(B, u, t, ab, e) { return t.mid === 'signal_beacon' && t.summoner === B.uid ? e * 1.5 + 8 : e; },
};

// The Hundred Winds: the wind turns every turn it takes, pushes everyone a step, and favours what is shot with it.
R.shifting_wind = {
  init(B) {
    const p = this.bqParty();
    if (this.bq.mods.windBack && p.length) { const dx = B.x - p[0].x, dz = B.z - p[0].z; B.bqd.wind = Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1]; B.bqd.lent = 3; this.emit({ type: 'text', text: 'The wind is at your backs: the Hundred Winds keeps its word, for a while.' }); }
    else B.bqd.wind = this.rng.pick(DIRS);
  },
  turn(B) {
    if (B.bqd.lent > 0) B.bqd.lent--;
    else { const [dx, dz] = B.bqd.wind; B.bqd.wind = this.rng.pick(DIRS.filter(([x, z]) => !(x === dx && z === dz))); }
    const [dx, dz] = B.bqd.wind;
    this.emit({ type: 'phase', uid: B.uid, title: `Wind from the ${WIND[dx + ',' + dz]}`, sub: B.name, text: `The wind turns: it blows from the ${WIND[dx + ',' + dz]}, and everyone is pushed a step before it.` });
    const movers = this.units.filter((v) => v.alive && v !== B && !v.prop && !v.flying && !v.boss).sort((a, b) => (b.x - a.x) * dx + (b.z - a.z) * dz);
    for (const v of movers) this.bqStep(v, dx, dz);
  },
  dmg(B, t, n, dtype, src, o) {
    if (!src || o.env || o.dot || cheb(src.x, src.z, t.x, t.z) <= 1) return n;
    if (src === B) return n * 1.25;
    const [dx, dz] = B.bqd.wind || [0, 0], along = Math.sign((t.x - src.x) * dx + (t.z - src.z) * dz);
    return along > 0 ? n * 1.25 : along < 0 ? n * 0.75 : n;
  },
  aiBlow(B, u, t, ab, e) {
    if (cheb(u.x, u.z, t.x, t.z) <= 1) return e;
    const [dx, dz] = B.bqd.wind || [0, 0], along = Math.sign((t.x - u.x) * dx + (t.z - u.z) * dz);
    return along > 0 ? e * 1.25 : along < 0 ? e * 0.75 : e;
  },
};

// The Last Star-Watcher: marks the ground under one of you, looses there on its next turn, then moves away.
R.farstar_aim = {
  turn(B) {
    const A = B.bqd.aim;
    if (A) {
      B.bqd.aim = null;
      const on = this.unitAt(A.x, A.z);
      if (on && on.alive && this.hostile(B, on) && !on.prop) {
        this.emit({ type: 'callout', uid: on.uid, label: 'Farstar', text: on.uid === A.uid ? `${B.name} looses. The shot falls like a star on ${on.name}.` : `${B.name} looses at the mark, and ${on.name} is standing on it.` });
        this.bqHit(on, on.maxHp * 0.55, 'pierce', B);
      } else { this.emit({ type: 'text', text: `${B.name} looses at the mark. Nobody is standing on it any more, and the shot buries itself in the ground.` }); this.bqSay(B, 'Good. You listened.'); }
      if (!this.bq.mods.stargazed) {
        let far = null, fd = -1;
        for (let z = 0; z < this.grid.h; z++) for (let x = 0; x < this.grid.w; x++) {
          if (!this.free(x, z) || this.grid.water[this.idx(x, z)]) continue;
          const d = Math.min(...this.bqFoes(B).map((v) => cheb(x, z, v.x, v.z)), 99);
          if (d > fd) { fd = d; far = [x, z]; }
        }
        if (far) this.bqMove(B, far[0], far[1], `${B.name} slips away to the far edge of the field.`);
      }
      this.skipTurn = true;
      return;
    }
    const t = this.bqFoes(B).filter((v) => v.side === 'ally').sort((a, b) => b.lvl - a.lvl || b.maxHp - a.maxHp)[0];
    if (!t) return;
    B.bqd.aim = { uid: t.uid, x: t.x, z: t.z };
    this.emit({ type: 'callout', uid: t.uid, label: 'Marked by a star', text: `${B.name} takes aim at ${t.name}, and a mark of starlight lights the ground under them.` });
    this.bqSay(B, 'Hold still. Please.');
  },
  marks(B) { return B.bqd.aim ? [{ x: B.bqd.aim.x, z: B.bqd.aim.z, type: 'bmark' }] : []; },
  aiCell(B, u, x, z) { const A = B.bqd.aim; return A && A.x === x && A.z === z ? u.maxHp * 0.55 : 0; },
};

// The Aeon-Keeper: a storm that rises every turn and strikes everyone outside the moving eye, until it overflows.
R.rising_storm = {
  init(B) { B.bqd.storm = 1; R.rising_storm.eye.call(this, B); },
  eye(B) {
    const p = this.bqParty(), ref = p.length ? this.rng.pick(p) : B;
    const c = this.bqCell(ref.x + this.rng.int(-4, 4), ref.z + this.rng.int(-4, 4), 4, (x, z) => x > 0 && z > 0 && x < this.grid.w - 1 && z < this.grid.h - 1) || [ref.x, ref.z];
    B.bqd.eye = c;
  },
  inEye(B, v) { const [x, z] = B.bqd.eye; return Math.abs(v.x - x) <= 1 && Math.abs(v.z - z) <= 1; },
  turn(B) {
    const s = B.bqd.storm;
    const out = this.bqFoes(B).filter((v) => !R.rising_storm.inEye.call(this, B, v));
    if (s >= 7) {
      this.emit({ type: 'phase', uid: B.uid, title: 'The well overflows', sub: B.name, text: 'The Aeonwell overflows. Everyone outside the eye of the storm is swept under.' });
      for (const v of out) this.bqHit(v, v.maxHp * 0.3, 'water', B, `${v.name} is dragged under.`);
      B.bqd.storm = 1;
    } else {
      this.emit({ type: 'phase', uid: B.uid, title: `Storm ${s}`, sub: B.name, text: `The storm turns: ${s}. Everyone outside its eye is lashed by rain and lightning.` });
      for (const v of out) this.bqHit(v, v.maxHp * 0.02 * s, 'lightning', B);
      if (this.has(B, 'silence')) this.emit({ type: 'text', uid: B.uid, text: `${B.name} is silenced: it cannot call the storm higher.` });
      else B.bqd.storm = s + 1;
    }
    R.rising_storm.eye.call(this, B);
    this.emit({ type: 'text', text: 'The eye of the storm moves.' });
  },
  marks(B) { const [x, z] = B.bqd.eye || [-9, -9], out = []; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) out.push({ x: x + dx, z: z + dz, type: 'wmarks' }); return out; },
  aiCell(B, u, x, z) {
    const [ex, ez] = B.bqd.eye || [-9, -9];
    if (Math.abs(x - ex) <= 1 && Math.abs(z - ez) <= 1) return 0;
    const s = B.bqd.storm || 1;
    return u.maxHp * (s >= 7 ? 0.3 : 0.02 * s);
  },
};

// The Last Scribe: writes one of your names, and finishes the Word on its next turn unless it is hurt, stunned or
// silenced enough to spoil it. Each ward left turns part of every blow.
R.word_of_ending = {
  init(B) { B.bqd.wards = Math.max(0, 3 - (this.bq.mods.riddles || 0)); this.emit({ type: 'text', uid: B.uid, text: B.bqd.wards ? `${B.name} has ${B.bqd.wards} ward${B.bqd.wards > 1 ? 's' : ''} left.` : `Your answers have unwritten all of ${B.name}'s wards.` }); },
  stunned(B) { if (B.bqd.writing) { R.word_of_ending.spoil.call(this, B); } },
  spoil(B) { const v = this.units.find((u) => u.uid === B.bqd.writing); if (v) this.unstat(v, 'named'); B.bqd.writing = null; this.emit({ type: 'callout', uid: B.uid, label: 'Word spoiled', text: `${B.name}'s pen slips. The name smears into nothing.` }); this.bqSay(B, 'Blast. Now I shall have to start again.'); },
  turn(B) {
    if (B.bqd.writing) {
      if (this.has(B, 'silence') || (B.bqd.taken || 0) >= B.maxHp * 0.12) { R.word_of_ending.spoil.call(this, B); return; }
      const v = this.units.find((u) => u.uid === B.bqd.writing);
      B.bqd.writing = null;
      if (v?.alive) {
        this.unstat(v, 'named');
        this.emit({ type: 'phase', uid: B.uid, title: 'The Word of Ending', sub: v.name, text: `${B.name} writes the last letter. ${v.name}'s name and the Word of Ending stand side by side.` });
        this.bqHit(v, v.maxHp * 0.6, 'true', B);
        this.bqSay(B, 'Full stop.');
      }
      this.skipTurn = true;
      return;
    }
    if (B.bqd.turns % 3 !== 0) return;
    const v = this.bqFoes(B).filter((u) => u.side === 'ally').sort((a, b) => b.hp - a.hp)[0];
    if (!v) return;
    B.bqd.writing = v.uid; B.bqd.taken = 0;
    this.bqForce(v, 'named', 99, 0, B);
    this.emit({ type: 'callout', uid: v.uid, label: 'Being written', text: `${B.name} begins to write ${v.name}'s name beside the Word of Ending. Hurt it badly, stun it or silence it before its next turn.` });
  },
  dmg(B, t, n) {
    if (t !== B) return n;
    const m = n * (1 - 0.15 * (B.bqd.wards || 0));
    if (B.bqd.writing) B.bqd.taken = (B.bqd.taken || 0) + m;
    return m;
  },
  aiBlow(B, u, t, ab, e) { return t === B ? e * (1 - 0.15 * (B.bqd.wards || 0)) * (B.bqd.writing ? 1.6 : 1) : e; },
};

// The Hundred-Handed: blind; the still are hidden from it; five blows landed and it strikes everyone beside it.
R.blind_master = {
  init(B) { if (this.bq.mods.still) for (const v of this.bqParty()) this.bqForce(v, 'hidden', 2, 0, B); },
  end(B, u) { if (u.side !== B.side) u.bqLoud = !!(u.moved || u.acted || u.oppActs); },
  turn(B) {
    const quiet = [];
    for (const v of this.bqFoes(B)) if (v.bqLoud === false && !this.has(v, 'hidden')) { v.statuses.push({ id: 'hidden', turns: 1, src: B.uid, bq: 1 }); quiet.push(v.name); }
    if (quiet.length) this.emit({ type: 'text', uid: B.uid, text: `${quiet.join(', ')} ${quiet.length === 1 ? 'keeps' : 'keep'} still: ${B.name} cannot hear them.` });
    if ((B.bqd.hands || 0) >= 5) {
      B.bqd.hands = 0;
      const near = this.bqFoes(B).filter((v) => cheb(v.x, v.z, B.x, B.z) <= 1);
      this.emit({ type: 'phase', uid: B.uid, title: 'Hundred Hands', sub: B.name, text: near.length ? `${B.name}'s hands become a blur.` : `${B.name}'s hands become a blur, and strike only air.` });
      for (const v of near) for (let i = 0; i < 5 && v.alive; i++) this.bqHit(v, v.maxHp * 0.04, 'blunt', B);
    }
  },
  dmg(B, t, n, dtype, src) { if (src === B && t.side !== B.side) { B.bqd.hands = Math.min(5, (B.bqd.hands || 0) + 1); if (B.bqd.hands === 5) this.emit({ type: 'callout', uid: B.uid, label: 'Five hands', text: `${B.name} has its Hundred Hands ready. Stay away from it.` }); } return n; },
  aiCell(B, u, x, z) { return (B.bqd.hands || 0) >= 4 && cheb(x, z, B.x, B.z) <= 1 ? u.maxHp * 0.2 : 0; },
};

// The Heaven-Shaker: king of the hill. On its peak it shrugs off blows and heals; knocked off, it walks back.
R.king_of_the_hill = {
  init(B) { B.bqd.peak = [B.x, B.z]; B.statuses.push({ id: 'summit', turns: 99, bq: 1 }); },
  on(B, v) { return v.x === B.bqd.peak[0] && v.z === B.bqd.peak[1]; },
  any(B, u) {
    if (u.side !== B.side && R.king_of_the_hill.on.call(this, B, u) && !this.has(u, 'summit')) { u.statuses.push({ id: 'summit', turns: 99, bq: 1 }); this.emit({ type: 'callout', uid: u.uid, label: 'King of the hill', text: `${u.name} stands on the peak! (+20% damage while there)` }); }
    if (u.side !== B.side && !R.king_of_the_hill.on.call(this, B, u)) this.unstat(u, 'summit');
  },
  turn(B) {
    const [px, pz] = B.bqd.peak;
    if (R.king_of_the_hill.on.call(this, B, B)) { B.moved = true; if (B.hp < B.maxHp) this.heal(B, pct(B, 0.03), null); return; } // it holds its peak: no stepping off it to chase you
    this.unstat(B, 'summit');
    const holder = this.unitAt(px, pz);
    if (holder && holder !== B) { this.unstat(B, 'taunt'); B.statuses.push({ id: 'taunt', turns: 1, src: holder.uid, bq: 1 }); this.bqSay(B, 'HO! Get off my mountain!'); return; }
    if (this.reachable(B).get(px + ',' + pz)) { this.move(B, px, pz); B.statuses.push({ id: 'summit', turns: 99, bq: 1 }); this.emit({ type: 'text', uid: B.uid, text: `${B.name} climbs back onto its peak.` }); }
  },
  knock(B, src) {
    const dx = Math.sign(B.x - (src?.x ?? B.x)) || 1, dz = Math.sign(B.z - (src?.z ?? B.z));
    if (!this.bqStep(B, dx, dz) && !this.bqStep(B, dz || 1, dx) && !this.bqStep(B, -(dz || 1), -dx)) return false;
    this.unstat(B, 'summit');
    this.emit({ type: 'callout', uid: B.uid, label: 'Off the peak', text: `${B.name} is knocked off its peak!` });
    this.bqSay(B, 'HO HO! Good shove!');
    return true;
  },
  push(B, src, t) { if (t !== B) return false; if (R.king_of_the_hill.on.call(this, B, B)) R.king_of_the_hill.knock.call(this, B, src); else this.emit({ type: 'text', text: `${B.name} does not budge.` }); return true; },
  dmg(B, t, n, dtype, src, o) {
    if (src && src !== B && this.has(src, 'summit') && t === B) n *= 1.2;
    if (t !== B) return n;
    if (R.king_of_the_hill.on.call(this, B, B)) {
      n *= 0.6;
      if (n >= B.maxHp * 0.07 && !o.dot) this.bqPending = [...(this.bqPending || []), () => B.alive && R.king_of_the_hill.on.call(this, B, B) && R.king_of_the_hill.knock.call(this, B, src)];
    }
    return n;
  },
  marks(B) { return [{ x: B.bqd.peak[0], z: B.bqd.peak[1], type: 'peak' }]; },
  aiBlow(B, u, t, ab, e) { return t === B && R.king_of_the_hill.on.call(this, B, B) ? e * 0.6 + (e * 0.6 >= B.maxHp * 0.07 ? 12 : 0) : e; },
  aiCell(B, u, x, z) { return x === B.bqd.peak[0] && z === B.bqd.peak[1] ? -u.maxHp * 0.03 : 0; },
};

// The Unreturning: a duel with the one you chose; anyone else's blow breaks it, and its retainers rise.
R.honour_duel = {
  init(B) {
    const p = this.bqParty();
    const d = p.find((u) => u.uid === this.bq.mods.duelist) || this.bqLeader();
    if (!d) return;
    R.honour_duel.face.call(this, B, d);
    this.emit({ type: 'text', uid: B.uid, text: `${B.name} faces ${d.name}, and only ${d.name}. The duel holds while no one else lays a blow on it.` });
  },
  face(B, d) { B.bqd.duel = d.uid; this.unstat(B, 'taunt'); B.statuses.push({ id: 'taunt', turns: 99, src: d.uid, bq: 1 }); },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || B.bqd.broken || !src || src.side === B.side || src.uid === B.bqd.duel || o.dot) return n;
    B.bqd.broken = 1;
    this.unstat(B, 'taunt');
    this.emit({ type: 'phase', uid: B.uid, title: 'Dishonour', sub: B.name, text: `${src.name} has struck into the duel. ${B.name}'s retainers climb out of the ground.` });
    this.bqSay(B, 'Dishonour.');
    for (let i = 0; i < 2; i++) this.bqSpawn(B, 'skeleton_warrior', [B.x, B.z], { r: 3, name: 'Retainer', text: 'A dead retainer climbs out of the ground.' });
    this.bqForce(B, 'atk_up', 99, 0.25, B);
    return n;
  },
  kill(B, t) {
    if (t.uid === B.bqd.duel && B.alive && !B.bqd.broken) { const next = this.bqLeader(); if (next) { R.honour_duel.face.call(this, B, next); this.bqSay(B, 'Next.'); } }
    if (t === B && !B.bqd.broken) {
      const d = this.units.find((u) => u.uid === B.bqd.duel);
      this.coinLoot += 15000; this.itemLoot.push(['gemstone', 4]);
      this.emit({ type: 'text', text: `The duel was kept. Before it falls apart, ${B.name} bows to ${d?.name || 'its opponent'}, and leaves them what it carried in life: 15,000 in old coin and four stones.` });
    }
  },
  aiBlow(B, u, t, ab, e) { return t === B && !B.bqd.broken && u.uid !== B.bqd.duel ? -(20 + this.dps(B) * 2) : e; }, // its retainers rise
};

// The Powder-Ghost: kegs that blow (it too), and a volley every third turn that it must then reload after.
R.powder_kegs = {
  init(B) {
    const p = this.bqParty(), mx = p.length ? Math.round((B.x + p[0].x) / 2) : B.x, mz = p.length ? Math.round((B.z + p[0].z) / 2) : B.z;
    for (let i = 0; i < 4; i++) this.bqSpawn(B, 'powder_keg', [i < 2 ? B.x + this.rng.int(-2, 2) : mx + this.rng.int(-2, 2), i < 2 ? B.z + this.rng.int(-2, 2) : mz + this.rng.int(-2, 2)], { r: 3, text: 'A keg of black powder sits in the mud.' });
  },
  turn(B) {
    if (B.bqd.reload > 0) { B.bqd.reload--; this.emit({ type: 'callout', uid: B.uid, label: 'Reloading', text: `${B.name} is reloading. Now is the time.` }); this.bqSay(B, 'Reloading! Cover me! ...Nobody covers me.'); this.skipTurn = true; return; }
    if (B.bqd.turns % 3 !== 0) return;
    const t = this.bqFoes(B).filter((v) => v.side === 'ally').sort((a, b) => cheb(a.x, a.z, B.x, B.z) - cheb(b.x, b.z, B.x, B.z))[0];
    if (!t) return;
    this.bqSay(B, 'FIRE!');
    this.emit({ type: 'phase', uid: B.uid, title: 'Volley', sub: B.name, text: `${B.name} looses a full volley at ${t.name}.` });
    this.bqHit(t, t.maxHp * 0.3, 'pierce', B);
    for (const v of this.bqFoes(B)) if (v !== t && cheb(v.x, v.z, t.x, t.z) <= 1) this.bqHit(v, v.maxHp * 0.12, 'pierce', B, `Shot sprays ${v.name}.`);
    B.bqd.reload = 1;
    this.skipTurn = true;
  },
  dmg(B, t, n) {
    if (t.mid !== 'powder_keg' || t.summoner !== B.uid || t.blown) return n;
    R.powder_kegs.blow.call(this, B, t);
    return 0;
  },
  blow(B, k) {
    k.blown = true; k.alive = false;
    this.emit({ type: 'death', uid: k.uid, text: 'The powder keg goes up with a roar!' });
    this.emit({ type: 'react', react: 'blast', uid: k.uid });
    // burning powder on the keg's cell and the four beside it (no one's fire: it burns either side), and any brambles go up
    this.addGround([[k.x, k.z], ...DIRS.map(([dx, dz]) => [k.x + dx, k.z + dz])], 'fire', 2, { uid: null, side: null, lvl: 85 });
    this.ignite(k.x, k.z, null);
    for (const v of this.units) {
      if (!v.alive || v === k || cheb(v.x, v.z, k.x, k.z) > 1) continue;
      if (v.mid === 'powder_keg' && v.summoner === B.uid) { R.powder_kegs.blow.call(this, B, v); continue; }
      if (v.prop) continue;
      this.bqHit(v, v.maxHp * (v === B ? 0.08 : 0.15), 'fire', null, `The blast catches ${v.name}.`);
    }
  },
  aiCell(B, u, x, z) { return this.bqProps(B, 'powder_keg').some((k) => cheb(k.x, k.z, x, z) <= 1) ? u.maxHp * 0.06 : 0; },
};

// The Last Magistrate: court in session every third turn (strike it then and pay half back), and a guilty verdict
// on whoever hurt its side most.
R.court_in_session = {
  init(B) {
    B.bqd.dealt = {};
    if (this.bq.mods.contempt) { B.statuses.push({ id: 'session', turns: 99, bq: 1 }); this.emit({ type: 'text', uid: B.uid, text: `Court is in session from the first: strike ${B.name} now and you pay for it.` }); }
  },
  turn(B) {
    this.unstat(B, 'session');
    const top = Object.entries(B.bqd.dealt).sort((a, b) => b[1] - a[1])[0];
    B.bqd.dealt = {};
    const g = !this.bq.mods.acquitted && top && this.units.find((u) => u.uid === top[0] && u.alive);
    if (g) {
      this.bqForce(g, 'mark', 2, 0, B);
      this.unstat(B, 'taunt'); B.statuses.push({ id: 'taunt', turns: 1, src: g.uid, bq: 1 });
      this.emit({ type: 'callout', uid: g.uid, label: 'Guilty', text: `${B.name} points its gavel at ${g.name}: "GUILTY of excessive violence against the court!"` });
    }
    if (B.bqd.turns % 3 === 0 && !this.bq.mods.guilty) {
      B.statuses.push({ id: 'session', turns: 99, bq: 1 });
      this.emit({ type: 'phase', uid: B.uid, title: 'Court is in session', sub: B.name, text: `${B.name} bangs the gavel. Court is in session until its next turn: strike it now and you are in contempt.` });
      this.bqSay(B, 'ORDER! Court is in session!');
    }
  },
  dmg(B, t, n, dtype, src, o) {
    if (src && t.side === B.side && src.side !== B.side) B.bqd.dealt[src.uid] = (B.bqd.dealt[src.uid] || 0) + n;
    if (t === B && src && src.side !== B.side && this.has(B, 'session') && !o.dot) this.bqPending = [...(this.bqPending || []), () => this.bqHit(src, n * 0.5, 'true', B, `${src.name} is in contempt of court, and pays for it.`, true)];
    return n;
  },
  aiBlow(B, u, t, ab, e) { return t === B && this.has(B, 'session') ? e * 0.5 : e; },
};

// Snickerglass: decoys and shuffles, a prank every turn, pockets picked, and one fake death.
R.pranks = {
  init(B) {
    const M = this.bq.mods;
    B.bqd.stolen = [];
    if (M.shell === 'lost') R.pranks.steal.call(this, B, 'Before you have even drawn, it has had a hand in your pack.');
    if (M.shell === 'caught') { this.bqForce(B, 'stun', 1, 0, B); B.statuses.push({ id: 'def_down', turns: 3, value: 0.3, bq: 1 }); this.emit({ type: 'text', uid: B.uid, text: `${B.name} is still sulking about being caught out. (Stunned; defence down for 3 turns)` }); }
    if (M.shell === 'won') { B.statuses.push({ id: 'atk_down', turns: 3, value: 0.2, bq: 1 }); this.emit({ type: 'text', uid: B.uid, text: `${B.name} is pouting about the cup game. (Attack down, 3 turns)` }); }
    R.pranks.split.call(this, B);
  },
  split(B) {
    const made = [];
    for (let i = 0; i < 2; i++) {
      const d = this.bqSpawn(B, B.mid, [B.x, B.z], { lvl: B.lvl, r: 3, name: B.name, prop: true, aiTarget: true, text: `${B.name} splits in two with a giggle!` });
      if (!d) continue;
      d.decoy = B.uid; d.maxHp = B.maxHp; d.hp = B.hp; d.lookSeed = B.lookSeed || B.uid; d.boss = true; d.abilities = [];
      made.push(d);
    }
    if (made.length) { this.bqSay(B, 'Which one\'s me? Which one\'s ME?'); R.pranks.shuffle.call(this, B); }
  },
  decoys(B) { return this.units.filter((u) => u.alive && u.decoy === B.uid); },
  shuffle(B) {
    const all = [B, ...R.pranks.decoys.call(this, B)];
    if (all.length < 2) return;
    const spots = this.rng.shuffle(all.map((u) => [u.x, u.z]));
    for (const u of all) { u.x = -50 - all.indexOf(u); u.z = -50; } // off the grid while they trade places
    all.forEach((u, i) => { u.x = spots[i][0]; u.z = spots[i][1]; this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z }); });
    this.emit({ type: 'text', text: `In a puff of glitter, the ${all.length} of them trade places.` });
  },
  steal(B, why) {
    const inv = (this.invs && this.coop && this.invs[this.coop.owner]) || this.inv; // (a co-op fight: the bag of the one whose fight it is)
    const pool = inv.filter((s) => s.n > 0 && ITEMS[s.id]?.use?.battle);
    if (!pool.length) { this.emit({ type: 'text', uid: B.uid, text: `${B.name} rummages in your pack and finds nothing worth stealing. It looks genuinely hurt.` }); return; }
    const s = this.rng.pick(pool);
    s.n--; if (s.n <= 0) inv.splice(inv.indexOf(s), 1);
    B.bqd.stolen.push(s.id);
    this.emit({ type: 'callout', uid: B.uid, label: 'Pickpocket', text: `${why ? why + ' ' : ''}${B.name} has your ${ITEMS[s.id].name}. It waves it at you.` });
  },
  turn(B) {
    if (B.bqd.faking) {
      B.bqd.faking = false; this.unstat(B, 'playdead');
      B.hp = Math.max(B.hp, pct(B, 0.2));
      this.emit({ type: 'revive', uid: B.uid, src: B.uid, x: B.x, z: B.z, amount: B.hp, label: 'Ta-da!', text: `${B.name} springs back up. "TA-DAAA! Got you!"` });
      R.pranks.split.call(this, B);
      return;
    }
    const foes = this.bqFoes(B).filter((v) => v.side === 'ally');
    if (!foes.length) return;
    const pick = this.rng.int(0, 4);
    if (pick === 0 && foes.length > 1) {
      const [a, b] = this.rng.shuffle([...foes]).slice(0, 2), ax = a.x, az = a.z;
      this.bqMove(a, b.x, b.z); this.bqMove(b, ax, az);
      this.emit({ type: 'callout', uid: B.uid, label: 'Prank', text: `${B.name} snaps its fingers and ${a.name} and ${b.name} swap places. "Whoops!"` });
    } else if (pick === 1) R.pranks.steal.call(this, B);
    else if (pick === 2) {
      const v = this.rng.pick(foes), cells = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (this.inside(v.x + dx, v.z + dz) && !this.grid.blocked[this.idx(v.x + dx, v.z + dz)] && !this.ground.has(`${v.x + dx},${v.z + dz}`)) cells.push([v.x + dx, v.z + dz]);
      this.addGround(cells, 'smoke', 2, B);
      this.emit({ type: 'callout', uid: v.uid, label: 'Prank', text: `${B.name} lobs a stink-cloud at ${v.name}. Nobody can see a thing in there.` });
    } else if (pick === 3) {
      const v = this.rng.pick(foes);
      this.bqForce(v, 'mark', 3, 0, B);
      this.emit({ type: 'callout', uid: v.uid, label: 'Kick me', text: `${v.name} has a sign stuck on their back that says KICK ME. (Marked: everyone hits them harder for 3 turns)` });
    } else {
      const v = foes.sort((a, b) => cheb(a.x, a.z, B.x, B.z) - cheb(b.x, b.z, B.x, B.z))[0];
      if (this.bqForce(v, 'stun', 1, 0, B)) this.emit({ type: 'callout', uid: v.uid, label: 'Tickled', text: `${B.name} tickles ${v.name}, who collapses laughing and loses a turn.` });
    }
  },
  end(B, u) { if (u === B && B.alive && !B.bqd.faking) R.pranks.shuffle.call(this, B); },
  dmg(B, t, n, dtype, src) {
    if (t === B && B.bqd.faking) return 0;
    if (t.decoy !== B.uid) return n;
    t.alive = false; t.hp = 0;
    this.emit({ type: 'vanish', uid: t.uid, text: `POP! Just a copy. It bursts into glitter.` });
    if (src && src.alive && src.side !== B.side) {
      const r = this.rng.int(0, 2);
      if (r === 0) this.bqForce(src, 'blind', 1, 0, B) && this.emit({ type: 'text', text: `Glitter in ${src.name}'s eyes!` });
      else if (r === 1) { const others = this.bqParty().filter((v) => v !== src); if (others.length) { const o = this.rng.pick(others), sx = src.x, sz = src.z; this.bqMove(src, o.x, o.z); this.bqMove(o, sx, sz); this.emit({ type: 'text', text: `The copy pops, and ${src.name} finds themselves where ${o.name} was standing.` }); } }
      else this.bqForce(src, 'mark', 2, 0, B) && this.emit({ type: 'text', text: `The copy pops and leaves a sign on ${src.name}'s back: KICK ME.` });
    }
    return 0;
  },
  save(B, t) {
    if (t !== B || B.bqd.faked) return false;
    B.bqd.faked = 1; B.bqd.faking = true; t.hp = 1;
    for (const d of R.pranks.decoys.call(this, B)) { d.alive = false; this.emit({ type: 'vanish', uid: d.uid }); }
    B.statuses = B.statuses.filter((s) => s.id === 'playdead');
    B.statuses.push({ id: 'playdead', turns: 99, bq: 1 });
    this.emit({ type: 'death', uid: B.uid, text: `${B.name} clutches its chest, staggers in a slow circle, and falls flat with a long, dramatic groan.` });
    return true;
  },
  kill(B, t) {
    if (t !== B) return;
    for (const d of R.pranks.decoys.call(this, B)) { d.alive = false; this.emit({ type: 'vanish', uid: d.uid }); }
    if (B.bqd.stolen?.length) { for (const id of B.bqd.stolen) this.itemLoot.push([id, 1]); this.emit({ type: 'text', text: `Everything ${B.name} took spills out of its pockets, with a note in a scrawl: NO HARD FEELINGS.` }); B.bqd.stolen = []; }
  },
  aiBlow(B, u, t, ab, e) { return t === B && B.bqd.faking ? 0 : e; },
};

// The Moonless: a kiss a turn, three and she has you; strike her and you spurn one. Every other turn, darkness.
R.moon_kiss = {
  init(B) {
    B.bqd.need = this.bq.mods.danced ? 4 : 3;
    if (this.bq.mods.danced) this.emit({ type: 'text', uid: B.uid, text: `${B.name} is still smiling about the dance. It will take four of her kisses, not three, to win you over.` });
    if (this.bq.mods.stumbled) { const L = this.bqLeader(); if (L) this.bqForce(L, 'charm', 1, 0, B); }
  },
  turn(B) {
    if (B.bqd.turns % 2 === 0) { this.bqForce(B, 'hidden', 2, 0, B); this.emit({ type: 'text', uid: B.uid, text: `${B.name} steps back into the dark and is gone.` }); }
    const v = this.rng.pick(this.bqFoes(B).filter((u) => u.side === 'ally' && !this.charmed(u)) || []);
    if (!v) return;
    if (v.immune?.includes('charm')) { this.emit({ type: 'text', text: `${B.name} blows ${v.name} a kiss. ${v.name} is not the kind that can be charmed.` }); return; }
    const s = this.stat(v, 'adore'), n = (s?.value || 0) + 1;
    if (n >= B.bqd.need) {
      this.unstat(v, 'adore');
      this.bqForce(v, 'charm', 2, 0, B);
      this.emit({ type: 'callout', uid: v.uid, label: 'Smitten', text: `${B.name}'s last kiss lands. ${v.name} is hers for 2 turns.` });
      this.bqSay(B, 'There you are, darling.');
    } else {
      if (s) s.value = n; else v.statuses.push({ id: 'adore', turns: 99, value: n, bq: 1 });
      this.emit({ type: 'callout', uid: v.uid, label: `Kissed ${n}/${B.bqd.need}`, text: `${B.name} blows ${v.name} a kiss. (${n} of ${B.bqd.need})` });
    }
  },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || !src || o.dot) return n;
    const s = this.stat(src, 'adore');
    if (s) { s.value--; if (s.value <= 0) this.unstat(src, 'adore'); this.emit({ type: 'callout', uid: src.uid, label: 'Spurned', text: `${src.name} spurns her. (${Math.max(0, s.value)} kisses left)` }); }
    return n;
  },
  aiBlow(B, u, t, ab, e) { return t === B && this.has(u, 'adore') ? e + 8 : e; },
};

// The Beastwarden: a beast beside it takes half of every blow for it; it whistles more out of the forest.
R.pack_bond = {
  init(B) {
    const M = this.bq.mods;
    if (M.killedWolf) { this.bqForce(B, 'atk_up', 99, 0.25, B); this.emit({ type: 'text', uid: B.uid, text: `${B.name} has not forgiven you the wolf. Neither have its beasts.` }); }
    if (M.tended) { const w = this.bqSpawn(B, 'dire_wolf', [this.bqLeader()?.x ?? B.x, this.bqLeader()?.z ?? B.z], { side: 'ally', lvl: 85, r: 3, name: 'The Wolf You Tended', text: 'The wolf you tended limps to your side, and turns to face its old master.' }); if (w) w.summoner = null; this.bqSay(B, 'Even you. Even the wolf.'); }
  },
  turn(B) {
    if (B.bqd.turns % 2 !== 0 || (B.bqd.called || 0) >= 3) return;
    const h = this.bqSpawn(B, 'hell_hound', [B.x, B.z], { r: 4, text: 'A whistle, and a hell hound bounds out of the trees to its master.' });
    if (h) { B.bqd.called = (B.bqd.called || 0) + 1; if (this.bq.mods.killedWolf) h.statuses.push({ id: 'atk_up', turns: 99, value: 0.25, bq: 1 }); }
  },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || o.dot) return n;
    const beast = this.units.find((u) => u.alive && u.side === B.side && u !== B && u.tags.includes('beast') && cheb(u.x, u.z, B.x, B.z) <= 1);
    if (!beast) return n;
    this.emit({ type: 'callout', uid: beast.uid, label: 'Shields', text: `${beast.name} throws itself in the way. ${B.name} takes only half.` });
    this.bqHit(beast, n * 0.5, dtype, src, null, true);
    return n * 0.5;
  },
  aiBlow(B, u, t, ab, e) { return t === B && this.units.some((v) => v.alive && v.side === B.side && v !== B && v.tags.includes('beast') && cheb(v.x, v.z, B.x, B.z) <= 1) ? e * 0.6 : e; },
};

// The Last Cantor: the music builds to a Grand Chorus at five; every choir voice silenced drops it two; silence
// on the Cantor stops it.
R.crescendo = {
  init(B) { B.bqd.c = this.bq.mods.sung ? -2 : this.bq.mods.flat ? 2 : 0; },
  turn(B) {
    if (this.has(B, 'silence')) { B.bqd.c = 0; this.emit({ type: 'text', uid: B.uid, text: `${B.name} is silenced, and the music stops.` }); return; }
    B.bqd.c++;
    const choir = this.units.filter((u) => u.alive && u.side === B.side && u !== B && !u.prop).length;
    if (choir && B.hp < B.maxHp) this.heal(B, pct(B, 0.02 * Math.min(4, choir)), null);
    if (B.bqd.c >= 5) {
      B.bqd.c = 0;
      this.emit({ type: 'phase', uid: B.uid, title: 'Grand Chorus', sub: B.name, text: 'The choir reaches its crescendo. The sound is a wall.' });
      for (const v of this.bqFoes(B)) this.bqHit(v, v.maxHp * 0.25, 'sonic', B);
    } else if (B.bqd.c > 0) this.emit({ type: 'phase', uid: B.uid, title: `Crescendo ${B.bqd.c} of 5`, sub: B.name, text: `The music builds: ${B.bqd.c} of 5.` });
    else this.emit({ type: 'text', uid: B.uid, text: 'The choir is still listening to your song. The music has not begun to build.' });
  },
  kill(B, t) {
    if (!B.alive || t === B || t.side !== B.side || t.prop) return;
    B.bqd.c = Math.max(0, (B.bqd.c || 0) - 2);
    this.emit({ type: 'callout', uid: B.uid, label: 'A voice drops out', text: `A voice drops out of the choir. The music falls back to ${B.bqd.c} of 5.` });
  },
  aiBlow(B, u, t, ab, e) { return t !== B && t.side === B.side && !t.prop ? e * 1.2 + 4 : e; }, // a voice silenced drops the music
};

// The Marionette Abbess: strings one of you a turn (and it costs her), and her mannequins take her blows.
R.puppet_strings = {
  init(B) { for (let i = 0; i < 2; i++) this.bqSpawn(B, 'mannequin', [B.x, B.z], { r: 2, text: 'A mannequin jerks upright on its strings.' }); B.bqd.wait = this.bq.mods.goodEnding ? 3 : 0; if (B.bqd.wait) this.emit({ type: 'text', uid: B.uid, text: `${B.name} keeps her strings to herself for now. She liked how you guessed.` }); },
  turn(B) {
    if (B.bqd.wait > 0) { B.bqd.wait--; return; }
    const v = this.rng.pick(this.bqFoes(B).filter((u) => u.side === 'ally' && !this.charmed(u)));
    if (!v) return;
    if (this.bqForce(v, 'charm', 1, 0, B)) this.emit({ type: 'callout', uid: v.uid, label: 'Strung', text: `${B.name} ties a string to ${v.name}. For a turn, ${v.name} dances for her.` });
    this.bqHit(B, B.maxHp * 0.04, 'true', null, `The string cuts ${B.name}'s own wooden fingers.`);
  },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || o.dot) return n;
    const m = this.units.find((u) => u.alive && u.mid === 'mannequin' && u.summoner === B.uid && cheb(u.x, u.z, B.x, B.z) <= 1);
    if (!m) return n;
    this.emit({ type: 'callout', uid: m.uid, label: 'Intercepts', text: `A mannequin throws itself in the way.` });
    this.bqHit(m, n, dtype, src, null, true);
    return 0;
  },
  aiBlow(B, u, t, ab, e) { return t === B && this.units.some((m) => m.alive && m.mid === 'mannequin' && m.summoner === B.uid && cheb(m.x, m.z, B.x, B.z) <= 1) ? e * 0.2 : e; },
};

// The Coil Without End: while its tail lives the head grows back from it (twice); the tail regrows in three turns.
R.endless_coil = {
  init(B) { R.endless_coil.tail.call(this, B, this.bq.mods.answered ? 0.5 : 1); },
  tail(B, f) {
    const t = this.bqSpawn(B, 'coil_tail', [B.x, B.z], { lvl: 90, r: 3, text: 'The tail uncoils and lashes free.' });
    if (t) { t.hp = Math.max(1, Math.round(t.maxHp * f)); B.bqd.tail = t.uid; B.bqd.tailGone = null; }
  },
  alive(B) { const t = this.units.find((u) => u.uid === B.bqd.tail); return t?.alive ? t : null; },
  save(B, t) {
    if (t !== B || (B.bqd.again || 0) >= 2) return false;
    const tail = R.endless_coil.alive.call(this, B);
    if (!tail) return false;
    B.bqd.again = (B.bqd.again || 0) + 1;
    t.hp = pct(B, 0.5);
    const c = this.bqCell(tail.x, tail.z, 2);
    if (c) this.bqMove(B, c[0], c[1]);
    this.emit({ type: 'phase', uid: B.uid, title: 'It begins again', sub: B.name, text: `The head falls, and a new one grows out of the tail. (${2 - B.bqd.again} more time${B.bqd.again === 1 ? '' : 's'})` });
    this.bqSay(B, 'Again.');
    return true;
  },
  kill(B, t) { if (t.uid === B.bqd.tail && B.alive) { B.bqd.tailGone = B.bqd.turns; this.emit({ type: 'text', text: `The tail is down. Now the head can end. (It grows back in 3 of the head's turns.)` }); } },
  turn(B) { if (!R.endless_coil.alive.call(this, B) && B.bqd.tailGone != null && B.bqd.turns - B.bqd.tailGone >= 3) { R.endless_coil.tail.call(this, B, 0.5); this.bqSay(B, 'And the end grows back.'); } },
  aiBlow(B, u, t, ab, e) {
    const tail = R.endless_coil.alive.call(this, B);
    if (t === B) return tail && (B.bqd.again || 0) < 2 ? e * 0.5 : e;
    return t === tail ? e * 1.4 + 8 : e;
  },
};

// The Heartwood Warden: seeds that sprout into Thornlings unless trodden on; hurt, it takes them back.
R.seed_sowing = {
  init(B) { B.bqd.seeds = []; if (this.bq.mods.planted) for (const v of this.bqParty()) this.bqForce(v, 'regen', 3, 0.04, B); },
  turn(B) {
    const left = [];
    for (const s of B.bqd.seeds) {
      if (B.bqd.turns - s.at < 2) { left.push(s); continue; }
      if (this.free(s.x, s.z)) this.bqSpawn(B, 'thornling', [s.x, s.z], { r: 0, text: 'A seed splits, and a Thornling climbs out of it.' });
    }
    B.bqd.seeds = left;
    if (frac(B) < 0.5) {
      const kids = this.units.filter((u) => u.alive && u.mid === 'thornling' && u.summoner === B.uid).slice(0, 2);
      for (const k of kids) { k.alive = false; this.emit({ type: 'vanish', uid: k.uid, text: `${B.name} draws a Thornling back into its wood.` }); this.heal(B, pct(B, 0.1), null); }
    }
    for (const v of this.rng.shuffle(this.bqFoes(B)).slice(0, 2)) {
      const c = this.bqCell(v.x, v.z, 2, (x, z) => !B.bqd.seeds.some((s) => s.x === x && s.z === z) && (x !== v.x || z !== v.z));
      if (c) B.bqd.seeds.push({ x: c[0], z: c[1], at: B.bqd.turns });
    }
    this.emit({ type: 'text', uid: B.uid, text: `${B.name} sows seeds in the ground near you.` });
  },
  end(B, u) {
    if (u.side === B.side || !u.alive) return;
    const i = B.bqd.seeds?.findIndex((s) => s.x === u.x && s.z === u.z);
    if (i >= 0) { B.bqd.seeds.splice(i, 1); this.emit({ type: 'callout', uid: u.uid, label: 'Crushed', text: `${u.name} treads a seed into the ground.` }); }
  },
  marks(B) { return (B.bqd.seeds || []).map((s) => ({ x: s.x, z: s.z, type: 'seed' })); },
  aiCell(B, u, x, z) { return (B.bqd.seeds || []).some((q) => q.x === x && q.z === z) ? -u.maxHp * 0.04 : 0; },
};

// The Echo-Sage: reflections of the strongest of you, one more each time it is badly hurt; you hit your own harder.
R.mirror_world = {
  init(B) { B.bqd.made = []; R.mirror_world.reflect.call(this, B); },
  reflect(B) {
    const v = this.bqParty().filter((u) => !B.bqd.made.includes(u.uid)).sort((a, b) => b.lvl - a.lvl || b.maxHp - a.maxHp)[0];
    if (!v) return;
    const f = this.bq.mods.truth ? 0.6 : this.bq.mods.lied ? 0.85 : 0.7;
    let m;
    if (v.kind === 'char' && v.ref) m = this.mkChar(JSON.parse(JSON.stringify(v.ref)), B.side, { uid: 'echo_' + v.uid });
    else if (v.mid) m = this.mkMonster(v.mid, B.side, { lvl: v.lvl, uid: 'echo_' + v.uid });
    if (!m) return;
    const c = this.bqCell(B.x, B.z, 4);
    if (!c) return;
    m.name = `${v.name}'s Reflection`; m.controlled = false; m.isPlayer = false; m.summoner = B.uid; m.summonTurns = 80; m.reflects = v.uid;
    m.maxHp = Math.max(1, Math.round(v.maxHp * f)); m.hp = m.maxHp; m.s.dmg = m.s.dmg.map((x) => x * f);
    m.x = c[0]; m.z = c[1]; m.ct = 40;
    this.add(m);
    B.bqd.made.push(v.uid);
    this.emit({ type: 'summon', uid: m.uid, unit: m, text: `${v.name} steps out of the other world, wearing the wrong face. ${m.name} fights for ${B.name}.` });
    this.bqSay(B, 'Meet yourself.');
  },
  hurt(B) { for (const at of [0.66, 0.33]) if (frac(B) <= at && !B.bqd['r' + at]) { B.bqd['r' + at] = 1; R.mirror_world.reflect.call(this, B); } },
  dmg(B, t, n, dtype, src) { return t.reflects && src && t.reflects === src.uid ? n * 1.3 : n; },
  aiBlow(B, u, t, ab, e) { return t.reflects && t.reflects === u.uid ? e * 1.3 : e; },
};

Object.assign(R, NEW_RULES); // the keepers of the overhaul's eight new World weapons (data/newlegends.js: not in the world while it is off)
Object.assign(R, GUN_RULES); // the keepers of the guns' World weapons (data/gunlegends.js)
Object.assign(R, SHIELD_RULES); // the keeper of the World shield (data/shieldlegends.js)
export const BOSS_RULES = R;
