// The cinematic scene-definition format: the catalogue of step types and their parameters, places, the condition
// language, the calendar, and the validator. Plain data and pure functions (no three.js, no DOM), so scene files
// can be checked in node (tests/cine.test.mjs) and in the developer stage alike.
//
// A scene is a plain object (it can be written as JSON):
//   { id, title, desc, version: 1, env: { hour, weather }, actors: { key: Actor }, vars: {},
//     sequences: [ { id, title, transition: 'cut' | 'fade', steps: [ Step ] } ] }    (or `steps` for one sequence)
// Every step is { do: '<type>', ...its parameters, ...the common fields }. The common fields (COMMON): time (start
// this many seconds after its sequence or `together` begins, instead of after the step before; it then holds up
// nothing), delay (wait this long after the step before), block (false: the next step starts with this one, not
// after it; true with `time`: the next step waits for it), if (a condition: the step happens only if it holds),
// dur (its length, for the steps that have one), note and label (for people). The full reference, with an
// example of every step, is docs/CINEMATICS.md. New step types can be added with registerStep (here, for their
// parameters and timing) and registerRuntime (js/cine/player.js, for what they do on screen) without touching
// the engine.

export const FORMAT_VERSION = 1;

// one-shot actions every humanoid model can play (render/models.js playAction)
export const ANIMS = ['attack', 'slash', 'thrust', 'smash', 'punch', 'draw', 'shoot', 'cast', 'channel', 'raise', 'sweep', 'block', 'dodge', 'stagger', 'cheer', 'wave', 'bow', 'work'];
// standing postures (render/models.js animate states)
export const POSES = ['idle', 'ready', 'kneel', 'sit', 'dead', 'sleep', 'doze'];
export const SHOTS = ['fixed', 'wide', 'close', 'over', 'orbit', 'track', 'low', 'high', 'top', 'observer'];
// what the step `technique` can do (js/cine/techniques.js)
export const TECHNIQUES = ['flurry', 'infinity', 'gash', 'cleave', 'blue', 'red', 'hold', 'break'];
export const SPAWN_FX = ['none', 'summon', 'portal', 'smoke', 'fade', 'rise', 'flash'];
export const FX_KINDS = ['burst', 'glow', 'ring', 'disc', 'pillar', 'explode', 'bolt', 'beam', 'orb', 'charge', 'summon', 'heal', 'buff', 'notes', 'dust', 'hit', 'freeze', 'steam'];
export const DESTROY_SHAPES = ['crater', 'sphere', 'column', 'line', 'ring', 'box'];
export const BUILD_SHAPES = ['wall', 'pillar', 'spikes', 'dome', 'ring'];
export const LEAVE = ['none', 'ash', 'charred', 'rubble', 'scorch', 'ice', 'glass'];
export const REACTS = ['stagger', 'block', 'dodge', 'fall', 'none'];
export const HITS = ['hit', 'block', 'dodge', 'miss', 'none'];
export const DTYPES = ['slash', 'pierce', 'blunt', 'fire', 'cold', 'lightning', 'acid', 'poison', 'holy', 'negative', 'arcane', 'sonic', 'spirit', 'nature', 'true', 'weapon', 'bleed'];
export const MOODS = ['title', 'day', 'night', 'town', 'battle', 'boss', 'nazarick', 'throne', 'none'];
export const WEATHER = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'mist'];
export const RANKS = ['copper', 'iron', 'silver', 'gold', 'platinum', 'mithril', 'orichalcum', 'adamantite'];
export const VERDICTS = ['watch', 'blocked', 'hostile', 'denied'];

// how long a line stays up: about 3.2 words a second, and a breath after
export const readTime = (text) => (text ? String(text).split(/\s+/).length / 3.2 + 1.2 : 0);
export const WALK = 2.6, RUN = 5.5;
// a spell's flight from hand to target (render/vfx.js orb uses the same)
export const flightTime = (d) => Math.min(0.56, 0.14 + d * 0.04);

// ------------------------------------------------------------------------------------------------- the catalogue
// Each step type: doc (one line), params { name: type } where type is one of
//   'actor' 'actors' 'place' 'target' (an actor or a place) 'number' 'bool' 'text' 'string' 'ability' 'abilities'
//   'model' 'look' 'color' 'cond' 'steps' 'block' 'any' 'enum:a|b|c'
// with a trailing '?' when it may be left out; block: whether the next step waits for this one (default true);
// dur(step, ctx): its length in seconds (ctx: { dist(a, b), pos(key) }, the compiler's).
// The common fields every step takes are in COMMON.
export const COMMON = { do: 'string', time: 'number?', delay: 'number?', block: 'bool?', if: 'cond?', dur: 'number?', note: 'string?', label: 'string?' };

export const STEPS = {
  // ---------------------------------------------------------------- actors
  spawn: { doc: 'An actor (declared hidden, or a new key with a model) comes on stage, with an effect.', params: { who: 'string', model: 'model?', look: 'look?', name: 'text?', at: 'place?', face: 'target?', fx: 'enum:' + SPAWN_FX.join('|') + '?', scale: 'number?', state: 'string?', unit: 'any?', color: 'color?' }, block: false, dur: (s) => (s.fx === 'rise' ? 1.2 : s.fx && s.fx !== 'none' ? 0.9 : 0.1) },
  remove: { doc: 'An actor leaves the stage, with an effect.', params: { who: 'actor', fx: 'enum:' + SPAWN_FX.join('|') + '?', color: 'color?' }, block: false, dur: (s) => (s.fx && s.fx !== 'none' ? 0.8 : 0.05) },
  move: { doc: 'An actor walks or runs to a place (or along a path of places). slide: thrown or dragged there, still facing the way it faced; hop: how high it jumps on the way.', params: { who: 'actor', to: 'place', path: 'any?', run: 'bool?', speed: 'number?', face: 'target?', slide: 'bool?', hop: 'number?' }, dur: null },
  teleport: { doc: 'An actor vanishes and appears elsewhere. With fx flash (the default) it is drawn up into light and out of it at the other end (render/warp.js); other fx play their own puff at each end.', params: { who: 'actor', to: 'place', fx: 'enum:' + SPAWN_FX.join('|') + '?', face: 'target?', color: 'color?' }, dur: () => 0.6 },
  face: { doc: 'An actor turns to face an actor or a place.', params: { who: 'actor', to: 'target' }, block: false, dur: () => 0.35 },
  pose: { doc: 'An actor takes a posture and keeps it (idle, ready, kneel, sit, dead, sleep, doze).', params: { who: 'actor', state: 'enum:' + POSES.join('|') }, block: false, dur: () => 0.4 },
  act: { doc: 'An actor plays a one-shot animation.', params: { who: 'actor', anim: 'enum:' + ANIMS.join('|'), left: 'bool?' }, dur: (s) => s.dur ?? 0.7 },
  fly: { doc: 'An actor rises into the air to a height above the ground, or lands (height 0).', params: { who: 'actor', height: 'number' }, dur: (s) => s.dur ?? 1.2 },
  transform: { doc: 'An actor becomes another model where they stand (a werewolf, a true form).', params: { who: 'actor', into: 'model', look: 'look?', name: 'text?', scale: 'number?', fx: 'enum:' + SPAWN_FX.join('|') + '?', color: 'color?' }, dur: (s) => s.dur ?? 1.6 },
  equip: { doc: 'An actor changes equipment or clothes (weapon, metal, shield, armor, helm, cape, colours).', params: { who: 'actor', look: 'look' }, dur: (s) => s.dur ?? 0.8 },
  scale: { doc: 'An actor grows or shrinks.', params: { who: 'actor', to: 'number' }, block: false, dur: (s) => s.dur ?? 1 },
  glow: { doc: 'An actor glows a colour (0x000000 or null for none).', params: { who: 'actor', color: 'color?', strength: 'number?' }, block: false, dur: () => 0 },
  aura: { doc: 'A lasting aura round an actor (on: false to end it).', params: { who: 'actor', color: 'color?', size: 'number?', on: 'bool?' }, block: false, dur: () => 0 },
  // ---------------------------------------------------------------- fighting
  melee: { doc: 'An actor strikes another: a lunge, the swing, and the other\'s reaction.', params: { who: 'actor', target: 'actor', anim: 'enum:attack|slash|thrust|smash|punch?', hit: 'enum:' + HITS.join('|') + '?', damage: 'number?', crit: 'bool?', dtype: 'enum:' + DTYPES.join('|') + '?', knock: 'number?', color: 'color?', lunge: 'number?' }, dur: (s) => s.dur ?? 0.9 },
  cast: { doc: 'An actor casts a spell or uses a skill from the game\'s ability list; its look follows the spell.', params: { who: 'actor', spell: 'ability?', target: 'target?', color: 'color?', show: 'enum:projectile|beam|bolt|pillar|nova|buff|heal|summon|none?', name: 'text?', banner: 'bool?', charge: 'number?', hit: 'enum:' + HITS.join('|') + '?', damage: 'number?', keepAura: 'bool?', carry: 'bool?' }, dur: null },
  chant: { doc: 'An actor casts a run of preparation spells one after another, each named as it is spoken.', params: { who: 'actor', spells: 'abilities', each: 'number?', keepAura: 'bool?', words: 'any?' }, dur: null },
  projectile: { doc: 'Something flies from one place or actor to another (orb, arrow, bolt, beam, bullet).', params: { from: 'target', to: 'target', kind: 'enum:orb|arrow|bolt|beam|bullet', color: 'color?', size: 'number?', hit: 'enum:' + HITS.join('|') + '?', dtype: 'enum:' + DTYPES.join('|') + '?' }, dur: null },
  hit: { doc: 'An actor reacts to a blow (stagger, block, dodge, fall), with a number if given.', params: { who: 'actor', wordless: 'bool?', react: 'enum:' + REACTS.join('|') + '?', damage: 'number?', crit: 'bool?', dtype: 'enum:' + DTYPES.join('|') + '?', knock: 'number?', from: 'target?' }, block: false, dur: () => 0.45 },
  die: { doc: 'An actor falls dead.', params: { who: 'actor', fx: 'enum:none|smoke|fade|burst?' }, dur: () => 1 },
  revive: { doc: 'A fallen actor rises again.', params: { who: 'actor', color: 'color?' }, dur: () => 1.2 },
  heal: { doc: 'An actor is healed, with a number if given.', params: { who: 'actor', amount: 'number?', color: 'color?' }, block: false, dur: () => 0.6 },
  summon: { doc: 'An actor calls others into being: each new key appears with the model given.', params: { who: 'actor?', model: 'model', keys: 'any', at: 'any?', name: 'text?', look: 'look?', fx: 'enum:' + SPAWN_FX.join('|') + '?', color: 'color?', unit: 'any?', face: 'target?' }, dur: (s) => s.dur ?? 1.4 },
  fight: { doc: 'A real fight between two sides of actors, played by the game\'s own battle rules and AI.', params: { a: 'actors', b: 'actors', seed: 'number?', rounds: 'number?', result: 'string?', spacing: 'number?', captions: 'bool?', pace: 'number?' }, dur: null },
  // ---------------------------------------------------------------- magic and the world
  fx: { doc: 'A raw visual effect (burst, glow, ring, disc, pillar, explode, bolt, beam, orb, charge, summon, heal, buff, notes, dust, hit, freeze, steam).', params: { kind: 'enum:' + FX_KINDS.join('|'), at: 'target?', from: 'target?', to: 'target?', color: 'color?', size: 'number?', height: 'number?', life: 'number?', count: 'number?', dtype: 'enum:' + DTYPES.join('|') + '?', y: 'number?' }, block: false, dur: (s) => s.life ?? 0.8 },
  destroy: { doc: 'Blocks of the world are blasted away (crater, sphere, column, line, ring, box), leaving ash, char or rubble.', params: { at: 'target', shape: 'enum:' + DESTROY_SHAPES.join('|'), r: 'number?', depth: 'number?', height: 'number?', to: 'target?', width: 'number?', size: 'any?', leave: 'enum:' + LEAVE.join('|') + '?', debris: 'bool?', persist: 'bool?', clear: 'number?' }, block: false, dur: (s) => s.dur ?? 1.2 },
  build: { doc: 'Blocks rise out of the ground (wall, pillar, spikes, dome, ring) of a block kind (material: a block name of data/blocks.js, STONE by default).', params: { at: 'target', shape: 'enum:' + BUILD_SHAPES.join('|'), material: 'block?', r: 'number?', height: 'number?', to: 'target?', width: 'number?', count: 'number?', persist: 'bool?' }, block: false, dur: (s) => s.dur ?? 1 },
  gate: { doc: 'A gate that stands in the scene (an actor whose model is prop_hellgate or prop_rift) opens or closes (open 0..1). Those named in `through` can be half way in it: seen beyond it, and cut off where it stands. Shut (open 0), whoever is still past it is gone.', params: { who: 'actor', open: 'number', through: 'actors?' }, dur: (s) => s.dur ?? 1.2 },
  technique: { doc: 'One of Gojo\'s or Sukuna\'s techniques, out of a fight: a flurry of cuts (stop: they get no further than his Infinity), infinity, a gash in the ground from one place to another, cleave, blue, red, hold (what: red, blue or cut, ready in the hand of `who`), or the air breaking like glass (break).', params: { kind: 'enum:' + TECHNIQUES.join('|'), who: 'actor?', target: 'actor?', from: 'target?', to: 'target?', count: 'number?', size: 'number?', stop: 'bool?', life: 'number?', what: 'enum:red|blue|cut?' }, block: false, dur: (s) => s.dur ?? 1 },
  light: { doc: 'The light of the scene goes down or up (dim 0..1), with a flash if asked.', params: { dim: 'number?', level: 'number?', flash: 'number?', color: 'color?' }, block: false, dur: (s) => s.dur ?? 1 },
  shake: { doc: 'The camera shakes.', params: { amount: 'number?' }, block: false, dur: (s) => s.dur ?? 0.6 },
  sound: { doc: 'A sound effect (render/audio names: explode, slam, aura, cast, release, summon, thunder, ...).', params: { name: 'string', at: 'target?', dtype: 'string?' }, block: false, dur: () => 0 },
  music: { doc: 'The music changes mood (battle, boss, night, throne, ... or none for the world\'s own).', params: { mood: 'enum:' + MOODS.join('|') }, block: false, dur: () => 0 },
  fade: { doc: 'The picture fades to black, or back.', params: { to: 'enum:black|clear' }, dur: (s) => s.dur ?? 1 },
  env: { doc: 'The time of day and weather on the test stage (in the world, the world keeps its own).', params: { hour: 'number?', weather: 'enum:' + WEATHER.join('|') + '?' }, block: false, dur: () => 0 },
  // ---------------------------------------------------------------- words
  say: { doc: 'An actor speaks a line (the words at the bottom of the screen, the speaker\'s name over them).', params: { who: 'actor', text: 'text', aside: 'bool?', anim: 'enum:' + ANIMS.join('|') + '?' }, dur: (s) => s.dur ?? readTime(s.text) },
  narrate: { doc: 'Words with no speaker.', params: { text: 'text', aside: 'bool?' }, dur: (s) => s.dur ?? readTime(s.text) },
  title: { doc: 'A title card across the middle of the screen.', params: { text: 'text', sub: 'text?' }, dur: (s) => s.dur ?? 3 },
  // ---------------------------------------------------------------- the camera
  camera: { doc: 'The camera takes a shot and holds it until the next camera step (cut, or blend over seconds).', params: { shot: 'enum:' + SHOTS.join('|') + '?', on: 'any?', from: 'actor?', eye: 'place?', look: 'target?', to: 'any?', angle: 'number?', dist: 'number?', height: 'number?', speed: 'number?', lookY: 'number?', fov: 'number?', blend: 'number?', shake: 'number?' }, block: false, dur: (s) => s.dur ?? 0 },
  // ---------------------------------------------------------------- flow
  wait: { doc: 'Nothing new happens for a while.', params: { secs: 'number' }, dur: (s) => s.secs },
  together: { doc: 'A group of steps that start at the same moment; the next step waits for the longest.', params: { steps: 'steps' }, dur: null },
  set: { doc: 'Set a scene variable (conditions can test it; a world event keeps it as an outcome).', params: { var: 'string', value: 'any' }, block: false, dur: () => 0 },
  goto: { doc: 'Go on with another sequence (with `if`, a branch).', params: { seq: 'string' }, block: false, dur: () => 0 },
  end: { doc: 'The scene ends here.', params: {}, block: false, dur: () => 0 },
};
export function registerStep(type, spec) {
  if (!type || typeof type !== 'string') throw new Error('registerStep: a type name is needed');
  STEPS[type] = { doc: '', params: {}, block: true, dur: () => 0, ...spec };
  return STEPS[type];
}
// a step's own spec, or null
export const stepSpec = (type) => (Object.prototype.hasOwnProperty.call(STEPS, type) ? STEPS[type] : null);
export const blocks = (s) => (s.block ?? stepSpec(s.do)?.block ?? true);

// ------------------------------------------------------------------------------------------------------ places
// A place is one of:
//   [x, z]                   metres from the scene's origin (x east, z south), on the ground
//   [x, dy, z]               the same, dy metres above the ground
//   'key'                    where that actor is at that moment
//   { actor, off: [f, r], dy } in front of (f) and to the right of (r) an actor, as it faces
//   { near: b, from: a, d }  d metres from actor b, toward actor (or place) a: where a stands to strike b
//   { between: [a, b], k }   part of the way from one to the other (k 0..1, default 0.5)
//   { at: place, off: [dx, dz], dy }  a place moved
//   { abs: [x, z] }          a point of the world itself (the borderlands' own coordinates)
export function isPlace(p) {
  if (Array.isArray(p)) return (p.length === 2 || p.length === 3) && p.every((n) => typeof n === 'number' && isFinite(n));
  if (typeof p === 'string') return p.length > 0;
  if (p && typeof p === 'object') return !!(p.actor || p.near || p.between || p.at || p.abs);
  return false;
}
// The actors a place refers to (for the validator).
export function placeActors(p) {
  if (typeof p === 'string') return [p];
  if (!p || typeof p !== 'object' || Array.isArray(p)) return [];
  const out = [];
  if (p.actor) out.push(p.actor);
  if (p.near) out.push(p.near);
  if (typeof p.from === 'string') out.push(p.from); else if (p.from) out.push(...placeActors(p.from));
  if (p.between) for (const q of p.between) out.push(...placeActors(q));
  if (p.at) out.push(...placeActors(p.at));
  return out;
}
// Resolve a place to { x, z, dy } in the scene's own coordinates, given where everyone is (pos[key] = {x, z, dy},
// yaw[key]) and the scene's origin in the world (for abs).
export function resolvePlace(p, pos, yaw = {}, origin = { x: 0, z: 0 }) {
  if (Array.isArray(p)) return p.length === 3 ? { x: p[0], dy: p[1], z: p[2] } : { x: p[0], z: p[1], dy: 0 };
  if (typeof p === 'string') { const q = pos[p]; return q ? { x: q.x, z: q.z, dy: q.dy || 0 } : null; }
  if (!p || typeof p !== 'object') return null;
  if (p.abs) return { x: p.abs[0] - origin.x, z: p.abs[1] - origin.z, dy: p.dy || 0 };
  if (p.actor) {
    const q = pos[p.actor]; if (!q) return null;
    const a = yaw[p.actor] || 0, [f = 0, r = 0] = p.off || [];
    // forward is (sin a, cos a); right is (cos a, -sin a) (the game's yaw: atan2(dx, dz))
    return { x: q.x + Math.sin(a) * f + Math.cos(a) * r, z: q.z + Math.cos(a) * f - Math.sin(a) * r, dy: p.dy ?? q.dy ?? 0 };
  }
  if (p.near) {
    const b = pos[p.near]; if (!b) return null;
    const a = typeof p.from === 'string' ? pos[p.from] : p.from ? resolvePlace(p.from, pos, yaw, origin) : null;
    const d = p.d ?? 1.4;
    if (!a) return { x: b.x, z: b.z - d, dy: 0 };
    const dx = a.x - b.x, dz = a.z - b.z, L = Math.hypot(dx, dz) || 1;
    return { x: b.x + (dx / L) * d, z: b.z + (dz / L) * d, dy: p.dy || 0 };
  }
  if (p.between) {
    const a = resolvePlace(p.between[0], pos, yaw, origin), b = resolvePlace(p.between[1], pos, yaw, origin);
    if (!a || !b) return null;
    const k = p.k ?? 0.5;
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, dy: (p.dy ?? (a.dy + (b.dy - a.dy) * k)) || 0 };
  }
  if (p.at) {
    const a = resolvePlace(p.at, pos, yaw, origin); if (!a) return null;
    const [dx = 0, dz = 0] = p.off || [];
    return { x: a.x + dx, z: a.z + dz, dy: p.dy ?? a.dy ?? 0 };
  }
  return null;
}
export const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// --------------------------------------------------------------------------------------------------- conditions
// A condition is tested against a context X: { level, factions, karma, rank, stance, flags, vars, day, hour, S }.
//   { level: 40 } / { level: { gte: 40, lt: 60 } }      your total level (a bare number: at least)
//   { faction: 'erantel', gte: 50 }                       your standing with a faction (S.factions)
//   { karma: { lt: 0 } }                                   your karma
//   { rank: 'gold' }                                       your guild rank, at least this
//   { stance: 'servant' } / { stance: ['servant', 'trader'] }   where you stand with the Tomb (rpg/nazarick.js)
//   { flag: 'name' } / { flag: 'name', eq: 2 }            a story flag (set, or compared)
//   { var: 'duel.winner', eq: 'a' }                       a scene variable (a fight's result, a `set` step)
//   { bounty: { gt: 0 } }                                 the most any town has on your head
//   { day: { gte: 30 } } / { hour: { gte: 20 } }          the calendar (day as shown: Day 1 is the first)
//   { path: 'player.race', in: ['elf', 'dark_elf'] }      anything in the save, by path
//   { all: [...] } { any: [...] } { not: {...} }           and, or, not; an array is `all`
// Comparisons: eq ne gt gte lt lte in nin (and for a bare value: numbers mean at least, anything else equals).
const OPS = ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'nin'];
export const COND_KEYS = ['level', 'faction', 'karma', 'rank', 'stance', 'flag', 'var', 'bounty', 'day', 'hour', 'path', 'all', 'any', 'not'];
function compare(v, o) {
  for (const k of OPS) {
    if (!(k in o)) continue;
    const w = o[k];
    if (k === 'eq' && v !== w) return false;
    if (k === 'ne' && v === w) return false;
    if (k === 'gt' && !(v > w)) return false;
    if (k === 'gte' && !(v >= w)) return false;
    if (k === 'lt' && !(v < w)) return false;
    if (k === 'lte' && !(v <= w)) return false;
    if (k === 'in' && !(Array.isArray(w) && w.includes(v))) return false;
    if (k === 'nin' && Array.isArray(w) && w.includes(v)) return false;
  }
  return true;
}
const hasOps = (o) => o && typeof o === 'object' && !Array.isArray(o) && OPS.some((k) => k in o);
export function getPath(o, path) { return String(path).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
export function test(c, X = {}) {
  if (c == null || c === true) return true;
  if (c === false) return false;
  if (Array.isArray(c)) return c.every((k) => test(k, X));
  if (typeof c !== 'object') return !!c;
  if (c.all) return c.all.every((k) => test(k, X));
  if (c.any) return c.any.some((k) => test(k, X));
  if (c.not) return !test(c.not, X);
  // a named value with the comparison beside it
  const named = (v) => (hasOps(c) ? compare(v, c) : v != null && v !== false && v !== 0 && v !== '');
  if ('faction' in c) return named(X.factions?.[c.faction] ?? 0) && (hasOps(c) || (X.factions?.[c.faction] ?? 0) > 0);
  if ('flag' in c) return hasOps(c) ? compare(X.flags?.[c.flag], c) : !!X.flags?.[c.flag];
  if ('var' in c) return hasOps(c) ? compare(getPath(X.vars || {}, c.var) ?? X.vars?.[c.var], c) : !!(getPath(X.vars || {}, c.var) ?? X.vars?.[c.var]);
  if ('path' in c) return hasOps(c) ? compare(getPath(X.S || {}, c.path), c) : !!getPath(X.S || {}, c.path);
  // a value with its comparison as its own value
  const val = (v, w, num = true) => (hasOps(w) ? compare(v, w) : Array.isArray(w) ? w.includes(v) : num && typeof w === 'number' ? v >= w : v === w);
  if ('level' in c) return val(X.level ?? 0, c.level);
  if ('karma' in c) return val(X.karma ?? 0, c.karma);
  if ('bounty' in c) return val(X.bounty ?? 0, c.bounty);
  if ('day' in c) return val(X.day ?? 1, c.day);
  if ('hour' in c) return val(X.hour ?? 12, c.hour);
  if ('stance' in c) return val(X.stance ?? 'neutral', c.stance, false);
  if ('rank' in c) {
    const have = RANKS.indexOf(X.rank || ''), w = c.rank;
    if (hasOps(w)) { const o = {}; for (const k of OPS) if (k in w) o[k] = Array.isArray(w[k]) ? w[k].map((r) => RANKS.indexOf(r)) : RANKS.indexOf(w[k]); return compare(have, o); }
    if (Array.isArray(w)) return w.includes(X.rank);
    return have >= RANKS.indexOf(w);
  }
  return true;
}
// The keys a condition uses that the language does not know (for the validator).
export function condProblems(c, path = 'if') {
  const out = [];
  const walk = (c, p) => {
    if (c == null || typeof c === 'boolean') return;
    if (Array.isArray(c)) { c.forEach((k, i) => walk(k, `${p}[${i}]`)); return; }
    if (typeof c !== 'object') { out.push(`${p}: a condition is an object, not ${JSON.stringify(c)}`); return; }
    if (c.all) return walk(c.all, `${p}.all`);
    if (c.any) return walk(c.any, `${p}.any`);
    if (c.not) return walk(c.not, `${p}.not`);
    const keys = Object.keys(c).filter((k) => !OPS.includes(k));
    if (!keys.length) out.push(`${p}: says nothing to test`);
    for (const k of keys) if (!COND_KEYS.includes(k)) out.push(`${p}: unknown condition '${k}'${suggest(k, COND_KEYS)}`);
  };
  walk(c, path);
  return out;
}

// ------------------------------------------------------------------------------------------------- the calendar
// When a world event happens (game time; sim/time.js: a day is 86400 game seconds, a month 30 days, the game starts
// on Day 1 at 7 am). One of:
//   { day: 20, hour: 21, minute: 30 }          once, on that day (as shown: Day 1 is the first)
//   { every: 10, from: 3, hour: 21 }           every 10 days from Day 3
//   { dom: 1, hour: 21 } / { dom: [1, 16], hour: 21 }   on those days of every month
//   { month: 4, dom: 10, hour: 20 }            once a year (month 0..11 of sim/time.js MONTHS, or its name)
//   { at: <game seconds> }                     an exact moment
// Returns the start times (game seconds) in [t0, t1).
export function occurrences(when, t0, t1, MONTHS = null) {
  const DAY = 86400, out = [];
  if (!when) return out;
  const clock = (d) => d * DAY + (when.hour ?? 12) * 3600 + (when.minute ?? 0) * 60;
  if (when.at != null) { if (when.at >= t0 && when.at < t1) out.push(when.at); return out; }
  const d0 = Math.max(0, Math.floor(t0 / DAY) - 1), d1 = Math.ceil(t1 / DAY) + 1;
  const dayOk = (d) => {
    if (when.day != null) return d === when.day - 1;
    if (when.every) { const from = (when.from ?? 1) - 1; return d >= from && (d - from) % when.every === 0 && (when.until == null || d <= when.until - 1); }
    const dom = (d % 30) + 1;
    if (when.month != null) {
      const m = (3 + Math.floor(d / 30)) % 12; // sim/time.js START_MONTH 3
      const want = typeof when.month === 'string' ? (MONTHS || []).indexOf(when.month) : when.month;
      if (m !== want) return false;
    }
    if (when.dom != null) return Array.isArray(when.dom) ? when.dom.includes(dom) : dom === when.dom;
    return false;
  };
  for (let d = d0; d <= d1; d++) if (dayOk(d)) { const t = clock(d); if (t >= t0 && t < t1) out.push(t); }
  return out;
}
export function validWhen(when) {
  if (!when || typeof when !== 'object') return 'a `when` is needed';
  const forms = ['at', 'day', 'every', 'dom', 'month'].filter((k) => when[k] != null);
  if (!forms.length) return '`when` needs one of at, day, every, dom (with month for once a year)';
  if (when.hour != null && !(when.hour >= 0 && when.hour < 24)) return '`when.hour` must be 0..23';
  return null;
}

// ---------------------------------------------------------------------------------------------------- validation
// Levenshtein distance, for "did you mean".
function dist(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
export function suggest(word, list) {
  let best = null, bd = 1e9;
  for (const w of list) { const d = dist(String(word), w); if (d < bd) { bd = d; best = w; } }
  return best && bd <= Math.max(2, Math.floor(String(word).length / 3)) ? ` (did you mean '${best}'?)` : '';
}
// What the validator is told about the game (js/cine/registry.js gameRegistry): models: Set of model ids,
// abilities: { id: ability }, monsters: { id: monster }, blocks: { NAME: id }, quads: Set of model ids that have
// no humanoid look (beasts), npcs: { id } (for '@id' models).
export function validateScene(def, R = {}) {
  const errors = [], warnings = [];
  const E = (p, m) => errors.push(`${p}: ${m}`), W = (p, m) => warnings.push(`${p}: ${m}`);
  if (!def || typeof def !== 'object') return { ok: false, errors: ['the scene is not an object'], warnings };
  if (!def.id || typeof def.id !== 'string') E('id', 'every scene needs a string id');
  const TOP = ['id', 'title', 'desc', 'version', 'env', 'actors', 'vars', 'sequences', 'steps', 'origin', 'tags', 'author'];
  for (const k of Object.keys(def)) if (!TOP.includes(k)) W(k, `not a field of a scene${suggest(k, TOP)}`);
  if (def.version != null && def.version > FORMAT_VERSION) W('version', `written for format ${def.version}; this engine reads ${FORMAT_VERSION}`);
  const modelOk = (m) => typeof m === 'string' && (m[0] === '@' ? !R.npcs || !!R.npcs[m.slice(1)] : !R.models || R.models.has(m));
  const modelProblem = (p, m) => { if (!modelOk(m)) E(p, `no model '${m}'${R.models && typeof m === 'string' && m[0] !== '@' ? suggest(m, [...R.models]) : ''}`); };
  const known = new Map(); // actor key -> { model, hidden }
  const actors = def.actors || {};
  if (typeof actors !== 'object' || Array.isArray(actors)) E('actors', 'actors is an object of key: actor');
  const AF = ['model', 'look', 'name', 'at', 'face', 'state', 'scale', 'hidden', 'unit', 'seed', 'color', 'fly'];
  for (const [k, a] of Object.entries(actors)) {
    const p = `actors.${k}`;
    if (!a || typeof a !== 'object') { E(p, 'an actor is an object'); continue; }
    for (const f of Object.keys(a)) if (!AF.includes(f)) W(`${p}.${f}`, `not a field of an actor${suggest(f, AF)}`);
    if (!a.model) E(p, 'needs a model (a model id: see the stage\'s model list)'); else modelProblem(`${p}.model`, a.model);
    if (a.look && R.quads?.has(a.model)) W(`${p}.look`, `'${a.model}' is a beast: a look changes nothing on it`);
    if (a.at != null && !isPlace(a.at)) E(`${p}.at`, `not a place: ${JSON.stringify(a.at)}`);
    if (a.state && !POSES.includes(a.state)) E(`${p}.state`, `no posture '${a.state}'${suggest(a.state, POSES)}`);
    if (a.unit) unitProblems(a.unit, `${p}.unit`, R, E, W);
    known.set(k, { model: a.model, hidden: !!a.hidden, unit: !!a.unit });
  }
  for (const [k, a] of Object.entries(actors)) for (const r of placeActors(a.at)) if (!known.has(r)) E(`actors.${k}.at`, `no actor '${r}'`);
  const seqs = def.sequences || (def.steps ? [{ id: 'main', steps: def.steps }] : null);
  if (!Array.isArray(seqs) || !seqs.length) { E('sequences', 'a scene needs sequences (or steps)'); return { ok: !errors.length, errors, warnings }; }
  const ids = new Set();
  seqs.forEach((q, i) => { if (!q.id) E(`sequences[${i}]`, 'every sequence needs an id'); else if (ids.has(q.id)) E(`sequences[${i}].id`, `two sequences called '${q.id}'`); else ids.add(q.id); });
  const checkSteps = (steps, base) => {
    if (!Array.isArray(steps)) { E(base, 'steps is a list'); return; }
    steps.forEach((s, i) => checkStep(s, `${base}[${i}]`));
  };
  const checkStep = (s, p) => {
    if (!s || typeof s !== 'object') { E(p, 'a step is an object'); return; }
    const spec = stepSpec(s.do);
    if (!spec) { E(p, `no step type '${s.do}'${suggest(s.do, Object.keys(STEPS))}`); return; }
    p = `${p} (${s.do})`;
    const params = { ...COMMON, ...spec.params };
    for (const f of Object.keys(s)) if (!(f in params)) W(`${p}.${f}`, `not a parameter of ${s.do}${suggest(f, Object.keys(params))}`);
    for (const [f, type] of Object.entries(spec.params)) {
      const opt = type.endsWith('?'), t = opt ? type.slice(0, -1) : type, v = s[f];
      if (v == null) { if (!opt && !(s.do === 'spawn' && f === 'who')) E(`${p}.${f}`, 'is needed'); continue; }
      checkValue(v, t, `${p}.${f}`, s);
    }
    if (s.if != null) for (const m of condProblems(s.if, `${p}.if`)) E(p, m);
    for (const f of ['time', 'delay', 'dur']) if (s[f] != null && !(typeof s[f] === 'number' && s[f] >= 0)) E(`${p}.${f}`, 'a number of seconds, 0 or more');
    // what the step brings on
    if (s.do === 'spawn') {
      if (!s.who) E(`${p}.who`, 'is needed');
      else if (!known.has(s.who)) { if (!s.model) E(p, `'${s.who}' is not an actor: declare it (hidden: true) or give spawn a model`); else known.set(s.who, { model: s.model, unit: !!s.unit }); }
      else if (s.model) W(p, `'${s.who}' is declared already: its declared model is used`);
    }
    if (s.do === 'summon') { for (const k of [].concat(s.keys || [])) { if (known.has(k)) E(`${p}.keys`, `'${k}' is an actor already`); known.set(k, { model: s.model, unit: !!s.unit }); } }
    if (s.do === 'transform' && known.has(s.who)) known.get(s.who).model = s.into;
    if (s.do === 'equip' && R.quads?.has(known.get(s.who)?.model)) W(p, `'${s.who}' is a beast: there is nothing to equip`);
    if (s.do === 'goto' && !ids.has(s.seq)) E(`${p}.seq`, `no sequence '${s.seq}'${suggest(s.seq, [...ids])}`);
    if (s.do === 'together') checkSteps(s.steps, `${p}.steps`);
    if (s.do === 'fight') for (const k of [...(s.a || []), ...(s.b || [])]) if (known.has(k) && !known.get(k).unit && R.monsterFor && !R.monsterFor(known.get(k).model)) {
      E(p, `'${k}' has no unit (what it fights as): give the actor a unit like { base: 'death_knight', lvl: 40 }`);
    }
    if (s.do === 'camera') cameraProblems(s, p, E, W);
  };
  const checkValue = (v, t, p, s) => {
    if (t === 'actor') { if (typeof v !== 'string') E(p, 'an actor key'); else if (!known.has(v)) E(p, `no actor '${v}'${suggest(v, [...known.keys()])}`); return; }
    if (t === 'actors') { if (!Array.isArray(v) || !v.length) E(p, 'a list of actor keys'); else v.forEach((k) => checkValue(k, 'actor', p, s)); return; }
    if (t === 'place' || t === 'target') {
      if (!isPlace(v)) { E(p, `not a place: ${JSON.stringify(v)}`); return; }
      for (const r of placeActors(v)) if (!known.has(r)) E(p, `no actor '${r}'${suggest(r, [...known.keys()])}`);
      return;
    }
    if (t === 'number') { if (typeof v !== 'number' || !isFinite(v)) E(p, 'a number'); return; }
    if (t === 'bool') { if (typeof v !== 'boolean') E(p, 'true or false'); return; }
    if (t === 'text' || t === 'string') { if (typeof v !== 'string') E(p, 'text'); return; }
    if (t === 'model') { modelProblem(p, v); return; }
    if (t === 'look') { if (typeof v !== 'object' || Array.isArray(v)) E(p, 'a look is an object (weapon, metal, armor, helm, shield, cape, colours...)'); return; }
    if (t === 'color') { if (v !== null && !(typeof v === 'number' || (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v)))) E(p, 'a colour: 0xff8800 or "#ff8800"'); return; }
    if (t === 'ability') { if (R.abilities && !R.abilities[v]) E(p, `no spell or skill '${v}'${suggest(v, Object.keys(R.abilities))}`); return; }
    if (t === 'abilities') { if (!Array.isArray(v) || !v.length) E(p, 'a list of spell ids'); else v.forEach((a, i) => checkValue(a, 'ability', `${p}[${i}]`, s)); return; }
    if (t === 'steps') return;
    if (t === 'block') { if (typeof v !== 'string' || (R.blocks && !R.blocks.has(v))) E(p, `no block '${v}'${R.blocks ? suggest(v, [...R.blocks]) : ''}`); return; }
    if (t === 'cond') { for (const m of condProblems(v, p)) E(p, m); return; }
    if (t.startsWith('enum:')) { const opts = t.slice(5).split('|'); if (!opts.includes(v)) E(p, `'${v}' is not one of ${opts.join(', ')}${suggest(v, opts)}`); return; }
  };
  seqs.forEach((q, i) => {
    const QF = ['id', 'title', 'steps', 'transition', 'note'];
    for (const f of Object.keys(q || {})) if (!QF.includes(f)) W(`sequences[${i}].${f}`, `not a field of a sequence${suggest(f, QF)}`);
    if (q.transition && !['cut', 'fade'].includes(q.transition)) E(`sequences[${i}].transition`, 'cut or fade');
    checkSteps(q.steps, `sequences[${i}:${q.id}].steps`);
  });
  if (def.env) { if (def.env.weather && !WEATHER.includes(def.env.weather)) E('env.weather', `one of ${WEATHER.join(', ')}`); if (def.env.hour != null && !(def.env.hour >= 0 && def.env.hour < 24)) E('env.hour', '0..23'); }
  return { ok: !errors.length, errors, warnings };
}
function unitProblems(u, p, R, E, W) {
  if (typeof u !== 'object') { E(p, 'a unit is { base: <monster id>, lvl, name, abilities }'); return; }
  if (!u.base) E(p, 'needs a base: the id of a monster in data/monsters.js whose stats and kind it fights with');
  else if (R.monsters && !R.monsters[u.base]) E(`${p}.base`, `no monster '${u.base}'${suggest(u.base, Object.keys(R.monsters))}`);
  if (u.abilities) for (const a of u.abilities) if (R.abilities && !R.abilities[a]) E(`${p}.abilities`, `no skill '${a}'${suggest(a, Object.keys(R.abilities))}`);
  if (u.lvl != null && !(u.lvl >= 1 && u.lvl <= 100)) W(`${p}.lvl`, 'levels run 1..100');
}
function cameraProblems(s, p, E) {
  const sh = s.shot || (s.eye ? 'fixed' : 'wide');
  if ((sh === 'fixed') && !s.eye) E(p, 'a fixed shot needs eye (and look)');
  if (['close', 'low', 'track'].includes(sh) && !s.on) E(p, `a ${sh} shot needs on: the actor it is on`);
  if (sh === 'over' && (!s.from || !s.on)) E(p, 'an over-the-shoulder shot needs from (whose shoulder) and on (who they look at)');
  if (s.to && typeof s.to !== 'object') E(`${p}.to`, 'to is { eye, look } (where a fixed shot moves to)');
}

// A world event's definition (js/cine/world.js) checked the same way.
export function validateEvent(ev, R = {}) {
  const errors = [], warnings = [];
  const E = (p, m) => errors.push(`${p}: ${m}`), W = (p, m) => warnings.push(`${p}: ${m}`);
  if (!ev?.id) E('id', 'every world event needs an id');
  if (!ev?.scene) E('scene', 'the id of the scene it plays (or the scene itself)');
  const w = validWhen(ev?.when); if (w) E('when', w);
  if (!ev?.where || typeof ev.where.x !== 'number' || typeof ev.where.z !== 'number') E('where', '{ x, z } in the borderlands, and a label');
  for (const [i, o] of (ev?.observe || []).entries()) {
    if (!isPlace(o.at)) E(`observe[${i}].at`, 'a place [x, z] from where it happens');
    if (o.need && !o.need.every((v) => VERDICTS.includes(v))) E(`observe[${i}].need`, `verdicts: ${VERDICTS.join(', ')}`);
  }
  if (!ev?.observe?.length) W('observe', 'no place to watch it from: it can only be heard of');
  for (const [i, r] of (ev?.access?.rules || []).entries()) {
    if (!VERDICTS.includes(r.verdict)) E(`access.rules[${i}].verdict`, `one of ${VERDICTS.join(', ')}`);
    for (const m of condProblems(r.if, `access.rules[${i}].if`)) E('access', m);
  }
  if (ev?.access?.default && !VERDICTS.includes(ev.access.default)) E('access.default', `one of ${VERDICTS.join(', ')}`);
  for (const [k, a] of Object.entries(ev?.guards?.actors || {})) {
    if (!a.model) E(`guards.actors.${k}`, 'needs a model');
    else if (R.models && !R.models.has(a.model)) E(`guards.actors.${k}.model`, `no model '${a.model}'${suggest(a.model, [...R.models])}`);
    if (!a.unit) E(`guards.actors.${k}`, 'a guard needs a unit to fight with');
    else unitProblems(a.unit, `guards.actors.${k}.unit`, R, E, W);
  }
  for (const [i, c] of (ev?.consequences || []).entries()) {
    const keys = Object.keys(c).filter((k) => k !== 'if');
    const ok = ['flag', 'journal', 'faction', 'karma', 'var', 'coin', 'item', 'rumor', 'bounty'];
    if (!keys.some((k) => ok.includes(k))) E(`consequences[${i}]`, `one of ${ok.join(', ')}`);
    if (c.if) for (const m of condProblems(c.if, `consequences[${i}].if`)) E('consequences', m);
  }
  return { ok: !errors.length, errors, warnings };
}
