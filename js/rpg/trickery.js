// Trap Trick's card magic in battle (this game's own; her classes and abilities are data/trick.js). A mixin on Battle
// (rpg/combat.js), like the race passives (rpg/racial.js): her deck and her hand (u.tk), every play of them, the
// marks they leave (a top hat, a double, a mask, a card lying face down, the Wonder Garden), and what the battle AI
// (rpg/battleai.js) makes of each (tkValue). Only one with Magician's Deck (her Magician class) has a deck.
import { ABILITIES, STATUS_NAMES } from '../data/abilities.js';
import { SUITS, cardName, cardK, court, POKER, WONDERLAND as WL, TURNED, BLACK_CAT as BC, catMul } from '../data/trick.js';
import { PARTNERS, petMul } from '../data/guests.js';
import { OVERHAUL } from '../data/overhaul.js';
import { lineLevels } from './tree.js';
import { artsOf } from './arts.js';
import { clamp } from '../core/math.js';
import { ITEMS, rootOf } from '../data/items.js';
import { fartherBy } from '../data/reach.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const SUIT_LIST = ['S', 'H', 'C', 'D'];
const HEART_CLEANSE = ['poison', 'bleed', 'burn', 'fester', 'blind', 'slow', 'fear'];
const TEA_CLEANSE = ['fear', 'charm', 'slow', 'blind'];
// what she steps out of the Wonder Garden with
const GARDEN_OUT = { step: { heal: 0.3, draw: 3 }, paradox: { heal: 0.5, draw: 2 } };
// what leaves her incapacitated, ending Wonderland at once (combat.js DISABLING, less a charm: a charmed one still acts)
const DISABLED_BY = new Set(['stun', 'sleep', 'frozen', 'shutdown']);
// what the ills of her cards are rolled as: a trick (her Trick power against Magic Defence, combat.js statusOddsRaw)
const TRICK_ILL = { kind: 'debuff', school: 'trick', stat: 'tatk', mp: 1 };
// the suit a card plays as: a Joker as the suit asked of it
const suitOf = (c, want) => (c.s === 'J' ? want : c.s);

export const Trickery = {
  tkHas(u, p) { return !!u?.passives?.includes(p); },

  // ---------------------------------------------------------------- the deck
  tkOpening() { for (const u of [...this.units]) if (u.alive) { this.tkOf(u); this.catArrives(u); } },
  // her deck, dealt the first time it is wanted (the fight's start, or her arrival in it)
  tkOf(u) {
    if (!u.tk && this.tkHas(u, 'magicians_deck')) {
      const wild = this.tkHas(u, 'jokers_wild'), deck = [];
      for (const s of SUIT_LIST) for (let r = 2; r <= 14; r++) deck.push({ s, r });
      for (let i = 0; i < (wild ? 4 : 2); i++) deck.push({ s: 'J', r: wild ? 16 : 15 });
      u.tk = { deck: this.rng.shuffle(deck), hand: [], disc: [], hats: [] };
      this.tkDraw(u, this.tkHas(u, 'full_sleeve') ? 4 : 3, true);
      this.emit({ type: 'text', uid: u.uid, text: `${u.name} shuffles her deck and fans out ${u.tk.hand.length} cards.` });
    }
    return u.tk || null;
  },
  tkMax(u) { return this.tkHas(u, 'full_sleeve') ? 7 : 5; },
  // the top card of her deck; when it runs out, what she has played is shuffled back in
  tkPull(u) {
    const T = u.tk;
    if (!T.deck.length) {
      if (!T.disc.length) return null;
      T.deck = this.rng.shuffle(T.disc); T.disc = [];
      this.emit({ type: 'text', uid: u.uid, text: `${u.name}'s deck runs out: what she has played is shuffled back in.` });
    }
    return T.deck.pop();
  },
  // n cards into her hand, up to what it holds. Loaded Deck: a card under 5 goes to the bottom and she draws again
  // (once for each draw).
  tkDraw(u, n, quiet = false) {
    const T = u.tk;
    if (!T) return [];
    const got = [];
    for (let i = 0; i < n && T.hand.length < this.tkMax(u); i++) {
      let c = this.tkPull(u);
      if (!c) break;
      if (c.s !== 'J' && c.r < 5 && this.tkHas(u, 'loaded_deck') && T.deck.length) { T.deck.unshift(c); c = T.deck.pop(); }
      T.hand.push(c); got.push(c);
    }
    if (got.length && !quiet) this.emit({ type: 'text', uid: u.uid, text: `${u.name} draws ${got.map(cardName).join(' ')}.` });
    return got;
  },
  // a card out of her hand and onto the pile of those played
  tkSpend(u, c) { const T = u.tk, i = T.hand.indexOf(c); if (i >= 0) T.hand.splice(i, 1); T.disc.push(c); },
  // her highest card of a suit, or else a Joker (wild)
  tkBest(u, suit) {
    const H = u.tk?.hand || [];
    let best = null;
    for (const c of H) if (c.s === suit && (!best || c.r > best.r)) best = c;
    return best || H.find((c) => c.s === 'J') || null;
  },
  // her lowest card (a Joker only if it is all she holds)
  tkLow(u) {
    const H = u.tk?.hand || [];
    let low = null;
    for (const c of H) if (c.s !== 'J' && (!low || c.r < low.r)) low = c;
    return low || H[0] || null;
  },
  // a court card (Jack and up, or a Joker); with Spade Court every spade counts
  tkCourt(u, c, suit) { return court(c) || (suitOf(c, suit) === 'S' && this.tkHas(u, 'spade_court')); },

  // ---------------------------------------------------------------- what a card does
  // ab played with card c as `suit`, at the card's strength (× scale), with the suit's flourish on a court card
  tkCardAb(u, ab, c, suit, scale = 1) {
    const k = cardK(c.r) * scale, crt = this.tkCourt(u, c, suit), P = u.s.tatk || 0;
    const o = { ...ab, tk: null, card: null, queen: null, tkCard: cardName(c), power: (ab.power || 0) * k, base: (ab.base || 0) * k, push: 0, status: [], aoe: 0 };
    if (suit === 'S') {
      o.kind = 'spell'; o.dtype = 'slash';
      if (crt) o.status = [['bleed', 1, 3, Math.round(2 + c.r * 0.4 + P * 0.1)]];
      if (ab.queen) o.execute = 0.025 * c.r; // Off With Their Heads: 2.5% for every pip (an Ace 35%)
    } else if (suit === 'C') {
      o.kind = 'spell'; o.dtype = 'blunt';
      if (crt) o.status = [['stun', 0.5, 1]];
    } else if (suit === 'H') {
      o.kind = 'heal'; o.energy = 'none'; o.target = 'ally';
      if (crt) { o.cleanse = HEART_CLEANSE; o.status = [['regen', 1, 2, 0.05]]; }
    } else if (suit === 'D') {
      o.kind = 'buff'; o.target = 'ally'; o.power = 0; o.base = 0;
      o.status = [['shield', 1, 3, Math.round((6 + 0.7 * P) * k)], ...(crt ? [['mdef_up', 1, 3, 0.25]] : [])];
    }
    return o;
  },
  // the play of card c as `suit` on t (a foe for a spade or a club, a friend for a heart or a diamond)
  tkPlayCard(u, c, suit, t, id, scale = 1, sneak = false) {
    const base = ABILITIES[{ S: 'spade_edge', H: 'heart_mend', C: 'club_knock', D: 'diamond_guard' }[suit]];
    const A = this.tkCardAb(u, ABILITIES[id]?.card === suit ? ABILITIES[id] : base, c, suit, scale);
    const before = t.hp + (this.stat(t, 'shield')?.value || 0);
    this.resolveOn(u, t, A, id, sneak);
    // Club Knock: one it lands on is knocked back a cell (whether it stood beside her or across the field)
    if (suit === 'C' && t.alive && u.alive && this.hostile(u, t) && t.hp + (this.stat(t, 'shield')?.value || 0) < before) this.push(u, t, 1);
  },
  // one card off the top of her deck, juggled (Juggler's Volley) or thrown in the Grand Finale: its suit at foes or
  // friends within reach (a Joker plays a heart if a friend is badly hurt, a spade if not)
  tkJuggle(u, c, scale, reach, id, finale = false) {
    const friends = this.tkArea(u.x, u.z, reach).filter((v) => !this.hostile(u, v) && v.side === u.side);
    const hurt = friends.filter((v) => v.hp < v.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    const suit = c.s === 'J' ? (hurt && hurt.hp < hurt.maxHp * 0.5 ? 'H' : 'S') : c.s;
    if (suit === 'S' || suit === 'C') {
      const foes = this.tkArea(u.x, u.z, reach).filter((v) => this.hostile(u, v));
      if (!foes.length) return;
      const t = this.rng.pick(foes);
      this.emit({ type: 'text', uid: u.uid, text: `${cardName(c)} flies at ${t.name}.` });
      this.tkPlayCard(u, c, suit, t, id, scale);
    } else if (suit === 'H') {
      if (!hurt) return;
      this.emit({ type: 'text', uid: u.uid, text: `${cardName(c)} settles on ${hurt === u ? u.name : hurt.name}.` });
      this.tkPlayCard(u, c, 'H', hurt, id, scale);
    } else {
      const t = finale ? friends.sort((a, b) => (this.stat(a, 'shield')?.value || 0) - (this.stat(b, 'shield')?.value || 0))[0] || u : u;
      this.emit({ type: 'text', uid: u.uid, text: `${cardName(c)} turns to a sheet of light round ${t.name}.` });
      this.tkPlayCard(u, c, 'D', t, id, scale);
    }
  },
  // a court card's worst, by its suit (Deal Fate): a Joker does one of the four
  tkFlourish(u, t, c) {
    const s = c.s === 'J' ? this.rng.pick(SUIT_LIST) : c.s, P = u.s.tatk || 0;
    if (s === 'S') this.applyStatus(u, t, 'bleed', 1, 3, Math.round(2 + c.r * 0.4 + P * 0.1), TRICK_ILL);
    if (s === 'H') this.applyStatus(u, t, 'charm', 0.5, 1, 0, TRICK_ILL);
    if (s === 'C') this.applyStatus(u, t, 'stun', 0.4, 1, 0, TRICK_ILL);
    if (s === 'D') this.applyStatus(u, t, 'def_down', 0.9, 3, 0.3, TRICK_ILL);
  },
  // the units standing within r of (x, z)
  tkArea(x, z, r) { return this.units.filter((v) => v.alive && !v.stowed && cheb(v.x, v.z, x, z) <= r); },
  tkCells(x, z, r) { const out = []; for (let j = z - r; j <= z + r; j++) for (let i = x - r; i <= x + r; i++) if (this.inside(i, j)) out.push([i, j]); return out; },

  // ---------------------------------------------------------------- Show Hand: what her hand is worth
  // The best poker hand in H (an index into POKER). Jokers are wild; a straight or a flush needs 5 cards.
  tkPoker(H) {
    const w = H.filter((c) => c.s === 'J').length, nat = H.filter((c) => c.s !== 'J'), five = H.length >= 5;
    const byR = new Map(), byS = { S: [], H: [], C: [], D: [] };
    for (const c of nat) { byR.set(c.r, (byR.get(c.r) || 0) + 1); byS[c.s].push(c.r); }
    const cnt = [...byR.values()].sort((a, b) => b - a), c1 = cnt[0] || 0, c2 = cnt[1] || 0;
    // the most of 5 running ranks held (an Ace runs low as well as high)
    const run = (ranks) => { const s = new Set(ranks); if (s.has(14)) s.add(1); let best = 0; for (let lo = 1; lo <= 10; lo++) { let k = 0; for (let r = lo; r < lo + 5; r++) if (s.has(r)) k++; best = Math.max(best, k); } return best; };
    const suits = Object.values(byS);
    if (five && suits.some((rs) => new Set(rs.filter((r) => r >= 10)).size + w >= 5)) return 10; // royal flush
    if (c1 + w >= 5) return 9;
    if (five && suits.some((rs) => run(rs) + w >= 5)) return 8;
    if (c1 + w >= 4) return 7;
    if (five && Math.max(0, 3 - c1) + Math.max(0, 2 - c2) <= w) return 6;
    if (five && suits.some((rs) => rs.length + w >= 5)) return 5;
    if (five && run(nat.map((c) => c.r)) + w >= 5) return 4;
    if (c1 + w >= 3) return 3;
    if (H.length >= 4 && Math.max(0, 2 - c1) + Math.max(0, 2 - c2) <= w) return 2;
    if (c1 + w >= 2) return 1;
    return 0;
  },
  // what Show Hand would be now: the hand's rank, its power and its reach
  tkShow(u) { const i = this.tkPoker(u.tk?.hand || []); return { i, name: POKER[i][0], power: POKER[i][1], r: i >= 8 ? 2 : 1 }; },

  // ---------------------------------------------------------------- the engine's hooks
  // why u cannot use a card play now (combat.js canUse)
  tkWhy(u, ab) {
    if (ab.cat) return this.catOfU(u) ? null : `${this.petOf(u).A} is not on the field`; // what she asks of her cat (or he of his dragon) needs no deck
    const T = this.tkOf(u);
    if (!T) return 'No deck';
    const H = T.hand;
    switch (ab.tk) {
      case 'card': return this.tkBest(u, ab.card) ? null : `No ${SUITS[ab.card]} in hand`;
      case 'showhand': return H.length >= 3 ? null : 'Needs 3 cards in hand';
      case 'trap': case 'hex': case 'finale': return H.length ? null : 'No cards in hand';
      case 'deadman': return H.some((c) => c.s === 'S' || c.s === 'C') ? null : 'No black cards in hand';
      case 'stack': return H.length < this.tkMax(u) ? null : 'Hand is full';
      case 'pickup': case 'volley': case 'fate': return T.deck.length + T.disc.length ? null : 'The deck is empty';
    }
    return null;
  },
  // the cells a play can be aimed at (null: the usual rules, combat.js targetCells)
  tkTargets(u, id, ab, fx, fz) {
    const open = (r, ok) => {
      const out = [];
      for (let z = fz - r; z <= fz + r; z++) for (let x = fx - r; x <= fx + r; x++) if ((x !== fx || z !== fz) && this.inside(x, z) && this.free(x, z) && (!ok || ok(x, z))) out.push([x, z]);
      return out;
    };
    switch (ab.tk) {
      case 'flip': return open(ab.range, (x, z) => Math.abs(this.h(x, z) - this.h(fx, fz)) <= 4);
      case 'grin': return open(ab.range);
      case 'garden': return [[fx, fz], ...open(ab.range)];
      case 'catgo': return this.catGoTargets(u, ab).map((v) => [v.x, v.z]);
      case 'trap': return open(ab.range, (x, z) => !this.groundAt(x, z));
      case 'strings': case 'prestige': {
        const out = [];
        for (const v of this.units) {
          if (!v.alive || v.stowed || v === u || v.prop || v.mount || v.rider) continue;
          const d = cheb(fx, fz, v.x, v.z), foe = this.hostile(u, v);
          if (d > ab.range + fartherBy(ab, u.s) || (ab.tk === 'strings' && !foe)) continue;
          if (foe && (v.boss || (ab.tk === 'strings' && v.tags?.includes('giant')))) continue;
          if (foe && d > 1 && (this.has(v, 'hidden') || this.groundAt(v.x, v.z)?.type === 'smoke' || !this.los(fx, fz, v.x, v.z))) continue;
          if (foe && this.uqBarred(u, v)) continue;
          out.push([v.x, v.z]);
        }
        return out;
      }
    }
    return null;
  },
  // At the start of u's turn (after its burns and regeneration, combat.js startTurn): she steps out of the Wonder
  // Garden; a hatted foe may fumble with the hat; she draws.
  tkStartTurn(u) {
    if (u.catOf) this.catTurn(u);
    if (this.tkDom) { this.tkDomTurn(u); if (!u.alive || this.state !== 'active') return; }
    if (u.garden) {
      const g = u.garden;
      // Paradox keeps her there 2 turns: the first passes in the garden
      if (--g.turns > 0) {
        this.emit({ type: 'skip', uid: u.uid, text: `${u.name} is still in the Wonder Garden, and steps out at the start of her next turn.` });
        this.skipTurn = true;
        return;
      }
      u.garden = null;
      this.unstow(u, g);
      this.emit({ type: 'text', uid: u.uid, text: `${u.name} steps out of the Wonder Garden.` });
      this.heal(u, Math.round(u.maxHp * (g.heal ?? GARDEN_OUT.paradox.heal)), u);
      if (u.tk) this.tkDraw(u, g.draw ?? 2);
      this.tkLand(u);
      if (!u.alive) return;
    }
    const hat = this.stat(u, 'hatted');
    if (hat && !this.disabled(u) && this.rng.chance(0.3)) {
      const s = this.units.find((v) => v.uid === hat.src);
      if (s?.alive && this.tkHas(s, 'mad_as_a_hatter') && !u.immune?.includes('charm') && !this.has(u, 'mindward')) {
        u.statuses.push({ id: 'charm', turns: 1, src: s.uid });
        this.emit({ type: 'callout', uid: u.uid, label: 'Mad as a Hatter', text: `${u.name} fumbles with the hat, and when it comes off, ${u.name} is somebody else's. (Mad as a Hatter)` });
      } else {
        this.emit({ type: 'skip', uid: u.uid, text: `${u.name} fumbles with the hat and loses the turn. (Hat Trick)` });
        this.skipTurn = true;
      }
    }
    if (u.tk && !u.stowed) this.tkDraw(u, this.tkHas(u, 'card_sharp') ? 2 : 1);
  },
  // ---------------------------------------------------------------- Wonderland, her domain (Wicked Wonder 5)
  // tkDom: { uid, side, from, dodge, cards } while the whole field is the Wonder Garden. The owner's rules: every foe is
  // slowed, and nothing resists or removes it; half the debuffs meant for her come out as the opposite buff (tkTurned);
  // each of her friends holds a card off her deck, another every turn, that goes with their weapon's blows (cards: whose
  // is which, by uid; tkAllyCard); she moves by stepping through the garden; her attacks may send cards after the foes
  // struck; her Evasion counts for nothing, but once a round the first blow that would land on her misses. It stands for WL.rounds rounds of the battle (from: the
  // round it opened in) and closes at the start of her first turn after them, and it ends at once if she falls or is stunned, asleep or frozen.
  tkDomSrc() { const D = this.tkDom; return D ? this.units.find((v) => v.uid === D.uid) || null : null; },
  // whether it still stands (ending it if she is down)
  tkDomLive() {
    if (!this.tkDom) return false;
    const s = this.tkDomSrc();
    if (s?.alive && !s.statuses.some((x) => x.id !== 'charm' && DISABLED_BY.has(x.id))) return true;
    this.tkDomEnd(s?.alive ? `${s.name} is overcome, and the Wonder Garden lifts from the field.` : 'The Wonder Garden fades from the field.');
    return false;
  },
  tkDomEnd(text) {
    const D = this.tkDom, s = D && this.units.find((v) => v.uid === D.uid);
    if (s?.tk) s.tk.disc.push(...Object.values(D.cards || {})); // (the cards her friends held are hers again)
    if (s) { (s.cds ||= {}).wonderland = ABILITIES.wonderland.cd; (s.cdFrom ||= {}).wonderland = this.round; } // her wait starts now
    this.tkDom = null;
    for (const v of this.units) if (v.statuses.some((x) => x.dom)) v.statuses = v.statuses.filter((x) => !x.dom);
    this.emit({ type: 'text', text });
    this.emit({ type: 'ground', dom: 'close' });
  },
  // the mark each one wears while it stands (what the battle card shows): the rules themselves are worked out here
  tkDomMark(v) {
    const D = this.tkDom;
    if (!D || !v.alive || v.stowed || v.prop) return;
    const id = v.uid === D.uid ? 'wland' : v.side === D.side ? 'wgarden' : v.side !== 'neutral' ? 'wslow' : null;
    if (id && !this.has(v, id)) v.statuses.push({ id, turns: 999, dom: true });
    if (id === 'wgarden') { const c = D.cards?.[v.uid], st = this.stat(v, id); if (c) st.card = cardName(c); else delete st.card; }
  },
  tkDomSlowed(u) {
    const D = this.tkDom;
    return !!D && u.alive && !u.stowed && !u.prop && u.side !== D.side && u.side !== 'neutral' && this.tkDomLive();
  },
  tkDomOwn(t) { return this.tkDom?.uid === t.uid && this.tkDomLive(); },
  // A debuff (id) src means for t, half the time in her own Wonderland: it comes out the other way round, as the opposite
  // buff (data/trick.js TURNED), for as long as it would have lasted, two turns at least. True if it has.
  tkTurned(src, t, id, turns, value, odds = WL.turn) {
    const T = TURNED[id];
    if (!T || !this.tkDom || !src || !t?.alive || !this.hostile(src, t) || !this.tkDomOwn(t) || !this.rng.chance(odds)) return false;
    this.emit({ type: 'callout', uid: t.uid, label: 'Turned around', text: `${STATUS_NAMES[id] || id} from ${src.name} turns into ${STATUS_NAMES[T[0]] || T[0]} on ${t.name}. (Wonderland)` });
    this.applyStatus(t, t, T[0], 1, Math.min(9, Math.max(2, turns || 0)), T[1] ?? (Number(value) || 0.25));
    return true;
  },
  // A friend's card, off the top of her deck: dealt when the garden opens, and another at the start of each of their turns
  tkDomDeal(v) {
    const D = this.tkDom, s = this.tkDomSrc();
    if (!D || !s?.tk || v.uid === D.uid || v.side !== D.side || !v.alive || v.stowed || v.prop) return;
    const c = this.tkPull(s), old = (D.cards ||= {})[v.uid];
    if (!c) return;
    if (old) s.tk.disc.push(old);
    D.cards[v.uid] = c;
    this.tkDomMark(v);
    this.emit({ type: 'wcard', deal: true, uid: v.uid, card: cardName(c), suit: c.s, text: `${v.name} holds ${cardName(c)}.` });
  },
  // the card u holds as it plays now (null: none): { c, suit, k, n: how much it cuts, strikes, heals or guards for, crt }
  // (a Joker is a heart to one who is badly hurt, and a spade to anybody else)
  tkHeld(u) {
    const D = this.tkDom, c = D?.cards?.[u.uid];
    if (!c || u.side !== D.side || !u.alive || !this.tkDomLive()) return null;
    const s = this.tkDomSrc(), k = cardK(c.r), P = s.s.tatk || 0;
    return { c, s, k, P, suit: c.s === 'J' ? (u.hp < u.maxHp * 0.5 ? 'H' : 'S') : c.s, n: Math.round((WL.cardBase + WL.cardPower * P) * k), crt: court(c) };
  },
  // ... and what it does to t as a blow: her Trick power against Magic Defence, as her own cards are
  tkHeldBlow(H, t) { return this.attackCalc(H.s, t, { ...ABILITIES.wonderland, tk: null, kind: 'spell', target: 'enemy', power: WL.cardPower * H.k, base: WL.cardBase * H.k, aoe: 0, dtype: H.suit === 'C' ? 'blunt' : 'slash' }, false); },
  // u's weapon has landed on t (combat.js resolveOn, freeStrike, counterBlow...): its card goes with the attack, once for
  // each foe struck, or once an attack for a heart or a diamond, which are for whoever attacks (#470, the owner: "it won't
  // heal the enemy when they attack them. It'll heal the user")
  tkAllyCard(u, t) {
    if (!this.tkDom?.cards || t === u || !this.hostile(u, t)) return;
    const H = this.tkHeld(u);
    if (!H) return;
    const own = H.suit === 'H' || H.suit === 'D', q = this.ctrQ?.by === u ? this.ctrQ : null, key = own ? 'own' : t.uid;
    if (q) { if ((q.cards ||= {})[key]) return; q.cards[key] = 1; }
    if (!own && !t.alive) return;
    const name = cardName(H.c), say = (text) => this.emit({ type: 'wcard', uid: u.uid, tuid: own ? u.uid : t.uid, card: name, suit: H.suit, text });
    if (H.suit === 'H') {
      say(`${name} goes with ${u.name}'s attack, and mends ${u.name}.`);
      this.heal(u, H.n, H.s);
      if (H.crt) { u.statuses = u.statuses.filter((x) => !HEART_CLEANSE.includes(x.id)); this.applyStatus(H.s, u, 'regen', 1, 2, 0.05); }
    } else if (H.suit === 'D') {
      say(`${name} goes with ${u.name}'s attack, and turns to a sheet of light round ${u.name}.`);
      this.applyStatus(H.s, u, 'shield', 1, 3, H.n);
      if (H.crt) this.applyStatus(H.s, u, 'mdef_up', 1, 3, 0.25);
    } else {
      const c = this.tkHeldBlow(H, t);
      say(`${name} goes with ${u.name}'s attack.`);
      this.damage(t, Math.max(1, Math.round((c.lo + this.rng.float() * (c.hi - c.lo)) * c.mult * this.rng.range(0.9, 1.1))), c.dtype, u, { spell: true, env: true });
      if (H.suit === 'C' && t.alive && u.alive) this.push(u, t, 1);
      if (H.crt && t.alive) { if (H.suit === 'C') this.applyStatus(H.s, t, 'stun', 0.5, 1, 0, TRICK_ILL); else this.applyStatus(H.s, t, 'bleed', 1, 3, Math.round(2 + H.c.r * 0.4 + H.P * 0.1), TRICK_ILL); }
    }
  },
  // for Auto (rpg/battleai.js): the harm u's card adds to an attack of its weapon on t that lands, and the good it does u
  tkHeldHarm(u, t) { const H = this.tkDom?.cards && this.tkHeld(u); if (!H || H.suit === 'H' || H.suit === 'D') return 0; const c = this.tkHeldBlow(H, t); return (c.lo + c.hi) / 2 * c.mult * Math.max(0, t.resist?.[c.dtype] ?? 1); },
  tkHeldGood(u) { const H = this.tkDom?.cards && this.tkHeld(u); return !H ? 0 : H.suit === 'H' ? Math.min(H.n, u.maxHp - u.hp) * 0.8 : H.suit === 'D' ? Math.max(0, H.n - (this.stat(u, 'shield')?.value || 0)) * 0.4 : 0; },
  // and for the aim panel (combat.js forecastAs)
  tkHeldNote(u, t) {
    const H = this.tkDom?.cards && this.tkHeld(u);
    if (!H) return '';
    const name = cardName(H.c);
    if (H.suit === 'H') return `${name}: heals you ${H.n}`;
    if (H.suit === 'D') return `${name}: a barrier of ${H.n} for you`;
    const c = this.tkHeldBlow(H, t), k = c.mult * this.ramp * Math.max(0, t.resist?.[c.dtype] ?? 1);
    return `${name}: +${Math.max(1, Math.round(c.lo * k * 0.9))} to ${Math.max(1, Math.round(c.hi * k * 1.1))}`;
  },
  // once a round (from the start of her turn to the start of her next), the first blow that would land on her misses
  tkDomDodge(u, t) {
    const D = this.tkDom;
    if (!D || D.uid !== t.uid || !D.dodge || !this.hostile(u, t) || !this.tkDomLive()) return false;
    D.dodge = false;
    this.emit({ type: 'callout', uid: t.uid, label: 'Not there', text: `${t.name} is simply somewhere else when ${u.name}'s blow lands. (Wonderland: once a round)` });
    this.emit({ type: 'miss', uid: t.uid, src: u.uid });
    return true;
  },
  // at the start of every turn while it stands
  tkDomTurn(u) {
    if (!this.tkDomLive()) return;
    const D = this.tkDom;
    if (u.uid === D.uid) {
      D.dodge = true;
      (u.cdFrom ||= {}).wonderland = this.round; // (her wait has not begun: it is counted from the end)
      if (this.round - D.from >= WL.rounds) this.tkDomEnd(`The Wonder Garden lifts from the field, and the world is the right size again. (Wonderland ends)`);
      else this.tkDomMark(u);
      return;
    }
    if (u.stowed) return;
    this.tkDomMark(u);
    this.tkDomDeal(u);
  },
  // her move while it stands: any open cell within reach, straight through the garden (combat.js reachable and move)
  tkBlinks(u) { return this.tkDom?.uid === u.uid && !u.stowed && this.tkDomLive(); },
  tkBlinkCells(u, out) {
    const start = out.get(u.x + ',' + u.z), R = WL.blink;
    for (let z = u.z - R; z <= u.z + R; z++) for (let x = u.x - R; x <= u.x + R; x++) {
      // a move of 9 counted in steps (|dx| + |dz|), as any walk is; walls and bodies between do not matter
      if (Math.abs(x - u.x) + Math.abs(z - u.z) > R) continue;
      if ((x === u.x && z === u.z) || !this.inside(x, z) || this.grid.blocked[this.idx(x, z)] || this.unitAt(x, z)) continue;
      const g = this.groundAt(x, z);
      if (g?.type === 'bones') continue;
      out.set(x + ',' + z, { x, z, cost: 1, harm: g ? Math.max(0, this.groundHarm(u, g, true)) : 0, prev: start });
    }
    return out;
  },
  tkBlink(u, x, z) {
    if (u.mount) this.dismount(u);
    if (u.moved) u.extraMove = 0;
    u.moved = true;
    u.fx = Math.sign(x - u.x) || u.fx; u.fz = Math.sign(z - u.z) || u.fz;
    u.x = x; u.z = z;
    this.emit({ type: 'teleport', uid: u.uid, x, z, fx: 'garden', text: `${u.name} steps through the Wonder Garden and out somewhere else.` });
    this.tkLand(u);
    this.checkEnd();
    return true;
  },
  // after an attack of hers while it stands (combat.js withCounters): 60% of the time 1 to 3 cards off her deck fly
  // after the foes she struck
  tkDomCards(u, struck) {
    const foes = () => struck.filter((t) => t.alive && !t.stowed && this.hostile(u, t));
    if (!u.tk || !foes().length || !this.tkDomLive() || !this.rng.chance(WL.cardChance)) return;
    const n = 1 + Math.floor(this.rng.float() * WL.cardsMax);
    this.emit({ type: 'callout', uid: u.uid, label: 'Wonderland', text: `${n === 1 ? 'A card slips' : `${n} cards slip`} out of the Wonder Garden after ${u.name}'s blow.` });
    for (let i = 0; i < n && u.alive; i++) {
      const fs = foes();
      if (!fs.length) break;
      const c = this.tkPull(u);
      if (!c) break;
      u.tk.disc.push(c);
      const t = this.rng.pick(fs), k = cardK(c.r);
      this.emit({ type: 'text', uid: t.uid, text: `${cardName(c)} flies at ${t.name}.` });
      this.resolveOn(u, t, { ...ABILITIES.wonderland, tk: null, kind: 'spell', target: 'enemy', power: WL.cardPower * k, base: WL.cardBase * k, aoe: 0, dtype: 'arcane' }, 'wonderland', false);
    }
  },
  // the cells under her domain, for the battle view (game/battleview.js syncGround)
  tkDomCells() {
    if (!this.tkDom) return [];
    const out = [];
    for (let z = 0; z < this.grid.h; z++) for (let x = 0; x < this.grid.w; x++) if (!this.grid.blocked[this.idx(x, z)] && !this.groundAt(x, z)) out.push([x, z]);
    return out;
  },
  // The play itself (combat.js actNow, after its costs are paid). sneak: she was hidden when she played it.
  tkAct(u, id, ab, tx, tz, sneak) {
    if (ab.cat) return this.catAct(u, ab, this.unitAt(tx, tz));
    const T = this.tkOf(u), t = this.unitAt(tx, tz);
    if (!T) return;
    switch (ab.tk) {
      case 'card': {
        const c = this.tkBest(u, ab.card);
        if (!c || !t) return;
        this.tkSpend(u, c);
        this.emit({ type: 'text', uid: u.uid, text: `${u.name} plays ${cardName(c)}${c.s === 'J' ? ` as a ${SUITS[ab.card]}` : ''}.` });
        this.tkPlayCard(u, c, ab.card, t, id, 1, sneak);
        return;
      }
      case 'showhand': {
        const H = [...T.hand], S = this.tkShow(u);
        this.emit({ type: 'callout', uid: u.uid, label: S.name, text: `${u.name} shows her hand: ${H.map(cardName).join(' ')}. ${S.name}!` });
        const A = { ...ab, tk: null, kind: 'spell', power: S.power, base: 8, aoe: S.r };
        for (const v of this.tkArea(tx, tz, S.r)) if (this.hostile(u, v) && u.alive) this.resolveOn(u, v, A, id, sneak);
        const keep = this.tkHas(u, 'encore') ? H.reduce((a, c) => (c.r > a.r ? c : a)) : null;
        for (const c of H) if (c !== keep) this.tkSpend(u, c);
        if (keep) this.emit({ type: 'text', uid: u.uid, text: `${u.name} keeps ${cardName(keep)} back. (Encore)` });
        return;
      }
      case 'flip': {
        if (u.mount) this.dismount(u);
        u.x = tx; u.z = tz;
        this.emit({ type: 'teleport', uid: u.uid, x: tx, z: tz, fx: 'cards', text: `${u.name} flips through the air and lands light as a card.` });
        this.applyStatus(u, u, 'eva_up', 1, 1, 15);
        this.tkLand(u);
        return;
      }
      case 'double': {
        this.applyStatus(u, u, 'decoy', 1, 3, this.tkHas(u, 'masked_ball') ? 3 : 2);
        this.emit({ type: 'text', uid: u.uid, text: `Two more of ${u.name} flicker about her. Which one is she?` });
        return;
      }
      case 'masque': {
        const n = this.tkHas(u, 'masked_ball') ? 2 : 1;
        for (const f of this.tkArea(u.x, u.z, ab.aoe || 2)) if (!this.hostile(u, f) && f.side === u.side) this.applyStatus(u, f, 'masked', 1, 3, n);
        this.emit({ type: 'text', uid: u.uid, text: `${u.name} hands out masks.` });
        return;
      }
      case 'garden': {
        // what ails her stays behind on the field
        const left = u.statuses.filter((x) => HEART_CLEANSE.includes(x.id));
        if (left.length) u.statuses = u.statuses.filter((x) => !left.includes(x));
        return this.tkGarden(u, tx, tz, `${u.name} steps into the Wonder Garden, which is hers, and is gone${left.length ? ', and what ailed her stays behind' : ''}.`, 1, GARDEN_OUT.step);
      }
      case 'stack': {
        this.tkDraw(u, 2);
        const low = this.tkLow(u);
        if (low && T.hand.length > 1) { T.hand.splice(T.hand.indexOf(low), 1); T.deck.unshift(low); this.emit({ type: 'text', uid: u.uid, text: `${u.name} slips ${cardName(low)} to the bottom of the deck.` }); }
        return;
      }
      case 'shuffle': {
        const n = T.hand.length;
        T.deck.push(...T.hand); T.hand = [];
        this.rng.shuffle(T.deck);
        this.emit({ type: 'text', uid: u.uid, text: `${u.name} shuffles her hand back in.` });
        this.tkDraw(u, Math.max(3, n + 1));
        return;
      }
      case 'pickup': {
        this.emit({ type: 'callout', uid: u.uid, label: 'Fifty-Two Pickup', text: `${u.name} throws the deck in the air.` });
        for (let i = 0; i < 8 && u.alive; i++) {
          const foes = this.tkArea(u.x, u.z, ab.aoe || 3).filter((v) => this.hostile(u, v));
          if (!foes.length) break;
          const c = this.tkPull(u);
          if (!c) break;
          T.disc.push(c);
          const k = cardK(c.r);
          this.resolveOn(u, this.rng.pick(foes), { ...ab, tk: null, kind: 'spell', power: 0.25 * k, base: 2 * k }, id, false);
        }
        return;
      }
      case 'volley': {
        for (let i = 0; i < 3 && u.alive; i++) { const c = this.tkPull(u); if (!c) break; T.disc.push(c); this.tkJuggle(u, c, 0.55, this.abilityRange(u, ab)[1] || 5, id); }
        return;
      }
      case 'fate': {
        for (const v of this.tkArea(tx, tz, ab.aoe || 2)) {
          if (!this.hostile(u, v) || !u.alive) continue;
          const c = this.tkPull(u);
          if (!c) break;
          T.disc.push(c);
          const k = cardK(c.r);
          this.emit({ type: 'text', uid: v.uid, text: `${v.name} is dealt ${cardName(c)}.` });
          this.resolveOn(u, v, { ...ab, tk: null, kind: 'spell', power: 0.5 * k, base: 4 * k, aoe: 0 }, id, sneak);
          if (v.alive && court(c)) this.tkFlourish(u, v, c);
        }
        return;
      }
      case 'wonder': {
        if (this.tkDom) this.tkDomEnd('The other garden folds itself up, flower by flower, and is put away.');
        if (this.hsDom) this.hsDomEnd('Flowers come up through the ash, and the red moon turns out to have been painted on. (Purgatory ends)');
        if (this.jjDom) this.jjEnd();
        this.tkDom = { uid: u.uid, side: u.side, from: this.round, dodge: true, cards: {} };
        for (const v of this.units) this.tkDomMark(v);
        this.emit({ type: 'phase', dom: 'open', uid: u.uid, title: 'Wonderland', sub: u.name, text: `${u.name} opens Wonderland. The Wonder Garden comes down over the whole field: flowers taller than people, everything the wrong size, and the enemy too slow to catch her.` });
        this.emit({ type: 'ground' });
        for (const v of this.units) this.tkDomDeal(v);
        return;
      }
      case 'trap': {
        const c = this.tkLow(u);
        if (!c) return;
        T.hand.splice(T.hand.indexOf(c), 1);
        this.addGround([[tx, tz]], 'trapcard', 6, u);
        const g = this.groundAt(tx, tz);
        if (g?.type === 'trapcard') g.card = c; else T.disc.push(c);
        // three at most: the oldest comes back to her
        const mine = [...this.ground.values()].filter((x) => x.type === 'trapcard' && x.src === u.uid).sort((a, b) => a.until - b.until);
        while (mine.length > 3) { const o = mine.shift(); this.ground.delete(o.x + ',' + o.z); if (o.card) T.disc.push(o.card); this.emit({ type: 'ground' }); }
        this.emit({ type: 'text', uid: u.uid, text: `${u.name} lays a card face down.` });
        return;
      }
      case 'hex': {
        const c = this.tkLow(u);
        if (!c || !t) return;
        this.tkSpend(u, c);
        const s = c.s === 'J' ? this.rng.pick(SUIT_LIST) : c.s, A = { ...ab, tk: null };
        this.emit({ type: 'text', uid: u.uid, text: `${u.name} deals ${t.name} ${cardName(c)}, and it is a curse.` });
        if (s === 'S') this.applyStatus(u, t, 'bleed', 0.9, 3, Math.round(2 + (u.s.tatk || 0) * 0.15), A);
        if (s === 'H') this.applyStatus(u, t, 'fester', 0.9, 3, 0, A);
        if (s === 'C') this.applyStatus(u, t, 'slow', 0.9, 2, 0, A);
        if (s === 'D') this.applyStatus(u, t, 'def_down', 0.9, 3, 0.3, A);
        if (this.tkHas(u, 'black_card') && t.alive) this.resolveOn(u, t, { ...A, kind: 'spell', power: 0.4, base: 4, dtype: 'negative' }, id, sneak);
        return;
      }
      case 'deadman': {
        const black = T.hand.filter((c) => c.s === 'S' || c.s === 'C');
        if (!black.length || !t) return;
        this.emit({ type: 'callout', uid: u.uid, label: 'Dead Man\'s Hand', text: `${u.name} lays down ${black.map(cardName).join(' ')} in front of ${t.name}.` });
        const doom = black.some((c) => c.r === 14) && black.some((c) => c.r === 8);
        for (const c of black) {
          this.tkSpend(u, c);
          const k = cardK(c.r);
          if (t.alive && u.alive) this.resolveOn(u, t, { ...ab, tk: null, kind: 'spell', power: 0.4 * k, base: 3 * k }, id, sneak);
        }
        if (doom && t.alive && u.alive && !t.boss) this.trySlay(u, t, { ...ab, tk: null, slay: [0.6] });
        return;
      }
      case 'hat': {
        if (!t || !this.applyStatus(u, t, 'hatted', 0.9, 3, 0, { ...ab, tk: null })) return;
        this.emit({ type: 'text', uid: t.uid, text: `A top hat appears on ${t.name}'s head.` });
        T.hats = T.hats.filter((x) => x !== t.uid); T.hats.push(t.uid);
        const max = this.tkHas(u, 'hat_stand') ? 2 : 1;
        while (T.hats.length > max) {
          const o = this.units.find((v) => v.uid === T.hats[0]); T.hats.shift();
          if (o) { o.statuses = o.statuses.filter((s) => !(s.id === 'hatted' && s.src === u.uid)); this.emit({ type: 'text', uid: o.uid, text: `The hat on ${o.name} comes home to ${u.name}.` }); }
        }
        return;
      }
      case 'tea': {
        const hearts = T.hand.filter((c) => c.s === 'H').length, m = 1 + 0.2 * hearts;
        const A = { ...ab, tk: null, allies: false, aoe: 0, base: (ab.base || 0) * m, power: (ab.power || 0) * m, cleanse: TEA_CLEANSE, energy: 'none' };
        this.emit({ type: 'text', uid: u.uid, text: `${u.name} pours tea for everyone${hearts ? ` (${hearts} heart${hearts > 1 ? 's' : ''} in hand: +${hearts * 20}%)` : ''}.` });
        for (const f of this.tkArea(u.x, u.z, ab.aoe || 2)) if (!this.hostile(u, f) && f.side === u.side) this.resolveOn(u, f, A, id, false);
        return;
      }
      case 'strings': {
        if (!t) return;
        if (t.boss || t.prop || t.tags?.includes('giant') || this.uqHas(t, 'dwarf') || this.has(t, 'brolly')) this.emit({ type: 'text', uid: t.uid, text: `The strings cannot move ${t.name}.` });
        else this.tkDrag(u, t, 3);
        if (t.alive) this.applyStatus(u, t, 'root', 1, 1, 0, { ...ab, tk: null });
        return;
      }
      case 'grin': {
        if (u.mount) this.dismount(u);
        u.x = tx; u.z = tz;
        this.emit({ type: 'teleport', uid: u.uid, x: tx, z: tz, fx: 'grin', text: `${u.name} fades away, all but the grin, and is somewhere else.` });
        this.tkLand(u);
        if (u.alive) this.applyStatus(u, u, 'hidden', 1, 2);
        return;
      }
      case 'decree': {
        const courts = T.hand.filter((c) => this.tkCourt(u, c, c.s)).length, v = +(0.1 + 0.05 * courts).toFixed(2);
        this.emit({ type: 'text', uid: u.uid, text: `By order of the Queen: +${Math.round(v * 100)}% damage${courts ? ` (${courts} court card${courts > 1 ? 's' : ''} in hand)` : ''}.` });
        for (const f of this.tkArea(u.x, u.z, ab.aoe || 3)) if (!this.hostile(u, f) && f.side === u.side) this.applyStatus(u, f, 'atk_up', 1, 3, v);
        return;
      }
      case 'prestige': {
        if (!t || t === u) return;
        if (u.mount) this.dismount(u);
        const ax = u.x, az = u.z;
        u.x = t.x; u.z = t.z; t.x = ax; t.z = az;
        this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z, fx: 'cards', text: `${u.name} and ${t.name} trade places in a blink. (The Prestige)` });
        this.emit({ type: 'teleport', uid: t.uid, x: t.x, z: t.z, fx: 'cards' });
        if (this.hostile(u, t)) this.applyStatus(u, t, 'offguard', 1, 1);
        this.tkLand(u); this.tkLand(t);
        return;
      }
      case 'finale': {
        const H = [...T.hand];
        this.emit({ type: 'callout', uid: u.uid, label: 'Grand Finale', text: `${u.name} throws every card in her hand at once: ${H.map(cardName).join(' ')}.` });
        for (const c of H) { this.tkSpend(u, c); if (u.alive) this.tkJuggle(u, c, 1, ab.aoe || 6, id, true); }
        if (u.alive) this.tkDraw(u, 5);
        return;
      }
    }
  },
  // into the Wonder Garden: off the field (as one swallowed is, rpg/racial.js stow) until the start of her next turn,
  // when she steps out at (x, z) or the nearest free cell to it
  // out: what she steps out with (Into the Wonder Garden: 30% of her HP and 3 cards; Paradox: 50% and 2)
  tkGarden(u, x, z, text, turns = 1, out = GARDEN_OUT.paradox) {
    u.garden = { x, z, turns, heal: out.heal, draw: out.draw };
    this.emit({ type: 'text', uid: u.uid, text });
    this.stow(u, u);
  },
  // Marionette Strings: t drawn up to n cells straight toward her, stopping beside her or at anything in the way
  tkDrag(u, t, n) {
    const path = [[t.x, t.z]];
    let x = t.x, z = t.z;
    for (let i = 0; i < n && cheb(x, z, u.x, u.z) > 1; i++) {
      const nx = x + Math.sign(u.x - x), nz = z + Math.sign(u.z - z);
      if (!this.free(nx, nz) || (!t.flying && this.h(nx, nz) - this.h(x, z) > 2)) break;
      x = nx; z = nz; path.push([x, z]);
    }
    if (path.length < 2) return;
    if (t.mount) this.dismount(t);
    t.x = x; t.z = z;
    this.emit({ type: 'push', uid: t.uid, path, text: `Strings nobody can see draw ${t.name} across the field.` });
    if (t.worship) this.worshipShaken(t, 'push');
    const r = this.carry(t, x, z); if (r) this.emit({ type: 'push', uid: r.uid, path });
    this.tkLand(t);
  },
  // what the ground does to one who lands on a cell without walking onto it (a flip, a blink, a pull)
  tkLand(v) {
    if (!v.alive || v.stowed) return;
    if (this.grid.water[this.idx(v.x, v.z)] && !v.flying) this.soak(v);
    const g = this.groundAt(v.x, v.z);
    if (g && (g.type === 'fire' || (g.type === 'brambles' && !v.flying) || this.tkSprings(v, g))) this.hazard(v, g, true);
    this.tkStop = false;
  },

  // ---------------------------------------------------------------- the ground: the Wonder Garden, cards face down
  // whether v springs the card lying face down at g: anyone not of the side that laid it
  tkSprings(v, g) { return g?.type === 'trapcard' && !!g.side && v.side !== g.side && v.side !== 'neutral'; },
  // from combat.js hazard: v stands in the Wonder Garden at the start of its turn, or steps onto a card
  tkGround(v, g, entering) {
    if (g.type === 'wonder' && !entering) {
      const src = this.units.find((x) => x.uid === g.src) || v;
      if (v.side === g.side) { if (this.tkBrief(src, v, 'atk_up', 0.2)) this.emit({ type: 'text', uid: v.uid, text: `${v.name} grows in the Wonder Garden. (+20% damage this turn)` }); }
      else if (v.side !== 'neutral') {
        const a = this.tkBrief(src, v, 'atk_down', 0.2, TRICK_ILL), b = this.tkBrief(src, v, 'slow', 0, TRICK_ILL);
        if (a || b) this.emit({ type: 'text', uid: v.uid, text: `${v.name} shrinks in the Wonder Garden.` });
      }
    } else if (g.type === 'trapcard' && entering) this.tkSpring(v, g);
  },
  // a status for the turn now begun (and no longer)
  tkBrief(src, t, id, value, ab) {
    if (!this.applyStatus(src, t, id, 1, 1, value, ab)) return false;
    const s = this.stat(t, id); if (s) s.fresh = false;
    return true;
  },
  // a card face down, sprung by v
  tkSpring(v, g) {
    if (!this.tkSprings(v, g)) return;
    const src = this.units.find((x) => x.uid === g.src), c = g.card;
    this.ground.delete(g.x + ',' + g.z); this.emit({ type: 'ground' });
    if (src?.tk && c) src.tk.disc.push(c);
    this.tkStop = true; // the walk ends here (combat.js walk)
    if (!src?.alive || !c) { this.emit({ type: 'text', uid: v.uid, text: `A card lying face down flips over under ${v.name}'s foot, and nothing happens.` }); return; }
    this.emit({ type: 'callout', uid: v.uid, label: 'Trap card!', text: `${v.name} steps on a card lying face down: ${cardName(c)}!` });
    const s = c.s === 'J' ? this.rng.pick(SUIT_LIST) : c.s, k = cardK(c.r), A = { ...ABILITIES.trap_card, tk: null, kind: 'debuff', mp: 1 };
    if (s === 'S') this.resolveOn(src, v, { ...A, kind: 'spell', power: 0.6 * k, base: 6 * k, dtype: 'slash', sure: true }, 'trap_card', false);
    if (s === 'H') this.applyStatus(src, v, 'charm', 0.8, 1, 0, A);
    if (s === 'C') { this.applyStatus(src, v, 'stun', 0.5, 1, 0, A); if (v.alive) this.push(src, v, 1); }
    if (s === 'D') this.applyStatus(src, v, 'root', 0.9, 1, 0, A);
  },
  // a card face down that lay out its time goes back to her deck's pile (combat.js tickGround)
  tkLost(g) { const s = this.units.find((v) => v.uid === g.src); if (s?.tk && g.card) s.tk.disc.push(g.card); },
  // what the Wonder Garden does to v at the start of its turn, for the battle AI's pathing (combat.js groundHarm)
  tkGroundHarm(v, g) { return g.type !== 'wonder' || v.side === 'neutral' ? 0 : v.side === g.side ? -(2 + g.lvl * 0.2) : 3 + g.lvl * 0.3; },

  // ---------------------------------------------------------------- blows: hats, doubles, masks, the umbrella
  // more (m, added) or less (k, times) to a blow by u at t (combat.js attackCalc)
  tkMult(u, t, ab, physical, shot) {
    let m = 0, k = 1;
    const notes = [];
    if (ab.school === 'trick' && this.hostile(u, t)) {
      if (this.has(t, 'hatted')) { m += 0.25; notes.push('Hatted +25%'); }
      if (this.tkHas(u, 'tangled_strings') && (this.has(t, 'root') || this.has(t, 'charm'))) { m += 0.3; notes.push('Tangled Strings +30%'); }
    }
    if (this.has(t, 'brolly') && this.hostile(u, t) && (!physical || shot)) { k = 0.6; notes.push('Under the umbrella −40%'); }
    if (physical && this.has(u, 'herring') && this.hostile(u, t)) { m += BC.fed; notes.push('Herrings +50%'); }
    return { m, k, notes };
  },
  // Raincheck held in the off hand (data/items.js tt_umbrella: reflect, noFall), open or furled: the item, or null
  tkBrolly(t) { const id = t?.ref?.equip?.off; const it = id ? ITEMS[rootOf(id)] : null; return it?.reflect || it?.noFall ? it : null; },
  // The odds that what u sends at t with ab comes back on u (Raincheck's reflect): a shot, a throw or a spell from a foe,
  // not a blow struck at arm's length, never a World Item's power, never one already turned back (no ping-pong)
  tkReflectOdds(u, t, ab, id) {
    const it = this.tkBrolly(t);
    if (!it?.reflect || !ab || this.mirror || t === u || !u?.alive || !t.alive || !this.hostile(u, t) || ab.worldPower) return 0;
    if (ab.kind === 'heal' || ab.kind === 'buff' || ab.kind === 'summon') return 0;
    const physical = ab.kind === 'melee' || ab.kind === 'ranged' || (ab.power && !ab.stat);
    const shot = ab.kind === 'ranged' || (ab.range === 'weapon' && u.s.ranged) || (id === 'attack' && u.s.ranged);
    if (physical ? !shot : !(ab.power || ab.status?.length || ab.slay || ab.dispel)) return 0;
    return it.reflect;
  },
  tkReflects(u, t, ab, id) { const p = this.tkReflectOdds(u, t, ab, id); return p > 0 && this.rng.chance(p); },
  // It comes back: the umbrella turns it, and fn plays the attack out on its sender (combat.js resolveOn, counterBlow,
  // freeStrike), who is its own foe for that long (combat.js hostile) and the one it falls on; a kill is hers (kill)
  tkReflect(u, t, fn) {
    this.emit({ type: 'reflect', uid: t.uid, src: u.uid, text: `${t.name}'s umbrella turns it back on ${u.name}! (Raincheck)` });
    const m0 = this.mirror, b0 = this.mirrorBy;
    this.mirror = u; this.mirrorBy = t;
    try { fn(); } finally { this.mirror = m0; this.mirrorBy = b0; }
  },
  // her card plays never miss a hatted foe
  tkSure(u, t, ab) { return ab.school === 'trick' && this.has(t, 'hatted') && this.hostile(u, t); },
  // A double (Phantom Double) or a mask (Masquerade) takes a blow aimed at t alone that would have landed
  // (combat.js strikeRoll). Area blows find the real one.
  tkDecoy(u, t, ab) {
    if (ab.aoe || ab.line || !this.hostile(u, t)) return false;
    const d = this.stat(t, 'decoy') || this.stat(t, 'masked');
    if (!d || !(d.value > 0)) return false;
    d.value--;
    this.emit({ type: 'miss', uid: t.uid, src: u.uid, text: d.id === 'decoy' ? `${u.name} strikes one of ${t.name}'s doubles, and it is gone. (Phantom Double)` : `${u.name} strikes only ${t.name}'s mask. (Masquerade)` });
    if (d.value <= 0) t.statuses = t.statuses.filter((s) => s !== d);
    return true;
  },
  // Paradox: once a battle, the blow that would fell her did not happen (combat.js damage)
  tkSave(t) {
    if (!this.tkHas(t, 'paradox') || t.paradoxUsed || t.stowed || t.garden) return false;
    // not when she is the last of her side still alive (a summoned creature or a prop does not count)
    if (!this.units.some((v) => v !== t && v.alive && v.side === t.side && !v.summoner && !v.prop)) return false;
    t.paradoxUsed = true; t.hp = 1;
    t.statuses = t.statuses.filter((s) => !['poison', 'burn', 'bleed', 'rot', 'fester', 'feudwound'].includes(s.id));
    this.emit({ type: 'callout', uid: t.uid, label: 'Paradox', text: `The blow that would have felled ${t.name} did not happen. (Paradox)` });
    this.tkGarden(t, t.x, t.z, `${t.name} is in the Wonder Garden, for 2 turns.`, 2);
    return true;
  },
  // a hatted foe falls: the hat comes home with 2 cards in it (combat.js kill)
  tkKill(t) {
    const h = this.stat(t, 'hatted');
    if (!h) return;
    const s = this.units.find((v) => v.uid === h.src && v.alive && v.tk);
    if (!s) return;
    s.tk.hats = s.tk.hats.filter((x) => x !== t.uid);
    this.emit({ type: 'text', uid: s.uid, text: `The hat comes home to ${s.name} with 2 cards in it. (Hat Trick)` });
    this.tkDraw(s, 2);
  },

  // ---------------------------------------------------------------- her black cat (Cat's Paw, data/trick.js)
  // u.cat: the uid of her cat on the field; the cat's catOf: hers. It is a tt_cat (data/monsters.js) of her level, as
  // strong as her Cat's Paw levels make it (catMul), and it stays to the end, past her if she falls (a summon of 999 turns).
  catOwner(c) { return c?.catOf ? this.units.find((v) => v.uid === c.catOf) || null : null; },
  catOfU(u) { const c = u?.cat ? this.units.find((v) => v.uid === u.cat) : null; return c?.alive && !c.stowed ? c : null; },
  catLevels(u) { return OVERHAUL && u?.ref?.classes ? Math.max(lineLevels(u.ref, this.petOf(u).root), u.ref.classes.cats_paw || 0) : u?.ref?.classes?.cats_paw || 0; },
  // whose partner it is: Trap Trick's cat, or Rimuru's dragon (data/guests.js PARTNERS)
  petOf(u) { return this.tkHas(u, PARTNERS.dragon.call) ? PARTNERS.dragon : PARTNERS.cat; },
  // What its line has taught it (data/kitlang.js 'pet'): its own passives, worked into its numbers, its own skills, and its size
  petTaught(u, c) {
    const P = this.petOf(u), on = [];
    let k = 1;
    for (const id of Object.keys(u.ref?.classes || {})) if (u.ref.classes[id] > 0 && P.size[id]) k = Math.max(k === 1 ? 0 : k, P.size[id]);
    if (k !== 1) c.look = { ...c.look, scale: k };
    for (const id of u.passives || []) {
      const T = ABILITIES[id]?.pet;
      if (T?.skill && !c.abilities.includes(T.skill)) c.abilities.push(T.skill);
      if (T?.mods) on.push(T.mods);
    }
    for (const m of on) {
      if (m.hpPct) c.maxHp = Math.max(1, Math.round(c.maxHp * (1 + m.hpPct)));
      if (m.mpPct) c.maxMp = c.mp = Math.round(c.maxMp * (1 + m.mpPct));
      c.s.atkPct = (c.s.atkPct || 0) + (m.atkPct || 0);
      if (m.matkPct) for (const x of ['matk', 'natk', 'heal']) c.s[x] *= 1 + m.matkPct;
      for (const x of ['atkFlat', 'def', 'mdef', 'acc', 'eva', 'crit', 'fort', 'move', 'regen', 'mpRegen', 'counter', 'drain', 'killHeal', 'ignoreDef']) if (m[x]) c.s[x] = (c.s[x] || 0) + m[x];
      if (m.critDmg) c.s.critMult += m.critDmg;
      if (m.traits) c.traits = new Set([...c.traits, ...m.traits]);
      if (m.resist) { c.resist = { ...c.resist }; for (const [t, r] of Object.entries(m.resist)) c.resist[t] = (c.resist[t] ?? 1) * r; }
      if (m.immune) c.immune = [...new Set([...(c.immune || []), ...m.immune])];
      if (m.undying) c.undying = (c.undying || 0) + 1;
    }
    const art = artsOf(on);
    if (art) c.s.art = art;
    c.s.move = Math.min(8, c.s.move);
    c.hp = c.maxHp;
  },
  // The free cell beside u nearest the way u faces (out to 3 cells, if u is hemmed in): [x, z], or null
  cellBeside(u) {
    let at = null;
    for (let r = 1; r <= 3 && !at; r++) {
      let best = Infinity;
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = u.x + dx, z = u.z + dz;
        if (!this.free(x, z) || Math.abs(this.h(x, z) - this.h(u.x, u.z)) > 2 || this.grid.water?.[this.idx(x, z)]) continue;
        const d = Math.hypot(dx - (u.fx || 0), dz - (u.fz || 0));
        if (d < best) { best = d; at = [x, z]; }
      }
    }
    return at;
  },
  // The Black Cat (Cat's Paw 1): at her feet when the fight begins (or when she arrives in it)
  catArrives(u) {
    const P = this.petOf(u);
    if (u.cat || !u.alive || u.stowed || !this.tkHas(u, P.call)) return null;
    const at = this.cellBeside(u);
    if (!at) return null;
    const named = this.tkHas(u, 'whats_your_name'), lv = Math.max(1, this.catLevels(u)), m = lv > 10 ? petMul(lv) * (named ? BC.named : 1) : catMul(lv, named);
    const c = this.mkMonster(P.mon, u.side, { lvl: Math.max(1, u.lvl || 1), summoner: u.uid, summonTurns: 999, controlled: u.controlled });
    c.maxHp = Math.max(1, Math.round(c.maxHp * m)); c.hp = c.maxHp;
    c.s.dmg = c.s.dmg.map((v) => v * m);
    c.s.def = Math.round(c.s.def * m); c.s.mdef = Math.round(c.s.mdef * m); c.s.fort = Math.round(c.s.fort * m);
    if (named) { c.s.eva += 10; c.s.move += 1; }
    if (this.tkHas(u, 'by_scent')) c.s.acc += 15;
    // its claws may leave a foe bleeding; with Black Cat Crossing, Marked too
    if (P === PARTNERS.cat) c.s.onHits = [['bleed', 0.25, 2, 3], ...(this.tkHas(u, 'black_cat_crossing') ? [['mark', 0.5, 2]] : [])];
    else c.s.matk *= m;
    if (OVERHAUL) this.petTaught(u, c);
    // (Rimuru's hunts nobody watches, sim/tempestHunt.js: a small kit, so an hour of the world costs next to nothing)
    if (u.smallKit) c.abilities = ['attack', ...c.abilities.filter((x) => x !== 'attack' && ABILITIES[x]?.power && !ABILITIES[x].aoe).sort((x, y) => ABILITIES[y].power - ABILITIES[x].power).slice(0, 2)];
    c.catOf = u.uid; c.x = at[0]; c.z = at[1]; c.fx = u.fx; c.fz = u.fz;
    if (u.owner) c.owner = u.owner;
    this.add(c);
    u.cat = c.uid;
    this.emit({ type: 'summon', uid: c.uid, unit: c, text: P === PARTNERS.cat ? `${u.name}'s black cat is sitting ${P.at}. (The Black Cat)` : `${c.name} is ${P.at}. (${ABILITIES[P.call].name})` });
    return c;
  },
  // At the start of the cat's turn: By Scent finds the hidden near it; I Sit by That Door is ready again.
  catTurn(c) {
    c.doorUsed = false;
    const o = this.catOwner(c);
    if (!o || !c.alive || !this.tkHas(o, 'by_scent')) return;
    for (const v of this.units) if (v.alive && !v.stowed && this.hostile(c, v) && this.has(v, 'hidden') && cheb(v.x, v.z, c.x, c.z) <= BC.scent) {
      this.unstat(v, 'hidden');
      this.emit({ type: 'callout', uid: v.uid, label: 'Found', text: `The black cat has ${v.name}'s scent, and ${v.name} is hidden no longer. (By Scent)` });
    }
  },
  // Nine Lives: once a fight, the blow that would fell the cat does not (combat.js damage)
  catSave(t) {
    if (!t.catOf || t.livesUsed || t.stowed) return false;
    const o = this.catOwner(t);
    if (!o || !this.tkHas(o, 'nine_lives')) return false;
    t.livesUsed = true;
    t.hp = Math.max(1, Math.round(t.maxHp * (this.tkHas(o, 'whats_your_name') ? BC.livesNamed : BC.lives)));
    t.statuses = t.statuses.filter((s) => !['poison', 'burn', 'bleed', 'rot', 'feudwound'].includes(s.id));
    this.emit({ type: 'callout', uid: t.uid, label: 'Nine Lives', text: `That should have been the end of the black cat. It lands on its feet. (Nine Lives)` });
    return true;
  },
  // I Sit by That Door: u struck at t (one of hers) from beside her; the cat beside her answers (combat.js withCounters)
  catDoor(u, t) {
    if (!t.cat || !this.tkHas(t, 'by_that_door') || !u.alive || !t.alive || this.state !== 'active' || !this.hostile(t, u)) return;
    const c = this.catOfU(t);
    if (!c || c === u || c.doorUsed || this.disabled(c) || cheb(c.x, c.z, t.x, t.z) > 1 || cheb(u.x, u.z, t.x, t.z) > 1 || !this.answers(c, u)) return;
    c.doorUsed = true;
    c.fx = Math.sign(u.x - c.x); c.fz = Math.sign(u.z - c.z);
    this.emit({ type: 'act', uid: c.uid, ability: 'attack', tx: u.x, tz: u.z, tuid: u.uid, anim: 'attack', react: 'counter', text: `The black cat goes for ${u.name}. Nobody comes through that door. (I Sit by That Door)` });
    const back = this.strike(c, u, ABILITIES.attack, 'attack', { physical: true });
    if (back != null && c.alive && u.alive) { this.weaponRiders(c, u); this.tkAllyCard(c, u); }
  },
  // a fed cat's blow has landed: one herring the fewer (combat.js weaponRiders)
  catFed(c) {
    const s = this.stat(c, 'herring');
    if (s && --s.value <= 0) c.statuses = c.statuses.filter((x) => x !== s);
  },
  // the cells the cat can run to (four ways round, up to 8 steps, climbing as a cat climbs), each with the cell it came from
  catReach(c) {
    const seen = new Map([[c.x + ',' + c.z, null]]), q = [[c.x, c.z, 0]];
    while (q.length) {
      const [x, z, n] = q.shift();
      if (n >= 8) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, k = nx + ',' + nz;
        if (seen.has(k) || !this.free(nx, nz)) continue;
        const dh = this.h(nx, nz) - this.h(x, z);
        if (dh > 3 || dh < -5) continue;
        seen.set(k, [x, z]); q.push([nx, nz, n + 1]);
      }
    }
    return seen;
  },
  // where the cat lands to pounce on v: where it is, if it is beside v already; else the cell beside v nearest it
  catLanding(c, v, reach) {
    if (cheb(c.x, c.z, v.x, v.z) <= 1) return [c.x, c.z];
    let best = null, bd = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const x = v.x + dx, z = v.z + dz;
      if ((!dx && !dz) || !reach.has(x + ',' + z) || Math.abs(this.h(x, z) - this.h(v.x, v.z)) > 2) continue;
      const d = cheb(c.x, c.z, x, z);
      if (d < bd) { bd = d; best = [x, z]; }
    }
    return best;
  },
  // Go On, Then: the foes the cat can be sent at
  catGoTargets(u, ab) {
    const c = this.catOfU(u);
    if (!c || this.disabled(c) || this.has(c, 'root')) return [];
    const reach = this.catReach(c);
    return this.units.filter((v) => v.alive && !v.stowed && !v.prop && this.hostile(c, v) && !this.has(v, 'hidden') && cheb(c.x, c.z, v.x, v.z) <= (ab.range || BC.go) && this.catLanding(c, v, reach));
  },
  // what she asks of the cat (combat.js actNow, through tkAct)
  catAct(u, ab, t) {
    const c = this.catOfU(u);
    if (!c) return;
    switch (ab.tk) {
      case 'herring': {
        const three = this.tkHas(u, 'three_herrings');
        this.emit({ type: 'text', uid: c.uid, text: this.petOf(u) === PARTNERS.dragon ? `"Is this the next one? Is this the NEXT one?" ${c.name} reads three pages, very fast, and feels much better.` : three ? `"...Three herrings." The black cat eats all three.` : `"And what do I get?" "Two herrings." The black cat eats.` });
        this.heal(c, Math.round(c.maxHp * (three ? BC.herrings3 : BC.herring)), u);
        const s = this.stat(c, 'herring'), n = three ? 2 : 1;
        if (s) { s.value = Math.max(s.value, n); s.turns = 3; } else c.statuses.push({ id: 'herring', turns: 3, value: n, src: u.uid });
        this.emit({ type: 'status', uid: c.uid, status: 'herring', text: `${c.name}: fed (its next ${n > 1 ? 'two blows' : 'blow'} +50%).` });
        return;
      }
      case 'bell': {
        this.emit({ type: 'callout', uid: c.uid, label: 'Ring the Bell', text: `The bell on the black cat's collar rings out, hard.` });
        const CLEAR = ['charm', 'fear', 'sleep'];
        for (const v of this.tkArea(c.x, c.z, BC.bell)) {
          if (v.side === u.side) {
            if (v.statuses.some((s) => CLEAR.includes(s.id))) { v.statuses = v.statuses.filter((s) => !CLEAR.includes(s.id)); this.emit({ type: 'text', uid: v.uid, text: `${v.name} shakes it off. (Ring the Bell)` }); }
          } else if (this.hostile(u, v)) this.applyStatus(u, v, 'silence', 0.6, 1, 0, TRICK_ILL);
        }
        return;
      }
      case 'catgo': {
        if (!t || !this.hostile(c, t)) return;
        const reach = this.catReach(c), at = this.catLanding(c, t, reach);
        if (!at) return;
        if (at[0] !== c.x || at[1] !== c.z) {
          const path = [];
          for (let p = at; p; p = reach.get(p[0] + ',' + p[1])) path.unshift(p);
          this.emit({ type: 'text', uid: c.uid, text: `${u.name} points. ${this.petOf(u).A} goes.` });
          this.walk(c, path);
          // stopped short on the way (a blow as it passed, a card face down)
          if (!c.alive || !t.alive || this.state !== 'active' || cheb(c.x, c.z, t.x, t.z) > 1) return;
        }
        c.fx = Math.sign(t.x - c.x); c.fz = Math.sign(t.z - c.z);
        const go = this.petOf(u) === PARTNERS.dragon ? 'dragon_drop' : 'cat_pounce';
        this.emit({ type: 'act', uid: c.uid, ability: go, tx: t.x, tz: t.z, tuid: t.uid, anim: 'attack', text: go === 'cat_pounce' ? `The black cat pounces on ${t.name}! (${ab.name})` : `${c.name} comes down on ${t.name}! (${ab.name})` });
        this.resolveOn(c, t, { ...ABILITIES[go], charge: false }, go, false);
        return;
      }
      // Changing Places: she and the cat, each where the other was, and nobody saw either of them go
      case 'catswap': {
        if (u.mount) this.dismount(u);
        [u.x, u.z, c.x, c.z] = [c.x, c.z, u.x, u.z];
        this.emit({ type: 'teleport', uid: u.uid, x: u.x, z: u.z, fx: 'grin', text: `${u.name} is where the cat was, and the cat is where ${u.name} was. (${ab.name})` });
        this.emit({ type: 'teleport', uid: c.uid, x: c.x, z: c.z, fx: 'cards' });
        this.tkLand(u);
        if (u.alive) this.applyStatus(u, u, 'hidden', 1, 1);
        if (c.alive) this.applyStatus(u, c, 'hidden', 1, 1);
        return;
      }
    }
  },
  // the battle AI's worth of what she asks of the cat (tkValue)
  catValue(u, ab, tx, tz, C) {
    const c = this.catOfU(u);
    if (!c) return 0;
    const cost = this.resourceCost(u, ab), avg = (c.s.dmg[0] + c.s.dmg[1]) / 2;
    switch (ab.tk) {
      case 'herring': {
        const three = this.tkHas(u, 'three_herrings'), s = this.stat(c, 'herring');
        let v = this.healValue(u, c, c.maxHp * (three ? BC.herrings3 : BC.herring), C);
        if ((!s || s.value < (three ? 2 : 1)) && C.foes.some((f) => !f.stowed && cheb(f.x, f.z, c.x, c.z) <= (c.s.move || 6) + 1)) v += avg * BC.fed * 0.7 * (three ? 1.6 : 1);
        return v - cost;
      }
      case 'catgo': {
        const t = this.unitAt(tx, tz);
        if (!t || !this.hostile(c, t)) return 0;
        const go = this.petOf(u) === PARTNERS.dragon ? 'dragon_drop' : 'cat_pounce', e = this.expectedDamage(c, t, { ...ABILITIES[go], charge: false }, go, false);
        return Math.min(e, t.hp) + (e >= t.hp * 0.95 ? 12 + this.dps(t) * 2 : 0) - cost;
      }
      case 'catswap': { // out of a bad place, if the cat's is a better one
        const here = this.posValue(u, { x: u.x, z: u.z, cost: 0 }, C), there = this.posValue(u, { x: c.x, z: c.z, cost: 0 }, C);
        const v = (there - here) * 0.8 + (this.has(u, 'hidden') ? 0 : this.incoming(u, C) * 0.35);
        return v > 4 ? v - cost : 0;
      }
      case 'bell': {
        let v = 0;
        for (const f of this.tkArea(c.x, c.z, BC.bell)) {
          if (f.side === u.side) { for (const s of f.statuses) if (['charm', 'fear', 'sleep'].includes(s.id)) v += 6 + this.dps(f) * Math.min(2, s.turns); }
          else if (this.hostile(u, f)) v += this.statusValue(u, f, 'silence', 0.6, 1, 0, C, TRICK_ILL);
        }
        return v - cost;
      }
    }
    return 0;
  },

  // ---------------------------------------------------------------- the battle AI's worth of a play
  // What using ab (one of hers) from `from` at (tx, tz) is worth, in HP, less what it costs (rpg/battleai.js actionValue).
  // The free deck work, before the turn's plan (battleai.js runAI): each one worth its cost, where she stands
  tkQuick(u, C) {
    let did = false;
    for (const id of u.abilities) {
      const ab = ABILITIES[id];
      if (!ab?.tk || !ab.quick || this.canUse(u, id)) continue;
      let best = null, bv = 4;
      const cells = ab.target === 'self' ? [[u.x, u.z]] : this.targetCells(u, id);
      for (const [x, z] of cells) { const v = this.tkValue(u, id, ab, u, x, z, C); if (v > bv) { bv = v; best = [x, z]; } }
      if (!best) continue;
      this.act(u, id, best[0], best[1]);
      did = true;
      if (this.state !== 'active' || !u.alive || this.cur !== u) return did;
    }
    return did;
  },
  tkValue(u, id, ab, from, tx, tz, C) {
    if (ab.cat) return this.catValue(u, ab, tx, tz, C);
    const T = u.tk;
    if (!T) return 0;
    const P = u.s.tatk || 0, t = this.unitAt(tx, tz), cost = this.resourceCost(u, ab);
    const card = 2 + P * 0.25; // what a card in hand is worth, about
    const foesNear = (x, z, r) => C.foes.filter((f) => !f.stowed && cheb(f.x, f.z, x, z) <= r);
    const blow = (v, A) => { const e = this.expectedDamage(u, v, A, id, false); return Math.min(e, v.hp) + (e >= v.hp * 0.95 ? 12 + this.dps(v) * 2 : 0); };
    switch (ab.tk) {
      case 'card': {
        const c = this.tkBest(u, ab.card);
        if (!c) return 0;
        const A = this.tkCardAb(u, ab, c, ab.card);
        // a play of a lower card is the better buy: a high one is worth keeping for Show Hand
        const spent = (c.s === 'J' ? 4 : court(c) ? 1.5 : 0) * (this.tkCourt(u, c, ab.card) ? 0.5 : 1);
        if (ab.card === 'H') {
          if (!t || this.hostile(u, t)) return 0;
          let v = this.healValue(u, t, (A.base || 0) + (A.power || 0) * P, C);
          if (A.cleanse) for (const s of t.statuses) if (A.cleanse.includes(s.id)) v += (s.value || 4) * s.turns;
          return v - spent - cost;
        }
        if (ab.card === 'D') {
          if (!t || this.hostile(u, t)) return 0;
          let v = 0;
          for (const [sid, ch, turns, val] of A.status) v += this.statusValue(u, t, sid, ch, turns, val, C, A);
          return v - spent - cost;
        }
        if (!t || !this.hostile(u, t)) return 0;
        return this.actionValue(u, id, A, from, tx, tz, C) + (ab.card === 'C' && !t.boss ? 2 : 0) - spent;
      }
      case 'showhand': {
        const S = this.tkShow(u), A = { ...ab, tk: null, kind: 'spell', power: S.power, base: 8, aoe: S.r };
        let v = 0;
        for (const f of foesNear(tx, tz, S.r)) v += blow(f, A);
        if (!v) return 0;
        // a poor hand is worth more kept and built on; a good one is worth playing
        return v * (S.i >= 2 ? 1 : 0.6) - T.hand.length * card * (S.i >= 3 ? 0.2 : 0.6) - cost;
      }
      case 'flip': case 'grin': {
        const here = this.posValue(u, { x: from.x, z: from.z, cost: 0 }, C), there = this.posValue(u, { x: tx, z: tz, cost: 0 }, C);
        let v = (there - here) * 0.8;
        if (ab.tk === 'grin') v += this.incoming(u, C) * 0.5 + (T.hand.length ? card * 0.5 : 0);
        else v += this.incoming(u, C) * 0.1;
        return v > 3 ? v - cost : 0;
      }
      case 'double': {
        if (this.has(u, 'decoy')) return 0;
        const n = this.tkHas(u, 'masked_ball') ? 3 : 2, hits = C.foes.filter((f) => !this.disabled(f)).map((f) => this.expectedHit(f, u)).sort((a, b) => b - a);
        return hits.slice(0, n).reduce((s, h) => s + h, 0) * 0.7 - cost;
      }
      case 'masque': {
        const n = this.tkHas(u, 'masked_ball') ? 2 : 1;
        let v = 0;
        for (const f of C.friends) if (cheb(f.x, f.z, from.x, from.z) <= (ab.aoe || 2) && !this.has(f, 'masked')) v += Math.min(this.incoming(f, C), Math.max(0, ...C.foes.map((x) => this.expectedHit(x, f))) * n) * 0.6;
        return v - cost;
      }
      case 'garden': {
        if (C.hpF > 0.4) return 0;
        const threat = this.incoming(u, C);
        if (threat < u.hp * 0.5) return 0;
        const there = this.posValue(u, { x: tx, z: tz, cost: 0 }, C);
        const ails = u.statuses.reduce((v, x) => v + (HEART_CLEANSE.includes(x.id) ? 3 + (x.value || 2) * x.turns : 0), 0);
        return threat * 1.2 + u.maxHp * GARDEN_OUT.step.heal + GARDEN_OUT.step.draw * card + ails + there * 0.3 - cost;
      }
      case 'stack': return Math.min(2, this.tkMax(u) - T.hand.length) * card * 0.8 - cost;
      case 'shuffle': {
        const H = T.hand, avg = H.length ? H.reduce((s, c) => s + c.r, 0) / H.length : 0;
        return (H.length < 2 ? card * 2 : 0) + Math.max(0, 7.5 - avg) * card * 0.5 - cost;
      }
      case 'pickup': case 'fate': case 'volley': {
        const r = ab.tk === 'fate' ? ab.aoe || 2 : ab.tk === 'pickup' ? ab.aoe || 3 : this.abilityRange(u, ab)[1] || 5;
        const fs = foesNear(ab.tk === 'fate' ? tx : from.x, ab.tk === 'fate' ? tz : from.z, r);
        if (!fs.length) return 0;
        const A = ab.tk === 'fate' ? { ...ab, tk: null, kind: 'spell', power: 0.5, base: 4, aoe: 0 } : ab.tk === 'pickup' ? { ...ab, tk: null, kind: 'spell', power: 0.25, base: 2, aoe: 3 } : { ...ABILITIES.spade_edge, tk: null, power: ABILITIES.spade_edge.power * 0.55, base: ABILITIES.spade_edge.base * 0.55 };
        if (ab.tk === 'fate') return fs.reduce((s, f) => s + blow(f, A) + 2, 0) - cost;
        const each = fs.reduce((s, f) => s + Math.min(this.expectedDamage(u, f, A, id, false), f.hp), 0) / fs.length;
        return each * (ab.tk === 'pickup' ? Math.min(8, fs.length * 4) * 0.8 : 2.4) - cost;
      }
      case 'wonder': {
        // her domain: every foe slowed for 5 rounds past resisting, a card with every blow of her friends' weapons,
        // half of what would ail her turned to her good, and she slips about the field and sends cards after her blows
        if (this.tkDom?.side === u.side || (this.hsDom && this.hsDom.side === u.side)) return 0;
        const fs = C.foes.filter((f) => !f.stowed);
        if (!fs.length) return 0;
        const A = { ...ab, tk: null, kind: 'spell', target: 'enemy', power: WL.cardPower, base: WL.cardBase, aoe: 0, dtype: 'arcane' };
        let v = 0;
        for (const f of fs) v += this.dps(f) * 0.4 * WL.rounds * 0.6 + this.infWorth(f, C) * 1.3; // (inside it everything reaches Gojo: rpg/infinity.js)
        for (const f of C.friends) if (f !== u && !f.stowed && !f.prop) v += (WL.cardBase + WL.cardPower * (u.s.tatk || 0)) * WL.rounds * 0.6;
        v += this.incoming(u, C) * 0.75;
        v += WL.cardChance * 2 * WL.rounds * Math.min(...fs.map((f) => this.expectedDamage(u, f, A, id, false)));
        return v - cost;
      }
      case 'trap': {
        if (!T.hand.length) return 0;
        // a card laid where a foe will come: beside her or a friend it is going for
        const near = C.friends.some((f) => cheb(f.x, f.z, tx, tz) <= 1);
        const coming = C.foes.filter((f) => !f.s.ranged && cheb(f.x, f.z, tx, tz) <= (f.s.move || 4) + 1 && cheb(f.x, f.z, tx, tz) > 1);
        if (!near || !coming.length) return 0;
        // in the way: nearer the foe than the friend it is going for is (laying it costs her the lowest card, not a turn)
        const across = coming.some((f) => C.friends.some((g) => cheb(f.x, f.z, tx, tz) < cheb(f.x, f.z, g.x, g.z)));
        return (6 + 0.6 * P) * cardK(this.tkLow(u).r) * (across ? 0.6 : 0.35) * Math.min(1, 0.5 + coming.length * 0.25) - card * 0.3 - cost;
      }
      case 'hex': {
        if (!t || !this.hostile(u, t)) return 0;
        const c = this.tkLow(u), s = c.s === 'J' ? 'S' : c.s;
        let v = { S: this.statusValue(u, t, 'bleed', 0.9, 3, 2 + P * 0.15, C, ab), H: this.statusValue(u, t, 'fester', 0.9, 3, 0, C, ab) + 2, C: this.statusValue(u, t, 'slow', 0.9, 2, 0, C, ab), D: this.statusValue(u, t, 'def_down', 0.9, 3, 0.3, C, ab) }[s] || 0;
        if (this.tkHas(u, 'black_card')) v += blow(t, { ...ab, tk: null, kind: 'spell', power: 0.4, base: 4, dtype: 'negative' });
        return v + (c.r < 7 ? 2 : 0) - cost;
      }
      case 'deadman': {
        if (!t || !this.hostile(u, t) || (t.resist?.negative ?? 1) <= 0) return 0;
        const black = T.hand.filter((c) => c.s === 'S' || c.s === 'C');
        let e = 0;
        for (const c of black) e += this.expectedDamage(u, t, { ...ab, tk: null, kind: 'spell', power: 0.4 * cardK(c.r), base: 3 * cardK(c.r) }, id, false);
        let v = Math.min(e, t.hp) + (e >= t.hp * 0.95 ? 12 + this.dps(t) * 2 : 0);
        if (black.some((c) => c.r === 14) && black.some((c) => c.r === 8) && !t.boss && !t.tags.includes('undead') && !t.tags.includes('construct')) v += (t.hp - Math.min(e, t.hp)) * 0.35;
        return v - black.length * card * 0.3 - cost;
      }
      case 'hat': {
        if (!t || !this.hostile(u, t) || this.has(t, 'hatted')) return 0;
        const land = this.landChance(u, t, 0.9, 'hatted', ab);
        return land * (this.dps(t) * 0.3 * 2.5 + (6 + P) * 0.25 * 2) - cost;
      }
      case 'tea': {
        const hearts = T.hand.filter((c) => c.s === 'H').length, amt = ((ab.base || 0) + (ab.power || 0) * P) * (1 + 0.2 * hearts);
        let v = 0;
        for (const f of C.friends) if (cheb(f.x, f.z, from.x, from.z) <= (ab.aoe || 2)) {
          v += this.healValue(u, f, amt, C);
          for (const s of f.statuses) if (TEA_CLEANSE.includes(s.id)) v += 3 + (s.value || 2) * s.turns;
        }
        return v - cost;
      }
      case 'strings': {
        if (!t) return 0;
        const d = cheb(t.x, t.z, from.x, from.z);
        return (t.s.ranged || t.style === 'caster' ? 6 : 2) + Math.min(3, d - 1) * 1.5 + this.statusValue(u, t, 'root', 1, 1, 0, C, ab) - cost;
      }
      case 'decree': {
        const courts = T.hand.filter((c) => this.tkCourt(u, c, c.s)).length, val = 0.1 + 0.05 * courts;
        let v = 0;
        for (const f of C.friends) if (cheb(f.x, f.z, from.x, from.z) <= (ab.aoe || 3)) v += this.statusValue(u, f, 'atk_up', 1, 3, val, C, ab);
        return v - cost;
      }
      case 'prestige': {
        if (!t) return 0;
        // a friend in trouble pulled out of it, to where she stood (she takes their place: worth it only if she can)
        if (!this.hostile(u, t)) {
          const threat = this.incoming(t, C);
          if (t.hp > t.maxHp * 0.4 || threat < t.hp * 0.5 || u.hp < u.maxHp * 0.6) return 0;
          return threat * 0.8 - cost;
        }
        // a foe's archer or caster brought into the middle of her friends, off guard
        const into = C.friends.filter((f) => f !== u && cheb(f.x, f.z, from.x, from.z) <= 1 && !f.s.ranged).length;
        return t.s.ranged || t.style === 'caster' ? into * 6 - cost : 0;
      }
      case 'finale': {
        const fs = foesNear(from.x, from.z, ab.aoe || 6);
        let v = 0;
        for (const c of T.hand) {
          const s = c.s === 'J' ? 'S' : c.s;
          if ((s === 'S' || s === 'C') && fs.length) v += fs.reduce((a, f) => a + Math.min(this.expectedDamage(u, f, this.tkCardAb(u, ABILITIES[s === 'S' ? 'spade_edge' : 'club_knock'], c, s), id, false), f.hp), 0) / fs.length;
          if (s === 'H') v += Math.min(30, (6 + 0.7 * P) * cardK(c.r)) * 0.5;
          if (s === 'D') v += (6 + 0.7 * P) * cardK(c.r) * 0.4;
        }
        return v + 5 * card * 0.5 - cost;
      }
    }
    return 0;
  },
};
