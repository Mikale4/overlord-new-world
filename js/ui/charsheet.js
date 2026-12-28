// The Character page (menu → Character → Character): who you are as a picture and as bars, not as a wall of numbers.
//   - the people of yours to look at, as little live faces along the top (★: a level or points waiting)
//   - a card of the one chosen: their bust, name, race, level, build, karma and XP, and their HP, MP and SP
//   - the six attributes and every battle stat as bars, each as long as the stat is strong for anyone (a level-100
//     master of it fills the bar), glowing, then shining, then burning as it nears the top. A bar shows no number:
//     tap (or hold) it and a card says the number, what passives add to it, and what it does
//   - the weapon, the off hand and the casting as small cards that open the same way
//   - the long lists (spells and skills, passives at work, classes, traits, personality, deeds and crafts) as boxes
//     that open one at a time below, each with a search or a fold where it is long
// The level-up choice, the Codexes, the Fall and the dice rows stay in the open: they are things to do.
import { suitHTML } from './suit.js';
import { el, esc, $ } from './dom.js';
import { icon, abilityIcon } from './icons.js';
import { addFace } from '../render/faces.js';
import { modelForChar } from '../game/entities.js';
import * as CH from '../rpg/character.js';
import { whoIs } from '../data/follows.js';
import { RACES } from '../data/races.js';
import { CLASSES, DEED_NAMES } from '../data/classes.js';
import { ABILITIES } from '../data/abilities.js';
import { traitText } from './abtext.js';
import { openGoal } from './goalpick.js';
import { MONSTERS, monsterKind } from '../data/monsters.js';
import * as PER from '../data/personality.js';
import { OVERHAUL } from '../data/overhaul.js';
import { CLASS_TRAITS, TRAITS, HAND_TRAITS } from '../rpg/traits.js';
import { clamp } from '../core/math.js';

// How full a bar is: v against what a level-100 master of it has (cap), on a curve (pw < 1 lifts the low end, so a
// beginner's bar is not an empty sliver)
export const fillOf = (v, cap, pw = 0.8) => clamp(Math.pow(Math.max(0, v || 0) / cap, pw), 0, 1);
// 0 plain, 1 lit, 2 glowing, 3 shining (a sheen runs along it), 4 burning (embers, a hot edge)
export const tierOf = (f) => (f >= 0.9 ? 4 : f >= 0.75 ? 3 : f >= 0.55 ? 2 : f >= 0.35 ? 1 : 0);
const N = (v) => Math.round(v).toLocaleString('en-US');

export const ATTR_INFO = {
  str: { ic: 'axe', fam: 'might', d: 'Weapon damage with most melee weapons (a finesse weapon uses the better of Strength and Dexterity).' },
  dex: { ic: 'bow', fam: 'swift', d: 'Accuracy, Evasion, Speed and critical chance; damage with ranged and finesse weapons; a little SP.' },
  con: { ic: 'heart', fam: 'life', d: 'HP, more of it with every level; SP, Defence and Fortitude.' },
  int: { ic: 'book', fam: 'arcane', d: 'Arcane spell power, and the aim of arcane magic. Weapon damage with a staff, and with a sword in Rimuru\'s hands.' },
  wis: { ic: 'eye', fam: 'holy', d: 'Magic defence, Healing power and Nature power; the aim of divine and nature magic.' },
  cha: { ic: 'crown', fam: 'fate', d: 'Presence: what a Bard\'s songs and a Spiritualist\'s worship work with. Weapon damage with a Bard\'s instrument.' },
};
const ATTR_CAP = 120;
// The battle stats as bars. v: the number the bar measures; txt: how the card says it; show: whether this one has it
export const STATS = [
  { k: 'hit', n: 'Damage', ic: 'sword', fam: 'might', cap: 85, pw: 0.7, v: (d, h) => (h[0] + h[1]) / 2, txt: (d, h) => `${h[0]}–${h[1]}`, sub: (d) => `${d.dtype} damage a blow`, d: 'What a plain blow of your weapon deals, before the target\'s Defence.' },
  { k: 'def', n: 'Defence', ic: 'shield', fam: 'guard', cap: 70, pw: 0.7, d: 'Taken off every physical blow you are dealt.' },
  { k: 'mdef', n: 'Magic defence', ic: 'guard', fam: 'arcane', cap: 100, pw: 0.7, d: 'Taken off spells cast at you, and makes them likelier to miss.' },
  { k: 'acc', n: 'Accuracy', ic: 'target', fam: 'swift', cap: 230, pw: 1, d: 'How surely your blows land: the chance to hit is your Accuracy less the target\'s Evasion (never under 5% or over 98%).' },
  { k: 'eva', n: 'Evasion', ic: 'run', fam: 'swift', cap: 100, pw: 0.8, d: 'Taken off the Accuracy of every blow aimed at you, and a little off spells.' },
  { k: 'crit', n: 'Critical', ic: 'star', fam: 'fate', cap: 50, pw: 0.8, txt: (d) => `${Math.round(d.crit)}%`, sub: (d) => `a critical hit deals ×${d.critMult}`, d: 'The chance that a blow is a critical hit.' },
  { k: 'speed', n: 'Speed', ic: 'fast', fam: 'swift', cap: 110, pw: 0.8, d: 'How soon your turn comes round in battle.' },
  { k: 'move', n: 'Move', ic: 'boot', fam: 'swift', cap: 8, pw: 1, d: 'How many squares you can move in a turn.' },
  { k: 'matk', n: 'Spell power', ic: 'spark', fam: 'arcane', cap: 170, pw: 0.7, show: (d) => d.maxMp > 0, d: 'The strength of arcane spells: Intelligence and arcane caster levels.' },
  { k: 'heal', n: 'Healing power', ic: 'heart', fam: 'holy', cap: 230, pw: 0.7, show: (d) => d.maxMp > 0, d: 'The strength of healing and of divine spells: Wisdom and divine caster levels.' },
  { k: 'natk', n: 'Nature power', ic: 'leaf', fam: 'holy', cap: 170, pw: 0.7, show: (d) => d.cast.nature > 0, d: 'The strength of nature spells: Wisdom and nature caster levels.' },
  { k: 'worship', n: 'Worship power', ic: 'sun', fam: 'holy', cap: 170, pw: 0.7, show: (d) => d.worship > 0, d: 'What a Spiritualist\'s prayers and chants work with: 60% of Healing power and 60% of Presence.' },
  { k: 'pres', n: 'Presence', ic: 'note', fam: 'fate', cap: 170, pw: 0.7, show: (d, c) => d.worship > 0 || CH.bardLevels(c) > 0, d: 'What a Bard\'s songs and a Spiritualist\'s worship work with: Charisma, level and Bard levels.' },
  { k: 'patk', n: 'Technique', ic: 'gear', fam: 'might', cap: 120, pw: 0.7, d: 'How well your weapon techniques stun, bleed, knock down and the like: your weapon\'s attribute and your battle training.' },
  { k: 'fort', n: 'Fortitude', ic: 'guard', fam: 'guard', cap: 85, pw: 0.7, d: 'Resistance to being stunned, poisoned, knocked down or bled: Constitution and level.' },
  { k: 'regen', n: 'Regeneration', ic: 'drop', fam: 'life', cap: 0.1, pw: 0.7, show: (d) => d.regen > 0, txt: (d) => `${Math.round(d.regen * 1000) / 10}%`, sub: () => 'of HP back every turn', d: 'HP that comes back by itself, every turn of a battle.' },
  { k: 'counter', n: 'Counter', ic: 'back', fam: 'might', cap: 0.6, pw: 0.8, show: (d) => d.counter > 0, txt: (d) => `${Math.round(d.counter * 100)}%`, sub: () => 'chance to strike back', d: 'The chance to strike back at whoever hits you.' },
  { k: 'killHeal', n: 'Bloodthirst', ic: 'skull', fam: 'life', cap: 0.5, pw: 0.8, show: (d) => d.killHeal > 0, txt: (d) => `${Math.round(d.killHeal * 100)}%`, sub: () => 'of HP back on a kill', d: 'HP regained whenever you fell a foe.' },
];
const VITALS = [
  { k: 'maxHp', n: 'HP', cur: 'hp', ic: 'heart', fam: 'life', cap: 3600, pw: 0.5, d: 'Health. At none, you fall.' },
  { k: 'maxMp', n: 'MP', cur: 'mp', ic: 'drop', fam: 'mana', cap: 3600, pw: 0.5, d: 'Mana: what spells cost.' },
  { k: 'maxSp', n: 'SP', cur: 'sp', ic: 'bolt', fam: 'stam', cap: 480, pw: 0.6, d: 'Stamina: what weapon arts and martial skills cost.' },
];

// One bar: no number on it, only how full it is (f) and how strong (its tier, by its own size)
function barHTML(key, name, ic, fam, f, tier, extra = '') {
  return `<button type="button" class="sbar fam-${fam} t${tier}" data-stat="${key}" style="--f:${f.toFixed(3)}" title="${esc(name)}: tap for the number">
    <span class="sb-ic">${icon(ic)}</span><span class="sb-n">${esc(name)}</span><span class="sb-tr"><i></i></span>${extra}</button>`;
}

export function installCharSheet(UI) {
  const P = UI.prototype;

  // Whose sheet: you, your party, and (on this page) the rest of your own people, each a little live face
  P.selector = function (body, all = false) {
    const S = this.g.S;
    const ids = ['player', ...S.party];
    const follower = (id) => !ids.includes(id) && S.companions[id] && (S.made?.[id] || S.guild?.members?.includes(id)) && S.npcs[id]?.alive !== false;
    if (all) { for (const id of Object.keys(S.companions)) if (follower(id)) ids.push(id); } else if (follower(this.sel)) ids.push(this.sel); // (a follower's Equipment button)
    if (!ids.includes(this.sel)) this.sel = 'player';
    if (ids.length < 2) { this.sel = 'player'; return; }
    const who = (id) => (id === 'player' ? S.player : S.companions[id]);
    const r = el('div', 'selrow selfaces', ids.map((id) => {
      const c = who(id);
      return `<button class="selc ${this.sel === id ? 'on' : ''} ${id === 'player' || S.party.includes(id) ? '' : 'away'}" data-sel="${id}" title="${esc(c.name)}${id === 'player' || S.party.includes(id) ? '' : ' (not with you)'}"><span class="selpic"><canvas></canvas><b>${esc((c.name || '?')[0])}</b></span><span class="seln">${esc(c.name)}</span>${c.pendingLevels || c.attrPoints ? `<i class="selstar">${icon('star')}</i>` : ''}</button>`;
    }).join(''));
    body.appendChild(r);
    // faces for the first few (the chosen one always): a face each is drawn every frame
    let n = 0;
    r.querySelectorAll('[data-sel]').forEach((b) => {
      const cv = b.querySelector('canvas'), c = who(b.dataset.sel);
      if ((n++ < 8 || b.classList.contains('on')) && addFace(cv, () => modelForChar(c), c.id || b.dataset.sel)) b.classList.add('lit'); else cv.remove();
    });
    this.bind(r, '[data-sel]', (d) => { this.sel = d.sel; this.renderTab(); });
  };

  // A small card by what was tapped: what o.html says. Tapping anywhere else, Escape or the right button closes it.
  P.statPop = function (anchor, html, fam = '') {
    this.root.querySelector('.statpop')?.remove();
    const p = el('div', `statpop fam-${fam}`);
    p.innerHTML = html;
    this.root.appendChild(p);
    const a = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    const below = a.bottom + 8 + h < innerHeight - 6;
    p.style.left = `${clamp(a.left + a.width / 2 - w / 2, 6, innerWidth - w - 6)}px`;
    p.style.top = `${below ? a.bottom + 8 : Math.max(6, a.top - h - 8)}px`;
    p.classList.add(below ? 'down' : 'up');
    const off = (e) => { if (!p.isConnected) { removeEventListener('pointerdown', off, true); return; } if (e.button === 2) return; /* the right button is Back: goBack closes it, one step */ if (!p.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) { p.remove(); removeEventListener('pointerdown', off, true); } };
    setTimeout(() => addEventListener('pointerdown', off, true), 0);
    return p;
  };

  P.tab_char = function (body) {
    this.selector(body, true);
    const g = this.g, c = this.charSel(), A = CH.effAttrs(c), L = CH.totalLevel(c);
    g.saviorSync(c); // World Savior as it has grown, whoever holds it
    // (out in daylight right now, for you and whoever travels with you: a vampire's sheet shows the sunlight weakness
    // and the lowered damage and defence, as a fight here would start)
    let sun = false;
    try { sun = (g.mode === 'menu' || g.mode === 'explore') && (c === g.S?.player || (g.S?.party || []).includes(c.id)) && !!g.battleCtx().sun; } catch { /* not out in the world */ }
    const d = CH.derived(c, sun ? { sun } : {});
    // a monster in your service (Hamsuke, a beast you made) fights in its own body (game.js monsterAlly): its sheet
    // shows what it is, the stats it fights with and its kind's own attacks
    const M = c.monster && MONSTERS[c.monster], mu = M ? g.monsterAlly(c) : null;
    const ctx = { flags: g.S.flags, hasItem: (id) => CH.invCount(g.S.inv, id) > 0, ...CH.mentorsOf(g.S, c) };
    const nextXP = CH.xpToNext(L + c.pendingLevels);
    const pb = CH.passiveBreakdown(c), hit = CH.hitDamage(d, true); // as a blow lands: World Savior's growth counted
    const bon = {};
    for (const x of pb) for (const f of x.diffs) (bon[f.k] ||= []).push({ ...f, name: x.name });
    const plus = (k) => (bon[k] ? '<span class="sb-plus" title="Passives add to this"></span>' : '');
    const resist = Object.entries(d.resist || {}).filter(([, v]) => v !== 1).map(([k, v]) => ({ k, v, t: v < 0 ? 'absorbs' : v === 0 ? 'immune' : v < 1 ? `−${Math.round((1 - v) * 100)}%` : `+${Math.round((v - 1) * 100)}% weak` }));
    const stats = M ? [] : STATS.filter((s) => !s.show || s.show(d, c));
    const sval = (s) => (s.v ? s.v(d, hit) : d[s.k]);
    const kind = M ? `${monsterKind(M)} · ${M.name}` : RACES[c.race].name;
    const xpF = clamp(nextXP ? c.xp / nextXP : 0, 0, 1);

    const box = el('div', 'charsheet2');
    box.innerHTML = `
      <div class="cs-top">
        <div class="cs-card">
          <div class="cs-bust"><canvas></canvas><span class="cs-lv"><small>Lv</small>${L}</span></div>
          <div class="cs-id">
            <h2>${esc(c.name)}</h2>
            <div class="cs-sub">${esc(kind)}${(c.peak || 0) > L ? ` · ${c.pendingLevels} level${c.pendingLevels > 1 ? 's' : ''} to choose again` : ''}</div>
            <div class="cs-chips">${M ? '' : `<span class="cchip" data-info="build">${icon('scroll')} ${esc(CH.buildLabel(c))}</span>`}
              <span class="cchip karma ${c.karma > 50 ? 'good' : c.karma < -50 ? 'evil' : ''}" data-info="karma">${icon(c.karma < -50 ? 'moon' : 'sun')} ${esc(CH.karmaLabel(c.karma))}</span>
              ${M ? '' : `<span class="cchip" data-info="levels">${icon('star')} Racial ${CH.racialLevel(c)} · Job ${CH.jobLevel(c)}</span>`}</div>
            ${c.asIs ? '' : barHTML('xp', 'XP', 'star', 'xp', xpF, c.pendingLevels ? 3 : 0)}
          </div>
          <div class="cs-vitals">${VITALS.filter((v) => v.k !== 'maxMp' || d.maxMp > 0).map((v) => barHTML(v.k, v.n, v.ic, v.fam, clamp(d[v.k] ? c[v.cur] / d[v.k] : 0, 0, 1), tierOf(fillOf(d[v.k], v.cap, v.pw)), plus(v.k))).join('')}</div>
        </div>
        ${c.asIs ? '' : `<div class="cs-attrs">
          <h3>${icon('user')} Attributes${c.attrPoints ? ` <span class="cs-pts">${c.attrPoints} to spend</span>` : ''}</h3>
          ${CH.ATTRS.map((a) => { const f = fillOf(A[a], ATTR_CAP); return barHTML('a_' + a, CH.ATTR_NAMES[a], ATTR_INFO[a].ic, ATTR_INFO[a].fam, f, tierOf(f), c.attrPoints ? `<span class="sb-add" data-attr="${a}" role="button" title="Spend a point on ${esc(CH.ATTR_NAMES[a])}">+</span>` : ''); }).join('')}
        </div>`}
      </div>
      ${M ? `<div class="cs-panel">${this.monsterStats(c, M, mu)}</div>` : `
      <div class="cs-panel">
        <h3>${icon('sword')} In battle</h3>
        <div class="cs-stats">${stats.map((s) => { const f = fillOf(sval(s), s.cap, s.pw); return barHTML(s.k, s.n, s.ic, s.fam, f, tierOf(f), plus(s.k)); }).join('')}</div>
        <div class="cs-gear">
          <button class="gcard" data-gear="weapon">${icon(d.ranged ? 'bow' : d.weapon.fist ? 'fist' : 'sword')}<span><b>${esc(d.weapon.name)}</b><small>${esc(d.dtype)}${d.ranged ? ` · range ${d.range}` : ''}</small></span></button>
          ${d.offhand ? `<button class="gcard" data-gear="off">${icon('dagger')}<span><b>${esc(CH.offHit(d, true).name)}</b><small>off hand</small></span></button>` : ''}
          ${d.cast.arcane + d.cast.divine + d.cast.nature ? `<button class="gcard" data-gear="cast">${icon('spark')}<span><b>Casting</b><small>${['arcane', 'divine', 'nature'].filter((k) => d.cast[k]).map((k) => `${k} tier ${CH.maxTier(c, k)}`).join(', ')}</small></span></button>` : ''}
        </div>
        ${suitHTML(c)}
        ${resist.length || (d.immune || []).length || d.sunWeak || d.armorOver ? `<div class="cs-res">${resist.map((r) => `<span class="rchip ${r.v > 1 ? 'weak' : r.v <= 0 ? 'strong' : ''}">${esc(r.k)} <b>${esc(r.t)}</b></span>`).join('')}${(d.immune || []).map((x) => `<span class="rchip strong">${icon('guard')} immune to ${esc(x)}</span>`).join('')}${d.sunWeak ? '<span class="rchip weak" title="A vampire out in daylight: 15% less damage and defence, shown in the numbers above. A hood that hides your face, shade, a roof or nightfall ends it; in battle it is the Sunlight weakness status.">weakened in sunlight: −15% damage and defence</span>' : ''}${d.armorOver ? '<span class="rchip weak">armour beyond your training</span>' : ''}</div>` : ''}
      </div>`}`;
    body.appendChild(box);
    const bust = $('.cs-bust canvas', box);
    if (!addFace(bust, () => modelForChar(c), (c.id || 'pc') + ':sheet')) { bust.remove(); $('.cs-bust', box).classList.add('none'); }
    this.bind(box, '[data-attr]', (dd) => { CH.spendAttr(c, dd.attr); this.renderTab(); });
    this.bind(box, '[data-skill]', (dd) => this.skillPop(dd.skill, c));

    // the numbers, on a tap or a hold
    const from = (k) => (bon[k] ? `<div class="stp-from">${bon[k].map((f) => `<span>${esc(f.name)} <b>${f.v > 0 ? '+' : ''}${f.v}${f.unit === '%' ? '%' : ''}</b></span>`).join('')}</div>` : '');
    const card = (ic, name, big, sub, f, k, desc) => `<div class="stp-h">${icon(ic)} ${esc(name)}</div><div class="stp-v">${big}${sub ? `<small>${sub}</small>` : ''}</div><div class="stp-bar"><i style="width:${(f * 100).toFixed(1)}%"></i></div>${from(k)}${desc ? `<p class="stp-d">${esc(desc)}</p>` : ''}`;
    const show = (key, node) => {
      if (key === 'xp') return this.statPop(node, card('star', 'Experience', N(c.xp), ` / ${N(nextXP)}`, xpF, null, c.pendingLevels ? `${c.pendingLevels} level${c.pendingLevels > 1 ? 's' : ''} to choose, below.` : `${N(Math.max(0, nextXP - c.xp))} more to level ${L + 1}.`), 'xp');
      const v = VITALS.find((x) => x.k === key);
      if (v) return this.statPop(node, card(v.ic, v.n, N(c[v.cur]), ` / ${N(d[v.k])}`, clamp(c[v.cur] / (d[v.k] || 1), 0, 1), v.k, v.d), v.fam);
      if (key.startsWith('a_')) {
        const a = key.slice(2), m = CH.mod(A[a]), I = ATTR_INFO[a];
        // what the points spent on it add to the harm done with it (character.js TRAIN)
        const T = CH.TRAIN[a], spent = d.pts?.[a] || 0, pc = (x) => `${+(x * 100).toFixed(1)}%`;
        const more = !T || M ? '' : `<p class="stp-d">Every point you spend here makes attacks and spells that use ${CH.ATTR_NAMES[a]} deal <b>${pc(T)}</b> more damage. ${spent ? `You have spent ${spent}: <b>+${pc(spent * T)}</b>.` : 'You have spent none yet.'}</p>`;
        return this.statPop(node, card(I.ic, CH.ATTR_NAMES[a], A[a], ` · modifier ${m >= 0 ? '+' : ''}${m}`, fillOf(A[a], ATTR_CAP), null, I.d) + more, I.fam);
      }
      const s = STATS.find((x) => x.k === key);
      if (s) return this.statPop(node, card(s.ic, s.n, s.txt ? s.txt(d, hit) : N(sval(s)), s.sub ? ` · ${esc(s.sub(d))}` : '', fillOf(sval(s), s.cap, s.pw), s.k, s.d) + (s.k === 'hit' && d.saviorK !== 1 ? `<p class="stp-d">World Savior: every blow it has landed makes the whole blow stronger (×${+d.saviorK.toFixed(2)}).</p>` : ''), s.fam);
    };
    this.bind(box, '[data-stat]', (dd, n) => show(dd.stat, n));
    this.hold(box, '[data-stat]', (dd, n) => show(dd.stat, n));
    const info = { build: () => `<div class="stp-h">${icon('scroll')} Build</div><p>${esc(CH.buildLabel(c))}</p><p class="stp-d">Racial levels ${CH.racialLevel(c)} · Job levels ${CH.jobLevel(c)}</p>`,
      karma: () => `<div class="stp-h">${icon('sun')} Karma</div><div class="stp-v">${c.karma}<small> · ${esc(CH.karmaLabel(c.karma))}</small></div><p class="stp-d">From −500 to +500: what you have done, good or evil.</p>`,
      levels: () => `<div class="stp-h">${icon('star')} Levels</div><div class="stp-v">${L}</div><p class="stp-d">Racial levels ${CH.racialLevel(c)} · Job levels ${CH.jobLevel(c)}${M ? '' : ` · ${esc(CH.buildLabel(c))}`}</p>` };
    this.bind(box, '[data-info]', (dd, n) => this.statPop(n, info[dd.info]()));
    this.bind(box, '[data-gear]', (dd, n) => {
      if (dd.gear === 'weapon') this.statPop(n, `<div class="stp-h">${icon('sword')} ${esc(d.weapon.name)}</div><div class="stp-v">${hit[0]}–${hit[1]}<small> ${esc(d.dtype)}</small></div>${from('hit')}<p class="stp-d">${d.ranged ? `Shoots, range ${d.range}${bon.range ? ` (${bon.range.map((f) => `${esc(f.name)} +${f.v}`).join(', ')})` : ''}.` : 'In reach of the square next to you.'}${d.weapon.fist ? ` Fists ${d.weapon.fist[0]}–${d.weapon.fist[1]}${d.weapon.bonus ? `, + ${esc(d.weapon.name)} ${d.weapon.bonus[0]}–${d.weapon.bonus[1]}` : ''}.` : ''}${d.saviorK !== 1 ? ` World Savior ×${+d.saviorK.toFixed(2)}.` : ''}</p>`, 'might');
      else if (dd.gear === 'off') { const o = CH.offHit(d, true); this.statPop(n, `<div class="stp-h">${icon('dagger')} ${esc(o.name)}</div><div class="stp-v">${o.dmg[0]}–${o.dmg[1]}<small> ${esc(o.dtype)}</small></div><p class="stp-d">Two-Weapon Fighting: every plain Attack strikes again with this, and every hit of a weapon skill carries its added damage and on-hit effects. Accuracy ${Math.round(o.acc)}, critical ${Math.round(o.crit)}%${o.grownK !== 1 ? `, World Savior ×${+o.grownK.toFixed(2)}` : ''}.${d.offhand.master ? '' : ' Half the damage bonus, −10 accuracy.'}</p>`, 'might'); }
      else this.statPop(n, `<div class="stp-h">${icon('spark')} Casting</div>${['arcane', 'divine', 'nature'].filter((k) => d.cast[k]).map((k) => `<p><b>${k[0].toUpperCase() + k.slice(1)}</b>: caster level ${d.cast[k]}, spells up to tier ${CH.maxTier(c, k)}</p>`).join('')}<p class="stp-d">A spell's tier needs that many caster levels of its kind.</p>`, 'arcane');
    });

    // Level up
    if (c.pendingLevels > 0) {
      const lv = el('div', 'levelup'); lv.dataset.focus = 'levelup';
      const ch = CH.levelChoices(c, ctx);
      lv.innerHTML = `<h3>${icon('star')} ${(c.peak || 0) > L ? `Choose level ${L + 1} again <small>(${c.pendingLevels} to choose${c.regain > 0 ? `, ${c.regain >= c.pendingLevels ? 'none needs a mentor' : `the next ${c.regain} without a mentor`}` : ''}) — choose a class</small>` : `Advance to level ${L + 1} <small>(${c.pendingLevels} pending) — choose a class</small>`}</h3>
        <p class="muted hold-hint">Tap a class to take the level on its badge. Hold it, or tap its i, to see what every level teaches.</p>
        ${this.classGroups(c, ch)}`;
      body.appendChild(lv);
      this.classTiles(lv, c, ch);
    }
    this.charDeeds(body, c, L);

    // The long lists, as boxes: one opens at a time, below them
    const act = CH.actives(c).filter((id) => id !== 'attack'), pas = CH.passives(c);
    const own = M ? [...new Set(M.abilities || [])].filter((id) => ABILITIES[id]) : [];
    const tr = M ? [] : [...new Set(Object.keys(c.classes).flatMap((k) => CLASS_TRAITS[k] || []))].filter((t) => !(CH.noHands(c) && HAND_TRAITS.has(t)));
    const gt = M ? '' : this.gearPerksHTML(c);
    const deeds = Object.entries(c.deeds || {});
    const boxes = [
      { id: 'skills', ic: 'spark', n: M ? 'How it fights' : 'Spells & skills', count: new Set([...own, ...act, ...pas]).size },
      { id: 'passives', ic: 'flame', n: 'Passives', count: pb.filter((x) => x.active).length, of: pb.length, hide: M || !pb.length },
      { id: 'classes', ic: 'crown', n: 'Classes', count: Object.keys(c.classes).length, hide: M },
      { id: 'traits', ic: 'shield', n: 'Battle traits', count: tr.length + (gt ? 1 : 0), hide: M || !(tr.length || gt) },
      { id: 'persona', ic: 'chat', n: 'Personality', count: (c.traits || []).length, hide: !(c.traits?.length || c.personality || c.bio) },
      { id: 'deeds', ic: 'banner', n: 'Deeds & crafts', count: deeds.length },
    ].filter((b) => !b.hide);
    if (!boxes.some((b) => b.id === this.cbox)) this.cbox = null;
    const shelf = el('div', 'cboxes');
    shelf.innerHTML = `<div class="cbox-row">${boxes.map((b) => `<button class="cbox ${this.cbox === b.id ? 'on' : ''}" data-cbox="${b.id}">${icon(b.ic)}<span><b>${esc(b.n)}</b><small>${b.of != null ? `${b.count} of ${b.of} at work` : b.count}</small></span></button>`).join('')}</div><div class="cpanel"></div>`;
    body.appendChild(shelf);
    this.bind(shelf, '[data-cbox]', (dd) => { this.cbox = this.cbox === dd.cbox ? null : dd.cbox; shelf.querySelectorAll('.cbox').forEach((b) => b.classList.toggle('on', b.dataset.cbox === this.cbox)); drawBox(); });
    const panel = $('.cpanel', shelf);
    const drawBox = () => {
      panel.innerHTML = ''; panel.className = 'cpanel' + (this.cbox ? ' open' : '');
      const id = this.cbox;
      if (!id) return;
      if (id === 'skills') {
        const waits = CH.pendingSpells(c);
        panel.innerHTML = `${M ? this.monsterKit(c, M) : `<div data-abshelf></div>${waits.length ? `<p class="muted">Taught but beyond your tier: ${waits.map((w) => `<span class="pn" data-skill="${w.id}">${esc(ABILITIES[w.id].name)}</span> (tier ${w.tier}: ${w.type} caster level ${w.need}, you have ${w.have})`).join(' · ')}</p>` : ''}`}`;
        const sh = $('[data-abshelf]', panel), ownSet = new Set(own);
        if (sh) this.abShelf(sh, c, [...own.map((x) => ({ id: x, own: true })), ...act.filter((x) => !ownSet.has(x)).map((x) => ({ id: x })), ...pas.map((x) => ({ id: x, b: pb.find((y) => y.id === x) }))], { ownName: M ? `Its own (${M.name})` : null });
        this.bind(panel, '[data-cast]', (dd) => this.castFromSheet(c, dd.cast));
        if (M) this.bind(panel, '[data-skill]', (dd) => this.skillPop(dd.skill, c)); // (the kit's own lines; the shelf binds its own)
      } else if (id === 'passives') {
        panel.innerHTML = `<div class="row packbar"><input type="search" data-pq placeholder="Search passives" value="${esc(this.pq || '')}"><small class="muted">Already counted in the bars above. Tap one for all of it.</small></div><div class="pchips"></div>`;
        const list = $('.pchips', panel);
        const draw = () => {
          const q = (this.pq || '').toLowerCase();
          const xs = pb.filter((x) => !q || (x.name + ' ' + (CH.passiveEffectText(x) || '') + ' ' + (x.why || '')).toLowerCase().includes(q));
          list.innerHTML = xs.map((x) => `<button class="pchip ${x.active ? '' : 'off'}" data-skill="${x.id}"><b>${esc(x.name)}</b><small>${x.active ? esc(CH.passiveEffectText(x) || 'active') : `off — ${esc(x.why)}`}</small></button>`).join('') || '<p class="muted">Nothing here matches.</p>';
          this.bind(list, '[data-skill]', (dd) => this.skillPop(dd.skill, c));
        };
        $('[data-pq]', panel).addEventListener('input', (e) => { this.pq = e.target.value; draw(); });
        draw();
      } else if (id === 'classes') {
        const held = Object.keys(c.classes).map((k) => ({ ...CH.classStatus(c, k, ctx), hidden: false })), rest = CH.levelChoices(c, ctx).filter((s) => !s.cur);
        panel.innerHTML = `${this.uniqueHTML(c)}${this.callingHTML(c)}<p class="muted hold-hint">Tap a class to see what every level of it teaches.</p><div data-held>${this.classGroups(c, held, true)}</div>
          <details data-more><summary>All classes and requirements</summary></details>`;
        this.bind(panel, '[data-skill]', (dd) => this.skillPop(dd.skill, c));
        this.classTiles($('[data-held]', panel), c, held);
        const more = $('[data-more]', panel); // (drawn when it is opened: a picture each)
        more.addEventListener('toggle', () => { if (!more.open || $('.ctiles', more)) return; const w = el('div'); w.innerHTML = this.classGroups(c, rest, true); more.appendChild(w); this.classTiles(w, c, rest); });
      } else if (id === 'traits') {
        panel.innerHTML = `<div class="traitlist">${tr.map((t) => `<div><b>${esc(TRAITS[t].name)}</b> ${esc(traitText(t, c))}</div>`).join('')}${gt}</div>`;
        this.bind(panel, '[data-skill]', (dd) => this.skillPop(dd.skill, c));
      } else if (id === 'persona') {
        panel.innerHTML = `${(c.traits || []).map((t) => `<p><b>${esc(PER.PERSONA[t]?.name || t)}.</b> ${esc(PER.PERSONA[t]?.desc || '')}</p>`).join('')}${c.personality ? `<p class="muted">${esc(c.personality)}</p>` : ''}${c.bio ? `<p class="muted">${esc(c.bio)}</p>` : ''}`;
      } else if (id === 'deeds') {
        const sk = Object.entries(CH.SKILLS);
        panel.innerHTML = `<h4>Deeds</h4><div class="tally">${deeds.map(([k, v]) => `<span><b>${N(v)}</b>${esc(DEED_NAMES[k] || k)}</span>`).join('') || '<span class="muted">Nothing of note yet.</span>'}</div>
          <h4>Crafts &amp; skills</h4><div class="cs-crafts">${sk.map(([k, n]) => { const v = Math.floor(c.skills?.[k] || 0), f = fillOf(v, 100, 1); return barHTML('sk_' + k, n, 'anvil', 'fate', f, tierOf(f)); }).join('')}</div>`;
        const show2 = (dd, n) => { const k = dd.stat.slice(3), v = Math.floor(c.skills?.[k] || 0); this.statPop(n, `<div class="stp-h">${icon('anvil')} ${esc(CH.SKILLS[k])}</div><div class="stp-v">${v}<small> / 100</small></div>`, 'fate'); };
        this.bind(panel, '[data-stat]', show2);
      }
    };
    drawBox();
  };

  // The things to do with the sheet's owner: the Codexes, the Fall, the dice
  P.charDeeds = function (body, c, L) {
    const g = this.g;
    // Someone you made: an end goal, and the levels chosen toward it (goalpick.js)
    if (g.canHaveGoal(c) && (CH.canChooseAnew(c) || c.pendingLevels > 0)) {
      const cx = el('div', 'row'), why = g.goalErr(c), to = [c.goal?.job, c.goal?.race].filter(Boolean).map((k) => CH.className(k, c)).join(' and ');
      cx.innerHTML = `<button class="btn primary" data-endgoal ${why ? 'disabled' : ''}>Set an end goal for ${esc(c.name)}</button><small class="muted">${why ? esc(why) : `${to ? `Now: ${esc(to)}. ` : ''}Pick their true awakenings, and ${CH.canChooseAnew(c) ? 'all of their levels are chosen again toward them. Free, once.' : 'the levels they have waiting go toward them.'}`}</small>`;
      body.appendChild(cx);
      this.bind(cx, '[data-endgoal]', () => openGoal(this, c));
    }
    // Someone who came with levels of their own (the class tree): the classes chosen again, once, free
    if (CH.canChooseAnew(c)) {
      const cx = el('div', 'row'), near = g.canReachFollower(c);
      cx.innerHTML = `<button class="btn" data-anew ${near ? '' : 'disabled'}>Choose ${esc(c.name)}'s classes yourself</button><small class="muted">${near ? 'Free, once: all of their levels are given back to choose again.' : `${esc(c.name)} is not with you.`}</small>`;
      body.appendChild(cx);
      this.bind(cx, '[data-anew]', () => this.choice(`Take back all ${L} of ${c.name}'s levels (${CH.buildLabel(c)}) and choose each one yourself? They keep their level, their gear and what they have learned. This can be done once.`, [
        { label: 'Choose them all', fn: () => { const err = g.chooseAnew(c); if (err) this.toast(err, 4000); else this.sel = Object.keys(g.S.companions).find((id) => g.S.companions[id] === c) || 'player'; this.menuTab = 'char'; this.backToMenu(); } },
        { label: 'Leave them as they are', fn: () => { this.menuTab = 'char'; this.backToMenu(); } },
      ]));
    }
    // The Codex of Unmaking, read to whoever this is
    if (L && CH.invCount(g.S.inv, 'codex_unmaking')) {
      const cx = el('div', 'row');
      const near = g.canReachFollower(c);
      cx.innerHTML = `<button class="btn" data-unmake ${near ? '' : 'disabled'}>Read the Codex of Unmaking ${c === g.S.player ? 'yourself' : 'to ' + esc(c.name)}</button>${near ? '' : `<small class="muted">${esc(c.name)} is not with you.</small>`}`;
      body.appendChild(cx);
      this.bind(cx, '[data-unmake]', () => this.confirmUnmake(c));
    }
    // The Page of Unmaking: the latest level of one class
    if (L && CH.invCount(g.S.inv, 'page_unmaking')) {
      const cx = el('div', 'row'), near = g.canReachFollower(c), n = CH.invCount(g.S.inv, 'page_unmaking');
      cx.innerHTML = `<button class="btn" data-unone ${near ? '' : 'disabled'}>Take back one class level</button><small class="muted">${near ? `Page of Unmaking: ${n} left.` : `${esc(c.name)} is not with you.`}</small>`;
      body.appendChild(cx);
      this.bind(cx, '[data-unone]', () => this.openUnmakeOne(c));
    }
    // The Codex of Rebirth: another race, and every level chosen again
    if (CH.invCount(g.S.inv, 'codex_rebirth') && !c.monster && !c.form && !c.beast && !c.preset && !c.canon && !c.predation) {
      const cx = el('div', 'row');
      const near = g.canReachFollower(c);
      cx.innerHTML = `<button class="btn" data-rebirth ${near ? '' : 'disabled'}>Read the Codex of Rebirth ${c === g.S.player ? 'yourself' : 'to ' + esc(c.name)}</button>${near ? '' : `<small class="muted">${esc(c.name)} is not with you.</small>`}`;
      body.appendChild(cx);
      this.bind(cx, '[data-rebirth]', () => this.confirmRebirth(c));
    }
    // Rimuru's two shapes, for a player who is him (sim/asguest.js; one who travels with you is asked: game/dialogue.js)
    if (c === g.S.player && whoIs(c) === 'rimuru' && CH.totalLevel(c) >= 5) {
      const sx = el('div', 'row'), slime = c.preset === 'rimuru';
      sx.innerHTML = `<button class="btn" data-shape>${slime ? 'Take your human shape' : 'Go back to being a slime'}</button><small class="muted">${slime ? 'Towns take you for a monster as you are.' : 'Towns take you for a human as you are, and for a monster as a slime.'}</small>`;
      body.appendChild(sx);
      this.bind(sx, '[data-shape]', () => { g.switchShape(); this.renderTab(); });
    }
    // The Fall (rpg/character.js fall): an angel whose karma has sunk to −150 may fall, whenever it chooses
    if (c === g.S.player && CH.canFall(c)) {
      const cx = el('div', 'row');
      cx.innerHTML = `<button class="btn" data-fall>Fall from heaven</button><small class="muted">Your karma is ${c.karma}: heaven no longer holds you.</small>`;
      body.appendChild(cx);
      this.bind(cx, '[data-fall]', () => g.offerFall(true));
    }
    // A Bard's skills the dice picked (before Bards chose, or made at a higher level): choose each, once
    const unch = CH.unrolledSlots(c).length ? [] : CH.unchosenSlots(c);
    if (unch.length) {
      const ro = el('div', 'row');
      const toward = OVERHAUL && c.goal && !c.goal.own; // (picked for them to suit their end goal: rpg/goals.js)
      ro.innerHTML = toward ? `<button class="btn" data-choosedice>Go through the ${unch.length} skill${unch.length > 1 ? 's' : ''} picked for ${esc(c.name)}</button><small class="muted">They were picked to suit the end goal. Keep each one or take another of its three, once.</small>` : `<button class="btn" data-choosedice>Choose the ${unch.length} ${OVERHAUL ? '' : esc(CLASSES[unch[0][0]].name) + ' '}skill${unch.length > 1 ? 's' : ''} ${OVERHAUL ? 'nobody has chosen yet' : 'the dice picked'}</button><small class="muted">${OVERHAUL ? 'What a level teaches is chosen from three. These were filled in: choose each once.' : 'A Bard chooses what each level teaches. These were rolled: choose each once.'}</small>`;
      body.appendChild(ro);
      this.bind(ro, '[data-choosedice]', () => this.chooseDiceSlots(c));
    }
    // Levels taken before skills were rolled: roll them all, once, if the player wants to
    const old = CH.unrolledSlots(c);
    if (old.length) {
      const ro = el('div', 'row');
      ro.innerHTML = `<button class="btn" data-rollold>Roll the ${old.length} skill${old.length > 1 ? 's' : ''} learned before rolls</button><small class="muted">Every skill and passive a class teaches is now a roll among three. ${esc(c.isPlayer ? 'Yours' : c.name + '\'s')} from before keep the class's own unless rolled, once, here. It cannot be undone.</small>`;
      body.appendChild(ro);
      this.bind(ro, '[data-rollold]', () => { const rs = CH.rollOld(c); g.sfx('levelup'); if (rs.length) this.rollPop(c, rs, 'Every class level from before', () => {}); this.renderTab(); });
    }
  };
}
