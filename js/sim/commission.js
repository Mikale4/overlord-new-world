// Commissioning an adventurer: paying one of the guild's strong (Kralgra's Igvarge, Rainbow's Moknach, Heavenly
// Wolf's Belliba, the Lantern Wardens' Ilse Morrow, and in the royal capital Blue Rose) to fight beside you for a set
// number of battles. Not a joint job (sim/teamup.js: a team that asks you along); this is you asking them, and paying
// for it, and each of them takes your commission on their own terms or not at all:
//   - the fee, per battle: what they are worth, less what your Charisma and Persuasion talk it down (some are not
//     moved by talk at all), more if you are far below them (they will be carrying you), less if they like you
//   - your plate: the proud will not work under an upstart's (a deed they respect can stand for it)
//   - your name: a bounty on your head, or a black heart (karma), and the careful and the holy will not be seen with you
//   - what you are: a monster (a heteromorph seen for one) is refused, unless you have made a name they respect (your
//     standing, sim/monsterview.js: monster is the standing each asks; Igvarge never; the twins do not care); the Blue
//     Rose's leader sees the dead through any hood, and fights beside them only for a proven name (standing 70) and a
//     good heart (karma 150); their caster, herself undead, minds rather less
//   - who you are to them: how much they like you; for the Lantern Wardens, how their team stands toward you
//     (rpg/rivals.js); for Gagaran, whether you can hold your drink or swing a heavy blade; for Evileye, whether her
//     leader trusts you
//   - and whether they are free at all: in town, not hurt, not out on a job, not already with you
// Once hired they follow you and fight beside you, on their own judgement (sim/teamup.js unitFor), in any fight you
// are in except a duel and the Tomb: bosses too. A fight against a boss counts as two of your battles, except for
// the two who want the glory. The careful one stands aside from a fight he thinks is suicide (it is not counted). One
// who falls goes home to mend, and the contract ends: some give back what you paid for the battles left, some
// don't. A commission runs out after its battles, or after COMMISSION_DAYS, whichever is first. They take their part
// of the fight's lessons, like any helper (game/game.js: fewer XP for you), and the hunter takes a cut of the purse.
//
// Pure rules on the save state S. ctx (built by the game layer, game/game.js commissionCtx) says what you are now:
// { lvl, attrs, persuasion, karma, standing, exposed, undead, heteromorph, unhideable, bounty, bountyAt }. unhideable: even the best
// disguise leaves too much of you showing (a ghost, a naga: character.js disguiseLevel).
import { rankIndex } from './society.js';
import { fmtCoins } from '../core/math.js';

const DAY = 86400;
export const COMMISSION_DAYS = 10; // a commission runs out after this long, battles left or not
export const MAX_HIRED = 2; // at most this many commissioned at once
export const SIZES = [1, 3, 5, 8]; // battles you can commission at a time

// refund: what you get back for battles not fought when the contract ends early (they fall, or you let them go):
// 'full', 'most' (80%), 'half', 'none'. boss: battles a fight against a boss counts as. chaW: how much your talk moves
// their price (0: not at all). share: their cut of the coin from fights they were in. caution: they stand aside from
// a fight with a foe this many levels above their own. home: where you find them.
export const HIRES = {
  igvarge: {
    team: 'kralgra', home: 'erantel', fee: 1000, chaW: 0, refund: 'none', boss: 1,
    temper: 'Proud. He takes no commission from anyone below gold plate, unless you have done something he respects; flattery is wasted on him; and he keeps every coin you pay, whatever happens. He fights a boss for the glory of it, at the usual rate.',
    rank: 'gold', proof: (S) => (S.slain?.troll > 0 && 'you have killed a troll') || (S.flags?.['brain.beaten'] && 'you beat Brain Unglaus') || (S.flags?.['hideout.cleared'] && 'you broke the Death Contract') || null,
    karma: -40, bounty: 0, monster: 'refuse',
  },
  moknach: {
    team: 'rainbow', home: 'erantel', fee: 800, chaW: 1, refund: 'most', boss: 2, caution: 10,
    temper: 'Businesslike. A silver plate or better, or he charges half again for the risk; nothing to do with anyone the guards are after. He will not stand in a fight against anything ten levels above his own, and gives back most of what you paid for battles not fought.',
    rank: 'silver', underRank: 1.5, karma: -40, bounty: 0, monster: 40,
  },
  belliba: {
    team: 'heavenwolf', home: 'erantel', fee: 600, chaW: 1.2, refund: 'half', boss: 2, share: 0.2,
    temper: 'A hunter. He has to like you, or you have to talk well: he works only with people he gets on with. Cheaper than the others, but he takes a fifth of the coin from every fight he is in, and gives back half of what you paid for battles not fought.',
    likes: 10, likesCha: 13, karma: -40, bountyAt: 'erantel', monster: 30,
  },
  warden_ilse: {
    team: 'wardens', home: 'erantel', fee: 250, chaW: 0.8, refund: 'full', boss: 2,
    temper: 'Honourable. Iron plate or better, and only if the Lantern Wardens have no grudge against you; if they respect you she takes a quarter off. Nothing to do with a wanted man or a cruel one. If the contract ends early she gives back every coin for the battles not fought.',
    rank: 'iron', rival: true, karma: -20, bounty: 0, monster: 50,
  },
  lakyus: {
    team: 'bluerose', home: 'capital', fee: 2500, chaW: 0.6, refund: 'full', boss: 2,
    temper: 'A priestess of the Water God and a noblewoman. Mithril plate, or a debt she owes you; a good name (karma 20 or better) and no bounty. She can tell the dead through any disguise, and will not fight beside them. Gives back every coin for battles not fought.',
    rank: 'mithril', debt: (S) => (S.flags?.['bluerose.saved'] && 'you got Gagaran and Tia out of Jaldabaoth\'s fire') || (S.riot?.choice === 'line' && 'you stood on the line the night the demons came') || null,
    karma: 20, bounty: 0, monster: 70, seesDead: true,
  },
  gagaran: {
    team: 'bluerose', home: 'capital', fee: 1800, chaW: 0.5, refund: 'none', boss: 1,
    temper: 'A brawler. Gold plate, or show her you are worth it: strength (STR 16) or a drinking match won against her takes 40% off and will do instead of the plate. A little blood on your hands does not bother her; a lot does. No refunds, and a boss is just a bigger fight.',
    rank: 'gold', brawl: true, karma: -60, bounty: 300, monster: 30,
  },
  tia: {
    team: 'bluerose', home: 'capital', fee: 1500, chaW: 0.7, refund: 'none', boss: 2,
    temper: 'A former assassin. Coin, paid up front, and no refunds; she asks nothing about your name, your past or what you are, and a bounty is your business.', monster: 0,
  },
  tina: {
    team: 'bluerose', home: 'capital', fee: 1500, chaW: 0.7, refund: 'none', boss: 2,
    temper: 'Tia\'s twin, and the same terms: coin up front, no refunds, no questions.', monster: 0,
  },
  evileye: {
    team: 'bluerose', home: 'capital', fee: 5000, chaW: 0.4, refund: 'none', boss: 2,
    temper: 'Aloof, and very strong. Only if Lakyus trusts you (you have commissioned Lakyus before, or saved her friends). A sharp mind (INT 14) takes a fifth off. Undead herself, she does not mind what you are: the dead pay a third less. No refunds.',
    trustedBy: 'lakyus', smart: 14, monster: 'kin',
  },
};

const REFUND = { full: 1, most: 0.8, half: 0.5, none: 0 };
const has = (S) => (S.hired ||= {});
export const hiredIds = (S) => Object.keys(S.hired || {}).filter((id) => S.npcs?.[id]);
export const isHired = (S, id) => !!S.hired?.[id];
export const contract = (S, id) => S.hired?.[id] || null;

// Free to take a commission: alive, at home, not hurt, not out with their team or anyone else.
function free(S, id) {
  const n = S.npcs?.[id], H = HIRES[id], tm = S.teams?.[H.team];
  if (!n || n.alive === false) return { ok: false, text: `${n?.name || 'They'} ${n ? 'are dead' : 'are nowhere you can find them'}.` };
  if (tm && !tm.alive) return { ok: false, text: 'Their team is broken up.' };
  if (n.inParty || n.guildNPC) return { ok: false, text: 'Already with someone (you, or a job of their own).' };
  if ((n.hurtUntil || 0) > S.t) return { ok: false, text: 'Still mending from their last fight.' };
  if (n.away || (tm && tm.status && tm.status !== 'town')) return { ok: false, text: 'Out of town on a job of their own.' };
  return { ok: true, text: 'Free to take work.' };
}

// What they ask of you, each condition with whether you meet it, and the price per battle. ok: they would take it.
export function terms(S, id, ctx) {
  const H = HIRES[id], n = S.npcs?.[id];
  if (!H || !n) return null;
  const lines = [], add = (ok, text) => lines.push({ ok: !!ok, text });
  let mult = 1;
  const f = free(S, id); add(f.ok, f.text);
  if (S.hired?.[id]) lines[0] = { ok: false, text: 'Already working for you.' };
  else if (hiredIds(S).length >= MAX_HIRED) add(false, `You already have ${MAX_HIRED} commissioned: let one go first.`);
  // what you are
  if (ctx.heteromorph && H.monster !== 'kin') {
    const need = typeof H.monster === 'number' ? H.monster : null, st = Math.round(ctx.standing ?? 0), first = n.name.split(' ')[0];
    if (H.seesDead && ctx.undead) {
      if (need != null && st >= need && (ctx.karma || 0) >= 150) add(true, `${first} sees the dead in you, and has heard what you have done. She will fight beside you.`);
      else add(false, `${first} sees the dead in you through any disguise, and will not fight beside you${need != null ? ` unless you have proved yourself beyond doubt (standing ${need} and karma 150; yours: ${st} and ${ctx.karma || 0})` : ''}.`);
    } else if (ctx.exposed > 0.3) {
      if (need != null && st >= need) add(true, need ? `They can see what you are, but they have heard what you have done (standing ${need}).` : 'They can see what you are, and do not care.');
      else add(false, (ctx.unhideable ? 'They can see what you are, and no disguise hides it well enough. Nobody here will fight beside a monster' : 'They can see what you are. Nobody here will fight beside a monster (a disguise would help)') + (need != null ? `, until you have made a name for yourself (standing ${need}; yours: ${st}).` : '.'));
    }
  }
  if (H.monster === 'kin' && ctx.undead) { mult *= 2 / 3; add(true, 'She knows what you are, and minds less than the living would (a third off).'); }
  // your plate
  const ri = rankIndex(S.rank || 'none');
  if (H.rank && ri < rankIndex(H.rank)) {
    const stand = (H.proof && H.proof(S)) || (H.debt && H.debt(S)) || (H.brawl && brawler(S, ctx));
    if (stand) add(true, `Below ${H.rank} plate, but ${stand}.`);
    else if (H.underRank) { mult *= H.underRank; add(true, `Below ${H.rank} plate: half again the price, for the risk.`); }
    else add(false, `Wants ${H.rank} plate or better${H.proof ? ', or a deed he respects (a troll, Brain Unglaus, the Death Contract)' : H.debt ? ', or a debt she owes you' : H.brawl ? ', or strength (STR 16), or a drinking match won against her' : ''}.`);
  } else if (H.rank) add(true, `Your plate (${S.rank}) is good enough.`);
  if (H.brawl && brawler(S, ctx)) { mult *= 0.6; add(true, `She likes you: ${brawler(S, ctx)} (40% off).`); }
  // your name
  if (H.karma != null) add(ctx.karma >= H.karma, ctx.karma >= H.karma ? 'Your name is good enough for them.' : `Your name is too dark for them (karma ${Math.round(ctx.karma)}; they want ${H.karma} or better).`);
  if (H.bounty != null) add(ctx.bounty <= H.bounty, ctx.bounty <= H.bounty ? (H.bounty ? 'A small bounty, if any: they do not care.' : 'No bounty on you.') : `There is a bounty on you (${fmtCoins(ctx.bounty)}), and they will not be seen with a wanted ${ctx.heteromorph ? 'one' : 'man'}.`);
  if (H.bountyAt) add(!(ctx.bountyAt?.[H.bountyAt] > 0), ctx.bountyAt?.[H.bountyAt] > 0 ? 'The E-Rantel guards are after you; he will not cross them.' : 'Nobody in E-Rantel is after you.');
  // who you are to them
  const aff = n.aff || 0;
  if (aff <= -20) add(false, 'They do not like you, and will not work for you at any price.');
  if (H.likes != null) { const ok = aff >= H.likes || ctx.attrs.cha >= H.likesCha; add(ok, ok ? 'He gets on with you.' : `He does not know you well enough (talk to him more, or Charisma ${H.likesCha}).`); }
  if (aff >= 30) { mult *= 0.9; add(true, 'They like you (10% off).'); }
  if (H.rival) {
    const tm = S.teams?.[H.team] || {};
    if ((tm.grudge || 0) >= 35) add(false, `The Lantern Wardens hold a grudge against you (${Math.round(tm.grudge)}).`);
    else if ((tm.respect || 0) >= 40) { mult *= 0.75; add(true, 'The Lantern Wardens respect you (a quarter off).'); }
    else add(true, 'No quarrel between you and the Lantern Wardens.');
  }
  if (H.trustedBy) { const ok = S.hiredOnce?.[H.trustedBy] || S.flags?.['bluerose.saved']; add(ok, ok ? 'Lakyus trusts you.' : 'Only on Lakyus\'s word: commission Lakyus first, or do Blue Rose a great service.'); }
  if (H.smart && ctx.attrs.int >= H.smart) { mult *= 0.8; add(true, `A sharp mind (INT ${ctx.attrs.int}): a fifth off.`); }
  // carrying someone far below them costs more
  const gap = (n.lvl || 1) - 10 - ctx.lvl;
  if (gap > 0) { const up = Math.min(0.4, gap * 0.02); mult *= 1 + up; add(true, `You are well below them: ${Math.round(up * 100)}% more, to carry you.`); }
  // talk
  if (H.chaW) {
    const talk = Math.max(-0.15, Math.min(0.3, ((ctx.attrs.cha - 10) * 0.03 + (ctx.persuasion || 0) / 400) * H.chaW));
    if (Math.abs(talk) >= 0.01) { mult *= 1 - talk; add(true, talk > 0 ? `You talk the price down ${Math.round(talk * 100)}% (Charisma, Persuasion).` : `You talk badly: ${Math.round(-talk * 100)}% more.`); }
  }
  const per = Math.max(10, Math.round(H.fee * mult / 10) * 10);
  return { ok: lines.every((l) => l.ok), lines, per, refund: H.refund, boss: H.boss, share: H.share || 0, caution: H.caution || 0, temper: H.temper };
}
function brawler(S, ctx) {
  if (S.flags?.['gagaran.drink_won']) return 'you drank her under the table';
  if (ctx.attrs.str >= 16) return `you are strong (STR ${ctx.attrs.str})`;
  return null;
}

// Commission them for `battles` fights, paid now. Returns an error, or the contract.
export function hire(S, id, battles, ctx, t = S.t) {
  const T = terms(S, id, ctx);
  if (!T) return 'Nobody to commission.';
  if (!T.ok) return T.lines.find((l) => !l.ok).text;
  const cost = T.per * battles;
  if ((S.coin || 0) < cost) return `That is ${fmtCoins(cost)}, and you have ${fmtCoins(S.coin || 0)}.`;
  S.coin -= cost;
  const C = { id, total: battles, left: battles, per: T.per, paid: cost, refund: T.refund, boss: T.boss, share: T.share, caution: T.caution, since: t, until: t + COMMISSION_DAYS * DAY };
  has(S)[id] = C;
  (S.hiredOnce ||= {})[id] = t;
  S.npcs[id].inParty = true;
  return C;
}

// Whether they stand in this fight: the careful one stands aside from a foe far above him.
export function joins(S, id, enemies) {
  const C = contract(S, id), n = S.npcs?.[id];
  if (!C || !n || n.alive === false) return { ok: false };
  if (C.caution) {
    const top = enemies.reduce((m, u) => Math.max(m, u.lvl || 0), 0);
    if (top >= (n.lvl || 1) + C.caution) return { ok: false, why: `${n.name} looks at what you are about to fight and stays where he is. "Not for any money. Not that." (He stands aside; the fight is not counted.)` };
  }
  return { ok: true };
}

// Ending a commission (done, run out, fallen, or let go): they go home. Returns the coin refunded.
export function end(S, id, why = 'done') {
  const C = contract(S, id);
  if (!C) return 0;
  const back = why === 'done' || why === 'expired' ? 0 : Math.round(C.left * C.per * (REFUND[C.refund] || 0));
  S.coin = (S.coin || 0) + back;
  delete S.hired[id];
  const n = S.npcs?.[id];
  if (n) n.inParty = false;
  return back;
}

// After a fight: who of them was in it, whether each is still standing, whether a boss was among the foes.
// Returns what happened to each: [{ id, kind: 'left' | 'done' | 'fell', left, refund }].
export function afterBattle(S, took, boss, t = S.t) {
  const out = [];
  for (const { id, alive } of took) {
    const C = contract(S, id);
    if (!C) continue;
    C.left = Math.max(0, C.left - (boss ? C.boss : 1));
    if (!alive) {
      const n = S.npcs[id];
      if (n) n.hurtUntil = t + 2 * DAY;
      out.push({ id, kind: 'fell', refund: end(S, id, 'fell') });
    } else if (C.left <= 0) { end(S, id, 'done'); out.push({ id, kind: 'done' }); }
    else out.push({ id, kind: 'left', left: C.left });
  }
  return out;
}
// Each morning: commissions past their time run out (no refund: they were with you all along).
export function daily(S, t = S.t) {
  const out = [];
  for (const id of hiredIds(S)) if (S.hired[id].until <= t) { end(S, id, 'expired'); out.push(id); }
  for (const id of Object.keys(S.hired || {})) if (!S.npcs?.[id]) delete S.hired[id];
  return out;
}
