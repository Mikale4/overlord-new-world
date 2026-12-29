// Horses: bought at a stable, named by you, ridden in the open on every land you go to, fed every day.
//
// S.horse = { kind, name, variant, bought, hungry, lame, wait: null | { x, y, z, m, tow } }: at most one. wait null: you
// are riding it. You get down (and it waits where you got down) when you go indoors, wade into deep water, press E (as
// you got on; nothing else in front of you on horseback but a fight, your wagon, the coach or the road off the map is
// taken from the saddle) or Z (the footprints button: on horseback it means get down, and you go on at a run), or are
// carried off some other way; E beside it to ride again. Climb onto a wagon or the coach and it is tied on behind
// (wait.tow) and goes where the wagon goes. Fodder costs a little each day; a horse you cannot feed tires and slows
// until you can. It can be wounded in a fight (lame for a few days) and robbers who beat you take it.
//
// wait.m is the land it waits on (game/game.js mapKey: 'estate' your land, 'arwintar', 'road_capital', 'tt_town'...;
// none on the borderlands). It comes with you to another land when you set out on its back or with it tied up near you
// (game.js horseLeaves, horseLands), and stays where it is when you are carried off without it. It never goes into the
// Tomb or down to Feo Berkana.
//
// Every kind differs in more than its pace. What they do beside it:
//   fodder  copper a day (4 if not said; 0: it needs none, and never goes hungry)   town   its pace in the streets
//   deep    how deep it wades           carry  weight it takes off your back while it is with you
//   quiet   monsters notice you from no further off than on foot      unseen: 'undead' the dead notice you late
//   wound   0: no fight hurts it        lameDays  how long a wound lasts        keeps  robbers cannot lead it off
//   road    how much of its pace counts in days on the long road between lands (half, if not said)
//   mends   you and your party get HP back this much faster while it is with you     beasts  it carries a Magical Beast
//   heals   an hour beside it closes your party's injuries
//   night, rain   its pace after dark, or in rain, when that is not its pace by day or in the dry (speed)
//   builds  { from, secs }: it starts at `from` and works up to its whole pace over that many seconds of unbroken gallop
//   leap    { up, step }: how hard it jumps (7.6 is you on foot) and how high a ledge it takes in its stride; lands unhurt
//   wings   beats of its wings before it must touch the ground again: jump in the air to rise, hold jump to glide
//   water   it gallops on top of water            noticed  how far off monsters notice you, against on foot (1.25 on most)
//   shuns   'undead': the dead never come at you while you ride it       charge  a fight met from its back starts Hasted
//   scent   it smells a treasure chest nobody has opened from this far off, and shows you
//   follows it comes after you by itself when you walk off on foot        trail   what it leaves behind it (game/horsefx.js)
// at: where it is sold (the lands of STABLES); scale: its size.
import { hourOf, isNight } from '../sim/time.js';
export const HORSES = {
  pony: { name: 'Hill pony', price: 120, speed: 1.45, variant: 4, at: ['world'], fodder: 2, scale: 0.84, desc: 'Short, shaggy and stubborn, bred on the slopes under the Azerlisia Mountains. The cheapest thing on four legs worth sitting on.', trait: 'Eats little: 2 copper a day.' },
  cob: { name: 'Old cob', price: 250, speed: 1.6, variant: 1, at: ['world'], desc: 'A patient farm horse with a grey muzzle. Steady rather than quick, but it carries you half again as fast as your own feet and never complains.' },
  mule: { name: 'Pilgrim\'s mule', price: 400, speed: 1.5, variant: 11, at: ['theocracy', 'holy'], fodder: 0, scale: 0.95, desc: 'Long ears, a pale nose and opinions. The pilgrims load them up at the shrines and let them graze at the roadside.', trait: 'Lives on what grows by the road: no fodder to pay, and it never goes hungry.' },
  draught: { name: 'Draught horse', price: 700, speed: 1.55, variant: 5, at: ['world'], deep: 1.9, carry: 35, scale: 1.16, desc: 'As broad as a door, with white feathered feet. It pulled a brewer\'s dray in E-Rantel until last year.', trait: 'Carries 35 weight for you, and wades chest-deep water other horses refuse.' },
  palfrey: { name: 'Riding palfrey', price: 900, speed: 1.9, variant: 0, at: ['world', 'arwintar', 'capital', 'argland', 'holy'], desc: 'A smooth-gaited riding horse, the kind couriers and merchants keep. Comfortable over a long day.' },
  drover: { name: 'Drover\'s piebald', price: 1400, speed: 2, variant: 16, at: ['world'], follows: true, desc: 'A patched brown and white horse that spent ten years walking behind a drover, and never lost the habit.', trait: 'Walks after you by itself when you get down, and waits outside when you go in. No going back for it.' },
  hunter: { name: 'Black hunter', price: 1800, speed: 2, variant: 6, at: ['world'], quiet: true, desc: 'Black from nose to tail, with cloth tied round its bit so that it does not ring. Poachers and rangers pay well for one.', trait: 'Light on its feet: monsters notice you from no further off than if you were walking beside it.' },
  royal: { name: 'White of Re-Estize', price: 2400, speed: 2, variant: 8, at: ['capital'], town: 1.9, desc: 'A white parade horse from the royal capital, its mane plaited with red ribbon. The nobles ride them to be looked at.', trait: 'People make way for it: it keeps nearly its whole pace in a town\'s streets.' },
  post: { name: 'Imperial post horse', price: 2600, speed: 2.1, variant: 10, at: ['arwintar'], road: 0.85, desc: 'A red chestnut with a clipped mane, saddlebags already on. The Empire\'s messengers change them at every stage, and hate to give a good one back.', trait: 'Bred for the long road: it cuts the days between one land and the next by nearly half.' },
  golden: { name: 'Golden palfrey', price: 2700, speed: 2, variant: 9, at: ['holy'], mends: 1.5, desc: 'A pale gold horse with a white mane, reared by the temple on the coast of the Holy Kingdom and blessed there every spring.', trait: 'Blessed: while it is with you, you and your party get HP back half again as fast.' },
  courser: { name: 'Courser', price: 2800, speed: 2.3, variant: 3, at: ['world'], desc: 'A long-legged horse bred for speed over distance. Knights\' messengers ride them.' },
  pit: { name: 'Pit pony', price: 3200, speed: 2.1, variant: 17, at: ['dwarves'], scent: 60, scale: 0.86, carry: 20, desc: 'Small, soot-dark and sure of foot, with a lamp on its collar. The dwarves of Feo Jera breed them to find what is worth digging for.', trait: 'Smells treasure: it shows you any unopened chest in the wild within 60 paces, on your minimap too. Carries 20 weight.' },
  broadback: { name: 'Council broadback', price: 3400, speed: 1.9, variant: 12, at: ['argland'], beasts: true, carry: 50, scale: 1.3, desc: 'A huge striped, short-tempered horse from the plains of the Council State, where the riders come in every shape and size.', trait: 'Carries a Magical Beast, which no other horse will, and 50 weight besides.' },
  charger: { name: 'Barded charger', price: 4200, speed: 2, variant: 7, at: ['world'], wound: 0, keeps: true, scale: 1.06, desc: 'A knight\'s warhorse in a steel headpiece and breastplate, sold off when its owner did not come home.', trait: 'Trained for battle: no fight wounds it, and robbers cannot lead it away.' },
  steppe: { name: 'Steppe racer', price: 4800, speed: 3.2, variant: 18, at: ['world'], fodder: 12, desc: 'All leg and wind, with a coat that shines like metal. The horse traders bring a few up from the south each year, and nobody keeps one who cannot feed it.', trait: 'Far faster than any courser. It eats three times what other horses do: 12 copper a day.' },
  bone: { name: 'Bone horse', price: 5000, speed: 2.2, variant: 13, at: ['world'], when: 'erantel.sorcerer', fodder: 0, lameDays: 1, unseen: 'undead', desc: 'A dead horse that still answers to the rein. The Sorcerer King\'s officers let the stable sell the ones they have no use for.', trait: 'Eats nothing, and is mended a day after any wound. The undead take you for one of their own until you are almost on top of them.' },
  ibex: { name: 'Azerlisia ramhorn', price: 6500, speed: 2.8, variant: 19, at: ['dwarves'], leap: { up: 12.4, step: 2.05 }, scale: 1.02, desc: 'A mountain horse with a ram\'s curled horns and split hooves. It thinks a cliff is a kind of road.', trait: 'Jumps three blocks high, takes a two-block ledge without slowing, and lands unhurt from any height.' },
  stone: { name: 'Runestone horse', price: 9000, speed: 1.95, variant: 14, at: ['dwarves'], fodder: 0, wound: 0, carry: 60, scale: 1.05, desc: 'Cut from one block by the runesmiths of Feo Jera and woken with a line of runes. It is heavier than it looks, and it looks heavy.', trait: 'A thing of stone: it eats nothing, no fight hurts it, and it carries 60 weight for you.' },
  cup: { name: 'King\'s Cup racer', price: 9500, speed: 4, variant: 20, at: ['capital'], builds: { from: 2.4, secs: 9 }, scale: 1.04, desc: 'Bred by the noble houses of Re-Estize for one race a year, and still wearing its number.', trait: 'Gets faster the longer it gallops: from 140% faster than running to 300% in nine seconds. Stop, and it starts again.' },
  nightmare: { name: 'Nightmare', price: 16000, speed: 3.3, variant: 21, at: ['world'], night: 4.4, trail: 'ember', scale: 1.08, desc: 'Black as a burnt house, with fire where its mane should be. Hedda keeps it in the far corner of the paddock and does not go near it after dark.', trait: 'Runs on the dark: 230% faster than running by day, 340% from half past eight at night until half past five.' },
  kelpie: { name: 'Water horse', price: 18000, speed: 3.4, variant: 22, at: ['argland'], water: true, trail: 'spray', desc: 'It came up out of a lake in the Council State with weed in its mane, and let itself be saddled. Nobody has ever seen it dry.', trait: 'Gallops on top of water as if it were a road: rivers, lakes and the sea.' },
  sun: { name: 'Sun steed', price: 20000, speed: 3.8, variant: 23, at: ['theocracy'], night: 3, shuns: 'undead', trail: 'sun', desc: 'A gold horse with a sunburst on its brow, foaled in the temple stables of the Holy City. The priests say that it was prayed for.', trait: 'The undead will not come near you while you ride it. It is slower at night: 200% faster than running, not 280%.' },
  thunder: { name: 'Thunderhoof', price: 24000, speed: 3.6, variant: 24, at: ['argland'], charge: true, beasts: true, carry: 40, trail: 'spark', scale: 1.24, desc: 'As big as a cart, with yellow lightning running through its hide. You feel it coming through the soles of your boots.', trait: 'A fight you meet on its back starts with your whole side Hasted for 2 turns. It carries a Magical Beast, and 40 weight besides.' },
  mist: { name: 'Mist mare', price: 26000, speed: 3.9, variant: 25, at: ['capital'], noticed: 0.45, trail: 'mist', desc: 'Grey going to white at the edges, and it makes no sound at all. It was found standing in a field outside the royal capital one foggy morning.', trait: 'Monsters notice you from less than half as far off as they would on foot.' },
  storm: { name: 'Storm courser', price: 30000, speed: 4.2, variant: 26, at: ['world'], rain: 5, trail: 'storm', desc: 'A slate-blue horse with white light in its eyes. It stands with its head up when the clouds come in, and shakes.', trait: 'Runs with the weather: 320% faster than running, and 400% whenever it rains.' },
  sleipnir: { name: 'Sleipnir', price: 40000, speed: 4.6, variant: 15, at: ['arwintar'], lameDays: 1, deep: 1.6, road: 0.85, scale: 1.14, desc: 'An eight-legged magical horse, of the kind the Emperor of Baharuth keeps in his own stables. Eight legs do not tire the way four do.', trait: 'Nearly its whole pace counts on the long road between lands. It is mended a day after any wound, and wades deeper than an ordinary horse.' },
  unicorn: { name: 'Unicorn', price: 45000, speed: 4, variant: 27, at: ['holy'], mends: 3, heals: true, trail: 'holy', desc: 'White, small-headed and very proud, with a horn like a twist of pearl. It chose the coach yard at Elmsport itself, and the coachmaster only takes the money.', trait: 'While it is with you, you and your party get HP back three times as fast, and an hour beside it closes any injury.' },
  runeforged: { name: 'Runeforged charger', price: 60000, speed: 4.3, variant: 28, at: ['dwarves'], fodder: 0, wound: 0, keeps: true, carry: 80, road: 1.5, trail: 'rune', scale: 1.12, desc: 'Steel plate over bronze, forty-one runes, and no horse inside. The smiths of Feo Jera made it to show that they could.', trait: 'Never eats, sleeps, is wounded or lets a robber lead it off, and it carries 80 weight. It gallops through the night too: no horse is quicker on the long road.' },
  winged: { name: 'Winged horse', price: 75000, speed: 4.4, variant: 29, at: ['arwintar'], wings: 3, trail: 'feather', scale: 1.06, desc: 'A white horse with a swan\'s wings, broken to the saddle by the Empire\'s riders of the air. It would rather not walk.', trait: 'Jump again in the air and it beats its wings, three times before it must land. Hold jump to glide. No fall hurts you.' },
  star: { name: 'Falling Star', price: 150000, speed: 5.5, variant: 30, at: ['world'], fodder: 0, road: 1, trail: 'star', scale: 1.05, desc: 'It came down in the hills one night with a noise like tearing silk, and the crater had hoofprints leading out of it. The night sky is still moving under its skin.', trait: 'The fastest horse there is, at 450% faster than running. Its whole pace counts on the long road, and it eats nothing.' },
};
// A kind's name inside a sentence ("a hill pony", "an Imperial post horse", "a White of Re-Estize").
const PROPER = new Set(['royal', 'post', 'broadback', 'sleipnir', 'ibex', 'cup', 'star']);
export const kindName = (kind, article = false) => { const n = HORSES[kind].name, s = PROPER.has(kind) ? n : n.charAt(0).toLowerCase() + n.slice(1); return article ? `${/^(?!uni)[aeiou]/i.test(s) ? 'an' : 'a'} ${s}` : s; };
// Where horses are sold: the stable outside E-Rantel, and the coach yard outside each city abroad you can walk (its
// master keeps a few of the land's own kind besides the teams; at Feo Jera, where no coach comes, the gatewarden).
export const STABLES = {
  world: { place: 'E-Rantel' }, arwintar: { place: 'Arwintar' }, capital: { place: 'the royal capital' }, theocracy: { place: 'the Holy City' },
  argland: { place: 'the Council City' }, dwarves: { place: 'Feo Jera' }, holy: { place: 'Elmsport' },
};
// The kinds for sale at a stable now, cheapest first (some only once something has happened: H.when, a flag).
export const stockAt = (at, flags = {}) => Object.keys(HORSES).filter((k) => HORSES[k].at.includes(at) && (!HORSES[k].when || flags[HORSES[k].when]));
export const VARIANT_KIND = Object.fromEntries(Object.entries(HORSES).map(([k, H]) => [H.variant, k]));
export const scaleOf = (variant) => HORSES[VARIANT_KIND[variant]]?.scale || 1;

export const TOP = 'star'; // the fastest there is
export const FODDER = 4; // copper a day, paid at dawn
export const TOWN_PACE = 1.4; // in the streets most horses keep to a canter, however fast they are outside
export const RESALE = 0.4;
const NAMES = ['Bracken', 'Hazel', 'Turnip', 'Old Tom', 'Clover', 'Smoke', 'Dancer', 'Ash', 'Barley', 'Mistral', 'Pepper', 'Wren', 'Thistle', 'Copper', 'Storm', 'Juniper', 'Bramble', 'Duchess', 'Rook', 'Sorrel', 'Marrow', 'Comet', 'Nettle', 'Biscuit'];
export function horseName(seed) { return NAMES[Math.abs(seed | 0) % NAMES.length]; }
export const NAME_MAX = 18;
// The name you give it, tidied: no more than NAME_MAX letters, single spaces, nothing that is not text. '' if nothing is left.
export const cleanName = (s) => [...String(s ?? '').replace(/[<>\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();

export const LAME = 1.15; // a lame horse can only walk you along (still a little quicker than your feet)
export const WOUND = 0.12, LAME_DAYS = 3; // the chance a fight with beasts or monsters wounds a horse standing by; how long it takes to heal
export const SEAT = 1.06; // how far up the rider sits (the saddle's top less the sitting pose's own drop), on a horse of the usual size
export const NOTICED = 1.25; // a horse is big and loud: monsters notice a rider from further off
export const VET_FEE = 30, FETCH_FEE = 25, FETCH_ABROAD = 150; // (fetched from another land than the stable's)
export const YARD = { x: 765, y: 27, z: 594 }; // where a stabled or fetched horse waits: the stable yard
export const DEEP = 1.2; // water this deep over your feet (and deeper) most horses will not go into

const of = (h) => (h && HORSES[h.kind]) || {};
// The land your horse is waiting on ('world': the borderlands), or null while you ride it.
export const waitMap = (h) => (h?.wait ? h.wait.m || 'world' : null);
export const seatOf = (h) => SEAT * (of(h).scale || 1);
export const deepOf = (h) => of(h).deep ?? DEEP;
export const carryOf = (h) => of(h).carry || 0;
export const mendsOf = (h) => of(h).mends || 1;
export const noticedOf = (h) => of(h).noticed ?? (of(h).quiet ? 1 : NOTICED);
export const lameFor = (h) => of(h).lameDays ?? LAME_DAYS;
export const woundChance = (h) => of(h).wound ?? WOUND;
export const fodderOf = (h) => of(h).fodder ?? FODDER;
// Its pace over open country at this hour and in this weather, fed and sound. o.rain: how hard it rains; o.gallop: how
// many seconds it has been at a gallop (not said: long enough).
export function paceNow(h, now = 0, o = {}) {
  const H = HORSES[h.kind];
  let pace = H.speed;
  if (H.night && isNight(hourOf(now))) pace = H.night;
  if (H.rain && (o.rain || 0) > 0.15) pace = H.rain;
  if (H.builds && o.gallop != null) pace = H.builds.from + (pace - H.builds.from) * Math.min(1, Math.max(0, o.gallop) / H.builds.secs);
  return pace;
}
// How much faster than running the horse carries you here (inTown: within a settlement's streets).
export function rideSpeed(h, inTown, now = 0, o = {}) {
  if (!h) return 1;
  const H = HORSES[h.kind], full = paceNow(h, now, o);
  let pace = h.hungry ? Math.max(1.15, full - 0.2 * h.hungry) : full;
  if (h.lame && h.lame > now) pace = Math.min(pace, LAME);
  return inTown ? Math.min(pace, H.town || TOWN_PACE) : pace;
}
// Its pace in words, for the stable: "220% faster than running", with what it does at night or in rain.
const pct = (v) => `${Math.round((v - 1) * 100)}%`;
export function paceText(kind) {
  const H = HORSES[kind];
  return `${H.builds ? `${pct(H.builds.from)} to ${pct(H.speed)}` : pct(H.speed)} faster than running${H.night ? `, ${pct(H.night)} at night` : ''}${H.rain ? `, ${pct(H.rain)} in rain` : ''}`;
}
// Set against the horse you have: "39% faster than Bracken", or '' for the same pace or no horse.
export function against(kind, h) {
  if (!h || h.kind === kind) return '';
  const best = (k) => Math.max(HORSES[k].speed, HORSES[k].night || 0, HORSES[k].rain || 0), a = best(kind), b = best(h.kind), d = Math.round((a / b - 1) * 100);
  return d ? `${Math.abs(d)}% ${d > 0 ? 'faster' : 'slower'} than ${h.name}` : `as fast as ${h.name}`;
}
// The long road between two lands, ridden: the days of it on foot are divided by this. Nobody gallops for a week, so only
// a part of its pace counts (half, or the horse's own: road).
export function roadPace(h, now = 0) { return h ? 1 + (rideSpeed(h, false, now) - 1) * (of(h).road ?? 0.5) : 1; }
export function horseFor(kind, seed, now, name = '') {
  const H = HORSES[kind];
  return { kind, name: cleanName(name) || horseName(seed), variant: H.variant, bought: now, hungry: 0, lame: 0, wait: null };
}
// Buy: an error string, or null. A horse you already own is part-exchanged at its resale price. name: the one you give it.
export function buy(S, kind, price, now, seed, name = '') {
  if (!HORSES[kind]) return 'No such horse.';
  const trade = S.horse ? sellPrice(S.horse, now) : 0;
  if (S.coin + trade < price) return `You need ${price - trade - S.coin} more copper${trade ? ', even with your own horse counted' : ''}.`;
  S.coin -= price - trade;
  S.horse = horseFor(kind, seed, now, name);
  return null;
}
// Give your horse another name: an error string, or null.
export function rename(h, name) {
  const n = cleanName(name);
  if (!h) return 'You have no horse.';
  if (!n) return 'It needs a name.';
  h.name = n;
  return null;
}
export function sellPrice(h, now = 0) { return h ? Math.round(HORSES[h.kind].price * RESALE * (h.hungry ? 0.7 : 1) * (h.lame > now ? 0.6 : 1)) : 0; }
// A word on how the horse is, for the stable and the character sheet.
export function condition(h, now = 0) {
  if (!h) return '';
  const out = [];
  if (h.lame > now) out.push('lame');
  if (h.hungry) out.push(h.hungry > 2 ? 'half-starved' : 'hungry');
  return out.length ? out.join(', ') : 'sound';
}
// At dawn: the day's fodder. Returns a journal line when something changes.
export function daily(S) {
  const h = S.horse;
  if (!h) return null;
  const F = fodderOf(h);
  if (!F) { h.hungry = 0; return null; }
  if (S.coin >= F) {
    S.coin -= F;
    if (h.hungry) { h.hungry = 0; return `${h.name} has eaten properly again and has its pace back.`; }
    return null;
  }
  h.hungry = Math.min(4, (h.hungry || 0) + 1);
  return `You could not pay for ${h.name}'s fodder. A hungry horse is a slow horse.`;
}
