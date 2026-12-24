// Changing how someone looks after they were made: a barber's chair in each city's market, and the Mirror of
// Remaking. Pure rules; the game layer (Game.barberCut, Game.remakeLook) moves the coin, time and items, and
// ui.openBarber / ui.openMirror show them.
//
// The barber (BARBERS): a chair at the edge of E-Rantel's market square, of Arwintar's Central Plaza and of the
// Royal Capital's Central Plaza, in market hours. Hair cut and dyed, a beard trimmed, grown out or shaved, ears
// pierced and ringed. An hour in the chair, a few coppers.
//
// The Mirror of Remaking (data/items.js mirror_remaking; this game's own invention, in the manner of YGGDRASIL's
// appearance items): whoever looks into it is remade as they choose, as at their creation. Skin, height, build, eyes,
// the face's marks and the race's own features, and hair too. The glass clouds after one use.
//
// Neither changes race, sex or clothes (a tailor does clothes; the Seeds of the World Tree and the Incense of Rebirth
// race; the Draught of the Other Self sex: game.js specialUse), and neither touches the famous: a character from the
// story keeps the look the story gives them.
import { lookOptions, lookValue } from '../data/looks.js';

export const BARBERS = {
  barber_er: { title: 'Barber', bio: 'Keeps a chair and a basin at the east side of the market square. Cuts, dyes and shaves, pierces ears, and pulls a tooth if you ask.' },
  arw_barber: { title: 'Barber', bio: 'Keeps a chair under an awning on the Central Plaza. Cuts and dyes hair in the southern fashions, trims beards and rings ears, for anyone with the coin.' },
  cap_barber: { title: 'Barber', bio: 'Keeps a chair by the stalls on the Central Plaza. Cuts and dyes hair, shaves and trims, and rings ears.' },
  feo_barber: { title: 'Barber', bio: 'Keeps a chair at the south edge of the market in Feo Jera. Braids, trims and dyes beards, cuts hair, rings ears, and holds that a dwarf\'s beard is nobody\'s business but the dwarf\'s and the barber\'s.' },
  cc_barber: { title: 'Barber', bio: 'Keeps a chair at the edge of the market square in the Council City. Cuts hair, manes and beards for every people that has them, dyes, and rings ears, horns and crests.' },
  naz_parlor: { title: 'Ninth Floor', bio: 'The Beauty Parlor on the Ninth Floor of the Great Tomb of Nazarick, kept by a maid of the household for the household, and for guests.' },
  elm_barber: { title: 'Barber', bio: 'Keeps a chair by the market square in Elmsport. Cuts and dyes hair, trims beards and rings the ears of sailors, who always want more rings.' },
  holy_barber: { title: 'Barber', bio: 'Keeps a chair at the edge of the market square in the Holy City. Cuts and dyes hair, trims beards and rings ears, and prefers the plain styles the priests approve of.' },
};
export const isBarber = (id) => !!BARBERS[id];
export function applyBarbers(npcs) {
  for (const [id, T] of Object.entries(BARBERS)) {
    const n = npcs[id];
    if (!n) continue;
    n.title = T.title; n.bio = T.bio; n.barber = true;
  }
}

// What the chair does, and what each change costs (copper, before the price adjustments for who you are).
export const BARBER_KEYS = ['hairStyle', 'hair', 'beard', 'earring'];
export const BARBER_PRICE = { hairStyle: 3, hair: 8, beard: 2, earring: { silver: 12, gold: 40, none: 1 } };
export const BARBER_HOURS = 1;
export const CHANGE_NAME = { hairStyle: 'a new cut', hair: 'the hair dyed', beard: 'the beard seen to', earring: 'ears ringed' };

// The rows a barber offers this person (data/looks.js lookOptions): only what their race and sex can have.
export const barberRows = (race, sex) => lookOptions(race, sex).filter((r) => BARBER_KEYS.includes(r.key));
// The rows the Mirror offers: everything but clothes.
export const mirrorRows = (race, sex) => lookOptions(race, sex).filter((r) => r.group !== 'Clothes');

// Is this someone whose look can be changed? People only (no golem, wolf or monster), and not the famous.
export function changeable(c) {
  if (!c || c.form || c.monster || c.beast) return 'They have no hair or face to change.';
  if (c.preset || c.canon) return `${c.name} keeps the look the story gives them.`;
  return null;
}

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// What a want would change, only among the given rows: [[key, value]] (null value: back to the race's usual). A
// value is compared with what the figure shows now (looks.js lookValue), so choosing what they already have is no change.
export function diffLook(look, want, rows, race, sex) {
  const keys = new Set(rows.map((r) => r.key)), out = [];
  for (const [k, v] of Object.entries(want || {})) {
    if (!keys.has(k)) continue;
    const row = rows.find((r) => r.key === k);
    const ok = v == null || v === false || (row.kind === 'swatch' ? row.values.includes(v) : row.values.some(([x]) => same(x, v)));
    if (!ok) continue;
    if (!same(lookValue(look || {}, k, race, sex), v)) out.push([k, v]);
  }
  return out;
}

// The barber's bill: { changes: [[key, value, fee]], fee, hours }. mods: the price adjustment for who you are.
export function barberQuote(c, want, mods = 1) {
  const rows = barberRows(c.race, c.sex), changes = [];
  for (const [k, v] of diffLook(c.look, want, rows, c.race, c.sex)) {
    const P = BARBER_PRICE[k];
    changes.push([k, v, typeof P === 'object' ? P[v || 'none'] ?? 4 : P]);
  }
  const base = changes.reduce((s, x) => s + x[2], 0);
  return { changes, fee: base ? Math.max(1, Math.round(base * mods)) : 0, hours: changes.length ? BARBER_HOURS : 0 };
}
// The Mirror's changes: [[key, value]] among everything but clothes.
export const mirrorChanges = (c, want) => diffLook(c.look, want, mirrorRows(c.race, c.sex), c.race, c.sex);

// After a change of race or sex (the Seeds of the World Tree, the Incense of Rebirth, the Draught of the Other Self):
// a copy of the look without what the new body cannot have (a beard on a woman, a demon's horns on a dwarf, a hair
// colour the race does not grow), so the figure is drawn with the new race's usual there. Clothes and their colours
// stay.
export function tidyLook(look, fromRace, fromSex, race, sex) {
  const out = { ...(look || {}) }, rows = lookOptions(race, sex);
  for (const r of lookOptions(fromRace, fromSex)) {
    if (r.group === 'Clothes' || out[r.key] == null) continue;
    const now = rows.find((x) => x.key === r.key && x.group !== 'Clothes'), v = out[r.key];
    const ok = now && (now.kind === 'swatch' ? now.values.includes(v) : now.values.some(([x]) => same(x, v)));
    if (!ok) delete out[r.key];
  }
  return out;
}

// Apply changes to a look (a copy): null or false removes the field, so the figure is drawn with the race's usual.
export function applyChanges(look, changes) {
  const out = { ...(look || {}) };
  for (const [k, v] of changes) { if (v == null || v === false) delete out[k]; else out[k] = v; }
  return out;
}
