// Whose people are they? What someone in front of you is to you, when they are yours (#423): the tenants of the land you
// bought (rpg/tenants.js), those you made (rpg/creation.js), the members of your guild and of your lair (rpg/lair.js),
// the story's people who came to live with you, and the one you married. What they say (sim/talk.js, data/ownlines.js),
// what they make of what you are (Game.monsterReaction) and what they tell you about themselves all start here.
//
// Read from what is this player's own (S.made, S.guild, S.lair, S.estate, S.companions, S.spouse), never from the marks on
// their record: in a shared world the records are everyone's, and another player's people are not yours.
import { SITES, lotsOf, hasBuilt, isDone, worksDone, guildSeated, BUILDINGS } from '../rpg/estate.js';
import { LAIRS } from '../rpg/lair.js';
import { DAY } from './time.js';

const PLAIN = (s) => String(s || '').replace(/^the /i, '');
// Someone of your party with no record in the world (an apprentice, a golem, a tamed wolf): who they are, as a record.
export function recordOf(S, id) {
  const n = S.npcs?.[id], c = S.companions?.[id];
  if (n || !c) return n || null;
  const m = S.made?.[id];
  return { id, name: c.name, sex: c.sex, race: c.race, role: 'made', title: '', place: null, home: null, alive: true, aff: 80, trust: 80, fear: 0, mem: [], met: true, lvl: 1, bio: c.bio || '', personality: c.personality || '', ...(m ? {} : { stray: true }),
    get chat() { return c.chat; }, set chat(v) { c.chat = v; } }; // (what they have told you today is kept with them)
}

// When whoever you are the heir of died (rpg/family.js, Game.inherit): what was bought and made before that was theirs.
const cameInto = (S) => (S.lineage?.length ? S.lineage[S.lineage.length - 1] : null);

// { land, tenant, owner, made: how, by: 'you' | their name, guild, lair: rank, yield, joined, spouse, lost } or null when they
// are nobody of yours. by, owner: whether it was you, or whoever you are the heir of.
export function bondOf(S, n) {
  if (!S || !n || n.id === 'player' || n.stray) return null;
  const id = n.id, m = S.made?.[id], B = {}, heir = cameInto(S), since = heir ? heir.died : -Infinity;
  const mine = m && !m.gone ? m : m && S.companions?.[id] ? m : null;
  if (S.estate && n.role === 'tenant' && n.place === 'estate') { B.tenant = true; B.land = true; }
  if (S.spouse && S.spouse === id) { B.spouse = true; if (n.place === 'estate') B.land = !!S.estate; }
  // (only what you make carries this kind of id: Game.createNPC)
  if (mine && /^made_/.test(id) && !m.story) { B.made = m.method; B.by = (m.made ?? 0) >= since ? 'you' : heir.name; }
  if (S.guild?.members?.includes(id)) { B.guild = true; if (guildSeated(S) && n.place === 'estate') { B.land = true; B.seat = true; } }
  if (S.lair && S.lair.m?.[id]) {
    if (S.lair.lost) B.lost = true;
    else B.lair = S.lair.ranks?.[id] || 'member';
    // (one of those who were in the place when you took it)
    if (!B.made && S.lair.m[id].kind === 'follower' && (S.lair.took || 1) === 1 && Math.abs((S.lair.m[id].joined ?? -1e9) - S.lair.since) < DAY / 2) B.yield = true;
  }
  if ((B.guild || B.lair) && !B.made && (m?.story || n.story)) B.joined = true;
  if (!Object.keys(B).length) return null;
  if (B.land) { B.owner = (S.estate.bought ?? 0) >= since ? 'you' : heir.name; }
  B.madeAt = m?.made ?? null;
  return B;
}

// The tags a line in data/ownlines.js is written for.
export function tagsOf(B) {
  const out = new Set(['any']);
  if (!B) return out;
  if (B.tenant) { out.add('tenant'); out.add(B.owner === 'you' ? 'owner' : 'heir'); }
  if (B.seat) out.add('seat');
  if (B.made) { if (B.by === 'you') { out.add('made'); out.add('m:' + B.made); } else out.add('heirmade'); }
  if (B.guild) out.add('guild');
  if (B.lair) { out.add('lair'); out.add('l:' + B.lair); }
  if (B.yield && !B.lost) out.add('yield');
  if (B.joined) out.add('joined');
  if (B.spouse) out.add('spouse');
  if (B.lost) out.add('lost');
  return out;
}
// The story's people are spoken to by name: they came to you as themselves. Everyone else who is yours calls you their lord.
export const byName = (B) => !!(B?.joined || (B?.spouse && !B.made));

// What talkCtx adds for someone who is yours (sim/talk.js).
export function ownCtx(S, n, B) {
  if (!B) return { mine: false, own: null, traits: [], built: () => false };
  const c = S.companions?.[n.id], heir = cameInto(S), days = (t) => Math.max(1, Math.floor((S.t - (t ?? S.t)) / DAY));
  const made = Object.entries(S.made || {}).filter(([id, m]) => /^made_/.test(id) && !m.story && !m.gone).length;
  return {
    mine: true, own: tagsOf(B), bond: B,
    traits: c?.traits || [], wrote: !!(c?.personality || c?.bio || n.personality), mjob: S.made?.[n.id]?.job || null, madeN: made,
    nlvl: c ? Object.values(c.classes || {}).reduce((a, b) => a + b, 0) || 1 : n.lvl || 1, sameRace: n.race === S.player.race,
    mdays: B.madeAt != null ? Math.floor((S.t - B.madeAt) / DAY) : 0, landDays: S.estate ? Math.floor((S.t - S.estate.bought) / DAY) : 0,
    built: (kind) => hasBuilt(S, kind), palisade: worksDone(S, 'palisade'), seated: guildSeated(S), folk: S.estate ? Object.values(S.npcs).filter((x) => x.role === 'tenant' && x.place === 'estate' && x.alive).length : 0,
    next: S.estate ? nextUp(S, n) : null,
    _guild: PLAIN(S.guild?.name || 'guild'), _lair: PLAIN(LAIRS[S.lair?.id]?.name || 'lair'), _was: (B.by && B.by !== 'you' ? B.by : B.owner && B.owner !== 'you' ? B.owner : heir?.name || '').split(' ')[0],
    _days: days(S.estate?.bought), _mdays: days(B.madeAt), _bond: B,
  };
}
// What the land has not got yet, as someone who lives on it would say it ("a bakery"): the same one from them for a few days.
const SAID = { farm: 'a farmstead', lumber: 'a lumber camp', quarry: 'a quarry', herbs: 'a herb garden', smithy: 'a smithy', apothecary: 'a still-room', bakery: 'a mill', storehouse: 'a storehouse', market: 'a market hall', chapel: 'a chapel', stable: 'stables', watchtower: 'a watchtower' };
function nextUp(S, n) {
  const open = lotsOf(S).some((l) => !l), want = Object.keys(SAID).filter((k) => BUILDINGS[k] && !lotsOf(S).some((l) => l && l.b === k));
  if (!open || !want.length) return null;
  let h = Math.floor(S.t / DAY / 4); for (const ch of n.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SAID[want[h % want.length]];
}

// The line under their name: who they are, and whose. title: what they are called without it.
export function ownTitle(S, n, B, title) {
  if (!B) return title;
  if (B.tenant) return `${title || 'Tenant'} · Your land`;
  const lead = B.lost ? title : B.guild ? S.guild.name : B.lair ? title : title;
  const whose = B.made ? (B.by === 'you' ? 'Made by you' : `Made by ${B.by}`) : B.spouse ? 'Married to you' : B.lost ? null : B.guild ? 'Your guild' : B.lair ? 'Your lair' : null;
  return [lead, whose].filter(Boolean).join(' · ');
}

const HOW = { apprentice: 'You took them on and taught them your craft', undead: 'You raised them from the dead', thrall: 'You made them your blood thrall', golem: 'You built them', homunculus: 'You grew them in a flask', tame: 'You tamed them', pact: 'You called them and bound them with a pact',
  kin: 'You called them away from home to follow you', brood: 'You laid the clutch they hatched from', mimic: 'You split them off from yourself', guild: 'You made them for your guild', lair: 'You raised them for your lair' };
const PAST = { apprentice: 'took them on and taught them', undead: 'raised them from the dead', thrall: 'made them a blood thrall', golem: 'built them', homunculus: 'grew them in a flask', tame: 'tamed them', pact: 'bound them with a pact', kin: 'called them away from home', brood: 'laid the clutch they hatched from', mimic: 'split them off from themselves', guild: 'made them for the guild', lair: 'raised them for the lair' };
// What "Tell me about yourself." says of what they are to you: [sentences]. dateOf: a time as a date.
export function ownFacts(S, n, B, dateOf) {
  const out = [];
  if (!B) return out;
  if (B.made) out.push(B.by === 'you' ? `${HOW[B.made] || 'You made them'}${B.madeAt != null ? ` on ${dateOf(B.madeAt)}` : ''}: they know you as their maker.` : `${B.by} ${PAST[B.made] || 'made them'}, and left them to you.`);
  if (B.tenant) {
    const l = n.land?.lot, home = l != null && lotsOf(S)[l] && isDone(lotsOf(S)[l]) ? (lotsOf(S)[l].b === 'manor' ? 'your manor house' : `the cottage on lot ${l + 1}`) : 'your land';
    out.push(`They live in ${home}, on ${B.owner === 'you' ? `the land you bought on ${dateOf(S.estate.bought)}` : `the land ${B.owner} left you`}. Everything on it is yours, and they know it.`);
  } else if (B.seat) out.push('They live on your land, where the guild has its seat.');
  if (B.guild && !B.made) out.push(`They belong to your guild, ${S.guild.name}.`);
  if (B.lost) out.push('Your lair was taken from you, and they answer to whoever holds it now.');
  else if (B.lair) out.push(`They serve in your lair, ${LAIRS[S.lair.id]?.name || ''}${{ second: ', as your second', lieutenant: ', as one of your lieutenants', thrall: ', as a captive who works' }[B.lair] || ''}.`);
  if (B.spouse) out.push('They are married to you.');
  return out;
}
