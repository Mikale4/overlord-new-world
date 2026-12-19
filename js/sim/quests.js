// Quests: the Adventurers' Guild board (regenerated daily, contested by other teams) and personal requests.
import { RNG } from '../core/math.js';
import { RANKS, rankIndex } from './society.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { CONTRACT_TEMPLATES, SEALED, sealedOpen, tierIndex, finished, progressText as contractText } from './contracts.js';

export const DAY = 86400;

// Fixed locations that hold enemies. groups are spawned as wandering packs that guard the place.
export const LOCATIONS = {
  goblincamp: { name: 'Goblin Camp', anchor: 'goblincamp.center', groups: [[['goblin', 3], ['goblin_archer', 1]], [['goblin', 2], ['goblin_shaman', 1]], [['hobgoblin', 1], ['goblin', 3]], [['goblin_chief', 1], ['hobgoblin', 1]]], boss: 'goblin_chief', respawn: 12 },
  mine: { name: 'Old Iron Mine', anchor: 'mine.deep', entry: 'mine.entrance', groups: [[['ogre', 1], ['goblin', 2]], [['ogre', 2]], [['troll', 1]]], boss: 'troll', respawn: 20 },
  crypt: { name: 'Sunken Crypt', anchor: 'crypt.boss', entry: 'crypt.top', groups: [[['skeleton', 3], ['skeleton_archer', 1]], [['zombie', 2], ['ghoul', 2]], [['elder_lich', 1], ['skeleton_warrior', 2]]], boss: 'elder_lich', respawn: 30 },
  hideout: { name: 'Hillside Cave', anchor: 'hideout.hall', entry: 'hideout.entrance', groups: [[['mercenary', 2], ['bandit', 2]], [['mercenary', 3]], [['merc_captain', 1], ['mercenary', 2]], [['brain', 1]]], boss: 'brain', respawn: 0, flagGone: 'hideout.massacre' },
  // Zurrernorn's crypt under E-Rantel's cemetery: Khajit and his cultists, until the night of the Dance of Death
  cemetery: { name: 'Crypt under the Cemetery', anchor: 'cemetery.crypt', entry: 'cemetery.mausoleum', groups: [[['cultist', 2]], [['cultist', 3]], [['khajit', 1], ['cultist', 2]]], boss: 'khajit', respawn: 0, flagGone: 'zurrernorn.gone' },
  wiseking: { name: 'Wise King\'s Hollow', anchor: 'wiseking.den', groups: [[['hamsuke', 1]]], boss: 'hamsuke', respawn: 0, flagGone: 'hamsuke.gone' },
  // The bone-chained coffer that holds World Savior (sim/savior.js, this game's own story): three chains run from it
  // into the Katze fog, each held at its far end; break all three and its warden rises at the coffer. None of them
  // is there until you have found the coffer (flagNeed), none comes back once beaten, and they hold their ground
  // (hostile: false) until you challenge them. A member can carry its own level: [id, n, level].
  savior_west: { name: 'The Drowned Muster', anchor: 'savior.west', entry: 'savior.westGate', groups: [[['fog_knight', 4]], [['hollow_marshal', 1], ['fog_knight', 3]]], boss: 'hollow_marshal', respawn: 0, flagNeed: 'savior.found', hostile: false },
  savior_south: { name: 'The Bone Wallow', anchor: 'savior.south', entry: 'savior.southGate', groups: [[['soul_eater', 3, 76], ['chain_wraith', 1]], [['elder_soul_eater', 1], ['soul_eater', 2, 78]]], boss: 'elder_soul_eater', respawn: 0, flagNeed: 'savior.found', hostile: false },
  savior_east: { name: 'The Tally Stones', anchor: 'savior.east', entry: 'savior.eastGate', groups: [[['grave_lich', 2], ['fog_knight', 1]], [['tallykeeper', 1], ['grave_lich', 1], ['chain_wraith', 1]]], boss: 'tallykeeper', respawn: 0, flagNeed: 'savior.found', hostile: false },
  savior_warden: { name: 'The Bone-Chained Coffer', anchor: 'savior.warden', groups: [[['chain_warden', 1], ['chain_wraith', 2], ['fog_knight', 1, 82]]], boss: 'chain_warden', respawn: 0, flagNeed: 'savior.chains', hostile: false },
};

export const BOARD_TEMPLATES = [
  { k: 'goblin_bounty', rank: 'copper', w: 4, make: (r) => { const n = r.int(4, 9); return { kind: 'bring', title: `Goblin bounty (${n} ears)`, desc: `Goblins have been raiding the edge of the Great Forest. The guild pays a bounty for each goblin ear brought in.`, target: { item: 'goblin_ear', n }, reward: { coin: 20 * n + 40, pts: 4 + Math.floor(n / 2) } }; } },
  { k: 'wolf_cull', rank: 'copper', w: 3, make: (r) => { const n = r.int(3, 6); return { kind: 'kill', title: `Cull the wolves (${n})`, desc: `Wolves are taking livestock along the Carne road. Kill ${n} of them.`, target: { monster: ['wolf', 'dire_wolf'], n }, reward: { coin: 35 * n, pts: 3 + n } }; } },
  { k: 'herbs', rank: 'copper', w: 3, make: (r) => { const n = r.int(5, 10); return { kind: 'bring', title: `Gather Enfine herbs (${n})`, desc: `The apothecaries need Enfine herbs from the edge of the Great Forest of Tob.`, target: { item: 'enfine_herb', n }, reward: { coin: 28 * n, pts: 3 + Math.floor(n / 3) } }; } },
  { k: 'boar_meat', rank: 'copper', w: 2, make: (r) => { const n = r.int(3, 5); return { kind: 'bring', title: `Boar hides (${n})`, desc: `A tanner on the east side wants boar hides.`, target: { item: 'boar_hide', n }, reward: { coin: 30 * n + 20, pts: 3 } }; } },
  { k: 'deliver_carne', rank: 'copper', w: 2, npc: 'carne_chief', make: () => ({ kind: 'deliver', title: 'Deliver supplies to Carne', desc: 'Carry a package of tools and salt to the chief of Carne Village.', target: { npc: 'carne_chief', item: 'package' }, give: [['package', 1]], reward: { coin: 90, pts: 4, rep: { carne: 3 } }, days: 4 }) },
  { k: 'deliver_way', rank: 'copper', w: 1, npc: 'way_keeper', make: () => ({ kind: 'deliver', title: 'Letter to the waystation', desc: 'Deliver a sealed letter to the keeper of the roadside waystation inn.', target: { npc: 'way_keeper', item: 'letter_carne' }, give: [['letter_carne', 1]], reward: { coin: 50, pts: 2 }, days: 3 }) },
  { k: 'bandits', rank: 'iron', w: 3, make: (r) => { const n = r.int(4, 7); return { kind: 'kill', title: `Road bandits (${n})`, desc: `Bandits prey on travellers on the roads around E-Rantel. Bring them to justice.`, target: { monster: ['bandit', 'bandit_archer'], n }, reward: { coin: 80 * n, pts: 6 + n, rep: { erantel: 4 } } }; } },
  { k: 'goblin_camp', loc: 'goblincamp', rank: 'iron', w: 2, make: () => ({ kind: 'clear', title: 'Destroy the goblin camp', desc: 'A goblin warband has made camp in the northern forest. Scatter it.', target: { loc: 'goblincamp' }, reward: { coin: 650, pts: 14, rep: { carne: 6 }, items: [['buckler', 1], ['hunting_knife', 1]] }, days: 8 }) },
  { k: 'hideout', loc: 'hideout', rank: 'iron', w: 2, once: true, make: () => ({ kind: 'clear', title: 'Investigate the hillside cave', desc: 'Merchants report armed men near a cave in the eastern hills. Find out who they are. (Danger: possibly a mercenary company.)', target: { loc: 'hideout' }, reward: { coin: 1600, pts: 30, rep: { erantel: 8 }, items: [['viper_fang', 1]] }, days: 10 }) },
  { k: 'ogres', rank: 'silver', w: 2, make: (r) => { const n = r.int(1, 3); return { kind: 'kill', title: `Ogre hunt (${n})`, desc: `Ogres have been seen in the deep Great Forest. Kill ${n}.`, target: { monster: ['ogre'], n }, reward: { coin: 420 * n, pts: 12 * n } }; } },
  { k: 'katze_patrol', rank: 'silver', w: 2, make: (r) => { const n = r.int(8, 14); return { kind: 'kill', title: `Katze Plains patrol (${n} undead)`, desc: `The undead of the Katze Plains grow restless. Thin their numbers.`, target: { monster: ['skeleton', 'skeleton_archer', 'zombie', 'ghoul', 'skeleton_warrior', 'wraith'], n }, reward: { coin: 60 * n, pts: n * 2, rep: { temple: 4 } } }; } },
  { k: 'mine', loc: 'mine', rank: 'gold', w: 1, make: () => ({ kind: 'clear', title: 'Reclaim the Old Iron Mine', desc: 'The northern iron mine was abandoned when something moved into its deep tunnels. Clear it so the miners can return.', target: { loc: 'mine' }, reward: { coin: 3200, pts: 45, rep: { erantel: 10 }, items: [['ogre_gauntlets', 1]] }, days: 12 }) },
  // Work for the higher ranks: the strongest things that roam the borderlands, each request a sighting (sighted: while
  // you hold it, the quarry is likelier to cross your path where it was seen; game/entities.js rollGroup). Without
  // these a Platinum's board, once the mine and the crypt were cleared, was all copper herbs and wolves.
  { k: 'troll_hunt', rank: 'gold', w: 2, sighted: true, make: (r) => { const n = r.int(1, 2); return { kind: 'kill', title: `Troll hunt (${n})`, desc: `${n > 1 ? 'Trolls have' : 'A troll has'} come down out of the mountains to the north and taken a shepherd's flock. Trolls mend their own wounds as fast as you can give them. Kill ${n > 1 ? n : 'it'}.`, target: { monster: ['troll'], n }, reward: { coin: 1100 * n, pts: 22 * n, rep: { erantel: 4 } }, sighted: true, days: 8 }; } },
  { k: 'wraith_purge', rank: 'gold', w: 2, sighted: true, make: (r) => { const n = r.int(3, 5); return { kind: 'kill', title: `Wraiths on the Katze Plains (${n})`, desc: `Wraiths have been drifting out of the Katze fog after dark and draining the life from travellers on the road. Destroy ${n} of them.`, target: { monster: ['wraith'], n }, reward: { coin: 300 * n, pts: 7 * n, rep: { temple: 5 } }, sighted: true, days: 8 }; } },
  { k: 'lich_hunt', rank: 'platinum', w: 2, sighted: true, make: () => ({ kind: 'kill', title: 'An elder lich abroad', desc: 'A patrol of the Imperial army saw an elder lich walking the Katze Plains in the open, a guard of armoured skeletons about it. It casts the third tier. Destroy it before it finds a village.', target: { monster: ['elder_lich'], n: 1 }, reward: { coin: 6000, pts: 70, rep: { temple: 10, erantel: 6 } }, sighted: true, days: 10 }) },
  { k: 'soul_eater', rank: 'mithril', w: 1, sighted: true, make: () => ({ kind: 'kill', title: 'A Soul Eater on the plains', desc: 'A Soul Eater has been seen in the Katze fog: a beast of bones that feeds on souls, and whose very presence breaks the courage of soldiers. Few teams would take this. Kill it.', target: { monster: ['soul_eater'], n: 1 }, reward: { coin: 16000, pts: 150, rep: { temple: 12, erantel: 8 } }, sighted: true, days: 12 }) },
  { k: 'crypt', loc: 'crypt', rank: 'platinum', w: 1, make: () => ({ kind: 'clear', title: 'The Sunken Crypt', desc: 'An old crypt at the edge of the Katze Plains spews undead. Something intelligent commands them. Destroy it.', target: { loc: 'crypt' }, reward: { coin: 9000, pts: 90, rep: { temple: 15, erantel: 10 }, items: [['saint_vestments', 1]] }, days: 15 }) },
];

// The structured contracts (sim/contracts.js): hunts at real spots, chains of stages, scaling and fixed levels, wanted
// posters, and the sealed tiers above Adamantite.
BOARD_TEMPLATES.push(...CONTRACT_TEMPLATES);

export const EXAMS = {
  exam_silver: { kind: 'bring', title: 'Promotion exam: Silver', desc: 'Show the guild you can handle real danger: slay an ogre in the Great Forest and bring back its tusk.', target: { item: 'ogre_tusk', n: 1 }, reward: { coin: 200, pts: 0, promote: true , items: [['kite_shield', 1]] }, giver: 'guild' },
  exam_platinum: { kind: 'kill', title: 'Promotion exam: Platinum', desc: 'Slay the troll that lairs in the Old Iron Mine.', target: { monster: ['troll'], n: 1 }, reward: { coin: 1000, pts: 0, promote: true , items: [['boots_striding', 1]] }, giver: 'guild' },
  exam_orichalcum: { kind: 'kill', title: 'Promotion exam: Orichalcum', desc: 'Destroy the Elder Lich of the Sunken Crypt.', target: { monster: ['elder_lich'], n: 1 }, reward: { coin: 3000, pts: 0, promote: true , items: [['quicksilver_ring', 1]] }, giver: 'guild' },
};

// Personal requests from NPCs, offered in dialogue.
export const PERSONAL = {
  carne_wolves: { giver: 'carne_chief', kind: 'kill', title: 'Wolves at the pastures', desc: 'Wolves have been taking our sheep. Please, kill four of them.', target: { monster: ['wolf', 'dire_wolf'], n: 4 }, reward: { coin: 100, rep: { carne: 10 }, aff: 15 }, when: (S) => !S.flags['carne.raided'] || S.flags['carne.rebuilt'] },
  carne_rebuild: { giver: 'carne_chief', kind: 'bring', title: 'Timber for Carne', desc: 'After the attack we must rebuild. Bring us 12 wood.', target: { item: 'wood', n: 12 }, reward: { coin: 120, rep: { carne: 14 }, aff: 20 }, when: (S) => S.flags['carne.raided'] && !S.flags['carne.rebuilt'] },
  enri_herbs: { giver: 'enri', kind: 'bring', title: 'Herbs for Enri', desc: 'Could you bring me five Enfine herbs from the forest edge? The good patches are near the Wise King\'s territory, so I don\'t dare go myself.', target: { item: 'enfine_herb', n: 5 }, reward: { coin: 60, rep: { carne: 5 }, aff: 18, items: [['bread', 3]] } },
  lizzie_herbs: { giver: 'lizzie', kind: 'bring', title: 'Bulk Enfine order', desc: 'Bring me twelve fresh Enfine herbs and I\'ll pay better than the market.', target: { item: 'enfine_herb', n: 12 }, reward: { coin: 420, aff: 10, items: [['potion_minor', 2]] } },
  smith_ore: { giver: 'smith_er', kind: 'bring', title: 'Iron for the forge', desc: 'The mine\'s closed and my ore\'s running low. Bring me eight iron ore.', target: { item: 'iron_ore', n: 8 }, reward: { coin: 200, aff: 15, discount: 0.1 } },
  hollin_letter: { giver: 'hollin_elder', kind: 'deliver', title: 'A letter to Carne', desc: 'Take this letter to the chief of Carne Village. We hear rumours of soldiers burning villages in the east.', target: { npc: 'carne_chief', item: 'letter_carne' }, give: [['letter_carne', 1]], reward: { coin: 40, rep: { hollin: 8, carne: 3 }, aff: 10 }, when: (S) => !S.flags['hollin.burned'] },
  temple_water: { giver: 'priest_er', kind: 'deliver', title: 'Holy water for Carne', desc: 'Carry these vials of holy water to the chief of Carne Village. The dead are restless this year.', target: { npc: 'carne_chief', item: 'holy_water', n: 4 }, give: [['holy_water', 4]], reward: { coin: 80, rep: { temple: 10, carne: 4 }, aff: 12 } },
  inn_debt: { giver: 'innkeeper_copper', kind: 'collect', title: 'Collect a debt', desc: 'A labourer called Ernst Graf owes me 300 copper. He drinks in town every evening. Get my money. How you get it is your business.', target: { npc: 'er_house_9_0', coin: 300 }, reward: { coin: 120, aff: 12, rep: { underworld: 2 } } },
};

let qid = 1;
export function makeQuestFromTemplate(tpl, r, t, extra = {}) {
  const q = tpl.make(r);
  if (!q) return null; // a contract with nowhere on the map to send you (sim/hunting.js pickSite)
  return { id: `q${Date.now() % 100000}_${qid++}`, tpl: tpl.k, rank: tpl.rank, ...(tpl.tier ? { tier: tpl.tier } : {}), giver: 'guild', place: 'erantel', state: 'board', posted: t, deadline: t + (q.days || 6) * DAY, progress: 0, ...q, ...extra };
}

// Regenerate the E-Rantel board each morning: remove expired and NPC-taken quests, add new ones.
export function refreshBoard(S, t, rngSeed) {
  const r = new RNG(rngSeed);
  const day = Math.floor(t / DAY);
  S.board = S.board.filter((q) => q.state === 'board' && q.deadline > t + DAY && !(q.kind === 'clear' && clearPaidFor(S, q.target.loc, t)));
  // other teams take quests
  for (const q of [...S.board]) {
    if (!q.team && r.chance(0.22)) {
      const teams = Object.entries(S.teams).filter(([, tm]) => tm.alive && tm.status === 'town' && !tm.region && rankIndex(tm.rank) >= rankIndex(q.rank));
      if (teams.length) {
        const [tid, tm] = r.pick(teams);
        S.board.splice(S.board.indexOf(q), 1);
        S.takenLog.push({ t, team: tm.name, title: q.title });
        if (S.takenLog.length > 12) S.takenLog.shift();
        tm.status = 'quest'; tm.until = t + r.int(1, 3) * DAY; tm.fame += 5;
        void tid;
      }
    }
  }
  // seven requests, and up to three wanted posters beside them
  const want = 7, posters = 3;
  const count = (p) => S.board.filter((q) => !q.team && !!q.poster === p).length;
  let guard = 0;
  while ((count(false) < want || count(true) < posters) && guard++ < 60) {
    const wantPoster = count(false) >= want;
    const tpl = r.weighted(BOARD_TEMPLATES, (x) => (!!x.poster === wantPoster ? boardWeight(x, S.rank, S) : 0));
    if (!tpl || !!tpl.poster !== wantPoster || !(boardWeight(tpl, S.rank, S) > 0)) continue;
    if (!mayPost(S, tpl, t)) continue;
    const q = makeQuestFromTemplate(tpl, r, t);
    if (!q || S.board.some((o) => o.tpl === tpl.k && o.title === q.title)) continue;
    S.board.push(q);
  }
  // In a co-op world the board is put up by the host's game, at the host's plate; the other members' plates get
  // their own share beside it, so an Iron plate in a world with a Mithril still finds Iron work.
  const others = boardRanks(S).filter((k) => k !== S.rank);
  if (others.length) fillForRanks(S, t, r, others);
  S.boardFor = [S.rank, ...others];
  void day;
}
// May this request go up now? One sighting of a kind at a time (on the board, or out with you), a once-only request
// once, a place to clear only while it is held, a contract only while you have none of it out, a delivery only while
// there is someone to deliver to, and never more than two of a kind (one of a contract) on the board at once.
function mayPost(S, tpl, t) {
  if (tpl.sighted && [...S.board, ...S.quests].some((q) => q.tpl === tpl.k && q.state !== 'done')) return false;
  if (tpl.once && (S.questsDone.includes(tpl.k) || S.board.some((q) => q.tpl === tpl.k) || S.quests.some((q) => q.tpl === tpl.k))) return false;
  if (tpl.k === 'hideout' && S.flags['hideout.massacre']) return false;
  if (tpl.loc && (clearPaidFor(S, tpl.loc, t) || [...S.board, ...S.quests].some((q) => q.kind === 'clear' && q.target.loc === tpl.loc && q.state !== 'done'))) return false;
  if (tpl.contract && S.quests.some((q) => q.tpl === tpl.k && q.state === 'active')) return false;
  if (tpl.npc && S.npcs?.[tpl.npc] && !S.npcs[tpl.npc].alive) return false;
  return S.board.filter((q) => q.tpl === tpl.k).length < (tpl.contract ? 1 : 2);
}

// ------------------------------------------------------------------ a board for every plate in a co-op world
// Each member's game keeps its plate in the world's coopRanks (game/coop.js syncNow), by member, so the host's game
// knows them all: the plates the board is put up for, lowest first.
export function boardRanks(S) {
  const out = new Set();
  for (const k of Object.values(S.coopRanks || {})) if (typeof k === 'string' && rankIndex(k) > 0) out.add(k);
  return [...out].sort((a, b) => rankIndex(a) - rankIndex(b));
}
// The requests on the board that are a plate's own work: at its rank, or one either side of it (what the board
// leans to for that plate, boardWeight).
export function inBand(q, rank) { const d = tierIndex(q.tier || q.rank) - rankIndex(rank); return d >= -1 && d <= 1; }
// (as many as a solo game's board puts up for its plate)
export const RANK_WANT = 7, RANK_POSTERS = 3;
// Put up work for these plates, each until it has RANK_WANT requests and RANK_POSTERS wanted posters in its band.
export function fillForRanks(S, t, r, ranks) {
  for (const rank of ranks) {
    const count = (p) => S.board.filter((q) => !q.team && !!q.poster === p && inBand(q, rank)).length;
    // (only what is in the band: a plate's share is its own work, not more of the others')
    const w = (x) => { const v = boardWeight(x, rank, null); return v > 0 && inBand(x, rank) ? v : 0; };
    let guard = 0;
    while ((count(false) < RANK_WANT || count(true) < RANK_POSTERS) && guard++ < 40) {
      const wantPoster = count(false) >= RANK_WANT;
      const tpl = r.weighted(BOARD_TEMPLATES, (x) => (!!x.poster === wantPoster ? w(x) : 0));
      if (!tpl || !!tpl.poster !== wantPoster || !(w(tpl) > 0)) { if (wantPoster) break; continue; }
      if (!mayPost(S, tpl, t)) continue;
      const q = makeQuestFromTemplate(tpl, r, t);
      if (!q || S.board.some((o) => o.tpl === tpl.k && o.title === q.title)) continue;
      S.board.push(q);
    }
  }
}
// A plate the board was not put up for this morning (a member who joined, or rose a rank, since): its share now,
// not at the next dawn. Run each hour by the game that keeps the world (game/game.js worldHourly).
export function topUpBoard(S, t, seed) {
  const done = new Set(S.boardFor || [S.rank]);
  const fresh = boardRanks(S).filter((k) => !done.has(k));
  if (!fresh.length) return false;
  fillForRanks(S, t, new RNG(seed), fresh);
  S.boardFor = [...done, ...fresh];
  return true;
}

// How likely a request is to be posted: the board leans to work at your rank (the guild posts for every rank, but
// most of all for what its best are there for), and only now and then something more than one rank beyond you.
// Sealed requests (above Adamantite) go up only where the plates who may see them will: none below Orichalcum, now and
// then for an Orichalcum (what Adamantite leads to), and for an Adamantite as their own work once that tier is open
// to them (the next one up as often as a rank above you).
export function boardWeight(tpl, rank, S = null) {
  const ri = Math.max(1, rankIndex(rank));
  if (tpl.tier && SEALED[tpl.tier]) {
    if (ri < rankIndex('orichalcum')) return 0;
    if (rank !== 'adamantite') return tpl.tier === 'calamity' ? tpl.w * 0.1 : 0;
    const open = S ? sealedOpen(S, tpl.tier) : tpl.tier === 'calamity';
    if (open) return tpl.w * 2.5;
    const below = Object.keys(SEALED).find((k) => SEALED[k].i === SEALED[tpl.tier].i - 1);
    return !below || (S && sealedOpen(S, below)) ? tpl.w * 0.5 : 0;
  }
  const d = tierIndex(tpl.rank) - ri; // above you +, below you -
  return tpl.w * (d > 1 ? 0.15 : d === 1 ? 0.5 : d === 0 ? 2.5 : d === -1 ? 1.5 : d === -2 ? 0.6 : d === -3 ? 0.15 : 0.05);
}
// The monsters of the sightings you hold: likelier to be met where they were seen (game/entities.js rollGroup).
export function soughtMonsters(S) {
  return new Set(S.quests.filter((q) => q.state === 'active' && q.sighted && q.kind === 'kill' && (q.progress || 0) < q.target.n).flatMap((q) => q.target.monster));
}

// A place stands empty: cleared, and its people not back yet (they come back `respawn` days after; 0: never), or
// held by you as your lair (rpg/lair.js), which they do not come back to while you hold it.
export function locEmpty(S, lid, t) {
  const L = LOCATIONS[lid], cl = S.cleared?.[lid];
  if (!L || !cl) return false;
  if (S.lair?.id === lid && !S.lair.lost) return true;
  return !L.respawn || t < cl + L.respawn * DAY;
}
// Someone of the story who is not at home any more (dead somewhere else, or joined you): their group is not there
// to be fought (game/entities.js), and does not stand between you and a place cleared.
export function groupGone(S, g) { return g.some(([mid]) => MONSTERS[mid]?.unique && (S.flags[mid + '.dead'] || S.flags[mid + '.joined'])); }
// The groups still holding a place.
export function locGroupsLeft(S, lid) {
  const L = LOCATIONS[lid], killed = S.locKilled?.[lid] || [];
  return L ? L.groups.filter((g, gi) => !killed.includes(gi) && !groupGone(S, g)).length : 0;
}
// A clearing is paid for once. A contract to clear a place you had already cleared (before its people came back) is
// done already: you report it like any other. Once one is paid for, the board offers none for that place until
// they are back and it can be cleared again.
export function clearPaidFor(S, lid, t) { return locEmpty(S, lid, t) && S.clearPaid?.[lid] === S.cleared[lid]; }
export function syncClearQuests(S, t) {
  for (const q of S.quests) if (q.state === 'active' && q.kind === 'clear' && !q.progress && locEmpty(S, q.target.loc, t) && S.clearPaid?.[q.target.loc] !== S.cleared[q.target.loc]) q.progress = 1;
}
// An exam is a proof of strength: the beast it names, killed before you sat it, counts (sim/society.js RANKS; the
// troll of the mine and the crypt's lich do not come back for weeks once beaten).
export function syncExamKills(S) {
  for (const q of S.quests) if (q.state === 'active' && q.pid && EXAMS[q.pid]?.kind === 'kill') q.progress = Math.max(q.progress || 0, Math.min(q.target.n, q.target.monster.reduce((a, m) => a + (S.slain?.[m] || 0), 0)));
}

export function questProgressText(q, ctx) {
  const T = q.target;
  if (q.kind === 'bring') return `${Math.min(ctx.count(T.item), T.n)}/${T.n} ${ITEMS[T.item]?.name}`;
  if (q.kind === 'kill') return `${q.progress}/${T.n} slain (${T.monster.map((m) => MONSTERS[m]?.name).join(', ')})`;
  if (q.kind === 'deliver') return `Deliver to ${ctx.npcName(T.npc)}`;
  if (q.kind === 'clear') {
    if (q.progress) return 'Cleared — report to the guild';
    const all = LOCATIONS[T.loc]?.groups.length, left = ctx.groupsLeft?.(T.loc);
    return `Clear the ${LOCATIONS[T.loc]?.name}${left != null && left < all ? ` (${left} of ${all} groups left)` : ''}`;
  }
  if (q.kind === 'collect') return q.progress ? 'Collected — return to the innkeeper' : `Collect ${T.coin}c from ${ctx.npcName(T.npc)}`;
  if (q.kind === 'sound') return q.progress >= T.n ? `Sounded out — report to ${ctx.npcName(q.giver)}` : `${q.progress}/${T.n} people talked with there`;
  if (q.kind === 'scout') return q.progress >= T.n ? `Seen enough — report to ${ctx.npcName(q.giver)}` : `${q.progress}/${T.n} night hours watching the tomb`;
  if (q.kind === 'abroad') return `Carry ${ITEMS[T.item]?.name || 'it'} abroad`;
  if (q.kind === 'errand') return `Take it to ${T.name}, on ${T.floorName} of the Tomb`; // game/floor.js: handed over in person
  if (q.kind === 'saga') return q.note || ''; // a story of its own (sim/savior.js): game.js keeps the line up to date
  if (q.kind === 'hunt') return contractText(q); // a guild contract (sim/contracts.js)
  return '';
}
export function questReady(q, ctx) {
  const T = q.target;
  if (q.kind === 'bring') return ctx.count(T.item) >= T.n;
  if (q.kind === 'kill') return q.progress >= T.n;
  if (q.kind === 'clear') return q.progress > 0;
  if (q.kind === 'collect') return q.progress > 0;
  if (q.kind === 'sound' || q.kind === 'scout') return q.progress >= T.n;
  if (q.kind === 'hunt') return finished(q); // a felon you never said what to do with is brought in alive (game.js completeQuest)
  return false;
}
export function onKillForQuests(S, mid) {
  for (const q of S.quests) if (q.state === 'active' && q.kind === 'kill' && q.target.monster.includes(mid)) q.progress++;
}
export function rankName(id) { return RANKS.find((r) => r.id === id)?.name || id; }
