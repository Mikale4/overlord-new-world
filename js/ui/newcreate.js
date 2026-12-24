// Making a character under the class tree (docs/CLASS_PLAN.md "How a new character starts", data/overhaul.js): one of
// fifteen peoples, shown as they are and as they may become; no trade (those are taught: sim/mentors.js); the first
// thing the people's own class teaches, chosen from three; and one of the four plain weapons every people teaches its
// own. ui.js renderCreate asks here for these steps while the tree is on. And the two windows of a save changed over to
// the tree (rpg/moveover.js): what has happened, and a new people for someone whose own is no longer offered.
import * as CH from '../rpg/character.js';
import { classNameFor } from '../rpg/tree.js';
import { NEW_RACES } from '../rpg/moveover.js';
import { RACES } from '../data/races.js';
import { TREE, raceBase } from '../data/tree.js';
import { CLASSES } from '../data/classes.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { startingKit, PLAIN_KITS } from '../data/kits.js';
import { raceLight } from '../data/classpics.js';
import { randomLook } from '../data/looks.js';
import { bodyWith, modelForChar } from '../game/entities.js';
import { addFace } from '../render/faces.js';
import { fillPictures } from '../render/thumbs.js';
import { icon, abilityIcon } from './icons.js';
import { fmtCoins } from '../core/math.js';
import { $, esc } from './dom.js';

export const STEPS = ['Identity', 'Race', 'First steps', 'Attributes', 'Appearance', 'Origin'];
const nm = (id, st) => classNameFor(CLASSES[id], { race: st.race, sex: st.sex });
const LOOK = Object.fromEntries(NEW_RACES.map((r, i) => [r, 11 + i * 7])); // (each race's face on its tile: always the same one)

// Someone of this race as they start, for the pictures (dressed in what they start in)
function someone(race, sex, look) { return { id: `mk:${race}:${sex}`, race, sex, look: look || randomLook(race, sex, LOOK[race] || 5), equip: startingKit(race, raceBase(race), race === 'angel' ? 'staff' : 'shortsword').equip, classes: {} }; }

// ------------------------------------------------------------------------------------------------ choosing a race
export function raceTiles(race, sex) {
  return `<div class="ctiles rtiles">${NEW_RACES.map((r) => `<div class="ctile ok racial rtile ${r === race ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${r === race}" data-race="${r}" style="--ct:${raceLight(r)}">
    <span class="ct-pic body"><canvas data-kin="${r}"></canvas></span><span class="ct-foot"><b>${esc(RACES[r].name)}</b><small>${esc(RACES[r].cat)}</small></span></div>`).join('')}</div>`;
}
// The three ways a race's line can go: each with its awakening, in the body it gives
export function pathsHTML(st) {
  const L = TREE.race[raceBase(st.race)];
  return `<h4 class="ct-h">What ${RACES[st.race].name === 'Human' ? 'a human' : 'your race'} can become <small>one mentor teaches each way; choose in play</small></h4>
    <div class="paths" style="--ct:${raceLight(st.race)}">${L.adv.map(([a, w]) => `<div class="path">${[a, w].map((id) => `<div class="ctile ok racial st-${CLASSES[id].tree.step}" role="button" tabindex="0" data-path="${id}">
      <span class="ct-pic body"><canvas data-as="${id}"></canvas></span><span class="ct-foot"><b>${esc(nm(id, st))}</b><small>${CLASSES[id].tree.step === 'wake' ? 'true awakening' : 'advancement'}</small></span></div>`).join('<i class="path-to" aria-hidden="true"></i>')}</div>`).join('')}</div>`;
}
export function raceFaces(ui, root, st) {
  root.querySelectorAll('[data-kin]').forEach((cv) => { const r = cv.dataset.kin; if (!addFace(cv, () => modelForChar(someone(r, st.sex)), r, { big: true, body: true, still: `kin:${r}:${st.sex}` })) cv.remove(); });
  root.querySelectorAll('[data-as]').forEach((cv) => { const id = cv.dataset.as; if (!addFace(cv, () => modelForChar(bodyWith(someone(st.race, st.sex), id)), id, { big: true, body: true, still: `as:${id}:${st.sex}` })) cv.remove(); });
  const on = (sel, f) => root.querySelectorAll(sel).forEach((n) => { n.onclick = () => f(n.dataset); n.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(n.dataset); } }; });
  on('[data-path]', (d) => ui.classLevelsPop(d.path, { race: st.race, sex: st.sex, classes: {}, learned: [], traits: [], isPlayer: true }));
  return on;
}

// ------------------------------------------------------------------------------- the first skill, the first weapon
const firstSlot = (race) => { const id = raceBase(race); return { cls: id, slot: CLASSES[id].grants[1][0] }; };
const optionsOf = (st) => { const { cls, slot } = firstSlot(st.race); return CH.slotOptions({ race: st.race, sex: st.sex, isPlayer: true, classes: {} }, cls, slot); };
export const picksOf = (st) => ({ [firstSlot(st.race).slot]: st.first });
export const ready = (st) => optionsOf(st).includes(st.first);
export function firstHTML(st) {
  const base = raceBase(st.race), jobs = Object.keys(TREE.job);
  return `<p class="muted">Nobody begins with a job class. Mentors teach them, all over the world: ask around for who could teach you. What you do have is your race's own class (<b>${esc(nm(base, st))}</b>): you begin with it and need no mentor for it.</p>
    <h4 class="ct-h">Your first racial skill <small>choose one of three</small></h4>
    <div class="roll-cards first3">${optionsOf(st).map((x) => { const A = ABILITIES[x]; return `<button type="button" class="roll-card ${st.first === x ? 'hit' : ''}" data-first="${x}" aria-pressed="${st.first === x}"><b>${icon(abilityIcon(A))}${esc(A.name)}</b><small>${esc(A.kind === 'passive' ? 'passive' : 'skill')}${A.mp ? ` · ${A.mp} MP` : ''}${A.sp ? ` · ${A.sp} SP` : ''}</small><p>${esc(A.desc)}</p></button>`; }).join('')}</div>
    <p class="muted">Every second level of a class teaches something, and every time you choose it from three.</p>
    <h4 class="ct-h">What you carry <small>every race can use these four</small></h4>
    <div class="ctiles arms">${Object.keys(PLAIN_KITS).map((a) => { const w = ITEMS[startingKit(st.race, base, a).equip.main]; return `<div class="ctile ok ${st.arm === a ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${st.arm === a}" data-arm="${a}"><i class="ct-pic" data-pic="class:arm_${a}"></i><span class="ct-foot"><b>${esc(w.name)}</b><small>${w.dmg[0]}–${w.dmg[1]}${w.matk ? ` · Spell power +${w.matk}` : ''}</small></span></div>`; }).join('')}</div>
    <details class="jobs16"><summary>The ${jobs.length} job classes there are mentors for</summary><p class="muted">Tap one to see what it teaches. Each has three advancements and three true awakenings beyond it, and any race can learn any of them.</p>
      <div class="ctiles">${jobs.map((id) => `<div class="ctile ok" role="button" tabindex="0" data-job="${id}"><i class="ct-pic" data-pic="class:${id}"></i><span class="ct-foot"><b>${esc(nm(id, st))}</b></span></div>`).join('')}</div></details>`;
}
export function bindFirst(ui, root, st, re) {
  const on = (sel, f) => root.querySelectorAll(sel).forEach((n) => { n.onclick = () => f(n.dataset); n.onkeydown = (e) => { if (!n.matches('button') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); f(n.dataset); } }; });
  on('[data-first]', (d) => { st.first = d.first; re(); });
  on('[data-arm]', (d) => { st.arm = d.arm; re(); });
  on('[data-job]', (d) => ui.classLevelsPop(d.job, { race: st.race, sex: st.sex, classes: {}, learned: [], traits: [], isPlayer: true }));
  const t = $('.jobs16', root);
  if (t) { t.open = !!st.jobsOpen; if (t.open) fillPictures(t); t.addEventListener('toggle', () => { st.jobsOpen = t.open; if (t.open) fillPictures(t); }); }
  fillPictures($('.arms', root));
}

// ----------------------------------------------------------------------------- a save changed over (rpg/moveover.js)
export function installMoved(UI) {
  // moved: rpg/moveover.js moveSave's answer (null: only the race is still to choose)
  UI.prototype.openMoved = function openMoved(moved) {
    const S = this.g.S, P = S.player, lvl = moved?.player || S.before?.lvl || 1;
    if (!moved) return this.openRaceAsk();
    const ps = moved.people;
    const m = this.open('wide moved', `<h2>Classes are learned from mentors now</h2>
      <p>Mentors teach the job classes now, all over the world, and everybody begins with none. So <b>${esc(P.name)}</b>, who was level ${lvl}, begins again at <b>level 1</b>.</p>
      <ul><li>Your gear, money, guild, land, crafts and good or bad name are all still yours. What you are not yet strong enough to wear is in your pack.</li>
      <li>Your levels come back the way they always did. Nothing you own goes away while you wait for them.</li>
      ${ps.length ? `<li>${ps.length > 1 ? 'Those with you keep their levels' : 'Who is with you keeps their level'}, in the new classes: ${ps.slice(0, 14).map(([n, l]) => `${esc(n)} <small>${l}</small>`).join(', ')}${ps.length > 14 ? ` and ${ps.length - 14} more` : ''}. You can choose any of their classes again, once, from their character sheet.</li>` : ''}
      ${moved.coin ? `<li>Skills are always chosen now, never rolled, so the Magicians' Guild has bought back your Dice of Renewal and Seals of Choice for ${fmtCoins(moved.coin)}.</li>` : ''}
      <li>To find a teacher, ask people. Whoever you hear of is marked on your map, and listed under Mentors in the menu.</li></ul>
      <div class="row"><button class="btn primary" data-close>${S.raceAsk ? 'Choose who you are now' : 'Begin again'}</button></div>`, { onClose: () => { if (this.g.S !== S) return; if (S.raceAsk) this.openRaceAsk(); else this.askFirst(); } });
    if (this.g.mode === 'explore') this.g.mode = 'menu';
    return m;
  };
  // The first thing their race's class teaches is theirs to choose, as for anyone who begins today
  UI.prototype.askFirst = function askFirst() { const c = this.g.S?.player; if (c && CH.unchosenSlots(c).length) this.chooseDiceSlots(c, () => {}); };
  // The old race is gone from the choices: one of the fifteen instead. It cannot be left without choosing.
  UI.prototype.openRaceAsk = function openRaceAsk() {
    const g = this.g, S = g.S, st = this.askRace ||= { race: 'human' };
    if (!S?.raceAsk) return null;
    st.sex = S.player.sex;
    const r = RACES[st.race];
    const m = this.open('wide raceask', `<h2>Who are you now? <small>${esc(RACES[S.raceAsk]?.name || 'Your race')} can no longer be chosen</small></h2>
      <p class="muted">There are fifteen races to play now, each with racial classes of its own. Choose one. Your name, your looks as far as they fit, and everything you own stay.</p>
      ${raceTiles(st.race, st.sex)}
      <div class="info"><h3>${esc(r.name)} <small>${esc(r.cat)}</small></h3><p>${esc(r.desc)}</p><ul>${(r.traits || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${pathsHTML(st)}</div>
      <div class="row"><button class="btn primary" data-be>Be ${/^[aeiou]/i.test(r.name) ? 'an' : 'a'} ${esc(r.name)}</button></div>`,
    { onClose: () => { if (g.S === S && S.raceAsk) queueMicrotask(() => { if (g.S === S && !this.modal) this.openRaceAsk(); }); } });
    const on = raceFaces(this, m, st);
    on('[data-race]', (d) => { st.race = d.race; this.openRaceAsk(); });
    $('[data-be]', m).onclick = () => { if (!g.chooseNewRace(st.race)) return; this.askRace = null; this.close(); this.askFirst(); };
    if (g.mode === 'explore') g.mode = 'menu';
    return m;
  };
}
