// The cinematic test stage: a small map of its own (a stone circle on a plaza, a ruined wall, a hill to watch from,
// trees and rocks) that the game swaps in while you work on a scene, and the developer preview panel over it:
// pick or paste a scene, see what the validator says, play, pause, scrub, step, change speed, jump to a step,
// fly a free camera, try another hour, weather or watching place, copy the scene out as JSON. Nothing on the stage
// touches your save: the borderlands are put back exactly as they were when you leave (their World object is kept
// aside, not rebuilt), saving is refused while it is open, and blocks a scene breaks are mended between runs.
//
// It also installs window.OverlordCine, the console API (docs/CINEMATICS.md "The developer API").
import { B } from '../data/blocks.js';
import { World } from '../world/world.js';
import { idx, computeTop, tree } from '../world/gen.js';
import { Painter } from '../world/structures.js';
import { WORLD, BIOME } from '../world/geo.js';
import { hash2 } from '../core/math.js';
import { FORMAT_VERSION, STEPS, WEATHER, registerStep, occurrences } from './format.js';
import { compileScene } from './compile.js';
import { CinemaPlayer, registerRuntime } from './player.js';
import { SCENES, EVENTS, registerScene, registerEvent, checkScene, checkEvent, checkAll, modelList, abilityList, monsterList } from './registry.js';
import { cineState, condCtx, verdict, spotsOf, occKey } from './world.js';
import { MONTHS } from '../sim/time.js';

const { CS, H } = WORLD;
export const STAGE = { X: 160, Z: 160, base: 24, centre: { x: 80, z: 80 } };
const BASE = STAGE.base, CX = STAGE.centre.x, CZ = STAGE.centre.z;
// the places the stage's observer can stand (scenes' `observer` shots look from there)
export const STAGE_SPOTS = [
  { id: 'hill', label: 'The hill (north-east)', x: 124, z: 40 },
  { id: 'wall', label: 'The ruined wall (south)', x: 80, z: 50 },
  { id: 'edge', label: 'The plaza\'s edge (west)', x: 58, z: 80 },
  { id: 'dais', label: 'The dais (north)', x: 80, z: 108 },
];

// ------------------------------------------------------------------------------------------------- the map
const hill = (x, z) => 7 * Math.exp(-((x - 124) ** 2 + (z - 40) ** 2) / 260);
export function stageHeight(x, z) {
  const r = Math.hypot(x - CX, z - CZ);
  const roll = r > 40 ? Math.sin(x * 0.11) * Math.cos(z * 0.09) * Math.min(1, (r - 40) / 20) * 1.6 : 0;
  return BASE + Math.round(roll + hill(x, z));
}
const pillarAt = (x, z) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, px = Math.round(CX + Math.sin(a) * 16), pz = Math.round(CZ + Math.cos(a) * 16); if (x >= px && x <= px + 1 && z >= pz && z <= pz + 1) return i; } return -1; };
export class StageGenerator {
  constructor() { this.X = STAGE.X; this.Z = STAGE.Z; this.region = 'stage'; this.flags = {}; this.plan = { meta: {}, buildings: {}, list: [] }; }
  placeAt() { return null; }
  regionName() { return 'The cinematic stage'; }
  get full() { return 'The cinematic stage'; }
  get margin() { return 4; }
  exitAt() { return false; }
  heightAt(x, z) { return stageHeight(x, z); }
  flagged() { return []; }
  chunksOf() { return []; }
  mapImage() { return null; }
  generate(cx, cz) {
    const data = new Uint8Array(CS * CS * H), biome = new Uint8Array(CS * CS), heights = new Int16Array(CS * CS), part = new Uint16Array(CS * CS);
    const x0 = cx * CS, z0 = cz * CS;
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = x0 + lx, z = z0 + lz, h = stageHeight(x, z), r = Math.hypot(x - CX, z - CZ);
      heights[lz * CS + lx] = h; biome[lz * CS + lx] = BIOME.PLAINS;
      const plaza = r <= 11.5, path = !plaza && r < 60 && (Math.abs(x - CX) <= 1 || Math.abs(z - CZ) <= 1);
      const top = plaza ? (r > 10.5 ? B.STONEBRICK : B.COBBLE) : path ? B.PATH : r < 22 && hash2(x, z, 5) < 0.2 ? B.MOSS : B.GRASS;
      for (let y = 0; y <= h; y++) data[idx(lx, y, lz)] = y === h ? top : y >= h - 3 ? B.DIRT : B.STONE;
      // the stone circle: eight weathered pillars round the plaza
      const pi = pillarAt(x, z);
      if (pi >= 0) { const ph = pi % 3 === 1 ? 3 : 5; for (let y = h + 1; y <= h + ph; y++) data[idx(lx, y, lz)] = hash2(x, y, z) < 0.25 ? B.MOSS : B.STONEBRICK; continue; }
      // the ruined wall to the south: broken, with gaps to see through
      if (z >= 52 && z <= 53 && x >= 58 && x <= 102 && hash2(Math.floor(x / 3), 1, 7) > 0.18) {
        const wh = 1 + Math.floor(hash2(Math.floor(x / 2), 2, 9) * 4);
        for (let y = h + 1; y <= h + wh; y++) data[idx(lx, y, lz)] = y === h + 1 ? B.COBBLE : B.STONEBRICK;
        continue;
      }
      // the dais to the north
      if (Math.abs(x - CX) <= 3 && z >= 106 && z <= 112) { data[idx(lx, h + 1, lz)] = B.MARBLE; continue; }
      // grass, flowers, the odd rock
      if (!plaza && !path && top === B.GRASS) {
        const k = hash2(x, z, 77);
        const plant = k < 0.1 ? B.TALLGRASS : k < 0.115 ? B.FLOWER_YELLOW : k < 0.125 ? B.FLOWER_RED : k > 0.996 ? B.ROCKS : 0;
        if (plant) data[idx(lx, h + 1, lz)] = plant;
      }
    }
    const chunk = { cx, cz, data, biome, heights, part, top: new Int16Array(CS * CS), version: 0 };
    const p = new Painter(chunk);
    // boulders, and a ring of trees beyond the clearing
    for (const [bx, bz, br] of [[40, 60, 2.2], [112, 92, 1.8], [64, 122, 2.6], [102, 28, 1.6]]) {
      const by = stageHeight(bx, bz);
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = 0; dy <= 3; dy++) if (dx * dx + dz * dz + dy * dy * 1.8 <= br * br) p.set(bx + dx, by + 1 + dy, bz + dz, B.STONE);
    }
    const G = 6;
    for (let gx = Math.floor((x0 - 8) / G); gx <= Math.floor((x0 + CS + 8) / G); gx++) for (let gz = Math.floor((z0 - 8) / G); gz <= Math.floor((z0 + CS + 8) / G); gz++) {
      const tx = gx * G + Math.floor(hash2(gx, gz, 8101) * G), tz = gz * G + Math.floor(hash2(gx, gz, 8102) * G), r = Math.hypot(tx - CX, tz - CZ);
      if (r < 46 || tx < 6 || tz < 6 || tx > STAGE.X - 7 || tz > STAGE.Z - 7 || hill(tx, tz) > 2 || Math.abs(tx - CX) <= 3 || Math.abs(tz - CZ) <= 3) continue;
      if (hash2(gx, gz, 8103) > 0.55) continue;
      const k = hash2(gx, gz, 8104);
      tree(p, tx, stageHeight(tx, tz) + 1, tz, k < 0.3 ? 'birch' : k < 0.5 ? 'pine' : 'oak', hash2(gx, gz, 8105));
    }
    computeTop(chunk);
    return chunk;
  }
}

// --------------------------------------------------------------------------------------------- the panel's look
let styled = false;
function style() {
  if (styled) return; styled = true;
  const s = document.createElement('style');
  s.textContent = `
.cs-panel { position: fixed; right: 0; top: 0; bottom: 0; width: min(380px, 100vw); z-index: 70; background: rgba(14, 11, 8, 0.94); border-left: 1px solid #4a3d2c; color: #e4dccb; font: 13px var(--ui, sans-serif); display: flex; flex-direction: column; }
.cs-panel.min { top: auto; height: auto; width: auto; border: 1px solid #4a3d2c; border-radius: 6px 0 0 0; }
.cs-panel.min .cs-body { display: none; }
.cs-head { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 1px solid #3a2f22; }
.cs-head b { flex: 1; color: var(--gold, #d8b46a); letter-spacing: 0.08em; font-weight: normal; }
.cs-body { flex: 1; overflow: auto; padding: 8px 10px; display: flex; flex-direction: column; gap: 8px; }
.cs-panel button, .cs-panel select { background: #2a2118; color: #e4dccb; border: 1px solid #5a4a36; border-radius: 4px; padding: 4px 8px; font: inherit; cursor: pointer; }
.cs-panel button:hover { background: #3a2e20; }
.cs-panel button.on { background: #5a4424; border-color: #c8a060; }
.cs-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.cs-row label { color: #a89878; }
.cs-row select { flex: 1; min-width: 0; }
.cs-time { font: 12px monospace; color: #c8b890; min-width: 110px; }
.cs-track { position: relative; height: 26px; }
.cs-track input { position: absolute; left: 0; right: 0; top: 8px; width: 100%; margin: 0; }
.cs-mark { position: absolute; top: 0; width: 2px; height: 8px; background: #c8a060; }
.cs-mark span { position: absolute; top: -2px; left: 3px; font-size: 9px; color: #a89070; white-space: nowrap; }
.cs-probs { max-height: 120px; overflow: auto; font-size: 12px; }
.cs-probs div { padding: 2px 0; }
.cs-probs .e { color: #ff8a7a; } .cs-probs .w { color: #e8c870; } .cs-probs .ok { color: #8ad890; }
.cs-steps { flex: 1; min-height: 140px; max-height: 40vh; overflow: auto; border: 1px solid #3a2f22; border-radius: 4px; font: 11.5px monospace; }
.cs-step { padding: 2px 6px; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #b8ac94; }
.cs-step:hover { background: #2a2118; }
.cs-step.now { background: #3e3020; color: #fff0d0; }
.cs-step.past { color: #7a7060; }
.cs-step i { color: #8a9ac8; font-style: normal; }
.cs-step.seq { color: var(--gold, #d8b46a); background: #1e1810; cursor: default; }
.cs-edit { display: none; flex-direction: column; gap: 6px; }
.cs-edit.show { display: flex; }
.cs-edit textarea { width: 100%; height: 34vh; box-sizing: border-box; background: #0c0a08; color: #e8e0cc; border: 1px solid #4a3d2c; border-radius: 4px; font: 11.5px monospace; padding: 6px; resize: vertical; }
.cs-help { font-size: 11.5px; color: #988a70; line-height: 1.45; }
.cs-ref { display: none; max-height: 30vh; overflow: auto; font: 11px monospace; color: #b8ac94; border: 1px solid #3a2f22; border-radius: 4px; padding: 4px 6px; }
.cs-ref.show { display: block; }
@media (max-width: 700px) { .cs-panel { top: auto; height: 52vh; width: 100vw; border-left: 0; border-top: 1px solid #4a3d2c; } .cs-steps { max-height: 18vh; min-height: 70px; } }
`;
  document.head.appendChild(s);
}
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtT = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
export const WEATHER_OF = { clear: { rain: 0, cloud: 0.1, fog: 0 }, cloudy: { rain: 0, cloud: 0.8, fog: 0.1 }, rain: { rain: 0.5, cloud: 0.9, fog: 0.15 }, storm: { rain: 0.9, cloud: 1, fog: 0.2, storm: true }, fog: { rain: 0, cloud: 0.6, fog: 0.8 }, mist: { rain: 0, cloud: 0.4, fog: 0.45 } };
// what a step says, in one line, for the panel's list
function stepLine(s) {
  const who = s.who || s.on || (s.a ? `${s.a.join('+')} vs ${(s.b || []).join('+')}` : '') || '';
  const what = s.spell ? ` ${s.spell}` : s.text ? ` "${String(s.text).slice(0, 48)}"` : s.anim ? ` ${s.anim}` : s.shot ? ` ${s.shot}` : s.model ? ` → ${s.model}` : s.shape ? ` ${s.shape}` : s.kind ? ` ${s.kind}` : '';
  return `${s.t0.toFixed(1).padStart(6)}  <i>${esc(s.do)}</i> ${esc(who)}${esc(what)}${s.fight ? ' ⚔' : ''}`;
}

// --------------------------------------------------------------------------------------------------- the stage
export class Stage {
  constructor(g) { this.g = g; this.saved = null; this.P = null; this.def = null; this.free = false; this.hour = null; this.weather = null; this.spot = 'hill'; this.speed = 1; }
  get active() { return !!this.saved; }
  // Can the stage open now? null if it can, else why not.
  problem() {
    const g = this.g;
    if (!g.S) return 'Load or start a game first: the stage opens from inside one.';
    if (this.saved) return null;
    if (g.mode !== 'explore' && g.mode !== 'menu') return 'Not now: finish what you are doing first.';
    if (g.cinema || g.scenes?.active) return 'Not while a scene is playing.';
    return null;
  }
  // open the stage on a scene (an id, a definition, or the first registered)
  enter(scene = null) {
    const why = this.problem(); if (why) { this.g.ui?.toast?.(why); return why; }
    const g = this.g;
    if (!this.saved) {
      g.ui?.close?.(true);
      const p = g.player.body.pos;
      this.saved = { world: g.world, mode: 'explore', pos: { x: p.x, y: p.y, z: p.z }, yaw: g.player.yaw, cam: g.camera ? { yaw: g.camera.yaw, pitch: g.camera.pitch, dist: g.camera.dist } : null, hidden: [] };
      for (const e of g.entities?.list || []) if (e.model?.visible) { e.model.visible = false; this.saved.hidden.push(e.model); }
      if (g.player.model.visible) { g.player.model.visible = false; this.saved.hidden.push(g.player.model); }
      g.cineWorld?.clearPosts();
      g.world = new World({}, new StageGenerator());
      g.stage = this;
      g.r.clearChunks();
      g.mode = 'stage';
      g.ui?.hideHUD?.();
      g.input?.clearMove?.();
      this.panel();
    }
    const def = typeof scene === 'string' ? SCENES.get(scene) : scene || this.def || SCENES.values().next().value;
    if (def) this.load(def); else this.problems([{ e: 'No scenes are registered. Paste one into the editor (Edit JSON).' }]);
    return null;
  }
  exit() {
    if (!this.saved) return;
    const g = this.g, s = this.saved;
    this.drop();
    g.world = s.world;
    g.stage = null;
    for (const m of s.hidden) m.visible = true;
    const p = g.player.body.pos; p.x = s.pos.x; p.y = s.pos.y; p.z = s.pos.z; g.player.yaw = s.yaw;
    if (s.cam && g.camera) Object.assign(g.camera, s.cam);
    g.r.camera.fov = 62; g.r.camera.updateProjectionMatrix();
    g.r.flash = 0;
    g.r.clearChunks();
    g.mode = 'explore';
    g.ui?.showHUD?.();
    g.r.updateChunks(g.world, p.x, p.z, 400);
    this.el?.remove(); this.el = null;
    this.saved = null;
  }
  drop() { if (this.P) { this.P.dispose(false); this.P = null; } }
  // (re)compile a scene and put it on the stage, at t (to keep your place after an edit)
  load(def, t = 0) {
    this.def = def;
    const R = checkScene(def, this.g.S);
    const list = [...R.errors.map((e) => ({ e })), ...R.warnings.map((w) => ({ w }))];
    let c;
    try { c = compileScene(def, { origin: STAGE.centre, ctx: condCtx(this.g.S), seed: this.seed ?? 1 }); }
    catch (err) { list.unshift({ e: `It would not compile: ${err.message}` }); this.problems(list); return; }
    for (const p of c.problems) list.push({ w: p });
    this.problems(list.length ? list : [{ ok: `No problems. ${c.steps.length} steps, ${c.length.toFixed(1)} s, ${c.seqs.length} sequence${c.seqs.length === 1 ? '' : 's'}.` }]);
    this.drop();
    this.c = c;
    this.P = new CinemaPlayer(this.g, c, { world: this.g.world, preview: true, observer: this.observer(), onEnd: () => {} });
    this.P.speed = this.speed;
    if (this.free) this.P.freeCam = this.freeCam || this.makeFree();
    if (t > 0) this.P.seek(Math.min(t, c.length));
    this.renderSteps(); this.renderTrack();
    const sel = this.el?.querySelector('[data-scene]'); if (sel) sel.value = SCENES.get(def.id) === def ? def.id : '';
    if (this.el?.querySelector('.cs-edit.show')) this.el.querySelector('textarea').value = JSON.stringify(def, null, 2);
  }
  observer() { const s = STAGE_SPOTS.find((x) => x.id === this.spot) || STAGE_SPOTS[0]; return { x: s.x, y: this.g.world.surfaceY(s.x, s.z) ?? BASE + 1, z: s.z }; }
  makeFree() { const e = this.g.r.camera.position; return (this.freeCam = { x: CX, y: BASE + 2, z: CZ, yaw: Math.atan2(e.x - CX, e.z - CZ), pitch: 0.45, dist: 22 }); }
  // ------------------------------------------------------------------------------------------- each frame
  update(dt) {
    const g = this.g, P = this.P, inp = g.input;
    if (inp?.was?.('Escape')) { inp.pressed?.delete('Escape'); this.exit(); return; }
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (P && !typing) {
      if (inp.was(' ')) this.toggle();
      if (inp.was('ArrowRight')) this.stepTo(1);
      if (inp.was('ArrowLeft')) this.stepTo(-1);
      if (inp.was('Home')) P.seek(0);
    }
    if (P) {
      // the free camera: drag to turn, wheel or pinch to zoom, WASD / arrows-up-down to move
      if (this.free) {
        const f = P.freeCam || (P.freeCam = this.freeCam || this.makeFree());
        f.yaw -= inp.look.dx * 0.006; f.pitch = Math.max(-0.2, Math.min(1.45, f.pitch + inp.look.dy * 0.005)); f.dist = Math.max(3, Math.min(90, f.dist * (1 + inp.zoom * 0.08)));
        if (!typing) {
          const k = inp.keys, sp = dt * (k.has('Shift') ? 30 : 12), fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw);
          if (k.has('w') || k.has('ArrowUp')) { f.x += fx * sp; f.z += fz * sp; }
          if (k.has('s') || k.has('ArrowDown')) { f.x -= fx * sp; f.z -= fz * sp; }
          if (k.has('a')) { f.x += fz * sp; f.z -= fx * sp; }
          if (k.has('d')) { f.x -= fz * sp; f.z += fx * sp; }
          if (k.has('q')) f.y -= sp; if (k.has('e')) f.y += sp;
        }
      }
      P.update(dt);
    }
    // the stage's sky: yours to set, or the scene's `env`, or noon
    const hour = this.hour ?? P?.env?.hour ?? this.def?.env?.hour ?? 12, wn = this.weather ?? P?.env?.weather ?? this.def?.env?.weather ?? 'clear';
    g.r.updateEnv(hour, { ...(WEATHER_OF[wn] || WEATHER_OF.clear), label: wn }, {});
    g.weather = WEATHER_OF[wn];
    if (P) { g.r.hemi.intensity *= P.light ?? 1; g.r.sun.intensity *= P.light ?? 1; }
    g.r.setPlayerLight(g.r.camera.position, 0);
    g.r.setCutaway(null);
    const e = P ? P.eye : g.r.camera.position;
    g.r.updateChunks(g.world, e.x, e.z, 6);
    this.panelFrame(dt);
  }
  toggle() { if (!this.P) return; if (this.P.T >= this.c.length - 0.01) { this.P.seek(0); this.P.paused = false; } else this.P.paused = !this.P.paused; this.panelFrame(0, true); }
  // to the next (or last) step that starts after (before) now
  stepTo(dir) {
    const P = this.P; if (!P) return;
    const ts = [...new Set(this.c.steps.map((s) => +s.t0.toFixed(3)))].sort((a, b) => a - b);
    const t = dir > 0 ? ts.find((x) => x > P.T + 0.01) : [...ts].reverse().find((x) => x < P.T - 0.05);
    if (t != null) { P.seek(t); P.paused = true; }
  }
  // ------------------------------------------------------------------------------------------- the panel
  panel() {
    style();
    const el = this.el = document.createElement('div');
    el.className = 'cs-panel';
    const opts = [...SCENES.values()].map((d) => `<option value="${esc(d.id)}">${esc(d.title || d.id)}</option>`).join('');
    el.innerHTML = `
<div class="cs-head"><b>CINEMATIC STAGE</b><button data-a="min" title="Hide the panel">▁</button><button data-a="exit">Exit</button></div>
<div class="cs-body">
  <div class="cs-row"><label>Scene</label><select data-scene>${opts}<option value="">(edited)</option></select></div>
  <div class="cs-row"><button data-a="edit">Edit JSON</button><button data-a="copy">Copy JSON</button><button data-a="new">New</button><button data-a="ref">Reference</button></div>
  <div class="cs-edit"><textarea spellcheck="false"></textarea><div class="cs-row"><button data-a="apply">Apply (keep my place)</button><button data-a="register">Register as a scene</button></div></div>
  <div class="cs-ref"></div>
  <div class="cs-probs"></div>
  <div class="cs-row"><button data-a="start" title="Back to the start (Home)">⏮</button><button data-a="prev" title="The step before (←)">◀︎</button><button data-a="play" title="Play / pause (Space)">▶︎</button><button data-a="next" title="The next step (→)">▶︎|</button>
    <select data-speed title="Speed">${[0.1, 0.25, 0.5, 1, 2, 4].map((v) => `<option value="${v}"${v === 1 ? ' selected' : ''}>${v}×</option>`).join('')}</select><span class="cs-time"></span></div>
  <div class="cs-track"><input type="range" min="0" max="1" step="0.01" value="0"></div>
  <div class="cs-row"><label>Camera</label><button data-a="cam" class="on">Scene</button><button data-a="free">Free</button><label>Watch from</label><select data-spot>${STAGE_SPOTS.map((s) => `<option value="${s.id}">${esc(s.label)}</option>`).join('')}</select></div>
  <div class="cs-row"><label>Hour</label><select data-hour><option value="">the scene's</option>${Array.from({ length: 24 }, (_, h) => `<option value="${h}">${h}:00</option>`).join('')}</select><label>Weather</label><select data-weather><option value="">the scene's</option>${WEATHER.map((w) => `<option>${w}</option>`).join('')}</select></div>
  <div class="cs-row"><label>Fight seed</label><select data-seed>${[1, 2, 3, 4, 5, 6, 7, 8].map((v) => `<option>${v}</option>`).join('')}</select><button data-a="events">World events</button></div>
  <div class="cs-steps"></div>
  <div class="cs-help">Space play/pause · ←/→ step · drag, wheel and WASD/QE with the free camera · Esc leaves. A fight's seed changes how it goes (in the world each occurrence has its own). Nothing here is saved; blocks a scene breaks are mended when it restarts.</div>
</div>`;
    document.body.appendChild(el);
    const $ = (q) => el.querySelector(q);
    const A = {
      exit: () => this.exit(),
      min: () => el.classList.toggle('min'),
      edit: () => { const ed = $('.cs-edit'); ed.classList.toggle('show'); if (ed.classList.contains('show')) $('textarea').value = JSON.stringify(this.def || {}, null, 2); },
      copy: () => { const t = JSON.stringify(this.def || {}, null, 2); navigator.clipboard?.writeText(t).then(() => this.g.ui?.toast?.('The scene is on the clipboard as JSON.'), () => { $('.cs-edit').classList.add('show'); $('textarea').value = t; $('textarea').select(); }); },
      new: () => { $('.cs-edit').classList.add('show'); $('textarea').value = JSON.stringify(TEMPLATE, null, 2); this.applyText(); },
      apply: () => this.applyText(),
      register: () => { if (this.applyText()) { registerScene(this.def, { replace: true }); this.refreshSceneList(); this.g.ui?.toast?.(`Registered '${this.def.id}' for this session (put it in js/cine/scenes/ to keep it).`); } },
      ref: () => { const r = $('.cs-ref'); r.classList.toggle('show'); if (r.classList.contains('show')) r.innerHTML = this.reference(); },
      start: () => { this.P?.seek(0); if (this.P) this.P.paused = false; },
      prev: () => this.stepTo(-1), next: () => this.stepTo(1),
      play: () => this.toggle(),
      cam: () => { this.free = false; if (this.P) this.P.freeCam = null; $('[data-a=cam]').classList.add('on'); $('[data-a=free]').classList.remove('on'); },
      free: () => { this.free = true; if (this.P) this.P.freeCam = this.freeCam || this.makeFree(); $('[data-a=free]').classList.add('on'); $('[data-a=cam]').classList.remove('on'); },
      events: () => { const r = $('.cs-ref'); r.classList.add('show'); r.innerHTML = this.eventReport(); },
    };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { e.stopPropagation(); A[b.dataset.a]?.(); } });
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    $('[data-scene]').addEventListener('change', (e) => { const d = SCENES.get(e.target.value); if (d) this.load(d); });
    $('[data-speed]').addEventListener('change', (e) => { this.speed = +e.target.value; if (this.P) this.P.speed = this.speed; });
    $('[data-spot]').addEventListener('change', (e) => { this.spot = e.target.value; if (this.P) { this.P.o.observer = this.observer(); } });
    $('[data-hour]').addEventListener('change', (e) => { this.hour = e.target.value === '' ? null : +e.target.value; });
    $('[data-weather]').addEventListener('change', (e) => { this.weather = e.target.value || null; });
    $('[data-seed]').addEventListener('change', (e) => { this.seed = +e.target.value; if (this.def) this.load(this.def, this.P?.T || 0); });
    const range = $('.cs-track input');
    range.addEventListener('input', () => { this.scrubbing = true; if (this.P) { this.P.seek(+range.value); this.P.paused = true; } });
    range.addEventListener('change', () => { this.scrubbing = false; });
    $('.cs-steps').addEventListener('click', (e) => { const r = e.target.closest('[data-t]'); if (r && this.P) { this.P.seek(+r.dataset.t + 0.001); this.P.paused = true; } });
  }
  refreshSceneList() { const sel = this.el?.querySelector('[data-scene]'); if (!sel) return; sel.innerHTML = [...SCENES.values()].map((d) => `<option value="${esc(d.id)}">${esc(d.title || d.id)}</option>`).join('') + '<option value="">(edited)</option>'; sel.value = this.def?.id && SCENES.get(this.def.id) === this.def ? this.def.id : ''; }
  applyText() {
    const ta = this.el?.querySelector('textarea'); if (!ta) return false;
    let def;
    try { def = JSON.parse(ta.value); } catch (err) { this.problems([{ e: `Not JSON: ${err.message}` }]); return false; }
    this.load(def, this.P?.T || 0);
    return true;
  }
  problems(list) {
    const box = this.el?.querySelector('.cs-probs'); if (!box) return;
    box.innerHTML = list.map((p) => (p.e ? `<div class="e">✖ ${esc(p.e)}</div>` : p.w ? `<div class="w">▲ ${esc(p.w)}</div>` : `<div class="ok">✔ ${esc(p.ok)}</div>`)).join('');
  }
  renderTrack() {
    const tr = this.el?.querySelector('.cs-track'); if (!tr || !this.c) return;
    for (const m of tr.querySelectorAll('.cs-mark')) m.remove();
    const L = this.c.length || 1;
    tr.querySelector('input').max = String(L);
    for (const q of this.c.seqs) { const m = document.createElement('div'); m.className = 'cs-mark'; m.style.left = `${(q.t0 / L) * 100}%`; m.innerHTML = `<span>${esc(q.title || q.id)}</span>`; tr.appendChild(m); }
  }
  renderSteps() {
    const box = this.el?.querySelector('.cs-steps'); if (!box || !this.c) return;
    let seq = null, h = '';
    for (const s of this.c.steps) {
      if (s.seq !== seq) { seq = s.seq; const q = this.c.seqs.find((x) => x.id === seq); h += `<div class="cs-step seq">── ${esc(q?.title || seq || 'steps')}</div>`; }
      h += `<div class="cs-step" data-t="${s.t0}" data-i="${s.i}" title="${esc(s.src || '')}">${stepLine(s)}</div>`;
    }
    box.innerHTML = h;
    this.rows = [...box.querySelectorAll('[data-i]')];
  }
  panelFrame(dt, force = false) {
    this.uiT = (this.uiT || 0) - dt;
    if (!this.el || !this.P || (this.uiT > 0 && !force)) return;
    this.uiT = 0.1;
    const P = this.P, L = this.c.length;
    this.el.querySelector('.cs-time').textContent = `${fmtT(P.T)} / ${fmtT(L)}`;
    this.el.querySelector('[data-a=play]').textContent = P.paused || P.T >= L ? '▶︎' : '❚❚';
    if (!this.scrubbing) this.el.querySelector('.cs-track input').value = String(P.T);
    let last = null;
    for (const r of this.rows || []) {
      const s = this.c.steps[+r.dataset.i];
      const now = s.t0 <= P.T && P.T < s.t0 + Math.max(0.15, s.dur);
      r.classList.toggle('now', now); r.classList.toggle('past', !now && s.t0 + s.dur <= P.T);
      if (now) last = r;
    }
    if (last && !P.paused) { const box = this.el.querySelector('.cs-steps'); const top = last.offsetTop - box.offsetTop; if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 20) box.scrollTop = top - 40; }
  }
  // the format at a glance: every step type with what it takes
  reference() {
    const rows = Object.entries(STEPS).map(([k, s]) => `<div><b>${esc(k)}</b> ${esc(Object.entries(s.params || {}).map(([p, t]) => `${p}:${t}`).join(' '))}<br><span style="color:#8a7e68">${esc(s.doc || '')}</span></div>`).join('');
    const models = modelList().map((m) => m.id).join(', ');
    return `<div style="color:#d8b46a">Format ${FORMAT_VERSION}. Full reference: docs/CINEMATICS.md</div>${rows}<div style="margin-top:6px;color:#d8b46a">Models</div><div>${esc(models)}</div>`;
  }
  // the world events, when they next happen, and your verdict for each
  eventReport() {
    const S = this.g.S, X = condCtx(S);
    cineState(S);
    const cw = this.g.cineWorld;
    const occ = cw ? cw.status() : [];
    const rows = [...EVENTS.values()].map((ev) => {
      const R = checkEvent(ev, S), v = verdict(ev, X), next = occ.find((o) => o.ev === ev);
      return `<div style="margin-bottom:6px"><b>${esc(ev.title || ev.id)}</b> (${esc(ev.id)})<br>at ${esc(ev.where?.label || '')} [${ev.where?.x}, ${ev.where?.z}] · you: <b>${esc(v.v)}</b>${v.why ? ` (${esc(v.why)})` : ''}<br>${next ? `next: ${esc(next.phase)} at t=${next.start}` : 'not within the next day'} · spots: ${spotsOf(ev).map((s) => `${esc(s.label)} [${s.need.join('/')}]`).join(', ') || 'none'}<br>${R.ok ? '<span style="color:#8ad890">valid</span>' : R.errors.map((e) => `<span style="color:#ff8a7a">${esc(e)}</span>`).join('<br>')}</div>`;
    }).join('');
    const done = Object.entries(S.cine?.done || {}).slice(-8).map(([k, d]) => `<div>${esc(k)}: ${esc(d.how)}${d.winner ? ` (side ${esc(d.winner)} won)` : ''}</div>`).join('');
    return `<div style="color:#d8b46a">World events (${EVENTS.size})</div>${rows || 'none registered'}<div style="color:#d8b46a">Recently over</div>${done || 'none yet'}<div style="margin-top:6px"><button data-a="ref">Close</button></div>`;
  }
}

// a scene to start from (New)
export const TEMPLATE = {
  id: 'my_scene', title: 'A new scene', version: FORMAT_VERSION, env: { hour: 17, weather: 'clear' },
  actors: {
    hero: { model: 'adventurer', name: 'A Wanderer', at: [-6, 0], face: 'foe' },
    foe: { model: 'death_knight', name: 'A Dead Knight', at: [6, 0], face: 'hero', unit: { base: 'death_knight', lvl: 30 } },
  },
  steps: [
    { do: 'camera', shot: 'wide', dur: 3 },
    { do: 'say', who: 'hero', text: 'Stand aside.' },
    { do: 'move', who: 'hero', to: { near: 'foe', d: 2 } },
    { do: 'melee', who: 'hero', target: 'foe', anim: 'slash' },
    { do: 'cast', who: 'foe', spell: 'fireball', target: 'hero' },
  ],
};

// ------------------------------------------------------------------------------------------- the console API
export function installDevAPI(g) {
  if (typeof window === 'undefined') return null;
  const api = {
    version: FORMAT_VERSION,
    steps: STEPS,
    registerScene, registerEvent, registerStep, registerRuntime,
    scenes: () => [...SCENES.keys()], events: () => [...EVENTS.keys()],
    models: modelList, abilities: abilityList, monsters: monsterList,
    validate: (def) => checkScene(def, g.S), validateEvent: (ev) => checkEvent(ev, g.S), checkAll: () => checkAll(g.S),
    compile: (def, o = {}) => compileScene(typeof def === 'string' ? SCENES.get(def) : def, { origin: STAGE.centre, ...o }),
    stage: (scene) => (g.stage || (g.stageView ||= new Stage(g))).enter(scene),
    play: (scene, o = {}) => { const def = typeof scene === 'string' ? SCENES.get(scene) : scene; if (!def) return 'no such scene'; const p = g.player.body.pos; return g.playCinema(compileScene(def, { origin: o.origin || { x: p.x + 8, z: p.z }, ctx: condCtx(g.S), seed: o.seed || 1 }), { persist: false, ...o }); },
    worldEvents: () => g.cineWorld?.status().map((o) => ({ id: o.ev.id, key: o.key, start: o.start, end: o.end, phase: o.phase, verdict: o.verdict.v })),
    // jump the clock to just before an event's next occurrence (for testing; it is the same clock the game keeps)
    // jump the clock to `before` seconds ahead of the next occurrence of an event not yet over (looking up to 60 days on)
    skipTo: (id, before = 60) => {
      const ev = EVENTS.get(id);
      if (!ev) return `no event '${id}'`;
      const done = cineState(g.S).done;
      const start = occurrences(ev.when, g.S.t - 30 * 60, g.S.t + 60 * 86400, MONTHS).find((s) => !done[occKey(ev, s)]);
      if (start == null) return 'none in the next 60 days';
      if (start - before > g.S.t) g.advanceTime(start - before - g.S.t);
      return occKey(ev, start);
    },
  };
  window.OverlordCine = api;
  return api;
}
