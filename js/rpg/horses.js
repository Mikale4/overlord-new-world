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
// at: where it is sold (the lands of STABLES); scale: its size.
export const HORSES = {
  pony: { name: 'Hill pony', price: 120, speed: 1.45, variant: 4, at: ['world'], fodder: 2, scale: 0.84, desc: 'Short, shaggy and stubborn, bred on the slopes under the Azerlisia Mountains. The cheapest thing on four legs worth sitting on.', trait: 'Eats little: 2 copper a day.' },
  cob: { name: 'Old cob', price: 250, speed: 1.6, variant: 1, at: ['world'], desc: 'A patient farm horse with a grey muzzle. Steady rather than quick, but it carries you half again as fast as your own feet and never complains.' },
  mule: { name: 'Pilgrim\'s mule', price: 400, speed: 1.5, variant: 11, at: ['theocracy', 'holy'], fodder: 0, scale: 0.95, desc: 'Long ears, a pale nose and opinions. The pilgrims load them up at the shrines and let them graze at the roadside.', trait: 'Lives on what grows by the road: no fodder to pay, and it never goes hungry.' },
  draught: { name: 'Draught horse', price: 700, speed: 1.55, variant: 5, at: ['world'], deep: 1.9, carry: 35, scale: 1.16, desc: 'As broad as a door, with white feathered feet. It pulled a brewer\'s dray in E-Rantel until last year.', trait: 'Carries 35 weight for you, and wades chest-deep water other horses refuse.' },
  palfrey: { name: 'Riding palfrey', price: 900, speed: 1.9, variant: 0, at: ['world', 'arwintar', 'capital', 'argland', 'holy'], desc: 'A smooth-gaited riding horse, the kind couriers and merchants keep. Comfortable over a long day.' },
  hunter: { name: 'Black hunter', price: 1800, speed: 2, variant: 6, at: ['world'], quiet: true, desc: 'Black from nose to tail, with cloth tied round its bit so that it does not ring. Poachers and rangers pay well for one.', trait: 'Light on its feet: monsters notice you from no further off than if you were walking beside it.' },
  royal: { name: 'White of Re-Estize', price: 2400, speed: 2, variant: 8, at: ['capital'], town: 1.9, desc: 'A white parade horse from the royal capital, its mane plaited with red ribbon. The nobles ride them to be looked at.', trait: 'People make way for it: it keeps nearly its whole pace in a town\'s streets.' },
  post: { name: 'Imperial post horse', price: 2600, speed: 2.1, variant: 10, at: ['arwintar'], road: 0.85, desc: 'A red chestnut with a clipped mane, saddlebags already on. The Empire\'s messengers change them at every stage, and hate to give a good one back.', trait: 'Bred for the long road: it cuts the days between one land and the next by nearly half.' },
  golden: { name: 'Golden palfrey', price: 2700, speed: 2, variant: 9, at: ['holy'], mends: 1.5, desc: 'A pale gold horse with a white mane, reared by the temple on the coast of the Holy Kingdom and blessed there every spring.', trait: 'Blessed: while it is with you, you and your party get HP back half again as fast.' },
  courser: { name: 'Courser', price: 2800, speed: 2.3, variant: 3, at: ['world'], desc: 'A long-legged horse bred for speed over distance. Knights\' messengers ride them.' },
  broadback: { name: 'Council broadback', price: 3400, speed: 1.9, variant: 12, at: ['argland'], beasts: true, carry: 50, scale: 1.3, desc: 'A huge striped, short-tempered horse from the plains of the Council State, where the riders come in every shape and size.', trait: 'Carries a Magical Beast, which no other horse will, and 50 weight besides.' },
  charger: { name: 'Barded charger', price: 4200, speed: 2, variant: 7, at: ['world'], wound: 0, keeps: true, scale: 1.06, desc: 'A knight\'s warhorse in a steel headpiece and breastplate, sold off when its owner did not come home.', trait: 'Trained for battle: no fight wounds it, and robbers cannot lead it away.' },
  bone: { name: 'Bone horse', price: 5000, speed: 2.2, variant: 13, at: ['world'], when: 'erantel.sorcerer', fodder: 0, lameDays: 1, unseen: 'undead', desc: 'A dead horse that still answers to the rein. The Sorcerer King\'s officers let the stable sell the ones they have no use for.', trait: 'Eats nothing, and is mended a day after any wound. The undead take you for one of their own until you are almost on top of them.' },
  stone: { name: 'Runestone horse', price: 9000, speed: 1.95, variant: 14, at: ['dwarves'], fodder: 0, wound: 0, carry: 60, scale: 1.05, desc: 'Cut from one block by the runesmiths of Feo Jera and woken with a line of runes. It is heavier than it looks, and it looks heavy.', trait: 'A thing of stone: it eats nothing, no fight hurts it, and it carries 60 weight for you.' },
  sleipnir: { name: 'Sleipnir', price: 40000, speed: 2.7, variant: 15, at: ['arwintar'], lameDays: 1, deep: 1.6, scale: 1.14, desc: 'An eight-legged magical horse, of the kind the Emperor of Baharuth keeps in his own stables. Nothing else on the roads comes near it.', trait: 'The fastest horse there is. It is mended a day after any wound, and wades deeper than an ordinary horse.' },
};
// A kind's name inside a sentence ("a hill pony", "an Imperial post horse", "a White of Re-Estize").
const PROPER = new Set(['royal', 'post', 'broadback', 'sleipnir']);
export const kindName = (kind, article = false) => { const n = HORSES[kind].name, s = PROPER.has(kind) ? n : n.charAt(0).toLowerCase() + n.slice(1); return article ? `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}` : s; };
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
export const noticedOf = (h) => (of(h).quiet ? 1 : NOTICED);
export const lameFor = (h) => of(h).lameDays ?? LAME_DAYS;
export const woundChance = (h) => of(h).wound ?? WOUND;
export const fodderOf = (h) => of(h).fodder ?? FODDER;
// How much faster than running the horse carries you here (inTown: within a settlement's streets).
export function rideSpeed(h, inTown, now = 0) {
  if (!h) return 1;
  const H = HORSES[h.kind];
  let pace = h.hungry ? Math.max(1.15, H.speed - 0.2 * h.hungry) : H.speed;
  if (h.lame && h.lame > now) pace = Math.min(pace, LAME);
  return inTown ? Math.min(pace, H.town || TOWN_PACE) : pace;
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
