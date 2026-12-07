// Audiences at court: who the King of Re-Estize and the Emperor of Baharuth will receive in their throne rooms, when,
// and what can come of it. Pure rules on the save state S; game/court.js walks you in and holds the audience.
//
// Re-Estize: petitions go through the Royal Chamberlain at the foot of the castle bridge, with gifts for the right
// people (the hearing at court that was here before, which bought the Crown's goodwill and nothing else, is now this).
// A noble of the Kingdom is received; so is an adventurer of mithril or better, or someone the Crown already thinks
// well of. Arwintar: the Palace Secretary at the garden gate keeps the Emperor's list, and takes no gifts; Jircniv
// receives ability (a high level or rank), people the Empire thinks well of, and anyone who has seen the Sorcerer
// King's Tomb or its master, because he wants to know everything about it. Both receive by day only, and not the same
// person twice in a week.
//
// The books put the King's court in the Valencia Palace and give the Emperor his knights and his court wizard; the
// requirements, the hours, the gifts and everything said in the audiences are this game's.
import * as CAR from './careers.js';
import { totalLevel } from './character.js';
import { DAY, hourOf } from '../sim/time.js';
import { NEEDS } from '../sim/monsterview.js';

export const COURTS = {
  capital: {
    ruler: 'King Ramposa III', style: 'His Majesty', hall: 'the throne room of the Valencia Palace', rep: 'crown', gifts: 300, hours: [9, 17],
    clerk: 'the Royal Chamberlain',
    about: 'The Valencia Palace, inside Ro-Lente Castle. The Royal Chamberlain keeps the list of those His Majesty will receive in the throne room; the gifts that go with a petition decide how near the top of it you come.',
  },
  arwintar: {
    ruler: 'Emperor Jircniv Rune Farlord El Nix', style: 'His Majesty the Emperor', hall: 'the throne hall of the Imperial Palace', rep: 'empire', gifts: 0, hours: [9, 17],
    clerk: 'the Palace Secretary',
    about: 'The Imperial Palace. The Palace Secretary keeps the Emperor\'s list, and takes no gifts: the Emperor sees people who are worth his time, and nobody else, whoever their father was.',
  },
};
export const AGAIN_DAYS = 7; // a ruler does not receive the same person twice in a week
export const MITHRIL = 6; // sim/society.js RANKS index

// Has the story passed this point? (sim/director.js keeps when each arc ran)
const past = (S, id) => S.arcsDone?.[id] != null;
export const gazefAlive = (S) => S.npcs?.gazef?.alive !== false && !past(S, 'massacre');
// Fluder Paradyne stands beside the Emperor until the Emperor has been to the Sorcerer King's Tomb (the ultimatum
// follows that visit); after it he is not at court. When he leaves is this game's choice.
export const fluderAtCourt = (S) => !past(S, 'ultimatum');
export const knowsTomb = (S) => !!(S.flags?.['nazarick.seen'] || S.flags?.['ainz.met']);

// Why you can't have an audience now ([] if you can). ctx: { rank (adventurer rank index), exposed, acceptance, standing }
// A monster seen for one is let in once it has proved itself: standing (sim/monsterview.js) 50 for the King, 35 for the
// Emperor, who wants to know useful people whatever they are.
export function audienceCheck(S, region, ctx = {}) {
  const C = COURTS[region], problems = [];
  if (!C) return ['There is no court here.'];
  const h = hourOf(S.t), rep = S.factions?.[C.rep] || 0, L = levelOf(S);
  if (h < C.hours[0] || h >= C.hours[1]) problems.push(`${C.style} receives from the ${C.hours[0]}th hour until the ${C.hours[1] - 12}th after noon.`);
  if (S.abroad?.audience) problems.push('You have already been received on this visit.');
  const last = S.audiences?.[region];
  if (last != null && S.t - last < AGAIN_DAYS * DAY) problems.push(`${C.style} will not receive you again so soon (${Math.ceil((last + AGAIN_DAYS * DAY - S.t) / DAY)} more days).`);
  if (rep <= -20) problems.push(`${region === 'capital' ? 'The Crown' : 'The Empire'} counts you an enemy.`);
  if (monsterSeen(ctx) && (ctx.standing ?? 0) < NEEDS[region]) problems.push(`The guards will not let what you are into ${C.style.replace('His', 'his')}'s presence: not until you have made a name that ${C.style.replace('His', 'his')} will want to hear (standing ${NEEDS[region]}; yours: ${Math.round(ctx.standing ?? 0)}).`);
  if (region === 'capital') {
    const noble = S.title && S.title.realm === 'kingdom';
    if (!noble && (ctx.rank ?? 0) < MITHRIL && rep < 30) problems.push('Only nobles of the Kingdom, adventurers of mithril rank or better, and those the Crown thinks well of (standing 30) are received.');
    if ((S.coin || 0) < C.gifts) problems.push(`Gifts for the right people: ${C.gifts}c.`);
  } else if (L < 20 && (ctx.rank ?? 0) < MITHRIL && rep < 30 && !knowsTomb(S)) {
    problems.push('The Emperor receives people of real ability (level 20, or mithril rank), those the Empire thinks well of (standing 30), and anyone who has seen the Sorcerer King\'s Tomb.');
  }
  return problems;
}
const levelOf = (S) => (S.player ? totalLevel(S.player) : 0);
const monsterSeen = (ctx) => ctx.exposed > 0.3 && (ctx.acceptance === 'hostile' || ctx.acceptance === 'shunned');
// What the ruler says as the writ is sealed (answer: res.writ).
export const WRIT_TEXT = {
  capital: 'The King looks at you for a long moment: at what you are, and at what you have done. Then he beckons to the Chamberlain. "Write it," he says. "Under our seal. Whoever this is, whatever this is, they are under the protection of the Crown, and any man of ours who raises a hand to them answers to us." The court murmurs. The writ is in your hand before you leave the dais.',
  arwintar: '"Something like you, offering to serve me." The Emperor smiles. "Yes. I collect useful things." A secretary is already writing. "A writ under my seal: in my Empire you are my servant, and nobody else\'s business. Do not make me regret it."',
};

// Granted: the gifts go, and the visit and the day are remembered.
export function grant(S, region) {
  const C = COURTS[region];
  S.coin -= C.gifts;
  if (S.abroad) S.abroad.audience = S.t;
  (S.audiences ||= {})[region] = S.t;
}

// What you can ask for in the audience, and what each brings. Each returns an outcome the game applies:
// { rep: {faction: n}, coin, naz (the Tomb hears of it: favour lost), title (made noble on the spot), flag, journal, text }
export function petitions(S, region, ctx = {}) {
  const out = [], C = COURTS[region], rep = S.factions?.[C.rep] || 0, L = levelOf(S);
  if (region === 'capital') {
    out.push({ id: 'swear', label: '"I offer my sword to the Crown, Your Majesty."' });
    const nt = CAR.realmNow(S) === 'kingdom' ? CAR.nextTitle(S) : null;
    if (nt) {
      const q = CAR.titleCheck(S, nt, 'merit', ctx);
      const why = q.problems.filter((x) => !/petition of yours/.test(x));
      out.push({ id: 'title', label: `"I ask to be made ${CAR.titleName(S, nt)}."`, title: nt, ready: !why.length, why, cost: q.cost });
    }
  } else {
    out.push({ id: 'serve', label: '"I offer my services to the Empire, Your Majesty."' });
  }
  if (knowsTomb(S) && !S.flags?.[`court.told.${region}`]) out.push({ id: 'tomb', label: region === 'capital' ? '"I have seen what lives in the tomb in the grasslands. Your Majesty must hear it."' : '"I have seen the Sorcerer King\'s Tomb, Your Majesty. I can tell you about it."' });
  const lastAsk = S.flags?.[`court.reward.${region}`];
  if (rep >= 40 && (lastAsk == null || S.t - lastAsk >= 30 * DAY)) out.push({ id: 'reward', label: '"I ask for a reward for my service."', coin: rewardFor(L, rep) });
  out.push({ id: 'respects', label: region === 'capital' ? '"Nothing, Your Majesty. I came to pay my respects."' : '"Nothing, Your Majesty. I wanted to see the Bloody Emperor for myself."' });
  return out;
}
export const rewardFor = (L, rep) => Math.round((200 + 40 * L) * (1 + (rep - 40) / 60));
// What the Tomb's secrets are worth to each ruler: the Emperor pays far better, and more again once he has been there.
export function tombPrice(S, region) { return region === 'capital' ? 300 : past(S, 'ultimatum') ? 2400 : 1200; }

// The outcome of a petition (see petitions). friendly: you serve or trade with the Tomb.
export function answer(S, region, id, o = {}) {
  const C = COURTS[region], L = levelOf(S), rep = S.factions?.[C.rep] || 0;
  const res = { rep: {}, coin: 0 };
  if (id === 'swear') { res.rep.crown = 8; res.journal = 'You knelt in the throne room of the Valencia Palace and offered your sword to King Ramposa III.'; }
  if (id === 'serve') { res.rep.empire = 8; res.journal = 'You offered your services to Emperor Jircniv in the throne hall of the Imperial Palace. He will remember the offer; he remembers everything.'; }
  // A monster who has proved itself and kneels before the throne seen for what it is: the ruler takes it under his
  // protection, by writ (the King only for a good name, karma 0 or better; the Emperor asks only that you be useful).
  // In that realm your standing rises by the writ's weight (sim/monsterview.js WRIT), and guards who stop you stand down.
  const realm = region === 'capital' ? 'crown' : 'empire';
  if ((id === 'swear' || id === 'serve') && monsterSeen(o.ctx || {}) && !S.flags?.['writ.' + realm] && (region !== 'capital' || (S.player?.karma || 0) >= 0)) {
    res.flag = 'writ.' + realm; res.writ = true;
    res.journal += ` ${region === 'capital' ? 'The King' : 'The Emperor'} gave you a writ under his seal: in his ${region === 'capital' ? 'Kingdom' : 'Empire'} you are under his protection, whatever you are.`;
  }
  if (id === 'tomb') {
    res.flag = `court.told.${region}`;
    res.coin = tombPrice(S, region);
    res.rep[C.rep] = region === 'capital' ? 6 : 10;
    if (o.friendly) { res.naz = true; res.rep.nazarick = -15; }
    res.journal = region === 'capital' ? 'You told King Ramposa III, in front of his court, what you know of the tomb in the grasslands and its master.' : 'You told Emperor Jircniv everything you know of the Sorcerer King\'s Tomb. He paid well, and asked you to keep your eyes open.';
    if (o.friendly) res.journal += ' The Tomb will hear of it.';
  }
  if (id === 'reward') { res.coin = rewardFor(L, rep); res.rep[C.rep] = -2; res.flag = `court.reward.${region}`; res.journal = `${C.ruler} rewarded your service with ${res.coin}c.`; }
  if (id === 'respects') { res.rep[C.rep] = region === 'capital' ? 2 : 1; }
  if (id === 'title') {
    const nt = CAR.nextTitle(S), q = nt && CAR.titleCheck(S, nt, 'merit', o.ctx || {});
    if (!q || q.problems.filter((x) => !/petition of yours/.test(x)).length) { res.refused = true; return res; }
    res.title = nt; res.coin = S.petition?.id === nt ? 0 : -q.cost; // a petition already paid for is granted here instead
  }
  return res;
}
// Apply an outcome's coin, flags and title to S (reputation goes through the game, which clamps it and tells you).
export function settle(S, res) {
  S.coin = Math.max(0, (S.coin || 0) + (res.coin || 0));
  if (res.flag) S.flags[res.flag] = S.t;
  if (res.title) { if (S.petition?.id === res.title) S.petition = null; CAR.grantTitle(S, res.title, 'kingdom', { now: S.t }); }
  return res;
}
