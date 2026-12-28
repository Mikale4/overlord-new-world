// Practice fights (the owner's request, #424): with your own people and with your party, from the talk with any of them.
// "Practice doesn't leave the loser injured; its not a real bout." Everyone taking part goes in as a copy of themselves,
// fresh, so whatever happens in it ends with it: no wounds, nothing used up, nothing won. Who takes part, and on whose
// side, is yours to choose (ui/practicepick.js): one against one, the whole party against one, or two of yours without you.
//
// The fight is a bout like the Ranked Ladder's (Game.spectateBout with play): your side by hand or on Auto.
import * as CH from '../rpg/character.js';
import * as FAM from '../rpg/family.js';
import * as TH from '../rpg/threat.js';
import { canWork } from '../rpg/tenants.js';
import { unitFromMonster, gridFromWorld, connectGrid } from '../rpg/combat.js';
import { CLASSES } from '../data/classes.js';
import { BY_ID, BY_TRAIT, BY_BOND } from '../data/practicelines.js';
import { bondOf, recordOf } from '../sim/mine.js';
import { attitude } from '../sim/npcs.js';
import { talkCtx, fill } from '../sim/talk.js';
import { dayOf } from '../sim/time.js';
import { kitUnits } from './coopaway.js';
import { talkEnv, npcEnemy } from './dialogue.js';

export const NEAR = 60; // how near one of your people has to be to be asked (blocks)
const SMALL_SIDE = 4;

// ------------------------------------------------------------------ who
// Old enough, and willing: grown, not frail, and not someone of your land who fears or hates you.
function able(S, n) {
  const day = dayOf(S.t);
  if (n.family || n.sibling || n.grand) return FAM.stageOf(n, day) === 'adult';
  if (n.role === 'tenant') return (n.id.startsWith('land_hh_') || canWork(n, day)) && !['hateful', 'terrified'].includes(attitude(n));
  return n.sched !== 'child' && n.sched !== 'youth';
}
// Someone who could take part: { key, id, name, lvl, what, c (their character) or n (their record) }, or null.
export function fighter(g, id) {
  const S = g.S;
  if (id === 'player') return { key: 'player', id, name: S.player.name, you: true, lvl: CH.totalLevel(S.player), what: jobsOf(S.player), c: S.player };
  const c = S.companions?.[id], n = S.npcs?.[id];
  if (n?.alive === false || (!c && !n)) return null;
  if (c) return { key: id, id, name: c.name, lvl: c.asIs?.lvl || CH.totalLevel(c), what: jobsOf(c), c };
  const u = recordUnit(g, n, 'ally');
  return { key: id, id, name: n.name, lvl: u.lvl, what: n.title && n.title !== 'Tenant' ? n.title : n.role === 'tenant' ? 'Your land' : n.title || '', n };
}
const jobsOf = (c) => (c.monster ? 'Monster' : Object.keys(c.classes || {}).filter((k) => !CLASSES[k]?.racial).sort((a, b) => c.classes[b] - c.classes[a]).slice(0, 2).map((k) => CH.className(k, c)).join('/') || '');
// Someone of your party, wherever they stand (not one away with a caravan), or one of your own people?
export function mine(g, n) {
  const S = g.S;
  if (!n || n.alive === false) return false;
  if (S.party.includes(n.id)) return !S.companions[n.id]?.caravan;
  const B = bondOf(S, n);
  if (B) return !B.lost && able(S, n);
  return !!(n.family && able(S, n));
}
// Everyone who could be in it: you, your party here, and those of your people who are near and awake. who: the one you are
// talking to (always among them).
export function around(g, who) {
  const S = g.S, ids = ['player', ...S.party.filter((id) => { const c = S.companions[id]; return c && !c.caravan && (!c.waitAt || id === who); })], p = g.player.body.pos;
  if (who && !ids.includes(who)) ids.push(who);
  const near = [];
  for (const [id, e] of g.entities?.npc || []) {
    const n = S.npcs[id];
    if (!n || ids.includes(id) || e.lying || !e.body || !mine(g, n)) continue;
    const d = Math.hypot(e.body.pos.x - p.x, e.body.pos.z - p.z);
    if (d < NEAR && Math.abs(e.body.pos.y - p.y) < 12) near.push([d, id]);
  }
  return [...ids, ...near.sort((a, b) => a[0] - b[0]).slice(0, 24).map((x) => x[1])].map((id) => fighter(g, id)).filter(Boolean);
}
// How many a side can have: your whole party, and never fewer than four.
export const sideMax = (g) => Math.max(SMALL_SIDE, g.partyChars().length);

// ------------------------------------------------------------------ the option in their talk
export function practiceOption(g, n) {
  if (!mine(g, n) || g.aboard) return null;
  return { label: 'Practice fight (nobody gets hurt)', practice: true, fn: () => { g.ui.openPractice(n.id); return null; } };
}

// ------------------------------------------------------------------ what they say of it
const kindOf = (g, n) => {
  const S = g.S, c = S.companions?.[n.id], B = bondOf(S, n);
  if (n.silent || (c && (c.beast || c.form) && !BY_ID[n.id])) return 'silent';
  if (S.lair?.ranks?.[n.id] === 'thrall' || c?.thrall) return 'thrall';
  return B?.made && B.by === 'you' ? 'made' : B?.tenant ? 'tenant' : B?.spouse || (S.spouse && S.spouse === n.id) ? 'spouse' : B?.joined ? 'joined' : 'party';
};
// how: 'ask' | 'won' | 'lost' | 'time'. vsYou: were you on the other side of it? Never the same twice running, if they have
// another way to say it.
export function says(g, id, how, { vsYou = false, rng = Math.random } = {}) {
  const S = g.S, rec = recordOf(S, id), c = S.companions?.[id];
  if (!rec) return '';
  const kind = kindOf(g, rec), own = BY_ID[id] && !c?.thrall ? BY_ID[id] : null;
  const t = !own && !['silent', 'thrall'].includes(kind) && (c?.traits || []).find((k) => BY_TRAIT[k]?.[how]);
  const l = (own || (t && rng() < 0.7 ? BY_TRAIT[t] : BY_BOND[kind]))[how] || BY_BOND[kind][how];
  const can = l.filter((x) => vsYou || x[0] !== '@'), was = g.pracSaid?.[`${id}:${how}`], fresh = can.filter((x) => x !== was), from = fresh.length ? fresh : can;
  const line = from[Math.floor(rng() * from.length)];
  (g.pracSaid ||= {})[`${id}:${how}`] = line;
  return fill(line.replace(/^@/, ''), talkCtx(S, rec, talkEnv(g)));
}

// ------------------------------------------------------------------ the two sides
// Someone with no character of their own (your tenants, the one you married): what they fight as.
function recordUnit(g, n, side) {
  const S = g.S;
  let u;
  if (n.role === 'tenant') {
    u = unitFromMonster('levy', side, { lvl: (n.lvl || 1) + 1, name: n.name, uid: n.id }); // (as they stand by you in a raid: Game.raidFriends)
    u.npcRec = n; u.npcId = n.id; u.militia = true;
  } else u = npcEnemy(n, S.t, S);
  u.side = side; u.controlled = false; u.carries = [];
  u.hp = u.maxHp;
  if (side !== 'ally') u.fz = -1;
  return u;
}
// The two sides as battle units, from copies of everyone, fresh. a, b: ids.
export function sidesOf(g, a, b) {
  const ctx = { sun: false, forest: false, night: false };
  const side = (ids, as) => ids.map((id) => fighter(g, id)).filter(Boolean).flatMap((f) => {
    if (!f.c) { const u = recordUnit(g, f.n, as); u.uid = `pr~${f.id}`; return [u]; }
    const copy = CH.freshen(JSON.parse(JSON.stringify(f.c)));
    if (f.id !== 'player') copy.id = f.id;
    return kitUnits(g, { chars: [copy] }, 'pr', as, ctx);
  });
  return { a: side(a, 'ally'), b: side(b, 'enemy') };
}
// How it looks for your side (rpg/threat.js), on paper: { name, id } or null.
export function sizeUp(g, a, b) {
  if (!a.length || !b.length) return null;
  try { const s = sidesOf(g, a, b); return TH.assess(s.a, s.b, [], { sport: true }).danger; } catch (e) { console.warn('practice', e); return null; }
}
// A side by its people: "Fall", "Aisha and Rudeus", "Aisha's side".
export function sideName(g, ids) {
  const names = ids.map((id) => fighter(g, id)?.name).filter(Boolean);
  return names.length > 3 ? `${names[0]}'s side` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] || '?';
}

// ------------------------------------------------------------------ where
// Room for it where you stand, or the nearest open ground outside when you are in a small room. Returns { mid, cut } to
// fight round (mid null: where you stand), or { flat } when there is no room anywhere near.
export function groundFor(g, heads) {
  const W = g.world, p = g.player.body.pos, want = 24 + heads * 4;
  const room = (x, y, z) => {
    const G = gridFromWorld(W, Math.floor(x), Math.floor(z), Math.floor(y)), cx = Math.floor(x) - G.ox, cz = Math.floor(z) - G.oz;
    if (G.blocked[cz * G.w + cx]) return 0;
    connectGrid(G, cx, cz);
    let k = 0; for (let i = 0; i < G.w * G.h; i++) if (G.reach[i] && !G.blocked[i] && !G.water[i]) k++;
    return k;
  };
  const here = room(p.x, p.y, p.z), inside = g.interior();
  if (here >= want) return { mid: null, cut: inside };
  if (!g.tomb) {
    let best = null;
    for (let r = 8; r <= 44 && !(best?.k >= want * 1.5); r += 6) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r);
      if (g.buildingAt(x, z)) continue;
      const y = W.surfaceY(x, z, Math.floor(p.y), 8, 12);
      if (y == null || y < 0 || Math.abs(y - p.y) > 12 || W.topY(x, z) > y + 1) continue; // (under the open sky)
      const k = room(x + 0.5, y, z + 0.5);
      if (k >= want && (!best || k > best.k)) best = { k, mid: { x: x + 0.5, y, z: z + 0.5 } };
    }
    if (best) return { mid: best.mid, cut: null, out: true };
  }
  return here >= heads * 2 + 4 ? { mid: null, cut: inside } : { mid: null, cut: inside, flat: true };
}

// ------------------------------------------------------------------ the fight
// a, b: ids of the two sides; who: the one you asked. auto: Auto plays your side from the start. watch: neither side is
// yours to play, and onDone gets the result (two of yours settling something between them: game/rivals.js).
export function startPractice(g, who, a, b, { auto = false, watch = false, title = null, note = null, onDone = null } = {}) {
  const S = g.S;
  if (!a.length || !b.length || g.mode === 'battle') return 'Someone has to stand on each side.';
  const { a: ua, b: ub } = sidesOf(g, a, b), nameA = sideName(g, a), nameB = sideName(g, b);
  if (!ua.length || !ub.length) return 'Someone has to stand on each side.';
  const G = groundFor(g, ua.length + ub.length), wasAuto = g.battleView.auto;
  if (!watch) g.pracLast = { who, a: [...a], b: [...b] };
  g.battleView.auto = !!auto;
  g.spectateBout(null, null, null, {
    units: { a: ua, b: ub }, play: !watch, practice: true, mid: G.mid, cut: G.cut, flat: !!G.flat, sun: false, noSteal: true, seed: (S.t | 0) ^ 0x3d ^ Math.floor(Math.random() * 1e6),
    title: title || `Practice: ${nameA} against ${nameB}`, nameA, nameB, note: note || 'a practice fight: nobody gets hurt',
    onDone: (res) => { g.battleView.auto = wasAuto; if (onDone) onDone(res); else done(g, who, a, b, res, { nameA, nameB, auto }); },
  });
  for (const u of g.battle.units) if (u.thrall) u.controlled = false; // (no orders reach someone under the Crown of Wisdom)
  // those in it are on the field, and nowhere else
  for (const e of [...a, ...b].map((id) => g.entities.npc?.get(id))) if (e && !e.battleHidden) { e.model.visible = false; e.battleHidden = true; g.hidden.push(e); }
  return null;
}
function done(g, who, a, b, res, { nameA, nameB, auto }) {
  const S = g.S, stop = !!res.left, won = res.winner === 'a' ? a : b, W = res.winner === 'a' ? nameA : nameB, L = res.winner === 'a' ? nameB : nameA;
  const rd = `${res.rounds} round${res.rounds === 1 ? '' : 's'}`;
  const line = stop ? 'You stopped the practice there.' : res.decision ? `Time was called after ${rd}: ${W} had the better of it against ${L}.` : `${W} beat ${L} in ${rd}.`;
  if (!stop) g.journal(`Practice: ${line} Nobody was hurt.`);
  const how = stop || res.decision ? 'time' : won.includes(who) ? 'won' : 'lost', said = says(g, who, how, { vsYou: a.includes('player') });
  // (once the world is back: Game.endSpectate puts it up after this)
  setTimeout(() => {
    if (g.S !== S || g.mode !== 'explore' || g.ui.modal) return;
    const rec = recordOf(S, who), n = S.npcs[who], ent = g.entities.npc?.get(who), inParty = S.party.includes(who);
    g.ui.openDialogue({
      who: rec?.name || '', sub: 'Practice', text: `${line} Nobody was hurt.${said ? `\n\n${said}` : ''}`,
      opts: [
        { label: 'Again, the same', fn: () => { const err = startPractice(g, who, a, b, { auto }); if (err) g.ui.toast(err); return null; } },
        { label: 'Again, with others', fn: () => { g.ui.openPractice(who); return null; } },
        ...(inParty ? [{ label: 'Talk', fn: () => g.dialogueFor('companion', { id: who }) }] : n && ent ? [{ label: 'Talk', fn: () => g.dialogueFor('npc', { npc: n, ent }) }] : []),
        { label: 'That will do', fn: () => null },
      ],
    });
  }, 30);
}
