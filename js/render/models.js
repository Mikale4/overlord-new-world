import { jujutsu } from './jujutsu.js';
import {foresight} from './foresight.js';
import {hellsing} from './hellsing.js';
import {blueRose} from './blueRose.js';
import {cityModel} from './erantel.js';
import {isSwordMember,swords} from './swords.js';
import {household} from './pleiades.js';
import {brain} from './brain.js';
import {nabe} from './nabe.js';
import {king} from './kingForms.js';
import {entoma} from './entoma.js';
// Voxel character and monster models built from small voxel grids, with simple procedural animation.
import { newArmClassic } from './newarms.js';
import { GUN_ARMS, gunArmClassic } from './guns.js';
import { LONG_GUNS, isGun } from '../data/guns.js';
import * as THREE from '../../vendor/three/three.module.min.js';
import { RNG, hashStr } from '../core/math.js';
import { buildFolk, rigFolk, rigTrapTrick, FOLK_S, raceHair, BREW_COL, signatureMesh, heldMesh, clearFolkCache } from './folk.js';
import { SIGNATURE, SIG_OPTS } from './signature.js';
import { BODIES, bodyFor } from '../data/bodies.js';
import { BODY_OPTS, evolvedLook } from './evolve.js';
import { setLook } from './setgear.js';
import { LOOK, toLin } from './vox.js';
import { CAST } from '../tt/cast.js';
export { BREW_COL };
import { buildBeast, buildBeastRace, horseBlocks } from './beasts.js';
import { CALLED, buildCalled, animateCalled } from './called_models.js';
import { TEN_BEASTS } from './tenshadows.js';
import { umbrella as ttUmbrellaMesh } from './ttprops.js';
import { ttUpdate } from './ttacts.js';
import { buildHorror } from './horror.js';
import { hellgate, animateGate, disposeGate } from './hellgate.js';
import { rift } from './rift.js';
import { GREY_LOOKS, GREY_SCALE, GREY_COL } from './greyvox.js';

const S = 0.0625; // voxel size in metres
const geoCache = new Map();
const colCache = new Map();
function lin(hex) {
  let c = colCache.get(hex);
  if (!c) { const t = new THREE.Color(hex); c = [t.r, t.g, t.b]; colCache.set(hex, c); }
  return c;
}

class Grid {
  constructor() { this.m = new Map(); }
  k(x, y, z) { return ((x + 128) << 16) | ((y + 128) << 8) | (z + 128); }
  set(x, y, z, c) { if (c == null) this.m.delete(this.k(x, y, z)); else this.m.set(this.k(x, y, z), c); return this; }
  get(x, y, z) { return this.m.get(this.k(x, y, z)); }
  box(x0, y0, z0, x1, y1, z1, c) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
    return this;
  }
  paint(x0, y0, z0, x1, y1, z1, c) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) if (this.m.has(this.k(x, y, z))) this.set(x, y, z, c);
    return this;
  }
  geometry(ox = 0, oy = 0, oz = 0, s = S, relief = false) {
    const pos = [], nrm = [], col = [], idx = [];
    const F = [[1, 0, 0, [0, 1, 0], [0, 0, 1]], [-1, 0, 0, [0, 0, 1], [0, 1, 0]], [0, 1, 0, [0, 0, 1], [1, 0, 0]], [0, -1, 0, [1, 0, 0], [0, 0, 1]], [0, 0, 1, [1, 0, 0], [0, 1, 0]], [0, 0, -1, [0, 1, 0], [1, 0, 0]]];
    for (const [key, c] of this.m) {
      const x = ((key >> 16) & 255) - 128, y = ((key >> 8) & 255) - 128, z = (key & 255) - 128;
      const rgb = LOOK.vivid ? [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255] : lin(c);   // (vox.js LOOK)
      for (const [nx, ny, nz, u, v] of F) {
        if (this.m.has(this.k(x + nx, y + ny, z + nz))) continue;
        // Sample the four neighbours just above this face for corner shadows.
        let left, right, bottom, top, tone;
        if (relief) {
          const k = this.k(x + nx, y + ny, z + nz);
          const du = u[0]*65536 + u[1]*256 + u[2], dv = v[0]*65536 + v[1]*256 + v[2];
          left = this.m.has(k-du); right = this.m.has(k+du);
          bottom = this.m.has(k-dv); top = this.m.has(k+dv);
          tone = 1 + relief * (((Math.imul(key ^ (key >>> 7), 0x45d9f3b) >>> 24) / 1100) - 0.08); // (relief: how much of the grain and the corner shadows, true for all)
        }
        const bx = x + (nx > 0 ? 1 : 0), by = y + (ny > 0 ? 1 : 0), bz = z + (nz > 0 ? 1 : 0);
        const n0 = pos.length / 3;
        for (const [cu, cv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          pos.push((bx + u[0] * cu + v[0] * cv + ox) * s, (by + u[1] * cu + v[1] * cv + oy) * s, (bz + u[2] * cu + v[2] * cv + oz) * s);
          nrm.push(nx, ny, nz);
          let sh = ny > 0 ? 1.0 : ny < 0 ? 0.7 : 0.9;
          if (relief) sh *= tone * (1 - .19 * relief * (Number(cu ? right : left) + Number(cv ? top : bottom)));
          if (LOOK.vivid) col.push(toLin(rgb[0] * sh), toLin(rgb[1] * sh), toLin(rgb[2] * sh));
          else col.push(rgb[0] * sh, rgb[1] * sh, rgb[2] * sh);
        }
        idx.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
}
function cached(key, fn) {
  let g = geoCache.get(key);
  if (!g) { g = fn(); geoCache.set(key, g); }
  return g;
}
const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); };

// ---------------------------------------------------------------------------------------------
// Race looks. Humanoid parts are parameterised by these.
export const RACE_LOOK = {
  human: { skins: [0xe8b894, 0xd29a70, 0xa8714a, 0xf0c8a8, 0x8a5a3a], hairs: [0x2a1a10, 0x5a3a1a, 0x8a6a3a, 0xc8a050, 0x1a1a1a, 0x9a3a1a] },
  elf: { skins: [0xf2d6ba, 0xe8c8a8], hairs: [0xe8d8a0, 0xc0a060, 0x6a4a2a], ears: 'elf', slim: true },
  dark_elf: { skins: [0x8a5a3a, 0x6e4430, 0x5a3624], hairs: [0xe8e8f0, 0xb0b0c0], ears: 'elf', slim: true },
  dwarf: { skins: [0xd8a07a, 0xc08868], hairs: [0x8a3a1a, 0x5a3a1a, 0x2a1a10, 0xa0a0a0], beard: true, short: true },
  goblin: { skins: [0x6a8a3a, 0x7a9a4a, 0x5a7a30], hairs: [0x1a1a10], ears: 'goblin', scale: 0.7 },
  orc: { skins: [0x6f8250, 0x7a8a5a, 0x5e7046], hairs: [0x1a1a10, 0x2a2a1a], tusks: true, bulky: true, scale: 1.1 },
  lizardman: { skins: [0x4a7a4a, 0x3a6a5a, 0x5a7a3a], hairs: [0x2a4a2a], snout: true, tail: true, scale: 1.06, noHair: true, eyes: 0xe8c020 },
  vampire: { skins: [0xece4e0], hairs: [0xe8d8b0, 0x1a1a1a, 0x8a1a2a], eyes: 0xd0102a },
  dhampir: { skins: [0xf0e2da, 0xe4d0c4], hairs: [0xe8e6ea, 0x1a1a1a, 0x5a3a1a], eyes: 0xd0102a }, // (this game's own: Hellsing's race)
  skeleton: { skins: [0xdcd4c0], bones: true, noHair: true, eyes: 0xff4030 },
  zombie: { skins: [0x7a8a6a, 0x8a8a70], hairs: [0x3a3020], zombie: true, eyes: 0xc8c860 },
  demon: { skins: [0xa83a3a, 0x7a2a4a, 0x4a2a5a], hairs: [0x1a1010], horns: true, tail: true, eyes: 0xffd040 },
  angel: { skins: [0xf6e6d6], hairs: [0xf0e0a0, 0xffffff], wings: 0xf4f4ff, halo: true, eyes: 0x60a0ff },
  // this game's own (data/races.js fallen_angel): ashen skin, black wings, a halo cracked and dim
  fallen_angel: { skins: [0xe4dcd8, 0xc8c0bc], hairs: [0x1a1a1e, 0xe8e6ea, 0xc8ccd4], wings: 0x1e1c22, halo: 'cracked', eyes: 0xc8203a },
  insectoid: { skins: [0x3a5a7a, 0x5a6a3a, 0x7a3a3a], noHair: true, insect: true, eyes: 0x30ff90 },
  doppelganger: { skins: [0xc8c0b8], noHair: true, blank: true, eyes: 0x101010 },
  automaton: { skins: [0x9aa0a8, 0xb89a6a], noHair: true, construct: true, eyes: 0x40e0ff },
  // a brain eater (Neuronist Painkill, the Fifth Floor's torturer): a swollen soft head, a beard of feelers
  brain_eater: { skins: [0xb89ab8, 0xa888b0], noHair: true, tentacles: true, bulky: true, eyes: 0xf4f0e8, scale: 1.12 },
  // the races added later
  half_elf: { skins: [0xecc8a4, 0xdcae88, 0xc89a74], hairs: [0x5a3a1a, 0xc8a050, 0x2a1a10, 0xe8d8a0], ears: 'half', h: 1 },
  // a werewolf in a person's shape (Lupusregina Beta): wolf ears and a brush of a tail in the hair's colour, amber eyes
  werewolf: { skins: [0xe0b090, 0xc89470, 0xf0c8a8], hairs: [0x6a6a70, 0x3a3030, 0xc8b8a0, 0x8a5a3a, 0xe8e4dc, 0xc8442a], wolf: true, eyes: 0xe8a020 },
  // a dragon in a man's body (Sebas Tian): a few scales at the cheekbones, the neck and the backs of the hands, dragon's eyes
  dragonoid: { skins: [0xe8c0a0, 0xd8a888, 0xb88a68], hairs: [0xe8e6ea, 0x9c9ca6, 0x1a1a1a, 0x5a3a1a], scaled: 0x3a6a5a, eyes: 0xe8b020 },
  // a slime holding a person's shape (Solution Epsilon): a glossy gel body that drips
  slime: { skins: [0x8ac850, 0x60b8c8, 0xe8c850, 0xc878a8], hairs: [0xa8e070, 0x80d0e0, 0xf0d870, 0xe098c0, 0xe8d8a0], slime: true, eyes: 0x2a6ab0 },
  // a dullahan (Yuri Alpha): pale, with a high collar holding the head on
  dullahan: { skins: [0xece6e4, 0xe0d0c8, 0xc8bcb8], hairs: [0x1a1a1a, 0x2a1a10, 0xe8e6ea, 0x5a3a1a], collar: 0x1a1a1e, eyes: 0x8ab0d0 },
  ogre: { skins: [0xb8946a, 0x9a8a6a, 0x8a7a5a, 0xa87a5a], hairs: [0x1a1a10, 0x3a2a1a, 0x5a4a3a], tusks: true, brow: true, bulky: true, scale: 1.24, eyes: 0xc8a020 },
  // a minotaur: a bull's head and horns on a huge furred body, and a cow's tail
  minotaur: { skins: [0x5a3a2a, 0x2a2220, 0x8a6a4a, 0xd8d0c0], noHair: true, bull: true, ownHead: true, bulky: true, scale: 1.2, eyes: 0x3a1a10, horn: 0xe8e0c8 },
  // the mountain, hill and forest peoples (data/races.js). How each is drawn is this game's design from the books' few
  // words: a troll's long nose and mottled hide; a beastman's cat's head; a bafolk's goat's head and horns; a birdman's
  // raptor's head, wings and talons; a naga's serpent's body from the waist; a frost giant's blue skin and rime; a
  // quagoa's mole's snout and digging claws; a zern's chitin, compound eyes and wing cases
  troll: { skins: [0x6a7a5a, 0x7a8a6a, 0x5a6a5a, 0x8a8a70], hairs: [0x2a2a1a, 0x4a4a3a, 0x6a5a3a, 0x1a1a10], troll: true, brow: true, bulky: true, scale: 1.3, eyes: 0xe8c020 },
  beastman: { skins: [0xc8903a, 0xd8a050, 0xe8c080, 0x8a5a2a], noHair: true, ownHead: true, cat: true, mane: 0x6a3a1a, scale: 1.08, eyes: 0xe8c020, skinLabel: 'Fur' },
  bafolk: { skins: [0xe8e2d4, 0x9a948a, 0x7a5a3a, 0x2a2624], noHair: true, ownHead: true, goat: true, scale: 1.04, eyes: 0xd8a020, horn: 0x8a7a5a, skinLabel: 'Fur' },
  birdman: { skins: [0x6a4a2a, 0xe8e4dc, 0x2a2a30, 0x3a5a8a], noHair: true, ownHead: true, bird: true, beak: 0xe8b020, eyes: 0xe8c020, skinLabel: 'Feathers' },
  naga: { skins: [0xe0c8a8, 0xc8b08a, 0xa89068, 0xd8d0b0], hairs: [0x1a1a1a, 0x3a3a2a, 0xe8e6ea, 0x5a6a4a], serpent: true, coil: 0x4a6a3a, eyes: 0xe8c020 },
  frost_giant: { skins: [0xb8d0e0, 0xa0bcd4, 0xd8e4ec, 0x9ab0c8], hairs: [0xf0f4f8, 0xc8dcec, 0x9ab0c8, 0xe8e0c0], beard: true, giant: true, bulky: true, scale: 1.4, eyes: 0x60a0ff },
  quagoa: { skins: [0x5a4a3a, 0x3a3430, 0x7a6a5a, 0x4a4a52], noHair: true, ownHead: true, mole: true, stout: true, claw: 0xe8e0c8, eyes: 0x1a1a10, skinLabel: 'Fur' },
  zern: { skins: [0x6a5a2a, 0x3a4a2a, 0x6a2a1a, 0x2a3a4a], noHair: true, ownHead: true, zern: true, shell: 0x8a6a2a, eyes: 0xe04030, skinLabel: 'Shell' },
  // a frost dragon you play is drawn as a dragon, by render/beasts.js (dragonModel below), in the colours chosen
  frost_dragon: { skins: [0xb9d3e3, 0xe8eef2, 0x9cbcd4], noHair: true, beast: 'frost_dragon', belly: 0xeef4f7, eyes: 0xa8ecff },
  // a magical beast you play is drawn on four legs too (render/beasts.js magicalBeast), its own shape, not the Wise King's
  magical_beast: { skins: [0x9a7a52, 0x6a6a72, 0xe8e2d4, 0x4a3426, 0xc8843a], noHair: true, beast: 'magical_beast', mark: 0x5ad8ff, eyes: 0x8af0ff, skinLabel: 'Fur' },
  // a Death Knight: huge and rotting with red eye-lights (the books'); the veins of light are this game's
  death_knight: { skins: [0x6a6e5e, 0x5e5a52, 0x7a746a], noHair: true, zombie: true, bulky: true, scale: 1.3, eyes: 0xff2a1a },
  // a ghost: pale and half seen through, drifting on a wisp where the legs were (this game's design)
  ghost: { skins: [0xd8e4ec, 0xc8d8e4, 0xe8eef4], hairs: [0xe8ecf0, 0xa8b4c0, 0x3a3a44, 0x8a9aaa], ghost: true, eyes: 0x9ad8ff },
  // a succubus or incubus (Albedo's race): horns at the temples, black wings at the hips, gold eyes
  succubus: { skins: [0xf6e8e0, 0xecd4c8, 0xd8b8a8], hairs: [0x141418, 0x2a1a2a, 0xe8e0d0, 0x8a1a2a], hipWings: 0x16161c, eyes: 0xe8c020 },
};

// Clothing and armour palettes by armour kind.
const ARMOR = {
  cloth: { body: 0x6a5a48, trim: 0x4a3a28 }, robe: { body: 0x3a3a6a, trim: 0xc0a040 }, leather: { body: 0x6a4428, trim: 0x3a2818 },
  hide: { body: 0x7a6040, trim: 0x4a3a20 }, chain: { body: 0x8a8e94, trim: 0x5a5e64 }, plate: { body: 0xb8bcc4, trim: 0x6a6e78 },
  darkplate: { body: 0x24222a, trim: 0x8a1a1a }, gi: { body: 0xd8d0c0, trim: 0x2a2a2a }, priest: { body: 0xe0dcd0, trim: 0xc0a040 },
  fine: { body: 0x2a3a7a, trim: 0xc0a040 }, dress: { body: 0x7a5a6a, trim: 0xc0a040 },
};
const WEAPON_COL = { iron: 0x9aa0a8, steel: 0xc0c6cc, mithril: 0xa8e0f0, orichalcum: 0xe0b070, adamantite: 0x50607a, wood: 0x7a5530, dark: 0x2a2030, gold: 0xd4a82a, bone: 0xddd6c3, flame: 0xff8a2a, frost: 0x9ad8ff, storm: 0x7a8cff, blood: 0x9a1a24 };

export function randomLook(seed, race = 'human', o = {}) {
  const r = new RNG(typeof seed === 'string' ? hashStr(seed) : seed);
  const L = RACE_LOOK[race] || RACE_LOOK.human, sex = o.sex || (r.chance(0.5) ? 'f' : 'm'), skin = o.skin ?? r.pick(L.skins), hair = o.hair ?? (L.hairs ? r.pick(L.hairs) : 0x222222);
  // townsfolk wear their own people's hair (the first few of the race's styles), and now and then its other features
  const pool = raceHair(race, sex), pick = r.int(0, 3), v = new RNG(hashStr(String(seed) + ':v')), [vk, vals] = VARIETY[race] || [];
  return {
    race, sex, skin, hair,
    ...(vk && o[vk] == null && v.chance(0.35) ? { [vk]: v.pick(vals) } : {}),
    hairStyle: o.hairStyle ?? (race === 'human' ? pick : pool[Math.min(pick, pool.length - 1)] ?? pick), shirt: o.shirt ?? r.pick([0x7a5a3a, 0x5a6a7a, 0x8a3a2a, 0x4a6a3a, 0x9a8a6a, 0x6a4a6a, 0x3a4a6a]),
    pants: o.pants ?? r.pick([0x4a3a2a, 0x3a3a4a, 0x5a4a3a, 0x2a2a2a]), armor: o.armor || 'cloth', armorCol: o.armorCol, helm: o.helm || 'none',
    weapon: o.weapon || 'none', metal: o.metal || 'iron', shield: o.shield || false, cape: o.cape ?? null, beard: o.beard,
    // a shield on each arm (Nazami Enec): the right one of this kind, and the left one too
    ...(o.shieldR ? { shieldR: o.shieldR, shield: o.shieldR } : {}),
    scale: o.scale, apron: o.apron,
    // a few canon characters carry gear of their own
    ...(o.regalia ? { regalia: o.regalia } : {}), ...(o.trim != null ? { trim: o.trim } : {}), ...(o.gloves != null ? { gloves: o.gloves } : {}),
    // and a few details of their own: a demon with no horns, spectacles, a plated tail, a heavy frame
    ...(o.noHorns ? { noHorns: true } : {}), ...(o.eyes != null ? { eyes: o.eyes } : {}), ...(o.glasses ? { glasses: o.glasses } : {}), ...(o.tailCol != null ? { tailCol: o.tailCol } : {}), ...(o.bulky ? { bulky: true } : {}), ...(o.bigArm ? { bigArm: o.bigArm } : {}),
    // the Legend a level-90 guardian carries (data/legends.js), its own model in its hand with its glow; and pieces of an
    // armour set (data/sets.js)
    ...(SIG_OPTS.own && SIGNATURE[o.sig] ? { sig: o.sig, fx: SIGNATURE[o.sig].fx, fxTier: 'legend' } : {}), ...(o.sets ? { sets: o.sets } : {}),
    // the Floor Guardians are built from their own designs (guardians.js)
    ...(o.canon ? { canon: o.canon } : {}),
    // what a look was given at creation (ui.lookRows): eyes, face, height and build, and a race's own features
    ...Object.fromEntries(LOOK_EXTRAS.filter((k) => o[k] != null).map((k) => [k, o[k]])),
  };
}
export const LOOK_EXTRAS = ['back', 'eyes', 'eye2', 'freckles', 'scar', 'paint', 'earring', 'height', 'build', 'wings', 'noHalo', 'horns', 'tailCol', 'ears', 'feature',
  'head', 'wingPairs', 'tusks', 'crest', 'antennae', 'core', 'wear', 'stitches', 'fangs', 'ring', 'feelers', 'joints', 'face', 'headShape', 'shadowFace', 'lines', 'baby', 'teen',
  'nose', 'warts', 'beast', 'tuft', 'pattern', 'rime', 'ore', 'faceMask', 'wisp', 'veins', 'mane', 'tailShape', 'wingTips',
  // clothes of one's own (render/worn.js), a gown's cut, a hat's colour and feather, and a second weapon
  'worn', 'gown', 'helmCol', 'plume', 'offWeapon', 'offMetal'];
// the race features townsfolk are sometimes drawn with (looks.js offers them all at creation)
const VARIETY = { lizardman: ['crest', ['frill', 'spines', 'none']], goblin: ['ears', ['torn', 'low']], orc: ['tusks', ['long', 'broken']], ogre: ['tusks', ['long', 'broken']],
  insectoid: ['antennae', ['short', 'plumed']], demon: ['horns', ['ram', 'straight', 'small']], elf: ['ears', ['swept', 'low']], dark_elf: ['ears', ['swept', 'low']],
  skeleton: ['wear', ['cracked', 'mossy']], zombie: ['stitches', [true]], vampire: ['fangs', ['long']], brain_eater: ['feelers', ['six', 'short']],
  troll: ['nose', ['hooked', 'bulbous']], beastman: ['beast', ['tiger', 'leopard']], bafolk: ['horns', ['curled', 'long']], birdman: ['crest', ['plume', 'tuft']],
  naga: ['pattern', ['plain', 'diamond']], frost_giant: ['rime', ['icicles', 'none']], quagoa: ['ore', [0xc0c6cc, 0xb87333]], zern: ['antennae', ['long', 'none']] };

// ---------------------------------------------------------------------------------------------
function legGrid(sp, L, len) {
  const g = new Grid();
  const ar = ARMOR[sp.armor] || ARMOR.cloth;
  const bone = L.bones;
  const pant = sp.armor === 'plate' || sp.armor === 'darkplate' || sp.armor === 'chain' ? (sp.armorCol || ar.body) : sp.pants;
  if (bone) { g.box(1, 0, 1, 1, len - 1, 1, sp.skin); g.box(0, 0, 0, 2, 1, 2, sp.skin); return g; }
  g.box(0, 0, 0, 2, len - 1, 2, pant);
  g.box(0, 0, 0, 2, 2, 2, sp.armor === 'plate' || sp.armor === 'darkplate' ? shade(pant, 0.7) : 0x3a2818);
  g.box(0, 0, 3, 2, 0, 3, sp.armor === 'plate' || sp.armor === 'darkplate' ? shade(pant, 0.7) : 0x3a2818);
  if (L.zombie) g.set(0, 5, 2, sp.skin).set(2, 7, 0, sp.skin);
  if (L.insect || L.construct) g.paint(0, 0, 0, 2, len - 1, 2, L.construct ? 0x8a9098 : shade(sp.skin, 0.8));
  return g;
}
function torsoGrid(sp, L, h, w) {
  const g = new Grid();
  const ar = ARMOR[sp.armor] || ARMOR.cloth;
  const body = sp.armor === 'cloth' ? sp.shirt : (sp.armorCol || ar.body);
  const hw = w / 2;
  if (L.bones) {
    g.box(-1, 0, 1, 0, h - 1, 1, sp.skin);
    for (let y = 3; y < h - 1; y += 2) g.box(-hw + 1, y, 0, hw - 2, y, 2, sp.skin);
    g.box(-hw, h - 2, 0, hw - 1, h - 1, 2, sp.skin);
    if (sp.armor !== 'cloth') g.box(-hw, h - 3, 0, hw - 1, h - 1, 3, sp.armorCol || ar.body);
    if (sp.armor === 'robe' || sp.armor === 'darkplate') g.box(-hw, 0, 0, hw - 1, h - 1, 3, sp.armorCol || ar.body).box(-hw, 0, 0, hw - 1, 0, 3, ar.trim);
    return g;
  }
  g.box(-hw, 0, 0, hw - 1, h - 1, 3, body);
  g.box(-hw, 0, 0, hw - 1, 0, 3, ar.trim); // belt
  if (sp.armor === 'plate' || sp.armor === 'darkplate') { g.box(-hw, h - 2, -0, hw - 1, h - 1, 3, shade(body, 0.85)); g.box(-1, 2, 4, 0, h - 3, 4, shade(body, 1.1)); }
  if (sp.armor === 'darkplate') { for (let x = -hw; x < hw; x += 2) g.set(x, h, 1, ar.trim); g.box(-hw - 1, h - 2, 0, -hw - 1, h, 3, body).box(hw, h - 2, 0, hw, h, 3, body); }
  if (sp.armor === 'robe' || sp.armor === 'priest') { g.box(-1, 1, 4, 0, h - 1, 4, ar.trim); }
  if (sp.armor === 'chain') for (let y = 1; y < h; y += 2) for (let x = -hw; x < hw; x += 2) g.set(x, y, 3, shade(body, 0.8));
  if (sp.armor === 'leather' || sp.armor === 'hide') g.box(-hw, h - 3, 3, -hw + 1, h - 1, 3, ar.trim).box(hw - 2, h - 3, 3, hw - 1, h - 1, 3, ar.trim);
  if (sp.armor === 'cloth') g.box(-1, h - 3, 3, 0, h - 1, 3, shade(body, 0.8));
  if (sp.apron) g.box(-hw + 1, 0, 4, hw - 2, h - 3, 4, sp.apron);
  if (L.zombie) { g.set(-hw, 4, 3, sp.skin).set(hw - 1, 6, 3, sp.skin).set(1, 2, 3, sp.skin); }
  if (L.insect) g.paint(-hw, 0, 0, hw - 1, h - 1, 3, shade(sp.skin, 1.0)).box(-hw + 1, 2, 4, hw - 2, h - 2, 4, shade(sp.skin, 1.2));
  if (L.construct && sp.armor === 'cloth') g.paint(-hw, 0, 0, hw - 1, h - 1, 3, sp.skin).box(-1, h - 4, 4, 0, h - 3, 4, 0x40e0ff);
  return g;
}
function armGrid(sp, L, len, w = 3) {
  const g = new Grid();
  const ar = ARMOR[sp.armor] || ARMOR.cloth;
  const sleeve = sp.armor === 'cloth' ? sp.shirt : (sp.armorCol || ar.body);
  if (L.bones) { g.box(1, 0, 1, 1, len - 1, 1, sp.skin); g.box(0, 0, 0, 2, 1, 2, sp.skin); if (sp.armor !== 'cloth') g.box(0, len - 3, 0, 2, len - 1, 2, sleeve); return g; }
  g.box(0, 0, 0, w - 1, len - 1, 2, sleeve);
  g.box(0, 0, 0, w - 1, 2, 2, sp.armor === 'plate' || sp.armor === 'darkplate' || sp.armor === 'chain' ? shade(sleeve, 0.75) : sp.skin);
  if (sp.armor === 'plate' || sp.armor === 'darkplate') g.box(-1, len - 3, -1, w, len - 1, 3, shade(sleeve, 0.9));
  if (L.insect) g.paint(0, 0, 0, w - 1, len - 1, 2, shade(sp.skin, 0.9));
  if (L.construct) g.paint(0, 0, 0, w - 1, 2, 2, 0x8a9098);
  return g;
}
function headGrid(sp, L) {
  const g = new Grid();
  const skin = sp.skin, hair = sp.hair, eye = sp.eyes ?? L.eyes ?? 0x1a1a2a; // Crusch Lulu's red eyes, say
  g.box(0, 0, 0, 5, 5, 5, skin);
  if (L.bones) {
    g.box(1, 0, 5, 4, 0, 5, skin).set(0, 0, 5, null).set(5, 0, 5, null);
    g.set(1, 3, 5, 0x101010).set(4, 3, 5, 0x101010).set(1, 2, 5, 0x101010).set(4, 2, 5, 0x101010);
    g.set(1, 2, 5, eye);
    g.set(4, 2, 5, eye);
    g.set(2, 1, 5, 0x302820).set(3, 1, 5, 0x302820);
  } else if (L.blank) {
    g.set(1, 3, 5, 0x101010).set(4, 3, 5, 0x101010).set(2, 1, 5, 0x101010).set(3, 1, 5, 0x101010);
  } else if (L.insect) {
    g.box(0, 2, 5, 5, 4, 5, shade(skin, 1.15)).set(0, 3, 5, eye).set(1, 3, 5, eye).set(4, 3, 5, eye).set(5, 3, 5, eye);
    g.box(1, 6, 2, 1, 8, 2, skin).box(4, 6, 2, 4, 8, 2, skin).set(0, 9, 2, skin).set(5, 9, 2, skin);
    g.box(1, 0, 6, 1, 1, 6, shade(skin, 0.7)).box(4, 0, 6, 4, 1, 6, shade(skin, 0.7));
  } else if (L.construct) {
    g.box(1, 2, 5, 4, 3, 5, 0x202428).set(1, 3, 5, eye).set(4, 3, 5, eye).box(0, 0, 0, 5, 0, 5, 0x8a9098);
  } else {
    g.set(1, 3, 5, eye).set(4, 3, 5, eye);
    g.set(1, 4, 5, shade(skin, 0.85)).set(4, 4, 5, shade(skin, 0.85));
    if (!L.snout) g.set(2, 1, 5, shade(skin, 0.75)).set(3, 1, 5, shade(skin, 0.75));
    g.set(2, 2, 6, skin).set(3, 2, 6, skin);
  }
  if (L.snout) { g.box(1, 0, 6, 4, 2, 8, skin); g.set(1, 1, 8, 0x1a1a1a).set(4, 1, 8, 0x1a1a1a); g.box(2, 6, 1, 3, 6, 4, shade(skin, 0.7)); }
  if (L.tusks) { g.set(1, 0, 6, 0xf0e8d0).set(4, 0, 6, 0xf0e8d0).set(1, 1, 6, 0xf0e8d0).set(4, 1, 6, 0xf0e8d0); }
  if (L.ears === 'elf') { g.box(-1, 3, 2, -1, 4, 3, skin).set(-2, 5, 2, skin); g.box(6, 3, 2, 6, 4, 3, skin).set(7, 5, 2, skin); }
  if (L.ears === 'goblin') { g.box(-2, 2, 2, -1, 4, 3, skin).set(-3, 4, 2, skin); g.box(6, 2, 2, 7, 4, 3, skin).set(8, 4, 2, skin); }
  if (L.tentacles) { g.box(-1, 4, -2, 6, 8, 4, skin).box(0, 9, -1, 5, 9, 3, shade(skin, 0.9)); for (const x of [0, 2, 3, 5]) g.box(x, -4 + (x % 2), 5, x, 1, 6, shade(skin, 0.85)); }
  if (L.horns && !sp.noHorns) { g.box(0, 6, 2, 0, 7, 2, 0x2a2020).set(-1, 8, 2, 0x2a2020).set(-1, 9, 3, 0x2a2020); g.box(5, 6, 2, 5, 7, 2, 0x2a2020).set(6, 8, 2, 0x2a2020).set(6, 9, 3, 0x2a2020); }
  if (sp.glasses) g.box(0, 3, 6, 1, 3, 6, sp.glasses).box(4, 3, 6, 5, 3, 6, sp.glasses);
  const noHair = L.noHair || sp.helm === 'helm' || sp.helm === 'greathelm';
  if (!noHair && !L.bones) {
    g.box(0, 5, 0, 5, 6, 5, hair).box(0, 2, 0, 5, 5, 0, hair).box(0, 3, 0, 0, 5, 3, hair).box(5, 3, 0, 5, 5, 3, hair);
    if (sp.hairStyle === 1 || (sp.sex === 'f' && sp.hairStyle !== 3)) g.box(0, -2, -1, 5, 5, -1, hair).box(-1, 0, 0, -1, 5, 2, hair).box(6, 0, 0, 6, 5, 2, hair);
    if (sp.hairStyle === 2) g.box(2, 7, 1, 3, 7, 4, hair);
    if (sp.hairStyle === 3 && sp.sex === 'f') g.box(2, -3, -2, 3, 4, -2, hair);
  }
  if (sp.beard || L.beard) g.box(0, -2, 5, 5, 1, 6, hair).set(2, 1, 6, shade(skin, 0.75)).set(3, 1, 6, shade(skin, 0.75)).box(1, -4, 5, 4, -3, 6, hair);
  const H = sp.helm;
  if (H === 'hood' || H === 'cowl') { const c = sp.armorCol || 0x3a3428; g.box(-1, 2, -1, 6, 6, 4, c).box(-1, 7, 0, 6, 7, 3, c).box(-1, -1, -1, 6, 1, 1, c); g.box(0, 0, 5, 5, 0, 5, H === 'cowl' ? c : skin); if (H === 'cowl') g.box(0, 0, 5, 5, 2, 5, 0x0a0a0a).set(1, 3, 5, eye).set(4, 3, 5, eye); }
  if (H === 'helm') { const c = 0x9aa0a8; g.box(-1, 4, -1, 6, 6, 6, c).box(-1, 1, -1, -1, 4, 4, c).box(6, 1, -1, 6, 4, 4, c).box(2, 1, 6, 3, 4, 6, c); }
  if (H === 'greathelm' || H === 'horned' || H === 'momon') {
    const c = H === 'horned' ? 0x1e1c24 : H === 'momon' ? 0x1a1820 : 0xa8aeb6;
    g.box(-1, -1, -1, 6, 6, 6, c).box(0, 3, 6, 5, 3, 6, 0x0a0a0a);
    if (H === 'momon') { g.box(2, 7, 1, 3, 9, 4, 0x8a1a1a).box(-1, 1, 6, 6, 1, 6, 0xc0a040); }
    if (H === 'horned') { for (const sx of [-2, 7]) g.box(sx, 6, 2, sx, 8, 2, 0x2a2228).set(sx + (sx < 0 ? -1 : 1), 9, 1, 0x2a2228).set(sx + (sx < 0 ? -1 : 1), 10, 0, 0x2a2228); }
  }
  if (H === 'mask') { g.box(0, 0, 6, 5, 5, 6, 0xe8dcc8).set(1, 3, 6, 0x2a0a0a).set(4, 3, 6, 0x2a0a0a).set(1, 2, 6, 0xa02020).set(4, 2, 6, 0xa02020).set(1, 1, 6, 0xa02020).box(2, 1, 6, 3, 1, 6, 0x6a2a2a); }
  if (H === 'crown') g.box(0, 6, 0, 5, 6, 5, 0xd4a82a).set(0, 7, 0, 0xd4a82a).set(5, 7, 0, 0xd4a82a).set(0, 7, 5, 0xd4a82a).set(5, 7, 5, 0xd4a82a);
  if (H === 'maid') g.box(0, 6, 1, 5, 6, 3, 0xffffff).set(0, 7, 2, 0xffffff).set(5, 7, 2, 0xffffff);
  return g;
}
function weaponGrid(type, metal) {
  const g = new Grid();
  const m = WEAPON_COL[metal] || WEAPON_COL.iron;
  const wood = 0x5a3a20, grip = 0x3a2a1a;
  switch (type) {
    case 'sword': g.box(0, 0, -2, 0, 0, 1, grip).box(-2, 0, 2, 2, 0, 2, 0x6a6a6a).box(0, 0, 3, 0, 0, 13, m).box(0, 1, 3, 0, 1, 12, shade(m, 0.85)); break;
    case 'greatsword': g.box(0, 0, -4, 0, 0, 1, grip).box(-3, 0, 2, 3, 0, 2, 0x5a5a5a).box(-1, 0, 3, 1, 0, 19, m).set(0, 0, 20, m); break;
    case 'flamberge': g.box(0, 0, -4, 0, 0, 1, grip).box(-3, 0, 2, 3, 0, 2, 0x3a1a1a); for (let z = 3; z < 22; z++) g.box(-1 + ((z >> 1) % 2), 0, z, 1 + ((z >> 1) % 2) - 1, 0, z, z % 3 ? m : 0x8a1a1a); break;
    case 'axe': g.box(0, 0, -2, 0, 0, 11, wood).box(0, -3, 8, 0, 1, 11, m).box(0, 2, 9, 0, 2, 10, m); break; // (the edge down, -y)
    case 'greataxe': g.box(0, 0, -4, 0, 0, 14, wood).box(0, -3, 10, 0, 4, 14, m); break;
    case 'mace': g.box(0, 0, -2, 0, 0, 8, wood).box(-1, -1, 9, 1, 1, 11, m); break;
    case 'club': g.box(0, 0, -2, 0, 0, 6, wood).box(-1, -1, 7, 1, 1, 13, shade(wood, 1.2)); break;
    case 'dagger': g.box(0, 0, -1, 0, 0, 1, grip).box(-1, 0, 2, 1, 0, 2, 0x5a5a5a).box(0, 0, 3, 0, 0, 7, m); break;
    case 'shuriken': g.box(0, -2, 2, 0, 2, 2, m).box(0, 0, 0, 0, 0, 4, m).box(0, -1, 1, 0, 1, 3, shade(m, 0.85)).set(0, 0, 2, 0x16161a); break;
    // an Alchemist's brew (data/items.js BREWS): a stoppered flask of it, its colour the brew's
    case 'flask': { const c = BREW_COL[metal] || BREW_COL.blue; g.box(-1, -1, 0, 1, 1, 2, c).set(0, 1, 1, shade(c, 1.35)).set(0, 0, 3, 0xd8e4ec).set(0, 0, 4, 0x8a6a40); break; }
    case 'kunai': g.set(0, 0, -3, 0x3a3a3a).box(0, 0, -2, 0, 0, 0, grip).box(0, -1, 2, 0, 1, 4, m).box(0, 0, 1, 0, 0, 6, m); break;
    case 'whip': {
      g.box(0, 0, -2, 0, 0, 1, grip);
      const lash = metal === 'steel' ? m : metal === 'flame' ? 0xa83a1a : metal === 'dark' ? 0x22202a : 0x5a3a22;
      for (let i = 0; i <= 12; i++) { const t = i / 12; g.set(0, -Math.round(t * t * 6), 2 + Math.round(t * 8), i === 12 ? shade(lash, 1.3) : lash); }
      break;
    }
    case 'spear': g.box(0, 0, -8, 0, 0, 16, wood).box(0, -1, 17, 0, 1, 18, m).set(0, 0, 19, m).set(0, 0, 20, m); break;
    case 'banner': { const emp = metal === 'empire'; g.box(0, 0, -8, 0, 0, 24, wood).box(0, -1, 22, 0, 8, 22, 0xb8902a).box(0, 1, 13, 0, 8, 21, emp ? 0x26306e : 0xa8282a).box(0, 4, 13, 0, 5, 21, emp ? 0xd4a82a : 0xe8e0d0).set(0, 0, 25, 0x9aa0a8); break; }
    case 'halberd': g.box(0, 0, -8, 0, 0, 16, wood).box(0, -4, 12, 0, -1, 15, m).box(0, 1, 13, 0, 2, 13, m).set(0, 0, 17, m).set(0, 0, 18, m).set(0, 0, 19, m); break;
    case 'staff': g.box(0, -6, 0, 0, 18, 0, wood).box(-1, 19, -1, 1, 21, 1, metal === 'dark' ? 0x7a3aaa : 0x5ab0e0); break;
    case 'wand': g.box(0, 0, -1, 0, 0, 7, 0x2a2a2a).set(0, 0, 8, 0xd0b040); break;
    // Trap Trick's deck (data/items.js tt_deck): a small fanned hand of cards, white with a red and a black pip
    case 'cards': g.box(-1, 0, 0, 1, 0, 3, 0xf4f0e8).box(-2, 1, 1, 0, 1, 4, 0xf4f0e8).set(0, -1, 2, 0xc8283a).set(-1, 2, 3, 0x1a1a22); break;
    case 'katana': g.box(0, 0, -4, 0, 0, 0, 0x16161c).box(-1, -1, 1, 1, 1, 1, 0x2a2a2e).box(0, 0, 2, 0, 0, 9, m).box(0, 1, 9, 0, 1, 13, m).set(0, 1, 14, m).box(0, -1, 3, 0, -1, 8, shade(m, 1.15)); break;
    case 'gun': g.box(0, -2, -6, 0, 0, -1, wood).box(0, 0, 0, 0, 0, 12, wood).box(0, 1, -1, 0, 1, 17, 0x3a3a40).set(0, 2, 0, 0x2a2a2a); break;
    case 'pistol': g.box(0, -2, -1, 0, 0, 0, wood).box(0, 1, -1, 0, 1, 6, 0x3a3a40).set(0, 2, 0, 0x2a2a2a); break;
    case 'bow': for (let y = -9; y <= 9; y++) g.set(0, y, 2 - Math.round(Math.abs(y) * Math.abs(y) / 30), wood); g.box(0, -8, -1, 0, 8, -1, 0xd8d0c0); break;
    case 'holy': g.box(0, 0, -2, 0, 0, 8, 0xc0a040).box(-1, -1, 9, 1, 1, 11, 0xe8e0c0); break;
    case 'fist': g.box(-1, -1, 0, 1, 1, 1, 0xd8d0c0); break;
    // a Bard's instruments (data/gear.js): held by the neck or the frame, the rest along +z; metal names the wood
    case 'lute': case 'fiddle': {
      const body = metal === 'black' ? 0x2a2228 : metal === 'moon' ? 0xd8d0b8 : metal === 'fine' ? 0x6a3018 : 0x8a4a22, fid = type === 'fiddle';
      g.box(0, 0, -2, 0, 0, fid ? 5 : 6, 0x3a2414);
      for (let z = fid ? 6 : 7; z <= (fid ? 12 : 14); z++) { const t = (z - (fid ? 6 : 7)) / (fid ? 6 : 7), w = fid ? (t > 0.35 && t < 0.6 ? 1 : 2) : Math.max(1, Math.round(Math.sin(t * Math.PI * 0.9 + 0.2) * 3)); g.box(0, -w, z, 0, w, z, body); g.box(1, -w + 1, z, 1, w - 1, z, 0xd8b478); }
      break;
    }
    case 'flute': g.box(0, 0, -3, 0, 0, 12, metal === 'bone' ? 0xe8e0c8 : 0xd8dce4).set(1, 0, 6, 0x1a1a1e).set(1, 0, 9, 0x1a1a1e); break;
    case 'pipes': for (let i = 0; i < 5; i++) g.box(0, i - 2, 0, 0, i - 2, 7 - i, 0xc8a860); break;
    case 'tambourine': case 'drum': case 'wardrum': {
      const R = type === 'wardrum' ? 4 : 3, d = type === 'tambourine' ? 0 : type === 'wardrum' ? 2 : 1, shell = metal === 'storm' ? 0x2a2a3a : 0x8a5a2a;
      for (let y = -R; y <= R; y++) for (let z = 0; z <= 2 * R; z++) if (Math.hypot(y, z - R) <= R + 0.3) for (let x = -d; x <= d; x++) g.set(x, y, z + 1, Math.abs(x) === d ? 0xe0c8a0 : shell);
      break;
    }
    case 'lyre': g.box(0, -2, 0, 0, 2, 1, 0x6a4020).box(0, -2, 2, 0, -2, 8, 0x8a5a2a).box(0, 2, 2, 0, 2, 8, 0x8a5a2a).box(0, -2, 8, 0, 2, 8, 0x8a5a2a).box(0, 0, 2, 0, 0, 7, 0xe0d8c0); break;
    case 'harp': {
      const f = metal === 'star' ? 0x3a2a5a : 0x8a5a2a, str = metal === 'star' ? 0xe0e8ff : 0xe0d8c0;
      g.box(0, 0, -1, 0, 0, 12, f).box(0, 0, 12, 0, 6, 12, f);
      for (let k = 0; k <= 10; k++) g.set(0, 1 + Math.round(k * 0.5), 1 + k, f);
      for (let y = 2; y <= 5; y++) g.box(0, y, 1 + 2 * (y - 1), 0, y, 11, str);
      break;
    }
    default: if (GUN_ARMS.has(type)) gunArmClassic(g, type, metal, m, shade(m, 0.7)); else newArmClassic(g, type, metal, m, shade(m, 0.7)); break;
  }
  return g;
}

// Detailed people (folk.js, Trap Trick's 2.4 cm builder) or the classic blocky ones; a setting chooses.
let DETAILED = true, folkFailed = false;
export function setDetailedPeople(on) { DETAILED = on !== false; }
// Settings → Colours: Vivid (true, the default) or Legacy colours (false). Returns whether it changed; if it did, every
// cached mesh is forgotten and the caller rebuilds the models that are showing (Game.applySettings).
export function setVividColours(on) {
  on = on !== false;
  if (LOOK.vivid === on) return false;
  LOOK.vivid = on; geoCache.clear(); clearFolkCache();
  return true;
}
export function detailedPeople() { return DETAILED; }
// how a weapon is carried when not fighting (a turn of the fist about x): blades lowered, a spear upright
const REST_TILT = { sword: 1.0, katana: 1.0, pistol: 1.1, dagger: 1.1, kunai: 1.1, whip: 0.3, axe: 0.9, mace: 0.9, club: 0.9, holy: 0.8, wand: 0.9, greatsword: 0.55, twin: 0.55, flamberge: 0.55, greataxe: 0.6, spear: -1.45, halberd: -1.45, banner: -1.45 };
// how far a long tail swings (Cocytus's trails along the floor and barely stirs)
const TAIL_SWAY = { cocytus: 0.05, demiurge: 0.16, demiurge_demon: 0.18, jaldabaoth: 0.16 };
// A staff is built standing up (along y); in the hand it is a pole like any other, through the closed fist (along the
// fist's z, as a spear's shaft is), so the fingers go round it. (render/stavetops.js, signature.js and the rest go on
// building it upright: only how it is mounted turns.)
const isStaff = (sp) => sp.weapon === 'staff';
function gripStaff(sp, w) { if (w && isStaff(sp)) w.rotation.x = Math.PI / 2; }
// something of their own in the left hand (render/worn.js: a book, a flask, a lantern), so it cannot help with a staff
const heldLeft = (sp) => sp.offWeapon || sp.worn?.some((w) => w[0] === 'hold' && w[2] > 0);
function folkHumanoid(sp) {
  const L = RACE_LOOK[sp.race] || RACE_LOOK.human;
  const built = buildFolk(sp, L), d = built.data, sc = built.scale;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // a ghost is half seen through; what it wears and carries is not, so that has a solid material of its own
  const worn = L.ghost ? new THREE.MeshLambertMaterial({ vertexColors: true }) : null;
  if (L.ghost) { mat.transparent = true; mat.opacity = mat.userData.opacity = 0.62; }
  const F = rigFolk(built, mat, worn || mat), J = F.joints;
  if ((sp.metal === 'crescent' || sp.metal === 'aqua_heartia') && F.weapon) F.weapon.rotation.z = .26; // keep the crescent (or Rudeus's crystal and its ring) clear of the ear and cape
  gripStaff(sp, F.weapon);
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body); body.add(F.root); body.scale.setScalar(sc);
  root.userData.rig = {
    body, hips: F.frames.hips, torso: J.torso, head: J.head, armL: J.uArmL, armR: J.uArmR, legL: J.thighL, legR: J.thighR,
    shinL: J.shinL, shinR: J.shinR, foreL: J.fArmL, foreR: J.fArmR, lHand: F.handL, rHand: F.handR, rWeapon: F.weapon, frame: F.root, parasol: sp.metal === 'parasol',
    legLen: d.r.Hp * FOLK_S / S, scale: sc, kind: 'humanoid', mirror: true, lieY: (d.r.dC + 1.5) * FOLK_S * sc,
    skirt: J.skirt || null, skirtK: d.r.skirt || null, staff: isStaff(sp) && !!F.weapon, busyL: !!heldLeft(sp), headW: (d.r.W || 7) - 2,
    rest: REST_TILT[sp.weapon] || 0, twin: sp.weapon === 'twin' || sp.weapon === 'fans' || sp.weapon === 'twin_dagger' || (!!sp.offWeapon && built.twin), cradle: !!d.cradle,
  };
  root.userData.weapon = sp.weapon || 'none'; root.userData.metal = sp.metal;
  root.userData.shield = !!sp.shield;
  root.userData.mat = mat;
  if (worn) root.userData.mats = [mat, worn];
  root.userData.height = d.r.top * sc;
  if (J.cape) root.userData.cape = J.cape;
  if (J.tail) root.userData.tail = J.tail;
  if (J.tail && TAIL_SWAY[sp.canon] != null) root.userData.tailSway = TAIL_SWAY[sp.canon];
  if (J.tail && L.serpent) root.userData.tailSway = 0.08; // a naga's body below the waist barely sways as it stands
  if (J.wingL) root.userData.wings = [J.wingL, J.wingR];
  if (J.arm2L) root.userData.arms2 = [J.arm2L, J.arm2R];
  if (J.flames || J.orbit) root.userData.flames = J.flames || J.orbit; // (what floats round an awakened body turns about it: render/evolve.js)
  if (sp.bigArm) J.uArmR.scale.setScalar(sp.bigArm); // Zenberu's right arm, far bigger than his left
  addShadow(root, 0.4 * sc * (d.r.big ? 1.15 : 1));
  return root;
}

// Trap Trick in her own model from her own game (render/traptrick.js, rigged by folk.js rigTrapTrick), at her game's
// size: 1.65 m to the top of her head, 1.92 m to the top of her hat. Her joints drive this game's animation (animate);
// her skirt panels, ringlets, bow tails and dangling cards move on their own, and she blinks and changes face (ttMotion).
const TT_S = 0.024;
function trapTrickOwn(sp) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // her own jointed umbrella from her game (render/ttprops.js) in her left fist, in place of the furled one drawn in one
  // piece: it opens, spins and is held her way (render/ttacts.js)
  const own = sp.shield === 'umbrella';
  const F = rigTrapTrick(own ? { ...sp, shield: null } : sp, mat), J = F.joints, M = F.meta, sc = sp.ownScale || 1;
  let umb = null;
  if (own) { const U = ttUmbrellaMesh(mat), grip = new THREE.Group(); grip.add(U.root); grip.rotation.z = Math.PI; F.handL.add(grip); umb = { obj: U, grip }; }
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body); body.add(F.root); body.scale.setScalar(sc);
  gripStaff(sp, F.weapon);
  F.root.position.y = 0.5 * TT_S; // (the soles' voxels stand on the ground, as in her game)
  const chain = (kind, front) => M.chains.filter((c) => c.kind === kind && !!c.front === front).flatMap((c) => c.names.map((n, i) => ({ j: J[n], i })));
  root.userData.rig = {
    body, hips: F.frames.hips, torso: J.spine, head: J.head, armL: J.uArmL, armR: J.uArmR, legL: J.thighL, legR: J.thighR,
    shinL: J.shinL, shinR: J.shinR, foreL: J.fArmL, foreR: J.fArmR, lHand: F.handL, rHand: F.handR, rWeapon: F.weapon, frame: F.root,
    legLen: M.J.pelvis * TT_S / S, scale: sc, kind: 'humanoid', mirror: true, lieY: 0.16 * sc,
    rest: REST_TILT[sp.weapon] || 0, twin: !!F.held.twin, cradle: false, staff: isStaff(sp) && !!F.weapon,
    splay: 0.36, // her arms held a little out from her sides, clear of the skirt, as in her game
    tt: {
      F, J, blinkT: 2 + Math.random() * 3, blink: 0, face: 'smug',
      panels: M.panels.map((p) => ({ j: J[p.name], dx: Math.sin(p.th), dz: Math.cos(p.th), f: 0, v: 0 })),
      hair: chain('hair', false), locks: chain('hair', true), tails: chain('tail', false), dangles: M.dangles.map((d) => J[d.name]).filter(Boolean),
      umb,
    },
  };
  root.userData.weapon = sp.weapon || 'none'; root.userData.metal = sp.metal;
  root.userData.shield = !!sp.shield;
  root.userData.mat = mat;
  root.userData.height = 80.5 * TT_S * sc;
  root.userData.spec = sp; // (the far stand-in on the Fast setting is the classic body: render/lod.js)
  addShadow(root, 0.4 * sc);
  return root;
}
// Her secondary motion and face, after the pose (animate): each skirt panel flares out from the knee under it and with
// her pace, the ringlets and bow tails stream back as she moves, the cards on her hem and hat swing; she blinks every
// few seconds, smiles in a fight, winces when struck, shuts her eyes asleep or fallen.
const _tk = new THREE.Vector3(), _tq = new THREE.Quaternion();
function ttMotion(R, t, dt, state, act) {
  const T = R.tt, moving = state === 'walk' || state === 'run', run = state === 'run', lying = state === 'dead' || state === 'sleep';
  const knees = ['L', 'R'].map((s) => {
    const th = T.J['thigh' + s], sh = T.J['shin' + s], x0 = s === 'L' ? 3 : -3;
    const k = _tk.set(0, -14, 0).applyQuaternion(th.quaternion), kx = x0 + k.x, kz = k.z;
    _tq.copy(th.quaternion).multiply(sh.quaternion);
    const f = _tk.set(0, -13, 0).applyQuaternion(_tq);
    return { kx, kz, fx: kx + f.x, fz: kz + f.z };
  });
  const v = moving ? (run ? 6 : 2.6) : 0, k = Math.min(dt, 0.05);
  for (const p of T.panels) {
    let push = 0;
    for (const q of knees) push = Math.max(push, (q.kx * p.dx + q.kz * p.dz - 3.6) * 0.07, (q.fx * p.dx + q.fz * p.dz - 8) * 0.055);
    const tgt = 0.02 + push + Math.max(-0.14, Math.min(0.22, -v * p.dz * 0.035)) + (lying ? 0.1 : 0);
    p.v += (150 * (tgt - p.f) - 13 * p.v) * k; p.f += p.v * k;
    p.f = Math.max(-0.2, Math.min(1.3, p.f));
    p.j.rotation.x = -p.f;
  }
  const back = moving ? (run ? 0.38 : 0.16) : 0.02;
  for (const h of T.hair) h.j.rotation.x = back * (h.i ? 0.6 : 1) + Math.sin(t * 1.7 + h.i) * 0.025;
  for (const h of T.locks) h.j.rotation.x = -back * 0.25 + Math.sin(t * 1.9 + h.i) * 0.02;
  for (const h of T.tails) h.j.rotation.x = back * 1.2 + Math.sin(t * 2.3 + h.i) * 0.04;
  for (const [i, d] of T.dangles.entries()) { d.rotation.x = Math.sin(t * 2.1 + i) * (moving ? 0.25 : 0.08) - (moving ? 0.1 : 0); d.rotation.z = Math.sin(t * 1.6 + i * 2) * 0.06; }
  // her face
  T.blinkT -= dt;
  if (T.blinkT <= 0) { T.blink = 0.13; T.blinkT = 2 + Math.random() * 3.5; }
  if (T.blink > 0) T.blink -= dt;
  const type = act?.type;
  let face = state === 'ready' ? 'smile' : 'smug';
  if (type === 'cheer' || type === 'wave' || type === 'raise') face = 'happy';
  else if (type === 'cast' || type === 'channel' || type === 'draw' || type === 'shoot') face = 'wink';
  else if (type === 'stagger' || state === 'hit') face = 'surprised';
  if (T.mood) face = T.mood; // (somebody has asked for a look: moods.js)
  if (lying || state === 'doze') face = 'blink';
  else if (T.blink > 0 && (face === 'smug' || face === 'smile' || face === 'surprised')) face = 'blink';
  T.F.setVariant('head', face);
  T.F.setVariant('handR', R.rWeapon ? 'grip' : 'relax');
  T.F.setVariant('handL', T.F.handL.children.length ? 'grip' : 'relax');
}

// Build a humanoid. Returns a Group with userData.rig for animation.
export function humanoid(sp) {
  if (RACE_LOOK[sp.race]?.beast) return dragonModel(sp, { scale: 0.42 * (sp.scale || 1) }); // a dragon or a magical beast you play is drawn as what it is
  // a racial advancement's or awakening's body (data/bodies.js): their own colours pulled toward it, their size, and what grows on them
  if (sp.sets) sp = setLook(sp); // the armour sets (render/setgear.js)
  if (sp.evo) { const { evo, ...born } = sp; sp = BODY_OPTS.on && BODIES[evo] && !sp.canon ? evolvedLook(sp, bodyFor(evo, sp.element)) : born; }
  if (DETAILED) {
    try { const m = folkHumanoid(sp); m.userData.spec = sp; return m; } catch (e) { if (!folkFailed) console.warn('A detailed model failed; that one is drawn the classic way.', sp, e); folkFailed = true; }
  }
  return classicHumanoid(sp);
}
// The classic blocky body (also the far stand-in for a detailed one on the Fast setting: render/lod.js).
export function classicHumanoid(sp) {
  const L = RACE_LOOK[sp.race] || RACE_LOOK.human;
  const scale = (sp.scale || L.scale || 1) * (L.short && !sp.grown ? 0.78 : 1) * (sp.scaleUp || 1);
  const legLen = L.short ? 9 : 12, torsoH = 11, torsoW = L.bulky || L.short ? 10 : L.slim ? 7 : 8;
  const armLen = L.short ? 10 : 11, armW = L.bulky ? 4 : 3;
  const key = JSON.stringify(sp);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.scale.setScalar(scale);
  const hips = new THREE.Group(); hips.position.y = legLen * S; body.add(hips);
  const mesh = (part, fn, ox, oy, oz) => new THREE.Mesh(cached(key + part, () => fn().geometry(ox, oy, oz)), mat);
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-2 * S, 0, 0); legR.position.set(2 * S, 0, 0);
  legL.add(mesh('leg', () => legGrid(sp, L, legLen), -1.5, -legLen, -1.5));
  legR.add(mesh('leg', () => legGrid(sp, L, legLen), -1.5, -legLen, -1.5));
  hips.add(legL, legR);
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(mesh('torso', () => torsoGrid(sp, L, torsoH, torsoW), 0, 0, -2));
  const head = new THREE.Group(); head.position.y = torsoH * S; torso.add(head);
  head.add(mesh('head', () => headGrid(sp, L), -3, 0, -3));
  const armL = new THREE.Group(), armR = new THREE.Group();
  const sx = (torsoW / 2 + armW / 2) * S;
  armL.position.set(-sx, (torsoH - 0.5) * S, 0); armR.position.set(sx, (torsoH - 0.5) * S, 0);
  armL.add(mesh('arm', () => armGrid(sp, L, armLen, armW), -armW / 2, -armLen, -1.5));
  armR.add(mesh('arm', () => armGrid(sp, L, armLen, armW), -armW / 2, -armLen, -1.5));
  torso.add(armL, armR);
  // robe skirt
  if (sp.armor === 'robe' || sp.armor === 'priest' || (L.bones && sp.armor === 'darkplate') || (sp.armor === 'dress' && sp.sex === 'f')) {
    const ar = ARMOR[sp.armor] || ARMOR.robe, low = sp.armor === 'dress' && !sp.gown?.long ? -Math.round(legLen * 0.55) : -legLen + 2; // a dress to the knee or the floor
    const tr = sp.gown?.trim ?? ar.trim;
    const skirt = mesh('skirt', () => new Grid().box(-torsoW / 2, low, 0, torsoW / 2 - 1, -1, 3, sp.armorCol || ar.body).box(-torsoW / 2, low, 0, torsoW / 2 - 1, low, 3, tr), 0, 0, -2);
    hips.add(skirt);
  }
  if (sp.cape) {
    const cape = new THREE.Group(); cape.position.set(0, (torsoH - 1) * S, -2 * S);
    cape.add(mesh('cape', () => new Grid().box(-torsoW / 2, -torsoH - legLen + 4, 0, torsoW / 2 - 1, 0, 0, sp.cape).box(-torsoW / 2 - 1, -1, 0, torsoW / 2, 0, 1, shade(sp.cape, 0.7)), 0, 0, -1));
    torso.add(cape); root.userData.cape = cape;
  }
  if (L.tail) {
    const tail = new THREE.Group(); tail.position.set(0, 1 * S, -2 * S);
    tail.add(mesh('tail', () => { const g = new Grid(); for (let i = 0; i < 9; i++) g.box(-1 + (i > 5 ? 1 : 0), -i, -i, (i > 5 ? 0 : 0), -i + 1, -i, sp.skin); if (sp.race === 'demon') g.box(-1, -10, -10, 1, -9, -9, 0x2a2020); return g; }, 0, 0, 0));
    hips.add(tail); root.userData.tail = tail;
  }
  if (L.wings) {
    for (const s of [-1, 1]) {
      const wgrp = new THREE.Group(); wgrp.position.set(s * 2 * S, (torsoH - 2) * S, -2 * S);
      wgrp.add(mesh('wing' + s, () => { const g = new Grid(); for (let i = 0; i < 12; i++) g.box(s * i, -Math.floor(i * 0.9) - 6 + Math.floor(i / 3), -1 - Math.floor(i / 4), s * i, 2 - Math.floor(i / 4), -1 - Math.floor(i / 4), i % 3 === 0 ? shade(L.wings, 0.88) : L.wings); return g; }, 0, 0, 0));
      wgrp.rotation.y = s * -0.5;
      torso.add(wgrp);
      (root.userData.wings ||= []).push(wgrp);
    }
  }
  if (L.halo) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(3.2 * S, 0.5 * S, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffe890 }));
    halo.rotation.x = Math.PI / 2; halo.position.y = 9 * S; head.add(halo);
  }
  const rHand = new THREE.Group(); rHand.position.set(0, -armLen * S + S, 0.5 * S); armR.add(rHand);
  const lHand = new THREE.Group(); lHand.position.set(0, -armLen * S + S, 0.5 * S); armL.add(lHand);
  // (each weapon is tagged for render/weaponfx.js; a Legend, Divine or World weapon has its own model: render/signature.js)
  const wmesh = (type, metal, sig, tag) => { const m = SIGNATURE[sig] ? signatureMesh(sig, mat) : new THREE.Mesh(cached('w:' + type + metal, () => weaponGrid(type, metal || 'iron').geometry()), mat); m.userData.wfx = tag; return m; };
  if (sp.weapon === 'twin' || sp.weapon === 'fans' || sp.weapon === 'twin_dagger') {
    const one = sp.weapon === 'twin' ? 'greatsword' : sp.weapon === 'fans' ? 'fans' : 'dagger';
    rHand.add(wmesh(one, sp.metal, sp.sig, 'main'));
    lHand.add(wmesh(one, sp.metal, sp.sig, 'off'));
  } else if (sp.weapon === 'bow') {
    lHand.add(wmesh('bow', sp.metal, sp.sig, 'main'));
  } else if ((sp.weapon === 'fist' || sp.weapon === 'none') && SIGNATURE[sp.sig]) { // a Legend or World pair of knuckles or wraps, on both fists
    const r = wmesh('fist', sp.metal, sp.sig, 'main'), l = wmesh('fist', sp.metal, sp.sig, 'off');
    r.userData.fist = l.userData.fist = true; rHand.add(r); lHand.add(l);
  } else if (sp.weapon && sp.weapon !== 'none') {
    rHand.add(wmesh(sp.weapon, sp.metal, sp.sig, 'main'));
    if (sp.offWeapon) lHand.add(wmesh(sp.offWeapon, sp.offMetal, sp.offSig, 'off'));
  }
  if (sp.shield === 'umbrella') { // Trap Trick's umbrella (tt_umbrella), furled and carried like a cane
    lHand.add(new THREE.Mesh(cached('shield:umbrella', () => { const g = new Grid(); g.box(0, -9, 0, 0, 1, 0, 0x16161c).set(0, 1, 1, 0x16161c).box(0, -7, -1, 0, -2, 1, 0x1e2260).set(0, -5, -1, 0xc8283a).set(0, -3, 1, 0xf4f0e8).set(0, -10, 0, 0xd0b040); return g.geometry(); }), mat));
  } else if (SIGNATURE[sp.shield]?.shield) { // a Legend or World shield (render/legend_shields.js); this hand faces the other way out
    const m = signatureMesh(sp.shield, mat); m.userData.wfx = 'off'; m.rotation.y = Math.PI; lHand.add(m);
  } else if (sp.shield) {
    const big = sp.shield === 'tower';
    lHand.add(new THREE.Mesh(cached('shield' + sp.shield + sp.metal, () => { const g = new Grid(); const c = big ? 0x2a2630 : 0x6a4a2a; g.box(-2, big ? -10 : -4, -4, -2, big ? 12 : 4, big ? 5 : 3, c).box(-2, big ? -10 : -4, -4, -2, big ? -10 : -4, big ? 5 : 3, 0x8a8a8a); if (big) g.box(-3, 2, -1, -3, 6, 2, 0x8a1a1a); else g.box(-3, -1, -1, -3, 1, 1, 0xa0a0a0); return g.geometry(); }), mat));
    if (sp.shieldR) { const r = new THREE.Mesh(lHand.children[lHand.children.length - 1].geometry, mat); r.rotation.y = Math.PI; rHand.add(r); } // the same shield on the right arm, facing out
  }
  root.userData.rig = { body, hips, torso, head, armL, armR, legL, legR, lHand, rHand, legLen, scale, kind: 'humanoid' };
  if (sp.bigArm) armR.scale.setScalar(sp.bigArm);
  root.userData.weapon = sp.weapon || 'none'; root.userData.metal = sp.metal; root.userData.spec = sp;
  root.userData.shield = !!sp.shield;
  root.userData.mat = mat;
  root.userData.height = (legLen + torsoH + 7) * S * scale;
  addShadow(root, 0.42 * scale);
  return root;
}

// A dragon you play, or one of your people who is one (data/races.js frost_dragon): the frost dragons' own body
// (render/beasts.js) in the colours and horns chosen at creation, a young one's size growing with its levels. A
// magical beast likewise, in its own body, with the armour it wears drawn as barding in that armour's colours.
export function dragonModel(look = {}, o = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (look.grand && !DETAILED) look = { ...look, grand: 0 }; // a Dragon Lord's greater body is a Detailed model; off, the young one's
  const A = look.barding ? ARMOR[look.barding] || ARMOR.leather : null;
  const B = buildBeastRace(A ? { ...look, barding: { body: look.armorCol ?? A.body, trim: A.trim } } : { ...look, barding: null }, { scale: o.scale || 0.42 }, mat);
  const root = new THREE.Group(); root.add(B.body);
  root.userData.rig = B.rig; root.userData.mat = mat; root.userData.height = B.height; root.userData.weapon = 'none';
  addShadow(root, B.shadow);
  return root;
}
// A tortoise with a house on its back (render/beasts.js): it does not rear, and it does not roll over. It draws its head
// and its feet into the shell and comes down to the ground (u.tucked: in his shell, or lying still for good), puts its
// neck out (u.neckOut), and to strike it only leans its weight forward, or sits down.
function settleHeavy(R, u, dt, t, lying, moving, ph, act, ap) {
  const K = (u.settled ||= { in: 0, out: 0, head: R.head.position.clone(), legs: R.legs.map((l) => l.position.clone()) }), ease = (k, to, v) => k + (to - k) * Math.min(1, dt * v);
  K.in = ease(K.in, lying || u.tucked ? 1 : 0, 5); K.out = ease(K.out, u.neckOut && !lying && !u.tucked ? 1 : 0, 2.5);
  const hit = act && act.type !== 'stagger' && act.type !== 'dodge' ? Math.sin(ap * Math.PI) : 0, sit = act?.type === 'smash' || act?.type === 'slam' ? hit : 0;
  const down = Math.max(K.in * 0.8, sit * 0.7) * (R.legH || 0.3) / R.body.scale.y, S = R.unit;
  R.head.position.copy(K.head); R.head.position.z += (-15 * K.in + 5 * K.out + 5 * (hit - sit)) * S; R.head.position.y += (-2 * K.in + 5 * K.out) * S;
  R.head.rotation.x = K.in * 0.12 + (1 - K.in) * (-0.28 * K.out + Math.sin(t * 0.9) * 0.05 + hit * 0.18); R.head.rotation.y = (1 - K.in) * Math.sin(t * 0.55) * (0.12 + 0.35 * K.out);
  R.legs.forEach((l, i) => { l.position.copy(K.legs[i]); l.position.y += down; l.position.x *= 1 - 0.3 * K.in; l.position.z *= 1 - 0.2 * K.in; if (K.in > 0.5) { l.rotation.x = 0; if (R.shins?.[i]) R.shins[i].rotation.x = 0; } });
  R.body.position.set(0, -down * R.body.scale.y + (moving ? Math.abs(Math.sin(ph)) * 0.02 : 0), 0);
  R.body.rotation.x = act?.type === 'stagger' ? Math.sin(ap * Math.PI) * 0.05 : (hit - sit) * 0.05; R.body.rotation.z = moving ? Math.sin(ph) * 0.025 : 0;
}
// Four-legged creatures (and the six-legged, rigged on four). type: wolf | boar | hamster | soul_eater | horse | roach | roach_king | frost_dragon | skeletal_dragon
export function quadruped(type, o = {}) {
  if (DETAILED && !o.color) {
    try {
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const B = buildBeast(type, o, mat);
      if (B) {
        const root = new THREE.Group(); root.add(B.body);
        root.userData.rig = B.rig; root.userData.mat = mat; root.userData.height = B.height;
        addShadow(root, B.shadow);
        return root;
      }
    } catch (e) { console.warn('detailed beast failed, using the blocky one', e); }
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const def = {
    wolf: { c: 0x6a6a70, c2: 0x8a8a90, bw: 6, bh: 6, bl: 14, leg: 7, head: [6, 5, 7], scale: 1, tail: 0x5a5a60 },
    dire_wolf: { c: 0x3a3a40, c2: 0x5a5a60, bw: 8, bh: 8, bl: 18, leg: 9, head: [7, 6, 8], scale: 1.1, tail: 0x2a2a30 },
    boar: { c: 0x5a3a28, c2: 0x7a5a40, bw: 9, bh: 9, bl: 15, leg: 5, head: [7, 7, 7], scale: 1, tusk: true },
    hamster: { c: 0xd8c8b0, c2: 0x9a7a58, bw: 22, bh: 18, bl: 26, leg: 4, head: [16, 13, 12], scale: 1.4, hamster: true },
    soul_eater: { c: 0x2a2a30, c2: 0xddd6c3, bw: 8, bh: 9, bl: 20, leg: 14, head: [5, 7, 9], scale: 1.3, bony: true },
    forest_bear: { c: 0x5a3c26, c2: 0x6e4e34, bw: 13, bh: 13, bl: 20, leg: 6, head: [9, 8, 9], scale: 1.2, tail: 0x38241a },
    star_beast: { c: 0x26305e, c2: 0x5a70b0, bw: 13, bh: 13, bl: 20, leg: 6, head: [9, 8, 9], scale: 1.15, tail: 0x181e44 },
    spirit_stag: { c: 0x9ac4c8, c2: 0xd4ecec, bw: 7, bh: 8, bl: 18, leg: 13, head: [5, 6, 8], scale: 1.25, tail: 0xd4ecec },
    divine_dog: { c: (o.variant ?? o.look?.variant) ? 0x1c1c20 : 0xe8eaf0, c2: (o.variant ?? o.look?.variant) ? 0x2b2b31 : 0xffffff, bw: 6, bh: 7, bl: 16, leg: 10, head: [6, 6, 8], scale: 1.15, tail: (o.variant ?? o.look?.variant) ? 0x131317 : 0xdfe3ec },
    horse: { c: 0x6a4a30, c2: 0x3a2a1a, bw: 8, bh: 9, bl: 20, leg: 13, head: [5, 7, 9], scale: 1.25, tail: 0x2a1a10 },
    house_tortoise: { c: 0x8a6e34, c2: 0x7c8058, bw: 26, bh: 18, bl: 32, leg: 7, head: [9, 8, 12], scale: 1.5, tail: 0x7c8058 },
    roach: { c: 0x5a3218, c2: 0x8a5a34, bw: 7, bh: 3, bl: 14, leg: 2, head: [4, 3, 3], scale: 0.75 },
    roach_king: { c: 0x2a1a12, c2: 0x4a2a18, bw: 7, bh: 3, bl: 14, leg: 2, head: [4, 3, 3], scale: 1.5 },
    frost_dragon: { c: 0xb9d3e3, c2: 0xeef4f7, bw: 10, bh: 9, bl: 24, leg: 11, head: [6, 6, 11], scale: 1.8 }, // (it had none: with Detailed models off a frost dragon failed to build)
    skeletal_dragon: { c: 0xdcd4c0, c2: 0x8a826e, bw: 10, bh: 9, bl: 26, leg: 12, head: [6, 6, 11], scale: 2, bony: true },
    platinum_dragon: { c: 0xd9dcd6, c2: 0xa8a88e, bw: 11, bh: 10, bl: 27, leg: 12, head: [7, 7, 12], scale: 2.1 },
    sebas_dragon: { c: 0x6e7478, c2: 0xc9ccc8, bw: 11, bh: 10, bl: 26, leg: 12, head: [7, 7, 12], scale: 2 },
  }[type] || {};
  if (type === 'horse') Object.assign(def, horseBlocks(o.variant) || {}); // (the stables' other kinds, in their own colours)
  const c = o.color || def.c;
  const g = (part, fn, ox, oy, oz) => new THREE.Mesh(cached('q' + type + part + c, () => fn().geometry(ox, oy, oz)), mat);
  const torso = new THREE.Group(); torso.position.y = def.leg * S; body.add(torso);
  torso.add(g('body', () => {
    const q = new Grid();
    if (def.hamster) { for (let x = -11; x <= 11; x++) for (let y = 0; y <= 18; y++) for (let z = -13; z <= 13; z++) { const d = (x * x) / 121 + ((y - 9) * (y - 9)) / 81 + (z * z) / 169; if (d < 1) q.set(x, y, z, y > 11 || Math.abs(x) > 6 ? c : def.c2); } return q; }
    q.box(-def.bw / 2, 0, -def.bl / 2, def.bw / 2 - 1, def.bh - 1, def.bl / 2 - 1, c);
    q.box(-def.bw / 2 + 1, 0, -def.bl / 2 + 1, def.bw / 2 - 2, 0, def.bl / 2 - 2, def.c2);
    if (def.bony) for (let z = -def.bl / 2 + 1; z < def.bl / 2 - 1; z += 2) q.box(-def.bw / 2, 2, z, def.bw / 2 - 1, def.bh - 1, z, def.c2);
    return q;
  }, 0, 0, 0));
  const head = new THREE.Group();
  const [hw, hh, hl] = def.head;
  head.position.set(0, def.hamster ? 10 * S : (def.bh - 2) * S, (def.hamster ? 10 : def.bl / 2) * S);
  head.add(g('head', () => {
    const q = new Grid();
    q.box(-hw / 2, 0, 0, hw / 2 - 1, hh - 1, hl - 1, c);
    q.set(-hw / 2 + 1, hh - 2, hl - 1, def.bony ? 0xff3020 : 0x101010).set(hw / 2 - 2, hh - 2, hl - 1, def.bony ? 0xff3020 : 0x101010);
    if (def.hamster) { q.box(-hw / 2 + 2, hh - 6, hl, -hw / 2 + 4, hh - 4, hl, 0x101010).box(hw / 2 - 5, hh - 6, hl, hw / 2 - 3, hh - 4, hl, 0x101010).box(-1, 1, hl, 0, 3, hl + 1, 0xf0d0c0).box(-hw / 2, hh, 4, -hw / 2 + 2, hh + 2, 6, c).box(hw / 2 - 3, hh, 4, hw / 2 - 1, hh + 2, 6, c); }
    else { q.box(-1, 0, hl, 0, 2, hl + 2, c).set(-1, 1, hl + 2, 0x101010); q.box(-hw / 2, hh, 1, -hw / 2, hh + 1, 2, c).box(hw / 2 - 1, hh, 1, hw / 2 - 1, hh + 1, 2, c); }
    if (def.tusk) q.set(-2, 0, hl + 1, 0xf0e8d0).set(1, 0, hl + 1, 0xf0e8d0).set(-2, 1, hl + 1, 0xf0e8d0).set(1, 1, hl + 1, 0xf0e8d0);
    return q;
  }, 0, 0, 0));
  torso.add(head);
  const legs = [];
  const lx = def.hamster ? 7 : def.bw / 2 - 1.5, lz = def.hamster ? 8 : def.bl / 2 - 2;
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1], ...(def.eight ? [[-1, 0.45], [1, 0.45], [-1, -0.45], [1, -0.45]] : [])]) {
    const leg = new THREE.Group(); leg.position.set(sx * lx * S, def.leg * S + (def.hamster ? 2 * S : 0), sz * lz * S);
    leg.add(g('leg', () => new Grid().box(0, 0, 0, 1, def.leg - 1, 1, def.bony ? def.c2 : shade(c, 0.85)).box(0, 0, 0, 1, 0, 2, def.bony ? def.c2 : 0x2a2420), -1, -def.leg, -1));
    body.add(leg); legs.push(leg);
  }
  let tail = null;
  if (def.tail || def.hamster) {
    tail = new THREE.Group(); tail.position.set(0, (def.hamster ? 6 : def.bh - 1) * S, -(def.hamster ? 13 : def.bl / 2) * S);
    tail.add(g('tail', () => { const q = new Grid(); const n = def.hamster ? 30 : 8; for (let i = 0; i < n; i++) q.box(0, -Math.floor(i / 3) + (def.hamster ? Math.round(Math.sin(i / 3) * 2) : 0), -i, 1, -Math.floor(i / 3) + 1, -i, def.hamster ? 0x9a8a70 : def.tail); if (def.hamster) q.box(-1, -10, -30, 2, -8, -28, 0x7a6a50); return q; }, 0, 0, 0));
    torso.add(tail);
  }
  body.scale.setScalar((def.scale || 1) * (o.scale || 1));
  const k = (def.scale || 1) * (o.scale || 1);
  root.userData.rig = { body, torso, head, legs, tail, kind: 'quad', ...(def.eight ? { legs: legs.slice(0, 4), legs2: legs.slice(4) } : {}), lieY: (def.hamster ? 11 : def.bw / 2) * S * k, lieX: (def.hamster ? 9 : def.leg + def.bh / 2) * S * k };
  root.userData.mat = mat;
  root.userData.height = (def.leg + def.bh + 4) * S * k;
  addShadow(root, (def.hamster ? 1.6 : 0.6) * (def.scale || 1));
  return root;
}

// Trap Trick's black cat, from her own game (tt/cast.js CAST.beasts.cat: her 2.4 cm voxels, a jointed body, head, jaw,
// two-part legs and a three-part tail; the wine collar, the bell, the white bib, feet and tail tip). Its meshes are
// built once for each colour look and shared; each cat has its own materials (a hit flash or a fade is its own). It is
// drawn a little larger than life (k), to be seen on the battle grid, and moves as a four-legged beast ('quad').
const TT_CAT = new Map();
function ttCat(o = {}) {
  const key = LOOK.vivid ? 'v' : 'l';
  let R = TT_CAT.get(key);
  if (!R) { R = CAST.beasts.cat().build(); TT_CAT.set(key, R); }
  const k = 1.3 * (o.scale || 1), s = R.scale;
  const mat = R.mat.clone(), gmat = R.gmat.clone(), inner = R.root.clone(true);
  inner.traverse((m) => { if (m.material === R.mat) m.material = mat; else if (m.material === R.gmat) m.material = gmat; });
  const P = (n) => inner.getObjectByName(n);
  const body = new THREE.Group(); body.add(inner); body.scale.setScalar(k);
  const root = new THREE.Group(); root.add(body);
  root.userData.rig = {
    body, torso: P('body'), head: P('head'), jaw: P('jaw'), tail: P('tail1'), tails: [P('tail1'), P('tail2'), P('tail3')],
    legs: ['FL', 'FR', 'BL', 'BR'].map((n) => P('up' + n)), shins: ['FL', 'FR', 'BL', 'BR'].map((n) => P('lo' + n)),
    kind: 'quad', cat: true, lieY: 3.2 * s * k, lieX: 8 * s * k, legH: 8 * s * k,
  };
  root.userData.mat = mat; root.userData.farMats = [gmat];
  root.userData.height = 17 * s * k;
  addShadow(root, 0.32 * k);
  return root;
}

// A towering horror for the Katze Plains event (Dark Young): the detailed one (horror.js), or a blocky stand-in.
export function horror(scale = 6) {
  if (DETAILED) {
    try {
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const B = buildHorror({ scale: scale / 6 }, mat);
      const root = new THREE.Group(); root.add(B.body);
      root.userData.rig = B.rig; root.userData.mat = mat; root.userData.height = B.height;
      addShadow(root, B.shadow);
      return root;
    } catch (e) { console.warn('detailed horror failed, using the blocky one', e); }
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const root = new THREE.Group();
  const g = new Grid();
  for (let y = 0; y < 26; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
    const r = 6 - Math.abs(y - 14) * 0.35;
    if (x * x + z * z < r * r && y > 8) g.set(x, y, z, (x + y + z) % 5 ? 0x141018 : 0x2a1a2a);
  }
  for (const [sx, sz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) g.box(sx, 0, sz, sx + 1, 9, sz + 1, 0x1a141c);
  for (let t = 0; t < 8; t++) { const a = (t / 8) * Math.PI * 2; for (let i = 0; i < 10; i++) g.set(Math.round(Math.cos(a) * (6 + i * 0.6)), 22 + Math.round(Math.sin(i * 0.8) * 2) - (i >> 2), Math.round(Math.sin(a) * (6 + i * 0.6)), 0x1a1020); }
  for (let i = 0; i < 12; i++) g.set(Math.round(Math.cos(i) * 5), 16 + (i % 6), Math.round(Math.sin(i) * 5), 0xff3020);
  root.add(new THREE.Mesh(g.geometry(), mat));
  root.scale.setScalar(scale);
  root.userData.rig = { kind: 'static', body: root.children[0] };
  root.userData.mat = mat;
  root.userData.height = 26 * S * scale;
  return root;
}

// The things on a guardian's field (rpg/bossrules.js): its bells, powder kegs, signal beacons, red scarecrows and the
// Sundered King's burning crown. All this game's own.
const VX_KEYHOLE = 0xffe8a0;
const FIELD_PROPS = {
  prop_bell: (g) => {
    const wood = 0x4a3420, bronze = 0xb08a3a, dark = 0x7a5a24;
    g.box(-8, 0, -1, -7, 25, 1, wood).box(7, 0, -1, 8, 25, 1, wood).box(-8, 24, -1, 8, 26, 1, wood).box(-9, 0, -3, -6, 1, 3, wood).box(6, 0, -3, 9, 1, 3, wood);
    for (let y = 8; y <= 22; y++) { const r = y > 19 ? 2 : Math.round(2 + (19 - y) * 0.36); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1 && (y >= 21 || x * x + z * z >= (r - 1) * (r - 1))) g.set(x, y, z, y === 8 || y === 9 ? dark : bronze); }
    g.box(0, 23, 0, 0, 23, 0, dark).box(0, 7, 0, 0, 10, 0, 0x5a4a3a);
    return { h: 27, shadow: 0.7 };
  },
  prop_keg: (g) => {
    const wood = 0x6a4a2a, hoop = 0x3a3a3e;
    for (let y = 0; y <= 12; y++) { const r = y === 0 || y === 12 ? 4 : y < 3 || y > 9 ? 5 : 6; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r) g.set(x, y, z, y === 2 || y === 10 ? hoop : (x + z) % 3 ? wood : 0x5a3a20); }
    g.box(-1, 13, -1, 1, 13, 1, 0x2a2a2a).box(0, 14, 0, 0, 15, 0, 0xd8c8a0).box(-2, 5, 6, 2, 7, 6, 0xd8d0b8); // a fuse, and a pale label
    return { h: 16, shadow: 0.5 };
  },
  // Mother Ninepins' balls (rpg/gunrules.js): black iron, polished, with three holes for a very large hand
  prop_bowl: (g) => {
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) for (let z = -10; z <= 10; z++) { const q = Math.hypot(x, y, z); if (q <= 10.2 && q > 8) g.set(x, y + 10, z, x < -2 && y > 5 && z > 2 ? 0xaab4c4 : y > 4 ? 0x565c68 : y < -5 ? 0x24262c : Math.abs(y - x * 0.4) < 0.8 ? 0xb08a3a : 0x3a3e48); }
    for (const [x, z] of [[-2, 4], [2, 4], [0, 7]]) for (let y = 14; y <= 20; y++) g.set(x, y, z, y < 17 ? 0x0c0c10 : null);
    return { h: 21, shadow: 0.7, roll: true };
  },
  // the Hart Royal's trophies (game/siteprops.js): a rail on two posts, twelve pegs, eleven hats, and nobody under them
  prop_hats: (g) => {
    const W = 0x5a4026, D = 0x3e2a18, L = 0x7a5a38;
    for (const x of [-37, 36]) { g.box(x, 0, -1, x + 1, 30, 0, W).box(x - 1, 0, -2, x + 2, 1, 1, D); }
    g.box(-39, 26, -1, 39, 28, 0, W).box(-39, 28, -1, 39, 28, 0, L);
    // [the crown's colour, the brim's, the band's, how high, how wide the brim, a feather]
    const H = [[0x6a1a2a, 0x54121e, 0xd4a84a, 5, 3, 0xf0ead8], [0x4a4a32, 0x3a3a26, 0x2a2a1a, 3, 3], [0x2a4a2e, 0x1e3822, 0x8a6a3a, 4, 2, 0xc8402a], [0x1c1c20, 0x141418, 0x8a1a2a, 6, 2],
      [0x8a6a44, 0x74572f, 0x3a2a1a, 3, 3], [0xc8b48a, 0xb09a70, 0x5a4026, 3, 3], [0x243a5e, 0x1a2c48, 0xd4a84a, 4, 2, 0x8ac0e8], [0x5a3a22, 0x4a2e1a, 0x2a1a10, 4, 3], [0x3a3a40, 0x2c2c30, 0xa8a8b0, 4, 2],
      [0x2a4a2e, 0x1e3822, 0xd4a84a, 3, 2, 0xf4c040], [0x7a2a4a, 0x601e38, 0xe8d8b0, 2, 2]];
    for (let i = 0; i < 12; i++) {
      const cx = Math.round(-33 + i * 6), y = 26, h = H[i]; g.box(cx, y, 1, cx, y, 3, L); if (!h) continue;
      const [c, b, band, n, r, f] = h, small = i === 10 || i === 9 ? 1 : 0, w = 2 - small;
      for (let x = -r; x <= r; x++) for (let z = 0; z <= r * 2; z++) if (x * x + (z - r) * (z - r) <= r * r + 1) g.set(cx + x, y - 1, 1 + z, b);
      g.box(cx - w + (w > 1 ? 1 : 0), y, 2, cx + w - (w > 1 ? 1 : 0), y + n, 2 + w + 1, c).box(cx - 1, y, 2, cx + 1, y, 2 + w + 1, band);
      if (n > 3) g.set(cx, y + n, 3, b);
      if (f) g.box(cx + 1, y, 4, cx + 1, y + n + 2, 4, f);
    }
    return { h: 34, shadow: 1.4 };
  },
  // the Doorkeeper's door: green, with a brass knocker, in a frame that nothing holds up
  prop_door: (g) => {
    const DR = 0x1e5a44, DL = 0x2e7a5e, DD = 0x123a2c, FR = 0x4a3420, BR = 0xd4a84a;
    g.box(-13, 0, -3, 13, 1, 5, 0x8a8a90).box(-12, 2, -1, -10, 40, 2, FR).box(10, 2, -1, 12, 40, 2, FR).box(-13, 40, -2, 13, 43, 3, FR).box(-14, 44, -2, 14, 44, 3, 0x6a4c30);
    g.box(-9, 2, 0, 9, 39, 1, DR);
    for (const [y0, y1] of [[5, 17], [21, 36]]) for (const x of [-7, 2]) { g.box(x, y0, 2, x + 5, y1, 2, DL).box(x + 1, y0 + 1, 2, x + 4, y1 - 1, 2, DD).box(x, y0, -1, x + 5, y1, -1, DL).box(x + 1, y0 + 1, -1, x + 4, y1 - 1, -1, DD); }
    g.box(-1, 26, 2, 1, 27, 3, BR).box(-2, 22, 3, -2, 26, 3, BR).box(2, 22, 3, 2, 26, 3, BR).box(-1, 21, 3, 1, 21, 3, BR); // the knocker
    g.box(7, 18, 2, 8, 19, 3, BR).box(7, 15, 2, 7, 16, 2, VX_KEYHOLE).box(-5, 41, 4, 5, 42, 4, BR).box(-8, 0, 6, 8, 0, 14, 0x9a7a4a).box(-6, 0, 8, 6, 0, 8, 0x5a3a20); // handle, keyhole, a number plate, a mat
    return { h: 45, shadow: 0.8 };
  },
  prop_beacon: (g) => {
    const iron = 0x2e2c2a, coal = 0x3a1a10;
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) g.box(x, 0, z, x, 14, z, iron);
    g.box(-5, 14, -5, 5, 15, 5, iron).box(-6, 16, -6, 6, 19, 6, iron).box(-5, 17, -5, 5, 19, 5, null).box(-5, 16, -5, 5, 16, 5, coal);
    for (let i = 0; i < 40; i++) { const x = ((i * 7) % 11) - 5, z = ((i * 5) % 11) - 5, y = 17 + ((i * 3) % 5); if (x * x + z * z < 26 - (y - 17) * 4) g.set(x, y, z, [0xff6a1a, 0xffb040, 0xffd070, 0xff3a10][i % 4]); }
    return { h: 24, shadow: 0.6 };
  },
  prop_scarecrow: (g) => {
    const wood = 0x5a4026, straw = 0xc8a84a, red = 0x8a1a1a, dark = 0x5a0e0e;
    g.box(0, 0, 0, 1, 26, 1, wood).box(-10, 20, 0, 11, 21, 1, wood);
    g.box(-3, 12, -2, 4, 21, 3, red).box(-9, 19, -1, -4, 22, 2, red).box(5, 19, -1, 10, 22, 2, red).box(-3, 12, -2, 4, 12, 3, dark);
    g.box(-11, 18, 0, -10, 20, 1, straw).box(11, 18, 0, 12, 20, 1, straw).box(-2, 9, -1, 3, 11, 2, straw);
    g.box(-2, 22, -2, 3, 27, 3, 0xd8c890).box(-3, 28, -3, 4, 28, 4, 0x3a2a1a).box(-1, 29, -1, 2, 31, 2, 0x3a2a1a);
    g.box(-1, 25, 4, -1, 25, 4, 0x1a1a1a).box(2, 25, 4, 2, 25, 4, 0x1a1a1a).box(-1, 23, 4, 2, 23, 4, dark);
    return { h: 32, shadow: 0.55 };
  },
  prop_crown: (g) => {
    const iron = 0x1e1c22, ember = 0xff6a1a;
    for (let a = 0; a < 32; a++) { const t = (a / 32) * Math.PI * 2, x = Math.round(Math.cos(t) * 6), z = Math.round(Math.sin(t) * 6); g.box(x, 0, z, x, 2, z, iron); if (a % 4 === 0) g.box(x, 3, z, x, a % 8 ? 5 : 7, z, a % 8 ? iron : 0x3a3440); }
    g.box(5, 0, 0, 6, 6, 0, null).box(5, 1, 1, 6, 3, 1, ember); // the crack
    for (let i = 0; i < 18; i++) { const x = ((i * 5) % 9) - 4, z = ((i * 7) % 9) - 4; g.set(x, 1 + (i % 4), z, [ember, 0xffb040, 0xffd070][i % 3]); }
    return { h: 10, shadow: 0.35, hover: 1.2, spin: true };
  },
};
function fieldProp(name) {
  const g = new Grid(), d = FIELD_PROPS[name](g);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const root = new THREE.Group(), body = new THREE.Group();
  body.add(new THREE.Mesh(g.geometry(), mat));
  body.position.y = d.hover || 0;
  root.add(body);
  if (d.roll) { body.children[0].position.y = -10.5 * S; body.position.y = 10.5 * S; } // (it turns about its middle)
  root.userData.rig = { kind: 'prop', body, spin: !!d.spin, hover: d.hover || 0, roll: d.roll ? 10.5 * S : 0 };
  root.userData.mat = mat;
  root.userData.height = d.h * S + (d.hover || 0);
  addShadow(root, d.shadow);
  return root;
}

// What a class skill calls up (render/called_models.js): the same with Detailed models off, for they have no plainer body.
function called(name, o) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const B = buildCalled(name, { scale: o.scale || o.look?.scale }, mat), root = new THREE.Group();
  root.add(B.body);
  if (B.opacity) mat.userData.opacity = B.opacity;
  root.userData.rig = B.rig; root.userData.mat = mat; root.userData.height = B.height;
  addShadow(root, B.shadow);
  return root;
}

let shadowGeo = null, shadowMat = null;
function addShadow(root, r) {
  if (!shadowGeo) { shadowGeo = new THREE.CircleGeometry(1, 16); shadowGeo.rotateX(-Math.PI / 2); shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }); }
  const s = new THREE.Mesh(shadowGeo, shadowMat);
  s.scale.setScalar(r); s.position.y = 0.03; s.renderOrder = 1;
  root.add(s);
  root.userData.shadow = s;
}

// Procedural animation. state: idle | walk | run | attack | cast | hit | dead | sleep | sit | swim
// The walk in a long skirt, by what it covers (people.js skirtK): the swing of the thigh (walking, running), the knee's
// fold as a share of it, and how far the skirt swells sideways (sx) and front to back (sz) at the full stride
export const SKIRT_STEP = {
  long: { amp: [0.25, 0.3], knee: 0.45, sx: [0.05, 0.12], sz: [0.2, 0.45] },
  dress: { amp: [0.35, 0.4], knee: 0.8, sx: [0.08, 0.1], sz: [0.35, 0.45] },
};
// A long skirt on someone sitting down: the cloth goes along the thighs and falls from the knees, instead of the legs
// coming out through the front of it. Bent once for each skirt and kept beside it.
const LAPS = new WeakMap(), LAP_TURN = 1.4;
function lapOf(mesh, top, thigh) {
  const g = mesh.geometry, key = Math.round(thigh * 1000);
  if (LAPS.get(g)?.key === key) return LAPS.get(g).lap;
  const lap = g.clone(), P = lap.attributes.position, step = 0.01, path = [];
  const ease = (v, a, b) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  // the line the cloth follows, by how far below the hip it is: [y, z, turn] every centimetre
  for (let i = 0, y = 0, z = 0; i <= 120; i++) {
    const d = i * step - 0.1, turn = LAP_TURN * (ease(d, -0.06, 0.08) - ease(d, thigh - 0.06, thigh + 0.08));
    path.push([y, z, turn]); y -= Math.cos(turn) * step; z += Math.sin(turn) * step;
  }
  const y0 = path[10][0], z0 = path[10][1];
  for (let i = 0; i < P.count; i++) {
    const d = top - (P.getY(i) + mesh.position.y);
    if (d <= -0.1) continue;
    const at = Math.min(119, (d + 0.1) / step), k = Math.floor(at), f = at - k, a = path[k], b = path[k + 1], turn = a[2] + (b[2] - a[2]) * f;
    const over = ease(d, 0, 0.25), n = (P.getZ(i) + mesh.position.z) * (1 - 0.12 * over) + 0.05 * over; // (over the knees and the shins, not round them)
    P.setY(i, top + a[0] + (b[0] - a[0]) * f - y0 + n * Math.sin(turn) - mesh.position.y);
    P.setZ(i, a[1] + (b[1] - a[1]) * f - z0 + n * Math.cos(turn) - mesh.position.z);
  }
  P.needsUpdate = true; lap.computeBoundingBox(); lap.computeBoundingSphere();
  if (lap.attributes.normal && !lap.index) lap.computeVertexNormals();
  g.addEventListener('dispose', () => lap.dispose());
  LAPS.set(g, { key, lap });
  return lap;
}
// A long cloak behind someone sitting: what would hang through the floor lies along it behind them instead.
const TRAILS = new WeakMap();
function trailOf(mesh, floor) {
  const g = mesh.geometry, key = Math.round(floor * 1000);
  if (TRAILS.get(g)?.key === key) return TRAILS.get(g).laid;
  const laid = g.clone(), P = laid.attributes.position, sy = mesh.scale.y || 1, sz = mesh.scale.z || 1;
  for (let i = 0; i < P.count; i++) {
    const under = floor + 0.02 - (P.getY(i) * sy + mesh.position.y);
    if (under <= 0) continue;
    P.setY(i, (floor + 0.02 - under * 0.06 - mesh.position.y) / sy); P.setZ(i, P.getZ(i) - under * 0.95 / sz);
  }
  P.needsUpdate = true; laid.computeBoundingBox(); laid.computeBoundingSphere();
  if (laid.attributes.normal && !laid.index) laid.computeVertexNormals();
  g.addEventListener('dispose', () => laid.dispose());
  TRAILS.set(g, { key, laid });
  return laid;
}
function sitTrail(R, seated) {
  if (!!R.trailed === seated || !R.shinL) return;
  R.trailed = seated;
  const m = R.trail;
  if (!seated) { if (m.userData.hang) { m.geometry = m.userData.hang; m.userData.hang = null; } return; }
  // (sitting, the thighs lie level and the shins stand: the floor is a shin's length under the hip)
  let thigh = 0; for (let o = R.shinL; o && o !== R.legL; o = o.parent) thigh -= o.position.y;
  m.userData.hang = m.geometry; m.geometry = trailOf(m, R.legL.position.y - (R.legLen * S - thigh) - R.torso.position.y);
}
function sitSkirt(R, seated) {
  if (!!R.lapped === seated || !R.shinL) return;
  R.lapped = seated;
  let thigh = 0; for (let o = R.shinL; o && o !== R.legL; o = o.parent) thigh -= o.position.y;
  const top = R.legL.position.y - R.skirt.position.y;
  R.skirt.traverse((m) => {
    if (!m.isMesh) return;
    if (seated) { m.userData.hang = m.geometry; m.geometry = lapOf(m, top, thigh); } else if (m.userData.hang) { m.geometry = m.userData.hang; m.userData.hang = null; }
  });
}
// what each of these is carried and swung like
const HELD_AS = { banner: 'spear', twin_dagger: 'dagger', javelin: 'spear', scythe: 'halberd', orb: 'flask', grimoire: 'flask', revolver: 'pistol', ...Object.fromEntries([...LONG_GUNS].map((k) => [k, 'gun'])) };
// A long coat split to walk in (render/hellsing.js): four skirts, each hung from the belt. The leg inside one pushes it out
// before it or behind; at a run they stream; sat down, the front ones lie over the thighs and the back ones behind the seat.
// In Eclipse Form they lift by themselves.
function swingFlaps(R, u, t, state, sat, lying, go) {
  const wild = u.eclipse ? 1 : 0;
  for (const f of R.flaps) {
    const leg = (f.s < 0) === (R.armL.parent.position.x < 0) ? R.legL : R.legR, a = leg.rotation.x, i = f.s * 1.3 + (f.back ? 2 : 0);
    let x = f.back ? Math.max(0, a) * 0.92 + 0.05 + go * 0.3 : Math.min(0, a) * 0.95 - 0.02;
    if (sat) x = f.back ? (state === 'ride' ? 0.55 : 0.95) : a * 0.93;
    else if (state === 'kneel') x = f.back ? 0.75 : Math.min(-0.2, a * 0.9);
    else if (lying) x = f.back ? 0 : -0.05;
    else x += Math.sin(t * (go ? 9 : 1.6) + i) * (0.02 + go * 0.05) + (wild ? (f.back ? 0.62 : -0.34) + Math.sin(t * 6 + i) * 0.1 : 0);
    f.g.rotation.x += (x - f.g.rotation.x) * 0.35;
    f.g.rotation.z = f.s * (0.02 + (wild ? 0.2 + Math.sin(t * 4.3 + i) * 0.06 : 0) + (sat ? 0.05 : go * 0.05));
  }
}
// A horse at full stretch (u.gallop: game/entities.js updateHorse): the forelegs reach out together while the hind legs
// drive back, then all four gather under it, one of each pair a beat ahead; off the ground (u.air) it holds the leap.
function gallop(R, u, t) {
  const ph = t * 13;
  const set = (legs, shins, late) => legs.forEach((l, i) => {
    const q = ph - late - (i & 1 ? 0.55 : 0), s = i < 2 ? 1 : -1; // (hind legs the other way about)
    if (u.air) { l.rotation.x = i < 2 ? -0.75 - (i & 1) * 0.15 : 0.55 + (i & 1) * 0.15; if (shins?.[i]) shins[i].rotation.x = i < 2 ? 1.1 : 0.35; return; }
    l.rotation.x = s * Math.sin(q) * (i < 2 ? 0.95 : 0.85) - (i < 2 ? 0.08 : -0.08);
    if (shins?.[i]) shins[i].rotation.x = Math.max(0, -s * Math.cos(q)) * (i < 2 ? 1.45 : 1.1);
  });
  set(R.legs, R.shins, 0); if (R.legs2) set(R.legs2, R.shins2, 0.8);
  R.body.rotation.x = u.air ? -0.1 : Math.sin(ph + 0.5) * 0.055; R.body.rotation.z = 0;
  R.body.position.set(0, u.air ? 0.04 : 0.05 + 0.05 * Math.cos(ph * 2 - 0.4), 0);
  R.head.rotation.x = u.air ? 0.05 : 0.16 - Math.sin(ph + 0.5) * 0.13; // the neck driving
  if (R.jaw) R.jaw.rotation.x = 0.1;
  if (R.tail) { R.tail.rotation.x = (R.flows ? 0.2 : 0.85) + Math.sin(ph) * 0.1; R.tail.rotation.y = Math.sin(t * 6) * 0.15; } // streaming out behind
}
// A winged horse's wings (render/steeds.js): held up over its back, laid back a little at a gallop, spread to glide, and
// one great beat each time it takes to the air again (u.beatAt, a moment on performance.now()).
function flap(R, u, t, state, lying) {
  const since = u.beatAt ? (performance.now() - u.beatAt) / 1000 : 9, fast = state === 'run';
  let up = 1.05 + Math.sin(t * 1.6) * 0.05, back = 0.35, tip = 0.35;
  if (lying) { up = 0.2; back = 1; tip = 0.1; }
  else if (since < 0.6) { const q = since / 0.6; up = 0.25 - Math.sin(q * Math.PI) * 0.95 + (1 - q) * 0.4; back = 0.1; tip = -0.25 + Math.sin(q * Math.PI * 1.5) * 0.45; }
  else if (u.air) { up = 0.2 + Math.sin(t * 3) * 0.07; back = 0.12; tip = 0.12 + Math.sin(t * 3 - 0.8) * 0.08; }
  else if (fast) { up = 0.85 + Math.sin(t * 13) * 0.07; back = 0.75; tip = 0.3; }
  for (const [a, b, s] of R.wings) { const k = 0.22; a.rotation.z += (s * up - a.rotation.z) * k; a.rotation.y += (s * back - a.rotation.y) * k; b.rotation.z += (s * tip - b.rotation.z) * k; }
}
// Sukuna's second pair of arms, as he was: they carry his two tools and take their part in all he does.
// Each way of holding them: [how far forward, how far out, how the elbow bends, how it turns out, the tool's lean forward, the tool's lean out]
const LOWER = {
  idle: [-0.5, 0.42, -0.95, 0.02, 0.05, 0.1], ready: [-0.45, 0.62, -1.25, 0.34, 0.16, 0.14], sit: [-0.95, 0.3, -0.5, 0.2, 0, 0], hit: [0.35, 0.95, -0.7, 0.5, -0.3, 0.5],
  thrust: [-1.45, 0.12, -0.1, 0.05, 1.45, 0], draw: [0.55, 0.4, -1.7, 0.1, 1.2, 0], swing: [-1.2, -0.1, -0.35, -0.35, 0.9, -0.5], reach: [-1.35, 0.5, -0.3, 0.1, 0.5, 0.3], lift: [-1.1, 1.05, -0.95, 0.9, -0.1, 0.35],
  up: [-2.2, 0.5, -0.7, 0.2, -0.5, 0.2], guard: [-0.95, 0.05, -1.55, -0.35, 0.1, -0.55], down: [-0.7, 0.35, -0.2, 0.1, 1.3, 0.1],
};
const LOWER_ACTS = { // (the times of a blow, as the first pair has them: animate) by hand: on his right the trident, on his left the short staff
  attack: (s) => s < 0 ? [[0.3, 'draw'], [0.52, 'thrust']] : [[0.45, 'guard']], slash: (s) => s < 0 ? [[0.35, 'draw'], [0.62, 'thrust']] : [[0.4, 'draw'], [0.72, 'swing']],
  thrust: (s) => s < 0 ? [[0.33, 'draw'], [0.5, 'thrust'], [0.7, 'thrust']] : [[0.4, 'guard']], smash: () => [[0.42, 'up'], [0.6, 'down']],
  punch: (s) => s < 0 ? [[0.3, 'draw'], [0.45, 'thrust'], [0.75, 'draw']] : [[0.2, 'swing'], [0.5, 'draw'], [0.85, 'swing']], jab: (s) => s < 0 ? [[0.25, 'thrust']] : [[0.5, 'swing']],
  cast: () => [[0.3, 'reach'], [0.75, 'reach']], channel: () => [[0.15, 'reach'], [0.9, 'reach']], raise: () => [[0.3, 'lift'], [0.8, 'lift']], cheer: () => [[0.3, 'lift'], [0.8, 'lift']],
  sweep: () => [[0.3, 'lift'], [0.6, 'swing']], block: () => [[0.2, 'guard'], [0.8, 'guard']], stagger: () => [[0.25, 'hit'], [0.6, 'hit']], dodge: () => [[0.3, 'guard']],
};
const _heldQ = new THREE.Quaternion(), _heldE = new THREE.Euler();
function lowerPair(R, t, dt, state, act) {
  const lying = state === 'dead' || state === 'sleep', rest = LOWER[state === 'hit' ? 'hit' : state === 'sit' || state === 'doze' ? 'sit' : state === 'ready' || state === 'run' ? 'ready' : 'idle'];
  for (const a of R.extraArms) {
    const { joint, elbow, s, held } = a;
    held.visible = !lying && state !== 'sit' && state !== 'doze';
    if (lying) { joint.rotation.set(0, 0, s * 0.7); elbow.rotation.x = 0; a.now = null; continue; } // out along the ground
    let want = rest;
    const way = act && LOWER_ACTS[act.type]?.(s);
    if (way) { // from how he stands to the first of them, on to the next, and back
      const p = act.t / act.dur; let from = [0, rest], to = [1, rest];
      for (const [at, k] of way) { if (at <= p) from = [at, LOWER[k]]; else { to = [at, LOWER[k]]; break; } }
      const q = Math.min(1, Math.max(0, (p - from[0]) / (to[0] - from[0] || 1))), e = q * q * (3 - 2 * q);
      want = rest.map((_, i) => from[1][i] + (to[1][i] - from[1][i]) * e);
    }
    const k = a.now ? 1 - Math.exp(-dt * (way ? 26 : 9)) : 1;
    a.now = a.now ? a.now.map((v, i) => v + (want[i] - v) * k) : [...want];
    const [f, o, b, y, lean, out] = a.now, swing = state === 'run' ? Math.sin(t * 9) * 0.24 * s : state === 'walk' ? Math.sin(t * 7) * 0.14 * s : Math.sin(t * 1.6 + s) * 0.025;
    joint.rotation.set(f + swing, s * y, s * o); elbow.rotation.x = b + Math.sin(t * 1.6 + s * 0.7) * 0.03;
    // what he holds keeps its own lean however the arm is turned
    held.quaternion.copy(joint.quaternion).multiply(elbow.quaternion).invert().multiply(_heldQ.setFromEuler(_heldE.set(lean, 0, -s * out)));
  }
}
export function animate(model, dt, state, speed = 1) {
  const u = model.userData, R = u.rig;
  if (!R) return;
  u.t = (u.t || 0) + dt * speed;
  const t = u.t;
  if (u.act) { u.act.t += dt; if (u.act.t > u.act.dur) u.act = null; }
  const act = u.act;
  if (R.wheel) { // Mahoraga's, and Sukuna's once he has him: an eighth of a turn for every blow he takes
    const w=R.wheel, q=w.userData, hit=u.flash>0;
    if (hit && !q.hit) q.to+=Math.PI/4;
    q.hit=hit; w.rotation.y+=(q.to-w.rotation.y)*Math.min(1,dt*7); w.visible=state!=='dead'&&(state!=='sleep'||!q.worn);
  }
  if (R.extraArms) lowerPair(R, t, dt, state, act);
  if (u.solution) {
    const {gel,hands,reveal}=u.solution;
    gel.visible=reveal || !!act && ['cast','attack','punch','slash','channel'].includes(act.type);
    for (const hand of hands) hand.visible=gel.visible;
    gel.rotation.x=.06*Math.sin(t*4);
  }
  if(u.entoma?.maw.visible)u.entoma.legs.forEach((leg,i)=>{leg.rotation.x=.055*Math.sin(3*t+i)+(act?.dur ? .38*Math.sin(Math.PI*act.t/act.dur):0);});
  if (u.flash > 0) { u.flash -= dt; for (const m of matsOf(model)) { m.emissive.setRGB(Math.max(0, u.flash) * 3, Math.max(0, u.flash) * 0.6, Math.max(0, u.flash) * 0.6); if (u.flash <= 0) m.emissive.setRGB(u.glow?.[0] || 0, u.glow?.[1] || 0, u.glow?.[2] || 0); } }
  if(R.kind==='gel'){
    const moving=state==='walk'||state==='run',jump=moving?Math.abs(Math.sin(t*7)):0;
    const swell=act?Math.sin(Math.PI*act.t/act.dur):0;
    const h=state==='dead' ? .32 : 1+.045*Math.sin(t*4)+(moving ? .45*jump-.22 : 0)+.6*swell;
    const w=1/Math.sqrt(h)+.38*swell;
    R.body.scale.set(w,h,w);
    R.body.position.y=.26*jump;
    R.eyes.scale.y=1+.55*Math.sin(t*2);
    return;
  }
  if (R.kind === 'called') { animateCalled(R, t, dt, state, act); return; }
  if (R.kind === 'static') { R.body.rotation.y = Math.sin(t * 0.3) * 0.2; return; }
  if (R.kind === 'prop') { if (R.spin && state !== 'dead') { R.body.rotation.y = t * 0.8; R.body.position.y = R.hover + Math.sin(t * 2) * 0.08; } else if (state === 'dead') R.body.position.y = Math.max(0, R.body.position.y - dt * 2); return; } // a guardian's bell, keg, beacon, scarecrow or crown
  if (R.kind === 'gate') { animateGate(model, R, t, dt); return; }
  if (R.kind === 'horror') { animateHorror(R, t, dt, state, act); return; }
  const lying = state === 'dead' || state === 'sleep';
  const tgtRot = lying && R.kind !== 'quad' ? -Math.PI / 2 : 0;
  R.body.rotation.x += (tgtRot - R.body.rotation.x) * Math.min(1, dt * (state === 'dead' ? 6 : 3));
  R.body.position.y = lying ? (R.lieY ?? 0.15) : 0;
  if (R.kind === 'quad') {
    // trot: diagonal pairs swing together; a leg coming forward folds at the knee (or hock) to clear the ground
    if (R.wings) flap(R, u, t, state, lying);
    if (u.gallop && state === 'run' && !act) { gallop(R, u, t); return; }
    const run = state === 'run', moving = state === 'walk' || run, ph = t * (run ? 14 : 8), amp = moving ? (run ? 0.7 : 0.45) : 0;
    const sw = Math.sin(ph) * amp, vel = Math.cos(ph);
    R.legs.forEach((l, i) => {
      const sg = i === 0 || i === 3 ? 1 : -1;
      l.rotation.x = lying ? (i < 2 ? -0.5 : 0.45) : sg * sw;
      if (R.shins?.[i]) R.shins[i].rotation.x = lying ? 0.35 : moving ? Math.max(0, -sg * vel) * (run ? 1.1 : 0.75) : 0;
    });
    // an eight-legged horse's second four: the same trot a beat behind, so that no two legs on a side meet
    if (R.legs2) R.legs2.forEach((l, i) => {
      const sg = i === 0 || i === 3 ? 1 : -1;
      l.rotation.x = lying ? (i < 2 ? -0.3 : 0.25) : sg * Math.sin(ph - 0.7) * amp;
      if (R.shins2) R.shins2[i].rotation.x = lying ? 0.35 : moving ? Math.max(0, -sg * Math.cos(ph - 0.7)) * (run ? 1.1 : 0.75) : 0;
    });
    const ap = act ? act.t / act.dur : 0;
    if (R.tail) { R.tail.rotation.y = Math.sin(t * (state === 'ready' ? 5 : 3)) * 0.3; R.tail.rotation.x = run ? 0.3 : lying ? -0.2 : 0; }
    // a cat's tail (Trap Trick's black cat): held up, the tip curled, a slow wave passing down it (a quick one in a fight)
    if (R.tails) R.tails.forEach((p, i) => {
      p.rotation.y = Math.sin(t * (state === 'ready' ? 3.4 : 2) - i * 0.9) * (0.16 + i * 0.1);
      p.rotation.x = lying ? (i ? 0.1 : -0.25) : i === 0 ? 0.55 + (run ? -0.2 : 0) : i === 2 ? 0.45 : 0.15;
    });
    R.head.rotation.x = lying ? 0.3 : act ? -Math.sin(ap * Math.PI) * 0.6 : state === 'ready' ? 0.12 + Math.sin(t * 3) * 0.05 : Math.sin(t * 1.5) * 0.05;
    // the jaw opens to bite, and bares a little in a fight
    if (R.jaw) R.jaw.rotation.x = act && act.type !== 'stagger' && act.type !== 'dodge' ? Math.sin(Math.min(1, ap * 1.6) * Math.PI) * 0.55 : state === 'ready' ? 0.08 : run ? 0.12 : 0;
    // pounce: rear up then drive forward; stagger: rock back
    if (act && !lying) R.body.rotation.x = act.type === 'stagger' ? Math.sin(ap * Math.PI) * 0.25 : act.type === 'dodge' ? 0 : -Math.sin(ap * Math.PI) * 0.3 + (ap < 0.3 ? Math.sin(ap / 0.3 * Math.PI) * 0.25 : 0);
    if (R.heavy) { settleHeavy(R, u, dt, t, lying, moving, ph, act, ap); return; }
    // lying down (asleep or dead): rolled onto its side
    if (lying) {
      R.body.rotation.z += (Math.PI / 2 - R.body.rotation.z) * Math.min(1, dt * (state === 'dead' ? 6 : 3));
      const f = R.body.rotation.z / (Math.PI / 2);
      R.body.position.set((R.lieX || 0) * f, (R.lieY ?? 0.15) * f, 0);
      return;
    }
    // couched on the floor, the head bowed (a dragon that has knelt): forelegs out in front, hind legs folded under
    if (state === 'kneel') {
      R.legs.forEach((l, i) => { l.rotation.x = i < 2 ? -1.35 : -1.1; if (R.shins?.[i]) R.shins[i].rotation.x = i < 2 ? 0.2 : 2.2; });
      R.head.rotation.x = 0.5; if (R.jaw) R.jaw.rotation.x = 0; R.body.rotation.z = 0; R.body.rotation.x = 0;
      R.body.position.set(0, -(R.legH || 0.3) * 0.72, 0);
      return;
    }
    R.body.position.x = 0;
    if (act?.type === 'dodge') R.body.rotation.z = Math.sin(ap * Math.PI) * 0.35 * (act.dir || 1);
    else if (state === 'hit') R.body.rotation.z = Math.sin(t * 30) * 0.05; else R.body.rotation.z = 0;
    R.body.position.y = moving ? Math.abs(Math.sin(ph)) * (run ? 0.03 : 0.012) : state === 'ready' && !act ? Math.sin(t * 2.6) * 0.012 : 0;
    return;
  }
  const moving = state === 'walk' || state === 'run';
  if (u.swords) {
    const armed=state==='dead'?!!u.swords.armed:state==='ready'||state==='hit'||!!act||(moving&&!!u.swords.armed); // (someone who falls keeps hold of it)
    u.swords.armed=armed;
    for(const m of u.swords.travel)m.visible=!armed;
    for(const m of u.swords.combat)m.visible=armed;
  }
  if (u.brain) {
    const drawn = state === 'dead' ? u.brain.sword.visible : !!act || state === 'ready' || state === 'hit' || (u.brain.battle && moving);
    u.brain.sword.visible = drawn;
    u.brain.grip.visible = !drawn;
  }
  if (u.nabe) u.nabe.pony.rotation.x = .05 + (moving ? .18 + .09*Math.sin(8*t) : .035*Math.sin(2*t));
  const f = state === 'run' ? 12 : 7.5;
  // in a skirt to the floor or to mid-calf, shorter steps and a softer knee, and the skirt swells out front and back with
  // each stride, so the legs move inside it and never poke through it (measured: tests/skirt_walk.test.mjs)
  const SK = R.skirt && SKIRT_STEP[R.skirtK], fast = state === 'run' ? 1 : 0;
  const amp = moving ? (SK ? SK.amp[fast] : fast ? 0.85 : 0.55) : 0;
  const sw = Math.sin(t * f) * amp;
  if (SK) { const p = moving ? Math.abs(Math.sin(t * f)) : 0; R.skirt.scale.set(1 + SK.sx[fast] * p, 1, 1 + SK.sz[fast] * p); }
  // in the saddle ('ride'): thighs forward and astride the horse's back, knees bent down its flanks
  const ride = state === 'ride';
  const seated = state === 'sit' || state === 'doze'; // 'doze': asleep sitting up (no bed for them tonight)
  if (R.skirt) sitSkirt(R, seated && !lying);
  if (R.trail) sitTrail(R, seated && !lying);
  R.legL.rotation.x = seated ? -1.4 : ride ? -1.0 : sw;
  R.legR.rotation.x = seated ? -1.4 : ride ? -1.0 : -sw;
  R.legL.rotation.z = ride ? 0.36 * (R.mirror ? -1 : 1) : 0; R.legR.rotation.z = ride ? -0.36 * (R.mirror ? -1 : 1) : 0;
  R.hips.position.y = R.legLen * S * (seated || ride ? 0.55 : 1) + (moving ? Math.abs(Math.cos(t * f)) * 0.03 : Math.sin(t * 2) * 0.004);
  let al = -sw * 0.8, ar = sw * 0.8, alz = 0.06, arz = -0.06, tx = moving ? 0.06 : 0, ty = 0, dip = 0, lean = 0, headX = 0;
  const wpn = (u.brain && !u.brain.sword.visible) || (u.swords?.combat.length && !u.swords.armed) ? 'none' : u.holdAs || HELD_AS[u.weapon] || u.weapon || 'none'; // a standard is carried and swung like a spear; a pair of daggers is a dagger in each hand
  const fists = wpn === 'none' || wpn === 'fist';
  if (state === 'swim') { al = -2.6 + Math.sin(t * 4) * 0.5; ar = -2.6 - Math.sin(t * 4) * 0.5; }
  if (state === 'ready' && !moving) {
    // combat stance: weight low, weapon up, breathing
    const br = Math.sin(t * 2.4);
    dip = 0.035 + br * 0.008; tx = 0.1; ty = Math.sin(t * 0.9) * 0.06;
    if (wpn === 'bow') { al = -0.35; ar = -0.25; }
    else if (wpn === 'gun') { ar = -0.95 + br * 0.02; al = -1.1; } // the musket up at the shoulder, both hands on it
    else if (wpn === 'pistol') { ar = -1.25 + br * 0.03; al = -0.3; alz = 0.15; } // arm out, the pistol levelled at the foe
    else if ((wpn === 'spear' || wpn === 'halberd') && !u.shield) { ar = -0.3 + br * 0.03; al = -0.7; }   // the butt at the hip, the point at the foe
    else if (wpn === 'staff') { ar = (R.staff ? -0.5 : -0.75) + br * 0.03; al = -0.55; arz = -0.15; }
    else if (wpn === 'wand') { ar = -0.6 + br * 0.03; al = -0.3; arz = -0.15; }
    else if (fists) { al = -1.2 + br * 0.04; ar = -1.35 - br * 0.04; alz = -0.35; arz = 0.35; }
    else { ar = -0.6 + br * 0.03; al = u.shield ? -0.85 : -0.35; alz = 0.1; }
    if (wpn === 'twin' || R.twin) { al = ar; alz = -arz; }
    R.legL.rotation.x = -0.2; R.legR.rotation.x = 0.24;
  } else if (state === 'idle') { al = Math.sin(t * 1.3) * 0.03; ar = -al; }
  else if (ride) { al = ar = -0.55; alz = 0.12; arz = -0.12; tx = 0.1; } // hands forward on the reins
  // parrying with the weapon itself: any blade, haft or pole, when there is no shield to do it with
  const guard = act?.type === 'block' && !u.shield && !lying && PARRY.has(wpn);
  const chant = act && !lying && !R.tt ? chantOf(act.type, wpn, R, u) : null, at0 = [al, alz, ar, arz, tx, ty];
  if (act) {
    const p = act.t / act.dur;
    // keyframes [[p, v], ...] eased between
    const kf = (keys) => {
      if (p <= keys[0][0]) return keys[0][1];
      for (let k = 1; k < keys.length; k++) if (p <= keys[k][0]) { const [p0, v0] = keys[k - 1], [p1, v1] = keys[k]; const f = (p - p0) / (p1 - p0 || 1); return v0 + (v1 - v0) * f * f * (3 - 2 * f); }
      return keys[keys.length - 1][1];
    };
    const two = wpn === 'twin' || wpn === 'greataxe' || wpn === 'greatsword' || wpn === 'flamberge' || (wpn === 'katana' && !u.shield);
    switch (act.type) {
      case 'attack': case 'slash':
        ar = kf([[0, -0.55], [0.38, -2.6], [0.55, -0.35], [1, -0.55]]); arz = kf([[0, -0.06], [0.38, -0.85], [0.55, 0.6], [1, -0.06]]);
        ty = kf([[0, 0], [0.38, 0.55], [0.55, -0.55], [1, 0]]); tx = kf([[0, 0.1], [0.38, -0.05], [0.55, 0.32], [1, 0.1]]); dip = kf([[0, 0.03], [0.55, 0.09], [1, 0.03]]);
        if (two) { al = ar; alz = -arz; }
        break;
      case 'thrust':
        ar = kf([[0, -0.55], [0.35, -0.9], [0.5, -1.62], [0.7, -1.5], [1, -0.55]]); arz = kf([[0, -0.06], [0.35, -0.3], [0.5, 0.05], [1, -0.06]]);
        ty = kf([[0, 0], [0.35, 0.45], [0.5, -0.35], [1, 0]]); tx = kf([[0, 0.1], [0.35, 0], [0.5, 0.38], [1, 0.1]]); dip = kf([[0, 0.03], [0.5, 0.11], [1, 0.03]]);
        if (wpn === 'spear') { al = kf([[0, -0.6], [0.35, -0.8], [0.5, -1.4], [1, -0.6]]); alz = -0.3; }
        break;
      case 'smash':
        ar = al = kf([[0, -0.55], [0.42, -3.0], [0.58, -0.3], [1, -0.55]]); arz = kf([[0, -0.06], [0.42, 0.18], [1, -0.06]]); alz = -arz;
        if (u.shield) { al = -0.85; alz = 0.1; } // the shield stays up in front
        tx = kf([[0, 0.1], [0.42, -0.32], [0.58, 0.52], [1, 0.1]]); dip = kf([[0, 0.03], [0.58, 0.17], [1, 0.03]]);
        break;
      case 'punch':
        ar = kf([[0, -1.35], [0.12, -1.0], [0.25, -1.7], [0.4, -1.35], [1, -1.35]]); al = kf([[0, -1.2], [0.45, -1.2], [0.55, -0.9], [0.68, -1.7], [0.82, -1.2], [1, -1.2]]);
        alz = -0.3; arz = 0.3; ty = kf([[0, 0], [0.25, -0.5], [0.45, 0], [0.68, 0.5], [1, 0]]); tx = kf([[0, 0.1], [0.25, 0.28], [0.68, 0.28], [1, 0.1]]); dip = 0.06;
        break;
      case 'jab': { // the free hand strikes; the gun (or bow) in the other stays where it is, up and out of the way
        ar = wpn === 'pistol' ? -1.0 : -0.75; arz = -0.2; al = kf([[0, -1.1], [0.14, -0.8], [0.27, -1.68], [0.45, -1.5], [1, -1.1]]); alz = kf([[0, 0.1], [0.27, -0.22], [1, 0.1]]);
        ty = kf([[0, 0], [0.14, -0.3], [0.27, 0.6], [0.5, 0.4], [1, 0]]); tx = kf([[0, 0.1], [0.27, 0.3], [1, 0.1]]); dip = 0.05;
        break;
      }
      case 'draw':
        al = kf([[0, -0.35], [0.2, -1.55], [0.85, -1.55], [1, -0.35]]); alz = kf([[0, 0.06], [0.2, -0.1], [1, 0.06]]);
        ar = kf([[0, -0.25], [0.2, -1.55], [0.7, -1.45], [0.76, -1.2], [1, -0.25]]); arz = kf([[0, -0.06], [0.2, 0.3], [0.7, -0.3], [0.76, -0.7], [1, -0.06]]);
        ty = kf([[0, 0], [0.2, 0.5], [0.8, 0.5], [1, 0]]);
        break;
      case 'shoot':
        if (wpn === 'gun') { ar = kf([[0, -1.0], [0.3, -1.12], [0.38, -0.85], [1, -1.0]]); al = -1.15; tx = kf([[0, 0.1], [0.34, 0.12], [0.42, -0.14], [1, 0.1]]); }
        else if (wpn === 'pistol') { ar = kf([[0, -1.3], [0.22, -1.52], [0.38, -1.52], [0.46, -1.72], [0.8, -1.5], [1, -1.3]]); arz = 0.04; al = R.twin ? -1.3 : -0.3; ty = kf([[0, 0], [0.22, 0.22], [0.8, 0.22], [1, 0]]); tx = kf([[0, 0.1], [0.38, 0.06], [0.46, -0.06], [1, 0.1]]); } // straight out at the foe, held steady, and the kick
        else { al = -1.55; ar = -1.4 + Math.sin(p * Math.PI) * 0.3; }
        break;
      case 'cast': case 'channel':
        al = ar = kf([[0, -0.6], [0.3, -1.45], [0.7, -1.5], [1, -0.6]]); alz = kf([[0, 0.06], [0.3, -0.32], [1, 0.06]]); arz = -alz;
        tx = kf([[0, 0.1], [0.3, 0.18], [1, 0.1]]);
        break;
      case 'raise':
        al = ar = kf([[0, -0.4], [0.35, -2.8], [0.75, -2.8], [1, -0.4]]); alz = kf([[0, 0.06], [0.35, 0.5], [1, 0.06]]); arz = -alz;
        tx = kf([[0, 0.1], [0.35, -0.2], [1, 0.1]]); headX = kf([[0, 0], [0.35, -0.35], [1, 0]]);
        break;
      case 'sweep':
        al = ar = kf([[0, -0.4], [0.3, -0.9], [0.6, -1.5], [1, -0.4]]); alz = kf([[0, 0.06], [0.3, 1.3], [0.6, -0.15], [1, 0.06]]); arz = -alz;
        ty = kf([[0, 0], [0.3, 0.3], [0.6, -0.2], [1, 0]]); tx = kf([[0, 0.1], [0.6, 0.25], [1, 0.1]]);
        break;
      case 'block':
        al = kf([[0, -0.4], [0.2, -1.5], [0.8, -1.5], [1, -0.4]]); alz = -0.35; ar = kf([[0, -0.5], [0.2, -0.3], [1, -0.5]]);
        // a shield is brought across the chest; with none, what they fight with is (guard, below); bare hands both come up
        if (u.shield) { al = kf([[0, -0.85], [0.2, -0.95], [0.8, -0.95], [1, -0.85]]); alz = kf([[0, 0.1], [0.2, 0.55], [0.8, 0.55], [1, 0.1]]); }
        else if (guard) { ar = kf([[0, -0.55], [0.2, -1.05], [0.8, -1.05], [1, -0.55]]); arz = kf([[0, -0.06], [0.2, 0.2], [0.8, 0.2], [1, -0.06]]); al = R.twin ? ar : -0.4; alz = R.twin ? -arz : 0.1; }
        else if (fists) { ar = al; arz = -alz; }
        tx = kf([[0, 0.1], [0.2, -0.18], [1, 0.1]]); dip = kf([[0, 0.03], [0.2, 0.12], [1, 0.03]]);
        break;
      case 'dodge': lean = kf([[0, 0], [0.3, 0.45], [0.7, 0.45], [1, 0]]) * (act.dir || 1); dip = kf([[0, 0.03], [0.3, 0.12], [1, 0.03]]); break;
      case 'stagger':
        tx = kf([[0, 0.05], [0.2, -0.42], [1, 0.05]]); headX = kf([[0, 0], [0.2, -0.45], [1, 0]]);
        ar = kf([[0, -0.5], [0.2, -1.0], [1, -0.5]]); arz = kf([[0, -0.06], [0.2, -0.7], [1, -0.06]]); alz = kf([[0, 0.06], [0.2, 0.7], [1, 0.06]]);
        break;
      case 'cheer': ar = al = -2.9; arz = -0.3 + Math.sin(p * Math.PI * 6) * 0.3; alz = -arz; dip = Math.abs(Math.sin(p * Math.PI * 3)) * 0.06; break;
      case 'wave': ar = -2.8; arz = -0.4 + Math.sin(p * Math.PI * 6) * 0.4; break;
      case 'work': ar = -1.2 + Math.abs(Math.sin(p * Math.PI * 4)) * -1.2; break;
      case 'drink': al = kf([[0, -0.4], [0.3, -1.35], [0.8, -1.35], [1, -0.4]]); alz = kf([[0, 0.06], [0.3, -0.3], [0.8, -0.3], [1, 0.06]]); headX = kf([[0, 0], [0.35, -0.32], [0.8, -0.32], [1, 0]]); break; // from the free hand
      case 'bow': tx = Math.sin(p * Math.PI) * 0.5; break;
      default: break;
    }
    if (chant) { // (from however they stood, into it, and back)
      const C = chantPose(chant, act, chantP(act), wpn, !u.shield && !R.busyL && !R.cradle), w = C.w, mix = (i, v) => at0[i] + ((v ?? at0[i]) - at0[i]) * w;
      al = mix(0, C.al); alz = mix(1, C.alz); ar = mix(2, C.ar); arz = mix(3, C.arz); tx = mix(4, C.tx); ty = mix(5, C.ty); headX = C.headX * w; dip = 0.035;
    }
  }
  // Long two-handed blades and axes ride on the shoulder when not fighting (hanging from the fist they
  // would drag along the ground)
  const TWO = wpn === 'greatsword' || wpn === 'flamberge' || wpn === 'greataxe' || wpn === 'twin';
  const calm = !act && state !== 'ready' && state !== 'hit' && state !== 'swim' && !lying;
  const carry = calm && TWO && !!R.shinL && (!u.swords || u.swords.armed);
  if (carry) { ar = -0.32; arz = -0.24; if (wpn === 'twin') { al = ar; alz = -arz; } }
  // A spear, halberd or standard at rest stands on its butt by the foot, the fist out in front of the shoulder,
  // so the shaft clears the arm. (Hanging straight down from a dropped hand it ran up inside the arm, and up
  // through a shoulder plate as broad as Cocytus's.) Shalltear's parasol is carried open over her shoulder.
  const upright = !seated && !ride && state !== 'kneel' && !!R.shinL;
  const brolly = calm && upright && R.parasol;
  // a staff (as every pole) at rest or on a walk; at a run or in the saddle it is only carried
  const staff = wpn === 'staff' && R.staff && !R.parasol, pole = staff || wpn === 'spear' || wpn === 'halberd';
  const poleRest = calm && pole && state !== 'run' && (staff ? !!R.shinL && !ride : upright);
  const stride = poleRest && moving ? Math.sin(t * f) : 0;
  if (poleRest) { ar = -0.2; arz = staff ? -0.2 : -0.1; if (moving) ar = -0.34 + stride * 0.2; else if (seated) ar = -0.5; }
  else if (staff && calm && state === 'run') { ar = -0.3 + sw * 0.35; arz = -0.18; }
  else if (staff && ride) arz = -0.3;
  // (the classic blocky people have no elbows: the straight arm is held out, so the staff stands clear of it)
  if (wpn === 'staff' && !R.shinL && calm && !lying) { ar = -0.55 + sw * 0.15; arz = -0.12; }
  if (brolly) { ar = -0.32 + sw * 0.06; arz = 0.08; }
  // two hands on one weapon: the right arm brings it round to the middle, where the left can take it too
  const twoGrip = !!R.foreL && !R.twin && !u.shield && GRIP2[wpn] != null && (wpn !== 'staff' || staff) && !R.busyL && !calm && !lying && (!ONE_HAND_ACTS.has(act?.type) || guard || (chant && _ch.two) || (wpn === 'gun' && act.type === 'shoot')) && (wpn !== 'spear' || !act || act.type === 'thrust' || guard || (chant && _ch.two));
  if (twoGrip && (wpn === 'spear' || wpn === 'halberd')) arz -= 0.25;
  // how far a two-handed blow is raised (0..1), up over the right shoulder rather than through the head
  let over = 0;
  if (twoGrip && act && (act.type === 'smash' || act.type === 'attack' || act.type === 'slash')) {
    const p = act.t / act.dur, top = act.type === 'smash' ? 0.42 : 0.38, q = p < top ? p / top : (0.56 - p) / (0.56 - top), c = Math.max(0, Math.min(1, q));
    over = c * c * (3 - 2 * c);
    ar += 0.6 * over;
  }
  if (state === 'kneel') { al = ar = -0.25; alz = 0.14; arz = -0.14; tx = 0.85; headX = 0.3; dip = 0.12; } // bowed to the floor before someone (a quagoa lord yielding)
  if (state === 'doze') { al = ar = -0.35; alz = 0.18; arz = -0.18; tx = 0.2; headX = 0.55 + Math.sin(t * 0.7) * 0.04; } // chin on chest, hands in the lap
  let el = 0, er = 0;
  // (detailed people are built facing the other way round in x: their weapon arm is at -x, so sideways turns flip)
  const mx = R.mirror ? -1 : 1;
  if (act?.left) { [al, ar] = [ar, al]; [alz, arz] = [-arz, -alz]; } // a blow with the off hand: the arms trade places
  R.armL.rotation.x = al; R.armR.rotation.x = ar; R.armL.rotation.z = alz * mx; R.armR.rotation.z = arz * mx;
  if (R.poleOut) R.armR.rotation.y = poleRest ? -R.poleOut * -mx : 0; // (a pole at rest is held out to the side, clear of the face)
  if (R.wide) { // (four arms: the first pair is carried well out, so that all four are seen)
    const to = act ? R.wide[1] : state === 'idle' || state === 'walk' ? R.wide[0] : R.wide[1];
    R.wideNow = R.wideNow == null ? to : R.wideNow + (to - R.wideNow) * Math.min(1, dt * 8); R.splay = Math.sign(R.splay) * R.wideNow;
  }
  if (R.splay) { R.armL.rotation.z += R.splay; R.armR.rotation.z -= R.splay; } // (Trap Trick's arms clear her skirt)
  R.torso.rotation.x = state === 'hit' && !act ? -0.25 : tx;
  R.torso.rotation.y = ty * mx;
  if (R.shinL) {
    // knees and elbows: a knee folds as its leg swings through, elbows bend with the pace and the stance
    let kl = 0.04, kr = 0.04;
    el = er = -0.12;
    if (seated) { kl = kr = 1.4; el = er = state === 'doze' ? -0.9 : -0.5; }
    else if (ride) { kl = kr = 1.3; el = er = -0.75; }
    else if (state === 'swim') { kl = 0.4 + Math.sin(t * 4) * 0.3; kr = 0.4 - Math.sin(t * 4) * 0.3; el = er = -0.3; }
    else if (moving) {
      const c = Math.cos(t * f), k = amp * (SK ? SK.knee : state === 'run' ? 1.6 : 1.15);
      kl = 0.05 + Math.max(0, -c) * k; kr = 0.05 + Math.max(0, c) * k;
      el = er = state === 'run' ? -1.1 : -0.3;
    } else if (state === 'ready') {
      kl = 0.32; kr = 0.4;
      if (fists) { el = -1.2; er = -1.3; } else if (wpn === 'gun') { el = -0.5; er = -0.9; } else if (wpn === 'pistol') { el = -0.4; er = -0.15; } else if ((wpn === 'spear' || wpn === 'halberd') && !u.shield) { el = -0.6; er = -1.1; } else if (wpn === 'bow') { el = -0.1; er = -0.6; } else if (wpn === 'staff' || wpn === 'wand') { el = -0.6; er = -0.35; } else { el = u.shield ? -1.0 : -0.6; er = -0.45; }
    } else if (state === 'idle') { el = er = (R.wide ? -0.5 : -0.12) - Math.sin(t * 1.3) * 0.03; }
    const el0 = el, er0 = er;
    if (act) {
      const p = act.t / act.dur, bend = (keys) => { for (let k = 1; k < keys.length; k++) if (p <= keys[k][0]) { const [p0, v0] = keys[k - 1], [p1, v1] = keys[k], q = (p - p0) / (p1 - p0 || 1); return v0 + (v1 - v0) * q * q * (3 - 2 * q); } return keys[keys.length - 1][1]; };
      switch (act.type) {
        case 'attack': case 'slash': er = bend([[0, -0.45], [0.38, twoGrip ? -0.75 : -1.2], [0.55, -0.1], [1, -0.45]]); if (wpn === 'twin' || wpn === 'greatsword' || wpn === 'flamberge' || wpn === 'greataxe' || (wpn === 'katana' && !u.shield)) el = er; kl = 0.3; kr = bend([[0, 0.4], [0.55, 0.7], [1, 0.4]]); break;
        case 'thrust': er = bend([[0, -0.5], [0.35, -1.4], [0.5, -0.05], [0.7, -0.1], [1, -0.5]]); kl = bend([[0, 0.3], [0.5, 0.65], [1, 0.3]]); break;
        case 'smash': el = er = bend([[0, -0.5], [0.42, twoGrip ? -0.7 : -1.3], [0.58, -0.1], [1, -0.5]]); if (u.shield) el = -0.8; kl = kr = bend([[0, 0.3], [0.58, 0.8], [1, 0.3]]); break;
        case 'punch': er = bend([[0, -1.3], [0.12, -1.6], [0.25, -0.05], [0.4, -1.3], [1, -1.3]]); el = bend([[0, -1.2], [0.55, -1.5], [0.68, -0.05], [0.82, -1.2], [1, -1.2]]); break;
        case 'jab': el = bend([[0, -1.2], [0.14, -1.7], [0.27, -0.05], [0.45, -0.3], [1, -1.2]]); er = wpn === 'pistol' ? -0.5 : -0.9; break;
        case 'draw': el = -0.05; er = bend([[0, -0.4], [0.2, -0.8], [0.7, -2.0], [0.76, -0.8], [1, -0.4]]); break;
        case 'shoot': el = -0.05; er = wpn === 'gun' ? -0.9 : wpn === 'pistol' ? -0.1 : -0.5; break;
        case 'cast': case 'channel': el = er = bend([[0, -0.4], [0.3, -0.15], [1, -0.4]]); break;
        case 'raise': case 'cheer': case 'wave': el = er = -0.2; break;
        case 'sweep': el = er = -0.25; break;
        case 'block': el = bend([[0, -0.6], [0.2, -1.5], [0.8, -1.5], [1, -0.6]]); kl = kr = 0.5;
          if (u.shield) el = bend([[0, -0.8], [0.2, -1.15], [0.8, -1.15], [1, -0.8]]);
          else if (guard) { er = bend([[0, -0.5], [0.2, -1.1], [0.8, -1.1], [1, -0.5]]); el = R.twin ? er : -0.9; }
          else if (fists) er = el;
          break;
        case 'drink': el = bend([[0, -0.5], [0.3, -2.1], [0.8, -2.1], [1, -0.5]]); break;
        case 'dodge': kl = kr = bend([[0, 0.3], [0.3, 0.8], [1, 0.3]]); break;
        case 'work': er = -0.6 - Math.abs(Math.sin(p * Math.PI * 4)) * 0.6; break;
        default: break;
      }
      if (chant) { el = el0 + ((_ch.el ?? el0) - el0) * _ch.w; er = er0 + ((_ch.er ?? er0) - er0) * _ch.w; }
    }
    if (carry) { er = -1.95; if (wpn === 'twin') el = er; }
    if (poleRest) er = seated ? -0.9 : moving ? -0.95 - stride * 0.12 : -1.1;
    else if (staff && calm && state === 'run') er = -1.0;
    if (staff && state === 'ready' && !act) { el = -0.9; er = -1.15; }
    if (brolly) er = -1.75;
    if (R.cradle && !twoGrip && !lying) el = Math.min(el, -0.9);   // a dullahan's carried head, cradled in the left arm
    if (act?.left) [el, er] = [er, el];
    R.shinL.rotation.x = kl; R.shinR.rotation.x = kr; R.foreL.rotation.x = el; R.foreR.rotation.x = er;
    if (R.wide) { const hang = Math.max(0, R.wideNow - R.wide[1]) / (R.wide[0] - R.wide[1]) * 0.85 * Math.sign(R.splay); R.foreL.rotation.z = -hang; R.foreR.rotation.z = hang; } // (from the elbow they hang)
  }
  holdWeapon(R, wpn, act, calm, carry, ar, er, al, el, dt, poleRest, lying, seated);
  if (R.sling && calm) R.rHand.rotation.y = .55 * mx;
  if (pole && R.rWeapon) {
    const swing = act && (act.type === 'attack' || act.type === 'slash' || act.type === 'smash'), k = act ? 1 : Math.min(1, dt * 10);
    // on a walk it is set down ahead, passed, and lifted to be set down again, a stride with each step of the far foot
    if (poleRest) poleHand(R, moving ? stride * 0.2 : 0.02, k);
    else if (staff && !swing && !lying) {
      // in a fight its head leans at the foe, more as the spell leaves it; held high it stands straight
      const p = act ? act.t / act.dur : 0, cast = act && (act.type === 'cast' || act.type === 'channel') ? Math.sin(Math.min(1, p * 1.4) * Math.PI) : 0;
      poleHand(R, calm ? (state === 'run' ? 0.85 : 0.12) : act?.type === 'raise' ? 0 : act?.type === 'thrust' ? 1.45 : 0.36 + 0.34 * cast, k);
    }
    // (for a blow the hands slide down near the butt: all the reach, and nothing left behind to go through the belly)
    if (staff || poleRest || R.rWeapon.position.z) restPole(R, poleRest || (staff && state === 'kneel'), dt, moving ? Math.max(0, -Math.cos(t * f)) * 4 : 0, !staff ? 0 : swing ? Math.max(6, -(shaftSpan(R)?.[0] || 0) / FOLK_S - 15) : ride ? 14 : state === 'run' ? 2 : 5);
  }
  // A thrust goes in point first and a parry lays the weapon across the front, however the arm happens to be turned; the
  // hands are eased into it and out again.
  let aim = null, aimW = 0;
  if (guard || (act?.type === 'thrust' && STABS.has(wpn))) {
    const p = act.t / act.dur, e = Math.max(0, Math.min(1, p / 0.18, (1 - p) / 0.18));
    aimW = e * e * (3 - 2 * e); aim = guard ? parryTurn(_qg, -mx) : _qg.identity();
    const main = !act.left || R.twin, off = R.twin || act.left;
    if (main && !twoGrip) armTurn(R, false, R.rHand.quaternion, aim, aimW);
    if (off && R.twin) armTurn(R, true, R.lHand.quaternion, guard ? parryTurn(_qg, mx) : aim, aimW);
  }
  // a spell or a skill called on with something in the hands: it goes where the arm sends it (chantPose)
  if (chant) {
    aimW = _ch.w; const up = wpn === 'staff' && !R.staff; // (the classic people's staff is built upright in the hand)
    if (_ch.l) armTurn(R, true, R.lHand.quaternion, holdTurn(_qg, _ch.l, -mx), aimW);
    if (_ch.r) { aim = holdTurn(_qg, _ch.r, mx); if (up) aim.multiply(_qUp); if (!twoGrip) armTurn(R, false, R.rHand.quaternion, aim, aimW); }
  }
  if (chant && twoGrip) over = _ch.over * _ch.w;
  // a pistol in each hand: both at the foe, whatever the shoulders are doing (each jumps as it fires, the left a beat after)
  if (R.twin && wpn === 'pistol' && !calm && !lying && !aim && !chant) for (const left of [false, true]) { const h = left ? R.lHand : R.rHand; armTurn(R, left, h.quaternion, _qg.setFromAxisAngle(_ax, act?.type === 'shoot' ? -kick(Math.max(0, act.t / act.dur - (left ? 0.12 : 0))) : 0), 1); }
  if (u.shield && R.lHand && u.spec?.shield !== 'umbrella' && !R.tt) faceShield(R, !lying && (state === 'ready' || state === 'hit' || act), act?.type === 'block' ? 0.1 : 0.4, act ? Math.min(1, dt * 24) : Math.min(1, dt * 10), !!u.spec?.shieldR);
  // both hands on a two-handed weapon in a fight: the left fist closes on the grip below the right
  // (a spear or halberd held at the ready keeps its butt at the right hip; everything else is swung from the middle)
  // (raised overhead it goes up over the right shoulder, not through the head)
  if (twoGrip) { const pole = wpn === 'spear' || wpn === 'halberd'; gripWithBoth(model, R, GRIP2[u.weapon] ?? GRIP2[wpn], !(pole && !act), (wpn === 'gun' && !guard && !chant) || (pole && (!act || act.type === 'thrust')), over, aim, aimW); }
  else if (chant && _ch.touchW > 0.01 && R.foreL && R.rWeapon) touchHeld(model, R, _ch.touch, _ch.touchW * _ch.w);
  if (dip && !lying && !moving && !seated && !ride && state !== 'swim' && state !== 'kneel' && R.shinL && R.mirror) dip = plantFeet(R, dip);
  R.hips.position.y -= dip;
  R.body.rotation.z = lean;
  R.head.rotation.x = headX;
  // lying down, asleep or worse, his hat is over his face
  if (R.hat) { const [y, z] = R.hat.userData.at; R.hat.rotation.x = lying ? 1.45 : 0; R.hat.position.set(0, lying ? y + 0.3 : y, lying ? z - 0.02 : z); }
  if (R.flaps) swingFlaps(R, u, t, state, seated || ride, lying, moving ? (state === 'run' ? 1 : 0.5) : 0);
  R.head.rotation.y = state === 'idle' ? Math.sin(t * 0.4) * 0.25 : 0;
  if (u.cape) u.cape.rotation.x = 0.1 + (moving ? 0.25 + Math.sin(t * f) * 0.05 : Math.sin(t * 1.5) * 0.03);
  if (u.tail) u.tail.rotation.y = Math.sin(t * 2.5) * (u.tailSway ?? 0.25);
  // Cocytus's lower arms shift a little on their own; the True Vampire's flames turn about her
  if (u.arms2) u.arms2.forEach((a, i) => { a.rotation.x = Math.sin(t * 1.3 + i * 1.9) * 0.08 - (act ? 0.35 : 0); a.rotation.z = (i ? -1 : 1) * Math.sin(t * 0.9 + i) * 0.05; });
  if (u.flames) u.flames.rotation.y = t * 0.6;
  if (u.wings) u.wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (-0.5 + Math.sin(t * 2) * 0.12); });
  if (R.tt) { ttMotion(R, t, dt, state, act); ttUpdate(model, R, dt, state, act); } // (her own moves from her game over this game's)
}
// The Dark Young: a slow lumbering gait on its goat legs, the trunk swaying, every tentacle writhing on its own
// rhythm (each joint further out swings wider, so the motion travels down it), the arms and the front of the
// crown lashing forward to strike, the great mouth gaping. Dead, it topples onto its side.
function animateHorror(R, t, dt, state, act) {
  const lying = state === 'dead' || state === 'sleep', moving = state === 'walk' || state === 'run';
  const ap = act ? act.t / act.dur : 0, strike = act && act.type !== 'stagger' && act.type !== 'dodge' ? Math.sin(ap * Math.PI) : 0;
  const ph = t * (state === 'run' ? 5 : 3.2), amp = moving ? 0.32 : 0;
  R.legs.forEach((l, i) => {
    const sg = i === 0 || i === 3 ? 1 : -1;
    l.rotation.x = lying ? (i < 2 ? -0.4 : 0.4) : sg * Math.sin(ph) * amp;
    R.shins[i].rotation.x = lying ? 0.3 : moving ? Math.max(0, -sg * Math.cos(ph)) * 0.6 : 0;
  });
  const wild = state === 'ready' || state === 'hit' ? 1.5 : 1;
  R.crown.forEach((c, i) => c.forEach((j, k) => {
    const a = (0.1 + k * 0.05) * wild, w = 1.1 + (i % 3) * 0.25;
    j.rotation.x = Math.sin(t * w + i * 1.7 + k * 0.9) * a + (i < 3 || i > 7 ? -strike * 0.35 : 0);
    j.rotation.z = Math.cos(t * w * 0.9 + i * 2.3 + k * 0.7) * a;
  }));
  R.arms.forEach((c, i) => c.forEach((j, k) => {
    const a = (0.08 + k * 0.05) * wild, front = i < 2;
    // a lash: drawn back, then whipped forward joint by joint
    const lash = front && act ? Math.sin(Math.min(1, Math.max(0, ap * 1.4 - k * 0.08)) * Math.PI) : 0;
    j.rotation.x = Math.sin(t * 1.4 + i * 2 + k * 0.8) * a - lash * (k === 0 ? 0.9 : 0.35);
    j.rotation.z = Math.cos(t * 1.2 + i * 1.3 + k) * a;
  }));
  R.jaw.rotation.x = strike ? strike * 0.42 : state === 'ready' ? 0.16 + Math.sin(t * 2) * 0.05 : 0.04 + Math.max(0, Math.sin(t * 0.8)) * 0.1;
  R.head.rotation.x = 0;
  R.torso.rotation.z = Math.sin(t * 0.7) * 0.035 + (moving ? Math.sin(ph) * 0.03 : 0);
  R.torso.rotation.x = act?.type === 'stagger' ? Math.sin(ap * Math.PI) * 0.12 : -strike * 0.1 + (moving ? 0.04 : 0);
  // dead (or, implausibly, asleep): toppled onto its side
  const tz = lying ? Math.PI / 2 : 0;
  R.fall = (R.fall || 0) + (tz - (R.fall || 0)) * Math.min(1, dt * (state === 'dead' ? 2.2 : 3));
  const f = R.fall / (Math.PI / 2);
  R.body.rotation.set(0, 0, R.fall + (state === 'hit' && !lying ? Math.sin(t * 30) * 0.01 : 0));
  R.body.position.y = (R.lieY || 0) * f + (moving && !lying ? Math.abs(Math.sin(ph)) * 0.05 : 0);
}

// In a stance or a blow the weight goes down by `dip`: the knees take it, and both feet stay on the floor. The leg in
// front bends with its foot flat, the one behind goes up on its toes. In a long skirt or robe the stance is a small one,
// so nothing comes out through the cloth. Returns how far the hips really go down.
const STANCE = { long: [0.17, 0.1], dress: [0.26, 0.16] };
function plantFeet(R, dip) {
  if (!R.sole) {
    // the thigh, the shin to the sole, and how far the toes reach, from the figure as it is built
    let thigh = 0, sole = 0, toe = 0;
    for (let o = R.shinL; o && o !== R.legL; o = o.parent) thigh -= o.position.y;
    sole = R.legLen * S + R.legL.position.y - thigh;
    R.shinL.traverse((o) => { // (the foot's own reach: a knee plate stands further out than the toes)
      if (!o.isMesh) return;
      const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) if (o.position.y + P.getY(i) * o.scale.y < -sole + 0.04) toe = Math.max(toe, o.position.z + P.getZ(i) * o.scale.z);
    });
    R.sole = { thigh, sole, toe };
  }
  const { thigh, sole, toe } = R.sole;
  if (!(thigh > 0.02 && sole > 0.02)) return dip;
  const skirt = R.skirt && STANCE[R.skirtK], front = skirt ? skirt[0] : 0.8;
  if (skirt) R.skirt.scale.set(1.04, 1, 1.12);
  const low = Math.min(R.legL.rotation.x, R.legR.rotation.x, 0), a = Math.min(front, Math.max(-low, Math.acos(Math.max(-1, 1 - dip / thigh))));
  const down = thigh * (1 - Math.cos(a)), hip = thigh + sole - down;
  for (const [leg, shin] of [[R.legL, R.shinL], [R.legR, R.shinR]]) {
    if (leg.rotation.x <= 0) { leg.rotation.x = -a; shin.rotation.x = a; continue; }
    const b = leg.rotation.x = Math.min(leg.rotation.x, skirt ? skirt[1] : 1), want = hip - thigh * Math.cos(b), reach = (k) => sole * Math.cos(b + k) + toe * Math.sin(b + k);
    const peak = Math.max(0, Math.atan2(toe, sole) - b); // (the knee at which this leg is longest, up on its toes)
    let lo = 0, hi = peak; const up = reach(0) <= want;
    if (reach(peak) <= want) lo = peak; else { if (!up) { lo = peak; hi = 1.7; } for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if ((reach(m) < want) === up) lo = m; else hi = m; } }
    shin.rotation.x = hi;
  }
  return down;
}

// what Hellsing holds when nobody says (a portrait, somebody's memory of him): Betsy
const HELLSING_ARMS = { weapon: 'shotgun', metal: 'silver', sig: 'betsy', fx: ['holy'], fxTier: 'legend' };

// How the fist turns what it holds, given how the arm is posed (tot*: the arm's whole pitch, shoulder, elbow
// and torso, so a turn of -tot undoes it). A staff stands on its butt at rest, leans its head at the foe in a fight
// and is brought down with both hands (poleHand); bows stay upright; a spear stands upright at rest and
// is levelled at the foe in a fight; a wand points at the foe, and levels as it casts;
// shouldered two-handers lie back over the shoulder; other weapons hang point down at rest.
function holdWeapon(R, wpn, act, calm, carry, ar, er, al, el, dt, poleRest, lying, seated) {
  if (!R.rHand) return;
  if (lying && R.mirror) { // asleep or dead: what they hold lies along the ground beside them, not standing up out of the hand
    const turn = Math.PI / 2;
    R.rHand.rotation.set(turn - R.torso.rotation.x - ar - er, 0, 0);
    if (R.twin) R.lHand.rotation.set(turn - R.torso.rotation.x - al - el, 0, 0);
    return;
  }
  const tor = R.torso.rotation.x, totR = ar + er + tor, totL = al + el + tor;
  const type = act?.type, swing = type === 'attack' || type === 'slash' || type === 'smash';
  let wr = calm ? REST_TILT[wpn] || 0 : 0, wl = null;
  if (wpn === 'staff') { if (R.staff && !R.parasol && !swing) return; const q = R.staff ? Math.PI / 2 : 0; wr = swing ? Math.PI / 2 - q : -totR - q; } // (poleHand; the classic people's is built upright in the hand)
  else if (wpn === 'bow') { wr = 0; wl = -totL; }
  else if (wpn === 'spear' || wpn === 'halberd') wr = calm ? -totR - Math.PI / 2 + (poleRest ? 0.03 : 0.12) : swing ? 0 : -totR + 0.1;
  else if (wpn === 'gun') wr = calm ? (R.low ? (seated ? -totR + 0.2 : -totR + 0.88) : -totR - Math.PI / 2 + 0.2) : -totR; // carried muzzle-up; levelled at the foe in a fight
  else if (wpn === 'pistol' && !calm) wr = -totR - (type === 'shoot' ? kick(act.t / act.dur) : type === 'jab' ? 0.9 : 0); // aimed straight ahead; the muzzle jumps as it fires
  else if (wpn === 'gatling') wr = -totR; // the Magic Armor's gatling (Rudeus's suits): always levelled straight ahead
  else if (wpn === 'wand' && !calm && !swing) wr = -totR - (type === 'raise' ? 0.9 : type ? 0.12 : 0.4); // its tip at the foe, a little up
  else if ((wpn === 'shuriken' || wpn === 'kunai') && !calm) wr = -totR; // ready to throw, point at the foe
  else if (wpn === 'flask') wr = -totR - Math.PI / 2; // an Alchemist's brew is held upright, cork to the sky
  if (carry) wr = -2.36 - totR;
  if (R.twin) wl = carry ? -2.36 - totL : wr; // (a thrust is aimed afterwards, armTurn)
  const k = act ? 1 : Math.min(1, dt * 10);
  R.rHand.rotation.y = R.rHand.rotation.z = 0; // (a levelled spear turns the fist fully; only the pitch carries over)
  R.rHand.rotation.x += (wr - R.rHand.rotation.x) * k;
  if (wl != null) R.lHand.rotation.x += (wl - R.lHand.rotation.x) * k;
}
// A pole in the fist, whatever the arm is doing: tilt 0 stands it straight up, and more leans its head toward where they
// face (a quarter turn would level it). The arm's whole turn is undone, sideways too, so it never leans in through a robe.
const _qp = new THREE.Quaternion(), _qt = new THREE.Quaternion(), _ax = new THREE.Vector3(1, 0, 0);
function poleHand(R, tilt, k) {
  _qp.copy(R.torso.quaternion).multiply(R.armR.quaternion);
  if (R.foreR) _qp.multiply(R.foreR.quaternion);
  R.rHand.quaternion.slerp(_qp.invert().multiply(_qt.setFromAxisAngle(_ax, tilt - Math.PI / 2)), k);
}
// What can be stabbed with, and what can be parried with.
const STABS = new Set(['sword', 'katana', 'greatsword', 'flamberge', 'rapier', 'dagger', 'twin', 'fans']);
const PARRY = new Set([...STABS, 'axe', 'mace', 'club', 'holy', 'hammer', 'scepter', 'greataxe', 'staff', 'spear', 'halberd', 'wand', 'gun']);
const _qg = new THREE.Quaternion(), _ma = new THREE.Matrix4(), _vx = new THREE.Vector3(), _vy = new THREE.Vector3(), _vz = new THREE.Vector3();
// How a parrying weapon sits against the body: up and across the front toward the side `sx`, its edge at the foe.
function parryTurn(q, sx) {
  _vz.set(sx * 0.5, 0.82, 0.28).normalize();
  _vy.set(0, 0, -1).addScaledVector(_vz, _vz.z).normalize();
  _vx.crossVectors(_vy, _vz);
  return q.setFromRotationMatrix(_ma.makeBasis(_vx, _vy, _vz));
}
// Calling on a spell or a skill, cheering and waving (#440, the owner's ask: "it doesn't seem to line up with the weapon
// that's in their hand", then "you think a person with a gun in their hand wants to just aim directly in the sky? That's
// their casting animation?"). The magic goes through what they hold: it is kindled first (render/kindle.js lights the
// weapon as this moves), then let go at RELEASE. Two ways of it (act.to): 'at' somebody or somewhere, or 'self', on
// themself or the ground they stand on.
//   gun, pistol   levelled at the foe while the spell gathers at the muzzle, and fired; for oneself, into the ground ahead
//   blade         laid across the chest while the free hand runs along it, then swept out at the foe; for oneself, its point
//                 set to the ground, the free hand on the pommel
//   head          (axes, maces, hammers, whips) hauled back over the shoulder, then brought down at the foe, or to the ground
//   two, axe2     the same with both hands on the grip
//   spear         drawn back at the hip, then thrust; its butt struck on the ground for oneself. A staff leans its head at them
//   wand          its tip drawn back, then flicked at the foe
//   pair          one in each hand: crossed before the chest, then out
//   bow           drawn, an arrow of light on the string, and loosed
//   bare          bare hands, a book, an orb, a flask: both hands; an instrument is played ('play')
// With no `to` (a crowd, a scene) 'raise', 'cheer' and 'wave' are only that; a gun is never put up at the sky for it.
const RELEASE = 0.47;
// How far through the pose an act is. o.rel says when (in seconds) it is let go: the weapon is up well before, held there as
// long as the spell takes to gather, and swung in the last moment. o.hold: it is only gathered in this act, and let go in the next.
const chantLead = (rel) => Math.min(rel * 0.8, 0.7);
function chantP(act) {
  if (!act.rel) return act.t / act.dur;
  const lead = chantLead(act.rel), swing = Math.min(act.rel - lead, 0.12);
  if (act.t < lead) return 0.38 * act.t / lead;
  if (act.hold || act.t < act.rel - swing) return 0.38;
  return act.t < act.rel ? RELEASE - (RELEASE - 0.38) * (act.rel - act.t) / swing : RELEASE + (1 - RELEASE) * Math.min(1, (act.t - act.rel) / Math.max(0.05, act.dur - act.rel));
}
// what kind of thing is done with what they hold (for render/kindle.js): null when it is not done with the weapon at all
export function chantKind(model) { const u = model.userData, R = u.rig; return R?.kind === 'humanoid' && !R.tt ? chantOf('cast', u.holdAs || HELD_AS[u.weapon] || u.weapon || 'none', R, u) : null; }
const CHANTS = new Set(['cast', 'channel', 'raise', 'sweep', 'cheer', 'wave']);
const EMPTY = new Set(['none', 'fist', 'flask', 'cards']), PLAYED = new Set(['lute', 'fiddle', 'lyre', 'harp', 'flute', 'pipes', 'drum', 'wardrum', 'tambourine']);
const CHANT_KIND = { gun: 'gun', pistol: 'pistol', bow: 'bow', wand: 'wand', scepter: 'wand', staff: 'pole', spear: 'pole', halberd: 'pole', greatsword: 'two', flamberge: 'two', katana: 'two', greataxe: 'axe2', axe: 'head', mace: 'head', club: 'head', holy: 'head', hammer: 'head', whip: 'head' };
function chantOf(type, wpn, R, u) {
  if (!CHANTS.has(type) || wpn === 'gatling' || !R.rHand) return null;
  if (EMPTY.has(wpn)) return u.shield || R.busyL || R.cradle ? null : 'bare';
  if (wpn !== 'bow' && R.twin) return 'pair';
  if (PLAYED.has(wpn)) return 'play';
  const k = CHANT_KIND[wpn] || 'blade';
  return (k === 'two' || k === 'axe2') && (!R.foreL || u.shield || R.busyL || R.cradle) ? (k === 'two' ? 'blade' : 'head') : k;
}
// p of the way through it: the arms (as in animate), how far into the pose (w), how what each hand holds sits against the
// body, [pitch, lean, turn]: pitch 0 points it at the foe, a quarter turn less at the sky, a quarter more at the ground;
// lean tips it outward and turn swings it in across them. (An instrument: where its far end points and where its face
// looks, x counted outward.) two: both hands on it; over: up over the shoulder; touch: how far along it the free hand
// lies, in shares of its length past the fist (behind the fist when negative), and touchW how firmly.
const _qUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const _ch = { w: 0, al: null, alz: null, el: null, ar: null, arz: null, er: null, tx: 0.1, ty: 0, headX: 0, r: null, l: null, two: false, over: 0, touch: 0, touchW: 0 };
const SKY = -Math.PI / 2, GROUND = Math.PI / 2, ramp = (a, b, p) => { const x = Math.max(0, Math.min(1, (p - a) / (b - a))); return x * x * (3 - 2 * x); };
const HELD_TO_PLAY = {
  lute: { far: [-0.86, -0.42, 0.12], face: [0, 0.1, 1] }, harp: { far: [0, 1, 0.12], face: [0, 0, 1] }, flute: { far: [-1, 0.06, 0], face: [0, 0.4, 1] },
  pipes: { far: [0, 1, -0.15], face: [0, 0, 1] }, drum: { far: [-0.6, 0, 0.8], face: [0, 1, 0.1] }, tambourine: { far: [0, 1, 0.2], face: [0, 0, 1] },
};
function chantPose(kind, act, p, wpn, free) {
  const type = act.type, to = act.to || (type === 'cast' || type === 'channel' || type === 'sweep' ? 'at' : null), self = to === 'self';
  const C = _ch, beat = Math.sin(p * Math.PI * 6), L = (a, b, k) => a + (b - a) * k;
  C.w = ramp(0, 0.16, p) * (1 - ramp(0.84, 1, p)); C.al = C.alz = C.el = C.ar = C.arz = C.er = null; C.tx = 0.1; C.ty = C.headX = C.over = C.touch = C.touchW = 0; C.r = C.l = null; C.two = false;
  if (act.hold) C.w *= 1 - ramp(act.dur - 0.2, act.dur, act.t);
  const run = ramp(0.06, 0.38, p), go = ramp(0.39, 0.5, p), jump = p < 0.46 ? 0 : Math.max(0, 1 - (p - 0.46) / 0.24) * Math.min(1, (p - 0.46) / 0.05);
  // one arm at a time; `z` is how far out from the body it is held (either side: outward is the left arm's minus)
  const arm = (left, x, z, e) => { if (left) { if (free) { C.al = x; C.alz = -z; C.el = e; } } else { C.ar = x; C.arz = z; C.er = e; } };
  const both = (x, z, e) => { arm(false, x, z, e); arm(true, x, z, e); };
  const touch = (at, k) => { if (free) { C.touch = at; C.touchW = k; } };
  const open = () => arm(true, L(-0.5, -0.25, go), L(0.35, 0.6, go), -0.45); // the free arm, thrown back as it goes
  if (kind === 'play' && (to || type !== 'wave' && type !== 'cheer')) {
    const as = wpn === 'fiddle' ? 'lute' : wpn === 'lyre' ? 'harp' : wpn === 'wardrum' ? 'drum' : wpn, pick = Math.sin(p * Math.PI * 12);
    C.r = HELD_TO_PLAY[as]; C.tx = 0.04; C.headX = 0.12; C.ty = beat * 0.05;
    if (as === 'lute') { arm(false, -0.85, 0.5, -1.15); arm(true, -0.55 + pick * 0.1, 0.05, -1.05 + pick * 0.12); }
    else if (as === 'harp') { arm(false, -0.55, 0.35, -1.1); arm(true, -0.95 + beat * 0.12, 0.05 + pick * 0.08, -0.85); }
    else if (as === 'flute') { arm(false, -1.1, 0.75, -0.9); arm(true, -1.25, -0.2, -1.35 + pick * 0.06); }
    else if (as === 'pipes') { arm(false, -1.0, -0.15, -1.55); arm(true, -1.0, -0.15, -1.5); }
    else if (as === 'drum') { arm(false, -0.25, 0.3, -1.15); arm(true, -0.7 - Math.max(0, pick) * 0.5, 0.1, -0.9); }
    else { arm(false, -1.55 + pick * 0.12, 0.45, -0.9); arm(true, -1.3 + pick * 0.1, 0, -1.2); }
    return C;
  }
  if (!to) { // no magic in it: a crowd, a scene, a greeting
    const gun = kind === 'gun' || kind === 'pistol' || (kind === 'pair' && wpn === 'pistol'), sway = beat * 0.18;
    if (type === 'raise') { C.tx = -0.1; C.headX = -0.3; }
    if (kind === 'bare') { if (type === 'wave') arm(false, -2.75, 0.4 + beat * 0.35, -0.25); else both(-2.6 + (type === 'cheer' ? beat * 0.14 : 0), 0.42 + (type === 'cheer' ? sway * 0.6 : 0), -0.18); }
    else if (type === 'wave') { arm(false, -0.35, 0.3, -0.7); C.r = kind === 'bow' ? null : gun ? [0.75, 0.1] : [SKY + 0.2, 0.15]; if (kind === 'bow') arm(false, -2.75, 0.4 + beat * 0.35, -0.25); else arm(true, -2.75, 0.4 + beat * 0.35, -0.25); }
    else if (gun) { // held across the chest, and shaken there
      arm(false, -0.35 + beat * 0.1, 0.2, -1.05); C.two = kind === 'gun'; C.r = [-0.22, 0, 0.85]; if (kind === 'pair') { arm(true, -0.35 + beat * 0.1, 0.2, -1.05); C.l = C.r; } else if (!C.two) arm(true, -2.5, 0.4 + beat * 0.15, -0.35);
    } else {
      const high = (left) => arm(left, -2.7 + (type === 'cheer' ? beat * 0.12 : 0), 0.3, -0.12);
      C.r = type === 'raise' ? [SKY, 0] : [SKY + 0.08, 0.12 + sway];
      if (kind === 'bow') { high(true); C.l = [0, 0.04]; C.r = null; arm(false, -2.4, 0.4 + beat * 0.15, -0.35); }
      else if (kind === 'pair') { high(false); high(true); C.l = C.r; }
      else if (kind === 'two' || kind === 'axe2') { arm(false, -2.3 + (type === 'cheer' ? beat * 0.14 : 0), 0.1, -0.45); C.two = true; }
      else { high(false); if (type === 'cheer') arm(true, -2.4, 0.4 + beat * 0.15, -0.35); else arm(true, -1.15, 0.85, -0.3); }
    }
    return C;
  }
  if (act.hurl) { // thrown (render/shots.js): drawn back over the shoulder, and let go at the end of the arm; a pole or a knife flies point first, so it is level all the way
    const lf = !!act.left, line = wpn === 'javelin' || wpn === 'spear' || wpn === 'dagger' || wpn === 'twin_dagger', sg = lf ? -1 : 1, at = line ? [L(-0.12, 0.06, go), 0] : [L(-2.35, 0.1, go), L(0.2, 0, go)];
    arm(lf, L(line ? -2.35 : -2.5, -1.4, go), L(0.35, 0, go), L(line ? -1.7 : -1.35, -0.08, go)); if (kind !== 'pair') arm(!lf, L(-1.45, -0.25, go), L(0.05, 0.45, go), -0.25);
    if (lf) C.l = at; else C.r = at;
    C.ty = sg * L(0.55, -0.45, go); C.tx = L(-0.16, 0.3, go);
    return C;
  }
  const across = type === 'sweep';
  switch (kind) {
    case 'bare':
      if (self) { both(L(-0.8, -1.05, go), L(-0.1, 0.75, go), L(-1.75, -0.35, go)); C.tx = L(0.16, -0.08, go); C.headX = L(0.2, -0.12, go); } // gathered to the chest, then opened
      else if (across) { const x = L(-1.25, -1.45, go), z = L(1.1, -0.15, go); both(x, z, -0.25); C.tx = 0.05 + 0.15 * go; }
      else { both(L(-0.95, -1.5, go), L(0.0, 0.04, go), L(-1.65, -0.1, go)); C.tx = 0.02 + 0.16 * go; }
      break;
    case 'gun':
      C.two = true; C.tx = L(0.12, 0.1, go) - 0.24 * jump;
      if (self) { arm(false, -0.45, 0.1, -0.75); C.r = [L(0.3, 0.95, run) - 0.28 * jump, 0]; C.headX = 0.22; }
      else { arm(false, -1.02 + 0.14 * jump, 0.1, -0.95); C.r = [0.04 - 0.24 * jump, 0]; }
      break;
    case 'pistol':
      if (self) { arm(false, -0.72 - 0.25 * jump, 0.12, -0.25); C.r = [L(0.4, 0.95, run) - 0.45 * jump, 0]; C.headX = 0.2; touch(0.45, 1 - go); if (go) open(); }
      else { arm(false, L(-0.95, -1.52, go) - 0.2 * jump, L(0.0, -0.04, go), L(-1.35, -0.08, go)); C.r = [-0.5 * jump, 0]; C.ty = L(-0.1, 0.22, go); open(); touch(L(0.15, 0.8, run), 1 - go); }
      break;
    case 'blade':
      if (self) { arm(false, L(-1.12, -0.8, go), -0.3, L(-1.0, -0.85, go)); C.r = [GROUND, 0]; C.headX = 0.26; C.tx = 0.12; arm(true, -0.8, -0.2, -1.2); touch(-0.16, 1); }
      else {
        arm(false, L(-0.72, -1.45, go), L(0.12, across ? 0.4 : -0.05, go), L(-1.5, -0.08, go)); C.r = [L(-0.42, 0.02, go), 0, L(1.15, across ? -0.45 : 0, go)]; C.ty = L(-0.3, across ? 0.45 : 0.2, go); C.tx = 0.08 + 0.14 * go;
        if (free) { open(); touch(L(0.12, 0.8, run), 1 - go); } else { C.r = [L(-0.1, 0.02, go), 0, 0]; arm(false, L(-0.35, -1.5, go), L(0.45, -0.05, go), L(-1.95, -0.08, go)); C.ty = L(0.35, -0.2, go); }
      }
      break;
    case 'head':
      if (self) { arm(false, L(-1.2, -0.75, go), -0.3, L(-1.15, -0.8, go)); C.r = [GROUND, 0]; C.headX = 0.26; C.tx = L(0.02, 0.2, go); if (wpn !== 'whip') { arm(true, -0.8, -0.2, -1.2); touch(-0.2, 1); } }
      else { arm(false, L(-0.7, -1.35, go), L(0.5, -0.02, go), L(-1.95, -0.1, go)); C.r = [L(-2.05, across ? 0 : 0.22, go), L(0.3, 0, go), across ? L(-0.3, 0.3, go) : 0]; C.ty = L(0.4, -0.3, go); C.tx = L(-0.04, 0.26, go); arm(true, L(-1.25, -0.3, go), L(0.05, 0.5, go), -0.4); }
      break;
    case 'two':
      C.two = true;
      if (self) { arm(false, L(-1.2, -0.85, go), 0, L(-0.95, -0.8, go)); C.r = [GROUND, 0]; C.headX = 0.26; C.tx = 0.12; }
      else { arm(false, L(-0.75, -1.3, go), 0.1, L(-1.1, -0.35, go)); C.r = [L(-0.3, 0.05, go), 0, L(-1.35, across ? 0.7 : 0.08, go)]; C.ty = L(0.5, across ? -0.45 : -0.2, go); C.tx = L(0.02, 0.2, go); }
      break;
    case 'axe2':
      C.two = true;
      if (self) { arm(false, L(-1.3, -0.8, go), 0, L(-1.0, -0.75, go)); C.r = [GROUND, 0]; C.headX = 0.26; C.tx = L(0, 0.2, go); }
      else { arm(false, L(-1.75, -1.1, go), 0.1, L(-1.0, -0.35, go)); C.over = 1 - go; C.r = [L(-2.0, 0.3, go), L(0.35, 0, go)]; C.ty = L(0.3, -0.15, go); C.tx = L(-0.14, 0.3, go); }
      break;
    case 'pole':
      if (self) { arm(false, L(-1.0, -0.72, go), 0.35, L(-0.85, -0.8, go)); C.r = [SKY + 0.04, 0.03]; C.headX = 0.12; arm(true, L(-0.9, -0.8, go), L(0.0, 0.7, go), L(-1.6, -0.5, go)); }
      else if (wpn === 'staff') { arm(false, L(-0.7, -1.4, go), 0.12, L(-1.15, -0.1, go)); C.ty = L(0.25, -0.2, go); C.r = [L(SKY + 0.15, SKY + 0.75, go), 0]; arm(true, L(-1.0, -0.4, go), L(0.1, 0.5, go), L(-1.2, -0.4, go)); }
      else { C.two = true; arm(false, L(-0.1, -1.3, go), 0.3, L(-1.45, -0.12, go)); C.r = [0.04, 0]; C.ty = L(0.4, -0.3, go); C.tx = L(0.02, 0.3, go); }
      break;
    case 'wand': {
      const a = p * Math.PI * 7, s = (1 - go) * 0.3; // its tip draws a small ring as it gathers
      if (self) { arm(false, L(-0.9, -1.1, go), L(-0.1, 0.35, go), L(-1.5, -0.7, go)); C.r = [L(-1.0, -0.9, go) + Math.sin(a) * s, L(0, 0.35, go), Math.cos(a) * s]; arm(true, L(-0.8, -0.9, go), L(0.0, 0.7, go), L(-1.5, -0.5, go)); }
      else { arm(false, L(-0.75, -1.5, go), 0.12, L(-1.7, -0.08, go)); C.r = [L(-0.75, 0, go) + Math.sin(a) * s, 0, Math.cos(a) * s]; C.ty = L(0.25, -0.25, go); arm(true, L(-0.6, -0.3, go), L(0.2, 0.5, go), -0.6); }
      break;
    }
    case 'pair': {
      const gun = wpn === 'pistol', fan = wpn === 'fans';
      if (self) { both(L(-0.95, gun ? -0.7 : -0.6, go), L(-0.12, 0.5, go), L(-1.2, -0.3, go)); C.r = C.l = gun ? [L(0.3, 0.95, run) - 0.4 * jump, 0.05] : fan ? [SKY + 0.4, L(-0.3, 0.8, go)] : [L(SKY + 0.4, 1.0, go), L(-0.45, 0.4, go)]; C.headX = 0.15; }
      else if (gun) { both(L(-0.9, -1.5, go) - 0.18 * jump, L(-0.12, 0.02, go), L(-1.35, -0.08, go)); C.r = C.l = [-0.45 * jump, 0]; }
      else if (across) { both(L(-0.95, -1.4, go), L(-0.35, 0.55, go), L(-1.35, -0.15, go)); C.r = C.l = [L(SKY + 0.35, fan ? -0.9 : 0, go), 0, L(0.5, fan ? 0 : -0.5, go)]; }
      else { both(L(-0.95, -1.5, go), L(-0.22, 0.04, go), L(-1.4, -0.1, go)); C.r = C.l = [L(SKY + 0.1, fan ? -1.1 : 0.0, go), L(-0.45, 0.02, go)]; }
      break;
    }
    default: // the bow (built along the other axis: upright is pitch 0)
      C.l = [0, 0.03];
      if (self) { arm(true, -0.5, 0.42, -0.55); arm(false, L(-0.85, -1.0, go), L(-0.1, 0.75, go), L(-1.75, -0.35, go)); }
      else {
        const back = ramp(0.1, 0.38, p);
        C.al = -1.55; C.alz = -0.1; C.el = -0.05; C.ty = 0.5;
        arm(false, L(L(-1.55, -1.45, back), -1.2, go), L(L(0.3, -0.3, back), -0.7, go), L(L(-0.8, -2.0, back), -0.8, go));
      }
  }
  return C;
}
// What a hand holds, turned so against the body (chantPose; sx: which side of them that hand is on).
const _az = new THREE.Vector3(0, 0, 1);
function holdTurn(q, at, sx) {
  if (Array.isArray(at)) { q.setFromAxisAngle(_up, -(at[2] || 0) * sx); return q.multiply(_qt.setFromAxisAngle(_az, -at[1] * sx)).multiply(_qt.setFromAxisAngle(_ax, at[0])); }
  _vz.set(at.far[0] * sx, at.far[1], at.far[2]).normalize(); _vx.set(at.face[0] * sx, at.face[1], at.face[2]).addScaledVector(_vz, -(at.face[0] * sx * _vz.x + at.face[1] * _vz.y + at.face[2] * _vz.z)).normalize();
  return q.setFromRotationMatrix(_ma.makeBasis(_vx, _vy.crossVectors(_vz, _vx), _vz));
}
// Turn a hand so that what it holds sits against the body as `aim` says, whatever the arm is doing (k: how far there).
function armTurn(R, left, hand, aim, k) {
  _qp.copy(R.torso.quaternion).multiply((left ? R.armL : R.armR).quaternion);
  const f = left ? R.foreL : R.foreR;
  if (f) _qp.multiply(f.quaternion);
  hand.slerp(_qp.invert().multiply(aim), k);
}
// A shield is strapped to the outside of the forearm, and hangs so at rest; in a fight its face is turned to the foe,
// `out` a little to the side, held upright however the arm is bent.
const _qs = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
function faceShield(R, up, out, k, both) {
  const m = R.mirror ? -1 : 1;
  if (up) armTurn(R, true, R.lHand.quaternion, _qs.setFromAxisAngle(_up, m * (Math.PI / 2 - out)), k); else R.lHand.quaternion.slerp(_qs.identity(), k);
  if (!both) return;
  if (up) armTurn(R, false, R.rHand.quaternion, _qs.setFromAxisAngle(_up, -m * (Math.PI / 2 - out)), 1); // (holdWeapon has just set the right hand straight)
}
// How far a weapon reaches along its shaft, either side of where it was made to be held.
function shaftSpan(R) {
  const w = R.rWeapon;
  if (w.userData.span) return w.userData.span;
  let lo = Infinity, hi = -Infinity;
  w.traverse((o) => { const g = o.geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox(); const x = R.staff ? 'y' : 'z'; lo = Math.min(lo, g.boundingBox.min[x]); hi = Math.max(hi, g.boundingBox.max[x]); });
  return (w.userData.span = lo < hi ? [lo, hi] : null);
}
// A pole at rest slides through the fist until its butt is on the floor (the fist is raised out in front, and a
// long shaft would otherwise hang in the air or sink into the ground), or `lift` above it as it is carried on a
// stride; else it is held `slide` voxels up from where it was made to be.
const _pp = new THREE.Vector3(), _pd = new THREE.Vector3();
function restPole(R, floor, dt, lift = 0, slide = 0) {
  const w = R.rWeapon, span = floor && shaftSpan(R);
  let want = slide * FOLK_S;
  if (span) {
    const [lo, hi] = span;
    R.rHand.updateWorldMatrix(true, false);
    R.frame.worldToLocal(_pp.setFromMatrixPosition(R.rHand.matrixWorld));          // the fist, feet at 0
    R.frame.worldToLocal(_pd.set(0, 0, 1).applyMatrix4(R.rHand.matrixWorld)).sub(_pp); // the shaft's way up
    if (_pd.y > 0.5) want = Math.max(-(hi - lo) * 0.4, Math.min(-lo - 2 * FOLK_S, ((0.3 + lift) * FOLK_S - _pp.y) / _pd.y - lo));
  }
  w.position.z += (want - w.position.z) * Math.min(1, dt * 12);
  if (!want && Math.abs(w.position.z) < 1e-4) w.position.z = 0;
  if (R.staff) w.position.x = -Math.tan(w.rotation.z) * w.position.z; // (Frieren's and Rudeus's lean a little: slid along themselves, still through the fist)
}
// where the left fist closes on a two-handed weapon, in the weapon's voxels along it from the right fist
const GRIP2 = { staff: -13, greatsword: -7, flamberge: -7, greataxe: -11, spear: 14, halberd: 12, katana: -6, gun: 16, shotgun: 15, rifle: 18, repeater: 18, assault_rifle: 21 };
// how far a fired pistol's muzzle has jumped (0..1 of the shot; the ball leaves at 0.4)
const kick = (p) => (p < 0.38 ? 0 : p < 0.46 ? 0.55 * (p - 0.38) / 0.08 : Math.max(0, 0.55 * (1 - (p - 0.46) / 0.4)));
const ONE_HAND_ACTS = new Set(['jab', 'drink', 'cast', 'channel', 'raise', 'block', 'dodge', 'stagger', 'cheer', 'wave', 'draw', 'shoot', 'bow', 'work', 'punch', 'sweep']);
const _gt = new THREE.Vector3(), _gv = new THREE.Vector3();
// Two-bone reach for the left arm: bend the elbow until the fist is as far from the shoulder as the grip
// point is, then turn the upper arm (about z, then x, as its rotation is applied) to point the fist at it.
const _gq = new THREE.Quaternion(), _gq2 = new THREE.Quaternion();
function gripWithBoth(model, R, gz, mid, level, over = 0, aim = null, aimW = 0) {
  const armF = R.armL.parent, foreF = R.foreL.parent, lean = R.staff ? -Math.tan(R.rWeapon.rotation.z) : 0; // (a staff that leans in the fist: gripStaff)
  model.updateMatrixWorld(true);
  if (mid) {
    // swing the right arm in or out (about z) until its fist is in front of the middle of the chest
    const want = (Math.sign(R.armR.parent.position.x) || 1) * (1.5 * (1 - over) + (R.headW || 5) * over) * FOLK_S;
    const fx = (z) => { R.armR.rotation.z = z; R.armR.updateMatrixWorld(true); return R.torso.worldToLocal(_gv.setFromMatrixPosition(R.rHand.matrixWorld)).x - want; };
    let lo = -1.3, hi = 1.3, flo = fx(lo);
    const fhi = fx(hi);
    if (flo * fhi > 0) fx(Math.abs(flo) < Math.abs(fhi) ? lo : hi);
    else { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2, fm = fx(m); if (fm * flo > 0) { lo = m; flo = fm; } else hi = m; } fx((lo + hi) / 2); }
  }
  if (level) {
    // a levelled spear points straight ahead of the body, a little down, whatever the arm is doing
    R.rHand.parent.getWorldQuaternion(_gq); R.body.getWorldQuaternion(_gq2);
    R.rHand.quaternion.copy(_gq.invert().multiply(_gq2)); R.rHand.rotateX(0.1);
    R.rHand.updateMatrixWorld(true);
  } else if (aim) {
    // a thrust or a parry: the weapon turned as it should sit against the body (animate)
    R.rHand.parent.getWorldQuaternion(_gq); R.body.getWorldQuaternion(_gq2);
    R.rHand.quaternion.slerp(_gq.invert().multiply(_gq2).multiply(aim), aimW);
    R.rHand.updateMatrixWorld(true);
  }
  const handAt = (b) => { R.foreL.rotation.x = b; R.foreL.updateMatrix(); return _gv.copy(R.lHand.position).applyMatrix4(R.foreL.matrix).applyMatrix4(foreF.matrix); };
  // the left fist takes the grip where it can reach it: from the usual place, sliding along toward the right
  // fist (and on a pole, past it down the butt of the shaft, as when the arms are thrust out)
  const reach = handAt(0).length() * 0.98, end = gz > 0 ? -18 : -3;
  let best = Infinity, bg = gz;
  for (let g = gz; g * Math.sign(gz) >= end * Math.sign(gz); g -= Math.sign(gz)) {
    _gt.set(g * lean * FOLK_S, 0, g * FOLK_S).applyMatrix4(R.rHand.matrixWorld);
    armF.worldToLocal(_gt);
    const l = _gt.length();
    if (l < best) { best = l; bg = g; }
    if (l <= reach) break;
  }
  if (best > reach) { _gt.set(bg * lean * FOLK_S, 0, bg * FOLK_S).applyMatrix4(R.rHand.matrixWorld); armF.worldToLocal(_gt); }
  reachLeft(R, handAt);
}
// The free hand laid on what the other holds, `at` of its length along from the fist (chantPose), k of the way there.
const _gw = new THREE.Vector3();
function touchHeld(model, R, at, k) {
  const armF = R.armL.parent, foreF = R.foreL.parent, span = shaftSpan(R);
  if (!span) return;
  model.updateMatrixWorld(true);
  const w = R.rWeapon, z = at >= 0 ? span[1] * at : Math.max(span[0], span[1] * at);
  if (R.staff) _gt.set(0, z, 0); else _gt.set(0, 0, z);
  armF.worldToLocal(_gt.applyMatrix4(w.matrixWorld)); _gw.set(R.armL.rotation.x, R.foreL.rotation.x, R.armL.rotation.z);
  reachLeft(R, (b) => { R.foreL.rotation.x = b; R.foreL.updateMatrix(); return _gv.copy(R.lHand.position).applyMatrix4(R.foreL.matrix).applyMatrix4(foreF.matrix); });
  const mix = (a, b) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
  R.armL.rotation.x = mix(_gw.x, R.armL.rotation.x); R.armL.rotation.z = mix(_gw.z, R.armL.rotation.z); R.foreL.rotation.x = _gw.y + (R.foreL.rotation.x - _gw.y) * k;
}
// (the point to reach is _gt, seen from the shoulder; handAt(b): where the fist is with the elbow bent by b)
function reachLeft(R, handAt) {
  const d = _gt.length();
  let b;
  if (d >= handAt(0).length()) b = 0;
  else if (d <= handAt(-2.6).length()) b = -2.6;
  else { let lo = -2.6, hi = 0; for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (handAt(mid).length() > d) hi = mid; else lo = mid; } b = (lo + hi) / 2; }
  const v = handAt(b);
  if (d > v.length()) _gt.multiplyScalar(v.length() / d); // out of reach even so: point the straight arm at it
  const rv = Math.hypot(v.x, v.y), phi = Math.atan2(v.y, v.x);
  const az = -Math.acos(Math.max(-1, Math.min(1, _gt.x / rv))) - phi;
  const wy = v.x * Math.sin(az) + v.y * Math.cos(az), wz = v.z;
  let ax = Math.atan2(_gt.z, _gt.y) - Math.atan2(wz, wy);
  if (ax > Math.PI) ax -= Math.PI * 2; else if (ax < -Math.PI) ax += Math.PI * 2;
  R.armL.rotation.x = ax; R.armL.rotation.z = az; R.foreL.rotation.x = b;
}
export function playAction(model, type, dur = 0.5, o = {}) { model.userData.act = { type, t: 0, dur, ...o }; }
// The attack animation that suits what the model is holding.
export function attackAnim(model) {
  const w = model.userData.weapon;
  if (model.userData.rig?.kind !== 'humanoid') return 'attack';
  if (model.userData.strike) return model.userData.strike;
  if (!w || w === 'none' || w === 'fist') return 'punch';
  if (w === 'spear' || w === 'banner' || w === 'dagger' || w === 'twin_dagger' || w === 'rapier' || w === 'javelin') return 'thrust';
  if (w === 'club' || w === 'mace' || w === 'holy' || w === 'hammer' || w === 'greataxe' || w === 'flamberge' || w === 'axe' || w === 'halberd' || w === 'scepter') return 'smash';
  if (w === 'bow') return 'draw';
  if (w === 'staff') return 'smash'; // brought down with both hands
  if (w === 'orb' || w === 'grimoire') return 'cast';
  if (isGun(w) || w === 'shuriken' || w === 'kunai' || w === 'flask') return 'shoot'; // a thrown blade leaves the hand
  return 'slash'; // a sword's cut, and a whip's lash
}
export function flash(model) { model.userData.flash = 0.25; }
// a model's own materials: one, or a ghost's two (its body seen through, what it wears solid)
const matsOf = (model) => model.userData.mats || (model.userData.mat ? [model.userData.mat] : []);
export function setGlow(model, r, g, b) { model.userData.glow = [r, g, b]; for (const m of matsOf(model)) m.emissive.setRGB(r, g, b); }
// hidden in battle: the whole of it fades (a ghost's body further than it already is), and comes back as it was
export function setFaded(model, on) {
  for (const m of matsOf(model)) { const base = m.userData.opacity ?? 1; m.transparent = on || base < 1; m.opacity = base * (on ? 0.35 : 1); m.needsUpdate = true; }
}
export function disposeModel(model) {
  if (model.userData.rig?.kind === 'gate') { disposeGate(model); return; }
  model.traverse((o) => { if (o.material && o.material !== shadowMat && o.material.dispose && !o.geometry?.isSharedVoxel) { /* geometries are cached and shared */ } }); for (const m of matsOf(model)) m.dispose(); for (const g of model.userData.farGeos || []) g.dispose(); for (const m of model.userData.farMats || []) m.dispose(); }

// Presets for named and generic characters. Returns a model.
export const PRESETS = {
  // Hellsing the Revenant, the owner's own guest (render/hellsing.js draws him; this is what else asks about him)
  hellsing: { race: 'dhampir', sex: 'm', armor: 'cloth', armorCol: 0x1d1a20, weapon: 'shotgun', metal: 'silver', hair: 0xd6d8e0, hairStyle: 2, skin: 0xf0ddd6, scale: 1.09 },
  ainz: { race: 'skeleton', armor: 'robe', armorCol: 0x1c1a28, trim: 0xd6b040, helm: 'mask', weapon: 'staff', metal: 'guild', cape: 0x1c1a28, skin: 0xe8e4da, regalia: true, gloves: 0x4a4652, scale: 1.08 },
  ainz_unmasked: { race: 'skeleton', armor: 'robe', armorCol: 0x1c1a28, trim: 0xd6b040, helm: 'none', weapon: 'staff', metal: 'guild', cape: 0x1c1a28, skin: 0xe8e4da, regalia: true, scale: 1.08 },
  // with the sword and the round shield he is learning to use (game/raid.js)
  ainz_warrior: { race: 'skeleton', armor: 'robe', armorCol: 0x1c1a28, trim: 0xd6b040, helm: 'none', weapon: 'sword', metal: 'dark', shield: true, cape: 0x1c1a28, skin: 0xe8e4da, regalia: true, scale: 1.08 },
  // Named people always have their own sex and hair: a preset without them would be drawn from the seed, and the same
  // man could turn up as a woman in one battle and with long curls in the next.
  momon: { race: 'human', sex: 'm', hairStyle: 0, armor: 'darkplate', armorCol: 0x1a1820, helm: 'momon', weapon: 'twin', metal: 'dark', cape: 0x8a1a1a, scale: 1.08 },
  nabe: { race: 'human', sex: 'f', armor: 'cloth', shirt: 0x5a3a2a, pants: 0x2a2a2a, hair: 0x101010, hairStyle: 3, cape: 0x6a4a2a, skin: 0xf0d0b8 },
  // Albedo in her white gown, and in Hermes Trismegistus; both carry the bardiche 3F
  albedo: { race: 'demon', sex: 'f', canon: 'albedo', weapon: 'halberd', metal: 'bardiche' },
  albedo_armor: { race: 'demon', sex: 'f', canon: 'albedo_armor', weapon: 'halberd', metal: 'bardiche', scale: 1.04 },
  death_knight: { race: 'skeleton', armor: 'darkplate', armorCol: 0x1e1c24, helm: 'horned', weapon: 'flamberge', metal: 'dark', shield: 'tower', scale: 1.55, cape: 0x3a0a0a },
  elder_lich: { race: 'skeleton', armor: 'robe', armorCol: 0x3a2a4a, helm: 'cowl', weapon: 'staff', metal: 'dark' },
  skeleton: { race: 'skeleton', armor: 'cloth', weapon: 'sword', metal: 'iron', shield: true },
  skeleton_archer: { race: 'skeleton', armor: 'cloth', weapon: 'bow', metal: 'wood' },
  zombie: { race: 'zombie', armor: 'cloth', shirt: 0x5a5040, pants: 0x3a3428 },
  ghoul: { race: 'zombie', armor: 'cloth', shirt: 0x3a3428, pants: 0x2a2620, skin: 0x8a9a7a },
  goblin: { race: 'goblin', armor: 'hide', weapon: 'club', metal: 'wood' },
  goblin_archer: { race: 'goblin', armor: 'hide', weapon: 'bow', metal: 'wood' },
  goblin_shaman: { race: 'goblin', armor: 'robe', armorCol: 0x5a4a2a, weapon: 'staff', metal: 'wood' },
  hobgoblin: { race: 'goblin', armor: 'leather', weapon: 'axe', scale: 1.0, shield: true },
  // the Goblin General's army at Carne (data/monsters.js): the looks are this game's (the Redcaps in red hoods)
  goblin_heavy: { race: 'goblin', armor: 'plate', armorCol: 0x6a6e76, helm: 'helm', weapon: 'sword', metal: 'iron', shield: true, scale: 1.05 },
  goblin_mage: { race: 'goblin', armor: 'robe', armorCol: 0x2a3a6a, weapon: 'staff', metal: 'wood' },
  goblin_cleric: { race: 'goblin', armor: 'robe', armorCol: 0xc8c0a0, weapon: 'mace', metal: 'iron' },
  redcap: { race: 'goblin', armor: 'leather', armorCol: 0x9a1a1a, helm: 'hood', weapon: 'axe', metal: 'steel', scale: 1.05 },
  carne_militia: { race: 'human', armor: 'cloth', shirt: 0x6a7a4a, pants: 0x4a4030, weapon: 'bow', metal: 'wood' },
  ogre: { race: 'orc', armor: 'hide', weapon: 'club', scale: 1.7, skin: 0xa08a60 },
  troll: { race: 'orc', armor: 'hide', weapon: 'club', scale: 1.9, skin: 0x5a6a5a },
  // the bafolk war bands at the Holy Kingdom's front (data/monsters.js): hide and bone, the look this game's
  bafolk_warrior: { race: 'bafolk', sex: 'm', armor: 'hide', armorCol: 0x5a4a32, weapon: 'axe', metal: 'iron' },
  bafolk_archer: { race: 'bafolk', sex: 'f', armor: 'hide', armorCol: 0x4a3e2a, weapon: 'bow', metal: 'wood' },
  bafolk_shaman: { race: 'bafolk', sex: 'm', armor: 'robe', armorCol: 0x3a3a4a, weapon: 'staff', metal: 'wood', skin: 0x9a948a },
  bafolk_chief: { race: 'bafolk', sex: 'm', armor: 'leather', armorCol: 0x3a2018, weapon: 'greataxe', metal: 'iron', scale: 1.15, cape: 0x5a1a12, skin: 0x2a2624 },
  bandit: { race: 'human', armor: 'leather', helm: 'hood', armorCol: 0x3a3428, weapon: 'sword' },
  mercenary: { race: 'human', armor: 'chain', weapon: 'sword', shield: true },
  merc_captain: { race: 'human', armor: 'leather', weapon: 'sword', metal: 'steel', hair: 0x5a4a3a },
  knight_disguised: { race: 'human', armor: 'plate', helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0x8a2a2a },
  soldier: { race: 'human', armor: 'chain', helm: 'helm', weapon: 'spear', shield: true },
  guard: { race: 'human', armor: 'chain', helm: 'helm', weapon: 'spear', cape: 0x8a2a2a },
  // Gazef Stronoff: a muscular man of about thirty, his face sun-darkened and lined, short trimmed black hair, sharp black
  // eyes (the books); a short black beard (his anime design); plain plate armour and a sword when he is without the
  // Kingdom's treasures. The red cape is this game's choice, in the Kingdom's colour.
  gazef: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0x9aa0a8, weapon: 'sword', metal: 'steel', hair: 0x141414, hairStyle: 0, eyes: 0x141414, beard: 'short', lines: true, build: 'stocky', cape: 0x8a2a2a, skin: 0xb07850 },
  scripture: { race: 'human', armor: 'robe', armorCol: 0xd8d4c8, helm: 'hood', weapon: 'wand', metal: 'gold' },
  nigun: { race: 'human', sex: 'm', hairStyle: 0, armor: 'priest', armorCol: 0xe0dcd0, weapon: 'wand', metal: 'gold', hair: 0x2a2a2a },
  angel: { race: 'angel', armor: 'plate', armorCol: 0xe8e4d8, helm: 'greathelm', weapon: 'sword', metal: 'flame' },
  clementine: { race: 'human', sex: 'f', armor: 'leather', armorCol: 0x2a2a30, weapon: 'twin_dagger', metal: 'orichalcum', hair: 0xd8c070, cape: 0x1a1a1a },
  khajit: { race: 'human', sex: 'm', armor: 'robe', armorCol: 0x2a1a2a, weapon: 'staff', metal: 'dark', hairStyle: 0, hair: 0xd0c8b0 },
  brain: { race: 'human', sex: 'm', hairStyle: 1, armor: 'cloth', shirt: 0x4a4a5a, weapon: 'katana', metal: 'steel', hair: 0x4a3a2a },
  // Sebas Tian, the Tomb's butler, in the capital (a white-haired, white-bearded old man in a black butler's coat;
  // he fights bare-handed), and Climb, Princess Renner's young soldier, in his plain white armour
  sebas: { race: 'human', sex: 'm', hairStyle: 20, armor: 'cloth', shirt: 0x14141a, pants: 0x14141a, weapon: 'none', hair: 0xe0e0e0, beard: true, skin: 0xd8a888 },
  climb: { race: 'human', sex: 'm', hairStyle: 0, armor: 'plate', armorCol: 0xd8d8d0, weapon: 'sword', metal: 'steel', hair: 0xb89a5a },
  // The Six Arms night (sim/live_events.js six_arms). Kinds of fighter from the books; their looks here are this game's.
  zero: { race: 'human', sex: 'm', hairStyle: 0, hair: 0x1a1612, armor: 'cloth', shirt: 0x2a2420, pants: 0x2a2420, weapon: 'fist', build: 'stocky', skin: 0xb07850, scale: 1.08 },
  succulent: { race: 'human', sex: 'm', armor: 'priest', armorCol: 0x14141a, apron: 0xe8e4da, helm: 'maid', weapon: 'sword', metal: 'steel', hair: 0x6a4a2a, hairStyle: 1, skin: 0xe8c0a0 },
  // Succulent as himself (the Ranked Ladder's Six Arms, game/pghouse.js): a fencer in dark fine clothes; this game's own
  // look, not his design in the story
  succulent_own: { race: 'human', sex: 'm', armor: 'fine', armorCol: 0x1e1a24, weapon: 'sword', metal: 'steel', hair: 0x6a4a2a, hairStyle: 1, skin: 0xe8c0a0, build: 'slim' },
  peshurian: { race: 'human', sex: 'm', armor: 'darkplate', armorCol: 0x2a2830, helm: 'greathelm', weapon: 'sword', metal: 'steel' },
  malmvist: { race: 'human', sex: 'm', armor: 'fine', armorCol: 0x3a2a4a, weapon: 'sword', metal: 'steel', hair: 0x2a2018, hairStyle: 1, build: 'slim' },
  edstrom: { race: 'human', sex: 'f', armor: 'leather', armorCol: 0x6a2a3a, weapon: 'twin', metal: 'steel', hair: 0x1a1410, hairStyle: 3 },
  davernoch: { race: 'skeleton', armor: 'robe', armorCol: 0x2a1a3a, helm: 'cowl', weapon: 'staff', metal: 'dark' },
  lockmeier: { race: 'human', sex: 'm', armor: 'leather', armorCol: 0x4a3a2a, weapon: 'dagger', metal: 'steel', hair: 0x5a4a3a, hairStyle: 1, beard: 'stubble' },
  tuare: { race: 'human', sex: 'f', armor: 'priest', armorCol: 0x14141a, apron: 0xe8e4da, helm: 'maid', weapon: 'none', hair: 0x6a4a2a, hairStyle: 'short', skin: 0xe8c0a0 },
  // Shalltear's three forms: her gown and parasol, her crimson Valkyrie armour with the Spuit Lance, the True Vampire
  shalltear: { race: 'vampire', sex: 'f', canon: 'shalltear', weapon: 'staff', metal: 'parasol', scale: 0.85 },
  shalltear_armor: { race: 'vampire', sex: 'f', canon: 'shalltear_armor', weapon: 'spear', metal: 'spuit', scale: 0.85 },
  shalltear_true: { race: 'vampire', sex: 'f', canon: 'shalltear_true', weapon: 'none', scale: 0.9 },
  cocytus: { race: 'insectoid', sex: 'm', canon: 'cocytus', weapon: 'halberd', metal: 'fang', scale: 1.4 },
  lizardman: { race: 'lizardman', armor: 'hide', weapon: 'spear', metal: 'iron' },
  // Zenberu Gugu, "Rampaging Giant Arm": a big, bare-handed lizardman whose right arm is far bigger than his left
  zenberu: { race: 'lizardman', sex: 'm', armor: 'hide', weapon: 'none', scale: 1.3, bulky: true, bigArm: 1.4 },
  // Zaryusu Shasha with Frost Pain (as his record in sim/npcs.js has him)
  zaryusu: { race: 'lizardman', sex: 'm', armor: 'hide', weapon: 'sword', metal: 'cold' },
  // Foresight, the worker team of Arwintar (sim/cityfolk.js): Hekkeran's two blades and Roberdyck's priest's robe
  // are the story's; colours and the rest of their looks are this game's
  hekkeran: { race: 'human', sex: 'm', armor: 'leather', armorCol: 0x5a4a3a, weapon: 'twin', metal: 'steel', hair: 0x3a2a1a, hairStyle: 1 },
  imina: { race: 'half_elf', sex: 'f', armor: 'leather', armorCol: 0x3a4a2a, weapon: 'bow', metal: 'wood', hair: 0x8a6a3a, hairStyle: 3 },
  roberdyck: { race: 'human', sex: 'm', armor: 'priest', armorCol: 0x6a6a7a, weapon: 'mace', metal: 'steel', hair: 0x2a2018, beard: true },
  arche: { race: 'human', sex: 'f', armor: 'robe', armorCol: 0x3a3a5a, weapon: 'staff', metal: 'wood', hair: 0xe8d08a, hairStyle: 'short', build: 'slim' },
  // The other teams of the workers' night at the Tomb (sim/live_events.js workers_raid, game/raid.js). Gringham, huge
  // in his plate; Erya Uzruth, the arena swordsman, and his three elf slaves; old Parpatra Ogrion, "Green Leaf", in
  // armour of green dragon scales (the books; that it is plate-shaped and the colours are this game's). The rest of
  // their looks are this game's.
  gringham: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0x6a6a72, weapon: 'mace', metal: 'steel', hair: 0x2a1a10, hairStyle: 0, beard: 'short', build: 'stocky', scale: 1.12 },
  erya: { race: 'human', sex: 'm', armor: 'fine', armorCol: 0x2a3a6a, trim: 0xd4a82a, weapon: 'sword', metal: 'steel', hair: 0xd8c070, hairStyle: 1, build: 'slim' },
  elf_slave: { race: 'elf', sex: 'f', armor: 'cloth', shirt: 0x8a8070, pants: 0x5a5040, weapon: 'staff', metal: 'wood', hairStyle: 'long', build: 'slim' },
  parpatra: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0x3a7a3a, trim: 0x2a4a2a, weapon: 'spear', metal: 'steel', hair: 0xe8e6ea, hairStyle: 0, beard: 'long', lines: true, build: 'slim' },
  // The Tomb's Old Guarders (skeleton warriors in old mail with round shields: the look is this game's), and two of the
  // Pleiades as the Ninth Floor draws them (data/ninth_folk.js): Yuri Alpha, a dullahan with her hair in a bun and
  // her spectacles, who fights with her fists; Entoma Vasilissa Zeta, an insect in a maid's dress
  old_guarder: { race: 'skeleton', armor: 'chain', armorCol: 0x5a5a5a, helm: 'helm', weapon: 'sword', metal: 'iron', shield: true },
  yuri: { race: 'dullahan', sex: 'f', armor: 'priest', armorCol: 0x3e2440, trim: 0xc9a227, apron: 0xeee6d6, helm: 'maid', hair: 0x1a1a1a, hairStyle: 'bun', glasses: 0xc9a227, weapon: 'fist', metal: 'steel' },
  entoma: { race: 'insectoid', sex: 'f', armor: 'priest', armorCol: 0x3e2440, trim: 0xc9a227, apron: 0xeee6d6, helm: 'maid', skin: 0x5a3a4a, antennae: 'plumed', eyes: 0xe0a030, weapon: 'none', scale: 0.84 },
  // Gondo Firebeard of Feo Jera (sim/cityfolk.js): a dwarf smith with a red beard
  // a soldier of Feo Jera's garrison, as sim/cityfolk.js dresses them
  dwarf_soldier: { race: 'dwarf', sex: 'm', armor: 'chain', armorCol: 0x7a7e86, helm: 'helm', weapon: 'axe', metal: 'steel', shield: true, cape: 0x8a2a1a, beard: true },
  gondo: { race: 'dwarf', sex: 'm', armor: 'cloth', shirt: 0x6a4a2a, pants: 0x3a2a1a, apron: true, weapon: 'mace', metal: 'iron', hair: 0xb8401a, beard: true, bulky: true },
  lupusregina: { race: 'human', sex: 'f', armor: 'priest', armorCol: 0x1a1a1a, helm: 'maid', weapon: 'holy', hair: 0xa02020, hairStyle: 3, skin: 0xd8a888 },
  narberal: { race: 'human', sex: 'f', armor: 'priest', armorCol: 0x14141a, helm: 'maid', weapon: 'wand', metal: 'mithril', hair: 0x0c0c0e, hairStyle: 3, skin: 0xf0d8c4 },
  // Solution Epsilon as she went about the capital beside Sebas: a merchant's golden-haired daughter in a maid's black
  solution: { race: 'human', sex: 'f', armor: 'priest', armorCol: 0x14141a, helm: 'maid', weapon: 'none', hair: 0xe8c860, hairStyle: 3, skin: 0xf4e0cc },
  vampire_bride: { race: 'vampire', sex: 'f', armor: 'robe', armorCol: 0xe8e4dc, helm: 'none', weapon: 'none', hair: 0x2a1a1a, hairStyle: 1, skin: 0xe8e0e0 },
  // CZ2128 Delta, "Shizu", of the Pleiades: an automaton in the Pleiades' maid's dress, with a gun (the books); the
  // colours and the rest of her look are this game's
  shizu: { race: 'automaton', sex: 'f', armor: 'priest', armorCol: 0x3e2440, trim: 0xc9a227, apron: 0xeee6d6, helm: 'maid', hair: 0xe8d8c0, hairStyle: 3, skin: 0xe8dcd0, eyes: 0x40c8a0, weapon: 'assault_rifle', metal: 'white', scale: 0.9 },
  // Crusch Lulu of the Red Eye and Shasryu Shasha of the Green Claw, as their records in sim/npcs.js have them
  crusch: { race: 'lizardman', sex: 'f', armor: 'robe', armorCol: 0x8a2a2a, weapon: 'staff', metal: 'wood', skin: 0xeee8de, eyes: 0xd02020 },
  shasryu: { race: 'lizardman', sex: 'm', armor: 'hide', weapon: 'greatsword', metal: 'iron', scale: 1.15 },
  // the Eight Fingers' leaders on the Ranked Ladder (game/pghouse.js): generic looks, this game's own
  hilma: { race: 'human', sex: 'f', armor: 'fine', armorCol: 0x4a1a2e, hair: 0x2a1a14, hairStyle: 3, weapon: 'dagger', metal: 'steel' },
  cocco_doll: { race: 'human', sex: 'm', armor: 'fine', armorCol: 0x6a5a1a, hair: 0x1a1410, hairStyle: 0, weapon: 'dagger', metal: 'steel', build: 'stocky' },
  // The three Evil Lords who served Jaldabaoth. The story gives their names; every part of how they look here is this
  // game's own (not the official designs): demons of three sizes in three colours.
  evil_lord_wrath: { race: 'demon', sex: 'm', armor: 'plate', armorCol: 0x3a1410, trim: 0xd05a1a, skin: 0xb8401a, hair: 0x1a0a08, eyes: 0xffa020, weapon: 'greataxe', metal: 'dark', bulky: true, scale: 1.4 },
  evil_lord_envy: { race: 'demon', sex: 'f', armor: 'robe', armorCol: 0x1e3a2a, trim: 0x6ac05a, skin: 0x4a6a4a, hair: 0x0e1a12, eyes: 0x9aff60, weapon: 'staff', metal: 'dark', build: 'slim', scale: 1.1 },
  evil_lord_greed: { race: 'demon', sex: 'm', armor: 'fine', armorCol: 0x2a1e0a, trim: 0xd4a82a, skin: 0x7a5a2a, hair: 0x1a1408, eyes: 0xffe060, weapon: 'sword', metal: 'dark', scale: 1.2 },
  // the Floor Guardians and the Fifth Floor's torturer, met inside the Tomb (world/tomb.js)
  aura: { race: 'dark_elf', sex: 'f', canon: 'aura', weapon: 'bow', metal: 'wood' },
  mare: { race: 'dark_elf', sex: 'm', canon: 'mare', weapon: 'staff', metal: 'yggdrasil' },
  // the Guardians of the Eighth Floor, the Treasury and the Fourth Floor
  victim: { race: 'angel', canon: 'victim', weapon: 'none' },
  pandora: { race: 'doppelganger', sex: 'm', canon: 'pandora', weapon: 'none' },
  gargantua: { race: 'golem', canon: 'gargantua', weapon: 'none', scale: 18 },
  // Gargantua as it fights (data/monsters.js gargantua): the same golem, at a size a battle's field can hold
  gargantua_b: { race: 'golem', canon: 'gargantua', weapon: 'none', scale: 3.2 },
  // Rubedo (data/monsters.js rubedo): the story never shows her, nor says what she looks like. This game draws no face
  // and no form for her: armour shut head to foot, white with the red of her name, a red cloak, nothing of her showing.
  rubedo: { race: 'human', sex: 'f', armor: 'plate', armorCol: 0xe8e2d8, trim: 0xa8141e, helm: 'greathelm', cape: 0xa8141e, skin: 0xd8d2c6, weapon: 'none', metal: 'mithril', scale: 1.02 },
  // Demiurge in his suit; and in his demon's form, the frog's head and the wings
  demiurge: { race: 'demon', sex: 'm', canon: 'demiurge', weapon: 'none', scale: 1.02 },
  demiurge_demon: { race: 'demon', sex: 'm', canon: 'demiurge_demon', weapon: 'none', scale: 1.02 },
  neuronist: { race: 'brain_eater', sex: 'f', armor: 'leather', armorCol: 0x16141a, shirt: 0x2a2228, pants: 0x16141a, weapon: 'dagger', metal: 'steel', bulky: true },
  // her four Torturers (game/raid.js): the story gives them no look; hoods, black leather aprons and plain white masks are this game's
  torturer: { race: 'human', sex: 'm', armor: 'leather', armorCol: 0x1a1418, shirt: 0x2a2228, pants: 0x16141a, helm: 'hood', faceMask: 'plain', weapon: 'dagger', metal: 'steel', build: 'stocky' },
  eight_edge: { race: 'insectoid', armor: 'leather', armorCol: 0x16141c, skin: 0x22202a, helm: 'none', weapon: 'dagger', metal: 'dark', scale: 1.3 },
  cultist: { race: 'human', armor: 'robe', armorCol: 0x2a1a2a, helm: 'cowl', weapon: 'dagger' },
  imperial: { race: 'human', armor: 'plate', armorCol: 0xc0a040, helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0x2a2a6a },
  // the armies at the Katze Plains: peasant levies in their own clothes, the Kingdom's bowmen and nobles' knights,
  // the Empire's knights, archers and battle-mages of the Magic Academy, and each side's standard-bearers
  levy: { race: 'human', armor: 'cloth', shirt: 0x7a6a50, pants: 0x4a4030, helm: 'hood', armorCol: 0x6a5a40, weapon: 'spear', metal: 'iron' },
  kingdom_archer: { race: 'human', armor: 'leather', armorCol: 0x5a4a34, helm: 'helm', weapon: 'bow', metal: 'wood', cape: 0x8a2a2a },
  knight_kingdom: { race: 'human', armor: 'plate', armorCol: 0x9aa0a8, helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0xa8282a },
  kingdom_standard: { race: 'human', armor: 'chain', helm: 'helm', weapon: 'banner', metal: 'kingdom', cape: 0xa8282a },
  imperial_archer: { race: 'human', armor: 'chain', armorCol: 0xc0a040, helm: 'helm', weapon: 'bow', metal: 'wood', cape: 0x2a2a6a },
  imperial_mage: { race: 'human', armor: 'robe', armorCol: 0x26306e, trim: 0xd4a82a, helm: 'none', weapon: 'staff', metal: 'gold', cape: 0x1a2250 },
  imperial_standard: { race: 'human', armor: 'plate', armorCol: 0xc0a040, helm: 'greathelm', weapon: 'banner', metal: 'empire', cape: 0x2a2a6a },
  imperial_captain: { race: 'human', armor: 'plate', armorCol: 0xd4b050, trim: 0x26306e, helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0x6a1a2a, scale: 1.05 },
  // The two courts you can walk into (game/court.js). King Ramposa III: about sixty, thirty-nine years on the throne
  // and worn thin by them (the books); his white hair and beard, the crown and the red of his robes are this game's.
  ramposa: { race: 'human', sex: 'm', armor: 'fine', armorCol: 0x8a1a24, cape: 0xa32b2b, helm: 'crown', hair: 0xe8e6ea, hairStyle: 2, beard: 'long', lines: true, build: 'slim', weapon: 'none', skin: 0xe0b898 },
  // Princess Renner, the Golden Princess, his daughter: golden hair (the books); her blue eyes and white gown are this game's
  renner: { race: 'human', sex: 'f', armor: 'fine', armorCol: 0xf0ece4, hair: 0xe8c860, hairStyle: 0, eyes: 0x3a6ab8, weapon: 'none' },
  // Emperor Jircniv Rune Farlord El Nix: a young man with blond hair and eyes of clear purple like amethysts (the
  // books); his clothes of the Empire's blue under a crimson cape, and the crown, are this game's
  jircniv: { race: 'human', sex: 'm', armor: 'fine', armorCol: 0x26306e, cape: 0x7a1a2a, helm: 'crown', hair: 0xe8d070, hairStyle: 0, eyes: 0x9a5ad8, weapon: 'none' },
  // Fluder Paradyne, the Empire's Head Court Magic Caster: over two hundred years old, his white beard nearly half as
  // long as he is tall (the books); the robe in the Academy's blue is this game's
  fluder: { race: 'human', sex: 'm', armor: 'robe', armorCol: 0x26306e, trim: 0xd4a82a, hair: 0xf0ece0, hairStyle: 2, beard: 'great', lines: true, build: 'slim', weapon: 'staff', metal: 'gold' },
  // two of the Four Imperial Knights, the Emperor's guards: Baziwood Peshmel, their acting leader and the only commoner
  // among them, and Nimble Arc Dale Anoch, a baron's second son (the books); how they look is this game's
  baziwood: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0xd4b050, trim: 0x26306e, weapon: 'sword', metal: 'steel', cape: 0x26306e, hair: 0x2a2018, hairStyle: 1, beard: 'stubble', build: 'stocky' },
  nimble: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0xd4b050, trim: 0x26306e, weapon: 'sword', metal: 'steel', shield: true, cape: 0x26306e, hair: 0x8a6a3a, hairStyle: 0, build: 'slim' },
  // the other two of the Four, on the Ranked Ladder only (game/pghouse.js four_knights): Leinas Rockbruise, the one
  // woman among them, and Nazami Enec "the Unassailable", with a great shield on each arm (the books); how they look
  // otherwise, and what Leinas carries, is this game's
  leinas: { race: 'human', sex: 'f', armor: 'plate', armorCol: 0xd4b050, trim: 0x26306e, weapon: 'spear', metal: 'steel', cape: 0x26306e, hair: 0x3a2418, hairStyle: 3, build: 'slim' },
  nazami: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0xd4b050, trim: 0x26306e, weapon: 'none', metal: 'steel', shieldR: 'tower', cape: 0x26306e, hair: 0x1a1a1a, hairStyle: 1, build: 'stocky' },
  // the Royal Guard in the throne room, and the nobles who stand about at court
  royal_guard: { race: 'human', armor: 'plate', armorCol: 0xd0d0d8, helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0xa32b2b },
  courtier: { race: 'human', armor: 'fine', weapon: 'none' },
  // people of the fallen Kingdom on the road with what they could carry (sim/director.js refugee_road)
  refugee: { race: 'human', armor: 'cloth', shirt: 0x6e6658, pants: 0x4a4436, weapon: 'staff', metal: 'wood' },
  refugee_f: { race: 'human', sex: 'f', armor: 'cloth', shirt: 0x7a5e52, pants: 0x4e4438, weapon: 'none', hairStyle: 'long' },
  // The night of the demons in the royal capital (game/riot.js). "Jaldabaoth": Demiurge in his suit, masked (the books
  // give him a mask; this one is this game's). His maids wore masks too (the books); theirs are this game's.
  jaldabaoth: { race: 'demon', sex: 'm', canon: 'jaldabaoth', weapon: 'none', scale: 1.02 },
  masked_maid: { race: 'human', sex: 'f', armor: 'priest', armorCol: 0x14141a, helm: 'maid', faceMask: 'plain', weapon: 'none', hairStyle: 3, skin: 0xf0d8c4 },
  // Blue Rose, the Kingdom's adamantite team, on the adventurers' line. Lakyus Alvein Dale Aindra, its leader: golden
  // hair and green eyes, the black sword Kilineiram (the books); the white armour and the blue are this game's.
  lakyus: { race: 'human', sex: 'f', armor: 'plate', armorCol: 0xe8e8f0, trim: 0xd4a82a, cape: 0x2a4a9a, weapon: 'sword', metal: 'dark', hair: 0xe8c860, hairStyle: 0, eyes: 0x3a9a5a },
  // Evileye: child-sized, in a reddish robe, her face behind a mask (the books); the mask's look is this game's
  evileye: { race: 'human', sex: 'f', armor: 'robe', armorCol: 0x8a2a2a, helm: 'hood', faceMask: 'evileye', weapon: 'none', hair: 0xe8d8a0, hairStyle: 0, scale: 0.78 },
  // Red Drop, the Kingdom's other adamantite team (game/pghouse.js): Azuth Aindra, Lakyus's uncle, a former noble, on foot
  // (his crimson Powered Suit is a unit of its own, render/greyvox.js MK.azuth); Luisenberg Alberion, whose look the
  // books do not give (this game's own). Rigrit Bers Caurau, the old necromancer of the Thirteen Heroes, once of Blue
  // Rose. Riku Aganeia, the empty platinum armour the Platinum Dragon Lord moves from afar. Their colours past what the
  // books say are this game's own.
  azuth: { race: 'human', sex: 'm', skin: 0xf1cfae, armor: 'plate', armorCol: 0x8a1f22, trim: 0xd4a82a, weapon: 'bow', metal: 'steel', hair: 0xd8b860, hairStyle: 1, cape: 0x8a1f22 },
  luisenberg: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0x5a1c20, trim: 0x9a9aa2, weapon: 'sword', metal: 'steel', hair: 0x2a2018, hairStyle: 1, build: 'stocky' },
  rigrit: { race: 'human', sex: 'f', armor: 'robe', armorCol: 0x3e3550, trim: 0x9a8a5a, weapon: 'staff', hair: 0xe6e2dc, hairStyle: 2, lines: true, build: 'slim', scale: 0.86 },
  // The Holy Kingdom (the books): Remedios Custodio in the silver plate and white surcoat handed down to the Paladin
  // Order's commanders, bobbed brown hair; Neia Baraja, a squire, short fair hair and her father's glare, with a bow.
  // Gustav Montagnes's looks are this game's (the books say little of them), and so is every colour past these.
  remedios: { race: 'human', sex: 'f', armor: 'plate', armorCol: 0xc8ccd4, trim: 0xf2f2ee, cape: 0xf4f4f0, weapon: 'sword', metal: 'mithril', hair: 0x6a4a2a, hairStyle: 0, eyes: 0x3a2a1a },
  gustav: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0xa8acb4, trim: 0xd8c27a, cape: 0xe8e8e0, weapon: 'sword', metal: 'steel', shield: true, hair: 0x3a2a1a, hairStyle: 0, beard: 'short' },
  neia: { race: 'human', sex: 'f', armor: 'leather', armorCol: 0xd8d4c8, cape: 0xe8e8e0, weapon: 'bow', metal: 'wood', hair: 0xe0c880, hairStyle: 0, eyes: 0x1a1410, scale: 0.92 },
  holy_paladin: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0xc8ccd4, trim: 0xd8c27a, cape: 0xf0f0ec, helm: 'helm', weapon: 'sword', metal: 'steel', shield: true },
  holy_soldier: { race: 'human', sex: 'm', armor: 'chain', armorCol: 0x8a8e98, cape: 0xe8e8e0, helm: 'helm', weapon: 'spear', metal: 'steel' },
  holy_archer: { race: 'human', sex: 'f', armor: 'leather', armorCol: 0x8a7a5a, cape: 0xe8e8e0, weapon: 'bow', metal: 'wood' },
  holy_priest: { race: 'human', sex: 'f', armor: 'priest', armorCol: 0xe8e8e0, trim: 0xd8c27a, weapon: 'mace', metal: 'steel' },
  wall_soldier: { race: 'human', sex: 'm', armor: 'chain', armorCol: 0x7a7e88, cape: 0x3a4a8a, helm: 'helm', weapon: 'spear', metal: 'steel' },
  riku_aganeia: { race: 'human', sex: 'm', armor: 'plate', armorCol: 0xdfe2e4, trim: 0xd8c27a, helm: 'greathelm', weapon: 'sword', metal: 'mithril', scale: 1.12 },
  // Tina, one of the twin ninjas: slim, blonde (the books, for her sister); the dark garb is this game's
  tina: { race: 'human', sex: 'f', armor: 'leather', armorCol: 0x1c1c26, weapon: 'dagger', metal: 'steel', hair: 0xe8d070, hairStyle: 5, build: 'slim', cape: 0x2a3a6a },
  // Legacy scarf colors below. The detailed models use blue for Tia and red for Tina.
  tia: { race: 'human', sex: 'f', armor: 'leather', armorCol: 0x1c1c26, weapon: 'dagger', metal: 'steel', hair: 0xe8d070, hairStyle: 5, build: 'slim', cape: 0x7a1e22 },
  // Gagaran, Blue Rose's warrior: a big, heavily muscled woman with a war pick, Fel Iron, in the armour Gaze Bane (the
  // books, data/canon_gear.js); a two-handed axe stands in for the pick, and the colours are this game's
  gagaran: { race: 'human', sex: 'f', armor: 'plate', armorCol: 0x5a5e66, trim: 0x8a6a2a, weapon: 'greataxe', metal: 'dark', hair: 0x8a5a2a, hairStyle: 0, build: 'stocky', scale: 1.12, cape: 0x2a4a9a },
  // the adventurers holding the line beside them: the capital's teams of every rank
  adventurer: { race: 'human', armor: 'chain', weapon: 'sword', metal: 'steel', shield: true },
  // bodies for NPCs the player creates
  golem: { race: 'automaton', armor: 'plate', armorCol: 0x7a7468, skin: 0x8a8478, helm: 'greathelm', weapon: 'club', metal: 'iron', scale: 1.35 },
  homunculus: { race: 'human', armor: 'robe', armorCol: 0x4a3a5a, skin: 0xc8d8b8, hair: 0x2a3a2a, scale: 0.62 },
  imp: { race: 'demon', armor: 'cloth', shirt: 0x3a1a1a, pants: 0x2a1010, skin: 0xa83a2a, scale: 0.55 },
  wisp: { race: 'angel', armor: 'robe', armorCol: 0xf0ecd8, skin: 0xf8f0d8, hair: 0xf0e0a0, scale: 0.55 },
};
// The supplied turnarounds, at two cells per classic voxel. Keep the standard
// humanoid joints so the same figure works on the road, in close-up and in combat.
function travellingElf() {
  const root = classicHumanoid({race:'elf',sex:'f',weapon:'none',scale:.87,hair:0xeae6ff,skin:0xffdfcb,armor:'cloth',armorCol:0xffffff});
  const R=root.userData.rig;
  const ivory=0xfffbf5, shade=0xd3d1e3, gold=0xe6bf67, bronze=0xaf8043, hair=0xe6e4f6, silver=0xbcb9d5;
  const ink=0x302d40, ruby=0xb41d36, hide=0x785138, skin=0xffdfcb;
  function part(joint,key,draw) {
    for (const obj of [...joint.children]) if (obj.isMesh) joint.remove(obj);
    joint.add(new THREE.Mesh(cached('wanderer:'+key,()=>{
      const g=new Grid(); draw(g); return g.geometry(0,0,0,S/2);
    }),root.userData.mat));
  }
  part(R.head,'head',g=>{
    g.box(-6,0,-6,5,12,5,skin).box(-7,8,-7,6,13,5,hair).box(-6,14,-5,5,14,4,ivory)
      .box(-6,1,-7,5,9,-5,silver).box(-4,1,-8,3,11,-7,hair)
      .box(-1,2,6,0,2,6,0xcc8f85);
    for(const side of [-1,1]) {
      const x=i=>side===1?i:-i-1;
      g.box(x(2),5,6,x(3),6,6,0x328e87).set(x(2),6,6,0x153b43).set(x(3),6,6,ivory)
        .box(x(2),7,6,x(4),7,6,ink).box(x(5),2,4,x(6),10,6,hair)
        .box(x(6),4,-1,x(9),7,1,skin).box(x(9),6,-1,x(13),8,1,skin).set(x(12),8,0,skin)
        .set(x(9),4,2,gold).box(x(9),0,2,x(9),3,2,ruby);
      for(let i=0;i<6;i++) g.box(x(i),12-i,6,x(i),13,6,hair);
      g.box(x(5),9,-7,x(8),13,-4,hair).box(x(7),0,-7,x(10),11,-4,silver)
        .box(x(7),-4,-6,x(9),11,-3,hair).box(x(8),-10,-5,x(11),0,-3,hair)
        .box(x(10),-14,-4,x(12),-9,-3,silver).box(x(11),-16,-3,x(11),-9,-2,hair)
        .box(x(6),-7,3,x(7),3,5,hair).box(x(6),-11,4,x(6),-8,5,silver);
    }
  });
  part(R.torso,'mantle',g=>{
    g.box(-7,0,-4,6,19,3,ivory).box(-7,1,-5,6,3,4,ink).box(-2,1,5,1,3,5,bronze);
    for(let i=0;i<10;i++){
      const w=7+Math.floor(i/3),d=5+Math.floor(i/5);
      g.box(-w,-i,-d,w-1,-i,d-1,i>=8?gold:ivory);
      g.box(-w,19-i,-d,w-1,19-i,d-1,i===9?gold:ivory)
        .box(-2,19-i,d,1,19-i,d,i%4<2?ink:ivory).set(-3,19-i,d,gold).set(2,19-i,d,gold);
    }
    g.box(-5,20,-4,4,21,4,gold).box(-1,20,5,0,21,5,ruby);
  });
  for(const s of ['L','R']){
    part(R['leg'+s],'boots',g=>g.box(-3,-23,-3,2,0,2,ink).box(-3,-23,-3,2,-14,2,hide)
      .box(-4,-15,-4,3,-13,3,0x916b4a).box(-3,-24,-3,2,-21,4,hide).box(-3,-24,-3,2,-24,4,0x40302a));
    part(R['arm'+s],'sleeve',g=>g.box(-3,-19,-3,2,0,2,ivory).box(-4,-7,-4,3,0,3,ivory)
      .box(-4,-8,-4,3,-8,3,gold).box(-4,-18,-4,3,-16,3,gold).box(-2,-21,-2,1,-19,1,skin));
  }
  part(R.rHand,'crescent',g=>{
    g.box(-1,-23,3,0,23,4,0x882c29).box(-1,-24,3,0,-21,4,gold).box(-2,21,3,1,23,4,gold);
    for(let i=0;i<=60;i++){
      const a=i*.084+.65,x=Math.round(Math.cos(a)*7),y=30+Math.round(Math.sin(a)*7);
      g.box(x-1,y-1,3,x,y,4,gold);
    }
    g.box(-1,24,3,0,36,3,bronze).box(-4,27,2,3,33,5,gold).box(-3,28,1,2,32,6,ruby)
      .box(-2,29,7,1,31,7,0x620d27).set(-2,32,7,0xffcbc8).box(-5,14,4,-5,24,4,ruby).set(-6,13,4,ruby);
  });
  R.rHand.children[0].rotation.z=-.19;
  root.userData.weapon='staff';
  return root;
}

function tempestGel() {
  const root=new THREE.Group(),body=new THREE.Group();
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.78,shininess:65});
  const core=new THREE.MeshLambertMaterial({vertexColors:true});
  for(const inner of [false,true]){
    const geo=cached('tempestGel'+inner,()=>{
      const grid=new Grid();
      for(let y=0;y<16;y++) for(let x=-12;x<=12;x++) for(let z=-12;z<=12;z++){
        const r=(x*x+z*z)/144+((y-4)/11)**2;
        if(r>(inner ? .52 : 1)) continue;
        const light=(x+5)**2+(y-11)**2+(z-7)**2;
        grid.set(x,y,z,inner?(y<5?0x365cc0:0x588fdc):light<6?0xf4ffff:y<2?0x6bbaff:y>11?0xccfaff:0x96deff);
      }
      return grid.geometry(.5,0,.5,.041);
    });
    body.add(new THREE.Mesh(geo,inner?core:mat));
  }
  const eyes=new THREE.Group();
  for(const side of [-1,1]){
    const eye=new THREE.Mesh(cached('tempestEye',()=>new Grid().box(-3,0,0,3,0,0,0x203969).geometry(.5,0,0,.032)),core);
    eye.position.set(side*.18,0,.49);
    eye.rotation.z=side*.27;
    eye.rotation.y=side*.32;
    eyes.add(eye);
  }
  eyes.position.y=.22;
  body.add(eyes);
  for(const o of body.children){ o.position.x-=.041; o.position.z-=.041; } // (his cubes run from one side of the middle: over it, so he stands on his own spot)
  root.add(body); addShadow(root,.48);
  Object.assign(root.userData,{rig:{kind:'gel',body,eyes},height:.66,mat,farMats:[core]});
  return root;
}

export function presetModel(name, o = {}) {
  if (['gojo','gojo_shinjuku','sukuna','sukuna_battle','sukuna_heian','jj_general','jj_agito'].includes(name)) return jujutsu(classicHumanoid({race:'human',sex:'m',armor:'cloth',weapon:'none'}),name,Grid,cached,S/4,!!o.wheel,name==='jj_general'?o.look?.scale||1:1);
  // Hellsing (render/hellsing.js): o.weapon, metal, sig, pair, offWeapon … what he has in his hands
  if (name === 'hellsing') return hellsing(classicHumanoid({ race: 'human', sex: 'm', armor: 'cloth', weapon: 'none' }), PRESETS.hellsing, o.weapon ? o : { ...o, ...HELLSING_ARMS }, Grid, cached, S / 4, heldMesh);
  if (['hekkeran','imina','roberdyck','arche'].includes(name)) {
    const spec=PRESETS[name];
    return foresight(classicHumanoid({race:spec.race,sex:spec.sex,armor:'cloth',weapon:'none'}),name,spec,Grid,cached,S/4);
  }
  if (['lakyus','evileye','gagaran','tia','tina'].includes(name))
    return blueRose(classicHumanoid({race:'human',sex:'f',armor:'cloth',weapon:'none'}),name,PRESETS[name],o,Grid,cached,S/4);
  if (['gazef','climb','nfirea','clementine','khajit'].includes(name)) {
    const spec=PRESETS[name] || {sex:'m',weapon:'none'};
    return cityModel(classicHumanoid({race:'human',sex:spec.sex,armor:'cloth',weapon:'none'}),name,spec,Grid,cached,S/4);
  }
  if (isSwordMember(name)) return swords(classicHumanoid({race:'human',armor:'cloth',weapon:'none'}),name,Grid,cached,S/4);
  if(name==='cz')name='shizu';
  if(name==='solution_dress')return presetModel('solution',{...o,disguise:true});
  if (['yuri','lupusregina','shizu','solution','sebas'].includes(name)) {
    const spec=PRESETS[name];
    return household(classicHumanoid({race:'human',sex:spec.sex,armor:'cloth',weapon:'none',scale:spec.scale || (name==='sebas'?1.06:.95)}),name,spec,o,Grid,cached,S/4);
  }
  if (name === 'brain') return brain(classicHumanoid({...PRESETS.brain, weapon:'none'}), !!o.battle, Grid, cached, S/4);
  if (name === 'nabe' || name === 'narberal') return nabe(classicHumanoid({race:'human',sex:'f',armor:'cloth',weapon:'none',scale:.9}), name === 'narberal', !!o.battle, Grid, cached, S/4);
  if (['ainz','ainz_unmasked','ainz_warrior','momon'].includes(name)) {
    const spec = {...PRESETS[name], ...o.look};
    return king(classicHumanoid({race:'human',armor:'cloth',weapon:'none',scale:spec.scale}),name,spec,Grid,cached,S/4);
  }
  if(name==='entoma'||name==='entoma_true')return entoma(classicHumanoid({race:'human',sex:'f',scale:.79,armor:'cloth',weapon:'none'}),Grid,cached,S/3,name==='entoma_true');
  if (GREY_LOOKS.includes(name)) return greyPreset(name);
  if(['magic_frame','magic_frame_one','magic_frame_two','magic_frame_three','magic_frame_zero','magic_frame_azuth'].includes(name))return greyPreset(name,name.slice(12)||'one');
  if(name==='rimuru') return tempestGel();
  if(name==='rimuru_human'||name==='rimuru_lord') return humanoid({race:'human',sex:'f',canon:name,weapon:'sword',metal:'steel',hair:0x92d3f2,skin:0xffdfca,armor:'cloth',armorCol:name==='rimuru_lord'?0x191a28:0x304789,scale:.88});
  if (name === 'frieren') {
    if (!DETAILED) return travellingElf();
    return humanoid({race:'elf', sex:'f', canon:'frieren', weapon:'staff', metal:'crescent',
      hair:0xdddaf0, skin:0xffdfcb, armor:'cloth', armorCol:0xfffbf4, scale:.91});
  }
  if (name === 'trap_trick') {
    // her own model from her own game (trapTrickOwn) with Detailed models on; the classic blocky body with them off
    const sp = { race: 'human', sex: 'f', canon: 'trap_trick', weapon: 'cards', metal: 'cards', shield: 'umbrella', hair: 0xf2559f, skin: 0xffe2cf, armor: 'dress', armorCol: 0x1e2260, scale: 0.9 };
    if (DETAILED) { try { return trapTrickOwn(sp); } catch (e) { console.warn('Trap Trick\'s own model failed; she is drawn as a dressed townswoman.', e); } }
    return humanoid(sp);
  }
  if (name === 'wolf' || name === 'dire_wolf' || name === 'hell_hound' || name === 'purgatory_hound' || name === 'boar' || name === 'hamster' || name === 'soul_eater' || name === 'horse' || name === 'roach' || name === 'roach_king' || name === 'frost_dragon' || name === 'skeletal_dragon' || name === 'platinum_dragon' || name === 'sebas_dragon' || name === 'house_tortoise' || name === 'forest_bear' || name === 'star_beast' || name === 'spirit_stag' || TEN_BEASTS[name]) return quadruped(name, o.look?.scale && !o.scale ? { ...o, scale: o.look.scale } : o);
  if (name === 'tt_cat') { try { return ttCat(o); } catch (e) { console.warn('Trap Trick\'s cat failed; drawn as a small dark beast.', e); return quadruped('wolf', { color: 0x25222c, scale: 0.5 }); } }
  // Rimuru's friend (data/guests.js): a dragon's body in storm black, gold down its throat and lightning in its eyes; this game's own
  if (name === 'tempest_dragon') return dragonModel({ race: 'frost_dragon', skin: 0x23243a, feature: 0x4a5fc0, ridgeCol: 0x7ea2ff, hornCol: 0xd8c070, eyes: 0xffd24a, horns: 'crown', ...(o.look || {}) }, { scale: 0.85 * (o.scale || o.look?.scale || 1) });
  if (CALLED.includes(name)) return called(name, o);
  if (name === 'horror') return horror(o.scale || 6);
  if (FIELD_PROPS[name]) return fieldProp(name);
  if (name === 'prop_hellgate') return hellgate();
  if (name === 'prop_rift') return rift();
  const p = PRESETS[name] || PRESETS.bandit;
  const m = humanoid(randomLook(o.seed || name, o.look?.race || p.race, { ...p, ...o.look }));
  return m;
}
// Rudeus and his Magic Armor (MK I, II, III, Zero): with Detailed models on, built over the detailed body like everyone
// else (render/greyvox.js); with them off, or if that build fails, the classic models below (greyModel).
function greyPreset(name, suit) {
  if (DETAILED) {
    const sp = suit
      ? { race: 'human', sex: 'm', canon: 'magic_frame_' + suit, weapon: 'gatling', metal: 'mk_' + suit, shield: suit === 'azuth' ? null : 'mk_' + suit, hair: 0x232031, skin: 0xffdbb9, armor: 'plate', armorCol: GREY_COL[suit], scale: GREY_SCALE[suit] }
      : { race: 'human', sex: 'm', canon: name, weapon: 'staff', metal: 'aqua_heartia', hair: 0xc08a50, skin: 0xffdbb9, armor: 'cloth', armorCol: GREY_COL[name], scale: GREY_SCALE[name] };
    try {
      const m = folkHumanoid(sp);
      // (the far stand-in on the Fast setting is the classic body, render/lod.js: a gun and a tower shield stand in for the suit's)
      m.userData.spec = suit ? { ...sp, canon: undefined, weapon: 'gun', metal: 'steel', shield: suit === 'azuth' ? null : 'tower' } : sp; // (Azuth's suit carries only its gun)
      return m;
    } catch (e) { console.warn('Rudeus\'s detailed model failed; drawn the classic way.', name, e); }
  }
  return greyModel(name, suit);
}

// Half-cell detailing on the common humanoid skeleton, including the articulated gun arm.
function greyModel(name,suit){
  const red=suit==='azuth', light=suit==='two', assault=suit==='three'||red, siege=suit==='zero'; // (red: Azuth Aindra's Powered Suit)
  const student=name==='rudeus_academy', road=name==='rudeus_road', master=name==='rudeus_master';
  const scale=red?1.66:siege?1.78:assault?1.56:light?1.18:suit?1.48:road?.87:student?.94:1;
  const root=classicHumanoid({race:'human',sex:'m',weapon:'none',scale,hair:0xb68146,skin:0xffdfca,armor:'cloth'});
  const R=root.userData.rig,ink=0x232031,rim=0xced3df,iron=red?0x8a1f22:siege?0x292533:light?0x495c70:assault?0x213748:0x5c6173,steel=red?0xc8403a:siege?0x51495c:light?0xdce7ee:assault?0x537991:0x9297aa,robe=student?0xf2ece2:road?0xbdb3a8:master?0x373448:0x68636b,
    hair=0xc08a50,skin=0xffdbb9,boot=0x583c33,blue=red?0xffc65a:siege?0xff9851:assault?0x56ffca:0x4cdcff;
  function part(joint,key,draw){
    for(const o of [...joint.children])if(o.isMesh)joint.remove(o);
    joint.add(new THREE.Mesh(cached('grey:'+name+key,()=>{
      const g=new Grid();draw(g);return g.geometry(0,0,0,S/2);
    }),root.userData.mat));
  }
  part(R.head,'face',g=>{
    if(suit){
      if(light){
        g.box(-5,0,-5,4,10,4,steel).box(-5,6,5,4,8,5,ink).box(-4,7,6,3,7,6,blue);
        for(const d of [-1,1])g.box(d*6,5,-5,d*6,14,-4,iron);
        return;
      }
      if(assault)g.box(-1,12,-6,1,20,4,ink).box(0,14,5,0,19,5,blue);
      if(siege)for(const d of [-1,1])for(let i=0;i<8;i++){
        const x=d*(6+Math.floor(i/2));
        g.box(x-1,8+2*i,-2,x+1,10+2*i,1,i===7?blue:steel);
      }
      g.box(-6,0,-6,5,12,5,iron).box(-7,11,-7,6,12,6,rim).box(-4,13,-4,3,14,3,steel).box(-1,15,-1,0,17,0,iron);
      for(let i=0;i<4;i++)g.box(-5,3+i*2,6,4,3+i*2,6,i===3?blue:ink);
      g.box(-1,1,7,0,11,7,steel);return;
    }
    if(master||student)g.box(-1,master?-14:-8,-9,1,1,-7,hair).box(-1,-3,-9,1,-2,-7,boot);
    g.box(-6,0,-6,5,12,5,skin).box(-7,9,-7,6,13,5,hair).box(-5,14,-5,4,14,4,0xe5ad68)
      .box(-6,2,-7,5,10,-5,0x956037).box(-2,-4,-8,1,3,-6,hair).box(-2,0,-8,1,1,-6,ink)
      .box(0,15,0,0,17,0,hair).set(1,18,0,hair).box(-1,2,6,0,2,6,0xc08067);
    for(const d of [-1,1]){
      const x=d<0?-4:2;
      g.box(x,5,6,x+1,6,6,0x689238).box(x,7,6,x+1,7,6,boot).set(x,6,6,ink)
       .box(d*6,5,-4,d*6,10,5,hair);
      for(let i=0;i<6;i++)g.box(d*i,11-i%4,6,d*i,13,6,i===2?0xe5ad68:hair);
    }
  });
  part(R.torso,'coat',g=>{
    if(suit){
      if(light){
        g.box(-7,0,-4,6,19,4,iron);
        for(let i=0;i<4;i++)g.box(-8,i*5,-5,7,i*5+3,5,steel);
        g.box(-1,6,6,0,18,6,blue);
        return;
      }
      if(assault||siege)for(const d of [-1,1]){
        const x=d*8;
        g.box(x-3,4,-13,x+3,siege?28:23,-8,iron);
        for(let i=0;i<4;i++)g.box(x-2,9+i*3,-14,x+2,9+i*3,-14,blue);
      }
      if(siege)g.box(-4,9,8,4,17,9,ink).box(-2,11,10,2,15,10,blue);
      g.box(-9,0,-6,8,19,5,iron);
      for(let i=0;i<5;i++){const w=9+i;g.box(-w,i*4,-7,w-1,i*4+3,6,steel).box(-w,i*4,-7,w-1,i*4,6,iron);}
      for(let i=0;i<10;i++)g.box(-i,10+i,-8,i,10+i,7,i%3?iron:rim);
    }else{
      if(student){
        g.box(-7,-3,-4,6,19,4,robe).box(-1,-3,5,0,20,5,0x902f30).box(-7,3,-5,6,4,6,ink)
          .box(-4,19,-4,3,21,4,0x902f30).box(3,12,5,5,15,5,iron).set(4,13,6,rim);
        return;
      }
      if(road)g.box(-8,11,-9,7,21,-4,robe).box(-6,10,6,5,15,6,ink).box(-5,11,7,4,14,7,robe).set(3,13,8,ink).set(-4,13,8,ink);
      if(master)g.box(-11,2,-7,10,17,-6,ink).box(-10,-18,-7,9,2,-6,robe).box(-10,-19,-7,9,-19,-6,0xe4bc72);
      g.box(-7,0,-4,6,19,3,robe).box(-3,0,4,2,18,4,ink);
      for(let i=0;i<15;i++){
        const w=7+Math.floor(i/4);
        g.box(-w,-i,-5,w-1,-i,4,i===14?rim:robe).box(-3,-i,4,2,-i,5,ink);
      }
      g.box(-8,2,-5,7,3,5,rim).box(4,-9,6,5,3,6,rim).box(-9,13,-5,8,18,5,robe)
       .box(-9,12,-5,8,12,5,rim).box(-8,18,-6,7,20,5,ink).box(-2,17,6,1,18,6,rim);
    }
  });
  for(const s of ['L','R']){
    part(R['leg'+s],'leg',g=>{
      g.box(-3,-23,-3,2,0,2,ink).box(-3,-23,-3,2,-13,2,suit?iron:boot).box(-3,-23,3,2,-20,5,suit?steel:boot);
      if(suit)for(let i=0;i<5;i++)g.box(-4,-20+i*4,-4,3,-18+i*4,4,i===2?rim:steel);
    });
    part(R['arm'+s],'arm',g=>{
      if(light){g.box(-3,-20,-3,2,0,2,iron).box(-4,-4,-4,3,2,3,steel).box(-3,-17,-3,2,-10,3,steel);return;}
      if(siege||assault){
        const w=siege?10:8;
        g.box(-w,-5,-8,w-1,5,7,iron).box(-w,-2,-9,w-1,-1,8,blue);
        if(siege)g.box(-8,6,-7,7,8,6,steel);
      }
      g.box(-3,-19,-3,2,0,2,suit?iron:robe).box(-4,-18,-4,3,-15,3,ink).box(-2,-21,-2,1,-19,1,suit?steel:s==='L'?boot:skin);
      if(suit)for(let i=0;i<3;i++)g.box(-7+i,-3-i*4,-7+i,6-i,i===0?3:-1-i*4,6-i,i===1?iron:steel);
    });
  }
  if(suit){
    if(!red)part(R.lHand,'shield',g=>{ // (Azuth's Powered Suit carries only its gun)
      if(light){g.box(-6,-6,6,6,6,7,steel).box(-4,-4,8,4,4,8,iron).box(-1,-1,9,1,1,9,blue);return;}
      if(siege){g.box(-14,-21,6,14,26,9,iron).box(-11,-18,10,11,23,10,steel).box(-1,-16,11,1,21,11,blue);return;}
      if(assault)for(const d of [-1,1])g.box(d*9,-10,10,d*9,20,11,blue);
      for(let i=-18;i<23;i++){
        const w=Math.max(1,Math.min(12,i+19,24-i));
        g.box(-w,i,6,w,i,8,steel).box(-w+1,i,9,w-1,i,9,iron).set(0,i,10,rim);
      }
    });
    part(R.rHand,'gun',g=>{
      g.box(-5,-5,1,5,6,13,iron).box(-4,-4,13,4,4,15,ink);
      for(const x of [-2,2])for(const y of [-2,2])g.box(x-1,y-1,16,x+1,y+1,30,ink).set(x,y,31,blue);
      for(const z of [19,27])g.box(-4,-4,z,4,4,z+1,steel);
    });
  }else{
    part(R.rHand,'staff',g=>{
      g.box(-1,-23,3,0,23,4,boot).box(-1,-22,3,0,-21,4,rim);
      for(let i=0;i<7;i++)for(const d of [-1,1])g.box(d*i,22+i,3,d*i+1,23+i,4,ink);
      for(let i=0;i<10;i++){const w=5-Math.floor(i/2);g.box(-w,35+i,1,w,35+i,6,i%3?ink:iron);}
      for(let i=0;i<60;i++)g.set(Math.round(8*Math.cos(i*.105)),31,4+Math.round(6*Math.sin(i*.105)),rim);
      g.box(-4,28,2,4,34,6,0x247ae2).box(-3,29,1,3,33,7,blue).box(-2,32,8,0,33,8,0xedffff);
    });
    R.rHand.children[0].rotation.z=-.17;
  }
  root.userData.weapon=suit?'gatling':'staff';
  return root;
}
