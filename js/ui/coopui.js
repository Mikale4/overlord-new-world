import { claimWorld, restoreCheckpoint, checkpoint } from '../game/worldsession.js';
import { syncIndex, cached, entry, entryOf, forgetWorld, resumeElsewhere, mergeChars, deleteChars } from '../game/worldindex.js';
import { putKept, othersKept, whoOf, seenKept, faceOf, keptFace } from '../game/coopkeep.js';
import { modelForChar } from '../game/entities.js';
import { stays } from '../sim/asguest.js';
import { addFace } from '../render/faces.js';
// The co-op screens (game/coop.js): Online on the title (your co-op worlds, a new one, joining one by its code or
// from the list of open worlds), the bar that shows you are online, the chat, and the host's "let them in?".
import { el, esc } from './dom.js';
import { icon } from './icons.js';
import { Dir, isLocal, validCode } from '../net/link.js';
import { MAX_MEMBERS } from '../game/coop.js';
import { CLASSES } from '../data/classes.js';
import * as CH from '../rpg/character.js';
import { RACES } from '../data/races.js';
import { ITEMS } from '../data/items.js';
import { stock, tradable } from '../game/cooptrade.js';
import { SPEEDS, needed, neededFor, dawnOf } from '../game/coopvote.js';
import { ACTS, carried, KO_SHARE, PICK_SHARE } from '../game/coopaway.js';
import { termsText, priceOf, whyText, MAX_N, MAX_PER, MAX_DAYS } from '../game/coophire.js';
import { markWords, WANTED_KARMA } from '../game/coopwanted.js';
import { fmtCoins } from '../core/math.js';
import { fmtDay, fmtClock, START_TIME } from '../sim/time.js';
import * as DF from '../rpg/difficulty.js';
import { quickOffers, quickLearn } from '../game/mentortalk.js';
import { nameOf as lessonName } from '../sim/mentors.js';
import { MENTORS } from '../data/mentors.js';
import { PREVIEW } from '../data/overhaul.js';

export function installCoopUI(UI) {
  const P = UI.prototype;
  P.openTrade = function openTrade(key) {
    const g = this.g, S = g.S, C = g.coop;
    const goods = [...new Set(S.inv.map(s => s.id))].filter(id => tradable(id) && stock(S, id));
    const options = (ids, own) => ['$'].concat(ids).map(id => {
      const name = id === '$' ? 'Copper' : ITEMS[id].name;
      return `<option value="${esc(id)}">${esc(name)}${own ? ' (' + stock(S, id) + ')' : ''}</option>`;
    }).join('');
    const all = Object.keys(ITEMS).filter(tradable).sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name));
    g.mode = 'menu';
    const m = this.open('small coopmenu', `<h2>Trade with ${esc(C.nameOf(key))}</h2>
      <p class="muted">Choose copper or plain backpack items. Equipped, dyed and quest items stay with you.</p>
      <label>You give <select style="max-width:100%" data-give>${options(goods, true)}</select></label>
      <label>Amount <input type="number" min="1" value="1" data-qty></label>
      <label>You request <select style="max-width:100%" data-want><option value="">Nothing · gift</option>${options(all, false)}</select></label>
      <label hidden data-price>Amount <input type="number" min="1" value="1" data-cost></label>
      <div class="row"><button class="btn primary" data-send>Offer gift</button><button class="btn" data-close>Cancel</button></div>`);
    const find = name => m.querySelector('[data-' + name + ']');
    find('want').onchange = () => {
      find('price').hidden = !find('want').value;
      find('send').textContent = find('want').value ? 'Offer trade' : 'Offer gift';
    };
    find('send').onclick = () => {
      const give = { id: find('give').value, n: +find('qty').value }, id = find('want').value;
      const error = C.trade.offer(key, give, id ? { id, n: +find('cost').value } : null);
      if (error) return this.toast(error);
      this.close(true); this.syncMode(); this.toast('Offer sent. Waiting for an answer.');
    };
  };

  // ------------------------------------------------------------------ Online, from the title
  // Your worlds as cards: each world with a row for each character of yours in it (this device's own, the others the
  // world keeps: game/coopkeep.js, and the shared worlds of your account this device has never had:
  // game/worldindex.js), each with its own Play. opt.manage: the Manage toggle is on, and each row's Play is a Delete.
  P.openCoop = function openCoop(note = '', opt = {}) {
    if (PREVIEW) { this.toast('This is a preview: it plays alone. Online worlds open from the game itself.', 6000); return; }
    const g = this.g, C = g.coop, me = C.me(), signed = !!g.cloud?.account, manage = !!opt.manage;
    const key = me?.key;
    const here = C.worlds(), onDevice = new Set(here.map(w => w.id));
    const saves = g.listSaves().filter(s => s.meta), opts = (list) => list.map(({slot, meta}) =>
      `<option value="${slot}">${slot} · ${esc(meta.name)} · Lv ${meta.lvl} · Day ${meta.day} · ${esc(this.ago(meta.real))}</option>`).join('');
    // (a guest somebody plays as stays in the world they were made in, sim/asguest.js: not theirs to take along, though that
    // world itself can still be opened to others)
    const slots = opts(saves), movers = opts(saves.filter(({ meta }) => !meta.guest));
    // (characters made in online worlds on this device, to bring to another world or found a new one: Game.onlineChars)
    let online = [];
    try { online = g.onlineChars().filter((c) => !c.guest); } catch (e) { console.warn('Online characters:', e); }
    const onl = online.map((c, i) => `<option value="@${i}">${esc(c.world)} · ${esc(c.name)} · Lv ${c.lvl} · Day ${c.day}</option>`).join('');
    const brought = (movers && onl ? `<optgroup label="Solo saves">${movers}</optgroup><optgroup label="Online characters">${onl}</optgroup>` : movers || onl);
    const m = this.open('wide coop', `<div class="coop-head"><h2>Online co-op</h2>${signed ? `<span class="coop-me" title="Your account">${icon('user')}${esc(me.name)}</span>` : ''}</div>
      <p class="muted coop-intro">One New World with up to ${MAX_MEMBERS} friends at the same time, each with your own character.</p>
      ${note ? `<p class="bad">${esc(note)}</p>` : ''}
      ${signed ? '' : `<div class="row"><label>Your name <input id="coopname" maxlength="20" value="${esc(me?.name || '')}" placeholder="what others see"></label>${me ? '' : '<small class="muted">Sign in on the title screen to use your account\'s name and to play shared worlds.</small>'}</div>`}
      <div class="coop-sec"><h3>Your worlds</h3><button class="btn coop-manage${manage ? ' on' : ''}" data-manage>${manage ? icon('check') + 'Done' : icon('gear') + 'Manage'}</button></div>
      ${manage ? '<p class="muted coop-hint">Delete a character to remove it from that world for good, on all your devices. The world, and other players\' characters in it, stay. A world with none of your characters left comes off your list.</p>' : ''}
      <p class="coop-hint coop-nonet" data-nonet hidden></p>
      <div class="coop-worlds" data-worlds></div>
      <div class="coop-sec"><h3>Start or join</h3></div>
      <div class="coop-start">
        <div class="coop-panel"><b>${icon('castle')}New world</b>
          <div class="coop-inline"><input id="coopnew" maxlength="32" placeholder="World name"><button class="btn primary" data-new>Create</button></div>
          ${brought ? `<label class="coop-sub">Play as<select data-founder><option value="">Make a new one</option>${brought}</select></label>` : ''}</div>
        <div class="coop-panel"><b>${icon('people')}Join by code</b>
          <div class="coop-inline"><input id="coopcode" maxlength="5" placeholder="CODE" autocapitalize="characters" spellcheck="false" class="coop-code"><button class="btn primary" data-join>Join</button></div>
          ${brought ? `<label class="coop-sub">Bring a character on your first visit<select data-visitor><option value="">Make a new one</option>${brought}</select></label>` : ''}</div>
        ${slots ? `<div class="coop-panel"><b>${icon('globe')}Open a solo save online</b>
          <div class="coop-inline"><select data-solo>${slots}</select><button class="btn" data-share>Open</button></div>
          <small class="muted">Plays from a copy: your save slot stays as it is.</small></div>` : ''}
      </div>
      <div class="coop-sec"><h3>Open worlds</h3></div>
      <div data-list class="coop-worlds"></div>
      <p class="fine">Shared worlds are saved online for every member (signed in); local worlds live on the devices that play them and only sync while connected. Play joins whoever is hosting a world, or opens it from its last save. With no internet, worlds you made have Play offline. Your browsers connect to each other directly (WebRTC); the free PeerJS service only introduces you, and open worlds are listed on free public MQTT services (a world's name, its host's name and how many are in it, nothing else). Like any game played this way, the players in your world can see your IP address. Some school, work or mobile networks block these connections.${isLocal() ? ' (Test mode: this browser only.)' : ''}</p>
      <div class="row"><button class="btn" data-close>Back</button></div>`, { onClose: () => { Dir.stopBrowse(); Dir.onChange = null; } });
    const name = () => {
      if (signed) return C.me();
      const v = m.querySelector('#coopname')?.value || '';
      try { return C.setName(v); } catch (e) { this.toast(e.message); m.querySelector('#coopname')?.focus(); return null; }
    };
    const read = async (slot, go) => {
      if (m.busy || !name()) return;
      m.busy = true;
      try {
        const o = slot?.[0] === '@' ? online[+slot.slice(1)] : null;
        const S = o ? g.onlineSnapshot(o.id, o.who) : slot ? await g.soloSnapshot(slot) : null;
        if (this.modal === m) go(S);
      } catch (e) { this.toast(e.message); }
      finally { m.busy = false; }
    };
    this.bind(m, '[data-share]', () => read(m.querySelector('[data-solo]').value, S => {
      const saved = g.hostSnapshot(S, m.querySelector('#coopnew').value.trim() || S.player.name + '’s world');
      this.close(true); Dir.stopBrowse(); this.setScreen(null);
      if (saved) this.coopHost(true);
      else this.message('Save failed', 'Free up device storage before opening this world online.');
    }));
    // ("Make a new one" chosen: a new character, even where you already have one in that world: game/coop.js welcomed)
    const join = code => { const sel = m.querySelector('[data-visitor]'); read(sel?.value, S => this.coopJoin(code, S, undefined, false, 0, null, !!sel && !sel.value)); };
    const list = m.querySelector('[data-list]');
    const fill = () => {
      if (!list?.isConnected) return;
      const rooms = [...Dir.rooms.values()].sort((a, b) => b.ts - a.ts);
      list.innerHTML = Dir.state === 'up'
        ? (rooms.length ? rooms.map((r) => `<div class="coop-world kind-open"><div class="coop-wh">${icon('globe')}<div class="coop-wt"><b>${esc(r.name)}</b><small>Hosted by ${esc(r.host)} · ${r.n}/${r.max} playing · Day ${r.day}</small></div><button class="btn primary" data-code="${esc(r.code)}">Join</button></div></div>`).join('')
          : '<p class="muted coop-none">No open worlds listed right now. A friend can give you their world\'s code.</p>')
        : Dir.state === 'down' ? '<p class="muted coop-none">The list of open worlds can\'t be reached right now. Joining by code still works.</p>' : '<p class="muted coop-none">Looking for open worlds…</p>';
      this.bind(list, '[data-code]', (d) => { join(d.code); });
    };
    Dir.onChange = fill; Dir.browse(); fill();

    // ---- your worlds
    const lvlOf = (S) => Object.values(S?.player?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || S?.player?.lvl || 1;
    // (your other characters a world on this device keeps, as its save and your account's list last saw them: a
    // shared one's, or one you join by its code)
    const othersIn = (S, entries) => {
      if (!S?.coop || !key || (!S.coop.persistent && !S.coop.code)) return [];
      const mine = whoOf(S);
      return mergeChars(othersKept(S, key), entries?.find((e) => e.id === S.coop.id)?.chars).filter((c) => c.who !== mine);
    };
    let entries = signed ? cached(g) : [];
    const worldsOf = () => {
      const out = [];
      for (const w of here) {
        const S = C.savedWorld(w.id), shared = !!S?.coop.persistent;
        const chars = S ? [{ who: whoOf(S), name: S.player?.name || w.meta.name, lvl: lvlOf(S) || w.meta.lvl, day: Math.floor((S.t || 0) / 86400) + 1, real: w.meta.real, own: true, faceOf: () => faceOf(S.player) }] : [];
        for (const c of othersIn(S, entries)) chars.push({ ...c, own: false });
        out.push({ id: w.id, name: w.name, kind: S ? (shared ? 'shared' : 'local') : 'invite', S, chars, code: S?.coop.code || w.meta.coop?.code || null,
          founder: (S?.coop.members || []).find((x) => x.key === S.coop.founder)?.name || '', real: w.meta.real || 0 });
      }
      for (const e of entries) {
        if (onDevice.has(e.id)) continue;
        const chars = (e.chars || []).map((c) => ({ ...c, own: false }));
        out.push({ id: e.id, name: e.name, kind: 'far', e, chars, code: e.code, founder: '', real: Math.max(0, ...chars.map((c) => c.real || 0)) });
      }
      return out.sort((a, b) => b.real - a.real);
    };
    const hue = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
    const tags = { shared: ['Shared', 'shared'], local: ['Local', 'local'], far: ['Not on this device yet', 'far'], invite: ['Invitation needed', 'far'] };
    // Each row's portrait: the character as it looks, alive (render/faces.js); its initial until it is drawn, or
    // where it can't be (no 3D on the device, or a character kept before faces were).
    let faced = [];
    const bust = (c) => {
      const f = c.faceOf ? c.faceOf() : c.face || keptFace(c);
      if (!f) throw new Error('No face kept for ' + c.name);
      return modelForChar({ id: f.id || 'pv_' + c.who, race: f.race, sex: f.sex, look: f.look || {}, equip: f.eq || {}, classes: {}, bodyAs: f.bodyAs, form: f.form || null, monster: f.monster || null, preset: f.preset || null });
    };
    // (your own row's buttons: with no connection, a world you made is played from this device's copy: game/coop.js playOffline)
    const playBtns = (w) => {
      const play = (cls) => `<button class="btn${cls}" data-play="${esc(w.id)}">Play</button>`;
      if (!noNet() || !C.mine(w.S)) return play(' primary');
      return `<div class="coop-acts"><button class="btn primary" data-offl="${esc(w.id)}">Play offline</button>${navigator.onLine === false ? '' : play('')}</div>`;
    };
    const charRow = (w, c, first) => {
      const sub = [`Lv ${c.lvl}`, c.day ? `Day ${c.day}` : '', c.real > 1 ? this.ago(c.real) : ''].filter(Boolean).join(' · ');
      const lvl = `data-name="${esc(c.name)}" data-lvl="${c.lvl}"`;
      const act = manage
        ? (c.own ? `<button class="btn danger" data-delown="${esc(w.id)}" ${lvl}>${icon('trash')}Delete</button>`
          : w.kind === 'far' ? `<button class="btn danger" data-delfar="${esc(w.id)}" data-who="${esc(c.who)}" ${lvl}>${icon('trash')}Delete</button>`
          : `<button class="btn danger" data-delc="${esc(w.id)}" data-who="${esc(c.who)}" ${lvl}>${icon('trash')}Delete</button>`)
        : c.own ? playBtns(w)
        : w.kind === 'far' ? `<button class="btn${first ? ' primary' : ''}" data-far="${esc(w.id)}" data-who="${esc(c.who)}">Play</button>`
        : `<button class="btn" data-as="${esc(w.id)}" data-who="${esc(c.who)}">Play</button>`;
      return `<div class="coop-char${c.own ? ' own' : ''}"><span class="coop-av" data-face="${faced.push(c) - 1}" style="--h:${hue(c.who)}">${esc((String(c.name || '?').trim()[0] || '?').toUpperCase())}</span>
        <div class="coop-who"><b>${esc(c.name)}${c.own && w.kind === 'shared' && w.chars.length > 1 ? ' <i>this device</i>' : ''}</b><small>${sub}</small></div>${act}</div>`;
    };
    const card = (w) => {
      const [tag, cls] = tags[w.kind];
      // (the world's difficulty, from this device's save of it; Normal goes unsaid)
      const df = w.S && DF.diffId(w.S) !== 'normal' ? DF.diffName(w.S) : '';
      const meta = [`<span class="coop-tag ${cls}">${tag}</span>`, df ? `<b>${esc(df)}</b>` : '', w.founder ? `by ${esc(w.founder)}` : '', w.code ? `code <b class="coop-cd">${esc(w.code)}</b>` : '', w.S?.coop.off ? '<b class="coop-off">offline progress, goes up when you are back online</b>' : ''].filter(Boolean).join(' · ');
      const rows = w.chars.length ? w.chars.map((c, i) => charRow(w, c, i === 0)).join('')
        : w.kind === 'far' ? `<div class="coop-char empty"><div class="coop-who"><small>No character of yours is kept here yet.</small></div>${manage
          ? `<button class="btn danger" data-delfar="${esc(w.id)}">${icon('trash')}Remove</button>` : `<button class="btn primary" data-far="${esc(w.id)}">Play</button>`}</div>`
        : `<div class="coop-char empty"><div class="coop-who"><small>${w.code ? 'Your save of this world is missing here.' : 'Ask a member for the code.'}</small></div>${manage
          ? `<button class="btn danger" data-forget="${esc(w.id)}">${icon('trash')}Remove</button>` : w.code ? `<button class="btn primary" data-play="${esc(w.id)}">Request to join</button>` : ''}</div>`;
      return `<div class="coop-world kind-${w.kind}"><div class="coop-wh">${icon(w.kind === 'local' ? 'home' : 'castle')}<div class="coop-wt"><b>${esc(w.name)}</b><small>${meta}</small></div></div><div class="coop-chars">${rows}</div></div>`;
    };
    const box = m.querySelector('[data-worlds]');
    // (can anything be reached? not when the browser says so, the save service does not answer, or Play just failed for it)
    const noNet = () => navigator.onLine === false || (signed && g.cloud.status === 'offline') || Date.now() - (this.coopNoNet || 0) < 120000;
    const paint = () => {
      if (!box?.isConnected) return;
      const all = worldsOf(), gone = noNet(), own = all.some((w) => w.S && C.mine(w.S));
      faced = [];
      const say = m.querySelector('[data-nonet]');
      say.hidden = !gone;
      say.innerHTML = gone ? `<b>No connection.</b> ${own ? 'Worlds you made can be played offline from the copy on this device. What you do goes online when you are back. ' : ''}Worlds other players made need a connection.` : '';
      box.innerHTML = all.length ? all.map(card).join('') : '<p class="muted coop-none">No worlds yet. Make one below, or join a friend\'s with their code.</p>';
      for (const av of box.querySelectorAll('.coop-av[data-face]')) {
        const c = faced[+av.dataset.face];
        if (!c) continue;
        const cv = document.createElement('canvas');
        cv.className = 'coop-face';
        av.appendChild(cv);
        if (!addFace(cv, () => bust(c), c.who)) { cv.remove(); break; }
      }
      this.bind(box, '[data-play]', playOwn);
      this.bind(box, '[data-offl]', (d) => { if (name()) this.coopPlayOffline(d.offl); });
      this.bind(box, '[data-as]', playAs);
      this.bind(box, '[data-far]', playFar);
      this.bind(box, '[data-delown]', delOwn);
      this.bind(box, '[data-delc]', delOther);
      this.bind(box, '[data-delfar]', delFar);
      this.bind(box, '[data-forget]', (d) => {
        const w = here.find((x) => x.id === d.forget);
        if (!w || !window.confirm(`Take ${w.name} off this device's list? You can join it again with its code.`)) return;
        C.forgetSave(w.id);
        again(`${w.name} is off this device's list.`);
      });
    };
    const playOwn = (d) => {
      if (!name()) return;
      const S = C.savedWorld(d.play);
      const code = S?.coop.code || here.find(w => w.id === d.play)?.meta.coop.code;
      if (S?.coop.persistent) return this.resumeSharedWorld(d.play);
      if (code) this.coopJoin(code, null, d.play, !!S);
      else this.coopOpenSaved(d.play);
    };
    // (Play on another character of yours this world keeps: the one this device has stays kept in the world)
    const playAs = (d) => {
      if (!name()) return;
      const S = C.savedWorld(d.as);
      if (S?.coop.persistent) this.resumeSharedWorld(d.as, false, Date.now() + 65000, d.who);
      else if (S?.coop.code) this.coopJoin(S.coop.code, null, d.as, false, 0, d.who); // (a world joined by its code, while it is hosted)
    };
    const playFar = (d) => {
      if (!name()) return;
      const e = entries.find(x => x.id === d.far);
      if (e) this.resumeRemoteWorld(e, false, Date.now() + 65000, d.who || null);
    };
    if (signed) syncIndex(g, here.map(w => C.savedWorld(w.id))).then((l) => { if (l) { entries = l; paint(); } }).catch(e => console.warn('World list:', e));

    // ---- Manage: delete characters (game/worldindex.js deleteChars, game/coopkeep.js coopGone)
    this.bind(m, '[data-manage]', () => { if (!m.busy) this.openCoop('', { manage: !manage }); });
    const again = (msg) => { if (this.modal === m) this.openCoop('', { manage: true }); if (msg) this.toast(msg, 6000); };
    const work = async (fn) => {
      if (m.busy) return;
      m.busy = true;
      this.toast('Deleting…', 3000);
      try { await fn(); } catch (e) { this.toast(e?.message || String(e), 9000); } finally { m.busy = false; }
    };
    const inIt = (id) => C.online && C.world?.id === id;
    const lost = (nm) => `${nm} is removed from this world for good, on all your devices: the character's level, gear and progress there are lost. The world, and everyone else's characters in it, stay. This can't be undone.`;
    // (this device's own character in a world)
    const delOwn = (d) => {
      const S = C.savedWorld(d.delown), w = here.find((x) => x.id === d.delown);
      if (!S || !w) return;
      if (inIt(w.id)) return this.toast('Leave this world first.');
      const nm = S.player?.name || w.meta.name || 'your character', lvl = lvlOf(S);
      if (!S.coop.persistent) {
        const only = S.coop.founder === key
          ? 'This world is saved only on the devices that have played it, so on this device the world goes too.'
          : 'This deletes your save of this world on this device. If you join it again, its host may still have your character.';
        if (!window.confirm(`Delete ${nm} (level ${lvl}) in ${w.name}?\n\n${only} This can't be undone.`)) return;
        C.forgetSave(w.id);
        return again(`${nm} deleted.`);
      }
      if (!signed) return this.toast('Sign in to delete a character from a shared world.');
      if (!window.confirm(`Delete ${nm} (level ${lvl}) from ${w.name}?\n\n${lost(nm)}`)) return;
      return work(async () => {
        const r = await deleteChars(g, entryOf(S.coop), [whoOf(S)]);
        C.forgetSave(w.id);
        if (!r.left) await forgetWorld(g, w.id);
        again(`${nm} deleted from ${w.name}.`);
      });
    };
    // (another character of yours a world on this device keeps)
    const delOther = (d) => {
      const S = C.savedWorld(d.delc);
      if (!S || !key) return;
      if (inIt(d.delc)) return this.toast('Leave this world first.');
      if (!signed) return this.toast('Sign in to delete a character from a shared world.');
      if (!window.confirm(`Delete ${d.name} (level ${d.lvl}) from ${S.coop.name}?\n\n${lost(d.name)}`)) return;
      return work(async () => {
        const r = await deleteChars(g, entryOf(S.coop), [d.who]);
        C.goneFromSave(d.delc, { [key]: r.gone });
        again(`${d.name} deleted from ${S.coop.name}.`);
      });
    };
    // (a shared world of yours not on this device: one character, or with none kept, the world off your list)
    const delFar = (d) => {
      const e = entries.find((x) => x.id === d.delfar);
      if (!e) return;
      const text = d.who ? `Delete ${d.name} (level ${d.lvl}) from ${e.name}?\n\n${lost(d.name)}`
        : `Take ${e.name} off your list? Any character of yours it keeps is deleted. You can join it again with its code.`;
      if (!window.confirm(text)) return;
      return work(async () => {
        let r = null;
        try { r = await deleteChars(g, e, d.who ? [d.who] : null); } catch (err) {
          if (err?.status !== 403) throw err; // (no longer a member, or the world is gone: nothing of yours to delete)
        }
        if (!r || !r.left) await forgetWorld(g, e.id);
        again(d.who ? `${d.name} deleted from ${e.name}.` : `${e.name} is off your list.`);
      });
    };
    paint();
    const net = () => { if (navigator.onLine) this.coopNoNet = 0; if (this.modal === m) paint(); else for (const e of ['online', 'offline']) window.removeEventListener(e, net); };
    for (const e of ['online', 'offline']) window.addEventListener(e, net);

    this.bind(m, '[data-new]', () => {
      if (!name()) return;
      const wn = m.querySelector('#coopnew').value.trim() || `${C.me().name}'s world`;
      const pick = m.querySelector('[data-founder]')?.value;
      if (pick) return read(pick, (S) => this.coopFoundWith(C.newWorld(wn), S));
      this.close(true); Dir.stopBrowse();
      this.showCreate({ coopNew: C.newWorld(wn) });
    });
    this.bind(m, '[data-join]', () => {
      const code = (m.querySelector('#coopcode').value || '').trim().toUpperCase();
      if (!validCode(code)) { this.toast('A world\'s code is 5 letters and numbers.'); return; }
      join(code);
    });
  };

  // Open one of your co-op worlds and host it.
  // want: the mark of one of your characters the world keeps, to play it (Online, Play as).
  P.resumeSharedWorld = async function resumeSharedWorld(id, retry = false, deadline = Date.now() + 65000, want = null, choice = null) {
    const g = this.g, C = g.coop, S = C.savedWorld(id);
    if (!S) {
      // (never had here: from your account's list of shared worlds)
      const e = entry(g, id);
      return e ? this.resumeRemoteWorld(e, retry, deadline) : this.openCoop('A saved character is required on this device.');
    }
    const m = this.open('small', '<h2>Resuming world…</h2><p>Checking the latest checkpoint and active players…</p><button class="btn" data-cancel>Cancel</button>');
    this.bind(m, '[data-cancel]', () => this.openCoop());
    try {
      await C.finishing;
      if (retry) await new Promise(resolve => setTimeout(resolve, 1600));
      if (this.modal !== m) return;
      const seen = seenKept(S, C.me()?.key); // (before the checkpoint is laid over this device's save)
      const session = await claimWorld(g, S, undefined, { real: C.savedReal(id), choice });
      if (this.modal !== m) { await session?.release?.(); return; }
      this.coopNoNet = 0;
      // (you played it offline, and someone else has saved it since: which of the two?)
      if (session?.ask) return this.coopTwoVersions(S, session, (keep) => this.resumeSharedWorld(id, false, Date.now() + 65000, want, { rev: session.rev, keep }), () => this.openCoop());
      if (session?.active) return this.coopJoin(session.code, null, id, false, deadline, want);
      // The character the world kept for you, from the device you last played it on (game/coopkeep.js chooseKept),
      // as joining a host offers it: a newer save of this one, or another character of yours (you choose); or the
      // one picked (want). The world goes on keeping the one this device had (left).
      const kept = session?.snapshot?.chars?.[C.me()?.key], key = C.me()?.key;
      let play = S;
      try {
        const pick = kept ? C.mineOf(S, { kept, world: S.coop, seen }, want) : null;
        if (pick) {
          const K = pick.S;
          K.coop = { ...(K.coop || {}), ...S.coop };
          // (the world under the character: the server's, or this device's own when that is the newer: worldsession.js)
          restoreCheckpoint(K, session.ours ? checkpoint(S) : session.snapshot);
          if (session.ours && S.coop.off) K.coop.off = S.coop.off;
          for (const [k, r] of Object.entries(S.coopKept || {})) putKept(K, k, r);
          if (pick.left) putKept(K, key, pick.left);
          play = K;
        }
      } catch (e) { await session?.release(); throw e; }
      if (this.modal !== m) { await session?.release?.(); return; }
      if (want && whoOf(play) !== want) this.toast('That character is no longer kept in this world.', 6000);
      this.close(true); Dir.stopBrowse(); this.setScreen(null);
      if (g.loadState(play) === false) { await session?.release(); return; }
      C.tellLost(session?.lost);
      if (play !== S) this.toast(`${play.player.name} is back: the world kept your character from your last time here.`, 8000);
      this.coopHost(true, session);
    } catch (e) {
      if (e?.code === 'unavailable') this.coopNoNet = Date.now();
      if (this.modal === m) this.openCoop(e.message);
    }
  };
  // ---- one of your own worlds with no connection (game/coop.js playOffline, goOnline)
  P.coopPlayOffline = function coopPlayOffline(id) {
    const g = this.g, C = g.coop;
    if (!C.mine(C.savedWorld(id))) { this.toast('That world\'s save could not be read on this device.'); return; }
    this.close(true); Dir.stopBrowse(); this.setScreen(null);
    if (!C.playOffline(id)) { if (!g.S) g.toTitle(); return; }
    this.toast(`Playing ${g.S.coop.name} offline, on your own. What you do is saved on this device and goes online when you are back.`, 8000);
  };
  // Two versions of a world you made: this device's, played offline, and the one someone else has saved online since.
  // V: claimWorld's `ask`; done(keep): keep yours (true) or take theirs; later(): neither, for now.
  P.coopTwoVersions = function coopTwoVersions(S, V, done, later) {
    const by = V.by, me = this.g.coop.me()?.key, who = !by?.name ? 'Another player' : by.key === me ? 'You, on another device' : by.name;
    const at = (t) => `Day ${Math.floor(t / 86400) + 1}, ${fmtClock(t)}`;
    const m = this.open('small', `<h2>Two versions of ${esc(S.coop.name)}</h2>
      <p>${esc(who)} played this world while you were offline. Only one version can be kept.</p>
      <div class="coop-two">
        <div class="coop-panel"><b>${icon('home')}Yours, played offline</b><small>${esc(at(S.t))}<br>on this device</small><button class="btn" data-keep>Keep mine</button></div>
        <div class="coop-panel"><b>${icon('castle')}${by?.key === me ? 'From your other device' : 'Theirs'}</b><small>${esc(at(V.time))}<br>${V.real ? `saved online ${esc(this.ago(V.real))}` : 'saved online'}</small><button class="btn" data-take>Use this one</button></div>
      </div>
      <p class="muted">The version you don't keep is gone for good: its people, places and story as they stood. Either way, ${esc(S.player?.name || 'your character')} keeps the levels, gear and money on this device, and the people who serve you stay with you. Other players' characters are kept too.</p>
      <div class="row"><button class="btn" data-later>Decide later</button></div>`);
    this.bind(m, '[data-keep]', () => { if (window.confirm(`Keep your offline version (${at(S.t)})? The online version (${at(V.time)}) is replaced for everyone in this world.`)) done(true); });
    this.bind(m, '[data-take]', () => { if (window.confirm(`Use the online version (${at(V.time)})? What you changed in the world offline (up to ${at(S.t)}) is dropped.`)) done(false); });
    this.bind(m, '[data-later]', later);
  };
  // From the co-op panel, or by itself (Coop.tickOffline): host the world you are playing offline.
  P.coopGoOnline = function coopGoOnline(choice = null) {
    const g = this.g, C = g.coop, S = g.S, id = S?.coop?.id;
    if (!C.offline) return;
    if (['battle', 'rally'].includes(g.mode)) { this.toast('Finish this fight first.'); return; }
    this.toast('Going online…');
    C.goOnline(choice).then((r) => {
      if (g.S !== S || C.online) return;
      const reopen = () => { this.close(true); g.save(g.coopSlot(), true); g.toTitle(); };
      if (r?.ask) return this.coopTwoVersions(S, r, (keep) => {
        if (keep) { this.close(); return this.coopGoOnline({ rev: r.rev, keep }); }
        reopen(); this.resumeSharedWorld(id, false, Date.now() + 65000, null, { rev: r.rev, keep });
      }, () => this.close());
      if (!r?.active) return;
      const m = this.open('small', `<h2>${esc(S.coop.name)} is open</h2>
        <p>Someone is playing this world online right now. (If it was you a moment ago, wait a minute: the server lets go of a session that lost its connection.)</p>
        <div class="row"><button class="btn primary" data-join>Join them</button><button class="btn" data-stay>Keep playing offline</button></div>`);
      this.bind(m, '[data-join]', () => { reopen(); this.resumeSharedWorld(id); });
      this.bind(m, '[data-stay]', () => this.close());
    }).catch((e) => this.toast(`Still offline: ${e?.message || e} Your progress is safe on this device.`, 7000));
  };
  // A shared world this device has never had (game/worldindex.js): its last checkpoint with the character the world
  // kept for you (game/coopkeep.js), hosted from here; or the session someone has open, joined; or, with no
  // character of yours kept in it, a new one made for it.
  // want: the mark of one of your characters the world keeps, to play that one (a row's Play on the Online screen).
  P.resumeRemoteWorld = async function resumeRemoteWorld(e, retry = false, deadline = Date.now() + 65000, want = null) {
    const g = this.g, C = g.coop;
    const m = this.open('small', `<h2>Resuming ${esc(e.name)}…</h2><p>Fetching the world and your character…</p><button class="btn" data-cancel>Cancel</button>`);
    this.bind(m, '[data-cancel]', () => this.openCoop());
    try {
      await C.finishing;
      if (retry) await new Promise(resolve => setTimeout(resolve, 1600));
      if (this.modal !== m) return;
      const r = await resumeElsewhere(g, e, want);
      if (this.modal !== m) { await r.session?.release?.(); return; }
      if (r.active) return this.coopJoin(r.active, null, e.id, false, deadline, want);
      if (r.none) {
        if (!window.confirm(`No character of yours is kept in ${e.name} yet. (The world keeps your character once you have played it with this version of the game.)\n\nMake a new character for this world? Cancel to go back; you can also play it once on the device that has your character, then come back here.`)) return this.openCoop();
        return this.coopRemoteNew(e, r.none);
      }
      this.close(true); Dir.stopBrowse(); this.setScreen(null);
      if (g.loadState(r.S) === false) { await r.session.release(); return; }
      this.toast(`${r.S.player.name} is back: the world kept your character.`, 6000);
      this.coopHost(true, r.session);
    } catch (err) {
      if (err?.status === 403 && /invitation/i.test(err.message || '')) forgetWorld(g, e.id).catch(() => {});
      if (this.modal === m) this.openCoop(err.message);
    }
  };
  // Your first character in a shared world, made on this device while nobody hosts it: made in the world as its last
  // checkpoint has it, then resumed as any saved shared world is (Play).
  P.coopRemoteNew = function coopRemoteNew(e, snap) {
    const g = this.g, W = { id: e.id, name: e.name, founder: snap.founder, persistent: true, members: snap.members, code: snap.code };
    this.close(true); Dir.stopBrowse(); this.setScreen(null);
    this.toast(`Make your character for ${W.name}.`, 5000);
    this.showCreate({ coopJoin: W, share: snap.share, go: (cfg) => {
      g.coopPending = { world: W, share: snap.share, time: snap.time };
      g.newGame(cfg);
      if (!g.save(g.coopSlot(), true)) return this.openCoop('Your new character could not be saved on this device.');
      this.resumeSharedWorld(W.id);
    } });
  };
  P.coopOpenSaved = function coopOpenSaved(id) {
    const g = this.g, S = g.coop.savedWorld(id);
    if (!S) { this.toast('That world\'s save could not be read.'); return; }
    this.close(true); Dir.stopBrowse(); this.setScreen(null);
    if (S.coop.code && g.cloud?.account && S.coop.founder?.startsWith('a:')) return this.resumeSharedWorld(id);
    if (g.loadState(S) !== false) this.coopHost(true);
  };
  // (opening a saved world that someone else has open: back to Online, its code ready to join)
  // A new world founded by a character you already have (a solo save's, or one from another online world): it arrives
  // with its levels, gear and bag, and the world it came from keeps it as it is. The guests are chosen here, as they
  // are at character creation.
  P.coopFoundWith = function coopFoundWith(W, visitor) {
    if (visitor?.player?.guest) { this.toast(stays(visitor.player), 6000); return; } // (sim/asguest.js: never another world)
    const g = this.g;
    const box = (k, text) => `<label class="chk"><input type="checkbox" data-g="${k}" checked> ${text}</label>`;
    const lvl = Object.values(visitor.player?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || 1;
    const m = this.open('small', `<h2>${esc(W.name)}</h2>
      <p class="muted">A new world, founded by ${esc(visitor.player?.name || 'your character')} (level ${lvl}), who comes with the same levels, gear and bag. Where the character came from, it stays as it is.</p>
      ${box('rimuru', 'Guest · Rimuru Tempest (wandering slime)')}
      ${box('frieren', 'Guest · Frieren (travels alone and can claim wilderness treasure)')}
      ${box('traptrick', 'Guest · Trap Trick (a stage magician found only at night, somewhere high; card magic of her own)')}
      ${box('rudeus', 'Guest · Rudeus Greyrat (a travelling mage who studies on the road and builds Magic Armor)')}
      ${box('gojo', 'Guest · Satoru Gojo (Jujutsu Kaisen: the strongest teacher of a school a long way from here; he and Sukuna turn up together, in the middle of a fight)')}
      ${box('sukuna', 'Guest · Ryomen Sukuna (Jujutsu Kaisen: the king of curses, and in a poor temper; he follows nobody, not even you)')}
      ${box('hellsing', 'Guest · Hellsing the Revenant (a half-vampire hunter of what preys on people; he works alone, dies often, and comes back)')}
      <div data-diffbox></div>
      <div class="row"><button class="btn primary" data-go>Create</button><button class="btn" data-back>Back</button></div>`);
    // the world's difficulty (rpg/difficulty.js), as at character creation
    let diff = 'normal';
    const showDiff = () => {
      const b = m.querySelector('[data-diffbox]'); if (!b) return;
      b.innerHTML = DF.pickerHTML(diff, true, esc);
      for (const x of b.querySelectorAll('[data-diff]')) x.onclick = () => { diff = x.dataset.diff; showDiff(); };
    };
    showDiff();
    this.bind(m, '[data-back]', () => this.openCoop());
    this.bind(m, '[data-go]', () => {
      const on = (k) => !!m.querySelector(`[data-g="${k}"]`)?.checked;
      const cfg = { origin: 'carne', difficulty: diff, rimuru: on('rimuru'), frieren: on('frieren'), traptrick: on('traptrick'), rudeus: on('rudeus'), gojo: on('gojo'), sukuna: on('sukuna'), hellsing: on('hellsing') };
      this.close(true); Dir.stopBrowse(); this.setScreen(null);
      g.coopNewWorld(cfg, W, visitor).then(() => this.coopChanged()).catch((e) => {
        g.save(g.coopSlot(), true);
        g.toTitle();
        this.openCoop(e.message || String(e));
      });
    });
  };
  P.coopHost = function coopHost(fromSaved = false, session = null) {
    const g = this.g, code = g.S?.coop?.code;
    this.toast('Opening your world to others…');
    g.coop.openHost(session).then((c) => { if (c) this.coopChanged(); }).catch((e) => {
      if (session || g.S?.coop?.persistent || (g.cloud?.account && g.S?.coop?.founder?.startsWith('a:'))) {
        session?.release().catch(() => {});
        g.toTitle();
        this.openCoop(e.message);
        return;
      }
      if (fromSaved && /open already/.test(e.message || '')) {
        g.toTitle();
        this.openCoop(e.message);
        const i = this.modal?.querySelector('#coopcode'); if (i && code) i.value = code;
        return;
      }
      this.message('Couldn\'t open the world', `${e.message || e}\n\nYou can go on playing it alone: it is saved as a co-op world, and you can open it again from the System menu.`);
    });
  };

  // Join by code: wait to be let in, then your character in it (or a new one).
  P.coopJoin = function coopJoin(code, visitor, expectedId, play = false, deadline = 0, want = null, fresh = false) {
    if (visitor?.player?.guest) { this.toast(stays(visitor.player), 6000); return; } // (sim/asguest.js: never another world)
    const g = this.g, C = g.coop;
    const m = this.open('small', `<h2>Joining ${esc(code)}…</h2><p data-st class="muted">${play ? 'Checking for an active session… If nobody is hosting, your saved world will open.' : 'Connecting…'}</p><div class="row"><button class="btn" data-cancel>Cancel</button></div>`);
    const st = (t) => { const p = m.querySelector('[data-st]'); if (p) p.textContent = t; };
    let cancelled = false;
    const cancel = () => { cancelled = true; C.leave(true); };
    const timer = setTimeout(() => {
      if (this.modal !== m || C.online) return;
      cancel(); this.close(true); this.openCoop('Connection timed out. Check your connection and try again.');
    }, 20000);
    this.bind(m, '[data-cancel]', () => { cancel(); this.close(true); this.openCoop(); });
    Dir.stopBrowse();
    C.join(code, {
      expectedId, want, fresh: !visitor && fresh, cancelled: () => cancelled || this.modal !== m,
      // (the character you chose to bring: if you already have one in this world, you are asked which to play)
      visitor: visitor ? { name: String(visitor.player?.name || 'your character').slice(0, 30), lvl: Object.values(visitor.player?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || 1 } : null,
      waiting: (t) => st(t),
      denied: (why) => { if (this.modal === m) this.close(true); if (g.mode === 'create') this.showTitle(); this.openCoop(why); },
      create: (W, go) => {
        this.close(true); this.setScreen(null);
        if (visitor) return go({ origin: 'carne' }, visitor);
        this.toast(`Make your character for ${W.name}.`, 5000);
        this.showCreate({ coopJoin: W, go });
      },
    }).then(c => { if (c) st('Connected. Waiting for the host…'); }).catch(e => {
      if (cancelled || this.modal !== m) return;
      if (deadline && e.offline && Date.now() < deadline) return this.resumeSharedWorld(expectedId, true, deadline);
      if (play && e.offline) {
        this.toast('No active session. Opening the saved world…');
        this.coopOpenSaved(expectedId);
        return;
      }
      this.close(true);
      if (/reach the service/.test(e.message || '')) this.coopNoNet = Date.now();
      this.openCoop(e.message || String(e));
    }).finally(() => clearTimeout(timer));
  };

  // ------------------------------------------------------------------ the host: let someone in?
  // A small bar at the top (not a window: it must not take over whatever the host is in the middle of).
  P.coopAsk = function coopAsk(name, cb) {
    const box = el('div', 'coopask', `<span><b>${esc(name)}</b> wants to join your world.</span><button class="btn small primary" data-y>Let in</button><button class="btn small" data-n>Refuse</button>`);
    this.root.appendChild(box);
    this.g.sfx('toast');
    const done = (yes) => { box.remove(); cb(yes); };
    box.querySelector('[data-y]').onclick = () => done(true);
    box.querySelector('[data-n]').onclick = () => done(false);
    setTimeout(() => { if (box.isConnected) done(false); }, 90000);
  };

  // ------------------------------------------------------------------ online: the bar, the people, the chat
  P.coopChanged = function coopChanged() {
    const g = this.g, C = g.coop;
    let bar = this.coopBar;
    const off = !!C.offline;
    document.body.classList.toggle('coop', C.online || off);
    if (!C.online) { this.chatBox?.remove(); this.chatBox = null; }
    if (!C.online && !off) { bar?.remove(); this.coopBar = null; return; }
    if (!bar) {
      bar = this.coopBar = el('div', 'coopbar');
      bar.onclick = () => this.openCoopPanel();
      this.root.appendChild(bar);
    }
    bar.classList.toggle('off', off);
    bar.textContent = off ? 'Playing offline' : C.statusText();
  };
  P.openCoopPanel = function openCoopPanel() {
    const g = this.g, C = g.coop, W = g.S?.coop;
    if (!g.S) return;
    if (g.mode === 'explore') g.mode = 'menu';
    const people = C.online ? C.roster() : [];
    const m = this.open('coop', `<h2>${esc(W?.name || 'Co-op')} <small>${C.online ? esc(C.statusText()) : C.offline ? 'playing offline' : 'not online'}</small></h2>
      ${C.online ? `<p>${C.host ? `Your world is open. Its code is <b class="code">${esc(C.code)}</b>: give it to the friends you want in.` : `In ${esc(C.hostName || 'the host')}'s world.`}</p>
      <h3>Here now</h3><div class="col">${people.map((p) => `<div class="pcard"><b>${esc(p.name)}</b>${p.you ? ' <small>(you)</small>' : ''}${p.host ? ' <small>host</small>' : ''}</div>`).join('')}</div>` : C.offline ? `<p>You are playing this world from the copy on this device. ${W.founder.startsWith('a:') ? 'It goes online by itself, with what you did, once your connection is back; or press Go online.' : 'Press Go online once your connection is back.'} The Ranked Ladder and other players need a connection.</p><button class="btn primary" data-goon>Go online</button>`
        : '<p class="muted">You are playing this co-op world alone. Open it to let its other members in.</p>'}
      ${W && (!C.online || C.host) && W.founder === C.me()?.key ? `<h3>Switch to single player</h3>
        <p>Close the session and continue with your current progress in a solo slot. Other members keep their co-op saves.</p>
        <select data-private>${g.listSaves().filter(s => !s.slot.startsWith('auto')).map(s => `<option value="${s.slot}">Slot ${s.slot} · ${s.meta ? esc(s.meta.name) : 'Empty'}</option>`).join('')}</select>
        <button class="btn" data-offline>Switch to single player</button>` : ''}
      ${C.canRecallClem() ? '<h3>Clementine · older save</h3><p>If a visitor ended the pursuit by mistake, restore the final rematch for the creator. She returns outside town after one game hour. Leave this alone if you sent her away intentionally.</p><button class="btn" data-recall>Restore final rematch</button>' : ''}
      ${C.online ? this.partyHTML() : ''}
      ${C.online ? this.worldVoteHTML() : ''}
      ${this.bandHTML()}
      ${this.wantedHTML()}
      ${this.awayHTML()}
      ${this.hireHTML()}
      <h3>Members (${(W?.members || []).length}/${MAX_MEMBERS})</h3><p class="muted">${(W?.members || []).map((x) => esc(x.name)).join(', ')}</p>
      ${C.online ? `<h3>Chat</h3><div class="coopchat-log">${C.chat.slice(-30).map((l) => this.chatHTML(l)).join('')}</div>
      <form class="row" data-say><input maxlength="200" placeholder="Say something" style="flex:1"><button class="btn">Send</button></form>` : ''}
      <div class="row">${C.online ? '<button class="btn danger" data-leave>Leave online play</button>' : C.offline ? '' : '<button class="btn primary" data-open>Open this world to others</button>'}<button class="btn" data-close>Close</button></div>`);
    const log = m.querySelector('.coopchat-log'); if (log) log.scrollTop = 1e6;
    const f = m.querySelector('[data-say]');
    if (f) f.addEventListener('submit', (e) => { e.preventDefault(); const i = f.querySelector('input'); C.sendChat(i.value); i.value = ''; });
    this.bind(m, '[data-offline]', () => {
      const slot = m.querySelector('[data-private]').value;
      const meta = g.slotMeta(slot);
      if (!confirm(`Close online play and ${meta ? 'overwrite ' + meta.name + ' in' : 'save to'} slot ${slot}?`)) return;
      if (!g.returnToSolo(slot)) { this.toast('Could not switch. Check your save space and try again.'); return; }
      this.close(); this.toast('Single player. Saved in slot ' + slot + '.');
    });
    this.bind(m, '[data-leave]', () => {
      const host = C.host;
      if (W?.persistent) { this.close(true); g.toTitle(); this.toast('Left the shared world.'); return; }
      C.leave();
      this.close();
      this.toast(host ? 'Your world is closed to others. You play on alone; it is saved.' : 'You left. Your character is saved on this device.', 5000);
      if (!host) g.toTitle();
    });
    this.bind(m, '[data-recall]', () => {
      if (C.recallClem()) { this.close(); this.toast('Clementine will seek you outside town in one game hour.'); }
    });
    this.bind(m, '[data-open]', () => { this.close(); this.coopHost(); });
    this.bind(m, '[data-goon]', () => { this.close(); this.coopGoOnline(); });
    this.bind(m, '[data-pleave]', () => { C.party.leave(); this.openCoopPanel(); });
    this.bind(m, '[data-pgo]', (d) => { C.party.letGo(d.pgo); this.openCoopPanel(); });
    this.bind(m, '[data-vote]', (d) => { C.vote.vote(d.vote === 'y'); this.openCoopPanel(); });
    this.bind(m, '[data-ask]', (d) => this.coopAskVote(d.ask));
    this.bind(m, '[data-act]', (d) => { C.away.setAct(d.act); this.toast(`While you are away: ${ACTS[d.act].name}.`, 2500); this.openCoopPanel(); });
    const tf = m.querySelector('[data-terms]');
    if (tf) tf.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (n) => tf.querySelector(`[name=${n}]`);
      C.hire.setTerms({ per: Math.round(+v('per').value * 100), n: +v('n').value, unit: v('unit').value }, v('on').checked);
      this.toast(`Your terms: ${termsText(C.hire.terms())}${C.hire.forHire() ? '. You are for hire while you are here.' : '.'}`, 3500);
      this.openCoopPanel();
    });
    this.bind(m, '[data-hgo]', (d) => { C.hire.letGo(d.hgo); this.toast('You let them go. The Guild gives back what they did not earn.', 3500); });
    this.bind(m, '[data-bleave]', () => { const b = C.guild.mine(); if (b && confirm(`Leave ${b.name}?`)) { C.guild.leave(); this.toast(`You leave ${b.name}.`, 3000); } });
    this.bind(m, '[data-bout]', (d) => { const n = C.nameOf(d.bout); if (confirm(`Put ${n} out?`)) { C.guild.putOut(d.bout); this.toast(`${n} is put out.`, 3000); } });
    this.bind(m, '[data-hdrop]', (d) => { const h = C.wanted.hunts()[d.hdrop]; if (h && confirm(`Give up the hunt for ${h.name}?`)) { C.wanted.drop(d.hdrop); this.openCoopPanel(); } });
  };
  // Players on the wanted posters (game/coopwanted.js): your own poster, if you are on them, and the hunts you are on.
  P.wantedHTML = function wantedHTML() {
    const g = this.g, W = g.coop.wanted, w = W.mine(), up = W.entry(g.coop.meKey);
    const me = w && up ? `<p class="warn">You are on the wanted posters, for ${esc(up.why.join('; '))}. The town pays ${fmtCoins(up.reward.coin)} to whoever brings you in or kills you, and other players can take the poster and hunt you, even while you are away. Your fine is ${fmtCoins(w.fine)}: pay it at any guard post and the posters come down.</p>`
      : `<p class="muted">You are not on the wanted posters. A murder that people see (of anyone, a player too) puts you on them until that town's bounty is paid, and so does karma sunk to ${WANTED_KARMA} (Extremely Evil).</p>`;
    const hunts = Object.entries(W.hunts()).filter(([k]) => W.up(k)).map(([k, h]) => `<div class="pcard"><b>${esc(h.name)}</b> <small>last seen ${esc(markWords(g, h.mark))}${h.legs ? ` · the trail has moved ${h.legs} time${h.legs > 1 ? 's' : ''}` : ''}</small> <button class="btn small" data-hdrop="${esc(k)}">Give up</button></div>`).join('');
    return `<h3>Wanted</h3>${me}${hunts ? `<p>Your hunts (the trail is on your map, with your quests):</p><div class="col">${hunts}</div>` : ''}`;
  };
  // the Guild's board: the players on the wanted posters (game/coopwanted.js)
  P.wantedBoardHTML = function wantedBoardHTML() {
    const g = this.g, C = g.coop;
    if (!g.S?.coop || !C?.online || !C.wanted) return '';
    const W = C.wanted, list = W.posters(), held = W.hunts();
    const card = (x) => `<div class="qcard wanted"><b>Wanted: ${esc(x.name)}</b><small>Level ${x.lvl} · the town pays ${fmtCoins(x.reward.coin)} · ${x.reward.pts} pts</small><p>For ${esc(x.why.join('; '))}. Bring them in (beat them in a town) or kill them (beat them anywhere else).</p><p class="muted"><small>Last seen ${esc(markWords(g, x.at))}${x.at?.t != null ? ` (${esc(fmtDay(x.at.t))}, ${esc(fmtClock(x.at.t))})` : ''} · ${x.online ? 'in the world now' : 'away: their character can be caught'}</small></p><button class="btn" data-hunt="${esc(x.key)}" ${held[x.key] ? 'disabled' : ''}>${held[x.key] ? 'Poster taken: the trail is on your map' : 'Take the poster'}</button></div>`;
    const mine = W.mine() ? '<p class="warn">Your own poster is up here too. Pay your fine at any guard post to take it down.</p>' : '';
    return `<h3>Wanted players</h3>${mine}${list.length ? `<div class="board">${list.map(card).join('')}</div>` : '<p class="muted">No other player in this world is on the posters.</p>'}`;
  };
  // (the Guild and Lair tabs, in a co-op world) the players in yours
  P.coopBandLine = function coopBandLine() {
    const C = this.g.coop;
    if (!this.g.S?.coop || !C?.guild) return '';
    const list = C.guild.members().map((x) => esc(x.name));
    return `<p class="muted">Players in it: ${list.length ? list.join(', ') : 'none yet'}. (Invite them from the menu you get by walking up to them; the co-op panel lists them.)</p>`;
  };
  // Players' guilds and lairs (game/coopguild.js): the one you are in, or those in yours.
  P.bandHTML = function bandHTML() {
    const C = this.g.coop, G = C.guild, lead = G.leads(C.meKey), m = G.mine();
    const kind = (k) => (k === 'lair' ? 'lair' : 'guild');
    let body;
    if (lead) {
      const list = G.members().map((x) => `<div class="pcard"><b>${esc(x.name)}</b> <small>since ${esc(fmtDay(x.since))}</small> <button class="btn small" data-bout="${esc(x.key)}">Put out</button></div>`).join('');
      body = `<p>You ${lead.kind === 'lair' ? 'hold' : 'lead'} <b>${esc(lead.name)}</b>. Other players can join it: invite them, or let in those who ask, from the menu you get by walking up to them.${lead.kind === 'guild' ? (lead.base ? ' Its base\'s beds and chests are theirs to use, as they are yours.' : ' (Its seat is on your land, which nobody else can reach: its members have no base to use.)') : ' They get a full rest at the lair, and while they are away their characters can guard it against raids.'}</p>${list ? `<div class="col">${list}</div>` : '<p class="muted">No players in it yet.</p>'}`;
    } else if (m) {
      body = `<p>You are in <b>${esc(m.name)}</b>, ${esc(C.nameOf(m.lead))}'s ${kind(m.kind)}, since ${esc(fmtDay(m.since))}. ${m.kind === 'lair' ? 'A full rest at the lair is yours, and while you are away your character can guard it (below).' : G.base() ? 'Its base\'s beds and chests are yours to use.' : 'Its seat is not in a town house, so it has no base for you to use.'} While you are in it you cannot found a guild or take a lair.</p><div class="row"><button class="btn small" data-bleave>Leave ${esc(m.name)}</button></div>`;
    } else body = '<p class="muted">You are in no player\'s guild or lair. Walk up to a player who leads a guild or holds a lair and ask to join, or found a guild (or take a lair) of your own. A player is in one at a time, never a guild and a lair both.</p>';
    return `<h3>Guilds and lairs</h3>${body}`;
  };
  // Commissions (game/coophire.js): your terms, whether you are for hire while here, and the jobs you are in.
  P.hireHTML = function hireHTML() {
    const C = this.g.coop, H = C.hire, t = H.terms(), me = C.meKey;
    const jobs = H.on().filter((j) => j.by === me || j.to === me).map((j) => `<div class="pcard">${j.by === me ? `You hired <b>${esc(j.toName)}</b>${j.stand ? ' (their player is away)' : ''}` : `Working for <b>${esc(j.byName)}</b>`}: ${j.done} of ${j.n} ${j.unit}s done, ${fmtCoins(j.held)} still held by the Guild${j.by === me && j.stand ? ` <button class="btn small" data-hgo="${esc(j.id)}">Let them go</button>` : ''}</div>`).join('');
    return `<h3>For hire</h3><p class="muted">Other players can commission you at your terms, paid up front to the Guild, which pays you as the job is done: for each battle you fight in their fights, or each day. You join their party. While you are away, your character is for hire if you chose "Available for hire" above. A commission ends when it is done, after ${MAX_DAYS} days, or when either of you leaves the party or the world; what is not earned goes back to the hirer.</p>
      <form class="row wrap" data-terms><label>Price (gold) <input name="per" type="number" min="0.01" max="${MAX_PER / 100}" step="0.01" value="${(t.per / 100).toFixed(2)}" style="width:6em"></label>
      <label>for <input name="n" type="number" min="1" max="${MAX_N.battle}" value="${t.n}" style="width:4em"></label>
      <select name="unit"><option value="battle"${t.unit === 'battle' ? ' selected' : ''}>battles (each)</option><option value="day"${t.unit === 'day' ? ' selected' : ''}>days (each)</option></select>
      <label style="display:flex;align-items:center;gap:.4em"><input name="on" type="checkbox"${H.forHire() ? ' checked' : ''} style="width:auto">For hire while I am here</label><button class="btn small">Set</button></form>
      <p class="muted">Now: ${esc(termsText(t))}${H.forHire() ? ', for hire' : ', not for hire while here'}.</p>${jobs ? `<div class="col">${jobs}</div>` : ''}`;
  };
  // Hiring someone at their terms (from the player menu, a character away, or the Guild's board).
  P.hireAsk = function hireAsk(key) {
    const g = this.g, H = g.coop.hire, o = H.offerOf(key), why = H.problem(key);
    if (why || !o) { this.toast(why || 'They are not for hire.', 4000); return; }
    const how = o.here ? `They are asked first; if they take it, you pay ${fmtCoins(priceOf(o.terms))} up front, they join your party and fight beside you in your fights.` : `Their player is away: their character comes with you${(H.C.away.entry(key)?.kit?.chars?.length || 1) > 1 ? ', with as many of their companions as you have room for,' : ''} and fights on Auto in your fights. You pay ${fmtCoins(priceOf(o.terms))} up front.`;
    g.ui.choice?.(`Hire ${o.name}: ${termsText(o.terms)}? ${how} The Guild holds the money and pays them as the job is done; what they do not earn comes back to you.`, [
      { label: `Hire ${o.name}`, fn: () => { const w = H.hire(key); this.toast(w || (o.here ? `You asked ${o.name}. Waiting for their answer…` : 'Paid. Waiting for the Guild…'), 4000); } },
      { label: 'Not now', fn: () => {} },
    ]);
  };
  // the Guild's board: the players and characters for hire now
  P.hireBoardHTML = function hireBoardHTML() {
    const C = this.g.coop;
    if (!this.g.S?.coop || !C?.online) return '';
    const list = C.hire.forHireList();
    return `<h3>Players for hire</h3>${list.length ? `<div class="board">${list.map((x) => `<div class="qcard"><b>${esc(x.name)}</b><small>${x.lvl ? `Level ${x.lvl} · ` : ''}${x.here ? 'here now' : 'away: their character, on Auto'}</small><p>${esc(termsText(x.terms))}, paid up front.</p><button class="btn" data-hire="${esc(x.key)}" ${x.busy ? 'disabled' : ''}>${x.busy ? 'Working for someone' : 'Hire'}</button></div>`).join('')}</div>` : '<p class="muted">Nobody in this world is for hire now. Members set their terms in the co-op panel.</p>'}`;
  };
  // the Guild's board: a lesson from a guest who travels with another player (sim/mentors.js quickOffers)
  P.lessonBoardHTML = function lessonBoardHTML() {
    const g = this.g, list = quickOffers(g);
    if (!list.length) return '';
    const card = (x) => {
      const m = MENTORS[x.id], nm = x.cls && lessonName(x.cls, g.S.player);
      return `<div class="qcard lesson"><b>${esc(x.cls ? `${m.name} teaches: ${nm}` : m.name)}</b><small>${x.cls ? `${x.tier === 2 ? 'True awakening' : 'Advancement'} · ${fmtCoins(x.price)} · ` : ''}with ${esc(g.coop.nameOf(x.by))}</small>
        <p>${x.cls ? 'Learned at once: no trust, no errands and no test.' : ''}</p>${x.why ? `<p class="${x.cls ? 'warn' : 'muted'}"><small>${esc(x.why)}</small></p>` : ''}${x.cls ? `<button class="btn" data-lesson="${esc(x.id)}" ${x.ok ? '' : 'disabled'}>Quick lesson</button>` : ''}</div>`;
    };
    return `<h3>Quick lessons</h3><p class="muted"><small>From teachers who travel with another player. The Guild carries the money and the lesson.</small></p><div class="board">${list.map(card).join('')}</div>`;
  };
  P.lessonAsk = function lessonAsk(id) {
    const g = this.g, x = quickOffers(g).find((o) => o.id === id);
    if (!x?.ok) { this.toast(x?.why || 'That lesson is not on offer any more.', 4000); return; }
    g.ui.choice?.(`Pay ${fmtCoins(x.price)} for ${MENTORS[id].name}'s quick lesson? You learn ${lessonName(x.cls, g.S.player)} at once. You have ${fmtCoins(g.S.coin)}.`, [
      { label: `Pay ${fmtCoins(x.price)}`, fn: () => { const r = quickLearn(g, id); if (r.err) this.toast(r.err, 4000); else setTimeout(() => g.ui.openDialogue(r.node), 0); } },
      { label: 'Not now', fn: () => {} },
    ]);
  };
  // What your character does while you are offline (game/coopaway.js): your choice, kept in the world for the host.
  P.awayHTML = function awayHTML() {
    const C = this.g.coop, cur = C.away.act();
    return `<h3>While you are away</h3><p class="muted">What your character does while you are offline and someone else hosts this world. It is placed where its work is, not walked there; others can see it, watch its fights, attack it or pick its pocket (it never dies, and each player can take money from it once a day). At about half what playing brings, with nothing at night.</p>
      <div class="col">${Object.entries(ACTS).filter(([id, a]) => !a.need || id === cur || (a.need === 'lair' && C.guild.canGuard())).map(([id, a]) => `<button class="btn${id === cur ? ' primary' : ''}" data-act="${id}"><b>${esc(a.name)}</b>${id === cur ? ' (chosen)' : ''}<br><small>${esc(a.text)}</small></button>`).join('')}</div>`;
  };
  // The world's clock and the votes (game/coopvote.js): the host asks, the other members vote.
  P.worldVoteHTML = function worldVoteHTML() {
    const g = this.g, C = g.coop, v = C.vote.v, sc = C.timeScale();
    const others = (C.world?.members || []).filter((x) => x.key !== C.meKey).length;
    let cur = '';
    if (v) {
      const can = C.guest && v.voters.includes(C.meKey), mine = C.vote.mine, left = Math.max(0, Math.ceil((v.until - Date.now()) / 1000));
      cur = `<div class="pcard"><b>Vote:</b> ${esc(v.by)} asks to ${esc(v.text)}. <small>Yes ${v.yes.length} of ${v.need} needed · no ${v.no.length} · ${left} s left</small>
        ${can && mine == null ? '<div class="row"><button class="btn small primary" data-vote="y">Vote yes</button><button class="btn small" data-vote="n">Vote no</button></div>' : can ? `<small> · you voted ${mine ? 'yes' : 'no'}</small>` : ''}</div>`;
    }
    return `<h3>The world</h3><p class="muted">The clock runs at ${sc}× (a day lasts ${Math.round(1440 / sc)} real minutes). Difficulty: <b>${esc(DF.diffName(g.S))}</b>.</p>${cur}
      ${C.host ? `<div class="row wrap"><button class="btn small" data-ask="rewind">Turn the world back…</button><button class="btn small" data-ask="speed">Clock speed…</button><button class="btn small" data-ask="difficulty">Difficulty…</button><button class="btn small" data-ask="remove">Remove a member…</button></div>
      <p class="muted">${others ? `Turning the world back needs two people: you and ${neededFor('rewind', others) === 1 ? 'one other player' : 'the others'} online in the world voting yes. The clock's speed and removing a member need a majority of the world's ${others} other member${others > 1 ? 's' : ''} (${needed(others)}), in the world` : 'Each needs nobody else: you are the only member'}. A rewind turns back the date and the story, as far back as Day 1, and brings back whoever has died since; never anyone's levels, items, coin, companions or what they own.</p>`
      : '<p class="muted">The host can ask to turn the world back, change the clock\'s speed, or remove a member. Turning the world back needs two people: the host and one other player online voting yes. The rest need a majority of all the other members.</p>'}`;
  };
  // (the host) what to ask for
  P.coopAskVote = function coopAskVote(kind) {
    const g = this.g, C = g.coop, V = C.vote, back = { label: 'Cancel', fn: () => this.openCoopPanel() };
    const ask = (k, arg) => { const why = V.propose(k, arg); this.toast(why || 'Asked: the other members vote now.', 4000); this.openCoopPanel(); };
    if (V.v) { this.toast('A vote is under way already.'); return; }
    if (kind === 'rewind') {
      const ds = V.dawns(), now = g.S.t;
      if (!ds.length) { this.toast('No dawn is kept yet: this device keeps the world as it is at each dawn (and when you first played it).', 5000); return; }
      return this.choice('Turn the world back to which dawn? Any since the world began, back to Day 1. The date, the story, the people and the land go back, and whoever has died since lives again (your own people too, back where they served); everyone keeps their levels, items, coin, companions and what they own. (Going back to Day 1 itself leaves the land as it is now.)', [
        ...ds.map((d) => { const h = (now - d.t) / 3600; return { label: `${fmtDay(d.t)}, ${fmtClock(d.t)} (${h < 24 ? `${Math.max(1, Math.round(h))} hour${Math.round(h) > 1 ? 's' : ''} ago` : `${(h / 24).toFixed(1)} days ago`})${d.first ? ': the world as it began' : ''}`, fn: () => ask('rewind', { day: d.day, t: d.t }) }; }),
        // (Day 1 as a fresh start: the chests opened since full again too: Game.freshChests)
        ...ds.filter((d) => d.day === dawnOf(START_TIME)).map((d) => ({ label: `${fmtDay(d.t)}, a fresh start: as the world began, and every chest opened since full again (not one that held a World Item or another one-of-a-kind piece)`, fn: () => ask('rewind', { day: d.day, t: d.t, fresh: true }) })),
        back]);
    }
    if (kind === 'speed') {
      const sc = C.timeScale();
      return this.choice(`The clock runs at ${sc}×. Ask for:`, [...SPEEDS.filter((s) => s !== sc).map((s) => ({ label: `${s}× (a day lasts ${Math.round(1440 / s)} real minutes)`, fn: () => ask('speed', { speed: s }) })), back]);
    }
    if (kind === 'difficulty') {
      const cur = DF.diffId(g.S);
      return this.choice(`The world is at ${DF.diffName(g.S)}. Ask the others to change it to (Insane only when a world is made):`, [...DF.LEVELS.filter((d) => d !== cur && d !== 'insane').map((d) => ({ label: `${DF.DIFFICULTY[d].name}: ${DF.DIFFICULTY[d].blurb}`, fn: () => ask('difficulty', { diff: d }) })), back]);
    }
    if (kind === 'remove') {
      const who = (C.world?.members || []).filter((x) => x.key !== C.meKey);
      if (!who.length) { this.toast('There are no other members.'); return; }
      return this.choice('Remove which member? Their character leaves with them (kept on their device, not deleted), what they owned here is no longer held for them, and they can come back only if the host lets them in. They have no vote on it.', [...who.map((x) => ({ label: x.name, fn: () => ask('remove', { key: x.key, name: x.name }) })), back]);
    }
  };
  // (a member) the host asks for a vote: a bar at the top, answered or left (not voting)
  P.coopVoteAsk = function coopVoteAsk(v, cb) {
    this.voteBox?.remove();
    const box = this.voteBox = el('div', 'coopask', `<span><b>${esc(v.by)}</b> asks to ${esc(v.text)}. ${v.need} yes vote${v.need > 1 ? 's' : ''} needed.</span><button class="btn small primary" data-y>Vote yes</button><button class="btn small" data-n>Vote no</button>`);
    this.root.appendChild(box);
    this.g.sfx('toast');
    const done = (yes) => { if (!box.isConnected) return; box.remove(); cb(yes); };
    box.querySelector('[data-y]').onclick = () => done(true);
    box.querySelector('[data-n]').onclick = () => done(false);
    setTimeout(() => box.remove(), Math.max(1000, v.until - Date.now()));
  };
  // a vote began, was voted on or ended
  P.coopVoteBar = function coopVoteBar(v, mine) {
    if (!v || mine != null) { this.voteBox?.remove(); this.voteBox = null; }
  };
  // Your party of players, in the co-op panel: who is in it, how much each brings, and room left.
  P.partyHTML = function partyHTML() {
    const C = this.g.coop, pt = C.party, p = pt.p;
    if (!p) return '<h3>Party</h3><p class="muted">You are not in a party with other players. Walk up to a player and press E (or tap them) to invite them or ask to join theirs.</p>';
    const rows = p.members.map((m) => `<div class="pcard"><b>${esc(m.key === C.meKey ? 'You' : m.name)}</b>${m.key === p.leader ? ' <small>leader</small>' : ''}${m.key !== p.leader ? ` <small>brings ${m.comps} companion${m.comps === 1 ? '' : 's'}</small>` : ''}${pt.leader && m.key !== C.meKey ? ` <button class="btn small" data-pgo="${esc(m.key)}">Let go</button>` : ''}</div>`).join('');
    return `<h3>Party</h3><div class="col">${rows}</div>${pt.leader ? `<p class="muted">Room left: ${Math.max(0, pt.room())}. Where you go, those with you come along.</p>` : ''}<div class="row"><button class="btn" data-pleave>Leave the party</button></div>`;
  };
  P.chatHTML = function chatHTML(l) { return l.sys ? `<div class="sys">${esc(l.text)}</div>` : `<div><b>${esc(l.from)}:</b> ${esc(l.text)}</div>`; };
  // a line said: shown at the side for a while, and in the panel
  P.coopChat = function coopChat(line) {
    const g = this.g;
    let box = this.chatBox;
    if (!box || !box.isConnected) { box = this.chatBox = el('div', 'coopchat'); this.root.appendChild(box); }
    const d = el('div', line.sys ? 'sys' : '', line.sys ? esc(line.text) : `<b>${esc(line.from)}:</b> ${esc(line.text)}`);
    box.appendChild(d);
    while (box.children.length > 6) box.firstChild.remove();
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 600); }, 12000);
    if (!line.sys) g.sfx('toast');
    const log = this.modal?.querySelector('.coopchat-log');
    if (log) { log.insertAdjacentHTML('beforeend', this.chatHTML(line)); log.scrollTop = 1e6; }
    this.coopChanged();
  };
  // Y: say something
  P.openChatInput = function openChatInput() {
    const g = this.g;
    if (!g.coop.online || this.chatIn) return;
    const f = this.chatIn = el('form', 'coopsay', '<input maxlength="200" placeholder="Say something (Enter to send, Esc to cancel)">');
    this.root.appendChild(f);
    const i = f.querySelector('input');
    const done = () => { f.remove(); this.chatIn = null; g.input.clearMove?.(); };
    f.addEventListener('submit', (e) => { e.preventDefault(); g.coop.sendChat(i.value); done(); });
    i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') done(); });
    i.addEventListener('blur', () => setTimeout(done, 100));
    setTimeout(() => i.focus(), 0);
  };

  // ------------------------------------------------------------------ another player
  // A question for you that must not take over what you are doing (an invitation, someone asking to join): a bar at
  // the top, answered or left to lapse.
  P.coopPrompt = function coopPrompt(html, yes, no, cb, ms = 60000) {
    const box = el('div', 'coopask', `<span>${html}</span><button class="btn small primary" data-y>${esc(yes)}</button><button class="btn small" data-n>${esc(no)}</button>`);
    this.root.appendChild(box);
    this.g.sfx('toast');
    const done = (v) => { if (!box.isConnected) return; box.remove(); cb(v); };
    box.querySelector('[data-y]').onclick = () => done(true);
    box.querySelector('[data-n]').onclick = () => done(false);
    const timer = setTimeout(() => done(false), ms);
    return () => { clearTimeout(timer); box.remove(); };
  };
  // Walked up to another player (Game.lookAhead): what you can do with them, as with anyone else.
  P.openPlayerMenu = function openPlayerMenu(key) {
    const g = this.g, C = g.coop, R = C.person(key);
    if (!R || !g.S) return;
    const party = C.party, same = party.inParty(key), name = R.name;
    const opts = [{ label: 'Say something to them', fn: () => this.coopWhisper(key) }];
    if (same) {
      if (party.leader) opts.push({ label: `Let ${name} go from your party`, fn: () => party.letGo(key) });
      opts.push({ label: 'Leave the party', fn: () => party.leave() });
    } else {
      if (!party.p || party.leader) opts.push({ label: `Invite ${name} into your party`, fn: () => { const why = party.invite(key); this.toast(why || `You asked ${name} into your party. Waiting for their answer…`, 4000); } });
      if (!party.p) {
        const lead = R.av?.pl, theirs = lead && lead !== key ? `their party (${C.nameOf(lead)} leads it)` : `${name}'s party`;
        opts.push({ label: `Ask to join ${theirs}`, fn: () => { const why = party.ask(key); this.toast(why || 'You asked. Waiting for an answer…', 4000); } });
      }
    }
    for (const fn of C.menu || []) for (const o of fn(key, R) || []) opts.push(o);
    opts.push({ label: 'Look at them', fn: () => this.coopInspect(key) });
    g.mode = 'menu';
    const c = R.char || {}, lvl = c.lvl ? `Lv ${c.lvl} ` : '';
    const m = this.open('small coopmenu', `<h2>${esc(name)} <small>${esc(lvl + (RACES[c.race]?.name || ''))}</small></h2>
      <p class="muted">${esc(playerLine(C, R))}</p>
      <div class="col">${opts.map((o, i) => `<button class="btn${o.danger ? ' danger' : ''}" data-i="${i}" ${o.disabled ? 'disabled' : ''}>${esc(o.label)}</button>`).join('')}</div>
      <div class="row"><button class="btn" data-close>Close</button></div>`);
    this.bind(m, '[data-i]', (d) => { const o = opts[+d.i]; if (!o.keep) this.close(true); this.syncMode(); o.fn(); });
  };
  P.coopWhisper = function coopWhisper(key) {
    const g = this.g, C = g.coop;
    if (this.chatIn) return;
    const f = this.chatIn = el('form', 'coopsay', `<input maxlength="200" placeholder="To ${esc(C.nameOf(key))} only (Enter to send, Esc to cancel)">`);
    this.root.appendChild(f);
    const i = f.querySelector('input');
    const done = () => { f.remove(); this.chatIn = null; g.input.clearMove?.(); };
    f.addEventListener('submit', (e) => { e.preventDefault(); if (!C.whisper(key, i.value) && i.value.trim()) this.toast('They are not in the world any more.'); done(); });
    i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') done(); });
    i.addEventListener('blur', () => setTimeout(done, 100));
    setTimeout(() => i.focus(), 0);
  };
  // What you can see of another player: their race, classes and what they wear.
  P.coopInspect = function coopInspect(key) {
    const g = this.g, C = g.coop, R = C.person(key);
    if (!R) return;
    const c = R.char || {}, cls = Object.entries(c.classes || {}).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${CH.className(id, c)} ${n}`).join(', ');
    const slots = { main: 'Main hand', off: 'Off hand', body: 'Body', head: 'Head', cloak: 'Cloak', acc1: 'Accessory', acc2: 'Accessory' };
    const worn = Object.entries(c.equip || {}).map(([s, id]) => `<div><small class="muted">${slots[s] || s}</small> ${esc(ITEMS[id]?.name || id)}</div>`).join('') || '<p class="muted">Nothing worn.</p>';
    const fol = [...R.fol.values()].map((F) => F.char?.name || F.char?.npc?.name).filter(Boolean);
    g.mode = 'menu';
    this.open('small', `<h2>${esc(R.name)} <small>${esc(c.name && c.name !== R.name ? c.name : '')}</small></h2>
      <p>Level ${c.lvl || '?'} ${esc(RACES[c.race]?.name || c.race || '')}${cls ? ` · ${esc(cls)}` : ''}</p>
      <h3>Wearing</h3><div class="col">${worn}</div>
      ${fol.length ? `<h3>With them</h3><p>${fol.map(esc).join(', ')}</p>` : ''}
      <div class="row"><button class="btn" data-close>Close</button></div>`);
  };
  // Fallen in a co-op world (game/coopdeath.js): how long until you wake at the temple. Alone in the world, with
  // nobody who could reach you, you can wake there at once instead (not when a player put you down: they get their
  // three minutes).
  P.coopDownBar = function coopDownBar(o) {
    if (!o) { this.downBar?.remove(); this.downBar = null; return; }
    if (!this.downBar?.isConnected) {
      this.downBar = el('div', 'coopdown', '<span></span><button class="btn small" data-wake hidden>Wake at the temple now</button>');
      this.root.appendChild(this.downBar);
      this.downBar.querySelector('[data-wake]').onclick = () => this.g.coop?.death?.wake();
    }
    const sp = this.downBar.querySelector('span');
    if (sp.textContent !== o.text) sp.textContent = o.text;
    this.downBar.querySelector('[data-wake]').hidden = !o.wake;
  };
  // One try at one piece a fallen player is wearing (game/coopdeath.js): the better the piece, the harder to take.
  P.coopLoot = function coopLoot(key) {
    const g = this.g, C = g.coop, R = C.person(key);
    if (!R?.av?.dn && !(R?.av?.dowe && R.av.dowe === C.meKey)) return;
    const D = C.death, slots = { main: 'Main hand', off: 'Off hand', body: 'Body', head: 'Head', hands: 'Hands', feet: 'Feet', cloak: 'Cloak', acc1: 'Accessory', acc2: 'Accessory' };
    const pieces = Object.entries(R.char?.equip || {}).filter(([, id]) => ITEMS[id]).map(([slot, id]) => ({ slot, id, chance: D.chance(id) }));
    g.mode = 'menu';
    const m = this.open('small', `<h2>${esc(R.name)}'s gear</h2>
      <p class="muted">One try, at one piece. Whatever happens, nobody can try for ${esc(R.name)}'s gear again for an hour. What is in their bag, and what their companions wear, cannot be taken.</p>
      <div class="col">${pieces.length ? pieces.map((p, i) => `<button class="btn" data-i="${i}"><small class="muted">${slots[p.slot] || p.slot}</small> ${esc(ITEMS[p.id].name)} · ${Math.round(p.chance * 100)}%</button>`).join('') : '<p class="muted">They are wearing nothing that can be taken.</p>'}</div>
      <div class="row"><button class="btn" data-close>Leave it</button></div>`);
    this.bind(m, '[data-i]', (d) => { const p = pieces[+d.i]; this.close(true); this.syncMode(); const why = D.roll(key, p.slot); this.toast(why || `You try to take ${R.name}'s ${ITEMS[p.id].name}…`, 3000); });
  };
  // ------------------------------------------------------------------ a member's character while they are away
  // Walked up to it (Game.lookAhead): see what it is doing, watch its fight, attack it, pick its pocket.
  P.openAwayMenu = function openAwayMenu(key) {
    const g = this.g, C = g.coop, A = C.away, R = A.shown.get(key), e = A.entry(key);
    if (!R || !e || !g.S) return;
    const name = e.name || C.nameOf(key), taken = A.takenToday(key), fight = R.at?.fight;
    const opts = [];
    if (fight) opts.push({ label: 'Watch the fight', fn: () => { const why = A.watch(key); if (why) this.toast(why); } });
    const job = C.hire.busy(key), offer = !job && C.hire.offerOf(key);
    if (job?.by === C.meKey) opts.push({ label: `Let ${name} go (${job.done} of ${job.n} ${job.unit}s done)`, fn: () => { C.hire.letGo(job.id); this.toast('You let them go. The Guild gives back what they did not earn.', 3500); } });
    if (offer) opts.push({ label: `Hire ${name}: ${termsText(offer.terms)}`, fn: () => this.hireAsk(key) });
    if (!A.problem(key)) opts.push({ label: `Attack ${name}`, danger: true, fn: () => this.awayAttack(key) });
    if (!fight && !job) opts.push({ label: taken ? 'Pick their pocket (you have had money from them today)' : `Pick their pocket (${Math.round(A.pickChance() * 100)}%: up to ${Math.round(PICK_SHARE * 100)}% of their purse)`, disabled: taken, fn: () => A.pick(key) });
    opts.push({ label: 'Look at them', fn: () => this.awayInspect(key) });
    g.mode = 'menu';
    const lvl = R.char?.lvl ? `Lv ${R.char.lvl} ` : '';
    const m = this.open('small coopmenu', `<h2>${esc(name)} <small>${esc(lvl + (RACES[R.char?.race]?.name || ''))}</small></h2>
      <p>${esc(name)}'s player is away. Their character is ${esc(A.doing(e, key))}${(e.kit?.chars?.length || 1) > 1 ? `, with ${e.kit.chars.length - 1} of their party` : ''}, and does not answer you.</p>
      <div class="col">${opts.map((o, i) => `<button class="btn${o.danger ? ' danger' : ''}" data-i="${i}" ${o.disabled ? 'disabled' : ''}>${esc(o.label)}</button>`).join('')}</div>
      <div class="row"><button class="btn" data-close>Close</button></div>`);
    this.bind(m, '[data-i]', (d) => { const o = opts[+d.i]; this.close(true); this.syncMode(); o.fn(); });
  };
  P.awayAttack = function awayAttack(key) {
    const g = this.g, A = g.coop.away, e = A.entry(key), name = e?.name || 'them';
    const town = g.coop.pvp.inTown(), coin = A.takenToday(key) ? 0 : Math.floor(carried(e) * KO_SHARE);
    const what = `Their party fights on Auto. They never die: beaten, they are carried back to where they last slept${coin ? `, and ${fmtCoins(coin)} of their purse (${Math.round(KO_SHARE * 100)}%) is yours` : A.takenToday(key) ? ', and you have had money from them today already' : ''}. If you lose, it is as losing to ${name}: ${town ? 'knocked out to the inn' : 'down where you fall (half your coin spills)'}.`;
    const hunt = g.coop.wanted?.hunting(key); // (game/coopwanted.js) you hold their wanted poster: no crime, and it brings them in
    g.ui.choice?.(`Attack ${name}'s character? ${what}${hunt ? ` You hold ${name}'s wanted poster: beating it brings them in, the town pays you, and it is no crime.` : town ? ' This is a town: it is assault, a crime the guards punish if they see it.' : ''}`, [
      { label: `Attack ${name}`, fn: () => { const why = A.attack(key); if (why) this.toast(why); } },
      { label: 'Leave them be', fn: () => {} },
    ]);
  };
  P.awayInspect = function awayInspect(key) {
    const g = this.g, A = g.coop.away, R = A.shown.get(key), e = A.entry(key);
    if (!R || !e) return;
    const c = R.char || {}, cls = Object.entries(c.classes || {}).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${CH.className(id, c)} ${n}`).join(', ');
    const slots = { main: 'Main hand', off: 'Off hand', body: 'Body', head: 'Head', cloak: 'Cloak', acc1: 'Accessory', acc2: 'Accessory' };
    const worn = Object.entries(c.equip || {}).map(([s, id]) => `<div><small class="muted">${slots[s] || s}</small> ${esc(ITEMS[id]?.name || id)}</div>`).join('') || '<p class="muted">Nothing worn.</p>';
    const fol = (e.kit?.chars || []).filter((x) => !x.isPlayer).map((x) => x.name);
    g.mode = 'menu';
    this.open('small', `<h2>${esc(e.name)} <small>${esc(c.name && c.name !== e.name ? c.name : '')} · away</small></h2>
      <p>Level ${c.lvl || '?'} ${esc(RACES[c.race]?.name || c.race || '')}${cls ? ` · ${esc(cls)}` : ''}</p>
      <h3>Wearing</h3><div class="col">${worn}</div>
      ${fol.length ? `<h3>With them</h3><p>${fol.map(esc).join(', ')}</p>` : ''}
      <div class="row"><button class="btn" data-close>Close</button></div>`);
  };
  // Back from being away (game/coopaway.js returned): what your character did.
  P.coopAwaySummary = function coopAwaySummary(o) {
    const g = this.g;
    if (this.modal || g.mode !== 'explore') { this.toast(`While you were away: ${o.lines.join(' ')}`, 8000); return; }
    g.mode = 'menu';
    this.open('small', `<h2>While you were away</h2>
      ${o.lines.length ? `<div class="col">${o.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>` : '<p class="muted">Nothing came of it.</p>'}
      ${o.log.length ? `<h3>What happened</h3><div class="col">${o.log.map((l) => `<div><small>${esc(l)}</small></div>`).join('')}</div>` : ''}
      <div class="row"><button class="btn primary" data-close>Good</button></div>`);
  };
  P.partyChanged = function partyChanged() {
    if (this.menuTab === 'party' && this.modal?.querySelector('.tabbody')) this.renderTab();
    if (this.modal?.classList.contains('coop')) this.openCoopPanel();
  };
}
// "In your party · fighting" and the like, under a player's name in their menu
function playerLine(C, R) {
  const a = R.av || {}, out = [];
  if (C.party.inParty(R.key)) out.push(C.party.p.leader === R.key ? 'Leads your party' : 'In your party');
  else if (a.pl) out.push(a.pl === R.key ? 'Leads a party' : `In ${C.nameOf(a.pl)}'s party`);
  if (a.mode === 'battle') out.push('in a fight');
  else if (a.mode === 'menu' || a.mode === 'dialogue') out.push('busy');
  return out.join(' · ') || 'On their own';
}
