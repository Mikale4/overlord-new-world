// Mind Control in the game (rpg/mind.js has the rules): the option in someone's talk, the one try, who they are as one of
// your party, and what happens when it breaks.
import * as CH from '../rpg/character.js';
import * as MC from '../rpg/mind.js';
import * as INV from '../rpg/invasion.js';
import * as NZ from '../rpg/nazarick.js';
import * as TU from '../sim/teamup.js';
import * as RV from '../rpg/rivals.js';
import * as CM from '../sim/commission.js';
import * as CV from './convo.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS, rootOf } from '../data/items.js';
import { CANON_POCKETS } from '../data/treasure.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { duelist } from './mentortalk.js';
import { remember } from '../sim/npcs.js';
import { DAY, dayOf } from '../sim/time.js';

// The Tomb's people who also live out in the world, by their record there. (Nabe is Narberal Gamma; Momon is Ainz.)
const IN_TOMB = { sebas: 'sebas', lupusregina: 'lupusregina', nabe: 'narberal', ainz: 'ainz', momon: 'ainz' };
const RECORD = { narberal: 'nabe', sebas: 'sebas', lupusregina: 'lupusregina' };
const GUESTS = ['rimuru', 'frieren', 'trap_trick', 'rudeus', 'hellsing', 'gojo', 'sukuna'];
// who fights as a kind of monster rather than as a person of their job
const AS_KIND = { undead_guard: ['death_knight', 35] };

// ---- who it is
export const whoOf = (n) => (n ? { id: n.id, name: n.name, n, tomb: IN_TOMB[n.id] || null } : null);
// Someone standing in the Tomb (game/tomb.js personOf): with their record in the world, if they have one.
export function tombWho(g, who) {
  const id = who.id === 'cocytus5' ? 'cocytus' : who.id, n = g.S.npcs?.[RECORD[id]];
  return { id: n?.alive ? n.id : id, name: who.name, n: n?.alive ? n : null, tomb: id, who };
}

const meKey = (g) => (g.S.coop ? g.coop?.meKey || g.coop?.me?.()?.key || null : null);
const wearer = (g) => MC.wearerOf(g.partyChars());
export const canAsk = (g) => !MC.spent(g.S) && !!wearer(g);

// Their karma, as the story's own character sheets give it (from memory, not checked against a source).
const KARMA = { shalltear: -450, cocytus: 50, aura: -100, mare: -100, demiurge: -500, sebas: 300, victim: 1, pandora: -50, yuri: 150, lupusregina: -200, narberal: -400, cz: 100, solution: -400, entoma: -400, pestonya: 200 };
// ---- the body they fight in as one of yours: { lvl, make(), gear() }. gear(): what they have on them now, by id.
export function bodyOf(g, W) { // (also game/tombmission.js)
  const S = g.S, n = W.n, own = (id) => (MONSTERS[id] ? id : null), still = (l) => (l || []).filter((id) => id && !S.canonGot?.[rootOf(id)]), on = (c) => Object.values(c?.equip || {}).filter(Boolean);
  const kind = (mid, lvl, o = {}) => ({ lvl, gear: () => (mid === (W.tomb || W.id) ? (MONSTERS[mid].carries || []).filter((id) => NZ.holdsNow(S, mid, id)) : []), make: () => MC.asIs({ id: W.id, name: n?.name || W.name, mid, lvl, race: n?.race, sex: n?.sex, look: n?.look, karma: KARMA[W.tomb] ?? n?.karma ?? 0, ...o }) });
  // (whoever travels the world on their own is a whole character already: g.recruit takes them as they are)
  if (n?.traveler) return { lvl: CH.totalLevel(n.traveler), gear: () => on(n.traveler), make: null };
  if (S.companions?.[W.id]?.classes) return { lvl: CH.totalLevel(S.companions[W.id]), gear: () => on(S.companions[W.id]), make: null }; // (they have been with you before)
  if (W.tomb) {
    const p = W.who?.p || {}, f = INV.foeOf(W.who?.foe || W.tomb, p), mid = own(W.tomb) || f.mid, w = W.who;
    return kind(mid, own(W.tomb) ? MONSTERS[W.tomb].lvl : f.lvl, {
      figure: p.figure, sex: w?.look?.sex || p.sex || n?.sex || (['shalltear', 'aura', 'yuri', 'narberal', 'cz', 'solution', 'entoma', 'lupusregina', 'pestonya'].includes(W.tomb) ? 'f' : 'm'),
      ...(w && !own(W.tomb) ? (w.preset ? { preset: w.preset } : w.look ? { drawn: { id: 'tomb_' + w.id, name: w.name, race: p.figure || 'human', sex: w.look.sex || p.sex, look: w.look } } : {}) : n?.preset ? { preset: n.preset } : {}),
    });
  }
  const as = (c) => { c.id = n.id; c.name = n.name; if (n.preset) c.preset = n.preset; c.tactic = 'manual'; CH.restore(c); return c; };
  const whole = (lvl, make) => ({ lvl, make, gear: () => on(make()) });
  if (n.mentor && !n.canon) return whole(n.lvl || 30, () => as(duelist(n.mentor, 1, n.lvl || 30)));
  if (STORY_RECRUITS[n.id]?.classes) return { lvl: STORY_RECRUITS[n.id].classes.reduce((t, [, k]) => t + k, 0), gear: () => still(on(STORY_RECRUITS[n.id])), make: () => g.storyChar(n.id, n) };
  if (TU.BUILDS[n.id]) return whole(n.lvl || 1, () => as(TU.fighterFor(n)));
  if (n.build) return whole(n.lvl || 1, () => as(RV.fighterOf(n, 0)));
  const mid = n.fights && own(n.fights) || own(n.id);
  if (mid && MONSTERS[mid].unique) return kind(mid, n.lvl || MONSTERS[mid].lvl, { preset: n.preset });
  if (AS_KIND[n.role]) return kind(AS_KIND[n.role][0], AS_KIND[n.role][1]);
  return { lvl: n.recruit?.lvl || n.lvl || 1, gear: () => on(n.recruit), make: null };
}
// Do they have a World Item on them? No World Item's power reaches whoever does (the owner's rule, and the story's).
export const bearsWorldItem = (g, W) => bodyOf(g, W).gear().some((id) => ITEMS[rootOf(id)]?.worldItem);

// ---- the option, for a talk's menu: { label, fn, off } or null. show: how the talk shows a node ({ who, text, opts });
// back: the way back to it. For the Tomb's windows: through convo.js sayConvo.
export function mindOption(g, W, { back = () => null, ent = null } = {}) {
  if (!W || !canAsk(g)) return null;
  const S = g.S, why = MC.barred(S, W, { room: S.party.length < g.maxParty(), me: meKey(g), hired: !!W.n && CM.isHired(S, W.n.id), shielded: () => bearsWorldItem(g, W) });
  if (why === true) return null;
  if (why) return { label: `Mind Control (${why})`, off: true, mind: true, fn: back };
  return { label: 'Mind Control', mind: true, fn: () => ask(g, W, back, ent) };
}
const pct = (x) => `${Math.round(x * 100)}%`;
function ask(g, W, back, ent) {
  const c = wearer(g), lvl = bodyOf(g, W).lvl, o = MC.oddsOf(c, lvl), you = c === g.S.player, first = W.name.replace(/^the /, '');
  const them = you ? 'you' : c.name, your = you ? 'your' : `${c.name}'s`, lv = Math.abs(o.lv), why = [
    o.lv ? `${o.lv > 0 ? '+' : '−'}${lv}% because ${first} (level ${lvl}) is ${lv} level${lv > 1 ? 's' : ''} ${o.lv > 0 ? 'below' : 'above'} ${them}` : null,
    o.cha ? `${o.cha > 0 ? '+' : '−'}${Math.abs(o.cha)}% for ${your} Charisma` : null].filter(Boolean);
  const own = W.tomb ? ` ${first} is one of the Tomb's own: try it, and you are the Great Tomb of Nazarick's enemy from that moment, whether it takes or not.${g.tomb ? ' You are standing inside it.' : ''}` : '';
  const capped = o.p === MC.MOST ? ', and never more than 95%' : o.p === MC.LEAST ? ', and never less than 10%' : '';
  return {
    who: W.name, sub: 'Downfall of Castle and Country', text: `The silver dragon stirs on ${you ? 'the white dress you wear' : `${c.name}'s white dress`}. It can take ${W.name}'s mind, and ${first} would join your party: no trust, no guild and no lair asked.\n\n`
      + `Chance: ${pct(o.p)} (60% to begin with${why.length ? `, ${why.join(', ')}` : ''}${capped}).\n\n`
      + `The dress can do this once, ever. The try is spent whether it takes or not. ${first} stays under your control until they fall in a real fight, or your side is beaten in one, and will never trust you while it lasts.${own}`,
    opts: [{ label: `Take their mind (${pct(o.p)})`, mind: true, fn: () => tryIt(g, W, o.p, ent) }, { label: 'Not this one', fn: back }],
  };
}
function tryIt(g, W, p, ent) {
  const S = g.S, c = wearer(g), first = W.name.replace(/^the /, ''), end = [{ label: 'Go on', fn: () => null }];
  // (inside the Tomb, its defenders come for you there and then)
  const after = () => (W.tomb && g.tomb ? [{ label: 'Go on', fn: () => { g.tomb.alarm(`Every one of them within sight has turned to look at ${c === S.player ? 'you' : c.name}, and at the dress.`, true); return null; } }] : end);
  if (!canAsk(g) || bearsWorldItem(g, W)) return null;
  if (S.party.length >= g.maxParty()) return { who: W.name, text: 'Your party has no room.', opts: end };
  g.setFlag(MC.SPENT, 1); S.player.mindSpent = true;
  if (Math.random() >= p) {
    if (W.n) sour(g, W.n, 'Tried to take my mind', { trust: -40, aff: -40, fear: 15 });
    if (W.tomb) defy(g);
    g.journal(`${c === S.player ? 'You' : c.name} turned the Downfall of Castle and Country on ${W.name}, and it did not take. The dress will never do that again.${W.tomb ? ' The Tomb knows what was tried on one of its own: you are its enemy now.' : ''}`, true);
    g.sfx?.('miss');
    return { who: W.name, text: `Light runs along the silver dragon, leaps, and breaks. ${first} staggers, blinks, and looks at ${c === S.player ? 'you' : c.name}. It did not take.\n\n(The dress will never do that again.${W.tomb ? ' You are the enemy of the Great Tomb of Nazarick now.' : ''})`, opts: after() };
  }
  const err = take(g, W, ent);
  if (err) return { who: W.name, text: err, opts: end };
  g.sfx?.('cast');
  return { who: W.name, text: `The dragon leaves the cloth. It goes round ${first} once, all silver, and in through the eyes. Then there is nobody behind them but you.\n\n(${W.name} is under your control and in your party. The dress will never do that again.${W.tomb ? ' You are the enemy of the Great Tomb of Nazarick now.' : ''})`, opts: after() };
}

// ---- they are yours
function take(g, W, ent) {
  const S = g.S, B = bodyOf(g, W), n = W.n, me = meKey(g), had = !!S.companions[W.id];
  const c = B.make ? B.make() : null;
  if (c) S.companions[W.id] = c;
  if (n) {
    const err = g.recruit(n, 0, { forced: true });
    if (err) { if (c && !had) delete S.companions[W.id]; return err; }
    n.thrall = true;
    if (me) n.fellow = me;
    if (GUESTS.includes(n.id)) n.until = 0; // (no three days: they go nowhere)
  } else {
    S.party.push(W.id);
    g.journal(`${W.name} joins your party.`);
  }
  const x = S.companions[W.id];
  x.thrall = { t: S.t, tomb: W.tomb || null, own: Object.fromEntries(Object.entries(x.equip || {}).filter(([, it]) => it).map(([k, it]) => [k, rootOf(it)])), ...(had && !n?.roamer ? { kept: true } : {}) };
  x.waitAt = null;
  // (what is said to them is kept, and moves nothing: sim/npcs.js remember)
  if (!n && W.tomb) CV.talkRec(S, W.id, W.name).thrall = true;
  if (W.tomb) { g.setFlag(MC.flagOf(W.tomb), 1); defy(g); }
  // (as in the story, whoever's hand it was: after Shalltear, Ainz arms the rest of his Guardians. rpg/nazarick.js armed)
  if (W.tomb === 'shalltear' && !NZ.armed(S)) { g.setFlag('guardians.armed', 1); g.chronicle?.('Shalltear Bloodfallen\'s mind is taken by a World Item. Ainz Ooal Gown opens the Treasury of Nazarick and puts the guild\'s own in his other Floor Guardians\' hands: no World Item can touch whoever bears one.', 'nazarick', { spoiler: true }); }
  // gone from where they stood
  if (ent) g.entities.remove(ent);
  if (W.who?.e && g.tomb) { g.entities.remove(W.who.e); g.tomb.ents = g.tomb.ents.filter((e) => e !== W.who.e); }
  g.journal(`${W.name} is under your control: the Downfall of Castle and Country has their mind.${W.tomb ? ' The Tomb knows who has them: you are its enemy now, and it will come for you.' : ''}`, true);
  g.entities.syncCompanions?.(); g.entities.syncT = 0;
  g.ui?.updateHUD?.();
  return null;
}

const sour = (g, n, text, d) => {
  remember(n, dayOf(g.S.t), text, d);
  const p = g.S.player;
  if (n.id === 'rudeus') p.greyratTrust = Math.max(-100, (p.greyratTrust || 0) + d.trust);
  if (n.id === 'rimuru' && p.rimuruBond) p.rimuruBond.trust = Math.max(-100, (p.rimuruBond.trust || 0) + d.trust);
};
// (the owner's rule) Turned on one of the Tomb's people, the dress makes its wearer's side the Tomb's enemy there and
// then, whether it took or not, however well you stood with it: its shadows come for you at once and keep coming
// (rpg/nazarick.js heat), as when one of its people dies by your hand.
function defy(g) {
  const S = g.S, N = NZ.naz(S);
  if (N.stance === 'servant') g.journal('You served the Tomb. That is over now.', true);
  N.stance = 'enemy'; N.met ||= S.t || 1; N.summonAt = 0; N.heat = 100; N.huntDue = true;
  (S.factions ||= {}).nazarick = Math.min(S.factions.nazarick ?? 0, -60);
  for (const q of S.quests.filter((x) => x.kind === 'mission' && x.giver === 'tomb')) g.failQuest(q, 'You are the Tomb\'s enemy.'); // (whoever of them was out on work with you: game/tombmission.js)
  if (g.tomb) g.tomb.hostile = true;
}

// ---- and free again. why: 'fell' (they went down in a real fight), 'lost' (your side was beaten), 'let' (you let them go)
export function free(g, id, why = 'let') {
  const S = g.S, c = S.companions[id], T = c?.thrall, n = S.npcs[id];
  if (!T) return false;
  // what is theirs goes with them, and what is yours comes back
  const own = { ...(T.own || {}) }, pull = (root) => {
    const k = S.inv.find((x) => rootOf(x.id) === root)?.id;
    if (k) { CH.invRemove(S.inv, k, 1); return k; }
    for (const m of g.partyChars()) if (m !== c) for (const [slot, it] of Object.entries(m.equip || {})) if (it && rootOf(it) === root) { m.equip[slot] = null; return it; }
    return null;
  };
  for (const [slot, it] of Object.entries(c.equip || {})) {
    if (!it) continue;
    const at = Object.keys(own).find((k) => own[k] === rootOf(it));
    if (at) delete own[at]; else { c.equip[slot] = null; CH.invAdd(S.inv, it, 1); }
  }
  for (const [slot, root] of Object.entries(own)) { const it = pull(root); if (it && !c.equip[slot]) c.equip[slot] = it; }
  for (const it of Object.values(c.equip || {})) if (it && S.canonGot && CANON_POCKETS[id]?.includes(rootOf(it))) delete S.canonGot[rootOf(it)]; // (a treasure of theirs is theirs to lose again)
  delete c.thrall;
  if (n) { delete n.thrall; n.hurtUntil = why === 'let' ? n.hurtUntil : S.t + DAY; }
  g.dismiss(id, true);
  if (n) {
    if (!n.traveler) { delete n.fellow; if (!T.kept) delete S.companions[id]; }
    sour(g, n, 'Took my mind, and walked me about like a puppet', { trust: -40, aff: -60, fear: 20 });
  } else delete S.companions[id];
  const R = !n && S.talkRecs?.[id];
  if (R) { delete R.thrall; sour(g, R, 'Took my mind, and walked me about like a puppet', { trust: -40, aff: -60, fear: 5 }); }
  if (T.tomb) g.setFlag(MC.flagOf(T.tomb), 0);
  const name = c.name, how = { fell: `${name} went down, and the dress's hold went with them`, lost: `Your side was beaten, and the dress's hold on ${name} broke`, let: `You let ${name} go` }[why];
  g.journal(`${how}. ${T.tomb ? `${name} is gone through a Gate before you can speak, home to the Tomb.` : `${name} remembers all of it.`}`, true);
  g.ui?.toast?.(`${name} is free of your control.`, 5000);
  g.entities?.respawnNPC?.(id); g.entities?.syncCompanions?.();
  return true;
}
// After a fight that counts: whoever under control went down in it, or was in it when your side lost.
export function afterBattle(g, battle, mine) {
  const lost = battle.state === 'defeat', out = [];
  for (const u of battle.units) {
    if (!mine(u) || !u.ref?.thrall || u.standIn || u.guard) continue;
    const down = !u.alive && !u.left;
    if (down || lost) out.push([g.idOfChar(u.ref), down ? 'fell' : 'lost']);
  }
  for (const [id, why] of out) if (id) free(g, id, why);
  return out.length;
}
