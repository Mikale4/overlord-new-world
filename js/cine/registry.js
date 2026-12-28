// The cinematic engine's registry: what a scene may name (the game's character models by asset id, its spells and
// abilities, its monsters, the people of a save), and the scenes and world events the game knows of.
//
// Scenes and world events are data (js/cine/format.js documents the format; docs/CINEMATICS.md the whole engine).
// A module of scenes calls registerScene / registerEvent when it is imported (js/cine/scenes/*.js); a developer can
// do the same from the browser console through window.OverlordCine (js/cine/stage.js installs it), or paste a scene
// into the stage's editor. Nothing here plays anything: compile.js turns a scene into a timeline, player.js plays
// it, world.js schedules world events, stage.js is the test stage.
// No three.js beyond the model registry's names; node tests use it.
import { PRESETS } from '../render/models.js';
import { ABILITIES } from '../data/abilities.js';
import { MONSTERS } from '../data/monsters.js';
import { B } from '../data/blocks.js';
import { validateScene, validateEvent } from './format.js';
import { monsterFor } from './compile.js';

// the four-legged bodies and the one horror (render/models.js presetModel): a look changes nothing on them
export const QUADS = ['wolf', 'dire_wolf', 'hell_hound', 'boar', 'hamster', 'soul_eater', 'horse', 'roach', 'roach_king', 'frost_dragon', 'skeletal_dragon'];
export const SPECIAL = ['horror', 'purgatory_hound', 'purgatory_brute', 'purgatory_wretch', 'purgatory_fiend', 'prop_hellgate', 'prop_rift'];
// Every model id a scene can name: the presets (people, undead, golems, beasts on two legs), the beasts and the
// horror. '@<npc id>' names a person of the save (their own look) besides these.
export const MODEL_IDS = [...new Set([...Object.keys(PRESETS), ...QUADS, ...SPECIAL])];

// What the validator checks names against. S (optional): a save, so that '@npc' ids are checked too.
export function gameRegistry(S = null) {
  return {
    models: new Set(MODEL_IDS),
    quads: new Set([...QUADS, ...SPECIAL]),
    abilities: ABILITIES,
    monsters: MONSTERS,
    npcs: S?.npcs || null,
    blocks: new Set(Object.keys(B).filter((k) => k !== 'AIR')),
    monsterFor,
  };
}

// The model ids grouped for the stage's list: { id, kind: 'person'|'beast'|'other', race, armor, weapon }
export function modelList() {
  return MODEL_IDS.map((id) => {
    const p = PRESETS[id];
    return { id, kind: QUADS.includes(id) || SPECIAL.includes(id) ? 'beast' : p?.race && !['skeleton', 'golem', 'construct'].includes(p.race) ? 'person' : 'other', race: p?.race || null, armor: p?.armor || null, weapon: p?.weapon || null };
  }).sort((a, b) => a.id.localeCompare(b.id));
}
// The spells, skills and arts a `cast` or `chant` can name, for the stage's list.
export function abilityList(kind = null) {
  return Object.entries(ABILITIES).filter(([, a]) => !kind || a.kind === kind).map(([id, a]) => ({ id, name: a.name, kind: a.kind, school: a.school || null, tier: a.tier ?? null, dtype: a.dtype || null }));
}
// The monsters a `unit.base` can name.
export function monsterList() {
  return Object.entries(MONSTERS).map(([id, m]) => ({ id, name: m.name, lvl: m.lvl ?? m.level ?? null, model: m.model }));
}

// ----------------------------------------------------------------------------------------------- scenes, events
export const SCENES = new Map();
export const EVENTS = new Map();
// register a scene definition (replacing one of the same id when o.replace, or when it comes from the stage)
export function registerScene(def, o = {}) {
  if (!def?.id) throw new Error('registerScene: a scene needs an id');
  if (SCENES.has(def.id) && !o.replace) throw new Error(`registerScene: there is already a scene '${def.id}' (pass { replace: true })`);
  SCENES.set(def.id, def);
  return def;
}
export function registerEvent(ev, o = {}) {
  if (!ev?.id) throw new Error('registerEvent: a world event needs an id');
  if (EVENTS.has(ev.id) && !o.replace) throw new Error(`registerEvent: there is already an event '${ev.id}' (pass { replace: true })`);
  if (ev.scene && typeof ev.scene === 'object') registerScene(ev.scene, { replace: true });
  EVENTS.set(ev.id, ev);
  return ev;
}
export const sceneOf = (ev) => (typeof ev.scene === 'object' ? ev.scene : SCENES.get(ev.scene));

// check one scene, or every scene and event (the tests run this over everything registered)
export function checkScene(def, S = null) { return validateScene(def, gameRegistry(S)); }
export function checkEvent(ev, S = null) {
  const R = gameRegistry(S), r = validateEvent(ev, R);
  if (typeof ev.scene === 'string' && !SCENES.has(ev.scene)) r.errors.push(`scene: no scene '${ev.scene}'`);
  r.ok = !r.errors.length;
  return r;
}
export function checkAll(S = null) {
  const out = [];
  for (const def of SCENES.values()) out.push({ kind: 'scene', id: def.id, ...checkScene(def, S) });
  for (const ev of EVENTS.values()) out.push({ kind: 'event', id: ev.id, ...checkEvent(ev, S) });
  return out;
}
