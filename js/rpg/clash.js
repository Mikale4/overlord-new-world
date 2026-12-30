// Domains against domains (#464, the owner's rules: "no more of the who's faster", "anyone who has a domain can join in",
// "whoever's health reaches zero, they're out of that clash"). Four can lay a world of their own over the whole field:
// Gojo and Sukuna (rpg/combat.js jjOpen), Trap Trick (Wonderland, rpg/trickery.js) and Hellsing (Purgatory, rpg/revenant.js).
//   - Someone opens a domain. Every foe who has one ready may join in with it there and then, out of turn; once one of them
//     has, so may the opener's own friends. A person choosing for them is asked (game/battleview.js askClash); Auto and
//     everyone else judge for themselves (clashJoins). A foe's domain that stands already is in it from the start.
//   - Each of them gets a clash bar: a copy of the health they have at that moment. What it loses, they do not lose.
//   - The worlds strike at each other, beat after beat, every world at every foe's: as hard as its caster is strong
//     (clashPower), more or less by chance. A bar that is empty is out: that domain fails, and what it cost is spent.
//   - Once, after the third beat, everyone in it chooses how to meet the next one (#485): push, brace or feint. (Nobody goes
//     before that: until then no bar is brought below a tenth, KEEP.) A brace
//     throws a push back, a feint gets round a brace, a push runs over a feint. Whoever has read a foe right strikes that
//     foe as hard as READ_X beats and takes nothing from them; two of a mind trade an ordinary strike. Somebody who is
//     judged for gives a sign of what they mean to do, true TELL of the time (every one of them has habits: HABIT).
//   - A last stand (#485), once each: when a clash bar drops below a third, its owner may burn a quarter of their real HP, or
//     a third of their full MP, for a gamble, STAND_ODDS. Either their domain strikes every foe's as hard as STAND_X beats,
//     or it breaks, and they are out.
//   - It is over when nobody has a foe left in it. The last one has the field, and their domain opens (or goes on standing).
//     If friends are all that is left, it is the one with the most of their clash health.
// It is all worked out from the battle's own dice (clashRun), so it is the same on every game that plays the fight, in one
// go for as long as nobody has to be asked. The 'clash' events carry every beat, and game/clashview.js shows them: one that
// breaks off for a question says { more: true }, and the last one says who has won it.
// While a person is being asked, the battle waits with b.clash set: { uid, id, x, z, charge, in: [uid], ask: [uid],
// friends: the opener's have had their turn to be asked, stood: whose domain stood already, ai }, and once it is being
// fought out with F as well (clashStart). It is plain data, like the rest of a battle, so a fight between two players waits
// for the same answer on both games (game/coopbattle.js) and a fight taken up in the middle asks again.
import { ABILITIES } from '../data/abilities.js';
import { RNG, hashStr } from '../core/math.js';

// the world an ability lays over the field: 'void', 'shrine', 'wonder', 'purgatory', or null
export const domainOf = (ab) => (!ab ? null : ab.domain || (ab.tk === 'wonder' ? 'wonder' : ab.hs === 'purgatory' ? 'purgatory' : null));
export const DOMAIN_NAMES = { void: 'Unlimited Void', shrine: 'Malevolent Shrine', wonder: 'Wonderland', purgatory: 'Purgatory' };
// what the domain itself is called, whichever skill opens it (Sukuna and Gojo have a second, stronger one)
export const domainName = (ab) => ab.domainName || (ab.domain ? DOMAIN_NAMES[ab.domain] : ab.name);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const clashPct = (p) => (p > 0.97 ? 'almost certain' : p < 0.03 ? 'next to nothing' : `about ${Math.round(p * 20) * 5}%`);
export const JOIN_AT = 0.4; // Auto and foes do not open a domain that has less than this chance against those who can answer it (answering one: clashJoins)
const MEMO = new Map(); // (clashOdds)
const SURGE = 0.2, SURGE_X = 2.2, MEAN = 1 + SURGE * (SURGE_X - 1); // one strike in five comes down that much harder
export const READ_AT = 3, READ_X = 3, STAND_X = 5, STAND_ODDS = 0.4, STAND_BELOW = 1 / 3, TELL = 0.6, KEEP = 0.1;
export const WAYS = ['push', 'brace', 'feint'], BEATS = { push: 'feint', brace: 'push', feint: 'brace' }; // (each beats one of the others)
export const WAY_NAMES = { push: 'Push', brace: 'Brace', feint: 'Feint' };
// what each of them likes to do when nobody chooses for them, in hundredths: push, brace, feint
export const HABIT = { void: [30, 25, 45], shrine: [50, 20, 30], wonder: [25, 25, 50], purgatory: [45, 35, 20] };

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

  // The clash between these, about to begin, as plain data, every list in the order of L: { hp, full, foes, k, n: beats so far,
  // read: the choice has been made, stood: [has had a last stand], cost: [MP their own domain still costs them], stage }.
  // stage: { kind: 'read'|'stand', of: [who chooses], said: { i: what }, sign: { i: what it looks like } }
  clashStart(L, card = null) {
    const n = L.length, foes = L.map((u) => L.map((v, j) => (u !== v && this.hostile(u, v) ? j : -1)).filter((j) => j >= 0)), P = L.map((u) => this.clashPower(u)), hp = L.map((u) => Math.max(1, Math.round(u.hp)));
    // (so scaled that two of a size take about ten beats over it, and nobody is gone before the third)
    const last = hp.map((h, j) => h / Math.max(1e-6, foes[j].reduce((s, i) => s + P[i], 0) * MEAN)), k = Math.min(last.reduce((s, t) => s + t, 0) / n / 10, Math.min(...last) / 3);
    return { hp, full: [...hp], foes, P: P.map((p) => p * k), n: 0, read: false, stood: L.map(() => false), cost: L.map((u) => { const id = card ? card.get(u) : u.uid === this.domainUp()?.u.uid ? null : this.clashReady(u); return id ? ABILITIES[id].mp || 0 : 0; }), stage: null };
  },
  // what a last stand would burn: { hp, mp }, either 0 if they cannot (the MP comes on top of what their domain costs)
  standCost(u, cost) { const hp = Math.round(u.hp / 4), mp = Math.round(u.maxMp / 3); return { hp: u.hp - hp >= 1 ? hp : 0, mp: mp > 0 && u.mp - cost >= mp ? mp : 0 }; },
  // Strikes land all at once. (Everybody left gone by the same: the one with the most to spare is left, only just)
  clashLand(F, hit) {
    const was = [...F.hp];
    F.hp = was.map((h, i) => Math.max(0, h - hit[i]));
    if (F.hp.every((h) => h <= 0)) { let w = -1; for (let i = 0; i < was.length; i++) if (was[i] > 0 && (w < 0 || was[i] / hit[i] > was[w] / hit[w])) w = i; F.hp[w] = 1; }
  },
  // The clash goes on: until it is over (null), or until somebody has to be asked (the numbers of those in L). rng: the battle's
  // own dice for the real one, others for a guess at it (clashOdds). hand(v): does a person choose for v? out: where the beats
  // are put, for the page: { hp, hit, surge } an ordinary one, with way: [what each did] and won: [[i, j] i read j right] for
  // the choice, with stand: { i: { pay, cost, ok } } for last stands.
  clashRun(L, F, rng, hand, out = null) {
    const on = (i) => F.hp[i] > 0 && F.foes[i].some((j) => F.hp[j] > 0), zero = () => F.hp.map(() => 0);
    const strike = (i) => { const f = 0.35 + 1.3 * rng.next(), s = rng.next() < SURGE; return [F.P[i] * f * (s ? SURGE_X : 1) * 1.25 ** Math.max(0, F.n - 12), +s]; }; // (it does not go on for ever)
    while (F.hp.some((_, i) => on(i))) {
      if (F.stage) {
        const S = F.stage;
        for (const i of S.of) if (S.said[i] == null && !hand(L[i])) S.said[i] = S.kind === 'read' ? this.clashWay(L[i], rng) : this.clashStake(L, F, i);
        const left = S.of.filter((i) => S.said[i] == null);
        if (left.length) return left;
        const hit = zero(), surge = zero(), beat = { surge };
        if (S.kind === 'read') {
          beat.way = L.map((_, i) => S.said[i] || null); beat.won = [];
          for (let i = 0; i < L.length; i++) {
            const [p, s] = strike(i);
            if (!beat.way[i]) continue;
            for (const j of F.foes[i]) {
              if (!beat.way[j] || BEATS[beat.way[j]] === beat.way[i]) continue; // (read: nothing of it gets there)
              const won = BEATS[beat.way[i]] === beat.way[j];
              if (won) beat.won.push([i, j]); else if (s) surge[i] = 1;
              hit[j] += Math.max(1, Math.round(won ? F.P[i] * READ_X * MEAN : p));
            }
          }
        } else {
          beat.stand = {};
          for (const i of S.of) {
            const pay = S.said[i];
            if (pay !== 'hp' && pay !== 'mp') continue;
            const ok = rng.next() < STAND_ODDS;
            beat.stand[i] = { pay, cost: this.standCost(L[i], F.cost[i])[pay], ok };
            if (ok) for (const j of F.foes[i]) { if (F.hp[j] > 0) hit[j] += Math.max(1, Math.round(F.P[i] * STAND_X * MEAN)); } else hit[i] += F.hp[i];
          }
        }
        F.stage = null;
        if (hit.some(Boolean)) this.clashLand(F, hit);
        if (out && (S.kind === 'read' || Object.keys(beat.stand).length)) out.push({ hp: [...F.hp], hit, ...beat });
        continue;
      }
      const low = F.hp.map((h, i) => i).filter((i) => F.read && on(i) && !F.stood[i] && F.hp[i] < F.full[i] * STAND_BELOW);
      if (low.length) {
        for (const i of low) F.stood[i] = true;
        const of = low.filter((i) => { const c = this.standCost(L[i], F.cost[i]); return c.hp || c.mp; });
        if (of.length) F.stage = { kind: 'stand', of, said: {} };
        continue;
      }
      if (F.n >= READ_AT && !F.read) {
        F.read = true;
        const of = L.map((_, i) => i).filter(on), said = {}, sign = {};
        for (const i of of) if (!hand(L[i])) { said[i] = this.clashWay(L[i], rng); const s = rng.next(), o = WAYS.filter((w) => w !== said[i]); sign[i] = s < TELL ? said[i] : o[+(s >= (1 + TELL) / 2)]; }
        F.stage = { kind: 'read', of, said, sign };
        continue;
      }
      const hit = zero(), surge = zero();
      for (let i = 0; i < L.length; i++) {
        const [p, s] = strike(i);
        if (F.hp[i] <= 0) continue;
        if (s) surge[i] = 1;
        for (const j of F.foes[i]) if (F.hp[j] > 0) hit[j] += Math.max(1, Math.round(p));
      }
      if (!F.read) for (let j = 0; j < hit.length; j++) hit[j] = Math.max(0, Math.min(hit[j], F.hp[j] - Math.ceil(F.full[j] * KEEP)));
      this.clashLand(F, hit); F.n++;
      out?.push({ hp: [...F.hp], hit, surge });
      if (F.n > 60) break;
    }
    return null;
  },
  clashWinner(F) { let w = 0; for (let i = 1; i < F.hp.length; i++) if (F.hp[i] > F.hp[w]) w = i; return w; },
  // how somebody meets the choice when nobody chooses for them: by habit
  clashWay(v, rng) {
    const H = HABIT[v.abilities.map((id) => domainOf(ABILITIES[id])).find(Boolean)] || [34, 33, 33];
    let r = rng.next() * 100;
    return WAYS[(r -= H[0]) < 0 ? 0 : (r -= H[1]) < 0 ? 1 : 2];
  },
  // and a last stand: only when they are losing it (their bar would be gone well before the foes'), with MP if they have it to
  // spare, with HP only if that leaves them more than half
  clashStake(L, F, i) {
    const side = (a, b) => a.reduce((s, x) => s + F.hp[x], 0) / Math.max(1e-6, b.reduce((s, x) => s + F.P[x], 0) * MEAN * a.length), up = (x) => F.hp[x] > 0;
    const foes = F.foes[i].filter(up), own = L.map((_, j) => j).filter((j) => up(j) && !F.foes[i].includes(j)), c = this.standCost(L[i], F.cost[i]);
    if (side(own, foes) > 0.75 * side(foes, own)) return 'no';
    return c.mp ? 'mp' : c.hp && L[i].hp - c.hp > L[i].maxHp / 2 ? 'hp' : 'no';
  },
  // The chance that u's side comes out of a clash between these with the field, 0 to 1: it is played out a number of times,
  // with the same dice whoever asks (every game in a shared fight has to think the same of it).
  clashOdds(u, L) {
    if (!L.some((v) => this.hostile(u, v))) return 1;
    const key = `${this.round}:` + L.map((v) => `${v.uid},${Math.round(v.hp)},${Math.round(v.mp)},${Math.round(this.clashPower(v) * 10)},${L.map((w) => +this.hostile(v, w)).join('')}`).sort().join('|'), M = MEMO;
    let r = M.get(key);
    if (!r) {
      const S = [...L].sort((a, b) => (a.uid < b.uid ? -1 : 1));
      r = this.clashGuess(S, () => this.clashStart(S), key);
      if (M.size > 200) M.clear();
      M.set(key, r);
    }
    return L.reduce((s, v) => s + (this.hostile(u, v) ? 0 : r[v.uid] || 0), 0);
  },
  clashGuess(L, from, key, N = 200) {
    const rng = new RNG(hashStr(key)), r = {}, F0 = JSON.stringify(from());
    for (let i = 0; i < N; i++) { const F = JSON.parse(F0); this.clashRun(L, F, rng, () => false); const w = L[this.clashWinner(F)].uid; r[w] = (r[w] || 0) + 1 / N; }
    return r;
  },
  // For the question of a last stand: u's side's chance if they hold on, and if they gamble
  standOdds(u) {
    const F = this.clash?.F, L = this.clashIn(), i = L.indexOf(u);
    if (!F?.stage || i < 0) return null;
    const of = (said) => { const r = this.clashGuess(L, () => ({ ...F, stage: { ...F.stage, said: { ...F.stage.said, [i]: said } } }), `${this.turn}:${said}:${F.hp.join()}`); return L.reduce((s, v) => s + (this.hostile(u, v) ? 0 : r[v.uid] || 0), 0); }, c = this.standCost(u, F.cost[i]);
    return { hold: of('no'), stake: of(c.mp ? 'mp' : 'hp') };
  },
  // Would v go in, as Auto and the foes see it? With: who is in it already. A foe's domain is always answered with one's
  // own, however strong the foe is (#484, the owner's: "he didn't do a domain clash"): staying out only hands them the
  // field. With a friend in it already, only if they need the help and it does help.
  clashJoins(v, inside) {
    if (!inside.some((w) => !this.hostile(v, w))) return true;
    const p = this.clashOdds(v, [...inside, v]), without = this.clashOdds(v, inside);
    return without < 0.85 && p - without >= 0.12;
  },
  // Would opening one be to throw it away? (the battle AI: battleai.js bestPlan)
  clashLoses(u) {
    const s = this.clashStands(u), base = [u, ...(s ? [s] : [])], foes = this.clashFoes(u);
    for (const v of foes) if (this.clashJoins(v, base)) base.push(v);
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
    const K = this.clash, S = K?.F?.stage;
    if (K?.F) { // (it is being fought out: whose choice it is. A last stand is asked of one at a time)
      const L = this.clashIn(), left = S ? S.of.filter((i) => S.said[i] == null).map((i) => L[i]) : [];
      return left.filter((v, i) => !i || (S.kind === 'read' && (!this.shared || v.owner === left[0].owner)));
    }
    const all = K ? K.ask.map((uid) => this.clashUnit(uid)).filter((v) => v?.alive) : [];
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
    for (const v of Q) if (this.clashReady(v) && this.clashJoins(v, [...base, ...out])) out.push(v);
    return out.map((v) => v.uid);
  },
  clashJudge(L) {
    const K = this.clash;
    K.in.push(...this.clashPicks(L));
    K.ask = K.ask.filter((uid) => !L.some((v) => v.uid === uid));
  },
  // The answer of whoever was asked: the uids of those who go in ([] or '': nobody), or null to be judged for them as Auto
  // would. While it is being fought out: 'push', 'brace' or 'feint', and for a last stand 'hp', 'mp' or 'no'. Then the turn
  // it broke into goes on, if nobody is choosing for that one.
  clashAnswer(by) {
    const K = this.clash, u = K && this.clashUnit(K.uid);
    if (!K) return false;
    const L = this.clashAsked();
    if (K.F) {
      const S = K.F.stage, all = this.clashIn(), c = S.kind === 'stand' && L.length ? this.standCost(L[0], K.F.cost[all.indexOf(L[0])]) : null;
      for (const v of L) { const i = all.indexOf(v); S.said[i] = S.kind === 'read' ? (WAYS.includes(by) ? by : this.clashWay(v, this.rng)) : by == null ? this.clashStake(all, K.F, i) : (by === 'hp' || by === 'mp') && c[by] ? by : 'no'; }
      this.clashFight();
      if (K.ai && !this.clash) this.aiAfterClash(u);
      return true;
    }
    if (by == null) this.clashJudge(L);
    else { const want = [].concat(by); for (const v of L) if (want.includes(v.uid) && this.clashReady(v)) K.in.push(v.uid); K.ask = K.ask.filter((uid) => !L.some((w) => w.uid === uid)); }
    this.clashGoOn();
    if (K.ai && !this.clash) this.aiAfterClash(u);
    return true;
  },
  // Everybody has said: they fight it out.
  clashSettle() {
    const K = this.clash, u = this.clashUnit(K.uid), L = this.clashIn();
    if (!u?.alive || this.state !== 'active') { this.clash = null; return true; }
    const card = new Map(L.map((v) => [v, v === u ? K.id : v.uid === K.stood ? null : this.clashReady(v)])), all = L.filter((v) => v === u || v.uid === K.stood || card.get(v));
    if (!all.some((v) => this.hostile(u, v))) { this.clash = null; return this.act(u, K.id, K.x, K.z, { clash: true, ...(K.charge ? { charge: K.charge } : {}) }); }
    const up = this.domainUp();
    K.in = all.map((v) => v.uid); K.ask = []; K.cards = all.map((v) => card.get(v));
    K.name = all.map((v) => (v.uid === K.stood ? up.name : domainName(ABILITIES[card.get(v)]))); K.world = all.map((v) => (v.uid === K.stood ? up.world : domainOf(ABILITIES[card.get(v)])));
    K.F = this.clashStart(all, card);
    return this.clashFight();
  },
  // On to the next question, or to the end of it: the last one's domain has the field.
  clashFight() {
    const K = this.clash, F = K.F, u = this.clashUnit(K.uid), all = this.clashIn(), beats = [], first = !K.begun, from = [...F.hp];
    const asks = this.clashRun(all, F, this.rng, (v) => this.clashHand(v), beats), w = asks ? null : all[this.clashWinner(F)], nameOf = (v) => K.name[all.indexOf(v)];
    K.begun = true;
    // (a last stand is paid for with what is real)
    for (const q of beats) for (const i in q.stand || {}) { const { pay, cost } = q.stand[i]; all[i][pay] -= cost; }
    const out = all.filter((v, i) => F.hp[i] <= 0); // (a friend with some of theirs left gives way to the one with more)
    const say = [first ? `Domain clash: ${list(all.map((v, i) => `${v.name}'s ${K.name[i]}`))}.` : '', ...beats.flatMap((q) => this.clashTold(all, K, q)), w ? `${list(out.map((v) => v.name))} ${out.length > 1 ? 'are' : 'is'} out of it, and ${w.name}'s ${nameOf(w)} has the field.` : ''];
    this.emit({ type: 'clash', uid: u.uid, win: w?.uid || null, ...(asks ? { more: true } : {}), ...(first ? {} : { on: true }), stood: K.stood, who: all.map((v, i) => ({ uid: v.uid, side: v.side, name: K.name[i], world: K.world[i], hp: from[i], full: F.full[i], max: v.maxHp })), beats, text: say.filter(Boolean).join(' ') });
    if (asks) return true;
    this.clash = null;
    const cardOf = (v) => K.cards[all.indexOf(v)];
    // (what it cost is spent all the same; whose stood already has paid for it)
    for (const v of all) if (v !== w && cardOf(v)) this.payFor(v, cardOf(v), ABILITIES[cardOf(v)]);
    if (w === u) return this.act(u, K.id, K.x, K.z, { clash: true, ...(K.charge ? { charge: K.charge } : {}) });
    u.acted = true;
    if (w.uid !== K.stood) {
      const id = cardOf(w), { acted } = w;
      this.payFor(w, id, ABILITIES[id]); // their own turn, when it comes, is still theirs to take
      this.act(w, id, w.x, w.z, { free: true, clash: true });
      w.acted = acted;
    }
    if (this.state === 'active' && this.cur === u && u.alive && this.disabled(u)) this.endTurn(u); // (caught in it, there is no more to this turn)
    return true;
  },
  // what the log says of a beat that was more than a trading of strikes
  clashTold(L, K, q) {
    const n = (i) => L[i].name;
    if (q.way) return [`${list(L.map((v, i) => [v, q.way[i]]).filter((x) => x[1]).map(([v, w]) => `${v.name} ${{ push: 'pushes', brace: 'braces', feint: 'feints' }[w]}`))}.`, ...q.won.map(([i, j]) => `${n(i)} read ${n(j)} right: ${q.way[i] === 'brace' ? 'the push is thrown back' : q.way[i] === 'feint' ? 'round the guard and in' : 'the feint is run over'}.`)];
    return Object.entries(q.stand || {}).map(([i, s]) => `${n(i)} burns ${s.cost} ${s.pay.toUpperCase()} for a last stand: ${s.ok ? `${K.name[i]} strikes with everything it has` : `${K.name[i]} breaks`}.`);
  },
  // the rest of a turn the battle AI was taking when it had to wait for an answer (battleai.js runAI)
  aiAfterClash(u) {
    if (this.state !== 'active' || this.cur !== u || !u.alive) return;
    this.runAI(u); // (it has acted: what is left is where to stand)
  },
};
