// What ordinary people say about each other, by name, and only what is true: the people they live with, their
// neighbours and workmates, and the town's known faces, with what has really happened to them (died, fled, gone on the
// road with you), how they really feel about you and what they really remember, a trouble you could help with, where
// they are at this hour and what their days are like (from their own routine, sim/npcs.js scheduleFor).
import { scheduleFor } from './npcs.js';
import { RNG, hashStr } from '../core/math.js';
import { attitude } from './npcs.js';
import { PERSONAL } from './quests.js';

export const GOSSIP_PER_DAY = 2;
const PURSE = new Set(['merchant', 'shopkeeper', 'innkeeper', 'smith', 'apothecary', 'clerk', 'farmer', 'laborer', 'villager', 'tailor']);
const first = (m) => m.name.split(' ')[0];
const surname = (m) => m.name.split(' ').slice(1).join(' ');
const pro = (m) => (m.sex === 'f' ? { he: 'she', him: 'her', his: 'her', He: 'She' } : { he: 'he', him: 'him', his: 'his', He: 'He' });
const quiet = (m) => !m || m.silent || m.hiddenFromWorld || m.role === 'undead_guard' || m.role === 'hero' || m.id === 'player';

// The story's families and partners, as each sees the other: [a, b, what b is to a, what a is to b].
const KIN = [
  ['enri', 'nemu', 'sister', 'sister'], ['emmot_father', 'emmot_mother', 'wife', 'husband'], ['enri', 'emmot_father', 'father', 'daughter'],
  ['enri', 'emmot_mother', 'mother', 'daughter'], ['nemu', 'emmot_father', 'father', 'daughter'], ['nemu', 'emmot_mother', 'mother', 'daughter'],
  ['carne_chief', 'carne_chief_wife', 'wife', 'husband'], ['lizzie', 'nfirea', 'grandson', 'grandmother'], ['momon', 'nabe', 'partner', 'partner'],
  ...['peter', 'lukrut', 'ninya', 'dyne'].flatMap((a, i, l) => l.slice(i + 1).map((b) => [a, b, 'teammate', 'teammate'])),
];
// A family on your land (rpg/tenants.js): a couple, their grown son or daughter, and the husband's brother or sister.
const LAND_KIN = {
  husband: { wife: ['wife', 'wife'], child: ['son', 'daughter'], sibling: ['brother', 'sister'] },
  wife: { husband: ['husband', 'husband'], child: ['son', 'daughter'], sibling: ['brother-in-law', 'sister-in-law'] },
  child: { husband: ['father', 'father'], wife: ['mother', 'mother'], sibling: ['uncle', 'aunt'] },
  sibling: { husband: ['brother', 'sister'], wife: ['sister-in-law', 'sister-in-law'], child: ['nephew', 'niece'] },
};
const landKin = (n, m) => { const a = n.land, b = m.land; if (!a?.family || a.family !== b?.family) return null; const w = LAND_KIN[a.kin]?.[b.kin]; return w ? w[m.sex === 'f' ? 1 : 0] : null; };
const kinWord = (a, b) => { for (const [x, y, ab, ba] of KIN) { if (x === a && y === b) return ab; if (x === b && y === a) return ba; } return null; };

// What m is to n: { kind: family | housemate | neighbour | workmate | known, word, d } (d: closeness, lower is closer).
export function relation(n, m, plan) {
  const k = kinWord(n.id, m.id) || landKin(n, m);
  if (k) return { kind: 'family', word: k, d: 0 };
  const B = plan?.buildings || {};
  if (n.home && n.home === m.home) {
    if (B[n.home]?.kind === 'inn') return { kind: 'housemate', word: 'lodger', d: 2 };
    if (!n.canon && !m.canon && surname(n) && surname(n) === surname(m)) {
      const nk = n.role === 'child', mk = m.role === 'child', f = m.sex === 'f';
      const word = nk && mk ? (f ? 'sister' : 'brother') : nk ? (f ? 'mother' : 'father') : mk ? (f ? 'daughter' : 'son') : n.sex !== m.sex ? (f ? 'wife' : 'husband') : (f ? 'sister' : 'brother');
      return { kind: 'family', word, d: 0 };
    }
    return { kind: 'housemate', word: B[n.home]?.kind === 'barracks' || n.role === 'guard' ? 'barracks' : 'house', d: 1 };
  }
  const wb = (x) => String(x.work || '').split(':')[0] || null;
  const shared = wb(n) && wb(n) === wb(m), trade = n.role === m.role && ['guard', 'captain', 'merchant', 'laborer'].includes(n.role);
  if (n.place === m.place && (shared || trade)) {
    const word = n.role === 'guard' || n.role === 'captain' ? 'from the watch' : n.role === 'merchant' && !shared ? 'at the next stall' : n.role === 'laborer' && !shared ? 'from the warehouses' : 'who works with me';
    return { kind: 'workmate', word, d: shared ? 1.5 : 6 };
  }
  const hn = B[n.home], hm = B[m.home];
  if (hn && hm && n.place === m.place) {
    const c = (b) => [(b.bbox[0] + b.bbox[3]) / 2, (b.bbox[2] + b.bbox[5]) / 2], [ax, az] = c(hn), [bx, bz] = c(hm), dist = Math.hypot(ax - bx, az - bz);
    if (dist < (n.place === 'erantel' || n.city ? 26 : 40)) return { kind: 'neighbour', word: dist < 14 ? 'next door' : n.place === 'erantel' || n.city ? 'down the street' : 'across the way', d: 4 + dist / 10 };
  }
  if (m.canon && m.place === n.place) return { kind: 'known', word: '', d: 9 };
  return null;
}
// How the speaker names them: "my wife Greta", "Otto Baum next door", "our lodger Hans", "the Village Chief".
const TITLED = /^(Village Chief|Chief's Wife|Goblin )/;
export function refer(m, rel) {
  const name = TITLED.test(m.name) ? 'the ' + m.name : m.name;
  if (!rel) return name;
  if (rel.kind === 'family') return `my ${rel.word} ${first(m)}`;
  if (rel.kind === 'housemate') return rel.word === 'lodger' ? `our lodger ${first(m)}` : `${first(m)} from our ${rel.word}`;
  if (rel.kind === 'workmate') return `${first(m)} ${rel.word}`;
  if (rel.kind === 'neighbour') return `${name} ${rel.word}`;
  return name;
}
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// The people someone knows well enough to talk about, closest first.
export function acquaintances(npcs, plan, n, max = 8) {
  const out = [];
  for (const m of Object.values(npcs)) {
    if (m === n || quiet(m) || m.city !== n.city) continue;
    const rel = relation(n, m, plan);
    if (rel) out.push({ m, rel });
  }
  out.sort((a, b) => a.rel.d - b.rel.d || a.m.id.localeCompare(b.m.id));
  // the neighbours' children only when there is nobody else to talk about
  const grown = out.filter((x) => x.rel.kind === 'family' || x.m.role !== 'child');
  return (grown.length >= max ? grown : out).slice(0, max);
}

// What their days are like, from their own routine: a short phrase ("is at the inn every evening").
export function habit(m, town = 'town') {
  if (m.role === 'child' || m.sched === 'child') return 'is out playing in the street from morning till supper';
  if (m.sched === 'baby') return 'is too small to go anywhere yet';
  const at = (h) => scheduleFor(m, h, 3);
  const day = at(11), eve = at(20), night = at(2);
  if (night.act === 'patrol' && day.act === 'sleep') return 'walks the walls all night and sleeps all day';
  if (day.act === 'patrol') return 'is on watch from six in the morning';
  if (day.act === 'pray') return 'is at the temple from before dawn';
  if (day.act === 'work' && day.anchor === 'field') return 'is in the fields from first light';
  if (day.act === 'work' && day.anchor === 'stall') return 'keeps a stall in the market from seven';
  if (day.act === 'work' && day.anchor === 'labor') return 'hauls at the warehouses from dawn to dusk';
  if (m.sched === 'inn') return 'runs the inn and barely sleeps';
  if (m.sched === 'thug') return 'sleeps till noon and nobody asks what he does at night'.replace('he does', `${pro(m).he} does`);
  if (eve.act === 'tavern') return day.act === 'work' ? 'works all day and drinks at the inn every evening' : 'spends the evenings at the inn';
  if (day.act === 'work') return 'is at work all day';
  if (day.act === 'wander') return `is always about the ${town}`;
  return 'keeps to the house mostly';
}

// Where they are at this hour, in words.
export function whereabouts(m, hour, day, placeLabel = (p) => p) {
  if (!m.alive) return `${capFirst(first(m))} is dead.`;
  if (m.inParty) return `${capFirst(first(m))} is with you.`;
  if (m.levy === 'katze') return `${capFirst(first(m))} went with the levy to the Katze Plains.`;
  if (m.levy === 'home') return `${capFirst(first(m))} is on the road home from the Katze Plains.`;
  if (m.left) return `${capFirst(first(m))} left the city when it was ceded.`;
  if (m.away) return `${capFirst(first(m))} is not here any more.`;
  const s = scheduleFor(m, hour, day), P = pro(m), here = placeLabel(m.place);
  const where = {
    sleep: `asleep at home, if ${P.he} has any sense`, home: 'at home', work: 'at work', field: 'out in the fields', social: 'out in the square',
    tavern: 'at the inn', patrol: 'on watch', guard: 'on watch', pray: 'at the temple', wander: 'about the town somewhere', play: 'out playing in the street', away: 'gone for the night',
  }[s.act] || 'about somewhere';
  const at = s.anchor === 'stall' ? 'at the market stall' : s.anchor === 'labor' ? 'at the warehouses' : s.anchor === 'field' ? 'out in the fields' : s.anchor === 'market' ? 'in the market' : null;
  return `At this hour? ${P.He}'s ${s.act === 'work' && at ? at : where}, in ${here}.`;
}

// True things to say about the people they know, each { id (who it is about), key, text, w }.
export function facts(S, plan, n, known = acquaintances(S.npcs, plan, n), day = 0) {
  const out = [];
  const add = (m, key, text, w = 1) => out.push({ id: m.id, key: `${m.id}:${key}`, text, w });
  const Q = PERSONAL;
  for (const { m, rel } of known) {
    const R = refer(m, rel), Rc = capFirst(R), P = pro(m), close = rel.kind === 'family' || rel.kind === 'housemate';
    if (!m.alive) {
      const ago = m.deathT != null ? Math.max(0, Math.floor((S.t - m.deathT) / 86400)) : null;
      const when = ago == null ? '' : ago < 1 ? ' Today.' : ago < 2 ? ' Yesterday.' : ago < 14 ? ` ${ago} days ago now.` : '';
      const byYou = S.player?.name && String(m.deathCause || '').includes(S.player.name);
      add(m, 'dead', byYou ? `You know what happened to ${R}. Everyone knows. Don't make me say it.` : `${Rc} is dead. ${m.deathCause || 'Nobody will say how'}.${when}${close ? ' The house is very quiet.' : ''}`, close ? 4 : 2);
      continue;
    }
    if (m.away && m.refugee) { add(m, 'fled', `${Rc} ran after the raid, and hasn't come back. Can't say I blame ${P.him}.`, 2); continue; }
    // the events that last (sim/spans.js): gone with the levy, walking home from Katze, or left after the cession
    if (m.levy === 'katze') { add(m, 'levy', `${Rc} went with the levy to the Katze Plains. ${close ? 'Every night we light a candle in the window.' : "Nobody's heard anything since."}`, close ? 4 : 2); continue; }
    if (m.levy === 'home') { add(m, 'levy', `${Rc} lived through Katze, they say. ${capFirst(P.he)}'s walking home. ${close ? 'Any day now.' : 'Not everyone is.'}`, close ? 4 : 2); continue; }
    if (m.left === 'cession') { add(m, 'left', `${Rc} packed up and left for the Kingdom when the city was given to the Sorcerer King. Said ${P.he}'d not live under the dead.`, close ? 3 : 2); continue; }
    if (m.left === 'gone') { add(m, 'left', `${Rc} left the city after it was ceded, and hasn't come back. ${close ? `I don't think now that ${P.he} will.` : `A few came back. Not ${P.him}.`}`, close ? 3 : 1); continue; }
    if (m.away) continue;
    if (m.inParty) add(m, 'party', `${Rc} went off on the road with you. Bring ${P.him} back in one piece.`, 2);
    if (m.family) add(m, 'yours', m.sched === 'child' ? `Your ${m.sex === 'f' ? 'daughter' : 'son'} ${first(m)} was out playing with the others all morning. Good child.` : m.sched === 'youth' ? `Your ${m.sex === 'f' ? 'daughter' : 'son'} ${first(m)} asks every adventurer in town about you.` : `How is the little one? ${capFirst(first(m))}, isn't it?`, 3);
    if (S.spouse === m.id) add(m, 'spouse', m.aff < 50 ? `${Rc} misses you, you know. You're never home.` : `${Rc} talks about you all the time. It's sweet, mostly.`, 3);
    else if (m.romance >= 1 && m.romance <= 3) add(m, 'romance', [null, `People say you're walking out with ${R}.`, `Everyone knows about you and ${R}. Nobody's said anything to ${P.his} face.`, `${Rc} has told half the town you're to be married.`][m.romance], 3);
    const mem = m.mem?.length ? m.mem[m.mem.length - 1].text : null;
    if (m.aff >= 40) add(m, 'likes', `${Rc} speaks well of you.${mem ? ` '${mem},' ${P.he} said.` : ''}`, 2);
    else if (m.aff <= -20) add(m, 'dislikes', `${Rc} has no good word for you.${mem ? ` '${mem},' ${P.he} said, and not kindly.` : ''}`, 3);
    if (m.fear > 40) add(m, 'afraid', `${Rc} is frightened of you. Goes white at your name.`, 2);
    const trouble = Object.entries(Q).find(([pid, P2]) => P2.giver === m.id && !S.questsDone?.includes(pid) && !S.quests?.some((q) => q.pid === pid) && (!P2.when || P2.when(S)));
    if (trouble && attitude(m) !== 'hostile' && attitude(m) !== 'hateful') add(m, 'trouble', `${Rc} has troubles of ${P.his} own just now. Ask ${P.him}; you might be the one to help.`, 4);
    if ((m.gold || 0) >= 250 && !m.canon && PURSE.has(m.role)) add(m, 'purse', `${Rc} has more put by than ${P.he} lets on. Don't tell anyone I said so.`, 1);
    if (rel.kind !== 'workmate') add(m, 'habit', `${Rc} ${habit(m, m.place === 'erantel' || m.city ? 'town' : 'village')}.`, 1);
  }
  return out;
}

// The next piece of gossip someone tells you today (each a different person, GOSSIP_PER_DAY a day), or null.
export function nextGossip(S, plan, n, day, known) {
  if (!n.gossip || n.gossip.day !== day) n.gossip = { day, said: [] };
  if (n.gossip.said.length >= GOSSIP_PER_DAY) return null;
  // each person by the most telling thing there is to say about them; then a person, likelier the more telling
  const best = new Map();
  for (const f of facts(S, plan, n, known, day)) if (!n.gossip.said.includes(f.id) && (!best.has(f.id) || f.w > best.get(f.id).w)) best.set(f.id, f);
  const all = [...best.values()];
  if (!all.length) return null;
  const r = new RNG(hashStr(n.id) + day * 613 + n.gossip.said.length * 7);
  const k = all.map((f) => ({ f, k: Math.pow(r.float(1e-9, 1), 1 / (f.w * f.w)) })).sort((a, b) => b.k - a.k)[0].f;
  n.gossip.said.push(k.id);
  return k;
}
