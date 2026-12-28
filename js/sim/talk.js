// What ordinary people say to you (the lines are in data/lines.js). talkCtx gathers what is true right now, as the
// person in front of you would see it: the hour, the weather and the season, the story so far (flags and the
// timeline's events, with how many days ago each happened), how they feel about you, and you: your race (when it
// shows), your class, your plate, your title and fief, your bounty here, your wounds and your purse. Lines are then
// drawn by weight, and an entry that names more (this role, in this place, after this event) weighs more, so the
// specific line usually wins over the plain one without ever silencing it.
//
// A greeting is the same for a few hours (reopening the conversation does not reroll it). Small talk ("How are
// things?") goes through a person's lines for the day in a fixed order, up to three, and then they have said all
// they mean to say until tomorrow.
import { GREET, TALK, DONE } from '../data/lines.js';
import { RACES } from '../data/races.js';
import { CLASSES } from '../data/classes.js';
import * as CH from '../rpg/character.js';
import { RANKS, rankIndex } from './society.js';
import { TITLES, styledName } from '../rpg/careers.js';
import { attitude } from './npcs.js';
import { bondOf, ownCtx, byName } from './mine.js';
import { DAY, dayOf, hourOf, calendar, isNight } from './time.js';
import { RNG, hashStr } from '../core/math.js';

export const CHATS_PER_DAY = 3;
const STRONG = new Set(['hateful', 'hostile', 'terrified']);
const SEASON = ['winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter'];
const FIEF_PLACE = { hollin: 'hollin', eastroad: 'waystation' }; // the third fief's hamlets are off the map
const SLY = new Set(['thief', 'assassin', 'ninja']);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const has = (v, x) => (Array.isArray(v) ? v.includes(x) : v === x);

export function partOfDayId(h) {
  return h < 5 ? 'night' : h < 7 ? 'dawn' : h < 11 ? 'morning' : h < 14 ? 'midday' : h < 18 ? 'afternoon' : h < 20.5 ? 'evening' : 'night';
}
export const seasonOf = (t) => SEASON[calendar(t).month];

// env: { weather: {rain, cloud, fog}, acceptance, exposed } from the game; anything missing gets a quiet default.
export function talkCtx(S, n, env = {}) {
  const P = S.player, h = hourOf(S.t), day = dayOf(S.t);
  const w = env.weather || { rain: 0, cloud: 0.2, fog: 0 };
  const race = RACES[P.race] || RACES.human;
  const acc = env.acceptance ?? CH.acceptanceOf(P) ?? race.acceptance;
  const exposed = env.exposed ?? (acc === 'accepted' ? 0 : 1);
  const done = S.arcsDone || {};
  const main = Object.entries(P.classes || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const cl = CLASSES[main] || {};
  const rank = Math.max(0, rankIndex(S.rank || 'none'));
  const T = S.title ? TITLES[S.title.id] : null;
  const fiefs = (S.title?.fiefs || []).map((f) => FIEF_PLACE[f]).filter(Boolean);
  const maxHp = CH.derived(P).maxHp || 1;
  const wet = w.rain > 0.15;
  const B = bondOf(S, n), sir = P.sex === 'f' ? 'my lady' : 'my lord'; // (whose people they are: sim/mine.js)
  return {
    // the people who are yours: your tenants, those you made, your guild and your lair
    ...ownCtx(S, n, B),
    // who they are
    role: n.role, title: n.title, id: n.id.replace(/_\d+$/, ''), home: n.home, place: n.place, city: n.city || null,
    att: attitude(n), met: !!n.met, mem: n.mem?.length || 0,
    // when and in what weather
    h, day, tod: partOfDayId(h), dark: isNight(h), season: seasonOf(S.t),
    wet, storm: w.rain > 0.75, mist: !wet && w.fog > 0.5, cloudy: !wet && w.cloud > 0.6, fine: w.rain < 0.05 && w.cloud < 0.35 && w.fog < 0.3,
    // the story
    f: (k) => S.flags?.[k], span: (id) => !!S.spans?.[id] && S.spans[id].to == null, spanOver: (id) => S.spans?.[id]?.to != null && !S.spans[id].quiet,
    lost: (S.spans?.katze_levy?.lost || {})[n.place] || 0, arc: (id) => done[id] != null, story: (id) => done[id] != null && (S.outcomes?.[id]?.how ?? 'story') === 'story', out: (id) => (done[id] != null ? S.outcomes?.[id]?.how ?? 'story' : null), ago: (id) => (done[id] != null ? (S.t - done[id]) / DAY : Infinity),
    // a rumour of something far off that has reached E-Rantel by now (sim/society.js rumorsKnownAt, roughly)
    news: (id) => { const r = S.rumors?.find((x) => x.id === id); return !!r && S.t >= r.t + (r.offmap ? 1.5 : 0) * DAY * (r.slow || 1); },
    // you
    race: P.race, cat: race.cat.startsWith('Humanoid') ? 'human' : race.cat.startsWith('Demi') ? 'demi' : 'hetero', undead: !!race.undead,
    acc, shown: acc !== 'accepted' && exposed > 0.4,
    cls: main, caster: !!cl.caster && (cl.mp || 0) >= 4, fighter: !cl.caster && (cl.bab || 0) >= 0.5, sly: SLY.has(main), lvl: CH.totalLevel(P),
    rank, plate: RANKS[rank].name.toLowerCase(), titled: T ? T.rank : 0, fief: fiefs.includes(n.place),
    wanted: (S.bounty?.[n.place] || 0) > 0, hurt: P.hp / maxHp < 0.4, rich: S.coin >= 20000, poor: S.coin < 30,
    // the people of your land (rpg/tenants.js): their work, their kin, and how the land is doing
    job: n.job || null, kin: n.land?.kin || null, unpaid: !!S.estate?.unpaid, raided: S.estate?.raids || 0, beaten: S.estate?.raidsBeaten || 0,
    // for filling in a line (to the people of your land, and to those you made, you are their lord or lady, titled or not)
    _name: P.name, _lord: T ? (byName(B) ? P.name : S.title.id === 'knight' && !B?.made ? styledName(S) : sir) : n.role === 'tenant' || (B && !byName(B)) ? sir : P.name,
    _race: race.name.toLowerCase(), _npc: n.name, _nrace: (RACES[n.race]?.name || 'person').toLowerCase(), _placeLabel: env.placeLabel ? env.placeLabel(n.place) : n.place,
  };
}

// Does an entry apply to this person, now?
export function applies(e, c) {
  // someone who is yours knows you: what is written for them, or for the tenants of your land, and nothing meant for a
  // stranger, a visitor or a monster in the street (data/ownlines.js); and nobody else says those
  if (c.mine ? !(e.own || (e.r === 'tenant' && c.own.has('tenant'))) : e.own) return false;
  if (e.own && !(Array.isArray(e.own) ? e.own.some((k) => c.own.has(k)) : c.own.has(e.own))) return false;
  if (e.r && !has(e.r, c.role)) return false;
  if (e.t && !has(e.t, c.title)) return false;
  if (e.id && !has(e.id, c.id)) return false;
  if (e.home && !has(e.home, c.home)) return false;
  if (e.at && !has(e.at, c.place)) return false;
  if (e.att ? !has(e.att, c.att) : STRONG.has(c.att)) return false;
  // the borderlands' role lines are not the foreign cities'
  if (c.city && e.r && !e.at && !e.id && !e.t && !e.att && !e.city) return false;
  if (e.when && !e.when(c)) return false;
  return true;
}
const specificity = (e) => (e.own ? 1 : 0) + (e.id ? 3 : 0) + (e.t ? 2 : 0) + (e.r ? 1 : 0) + (e.at ? 1 : 0) + (e.home ? 2 : 0) + (e.att ? 2 : 0) + (e.when ? e.s ?? 2 : 0);

// Every line that applies, with its weight: an entry's weight, doubled for each thing it names, shared by its lines.
export function candidates(pool, c) {
  const out = [];
  for (const e of pool) {
    if (!applies(e, c)) continue;
    const ls = Array.isArray(e.l) ? e.l : [e.l];
    const w = ((e.w ?? 1) * 2 ** specificity(e)) / ls.length;
    for (const l of ls) out.push({ l, w });
  }
  return out;
}
function pick(cands, rng) {
  let tot = 0;
  for (const x of cands) tot += x.w;
  let r = rng.float(0, tot);
  for (const x of cands) { r -= x.w; if (r <= 0) return x.l; }
  return cands[cands.length - 1]?.l ?? null;
}
// a weighted order without replacement (each line's key is u^(1/w); highest first)
function order(cands, rng) {
  return cands.map((x) => ({ l: x.l, k: Math.pow(rng.float(1e-9, 1), 1 / x.w) })).sort((a, b) => b.k - a.k).map((x) => x.l);
}

export function fill(line, c) {
  const h = c.h, word = h >= 4 && h < 12 ? 'Morning' : h >= 12 && h < 17 ? 'Afternoon' : 'Evening';
  return line
    .replace(/"\{lord\}/g, '"' + cap(c._lord))
    .replace(/\{lord\}/g, c._lord).replace(/\{name\}/g, c._name).replace(/\{npc\}/g, c._npc)
    .replace(/\{tod\}/g, word).replace(/\{plate\}/g, c.plate).replace(/\{Plate\}/g, cap(c.plate))
    .replace(/\b([Aa]) \{race\}/g, (m, a) => (/^[aeiou]/.test(c._race) ? a + 'n' : a) + ' {race}')
    .replace(/\{race\}/g, c._race).replace(/\{place\}/g, c._placeLabel)
    .replace(/\b([Aa]) \{nrace\}/g, (m, a) => (/^[aeiou]/.test(c._nrace) ? a + 'n' : a) + ' {nrace}').replace(/\{nrace\}/g, c._nrace)
    .replace(/\{guild\}/g, c._guild).replace(/\{lair\}/g, c._lair).replace(/\{was\}/g, c._was).replace(/\{next\}/g, c.next).replace(/\{folk\}/g, c.folk)
    .replace(/\{days\}/g, c._days).replace(/\{mdays\}/g, c._mdays).replace(/\{madeN\}/g, c.madeN);
}

// The line someone greets you with. The same for four hours at a time.
export function greetLine(S, n, env) {
  const c = talkCtx(S, n, env);
  const rng = new RNG(hashStr(n.id) + c.day * 131 + Math.floor(c.h / 4) * 17);
  return fill(pick(candidates(GREET, c), rng) || (c.mine ? '"{lord}."' : '"{tod}."'), c);
}

// Whether someone will make small talk with you at all: not the famous (they have their own lines), and not anyone
// who fears or hates you.
// (S: the story's people who live with you now have small talk for you as well: they are yours)
export const willChat = (n, S = null) => ((!n.canon && n.role !== 'hero') || !!(S && bondOf(S, n))) && !STRONG.has(attitude(n));

// The next thing someone says when you ask how things are. Returns { text, first (their first today), done }.
export function smallTalk(S, n, env) {
  const c = talkCtx(S, n, env);
  if (!n.chat || n.chat.day !== c.day) n.chat = { day: c.day, said: [] };
  const said = n.chat.said, first = said.length === 0;
  if (said.length < CHATS_PER_DAY) {
    const rng = new RNG(hashStr(n.id) * 7 + c.day * 977);
    const next = order(candidates(TALK, c), rng).find((l) => !said.includes(hashStr(l)));
    if (next) { said.push(hashStr(next)); return { text: fill(next, c), first, done: false }; }
  }
  n.chat.said = said.length < CHATS_PER_DAY ? [...said, ...Array(CHATS_PER_DAY - said.length).fill(0)] : said;
  const rng = new RNG(hashStr(n.id) + c.day * 31);
  return { text: fill(pick(candidates(DONE, c), rng) || '"That\'s all I\'ve got."', c), first: false, done: true };
}
