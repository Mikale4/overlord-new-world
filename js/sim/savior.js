// World Savior's bone-chained coffer on the Katze Plains. The story names World Savior as one of the Twenty and says
// little more; everything here is this game's own: the coffer, its three chains and what holds them, the warden
// under it, and the pages of the club's last bearer. It is there so that nobody who could not swing the club can
// take it: every one of them, the chain-holders, their escorts and the warden, is level 90 (the owner's rule).
//
//   1. Touch the coffer (game.js openChest): you see the chains, and the quest begins (flag savior.found). The three
//      chain sites appear on the Plains (sim/quests.js LOCATIONS savior_west / _south / _east, flagNeed).
//   2. Beat both groups at a site and its chain breaks (flag savior.<site>), and its holder's page is yours.
//   3. All three broken (savior.chains): the Chain-Warden rises at the coffer (LOCATIONS savior_warden).
//   4. Beat it (savior.free): the coffer's seal is gone (data/treasure.js katze_coffer). Open the lock and the
//      club is yours (savior.taken), and the quest is done.
// The sites hold their ground until you challenge them (hostile: false), and none comes back once beaten.

export const COFFER = { x: 860, z: 960 };
// Each chain's far end: where its holder stands (x, z), the way in from the coffer's side (gate), and its page.
export const SITES = {
  savior_west: { key: 'west', name: 'the Drowned Muster', holder: 'the Hollow Marshal', x: 805, z: 955, gate: { x: 818, z: 957 }, page: 0, dir: 'west' },
  savior_south: { key: 'south', name: 'the Bone Wallow', holder: 'the Elder Soul Eater', x: 845, z: 1002, gate: { x: 849, z: 990 }, page: 1, dir: 'south' },
  savior_east: { key: 'east', name: 'the Tally Stones', holder: 'the Tallykeeper', x: 910, z: 975, gate: { x: 898, z: 971 }, page: 2, dir: 'east' },
};
export const CHAINS = Object.keys(SITES);
// The warden rises just north of the coffer, between it and you as you come from the crypt trail.
export const WARDEN = { x: 860, z: 953 };
export const flagOf = (lid) => `savior.${SITES[lid].key}`;

export const TITLE = 'The Bone-Chained Coffer';
export const INTRO = 'An iron-bound coffer, half sunk in the mud. Three chains of bone run out of it into the fog: one west, one south, '
  + 'one east. The bones are warm, and pull tight when you touch the lid, as if something at each far end has felt you.\n\n'
  + 'Through a split in the lid you can see what it holds: a plain wooden club, no better than a chair leg, humming faintly.\n\n'
  + 'Scratched into the iron, in a hand that was shaking: ONE SHORT.\n\n'
  + 'Whatever holds the far ends of those chains will have to let go before this lid lifts. Out here, at the heart of the '
  + 'Katze Plains, it will not be anything small.';
// The last bearer's pages, one on each holder and the last where the warden falls.
export const PAGES = [
  'First day in the fog. I found it in the mud where the mist is thickest: a club no better than a chair leg. It hums '
    + 'when it lands. Forty blows today, and every one harder than the one before. An empty knight drills the dead out '
    + 'here as if a war were coming. It has started to watch me.',
  'A hundred and ninety. The fog sends bigger things every night. The three-headed one took my horse, and the two men '
    + 'I paid to watch my back. I should leave the Plains. I cannot. It wants to be swung, and I want to swing it.',
  'Two hundred and forty-nine. The lich that counts has counted me. They are not trying to kill me any more, they are '
    + 'trying to stop the club. One more blow and I think it could break the sky. They have chains. I have one swing '
    + 'left in my arms.',
  'Most of this page is blood. "...could not lift it. They chained it shut and left me to watch it. If you are reading '
    + 'this, you did what I could not. It forgets everything when it changes hands, they say: it will be a chair leg '
    + 'again for you. Do not stop counting."',
];
export const PAGE_FROM = ['under the Hollow Marshal\'s breastplate', 'caught in the Elder Soul Eater\'s ribs', 'pinned under the Tallykeeper\'s ledger', 'where the Chain-Warden fell'];

// none → chains (found) → warden (all three broken) → free (warden beaten) → taken (the club is out of the coffer)
export function stage(S) {
  const f = S.flags || {};
  if (f['savior.taken']) return 'taken';
  if (f['savior.free']) return 'free';
  if (f['savior.chains']) return 'warden';
  if (f['savior.found']) return 'chains';
  return 'none';
}
export const broken = (S) => CHAINS.filter((lid) => S.flags?.[flagOf(lid)]);
// The pages you hold, in the order they were written.
export const pagesFound = (S) => PAGES.map((t, i) => ((i < 3 ? S.flags?.[flagOf(CHAINS.find((l) => SITES[l].page === i))] : S.flags?.['savior.free']) ? i : -1)).filter((i) => i >= 0);

export function questDesc(S) {
  const st = stage(S), got = pagesFound(S);
  let d = 'Three chains of bone hold a coffer shut at the heart of the Katze Plains, with a plain club inside that hums. Whatever holds the far ends of the chains must be beaten before the lid will lift.';
  if (st === 'warden') d += ' All three chains are broken. Something has risen at the coffer to keep it.';
  if (st === 'free') d += ' The coffer\'s warden is dead and the chains are gone. Only its lock is left.';
  for (const i of got) d += `\n\nThe last bearer's page ${i + 1}, found ${PAGE_FROM[i]}: "${PAGES[i]}"`;
  return d;
}
export function progressText(S) {
  const st = stage(S);
  if (st === 'chains') { const n = broken(S).length; return `${n}/3 chains broken (${CHAINS.filter((l) => !S.flags?.[flagOf(l)]).map((l) => SITES[l].holder).join(', ')} still holding)`; }
  if (st === 'warden') return 'Beat the Chain-Warden at the coffer';
  if (st === 'free') return 'Open the coffer';
  return 'Done';
}
// Where the quest sends you next: the chain sites still holding (nearest first), the warden, or the coffer.
export function targets(S, px = COFFER.x, pz = COFFER.z) {
  const st = stage(S);
  if (st === 'chains') return CHAINS.filter((l) => !S.flags?.[flagOf(l)]).map((l) => ({ x: SITES[l].x, z: SITES[l].z, what: `Break the ${SITES[l].dir} chain: ${SITES[l].holder}, at ${SITES[l].name} on the Katze Plains` }))
    .sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
  if (st === 'warden') return [{ x: WARDEN.x, z: WARDEN.z, what: 'Beat the Chain-Warden at the bone-chained coffer' }];
  if (st === 'free') return [{ x: COFFER.x, z: COFFER.z, what: 'Open the bone-chained coffer' }];
  return [];
}
export function makeQuest(S) {
  return { id: 'savior', kind: 'saga', saga: 'savior', title: TITLE, giver: 'none', giverName: 'Found on the Katze Plains', desc: questDesc(S), target: {}, progress: 0, state: 'active', reward: {} };
}
// A site of the coffer's beaten (game.js locationCleared): the flags to set and what to tell you, in order.
export function onCleared(S, lid) {
  if (lid === 'savior_warden') return { flags: ['savior.free'], lines: [`The Chain-Warden comes apart in a heap of bone and iron, and the last of the chains falls slack from the coffer. A page lies where it fell. "${PAGES[3]}"`, 'Nothing holds the coffer now but its lock.'] };
  const s = SITES[lid];
  if (!s) return null;
  const flags = [flagOf(lid)];
  const lines = [`With ${s.holder} beaten, the ${s.dir} chain shatters, and the bone splinters run back through the fog toward the coffer. You find a page ${PAGE_FROM[s.page]}: "${PAGES[s.page]}"`];
  const left = CHAINS.filter((l) => l !== lid && !S.flags?.[flagOf(l)]);
  if (!left.length) { flags.push('savior.chains'); lines.push('That was the last of the three chains. Out at the coffer the ground heaves: something that was buried under it is getting up.'); }
  else lines.push(`${left.length === 1 ? 'One chain still holds' : 'Two chains still hold'}: ${left.map((l) => `${SITES[l].holder} to the ${SITES[l].dir}`).join(' and ')}.`);
  return { flags, lines };
}
