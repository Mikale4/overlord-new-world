// Hellsing the Revenant and you (#429; this game's own invention). His life when nobody is looking is sim/hellsing.js;
// this is what happens between the two of you: talking to him, the work he shares (the Tally's five chapters, a small
// job a day, races), trading out of his bag, sending him somewhere, travelling together, and what he does about you if
// you turn out to be the kind of thing he hunts. Lines and cases: data/hunter.js; longer talk: data/convos_hunter.js.
//
// He judges what people do, never what they are: a vampire who has hurt nobody is as welcome to him as a priest, and
// any race can become his friend. What he thinks of you is on his own record (trust, as with anybody); how far you are
// with him is on yours (S.player.hs): { ch chapters done, on: today's job done, score, vow, foe, huntAt, met... }.
import * as CH from '../rpg/character.js';
import * as KT from '../sim/contracts.js';
import * as LR from '../rpg/lair.js';
import { HELLSING_KIT, HELLSING_SPARE } from '../data/hellsing.js';
import { HS_ID, HS_NAME, CASE, CASES, KIND_NAME, LOST_SAY, MEETS, CHAPTERS, CHAPTER, ENDINGS, MARTE, JOBS } from '../data/hunter.js';
import { ITEMS } from '../data/items.js';
import { RACES } from '../data/races.js';
import { REGIONS } from '../data/regions.js';
import { MONSTERS } from '../data/monsters.js';
import { LOCATIONS, locGroupsLeft } from '../sim/quests.js';
import { recOf, onHisOwn, tallyOf, buildHellsing, hellsingHour, dieFor, hsWhere } from '../sim/hellsing.js';
import { remember, withTrust } from '../sim/npcs.js';
import { unitFromChar } from '../rpg/combat.js';
import { DAY, HOUR, dayOf, hourOf } from '../sim/time.js';
import { RNG, fmtCoins, hashStr } from '../core/math.js';

// what game/dialogue.js lends it (set there: the two modules need each other)
export const KIT = {};
export const TRAVEL_TRUST = 40, JOIN_TRUST = 60, TIP_TRUST = 40, FOE_TRUST = -50;
export const mineOf = (S) => (S.player.hs ||= { ch: 0, score: { you: 0, him: 0 } });
const charOf = (S, n) => n?.traveler || S.companions?.[HS_ID] || null;
const today = (S) => dayOf(S.t);
const nightNow = (S) => { const h = hourOf(S.t); return h >= 20 || h < 5; };
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], TENS = { 4: 'forty', 5: 'fifty', 6: 'sixty', 7: 'seventy', 8: 'eighty', 9: 'ninety' };
export function countWord(n) { const t = TENS[Math.floor(n / 10)]; return !t ? String(n) : n % 10 ? `${t}-${ONES[n % 10]}` : t; }
// a line with how often he has died in it, as it stands
const told = (n, text) => { const w = countWord(tallyOf(n)); return text.replaceAll('{tally}', w).replaceAll('{Tally}', w[0].toUpperCase() + w.slice(1)); };
export const questOf = (S) => (S.quests || []).find((q) => q.hs && q.state === 'active') || null;
const say = (n, text, opts) => ({ who: n.name, text, opts });
const pickBy = (S, list, tag = '') => list[hashStr(`hsline:${tag}:${S.created ?? 0}:${today(S)}`) % list.length];

// ------------------------------------------------------------------------------------------------ his hour
export function hunterHour(g, hour) {
  const S = g.S, n = recOf(S); if (!n) return;
  const G = {
    S, rumor: (id, text, origin, o) => g.rumor(id, text, origin, o),
    locationCleared: (lid) => clearedByHim(g, lid),
  };
  const q = questOf(S), held = q && onHisOwn(n);
  hellsingHour(G, hour, !!held || g.talkingEnt?.npcId === HS_ID || !!g.offStage?.(HS_ID) || !!g.coop?.[HS_ID]?.lock);
}
// A place he has cleared by himself: empty, as if anyone had done it, and the story takes it from there.
function clearedByHim(g, lid) {
  const S = g.S;
  S.cleared[lid] = S.t; S.locKilled[lid] = [];
  if (lid === 'cemetery') {
    g.setFlag('zurrernorn.gone', 1); g.setFlag('khajit.dead', 1);
    g.chronicle('Hellsing the Revenant goes down into the crypt under E-Rantel\'s cemetery with a shotgun and comes up alone. The cult of Zurrernorn that was hiding there is finished, and Khajit Dale Badantel with it.', 'erantel');
    g.rumor('zurrernorn_broken', 'a man in a black hat went down into the old mausoleum in the cemetery at midnight. There was a cult down there, raising the dead. There isn\'t now.', 'erantel');
    if (S.flags['nfirea.taken'] && S.npcs.nfirea?.alive) { g.setFlag('nfirea.taken', 0); g.setFlag('nfirea.kept', 1); g.npcSet('nfirea', { away: false, taken: false }); }
  }
  if (lid === 'goblincamp') g.rumor('hs_goblincamp', 'the goblin camp in the forest is empty. Whoever did it left the shaman\'s staff snapped in half, stuck upright in the fire.', 'carne');
  if (lid === 'mine') g.rumor('hs_mine', 'somebody has been down the Old Iron Mine, and nothing has come out of it since.', 'erantel');
}
// Where he stands: at the spot you are both working, while a job of his is yours (game/entities.js npcTarget).
export function hunterTarget(g, n) {
  if (n.id !== HS_ID || g.city || g.tomb || !onHisOwn(n)) return null;
  const q = questOf(g.S), st = q && !q.hsRace && KT.curStage(q);
  return st?.site ? { x: Math.round(st.site.x) - 3, z: Math.round(st.site.z) + 3, loose: true, act: 'idle' } : null;
}

// ------------------------------------------------------------------------------------------------ standing with you, or not
// (nobody you have not met yet is near you: cine/scenes/hunter.js)
const nearHim = (g, r) => { const e = g.entities?.npc?.get(HS_ID), P = g.player?.body?.pos; return e && !e.unseen && P && Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z) <= r ? e : null; };
function unitOf(S, n, side) {
  const u = unitFromChar(charOf(S, n), side, { controlled: false, uid: HS_ID });
  u.npcRec = n; u.npcId = HS_ID;
  return u;
}
// He fights beside you against what comes at you when he is near, unless he has made up his mind about you, and
// wherever he is if it is the work you are sharing. Never twice (he may be in your party), never in a race.
export function hunterAllies(g, packs = []) {
  const S = g.S, n = recOf(S);
  if (!n || n.alive === false || n.away || n.inParty || n.lies || !charOf(S, n) || g.tomb) return [];
  const q = questOf(S), ours = q && !q.hsRace && packs.some((p) => p.contract && p.qid === q.id);
  if (!ours && (!onHisOwn(n) || !nearHim(g, 26) || (n.trust || 0) <= -20 || q?.hsRace || packs.some((p) => p.raid || p.riot))) return [];
  const u = unitOf(S, n, 'ally'), e = nearHim(g, 60); if (e) u.ent = e;
  return [u];
}
// ...and after it: if he went down, he went down.
export function hunterAfter(g, battle) {
  const S = g.S, n = recOf(S), u = battle?.units?.find((x) => x.uid === HS_ID && x.side === 'ally' && x.npcId === HS_ID);
  if (!n || !u || n.inParty) return;
  const c = charOf(S, n); if (c) { CH.restore(c); c.injured = 0; }
  if (battle.state === 'victory' && !questOf(S)) remember(n, today(S), 'Fought beside me on the road', { trust: 4, aff: 3 });
  if (u.alive || battle.state !== 'victory' || !onHisOwn(n)) return;
  if (n.careful || questOf(S)) { g.journal('Hellsing gets up again before you reach him, brushes off his coat, and says he only tripped.', true); return; }
  dieFor({ S, rumor: (...a) => g.rumor(...a) }, n, 'beside you');
  remember(n, today(S), 'Was there when I went down', { trust: 4 });
  g.journal('Hellsing is dead. He is quite definitely dead. He said once that you should give it a day or two.', true);
}
// He is killed for good, or as good as he ever is (game.js npcDie): by you, he remembers it, and comes to say so.
export function hunterKilled(g, cause = '') {
  const S = g.S, n = recOf(S), P = S.player?.name; if (!n) return;
  if (!P || !cause.includes(P)) return;
  remember(n, today(S), 'Killed me', { trust: -70, aff: -50 });
  mineOf(S).huntAt = S.t + 4 * DAY;
}
// Someone who has done nothing is attacked in front of him: he is on their side of it.
const INNOCENT = (t) => !['guard', 'captain', 'undead_guard', 'hero'].includes(t.role) && (t.karma ?? 0) > -100 && !t.rival && t.id !== HS_ID;
export function hunterDefends(g, targets) {
  const n = recOf(g.S); if (!onHisOwn(n) || n.lies || !nearHim(g, 24) || !targets.some(INNOCENT)) return [];
  return [unitOf(g.S, n, 'enemy')];
}
// What he makes of a crime of yours (game.js crime). seen: whether anybody saw it at all.
export function hunterCrime(g, kind, victim, seen = true) {
  const S = g.S, n = recOf(S); if (!n || n.alive === false || n.away || victim?.id === HS_ID || !['murder', 'assault'].includes(kind)) return;
  const H = mineOf(S), here = n.inParty || !!nearHim(g, 30), day = today(S);
  if (!here && !seen) return;
  const hit = kind === 'murder' ? (here ? 30 : 12) : here ? 10 : 3;
  remember(n, day, kind === 'murder' ? (here ? 'Killed somebody who had done nothing, in front of me' : 'Killed somebody who had done nothing') : 'Set on somebody who had done nothing', { trust: -hit, aff: -hit });
  if (kind === 'murder' && H.vow != null) { delete H.vow; H.broke = (H.broke || 0) + 1; remember(n, day, 'Gave me their word, and broke it', { trust: -60, aff: -40 }); H.huntAt = S.t + 6 * HOUR; }
  if (!n.inParty || kind !== 'murder') return;
  H.strikes = (H.strikes || 0) + 1;
  if (H.strikes < 2) { H.warn = 1; return; }
  g.dismiss(HS_ID, true);
  g.journal('Hellsing looks at what you have done. Then he picks up his gun, and puts his hat on, and walks away from you without a word.', true);
}

// ------------------------------------------------------------------------------------------------ enemies
export const isFoe = (S, n = recOf(S)) => !!n && !n.inParty && !n.guildNPC && ((n.trust || 0) <= FOE_TRUST || ((S.player.karma || 0) <= -300 && (S.crimes || []).filter((c) => c.kind === 'murder').length >= 3 && (n.trust || 0) < TRAVEL_TRUST));
// He is there, five paces off to one side of the road ahead (clear of the window), for as long as it takes; and then he is wherever he was (n.route put back).
function stepOut(g, n) {
  const P = g.player?.body?.pos, y = g.camera?.yaw || 0, R = n.route; if (!P || !R || n.out) return;
  for (const [d, a] of [[5, 1.05], [5, -1.05], [4, 1.3], [4, -1.3], [5, 0.6], [5, -0.6], [3, 0]]) {
    const x = Math.floor(P.x - Math.sin(y + a) * d), z = Math.floor(P.z - Math.cos(y + a) * d), h = g.groundHeight?.(x, z);
    if (h == null || Math.abs(h + 1 - P.y) > 2.5) continue;
    n.out = { x: R.x, z: R.z }; R.x = x; R.z = z;
    g.entities?.respawnNPC?.(HS_ID);
    return;
  }
}
function slipOff(g, n) {
  if (!n.out) return;
  if (n.route) { n.route.x = n.out.x; n.route.z = n.out.z; }
  delete n.out;
  g.entities?.respawnNPC?.(HS_ID);
}
function confront(g, n) {
  const S = g.S, H = mineOf(S), times = H.fights || 0;
  const later = (d) => { H.huntAt = S.t + d * DAY; };
  const first = !H.warned;
  H.warned = true; later(2); stepOut(g, n);
  if (g.ui.toast) g.sfx?.('error');
  const deeds = (S.crimes || []).filter((c) => c.kind === 'murder').length;
  const text = first
    ? `There is somebody standing in the road ahead of you, where there was nobody a moment ago. A black hat. A long coat. A gun, pointed at the ground.\n\n"I've been reading about you," says Hellsing. He holds up a little book. "${deeds ? `It's a list of names. ${deeds === 1 ? 'One' : deeds < 10 ? ONES[deeds][0].toUpperCase() + ONES[deeds].slice(1) : deeds} of them ${deeds === 1 ? 'is' : 'are'} yours.` : 'You\'ve been making a name for yourself. I don\'t like the name.'} I don't mind what you are. I've met worse things than you with better manners. I mind what you do." The gun has not moved. "So here's the only time I'll ask."`
    : H.broke ? '"You gave me your word," says the dark, on your left. A hammer goes back. "I wrote it down and everything."'
      : times ? 'You smell the powder before you see him. "You again," says Hellsing. "Me again."' : 'He is sitting on a milestone, waiting, with the gun across his knees. "I asked nicely," says Hellsing, and stands up.';
  const fight = () => foeFight(g, n, times >= 2 || (S.player.karma || 0) <= -400);
  const opts = [];
  if (!H.broke) opts.push({ label: '"I\'ll stop. You have my word."', fn: () => {
    H.vow = today(S); later(9); n.trust = Math.max(n.trust || 0, -30);
    remember(n, today(S), 'Gave me their word', {}); slipOff(g, n);
    g.ui.choice('Hellsing looks at you for a long time. Then he writes something in the book, and shuts it.\n\n"People do stop," he says. "I\'ve seen it. I\'m generally very pleased for them." He touches his hat. "I\'ll be about."\n\nThere is a little red mist on the road, and nobody standing in it.\n\n(He will hold you to it. Kill anyone who has done nothing, and he will come back, and there will be no second offer.)', [{ label: 'Go on', fn: () => {} }]);
  } });
  opts.push({ label: 'Fight him', threat: g.threat?.([unitOf(S, n, 'enemy')]), fn: fight });
  if (first) opts.push({ label: 'Say nothing, and walk past him', fn: () => { later(2); g.ui.choice('He lets you. You can feel him watching you the whole way down the road, and then you can feel that he has stopped, and that is worse.', [{ label: 'Go on', fn: () => slipOff(g, n) }]); } });
  g.ui.choice(text, opts);
}
function foeFight(g, n, toTheDeath) {
  const S = g.S, H = mineOf(S), day = today(S);
  const c = charOf(S, n); if (c) CH.restore(c);
  const u = unitOf(S, n, 'enemy'), e = g.entities?.npc?.get(HS_ID); if (e) u.ent = e;
  const B = g.startBattle({ enemies: [u], title: 'Hellsing has come for you', canFlee: true,
    meta: { hunter: true, ...(toTheDeath ? {} : { duel: true, yieldText: 'Hellsing puts one boot on your chest and looks down at you along the barrel for what feels like a year. "No," he says at last. "Not tonight. Think about it." When you can see straight again, he has gone.' }) },
    onEnd: (res) => {
      H.fights = (H.fights || 0) + 1; H.huntAt = S.t + (3 + Math.min(4, H.fights)) * DAY;
      if (c) CH.restore(c);
      if (res.state !== 'victory') { slipOff(g, n); remember(n, day, 'Lost to me, and walked away from it', {}); if (!toTheDeath) n.trust = Math.min(0, (n.trust || 0) + 8); return; }
      H.ask = 'beaten';
    } });
  if (!B) { H.huntAt = S.t + 6 * HOUR; slipOff(g, n); }
}
function beaten(g, n) {
  const S = g.S, H = mineOf(S), day = today(S); H.ask = null;
  slipOff(g, n);
  g.ui.choice('Hellsing is on his back in the road, with the gun out of reach and his hat still on. He is laughing, a little, though it obviously hurts.\n\n"Go on, then," he says. "Everyone does. It\'s a bore, but I\'m used to it."', [
    { label: 'Finish him', fn: () => { CH.addKarma(S.player, -10); g.npcDie(HS_ID, `Killed by ${S.player.name}`); n.trust = Math.min(n.trust || 0, -60); g.journal('You kill Hellsing the Revenant. It does not feel as final as it ought to.', true); } },
    { label: 'Hold out a hand and pull him up', fn: () => {
      H.spared = (H.spared || 0) + 1; CH.addKarma(S.player, 10);
      remember(n, day, 'Had me beaten, and pulled me up', { trust: 30, aff: 15 });
      if (H.spared >= 2) n.trust = Math.max(n.trust, 0);
      H.huntAt = S.t + 6 * DAY;
      g.ui.choice(H.spared >= 2 ? 'He takes it. This time he does not look surprised.\n\n"That\'s twice," says Hellsing. "I had you down as a monster. I might have had the wrong page." He tears one out of the little book, and lets the wind take it.\n\n(He will not come after you for what is past.)' : 'He looks at the hand for a while, as if it might be a trick. Then he takes it. His own is ice cold.\n\n"Well," says Hellsing, on his feet. "That\'s going to spoil my notes."', [{ label: 'Go on', fn: () => {} }]);
    } },
  ]);
}

// ------------------------------------------------------------------------------------------------ the work you share
const jobRng = (S, k) => new RNG(hashStr(`hsjob:${k}:${S.created ?? 0}:${Math.floor(S.t)}`));
export function makeWork(g, T, extra = {}) {
  const S = g.S, r = jobRng(S, T.k);
  const q = KT.makeContract({ title: T.title, desc: T.desc, stages: T.stages, scale: T.scale || [T.lo, T.hi], pay: [T.coin || 0, 0] }, r);
  if (!q) return null;
  delete q.patron; delete q.poster; delete q.bounty;
  T.stages.forEach((st, i) => { if (st.choose) q.stages[i].choose = st.choose; if (st.mercy) q.stages[i].mercy = st.mercy; });
  Object.assign(q, { id: `hs_${T.k}_${Math.floor(S.t)}`, tpl: `hs_${T.k}`, giver: HS_ID, giverName: HS_NAME, hs: T.k, given: S.t, ...extra });
  return q;
}
function begin(g, n, T, extra) {
  const q = makeWork(g, T, extra); if (!q) return null;
  KT.fixLevel(q, g.partyLevel()); q.reward.pts = 0; q.reward.rep = {};
  if (extra?.hsRace) q.reward.coin *= 2;
  q.state = 'active'; q.accepted = g.S.t;
  g.S.quests.push(q);
  n.wait = g.S.t + 2 * DAY; // he goes there, and waits for you
  g.journal(`Hellsing: ${q.title}. ${KT.progressText(q)}.`, true);
  g.sfx?.('quest');
  return q;
}
export const levelOf = (S) => CH.totalLevel(S.player);
export const nextChapter = (S) => CHAPTERS[mineOf(S).ch] || null;
const chapterReady = (S, n, C) => C && (n.trust || 0) >= C.trust && levelOf(S) >= C.lvl;
function chapterOpt(g, n, ent, home) {
  const S = g.S, C = nextChapter(S); if (!C || questOf(S)) return null;
  const back = { label: 'Not yet', fn: home };
  if ((n.trust || 0) < C.trust) return { label: `"There's something on your mind." · ${C.trust} trust`, fn: () => say(n, C.n === 1 ? '"There generally is."' : '"There is," says Hellsing. "Ask me again when I know you better. It\'s not that I don\'t want to tell you. I\'d like to be sure I\'m not wasting your evening."', [{ label: 'Back', fn: home }]) };
  if (levelOf(S) < C.lvl) return { label: `The Tally: ${C.title} · level ${C.lvl}`, fn: () => say(n, `"It isn't safe work, and I'd like you to walk home from it." He looks you over. "A few more winters. Level ${C.lvl}, if you count it that way."`, [{ label: 'Back', fn: home }]) };
  return { label: `The Tally (${C.n} of ${CHAPTERS.length}): ${C.title}`, quest: true, fn: () => say(n, told(n, C.offer), [
    { label: C.vigil ? 'Sit up with him till dawn' : 'Go with him', fn: () => { if (C.vigil) { vigil(g, n); return null; } const q = begin(g, n, C, {}); return q ? say(n, `"Good." He is already walking. "${KT.curStage(q).site.where.replace(/^./, (c) => c.toUpperCase())}. I'll see you there. Don't go in without me."`, [KIT.bye('Set out')]) : say(n, '"The road\'s washed out. Ask me tomorrow."', [{ label: 'Back', fn: home }]); } },
    back]) };
}
function jobOf(S) {
  const L = levelOf(S), list = JOBS.filter((j) => L >= j.scale[0] - 3 && L <= j.scale[1] + 15);
  const pool = list.length ? list : [JOBS[JOBS.length - 1]];
  return pool[hashStr(`hsjobday:${S.created ?? 0}:${today(S)}`) % pool.length];
}
const RACE_HOURS = 14;
function workOpts(g, n, ent, opts, home) {
  const S = g.S, H = mineOf(S), q = questOf(S);
  if (q) {
    opts.push({ label: `About "${q.title}"…`, quest: true, fn: () => (KT.finished(q) ? (finish(g, n, q), null) : say(n, `"${KT.progressText(q)}. ${q.hsRace ? 'I\'m not telling you anything else. It\'s a race.' : 'I\'ll be there.'}"`, [{ label: 'Back', fn: home }, { label: 'I can\'t do this now. (Give it up)', fn: () => { g.failQuest(q, 'You let it go.'); return say(n, '"All right. It\'ll keep. They always do."', [{ label: 'Back', fn: home }]); } }])) });
    return;
  }
  const c = chapterOpt(g, n, ent, home); if (c) opts.push(c);
  if ((n.trust || 0) > -20 && H.on !== today(S)) {
    const J = jobOf(S);
    opts.push({ label: 'Anything I can do?', fn: () => say(n, `${J.say}\n\n(Set to your party's level.)`, [
      { label: 'Do it together', fn: () => { H.on = today(S); const nq = begin(g, n, J, {}); return nq ? say(n, '"Good. Two of us, it\'s nearly a social occasion."', [KIT.bye('Set out')]) : null; } },
      ...((n.trust || 0) >= 10 && onHisOwn(n) ? [{ label: `"Race you to it." (${H.score.you} to you, ${H.score.him} to him)`, fn: () => { H.on = today(S); const nq = begin(g, n, J, { hsRace: true, deadline: S.t + RACE_HOURS * HOUR }); return nq ? say(n, `Hellsing takes out a watch, looks at it, and starts to smile. "${RACE_HOURS} hours. If I'm sitting on it when you get there, you buy." And he is gone, in a scatter of red.\n\n(You are on your own for this one. Double pay if you finish it in time.)`, [KIT.bye('Run')]) : null; } }] : []),
      { label: 'Not today', fn: home }]) });
  }
  // somewhere you would like him to go
  if ((n.trust || 0) >= TIP_TRUST && onHisOwn(n) && !n.tip && !REGIONS[n.place]) {
    const list = ['cemetery', 'crypt', 'goblincamp', 'mine'].filter((lid) => S.cleared[lid] == null && locGroupsLeft(S, lid) === LOCATIONS[lid].groups.length && !(S.locKilled?.[lid] || []).length && !(lid === 'cemetery' && (S.flags['zurrernorn.gone'] || S.arcsDone?.dance_of_death != null || today(S) > 5)) && !(S.quests || []).some((x) => x.kind === 'clear' && x.target?.loc === lid) && S.lair?.id !== lid);
    if (list.length) opts.push({ label: '"I know of a place you should look at."', fn: () => say(n, '"I\'m listening." The little book is already out.', [...list.map((lid) => ({ label: LOCATIONS[lid].name, fn: () => {
      n.tip = lid; n.route && (n.route.rest = 0);
      const text = { cemetery: '"Under the cemetery. In the middle of a city." He is very still. "Robes? Candles? A lot of small bones?" He writes one word, and underlines it. "Stay indoors tonight. If you hear bells, that\'s not me."', crypt: '"I know it. I\'ve been putting it off. There\'s a lich in it who talks."', goblincamp: '"Goblins near a village. Are they the kind who trade eggs, or the kind who don\'t?" He sees your face. "Right."', mine: '"Trolls. You need fire, and patience, and a coat you don\'t like."' }[lid];
      return say(n, `${text}\n\n(He will go there by himself, and it will be cleared when he has done.)`, [{ label: 'Back', fn: home }]);
    } })), { label: 'Never mind', fn: home }]) });
  }
}
function sitAgain(g, n) {
  g.ui.choice('You come to with your face in the wet grass. He is ten paces off, on his knees, with both arms wrapped round a fence post and his face against it. The post is smoking.\n\n"Again," says Hellsing, through his teeth. "It isn\'t dawn. Get up. Please."', [{ label: 'Get up', fn: () => vigil(g, n) }, { label: 'You cannot, tonight', fn: () => g.ui.choice('It is a very long night. He does not let go of the post. In the morning there is not much of it left, and he will not look at you, and he says it is all right, and that there is always another night.\n\n(Talk to him when you are ready to sit up with him again.)', [{ label: 'Go on', fn: () => {} }]) }]);
}
// The night in chapter four: he has the thing he keeps down, and you have him. Beaten, or outlasted till it burns out.
function vigil(g, n) {
  const S = g.S, L = Math.max(20, Math.min(n.lvl || 70, Math.round(g.partyLevel()) + 2));
  g.endTalk?.();
  const u = unitFromChar(buildHellsing(L), 'enemy', { uid: HS_ID });
  for (const c of g.partyChars()) CH.restore(c);
  const B = g.startBattle({ enemies: [u], title: 'The Last Dawn', canFlee: false,
    meta: { duel: true, unhurt: true, spar: true, vigil: true, lethal: false, yieldText: 'He goes through you as if you were a gate.' },
    onEnd: (res) => { for (const c of g.partyChars()) CH.restore(c); mineOf(S).ask = res.state === 'victory' ? 'dawn' : 'again'; } });
  if (B?.hsWax) { B.hsWax(u); const st = u.statuses.find((s) => s.id === 'eclform'); if (st) st.turns = st.over = 999; }
}
function chapterDone(g, n, C, extra = {}) {
  const S = g.S, H = mineOf(S);
  H.ch = Math.max(H.ch, C.n); n.wait = 0;
  remember(n, today(S), { ch1: 'Came to the empty farms with me', ch2: 'Read me the dates out of the barrow\'s book', ch3: 'Stood at Weir Cottage with me', ch4: 'Sat up with me till dawn', ch5: 'Took the list off the Gaoler with me' }[C.k], { trust: C.gain + (extra.trust || 0), aff: 10 });
  if (C.n >= 3) n.careful = true; // he takes no more chances with other people's lives
  if (C.k === 'ch5') { n.freed = true; }
  g.chronicle?.(C.k === 'ch5' ? `${S.player.name} and Hellsing the Revenant beat the Gaoler of Purgatory on the gallows hill and burn its list. Nobody else will be taken in his place.` : `${S.player.name} and Hellsing the Revenant: ${C.title}.`, 'erantel', { seen: true });
}
// Work done: what he says over it, on the spot, and your share.
function finish(g, n, q) {
  const S = g.S, H = mineOf(S), C = CHAPTER[q.hs], C1 = C && H.ch < C.n ? C : null;
  const end = (extra = {}) => { g.completeQuest(q); if (C1) chapterDone(g, n, C1, extra); else { n.wait = 0; remember(n, today(S), 'Did a job of work with me', { trust: 6, aff: 4 }); } g.updateHUD?.(); };
  if (q.hsRace) {
    H.score.you++;
    return void g.ui.choice(`Hellsing comes over the rise at a run, sees you, and slows down to a walk, as if he had been walking all along.\n\n"I stopped to help an old lady," he says.\n\n${H.score.you} to you, ${H.score.him} to him.`, [{ label: 'Hold out your hand for the money', fn: () => { end(); n.trust = Math.min(100, n.trust + 2); } }]);
  }
  if (C?.k === 'ch5' && C1) return void g.ui.choice(told(n, C.done), Object.entries(ENDINGS).map(([k, E]) => ({ label: E.label, fn: () => {
    CH.addKarma(S.player, E.karma); H.end = k;
    q.reward.items = [...(q.reward.items || []), ['struck_name', 1]];
    end({ trust: E.trust });
    g.ui.choice(E.text, [{ label: 'Go down the hill together', fn: () => {} }]);
  } })));
  const text = C1 ? told(n, C.done) : pickBy(S, ['"That\'s that." He wipes the sword on somebody\'s cloak and hands you your half. "You\'re getting good at this. I don\'t know whether to be pleased."', '"Nobody hurt who shouldn\'t have been," says Hellsing. "Put that one in the book." He counts out your share, coin by coin, and gets it right.', '"I\'ve had worse evenings. I\'ve had worse company." He considers you. "Not often in that order."', 'Hellsing looks at what is left of it, and takes his hat off for a moment, and puts it back on. "It was somebody, once," he says. "Here. Your half."'], 'job');
  g.ui.choice(text, [{ label: C1 ? 'Go on' : 'Take your share', fn: () => end() }]);
}
// A race he won, or a job you let go (game.js failQuest).
export function hunterFailed(g, q) {
  const S = g.S, n = recOf(S), H = mineOf(S); if (!n) return;
  n.wait = 0;
  if (!q.hsRace || !q.deadline || S.t < q.deadline) return;
  H.score.him++; remember(n, today(S), 'Raced me, and lost gracefully enough', { trust: 2 });
  g.journal(`Hellsing got there first: he was sitting on it, cleaning his nails, when word reached you. ${H.score.you} to you, ${H.score.him} to him.`, true);
}
// The place you were both looking for (game.js contractFound): what he says there, and what you decide.
export function hunterFound(g, q, text) {
  const n = recOf(g.S), prev = q.stages[q.stage - 1], st = KT.curStage(q);
  q.note = told(n || {}, text);
  if (prev?.choose) q.ask = prev.choose;
  q.tell = q.note + (st && !q.ask ? `\n\nNext: ${st.note.replace(/^./, (c) => c.toLowerCase())}, in ${st.site.where}.` : '');
  g.journal(`${q.title}: ${q.note.split('\n')[0]}`, true);
}
function askMarte(g, n, q) {
  const S = g.S;
  g.ui.choice(MARTE.ask, ['spare', 'kill'].map((k) => ({ label: MARTE[k].label, fn: () => {
    const M = MARTE[k]; delete q.ask; q.marte = k;
    CH.addKarma(S.player, M.karma); if (n) remember(n, today(S), k === 'spare' ? 'Let the widow at Weir Cottage be' : 'Killed the widow at Weir Cottage', { trust: M.trust, aff: Math.round(M.trust / 2) });
    if (k === 'spare') { q.stage++; q.killed = []; }
    const st = KT.curStage(q);
    g.ui.choice(`${M.text}\n\nNext: ${st.note.replace(/^./, (c) => c.toLowerCase())}, in ${st.site.where}.`, [{ label: 'Go on', fn: () => {} }]);
  } })));
}
// Beaten, a group of his (game.js contractGroupBeaten): the last of them, and it is finished where you stand (tick).

// ------------------------------------------------------------------------------------------------ now and then (Game.update)
export function hunterTick(g) {
  const S = g.S, n = recOf(S); if (!n || g.mode !== 'explore' || g.ui.modalOpen() || g.cinema || S.dead) return;
  const H = S.player.hs, q = questOf(S);
  if (q) {
    if (q.tell) { const t = q.tell; delete q.tell; g.ui.choice(`${q.title}\n\n${t}`, [{ label: 'Go on', fn: () => {} }]); return; }
    if (q.ask === 'marte') { askMarte(g, n, q); return; }
    if (KT.finished(q)) { if (n.alive === false || n.away) { g.completeQuest(q); return; } finish(g, n, q); return; }
  }
  if (!H) { if (isFoe(S, n)) mineOf(S).huntAt = S.t + 10 * HOUR; return; }
  if (H.ask === 'beaten') { beaten(g, n); return; }
  if (n.out) slipOff(g, n); // (nothing going on between you any more: a save loaded in the middle of it, say)
  if (H.ask === 'again') { H.ask = null; sitAgain(g, n); return; }
  if (H.ask === 'dawn') { H.ask = null; const C = CHAPTER.ch4; g.ui.choice(told(n, C.done), [{ label: 'Help him up', fn: () => { if (H.ch < C.n) chapterDone(g, n, C); } }]); return; }
  if (H.warn && n.inParty) { delete H.warn; g.ui.choice('Hellsing has not drawn his gun. He is looking at the body.\n\n"That one wasn\'t anybody\'s monster," he says.\n\nIt is a while before he looks at you. "I\'ll say this once, because I like you. I\'ve buried friends for less. Don\'t do it again where I can see it. Don\'t do it again."', [{ label: 'Say nothing', fn: () => {} }]); return; }
  if (!isFoe(S, n)) return;
  H.huntAt ??= S.t + 10 * HOUR;
  if (S.t < H.huntAt || !nightNow(S) || !onHisOwn(n) || REGIONS[n.place] || g.city || g.tomb || g.aboard || S.road || g.interior?.()) return;
  if (g.placeAt?.() && g.entities?.packs?.some((p) => p.inFight)) return;
  confront(g, n);
}

// ------------------------------------------------------------------------------------------------ talking to him
const VAMPIRES = new Set(['vampire', 'true_vampire', 'dhampir']);
function firstWords(g, n) {
  const S = g.S, id = S.player.race, R = RACES[id] || {}, k = S.player.karma || 0;
  if (k <= -150) return '"I know what you are," says Hellsing, "and I don\'t mean what you were born." He does not offer you his hand. "Mind yourself."';
  if (VAMPIRES.has(id)) return 'He looks at you over the red glasses for a moment, and then he moves up on the wall to make room.\n\n"You don\'t have to breathe on my account," says Hellsing. "Had anybody you shouldn\'t, lately? No? Then we\'ll get on."';
  if (R.undead) return '"Don\'t get up," says Hellsing, although you have not moved. "You\'re dead. So am I, on and off. It\'s not a crime. It\'s only what some people do with the evenings."';
  if (/demon|imp|devil|succub|fallen/.test(id)) return 'His thumb moves on the hammer of the gun, and then it stops.\n\n"No," he says, as if to himself. "Ask first." And to you: "Have you hurt anyone who didn\'t have it coming? Take your time. I can generally tell."';
  if (/angel/.test(id)) return 'Hellsing squints, and tips his hat down a little against the light of you.\n\n"One of the shiny ones. You\'re not here to improve me, are you? The last one tried, and we were both sorry."';
  if (R.acceptance === 'hostile' || R.acceptance === 'shunned') return '"They tell me I should shoot your kind on sight," says Hellsing. "They tell each other the same about mine." He holds out a gloved hand. "What do you do all day? That\'s the bit I go by."';
  return 'A tall man in a black hat. White hair, red glasses, a gun as long as your arm. He is very pale, and when he pulls the collar down to talk to you, you can see why.\n\n"You\'re not running," says Hellsing. "Good start."';
}
const HELLO = {
  low: ['"Evening." He glances past you, at the treeline, and back. "You\'re by yourself. That\'s either brave or it\'s bad planning."', '"Keep to the road after dark. If something calls you by name, it doesn\'t know you. It\'s guessing."', '"You\'ve got all your blood. I notice that sort of thing first. Sorry."'],
  mid: ['"You again." He sounds as if it might be good news. "Still got everything you were born with?"', '"I was just thinking that nobody had tried to kill me since breakfast, and that it was getting dull."', '"Sit down, if you like. I\'ve checked under it."'],
  high: ['"There you are," says Hellsing, and takes his boots off the other chair.', '"I had a bad dream, and you weren\'t in it. I thought I\'d mention it. It\'s a compliment."', 'He throws you something. It is an apple. "I can\'t taste them. You can. Tell me if it\'s any good."'],
  foe: '"I haven\'t decided about you," says Hellsing. "Well. I have. I\'m giving you time to change my mind."',
  done: ['"Nobody\'s died of me in weeks," says Hellsing. "I keep checking. It\'s wonderful."', '"I slept," he tells you, with some astonishment. "A whole day. No dreams. I woke up, and I was only tired."'],
  risen: '"I got better," says Hellsing. There is still earth on his collar.',
};
export function hello(g, n) {
  const S = g.S, t = n.trust || 0, H = mineOf(S);
  if (!H.met) { H.met = today(S); return firstWords(g, n); }
  if (isFoe(S, n)) return HELLO.foe;
  if (n.risen != null && today(S) - n.risen <= 1) return HELLO.risen;
  if (n.freed && H.ch >= 5) return pickBy(S, HELLO.done);
  return pickBy(S, t >= 45 ? HELLO.high : t >= 15 ? HELLO.mid : HELLO.low);
}
// What he is on, and what he has been at lately.
export function onNow(S, n) {
  const W = n.work, C = W && CASE[W.k];
  if (n.lies) return '"Nothing, for the moment. I\'m holding my ribs on. It passes."';
  if (W?.tip) return `"What you told me about. ${LOCATIONS[W.tip].name}. I'll let you know."`;
  if (!C) return '"Nothing at the moment. I don\'t like it. When it goes quiet, it only means nobody\'s told me yet."';
  if (W.stage === 'home') return '"I\'m on my way back from somewhere. Ask me what I\'ve been up to."';
  return `"${C.on}"\n\n(${KIND_NAME[C.kind].replace(/^./, (c) => c.toUpperCase())}${C.abroad ? `, in ${REGIONS[C.abroad].name}` : ''}. He is after ${C.foe[0]}.)`;
}
function lately(g, n, home) {
  const S = g.S, log = [...(n.log || [])].reverse().slice(0, 4);
  if (!log.length) return say(n, '"Walking, mostly. It\'s a big country, and people will live in all of it."', [{ label: 'Back', fn: home }]);
  const lines = log.map((e) => { const C = CASE[e.k], ago = today(S) - e.day, when = ago <= 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`;
    if (e.k === 'tip') return `${when}: "${LOCATIONS[e.lid]?.name}. As you said. You'd have liked it: it was horrible."`;
    return C ? `${when}: "${e.won ? C.won : LOST_SAY[e.day % LOST_SAY.length].replace(/\{foe\}/g, C.foe[0].replace(/^./, (c) => c.toUpperCase()))}"` : ''; }).filter(Boolean);
  return say(n, lines.join('\n\n') + (n.hunts ? `\n\n(${n.hunts} case${n.hunts === 1 ? '' : 's'} closed since you came to this world.)` : ''), [{ label: 'Back', fn: home }]);
}
function metMenu(g, n, home) {
  const S = g.S, list = MEETS.filter((M) => n.ties?.[M.id]).sort((a, b) => n.ties[b.id].day - n.ties[a.id].day);
  if (!list.length) return say(n, '"Nobody you\'d know. A great many people who wished they hadn\'t."', [{ label: 'Back', fn: home }]);
  return say(n, '"I meet all sorts," says Hellsing. "Who did you want to hear about?"', [...list.map((M) => ({ label: M.name[0].toUpperCase() + M.name.slice(1), fn: () => {
    const H = mineOf(S); if (!(H.heard ||= []).includes(M.id)) { H.heard.push(M.id); remember(n, today(S), `Asked me about ${M.name}`, { trust: 1, aff: 1 }); }
    return say(n, M.say[n.ties[M.id].how], [{ label: 'Someone else', fn: () => metMenu(g, n, home) }, { label: 'Back', fn: home }]);
  } })), { label: 'Back', fn: home }]);
}
const mult = (n) => ((n.trust || 0) >= JOIN_TRUST ? 0.85 : 1.15);
function bagMenu(g, n, home, line) {
  const S = g.S, goods = (n.bag || []).filter((s) => ITEMS[s.id] && !HELLSING_SPARE.includes(s.id) && !Object.values(HELLSING_KIT).includes(s.id) && s.n > 0);
  const spare = (n.bag || []).filter((s) => HELLSING_SPARE.includes(s.id)).map((s) => ITEMS[s.id].name);
  return { who: n.name, sub: `You have ${fmtCoins(S.coin)} · he has ${fmtCoins(n.gold || 0)}`, text: line || `He opens his coat. It is mostly pockets.${spare.length ? ` ${spare.join(', ')}: "Not for sale. Don't ask Betsy either, she's vain enough."` : ''}`, opts: [
    ...goods.map((s) => { const p = Math.max(1, Math.round((ITEMS[s.id].value || 1) * mult(n))); return { label: `${ITEMS[s.id].name}${s.n > 1 ? ` (${s.n})` : ''} · ${fmtCoins(p)}`, off: S.coin < p, fn: () => { S.coin -= p; n.gold = (n.gold || 0) + p; if (--s.n <= 0) n.bag.splice(n.bag.indexOf(s), 1); CH.invAdd(S.inv, s.id, 1); g.sfx?.('coin'); return bagMenu(g, n, home, '"Mind the stopper."'); } }; }),
    { label: 'Back', fn: home }] };
}
// back: where the talk goes back to when he is with you already (game/dialogue.js companion)
export function hunterTalk(g, n, ent, back = null, first = true) {
  const S = g.S, H = mineOf(S), c = charOf(S, n), day = today(S), t = n.trust || 0;
  const home = () => hunterTalk(g, n, ent, back, false), toHome = { label: 'Back', fn: home };
  const text = first ? hello(g, n) : '"Hm?"', foe = isFoe(S, n);
  const chat = () => { if (H.chat !== day) { H.chat = day; remember(n, day, 'Stopped to talk', { trust: 4, aff: 2 }); } };
  const opts = [];
  const q = questOf(S); if (q && KT.finished(q)) opts.push({ label: `It's done: ${q.title}`, quest: true, fn: () => { g.endTalk?.(); finish(g, n, q); return null; } });
  if (!foe) {
    opts.push({ label: 'What are you hunting?', fn: () => { chat(); return say(n, onNow(S, n), [{ label: 'What have you been up to lately?', fn: () => lately(g, n, home) }, { label: 'Who have you run into?', fn: () => metMenu(g, n, home) }, toHome]); } });
    KIT.talkOpt(g, n, opts, toHome);
    if (!(q && KT.finished(q))) workOpts(g, n, ent, opts, home);
    if (!n.inParty && !n.guildNPC) opts.push({ label: 'What do you carry?', fn: () => bagMenu(g, n, home) });
    if (!n.inParty && c && t >= 10 && n.sparred !== day) opts.push({ label: 'Practice a duel', fn: () => {
      n.sparred = day; g.endTalk();
      g.startBattle({ enemies: [unitFromChar(structuredClone(c), 'enemy', { uid: HS_ID })], title: 'Practice with Hellsing', solo: true, canFlee: false,
        meta: { duel: true, spar: true, solo: true, lethal: false, yieldText: 'The end of the barrel taps you, quite gently, on the forehead. "Bang," says Hellsing.' },
        onEnd: (res) => { const won = res.state === 'victory'; if (won) H.score.you++; else H.score.him++; remember(n, day, won ? 'Beat me in practice' : 'Practiced with me', { trust: won ? 5 : 3, aff: 2 }); } });
      return null;
    } });
    if (n.traveler && !n.guildNPC) {
      opts.push({ label: `Travel together${t < TRAVEL_TRUST ? ` · ${TRAVEL_TRUST} trust` : ''}`, fn: () => {
        if (t < TRAVEL_TRUST) return say(n, '"I work alone. People who work with me end up on a list." He seems to think that was funny, and then to think again. "Ask me when we\'ve done a job or two."', [toHome]);
        if ((S.player.karma || 0) < -50) return say(n, '"I like you. I don\'t like your week." He shakes his head. "Put a few things right first. Then ask me."', [toHome]);
        const err = g.recruit(n); if (err) return say(n, err, [toHome]);
        H.strikes = 0;
        return say(n, 'He shoulders the gun, looks back once down the road he was on, and shrugs.\n\n"I\'ll take the watch at night," says Hellsing. "All of it. You may as well get some use out of me."', [KIT.bye('Set out')]);
      } });
      if (t >= JOIN_TRUST) for (const w of [S.guild && 'guild', LR.holds(S) && 'lair'].filter(Boolean)) opts.push({ label: 'Join my ' + w, fn: () => {
        if (w === 'lair' && (S.player.karma || 0) < 0) return say(n, '"I spend my life going into places like yours to empty them." He considers. "Get a reputation for looking after people. Then I\'d live in a hole in the ground and be proud of it."', [toHome]);
        const err = g.guestJoin(n.id, w); if (err) return say(n, err, [toHome]);
        return say(n, w === 'lair' ? '"It\'s dark, it\'s damp, and there\'s something growling behind that door. I feel quite at home."' : '"Three hundred years, and nobody\'s ever given me a key before." He turns it over. "I\'ll want a room without a mirror. It isn\'t what you think. I\'m just not a morning person."', [KIT.bye()]);
      } });
    }
    if (!n.inParty && S.inv.some((s) => ITEMS[s.id] && ITEMS[s.id].type !== 'quest' && ITEMS[s.id].value > 0)) opts.push({ label: 'Offer a gift', fn: () => KIT.giftMenu(g, n, ent) });
  } else if (!H.broke && H.vow == null) opts.push({ label: '"I want to put it right."', fn: () => { H.vow = day; n.trust = Math.max(n.trust, -30); H.huntAt = S.t + 9 * DAY; return say(n, '"Then do that," says Hellsing. "I\'ll know." He writes something down.\n\n(He has your word. Kill anyone who has done nothing, and he will come for you.)', [toHome]); } });
  if (back) opts.push(back);
  else { if (!foe) opts.push({ label: 'Any news?', fn: () => KIT.news(g, n, ent) }); if (ent && !n.guildNPC) opts.push(KIT.attackOpt(g, n, ent)); }
  opts.push(KIT.bye());
  n.met = true;
  return { who: n.name, sub: withTrust(S, n, `${n.title || 'The Immortal Huntsman'} · ${c ? CH.buildLabel(c) + ' · ' : ''}Lv ${c ? CH.totalLevel(c) : n.lvl}`), text, opts };
}
// In your guild or your lair he has the same conversation, less the road.
export { hsWhere, workOpts, CASES, MONSTERS };
