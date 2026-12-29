// Making a character under the class tree (docs/CLASS_PLAN.md "How a new character starts", data/overhaul.js): any
// race there is, shown as they are and as they may become; one of the sixteen base jobs to begin with, or none yet (the
// rest are taught: sim/mentors.js); the first thing the class teaches, chosen from three; and a weapon of any kind it
// can use (data/kits.js startingArms). ui.js renderCreate asks here for these steps while the tree is on. And the two windows of a save changed over to
// the tree (rpg/moveover.js): what has happened, and another race for someone whose own is not there to choose.
import * as CH from '../rpg/character.js';
import { classNameFor, classDescFor } from '../rpg/tree.js';
import { NEW_RACES, TREE_RACES, raceClass } from '../rpg/moveover.js';
import { RACES } from '../data/races.js';
import { TREE, raceBase, raceTree } from '../data/tree.js';
import { CLASSES } from '../data/classes.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS, WEAPONS } from '../data/items.js';
import { startingKit, startingArms, armKind, guestKit, guestArms } from '../data/kits.js';
import { followsOf } from '../data/follows.js';
import { PLAYABLE, asGuest, startAttrs } from '../sim/asguest.js';
import { raceLight } from '../data/classpics.js';
import { randomLook } from '../data/looks.js';
import { bodyWith, modelForChar } from '../game/entities.js';
import { addFace } from '../render/faces.js';
import { fillPictures } from '../render/thumbs.js';
import { icon, abilityIcon } from './icons.js';
import { abBody, abMeta, raceTag, holdOf } from './abtext.js';
import { fmtCoins } from '../core/math.js';
import { $, esc } from './dom.js';

export const STEPS = ['Identity', 'Race', 'Class', 'Attributes', 'Appearance', 'Origin'];
const nm = (id, st) => classNameFor(CLASSES[id], { race: st.race, sex: st.sex, guest: st.as });
const kindName = (k) => (k === 'brew' ? 'Brews' : k === 'instrument' ? 'Instruments' : k === 'fans' ? 'War Fans' : WEAPONS[k]?.name || k);
const LOOK = Object.fromEntries([...TREE_RACES, ...NEW_RACES.filter((r) => !TREE_RACES.includes(r))].map((r, i) => [r, 11 + i * 7])); // (each race's face on its tile: always the same one)

// Someone of this race as they start, for the pictures (dressed in what they start in)
export function someone(race, sex, look) { return { id: `mk:${race}:${sex}`, race, sex, look: look || randomLook(race, sex, LOOK[race] || 5), equip: startingKit(race, raceClass(race) || 'jb_warrior', race === 'angel' ? 'staff' : 'shortsword').equip, classes: {} }; }

// ------------------------------------------------------------------------------------------------ choosing a race
export function raceTiles(race, sex) {
  return `<div class="ctiles rtiles">${NEW_RACES.map((r) => `<div class="ctile ok racial rtile ${r === race ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${r === race}" data-race="${r}" style="--ct:${raceLight(r)}">
    <span class="ct-pic body"><canvas data-kin="${r}"></canvas></span><span class="ct-foot"><b>${esc(RACES[r].name)}</b><small>${esc(RACES[r].cat)}</small></span></div>`).join('')}</div>`;
}
// The three ways a race's line can go: each with its awakening, in the body it gives. A race outside the tree (an orc, a
// naga, a demon...) has one short way of its own instead, each step of it dressed for how far along it is; a lizardman and a
// magical beast one longer way. A Half-Elf has none.
const steps = (race) => { const L = raceTree(raceBase(race)); return L ? L.adv : [RACES[race].racial || []].filter((l) => l.length); };
const stepName = (id) => ({ adv: 'advancement', wake: 'true awakening' }[CLASSES[id].tree?.step] || (() => { const lv = (CLASSES[id].req || []).find((r) => r.level)?.level; return lv ? `from level ${lv}` : 'from the start'; })());
export function pathsHTML(st) {
  const L = steps(st.race), short = !TREE.race[raceBase(st.race)];
  if (!L.length) return `<h4 class="ct-h">No racial class <small>every level goes into the classes you learn</small></h4>`;
  return `<h4 class="ct-h">What ${RACES[st.race].name === 'Human' ? 'a human' : 'your race'} can become <small>${short ? 'it is in the blood: no mentor needed' : 'one mentor teaches each way; choose in play'}</small></h4>
    <div class="paths" style="--ct:${raceLight(st.race)}">${L.map((l) => `<div class="path${l.length > 2 ? ' three' : ''}">${l.map((id) => `<div class="ctile ok racial st-${CLASSES[id].tree?.step || 'adv'}" role="button" tabindex="0" data-path="${id}">
      <span class="ct-pic body"><canvas data-as="${id}"></canvas></span><span class="ct-foot"><b>${esc(nm(id, st))}</b><small>${stepName(id)}</small></span></div>`).join('<i class="path-to" aria-hidden="true"></i>')}</div>`).join('')}</div>${short ? sidesHTML(st) : ''}`;
}
// What a short line opens to besides, for one who takes the right job class with it (an Orc Raider: an orc who hunts)
function sidesHTML(st) {
  const line = raceTree(raceBase(st.race)) ? [] : RACES[st.race].racial || [], ids = Object.keys(CLASSES).filter((k) => CLASSES[k].racial && !line.includes(k) && (CLASSES[k].req || []).some((r) => line.includes(r.cls)));
  return ids.length ? `<p class="sides"><b>With the right job class, also:</b> ${ids.map((k) => `<button type="button" class="chip" data-path="${k}">${esc(nm(k, st))}</button>`).join(' ')}</p>` : '';
}
export function raceFaces(ui, root, st) {
  root.querySelectorAll('[data-kin]').forEach((cv) => { const r = cv.dataset.kin; if (!addFace(cv, () => modelForChar(someone(r, st.sex)), r, { big: true, body: true, still: `kin:${r}:${st.sex}` })) cv.remove(); });
  root.querySelectorAll('[data-as]').forEach((cv) => { const id = cv.dataset.as; if (!addFace(cv, () => modelForChar(bodyWith(someone(st.race, st.sex), id)), id, { big: true, body: true, still: `as:${id}:${st.sex}` })) cv.remove(); });
  const on = (sel, f) => root.querySelectorAll(sel).forEach((n) => { n.onclick = () => f(n.dataset); n.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(n.dataset); } }; });
  on('[data-path]', (d) => ui.classLevelsPop(d.path, { race: st.race, sex: st.sex, classes: {}, learned: [], traits: [], isPlayer: true }));
  return on;
}

// ------------------------------------------------------------------- the class, its first skill, the first weapon
// st.cls: the job they begin with (level 1 is in it, and it needs no mentor), or their race's own class: no job yet.
// (st.as: which of the guests they play as, sim/asguest.js; none: somebody of their own)
const me = (st) => ({ race: st.race, sex: st.sex, isPlayer: true, classes: {}, ...(st.as ? { guest: st.as } : {}) });
export const kitOf = (st, arm = st.arm) => (st.as ? guestKit(st.as, st.race, st.cls, arm) : startingKit(st.race, st.cls, arm));
const armsOf = (st) => (st.as ? guestArms(st.as, st.race, st.cls) : startingArms(st.race, st.cls));
const slotAt = (st) => CLASSES[st.cls].grants[1][0];
const optionsOf = (st) => CH.slotOptions(me(st), st.cls, slotAt(st));
const formOf = (st, x) => CH.slotForm(me(st), st.cls, x); // (an undead Cleric's Holy Smite is dark, and is shown so)
export const picksOf = (st) => ({ [slotAt(st)]: st.first });
export const ready = (st) => optionsOf(st).includes(st.first);
export const hasJob = (st) => CLASSES[st.cls].tree?.side === 'job';
export const firstClass = (race) => raceClass(race) || 'jb_warrior'; // (a Half-Elf has no class of their race's own: a job from the start)
export const className = (st) => (hasJob(st) || st.as ? nm(st.cls, st) : 'no class yet');
// Another class: its own first skills to choose from, and the weapon it comes with
export function setClass(st, cls) { st.cls = cls; st.first = null; const own = kitOf(st, null).equip.main; st.arm = (hasJob(st) || st.as) && own ? armKind(own) : 'shortsword'; }
const armIcon = (st) => armsOf(st).map((a) => { const id = kitOf(st, a).equip.main, I = ITEMS[id], w = I.brew ? I.brew.dmg : I.dmg, two = I.weapon?.two, k = armKind(id); return `<div class="ctile ok ${st.arm === a ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${st.arm === a}" data-arm="${a}" data-inspect-arm="${a}"><i class="ct-pic" data-pic="class:arm_${k}"></i><span class="ct-foot"><b>${esc(I.brew || a === 'instrument' ? I.name : kindName(k))}</b><small>${w[0]}–${w[1]}${two ? ' · two hands' : ''}</small></span></div>`; }).join('');
// What they hold cannot do the skill they chose: said here, not found out in the first fight
function cannot(st) {
  if (!ready(st)) return '';
  const c = { ...me(st), classes: { [st.cls]: 1 }, equip: kitOf(st).equip }, R = ABILITIES[formOf(st, st.first)].requires, W = CH.weaponOf(c).weapon || {};
  return CH.fitsHand(c, formOf(st, st.first)) && !(R?.edged && !W.brew && !['slash', 'pierce'].includes(W.dtype)) ? '' : `<p class="warn">${esc(ABILITIES[formOf(st, st.first)].name)} cannot be used with ${esc(ITEMS[c.equip.main].name)}.</p>`;
}
const ARMOUR = { cloth: 'cloth', light: 'light armour', medium: 'medium armour', heavy: 'heavy armour' };
// ------------------------------------------------------------------- somebody of your own, or one of the guests (#466)
// Every base class of theirs, all open from the start: their own first, then their partner's, their race's and the ones
// anybody can learn.
export const guestBases = (st) => { const c = me(st), rank = { own: 0, pet: 1, race: 2, job: 3 }; return followsOf(c).filter((k) => CLASSES[k] && CH.classStatus(c, k, { taught: {} }).ok).map((k, i) => [k, i]).sort(([a, i], [b, j]) => rank[CLASSES[a].tree.side] - rank[CLASSES[b].tree.side] || i - j).map(([k]) => k); };
// Playing as id from here on (null: somebody of your own again, as they were)
export function setGuest(st, id) {
  if ((st.as || null) === id) return;
  if (!st.as) st.mine = { race: st.race, sex: st.sex, cls: st.cls, arm: st.arm, first: st.first, attrs: st.attrs };
  st.as = id;
  if (!id) { Object.assign(st, st.mine); return; }
  Object.assign(st, { race: PLAYABLE[id].race, sex: PLAYABLE[id].sex, attrs: startAttrs(id) });
  setClass(st, guestBases(st)[0]);
}
// Someone as they are drawn on the tiles and in the preview: at level 1, in their first class and what they begin with
export const guestChar = (id, st = null) => { const s = st || { as: id, race: PLAYABLE[id].race, sex: PLAYABLE[id].sex }; if (!s.cls) s.cls = guestBases(s)[0]; return { ...asGuest(id), id: `mk:${id}`, look: {}, classes: { [s.cls]: 1 }, equip: kitOf(s, s.arm).equip }; };
export const whoHTML = (st) => `<div class="ctiles whotiles">${[['', 'Your own character', 'any race, any look, any name'], ['guest', 'A guest character', 'one of the seven, from level 1']].map(([k, b, s]) => `<div class="ctile ok ${!!st.as === !!k ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${!!st.as === !!k}" data-who="${k}">
    <span class="ct-pic body">${k ? '<canvas data-gface="gojo"></canvas>' : '<canvas data-ownface></canvas>'}</span><span class="ct-foot"><b>${b}</b><small>${s}</small></span></div>`).join('')}</div>`;
export function guestHTML(st) {
  const G = PLAYABLE[st.as], bases = guestBases(st), own = bases.filter((k) => ['own', 'pet'].includes(CLASSES[k].tree.side)), rest = bases.filter((k) => !own.includes(k));
  return `<h4 class="ct-h">Who you are <small>their name, their looks, their classes</small></h4>
    <div class="ctiles rtiles gtiles">${Object.entries(PLAYABLE).map(([id, P]) => `<div class="ctile ok ${st.as === id ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${st.as === id}" data-as-guest="${id}"><span class="ct-pic body"><canvas data-gface="${id}"></canvas></span><span class="ct-foot"><b>${esc(P.name)}</b><small>${esc(RACES[P.race].name)}</small></span></div>`).join('')}</div>
    <div class="info"><h3>${esc(G.name)} <small>${esc(RACES[G.race].name)}</small></h3><p>${esc(G.say)}</p>${G.note ? `<p>${esc(G.note)}</p>` : ''}
      <p><b>Their own classes:</b> ${own.map((k) => esc(nm(k, st))).join(', ')}.<br><b>Also open to them:</b> ${rest.map((k) => esc(nm(k, st))).join(', ')}.</p>
      <ul><li>You begin at level 1. Every base class of theirs is open from the start, and no mentor is ever needed, for advancements and true awakenings either.</li>
      <li>Nobody will meet ${esc(G.name)} in this world: that is you.</li>
      <li>This character belongs to this world and cannot be brought into another.</li></ul></div>`;
}
export function bindWho(ui, root, st, re) {
  const on = (sel, f) => root.querySelectorAll(sel).forEach((n) => { n.onclick = () => f(n.dataset); n.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(n.dataset); } }; });
  on('[data-who]', (d) => { const id = d.who ? st.as || st.lastAs || 'rimuru' : null; if (st.as) st.lastAs = st.as; setGuest(st, id); re(); });
  on('[data-as-guest]', (d) => { setGuest(st, d.asGuest); re(); });
  root.querySelectorAll('[data-gface]').forEach((cv) => { const id = cv.dataset.gface; if (!addFace(cv, () => modelForChar(guestChar(id)), `guest:${id}`, { big: true, body: true, still: `guest:${id}` })) cv.remove(); });
  const cv = $('[data-ownface]', root), own = st.as ? st.mine : st;
  if (cv && !addFace(cv, () => modelForChar(someone(own.race, own.sex)), own.race, { big: true, body: true, still: `self:${own.race}:${own.sex}` })) cv.remove();
}

export function firstHTML(st) {
  if (st.as) return guestFirstHTML(st);
  const base = raceClass(st.race), jobs = Object.keys(TREE.job).filter((id) => !CH.handsBar(me(st), id)), left = Object.keys(TREE.job).length - jobs.length, job = hasJob(st), C = CLASSES[st.cls];
  const tile = (id, pic, b, small) => `<div class="ctile ok ${st.cls === id ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${st.cls === id}" data-job="${id}"${id === base ? ` style="--ct:${raceLight(st.race)}"` : ''}>${pic}<span class="ct-foot"><b>${esc(b)}</b>${small ? `<small>${esc(small)}</small>` : ''}</span></div>`;
  return `<h4 class="ct-h">Your class <small>${left ? 'all that can be done with no hands' : 'any race can be any of them'}</small></h4>
    <div class="ctiles rtiles jobs16">${jobs.map((id) => tile(id, `<i class="ct-pic" data-pic="class:${id}"></i>`, nm(id, st))).join('')}${base ? tile(base, '<span class="ct-pic body"><canvas data-self></canvas></span>', 'No class yet', nm(base, st)) : ''}</div>
    <div class="info jobinfo"><h3>${esc(job ? nm(st.cls, st) : 'No class yet')}</h3>
      <p>${esc(job ? classDescFor(C, me(st)) : `You begin with your race's own class (${nm(base, st)}) and find a mentor for a job class in play.`)}</p>
      ${job ? `<p><b>Weapons:</b> ${esc(C.weapons.map(kindName).join(', '))} · <b>Armour:</b> ${esc(ARMOUR[C.armor] || C.armor)}</p>` : ''}
      <p class="muted">${job ? `You begin at level 1 as ${/^[AEIOU]/.test(nm(st.cls, st)) ? 'an' : 'a'} ${esc(nm(st.cls, st))}, with no mentor needed for it. ` : ''}Mentors all over the world teach ${job ? `the other ${left ? jobs.length - 1 : 'fifteen'} classes and everything beyond this one` : `the ${left ? jobs.length : 'sixteen'} classes`}${base ? '; your race\'s own class is always open to you' : ''}.</p>
      <button type="button" class="btn small" data-levels>See every level</button></div>
    ${skillCards(st)}
    ${CH.noHands(me(st)) ? '<p class="muted">You have no hands to hold a weapon with: you fight with what you were born with, and every skill here is made for it.</p>' : `<h4 class="ct-h">Your first weapon <small>${job ? 'all that your class can use' : 'near or far: any race can use these'}</small></h4>
    <p class="muted">Right-click or hold a weapon to see its stats.</p><div class="ctiles arms">${armIcon(st)}</div>${cannot(st)}`}`;
}
const skillCards = (st) => `<h4 class="ct-h">Your first skill <small>choose one of three</small></h4>
    <div class="roll-cards first3">${optionsOf(st).map((x) => { const A = ABILITIES[formOf(st, x)]; return `<button type="button" class="roll-card ${st.first === x ? 'hit' : ''}" data-first="${x}" aria-pressed="${st.first === x}">${raceTag(formOf(st, x))}<b>${icon(abilityIcon(A))}${esc(A.name)}</b><small>${esc(abMeta(formOf(st, x)))}</small>${abBody(formOf(st, x), null, null, false, holdOf(st))}</button>`; }).join('')}</div>
    <p class="muted">Every second level of a class teaches something, and every time you choose it from three.</p>`;
function guestFirstHTML(st) {
  const C = CLASSES[st.cls], G = PLAYABLE[st.as], bases = guestBases(st), given = (C.grants[1] || []).slice(1).map((x) => CH.slotForm(me(st), st.cls, x)).filter((x) => ABILITIES[x]);
  const tile = (id) => `<div class="ctile ok ${st.cls === id ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${st.cls === id}" data-job="${id}"${CLASSES[id].racial ? ` style="--ct:${raceLight(st.race)}"` : ''}>${CLASSES[id].racial ? '<span class="ct-pic body"><canvas data-self></canvas></span>' : `<i class="ct-pic" data-pic="class:${id}"></i>`}<span class="ct-foot"><b>${esc(nm(id, st))}</b><small>${esc({ own: 'own class', pet: 'partner', race: 'race class' }[CLASSES[id].tree.side] || 'job class')}</small></span></div>`;
  return `<h4 class="ct-h">Your first class <small>every base class of ${esc(G.name)}'s, all open from the start</small></h4>
    <div class="ctiles rtiles jobs16">${bases.map(tile).join('')}</div>
    <div class="info jobinfo"><h3>${esc(nm(st.cls, st))}</h3>
      <p>${esc(classDescFor(C, me(st)))}</p>
      ${C.weapons?.length ? `<p><b>Weapons:</b> ${esc(C.weapons.map(kindName).join(', '))}${C.armor ? ` · <b>Armour:</b> ${esc(ARMOUR[C.armor] || C.armor)}` : ''}</p>` : ''}
      <p class="muted">Your first level goes into this one, and every later one into whichever of theirs you like. No mentor is ever needed, only what each class asks for.</p>
      <button type="button" class="btn small" data-levels>See every level</button></div>
    ${skillCards(st)}
    ${given.length ? `<p class="rollline"><b>And with it, not chosen:</b> ${given.map((x) => `<button type="button" class="chip skillchip ${ABILITIES[x].kind === 'passive' ? 'pas' : ''}" data-skill="${x}">${icon(abilityIcon(ABILITIES[x]))}${esc(ABILITIES[x].name)}</button>`).join(' ')}</p>` : ''}
    <h4 class="ct-h">Your first weapon <small>what suits you in this class</small></h4>
    <p class="muted">Right-click or hold a weapon to see its stats.</p><div class="ctiles arms">${armIcon(st)}</div>${cannot(st)}`;
}
export function bindFirst(ui, root, st, re) {
  const on = (sel, f) => root.querySelectorAll(sel).forEach((n) => { n.onclick = () => f(n.dataset); n.onkeydown = (e) => { if (!n.matches('button') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); f(n.dataset); } }; });
  const levels = (id) => ui.classLevelsPop(id, { ...me(st), learned: [], traits: [] });
  on('[data-first]', (d) => { st.first = d.first; re(); });
  on('[data-arm]', (d) => { st.arm = d.arm; re(); });
  const inspect = (d) => ui.startWeaponPop(st, d.inspectArm);
  ui.hold(root, '[data-inspect-arm]', inspect);
  for (const tile of root.querySelectorAll('[data-inspect-arm]')) {
    tile.oncontextmenu = (e) => {
      e.preventDefault();
      // A native touch menu can follow the same long press.
      if (e.pointerType !== 'touch' && !ui.popEl?.isConnected) inspect(tile.dataset);
    };
  }
  on('[data-job]', (d) => { if (d.job !== st.cls) { setClass(st, d.job); re(); } });
  on('[data-levels]', () => levels(st.cls));
  ui.hold(root, '[data-job]', (d) => levels(d.job));
  const cv = $('[data-self]', root);
  if (cv && !(st.as ? addFace(cv, () => modelForChar(guestChar(st.as)), `guest:${st.as}`, { big: true, body: true, still: `guest:${st.as}` }) : addFace(cv, () => modelForChar(someone(st.race, st.sex)), st.race, { big: true, body: true, still: `self:${st.race}:${st.sex}` }))) cv.remove();
  fillPictures(root);
}

// ----------------------------------------------------------------------------- a save changed over (rpg/moveover.js)
export function installMoved(UI) {
  // moved: rpg/moveover.js moveSave's answer (null: only the race is still to choose)
  UI.prototype.openMoved = function openMoved(moved) {
    const S = this.g.S, P = S.player, lvl = moved?.player || S.before?.lvl || 1;
    if (!moved) return this.openRaceAsk();
    const ps = moved.people, n = P.pendingLevels || 0, free = P.regain || 0;
    const m = this.open('wide moved', `<h2>${moved.again ? 'Your levels are back' : 'Choose your classes again'}</h2>
      <p>${moved.again ? `<b>${esc(P.name)}</b> is <b>level ${lvl}</b> again.${moved.was > 1 ? ' What you have taken since stays, and its experience counts too.' : ''}` : `The classes are new, and <b>${esc(P.name)}</b> is still <b>level ${lvl}</b>.`} You have <b>${n} level${n > 1 ? 's' : ''} to choose</b>, one at a time, and a skill from three at every other one.</p>
      <ul>${free ? `<li>${free < n ? `The first ${free} need` : 'They need'} <b>no mentor</b>: put them in any class. Its advancements open when it is mastered, as always. Whatever you take now stays yours to learn.</li>` : ''}
      <li>Levels you gain from now on go into the classes you have, or any a mentor teaches you.</li>
      ${P.attrPoints ? `<li>You also have ${P.attrPoints} attribute point${P.attrPoints > 1 ? 's' : ''} to spend.</li>` : ''}
      ${moved.again ? '' : '<li>Your gear, money, guild, land, crafts and good or bad name are all still yours.</li>'}
      ${ps.length ? `<li>${ps.length > 1 ? 'Those with you keep their levels' : 'Who is with you keeps their level'}, in the new classes: ${ps.slice(0, 14).map(([n, l]) => `${esc(n)} <small>${l}</small>`).join(', ')}${ps.length > 14 ? ` and ${ps.length - 14} more` : ''}. You can choose any of their classes again, once, from their character sheet.</li>` : ''}
      ${moved.coin ? `<li>Skills are always chosen now, never rolled, so the Magicians' Guild has bought back your Dice of Renewal and Seals of Choice for ${fmtCoins(moved.coin)}.</li>` : ''}
      <li>To find a teacher, ask people. Whoever you hear of is marked on your map, and listed under Mentors in the menu.</li></ul>
      <div class="row"><button class="btn primary" data-close>${S.raceAsk ? 'Choose who you are now' : 'Choose my levels'}</button></div>`, { onClose: () => { if (this.g.S !== S) return; if (S.raceAsk) this.openRaceAsk(); else this.askLevels(); } });
    if (this.g.mode === 'explore') this.g.mode = 'menu';
    return m;
  };
  // More to learn in the classes they have (rpg/moveover.js fillSave): who has how many, and the player's own to choose
  UI.prototype.openFilled = function openFilled(rows) {
    const S = this.g.S, own = rows.find((r) => r.c === S.player), ps = rows.filter((r) => r !== own);
    const m = this.open('wide moved', `<h2>Your classes teach more now</h2>
      <p>Every class teaches something at <b>every other level</b> now, all the way up, and what a class teaches is its own. You have taken levels that taught nothing when you took them, so there is something waiting for them.</p>
      <ul>${own ? `<li><b>${esc(S.player.name)}</b>: ${own.n} to choose, from three each.</li>` : ''}
      ${ps.length ? `<li>${ps.slice(0, 20).map(({ c, n }) => `${esc(c.name)} <small>${n}</small>`).join(', ')}${ps.length > 20 ? ` and ${ps.length - 20} more` : ''}. Each already has one of the three. Choose it yourself, once, on their sheet (Character, Classes).</li>` : ''}</ul>
      <div class="row"><button class="btn primary" data-close>${own ? 'Choose mine' : 'Good'}</button></div>`, { onClose: () => { if (this.g.S === S && own) this.askFirst(); } });
    if (this.g.mode === 'explore') this.g.mode = 'menu';
    return m;
  };
  // The levels given back to them: straight to the sheet they are chosen on
  UI.prototype.askLevels = function askLevels() { const c = this.g.S?.player; if (c?.regain > 0) { if (this.g.mode === 'menu') this.g.mode = 'explore'; this.sel = 'player'; this.openMenu('char', 'levelup'); } else this.askFirst(); };
  // The first thing their race's class teaches is theirs to choose, as for anyone who begins today
  UI.prototype.askFirst = function askFirst() { const c = this.g.S?.player; if (c && CH.unchosenSlots(c).length) this.chooseDiceSlots(c, () => {}); };
  // A race that is not there to choose: another instead. It cannot be left without choosing.
  UI.prototype.openRaceAsk = function openRaceAsk() {
    const g = this.g, S = g.S, st = this.askRace ||= { race: 'human' };
    if (!S?.raceAsk) return null;
    st.sex = S.player.sex;
    const r = RACES[st.race];
    const m = this.open('wide raceask', `<h2>Who are you now? <small>${esc(RACES[S.raceAsk]?.name || 'Your race')} can no longer be chosen</small></h2>
      <p class="muted">Choose one of the races there are. Your name, your looks as far as they fit, and everything you own stay.</p>
      ${raceTiles(st.race, st.sex)}
      <div class="info"><h3>${esc(r.name)} <small>${esc(r.cat)}</small></h3><p>${esc(r.desc)}</p><ul>${(r.traits || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${pathsHTML(st)}</div>
      <div class="row"><button class="btn primary" data-be>Be ${/^[aeiou]/i.test(r.name) ? 'an' : 'a'} ${esc(r.name)}</button></div>`,
    { onClose: () => { if (g.S === S && S.raceAsk) queueMicrotask(() => { if (g.S === S && !this.modal) this.openRaceAsk(); }); } });
    const on = raceFaces(this, m, st);
    on('[data-race]', (d) => { st.race = d.race; this.openRaceAsk(); });
    $('[data-be]', m).onclick = () => { if (!g.chooseNewRace(st.race)) return; this.askRace = null; this.close(); this.askLevels(); };
    if (g.mode === 'explore') g.mode = 'menu';
    return m;
  };
}
