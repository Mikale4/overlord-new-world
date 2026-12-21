import {exit as eject, drains} from './frames.js';
// The Spiritualist's prayers and chants in battle (data/spiritualist.js; this game's own). Mixed into Battle
// (combat.js) like the battle AI.
//
// Beginning a prayer or chant is the unit's action for its turn, and its MP is paid then. It gathers for 1, 2 or 3 of
// the unit's turns (u.worship.left) and lands at the start of the turn its gathering ends, after which the unit takes
// that turn as usual. On the turns between, a prayer kneels (no moving, no acting) and a chant dances (moving, but no
// acting). Stun, sleep, frost, charm, fear and silence break either; being knocked back breaks a prayer; damage alone
// breaks neither. Broken or stopped, it is lost with its MP. A prayer on one foe or friend follows them, and finds
// another in reach if they are gone when it lands; a prayer on a spot leaves a mark everyone can see, and strikes only
// the foes still on it; a chant lands round wherever the dancer stands then. Only one at a time.
//
// While a prayer or chant gathers, the Spiritualist's worship passives work (u.wor, from character.js derived().wor):
// kneel, patient, hallowGround, shelter (praying); danceEva, danceMove, rhythm, noise, chorus (chanting); communion,
// devout, hallowed (either). Others shape the prayers themselves: fervour, rapture, far, swell, echo, fulfil, overflow,
// unbroken, unshaken, untroubled.
import { ABILITIES, STATUS_NAMES } from '../data/abilities.js';
import { CHARGE, chargeCost, BREAKS } from '../data/spiritualist.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// what a cleansing prayer lifts first: what takes the turn away, then what holds or blinds, then what bleeds
const CLEANSE = ['stun', 'sleep', 'frozen', 'charm', 'fear', 'silence', 'root', 'slow', 'blind', 'poison', 'fester', 'burn', 'bleed', 'atk_down', 'def_down', 'mark', 'taunt'];
const SHOW = { prayer: 'praying', chant: 'chanting' };
const BROKEN_BY = { stun: 'stunned', sleep: 'put to sleep', frozen: 'frozen', charm: 'charmed', fear: 'frightened', silence: 'silenced', push: 'knocked off their knees' };
const DARK = (t) => t.tags.includes('undead') || t.tags.includes('demon');

export const Worship = {
  // the light a Spiritualist's own prayers burn with: holy, or a Fallen Angel's fallen light (data/spiritualist.js
  // FALLEN_PRAYERS: arcane, which nobody resists or is healed by)
  lightOf(u) { return u?.race === 'fallen_angel' && u.kind === 'char' ? 'arcane' : 'holy'; },
  // ------------------------------------------------------------------ the rules
  // What a prayer or chant costs u gathered n turns (Devotion's Echo takes a share off the next one after one lands).
  worshipCost(u, id, n) {
    const ab = ABILITIES[id], c = chargeCost(ab, ab?.fixed || n);
    return u.echo ? Math.round(c * (1 - u.echo)) : c;
  },
  // Why u cannot begin this one now (combat.js canUse), or null.
  worshipWhy(u, ab, id) {
    if (u.worship) return u.worship.kind === 'prayer' ? 'Already praying' : 'Already chanting';
    if (this.worshipCost(u, id, ab.fixed || 1) > u.mp) return 'Not enough MP';
    return null;
  },
  // How far round the dancer a chant reaches (Swelling Voice: further).
  worshipAoe(u, ab) { return (ab.aoe || 0) + (ab.worship === 'chant' && ab.target === 'self' ? u.wor?.swell || 0 : 0); },
  // How many charges (1-3) u could pay for now, for the charge picker.
  worshipCharges(u, id) {
    const ab = ABILITIES[id];
    if (!ab?.worship) return [];
    if (ab.fixed) return [{ n: ab.fixed, mp: this.worshipCost(u, id, ab.fixed), ok: this.worshipCost(u, id, ab.fixed) <= u.mp }];
    return [1, 2, 3].map((n) => ({ n, mp: this.worshipCost(u, id, n), ok: this.worshipCost(u, id, n) <= u.mp }));
  },

  // How it lands gathered n turns: its strength (charge, Fervour), how long what it leaves lasts, Rapture. While this.wl
  // holds it, attackCalc and spellPower use it (and the battle view's forecast, and Auto's sums).
  worshipLanding(u, id, n) {
    const ab = ABILITIES[id], C = CHARGE[n] || CHARGE[1], wor = u.wor || {};
    return { u, ab, id, n, k: (ab.fixed ? 1 : C.mul) * (1 + (wor.fervour || 0) * n), turns: C.turns, buff: ab.fixed ? 1 : C.buff, rap: 1 + (wor.rapture || 0) };
  },
  // Begin one (combat.js act sends worship abilities here). o.charge: 1-3 turns of gathering.
  beginWorship(u, id, tx, tz, o = {}) {
    const ab = ABILITIES[id];
    if (!ab?.worship) return false;
    if (!o.free) {
      if (this.canUse(u, id)) return false;
      if (!this.targetCells(u, id).some(([x, z]) => x === tx && z === tz)) return false;
    }
    const n = ab.fixed || clamp(Math.round(+o.charge || 1), 1, 3);
    const cost = o.free ? 0 : this.worshipCost(u, id, n);
    if (cost > u.mp) return false;
    u.mp -= cost; u.echo = 0;
    if (!o.free) { if (ab.cd) u.cds[id] = ab.cd + 1; if (ab.uses) u.uses[id] = (u.uses[id] || 0) + 1; }
    u.acted = true;
    const kind = ab.worship;
    if (kind === 'prayer') { u.moved = true; u.extraMove = 0; } // down on their knees
    if (tx !== u.x || tz !== u.z) { u.fx = Math.sign(tx - u.x); u.fz = Math.sign(tz - u.z); }
    this.unstat(u, 'hidden');
    const t = ab.target === 'enemy' || ab.target === 'ally' ? this.unitAt(tx, tz) : null;
    const on = t && t !== u ? ` on ${t.name}` : ab.target === 'cell' ? ', and a mark of light settles on the ground' : '';
    this.emit({ type: 'act', uid: u.uid, ability: id, tx, tz, tuid: t?.uid, anim: 'cast', worship: kind, gather: n,
      text: `${u.name} begins to ${kind === 'prayer' ? 'pray' : 'chant'}: ${ab.name}${on}${ab.fixed ? '' : `, gathered ${n} turn${n > 1 ? 's' : ''}`} (${cost} MP).` });
    // light armour the class is not trained for can spoil it before it starts, like a spell
    if (u.s.castFail && this.rng.chance(u.s.castFail)) { this.emit({ type: 'text', text: `${u.name}'s armour gets in the way, and the ${kind} falters before it begins.` }); return true; }
    u.worship = { id, n, left: n, kind, tx, tz, tuid: t?.uid || null, paid: cost, began: this.turn };
    this.worshipN = (this.worshipN || 0) + 1;
    u.statuses.push({ id: SHOW[kind], turns: 99, value: n });
    this.emit({ type: 'callout', uid: u.uid, label: kind === 'prayer' ? 'Kneels to pray' : 'Begins to dance' });
    if (ab.target === 'cell') this.emit({ type: 'ground' });
    return true;
  },
  endWorship(u) {
    if (!u.worship) return;
    const cell = ABILITIES[u.worship.id]?.target === 'cell';
    u.worship = null;
    this.worshipN = Math.max(0, (this.worshipN || 1) - 1);
    u.statuses = u.statuses.filter((s) => s.id !== 'praying' && s.id !== 'chanting');
    if (cell) this.emit({ type: 'ground' }); // the mark goes
  },
  // Something that breaks a prayer or chant has hit u (applyStatus, a freeze in damage, a knockback in push).
  worshipShaken(u, sid) {
    const w = u.worship;
    if (!w || !u.alive) return;
    if (sid === 'push' && w.kind !== 'prayer') return; // a dancer keeps their feet
    const wor = u.wor || {}, ab = ABILITIES[w.id];
    if (sid === 'silence' && w.kind === 'chant' && wor.unshaken) { this.emit({ type: 'callout', uid: u.uid, label: 'Unshaken Voice', text: `Silenced, ${u.name} chants on all the same.` }); return; }
    if ((sid === 'fear' || sid === 'charm') && wor.untroubled) { this.emit({ type: 'callout', uid: u.uid, label: 'Untroubled Mind', text: `${u.name} keeps to the ${w.kind}, untroubled.` }); return; }
    if (wor.unbroken && !u.unbrokenUsed) { u.unbrokenUsed = true; this.emit({ type: 'callout', uid: u.uid, label: 'Unbroken Faith', text: `${u.name} is ${BROKEN_BY[sid] || 'shaken'}, but the ${w.kind} holds. (Unbroken Faith: once a battle)` }); return; }
    this.endWorship(u);
    this.emit({ type: 'callout', uid: u.uid, label: w.kind === 'prayer' ? 'Prayer broken' : 'Chant broken', text: `${u.name} is ${BROKEN_BY[sid] || 'shaken'}: the ${w.kind} is broken, and ${ab?.name || 'it'} is lost with its ${w.paid} MP.` });
  },
  // Let it go on purpose, on one's own turn: its MP is lost. A turn the gathering took is given back.
  canStopWorship(u) { return !!u?.worship && this.cur === u && this.state === 'active' && u.alive; },
  stopWorship(u) {
    if (!this.canStopWorship(u)) return false;
    const w = u.worship, ab = ABILITIES[w.id];
    this.endWorship(u);
    if (w.began !== this.turn) { u.acted = false; if (w.kind === 'prayer') u.moved = false; }
    this.emit({ type: 'callout', uid: u.uid, label: 'Stops', text: `${u.name} stops ${w.kind === 'prayer' ? 'praying' : 'chanting'}: ${ab?.name || 'it'} is let go, and its ${w.paid} MP with it.` });
    return true;
  },

  // ------------------------------------------------------------------ each turn
  // At the start of the turn of a unit whose prayer or chant is gathering (combat.js startTurn): its passives, then
  // one turn less to go; it lands now, or the unit kneels or dances on through this turn.
  worshipTick(u) {
    const w = u.worship;
    if (!w || !u.alive) return;
    const ab = ABILITIES[w.id];
    if (!ab) { this.endWorship(u); return; }
    if (!this.has(u, SHOW[w.kind])) u.statuses.push({ id: SHOW[w.kind], turns: 99, value: w.left }); // (torn away by a dispel: it still gathers)
    const wor = u.wor || {};
    if (wor.communion && u.mp < u.maxMp) u.mp = Math.min(u.maxMp, u.mp + Math.max(1, Math.round(u.maxMp * wor.communion)));
    if (wor.devout && u.hp < u.maxHp) this.heal(u, Math.max(1, Math.round(u.maxHp * wor.devout)), u, true);
    if (w.kind === 'prayer') {
      if (wor.patient && w.paid && u.mp < u.maxMp) u.mp = Math.min(u.maxMp, u.mp + Math.max(1, Math.round(w.paid * wor.patient)));
      if (wor.hallowGround) {
        const dmg = { kind: 'spell', school: 'worship', base: 3, power: wor.hallowGround, stat: 'matk', dtype: this.lightOf(u), sure: true };
        for (const f of this.units.filter((v) => v.alive && this.hostile(u, v) && cheb(v.x, v.z, u.x, u.z) <= 1)) {
          if (!u.alive || this.state !== 'active') break;
          this.emit({ type: 'text', text: `The ground round ${u.name}'s knees burns ${f.name}. (${this.lightOf(u) === 'holy' ? 'Hallowed Ground' : 'Ashen Ground'})` });
          this.strike(u, f, dmg, 'sp_hallowed_ground', { physical: false });
        }
      }
    }
    if (!u.alive || !u.worship || this.state !== 'active') return;
    w.left--;
    const st = this.stat(u, SHOW[w.kind]); if (st) st.value = w.left;
    if (w.left <= 0) { this.landWorship(u); return; }
    u.acted = true;
    if (w.kind === 'prayer') { u.moved = true; u.extraMove = 0; }
    this.emit({ type: 'callout', uid: u.uid, label: w.kind === 'prayer' ? 'Praying' : 'Chanting',
      text: `${u.name} ${w.kind === 'prayer' ? 'kneels on in prayer' : 'sings and dances on'}: ${ab.name} lands ${w.left > 1 ? `in ${w.left} turns` : 'at the start of their next turn'}.` });
  },
  // Choir of Heaven: while it sings on, the foes round the Spiritualist are struck at the start of each of their turns.
  choirTick(u) {
    const st = this.stat(u, 'choir');
    if (!st || !u.alive) return;
    const dmg = { kind: 'spell', school: 'worship', base: st.value || 0, power: 0, stat: 'matk', dtype: this.lightOf(u), sure: true };
    for (const f of this.units.filter((v) => v.alive && this.hostile(u, v) && cheb(v.x, v.z, u.x, u.z) <= (st.r || 4))) {
      if (!u.alive || this.state !== 'active') break;
      this.strike(u, f, dmg, 'sp_choir', { physical: false });
    }
  },

  // ------------------------------------------------------------------ landing
  // (the prayer or chant is the Spiritualist's attack: those it harms can answer it, as any attack, once it has landed)
  landWorship(u) { return this.withCounters(u, ABILITIES[u.worship?.id], () => this.landWorshipNow(u)); },
  landWorshipNow(u) {
    const w = u.worship, ab = ABILITIES[w.id];
    this.endWorship(u);
    const wor = u.wor || {};
    // a capstone's numbers are what it says: its three turns are its price, not a multiplier
    const L = this.worshipLanding(u, w.id, w.n), k = L.k;
    this.wl = L;
    try {
      const aim = this.worshipAim(u, ab, w);
      this.emit({ type: 'act', uid: u.uid, ability: w.id, tx: aim.x, tz: aim.z, tuid: aim.t?.uid, anim: 'cast', worship: w.kind, land: true,
        text: `${u.name}'s ${w.kind} lands: ${ab.name}${ab.fixed ? '' : ` (gathered ${w.n} turn${w.n > 1 ? 's' : ''}, ×${+k.toFixed(2)})`}.` });
      if (aim.none) this.emit({ type: 'text', text: `${ab.name} finds nobody ${aim.none}.` });
      else this.worshipResolve(u, ab, w, L, aim);
    } finally { this.wl = null; }
    if (wor.echo) u.echo = wor.echo;
    if (wor.fulfil && w.n >= 3 && u.alive) {
      const g = Math.min(u.maxMp - u.mp, Math.round(u.maxMp * wor.fulfil));
      if (g > 0) { u.mp += g; this.emit({ type: 'text', uid: u.uid, text: `${u.name} is filled again: +${g} MP. (Fulfilment)` }); }
    }
    this.checkEnd();
  },
  // Where it lands and on whom: one followed (or another in reach, if they are gone), the marked spot, or round u.
  worshipAim(u, ab, w) {
    const [, R] = this.abilityRange(u, ab);
    if (ab.target === 'self' || ab.everyone) return { x: u.x, z: u.z };
    if (ab.target === 'cell') return { x: w.tx, z: w.tz };
    if (ab.revive) {
      if (this.fallenAt(u, w.tx, w.tz)) return { x: w.tx, z: w.tz };
      const c = this.reviveCells(u, ab, u.x, u.z)[0];
      return c ? { x: c[0], z: c[1] } : { x: w.tx, z: w.tz, none: 'fallen to raise' };
    }
    const foe = ab.target === 'enemy';
    let t = this.units.find((v) => v.uid === w.tuid && v.alive);
    if (t && (foe ? this.hostile(u, t) : !this.hostile(u, t))) return { x: t.x, z: t.z, t };
    // gone (or turned): another in reach. A foe nearest where the first one was; the friend worst hurt.
    const near = this.units.filter((v) => v.alive && v.side !== 'neutral' && (foe ? this.hostile(u, v) : !this.hostile(u, v)) && cheb(v.x, v.z, u.x, u.z) <= R && !(foe && this.has(v, 'hidden') && cheb(v.x, v.z, u.x, u.z) > 1));
    t = foe ? near.sort((a, b) => cheb(a.x, a.z, w.tx, w.tz) - cheb(b.x, b.z, w.tx, w.tz) || a.hp - b.hp)[0] : near.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!t) return { x: w.tx, z: w.tz, none: foe ? 'to strike' : 'to tend' };
    this.emit({ type: 'text', text: `The ${w.kind} turns to ${t.name}.` });
    return { x: t.x, z: t.z, t };
  },
  // The statuses it leaves, as numbers: 'c' turns by charge, 'W0.06' a share of Worship power, buffs by charge.
  worshipStatuses(u, list, L) {
    const W = this.spellPower(u, { school: 'worship' });
    return (list || []).map(([sid, ch, turns, val]) => [sid, ch, turns === 'c' ? L.turns : turns,
      typeof val === 'string' && val[0] === 'W' ? Math.max(1, Math.round(W * +val.slice(1))) : typeof val === 'number' ? Math.round(val * L.buff * 1000) / 1000 : val]);
  },
  worshipResolve(u, ab, w, L, aim) {
    const P = this.spellPower(u, ab); // Worship power, Empowered and with Rapture (this.wl)
    const amt = (o) => Math.max(1, Math.round(((o.base || 0) + (o.power || 0) * P) * L.k));
    const list = [...(ab.status || [])];
    for (const [m, more] of Object.entries(ab.chargeStatus || {})) if (w.n >= +m) list.push(...more);
    const sts = this.worshipStatuses(u, list, L);
    const LA = { ...ab, status: sts }; // the ability as it lands (statusOdds and attackCalc read it)
    const friend = (v) => v.alive && v.side !== 'neutral' && !this.hostile(u, v);
    const foe = (v) => v.alive && this.hostile(u, v);
    // ---- Miracle: everyone whole, every ailment gone, every fallen friend back on their feet
    if (ab.miracle) {
      for (const c of [...this.corpses]) if (c.side === u.side && this.fallenAt(u, c.x, c.z)) this.revive(u, { revive: 0.5 }, c.x, c.z);
      for (const t of this.units.filter(friend)) { this.worshipCleanse(t, 99); this.worshipMend(u, t, t.maxHp, true); }
      return;
    }
    // ---- raising the fallen
    if (ab.revive) {
      const v = this.fallenAt(u, aim.x, aim.z), share = ab.revive[w.n - 1] ?? ab.revive[0];
      if (!v || !this.revive(u, { revive: share }, aim.x, aim.z)) { this.emit({ type: 'text', text: `${ab.name} finds nobody to raise.` }); return; }
      if (ab.grace) this.applyStatus(u, v, 'grace', 1, ab.grace.turns, amt(ab.grace), LA);
      return;
    }
    // ---- who it falls on
    let pool;
    if (ab.everyone) pool = this.units.filter((v) => v.alive);
    else if (ab.target === 'self') pool = this.units.filter((v) => v.alive && cheb(v.x, v.z, u.x, u.z) <= this.worshipAoe(u, ab));
    else if (ab.target === 'cell') pool = this.units.filter((v) => v.alive && cheb(v.x, v.z, aim.x, aim.z) <= (ab.aoe || 0));
    else pool = aim.t ? [aim.t] : [];
    const friends = pool.filter(friend), foes = pool.filter(foe);
    // ---- the ground made sanctuary
    if (ab.sanctuary) {
      const cells = this.area(u, w.id, aim.x, aim.z);
      this.addGround(cells, 'sanctuary', L.turns, u);
      for (const [x, z] of cells) { const g = this.groundAt(x, z); if (g?.type === 'sanctuary') g.dr = ab.sanctuary.dr; }
      this.emit({ type: 'text', text: `The ground round the mark is made sanctuary: ${u.name}'s side takes ${Math.round(ab.sanctuary.dr * 100)}% less harm on it.` });
      return;
    }
    // ---- a chant for both sides
    if (ab.both) {
      const B = ab.both;
      for (const t of friends) {
        if (B.cleanse) this.worshipCleanse(t, 99);
        if (B.heal) this.worshipMend(u, t, amt(B.heal));
        if (B.grace) this.applyStatus(u, t, 'grace', 1, B.grace.turns, amt(B.grace), LA);
      }
      const H = B.harm && { kind: 'spell', school: 'worship', base: B.harm.base, power: B.harm.power, stat: 'matk', dtype: B.harm.dtype || 'holy', sure: true };
      const fs = this.worshipStatuses(u, B.foeStatus, L);
      for (const t of foes) {
        if (H && (!B.harmTags || B.harmTags.some((g) => t.tags.includes(g)))) this.strike(u, t, H, w.id, { physical: false });
        if (t.alive) for (const [sid, ch, turns, val] of fs) this.applyStatus(u, t, sid, ch, turns, val, LA);
      }
      return;
    }
    // ---- for friends: mending, grace, a barrier, a cleansing, a blessing, an intercession; a choir that sings on
    const forFriends = ab.kind === 'heal' || ab.kind === 'buff';
    if (forFriends) {
      for (const t of friends) {
        if (ab.cleanseN) this.worshipCleanse(t, ab.cleanseN[w.n - 1] ?? 1);
        if (ab.chargeCleanse && w.n >= ab.chargeCleanse) this.worshipCleanse(t, 99);
        if (ab.power || ab.base) this.worshipMend(u, t, amt(ab));
        if (ab.grace) this.applyStatus(u, t, 'grace', 1, ab.grace.turns, amt(ab.grace), LA);
        if (ab.shield) this.applyStatus(u, t, 'shield', 1, L.turns, amt(ab.shield), LA);
        if (ab.intercede) this.applyStatus(u, t, 'intercede', 1, ab.intercede[w.n - 1] ?? 1, 0, LA);
        for (const [sid, ch, turns, val] of sts) this.applyStatus(u, t, sid, ch, turns, val, LA);
      }
      if (ab.choir) {
        this.unstat(u, 'choir');
        u.statuses.push({ id: 'choir', turns: ab.choir.turns, value: amt(ab.choir), r: this.worshipAoe(u, ab), src: u.uid, fresh: this.cur === u });
        this.emit({ type: 'status', uid: u.uid, status: 'choir', text: `A choir that is not there sings on round ${u.name}.` });
      }
      return;
    }
    // ---- against foes: holy fire, binding, a weakening, a draining, a banishing
    for (const t of foes) {
      if (!u.alive || this.state !== 'active') break;
      if (ab.banish && (DARK(t) || t.summoner) && !t.boss && !this.bearsWorldItem(t) && t.hp < t.maxHp * (ab.banish[w.n - 1] ?? ab.banish[0])) {
        this.emit({ type: 'callout', uid: t.uid, label: 'Banished', text: `${t.name} is cast out of the world.` });
        t.undying = 0;
        this.damage(t, t.hp + 999, 'true', u, { execute: true });
        continue;
      }
      if (ab.power && ab.stat) {
        const dealt = this.strike(u, t, LA, w.id, { physical: false });
        if (dealt == null) continue;
      }
      if (ab.drain && t.alive) {
        const f = Math.min(1, ab.drain * L.k), m = Math.min(t.mp, Math.round(t.maxMp * f)), s = Math.min(t.sp, Math.round(t.maxSp * f));
        t.mp -= m; t.sp -= s;
        if(t.insideFrame && t.mp<=0 && drains(this,t))eject(this,t,true);
        if (m || s) this.emit({ type: 'text', uid: t.uid, text: `${t.name} loses ${[m && `${m} MP`, s && `${s} SP`].filter(Boolean).join(' and ')} to shame.` });
      }
      if (t.alive) for (const [sid, ch, turns, val] of sts) this.applyStatus(u, t, sid, ch, turns, val, LA);
    }
  },
  // Healing from a prayer or chant: it mends the living and the dead alike. With Overflowing Grace, half of what spills
  // past full health becomes a barrier (up to 30% of their HP, with any barrier they have).
  worshipMend(u, t, amount, exact = false) {
    if (!t.alive) return 0;
    const a = exact ? Math.round(amount) : Math.max(1, Math.round(amount * this.rng.range(0.95, 1.05)));
    const got = this.heal(t, a, u);
    if (u.kind === 'char') u.deeds.healed = (u.deeds.healed || 0) + got;
    if (u.wor?.overflow && a > got && !u.traits?.has('overheal')) {
      const sh = this.stat(t, 'shield'), ward = Math.min(Math.round((a - got) * 0.5), Math.round(t.maxHp * 0.3) - (sh?.value || 0));
      if (ward > 0) {
        if (sh) { sh.value += ward; sh.turns = Math.max(sh.turns, 3); } else t.statuses.push({ id: 'shield', turns: 3, value: ward, src: u.uid });
        this.emit({ type: 'ward', uid: t.uid, amount: ward, text: `Grace overflows into a barrier round ${t.name} (${ward}).` });
      }
    }
    return got;
  },
  // Lift up to n of t's ailments, the worst first.
  worshipCleanse(t, n) {
    const gone = [];
    for (const id of CLEANSE) {
      if (gone.length >= n) break;
      if (this.has(t, id)) { this.unstat(t, id); gone.push(STATUS_NAMES[id]?.toLowerCase() || id); }
    }
    if (gone.length) this.emit({ type: 'text', uid: t.uid, text: `${t.name} is freed: ${gone.join(', ')}.` });
    return gone.length;
  },

  // Who it would touch, for the battle view's forecast: foes only for a blow or a hex, friends only for a blessing.
  worshipTouches(u, ab, t) {
    if (!t?.alive || t.side === 'neutral') return false;
    if (ab.both) return true;
    const foe = this.hostile(u, t);
    return ab.kind === 'heal' || ab.kind === 'buff' ? !foe : foe;
  },
  // ------------------------------------------------------------------ while it gathers (combat.js asks)
  // Damage taken: kneeling (Kneeling Ward), kneeling beside one (Shelter of the Kneeling), standing on sanctuary.
  worshipGuard(t) {
    let k = 1;
    const g = this.groundAt(t.x, t.z);
    if (g?.type === 'sanctuary' && g.side === t.side) k *= 1 - (g.dr || 0.3);
    if (!this.worshipN) return k;
    if (t.worship?.kind === 'prayer' && t.wor?.kneel) k *= 1 - t.wor.kneel;
    for (const v of this.units) if (v !== t && v.alive && v.worship?.kind === 'prayer' && v.wor?.shelter && v.side === t.side && cheb(v.x, v.z, t.x, t.z) <= 1) { k *= 1 - v.wor.shelter; break; }
    return k;
  },
  // Accuracy: a dancer's rhythm for friends near, a joyful noise for foes near.
  worshipAcc(u) {
    if (!this.worshipN) return 0;
    let a = 0;
    for (const v of this.units) {
      if (!v.alive || v.worship?.kind !== 'chant' || !v.wor) continue;
      const d = cheb(v.x, v.z, u.x, u.z);
      if (v.wor.rhythm && d <= 3 && v.side === u.side) a += v.wor.rhythm;
      if (v.wor.noise && d <= 2 && this.hostile(v, u)) a -= v.wor.noise;
    }
    return a;
  },
  // Damage dealt: the Chorus of a dancer near.
  worshipChorus(u) {
    if (!this.worshipN) return 0;
    for (const v of this.units) if (v.alive && v.worship?.kind === 'chant' && v.wor?.chorus && v.side === u.side && cheb(v.x, v.z, u.x, u.z) <= 3) return v.wor.chorus;
    return 0;
  },
  // The marks of prayers gathering on the ground: [{x, z, r, uid, side, id}]
  worshipMarks() {
    const out = [];
    if (!this.worshipN) return out;
    for (const v of this.units) {
      const w = v.alive && v.worship, ab = w && ABILITIES[w.id];
      if (ab?.target === 'cell') out.push({ x: w.tx, z: w.tz, r: ab.aoe || 0, uid: v.uid, side: v.side, id: w.id, left: w.left, sanctuary: !!ab.sanctuary });
    }
    return out;
  },

  // ------------------------------------------------------------------ Auto (rpg/battleai.js asks)
  // What a gathering prayer or chant stands to do: what breaking it is worth to its foes (statusValue, actionValue).
  worshipStake(t) {
    const w = t?.worship;
    if (!w) return 0;
    const ab = ABILITIES[w.id], k = this.worshipLanding(t, w.id, w.n).k;
    const W = (t.s.worship || 0) * (1 + (t.wor?.rapture || 0));
    const one = ((ab.base || ab.grace?.base || ab.shield?.base || ab.both?.harm?.base || 6) + (ab.power || ab.grace?.power || ab.shield?.power || ab.both?.harm?.power || 0.3) * W) * k;
    const many = ab.everyone ? 3 : ab.aoe ? 2 : 1;
    return 4 + one * many * (ab.miracle ? 3 : 1) * 0.7;
  },
  // The chance, each turn it gathers, that a foe breaks it: foes that can stun, silence, frighten, charm, freeze or
  // put to sleep (or knock a kneeler down) and can reach u from where they stand.
  worshipRisk(u, C, kind, at = u) {
    let p = 0;
    for (const f of C.foes) {
      if (!f.alive || this.disabled(f)) continue;
      let R = 0;
      for (const id of f.abilities || []) {
        const a = ABILITIES[id];
        if (!a || (a.mp || 0) > f.mp || (a.sp || 0) > f.sp) continue;
        const breaks = (a.status || []).some(([s]) => BREAKS.has(s)) || (kind === 'prayer' && a.push);
        if (breaks) R = Math.max(R, typeof a.range === 'number' ? a.range + (a.aoe || 0) : f.s.range || 1);
      }
      if (kind === 'prayer' && f.kind === 'monster' && f.traits?.has('brute') && !f.s.ranged) R = Math.max(R, 1);
      if (!R) continue;
      const d = cheb(f.x, f.z, at.x, at.z) - R - (this.has(f, 'root') ? 0 : this.moveRange(f));
      if (d <= 0) p += 0.3; else if (d <= 3) p += 0.12;
    }
    // where it could fall before it lands, it may not live to finish
    const dz = C.danger?.[this.idx(at.x, at.z)] || 0;
    if (dz >= u.hp) p += 0.35; else if (dz >= u.hp * 0.5) p += 0.15;
    if (u.wor?.unbroken && !u.unbrokenUsed) p *= 0.5;
    return clamp(p, 0, 0.9);
  },
  // Every prayer and chant u could begin this turn, valued per turn it takes (bestPlan): {x, z, id, tx, tz, v, charge}.
  // What one does when it lands does not depend on where it was begun from, except a chant's (it lands round the
  // dancer): so it is worked out once for each target and charge, and only the risk and the cost from each cell.
  worshipPlans(u, reach, C, start, ids) {
    const out = [], eff = new Map(), risk = new Map();
    const foeAt = (x, z, r) => C.foes.some((v) => cheb(v.x, v.z, x, z) <= r), friendAt = (x, z, r) => C.friends.some((v) => cheb(v.x, v.z, x, z) <= r);
    for (const id of ids) {
      const ab = ABILITIES[id];
      if (!ab?.worship) continue;
      const charges = this.worshipCharges(u, id).filter((c) => c.ok);
      if (!charges.length) continue;
      const here = ab.target === 'self' && !ab.everyone; // a chant round the dancer
      for (const n of reach) {
        if (ab.everyone && n !== start) continue; // the same from anywhere: from where u stands
        let cells = this.targetCells(u, id, n.x, n.z);
        if (ab.target === 'cell') cells = cells.filter(([x, z]) => (ab.sanctuary ? friendAt : foeAt)(x, z, ab.aoe || 0));
        if (here && !foeAt(n.x, n.z, this.worshipAoe(u, ab) + 2) && !(ab.kind === 'heal' || ab.kind === 'buff')) continue;
        for (const [tx, tz] of cells) {
          for (const ch of charges) {
            const key = id + '|' + (here ? n.x + ',' + n.z : tx + ',' + tz) + '|' + ch.n;
            let E = eff.get(key);
            if (E === undefined) { E = this.worshipValue(u, id, ab, n, tx, tz, ch.n, C, null); eff.set(key, E); }
            if (E <= 0) continue;
            const rk = ab.worship + '|' + n.x + ',' + n.z;
            let r = risk.get(rk);
            if (r === undefined) { r = this.worshipRisk(u, C, ab.worship, n); risk.set(rk, r); }
            const v = this.worshipValue(u, id, ab, n, tx, tz, ch.n, C, { E, risk: r });
            if (v > 0.5) out.push({ x: n.x, z: n.z, id, tx, tz, v, charge: ch.n, kneel: ab.worship === 'prayer', node: n });
          }
        }
      }
    }
    return out;
  },
  // What landing id gathered n turns is worth to u's side per turn spent on it, begun from cell `from`. With pre null,
  // only what it would do when it lands (worshipEffect, unweighed); with pre {E, risk}, that weighed by what may go
  // wrong before it lands and what it costs, per turn it takes.
  worshipValue(u, id, ab, from, tx, tz, n, C, pre) {
    if (pre) {
      const left = this.fightLeft(C);
      const rel = (1 - pre.risk) ** n * clamp(left / n, 0.25, 1) * 0.96 ** (n - 1); // what may change before it lands
      const cost = this.resourceCost(u, { mp: this.worshipCost(u, id, n) });
      return (pre.E * rel - cost) / n;
    }
    const ox = u.x, oz = u.z, was = this.wl;
    u.x = from.x; u.z = from.z;
    this.wl = this.worshipLanding(u, id, n);
    try { return this.worshipEffect(u, id, ab, tx, tz, n, this.wl, C); } finally { this.wl = was; u.x = ox; u.z = oz; }
  },
  // What the mark m (worshipMarks) would do to t if t stood in it when it lands.
  markHurt(m, t) {
    const v = this.units.find((x) => x.uid === m.uid), w = v?.worship, ab = w && ABILITIES[w.id];
    if (!ab?.power || !ab.stat) return 4;
    const was = this.wl;
    this.wl = this.worshipLanding(v, w.id, w.n);
    try { return Math.min(t.hp, this.expectedDamage(v, t, ab, w.id, false)) + (ab.status?.length ? 4 : 0); } finally { this.wl = was; }
  },
  // What it would do if it landed now (this.wl set), in the AI's coin (HP).
  worshipEffect(u, id, ab, tx, tz, n, L, C) {
    const P = this.spellPower(u, ab), amt = (o) => ((o.base || 0) + (o.power || 0) * P) * L.k;
    const list = [...(ab.status || [])];
    for (const [m, more] of Object.entries(ab.chargeStatus || {})) if (n >= +m) list.push(...more);
    const sts = this.worshipStatuses(u, list, L), LA = { ...ab, status: sts };
    const friend = (v) => v.alive && v.side !== 'neutral' && !this.hostile(u, v);
    const foe = (v) => v.alive && this.hostile(u, v);
    // foes see a mark and step out of it unless they are held; a chant's foes may come or go, and the dancer follows
    const stay = (t) => (ab.target === 'cell' ? (this.disabled(t) || this.has(t, 'root') ? 1 : C.friends.some((f) => cheb(f.x, f.z, t.x, t.z) <= 1) && !t.s.ranged ? 0.55 : 0.35) ** ((n + 1) / 2) : ab.target === 'self' && !ab.everyone ? 0.8 : 1);
    const cleanseV = (t, m) => { let s = 0, c = 0; for (const id2 of CLEANSE) { if (c >= m) break; const st = this.stat(t, id2); if (st) { c++; s += (st.value || 4) * st.turns + (['stun', 'sleep', 'frozen', 'charm'].includes(id2) ? this.dps(t) * 1.2 : id2 === 'fear' || id2 === 'silence' ? this.dps(t) * 0.6 : 0); } } return s; };
    const graceV = (t, g, turns) => this.healValue(u, t, g * Math.min(turns, 3) * 0.7, C);
    if (ab.miracle) {
      let s = 0;
      for (const t of C.friends) s += this.healValue(u, t, t.maxHp, C) + cleanseV(t, 99);
      for (const c of this.corpses) if (c.side === u.side && this.fallenAt(u, c.x, c.z)) s += this.actionValue(u, id, { kind: 'heal', revive: 0.5, target: 'ally' }, { x: u.x, z: u.z }, c.x, c.z, C);
      return s * 0.8;
    }
    if (ab.revive) return Math.max(0, this.actionValue(u, id, { kind: 'heal', revive: ab.revive[n - 1] ?? ab.revive[0], target: 'ally' }, { x: u.x, z: u.z }, tx, tz, C)) + (ab.grace ? 4 : 0);
    let pool;
    if (ab.everyone) pool = C.units;
    else if (ab.target === 'self') pool = C.units.filter((v) => cheb(v.x, v.z, u.x, u.z) <= this.worshipAoe(u, ab) + 1);
    else if (ab.target === 'cell') pool = C.units.filter((v) => cheb(v.x, v.z, tx, tz) <= (ab.aoe || 0));
    else { const t = this.unitAt(tx, tz); pool = t ? [t] : []; }
    const friends = pool.filter(friend), foes = pool.filter(foe);
    let s = 0;
    if (ab.sanctuary) {
      for (const t of friends) s += this.incoming(t, C) * ab.sanctuary.dr * Math.min(L.turns, this.fightLeft(C)) * 0.6;
      return s;
    }
    if (ab.both) {
      const B = ab.both;
      for (const t of friends) s += (B.cleanse ? cleanseV(t, 99) : 0) + (B.heal ? this.healValue(u, t, amt(B.heal), C) : 0) + (B.grace ? graceV(t, amt(B.grace), B.grace.turns) : 0);
      const H = B.harm && { kind: 'spell', school: 'worship', base: B.harm.base, power: B.harm.power, stat: 'matk', dtype: B.harm.dtype || 'holy', sure: true };
      const fs = this.worshipStatuses(u, B.foeStatus, L);
      for (const t of foes) {
        let v = 0;
        if (H && (!B.harmTags || B.harmTags.some((g) => t.tags.includes(g)))) { const e = this.expectedDamage(u, t, H, id, false); v += Math.min(e, t.hp) + (e >= t.hp ? 12 + this.dps(t) * 2 : 0); }
        for (const [sid, ch, turns, val] of fs) v += this.statusValue(u, t, sid, ch, turns, val, C, LA);
        s += v * stay(t);
      }
      return s;
    }
    if (ab.kind === 'heal' || ab.kind === 'buff') {
      for (const t of friends) {
        let v = 0;
        if (ab.cleanseN) v += cleanseV(t, ab.cleanseN[n - 1] ?? 1);
        if (ab.chargeCleanse && n >= ab.chargeCleanse) v += cleanseV(t, 99);
        if (ab.power || ab.base) v += this.healValue(u, t, amt(ab), C);
        if (ab.grace) v += graceV(t, amt(ab.grace), ab.grace.turns);
        if (ab.shield) v += this.statusValue(u, t, 'shield', 1, L.turns, Math.round(amt(ab.shield)), C, LA);
        if (ab.intercede) { const inc = this.incoming(t, C); v += inc >= t.hp * 0.8 ? 12 + this.dps(t) * 2 + (t.isPlayer ? 20 : 0) : inc >= t.hp * 0.5 ? 6 : 0.5; }
        for (const [sid, ch, turns, val] of sts) v += this.statusValue(u, t, sid, ch, turns, val, C, LA);
        if (ab.choir && t === u) v += foes.length * amt(ab.choir) * 0.6 * Math.min(ab.choir.turns, this.fightLeft(C));
        s += v * (ab.target === 'self' && !ab.everyone && t !== u ? 0.85 : 1);
      }
      if (ab.choir) s += C.foes.filter((f) => cheb(f.x, f.z, u.x, u.z) <= this.worshipAoe(u, ab)).length * amt(ab.choir) * 0.5 * Math.min(ab.choir.turns, this.fightLeft(C));
      return s;
    }
    for (const t of foes) {
      let v = 0;
      if (ab.banish && (DARK(t) || t.summoner) && !t.boss && t.hp < t.maxHp * (ab.banish[n - 1] ?? ab.banish[0])) v = t.hp + 12 + this.dps(t) * 2;
      else if (ab.power && ab.stat) {
        const e = this.expectedDamage(u, t, LA, id, false);
        v += Math.min(e, t.hp) + (e >= t.hp * 0.95 ? 12 + this.dps(t) * 2 + (t.boss ? 30 : 0) : 0);
        for (const [sid, ch, turns, val] of sts) v += this.statusValue(u, t, sid, ch, turns, val, C, LA) * (e >= t.hp ? 0 : 1);
      } else for (const [sid, ch, turns, val] of sts) v += this.statusValue(u, t, sid, ch, turns, val, C, LA);
      if (ab.drain) v += (t.maxMp ? this.foeOutput(t, C) * 0.15 : 0) * Math.min(1, ab.drain * L.k * 3);
      v *= clamp(1 + this.threat(u, t) / 80, 0.5, 2);
      s += v * stay(t);
    }
    return s;
  },
  // On a turn a chant dances on: the cell where it would do the most when it lands, and is safe enough.
  aiChantStep(u, C) {
    const w = u.worship, ab = w && ABILITIES[w.id];
    if (!ab || !this.canMove(u)) return;
    const L = this.worshipLanding(u, w.id, w.n);
    const ox = u.x, oz = u.z, was = this.wl;
    let best = null, bs = -Infinity;
    this.wl = L;
    try {
      for (const n of this.reachable(u).values()) {
        u.x = n.x; u.z = n.z;
        const s = this.worshipEffect(u, w.id, ab, n.x, n.z, w.n, L, C) * (w.left <= 1 ? 1 : 0.6) + this.posValue(u, n, C) - n.cost * 0.1;
        if (s > bs) { bs = s; best = n; }
      }
    } finally { this.wl = was; u.x = ox; u.z = oz; }
    if (best && (best.x !== u.x || best.z !== u.z)) this.move(u, best.x, best.z);
  },
};
