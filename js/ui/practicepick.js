// Who takes part in a practice fight (the owner's request, #424; game/practice.js): "there should be a choice of who exactly
// is included in the practice fight. it doesnt have to be me, the player." The two sides face each other at the top, with
// everyone who could be in it below; a press on a side's button puts them on it, takes them off it, or moves them across.
// The one you asked stands on the other side, and stays there.
import * as PRAC from '../game/practice.js';
import { recordOf } from '../sim/mine.js';
import { modelForChar, modelForNPC } from '../game/entities.js';
import { callName } from '../game/battletalk.js';
import { addFace } from '../render/faces.js';
import { icon } from './icons.js';
import { esc } from './dom.js';

const label = (f) => (f.you ? `${f.name} (you)` : f.name);
const initial = (s) => esc((String(s || '?').trim()[0] || '?').toUpperCase());

export function openPractice(ui, who) {
  const g = ui.g, all = PRAC.around(g, who), F = new Map(all.map((f) => [f.id, f])), them = F.get(who), max = PRAC.sideMax(g);
  if (!them) return;
  const party = all.filter((f) => f.id !== who && (f.you || g.S.party.includes(f.id))), rest = all.filter((f) => f.id !== who && !party.includes(f));
  // (the sides you chose last time with them, if everyone in them is still here)
  const L = g.pracLast?.who === who ? g.pracLast : null;
  let a = L ? L.a.filter((id) => F.has(id)) : [], b = L ? L.b.filter((id) => F.has(id) && id !== who) : [];
  if (!a.length) a = ['player'];
  b = [who, ...b];
  let said = PRAC.says(g, who, 'ask');
  const m = ui.open('wide practice', `<h2>${icon('swords')} Practice fight <small>nobody gets hurt</small></h2>
    <p class="pr-say"></p>
    <p class="muted">Choose who fights. Everyone starts rested, nothing is used up, and nobody is wounded afterwards, whoever wins.</p>
    <div data-sides></div><div data-who></div>
    <div class="row prgo"><button class="btn primary" data-prgo>${icon('swords')} Start, I give the orders</button><button class="btn" data-prauto>${icon('auto')} Start on Auto</button><button class="btn" data-prback>Back</button></div>`);
  m.querySelector('.pr-say').textContent = said;
  const face = (f, big) => `<span class="pg-av${big ? ' big' : ''}" data-prface="${esc(f.id)}">${initial(f.name)}</span>`;
  const chip = (id, s) => { const f = F.get(id), fixed = id === who; return `<button class="pr-in${fixed ? ' fixed' : ''}" ${fixed ? 'disabled' : `data-prout="${esc(id)}"`} title="${fixed ? 'The one you asked' : `Take ${esc(f.name)} out`}">${face(f, true)}<b>${esc(f.you ? 'You' : callName({ name: f.name, kind: 'char' }))}</b><small>lv ${f.lvl}</small>${fixed ? '' : `<i class="pr-x">${icon('x')}</i>`}</button>`; };
  const seat = '<span class="pr-in none"><span class="pg-av big">?</span><b>Nobody yet</b></span>';
  const row = (f) => { const sa = a.includes(f.id), sb = b.includes(f.id); return `<div class="pr-who${sa ? ' a' : sb ? ' b' : ''}">${face(f)}<span class="pr-n"><b>${esc(label(f))}</b><small>lv ${f.lvl}${f.what ? ` · ${esc(f.what)}` : ''}</small></span>
    <button class="btn small${sa ? ' primary' : ''}" data-prto="a" data-id="${esc(f.id)}" aria-pressed="${sa}" ${!sa && a.length >= max ? 'disabled' : ''}>Your side</button><button class="btn small${sb ? ' primary' : ''}" data-prto="b" data-id="${esc(f.id)}" aria-pressed="${sb}" ${!sb && b.length >= max ? 'disabled' : ''}>Against</button></div>`; };
  const draw = () => {
    const d = PRAC.sizeUp(g, a, b), whole = party.map((f) => f.id).slice(0, max);
    m.querySelector('[data-sides]').innerHTML = `<div class="pr-sides"><div class="pr-side a"><h4>Your side <small>${a.length}</small></h4><div class="pr-row">${a.length ? a.map((id) => chip(id, 'a')).join('') : seat}</div></div>
      <div class="pr-vs">${a.length} <i>vs</i> ${b.length}</div>
      <div class="pr-side b"><h4>Against <small>${b.length}</small></h4><div class="pr-row">${b.map((id) => chip(id, 'b')).join('')}</div></div></div>
      <div class="row wrap pr-pre"><button class="btn small" data-prset="one">You, one on one</button>${whole.length > 1 ? '<button class="btn small" data-prset="all">Your whole party</button>' : ''}${d ? `<span class="pr-odds">For your side it looks: <span class="threat"><span class="tdg dg-${esc(d.id)}" title="${esc(`In fights like this, ${d.odds}.`)}">${esc(d.name)}</span></span></span>` : ''}</div>`;
    m.querySelector('[data-who]').innerHTML = `<h3>You and your party</h3><div class="pr-list">${party.map(row).join('')}</div>${rest.length ? `<h3>Your people here</h3><div class="pr-list">${rest.map(row).join('')}</div>` : ''}`;
    m.querySelector('[data-prgo]').disabled = m.querySelector('[data-prauto]').disabled = !a.length;
    m.querySelectorAll('[data-prface]').forEach((s) => {
      const f = F.get(s.dataset.prface), cv = document.createElement('canvas'); cv.className = 'coop-face';
      s.appendChild(cv);
      if (!addFace(cv, () => (f.c ? modelForChar(f.c) : modelForNPC(recordOf(g.S, f.id))), f.id, { big: s.classList.contains('big') })) cv.remove(); else s.classList.add('has-face');
    });
    ui.bind(m, '[data-prout]', (x) => { a = a.filter((id) => id !== x.prout); b = b.filter((id) => id !== x.prout); tap(); });
    ui.bind(m, '[data-prto]', (x) => {
      const id = x.id, to = x.prto, on = (to === 'a' ? a : b).includes(id);
      a = a.filter((k) => k !== id); b = b.filter((k) => k !== id);
      if (!on) (to === 'a' ? a : b).push(id);
      tap();
    });
    ui.bind(m, '[data-prset]', (x) => { a = x.prset === 'all' ? whole.slice() : ['player']; b = [who]; tap(); });
  };
  const tap = () => { g.sfx?.('click'); draw(); };
  const go = (auto) => { ui.close(true); const err = PRAC.startPractice(g, who, a, b, { auto }); if (err) ui.toast(err); };
  ui.bind(m, '[data-prgo]', () => go(false));
  ui.bind(m, '[data-prauto]', () => go(true));
  ui.bind(m, '[data-prback]', () => {
    const ent = g.entities.npc?.get(who), n = g.S.npcs[who];
    if (g.S.party.includes(who)) ui.openDialogue(g.dialogueFor('companion', { id: who }));
    else if (n && ent) ui.openDialogue(g.dialogueFor('npc', { npc: n, ent }));
    else ui.close();
  });
  draw();
}
