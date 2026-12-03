// Turn-based tactical squad combat on a height-mapped grid cut from the voxel world.
// Pure logic: produces event lists that the battle view animates.
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS, monsterStats, monsterXP, rollLoot } from '../data/monsters.js';
import { derived, actives, passives, totalLevel } from './character.js';
import { RNG, clamp } from '../core/math.js';

const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const STATUS_NAMES = {
  stun: 'Stunned', sleep: 'Asleep', charm: 'Charmed', fear: 'Afraid', root: 'Rooted', slow: 'Slowed', haste: 'Hasted', poison: 'Poisoned', burn: 'Burning',
  bleed: 'Bleeding', regen: 'Regenerating', blind: 'Blinded', atk_up: 'Attack up', atk_down: 'Attack down', def_up: 'Defence up', def_down: 'Defence down',
  mdef_up: 'Magic defence up', eva_up: 'Evasion up', acc_up: 'Accuracy up', shield: 'Shielded', hidden: 'Hidden', mark: 'Marked', taunt: 'Taunted',
  guarded: 'Guarded', fortress: 'Fortress', rage: 'Rage', bless: 'Blessed', flameblade: 'Flame blade', defend: 'Defending', sunweak: 'Sunlight weakness',
};
const DISABLING = new Set(['stun', 'sleep', 'charm']);
const BAD = new Set(['stun', 'sleep', 'charm', 'fear', 'root', 'slow', 'poison', 'burn', 'bleed', 'blind', 'atk_down', 'def_down', 'mark', 'taunt']);

export const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));

// ---------------------------------------------------------------------------------------------
// Units
export function unitFromChar(c, side, o = {}) {
  const d = derived(c, o.ctx || {});
  return {
    uid: o.uid || c.id, side, name: c.name, kind: 'char', ref: c, lvl: d.L, castL: Math.max(1, d.cast.arcane + d.cast.divine + d.cast.nature), isPlayer: !!c.isPlayer,
    hp: Math.max(1, Math.min(c.hp, d.maxHp)), maxHp: d.maxHp, mp: Math.min(c.mp, d.maxMp), maxMp: d.maxMp, sp: Math.min(c.sp, d.maxSp), maxSp: d.maxSp,
    s: { atkFlat: d.atkFlat, atkPct: d.atkPct, dmg: d.dmg, matk: d.matk, heal: d.heal, def: d.def, mdef: d.mdef, acc: d.acc, eva: d.eva, crit: d.crit, critMult: d.critMult, move: d.move, speed: d.speed, range: d.range, minRange: d.minRange, ranged: d.ranged, dtype: d.dtype, castFail: d.castFail, regen: d.regen, drain: d.drain, counter: d.counter, killHeal: d.killHeal, nullify: d.nullify, spellImmune: d.spellImmune },
    weaponKind: d.weapon.weapon?.vis, shield: d.shield, sword: !!d.weapon.weapon?.sword,
    abilities: actives(c), passives: passives(c), tags: d.undead ? ['undead', 'humanoid'] : ['humanoid', c.race === 'human' ? 'human' : 'demihuman'],
    resist: d.resist, immune: d.immune, flying: d.flying, undying: d.undying ? 1 : 0, statuses: d.sunWeak ? [{ id: 'sunweak', turns: 99, value: 0 }] : [],
    controlled: o.controlled ?? side === 'ally', ai: c.tactic || 'balanced', look: c.look, race: c.race, cds: {}, uses: {}, ct: 0, alive: true, deeds: {}, x: 0, z: 0, fx: 0, fz: 1,
  };
}

export function unitFromMonster(id, side, o = {}) {
  const m = MONSTERS[id];
  const st = monsterStats(id, o.lvl);
  const ranged = m.ranged || 0;
  const boss = m.tags.includes('boss');
  const pas = (m.abilities || []).filter((a) => ABILITIES[a]?.kind === 'passive');
  const P = (k) => pas.reduce((s, a) => s + (ABILITIES[a].mods?.[k] || 0), 0);
  return {
    uid: o.uid || `${id}_${Math.random().toString(36).slice(2, 7)}`, side, name: o.name || m.name, kind: 'monster', mid: id, lvl: st.lvl, boss,
    hp: st.hp, maxHp: st.hp, mp: st.mp, maxMp: st.mp, sp: st.sp, maxSp: st.sp,
    s: { atkFlat: 0, atkPct: 0, dmg: [st.atk * 0.85, st.atk * 1.15], matk: st.matk, heal: st.heal, def: st.def, mdef: st.mdef, acc: st.acc, eva: st.eva, crit: st.crit, critMult: 1.5, move: st.move, speed: st.speed, range: ranged || 1, minRange: ranged ? 2 : 0, ranged: !!ranged, dtype: m.dtype || 'blunt', castFail: 0, regen: P('regen'), drain: 0, counter: P('counter'), killHeal: 0, nullify: P('nullify'), spellImmune: P('spellImmune') },
    abilities: (m.abilities || []).filter((a) => ABILITIES[a] && ABILITIES[a].kind !== 'passive'), passives: pas, tags: m.tags, resist: m.resist || {}, immune: m.immune || [],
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
  };
}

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
    for (const u of o.allies || []) this.add(u);
    for (const u of o.enemies || []) this.add(u);
    for (const u of o.neutrals || []) this.add(u);
    this.place(o.placement);
    this.cur = null;
    this.events = [];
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

  // Initial placement: allies at the near edge (z small), enemies at the far edge.
  place(pl) {
    const g = this.grid;
    const used = new Set();
    const put = (u, zone) => {
      let best = null, bd = 1e9;
      for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) {
        if (used.has(x + ',' + z) || g.blocked[this.idx(x, z)] || g.water[this.idx(x, z)]) continue;
        const d = zone(x, z) + this.rng.float() * 0.5;
        if (d < bd) { bd = d; best = [x, z]; }
      }
      if (best) { u.x = best[0]; u.z = best[1]; used.add(best.join(',')); }
    };
    const cx = g.w / 2;
    const sides = { ally: [], enemy: [], neutral: [] };
    for (const u of this.units) sides[u.side].push(u);
    sides.ally.forEach((u, i) => put(u, (x, z) => Math.abs(z - (pl?.allyZ ?? 2)) * 2 + Math.abs(x - (cx + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.5))));
    sides.enemy.forEach((u, i) => put(u, (x, z) => Math.abs(z - (pl?.enemyZ ?? g.h - 3)) * 2 + Math.abs(x - (cx + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.5))));
    sides.neutral.forEach((u) => put(u, (x, z) => Math.abs(z - g.h / 2) + Math.abs(x - cx) * 0.5 + this.rng.float() * 6));
    for (const u of this.units) { u.fx = 0; u.fz = u.side === 'enemy' ? -1 : 1; }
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
        this.events = [];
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

  startTurn(u) {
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
    // remove 'defend' and 'fortress' from the previous round
    u.statuses = u.statuses.filter((s) => s.id !== 'defend' && s.id !== 'fortress');
  }
  endTurn(u, forced = false) {
    if (!forced && !u.acted && !u.moved) u.statuses.push({ id: 'defend', turns: 1 });
    for (const s of u.statuses) if (s.id !== 'defend' && s.id !== 'fortress') s.turns--;
    u.statuses = u.statuses.filter((s) => s.turns > 0 || s.id === 'defend' || s.id === 'fortress');
    u.ct += (u.moved ? 0 : 20) + (u.acted ? 0 : 20); // waiting brings your next turn sooner
    this.cur = null;
    this.checkEnd();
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
    if (u.moved) return out;
    const max = this.moveRange(u);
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
        let cost = c.cost + 1 + (!u.flying && dh === 2 ? 1 : 0) + (!u.flying && this.grid.water[this.idx(nx, nz)] && u.race !== 'lizardman' ? 1 : 0);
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
    const r = this.reachable(u).get(x + ',' + z);
    if (!r || u.moved) return false;
    const path = [];
    for (let n = r; n; n = n.prev) path.unshift([n.x, n.z]);
    if (path.length > 1) {
      const [px, pz] = path[path.length - 2];
      u.fx = Math.sign(x - px); u.fz = Math.sign(z - pz);
    }
    u.x = x; u.z = z; u.moved = true;
    // Hidden units are revealed when they move next to an enemy? No: hiding persists until acting.
    this.emit({ type: 'move', uid: u.uid, path });
    return true;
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
    for (let z = fz - mx; z <= fz + mx; z++) for (let x = fx - mx; x <= fx + mx; x++) {
      if (!this.inside(x, z)) continue;
      const d = cheb(fx, fz, x, z);
      if (d > mx || d < mn) continue;
      const t = this.unitAt(x, z);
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
    if (tx !== u.x || tz !== u.z) { u.fx = Math.sign(tx - u.x); u.fz = Math.sign(tz - u.z); }
    const wasHidden = this.has(u, 'hidden');
    if (ab.kind !== 'buff' || ab.target !== 'self') u.statuses = u.statuses.filter((s) => s.id !== 'hidden');
    const isSpell = !!ab.tier || ab.kind === 'spell' || (ab.mp && !ab.sp && ab.school !== 'martial');
    this.emit({ type: 'act', uid: u.uid, ability: id, tx, tz, anim: ab.kind === 'melee' ? 'attack' : ab.kind === 'ranged' || (id === 'attack' && u.s.ranged) ? 'shoot' : 'cast', text: id === 'attack' ? null : `${u.name} uses ${ab.name}.` });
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
    for (let i = 0; i < hits && t.alive; i++) {
      if (ab.power == null || ab.power === 0) break;
      const r = this.attackRoll(u, t, ab, sneak && i === 0);
      if (!r.hit) { this.emit({ type: 'miss', uid: t.uid, src: u.uid, text: `${u.name} misses ${t.name}.` }); continue; }
      anyHit = true;
      const dealt = this.damage(t, r.dmg, r.dtype, u, { crit: r.crit, spell: !physical, tier: ab.tier, ab: id });
      if (r.crit && u.kind === 'char') { u.deeds.crits = (u.deeds.crits || 0) + 1; if (u.sword) u.deeds.crits_sword = (u.deeds.crits_sword || 0) + 1; }
      const ls = (ab.lifesteal || 0) + (physical ? u.s.drain || 0 : 0);
      if (ls && dealt > 0 && !t.tags.includes('undead') && !t.tags.includes('construct')) this.heal(u, Math.round(dealt * ls), u, true);
      // flame blade
      if (physical && this.has(u, 'flameblade') && t.alive) this.damage(t, Math.round(4 + u.lvl * 0.6), 'fire', u, {});
      // execute
      if (ab.execute && t.alive && !t.boss && t.hp / t.maxHp < ab.execute) { this.emit({ type: 'text', text: `${u.name} finishes ${t.name}!` }); this.damage(t, t.hp + 999, 'true', u, { execute: true }); }
      // counter attack
      if (physical) {
        if (t.alive && t.s.counter && cheb(u.x, u.z, t.x, t.z) <= 1 && this.rng.chance(t.s.counter) && !DISABLING.has(t.statuses.find((s) => DISABLING.has(s.id))?.id)) {
          const cr = this.attackRoll(t, u, ABILITIES.attack, false);
          this.emit({ type: 'act', uid: t.uid, ability: 'attack', tx: u.x, tz: u.z, anim: 'attack', text: `${t.name} counters!` });
          if (cr.hit) this.damage(u, cr.dmg, cr.dtype, t, { crit: cr.crit });
        }
      }
    }
    if ((anyHit || ab.power == null || ab.power === 0) && t.alive) for (const [sid, ch, turns, val] of ab.status || []) this.applyStatus(u, t, sid, ch, turns, val);
  }

  attackRoll(u, t, ab, sneak) {
    const physical = ab.kind === 'melee' || ab.kind === 'ranged';
    const rng = this.rng;
    let acc = u.s.acc + (ab.acc || 0) + (this.stat(u, 'acc_up')?.value || 0) + (this.has(u, 'bless') ? 10 : 0) - (this.has(u, 'blind') ? 30 : 0);
    let eva = t.s.eva + (this.stat(t, 'eva_up')?.value || 0) - (DISABLING.has(t.statuses.find((s) => DISABLING.has(s.id))?.id) ? 100 : 0) + (this.has(t, 'defend') ? 10 : 0);
    // flanking
    const fromX = Math.sign(u.x - t.x), fromZ = Math.sign(u.z - t.z);
    const dot = fromX * t.fx + fromZ * t.fz;
    let flank = 0;
    if (physical && cheb(u.x, u.z, t.x, t.z) <= 1) flank = dot > 0 ? 0 : dot === 0 ? 1 : 2;
    if (sneak) flank = 2;
    if (flank === 2) acc += 15;
    const dh = this.h(u.x, u.z) - this.h(t.x, t.z);
    if (dh >= 2) acc += 5;
    let chance = physical ? clamp(acc - eva, 5, 98) : ab.sure ? 100 : clamp(92 - eva * 0.25 + (u.s.matk - t.s.mdef) * 0.3, 55, 99);
    const hit = rng.float() * 100 < chance;
    if (!hit) return { hit: false };
    let dmg, dtype;
    if (ab.stat === 'matk' || ab.stat === 'heal') {
      dmg = (ab.base || 0) + (ab.power || 0) * u.s[ab.stat];
      dmg *= 22 / (22 + t.s.mdef * (this.has(t, 'mdef_up') ? 1 + this.stat(t, 'mdef_up').value : 1));
      dtype = ab.dtype;
    } else {
      const [a, b] = u.s.dmg;
      dmg = (a + rng.float() * (b - a) + u.s.atkFlat) * (ab.power ?? 1) + (ab.addMatk ? ab.addMatk * u.s.matk : 0);
      let def = t.s.def * (1 - (ab.ignoreDef || 0));
      const du = this.stat(t, 'def_up'), dd = this.stat(t, 'def_down');
      if (du) def *= 1 + du.value; if (dd) def *= 1 - dd.value;
      if (this.has(t, 'defend')) def *= 1.5;
      if (this.has(t, 'rage')) def *= 0.75;
      dmg *= 20 / (20 + Math.max(0, def));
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
    for (const [tag, m] of Object.entries(ab.vs || {})) if (t.tags.includes(tag)) mult *= m;
    let crit = false;
    if (physical || ab.critBonus) {
      const cc = u.s.crit + (ab.critBonus || 0) + (flank === 2 ? 10 : 0);
      if (rng.float() * 100 < cc) { crit = true; mult *= u.s.critMult; }
    }
    dmg *= Math.max(0.1, mult) * rng.range(0.9, 1.1);
    if (sneak && u.kind === 'char') u.lastSneak = true;
    return { hit: true, dmg: Math.max(1, Math.round(dmg)), dtype, crit };
  }

  // Apply damage after resistances. Returns damage dealt (negative-energy healing returns 0).
  damage(t, amount, dtype, src, o = {}) {
    if (!t.alive) return 0;
    if (dtype !== 'true' && dtype !== 'poison' && dtype !== 'bleed') {
      if (t.s.nullify && src && src.lvl < t.s.nullify && !o.dot && !o.spell) { this.emit({ type: 'immune', uid: t.uid, text: `${src.name}'s attack has no effect on ${t.name}. (Its power is too low to pierce ${t.name}'s defences.)` }); return 0; }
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
    this.emit({ type: 'damage', uid: t.uid, amount, crit: !!o.crit, dtype, src: src?.uid, text: `${t.name} takes ${amount}${o.crit ? ' (critical)' : ''} ${dtype === 'true' ? '' : dtype + ' '}damage.` });
    if (t.hp <= 0) {
      if (t.undying && !t.undyingUsed) { t.undyingUsed = true; t.hp = 1; this.emit({ type: 'text', uid: t.uid, text: `${t.name} refuses to fall! (Undying)` }); return amount; }
      this.kill(t, src);
    }
    return amount;
  }
  heal(t, amount, src, quiet = false) {
    if (!t.alive || amount <= 0) return 0;
    const before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + amount);
    const got = t.hp - before;
    if (got > 0) this.emit({ type: 'heal', uid: t.uid, amount: got, text: quiet ? null : `${t.name} recovers ${got} HP.` });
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
    if (t.immune.includes(id) || (id === 'fear' && this.has(t, 'rage'))) { if (BAD.has(id)) this.emit({ type: 'immune', uid: t.uid, text: `${t.name} is immune to ${STATUS_NAMES[id]?.toLowerCase() || id}.` }); return false; }
    if (BAD.has(id) && this.hostile(src, t)) {
      let c = chance * clamp(1 - (t.s.mdef - src.s.matk * 0.5) / 60, 0.35, 1.1);
      if (t.boss) c *= 0.4;
      if (t.lvl > src.lvl + 10) c *= 0.5;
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
      const z = unitFromMonster(sm.id, u.side, { lvl, summoner: u.uid, summonTurns: sm.turns, controlled: u.controlled });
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
      this.emit({ type: 'act', uid: u.uid, ability: 'item', tx, tz, anim: 'shoot', text: `${u.name} throws ${it.name}.` });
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
    this.emit({ type: 'act', uid: u.uid, ability: 'item', tx, tz, anim: 'cast', text: `${u.name} uses ${it.name}${t !== u ? ' on ' + t.name : ''}.` });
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
    const taunt = this.stat(u, 'taunt');
    const taunter = taunt && this.units.find((v) => v.uid === taunt.src && v.alive);
    const plan = this.bestPlan(u, taunter);
    if (plan) {
      if (plan.x !== u.x || plan.z !== u.z) this.move(u, plan.x, plan.z);
      if (this.state === 'active') this.act(u, plan.id, plan.tx, plan.tz);
    } else {
      // approach the most attractive foe
      const reach = this.reachable(u);
      const target = taunter || foes.reduce((a, b) => (this.threat(u, a) > this.threat(u, b) ? a : b));
      const pref = u.s.ranged || u.ai === 'ranged' || u.ai === 'caster' ? Math.max(2, Math.min(u.s.range, 4)) : 1;
      let best = null, bd = 1e9;
      for (const n of reach.values()) {
        const d = Math.abs(this.pathDist(n.x, n.z, target, u) - pref) + n.cost * 0.05;
        if (d < bd) { bd = d; best = n; }
      }
      if (best && (best.x !== u.x || best.z !== u.z)) this.move(u, best.x, best.z);
    }
    if (this.state === 'active' && this.cur === u) this.endTurn(u);
  }
  threat(u, t) {
    const d = cheb(u.x, u.z, t.x, t.z);
    return (1 - t.hp / t.maxHp) * 40 + (t.isPlayer ? 8 : 0) + (t.side === 'neutral' ? 6 : 0) - d * 3 + (t.s.heal > 6 ? 5 : 0);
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
        const cells = this.targetCells(u, id, n.x, n.z);
        for (const [tx, tz] of cells) {
          const s = this.score(u, id, ab, n, tx, tz, foes, friends, taunter);
          const total = s - n.cost * 0.4 + (u.s.ranged || u.ai === 'caster' ? Math.min(3, Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z)))) * 1.5 : 0);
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
        return s;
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
          const r = t.resist?.[ab.dtype === 'weapon' || !ab.dtype ? u.s.dtype : ab.dtype];
          if (r != null) exp *= r;
          for (const [tag, m] of Object.entries(ab.vs || {})) if (t.tags.includes(tag)) exp *= m;
          if (t.s.nullify && u.lvl < t.s.nullify) exp = 0;
          if (ab.tier && t.s.spellImmune >= ab.tier) exp = 0;
          const hc = ab.kind === 'melee' || ab.kind === 'ranged' ? clamp(u.s.acc + (ab.acc || 0) - t.s.eva, 5, 98) / 100 : 0.9;
          exp *= hc;
          if (exp >= t.hp) exp += 25 + (t.boss ? 30 : 0);
        }
        for (const [sid, ch] of ab.status || []) if (!this.has(t, sid) && !t.immune.includes(sid)) exp += 8 * ch * (DISABLING.has(sid) ? 2 : 1);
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

// Party XP share.
export function xpShare(total, n) { return Math.round(total * (n <= 1 ? 1 : 1.5 / (n + 0.5))); }
