// Feo Berkana taken back (sim/director.js feo_berkana; world/berkana.js the map; game.js enterBerkana, leaveBerkana).
// You go with the Sorcerer King's expedition from the outer tunnels of Feo Jera (game/scenes.js s_feo_berkana), the
// way you are brought into the Tomb: it is a map of its own, nothing of it is saved, the story waits outside until you
// are out again, and you go in alone (your companions wait in Feo Jera).
//
// The story's (volume 11, and the anime's fourth season): Feo Berkana, the dwarves' old royal capital, is held by
// the quagoa, whose king is Pe Riyuro, and by the frost dragons, who have taken its palace; the quagoa have asked the
// dragons for help against the dwarves. The Sorcerer King comes with Aura and Shalltear and Gondo Firebeard as his
// guide, and Shalltear and Aura put the quagoa to the sword until what is left of them swears to him. The first frost
// dragon he meets is Hejinmal, Olasird'arc Haylilyal's eldest son, sent because his mother thought him better at
// talking than fighting; fat, by his father's word, and spectacled; and Hejinmal submits at once. Olasird'arc, who
// calls himself a dragon lord but is no true one, will not, and the Sorcerer King kills him; the rest of the frost
// dragons serve the Sorcerer Kingdom after.
//
// This game's: where everyone stands and walks, every line, the band of quagoa that comes at you (fight it, or watch
// Shalltear and two of Aura's beasts go through the camp), Pe Riyuro yielding to Aura, what you say then, Hejinmal
// carrying the Sorcerer King to the palace on his back, his three wives and how they are spared, that you may try to
// talk Olasird'arc into kneeling (and he may), or fight him yourself in front of the Sorcerer King, and what you say
// when Hejinmal begs. In the anime a second dragon dies as well; here only Olasird'arc does, or none.
import { presetModel, playAction } from '../render/models.js';
import { modelForNPC } from './entities.js';
import { unitFromMonster } from '../rpg/combat.js';
import * as CH from '../rpg/character.js';
import { remember } from '../sim/npcs.js';
import { dayOf } from '../sim/time.js';
import { moveBody } from './physics.js';
import { checkChance } from './convo.js';
import * as CV from './convo.js';
import { BERK, CAMP_C, HALL } from '../world/berkana.js';

const SY = BERK.base;
export const SPOT = {
  you: { x: 96, z: 184, yaw: Math.PI },
  ainz: { x: 96, z: 178 }, aura: { x: 93, z: 179 }, shalltear: { x: 99, z: 179 }, guide: { x: 94, z: 182 },
  // the quagoa's camp
  campAura: { x: 129, z: 100 }, campShall: { x: 129, z: 104 }, peRiyuro: { x: 147, z: 102 }, peYields: { x: 132, z: 102 },
  // the palace: where the Sorcerer King and his guide stand in the hall, the dragons, and where you stand
  hallAinz: { x: 96, z: 30 }, hallGuide: { x: 93, z: 32 }, hallHej: { x: 101, z: 33 },
  lord: { x: 96, z: 21 }, consorts: [{ x: 86, z: 27 }, { x: 106, z: 27 }, { x: 90, z: 37 }],
  hallYou: { x: 96, z: 37 }, hallDoor: { x: 96, z: 48 },
};
const PATH = {
  east: [{ x: 96, z: 150 }, { x: 96, z: 122 }, { x: 110, z: 102 }, { x: 124, z: 102 }],
  north: [{ x: 96, z: 150 }, { x: 96, z: 120 }, { x: 90, z: 112 }, { x: 90, z: 96 }],
  palace: [{ x: 93, z: 86 }, { x: 96, z: 70 }, { x: 96, z: 50 }, { x: 96, z: 36 }],
  back: [{ x: 110, z: 102 }, { x: 96, z: 90 }, { x: 96, z: 50 }, { x: 96, z: 40 }],
};
export const BAND = ['bq0', 'bq1', 'bq2', 'bq3', 'bq4', 'bq5'];
export const HOST = ['hq0', 'hq1', 'hq2', 'hq3', 'hq4', 'hq5', 'hl0', 'hl1'];
const NAMES = { ainz: 'Ainz Ooal Gown', aura: 'Aura Bella Fiora', shalltear: 'Shalltear Bloodfallen', hejinmal: 'Hejinmal', lord: 'Olasird\'arc Haylilyal', pe: 'Pe Riyuro' };
const C = (v) => v + 0.5;

// Gondo Firebeard guides them if he went (sim/director.js feo_berkana); if not, another dwarf of Feo Jera does. With no
// record of him yet (Feo Jera's roster makes it: sim/cityfolk.js), he goes, as in the story.
export function gondoGuides(S) {
  const n = S.npcs.gondo;
  if (S.flags['gondo.stays']) return false;
  return n ? !!(n.alive && !n.guildNPC && !n.inParty) : true;
}
const gondoModel = (S, seed) => (S.npcs.gondo ? modelForNPC(S.npcs.gondo) : presetModel('gondo', { seed }));
// how many of the band that comes at you: more for the stronger
export const bandSize = (lvl) => Math.max(3, Math.min(BAND.length, 2 + Math.floor(lvl / 4)));

export class BerkanaVisit {
  constructor(g, ev) {
    this.g = g; this.ev = ev; this.ents = []; this.stage = null; this.berkana = true; this.out = {};
    this.noSave = 'Nothing can be saved in Feo Berkana: you are with the expedition until it goes back.';
  }
  get S() { return this.g.S; }
  get guideName() { return gondoGuides(this.S) ? 'Gondo Firebeard' : 'the dwarf guide'; }

  // ------------------------------------------------------------------ people
  put(id, model, at, o = {}) {
    const g = this.g, y = g.entities.groundY(Math.floor(at.x), Math.floor(at.z), SY + 1) ?? SY + 1;
    const e = g.entities.makeEnt('scene', model, C(at.x), y, C(at.z), { yaw: at.yaw ?? o.yaw ?? 0, name: o.name || id, talkable: !!o.talk, reach: o.reach || 3.4, speed: o.speed || 2.6,
      tomb: o.talk ? { id, label: o.talk } : null, update: (e, dt) => this.tick(e, dt) });
    e.state = o.state || 'idle'; e.pose = e.state; e.tid = id;
    this.ents.push(e);
    return e;
  }
  preset(id, preset, at, o = {}) { return this.put(id, presetModel(preset, { seed: 'berk_' + id, look: o.look }), at, o); }
  find(id) { return this.ents.find((e) => e.tid === id); }
  drop(id) { const e = this.find(id); if (e) { this.g.entities.remove(e); this.ents = this.ents.filter((x) => x !== e); } }
  clear() { for (const e of this.ents) this.g.entities.remove(e); this.ents = []; }
  pose(id, state) { const e = this.find(id); if (e) { e.state = state; e.pose = state; } }
  face(e, at) { if (e) e.yaw = Math.atan2(at.x - e.body.pos.x, at.z - e.body.pos.z); }
  // along a list of points; waiting for you whenever you fall behind (wait), and calling then() at the end
  walk(id, pts, o = {}) {
    const e = this.find(id); if (!e) return;
    e.route = pts.map((q) => ({ ...q })); e.waitFor = o.wait ? (o.wait === true ? 11 : o.wait) : 0; e.run = !!o.run; e.then = o.then || null; e.stuck = 0;
  }

  tick(e, dt) {
    const g = this.g, P = g.player.body.pos;
    if (e.mount) { // riding on Hejinmal's back
      const m = e.mount, s = Math.sin(m.yaw), c = Math.cos(m.yaw);
      e.body.pos.x = m.body.pos.x + s * e.seat; e.body.pos.z = m.body.pos.z + c * e.seat; e.body.pos.y = m.body.pos.y + 1.45;
      e.yaw = m.yaw; e.state = 'ride';
      return;
    }
    if (!e.route) return;
    if (g.mode !== 'explore') { if (e.state === 'walk' || e.state === 'run') e.state = 'idle'; return; } // stands while you talk
    const q = e.route[0], p = e.body.pos, dx = C(q.x) - p.x, dz = C(q.z) - p.z, d = Math.hypot(dx, dz);
    if (d < 0.7) {
      e.route.shift(); e.stuck = 0;
      if (!e.route.length) { e.route = null; e.state = e.pose || 'idle'; const t = e.then; e.then = null; t?.(e); }
      return;
    }
    if (e.waitFor && Math.hypot(P.x - p.x, P.z - p.z) > e.waitFor) { e.state = 'idle'; this.face(e, P); moveBody(g.world, e.body, { x: 0, z: 0 }, dt, {}); return; }
    const sp = e.speed * (e.run ? 1.7 : 1);
    moveBody(g.world, e.body, { x: (dx / d) * sp, z: (dz / d) * sp }, dt, { jump: e.body.onGround && Math.hypot(e.body.vel.x, e.body.vel.z) < sp * 0.3 });
    e.yaw = g.entities.lerpYaw(e.yaw, Math.atan2(dx, dz), dt * 6);
    e.state = e.run ? 'run' : 'walk';
    e.stuck = (e.stuck || 0) + (Math.hypot(e.body.vel.x, e.body.vel.z) < 0.15 ? dt : -(e.stuck || 0));
    if (e.stuck > 2.5) { p.x = C(q.x); p.z = C(q.z); p.y = g.entities.groundY(q.x, q.z, p.y) ?? p.y; e.stuck = 0; } // round whatever was in the way
  }

  // ------------------------------------------------------------------ talk, standing where you are
  say(title, text, opts = [{ label: 'Continue' }]) {
    const g = this.g;
    g.mode = 'scene';
    g.input?.clearMove?.();
    g.ui.openScene({ title, text, opts: opts.map((o) => ({ ...o, fn: () => {
      g.ui.closeScene(); if (g.mode === 'scene') g.mode = 'explore';
      if (this.hint) { g.ui.toast(this.hint, 5000); this.hint = null; }
      o.fn?.();
    } })) });
  }
  setFlag(k, v = 1) { this.g.setFlag(k, v); }
  gondo(text, mem) { const n = this.S.npcs.gondo; if (gondoGuides(this.S) && n) remember(n, dayOf(this.S.t), text, mem); }

  // ------------------------------------------------------------------ arriving
  start() {
    const g = this.g, S = this.S;
    this.preset('ainz', 'ainz', { ...SPOT.ainz, yaw: 0 }, { name: NAMES.ainz, talk: 'Speak to the Sorcerer King' });
    this.preset('aura', 'aura', { ...SPOT.aura, yaw: 0.3 }, { name: NAMES.aura, talk: 'Speak to Aura' });
    this.preset('shalltear', 'shalltear', { ...SPOT.shalltear, yaw: -0.3 }, { name: NAMES.shalltear, talk: 'Speak to Shalltear' });
    if (gondoGuides(S)) this.put('guide', gondoModel(S, 'berk_guide'), { ...SPOT.guide, yaw: Math.PI }, { name: 'Gondo Firebeard', talk: 'Speak to Gondo' });
    else this.preset('guide', 'dwarf_soldier', { ...SPOT.guide, yaw: Math.PI }, { name: 'A dwarf of Feo Jera, the guide', talk: 'Speak to the guide' });
    this.stage = 'gate';
    this.setFlag('berkana.went', 'gate');
    const guide = gondoGuides(S) ? 'Gondo has gone quiet. He has been talking runes for two days, and now he looks up at the gate and says nothing at all.' : 'Your guide, a dwarf of the Council\'s choosing, has gone quiet.';
    this.say('Feo Berkana', `Two days down the quagoa's tunnels, and the road ends at a gate of dark stone three times a man's height, its lintel broken. One carved king still stands beside it. The other lies on his face across the cobbles. Beyond it, under a roof of rock too high for any lamp to find, is a city: Feo Berkana, the dwarves' capital, empty of dwarves these two hundred years.\n\n${guide}\n\nThe Sorcerer King turns. "Aura. Shalltear. The quagoa are yours: there will be a great many of them. Their lord, alive, if he has the sense to kneel. ${gondoGuides(S) ? 'Gondo' : 'Our guide'} and I will call on the dragons in the palace."\n\nThe red lights in the skull find you. "And you came to see. Choose what you will see."`, [
      { label: 'Go with Aura and Shalltear, against the quagoa', fn: () => this.toQuagoa() },
      { label: `Go with the Sorcerer King and ${gondoGuides(S) ? 'Gondo' : 'the guide'}, to the palace`, fn: () => this.toPalace() },
    ]);
  }

  // ------------------------------------------------------------------ with Aura and Shalltear
  toQuagoa() {
    this.stage = 'east';
    this.setFlag('berkana.went', 'quagoa');
    this.walk('aura', [...PATH.east, SPOT.campAura], { wait: true });
    this.walk('shalltear', [...PATH.east, SPOT.campShall], { wait: 13 });
    this.walk('ainz', PATH.north.slice(0, 2), { then: () => this.drop('ainz') });
    this.walk('guide', PATH.north.slice(0, 2), { then: () => this.drop('guide') });
    this.spawnCamp();
    this.hall('after');
    this.g.ui.toast('Follow Aura and Shalltear east to the quagoa\'s camp.', 5000);
  }
  spawnCamp() {
    const C0 = CAMP_C, n = bandSize(CH.totalLevel(this.S.player));
    // the band that will come at you, nearest; the host behind it; their lord at the back
    BAND.slice(0, n).forEach((k, i) => this.preset(k, 'goblin', { x: C0.x - 3 + (i % 2), z: C0.z - 3 + i * 1.4 | 0, yaw: -Math.PI / 2 }, { name: 'A quagoa', look: { ...QLOOK.quagoa } }));
    this.band = BAND.slice(0, n);
    HOST.forEach((k, i) => this.preset(k, k[1] === 'l' ? 'hobgoblin' : 'goblin', { x: C0.x + 2 + (i % 4) * 2, z: C0.z - 5 + Math.floor(i / 4) * 8 + (i % 2) * 2, yaw: -Math.PI / 2 },
      { name: k[1] === 'l' ? 'A quagoa clan lord' : 'A quagoa', look: k[1] === 'l' ? QLOOK.lord : QLOOK.quagoa }));
    this.preset('pe', 'hobgoblin', { ...SPOT.peRiyuro, yaw: -Math.PI / 2 }, { name: NAMES.pe, look: QLOOK.pe, talk: 'Look at Pe Riyuro' });
  }
  check() {
    const g = this.g, P = g.player.body.pos;
    if (g.mode !== 'explore') return;
    if (this.stage === 'east' && P.x > CAMP_C.x - 18 && Math.abs(P.z - CAMP_C.z) < 14) return this.campScene();
    if ((this.stage === 'toHall' || this.stage === 'hall') && inHall(P)) return this.stage === 'toHall' ? this.hallAfter() : this.throneScene();
    // in ahead of the others (not after Hejinmal, at his heels, as he carries the Sorcerer King in)
    const h = this.stage === 'ride' && this.find('hejinmal');
    if (['north', 'square', 'ride'].includes(this.stage) && inHall(P) && !(h && inHall(h.body.pos)) && !this.out.warned) return this.tooSoon();
  }
  campScene() {
    const g = this.g, T = 'The quagoa\'s camp';
    this.stage = 'camp';
    for (const k of [...BAND, ...HOST, 'pe']) this.face(this.find(k), g.player.body.pos);
    const foes = this.bandUnits();
    this.say(T, `The east quarter of the city is the quagoa's. Their fires burn in the ruins, and round them the ground is white with the bones of what they ate, and heaped with the ore they eat as well. There are hundreds of them in the dark beyond the fires, more than you can count: mole-like and clawed and armoured in their own hides, and every one of them is on its feet and looking at you.\n\nShalltear opens her parasol and laughs, a high pretty sound. "Oh, how kind. They've all come out to meet us, de arinsu."\n\nAura puts two fingers to her lips and whistles. Out of the dark behind her come two great beasts on soft feet, and the nearest quagoa back away from them.\n\nA band of them does not back away. ${this.band.length} of them, and a clan lord behind them, break off from the rest and come at you.`, [
      { label: 'Meet the band that comes at you', fight: true, threat: g.threat(foes), fn: () => this.campFight() },
      { label: 'Stand back, and watch Shalltear and Aura\'s beasts go into them', fn: () => this.campWatch() },
    ]);
  }
  bandUnits() {
    const lord = unitFromMonster('quagoa_lord', 'enemy', { uid: 'berk_bl' });
    return [...this.band.map((k, i) => this.tie(i === this.band.length - 1 ? lord : unitFromMonster('quagoa', 'enemy', { uid: 'berk_' + k }), k))];
  }
  tie(u, id, side) { const e = this.find(id); if (e) u.ent = e; u.key = id; if (side === 'ally') u.controlled = false; return u; }
  // the dead lie where they fell
  fallen(units) { for (const u of units) if (!u.alive && u.key) this.pose(u.key, 'dead'); }
  campFight() {
    const g = this.g, enemies = this.bandUnits(), P = g.player.body.pos;
    this.out.camp = 'fought';
    this.setFlag('berkana.quagoa', 'fought');
    g.ui.closeScene(); g.mode = 'explore';
    g.startBattle({ enemies, allies: [], center: { x: Math.floor((P.x + CAMP_C.x) / 2) - 1, z: CAMP_C.z }, title: 'The quagoa\'s camp, Feo Berkana', canFlee: false, meta: { lethal: false, berkana: true }, onEnd: (res) => {
      g.mode = 'scene';
      this.fallen(enemies);
      for (const k of HOST) this.pose(k, 'dead');
      if (res.state === 'victory') {
        return this.peScene('When the last of the band goes down you look up, and there is nobody left standing in the camp to come at you. While you fought, Shalltear walked into the rest of them with her lance, and Aura\'s beasts went in after her; what is left of the clans has thrown its claws down in the ash round the fires.');
      }
      this.out.camp = 'lost';
      this.setFlag('berkana.quagoa', 'lost');
      this.peScene('A clawed fist the size of your head knocks you flat, and they are on you, and then they are not: something with a great deal of fur and teeth has taken the nearest one by the neck and shaken it, and the rest are running. Aura looks down at you, upside down. "You okay? Don\'t die, Ainz-sama would want to know why." While you were on the ground, Shalltear went through the rest of the camp, and what is left of the clans has thrown its claws down.');
    } });
  }
  campWatch() {
    const g = this.g;
    this.out.camp = 'watched';
    this.setFlag('berkana.quagoa', 'watched');
    // two of Aura's beasts come out of the dark to stand with Shalltear; Aura stays by you and calls to them
    this.preset('beast0', 'dire_wolf', { x: 132, z: 99, yaw: Math.PI / 2 }, { name: 'One of Aura\'s beasts', look: { scale: 1.6 } });
    this.preset('beast1', 'dire_wolf', { x: 132, z: 105, yaw: Math.PI / 2 }, { name: 'One of Aura\'s beasts', look: { scale: 1.6 } });
    const a = [this.tie(unitFromMonster('shalltear', 'ally', { uid: 'berk_shalltear' }), 'shalltear', 'ally'), ...['beast0', 'beast1'].map((k) => this.tie(unitFromMonster('aura_beast', 'ally', { uid: 'berk_' + k }), k, 'ally'))];
    const b = [...this.bandUnits(), ...HOST.map((k) => this.tie(unitFromMonster(k[1] === 'l' ? 'quagoa_lord' : 'quagoa', 'enemy', { uid: 'berk_' + k }), k))];
    const still = [this.find('aura'), this.find('pe')].filter(Boolean);
    for (const e of still) e.scenery = true;
    g.ui.closeScene(); g.mode = 'explore';
    g.spectateBout(null, null, null, { units: { a, b }, mid: { x: CAMP_C.x - 3, y: SY + 1, z: CAMP_C.z }, bell: false, title: 'The quagoa\'s camp, Feo Berkana', nameA: 'Shalltear and two of Aura\'s beasts', nameB: 'The quagoa clans',
      note: 'from the edge of the camp, beside Aura', from: 'Beside Aura', onDone: () => {
        g.mode = 'scene';
        for (const e of still) e.scenery = false;
        this.fallen(b);
        for (const k of [...BAND, ...HOST]) if (this.find(k)) this.pose(k, 'dead');
        this.peScene('It is not a fight. Shalltear goes into them laughing, her lance flicking out and back, and they come apart in front of her; the beasts take the ones that run. Aura stands beside you with her hands behind her head and calls out to her beasts by name, and now and then says "Ooh," as if she were watching a game. When it stops, the ash round the fires is wet, and what is left of the clans has thrown its claws down.');
      } });
  }
  peScene(before) {
    // he comes forward to Aura and goes down in front of her
    const pe = this.find('pe'), aura = this.find('aura'), Y = SPOT.peYields;
    if (aura) { aura.route = null; aura.body.pos.x = C(Y.x - 2); aura.body.pos.z = C(Y.z); aura.state = 'idle'; }
    if (pe) { pe.route = null; pe.body.pos.x = C(Y.x); pe.body.pos.z = C(Y.z); this.pose('pe', 'kneel'); if (aura) { this.face(pe, aura.body.pos); this.face(aura, pe.body.pos); } }
    this.say('Pe Riyuro', `${before}\n\nOut of the dark at the back of the camp a quagoa bigger than the rest comes forward, alone, with his claws held open in front of him: Pe Riyuro, who made the clans one. He goes down on his belly in front of Aura, which puts his face about level with hers.\n\n"The clans yield," he says, in the dwarves' tongue. "All that are left. To your master, whoever he is. Tell us what he wants, and we will dig it."\n\nAura beams. "Good choice!" Behind her, Shalltear sighs and shakes something off her lance. "Must they? I was only just warming up."`, [
      { label: '"Spare the ones who have laid their claws down."', fn: () => this.peSaid('mercy') },
      { label: 'Say nothing', fn: () => this.peSaid('none') },
      { label: '"Finish them. Every last one."', fn: () => this.peSaid('cull') },
    ]);
  }
  peSaid(how) {
    this.setFlag('berkana.pe', how);
    if (how === 'mercy') CH.addKarma(this.S.player, 5);
    if (how === 'cull') CH.addKarma(this.S.player, -10);
    const said = { mercy: 'Aura cocks her head at you. "That\'s up to Ainz-sama, not you. But I\'ll tell him you said so." Pe Riyuro looks at you for a long moment out of his small eyes, and does not say anything.',
      none: 'Nobody asks you anything. Aura is already giving orders: the clans are to stay where they are, and not to touch anything, and to count themselves.',
      cull: 'Shalltear\'s eyes light up, and Aura puts her hand flat on Shalltear\'s arm without looking. "Ainz-sama wants them alive. Vassals aren\'t much use dead." She looks at you. "And you don\'t give orders here." Pe Riyuro looks at you the way a man looks at a snake.' }[how];
    this.say('Pe Riyuro', `${said}\n\nAura jumps up onto a heap of rubble and looks north, toward the palace. "Ainz-sama's had plenty of time with the dragons. Come on! Let's go and see."`, [{ label: 'Go to the palace with them', fn: () => this.toHall() }]);
  }
  toHall() {
    this.stage = 'toHall';
    this.walk('aura', PATH.back, { wait: 13, then: (e) => { e.body.pos.x = C(SPOT.hallAinz.x - 5); e.body.pos.z = C(SPOT.hallAinz.z + 4); } });
    this.walk('shalltear', PATH.back, { wait: 15 });
    this.g.ui.toast('Go north to the royal palace, at the end of the avenue.', 5000);
  }
  // the hall as it is when you come in after the quagoa: the dragon lord dead in front of the dais, his consorts on
  // the floor before the Sorcerer King, Hejinmal beside them
  hallAfter() {
    const T = 'The royal palace';
    this.stage = 'after';
    this.say(T, `The palace hall is cold enough to hurt. Frost furs the floor between the pillars, and snow has drifted along the walls under the old banners of the dwarves' kings. At the north end, before a dais and an empty throne, lies the biggest dragon you have ever seen, pale as old ice, on his side. There is not a mark on him. He is dead.\n\nThree more dragons lie with their chins flat on the frost in front of the Sorcerer King, and a young one, fat as a barrel, sits beside them, shaking.\n\n"Olasird'arc Haylilyal would not kneel," the Sorcerer King says, without turning round. "He thought my things would look well in his hoard. His wives have been wiser, and his son has asked me to spare his mother and the others, and I have." The skull turns. "Aura. The quagoa?"\n\n"All done, Ainz-sama! Their lord's waiting for you outside."\n\n"Good. Then we go back to Feo Jera, and the Council can have its city."`, this.leaveOpts());
  }
  leaveOpts() {
    return [
      { label: 'Go back to Feo Jera with the expedition', fn: () => this.g.leaveBerkana() },
      { label: 'Look round the palace a little longer', fn: () => { this.hint = 'Speak to the Sorcerer King when you are ready to go back.'; } },
    ];
  }

  // ------------------------------------------------------------------ with the Sorcerer King
  toPalace() {
    this.stage = 'north';
    this.setFlag('berkana.went', 'palace');
    this.walk('ainz', PATH.north, { wait: true, then: () => this.hejinmalComes() });
    this.walk('guide', PATH.north.map((q) => ({ x: q.x - 2, z: q.z + 1 })), { wait: 14 });
    this.walk('aura', PATH.east, { then: () => this.drop('aura') });
    this.walk('shalltear', PATH.east, { then: () => this.drop('shalltear') });
    this.hall('before');
    this.g.ui.toast('Follow the Sorcerer King up the avenue toward the palace.', 5000);
  }
  // the hall's dragons: before (the lord on his feet before the dais, his consorts round him) or after
  hall(when) {
    this.preset('lord', 'frost_dragon', { ...SPOT.lord, yaw: 0 }, { name: NAMES.lord, look: { variant: 0, scale: 1.6 }, talk: when === 'after' ? 'Look at Olasird\'arc Haylilyal' : null, reach: 6 });
    SPOT.consorts.forEach((c, i) => this.preset('consort' + i, 'frost_dragon', { ...c, yaw: Math.atan2(SPOT.hallYou.x - c.x, SPOT.hallYou.z - c.z) }, { name: 'One of Olasird\'arc\'s wives', look: { variant: 1, scale: 1.3 }, reach: 5 }));
    if (when === 'after') {
      this.pose('lord', 'dead');
      for (let i = 0; i < 3; i++) this.pose('consort' + i, 'kneel');
      this.preset('ainz2', 'ainz', { ...SPOT.hallAinz, yaw: 0 }, { name: NAMES.ainz, talk: 'Speak to the Sorcerer King' });
      if (gondoGuides(this.S)) this.put('guide2', gondoModel(this.S, 'berk_guide2'), { ...SPOT.hallGuide, yaw: 0 }, { name: 'Gondo Firebeard', talk: 'Speak to Gondo' });
      this.preset('hejinmal', 'frost_dragon', { ...SPOT.hallHej, yaw: -2.6 }, { name: NAMES.hejinmal, look: { variant: 2, scale: 1.2 }, talk: 'Speak to Hejinmal', reach: 5 });
    }
  }
  tooSoon() {
    const g = this.g;
    this.out.warned = true;
    this.say('The royal palace', 'You go in under the great door ahead of the others, and four pale heads come up off the frost at the far end of the hall, and turn to you, all together. The biggest of them opens his mouth a little, and the cold that comes out of it frosts your eyebrows from forty paces.\n\nYou back out, slowly, and wait for the Sorcerer King.', [{ label: 'Continue', fn: () => g.placePlayer(SPOT.hallDoor, Math.PI) }]);
  }
  hejinmalComes() {
    this.stage = 'square';
    const e = this.preset('hejinmal', 'frost_dragon', { x: 96, z: 62, yaw: 0 }, { name: NAMES.hejinmal, look: { variant: 2, scale: 1.2 }, talk: 'Speak to Hejinmal', reach: 5, speed: 3 });
    this.walk('hejinmal', [{ x: 93, z: 86 }], { then: () => this.hejinmalScene() });
    this.face(e, this.find('ainz').body.pos);
    this.g.ui.toast('Something big is coming down the avenue from the palace.', 4000);
  }
  hejinmalScene() {
    const S = this.S, T = 'Hejinmal';
    this.out.hejinmal = true;
    this.setFlag('berkana.hejinmal', 1);
    this.face(this.find('hejinmal'), this.find('ainz').body.pos);
    this.face(this.find('ainz'), this.find('hejinmal').body.pos);
    const g2 = gondoGuides(S) ? 'Gondo' : 'The guide';
    this.say(T, `It is a dragon: a young one, pale blue and white, very, very fat, and wearing, of all things, a pair of spectacles on its snout. It comes down the avenue at a waddle, stops a long way short of you, and draws itself up.\n\n"I am Hejinmal, son of Olasird'arc Haylilyal, lord of this city! My father bids me ask who walks in his..." Its eyes go to the Sorcerer King, and stay there, and its voice goes up. "...in his... I yield. I yield entirely. Please don't."\n\n${g2} makes a noise in his beard that might be a laugh.\n\n"Then take us to your father," the Sorcerer King says. "On your back. We have walked far enough."`, [
      { label: '"Your father sent you? Alone?"', fn: () => this.hejinmalSaid('alone') },
      { label: '"You speak the dwarves\' tongue well, for a dragon."', fn: () => this.hejinmalSaid('books') },
      { label: 'Say nothing', fn: () => this.hejinmalSaid('none') },
    ]);
  }
  hejinmalSaid(how) {
    const line = { alone: '"My mother said I was better at talking than fighting," Hejinmal says. "Father said I was better at eating than either." He says it quite calmly, as if he has heard it often. "I am his eldest son. I am also the one who reads."',
      books: 'The dragon brightens all at once. "I read! The dwarves left a great many books in the palace. Histories, mostly, and a treatise on drainage I am very fond of. Father thinks it is a waste of a dragon." He looks at the Sorcerer King. "Do you read?"\n\n"A great deal," the Sorcerer King says. Hejinmal looks happier than you would think a dragon could.',
      none: 'Hejinmal looks at you, and decides you are not the one to be afraid of.' }[how];
    if (how === 'books') this.setFlag('berkana.hejinmal_books', 1);
    this.say('Hejinmal', `${line}\n\nHe lies down flat on the cobbles. The Sorcerer King climbs up onto his back and sits there as if on a throne, and ${gondoGuides(this.S) ? 'Gondo, swearing, is hauled up behind him' : 'the guide, white in the face, climbs up behind him'}. Hejinmal stands, very carefully, and starts back up the avenue toward the palace. Nobody offers you a seat.`, [{ label: 'Follow them on foot', fn: () => this.ride() }]);
  }
  ride() {
    this.stage = 'ride';
    const h = this.find('hejinmal'), a = this.find('ainz'), gd = this.find('guide');
    if (a) { a.route = null; a.mount = h; a.seat = 0.35; }
    if (gd) { gd.route = null; gd.mount = h; gd.seat = -0.5; }
    this.walk('hejinmal', PATH.palace, { wait: 12, then: () => this.dismount() });
    this.g.ui.toast('Follow Hejinmal up the avenue to the palace.', 4000);
  }
  dismount() {
    const g = this.g;
    for (const [id, at] of [['ainz', SPOT.hallAinz], ['guide', SPOT.hallGuide]]) {
      const e = this.find(id); if (!e) continue;
      e.mount = null; e.state = 'idle'; e.pose = 'idle';
      e.body.pos.x = C(at.x); e.body.pos.z = C(at.z); e.body.pos.y = g.entities.groundY(at.x, at.z, SY + 1) ?? SY + 1;
      e.yaw = 0;
    }
    this.walk('hejinmal', [SPOT.hallHej], { then: (e) => { e.yaw = -2.6; } });
    this.stage = 'hall';
    g.ui.toast('Go in after them, into the hall.', 4000);
  }
  throneScene() {
    const g = this.g, S = this.S, T = 'The throne of Feo Berkana';
    this.stage = 'throne';
    const h = this.find('hejinmal');
    if (h) { h.route = null; h.then = null; h.body.pos.x = C(SPOT.hallHej.x); h.body.pos.z = C(SPOT.hallHej.z); h.yaw = -2.6; h.state = 'idle'; }
    g.placePlayer(SPOT.hallYou, Math.PI);
    const lordU = this.lordUnit();
    const k = { attr: 'cha', base: 0.1 }, p = checkChance(g, { aff: 0 }, k);
    this.say(T, `The palace hall is cold enough to hurt. Frost furs the floor between the pillars, and snow has drifted along the walls under the old banners of the dwarves' kings. At the north end, before a dais and an empty throne, the biggest dragon you have ever seen gets up off a bed of gold and old coins and looks down at the Sorcerer King. Three more lie round the hall: his wives, watching.\n\n"So this is what my son brings me." Olasird'arc Haylilyal's voice fills the hall. "A bag of bones in a fine robe, and a dwarf, and some other thing. You walk into my city with treasures on you that I can smell from here, undead. Leave them at my feet, and I may let you walk out again."\n\nThe Sorcerer King does not move. "I came to offer you a place among my vassals. I will offer it once."\n\nThe dragon lord laughs, and the cold of it fogs the air.`, [
      { label: 'Stand by the Sorcerer King and watch', fn: () => this.lordDies('ainz') },
      { label: `"Kneel, dragon. You have never seen anything like him." (Persuasion: ${Math.round(p * 100)}%)`, fn: () => {
        if (S.flags['berkana.argued'] == null) this.setFlag('berkana.argued', Math.random() < p ? 'won' : 'lost');
        CH.raiseSkill?.(S.player, 'persuasion', 2);
        return S.flags['berkana.argued'] === 'won' ? this.lordKneels() : this.lordDies('ainz', 'The dragon lord looks at you, and you can see him decide that you are not worth answering. He draws breath to speak to the Sorcerer King instead.');
      } },
      { label: 'Ask leave to fight the dragon yourself', fight: true, threat: g.threat([lordU]), fn: () => this.say(T, 'The Sorcerer King looks at you for a moment. "Very well," he says. "Show me what you are." He steps back, and folds his hands in his sleeves, and the dragon lord turns his head to you.', [{ label: 'Fight Olasird\'arc Haylilyal', fn: () => this.lordFight() }]) },
    ]);
  }
  lordUnit() { return this.tie(unitFromMonster('olasirdarc', 'enemy', { uid: 'berk_lord' }), 'lord'); }
  lordFight() {
    const g = this.g, u = this.lordUnit();
    this.out.fought = true;
    g.ui.closeScene(); g.mode = 'explore';
    g.startBattle({ enemies: [u], allies: [], center: { x: 96, z: 27 }, cut: { box: { x0: HALL.x0, z0: HALL.z0, x1: HALL.x1, z1: HALL.z1 }, y: SY + 6 }, title: 'Olasird\'arc Haylilyal, in the palace of Feo Berkana', canFlee: false, meta: { lethal: false, berkana: true }, onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        CH.invAdd(this.S.inv, 'gemstone', 3);
        this.gondo('Saw me kill the frost dragons\' lord in Feo Berkana', { aff: 6, trust: 3 });
        return this.lordDies('you');
      }
      this.out.beaten = true;
      this.lordDies('ainz', 'The tail takes you across the chest and throws you the length of a pillar, and you lie on the frost with no air in you, and the dragon lord turns back to the Sorcerer King as if you had never been there.');
    } });
  }
  lordDies(by, before = '') {
    const S = this.S, T = 'The throne of Feo Berkana';
    this.setFlag('berkana.lord', by === 'you' ? 'yours' : 'killed');
    if (by !== 'you') playAction(this.find('ainz')?.model, 'cast', 0.9);
    this.pose('lord', 'dead');
    const text = by === 'you'
      ? 'The dragon lord goes down at last across the foot of his dais, and the frost under him cracks, and he does not get up. The hall is very quiet.\n\n"Well done," the Sorcerer King says, and seems to mean it. "Take something from his hoard. You have earned it." You pick three stones out of the coins at your feet; nobody stops you.'
      : `${before ? before + '\n\n' : ''}The Sorcerer King raises one hand, and closes it.\n\nThat is all. Olasird'arc Haylilyal stops laughing. He stands very still for a moment, as if listening to something, and then he falls, all of him at once, like a tower going over, across the foot of the dais; and he does not move again. There is not a mark on him.`;
    this.say(T, `${text}\n\nHis three wives are down on the frost with their chins flat on the floor before you have taken a breath. The young one, Hejinmal, comes lumbering past you, and puts himself between the Sorcerer King and the nearest of them.\n\n"Please," he says. "Please. My mother is one of them. They will serve you. I will make sure they serve you. Please."\n\n${gondoGuides(S) ? 'Gondo is staring at the dead dragon with his mouth open in his beard.' : 'Your guide is staring at the dead dragon with his mouth open.'}`, [
      { label: '"Spare them. They have knelt."', fn: () => this.consorts('spoke') },
      { label: 'Say nothing', fn: () => this.consorts('quiet') },
      { label: '"They will hate you for this. Finish it."', fn: () => this.consorts('kill') },
    ]);
    for (let i = 0; i < 3; i++) this.pose('consort' + i, 'kneel');
    // Hejinmal puts himself between the Sorcerer King and his mother
    const h = this.find('hejinmal'), a = this.find('ainz');
    if (h) { h.route = null; h.body.pos.x = C(99); h.body.pos.z = C(28); h.state = 'idle'; if (a) this.face(h, a.body.pos); }
  }
  lordKneels() {
    const T = 'The throne of Feo Berkana';
    this.setFlag('berkana.lord', 'knelt');
    CH.addKarma(this.S.player, 5);
    this.gondo('Talked the frost dragons\' lord onto his knees in Feo Berkana', { aff: 5, trust: 4 });
    this.pose('lord', 'kneel');
    for (let i = 0; i < 3; i++) this.pose('consort' + i, 'kneel');
    this.say(T, 'The dragon lord turns his great head to you, and the laugh goes out of him. Perhaps it is something in your face. Perhaps it is only that, for the first time, he really looks at the thing in the robe that he was laughing at, and sees what you see.\n\nHe is quiet for a long moment. Then Olasird\'arc Haylilyal lowers himself to the frost, slowly, the whole length of him, until his chin is on the floor before the Sorcerer King; and his wives go down after him.\n\n"...I offered once," the Sorcerer King says, "and it seems you have taken it. Good. A live dragon is more use to me than a dead one." He glances at you. "That was well done."\n\nHejinmal lets out a breath that frosts half the hall.', this.endOpts());
  }
  consorts(how) {
    const S = this.S, T = 'The throne of Feo Berkana';
    this.setFlag('berkana.consorts', how);
    if (how === 'spoke') CH.addKarma(S.player, 5);
    if (how === 'kill') CH.addKarma(S.player, -10);
    const said = { spoke: '"Indeed," the Sorcerer King says. "And Hejinmal has asked well." He looks down at the young dragon. "Your mother lives, and the others with her. You will answer for them."',
      quiet: 'The Sorcerer King looks at Hejinmal for a long moment. "Very well. Your mother lives, and the others with her. You will answer for them."',
      kill: 'The Sorcerer King does not look at you. "I do not kill what kneels to me and is useful," he says. "Hejinmal, your mother lives, and the others with her. You will answer for them." Hejinmal looks at you over his shoulder, once, and you know that he will remember your face.' }[how];
    this.say(T, `${said}\n\n"I will," Hejinmal says. "I will. Thank you. Thank you."`, this.endOpts());
  }
  endOpts() {
    this.stage = 'after';
    // Aura and Shalltear come in from the quagoa
    if (!this.find('aura')) this.preset('aura', 'aura', { x: 94, z: 42, yaw: Math.PI }, { name: NAMES.aura, talk: 'Speak to Aura' });
    if (!this.find('shalltear')) this.preset('shalltear', 'shalltear', { x: 98, z: 42, yaw: Math.PI }, { name: NAMES.shalltear, talk: 'Speak to Shalltear' });
    return [{ label: 'Continue', fn: () => this.say('The throne of Feo Berkana', 'Aura comes running in under the great door with Shalltear strolling behind her. "Ainz-sama! The quagoa are done! Their lord gave up all on his own, and the clans are counting themselves. Oh," she says, seeing the dragons. "You did the dragons."\n\n"I did. Then we go back to Feo Jera, and the Council can have its city." The skull turns your way. "You may come back with us, or stay and look about you a while first. There is nothing here that will trouble you now."', this.leaveOpts()) }];
  }

  // ------------------------------------------------------------------ speaking to them
  use(t) {
    const id = t.tomb?.id || t.id;
    const ainz = id === 'ainz' || id === 'ainz2';
    // the Sorcerer King and the two Guardians will talk a while, on the road or in the hall afterwards (data/convos.js)
    const who = ainz ? 'ainz' : ['aura', 'shalltear'].includes(id) ? id : null;
    const talk = who && CV.talkOption(this.g, CV.talkRec(this.S, who, NAMES[who]), (a, b, c) => this.say(a, b, c), { label: 'Back', fn: () => this.use(t) });
    if (ainz && this.stage === 'after') return this.say('Ainz Ooal Gown', '"Ready? We go back to Feo Jera."', talk ? [talk, ...this.leaveOpts()] : this.leaveOpts());
    const L = {
      ainz: '"Well? Go on." The red lights in the skull are on the city, not on you.',
      ainz2: '"Ready? We go back to Feo Jera."',
      aura: this.stage === 'east' ? '"Keep up! The quagoa are this way. Ooh, I hope they have something big."' : '"That was fun. Do dwarves have anything to eat that isn\'t mushrooms?"',
      shalltear: this.stage === 'east' ? '"Do try not to be eaten, de arinsu. It would be untidy."' : 'Shalltear examines the edge of her lance. "Dragons," she says, sulkily. "Ainz-sama always takes the dragons."',
      guide: gondoGuides(this.S) ? '"Feo Berkana," Gondo says, mostly to himself. "My grandfather\'s grandfather was born here. Look at it." He looks at it.' : '"I never thought I\'d see it," the dwarf says. "Nobody did."',
      guide2: '"Feo Berkana," Gondo says, mostly to himself. "My grandfather\'s grandfather was born here." He looks at the dead dragon. "And he never saw one of those up close, either."',
      hejinmal: this.S.flags['berkana.hejinmal_books'] ? 'Hejinmal leans down. "When this is over, I will show you the treatise on drainage. It is very good. Nobody has ever wanted to see it before."' : 'Hejinmal looks at you warily, and then at the Sorcerer King, and decides to be polite. "Good... evening?"',
      pe: 'Pe Riyuro does not look up at you.',
      lord: this.S.flags['berkana.lord'] === 'knelt' ? 'The dragon lord does not lift his chin from the frost. One pale eye follows you.' : 'Olasird\'arc Haylilyal lies across the foot of his dais, pale and huge and dead, with frost already settling on his scales.',
    };
    const name = { ainz: NAMES.ainz, ainz2: NAMES.ainz, aura: NAMES.aura, shalltear: NAMES.shalltear, guide: this.guideName, guide2: 'Gondo Firebeard', hejinmal: NAMES.hejinmal, pe: NAMES.pe, lord: NAMES.lord }[id] || 'Feo Berkana';
    this.say(name, L[id] || '...', talk ? [talk, { label: 'Continue' }] : undefined);
  }

  // ------------------------------------------------------------------ afterwards
  afterword() {
    const S = this.S, f = (k) => S.flags[k];
    const lord = f('berkana.lord') === 'yours' ? 'You killed the dragon lord yourself, in front of the Sorcerer King.' : f('berkana.lord') === 'knelt' ? 'The dragon lord knelt, and lives.' : f('berkana.lord') === 'killed' ? 'The Sorcerer King killed the dragon lord with a closed hand.' : 'The Sorcerer King killed the dragon lord.';
    const q = f('berkana.quagoa') === 'fought' ? 'You fought a band of the quagoa in their camp.' : f('berkana.quagoa') === 'watched' ? 'You watched Shalltear and Aura\'s beasts break the quagoa.' : f('berkana.quagoa') === 'lost' ? 'The quagoa knocked you down, and Aura\'s beasts pulled them off you.' : 'Shalltear and Aura broke the quagoa.';
    this.g.ui.choice(`Back in Feo Jera, two days later.\n\nThe expedition comes up out of the outer tunnels to a crowd at the barricade. ${q} ${lord} The quagoa and the frost dragons are the Sorcerer Kingdom's vassals now, and Feo Berkana is the dwarves' again.`, [{ label: 'Continue', fn: () => {} }]);
  }
}
const inHall = (P) => P.z < HALL.z1 - 0.5 && P.x > HALL.x0 && P.x < HALL.x1 + 1;
const QLOOK = {
  quagoa: { skin: 0x4a3a30, armor: 'hide', armorCol: 0x3a3028, weapon: 'none', scale: 0.85 },
  lord: { skin: 0x3a2e26, armor: 'hide', armorCol: 0x2e2620, scale: 1.1 },
  pe: { skin: 0x2e2620, armor: 'hide', armorCol: 0x2a221c, scale: 1.2 },
};
