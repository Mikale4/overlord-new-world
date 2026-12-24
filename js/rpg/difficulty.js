// World difficulty: Easy, Normal, Hard or Insane, chosen when a world is made (alone, or online: then the whole world
// has it, and joiners play the host's). Normal is the game as it always was, and every world made before there was a
// choice is Normal (a save with no S.difficulty). What each level changes is here, in one place; the hooks that read it:
//   foes' health and harm      Game.startBattle (toughen), Game.threat (toughened), combat.js damage (u.foeK),
//                              battleai.js plainHit/expectedHit and threat.js evOf (so Auto and the danger rating know)
//   Easy's plainer foes        battleai.js smart/threat (u.easyAI): no look at their next turns, no ganging up
//   group sizes                entities.js rollGroup (wild groups), the quest sites' groups, travel.js ambushParty
//   being noticed              entities.js noticeRate
//   road ambushes              travel.js journeyQuote, careers.js crossRoll
//   rewards                    Game.endBattle (XP, coin), data/monsters.js rollLoot (rare drops)
//   prices                     Game.buyPrice, Game.sellPrice
//   wounds                     Game.daily, Game.fullRest, Game.wake, the robbed path in Game.defeat
//   losing                     Game.defeat (Easy: left for dead; Insane: one life), game/coopdeath.js (online)
// Fights for sport are never touched (friendly): the arena, the Ranked Ladder, tournaments, spars and practice bouts,
// Zenberu's challenge, fights between players, and what your character does while you are away online.

import { PREVIEW } from '../data/overhaul.js';

export const LEVELS = ['easy', 'normal', 'hard', 'insane'];

export const DIFFICULTY = {
  easy: {
    id: 'easy', name: 'Easy', blurb: 'Softer foes, kinder shops, quick to heal; beaten by monsters, you wake in town', foeHp: 0.75, foeDmg: 0.75, pack: -1, easyAI: true, notice: 0.7, ambush: 0.6,
    xp: 1, coin: 1, rare: 1, buy: 0.9, sell: 1.1, heal: 'any', lose: 'left', robbedHurt: false, fee: 0, pouch: false,
    lines: ['Foes have 75% of their health and deal 75% of their harm, and fight plainly',
      'One fewer in each group (never fewer than one)', 'Monsters take longer to notice you; fewer road ambushes',
      'Shops sell 10% cheaper and buy from you 10% higher', 'No wound from being robbed; any rest heals a wound',
      'Beaten by monsters, you are left for dead and wake in the nearest town, wounded and robbed of some coin',
      'Online: the temple asks nothing, and you drop no coin when monsters bring you down'],
  },
  normal: {
    id: 'normal', name: 'Normal', blurb: 'The game as it was made', foeHp: 1, foeDmg: 1, pack: 0, notice: 1, ambush: 1,
    xp: 1, coin: 1, rare: 1, buy: 1, sell: 1, heal: 'rest', lose: 'dead', robbedHurt: true, fee: 1, pouch: true,
    lines: ['The game as it was made: foes as they are, prices as they are',
      'A wound mends with eight hours\' sleep, or by the next day', 'Beaten by monsters, it is over: load a save'],
  },
  hard: {
    id: 'hard', name: 'Hard', blurb: 'Tougher foes and bigger groups, wounds that need a bed; 20% more XP and coin', foeHp: 1.25, foeDmg: 1.15, pack: 1, notice: 1.25, ambush: 1.4,
    xp: 1.2, coin: 1.2, rare: 1, buy: 1.1, sell: 1, heal: 'bed', lose: 'dead', robbedHurt: true, fee: 2, pouch: true,
    lines: ['Foes have 125% of their health and deal 115% of their harm',
      'One more in groups of two or more', 'Monsters notice you 25% sooner; more road ambushes',
      '20% more XP and coin from fights', 'Shops sell 10% dearer',
      'Only a night in a real bed mends a wound (not the ground, not a bedroll)',
      'Online: the temple asks twice its fee'],
  },
  insane: {
    id: 'insane', name: 'Insane', blurb: 'Far tougher foes and many more of them, dear shops; 40% more XP and coin, better drops; one life', foeHp: 1.5, foeDmg: 1.35, pack: 2, notice: 1.5, ambush: 1.8,
    xp: 1.4, coin: 1.4, rare: 1.5, buy: 1.25, sell: 0.75, heal: 'bed2', lose: 'oneLife', robbedHurt: true, fee: 2, pouch: true,
    lines: ['Foes have 150% of their health and deal 135% of their harm',
      'One more in every group, sometimes two', 'Monsters notice you 50% sooner; many more road ambushes',
      '40% more XP and coin from fights, and rare drops half again as likely',
      'Shops sell 25% dearer and buy from you for 25% less', 'A wound takes two nights in a real bed to mend',
      'ONE LIFE: beaten by monsters, the life is over. Its saves can no longer be loaded (only the latest save of a life ever can), and the character is kept as a record',
      'Online: as Hard (there is no one life in a shared world)'],
  },
};

export const diffId = (S) => (S && DIFFICULTY[S.difficulty] ? S.difficulty : 'normal');
export const diffOf = (S) => DIFFICULTY[diffId(S)];
export const diffName = (S) => diffOf(S).name;
// One life is a solo world's: online, Insane loses as Hard does (game/coopdeath.js).
export const oneLife = (S) => diffId(S) === 'insane' && !S?.coop;

// A fight for sport, or between players: difficulty never touches it.
export function friendly(meta = {}) {
  return !!(meta.arena || meta.spar || meta.unhurt || meta.coopPvp || meta.coopAway || meta.spectate || meta.sport);
}

// Foes made tougher (or softer) by the world's difficulty, in place. Only the enemy side, once each (u.foeTough), and
// their level stays as it is. A unit's wound is kept: its health is scaled as a share of the whole.
export function toughen(units, S) {
  const D = diffOf(S);
  if (D.id === 'normal') return units;
  for (const u of units || []) {
    if (!u || u.foeTough || (u.side && u.side !== 'enemy')) continue;
    u.foeTough = true;
    if (D.foeHp !== 1) {
      u.maxHp = Math.max(1, Math.round(u.maxHp * D.foeHp));
      u.hp = Math.max(1, Math.min(u.maxHp, Math.round(u.hp * D.foeHp)));
      u.foeHpK = D.foeHp;
    }
    if (D.foeDmg !== 1) u.foeK = D.foeDmg;
    if (D.easyAI) u.easyAI = true;
  }
  return units;
}
// The same, as copies (the danger rating's look at a fight: nothing of the caller's units is changed).
export function toughened(units, S) {
  if (diffId(S) === 'normal') return units;
  return toughen((units || []).map((u) => (u && !u.foeTough && (!u.side || u.side === 'enemy') ? { ...u } : u)), S);
}
// What a unit's health was before difficulty (a foe's wound, written back to the world: entities' hpLeft).
export const baseHp = (u) => (u.foeHpK ? u.hp / u.foeHpK : u.hp);

// A group of monsters as the world's difficulty would have it: members [[mid, lvl], ...]. Easy takes one away
// (never the last); Hard adds one to a group of two or more; Insane adds one to any group, and sometimes two. Only the
// ordinary ones are taken or copied: someone of the story (unique) or a boss is never doubled, nor left out.
export function packSize(S, members, rng, isPlain) {
  const D = diffOf(S);
  if (!D.pack || !members?.length) return members;
  const rand = () => (rng?.float ? rng.float() : rng?.next ? rng.next() : Math.random());
  const plain = members.map((m, i) => [m, i]).filter(([m]) => isPlain(m[0]));
  if (!plain.length) return members;
  const out = members.slice();
  if (D.pack < 0) {
    if (out.length <= 1) return out;
    const [, i] = plain[Math.floor(rand() * plain.length)];
    out.splice(i, 1);
    return out;
  }
  if (D.pack === 1 && out.length < 2) return out;
  const n = D.pack >= 2 ? 1 + (rand() < 0.35 ? 1 : 0) : 1;
  for (let k = 0; k < n; k++) { const [m] = plain[Math.floor(rand() * plain.length)]; out.push([...m]); }
  return out;
}

export const noticeK = (S) => diffOf(S).notice;
export const ambushK = (S) => diffOf(S).ambush;
export const xpK = (S) => diffOf(S).xp;
export const coinK = (S) => diffOf(S).coin;
export const rareK = (S) => diffOf(S).rare;
export const buyK = (S) => diffOf(S).buy;
export const sellK = (S) => diffOf(S).sell;

// Wounds. 'any': any rest mends one, and the turn of the day; 'rest': eight hours' sleep, or the turn of the day (as
// it always was); 'bed': only a night in a real bed; 'bed2': two nights in a real bed.
export const healsDaily = (S) => ['any', 'rest'].includes(diffOf(S).heal);
// A rest of `hours`, asleep or not, in a real bed or not: does it mend character c's wound? (c.bedNights counts the
// nights towards 'bed2'.)
export function restMends(S, c, hours, sleeping, bed) {
  const h = diffOf(S).heal;
  if (h === 'any') return hours >= 1;
  if (h === 'rest') return sleeping && hours >= 8;
  if (!sleeping || !bed || hours < 6) return false;
  if (h === 'bed') return true;
  c.bedNights = (c.bedNights || 0) + 1;
  if (c.bedNights >= 2) { c.bedNights = 0; return true; }
  return false;
}
// What mending a wound takes, in words (the character sheet, the rest screen).
export function healText(S) {
  return { any: 'Any rest mends a wound.', rest: 'Eight hours\' sleep mends a wound, or it is gone by the next day.', bed: 'Only a night in a real bed mends a wound.', bed2: 'A wound takes two nights in a real bed to mend.' }[diffOf(S).heal];
}

// ------------------------------------------------------------------ one life (Insane, alone)
// Every save of an Insane world carries the life it belongs to (S.life: made once, with the world) and how many times
// it has been saved (S.saveN). Only the latest save of a life can be loaded, and none once it has ended (S.ended). The
// saves' summaries say it (they go to an account with the saves), and this device keeps its own list as well, so a
// slot deleted or an old save brought back from a file is still known for what it is.
export const LIVES_KEY = PREVIEW ? 'overlord_nw_preview_lives' : 'overlord_nw_lives';
export function newLife() { return 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
export function lifeMeta(S) {
  if (!S?.life) return {};
  return { life: S.life, lifeN: S.saveN || 0, ...(S.ended ? { ended: { day: S.ended.day, how: S.ended.how } } : {}) };
}
// Why a save of a life cannot be loaded (null: it can). meta: its summary; others: every other slot's summary; lives:
// this device's list.
export function lifeBlock(meta, others = [], lives = {}) {
  if (!meta?.life) return null;
  if (meta.ended) return 'This life has ended. On Insane there is only one: what is left of it is its record.';
  const L = lives[meta.life];
  if (L?.ended) return 'This life has ended. On Insane there is only one, and this is an older save of it.';
  const newer = Math.max(L?.n || 0, ...others.filter((m) => m?.life === meta.life).map((m) => (m.ended ? Infinity : m.lifeN || 0)));
  if (newer === Infinity) return 'This life has ended. On Insane there is only one, and this is an older save of it.';
  if (newer > (meta.lifeN || 0)) return 'On Insane there is no going back: only the latest save of a life can be loaded.';
  return null;
}

// The choice, as the screens that make a world show it (ui.js creation, coopui.js a world founded by a character you
// have): four buttons and what the chosen one changes. esc: the screen's own escaping.
export function pickerHTML(cur, online, esc) {
  const D = DIFFICULTY[cur] || DIFFICULTY.normal;
  return `<h3 class="sub">World difficulty</h3><div class="col">${LEVELS.map((id) => `<button class="pick wide ${D.id === id ? 'on' : ''}" data-diff="${id}"><b>${esc(DIFFICULTY[id].name)}</b><small>${esc(DIFFICULTY[id].blurb)}</small></button>`).join('')}</div>
    <ul class="difflines">${D.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    <p class="muted">${online ? 'Everyone who comes into this world plays it at this difficulty. The players online can vote to change it later, but never to Insane.' : 'You can change it later from the System menu, but Insane can only be chosen now, at the start.'}${online && D.id === 'insane' ? ' Online there is no one life: Insane loses as Hard does.' : ''}</p>`;
}

// A world's difficulty as its shared part carries it (game/coopsync.js whole(): each value as it is), for a character
// made in a world someone else founded.
export function sharedDiff(share) {
  const d = share?.set?.difficulty;
  return typeof d === 'string' && DIFFICULTY[d] ? d : 'normal';
}
