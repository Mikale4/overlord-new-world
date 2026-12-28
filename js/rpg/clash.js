// Domains against domains (#464, the owner's rules: "no more of the who's faster", "anyone who has a domain can join in",
// "whoever's health reaches zero, they're out of that clash"). Four can lay a world of their own over the whole field:
// Gojo and Sukuna (rpg/combat.js jjOpen), Trap Trick (Wonderland, rpg/trickery.js) and Hellsing (Purgatory, rpg/revenant.js).
//   - Someone opens a domain. Every foe who has one ready may join in with it there and then, out of turn; once one of them
//     has, so may the opener's own friends. A person choosing for them is asked (game/battleview.js askClash); Auto and
//     everyone else judge for themselves (clashJoins). A foe's domain that stands already is in it from the start.
//   - Each of them gets a clash bar: a copy of the health they have at that moment. What it loses, they do not lose.
//   - The worlds strike at each other, beat after beat, every world at every foe's: as hard as its caster is strong
//     (clashPower), more or less by chance. A bar that is empty is out: that domain fails, and what it cost is spent.
//   - It is over when nobody has a foe left in it. The last one has the field, and their domain opens (or goes on standing).
//     If friends are all that is left, it is the one with the most of their clash health.
// All of it is worked out in one go (clashFight) from the battle's own dice, so it is the same on every game that plays the
// fight; the 'clash' event carries every beat, and game/clashview.js shows them.
// While a person is being asked, the battle waits with b.clash set: { uid, id, x, z, charge, in: [uid], ask: [uid],
// friends: the opener's have had their turn to be asked, stood: whose domain stood already, ai }. It is plain data, like
// the rest of a battle, so a fight between two players waits for the same answer on both games (game/coopbattle.js) and a
// fight taken up in the middle asks again.
import { ABILITIES } from '../data/abilities.js';
import { RNG, hashStr } from '../core/math.js';

// the world an ability lays over the field: 'void', 'shrine', 'wonder', 'purgatory', or null
export const domainOf = (ab) => (!ab ? null : ab.domain || (ab.tk === 'wonder' ? 'wonder' : ab.hs === 'purgatory' ? 'purgatory' : null));
export const DOMAIN_NAMES = { void: 'Unlimited Void', shrine: 'Malevolent Shrine', wonder: 'Wonderland', purgatory: 'Purgatory' };
// what the domain itself is called, whichever skill opens it (Sukuna and Gojo have a second, stronger one)
export const domainName = (ab) => ab.domainName || (ab.domain ? DOMAIN_NAMES[ab.domain] : ab.name);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const clashPct = (p) => (p > 0.97 ? 'almost certain' : p < 0.03 ? 'next to nothing' : `about ${Math.round(p * 20) * 5}%`);
export const JOIN_AT = 0.4; // Auto and foes go into a clash when their side has at least this chance of it
const MEMO = new Map(); // (clashOdds)
const SURGE = 0.2, SURGE_X = 2.2, MEAN = 1 + SURGE * (SURGE_X - 1); // one strike in five comes down that much harder

export const Clash = {
  // the domain that stands, whosever it is: { u, world, name }, or null
  domainUp() {
    const D = this.jjDom || this.hsDom || this.tkDom, u = D && this.units.find((v) => v.uid === D.uid);
    if (!u) return null;
    const world = this.jjDom ? D.world : this.hsDom ? 'purgatory' : 'wonder';
    return { u, world, name: D.name || DOMAIN_NAMES[world] };
  },
  // the domain u could open this moment, out of turn: the greatest it has ready, or null
  clashReady(u) {
    if (!u.alive || u.stowed || u.prop || u.casting || this.disabled(u) || (!u.controlled && this.has(u, 'fear') && !this.has(u, 'rage'))) return null;
    const mine = u.abilities.filter((id) => domainOf(ABILITIES[id]));
    if (!mine.length) return null;
    const { acted, moved } = u;
    u.acted = u.moved = false; // (its last turn is over: what it did then is no matter now)
    try { return mine.filter((id) => !this.canUse(u, id)).sort((a, b) => (ABILITIES[b].mp || 0) - (ABILITIES[a].mp || 0))[0] || null; } finally { u.acted = acted; u.moved = moved; }
  },
  clashUnit(uid) { return this.units.find((v) => v.uid === uid); },
  // the foe whose domain stands: opening one over it is a clash with them
  clashStands(u) { const D = this.domainUp(); return D && D.u.alive && D.u !== u && this.hostile(u, D.u) ? D.u : null; },
  // the foes who could join in on u's domain (not the one whose stands), and u's friends who could
  clashFoes(u) { const s = this.clashStands(u); return this.units.filter((v) => v !== u && v !== s && this.hostile(u, v) && this.clashReady(v)); },
  clashFriends(u) { return this.units.filter((v) => v !== u && !this.hostile(u, v) && this.clashReady(v)); },
  // How hard a world strikes: its caster's highest power, of magic, faith, nature, presence or the weapon in hand (Trap
  // Trick's Trick power counts for four fifths: her cards are half steel). Defences do not come into it.
  clashPower(u) { return Math.round(10 * Math.max(1, this.arBest(u), u.s.worship || 0, (u.s.tatk || 0) * 0.8) * (1 + (this.stat(u, 'empower')?.value || 0))) / 10; },

  // The clash between these, from the bars they start with: { win: uid, beats: [{ hp: [], hit: [], surge: [] }], hp }, each list in
  // the order of L. rng: the battle's own dice for the real one, others for a guess at it (clashOdds).
  clashFight(L, rng, brief = false) {
    const n = L.length, foes = L.map((u) => L.map((v, j) => (u !== v && this.hostile(u, v) ? j : -1)).filter((j) => j >= 0)), P = L.map((u) => this.clashPower(u)), hp = L.map((u) => Math.max(1, Math.round(u.hp)));
    // (so scaled that two of a size take about ten beats over it, and nobody is gone before the third)
    const last = hp.map((h, j) => h / Math.max(1e-6, foes[j].reduce((s, i) => s + P[i], 0) * MEAN)), k = Math.min(last.reduce((s, t) => s + t, 0) / n / 10, Math.min(...last) / 3);
    const beats = [], on = (i) => hp[i] > 0 && foes[i].some((j) => hp[j] > 0);
    for (let b = 0; b < 40 && hp.some((_, i) => on(i)); b++) {
      const hit = hp.map(() => 0), surge = hp.map(() => 0), more = 1.25 ** Math.max(0, b - 12); // (it does not go on for ever)
      for (let i = 0; i < n; i++) {
        const f = 0.35 + 1.3 * rng.next(), s = rng.next() < SURGE;
        if (hp[i] <= 0) continue;
        if (s) surge[i] = 1;
        for (const j of foes[i]) if (hp[j] > 0) hit[j] += Math.max(1, Math.round(P[i] * k * f * (s ? SURGE_X : 1) * more));
      }
      const was = [...hp];
      for (let i = 0; i < n; i++) hp[i] = Math.max(0, hp[i] - hit[i]);
      if (hp.every((h) => h <= 0)) { let w = -1; for (let i = 0; i < n; i++) if (was[i] > 0 && (w < 0 || was[i] / hit[i] > was[w] / hit[w])) w = i; hp[w] = 1; } // (all at once: the one with the most to spare is left, only just)
      if (!brief) beats.push({ hp: [...hp], hit, surge });
    }
    let w = 0; for (let i = 1; i < n; i++) if (hp[i] > hp[w]) w = i;
    return { win: L[w].uid, beats, hp };
  },
  // The chance that u's side comes out of a clash between these with the field, 0 to 1: it is played out a number of times,
  // with the same dice whoever asks (every game in a shared fight has to think the same of it).
  clashOdds(u, L) {
    if (!L.some((v) => this.hostile(u, v))) return 1;
    const key = `${this.round}:` + L.map((v) => `${v.uid},${Math.round(v.hp)},${Math.round(this.clashPower(v) * 10)},${L.map((w) => +this.hostile(v, w)).join('')}`).sort().join('|'), M = MEMO;
    let r = M.get(key);
    if (!r) {
      const S = [...L].sort((a, b) => (a.uid < b.uid ? -1 : 1)), rng = new RNG(hashStr(key)), N = 160;
      r = {}; for (let i = 0; i < N; i++) { const w = this.clashFight(S, rng, true).win; r[w] = (r[w] || 0) + 1 / N; }
      if (M.size > 200) M.clear();
      M.set(key, r);
    }
    return L.reduce((s, v) => s + (this.hostile(u, v) ? 0 : r[v.uid] || 0), 0);
  },
  // Would v go in, as Auto and the foes see it? With: who is in it already, others: who of v's side may still go in after
  clashJoins(v, inside, others = []) {
    const mine = inside.filter((w) => !this.hostile(v, w)), p = this.clashOdds(v, [...inside, v]);
    if (!mine.length) return Math.max(p, others.length ? this.clashOdds(v, [...inside, v, ...others]) : 0) >= JOIN_AT;
    const without = this.clashOdds(v, inside);
    return p >= JOIN_AT && without < 0.85 && p - without >= 0.12; // (a friend is in it: only if they need the help, and it does help)
  },
  // Would opening one be to throw it away? (the battle AI: battleai.js bestPlan)
  clashLoses(u) {
    const s = this.clashStands(u), base = [u, ...(s ? [s] : [])], foes = this.clashFoes(u);
    for (const v of foes) if (this.clashJoins(v, base, foes.filter((w) => w !== v && !base.includes(w)))) base.push(v);
    return base.length > 1 && this.clashOdds(u, base) < JOIN_AT;
  },
  // and a domain of your own side's that stands is left standing
  clashWaits(u) { const D = this.domainUp(); return !!D && !this.hostile(u, D.u); },
  // what to know before opening it: { bad, text }, or null (the battle view shows it with the skill and asks first)
  clashNote(u, id) {
    const ab = ABILITIES[id];
    if (!domainOf(ab)) return null;
    const s = this.clashStands(u), foes = this.clashFoes(u);
    if (!s && !foes.length) return null;
    const name = (v) => `${v.name} (${domainName(ABILITIES[this.clashReady(v)])})`, mates = this.clashFriends(u), all = [u, ...(s ? [s] : []), ...foes], p = this.clashOdds(u, all);
    const text = `${s ? `${this.domainUp().name} stands: a domain opened over it clashes with ${s.name}.${foes.length ? ` ${list(foes.map(name))} can join in.` : ''}` : `${list(foes.map(name))} can answer with a domain, and then the worlds clash.`} ${u.name}'s chance to win the field${foes.length + !!s > 1 ? ' against all of them' : ''} is ${clashPct(p)}.${mates.length ? ` ${list(mates.map(name))} can join on ${u.name}'s side.` : ''}`;
    return { bad: p < JOIN_AT, text };
  },

  // A domain is being opened (combat.js act). Nobody to join in: undefined, and it opens as it always did. Otherwise true:
  // it has been settled, or the battle waits for a person's answer (b.clash).
  clashAt(u, id, x, z, opts) {
    if (this.canUse(u, id) || !this.targetCells(u, id).some(([a, b]) => a === x && b === z)) return undefined;
    const s = this.clashStands(u), ask = this.clashFoes(u).map((v) => v.uid);
    if (!s && !ask.length) return undefined;
    this.clash = { uid: u.uid, id, x, z, charge: opts.charge || 0, in: [u.uid, ...(s ? [s.uid] : [])], ask, friends: false, stood: s ? s.uid : '', ai: false };
    return this.clashGoOn();
  },
  // whom a person chooses for (in a fight between players both games must see it alike, so there it is everyone's own)
  clashHand(v) { return !!v.controlled && !this.charmed(v) && !!(this.shared || this.manual?.()); },
  // who is being asked now: the first of those still to be asked, with the others the same player chooses for
  clashAsked() {
    const K = this.clash, all = K ? K.ask.map((uid) => this.clashUnit(uid)).filter((v) => v?.alive) : [];
    return all.length ? all.filter((v) => v.controlled === all[0].controlled && (!this.shared || v.owner === all[0].owner)) : [];
  },
  clashIn() { return this.clash ? this.clash.in.map((uid) => this.clashUnit(uid)).filter((v) => v?.alive) : []; },
  // the next to be asked: a person is waited for, anyone else judges for themselves
  clashGoOn() {
    const K = this.clash, u = this.clashUnit(K.uid);
    for (;;) {
      const L = this.clashAsked();
      if (L.length) { if (this.clashHand(L[0])) return true; this.clashJudge(L); continue; } // (the view asks: game/battleview.js)
      if (K.friends || !u || !this.clashIn().some((v) => this.hostile(u, v))) return this.clashSettle();
      K.friends = true; K.ask = this.clashFriends(u).filter((v) => !K.in.includes(v.uid)).map((v) => v.uid);
    }
  },
  // who of these would go in by their own judgement, the likeliest to hold asked first
  clashPicks(L) {
    const base = this.clashIn(), Q = L.map((v) => [v, this.clashOdds(v, [...base, v])]).sort((a, b) => b[1] - a[1] || (a[0].uid < b[0].uid ? -1 : 1)).map((x) => x[0]), out = [];
    Q.forEach((v, i) => { if (this.clashReady(v) && this.clashJoins(v, [...base, ...out], Q.slice(i + 1))) out.push(v); });
    return out.map((v) => v.uid);
  },
  clashJudge(L) {
    const K = this.clash;
    K.in.push(...this.clashPicks(L));
    K.ask = K.ask.filter((uid) => !L.some((v) => v.uid === uid));
  },
  // The answer of whoever was asked: the uids of those who go in ([] or '': nobody), or null to be judged for them as Auto
  // would. Then the turn it broke into goes on, if nobody is choosing for that one.
  clashAnswer(by) {
    const K = this.clash, u = K && this.clashUnit(K.uid);
    if (!K) return false;
    const L = this.clashAsked();
    if (by == null) this.clashJudge(L);
    else { const want = [].concat(by); for (const v of L) if (want.includes(v.uid) && this.clashReady(v)) K.in.push(v.uid); K.ask = K.ask.filter((uid) => !L.some((w) => w.uid === uid)); }
    this.clashGoOn();
    if (K.ai && !this.clash) this.aiAfterClash(u);
    return true;
  },
  // Everybody has said: they fight it out, and the last one's domain has the field.
  clashSettle() {
    const K = this.clash, u = this.clashUnit(K.uid), L = this.clashIn();
    this.clash = null;
    if (!u?.alive || this.state !== 'active') return true;
    const open = () => this.act(u, K.id, K.x, K.z, { clash: true, ...(K.charge ? { charge: K.charge } : {}) });
    const card = new Map(L.map((v) => [v, v === u ? K.id : v.uid === K.stood ? null : this.clashReady(v)])), all = L.filter((v) => v === u || v.uid === K.stood || card.get(v));
    if (!all.some((v) => this.hostile(u, v))) return open();
    const up = this.domainUp(), F = this.clashFight(all, this.rng), w = this.clashUnit(F.win), nameOf = (v) => (v.uid === K.stood ? up.name : domainName(ABILITIES[card.get(v)]));
    const out = all.filter((v, i) => F.hp[i] <= 0); // (a friend with some of theirs left gives way to the one with more)
    this.emit({ type: 'clash', uid: u.uid, win: w.uid, stood: K.stood, who: all.map((v) => ({ uid: v.uid, side: v.side, name: nameOf(v), world: v.uid === K.stood ? up.world : domainOf(ABILITIES[card.get(v)]), hp: Math.max(1, Math.round(v.hp)), max: v.maxHp })), beats: F.beats,
      text: `Domain clash: ${list(all.map((v) => `${v.name}'s ${nameOf(v)}`))}. ${list(out.map((v) => v.name))} ${out.length > 1 ? 'are' : 'is'} out of it, and ${w.name}'s ${nameOf(w)} has the field.` });
    // (what it cost is spent all the same; whose stood already has paid for it)
    for (const v of all) if (v !== w && card.get(v)) this.payFor(v, card.get(v), ABILITIES[card.get(v)]);
    if (w === u) return open();
    u.acted = true;
    if (w.uid !== K.stood) {
      const id = card.get(w), { acted } = w;
      this.payFor(w, id, ABILITIES[id]); // their own turn, when it comes, is still theirs to take
      this.act(w, id, w.x, w.z, { free: true, clash: true });
      w.acted = acted;
    }
    if (this.state === 'active' && this.cur === u && u.alive && this.disabled(u)) this.endTurn(u); // (caught in it, there is no more to this turn)
    return true;
  },
  // the rest of a turn the battle AI was taking when it had to wait for an answer (battleai.js runAI)
  aiAfterClash(u) {
    if (this.state !== 'active' || this.cur !== u || !u.alive) return;
    this.runAI(u); // (it has acted: what is left is where to stand)
  },
};
