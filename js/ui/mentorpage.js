// The Mentors page (Adventure > Mentors) and their marks on the maps: everyone you have heard of who teaches a class,
// where to find them and when, how far they trust you, and what comes next (game/mentortalk.js roll). Only with the
// class overhaul on.
import { el, esc, $ } from './dom.js';
import { icon } from './icons.js';
import { addFace } from '../render/faces.js';
import { modelForNPC } from '../game/entities.js';
import { roll } from '../game/mentortalk.js';
import { MENTORS, classOf } from '../data/mentors.js';
import { TREE_CLASSES } from '../data/tree.js';
import { TALK_AT, FRIEND_AT } from '../sim/mentors.js';
import { REGIONS } from '../data/regions.js';

const KIND = (id) => { const T = TREE_CLASSES[classOf(id)]?.tree; return T?.side === 'race' ? 'race' : T?.step === 'base' ? 'base' : 'adv'; };
const KIND_NAME = { base: 'Base job', adv: 'Advancement', race: 'Racial line' };
export const MENTOR_COL = { base: '#8fd0ff', adv: '#ffc86a', race: '#d0a0ff' };
const FILTERS = [['all', 'All'], ['now', 'Something to do'], ['new', 'Not met yet'], ['done', 'Taught you']];
const NOW = new Set(['broken', 'quest', 'test', 'cold']);
const pass = { all: () => true, now: (m) => NOW.has(m.at), new: (m) => m.at === 'heard', done: (m) => m.taught };
const ORDER = { test: 0, broken: 0.5, quest: 1, cold: 2, tomorrow: 3, heard: 4, wait: 5, lack: 6, barred: 7, refuse: 8, never: 8.5, done: 9 };
const chip = (m) => (m.lost ? 'Lost' : { test: 'Ready to test you', quest: 'Has an errand', broken: 'Needs your help', cold: 'Wants to know you better', tomorrow: 'Test again tomorrow', heard: 'Not met yet', wait: 'More to teach later', lack: 'Not yet', barred: 'Closed to you', never: 'Will never teach you', refuse: 'Turned you away', done: 'Taught you all' }[m.at]);

export function installMentorPage(UI) {
  UI.prototype.tab_mentors = function (body) {
    const g = this.g, all = roll(g).sort((a, b) => (a.lost ? 1 : 0) - (b.lost ? 1 : 0) || (ORDER[a.at] ?? 5) - (ORDER[b.at] ?? 5) || a.name.localeCompare(b.name));
    const f = this.mentorF ||= 'all', xs = all.filter(pass[f]);
    body.innerHTML = `<div class="row packbar"><h3 class="ph">Mentors <small>${all.length} heard of, ${all.filter((m) => m.at !== 'heard').length} met</small></h3></div>
      ${all.length ? `<div class="row mtfil">${FILTERS.map(([k, n]) => `<button class="btn mini ${k === f ? 'on' : ''}" data-mf="${k}">${n} <small>${all.filter(pass[k]).length}</small></button>`).join('')}</div>` : ''}
      <div class="mtgrid">${xs.map((m) => `<button class="mtcard k-${KIND(m.id)} ${m.lost ? 'lost' : ''}" data-mt="${m.id}">
        <span class="mtface"><canvas></canvas><b>${esc(m.name.replace(/^(Captain|Elder|Mother|Old) /, '')[0])}</b></span>
        <span class="mtinfo"><b>${esc(m.name)}</b><em>${esc(m.cls)}</em><small>${esc(m.where)}</small>
        <span class="mtbar" style="--v:${Math.max(0, Math.min(100, m.trust || 0))}"><i></i><u style="left:${TALK_AT}%"></u><u style="left:${FRIEND_AT}%"></u></span>
        <span class="mtchip at-${m.lost ? 'lost' : m.at}">${m.taught && m.at !== 'done' ? icon('check') : ''}${esc(chip(m))}</span></span></button>`).join('')}</div>
      ${xs.length ? '' : `<p class="muted">${all.length ? 'Nobody here.' : 'You have not heard of anyone who teaches yet. Ask the people you meet who could teach you something: everybody knows somebody.'}</p>`}`;
    this.bind(body, '[data-mf]', (d) => { this.mentorF = d.mf; this.renderTab(); });
    let k = 0;
    body.querySelectorAll('[data-mt]').forEach((t) => { const m = all.find((x) => x.id === t.dataset.mt), cv = $('canvas', t); if (k++ < 18 && m.npc && m.at !== 'heard' && addFace(cv, () => modelForNPC(m.npc), m.npc.id)) t.classList.add('lit'); else cv.remove(); });
    this.bind(body, '[data-mt]', (d, node) => {
      const m = all.find((x) => x.id === d.mt), here = m.map === (g.city?.region || 'land');
      this.statPop(node, `<div class="stp-h">${icon('user')} ${esc(m.name)}</div><div class="stp-v">${esc(m.cls)}</div>
        <p class="stp-d">${esc(m.where)}${m.map !== 'land' ? (REGIONS[m.map] ? ` (${esc(REGIONS[m.map].name)})` : '') : m.x != null ? `, at ${Math.round(m.x)}, ${Math.round(m.z)}` : ''}.${m.hours ? ` Usually to be found there ${esc(m.hours)}.` : ''}</p>
        ${m.lost ? `<p class="warn">${esc(m.lost.why || 'Gone.')}</p>` : `<p>${esc(m.next)}.</p>`}
        <div class="stp-from"><span>${KIND_NAME[KIND(m.id)]}</span>${m.trust != null ? `<span>Trust <b>${m.trust}</b></span>` : ''}${m.wake != null ? `<span>Awakening <b>${m.wake ? 'taught' : 'not yet'}</b></span>` : ''}</div>
        ${here && m.x != null ? '<p class="muted">Marked on your map.</p>' : ''}`, 'fate');
    });
  };
}

// Their marks on a map: a small star in the colour of what they teach; those with something for you to do are larger.
// at(x, z): where that is on the canvas; u: one CSS pixel in its units; label(name, x, y): optional.
export function mentorMarks(g, ctx, sc, u, region, label = null) {
  for (const m of roll(g)) {
    if (m.map !== region || m.x == null || m.lost || m.at === 'done' || m.at === 'never') continue;
    const x = m.x * sc, y = m.z * sc, r = (NOW.has(m.at) ? 7 : 5.5) * u;
    ctx.fillStyle = MENTOR_COL[KIND(m.id)]; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.4 * u; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath(); ctx.stroke(); ctx.fill();
    if (label) { ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * u; label(m.name, x, y); }
  }
}
export const mentorLegend = (g, region) => {
  const n = roll(g).filter((m) => m.map === region && m.x != null && !m.lost && m.at !== 'done' && m.at !== 'never').length;
  return n ? el('p', 'muted', `Stars: ${n === 1 ? 'the mentor' : `${n} mentors`} you know of here (<span style="color:${MENTOR_COL.base}">base jobs</span>, <span style="color:${MENTOR_COL.adv}">advancements</span>, <span style="color:${MENTOR_COL.race}">racial lines</span>). More under Adventure, Mentors.`) : null;
};
