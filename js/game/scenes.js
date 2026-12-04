// Physical story scenes: when the player is close to a canon event as it happens, the event plays out
// around them with actors and choices instead of resolving off-screen. Choices can change the outcome.
import { presetModel } from '../render/models.js';
import { resolveEvent } from '../sim/director.js';
import { unitFromMonster, makeNeutral } from '../rpg/combat.js';
import { PLACES } from '../world/geo.js';
import { RACES } from '../data/races.js';
import * as CH from '../rpg/character.js';
import { remember } from '../sim/npcs.js';
import { dayOf, HOUR } from '../sim/time.js';
import * as CAR from '../rpg/careers.js';
import * as NZ from '../rpg/nazarick.js';
import * as WAR from '../rpg/war.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';

export class Scenes {
  constructor(g) { this.g = g; this.active = null; this.actors = []; }

  start(id, ev) {
    const fn = this['s_' + id];
    if (!fn || this.active || this.g.mode === 'battle') return false;
    this.active = { id, ev };
    this.g.mode = 'scene';
    this.g.input.clearMove();
    this.g.S.scenesSeen[id] = this.g.S.t;
    fn.call(this, ev);
    return true;
  }
  // Put an actor model on the ground between the player and a point of interest.
  actor(preset, toward, i = 0, o = {}) {
    const P = this.g.player.body.pos;
    const dx = toward.x - P.x, dz = toward.z - P.z, d = Math.hypot(dx, dz) || 1;
    if (i === 0) { this.g.camera.yaw = Math.atan2(-dx, -dz); this.g.camera.pitch = 0.3; this.g.player.yaw = Math.atan2(dx, dz); }
    const dist = Math.min(d, (o.dist || 9) + (i % 3) * 1.6);
    const side = ((i % 2) ? 1 : -1) * Math.ceil(i / 2) * 1.8;
    const x = P.x + (dx / d) * dist + (-dz / d) * side, z = P.z + (dz / d) * dist + (dx / d) * side;
    const y = this.g.world.surfaceY(Math.floor(x), Math.floor(z), P.y, 6, 10) ?? P.y;
    const model = presetModel(preset, { seed: preset + i, look: o.look });
    const e = this.g.entities.makeEnt('scene', model, x, y, z, { yaw: Math.atan2(P.x - x, P.z - z) + (o.away ? Math.PI : 0), name: o.name || preset });
    e.state = o.state || 'idle';
    this.actors.push(e);
    return e;
  }
  clearActors() { for (const e of this.actors) this.g.entities.remove(e); this.actors = []; }
  say(title, text, opts) {
    opts = opts || [{ label: 'Continue', fn: () => this.finish() }];
    for (const o of opts) if (o.fight && !o.threat) o.threat = this.sizeUp(o);
    this.g.ui.openScene({ title, text, opts });
  }
  // What a choice to fight would put you up against (their level and the danger to your side), found by running
  // the choice dry: fight() only notes the battle it was given while sizing up.
  sizeUp(o) {
    this.dry = true; this.dryBattle = null;
    try { o.fn(); } catch (e) { console.warn(e); } finally { this.dry = false; }
    const b = this.dryBattle; this.dryBattle = null;
    return b?.enemies?.length ? this.g.threat(b.enemies, b.allies || []) : null;
  }
  finish(present = true) {
    const a = this.active;
    this.clearActors();
    this.active = null;
    if (this.g.mode === 'scene') this.g.mode = 'explore';
    this.g.ui.closeScene();
    if (a?.ev) resolveEvent(this.g, a.ev.id, present);
  }
  // Fight inside a scene. then(res) continues the scene.
  fight(o, then) {
    if (this.dry) { this.dryBattle = o; return; }
    const g = this.g;
    g.ui.closeScene();
    g.mode = 'explore';
    g.startBattle({ ...o, onEnd: (res, battle) => {
      if (res.state === 'defeat' && o.meta?.lethal) { this.clearActors(); this.active = null; return; }
      g.mode = 'scene';
      then(res, battle);
    } });
  }
  witness(text) { this.g.journal(text, false); }

  // ------------------------------------------------------------------ Hollin, day 1 afternoon
  s_raid_hollin(ev) {
    const g = this.g, H = PLACES.hollin;
    for (let i = 0; i < 3; i++) this.actor('knight_disguised', H, i, { dist: 12, state: 'run' });
    this.say('Smoke over Hollin',
      'Black smoke rises from the thatched roofs of Hollin. Riders in the armour of the Baharuth Empire are cutting down villagers as they run. Screams carry across the fields.\n\nThree of the knights are dragging a family out of a burning house in front of you.',
      [
        { label: 'Charge the knights', fight: true, fn: () => this.fight({
          enemies: [0, 1, 2].map(() => unitFromMonster('knight_disguised', 'enemy', { lvl: 5 })),
          neutrals: [makeNeutral('Villager', { hp: 16 }), makeNeutral('Villager', { hp: 12 })],
          title: 'The burning of Hollin', canFlee: true, meta: { lethal: false },
        }, (res) => {
          if (res.state === 'victory') {
            g.setFlag('hollin.saved', 1);
            CH.addKarma(g.S.player, 40); g.factionRep('hollin', 30);
            for (const c of g.partyChars()) CH.addDeed(c, 'protected', 2);
            g.chronicle(`An unknown traveller, ${g.S.player.name}, cut down the knights raiding Hollin. The rest of the raiders fled rather than face them. Hollin is spared.`, 'hollin', { seen: true, id: 'hollin_saved' });
            g.rumor('hollin_saved', `a stranger called ${g.S.player.name} drove off the knights who attacked Hollin.`, 'hollin');
            for (const n of Object.values(g.S.npcs)) if (n.place === 'hollin' && n.alive) remember(n, dayOf(g.S.t), 'You saved Hollin from the knights', { aff: 40, trust: 30 });
            this.clearActors();
            this.say('Hollin stands', 'The surviving knights wheel their horses and flee east. Villagers creep out of the smoke, staring at you. An old man grips your hand and will not let go.', [{ label: 'Continue', fn: () => this.finish(true) }]);
          } else this.say('Hollin burns', 'You could not stop them. By evening Hollin is ash.', [{ label: 'Continue', fn: () => this.finish(true) }]);
        }) },
        { label: 'Hide and watch', fn: () => { this.say('Hollin burns', 'You stay low in the grass. The knights are thorough, and in no hurry. When they ride away the village is burning and the road is full of bodies.'); } },
        { label: 'Get away from here', fn: () => this.finish(true) },
      ]);
  }

  // ------------------------------------------------------------------ Carne, day 2 morning
  s_raid_carne(ev) {
    const g = this.g, C = PLACES.carne;
    for (let i = 0; i < 3; i++) this.actor('knight_disguised', C, i, { dist: 11, state: 'run' });
    const ainzPart = () => {
      this.clearActors();
      this.actor('ainz', C, 0, { dist: 7 });
      this.actor('death_knight', C, 1, { dist: 9 });
      this.say('A black gate opens',
        'Darkness tears open in the air above the square. A figure in a jewelled black robe and a strange crying mask steps through, followed by a hulking undead knight with a rippling sword.\n\nThe undead knight howls. The remaining knights scream. What follows is not a battle; it is a slaughter. When it ends, the masked caster speaks to the village chief in a calm voice and names himself Ainz Ooal Gown.',
        [
          { label: 'Approach the masked caster', fn: () => this.meetAinz() },
          { label: 'Keep your distance', fn: () => this.finish(true) },
        ]);
    };
    this.say('Knights in Carne',
      'Horns and screams. Knights in Imperial armour are riding through Carne Village, cutting down anyone in reach. A girl is running for the forest with her little sister, a knight on their heels.',
      [
        { label: 'Fight the knights', fight: true, fn: () => this.fight({
          enemies: [0, 1].map(() => unitFromMonster('knight_disguised', 'enemy', { lvl: 5 })),
          neutrals: [makeNeutral('Enri Emmot', { hp: 20, npcId: 'enri' }), makeNeutral('Nemu Emmot', { hp: 10, npcId: 'nemu' })],
          title: 'The raid on Carne', meta: { lethal: false },
        }, (res) => {
          if (res.state === 'victory') {
            CH.addKarma(g.S.player, 40); g.factionRep('carne', 25);
            for (const id of ['enri', 'nemu', 'carne_chief']) { const n = g.npc(id); if (n) remember(n, dayOf(g.S.t), 'You fought the knights during the raid', { aff: 35, trust: 25 }); }
            if (g.S.player.hp > 0) { const f = g.npc('emmot_father'), m = g.npc('emmot_mother'); if (f) f.diesIn = null; if (m) m.diesIn = null; g.setFlag('carne.emmots', 1); }
            g.chronicle(`During the raid on Carne, a stranger named ${g.S.player.name} fought the knights alongside the villagers. Enri Emmot's parents survive.`, 'carne', { seen: true, id: 'carne_fought' });
          }
          ainzPart();
        }) },
        { label: 'Hide', fn: ainzPart },
        { label: 'Run for the forest', fn: () => this.finish(true) },
      ]);
  }
  meetAinz() {
    const g = this.g, S = g.S, race = RACES[S.player.race];
    const undead = race.undead;
    S.flags['ainz.met'] = S.t;
    const text = undead
      ? 'The masked caster turns toward you, and goes very still. "...You are undead." For a long moment he studies you. "And you are not one of mine. Interesting." His voice is calm, but you have the sense of something vast paying close attention.'
      : `The masked caster turns toward you. "You are not of this village," he says. "A traveller? These are troubled lands to travel." Behind the mask, red points of light watch you. The undead knight stands motionless at his shoulder.`;
    this.say('Ainz Ooal Gown', text, [
      { label: '"I woke up near here, with no idea how."', fn: () => {
        S.flags['ainz.curious'] = 1; g.factionRep('nazarick', 5);
        this.say('Ainz Ooal Gown', '"...Is that so." A pause, longer than it should be. "Then we are both strangers here. I would be careful who you tell that to." He turns back to the village chief. You have the distinct feeling that you have been noted, and filed.');
      } },
      { label: '"Thank you for saving these people."', fn: () => { g.factionRep('nazarick', 3); this.say('Ainz Ooal Gown', '"I merely happened to be passing." He sounds faintly uncomfortable at the thanks.'); } },
      { label: '"Who are you, really?"', fn: () => this.say('Ainz Ooal Gown', '"A magic caster. Nothing more." The mask gives away nothing at all.') },
      { label: 'Say nothing', fn: () => this.finish(true) },
    ]);
  }

  // ------------------------------------------------------------------ Carne, evening of day 2
  s_sunlight_carne() {
    const g = this.g, C = PLACES.carne;
    this.actor('gazef', C, 0, { dist: 8 });
    for (let i = 1; i < 3; i++) this.actor('angel', C, i, { dist: 16 });
    this.say('Angels at dusk',
      'Warrior-Captain Gazef Stronoff and his men ride out of Carne to meet a ring of figures in white robes. Above them hang winged knights of light, summoned angels with flaming swords.\n\nGazef charges into them. He is the strongest warrior in the Kingdom, and it is not enough.',
      [
        { label: 'Ride out with Gazef\'s men', fight: true, fn: () => this.fight({
          enemies: [unitFromMonster('archangel_flame', 'enemy', { lvl: 10 })], allies: [unitFromMonster('soldier', 'ally', { lvl: 6, name: 'Royal Soldier' })],
          title: 'The Sunlight Scripture', meta: { lethal: false },
        }, (res) => {
          if (res.state === 'victory') { CH.addKarma(g.S.player, 20); const n = g.npc('gazef'); if (n) remember(n, dayOf(g.S.t), 'You rode out with my men against the angels', { aff: 40, trust: 30 }); g.setFlag('gazef.friend', 1); }
          this.sunlightEnd();
        }) },
        { label: 'Watch from the village', fn: () => this.sunlightEnd() },
      ]);
  }
  sunlightEnd() {
    this.clearActors();
    this.say('The Sunlight Scripture',
      'Gazef falls. And then he is gone, and in his place stands the masked caster, Ainz Ooal Gown, with a pale woman in black armour at his side.\n\nThe Theocracy\'s casters throw everything they have at him. Nothing touches him. When their commander summons a Dominion Authority, the angel is erased by a single spell. Their commander screams that it cannot be real.',
      [{ label: 'Continue', fn: () => this.finish(true) }]);
  }

  // ------------------------------------------------------------------ E-Rantel inn, day 4
  s_momon_inn() {
    const g = this.g;
    const P = g.player.body.pos;
    this.actor('momon', { x: P.x + 3, z: P.z }, 0, { dist: 3 });
    this.actor('nabe', { x: P.x + 3, z: P.z + 1 }, 1, { dist: 3 });
    this.say('Newcomers at the inn',
      'The door opens and the whole common room goes quiet. A warrior in jet-black full plate, two greatswords on his back and a copper plate at his neck, walks in with a stunning black-haired woman.\n\nA drunk adventurer sticks his leg out to trip him. The black warrior picks the man up by his collar with one hand and throws him across the room. He lands on a red-haired woman\'s table and her potion shatters.',
      [
        { label: 'Watch what happens', fn: () => this.say('Newcomers at the inn', 'The red-haired adventurer, Brita, demands he pay for the potion. After a pause, the black warrior hands her a potion of his own: one that is red as blood. Nobody in the room has seen one like it. The pair take a room and go upstairs.') },
        { label: 'Speak to the black warrior', fn: () => { const n = g.npc('momon'); if (n) { n.met = true; remember(n, dayOf(g.S.t), 'Spoke to me on my first day in E-Rantel', { aff: 5 }); } this.say('Momon', '"Momon," he says politely. "And my companion, Nabe." The woman looks at you the way you might look at an insect. "Excuse us."'); } },
      ]);
  }

  // ------------------------------------------------------------------ Wise King, day 6
  s_hamsuke_tamed() {
    const g = this.g, W = PLACES.wiseking;
    this.actor('momon', W, 0, { dist: 8 });
    const h = this.actor('hamster', W, 1, { dist: 12 });
    h.model.scale.setScalar(1.3);
    this.say('The Wise King of the Forest',
      'A great silver beast with a scaled tail bursts from the trees: the Wise King of the Forest. Its voice booms with an odd, old-fashioned politeness.\n\nThe black warrior Momon steps forward alone, and simply... radiates something. The legendary beast rolls onto its back in surrender.',
      [{ label: 'Continue', fn: () => this.finish(true) }]);
  }

  // ------------------------------------------------------------------ Bareare shop, day 7 evening
  s_ambush_bareare() {
    const g = this.g;
    const P = g.player.body.pos;
    this.actor('clementine', { x: 692, z: 705 }, 0, { dist: Math.min(8, Math.hypot(692 - P.x, 705 - P.z)) });
    this.say('Something wrong at the apothecary',
      'The door of the Bareare apothecary stands ajar. Inside, someone is laughing: a light, delighted laugh. A blonde woman in a cloak strung with adventurer plates steps into the street, stiletto in hand. She looks at you and smiles.\n\n"Oh? Did you want to play too?"',
      [
        { label: 'Fight her', fight: true, fn: () => this.fight({
          enemies: [unitFromMonster('clementine', 'enemy')],
          allies: ['peter', 'lukrut'].filter((id) => g.npc(id)?.alive).map((id) => { const u = unitFromMonster('soldier', 'ally', { lvl: 9, name: g.npc(id).name }); u.npcRec = g.npc(id); return u; }),
          title: 'Clementine', canFlee: true, meta: { lethal: true },
        }, (res) => {
          if (res.state === 'victory') {
            g.setFlag('clementine.dead', 1); g.setFlag('swords.saved', 1);
            this.say('Clementine', 'She falls, still smiling. The Swords of Darkness are alive; Nfirea Bareare is not taken.', [{ label: 'Continue', fn: () => this.finish(true) }]);
          } else { this.say('Clementine', 'You get away. Behind you, the laughter starts again.', [{ label: 'Continue', fn: () => this.finish(true) }]); }
        }) },
        { label: 'Back away slowly', fn: () => { this.say('Clementine', '"Boring." She skips off into the dark. You will learn what happened inside the shop tomorrow, with everyone else.'); } },
      ]);
  }

  // ------------------------------------------------------------------ E-Rantel, night of day 7
  s_cemetery_outbreak() {
    const g = this.g, P = g.player.body.pos;
    const near = Math.hypot(P.x - 660, P.z - 680) < 70;
    for (let i = 0; i < 4; i++) this.actor(i % 2 ? 'zombie' : 'skeleton', { x: 660, z: 680 }, i, { dist: 12, state: 'walk' });
    this.say('The dead rise',
      `Bells ring all over the city. ${near ? 'From the cemetery gates' : 'From the west, where the cemetery lies'}, a tide of the dead is pouring out: skeletons, zombies, things worse. Guards run past you shouting for the gates to be barred.`,
      [
        { label: 'Hold the line with the guards', fight: true, fn: () => this.fight({
          enemies: [unitFromMonster('skeleton', 'enemy'), unitFromMonster('zombie', 'enemy'), unitFromMonster('skeleton', 'enemy'), unitFromMonster('zombie', 'enemy')],
          allies: [unitFromMonster('guard', 'ally', { lvl: 6, name: 'City Guard' })],
          title: 'The Dance of Death', meta: { lethal: true },
        }, (res) => {
          if (res.state === 'victory') { g.factionRep('erantel', 10); CH.addKarma(g.S.player, 15); for (const c of g.partyChars()) CH.addDeed(c, 'protected', 1); }
          this.say('The Dance of Death', 'More keep coming, but the gate holds. Near dawn word spreads that the copper-plate warrior Momon and his companion walked straight into the cemetery and ended it.', [{ label: 'Continue', fn: () => this.finish(true) }]);
        }) },
        { label: 'Get indoors', fn: () => this.finish(true) },
      ]);
  }

  // ------------------------------------------------------------------ Death Contract hideout, day 12 night
  s_shalltear_hideout() {
    const g = this.g;
    this.actor('shalltear', PLACES.hideout, 0, { dist: 14 });
    this.say('Screams from the hillside',
      'Screams echo out of the cave in the hillside: men begging, then silence. A girl in a ball gown, silver hair, a parasol, walks out of the cave mouth, humming. Her mouth and dress are wet with blood.\n\nShe has not noticed you. Yet.',
      [
        { label: 'Stay absolutely still', fn: () => this.say('Shalltear', 'She tilts her head, sniffs the air, then wanders back inside. You do not breathe until you are a mile away.') },
        { label: 'Attack her', fight: true, fn: () => this.fight({ enemies: [unitFromMonster('shalltear', 'enemy')], title: 'Shalltear Bloodfallen', canFlee: false, meta: { lethal: true } }, () => this.finish(true)) },
      ]);
  }

  s_god_battle() {
    this.say('Lights in the north', 'Far to the north, over the Great Forest, the night sky lights up again and again: pillars of fire, rings of light, things you have no names for. The ground trembles. Then, abruptly, darkness.', [{ label: 'Continue', fn: () => this.finish(true) }]);
  }
  s_lizard_defense() {
    const g = this.g;
    this.actor('skeleton', PLACES.greenclaw, 0, { dist: 12 }); this.actor('zombie', PLACES.greenclaw, 1, { dist: 12 });
    this.say('The dead march on the marsh', 'An army of undead wades through the marsh towards the lizardman villages. The lizardmen of the Green Claw tribe form ranks with spears and drums.', [
      { label: 'Fight beside the lizardmen', fight: true, fn: () => this.fight({
        enemies: [unitFromMonster('skeleton', 'enemy', { lvl: 4 }), unitFromMonster('skeleton', 'enemy', { lvl: 4 }), unitFromMonster('zombie', 'enemy', { lvl: 4 })],
        allies: [unitFromMonster('lizardman', 'ally', { lvl: 8, name: 'Green Claw Warrior' })], title: 'Defence of the marsh', meta: { lethal: true },
      }, (res) => { if (res.state === 'victory') g.factionRep('lizardmen', 20); this.say('The dead march on the marsh', 'The first wave breaks against the lizardmen. Everyone knows it was only a test.', [{ label: 'Continue', fn: () => this.finish(true) }]); }) },
      { label: 'Watch', fn: () => this.finish(true) },
    ]);
  }
  s_cocytus() {
    this.actor('cocytus', PLACES.greenclaw, 0, { dist: 14 });
    this.say('Cocytus', 'A towering insectoid warrior of ice-blue chitin leads the second assault in person. The lizardmen\'s greatest warriors challenge him one by one. He honours each of them with death.', [{ label: 'Continue', fn: () => this.finish(true) }]);
  }
  s_katze_spectacle() {
    const g = this.g, S = g.S, s = S.service;
    const intro = 'A single spell from the Sorcerer King kills a hundred and eighty thousand soldiers of the Kingdom. From where they fell, enormous black shapes rise, things of mouths and hooves and tentacles, and begin to trample what is left of the army.';
    const done = [{ label: 'Continue', fn: () => this.finish(true) }];
    if (s?.army === 'empire' && s.orders?.reported) return this.say('The Katze Plains', `${intro}\n\nFrom the Imperial lines you watch it happen. The knights around you are silent. Somebody is praying. Nobody on your side has to lift a sword.`, done);
    if (s?.army !== 'kingdom' || !s.orders?.reported) return this.say('The Katze Plains', intro, done);
    // a soldier of the Royal Army, in the middle of it
    const rank = s.rank;
    this.say('The Katze Plains', `${intro}\n\nYou were ${rank >= 3 ? 'in the centre, near the Warrior-Captain\'s banner' : 'with the reserve at the rear'} when the world went silent. ${rank >= 3 ? 'You see Gazef Stronoff ride out alone to meet the Sorcerer King.' : ''} The men around you drop their spears and run.`, [
      { label: 'Run for your life', fn: () => { g.journal('You ran from the Katze Plains with tens of thousands of others. Nobody will blame you.'); this.finish(true); } },
      { label: 'Rally the men around you and lead them out (a fight to get off the field, not to win)', fn: () => this.escapeKatze() },
      { label: 'Charge the black monsters (certain death)', fight: true, fn: () => this.fight({ enemies: [unitFromMonster('horror', 'enemy', {})], title: 'A Dark Young', meta: { lethal: true } }, () => this.say('Impossible', 'The monster falls. Nobody who saw it will ever believe it.', done)) },
    ]);
  }

  // The rout at Katze as a battle (rpg/war.js ESCAPE): the men around you are running every way, the black shapes
  // are coming from the east, and you try to get as many of them as you can out to the west with you. A soldier
  // runs blind unless one of you is beside him; then he follows you.
  escapeKatze() {
    const g = this.g, S = g.S, P = S.player, rank = S.service?.rank || 0;
    const done = [{ label: 'Continue', fn: () => this.finish(true) }];
    g.ui.closeScene();
    g.mode = 'explore';
    g.startWarBattle('escape', { onEnd: (res) => {
      g.mode = 'scene';
      const r = WAR.settleEscape(S, res), F = WAR.ESCAPE.field;
      // out by the west edge of the field, or carried off much further by the crowd
      g.placePlayer(r.out ? { x: F.x - 14 * F.dir.x, z: F.z } : { x: F.x - 40 * F.dir.x, z: F.z + 6 }, -Math.PI / 2);
      if (r.out) {
        CAR.addMerit(S, r.merit); g.factionRep('crown', Math.round(r.rep)); CH.addKarma(P, r.karma);
        let extra = '';
        if (!S.title && rank >= 2 && r.saved >= 6) { CAR.grantTitle(S, 'knight', 'kingdom', { valour: true, now: S.t }); extra = `\n\nWeeks later a royal messenger finds you. The Crown, desperate for heroes, knights you for what you did. You are now ${CAR.styledName(S)}.`; }
        g.journal(`You got out of the slaughter at Katze${r.saved ? ` and brought ${r.saved} men out with you` : ', alone'}.`, true);
        this.say('Out of the slaughter', `${r.saved >= 6 ? 'You shout until your voice breaks, and they listen. ' : r.saved ? 'A few of them listen. ' : 'Nobody listens. '}${r.saved ? `You lead ${r.saved === 1 ? 'one man' : `${r.saved} men`} away from the black shapes, through the fog, and ${r.saved === 1 ? 'he lives' : 'they live'}.` : 'You get yourself out, through the fog, and do not look back.'} Behind you the screaming goes on for a long time.${extra}`, done);
      } else {
        P.hp = 1; P.injured = Math.max(P.injured || 0, 5);
        g.advanceTime(6 * HOUR);
        g.journal('You went down in the rout at Katze and woke hours later under a dead horse.', true);
        this.say('Out of the slaughter', `${r.saved ? `${r.saved} of the men got out because of you. ` : ''}You did not. The crowd carries you along, something huge goes over you, and you wake hours later under a dead horse, far from anywhere. You are alive. That is all.`, done);
      }
    } });
  }

  // ------------------------------------------------------------------ Not a timeline event: the Tomb notices intruders
  nazarickApproach(d) {
    const g = this.g, S = g.S;
    if (this.active || g.mode !== 'explore') return;
    if (d < 48 && !S.flags['nazarick.seen']) { S.flags['nazarick.seen'] = S.t; g.journal('A walled tomb of white stone stands on the grassland where no ruins should be. You feel watched.', true); return; }
    if (d > 32) return;
    const N = NZ.naz(S);
    if (NZ.friendly(S)) { // the Tomb's own people are watched, not killed
      if (N.greeted !== dayOf(S.t)) { N.greeted = dayOf(S.t); g.ui.toast(N.stance === 'servant' ? 'Something in the grass bows to you as you pass. You do not see what.' : 'You feel eyes on you, but nothing comes. The Tomb knows its suppliers.', 5000); }
      return;
    }
    // warned off and back again, told in the throne room not to come uninvited, or the Tomb's enemy: its watch
    if (NZ.watchComes(S, S.t, d, S.flags['nazarick.warned'], S.flags['nazarick.audience'])) return this.nazarickWatch();
    if (S.flags['nazarick.warned'] || N.stance) return;
    this.active = { id: 'nazarick' };
    g.mode = 'scene';
    g.input.clearMove();
    this.actor('lupusregina', PLACES.nazarick, 0, { dist: 4 });
    const hetero = RACES[S.player.race].cat.startsWith('Heteromorph');
    this.say('A maid in the grass',
      `A tall maid in a black and white habit is standing in the grass in front of you, smiling. You did not see her arrive. She carries a huge holy symbol like a club.\n\n"This is the Great Tomb of Nazarick${hetero ? ', and you, friend, are a heteromorph. How interesting' : ''}. Lost, are we?"`,
      [
        { label: '"I\'m leaving."', fn: () => { S.flags['nazarick.warned'] = S.t; g.factionRep('nazarick', 1); this.say('Lupusregina', '"Good choice! Don\'t come back, okay? Next time it won\'t be me."', [{ label: 'Leave', fn: () => this.endNazarick() }]); } },
        { label: '"I want to meet your master."', fn: () => {
          S.flags['nazarick.warned'] = S.t;
          if (hetero || S.flags['ainz.curious']) { S.flags['nazarick.audience'] = S.t; NZ.scheduleSummons(S, S.t, 1.5); g.factionRep('nazarick', 4); this.say('Lupusregina', '"Hmm. You\'re not the usual sort of insect." She tilts her head as if listening to someone far away. "The master says: not today. Go about your business. You\'ll be found when you\'re wanted."', [{ label: 'Leave', fn: () => this.endNazarick() }]); }
          else this.say('Lupusregina', '"Ahaha! No." Her smile does not change at all. "Leave."', [{ label: 'Leave', fn: () => this.endNazarick() }]);
        } },
        { label: 'Attack her', threat: g.threat([unitFromMonster('lupusregina', 'enemy')]), fight: true, fn: () => { S.flags['nazarick.warned'] = S.t; this.watchFight([unitFromMonster('lupusregina', 'enemy')], 'Lupusregina Beta', 'lupus'); } },
      ]);
  }
  endNazarick() { this.clearActors(); this.active = null; this.g.mode = 'explore'; this.g.ui.closeScene(); this.g.journal('You were warned away from the Great Tomb of Nazarick.'); }
  nazarickDeath(text) {
    const g = this.g;
    this.active = { id: 'nazarick' };
    g.mode = 'scene';
    this.say('You were warned', `${text ? text + ' ' : ''}The air goes cold. Something is standing behind you. You never see what it is.`, [{ label: '...', fn: () => { this.clearActors(); this.active = null; g.ui.closeScene(); g.S.dead = true; g.mode = 'dead'; g.ui.showDeath('the Great Tomb of Nazarick'); } }]);
  }
  // ------------------------------------------------------------------ the watch on the Tomb (rpg/nazarick.js WATCH)
  // It comes up out of the grass: shadow demons and an Eight Edge Assassin; after you have beaten that, Narberal
  // Gamma leads it; after that, Shalltear Bloodfallen comes herself.
  nazarickWatch() {
    const g = this.g, S = g.S, N = NZ.naz(S), tier = NZ.watchTier(S), W = NZ.WATCH[tier], enemy = N.stance === 'enemy';
    this.active = { id: 'naz_watch' };
    g.mode = 'scene';
    g.input.clearMove();
    const T = PLACES.nazarick, shade = { look: MONSTERS.shadow_demon.look, dist: 3 };
    if (tier === 0) { this.actor('eight_edge', T, 0, { dist: 4 }); this.actor('imp', T, 1, shade); this.actor('imp', T, 2, shade); }
    if (tier === 1) { this.actor('narberal', T, 0, { dist: 5 }); this.actor('eight_edge', T, 1, { dist: 4 }); this.actor('imp', T, 2, shade); }
    if (tier === 2) { this.actor('shalltear', T, 0, { dist: 4 }); this.actor('vampire_bride', T, 1, { dist: 4 }); this.actor('vampire_bride', T, 2, { dist: 4 }); }
    const why = enemy ? 'The Tomb does not warn its enemies twice. ' : N.stance ? 'You were told not to come to the Tomb uninvited. ' : 'You were warned. ';
    const text = [
      `${why}The grass is empty, and then it is not. Your shadow stretches the wrong way across the ground and stands up, and two more stand up with it: demons of living darkness with long white claws. Behind them something unfolds out of the dark, all legs and blades, eight of them, and their edges catch the light.\n\nNothing speaks. They have been told what to do with you.`,
      `${why}A maid in black and white is standing on the tomb's wall with her arms folded, black hair tied back, looking down at you the way you would look at a beetle on a dinner plate.\n\n"This lower lifeform again," says Narberal Gamma of the Pleiades. "The master was too kind to you." Lightning crawls over her fingers. Around you, the shadows stand up.`,
      `${why}The air turns cold and smells of blood. A girl in a crimson ball gown walks out of nothing, a lance as tall as a man resting on her shoulder and two pale women in white at her heels.\n\n"So you are the one who keeps knocking on our door, de arinsu," says Shalltear Bloodfallen, Guardian of the First, Second and Third Floors. She smiles, and her teeth are not human teeth. "Ainz-sama said I may play with you a little."`,
    ][tier];
    const units = () => W.units.map(([mid, lvl]) => unitFromMonster(mid, 'enemy', { lvl }));
    const alive = NZ.takenAlive(S);
    const note = !enemy ? '(They would rather see you go than chase you: fleeing the fight is easier than usual.)'
      : alive ? '(You are the Tomb\'s enemy: you agreed to work against it for Father Anselm. If they take you, it will be down to its prison, to find out who sent you.)'
      : '(They took you alive once, and let you go. They will not do it twice.)';
    this.say(W.title, `${text}\n\n${note}`, [
      { label: 'Fight', threat: g.threat(units()), fight: true, fn: () => this.watchFight(units(), W.title, tier) },
      { label: !enemy ? 'Give yourself up' : alive ? 'Give yourself up (to be taken below and questioned)' : 'Lay down your weapons (this time they kill you)', fn: () => this.watchTaken(false) },
    ]);
  }
  // who: the watch's tier (0–2), or 'lupus' when you went for Lupusregina when she warned you off
  watchFight(enemies, title, who) {
    const S = this.g.S, enemy = NZ.naz(S).stance === 'enemy';
    this.clearActors();
    this.fight({ enemies, title, canFlee: true, fleeBonus: enemy ? 0 : 0.35, meta: { tomb: who, lethal: !NZ.takenAlive(S), nazarick: true } }, (res) => {
      if (res.state === 'victory') return this.watchWon(who);
      if (res.state === 'fled') return this.watchFled();
      return this.watchTaken(true);
    });
  }
  // Out of the Tomb's reach: dist blocks from it, the way you came.
  pushOut(dist = 46) {
    const g = this.g, T = PLACES.nazarick, P = g.player.body.pos;
    let dx = P.x - T.x, dz = P.z - T.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    g.placePlayer({ x: Math.floor(T.x + dx * dist), z: Math.floor(T.z + dz * dist) }, Math.atan2(dx, dz));
  }
  watchEnd() { this.clearActors(); this.active = null; this.g.mode = 'explore'; this.g.ui.closeScene(); }
  watchWon(who) {
    const g = this.g, S = g.S, r = NZ.watchBeaten(S, S.t);
    if (r.summoned) S.flags['nazarick.audience'] = S.t;
    const text = {
      lupus: '"Ow! Ow, ow, ow." Lupusregina is on her back in the grass, laughing so hard she can barely breathe. "You actually hit me! Oh, the master is going to love this." She is on her feet, and then she is simply gone.',
      0: 'The last of the shadows comes apart like smoke, and the thing with eight blades folds itself back into the dark it came out of, hurt. Nothing else moves on the grass.',
      1: 'Narberal Gamma looks at the blood on her sleeve as if she cannot understand what it is. "Impossible. A lower lifeform..." She says one word, [Greater Teleportation], and she is gone. The shadows go with her.',
      2: 'Shalltear Bloodfallen laughs, high and delighted, with your blood on her teeth. "How fun, de arinsu! But Ainz-sama said only to look at you, so..." A Gate opens behind her, and she steps back through it, still laughing.',
    }[who];
    const after = r.summoned ? '\n\nThen a voice speaks inside your head, deep and calm, as if from very far below: "Interesting. Come no closer today. You will be sent for."'
      : `\n\nThe Tomb will remember this.${who === 2 ? '' : ' Next time it will send something worse.'}`;
    g.journal(`You beat the watch on the Great Tomb of Nazarick${who === 'lupus' ? ' (Lupusregina Beta)' : who ? ` (${NZ.WATCH[who].title})` : ''}. ${r.summoned ? 'Its master has sent word that you will be sent for.' : 'It will send something worse next time.'}`, true);
    g.rumor('tomb_watch_' + S.t, 'somebody fought something out on the grassland west of Carne, at the white tomb. Lights, and screaming that was not human.', 'carne');
    this.say('Still standing', text + after, [{ label: 'Continue', fn: () => this.watchEnd() }]);
  }
  watchFled() {
    const g = this.g, S = g.S, enemy = NZ.naz(S).stance === 'enemy';
    NZ.watchEscaped(S, S.t);
    this.pushOut();
    g.journal('You ran from the watch on the Great Tomb of Nazarick, and got away.', true);
    this.say('Away', enemy ? 'You run, and somehow you get clear. Nothing comes after you. The Tomb lets you go, this time.' : 'You run. Nothing follows you past the edge of the grass: the Tomb does not chase what is leaving.', [{ label: 'Continue', fn: () => this.watchEnd() }]);
  }
  // Taken alive (fought: beaten in the fight; otherwise you gave yourself up)
  watchTaken(fought) {
    const g = this.g, S = g.S, out = NZ.caught(S, S.t);
    this.clearActors();
    this.active = { id: 'naz_taken' };
    g.mode = 'scene';
    const first = fought ? 'The last thing you see is the grass coming up to meet you.' : 'You drop your weapons. Something cold closes around your wrists, and the world goes dark.';
    if (out === 'death') return this.nazarickDeath(`${fought ? '' : first} The Tomb took you alive once. It does not do it twice.`);
    for (const c of g.partyChars()) c.hp = Math.max(c.hp, Math.round(CH.derived(c).maxHp * 0.4));
    if (out === 'prison') return this.icePrison(first);
    if (out === 'audience') {
      S.flags['nazarick.audience'] = S.t; S.flags['nazarick.warned'] ||= S.t;
      g.journal('The watch on the Great Tomb of Nazarick took you alive, and brought you inside.', true);
      return this.say('Taken', `${first}\n\nYou wake on cold stone, somewhere very deep. Frost on the walls. Somewhere a long way off, someone is screaming, and someone else is humming a tune.\n\nA maid with red braids is crouching outside the bars, chin in her hands. "Awake? Good! You're wanted upstairs. Lucky you. People who come down here don't usually go back up."`,
        [{ label: 'Get up', fn: () => this.nazarickSummons({ captive: true }) }]);
    }
    // amnesia: he has seen you once, and you refused him
    g.advanceTime(3 * 24 * HOUR);
    const C = PLACES.carne;
    g.placePlayer({ x: C.x + 3, z: C.z + 26 }, Math.PI);
    g.journal('You woke in the grass outside Carne Village. Three days are gone, and you do not remember them.', true);
    this.say('Three days gone', `${first}\n\nYou wake in the grass outside Carne Village with the sun in your eyes. Your things are where they should be. Your head aches.\n\nYou remember walking west across the grassland toward a white tomb. After that, nothing at all. Three days are gone, and you cannot find a single moment of them.\n\n(Somebody in the Tomb took them out of your head. [Control Amnesia] costs its caster a great deal of mana: you were not worth killing, and not worth keeping.)`,
      [{ label: 'Continue', fn: () => this.watchEnd() }]);
  }

  // The Tomb's enemy, taken alive (rpg/nazarick.js caught, questioned): down to the Ice Prison on the Fifth Floor, where
  // Neuronist Painkill asks who sent you. Talk or keep silent; either way days pass, what you carried for the Holy
  // City stays in the Tomb, and you wake outside Carne with the visit taken out of your head.
  icePrison(first) {
    const g = this.g, S = g.S;
    g.journal('The watch on the Great Tomb of Nazarick took you alive, and carried you down into its prison.', true);
    const release = (talked) => {
      const days = NZ.PRISON_DAYS[talked ? 'talked' : 'silent'];
      g.advanceTime(days * 24 * HOUR); // in the cell
      NZ.questioned(S, S.t, talked);
      // the sealed report and the like stay in the Tomb, and the work they were for is over; talk, and so is the rest
      const lost = [];
      for (const q of [...S.quests]) {
        if (q.naz !== 'enemy' || q.state !== 'active') continue;
        const it = q.target?.item, had = it ? CH.invCount(S.inv, it) : 0;
        if (had) { CH.invRemove(S.inv, it, had); lost.push(ITEMS[it]?.name || it); }
        if (had || talked) g.failQuest(q, had ? `The Tomb took the ${ITEMS[it]?.name || 'thing you carried'} from you.` : 'You gave up the people it was for.');
      }
      for (const c of g.partyChars()) c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * (talked ? 0.5 : 0.2)));
      const C = PLACES.carne;
      g.placePlayer({ x: C.x + 3, z: C.z + 26 }, Math.PI);
      const gone = lost.length ? ` The ${lost.join(' and the ')} you were carrying ${lost.length > 1 ? 'are' : 'is'} gone.` : '';
      g.journal(talked ? `You woke in the grass outside Carne Village, ${days} days later, remembering nothing after the tomb. In its prison you gave up Father Anselm and his friends in the Holy City. The Tomb counts you its enemy no longer.${gone}`
        : `You woke in the grass outside Carne Village, ${days} days later, remembering nothing after the tomb. You told its prison nothing. You are still its enemy, and it is watching where you go: it will not take you alive again.${gone}`, true);
      const amnesia = 'Later, how much later you cannot tell, a skeleton in a robe of black and gold is standing outside the bars, red lights burning in its empty eyes. It looks at you for a long moment.';
      this.say(talked ? 'Wrung dry' : 'Let go', talked
        ? `You tell her everything: Father Anselm at the temple in E-Rantel, the people in the Holy City who pay for anything true about the Tomb, where you were taking what you carried. Neuronist Painkill writes it all down in her little notebook, and looks a little disappointed.\n\n${amnesia} "That is all it knows. It is of no further use to anyone." A bony hand comes up. "[Control Amnesia]."\n\nYou wake in the grass outside Carne Village. ${days} days are gone. You remember walking west toward a white tomb, and nothing after that.${gone}\n\n(The Tomb has what it wanted from you: you are no longer its enemy. Father Anselm's friends in the Holy City are another matter.)`
        : `You say nothing. Neuronist Painkill claps her rubbery hands in delight.\n\nThe days go by in the cold, and you stop counting them. She never raises her voice. She is very patient, and very thorough, and you still say nothing. At last she sighs and closes her notebook. "Such a stubborn little thing. The master says I may not keep you. He wants to see where you run to."\n\n${amnesia} "[Control Amnesia]."\n\nYou wake in the grass outside Carne Village, weak and shaking with a cold that will not leave your bones. ${days} days are gone, and you cannot find a single moment of them.${gone}\n\n(You are still the Tomb's enemy, and now it is watching where you go. It took you alive once. If its watch takes you again, it will not.)`,
        [{ label: 'Continue', fn: () => this.watchEnd() }]);
    };
    this.say('The Ice Prison', `${first}\n\nYou wake on a floor of ice. The cold is so deep it has stopped hurting. Through the bars you can see a white plain under a white sky, somehow, a long way underground, and far off a great insect shape of pale blue ice standing perfectly still, watching nothing.\n\nSomething is sitting on a stool outside your cell: a swollen, rubbery shape squeezed into black leather, with the pale head of an octopus. It holds a little notebook and a pencil. "Good morning," she says, in the warm voice of somebody's favourite aunt. "I am Neuronist Painkill. We are going to talk about who sent you to the Tomb." Her tentacles curl. "I do so hope you will be difficult."`, [
      { label: 'Tell her who sent you (Father Anselm, and the Holy City)', fn: () => release(true) },
      { label: 'Say nothing', fn: () => release(false) },
    ]);
  }

  // ------------------------------------------------------------------ the summons: an audience in the throne room
  nazarickSummons(o = {}) {
    const g = this.g, S = g.S;
    this.active = { id: 'naz_summons' };
    g.mode = 'scene';
    g.input.clearMove();
    if (!o.captive) this.actor('lupusregina', { x: g.player.body.pos.x + Math.sin(g.player.yaw) * 5, z: g.player.body.pos.z + Math.cos(g.player.yaw) * 5 }, 0, { dist: 3 });
    const hetero = RACES[S.player.race].cat.startsWith('Heteromorph');
    const done = (choice, text) => {
      NZ.answerAudience(S, choice);
      g.journal({ serve: 'You knelt before the Sorcerer King and swore to serve the Great Tomb of Nazarick. Lupusregina in Carne Village will bring you its orders.', trade: 'The Great Tomb of Nazarick will buy the goods of this world from you. Lupusregina in Carne Village is its buyer.', decline: 'You told the master of the Tomb you wanted nothing from him. He let you go.', defy: 'You defied the master of the Great Tomb of Nazarick to his face. He let you walk out. That was not mercy.' }[choice], true);
      g.sfx(choice === 'defy' ? 'error' : 'levelup');
      this.say('The Great Tomb of Nazarick', text, [{ label: 'Step back through the Gate', fn: () => { if (o.captive) this.pushOut(); this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); } }]);
    };
    const throne = () => this.say('The Throne Room',
        `A hall of white marble, so high its ceiling is lost in shadow. Forty-one banners hang along the walls. Beings line the red carpet: an insect warrior of pale blue ice, a girl in a crimson ball gown, two dark-elf children, a man in a yellow suit with a tail like a steel whip. None of them is human. All of them are looking at you.\n\nOn the throne sits a skeleton in a robe of black and gold, red lights burning in its empty eyes. Beside it stands a woman in white with black wings folded at her hips.\n\n"${hetero ? 'One of the heteromorphic races, alone among humans. Curious.' : 'You are the one who wished to see me.'} I am Ainz Ooal Gown," the skeleton says. "Speak. What do you want from Nazarick?"`,
        [
          { label: '"I want to serve you."', fn: () => done('serve', '"Good." A long pause, as if he is thinking of something else entirely. "Albedo."\n\nThe woman in white smiles without warmth. "You will receive orders through Lupusregina, in Carne Village. Carry them out. Do not fail more than you must. Do not ever lie to us."') },
          { label: '"I want to trade. You need things from this world."', fn: () => done('trade', '"Hm." The skeleton taps one finger on the arm of the throne. "Nazarick does have an interest in the goods and knowledge of this world. Very well. Lupusregina will buy from you in Carne Village. Do not cheat us."\n\nAlbedo\'s smile says that she would very much like you to try.') },
          { label: '"Nothing. I only wanted to see who you were."', fn: () => done('decline', '"Then you have seen." The red lights dim slightly. "Curiosity is forgiven. Once. Do not come to the Tomb uninvited again."') },
          { label: '"I came to see what kind of monster rules this place."', fn: () => done('defy', 'The woman in white has moved. You did not see it: her black axe is at your throat. The guardians have not even turned their heads.\n\n"Albedo. Let it go." She steps back instantly.\n\n"Interesting," says Ainz Ooal Gown. "Go. I want to see what you do."') },
        ]);
    if (o.captive) return this.say('Up out of the dark', 'She walks you up stairs that do not end, through halls of white stone and gold that no tomb should have, past things standing perfectly still in the alcoves that turn their heads to watch you go by. At a pair of doors taller than a house she straightens your collar and pushes you through.', [{ label: 'Go in', fn: throne }]);
    this.say('A Gate opens',
      `The air in front of you folds into an oval of perfect darkness. A tall maid with red braids steps out of it, smiling.\n\n"There you are! You're wanted. Don't keep him waiting — come along!"\n\nShe takes your arm, and you step through.`,
      [{ label: 'Go with her', fn: throne }]);
  }
  // The Tomb sends something after its enemies.
  nazarickHunt() {
    const g = this.g, S = g.S, N = NZ.naz(S);
    this.active = { id: 'naz_hunt' };
    g.mode = 'scene';
    g.input.clearMove();
    const foes = NZ.hunters(S, CH.totalLevel(S.player));
    this.say('Your shadow moves',
      `${N.stance === 'enemy' ? 'You have been careless, or the Tomb has been patient.' : 'Something saw you watching the tomb.'} Your shadow stretches the wrong way across the ground, and stands up.\n\n${foes.length > 1 ? `${foes.length} shapes of living darkness` : 'A shape of living darkness'} with long white claws ${foes.length > 1 ? 'step' : 'steps'} out of the shadows around you. There is nowhere to run to.`,
      [{ label: 'Fight for your life', fight: true, fn: () => this.fight({ enemies: foes.map((f) => unitFromMonster(f.mid, 'enemy', { lvl: f.lvl })), title: 'Shadow Demons of Nazarick', canFlee: false, meta: { lethal: true, nazarick: true } }, () => {
        NZ.huntSurvived(S);
        g.rumor('shadow_' + S.t, `someone in the ${g.placeName()} fought off monsters made of shadow. Nobody else saw them.`, 'erantel');
        this.say('Still alive', 'The last of them comes apart like smoke. The Tomb will know what happened here. It will think about it.', [{ label: 'Continue', fn: () => { this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); } }]);
      }) }]);
  }
  // Three failed orders: the Tomb has no further use for you.
  nazarickDismissed() {
    const g = this.g;
    if (this.active || g.mode !== 'explore') { g.journal('Lupusregina\'s voice in your ear, cheerful as ever: "The master says you\'re not needed any more! I asked if I could keep you, and he said no. Bye-bye!"', true); return; }
    this.active = { id: 'naz_dismissed' };
    g.mode = 'scene';
    this.say('No longer needed', 'Lupusregina is sitting on a fence post you passed a moment ago. "The master says you\'re not needed any more!" She beams. "I asked if I could keep you, and he said no. So you get to live. Bye-bye!"\n\nShe is gone.', [{ label: 'Continue', fn: () => { this.active = null; g.mode = 'explore'; g.ui.closeScene(); } }]);
  }
}
