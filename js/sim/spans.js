// Events that last. Most of the timeline's events (sim/director.js) are moments: they happen, and what they change
// stays changed. These are spans: each opens when the event it starts from has happened (the way it names), holds
// while it runs (people away, prices up, what people say), and closes when its end comes: another event, a condition
// of its own, or its time running out. What happens at the close can turn on what you did earlier in the story.
//
// What the story establishes: the Kingdom's levy for the Katze Plains and its losses there; E-Rantel ceded to the
// Sorcerer King and uneasy under him; the guild's hunt for a vampire; the lizardmen's war; the burned streets of the
// royal capital; the Holy Kingdom's war with Jaldabaoth, and the Sorcerer King's going there; the Sorcerer Kingdom's
// war on the Re-Estize Kingdom. Who of the borderlands' ordinary people goes with the levy, how many come home and
// when, who leaves E-Rantel after the cession and who comes back, and what each of these does to prices, are this game's.
//
// Kept in S.spans: { [id]: { from, to, how, ... } } (from/to: game times; how: why it closed). A save from before
// spans whose span has already come and gone is closed quietly when loaded, with nothing played out.
import { DAY, HOUR } from './time.js';
import { RNG, hashStr } from '../core/math.js';
import { outcome } from './director.js';

const alive = (G, id) => !!G.S.npcs[id]?.alive;
const said = (n) => (n === 1 ? 'one man' : `${n} men`);
const people = (n) => (n === 1 ? 'one person' : `${n} people`);
const rng = (S, tag) => new RNG(hashStr(tag) ^ ((S.seed || 1) * 2654435761));

// Ordinary people of the borderlands a span can take away for a while, in a fixed order: not the story's own, not
// yours (party, guild, lair, spouse or sweetheart), not in an adventurer team, not anyone keeping a shop or giving
// you work, and not away already.
function pool(S, places, roles, sex) {
  const teams = new Set(Object.values(S.teams || {}).flatMap((t) => t.members || []));
  const busy = new Set((S.quests || []).filter((q) => q.state === 'active').flatMap((q) => [q.giver, q.from]));
  return Object.values(S.npcs).filter((n) => n.alive && !n.canon && !n.away && !n.inParty && !n.guildNPC && !n.lairNPC && !n.city && !n.shop
    && places.includes(n.place) && roles.includes(n.role) && (!sex || n.sex === sex)
    && S.spouse !== n.id && !((n.romance || 0) > 0) && !n.parentOf && !n.family && !teams.has(n.id) && !busy.has(n.id))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}
// how many of a place's people a span has taken (or lost), for what people say there (sim/talk.js span)
const tally = (ids, S) => ids.reduce((o, id) => { const p = S.npcs[id]?.place; if (p) o[p] = (o[p] || 0) + 1; return o; }, {});
function setTarget(S, place, cats) {
  const T = ((S.marketTargets ||= {})[place] ||= {});
  for (const [k, v] of Object.entries(cats)) { if (v == null) delete T[k]; else T[k] = v; }
}

// The levy: the places and the men it draws on, and how many it takes
export const LEVY = { places: ['hollin', 'erantel', 'waystation'], roles: ['farmer', 'villager', 'laborer'], share: 0.5 };
// E-Rantel after the cession: who may leave
export const LEAVERS = { roles: ['merchant', 'villager', 'laborer', 'clerk', 'barmaid', 'adventurer'] };

// How E-Rantel takes the cession, from what came before (0..3): Momon ended the Dance of Death for the city, Momon has
// been its adamantite since the vampire, and you are one of its own (its people think well of you, 40 or more) and
// were there when it was ceded. The more of these, the fewer leave and the more come back.
export function cityTrust(G) {
  const S = G.S;
  let n = 0;
  if (outcome(S, 'momon_ends') === 'story') n++;
  if (outcome(S, 'adamantite') === 'story') n++;
  if ((S.factions?.erantel || 0) >= 40 && S.outcomes?.sorcerer_kingdom?.seen) n++;
  return n;
}
export const LEAVE_SHARE = [0.4, 0.3, 0.2, 0.12];
export const BACK_SHARE = [0.25, 0.4, 0.55, 0.7];

export const SPANS = [
  // the guild's hunt for the vampire, until Momon comes back adamantite (or the hunt has nothing left to hunt)
  { id: 'vampire_hunt', label: 'The hunt for the vampire', from: 'vampire_hunt', ends: 'adamantite', heard: ['vampire_hunt'],
    now: () => 'Kralgra, Rainbow, Heavenly Wolf and Momon\'s team are out after a vampire in the forest north of E-Rantel. Their tables at the guild stand empty.' },
  // the lizardmen's war: from the first army at the lake to Cocytus
  { id: 'lake_war', label: 'War on the great lake', from: 'lizard_first', on: 'any', ends: 'lizard_second', heard: ['lizard_war1'],
    open(G) { G.setFlag('lake.war', 1); setTarget(G.S, 'greenclaw', { food: 0.5, weapon: 0.6 }); },
    close(G) { G.setFlag('lake.war', 0); setTarget(G.S, 'greenclaw', { food: null, weapon: null }); },
    now: () => 'The tribes of the great lake have beaten off one undead army and wait behind Green Claw\'s walls for what comes next. Every fish and every spear at the lake goes to the war.' },
  // the night of the demons' fire, until the burned block of the capital is built again
  { id: 'capital_fire', label: 'The burned streets of the capital', from: 'capital_riot', ends: 'capital_rebuilt', heard: ['jaldabaoth'],
    now: () => 'A block of the royal capital\'s merchant district, east of the plaza, stands burned to the shells. Its families shelter in the temple while it is built again.' },
  // The Katze campaign: from the muster to the battle. Men of the borderlands go with the levy; the army buys up
  // grain and arms; when the battle is over, many of the men are dead.
  { id: 'katze_levy', label: 'The levy for the Katze Plains', from: 'muster', ends: 'massacre', heard: ['muster'],
    open(G, sp) {
      const S = G.S, r = rng(S, 'levy'), L = LEVY;
      const men = pool(S, L.places, L.roles, 'm').filter(() => r.chance(L.share));
      for (const n of men) G.npcSet(n.id, { away: true, levy: 'katze' });
      sp.men = men.map((n) => n.id);
      sp.went = tally(sp.men, S);
      setTarget(S, 'erantel', { food: 0.7, weapon: 0.55, armor: 0.6 });
      setTarget(S, 'hollin', { food: 0.8 });
      const known = men.filter((n) => n.met);
      if (men.length) G.journal?.(`The levy takes ${said(men.length)} from E-Rantel, Hollin Hamlet and the Waystation for the Katze Plains${known.length ? `, ${known.slice(0, 3).map((n) => n.name).join(', ')}${known.length > 3 ? ' and others you know' : ''} among them` : ''}. The army's quartermasters buy up grain and arms; prices in E-Rantel climb.`);
    },
    // How many die: half of them; more (six in ten) if there was no Gazef Stronoff to duel the Sorcerer King, fewer
    // (four in ten) if you stood in the Royal Army's line that day. Those who live walk home over the next week.
    close(G, sp) {
      const S = G.S, r = rng(S, 'katze'), m = S.outcomes?.massacre;
      let p = 0.5;
      if (m?.how === 'no_gazef') p += 0.1;
      if (m?.seen && S.service?.veteran === 'katze') p -= 0.1;
      const dead = [], back = [];
      for (const id of sp.men || []) {
        const n = S.npcs[id];
        if (!n || n.levy !== 'katze') continue;
        const roll = r.next(), days = 2 + r.float(0, 5); // (both drawn for every man, so a worse day only adds to the dead)
        if (!n.alive) { delete n.levy; continue; }
        if (roll < p) { G.npcDie(id, 'Died at the Katze Plains, with the Kingdom\'s levy'); delete n.levy; dead.push(id); }
        else { n.levy = 'home'; n.levyBack = S.t + days * DAY; back.push(id); }
      }
      sp.dead = dead; sp.lost = tally(dead, S); sp.back = back;
      setTarget(S, 'erantel', { weapon: null, armor: null });
      const known = dead.map((id) => S.npcs[id]).filter((n) => n.met);
      if (dead.length) G.journal?.(`Of the ${said(dead.length + back.length)} the levy took from E-Rantel, Hollin Hamlet and the Waystation, ${dead.length} died at Katze${known.length ? `: ${known.slice(0, 3).map((n) => n.name).join(', ')}${known.length > 3 ? ' and others you knew' : ''} among them` : ''}. The rest are walking home.`, known.length > 0);
      // your own people: the men your lands sent (rpg/careers.js levy) did not all come back
      const T = S.title;
      if (T?.levy?.choice === 'men' && T.fiefs?.length) {
        T.mood = Math.max(0, (T.mood ?? 60) - 12);
        G.journal?.('Not all the men your lands sent to Katze will come home, and your people know who sent them.', true);
      }
    },
    now: (G, sp) => `The levy has taken ${said(sp.men?.length || 0)} of E-Rantel, Hollin Hamlet and the Waystation to the war camp on the Katze Plains. The army buys up grain and arms, and prices in E-Rantel have climbed.` },
  // The levy comes home: those who lived through Katze, over a week; it ends when the last of them is home.
  { id: 'homecoming', label: 'The levy comes home', from: 'massacre', on: 'any', heard: ['massacre'],
    until: (G) => (Object.values(G.S.npcs).some((n) => n.levy === 'home') ? null : 'home'), cap: 14 * 24,
    tick(G, sp, t) {
      for (const n of Object.values(G.S.npcs)) {
        if (n.levy !== 'home' || t < (n.levyBack || 0)) continue;
        comeHome(G, n);
      }
    },
    close(G) {
      for (const n of Object.values(G.S.npcs)) if (n.levy === 'home') comeHome(G, n);
      setTarget(G.S, 'erantel', { food: null });
      setTarget(G.S, 'hollin', { food: null });
    },
    now: (G) => {
      const S = G.S, L = S.spans?.katze_levy, out = Object.values(S.npcs).filter((n) => n.levy === 'home').length;
      return `What is left of the levy is walking home from the Katze Plains. ${out ? `${said(out)} of the borderlands ${out === 1 ? 'is' : 'are'} still on the road` : 'The last of them are nearly home'}${L?.dead?.length ? `; ${L.dead.length} will not come back` : ''}.`;
    } },
  // E-Rantel under the Sorcerer King: people leave over the first days, until the guild is remade as a body of
  // explorers (guild_reform), or for three weeks at most. How many leave, and how many come back, turn on cityTrust.
  { id: 'erantel_unrest', label: 'E-Rantel under the Sorcerer King', from: 'sorcerer_kingdom', ends: 'guild_reform', cap: 21 * 24, heard: ['sorcerer'],
    open(G, sp) {
      const S = G.S, r = rng(S, 'cession'), trust = sp.trust = cityTrust(G);
      const go = pool(S, ['erantel'], LEAVERS.roles).filter(() => r.chance(LEAVE_SHARE[trust]));
      sp.leavers = go.map((n) => n.id);
      for (const n of go) n.leaveAt = S.t + r.float(0.3, 5) * DAY;
      setTarget(S, 'erantel', { magic: 0.75, misc: 0.8 });
      const why = trust >= 2 ? 'Most of the city stays: it trusts its hero Momon, who stays too.' : trust === 1 ? 'Some families pack their carts for the capital.' : 'Carts queue at the west gate from dawn: many will not live under an undead king, hero or no hero.';
      G.rumor('exodus', `${trust >= 2 ? 'a few' : 'whole streets of'} people are leaving E-Rantel for the Kingdom since it was ceded. ${why}`, 'erantel', { delay: 0.5 });
    },
    tick(G, sp, t) {
      for (const id of sp.leavers || []) {
        const n = G.S.npcs[id];
        if (!n?.alive || n.left || t < (n.leaveAt || 0)) continue;
        G.npcSet(id, { away: true, left: 'cession' });
        delete n.leaveAt;
      }
    },
    close(G, sp, how) {
      const S = G.S, r = rng(S, 'settle');
      // with Guildmaster Ainzach dead there is nobody to remake the guild, and fewer come back (guild_reform)
      const share = Math.max(0.1, BACK_SHARE[sp.trust ?? 0] - (outcome(S, 'guild_reform') === 'no_ainzach' ? 0.2 : 0));
      const back = [], gone = [];
      for (const id of sp.leavers || []) {
        const n = S.npcs[id];
        if (!n?.alive) continue;
        if (!n.left) { delete n.leaveAt; continue; } // never got round to going
        if (r.chance(share)) { G.npcSet(id, { away: false }); delete n.left; back.push(id); }
        else { n.left = 'gone'; gone.push(id); }
      }
      sp.back = back; sp.gone = gone;
      setTarget(S, 'erantel', { magic: null, misc: null });
      const left = back.length + gone.length;
      if (left) G.chronicle(`E-Rantel settles under the Sorcerer King. Of the ${people(left)} who left the city after it was ceded, ${back.length ? `${back.length} have come back` : 'none have come back'}${how === 'time' ? '' : ' as the guild is remade'}.`, 'erantel', { seen: G.playerInErantel?.() });
    },
    now: (G, sp) => {
      const S = G.S, n = (sp.leavers || []).filter((id) => S.npcs[id]?.left).length;
      return `E-Rantel is uneasy under its new king. Death Knights stand at the corners; ${n ? `${people(n)} have packed up and left the city since it was ceded` : 'families talk of leaving'}.`;
    } },
  // The Holy Kingdom's war (sim/director.js holy_*): from the Great Wall's fall to Jaldabaoth's end. While it lasts,
  // the front at Elmsport is the liberation army's (rpg/travel.js frontFight). The refugees in the south are this game's.
  { id: 'holy_war', label: 'War in the Holy Kingdom', from: 'holy_invasion', ends: 'holy_return', heard: ['holy_invasion'],
    now: (G) => `Jaldabaoth's army of the hill tribes holds the north of the Roble Holy Kingdom. Refugees crowd the southern ports, and what is left of its paladins and priests gathers an army to take the north back.${(G.S.holyFront?.warWon || 0) ? ` You have fought with it ${G.S.holyFront.warWon === 1 ? 'once' : `${G.S.holyFront.warWon} times`}.` : ''}` },
  // The Sorcerer King away in the Holy Kingdom, from the day he goes to the day he comes back. That he fell there is
  // told only once you have heard it (or with spoilers on).
  { id: 'sorcerer_abroad', label: 'The Sorcerer King in the Holy Kingdom', from: 'holy_aid', ends: 'holy_return', heard: ['holy_aid'],
    now: (G) => (outcome(G.S, 'holy_fall') && (G.S.heard?.holy_fall || G.settings?.spoilers)
      ? 'The Sorcerer King fell fighting Jaldabaoth in the north of the Holy Kingdom. His body was not found, and most there believe him dead. In E-Rantel the Death Knights walk their rounds as before.'
      : 'The Sorcerer King is in the Holy Kingdom, fighting Jaldabaoth\'s army, with the squire Neia Baraja to attend him. Momon keeps the peace in E-Rantel.') },
  // The Sorcerer Kingdom's war on the Re-Estize Kingdom (sim/director.js kingdom_war), until the royal capital falls.
  // That no wagon comes from the Kingdom while it lasts, and cloth and goods from the west run short, are this game's.
  { id: 'kingdom_war', label: 'War with the Re-Estize Kingdom', from: 'kingdom_war', ends: 'kingdom_falls', heard: ['kingdom_war'],
    open(G) { setTarget(G.S, 'erantel', { misc: 0.8 }); },
    close(G) { setTarget(G.S, 'erantel', { misc: null }); },
    now: () => 'The Sorcerer Kingdom is at war with the Re-Estize Kingdom, and its army has marched west. The road to the royal capital is shut, no wagons come from the Kingdom, and goods from the west run short in E-Rantel.' },
];
function comeHome(G, n) {
  delete n.levy; delete n.levyBack;
  if (!n.alive) return;
  G.npcSet(n.id, { away: false });
  if (n.met) G.journal?.(`${n.name} is home from the Katze Plains.`);
}

export const SPAN_BY_ID = Object.fromEntries(SPANS.map((d) => [d.id, d]));
// Why a span closes now ('time', the id of the event that ends it, or its own condition's key), or null.
function closing(G, d, sp, t) {
  if (d.ends && outcome(G.S, d.ends) != null) return d.ends;
  const why = d.until?.(G, sp, t);
  if (why) return why;
  if (d.cap && t >= sp.from + d.cap * HOUR) return 'time';
  return null;
}
// Open, run and close spans as the timeline stands at time t (sim/director.js runDirector, after its events).
export function runSpans(G, t) {
  const S = G.S, fresh = !S.spans, all = (S.spans ||= {});
  for (const d of SPANS) {
    let sp = all[d.id];
    if (!sp) {
      const how = outcome(S, d.from);
      if (how == null || (d.on !== 'any' && how !== (d.on || 'story'))) continue;
      const since = S.outcomes?.[d.from]?.t ?? S.arcsDone?.[d.from] ?? t;
      sp = all[d.id] = { from: since, to: null, how: null };
      const already = closing(G, d, sp, t);
      if (already && fresh) { sp.to = t; sp.how = already; sp.quiet = true; continue; } // (an older save, loaded)
      d.open?.(G, sp);
    }
    if (sp.to != null) continue;
    d.tick?.(G, sp, t);
    const why = closing(G, d, sp, t);
    if (why) { sp.to = t; sp.how = why; d.close?.(G, sp, why); }
  }
}
export const spanOpen = (S, id) => !!S.spans?.[id] && S.spans[id].to == null;
// What is going on now, for the World tab: [{ id, label, from, text }], the ones you know of (you have heard of what
// started them, or spoilers are on).
export function goingOn(G, spoilers = false) {
  const S = G.S;
  return SPANS.filter((d) => spanOpen(S, d.id) && (spoilers || d.heard?.some((r) => S.heard?.[r]) || S.outcomes?.[d.from]?.seen))
    .map((d) => ({ id: d.id, label: d.label, from: S.spans[d.id].from, text: d.now(G, S.spans[d.id]) }));
}
