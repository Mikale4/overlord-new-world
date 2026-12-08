// What the world shows of what you own (world/structures.js ownedPlan), worked out from the save: one flag per
// premises and per guild room. game.js sets the flags that changed, which repaints those places.
import { ITEMS } from '../data/items.js';
import { categoryOf } from '../sim/society.js';
import { PREMISES, biz } from './careers.js';
import { ORDER, built } from './guildbase.js';
import { roomLot, lotsOf, isDone } from './estate.js';
import { jobNow } from './needs.js';

// goods by kind, as the world draws them: w weapons (a rack), a armour (a stand), p potions (a stocked shelf),
// f food (a barrel), h herbs (sacks), o ore (crates), d hides (a crate), m books and magic (a bookcase), x the rest
export const WARE_LETTER = { weapon: 'w', armor: 'a', potion: 'p', food: 'f', herb: 'h', ore: 'o', hide: 'd', magic: 'm', misc: 'x' };

// What a shop has on show: the kinds of goods, most stocked first, then how many display places they fill
// (one per kind at least, one per six items, nine at most). '0' is a shop that is yours and empty.
export function displayCode(sh) {
  const by = {};
  let total = 0;
  for (const st of sh.stock || []) {
    if (!st.n || !ITEMS[st.id]) continue;
    const k = WARE_LETTER[categoryOf(ITEMS[st.id])] || 'x';
    by[k] = (by[k] || 0) + st.n; total += st.n;
  }
  const cats = Object.keys(by).sort((a, b) => by[b] - by[a] || (a < b ? -1 : 1));
  const n = total ? Math.min(9, Math.max(cats.length, Math.ceil(total / 6))) : 0;
  return cats.join('') + n;
}

// The guild's base is the house you own that the guild was founded in; sell it and the rooms are gone with it.
export const guildBase = (S) => (S.guild && S.house && S.guild.base === S.house ? S.house : 0);

export function ownedFlags(S) {
  const out = {}, B = biz(S), base = guildBase(S);
  for (const pid of Object.keys(PREMISES)) out['shop.' + pid] = B.shops[pid] ? displayCode(B.shops[pid]) : 0;
  out['guild.base'] = base;
  for (const id of ORDER) out['guild.room.' + id] = base && S.guild.rooms?.[id] ? (S.guild.unpaid ? 1 : 2) : 0;
  return out;
}

// Where the guild's people work and sleep once there are rooms for it (sim/npcs.js reads n.work and n.bunk):
// smiths, alchemists, cooks and labourers in the workshops, healers in the infirmary, researchers in the
// contract office, guards on the vault; members with no job train in the hall or work the contracts.
const JOB_ROOM = { smith: 'workshop', alchemist: 'workshop', cook: 'workshop', laborer: 'workshop', healer: 'infirmary', researcher: 'office', guard: 'vault' };
export function roomFor(S, job) {
  if (job) return JOB_ROOM[job] || null;
  return built(S, 'yard') ? 'yard' : built(S, 'office') ? 'office' : null;
}
// With the guild's seat on your land (rpg/estate.js), each room is a building of its own there: they work in it,
// and live in the barracks once it stands (else the manor house).
export function landHome(S) {
  const L = lotsOf(S), b = L.findIndex((l) => isDone(l) && l.b === 'g_barracks'), m = L.findIndex((l) => l && l.b === 'manor');
  return 'est_lot_' + (b >= 0 ? b : Math.max(0, m));
}
export function assignRooms(S) {
  const g = S.guild;
  if (!g) return;
  const base = guildBase(S), land = g.base === 'estate' && S.estate;
  let i = 0;
  for (const id of g.members || []) {
    const n = S.npcs[id];
    if (!n) continue;
    const room = roomFor(S, jobNow(S.made?.[id]));
    let work = null, bunk = null;
    if (land) {
      const lot = room && built(S, room) ? roomLot(S, room) : -1;
      work = lot >= 0 ? `est_lot_${lot}:work` : null;
      const home = landHome(S);
      if (n.home !== home || n.place !== 'estate') { n.home = home; n.place = 'estate'; }
    } else {
      work = base && room && built(S, room) ? `${base}:gr_${room}` : null;
      bunk = base && built(S, 'barracks') ? 'gr_bunk_' + (i++ % 3) : null;
    }
    if (n.work !== work) n.work = work;
    if (n.bunk !== bunk) n.bunk = bunk;
  }
}
