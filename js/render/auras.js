import * as T from '../../vendor/three/three.module.min.js';
import { MONSTERS } from '../data/monsters.js';
import { CLASSES } from '../data/classes.js';
import { ITEMS } from '../data/items.js';
import { totalLevel, casterLevels, levelsAs } from '../rpg/character.js';
import { TREE_CLASSES } from '../data/tree.js';
import { levelOf } from '../rpg/threat.js';
import { visibleLevel } from '../rpg/presence.js';

export const auraOptions = [
  ['auraQuality', 'Quality', ['Off','Minimal','Standard','High'], 'Minimal'],
  ['auraMotion', 'Animation', ['Still','Flowing'], 'Flowing'],
  ['auraDensity', 'Particle density', ['Sparse','Normal','Dense'], 'Normal'],
  ['auraRange', 'Distance (blocks)', [8,16,24,40], 16],
  ['auraLimit', 'Maximum visible', [1,2,4,6,8,12], 4],
  ['auraFilter', 'Show on', ['Everyone','Enemies','Target'], 'Everyone'],
  ['auraBattle', 'Battle effects', ['Off','On'], 'On'],
  // Flame (the default): a soft flame clinging to the body that climbs and grows with the level, coloured by the
  // kind of power behind it. Dynamic: the layered rings, strands, orbs and marks of before. Both show class, karma,
  // mastered classes and a World Item. Classic: the plain coloured swirl from before both.
  ['auraStyle', 'Style', ['Flame','Dynamic','Classic'], 'Flame'],
  ['auraLayers', 'What it shows', ['Everything','Level and class','Level only'], 'Everything'],
];
function color(c, m) {
  const cast = c?.classes && casterLevels(c);
  if (cast?.divine) return 0xffda68;
  if (cast?.nature) return 0x70ffac;
  const as = (k) => (c?.classes ? levelsAs(c, k) : 0);
  if (as('necromancer') || m?.tags?.includes('undead')) return 0xc597ff;
  if (m?.tags?.includes('demon')) return 0xff5940;
  if (cast?.arcane || c?.role==='mage' || m?.mp > 0) return 0x79ceff;
  if (as('monk') || c?.classes?.jb_martial) return 0xffffff;
  if (as('assassin')) return 0xa6b4c4;
  return 0xffaa54;
}

// ---- Dynamic auras (this game's own look) ------------------------------------------------------------------------
// The kinds of power an aura can show: two colours (main, accent), how its motes move (rise > 0 up, < 0 they sink),
// and a mark of its own that appears from level 45 and grows with the level.
export const AURA_KINDS = {
  flame: { name: 'a fighter\'s fire', col: [0xff7a1a, 0xffd04a], fire: [0xffb52e, 0xff5a0e, 0xd8281a], rise: 1.3, flick: 1, mark: 'tongues' },
  shadow: { name: 'creeping shadow', col: [0x9a7ae0, 0x5a4a8a], rise: 0.4, mark: 'smoke' },
  ki: { name: 'a monk\'s ki', col: [0xffffff, 0x9ad8ff], rise: 0.9, mark: 'rings' },
  song: { name: 'a bard\'s song', col: [0xffa0e0, 0xa0e0ff], rise: 0.7, hop: 1, mark: 'notes' },
  wild: { name: 'the wild', col: [0x70e07a, 0xd8e05a], rise: 0.5, sway: 1, mark: 'leaves' },
  arcane: { name: 'arcane runes', col: [0x6ab8ff, 0xc89aff], rise: 0.8, mark: 'runes' },
  divine: { name: 'holy light', col: [0xffe08a, 0xfff6e0], rise: 0.7, mark: 'rays' },
  spirit: { name: 'drifting spirits', col: [0xa8d8ff, 0xf0f8ff], rise: 0.5, mark: 'orbs' },
  death: { name: 'the grave', col: [0xa070ff, 0x60ff9a], rise: -0.6, mark: 'wisps' },
  infernal: { name: 'hellfire', col: [0xff3a20, 0xffa040], fire: [0xff8a2a, 0xff2a14, 0x9a0a0a], rise: 1.1, flick: 1, mark: 'embers' },
  frost: { name: 'frost', col: [0xa8e8ff, 0xffffff], rise: -0.35, mark: 'snow' },
  storm: { name: 'the storm', col: [0x8aa0ff, 0xffffff], rise: 0.9, flick: 1, mark: 'crackle' },
  dragon: { name: 'dragon\'s heat', col: [0xffb030, 0xff4020], fire: [0xffd25a, 0xffa020, 0xff4020], rise: 1.0, mark: 'embers' },
  spark: { name: 'sparks and powder', col: [0xffe070, 0x80c8ff], rise: 1.0, flick: 1, mark: 'crackle' },
};
const CLASS_KIND = {
  fighter: 'flame', warrior: 'flame', knight: 'flame', samurai: 'flame', berserker: 'flame', swordmaster: 'flame', sword_saint: 'flame',
  gunner: 'spark', automaton: 'spark', war_automaton: 'spark', gunner_frame: 'spark', spellforge_frame: 'spark',
  monk: 'ki', dragon_fist: 'ki', bard: 'song', hive_singer: 'song', spiritualist: 'spirit', necromancer: 'death',
  ranger: 'wild', dark_knight: 'shadow', thief: 'shadow', assassin: 'shadow', ninja: 'shadow',
};
const KIND_BY_NAME = [
  [/skeleton|zombie|ghoul|ghast|lich|overlord|death_knight|dread_knight|dullahan|headless|ghost|wraith|poltergeist|bone_|plague|grave|vampire|blood_|phantom|ruin/, 'death'],
  [/^imp$|demon|devil|hellknight|succubus|night_queen|temptress|fallen|lord_of_the_fall|apostate|profaner|flamberge|dominion/, 'infernal'],
  [/frost|rime|giant_jarl/, 'frost'], [/storm|sky_/, 'storm'], [/dragon|wyrm/, 'dragon'],
  [/stalker|assassin|cutthroat|doppel|face_thief|dusk|torturer/, 'shadow'],
  [/were|moon_hunter|beast|fang|bafolk|warbeast|swarm|hive|insect|mantis|vermin/, 'wild'],
];
// the class tree (data/tree.js): each line in its base's kind, but for the advancements that change it
const TREE_KIND = {
  jb_martial: 'ki', jb_ranger: 'wild', ja_gunner: 'spark', jb_knight: 'flame', ja_paladin: 'divine', ja_dark_knight: 'shadow', jb_warrior: 'flame', jb_swordsman: 'flame', ja_blade_dancer: 'storm', jb_lancer: 'storm', ja_dragoon: 'dragon',
  jb_thief: 'shadow', jb_arcane: 'arcane', jb_black: 'death', ja_warlock: 'infernal', jb_red: 'arcane', ja_magic_sword: 'flame', jb_cleric: 'divine', ja_spiritualist: 'spirit', jb_druid: 'wild', ja_shaman: 'spirit', jb_seer: 'arcane', ja_prophet: 'divine',
  jb_bard: 'song', jb_alchemist: 'spark', jb_engineer: 'spark', rb_angel: 'divine', rb_elf: 'wild', rb_dark_elf: 'shadow', rb_automaton: 'spark', ra_dominion: 'divine', rb_fallen_angel: 'infernal',
  // the guests' own (data/guests.js)
  gb_battle_mage: 'arcane', gb_scholar: 'arcane', gb_theorist: 'arcane', ga_folk_mage: 'wild',
  gb_silent_caster: 'arcane', ga_storm_mage: 'storm', ga_water_mage: 'frost', gb_magical_engineer: 'spark', gb_demon_eyes: 'spirit',
  gb_tempest_slime: 'arcane', ga_demon_slime: 'infernal', gb_predator: 'shadow', gb_great_sage: 'arcane', ga_covenant_keeper: 'divine', ga_lens_mage: 'divine',
  cb_tempest_dragon: 'dragon', ca_thunder_dragon: 'storm', ca_black_flame: 'infernal',
  gb_magician: 'arcane', gb_arcane_harlequin: 'song', gb_phantom_illusionist: 'spirit', cb_cats_paw: 'shadow', ca_lucky_cat: 'wild',
};
export function kindOfClass(id) {
  const T = TREE_CLASSES[id]?.tree;
  if (T) { const k = TREE_KIND[id] || TREE_KIND[T.step === 'wake' ? T.up : ''] || TREE_KIND[T.root]; if (k) return k; }
  if (CLASS_KIND[id]) return CLASS_KIND[id];
  for (const [re, k] of KIND_BY_NAME) if (re.test(id)) return k;
  const cast = CLASSES[id]?.caster;
  return cast === 'divine' ? 'divine' : cast === 'nature' ? 'wild' : cast === 'arcane' ? 'arcane' : 'flame';
}
// The kind of someone's aura: the kind most of their class levels are (a monster without classes: what it is)
export function auraKind(c, m) {
  if (c?.classes && Object.keys(c.classes).length) {
    const n = {};
    for (const [k, l] of Object.entries(c.classes)) if (l > 0) n[kindOfClass(k)] = (n[kindOfClass(k)] || 0) + l;
    const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    if (best) return best[0];
  }
  const t = m?.tags || [];
  if (t.includes('undead')) return 'death';
  if (t.includes('demon')) return 'infernal';
  if (t.includes('angel')) return 'divine';
  if (t.includes('dragon')) return 'dragon';
  return m?.mp > 0 ? 'arcane' : 'flame';
}
// Karma at its ends (character.js karmaLabel): Extremely Good 500 and up, Good 150, Evil -150, Extremely Evil -500
export const karmaAura = (k) => (k >= 500 ? 'saint' : k >= 150 ? 'good' : k <= -500 ? 'fiend' : k <= -150 ? 'evil' : null);
// The classes someone has taken as far as they go: one star each over the head, in that class's colour
export const masteredClasses = (c) => Object.entries(c?.classes || {}).filter(([k, l]) => CLASSES[k] && l >= CLASSES[k].max).map(([k]) => k);
// From level 30: six steps of shape (30, 45, 60, 75, 90, 100), and power growing through each
export const auraTier = (lvl) => (lvl >= 100 ? 5 : lvl >= 90 ? 4 : lvl >= 75 ? 3 : lvl >= 60 ? 2 : lvl >= 45 ? 1 : 0);
const SLOTS_WORN = ['main', 'off', 'body', 'head', 'hands', 'feet', 'acc1', 'acc2', 'cloak'];
const holdsWorldItem = (c) => !!c?.equip && SLOTS_WORN.some((s) => ITEMS[c.equip[s]]?.worldItem);

const VS = `attribute float size; attribute vec4 rgba; varying vec4 vC; uniform float uScale; uniform float uMax;
void main() { vC = rgba; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(uMax, size * uScale / max(0.1, -mv.z)); gl_Position = projectionMatrix * mv; }`;
const FS = `varying vec4 vC; uniform float uSoft;
void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float a = pow(1.0 - r, uSoft);
  gl_FragColor = vec4(vC.rgb, vC.a * a);
  #include <colorspace_fragment>
}`;
const fr = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const RGB = new Map();
const rgb = (hex) => { let v = RGB.get(hex); if (!v) { const c = new T.Color(hex); v = [c.r, c.g, c.b]; RGB.set(hex, v); } return v; };
const TAU = Math.PI * 2, HUE = new T.Color(), HUE_RGB = [0, 0, 0];
const GLOW_MAX = 12 * 640, SMOKE_MAX = 12 * 96;

// A batch of soft round particles in one draw call: glow (added light) or smoke (dark, laid over)
export class Batch {
  constructor(n, glow) {
    this.n = n; this.count = 0;
    const geo = new T.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    geo.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('rgba', new T.BufferAttribute(this.col, 4).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('size', new T.BufferAttribute(this.size, 1).setUsage(T.DynamicDrawUsage));
    this.uni = { uScale: { value: 600 }, uMax: { value: glow ? 72 : 160 }, uSoft: { value: glow ? 1.6 : 1.1 } };
    const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.uni, transparent: true, depthWrite: false, blending: glow ? T.AdditiveBlending : T.NormalBlending });
    this.points = new T.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = glow ? 3 : 2;
  }
  put(x, y, z, c, a, s) {
    if (this.count >= this.n || a <= 0.01) return;
    const i = this.count++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.col[i * 4] = c[0]; this.col[i * 4 + 1] = c[1]; this.col[i * 4 + 2] = c[2]; this.col[i * 4 + 3] = a;
    this.size[i] = s;
  }
  flush() {
    const g = this.points.geometry;
    g.setDrawRange(0, this.count);
    for (const k of ['position', 'rgba', 'size']) g.attributes[k].needsUpdate = true;
    this.points.visible = this.count > 0;
  }
}
const mix = (a, b, k, out) => { out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k; return out; };
const TMP = [0, 0, 0];
const WHITE = rgb(0xffffff), GOLD = rgb(0xffe6a0), SMOKE_DARK = rgb(0x120c18), SMOKE_RED = rgb(0x2a0608), CRIMSON = rgb(0xff2a3a);

// One person's aura, drawn around their feet at (px, py, pz). H: their size against a person's; t: seconds.
function drawAura(G, S, row, px, py, pz, t, q) {
  const { power: P, tier, H } = row, K = AURA_KINDS[row.kind] || AURA_KINDS.flame;
  const c0 = rgb(K.col[0]), c1 = rgb(K.col[1]);
  const N = (x, min = 1) => Math.max(min, Math.round(x * q));
  const put = (x, y, z, c, a, s) => G.put(px + x, py + y, pz + z, c, a, s);
  const lift = 1 + 0.12 * tier; // everything burns larger with each step

  // a haze of the aura's colour around the whole body: faint at 30, a strong glow by 100
  const haze = N(5 + tier, 4);
  for (let i = 0; i < haze; i++) {
    const u = (i + 0.5) / haze, a = i * 2.4 + t * 0.3, r = 0.12 * H;
    put(r * Math.cos(a), (0.25 + 1.45 * u) * H, r * Math.sin(a), u > 0.5 ? c0 : c1, (0.12 + 0.14 * P) * (0.85 + 0.15 * Math.sin(t * 2 + i)), (0.8 + 0.4 * P) * H);
  }
  // motes: every aura from level 30; at 30 a few, at 100 a thick column
  const motes = N(18 + 14 * P + 4 * tier, 8);
  for (let i = 0; i < motes; i++) {
    const s = fr(i, 1), sp = Math.abs(K.rise) * (0.18 + 0.12 * fr(i, 2)) * (1 + 0.4 * P);
    let ph = (s + t * sp) % 1; if (K.rise < 0) ph = 1 - ph;
    const r = (0.36 + 0.26 * P + 0.14 * fr(i, 3)) * H * (1 - 0.35 * ph);
    const a = s * TAU + t * (0.5 + P) * (i & 1 ? 1 : -1) * 0.5 + (K.sway ? Math.sin(t * 1.7 + i) * 0.7 : 0);
    let y = ph * (1.1 + 0.9 * P + 0.15 * tier) * H;
    if (K.hop) y += Math.abs(Math.sin(t * 3 + i * 1.3)) * 0.18 * H;
    let b = Math.min(1, Math.sin(ph * Math.PI) * 1.4) * (0.7 + 0.3 * P);
    if (K.flick) b *= 0.7 + 0.3 * Math.sin(t * 18 + i * 7.1);
    put(r * Math.cos(a), y, r * Math.sin(a), mix(c1, c0, ph, TMP), b, (0.12 + 0.06 * P) * H * (0.8 + 0.4 * fr(i, 4)) * lift);
  }
  // 45+: a ring on the ground, a glow running round it; 75+: a second ring of broken runes turning the other way
  if (tier >= 1) {
    const n = N(14 + 6 * tier, 10), R = (0.62 + 0.1 * tier) * H;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t * 0.45, b = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 - i * 0.6));
      put(R * Math.cos(a), 0.05, R * Math.sin(a), c0, b * (0.6 + 0.4 * P), 0.11 * H * lift);
    }
    if (tier >= 3) {
      const m = N(24 + 6 * tier, 14), R2 = R * 1.28;
      for (let i = 0; i < m; i++) if (i % 4) { const a = (i / m) * TAU - t * 0.3; put(R2 * Math.cos(a), 0.04, R2 * Math.sin(a), c1, 0.6, 0.09 * H * lift); }
    }
  }
  // 60+: strands winding up around the body (two; three from 90)
  if (tier >= 2) {
    const strands = tier >= 4 ? 3 : 2, m = N(10 + 3 * tier, 6);
    for (let k = 0; k < strands; k++) for (let j = 0; j < m; j++) {
      const u = ((j / m) + t * 0.32) % 1, a = u * TAU * 1.5 + t * 1.5 + (k * TAU) / strands, r = (0.52 - 0.18 * u) * H;
      put(r * Math.cos(a), u * (1.8 + 0.4 * P) * H, r * Math.sin(a), mix(c0, c1, u, TMP), Math.sin(u * Math.PI) * 0.9, 0.11 * H * lift);
    }
  }
  // 75+: a wave of power rolls out from the feet (two from 90)
  if (tier >= 3) {
    for (let w = 0; w < (tier >= 4 ? 2 : 1); w++) {
      const k = (t / 1.8 + w * 0.5) % 1, R = (0.3 + 1.7 * k) * H, n = N(26, 14), b = (1 - k) * (1 - k) * 0.9;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; put(R * Math.cos(a), 0.08 + 0.1 * k, R * Math.sin(a), c1, b, 0.12 * H * lift); }
    }
  }
  // 90+: three bright orbs on tilted orbits around the chest, each with a tail
  if (tier >= 4) {
    const tail = N(7, 4);
    for (let o = 0; o < 3; o++) for (let k = 0; k < tail; k++) {
      const a = t * 1.8 + (o * TAU) / 3 - k * 0.13, r = 0.78 * H, tilt = (o - 1) * 0.5;
      put(r * Math.cos(a), 1.1 * H + Math.sin(a) * tilt * H * 0.7, r * Math.sin(a), k ? c0 : WHITE, k ? (1 - k / tail) * 0.7 : 1, (k ? 0.09 : 0.2) * H);
    }
  }
  // 100: a pillar of light, a crown turning over the head, and sparks thrown off the body
  if (tier >= 5) {
    const cn = N(16, 8);
    for (let i = 0; i < cn; i++) { const a = (i / cn) * TAU + t * 0.8; put(0.3 * H * Math.cos(a), 2.05 * H + 0.05 * Math.sin(t * 4 + i), 0.3 * H * Math.sin(a), i % 2 ? c1 : WHITE, 0.9, 0.07 * H); }
    for (let i = 0; i < N(18, 8); i++) { const ph = (fr(i, 5) + t * 0.6) % 1, a = fr(i, 6) * TAU, r = 0.18 * H * fr(i, 7); put(r * Math.cos(a), ph * 4.2 * H, r * Math.sin(a), mix(WHITE, c0, ph, TMP), (1 - ph) * 0.5, 0.11 * H); }
    const burst = Math.floor(t * 1.4), k = (t * 1.4) % 1;
    for (let i = 0; i < N(10, 5); i++) {
      const a = fr(burst * 31 + i, 8) * TAU, e = fr(burst * 17 + i, 9) * 1.2 - 0.2, d = k * 1.3 * H;
      put(Math.cos(a) * Math.cos(e) * d, 1.1 * H + Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d, c1, (1 - k) * 0.9, 0.06 * H);
    }
  }
  if (row.layers > 0 && tier >= 1) drawMark(S, K, c0, c1, row, put, px, py, pz, t, N, H, tier);
  if (row.layers > 1) drawExtras(S, row, put, px, py, pz, t, N, H);
}

// The mark of each kind of power (45+), growing with the level
function drawMark(S, K, c0, c1, row, put, px, py, pz, t, N, H, tier) {
  const smoke = (x, y, z, c, a, s) => S.put(px + x, py + y, pz + z, c, a, s);
  switch (K.mark) {
    case 'tongues': { // flames licking up around the feet
      const n = N(5 + 2 * tier, 4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + Math.sin(t * 0.7 + i) * 0.2, r = 0.42 * H, tall = 0.5 + 0.5 * Math.sin(t * 9 + i * 2.7);
        for (let k = 0; k < 4; k++) put(r * Math.cos(a), (0.06 + k * 0.11 * (1 + 0.5 * tall) * (1 + 0.2 * tier)) * H, r * Math.sin(a), mix(c1, c0, k / 3, TMP), 0.85 - k * 0.18, (0.12 - k * 0.022) * H);
      }
      break;
    }
    case 'smoke': { // shadow clinging low around the body, with a few violet glints in it
      for (let i = 0; i < N(6 + 3 * tier, 4); i++) { const a = fr(i, 1) * TAU + t * 0.25 * (i & 1 ? 1 : -1), r = (0.35 + 0.3 * fr(i, 2)) * H; smoke(r * Math.cos(a), (0.1 + 0.6 * fr(i, 3) + 0.08 * Math.sin(t + i)) * H, r * Math.sin(a), SMOKE_DARK, 0.32, (0.45 + 0.2 * fr(i, 4)) * H); }
      for (let i = 0; i < N(4 + tier, 2); i++) { const a = fr(i, 5) * TAU + t * 0.6, r = 0.5 * H; put(r * Math.cos(a), (0.3 + 1.2 * fr(i, 6)) * H, r * Math.sin(a), c0, 0.4 + 0.5 * Math.max(0, Math.sin(t * 5 + i * 3)), 0.06 * H); }
      break;
    }
    case 'rings': { // ki: rings of white force breathing out from the chest
      for (let w = 0; w < (tier >= 3 ? 2 : 1); w++) {
        const k = (t / 1.2 + w * 0.5) % 1, R = (0.25 + 0.75 * k) * H, n = N(18, 12);
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; put(R * Math.cos(a), 1.0 * H, R * Math.sin(a), c0, (1 - k) * 0.95, 0.11 * H); }
      }
      break;
    }
    case 'notes': { // a bard's song: little notes floating up and away
      for (let i = 0; i < N(3 + tier, 2); i++) {
        const ph = (fr(i, 1) + t * 0.22) % 1, a = fr(i, 2) * TAU + ph * 1.5, r = (0.4 + 0.5 * ph) * H, x = r * Math.cos(a), z = r * Math.sin(a), y = (0.7 + 1.4 * ph) * H, c = i & 1 ? c0 : c1, b = Math.sin(ph * Math.PI);
        put(x, y, z, c, b, 0.14 * H);
        for (let k = 1; k <= 3; k++) put(x + 0.04 * H, y + k * 0.06 * H, z, c, b * 0.85, 0.06 * H);
      }
      break;
    }
    case 'leaves': { // the wild: leaves fluttering round in a wide circle
      for (let i = 0; i < N(6 + 2 * tier, 4); i++) {
        const a = fr(i, 1) * TAU + t * (0.5 + 0.3 * fr(i, 2)), r = (0.7 + 0.25 * Math.sin(t + i)) * H, y = (0.2 + 1.5 * fr(i, 3) + 0.15 * Math.sin(t * 2.3 + i)) * H;
        put(r * Math.cos(a), y, r * Math.sin(a), i & 1 ? c0 : c1, 0.75 + 0.25 * Math.sin(t * 6 + i * 2), 0.12 * H);
      }
      break;
    }
    case 'runes': { // arcane: a ring of glyphs turning at the waist, each one lit in turn
      const n = N(6 + tier, 5), R = 0.68 * H;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t * 0.6, x = R * Math.cos(a), z = R * Math.sin(a), y = 0.95 * H, b = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.5 - i * 1.1));
        const tx = -Math.sin(a) * 0.05 * H, tz = Math.cos(a) * 0.05 * H; // along the ring
        put(x, y + 0.08 * H, z, c1, b, 0.1 * H); put(x - tx * 1.4, y - 0.05 * H, z - tz * 1.4, c0, b, 0.1 * H); put(x + tx * 1.4, y - 0.05 * H, z + tz * 1.4, c0, b, 0.1 * H);
      }
      break;
    }
    case 'rays': { // holy light: shafts of light standing round, and golden dust coming down
      const n = N(4 + tier, 3);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t * 0.15, r = 0.55 * H, b = 0.45 + 0.25 * Math.sin(t * 2 + i * 1.7);
        for (let k = 0; k < 8; k++) put(r * Math.cos(a), k * 0.3 * H, r * Math.sin(a), c1, b * (1 - k / 9), 0.17 * H);
      }
      for (let i = 0; i < N(6 + tier, 3); i++) { const ph = 1 - ((fr(i, 3) + t * 0.15) % 1), a = fr(i, 4) * TAU, r = 0.5 * H * fr(i, 5); put(r * Math.cos(a), ph * 2.4 * H, r * Math.sin(a), c0, Math.sin(ph * Math.PI) * 0.8, 0.05 * H); }
      break;
    }
    case 'orbs': { // spirits: soft orbs bobbing round
      for (let i = 0; i < N(3 + tier, 2); i++) { const a = fr(i, 1) * TAU + t * 0.4, r = 0.62 * H; put(r * Math.cos(a), (0.7 + 0.5 * fr(i, 2) + 0.18 * Math.sin(t * 1.5 + i)) * H, r * Math.sin(a), i & 1 ? c0 : c1, 0.55, 0.16 * H); }
      break;
    }
    case 'wisps': { // the grave: cold mist at the feet, and wisps winding down around the body
      for (let i = 0; i < N(5 + 2 * tier, 3); i++) { const a = fr(i, 1) * TAU + t * 0.2, r = (0.3 + 0.4 * fr(i, 2)) * H; smoke(r * Math.cos(a), 0.12 * H, r * Math.sin(a), SMOKE_DARK, 0.3, 0.5 * H); }
      for (let w = 0; w < N(2 + tier, 2); w++) for (let k = 0; k < 5; k++) {
        const u = 1 - ((fr(w, 3) + t * 0.25 + k * 0.02) % 1), a = u * TAU * 2 + w * 2.1, r = 0.5 * H;
        put(r * Math.cos(a), u * 1.9 * H, r * Math.sin(a), k ? c0 : c1, (1 - k / 5) * Math.sin(u * Math.PI), 0.08 * H);
      }
      break;
    }
    case 'embers': { // embers thrown up from the ground (and for hellfire, smoke under them)
      for (let i = 0; i < N(8 + 3 * tier, 5); i++) {
        const ph = (fr(i, 1) + t * (0.5 + 0.3 * fr(i, 2))) % 1, a = fr(i, 3) * TAU + ph, r = (0.2 + 0.6 * fr(i, 4)) * H * (1 + ph * 0.5);
        put(r * Math.cos(a), ph * (1.6 + 0.3 * tier) * H, r * Math.sin(a), mix(c1, c0, ph, TMP), (1 - ph) * (0.6 + 0.4 * Math.sin(t * 20 + i)), 0.05 * H);
      }
      if (row.kind === 'infernal') for (let i = 0; i < N(4 + tier, 3); i++) { const a = fr(i, 5) * TAU + t * 0.3, r = 0.45 * H; smoke(r * Math.cos(a), (0.15 + 0.15 * fr(i, 6)) * H, r * Math.sin(a), SMOKE_RED, 0.35, 0.45 * H); }
      break;
    }
    case 'snow': { // frost: flakes falling slowly, and rime on the ground
      for (let i = 0; i < N(8 + 2 * tier, 4); i++) { const ph = 1 - ((fr(i, 1) + t * 0.12) % 1), a = fr(i, 2) * TAU + Math.sin(t + i) * 0.4, r = (0.3 + 0.6 * fr(i, 3)) * H; put(r * Math.cos(a), ph * 2.4 * H, r * Math.sin(a), c1, Math.sin(ph * Math.PI) * 0.9, 0.06 * H); }
      for (let i = 0; i < N(10 + 2 * tier, 6); i++) { const a = fr(i, 4) * TAU, r = (0.3 + 0.6 * fr(i, 5)) * H; put(r * Math.cos(a), 0.03, r * Math.sin(a), c0, 0.4 + 0.3 * Math.sin(t * 2 + i), 0.07 * H); }
      break;
    }
    case 'crackle': { // lightning or sparks: short jagged arcs that jump about the body
      const step = Math.floor(t * 8);
      for (let j = 0; j < N(2 + tier, 2); j++) {
        const s = step * 7 + j * 13, a = fr(s, 1) * TAU, r = 0.45 * H;
        let x = r * Math.cos(a), y = (0.3 + 1.3 * fr(s, 2)) * H, z = r * Math.sin(a);
        for (let k = 0; k < 6; k++) { put(x, y, z, k & 1 ? c1 : WHITE, 0.95, 0.055 * H); x += (fr(s, k + 3) - 0.5) * 0.18 * H; y += (fr(s, k + 9) - 0.3) * 0.16 * H; z += (fr(s, k + 15) - 0.5) * 0.18 * H; }
      }
      break;
    }
  }
}

// The other kinds of aura (data in the row from select): karma at its ends, mastered classes, a World Item
function drawExtras(S, row, put, px, py, pz, t, N, H) {
  const smoke = (x, y, z, c, a, s) => S.put(px + x, py + y, pz + z, c, a, s);
  const yaw = row.model.rotation?.y || 0, fx = Math.sin(yaw), fz = Math.cos(yaw), sx = fz, sz = -fx; // facing, and to the side
  const head = 1.95 * H, haloed = row.karma === 'saint' || row.karma === 'good';
  if (haloed) {
    // a golden halo over the head and light drifting up
    const n = N(row.karma === 'saint' ? 22 : 14, 10), R = 0.24 * H;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.4; put(R * Math.cos(a), head + 0.14 * H, R * Math.sin(a), GOLD, 0.75 + 0.25 * Math.sin(t * 2 + i), 0.09 * H); }
    put(0, head + 0.14 * H, 0, GOLD, 0.25, 0.7 * H);
    for (let i = 0; i < N(6, 3); i++) { const ph = (fr(i, 21) + t * 0.22) % 1, a = fr(i, 22) * TAU, r = (0.25 + 0.3 * fr(i, 23)) * H; put(r * Math.cos(a), ph * 2.2 * H, r * Math.sin(a), GOLD, Math.sin(ph * Math.PI) * 0.7, 0.07 * H); }
    if (row.karma === 'saint') {
      // wings of light folded behind the back, breathing slowly; white feathers falling from them
      const beat = 0.85 + 0.15 * Math.sin(t * 1.6), m = N(14, 8);
      for (const side of [-1, 1]) for (let i = 0; i < m; i++) {
        const u = i / (m - 1), span = (0.15 + 0.95 * u) * H * beat, lift = (1.35 + 0.55 * Math.sin(u * 2.6) - 0.15 * u) * H;
        for (let k = 0; k < 3; k++) {
          const down = k * (0.16 + 0.22 * u) * H, back = (0.22 + 0.25 * u) * H;
          put(side * sx * span - fx * back, lift - down, side * sz * span - fz * back, k ? GOLD : WHITE, (0.85 - k * 0.2) * (1 - 0.35 * u), (0.1 - 0.02 * k) * H);
        }
      }
      for (let i = 0; i < N(8, 4); i++) {
        const ph = 1 - ((fr(i, 11) + t * 0.1) % 1), a = fr(i, 12) * TAU + Math.sin(t * 1.3 + i), r = (0.3 + 0.7 * fr(i, 13)) * H;
        put(r * Math.cos(a) - fx * 0.3 * H, ph * 2.4 * H, r * Math.sin(a) - fz * 0.3 * H, WHITE, Math.sin(ph * Math.PI) * 0.9, 0.1 * H);
      }
    }
  } else if (row.karma === 'evil' || row.karma === 'fiend') {
    // a dark pool spreading at the feet, with dark wisps crawling up out of it
    const fiend = row.karma === 'fiend', n = N(fiend ? 10 : 6, 4);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.15, r = (fiend ? 0.55 : 0.42) * H; smoke(r * Math.cos(a), 0.05 * H, r * Math.sin(a), SMOKE_RED, fiend ? 0.75 : 0.6, (fiend ? 0.8 : 0.6) * H); }
    smoke(0, 0.05 * H, 0, SMOKE_DARK, fiend ? 0.8 : 0.6, (fiend ? 1.1 : 0.8) * H);
    for (let i = 0; i < N(fiend ? 8 : 5, 3); i++) {
      const ph = (fr(i, 24) + t * 0.25) % 1, a = fr(i, 25) * TAU + ph, r = (0.5 - 0.2 * ph) * H;
      smoke(r * Math.cos(a), ph * 1.3 * H, r * Math.sin(a), SMOKE_DARK, (1 - ph) * 0.55, (0.22 + 0.2 * ph) * H);
    }
    if (fiend) {
      // black smoke pouring off the shoulders into two horns, crimson cinders, and eyes that glow red
      for (const side of [-1, 1]) for (let i = 0; i < N(6, 3); i++) {
        const ph = (fr(i + side * 7, 14) + t * 0.3) % 1, w = (0.22 + 0.12 * ph) * H;
        smoke(side * sx * w + Math.sin(t + i) * 0.04 * H, (1.75 + 0.8 * ph) * H, side * sz * w, SMOKE_DARK, (1 - ph) * 0.7, (0.3 - 0.15 * ph) * H);
      }
      for (let i = 0; i < N(8, 4); i++) { const ph = 1 - ((fr(i, 16) + t * 0.3) % 1), a = fr(i, 17) * TAU + t, r = 0.55 * H; put(r * Math.cos(a), ph * 1.9 * H, r * Math.sin(a), CRIMSON, Math.sin(ph * Math.PI) * 0.85, 0.07 * H); }
      const eye = 0.055 * H, glare = 0.75 + 0.25 * Math.sin(t * 3);
      for (const side of [-1, 1]) put(fx * 0.17 * H + side * sx * eye, 1.68 * H, fz * 0.17 * H + side * sz * eye, CRIMSON, glare, 0.07 * H);
    }
  }
  // a star for every class taken to its last level, circling above the head in that class's colour;
  // three or more and a ring of light joins them
  const ns = Math.min(8, row.stars.length), ys = head + (haloed ? 0.34 : 0.2) * H, RS = 0.45 * H;
  for (let i = 0; i < ns; i++) {
    const a = (i / ns) * TAU + t * 0.7, x = RS * Math.cos(a), z = RS * Math.sin(a), y = ys + 0.04 * H * Math.sin(t * 2 + i);
    const c = rgb(AURA_KINDS[kindOfClass(row.stars[i])]?.col[0] ?? 0xffffff), tw = 0.75 + 0.25 * Math.sin(t * 5 + i * 2), d = 0.075 * H;
    put(x, y, z, WHITE, tw, 0.14 * H);
    put(x + d, y, z, c, tw * 0.9, 0.07 * H); put(x - d, y, z, c, tw * 0.9, 0.07 * H); put(x, y + d, z, c, tw * 0.9, 0.07 * H); put(x, y - d, z, c, tw * 0.9, 0.07 * H);
  }
  if (ns >= 3) for (let i = 0, n = N(18, 10); i < n; i++) { const a = (i / n) * TAU + t * 0.7; put(RS * Math.cos(a), ys, RS * Math.sin(a), WHITE, 0.35, 0.05 * H); }
  // a World Item carried: two rings of every colour turning at the waist, one tilted
  if (row.world) {
    const n = N(26, 16), R = 0.62 * H;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU - t * 0.9;
      HUE.setHSL(((i / n) + t * 0.2) % 1, 0.95, 0.62); HUE_RGB[0] = HUE.r; HUE_RGB[1] = HUE.g; HUE_RGB[2] = HUE.b;
      put(R * Math.cos(a), 0.9 * H, R * Math.sin(a), HUE_RGB, 1, 0.11 * H);
      const b = a * -1 + t * 1.4, tilt = 0.35 * H * Math.sin(b);
      put(0.8 * R * Math.cos(b), 1.1 * H + tilt, 0.8 * R * Math.sin(b), HUE_RGB, 0.8, 0.08 * H);
    }
  }
}

// ---- Flame auras (Style: Flame, the default) ---------------------------------------------------------------------
// Power burning off the body like a flame: tongues of soft light that cling to the figure's outline and lick
// upward, each one hot at its root and fading at its tip. Low and faint at 30, climbing the body as the level rises,
// past the head from 75, towering at 100. A few dozen faint particles that overlap into a glow, so it stays subtle.
// Dark kinds (and evil karma) burn with black smoke in the flame. This game's own drawing.
const FLAME_DARK = new Set(['shadow', 'death', 'infernal']);
// how far the body's outline stands from its middle at a fraction f of its height (legs, chest, head), in metres
const bodyR = (f) => 0.15 + 0.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, (f - 0.3) / 0.6)));
const FL_MAIN = [0, 0, 0], FL_TIP = [0, 0, 0], FL_CORE = [0, 0, 0], FL_HUE = [0, 0, 0];
const set3 = (o, c) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; return o; };
const flameCol = (core, main, tip, ph, out) => (ph < 0.45 ? mix(core, main, ph / 0.45, out) : mix(main, tip, (ph - 0.45) / 0.55, out));
export function flameShape(lvl) { // how high it starts and how long its tongues are, in body heights (tests read it)
  const P = Math.min(1, Math.max(0, (lvl - 30) / 70)), tier = auraTier(lvl);
  return { reach: Math.min(0.95, 0.45 + 0.1 * tier + 0.2 * P), len: 0.28 + 0.35 * P + 0.05 * tier, tall: tier >= 3, embers: tier >= 4 };
}

function drawFlame(G, S, row, px, py, pz, t, q) {
  const { power: P, tier, H } = row, K = AURA_KINDS[row.kind] || AURA_KINDS.flame;
  const N = (x, min = 1) => Math.max(min, Math.round(x * q));
  const put = (x, y, z, c, a, s) => G.put(px + x, py + y, pz + z, c, a, s);
  const smoke = (x, y, z, c, a, s) => S.put(px + x, py + y, pz + z, c, a, s);
  const ex = row.layers > 1, karma = ex ? row.karma : null, BH = 1.8 * H;
  // a hot root, the kind's colour, and tips in its second colour (the fire kinds burn yellow, orange, then red);
  // karma at its ends recolours the flame
  const main = set3(FL_MAIN, rgb(K.fire ? K.fire[1] : K.col[0])), tip = set3(FL_TIP, rgb(K.fire ? K.fire[2] : K.col[1]));
  const core = K.fire ? mix(rgb(K.fire[0]), WHITE, 0.1 * P, FL_CORE) : mix(main, WHITE, 0.15 + 0.2 * P, FL_CORE);
  if (karma === 'saint') { mix(main, GOLD, 0.6, main); set3(tip, WHITE); mix(core, WHITE, 0.4, core); } else if (karma === 'good') set3(tip, GOLD);
  else if (karma === 'fiend') { set3(main, CRIMSON); set3(tip, SMOKE_RED); set3(core, rgb(0xff6040)); }
  const A = 0.13 + 0.07 * P + 0.01 * tier, fk = K.flick ? 1 : 0.5, spd0 = 0.4 + 0.3 * Math.abs(K.rise);
  const shape = flameShape(row.lvl), len0 = shape.len * H, reach = shape.reach;
  const world = ex && row.world;
  const hue = (i, n) => { HUE.setHSL(((i / n) + t * 0.08) % 1, 0.9, 0.65); FL_HUE[0] = HUE.r; FL_HUE[1] = HUE.g; FL_HUE[2] = HUE.b; return FL_HUE; };
  // the sheath: tongues rooted along the body up to `reach`, each a run of particles rising, swaying and thinning
  const nT = N(9 + 3 * tier + 6 * P, 7), m = N(11, 8);
  for (let i = 0; i < nT; i++) {
    const a0 = ((i + 0.6 * fr(i, 1)) / nT) * TAU, root = (0.02 + (reach - 0.02) * fr(i, 3)) * BH;
    const len = len0 * (0.6 + 0.8 * fr(i, 4)), spd = spd0 * (0.8 + 0.4 * fr(i, 5)), tp = world ? hue(i, nT) : tip;
    for (let j = 0; j < m; j++) {
      const ph = (fr(i, 2) + t * spd + j / m) % 1, y = root + ph * len, f = y / BH;
      let r = (bodyR(f) + 0.05 + 0.03 * ph) * H;
      if (f > 1) r *= Math.max(0.35, 1 - (f - 1) * 1.6); // above the head the tongues draw in to points
      const a = a0 + 0.22 * Math.sin(t * 2.1 + i * 1.7 + ph * 3.2);
      const env = Math.min(1, ph * 8) * (1 - ph) ** 1.4, fl = 1 - fk * 0.3 * (0.5 + 0.5 * Math.sin(t * 12 + i * 5.3 + j * 1.9));
      put(r * Math.cos(a), y, r * Math.sin(a), flameCol(core, main, tp, ph, TMP), A * env * fl, (0.17 + 0.05 * P) * H * (1 - 0.55 * ph));
    }
  }
  // 60+: a faint wider glow round the flame, rising slowly
  if (tier >= 2) for (let i = 0, n = N(4 + 2 * tier, 3); i < n; i++) {
    const ph = (fr(i, 6) + t * spd0 * 0.45) % 1, a = fr(i, 7) * TAU + t * 0.1, y = (0.1 + ph * (1.6 + 0.2 * tier)) * H;
    const r = (bodyR(y / BH) + 0.14) * H;
    put(r * Math.cos(a), y, r * Math.sin(a), main, (0.03 + 0.03 * P) * Math.sin(ph * Math.PI), 0.5 * H);
  }
  // 75+: tall tongues off the shoulders and head, rising past it (higher at 90 and 100)
  if (shape.tall) {
    const n = N(2 + 2 * (tier - 2), 2), mm = N(14, 10), tall = (0.35 + 0.2 * (tier - 3)) * H * (0.8 + 0.4 * P);
    for (let i = 0; i < n; i++) {
      const a0 = ((i + 0.5 * fr(i, 8)) / n) * TAU + 0.3, spd = spd0 * 0.8 * (0.8 + 0.4 * fr(i, 9)), tp = world ? hue(i + 3, n) : tip;
      for (let j = 0; j < mm; j++) {
        const ph = (fr(i, 10) + t * spd + j / mm) % 1, y = (1.35 + 0.35 * fr(i, 11)) * H + ph * tall, r = (0.2 - 0.07 * ph) * H;
        const a = a0 + 0.4 * Math.sin(t * 1.7 + i * 2.3 + ph * 4);
        const env = Math.min(1, ph * 8) * (1 - ph) ** 2.2, fl = 1 - fk * 0.3 * (0.5 + 0.5 * Math.sin(t * 11 + i * 3.7 + j * 2.3));
        put(r * Math.cos(a), y, r * Math.sin(a), flameCol(core, main, tp, ph, TMP), A * 0.8 * env * fl, 0.15 * H * (1 - 0.35 * ph));
      }
    }
  }
  // 90+: a few embers lifting off the tips, and a glow on the ground
  if (shape.embers) {
    for (let i = 0, n = N(3 + 2 * (tier - 4), 2); i < n; i++) {
      const ph = (fr(i, 12) + t * 0.45 * (0.7 + 0.6 * fr(i, 13))) % 1, a = fr(i, 14) * TAU + ph * 1.5, r = (0.25 + 0.3 * fr(i, 15) + 0.15 * ph) * H;
      put(r * Math.cos(a), (1 + 1.2 * ph) * H, r * Math.sin(a), core, (1 - ph) ** 2 * 0.7 * (0.6 + 0.4 * Math.sin(t * 9 + i * 4)), 0.022 * H);
    }
    put(0, 0.08 * H, 0, main, 0.05 + 0.03 * (tier - 4), 1.2 * H);
  }
  // black smoke in the flame: the shadow, death and hellfire kinds (their mark), and evil karma
  const dark = (row.layers > 0 && FLAME_DARK.has(row.kind)) || karma === 'evil' || karma === 'fiend';
  if (dark) {
    const fiend = karma === 'fiend', n = N((fiend ? 10 : 6) + 3 * tier, 4), sc = row.kind === 'infernal' || fiend ? SMOKE_RED : SMOKE_DARK;
    for (let i = 0; i < n; i++) {
      const ph = (fr(i, 16) + t * spd0 * 0.6) % 1, a = fr(i, 17) * TAU + 0.3 * Math.sin(t + i), y = (0.05 + reach * 1.8 * fr(i, 18)) * H + ph * len0 * 1.6;
      const r = (bodyR(y / BH) + 0.08) * H;
      smoke(r * Math.cos(a), y, r * Math.sin(a), sc, (0.16 + 0.1 * P) * (fiend ? 1.5 : 1) * Math.min(1, ph * 6) * (1 - ph), (0.22 + 0.25 * ph) * H);
    }
  }
  if (!ex) return;
  const yaw = row.model.rotation?.y || 0, fx = Math.sin(yaw), fz = Math.cos(yaw), sx = fz, sz = -fx;
  const haloed = karma === 'saint' || karma === 'good';
  if (haloed) { // a thin golden ring over the head
    const n = N(karma === 'saint' ? 18 : 12, 8), R = 0.22 * H;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.3; put(R * Math.cos(a), 1.98 * H, R * Math.sin(a), GOLD, (karma === 'saint' ? 0.55 : 0.4) * (0.85 + 0.15 * Math.sin(t * 1.5 + i)), 0.07 * H); }
  }
  if (karma === 'fiend') { // eyes that glow red out of the smoke
    const eye = 0.055 * H, glare = 0.6 + 0.2 * Math.sin(t * 2);
    for (const side of [-1, 1]) put(fx * 0.17 * H + side * sx * eye, 1.68 * H, fz * 0.17 * H + side * sz * eye, CRIMSON, glare, 0.06 * H);
  }
  // a small star for every class at its last level, turning slowly over the head in that class's colour
  const ns = Math.min(8, row.stars.length), ys = (haloed ? 2.2 : 2.08) * H, RS = 0.38 * H;
  for (let i = 0; i < ns; i++) {
    const a = (i / ns) * TAU + t * 0.35, x = RS * Math.cos(a), z = RS * Math.sin(a), y = ys + 0.03 * H * Math.sin(t * 1.5 + i);
    const c = rgb(AURA_KINDS[kindOfClass(row.stars[i])]?.col[0] ?? 0xffffff), tw = 0.5 + 0.15 * Math.sin(t * 3 + i * 2), d = 0.06 * H;
    put(x, y, z, WHITE, tw, 0.09 * H);
    put(x + d, y, z, c, tw * 0.8, 0.045 * H); put(x - d, y, z, c, tw * 0.8, 0.045 * H); put(x, y + d, z, c, tw * 0.8, 0.045 * H); put(x, y - d, z, c, tw * 0.8, 0.045 * H);
  }
}

// Particle batches, depth-tested. Only rebuild the shortlist five times a second.
export class Auras {
  init(scene) {
    this.glow = new Batch(GLOW_MAX, true);
    this.smoke = new Batch(SMOKE_MAX, false);
    this.points = this.glow.points;
    scene.add(this.points); scene.add(this.smoke.points);
  }
  select(g, s, battle) {
    const rows = [], S = g.S, eye = g.r.camera.position;
    const layers = s.auraLayers === 'Level only' ? 0 : s.auraLayers === 'Level and class' ? 1 : 2;
    const add = (model, c, mid, level, enemy, target, npc) => {
      if (!model?.visible || !model.parent || (s.auraFilter === 'Enemies' && !enemy) || (s.auraFilter === 'Target' && !target)) return;
      const d = model.position.distanceToSquared(eye);
      if (d > s.auraRange ** 2 || levelOf({mid,npcRec:npc}).hidden) return;
      const lvl = visibleLevel(level, c, S.player, S.t);
      if (!(lvl >= 30)) return;
      const m = MONSTERS[mid], H = Math.min(3, Math.max(0.6, (model.userData?.height || 1.8) / 1.8));
      rows.push({ model, d, lvl, power: Math.min(1, (lvl - 30) / 70), tier: auraTier(lvl), kind: auraKind(c, m), H, layers,
        tint: new T.Color(color(c, m)), karma: karmaAura(c?.karma ?? 0), stars: masteredClasses(c), world: holdsWorldItem(c) });
    };
    if (battle) {
      for (const u of g.battle?.units || []) if (u.alive)
        add(g.battleView.models.get(u.uid),u.ref || u.npcRec || u,u.mid,u.lvl,u.side==='enemy',g.battleView.inspect===u,u.npcRec);
    } else {
      add(g.player.model,S.player,null,totalLevel(S.player),false,false);
      for (const e of g.entities.list) {
        const n = S.npcs[e.npcId || e.compId], c = S.companions[e.compId || e.npcId] || n?.traveler || n;
        const pack = e.packId && g.entities.packs.find(p=>p.id===e.packId);
        const lvl = c?.classes ? totalLevel(c) : c?.lvl || pack?.members[e.idx]?.[1] || MONSTERS[e.mid]?.lvl;
        add(e.model,c,e.mid,lvl,pack ? pack.hostile !== false : !!n?.hostile,g.auraTarget===e,n);
      }
    }
    return rows.sort((a,b)=>a.d-b.d).slice(0,Math.min(12,s.auraLimit || 4));
  }
  hide() { if (this.points) { this.points.visible = false; this.smoke.points.visible = false; } }
  update(g, dt) {
    const battle = g.mode === 'battle', s = g.settings;
    if (!g.S || !s.auraQuality || s.auraQuality === 'Off' || (battle ? s.auraBattle==='Off' : g.mode!=='explore')) {
      this.hide();
      this.rows=null;
      return;
    }
    this.delay = (this.delay || 0)-dt;
    if (!this.rows || this.delay<=0 || this.battle!==battle) {
      this.rows=this.select(g,s,battle);
      this.delay=.2;
      this.battle=battle;
    }
    if (!this.rows.length) { this.hide(); return; }
    if (!this.points) this.init(g.r.scene);
    for (const p of [this.points, this.smoke.points]) if (p.parent !== g.r.scene) g.r.scene.add(p);
    // point sizes are in world units: scale them by how tall the picture is
    const cam = g.r.camera, hpx = g.r.gl?.domElement?.height || 800, k = hpx / (2 * Math.tan(((cam.fov || 62) * Math.PI) / 360));
    this.glow.uni.uScale.value = this.smoke.uni.uScale.value = k;
    this.glow.uni.uMax.value = Math.max(24, hpx * 0.06); this.smoke.uni.uMax.value = Math.max(48, hpx * 0.14);
    const G = this.glow, Sm = this.smoke;
    G.count = Sm.count = 0;
    const t = s.auraMotion !== 'Still' ? performance.now() / 1000 : 0;
    if (s.auraStyle === 'Classic') this.classic(s, t / 1.8);
    else {
      const q = ({ Minimal: 0.55, Standard: 0.8, High: 1 }[s.auraQuality] || 0.55) * ({ Sparse: 0.6, Normal: 1, Dense: 1.5 }[s.auraDensity] || 1);
      const draw = s.auraStyle === 'Dynamic' ? drawAura : drawFlame;
      for (const row of this.rows) {
        if (!row.model.visible || !row.model.parent) continue;
        const p = row.model.position;
        draw(G, Sm, row, p.x, p.y, p.z, t, q);
      }
    }
    G.flush(); Sm.flush();
  }
  // The plain swirl of before (Style: Classic): one colour, the same shape at every level, only stronger
  classic(s, t) {
    const density=({Minimal:12,Standard:24,High:48}[s.auraQuality] || 12)*({Sparse:.5,Normal:1,Dense:2}[s.auraDensity] || 1);
    for (const {model,power,tint} of this.rows) {
      if (!model.visible || !model.parent) continue;
      const p=model.position, c=[tint.r,tint.g,tint.b];
      for(let i=0;i<density*(.4+.6*power);i++) {
        const h=(i*.618+t)%1, a=i*2.4+t*2, r=(.43+.25*power)*(1-.3*h);
        const b=(.45+.55*power)*(1-h*h);
        this.glow.put(p.x+r*Math.cos(a),p.y+.06+h*(1.7+power),p.z+r*Math.sin(a),c,b*0.8,0.1);
      }
    }
  }
}
