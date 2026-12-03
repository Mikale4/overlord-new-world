// Conversations. A node is {who, sub, text, opts:[{label, fn, off}]}. An option's fn returns the next node,
// or nothing to close the conversation (it may open another screen such as a shop).
import * as CH from '../rpg/character.js';
import { ITEMS } from '../data/items.js';
import { RACES } from '../data/races.js';
import { CLASSES } from '../data/classes.js';
import { ROLE_INFO, remember, attitude } from '../sim/npcs.js';
import * as SOC from '../sim/society.js';
import * as Q from '../sim/quests.js';
import { unitFromMonster } from '../rpg/combat.js';
import { dayOf, hourOf, HOUR, DAY, fmtDate } from '../sim/time.js';
import { PLACES } from '../world/geo.js';
import { RNG, clamp, fmtCoins, hashStr } from '../core/math.js';

const INN_PRICE = { er_inn_copper: 12, er_inn_silver: 110, way_inn: 25 };
export const PROPERTIES = {
  er_forsale_a: { name: 'Two-storey townhouse, west E-Rantel', price: 6000, place: 'erantel' },
  er_forsale_b: { name: 'Small house, outer ward of E-Rantel', price: 3200, place: 'erantel' },
  carne_h7: { name: 'The empty Emmot cottage, Carne', price: 600, place: 'carne', when: (S) => S.flags['carne.raided'] && !S.flags['carne.emmots'] },
};

export function buildDialogue(g, kind, ctx) {
  if (kind === 'npc') return npcRoot(g, ctx.npc, ctx.ent);
  if (kind === 'sleeping') return sleeping(g, ctx.npc, ctx.ent);
  if (kind === 'companion') return companion(g, ctx.id);
  if (kind === 'altar') return altar(g);
  if (kind === 'guard_confront') return guardConfront(g, ctx);
  return { who: '...', text: '...', opts: [{ label: 'Leave', fn: () => null }] };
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

function greeting(g, n) {
  const S = g.S, att = attitude(n), name = pc(g).name;
  const h = hourOf(S.t);
  const special = CANON[n.id]?.(g, n);
  if (special) return special;
  if (n.mem.length && att === 'hateful') return `"You. I remember what you did." ${n.name} glares at you.`;
  if (att === 'terrified') return `${n.name} flinches away from you. "W-what do you want?"`;
  if (att === 'hostile') return `"What do you want?" ${n.name} doesn't bother to hide their dislike.`;
  if (att === 'warm' || att === 'devoted') return `"${name}! Good to see you."`;
  if (att === 'friendly') return `"Ah, ${n.met ? name : 'hello there'}. What can I do for you?"`;
  const tod = h < 11 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  const lines = {
    guard: `"${tod}. Keep out of trouble."`, captain: '"Make it quick. I\'ve a city to keep."', innkeeper: '"Room, drink, or trouble? I only sell the first two."',
    shopkeeper: '"Welcome! Have a look around."', smith: '"Mind the forge. What\'re you after?"', farmer: `"${tod}. Not from around here, are you?"`,
    child: '"Are you an adventurer? Do you have a sword?"', beggar: '"Spare a copper, friend?"', thug: '"You lost?"', adventurer: '"Another new face. Looking for work?"',
    mercenary: '"Need a blade? I don\'t come cheap, but I come sober."', priest: '"May the Four watch over you."', receptionist: '"Welcome to the Adventurers\' Guild of E-Rantel."',
    lizardman: '"A warm-blood. Speak, traveller."', goblin_ally: '"Oi. Friend of the village? Then you\'re all right."',
  };
  return lines[n.role] || `"${tod}."`;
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
  gazef: (g) => g.S.flags['gazef.friend'] ? '"You rode with my men. I won\'t forget it."' : '"Warrior-Captain Gazef Stronoff, of the Kingdom. Have you seen knights in Imperial armour?"',
  momon: () => '"Momon. Can I help you?" The black helm gives away nothing.',
  nabe: () => '"Do not speak to me, lowly mosquito."',
  brita: (g) => g.S.flags['brita.redpotion'] ? '"See this?" She holds up a potion as red as blood. "No alchemist in town has seen anything like it."' : '"What are you staring at? Buy your own drink."',
  lizzie: () => '"Buying or selling? I don\'t have all day."',
  ainzach: (g) => g.S.flags['erantel.sorcerer'] ? '"The Sorcerer King wants explorers, not exterminators. Times are changing."' : '"The guild needs capable people. Prove yourself on the board."',
  panasolei: () => '"Pheh... a visitor. Make it brief, I\'ve the whole city\'s accounts to look at."',
  igvarge: () => '"Mithril plate. Look at it closely. You\'ll never wear one."',
  zaryusu: (g) => g.S.flags['lizardmen.subjugated'] ? '"We live under the Great Cocytus now. It is... not what I feared."' : '"A warm-blood, this far into the marsh? Speak carefully."',
};

function about(g, n) {
  const ri = ROLE_INFO[n.role];
  const parts = [];
  if (n.bio) parts.push(n.bio);
  else parts.push(`${n.name}, ${(titleOf(n) || ri?.title || 'resident').toLowerCase()} of ${PLACES[n.place]?.name || n.place}.`);
  if (n.plate) parts.push(`Wears a ${n.plate} adventurer's plate.`);
  const att = attitude(n);
  parts.push(`They seem ${att} towards you.`);
  if (n.mem.length) parts.push(`They remember: ${n.mem.slice(-3).map((m) => m.text.toLowerCase()).join('; ')}.`);
  return parts.join(' ');
}

// ------------------------------------------------------------------ the main NPC conversation
function npcRoot(g, n, ent) {
  const S = g.S;
  if (!n || !n.alive) return { who: 'Nobody', text: 'There is no one here.', opts: [bye('Leave')] };
  // Heteromorph exposure: ordinary people panic
  if (g.acceptance() === 'hostile' && g.exposed() > 0.4 && !['guard', 'captain', 'hero', 'undead_guard', 'lizardman', 'goblin_ally'].includes(n.role) && n.aff < 40) {
    return {
      who: n.name, sub: titleOf(n), text: `${n.name} sees what you are and goes white. "M-monster! Stay back! Someone help!"`,
      opts: [
        { label: `"I mean you no harm." (Persuade ${Math.round(chance(g, 0.15, 'cha', 'persuasion', n) * 100)}%)`, fn: () => {
          CH.raiseSkill(pc(g), 'persuasion', 1);
          if (roll(chance(g, 0.15, 'cha', 'persuasion', n))) { remember(n, dayOf(S.t), 'Met a monster that spoke kindly', { fear: -10, aff: 5 }); return { who: n.name, text: '"...You talk like a person." They are still shaking, but they do not run.', opts: [{ label: 'Continue', fn: () => npcMenu(g, n, ent, true) }] }; }
          if (ent) ent.flee = 6; remember(n, dayOf(S.t), 'A monster spoke to me', { fear: 25 }); g.addBounty(n.place, 0, 'Monster sighting'); g.alarm = { place: n.place, t: S.t };
          return null;
        } },
        { label: 'Leave them be', fn: () => { if (ent) ent.flee = 4; return null; } },
        attackOpt(g, n, ent),
      ],
    };
  }
  return npcMenu(g, n, ent, false);
}

function npcMenu(g, n, ent, calmed) {
  const S = g.S;
  const opts = [];
  const node = { who: n.name, sub: titleOf(n) + (n.plate ? ` · ${n.plate} plate` : ''), text: calmed ? `${n.name} watches you warily.` : greeting(g, n), opts };
  n.met = true;
  opts.push({ label: 'Tell me about yourself.', fn: () => ({ who: n.name, sub: titleOf(n), text: about(g, n), opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }) });
  opts.push({ label: 'Heard any news?', fn: () => news(g, n, ent) });
  // Quests: turn-ins first
  for (const q of S.quests) {
    if (q.state !== 'active') continue;
    if (q.kind === 'deliver' && q.target.npc === n.id && CH.invCount(S.inv, q.target.item) >= (q.target.n || 1)) opts.push({ label: `Deliver: ${ITEMS[q.target.item].name} (${q.title})`, fn: () => { g.completeQuest(q); remember(n, dayOf(S.t), 'Delivered something to me', { aff: 6 }); return { who: n.name, text: '"Ah, thank you. I\'ve been waiting for this."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] }; } });
    if (q.kind === 'collect' && q.target.npc === n.id && !q.progress) opts.push({ label: `"You owe ${S.npcs[q.giver]?.name || 'someone'} ${q.target.coin} copper."`, fn: () => collectDebt(g, n, ent, q) });
    if (q.giver === n.id && Q.questReady(q, g.questCtx())) opts.push({ label: `Report: ${q.title}`, fn: () => {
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
  // Trade
  const shopId = n.shop || (n.role === 'merchant' ? (n.stallShop || 'food') : null);
  if (shopId && SOC.SHOPS[shopId]) {
    const open = !(n.role === 'merchant' && (hourOf(S.t) < 7 || hourOf(S.t) > 18.5));
    if (attitude(n) === 'hateful') opts.push({ label: 'Trade (they refuse to deal with you)', off: true, fn: () => null });
    else opts.push({ label: `Trade (${SOC.SHOPS[shopId].name})`, off: !open, fn: () => { g.ui.openShop(n, shopId); return null; } });
  }
  // Innkeeper: rooms
  const innB = n.role === 'innkeeper' && n.home && INN_PRICE[n.home] != null ? n.home : null;
  if (innB) {
    const price = Math.round(INN_PRICE[innB] * g.priceMods(n));
    const has = S.room && S.room.building === innB;
    opts.push({ label: has ? 'About my room...' : `Rent a room for the night (${fmtCoins(price)})`, fn: () => {
      if (has) return { who: n.name, text: `"Your room's paid until ${fmtDate(S.room.until)} morning. Room ${S.room.room + 1}, up the back."`, opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      if (S.coin < price) return { who: n.name, text: '"No coin, no room."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
      if (g.acceptance() === 'hostile' && g.exposed() > 0.3) return { who: n.name, text: '"Not to your kind. Out."', opts: [bye('Leave')] };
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
  // Recruitment
  if ((n.recruit || n.guildNPC) && !n.inParty) opts.push(recruitOpt(g, n, ent));
  // Gift
  if (S.inv.some((s) => ['food', 'consumable', 'material'].includes(ITEMS[s.id]?.type) || ITEMS[s.id]?.use?.food)) opts.push({ label: 'Offer a gift', fn: () => giftMenu(g, n, ent) });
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
  if (n.role !== 'hero') opts.push({ label: `Pick their pocket (${Math.round(pickChance(g, n, false) * 100)}%)`, fn: () => pickpocket(g, n, ent, false) });
  opts.push(attackOpt(g, n, ent));
  opts.push(bye());
  return node;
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
  return { who: n.name, text: out.join('\n\n'), opts: [{ label: 'Anything else?', fn: () => news(g, n, ent) }, { label: 'Back', fn: () => npcMenu(g, n, ent) }] };
}

function guildOptions(g, n, ent, opts) {
  const S = g.S;
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (S.rank === 'none') {
    opts.push({ label: 'I want to register as an adventurer.', fn: () => {
      if (g.acceptance() === 'hostile' && g.exposed() > 0.3) return { who: n.name, text: '"The guild does not register monsters." Her hand is already reaching for the bell to call the guards.', opts: [bye('Leave')] };
      S.rank = 'copper'; S.rankPts = 0;
      g.journal('Registered with the Adventurers\' Guild of E-Rantel as a copper-plate adventurer.', true);
      g.factionRep('guild', 5);
      const shun = g.acceptance() === 'shunned' && g.exposed() > 0.3 ? ' She looks at you for a long moment before she writes your name down.' : '';
      return { who: n.name, text: `"Name... ${S.player.name}. Copper plate." She slides a copper plate across the counter.${shun} "Copper adventurers take copper jobs. Work from the board. Raise your rank by completing requests. Don\'t die."`, opts: [back] };
    } });
    return;
  }
  const ready = S.quests.filter((q) => q.giver === 'guild' && Q.questReady(q, g.questCtx()));
  for (const q of ready) opts.push({ label: `Report: ${q.title}`, fn: () => { g.completeQuest(q); return { who: n.name, text: '"Request completed. Here is your reward, and the points are recorded."', opts: [back] }; } });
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
  const list = Object.entries(PROPERTIES).filter(([, p]) => (n.id === 'carne_chief' ? p.place === 'carne' : p.place === 'erantel') && (!p.when || p.when(S)));
  if (!list.length) return;
  opts.push({ label: 'Is there any property for sale?', fn: () => ({
    who: n.name,
    text: S.house ? `"You already own ${PROPERTIES[S.house]?.name || 'a house'}. One is enough for anyone."` : '"There is, for the right price."',
    opts: [
      ...(S.house ? [] : list.map(([bid, p]) => {
        const price = Math.round(p.price * (g.acceptance() === 'shunned' && g.exposed() > 0.3 ? 1.5 : 1));
        return { label: `Buy: ${p.name} — ${fmtCoins(price)}`, off: S.coin < price, fn: () => {
          if (g.acceptance() === 'hostile' && g.exposed() > 0.3) return { who: n.name, text: '"I will not sell to... to whatever you are."', opts: [bye('Leave')] };
          if (S.coin < price) return { who: n.name, text: '"You don\'t have the money."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
          S.coin -= price; S.house = bid;
          g.journal(`You bought property: ${p.name}. The beds and chests inside are yours.`, true);
          return { who: n.name, text: '"Here is the deed and the key. It\'s yours."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
        } };
      })),
      { label: 'Back', fn: () => npcMenu(g, n, ent) },
    ],
  }) });
}

function recruitOpt(g, n, ent) {
  const S = g.S, R = n.recruit || { cls: 'fighter', lvl: 1, aff: -100, wage: 0 };
  const back = { label: 'Back', fn: () => npcMenu(g, n, ent) };
  if (n.guildNPC) return { label: 'Come with me.', fn: () => { const err = g.recruit(n, 0); return { who: n.name, text: err || '"At once."', opts: [back] }; } };
  if (R.wage) return { label: `Hire ${n.name} (${fmtCoins(R.wage)} per day)`, fn: () => {
    if (S.coin < R.wage) return { who: n.name, text: '"Pay up front, at least the first day."', opts: [back] };
    if (g.acceptance() === 'hostile' && g.exposed() > 0.3) return { who: n.name, text: '"I don\'t work for monsters."', opts: [back] };
    const err = g.recruit(n, R.wage);
    if (err) return { who: n.name, text: err, opts: [back] };
    S.coin -= R.wage;
    return { who: n.name, text: '"Done. I\'ll take my pay each morning. Miss a day and I walk."', opts: [bye('Let\'s go')] };
  } };
  return { label: `Ask ${n.name} to join you`, fn: () => {
    if ((n.aff || 0) < R.aff) return { who: n.name, text: `"Join you? I barely know you." (They need to like you more: ${n.aff}/${R.aff})`, opts: [back] };
    const err = g.recruit(n, 0);
    return { who: n.name, text: err || '"Why not. It beats sitting in this inn."', opts: [back] };
  } };
}

function giftMenu(g, n, ent) {
  const S = g.S;
  const items = S.inv.filter((s) => { const it = ITEMS[s.id]; return it && it.type !== 'quest' && it.value > 0; }).slice(0, 10);
  return {
    who: n.name, text: 'What will you give?',
    opts: [
      ...items.map((s) => ({ label: `${ITEMS[s.id].name} (${fmtCoins(ITEMS[s.id].value)})`, fn: () => {
        CH.invRemove(S.inv, s.id, 1);
        const v = ITEMS[s.id].value;
        const gain = Math.min(15, Math.round(2 + Math.sqrt(v) / 2) - (n.gifts || 0));
        n.gifts = (n.gifts || 0) + 1;
        remember(n, dayOf(S.t), `Gave me ${ITEMS[s.id].name}`, { aff: Math.max(1, gain), trust: 2 });
        return { who: n.name, text: gain > 6 ? '"For me? Thank you, really!"' : '"Oh. Thanks."', opts: [{ label: 'Back', fn: () => npcMenu(g, n, ent) }] };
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

function pickChance(g, n, asleep) {
  const c = pc(g), A = CH.effAttrs(c);
  let p = 0.25 + (A.dex - 10) * 0.04 + (c.skills.stealth || 0) / 200 + ((c.classes.thief || 0) + (c.classes.assassin || 0) + (c.classes.ninja || 0)) * 0.04;
  if (asleep) p += 0.3;
  if (['guard', 'captain', 'adventurer'].includes(n.role)) p -= 0.15;
  return clamp(p, 0.05, 0.95);
}
function pickpocket(g, n, ent, asleep) {
  const S = g.S;
  CH.raiseSkill(pc(g), 'stealth', 2);
  if (roll(pickChance(g, n, asleep))) {
    const take = Math.max(1, Math.floor((n.gold || 20) * (0.2 + Math.random() * 0.3)));
    n.gold = Math.max(0, (n.gold || 20) - take);
    S.coin += take;
    CH.addKarma(pc(g), -4); CH.addDeed(pc(g), 'thefts', 1);
    return { who: n.name, text: `You lift ${fmtCoins(take)} without them noticing.`, opts: [bye('Walk away casually')] };
  }
  if (ent) ent.talking = false;
  g.crime('theft', n.place, n, 'tried to pick their pocket', 40);
  return { who: n.name, text: `"Hey! Thief! THIEF!"`, opts: [bye('Run')] };
}

// ------------------------------------------------------------------ violence
function templateFor(n) {
  if (n.id === 'ainz' || n.id === 'momon') return ['ainz', 100];
  if (n.id === 'nabe') return ['shalltear', 63];
  if (n.id === 'gazef') return ['gazef', 32];
  if (n.role === 'undead_guard') return ['death_knight', 35];
  if (n.role === 'guard' || n.role === 'captain') return ['guard', n.lvl || 8];
  if (n.role === 'adventurer' || n.role === 'mercenary') return ['mercenary', n.lvl || 5];
  if (n.role === 'lizardman') return ['lizardman', n.lvl || 8];
  if (n.role === 'goblin_ally') return ['hobgoblin', n.lvl || 8];
  if (n.role === 'mage' || n.role === 'apothecary') return ['cultist', n.lvl || 6];
  return ['bandit', Math.max(1, n.lvl || 1)];
}
export function npcEnemy(n) {
  const [mid, lvl] = templateFor(n);
  const u = unitFromMonster(mid, 'enemy', { lvl, name: n.name });
  u.npcRec = n; u.npcId = n.id;
  if (!['ainz', 'shalltear', 'gazef', 'death_knight', 'guard', 'mercenary'].includes(mid)) { u.s.dmg = [1 + lvl, 3 + lvl * 1.5]; }
  return u;
}
function attackOpt(g, n, ent) {
  return { label: 'Attack', fn: () => ({
    who: n.name, text: n.role === 'hero' ? `You are about to attack ${n.name}. This is almost certainly suicide.` : `Attack ${n.name}? This is a crime, and people will remember it.`,
    opts: [{ label: 'Yes, attack', fn: () => { startNPCFight(g, [n], n.place, 'attacked'); return null; } }, { label: 'No', fn: () => npcMenu(g, n, ent) }],
  }) };
}
export function startNPCFight(g, targets, place, verb) {
  const S = g.S, pos = g.player.body.pos;
  g.endTalk();
  const enemies = targets.map(npcEnemy);
  // guards nearby join in
  const extra = g.entities.list.filter((e) => e.kind === 'npc' && e.state !== 'sleep' && ['guard', 'captain', 'undead_guard'].includes(S.npcs[e.npcId]?.role) && !targets.some((t) => t.id === e.npcId) && Math.hypot(e.body.pos.x - pos.x, e.body.pos.z - pos.z) < 22).slice(0, 3);
  for (const e of extra) enemies.push(npcEnemy(S.npcs[e.npcId]));
  const victims = targets.filter((t) => !['guard', 'captain', 'undead_guard', 'hero'].includes(t.role));
  if (verb) for (const t of victims) g.crime('assault', place, t, `${verb} ${t.name}`, 60);
  const heroes = enemies.some((u) => ['ainz', 'shalltear', 'gazef', 'death_knight'].includes(u.mid));
  g.startBattle({
    enemies, title: enemies.length > 1 ? `${enemies[0].name} and others` : enemies[0].name, canFlee: !heroes,
    meta: { lethal: heroes, npcFight: true },
    onEnd: (res, battle) => {
      for (const u of battle.units) {
        if (!u.npcId) continue;
        const n = S.npcs[u.npcId];
        if (!n) continue;
        if (!u.alive) {
          g.npcDie(n.id, `Killed by ${S.player.name}`);
          S.coin += Math.floor((n.gold || 0) * 0.6);
          if (!['guard', 'captain', 'undead_guard'].includes(n.role) || verb) g.crime('murder', n.place, null, `killed ${n.name}`, ['guard', 'captain'].includes(n.role) ? 400 : 250);
          else g.crime('murder', n.place, null, `killed ${n.name}`, 400);
          for (const o of Object.values(S.npcs)) if (o.place === n.place && o.alive && o.home === n.home && o.id !== n.id) remember(o, dayOf(S.t), `You killed ${n.name}`, { aff: -80, fear: 40 });
          g.chronicle(`${n.name} of ${PLACES[n.place]?.name || n.place} was killed by ${S.player.name}.`, n.place, { seen: true });
          if (n.unique || n.canon) g.setFlag('dead.' + n.id, 1);
        } else remember(n, dayOf(S.t), 'You attacked me', { aff: -50, trust: -50, fear: 25 });
      }
      if (res.state === 'defeat' && !heroes) {
        // the guards drag you to the cells
        g.jail(Math.max(1, Math.ceil((S.bounty[place] || 100) / 150)), place);
      }
    },
  });
}

// ------------------------------------------------------------------ other conversations
function sleeping(g, n, ent) {
  return {
    who: n.name, sub: 'Asleep', text: `${n.name} is asleep.`,
    opts: [
      { label: 'Wake them', fn: () => { remember(n, dayOf(g.S.t), 'Woke me up in the night', { aff: -6 }); ent.state = 'idle'; ent.lying = false; ent.woke = 30; return npcMenu(g, n, ent); } },
      { label: `Search their pockets (${Math.round(pickChance(g, n, true) * 100)}%)`, fn: () => pickpocket(g, n, ent, true) },
      { label: 'Kill them in their sleep', fn: () => ({
        who: n.name, text: 'Murder a sleeping person? Your karma will suffer, and if anyone sees, you will be hunted.',
        opts: [{ label: 'Do it', fn: () => {
          g.npcDie(n.id, `Murdered in their sleep by ${g.S.player.name}`);
          CH.addKarma(pc(g), -80); CH.addDeed(pc(g), 'murders', 1);
          const seen = g.crime('murder', n.place, null, `murdered ${n.name} in their sleep`, 500);
          g.chronicle(`${n.name} was found murdered in bed${seen ? `; witnesses name ${g.S.player.name}` : '. No one saw the killer'}.`, n.place, { seen: true });
          g.rumor('murder_' + n.id, `${n.name} was murdered in bed${seen ? ` by a stranger called ${g.S.player.name}` : ''}.`, n.place in g.S.markets ? n.place : 'erantel');
          return null;
        } }, { label: 'No', fn: () => null }],
      }) },
      bye('Leave them'),
    ],
  };
}

function companion(g, id) {
  const S = g.S, c = S.companions[id];
  if (!c) return { who: '?', text: '', opts: [bye()] };
  const d = CH.derived(c);
  const n = S.npcs[id];
  return {
    who: c.name, sub: `${RACES[c.race].name} · ${CH.buildLabel(c)} · Lv ${CH.totalLevel(c)}`,
    text: `HP ${Math.round(c.hp)}/${d.maxHp} · MP ${Math.round(c.mp)}/${d.maxMp}.${c.pendingLevels ? ` ${c.name} can advance ${c.pendingLevels} level(s) — open the Party menu.` : ''}${S.hires[id] ? ` Paid ${fmtCoins(S.hires[id].wage)} each morning.` : ''}${c.karma > 150 && S.player.karma < -150 ? `\n\n${c.name} has been looking at you differently lately.` : ''}`,
    opts: [
      { label: `In battle: ${c.tactic === 'manual' ? 'I give the orders' : 'act on your own'} (switch)`, fn: () => { c.tactic = c.tactic === 'manual' ? 'auto' : 'manual'; return companion(g, id); } },
      { label: 'Part ways here', fn: () => { g.dismiss(id); if (n) n.aff = Math.max(n.aff, 10); return null; } },
      bye('Let\'s keep moving'),
    ],
  };
}

function altar(g) {
  const S = g.S;
  const opts = [
    { label: 'Pray for a while (30 min)', fn: () => { g.advanceTime(1800); const c = pc(g); if (RACES[c.race].undead) return { who: 'Altar of the Four', text: 'The holy symbols seem to press against your skin like a hand pushing you away. Nothing answers you.', opts: [bye('Leave')] }; c.mp = Math.min(CH.derived(c).maxMp, c.mp + 5); CH.addKarma(c, 1); return { who: 'Altar of the Four', text: 'You kneel. For a while, the noise of the world falls away.', opts: [bye('Rise')] }; } },
  ];
  for (const amt of [50, 500]) opts.push({ label: `Donate ${fmtCoins(amt)} to the temple`, off: S.coin < amt, fn: () => { if (S.coin < amt) return null; S.coin -= amt; CH.addKarma(pc(g), amt / 25); g.factionRep('temple', amt / 50); return { who: 'Altar of the Four', text: 'A priest nods his thanks as the coins drop into the offering box.', opts: [bye('Leave')] }; } });
  opts.push(bye('Leave'));
  return { who: 'Altar of the Four Great Gods', text: 'Candles burn before the symbols of the Four: Fire, Water, Wind and Earth.', opts };
}

function guardConfront(g, ctx) {
  const S = g.S, place = ctx.place;
  const leader = S.npcs[ctx.guards[0].npcId];
  ctx.guards.forEach((e) => { e.talking = true; });
  g.talkingEnts = ctx.guards;
  const release = () => { ctx.guards.forEach((e) => { e.talking = false; }); };
  const fight = () => { release(); startNPCFight(g, ctx.guards.map((e) => S.npcs[e.npcId]).filter(Boolean), place, null); return null; };
  if (ctx.monster) {
    const p = chance(g, 0.05, 'cha', 'persuasion', leader);
    return {
      who: leader.name, sub: 'City Guard', text: `"A ${RACES[S.player.race].name.toLowerCase()} inside the walls! Surround it!" Spears come down to point at you.`,
      opts: [
        { label: `"I'm no threat. I'll leave peacefully." (${Math.round(p * 100)}%)`, fn: () => { release(); if (roll(p)) { g.guardCool = S.t + 3 * HOUR; return { who: leader.name, text: '"...Out. Through the nearest gate, right now. If we see you again, we won\'t talk."', opts: [bye('Leave')] }; } return fight(); } },
        { label: 'Fight', fn: fight },
        { label: 'Run', fn: () => { release(); g.guardCool = S.t + HOUR; return null; } },
      ],
    };
  }
  const b = S.bounty[place] || 0;
  const p = chance(g, b < 80 ? 0.2 : 0.02, 'cha', 'persuasion', leader);
  return {
    who: leader.name, sub: 'City Guard', text: `"Halt! You're wanted in ${PLACES[place]?.name || place} for your crimes. Pay a fine of ${fmtCoins(b)} or come with us."`,
    opts: [
      { label: `Pay the fine (${fmtCoins(b)})`, off: S.coin < b, fn: () => { release(); if (S.coin < b) return null; S.coin -= b; S.bounty[place] = 0; g.journal(`Paid a fine of ${fmtCoins(b)} in ${PLACES[place]?.name}.`); return { who: leader.name, text: '"Right. Keep your nose clean."', opts: [bye()] }; } },
      { label: `Talk your way out (${Math.round(p * 100)}%)`, fn: () => { release(); CH.raiseSkill(pc(g), 'persuasion', 2); if (roll(p)) { S.bounty[place] = Math.floor(b / 2); return { who: leader.name, text: '"...A misunderstanding, is it? Fine. Half the fine, and I never saw you." (Bounty halved.)', opts: [bye()] }; } return { who: leader.name, text: '"Nice try."', opts: [{ label: 'Go quietly to the cells', fn: () => { g.jail(Math.max(1, Math.ceil(b / 150)), place); return null; } }, { label: 'Fight', fn: fight }] }; } },
      { label: `Go quietly (${Math.max(1, Math.ceil(b / 150))} day(s) in the cells)`, fn: () => { release(); g.jail(Math.max(1, Math.ceil(b / 150)), place); return null; } },
      { label: 'Resist arrest', fn: fight },
    ],
  };
}
void CLASSES; void SOC.FACTIONS;
