// Hellsing the Revenant in battle (this game's own; what his arts say and their numbers: data/hellsing.js). A mixin on
// Battle (rpg/combat.js), like Trap Trick's (rpg/trickery.js): his step through his own blood, the chains, the blood on
// the field that answers to him, the other half let out (Eclipse Form) and what it costs, the death that does not take,
// and Purgatory: the way down, the gate, and the whole of it brought up over the field, with what crawls out of it: foes
// first, and whoever is nearest when it can reach none. An ability of his that needs any of this says so with `hs`.
import { ABILITIES } from '../data/abilities.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS, rootOf } from '../data/items.js';
import { unitFromMonsterLate } from './latemon.js';
import { clamp } from '../core/math.js';
import { BLOODSENSE, CRIMSON, DENIED, SANGUINE as SG, ECLIPSE as EC, ECLIPSE_SWAP, REQUIEM as RQ, INTO, WRETCHES, PURGATORY as PG, GATE } from '../data/hellsing.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const ILLS = ['poison', 'burn', 'bleed', 'fester', 'rot', 'feudwound'];
const DOWN = new Set(['stun', 'sleep', 'frozen', 'shutdown']);
const BACK = Object.fromEntries(Object.entries(ECLIPSE_SWAP).map(([a, b]) => [b, a]));
const bloodless = (t) => t.immune?.includes('bleed') || t.tags?.includes('construct');

export const Revenant = {
  hsHas(u, id) { return !!u.passives?.includes(id); },
  // the relic that keeps the Thirst off him (data/hellsing.js; the item says calms)
  hsCalm(u) { return Object.values(u.ref?.equip || {}).some((id) => id && ITEMS[rootOf(id)]?.calms); },

  // ---------------------------------------------------------------- the engine's hooks
  // a turn begins (combat.js startTurn, after its burns and regeneration)
  hsStartTurn(u) {
    if (this.hsDom) { this.hsDomTurn(u); if (!u.alive || this.state !== 'active') return; }
    if (u.below) this.hsUp(u);
    // Between Two Bloods (a dhampir's unique race passive): a quarter of the death dealt to him comes back as life
    if (u.otherHalf) { const n = Math.round(u.otherHalf); u.otherHalf = 0; if (u.alive && n > 0 && u.hp < u.maxHp) { const got = this.heal(u, n, u, true); if (got) this.emit({ type: 'text', uid: u.uid, text: `The other half of ${u.name} feeds on it: ${got} HP back. (Between Two Bloods)` }); } }
    if (!u.alive || this.state !== 'active') return;
    if (this.hsHas(u, 'bloodsense') && !u.stowed) for (const v of this.units) if (v.alive && !v.stowed && this.hostile(u, v) && this.has(v, 'hidden') && cheb(u.x, u.z, v.x, v.z) <= BLOODSENSE.find) {
      this.unstat(v, 'hidden');
      this.emit({ type: 'callout', uid: v.uid, label: 'Bloodsense', text: `${u.name} hears ${v.name}'s heart: no longer hidden. (Bloodsense)` });
    }
    if (u.ecl && this.has(u, 'eclform')) { // Eclipse Form is counted in rounds of the battle, not in his turns
      const st = u.statuses.find((s) => s.id === 'eclform');
      if (this.round >= st.over) this.hsWane(u); else st.turns = Math.min(99, st.over - this.round);
    }
    if (u.thirst) {
      u.thirst = false;
      if (!this.hsCalm(u)) this.hsTurn(u, 'The Thirst', (v) => (v.side === u.side ? `The Thirst has ${u.name}, and ${v.name} is the nearest thing with a pulse.` : `The Thirst has ${u.name}. ${v.name} is the nearest, and that is as well.`));
      else this.emit({ type: 'text', uid: u.uid, text: `The Thirst rises in ${u.name}, and the pendant at his throat goes warm, and it passes. (Pendant of the Last Dawn)` });
    }
    // what crawled out of Purgatory forgets whose side it is on, on a turn when it can reach no foe
    const tr = u.treach ?? (u.summoner ? MONSTERS[u.mid]?.treach : 0);
    if (tr && !this.has(u, 'charm') && this.rng.chance(tr) && !this.hsInReach(u)) this.hsTurn(u, 'Treachery', (v) => (v.side === u.side ? `${u.name} forgets whose side it is on, and turns on ${v.name}!` : ''));
  },
  // whether u could strike a foe this turn: from some cell it can walk to, with a blow of its own
  hsInReach(u) {
    const foes = this.foesOf(u), ids = ['attack', ...u.abilities.filter((id) => ABILITIES[id]?.target === 'enemy' && (u.cds?.[id] || 0) <= 1)];
    if (!foes.length) return false;
    for (const c of this.reachable(u).values()) for (const id of ids) if (this.targetCells(u, id, c.x, c.z).length) return true;
    return false;
  },
  // it goes for whoever stands nearest, friend or foe, for this one turn
  hsTurn(u, label, say) {
    let n = null, nd = 1e9;
    for (const v of this.units) {
      if (v === u || !v.alive || v.stowed || v.prop) continue;
      const d = cheb(u.x, u.z, v.x, v.z) + (Math.abs(u.x - v.x) + Math.abs(u.z - v.z)) * 0.01;
      if (d < nd) { nd = d; n = v; }
    }
    if (!n) return;
    const own = n.side === u.side;
    if (own) u.statuses.push({ id: 'charm', turns: 1, src: u.uid, turncoat: true, held: true });
    u.statuses = u.statuses.filter((s) => s.id !== 'taunt'); u.statuses.push({ id: 'taunt', turns: 1, src: n.uid });
    const text = say(n);
    if (own || label !== 'Treachery') this.emit({ type: 'callout', uid: u.uid, label, text });
  },
  // a turn ends: what Eclipse Form burns of him, and its end
  hsEndTurn(u) {
    if (!u.ecl || !u.alive) return;
    const n = Math.min(u.hp - 1, Math.max(1, Math.round(u.maxHp * EC.loss)));
    if (n > 0) { u.hp -= n; this.emit({ type: 'damage', uid: u.uid, amount: n, dtype: 'negative', src: u.uid, flank: 0, env: true, kill: false, text: `The Eclipse burns ${n} HP out of ${u.name}.` }); }
    if (!this.has(u, 'eclform')) this.hsWane(u);
  },
  // why he cannot use an art of his now (combat.js canUse)
  hsWhy(u, ab) {
    if (ab.form && !this.has(u, ab.form)) return 'Only in Eclipse Form';
    switch (ab.hs) {
      case 'step': if (this.has(u, 'dimlock')) return 'Space is locked'; return ab.form || u.hp > Math.ceil(u.maxHp * CRIMSON.hp) + 1 ? null : 'Not enough health';
      case 'into': return this.has(u, 'dimlock') ? 'Space is locked' : null;
      case 'eclipse': return u.ecl ? 'Already changed' : null;
      case 'gate': return this.hsLoose(u) >= WRETCHES.most ? 'Too many summons' : null;
      case 'purgatory': return this.hsDom?.side === u.side ? 'Purgatory is here already' : null;
    }
    return null;
  },
  hsLoose(u) { return this.units.filter((v) => v.alive && v.summoner === u.uid).length; },
  // the cells an art of his can be aimed at (null: the usual rules, combat.js targetCells)
  hsTargets(u, id, ab, fx, fz) {
    if (ab.hs === 'into' || ab.hs === 'gate') {
      const out = ab.hs === 'into' ? [[fx, fz]] : [], r = ab.range;
      for (let z = fz - r; z <= fz + r; z++) for (let x = fx - r; x <= fx + r; x++) if ((x !== fx || z !== fz) && this.inside(x, z) && this.free(x, z)) out.push([x, z]);
      return out;
    }
    if (ab.hs === 'step') {
      const out = [];
      for (const v of this.units) if (v.alive && !v.stowed && !v.prop && this.hostile(u, v) && cheb(fx, fz, v.x, v.z) <= ab.range && !this.has(v, 'hidden') && !this.uqBarred(u, v) && this.hsBehind(u, v)) out.push([v.x, v.z]);
      return out;
    }
    return null;
  },
  // the free cell at a foe's back, or the nearest thing to one
  hsBehind(u, t) {
    const free = (x, z) => this.free(x, z, u) && Math.abs(this.h(x, z) - this.h(t.x, t.z)) <= 4;
    const bx = -t.fx || 0, bz = -t.fz || 0;
    const L = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].filter(([x, z]) => free(t.x + x, t.z + z));
    if (!L.length) return null;
    L.sort((a, b) => (b[0] * bx + b[1] * bz) / Math.hypot(...b) - (a[0] * bx + a[1] * bz) / Math.hypot(...a));
    return [t.x + L[0][0], t.z + L[0][1]];
  },
  // what Bloodsense, Purgatory and Eclipse Form do to a blow (combat.js attackCalc)
  hsAcc(u, t) { return (this.hsSmells(u, t) ? BLOODSENSE.acc : 0) - (this.hsDom && this.hsLost(u) ? PG.acc : 0); },
  hsCrit(u, t) { return this.hsSmells(u, t) ? BLOODSENSE.crit : 0; },
  hsSmells(u, t) { return this.hsHas(u, 'bloodsense') && (this.has(t, 'bleed') || t.hp < t.maxHp * BLOODSENSE.under); },
  // the harm his holy arts and silver do while the other half is out
  hsKind(u, dtype) { return dtype === 'holy' && u.ecl ? 'negative' : dtype; },
  // a heal that does not take on him (combat.js heal): in Eclipse Form only blood does
  hsShut(t) { return !!t.ecl && !this.hsBlood; },
  // what keeps him up when he should have died (combat.js holdsOn): Purgatory first, then his own refusal
  hsSave(t) {
    if (this.hsDom?.uid === t.uid && !t.stowed) { // (every time he brings it: the owner's rule)
      t.hp = Math.max(1, Math.round(t.maxHp * PG.up));
      t.statuses = t.statuses.filter((s) => !ILLS.includes(s.id));
      this.emit({ type: 'callout', uid: t.uid, label: 'Spat back out', text: `Purgatory takes one look at ${t.name}, and spits him back into the world of the living.` });
      this.hsDomEnd('The red moon goes out, and the field is only a field again. (Purgatory ends)');
      this.emit({ type: 'revive', uid: t.uid, src: t.uid, x: t.x, z: t.z, amount: t.hp, stood: true, label: 'Purgatory', text: `${t.name} gets up with ${t.hp} HP.` });
      return true;
    }
    if (!this.hsHas(t, 'death_denied') || t.denied || t.stowed) return false;
    t.denied = true;
    const full = t.maxHp;
    t.maxHp = Math.max(1, Math.round(full * (1 - DENIED.cost))); t.hp = Math.max(1, Math.round(full * DENIED.hp));
    t.statuses = t.statuses.filter((s) => !ILLS.includes(s.id));
    t.statuses.push({ id: 'intercede', turns: 1 });
    this.emit({ type: 'callout', uid: t.uid, label: 'Death Denied', text: `${t.name} should have died there. ${t.name} has done that before, and gets up. (Death Denied: full HP ${full} → ${t.maxHp})` });
    this.emit({ type: 'revive', uid: t.uid, src: t.uid, x: t.x, z: t.z, amount: t.hp, stood: true, label: 'Death Denied', text: null });
    for (const v of [...this.units]) if (v !== t && v.alive && !v.stowed && !v.boss && this.hostile(v, t) && cheb(v.x, v.z, t.x, t.z) <= 1) this.push(t, v, 1);
    return true;
  },
  // someone falls while Purgatory stands: something else gets up beside them (combat.js kill)
  hsKill(t) {
    if (t.ecl) {
      t.lost = true; this.hsRevert(t); // (combat.js holdsOn, fallenAt)
      this.emit({ type: 'callout', uid: t.uid, label: 'Gone with the Eclipse', text: `${t.name} fell with the other half out, and there is nobody left to get up. Nothing can bring him back in this battle. (Eclipse Form)` });
    }
    const D = this.hsDom;
    if (!D || t.uid === D.uid || t.summoner || t.prop || t.dissolved || !this.hsDomLive()) return;
    this.hsLet(D, 'purgatory_wretch', [t.x, t.z], { lvl: Math.max(1, Math.round(t.lvl * PG.of)), treach: 1, text: `What gets up beside ${t.name} is not ${t.name}.` });
  },

  // ---------------------------------------------------------------- his arts (combat.js actNow, after their costs)
  hsAct(u, id, ab, tx, tz, sneak) {
    const t = this.unitAt(tx, tz), blow = { ...ab, hs: null };
    switch (ab.hs) {
      case 'step': {
        const at = t && this.hsBehind(u, t);
        if (!at) return;
        if (!ab.form) { const n = Math.min(u.hp - 1, Math.max(1, Math.round(u.maxHp * CRIMSON.hp))); u.hp -= n; this.emit({ type: 'text', uid: u.uid, text: `${u.name} pays ${n} HP of blood for it.` }); }
        if (u.mount) this.dismount(u);
        u.x = at[0]; u.z = at[1]; u.fx = Math.sign(t.x - u.x); u.fz = Math.sign(t.z - u.z);
        this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z, fx: 'blood', text: `${u.name} is red mist, and then is behind ${t.name}.` });
        this.tkLand(u);
        if (!u.alive) return;
        u.knNext = Math.max(u.knNext || 0, CRIMSON.next);
        if (!bloodless(t)) this.applyStatus(u, t, 'bleed', ab.form ? 0.9 : 0.6, 2, 'best0.08', { ...blow, quiet: true });
        return;
      }
      case 'chains': {
        const caught = this.units.filter((v) => v.alive && !v.stowed && this.hostile(u, v) && cheb(v.x, v.z, tx, tz) <= ab.aoe);
        for (const v of caught) this.resolveOn(u, v, blow, id, sneak);
        const mid = ab.form ? { x: u.x, z: u.z } : { x: tx, z: tz };
        // the nearest first, so that nobody is stopped by the back of the one in front
        for (const v of caught.filter((w) => w.alive).sort((a, b) => cheb(a.x, a.z, mid.x, mid.z) - cheb(b.x, b.z, mid.x, mid.z))) {
          if (!ab.form && (v.tags.includes('undead') || v.tags.includes('demon'))) { this.applyStatus(u, v, 'silence', 0.8, 1, 0, blow); this.applyStatus(u, v, 'fester', 0.8, 3, 0, blow); }
          if (!v.boss && !v.tags.includes('giant')) this.hsDrag(v, mid, ab.form ? 3 : 2);
        }
        return;
      }
      case 'sanguine': {
        let drunk = 0;
        for (const v of [...this.units]) {
          if (!v.alive || v.stowed || !this.hostile(u, v) || cheb(v.x, v.z, u.x, u.z) > ab.aoe) continue;
          if (bloodless(v)) { this.emit({ type: 'text', uid: v.uid, text: `There is no blood in ${v.name} to call.` }); continue; }
          const s = this.stat(v, 'bleed');
          if (!s) { this.applyStatus(u, v, 'bleed', 0.9, SG.bleed, 'best0.12', blow); continue; }
          const left = Math.round((s.value || 3) * s.turns);
          this.unstat(v, 'bleed');
          const r = Math.round((SG.base + SG.power * this.spellPower(u, blow)) * (1 + this.trainOf(u, blow)) * (u.ecl ? 1 + EC.dmg : 1) * this.rng.range(0.9, 1.1));
          drunk += this.damage(v, r + left, 'bleed', u, { spell: true, text: `${v.name}'s own blood turns on ${v.name}.` }) || 0;
          if (!u.alive) return;
        }
        if (drunk) this.drink(u, Math.round(drunk * SG.heal));
        this.applyStatus(u, u, 'shield', 1, 2, Math.round(u.maxHp * SG.shield), blow);
        return;
      }
      case 'eclipse': return this.hsWax(u);
      case 'requiem': {
        const n = Math.min(RQ.most, this.hsFallen());
        this.emit({ type: 'callout', uid: u.uid, label: 'Requiem', text: n ? `A bell tolls ${n === 1 ? 'once' : `${n} times`}, and ${n === 1 ? 'the one who fell here gets' : 'those who fell here get'} up to answer it.` : 'A bell tolls, and nobody has fallen here yet to answer it.' });
        for (const v of [...this.units]) {
          if (!v.alive || v.stowed || !this.hostile(u, v) || cheb(v.x, v.z, u.x, u.z) > ab.aoe) continue;
          if (v.tags.includes('undead') && !v.boss && v.lvl <= u.lvl - RQ.rest && !this.bearsWorldItem(v)) { this.endLife(v, u, { dtype: 'holy', text: `${v.name} hears the bell, and lies down, and is dead at last.` }); continue; }
          this.resolveOn(u, v, this.hsToll(u, v, blow, n), id, false);
          if (!u.alive) return;
        }
        return;
      }
      case 'into': {
        const n = Math.min(u.hp - 1, Math.max(1, Math.round(u.maxHp * INTO.toll)));
        if (n > 0) u.hp -= n;
        u.below = { x: tx, z: tz };
        this.emit({ type: 'text', uid: u.uid, text: `The ground opens for ${u.name} as it would for an old acquaintance, and closes again. Purgatory keeps ${n} HP for its trouble.` });
        this.emit({ type: 'hellmouth', uid: u.uid, x: u.x, z: u.z, way: 'in' });
        this.stow(u, u);
        return;
      }
      case 'gate': {
        const L = u.lvl || 1, W = GATE.map(([w]) => w(L)), sum = W.reduce((a, b) => a + b, 0);
        let k = this.rng.float() * sum, i = 0;
        while (i < GATE.length - 1 && (k -= W[i]) >= 0) i++;
        this.emit({ type: 'hellmouth', uid: u.uid, x: tx, z: tz, way: 'gate' });
        const room = WRETCHES.most - this.hsLoose(u);
        for (const who of GATE[i].slice(1, 1 + room)) this.hsLet({ uid: u.uid, side: u.side }, who, [tx, tz], { lvl: Math.max(1, Math.round(L * WRETCHES.of)), turns: WRETCHES.turns, own: u });
        return;
      }
      case 'purgatory': return this.hsOpen(u, ab);
    }
  },
  hsDrag(t, to, n) {
    const path = [[t.x, t.z]];
    let x = t.x, z = t.z;
    for (let i = 0; i < n; i++) {
      const nx = x + Math.sign(to.x - x), nz = z + Math.sign(to.z - z);
      if ((nx === x && nz === z) || !this.free(nx, nz) || (!t.flying && this.h(nx, nz) - this.h(x, z) > 2)) break;
      x = nx; z = nz; path.push([x, z]);
    }
    if (path.length < 2) return;
    if (t.mount) this.dismount(t);
    t.x = x; t.z = z;
    this.emit({ type: 'push', uid: t.uid, path, text: `The chains draw ${t.name} in.` });
    if (t.worship) this.worshipShaken(t, 'push');
    const r = this.carry(t, x, z); if (r) this.emit({ type: 'push', uid: r.uid, path });
    this.tkLand(t);
  },
  hsFallen() { return this.units.filter((v) => !v.alive && !v.summoner && !v.prop && !v.left).length; },
  // the Requiem as it falls on t: by how many answer it, and in the kind of harm t bears worse
  hsToll(u, t, ab, n) {
    const r = (d) => t.resist?.[d] ?? 1;
    return { ...ab, power: ab.power ?? RQ.power, base: RQ.base, dtype: r('negative') > r('holy') ? 'negative' : 'holy', hsMul: 1 + RQ.per * n, aoe: 0, target: 'enemy' };
  },

  // ---------------------------------------------------------------- Eclipse Form
  hsWax(u) {
    const s = u.s, was = { drain: s.drain || 0, extra: s.extra, holy: u.resist?.holy, abilities: u.abilities };
    u.ecl = was;
    s.move += EC.move; s.acc += EC.acc; s.eva += EC.eva; s.crit += EC.crit; s.drain = was.drain + EC.drain;
    if (s.extra?.[0] === 'holy') s.extra = ['negative', s.extra[1]];
    u.resist = { ...u.resist, holy: (was.holy ?? 1) * EC.holy };
    u.abilities = u.abilities.map((a) => ECLIPSE_SWAP[a] || a);
    u.statuses = u.statuses.filter((x) => x.id !== 'eclform'); u.statuses.push({ id: 'eclform', turns: EC.rounds, over: this.round + EC.rounds, src: u.uid });
    this.emit({ type: 'eclipse', uid: u.uid, on: true, text: `${u.name} takes a hand off the leash. (Eclipse Form)` });
    this.emit({ type: 'status', uid: u.uid, status: 'eclform', text: `${u.name}: Eclipse Form, ${EC.rounds} rounds.` });
  },
  // what it lent him, given back
  hsRevert(u) {
    const e = u.ecl, s = u.s;
    if (!e) return;
    u.ecl = null;
    s.move -= EC.move; s.acc -= EC.acc; s.eva -= EC.eva; s.crit -= EC.crit; s.drain = e.drain;
    if (e.extra?.[0] === 'holy' && s.extra?.[0] === 'negative') s.extra = e.extra;
    u.resist = { ...u.resist }; if (e.holy == null) delete u.resist.holy; else u.resist.holy = e.holy;
    u.abilities = u.abilities.map((a) => BACK[a] || a);
    this.unstat(u, 'eclform');
    this.emit({ type: 'eclipse', uid: u.uid, on: false });
  },
  hsWane(u) {
    this.hsRevert(u);
    u.statuses = u.statuses.filter((x) => x.id !== 'slow' && x.id !== 'atk_down');
    u.statuses.push({ id: 'slow', turns: EC.slow, src: u.uid }, { id: 'atk_down', turns: EC.weak, value: EC.weakBy, src: u.uid });
    u.thirst = true;
    this.emit({ type: 'callout', uid: u.uid, label: 'The Eclipse passes', text: `The light comes back, and it costs ${u.name}: Slowed and weakened for ${EC.slow} turns.` });
  },

  // ---------------------------------------------------------------- Purgatory
  // up out of the ground again, and the fire comes too
  hsUp(u) {
    const at = u.below;
    u.below = null;
    this.unstow(u, at);
    this.emit({ type: 'hellmouth', uid: u.uid, x: u.x, z: u.z, way: 'out' });
    this.emit({ type: 'text', uid: u.uid, text: `${u.name} walks up out of the ground, and the fire comes too.` });
    const ab = { ...ABILITIES.into_purgatory, hs: null, kind: 'spell', target: 'enemy', power: INTO.power, base: INTO.base, dtype: 'fire', aoe: 1 };
    for (const v of [...this.units]) if (v.alive && !v.stowed && this.hostile(u, v) && cheb(v.x, v.z, u.x, u.z) <= INTO.r) this.resolveOn(u, v, ab, 'into_purgatory', false);
    this.tkLand(u);
  },
  // something let out at or beside a cell. o: { lvl, turns, treach, text, own }
  hsLet(D, who, [cx, cz], o = {}) {
    if (this.units.filter((v) => v.alive && v.summoner === D.uid && MONSTERS[v.mid]?.treach).length >= Math.max(WRETCHES.most, PG.most)) return null;
    let at = null;
    for (let r = 0; r <= 3 && !at; r++) {
      const L = [];
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === r && this.free(cx + dx, cz + dz)) L.push([cx + dx, cz + dz]);
      if (L.length) at = this.rng.pick(L);
    }
    if (!at) return null;
    const z = unitFromMonsterLate(who, D.side, { lvl: o.lvl, summoner: D.uid, summonTurns: o.turns || PG.turns, controlled: false });
    if (o.treach != null) z.treach = o.treach;
    if (o.own) this.arSummoned(o.own, z);
    z.x = at[0]; z.z = at[1]; z.ct = 40;
    this.add(z);
    this.emit({ type: 'summon', uid: z.uid, unit: z, fx: 'hell', text: o.text || `${z.name} crawls out.` });
    return z;
  },
  hsOpen(u, ab) {
    if (this.hsDom) this.hsDomEnd('One Purgatory swallows the other.');
    if (this.tkDom) this.tkDomEnd('The Wonder Garden burns at the edges, curls up like paper and is gone.');
    if (this.jjDom) this.jjEnd();
    this.hsDom = { uid: u.uid, side: u.side, from: this.round, last: this.round, lvl: u.lvl };
    this.emit({ type: 'phase', dom: 'open', world: 'purgatory', uid: u.uid, title: 'Purgatory', sub: u.name, text: `"I have died so many times that not even Hell itself wants me." ${u.name} does not go to Purgatory. ${u.name} brings it here.` });
    for (const v of this.units) this.hsDomMark(v);
    this.emit({ type: 'ground' });
    this.hsCrawl();
  },
  hsDomSrc() { const D = this.hsDom; return D ? this.units.find((v) => v.uid === D.uid) || null : null; },
  hsDomLive() {
    if (!this.hsDom) return false;
    const s = this.hsDomSrc();
    if (s?.alive && !s.statuses.some((x) => DOWN.has(x.id))) return true;
    this.hsDomEnd(s?.alive ? `${s.name} is overcome, and Purgatory sinks back into the ground.` : 'Purgatory sinks back into the ground, and takes what it came for.');
    return false;
  },
  hsDomEnd(text) {
    this.hsDom = null;
    for (const v of this.units) if (v.statuses.some((x) => x.pur)) v.statuses = v.statuses.filter((x) => !x.pur);
    this.emit({ type: 'text', text });
    this.emit({ type: 'ground', dom: 'close', world: 'purgatory' });
  },
  hsLost(u) { const D = this.hsDom; return !!D && u.alive && u.side !== D.side && u.side !== 'neutral' && this.hsDomLive(); },
  hsDomMark(v) {
    const D = this.hsDom;
    if (!D || !v.alive || v.stowed || v.prop) return;
    const id = v.uid === D.uid ? 'purglord' : v.side === D.side || v.side === 'neutral' ? 'purghost' : 'purgfoe';
    if (!this.has(v, id)) v.statuses.push({ id, turns: 999, pur: true });
  },
  hsDomTurn(u) {
    if (!this.hsDomLive()) return;
    const D = this.hsDom;
    if (u.uid === D.uid && this.round - D.from >= PG.rounds) { this.hsDomEnd('The red moon goes out, and the field is only a field again. (Purgatory ends)'); return; }
    this.hsDomMark(u);
    if (D.last !== this.round) { D.last = this.round; this.hsCrawl(); }
  },
  // once a round something else finds the way out
  hsCrawl() {
    const D = this.hsDom, L = D.lvl || 1, W = GATE.map(([w]) => w(L)), sum = W.reduce((a, b) => a + b, 0);
    let k = this.rng.float() * sum, i = 0;
    while (i < GATE.length - 1 && (k -= W[i]) >= 0) i++;
    const foes = this.units.filter((v) => v.alive && !v.stowed && !v.prop && v.side !== D.side && v.side !== 'neutral');
    const by = foes.length ? this.rng.pick(foes) : this.hsDomSrc();
    if (!by) return;
    const z = this.hsLet(D, GATE[i][1], [by.x, by.z], { lvl: Math.max(1, Math.round(L * PG.of)), turns: PG.turns });
    if (z) this.hsDomMark(z);
  },
  // the cells under it, for the battle view when the place itself is not drawn (game/battleview.js syncGround)
  hsDomCells() {
    if (!this.hsDom) return [];
    const out = [];
    for (let z = 0; z < this.grid.h; z++) for (let x = 0; x < this.grid.w; x++) if (!this.grid.blocked[this.idx(x, z)] && !this.groundAt(x, z)) out.push([x, z]);
    return out;
  },

  // ---------------------------------------------------------------- what the battle AI makes of them (rpg/battleai.js)
  // what costs no action, first, where it would do something: the change, and the step that puts him where he strikes from
  hsQuick(u, C) {
    if (this.charmed(u)) return false;
    let did = false;
    for (const id of [...u.abilities]) {
      const ab = ABILITIES[id];
      if (!ab?.hs || !ab.quick || this.canUse(u, id)) continue;
      let best = null, bv = 4;
      for (const [x, z] of ab.target === 'self' ? [[u.x, u.z]] : this.targetCells(u, id)) { const v = this.hsValue(u, id, ab, u, x, z, C, true); if (v > bv) { bv = v; best = [x, z]; } }
      if (!best) continue;
      this.act(u, id, best[0], best[1]);
      did = true;
      if (this.state !== 'active' || !u.alive || this.cur !== u) return did;
    }
    return did;
  },
  hsValue(u, id, ab, from, tx, tz, C, now = false) {
    const cost = this.resourceCost(u, ab), blow = { ...ab, hs: null }, t = this.unitAt(tx, tz);
    const foes = C.foes.filter((f) => !f.stowed);
    const hit = (v, A) => { const e = this.expectedDamage(u, v, A, id, false); return Math.min(e, v.hp) + (e >= v.hp * 0.95 ? 12 + this.dps(v) * 2 : 0); };
    if (!foes.length) return 0;
    const near = Math.min(...foes.map((f) => cheb(f.x, f.z, u.x, u.z)));
    switch (ab.hs) {
      case 'step': {
        // worth it where it brings his weapon to bear: a blade or a shotgun, on a foe he cannot already reach well
        if (!now || !t || u.hp < u.maxHp * 0.3) return 0;
        const reach = u.s.ranged && !u.s.both ? u.s.range || 1 : 1, close = reach <= 1 || u.s.shot?.close;
        if (u.moved && !close) return 0;
        const d = cheb(u.x, u.z, t.x, t.z), plain = this.expectedHit(u, t), after = this.posValue(u, { ...Object.fromEntries(['x', 'z'].map((k, i) => [k, this.hsBehind(u, t)[i]])), cost: 0 }, C);
        const v = plain * CRIMSON.next + (close && d > reach ? plain * 0.5 : 0) + (reach > 3 ? -plain * 0.4 : 0) + (after - this.posValue(u, { x: u.x, z: u.z, cost: 0 }, C)) * 0.5 - (ab.form ? 0 : u.maxHp * CRIMSON.hp * 0.8) - cost;
        return v;
      }
      case 'chains': {
        const L = foes.filter((f) => cheb(f.x, f.z, tx, tz) <= ab.aoe);
        let v = 0;
        for (const f of L) {
          v += hit(f, blow);
          for (const [sid, ch, turns, val] of ab.status) v += this.statusValue(u, f, sid, ch, turns, typeof val === 'string' ? this.statusAmount(u, val) : val, C, blow);
          if (!ab.form && (f.tags.includes('undead') || f.tags.includes('demon'))) v += this.statusValue(u, f, 'fester', 0.8, 3, 0, C, blow) + (f.abilities?.some((a) => ABILITIES[a]?.kind === 'spell') ? this.dps(f) * 0.6 : 0);
        }
        return L.length ? v + (L.length - 1) * 3 - cost : 0;
      }
      case 'sanguine': {
        const P = SG.base + SG.power * this.spellPower(u, blow) * (1 + this.trainOf(u, blow));
        let v = 0, d = 0;
        for (const f of foes) {
          if (cheb(f.x, f.z, from.x, from.z) > ab.aoe || bloodless(f)) continue;
          const s = this.stat(f, 'bleed');
          if (s) { const e = Math.min(f.hp, P + (s.value || 3) * s.turns); d += e; v += e - (s.value || 3) * s.turns * 0.8 + (e >= f.hp ? 12 + this.dps(f) * 2 : 0); } else v += this.statusValue(u, f, 'bleed', 0.9, SG.bleed, this.statusAmount(u, 'best0.12'), C, blow);
        }
        if (!v) return 0;
        return v + Math.min(u.maxHp - u.hp, d * SG.heal) * 0.8 + Math.min(this.incoming(u, C), u.maxHp * SG.shield) * 0.7 - cost;
      }
      case 'eclipse': {
        // the rounds of it (a turn in each, or more), when there is somebody worth it within reach, and he has the blood to burn
        if (!now || near > (u.s.range || 1) + this.moveRange(u) + 2 || u.hp < u.maxHp * 0.5) return 0;
        if (this.incoming(u, C) * 2 > u.hp) return 0; // (who falls in it does not get up again)
        const mine = this.dps(u), left = foes.reduce((s, f) => s + f.hp, 0);
        if (left < mine * 4 && !foes.some((f) => f.boss)) return 0;
        const beside = !this.hsCalm(u) && C.friends.length > 1 ? mine * 0.5 : 0;
        return Math.min(left, mine * EC.dmg * EC.rounds) + mine * EC.drain * EC.rounds - u.maxHp * EC.loss * EC.rounds * 0.5 - mine * EC.weakBy * EC.weak * 0.5 - beside - cost;
      }
      case 'requiem': {
        const n = Math.min(RQ.most, this.hsFallen());
        let v = 0;
        for (const f of foes) if (cheb(f.x, f.z, from.x, from.z) <= ab.aoe) v += f.tags.includes('undead') && !f.boss && f.lvl <= u.lvl - RQ.rest ? f.hp + 12 : hit(f, this.hsToll(u, f, blow, n));
        return v ? v - cost - (n < 2 && foes.length > 2 ? 10 : 0) : 0;
      }
      case 'into': {
        if (C.hpF > 0.45) return 0;
        const threat = this.incoming(u, C);
        if (threat < u.hp * 0.5) return 0;
        const A = { ...blow, kind: 'spell', target: 'enemy', power: INTO.power, base: INTO.base, dtype: 'fire', aoe: 1 };
        const burn = foes.filter((f) => cheb(f.x, f.z, tx, tz) <= INTO.r).reduce((s, f) => s + hit(f, A), 0);
        return threat * 1.1 + burn * 0.6 + this.posValue(u, { x: tx, z: tz, cost: 0 }, C) * 0.3 - u.maxHp * INTO.toll - cost;
      }
      case 'gate': {
        // what comes out, about; less for the chance it turns on a friend. Beside a foe, and not beside a friend
        const A = { ...blow, kind: 'summon', summon: { id: u.lvl >= 50 ? 'purgatory_brute' : 'purgatory_wretch', n: u.lvl >= 50 ? 1 : 2, turns: WRETCHES.turns, of: WRETCHES.of } };
        const f = Math.min(...foes.map((v) => cheb(v.x, v.z, tx, tz))), g = Math.min(99, ...C.friends.map((v) => cheb(v.x, v.z, tx, tz)));
        return this.summonWorth(u, A, C, tx, tz) * 0.65 - Math.max(0, f - 1) * 1.5 - Math.max(0, 3 - g) * 2 - cost;
      }
      case 'purgatory': {
        if (this.hsDom?.side === u.side) return 0;
        const deadly = foes.length + C.friends.length;
        let v = foes.reduce((s, f) => s + this.dps(f) * 0.18 * PG.rounds + (f.s.regen ? f.maxHp * f.s.regen * PG.rounds * 0.5 : 0), 0) + deadly * 4 + (u.ecl ? 0 : u.maxHp * PG.up * 0.5 * clamp(1.4 - C.hpF, 0.4, 1.2));
        for (const f of foes) v += this.infWorth(f, C) * 1.3; // (inside it everything reaches Gojo: rpg/infinity.js)
        const A = { ...blow, kind: 'summon', summon: { id: 'purgatory_wretch', n: 2, turns: PG.turns, of: PG.of } };
        v += this.summonWorth(u, A, C, tx, tz) * 0.6;
        for (const f of C.friends) if (f !== u && f.abilities?.some((a) => ABILITIES[a]?.kind === 'heal')) v -= this.dps(f) * 0.5; // (their heals do half too)
        return v - cost;
      }
    }
    return 0;
  },
};
