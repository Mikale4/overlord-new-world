// Auto-equip asks first which class you are looking for (the owner's request, #421; rpg/autogear.js aimOf): the base classes
// as pictures, and those of the race. A press takes one as it is ("give me a Ranger's gear"); holding it, or its arrow,
// opens the tree it leads to, the advancements and their true awakenings, to take one of those instead. One person: a press
// goes straight on to the gear. The whole party: everyone on one screen, each with a row of their own, then the gear for all.
import * as AG from '../rpg/autogear.js';
import * as CH from '../rpg/character.js';
import { classNameFor } from '../rpg/tree.js';
import { CLASSES } from '../data/classes.js';
import { RACES } from '../data/races.js';
import { WEAPONS } from '../data/items.js';
import { raceLight } from '../data/classpics.js';
import { bodyWith, modelForChar } from '../game/entities.js';
import { addFace } from '../render/faces.js';
import { fillPictures } from '../render/thumbs.js';
import { icon } from './icons.js';
import { esc } from './dom.js';

const nm = (id, c) => classNameFor(CLASSES[id], c);
export const aWord = (w) => (/^[AEIOU]/i.test(w) ? 'an ' : 'a ') + w;
const KIND = { brew: 'brew', fans: 'war fans', wraps: 'hand wraps', instrument: 'instrument', cards: 'deck of cards', umbrella: 'umbrella' };
// The weapons a class fights with, in words ('pistol or musket'); '' when it has none of its own.
export function armWords(c, id) {
  const l = AG.aimArmNames(c, id).map((k) => KIND[k] || (WEAPONS[k]?.name || k).toLowerCase());
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} or ${l.at(-1)}` : l[0] || '';
}
const rootOf = (c, id) => { const { jobs, race } = AG.aimBases(c); return id && ([...jobs, ...race].find((k) => k === id) || AG.roadTo(id)[0]); };

function tile(c, id, on, opens) {
  const cl = CLASSES[id], name = nm(id, c), lv = c.classes?.[id] || 0, step = cl.tree?.step;
  return `<div class="ctile ok ${step === 'adv' ? 'st-adv' : step === 'wake' ? 'st-wake' : ''} ${cl.racial ? 'racial' : ''} ${on ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${on}" data-aim="${id}" aria-label="${esc(name)}" ${cl.racial ? `style="--ct:${raceLight(c.race)}"` : ''}>
    ${cl.racial ? `<span class="ct-pic body"><canvas data-aimbody="${id}"></canvas></span>` : `<i class="ct-pic" data-pic="class:${id}"></i>`}
    ${lv ? `<span class="ct-lv"><small>Lv</small>${lv}</span>` : ''}
    ${opens ? `<button class="ct-i ct-more" type="button" data-aimmore="${id}" aria-label="What ${esc(name)} leads to">${icon('down')}</button>` : ''}
    <span class="ct-foot"><b>${esc(name)}</b></span></div>`;
}
const self = (c, on) => `<div class="ctile ok self ${on ? 'on' : ''}" role="button" tabindex="0" aria-pressed="${on}" data-aim="" aria-label="The classes ${c.isPlayer ? 'you have' : 'they have'} now">
    <span class="ct-pic body"><canvas data-aimself></canvas></span><span class="ct-foot"><b>${c.isPlayer ? 'As you are' : 'As they are'}</b><small>${c.isPlayer ? 'your' : 'their'} classes now</small></span></div>`;
const tree = (c, base, at) => `<div class="aimtree"><div class="aimtree-h"><b>What ${esc(nm(base, c))} leads to</b> <small>an advancement, or its true awakening</small></div>
    <div class="paths">${AG.aimTree(c, base).map(([a, w]) => `<div class="path">${tile(c, a, at === a)}<i class="path-to"></i>${tile(c, w, at === w)}</div>`).join('')}</div></div>`;

// One person's classes. open: the base whose tree is open
function classes(c, at, open, strip) {
  const { jobs, race } = AG.aimBases(c), root = rootOf(c, at);
  const row = (l) => l.map((id) => tile(c, id, root === id, AG.aimTree(c, id).length) + (!strip && open === id ? tree(c, id, at) : '')).join('');
  if (strip) return `<div class="aimstrip">${self(c, !at)}${row(race)}${row(jobs)}</div>${open ? tree(c, open, at) : ''}`;
  return `<div class="ctiles rtiles aimgrid">${self(c, !at)}${row(jobs)}</div>
    ${race.length ? `<h4 class="ct-h">${esc(RACES[CH.classRace(c)]?.name || 'Race')} <small>the classes of ${c.isPlayer ? 'your' : 'their'} race</small></h4><div class="ctiles rtiles aimgrid">${row(race)}</div>` : ''}`;
}

// ui: ui.js · go(): on to the gear · back(): where auto-equip was opened from
export function openAim(ui, chars, go, back) {
  const g = ui.g, A = g.autoCfg(), one = chars.length === 1, open = new Map(); // character -> the base whose tree is open
  const at = (c) => AG.aimOf(A, c);
  const whoIs = (c) => (c.isPlayer ? `${c.name} (you)` : c.name);
  const block = (c) => (one ? classes(c, at(c), open.get(c), false)
    : `<div class="aimwho"><span class="mtface aimface"><canvas data-aimface></canvas></span><span><b>${esc(whoIs(c))}</b><small>${esc(says(c))}</small></span></div>${classes(c, at(c), open.get(c), true)}`);
  const says = (c) => { const id = at(c); if (id) return `Gear for ${aWord(nm(id, c))}`; const P = AG.weightsFor(A, c).id; return AG.charCfg(A, c).profile === 'auto' ? `Gear for the classes ${c.isPlayer ? 'you have' : 'they have'}` : `Gear by ${c.isPlayer ? 'your' : 'their'} settings (${P === 'custom' ? 'own weights' : AG.PROFILES[P].name})`; };
  const m = ui.open('wide autogear aimwin', `<h2>${icon('bag')} Auto-equip <small>${one ? esc(whoIs(chars[0])) : `${chars.length} characters`}</small></h2>
    <p class="aim-ask">${one ? 'Which class are you looking for?' : 'Which class is each of you looking for?'}</p>
    <p class="muted">${one ? 'Press a class to see the best gear for it.' : 'Press a class to choose it.'} Hold one, or press its arrow, to open its advancements and true awakenings.${one ? '' : ' Then look at the gear for everyone at once.'}</p>
    ${chars.map((c, i) => `<div class="${one ? '' : 'qcard aimrow'}" data-aimof="${i}"></div>`).join('')}
    <div class="row aimgo">${one ? '' : `<button class="btn primary" data-aimgo>${icon('check')} Show the gear</button>`}<button class="btn" data-aimback>Back</button></div>`, { onClose: back });
  const draw = (i, keep = 0) => {
    const c = chars[i], b = m.querySelector(`[data-aimof="${i}"]`);
    b.innerHTML = block(c);
    const s = b.querySelector('.aimstrip');
    if (s) s.scrollLeft = keep;
    fillPictures(b);
    const face = (sel, make, seed, o) => b.querySelectorAll(sel).forEach((cv) => { if (addFace(cv, () => make(cv), seed(cv), o)) cv.closest('.aimface')?.classList.add('lit'); else cv.remove(); });
    face('[data-aimface]', () => modelForChar(c), () => c.id || 'pc');
    face('[data-aimself]', () => modelForChar(c), () => `${c.id || 'pc'}:self`, { big: true, body: true });
    face('[data-aimbody]', (cv) => modelForChar(bodyWith(c, cv.dataset.aimbody)), (cv) => `${c.id || 'pc'}:${cv.dataset.aimbody}`, { big: true, body: true });
  };
  const next = () => { ui.close(true); go(); };
  chars.forEach((c, i) => {
    const b = m.querySelector(`[data-aimof="${i}"]`), kept = () => b.querySelector('.aimstrip')?.scrollLeft || 0;
    const pick = (id) => { ui.g.sfx?.('click'); AG.setAim(A, c, id || null); if (one) next(); else draw(i, kept()); };
    const more = (id) => {
      const root = rootOf(c, id);
      if (id !== root || !AG.aimTree(c, root).length) return;
      if (open.get(c) === root) open.delete(c); else open.set(c, root);
      draw(i, kept());
      if (open.has(c)) b.querySelector('.aimtree')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    b.addEventListener('click', (e) => {
      const o = e.target.closest('[data-aimmore]'), t = e.target.closest('[data-aim]');
      if (o) { e.stopPropagation(); more(o.dataset.aimmore); } else if (t) { e.stopPropagation(); pick(t.dataset.aim); }
    });
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-aim]')) { e.preventDefault(); pick(e.target.dataset.aim); } });
    ui.hold(b, '[data-aim]', (d) => { if (d.aim) more(d.aim); });
    draw(i);
  });
  ui.bind(m, '[data-aimgo]', next);
  ui.bind(m, '[data-aimback]', () => ui.close());
}
