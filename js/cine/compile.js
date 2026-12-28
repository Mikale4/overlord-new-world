// The compiler: a scene definition (js/cine/format.js) becomes a timeline, a flat list of steps each with its start
// and length in seconds, every place worked out, every spell's look chosen, `together`, `chant`, `if` and `goto`
// unrolled, and every `fight` fought out with the game's own battle rules (rpg/combat.js Battle and its AI) and
// turned into the moves, blows, spells and falls that the fight was. The same scene with the same seed always
// compiles to the same timeline: that is what lets the stage scrub back and forth through it, and what lets a world
// event that nobody watched come out exactly as it would have if someone had.
// Pure: no three.js, no DOM.
import { stepSpec, blocks, resolvePlace, yawTo, test, WALK, RUN, flightTime, readTime } from './format.js';
import { ABILITIES } from '../data/abilities.js';
import { MONSTERS } from '../data/monsters.js';
import { Battle, unitFromMonster } from '../rpg/combat.js';

// the colours of the kinds of harm (render/vfx.js ELEM, here so the compiler needs no three.js)
export const ELEM_COLORS = {
  sonic: 0xff9ad8, spirit: 0x8af0e0, fire: 0xff7a2a, holy: 0xfff0a0, negative: 0x9a4aff, arcane: 0x7ab0ff, lightning: 0xd8ecff, acid: 0x9aff3a, cold: 0xa8f0ff,
  pierce: 0xe8e0d0, slash: 0xf4f4ff, blunt: 0xffe0b0, poison: 0x7ae05a, bleed: 0xd02020, true: 0xffffff, nature: 0x8ad050, weapon: 0xf4f4ff,
};
export const toColor = (c, d = 0xffffff) => (c == null ? d : typeof c === 'number' ? c : parseInt(String(c).replace('#', ''), 16));
// How a spell or skill looks when cast (the battle view's choices, game/battleview.js spellAct): what is shown,
// its colour, the kind of harm, how wide.
export function spellLook(id) {
  const ab = ABILITIES[id];
  if (!ab) return { show: 'buff', color: 0x9ab8ff, dtype: 'arcane', name: id || 'Spell', aoe: 0 };
  const color = ab.kind === 'heal' ? (ab.school === 'spirit' ? ELEM_COLORS.spirit : 0x9affb0) : ab.school === 'song' ? ELEM_COLORS.sonic : ELEM_COLORS[ab.dtype] || (ab.school === 'divine' ? ELEM_COLORS.holy : ab.school === 'nature' ? ELEM_COLORS.nature : ELEM_COLORS.arcane);
  let show;
  if (ab.kind === 'summon') show = 'summon';
  else if (ab.kind === 'heal') show = 'heal';
  else if (ab.kind === 'buff' || ab.kind === 'passive' || ((ab.target === 'self' || ab.target === 'ally') && !ab.power)) show = 'buff';
  else if (ab.kind === 'melee') show = 'none';
  else if (ab.line) show = 'beam';
  else if (ab.dtype === 'lightning') show = 'bolt';
  else if (ab.dtype === 'holy' && ab.power) show = 'pillar';
  else if (ab.aoe && ab.target === 'self') show = 'nova';
  else show = 'projectile';
  return { show, color, dtype: ab.dtype || (ab.school === 'divine' ? 'holy' : 'arcane'), name: ab.name, aoe: ab.aoe || 0, school: ab.school, kind: ab.kind, tier: ab.tier || 0 };
}
// the monster whose stats and kind an actor fights with, when it names none (its model's own monster)
let MODEL_MON = null;
export function monsterFor(model) {
  if (!MODEL_MON) { MODEL_MON = {}; for (const [id, m] of Object.entries(MONSTERS)) if (m.model && !MODEL_MON[m.model]) MODEL_MON[m.model] = id; }
  return MONSTERS[model] ? model : MODEL_MON[model] || null;
}
// a small, steady hash for seeds
export function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

const PLACE_PARAMS = new Set(['place', 'target']);
const cp = (p) => (p ? { x: p.x, z: p.z, dy: p.dy || 0 } : null);

// def: the scene. o: { origin: { x, z, y? } its place in the world (a world event's), ctx: what conditions are tested
// against (format.js test), seed: for its fights, vars: starting variables }.
// Returns { id, title, origin, env, actors, steps, seqs, length, vars, problems } where every step is
// { i, do, seq, t0, dur, ...its parameters with places as { x, z, dy, key? } }.
export function compileScene(def, o = {}) {
  const origin = o.origin || def.origin || { x: 0, z: 0 };
  const vars = { ...(def.vars || {}), ...(o.vars || {}) };
  const X = () => ({ ...(o.ctx || {}), vars });
  const problems = [];
  const C = { pos: {}, yaw: {}, model: {}, state: {}, hidden: {}, unit: {}, name: {}, look: {}, buffs: {} };
  const actors = {};
  for (const [k, a] of Object.entries(def.actors || {})) {
    const at = resolvePlace(a.at || [0, 0], C.pos, C.yaw, origin) || { x: 0, z: 0, dy: 0 };
    if (a.fly) at.dy = a.fly;
    C.pos[k] = at; C.model[k] = a.model; C.state[k] = a.state || 'idle'; C.hidden[k] = !!a.hidden; C.unit[k] = a.unit || null; C.name[k] = a.name || a.model; C.look[k] = a.look || null;
    actors[k] = { key: k, model: a.model, look: a.look || null, name: a.name || null, at: { ...at }, yaw: 0, state: a.state || 'idle', hidden: !!a.hidden, scale: a.scale || 1, unit: a.unit || null, seed: a.seed || k, color: a.color ?? null };
  }
  // facing, once everyone is placed: an actor, a place, or degrees (0 = toward +z, 90 = toward +x)
  for (const [k, a] of Object.entries(def.actors || {})) {
    const f = a.face;
    let y = 0;
    if (typeof f === 'number') y = (f * Math.PI) / 180;
    else if (f != null) { const p = resolvePlace(f, C.pos, C.yaw, origin); if (p) y = yawTo(C.pos[k], p); }
    C.yaw[k] = y; actors[k].yaw = y;
  }
  const steps = [];
  const where = (p, key) => {
    const q = resolvePlace(p, C.pos, C.yaw, origin);
    if (!q) { problems.push(`${key}: could not place ${JSON.stringify(p)}`); return { x: 0, z: 0, dy: 0 }; }
    return { ...q, ...(typeof p === 'string' ? { key: p } : {}) };
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // a step with its places worked out and its length known; what it does to where everyone is
  const plan = (s, t0, seq, path) => {
    const spec = stepSpec(s.do), st = { ...s, seq, t0, src: path };
    for (const [f, type] of Object.entries(spec?.params || {})) if (PLACE_PARAMS.has(type.replace('?', '')) && s[f] != null) st[f] = where(s[f], `${path}.${f}`);
    let dur = typeof spec?.dur === 'function' ? spec.dur(s) : 0;
    const me = C.pos[s.who];
    switch (s.do) {
      case 'spawn': {
        const k = s.who;
        if (!actors[k]) { actors[k] = { key: k, model: s.model, look: s.look || null, name: s.name || null, at: { x: 0, z: 0, dy: 0 }, yaw: 0, state: s.state || 'idle', hidden: true, scale: s.scale || 1, unit: s.unit || null, seed: k, color: s.color ?? null }; C.model[k] = s.model; C.unit[k] = s.unit || null; C.name[k] = s.name || s.model; }
        if (st.at) C.pos[k] = cp(st.at); else st.at = cp(C.pos[k] || { x: 0, z: 0 });
        if (st.face) C.yaw[k] = yawTo(C.pos[k], st.face);
        st.yaw = C.yaw[k] || 0; C.hidden[k] = false;
        break;
      }
      case 'remove': C.hidden[s.who] = true; break;
      case 'move': {
        const pts = [...(Array.isArray(s.path) && s.path.length && typeof s.path[0] !== 'number' ? s.path.map((p, i) => where(p, `${path}.path[${i}]`)) : []), st.to];
        let L = 0, prev = me || st.to;
        for (const p of pts) { L += dist(prev, p); prev = p; }
        st.from = cp(me || st.to); st.pts = pts.map(cp);
        st.speed = s.speed || (s.run ? RUN : WALK);
        dur = s.dur ?? Math.max(0.3, L / st.speed);
        const last = pts.length > 1 ? pts[pts.length - 2] : st.from;
        if (dist(last, st.to) > 0.01 && !s.slide) C.yaw[s.who] = yawTo(last, st.to);
        C.pos[s.who] = cp(st.to);
        if (st.face) C.yaw[s.who] = yawTo(st.to, st.face);
        st.yawEnd = C.yaw[s.who];
        break;
      }
      case 'teleport': st.from = cp(me); C.pos[s.who] = cp(st.to); if (st.face) C.yaw[s.who] = yawTo(st.to, st.face); st.yawEnd = C.yaw[s.who]; break;
      case 'face': st.yawFrom = C.yaw[s.who] || 0; if (me) C.yaw[s.who] = yawTo(me, st.to); st.yawEnd = C.yaw[s.who]; break;
      case 'pose': C.state[s.who] = s.state; break;
      case 'fly': st.from = me?.dy || 0; if (me) me.dy = s.height; break;
      case 'transform': C.model[s.who] = s.into; break;
      case 'melee': {
        const t = C.pos[s.target];
        if (me && t) { C.yaw[s.who] = yawTo(me, t); st.yawEnd = C.yaw[s.who]; st.reach = Math.max(0, Math.min(s.lunge ?? 0.6, dist(me, t) - 0.7)); }
        st.dtype ||= 'slash';
        if (s.knock && t && me) { const L = dist(me, t) || 1; C.pos[s.target] = { x: t.x + ((t.x - me.x) / L) * s.knock, z: t.z + ((t.z - me.z) / L) * s.knock, dy: t.dy }; st.knockTo = cp(C.pos[s.target]); }
        break;
      }
      case 'cast': {
        const L = spellLook(s.spell);
        st.look = L; st.show = s.show || L.show; st.color = toColor(s.color, L.color); st.dtype = L.dtype; st.spellName = s.name || L.name;
        const tgt = st.target || cp(me);
        if (st.target && me && dist(me, st.target) > 0.3) { C.yaw[s.who] = yawTo(me, st.target); st.yawEnd = C.yaw[s.who]; }
        st.charge = s.charge ?? (st.show === 'buff' || st.show === 'heal' ? 0.8 : 0.65);
        // a buff cast before a fight is still on when it starts (`carry: false` for one only for show)
        if (L.kind === 'buff' && s.carry !== false) {
          const on = s.target && typeof s.target === 'string' && actors[s.target] ? s.target : s.who;
          (C.buffs[on] ||= []).push({ id: s.spell, by: s.who });
        }
        const d = me && tgt ? dist(me, tgt) : 0;
        st.flight = st.show === 'projectile' ? flightTime(d) : st.show === 'beam' || st.show === 'bolt' ? 0.08 : st.show === 'pillar' ? 0.15 : 0;
        st.impact = st.charge + st.flight;
        dur = s.dur ?? st.impact + (st.show === 'buff' ? 0.7 : 0.55);
        break;
      }
      case 'projectile': {
        const d = dist(st.from, st.to);
        st.flight = s.kind === 'arrow' ? Math.min(0.52, 0.12 + d * 0.042) : s.kind === 'bullet' ? Math.min(0.14, 0.04 + d * 0.009) : s.kind === 'orb' ? flightTime(d) : 0.08;
        st.color = toColor(s.color, ELEM_COLORS[s.dtype] || 0x9ab8ff);
        dur = s.dur ?? st.flight + 0.25;
        break;
      }
      case 'hit': if (s.knock && me && st.from) { const L = dist(me, st.from) || 1; C.pos[s.who] = { x: me.x + ((me.x - st.from.x) / L) * s.knock, z: me.z + ((me.z - st.from.z) / L) * s.knock, dy: me.dy }; st.knockTo = cp(C.pos[s.who]); } if (s.react === 'fall') C.state[s.who] = 'dead'; break;
      case 'die': C.state[s.who] = 'dead'; break;
      case 'revive': C.state[s.who] = 'idle'; break;
      case 'summon': {
        const keys = [].concat(s.keys || []), around = s.who ? C.pos[s.who] : { x: 0, z: 0 };
        const spots = Array.isArray(s.at) && s.at.length && typeof s.at[0] !== 'number' ? s.at.map((p, i) => where(p, `${path}.at[${i}]`)) : null;
        const centre = !spots && s.at ? where(s.at, `${path}.at`) : around;
        st.spots = keys.map((k, i) => {
          const p = spots?.[i] || (keys.length === 1 && s.at ? centre : { x: centre.x + Math.sin((i / keys.length) * Math.PI * 2 + 0.6) * 2.2, z: centre.z + Math.cos((i / keys.length) * Math.PI * 2 + 0.6) * 2.2, dy: 0 });
          C.pos[k] = cp(p); C.model[k] = s.model; C.unit[k] = s.unit || null; C.name[k] = s.name || s.model; C.hidden[k] = false;
          const face = st.face || (s.who ? C.pos[s.who] : null);
          C.yaw[k] = face ? yawTo(p, face) : 0;
          actors[k] ||= { key: k, model: s.model, look: s.look || null, name: s.name ? (keys.length > 1 ? `${s.name}` : s.name) : null, at: cp(p), yaw: C.yaw[k], state: 'idle', hidden: true, scale: 1, unit: s.unit || null, seed: k, color: s.color ?? null, summoned: true };
          return { key: k, ...cp(p), yaw: C.yaw[k] };
        });
        break;
      }
      case 'say': st.name = C.name[s.who] || s.who; break;
      case 'camera': if (s.to) st.to = { eye: s.to.eye != null ? where(s.to.eye, `${path}.to.eye`) : null, look: s.to.look != null ? where(s.to.look, `${path}.to.look`) : null }; break;
      case 'set': vars[s.var] = s.value; break;
      default: break;
    }
    st.dur = Math.max(0, dur ?? 0);
    return st;
  };
  // the fight, fought: its steps, from t0; returns where it ends
  const fight = (s, t0, seq, path) => {
    const r = fightSteps(s, C, actors, { origin, seed: s.seed ?? ((o.seed ?? 1) ^ hashStr(`${def.id}|${path}`)), seq, path });
    for (const st of r.steps) steps.push({ ...st, t0: t0 + st.t0 });
    vars[s.result || 'fight'] = r.result;
    return t0 + r.length;
  };
  // a run of steps from `start`; returns { end, jump, stop }
  const run = (list, start, seq, base) => {
    let cursor = start, end = start;
    for (let i = 0; i < (list || []).length; i++) {
      const s = list[i], path = `${base}[${i}]`;
      if (!s || !stepSpec(s.do)) continue;
      if (s.if != null && !test(s.if, X())) continue;
      const t0 = s.time != null ? start + s.time : cursor + (s.delay || 0);
      if (s.do === 'goto') return { end: Math.max(end, cursor), jump: s.seq };
      if (s.do === 'end') return { end: Math.max(end, cursor), stop: true };
      let e;
      if (s.do === 'together') {
        e = t0;
        for (let j = 0; j < (s.steps || []).length; j++) { const r = run([s.steps[j]], t0, seq, `${path}.steps[${j}]`); e = Math.max(e, r.end); }
      } else if (s.do === 'chant') {
        let t = t0;
        const each = s.each ?? 1.5;
        (s.spells || []).forEach((sp, j) => {
          const words = Array.isArray(s.words) ? s.words[j] : null;
          if (words) { const w = plan({ do: 'say', who: s.who, text: words }, t, seq, `${path}.words[${j}]`); steps.push(w); }
          const st = plan({ do: 'cast', who: s.who, spell: sp, keepAura: s.keepAura !== false, banner: true, dur: Math.max(each, readTime(words) * 0.6) }, t, seq, `${path}.spells[${j}]`);
          st.chant = true; steps.push(st);
          t += st.dur;
        });
        e = t;
      } else if (s.do === 'fight') e = fight(s, t0, seq, path);
      else { const st = plan(s, t0, seq, path); steps.push(st); e = t0 + st.dur; }
      end = Math.max(end, e);
      if (s.time == null ? blocks(s) : s.block === true) cursor = Math.max(cursor, e);
    }
    return { end: Math.max(end, cursor) };
  };
  const seqDefs = def.sequences || [{ id: 'main', steps: def.steps || [] }];
  const seqs = [];
  let T = 0, qi = 0, guard = 0;
  while (qi >= 0 && qi < seqDefs.length && guard++ < 64) {
    const q = seqDefs[qi];
    if (q.transition === 'fade' && seqs.length) {
      steps.push(plan({ do: 'fade', to: 'black', dur: 0.7 }, T, q.id, `sequences[${qi}].transition`));
      steps.push(plan({ do: 'fade', to: 'clear', dur: 0.8, block: false }, T + 0.8, q.id, `sequences[${qi}].transition`));
      T += 0.8;
    }
    const t0 = T, r = run(q.steps, T, q.id, `sequences[${qi}:${q.id}].steps`);
    seqs.push({ id: q.id, title: q.title || q.id, t0, t1: r.end });
    T = r.end;
    if (r.stop) break;
    qi = r.jump ? seqDefs.findIndex((x) => x.id === r.jump) : qi + 1;
  }
  if (guard >= 64) problems.push('goto: the sequences loop; stopped after 64');
  steps.sort((a, b) => a.t0 - b.t0);
  steps.forEach((s, i) => { s.i = i; });
  return { id: def.id, title: def.title || def.id, desc: def.desc || '', origin, env: def.env || null, actors, steps, seqs, length: T, vars, problems, def };
}

// ------------------------------------------------------------------------------------------------- a real fight
// Two sides of actors fight it out on a battle grid laid over where they stand (spacing metres a cell), every one of
// them played by the battle AI as in any fight of the game, until one side is down or the rounds run out. What the
// battle engine says happened (its events: moves, blows, spells, misses, falls, the risen) becomes steps.
// A fighter from an actor's `unit`: { base: a monster id (data/monsters.js), lvl, name, abilities: [ids], hp: a
// multiplier on its hit points, ai }. Also what a world event's guards fight as (js/cine/world.js).
export function unitFromSpec(spec, side, o = {}) {
  if (!spec?.base || !MONSTERS[spec.base]) return null;
  const u = unitFromMonster(spec.base, side, { uid: o.uid, lvl: spec.lvl, name: spec.name || o.name || undefined });
  if (spec.abilities) u.abilities = spec.abilities.filter((a) => ABILITIES[a] && ABILITIES[a].kind !== 'passive');
  if (spec.hp) { u.hp = u.maxHp = Math.max(1, Math.round(u.maxHp * spec.hp)); }
  if (spec.ai) u.ai = spec.ai;
  return u;
}
export function fightSteps(s, C, actors, o) {
  const W = 15, H = 11, sp = s.spacing ?? 1.6, pace = s.pace ?? 1;
  const keys = [...(s.a || []), ...(s.b || [])].filter((k) => C.pos[k]);
  const cx = keys.reduce((a, k) => a + C.pos[k].x, 0) / (keys.length || 1), cz = keys.reduce((a, k) => a + C.pos[k].z, 0) / (keys.length || 1);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const toCell = (p) => ({ x: clamp(Math.round((p.x - cx) / sp + (W - 1) / 2), 0, W - 1), z: clamp(Math.round((p.z - cz) / sp + (H - 1) / 2), 0, H - 1) });
  const local = (x, z) => ({ x: cx + (x - (W - 1) / 2) * sp, z: cz + (z - (H - 1) / 2) * sp, dy: 0 });
  const unitOf = (k, side) => {
    const u = unitFromSpec(C.unit[k] || { base: monsterFor(C.model[k]) }, side, { uid: k, name: C.name[k] });
    if (!u) return null;
    u.controlled = false;
    const c = toCell(C.pos[k]); u.hint = c;
    return u;
  };
  const A = (s.a || []).map((k) => unitOf(k, 'ally')).filter(Boolean), B = (s.b || []).map((k) => unitOf(k, 'enemy')).filter(Boolean);
  const out = [];
  if (!A.length || !B.length) return { steps: out, length: 0, result: { winner: 'none', turns: 0, alive: {}, hp: {} } };
  const grid = { w: W, h: H, ox: 0, oz: 0, height: new Int16Array(W * H).fill(20), blocked: new Uint8Array(W * H), water: new Uint8Array(W * H), blockH: new Float32Array(W * H) };
  const bt = new Battle({ grid, allies: A, enemies: B, seed: (o.seed >>> 0) || 1, inv: [], canFlee: false, title: 'A fight' });
  // buffs cast on them earlier in the scene (cast, chant) are on as the fight starts: really applied by the battle engine
  for (const u of bt.units) {
    for (const b of C.buffs[u.uid] || []) {
      const by = bt.units.find((v) => v.uid === b.by && v.side === u.side) || u;
      bt.act(by, b.id, u.x, u.z, { free: true });
    }
    delete C.buffs[u.uid];
  }
  for (const u of bt.units) { u.acted = false; u.moved = false; }
  bt.events.length = 0;
  const base = { seq: o.seq, src: o.path, fight: true };
  let t = 0;
  const push = (st) => { out.push({ ...base, ...st }); return st; };
  const key = (uid) => (actors[uid] || C.pos[uid] ? uid : `${o.path}:${uid}`);
  // into their places on the grid first
  let lead = 0;
  for (const u of bt.units) {
    const k = key(u.uid), p = local(u.x, u.z), at = C.pos[k];
    if (!at) continue;
    const d = Math.hypot(at.x - p.x, at.z - p.z);
    if (d > 0.15) { const dur = Math.max(0.3, d / RUN); push({ do: 'move', who: k, from: { ...at }, pts: [p], to: p, run: true, speed: RUN, t0: 0, dur, yawEnd: Math.atan2(p.x - at.x, p.z - at.z) }); lead = Math.max(lead, dur); C.pos[k] = { ...p }; }
  }
  t = lead;
  const maxTurns = (s.rounds ?? 10) * bt.units.length;
  const events = [];
  for (let guard = 0; guard < 3000 && bt.state === 'active' && bt.turn < maxTurns; guard++) {
    const u = bt.next();
    events.push(...bt.events); bt.events.length = 0;
    if (!u) break;
    if (!u.alive || bt.cur !== u) continue;
    bt.runAI(u);
    events.push(...bt.events); bt.events.length = 0;
  }
  // events into steps
  let impactAt = t, lastHit = -1;
  const hp = {};
  for (const e of events) {
    const k = e.uid ? key(e.uid) : null;
    switch (e.type) {
      case 'move': case 'push': {
        if (!k || !C.pos[k]) break;
        const pts = e.path.slice(1).map(([x, z]) => local(x, z));
        if (!pts.length) break;
        let L = 0, prev = C.pos[k];
        for (const p of pts) { L += Math.hypot(p.x - prev.x, p.z - prev.z); prev = p; }
        const push_ = e.type === 'push', speed = push_ ? 9 : RUN * 0.8, dur = Math.max(0.25, L / speed) / pace;
        const last = pts.length > 1 ? pts[pts.length - 2] : C.pos[k], to = pts[pts.length - 1];
        const yawEnd = push_ ? null : Math.atan2(to.x - last.x, to.z - last.z);
        push({ do: 'move', who: k, from: { ...C.pos[k] }, pts, to, run: !push_, speed, t0: push_ ? impactAt : t, dur, yawEnd, knock: push_ });
        C.pos[k] = { ...to };
        if (!push_) t += dur;
        break;
      }
      case 'teleport': if (k && C.pos[k]) { const to = local(e.x, e.z); push({ do: 'teleport', who: k, from: { ...C.pos[k] }, to, fx: 'flash', t0: t, dur: 0.5 }); C.pos[k] = { ...to }; t += 0.5; } break;
      case 'act': {
        if (!k || !C.pos[k]) break;
        const tk = e.tuid ? key(e.tuid) : null, tgt = tk && C.pos[tk] ? { ...C.pos[tk], key: tk } : local(e.tx, e.tz);
        const ab = ABILITIES[e.ability] || {};
        if (e.anim === 'attack' && e.ability !== 'item') {
          const me = C.pos[k], yaw = Math.atan2(tgt.x - me.x, tgt.z - me.z);
          C.yaw[k] = yaw;
          const anim = ab.kind === 'melee' && ab.power >= 1.5 ? 'smash' : ['thrust', 'slash', 'attack'][(t * 7 | 0) % 3];
          push({ do: 'melee', who: k, target: tk || null, anim, hit: 'none', dtype: ab.dtype && ab.dtype !== 'weapon' ? ab.dtype : 'slash', t0: t, dur: 0.85 / pace, yawEnd: yaw, reach: Math.max(0, Math.min(0.6, Math.hypot(tgt.x - me.x, tgt.z - me.z) - 0.7)), skill: e.ability !== 'attack' ? ab.name : null });
          impactAt = t + 0.4 / pace; t += 0.85 / pace;
        } else if (e.anim === 'shoot') {
          const me = C.pos[k];
          C.yaw[k] = Math.atan2(tgt.x - me.x, tgt.z - me.z);
          push({ do: 'act', who: k, anim: 'shoot', own: 0.3 / pace, t0: t, dur: 0.6 / pace, yawEnd: C.yaw[k] });
          const d = Math.hypot(tgt.x - me.x, tgt.z - me.z), fl = Math.min(0.52, 0.12 + d * 0.042);
          push({ do: 'projectile', from: { ...me, key: k }, to: tgt, kind: 'arrow', own: e.ability, color: 0x8a6a42, hit: 'none', t0: t + 0.3 / pace, dur: fl + 0.2, flight: fl });
          impactAt = t + 0.3 / pace + fl; t += Math.max(0.6, 0.3 + fl) / pace;
        } else {
          const L = spellLook(e.ability), me = C.pos[k];
          if (Math.hypot(tgt.x - me.x, tgt.z - me.z) > 0.3) C.yaw[k] = Math.atan2(tgt.x - me.x, tgt.z - me.z);
          const charge = 0.55, d = Math.hypot(tgt.x - me.x, tgt.z - me.z), show = L.show === 'none' ? 'projectile' : L.show;
          const flight = show === 'projectile' ? flightTime(d) : show === 'beam' || show === 'bolt' ? 0.08 : show === 'pillar' ? 0.15 : 0;
          const dur = (charge + flight + 0.45) / pace;
          push({ do: 'cast', who: k, spell: e.ability, target: tgt, look: L, show, color: L.color, dtype: L.dtype, spellName: L.name, banner: s.captions !== false, charge: charge / pace, flight: flight / pace, impact: (charge + flight) / pace, hit: 'none', t0: t, dur, yawEnd: C.yaw[k] });
          impactAt = t + (charge + flight) / pace; t += dur;
        }
        break;
      }
      case 'damage': {
        if (!k || !C.pos[k]) break;
        const at = Math.max(impactAt, lastHit + 0.06); lastHit = at;
        hp[k] = e.snap?.[e.uid] ? e.snap[e.uid].hp / e.snap[e.uid].maxHp : hp[k];
        push({ do: 'hit', who: k, react: e.kill ? 'fall' : 'stagger', damage: e.amount, crit: !!e.crit, dtype: e.dtype || 'slash', t0: at, dur: 0.45 });
        if (e.kill) { C.state[k] = 'dead'; push({ do: 'die', who: k, t0: at + 0.15, dur: 0.9 }); t = Math.max(t, at + 0.5); }
        break;
      }
      case 'death': if (k && C.state[k] !== 'dead' && C.pos[k]) { C.state[k] = 'dead'; push({ do: 'die', who: k, t0: Math.max(t, impactAt), dur: 0.9 }); } break;
      case 'miss': case 'deflect': if (k && C.pos[k]) push({ do: 'hit', who: k, react: 'dodge', t0: Math.max(impactAt, lastHit + 0.06), dur: 0.4 }); break;
      case 'block': if (k && C.pos[k]) push({ do: 'hit', who: k, react: 'block', t0: Math.max(impactAt, lastHit + 0.06), dur: 0.4 }); break;
      case 'heal': if (k && C.pos[k]) push({ do: 'heal', who: k, amount: e.amount, t0: Math.max(impactAt, t - 0.2), dur: 0.6 }); break;
      case 'revive': if (k && C.pos[k]) { C.state[k] = 'idle'; push({ do: 'revive', who: k, t0: t, dur: 1 }); t += 1; } break;
      case 'vanish': case 'flee': if (k && C.pos[k]) { push({ do: 'remove', who: k, fx: 'smoke', t0: t, dur: 0.6 }); C.hidden[k] = true; } break;
      case 'summon': case 'arrive': {
        const u = e.unit; if (!u) break;
        const nk = key(u.uid), p = local(u.x, u.z);
        const model = u.model || MONSTERS[u.mid]?.model || 'skeleton';
        if (!actors[nk]) actors[nk] = { key: nk, model, look: u.look || null, name: u.name, at: { ...p }, yaw: 0, state: 'idle', hidden: true, scale: 1, unit: { base: u.mid }, seed: nk, summoned: true };
        C.pos[nk] = { ...p }; C.model[nk] = model; C.name[nk] = u.name; C.hidden[nk] = false;
        push({ do: 'spawn', who: nk, at: { ...p }, fx: e.type === 'arrive' ? 'none' : 'summon', yaw: u.side === 'ally' ? 0 : Math.PI, t0: t, dur: 0.9 });
        t += 0.6;
        break;
      }
      default: break;
    }
  }
  const alive = {};
  for (const u of bt.units) { alive[key(u.uid)] = u.alive; hp[key(u.uid)] = u.alive ? u.hp / u.maxHp : 0; }
  const side = (sd) => bt.units.filter((u) => u.side === sd);
  const left = (us) => us.reduce((a, u) => a + (u.alive ? u.hp / u.maxHp : 0), 0);
  const winner = bt.state === 'victory' ? 'a' : bt.state === 'defeat' ? 'b' : left(side('ally')) >= left(side('enemy')) ? 'a' : 'b';
  const length = Math.max(t, ...out.map((x) => x.t0 + x.dur)) + 0.4;
  return { steps: out, length, result: { winner, decided: bt.state !== 'active', turns: bt.turn, alive, hp } };
}
