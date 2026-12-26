// Choosing an end goal for someone you make (the owner's request, #414; rpg/goals.js): the true awakenings of their class
// and of their race as pictures, what each is for when it is held down (its game plan, the road to it, everything it
// teaches), and the levels it comes to. In the commission form and the lair's (ui.js makeForm), the guild's quick form,
// and a window of its own for someone made before (openGoal, from the character sheet).
import * as CH from '../rpg/character.js';
import * as GO from '../rpg/goals.js';
import * as CR from '../rpg/creation.js';
import { classNameFor, classDescFor } from '../rpg/tree.js';
import { CLASSES } from '../data/classes.js';
import { ABILITIES } from '../data/abilities.js';
import { RACES } from '../data/races.js';
import { TREE_CLASSES } from '../data/tree.js';
import { ITEMS, WEAPONS } from '../data/items.js';
import { goalPlan } from '../data/goals.js';
import { raceLight } from '../data/classpics.js';
import { bodyWith, modelForChar } from '../game/entities.js';
import { addFace } from '../render/faces.js';
import { fillPictures } from '../render/thumbs.js';
import { someone } from './newcreate.js';
import { icon } from './icons.js';
import { el, esc } from './dom.js';

const ATTR = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const nm = (id, c) => classNameFor(CLASSES[id], c);
const a = (w) => (/s$/.test(w) && !/ss$/.test(w) ? '' : /^[AEIOU]/i.test(w) ? 'an ' : 'a ') + w;
const upOf = (id) => TREE_CLASSES[id].tree.up;

// st: { race, sex, cls (a job's base, or none), goal: { job, race, own }, lvl }. who: someone who has levels already, or null.
const bodyFor = (st, who) => who || GO.bodyOf(st);
const jobOf = (st) => (st.cls && st.cls !== CR.NO_JOB ? st.cls : null);
export const goalNow = (st, who = null) => GO.settle(bodyFor(st, who), st.goal, jobOf(st));
// ... and what there is to choose from: { job: [[id, name], ...], race: [...] } (the guild's quick form)
export function goalLists(st) { const c = bodyFor(st), root = jobOf(st), names = (l) => l.map(([, w]) => [w, nm(w, c)]); return { job: root ? names(GO.jobGoals(c, root)) : [], race: names(GO.raceGoals(c)) }; }

function tile(id, c, on, race) {
  const name = nm(id, c);
  return `<div class="ctile ok st-wake ${race ? 'racial' : ''} ${on ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${on}" data-goal="${id}" aria-label="${esc(name)}" ${race ? `style="--ct:${raceLight(c.race)}"` : ''}>
    ${race ? `<span class="ct-pic body"><canvas data-goalbody="${id}"></canvas></span>` : `<i class="ct-pic" data-pic="class:${id}"></i>`}
    <button class="ct-i" type="button" data-goalinfo="${id}" aria-label="What ${esc(name)} does">i</button>
    <span class="ct-foot"><b>${esc(name)}</b><small>${icon('spark')} from ${esc(nm(upOf(id), c))}</small></span></div>`;
}
const chip = ([id, name, n], reached) => `<button type="button" class="gstep st-${CLASSES[id].tree?.step || 'base'} ${CLASSES[id].racial ? 'racial' : ''} ${reached ? 'top' : ''}" data-goalstep="${id}">${esc(name)} <b>${n}</b></button>`;

// all: every level has to go toward a goal (openGoal: choosing them oneself is another button there)
export function goalHTML(st, known, who = null, all = false) {
  const c = bodyFor(st, who), root = jobOf(st), goal = goalNow(st, who), own = !!goal.own, race = RACES[c.race];
  const jobs = root ? GO.jobGoals(c, root) : [], races = GO.raceGoals(c), short = races.length ? [] : CH.shortLine(c, root ? [root] : []);
  const row = (h, list, now, isRace) => `<div class="goalrow"><h5>${h}</h5><div class="ctiles goals">${list.map(([, w]) => tile(w, c, !own && now === w, isRace)).join('')}</div>${own || !now ? '' : `<p class="gplan"><b>${esc(nm(now, c))}:</b> ${esc(goalPlan(now, c.sex))}</p>`}</div>`;
  const none = root ? '' : '<p class="muted">No class yet: they learn only what their race teaches, and the rest of their levels wait for you.</p>';
  const raceRow = races.length ? row(`${esc(race.name)}: what their race can become`, races, goal.race, true)
    : `<div class="goalrow"><h5>${esc(race.name)}</h5><p class="muted">${short.length ? `This race has no true awakening. They take the whole of what it has instead: ${short.map((k) => esc(nm(k, c))).join(', ')}.` : 'This race has no classes of its own: every level goes into the classes they learn.'}</p></div>`;
  const { plan, left } = GO.planText(c, goal, st.lvl, known), wait = own ? st.lvl - 1 : left;
  const main = root || goal.race ? GO.bentOf(c, goal).main : null, pts = Math.floor(st.lvl / 4), arm = all || !root ? null : GO.firstGear(c, goal).main;
  return `<div class="goalpick"><h4 class="ct-h">End goal <small>the true awakenings they train for: every level is chosen to get there. Hold one to see its game plan.</small></h4>
    <div class="goalrows">${root ? row(`${esc(nm(root, c))}: what their class can become`, jobs, goal.job, false) : none}${raceRow}</div>
    ${all ? '' : `<div class="lookrow"><button type="button" class="sbtn ${own ? '' : 'on'}" data-goalown="">Choose the levels for me</button><button type="button" class="sbtn ${own ? 'on' : ''}" data-goalown="1">I'll choose every level myself</button></div>`}
    <div class="goalroad"><b>At level ${st.lvl}</b> ${plan.map((x) => chip(x, x[0] === goal.job || x[0] === goal.race)).join('')}${wait > 0 ? `<span class="gwait">${wait} level${wait > 1 ? 's' : ''} left for you to choose</span>` : ''}</div>
    ${own ? '' : `<p class="muted">${pts && main ? `${who ? 'Attribute points they have to spend go' : `${pts} attribute point${pts > 1 ? 's' : ''} go${pts > 1 ? '' : 'es'}`} into ${ATTR[main]}. ` : ''}${arm ? `They come with ${esc(a(ITEMS[arm].name))}. ` : ''}Every skill is picked to suit the goal, and you can change each one once afterwards.</p>`}</div>`;
}

// ui: ui.js · re: draw the form again
export function bindGoal(ui, root, st, re, who = null) {
  const c = bodyFor(st, who), set = (id) => { const g = goalNow(st, who); st.goal = { job: g.job, race: g.race, [CLASSES[id].racial ? 'race' : 'job']: id }; re(); };
  root.querySelectorAll('[data-goalbody]').forEach((cv) => { const id = cv.dataset.goalbody; if (!addFace(cv, () => modelForChar(bodyWith(someone(c.race, c.sex), id)), id, { big: true, body: true, still: `as:${id}:${c.sex}` })) cv.remove(); });
  fillPictures(root);
  root.querySelectorAll('[data-goal]').forEach((n) => {
    n.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('[data-goalinfo]')) goalPop(ui, n.dataset.goal, st, who); else set(n.dataset.goal); });
    n.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); set(n.dataset.goal); } });
  });
  ui.bind(root, '[data-goalown]', (d) => { const g = goalNow(st, who); st.goal = { job: g.job, race: g.race, ...(d.goalown ? { own: true } : {}) }; re(); });
  ui.bind(root, '[data-goalstep]', (d) => ui.classLevelsPop(d.goalstep, c));
  ui.hold(root, '[data-goal]', (d) => goalPop(ui, d.goal, st, who));
}

// What an awakening is for: its game plan, the road to it, and everything the road teaches past the base, with what
// they would take of each three.
export function goalPop(ui, id, st, who = null) {
  const c = bodyFor(st, who), T = TREE_CLASSES[id].tree, race = T.side !== 'job', adv = T.up, cl = CLASSES[id];
  const goal = GO.settle(c, race ? { ...st.goal, race: id } : { ...st.goal, job: id }, race ? jobOf(st) : T.root);
  delete goal.own;
  const picks = GO.picksOf(c, goal, [adv, id]), arm = race || CH.noHands(c) ? null : GO.armOf(c, goal), main = GO.bentOf(c, race ? { cls: null, job: null, race: id } : goal).main;
  const sk = (k, s) => { const got = picks[`${k}:${s}`]; return CH.slotOptions(c, k, s).map((x) => { const f = CH.slotForm(c, k, x); return `<span class="pn${x === got ? ' take' : ''}" data-skill="${f}">${esc(ABILITIES[f]?.name || f)}</span>`; }).join(' · '); };
  const teaches = (k) => `<h4>${esc(nm(k, c))} <small>levels 1 to ${CLASSES[k].max}</small></h4><ol class="cl-levels">${Object.entries(CLASSES[k].grants).map(([lv, l]) => `<li><b>${lv}</b><span>${l.map((s) => sk(k, s)).join('<br>')}</span></li>`).join('')}</ol>`;
  ui.popEl?.remove();
  const p = el('div', 'skillpop goalpop');
  p.innerHTML = `<div class="sp-card"><button class="sp-x" data-x aria-label="Close">${icon('x')}</button>
    <div class="cl-head">${race ? `<span class="ct-pic body" style="--ct:${raceLight(c.race)}"><canvas data-goalbody="${id}"></canvas></span>` : `<i class="ct-pic" data-pic="class:${id}"></i>`}<div><h3>${esc(nm(id, c))}</h3><p>${esc(classDescFor(cl, c))}</p></div></div>
    <div class="gp-plan"><h4>Game plan</h4><p>${esc(goalPlan(id, c.sex))}</p></div>
    <div class="goalroad"><b>The road</b> ${[T.root, adv, id].map((k) => chip([k, nm(k, c), CLASSES[k].max], k === id)).join('')}</div>
    <p class="muted">Lives by ${ATTR[main]}${arm ? `, and fights with ${kindName(arm)}` : ''}.</p>
    <p class="muted">You get one of each three. <span class="pn take">Ticked</span> is what they take for this goal; you can change each one once afterwards. Tap a skill to read it.</p>
    ${teaches(adv)}${teaches(id)}
    <div class="row"><button class="btn primary" data-pickgoal>Make this the goal</button></div></div>`;
  const cv = p.querySelector('[data-goalbody]');
  if (cv && !addFace(cv, () => modelForChar(bodyWith(someone(c.race, c.sex), id)), id, { big: true, body: true, still: `as:${id}:${c.sex}` })) cv.remove();
  const back = () => { const q = ui.popEl; q?.addEventListener('click', () => { if (!q.isConnected && !ui.popEl) goalPop(ui, id, st, who); }); }; // (closing what was opened from here comes back here)
  p.addEventListener('click', (e) => {
    e.stopPropagation();
    const s = e.target.closest('[data-skill]'), step = e.target.closest('[data-goalstep]');
    if (s) { ui.skillPop(s.dataset.skill, who || undefined); back(); return; }
    if (step) { ui.classLevelsPop(step.dataset.goalstep, c); back(); return; }
    if (e.target.closest('[data-pickgoal]')) { p.remove(); ui.popEl = null; const g = goalNow(st, who); st.goal = { job: g.job, race: g.race, [race ? 'race' : 'job']: id }; st.goalSet?.(); return; }
    if (e.target === p || e.target.closest('[data-x]')) { p.remove(); ui.popEl = null; }
  });
  ui.root.appendChild(p);
  ui.popEl = p;
  fillPictures(p);
}
const KIND = { brew: 'thrown brews', fans: 'war fans', wraps: 'their bare hands', knuckles: 'their bare hands', deck: 'a deck of cards' };
const kindName = (k) => KIND[k] || a((WEAPONS[k]?.name || k).toLowerCase());

// ---------------- Someone you made before ----------------
// A window: their class, the end goal, and all their levels chosen again toward it (once, free: character.js lateChoice), or
// the levels they have waiting.
export function openGoal(ui, c) {
  const g = ui.g, S = g.S, again = CH.canChooseAnew(c), known = GO.knownJobs(S), was = c.goal || {}, L = CH.totalLevel(c), lvl = L + (c.pendingLevels || 0);
  const held = again ? null : GO.advancedIn(c), who = again ? null : c; // (levels they keep decide what is still open)
  const jobs = held ? [held] : [...new Set([...known, ...Object.keys(c.classes).filter((k) => TREE_CLASSES[k]?.tree.side === 'job' && TREE_CLASSES[k].tree.step === 'base')])].filter((k) => !CH.classBar(c, k));
  const st = { race: c.race, sex: c.sex, look: c.look, lvl, cls: jobs.includes(was.cls) ? was.cls : jobs.includes(GO.mainOf(c)) ? GO.mainOf(c) : jobs[0], goal: { job: was.job, race: was.race } };
  const draw = () => {
    const m = ui.open('wide goalwin', `<h2>${esc(c.name)}'s end goal</h2>
      <p>${again ? `All ${L} of ${esc(c.name)}'s levels are given back and chosen again, every one toward the goal you set here. Free, and it can be done once. They keep their level, gear and look.` : `${esc(c.name)} has ${c.pendingLevels} level${c.pendingLevels > 1 ? 's' : ''} waiting. They go toward the goal you set here; the ${L} already chosen stay as they are.`}</p>
      ${jobs.length ? `<div class="lookrow"><span>Class</span>${jobs.map((k) => `<button class="sbtn ${st.cls === k ? 'on' : ''}" data-gcls="${k}">${esc(nm(k, c))}</button>`).join('')}</div>` : ''}
      <div data-goalbox>${goalHTML(st, known, who, true)}</div>
      <div class="row"><button class="btn primary" data-goalgo>${icon('check')} ${again ? `Choose all ${L} levels toward this` : `Choose the ${c.pendingLevels} waiting level${c.pendingLevels > 1 ? 's' : ''}`}</button><button class="btn" data-goalno>Leave them as they are</button></div>`, { onClose: null });
    st.goalSet = draw;
    ui.bind(m, '[data-gcls]', (d) => { st.cls = d.gcls; draw(); });
    ui.hold(m, '[data-gcls]', (d) => ui.classLevelsPop(d.gcls, GO.bodyOf(st)));
    bindGoal(ui, m.querySelector('[data-goalbox]'), st, draw, who);
    const back = () => { ui.menuTab = 'char'; ui.close(true); ui.backToMenu(); };
    ui.bind(m, '[data-goalno]', back);
    ui.bind(m, '[data-goalgo]', () => { const err = g.setGoal(c, { cls: jobOf(st), ...st.goal }); if (err) { ui.toast(err, 4000); return; } ui.toast(`${c.name}: ${CH.buildLabel(c)}`, 6000); ui.sel = Object.keys(S.companions).find((k) => S.companions[k] === c) || 'player'; back(); });
  };
  draw();
}
