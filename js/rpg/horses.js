// Horses: bought at the stable outside E-Rantel's north gate, ridden in the open, fed every day.
//
// S.horse = { kind, name, variant, bought, hungry, lame, wait: null | { x, y, z } } — at most one. wait null: you are
// riding it. You get down (and it waits where you got down) when you go indoors, wade into deep water, press E (as
// you got on; nothing else in front of you on horseback but a fight, your wagon, the coach or the road off the map is
// taken from the saddle) or Z (the footprints button: on horseback it means get down, and you go on at a run), climb onto a wagon, or are carried off some other way; E beside it to ride again. Fodder costs a little each day;
// a horse you cannot feed tires and slows until you can. It can be wounded in a fight (lame for a few days) and
// robbers who beat you take it.
export const HORSES = {
  cob: { name: 'Old cob', price: 250, speed: 1.6, variant: 1, desc: 'A patient farm horse with a grey muzzle. Steady rather than quick, but it carries you half again as fast as your own feet and never complains.' },
  palfrey: { name: 'Riding palfrey', price: 900, speed: 1.9, variant: 0, desc: 'A smooth-gaited riding horse, the kind couriers and merchants keep. Comfortable over a long day.' },
  courser: { name: 'Courser', price: 2800, speed: 2.3, variant: 3, desc: 'A long-legged horse bred for speed over distance. Knights\' messengers ride them.' },
};
export const FODDER = 4; // copper a day, paid at dawn
export const TOWN_PACE = 1.4; // in the streets you keep to a canter, whatever the horse
export const RESALE = 0.4;
const NAMES = ['Bracken', 'Hazel', 'Turnip', 'Old Tom', 'Clover', 'Smoke', 'Dancer', 'Ash', 'Barley', 'Mistral', 'Pepper', 'Wren', 'Thistle', 'Copper', 'Storm', 'Juniper'];
export function horseName(seed) { return NAMES[Math.abs(seed | 0) % NAMES.length]; }

export const LAME = 1.15; // a lame horse can only walk you along (still a little quicker than your feet)
export const WOUND = 0.12, LAME_DAYS = 3; // the chance a fight with beasts or monsters wounds a horse standing by; how long it takes to heal
export const SEAT = 1.06; // how far up the rider sits (the saddle's top less the sitting pose's own drop)
export const NOTICED = 1.25; // a horse is big and loud: monsters notice a rider from further off
export const VET_FEE = 30, FETCH_FEE = 25;
export const YARD = { x: 765, y: 27, z: 594 }; // where a stabled or fetched horse waits: the stable yard
export const DEEP = 1.2; // water this deep over your feet (and deeper) the horse will not go into
// How much faster than running the horse carries you here (inTown: within a settlement's streets).
export function rideSpeed(h, inTown, now = 0) {
  if (!h) return 1;
  const H = HORSES[h.kind];
  let pace = h.hungry ? Math.max(1.15, H.speed - 0.2 * h.hungry) : H.speed;
  if (h.lame && h.lame > now) pace = Math.min(pace, LAME);
  return inTown ? Math.min(pace, TOWN_PACE) : pace;
}
export function horseFor(kind, seed, now) {
  const H = HORSES[kind];
  return { kind, name: horseName(seed), variant: H.variant, bought: now, hungry: 0, lame: 0, wait: null };
}
// Buy: an error string, or null. A horse you already own is part-exchanged at its resale price.
export function buy(S, kind, price, now, seed) {
  if (!HORSES[kind]) return 'No such horse.';
  const trade = S.horse ? sellPrice(S.horse, now) : 0;
  if (S.coin + trade < price) return `You need ${price - trade - S.coin} more copper${trade ? ', even with your own horse counted' : ''}.`;
  S.coin -= price - trade;
  S.horse = horseFor(kind, seed, now);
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
  if (S.coin >= FODDER) {
    S.coin -= FODDER;
    if (h.hungry) { h.hungry = 0; return `${h.name} has eaten properly again and has its pace back.`; }
    return null;
  }
  h.hungry = Math.min(4, (h.hungry || 0) + 1);
  return `You could not pay for ${h.name}'s fodder. A hungry horse is a slow horse.`;
}
