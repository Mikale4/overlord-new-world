// The night Jaldabaoth came to the royal capital, played in Re-Estize's streets while you are there (rpg/riot.js has
// the rules, world/reestize.js riotMeta the places).
//
// Late on day 57 a wall of flame rises round the burning block of the merchant district and stays standing in the
// air, taller than the castle's towers. You are asked what you do: go to the adventurers' line on the East Road below
// it, stay where you are, or shelter indoors until it is over. Either way it goes on around you, on the game clock:
//   - The line: Lakyus, Evileye and Tina of Blue Rose, the capital's adventurers and the Royal Army, facing the fire.
//     Gagaran and Tia stand with them if you got them out of Jaldabaoth's fire at the house earlier that night, or sit
//     behind it, raised from the dead and too weak to fight, if you did not.
//     Climb (and Brain Unglaus, if he is free to be there) stand with them, and go in to look for people.
//   - Inside the wall (the flames are only light: you can walk through them) the demons hold the streets in packs,
//     worse the further in you go, and some are guarding people they have taken. Beat the pack and you can lead those
//     people out; the Crown pays for every pack and every person, in the morning.
//   - Jaldabaoth stands in the East Road with two masked maids. Walk up to him and he speaks to you; you can fight him.
//   - In the small hours Momon and Nabe come up the road to the line, and Momon goes in and fights him in the road.
//     Then Jaldabaoth withdraws, the demons go with him and take whoever they still hold, and the flames die.
// Nothing here stops you saving: what you did is kept in S.riot, and the night is rebuilt as it stands when you load.
import { THREE } from '../render/renderer.js';
import { presetModel, playAction } from '../render/models.js';
import * as RT from '../rpg/riot.js';
import * as NZ from '../rpg/nazarick.js';
import * as CH from '../rpg/character.js';
import { unitFromMonster } from '../rpg/combat.js';
import { moveBody } from './physics.js';
import { MIN, fmtClock } from '../sim/time.js';

const C = (v) => (Number.isInteger(v) ? v + 0.5 : v);
const FIRE_PHASES = ['fire', 'momon', 'duel'];
// the story's people who are on the line (or, Gazef, in the palace with his king) from the fire until morning: not
// also at home or at work in the city's streets (game.js offStage)
const NIGHT_OF = ['lakyus', 'evileye', 'tina', 'tia', 'gagaran', 'climb', 'brain', 'gazef'];

// What the people on the line say if you go up to them: [name, while the fire burns, once Momon is here, after]
const LINE = {
  lakyus: ['Lakyus Alvein Dale Aindra', '"Hold here!" The woman in white armour turns from shouting at the line, a black sword in her hand. "Lakyus, of Blue Rose. You can fight? Good. The flames are only light, they will not burn you. What is behind them will. Packs of demons hold the streets in there, and some of them are sitting on people they have taken. Bring anyone out you can. The Crown will pay for every one, and for every pack you put down; I will see to it."',
    '"Momon is going in." Lakyus does not take her eyes off the road. "We hold the line until he comes back. If he does not come back, we hold it anyway."',
    '"It is over." Lakyus lowers her sword at last, and looks every one of her years and then some. "The Crown pays at dawn for what was done tonight. Thank you for standing with us."'],
  evileye: ['Evileye', 'The small figure in the red robe turns her mask toward you. "Do not go near the one in the mask," she says. Her voice is a girl\'s and very old at once. "Whatever you are, he is more. I have seen what he does to people who try."',
    '"Momon-sama is here." Evileye says it the way other people pray. "Then it will be all right."',
    '"He did it." The mask is turned toward the road, where the black warrior is walking back. "He really did it."'],
  // Gagaran and Tia: on the line if you got them out of Jaldabaoth's fire, sitting behind it if Lakyus raised them
  gagaran: ['Gagaran', '"Still here." Gagaran rolls her shoulders under her plate and grins at the fire like it owes her money. "Thanks to you. Next demon through that wall is mine."',
    '"So that\'s him. Darkness." Gagaran squints up the road. "Bigger than I thought. Good."',
    '"Breakfast," Gagaran says. "Then sleep. Then I want a word with that demon."'],
  tia: ['Tia', '"Hm." Tia looks at you, and for once does not look past you. "I owe you one. I don\'t like owing."', '"He\'s fast," Tia says, watching the black warrior. "Not as fast as he should be, for that size. Odd."', '"Tina owes me breakfast," Tia says. "You can have half."'],
  gagaran_raised: ['Gagaran', 'The big woman is sitting on a crate behind the line with a blanket round her shoulders, grey in the face. "Died," she says. "Couple of hours ago. Lakyus brought me back." She tries to lift her war pick and puts it down again. "Can\'t hold the thing. Go on. Kill one for me."',
    '"Momon, is it?" Gagaran does not get up. "Hope he hits harder than I did."', '"Over?" Gagaran has not moved. "Good. Somebody carry me home."'],
  tia_raised: ['Tia', 'Tia is sitting with her back against the wall, very still, her sister\'s cloak over her knees. "Dead, then not," she says. "Don\'t recommend it." Her hands are shaking. She looks at them as if they belong to someone else.', 'Tia watches the road and says nothing.', '"Still alive," Tia says. "Again."'],
  tina: ['Tina', '"Demons, demons, demons," says the slim woman in dark clothes, turning a throwing knife over her fingers. "Not my favourite. They don\'t pay."',
    '"That one\'s the real thing," Tina says, nodding at the black warrior. "Adamantite. Everyone says so. Let\'s see."',
    '"Breakfast," Tina says. "Somebody owes me breakfast."'],
  climb: ['Climb', '"Her Highness asked me to help," the young soldier in white armour says, very seriously. "There are people in there. We are going in after them as soon as the line is formed."', null, '"We got some of them out." Climb\'s armour is black with soot. "Not all of them."'],
  brain: ['Brain Unglaus', '"Gazef is up at the palace with the King," Brain says. "So the boy has me." He jerks his chin at the flames. "Coming in?"', null, '"Long night." Brain sits on the kerb with his katana across his knees. "I\'ve had worse. Not many."'],
  adventurer: ['An adventurer', '"Hold the line, they said. Hold it against what?" The adventurer\'s plate is iron. "I\'m iron rank. I fight goblins."', '"That\'s Momon. Darkness. They made him adamantite for this, you watch."', '"I\'m alive," the adventurer says, as if surprised. "I\'m alive."'],
  soldier: ['A soldier of the Royal Army', 'The soldier grips his spear and stares at the flames, and does not answer you.', 'The soldier grips his spear and stares at the flames, and does not answer you.', '"Is it over? It\'s over," the soldier tells himself.'],
  momon: ['Momon', null, '"Momon." The black warrior looks down at you from inside his helm. "The demon is in the road? Then wait here." He draws both greatswords.', '"It is finished for tonight," Momon says. "He is gone. He will not be back soon."'],
  nabe: ['Nabe', null, 'The black-haired woman looks at you the way you would look at something on the bottom of your shoe, and says nothing.', 'Nabe says nothing at all.'],
};

export class CapitalRiot {
  constructor(g) { this.g = g; this.actors = {}; this.packs = {}; this.wall = null; this.wallA = 0; this.built = null; this.world = null; this.beat = 0; this.jalNear = false; this.runners = []; }
  get S() { return this.g.S; }
  get M() { return this.g.world.plan.meta.riot; }
  here() { return this.g.city?.region === 'capital' && !!this.g.world?.plan?.meta?.riot && !this.g.court; }
  hides(id) { const ph = RT.phase(this.S); return ph !== 'before' && ph !== 'done' && NIGHT_OF.includes(id); }
  // during the night, nobody of the city is at home or at work inside the wall (entities.js syncNPCs)
  keepsOut(x, z) {
    if (!this.here() || !FIRE_PHASES.includes(RT.phase(this.S)) || !this.S.riot?.started) return false;
    const M = this.M;
    return Math.hypot(x - M.c.x, z - M.c.z) < M.r + 1;
  }

  // ------------------------------------------------------------------ every frame
  update(dt) {
    const g = this.g, S = this.S;
    if (!S) return;
    if (this.world && this.world !== g.world) this.reset(); // a new map: what was ours went with the old one
    if (!this.here()) { if (this.built || this.wall) this.reset(); return; }
    this.world = g.world;
    const ph = RT.phase(S), st = S.riot;
    this.wallStep(dt, st?.started && FIRE_PHASES.includes(ph) ? 1 : 0);
    if (g.mode !== 'explore' || g.ui.modalOpen?.()) return;
    if (ph === 'before' || ph === 'done') { if (this.built) this.reset(); return; }
    // you came after it was over: the director told it (sim/director.js capital_riot), and there is nothing to see
    if (!st?.started && ph === 'after') return;
    if (!st?.started) this.begin();
    if (!S.riot.asked) return this.ask();
    if (S.riot.choice === 'shelter' && ph !== 'after') return this.shelter();
    if (Object.values(this.actors).some((e) => !g.entities.list.includes(e))) { this.clear(); this.built = null; } // something cleared the map (a rest)
    if (this.built !== ph) this.build(ph);
    if (ph === 'after' && !S.riot.over) this.morning();
    this.direct(dt, ph);
    this.nearJal();
  }
  // The wall goes up, and the block inside it burns (world/reestize.js FIRE).
  begin() {
    const st = RT.riot(this.S);
    st.started = this.S.t;
    this.g.setFlag('capital.fire', 1);
  }
  ask() {
    const g = this.g, S = this.S, st = RT.riot(S), M = this.M;
    st.asked = S.t;
    const late = RT.phase(S) !== 'fire';
    g.ui.choice(`${late ? 'The city is lit up red from end to end.' : 'Screams, east of the plaza.'} Over the rooftops of the merchant district a wall of fire stands in the air: flames taller than the towers of Ro-Lente Castle, not moving with the wind, all the way round a whole block of the city. Things with wings go in and out of the smoke above it.\n\nBells are ringing everywhere. A runner from the Adventurers' Guild goes past shouting for every adventurer in the capital to come to the East Road, below the fire.\n\n(It is ${fmtClock(S.t)}. The night goes on whatever you choose.)`, [
      { label: 'Go to the adventurers\' line on the East Road', fn: () => { st.choice = 'line'; g.placePlayer(M.line.stand, Math.PI / 2); if (g.camera) g.camera.yaw = -Math.PI / 2; g.entities.syncT = 0; } },
      { label: 'Stay where you are', fn: () => { st.choice = 'stay'; } },
      { label: 'Shelter indoors until it is over', fn: () => { st.choice = 'shelter'; } },
    ]);
  }
  // Indoors with the shutters closed: the hours pass until the demons have gone.
  shelter() {
    const g = this.g, S = this.S;
    g.resting = true;
    for (let i = 0; i < 80 && S.t < RT.RIOT.gone + 10 * MIN; i++) if (!g.advanceTime(5 * MIN, { interruptible: false })) break;
    g.resting = false;
    g.entities.syncT = 0;
  }

  // ------------------------------------------------------------------ the people of the night
  put(key, preset, at, o = {}) {
    if (this.actors[key]) return this.actors[key];
    const g = this.g, model = presetModel(preset, { seed: o.seed || 'riot_' + key, look: o.look });
    const y = g.entities.groundY(Math.floor(at.x), Math.floor(at.z), at.y) ?? at.y;
    const e = g.entities.makeEnt('scene', model, C(at.x), y, C(at.z), {
      yaw: o.yaw ?? -Math.PI / 2, name: o.name || preset, talkable: !!o.talk, reach: o.reach || 3,
      riot: o.talk ? { id: key, kind: o.kind || key, label: o.talk } : null, update: (e, dt) => this.tick(e, dt),
    });
    e.state = o.state || 'idle'; e.rkey = key; e.kind2 = o.kind || key;
    this.actors[key] = e;
    return e;
  }
  drop(key) { const e = this.actors[key]; if (e) { this.g.entities.remove(e); delete this.actors[key]; } }
  clear() {
    for (const k of Object.keys(this.actors)) this.drop(k);
    for (const p of Object.values(this.packs)) if (this.g.entities.packs.includes(p)) this.g.entities.removePack(p);
    this.packs = {};
    for (const e of this.runners) this.g.entities.remove(e);
    this.runners = [];
  }
  reset() { this.clear(); this.built = null; this.world = null; this.wallOff(); }
  // Who is where in this part of the night (put is a no-op for someone already there).
  build(ph) {
    const prev = this.built, S = this.S, M = this.M, L = M.line, st = S.riot;
    this.built = ph;
    const fire = FIRE_PHASES.includes(ph);
    // the line, all night
    this.put('lakyus', 'lakyus', L.lakyus, { name: 'Lakyus', talk: 'Speak to Lakyus of Blue Rose' });
    this.put('evileye', 'evileye', L.evileye, { name: 'Evileye', talk: 'Speak to Evileye' });
    this.put('tina', 'tina', L.tina, { name: 'Tina', talk: 'Speak to Tina' });
    // Gagaran and Tia: on the line beside her if you got them out of Jaldabaoth's fire (game/scenes.js hellfire);
    // raised from the dead that night, on crates behind it, too weak to lift a weapon (sim/director.js bluerose_raised)
    const fl = S.flags || {};
    if (fl['bluerose.saved']) { this.put('gagaran', 'gagaran', L.gagaran, { name: 'Gagaran', talk: 'Speak to Gagaran' }); this.put('tia', 'tia', L.tia, { name: 'Tia', talk: 'Speak to Tia' }); }
    else if (fl['bluerose.raised']) {
      this.put('gagaran', 'gagaran', L.rest[0], { kind: 'gagaran_raised', name: 'Gagaran', talk: 'Speak to Gagaran', state: 'sit', yaw: Math.PI / 2 });
      this.put('tia', 'tia', L.rest[1], { kind: 'tia_raised', name: 'Tia', talk: 'Speak to Tia', state: 'sit', yaw: Math.PI / 2 });
    }
    L.adventurers.forEach((s, i) => this.put('adv' + i, 'adventurer', s, { kind: 'adventurer', name: 'Adventurer', talk: 'Speak to the adventurer', look: { sex: i % 2 ? 'f' : 'm', armor: ['chain', 'leather', 'plate', 'chain'][i], weapon: ['sword', 'bow', 'axe', 'spear'][i] } }));
    L.soldiers.forEach((s, i) => this.put('sol' + i, 'soldier', s, { kind: 'soldier', name: 'Royal soldier', talk: 'Speak to the soldier', look: { sex: 'm' } }));
    // Climb (and Brain, if he is free) wait at the line until it is formed, then go in after people
    const brain = S.npcs?.brain, brainHere = brain?.alive !== false && !brain?.inParty && !brain?.guildNPC && !S.flags?.['brain.dead'];
    if (ph === 'fire' && S.t < st.started + 40 * MIN) {
      this.put('climb', 'climb', L.climb, { name: 'Climb', talk: 'Speak to Climb' });
      if (brainHere) this.put('brain', 'brain', L.brain, { name: 'Brain Unglaus', talk: 'Speak to Brain Unglaus' });
    } else {
      if (prev === 'fire' && this.actors.climb) this.g.ui.subtitle?.('Climb', 'Now! Stay close to me!');
      for (const k of ['climb', 'brain']) { const e = this.actors[k]; if (e && fire) { e.goal = { x: M.c.x - 6, z: M.c.z - 8 }; e.leave = true; } else if (!fire) this.drop(k); }
      if (ph === 'after' && st.saved) { this.put('climb', 'climb', { x: L.climb.x - 2, y: L.climb.y, z: L.climb.z }, { name: 'Climb', talk: 'Speak to Climb' }); if (brainHere) this.put('brain', 'brain', { x: L.brain.x - 2, y: L.brain.y, z: L.brain.z }, { name: 'Brain Unglaus', talk: 'Speak to Brain Unglaus' }); }
    }
    // Jaldabaoth and his maids in the road, until he goes
    if (fire) {
      const J = M.jal, face = Math.atan2(L.stand.x - J.x, L.stand.z - J.z);
      this.put('jal', 'jaldabaoth', J, { name: 'Jaldabaoth', yaw: face });
      M.maids.forEach((s, i) => this.put('maid' + i, 'masked_maid', s, { name: 'A masked maid', yaw: face, look: { hair: [0x0c0c0e, 0xd8c070][i], hairStyle: [3, 0][i] } }));
    } else if (this.actors.jal) {
      if (prev) this.g.sfx?.('release');
      for (const k of ['jal', 'maid0', 'maid1']) this.drop(k);
    }
    // Momon and Nabe: up the East Road to the line, then on to the demon; back to the line when it is over
    const m = M.momon;
    if (ph === 'momon') {
      const fresh = !this.actors.momon;
      const a = this.put('momon', 'momon', fresh && prev === 'fire' ? m.from : m.meet, { name: 'Momon', talk: 'Speak to Momon' });
      const b = this.put('nabe', 'nabe', fresh && prev === 'fire' ? { x: m.from.x - 1, y: m.from.y, z: m.from.z + 1 } : { x: m.meet.x - 1, y: m.meet.y, z: m.meet.z + 1 }, { name: 'Nabe', talk: 'Speak to Nabe' });
      if (fresh && prev === 'fire') { a.goal = { x: m.meet.x, z: m.meet.z }; b.goal = { x: m.meet.x - 1, z: m.meet.z + 1 }; a.onArrive = () => this.momonArrives(); }
    }
    if (ph === 'duel') {
      const a = this.put('momon', 'momon', prev === 'momon' ? m.meet : m.to, { name: 'Momon', talk: 'Speak to Momon' });
      this.put('nabe', 'nabe', { x: m.meet.x - 1, y: m.meet.y, z: m.meet.z + 1 }, { name: 'Nabe', talk: 'Speak to Nabe' });
      if (prev === 'momon') { a.goal = { x: m.to.x, z: m.to.z }; a.run = true; a.onArrive = () => this.duelStarts(); }
      else a.yaw = Math.atan2(M.jal.x - m.to.x, M.jal.z - m.to.z);
    }
    if (ph === 'after' && st.jal !== 'beaten') {
      const a = this.put('momon', 'momon', prev === 'duel' ? m.to : m.meet, { name: 'Momon', talk: 'Speak to Momon' });
      this.put('nabe', 'nabe', { x: m.meet.x - 1, y: m.meet.y, z: m.meet.z + 1 }, { name: 'Nabe', talk: 'Speak to Nabe' });
      if (prev === 'duel') { a.goal = { x: m.meet.x, z: m.meet.z }; a.run = false; this.over(); }
    }
    // the demons and the people they hold
    if (fire) this.spawnPacks(); else this.dropPacks();
    for (const c of M.captives) {
      const keys = Array.from({ length: c.n }, (_, i) => `cap_${c.id}_${i}`);
      if (!fire || st.freed.includes(c.id)) { for (const k of keys) this.drop(k); continue; }
      const spots = [[0, 0], [1, 0], [0, 1], [1, 1]];
      keys.forEach((k, i) => this.put(k, 'courtier', { x: c.x + spots[i][0], y: c.y, z: c.z + spots[i][1] }, { kind: 'captive', name: 'A captive', cap: c.id, talk: 'The demons\' captives', seed: 'riot_' + k, yaw: Math.atan2(M.c.x - c.x, M.c.z - c.z), look: { armor: 'cloth', weapon: 'none' } }));
      for (const k of keys) this.actors[k].capId = c.id;
    }
    this.labelCaptives();
  }
  spawnPacks() {
    const g = this.g, S = this.S, M = this.M, P = g.player.body.pos;
    for (const p of RT.packsLeft(S, M)) {
      const have = this.packs[p.id];
      if (have && g.entities.packs.includes(have)) continue;
      if (Math.hypot(p.x - P.x, p.z - P.z) > 110) continue;
      this.packs[p.id] = g.entities.addPack({ members: p.members, home: { x: p.x, y: p.y, z: p.z }, r: 3, wander: false, aggro: p.tier === 3 ? 8 : 7, riot: p.id });
    }
  }
  dropPacks() {
    for (const p of Object.values(this.packs)) if (this.g.entities.packs.includes(p)) this.g.entities.removePack(p);
    this.packs = {};
  }
  labelCaptives() {
    const S = this.S, M = this.M;
    for (const e of Object.values(this.actors)) if (e.capId && e.riot) e.riot.label = RT.canFree(S, M, e.capId) ? 'Lead the captives out' : 'The demons\' captives';
  }

  // ------------------------------------------------------------------ walking, the duel, the night's beats
  tick(e, dt) {
    const g = this.g;
    if (e.goal) return this.walk(e, dt);
    if (e.rkey === 'jal' || e.rkey === 'momon') return;
    // the line watches the fire; the captives sit still
    moveBody(g.world, e.body, { x: 0, z: 0 }, dt, {});
  }
  walk(e, dt) {
    const g = this.g, p = e.body.pos, dx = C(e.goal.x) - p.x, dz = C(e.goal.z) - p.z, d = Math.hypot(dx, dz);
    e.walkT = (e.walkT || 0) + dt;
    if (d < 0.5 || e.walkT > 60) {
      e.goal = null; e.walkT = 0; e.state = 'idle';
      if (e.leave) { this.drop(e.rkey); return; }
      const f = e.onArrive; e.onArrive = null; f?.();
      return;
    }
    const sp = e.run ? 4.2 : 2.6;
    e.state = e.run ? 'run' : 'walk'; e.yaw = Math.atan2(dx, dz);
    moveBody(g.world, e.body, { x: (dx / d) * sp, z: (dz / d) * sp }, dt, { jump: e.body.onGround && Math.hypot(e.body.vel.x, e.body.vel.z) < sp * 0.3 });
  }
  heard(at, r = 55) { const P = this.g.player.body.pos; return Math.hypot(at.x - P.x, at.z - P.z) < r; }
  line(who, text, at) { if (!at || this.heard(at)) this.g.ui.subtitle?.(who, text); }
  momonArrives() {
    const L = this.M.line;
    this.line('Evileye', 'Momon-sama!', L.evileye);
    setTimeout(() => this.line('Momon', 'Where is the demon?', L.lakyus), 1800);
    setTimeout(() => this.line('Lakyus', 'In the East Road, past the flames. The line is ours. He is yours.', L.lakyus), 3800);
  }
  duelStarts() {
    const J = this.M.jal;
    const m = this.actors.momon; if (m) m.yaw = Math.atan2(J.x - m.body.pos.x, J.z - m.body.pos.z);
    this.line('Jaldabaoth', 'So you are the warrior they call Momon. I have heard a great deal about you.', J);
    setTimeout(() => this.line('Momon', 'Then you know how this ends.', J), 2600);
  }
  // when the demon goes (not beaten by you): he says so, and the night is over
  over() {
    const J = this.M.jal;
    this.line('Jaldabaoth', 'That will do for tonight. I have what I came for.', J);
    setTimeout(() => this.line('Evileye', 'He did it... He drove it off!', this.M.line.evileye), 2400);
  }
  direct(dt, ph) {
    const g = this.g;
    if (FIRE_PHASES.includes(ph)) this.spawnPacks();
    // the duel in the road: blades and fire, until he has had enough
    const a = this.actors.momon, b = this.actors.jal;
    if (ph === 'duel' && a && b && !a.goal) {
      this.beat -= dt;
      if (this.beat <= 0) {
        this.beat = 0.7 + Math.random() * 0.5;
        const k = Math.random();
        if (k < 0.55) { playAction(a.model, 'attack', 0.7); if (this.heard(a.body.pos, 50)) g.sfx?.(Math.random() < 0.5 ? 'hit' : 'block'); }
        else { playAction(b.model, 'cast', 0.7); if (this.heard(b.body.pos, 50)) g.sfx?.('cast'); }
        a.yaw = Math.atan2(b.body.pos.x - a.body.pos.x, b.body.pos.z - a.body.pos.z);
        b.yaw = Math.atan2(a.body.pos.x - b.body.pos.x, a.body.pos.z - b.body.pos.z);
      }
    }
    // people you freed, running for the line
    for (const e of this.runners.slice()) {
      e.runT = (e.runT || 0) + dt;
      const L = this.M.line.stand, p = e.body.pos, dx = C(L.x) - p.x, dz = C(L.z) - p.z, d = Math.hypot(dx, dz);
      if (d < 2 || e.runT > 30) { g.entities.remove(e); this.runners.splice(this.runners.indexOf(e), 1); continue; }
      e.state = 'run'; e.yaw = Math.atan2(dx, dz);
      moveBody(g.world, e.body, { x: (dx / d) * 4, z: (dz / d) * 4 }, dt, { jump: e.body.onGround && Math.hypot(e.body.vel.x, e.body.vel.z) < 1.2 });
    }
  }

  // ------------------------------------------------------------------ Jaldabaoth
  nearJal() {
    const e = this.actors.jal, g = this.g;
    if (!e || g.mode !== 'explore') return;
    const P = g.player.body.pos, d = Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z);
    if (d > 9) { this.jalNear = false; return; }
    if (d < 5.5 && !this.jalNear) { this.jalNear = true; this.meetJal(); }
  }
  say(title, text, opts = [{ label: 'Continue' }]) {
    const g = this.g;
    g.mode = 'scene';
    g.input?.clearMove?.();
    g.ui.openScene({ title, text, opts: opts.map((o) => ({ ...o, fn: () => { g.ui.closeScene(); if (g.mode === 'scene') g.mode = 'explore'; o.fn?.(); } })) });
  }
  // Back off down the East Road, out of his way (the road from the line to him is open: tests/riot.test.mjs).
  sendBack(yaw = -Math.PI / 2) { const J = this.M.jal; this.g.placePlayer({ x: J.x - 10, y: J.y, z: J.z }, yaw); }
  meetJal() {
    const g = this.g, S = this.S, st = RT.riot(S), friendly = NZ.friendly(S), duel = RT.phase(S) === 'duel';
    st.met++;
    const first = st.met === 1;
    const look = first ? 'A man in a red suit stands in the middle of the road as if it were his own drawing room: tall, straight-backed, a silver tail curling behind him, his face hidden behind a pale mask with a long red smile. Two maids in masks stand at his shoulders. Inside the wall of flame it is very quiet around him.\n\n' : '';
    const greet = duel ? '"Not now," he says, without looking away from the black warrior. "Can you not see I have company?"'
      : first ? '"Good evening," he says. His voice is warm and courteous, and you find you have stopped walking without meaning to. "I am Jaldabaoth. I am afraid this part of your city is closed tonight. Do go back to your friends behind the fire."'
        : '"You again." The mask tilts. "Persistence is a virtue, I am told. Not one I have ever cared for."';
    const nz = friendly ? '\n\nThe mask stays turned to you a moment longer than it should. "Ah," he says, more softly. "One of ours, unless I am very much mistaken. Then go back to the line, and kill my demons where the humans can see you do it. It will look well."' : '';
    const jal = () => [unitFromMonster('jaldabaoth', 'enemy')];
    const opts = [
      { label: 'Back away down the road', fn: () => this.sendBack() },
      { label: '"What do you want here?"', fn: () => this.say('Jaldabaoth', '"Want?" He sounds amused. "What every guest wants of a great city: its treasures, and a few of its people. Nothing you will miss for long." He gestures, politely, back the way you came. "And now, if you would."', [{ label: 'Back away down the road', fn: () => this.sendBack() }]) },
      { label: 'Attack him', fight: true, threat: g.threat(jal()), fn: () => this.fightJal(jal()) },
    ];
    if (friendly) opts.splice(1, 0, { label: 'Bow, and back away', fn: () => { if (!st.bowed) { st.bowed = S.t; g.factionRep('nazarick', 3); } this.sendBack(); } });
    this.say('Jaldabaoth', look + greet + nz, opts);
  }
  fightJal(enemies) {
    const g = this.g, S = this.S, st = RT.riot(S);
    g.startBattle({ enemies, title: 'Jaldabaoth', canFlee: true, meta: { riot: 'jal', lethal: false }, onEnd: (res) => {
      if (res.state === 'victory') return this.jalBeaten();
      if (res.state === 'fled') { this.sendBack(); return this.say('Jaldabaoth', 'You run, and he lets you. Behind you he laughs, quite kindly, as if you had told a good joke.'); }
      st.jal = st.jal || 'lost';
      // beaten: game.js defeat (meta.riot) has you carried back behind the line
      setTimeout(() => this.say('Behind the line', '"Stay down." Lakyus is kneeling over you, the last of a healing light fading from her hands. "He threw you back out through the fire like a sack of grain. He let you live," she says. "On purpose. Do not go near him again."'), 50);
    } });
  }
  // The impossible: you beat the demon emperor. He withdraws, his demons with him (and the Tomb takes note).
  jalBeaten() {
    const g = this.g, S = this.S, st = RT.riot(S);
    st.jal = 'beaten';
    g.setFlag('jaldabaoth.beaten', 1);
    const N = NZ.naz(S); N.favor = Math.max(0, (N.favor || 0) - 40);
    g.factionRep('crown', 30);
    CH.addKarma(S.player, 40);
    g.journal('You fought Jaldabaoth in the East Road of the royal capital, and he withdrew. The demons went with him.', true);
    this.say('Jaldabaoth', 'The mask has a crack across it now. Jaldabaoth looks at the crack with his fingertips, quite slowly, and then at you.\n\n"Remarkable," he says. "Truly. I did not expect that, in this city." He bows to you, a real bow, deep and correct. "We shall meet again, I think. I shall look forward to it."\n\nThen the fire takes him, and his maids, and when it falls the road is empty. All round the block, the wall of flame begins to sink.', [{ label: 'Continue' }]);
  }

  // ------------------------------------------------------------------ morning
  morning() {
    const g = this.g, S = this.S, r = RT.settle(S, this.M);
    if (!r) return;
    const bits = [];
    if (r.jal === 'beaten') bits.push('The demon emperor withdrew from you.');
    else bits.push('Jaldabaoth withdrew from the capital with his demons, and the wall of flame died.');
    if (r.saved) bits.push(`You brought ${r.saved} ${r.saved === 1 ? 'person' : 'people'} out of the fire.`);
    if (r.taken) bits.push(`The demons took ${r.taken} ${r.taken === 1 ? 'person' : 'people'} with them, held in the street to the last.`);
    if (r.pay) bits.push(`The Crown pays you ${r.pay}c for your night, by Lakyus's hand.`);
    g.journal(bits.join(' '), true);
    if (r.pay) g.sfx?.('coin');
    const line = RT.chronicleLine(S, S.player.name);
    if (line) { g.chronicle(line, 'kingdom', { seen: true }); g.rumor('riot_you', line.replace(/^On the night of the demons in the royal capital, /, 'on the night of the demons in the capital, '), 'erantel', { offmap: true }); }
    this.dropPacks();
  }

  // ------------------------------------------------------------------ someone spoken to, or a captive led out
  use(e) {
    const g = this.g, S = this.S, M = this.M, ph = RT.phase(S);
    if (e.capId) {
      if (RT.canFree(S, M, e.capId)) {
        const r = RT.free(S, M, e.capId);
        if (!r) return;
        for (const [f, n] of Object.entries(r.rep)) g.factionRep(f, n);
        CH.addKarma(S.player, r.karma);
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', r.n);
        for (const k of Object.keys(this.actors)) if (this.actors[k].capId === e.capId) { const a = this.actors[k]; delete this.actors[k]; a.riot = null; a.talkable = false; a.update = null; this.runners.push(a); }
        g.sfx?.('confirm');
        return g.ui.toast(`You cut them loose. ${r.n === 1 ? 'They run' : `All ${r.n} of them run`} for the line, west down the road, and do not look back.`, 5000);
      }
      return this.say('Captives', 'People from the burned houses sit together in the road, their hands bound by something that looks like black smoke and is as hard as iron. They stare at you. Round them the demons that took them are waiting for something.\n\nYou will have to deal with the demons first.');
    }
    const row = LINE[e.kind2];
    if (!row) return;
    const text = ph === 'after' ? row[3] : ph === 'momon' || ph === 'duel' ? row[2] || row[1] : row[1];
    if (text) this.say(row[0], text);
  }
  // A pack inside the wall was beaten (game.js engagePack).
  packBeaten(id) {
    const g = this.g, S = this.S, M = this.M, r = RT.packBeaten(S, M, id);
    delete this.packs[id];
    if (!r) return;
    for (const [f, n] of Object.entries(r.rep)) g.factionRep(f, n);
    CH.addKarma(S.player, r.karma);
    for (const c of g.partyChars()) CH.addDeed(c, 'protected', 1);
    this.labelCaptives();
    g.ui.toast(r.guards.length ? 'The demons are down. The people they were guarding are still sitting in the road: go and cut them loose.' : `The demons are down. ${r.left ? `${r.left} more pack${r.left === 1 ? '' : 's'} still hold the streets inside the wall.` : 'No demons are left in the streets.'}`, 5000);
  }

  // ------------------------------------------------------------------ the wall of flame
  // A ring of fire round the block (radius M.r, M.h high), only light: nothing stops you walking through it.
  wallStep(dt, want) {
    if (!want && !this.wall) return;
    if (want && !this.wall) this.wallOn();
    this.wallA += (want - this.wallA) * Math.min(1, dt * (want ? 0.6 : 0.25));
    const u = this.wall.material.uniforms;
    u.t.value += dt; u.a.value = this.wallA;
    if (!want && this.wallA < 0.02) this.wallOff();
  }
  wallOn() {
    const M = this.M, base = M.line.stand.y - 2;
    const geo = new THREE.CylinderGeometry(M.r, M.r, M.h, 160, 1, true);
    const mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, a: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float t; uniform float a; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main(){
          vec2 p = vec2(vUv.x * 120.0, vUv.y * 7.0 - t * 1.4);
          float f = n(p) * 0.55 + n(p * 2.3 + 7.0) * 0.3 + n(p * 5.1 - 3.0) * 0.15;
          float y = vUv.y;
          float k = clamp(f * 1.35 - y * 1.05 + 0.2, 0.0, 1.0) * smoothstep(0.0, 0.03, y);
          vec3 col = mix(vec3(0.6, 0.05, 0.0), vec3(1.0, 0.5, 0.1), k);
          col = mix(col, vec3(1.0, 0.92, 0.62), smoothstep(0.7, 1.0, k));
          gl_FragColor = vec4(col, k * a);
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(M.c.x + 0.5, base + M.h / 2, M.c.z + 0.5);
    mesh.renderOrder = 5; mesh.frustumCulled = false;
    this.g.r.scene.add(mesh);
    this.wall = mesh; this.wallA = 0;
  }
  wallOff() {
    if (!this.wall) return;
    this.g.r.scene.remove(this.wall);
    this.wall.geometry.dispose(); this.wall.material.dispose();
    this.wall = null; this.wallA = 0;
  }
}
