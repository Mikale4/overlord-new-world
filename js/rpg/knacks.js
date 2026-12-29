// Knacks at work (data/knacks.js says what they are): passives that answer what happens in the battle, and what a skill
// does if something is so. Mixed into Battle (rpg/combat.js) like the rest. One at a time: what a knack does never sets
// off another (except what someone leaves behind them when they fall), so nothing can go round for ever.
import { ABILITIES, STATUS_NAMES, isSpellAb } from '../data/abilities.js';
import { unitFromMonsterLate } from './latemon.js';
import { clamp } from '../core/math.js';
import { MONSTERS } from '../data/monsters.js';
import { IF, knackWorth } from '../data/knacks.js';
import { VAL as VALUE } from '../data/kitlang.js';
import { WONDERLAND } from '../data/trick.js';

const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
const HOLD = new Set(['stun', 'sleep', 'charm', 'fear', 'frozen', 'root']);
const BEST = { stat: 'matk', best: true }; // (combat.js trainOf: the points spent on whatever their highest power is)
const REACH = 3; // '&': friends within this many cells
const TURNSWORTH = { stun: 8, sleep: 5, charm: 7, frozen: 7, fear: 4, root: 3, slow: 2, silence: 4 };
// what still works in someone stunned, asleep, charmed or frozen
const HELPLESS = new Set(['hurt', 'near', 'far', 'spelled', 'critted', 'low', 'cursed', 'fall', 'turn', 'every', 'at', 'start', 'stopped', 'torn', 'infoff']);
const SELF = new Set(['me', 'hale', 'alone', 'crowd', 'open', 'late', 'run', 'still', 'hid', 'night', 'grave', 'dry', 'bare', 'gilt', 'inf', 'noinf']); // a skill's cases that are about its user; the rest are asked of each foe
const MANY = new Set(['dmg', 'late', 'strip', 'stretch', 'push', 'pull', 'wither', 'ground']); // done to every foe a skill struck (and statuses); the rest to one of them
const FOES = new Set(['dmg', 'blast', 'leap', 'strip', 'rob', 'copy', 'spread', 'stretch', 'sip', 'leech', 'wither', 'pass', 'close', 'late', 'push', 'pull']);
const TAKES = (D) => D.e === 'strip' || D.e === 'rob'; // a buff off the foe: before the damage, in a skill that does any
const wantsFoe = (K) => K.do.some((D) => D.w === '!' || FOES.has(D.e));
const EACH = new Set(['kill', 'foefall', 'matefall', 'fall', 'callfall', 'start', 'low', 'dry', 'matelow', 'stopped', 'torn', 'infoff']); // as often as it happens; the rest once a turn of yours

export const Knacks = {
  // who has any at all (asked before every hook, so a battle without them costs nothing): set as each joins
  knJoin(u) { const L = u.s?.art?.knacks; if (!L) return; this.kn ||= new Set(); for (const K of L) this.kn.add(K.on); this.knack(u, 'start', {}); },
  // Something has happened to u, or by u. ctx: { foe, mate, n (which one it was: the third turn), corpse }
  knack(u, on, ctx = {}) {
    if (!this.kn?.has(on) || !u) return;
    const L = u.s?.art?.knacks;
    if (!L || (this.knBusy && !(on === 'fall' && this.knBusy < 2)) || this.state !== 'active' || (!u.alive && on !== 'fall')) return;
    if (!HELPLESS.has(on) && this.disabled(u)) return;
    for (let i = 0; i < L.length; i++) {
      const K = L[i];
      if (K.on !== on) continue;
      if (K.n && ctx.n != null && (on === 'at' ? ctx.n !== K.n : on === 'moved' ? ctx.n < K.n : ctx.n % K.n !== 0)) continue;
      const S = ((u.kn ||= {})[i] ||= { t: -1, n: 0 });
      if (K.round && S.r !== (this.round || 1)) { S.r = this.round || 1; S.n = 0; } // so many times a round: a new round, a new count
      if (K.most && S.n >= K.most) continue;
      if (!K.round && !EACH.has(on) && S.t === (u.turnsTaken || 0)) continue; // once a turn of theirs
      if (K.ch && !this.rng.chance(K.ch)) continue;
      const foe = ctx.foe && ctx.foe !== u && this.hostile(u, ctx.foe) ? ctx.foe : wantsFoe(K) ? this.knNearest(u) : null;
      const did = this.knDo(u, K, { ...ctx, foe });
      if (!did) continue;
      S.t = u.turnsTaken || 0; S.n++;
      this.emit({ type: 'callout', uid: u.uid, label: K.by || 'Knack', text: `${u.name}: ${K.by || 'a knack'}${did === true ? '' : ` (${did})`}.` });
    }
  },
  knNearest(u) { let best = null, d = Infinity; for (const v of this.units) if (v.alive && !v.stowed && !v.prop && this.hostile(u, v) && near(u, v) < d) { best = v; d = near(u, v); } return best; },
  knMates(u, r = REACH) { return this.units.filter((v) => v !== u && v.alive && !v.stowed && v.side === u.side && near(u, v) <= r); },
  knPower(u, n) { return Math.max(1, Math.round((this.arBest(u) * 0.85 + (u.lvl || 1) * 0.25) * n / 100 * (1 + this.trainOf(u, BEST)))); }, // (harm only)
  // Does what K says; false if nothing came of it. ctx: { foe, mate, corpse, ab }
  knDo(u, K, ctx) {
    this.knBusy = (this.knBusy || 0) + 1;
    let any = false;
    try { for (const D of K.do) if (this.state === 'active' && this.knOne(u, D, ctx)) any = true; } finally { this.knBusy--; }
    return any;
  },
  knOne(u, D, ctx) {
    if (this.infOut && ctx.foe && this.infFar(u, ctx.foe, ctx.ab)) ctx = { ...ctx, foe: null, foes: (ctx.foes || []).filter((v) => !this.infFar(u, v, ctx.ab)) }; // (where nothing gets to: rpg/infinity.js)
    const { foe, mate } = ctx, w = D.w, n = D.n ?? 1;
    if (!D.st && ctx.foes?.length > 1 && MANY.has(D.e) && (w === '!' || FOES.has(D.e))) { let any = false; for (const v of ctx.foes) if (this.knOne(u, D, { ...ctx, foe: v, foes: null })) any = true; return any; }
    const who = w === '!' ? (ctx.foes || [foe]).filter((v) => v?.alive) : w === '&' ? this.knMates(u) : w === '~' ? (mate?.alive ? [mate] : []) : u.alive ? [u] : [];
    if (D.st) {
      let ok = false;
      for (const t of who) if (this.applyStatus(u, t, D.e, D.ch ?? 1, D.t, D.v ?? VALUE[D.e])) ok = true;
      return ok;
    }
    const hurt = (t, a) => { this.damage(t, this.knPower(u, n), a && a !== 'weapon' ? a : u.s.dtype || 'blunt', u, { spell: true, env: true }); return true; };
    switch (D.e) {
      case 'hp': { let ok = false; for (const t of who) if (t.hp < t.maxHp && this.heal(t, Math.max(1, Math.round(t.maxHp * n / 100)), null, true)) { ok = true; } return ok; }
      case 'mp': case 'sp': { const k = D.e, m = k === 'mp' ? 'maxMp' : 'maxSp'; let ok = false; for (const t of who) if (t[m] > 0 && t[k] < t[m]) { t[k] = Math.min(t[m], t[k] + Math.max(1, Math.round(t[m] * n / 100))); ok = true; } return ok; }
      case 'dmg': return foe?.alive ? hurt(foe, D.a) : false;
      case 'blast': { const at = ctx.corpse || foe; if (!at) return false; const L = this.units.filter((v) => v.alive && !v.stowed && this.hostile(u, v) && near(v, at) <= 1); for (const v of L) if (v.alive) hurt(v, D.a); return L.length > 0; }
      case 'nova': { const L = this.units.filter((v) => v.alive && !v.stowed && this.hostile(u, v) && near(v, u) <= 2); for (const v of L) if (v.alive) hurt(v, D.a); return L.length > 0; }
      case 'leap': { const at = ctx.corpse || foe; if (!at) return false; const v = this.units.filter((x) => x.alive && !x.stowed && x !== at && this.hostile(u, x) && near(x, at) <= 5).sort((a, b) => near(a, at) - near(b, at))[0]; if (!v) return false; this.emit({ type: 'arc', uid: v.uid, from: at.uid || u.uid }); return hurt(v, D.a); }
      case 'again': if (!u.alive || this.disabled(u)) return false; u.ct = Math.max(0, u.ct) + 100; u.ocNow = true; return true;
      case 'soon': for (const t of who) t.ct += n; return who.length > 0;
      case 'late': if (!foe?.alive) return false; foe.ct = Math.max(0, foe.ct - n * (foe.boss ? 0.5 : 1)); return true;
      case 'cool': { let ok = false; for (const t of who) for (const k in t.cds) if (t.cds[k] > 0 && !ABILITIES[k]?.cdRounds && !ABILITIES[k]?.superTier) { t.cds[k] = Math.max(0, t.cds[k] - n); ok = true; } return ok; }
      case 'ready': { const k = Object.keys(u.cds).filter((x) => u.cds[x] > 0 && !ABILITIES[x]?.cdRounds && !ABILITIES[x]?.superTier).sort((a, b) => u.cds[b] - u.cds[a])[0]; if (!k) return false; u.cds[k] = 0; return ABILITIES[k]?.name || true; }
      case 'free': u.knFree = true; return true;
      case 'next': for (const t of who) t.knNext = Math.max(t.knNext || 0, n / 100); return who.length > 0;
      case 'surecrit': u.knCrit = true; return true;
      case 'cleanse': { let ok = false; for (const t of who) { const s = t.statuses.find((x) => this.isBad(x.id) && HOLD.has(x.id)) || t.statuses.find((x) => this.isBad(x.id)); if (s) { t.statuses = t.statuses.filter((x) => x !== s); ok = true; } } return ok; }
      case 'purge': { let ok = false; for (const t of who) { const k = t.statuses.length; t.statuses = t.statuses.filter((x) => !this.isBad(x.id)); if (t.statuses.length < k) ok = true; } return ok; }
      case 'pass': { const s = u.statuses.find((x) => this.isBad(x.id)); if (!s || !foe?.alive) return false; u.statuses = u.statuses.filter((x) => x !== s); this.applyStatus(u, foe, s.id, 1, Math.max(1, s.turns), s.value); return STATUS_NAMES[s.id] || true; }
      case 'infsoon': return this.infBack(u, n); case 'infon': return this.infBack(u); case 'infspend': return this.infSpend(u); // (rpg/infinity.js)
      case 'strip': { if (foe?.inf && !this.infLast(foe) && this.infTorn(foe, u)) return this.has(foe, 'infinity') ? 'Infinity holds' : 'Infinity torn off'; const s = this.knBuff(foe); // (Gojo's Infinity goes before any other: rpg/infinity.js)
        if (!s) return false; foe.statuses = foe.statuses.filter((x) => x !== s); return `${STATUS_NAMES[s.id] || s.id} torn off`; }
      case 'rob': { if (foe?.inf && !this.infLast(foe) && this.infTorn(foe, u)) return this.has(foe, 'infinity') ? 'Infinity holds' : 'Infinity taken off'; const s = this.knBuff(foe); // (off him, and to nobody)
        if (!s) return false; foe.statuses = foe.statuses.filter((x) => x !== s); this.applyStatus(u, u, s.id, 1, Math.max(1, s.turns), s.value); return `${STATUS_NAMES[s.id] || s.id} taken`; }
      case 'copy': { const s = this.knBuff(foe, u); if (!s) return false; this.applyStatus(u, u, s.id, 1, Math.max(1, s.turns), s.value); return STATUS_NAMES[s.id] || true; }
      case 'lend': { const s = this.knBuff(u); if (!s) return false; let ok = false; for (const t of this.knMates(u)) if (this.applyStatus(u, t, s.id, 1, Math.max(1, s.turns), s.value)) ok = true; return ok; }
      case 'spread': { const at = ctx.corpse || foe, L = at?.statuses?.filter((s) => this.isBad(s.id)) || []; if (!L.length) return false; const v = this.units.filter((x) => x.alive && !x.stowed && x !== at && this.hostile(u, x) && near(x, at) <= 4).sort((a, b) => near(a, at) - near(b, at))[0]; if (!v) return false; for (const s of L) if (!HOLD.has(s.id)) this.applyStatus(u, v, s.id, 0.9, Math.max(1, s.turns), s.value); return true; }
      case 'stretch': { const L = foe?.alive ? foe.statuses.filter((s) => this.isBad(s.id) && !HOLD.has(s.id) && s.turns < 20) : []; for (const s of L) s.turns += n; return L.length > 0; }
      case 'keep': { let ok = false; for (const t of who) for (const s of t.statuses) if (!this.isBad(s.id) && s.turns > 0 && s.turns < 20 && KEEPS.has(s.id)) { s.turns += n; ok = true; } return ok; }
      case 'rise': case 'sum': { if (!u.alive && D.e === 'sum') return false; if (!MONSTERS[D.a]) return false; const at = D.e === 'rise' ? ctx.corpse || u : u, cell = this.knCell(at.x, at.z, 2); if (!cell) return false;
        const z = unitFromMonsterLate(D.a, u.side, { lvl: Math.max(1, Math.round((u.lvl || 1) * 0.7)), summoner: u.uid, summonTurns: D.b || 3, controlled: u.controlled });
        z.x = cell[0]; z.z = cell[1]; z.ct = 30; z.fx = u.fx; z.fz = u.fz; this.add(z); this.emit({ type: 'summon', uid: z.uid, unit: z, text: D.e === 'rise' ? `What is left of ${ctx.corpse?.name || 'the fallen'} gets up again.` : `${z.name} comes to ${u.name}.` }); return true; }
      case 'push': if (!foe?.alive) return false; this.push(u, foe, n); return true;
      case 'pull': if (!foe?.alive) return false; this.arPull(u, foe, n); return true;
      case 'slip': { const from = foe || this.knNearest(u); if (!from || this.has(u, 'root')) return false; let best = null, bd = near(u, from); for (let x = u.x - n; x <= u.x + n; x++) for (let z = u.z - n; z <= u.z + n; z++) if (this.inside(x, z) && this.free(x, z)) { const d = Math.max(Math.abs(x - from.x), Math.abs(z - from.z)); if (d > bd) { bd = d; best = [x, z]; } } if (!best) return false; this.knMove(u, best); return true; }
      case 'close': { if (!foe?.alive || near(u, foe) <= 1) return false; const c = this.knCell(foe.x, foe.z, 1); if (!c) return false; this.knMove(u, c); u.fx = Math.sign(foe.x - u.x); u.fz = Math.sign(foe.z - u.z); return true; }
      case 'swap': { const t = w === '!' ? foe : mate; if (!t?.alive || t.boss || t.prop || t === u || t.mount || u.mount) return false; const a = [u.x, u.z]; u.x = t.x; u.z = t.z; t.x = a[0]; t.z = a[1]; this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z }); this.emit({ type: 'teleport', uid: t.uid, x: t.x, z: t.z, text: `${u.name} and ${t.name} are in each other's places.` }); return true; }
      case 'stride': if (u !== this.cur) return false; u.extraMove = Math.max(u.extraMove || 0, n); return true;
      case 'grow': { let ok = false; for (const t of who) if (this.knGrow(t, D.a, n, D.b || 5)) ok = true; return ok; }
      case 'wither': return foe?.alive ? this.knGrow(foe, D.a, this.tkDom && this.hostile(u, foe) && this.tkDomOwn(foe) && this.rng.chance(WONDERLAND.turn) ? n : -n, D.b || 3) : false; // (Trap Trick in her Wonderland: half the time she gains by it)
      case 'ground': { const at = w === '!' ? foe || ctx.corpse : u; if (!at) return false; const r = w === '!' ? 0 : 1, cells = []; for (let x = at.x - r; x <= at.x + r; x++) for (let z = at.z - r; z <= at.z + r; z++) if (this.inside(x, z)) cells.push([x, z]); this.addGround(cells, D.a, D.b || 2, u); return true; }
      case 'sip': { if (!foe || !(foe.maxMp > 0) || !(foe.mp > 0)) return false; const m = Math.min(foe.mp, Math.round(foe.maxMp * n / 100)); foe.mp -= m; u.mp = Math.min(u.maxMp, u.mp + m); return m > 0; }
      case 'leech': { if (!foe?.alive || foe.tags?.includes('undead') || foe.tags?.includes('construct')) return false; const m = Math.max(1, Math.round(u.maxHp * n / 100)); this.damage(foe, m, 'negative', u, { spell: true, env: true }); this.heal(u, m, null, true); return true; }
      case 'coin': if (u.side !== 'ally') return false; this.coinLoot += Math.round((u.lvl || 1) * n); return true;
      case 'steady': { let ok = false; for (const t of who) { const s = t.statuses.find((x) => HOLD.has(x.id)); if (s) t.statuses = t.statuses.filter((x) => x !== s); if (s || !t.knSteady) ok = true; t.knSteady = true; } return ok; } // (until its next turn: combat.js push)
      default: return false;
    }
  },
  knBuff(t, not = null) { return t?.alive ? t.statuses.find((s) => !this.isBad(s.id) && KEEPS.has(s.id) && s.turns < 20 && !(not && this.has(not, s.id))) : null; },
  knCell(x, z, r) { for (let d = 1; d <= r; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (Math.max(Math.abs(i), Math.abs(j)) === d && this.inside(x + i, z + j) && this.free(x + i, z + j)) return [x + i, z + j]; return null; },
  knMove(u, [x, z]) { u.x = x; u.z = z; this.emit({ type: 'teleport', uid: u.uid, x, z }); },
  knGrow(t, k, n, most) {
    const G = ((t.kng ||= {})[k + (n < 0 ? '-' : '')] ||= { n: 0 });
    if (G.n >= most || !t.s) return false;
    G.n++;
    const s = t.s, p = n / 100;
    if (k === 'atk') { s.dmg = s.dmg.map((v) => v * (1 + p)); s.atkPct = (s.atkPct || 0) + p * 0.5; }
    if (k === 'atk' && !t.s.patk && s.matk) s.matk = Math.round(s.matk * (1 + p));
    if (k === 'def' || k === 'mdef') s[k] = Math.round((s[k] || 0) + Math.sign(p) * Math.max(1, Math.abs((s[k] || 0) * p)));
    if (k === 'pow') for (const x of ['matk', 'natk', 'heal', 'pres', 'tatk']) if (s[x]) s[x] = Math.round(s[x] * (1 + p));
    if (k === 'crit' || k === 'acc' || k === 'eva') s[k] = (s[k] || 0) + n;
    if (k === 'move') s.move = clamp((s.move || 4) + n, 1, 9);
    return true;
  },
  // ---------------- a skill's own ----------------
  // whether a case asked before the blow is so (t: whom it is against, or null)
  knIf(u, t, on, wasHidden = false) {
    switch (on) {
      case 'me': return u.hp < u.maxHp * 0.5; case 'hale': return u.hp >= u.maxHp; case 'alone': return !this.knMates(u).length;
      case 'crowd': return this.units.filter((v) => v.alive && this.hostile(u, v) && near(u, v) <= 1).length >= 2;
      case 'open': return (u.turnsTaken || 1) <= 1; case 'late': return (u.turnsTaken || 1) >= 5; case 'run': return (u.ran || 0) >= 3; case 'still': return !u.moved && !(u.ran > 0);
      case 'hid': return wasHidden || this.has(u, 'hidden'); case 'night': return !!this.ctx.night; case 'grave': return this.corpses.length > 0;
      case 'dry': return (u.maxMp > 0 && u.mp < u.maxMp * 0.25) || (u.maxSp > 0 && u.sp < u.maxSp * 0.25);
      case 'inf': return !!u.inf && this.has(u, 'infinity'); case 'noinf': return !!u.inf && !this.has(u, 'infinity');
      case 'bare': return !this.knBuff(u); case 'gilt': return u.statuses.filter((s) => KEEPS.has(s.id)).length >= 2;
    }
    if (!t) return false;
    switch (on) {
      case 'full': return t.hp >= t.maxHp; case 'half': return t.hp < t.maxHp * 0.5; case 'ill': return this.arIlls(t) > 0; case 'clean': return !this.arIlls(t); case 'big': return t.hp > u.hp;
      case 'lone': return !this.units.some((v) => v !== t && v.alive && v.side === t.side && near(v, t) <= 1); case 'pack': return this.units.some((v) => v !== u && v.alive && v.side === u.side && near(v, t) <= 1);
      case 'mage': return t.maxMp > 0 && (t.mp || 0) > 0 && (t.abilities || []).some((id) => isSpellAb(ABILITIES[id] || {}));
      case 'steel': return this.knSteel === t || !!this.knNow?.steel?.has(t) || ['shield', 'guard', 'fortress', 'def_up', 'defend'].some((s) => this.has(t, s)); case 'rear': return this.knRear(u, t);
      default: return IF[on] ? this.has(t, on) : false;
    }
  },
  knRear(u, t) { const dx = Math.sign(u.x - t.x), dz = Math.sign(u.z - t.z); return (dx || dz) ? dx * (t.fx || 0) + dz * (t.fz || 0) < 0 : false; },
  // the whole of an action, watched: what was so before it, and what it came to (combat.js act)
  knAct(u, id, tx, tz, opts, go) {
    const ab = ABILITIES[id], L = ab?.kn;
    if (!L && !this.kn && !ab?.gathers) return go();
    const outer = this.knNow, t0 = this.unitAt(tx, tz), hid = this.has(u, 'hidden');
    const now = this.knNow = { u, ab, hits: [], crit: false, hid, pre: L ? L.map((K) => (IF[K.on][1] ? null : SELF.has(K.on) ? this.knIf(u, t0, K.on, hid) : new Set(this.units.filter((v) => v.alive && this.hostile(u, v) && this.knIf(u, v, K.on, hid))))) : null };
    let r;
    try { r = go(); } finally { this.knNow = outer; }
    if (!r || this.state !== 'active') return r;
    if (L && u.alive) this.knAfter(u, ab, now, t0);
    if (ab?.gathers && u.inf) u.inf.kept = 0;
    if (this.kn && !this.knBusy && id !== 'frame_exit') {
      if (id !== 'attack' && !opts.free) {
        u.knCast = (u.knCast || 0) + 1;
        this.knack(u, 'cast', { n: u.knCast });
        if (ab?.kind === 'buff') this.knack(u, 'bless', { mate: t0 && !this.hostile(u, t0) ? t0 : null });
        if (ab?.kind === 'summon') this.knack(u, 'call', {});
        if (ab && isSpellAb(ab)) for (const v of this.units) if (v.alive && this.hostile(v, u) && near(u, v) <= 7) this.knack(v, 'foecast', { foe: u });
      }
      if ((u.maxMp > 0 && (ab?.mp || 0) > 0 && u.mp < u.maxMp * 0.25) || (u.maxSp > 0 && (ab?.sp || 0) > 0 && u.sp < u.maxSp * 0.25)) if (!u.knDry) { u.knDry = true; this.knack(u, 'dry', {}); }
    }
    return r;
  },
  // (whom a '!' is about: each foe it struck that the case is true of; if it was not aimed at a foe at all, or the one it
  // was about is dead, the nearest)
  knAfter(u, ab, now, t0) {
    const hits = now.hits, landed = hits.filter((h) => h.any), felled = landed.filter((h) => !h.t.alive), stand = [...new Set(landed.filter((h) => h.t.alive).map((h) => h.t))];
    const aim = t0 && this.hostile(u, t0) ? t0 : null, mate = t0 && t0 !== u && !aim ? t0 : null, corpse = felled[0]?.t;
    ab.kn.forEach((K, i) => {
      if (!u.alive || this.state !== 'active' || K.do.every((D) => D.e === 'x')) return;
      const P = now.pre[i], so = P instanceof Set ? P : null;
      let ok;
      if (so) ok = hits.length ? landed.some((h) => so.has(h.t)) : so.has(aim);
      else if (!IF[K.on][1]) ok = P && (!hits.length || landed.length > 0);
      else ok = K.on === 'then' ? !hits.length || landed.length > 0 : K.on === 'hit' ? landed.length > 0 : K.on === 'kill' ? felled.length > 0 : K.on === 'crit' ? now.crit : K.on === 'miss' ? hits.length > 0 && !landed.length : K.on === 'live' ? stand.length > 0 : K.on === 'many' ? landed.length >= 2 : false;
      if (!ok || (K.ch && !(now.odds?.[i] ?? this.rng.chance(K.ch)))) return;
      const key = `${ab.name}${i}`, S = ((u.knS ||= {})[key] ||= 0);
      if (K.most && S >= K.most) return;
      const rest = { ...K, do: K.do.filter((D) => D.e !== 'x' && !(ab.power && hits.length && TAKES(D))) }; // (a buff has been taken before the damage: knFirst)
      let foes = so ? stand.filter((t) => so.has(t)) : stand;
      if (!foes.length && aim?.alive) foes = [aim];
      if (!foes.length && (K.on === 'kill' || !hits.length) && wantsFoe(rest)) foes = [this.knNearest(u)].filter(Boolean);
      if (this.knDo(u, rest, { foe: foes[0] || null, foes, mate, corpse, ab }) || now.took?.has(i)) u.knS[key] = S + 1;
    });
  },
  // ---------------- a buff taken off the foe, before the damage (the owner's rule, #467) ----------------
  // An attack that takes a buff off its foe does so once it has landed and before its damage is worked out (combat.js
  // strikeRoll), so what the buff would have stopped or softened gets through. Each foe struck once a skill; one of them
  // for a theft. Everything else a skill does if something is so comes after it, as before (knAfter).
  knFirst(u, t, ab, crit) {
    const now = this.knNow;
    if (!now?.pre || now.u !== u || now.ab?.kn !== ab.kn || !this.hostile(u, t)) return false;
    let any = false;
    ab.kn.forEach((K, i) => {
      const D = K.do.find(TAKES);
      if (!D || (K.on === 'crit' ? !crit : IF[K.on][1] ? K.on !== 'then' && K.on !== 'hit' : now.pre[i] instanceof Set ? !now.pre[i].has(t) : !now.pre[i])) return;
      if (K.most && (u.knS?.[`${ab.name}${i}`] || 0) >= K.most) return;
      const who = D.e === 'rob' ? `${i}` : `${i}:${t.uid}`;
      if ((now.asked ||= new Set()).has(who)) return;
      now.asked.add(who);
      if (K.ch && !((now.odds ||= {})[i] ??= this.rng.chance(K.ch))) return;
      const had = t.statuses.slice();
      this.knSteeled(t);
      if (!this.knDo(u, { ...K, do: [D] }, { foe: t, foes: [t], mate: null, corpse: null, ab })) return;
      any = true; (now.took ||= new Set()).add(i);
      const s = had.find((x) => !t.statuses.includes(x));
      if (s && s.id !== 'infinity') this.emit({ type: 'text', uid: t.uid, text: `${t.name} loses ${STATUS_NAMES[s.id] || 'a buff'}${D.e === 'rob' ? `, and ${u.name} has it now` : ''}. (${ab.name})` });
    });
    return any;
  },
  // t was guarded or shielded before this took it off: what the skill does to such a foe, it still does
  knSteeled(t) { if (this.knNow && this.knIf(null, t, 'steel')) (this.knNow.steel ||= new Set()).add(t); },
  // What an attack of u's with ab would take off t before its damage, if it lands: for the forecast and for Auto. Only what
  // is certain: not what has odds of its own, or waits for a critical hit.
  knOff(u, t, ab) {
    if (!ab || (!ab.dispel && !(ab.power && ab.kn)) || !t?.statuses?.length || t === u || !this.hostile(u, t)) return [];
    const holds = t.inf && this.infHolds(t); // (it will not come off this time: rpg/infinity.js)
    if (ab.dispel) return t.statuses.filter((s) => !this.undispelled(s) && !(holds && s.id === 'infinity'));
    const off = [];
    for (const K of ab.kn) if (!K.ch && K.do.some(TAKES) && (K.on === 'then' || K.on === 'hit' || (!IF[K.on][1] && this.knIf(u, t, K.on)))) {
      const inf = t.inf && !this.infLast(t) && t.statuses.find((x) => x.id === 'infinity' && !off.includes(x));
      if (inf && holds) continue;
      const s = inf || this.knBuff({ alive: t.alive, statuses: t.statuses.filter((x) => !off.includes(x)) });
      if (s) off.push(s);
    }
    return off;
  },
  // fn, with those off t for as long as it takes
  knBared(u, t, ab, fn) {
    const off = this.knOff(u, t, ab);
    if (!off.length) return fn(off);
    const was = t.statuses, steel = this.knSteel;
    if (this.knIf(u, t, 'steel')) this.knSteel = t;
    t.statuses = was.filter((s) => !off.includes(s));
    try { return fn(off); } finally { t.statuses = was; this.knSteel = steel; }
  },
  // ---------------- blows ----------------
  // combat.js resolveOn, once for all the hits of one skill on one target
  knBlow(u, t, ab, id, any) {
    this.knNow?.hits.push({ t, any });
    if (!any || !this.kn || this.knBusy || t === u || !this.hostile(u, t)) return;
    u.knBlows = (u.knBlows || 0) + 1;
    this.knack(u, 'hit', { foe: t }); this.knack(u, 'blow', { foe: t, n: u.knBlows });
    if (this.knWasCrit) this.knack(u, 'crit', { foe: t });
  },
  // what is added to a blow by the attacker's knacks: a next blow made ready, and its own 'x' cases ({m, notes}: arts.js arMult)
  knMult(u, t, ab, add) {
    if (u.knNext) add(u.knNext, 'Made ready');
    for (const K of ab.kn || []) for (const D of K.do) if (D.e === 'x' && this.knIf(u, t, K.on, this.knNow?.u === u && this.knNow.hid)) add(D.n - 1, SHORT[K.on] || 'The right moment');
  },
  // ... and to a heal by the same cases of its own ('if you are under half health, it heals 40% more'): combat.js resolveOn, forecast
  knHealMult(u, t, ab) {
    let m = 1;
    for (const K of ab.kn || []) for (const D of K.do) if (D.e === 'x' && this.knIf(u, t, K.on, this.knNow?.u === u && this.knNow.hid)) m += D.n - 1;
    return m;
  },
  // combat.js damage: t has been hurt by src
  knHurt(t, src, o, amount) {
    if (!this.kn || o.dot || amount <= 0) return;
    const foe = src && src !== t && this.hostile(t, src) ? src : null;
    if (foe && !o.env && t.alive) {
      const d = near(src, t);
      this.knack(t, 'hurt', { foe }); this.knack(t, d <= 1 ? 'near' : 'far', { foe });
      if (o.spell) this.knack(t, 'spelled', { foe });
      if (o.crit) this.knack(t, 'critted', { foe });
    }
    if (t.alive && t.hp < t.maxHp * 0.4 && !t.knLow) { t.knLow = true; this.knack(t, 'low', { foe }); }
    if (foe && t.alive && (this.kn.has('mate') || this.kn.has('matelow'))) {
      const first = t.hp < t.maxHp * 0.3 && !t.knLow30;
      if (first) t.knLow30 = true;
      for (const v of this.units) if (v !== t && v.alive && v.side === t.side) { if (near(v, t) <= REACH) this.knack(v, 'mate', { foe, mate: t }); if (first) this.knack(v, 'matelow', { foe, mate: t }); }
    }
  },
  knKill(t, src) {
    if (!this.kn) return;
    const foe = src && src !== t && this.hostile(t, src) ? src : null;
    if (src && src !== t && this.hostile(src, t)) this.knack(src, 'kill', { corpse: t });
    this.knack(t, 'fall', { foe });
    if (t.summoner) { const m = this.units.find((v) => v.uid === t.summoner); if (m?.alive) this.knack(m, 'callfall', { foe }); }
    for (const v of [...this.units]) if (v !== t && v.alive) { if (v.side === t.side) { if (!t.summoner) this.knack(v, 'matefall', { foe }); } else if (this.hostile(v, t)) this.knack(v, 'foefall', { corpse: t }); }
  },
  knHeal(t, src, got) {
    if (!this.kn || this.knBusy || !(got > 0) || !src) return;
    if (src !== t && src.side === t.side) { this.knack(src, 'mend', { mate: t }); this.knack(t, 'mended', { mate: src }); }
    if (this.kn.has('foemend')) for (const v of this.units) if (v.alive && this.hostile(v, t)) this.knack(v, 'foemend', { foe: t });
  },
  knStatus(src, t, id) {
    if (!this.kn || this.knBusy) return;
    if (this.isBad(id)) { if (src !== t && this.hostile(src, t)) { this.knack(src, 'curse', { foe: t }); this.knack(t, 'cursed', { foe: src }); } } else if (this.kn.has('foebuff')) for (const v of this.units) if (v.alive && this.hostile(v, t) && near(v, t) <= 8) this.knack(v, 'foebuff', { foe: t });
  },
  // combat.js startTurn (when what else happens then has), endTurn, walk
  knTurn(u) {
    u.knNextOld = u.knNext;
    if (!this.kn || !u.s?.art?.knacks) return;
    const n = u.turnsTaken || 1;
    this.knack(u, 'turn', { n }); this.knack(u, 'every', { n }); this.knack(u, 'at', { n });
    if (u.hp >= u.maxHp) this.knack(u, 'full', {}); else if (u.hp < u.maxHp * 0.5) this.knack(u, 'half', {});
    if (this.kn.has('crowd') && this.units.filter((v) => v.alive && this.hostile(u, v) && near(u, v) <= 1).length >= 2) this.knack(u, 'crowd', {});
    if (this.kn.has('alone') && !this.knMates(u).length) this.knack(u, 'alone', {});
    if (this.kn.has('outnum') && this.foesOf(u).length > this.units.filter((v) => v.alive && v.side === u.side).length) this.knack(u, 'outnum', {});
  },
  knEnd(u) { if (!this.kn || !u.alive || !u.s?.art?.knacks) return; if (!u.moved && !(u.ran > 0)) this.knack(u, 'still', {}); else this.knack(u, 'moved', { n: u.ran || 0 }); },
  knStep(u, from) { if (!u.alive || !this.kn?.has('step')) return; for (const v of [...this.units]) if (v.alive && v !== u && this.hostile(v, u) && near(v, u) <= 1 && Math.max(Math.abs(v.x - from[0]), Math.abs(v.z - from[1])) > 1) this.knack(v, 'step', { foe: u }); },
  // ---------------- what Auto makes of a skill's knacks (battleai.js, through arts.js arWorth and arBuffWorth) ----------------
  knValue(u, t, ab, exp, C) {
    const d = this.dpsVs(u, C?.foes); // (what a blow of theirs does to the foes here, not to a practice dummy: rpg/battleai.js)
    let s = 0;
    for (const K of ab.kn) {
      const I = IF[K.on], foe = t && this.hostile(u, t), at = foe ? t : wantsFoe(K) ? this.knNearest(u) : null;
      let p = I[1] ? (K.on === 'kill' ? (foe && exp >= t.hp ? 0.9 : 0) : K.on === 'live' ? (foe && exp < t.hp ? 0.9 : 0) : I[2]) : this.knIf(u, t, K.on) ? 1 : 0;
      if (!p) continue;
      if (K.most && (u.knS?.[`${ab.name}${ab.kn.indexOf(K)}`] || 0) >= K.most) continue;
      p *= K.ch || 1;
      for (const D of K.do) {
        if (D.e === 'x') continue; // (in the blow already: arMult)
        if (D.e === 'infspend') { if (this.has(u, 'infinity')) s -= p * Math.min(u.hp, (C?.foes || []).reduce((m, f) => m + (f.alive ? this.infBare(f, u) : 0), 0)) * (u.s?.art?.infSoon ? 0.6 : 1.1); continue; } // (without it until the round after next)
        if (D.e === 'infon' || D.e === 'infsoon') { s += p * this.infWorthBack(u, D.e === 'infon' ? 9 : D.n); continue; }
        if ((D.e === 'strip' || D.e === 'rob') && at?.inf) s += p * this.infWorth(at, C, u); // Gojo's Infinity (rpg/infinity.js)
        if (((D.e === 'surecrit' && u.knCrit) || (D.e === 'next' && (u.knNext || 0) * 100 >= D.n)) && D.w !== '&' && D.w !== '~' && !ab.power) continue; // (ready already)
        const w = D.w === '!' ? [at] : D.w === '&' ? this.knMates(u) : D.w === '~' ? [t] : [u];
        if (D.st) { for (const v of w) if (v?.alive) s += p * this.statusValue(u, v, D.e, D.ch ?? 1, D.t, D.v ?? VALUE[D.e], C, ab) * 0.8; } else if (D.e === 'hp') { for (const v of w) if (v?.alive) s += p * Math.min(v.maxHp - v.hp, v.maxHp * D.n / 100) * 0.8; } else if (D.e === 'dmg' || D.e === 'leap') s += p * this.knPower(u, D.n) * 0.7; else if (D.e === 'blast' || D.e === 'nova') s += p * this.knPower(u, D.n) * 0.7 * Math.max(1, C.foes.filter((f) => near(f, D.e === 'nova' ? u : t || u) <= 2).length); else s += p * d * Math.min(1, knackWorth({ on: 'then', do: [D] }, false, TURNSWORTH));
      }
    }
    return s;
  },
};
// buffs that can be taken, copied, lent or made to last (never a stance, a form, or what is part of someone)
const KEEPS = new Set(['atk_up', 'def_up', 'mdef_up', 'eva_up', 'acc_up', 'haste', 'regen', 'empower', 'shield', 'hidden', 'bless', 'mindward', 'flameblade', 'rage', 'masked', ...['fire', 'cold', 'lightning', 'negative', 'holy', 'acid', 'slash', 'pierce', 'blunt', 'arcane', 'poison'].map((d) => `ward_${d}`)]);
const SHORT = { full: 'Unhurt foe', half: 'Hurt foe', ill: 'Debuffed foe', clean: 'Nothing on it yet', big: 'Bigger foe', lone: 'On its own', pack: 'Friend beside it', mage: 'A caster', steel: 'Through its guard', rear: 'From behind', me: 'Hurt', hale: 'Unhurt', alone: 'Alone', crowd: 'Surrounded', open: 'First turn', late: 'Late in the fight', run: 'Run-up', still: 'Standing still', hid: 'From hiding', night: 'After dark', grave: 'The fallen', dry: 'Nearly spent', bare: 'Nothing on you', gilt: 'Well buffed', burn: 'Burning', bleed: 'Bleeding', poison: 'Poisoned', slow: 'Slowed', root: 'Rooted', wet: 'Soaked', mark: 'Marked', blind: 'Blinded', fear: 'Frightened', silence: 'Silenced', fester: 'Festering' };
