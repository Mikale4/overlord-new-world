// Where things are found: the hunting grounds of each monster and where herbs grow, worked out from the same rules
// that spawn them (game/entities.js picks an encounter table with regionKeyAt; data/monsters.js ENCOUNTERS says what
// each table holds; world/gen.js grows herbs and mushrooms in forest). The map and the quest log use this to show
// where a hunting or gathering job can be done, so a marker never points where the thing cannot be.
import { biomeAt, BIOME, settlementAt, heightAt, katzeMask, forestMask, WORLD, PLACES } from '../world/geo.js';
import { ENCOUNTERS, MONSTERS } from '../data/monsters.js';

// The encounter table for a spot (the one game/entities.js rolls packs from).
export function regionKeyAt(x, z, night) {
  if (katzeMask(x, z) > 0.45) return 'katze';
  const b = biomeAt(x, z, heightAt(x, z));
  if (b === BIOME.MOUNTAIN || b === BIOME.SNOW) return 'mountains';
  if (b === BIOME.MARSH) return 'marsh';
  if (forestMask(x, z) > 0.55) return night ? 'forest_night' : z < 330 ? 'forest_deep' : 'forest_edge';
  if (b === BIOME.HILLS) return 'hills';
  return night ? 'plains_night' : 'plains_day';
}
// Packs never form this close to a settlement (game/entities.js spawnPacks).
export const SPAWN_CLEAR = 40;
export const CELL = 16;
const N = Math.ceil(WORLD.X / CELL);
// How often a table's packs include any of these monsters (by the tables' weights).
function share(key, mons) {
  const t = ENCOUNTERS[key];
  if (!t) return 0;
  const tot = t.reduce((a, e) => a + e[0], 0);
  return t.reduce((a, e) => a + (e[1].some((m) => mons.includes(m[0])) ? e[0] : 0), 0) / tot;
}
// Ground where fewer than this share of packs hold the quarry is not worth marking (goblins stray onto the plains
// one pack in twelve; they live at the forest edge), unless it is the only ground there is.
export const LIKELY = 0.15;
// The monsters whose loot includes each item.
export const DROPS = {};
for (const [id, m] of Object.entries(MONSTERS)) for (const [it] of m.loot || []) (DROPS[it] ||= []).push(id);
const FORAGE = { enfine_herb: 'forest', mushroom: 'forest', wood: 'forest' };
const AREA_NAME = {
  plains_day: 'open country', plains_night: 'open country', forest_edge: 'the forest edge', forest_deep: 'the deep forest', forest_night: 'the forest',
  hills: 'the eastern hills', mountains: 'the mountains', katze: 'the Katze Plains', marsh: 'the lakeshore marsh', forest: 'the forest',
};

let GRID = null; // per cell: { x, z, day, night, forest } (null where nothing spawns: near a settlement)
function grid() {
  if (GRID) return GRID;
  GRID = new Array(N * N).fill(null);
  for (let cz = 0; cz < N; cz++) for (let cx = 0; cx < N; cx++) {
    const x = cx * CELL + CELL / 2, z = cz * CELL + CELL / 2;
    const h = heightAt(x, z);
    if (h < WORLD.SEA || h > 70) continue; // open water and the high peaks: nothing roams there
    const forest = biomeAt(x, z, h) === BIOME.FOREST;
    if (settlementAt(x, z, SPAWN_CLEAR) || Math.hypot(x - PLACES.nazarick.x, z - PLACES.nazarick.z) < 80) { GRID[cz * N + cx] = forest ? { x, z, day: null, night: null, forest } : null; continue; }
    GRID[cz * N + cx] = { x, z, day: regionKeyAt(x, z, false), night: regionKeyAt(x, z, true), forest };
  }
  return GRID;
}

// What a quest sends you out to find: { mons: [...] } to hunt, { forage: 'forest' } to gather, or null.
export function questQuarry(q) {
  const t = q?.target || {};
  if (q?.kind === 'kill' && t.monster?.length) return { mons: t.monster };
  if (q?.kind === 'bring' && t.item) {
    if (FORAGE[t.item]) return { forage: FORAGE[t.item], item: t.item };
    if (DROPS[t.item]?.length) return { mons: DROPS[t.item], item: t.item };
  }
  return null;
}

const cache = new Map();
// The cells where the quarry can be found: [{ x, z, night, key }] (night: only after dark).
export function groundsFor(quarry) {
  if (!quarry) return [];
  const k = quarry.forage ? 'f:' + quarry.forage : 'm:' + [...quarry.mons].sort().join(',');
  if (cache.has(k)) return cache.get(k);
  const out = [];
  for (const c of grid()) {
    if (!c) continue;
    if (quarry.forage) { if (c.forest) out.push({ x: c.x, z: c.z, night: false, key: 'forest' }); continue; }
    const sd = c.day ? share(c.day, quarry.mons) : 0, sn = c.night ? share(c.night, quarry.mons) : 0;
    if (sd || sn) out.push({ x: c.x, z: c.z, night: sd < LIKELY && sn >= LIKELY, key: sd >= LIKELY || sd >= sn ? c.day : c.night, p: Math.max(sd, sn) });
  }
  const likely = out.filter((c) => c.p >= LIKELY);
  const res = likely.length ? likely : out;
  cache.set(k, res);
  return res;
}

// The nearest place to (x, z) where the quarry is found: { x, z, d, night, area } or null. Daytime grounds are
// preferred unless night ones are much nearer.
export function nearestGround(quarry, x, z, avoid = []) {
  let best = null, bd = 1e9;
  for (const c of groundsFor(quarry)) {
    if (avoid.some(a => Math.hypot(a.x - c.x, a.z - c.z) < 40)) continue;
    const d = Math.hypot(c.x - x, c.z - z) * (c.night ? 1.5 : 1);
    if (d < bd) { bd = d; best = c; }
  }
  if (!best) return null;
  return { x: best.x, z: best.z, d: Math.hypot(best.x - x, best.z - z), night: best.night, area: AREA_NAME[best.key] || 'the wilds' };
}

// Ground a guild contract can send you to (sim/contracts.js): a cell where packs roam by day, in one of these
// encounter areas, and well clear of the places that keep their own guards (the dungeons, the camp, the Tomb, the
// bone-chained coffer and the armies' camps on the Katze Plains), so a contract's quarry never stands among another
// fight's. near/dist: within that many paces of an earlier stage's spot. Returns { x, z, key, area, where } or null.
const KEEP_CLEAR = [
  ...['nazarick', 'goblincamp', 'hideout', 'mine', 'crypt', 'wiseking', 'proving'].map((k) => [PLACES[k].x, PLACES[k].z, 60]),
  [860, 960, 75], [790, 878, 40], [968, 846, 40], // the coffer and its chains (sim/savior.js); the war camps (rpg/war.js)
];
export function pickSite(rng, regions, near = null, dist = [60, 120]) {
  const ok = grid().filter((c) => c?.day && regions.includes(c.day) && c.x > 48 && c.z > 48 && c.x < WORLD.X - 48 && c.z < WORLD.Z - 48
    && !KEEP_CLEAR.some(([x, z, r]) => Math.hypot(c.x - x, c.z - z) < r));
  let pool = ok;
  if (near) {
    const inRing = ok.filter((c) => { const d = Math.hypot(c.x - near.x, c.z - near.z); return d >= dist[0] && d <= dist[1]; });
    pool = inRing.length ? inRing : [...ok].sort((a, b) => Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z)).slice(0, 6);
  }
  if (!pool.length) return null;
  const c = rng.pick(pool);
  return { x: c.x, z: c.z, key: c.day, area: AREA_NAME[c.day] || 'the wilds', where: whereIs(c.x, c.z, c.day) };
}
// "the eastern hills, north-east of the Hillside Cave": the area, and the bearing from the nearest place you know.
const LANDMARKS = ['carne', 'hollin', 'erantel', 'waystation', 'goblincamp', 'hideout', 'mine', 'crypt', 'greenclaw', 'wiseking', 'proving'];
export function whereIs(x, z, key) {
  let best = null, bd = 1e9;
  for (const k of LANDMARKS) { const P = PLACES[k], d = Math.hypot(P.x - x, P.z - z); if (d < bd) { bd = d; best = P; } }
  const area = AREA_NAME[key] || 'the wilds';
  const name = /^(Sunken|Old|Goblin|Roadside|Proving|Hillside|Great)/.test(best?.name || '') ? 'the ' + best.name : best?.name;
  return best ? `${area}, ${bd < 70 ? 'near' : `about ${Math.round(bd / 10) * 10} paces ${bearing(best.x, best.z, x, z)} of`} ${name}` : area;
}

// Compass words for a bearing from (x, z) to (tx, tz); north is -z.
export function bearing(x, z, tx, tz) {
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return dirs[Math.round((((Math.atan2(tx - x, -(tz - z)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4))) % 8];
}

// Pin a monster job once, including jobs already active in an older save.
// Gathering routes still follow the player. Scripted spawns have their own sites.
export function questGround(q, quarry, x, z, quests = []) {
  if (quarry.forage || q.spawn || q.military || q.naz) return nearestGround(quarry, x, z);
  if (q.huntSite) return q.huntSite;
  const origin = PLACES[q.place] || PLACES.erantel;
  const avoid = quests.filter(other => other.state === 'active' && other.huntSite && !quarry.mons.includes(other.huntSite.mid)).map(other => other.huntSite);
  const site = nearestGround(quarry, origin.x, origin.z, avoid) || nearestGround(quarry, origin.x, origin.z);
  if (!site) return null;
  if (q.pid === 'exam_platinum' || q.pid === 'exam_orichalcum') {
    const place = PLACES[q.pid === 'exam_platinum' ? 'mine' : 'crypt'];
    return { x: place.x, z: place.z, area: place.name, night: false };
  }
  const key = regionKeyAt(site.x, site.z, site.night);
  const group = ENCOUNTERS[key]?.find(([, entries]) => entries.some(([id]) => quarry.mons.includes(id)));
  if (!group) return site;
  const [mid, min] = group[1].find(([id]) => quarry.mons.includes(id));
  return q.huntSite = { x: site.x, z: site.z, area: site.area, night: site.night, mid, count: Math.max(1, min) };
}
