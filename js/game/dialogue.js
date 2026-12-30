// Conversations. A node is {who, sub, text, opts:[{label, fn, off}]}. An option's fn returns the next node,
// or nothing to close the conversation (it may open another screen such as a shop).
import { serves, otherOf, seeking } from '../sim/jujutsu.js';
import * as OW from './owed.js';
import { currentHunt, huntUnits } from '../sim/tempestHunt.js';
import { MONSTERS as HUNT_FOES } from '../data/monsters.js';
import { bond, requiredTrust, appearance } from '../sim/rimuru.js';
import { ABILITIES } from '../data/abilities.js';
import { study } from '../sim/frieren.js';
import { ttPlay } from '../render/ttacts.js';
import { ttTrick, TT_TRICKS } from './tttricks.js';
import { estimate } from '../rpg/presence.js';
import * as CH from '../rpg/character.js';
import { ITEMS } from '../data/items.js';
import { RACES } from '../data/races.js';
import { CLASSES } from '../data/classes.js';
import { ROLE_INFO, remember, attitude, scheduleFor, resolveAnchor, withTrust, workOf } from '../sim/npcs.js';
import * as SOC from '../sim/society.js';
import * as Q from '../sim/quests.js';
import * as DU from '../sim/dues.js';
import { unitFromMonster, unitFromChar } from '../rpg/combat.js';
import { dayOf, hourOf, HOUR, DAY, fmtDate, fmtClock } from '../sim/time.js';
import { PLACES } from '../world/geo.js';
import { RNG, clamp, fmtCoins, hashStr } from '../core/math.js';
import * as CAR from '../rpg/careers.js';
import * as NZ from '../rpg/nazarick.js';
import { NAZ_FOLK, FOLK_GROUPS, FAVOURS } from '../data/nazarick_folk.js';
import { MEMBERS, GUILD_SIZE } from '../data/guild_members.js';
import { recordLines } from '../data/canon_db.js';
import { NINTH_FOLK, whereNow } from '../data/ninth_folk.js';
import { namedNow, namedAt, orderWords, GUARDIANS, ABROAD, GUARDIAN_DAYS } from '../data/named_days.js';
import { SIXTH_FOLK, whereNow as whereNow6 } from '../data/sixth_folk.js';
import * as TR from '../rpg/travel.js';
import * as TH from '../rpg/threat.js';
import * as TALK from '../sim/talk.js';
import * as GS from '../sim/gossip.js';
import * as SEE from '../sim/sightings.js';
import * as RV from '../rpg/rivals.js';
import { hoursAt } from '../ui/minimap.js';
import * as PER from '../data/personality.js';
import * as TRE from '../data/treasure.js';
import * as EST from '../rpg/estate.js';
import * as TEN from '../rpg/tenants.js';
import * as TL from '../rpg/tailor.js';
import * as BB from '../rpg/barber.js';
import * as SM from '../rpg/smithing.js';
import * as FAM from '../rpg/family.js';
import * as LIFE from '../rpg/lifespan.js';
import * as TU from '../sim/teamup.js';
import * as CM from '../sim/commission.js';
import * as CV from './convo.js';
import * as LR from '../rpg/lair.js';
import * as MT from './mentortalk.js';
import * as MIND from './mindcontrol.js';
import * as MIS from './tombmission.js';
import { BOUT } from '../data/tomb_missions.js';
import { teaches, challengedToday } from '../sim/mentors.js';
import { BRAIN, broken } from '../sim/mentorhomes.js';
import { lawful, warning } from '../rpg/law.js';
import { OVERHAUL } from '../data/overhaul.js';
import * as MV from '../sim/monsterview.js';
import { bondOf, recordOf, ownTitle, ownFacts } from '../sim/mine.js';
import * as PRAC from './practice.js';
import { hunterTalk, hunterDefends, KIT as HU_KIT } from './hunter.js';

const INN_PRICE = { er_inn_copper: 12, er_inn_silver: 110, way_inn: 25, arw_inn: 30, cap_inn: 25, holy_inn: 20, feo_inn: 15, cc_inn: 30, elm_inn: 22 };
export const PROPERTIES = {
  er_forsale_a: { name: 'Two-storey townhouse, west E-Rantel', price: 6000, place: 'erantel' },
  er_forsale_b: { name: 'Small house, outer ward of E-Rantel', price: 3200, place: 'erantel' },
  carne_h7: { name: 'The empty Emmot cottage, Carne', price: 600, place: 'carne', when: (S) => S.flags['carne.raided'] && !S.flags['carne.emmots'] },
};

export function buildDialogue(g, kind, ctx) {
  if (kind === 'npc') return mindful(g, ctx.npc, ctx.ent, npcRoot(g, ctx.npc, ctx.ent));
  if (kind === 'sleeping') return mindful0(g, ctx.npc, ctx.ent, sleeping(g, ctx.npc, ctx.ent));
  if (kind === 'unseen') return mindful0(g, ctx.npc, ctx.ent, unseen(g, ctx.npc, ctx.ent));
  if (kind === 'companion') return companion(g, ctx.id);
  if (kind === 'altar') return altar(g, ctx.at);
  if (kind === 'guard_confront') return guardConfront(g, ctx);
  if (kind === 'monster_challenge') return monsterChallenge(g, ctx);
  if (kind === 'rival_confront') return rivalConfront(g, ctx);
  if (kind === 'rival_ambush') return rivalAmbush(g, ctx);
  return { who: '...', text: '...', opts: [{ label: 'Leave', fn: () => null }] };
}

// Mind Control (game/mindcontrol.js), in anyone's talk while someone in your party wears the Downfall of Castle and Country
// and its one use is not spent: put above the last option, the way out.
function mindful(g, n, ent, node) { return practised(g, n, ent, mindful0(g, n, ent, node)); }
// "Practice" (game/practice.js), in the talk of everyone who is yours: a bout nobody is hurt in, and you choose who is in it.
// It stands above what would hurt them for good (the attack) or send them away, or else above the way out.
function practised(g, n, ent, node) {
  if (!n?.alive || !node?.opts || node.opts.some((o) => o?.practice)) return node;
  const o = PRAC.practiceOption(g, n);
  if (!o) return node;
  const at = node.opts.findIndex((x) => x?.attack || /^(Part ways here|Let them go|Go home\. We)/.test(x?.label || ''));
  node.opts.splice(at >= 0 ? at : Math.max(0, node.opts.length - 1), 0, o);
  return node;
}
function mindful0(g, n, ent, node) {
  if (!n?.alive || !node?.opts || node.opts.some((o) => o?.mind)) return node;
  const o = MIND.mindOption(g, MIND.whoOf(n), { ent, back: () => mindful(g, n, ent, npcRoot(g, n, ent)) });
  if (o) node.opts.splice(Math.max(0, node.opts.length - 1), 0, o);
  return node;
}

// ------------------------------------------------------------------ helpers
const pc = (g) => g.S.player;
function chance(g, base, attr, skill, npc) {
  const A = CH.effAttrs(pc(g));
  const p = base + (A[attr] - 10) * 0.035 + (pc(g).skills[skill] || 0) / 220 + (npc ? (npc.aff || 0) / 250 : 0);
  return clamp(p, 0.04, 0.95);
}
function roll(p) { return Math.random() < p; }
function nameOf(n) { return n.name; }
function titleOf(n) { return n.title || ROLE_INFO[n.role]?.title || ''; }
function bye(label = 'Goodbye') { return { label, fn: () => null }; }

// Whose they are, when they are yours: your tenant, someone you made, of your guild or your lair (sim/mine.js).
const ownOf = (g, n) => bondOf(g.S, n);
// The canon characters' own lines first; everyone else's come from data/lines.js (sim/talk.js picks one). The story's
// people who live with you greet you as that, not as the stranger you were when you met.
function greeting(g, n) {
  const special = ownOf(g, n) ? null : CANON[n.id]?.(g, n);
  if (special) return special;
  if (n.rival && g.S.teams[n.rival]) return rivalGreeting(g, n);
  return TALK.greetLine(g.S, n, talkEnv(g));
}
export function talkEnv(g) {
  return { weather: g.weather, acceptance: g.acceptance(), exposed: g.exposed(), placeLabel: (p) => g.placeLabel(p) };
}
function smallTalk(g, n, ent, back = null) {
  const r = TALK.smallTalk(g.S, n, talkEnv(g));
  // a few words with someone, once a day, warms them a little; it never makes a friend on its own
  if (r.first && (n.aff || 0) < 40) n.aff = Math.min(40, (n.aff || 0) + 1);
  return { who: n.name, sub: ownTitle(g.S, n, ownOf(g, n), titleOf(n)), text: r.text, opts: [...(r.done ? [] : [{ label: 'And?', fn: () => smallTalk(g, n, ent, back) }]), { label: 'Back', fn: back || (() => npcMenu(g, n, ent)) }] };
}

// Story-aware lines for canon characters. Returning null falls back to the generic greeting.
const CANON = {
  enri: (g) => {
    const f = g.S.flags;
    if (f['carne.raided'] && !f['carne.emmots']) return '"Mother and father... they\'re buried by the field now." Enri keeps working. "Nemu still asks for them at night."';
    if (f['carne.goblins']) return '"Jugem and the others are a great help, really. The village is getting used to them." She smiles a little.';
    return '"Oh! Hello. Are you lost? The village is just over there."';
  },
  nemu: () => '"Big sister says I\'m not supposed to talk to strangers."',
  carne_chief: (g) => g.S.flags['carne.raided'] ? '"We lost so many. Without Lord Ainz Ooal Gown we would all be dead." He looks old and tired.' : '"Welcome to Carne. We don\'t get many travellers."',
  ainz: (g) => g.S.flags['ainz.met'] ? '"We meet again." The mask turns toward you.' : '"A traveller? These are troubled lands to travel." The red lights behind the mask study you.',
  gazef: (g, n) => n.city === 'capital'
    ? (g.S.flags['gazef.friend'] ? '"You! You rode with my men at Carne." Gazef grips your forearm, hard. "Welcome to the capital. Mind the nobles; they bite."' : `"${n.mem?.length ? 'You again' : 'A traveller'}." The Warrior-Captain looks you over the way a smith looks over a blade. "Gazef Stronoff. What brings you to the castle bridge?"`)
    : g.S.flags['gazef.friend'] ? '"You rode with my men. I won\'t forget it."' : '"Warrior-Captain Gazef Stronoff, of the Kingdom. Have you seen knights in Imperial armour?"',
  climb: () => '"Climb, of Her Highness Princess Renner\'s guard." The young man in white armour bows exactly as deep as he was taught. "Can I help you?"',
  lakyus: (g) => g.S.teamUp?.team === 'bluerose' ? '"Ready when you are."' : g.S.flags['bluerose.raised'] ? '"Lakyus, of Blue Rose." She looks tired under the courtesy. "Forgive me. It has been a long week."' : '"Lakyus Alvein Dale Aindra, of Blue Rose." A noble\'s smile, a soldier\'s handshake. "What can I do for you?"',
  gagaran: (g) => g.S.flags['bluerose.saved'] ? '"There they are!" Gagaran claps you on the back hard enough to rattle your teeth. "The one who dragged me out of the fire. Drinks are on me. All of them. Forever."' : g.S.flags['bluerose.raised'] ? '"Died, you know. Jaldabaoth." Gagaran flexes an arm the size of your leg and scowls at it. "Lakyus brought me back. Lost half my edge doing it. I\'ll get it back."' : '"Hah! Look at this one." Gagaran looks you up and down. "Want an arm-wrestle? No? Shame."',
  tia: (g) => g.S.flags['bluerose.saved'] ? '"Hm." Tia looks at you, and not past you, for once. "You. The fire." A pause. "Still owe you."' : '"Hm." The ninja looks at you, then past you, then at you again. "Tia. That\'s the other one over there."',
  tina: () => '"Tina." The ninja does not stop turning a throwing knife over her knuckles. "Not Tia. People get that wrong."',
  evileye: (g) => g.S.flags['bluerose.raised'] || g.S.arcsDone?.capital_riot != null ? '"Have you seen Momon-sama?" The mask turns sharply toward you. "...No? Then what do you want?"' : 'The small masked figure regards you in silence. "Evileye," she says at last. "Blue Rose\'s caster. If you want Lakyus, she\'s there."',
  momon: () => '"Momon. Can I help you?" The black helm gives away nothing.',
  nabe: () => '"Do not speak to me, lowly mosquito."',
  brita: (g) => g.S.flags['brita.redpotion'] ? '"See this?" She holds up a potion as red as blood. "No alchemist in town has seen anything like it."' : '"What are you staring at? Buy your own drink."',
  lizzie: () => '"Buying or selling? I don\'t have all day."',
  ainzach: (g) => g.S.flags['erantel.sorcerer'] ? '"The Sorcerer King wants explorers, not exterminators. Times are changing."' : '"The guild needs capable people. Prove yourself on the board."',
  lupusregina: (g) => { const N = NZ.naz(g.S); return N.stance === 'servant' ? `"Ah, our ${NZ.rankName(g.S).toLowerCase()}!" Lupusregina waves as if you were old friends. "Here for orders? Or just to see my pretty face?"` : '"My favourite supplier! What have you brought me?" Her smile is very wide.'; },
  panasolei: () => '"Pheh... a visitor. Make it brief, I\'ve the whole city\'s accounts to look at."',
  igvarge: () => '"Mithril plate. Look at it closely. You\'ll never wear one."',
  zaryusu: (g) => g.S.flags['lizardmen.subjugated'] ? '"We live under the Great Cocytus now. It is... not what I feared."' : '"A warm-blood, this far into the marsh? Speak carefully."',
};

function about(g, n) {
  const ri = ROLE_INFO[n.role];
  const parts = [];
  if (n.bio) parts.push(n.bio);
  else parts.push(n.place ? `${n.name}, ${(titleOf(n) || ri?.title || 'resident').toLowerCase()} of ${g.placeLabel(n.place)}.` : `${n.name}, ${RACES[n.race]?.name.toLowerCase() || 'of no race anyone knows'}.`);
  if (n.plate) parts.push(`Wears a ${n.plate} adventurer's plate.`);
  parts.push(...ownFacts(g.S, n, ownOf(g, n), fmtDate)); // (what they are to you)
  const att = attitude(n);
  parts.push(`They seem ${att} towards you.`);
  const MR = g.monsterReaction(n);
  if (MR.why !== 'unseen') parts.push(`Towards monsters: ${MV.TEMPERS[MR.temper].toLowerCase()}.`);
  if (n.mem.length) parts.push(`They remember: ${n.mem.slice(-3).map((m) => m.text.toLowerCase()).join('; ')}.`);
  return parts.join(' ');
}

// ------------------------------------------------------------------ the main NPC conversation
// The story's people have more to say than a greeting (data/convos.js, game/convo.js): topics that open on what has
// happened and how they feel about you, several exchanges deep. back: where "Back" goes from the list of topics.
function talkOpt(g, n, opts, back) {
  if (!CV.hasTalk(g, n)) return;
  const fresh = CV.freshCount(g, n);
  opts.push({ label: `"Let's talk."${fresh ? ` (${fresh} new)` : ''}`, fn: () => CV.topicMenu(g, n, back) });
}
function npcRoot(g, n, ent) {
  if(n?.id==='rudeus' && n.alive)return greyratTalk(g,n,ent);
  if(n?.id==='rimuru' && n.alive) return tempestTalk(g,n,ent);
  if (n?.id === 'trap_trick' && n.alive && !n.guildNPC) return trickTalk(g, n, ent);
  if (n?.id === 'hellsing' && n.alive && !n.guildNPC) return hunterTalk(g, n, ent);
  if (n?.roamer && n.traveler && n.alive) return roamerTalk(g, n, ent);
  const S = g.S;
  if (!n || !n.alive) return { who: 'Nobody', text: 'There is no one here.', opts: [bye('Leave')] };
  if (n.mentor && OVERHAUL) return mentorRoot(g, n, ent); // someone who teaches a class (game/mentortalk.js)
  if (n.family) return childMenu(g, n, ent); // your own children know what you are
  // Seen for a monster (sim/monsterview.js): not everyone runs. The frightened panic, someone spoiling for a fight
  // squares up to you, and everyone else talks to you in their own way (npcMenu). A friend does neither.
  const MR = g.monsterReaction(n);
  if ((n.aff || 0) < 40 && MR.react === 'panic') return monsterPanic(g, n, ent);
  if ((n.aff || 0) < 40 && MR.react === 'fight') return monsterChallenge(g, { npc: n, ent, place: n.place });
  return npcMenu(g, n, ent, false);
}

// Someone who sees a monster and is afraid of it: they go white and cry out. Your standing makes them likelier to
// listen (sim/monsterview.js).
function monsterPanic(g, n, ent) {
  const S = g.S, p = chance(g, 0.15 + g.standing(n.place) / 300, 'cha', 'persuasion', n);
  return {
    who: n.name, sub: titleOf(n), text: `${n.name} sees what you are and goes white. "M-monster! Stay back! Someone help!"`,
    opts: [
      { label: `"I mean you no harm." (Persuade ${Math.round(p * 100)}%)`, fn: () => {
        CH.raiseSkill(pc(g), 'persuasion', 1);
        if (roll(p)) { remember(n, dayOf(S.t), 'Met a monster that spoke kindly', { fear: -10, aff: 5 }); (n.views ||= {}).kind = true; return { who: n.name, text: '"...You talk like a person." They are still shaking, but they do not run.', opts: [{ label: 'Continue', fn: () => npcMenu(g, n, ent, true) }] }; }
        if (ent) ent.flee = 6; remember(n, dayOf(S.t), 'A monster spoke to me', { fear: 25 }); g.addBounty(n.place, 0, 'Monster sighting'); g.alarm = { place: n.place, t: S.t };
        return null;
      } },
      { label: 'Leave them be', fn: () => { if (ent) ent.flee = 4; return null; } },
      attackOpt(g, n, ent),
    ],
  };
}
// The watch takes a wanted person's fine for its own town (S.bounty) from anyone who has the coin, monster or not:
// whether they are stopping you, squaring up to you, or just being talked to. Paying settles the crime; it does not
// make a monster welcome.
const WATCH = new Set(['guard', 'captain', 'undead_guard']);
function fineOpt(g, place, after) {
  const S = g.S, b = S.bounty?.[place] || 0;
  if (!(b > 0)) return null;
  return { label: `Pay your fine (${fmtCoins(b)})`, off: S.coin < b, fn: () => {
    if (S.coin < b) return null;
    S.coin -= b; S.bounty[place] = 0;
    g.journal(`Paid a fine of ${fmtCoins(b)} in ${g.placeLabel(place)}.`);
    return after(b);
  } };
}
// (co-op, game/coopwanted.js) on the wanted posters: any guard takes the fine, every town's bounty with it, and the
// posters come down.
function wantedOpt(g, after) {
  const W = g.coop?.wanted, w = W?.mine?.();
  if (!w) return null;
  return { label: `Pay the price on your head (${fmtCoins(w.fine)}): the wanted posters come down`, off: g.S.coin < w.fine, fn: () => { const paid = W.payFine(); return paid == null ? null : after(paid); } };
}
// Someone who would rather fight a monster than run from one squares up to you (sim/monsterview.js 'fight'): talk
// them down, show them your plate or a ruler's writ, pay a guard what you owe the town, fight them, or walk away.
// They started it: fighting back is no assault, though killing them is still murder.
function monsterChallenge(g, ctx) {
  const S = g.S, n = ctx.npc, ent = ctx.ent, place = ctx.place || n.place, day = dayOf(S.t);
  const st = g.standing(place), r = g.monsterReaction(n, st);
  const line = MV.lineFor(n, { ...r, react: 'fight' }, g.monsterCtx(n, st), day) || '"Monster."';
  const foes = npcFightEnemies(g, [n]), th = g.threat(foes);
  const fightOpt = { label: 'Fight', threat: th, fn: () => { startNPCFight(g, [n], place, null); return null; } };
  const leaveOpt = { label: 'Walk away', fn: () => { remember(n, day, 'A monster backed down from me', { aff: -3 }); g.endTalk(); return null; } };
  const stood = (text, aff) => { (n.views ||= {}).kind = true; remember(n, day, 'Squared up to a monster, and let it be', { aff, fear: -5 }); return { who: n.name, text, opts: [{ label: 'Continue', fn: () => npcMenu(g, n, ent, true) }] }; };
  const p = chance(g, 0.15 + st / 250, 'cha', 'persuasion', n);
  const ri = Math.max(0, SOC.rankIndex(S.rank || 'none')), pp = clamp(0.2 + ri * 0.08 + st / 200, 0.05, 0.95);
  const writ = g.writRealm(place);
  const opts = [
    { label: `"I'm no threat to you or anyone here." (Persuade ${Math.round(p * 100)}%)`, off: n.argued === day, fn: () => {
      n.argued = day; CH.raiseSkill(pc(g), 'persuasion', 1.5);
      if (roll(p)) return stood('They look at you for a long moment, then lower their guard. "...Fine. Words are cheap, monster, but you picked the right ones."', 3);
      remember(n, day, 'A monster tried to talk its way past me', { aff: -5 });
      return { who: n.name, sub: titleOf(n), text: '"Nice try." They do not move out of your way.', opts: [fightOpt, leaveOpt] };
    } },
  ];
  if (ri >= 1) opts.push({ label: `Show them your ${SOC.RANKS[ri].name.toLowerCase()} plate (${Math.round(pp * 100)}%)`, off: n.plateShown === day, fn: () => {
    n.plateShown = day;
    if (roll(pp)) return stood(`They look from the plate to your face and back. "...The guild answers for you, then." They step aside.`, 2);
    return { who: n.name, sub: titleOf(n), text: '"Plates can be stolen. Or bought."', opts: [fightOpt, leaveOpt] };
  } });
  if (writ) opts.push({ label: `Show them ${writ === 'empire' ? 'the Emperor\'s writ' : 'the King\'s writ'}`, fn: () => stood(`They read the seal twice. Then they step back. "Under ${writ === 'empire' ? 'the Emperor' : 'the Crown'}'s protection... Fine. Go on."`, 0) });
  const finePlace = WATCH.has(n.role) && [place, g.placeAt?.()].find((p) => p && S.bounty?.[p] > 0);
  const fine = finePlace && fineOpt(g, finePlace, (b) => { remember(n, day, 'A monster paid its fine to me', { aff: 2 }); return monsterChallenge(g, { ...ctx, paid: b, paidAt: finePlace }); });
  if (fine) opts.push(fine);
  opts.push(fightOpt, leaveOpt);
  const text = ctx.paid
    ? `${n.name} counts the coin and pockets it. "That settles what you owe ${g.placeLabel(ctx.paidAt || place)}. It doesn't make you welcome." They don't step aside.`
    : `${ctx.cried ? 'People are running and shouting for the guards. ' : ''}${n.name} steps into your path. ${line}`;
  return { who: n.name, sub: titleOf(n), text, opts };
}
// Someone drawn to monsters (sim/monsterview.js 'drawn') would come with you: for nothing if they like you, or for
// a day's wage. Ordinary people only: not a shopkeeper with a shop to mind, and not the story's people.
const DRAWN_JOIN = new Set(['adventurer', 'mercenary', 'thug', 'traveler', 'laborer', 'villager', 'farmer', 'beggar', 'barmaid']);
function drawnJoinOpt(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) }, wage = Math.max(3, (n.lvl || 1) * 3);
  return { label: `"Come with me." (${n.name} would follow a monster)`, fn: () => {
    if ((n.aff || 0) >= 10) { const err = g.recruit(n, 0); return { who: n.name, text: err || '"I hoped you\'d ask." They are already reaching for their things.', opts: [err ? back : bye('Let\'s go')] }; }
    return { who: n.name, text: `"With you? Gladly. I can't eat on gladly, though: ${fmtCoins(wage)} a day, and I'm yours." (They would come for nothing if they liked you more: ${n.aff || 0}/10)`, opts: [
      { label: `Hire them (${fmtCoins(wage)} a day)`, off: S.coin < wage, fn: () => {
        if (S.coin < wage) return { who: n.name, text: '"First day up front."', opts: [back] };
        const err = g.recruit(n, wage);
        if (err) return { who: n.name, text: err, opts: [back] };
        S.coin -= wage;
        return { who: n.name, text: '"Done. Where are we going?"', opts: [bye('Let\'s go')] };
      } },
      back,
    ] };
  } };
}

const memories = [
  [0,'Why look for little spells?', 'A book once taught me how to get rust off a buckle. I’ve used that spell more often than most of the ones I learned for battle.'],
  [5,'Who taught you to grow flowers?', 'Flamme. She could make a whole hillside bloom. When I asked how many kinds she knew, she told me to go outside and count.'],
  [12,'Have you always traveled alone?', 'No. I went north with Himmel, Heiter and Eisen. Ten years. I used to think that was such a short trip.'],
  [20,'What were your later companions like?', 'Fern always knew which inn had the best breakfast. Stark always knew which road had the fewest monsters. I miss having to choose.'],
  [32,'What would you do with another ten years?', 'I’d ask Himmel more questions. Small things, mostly. I didn’t realize how many answers would disappear with him.'],
  [45,'Why travel with someone again?', 'You stop for things you would have walked past. And later, when you’re alone, you remember to stop.'],
];
function scholarTalk(g,n,ent,back) {
  const S=g.S, c=n.traveler || S.companions.frieren, day=dayOf(S.t);
  const again={label:'Keep talking',fn:()=>scholarTalk(g,n,ent,back)};
  const reply=text=>({who:n.name,text,opts:[again,bye()]});
  const opts=memories.filter(([need])=>n.trust>=need).map(([,label,text])=>({label,fn:()=>{
    if(n.chatDay!==day) {
      n.chatDay=day;
      remember(n,day,label,{aff:4,trust:5});
    }
    return reply(text);
  }}));
  const books=[...new Set(S.inv.map(i=>i.id))].filter(k=>ITEMS[k]?.teaches);
  if(c && books.length) opts.push({label:'Offer a tome',fn:()=>({who:n.name,text:'May I see the first page?',opts:[
    ...books.map(id=>({label:ITEMS[id].name,fn:()=>{
      if(!CH.invCount(S.inv,id) || !study(c,id)) return reply('Keep it. I can’t learn anything new from this one.');
      CH.invRemove(S.inv,id,1);
      remember(n,day,'Shared '+ITEMS[id].name,{aff:10,trust:8});
      return reply('Oh. I haven’t seen this variation before. Thank you.');
    }})),again]})});
  if(n.bag.length) opts.push({label:'Trade for finds',fn:()=>({who:n.name,text:'My bag is getting rather heavy.',opts:[
    ...n.bag.map(({id})=>{
      const price=ITEMS[id].value || 1;
      return {label:ITEMS[id].name+' · '+fmtCoins(price),off:S.coin<price,fn:()=>{
        if(S.coin<price || !CH.invCount(n.bag,id)) return reply('Another time, then.');
        CH.invMove(n.bag,S.inv,id,1); S.coin-=price; n.gold+=price;
        return reply('Take good care of it.');
      }};
    }),again]})});
  if(n.trust>=10 && CH.tierOk(S.player,'flower_field') && !CH.knownAbilities(S.player).includes('flower_field'))
    opts.push({label:'Learn to grow flowers',fn:()=>{
      S.player.learned.push('flower_field');
      return reply('Start with just one petal. Now give it some company.\n\nLearned Flower Field.');
    }});
  if(!n.inParty && c) {
    if(n.trust>=10 && n.sparred!==day) opts.push({label:'Practice a duel',fn:()=>{
      n.sparred=day;g.endTalk();
      const foe=unitFromChar(structuredClone(c),'enemy',{uid:'frieren'});
      g.startBattle({enemies:[foe],title:'Sparring with Frieren',solo:true,canFlee:false,
        meta:{duel:true,spar:true,solo:true,lethal:false,yieldText:'The beam stops just short. “You looked at my staff again.”'},
        onEnd:()=>remember(n,day,'Practiced together',{trust:3,aff:2})});
      return null;
    }});
    // your guild or your lair, whichever you have (Game.guestJoin)
    if(!n.guildNPC && n.trust>=45 && S.player.karma>=-100) for(const w of [S.guild&&'guild',LR.holds(S)&&'lair'].filter(Boolean)) opts.push({label:'Join my '+w,fn:()=>{
      const err=g.guestJoin(n.id,w);
      if(err) return reply(err);
      return {who:n.name,text:w==='lair'?'Somewhere quiet to read. That will do.':'I’ll need a shelf. Perhaps two.',opts:[bye()]};
    }});
    opts.push({label:n.trust<32?'Travel together for three days · 15 trust':'Join my party · 32 trust',fn:()=>{
      if(n.trust<15 || n.aff<0 || S.player.karma < -100) return reply('I’d like to know a little more about you first.');
      const err=g.recruit(n);
      if(err) return reply(err);
      n.until=n.trust<32 ? S.t+3*DAY : 0;
      return {who:n.name,text:n.until?'Three days, then. Let’s see what we find.':'All right. We can take the longer road this time.',opts:[bye('Set out')]};
    }});
  }
  guestTeach(g,n,ent,opts,()=>scholarTalk(g,n,ent,back));
  if(back) opts.push(back);
  else {
    opts.push({label:'Any news?',fn:()=>news(g,n,ent)});
    opts.push(attackOpt(g,n,ent));
  }
  opts.push(bye());
  return {who:n.name,sub:withTrust(S,n,n.title),text:n.trust>=15?'I was wondering when I’d see you again.':'Do you know of any old books for sale around here?',opts};
}

// Trap Trick (sim/traptrick.js): a stage magician a long way from home, dry as a cracker and kinder than she lets on.
// What she says is this game's own. She gives her stage name; her own, Maron, she tells you once she trusts you.
const TRICK_TALK = [
  [0, 'Where are you from?', '"Somewhere with more umbrellas." She shuffles without looking. "I went down a trapdoor on a stage and came up in a field. There was a cow. It wasn\'t impressed either. I\'ve been doing the towns since."'],
  [0, 'Is that deck magic?', '"It\'s an ordinary deck." A card turns over on its own on top of the deck. She puts it back. "It\'s not an ordinary deck."'],
  [6, 'Why "Trap Trick"?', '"Somebody was putting hats on things at night. Statues. A bell. A proctor\'s lantern. That\'s what they called whoever it was." She straightens her own hat. "Nobody ever found out."'],
  [12, 'Who taught you?', '"Nobody taught me cards. Somebody taught me candles." A pause. "Then I taught somebody else candles. He was hopeless. Then he wasn\'t. I don\'t know which part I\'m prouder of."'],
  [18, 'Do you miss home?', '"There\'s a cat sitting on my pillow out of spite." She looks at the road. "I miss the spite."'],
  [25, 'What is the Wonder Garden?', '"A place where nothing is the size it should be. The flowers are taller than you and the teacups are bigger than that." She shrugs. "I go there when I need to be somewhere else for a moment." She shrugs again. "There\'s a door in the ground in an alley in Thistlewick. It opens for me, and for whoever\'s with me. Nobody else. It isn\'t personal."'],
  [30, 'What is your real name?', 'She looks at you for a long moment, and then at her cards.\n\n"Maron."\n\n"Don\'t put it on a poster."'],
  [40, 'Why travel with anyone?', '"A trick needs somebody watching." She fans the deck and closes it again. "Otherwise it\'s just a woman throwing cards at a fence."'],
  // her own game's (the owner's Trap Trick: its README and godot/scripts/ch1-3.gd): Reiner of the farm, the Mage Academy
  // at Thistlewick, the baton that became a staff. In this game Thistlewick is down a trail from the Roadside Waystation.
  [8, 'Who is Reiner?', '"A boy from the farm past the third milestone. The Academy took him without a spark in him, and his lantern went up last on the board, and dark." She cuts the deck. "Somebody had to teach him candles. He doesn\'t know who I am after school. Keep it that way."'],
  [14, 'Tell me about Thistlewick.', '"A market town with the Mage Academy on the hill over it. Owl House, Hare House, and a board of lanterns with every pupil on it in order, and a High Table at the top who think the order was their idea." A card turns over by itself. "And a Proctor with a lantern, out every night after whoever puts hats on things. It\'s three hours down the trail from the Roadside Waystation. Go and look, if you like."'],
  [20, 'What about the black staff?', '"Somebody crossing the roofs one night dropped a baton. Reiner picked it up, and it was a staff a little taller than he is, black as the inside of a hat." She doesn\'t look up. "Whoever dropped it hasn\'t asked for it back. It\'s where it should be. I have cards."'],
];
// what she does while she says it: her own moves from her own game (render/ttacts.js), on her model where she stands
const TRICK_DO = { 'Where are you from?': 'lookAround', 'Is that deck magic?': 'cardFan', 'Why "Trap Trick"?': 'hatFix', 'Who taught you?': 'heelRock',
  'Do you miss home?': 'lookAround', 'What is the Wonder Garden?': 'umbrellaTwirl', 'What is your real name?': 'hatBow', 'Why travel with anyone?': 'cardFan',
  'Who is Reiner?': 'snap', 'Tell me about Thistlewick.': 'point', 'What about the black staff?': 'enGarde' };
function ttDo(g, ent, name, o) {
  const e = ent || g.entities?.comp?.get('trap_trick') || g.entities?.npc?.get('trap_trick');
  if (e?.model) ttPlay(e.model, name, o);
}
// where she is, when it's her own country (game/ttland.js: the places down the trail)
const TRICK_HERE = {
  town: '"Thistlewick. The baker\'s is the one with the queue, and the fishmonger shouts at everybody; don\'t take it personally." She glances up at the rooftops. "If there\'s a hat on anything in the morning, I was with you all night."',
  farm: '"Reiner\'s farm. Mind the hens. They were here first, and they know it."',
  academy: '"The Academy." She straightens her hat. "Don\'t run on the stairs. The Proctor hears it from the roof."',
  garden: '"My garden. You came in with me, so you\'re allowed. Don\'t touch anything bigger than you are." She considers it. "That\'s everything."',
};
function trickTalk(g, n, ent, back, first = true) {
  const S = g.S, c = n.traveler || S.companions.trap_trick, day = dayOf(S.t);
  const again = { label: 'Keep talking', fn: () => trickTalk(g, n, ent, back, false) };
  const goodbye = { label: 'Goodbye', fn: () => { ttDo(g, ent, n.trust >= 30 ? 'hatBow' : n.trust >= 10 ? 'curtsy' : 'hatTip'); return null; } };
  const reply = (text, act) => { if (act) ttDo(g, ent, act); return { who: n.maron ? 'Trap Trick (Maron)' : n.name, text, opts: [again, goodbye] }; };
  const opts = TRICK_TALK.filter(([need]) => n.trust >= need).map(([need, label, text]) => ({ label: need === 30 && n.maron ? 'Maron' : label, fn: () => {
    if (need === 30 && !n.maron) { n.maron = true; remember(n, day, 'Told you her name', { aff: 6, trust: 4 }); }
    else if (n.chatDay !== day) { n.chatDay = day; remember(n, day, label, { aff: 3, trust: 5 }); }
    return reply(text, TRICK_DO[label]);
  } }));
  const home = g.city?.tt ? TRICK_HERE[g.tt?.name] : null;
  if (home) opts.unshift({ label: 'Where are we?', fn: () => reply(home, g.tt?.name === 'garden' ? 'tada' : 'point') });
  // a trick, once a day: played out where she stands, cards and all (game/tttricks.js)
  if (n.cardDay !== day && (ent || g.entities?.comp?.get('trap_trick'))) opts.push({ label: '"Show me a trick."', fn: () => {
    const kind = TT_TRICKS[new RNG(hashStr(`tttrick:${S.created}:${day}`)).int(0, TT_TRICKS.length - 1)];
    const start = (pickK) => {
      n.cardDay = day;
      remember(n, day, kind === 'cards' ? 'Picked a card' : 'Watched a trick', { aff: 2, trust: 3 });
      g.endTalk();
      ttTrick(g, ent || g.entities.comp.get('trap_trick'), kind, { pick: pickK, seed: hashStr(`ttcard:${S.created}:${day}`) },
        (text) => {
          // and the conversation goes on from there
          const e = ent || g.entities?.comp?.get('trap_trick');
          if (e && ent) { e.talking = true; g.talkingEnt = e; }
          if (text) g.ui.openDialogue?.(reply(text));
        });
      return null;
    };
    if (kind !== 'cards') return start(null);
    ttDo(g, ent, 'cardFan');
    return { who: n.name, text: 'She fans three cards face down. "Pick one. Don\'t show me."', opts: [{ label: 'The left one', fn: () => start(0) }, { label: 'The middle one', fn: () => start(1) }, { label: 'The right one', fn: () => start(2) }] };
  } });
  if (!n.inParty && c) {
    if (n.trust >= 10 && n.sparred !== day) opts.push({ label: 'Practice a duel', fn: () => {
      n.sparred = day; g.endTalk();
      const foe = unitFromChar(structuredClone(c), 'enemy', { uid: 'trap_trick' });
      g.startBattle({ enemies: [foe], title: 'Sparring with Trap Trick', solo: true, canFlee: false,
        meta: { duel: true, spar: true, solo: true, lethal: false, yieldText: 'A card stops a finger\'s width from your nose and falls into her hand. "Again sometime."' },
        onEnd: () => remember(n, day, 'Practiced together', { trust: 3, aff: 2 }) });
      return null;
    } });
    // your guild or your lair, whichever you have (Game.guestJoin)
    if (!n.guildNPC && n.trust >= 45 && S.player.karma >= -100) for (const w of [S.guild && 'guild', LR.holds(S) && 'lair'].filter(Boolean)) opts.push({ label: 'Join my ' + w, fn: () => {
      const err = g.guestJoin(n.id, w);
      if (err) return reply(err);
      ttDo(g, ent, 'curtsy');
      return { who: n.name, text: w === 'lair' ? '"Somewhere dark with a lot of doors. I\'ll fit in."' : '"Do I get a room with a mirror? I need a mirror."', opts: [bye()] };
    } });
    opts.push({ label: n.trust < 32 ? 'Travel together for three days · 15 trust' : 'Join my party · 32 trust', fn: () => {
      if (n.trust < 15 || n.aff < 0 || S.player.karma < -100) return reply('"I don\'t know you yet. Look up more often."', 'hatFix');
      const err = g.recruit(n);
      if (err) return reply(err);
      n.until = n.trust < 32 ? S.t + 3 * DAY : 0;
      ttDo(g, ent, n.until ? 'umbrellaTwirl' : 'peace');
      return { who: n.name, text: n.until ? '"Three days. I\'ll bring the umbrella."' : '"All right. Somebody has to watch your back, and you\'ve seen the front."', opts: [bye('Set out')] };
    } });
  }
  if (S.inv.some((s) => ITEMS[s.id] && ITEMS[s.id].type !== 'quest' && ITEMS[s.id].value > 0) && !n.inParty) opts.push({ label: 'Offer a gift', fn: () => giftMenu(g, n, ent) });
  if (back) opts.push(back);
  else {
    opts.push({ label: 'Any news?', fn: () => news(g, n, ent) });
    if (ent) opts.push(attackOpt(g, n, ent));
  }
  opts.push(goodbye);
  // her hello: a wave for a friend, her hat tipped for anyone else, the first time a curtsy
  if (first) ttDo(g, ent, !n.met ? 'curtsy' : n.trust >= 15 ? 'wave' : 'hatTip');
  n.met = true;
  const hello = home ? '"Home," she says, as if it were a card she hadn\'t meant to show. "Don\'t make anything of it."' : n.trust >= 15 ? '"You again." She almost smiles. "Good."' : '"Pick a card. Any card." A pause. "Not that one."';
  return { who: n.maron ? 'Trap Trick (Maron)' : n.name, sub: withTrust(S, n, `${n.title || 'Stage Magician'} · ${c ? CH.buildLabel(c) + ' · ' : ''}Lv ${c ? CH.totalLevel(c) : n.lvl}`), text: hello, opts };
}

function tempestTalk(g,n,ent) {
  const S=g.S,c=n.traveler||S.companions.rimuru,b=bond(S.player,n.lvl);
  const again={label:'Keep talking',fn:()=>tempestTalk(g,n,ent)};
  const reply=text=>({who:n.name,text,opts:[again,bye()]});
  if(!c) return {who:n.name,text:'I’m already traveling with someone.',opts:[bye()]};
  const day=dayOf(S.t),need=requiredTrust(n.lvl),trust=b.trust+(b.bonus||0);
  const opts=[],v=g.player.body.vel;
  const f=currentHunt(S);
  if(f && ent){
    const name=HUNT_FOES[f.mid].name;
    opts.push({label:'Watch Rimuru fight '+name,fn:()=>{
      if(currentHunt(S)?.seed!==f.seed) return reply('You just missed it.');
      const {x,y,z}=ent.body.pos;
      g.entities.clearHunt(ent);
      g.spectateBout(null,null,null,{units:huntUnits(f),flat:true,mid:{x,y,z},seed:f.seed,sun:f.sun,
        title:'Rimuru against '+name,nameA:n.name,nameB:name,note:'Independent hunt · Auto',
        from:'From the edge of the fight',onDone:()=>{}});
    }});
  }
  if(ent && !n.guildNPC && !trust && n.lvl<=5 && S.player.equip?.main && !ITEMS[S.player.equip.main]?.weapon?.unarmed){
    opts.push({label:'Draw your weapon (threaten)',fn:()=>({
      who:n.name,text:'Put that away! I don’t want to fight you.',opts:[
        {label:'Lower it and give him space',fn:()=>reply('Okay. Let’s start over.')},
        {label:'Keep advancing (fight)',fn:()=>{startNPCFight(g,[n],n.place,null);}}
      ]
    })});
  }
  if(ent && !n.guildNPC && !trust && n.lvl<=5 && b.calmDay!==day && S.player.race!=='slime' && Math.hypot(v?.x||0,v?.z||0)>4){
    return {who:n.name,text:'Stop! Back up a bit. I’ve been chased enough today.',opts:[
      ...opts,
      {label:'Step back and wait',fn:()=>{ b.calmDay=day; return reply('Thanks. I thought you were after me too.'); }},
      {label:'Corner him (fight)',fn:()=>{startNPCFight(g,[n],n.place,null);}},bye()]};
  }
  if(b.chat!==day) opts.push({label:S.player.race==='slime'?'Greet a fellow slime':'Ask about his travels',fn:()=>{
    b.chat=day; b.trust+=S.player.race==='slime'?15:8;
    bond(S.player,n.lvl);
    return reply(n.lvl<5?'I tried to follow a wolf by smell. Turns out I was following its dinner.':'I used to think building a town meant putting up walls. Then everyone wanted a different dinner.');
  }});
  const food=S.inv.find(i=>i.n && ITEMS[i.id]?.use?.food && !ITEMS[i.id].worldItem);
  if(food && b.meal!==day) opts.push({label:'Share '+ITEMS[food.id].name,fn:()=>{
    if(!CH.invCount(S.inv,food.id)) return null;
    CH.invRemove(S.inv,food.id,1);
    b.meal=day;b.trust+=12;bond(S.player,n.lvl);
    return reply('You saved some for me? I’ll remember that.');
  }});
  opts.push({label:'Ask about absorption',fn:()=>reply(c.predation.samples+' successful analyses. Evolution at levels 50, 75 and 100 takes 12, 30 and 60 analyses. '+(c.learned.map(a=>ABILITIES[a]?.name).join(', ')||'I’m still learning.'))});
  if(n.lvl>=5 && !n.inParty) opts.push({label:'Switch form',fn:()=>{
    appearance(n,c,c.preset==='rimuru');return null;
  }});
  if(!n.inParty){
    opts.push({label:'Travel together · '+trust+'/'+need+' trust',fn:()=>{
      if(trust<need) return reply('Let’s share a few more meals before we set off.');
      const err=g.recruit(n);
      return err?reply(err):{who:n.name,text:'I’ll take the first watch. I don’t sleep much.',opts:[bye('Set out')]};
    }});
    if(!n.guildNPC && trust>=need){
      if(S.coopMember?.kind==='lair') opts.push({label:'Ask your lair leader to recruit Rimuru',fn:()=>{
        n.sponsor=g.coop.meKey;g.coop.syncNow();
        return {who:n.name,text:g.coop.guild.propose(n.id),opts:[bye()]};
      }});
      else for(const w of [S.guild&&'guild',LR.holds(S)&&'lair'].filter(Boolean)) opts.push({label:'Join my '+w,fn:()=>{
        const err=g.guestJoin(n.id,w);
        return err?reply(err):{who:n.name,text:'A place of our own? I can work with that.',opts:[bye()]};
      }});
    }
    if(ent && !n.guildNPC) opts.push(attackOpt(g,n,ent));
  }
  opts.push(bye());
  return {who:n.name,sub:CH.buildLabel(c)+' · Lv '+n.lvl+' · Trust '+trust,text:b.bonus && n.lvl>20?'I still remember you from when I was little.':n.lvl<=5?'You’re not here to hunt slimes, are you?':'Good to see you. What have you found out here?',opts};
}

// Someone of the story who served you and was let go (sim/roamers.js): on the road now, with all they learned with you,
// and willing to come back unless you parted badly (a gift mends that). What they say is this game's own.
const ROAD_HELLO = {
  gojo: ['"There you are! I was going to take the long way. You look like you know where the trouble is."', '"You still owe me an apology. I\'m not cross. I\'m just going to mention it every time."'],
  sukuna: ['"You again. You have the nerve to approach me. Show me something worth cutting."', '"I remember you. Choose your next words carefully."'],
  hamsuke: ['"Ah! It is you! I have been guarding the forest\'s edge all on my own, de gozaru."', '"Hmph. You sent me away, de gozaru. I have not forgotten."'],
  brain: ['"Still alive, then. So am I. The road\'s been good practice."', '"You\'ve a nerve, coming up to me after that."'],
  clementine: ['"Oh, look who it is~ Miss me?"', '"You. I\'m still deciding what to do about you."'],
  zenberu: ['"Ha! You! Come to fight me again?"', '"You threw me out. A warrior remembers that."'],
  gondo: ['"Oh, it\'s you. Still no luck with the runes, if you were wondering."', '"I\'ve nothing to say to you."'],
};
// Two of them come from a long way off and have never served you: what they say the first time you speak, and when they
// agree to come along (the others above have been yours before).
const FIRST_HELLO = {
  gojo: 'A very tall man with a black band over his eyes is looking at a signpost, or at any rate has his face turned to it.\n\n"Hi!" he says, before you have opened your mouth. "Satoru Gojo. I teach. I seem to have got a bit lost, which is new. Is there anywhere round here that does sweets? And after that, is there anything really dangerous?"',
  sukuna: 'The people here have left a good deal of room around this one. There are black lines on his face, and he watches you come the whole way without moving.\n\n"Brave," he says, "or stupid. I am Ryomen Sukuna. You will not have heard of me. It\'s the only thing about this place that I like."',
};
// (seen coming out of the cut in the air, cine/scenes/sorcerers.js: they have asked you something already)
const ARRIVED = {
  gojo: '"So. Not my world, then." He takes it very well. He turns right round, once, with his hands in his pockets, and takes in the sky, and the road, and you.\n\n"Satoru Gojo. I teach. I\'d been having quite an important fight, but it\'ll keep; he isn\'t going anywhere without me." He leans down. "Is there anywhere round here that does sweets? And after that, is there anything really dangerous?"',
  sukuna: 'He has been standing with his back to you, looking at the empty air where the cut was.\n\n"I do not make mistakes," says Sukuna. "I cut further than I meant to. That is a different thing." Then he turns round, and looks you over as if you were on a plate. "I am Ryomen Sukuna. You will not have heard of me. It\'s the only thing about this place that I like."',
};
// (... and the other one is somebody's own character here, sim/asguest.js: said to that one, and said to anybody else)
const FOUND_YOU = {
  gojo: '"You," says Gojo, and points. "Me. Same world. What are the odds?" He thinks about it. "Actually, I followed you. So, pretty good."\n\nHe sits down on nothing in particular, and stays there. "Go on, then. Say something nasty. I\'ve had nobody to argue with for days."',
  sukuna: '"You are still talking," says Sukuna.\n\nYou have not said anything yet.\n\n"I can hear that you are about to." He folds his arms. "Well? You have my attention. It does not last."',
};
const LOOKS_FOR = {
  gojo: '"So. Not my world, then." He takes it very well. "Satoru Gojo. I teach. I\'m looking for somebody: marks on his face, terrible manners, King of something. He came through first." He leans down. "If you\'ve met him and you\'re still alive, well done. Is there anywhere round here that does sweets?"',
  sukuna: '"There is a man with a cloth over his eyes in this world," says Sukuna. "He believes that he has got away from me." He looks you over as if you were on a plate. "I am Ryomen Sukuna. You will not have heard of me. He will have, and you may tell him that I am in no hurry."',
};
const JOIN_YOU = {
  gojo: '"You and me," says Gojo. "On the same side. Oh, my students are never going to believe this. I\'M never going to believe this." He falls in next to you. "I\'m watching you, by the way. All six of them are."',
  sukuna: '"I shall walk beside you," says Sukuna. "Not behind. The day that you become dull I shall take your head off, and that will be the end of it." He seems almost cheerful. "Well? Walk."',
};
// With the other one on your team already, and trusting you enough to come all the same (sim/jujutsu.js rivalErr)
const JOIN_BOTH = {
  gojo: '"You\'ve got HIM. On purpose." He thinks about it, for about as long as it takes to say so. "All right. For you. But I\'m walking on the other side of the road, and if he starts, I\'m finishing."',
  sukuna: '"He will be there," says Sukuna. "Every morning. Talking." He shuts all of his eyes, one pair after the other. "Very well. For you, and for nobody else. Do not ask me to be civil."',
};
const JOIN_SAY = {
  gojo: '"A field trip! Yes. Absolutely. You lead, I\'ll be at the back, being tall."',
  sukuna: '"I shall come along, and see what comes at you. Do not mistake it for service."',
};
function roamerTalk(g, n, ent) {
  const S = g.S, c = n.traveler, sore = (n.aff || 0) < 0, opts = [], foe = !!JOIN_YOU[n.id] && S.player.guest === otherOf(n.id);
  const back = { label: 'Back', fn: () => roamerTalk(g, n, ent) };
  talkOpt(g, n, opts, back);
  if (!sore) {
    opts.push({ label: 'Travel with me', fn: () => {
      const pair = JOIN_BOTH[n.id] && serves(S, otherOf(n.id)), err = g.recruit(n);
      return { who: n.name, text: err || (pair ? JOIN_BOTH[n.id] : foe ? JOIN_YOU[n.id] : JOIN_SAY[n.id]) || '"Lead on, then."', opts: [err ? back : bye('Set out')] };
    } });
    // your guild or your lair, whichever you have (Game.guestJoin)
    for (const w of [S.guild && 'guild', LR.holds(S) && 'lair'].filter(Boolean)) opts.push({ label: `${JOIN_SAY[n.id] ? 'Join' : 'Come back to'} my ${w}`, fn: () => {
      const err = g.guestJoin(n.id, w);
      return { who: n.name, text: err || (JOIN_SAY[n.id] ? `"${n.id === 'gojo' ? `A ${w} of your own? I\'ll take the room with the best light.` : `Your ${w}. I\'ll look at it. If it\'s dull, I shall leave, through whichever wall is nearest.`}"` : `"Back to the ${w}, then. I know the way."`), opts: [err ? back : bye()] };
    } });
  }
  if (S.inv.some((s) => ITEMS[s.id] && ITEMS[s.id].type !== 'quest' && ITEMS[s.id].value > 0)) opts.push({ label: 'Offer a gift', fn: () => giftMenu(g, n, ent) });
  opts.push({ label: 'Any news?', fn: () => news(g, n, ent) });
  if (ent) opts.push(attackOpt(g, n, ent));
  opts.push(bye());
  const T = (n.talk ||= {}), first = FIRST_HELLO[n.id] && !T.hailed && !sore; if (FIRST_HELLO[n.id]) T.hailed = true;
  const hello = ROAD_HELLO[n.id] || ['"Good to see you. The road\'s treated me well enough."', '"We parted on bad terms, you and I."'];
  return { who: n.name, sub: withTrust(S, n, `${CH.buildLabel(c)} · Lv ${CH.totalLevel(c)} · on the road`), text: sore ? `${hello[1]}\n\n(${n.name} thinks too little of you to come ${JOIN_SAY[n.id] ? 'with you' : 'back'}. A gift might help.)` : first ? (foe ? FOUND_YOU : seeking(S, n.id) ? LOOKS_FOR : S.player.metSorcerers ? ARRIVED : FIRST_HELLO)[n.id] : hello[0], opts };
}

// What a guest who teaches adds to a conversation of their own: their class, and someone's message for them.
function guestTeach(g, n, ent, opts, again) {
  if (!OVERHAUL) return;
  const back = { label: 'Back', fn: again }, sent = MT.sentOpt(g, n, back);
  opts.unshift(...(sent ? [sent] : []), ...(teaches(n) || []).map((id) => ({ label: 'About what you could teach me…', fn: () => MT.mentorTalk(g, n, ent, { id, back }) })));
}
function mentorRoot(g, n, ent) { return MT.mentorTalk(g, n, ent, { attack: attackOpt(g, n, ent), foe: () => npcEnemy(n, g.S.t, g.S) }); }
function npcMenu(g, n, ent, text) { return mindful(g, n, ent, npcMenu0(g, n, ent, text)); }
function npcMenu0(g, n, ent, calmed) {
  if (n.mentor && OVERHAUL && n.alive) return mentorRoot(g, n, ent);
  if(n.id==='rudeus')return greyratTalk(g,n,ent);
  if(n.id==='rimuru') return tempestTalk(g,n,ent);
  if (n.id==='frieren') return scholarTalk(g,n,ent);
  if (n.id === 'trap_trick' && !n.guildNPC) return trickTalk(g, n, ent);
  if (n.id === 'hellsing' && !n.guildNPC) return hunterTalk(g, n, ent);
  if (n.roamer && n.traveler) return roamerTalk(g, n, ent);
  if (n.family) return childMenu(g, n, ent);
  if (g.S.teamUp?.ids.includes(n.id)) return teamRoadMenu(g, n, ent); // working a job with you (sim/teamup.js)
  if (CM.isHired(g.S, n.id)) return hiredMenu(g, n, ent); // fighting beside you on a commission (sim/commission.js)
  const S = g.S;
  const opts = [];
  // seen for a monster: what they say to it, the first time each day (sim/monsterview.js); then their usual greeting
  const MR = g.monsterReaction(n), day = dayOf(S.t);
  const mline = MR.why !== 'unseen' && n.monsterDay !== day ? MV.lineFor(n, MR, g.monsterCtx(n), day) : null;
  if (mline) n.monsterDay = day;
  const node = { who: n.name, sub: withTrust(S, n, titleOf(n) + (n.plate ? ` · ${n.plate} plate` : '')), text: calmed ? `${n.name} watches you warily.` : mline || greeting(g, n), opts };
  const own = ownOf(g, n); // (one of yours: they know whose land it is, or who made them)
  if (own) node.sub = withTrust(S, n, ownTitle(S, n, own, titleOf(n)));
  n.met = true;
  opts.push({ label: 'Tell me about yourself.', fn: () => ({ who: n.name, sub: node.sub, text: about(g, n), opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }) });
  talkOpt(g, n, opts, { label: 'Back', fn: () => npcMenu(g, n, ent) });
  if (TALK.willChat(n, g.S)) opts.push({ label: 'How are things?', fn: () => smallTalk(g, n, ent) });
  // someone of the story who teaches a class, and who else might (sim/mentors.js, game/mentortalk.js)
  if (OVERHAUL) {
    const back = { label: 'Back', fn: () => npcMenu(g, n, ent) }, sent = MT.sentOpt(g, n, back), ask = MT.askOpt(g, n, back);
    if (sent) opts.push(sent);
    if (ask) opts.push(ask);
    for (const id of teaches(n) || []) opts.push({ label: 'About what you could teach me…', fn: () => MT.mentorTalk(g, n, ent, { id, back }) });
    if (!g.S.player.guest && (TALK.willChat(n, g.S) || n.role === 'receptionist' || n.id === 'ainzach')) opts.push({ label: 'Who could teach me something?', fn: () => MT.askTeachers(g, n, back) });
  }
  if (n.id === 'hellsing') opts.push({ label: 'About the hunting…', fn: () => hunterTalk(g, n, ent, { label: 'Back', fn: () => npcMenu(g, n, ent) }) });
  opts.push({ label: 'Heard any news?', fn: () => (n.city ? cityNews(g, n, ent) : news(g, n, ent)) });
  // a guard takes what you owe their town, without waiting to arrest you for it
  const finePlace = WATCH.has(n.role) && [n.place, g.placeAt?.()].find((p) => p && S.bounty?.[p] > 0);
  if (finePlace) opts.push(fineOpt(g, finePlace, () => ({ who: n.name, sub: titleOf(n), text: '"Paid in full. Keep your nose clean."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] })));
  const wanted = WATCH.has(n.role) && wantedOpt(g, () => ({ who: n.name, sub: titleOf(n), text: '"Paid in full. I\'ll have the posters pulled down. Keep your nose clean."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }));
  if (wanted) opts.push(wanted);
  // the neighbours, by name (sim/gossip.js), and what to ask after them
  if (TALK.willChat(n, g.S)) {
    opts.push({ label: 'Any gossip?', fn: () => gossipTalk(g, n, ent) });
    opts.push({ label: 'Who are the people round here?', fn: () => peopleMenu(g, n, ent) });
    if (SEE.strangers(S).length) opts.push({ label: 'I\'m looking for a traveller.', fn: () => strangersMenu(g, n, ent) }); // (sim/sightings.js)
  }
  // someone who has it in for you: talk it out, pay, or frighten them
  if (['hostile', 'hateful'].includes(attitude(n)) && n.mem?.length) opts.push({ label: 'Can we clear the air?', fn: () => clearAir(g, n, ent) });
  // someone who has never met a person like you
  if (!own && g.acceptance() !== 'accepted' && !n.views?.kind && !['terrified', 'hateful'].includes(attitude(n)) && TALK.willChat(n, g.S)) opts.push({ label: 'What do folk here make of people like me?', fn: () => kindTalk(g, n, ent) });
  if (n.rival && S.teams[n.rival]?.alive) opts.push({ label: n.leader ? 'About this rivalry of ours…' : 'About your team', fn: () => rivalTalk(g, n, ent) });
  if (n.city) opts.push({ label: 'Where can I find…?', fn: () => directions(g, n, ent) });
  // Quests: turn-ins first
  for (const q of S.quests) {
    if (q.state !== 'active') continue;
    if (q.kind === 'deliver' && q.target.npc === n.id && CH.invCount(S.inv, q.target.item) >= (q.target.n || 1)) opts.push({ label: `Deliver: ${ITEMS[q.target.item].name} (${q.title})`, fn: () => { g.completeQuest(q); remember(n, dayOf(S.t), 'Delivered something to me', { aff: 6 }); return { who: n.name, text: '"Ah, thank you. I\'ve been waiting for this."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }; } });
    if (q.kind === 'collect' && q.target.npc === n.id && !q.progress) opts.push({ label: `"You owe ${S.npcs[q.giver]?.name || 'someone'} ${q.target.coin} copper."`, fn: () => collectDebt(g, n, ent, q) });
    if (q.giver === n.id && !q.mentor && Q.questReady(q, g.questCtx())) opts.push({ label: `Report: ${q.title}`, fn: () => {
      if (q.kind === 'collect') { if (S.coin < q.target.coin) return { who: n.name, text: `"Where's my ${q.target.coin} copper? You haven't spent it, have you?"`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }; S.coin -= q.target.coin; }
      g.completeQuest(q);
      return { who: n.name, text: '"Well done. Here, as promised."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
    } });
  }
  // Personal requests offered by this person
  for (const [pid, P] of Object.entries(Q.PERSONAL)) {
    if (P.giver !== n.id || S.questsDone.includes(pid) || S.quests.some((q) => q.pid === pid)) continue;
    if (P.when && !P.when(S)) continue;
    if (attitude(n) === 'hostile' || attitude(n) === 'hateful') continue;
    opts.push({ label: 'Do you need help with anything?', fn: () => ({ who: n.name, text: `"${P.desc}" (Reward: ${fmtCoins(P.reward.coin || 0)}${P.reward.items ? ' and goods' : ''})`, opts: [
      { label: 'Accept', fn: () => { const q = { ...P, id: 'pq_' + pid, pid, state: 'active', progress: 0, posted: S.t, place: n.place }; g.acceptQuest(q); remember(n, dayOf(S.t), `Agreed to help: ${P.title}`, { aff: 3 }); return { who: n.name, text: '"Thank you. Truly."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }; } },
      { label: 'Refuse', fn: () => { remember(n, dayOf(S.t), 'Refused to help me', { aff: -3 }); return npcMenu(g, n, ent); } },
    ] }) });
    break;
  }
  // Trade: in a foreign city you walk, each keeper's goods are their venue's (rpg/travel.js CITY_SHOPS)
  if (n.city && n.venue && VENUE_LABEL[n.venue]) {
    const h = hourOf(S.t), open = n.venue === 'market' ? h >= 7 && h <= 18.5 : n.venue === 'arena' ? h >= 8 && h < 18 : true; // the arenas fight from eight till six
    const label = n.venue === 'home' ? `I need passage back to ${n.city === 'capital' ? 'E-Rantel' : 'the Kingdom'}.` : n.venue === 'court' ? `I would like an audience with ${n.city === 'capital' ? 'His Majesty' : 'His Majesty the Emperor'}.` : VENUE_LABEL[n.venue];
    if (attitude(n) === 'hateful') opts.push({ label: `${label} (they refuse to deal with you)`, off: true, fn: () => null });
    else opts.push({ label, off: !open, fn: () => { g.ui.openAbroad(n.venue, n); return null; } });
    // whoever keeps the coach yard (at Feo Jera, the gate) has some of the land's own horses to sell (rpg/horses.js STABLES)
    if (n.venue === 'home' && g.cityStable()?.stock.length && attitude(n) !== 'hateful') opts.push({ label: S.horse ? `About horses, and ${S.horse.name}` : 'Have you horses for sale?', fn: () => { g.ui.openStable({ n, at: g.city.region }); return null; } });
  }
  const shopId = n.city ? null : n.shop || (n.role === 'merchant' ? (n.stallShop || 'food') : null);
  if (shopId && SOC.SHOPS[shopId]) {
    const open = !(n.role === 'merchant' && (hourOf(S.t) < 7 || hourOf(S.t) > 18.5));
    if (attitude(n) === 'hateful') opts.push({ label: 'Trade (they refuse to deal with you)', off: true, fn: () => null });
    else opts.push({ label: `Trade (${SOC.SHOPS[shopId].name})`, off: !open, fn: () => { g.ui.openShop(n, shopId); return null; } });
  }
  // Smiths melt spare gear down into ingots and rework it into a better metal (rpg/smithing.js), at their forge
  if (n.role === 'smith') {
    if (attitude(n) === 'hateful') opts.push({ label: 'Melt down, rework or temper gear (they refuse to deal with you)', off: true, fn: () => null });
    else opts.push({ label: 'Can you melt down, rework or temper some gear?', fn: () => {
      if (!g.smithAtForge(n)) {
        const b = workOf(n).split(':')[0];
        const hrs = b ? hoursAt(n, null, g.S.flags) : ''; // at work, not upstairs at home
        return { who: n.name, text: `"Not now. The forge is banked and I'm off my feet."${hrs ? `\n\n${n.sex === 'f' ? 'She' : 'He'} works the forge ${hrs}.` : ''}`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      }
      g.ui.openSmithy({ n });
      return null;
    } });
  }
  // Tailors (rpg/tailor.js): clothes made to measure from what you bring, and a fitting for you and your people
  if (TL.isTailor(n.id)) {
    if (attitude(n) === 'hateful') opts.push({ label: 'Clothes made to measure (they refuse to deal with you)', off: true, fn: () => null });
    else opts.push({ label: 'I\'d like some clothes made, or a fitting.', fn: () => {
      if (!g.tailorOpen(n)) {
        const hrs = n.stall != null ? 'from seven in the morning to half past six in the evening' : hoursAt(n, n.home, g.S.flags);
        return { who: n.name, text: `"Not now. The needles are put away."${hrs ? `\n\n${n.sex === 'f' ? 'She' : 'He'} sews ${hrs}.` : ''}`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      }
      g.ui.openWardrobe(n);
      return null;
    } });
  }
  // The barber's chair (rpg/barber.js)
  if (BB.isBarber(n.id)) {
    if (attitude(n) === 'hateful') opts.push({ label: 'A haircut or a shave (they refuse to deal with you)', off: true, fn: () => null });
    else opts.push({ label: 'A haircut, a shave, or my ears ringed.', fn: () => {
      if (!g.barberOpen(n)) return { who: n.name, text: `"Not now. The razors are put away."\n\n${n.sex === 'f' ? 'She' : 'He'} keeps the chair from seven in the morning to half past six in the evening.`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      g.ui.openBarber(n);
      return null;
    } });
  }
  // The stablemaster: horses (rpg/horses.js) and the coach (rpg/coach.js)
  if (n.role === 'stablemaster') {
    const h = S.horse;
    if (attitude(n) === 'hateful') opts.push({ label: 'Horses (they refuse to deal with you)', off: true, fn: () => null });
    else opts.push({ label: h ? `About horses, and ${h.name}` : 'I\'d like to buy a horse.', fn: () => {
      if (!g.servingAt(n, n.home)) { // she lives over the stable: up and about there, she serves you
        const hrs = hoursAt(n, n.home, g.S.flags);
        return { who: n.name, text: `"The stable's shut for the night. The horses are bedded down and so should I be."${hrs ? `\n\n${n.sex === 'f' ? 'She' : 'He'} keeps the stable open ${hrs}.` : ''}`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      }
      g.ui.openStable({ n });
      return null;
    } });
    opts.push({ label: 'When does the coach leave?', fn: () => { g.ui.openCoach({ stop: 'erantel', n }); return null; } });
  }
  // The master of an arena at home (rpg/arena.js; abroad they keep the 'arena' venue): the card, the gauntlet, the
  // tournament, wagers and the quartermaster's prizes
  if (n.arena) {
    opts.push({ label: 'What\'s on the card today?', fn: () => {
      const h = hourOf(S.t);
      if (h < 8 || h >= 18) return { who: n.name, text: '"The ring\'s shut. Bouts from eight in the morning till six, and the card goes up at dawn. Come back then."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      g.ui.openArena(n.arena, n);
      return null;
    } });
  }
  // Innkeeper: rooms
  const innB =n.role === 'innkeeper' && n.home && INN_PRICE[n.home] != null ? n.home : null;
  if (innB) {
    const price = Math.round(INN_PRICE[innB] * g.priceMods(n));
    const has = S.room && S.t < S.room.until && S.room.building === innB;
    opts.push({ label: has ? 'About my room...' : `Rent a room for the night (${fmtCoins(price)})`, fn: () => {
      if (has) return { who: n.name, text: `"Your room's paid until ${fmtDate(S.room.until)} morning. Room ${S.room.room + 1}, up the back."`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      if (S.coin < price) return { who: n.name, text: '"No coin, no room."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      if (MV.refuses(g.monsterReaction(n).react)) return { who: n.name, text: '"Not to your kind. Out."', opts: [bye('Leave')] };
      S.coin -= price;
      const rooms = g.world.plan.buildings[innB]?.rooms || [];
      const ri = rooms.length ? hashStr(String(dayOf(S.t))) % rooms.length : null;
      const nextMorning = (dayOf(S.t) + (hourOf(S.t) < 6 ? 0 : 1)) * DAY + 10 * HOUR;
      S.room = { building: innB, room: ri, until: nextMorning };
      g.journal(`Rented a room at ${n.name}'s inn until tomorrow morning.`);
      return { who: n.name, text: `"Room ${ri != null ? ri + 1 : ''} at the back. Bed's yours till ten tomorrow. The chest by the bed locks."`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
    } });
  }
  // Guild reception
  if (n.role === 'receptionist' || n.id === 'ainzach') guildOptions(g, n, ent, opts);
  // City hall: property
  if (n.id === 'panasolei' || (n.role === 'clerk' && n.place === 'erantel') || n.id === 'carne_chief') propertyOptions(g, n, ent, opts);
  // Titles, trade licences, shop premises, the army
  careerOptions(g, n, ent, opts);
  nazOptions(g, n, ent, opts);
  storyOptions(g, n, ent, opts);
  // the people of your land (rpg/tenants.js)
  if (n.role === 'tenant' && n.place === 'estate') landOptions(g, n, ent, opts);
  // Recruitment
  if ((n.recruit || n.guildNPC) && !n.inParty) opts.push(recruitOpt(g, n, ent));
  else if (MR.react === 'drawn' && !n.inParty && DRAWN_JOIN.has(n.role) && !n.shop && !n.unique && !n.canon && !n.family && !n.lairNPC && !n.city && !n.rival) opts.push(drawnJoinOpt(g, n, ent));
  // Gift
  if (S.inv.some((s) => ['food', 'consumable', 'material'].includes(ITEMS[s.id]?.type) || ITEMS[s.id]?.use?.food || TL.isClothing(s.id))) opts.push({ label: 'Offer a gift', fn: () => giftMenu(g, n, ent) });
  // Courtship, love and marriage
  opts.push(...romanceOpts(g, n, ent, 'npc'));
  // Persuade / intimidate for a discount on future trades
  if (shopId && !n.discount) opts.push({ label: `Haggle for a better price (Persuade ${Math.round(chance(g, 0.2, 'cha', 'persuasion', n) * 100)}%)`, fn: () => {
    CH.raiseSkill(pc(g), 'persuasion', 1.5);
    if (n.haggled === dayOf(S.t)) return { who: n.name, text: '"We\'ve been over this today already."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
    n.haggled = dayOf(S.t);
    if (roll(chance(g, 0.2, 'cha', 'persuasion', n))) { n.discount = 0.08; remember(n, dayOf(S.t), 'Talked me into a discount', { aff: 2 }); return { who: n.name, text: '"...Fine. For you, a little off. Don\'t tell anyone."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }; }
    remember(n, dayOf(S.t), 'Tried to haggle me down', { aff: -2 });
    return { who: n.name, text: '"Prices are prices."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
  } });
  // Pickpocket
  if (n.role !== 'hero' && !own) opts.push({ label: `Pick their pocket (${Math.round(pickChance(g, n, false) * 100)}%)`, fn: () => pickpocket(g, n, ent, false) });
  if (n.id !== 'zenberu') opts.push(attackOpt(g, n, ent)); // (his is the bout above, which he likes you better for; a teacher's challenge would cost trust)
  opts.push(bye());
  return node;
}

// ------------------------------------------------------------------ the people of a foreign city (sim/cityfolk.js)
const VENUE_LABEL = {
  market: 'Trade', academy: 'Browse the Academy\'s books and scrolls', armoury: 'Trade (the Imperial Armoury)', arena: 'About the arena…', home: 'I need passage home.',
  smith: 'Trade (weapons and armour)', books: 'Browse the Magic Guild\'s books and scrolls', apothecary: 'Trade (potions and herbs)', chapel: 'Ask the priests for healing',
  court: 'I would like a hearing at court.', blackmarket: 'I hear you sell what the law forbids.',
  relics: 'Browse the sacristy (holy water, scrolls and books)', temple: 'Ask the priests for healing and a blessing',
  arcana: 'Trade (potions, rings and books of magic)', tunnels: 'I hear the Council pays for every quagoa band driven back.', council: 'The Council wants news from the Kingdom? I may have some.',
  front: 'I want to fight. Where are the war bands?', quartermaster: 'Trade (the stores)', order: 'Trade (the Order\'s stores)',
};
function cityNews(g, n, ent) {
  const S = g.S, rng = new RNG(hashStr(n.id) + dayOf(S.t) * 7);
  const said = TR.rumoursAt(n.city, S.t, () => rng.float(0, 1));
  const t = said.length ? said[0] : 'Nothing worth repeating.';
  if (said.length) g.journal(`Heard in ${g.placeLabel(n.city)} from ${n.name}: ${t}`);
  const tail = n.city === 'capital' ? 'In the capital, news of the borderlands comes with the post coach from E-Rantel, a week late.' : 'News from the Kingdom comes late here, with the coaches.';
  return { who: n.name, text: `"${t}"\n\n${tail}${MT.slip(g, n)}`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
}
// The way to the city's landmarks from where you stand (meta.<city>.landmarks in world/arwintar.js, world/reestize.js).
function directions(g, n, ent) {
  const L = g.world.plan.meta[n.city]?.landmarks || [];
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  return { who: n.name, text: '"Where are you trying to get to?"', opts: [...L.map((l) => ({ label: cap(l.name), fn: () => ({ who: n.name, text: `"${cap(l.name)}? ${wayTo(g, l)}"`, opts: [{ label: 'And somewhere else?', fn: () => directions(g, n, ent) }, back] }) })), back] };
}
function wayTo(g, l) {
  const p = g.player.body.pos, dx = l.x - p.x, dz = l.z - p.z, d = Math.hypot(dx, dz);
  if (d < 14) return 'You are standing in front of it.';
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const k = Math.round((((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4))) % 8; // north is -z
  return `About ${Math.max(20, Math.round(d / 10) * 10)} paces ${dirs[k]} of here.`;
}

function news(g, n, ent) {
  const S = g.S;
  const place = n.place in S.markets ? n.place : 'erantel';
  const known = SOC.rumorsKnownAt(S, place, S.t).filter((r) => !n.toldRumors?.includes(r.id));
  const rng = new RNG(hashStr(n.id) + dayOf(S.t));
  const out = [];
  if (known.length) {
    const r = known[known.length - 1 - rng.int(0, Math.min(2, known.length - 1))];
    (n.toldRumors ||= []).push(r.id);
    S.heard[r.id] = S.t;
    for (const c of S.chronicle) if (c.id === r.id || (!c.heard && c.place === r.origin && Math.abs(c.t - r.t) < 2 * HOUR)) c.heard = true;
    g.journal(`Heard from ${n.name}: ${r.text}`);
    out.push(`"${SOC.rumorFlavor(r, rng)}"`);
  } else {
    const idle = [
      'Nothing much. Same as ever.', 'Bread\'s gone up again. Everything has.', 'The guards say the roads aren\'t safe at night.',
      'They say the Empire marches on the Katze Plains every autumn. Every year, like the harvest.', 'Adventurers come and go. Most go.',
    ];
    out.push(`"${rng.pick(idle)}"`);
  }
  // Teams that took jobs from the board recently (only at E-Rantel)
  if (place === 'erantel' && S.takenLog.length && rng.chance(0.4)) { const tk = S.takenLog[S.takenLog.length - 1]; out.push(`"${tk.team} took the '${tk.title}' job off the board."`); }
  return { who: n.name, text: out.join('\n\n') + MT.slip(g, n), opts: [{ label: 'Anything else?', fn: () => news(g, n, ent) }, { label: 'Back', fn: () => npcMenu(g, n, ent) }] };
}

// ------------------------------------------------------------------ gossip, and asking after people (sim/gossip.js)
function gossipTalk(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const known = GS.acquaintances(S.npcs, g.world.plan, n);
  const f = GS.nextGossip(S, g.world.plan, n, dayOf(S.t), known);
  if (!f) return { who: n.name, text: known.length ? '"That\'s all I know, and more than I should have said. Ask me tomorrow."' : '"I keep to myself. I couldn\'t tell you a thing about anyone."', opts: [back] };
  const m = S.npcs[f.id];
  return { who: n.name, text: `"${f.text}"`, opts: [...askAfter(g, n, ent, m, () => gossipTalk(g, n, ent), true), { label: 'Anything else?', fn: () => gossipTalk(g, n, ent) }, back] };
}
function peopleMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const known = GS.acquaintances(S.npcs, g.world.plan, n);
  if (!known.length) return { who: n.name, text: '"I keep to myself."', opts: [back] };
  const kind = (r) => (r.kind === 'family' ? `my ${r.word}` : r.kind === 'housemate' ? (r.word === 'lodger' ? 'a lodger' : 'lives here') : r.kind === 'workmate' ? 'works with me' : r.kind === 'neighbour' ? 'a neighbour' : 'everyone knows them');
  return { who: n.name, text: '"Who did you want to know about?"', opts: [
    ...known.map(({ m, rel }) => ({ label: `${m.name} (${kind(rel)}${m.alive ? '' : ', dead'})`, fn: () => personAbout(g, n, ent, m, rel) })),
    back,
  ] };
}
// The travellers the whole country talks about (sim/sightings.js): where each was last seen, and a mark on your map.
function strangersMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  return { who: n.name, text: '"Plenty of odd ones on the roads this year. Which of them?"', opts: [
    ...SEE.strangers(S).map((id) => ({ label: `${S.npcs[id].name}${SEE.LOOKS[id] ? ` (${SEE.LOOKS[id]})` : ''}`, fn: () => strangerSeen(g, n, ent, id) })), back] };
}
function strangerSeen(g, n, ent, id) {
  const S = g.S, opts = [{ label: 'Ask about someone else', fn: () => strangersMenu(g, n, ent) }, { label: 'Back', fn: () => npcMenu(g, n, ent) }];
  const seen = S.npcs[id] && SEE.lastSeen(S, id, (key) => g.coop?.nameOf?.(key) || null);
  if (!seen) return { who: n.name, text: '"Never heard of them."', opts };
  const here = seen.x != null && !g.city && !g.tomb, way = seen.x == null ? '' : here ? ` ${wayTo(g, seen).replace('in front of it', 'right by the spot')}` : ' That\'s back in the borderlands, a long way from here.';
  const marked = SEE.markSpot(S, id, seen);
  return { who: n.name, text: `"${S.npcs[id].name}? ${seen.text}${way}"${marked ? '\n\n(The spot is on your map for a day. Travellers move on, so ask again if it goes cold.)' : ''}`, opts };
}
function personAbout(g, n, ent, m, rel) {
  const back = { label: 'Ask about someone else', fn: () => peopleMenu(g, n, ent) };
  const facts = GS.facts(g.S, g.world.plan, n, [{ m, rel }]).filter((f) => !f.key.endsWith(':habit'));
  const R = GS.refer(m, rel);
  const head = !m.alive ? '' : `"${R.charAt(0).toUpperCase() + R.slice(1)}? ${m.sex === 'f' ? 'She' : 'He'} ${GS.habit(m, m.place === 'erantel' || m.city ? 'town' : 'village')}."`;
  const more = facts.slice(0, 2).map((f) => `"${f.text}"`);
  return { who: n.name, text: [head, ...more].filter(Boolean).join('\n\n') || `"${m.name}? I don't know much."`, opts: [...askAfter(g, n, ent, m, () => personAbout(g, n, ent, m, rel), false), back, { label: 'Back', fn: () => npcMenu(g, n, ent) }] };
}
// The questions you can ask after someone they named: where they are now, and what they are like.
function askAfter(g, n, ent, m, again, like) {
  if (!m || !m.alive || m.away || m.id === 'player') return [];
  const S = g.S, first = m.name.split(' ')[0], out = [];
  out.push({ label: `Where would I find ${first}?`, fn: () => {
    if (m.inParty) return { who: n.name, text: `"${first}? With you, last I saw."`, opts: [{ label: 'Back', fn: again }] };
    const h = hourOf(S.t), day = dayOf(S.t), s = scheduleFor(m, h, day);
    let way = '';
    const e = g.entities.npc.get(m.id), at = e ? { x: e.body.pos.x, z: e.body.pos.z } : s.anchor && m.place === n.place && resolveAnchor(g.world.plan, m, s.anchor, day);
    if (at && (m.city || null) === (g.city?.region || null)) { const P = g.player.body.pos, d = Math.hypot(at.x - P.x, at.z - P.z); way = d < 8 ? ' Right there, look.' : ` ${wayTo(g, at)}`; }
    return { who: n.name, text: `"${GS.whereabouts(m, h, day, (p) => g.placeLabel(p))}${way}"`, opts: [{ label: 'Back', fn: again }] };
  } });
  if (like) out.push({ label: `What's ${first} like?`, fn: () => {
    const rel = GS.relation(n, m, g.world.plan);
    return personAbout(g, n, ent, m, rel);
  } });
  return out;
}

// ------------------------------------------------------------------ changing someone's mind
// Someone who has it in for you, over something you did: say sorry, pay, explain, or frighten them quiet. Each ends
// differently, and is remembered; once every three days.
function clearAir(g, n, ent) {
  const S = g.S, day = dayOf(S.t), back = { label: 'Never mind', fn: () => npcMenu(g, n, ent) }, P = n.sex === 'f' ? 'She' : 'He';
  if (n.airDay != null && day - n.airDay < 3) return { who: n.name, text: '"We\'ve had this out already. Leave it be a few days."', opts: [back] };
  const last = n.mem[n.mem.length - 1].text, blood = n.mem.some((x) => /^You killed|murder/i.test(x.text));
  const pSorry = chance(g, 0.3, 'cha', 'persuasion', n), pExplain = chance(g, 0.22, 'int', 'persuasion', n);
  const me = pc(g), pThreat = clamp(0.25 + (CH.totalLevel(me) - (n.lvl || 1)) * 0.04 + (CH.effAttrs(me).str - 10) * 0.03, 0.05, 0.9);
  const fee = Math.max(50, Math.round(-n.aff * 6));
  const done = (text) => ({ who: n.name, sub: `${titleOf(n)} · ${attitude(n)}`, text, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] });
  const start = () => { n.airDay = day; CH.raiseSkill(me, 'persuasion', 1); };
  return { who: n.name, text: `"Clear the air? '${last}.' That's what I remember." ${P} waits.`, opts: [
    { label: `"I'm sorry. I was wrong." (${Math.round(pSorry * 100)}%)`, fn: () => {
      start();
      if (!roll(pSorry)) { remember(n, day, 'Said sorry; I did not believe it', { aff: -3 }); return done(`"Words are cheap." ${P} turns away.`); }
      remember(n, day, 'Said sorry, and meant it', { aff: blood ? 8 : 20, trust: 6 });
      return done(blood ? `"It doesn't bring anyone back." A long silence. "But I heard you."` : `"...All right. I heard you. We'll leave it there."`);
    } },
    { label: `"Let me make it right." (${fmtCoins(fee)})`, off: S.coin < fee, fn: () => {
      start();
      if (blood) { remember(n, day, 'Offered me money for a life', { aff: -8 }); return done('"You think coin pays for that? Get out of my sight."'); }
      S.coin -= fee; remember(n, day, 'Paid me back for it', { aff: 22, trust: 3 });
      return done(`${P} weighs the purse, and nods once. "That's fair. More than fair."`);
    } },
    { label: `"You've got it wrong. Let me explain." (${Math.round(pExplain * 100)}%)`, fn: () => {
      start();
      if (!roll(pExplain)) { remember(n, day, 'Made excuses', { aff: -4, trust: -2 }); return done('"I know what I saw."'); }
      remember(n, day, 'Explained what really happened', { aff: 12, trust: 10 });
      return done(`${P} listens, frowning, and then not frowning. "I didn't know that. Maybe I was hasty."`);
    } },
    { label: `"Keep out of my way, or else." (Intimidate ${Math.round(pThreat * 100)}%)`, fn: () => {
      start();
      if (!roll(pThreat)) { remember(n, day, 'Threatened me; I laughed', { aff: -10 }); return done(`${P} laughs in your face. "Is that meant to scare me?"`); }
      remember(n, day, 'Threatened me', { aff: -5, fear: 35 });
      return done(`The colour goes out of ${P === 'She' ? 'her' : 'his'} face. "I... I won't cross you." ${P} won't meet your eyes now.`);
    } },
    back,
  ] };
}
// What someone makes of people like you (a demi-human or heteromorph where you are not welcome), and arguing it.
function kindTalk(g, n, ent) {
  const S = g.S, day = dayOf(S.t), back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const race = RACES[S.player.race]?.name.toLowerCase() || 'stranger', shown = g.exposed() > 0.4;
  const hostile = g.acceptance() === 'hostile';
  const MR = g.monsterReaction(n, undefined, true), SO = g.standingOf();
  const temperView = { kind: '"Honestly? I think people treat them worse than they deserve. I\'ve seen a lizardman beaten in the street for less than nothing."', drawn: '"I don\'t mind them. Some of them are more honest than anyone in this town."', indifferent: '"Monster, man, I don\'t care much. Pay what you owe and don\'t start trouble."' }[MR.temper];
  const view = temperView || (hostile ? (shown ? `"Honestly? Monsters. Begging your pardon. You're the first ${race} I've seen that talks."` : `"Monsters, the lot of them. Why? You've not seen one, have you?"`) : `"They're not welcome much. People remember what they did, or what they think they did."`);
  // what you are known for here (sim/monsterview.js): what makes people fear a monster less, and opens doors
  const known = SO.parts.filter(([, v]) => v).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ');
  const note = `\n\n(Your standing here: ${SO.score} of 100${known ? `: ${known}` : ''}. Standing and karma make people less afraid of a monster, and someone far above your level is not afraid of you at all. A monster is received by the King at 50 and by the Emperor at 35, can be ennobled at 60, is ordained by the temple at 50, and the armies take one at 40 (the Kingdom) or 25 (the Empire).)`;
  const p = chance(g, (hostile ? 0.18 : 0.3) + SO.score / 400, 'cha', 'persuasion', n);
  return { who: n.name, text: view + note, opts: [
    { label: `"We're people, the same as you." (Persuade ${Math.round(p * 100)}%)`, off: n.argued === day, fn: () => {
      n.argued = day; CH.raiseSkill(pc(g), 'persuasion', 1.5);
      if (!roll(p)) { remember(n, day, 'Argued with me about monsters', { aff: -2, ...(shown ? { fear: 4 } : {}) }); return { who: n.name, text: '"Easy for you to say." The argument goes nowhere.', opts: [back] }; }
      (n.views ||= {}).kind = true;
      remember(n, day, shown ? 'Showed me a monster can be decent' : 'Talked me round about monsters', { aff: 4, trust: 4 });
      return { who: n.name, text: shown ? '"...Maybe. You, anyway. I won\'t go screaming at the sight of you, if that\'s what you\'re asking."' : '"Hm. I suppose I\'ve never actually met one. Maybe I\'d keep my head, if I did."', opts: [back] };
    } },
    { label: 'Let it go', fn: () => npcMenu(g, n, ent) },
  ] };
}

function guildOptions(g, n, ent, opts) {
  const S = g.S;
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (S.rank === 'none') {
    opts.push({ label: 'I want to register as an adventurer.', fn: () => {
      // The guild registers anyone who can hold a plate, of any race (this game's choice): what the one behind the
      // counter thinks of it is another matter (sim/monsterview.js)
      const r = g.monsterReaction(n), she = n.sex === 'f' ? 'She' : 'He', her = n.sex === 'f' ? 'Her' : 'His';
      S.rank = 'copper'; S.rankPts = 0;
      g.journal('Registered with the Adventurers\' Guild of E-Rantel as a copper-plate adventurer.', true);
      g.factionRep('guild', 5);
      const shun = r.why === 'unseen' ? '' : r.react === 'kind' ? ` ${she} gives you a small, real smile as ${she.toLowerCase()} writes your name down.` : r.react === 'calm' || r.react === 'drawn' ? '' : g.acceptance() === 'hostile' ? ` ${her} pen shakes, but ${she.toLowerCase()} writes your name down. "The guild registers anyone who can do the work. Those are the rules."` : ` ${she} looks at you for a long moment before ${she.toLowerCase()} writes your name down.`;
      return { who: n.name, text: `"Name... ${S.player.name}. Copper plate." She slides a copper plate across the counter.${shun} "Copper adventurers take copper jobs. Work from the board. Raise your rank by completing requests. Don\'t die."`, opts: [back] };
    } });
    return;
  }
  const ready = S.quests.filter((q) => q.giver === 'guild' && Q.questReady(q, g.questCtx()));
  for (const q of ready) opts.push({ label: `Report: ${q.title}`, fn: () => {
    // a bound felon who has been waiting for their chance takes it at the guild's door (game.js felonBreaksFree)
    if (q.bounty?.escape) { q.bounty.escape.at = Math.min(q.bounty.escape.at, S.t); return { who: n.name, text: `"Bring ${q.bounty.name} up to the counter, then." You turn to fetch them, and the rope is hanging loose.`, opts: [{ label: 'Go for them', fn: () => null }] }; }
    g.completeQuest(q); return { who: n.name, text: '"Request completed. Here is your reward, and the points are recorded."', opts: [back] };
  } });
  opts.push({ label: 'Show me the request board.', fn: () => { g.ui.openBoard(); return null; } });
  const i = SOC.rankIndex(S.rank), next = SOC.RANKS[i + 1];
  if (next) opts.push({ label: `Ask about promotion to ${next.name}`, fn: () => {
    const lv = CH.totalLevel(S.player);
    if (S.rankPts < next.pts || lv < next.lvl) return { who: n.name, text: `"For ${next.name} we need to see ${next.pts} merit points (you have ${S.rankPts}) and proven strength of about level ${next.lvl} (we judge you at ${lv})."`, opts: [back] };
    if (next.exam) {
      if (S.quests.some((q) => q.pid === next.exam)) return { who: n.name, text: '"Your examination is still open. Complete it and report back."', opts: [back] };
      const E = Q.EXAMS[next.exam];
      return { who: n.name, text: `"You qualify for the ${next.name} examination. ${E.desc}"`, opts: [{ label: 'Accept the exam', fn: () => { g.acceptQuest({ ...E, id: 'exam_' + next.id, pid: next.exam, state: 'active', progress: 0, posted: S.t }); return { who: n.name, text: '"Good luck."', opts: [back] }; } }, back] };
    }
    g.promote(true);
    return { who: n.name, text: `"Congratulations. Here is your ${next.name.toLowerCase()} plate."`, opts: [back] };
  } });
}

function propertyOptions(g, n, ent, opts) {
  const S = g.S;
  if (n.id !== 'carne_chief') opts.push({ label: 'Is there land to be had beyond the borderlands?', fn: () => landMenu(g, n, ent) });
  const list = Object.entries(PROPERTIES).filter(([, p]) => (n.id === 'carne_chief' ? p.place === 'carne' : p.place === 'erantel') && (!p.when || p.when(S)));
  if (!list.length) return;
  opts.push({ label: 'Is there any property for sale?', fn: () => ({
    who: n.name,
    text: S.house ? `"You already own ${PROPERTIES[S.house]?.name || 'a house'}. One is enough for anyone."` : '"There is, for the right price."',
    opts: [
      ...(S.house ? [] : list.map(([bid, p]) => {
        const by = g.premisesOwner('house.' + bid); // (a co-op world: another player bought it)
        if (by) return { label: `${p.name}: sold to ${by}`, off: true, fn: () => null };
        const price = Math.round(p.price * Math.max(1, MV.priceFactor(g.monsterReaction(n).react, g.acceptance()))); // the city's price: the wary ask more, nobody less
        return { label: `Buy: ${p.name} — ${fmtCoins(price)}`, off: S.coin < price, fn: () => {
          if (MV.refuses(g.monsterReaction(n).react)) return { who: n.name, text: '"I will not sell to... to whatever you are."', opts: [bye('Leave')] };
          if (S.coin < price) return { who: n.name, text: '"You don\'t have the money."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
          if (g.premisesOwner('house.' + bid)) return { who: n.name, text: '"I am sorry: it has just been sold."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
          S.coin -= price; S.house = bid;
          g.journal(`You bought property: ${p.name}. The beds and chests inside are yours.`, true);
          return { who: n.name, text: '"Here is the deed and the key. It\'s yours."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
        } };
      })),
      { label: 'Back', fn: () => npcMenu(g, n, ent) },
    ],
  }) });
}

// Charters for land of your own (rpg/estate.js): three tracts beyond the borderlands, one to a person.
function landMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (S.estate) return { who: n.name, text: `"You hold a charter already: ${EST.SITES[S.estate.site].name.replace(/^./, (c) => c.toLowerCase())}. The city grants one to a person."`, opts: [back] };
  const mark = Math.max(1, MV.priceFactor(g.monsterReaction(n).react, g.acceptance()));
  // a feared or shunned monster needs a good name before the office will seal land to it (rpg/estate.js charterBars)
  const bars = g.charterBars();
  const barred = bars.length ? `\n\n"For... for one of your kind, the office asks more before it seals land: ${bars.join('; ')}. Come back when the city will vouch for you."\n\n` + bars.map((b) => '✕ ' + b.replace(/^./, (c) => c.toUpperCase())).join('\n') : '';
  return {
    who: n.name,
    text: `"There is. The city sells charters for tracts beyond the borderlands where nobody has built yet: the land is yours to build up as you please, and whatever you raise on it is yours. Three are open."${barred}\n\n${EST.SITE_ORDER.map((k) => `${EST.SITES[k].name}: ${EST.SITES[k].desc}`).join('\n\n')}`,
    opts: [
      ...EST.SITE_ORDER.map((k) => {
        const P = EST.SITES[k], price = Math.round(P.price * mark);
        return { label: `Buy the charter: ${P.short} — ${fmtCoins(price)}`, off: S.coin < price || bars.length > 0, fn: () => {
          if (MV.refuses(g.monsterReaction(n).react)) return { who: n.name, text: '"I will not sell to... to whatever you are."', opts: [bye('Leave')] };
          const err = g.buyLand(k, price);
          if (err) return { who: n.name, text: `"${err}"`, opts: [back] };
          return { who: n.name, text: '"Here is the charter, sealed. The road out to it is marked on the back. Build what you like: it is yours."\n\n(Open the Land tab of the menu to travel there and to build.)', opts: [back] };
        } };
      }),
      back,
    ],
  };
}

// ------------------------------------------------------------------ careers: titles, trade, soldiering
const probs = (q) => (q.problems?.length ? '\n\n' + q.problems.map((p) => '✕ ' + p).join('\n') : '');
function careerOptions(g, n, ent, opts) {
  const S = g.S, B = CAR.biz(S);
  if (n.id === 'panasolei') {
    const realm = CAR.realmNow(S);
    if (CAR.nextTitle(S) || S.petition) opts.push({ label: realm === 'kingdom' ? 'I wish to petition the Crown for a title.' : 'I wish to serve the Sorcerer King as one of his nobles.', fn: () => titleMenu(g, n, ent) });
    if (!B.licence) opts.push({ label: 'I want a licence to trade.', fn: () => licenceMenu(g, n, ent) });
    else opts.push({ label: 'Where in the city could I open a shop?', fn: () => premisesMenu(g, n, ent, ['er_stall', 'er_shop']) });
  }
  // ordination (rpg/careers.js): what the Priest class asks for. Father Anselm in E-Rantel, the chapel priest in the capital.
  if ((n.id === 'priest_er' || n.id === 'cap_priest') && (CH.levelsAs(pc(g), 'cleric') > 0 || S.flags.temple_ordained)) opts.push({ label: S.flags.temple_ordained ? 'About my vows...' : OVERHAUL ? 'How does a cleric become a priest of the Four?' : 'I want to be ordained a priest of the Four.', fn: () => ordainMenu(g, n, ent) });
  if (n.id === 'carne_chief' && B.licence) opts.push({ label: 'Could I sell goods from a corner of your store?', fn: () => premisesMenu(g, n, ent, ['carne_corner']) });
  if (n.id === 'way_keeper') {
    if (B.licence) opts.push({ label: 'Could I keep a stall in your yard?', fn: () => premisesMenu(g, n, ent, ['way_stall']) });
    if (S.arcsDone?.ultimatum && dayOf(S.t) <= 163) opts.push({ label: S.service?.army === 'empire' ? 'I need to speak to the Imperial officer.' : 'I hear there is an Imperial officer upstairs, hiring.', fn: () => armyMenu(g, n, ent, 'empire') });
  }
  if (n.id === 'guard_captain' && (!S.flags['erantel.sorcerer'] || S.service?.army === 'kingdom')) opts.push({ label: S.service?.army === 'kingdom' ? 'Reporting for duty, Captain.' : 'I want to join the Royal Army.', fn: () => armyMenu(g, n, ent, 'kingdom') });
}
// ------------------------------------------------------------------ Nazarick: its servants, its suppliers and its enemies
function nazOptions(g, n, ent, opts) {
  const S = g.S, N = NZ.naz(S);
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (n.id === 'lupusregina') {
    if (N.stance === 'servant') {
      const q = NZ.activeOrder(S, 'servant');
      if (!q) opts.push({ label: 'Do you have orders for me?', fn: () => nazOrderMenu(g, n, ent) });
      else opts.push({ label: `About my orders: ${q.title}`, fn: () => ({ who: n.name, text: `"${q.desc}"\n\nDue by ${fmtDate(q.deadline)}. (If it is late: ${DU.failCost(S, q)}.)${q.kind === 'sound' ? ` People talked with there: ${q.progress}/${q.target.n}${q.target.met?.length ? ` (${q.target.met.map((id) => S.npcs[id]?.name || id).join(', ')})` : ''}.` : q.kind === 'kill' ? ` Done: ${q.progress}/${q.target.n}.` : ''}`, opts: [back] }) });
      opts.push({ label: 'How does the Tomb see me?', fn: () => ({ who: n.name, text: `"You're a ${NZ.rankName(S)}." She counts on her fingers. "Favour ${Math.round(N.favor)}${N.rank < NZ.RANKS.length - 1 ? `; ${NZ.RANKS[N.rank + 1].favor} to be ${NZ.RANKS[N.rank + 1].name}` : ''}. Failed orders: ${N.failed} of the three you're allowed."\n\n${NZ.RANKS.map((R, i) => `${i <= N.rank ? '✓' : '·'} ${R.name}: ${R.perk}`).join('\n')}`, opts: [back] }) });
      opts.push({ label: 'I want to leave the Tomb\'s service.', fn: () => ({ who: n.name, text: N.rank <= 1 ? '"Leave? Sure, you don\'t know anything that matters." She shrugs. "Go on, then."' : '"Leave?" Her smile does not move at all. "You know where the Tomb is. You know my face. You know what we want in E-Rantel. Nobody who knows that much just leaves."', opts: [
        { label: N.rank <= 1 ? 'Leave the Tomb\'s service' : 'Leave anyway (you will be hunted)', fn: () => { const r = NZ.leaveService(S); g.journal(r === 'left' ? 'You are no longer a servant of the Great Tomb of Nazarick.' : 'You walked away from the Great Tomb of Nazarick. It will not let that go.', true); return null; } },
        back] }) });
    }
    opts.push(...MIS.options(g, { id: 'lupusregina', name: n.name, n }, { ent, back: () => npcMenu(g, n, ent) }));
    if (NZ.folkKnown(S).length) opts.push({ label: 'Tell me about the Tomb\'s people.', fn: () => folkMenu(g, n, ent) });
    if (N.stance === 'servant') opts.push({ label: 'Could the Tomb do me a favour?', fn: () => favourMenu(g, n, ent) });
    if (NZ.friendly(S)) opts.push({ label: 'Tell me about the Supreme Beings.', fn: () => supremeTalk(g, n, ent) });
    if (NZ.friendly(S)) opts.push({ label: 'What are the Guardians doing today?', fn: () => guardiansToday(g, n, ent) });
    if (N.stance === 'servant' || NZ.ringBearer(S)) opts.push({ label: 'Could I see inside the Tomb?', fn: () => guestAsk(g, n, ent) });
    if (NZ.canTrade(S)) opts.push({ label: 'Let\'s trade.', fn: () => { g.ui.openNazTrade(n); return null; } });
    if (N.stance === 'trader') opts.push({ label: 'I want to serve the Tomb, not just sell to it.', fn: () => { N.stance = 'servant'; N.favor += 5; NZ.rankUp(S); g.journal('You offered your service to the Great Tomb of Nazarick, and Lupusregina accepted it on its behalf.', true); return { who: n.name, text: '"Ooh, ambitious! I\'ll tell the master." She leans close. "Don\'t disappoint him. I\'d hate to have to visit you."', opts: [back] }; } });
  }
  if (n.id === 'priest_er' && N.informer) opts.push({ label: 'About the tomb...', fn: () => ({ who: n.name, text: '"Don\'t." Father Anselm will not look at you. "Two of our friends in the Holy City stopped answering letters. A third was found in the river. Someone talked." His voice is very quiet. "I don\'t blame you. I warned you what was in that place. But I have nothing more for you. Go with the gods, and go somewhere else."', opts: [back] }) });
  if (n.id === 'priest_er' && NZ.canResist(S) && N.stance !== 'dismissed') {
    if (N.stance !== 'enemy') opts.push({ label: 'Have you heard of the white tomb in the grassland?', fn: () => ({ who: n.name, text: `Father Anselm looks at you for a long moment, then draws you aside.\n\n"There are people in the Holy City who want to know what that place is. What lives in it. They pay for anything true, and they protect those who help them, as far as anyone can." He lowers his voice. "But understand: whatever is in that tomb is not of this world. If it notices you working against it, I cannot save you."${N.stance === 'servant' ? '\n\n(You serve the Tomb. Turning on it now is betrayal, and it will hunt you.)' : N.stance === 'trader' ? '\n\n(You trade with the Tomb. It will notice you stop.)' : ''}`, opts: [
      { label: 'I\'ll help.', fn: () => { const r = NZ.joinResistance(S); g.factionRep('theocracy', 5); g.factionRep('temple', 3); g.journal(r === 'betrayed' ? 'You turned on the Great Tomb of Nazarick and joined those who work against it. It will come for you.' : 'You agreed to work against the Great Tomb of Nazarick for Father Anselm and the Holy City.', true); return nazJobMenu(g, n, ent); } },
      { label: 'Forget I asked.', fn: () => npcMenu(g, n, ent) }] }) });
    else if (!NZ.activeOrder(S, 'enemy')) opts.push({ label: 'Is there work against the tomb?', fn: () => nazJobMenu(g, n, ent) });
    else { const q = NZ.activeOrder(S, 'enemy'); opts.push({ label: `About the work: ${q.title}`, fn: () => ({ who: n.name, text: `"${q.desc}"\n\nDue by ${fmtDate(q.deadline)}.${q.kind === 'scout' ? ` Night hours watched: ${q.progress}/${q.target.n}.` : ''}\n\n"The tomb is ${N.heat >= 60 ? 'hunting you. Leave the region for a while; go abroad if you can.' : N.heat >= 35 ? 'watching you. Be careful.' : 'not looking your way, as far as we can tell.'}"`, opts: [back] }) }); }
  }
  if (n.id === 'panasolei' && S.flags['erantel.sorcerer'] && NZ.audienceOwed(S) && !N.summonAt) opts.push({ label: 'I want to offer my services to the Sorcerer King himself.', fn: () => { NZ.scheduleSummons(S, S.t, 1); return { who: n.name, text: '"Pheh... do you." He writes something down without looking at you. "I will pass it on. If His Majesty is interested, you will not need to go looking for him. Believe me."', opts: [back] }; } });
}
// Asking to be let into the Tomb as a guest (rpg/nazarick.js guestWhy): a Gate to the Ninth Floor (game/ninth.js).
function guestAsk(g, n, ent) {
  const S = g.S, why = NZ.guestWhy(S, S.t), back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (why) return { who: n.name, text: `"Inside? You?" She laughs. "Not today." She counts it off on her fingers.\n\n(${why})`, opts: [back] };
  const ring = NZ.ringBearer(S);
  return { who: n.name, text: ring
    ? 'She sees the ring on your hand, and for once she does not smile. She curtseys, properly. "Of course. Right away." The air beside her folds into a perfect black oval.'
    : '"Well, look at you, all grown up and trusted." She grins. "The Ninth Floor, then. That\'s where the household lives. Be polite, don\'t touch the doors, and don\'t go up. Lord Sebas will know if you do. He always knows." The air beside her folds into a perfect black oval.',
  opts: [
    { label: 'Step through the Gate', fn: () => { NZ.guestVisit(S, S.t); g.enterTomb('guest'); return null; } },
    back] };
}
// The Supreme Beings, as the Tomb's people speak of them (data/guild_members.js). As in the story, only Ainz is in
// this world: the others are remembered and talked about, and appear nowhere else in the game.
function supremeTalk(g, n, ent, page = 0) {
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) }, per = 7, list = MEMBERS.slice(page * per, page * per + per);
  const text = page ? '"Who else?" She is enjoying this.' : `"The Supreme Beings. Forty-one of them made this place, and everyone in it." For once Lupusregina is not smiling. "Then one by one they stopped coming, until only Lord Ainz was left. He is the only one who stayed. He keeps their rooms ready and their banners up, and he doesn't talk about it." She brightens, a little too quickly. "We talk about them, though. Ask me about any of them."\n\n(${MEMBERS.length} of the ${GUILD_SIZE} are named here: those this game could confirm. Nobody in the game has seen any of them but Ainz.)`;
  return { who: n.name, text, opts: [
    ...list.map((m) => ({ label: m.name, fn: () => ({ who: n.name, sub: m.title, text: `"${m.name}." She takes a moment, as if to get it right.\n\n${m.desc}`, opts: [{ label: 'Ask about another', fn: () => supremeTalk(g, n, ent, page) }, back] }) })),
    ...((page + 1) * per < MEMBERS.length ? [{ label: 'Others…', fn: () => supremeTalk(g, n, ent, page + 1) }] : []),
    back] };
}
// The Floor Guardians' orders for the day (data/named_days.js), as Lupusregina hears them at the morning report.
function guardiansToday(g, n, ent) {
  const t = g.S.t, A = g.S.arcsDone, line = (id) => {
    if (NZ.isMinded(g.S, id)) return `${GUARDIAN_DAYS[id].name}: taken, by the dress. The whole Tomb knows it, and who did it.`;
    if (NZ.onMission(g.S, id, t)) return `${GUARDIAN_DAYS[id].name}: out on a piece of work, and expected back when it is done.`;
    if (NZ.isFallen(g.S, id, t)) return `${GUARDIAN_DAYS[id].name}: dead, until Lord Ainz raises them again.`;
    const w = namedAt(id, t, A), here = ninthNow(id, t, A); return `${GUARDIAN_DAYS[id].name}: ${orderWords(id, t, A)}\n   ${here || `Now: ${w[0]}, ${w[1]}.`}`;
  };
  return { who: n.name, text: `"Everybody's busy! Nobody in the Tomb sits about. Well, Gargantua stands about, but that's its job." She counts them off on her fingers.\n\n${GUARDIANS.map(line).join('\n')}\n\n"And out in the world on Lord Ainz's business:"\n${ABROAD.map(line).join('\n')}\n\n(The orders marked "as in the story" are the story's, on this game's dates. The others, and all the hours, are this game's own, in keeping with each one's duties.)`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
}
// Where one of the Ninth Floor's household is at this moment (data/ninth_folk.js), for their page; null for others.
// where one of the Tomb's people is now, for those who live on a floor this game has built (the Ninth, the Sixth)
const ninthNow = (folkId, t, arcs) => { const p = NINTH_FOLK.find((x) => (x.maid ? (x.rec || x.id) : x.folk) === folkId), q = SIXTH_FOLK.find((x) => x.folk === folkId && x.id === folkId); return p ? whereNow(p.id, t) : q ? whereNow6(q.id, t) : namedNow(folkId, t, arcs); };
// The Tomb's people (data/nazarick_folk.js): who Lupusregina will tell you about, by group, then each one.
function folkMenu(g, n, ent) {
  const S = g.S, known = NZ.folkKnown(S), back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const groups = FOLK_GROUPS.filter(([k]) => known.some((f) => f.group === k));
  const hidden = NAZ_FOLK.length - known.length;
  return { who: n.name, text: `"Who do you want to hear about? There's a lot of us."${hidden ? `\n\n(${hidden} more she does not talk about yet. She tells a servant or supplier more as the Tomb ranks them higher.)` : ''}`, opts: [
    ...groups.map(([k, label]) => ({ label, fn: () => folkGroup(g, n, ent, k) })), back] };
}
function folkGroup(g, n, ent, group) {
  const S = g.S, back = { label: 'Back', fn: () => folkMenu(g, n, ent) };
  const list = NZ.folkKnown(S).filter((f) => f.group === group);
  return { who: n.name, text: FOLK_GROUPS.find(([k]) => k === group)[1] + '.', opts: [
    ...list.map((f) => ({ label: `${f.name}, ${f.title}`, fn: () => ({ who: f.name, sub: f.title, text: `${f.desc}\n\n${f.line}\n\n${recordLines(f.id).join('\n')}${ninthNow(f.id, S.t, S.arcsDone) ? `\n${ninthNow(f.id, S.t, S.arcsDone)}` : ''}${orderWords(f.id, S.t, S.arcsDone) ? `\n${orderWords(f.id, S.t, S.arcsDone)}` : ''}${f.favour ? `\n\nFavour (for a ${NZ.RANKS[f.favourRank].name} or higher who serves the Tomb, once a day): ${FAVOURS[f.favour]}` : ''}`, opts: [{ label: 'Back', fn: () => folkGroup(g, n, ent, group) }] }) })), back] };
}
function favourMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const givers = NAZ_FOLK.filter((f) => f.favour);
  const lines = givers.map((f) => { const why = NZ.favourReady(S, f.id, S.t); return `${why ? '·' : '✓'} ${f.name}: ${FAVOURS[f.favour]}${why ? ` (${why})` : ''}`; });
  return { who: n.name, text: `"A favour? From the Tomb?" She grins. "Let's see who's feeling generous."\n\n${lines.join('\n')}`, opts: [
    ...givers.map((f) => ({ label: `Ask ${f.name}`, off: !!NZ.favourReady(S, f.id, S.t), fn: () => { const r = g.nazFavour(f.id); return { who: n.name, text: r.err || r.text, opts: [{ label: 'Back', fn: () => favourMenu(g, n, ent) }, back] }; } })), back] };
}
function nazOrderMenu(g, n, ent) {
  const S = g.S, q = NZ.orderFor(S, S.t, CH.totalLevel(S.player));
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const R = q.reward;
  return { who: n.name, text: `"Let's see..." She pulls a folded paper from nowhere.\n\n${q.title}\n"${q.desc}"\n\nReward: ${fmtCoins(R.coin || 0)}, +${R.favor} favour.${R.karma < 0 ? ' (Not a kind deed.)' : ''} Due in 7 days.\n\nIf it is late: ${DU.failCost(S, q)}.`, opts: [
    { label: 'Consider it done.', fn: () => { g.acceptQuest(q); return { who: n.name, text: '"Yay! Don\'t mess it up!"', opts: [back] }; } },
    { label: 'Not this one.', fn: () => { NZ.naz(S).favor = Math.max(0, NZ.naz(S).favor - 3); NZ.naz(S).orders++; return { who: n.name, text: '"Hmm. I\'ll remember that." She smiles. You wish she wouldn\'t.', opts: [back] }; } },
  ] };
}
function nazJobMenu(g, n, ent) {
  const S = g.S, human = RACES[S.player.race].acceptance === 'accepted' && S.player.race === 'human';
  const q = NZ.jobFor(S, S.t, CH.totalLevel(S.player), human);
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  return { who: n.name, text: `${q.title}\n"${q.desc}"\n\nPayment: ${fmtCoins(q.reward.coin)}. Due by ${fmtDate(q.deadline)}.`, opts: [
    { label: 'I\'ll do it.', fn: () => { g.acceptQuest(q); return { who: n.name, text: '"The Six watch over you. Someone should."', opts: [back] }; } },
    back,
  ] };
}
function titleMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (S.petition) return { who: n.name, text: `"Your petition to be made ${CAR.titleName(S, S.petition.id)} is on its way. The answer should come by ${fmtDate(S.petition.due)}."`, opts: [back] };
  const id = CAR.nextTitle(S), T = CAR.TITLES[id], ctx = g.careerCtx(), realm = CAR.realmNow(S);
  const qm = CAR.titleCheck(S, id, 'merit', ctx), qb = CAR.titleCheck(S, id, 'buy', ctx);
  const name = CAR.titleName(S, id);
  const text = realm === 'kingdom'
    ? `"The Crown grants titles to those who have served it well. I can forward a petition to the royal capital: a ${name.toLowerCase()}'s patent costs ${fmtCoins(T.fee)} in fees."${qm.notes.length ? '\n\n' + qm.notes.join(' ') : ''}${probs(qm)}${T.bribe ? `\n\nHe lowers his voice. "There are... lords of the Noble faction who sell patents to the right people. ${fmtCoins(T.bribe)}, I am told, and they ask fewer questions."${probs(qb)}` : ''}`
    : `"His Majesty the Sorcerer King rewards those who serve him. A ${name.toLowerCase()}'s patent costs ${fmtCoins(T.fee)}, and he will know whether you have earned it."${probs(qm)}`;
  const go = (q) => () => { if (!CAR.petition(S, q, S.t)) return { who: n.name, text: q.problems[0], opts: [back] }; g.journal(`You petitioned to be made ${name}. An answer will come in ${q.days} days.`); return { who: n.name, text: '"It will be sent today. Patience."', opts: [back] }; };
  return { who: n.name, sub: 'Mayor of E-Rantel', text, opts: [
    { label: `Petition (${fmtCoins(T.fee)})`, off: qm.problems.length > 0, fn: go(qm) },
    ...(realm === 'kingdom' && T.bribe ? [{ label: `Buy a patent (${fmtCoins(T.bribe)})`, off: qb.problems.length > 0, fn: go(qb) }] : []),
    back,
  ] };
}
// Asking to be ordained: the vows, the anointing and the blessing, an hour at the altar. Opens the Priest class. Under
// the class tree a mentor teaches it, so the temple takes no gift for it: it sends you to her.
function ordainMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (OVERHAUL) {
    const vows = S.flags.temple_ordained ? '"You took the vows. Keep them: heal whoever comes to you, and keep the lamps lit."' : '"The vows are four lines long. Anybody can say them. It is the forty years after that want teaching."';
    const done = pc(g).taught?.ja_priest || pc(g).classes?.ja_priest;
    return { who: n.name, text: `${vows}\n\n${done ? '"And you have learned it from the right person. I can tell by your hands. She makes everybody wash them."' : MT.askFor(g, n, 'ja_priest')}`, opts: [back] };
  }
  if (S.flags.temple_ordained) return { who: n.name, text: '"You took the vows. Keep them: heal whoever comes to you, and keep the lamps lit."\n\n(You are a priest of the Four. The Priest class opens once you meet its other conditions: see the class list.)', opts: [back] };
  const q = CAR.ordinationCheck(S, g.careerCtx());
  const intro = q.undead
    ? `${n.name} is quiet for a long while. "You know what the rite is. Holy water on the brow, in front of the whole temple. Whatever you wear, they will all see what is under it. And still you ask to serve the Four." He breathes out. "Then we shall see whether they will have you. The gift to the temple is ${fmtCoins(q.fee)}, and the rite takes an hour."`
    : `"Ordination is not a thing the temple sells. We ordain those who have already done the work: healed the sick, buried the dead, and kept their hearts clean. If that is you, the rite takes an hour: the vows, the anointing, the blessing. We ask a gift of ${fmtCoins(q.fee)} to keep the lamps lit."`;
  return { who: n.name, text: intro + probs(q), opts: [
    { label: `Take the vows (${fmtCoins(q.fee)}, an hour)`, off: q.problems.length > 0, fn: () => {
      const q2 = CAR.ordinationCheck(S, g.careerCtx());
      if (!CAR.ordain(S, q2)) return { who: n.name, text: q2.problems[0], opts: [back] };
      g.advanceTime(3600); g.factionRep('temple', 5);
      remember(n, dayOf(S.t), 'Ordained me a priest of the Four', { aff: 10, trust: 5 });
      g.sfx('levelup');
      g.journal(`You were ordained a priest of the Four Great Gods by ${n.name}. The Priest class opens once you meet its other conditions.`, true);
      return { who: n.name, text: q2.undead
        ? 'The holy water hisses where it touches you, and somebody at the back of the hall gasps. But the candles do not go out, and the blessing does not stop in his mouth. When it is done he looks at you for a long moment. "The Four have not refused you. I will not be the one to do it either. Go and heal people."'
        : 'You kneel. The vows are old and plain; the holy water is cold on your brow; every priest in the temple says the blessing over you, one after another. When you rise, the robe they put on your shoulders is heavier than it looks. "Go and heal people," he says. "That is the whole of it."', opts: [bye('Rise')] };
    } },
    back,
  ] };
}
function licenceMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const q = CAR.licenceCheck(S, g.careerCtx());
  return { who: n.name, text: `"A licence lets you keep a shop, sell in bulk and send wagons on the roads under the protection of the law. The fee is ${fmtCoins(q.fee)}. Merchants pay a twentieth of their sales to the guild."${probs(q)}`, opts: [
    { label: `Pay ${fmtCoins(q.fee)}`, off: q.problems.length > 0, fn: () => { if (!CAR.buyLicence(S, q, S.t)) return { who: n.name, text: q.problems[0], opts: [back] }; g.sfx('coin'); g.journal('You are now a licensed merchant. Shops, wagons and caravans are managed from the Career menu.', true); return { who: n.name, text: '"Here is your seal. Don\'t make me regret it."', opts: [back] }; } },
    back,
  ] };
}
function premisesMenu(g, n, ent, ids) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  return { who: n.name, text: ids.map((id) => { const P = CAR.PREMISES[id]; return `${P.name}: ${P.buy ? `${fmtCoins(P.buy)} to buy` : `${fmtCoins(P.rent)} a day`}, room for ${P.slots} kinds of goods.`; }).join('\n') + '\n\nYou need someone behind the counter while you are away: hire a clerk or put one of your own merchants there (Career menu).', opts: [
    ...ids.map((id) => {
      const P = CAR.PREMISES[id], q = CAR.premisesCheck(S, id), by = !CAR.biz(S).shops[id] && g.premisesOwner('shop.' + id); // (another player's, in a co-op world)
      if (by) return { label: `${P.name}: ${by} has it`, off: true, fn: () => null };
      return { label: `${CAR.biz(S).shops[id] ? 'Already yours: ' : P.buy ? 'Buy: ' : 'Rent: '}${P.name}`, off: q.problems.length > 0, fn: () => { if (g.premisesOwner('shop.' + id)) return { who: n.name, text: '"Someone else has that one now."', opts: [back] }; const err = CAR.takePremises(S, id, S.t); if (err) return { who: n.name, text: err, opts: [back] }; g.sfx('coin'); g.journal(`${P.name} is now yours. Stock it from the Career menu while you are there.`, true); return { who: n.name, text: '"It\'s yours. Good trading."', opts: [back] }; } }; }),
    back,
  ] };
}
function armyMenu(g, n, ent, army) {
  const S = g.S, A = CAR.ARMIES[army], s = S.service, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const who = army === 'empire' ? 'An Imperial officer' : n.name;
  const again = () => armyMenu(g, n, ent, army);
  if (s?.army !== army) {
    const q = CAR.enlistCheck(S, army, g.careerCtx());
    const ranks = A.ranks.map((r) => `${r.name} (${fmtCoins(r.pay)}/day)`).join(' → ');
    const pitch = army === 'kingdom'
      ? '"The Crown needs every able body. You\'ll be paid each day you serve; report to me at least once a week or you\'ll be counted a deserter. When the call comes to march, you march."'
      : 'A knight in black-lacquered plate looks you over. "The Empire pays well for capable blades. You\'ll take our orders until the campaign is over. Desert, and we will find you."';
    return { who, text: `${pitch}\n\nRanks: ${ranks}.${probs(q)}`, opts: [
      { label: army === 'kingdom' ? 'Enlist' : 'Sign the contract', off: q.problems.length > 0, fn: () => { CAR.enlist(S, army, S.t); g.journal(`You joined ${A.name} as a ${A.ranks[0].name}.`, true); g.sfx('confirm'); return again(); } },
      back,
    ] };
  }
  const rank = A.ranks[s.rank], pq = CAR.promotionCheck(S);
  const opts = [];
  opts.push({ label: `Report in${s.owed >= 1 ? ` and draw your pay (${fmtCoins(Math.round(s.owed))})` : ''}`, fn: () => { const p = CAR.reportIn(S, S.t); if (p) g.sfx('coin'); return { who, text: p ? `"${fmtCoins(p)}. Sign here."` : '"Noted."', opts: [{ label: 'Back', fn: again }] }; } });
  for (const key of A.missions) {
    const M = CAR.MISSIONS[key];
    if (S.quests.some((x) => x.tpl === 'mil_' + key)) continue;
    const q = CAR.missionFor(S, key, S.t);
    if (q) opts.push({ label: `Orders: ${M.title} (+${M.merit} merit, ${fmtCoins(M.coin)})`, fn: () => { g.acceptQuest(q); return { who, text: `"${M.desc} Report back to me when it's done."`, opts: [{ label: 'Back', fn: again }] }; } });
  }
  if (army === 'kingdom' && s.dutyDay !== dayOf(S.t)) opts.push({ label: 'Stand a watch on the walls (8 hours)', fn: () => { s.dutyDay = dayOf(S.t); g.advanceTime(8 * HOUR); CAR.addMerit(S, 2); s.owed += rank.pay * 0.5; s.lastReport = S.t; return { who, text: 'Eight cold, quiet hours on the walls. (+2 merit, extra pay)', opts: [{ label: 'Back', fn: again }] }; } });
  if (pq.next) opts.push({ label: `Ask for promotion to ${pq.next.name}`, off: pq.problems.length > 0, fn: () => { const err = CAR.promote(S); if (err) return { who, text: err, opts: [{ label: 'Back', fn: again }] }; g.sfx('levelup'); g.journal(`Promoted to ${CAR.rankName(S)} in ${A.name}.`, true); return { who, text: `"You've earned it. ${CAR.rankName(S)}."`, opts: [{ label: 'Back', fn: again }] }; } });
  const canLeave = !s.orders?.camp && S.t - s.since >= 10 * DAY;
  opts.push({ label: canLeave ? 'I want to leave the service.' : 'Buy yourself out of the service (300c)', off: !canLeave && S.coin < 300, fn: () => {
    if (s.orders?.camp) return { who, text: '"Leave? Now? With the army marching? Only deserters leave now."', opts: [{ label: 'Desert anyway', fn: () => { CAR.discharge(S, S.t, 'desert'); g.journal(`You deserted ${A.name}.`, true); return null; } }, { label: 'Back', fn: again }] };
    if (!canLeave) S.coin -= 300;
    CAR.discharge(S, S.t, 'honour'); g.journal(`You left ${A.name} with an honourable discharge.`, true);
    return { who, text: '"Very well. Your papers."', opts: [back] };
  } });
  opts.push(back);
  return { who, sub: `${rank.name} · ${s.merit} merit`, text: `${s.orders?.camp ? `Orders: report to the war camp on the Katze Plains by ${fmtDate(s.orders.by)}.${s.orders.reported ? ' (You have reported.)' : ''}\n\n` : ''}Pay owed: ${fmtCoins(Math.round(s.owed))}. Last report: ${fmtDate(s.lastReport)}.${pq.next ? `\nNext rank: ${pq.next.name}.${probs(pq)}` : ''}`, opts };
}

// What the story's people can do for you besides: Peter Mork hires out the Swords of Darkness (before Nfirea hires
// them for his herb trip, for three times his fee: game.js hireSwords); the chief of Carne keeps what Ainz Ooal Gown
// left for you (game.js ainzReward).
function storyOptions(g, n, ent, opts) {
  const S = g.S;
  if (n.id === 'peter' && g.swordsHire()) {
    const h = g.swordsHire();
    opts.push({ label: `Hire the Swords of Darkness away from Nfirea's job (${fmtCoins(h.price)}, three times what he offers them)`, fn: () => {
      const err = g.hireSwords();
      return { who: n.name, text: err || `"Three times what the Bareare boy offered? For a job of our own choosing, out of town until the seventh day?" Peter looks at the others. Lukrut is already grinning. "...We'd be fools to say no. Done. We'll tell him to find someone else."`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
    } });
  }
  if (n.id === 'carne_chief' && S.flags['carne.reward'] === 1) opts.push({ label: '"I was told you have something for me?"', fn: () => { const t = g.ainzReward(false); return { who: n.name, text: t, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }; } });
  if (n.id === 'zenberu') zenberuOptions(g, n, ent, opts);
  if (n.id === 'zaryusu') zaryusuOptions(g, n, ent, opts);
  if (['hekkeran', 'imina', 'roberdyck', 'arche'].includes(n.id)) foresightOptions(g, n, ent, opts);
  owedOptions(g, n, ent, opts);
  if (n.id === 'gondo') gondoOptions(g, n, ent, opts);
  if (n.city === 'capital' && SPARS.has(n.id)) capitalOptions(g, n, ent, opts);
  if (n.team && TU.TEAMUP[n.team]) teamUpOptions(g, n, ent, opts);
  if (CM.HIRES[n.id]) commissionOptions(g, n, ent, opts);
}
// Someone of a team that owes you their lives (game/owed.js): ask, and all of them join, if you have the guild and the
// land for it; if not, they say what is missing.
function owedOptions(g, n, ent, opts) {
  const key = OW.teamOf(n.id);
  if (!key || !OW.owes(g, key)) return;
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) }, l = OW.lack(g.S), T = OW.TEAMS[key];
  opts.push({ label: `"Come and join my guild. All of you." (${T.name[0].toUpperCase() + T.name.slice(1)})`, fn: () => {
    if (l) return { who: n.name, text: `"We would. You know we would." ${n.name.split(' ')[0]} hesitates. "But we want to do it properly. If you had ${OW.lackWords(l)}... then yes. All of us."\n\n(To get there: ${OW.HOW(l)}.)`, opts: [back] };
    return { who: n.name, text: `"All of us?" ${n.name.split(' ')[0]} looks at you for a moment as if to be sure you mean it. "I'll fetch the others. They have been hoping you would say that."`,
      opts: [...OW.welcome(g, key, (t) => ({ who: n.name, text: `"Then that's settled." ${t}`, opts: [bye('Good')] })), { label: 'Not yet', fn: () => npcMenu(g, n, ent) }] };
  } });
}
// ------------------------------------------------------------------ the capital's people of the story
// Gazef Stronoff and Climb (sim/cityfolk.js addCapitalCanon): a practice bout (to the first to yield: nobody is hurt
// past mending), once a day each. What they and Blue Rose talk about is in data/convos.js. Gazef and Climb serve the
// crown and are not for hire (Blue Rose are: commissionOptions); none of them joins anyone's guild.
const SPARS = new Set(['gazef', 'climb']);
function capitalOptions(g, n, ent, opts) {
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const spar = g.sparWith?.(n);
  if (spar) {
    const foes = () => [unitFromMonster(n.id, 'enemy', { lvl: n.lvl })], th = g.threat(foes(), [], { solo: true, sport: true });
    opts.push({ label: n.id === 'gazef' ? '"Would you cross swords with me? A practice bout."' : '"Would you spar with me?"', threat: spar.ready ? th : null, fn: () => {
      if (!spar.ready) return { who: n.name, text: spar.why, opts: [back] };
      const said = n.id === 'gazef' ? '"Gladly." Gazef draws, and a couple of the guardsmen at the bridge drift over to watch. "Until one of us yields. I will not hold back much; neither should you."' : '"Y-yes! Please!" Climb draws, and sets his feet exactly as somebody taught him. "Until one of us yields."';
      return { who: n.name, text: `${said}\n\nYou alone against ${n.name}, with blunted intent: whoever falls has yielded, and is let up.\n\n${sizeUp(g, foes(), th, 1)}`,
        opts: [{ label: 'Fight', threat: th, fn: () => { const err = g.startSpar(n); return err ? { who: n.name, text: err, opts: [back] } : null; } }, { label: 'Not now', fn: () => npcMenu(g, n, ent) }] };
    } });
  }
}
// ------------------------------------------------------------------ working a job with another team (sim/teamup.js)
// Only when they ask: an ask stands for a few days, and any of them will put it to you. (Their notices on the E-Rantel
// board are taken at the board.) Nobody can be talked into it the other way round.
function teamUpOptions(g, n, ent, opts) {
  const S = g.S, tid = n.team, tm = S.teams[tid], q = TU.askedQuest(S, tid);
  if (!q || S.teamUp || n.inParty) return;
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const voice = S.npcs[TU.TEAMUP[tid].voice], who = voice && voice.id !== n.id && voice.alive !== false ? `${voice.name.split(' ')[0]} wants it put to you, so: ` : '';
  opts.unshift({ label: `"I hear ${tm.name} want another blade?"`, fn: () => ({
    who: n.name, sub: tm.name,
    text: `"${who}we've taken a job and we'd like one more on it." ${q.desc}\n\n${q.title.replace(/^[^:]+: /, '')} · ${Q.rankName(q.rank)} rank · ${fmtCoins(q.purse)} in all, ${fmtCoins(q.reward.coin)} of it yours · ${q.reward.pts} guild points · ${DU.forText(q)}`,
    opts: [
      { label: 'Agreed. Let\'s go.', fn: () => {
        const err = g.takeJointQuest(q);
        return { who: n.name, text: err || `"Good." ${tm.name} gather their things. They will follow your lead until the job is reported.`, opts: [bye('Go')] };
      } },
      { label: 'Not this time.', fn: () => { tm.ask = null; remember(n, dayOf(S.t), 'Turned down a job with us', { aff: -1 }); return { who: n.name, text: '"Fair enough. Another time."', opts: [back] }; } },
      back,
    ],
  }) });
}
// ------------------------------------------------------------------ commissioning an adventurer (sim/commission.js)
// The guild's strong and Blue Rose will fight beside you for a number of battles you pick, paid up front, each on
// their own terms. Their terms are laid out (met or not) before you pay anything.
const REFUND_TEXT = { full: 'Every coin back for battles not fought, if it ends early.', most: 'Most of it (80%) back for battles not fought, if it ends early.', half: 'Half back for battles not fought, if it ends early.', none: 'Nothing back, however it ends.' };
const HIRE_YES = {
  igvarge: '"Fine. Point me at it, and stay out of my way when it falls."',
  moknach: '"Agreed. Terms are terms. I\'ll follow your lead until it gets stupid."',
  belliba: '"Ha! Good. I\'ll keep you in arrows\' reach."',
  warden_ilse: '"The Wardens keep their word. So will I."',
  lakyus: '"Very well. I will fight beside you, and heal you when you need it. Do not make me regret it."',
  gagaran: '"Now we\'re talking! Something big, I hope?"',
  tia: '"Paid. Lead on."', tina: '"Paid. I\'ll be behind you."',
  evileye: '"...Lakyus vouches for you. Don\'t waste my time."',
};
function commissionOptions(g, n, ent, opts) {
  const S = g.S;
  if (n.alive === false || CM.isHired(S, n.id) || S.teamUp?.ids.includes(n.id)) return;
  opts.push({ label: '"Would you fight beside me for a while? I\'ll pay."', fn: () => commissionMenu(g, n, ent) });
}
function commissionMenu(g, n, ent) {
  const S = g.S, T = CM.terms(S, n.id, g.commissionCtx()), first = n.name.split(' ')[0];
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const lines = T.lines.map((l) => `${l.ok ? '✓' : '×'} ${l.text}`).join('\n');
  const policy = `${fmtCoins(T.per)} a battle, paid now. ${T.boss > 1 ? 'A fight against a boss counts as two.' : 'A fight against a boss counts as one.'} ${REFUND_TEXT[T.refund]}${T.share ? ` Takes ${Math.round(T.share * 100)}% of the coin from every fight.` : ''}${T.caution ? ` Will not fight anything ${T.caution} levels above ${n.sex === 'f' ? 'her' : 'his'} own.` : ''} Up to ${CM.COMMISSION_DAYS} days.`;
  const opts = [];
  if (T.ok) for (const k of CM.SIZES) opts.push({ label: `${k} battle${k > 1 ? 's' : ''} (${fmtCoins(T.per * k)})`, off: (S.coin || 0) < T.per * k, fn: () => {
    const err = g.commission(n.id, k);
    return { who: n.name, text: err || `${HIRE_YES[n.id] || '"Done. Lead on."'}\n\n${first} will follow you and fight beside you, on ${n.sex === 'f' ? 'her' : 'his'} own judgement, for ${k} battle${k > 1 ? 's' : ''}. Talk to ${n.sex === 'f' ? 'her' : 'him'} on the road to see how many are left, or to let ${n.sex === 'f' ? 'her' : 'him'} go.`, opts: [bye('Go')] };
  } });
  opts.push(back);
  return { who: n.name, sub: `Lv ${n.lvl}${n.plate ? ` · ${n.plate} plate` : ''}`, text: `${CM.HIRES[n.id].temper}\n\n${lines}\n\n${T.ok ? policy : `${first} will not take your commission as things stand.`}`, opts };
}
// Talking to one you commissioned, on the road
function hiredMenu(g, n, ent) {
  const S = g.S, C = CM.contract(S, n.id), first = n.name.split(' ')[0];
  const again = () => hiredMenu(g, n, ent);
  const left = Math.max(0, Math.ceil((C.until - S.t) / DAY));
  const back = C.left * C.per, refund = { full: 1, most: 0.8, half: 0.5, none: 0 }[C.refund] || 0;
  const o = [];
  talkOpt(g, n, o, { label: 'Back', fn: again });
  return {
    who: n.name, sub: withTrust(S, n, `Commissioned · ${C.left} of ${C.total} battle${C.total > 1 ? 's' : ''} left`),
    text: `${first} is with you for ${C.left} more battle${C.left === 1 ? '' : 's'}, or ${left} more day${left === 1 ? '' : 's'}, whichever comes first.${C.share ? ` ${first} takes ${Math.round(C.share * 100)}% of the coin from every fight.` : ''}`,
    opts: [...o,
      { label: 'You can go. I won\'t need you after all.', fn: () => ({ who: n.name, text: `${refund ? `"Suit yourself." ${first} counts out ${fmtCoins(Math.round(back * refund))} for the battles not fought.` : `"Suit yourself. The coin stays with me: that was the deal."`}`,
        opts: [{ label: 'Yes, go', fn: () => { g.releaseHire(n.id); return { who: n.name, text: '"Call on me again some time."', opts: [bye('Go')] }; } }, { label: 'No, stay', fn: again }] }) },
      bye('Carry on'),
    ],
  };
}
// Talking to one of them on the road, while they work the job with you
function teamRoadMenu(g, n, ent) {
  const S = g.S, tm = S.teams[n.team], q = TU.questOf(S);
  const lines = {
    peter: '"Keep your eyes open. Lukrut, that means you."', lukrut: '"Ninya says I talk too much. Ninya\'s wrong."', ninya: '"I am fine. The Talent makes the magic easy; the walking is the hard part."', dyne: '"The forest is quiet. I do not like it quiet."',
    lakyus: '"Blue Rose fights its own fights; we will not get in your way. But we will not let you fall, either."', gagaran: '"Point me at something big."', tia: '"Quiet out here."', tina: '"I\'ve got your back. Literally."', evileye: '"Hurry up. I want this done before nightfall."',
  }[n.id] || '"Lead on."';
  return {
    who: n.name, sub: withTrust(g.S, n, `${tm?.name || ''} · working a job with you`),
    text: `${lines}${q ? `\n\n(${q.title}: ${Q.questProgressText(q, g.questCtx())}.)` : ''}`,
    opts: [
      ...(() => { const o = []; talkOpt(g, n, o, { label: 'Back', fn: () => teamRoadMenu(g, n, ent) }); return o; })(),
      { label: 'Go back to town. I will finish this alone.', fn: () => ({ who: n.name, text: `"If you're sure." ${tm?.name || 'They'} still take their share of the purse when you report it: the job was theirs as much as yours.`,
        opts: [{ label: 'Yes, go', fn: () => { g.teamUpEnd('sent'); return { who: n.name, text: '"Good luck, then."', opts: [bye('Go')] }; } }, { label: 'No, stay', fn: () => teamRoadMenu(g, n, ent) }] }) },
      bye('Carry on'),
    ],
  };
}
// Into your guild from where they live (game.js joinStory): with you now, if the party has room, or to the guild's house
function joinNow(g, n, said) {
  if (g.S.coopMember?.kind === 'lair') return [{ label: 'Ask your lair leader to recruit them', fn: () => ({
    who: n.name, text: g.coop.guild.propose(n.id), opts: [bye('Go')],
  }) }];
  const S = g.S, room = S.party.length < g.maxParty();
  const done = (withYou) => { const c = g.joinStory(n.id, withYou); return { who: n.name, text: c ? (withYou ? `${said}\n\n${n.name} falls in beside you.` : `${said}\n\n${n.name} will be waiting at the guild's house, "${S.guild.name}".`) : '"...Another time."', opts: [bye('Go')] }; };
  return [...(room ? [{ label: 'Then come with me now', fn: () => done(true) }] : []), { label: 'Go to the guild\'s house', fn: () => done(false) }];
}
// Zenberu Gugu: single combat whenever he is fit for it (game.js zenberuDuel), which is how his trust is won, and at
// enough of it he goes out looking for a bigger fight with you (game/tombmission.js, data/tomb_missions.js FRIENDS). He
// is never recruited (the owner's rule: he is their chief, and does not leave his tribe behind).
function zenberuOptions(g, n, ent, opts) {
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) }, d = g.zenberuDuel();
  if (d) {
    const foes = () => [unitFromMonster('zenberu', 'enemy', { lvl: d.lvl })], th = g.threat(foes(), [], { solo: true, sport: true });
    opts.push({ label: '"I challenge you, chief." (single combat)', threat: d.sore ? null : th, fn: () => {
      if (d.sore) return { who: n.name, text: 'Zenberu rolls his great right shoulder and grins. "Ha! Not today. One good fight a day is enough, even for me. Tomorrow, and then again!"', opts: [back] };
      return { who: n.name, text: `Zenberu's grin shows every tooth he has. "Good! Everyone, back! Make a ring!" The Dragon Tusk crowd in around the mud of the clearing, shouting.\n\nYou against him alone, until one of you yields: your companions stand back with the crowd. Nobody dies of it. Win or lose, he trusts you more for it: +${BOUT.win} trust if you win, +${BOUT.loss} if you lose (he trusts you ${n.trust || 0}).\n\n${sizeUp(g, foes(), th, 1)}`,
        opts: [{ label: 'Fight', threat: th, fn: () => { const err = g.startZenberuDuel(); return err ? { who: n.name, text: err, opts: [back] } : null; } }, { label: 'Not now', fn: () => npcMenu(g, n, ent) }] };
    } });
  }
  if (d) opts.push(...MIS.options(g, { id: 'zenberu', name: n.name, n }, { ent, back: () => npcMenu(g, n, ent) }));
}
// Zaryusu Shasha: a traveller before he was anything else. He comes with whoever leads a guild or a lair and has won his
// trust, as long as the tribes are still their own (the owner's rule): once Cocytus has made the lake the Tomb's, none of them can be asked away.
export const ZARYUSU_TRUST = 30;
function zaryusuOptions(g, n, ent, opts) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (n.guildNPC || n.inParty || !n.alive) return;
  const home = S.guild ? 'guild' : LR.holds(S) || S.coopMember?.kind === 'lair' ? 'lair' : null;
  opts.push({ label: '"You were a traveller. Travel with me."', fn: () => {
    if (S.flags['lizardmen.subjugated']) return { who: n.name, text: 'He looks past you, to where the reeds open on the rest of the world, and for a moment he is not here at all. "Before the war I would have said yes." Then his tail settles in the mud. "We belong to the Great One now, all of us, and Cocytus-sama answers for every one of us by name. I gave my word with the rest. I do not take it back."\n\n(The lizardmen of the lake serve the Great Tomb of Nazarick now. They could only be asked before it came for them.)', opts: [back] };
    if ((n.trust || 0) < ZARYUSU_TRUST) return { who: n.name, text: `He looks past you, to where the reeds open on the rest of the world. "I would. I never could stay in one village." His tail settles in the mud. "But something is moving in the forest, and nobody can tell me what. I won't leave my brother to meet it on the word of somebody I hardly know."\n\n(He has to trust you first: ${Math.floor(n.trust || 0)} of ${ZARYUSU_TRUST} trust. Talk with him, and bring him gifts. Do not wait too long: once something out of the forest rules this lake, he will not be free to go.)`, opts: [back] };
    if (!home) return { who: n.name, text: '"Gladly. And come home to what?" He says it kindly. "I have slept under enough trees. A traveller needs one door in the world that is his. When you have a house and people of your own, ask me again."\n\n(He joins a guild or a lair: found one, or take one, first.)', opts: [back] };
    return { who: n.name, text: `Zaryusu says nothing for a long time. He looks at the huts, and the pens, and the fish.\n\n"When I came home I said I was finished with roads," he says at last. "My brother laughed at me for a week." His tail moves slowly through the mud. "He can lead them. He always could. And whatever is moving in that forest, I would sooner go and learn what it is than sit here and wait for it."\n\nHe settles ${S.canonGot?.frost_pain ? 'his sword' : 'Frost Pain'} on his hip. "Your ${home}, then."`,
      opts: [...joinNow(g, n, '"Lead on. I will tell you what I know of the road, and you can tell me the rest."'), { label: 'Not yet', fn: () => npcMenu(g, n, ent) }] };
  } });
}
// Foresight: hired away from the noble's tomb job (game.js hireForesight) while they are in Arwintar with the job taken;
// back from your job they are safe, and no more than friends (game/owed.js says how they come to join you).
function foresightOptions(g, n, ent, opts) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) }, h = g.foresightHire();
  if (h && n.id === 'hekkeran') opts.push({ label: `Hire Foresight away from the noble's tomb job (${fmtCoins(h.price)}, more than he pays)`, fn: () => ({
    who: n.name, text: '"Break a contract with a noble?" Hekkeran scratches his jaw. "It\'s not done. On the other hand..." He looks at the others. Roberdyck shrugs; Imina narrows her eyes at you. Arche says nothing, but she is looking at your purse the way a drowning girl looks at a rope.\n\n"What\'s the job?"\n\n(It keeps them out of the tomb, and alive. They will not join your guild for it: they only do that for someone who saves their lives.)',
    opts: [{ label: `Pay ${fmtCoins(h.price)}`, fn: () => {
      const err = g.hireForesight();
      return { who: n.name, text: err || '"Done. His lordship can find another team; there are plenty." He grins. "Whatever this is, I hope it isn\'t a tomb."', opts: [bye('Go')] };
    } }, back],
  }) });
}
// Gondo Firebeard: joins your guild if you lead one and back his runes; once he has, pay for his research, and in
// time he cuts runes (game.js runeState, carveRune; rpg/smithing.js runePlan).
function gondoOptions(g, n, ent, opts) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (!n.guildNPC) {
    // gone to the Sorcerer Kingdom with the runesmiths (sim/director.js feo_berkana): he has his patron now
    if (S.flags['gondo.sorcerer']) {
      opts.push({ label: '"How are the runes coming?"', fn: () => ({ who: n.name, text: '"Better than they have in two hundred years." He holds up a hand black to the wrist with forge soot. "The Sorcerer King pays for the metal, the books, the failures, all of it, and asks nothing but that we keep at it. The Council gave us away like old tools." He snorts. "Their loss."', opts: [back] }) });
      return;
    }
    if (S.guild) opts.push({ label: '"My guild would back you. Come and do your research with us."', fn: () => ({ who: n.name, text: '"Back me?" He stares at you as if you had grown a second head. "Nobody backs runes. Runes are dead." Then, slowly: "...You mean it."\n\nHe stands up, not quite steadily. "Then I\'m yours. Pay for the books and the metal, and give me time, and I\'ll cut you a rune my father would have been proud of."', opts: [...joinNow(g, n, '"To the runes!"'), { label: 'Not yet', fn: () => npcMenu(g, n, ent) }] }) });
    return;
  }
  const st = g.runeState();
  if (!st) return;
  if (!st.funded) opts.push({ label: `Pay for the rune research (${fmtCoins(st.cost)})`, off: S.coin < st.cost, fn: () => { const err = g.fundRunes(); return { who: n.name, text: err || '"Ha! I\'ll have the books here inside a week. Give me a fortnight with them."', opts: [back] }; } });
  else if (!st.ready) opts.push({ label: '"How is the research going?"', fn: () => ({ who: n.name, text: `"Slowly." There is ink on his beard. "${Math.max(1, Math.ceil((st.readyAt - S.t) / DAY))} more days, maybe. The old books leave out everything that matters."`, opts: [back] }) });
  else opts.push({ label: 'Have Gondo cut a rune (into a piece tempered to +3)', fn: () => runeMenu(g, n, ent) });
}
function runeMenu(g, n, ent) {
  const S = g.S, back = { label: 'Back', fn: () => npcMenu(g, n, ent) }, list = g.runeable();
  if (!list.length) return { who: n.name, text: '"A rune goes into a piece that\'s been tempered as far as a smith can take it, three times. Bring me one." (Any smith tempers, at the forge.)', opts: [back] };
  return {
    who: n.name, text: '"Which one?" (Two ingots of the metal it was tempered in, the gold and silver for the inlay, and most of a day.)',
    opts: [...list.slice(0, 10).map((p) => {
      const plan = SM.runePlan(p.id), have = CH.invCount(S.inv, plan.ingot);
      return { label: `${ITEMS[p.id].name}${p.who ? ` (worn by ${p.who === S.player ? 'you' : p.who.name})` : ''}: ${plan.need} ${ITEMS[plan.ingot].name} (have ${have}), ${fmtCoins(plan.cost)}`, off: have < plan.need || S.coin < plan.cost,
        fn: () => { const err = g.carveRune(p); return { who: n.name, text: err || `It takes him most of the day, muttering, with the old book open beside the anvil. When he is done the rune flares for a moment and settles to a dull red shine.\n\n"There," Gondo says hoarsely. "My father would have done it in an hour. But there."\n\n(${ITEMS[plan.to].name}.)`, opts: [back] }; } };
    }), back],
  };
}
// Seen for a monster: who will not work for one. The frightened and the hostile never; the wary only once your
// standing (30) or their liking for you (20) has won them over.
function monsterNo(g, n) {
  const r = g.monsterReaction(n);
  return MV.refuses(r.react) || (r.react === 'wary' && g.standing(n.place) < 30 && (n.aff || 0) < 20);
}
// What someone of your guild or your lair says when you tell them to come along.
function comeWith(g, n) {
  const S = g.S, B = ownOf(g, n), sir = S.player.sex === 'f' ? 'my lady' : 'my lord';
  if (B?.made) return B.by === 'you' ? [`"With you? At once, ${sir}. I've been ready since you made me."`, `"At once, ${sir}. It's what I'm for."`, `"Yes." They are already holding what they mean to bring. "Yes, ${sir}. Where?"`][hashStr(n.id) % 3] : `"${B.by} would have wanted me to. So do I. At once, ${sir}."`;
  if (B?.joined || !B) return '"At once."';
  return `"At once, ${sir}."`;
}
function recruitOpt(g, n, ent) {
  const S = g.S, R = n.recruit || { cls: 'fighter', lvl: 1, aff: -100, wage: 0 };
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (n.guildNPC) return { label: 'Come with me.', fn: () => { const err = g.recruit(n, 0); return { who: n.name, text: err || comeWith(g, n), opts: [back] }; } };
  if (R.wage) return { label: `Hire ${n.name} (${fmtCoins(R.wage)} per day)`, fn: () => {
    if (S.coin < R.wage) return { who: n.name, text: '"Pay up front, at least the first day."', opts: [back] };
    if (monsterNo(g, n)) return { who: n.name, text: '"I don\'t work for monsters."', opts: [back] };
    const err = g.recruit(n, R.wage);
    if (err) return { who: n.name, text: err, opts: [back] };
    S.coin -= R.wage;
    return { who: n.name, text: '"Done. I\'ll take my pay each morning. Miss a day and I walk."', opts: [bye('Let\'s go')] };
  } };
  return { label: `Ask ${n.name} to join you`, fn: () => {
    if (monsterNo(g, n)) return { who: n.name, text: '"Go with a monster? No."', opts: [back] };
    // seen for a monster: those drawn to one need less persuading, the kind a little less, the wary more
    const need = R.aff + ({ drawn: -15, kind: -8, wary: 10 }[g.monsterReaction(n).react] || 0);
    if ((n.aff || 0) < need) return { who: n.name, text: `"Join you? I barely know you." (They need to like you more: ${n.aff}/${need})`, opts: [back] };
    const err = g.recruit(n, 0);
    return { who: n.name, text: err || '"Why not. It beats sitting in this inn."', opts: [back] };
  } };
}

function giftMenu(g, n, ent) {
  const S = g.S;
  // clothes first: given to someone, they are worn (Game.giftClothes)
  const items = S.inv.filter((s) => { const it = ITEMS[s.id]; return it && it.type !== 'quest' && it.value > 0; })
    .sort((a, b) => Number(TL.isClothing(b.id)) - Number(TL.isClothing(a.id))).slice(0, 12);
  return {
    who: n.name, text: 'What will you give?',
    opts: [
      ...items.map((s) => ({ label: `${TL.isClothing(s.id) ? TL.garmentLabel(s.id, s.col) : ITEMS[s.id].name} (${fmtCoins(ITEMS[s.id].value)})`, fn: () => {
        const worn = TL.isClothing(s.id) ? g.giftClothes(n, s.id, s) : (CH.invRemove(S.inv, s.id, 1), null);
        const v = ITEMS[s.id].value;
        const gain = Math.min(15, Math.round(2 + Math.sqrt(v) / 2) - (n.gifts || 0));
        n.gifts = (n.gifts || 0) + 1;
        remember(n, dayOf(S.t), `Gave me ${ITEMS[s.id].name}`, { aff: Math.max(1, gain), trust: 2 });
        const said = gain > 6 ? '"For me? Thank you, really!"' : '"Oh. Thanks."';
        return { who: n.name, text: worn ? `${said} ${n.sex === 'f' ? 'She' : 'He'} puts it on there and then.` : said, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      } })),
      { label: 'Never mind', fn: () => npcMenu(g, n, ent) },
    ],
  };
}

function collectDebt(g, n, ent, q) {
  const S = g.S;
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const pp = chance(g, 0.25, 'cha', 'persuasion', n), pi = clamp(0.2 + (CH.effAttrs(pc(g)).str - 10) * 0.04 + (CH.totalLevel(pc(g)) - (n.lvl || 1)) * 0.06, 0.05, 0.95);
  const paid = (how) => { q.progress = 1; S.coin += q.target.coin; g.journal(`Collected ${q.target.coin}c from ${n.name} (${how}).`); };
  return {
    who: n.name, text: `"That old crook sent you?" ${n.name} folds their arms. "I'll pay when I've got it."`,
    opts: [
      { label: `Reason with them (${Math.round(pp * 100)}%)`, fn: () => { CH.raiseSkill(pc(g), 'persuasion', 2); if (roll(pp)) { paid('persuaded'); remember(n, dayOf(S.t), 'Talked me into paying my debt', { aff: -2 }); return { who: n.name, text: '"...Fine. Fine! Take it."', opts: [back] }; } return { who: n.name, text: '"No."', opts: [back] }; } },
      { label: `Threaten them (${Math.round(pi * 100)}%)`, fn: () => { if (roll(pi)) { paid('threatened'); remember(n, dayOf(S.t), 'Threatened me over a debt', { aff: -25, fear: 30 }); CH.addKarma(pc(g), -5); return { who: n.name, text: 'They pale and count the coins into your hand.', opts: [back] }; } remember(n, dayOf(S.t), 'Tried to threaten me', { aff: -15 }); return { who: n.name, text: '"Get out of my face."', opts: [back] }; } },
      { label: `Pay it yourself (${q.target.coin}c)`, off: S.coin < q.target.coin, fn: () => { if (S.coin < q.target.coin) return { who: n.name, text: 'You don\'t have that much.', opts: [back] }; q.progress = 1; remember(n, dayOf(S.t), 'Paid off my debt', { aff: 30, trust: 20 }); CH.addKarma(pc(g), 10); return { who: n.name, text: '"You... why would you do that?"', opts: [back] }; } },
      back,
    ],
  };
}

// unseen: you came up behind them and they don't know you are there (entities.unseenBy)
function pickChance(g, n, asleep, unseen = false) {
  const c = pc(g), A = CH.effAttrs(c);
  let p = 0.25 + (A.dex - 10) * 0.04 + (c.skills.stealth || 0) / 200 + CH.thiefLevels(c) * 0.04;
  if (asleep) p += 0.3;
  else if (unseen) p += 0.25;
  if (['guard', 'captain', 'adventurer'].includes(n.role)) p -= 0.15;
  return clamp(p, 0.05, 0.95);
}
function pickpocket(g, n, ent, asleep, unseen = false) {
  const S = g.S;
  CH.raiseSkill(pc(g), 'stealth', 2);
  if (roll(pickChance(g, n, asleep, unseen))) {
    // a piece of the story's equipment on them (data/treasure.js CANON_POCKETS): the prize, and the hardest lift
    const canon = (TRE.CANON_POCKETS[n.id] || []).filter((id) => !S.canonGot?.[id]);
    if (canon.length && roll(0.25)) {
      const id = canon[Math.floor(Math.random() * canon.length)];
      CH.invAdd(S.inv, id, 1); g.gotCanon(id);
      CH.addKarma(pc(g), -6); CH.addDeed(pc(g), 'thefts', 1);
      return { who: n.name, text: `Your fingers find something no purse holds: ${ITEMS[id].name}. ${n.name} never feels it go.`, opts: [bye('Walk away, very casually')] };
    }
    // some people carry something better than coin (data/treasure.js POCKETS)
    const worth = TRE.POCKETS[n.role];
    if (worth && !n.robbed && roll(0.2)) {
      const id = worth[Math.floor(Math.random() * worth.length)];
      n.robbed = true;
      CH.invAdd(S.inv, id, 1);
      CH.addKarma(pc(g), -4); CH.addDeed(pc(g), 'thefts', 1);
      return { who: n.name, text: `Your fingers close on something better than coin: ${ITEMS[id].name}. They never feel it go.`, opts: [bye('Walk away casually')] };
    }
    const take = Math.max(1, Math.floor((n.gold || 20) * (0.2 + Math.random() * 0.3)));
    n.gold = Math.max(0, (n.gold || 20) - take);
    S.coin += take;
    CH.addKarma(pc(g), -4); CH.addDeed(pc(g), 'thefts', 1);
    return { who: n.name, text: `You lift ${fmtCoins(take)} without them noticing.`, opts: [bye('Walk away casually')] };
  }
  if (ent) { ent.talking = false; if (unseen) ent.yaw = Math.atan2(g.player.body.pos.x - ent.body.pos.x, g.player.body.pos.z - ent.body.pos.z); } // they spin round
  const woke = !asleep || roll(0.5); // they felt your hand: now they know your face
  g.crime('theft', n.place, n, 'tried to pick their pocket', 40, { victimSaw: woke });
  // Caught: some only shout for the guards; others go for you there and then (sim/monsterview.js catchFightChance),
  // the story's strongest above all.
  if (woke && n.alive && roll(caughtChance(g, n))) return caught(g, n, ent);
  return { who: n.name, text: !asleep ? '"Hey! Thief! THIEF!"' : woke ? `${n.name} wakes and grabs at your wrist. "Thief! THIEF!"` : `${n.name} stirs and mutters in their sleep. You freeze, then back away with nothing.`, opts: [bye(woke ? 'Run' : 'Leave')] };
}
function caughtChance(g, n) {
  return MV.catchFightChance(n, { npcLvl: n.lvl || 1, lvl: CH.totalLevel(pc(g)), react: g.monsterReaction(n).react });
}
// What the story's people do to a thief they catch (this game's lines); everyone else grabs you and swings.
const CAUGHT_LINES = {
  ainz: 'A bony hand closes round your wrist, cold as a grave. "You would steal from me?" The red lights behind the mask flare.',
  momon: 'A gauntleted hand clamps round your wrist like a vice. "That was a mistake." The black helm turns towards you, slowly.',
  nabe: 'Narberal catches your wrist without even looking round. "A louse, crawling into my pocket." Lightning crackles along her fingers.',
  lupusregina: '"Oho! A little thief!" Lupusregina\'s grin goes very wide. "Do you know how long it\'s been since I got to play?"',
  clementine: 'Clementine catches your hand and laughs. "Oh, you\'re brave. I like brave. Brave ones scream the longest."',
  gazef: 'Gazef catches your wrist and twists, not unkindly but very firmly. "Not from me, and not from anyone. You will answer for this."',
  brain: 'Brain\'s hand is on his sword before you have finished reaching. "Bad choice."',
  igvarge: '"A thief, on Kralgra\'s purse?" Igvarge drags you round by the collar. "I\'ve wanted an excuse all week."',
};
function caught(g, n, ent) {
  const S = g.S, c = pc(g), L = CH.totalLevel(c);
  if (ent) ent.flee = 0;
  const foes = npcFightEnemies(g, [n]), th = g.threat(foes);
  const pf = MV.breakFreeChance(CH.mod(CH.effAttrs(c).dex), c.skills.stealth || 0, n.lvl || 1, L);
  remember(n, dayOf(S.t), 'Caught a thief with a hand in my purse', { aff: -20, trust: -30 });
  // a fight you brought on yourself: no assault on your record for defending yourself, but no mercy either; beaten,
  // they take back what is theirs and more (game.js battle loss), and the guards will hear of it
  const fight = () => { startNPCFight(g, [n], n.place, null, { caught: true }); return null; };
  return {
    who: n.name, sub: titleOf(n), text: `${CAUGHT_LINES[n.id] || `${n.name} grabs your wrist before you can pull away. "Thief! You'll pay for that!" They come at you.`}\n\n${sizeUp(g, foes, th)}`,
    opts: [
      { label: 'Fight', threat: th, fn: fight },
      { label: `Twist free and run (${Math.round(pf * 100)}%)`, fn: () => {
        CH.raiseSkill(c, 'stealth', 1);
        if (roll(pf)) { g.endTalk(); return { who: n.name, text: 'You wrench your arm free and are gone before they can grab you again. They are shouting ' + (lawful(n.place) ? 'for the guards behind you.' : 'after you as you go.'), opts: [bye('Run')] }; }
        return { who: n.name, sub: titleOf(n), text: 'Their grip only tightens. There is no getting away now.', opts: [{ label: 'Fight', threat: th, fn: fight }] };
      } },
    ],
  };
}

// ------------------------------------------------------------------ violence
function templateFor(n) {
  if (n.id === 'ainz' || n.id === 'momon') return ['ainz', 100];
  if (n.id === 'nabe') return ['shalltear', 63];
  if (n.id === 'gazef') return ['gazef', 32];
  if (n.id === 'climb') return ['climb', n.lvl || 14];
  if (n.fights && HUNT_FOES[n.fights]) return [n.fights, n.lvl || HUNT_FOES[n.fights].lvl]; // (sim/mentorhomes.js)
  if (n.role === 'undead_guard') return ['death_knight', 35];
  if (n.role === 'guard' || n.role === 'captain') return ['guard', n.lvl || 8];
  if (n.role === 'adventurer' || n.role === 'mercenary') return ['mercenary', n.lvl || 5];
  if (n.role === 'lizardman') return ['lizardman', n.lvl || 8];
  if (n.role === 'goblin_ally') return ['hobgoblin', n.lvl || 8];
  if (n.role === 'mage' || n.role === 'apothecary') return ['cultist', n.lvl || 6];
  return ['bandit', Math.max(1, n.lvl || 1)];
}
export function npcEnemy(n, t = 0, S = null) {
  if (n.traveler || (['frieren','rimuru','trap_trick','hellsing','gojo','sukuna'].includes(n.id) && S?.companions?.[n.id])) {
    const u = unitFromChar(n.traveler || S.companions[n.id],'enemy',{uid:n.id});
    u.npcRec=n; u.npcId=n.id;
    return u;
  }
  if (n.build) return rivalUnit(n, t); // someone with a real build fights as a character (rpg/rivals.js)
  if (TU.BUILDS[n.id]) return TU.unitFor(S || { t, canonGot: {} }, n, 'enemy'); // the teams who work jobs with you (sim/teamup.js)
  const [mid, lvl] = templateFor(n);
  const u = unitFromMonster(mid, 'enemy', { lvl, name: n.name });
  u.npcRec = n; u.npcId = n.id;
  // what this person carries of the story's equipment (data/treasure.js CANON_POCKETS), in place of what the
  // monster they fight as would have: Momon carries Momon's gear, not the Sorcerer King's
  if (TRE.CANON_POCKETS[n.id]) u.carries = [...TRE.CANON_POCKETS[n.id]];
  else if (mid !== n.id) u.carries = []; // Narberal fights like Shalltear, but she does not have Shalltear's lance
  if (!['ainz', 'shalltear', 'gazef', 'death_knight', 'guard', 'mercenary'].includes(mid)) { u.s.dmg = [1 + lvl, 3 + lvl * 1.5]; }
  return u;
}
// Coming up behind someone who hasn't seen you: lift their purse with a better chance, or strike first while they
// are off guard (an ambush: combat.js), or speak and let them turn round.
function unseen(g, n, ent) {
  if (OVERHAUL && teaches(n)) return { who: n.name, sub: 'Has not seen you', text: `${n.name} has their back to you and hasn't noticed you.`, opts: [ // (a mentor is challenged to their face, or not at all)
    { label: `Pick their pocket (${Math.round(pickChance(g, n, false, true) * 100)}%)`, fn: () => pickpocket(g, n, ent, false, true) },
    { label: 'Speak to them', fn: () => { g.talkTo(n, ent); return null; } }, bye('Leave them be')] };
  const foes = npcFightEnemies(g, [n]), th = g.threat(foes, [], { surprise: true });
  return {
    who: n.name, sub: 'Has not seen you', text: `${n.name} has their back to you and hasn't noticed you.`,
    opts: [
      ...(ownOf(g, n) ? [] : [{ label: `Pick their pocket (${Math.round(pickChance(g, n, false, true) * 100)}%)`, fn: () => pickpocket(g, n, ent, false, true) }]),
      { label: 'Attack from behind', attack: true, threat: th, fn: () => ({
        who: n.name, text: `Strike ${n.name} before they know you are there? ${warning(n.place)}\n\n${sizeUp(g, foes, th)}`,
        opts: [{ label: 'Yes, strike', threat: th, fn: () => { startNPCFight(g, [n], n.place, 'attacked', { surprise: true }); return null; } }, { label: 'No', fn: () => unseen(g, n, ent) }],
      }) },
      { label: 'Speak to them', fn: () => { g.talkTo(n, ent); return null; } },
      bye('Leave them be'),
    ],
  };
}
function attackOpt(g, n, ent) {
  if (OVERHAUL && teaches(n)) return challengeOpt(g, n, ent);
  const foes = npcFightEnemies(g, [n]), th = g.threat(foes);
  const mine = ownOf(g, n) ? `${n.name} is one of yours. This is no practice: they can be killed, and the others will remember it. ` : '';
  return { label: 'Attack', attack: true, threat: th, fn: () => ({
    who: n.name, text: `${mine}${n.role === 'hero' ? `You are about to attack ${n.name}. This is almost certainly suicide.` : `Attack ${n.name}? ${warning(n.place)}`}\n\n${sizeUp(g, foes, th)}`,
    opts: [{ label: 'Yes, attack', threat: th, fn: () => { startNPCFight(g, [n], n.place, 'attacked'); return null; } }, { label: 'No', fn: () => npcMenu(g, n, ent) }],
  }) };
}
// (the owner's rule) A mentor cannot be attacked or killed: they can be challenged (game/mentortalk.js challenge).
function challengeOpt(g, n, ent) {
  if (n.id === BRAIN && broken(g.S)) return { label: 'Challenge (he cannot draw his sword)', attack: true, off: true, fn: () => npcMenu(g, n, ent) };
  if (challengedToday(g.S, n)) return { label: 'Challenge (not again today)', attack: true, off: true, fn: () => npcMenu(g, n, ent) };
  const foe = n.mentor && !n.canon ? MT.standIn(n) : npcEnemy(n, g.S.t, g.S), th = g.threat([foe]), at = g.city ? g.city.region : g.placeAt?.();
  return { label: 'Challenge', attack: true, threat: th, fn: () => ({
    who: n.name, text: `${MT.challengeWords(g, n)}${lawful(at) && n.id !== BRAIN ? ' If anyone sees you start it, the guards will want a word.' : ''}\n\n${sizeUp(g, [foe], th)}`,
    opts: [{ label: 'Yes, challenge them', threat: th, fn: () => { MT.challenge(g, n, foe); return null; } }, { label: 'No', fn: () => npcMenu(g, n, ent) }],
  }) };
}
// Who would fight you if you started on these people: them, and up to three guards awake within 22 paces. A guard
// who had already half-noticed you is alert: an ambush does not catch them off guard.
export function npcFightEnemies(g, targets) {
  const S = g.S, pos = g.player.body.pos;
  const enemies = targets.map((n) => npcEnemy(n, S.t, S));
  const extra = g.entities.list.filter((e) => e.kind === 'npc' && e.state !== 'sleep' && ['guard', 'captain', 'undead_guard'].includes(S.npcs[e.npcId]?.role) && !targets.some((t) => t.id === e.npcId) && Math.hypot(e.body.pos.x - pos.x, e.body.pos.z - pos.z) < 22).slice(0, 3);
  for (const e of extra) { const u = npcEnemy(S.npcs[e.npcId], S.t, S); if ((e.notice || 0) >= 0.5) u.alert = true; enemies.push(u); }
  enemies.push(...hunterDefends(g, targets)); // (Hellsing, if he is near and they have done nothing to deserve it)
  return enemies;
}
// What you can tell before you start: their levels, who else would join in, and the danger to your side.
function sizeUp(g, foes, th, lead = 1) {
  foes = foes.map(u=>estimate(u,g.S.player,g.S.t));
  const m = g.settings.threatInfo || 'both', out = [];
  if (m !== 'danger') {
    out.push(foes.slice(0, lead).map((u) => `${u.name}: ${TH.levelText(u, true)}.`).join(' '));
    const more = foes.slice(lead);
    if (more.length) out.push(`${more.length === 1 ? `${more[0].name} is` : `${more.length} more guards are`} near enough to join in (${TH.groupLevelText(more)}).`);
  }
  if (m !== 'level' && th) out.push(`Danger to you${g.S.party.length ? ' and your companions' : ''}: ${th.danger.name}. In fights like this, ${th.danger.odds}. ${th.why}`);
  return out.join(' ');
}
// o.surprise: you struck before they knew you were there (an ambush: your side gets a free round, and they are
// off guard until their first turn)
export function startNPCFight(g, targets, place, verb, o = {}) {
  const S = g.S;
  if (OVERHAUL && targets.some((n) => teaches(n))) { // whatever started it, nobody dies who teaches
    const n = targets.find((x) => teaches(x));
    return MT.challenge(g, n, n.mentor && !n.canon ? MT.standIn(n) : npcEnemy(n, S.t, S), { theirs: !verb });
  }
  g.endTalk();
  const enemies = npcFightEnemies(g, targets);
  const victims = targets.filter((t) => !['guard', 'captain', 'undead_guard', 'hero'].includes(t.role));
  if (verb) for (const t of victims) g.crime('assault', place, t, `${verb} ${t.name}`, 60);
  const heroes = enemies.some((u) => ['ainz', 'shalltear', 'gazef', 'death_knight'].includes(u.mid));
  g.startBattle({
    enemies, title: (enemies.length > 1 ? `${enemies[0].name} and others` : enemies[0].name) + (o.asleep ? ' (caught asleep)' : o.surprise ? ' (caught unaware)' : ''), canFlee: !heroes,
    surprise: o.surprise ? 'ally' : null,
    meta: { lethal: heroes && !o.caught, npcFight: true, ...(o.caught ? { take: 0.6, caught: true } : {}) },
    onEnd: (res, battle) => {
      for (const u of battle.units) {
        if (!u.npcId) continue;
        const n = S.npcs[u.npcId];
        if (!n) continue;
        if (!u.alive) {
          g.npcDie(n.id, `Killed by ${S.player.name}`);
          g.wardKilled?.(n.id); // (Enri: the Tomb comes after you, and she is raised)
          if (n.race === 'lizardman' && ['greenclaw', 'smallfang', 'razortail', 'redeye', 'dragontusk'].includes(n.place)) g.setFlag('lake.killer', 1); // (sim/director.js lakeEmpty: who got there first)
          S.coin += Math.floor((n.gold || 0) * 0.6);
          if (!['guard', 'captain', 'undead_guard'].includes(n.role) || verb) g.crime('murder', n.place, null, `killed ${n.name}`, ['guard', 'captain'].includes(n.role) ? 400 : 250);
          else g.crime('murder', n.place, null, `killed ${n.name}`, 400);
          for (const o of Object.values(S.npcs)) if (o.place === n.place && o.alive && o.home === n.home && o.id !== n.id) remember(o, dayOf(S.t), `You killed ${n.name}`, { aff: -80, fear: 40 });
          g.chronicle(`${n.name} of ${g.placeLabel(n.place)} was killed by ${S.player.name}.`, n.place, { seen: true });
          if (n.unique || n.canon) g.setFlag('dead.' + n.id, 1);
          if (n.rival && S.teams[n.rival]) { S.teams[n.rival].truce = false; RV.note(S, n.rival, `You murdered ${n.name}`, [100, 0, 30]); }
        } else {
          remember(n, dayOf(S.t), 'You attacked me', { aff: -50, trust: -50, fear: 25 });
          if (n.rival && S.teams[n.rival]) { S.teams[n.rival].truce = false; RV.note(S, n.rival, `You attacked ${n.name} in the street`, [40, 0, 10]); }
        }
      }
      if (res.state === 'defeat' && (!heroes || o.caught) && (lawful(place) || enemies.some((u) => ['guard', 'captain', 'undead_guard'].includes(u.npcRec?.role)))) {
        // the guards drag you to the cells
        g.jail(Math.max(1, Math.ceil((S.bounty[place] || 100) / 150)), place);
      }
    },
  });
}

// ------------------------------------------------------------------ other conversations
// Attacking someone in their bed: a fight like any other, but you strike first. It is an ambush (rpg/combat.js
// opening): your side gets a full round before they move, and they wake off guard, so until their own first turn
// every blow against them lands like a sneak attack. Someone stronger than you is still stronger than you.
function sleepAttack(g, n, ent) {
  const foes = npcFightEnemies(g, [n]), th = g.threat(foes, [], { surprise: true });
  return {
    who: n.name,
    text: `Attack ${n.name} while they sleep? You get the first blows, and they wake off guard, but after that it is a fight like any other: if they are stronger than you, being asleep will not save them. ${warning(n.place)}\n\n${sizeUp(g, foes, th)}`,
    opts: [
      { label: 'Yes, attack', threat: th, fn: () => { ent.state = 'idle'; ent.lying = false; ent.doze = false; startNPCFight(g, [n], n.place, 'attacked', { surprise: true, asleep: true }); return null; } },
      { label: 'No', fn: () => sleeping(g, n, ent) },
    ],
  };
}
function sleeping(g, n, ent) {
  return {
    who: n.name, sub: 'Asleep', text: `${n.name} is asleep.`,
    opts: [
      { label: 'Wake them', fn: () => { const B = ownOf(g, n); if (!B?.made) remember(n, dayOf(g.S.t), 'Woke me up in the night', { aff: B ? -2 : -6 }); ent.state = 'idle'; ent.lying = false; ent.woke = 30; return npcMenu(g, n, ent); } },
      ...(ownOf(g, n) ? [] : [{ label: `Search their pockets (${Math.round(pickChance(g, n, true) * 100)}%)`, fn: () => pickpocket(g, n, ent, true) }]),
      ...(OVERHAUL && teaches(n) ? [] : [{ label: 'Attack them in their sleep', threat: g.threat(npcFightEnemies(g, [n]), [], { surprise: true }), fn: () => sleepAttack(g, n, ent) }]),
      bye('Leave them'),
    ],
  };
}

// Someone of your party whose mind the Downfall of Castle and Country has (game/mindcontrol.js): they can be talked to
// and given orders like anyone; there is no trust to win, and nothing to ask them to join.
const HOLLOW = [
  '"Yes."', '"Whatever you say." It is their voice. There is no weight behind it.', '"I am listening." They are. They would listen to you all day, standing exactly like that.',
  '"Where do you want me?"', 'They look at you when you speak, and stop looking when you stop.', '"I had something to do today," they say, and frown, and then the frown goes. "It does not matter."',
];
function controlled(g, id, text = null) {
  const S = g.S, c = S.companions[id], d = CH.derived(c), n = S.npcs[id], rec = n?.alive ? n : S.talkRecs?.[c.thrall.tomb || id], back = () => controlled(g, id), opts = [];
  opts.push({ label: 'Speak to them', fn: () => controlled(g, id, HOLLOW[Math.floor(Math.random() * HOLLOW.length)]) });
  if (rec && CV.hasTalk(g, rec)) talkOpt(g, rec, opts, { label: 'Back', fn: back });
  if (c.waitAt) opts.push({ label: 'Follow me again.', fn: () => { g.companionFollow(id); return controlled(g, id); } });
  else opts.push({ label: 'Wait here for me.', fn: () => { g.companionWait(id, 'here'); return { who: c.name, text: `${c.name} stops where they stand, and will not travel or fight with you until you come back for them.`, opts: [bye('Go')] }; } });
  opts.push({ label: `In battle: ${c.tactic === 'manual' ? 'I give the orders' : 'act on your own'} (switch)`, fn: () => { c.tactic = c.tactic === 'manual' ? 'auto' : 'manual'; return controlled(g, id, text); } });
  opts.push({ label: 'Let them go', fn: () => ({
    who: c.name, sub: 'Under your control', text: `Let ${c.name} go? The control ends here, and the Downfall of Castle and Country will never do this again. They will remember all of it${c.thrall.tomb ? ', and so will the Tomb' : ''}.`,
    opts: [{ label: 'Yes, let them go', fn: () => { g.dismiss(id); return null; } }, { label: 'No', fn: back }],
  }) });
  opts.push(bye('Let\'s keep moving'));
  return practised(g, { id, name: c.name, alive: true }, null, {
    who: c.name, sub: `${RACES[c.race].name} · ${CH.buildLabel(c)} · Lv ${CH.totalLevel(c)} · Under your control`,
    text: text || `${c.waitAt ? `Waiting for you at ${c.waitAt.place}. ` : ''}HP ${Math.round(c.hp)}/${d.maxHp} · MP ${Math.round(c.mp)}/${d.maxMp}.${c.pendingLevels ? ` ${c.name} can advance ${c.pendingLevels} level(s) — open the Party menu.` : ''}\n\n(The dress holds ${c.name}'s mind. They cannot come to trust you while it does, nor join you for good. It ends if they fall in a real fight, or your side is beaten in one.)`,
    opts,
  });
}
// One of the Tomb's people (or Zenberu Gugu), out on a piece of work with you (game/tombmission.js).
function atWork(g, id) {
  const S = g.S, c = S.companions[id], d = CH.derived(c), n = S.npcs[id], rec = n?.alive ? n : CV.talkRec(S, id, c.name), q = S.quests.find((x) => x.id === c.mission.q), back = () => atWork(g, id), opts = [];
  if (CV.hasTalk(g, rec)) talkOpt(g, rec, opts, { label: 'Back', fn: back });
  if (q && MIS.ofTomb(c.mission.id) && !g.tomb && !g.city && !S.abroad && Math.hypot(g.player.body.pos.x - q.spawn.x, g.player.body.pos.z - q.spawn.z) > 90) opts.push({ label: 'Go there now, through a Gate', fn: () => { MIS.gate(g, q); return null; } });
  opts.push({ label: `In battle: ${c.tactic === 'manual' ? 'I give the orders' : 'act on your own'} (switch)`, fn: () => { c.tactic = c.tactic === 'manual' ? 'auto' : 'manual'; return back(); } });
  opts.push({ label: 'Go home. We are not doing this.', fn: () => ({ who: c.name, text: `Send ${c.name} home? The work is left undone, and ${c.name} will trust you less for it.`, opts: [{ label: 'Yes, send them home', fn: () => { g.dismiss(id); return null; } }, { label: 'No', fn: back }] }) });
  opts.push(bye('Let\'s keep moving'));
  return practised(g, { id, name: c.name, alive: true }, null, {
    who: c.name, sub: withTrust(S, rec, `${RACES[c.race].name} · Lv ${CH.totalLevel(c)} · With you for a piece of work`),
    text: `HP ${Math.round(c.hp)}/${d.maxHp} · MP ${Math.round(c.mp)}/${d.maxMp}.${q ? `\n\n${q.title}: ${q.desc} (In ${q.place}, by ${fmtDate(q.deadline)}, ${fmtClock(q.deadline)}.)` : ''}`,
    opts,
  });
}
function companion(g, id) {
  const S = g.S, c = S.companions[id];
  if (!c) return { who: '?', text: '', opts: [bye()] };
  if (c.thrall) return controlled(g, id);
  if (c.mission) return atWork(g, id);
  const d = CH.derived(c);
  const n = S.npcs[id];
  // someone you made, or of your guild or your lair, out with you: they have words for you too (the wordless, and guests with a
  // conversation of their own, aside)
  const rec = recordOf(S, id), B = bondOf(S, rec), home = () => companion(g, id), GUEST = ['rudeus', 'rimuru', 'frieren', 'trap_trick', 'hellsing', 'gojo', 'sukuna'].includes(id);
  const says = B && !GUEST && !rec.silent && !c.beast;
  return practised(g, rec, null, {
    who: c.name, sub: withTrust(S, n, `${RACES[c.race].name} · ${CH.buildLabel(c)} · Lv ${CH.totalLevel(c)}${B?.made ? ` · ${B.by === 'you' ? 'Made by you' : `Made by ${B.by}`}` : ''}`),
    text: `${says ? `${TALK.greetLine(S, rec, talkEnv(g))}\n\n` : ''}${c.waitAt ? `Waiting for you at ${c.waitAt.place}. ` : ''}${n?.romance ? `${ROMANCE_STAGE[n.romance]}. ` : ''}HP ${Math.round(c.hp)}/${d.maxHp} · MP ${Math.round(c.mp)}/${d.maxMp}.${c.pendingLevels ? ` ${c.name} can advance ${c.pendingLevels} level(s) — open the Party menu.` : ''}${S.hires[id] ? ` Paid ${fmtCoins(S.hires[id].wage)} each morning.` : ''}${c.karma > 150 && S.player.karma < -150 && !PER.hasTrait(c, 'loyal') && !PER.hasTrait(c, 'devoted') ? `\n\n${c.name} has been looking at you differently lately.` : ''}${c.traits?.length ? `\n\n${c.traits.map((t) => PER.PERSONA[t]?.name).filter(Boolean).join(', ')}.` : ''}${c.personality ? ` ${c.personality}` : ''}`,
    opts: [
      ...(id==='rudeus' && n?[{label:'Talk to Rudeus · Magic Armor',fn:()=>greyratTalk(g,n,null)}]:[]),
      ...(id==='rimuru' && n ? [{label:'Talk to Rimuru',fn:()=>tempestTalk(g,n,null)},
        ...(CH.totalLevel(c)>=5?[{label:'Switch form',fn:()=>{c.preferHuman=c.preset==='rimuru';appearance(n,c,c.preferHuman);g.entities.syncCompanions();}}]:[])]:[]),
      ...(id==='frieren' && n ? [{label:'About your travels…',fn:()=>scholarTalk(g,n,null,{label:'Back',fn:()=>companion(g,id)})}] : []),
      ...(id === 'trap_trick' && n ? [{ label: 'Talk to her…', fn: () => trickTalk(g, n, null, { label: 'Back', fn: () => companion(g, id) }) }] : []),
      ...(id === 'hellsing' && n ? [{ label: 'Talk to him…', fn: () => hunterTalk(g, n, null, { label: 'Back', fn: () => companion(g, id) }) }] : []),
      ...(n && id !== 'hellsing' && CV.hasTalk(g, n) ? (() => { const o = []; talkOpt(g, n, o, { label: 'Back', fn: () => companion(g, id) }); return o; })() : []),
      ...(says ? [{ label: 'Tell me about yourself.', fn: () => ({ who: c.name, sub: rec.title || '', text: about(g, rec), opts: [{ label: 'Back', fn: home }] }) }] : []),
      ...(says && TALK.willChat(rec, S) ? [{ label: 'How are things?', fn: () => smallTalk(g, rec, null, home) }] : []),
      ...(c.waitAt ? [{ label: 'Follow me again.', fn: () => { g.companionFollow(id); return companion(g, id); } }]
        : [{ label: 'Wait here for me.', fn: () => { g.companionWait(id, 'here'); return { who: c.name, text: `"I'll be right here." ${c.name} will not travel or fight with you until you come back for them.`, opts: [bye('Go')] }; } },
          ...((g.canSendHome ? g.canSendHome() : S.house) ? [{ label: 'Go home and wait for me there.', fn: () => { g.companionWait(id, 'home'); return { who: c.name, text: '"See you at home."', opts: [bye('Go')] }; } }] : [])]),
      { label: `In battle: ${c.tactic === 'manual' ? 'I give the orders' : 'act on your own'} (switch)`, fn: () => { c.tactic = c.tactic === 'manual' ? 'auto' : 'manual'; return companion(g, id); } },
      ...(n && n.romance ? romanceOpts(g, n, null, 'companion') : []),
      { label: 'Part ways here', fn: () => { g.dismiss(id); if (n) n.aff = Math.max(n.aff, 10); return null; } },
      bye('Let\'s keep moving'),
    ],
  });
}

// What the temple's offering box takes: copper for each point of karma, and the gifts offered (50c up to 250 gold).
// Gold buys a name back up only so far: no gift lifts your karma past DONATION_CAP, and at or past it a gift buys none
// (the temple's standing still rises); a good name beyond that is earned. The marks a single gift can bring you up to:
// Neutral's lowest (rpg/character.js karmaLabel), then the cap.
export const DONATION_RATE = 25;
export const DONATION_CAP = 100;
export const DONATIONS = [50, 500, 2500, 5000, 10000, 25000];
const KARMA_MARKS = [-149, DONATION_CAP];
// An altar: the temple's, where the priest who keeps it may or may not be in at the moment, or the old one in the
// crypt under E-Rantel's cemetery, which belongs to nobody the temple would own.
function altar(g, at) {
  const S = g.S;
  const temple = at && Object.values(g.world.plan.buildings).find((b) => b.kind === 'temple' && at.x >= b.bbox[0] && at.x <= b.bbox[3] && at.z >= b.bbox[2] && at.z <= b.bbox[5] && at.y >= b.oy);
  if (at && !temple) return darkAltar(g);
  // the priests of this temple who are in it now, awake (sim/npcs.js: the temple schedule keeps them at the altar
  // from five in the morning till half past nine at night)
  const priests = Object.values(S.npcs).filter((n) => n.alive && n.role === 'priest' && temple && (n.home === temple.id || workOf(n).startsWith(temple.id + ':')));
  // with no place given (a test's stub game), the altar is the temple's, its priest in attendance
  const here = !at ? { name: 'The priest', mem: [], stub: true } : priests.find((n) => { const e = g.entities.npc.get(n.id); return e && e.state !== 'sleep' && Math.hypot(e.body.pos.x - at.x, e.body.pos.z - at.z) < 14; });
  const fiance = Object.values(S.npcs).find((n) => n.romance === 3 && n.alive);
  const opts = [];
  if (fiance) {
    const label = `Hold your wedding with ${fiance.name} (${fmtCoins(500)}: the priest, the feast, the rings)`;
    if (here) opts.push({ label, off: S.coin < 500, fn: () => wedding(g, fiance) });
    else opts.push({ label: `${label}: there is no priest here to marry you`, off: true, fn: () => null });
  }
  // the temple's orphans (rpg/family.js), for anyone with a home to give one
  if (here) opts.push({ label: 'Ask about the orphans the temple keeps', fn: () => orphanage(g, temple, { label: 'Back', fn: () => altar(g, at) }) });
  // (a co-op world: praying takes no time there, so once a day: docs/ONLINE.md Time)
  const prayed = prayedToday(g);
  opts.push({ label: prayed ? 'Pray for a while (you have prayed today)' : 'Pray for a while (30 min)', off: prayed, fn: () => { if (prayedToday(g, true)) return null; g.advanceTime(1800); const c = pc(g); if (RACES[c.race].undead) return { who: 'Altar of the Four', text: 'The holy symbols seem to press against your skin like a hand pushing you away. Nothing answers you.', opts: [bye('Leave')] }; c.mp = Math.min(CH.derived(c).maxMp, c.mp + 5); CH.addKarma(c, 1); return { who: 'Altar of the Four', text: 'You kneel. For a while, the noise of the world falls away.', opts: [bye('Rise')] }; } });
  // Gifts to the temple, from a few coppers to a fortune, all at the one rate (DONATION_RATE copper a point of karma) but
  // never past DONATION_CAP, and the gift that would bring your name up to the next mark in one go.
  const c = pc(g), gain = (amt) => Math.max(0, Math.min(Math.floor(amt / DONATION_RATE), Math.floor(DONATION_CAP - c.karma)));
  const give = (amt) => () => {
    if (S.coin < amt) return null;
    const before = CH.karmaLabel(c.karma), got = gain(amt);
    S.coin -= amt; CH.addKarma(c, got); g.factionRep('temple', amt / 50);
    if (here && !here.stub) remember(here, dayOf(S.t), 'Gave to the temple', { aff: amt >= 5000 ? 10 : amt >= 500 ? 4 : 1 });
    const after = CH.karmaLabel(c.karma);
    const text = (here ? `${here.name} murmurs a blessing as the coins drop into the offering box.` : 'The coins drop into the offering box. Nobody is here to see it but the Four.')
      + (got ? `\n\nKarma ${Math.round(c.karma)} (${after})${after !== before ? `: you are counted ${after} now, no longer ${before}.` : '.'}${c.karma >= DONATION_CAP ? ` That is as far as gold will take your name; past ${DONATION_CAP} it is earned.` : ''}`
        : `\n\nThe temple thanks you, but no gold buys a name past karma ${DONATION_CAP}: yours is ${Math.round(c.karma)}, and only deeds will raise it now.`);
    return { who: 'Altar of the Four', text, opts: [{ label: 'Give more', fn: () => altar(g, at) }, bye('Leave')] };
  };
  const mark = KARMA_MARKS.find((k) => k > c.karma);
  if (mark != null) {
    const amt = Math.ceil((mark - c.karma) * DONATION_RATE);
    const what = mark === DONATION_CAP ? `reach karma ${DONATION_CAP}, the most gold can buy` : `be counted ${CH.karmaLabel(mark)}`;
    opts.push({ label: `Give what it takes to ${what}: ${fmtCoins(amt)} (+${gain(amt)} karma)`, off: S.coin < amt, fn: give(amt) });
  }
  for (const amt of DONATIONS) { const k = gain(amt); opts.push({ label: `Donate ${fmtCoins(amt)} to the temple (${k ? `+${k} karma` : `no karma past ${DONATION_CAP}`})`, off: S.coin < amt, fn: give(amt) }); }
  opts.push(bye('Leave'));
  const who = here ? `${here.name} tends the candles nearby.` : priests.length ? 'The priest is not here just now.' : '';
  return { who: 'Altar of the Four Great Gods', text: `Candles burn before the symbols of the Four: Fire, Water, Wind and Earth.${who ? ' ' + who : ''}\n\nYour karma: ${Math.round(c.karma)} (${CH.karmaLabel(c.karma)}). You have ${fmtCoins(S.coin)}. Gifts raise karma up to ${DONATION_CAP}, no further; a better name than that is earned.`, opts };
}
// (a co-op world) Whether you have prayed at an altar today; mark: you pray now.
function prayedToday(g, mark = false) {
  const S = g.S;
  if (!S.coop) return false;
  const day = dayOf(S.t);
  if (S.prayedDay === day) return true;
  if (mark) S.prayedDay = day;
  return false;
}
function darkAltar(g) {
  const c = pc(g), undead = RACES[c.race].undead;
  const pray = () => {
    if (prayedToday(g, true)) return { who: 'Crypt altar', text: 'You have prayed today already.', opts: [bye('Leave')] };
    g.advanceTime(1800);
    if (undead) { c.mp = Math.min(CH.derived(c).maxMp, c.mp + 10); return { who: 'Crypt altar', text: 'Something down here answers you. The cold settles into your bones like a welcome, and your strength returns.', opts: [bye('Rise')] }; }
    return { who: 'Crypt altar', text: 'You kneel on the cold stone. Nothing answers, and you find you are glad of it.', opts: [bye('Rise')] };
  };
  return { who: 'Crypt altar', text: 'An old stone altar in the dark under the mausoleum, its top stained brown. Whoever prayed here last was not praying to the Four.', opts: [{ label: 'Kneel and pray (30 min)', fn: pray }, bye('Leave')] };
}

// ------------------------------------------------------------------ romance
// Stages: 1 courting, 2 lovers, 3 engaged, 4 married. Each step needs affection and trust,
// time spent together, and a heart that is willing (karma and what you are both matter).
export const ROMANCE_STAGE = { 1: 'Courting', 2: 'Lovers', 3: 'Engaged to be married', 4: 'Married' };
const NO_ROMANCE = new Set(['child', 'undead_guard', 'hero']);
export function canRomance(g, n) {
  // not your own family (your children, brothers and sisters, the parent you went on from), nor anyone married to them
  return n && n.alive && !NO_ROMANCE.has(n.role) && !n.family && !n.parentOf && !n.wed && (!n.guildNPC || PER.hasTrait(g.S.companions[n.id], 'devoted')) && n.id !== 'player';
}
function partnerOf(g, except) { return Object.values(g.S.npcs).find((x) => x.romance >= 2 && x.alive && x.id !== except); }
function heartChance(g, n, base) {
  const S = g.S;
  let p = base + CH.mod(CH.effAttrs(pc(g)).cha) * 0.06 + (n.aff - 50) * 0.008 + (n.trust - 40) * 0.005;
  const gap = Math.abs((pc(g).karma || 0) - (n.karma || 0));
  if (gap > 300) p -= 0.2; // a saint and a monster rarely fall in love
  // seen for a monster (sim/monsterview.js): the kind and the drawn are easier to win, the wary harder, the afraid hardest
  if (n.race !== pc(g).race) p += { kind: 0.08, drawn: 0.05, wary: g.acceptance() === 'shunned' ? -0.1 : -0.18, panic: -0.3, fight: -0.3 }[g.monsterReaction(n).react] || 0;
  if (PER.hasTrait(S.companions[n.id], 'devoted')) p = 0.95; // written to love you
  return clamp(p, 0.03, 0.95);
}
function romanceOpts(g, n, ent, where) {
  const S = g.S;
  if (!canRomance(g, n)) return [];
  const day = dayOf(S.t);
  const back = { label: 'Back', fn: () => (where === 'companion' ? companion(g, n.id) : npcMenu(g, n, ent)) };
  const out = [];
  const st = n.romance || 0;
  const rival = partnerOf(g, n.id);
  if (!st) {
    if (n.aff < 45 || n.trust < 30) return [];
    const p = heartChance(g, n, 0.35);
    out.push({ label: `Ask ${n.name} to spend some time with you (${Math.round(p * 100)}%)`, off: n.flirted === day, fn: () => {
      n.flirted = day;
      CH.raiseSkill(pc(g), 'persuasion', 1);
      if (!roll(p)) { remember(n, day, 'Turned down your advances', { aff: -2 }); return { who: n.name, text: `${n.name} smiles, but shakes their head. "I like you. Just... not like that. Not yet, anyway."`, opts: [back] }; }
      n.romance = 1; g.sfx?.('heart');
      if (rival) { remember(rival, day, `Heard you were courting ${n.name}`, { aff: -15, trust: -25 }); g.journal(`${rival.name} will hear that you are courting ${n.name}. They will not be pleased.`); }
      remember(n, day, 'We started courting', { aff: 5 });
      jealousy(g, n, day, 'courting');
      g.journal(`You are courting ${n.name}.`, true);
      return { who: n.name, text: `${n.name} looks surprised, then pleased. "...I'd like that."`, opts: [back] };
    } });
    return out;
  }
  // spend time together: once a day
  const outings = [
    ['Take a walk together', 0, 1.5], ['Share a meal and a drink (15 copper)', 15, 2], ['Spend the evening together (40 copper)', 40, 4],
  ];
  for (const [label, cost, hours] of outings) {
    if (cost === 40 && hourOf(S.t) < 17) continue;
    out.push({ label, off: n.dated === day || S.coin < cost, fn: () => {
      if (n.dated === day) return { who: n.name, text: '"We already saw each other today. Tomorrow?"', opts: [back] };
      S.coin -= cost; n.dated = day;
      g.advanceTime(hours * HOUR);
      const gain = Math.round(2 + hours * 1.5);
      remember(n, day, 'We spent time together', { aff: gain, trust: gain - 1 });
      const lines = ['You talk about nothing in particular, and the time goes quickly.', 'They tell you about their family, and listen to you about yours — or what you are willing to say of it.', 'You laugh more than you have in a long while.', 'For a few hours, the New World feels like home.'];
      return { who: n.name, text: lines[(day + hours) % lines.length] + ` (affection +${gain}, trust +${gain - 1})`, opts: [back] };
    } });
  }
  if (st === 1) {
    const ready = n.aff >= 75 && n.trust >= 60;
    const p = heartChance(g, n, 0.55);
    out.push({ label: ready ? `Tell ${n.name} how you feel (${Math.round(p * 100)}%)` : `Tell ${n.name} how you feel (not yet: needs affection 75 and trust 60 — now ${n.aff}/${n.trust})`, off: !ready, fn: () => {
      if (!roll(p)) { remember(n, day, 'You confessed; I was not ready', { trust: -4 }); return { who: n.name, text: `"I... need more time." ${n.name} squeezes your hand anyway.`, opts: [back] }; }
      n.romance = 2; g.sfx?.('heart');
      if (rival) { rival.romance = 0; remember(rival, day, `Left me for ${n.name}`, { aff: -40, trust: -40 }); g.journal(`You have left ${rival.name}.`); }
      remember(n, day, 'Told each other how we feel', { aff: 6, trust: 6 });
      g.journal(`You and ${n.name} are together now.`, true);
      return { who: n.name, text: `"Me too. For a while now." ${n.name} laughs, a little embarrassed.`, opts: [back] };
    } });
  }
  if (st === 2) {
    const ready = n.aff >= 90 && n.trust >= 80;
    const p = heartChance(g, n, 0.6);
    out.push({ label: ready ? `Ask ${n.name} to marry you (a ring: ${fmtCoins(200)}) (${Math.round(p * 100)}%)` : `Ask ${n.name} to marry you (not yet: needs affection 90 and trust 80 — now ${n.aff}/${n.trust})`, off: !ready || S.coin < 200, fn: () => {
      S.coin -= 200;
      if (!roll(p)) { remember(n, day, 'Asked me to marry; I said not yet', { trust: -3 }); return { who: n.name, text: `"Ask me again. Someday. Not now." They press the ring back into your palm. (You keep the ring's price — you can sell it back for nothing, so it is gone.)`, opts: [back] }; }
      n.romance = 3; g.sfx?.('heart');
      g.journal(`${n.name} said yes. Hold the wedding at any temple altar.`, true);
      remember(n, day, 'We are engaged', { aff: 8, trust: 8 });
      return { who: n.name, text: `"Yes. Yes, of course." Find a temple altar and a priest to wed you.`, opts: [back] };
    } });
  }
  if (st === 4) for (const h of g.homes()) if (n.home !== h.id) out.push({ label: `Come live with me ${h.land ? 'at the manor on my land' : 'in our home'}.`, fn: () => { g.spouseMoveIn(n, h.id); return { who: n.name, text: h.land ? '"Out there? Fields, and a house of our own, and nobody\'s walls but ours. I\'ll pack tonight."' : '"I\'ll pack tonight."', opts: [back] }; } });
  if (st >= 4 && !n.inParty) out.push({ label: 'Come with me on the road.', fn: () => { const err = g.recruit(n, 0); return { who: n.name, text: err || '"Try and stop me."', opts: [back] }; } });
  if (st >= 4 && S.spouse === n.id) out.push(...childTalk(g, n, back));
  out.push({ label: st >= 4 ? 'We should separate.' : 'End things between us', fn: () => ({ who: n.name, text: `Are you sure? ${n.name} will not forget it.`, opts: [
    { label: 'Yes, end it', fn: () => { n.romance = 0; remember(n, day, 'You ended our relationship', { aff: -35, trust: -30 }); if (S.spouse === n.id) S.spouse = null; g.journal(`You and ${n.name} are no longer together.`); return { who: n.name, text: '"...I see."', opts: [bye('Leave')] }; } },
    back] }) });
  return out;
}
// Jealous companions (data/personality.js) take it badly when you court or marry someone else.
export function jealousy(g, n, day, what) {
  const S = g.S;
  for (const [id, c] of Object.entries(S.companions || {})) {
    const m = S.npcs[id];
    if (id === n.id || !m || !PER.hasTrait(c, 'jealous')) continue;
    remember(m, day, `You ${what === 'married' ? 'married' : 'started courting'} ${n.name}`, { aff: -15 });
    g.journal(`${c.name} heard that you ${what === 'married' ? 'married' : 'are courting'} ${n.name}, and goes quiet with you. (Jealous: −15 affection)`);
  }
}
// ------------------------------------------------------------------ children (rpg/family.js)
// With your spouse: deciding to try for a child, and how the one on the way is coming along.
function childTalk(g, n, back) {
  const S = g.S, F = S.family || {}, E = F.expecting, day = dayOf(S.t);
  if (E) {
    const left = Math.max(0, E.due - day), mine = E.carrier === 'player';
    return [{ label: mine ? 'About the baby...' : 'How are you feeling?', fn: () => ({ who: n.name, text: mine
      ? `${n.name} puts a hand on yours. "${left > 20 ? 'It\'s early yet. Eat something.' : left > 10 ? 'You\'re showing now. I keep wanting to carry everything for you.' : 'Any day now. I\'ve asked at the temple; someone will come.'}" (${left} day${left === 1 ? '' : 's'} to go)`
      : `"${left > 20 ? 'Tired. Hungry. Happy, mostly.' : left > 10 ? 'It kicks. Here, feel.' : 'Any day now. Don\'t go far, will you?'}" (${left} day${left === 1 ? '' : 's'} to go)`, opts: [back] }) }];
  }
  if (F.trying) return [{ label: 'Let\'s wait on children for now.', fn: () => { F.trying = false; return { who: n.name, text: '"All right. There\'s time."', opts: [back] }; } }];
  return [{ label: 'Let\'s have a child.', fn: () => {
    const c = g.familyCan();
    if (c.why) return { who: n.name, text: `${n.name} is quiet a while. "${c.why}"\n\nAny temple of the Four keeps orphans who need a home: ask at the altar.`, opts: [back] };
    if (n.aff < 80) return { who: n.name, text: `"Not yet. Ask me again when you are home more." (Needs affection 80 — now ${n.aff}.)`, opts: [back] };
    S.family ||= { children: [] }; S.family.trying = true;
    remember(n, day, 'We decided to have a child', { aff: 3 });
    return { who: n.name, text: `${n.name} laughs, and then does not. "Yes. Let's."\n\nEach night the two of you sleep at home together, there is a chance (${Math.round(FAM.CONCEIVE * 100)}%).`, opts: [back] };
  } }];
}
// Talking to a child of yours.
const aOf = (w) => (/^(from|of) /.test(w) ? w : `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`); // "an adventurer", "a farmer", "from the town"
function childMenu(g, n, ent) {
  const S = g.S, day = dayOf(S.t), st = FAM.stageOf(n, day), sp = S.spouse && S.npcs[S.spouse];
  const parent = n.sibling ? S.player.name.split(' ')[0] : n.grand ? (S.player.sex === 'f' ? 'Grandmother' : 'Grandfather') : S.player.sex === 'f' ? 'Mother' : 'Father', home = () => childMenu(g, n, ent);
  const grown = st === 'adult', mate = n.wed && S.npcs[n.wed], suitor = n.suitor && S.npcs[n.suitor];
  const back = { label: 'Back', fn: home };
  n.met = true;
  const first = n.name.split(' ')[0], they = n.sex === 'f' ? 'she' : 'he';
  const opts = [];
  opts.push({ label: st === 'baby' || st === 'child' ? `How is ${first} doing?` : '"How are you doing?"', fn: () => ({ who: n.name, sub: titleOf(n), text: `${n.name}: ${RACES[n.race]?.name.toLowerCase() || 'child'}, ${FAM.ageText(n, day)}${n.adopted ? ', taken home from the temple' : ''}. ${FAM.STAGE_NAME[st]}.${st === 'youth' || grown ? ` Level ${n.lvl || 1} ${CLASSES[n.trade]?.name.toLowerCase() || 'fighter'}; ${they} could train with you, or come along on the road.` : ''}${grown ? ` ${LIFE.ageLabel(n, day)} years old${n.old ? ', and grey' : ''}.` : ''}${n.grand ? ` The child of ${(S.npcs[n.parents?.[0]]?.name || 'your child')}${S.npcs[n.parents?.[1]] ? ` and ${S.npcs[n.parents[1]].name}` : ''}.` : ''}${n.craft ? (n.craft.retired ? ` Once ${aOf(n.craft.title.toLowerCase())}, and given it up now.` : ` ${n.craft.done ? `${aOf(n.craft.title.toLowerCase())[0].toUpperCase()}${aOf(n.craft.title.toLowerCase()).slice(1)}` : `Apprenticed to ${S.npcs[n.craft.master]?.name || 'a master'}`}, in ${g.placeLabel(n.craft.place)}.`) : ''}${mate ? ` Married to ${mate.name}, in ${g.placeLabel(mate.place)}.` : suitor ? ` Walking out with ${suitor.name}, and waiting for your blessing.` : n.out === 'guild' ? ' Living at the copper inn in E-Rantel, and working from the Adventurers\' Guild.' : ''}${g.grandkids?.().some((x) => x.parents?.includes(n.id)) ? ` Children: ${g.grandkids().filter((x) => x.parents?.includes(n.id)).map((x) => x.name.split(' ')[0]).join(', ')}.` : ''}${n.expecting ? ' Expecting a child.' : ''} Affection ${Math.round(n.aff)}.`, opts: [back] }) });
  const [label, hours, gain] = st === 'baby' ? [`Hold ${n.sex === 'f' ? 'her' : 'him'} a while (15 min)`, 0.25, 4] : st === 'child' ? ['Play together (1 hour)', 1, 5] : grown ? ['Spend the evening together (2 hours)', 2, 3] : ['Train together in the yard (2 hours)', 2, 4];
  opts.push({ label, off: n.played === day, fn: () => {
    if (n.played === day) return { who: n.name, text: `${first} has had enough of you for one day.`, opts: [back] };
    n.played = day; g.advanceTime(hours * HOUR);
    n.aff = Math.min(100, n.aff + gain); n.trust = Math.min(100, (n.trust || 0) + gain);
    if (sp && sp.home === n.home) sp.aff = Math.min(100, sp.aff + 1);
    let more = '';
    if (st === 'youth' || grown) { n.trained = (n.trained || 0) + 1; if (n.trained % 3 === 0 && (n.lvl || 1) < 10) { n.lvl = (n.lvl || 1) + 1; n.recruit = { cls: n.trade || 'fighter', lvl: n.lvl }; more = ` ${first} is level ${n.lvl} now.`; } }
    return { who: n.name, text: FAM.childSays(n, st, day, 'together', parent, sp?.name) + ` (affection +${gain})` + more, opts: [back] };
  } });
  // grown: who they marry, and where they live (game.js grownDaily, wedChild, childLeaves, childHome)
  if (grown && suitor) opts.unshift({ label: `About ${suitor.name}... (${Math.max(1, FAM.ANSWER_DAYS - (day - n.asked))} days to answer)`, fn: () => ({
    who: n.name, sub: titleOf(n), text: `"${suitor.name}." ${first} says the name as if it settled everything. "${suitor.sex === 'f' ? 'She' : 'He'}'s ${aOf((suitor.title || ROLE_INFO[suitor.role]?.title || 'from the town').toLowerCase().replace(/^the /, ''))}, in ${g.placeLabel(suitor.place)}. We want to marry. Will you give us your blessing?"`,
    opts: [
      { label: '"You have my blessing."', fn: () => { const m = g.wedChild(n, true); return { who: n.name, text: m ? `${first} throws both arms around you. There is a wedding at the temple three days later, and ${m.name}'s people and yours drink to them both. ${first} goes to live in ${m.name}'s house in ${g.placeLabel(m.place)}.` : 'Something has changed; there is no wedding.', opts: [bye('Go')] }; } },
      { label: '"No. Not them."', fn: () => { g.refuseMatch(n); return { who: n.name, text: `${first} stares at you. "...Fine." ${they[0].toUpperCase() + they.slice(1)} walks out, and does not come back until after dark.`, opts: [bye('Leave')] }; } },
      { label: '"Let me think about it."', fn: home },
    ],
  }) });
  if (grown && !n.grand && !n.wed && !n.suitor && !n.out && !n.inParty) opts.push({ label: '"It\'s time you had a place of your own."', fn: () => ({ who: n.name, text: `"I know." ${first} has been thinking about it too. "The copper inn in E-Rantel, and the Guild. Just for a start."`, opts: [
    { label: '"Go on, then."', fn: () => { g.childLeaves(n, 'sent'); return { who: n.name, text: `${first} is packed by evening. At the door ${they} hugs you hard, once, and goes.`, opts: [bye('Go')] }; } },
    { label: '"Not yet."', fn: home },
  ] }) });
  if (grown && n.out === 'guild' && !n.inParty) opts.push({ label: '"Come home."', fn: () => { const err = g.childHome(n); return { who: n.name, text: err || `"...All right. I missed the cooking." ${first} goes back to the house.`, opts: [back] }; } });
  if (grown && mate) opts.push({ label: `How is ${mate.name}?`, fn: () => ({ who: n.name, text: mate.alive ? `"Well. Busy. ${mate.sex === 'f' ? 'She' : 'He'} sends you ${n.aff >= 50 ? 'love' : 'regards'}." ${first} smiles. "You should come to supper."` : `"Dead." ${first} says it flatly. "You know that."`, opts: [back] }) });
  if (!grown && !n.sibling && !n.grand) opts.push({ label: `Call ${n.sex === 'f' ? 'her' : 'him'} something else.`, fn: () => {
    const taken = g.children().map((k) => k.name.split(' ')[0]);
    const sur = n.name.split(' ').slice(1).join(' ');
    return { who: n.name, text: `${first}... or?`, opts: [
      ...FAM.nameChoices(n.sex, hashStr(n.id) + day, 6, taken).map((nm) => ({ label: nm, fn: () => { n.name = nm + (sur ? ' ' + sur : ''); g.journal(`You call your ${n.sex === 'f' ? 'daughter' : 'son'} ${nm} now.`); return home(); } })),
      { label: `Keep ${first}`, fn: home },
    ] };
  } });
  if (S.inv.some((s) => ['food', 'consumable', 'material'].includes(ITEMS[s.id]?.type) || ITEMS[s.id]?.use?.food || TL.isClothing(s.id))) opts.push({ label: `Give ${n.sex === 'f' ? 'her' : 'him'} something`, fn: () => giftMenu(g, n, ent) });
  if ((st === 'youth' || grown) && !n.inParty) opts.push({ label: 'Come with me on the road.', fn: () => {
    if (n.aff < 50) return { who: n.name, text: `"With you? You're never even here." (Needs affection 50 — now ${Math.round(n.aff)}.)`, opts: [back] };
    const err = g.recruit(n, 0);
    return { who: n.name, text: err || `"Really? I'll get my things!" ${first} is out of the door before you can change your mind.`, opts: [back] };
  } });
  opts.push(bye('Leave'));
  return { who: n.name, sub: withTrust(S, n, `${titleOf(n)} · ${FAM.STAGE_NAME[st]}`), text: FAM.childSays(n, st, day, 'greet', parent, sp?.name), opts };
}
// The orphans a temple keeps (at its altar, with a priest in): take one home.
function orphanage(g, temple, back) {
  const S = g.S, day = dayOf(S.t);
  const list = FAM.orphans(temple?.id || 'temple', day, S.family?.adopted || []);
  if (!list.length) return { who: 'The priest', text: '"Every child we had has found a home this week. Come back another time."', opts: [back] };
  const note = !S.house ? '\n\nYou have no home to take a child to.' : g.children().length >= FAM.MAX_CHILDREN ? '\n\nYour house is full of children already.' : '';
  return {
    who: 'The priest', text: `"The Four see that none of them go hungry, but a child needs more than bread. A donation of ${fmtCoins(FAM.ADOPT_FEE)} to the temple, and a home: that is all we ask."${note}`,
    opts: [
      ...list.map((o) => {
        const st = FAM.stageOf({ born: day - o.age }, day);
        return { label: `${o.name}, a ${o.sex === 'f' ? 'girl' : 'boy'} of ${o.age} days (${FAM.STAGE_NAME[st].toLowerCase()})`, off: !S.house || S.coin < FAM.ADOPT_FEE, fn: () => {
          const k = g.adoptChild(o);
          if (typeof k === 'string') return { who: 'The priest', text: k, opts: [back] };
          return { who: 'The priest', text: `The priest writes in the temple's book and blows on the ink. "${k.name}. May the Four keep you both." ${o.name} holds your hand all the way to the door.\n\n${k.name} will be waiting at home.`, opts: [bye('Leave')] };
        } };
      }),
      back,
    ],
  };
}

// Your land's people: their work, their family, and (the steward) how the land stands.
function landOptions(g, n, ent, opts) {
  const S = g.S, E = S.estate, back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (!E) return;
  const lord = S.player.sex === 'f' ? 'my lady' : 'my lord';
  opts.push({ label: 'How is the work?', fn: () => {
    let t;
    if (E.unpaid) t = `"Nobody works till the wages are paid, ${lord}. That was the bargain."`;
    else if (n.title === 'Steward') t = `"I ${TEN.jobText(n)}. The rest of them do the real work."`;
    else if (n.title === 'Housekeeper') t = `"I ${TEN.jobText(n)}. Somebody has to, with all of you tramping in and out."`;
    else if (!n.job) t = `"There's no work for me just now, ${lord}: every building that wants hands has them. I keep the cottage and help where I can."`;
    else t = `"I ${TEN.jobText(n)}. Eight hours, and a bowl of something at the end of it."`;
    if (n.injuredTill > S.t) t += ' "Slower than I was, with this arm. It\'s mending."';
    return { who: n.name, text: t, opts: [back] };
  } });
  const kin = TEN.folkOf(S).filter((m) => m !== n && m.land?.family && m.land.family === n.land?.family);
  if (kin.length) opts.push({ label: 'Tell me about your family.', fn: () => {
    const said = kin.map((m) => `${GS.refer(m, GS.relation(n, m, g.world.plan))}, who ${TEN.jobText(m)}`);
    return { who: n.name, text: `"There's ${TEN.andList(said)}. All under the one roof on ${lotLabel(n.land.lot)}."`, opts: [back] };
  } });
  if (n.title === 'Steward') opts.push({ label: 'How does the land stand?', fn: () => {
    const st = EST.staffing(S), idle = st.filter((x) => !x.ok), folk = TEN.folkOf(S), spare = folk.filter((m) => !m.job && !m.id.startsWith('land_hh_')).length;
    const lines = [
      `${folk.length} people live on the land: ${EST.hands(S)} pairs of hands to put to work.`,
      E.unpaid ? 'Nobody is paid, so nobody works.' : `Wages are ${EST.wages(S)}c a day${spare ? `, and ${spare} ${spare > 1 ? 'have' : 'has'} no work to go to` : ''}.`,
      idle.length ? `${TEN.andList(idle.map((x) => `the ${EST.BUILDINGS[x.kind].name.toLowerCase()}`))} ${idle.length > 1 ? 'stand' : 'stands'} idle for want of hands: build cottages, and families will come for them.` : 'Every building has its hands.',
      `The store holds ${EST.storeUsed(S)} of ${EST.storeCap(S)}.`,
      E.raids || E.raidsBeaten ? `Raiders have taken from us ${E.raids || 0} time${E.raids === 1 ? '' : 's'}${E.raidsBeaten ? `, and you have beaten them off ${E.raidsBeaten} time${E.raidsBeaten === 1 ? '' : 's'}` : ''}.` : 'No raiders yet. Knock on wood.',
    ];
    return { who: n.name, text: `"${lines.join(' ')}"`, opts: [back] };
  } });
}
const lotLabel = (i) => `lot ${i + 1}`;

function wedding(g, n) {
  const S = g.S;
  if (S.coin < 500) return { who: 'Priest', text: '"A wedding is not free, I am afraid."', opts: [bye('Leave')] };
  S.coin -= 500;
  g.advanceTime(3 * HOUR);
  n.romance = 4; S.spouse = n.id; g.sfx?.('heart');
  remember(n, dayOf(S.t), 'We were married', { aff: 10, trust: 10 });
  jealousy(g, n, dayOf(S.t), 'married');
  g.journal(`You married ${n.name} before the altar of the Four. Friends and strangers drank to you both.`, true);
  g.rumor('wedding_' + n.id, `${pc(g).name} married ${n.name}.`, n.place);
  const H = g.homes()[0];
  if (H) g.spouseMoveIn(n, H.id);
  return { who: 'Priest', text: `The priest binds your hands with a ribbon and speaks the old words for Fire, Water, Wind and Earth. ${n.name} is your spouse.${H ? (H.land ? ' They will move into the manor on your land.' : ' They will move into your home.') : ' When you have a home, they can move in.'}`, opts: [bye('Leave together')] };
}

function guardConfront(g, ctx) {
  const S = g.S, place = ctx.place;
  const leader = S.npcs[ctx.guards[0].npcId];
  ctx.guards.forEach((e) => { e.talking = true; });
  g.talkingEnts = ctx.guards;
  const release = () => { ctx.guards.forEach((e) => { e.talking = false; }); };
  const fight = () => { release(); startNPCFight(g, ctx.guards.map((e) => S.npcs[e.npcId]).filter(Boolean), place, null); return null; };
  const foes = npcFightEnemies(g, ctx.guards.map((e) => S.npcs[e.npcId]).filter(Boolean)), th = g.threat(foes);
  if (ctx.monster) {
    // your standing makes them likelier to listen; your plate or a ruler's writ may do it for you (sim/monsterview.js)
    const st = g.standing(place), p = chance(g, 0.05 + st / 200, 'cha', 'persuasion', leader);
    const ri = Math.max(0, SOC.rankIndex(S.rank || 'none')), pp = clamp(0.1 + ri * 0.07 + st / 250, 0.05, 0.9), writ = g.writRealm(place);
    const stood = (text) => { release(); g.guardCool = S.t + 6 * HOUR; g.alarm = null; return { who: leader.name, text, opts: [bye('Go on')] }; };
    const extra = [
      ...(writ ? [{ label: `Show them ${writ === 'empire' ? 'the Emperor\'s writ' : 'the King\'s writ'}`, fn: () => stood(`The sergeant reads the seal, then reads it again, and swallows. "...Under ${writ === 'empire' ? 'His Majesty the Emperor' : 'the Crown'}'s protection. Stand down, all of you. Our apologies."`) }] : []),
      ...(ri >= 1 ? [{ label: `Show them your ${SOC.RANKS[ri].name.toLowerCase()} plate (${Math.round(pp * 100)}%)`, fn: () => { if (roll(pp)) return stood('"...A guild plate. The guild answers for you, then." The spears come up. "Keep that face covered in town. People scare easy."'); release(); return { who: leader.name, text: '"Plates can be stolen." The spears do not move.', opts: [{ label: 'Fight', threat: th, fn: fight }, { label: 'Run', fn: () => { g.guardCool = S.t + HOUR; return null; } }] }; } }] : []),
    ];
    // wanted as well: the fine can be paid here too, though it does not lower a single spear
    const fine = fineOpt(g, place, (b) => guardConfront(g, { ...ctx, paid: b }));
    const race = RACES[S.player.race].name.toLowerCase();
    return {
      who: leader.name, sub: leader.city ? titleOf(leader) : 'City Guard',
      text: ctx.paid ? `${leader.name} weighs the purse and tucks it away. "That's your fine paid." The ${leader.city ? 'steel stays' : 'spears stay'} where ${leader.city ? 'it is' : 'they are'}. "You're still a ${race} inside the walls."`
        : `"A ${race} inside the walls! Surround it!" ${leader.city ? 'Imperial steel comes out all round you.' : 'Spears come down to point at you.'}`,
      opts: [
        { label: `"I'm no threat. I'll leave peacefully." (${Math.round(p * 100)}%)`, fn: () => { release(); if (roll(p)) { g.guardCool = S.t + 3 * HOUR; return { who: leader.name, text: '"...Out. Through the nearest gate, right now. If we see you again, we won\'t talk."', opts: [bye('Leave')] }; } return fight(); } },
        ...extra,
        ...(fine ? [fine] : []),
        { label: 'Fight', threat: th, fn: fight },
        { label: 'Run', fn: () => { release(); g.guardCool = S.t + HOUR; return null; } },
      ],
    };
  }
  const b = S.bounty[place] || 0;
  const p = chance(g, b < 80 ? 0.2 : 0.02, 'cha', 'persuasion', leader);
  return {
    who: leader.name, sub: leader.city ? titleOf(leader) : 'City Guard', text: `"Halt! You're wanted in ${g.placeLabel(place)} for your crimes. Pay a fine of ${fmtCoins(b)} or come with us."`,
    opts: [
      { label: `Pay the fine (${fmtCoins(b)})`, off: S.coin < b, fn: () => { release(); if (S.coin < b) return null; S.coin -= b; S.bounty[place] = 0; g.journal(`Paid a fine of ${fmtCoins(b)} in ${g.placeLabel(place)}.`); return { who: leader.name, text: '"Right. Keep your nose clean."', opts: [bye()] }; } },
      { label: `Talk your way out (${Math.round(p * 100)}%)`, fn: () => { release(); CH.raiseSkill(pc(g), 'persuasion', 2); if (roll(p)) { S.bounty[place] = Math.floor(b / 2); return { who: leader.name, text: '"...A misunderstanding, is it? Fine. Half the fine, and I never saw you." (Bounty halved.)', opts: [bye()] }; } return { who: leader.name, text: '"Nice try."', opts: [{ label: 'Go quietly to the cells', fn: () => { g.jail(Math.max(1, Math.ceil(b / 150)), place); return null; } }, { label: 'Fight', threat: th, fn: fight }] }; } },
      ...[wantedOpt(g, () => { release(); return { who: leader.name, text: '"Every town\'s fine, paid. The posters come down. Keep your nose clean."', opts: [bye()] }; })].filter(Boolean),
      { label: `Go quietly (${Math.max(1, Math.ceil(b / 150))} day(s) in the cells)`, fn: () => { release(); g.jail(Math.max(1, Math.ceil(b / 150)), place); return null; } },
      { label: 'Resist arrest', threat: th, fn: fight },
    ],
  };
}
// ------------------------------------------------------------------ rival teams (rpg/rivals.js)
// Three teams on the same board as you, each with its own temper. What they say turns on that temper, on how they
// stand towards you, and on the last contract you beat them to.
const pro = (n) => (n.sex === 'f' ? { he: 'she', his: 'her', him: 'her', He: 'She', His: 'Her' } : { he: 'he', his: 'his', him: 'him', He: 'He', His: 'His' });
const listNames = (ns) => (ns.length < 2 ? ns.map((n) => n.name).join('') : ns.slice(0, -1).map((n) => n.name).join(', ') + ' and ' + ns[ns.length - 1].name);
const RIVAL_TALK = {
  crooked: {
    confront: (L, what, others) => `${L.name} plants ${pro(L).his} feet in your path${others ? `, ${others} at ${pro(L).his} shoulders` : ''}. "${what ? `'${what}'. That was a Jackals job.` : 'You keep turning up on our jobs.'} Here's how it works in this town: new faces pay their dues to the ones who were here first. Or they find work somewhere else."`,
    backed: (L) => `"Smart." ${L.name} pats your cheek, not gently. "We'll be seeing you."`,
    faced: (L) => `${L.name} looks you up and down, then at ${pro(L).his} friends, and finds a reason to be somewhere else. "...Another time."`,
    unfazed: (L) => `${L.name} laughs in your face. "That's the best you've got? Dues just went up."`,
    paid: (L) => `${L.name} weighs the purse and grins. "Pleasure doing business. You're all right, you are."`,
    duelLabel: () => 'Settle it with fists, here and now: you and yours against them',
    won: (L) => `${L.name} spits blood into the gutter. "...Fine. Fine! Take your bloody jobs." ${pro(L).His} friends won't meet your eye.`,
    lost: (L) => `You yield. ${L.name} helps ${pro(L).him}self to a few coins from your purse "for the trouble", and the Jackals swagger off.`,
    walk: (L) => `"That's right, walk away," ${L.name} calls after you.`,
    ambush: (L, all) => `${all} step out onto the road ahead of you and behind, steel out. "Toll road, this," ${L.name} says. "Your purse, and nobody gets hurt. Much."`,
    payLabel: 'Pay the toll',
    paidRoad: (L) => `${L.name} counts it twice, then tips ${pro(L).his} head at the road. "Off you go. Safe travels."`,
    talked: (L) => `${L.name} hesitates, glances at the others, and lowers ${pro(L).his} axe. "...Not worth it. Go on, then."`,
    view: (tm, st) => ({ 'a truce with you': '"We\'ve got no trouble with you. Right?"', 'afraid of you': '"No trouble. We don\'t want any trouble."', 'they hate you': '"You know what you are? A thief. Our jobs, our coin, our town."', 'they resent you': '"You\'ve been taking food off our table. People remember that."', 'they respect you': '"You\'re all right. For a newcomer."', 'they have their eye on you': '"We\'re watching you. Just so you know."' }[st] || '"Leave the escort work to us and we\'ll get on fine."'),
    greet: { truce: 'We\'ve got no trouble with you. Right?', afraid: 'Didn\'t see you there. No trouble.', hate: 'You\'ve got some nerve, showing your face here.', resent: 'Look who it is. The job thief.', respect: 'Ha. Our favourite newcomer.', none: 'New face, eh? Board\'s thin this week. Leave the escort jobs to us and we\'ll get along.' },
  },
  ruthless: {
    confront: (L, what, others) => `${L.name} of the Crimson Spur blocks your way, red cloak thrown back from ${pro(L).his} sword hilt${others ? `, ${others} spreading out behind ${pro(L).him}` : ''}. "${what ? `'${what}'. We'd scouted that job for a week.` : 'Every contract we want, there you are.'} So here's a warning, and you'll only get the one: stay off the Spur's work. Out on the roads, accidents happen."`,
    backed: (L) => `"Good." ${L.name} doesn't even look back.`,
    faced: (L) => `${L.name}'s jaw works. "...You've got nerve. Fine. We'll see whose name is still on the board by midsummer."`,
    unfazed: (L) => `"Brave words." ${L.name} smiles without any warmth in it. "Remember them when you're bleeding in a ditch."`,
    paid: (L) => `${L.name} pockets it without counting. "Wise. Stay out of our way and it stays that way."`,
    duelLabel: () => 'Settle it here: your team against theirs, until one side yields',
    won: (L) => `${L.name} gets up slowly, wiping blood from ${pro(L).his} mouth. "This isn't finished." But ${pro(L).he} says it quietly.`,
    lost: (L) => `You yield. ${L.name} stands over you a moment longer than ${pro(L).he} needs to. "Stay off our jobs."`,
    walk: (L) => `${L.name} watches you go, ${pro(L).his} hand still on ${pro(L).his} sword.`,
    ambush: (L, all) => `${all} close in from both sides of the road, ${L.name} at the front with ${pro(L).his} sword out. "Told you," ${pro(L).he} says. "Out here there's no guild and no guards."`,
    payLabel: 'Offer them coin to let it go',
    paidRoad: (L) => `${L.name} weighs the purse, then sheathes ${pro(L).his} sword. "This once." The Spur melt back into the trees.`,
    talked: (L) => `Something you say lands. ${L.name} looks at ${pro(L).his} people, at the odds, and steps back. "Not today, then."`,
    view: (tm, st) => ({ 'a truce with you': '"The truce holds. Don\'t push it."', 'afraid of you': '"We keep to our contracts and you keep to yours. That\'s all."', 'they hate you': '"Every job you take is one we don\'t. Think about where that ends."', 'they resent you': '"You\'re in our way. I haven\'t decided what to do about it yet."', 'they respect you': '"You\'re good. Better than I thought. Don\'t let it go to your head."', 'they have their eye on you': '"I know your name now. That\'s not a compliment."' }[st] || '"Another plate after the same coin. Try not to get in our way."'),
    greet: { truce: 'Truce holds. Don\'t push it.', afraid: 'We\'re not looking for trouble.', hate: 'Enjoy the town while you can.', resent: 'Still here?', respect: 'You again. Good hunting out there.', none: 'Another plate after the same coin. Try not to get in our way.' },
  },
  honourable: {
    confront: (L, what, others) => `${L.name} of the Lantern Wardens steps into your path and inclines ${pro(L).his} head${others ? `; ${others} wait a few paces back` : ''}. "${what ? `You beat us to '${what}'. Fairly, I'm told, and well done.` : 'You keep taking the contracts we wanted.'} My people want it settled, and the guild allows a bout between teams: one against one, first to yield, and no grudges after. I'm asking."`,
    backed: (L) => `"Hm." ${L.name} looks more disappointed than pleased. "As you like."`,
    faced: (L) => `"Fair enough." ${L.name} steps aside. "Nobody can say you lack spine."`,
    unfazed: (L) => `${L.name} doesn't move. "Threats don't work on us. The bout or not: your choice."`,
    duelLabel: (L) => `Accept the bout: you and ${L.name}, one on one, first to yield`,
    won: (L) => `${L.name} raises a hand from the ground. "Yield! I yield." ${pro(L).He} takes your hand to get up and grins in spite of the split lip. "Well fought. The Wardens have no quarrel with you."`,
    lost: (L) => `You yield. ${L.name} helps you up. "Well fought. That's an end to it, as far as we're concerned."`,
    walk: (L) => `"As you like," ${L.name} says.`,
    view: (tm, st) => ({ 'a truce with you': '"We\'re square, you and us. I\'m glad of it."', 'afraid of you': '"We keep our distance. I think that\'s wiser."', 'they hate you': '"My people are angry. I\'m trying to keep it inside the guild\'s rules."', 'they resent you': '"Some of my people think you\'ve been lucky. I think you\'ve been good. We\'ll see."', 'they respect you': '"You\'re good. If you ever want to work a contract together, ask."', 'they have their eye on you': '"You\'re quick off the mark. We\'ve noticed."' }[st] || '"Welcome. If the guild sends you somewhere you don\'t know, ask us first. We\'d rather you came back."'),
    greet: { truce: 'Good to see you.', afraid: 'Ah. Good day.', hate: 'Keep your distance today. Please.', resent: 'We\'ll talk, you and I. Not now.', respect: 'Good to see you about. How was the road?', none: 'Welcome. If the guild sends you somewhere you don\'t know, ask us first.' },
  },
};
const rivalSay = (tm) => RIVAL_TALK[tm.temper] || RIVAL_TALK.ruthless;
function rivalGreeting(g, n) {
  const tm = g.S.teams[n.rival], st = RV.standing(tm), G = rivalSay(tm).greet;
  const k = tm.truce ? 'truce' : st === 'afraid of you' ? 'afraid' : st === 'they hate you' ? 'hate' : st === 'they resent you' ? 'resent' : st === 'they respect you' ? 'respect' : 'none';
  if (!tm.alive) return `"The ${tm.name.replace(/^The /, '')}? There's nobody left of them but me."`;
  return `"${G[k]}"`;
}
function rivalUnit(n, t) {
  const u = unitFromChar(RV.fighterOf(n, t), 'enemy', { uid: n.id });
  u.npcRec = n; u.npcId = n.id;
  return u;
}
// Facing a team down: your level and company against theirs, a strong arm or a hard stare, and how much they
// already fear you.
function faceChance(g, id) {
  const S = g.S, tm = S.teams[id], A = CH.effAttrs(pc(g));
  const edge = CH.totalLevel(pc(g)) + S.party.length * 2 - RV.avgLevel(S, id) - RV.membersOf(S, id).length;
  return clamp(0.3 + edge * 0.05 + (Math.max(A.str, A.cha) - 10) * 0.03 + (tm.fear || 0) / 200 + (pc(g).skills.persuasion || 0) / 300, 0.04, 0.92);
}
// A bout, to submission: the Wardens put up their leader against you alone; the others come at you as a team.
// Whoever falls has yielded, and is hurt for a few days (they fight at half strength until they heal).
function rivalBout(g, id) {
  const S = g.S, tm = S.teams[id], L = RV.leaderOf(S, id);
  const solo = tm.temper === 'honourable';
  const who = solo ? [L] : RV.membersOf(S, id);
  return { solo, who, foes: () => who.map((n) => rivalUnit(n, S.t)), L };
}
function startRivalBout(g, id) {
  const S = g.S, tm = S.teams[id], T = RV.temperOf(tm), say = rivalSay(tm), B = rivalBout(g, id), L = B.L;
  g.endTalk();
  g.startBattle({
    enemies: B.foes(), title: B.solo ? `A bout with ${L.name}` : `${tm.name}: to the first to yield`, solo: B.solo,
    meta: { duel: true, solo: B.solo, yieldText: say.lost(L) },
    onEnd: (res, battle) => {
      if (res.state === 'victory') {
        for (const u of battle.units) if (u.npcId && u.side === 'enemy' && !u.alive) S.npcs[u.npcId].hurtUntil = S.t + 3 * DAY;
        RV.note(S, id, B.solo ? 'Beat our leader in a fair bout' : 'Beat us in the street', T.duelWon);
        if (B.solo) { S.rankPts += 2; g.factionRep('guild', 2); }
        g.journal(say.won(L) + (B.solo ? ' (+2 guild points)' : ''), true);
      } else if (res.state === 'defeat') {
        RV.note(S, id, 'Made them yield', T.duelLost);
        if (tm.temper === 'crooked') { const took = Math.floor(S.coin * 0.1); S.coin -= took; }
      } else {
        RV.note(S, id, 'Ran from a fight with us', [5, -10, -5]);
        g.journal(`You break off and get clear. ${tm.name} won't let you forget it.`);
      }
    },
  });
}
// A team's leader stops you in E-Rantel over the contracts you have taken from them.
function rivalConfront(g, ctx) {
  const S = g.S, id = ctx.team, tm = S.teams[id], T = RV.temperOf(tm), say = rivalSay(tm), L = RV.leaderOf(S, id);
  if (ctx.ent) { ctx.ent.talking = true; g.talkingEnt = ctx.ent; }
  L.met = true;
  const others = listNames(RV.membersOf(S, id).filter((n) => n !== L));
  const sub = `${tm.name} · ${tm.rank} plate`;
  const end = (text) => ({ who: L.name, sub, text, opts: [bye('Leave')] });
  const opts = [];
  opts.push({ label: tm.temper === 'honourable' ? '"I\'ll pass, and I\'ll keep off your contracts."' : '"All right. I\'ll stay off your jobs."', fn: () => { RV.note(S, id, 'Backed down when we warned them', T.backed); g.factionRep('guild', -1); return end(say.backed(L)); } });
  const pf = faceChance(g, id);
  opts.push({ label: `"Get out of my way." (${Math.round(pf * 100)}%)`, fn: () => {
    CH.raiseSkill(pc(g), 'persuasion', 1);
    if (roll(pf)) { RV.note(S, id, 'Faced us down in the street', T.faced); return end(say.faced(L)); }
    RV.note(S, id, 'Tried to scare us off', [10, -2, 0]);
    return end(say.unfazed(L));
  } });
  if (tm.temper !== 'honourable') {
    const cost = RV.payOff(S, id);
    opts.push({ label: `Pay them to leave you be (${fmtCoins(cost)})`, off: S.coin < cost, fn: () => {
      if (S.coin < cost) return null;
      S.coin -= cost; RV.note(S, id, 'Paid us to leave them be', T.paid); g.journal(`You paid ${RV.nameIn(tm)} ${fmtCoins(cost)} to leave you be.`);
      return end(say.paid(L));
    } });
  }
  const B = rivalBout(g, id), th = g.threat(B.foes(), [], { solo: B.solo });
  opts.push({ label: say.duelLabel(L), threat: th, fn: () => ({
    who: L.name, sub, text: `${B.solo ? `${L.name} alone, against you alone: your companions stand back.` : `All of them against all of you.`} It is fought until one side yields; nobody dies of it, but whoever loses is hurt for days.\n\n${sizeUp(g, B.foes(), th, B.who.length)}`,
    opts: [{ label: 'Fight', threat: th, fn: () => { startRivalBout(g, id); return null; } }, { label: 'Not now', fn: () => rivalConfront(g, { team: id }) }],
  }) });
  opts.push({ label: 'Walk away', fn: () => { RV.note(S, id, null, [3, -2, 0]); return end(say.walk(L)); } });
  return { who: L.name, sub, text: say.confront(L, RV.lastBeat(tm), others), opts };
}
// A team that hates you enough waits for you on the road, away from every guard. Fight, pay, talk them down or
// get away; beat them, and their lives are in your hands.
function rivalAmbush(g, ctx) {
  const S = g.S, id = ctx.team, tm = S.teams[id], say = rivalSay(tm), L = RV.leaderOf(S, id);
  const ms = RV.membersOf(S, id), foes = () => ms.map((n) => rivalUnit(n, S.t));
  const sub = `${tm.name} · ${tm.rank} plate`;
  const home = (status) => { tm.status = status; tm.hunt = 0; tm.until = status === 'hurt' ? S.t + 5 * DAY : 0; for (const n of ms) n.away = false; };
  const fight = (caught) => {
    g.startBattle({
      enemies: foes(), title: tm.name + (caught ? ' (they caught you)' : ''), surprise: caught ? 'enemy' : null,
      meta: { lethal: false, take: 0.3 }, // beaten, you are robbed (a third of your coin) and left in the road
      onEnd: (res, battle) => {
        if (res.state === 'victory') {
          const down = battle.units.filter((u) => u.npcId && u.side === 'enemy' && !u.alive).map((u) => S.npcs[u.npcId]).filter(Boolean);
          home('hurt');
          setTimeout(() => g.ui.openDialogue(rivalSpare(g, id, down)), 0);
        } else if (res.state === 'defeat') {
          home('town');
          RV.note(S, id, 'Beat you on the road and took your purse', [-35, -5, -10]);
        } else {
          home('town');
          RV.note(S, id, 'You ran from us on the road', [0, -5, -5]);
          g.journal(`You got away from ${RV.nameIn(tm)}. They head back to E-Rantel, for now.`, true);
        }
      },
    });
    return null;
  };
  const th = g.threat(foes()), caught = g.threat(foes(), [], { caught: true });
  const toll = Math.floor(S.coin * 0.3);
  const pTalk = clamp(chance(g, 0.1, 'cha', 'persuasion', L) + (tm.respect || 0) / 300 + (tm.fear || 0) / 150, 0.04, 0.9);
  const pSlip = g.slipChance('foot');
  g.journal(`${tm.name} were waiting for you on the road.`, true);
  return {
    who: L.name, sub, text: `${say.ambush(L, listNames(ms))}\n\n${sizeUp(g, foes(), th, ms.length)}`,
    opts: [
      { label: 'Fight', threat: th, fn: () => fight(false) },
      { label: `${say.payLabel} (${fmtCoins(toll)})`, fn: () => {
        S.coin -= toll; home('town'); RV.note(S, id, 'Paid us off on the road', [-30, -5, 0]);
        g.journal(`You paid ${RV.nameIn(tm)} ${fmtCoins(toll)} on the road.`);
        return { who: L.name, sub, text: say.paidRoad(L), opts: [bye('Go on your way')] };
      } },
      { label: `Talk them out of it (${Math.round(pTalk * 100)}%)`, fn: () => {
        CH.raiseSkill(pc(g), 'persuasion', 2);
        if (roll(pTalk)) { home('town'); RV.note(S, id, 'Talked us out of a fight on the road', [-15, 5, 0]); return { who: L.name, sub, text: say.talked(L), opts: [bye('Go on your way')] }; }
        g.journal('Whatever you say, it does not work.');
        return fight(false);
      } },
      { label: `Run for it (${Math.round(pSlip * 100)}%; caught: ${caught.danger.name})`, fn: () => {
        CH.raiseSkill(pc(g), 'stealth', 2);
        if (roll(pSlip)) { home('town'); RV.note(S, id, 'Gave us the slip on the road', [0, 0, 0]); g.journal(`You lose ${RV.nameIn(tm)} in the brush. They give up and go back to town.`, true); g.advanceTime(2 * HOUR); return null; }
        g.journal('They run you down before you are ready!', true);
        return fight(true);
      } },
    ],
  };
}
// They lie beaten in the road. What you do now, they will remember (if they live to).
function rivalSpare(g, id, down) {
  const S = g.S, tm = S.teams[id], T = RV.temperOf(tm), L = RV.leaderOf(S, id) || down[0];
  const sub = tm.name;
  const purse = down.reduce((a, n) => a + Math.floor((n.gold || 0) * 0.8), 0);
  return {
    who: tm.name, sub: 'Beaten', text: `${listNames(down)} ${down.length > 1 ? 'lie' : 'lies'} in the road, beaten and bleeding. ${L ? `${L.name} looks up at you and says nothing.` : ''} Nobody is near. Whatever you do here, no guard will ever know.`,
    opts: [
      { label: 'Let them go', fn: () => {
        RV.note(S, id, 'Beat us on the road, and let us live', T.spared); CH.addKarma(pc(g), 5);
        g.journal(`You let ${RV.nameIn(tm)} limp back to E-Rantel.`, true);
        return { who: L?.name || tm.name, sub, text: tm.temper === 'crooked' ? '"...We won\'t forget this." It is hard to tell whether that is a threat or thanks.' : '"...Why?" You don\'t answer. They gather themselves and go.', opts: [bye('Go on your way')] };
      } },
      { label: `Let them go, but take their purses (${fmtCoins(purse)})`, fn: () => {
        for (const n of down) n.gold = Math.floor((n.gold || 0) * 0.2);
        S.coin += purse; CH.addKarma(pc(g), -10);
        RV.note(S, id, 'Beat us on the road and robbed us', [T.spared[0] + 25, T.spared[1] - 10, T.spared[2]]);
        g.journal(`You took ${fmtCoins(purse)} from ${RV.nameIn(tm)} and left them in the road.`, true);
        return { who: L?.name || tm.name, sub, text: 'They watch you count their coin and say nothing at all.', opts: [bye('Go on your way')] };
      } },
      { label: 'Finish them', fn: () => ({
        who: tm.name, sub, text: `Kill ${listNames(down)} where they lie? They are helpless. Nobody would ever know, except you.`,
        opts: [{ label: 'Do it', fn: () => {
          for (const n of down) { g.npcDie(n.id, `Killed on the road by ${S.player.name}`); g.wardKilled?.(n.id); }
          S.coin += purse; CH.addKarma(pc(g), -40 * down.length);
          RV.note(S, id, 'Murdered our friends on the road', [100, 0, 40]);
          g.journal(`You killed ${listNames(down)} on the road, and took ${fmtCoins(purse)} from their bodies.`, true);
          g.rumor('rival_gone_' + id + '_' + dayOf(S.t), `${listNames(down)} of ${RV.nameIn(tm)} went out on the road and never came back.`, 'erantel', { delay: 1 });
          return null;
        } }, { label: 'No', fn: () => rivalSpare(g, id, down) }],
      }) },
    ],
  };
}
// Talking to a member of a rival team about it, in town: how they see you, what they remember, and (with the
// leader) making amends, making it worse, a bout, a price, or a truce.
function rivalTalk(g, n, ent) {
  const S = g.S, id = n.rival, tm = S.teams[id], T = RV.temperOf(tm), say = rivalSay(tm), day = dayOf(S.t);
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  const again = (text) => ({ who: n.name, sub: tm.name, text, opts: [{ label: 'Back', fn: () => rivalTalk(g, n, ent) }] });
  const ms = RV.membersOf(S, id), st = RV.standing(tm);
  const status = tm.status === 'hurt' ? 'still licking their wounds' : tm.status === 'quest' ? 'out on a contract' : 'in town';
  const facts = `${tm.name}: ${tm.rank}-plate adventurers, ${ms.length} of them (${listNames(ms)}), ${status}. ${tm.jobs ? `${tm.jobs} contract${tm.jobs > 1 ? 's' : ''} brought in since you came to E-Rantel.` : ''}`;
  const mem = (tm.mem || []).slice(-3).map((m) => m.text);
  const text = `${say.view(tm, st)}\n\n${facts}${mem.length ? `\n\nBetween you and them: ${mem.join('; ')}.` : ''}`;
  if (!n.leader) return { who: n.name, sub: tm.name, text, opts: [back] };
  const opts = [];
  opts.push({ label: '"I\'m sorry for the trouble between us."', off: tm.grudge < 5, fn: () => {
    if (tm.sorryDay === day) return again(`"You said that already."`);
    tm.sorryDay = day;
    const d = { honourable: [-12, 4, 0], ruthless: [-6, -3, 0], crooked: [-8, -4, 0] }[tm.temper] || [-6, 0, 0];
    RV.note(S, id, null, d);
    return again({ honourable: '"Accepted. Let\'s leave it on the board where it belongs."', ruthless: '"Sorry doesn\'t pay for a lost contract. But I heard you."', crooked: '"Sorry\'s cheap. Coin\'s better. ...But all right."' }[tm.temper]);
  } });
  opts.push({ label: '"Your team is a joke."', fn: () => {
    const broke = tm.truce; tm.truce = false;
    RV.note(S, id, 'Mocked us to our faces', [12, -2, 0]);
    return again(`${n.name}'s face goes hard. ${broke ? '"So much for the truce, then."' : '"Say that again on the road, where there\'s nobody to save you."'}`);
  } });
  if (!tm.truce) {
    const B = rivalBout(g, id), th = g.threat(B.foes(), [], { solo: B.solo });
    opts.push({ label: B.solo ? `Challenge ${n.name} to a bout` : 'Challenge them to settle it, team against team', threat: th, fn: () => ({
      who: n.name, sub: tm.name, text: `${B.solo ? `${n.name} against you, one on one.` : `All of them against all of you.`} First to yield; nobody dies of it.\n\n${sizeUp(g, B.foes(), th, B.who.length)}`,
      opts: [{ label: 'Fight', threat: th, fn: () => { startRivalBout(g, id); return null; } }, { label: 'Not now', fn: () => rivalTalk(g, n, ent) }],
    }) });
  }
  if (tm.temper !== 'honourable' && tm.grudge >= 10) {
    const cost = RV.payOff(S, id);
    opts.push({ label: `Pay them to let it go (${fmtCoins(cost)})`, off: S.coin < cost, fn: () => { if (S.coin < cost) return null; S.coin -= cost; RV.note(S, id, 'Paid us to let it go', T.paid); g.journal(`You paid ${RV.nameIn(tm)} ${fmtCoins(cost)} to let it go.`); return again(say.paid(n)); } });
  }
  if (!tm.truce) {
    const ok = tm.temper === 'honourable' ? tm.respect >= 40 && tm.grudge < 30 : tm.temper === 'ruthless' ? (tm.fear || 0) >= 50 || (tm.respect >= 50 && tm.grudge < 20) : (tm.fear || 0) >= 40 || (tm.respect >= 30 && tm.grudge < 10);
    const why = tm.temper === 'honourable' ? 'they would need to respect you more' : 'they would need to fear or respect you more';
    opts.push({ label: `Propose a truce${ok ? '' : ` (${why})`}`, off: !ok, fn: () => {
      tm.truce = true; RV.note(S, id, 'Agreed a truce with us', [-20, 5, 0]);
      g.journal(`You and ${RV.nameIn(tm)} agreed a truce: they won't race you for contracts or come after you, as long as it holds.`, true);
      return again({ honourable: `${n.name} clasps your forearm. "Done. The Wardens keep their word."`, ruthless: `"Fine. A truce." ${n.name} doesn't offer a hand. "Don't make me regret it."`, crooked: '"Truce. Yeah. Why not." A grin. "Friends, eh?"' }[tm.temper]);
    } });
  }
  opts.push(back);
  return { who: n.name, sub: tm.name, text, opts };
}
void CLASSES; void SOC.FACTIONS;

import {available as suits} from '../rpg/frames.js';
import {frames} from '../data/greyrat.js';
import {research} from '../sim/greyrat.js';
function greyratTalk(g,n,ent){
  const S=g.S,p=S.player,c=n.traveler||S.companions.rudeus;
  const back={label:'Back',fn:()=>greyratTalk(g,n,ent)};
  const reply=text=>({who:n.name,text,opts:[back,bye()]});
  const trust=p.greyratTrust||0,day=Math.floor(S.t/86400);
  const opts=[{label:'Ask about his research',fn:()=>{
    if(p.researchDay!==day){p.researchDay=day;p.greyratTrust=(p.greyratTrust||0)+10;}
    return reply('A suit is easy to move. The trick is making it stop exactly when your hand stops. I broke three cups this morning.');
  }}];
  if(n.traveler && p.forgeDay!==day)opts.push({label:'Help with testing · 2 iron ingots',fn:()=>{
    if(p.forgeDay===day||CH.invCount(S.inv,'iron_ingot')<2)return reply('I need two iron ingots for the joints.');
    CH.invRemove(S.inv,'iron_ingot',2);p.forgeDay=day;p.greyratTrust=(p.greyratTrust||0)+20;
    research(n);return reply('That saves me a trip to the forge. Come see how it fits tomorrow.');
  }});
  guestTeach(g,n,ent,opts,()=>greyratTalk(g,n,ent));
  for(const k of suits(c))opts.push({label:'Deploy '+frames[k][0]+' · '+Math.round(frames[k][2]*100)+'% MP per turn',fn:()=>{
    c.frame=k;return reply('I’ll bring the '+frames[k][0]+' to our next fight. I need at least 100 MP to board it.');
  }});
  if(n.traveler && !n.guildNPC){
    opts.push({label:'Travel together · 30 trust',fn:()=>trust<30?reply('Let’s get to know each other first.'):reply(g.recruit(n)||'I’ll pack my tools.')});
    if(trust>=40)for(const w of [S.guild&&'guild',LR.holds(S)&&'lair'].filter(Boolean))
      opts.push({label:'Join my '+w,fn:()=>reply(g.guestJoin(n.id,w)||'Will there be space for a workshop?')});
    if(ent)opts.push(attackOpt(g,n,ent));
  }
  return {who:n.name,sub:'Quagmire · Lv '+n.lvl+' · Trust '+trust,text:'Have you seen a smith nearby? I have a few ideas for the next prototype.',opts:[...opts,bye()]};
}
// what Hellsing's conversation borrows from here (game/hunter.js)
Object.assign(HU_KIT, { bye, talkOpt, giftMenu, attackOpt, news });
