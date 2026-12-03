// Presents a Battle in the voxel world: tile overlay, unit models, animated events, and the
// player's command interface (touch and mouse).
import { THREE } from '../render/renderer.js';
import { humanoid, animate, playAction, flash, disposeModel, presetModel } from '../render/models.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { STATUS_NAMES, cheb } from '../rpg/combat.js';
import { lookForChar, modelForNPC, modelForMonster } from './entities.js';
import { el, esc } from '../ui/dom.js';

const COL = { base: new THREE.Color(0.1, 0.12, 0.16), move: new THREE.Color(0.2, 0.5, 1.0), target: new THREE.Color(1.0, 0.3, 0.25), area: new THREE.Color(1.0, 0.8, 0.2), cur: new THREE.Color(0.3, 1.0, 0.5), ally: new THREE.Color(0.4, 1.0, 0.6), heal: new THREE.Color(0.3, 1, 0.5) };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class BattleView {
  constructor(game) {
    this.g = game;
    this.root = document.getElementById('battle-ui');
    this.labels = document.getElementById('labels');
    this.models = new Map();
    this.floaters = [];
    this.mode = null;
    this.speed = 1;
    this.auto = false;
  }
  get r() { return this.g.r; }
  wpos(x, z) { const G = this.b.grid; return new THREE.Vector3(G.ox + x + 0.5, G.height[z * G.w + x], G.oz + z + 0.5); }

  start(battle, opts = {}) {
    this.b = battle; this.opts = opts;
    this.busy = false; this.sel = null; this.pending = null; this.over = false;
    const G = battle.grid;
    // tiles
    const geo = new THREE.BoxGeometry(0.94, 0.06, 0.94);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false });
    this.tiles = new THREE.InstancedMesh(geo, mat, G.w * G.h);
    this.tiles.renderOrder = 5;
    const m = new THREE.Matrix4();
    for (let z = 0; z < G.h; z++) for (let x = 0; x < G.w; x++) {
      const i = z * G.w + x;
      m.makeTranslation(G.ox + x + 0.5, G.height[i] + 0.04, G.oz + z + 0.5);
      if (G.blocked[i]) m.scale(new THREE.Vector3(0.001, 0.001, 0.001));
      this.tiles.setMatrixAt(i, m);
      this.tiles.setColorAt(i, COL.base);
    }
    this.tiles.instanceMatrix.needsUpdate = true;
    this.r.scene.add(this.tiles);
    for (const u of battle.units) this.addModel(u);
    this.camYaw = this.g.camera.yaw; this.camPitch = 0.95; this.camDist = Math.max(11, G.w * 0.95);
    this.center = this.wpos(Math.floor(G.w / 2), Math.floor(G.h / 2));
    this.camCenter = this.center.clone();
    this.root.style.display = 'block';
    this.renderUI();
    this.log(`<b>${esc(battle.title)}</b>`);
    setTimeout(() => this.advance(), 400);
  }
  addModel(u) {
    let model;
    if (u.kind === 'char') model = humanoid(lookForChar(u.ref));
    else if (u.kind === 'npc') model = u.npcRec ? modelForNPC(u.npcRec) : presetModel(u.model || 'bandit', { seed: u.uid, look: u.look });
    else model = u.npcRec ? modelForNPC(u.npcRec) : modelForMonster(u.mid);
    const p = this.wpos(u.x, u.z);
    model.position.copy(p);
    model.rotation.y = Math.atan2(u.fx, u.fz);
    this.r.scene.add(model);
    this.models.set(u.uid, model);
    const lab = el('div', 'ulabel ' + u.side);
    lab.innerHTML = `<div class="un">${esc(u.name)}</div><div class="uhp"><i></i></div>`;
    this.labels.appendChild(lab);
    model.userData.label = lab;
    return model;
  }
  end() {
    for (const [, m] of this.models) { this.r.scene.remove(m); m.userData.label?.remove(); disposeModel(m); }
    this.models.clear();
    this.r.scene.remove(this.tiles); this.tiles.geometry.dispose(); this.tiles.material.dispose();
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
    this.root.style.display = 'none';
    this.root.innerHTML = '';
  }

  // ------------------------------------------------------------------ flow
  async advance() {
    const b = this.b;
    while (b.state === 'active') {
      const u = b.next();
      if (b.events.length) await this.play(b.events.splice(0));
      if (!u) break;
      this.focus(u);
      if (u.controlled && !this.auto) { this.beginPlayerTurn(u); return; }
      await sleep(260 / this.speed);
      b.runAI(u);
      await this.play(b.events.splice(0));
    }
    this.finish();
  }
  finish() {
    if (this.over) return;
    this.over = true;
    this.clearTiles();
    this.renderUI();
    setTimeout(() => this.g.endBattle(this.b), 900);
  }
  focus(u) { this.cur = u; this.camCenter = this.wpos(u.x, u.z); this.renderUI(); }

  beginPlayerTurn(u) {
    this.cur = u; this.mode = 'move'; this.pending = null;
    this.showMove();
    this.renderUI();
  }
  async afterAction() {
    const b = this.b, u = this.cur;
    this.busy = true;
    await this.play(b.events.splice(0));
    this.busy = false;
    if (b.state !== 'active') { this.finish(); return; }
    if (!u.alive) { this.advance(); return; }
    if (u.moved && u.acted) { b.endTurn(u); await this.play(b.events.splice(0)); this.advance(); return; }
    this.mode = u.moved ? 'act' : 'move';
    this.pending = null;
    if (this.mode === 'move') this.showMove(); else this.clearTiles(true);
    this.renderUI();
  }

  // ------------------------------------------------------------------ tiles
  clearTiles(keepCur) {
    const G = this.b.grid;
    for (let i = 0; i < G.w * G.h; i++) this.tiles.setColorAt(i, COL.base);
    if (keepCur && this.cur) this.tiles.setColorAt(this.cur.z * G.w + this.cur.x, COL.cur);
    this.tiles.instanceColor.needsUpdate = true;
    this.hl = new Map();
  }
  paint(cells, col, kind) {
    const G = this.b.grid;
    for (const [x, z] of cells) { const i = z * G.w + x; this.tiles.setColorAt(i, col); this.hl.set(x + ',' + z, kind); }
    this.tiles.instanceColor.needsUpdate = true;
  }
  showMove() {
    this.clearTiles(true);
    const u = this.cur;
    if (!u.moved) this.paint([...this.b.reachable(u).values()].filter((n) => n.x !== u.x || n.z !== u.z).map((n) => [n.x, n.z]), COL.move, 'move');
    // also show what can be attacked from here
    if (!u.acted) this.paint(this.b.targetCells(u, 'attack'), COL.target, 'attack');
  }
  showTargets(abId, itemId) {
    this.clearTiles(true);
    const u = this.cur;
    let cells;
    if (itemId) cells = this.itemCells(u, itemId);
    else cells = this.b.targetCells(u, abId);
    const ab = ABILITIES[abId];
    const friendly = itemId ? !(ITEMS[itemId].use.dmg) : ab && (ab.kind === 'heal' || ab.kind === 'buff');
    this.paint(cells, friendly ? COL.heal : COL.target, 'target');
    return cells;
  }
  itemCells(u, id) {
    const U = ITEMS[id].use;
    if (U.cast) return this.b.targetCells(u, U.cast);
    if (U.flee) return [[u.x, u.z]];
    const r = U.dmg ? U.range || 4 : 1;
    const out = [];
    for (let z = u.z - r; z <= u.z + r; z++) for (let x = u.x - r; x <= u.x + r; x++) {
      if (!this.b.inside(x, z)) continue;
      const t = this.b.unitAt(x, z);
      if (U.dmg) out.push([x, z]);
      else if (t && !this.b.hostile(u, t)) out.push([x, z]);
    }
    return out;
  }

  // ------------------------------------------------------------------ input
  onClick(cx, cy) {
    if (!this.b || this.busy || this.over || !this.cur?.controlled || this.auto) return;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, this.r.camera);
    const hit = ray.intersectObject(this.tiles)[0];
    let cell = null;
    if (hit && hit.instanceId != null) cell = [hit.instanceId % this.b.grid.w, Math.floor(hit.instanceId / this.b.grid.w)];
    else {
      // click on a unit model
      for (const [uid, m] of this.models) {
        if (ray.intersectObject(m, true).length) { const u = this.b.units.find((v) => v.uid === uid && v.alive); if (u) { cell = [u.x, u.z]; break; } }
      }
    }
    if (!cell) return;
    this.onCell(cell[0], cell[1]);
  }
  onCell(x, z) {
    const u = this.cur, b = this.b;
    const kind = this.hl?.get(x + ',' + z);
    const t = b.unitAt(x, z);
    this.inspect = t || null;
    if (this.mode === 'move' || this.mode === 'act') {
      if (kind === 'move') { b.move(u, x, z); this.afterAction(); return; }
      if (kind === 'attack') { if (b.act(u, 'attack', x, z)) this.afterAction(); return; }
      this.renderUI();
      return;
    }
    if (this.mode === 'target') {
      if (kind !== 'target') { this.renderUI(); return; }
      const { ab, item } = this.sel;
      const A = ABILITIES[ab];
      const needsConfirm = (A && (A.aoe || A.line) && A.target !== 'self') || (item && ITEMS[item].use.aoe);
      if (needsConfirm && (!this.pending || this.pending[0] !== x || this.pending[1] !== z)) {
        this.pending = [x, z];
        this.showTargets(ab, item);
        const area = item ? this.areaCells(x, z, ITEMS[item].use.aoe || 0) : b.area(u, ab, x, z);
        this.paint(area, COL.area, 'target');
        this.toast('Tap again to confirm');
        return;
      }
      const ok = item ? b.useItem(u, item, x, z) : b.act(u, ab, x, z);
      this.sel = null;
      if (ok) this.afterAction(); else { this.toast('Cannot do that.'); this.mode = u.moved ? 'act' : 'move'; this.showMove(); this.renderUI(); }
    }
  }
  areaCells(x, z, r) { const out = []; for (let zz = z - r; zz <= z + r; zz++) for (let xx = x - r; xx <= x + r; xx++) if (this.b.inside(xx, zz)) out.push([xx, zz]); return out; }
  choose(ab, item) {
    const u = this.cur;
    if (item) {
      const U = ITEMS[item].use;
      if (U.flee) { this.b.useItem(u, item, u.x, u.z); this.afterAction(); return; }
    } else {
      const A = ABILITIES[ab];
      const why = this.b.canUse(u, ab);
      if (why) { this.toast(why); return; }
      if (A.target === 'self') { this.b.act(u, ab, u.x, u.z); this.afterAction(); return; }
    }
    this.sel = { ab, item };
    this.mode = 'target';
    this.pending = null;
    const cells = this.showTargets(ab, item);
    if (!cells.length) { this.toast('No valid targets in range. Move closer first.'); this.mode = u.moved ? 'act' : 'move'; this.showMove(); }
    this.renderUI();
  }
  cancel() { if (!this.cur) return; this.sel = null; this.pending = null; this.mode = this.cur.moved ? 'act' : 'move'; this.showMove(); this.renderUI(); }
  async waitTurn() {
    const u = this.cur;
    this.clearTiles();
    this.b.endTurn(u);
    this.cur = null;
    this.renderUI();
    await this.play(this.b.events.splice(0));
    this.advance();
  }
  async autoTurn() {
    const u = this.cur;
    this.clearTiles();
    this.cur = null;
    this.busy = true;
    if (u.moved || u.acted) { this.b.endTurn(u); } else this.b.runAI(u);
    await this.play(this.b.events.splice(0));
    this.busy = false;
    this.advance();
  }
  async flee() {
    const u = this.cur;
    if (!this.b.canFlee) { this.toast('You cannot flee from this battle!'); return; }
    this.b.tryFlee(u);
    await this.afterAction();
  }

  // ------------------------------------------------------------------ animation of events
  async play(events) {
    for (const e of events) {
      if (e.text) this.log(esc(e.text));
      const m = e.uid && this.models.get(e.uid);
      const u = e.uid && this.b.units.find((v) => v.uid === e.uid);
      switch (e.type) {
        case 'move': {
          for (let i = 1; i < e.path.length; i++) {
            const [x, z] = e.path[i], [px, pz] = e.path[i - 1];
            const a = this.wpos(px, pz), b2 = this.wpos(x, z);
            m.rotation.y = Math.atan2(x - px, z - pz);
            await this.tween(160 / this.speed, (t) => { m.position.lerpVectors(a, b2, t); m.position.y += Math.sin(t * Math.PI) * (Math.abs(b2.y - a.y) > 0.5 ? 0.6 : 0.12); animate(m, 0.016, 'walk'); });
          }
          if (u) this.camCenter = this.wpos(u.x, u.z);
          break;
        }
        case 'teleport': m.position.copy(this.wpos(e.x, e.z)); await sleep(150 / this.speed); break;
        case 'act': {
          if (!m) break;
          const tp = this.wpos(e.tx, e.tz);
          if (e.tx !== u.x || e.tz !== u.z) m.rotation.y = Math.atan2(tp.x - m.position.x, tp.z - m.position.z);
          playAction(m, e.anim === 'shoot' ? 'shoot' : e.anim === 'cast' ? 'cast' : 'attack', 0.45 / this.speed);
          const ab = ABILITIES[e.ability];
          const ranged = e.anim === 'shoot' || (e.anim === 'cast' && (e.tx !== u.x || e.tz !== u.z) && ab?.kind !== 'heal' && ab?.kind !== 'buff');
          await sleep(180 / this.speed);
          if (ranged) await this.projectile(m.position, tp, ab?.dtype || 'weapon');
          else await sleep(120 / this.speed);
          break;
        }
        case 'damage': if (m) { flash(m); this.float(m, `-${e.amount}${e.crit ? '!' : ''}`, e.crit ? 'crit' : 'dmg'); } await sleep(170 / this.speed); break;
        case 'absorb': if (m) this.float(m, `(${e.amount})`, 'absorb'); break;
        case 'heal': if (m) this.float(m, `+${e.amount}`, 'heal'); await sleep(120 / this.speed); break;
        case 'miss': if (m) this.float(m, 'Miss', 'miss'); await sleep(140 / this.speed); break;
        case 'immune': if (m) this.float(m, 'No effect', 'miss'); await sleep(160 / this.speed); break;
        case 'resist': if (m) this.float(m, 'Resist', 'miss'); break;
        case 'status': if (m) this.float(m, STATUS_NAMES[e.status] || e.status, 'status'); await sleep(90 / this.speed); break;
        case 'death': if (m) { m.userData.dead = true; m.userData.label?.classList.add('dead'); } await sleep(300 / this.speed); break;
        case 'vanish': case 'flee': if (m) { this.r.scene.remove(m); m.userData.label?.remove(); this.models.delete(e.uid); } await sleep(150 / this.speed); break;
        case 'summon': { const mm = this.addModel(e.unit); mm.scale.setScalar(0.01); await this.tween(300 / this.speed, (t) => mm.scale.setScalar(Math.max(0.01, t))); break; }
        case 'skip': await sleep(250 / this.speed); break;
        default: break;
      }
    }
    this.renderUI();
  }
  tween(ms, fn) {
    return new Promise((res) => {
      const t0 = performance.now();
      const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(step); else res(); };
      step();
    });
  }
  projectile(from, to, dtype) {
    const colors = { fire: 0xff7a2a, holy: 0xfff0a0, negative: 0x8a3aff, arcane: 0x7ab0ff, lightning: 0xd0e8ff, acid: 0x9aff3a, cold: 0xa0e8ff, pierce: 0xd8d0c0, weapon: 0xd8d0c0 };
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(dtype === 'pierce' || dtype === 'weapon' ? 0.06 : 0.16, 8, 6), new THREE.MeshBasicMaterial({ color: colors[dtype] || 0xffffff }));
    this.r.scene.add(mesh);
    const a = from.clone().add(new THREE.Vector3(0, 1.2, 0)), b = to.clone().add(new THREE.Vector3(0, 1.0, 0));
    const ms = Math.min(420, 90 + a.distanceTo(b) * 35) / this.speed;
    return this.tween(ms, (t) => { mesh.position.lerpVectors(a, b, t); mesh.position.y += Math.sin(t * Math.PI) * 0.6; }).then(() => { this.r.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
  }
  float(model, text, cls) {
    const f = el('div', 'floater ' + cls);
    f.textContent = text;
    this.labels.appendChild(f);
    this.floaters.push({ el: f, model, t: 0 });
  }
  toast(t) { this.g.ui.toast(t); }
  log(html) {
    const L = this.root.querySelector('.blog');
    if (!L) { this.pendingLog = (this.pendingLog || []).concat(html); return; }
    const d = el('div'); d.innerHTML = html; L.appendChild(d);
    while (L.children.length > 40) L.firstChild.remove();
    L.scrollTop = L.scrollHeight;
  }

  // ------------------------------------------------------------------ per-frame
  update(dt) {
    if (!this.b) return;
    const cam = this.r.camera;
    const inp = this.g.input;
    if (!this.g.ui.modalOpen()) {
      this.camYaw -= inp.look.dx * 0.006;
      this.camPitch = Math.min(1.35, Math.max(0.45, this.camPitch + inp.look.dy * 0.004));
      this.camDist = Math.min(26, Math.max(6, this.camDist + inp.zoom * 1.2));
      for (const c of inp.clicks) this.onClick(c.x, c.y);
      if (inp.was('Escape')) this.cancel();
    }
    this.center.lerp(this.camCenter, Math.min(1, dt * 3));
    const c = this.center;
    cam.position.set(c.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist, c.y + 1 + Math.sin(this.camPitch) * this.camDist, c.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist);
    cam.lookAt(c.x, c.y + 0.8, c.z);
    const W = window.innerWidth, H = window.innerHeight, v = new THREE.Vector3();
    for (const [uid, m] of this.models) {
      const u = this.b.units.find((x) => x.uid === uid);
      if (!m.userData.moving) animate(m, dt, m.userData.dead ? 'dead' : u && this.cur === u ? 'idle' : u && u.statuses.some((s) => s.id === 'sleep' || s.id === 'stun') ? 'hit' : 'idle');
      const lab = m.userData.label;
      if (!lab || !u) continue;
      v.copy(m.position); v.y += (m.userData.height || 1.8) + 0.35;
      v.project(cam);
      const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      lab.style.display = on && (u.alive || m.userData.dead) ? 'block' : 'none';
      lab.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
      lab.querySelector('i').style.width = `${Math.max(0, (u.hp / u.maxHp) * 100)}%`;
      lab.classList.toggle('cur', this.cur === u);
    }
    for (const f of [...this.floaters]) {
      f.t += dt;
      v.copy(f.model.position); v.y += (f.model.userData.height || 1.8) + 0.4 + f.t * 0.8;
      v.project(cam);
      f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
      f.el.style.opacity = String(Math.max(0, 1 - f.t / 1.3));
      if (f.t > 1.3) { f.el.remove(); this.floaters.splice(this.floaters.indexOf(f), 1); }
    }
  }

  // ------------------------------------------------------------------ DOM
  renderUI() {
    const b = this.b, u = this.cur;
    const logHTML = this.root.querySelector('.blog')?.innerHTML || (this.pendingLog || []).map((h) => `<div>${h}</div>`).join('');
    this.pendingLog = null;
    const order = b.preview(9).map((x) => `<span class="tu ${x.side}${x === u ? ' now' : ''}">${esc(x.name.split(' ')[0])}</span>`).join('');
    let panel = '';
    if (u && u.alive) {
      const sts = u.statuses.map((s) => `<span class="st">${STATUS_NAMES[s.id] || s.id}${s.turns < 50 ? ' ' + s.turns : ''}</span>`).join('');
      panel = `<div class="bunit"><b>${esc(u.name)}</b> <small>Lv ${u.lvl}</small>
        <div class="bar hp"><i style="width:${(u.hp / u.maxHp) * 100}%"></i><span>HP ${u.hp}/${u.maxHp}</span></div>
        ${u.maxMp ? `<div class="bar mp"><i style="width:${(u.mp / u.maxMp) * 100}%"></i><span>MP ${u.mp}/${u.maxMp}</span></div>` : ''}
        <div class="bar sp"><i style="width:${(u.sp / u.maxSp) * 100}%"></i><span>SP ${u.sp}/${u.maxSp}</span></div><div class="sts">${sts}</div></div>`;
    }
    let actions = '';
    if (u && u.controlled && !this.auto && !this.over && b.state === 'active') {
      if (this.mode === 'skills') {
        actions = `<div class="blist">${u.abilities.filter((id) => id !== 'attack' && !ABILITIES[id].fieldOnly).map((id) => {
          const A = ABILITIES[id], why = b.canUse(u, id);
          const cost = [A.mp ? `${A.mp} MP` : '', A.sp ? `${A.sp} SP` : '', A.tier ? `T${A.tier}` : ''].filter(Boolean).join(' · ');
          return `<button class="bskill" data-ab="${id}" ${why ? 'disabled' : ''} title="${esc(A.desc || '')}"><b>${esc(A.name)}</b><small>${cost}${why ? ' — ' + esc(why) : ''}</small><em>${esc(A.desc || '')}</em></button>`;
        }).join('') || '<p>No skills yet.</p>'}</div><button class="bbtn" data-cmd="back">Back</button>`;
      } else if (this.mode === 'items') {
        const items = this.g.S.inv.filter((s) => ITEMS[s.id]?.use?.battle);
        actions = `<div class="blist">${items.map((s) => `<button class="bskill" data-item="${s.id}"><b>${esc(ITEMS[s.id].name)} ×${s.n}</b><em>${esc(ITEMS[s.id].desc || '')}</em></button>`).join('') || '<p>No usable items.</p>'}</div><button class="bbtn" data-cmd="back">Back</button>`;
      } else if (this.mode === 'target') {
        const name = this.sel.item ? ITEMS[this.sel.item].name : ABILITIES[this.sel.ab].name;
        actions = `<div class="bhint">${esc(name)}: choose a target on the highlighted tiles.</div><button class="bbtn" data-cmd="back">Cancel</button>`;
      } else {
        actions = `<div class="bhint">${u.moved ? '' : 'Blue: move. '}${u.acted ? '' : 'Red: attack.'} Tap a tile.</div>
          <button class="bbtn" data-cmd="skills" ${u.acted ? 'disabled' : ''}>Skills</button>
          <button class="bbtn" data-cmd="items" ${u.acted ? 'disabled' : ''}>Items</button>
          <button class="bbtn" data-cmd="wait">${u.moved || u.acted ? 'End turn' : 'Defend'}</button>
          <button class="bbtn" data-cmd="auto">Auto</button>
          ${b.canFlee ? `<button class="bbtn" data-cmd="flee" ${u.acted ? 'disabled' : ''}>Flee</button>` : ''}`;
      }
    } else if (this.over || b.state !== 'active') actions = `<div class="bhint big">${b.state === 'victory' ? 'Victory!' : b.state === 'fled' ? 'You escaped.' : b.state === 'defeat' ? 'Defeat...' : ''}</div>`;
    else actions = `<div class="bhint">${u ? esc(u.name) + ' is acting…' : ''}</div>`;
    const ins = this.inspect && this.inspect.alive ? `<div class="binspect"><b>${esc(this.inspect.name)}</b> Lv ${this.inspect.lvl} — HP ${this.inspect.hp}/${this.inspect.maxHp}${this.inspect.statuses.length ? ' — ' + this.inspect.statuses.map((s) => STATUS_NAMES[s.id] || s.id).join(', ') : ''}${this.inspect.tags?.includes('undead') ? ' — undead' : ''}</div>` : '';
    this.root.innerHTML = `<div class="border">${order}</div>${ins}<div class="bpanel">${panel}<div class="bactions">${actions}</div></div>
      <div class="bside"><button class="bbtn small" data-cmd="speed">Speed ×${this.speed}</button><button class="bbtn small ${this.auto ? 'on' : ''}" data-cmd="autoall">Auto-battle ${this.auto ? 'ON' : 'off'}</button></div>
      <div class="blog">${logHTML}</div>`;
    const L = this.root.querySelector('.blog'); L.scrollTop = L.scrollHeight;
    this.root.querySelectorAll('[data-cmd]').forEach((bt) => bt.onclick = () => this.cmd(bt.dataset.cmd));
    this.root.querySelectorAll('[data-ab]').forEach((bt) => bt.onclick = () => this.choose(bt.dataset.ab));
    this.root.querySelectorAll('[data-item]').forEach((bt) => bt.onclick = () => this.choose(null, bt.dataset.item));
  }
  cmd(c) {
    if (this.busy) return;
    if (c === 'speed') { this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : 1; this.renderUI(); return; }
    if (c === 'autoall') { this.auto = !this.auto; this.renderUI(); if (this.auto && this.cur?.controlled && !this.busy) this.autoTurn(); return; }
    if (!this.cur) return;
    if (c === 'skills') { this.mode = 'skills'; this.renderUI(); }
    else if (c === 'items') { this.mode = 'items'; this.renderUI(); }
    else if (c === 'back') this.cancel();
    else if (c === 'wait') this.waitTurn();
    else if (c === 'auto') this.autoTurn();
    else if (c === 'flee') this.flee();
  }
}
void cheb;
