// Turn-based tactical squad combat on a height-mapped grid cut from the voxel world.
// Pure logic: produces event lists that the battle view animates.
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS, monsterStats, monsterXP, rollLoot } from '../data/monsters.js';
import { derived, actives, passives, totalLevel } from './character.js';
import { RNG, clamp } from '../core/math.js';
import { charTraits, monsterTraits, charAI } from './traits.js';

const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const STATUS_NAMES = {
  stun: 'Stunned', sleep: 'Asleep', charm: 'Charmed', fear: 'Afraid', root: 'Rooted', slow: 'Slowed', haste: 'Hasted', poison: 'Poisoned', burn: 'Burning',
  bleed: 'Bleeding', regen: 'Regenerating', blind: 'Blinded', atk_up: 'Attack up', atk_down: 'Attack down', def_up: 'Defence up', def_down: 'Defence down',
  mdef_up: 'Magic defence up', eva_up: 'Evasion up', acc_up: 'Accuracy up', shield: 'Shielded', hidden: 'Hidden', mark: 'Marked', taunt: 'Taunted',
  guarded: 'Guarded', fortress: 'Fortress', rage: 'Rage', bless: 'Blessed', flameblade: 'Flame blade', defend: 'Defending', sunweak: 'Sunlight weakness',
  wet: 'Soaked', frozen: 'Frozen', guard: 'On guard', overwatch: 'Overwatch',
};
const DISABLING = new Set(['stun', 'sleep', 'charm', 'frozen']);
const STANCES = new Set(['defend', 'fortress', 'guard', 'overwatch']); // last until the unit's next turn starts
const BAD = new Set(['frozen', 'stun', 'sleep', 'charm', 'fear', 'root', 'slow', 'poison', 'burn', 'bleed', 'blind', 'atk_down', 'def_down', 'mark', 'taunt']);

export const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));

// ---------------------------------------------------------------------------------------------
// Units
export function unitFromChar(c, side, o = {}) {
  const d = derived(c, o.ctx || {});
  return {
    uid: o.uid || c.id, side, name: c.name, kind: 'char', ref: c, lvl: d.L, castL: Math.max(1, d.cast.arcane + d.cast.divine + d.cast.nature), isPlayer: !!c.isPlayer,
    hp: Math.max(1, Math.round(Math.min(c.hp, d.maxHp))), maxHp: d.maxHp, mp: Math.floor(Math.min(c.mp, d.maxMp)), maxMp: d.maxMp, sp: Math.floor(Math.min(c.sp, d.maxSp)), maxSp: d.maxSp,
    s: { atkFlat: d.atkFlat, atkPct: d.atkPct, dmg: d.dmg, matk: d.matk, heal: d.heal, def: d.def, mdef: d.mdef, acc: d.acc, eva: d.eva, crit: d.crit, critMult: d.critMult, move: d.move, speed: d.speed, range: d.range, minRange: d.minRange, ranged: d.ranged, dtype: d.dtype, castFail: d.castFail, regen: d.regen, drain: d.drain, counter: d.counter, killHeal: d.killHeal, nullify: d.nullify, spellImmune: d.spellImmune },
    weaponKind: d.weapon.weapon?.vis, shield: d.shield, sword: !!d.weapon.weapon?.sword,
    abilities: actives(c), passives: passives(c), tags: d.undead ? ['undead', 'humanoid'] : ['humanoid', c.race === 'human' ? 'human' : 'demihuman'],
    resist: d.resist, immune: d.immune, flying: d.flying, undying: d.undying ? 1 : 0, statuses: d.sunWeak ? [{ id: 'sunweak', turns: 99, value: 0 }] : [],
    controlled: o.controlled ?? side === 'ally', ai: c.tactic || 'balanced', look: c.look, race: c.race, cds: {}, uses: {}, ct: 0, alive: true, deeds: {}, x: 0, z: 0, fx: 0, fz: 1,
    traits: charTraits(c.classes), style: charAI(c.classes, d.ranged), fury: 0, combo: null, extraMove: 0,
  };
}

export function unitFromMonster(id, side, o = {}) {
  const m = MONSTERS[id];
  const st = monsterStats(id, o.lvl);
  const ranged = m.ranged || 0;
  const boss = m.tags.includes('boss');
  const pas = (m.abilities || []).filter((a) => ABILITIES[a]?.kind === 'passive');
  const P = (k) => pas.reduce((s, a) => s + (ABILITIES[a].mods?.[k] || 0), 0);
  const tr = monsterTraits(id, m);
  const acts = (m.abilities || []).filter((a) => ABILITIES[a] && ABILITIES[a].kind !== 'passive');
  if (tr.has('brute') && !acts.includes('charge')) acts.push('charge');
  return {
    uid: o.uid || `${id}_${Math.random().toString(36).slice(2, 7)}`, side, name: o.name || m.name, kind: 'monster', mid: id, lvl: st.lvl, boss,
    hp: st.hp, maxHp: st.hp, mp: st.mp, maxMp: st.mp, sp: st.sp, maxSp: st.sp,
    s: { atkFlat: 0, atkPct: 0, dmg: [st.atk * 0.85, st.atk * 1.15], matk: st.matk, heal: st.heal, def: st.def, mdef: st.mdef, acc: st.acc, eva: st.eva, crit: st.crit, critMult: 1.5, move: st.move, speed: st.speed, range: ranged || 1, minRange: ranged ? 2 : 0, ranged: !!ranged, dtype: m.dtype || 'blunt', castFail: 0, regen: P('regen'), drain: 0, counter: P('counter'), killHeal: 0, nullify: P('nullify'), spellImmune: P('spellImmune') },
    abilities: acts, passives: pas, traits: tr, style: monsterStyle(tr), shield: tr.has('block'), fury: 0, combo: null, extraMove: 0, tags: m.tags, resist: m.resist || {}, immune: m.immune || [],
    flying: !!m.flying, undying: P('undying') ? 1 : 0, statuses: [], controlled: o.controlled ?? false, ai: o.ai || (ranged ? 'ranged' : 'balanced'),
    model: m.model, look: m.look, cds: {}, uses: {}, ct: 0, alive: true, deeds: {}, x: 0, z: 0, fx: 0, fz: side === 'enemy' ? -1 : 1, flee: m.flee || 0, summonTurns: o.summonTurns || 0, summoner: o.summoner || null,
  };
}

export function makeNeutral(name, o = {}) {
  return {
    uid: o.uid || 'n_' + Math.random().toString(36).slice(2, 7), side: 'neutral', name, kind: 'npc', npcId: o.npcId, lvl: o.lvl || 1,
    hp: o.hp || 18, maxHp: o.hp || 18, mp: 0, maxMp: 0, sp: 0, maxSp: 0,
    s: { atkFlat: 0, atkPct: 0, dmg: [1, 3], matk: 1, heal: 1, def: 1, mdef: 1, acc: 60, eva: 5, crit: 0, critMult: 1.5, move: 4, speed: 9, range: 1, minRange: 0, ranged: false, dtype: 'blunt', castFail: 0, regen: 0, drain: 0, counter: 0, killHeal: 0, nullify: 0, spellImmune: 0 },
    abilities: [], passives: [], tags: ['humanoid', 'human'], resist: {}, immune: [], flying: false, undying: 0, statuses: [], controlled: false, ai: 'civilian',
    look: o.look, model: o.model, cds: {}, uses: {}, ct: 0, alive: true, deeds: {}, x: 0, z: 0, fx: 0, fz: 1,
    traits: new Set(), style: 'civilian', fury: 0, combo: null, extraMove: 0,
  };
}
function monsterStyle(tr) {
  for (const s of ['brute', 'pack', 'skirmish', 'coward', 'relentless']) if (tr.has(s)) return s;
  return tr.has('focus') ? 'caster' : 'balanced';
}
const isWeaponShot = (u, ab, id) => ab.kind === 'ranged' || (ab.range === 'weapon' && u.s.ranged) || (id === 'attack' && u.s.ranged);

// ---------------------------------------------------------------------------------------------
export class Battle {
  // grid: {w, h, ox, oz, height: Int16Array, blocked: Uint8Array, water: Uint8Array}
  constructor(o) {
    this.grid = o.grid;
    this.rng = new RNG(o.seed || 1234);
    this.units = [];
    this.ctx = o.ctx || {};
    this.inv = o.inv || [];
    this.log = [];
    this.state = 'active';
    this.turn = 0;
    this.canFlee = o.canFlee !== false;
    this.title = o.title || 'Battle';
    this.corpses = [];
    this.coinLoot = 0;
    this.itemLoot = [];
    this.xpPool = 0;
    this.fled = [];
    this.round = 0;
    this.protect = o.protect || false;
    this.ground = new Map(); // 'x,z' -> {type: fire|brambles|smoke|holy, until, src, side, lvl}
    this.rain = !!this.ctx.rain;
    this.events = [];
    for (const u of o.allies || []) this.add(u);
    for (const u of o.enemies || []) this.add(u);
    for (const u of o.neutrals || []) this.add(u);
    this.place(o.placement);
    this.cur = null;
    this.opening();
  }
  // Effects of the starting positions: rain and water soak, ambushers begin hidden.
  opening() {
    for (const u of this.units) {
      if ((this.rain || this.grid.water[this.idx(u.x, u.z)]) && !u.flying) this.soak(u, true);
      if (u.traits.has('ambush') && !this.units.some((v) => v.alive && this.hostile(u, v) && cheb(u.x, u.z, v.x, v.z) <= 2)) {
        u.statuses.push({ id: 'hidden', turns: 2 });
        this.emit({ type: 'status', uid: u.uid, status: 'hidden', text: `${u.name} starts the fight unseen. (Ambush)` });
      }
    }
  }
  add(u) { this.units.push(u); return u; }
  idx(x, z) { return z * this.grid.w + x; }
  inside(x, z) { return x >= 0 && z >= 0 && x < this.grid.w && z < this.grid.h; }
  h(x, z) { return this.grid.height[this.idx(x, z)]; }
  free(x, z, ignore) {
    if (!this.inside(x, z) || this.grid.blocked[this.idx(x, z)]) return false;
    return !this.units.some((u) => u.alive && u !== ignore && u.x === x && u.z === z);
  }
  unitAt(x, z) { return this.units.find((u) => u.alive && u.x === x && u.z === z) || null; }
  alive(side) { return this.units.filter((u) => u.alive && (!side || u.side === side)); }
  foesOf(u) { return this.units.filter((v) => v.alive && this.hostile(u, v)); }
  hostile(a, b) {
    if (a.side === b.side) return false;
    if (a.side === 'neutral') return b.side === 'enemy';
    if (b.side === 'neutral') return a.side === 'enemy';
    return true;
  }

  // Initial placement. pl.anchor is the player's cell, pl.dir points toward the enemy; a unit with a
  // hint {x,z} (grid cells) starts at the free cell nearest to where it actually stood. Only cells the
  // player can reach are used (see connectGrid), so nobody starts on the far side of a wall.
  place(pl = {}) {
    const g = this.grid;
    const used = new Set();
    const put = (u, zone) => {
      let best = null, bd = 1e9;
      for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) {
        if (used.has(x + ',' + z) || g.blocked[this.idx(x, z)] || (g.water[this.idx(x, z)] && !u.flying)) continue;
        const d = zone(x, z) + this.rng.float() * 0.3;
        if (d < bd) { bd = d; best = [x, z]; }
      }
      if (!best) return false;
      u.x = best[0]; u.z = best[1]; used.add(best.join(','));
      return true;
    };
    const A = pl.anchor || { x: Math.floor(g.w / 2), z: 2 };
    const dir = pl.dir || { x: 0, z: 1 };
    const dl = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / dl, dz = dir.z / dl;
    const F = { x: clamp(Math.round(A.x + dx * 5), 1, g.w - 2), z: clamp(Math.round(A.z + dz * 5), 1, g.h - 2) };
    const dist = (x, z, p) => Math.hypot(x - p.x, z - p.z);
    const sides = { ally: [], enemy: [], neutral: [] };
    for (const u of this.units) sides[u.side].push(u);
    const placed = new Set();
    sides.ally.forEach((u, i) => { if (put(u, (x, z) => (u.hint ? dist(x, z, u.hint) * 3 : dist(x, z, A) * (i ? 1 : 4)) + (i ? Math.max(0, 3 - dist(x, z, F)) * 2 : 0))) placed.add(u); });
    sides.enemy.forEach((u) => { if (put(u, (x, z) => (u.hint ? dist(x, z, u.hint) * 3 : dist(x, z, F) * 2) + Math.max(0, 2.5 - dist(x, z, A)) * 4)) placed.add(u); });
    sides.neutral.forEach((u) => { if (put(u, (x, z) => (u.hint ? dist(x, z, u.hint) * 2 : dist(x, z, { x: (A.x + F.x) / 2, z: (A.z + F.z) / 2 }) + this.rng.float() * 4))) placed.add(u); });
    // anyone who cannot fit into the reachable space stays out of this fight
    this.units = this.units.filter((u) => placed.has(u));
    for (const u of this.units) {
      const t = this.units.filter((v) => this.hostile(u, v)).sort((a, b) => cheb(u.x, u.z, a.x, a.z) - cheb(u.x, u.z, b.x, b.z))[0];
      if (t) { u.fx = Math.sign(t.x - u.x); u.fz = Math.sign(t.z - u.z); if (!u.fx && !u.fz) u.fz = 1; } else { u.fx = 0; u.fz = u.side === 'enemy' ? -1 : 1; }
    }
  }

  // ---------------------------------------------------------------- turn order (charge time)
  speedOf(u) {
    let s = u.s.speed;
    if (this.has(u, 'haste')) s *= 1.5;
    if (this.has(u, 'slow')) s *= 0.6;
    return Math.max(3, s);
  }
  next() {
    if (this.state !== 'active') return null;
    for (let guard = 0; guard < 2000; guard++) {
      const ready = this.alive().filter((u) => u.ct >= 100).sort((a, b) => b.ct - a.ct);
      if (ready.length) {
        const u = ready[0];
        u.ct -= 100;
        this.cur = u; u.moved = false; u.acted = false; this.turn++;
        this.startTurn(u);
        if (!u.alive || this.state !== 'active') { this.cur = null; continue; }
        if (this.skipTurn) { this.skipTurn = false; this.endTurn(u, true); continue; }
        return u;
      }
      for (const u of this.alive()) u.ct += this.speedOf(u);
    }
    return null;
  }
  preview(n = 8) {
    const sim = this.alive().map((u) => ({ u, ct: u.ct }));
    const out = [];
    if (this.cur && this.cur.alive) out.push(this.cur);
    for (let g = 0; g < 500 && out.length < n; g++) {
      const ready = sim.filter((s) => s.ct >= 100).sort((a, b) => b.ct - a.ct);
      if (ready.length) { ready[0].ct -= 100; out.push(ready[0].u); continue; }
      for (const s of sim) s.ct += this.speedOf(s.u);
    }
    return out;
  }

  emit(e) { this.events.push(e); if (e.text) this.log.push(e.text); }
  has(u, id) { return u.statuses.some((s) => s.id === id); }
  stat(u, id) { return u.statuses.find((s) => s.id === id); }
  unstat(u, id) { u.statuses = u.statuses.filter((s) => s.id !== id); }
  disabled(u) { return u.statuses.some((s) => DISABLING.has(s.id)); }
  addFury(u, n) { if (u.traits.has('fury') && u.alive) u.fury = Math.min(100, (u.fury || 0) + n); }

  // ---------------------------------------------------------------- terrain effects and elements
  soak(u, quiet) {
    if (u.flying || u.tags.includes('construct') || !u.alive) return;
    const w = this.stat(u, 'wet');
    if (w) { w.turns = Math.max(w.turns, 3); return; }
    u.statuses.push({ id: 'wet', turns: 3 });
    if (!quiet) this.emit({ type: 'status', uid: u.uid, status: 'wet', text: `${u.name} is soaked.` });
  }
  groundAt(x, z) { return this.ground.get(x + ',' + z) || null; }
  addGround(cells, type, turns, src) {
    const n = Math.max(2, this.alive().length);
    let any = false;
    for (const [x, z] of cells) {
      if (!this.inside(x, z) || this.grid.blocked[this.idx(x, z)]) continue;
      if (type === 'fire' && this.grid.water[this.idx(x, z)]) continue;
      const old = this.groundAt(x, z);
      if (type === 'brambles' && old?.type === 'fire') continue;
      this.ground.set(x + ',' + z, { type, x, z, until: this.turn + turns * n, src: src?.uid, side: src?.side, lvl: src?.lvl || 1 });
      any = true;
    }
    if (any) this.emit({ type: 'ground' });
  }
  tickGround() {
    let ch = false;
    for (const [k, g] of this.ground) if (this.turn >= g.until) { this.ground.delete(k); ch = true; }
    if (ch) this.emit({ type: 'ground' });
  }
  // Fire touching brambles: the whole connected thicket goes up.
  ignite(x, z, src) {
    const q = [[x, z]], seen = new Set();
    const burnt = [];
    while (q.length) {
      const [cx, cz] = q.pop(), k = cx + ',' + cz;
      if (seen.has(k)) continue;
      seen.add(k);
      if (this.groundAt(cx, cz)?.type !== 'brambles') continue;
      burnt.push([cx, cz]);
      for (const [dx, dz] of DIRS8) q.push([cx + dx, cz + dz]);
    }
    if (!burnt.length) return;
    this.emit({ type: 'react', react: 'ignite', x, z, text: 'The brambles go up in flames!' });
    this.addGround(burnt, 'fire', 2, src);
    for (const [bx, bz] of burnt) { const v = this.unitAt(bx, bz); if (v) this.hazard(v, this.groundAt(bx, bz)); }
  }
  // Damage or healing from the ground a unit enters or starts its turn on.
  hazard(u, g, entering) {
    if (!g || !u.alive) return;
    const src = this.units.find((v) => v.uid === g.src) || null;
    if (g.type === 'fire') {
      this.damage(u, Math.round(4 + g.lvl * 0.6), 'fire', src, { env: true, text: `${u.name} is caught in the flames.` });
      if (u.alive && this.rng.chance(0.5)) this.applyStatus(src || u, u, 'burn', 1, 2, 3);
    } else if (g.type === 'brambles' && !u.flying) {
      this.damage(u, Math.round(2 + g.lvl * 0.35), 'pierce', src, { env: true, text: `Thorns tear at ${u.name}.` });
    } else if (g.type === 'holy' && !entering) {
      if (u.tags.includes('undead') || u.tags.includes('demon')) this.damage(u, Math.round(5 + g.lvl * 0.7), 'holy', src, { env: true, text: `The sanctified ground burns ${u.name}.` });
      else if (u.side === g.side) this.heal(u, Math.round(3 + u.maxHp * 0.06), null);
    }
  }

  startTurn(u) {
    u.reacted = false; u.extraMove = 0;
    if (u.fury) u.fury = Math.max(0, u.fury - 12);
    this.tickGround();
    if (this.rain && !u.flying) this.soak(u, true);
    const gr = this.groundAt(u.x, u.z);
    if (gr) this.hazard(u, gr, false);
    if (!u.alive) return;
    // damage over time, regeneration
    for (const s of [...u.statuses]) {
      if (s.id === 'poison' || s.id === 'burn' || s.id === 'bleed') {
        if (s.id === 'burn' && u.s.regen) u.trollBurned = true;
        this.damage(u, Math.max(1, Math.round(s.value || 3)), s.id === 'burn' ? 'fire' : s.id === 'poison' ? 'poison' : 'bleed', null, { dot: true });
      }
      if (s.id === 'regen') this.heal(u, Math.round(u.maxHp * (s.value || 0.05)), null, true);
    }
    if (u.alive && u.s.regen && !u.trollBurned) this.heal(u, Math.round(u.maxHp * u.s.regen), null, true);
    u.trollBurned = false;
    if (!u.alive) return;
    // cooldowns
    for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
    // summoned creatures expire
    if (u.summonTurns) { u.summonTurns--; if (u.summonTurns <= 0) { u.alive = false; this.emit({ type: 'vanish', uid: u.uid, text: `${u.name} fades away.` }); this.checkEnd(); return; } }
    // small SP regen each turn
    u.sp = Math.min(u.maxSp, u.sp + Math.max(1, Math.round(u.maxSp * 0.06)));
    const dis = u.statuses.find((s) => DISABLING.has(s.id));
    if (dis) { this.emit({ type: 'skip', uid: u.uid, text: `${u.name} is ${STATUS_NAMES[dis.id].toLowerCase()} and cannot act.` }); this.skipTurn = true; }
    // stances from the previous round end
    u.statuses = u.statuses.filter((s) => !STANCES.has(s.id));
  }
  endTurn(u, forced = false) {
    if (!forced && !u.acted && !u.moved) u.statuses.push({ id: 'defend', turns: 1 });
    if (!forced && !u.acted && u.traits.has('guardstance') && u.alive) {
      u.statuses.push({ id: 'guard', turns: 1 });
      this.emit({ type: 'status', uid: u.uid, status: 'guard', text: `${u.name} raises their guard.` });
    }
    for (const s of u.statuses) if (!STANCES.has(s.id)) s.turns--;
    u.statuses = u.statuses.filter((s) => s.turns > 0 || STANCES.has(s.id));
    u.ct += (u.moved ? 0 : 20) + (u.acted ? 0 : 20); // waiting brings your next turn sooner
    this.cur = null;
    this.checkEnd();
  }

  canOverwatch(u) { return u.traits.has('overwatch') && u.s.ranged && !u.acted; }
  setOverwatch(u) {
    if (!this.canOverwatch(u)) return false;
    u.acted = true;
    u.statuses.push({ id: 'overwatch', turns: 1 });
    this.emit({ type: 'status', uid: u.uid, status: 'overwatch', text: `${u.name} takes aim and watches for movement. (Overwatch)` });
    return true;
  }
  canMove(u) { return !this.has(u, 'root') && (!u.moved || u.extraMove > 0); }
  // Range of a weapon shot from (fx,fz) at (x,z): rangers on high ground reach further.
  shotRange(u, fx, fz, x, z) {
    return u.s.range + (u.traits.has('highground') ? Math.floor(Math.max(0, this.h(fx, fz) - this.h(x, z)) / 2) : 0);
  }

  // ---------------------------------------------------------------- movement
  moveRange(u) {
    if (this.has(u, 'root')) return 0;
    let m = u.s.move + (this.has(u, 'haste') ? 1 : 0) - (this.has(u, 'slow') ? 1 : 0);
    return Math.max(1, m);
  }
  reachable(u) {
    const out = new Map();
    const start = { x: u.x, z: u.z, cost: 0, prev: null };
    out.set(u.x + ',' + u.z, start);
    if (!this.canMove(u)) return out;
    const max = u.moved ? u.extraMove : this.moveRange(u);
    const q = [start];
    while (q.length) {
      q.sort((a, b) => a.cost - b.cost);
      const c = q.shift();
      for (const [dx, dz] of DIRS4) {
        const nx = c.x + dx, nz = c.z + dz;
        if (!this.inside(nx, nz) || this.grid.blocked[this.idx(nx, nz)]) continue;
        const occ = this.unitAt(nx, nz);
        if (occ && this.hostile(u, occ)) continue;
        const dh = this.h(nx, nz) - this.h(c.x, c.z);
        if (!u.flying && (dh > 2 || dh < -4)) continue;
        let cost = c.cost + 1 + (!u.flying && dh === 2 ? 1 : 0) + (!u.flying && this.grid.water[this.idx(nx, nz)] && u.race !== 'lizardman' ? 1 : 0)
          + (!u.flying && this.groundAt(nx, nz)?.type === 'brambles' ? 1 : 0);
        if (cost > max) continue;
        const k = nx + ',' + nz;
        const prev = out.get(k);
        if (prev && prev.cost <= cost) continue;
        const n = { x: nx, z: nz, cost, prev: c };
        out.set(k, n);
        q.push(n);
      }
    }
    // cannot end on an occupied cell
    for (const [k, n] of out) { const occ = this.unitAt(n.x, n.z); if (occ && occ !== u) out.delete(k); }
    return out;
  }
  move(u, x, z) {
    if (!this.canMove(u)) return false;
    const r = this.reachable(u).get(x + ',' + z);
    if (!r) return false;
    const path = [];
    for (let n = r; n; n = n.prev) path.unshift([n.x, n.z]);
    if (u.moved) u.extraMove = 0;
    u.moved = true;
    this.walk(u, path);
    return true;
  }
  // Walk a path cell by cell. Enemies with Zone of Control strike at a unit that walks out of their reach,
  // units on Overwatch shoot at the first enemy that moves into range, and the ground can burn, cut or soak.
  walk(u, path) {
    let seg = [path[0]];
    const flush = () => { if (seg.length > 1) this.emit({ type: 'move', uid: u.uid, path: seg }); seg = [seg[seg.length - 1]]; };
    for (let i = 1; i < path.length; i++) {
      const [px, pz] = path[i - 1], [x, z] = path[i];
      u.fx = Math.sign(x - px); u.fz = Math.sign(z - pz);
      if (!u.traits.has('slippery') && !this.has(u, 'hidden')) {
        const strikers = this.units.filter((h) => h.alive && h !== u && this.hostile(h, u) && !h.reacted && h.traits.has('zoc') && !h.s.ranged && !this.disabled(h)
          && cheb(h.x, h.z, px, pz) <= 1 && cheb(h.x, h.z, x, z) > 1 && Math.abs(this.h(h.x, h.z) - this.h(px, pz)) <= 2);
        if (strikers.length) {
          flush();
          for (const h of strikers) if (u.alive) this.freeStrike(h, u, 'zoc');
          if (!u.alive || this.state !== 'active') return this.checkEnd();
        }
      }
      seg.push([x, z]);
      u.x = x; u.z = z;
      const g = this.groundAt(x, z);
      const hurt = g && (g.type === 'fire' || (g.type === 'brambles' && !u.flying));
      const soak = this.grid.water[this.idx(x, z)] && !u.flying && !this.has(u, 'wet');
      const watchers = this.has(u, 'hidden') || g?.type === 'smoke' ? [] : this.units.filter((w) => w.alive && this.hostile(w, u) && this.has(w, 'overwatch') && !this.disabled(w)
        && cheb(w.x, w.z, x, z) <= this.shotRange(w, w.x, w.z, x, z) && cheb(w.x, w.z, x, z) >= (w.s.minRange || 0) && this.los(w.x, w.z, x, z));
      if (hurt || soak || watchers.length) {
        flush();
        if (soak) this.soak(u);
        if (hurt) this.hazard(u, g, true);
        for (const w of watchers) if (u.alive) { this.unstat(w, 'overwatch'); this.freeStrike(w, u, 'overwatch'); }
        if (!u.alive || this.state !== 'active') return this.checkEnd();
      }
    }
    flush();
  }
  // A reaction attack outside the attacker's turn.
  freeStrike(h, u, kind) {
    if (kind === 'zoc') h.reacted = true;
    h.fx = Math.sign(u.x - h.x); h.fz = Math.sign(u.z - h.z);
    this.emit({ type: 'act', uid: h.uid, ability: 'attack', tx: u.x, tz: u.z, tuid: u.uid, anim: kind === 'overwatch' ? 'shoot' : 'attack', react: kind,
      text: kind === 'overwatch' ? `${h.name} fires at the movement! (Overwatch)` : `${h.name} strikes as ${u.name} breaks away! (Free strike)` });
    this.strike(h, u, ABILITIES.attack, 'attack', { scale: kind === 'zoc' && !this.has(h, 'guard') ? 0.75 : 1 });
  }
  // Knock t back n cells away from src. Walls and bodies stop it hard; ledges drop it.
  push(src, t, n) {
    if (!t.alive) return;
    if (t.boss) { this.emit({ type: 'text', text: `${t.name} does not budge.` }); return; }
    if (t.traits.has('brute')) n -= 1;
    if (n <= 0) { this.emit({ type: 'text', text: `${t.name} stands firm.` }); return; }
    let dx = Math.sign(t.x - src.x), dz = Math.sign(t.z - src.z);
    if (!dx && !dz) { dx = src.fx; dz = src.fz; }
    const path = [[t.x, t.z]];
    let x = t.x, z = t.z, slam = null, fell = 0;
    for (let i = 0; i < n; i++) {
      const nx = x + dx, nz = z + dz;
      if (!this.inside(nx, nz) || this.grid.blocked[this.idx(nx, nz)]) { slam = { left: n - i }; break; }
      const occ = this.unitAt(nx, nz);
      if (occ) { slam = { unit: occ, left: n - i }; break; }
      const dh = this.h(nx, nz) - this.h(x, z);
      if (dh > 1 && !t.flying) { slam = { left: n - i }; break; }
      if (dh < 0 && !t.flying) fell += -dh;
      x = nx; z = nz; path.push([x, z]);
    }
    if (path.length > 1) { t.x = x; t.z = z; this.emit({ type: 'push', uid: t.uid, path, text: `${t.name} is knocked back!` }); }
    if (fell >= 3 && t.alive) this.damage(t, Math.round((fell - 2) * 5 + t.maxHp * 0.03 * fell), 'blunt', src, { env: true, text: `${t.name} falls ${fell} blocks.` });
    if (slam && t.alive) {
      const dmg = Math.round(4 + src.lvl * 0.9 + slam.left * 3);
      this.emit({ type: 'react', react: 'slam', uid: t.uid, text: slam.unit ? `${t.name} crashes into ${slam.unit.name}!` : `${t.name} slams into the wall!` });
      this.damage(t, dmg, 'blunt', src, { env: true });
      if (slam.unit) this.damage(slam.unit, Math.round(dmg * 0.6), 'blunt', src, { env: true });
      if (t.alive && this.rng.chance(0.35)) this.applyStatus(src, t, 'stun', 1, 1);
    }
    if (t.alive && path.length > 1) {
      if (this.grid.water[this.idx(x, z)] && !t.flying) this.soak(t);
      const g = this.groundAt(x, z);
      if (g && (g.type === 'fire' || g.type === 'brambles')) this.hazard(t, g, true);
    }
  }

  // ---------------------------------------------------------------- abilities
  ability(id) { return ABILITIES[id]; }
  abilityRange(u, ab) {
    if (ab.range === 'weapon') return [u.s.minRange || 0, u.s.range];
    if (ab.target === 'self' && !ab.range) return [0, 0];
    return [0, ab.range ?? 1];
  }
  canUse(u, id) {
    const ab = ABILITIES[id];
    if (!ab) return 'Unknown';
    if (u.acted) return 'Already acted';
    if ((ab.mp || 0) > u.mp) return 'Not enough MP';
    if ((ab.sp || 0) > u.sp) return 'Not enough SP';
    if (u.cds[id] > 0) return `Ready in ${u.cds[id]} turns`;
    if (ab.uses && (u.uses[id] || 0) >= ab.uses) return 'Already used';
    if (ab.requires?.shield && !u.shield) return 'Needs a shield';
    if (ab.charge && u.moved) return 'Already moved';
    if (ab.charge && this.has(u, 'root')) return 'Rooted';
    if (ab.requires?.weapon && u.kind === 'char' && !ab.requires.weapon.includes(u.weaponKind)) return `Needs: ${ab.requires.weapon.join('/')}`;
    if (ab.target === 'corpse' && !this.corpses.length) return 'No corpses';
    if (ab.kind === 'summon' && this.units.filter((v) => v.alive && v.summoner === u.uid).length >= 3) return 'Too many summons';
    return null;
  }
  // Cells the ability can be aimed at from (fx,fz).
  targetCells(u, id, fx = u.x, fz = u.z) {
    const ab = ABILITIES[id];
    const [mn, mx] = this.abilityRange(u, ab);
    const out = [];
    if (ab.target === 'self') return [[fx, fz]];
    if (ab.charge) return this.chargeTargets(u, ab, fx, fz);
    const hg = u.traits.has('highground') && isWeaponShot(u, ab, id);
    const ext = hg ? 4 : 0;
    for (let z = fz - mx - ext; z <= fz + mx + ext; z++) for (let x = fx - mx - ext; x <= fx + mx + ext; x++) {
      if (!this.inside(x, z)) continue;
      const d = cheb(fx, fz, x, z);
      const lim = hg ? this.shotRange(u, fx, fz, x, z) - u.s.range + mx : mx;
      if (d > lim || d < mn) continue;
      const t = this.unitAt(x, z);
      if (ab.target === 'enemy' && d > 1 && this.groundAt(x, z)?.type === 'smoke') continue;
      if (ab.target === 'enemy' && !(t && t !== u && this.hostile(u, t))) continue;
      if (ab.target === 'ally' && !(t && !this.hostile(u, t))) continue;
      if (ab.target === 'corpse' && !this.corpses.some((c) => c.x === x && c.z === z && !this.unitAt(x, z))) continue;
      if (ab.kind === 'summon' && ab.target === 'cell' && !this.free(x, z)) continue;
      if (ab.target === 'enemy' && t && this.has(t, 'hidden') && d > 1) continue;
      if (d > 1 && (ab.kind === 'ranged' || ab.kind === 'spell' || u.s.ranged) && !this.los(fx, fz, x, z)) continue;
      if (d === 1 && ab.kind === 'melee' && Math.abs(this.h(x, z) - this.h(fx, fz)) > 2 && !u.flying) continue;
      out.push([x, z]);
    }
    return out;
  }
  // Charge: an enemy 2..range cells away in a straight or diagonal line with a clear run up.
  chargeTargets(u, ab, fx, fz) {
    const out = [];
    for (const t of this.units) {
      if (!t.alive || !this.hostile(u, t) || this.has(t, 'hidden')) continue;
      const dx = t.x - fx, dz = t.z - fz, d = cheb(fx, fz, t.x, t.z);
      if (d < 2 || d > ab.range || (dx && dz && Math.abs(dx) !== Math.abs(dz))) continue;
      const sx = Math.sign(dx), sz = Math.sign(dz);
      let ok = true, px = fx, pz = fz;
      for (let i = 1; i < d && ok; i++) {
        const x = fx + sx * i, z = fz + sz * i;
        const dh = this.h(x, z) - this.h(px, pz);
        if (!this.free(x, z, u) || (!u.flying && (dh > 1 || dh < -3))) ok = false;
        px = x; pz = z;
      }
      if (ok && (u.flying || Math.abs(this.h(t.x, t.z) - this.h(px, pz)) <= 2)) out.push([t.x, t.z]);
    }
    return out;
  }
  los(ax, az, bx, bz) {
    const n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
    const ha = this.h(ax, az) + 1.5, hb = this.h(bx, bz) + 1.5;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = Math.round(ax + (bx - ax) * t), z = Math.round(az + (bz - az) * t);
      const hl = ha + (hb - ha) * t;
      if (this.grid.blocked[this.idx(x, z)] && (this.grid.blockH?.[this.idx(x, z)] ?? 99) >= hl - 0.5) return false;
      if (this.h(x, z) > hl) return false;
    }
    return true;
  }
  // Cells affected when the ability is aimed at (tx,tz).
  area(u, id, tx, tz) {
    const ab = ABILITIES[id];
    const cells = [];
    if (ab.line) {
      const dx = Math.sign(tx - u.x), dz = Math.sign(tz - u.z);
      if (!dx && !dz) return [[tx, tz]];
      for (let i = 1; i <= ab.line; i++) { const x = u.x + dx * i, z = u.z + dz * i; if (!this.inside(x, z)) break; cells.push([x, z]); }
      return cells;
    }
    const r = ab.aoe || 0;
    const cx = ab.target === 'self' ? u.x : tx, cz = ab.target === 'self' ? u.z : tz;
    for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) if (this.inside(x, z)) cells.push([x, z]);
    return cells;
  }

  // Use an ability. Returns false if invalid.
  act(u, id, tx, tz, opts = {}) {
    const ab = ABILITIES[id];
    const why = opts.free ? null : this.canUse(u, id);
    if (why) return false;
    if (!opts.free) {
      const cells = this.targetCells(u, id);
      if (!cells.some(([x, z]) => x === tx && z === tz)) return false;
      u.mp -= ab.mp || 0; u.sp -= ab.sp || 0;
      if (ab.cd) u.cds[id] = ab.cd + 1;
      if (ab.uses) u.uses[id] = (u.uses[id] || 0) + 1;
    }
    u.acted = true;
    const wasHidden = this.has(u, 'hidden');
    if (ab.charge) {
      const sx = Math.sign(tx - u.x), sz = Math.sign(tz - u.z);
      const path = [[u.x, u.z]];
      for (let x = u.x, z = u.z; cheb(x, z, tx, tz) > 1;) { x += sx; z += sz; path.push([x, z]); }
      u.moved = true; u.extraMove = 0;
      this.emit({ type: 'text', text: `${u.name} charges!` });
      this.unstat(u, 'hidden');
      this.walk(u, path);
      if (!u.alive || this.state !== 'active') return true;
    }
    if (tx !== u.x || tz !== u.z) { u.fx = Math.sign(tx - u.x); u.fz = Math.sign(tz - u.z); }
    if (ab.kind !== 'buff' || ab.target !== 'self') u.statuses = u.statuses.filter((s) => s.id !== 'hidden');
    const isSpell = !!ab.tier || ab.kind === 'spell' || (ab.mp && !ab.sp && ab.school !== 'martial');
    this.emit({ type: 'act', uid: u.uid, ability: id, tx, tz, tuid: this.unitAt(tx, tz)?.uid, charge: !!ab.charge, anim: ab.kind === 'melee' ? 'attack' : ab.kind === 'ranged' || (id === 'attack' && u.s.ranged) ? 'shoot' : 'cast', text: id === 'attack' ? null : `${u.name} uses ${ab.name}.` });
    if (u.kind === 'char' && isSpell && ab.tier) u.deeds.spells = (u.deeds.spells || 0) + 1;
    // spell failure from untrained armour
    if (isSpell && u.s.castFail && this.rng.chance(u.s.castFail)) { this.emit({ type: 'text', text: `${u.name}'s armour disrupts the spell. It fizzles.` }); return true; }

    if (ab.kind === 'summon') return this.doSummon(u, ab, tx, tz), true;
    if (ab.teleportBehind) {
      const t = this.unitAt(tx, tz);
      if (t) {
        const bx = t.x - t.fx, bz = t.z - t.fz;
        const spots = [[bx, bz], ...DIRS8.map(([dx, dz]) => [t.x + dx, t.z + dz])];
        const s = spots.find(([x, z]) => this.free(x, z));
        if (s) { u.x = s[0]; u.z = s[1]; u.fx = Math.sign(t.x - u.x); u.fz = Math.sign(t.z - u.z); this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z }); }
      }
      for (const [sid, ch, turns, val] of ab.selfStatus || []) this.applyStatus(u, u, sid, ch, turns, val);
      return true;
    }
    if (ab.selfStatus) {
      const targets = ab.allies ? this.units.filter((v) => v.alive && !this.hostile(u, v) && v.side === u.side && cheb(v.x, v.z, u.x, u.z) <= (ab.aoe || 0)) : [u];
      for (const t of targets) for (const [sid, ch, turns, val] of ab.selfStatus) this.applyStatus(u, t, sid, ch, turns, val);
    }
    const cells = ab.target === 'self' && !ab.aoe ? [] : (ab.aoe || ab.line ? this.area(u, id, tx, tz) : [[tx, tz]]);
    let targets = cells.map(([x, z]) => this.unitAt(x, z)).filter(Boolean);
    if (ab.kind === 'heal' || ab.kind === 'buff') targets = targets.filter((t) => !this.hostile(u, t));
    else if (ab.target === 'cell' && ab.power && (ab.aoe || ab.line)) targets = targets.filter((t) => t !== u); // area spells hit everyone caught in them
    else if (ab.target !== 'ally') targets = targets.filter((t) => this.hostile(u, t));
    if (ab.onlyTag) targets = targets.filter((t) => t.tags.includes(ab.onlyTag));
    if (ab.allies && ab.kind === 'heal') targets = this.units.filter((v) => v.alive && !this.hostile(u, v) && cheb(v.x, v.z, u.x, u.z) <= (ab.aoe || 0));
    // Taunt: a taunted unit must attack its taunter if possible
    for (const t of targets) this.resolveOn(u, t, ab, id, wasHidden);
    if (ab.steal) this.steal(u, targets[0]);
    if (ab.ground) {
      const gc = ab.target === 'self' ? this.area(u, id, u.x, u.z) : cells;
      this.addGround(gc, ab.ground[0], ab.ground[1] + (ab.ground[0] === 'brambles' && u.traits.has('wild') ? 2 : 0), u);
    }
    if (ab.dtype === 'fire' && ab.power) for (const [x, z] of cells) if (this.groundAt(x, z)?.type === 'brambles') this.ignite(x, z, u);
    this.checkEnd();
    return true;
  }

  resolveOn(u, t, ab, id, sneak) {
    if (!t.alive) return;
    // guarded allies: redirect single-target hostile actions to the guardian
    if (this.hostile(u, t) && !ab.aoe && !ab.line) {
      const g = this.stat(t, 'guarded');
      const guard = g && this.units.find((v) => v.uid === g.src && v.alive && cheb(v.x, v.z, t.x, t.z) <= 1);
      if (guard) { this.emit({ type: 'text', text: `${guard.name} steps in front of ${t.name}!` }); t = guard; }
    }
    if (ab.kind === 'heal') {
      if (ab.revive) return;
      const amt = Math.round(((ab.base || 0) + (ab.power || 0) * (u.s.heal || 0)) * this.rng.range(0.9, 1.1));
      if (t.tags.includes('undead')) { this.damage(t, amt, 'holy', u, { spell: true }); }
      else { const got = this.heal(t, amt, u); if (u.kind === 'char') u.deeds.healed = (u.deeds.healed || 0) + got; }
      if (ab.cleanse) t.statuses = t.statuses.filter((s) => !ab.cleanse.includes(s.id));
      for (const [sid, ch, turns, val] of ab.status || []) this.applyStatus(u, t, sid, ch, turns, val);
      return;
    }
    if (ab.kind === 'buff' || (ab.kind === 'debuff' && !this.hostile(u, t))) {
      for (const [sid, ch, turns, val] of ab.status || []) this.applyStatus(u, t, sid, ch, turns, val);
      return;
    }
    // Offensive
    const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : (ab.hits || 1);
    const physical = ab.kind === 'melee' || ab.kind === 'ranged' || (ab.power && !ab.stat);
    let anyHit = false;
    for (let i = 0; i < hits && t.alive && u.alive; i++) {
      if (ab.power == null || ab.power === 0) break;
      const dealt = this.strike(u, t, ab, id, { sneak: sneak && i === 0, physical });
      if (dealt == null) continue;
      anyHit = true;
      const ls = (ab.lifesteal || 0) + (physical ? u.s.drain || 0 : 0);
      if (ls && dealt > 0 && !t.tags.includes('undead') && !t.tags.includes('construct')) this.heal(u, Math.round(dealt * ls), u, true);
      // flame blade
      if (physical && this.has(u, 'flameblade') && t.alive) this.damage(t, Math.round(4 + u.lvl * 0.6), 'fire', u, {});
      // execute
      if (ab.execute && t.alive && !t.boss && t.hp / t.maxHp < ab.execute) { this.emit({ type: 'text', text: `${u.name} finishes ${t.name}!` }); this.damage(t, t.hp + 999, 'true', u, { execute: true }); }
      // counter attack (much likelier against a guarding fighter)
      const cc = (t.s.counter || 0) + (this.has(t, 'guard') ? 0.5 : 0);
      if (physical && t.alive && u.alive && cc && cheb(u.x, u.z, t.x, t.z) <= 1 && !t.s.ranged && this.rng.chance(cc) && !this.disabled(t)) {
        this.emit({ type: 'act', uid: t.uid, ability: 'attack', tx: u.x, tz: u.z, tuid: u.uid, anim: 'attack', react: 'counter', text: `${t.name} counters!` });
        this.strike(t, u, ABILITIES.attack, 'attack', { physical: true });
      }
    }
    if (!u.alive) return;
    if ((anyHit || ab.power == null || ab.power === 0) && t.alive) for (const [sid, ch, turns, val] of ab.status || []) this.applyStatus(u, t, sid, ch, turns, val);
    // knockback: abilities that shove, and brutes' plain blows
    const push = ab.push || (id === 'attack' && u.kind === 'monster' && u.traits.has('brute') && !u.s.ranged ? 1 : 0);
    if (anyHit && push && t.alive && cheb(u.x, u.z, t.x, t.z) <= 1) this.push(u, t, push);
    // a monk flows away after landing a blow
    if (anyHit && u === this.cur && u.traits.has('flow') && ab.kind === 'melee') u.extraMove = Math.max(u.extraMove, 2);
  }
  // One attack roll and its consequences (deflect, block, combo, fury). Returns damage dealt or null on a miss.
  strike(u, t, ab, id, o = {}) {
    const physical = o.physical ?? (ab.kind === 'melee' || ab.kind === 'ranged' || (ab.power && !ab.stat));
    const r = this.attackRoll(u, t, ab, !!o.sneak);
    if (!r.hit) {
      this.emit({ type: 'miss', uid: t.uid, src: u.uid, text: `${u.name} misses ${t.name}.` });
      return null;
    }
    if (physical && isWeaponShot(u, ab, id) && t.traits.has('deflect') && !this.disabled(t) && this.rng.chance(0.3)) {
      this.emit({ type: 'deflect', uid: t.uid, src: u.uid, text: `${t.name} knocks the missile aside! (Deflect)` });
      return null;
    }
    let dmg = r.dmg * (o.scale || 1);
    if (physical && this.blocks(u, t)) {
      dmg /= 3;
      this.emit({ type: 'block', uid: t.uid, src: u.uid, text: `${t.name} takes the blow on a shield. (Block)` });
    }
    const dealt = this.damage(t, Math.max(1, Math.round(dmg)), r.dtype, u, { crit: r.crit, spell: !physical, tier: ab.tier, ab: id, flank: r.flank, sneak: o.sneak });
    if (r.crit && u.kind === 'char') { u.deeds.crits = (u.deeds.crits || 0) + 1; if (u.sword) u.deeds.crits_sword = (u.deeds.crits_sword || 0) + 1; }
    if (dealt > 0) this.addFury(u, 8);
    if (physical && u.traits.has('combo') && cheb(u.x, u.z, t.x, t.z) <= 1) {
      if (u.combo?.uid === t.uid) u.combo.n = Math.min(4, u.combo.n + 1); else u.combo = { uid: t.uid, n: 1 };
      if (u.combo.n >= 2) this.emit({ type: 'callout', uid: u.uid, label: `Combo ×${u.combo.n}` });
    }
    return dealt;
  }
  blocks(a, t) {
    if (!t.shield || !t.traits.has('block') || this.disabled(t) || t === a) return false;
    const dx = Math.sign(a.x - t.x), dz = Math.sign(a.z - t.z);
    if (dx * t.fx + dz * t.fz <= 0) return false; // only blows from the front
    return this.rng.chance(this.has(t, 'guard') || this.has(t, 'defend') ? 0.4 : 0.25);
  }

  // Everything about an attack except the dice: hit chance, damage range, multipliers, crit chance, flank.
  attackCalc(u, t, ab, sneak) {
    const physical = ab.kind === 'melee' || ab.kind === 'ranged';
    let acc = u.s.acc + (ab.acc || 0) + (this.stat(u, 'acc_up')?.value || 0) + (this.has(u, 'bless') ? 10 : 0) - (this.has(u, 'blind') ? 30 : 0);
    const eva = t.s.eva + (this.stat(t, 'eva_up')?.value || 0) - (this.disabled(t) ? 100 : 0) + (this.has(t, 'defend') ? 10 : 0);
    // flanking
    const fromX = Math.sign(u.x - t.x), fromZ = Math.sign(u.z - t.z);
    const dot = fromX * t.fx + fromZ * t.fz;
    let flank = 0;
    if (physical && cheb(u.x, u.z, t.x, t.z) <= 1) flank = dot > 0 ? 0 : dot === 0 ? 1 : 2;
    if (sneak) flank = 2;
    if (flank === 2) acc += 15;
    const dh = this.h(u.x, u.z) - this.h(t.x, t.z);
    if (dh >= 2) acc += 5;
    const chance = physical ? clamp(acc - eva, 5, 98) : ab.sure ? 100 : clamp(92 - eva * 0.25 + (u.s.matk - t.s.mdef) * 0.3, 55, 99);
    let lo, hi, dtype;
    if (ab.stat === 'matk' || ab.stat === 'heal') {
      lo = hi = ((ab.base || 0) + (ab.power || 0) * u.s[ab.stat]) * 22 / (22 + t.s.mdef * (this.has(t, 'mdef_up') ? 1 + this.stat(t, 'mdef_up').value : 1));
      dtype = ab.dtype;
    } else {
      const [a, b] = u.s.dmg;
      const add = ab.addMatk ? ab.addMatk * u.s.matk : 0;
      let def = t.s.def * (1 - (ab.ignoreDef || 0));
      const du = this.stat(t, 'def_up'), dd = this.stat(t, 'def_down');
      if (du) def *= 1 + du.value; if (dd) def *= 1 - dd.value;
      if (this.has(t, 'defend')) def *= 1.5;
      if (this.has(t, 'rage')) def *= 0.75;
      const f = 20 / (20 + Math.max(0, def));
      lo = ((a + u.s.atkFlat) * (ab.power ?? 1) + add) * f;
      hi = ((b + u.s.atkFlat) * (ab.power ?? 1) + add) * f;
      dtype = ab.dtype === 'weapon' || !ab.dtype ? u.s.dtype : ab.dtype;
    }
    let mult = 1 + (u.s.atkPct || 0);
    const au = this.stat(u, 'atk_up'), ad = this.stat(u, 'atk_down');
    if (au) mult += au.value || 0.2; if (ad) mult -= ad.value || 0.2;
    if (this.has(u, 'rage')) mult += 0.5;
    if (this.has(u, 'bless')) mult += 0.1;
    if (this.has(u, 'fear')) mult -= 0.2;
    if (this.has(t, 'mark')) mult += 0.2;
    if (this.has(u, 'sunweak')) mult -= 0.15;
    if (flank === 1) mult += 0.1;
    if (flank === 2) mult += 0.25 + (ab.backBonus || 0) * 0.5;
    if (dh >= 2 && physical) mult += 0.1;
    const highground = dh >= 2 && u.traits.has('highground') && (ab.kind === 'ranged' || u.s.ranged);
    if (highground) mult += 0.15;
    if (u.fury) mult += u.fury * 0.004;
    const combo = physical && u.combo && u.combo.uid === t.uid && cheb(u.x, u.z, t.x, t.z) <= 1 ? u.combo.n : 0;
    mult += 0.12 * combo;
    const focus = !physical && ab.stat === 'matk' && u.traits.has('focus') && !u.moved;
    if (focus) mult += 0.2;
    if (this.has(t, 'frozen') && dtype === 'blunt') mult += 0.3;
    for (const [tag, m] of Object.entries(ab.vs || {})) if (t.tags.includes(tag)) mult *= m;
    const critChance = physical || ab.critBonus ? u.s.crit + (ab.critBonus || 0) + (flank === 2 ? 10 : 0) : 0;
    return { physical, chance, lo, hi, mult: Math.max(0.1, mult), critChance, critMult: u.s.critMult, flank, dtype, dh, highground, combo, focus };
  }
  attackRoll(u, t, ab, sneak) {
    const c = this.attackCalc(u, t, ab, sneak);
    if (!(this.rng.float() * 100 < c.chance)) return { hit: false };
    let dmg = c.lo + this.rng.float() * (c.hi - c.lo), m = c.mult, crit = false;
    if (c.critChance && this.rng.float() * 100 < c.critChance) { crit = true; m *= c.critMult; }
    dmg *= m * this.rng.range(0.9, 1.1);
    if (sneak && u.kind === 'char') u.lastSneak = true;
    return { hit: true, dmg: Math.max(1, Math.round(dmg)), dtype: c.dtype, crit, flank: c.flank };
  }
  // What the player sees before committing: chance, damage range and the reasons behind them.
  forecast(u, t, id, fx = u.x, fz = u.z) {
    const ab = ABILITIES[id];
    if (!ab || !t) return null;
    const save = [u.x, u.z, u.fx, u.fz];
    u.x = fx; u.z = fz;
    try {
      if (ab.kind === 'heal') {
        const amt = Math.round((ab.base || 0) + (ab.power || 0) * (u.s.heal || 0));
        return t.tags.includes('undead') ? { heal: 0, harm: amt, notes: ['Positive energy burns the undead'] } : { heal: Math.min(amt, t.maxHp - t.hp), over: Math.max(0, amt - (t.maxHp - t.hp)), notes: u.traits.has('overheal') && amt > t.maxHp - t.hp ? ['Excess becomes a ward'] : [] };
      }
      if (!ab.power) return { status: (ab.status || []).map(([sid, ch]) => `${STATUS_NAMES[sid] || sid} ${Math.round(ch * 100)}%`), notes: [] };
      const sneak = this.has(u, 'hidden');
      const c = this.attackCalc(u, t, ab, sneak);
      const notes = [];
      let k = c.mult;
      const r = t.resist?.[c.dtype];
      if (r != null) { k *= Math.max(0, r); notes.push(r === 0 ? 'Immune' : r < 0 ? 'Heals it' : r < 1 ? 'Resists' : r > 1 ? 'Weak to it' : ''); }
      if (this.has(t, 'wet') && c.dtype === 'lightning') { k *= 1.5; notes.push('Soaked: arcs and may stun'); }
      if (this.has(t, 'wet') && c.dtype === 'fire') { k *= 0.6; notes.push('Soaked: fire dulled'); }
      if (this.has(t, 'wet') && c.dtype === 'cold') notes.push('Soaked: will freeze');
      if (this.has(t, 'fortress')) k *= 0.5;
      if (sneak) notes.push('Sneak attack');
      else if (c.flank === 2) notes.push('From behind +25%');
      else if (c.flank === 1) notes.push('Flank +10%');
      if (c.highground) notes.push('High ground +15%');
      else if (c.dh >= 2 && c.physical) notes.push('Higher ground');
      if (c.combo) notes.push(`Combo ×${c.combo} +${c.combo * 12}%`);
      if (u.fury >= 5) notes.push(`Fury +${Math.round(u.fury * 0.4)}%`);
      if (c.focus) notes.push('Focused +20%');
      if (t.shield && t.traits.has('block') && c.physical) { const fx2 = Math.sign(u.x - t.x), fz2 = Math.sign(u.z - t.z); if (fx2 * t.fx + fz2 * t.fz > 0) notes.push(`Shield may block (${this.has(t, 'guard') || this.has(t, 'defend') ? 40 : 25}%)`); }
      if (t.traits.has('deflect') && isWeaponShot(u, ab, id)) notes.push('May deflect (30%)');
      if (this.has(t, 'guard') && c.physical && cheb(u.x, u.z, t.x, t.z) <= 1) notes.push('On guard: likely counter');
      if (t.s.nullify && u.lvl < t.s.nullify && c.physical) { k = 0; notes.push('Too weak to pierce its defences'); }
      if (ab.tier && t.s.spellImmune >= ab.tier) { k = 0; notes.push('Immune to this tier'); }
      const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : (ab.hits || 1);
      const min = Math.max(k ? 1 : 0, Math.round(c.lo * k * 0.9)) * hits, max = Math.round(c.hi * k * 1.1 * hits);
      if (ab.push) notes.push(`Knockback ${ab.push}`);
      for (const [sid, ch] of ab.status || []) notes.push(`${STATUS_NAMES[sid] || sid} ${Math.round(ch * 100)}%`);
      return { chance: Math.round(c.chance), min, max, crit: Math.round(c.critChance), hits, lethal: min >= t.hp, maybe: max >= t.hp, notes: notes.filter(Boolean) };
    } finally { [u.x, u.z, u.fx, u.fz] = save; }
  }
  // Free strikes and overwatch shots a path would provoke (for the move preview).
  pathThreats(u, path) {
    const out = [];
    if (u.traits.has('slippery') || this.has(u, 'hidden')) return out;
    for (let i = 1; i < path.length; i++) {
      const [px, pz] = path[i - 1], [x, z] = path[i];
      for (const h of this.units) {
        if (!h.alive || h === u || !this.hostile(h, u) || this.disabled(h)) continue;
        if (h.traits.has('zoc') && !h.reacted && !h.s.ranged && cheb(h.x, h.z, px, pz) <= 1 && cheb(h.x, h.z, x, z) > 1 && !out.some((o) => o.uid === h.uid)) out.push({ uid: h.uid, kind: 'zoc', at: i });
        if (this.has(h, 'overwatch') && cheb(h.x, h.z, x, z) <= this.shotRange(h, h.x, h.z, x, z) && this.los(h.x, h.z, x, z) && !out.some((o) => o.uid === h.uid)) out.push({ uid: h.uid, kind: 'overwatch', at: i });
      }
    }
    return out;
  }

  // Apply damage after resistances. Returns damage dealt (negative-energy healing returns 0).
  damage(t, amount, dtype, src, o = {}) {
    if (!t.alive) return 0;
    if (o.text) this.emit({ type: 'text', text: o.text });
    // Elements meeting water: lightning arcs and stuns, fire turns to steam, frost freezes.
    let shock = false, freeze = false;
    if (!o.dot && this.has(t, 'wet')) {
      if (dtype === 'lightning') { amount *= 1.5; shock = true; }
      else if (dtype === 'fire') { amount *= 0.6; this.unstat(t, 'wet'); this.emit({ type: 'react', react: 'steam', uid: t.uid, text: `Steam bursts off ${t.name}: the water dulls the fire.` }); }
      else if (dtype === 'cold' && !t.immune.includes('frozen')) freeze = true;
    }
    if (dtype !== 'true' && dtype !== 'poison' && dtype !== 'bleed') {
      if (t.s.nullify && src && src.lvl < t.s.nullify && !o.dot && !o.spell && !o.env) { this.emit({ type: 'immune', uid: t.uid, text: `${src.name}'s attack has no effect on ${t.name}. (Its power is too low to pierce ${t.name}'s defences.)` }); return 0; }
      if (o.spell && o.tier && t.s.spellImmune >= o.tier) { this.emit({ type: 'immune', uid: t.uid, text: `The spell dissolves against ${t.name}'s magic immunity.` }); return 0; }
    }
    let r = t.resist?.[dtype];
    if (dtype === 'poison' && t.immune.includes('poison')) r = 0;
    if (dtype === 'bleed' && t.immune.includes('bleed')) r = 0;
    if (r != null) {
      if (r < 0) { this.heal(t, Math.round(amount * -r), src, true); this.emit({ type: 'text', text: `${t.name} drinks in the ${dtype} energy.` }); return 0; }
      amount *= r;
    }
    if (this.has(t, 'fortress')) amount *= 0.5;
    amount = Math.round(amount);
    if (amount <= 0) { this.emit({ type: 'immune', uid: t.uid, text: `${t.name} is unaffected.` }); return 0; }
    const sh = this.stat(t, 'shield');
    if (sh && sh.value > 0) {
      const ab = Math.min(sh.value, amount);
      sh.value -= ab; amount -= ab;
      this.emit({ type: 'absorb', uid: t.uid, amount: ab });
      if (sh.value <= 0) t.statuses = t.statuses.filter((s) => s !== sh);
      if (amount <= 0) return 0;
    }
    t.hp -= amount;
    t.statuses = t.statuses.filter((s) => s.id !== 'sleep' && s.id !== 'charm' || o.dot);
    this.emit({ type: 'damage', uid: t.uid, amount, crit: !!o.crit, dtype, src: src?.uid, flank: o.flank || 0, sneak: !!o.sneak, env: !!o.env, kill: t.hp <= 0 && !(t.undying && !t.undyingUsed),
      text: `${t.name} takes ${amount}${o.crit ? ' (critical)' : ''} ${dtype === 'true' ? '' : dtype + ' '}damage.` });
    if (t.hp <= 0) {
      if (t.undying && !t.undyingUsed) { t.undyingUsed = true; t.hp = 1; this.emit({ type: 'text', uid: t.uid, text: `${t.name} refuses to fall! (Undying)` }); return amount; }
      this.kill(t, src);
    }
    this.addFury(t, 6);
    if (dtype === 'fire' && !o.dot && !o.env && this.groundAt(t.x, t.z)?.type === 'brambles') this.ignite(t.x, t.z, src);
    if (shock && t.alive) {
      if (this.rng.chance(0.4)) this.applyStatus(src || t, t, 'stun', 1, 1);
    }
    if (shock && !o.arc) {
      for (const v of this.units) {
        if (v === t || v === src || !v.alive || !this.has(v, 'wet') || cheb(v.x, v.z, t.x, t.z) > 1) continue;
        this.emit({ type: 'arc', uid: v.uid, from: t.uid, text: `Lightning arcs through the water into ${v.name}!` });
        this.damage(v, Math.round(amount * 0.5), 'lightning', src, { arc: true, spell: o.spell });
      }
    }
    if (freeze && t.alive) {
      this.unstat(t, 'wet');
      if (!t.boss || this.rng.chance(0.4)) { t.statuses.push({ id: 'frozen', turns: 1, src: src?.uid }); this.emit({ type: 'status', uid: t.uid, status: 'frozen', text: `${t.name}, soaked through, freezes solid!` }); }
    }
    return amount;
  }
  heal(t, amount, src, quiet = false) {
    if (!t.alive || amount <= 0) return 0;
    const before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + amount);
    const got = t.hp - before;
    if (got > 0) this.emit({ type: 'heal', uid: t.uid, amount: got, text: quiet ? null : `${t.name} recovers ${got} HP.` });
    if (src?.traits?.has('overheal') && !quiet && amount > got) {
      const cap = Math.round(t.maxHp * 0.3), sh = this.stat(t, 'shield');
      const ward = Math.min(Math.round((amount - got) * 0.5), cap - (sh?.value || 0));
      if (ward > 0) {
        if (sh) { sh.value += ward; sh.turns = Math.max(sh.turns, 3); } else t.statuses.push({ id: 'shield', turns: 3, value: ward, src: src.uid });
        this.emit({ type: 'ward', uid: t.uid, amount: ward, text: `A divine ward forms around ${t.name} (${ward}).` });
      }
    }
    return got;
  }
  kill(t, src) {
    t.alive = false; t.hp = 0;
    this.emit({ type: 'death', uid: t.uid, text: `${t.name} falls.` });
    if (t.side === 'enemy') {
      if (!t.summoner) {
        this.xpPool += monsterXP(t.mid, t.lvl) || 0;
        if (t.mid) { const l = rollLoot(this.rng, t.mid); this.coinLoot += l.coin; this.itemLoot.push(...l.items); }
      }
    }
    if (!t.summoner) this.corpses.push({ x: t.x, z: t.z, name: t.name, mid: t.mid, lvl: t.lvl, side: t.side });
    if (src && src.kind === 'char') {
      const d = src.deeds;
      d.kills = (d.kills || 0) + 1;
      if (t.tags.includes('undead')) d.kills_undead = (d.kills_undead || 0) + 1;
      if (t.tags.includes('beast')) d.kills_beast = (d.kills_beast || 0) + 1;
      if (t.tags.includes('human') || t.tags.includes('demihuman')) d.kills_human = (d.kills_human || 0) + 1;
      if (t.boss) d.boss_kills = (d.boss_kills || 0) + 1;
      if (src.hp / src.maxHp < 0.3) d.low_hp_kills = (d.low_hp_kills || 0) + 1;
      if (src.lastSneak) d.sneak_kills = (d.sneak_kills || 0) + 1;
      if (t.side === 'neutral') d.murders = (d.murders || 0) + 1;
    }
    if (src) src.lastSneak = false;
    if (src && src === this.cur && src.alive && src.traits.has('opportunist') && t.side !== 'neutral') {
      src.extraMove = Math.max(src.extraMove || 0, this.moveRange(src));
      this.emit({ type: 'callout', uid: src.uid, label: 'Opportunist', text: `${src.name} can move again. (Opportunist)` });
    }
    if (src && src.s.killHeal) this.heal(src, Math.round(src.maxHp * src.s.killHeal), src);
    // A Death Knight's victims rise as squire zombies.
    if (src && src.mid === 'death_knight' && t.tags.includes('humanoid') && !t.tags.includes('undead')) {
      const z = unitFromMonster('squire_zombie', src.side, { lvl: Math.max(5, t.lvl), summoner: src.uid, summonTurns: 99 });
      z.x = t.x; z.z = t.z; z.ct = 0;
      this.add(z);
      this.emit({ type: 'summon', uid: z.uid, unit: z, text: `${t.name} rises again as a squire zombie!` });
    }
    // Summons vanish with their master
    for (const v of this.units) if (v.alive && v.summoner === t.uid && v.summonTurns < 90) { v.alive = false; this.emit({ type: 'vanish', uid: v.uid, text: `${v.name} vanishes.` }); }
  }

  applyStatus(src, t, id, chance, turns, value) {
    if (!t.alive) return false;
    if (t.immune.includes(id) || (id === 'fear' && (this.has(t, 'rage') || t.traits.has('relentless')))) { if (BAD.has(id)) this.emit({ type: 'immune', uid: t.uid, text: `${t.name} is immune to ${STATUS_NAMES[id]?.toLowerCase() || id}.` }); return false; }
    if (BAD.has(id) && this.hostile(src, t)) {
      let c = chance * clamp(1 - (t.s.mdef - src.s.matk * 0.5) / 60, 0.35, 1.1);
      if (t.boss) c *= 0.4;
      if (t.lvl > src.lvl + 10) c *= 0.5;
      if (src.traits?.has('focus') && src === this.cur && !src.moved) c *= 1.25;
      if (!this.rng.chance(c)) { this.emit({ type: 'resist', uid: t.uid, text: `${t.name} resists.` }); return false; }
    }
    if (typeof value === 'string') {
      const m = value.match(/^(matk|heal)(\d+)/);
      value = m ? Math.round(10 + src.s[m[1]] * +m[2] * 1.5) : 0;
    }
    if ((id === 'poison' || id === 'burn' || id === 'bleed') && value) value = Math.round(value + src.lvl * 0.4);
    const ex = this.stat(t, id);
    if (ex) { ex.turns = Math.max(ex.turns, turns); ex.value = Math.max(ex.value || 0, value || 0); ex.src = src.uid; }
    else t.statuses.push({ id, turns, value, src: src.uid });
    this.emit({ type: 'status', uid: t.uid, status: id, text: `${t.name}: ${STATUS_NAMES[id] || id}.` });
    return true;
  }

  doSummon(u, ab, tx, tz) {
    const sm = ab.summon;
    if (sm.fromCorpse) {
      const ci = this.corpses.findIndex((c) => c.x === tx && c.z === tz);
      if (ci < 0) return;
      const c = this.corpses.splice(ci, 1)[0];
      const z = unitFromMonster('zombie', u.side, { lvl: Math.max(3, Math.round(c.lvl * 0.8)), summoner: u.uid, summonTurns: sm.turns, name: `Risen ${c.name}`, controlled: u.controlled });
      z.x = tx; z.z = tz; z.ct = 50; this.add(z);
      this.emit({ type: 'summon', uid: z.uid, unit: z, text: `${c.name} rises to serve ${u.name}.` });
      return;
    }
    const spots = [[tx, tz], ...DIRS8.map(([dx, dz]) => [tx + dx, tz + dz])].filter(([x, z]) => this.free(x, z));
    for (let i = 0; i < sm.n && i < spots.length; i++) {
      const lvl = MONSTERS[sm.id].lvl + (u.kind === 'char' ? Math.floor(u.lvl * 0.25) : 0);
      const z = unitFromMonster(sm.id, u.side, { lvl, summoner: u.uid, summonTurns: sm.turns + (u.traits.has('wild') ? 2 : 0), controlled: u.controlled });
      if (u.kind === 'char' && u.ref?.race === 'dark_elf' && MONSTERS[sm.id].tags.includes('beast')) { z.maxHp = Math.round(z.maxHp * 1.2); z.hp = z.maxHp; z.s.dmg = z.s.dmg.map((v) => v * 1.2); }
      z.x = spots[i][0]; z.z = spots[i][1]; z.ct = 40;
      z.fx = u.fx; z.fz = u.fz;
      this.add(z);
      this.emit({ type: 'summon', uid: z.uid, unit: z, text: `${u.name} summons ${z.name}!` });
    }
  }

  steal(u, t) {
    if (!t || !t.alive) return;
    if (t.kind !== 'monster' || this.rng.chance(0.45)) { this.emit({ type: 'text', text: `${u.name} finds nothing to steal.` }); return; }
    const m = MONSTERS[t.mid];
    const coin = this.rng.int(m.coin?.[0] || 0, (m.coin?.[1] || 5) * 1.5);
    if (m.loot?.length && this.rng.chance(0.5)) { const [it] = this.rng.pick(m.loot); this.itemLoot.push([it, 1]); this.emit({ type: 'text', text: `${u.name} steals ${ITEMS[it]?.name || it}!` }); }
    else { this.coinLoot += coin; this.emit({ type: 'text', text: `${u.name} lifts ${coin} copper.` }); }
  }

  // ---------------------------------------------------------------- items
  useItem(u, itemId, tx, tz) {
    const it = ITEMS[itemId];
    if (!it?.use?.battle || u.acted) return false;
    const stack = this.inv.find((s) => s.id === itemId);
    if (!stack) return false;
    const U = it.use;
    const t = this.unitAt(tx, tz);
    if (U.cast) {
      const abId = U.cast;
      const ab = ABILITIES[abId];
      const cells = this.targetCells(u, abId);
      if (!cells.some(([x, z]) => x === tx && z === tz)) return false;
      stack.n--; if (stack.n <= 0) this.inv.splice(this.inv.indexOf(stack), 1);
      u.acted = true;
      const saveMatk = u.s.matk, saveHeal = u.s.heal;
      u.s.matk = Math.max(u.s.matk, 4 + ab.tier * 6); u.s.heal = Math.max(u.s.heal, 4 + ab.tier * 6);
      u.acted = false;
      this.act(u, abId, tx, tz, { free: true });
      u.s.matk = saveMatk; u.s.heal = saveHeal;
      return true;
    }
    if (U.flee) {
      if (!this.canFlee) return false;
      stack.n--; if (stack.n <= 0) this.inv.splice(this.inv.indexOf(stack), 1);
      u.acted = true;
      this.emit({ type: 'text', text: 'Smoke billows across the field. Your party slips away.' });
      this.state = 'fled';
      return true;
    }
    if (U.dmg) {
      if (cheb(u.x, u.z, tx, tz) > (U.range || 4)) return false;
      stack.n--; if (stack.n <= 0) this.inv.splice(this.inv.indexOf(stack), 1);
      u.acted = true;
      this.emit({ type: 'act', uid: u.uid, ability: 'item', item: itemId, dtype: U.dtype, aoe: U.aoe || 0, tx, tz, anim: 'shoot', text: `${u.name} throws ${it.name}.` });
      for (let z = tz - (U.aoe || 0); z <= tz + (U.aoe || 0); z++) for (let x = tx - (U.aoe || 0); x <= tx + (U.aoe || 0); x++) {
        const v = this.unitAt(x, z);
        if (v && this.hostile(u, v)) {
          this.damage(v, Math.round(U.dmg * this.rng.range(0.9, 1.1) * (U.dtype === 'holy' && (v.tags.includes('undead') || v.tags.includes('demon')) ? 1.6 : 1)), U.dtype, u, {});
          if (U.status && v.alive) this.applyStatus(u, v, ...U.status);
        }
      }
      this.checkEnd();
      return true;
    }
    if (!t || this.hostile(u, t) || cheb(u.x, u.z, tx, tz) > 1) return false;
    stack.n--; if (stack.n <= 0) this.inv.splice(this.inv.indexOf(stack), 1);
    u.acted = true;
    this.emit({ type: 'act', uid: u.uid, ability: 'item', item: itemId, tx, tz, tuid: t.uid, anim: 'cast', text: `${u.name} uses ${it.name}${t !== u ? ' on ' + t.name : ''}.` });
    const undead = t.tags.includes('undead');
    let amt = (U.heal || 0) + (U.healPct ? Math.round(t.maxHp * U.healPct) : 0);
    if (amt) {
      if (U.negative ? !undead : undead) { this.damage(t, Math.round(amt * 0.6), U.negative ? 'negative' : 'holy', null, {}); this.emit({ type: 'text', text: undead ? `The potion's positive energy burns ${t.name}!` : `The salve sickens ${t.name}.` }); }
      else this.heal(t, amt, u);
    }
    if (U.mp) t.mp = Math.min(t.maxMp, t.mp + U.mp);
    if (U.sp) t.sp = Math.min(t.maxSp, t.sp + U.sp);
    if (U.cure) t.statuses = t.statuses.filter((s) => !U.cure.includes(s.id));
    this.checkEnd();
    return true;
  }

  tryFlee(u) {
    if (!this.canFlee || u.acted) return false;
    u.acted = true;
    const mine = this.alive('ally'), theirs = this.alive('enemy');
    const avg = (a) => a.reduce((s, v) => s + this.speedOf(v), 0) / Math.max(1, a.length);
    const ch = clamp(0.45 + (avg(mine) - avg(theirs)) * 0.05, 0.1, 0.9);
    if (this.rng.chance(ch)) { this.state = 'fled'; this.emit({ type: 'text', text: 'You break away and flee!' }); return true; }
    this.emit({ type: 'text', text: 'You try to flee, but the enemy cuts you off!' });
    return true;
  }

  checkEnd() {
    if (this.state !== 'active') return;
    const foes = this.alive('enemy');
    const friends = this.units.filter((u) => u.alive && u.side === 'ally' && !u.summoner);
    if (!foes.length) { this.state = 'victory'; this.emit({ type: 'end', text: 'Victory!' }); }
    else if (!friends.length) { this.state = 'defeat'; this.emit({ type: 'end', text: 'Your party has fallen.' }); }
  }

  // ---------------------------------------------------------------- AI
  // Plans and executes a full turn for an AI-controlled unit.
  runAI(u) {
    const ev = [];
    if (u.ai === 'civilian') return this.aiCivilian(u);
    // Fleeing monsters
    if (u.side === 'enemy' && u.flee && u.hp / u.maxHp < 0.3 && this.alive('enemy').length <= this.alive('ally').length && this.rng.chance(u.flee)) {
      u.alive = false; this.fled.push(u);
      this.emit({ type: 'flee', uid: u.uid, text: `${u.name} flees!` });
      this.checkEnd();
      return;
    }
    const foes = this.foesOf(u);
    if (!foes.length) { this.endTurn(u); return; }
    // fear: run away
    if (this.has(u, 'fear') && !this.has(u, 'rage')) {
      const reach = this.reachable(u);
      let best = null, bd = -1;
      for (const n of reach.values()) { const d = Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))); if (d > bd) { bd = d; best = n; } }
      if (best) this.move(u, best.x, best.z);
      this.emit({ type: 'text', text: `${u.name} cowers in fear.` });
      this.endTurn(u);
      return;
    }
    // cowards break off when hurt: back away, take a parting shot if one is there
    if (u.style === 'coward' && u.hp / u.maxHp < 0.4 && !this.has(u, 'rage')) {
      this.emit({ type: 'text', text: `${u.name} backs away.` });
      this.aiRetreat(u, foes, 9);
      if (u.alive && this.state === 'active' && !u.acted) {
        const c = this.targetCells(u, 'attack');
        if (c.length) this.act(u, 'attack', c[0][0], c[0][1]);
      }
      if (this.state === 'active' && this.cur === u) this.endTurn(u);
      return;
    }
    const taunt = this.stat(u, 'taunt');
    const taunter = taunt && this.units.find((v) => v.uid === taunt.src && v.alive);
    const plan = this.bestPlan(u, taunter);
    if (plan) {
      if (plan.x !== u.x || plan.z !== u.z) this.move(u, plan.x, plan.z);
      if (this.state === 'active' && u.alive) this.act(u, plan.id, plan.tx, plan.tz);
      // skirmishers and casters fall back after attacking; flowing monks and opportunists use their extra steps
      if (this.state === 'active' && u.alive && this.cur === u) this.aiReposition(u);
    } else {
      // approach the most attractive foe
      const reach = this.reachable(u);
      const target = taunter || foes.reduce((a, b) => (this.threat(u, a) > this.threat(u, b) ? a : b));
      const ranged = u.s.ranged || u.ai === 'ranged' || u.style === 'caster' || u.style === 'skirmish' || u.style === 'support';
      const pref = ranged ? Math.max(2, Math.min(u.s.range, 4)) : 1;
      let best = null, bd = 1e9;
      for (const n of reach.values()) {
        let d = Math.abs(this.pathDist(n.x, n.z, target, u) - pref) + n.cost * 0.05 - this.posScore(u, n, ABILITIES.attack, target.x, target.z, foes, this.units.filter((v) => v.alive && v.side === u.side)) * 0.15;
        if (this.groundAt(n.x, n.z)?.type === 'fire') d += 6;
        if (d < bd) { bd = d; best = n; }
      }
      if (best && (best.x !== u.x || best.z !== u.z)) this.move(u, best.x, best.z);
      // nothing to hit: rangers watch the approaches; guards simply hold (ending the turn raises their guard)
      if (this.state === 'active' && u.alive && this.canOverwatch(u)) this.setOverwatch(u);
    }
    if (this.state === 'active' && this.cur === u) this.endTurn(u);
  }
  aiRetreat(u, foes, pref) {
    let best = null, bs = -1e9;
    for (const n of this.reachable(u).values()) {
      const d = Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z)));
      let sc = -Math.abs(Math.min(d, pref) - pref) * 3 - n.cost * 0.2;
      const g = this.groundAt(n.x, n.z);
      if (g?.type === 'fire') sc -= 20;
      if (g?.type === 'brambles' && !u.flying) sc -= 3;
      if (!u.traits.has('slippery')) for (const f of foes) if (f.traits.has('zoc') && cheb(f.x, f.z, u.x, u.z) <= 1 && cheb(f.x, f.z, n.x, n.z) > 1) sc -= 6;
      if (sc > bs) { bs = sc; best = n; }
    }
    if (best && (best.x !== u.x || best.z !== u.z)) this.move(u, best.x, best.z);
  }
  aiReposition(u) {
    if (!this.canMove(u)) return;
    const st = u.style;
    if (!(u.s.ranged || ['skirmish', 'caster', 'support', 'flanker', 'coward'].includes(st))) return; // brutes and defenders stay in your face
    const foes = this.foesOf(u);
    if (!foes.length) return;
    this.aiRetreat(u, foes, u.s.ranged || st === 'caster' || st === 'support' ? Math.max(3, Math.min(u.s.range, 4)) : 2);
  }
  threat(u, t) {
    const d = cheb(u.x, u.z, t.x, t.z);
    let s = (1 - t.hp / t.maxHp) * 40 + (t.isPlayer ? 8 : 0) + (t.side === 'neutral' ? 6 : 0) - d * 3 + (t.s.heal > 6 ? 5 : 0);
    const st = u.style;
    if (st === 'brute' || st === 'relentless') s -= d * 3; // whatever is closest
    if (st === 'coward') s += t.hp < 30 ? 12 : -t.hp / 20; // the weakest
    if (st === 'pack') s += this.units.filter((v) => v.alive && v !== u && v.side === u.side && cheb(v.x, v.z, t.x, t.z) <= 1).length * 8; // gang up
    if (st === 'flanker' || st === 'skirmish') s += t.s.ranged || t.s.heal > 6 ? 8 : 0; // the soft back line
    if (this.has(t, 'mark')) s += 8;
    return s;
  }
  // How much a unit of this temperament likes standing on cell n for this action.
  posScore(u, n, ab, tx, tz, foes, friends) {
    let p = 0;
    const st = u.style;
    const near = foes.length ? Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) : 9;
    const rangedish = u.s.ranged || st === 'caster' || st === 'skirmish' || st === 'support' || u.ai === 'caster' || u.ai === 'ranged';
    if (rangedish) p += Math.min(st === 'skirmish' ? 4 : 3, near) * (st === 'skirmish' ? 2.5 : 1.5) - (near <= 1 ? 6 : 0);
    const g = this.groundAt(n.x, n.z);
    if (g?.type === 'fire') p -= 18;
    if (g?.type === 'brambles' && !u.flying) p -= 4;
    if (g?.type === 'holy') p += u.tags.includes('undead') ? -12 : g.side === u.side ? 4 : 0;
    if (g?.type === 'smoke' && rangedish) p += 3;
    if (rangedish && foes.length) p += clamp(this.h(n.x, n.z) - Math.max(...foes.map((f) => this.h(f.x, f.z))), 0, 4) * (u.traits.has('highground') ? 1.6 : 0.6);
    const t = this.unitAt(tx, tz);
    if (t && t !== u && this.hostile(u, t) && ab.kind === 'melee' && cheb(n.x, n.z, t.x, t.z) <= 1) {
      const dot = Math.sign(n.x - t.x) * t.fx + Math.sign(n.z - t.z) * t.fz;
      p += (dot > 0 ? 0 : dot === 0 ? 1 : 2) * (st === 'pack' || st === 'flanker' ? 6 : 2);
      if (st === 'pack') p += friends.filter((f) => f !== u && cheb(f.x, f.z, t.x, t.z) <= 1).length * 3;
    }
    if (st === 'defender') {
      const soft = friends.filter((f) => f !== u && (f.s.ranged || f.s.heal > 6 || f.hp / f.maxHp < 0.5));
      if (soft.length) p -= Math.min(...soft.map((f) => cheb(n.x, n.z, f.x, f.z))) * 0.8;
    }
    if (u.traits.has('focus') && n.x === u.x && n.z === u.z && ab.stat === 'matk') p += 6;
    if (!u.traits.has('slippery')) for (const f of foes) if (f.traits.has('zoc') && cheb(f.x, f.z, u.x, u.z) <= 1 && cheb(f.x, f.z, n.x, n.z) > 1) p -= 5;
    return p;
  }
  pathDist(x, z, t) { return cheb(x, z, t.x, t.z); }
  aiCivilian(u) {
    const foes = this.foesOf(u);
    const reach = this.reachable(u);
    let best = null, bd = -1;
    for (const n of reach.values()) { const d = foes.length ? Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) : 0; if (d > bd) { bd = d; best = n; } }
    if (best) this.move(u, best.x, best.z);
    this.endTurn(u);
  }
  // Evaluate (cell, ability, target) combinations.
  bestPlan(u, taunter) {
    const reach = [...this.reachable(u).values()];
    let best = null, bs = 0;
    const abilities = [...new Set(['attack', ...u.abilities])].filter((id) => !this.canUse(u, id));
    const foes = this.foesOf(u);
    const friends = this.units.filter((v) => v.alive && v.side === u.side);
    for (const id of abilities) {
      const ab = ABILITIES[id];
      if (ab.kind === 'utility' && !ab.teleportBehind) continue;
      if (ab.fieldOnly) continue;
      // self-targeted buffs/aoes: evaluate once from the best cell
      for (const n of reach) {
        if (ab.charge && (n.x !== u.x || n.z !== u.z)) continue; // a charge is the move
        const cells = this.targetCells(u, id, n.x, n.z);
        for (const [tx, tz] of cells) {
          const s = this.score(u, id, ab, n, tx, tz, foes, friends, taunter);
          const total = s - n.cost * 0.4 + this.posScore(u, n, ab, tx, tz, foes, friends);
          if (s > 0 && total > bs) { bs = total; best = { x: n.x, z: n.z, id, tx, tz }; }
        }
        // pure self-buffs don't depend on position: evaluate them from the current cell only
        if (ab.target === 'self' && !ab.power && !ab.aoe) break;
      }
    }
    return best;
  }
  score(u, id, ab, from, tx, tz, foes, friends, taunter) {
    const ox = u.x, oz = u.z;
    u.x = from.x; u.z = from.z;
    let s = 0;
    try {
      if (ab.kind === 'summon') return this.units.filter((v) => v.alive && v.summoner === u.uid).length ? 0 : 30;
      if (ab.kind === 'heal') {
        const area = ab.allies ? friends.filter((f) => cheb(f.x, f.z, u.x, u.z) <= (ab.aoe || 0)) : [this.unitAt(tx, tz)].filter(Boolean);
        for (const f of area) { if (f.tags.includes('undead')) { s -= 10; continue; } const miss = f.maxHp - f.hp; if (f.hp / f.maxHp < 0.6) s += Math.min(miss, (ab.base || 0) + (ab.power || 0) * u.s.heal) * 1.2; }
        return s * (u.style === 'support' ? 1.5 : 1);
      }
      if (ab.ground && ab.kind === 'buff' && ab.target === 'cell') { // consecrated ground
        for (const [x, z] of this.area(u, id, tx, tz)) {
          const t = this.unitAt(x, z);
          if (!t) continue;
          if (t.tags.includes('undead')) s += this.hostile(u, t) ? 10 : -10;
          else if (!this.hostile(u, t)) s += t.hp < t.maxHp * 0.8 ? 6 : 1.5;
        }
        return s - (ab.mp || 0) * 0.35 - 4;
      }
      if (ab.kind === 'buff' || (ab.kind === 'debuff' && ab.target !== 'enemy' && !ab.aoe)) {
        const sts = ab.selfStatus || ab.status || [];
        if (!sts.length) return 0;
        const tgts = ab.selfStatus ? (ab.allies ? friends.filter((f) => cheb(f.x, f.z, u.x, u.z) <= (ab.aoe || 0)) : [u]) : [this.unitAt(tx, tz)].filter(Boolean);
        for (const t of tgts) for (const [sid] of sts) if (!this.has(t, sid)) s += sid === 'shield' ? (t.hp / t.maxHp < 0.7 ? 14 : 4) : 7;
        if (this.cur && this.turn < 2) s *= 0.7;
        return s * (foes.some((f) => cheb(f.x, f.z, u.x, u.z) <= 6) ? 1 : 0.3);
      }
      const area = ab.aoe || ab.line ? this.area(u, id, tx, tz) : [[tx, tz]];
      for (const [x, z] of area) {
        const t = this.unitAt(x, z);
        if (!t || t === u) continue;
        if (!this.hostile(u, t)) { if (ab.aoe || ab.line) s -= 12; continue; }
        if (ab.onlyTag && !t.tags.includes(ab.onlyTag)) continue;
        let exp = 0;
        if (ab.power) {
          const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : ab.hits || 1;
          if (ab.stat) exp = ((ab.base || 0) + ab.power * u.s[ab.stat]) * 22 / (22 + t.s.mdef) * hits;
          else exp = ((u.s.dmg[0] + u.s.dmg[1]) / 2 + u.s.atkFlat) * ab.power * hits * 20 / (20 + t.s.def);
          const dt = ab.dtype === 'weapon' || !ab.dtype ? u.s.dtype : ab.dtype;
          const r = t.resist?.[dt];
          if (r != null) exp *= r;
          if (this.has(t, 'wet')) { if (dt === 'lightning') exp *= 1.6; else if (dt === 'fire') exp *= 0.6; else if (dt === 'cold') exp += 15; }
          if (this.has(t, 'frozen') && dt === 'blunt') exp *= 1.3;
          for (const [tag, m] of Object.entries(ab.vs || {})) if (t.tags.includes(tag)) exp *= m;
          if (t.s.nullify && u.lvl < t.s.nullify) exp = 0;
          if (ab.tier && t.s.spellImmune >= ab.tier) exp = 0;
          const hc = ab.kind === 'melee' || ab.kind === 'ranged' ? clamp(u.s.acc + (ab.acc || 0) - t.s.eva, 5, 98) / 100 : 0.9;
          exp *= hc;
          if (exp >= t.hp) exp += 25 + (t.boss ? 30 : 0);
        }
        for (const [sid, ch] of ab.status || []) if (!this.has(t, sid) && !t.immune.includes(sid)) exp += 8 * ch * (DISABLING.has(sid) ? 2 : 1);
        if (ab.push) exp += 5 * ab.push * (u.style === 'brute' ? 2 : 1);
        if (ab.ground && ab.ground[0] !== 'smoke') exp += 3;
        if (ab.dtype === 'fire' && this.groundAt(x, z)?.type === 'brambles') exp += 6;
        if (taunter && t !== taunter) exp *= 0.3;
        exp *= 1 + this.threat(u, t) / 80;
        s += Math.max(0, exp);
      }
      const cost = (ab.mp || 0) * 0.35 + (ab.sp || 0) * 0.3;
      return s - cost;
    } finally { u.x = ox; u.z = oz; }
  }

  // ---------------------------------------------------------------- results
  results() {
    return { state: this.state, xp: this.xpPool, coin: this.coinLoot, items: this.itemLoot, units: this.units };
  }
}

// Build a battle grid from the voxel world around (cx, cz) at height near ny.
export function gridFromWorld(world, cx, cz, ny, w = 13, h = 11, isBlockSolid) {
  const ox = Math.round(cx - w / 2), oz = Math.round(cz - h / 2);
  const height = new Int16Array(w * h), blocked = new Uint8Array(w * h), water = new Uint8Array(w * h), blockH = new Float32Array(w * h);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x, wx = ox + x, wz = oz + z;
    let y = world.surfaceY(wx, wz, ny, 5, 8);
    if (y == null) { blocked[i] = 1; height[i] = ny; blockH[i] = ny + 3; continue; }
    height[i] = y;
    if (world.isWater(wx, y - 1, wz)) { water[i] = 1; if (world.isWater(wx, y - 2, wz)) { blocked[i] = 1; blockH[i] = y - 1; } }
    if (world.isWater(wx, y, wz)) { water[i] = 1; }
    // a 'roof' directly above (cave ceiling) is fine; trees and walls next to the cell are what matter
    if (Math.abs(y - ny) > 6) { blocked[i] = 1; blockH[i] = Math.max(y, ny) + 1; }
  }
  return { w, h, ox, oz, height, blocked, water, blockH };
}

// Keep only the cells connected to (sx, sz) by walkable steps; the rest are blocked. Walls stay walls for
// line of sight; open ground beyond them only blocks movement and placement.
export function connectGrid(grid, sx, sz) {
  const { w, h, height, blocked, blockH } = grid;
  const seen = new Uint8Array(w * h);
  const s0 = sz * w + sx;
  if (sx < 0 || sz < 0 || sx >= w || sz >= h) return grid;
  blocked[s0] = 0;
  seen[s0] = 1;
  const q = [s0];
  while (q.length) {
    const i = q.pop(), x = i % w, z = (i - x) / w;
    for (const [dx, dz] of DIRS4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
      const j = nz * w + nx;
      if (seen[j] || blocked[j]) continue;
      const dh = height[j] - height[i];
      if (dh > 2 || dh < -4) continue;
      seen[j] = 1; q.push(j);
    }
  }
  for (let i = 0; i < w * h; i++) if (!seen[i] && !blocked[i]) { blocked[i] = 1; blockH[i] = height[i]; }
  grid.reach = seen;
  return grid;
}

// Party XP share.
export function xpShare(total, n) { return Math.round(total * (n <= 1 ? 1 : 1.5 / (n + 0.5))); }
