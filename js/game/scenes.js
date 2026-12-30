import { canPursue, nextHunt } from './pursuit.js';
// Physical story scenes: when the player is close to a canon event as it happens, the event plays out
// around them with actors and choices instead of resolving off-screen. Choices can change the outcome.
import { presetModel } from '../render/models.js';
import { resolveEvent, clemInStory } from '../sim/director.js';
import { SHOP_LINE } from '../sim/live_events.js';
import { modelForNPC } from './entities.js';
import { unitFromMonster, makeNeutral } from '../rpg/combat.js';
import { PLACES } from '../world/geo.js';
import { RACES } from '../data/races.js';
import * as CH from '../rpg/character.js';
import { remember } from '../sim/npcs.js';
import { dayOf, hourOf, HOUR } from '../sim/time.js';
import * as CAR from '../rpg/careers.js';
import * as NZ from '../rpg/nazarick.js';
import * as INV from '../rpg/invasion.js';
import * as TR from '../rpg/treasury.js';
import * as WAR from '../rpg/war.js';
import { MONSTERS } from '../data/monsters.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { BOUT, FRIENDS } from '../data/tomb_missions.js';
import * as Q from '../sim/quests.js';
import * as RAID from './raid.js';
import * as OW from './owed.js';
import * as LD from './lakeduel.js';
import * as FJ from './feojera.js';
import * as BK from './berkana.js';
import * as TU from '../sim/teamup.js';
import { fmtCoins } from '../core/math.js';
import * as LR from '../rpg/lair.js';
import { OVERHAUL } from '../data/overhaul.js';
import { words as mentorWords } from '../sim/mentors.js';
import { homeOf } from '../sim/mentorhomes.js';
import { NEED_HOME } from './mentortalk.js';

const BLOOD_FRENZY = {
  at: 0.6, model: 'shalltear_true', label: 'Blood Frenzy', col: 0xd01828, boost: { dmg: 1.35, move: 1, acc: -8, drain: 0.25, cleanse: true },
  text: 'A cut opens on Shalltear\'s cheek and she touches the blood with one finger. Then she stops being a girl. The gown tears to rags, her face splits into a ring of teeth around a long red tongue, and red fire pours off her: Blood Frenzy. She is not playing any more.',
};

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
    // someone already standing there in the event as it plays out (game/live.js): the scene uses them where they are
    const live = !o.fresh && this.g.live?.actorFor?.(preset);
    if (live) {
      const q = live.body.pos, lx = q.x - P.x, lz = q.z - P.z;
      if (i === 0) { this.g.camera.yaw = Math.atan2(-lx, -lz); this.g.camera.pitch = 0.3; this.g.player.yaw = Math.atan2(lx, lz); }
      live.yaw = Math.atan2(P.x - q.x, P.z - q.z); live.state = o.state || live.pose || 'idle';
      this.actors.push(live);
      return live;
    }
    // toward the point of interest, or, when that is where you stand (someone walking up to you), the way you face
    let dx = toward.x - P.x, dz = toward.z - P.z, d = Math.hypot(dx, dz);
    const want = (o.dist || 9) + (i % 3) * 1.6;
    if (d < 0.5) { dx = Math.sin(this.g.player.yaw || 0); dz = Math.cos(this.g.player.yaw || 0); d = want; } else { dx /= d; dz /= d; }
    const dist = Math.min(d, want);
    const side = ((i % 2) ? 1 : -1) * Math.ceil(i / 2) * 1.8;
    const ax = P.x + dx * dist - dz * side, az = P.z + dz * dist + dx * side;
    // somewhere near that you can see them stand: not down behind a ledge, round a wall or under the water
    const at = this.spotFor(ax, az) || { x: ax, y: this.g.world.surfaceY(Math.floor(ax), Math.floor(az), P.y, 6, 10) ?? P.y, z: az };
    const { x, y, z } = at;
    if (i === 0) { const fx = x - P.x, fz = z - P.z; this.g.camera.yaw = Math.atan2(-fx, -fz); this.g.camera.pitch = 0.3; this.g.player.yaw = Math.atan2(fx, fz); }
    // '@id': that person of the world, as they look (as game/live.js puts them)
    const n = preset[0] === '@' ? this.g.S.npcs[preset.slice(1)] : null;
    const model = n ? modelForNPC(n) : presetModel(preset, { seed: preset + i, look: o.look });
    const e = this.g.entities.makeEnt('scene', model, x, y, z, { yaw: Math.atan2(P.x - x, P.z - z) + (o.away ? Math.PI : 0), name: o.name || n?.name || preset });
    e.state = o.state || 'idle';
    this.actors.push(e);
    return e;
  }
  // Where a scene's actor can stand so that you see them: the spot asked for (x, z) if it will do, else the nearest one
  // to it, closer to you or a little to either side. It must be ground a body can stand on (not under water), within a
  // couple of blocks of your own level, clear of anyone already standing there, and in plain sight from your eyes.
  // Null when there is no such spot (the caller then falls back to the ground under (x, z), wherever it is).
  spotFor(x0, z0) {
    const W = this.g.world, P = this.g.player.body.pos, ey = P.y + 1.6;
    const a0 = Math.atan2(x0 - P.x, z0 - P.z), r0 = Math.hypot(x0 - P.x, z0 - P.z);
    const seen = (x, y, z) => {
      const tx = x - P.x, ty = y + 1.1 - ey, tz = z - P.z, L = Math.hypot(tx, ty, tz);
      return L < 0.8 || !W.raycast(P.x, ey, P.z, tx / L, ty / L, tz / L, L - 0.5);
    };
    const taken = (x, z) => Math.hypot(x - P.x, z - P.z) < 1.4 || this.actors.some((e) => Math.hypot(e.body.pos.x - x, e.body.pos.z - z) < 1.2);
    for (const k of [1, 0.8, 0.62, 0.45, 0.3]) for (const da of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const r = Math.max(1.8, r0 * k), a = a0 + da;
      const bx = Math.floor(P.x + Math.sin(a) * r), bz = Math.floor(P.z + Math.cos(a) * r), x = bx + 0.5, z = bz + 0.5;
      const y = W.surfaceY(bx, bz, P.y, 2, 3);
      if (y == null || W.isWater(bx, y, bz) || taken(x, z)) continue;
      if (seen(x, y, z)) return { x, y, z };
    }
    return null;
  }
  // the event's own people go back to it when the scene is done (game/live.js giveBack); the scene's own are cleared
  clearActors() { for (const e of this.actors) if (!this.g.live?.giveBack?.(e)) this.g.entities.remove(e); this.actors = []; }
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
    this.unhide();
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

  // Momon comes for the Wise King of the Forest, and you beat it first (game/scenes.js yield_hamsuke)
  s_hamsuke_gone(ev) {
    const g = this.g, W = PLACES.wiseking, why = ev?.needs?.(g);
    this.actor('momon', W, 0, { dist: 8 });
    this.actor('nabe', W, 1, { dist: 9 });
    const what = { slain: 'Somebody killed the Wise King of the Forest here: you did.', joined: 'The Wise King of the Forest left with somebody: with you, sworn to your guild.', fled: 'Whatever lived here ran deeper into the forest, beaten: you beat it.' }[why] || 'Nothing lives here any more.';
    this.say('An empty hollow',
      `Momon's party comes into the Wise King's hollow with weapons out, and finds nobody at home. The ferns are trampled flat, and there is old blood on the roots of the great tree. ${what}\n\nMomon looks around for a long moment, and then, briefly, at you. "It seems someone was here before us," he says. "A pity." For some reason the black warrior sounds genuinely disappointed.`,
      [{ label: 'Continue', fn: () => this.finish(true) }]);
  }

  // ------------------------------------------------------------------ Bareare shop, day 7 evening
  // The Swords of Darkness are there when whoever it is comes for Nfirea, unless you paid them to be elsewhere, or they
  // travel with you: they come out into the street backwards, alive, and losing. Fight beside them and win, and they
  // live, and owe you for it (the owner's rule: once the night is over they ask to join your guild, game/owed.js).
  // Lose, run, or walk away, and they die there as the story has it (sim/director.js swordsDie).
  swordsHere() {
    const S = this.g.S;
    return S.flags['swords.hired'] ? [] : ['peter', 'lukrut', 'ninya', 'dyne'].filter((id) => { const n = S.npcs[id]; return n?.alive && !n.inParty && !n.away && !n.guildNPC; });
  }
  // the four of them in the street before the shop, their weapons up and their backs to you
  putSwords(ids, at, foe) {
    ids.forEach((id, i) => {
      this.hideNpc(id);
      const e = this.actor('@' + id, { x: at.x + SHOP_LINE[i][0], z: at.z + SHOP_LINE[i][1] }, i + 1, { state: 'block', dist: 6 });
      if (e && foe) e.yaw = Math.atan2(foe.body.pos.x - e.body.pos.x, foe.body.pos.z - e.body.pos.z);
    });
  }
  swordsUnits(ids) { return ids.map((id) => { const u = RAID.foresightUnit(this.g, id, 'ally'); u.uid = 'sw_' + id; return u; }); }
  // those of the scene who are beaten do not walk off with the rest when it is over
  dropActors(presets) {
    for (const e of this.actors.filter((x) => presets.includes(x.preset || x.name))) { delete e.borrowed; this.g.entities.remove(e); }
    this.actors = this.actors.filter((x) => !presets.includes(x.preset || x.name));
  }
  // They are alive, and it was you: what they say, there in the street. foe: whom you beat, for what they remember.
  swordsThanks(ids, foe, then) {
    const g = this.g, S = g.S;
    if (!ids.length) return then();
    g.setFlag('swords.saved', S.t);
    g.setFlag('swords.owe', S.t);
    for (const id of ids) remember(S.npcs[id], dayOf(S.t), `Stood beside us against ${foe} at the Bareare shop, when we were as good as dead`, { aff: 45, trust: 45 });
    g.chronicle(`${S.player.name} fights beside the Swords of Darkness at the Bareare shop, and all of them walk away from it.`, 'erantel', { seen: true });
    g.journal('The Swords of Darkness are alive because you fought beside them at the Bareare shop. They said they would find a way to thank you, once this night is over.', true);
    CH.addKarma(S.player, 15);
    CH.addDeed(S.player, 'protected', 1);
    const lead = S.npcs[ids[0]];
    for (const e of this.actors) if (e.state === 'block') { e.state = 'idle'; e.pose = 'idle'; }
    this.say(lead.name, `${lead.name.split(' ')[0]} lowers ${ids[0] === 'peter' ? 'the split shield' : 'a hand that will not stop shaking'} slowly, as if the quiet might be a trick. "We were dead," he says. "All of us. It was only a question of the order."${ids.includes('lukrut') ? '\n\nLukrut sits down on the apothecary\'s step and begins to laugh, and for a while cannot stop.' : ''}${ids.includes('dyne') ? ' Dyne goes from one to the next with his big careful hands, and the bleeding slows.' : ''}${ids.includes('ninya') ? ' Ninya only looks at you, very white, and nods, and nods again.' : ''}\n\n"Thank you," ${lead.name.split(' ')[0]} says. "I don't know how anyone pays back a thing like that. But we will think of something. Let this night be over first."`, [{ label: 'Continue', fn: then }]);
  }
  // Nobody at home to take: Nfirea is with you, or dead. They come all the same.
  s_empty_bareare(ev) { return clemInStory(this.g) ? this.s_ambush_bareare(ev) : this.s_khajit_bareare(ev); }
  // Clementine at the Bareare shop. Beat her and she is yours to kill or let go (yielded); either way her cult's men
  // take Nfirea out of the back while you fight (this game's rule: beating her does not stop the kidnapping), unless
  // Khajit, who sent them, is dead already.
  s_ambush_bareare() {
    const g = this.g, S = g.S, at = { x: 692, z: 705 };
    const P = g.player.body.pos;
    const boy = !!S.npcs.nfirea?.alive && !S.npcs.nfirea.inParty && !S.npcs.nfirea.away, taken = boy && !S.flags['khajit.dead'];
    const swords = this.swordsHere(), many = swords.length > 1;
    const clem = this.actor('clementine', at, 0, { dist: Math.min(8, Math.hypot(at.x - P.x, at.z - P.z)) });
    this.putSwords(swords, at, clem);
    const lead = swords[0] && S.npcs[swords[0]].name.split(' ')[0];
    const text = swords.length
      ? `Steel is ringing inside the Bareare apothecary. Then the door flies open, and ${many ? 'the Swords of Darkness come' : `${S.npcs[swords[0]].name} of the Swords of Darkness comes`} out of it backwards into the street, weapons up. Every one of them is bleeding. ${swords.includes('peter') ? 'Peter\'s shield is split from rim to rim. ' : ''}${swords.includes('lukrut') ? 'Lukrut has one arrow left.' : ''}\n\nA blonde woman strolls out after them in a cloak strung with adventurer plates, twirling a stiletto. She has not a scratch on her. She sees you, and her whole face lights up. "Oh? Did you want to play too?"\n\n"Get away from here!" ${lead} shouts at you, without looking round. "She's only been playing with us!"`
      : 'The door of the Bareare apothecary stands ajar. Inside, someone is laughing: a light, delighted laugh. A blonde woman in a cloak strung with adventurer plates steps into the street, stiletto in hand. She looks at you and smiles.\n\n"Oh? Did you want to play too?"';
    this.say('Something wrong at the apothecary', text, [
      { label: swords.length ? `Fight her beside ${many ? 'the Swords of Darkness' : lead}` : 'Fight her', fight: true, fn: () => this.fight({
        enemies: [unitFromMonster('clementine', 'enemy')], allies: this.swordsUnits(swords),
        title: 'Clementine', canFlee: true, meta: { lethal: true },
      }, (res) => {
        if (res.state !== 'victory') return this.say('Clementine', `You get away. Behind you, the laughter starts again.${swords.length ? ' So does the steel. Then there is only the laughter.' : ''}`, [{ label: 'Continue', fn: () => this.finish(true) }]);
        // what you did with her was settled when she yielded (yield_clementine); the boy is gone all the same
        g.setFlag('clementine.shop', 1);
        this.dropActors(['clementine']);
        const last = () => (taken ? this.say('The back door', 'Only then does somebody notice the shop\'s back door, swinging. Two men in dark robes were carrying someone between them down the alley toward the west of the city, while all of you were busy in front: a young man with his fringe over his eyes, limp. By the time you reach the corner, they are gone.', [{ label: 'Continue', fn: () => this.finish(true) }])
          : this.say('The apothecary', boy ? 'Nfirea Bareare comes to the door of the shop with a lamp in his hand and his grandmother behind him, and looks at the blood on the stones. Whoever was meant to carry him off never came.' : 'The shop is quiet. Lizzie Bareare comes to the door with a lamp, looks at the blood on the stones, and goes back in for bandages.', [{ label: 'Continue', fn: () => this.finish(true) }]));
        this.swordsThanks(swords, 'Clementine', last);
      }) },
      { label: 'Back away slowly', fn: () => { this.say('Clementine', swords.length ? '"Boring." She turns her back on you as if you were not there. You hear the steel start again before you reach the corner. It does not go on for long.' : '"Boring." She skips off into the dark. You will learn what happened inside the shop tomorrow, with everyone else.'); } },
    ]);
  }
  // Clementine out of it (dead, hunting you, in your guild, gone): Khajit comes for Nfirea himself, with his men and
  // his undead. Beat him here and the boy is not taken, and the Swords live.
  s_khajit_bareare() {
    const g = this.g, S = g.S, P = g.player.body.pos, at = { x: 692, z: 705 };
    const dist = Math.min(8, Math.hypot(at.x - P.x, at.z - P.z));
    const boy = !!S.npcs.nfirea?.alive && !S.npcs.nfirea.inParty && !S.npcs.nfirea.away;
    const swords = this.swordsHere(), many = swords.length > 1, lead = swords[0] && S.npcs[swords[0]].name.split(' ')[0];
    const kh = this.actor('khajit', at, 0, { dist }); this.actor('cultist', at, 1, { dist }); this.actor('cultist', at, 2, { dist });
    this.putSwords(swords, at, kh);
    const carried = boy ? ', and two of his robed men are carrying someone between them: a young man with his fringe over his eyes, limp, bound hand and foot. Nfirea Bareare.' : ', with two of his robed men, and his face is dark with anger. "Not here," he is saying. "Then where is the boy?"';
    this.say('Robed men at the apothecary',
      `The door of the Bareare apothecary hangs off its hinges. A bald, gaunt man in black robes stands in the street outside${carried}${swords.length ? `\n\nBetween you and him, backed up against each other in the middle of the street, ${many ? 'are the Swords of Darkness' : `is ${S.npcs[swords[0]].name} of the Swords of Darkness`}, bleeding, with ${many ? 'their' : 'a'} weapon${many ? 's' : ''} up. Something that used to be a man is climbing out of the shop's window after them, and it does not mind the glass. "It won't stay down!" ${lead} shouts.` : ''}\n\nThe bald man sees you. "Kill that one too," he says, quite calmly.`,
      [
        { label: swords.length ? `Fight them beside ${many ? 'the Swords of Darkness' : lead}` : boy ? 'Fight them for the boy' : 'Fight them', fight: true, fn: () => this.fight({
          enemies: [unitFromMonster('khajit', 'enemy'), unitFromMonster('cultist', 'enemy'), unitFromMonster('cultist', 'enemy'), unitFromMonster('zombie', 'enemy')],
          allies: this.swordsUnits(swords),
          neutrals: boy ? [makeNeutral('Nfirea Bareare', { hp: 14, npcId: 'nfirea' })] : [],
          title: 'Khajit Dale Badantel', canFlee: true, meta: { lethal: true },
        }, (res) => {
          if (res.state !== 'victory') return this.say('Gone', `By the time you are on your feet again, the robed men are gone${boy ? ', and the boy with them,' : ''} toward the west of the city where the cemetery is.${swords.length ? ' What they left in the street is not moving.' : ''}`, [{ label: 'Continue', fn: () => this.finish(true) }]);
          g.setFlag('khajit.shop', 1);
          this.dropActors(['khajit', 'cultist']);
          const kept = boy && S.npcs.nfirea?.alive;
          if (kept) {
            g.setFlag('nfirea.kept', 1);
            for (const id of ['nfirea', 'lizzie']) { const n = S.npcs[id]; if (n) remember(n, dayOf(S.t), id === 'nfirea' ? 'Cut me loose from Khajit\'s men in the street' : 'Saved my grandson from the cultists at our door', { aff: 45, trust: 35 }); }
            g.chronicle(`${S.player.name} stops the cult Zurrernorn carrying Nfirea Bareare off from his grandmother's shop, and Khajit Dale Badantel dies in the street.`, 'erantel', { seen: true });
          } else g.chronicle(`Khajit Dale Badantel of the cult Zurrernorn dies in the street outside the Bareare shop, by ${S.player.name}'s hand.`, 'erantel', { seen: true });
          const last = () => (kept ? this.say('Nfirea Bareare', 'You cut the ropes. Nfirea sits up in the street, white as chalk, and stares at what is left of the man who took him. "They wanted... me. My talent. He said something about a crown." He looks at the shop, and the light inside, and does not go in.', [{ label: 'Continue', fn: () => this.finish(true) }]) : this.finish(true));
          this.swordsThanks(swords, 'Khajit Dale Badantel and his dead', last);
        }) },
        { label: 'Stay out of it', fn: () => this.say('Gone', `You stay where you are. ${boy ? 'The robed men carry the boy away to the west, toward the cemetery, and nobody stops them.' : 'The robed men go away to the west, toward the cemetery, and nobody stops them.'}${swords.length ? ` ${many ? 'The Swords of Darkness try' : `${lead} tries`}. It does not take long.` : ''}`) },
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
  // Hurt her and see her own blood, and Shalltear loses herself: the ball gown tears, her face opens into a lamprey's
  // ring of teeth, and she becomes the True Vampire (a new model, harder hits, a longer stride, and every blow feeds her).
  s_shalltear_hideout() {
    const g = this.g, brain = !!g.S.npcs.brain?.inParty;
    this.actor('shalltear', PLACES.hideout, 0, { dist: 14 });
    this.say('Screams from the hillside',
      brain ? 'Screams echo out of the cave in the hillside: the men of the Death Contract, Brain\'s old company, begging, then silence. A girl in a ball gown, silver hair, a parasol, walks out of the cave mouth, humming. Her mouth and dress are wet with blood.\n\nBrain Unglaus has gone white. "That," he says, very quietly, "is not a girl." His hand is on his katana, and it is shaking.'
        : 'Screams echo out of the cave in the hillside: men begging, then silence. A girl in a ball gown, silver hair, a parasol, walks out of the cave mouth, humming. Her mouth and dress are wet with blood.\n\nShe has not noticed you. Yet.',
      [
        { label: 'Stay absolutely still', fn: () => this.say('Shalltear', brain ? 'Neither of you breathes. She tilts her head, sniffs the air, then wanders back inside. Brain does not let go of his katana until you are a mile away, and he does not say a word the whole way back.' : 'She tilts her head, sniffs the air, then wanders back inside. You do not breathe until you are a mile away.') },
        { label: 'Attack her', fight: true, fn: () => this.fight({ enemies: [unitFromMonster('shalltear', 'enemy', { morph: BLOOD_FRENZY })], title: 'Shalltear Bloodfallen', canFlee: false, meta: { lethal: true } }, (res) => {
          if (res.state !== 'victory') return this.finish(true);
          // beating her is killing her (this game's rule): the Tomb raises her, and comes for you (game.js nazarickFallen)
          g.nazarickFallen('shalltear');
          this.say('Shalltear Bloodfallen', `Shalltear Bloodfallen goes down on one knee in the bloody grass, staring at her own hands. "Impossible," she says, "impossible, de arinsu, I am a Guardian of the Great Tomb of..." and then she comes apart: into blood, and the blood into red dust, and the night wind takes it.${brain ? '\n\nBrain Unglaus sits down in the grass where he stands, as if his legs have been cut.' : ''}\n\nYou have killed something that should not be killable. Somewhere, something felt it.`, [{ label: 'Continue', fn: () => this.finish(true) }]);
        }) },
      ]);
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
  // The Dragon Tusk, day 31 (sim/director.js zaryusu_duel, game/lakeduel.js): Zenberu's challenge, taken. Watch it, and
  // it is a real fight in front of you that either can win; keep back, and it goes as the story has it.
  s_zaryusu_duel() {
    const g = this.g, S = g.S, crusch = !!S.npcs.crusch?.alive && !S.npcs.crusch.inParty && !S.npcs.crusch.guildNPC;
    const T = 'The ring at the Dragon Tusk';
    const watch = () => {
      const L = g.live?.run?.ev.id === 'zaryusu_duel' ? g.live : null, U = LD.duelUnits(L);
      const ea = U.a[0].ent, eb = U.b[0].ent, P = g.player.body.pos;
      const mid = ea && eb ? { x: (ea.body.pos.x + eb.body.pos.x) / 2, y: ea.body.pos.y, z: (ea.body.pos.z + eb.body.pos.z) / 2 } : { x: P.x, y: P.y, z: P.z };
      g.ui.closeScene();
      g.mode = 'explore';
      g.setFlag('zaryusu.duel_watched', 1);
      g.spectateBout(null, null, null, { units: U, mid, bell: false, title: 'Single combat: Zaryusu Shasha against Zenberu Gugu', nameA: 'Zaryusu Shasha', nameB: 'Zenberu Gugu', note: 'to the first who yields', from: 'From the edge of the deck',
        onDone: (r) => {
          const won = r.winner === 'a';
          if (!won) g.setFlag('zaryusu.duel_lost', 1);
          g.mode = 'scene';
          this.say(T, LD.outcomeText(won, true, crusch), [{ label: 'Continue', fn: () => this.finish(true) }]);
        } });
    };
    this.say(T, `The Dragon Tusk warriors stamp on the planks round the deck, and the fire in the middle throws their shadows out over the water. Zenberu Gugu rolls his great right shoulder and grins at Zaryusu across the fire.\n\n"Draw that cold sword of yours, Green Claw. I will not hold back. Neither should you."\n\nZaryusu draws Frost Pain, and the air round the blade turns to white mist.${crusch ? ' Crusch Lulu stands at the edge of the deck with her hands clasped tight.' : ''}`, [
      { label: 'Watch the fight from the edge of the deck', fn: watch },
      { label: 'Keep back on the causeway', fn: () => this.finish(true) },
    ]);
  }
  // Feo Jera, day 176 (sim/director.js dwarf_visit, game/feojera.js): the quagoa in the garrison's yard, the garrison
  // at the gate tunnel, and two Death Knights rising in the wall's gate behind them. Stand in the line (a real fight,
  // with the knights on your side), watch it from the tunnel, or keep back; the knights break them whatever you do.
  s_dwarf_visit() {
    const g = this.g, T = 'The garrison over the Great Rift';
    const L = g.live?.run?.ev.id === 'dwarf_visit' ? g.live : null, Y = FJ.YARD;
    const done = (text) => this.say(T, text, [{ label: 'Continue', fn: () => this.finish(true) }]);
    const stand = () => {
      if (!this.dry) { g.setFlag('feojera.fought', 1); g.placePlayer({ x: Y.x + 4, z: Y.z }, -Math.PI / 2); }
      this.fight({ enemies: FJ.quagoaUnits(L), allies: [...FJ.garrisonUnits(L), ...FJ.knightUnits(L)], center: { x: Y.x, z: Y.z }, w: 15, h: 11, title: T, meta: { lethal: true } },
        (res) => done(res.state === 'victory' ? 'The Death Knights go through the quagoa from behind like scythes through wheat, and what is left of them breaks and runs for the bridge. None of them reach it.\n\nThe captain of the garrison lowers his axe and stares at the two black knights standing in his yard among the bodies. Then at you. "Who... whose are they?"' : 'The quagoa are gone, one way or another.'));
    };
    const watch = () => {
      g.setFlag('feojera.watched', 1);
      g.ui.closeScene();
      g.mode = 'explore';
      g.spectateBout(null, null, null, { units: { a: [...FJ.garrisonUnits(L), ...FJ.knightUnits(L)], b: FJ.quagoaUnits(L) }, mid: { x: Y.x, y: g.player.body.pos.y, z: Y.z }, bell: false, title: T,
        nameA: 'The garrison and two Death Knights', nameB: 'The quagoa', note: 'from the gate tunnel', from: 'From the gate tunnel',
        onDone: () => { g.mode = 'scene'; done('From the mouth of the tunnel you watch the two black knights wade through the quagoa as if through long grass. It does not take long.'); } });
    };
    this.say(T, 'The quagoa are over the bridge and into the garrison\'s yard: dozens of them, clawed and armoured in their own stony hides, and the soldiers have fallen back to the mouth of the gate tunnel, where their captain is shouting for a line.\n\nBehind the quagoa, two black knights taller than any man stand in the gateway of the wall where nothing stood a moment ago. Beyond them, at the end of the bridge, a robed figure in a crown lowers one bony hand.', [
      { label: 'Stand in the line with the garrison', fight: true, fn: stand },
      { label: 'Watch from the mouth of the gate tunnel', fn: watch },
      { label: 'Keep back in the gate tunnel', fn: () => this.finish(true) },
    ]);
  }
  // Feo Jera, day 179 (sim/director.js feo_berkana, game/berkana.js): the expedition for Feo Berkana goes out through
  // the barricade in the outer tunnels. Ask to go with it, and the Sorcerer King takes you if he has a reason to (you
  // were at the garrison when he came, Gondo speaks for you, you serve the Tomb, or you are strong enough to make him
  // curious); otherwise you see them off. Who he takes, and every line, are this game's.
  s_feo_berkana(ev) {
    const g = this.g, S = g.S, T = 'The outer tunnels', lvl = CH.totalLevel(S.player), n = S.npcs.gondo;
    const gondo = BK.gondoGuides(S), vouch = gondo && n?.met && ((n.aff || 0) >= 10 || g.flag('gondo.asked'));
    const why = S.naz?.stance === 'enemy' ? null : S.naz?.stance === 'servant' ? 'servant' : (g.flag('feojera.fought') || g.flag('feojera.watched')) ? 'yard' : vouch ? 'gondo' : lvl >= 20 ? 'strong' : null;
    const yes = {
      servant: 'The skull turns to you. "Ah. One of ours." That is all he says, and Shalltear smiles at you as if you were a cake.',
      yard: '"You were at the garrison when the quagoa came over the bridge," the Sorcerer King says. "Yes. Come, if you like. Keep out from under the dragons."',
      gondo: `Gondo pushes forward before anyone else can answer. "This one's with me. Backed my runes when nobody under the mountain would." The Sorcerer King considers you. "Then come."`,
      strong: 'The red lights in the skull rest on you a long moment, and you have the feeling of being weighed, and the weights coming out a little higher than he expected. "...I am curious what you are," he says. "Come, then."',
    }[why];
    const no = S.naz?.stance === 'enemy' ? 'Shalltear\'s parasol comes down between you and her master before you have finished asking, and the point of something else comes with it. "You," she says sweetly, "are not coming anywhere with us, de arinsu." The Sorcerer King does not even look round.'
      : 'The Sorcerer King does not slow down. "No," he says. "This is not an outing." Aura grins at you over her shoulder as they go.';
    const intro = `The barricade across the outer tunnels has been opened, and the soldiers who hold it stand well back from the gap. The Sorcerer King comes up the north road from the city with Aura and Shalltear at his heels and ${gondo ? 'Gondo Firebeard, with a pack on his back and an axe at his belt, stumping along beside them' : 'a dwarf of the Council\'s choosing, pale under his beard, to guide them'}. Beyond the barricade the tunnel goes on north into the dark, toward the quagoa's country, and beyond it, Feo Berkana.`;
    this.say(T, intro, [
      { label: 'Ask to go with the expedition', fn: () => (why ? this.say(T, yes, [
        { label: 'Go with them, down the tunnels to Feo Berkana', fn: () => this.intoBerkana(ev) },
        { label: 'Stay in Feo Jera after all', fn: () => this.finish(true) },
      ]) : this.say(T, no, [{ label: 'Continue', fn: () => this.finish(true) }])) },
      { label: 'See them off', fn: () => this.finish(true) },
    ]);
  }
  // Into Feo Berkana with the expedition: the event is not over (game.js enterBerkana keeps it waiting, and
  // leaveBerkana settles it).
  intoBerkana(ev) {
    const g = this.g, S = g.S;
    g.ui.closeScene();
    this.clearActors();
    this.active = null;
    g.mode = 'explore';
    if (g.live?.run?.ev.id === ev.id) g.live.stop();
    delete S.eventJoin?.[ev.id];
    g.enterBerkana(ev);
  }
  // The royal capital, night of day 57 (volume 5): Sebas Tian, Climb and Brain Unglaus break into an Eight Fingers
  // brothel. With Brain travelling with you, he asks you to come; otherwise you see them go in, and can follow.
  s_brain_raid(ev) {
    const g = this.g, S = g.S, withBrain = !!S.npcs.brain?.inParty;
    const P = g.player.body.pos, ahead = { x: P.x + Math.sin(g.player.yaw) * 8, z: P.z + Math.cos(g.player.yaw) * 8 };
    if (!withBrain) this.actor('brain', ahead, 0, { dist: 6 });
    this.actor('climb', ahead, withBrain ? 0 : 1, { dist: 6, name: 'Climb' });
    this.actor('sebas', ahead, withBrain ? 1 : 2, { dist: 7, name: 'Sebas Tian' });
    const goIn = { label: withBrain ? 'Go in with them' : 'Follow them in', fight: true, fn: () => this.fight({
      enemies: [unitFromMonster('merc_captain', 'enemy', { name: 'Brothel Guard Captain' }), unitFromMonster('mercenary', 'enemy', { name: 'Eight Fingers Guard' }), unitFromMonster('mercenary', 'enemy', { name: 'Eight Fingers Guard' }), unitFromMonster('bandit', 'enemy', { name: 'Eight Fingers Thug' })],
      title: 'The Eight Fingers\' brothel', canFlee: true, meta: { lethal: false },
    }, (res) => {
      if (res.state === 'victory') {
        g.setFlag('raid.joined', 1); CH.addKarma(S.player, 25);
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', 2);
        this.say('Downstairs', `The guards are down. Somewhere below, the old butler's footsteps go on, unhurried, through doors that do not stay shut, and then there are women being carried up into the air, thin as sticks, blinking at the lamps. Climb is shaking, and trying not to show it.${withBrain ? ' Brain wipes his katana and says nothing for a long time. "Gazef would have come," he says at last.' : ' Brain Unglaus looks at you over the boy\'s head, and nods once.'}`, [{ label: 'Continue', fn: () => this.finish(true) }]);
      } else this.say('Out in the street', 'You end up out in the street with your ears ringing. The others go on without you, and by the time you are on your feet it is over.', [{ label: 'Continue', fn: () => this.finish(true) }]);
    }) };
    this.say('A door in the capital',
      withBrain ? 'Brain Unglaus finds you at dusk. "Gazef\'s boy, Climb, and an old butler called Sebas are going into an Eight Fingers brothel tonight. There are women in there they buy and use up and throw away." He touches his katana. "I\'m going. Coming?"\n\nAt the end of the alley a young man in a soldier\'s coat and an old man in a butler\'s black are already waiting at a heavy door.'
        : 'At the end of an alley in the capital, three men are standing at a heavy door with no sign over it: a young man in a soldier\'s coat, an old man in a butler\'s black with a white beard and very straight shoulders, and a swordsman you know: Brain Unglaus. The old man knocks once, politely. Then the door is not there any more.',
      [goIn, { label: withBrain ? 'Let him go without you' : 'Keep walking', fn: () => this.finish(true) }]);
  }
  // The royal capital, the Six Arms night (sim/director.js six_arms): Sebas has gone into the warehouse for Tuare. Out
  // in the lane, a girl in a maid's dress runs at Climb crying for help, and Zero, the leader of Six Arms, waits behind
  // her. Three ways to take part: go for the girl with Climb and Lockmeier (she is Succulent), stand against Zero (with
  // Brain, if he is here), or go into the warehouse behind Sebas and see what he does to the four inside. Whatever you
  // choose, the night goes on around you afterwards (sim/live_events.js six_arms): Sebas walks out with Tuare and
  // kills Zero with one blow.
  s_six_arms(ev) {
    const g = this.g, S = g.S, withBrain = !!S.npcs.brain?.inParty;
    const brainHere = !withBrain && !g.flag('brain.dead') && (S.npcs.brain ? S.npcs.brain.alive : true); // as in the story
    const lane = { x: 113, z: 198 };
    const succ = this.actor('succulent', lane, 0, { name: 'A girl in a maid\'s dress' });
    const zero = this.actor('zero', lane, 1, { name: 'Zero' });
    this.actor('climb', lane, 2, { name: 'Climb' });
    this.actor('lockmeier', lane, 3, { name: 'Lockmeier' });
    if (brainHere) this.actor('brain', lane, 4, { name: 'Brain Unglaus' });
    const done = (title, text) => this.say(title, text, [{ label: 'Continue', fn: () => this.finish(true) }]);
    const joined = (how) => { g.setFlag('sixarms.joined', how); g.setFlag('tuare.met', 1); };
    const brainBy = withBrain || brainHere;
    const goGirl = { label: 'Go for the girl with Climb and Lockmeier', fight: true, fn: () => this.fight({
      enemies: [unitFromMonster('succulent', 'enemy', {}), unitFromMonster('mercenary', 'enemy', { name: 'Eight Fingers Guard' }), unitFromMonster('bandit', 'enemy', { name: 'Eight Fingers Thug' })],
      allies: [unitFromMonster('climb', 'ally', {}), unitFromMonster('lockmeier', 'ally', {})],
      title: 'Succulent, the Phantom Demon', canFlee: true, meta: { lethal: false },
    }, (res) => {
      joined('succulent');
      if (res.state === 'victory') {
        g.setFlag('sixarms.succulent', 'you'); CH.addKarma(S.player, 15); g.factionRep('crown', 8);
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', 1);
        if (succ) { succ.state = 'dead'; succ.pose = 'dead'; }
        done('The girl in the lane', 'The girl\'s face runs off him like water. It is a man in a maid\'s dress with a rapier in his fist, flat on his back in the mud: Succulent, of Six Arms, whose phantoms you have been cutting through. Lockmeier kneels on his chest and ties his thumbs together. "Illusions," the old thief says. "Cheap ones. The real girl is in there with the butler."\n\nClimb is staring at the warehouse. The noise inside has stopped.');
      } else done('The girl in the lane', 'There are three of the girl, then five, then none, and a blade comes out of the empty air. You go down in the mud. When you can see again, Climb and Lockmeier are still on their feet, and still at it.');
    }) };
    const zeroFoe = { label: brainBy ? 'Stand with Brain against Zero' : 'Stand against Zero', fight: true, fn: () => this.fight({
      enemies: [unitFromMonster('zero', 'enemy', {})],
      allies: brainHere ? [unitFromMonster('brain', 'ally', {})] : [],
      title: 'Zero, the Fighting Demon', canFlee: true, meta: { lethal: false },
    }, (res) => {
      joined('zero');
      if (res.state === 'victory') {
        g.setFlag('sixarms.zero', 'you'); CH.addKarma(S.player, 10); g.factionRep('crown', 8);
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', 1);
        if (zero) { zero.state = 'sit'; zero.pose = 'sit'; }
        done('Zero', `Zero goes down on one knee with blood in his mouth, the beasts inked on his arms running with sweat, and laughs. "Not bad. Not bad at all."${brainBy ? ' Brain does not lower his katana. "Stay down," he says.' : ''}\n\nThen the warehouse door opens behind you.`);
      } else done('Zero', `Zero picks you up by the collar and throws you into a wall as if you were a coat.${brainBy ? ' Brain steps between you, and the two of them stand looking at each other, and neither moves.' : ''} Then Zero lets go of the fight altogether and looks past you, at the warehouse door.`);
    }) };
    const goIn = { label: 'Go into the warehouse behind Sebas', fn: () => {
      joined('warehouse');
      g.placePlayer({ x: 131, z: 199 }, Math.PI); // just inside the door, facing them (north)
      g.camera.yaw = 0; g.camera.pitch = 0.3;
      done('The warehouse', 'You slip in at the door behind the old man. Lamps on the crates, four people waiting in the middle of the floor as if for a dance: a man in full armour with a thin blade, a fencer with a rapier, a woman with scimitars hanging in the air around her, and a robed skeleton with lights in its eyes. At the back, tied to a chair, a girl with short brown hair: Tuare.\n\nSebas takes off his gloves, and folds them, and puts them in his pocket.');
    } };
    this.say('A lane in the Warehouse District',
      `${withBrain ? 'Brain Unglaus stands at your shoulder, his hand on his katana. ' : ''}The old butler has gone into the warehouse alone, as the letter told him to. Out here in the lane, under the one lamp, a girl in a maid's dress comes stumbling toward you crying Climb's name: Tuare, or something wearing her face. Lockmeier, the old thief who came with Climb, has his knives out and is not looking at her face at all.\n\nBehind her a big bare-armed man with beasts inked all over his skin cracks his knuckles and smiles: Zero, the leader of Six Arms.${brainHere ? ' Brain Unglaus steps out to meet him.' : ''}`,
      [goGirl, zeroFoe, goIn]);
  }
  // The royal capital, the night of the raids (sim/director.js eight_houses): on Princess Renner's list, the Crown's
  // men and Blue Rose strike eight houses of the Eight Fingers at once. Blue Rose come past and ask for swords. Go with
  // Gagaran and Tia (and meet what is already in their house: Entoma, then Jaldabaoth, then Momon), with Lakyus and
  // Tina, or with a noble's household men; or stay out of it. (The raid, its eight houses, Gagaran and Tia meeting
  // Entoma, Evileye coming to them, Jaldabaoth killing the two, and Momon arriving, are the books'; which houses, the
  // others' fights, and every way you can change it, are this game's.)
  s_eight_houses(ev) {
    const g = this.g, S = g.S;
    const P = g.player.body.pos, ahead = { x: P.x + Math.sin(g.player.yaw) * 8, z: P.z + Math.cos(g.player.yaw) * 8 };
    this.actor('lakyus', ahead, 0, { dist: 6, name: 'Lakyus' });
    this.actor('gagaran', ahead, 1, { dist: 6, name: 'Gagaran' });
    this.actor('tia', ahead, 2, { dist: 6, name: 'Tia' });
    this.actor('tina', ahead, 3, { dist: 7, name: 'Tina' });
    const known = !!(S.npcs.lakyus?.met || S.npcs.lakyus?.mem?.length);
    this.say('Blue Rose, at a run',
      `${known ? 'Lakyus' : 'A woman in white armour with a black sword'} pulls up in the street in front of you, with three of her team behind her: a huge woman with a war pick, and two slim women in dark clothes with the same face.\n\n"You can fight? Then listen." ${known ? 'Lakyus' : 'She'} keeps her voice low. "Tonight the Crown strikes eight houses of the Eight Fingers at once, on a list Her Highness drew up: counting-houses, drug stores, the places they keep what they have stolen. The nobles' men take some. Blue Rose takes the rest. Every sword helps, and the Crown pays for what you do." She glances at the twins. "Evileye has gone ahead to hers already."`,
      [
        { label: 'Go with Gagaran and Tia', fight: true, fn: () => this.houseGagaran() },
        { label: 'Go with Lakyus and Tina', fight: true, fn: () => this.houseLakyus() },
        { label: 'Go with a noble\'s household men', fight: true, fn: () => this.houseSoldiers() },
        { label: 'Stay out of it', fn: () => this.finish(true) },
      ]);
  }
  // Blue Rose as themselves, whether or not you have met them yet (sim/cityfolk.js makes their records in the capital)
  brRec(id) {
    const S = this.g.S, B = TU.BUILDS[id], name = { lakyus: 'Lakyus', gagaran: 'Gagaran', tia: 'Tia', tina: 'Tina', evileye: 'Evileye' }[id];
    return S.npcs[id] || { id, name, sex: 'f', preset: id, look: {}, lvl: B.classes.reduce((s, [, k]) => s + k, 0) };
  }
  brUnits(ids) { return ids.map((id) => TU.unitFor(this.g.S, this.brRec(id), 'ally')); }
  // Out in front of a house of the capital: a few steps from its door, facing it.
  goTo(id) {
    const g = this.g, b = g.world?.plan?.buildings?.[id];
    if (!b || g.city?.region !== 'capital') return;
    const dx = Math.sign(b.door.x - b.inside.x), dz = Math.sign(b.door.z - b.inside.z);
    const x = b.door.x + dx * 3, z = b.door.z + dz * 3;
    this.clearActors();
    g.placePlayer({ x, z }, Math.atan2(-dx, -dz));
    g.camera.yaw = Math.atan2(dx, dz); g.camera.pitch = 0.3;
  }
  houseLakyus() {
    const g = this.g, S = g.S;
    if (!this.dry) this.goTo('cap_house_20');
    this.fight({
      enemies: [unitFromMonster('merc_captain', 'enemy', { name: 'Eight Fingers Captain' }), unitFromMonster('mercenary', 'enemy', { name: 'Eight Fingers Guard' }), unitFromMonster('mercenary', 'enemy', { name: 'Eight Fingers Guard' }), unitFromMonster('bandit', 'enemy', { name: 'Eight Fingers Thug' })],
      allies: this.brUnits(['lakyus', 'tina']),
      title: 'An Eight Fingers house', canFlee: true, meta: { lethal: false },
    }, (res) => {
      g.setFlag('houses.joined', 'lakyus');
      if (res.state !== 'victory') return this.say('An Eight Fingers house', 'You end up sitting against the wall outside with your ears ringing. Lakyus and Tina finish it without you, and Lakyus\'s healing light finds you a little later.', [{ label: 'Continue', fn: () => this.finish(true) }]);
      S.coin = (S.coin || 0) + 150; g.sfx?.('coin');
      g.factionRep('crown', 6); CH.addKarma(S.player, 10);
      for (const id of ['lakyus', 'tina']) if (S.npcs[id]) remember(S.npcs[id], dayOf(S.t), 'Took an Eight Fingers house with us, the night of the raids', { aff: 6, trust: 4 });
      this.say('The strongroom', 'The guards are down. Lakyus kicks in the cellar door and goes down with a light in her hand, and stops on the bottom step.\n\nThe strongroom is empty. The shelves are bare, the chests stand open with their locks torn out, and there are deep scores in the stone floor, like claws, going out through a hole in the far wall that nobody dug with a spade.\n\n"Someone got here first," Tina says. "Something." Lakyus does not answer for a while. "Every house on that list was meant to be full," she says at last. "Every one." She counts coins into your hand without looking at them. (150c, the Crown\'s pay for a house.)', [{ label: 'Continue', fn: () => this.finish(true) }]);
    });
  }
  houseSoldiers() {
    const g = this.g, S = g.S;
    if (!this.dry) this.goTo('cap_house_68');
    this.fight({
      enemies: [unitFromMonster('imp', 'enemy', { lvl: 10 }), unitFromMonster('imp', 'enemy', { lvl: 10 }), unitFromMonster('imp', 'enemy', { lvl: 12 })],
      allies: [unitFromMonster('mercenary', 'ally', { name: 'A noble\'s man-at-arms' }), unitFromMonster('mercenary', 'ally', { name: 'A noble\'s man-at-arms' })],
      title: 'Demons in the counting-house', canFlee: true, meta: { lethal: false },
    }, (res) => {
      g.setFlag('houses.joined', 'soldiers');
      if (res.state !== 'victory') return this.say('The counting-house', 'Claws and fire, and then the street. When you can stand again the soldiers are gone and so are the things with wings, and so is everything that was in the house.', [{ label: 'Continue', fn: () => this.finish(true) }]);
      g.factionRep('crown', 4); CH.addKarma(S.player, 5);
      this.say('The counting-house', 'The noble\'s men go in through a door that is already hanging off its hinges. The guards are inside, all of them, and none of them is going to get up. Three small red things with wings and tails are carrying the strongboxes out through the roof, and they turn round, grinning, when the lamps come in. Then it is a fight.\n\nAfterwards the soldiers stand and stare at what is left of them. "Demons," one says. "In the capital." Another is sick in the gutter. Their sergeant tells them to say nothing to anybody until his lordship has heard, which means, you suspect, that everyone will know by morning.', [{ label: 'Continue', fn: () => this.finish(true) }]);
    });
  }
  // The house Gagaran and Tia take: something is in it already. Entoma, with Evileye come to them; then Jaldabaoth.
  houseGagaran() {
    const g = this.g, S = g.S;
    const fightEntoma = () => this.fight({
      enemies: [unitFromMonster('entoma', 'enemy', {})],
      allies: this.brUnits(['gagaran', 'tia', 'evileye']),
      title: 'Entoma, of the Pleiades', canFlee: true, meta: { lethal: false },
    }, (res) => {
      g.setFlag('houses.joined', 'gagaran');
      if (res.state === 'fled') { g.setFlag('hellfire.seen', 1); return this.say('The street', 'You run. Behind you the street lights up, black and red, all at once, and then it is very quiet.', [{ label: 'Continue', fn: () => this.finish(true) }]); }
      this.hellfire(res.state === 'victory');
    });
    if (this.dry) return fightEntoma();
    this.goTo('cap_house_57');
    this.actor('gagaran', g.player.body.pos, 0, { dist: 3, name: 'Gagaran', fresh: true });
    this.actor('tia', g.player.body.pos, 1, { dist: 3, name: 'Tia', fresh: true });
    this.say('A house in the south lanes', 'The door is open. The lamp inside is still lit. The guards are in the hall, what is left of them, and something small is crouched over one of them making a wet, busy noise.\n\nIt stands up. It is a girl in a maid\'s dress of black and gold, smaller than Tia, with an insect where her face should be. "Ah," says a little girl\'s voice, from somewhere that is not quite her mouth. "More food. And this lot was so stringy."\n\nGagaran hefts her war pick. "Right," she says. Something crackles in the air over your head, and a small figure in a red robe drops into the street beside you: Evileye. "Get back, you two!" she snaps. "That is no maid!"', [
      { label: 'Fight', fight: true, fn: fightEntoma },
      { label: 'Get out of there', fn: () => { g.setFlag('houses.joined', 'gagaran'); g.setFlag('hellfire.seen', 1); this.say('The street', 'You back out of the door and run. Behind you, crystal and insects, Gagaran roaring, and then the whole street lights up black and red at once, and then it is very quiet.', [{ label: 'Continue', fn: () => this.finish(true) }]); } },
    ]);
  }
  hellfire(won) {
    const g = this.g, S = g.S, pc = CH.effAttrs(S.player);
    const p = Math.max(0.05, Math.min(0.9, 0.15 + (pc.dex - 10) * 0.03 + CH.totalLevel(S.player) / 250));
    const first = won ? 'Entoma is down on one knee in the hall. The insect over her face has come half away, and under it there is no face at all; when she speaks again it is in a different, buzzing voice, and she sounds angry for the first time.'
      : 'You are down, but Evileye is not. "Vermin Bane!" The spell rolls down the hall like a wave, and the insects round the maid fall out of the air in a rain, and the one over her face peels away, and she staggers.';
    const saved = (how) => {
      g.setFlag('bluerose.saved', how);
      g.setFlag('hellfire.seen', 1);
      CH.addKarma(S.player, 30); g.factionRep('crown', 10);
      for (const c of g.partyChars()) CH.addDeed(c, 'protected', 2);
      for (const [id, aff] of [['gagaran', 25], ['tia', 25], ['evileye', 10], ['lakyus', 15], ['tina', 12]]) if (S.npcs[id]) remember(S.npcs[id], dayOf(S.t), id === 'gagaran' || id === 'tia' ? 'Pulled me out of Jaldabaoth\'s fire. I\'d be dead.' : 'Saved Gagaran and Tia from Jaldabaoth\'s fire', { aff, trust: 10 });
      if (NZ.naz(S).stance === 'servant') NZ.addFavor(S, -8);
    };
    const died = () => g.setFlag('hellfire.seen', 1);
    const party = (k) => { for (const c of g.partyChars()) c.hp = Math.max(1, Math.round(c.hp * k)); };
    this.say('Jaldabaoth', `${first}\n\nThen the hall goes very hot and very still. A man in a red suit and a pale mask is standing in the doorway as if he had always been standing there, a silver tail curling behind him.\n\n"That will do," he says pleasantly, to the maid. He lifts one gloved hand toward Gagaran and Tia, who are nearest her. "Hellfire Wall."\n\nBlack flame comes up out of the floor in a line and runs at them.`, [
      { label: `Pull them out of its path (${Math.round(p * 100)}%)`, fn: () => {
        if (Math.random() < p) { saved('pulled'); return this.afterWall(true, 'You have Gagaran by the belt and Tia by the collar before you know you have moved, and you throw all three of you through the window. The black flame goes past behind you with a sound like a door slamming, and where it went the floor is glass.'); }
        died(); party(0.6);
        this.afterWall(false, 'You get a hand on Gagaran\'s arm. Then the flame is there, and it throws you across the hall, and you smell your own hair burning. When it sinks, Gagaran and Tia are lying on the floor where they stood, and they are not moving.');
      } },
      { label: 'Throw yourself in front of them', fn: () => {
        saved('shield'); party(0.08);
        this.afterWall(true, 'You step into the flame. It is the worst thing you have ever felt, and it goes on, and on, and then it stops. You are on your knees on a floor turned to glass, smoking, alive. Behind you Gagaran is swearing in a steady, wondering voice, and Tia has hold of the back of your coat.');
      } },
      { label: 'Get clear yourself', fn: () => { died(); this.afterWall(false, 'You throw yourself aside. Gagaran gets her war pick up. Tia does not have time to. When the flame sinks they are lying on the floor where they stood, and they are not moving.'); } },
    ]);
  }
  afterWall(alive, text) {
    const g = this.g, S = g.S;
    const momon = (head) => this.say('Momon', `${head}Something black drops out of the night and lands in the street outside so hard the cobbles crack: a warrior in black full plate with a red cloak and a greatsword in each hand.\n\n"Momon," he says, "of E-Rantel." He looks at the demon, and at Evileye, small and furious in the doorway between them. "Are you hurt?"\n\nEvileye stares up at him and does not answer at all.\n\nWhat follows goes down the street and through two walls, and you see very little of it. Then Jaldabaoth is standing on a roof with the maid in his arms. "Momon. I shall remember the name," he says, and is gone.\n\n${alive ? 'Gagaran sits down in the road, hard. "Well," she says. "That was a night." Tia sits down beside her and says nothing at all, and does not let go of her sister\'s sleeve when Tina comes running.' : 'Evileye kneels between Gagaran and Tia. "Help me carry them," she says, and her voice is not steady. "Lakyus can bring them back. She can. She has to."'}`, [{ label: 'Continue', fn: () => this.finish(true) }]);
    const jal = () => [unitFromMonster('jaldabaoth', 'enemy')];
    const opts = [
      { label: 'Stand with Evileye against him', fight: true, fn: () => this.fight({
        enemies: jal(), allies: this.brUnits(alive ? ['evileye', 'gagaran', 'tia'] : ['evileye']), title: 'Jaldabaoth', canFlee: true, meta: { lethal: false },
      }, (res) => {
        if (res.state === 'victory') {
          g.setFlag('jaldabaoth.house', 'beaten'); CH.addKarma(S.player, 20); g.factionRep('crown', 10);
          return momon('The mask has a crack across it. Jaldabaoth looks at it, and at you, for a long moment. "Remarkable," he says. "Truly." He does not seem to be in any hurry to leave all the same.\n\n');
        }
        momon(res.state === 'fled' ? 'You fall back down the street, and he lets you. ' : 'He puts you down without seeming to try. Evileye stands over you with her hands full of crystal and her small back very straight. ');
      }) },
      { label: 'Hold on until help comes', fn: () => momon('Evileye throws everything she has, and you throw everything you have, and none of it matters. He is only playing. ') },
    ];
    if (NZ.friendly(S)) opts.push({ label: 'Step back, as he plainly wishes', fn: () => momon('The mask turns to you for a moment. "One of ours, I think," he says, very quietly, so that only you hear. "Then stand aside, and look frightened." You do. ') });
    this.say('Jaldabaoth', `${text}\n\n"Hm," says Jaldabaoth, looking at you. "${alive ? 'Interesting.' : 'There.'}" Evileye is up, between him and everyone else, with crystal growing in her hands. "${alive ? 'Get them out of here' : 'Get out of here'}," she says over her shoulder. "I will hold him."`, opts);
  }
  // Arwintar, the morning the workers set out (sim/director.js workers_leave): outside the Singing Apple Pavilion,
  // Foresight among them. Warn them off (a check: what you know of the Tomb helps; a servant of the Tomb who warns
  // them pays for it in its regard), pay them more than the noble does if you still can, ride out with them, or let
  // them go. (This game's; the story has them go.)
  s_workers_leave(ev) {
    const g = this.g, S = g.S, here = RAID.foresightHere(S), h = g.foresightHire();
    const done = (title, text) => this.say(title, text, [{ label: 'Continue', fn: () => this.finish(true) }]);
    if (!here.includes('hekkeran')) return done('Outside the Pavilion', 'The worker teams finish loading their horses, and go.');
    const N = NZ.naz(S), knows = !!(N.met || N.stance || S.flags['nazarick.seen']);
    const pc = CH.effAttrs(S.player), hek = S.npcs.hekkeran;
    const p = Math.max(0.05, Math.min(0.9, 0.12 + (pc.cha - 10) * 0.03 + (S.player.skills?.persuasion || 0) / 200 + (knows ? 0.2 : 0) + (hek?.aff || 0) / 300 + (S.npcs.arche?.met ? 0.05 : 0)));
    const warned = { label: `Warn them: the tomb is a death trap (${Math.round(p * 100)}%)`, fn: () => {
      CH.raiseSkill(S.player, 'persuasion', 3);
      if (Math.random() < p) {
        g.setFlag('foresight.stopped', S.t);
        for (const id of RAID.FORESIGHT_IDS) if (S.npcs[id]) remember(S.npcs[id], dayOf(S.t), 'Talked us out of the noble\'s tomb job, the morning we were to ride', { aff: 10, trust: 10 });
        const tomb = N.stance === 'servant' ? '\n\nSomewhere, you are quite sure, someone heard you say it. (Favour with Nazarick: -10.)' : '';
        if (N.stance === 'servant') NZ.addFavor(S, -10);
        return done('Outside the Pavilion', `${knows ? 'You tell them what you know of the white tomb on the grassland: what lives under it, what keeps its door, what happened to the last people who went too near. You do not have to make any of it up.' : 'You tell them it is a trap: a tomb nobody has heard of, a noble paying in advance, more teams than any tomb needs. Somebody wants them to go in, and does not care if they come out.'}\n\nHekkeran listens, and stops grinning. Imina looks at him. Roberdyck looks at the sky. Arche looks at the ground, and her hands are shaking.\n\n"The advance goes back," Hekkeran says at last. "All of it. We'll find another job." He claps you on the shoulder. "If you're wrong, you owe us a drink. A big one."\n\nGringham laughs at them all the way to the gate.${tomb}`);
      }
      remember(hek, dayOf(S.t), 'Tried to talk us out of the tomb job', { aff: 2 });
      this.say('Outside the Pavilion', '"I hear you," Hekkeran says, and you can see that he does. "But the advance is spent, and a worker who breaks a contract with a noble doesn\'t get another one." He glances at Arche. "And some of us need this one more than the rest."\n\nArche does not look up.', [
        { label: 'Ride out with them', fn: () => ride() },
        { label: 'Let them go', fn: () => this.finish(true) },
      ]);
    } };
    const ride = () => {
      g.setFlag('workers.joined', S.t);
      for (const id of RAID.FORESIGHT_IDS) if (S.npcs[id]) remember(S.npcs[id], dayOf(S.t), 'Rode out with us on the tomb job', { aff: 5, trust: 5 });
      this.finish(true);
      g.rideWithWorkers();
    };
    const opts = [warned];
    if (h) opts.push({ label: `Pay them more than the noble does (${fmtCoins(h.price)})`, fn: () => {
      const err = g.hireForesight();
      if (err) return this.say('Hekkeran Termite', err, [warned, { label: 'Ride out with them', fn: () => ride() }, { label: 'Let them go', fn: () => this.finish(true) }]);
      done('Outside the Pavilion', '"Now? Here, in the street?" Hekkeran looks at the purse, and at Gringham, and at Arche, and laughs out loud. "Done. His lordship can have his advance back. There are plenty of teams." He takes the gold. "Whatever this job of yours is, I hope it isn\'t a tomb."');
    } });
    opts.push({ label: 'Ride out with them to the tomb', fn: () => ride() }, { label: 'Let them go', fn: () => this.finish(true) });
    this.say('Outside the Singing Apple Pavilion', `The street outside the Pavilion is full of horses and packs and people who fight for money: the teams the noble hired. Gringham of Heavy Masher, loud and huge in his plate; Erya Uzruth of Tenmu, with his nose in the air; old Parpatra Ogrion of Dragon Hunt, leaning on his spear. And Foresight, checking their straps: Hekkeran, Imina, Roberdyck, and Arche, very quiet.\n\n"Morning!" Hekkeran raises a hand to you. "Come to see us off? We're going to be rich."\n\n(Keep Foresight off the job, and they live; but they will only ever join your guild if you save their lives, on the night they go in.)`, opts);
  }
  // The night the workers go into the Tomb (sim/director.js workers_raid), at the mausoleum's doors. Go down with them
  // (game/raid.js: the Amphitheatre and its master), go down with Lupusregina to watch if you serve the Tomb, or stay
  // up top with Parpatra's team, who wait for a second way in. And if you are the Tomb's own servant, you can stand in the
  // doors first and tell them all to turn back (workersTurn), once. said: what has just been said, in place of the scene's
  // own opening (you tried, and they are going in all the same).
  s_workers_raid(ev, said = null) {
    const g = this.g, S = g.S, here = RAID.foresightGoing(S), servant = NZ.naz(S).stance === 'servant' || NZ.ringBearer(S), joined = !!g.flag('workers.joined') && here.length;
    if (S.t > (g.live?.run?.ev.id === ev.id ? g.live.run.t0 : ev.t) + 15 * 60) return this.workersLate(ev, here, servant);
    // stay up top: Dragon Hunt look for a second way in, and what comes out to them is played out on the grass
    // (sim/live_events.js workers_raid, game/dragonhunt.js)
    const stay = { label: joined ? 'Stay up top with Parpatra\'s team' : 'Keep back, and watch the doors', fn: () => this.say('The doors', 'The torches go down the stair one by one, and the black doors stand open behind them. Parpatra\'s Dragon Hunt spread out across the grass with lanterns, looking for a second way in.', [{ label: 'Continue', fn: () => this.finish(true) }]) };
    const opts = [];
    if (RAID.serves(S) && !g.flag('workers.asked')) opts.push({ label: 'Stand in the doors, and tell them all to turn back', fn: () => this.workersTurn(ev, here) });
    if (servant) opts.push({ label: 'Go down with Lupusregina, to watch from the guild\'s box', fn: () => this.intoTomb(ev, 'raidwatch') });
    opts.push({ label: joined ? 'Go down with Foresight' : 'Follow the workers down the stair', fn: () => this.intoTomb(ev, 'raid') }, stay);
    if (said) return this.say('The doors of the mausoleum', said, opts);
    if (!here.length) return this.say('The doors of the mausoleum', `The black doors of the mausoleum stand open on a broad stair going down into the dark. The workers file in two by two with their torches: Gringham and Heavy Masher, then Erya Uzruth and his three elves. Foresight are not with them. Up on the grass, Parpatra's old team light their lanterns to look for another way in.${servant ? '\n\nSomething in the dark by the wall giggles. Lupusregina is sitting on it, swinging her heels. "There you are! Come and watch from the box!"' : ''}`, opts);
    const lupus = servant ? '\n\nSomething in the dark by the wall giggles. Lupusregina is sitting on it, swinging her heels. "There you are! The master\'s going to see the brave ones himself, down in the Amphitheatre. Come and watch from the box! Or go down with them, if you want to see it from the sand. Your choice!"' : '';
    this.say('The doors of the mausoleum', `The black doors of the mausoleum stand open on a broad stair going down into the dark. ${joined ? 'Hekkeran looks back at you from the top step, torch in hand. "Coming? Stay behind Roberdyck. If anything shines, don\'t touch it."' : 'The workers file in two by two with their torches: Heavy Masher, Tenmu, and last of all Foresight, from Arwintar.'} Up on the grass, Parpatra's old team light their lanterns to look for another way in.${lupus}`, opts);
  }
  // You serve the Tomb, and want them gone from its door before its master has to see to them (the owner's rule: they
  // hardly ever listen). One try: warn them, or frighten them. Most of those who listen just go; a few would rather
  // fight you than lose the job. Win, and they all back off; lose, and they go in.
  workersTurn(ev, here) {
    const g = this.g, S = g.S, pc = CH.effAttrs(S.player), clamp = (v, hi) => Math.max(0.03, Math.min(hi, v));
    const warn = clamp(0.03 + (pc.cha - 10) * 0.002 + (S.player.skills?.persuasion || 0) / 2000, 0.15), scare = clamp(0.03 + (pc.str - 10) * 0.002, 0.12);
    const hek = here.includes('hekkeran');
    const ask = (p, how) => {
      g.setFlag('workers.asked', S.t);
      if (how === 'warn') CH.raiseSkill(S.player, 'persuasion', 3);
      if (Math.random() < p) return this.workersUpset(ev, here, how);
      this.s_workers_raid(ev, `${how === 'warn' ? 'You tell them what lives down there, and how many of it there are, and what became of the last people who came this near. You do not have to make any of it up.' : 'You tell them what will happen to the first one through this door, and you let them have a good look at who is telling them.'}\n\nFor a moment there is only the hiss of the torches. Then Gringham laughs, and it goes down the column from man to man. "Half the gold in it for us if we go home, is that it?" he says. "And the other half for you! Out of the way, friend." A big shoulder moves you off the step, not roughly.${hek ? '\n\nHekkeran looks at you a moment longer than the others do. "We took the money," he says, as if he were sorry about it.' : ''}\n\n(They will not listen. They are going in.)`);
    };
    this.say('The doors of the mausoleum', `You go up the steps ahead of them, and turn round in the open doors with the dark at your back, and put your arms out. The column stops. Torches, and faces over them, and none of the faces friendly.\n\n"What's this?" says Gringham.\n\n(They have been paid to be here, and they do not know you serve this house. It is not likely that they will listen. You can try once.)`, [
      { label: `Warn them what lives down there (Charisma and Persuasion: ${Math.round(warn * 100)}%)`, fn: () => ask(warn, 'warn') },
      { label: `Frighten them off (Strength: ${Math.round(scare * 100)}%)`, fn: () => ask(scare, 'scare') },
      { label: 'Think better of it', fn: () => this.s_workers_raid(ev) },
    ]);
  }
  // They are listening, all but the ones with the most to lose by it
  workersUpset(ev, here, how) {
    const g = this.g, S = g.S;
    const foes = () => ['gringham', 'erya', 'hm2', 'hm3'].map((k) => { const u = RAID.teamUnit(k, 'enemy'), e = g.live?.run?.ev.id === ev.id && g.live.run.actors[k]; if (e) u.ent = e; return u; });
    this.say('The doors of the mausoleum', `${how === 'warn' ? 'You tell them what lives down there, and how many of it there are, and what became of the last people who came this near. You do not have to make any of it up, and perhaps it shows.' : 'You tell them what will happen to the first one through this door, and you let them have a good look at who is telling them.'}\n\nNobody laughs. Somewhere at the back a man lowers his torch. ${here.length ? '"I said it," Imina says into the quiet. "No birds. I said it an hour ago." Hekkeran looks at Arche, and at the dark behind you, and slowly puts his swords away.' : 'Old Parpatra, down on the grass, takes his helmet off and scratches his head. "I did not get this old by not listening," he says.'}\n\n"No." Gringham has not moved. "No! I have spent that advance. I have men to pay." He hefts his mace, and two of his own come up on either side of him. Erya Uzruth is already drawing his sword, and smiling. "One fool on a doorstep," he says. "Allow me."\n\n(Beat them, and everyone goes home. Lose, and they go in.)`, [
      { label: 'Fight them', fight: true, threat: g.threat(foes()), fn: () => this.fight({ enemies: foes(), title: 'At the doors of the mausoleum', canFlee: false, meta: { duel: true, lethal: false, yieldText: 'Gringham\'s mace put you down on the steps of the white tomb. They stepped over you, and went in.' } }, (res) => {
        if (res.state === 'victory') return this.workersTurned(ev, here);
        this.s_workers_raid(ev, `You go down on the steps, and somebody's boot moves you out of the way. "Anyone else?" Gringham asks the grassland at large. Nobody else says anything. One after another they pick their torches up again.${here.length ? '\n\nRoberdyck stops beside you long enough to lay a warm hand on your head. "I am sorry," he says. "You meant it kindly, I think." Then he goes down after the others.' : ''}\n\n(They are going in.)`);
      }) },
      { label: 'Stand aside, and let them in', fn: () => this.s_workers_raid(ev, 'You step down off the doorstep. "I thought so," says Gringham, and spits, and the torches start to move again. Those who had begun to turn round look at each other, and at the gold they have already spent, and fall in at the back.\n\n(They are going in.)') },
    ]);
  }
  // They back off, all of them. Foresight know what they were turned back from, and who did it: they owe you for it as
  // they would for their lives (game/owed.js).
  workersTurned(ev, here) {
    const g = this.g, S = g.S;
    g.setFlag('workers.turned', S.t);
    g.setFlag('dragonhunt.saved', 1); // (Parpatra's, who were to stay on the grass: they go home with the rest)
    CH.addKarma(S.player, 10);
    if (here.length) {
      g.setFlag('foresight.owe', S.t);
      for (const id of here) if (S.npcs[id]) remember(S.npcs[id], dayOf(S.t), 'Stood in the doors of the white tomb, and would not let us go in to die', { aff: 40, trust: 40 });
    }
    const go = () => {
      if (g.live?.run?.ev.id === ev.id) g.live.stop();
      this.finish(true);
      if (here.length) OW.ask(g, 'foresight', { here: true });
    };
    this.say('The doors of the mausoleum', `Gringham sits on the steps with his mace across his knees and gets his breath back. His two men are holding each other up. Erya Uzruth is looking for his sword in the grass, and his elves are watching him look, and not helping.\n\n"All right," Gringham says at last. "All right. It is only money." He gets up. "Heavy Masher! We're going home."\n\nThey go by twos and threes, and then all together, the way people go when nobody wants to be last. The torches get small on the grassland. Behind you, in the dark of the open doors, someone sighs with real disappointment. "They were all ready for them down there, you know," says Lupusregina's voice. "He laughed, though. The master. He said you could have them." The black doors swing shut without a sound.${here.length ? '\n\nFour of the torches have not gone.' : ''}`, [{ label: 'Continue', fn: go }]);
  }
  // Come up to the doors after the workers have gone down (sim/director.js workers_raid late): the doors still stand
  // open, and you can follow them, an hour or more behind.
  workersLate(ev, here, servant) {
    const g = this.g, S = g.S, mins = Math.round((S.t - ev.t) / 60), ago = mins < 90 ? 'an hour' : mins < 150 ? 'two hours' : 'three hours';
    const opts = [];
    if (servant) opts.push({ label: 'Go down with Lupusregina, to watch from the guild\'s box', fn: () => this.intoTomb(ev, 'raidwatch') });
    opts.push({ label: 'Follow the workers down the stair', fn: () => { g.setFlag('workers.late', S.t); this.intoTomb(ev, 'raid'); } },
      { label: 'Leave it', fn: () => this.say('The doors', 'You leave the doors standing open on the dark, and walk away across the grass. Nothing follows you.', [{ label: 'Continue', fn: () => this.finish(true) }]) });
    this.say('The doors of the mausoleum', `You come up to the white tomb late. The black doors of the mausoleum stand open on the broad stair going down, and the workers went down it ${ago} ago: three skeletons lie broken on the steps, and the smoke of their torches still hangs in the stairwell. ${here.length ? 'Foresight went with them.' : 'Foresight were not with them.'} Out on the grass, a few lanterns lie where somebody set them down, still burning, and nobody is beside them.${servant ? '\n\nSomething in the dark by the wall giggles. Lupusregina is sitting on it, swinging her heels. "You\'re late! They haven\'t got to the good part yet. Come and watch from the box!"' : ''}\n\n(The doors stand open until half past one.)`, opts);
  }
  // Into the Tomb, out of the night on the grass: the event is not over (game.js enterTomb keeps it waiting, and
  // leaveTomb settles it).
  intoTomb(ev, why) {
    const g = this.g, S = g.S;
    g.ui.closeScene();
    this.clearActors();
    this.active = null;
    g.mode = 'explore';
    if (g.live?.run?.ev.id === ev.id) g.live.stop();
    delete S.eventJoin?.[ev.id];
    g.enterTomb(why, '', null, ev);
  }
  // ------------------------------------------------------------------ Carne, day 155 (sim/director.js carne_third)
  // The Third Battle of Carne Village: Prince Barbro's army at the south gate. Go out and hold it with the villagers
  // (and Enri's goblins, if she has them) until the horn is answered (rpg/war.js STORY carne_third, a field battle);
  // watch from the palisade; or go. What answers the horn: the Goblin General's army (the story), the troop she should
  // have had (she never blew the first horn), or nothing (no Enri). Without the army, Carne stands only if you hold.
  s_carne_third(ev) {
    const g = this.g, S = g.S, C = PLACES.carne, gate = { x: C.x, z: C.z + 60 };
    const why = ev?.needs?.(g) || null, horn = !why ? 'army' : why === 'no_troop' ? 'troop' : null;
    for (let i = 0; i < 3; i++) this.actor('soldier', gate, i, { dist: 14 });
    const troop = g.flag('carne.goblins') && g.S.npcs.carne_goblin_0?.alive !== false;
    const intro = `Prince Barbro's army is drawn up on the south road under the royal banner: thousands of men, the prince's own knights at the front, levies behind them as far as you can see. A herald has ordered Carne to open its gate in the name of the Crown, and Carne has refused. Now the soldiers are coming round both sides of the palisade.\n\n`
      + (horn === 'army' ? 'Enri Emmot stands inside the south gate with an old horn in her hands: the second of the two the Sorcerer King gave her. Her goblins stand around her. Nobody says anything.'
        : horn === 'troop' ? 'Enri Emmot stands inside the south gate with a horn in her hands. She has never blown it. Nobody in Carne knows what it will bring.'
          : 'There is nobody at Carne to blow a horn now. The villagers have their bows' + (troop ? ', and the goblins their axes' : '') + ', and that is all.');
    const threat = g.warThreat('carne_third', { horn });
    this.say('The Third Battle of Carne Village', intro, [
      { label: 'Go out of the south gate and fight', fight: true, threat, fn: () => this.carneThirdFight(horn) },
      { label: 'Watch from the palisade', fn: () => this.carneThirdEnd(horn, null) },
      { label: 'Get away from here', fn: () => { if (horn !== 'army') g.journal('You left Carne to Prince Barbro\'s men.'); this.finish(true); } },
    ]);
  }
  carneThirdFight(horn) {
    const g = this.g, S = g.S;
    if (this.dry) return; // (sized up already: the danger is the war's own, warThreat)
    this.clearActors();
    // the soldiers and the people of the gate drawn while it came: the battle has its own (rpg/war.js)
    const R = g.live?.run;
    if (R?.ev?.id === 'carne_third') for (const [k, e] of Object.entries(R.actors)) { g.entities.remove(e); delete R.actors[k]; }
    g.ui.closeScene();
    g.mode = 'explore';
    g.startWarBattle('carne_third', { horn, onEnd: (res) => {
      g.mode = 'scene';
      const won = res.state === 'victory';
      if (won || horn === 'army') {
        if (won) {
          CH.addKarma(S.player, 30); g.factionRep('carne', 30);
          for (const id of ['enri', 'nemu', 'carne_chief', 'carne_goblin_0', 'carne_goblin_1', 'nfirea']) { const n = g.npc(id); if (n?.alive) remember(n, dayOf(S.t), 'You stood at the south gate when Prince Barbro came', { aff: 30, trust: 25 }); }
          for (const c of g.partyChars()) CH.addDeed(c, 'protected', 3);
          g.chronicle(`At the Third Battle of Carne Village, ${S.player.name} went out of the south gate with the villagers and held it against Prince Barbro's men.`, 'carne', { seen: true, id: 'carne_third_fought' });
        }
        if (horn !== 'army') g.setFlag('carne.held', 1);
      }
      this.carneThirdEnd(horn, res.state);
    } });
  }
  // How it ends: the army routs the prince (the story), or the gate holds or falls. fought: the battle's state, or null.
  carneThirdEnd(horn, fought) {
    const g = this.g, S = g.S;
    this.clearActors();
    const done = [{ label: 'Continue', fn: () => this.finish(true) }];
    if (horn !== 'army') {
      if (fought === 'victory') return this.say('Carne holds', `By noon the prince has had enough. His men fall back down the road toward E-Rantel, banner and all, leaving their dead in front of the gate. ${horn === 'troop' ? 'The goblins of the horn whoop after them. ' : ''}Behind you, somebody inside the palisade starts to laugh, and then everyone is laughing and crying at once. Carne still stands.`, done);
      return this.say('Carne falls', `${fought ? 'There are too many of them. You are carried back from the gate, and the prince\'s men pour in past you.' : 'From the palisade you watch the gate give way.'} By evening the stores are empty, the animals driven off, and smoke goes up from the barns. The soldiers march back toward E-Rantel singing.`, done);
    }
    const text = (fought === 'victory' ? 'You hold the gate until the horn sounds. ' : fought ? 'You are driven back to the gate, and then the horn sounds. ' : 'From the palisade you see Enri lift the horn to her lips. ')
      + 'It is a long, low note that you feel in your teeth, and the ground behind the village fills with goblins: heavy infantry in plate, archers and mages and priests, beast riders sweeping round the flanks, and among them goblins in red caps who move like something else entirely. Five thousand of them, in ranks, under banners.\n\n'
      + 'Prince Barbro\'s army does not so much break as evaporate. The Redcaps go after the men who run, and do not come back until there is nobody left to go after.';
    this.say('The Goblin General\'s army', text, [
      { label: 'Look for the prince', fn: () => this.carneBarbro() },
      { label: 'Go back inside the gate', fn: () => this.finish(true) },
    ]);
  }
  // Prince Barbro runs for the trees with a handful of riders; Lupusregina Beta is waiting there (the story's: she takes
  // him). What she says is this game's.
  carneBarbro() {
    const g = this.g, S = g.S, C = PLACES.carne;
    this.actor('lupusregina', { x: C.x + 30, z: C.z - 30 }, 0, { dist: 6 });
    const servant = S.naz?.stance === 'servant';
    this.say('Prince Barbro',
      'You find the prince\'s horse first, dead at the edge of the forest, and then the prince, on his knees in the grass, his fine helmet gone. A red-haired maid in a black and white habit is standing over him, leaning on a great holy symbol as though it were a walking stick.\n\n'
      + (servant ? '"Oh, it\'s you!" Lupusregina Beta beams at you. "You can tell the master you saw me do my job, then. Every bit of it. Run along, there\'s a good servant."'
        : '"Ah-ah." Lupusregina Beta wags a finger at you without looking round. "This one\'s spoken for. Off you go, now." She smiles. The prince starts to cry.'),
      [{ label: 'Leave him to her', fn: () => { S.flags['barbro.seen'] = S.t; this.finish(true); } }]);
  }

  // ------------------------------------------------------------------ the north of the Holy Kingdom (world/roble.js)
  // The night the Great Wall falls (sim/director.js holy_wall). What anyone says, and the yard, are this game's.
  s_holy_wall() {
    const g = this.g;
    this.actor('wall_soldier', { x: 184, z: 100 }, 0, { dist: 10 });
    this.actor('wall_soldier', { x: 184, z: 100 }, 1, { dist: 10 });
    const threat = g.warThreat('holy_wall');
    this.say('The Great Wall falls', 'Three hours before dawn the horns start, and they do not stop. Fire runs along the top of the Great Wall from the north, tower after tower, faster than any army could climb. The hill tribes are on the Wall. Somewhere up there, at the main gate, something has broken it open as if it were made of straw.\n\nThe captain of this stretch is shouting his men down off the walk. "We cannot hold the Wall. We can hold the yard. Anyone with a weapon, to the gate! Give them time to get down!"',
      [
        { label: 'Go down into the gate yard and hold it', fight: true, threat, fn: () => this.holyWallFight() },
        { label: 'Run west, now, while you can', fn: () => this.holyWallEnd(null) },
      ]);
  }
  holyWallFight() {
    const g = this.g, S = g.S;
    if (this.dry) return;
    this.clearActors();
    g.ui.closeScene();
    g.mode = 'explore';
    g.startWarBattle('holy_wall', { onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        g.setFlag('holy.wall_held', 1);
        CH.addKarma(S.player, 20); g.factionRep('holy', 12);
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', 2);
        for (const id of ['rn_wallcap', 'rn_wall_0', 'rn_wall_1', 'rn_wall_2', 'rn_wall_3', 'rn_wallquarter']) { const n = g.npc(id); if (n?.alive) remember(n, dayOf(S.t), 'You held the gate yard with us the night the Wall fell', { aff: 30, trust: 25 }); }
      }
      this.holyWallEnd(res.state);
    } });
  }
  holyWallEnd(fought) {
    const g = this.g;
    this.clearActors();
    const away = () => { this.finish(true); g.placePlayer({ x: 52, z: 82 }, Math.PI / 2); };
    if (fought === 'victory') return this.say('The gate yard holds', 'You hold the yard until the last man is down off the Wall, and then you fall back together, step by step, through the burning barracks and out into the dark. Behind you the gate and the Wall go up in flames. Nobody follows you far: there is too much to loot.\n\nBy dawn you are in the hills west of Varrow with the garrison of this stretch of the Wall, all of them, and the captain will not stop shaking your hand.', [{ label: 'Continue', fn: away }]);
    this.say('The Wall is lost', `${fought ? 'There are too many of them. The yard breaks, and the garrison with it; you get out through the barracks with the fire at your back.' : 'You go west without looking back. Behind you the yard is full of fighting, and then it is not.'} By dawn you are in the hills west of Varrow with a handful of soldiers who got down off the Wall alone. Below you, the hill tribes pour through the gate into the Holy Kingdom.`, [{ label: 'Continue', fn: away }]);
  }
  // The raid on the prison camp (sim/director.js holy_camp). Remedios Custodio and Gustav Montagnes are the books';
  // the night, the camp and every word they say are this game's.
  s_holy_camp() {
    const g = this.g, S = g.S, P = g.player.body.pos, undead = !!RACES[S.player.race]?.undead;
    this.actor('remedios', P, 0, { dist: 3 });
    this.actor('gustav', P, 1, { dist: 3 });
    const threat = g.warThreat('holy_camp');
    const intro = 'A runner finds you in the dark: the liberation army is going for the prison camp north of Varrow tonight. Remedios Custodio is already armed, a white surcoat over silver plate, the holy sword at her hip.\n\n'
      + (undead ? '"You." She looks at you the way she would look at a corpse that had sat up. "I know what you are. Tonight it does not matter. Tonight there are people in pens up there. Fight beside us or get out of my way."'
        : '"There are people in pens up there," she says. "Ours. Children. Tonight they come home." Gustav Montagnes, at her shoulder, adds more quietly: "The war bands keeping it are not many. If we are quick, we lose nobody in the pens. Will you come?"');
    this.say('The raid on the prison camp', intro, [
      { label: 'Go with them', fight: true, threat, fn: () => this.holyCampFight() },
      { label: 'Watch from the hill', fn: () => this.holyCampEnd(null) },
      { label: 'Stay out of it', fn: () => this.finish(true) },
    ]);
  }
  holyCampFight() {
    const g = this.g, S = g.S;
    if (this.dry) return;
    this.clearActors();
    g.ui.closeScene();
    g.mode = 'explore';
    g.startWarBattle('holy_camp', { onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        g.setFlag('holy.camp_you', 1);
        CH.addKarma(S.player, 25); g.factionRep('holy', 12);
        const H = (S.holyFront ||= { won: 0, lost: 0, warWon: 0 }); H.won++; H.warWon++;
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', 3);
        for (const id of ['remedios', 'gustav', 'rn_sergeant', 'rn_priest']) { const n = g.npc(id); if (n?.alive) remember(n, dayOf(S.t), 'You went into the prison camp with us, and nobody in the pens died', { aff: 20, trust: 20 }); }
      }
      this.holyCampEnd(res.state);
    } });
  }
  holyCampEnd(fought) {
    const g = this.g;
    this.clearActors();
    const done = [{ label: 'Continue', fn: () => this.finish(true) }];
    if (fought === 'victory') return this.say('The camp is broken', 'The last of its keepers run for the hills, and the paladins break the pens open with their sword hilts. The people inside come out slowly, as if they do not believe it: farmers from Varrow, mostly, thin and filthy and alive. All of them.\n\nRemedios Custodio stands in the middle of it with her sword still drawn, as if she is waiting for someone else to fight. Gustav takes the count. "Every one," he tells her. She nods once, and only then puts the sword away.', done);
    this.say('The camp is broken', `${fought ? 'You are carried back down the meadow, and the fight goes on without you.' : 'From the hill you watch the torches go up the meadow, and hear the fighting at the gate.'} By dawn the camp is burning and its keepers are gone. The paladins bring the prisoners out of the pens: most of them. Not all. The army buries the rest before it marches.`, done);
  }

  // ------------------------------------------------------------------ the Kingdom's war (sim/director.js)
  // The caravan on the West Road, day 234 (caravan_attacked; the books, volume 14): a noble house's men come out of the
  // trees at a merchant caravan flying the Sorcerer Kingdom's flag. Stand with its guards (rpg/war.js STORY.caravan)
  // and its drivers live; the attack was made all the same, and the war comes. The words are this game's.
  s_caravan_attacked() {
    const g = this.g, P = g.player.body.pos;
    this.actor('knight_kingdom', P, 0, { dist: 8 });
    const threat = g.warThreat('caravan');
    this.say('The caravan on the West Road', 'Riders come out of the trees north of the road, a dozen of them under the colours of some noble house of the Kingdom, and they do not slow down. The caravan master is shouting for the wagons to close up.\n\n"They\'re no robbers," says the guard next to you, white in the face. "That\'s a lord\'s badge. They know whose flag this is. They want it seen."', [
      { label: 'Stand with the caravan', fight: true, threat, fn: () => this.caravanFight() },
      { label: 'Get off the road (it happens without you)', fn: () => this.finish(true) },
    ]);
  }
  caravanFight() {
    const g = this.g, S = g.S;
    if (this.dry) return;
    this.clearActors();
    g.ui.closeScene();
    g.mode = 'explore';
    g.startWarBattle('caravan', { onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        g.setFlag('caravan.saved', 1);
        CH.addKarma(S.player, 10); g.factionRep('erantel', 8);
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', 2);
      }
      this.caravanEnd(res.state);
    } });
  }
  caravanEnd(fought) {
    const done = [{ label: 'Continue', fn: () => this.finish(true) }];
    this.clearActors();
    if (fought === 'victory') return this.say('The caravan', 'The knight goes down, and the rest of them turn their horses and ride for the trees. The drivers come out from under the wagons one by one. Nobody on the caravan is dead.\n\n"They\'ll say we started it," the caravan master says, looking west. "It won\'t matter what anybody says. They did it under that badge, on this road. The Sorcerer King will hear of it by tonight."', done);
    this.say('The caravan', fought ? 'You are dragged clear of the road. When you can see again the riders are gone, and so are the wagons. The drivers are lying where they fell.' : 'From the trees you hear it: shouting, horses, then nothing. When you go back to the road the wagons are gone, and the drivers are lying where they fell.', done);
  }
  // The crossing, day 239 (border_crossing; the books, volume 14: the Sorcerer Kingdom's army crosses before the day it
  // named, and cuts the roads behind it). Where the West Road leaves this map, the Kingdom's border watch at its fire.
  // Serving the Tomb, you may march with the dead (rpg/war.js STORY.crossing_tomb); anyone else may hold the road
  // while the watch gets away (crossing_watch). The watch, the lich's words and the rest are this game's.
  s_border_crossing() {
    const g = this.g, S = g.S, P = g.player.body.pos;
    if (S.naz?.stance === 'servant') {
      this.actor('elder_lich', P, 0, { dist: 6 });
      const threat = g.warThreat('crossing_tomb');
      return this.say('The crossing', 'The dead are on the West Road, rank on rank, walking west in the dark without a sound: skeletons in step, and a Death Knight at their head. An Elder Lich in a black robe turns its burning eyes on you.\n\n"You serve the Tomb," it says. "Our orders: the Kingdom\'s watch at the border sends no word west tonight. You may walk with us."', [
        { label: 'March with them', fight: true, threat, fn: () => this.crossingFight('tomb') },
        { label: 'Stand aside and let them pass', fn: () => this.crossingEnd(null, true) },
      ]);
    }
    this.actor('soldier', P, 0, { dist: 6 });
    const threat = g.warThreat('crossing_watch');
    this.say('The crossing', 'A fire by the road at the border, and the Kingdom\'s watch round it: a handful of men and their horses, a quiet night, the war not to start for days yet. Then the horses start to scream.\n\nDown the road from the east the dead are coming, rank on rank of them, without a sound. The sergeant stares at them, and then at you. "Somebody has to get word to the capital," he says. "Somebody has to."', [
      { label: 'Hold the road while they get away', fight: true, threat, fn: () => this.crossingFight('watch') },
      { label: 'Get off the road (it happens without you)', fn: () => this.crossingEnd(null, false) },
    ]);
  }
  crossingFight(side) {
    const g = this.g, S = g.S;
    if (this.dry) return;
    this.clearActors();
    g.ui.closeScene();
    g.mode = 'explore';
    g.startWarBattle('crossing_' + side, { onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        if (side === 'tomb') { g.setFlag('border.marched', 1); g.factionRep('nazarick', 8); }
        else { g.setFlag('border.watch_saved', 1); CH.addKarma(S.player, 15); g.factionRep('crown', 6); for (const c of g.partyChars()) CH.addDeed(c, 'protected', 2); }
      }
      this.crossingEnd(res.state, side === 'tomb');
    } });
  }
  crossingEnd(fought, tomb) {
    const done = [{ label: 'Continue', fn: () => this.finish(true) }];
    this.clearActors();
    if (tomb) return this.say('The crossing', fought === 'victory' ? 'The watch\'s fire is scattered across the road, and nobody is left to ride west with the news. The dead step over what is left of the watch and walk on into the Kingdom. Behind them the road is quiet.'
      : fought ? 'You are knocked down in the road. The dead walk past you, and over the watch, without slowing. By the time you are up again they are gone west, and nobody got away.'
        : 'You stand aside. The dead walk past you for a long time. Then there is shouting at the border, for a little while, and then nothing.', done);
    if (fought === 'victory') return this.say('The crossing', 'The last of the watch gallop away into the hills to the north while you hold the road, and the dead let you be and walk on west. The sergeant\'s men will live. But the roads to the capital are already the dead\'s: whoever they tell, it will be too late to matter.', done);
    this.say('The crossing', fought ? 'You are knocked down in the road, and the dead walk on over the watch. Nobody gets away to the west.' : 'From the dark you hear it: horses, shouting, and then nothing at all. The dead walk on west down the road.', done);
  }

  // The refugees on the West Road, day 256 (refugee_road; this game's own, after the Kingdom's fall): a column of its
  // people set on by a dead lord's men turned robber. Break them (rpg/war.js STORY.refugees) and the column gets through.
  s_refugee_road() {
    const g = this.g, P = g.player.body.pos;
    this.actor('merc_captain', P, 0, { dist: 8 });
    const threat = g.warThreat('refugees');
    this.say('The refugees on the West Road', 'A dozen armed men come up out of the fields south of the road, in the colours of some noble house of the Kingdom that is no more, and spread out round the column. The people of the column are farmers, old men, women with children on their backs. One old soldier steps out in front of them with a rusty spear.\n\n"Their lord died with the Royal Army," a woman behind you says. "They\'ve been following us since the border."', [
      { label: 'Stand with the column', fight: true, threat, fn: () => this.refugeeFight() },
      { label: 'Keep out of it (it happens without you)', fn: () => this.finish(true) },
    ]);
  }
  refugeeFight() {
    const g = this.g, S = g.S;
    if (this.dry) return;
    this.clearActors();
    g.ui.closeScene();
    g.mode = 'explore';
    g.startWarBattle('refugees', { onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        g.setFlag('refugees.safe', 1);
        CH.addKarma(S.player, 15); g.factionRep('erantel', 6);
        for (const c of g.partyChars()) CH.addDeed(c, 'protected', 3);
      }
      this.refugeeEnd(res.state);
    } });
  }
  refugeeEnd(fought) {
    const done = [{ label: 'Continue', fn: () => this.finish(true) }];
    this.clearActors();
    if (fought === 'victory') return this.say('The column', 'The sergeant goes down, and the rest of them scatter into the fields. The column picks up its bundles. The old soldier leans on his spear and looks at you a long while.\n\n"I fought for the King thirty years," he says. "And now I\'m taking my grandchildren to the Sorcerer King\'s city, because it\'s the only place left where men like that get hanged." He shakes his head. "Thank you."', done);
    this.say('The column', fought ? 'You are knocked into the ditch. When you climb out the men are gone and so is the cart, and the column is picking itself up off the road, fewer than it was.' : 'From the field you hear it: shouting, a child crying, then the robbers laughing. When they have gone the column picks itself up and walks on east with nothing.', done);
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
    this.say('You were warned', `${text ? text + ' ' : ''}The air goes cold. Something is standing behind you. You never see what it is.`, [{ label: '...', fn: () => { this.clearActors(); this.active = null; g.ui.closeScene(); g.S.dead = true; g.mode = 'dead'; g.endLifeIf?.('the Great Tomb of Nazarick'); g.ui.showDeath('the Great Tomb of Nazarick'); } }]);
  }
  // ------------------------------------------------------------------ the watch on the Tomb (rpg/nazarick.js WATCH)
  // It comes up out of the grass: shadow demons and an Eight Edge Assassin; after you have beaten that, Narberal
  // Gamma leads it; after that, Shalltear Bloodfallen comes herself; and after her, Albedo, with two Death Knights.
  nazarickWatch() {
    const g = this.g, S = g.S, N = NZ.naz(S), tier = NZ.watchTier(S), W = NZ.WATCH[tier], enemy = N.stance === 'enemy';
    this.active = { id: 'naz_watch' };
    g.mode = 'scene';
    g.input.clearMove();
    const T = PLACES.nazarick, shade = { look: MONSTERS.shadow_demon.look, dist: 3 };
    if (tier === 0) { this.actor('eight_edge', T, 0, { dist: 4 }); this.actor('imp', T, 1, shade); this.actor('imp', T, 2, shade); }
    if (tier === 1) { this.actor('narberal', T, 0, { dist: 5 }); this.actor('eight_edge', T, 1, { dist: 4 }); this.actor('imp', T, 2, shade); }
    if (tier === 2) { this.actor('shalltear_armor', T, 0, { dist: 4 }); this.actor('vampire_bride', T, 1, { dist: 4 }); this.actor('vampire_bride', T, 2, { dist: 4 }); }
    if (tier === 3) { this.actor('albedo_armor', T, 0, { dist: 4 }); this.actor('death_knight', T, 1, { dist: 4.5 }); this.actor('death_knight', T, 2, { dist: 4.5 }); }
    const owed = NZ.audienceOwed(S) && !!N.stance; // an informer: let go from its prison, never heard by its master
    const why = enemy ? 'The Tomb does not warn its enemies twice. ' : owed ? 'The Tomb let you go once, and you came back. ' : N.stance ? 'You were told not to come to the Tomb uninvited. ' : 'You were warned. ';
    const text = [
      `${why}The grass is empty, and then it is not. Your shadow stretches the wrong way across the ground and stands up, and two more stand up with it: demons of living darkness with long white claws. Behind them something unfolds out of the dark, all legs and blades, eight of them, and their edges catch the light.\n\nNothing speaks. They have been told what to do with you.`,
      `${why}A maid in black and white is standing on the tomb's wall with her arms folded, black hair tied back, looking down at you the way you would look at a beetle on a dinner plate.\n\n"This lower lifeform again," says Narberal Gamma of the Pleiades. "The master was too kind to you." Lightning crawls over her fingers. Around you, the shadows stand up.`,
      `${why}The air turns cold and smells of blood. A girl walks out of nothing in plate the colour of fresh blood, white wings folded at her back, a lance twice her height resting on her shoulder and two pale women in white at her heels. She was wearing a ball gown a moment ago; the gown is gone, the armour simply there.\n\n"So you are the one who keeps knocking on our door, de arinsu," says Shalltear Bloodfallen, Guardian of the First, Second and Third Floors. She smiles, and her teeth are not human teeth. "Ainz-sama said I may play with you a little."`,
      `${why}Two knights of black iron come up out of the ground either side of you, taller than any man, each with a flamberge as long as you are and a great shield, and stand there. Between them walks a figure in full plate of black, horned and spiked, a bardiche in its hands. Black wings open behind it.\n\nThe helm turns to you. The voice inside it is a woman's, soft and lovely, and it has no warmth in it at all. "Shalltear went home and told everyone how much fun she had. I am Albedo, the Overseer of the Floor Guardians." The bardiche comes down level. "Ainz-sama is too generous with you. I am not."`,
    ][tier];
    const units = () => W.units.map(([mid, lvl, model]) => unitFromMonster(mid, 'enemy', { lvl, model }));
    const alive = NZ.takenAlive(S);
    const note = owed ? '(They would rather see you go than chase you: fleeing the fight is easier than usual. If they take you, it will be up to the Throne Room: its master has judged you, but never heard what you want from the Tomb.)'
      : !enemy ? '(They would rather see you go than chase you: fleeing the fight is easier than usual.)'
      : alive ? '(You are the Tomb\'s enemy: you agreed to work against it for Father Anselm. If they take you, it will be down to its prison, to find out who sent you.)'
      : '(They took you alive once, and let you go. They will not do it twice.)';
    this.say(W.title, `${text}\n\n${note}`, [
      { label: 'Fight', threat: g.threat(units()), fight: true, fn: () => this.watchFight(units(), W.title, tier) },
      { label: !enemy ? 'Give yourself up' : alive ? 'Give yourself up (to be taken below and questioned)' : 'Lay down your weapons (this time they kill you)', fn: () => this.watchTaken(false) },
    ]);
  }
  // who: the watch's tier (0–3), or 'lupus' when you went for Lupusregina when she warned you off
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
    // past its watch: the mausoleum's doors are open to you until the watch is back (rpg/invasion.js)
    INV.breach(S, S.t);
    const doors = `\n\n(The way in is open. Until the watch is back, ${INV.BREACH_HOURS} hours from now, the black doors of the mausoleum on the Tomb's surface will give to you. Going down that way is forcing your way in: you will be the Tomb's enemy from then on, and everyone inside will be hostile to you.)`;
    const text = {
      lupus: '"Ow! Ow, ow, ow." Lupusregina is on her back in the grass, laughing so hard she can barely breathe. "You actually hit me! Oh, the master is going to love this." She is on her feet, and then she is simply gone.',
      0: 'The last of the shadows comes apart like smoke, and the thing with eight blades folds itself back into the dark it came out of, hurt. Nothing else moves on the grass.',
      1: 'Narberal Gamma looks at the blood on her sleeve as if she cannot understand what it is. "Impossible. A lower lifeform..." She says one word, [Greater Teleportation], and she is gone. The shadows go with her.',
      2: 'Shalltear Bloodfallen looks down at what you have done to her, and laughs, and then stops laughing. "Ainz-sama said only to look at you, de arinsu," she says, sounding puzzled, and then she comes apart into red dust, and the wind takes her. Her brides scream, and are gone through a Gate.',
      3: 'Albedo stands looking at a dent in Hermes Trismegistus, the black plate she wears, as if it has insulted her personally. "Ainz-sama will want to hear about this from me, not from Shalltear," she says, quite calmly, and the knights sink back into the ground. A Gate opens behind her. She looks at you once more over her shoulder before she steps through, and you will remember that look for a long time.',
    }[who];
    // beating Shalltear is killing her (this game's rule): the Tomb raises her, and comes for you (game.js nazarickFallen)
    if (who === 2) {
      g.nazarickFallen('shalltear');
      g.rumor('tomb_watch_' + S.t, 'somebody fought something out on the grassland west of Carne, at the white tomb. Lights, and screaming that was not human.', 'carne');
      return this.say('Still standing', `${text}\n\nYou have killed a Guardian of the Great Tomb of Nazarick. Its master can raise the dead. He will raise her, and then the Tomb will come for you.${doors}`, [{ label: 'Continue', fn: () => this.watchEnd() }]);
    }
    const after = r.summoned ? '\n\nThen a voice speaks inside your head, deep and calm, as if from very far below: "Interesting. Come no closer today. You will be sent for."'
      : `\n\nThe Tomb will remember this.${who === NZ.WATCH.length - 1 ? ' It will send her again.' : ' Next time it will send something worse.'}`;
    g.journal(`You beat the watch on the Great Tomb of Nazarick${who === 'lupus' ? ' (Lupusregina Beta)' : who ? ` (${NZ.WATCH[who].title})` : ''}. ${r.summoned ? 'Its master has sent word that you will be sent for.' : who === NZ.WATCH.length - 1 ? 'It will send her again.' : 'It will send something worse next time.'}`, true);
    g.rumor('tomb_watch_' + S.t, 'somebody fought something out on the grassland west of Carne, at the white tomb. Lights, and screaming that was not human.', 'carne');
    this.say('Still standing', text + after + doors, [{ label: 'Continue', fn: () => this.watchEnd() }]);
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
    // carried inside: you wake in a cell of the Ice Prison (game/tomb.js), and what happens next happens there
    if (out === 'prison') {
      g.journal('The watch on the Great Tomb of Nazarick took you alive, and carried you down into its prison.', true);
      this.active = null;
      return g.enterTomb('prison', first);
    }
    if (out === 'audience') {
      S.flags['nazarick.audience'] = S.t; S.flags['nazarick.warned'] ||= S.t;
      g.journal('The watch on the Great Tomb of Nazarick took you alive, and brought you inside.', true);
      this.active = null;
      return g.enterTomb('captive', first);
    }
    // amnesia: he has seen you once, and you refused him
    g.advanceTime(3 * 24 * HOUR);
    const C = PLACES.carne;
    g.placePlayer({ x: C.x + 3, z: C.z + 26 }, Math.PI);
    g.journal('You woke in the grass outside Carne Village. Three days are gone, and you do not remember them.', true);
    this.say('Three days gone', `${first}\n\nYou wake in the grass outside Carne Village with the sun in your eyes. Your things are where they should be. Your head aches.\n\nYou remember walking west across the grassland toward a white tomb. After that, nothing at all. Three days are gone, and you cannot find a single moment of them.\n\n(Somebody in the Tomb took them out of your head. [Control Amnesia] costs its caster a great deal of mana: you were not worth killing, and not worth keeping.)`,
      [{ label: 'Continue', fn: () => this.watchEnd() }]);
  }

  // ------------------------------------------------------------------ the summons: an audience in the throne room
  // Sent for: Lupusregina opens a Gate where you stand, and it brings you out inside the Tomb, in the hall before
  // the Throne Room (game/tomb.js). The audience is held there, in front of the throne.
  nazarickSummons(o = {}) {
    const g = this.g;
    if (o.captive) { this.active = null; return g.enterTomb('captive'); }
    this.active = { id: 'naz_summons' };
    g.mode = 'scene';
    g.input.clearMove();
    this.actor('lupusregina', { x: g.player.body.pos.x + Math.sin(g.player.yaw) * 5, z: g.player.body.pos.z + Math.cos(g.player.yaw) * 5 }, 0, { dist: 3 });
    this.say('A Gate opens',
      `The air in front of you folds into an oval of perfect darkness. A tall maid with red braids steps out of it, smiling.\n\n"There you are! You're wanted. Don't keep him waiting — come along!"\n\nShe takes your arm, and you step through.`,
      [{ label: 'Go with her', fn: () => { this.clearActors(); this.active = null; g.ui.closeScene(); g.enterTomb('summons'); } }]);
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

  // ------------------------------------------------------------------ the story's people, beaten (game.js storyYields)
  // You won, and they are down but alive: what you do with them. One at a time; then the fight's own ending goes on
  // (then). While this is open the scene that held the fight, if any, is still the active one.
  // o (Brain Unglaus where he teaches, game/mentortalk.js): { bout } you beat him there · { asked } you beat him before, and ask him now
  yielded(list, then, o = {}) {
    const g = this.g, mine = !this.active, after = [];
    if (mine) this.active = { id: 'yield' };
    g.mode = 'scene';
    g.input?.clearMove?.();
    const next = () => {
      const mid = list.shift();
      if (mid && this['yield_' + mid]) return this['yield_' + mid](next, after, o);
      g.ui.closeScene();
      if (mine) { this.active = null; g.mode = 'explore'; }
      then?.();
      for (const f of after) f();
      if (g.mode === 'scene' && !this.active) g.mode = 'explore';
    };
    next();
  }
  // into your guild: with you now (if the party has room), or to the guild's house
  // ...or into your lair (rpg/lair.js), if that is what you hold
  joinChoice(id, next, title, call = STORY_RECRUITS[id].name) {
    const g = this.g, S = g.S, room = S.party.length < g.maxParty(), name = STORY_RECRUITS[id].name, lair = !S.guild && LR.holds(S);
    if (S.coopMember?.kind === 'lair') return [{
      label: `Ask your lair leader to recruit ${name}`,
      fn: () => {
        const message = g.coop.guild.propose(id, false, () => {
          if (id !== 'brain') return;
          g.setFlag('brain.beaten', S.t);
          const gi = Q.LOCATIONS.hideout.groups.findIndex(group => group.some(([m]) => m === id));
          if (S.locKilled?.hideout && !S.cleared?.hideout) S.locKilled.hideout = S.locKilled.hideout.filter(i => i !== gi);
        });
        this.say(title, message, [{ label: 'Continue', fn: next }]);
      },
    }];
    const where = lair ? 'lair' : 'guild', home = lair ? LR.LAIRS[S.lair.id].name : `the guild's house, "${S.guild?.name}"`;
    const done = (withYou) => { g.joinStory(id, withYou); this.say(title, withYou ? `${name} falls in beside you.` : `${name} will be waiting at ${home}. (Ask them to come with you there, as you would anyone of the ${where}.)`, [{ label: 'Continue', fn: next }]); };
    return [
      ...(room ? [{ label: `Welcome ${call} into your ${where}, and take them with you`, fn: () => done(true) }] : []),
      { label: `Welcome ${call} into your ${where}, and send them to ${lair ? 'the lair' : 'the guild\'s house'}`, fn: () => done(false) },
    ];
  }
  // the lair the yielded one was beaten in is free to take, with them as your second (rpg/lair.js)
  takeLairWith(id, lid, next, title) {
    const g = this.g, S = g.S, D = LR.LAIRS[lid];
    const can = LR.canClaim(S, lid);
    if (!D || !can.ok) return [];
    return [{ label: `Take ${D.name} for your lair${can.swap ? ` (giving up ${LR.LAIRS[can.swap].name})` : ''}, with ${STORY_RECRUITS[id].name.split(' ')[0]} as your second`, fn: () => { g.claimLair(lid, { story: id }); this.say(title, g.lairClaimText(lid), [{ label: 'Continue', fn: next }]); } }];
  }
  yield_hamsuke(next) {
    const g = this.g, S = g.S, guild = !!S.guild || LR.holds(S) || S.coopMember?.kind === 'lair', T = 'The Wise King of the Forest';
    const W = g.lairSpot('wiseking'), hollow = !!W && Math.hypot(W.x - g.player.body.pos.x, W.z - g.player.body.pos.z) < 40; // beaten in its own hollow
    const kill = { label: 'Kill it', fn: () => {
      g.uniqueKilled('hamsuke');
      this.say(T, 'It does not try to run. When it is over the forest is very quiet, and the things that live in it have heard.', [{ label: 'Continue', fn: next }]);
    } };
    const go = { label: 'Let it go', fn: () => {
      g.setFlag('hamsuke.fled', 1);
      g.chronicle(`${S.player.name} beats the Wise King of the Forest in its hollow and lets it go. It flees deep into the Great Forest, and the forest edge is left without a master.`, 'wiseking', { seen: true });
      g.rumor('hamsuke_fled', 'someone beat the Wise King of the Forest and it ran off into the deep forest. The things at the forest edge are coming out bolder now.', 'carne');
      this.say(T, '"You are merciful, de gozaru! I will not forget it!" The great silver beast scrambles up and is gone into the trees at a speed you would not believe of something that size. Behind it the hollow is empty, and the forest edge has no master any more.', [{ label: 'Continue', fn: next }]);
    } };
    const take = hollow ? this.takeLairWith('hamsuke', 'wiseking', next, T) : [];
    const ask = guild || take.length ? '\n\n"I have never been beaten in two hundred years, and you have beaten me fair and square! Let me serve you, de gozaru! I will be the most loyal retainer that ever lived!"' : '\n\n"Spare me, de gozaru, and I will trouble nobody ever again!"';
    this.say(T, `The great silver beast rolls over onto its back in the trampled ferns, belly up, paws in the air, its scaled tail lying limp.${ask}`,
      [...take, ...(guild ? this.joinChoice('hamsuke', next, T, 'the Wise King, as "Hamsuke",') : []), go, kill]);
  }
  // Brain Unglaus can be beaten, not killed, before the Katze Plains (this game's rule): you let him go, or take him in.
  // Beaten once and not taken in, he can be asked where he teaches from then on (game/mentortalk.js askBrain).
  yield_brain(next, after, o = {}) {
    const g = this.g, S = g.S, guild = !!S.guild || LR.holds(S) || S.coopMember?.kind === 'lair', T = 'Brain Unglaus';
    const back = () => after.push(() => { // he goes on as the story has him: back to his company, while it lasts
      g.setFlag('brain.beaten', S.t);
      const k = S.locKilled?.hideout, gi = Q.LOCATIONS.hideout.groups.findIndex((x) => x.some(([m]) => m === 'brain'));
      if (k && !S.cleared?.hideout) S.locKilled.hideout = k.filter((x) => x !== gi);
    });
    const intro = 'Brain Unglaus is on one knee, his katana point-down in the dirt, breathing hard. He looks up at you, and there is no anger in his face, only a kind of wonder. "So there is someone. Out here. I thought only Stronoff..." He laughs, short and bitter.';
    if (o.bout || o.asked) { // where he teaches: on the hill above the cave, or at Gazef Stronoff's house (his words: data/mentors/fighters.js `join`)
      const W = mentorWords('ja_samurai', S), hill = homeOf(S, 'ja_samurai').key === 'hill';
      const text = `${o.asked ? 'Brain Unglaus gets up, and slides the katana into his belt.' : hill ? 'Brain Unglaus is on one knee, his katana point-down in the grass, breathing hard. He looks up at you, and there is no anger in his face, only a kind of wonder.' : 'Brain Unglaus sits down where he is, all at once, with the katana across his knees, and gets his breath back.'}\n\n"${W.join[o.asked ? 1 : 2]}"`;
      if (!guild) return this.say(T, `${text}\n\n${NEED_HOME}`, [{ label: 'Continue', fn: next }]);
      return this.say(T, text, [...this.joinChoice('brain', next, T),
        { label: 'Not now', fn: () => this.say(T, `"As you like. You know where I am." ${hill ? 'He sits down again with his face to the wind.' : 'He goes to see about supper.'}\n\n(He will come whenever you ask him.)`, [{ label: 'Continue', fn: next }]) }]);
    }
    const later = OVERHAUL ? '\n\n(If you change your mind, ask him up on the hill above this cave, where he practises in the mornings and the evenings. He will come.)' : '';
    const note = OVERHAUL ? '' : '\n\n(You cannot kill Brain Unglaus before the battle on the Katze Plains: before it, he can only be beaten.)';
    // beaten in the Death Contract's own cave: the cave is yours to take for a lair, with him as your second
    const C = g.lairSpot('hideout'), cave = !!C && Math.hypot(C.x - g.player.body.pos.x, C.z - g.player.body.pos.z) < 40;
    const take = cave ? this.takeLairWith('brain', 'hideout', next, T) : [];
    if (take.length) {
      const company = g.lairSurvivors('hideout').length;
      return this.say(T, `${intro}\n\n${company ? 'Around the cave what is left of his company has stopped fighting, and is watching the two of you.' : 'Nobody else is left standing in the cave.'} "This is yours now, isn't it," Brain says. "The cave.${company ? ' Them.' : ''} Me, if you want me. I'll fight for whoever beat me, and I'll watch you, and maybe I'll learn what I couldn't learn alone."${note}`, [
        ...take,
        { label: 'Leave the cave to him', fn: () => { back(); this.say(T, `"...Fair enough." He gets up and sheathes the katana. "Then I'll find out on my own." He walks back into the dark of the cave.${later}`, [{ label: 'Continue', fn: next }]); } },
      ]);
    }
    if (!guild) {
      back();
      return this.say(T, `${intro}\n\n"Go on, then. You've won. But I'm not done. I'm not done with any of it."${note}${OVERHAUL ? `\n\n${NEED_HOME.replace('ask him.', 'ask him, up on the hill above this cave, where he practises in the mornings and the evenings.')}` : ''}`, [{ label: 'Continue', fn: next }]);
    }
    this.say(T, `${intro}\n\n"I want to know how you got that strong. Let me follow you. Your ${S.guild ? 'guild' : 'lair'}, whatever it is: I'll fight for it, and I'll watch you, and maybe I'll learn what I couldn't learn alone."${note}`, [
      ...this.joinChoice('brain', next, T),
      { label: 'Refuse him', fn: () => { back(); this.say(T, `"...Fair enough." He gets up and sheathes the katana. "Then I'll find out on my own." He walks back into the dark.${later}`, [{ label: 'Continue', fn: next }]); } },
    ]);
  }
  // Zenberu Gugu, beaten in single combat (game.js startZenberuDuel). He trusts you more for it, and trusted enough he
  // goes looking for bigger fights with you (game/tombmission.js). He never leaves his tribe for you.
  yield_zenberu(next) {
    const g = this.g, S = g.S, T = 'Zenberu Gugu', first = !S.flags['zenberu.beaten'], had = S.npcs.zenberu?.trust || 0, now = Math.min(100, had + BOUT.win), need = FRIENDS.zenberu.trust;
    const intro = `Zenberu sits down hard in the mud, and stays there, and starts to laugh: a huge laugh that shakes his whole chest. The Dragon Tusk around the ring have gone quiet. ${first ? '"Ha! Nobody has put me in the mud since I was a hatchling!"' : '"Again! You did it again!"'} He holds up his great right arm for you to haul him up by.`;
    const said = now >= need && had < need ? '"You and me!" he says, once he is standing. "There are things out there bigger than either of us. We should go and hit one. Come and ask me!"'
      : S.flags['lizardmen.subjugated'] ? '"My strength belongs to the great one of the Tomb now, and to Cocytus-sama, who beat me worse than you did." He grins. "But come and fight me again. Any time!"'
        : '"Come back tomorrow! Next time I will win!"';
    this.say(T, `${intro}

${said}

(+${BOUT.win} trust: Zenberu trusts you ${now}.${now < need ? ` At ${need} he will go out looking for bigger fights with you.` : ''})`, [{ label: 'Continue', fn: next }]);
  }
  // Clementine: kill her, or let her live and have her hunt you (game.js clementineCheck). Beaten when she comes for
  // you, she can be killed or driven off again; drive her off three times and she gives up.
  yield_clementine(next) {
    const g = this.g, S = g.S, T = 'Clementine';
    const kill = { label: 'Kill her', fn: () => {
      g.uniqueKilled('clementine');
      const got = g.storyLoot('clementine');
      this.say(T, `She dies the way she lived, laughing, as if it is the funniest thing that has ever happened to her.${got ? `\n\n(On her: ${got}.)` : ''}`, [{ label: 'Continue', fn: next }]);
    } };
    if (!S.flags['clementine.spared']) {
      return this.say(T, 'Clementine is on her back in the dirt with your weapon at her throat, the plates on her cloak scattered around her like coins. She is still smiling. "Ahaha... ow. Okay. Okay, you win. So? Go on." She tilts her head back to give you a better angle. "Or don\'t."', [
        kill,
        { label: 'Let her live', fn: () => {
          g.setFlag('clementine.spared', 1);
          S.clem = { ...(S.coop ? { owner: g.coop.meKey || S.coop.founder } : {}), n: 0, next: nextHunt(S.t) };
          if (g.coop?.online) g.coop.syncNow();
          g.chronicle(`${S.player.name} beats Clementine and lets her live. She gives up whatever she was doing in E-Rantel to hunt them.`, 'erantel', { seen: true });
          this.say(T, 'You step back. Clementine gets up slowly, picks a plate out of the dirt and hangs it back on her cloak, and looks at you with her head on one side.\n\n"You\'re going to regret that, you know." Her smile goes very wide. "I\'m going to come back, and back, and back, until it\'s me standing over you. Count on it."\n\nShe is gone into the dark.\n\n(She has dropped whatever she came to E-Rantel for, to hunt you. What she was here to do will go on without her.)', [{ label: 'Continue', fn: next }]);
        } },
      ]);
    }
    if (!canPursue(S, g.coop?.meKey || S.coop?.founder)) return next();
    const C = (S.clem ||= { n: 0, next: 0 }), n = C.n + 1;
    const off = { label: 'Drive her off again', fn: () => {
      C.n = n; C.next = nextHunt(S.t);
      if (S.coop) {
        C.owner ||= S.coop.founder;
        if (n >= 3 && !S.guild && !LR.holds(S) && S.coopBands?.[C.owner]?.kind !== 'lair') {
          C.n = 2;
          g.coop.syncNow();
          return this.say(T, '“No place for me yet? Fine. I’ll find you again.” (Lead a guild or join a lair before your next rematch.)', [{ label: 'Continue', fn: next }]);
        }
        if (g.coop.online) { g.coop.guild.tick(); g.coop.syncNow(); }
      }
      if (n < 3) return this.say(T, n === 1 ? '"Again," she says, getting up, wiping blood off her mouth with the back of her hand. "Again. You\'ll see." And she is gone.' : 'She gets up much more slowly this time. She does not say anything at all. She just looks at you for a long moment, and goes.', [{ label: 'Continue', fn: next }]);
      if (!S.guild && !LR.holds(S) && S.coopMember?.kind !== 'lair') {
        g.setFlag('clementine.gone', 1);
        g.chronicle('Clementine gives up her hunt, and leaves the borderlands.', 'erantel', { seen: true });
        return this.say(T, '"Three times." She lies in the grass looking at the sky. "Fine. You win. I\'m bored of losing." She gets up, and walks away without looking back, and does not come back.', [{ label: 'Continue', fn: next }]);
      }
      this.say(T, `This time Clementine does not get up. She lies in the grass looking at the sky, and laughs until she coughs. "Three times. Three times!" She turns her head to look at you. "Nobody ever... not the Scripture, not anyone." Something has gone out of her smile, or come into it.\n\n"Hey. That ${S.guild ? 'guild' : 'lair'} of yours. Do you take people like me?"`, [
        ...this.joinChoice('clementine', next, T),
        { label: 'Send her away', fn: () => {
          g.setFlag('clementine.gone', 1);
          g.chronicle('Clementine gives up her hunt, and leaves the borderlands.', 'erantel', { seen: true });
          this.say(T, '"Mean." She gets up, and walks away without looking back, and does not come back.', [{ label: 'Continue', fn: next }]);
        } },
      ]);
    } };
    this.say(T, `Clementine is down again${n > 1 ? ', and slower to stop smiling about it' : ''}. "Ow," she says. "Ow, ow."`, [off, kill]);
  }
  // She comes back for you: out of the trees, off the road, from behind a wall, always outside the towns.
  clementineRevenge() {
    const g = this.g, S = g.S, C = S.clem, n = C.n;
    this.active = { id: 'clem_revenge' };
    g.mode = 'scene';
    g.input.clearMove();
    const P = g.player.body.pos;
    this.actor('clementine', { x: P.x + Math.sin(g.player.yaw) * 6, z: P.z + Math.cos(g.player.yaw) * 6 }, 0, { dist: 5 });
    const lvl = 30 + 3 * (n + 1);
    const text = [
      'A stiletto goes into the tree beside your head and stays there, humming. Clementine drops out of the branches above you, light as a cat.\n\n"Missed me?"',
      'You hear her laughing before you see her: on the road ahead, sitting on a milestone, swinging her legs. She has new plates on her cloak.\n\n"Round two! I practised."',
      'There is nobody on the road, and then there is. She does not laugh this time. "Last time," Clementine says, and draws.',
    ][Math.min(n, 2)];
    const end = () => { this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); };
    this.say('Clementine', `${text}\n\n(She is a little stronger each time she comes. This is her ${['first', 'second', 'third'][Math.min(n, 2)]} try.)`, [
      { label: 'Fight', fight: true, fn: () => this.fight({ enemies: [unitFromMonster('clementine', 'enemy', { lvl })], title: 'Clementine', canFlee: true, meta: { lethal: true } }, (res) => {
        if (res.state === 'victory') return end(); // yield_clementine settled it
        C.next = nextHunt(S.t);
        this.say('Clementine', 'You get away, somehow. Behind you she is laughing. She will find you again.', [{ label: 'Continue', fn: end }]);
      }) },
    ]);
  }
  // ------------------------------------------------------------------ lairs (rpg/lair.js, game.js claimLair)
  lairStart(id) { const g = this.g; this.active = { id }; g.mode = 'scene'; g.input.clearMove(); }
  lairEnd() { const g = this.g; this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); }
  // The master of a lair beaten in it: take the place? empty: it stood empty, its master gone ('yours', 'dead', 'fled',
  // 'gone': game.js lairEmpty), and you walked in.
  lairClaim(lid, empty = null) {
    const g = this.g, S = g.S, D = LR.LAIRS[lid], left = g.lairSurvivors(lid), can = LR.canClaim(S, lid), swap = can.swap ? can : null;
    this.lairStart('lair_claim');
    const old = swap && LR.LAIRS[swap.swap].name;
    const move = !swap ? '' : swap.lost ? `\n\n${old} is held against you. Take this one and you let ${old} go for good: whoever holds it keeps it, and those who answer to them. Those you raised yourself, and those of the story, leave it to follow you here.` : `\n\nYou hold ${old}. Take this one and you give ${old} up: your people come with you, carrying the hoard, but what you dug out of ${old} stays there.`;
    const kinds = [...new Set(left.map(([m]) => MONSTERS[m].name.toLowerCase() + 's'))];
    const who = left.length ? `What is left of its followers (${left.length}: ${kinds.join(', ')}) has seen it happen, and holds back, watching you, waiting to learn what you are.` : 'Nobody is left in it to argue.';
    const M = MONSTERS[D.boss], mname = M?.unique ? M.name : LR.masterName(lid).replace(/^The /, 'the ');
    const head = !empty ? `${LR.masterName(lid)} is beaten, in its own lair. ${who}`
      : `${D.name} stands empty. ${empty === 'yours' ? `${mname} serves you now` : `${mname[0].toUpperCase() + mname.slice(1)} ${empty === 'fled' ? 'fled it' : empty === 'gone' ? 'is gone from it' : 'is dead'}`}, and nobody is left in it to hold it, or to argue.`;
    this.say(D.name, `${head}\n\nYou could make this place yours: a lair, governed by you alone. No city will tax it, and no watch will defend it. The Adventurers' Guild will post requests to clear it, its old master's kind will come to take it back, and whoever serves in it will obey you, until one of them thinks they can beat you.\n\n(One lair at a time, and no guild while you hold it.)${move}`, [
      { label: swap ? `Give up ${LR.LAIRS[swap.swap].name} and make ${D.name} your lair` : `Make ${D.name} your lair`, fn: () => { g.claimLair(lid, { empty: !!empty }); this.say(D.name, g.lairClaimText(lid), [{ label: 'Continue', fn: () => this.lairEnd() }]); } },
      { label: 'Leave it', fn: () => this.lairEnd() },
    ]);
  }
  // A beaten monster crawls to your feet instead of dying.
  lairSubmit(mid, lvl) {
    const g = this.g, S = g.S, D = LR.LAIRS[S.lair.id], name = MONSTERS[mid].name.toLowerCase();
    this.lairStart('lair_submit');
    this.say(`A ${name} yields`, `One of them is not dead. The ${name} you beat down last drags itself to your feet and lies there, belly to the dirt, the way its kind shows the strongest one it has met who it belongs to now.\n\nIt will serve, in ${D.name}, if you let it. (Your lair has beds for ${LR.beds(S) - LR.bedsUsed(S)} more.)`, [
      { label: `Take it into ${D.name}`, fn: () => {
        const id = g.makeLairMember(mid, { lvl, why: 'Beaten by you in the wild, and submitted' });
        g.journal(`${S.companions[id].name}, a ${name}, submits to you and goes to ${D.name} to serve.`, true);
        this.lairEnd();
      } },
      { label: 'Finish it', fn: () => this.lairEnd() },
    ]);
  }
  // A challenger comes for you (wherever you are outside the towns, as Clementine does): one on one, for the lair.
  lairChallenge(id) {
    const g = this.g, S = g.S, L = S.lair, c = S.companions[id], m = L.m[id], n = m.tries, D = LR.LAIRS[L.id];
    this.lairStart('lair_challenge');
    if (S.party.includes(id)) { g.dismiss(id, true); if (S.made?.[id]) S.made[id].job = 'guard'; } // they step out of your line to face you
    const lvl = CH.totalLevel(c), kind = c.monster ? MONSTERS[c.monster]?.name.toLowerCase() : RACES[c.race]?.name.toLowerCase();
    const text = n === 0 ? `${c.name} is waiting for you on the path, alone, and does not get out of your way. "${D.name} should be mine," the ${kind} says. "I am stronger than anyone in it. Maybe stronger than you. Let us find out."`
      : n === 1 ? `${c.name} again. They have been training: you can see it in how they stand. "Again," they say. "I was not ready last time. I am now."`
        : `${c.name} is there on the path in front of you once more, scarred from the last time and the time before. They do not say anything. They do not need to.`;
    const R = LR.RANKS[L.ranks[id]]?.name.toLowerCase() || 'member';
    const battle = () => { const u = g.lairUnit(id, 'enemy', { uid: 'ch_' + id }); u.lairMate = true; u.noLoot = true; return u; };
    this.say(`${c.name} challenges you`, `${text}\n\n(${c.name}, your ${R}, level ${lvl}${n ? `: stronger than when you beat them before` : ''}. A fight for the lair, one on one, to the first to yield. Win, and they stay under you, or not, as you choose. Lose, and the lair is theirs, and everyone in it answers to them.)`, [
      { label: 'Fight them for it', fight: true, fn: () => this.fight({ enemies: [battle()], title: `For ${D.name}: ${c.name}`, solo: true, canFlee: false,
        meta: { duel: true, solo: true, lethal: false, yieldText: `You go down and stay down. ${c.name} stands over you, and then turns away: ${D.name} is theirs now.` } }, (res) => {
        if (res.state === 'victory') return this.lairBeaten(id);
        g.lairLose(id);
        this.say(D.name, `${c.name} has beaten you. When you can stand again they are gone back to ${D.name}, and you know without asking that everyone in it answers to them now.\n\n(Come back and take it from them, if you can: they will be waiting.)`, [{ label: 'Continue', fn: () => this.lairEnd() }]);
      }) },
      { label: `Give them the lair without a fight`, fn: () => { g.lairLose(id, true); this.say(D.name, `You step aside. ${c.name} looks at you a long moment, then goes back to ${D.name} to rule it.`, [{ label: 'Continue', fn: () => this.lairEnd() }]); } },
    ]);
  }
  // You beat a challenger (or the one who took the lair from you): what becomes of them.
  lairBeaten(id, retake = false) {
    const g = this.g, S = g.S, c = S.companions[id], m = S.lair.m[id], D = LR.LAIRS[S.lair.id];
    const after = (choice) => {
      const r = g.lairChallengeWon(id, choice);
      const text = choice === 'kill' ? `You finish it. The rest of ${D.name} sees.`
        : choice === 'exile' ? `${c.name} goes, and does not look back. Nobody in ${D.name} says the name again.`
          : r.gaveUp ? `${c.name} kneels, and stays kneeling. "You are stronger," they say. "I see that now." They will not try you again.`
            : `${c.name} gets up, slowly. "Next time," they say, and goes off to train. (They will be stronger when they come again.)`;
      this.say(D.name, text, [{ label: 'Continue', fn: () => this.lairEnd() }]);
    };
    this.say(retake ? `${D.name} is yours again` : `${c.name} yields`, `${c.name} is down, and does not get up.${retake ? ` Everyone in ${D.name} has seen it: they answer to you again.` : ''} ${m && m.tries + 1 >= m.grit ? 'Something has gone out of them.' : 'They are still looking at you the way they did before.'}`, [
      { label: `Let them keep their place (${LR.RANKS[S.lair.ranks[id]]?.name.toLowerCase() || 'member'})`, fn: () => after('keep') },
      ...(S.lair.ranks[id] !== 'thrall' ? [{ label: 'Put them down a rank', fn: () => after('demote') }] : []),
      { label: 'Drive them out of the lair', fn: () => after('exile') },
      ...(S.npcs[id]?.story ? [] : [{ label: 'Kill them', fn: () => after('kill') }]),
    ]);
  }
  // The lair held against you: its people stop you as you come near.
  lairRetake() {
    const g = this.g, S = g.S, L = S.lair, D = LR.LAIRS[L.id], by = L.lost.by, c = S.companions[by];
    if (!c || !LR.rankOf(S, by)) { g.lairAbandon(); return; }
    this.lairStart('lair_retake');
    const ids = LR.holders(S);
    const foes = () => ids.map((id) => { const u = g.lairUnit(id, 'enemy', { uid: 'hold_' + id }); u.lairMate = true; u.noLoot = true; return u; });
    const leave = () => { L.retakeNext = S.t + 3 * HOUR; this.lairEnd(); };
    this.say(D.name, `${c.name} holds ${D.name} now, and knows you are here. ${ids.length > 1 ? `${ids.slice(1).map((id) => S.companions[id].name).join(', ')} stand${ids.length === 2 ? 's' : ''} with them.` : 'They come out to meet you alone.'}\n\n"It is mine," ${c.name} says. "Take it back, if you can."`, [
      { label: 'Take it back', fight: true, fn: () => this.fight({ enemies: foes(), title: `${D.name}, held against you`, canFlee: true,
        meta: { duel: true, lethal: false, yieldText: `They throw you out of ${D.name}. You will live.` } }, (res) => {
        if (res.state === 'victory') { g.lairRetaken(); return this.lairBeaten(by, true); }
        L.retakeNext = S.t + 12 * HOUR;
        this.say(D.name, res.state === 'fled' ? 'You get away.' : `They have beaten you off. ${c.name} still holds ${D.name}.`, [{ label: 'Continue', fn: () => this.lairEnd() }]);
      }) },
      { label: 'Give up your claim to it for good', fn: () => { const name = c.name; g.lairAbandon(); this.say(D.name, `You turn your back on ${D.name}. With nobody left to hold it against, ${name}'s hold on the rest does not last: within days they have scattered, ${name} with them, and the place is the wild's again.`, [{ label: 'Continue', fn: () => this.lairEnd() }]); } },
      { label: 'Not now', fn: leave },
    ]);
  }
  // Raiders at the lair while you are there.
  lairRaid() {
    const g = this.g, S = g.S, L = S.lair, raid = L.raid, D = LR.LAIRS[L.id];
    const R = g.lairRaiders(raid), ids = g.lairGarrison();
    this.lairStart('lair_raid');
    // fresh fighters each time the choice is weighed (scenes.sizeUp runs it dry first), the traps and armoury on them
    // (a co-op world) and the characters of the players in your lair who are away and guarding it (game/coopguild.js)
    const forces = () => { const F = g.lairRaiders(raid), G = g.lairGuards(), a = [...ids.map((id) => g.lairUnit(id, 'ally')), ...G.units]; g.lairRaidMods(F.units, a); return { F, a, G }; };
    const guards = g.lairGuards().keys.map((k) => g.coop.nameOf(k));
    this.say(`Raiders at ${D.name}`, `${R.name} ${raid.kind === 'adventurers' ? 'come up the path with their weapons out: the guild\'s request to clear the lair, in person' : 'come for the lair'}. ${ids.length ? `${ids.length} of your people are here to meet them.` : 'Nobody of yours is here but you.'}${guards.length ? ` ${guards.join(' and ')} ${guards.length > 1 ? 'are' : 'is'} on guard here too, and will fight beside you.` : ''}`, [
      { label: 'Defend the lair', fight: true, fn: () => { const { F, a, G } = forces(); this.fight({ enemies: F.units, allies: a, title: `Raid on ${D.name}`, canFlee: true, meta: { lethal: true } }, (res, b) => {
        const won = res.state === 'victory', fallen = b ? b.units.filter((u) => u.side === 'ally' && ids.includes(u.uid) && !u.alive).map((u) => u.uid) : [];
        if (G.keys.length && b && (won || res.state === 'defeat')) g.coop.guild.guarded(G.keys.filter((k) => b.units.some((u) => u.guard === k)), won, b.units.filter((u) => u.side === 'enemy' && !u.alive && !u.left && u.mid).map((u) => [u.mid, u.lvl]), F.name);
        g.lairRaidAfter(raid, F, won, fallen, true);
        this.say(D.name, won ? 'The lair is held.' : 'They broke through, took what they could carry, and are gone. The lair is still yours.', [{ label: 'Continue', fn: () => this.lairEnd() }]);
      }); } },
      { label: 'Let your people meet them without you', fn: () => { this.lairEnd(); g.lairRaidUnseen(); } },
    ]);
  }

  // Ainz Ooal Gown, the night after the Sunlight Scripture, to whoever stood with Carne (game.js ainzReward)
  ainzGift(why, give) {
    const g = this.g;
    if (this.active || g.mode !== 'explore' || g.ui.modalOpen?.()) return false;
    this.active = { id: 'ainz_gift' };
    g.mode = 'scene';
    g.input.clearMove();
    const P = g.player.body.pos;
    this.actor('ainz', { x: P.x + Math.sin(g.player.yaw) * 5, z: P.z + Math.cos(g.player.yaw) * 5 }, 0, { dist: 4 });
    this.say('Ainz Ooal Gown', `Night has come down over Carne. The masked caster finds you at the edge of the village, alone; you did not hear him come.\n\n"The village chief tells me you ${why}," he says. "That was well done, and it should not go unrewarded." He holds out two small glass bottles. What is inside them is as red as blood.\n\n"Healing potions. I would not wave them about, if I were you. People here seem to find them... remarkable." And he is gone into the dark.`,
      [{ label: 'Take them', fn: () => { give(); this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); } }]);
    return true;
  }
  // The Tomb's revenge on whoever killed one of its own (rpg/nazarick.js REVENGE): the one you killed, raised, comes
  // first; then worse. They come to kill you.
  nazarickRevenge() {
    const g = this.g, S = g.S, R = NZ.revengeParty(S);
    this.active = { id: 'naz_revenge' };
    g.mode = 'scene';
    g.input.clearMove();
    const P = g.player.body.pos, at = { x: P.x + Math.sin(g.player.yaw) * 6, z: P.z + Math.cos(g.player.yaw) * 6 };
    R.units.forEach(([mid, , model], i) => this.actor(model || MONSTERS[mid].model, at, i, { dist: i ? 6 : 4.5 }));
    const text = {
      shalltear: 'The air turns cold and smells of blood, and an oval of perfect darkness opens in front of you. Shalltear Bloodfallen steps out of it in armour the colour of fresh blood, her lance on her shoulder, two pale brides at her heels. There is not a mark on her.\n\n"Did you think I would stay dead, de arinsu?" Her smile shows all her teeth. "Ainz-sama brought me back, and he let me plan this myself. I have thought about very little else."',
      albedo: 'Two knights of black iron rise out of the ground either side of you. Between them a figure in black plate, horned and winged, steps out of a Gate with a bardiche in her hands.\n\n"You killed one of the Floor Guardians," says Albedo, very softly, "and lived through what came for you after. Ainz-sama is patient. I am not."',
      cocytus: 'Frost spreads over the ground in front of you, and out of a Gate comes a giant of ice-blue chitin with four arms and a weapon in each, two knights of black iron behind him.\n\n"Warrior," says Cocytus. "You Have Made An Enemy Of The Tomb. I Am Sent To End It. I Will End It With Honour."',
    }[R.who];
    const units = () => R.units.map(([mid, lvl, model]) => unitFromMonster(mid, 'enemy', { lvl, model }));
    const end = () => { this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); };
    this.say(R.title, `${text}\n\n(The Tomb has come to kill you. You can try to get away.)`, [
      { label: 'Fight for your life', threat: g.threat(units()), fight: true, fn: () => this.fight({ enemies: units(), title: R.title, canFlee: true, meta: { lethal: true, nazarick: true } }, (res) => {
        if (res.state === 'victory') {
          NZ.revengeSurvived(S, S.t);
          g.nazarickFallen(R.who); // dead again: raised again; and the next comes after that
          return this.say('Still standing', `${MONSTERS[R.who].name} falls, and comes apart, and is gone. The Tomb will raise ${R.who === 'cocytus' ? 'him' : 'her'} again. It will send someone else.`, [{ label: 'Continue', fn: end }]);
        }
        NZ.naz(S).revenge.at = S.t + 24 * HOUR;
        this.say('Away', 'You get away. They do not follow: they do not need to. They know where to find you.', [{ label: 'Continue', fn: end }]);
      }) },
    ]);
  }
  // The Tomb's last answer (rpg/treasury.js): its enemy has beaten its Overseer, and its master lets out what he keeps
  // apart. Rubedo, whom the story never shows (this game draws her shut in armour, and gives her no words), and
  // Gargantua, the Fourth Floor's golem. They come again every few days while you stay its enemy.
  nazarickRelease() {
    const g = this.g, S = g.S;
    this.active = { id: 'naz_release' };
    g.mode = 'scene';
    g.input.clearMove();
    const P = g.player.body.pos, at = { x: P.x + Math.sin(g.player.yaw) * 7, z: P.z + Math.cos(g.player.yaw) * 7 };
    TR.RELEASE.units.forEach(([mid], i) => this.actor(MONSTERS[mid].model, at, i, { dist: i ? 9 : 5 }));
    const units = () => TR.RELEASE.units.map(([mid, lvl]) => unitFromMonster(mid, 'enemy', { lvl }));
    const end = () => { this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); };
    const again = NZ.naz(S).release?.n;
    this.say(TR.RELEASE.title, `${again ? 'Again. ' : ''}The ground shakes before anything is there to shake it. Then a Gate opens, wider than any you have seen, and something comes through it stooping: a golem of grey stone as tall as a tower, that has to fold itself to fit. Gargantua, the Fourth Floor's guardian, that the Tomb keeps for sieges.\n\nBeside its foot, out of a second Gate, steps a figure in armour shut from head to foot, white, with the red of a fresh wound at every edge of it. There is not a hand's breadth of whoever is inside showing. It does not speak. It does not need a weapon in its hands for you to know it is the most dangerous thing you have ever stood in front of.${again ? '' : '\n\n(You beat the Tomb\'s Overseer. Its master has let out Albedo\'s sister, Rubedo, said to be the strongest being in the Tomb, and its golem with her. They will keep coming while you are the Tomb\'s enemy.)'}`, [
      { label: 'Fight for your life', threat: g.threat(units()), fight: true, fn: () => this.fight({ enemies: units(), title: TR.RELEASE.title, canFlee: true, meta: { lethal: true, nazarick: true } }, (res) => {
        if (res.state === 'victory') {
          TR.releaseSurvived(S, S.t);
          g.nazarickFallen('rubedo'); g.nazarickFallen('gargantua');
          g.chronicle(`${S.player.name} lives through Rubedo and Gargantua, let out of the Great Tomb of Nazarick to kill them.`, 'nazarick', { spoiler: true });
          return this.say('Still standing', 'The golem goes down like a falling tower, and the white armour lies still beside it. Then both are gone, as if the Tomb had taken them back. Its master will raise them. And send them again.', [{ label: 'Continue', fn: end }]);
        }
        TR.releaseEscaped(S, S.t);
        this.say('Away', 'You get away. Behind you the ground stops shaking, little by little. They will find you again.', [{ label: 'Continue', fn: end }]);
      }) },
    ]);
  }
  // Sebas Tian in his true form (rpg/treasury.js), looking for the Tomb's enemy in the Tomb and in the great cities. The
  // story names the form and never shows it: this game's own (render/beasts.js SEBAS); he says nothing in it.
  sebasHunt() {
    const g = this.g, S = g.S;
    this.active = { id: 'naz_sebas' };
    g.mode = 'scene';
    g.input.clearMove();
    const P = g.player.body.pos, at = { x: P.x + Math.sin(g.player.yaw) * 8, z: P.z + Math.cos(g.player.yaw) * 8 };
    this.actor(MONSTERS.sebas_dragon.model, at, 0, { dist: 7 });
    const units = () => TR.SEBAS.units.map(([mid, lvl]) => unitFromMonster(mid, 'enemy', { lvl }));
    const end = () => { this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); };
    const where = g.tomb ? 'down the hall' : 'down the street, and people are screaming and running';
    this.say(TR.SEBAS.title, `An old man in a butler's black coat is walking toward you ${where}, quite unhurried, pulling off his white gloves one finger at a time. You know him: Sebas Tian, the Tomb's butler. Halfway to you he stops being an old man. The coat splits, and what comes out of it is a dragon, steel-grey, its eyes the hard gold of the old man's; and it fills ${g.tomb ? 'the hall' : 'the street'} from wall to wall.\n\n(Sebas, in the true form the story names and never shows. He looks for the Tomb's enemy in the Tomb and in the great cities.)`, [
      { label: 'Fight for your life', threat: g.threat(units()), fight: true, fn: () => this.fight({ enemies: units(), title: TR.SEBAS.title, canFlee: true, meta: { lethal: true, nazarick: true } }, (res) => {
        if (res.state === 'victory') {
          TR.sebasDone(S, S.t, true);
          g.nazarickFallen('sebas');
          return this.say('Still standing', 'The dragon goes down, and as it falls it is an old man again, lying very straight, his gloves in one hand. Then he is gone. The Tomb\'s master will raise him.', [{ label: 'Continue', fn: end }]);
        }
        TR.sebasDone(S, S.t, false);
        this.say('Away', 'You get away from him, this time. He does not hurry after you. He will look again.', [{ label: 'Continue', fn: end }]);
      }) },
    ]);
  }
  // Momon's party on the herb trip (sim/live_events.js hamsuke), when you stay too close to them for too long: a
  // warning, and the second time, a fight. If they know you (Nfirea or Momon thinks well of you) you can join them.
  momonWarn(L) {
    const g = this.g, S = g.S;
    if (this.active || g.mode !== 'explore') return;
    this.active = { id: 'momon_warn' };
    g.mode = 'scene';
    g.input.clearMove();
    const P = g.player.body.pos;
    this.actor('momon', P, 0, { dist: 3 });
    this.actor('nabe', P, 1, { dist: 3.5 });
    const end = () => { this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); };
    const known = (S.npcs.momon?.aff || 0) >= 20 || (S.npcs.nfirea?.aff || 0) >= 25;
    this.say('Momon', 'The black warrior stops, and turns, and looks straight at you through the slit of his helm. The others stop too. The dark-haired woman beside him has her hand on her sword.\n\n"You have been following us since Carne," Momon says. His voice is polite, and very level. "This is an escort, and my client\'s safety is my responsibility. I would ask you to keep your distance."', [
      { label: '"I\'ll keep my distance."', fn: () => { L.run && (L.run.close = 0); this.say('Momon', 'He watches you step back, and only then turns to the road again.', [{ label: 'Continue', fn: end }]); } },
      { label: '"Let me come along. Another sword can\'t hurt."', fn: () => {
        if (known && L.run) { L.run.allowed = true; return this.say('Momon', `${(S.npcs.nfirea?.aff || 0) >= 25 ? 'Nfirea says something quietly to him. ' : ''}Momon is silent for a moment. "...Very well. Stay behind us, and do as I say when it matters." The woman says nothing at all, loudly.`, [{ label: 'Continue', fn: end }]); }
        L.run && (L.run.close = 0);
        this.say('Momon', '"No." A pause. "Thank you. But no." He turns back to the road. The woman looks at you a moment longer, as if deciding where to put you on a list.', [{ label: 'Continue', fn: end }]);
      } },
    ]);
  }
  momonFight(L) {
    const g = this.g, S = g.S;
    if (this.active || g.mode !== 'explore') return;
    this.active = { id: 'momon_fight' };
    g.mode = 'scene';
    g.input.clearMove();
    const P = g.player.body.pos;
    this.actor('momon', P, 0, { dist: 3 });
    this.actor('nabe', P, 1, { dist: 4 });
    const end = () => { this.clearActors(); this.active = null; g.mode = 'explore'; g.ui.closeScene(); };
    const foes = () => [unitFromMonster('momon', 'enemy'), unitFromMonster('narberal', 'enemy', { lvl: 40, name: 'Nabe', model: 'nabe' })];
    this.say('Momon', 'Momon has stopped again. This time he does not turn around at once. When he does, both greatswords are in his hands.\n\n"I asked you once," he says. "Nabe."\n\nThe woman draws her sword, and lightning crawls up the blade.', [
      { label: 'Fight', threat: g.threat(foes()), fight: true, fn: () => this.fight({ enemies: foes(), title: 'Momon and Nabe', canFlee: true, meta: { lethal: false, take: 0 } }, (res) => {
        if (res.state === 'victory') {
          if (L.run) L.run.allowed = true;
          NZ.addHeat(S, 25); g.setFlag('momon.fought', S.t);
          return this.say('Momon', 'Momon lowers his swords. Nabe is breathing hard, and staring at you with something new in her face. "Enough," Momon says. He looks at you for a long moment through the slit of his helm. "...Interesting." Then he turns his back on you, as if you were no danger at all, and walks on into the forest. They do not look back.', [{ label: 'Continue', fn: end }]);
        }
        if (res.state === 'fled') return this.say('Away', 'You get clear. Nobody comes after you: they have a job to do.', [{ label: 'Continue', fn: end }]);
        this.say('Momon', 'The last thing you see is the flat of a greatsword, coming down. "Stay down," says Momon.', [{ label: 'Continue', fn: end }]);
      }) },
      { label: 'Back away, hands where he can see them', fn: () => { L.run && (L.run.close = 0); this.say('Momon', 'You back away. Momon watches you go, and does not put his swords away until you are well behind.', [{ label: 'Continue', fn: end }]); } },
    ]);
  }

  // ------------------------------------------------------------------ scenes a conversation opens (this game's own)
  // A talk that turns into something done together, there and then: Enri's goblins at their drill, Nfirea at his
  // workbench, a drinking match with Gagaran, a bout with Brain once he is in your guild. There is no canon event
  // behind them, so nothing resolves when they end: what happened stays with the person (their memory of you), in
  // flags and in your pack. A conversation option names one with `scene` (game/convo.js); talkWhy says why it cannot
  // happen now (shown on the option, greyed), startTalk plays it where you stand.
  talkWhy(id, n) {
    if (!this['s_' + id]) return 'not now';
    if (this.active || this.g.mode === 'battle') return 'not now';
    const w = this['w_' + id];
    return w ? w.call(this, n) : null;
  }
  startTalk(id, n) {
    const fn = this['s_' + id];
    if (!fn || this.active || this.g.mode === 'battle') return false;
    this.active = { id, talk: n.id };
    this.g.mode = 'scene';
    this.g.input.clearMove();
    fn.call(this, n);
    return true;
  }
  // the world's own body of someone a scene puts on the ground as an actor, hidden while the scene lasts
  hideNpc(id) {
    const e = this.g.entities.npc?.get?.(id);
    if (!e || e.sceneHidden) return;
    e.sceneHidden = true; if (e.model) e.model.visible = false;
    (this.hiddenNpcs ||= []).push(e);
  }
  unhide() { for (const e of this.hiddenNpcs || []) { e.sceneHidden = false; if (e.model) e.model.visible = true; } this.hiddenNpcs = []; }
  hurtFrac() { const P = this.g.S.player; return (P.hp || 0) / Math.max(1, CH.derived(P).maxHp); }

  // Enri takes you to watch Jugem drill the goblins, and Jugem offers a bout with wooden blades.
  w_talk_drill(n) {
    const S = this.g.S, j = S.npcs.carne_goblin_0, P = this.g.player.body.pos, C = PLACES.carne, h = hourOf(S.t);
    if (!S.flags['carne.goblins'] || !j?.alive || j.away) return 'the goblins are not here';
    if (Math.hypot(P.x - C.x, P.z - C.z) > C.r + 50) return 'only at Carne';
    if (h < 7 || h >= 18) return 'in the day';
    if (n.drilled === dayOf(S.t)) return 'once a day';
    return null;
  }
  s_talk_drill(n) {
    const g = this.g, S = g.S, day = dayOf(S.t), j = S.npcs.carne_goblin_0;
    n.drilled = day;
    const C = PLACES.carne;
    const crew = [['carne_goblin_0', 'hobgoblin', 'Jugem'], ['carne_goblin_1', 'goblin_shaman', 'Kaijali'], ['carne_goblin_2', 'goblin_archer', 'Goblin Archer'], ['carne_goblin_3', 'hobgoblin', 'Goblin Warrior']];
    crew.forEach(([id, preset, name], i) => { this.hideNpc(id); this.actor(preset, C, i, { fresh: true, name, state: i === 0 ? 'ready' : 'idle', dist: 6 }); });
    const watched = () => {
      remember(n, day, 'Came to watch the goblins drill with me', { aff: 2 });
      g.journal('You spent the morning watching Jugem drill Enri\'s goblins behind the barns at Carne.');
      this.say('The drill', '"Shields up! Up, I said, Kaijali\'s got a baby rabbit with a better guard!" Jugem walks the line, cuffing heads. The archers put arrow after arrow into the straw sacks on the fence.\n\nEnri stands beside you with her arms folded, the way her mother must have stood watching the harvest. "They do this every day," she says. "Every single day. I asked Jugem why, when nothing has come, and he said: so that nothing does."', [{ label: 'Go back', fn: () => this.finish() }]);
    };
    const spar = () => this.fight({
      enemies: [unitFromMonster('hobgoblin', 'enemy', { lvl: j.lvl || 10, name: 'Jugem' })], title: 'Sparring: Jugem', solo: true, canFlee: false,
      meta: { duel: true, spar: true, solo: true, lethal: false, yieldText: 'Jugem\'s wooden axe stops a finger from your throat. "Yield?" He grins with all his teeth, and helps you up.' },
    }, (res) => {
      const jr = S.npcs.carne_goblin_0;
      if (res.state === 'victory') {
        g.setFlag('carne.jugem_beaten', (S.flags['carne.jugem_beaten'] || 0) + 1);
        if (jr?.mem) remember(jr, day, 'Put me on my back in front of the lads, fair and square', { aff: 8, trust: 4 });
        remember(n, day, 'Beat Jugem at the drill, and helped him up', { aff: 3 });
        g.journal('You beat Jugem in a bout with wooden blades behind the barns at Carne, in front of the whole troop.', true);
        return this.say('The drill', 'Jugem sits in the dirt for a moment, then laughs and slaps the ground. "Ha! Lads, you saw that? That\'s what I keep telling you!" He gets up and bows to you, properly, the way he bows to Enri. "Come again. Any day. They need to see someone put me down now and then, or they start thinking I can\'t be."\n\nEnri claps, then looks embarrassed to have clapped.', [{ label: 'Go back', fn: () => this.finish() }]);
      }
      if (jr?.mem) remember(jr, day, 'Took a bout with me in the yard and didn\'t whine about losing', { aff: 4 });
      remember(n, day, 'Sparred with Jugem at the drill', { aff: 1 });
      this.say('The drill', '"Not bad. Not bad at all." Jugem hauls you up by the wrist. "You telegraph the big ones. Watch: shoulder first, then the blade. Anyone who knows that has you." He turns to the troop. "And that goes for all of you!"', [{ label: 'Go back', fn: () => this.finish() }]);
    });
    const opts = [];
    if (this.hurtFrac() >= 0.5) opts.push({ label: 'Take Jugem up on it: wooden blades, first to yield', fight: true, fn: spar });
    opts.push({ label: 'Just watch', fn: watched });
    this.say('Behind the barns', `Enri takes you out past the last houses, to the trodden field where the goblins drill. Jugem has them at it already: a line of goblins with clubs and wooden shields, the archers loosing at straw sacks on the fence, Kaijali sitting on a barrel calling out who is too slow.\n\nThey all stop and bow when they see her, and she goes red to the ears. "Please don't stop for me," she says. "This is the friend I told you about."\n\nJugem looks you up and down. "A friend of Ane-san's." He tosses you a wooden blade. "Care to show the lads how it's done? First to yield."${this.hurtFrac() < 0.5 ? '\n\nThen he sees how you are standing. "...Another day, maybe. You\'re hurt."' : ''}`, opts);
  }

  // Nfirea lets you try your hand at a potion on his workbench; if you carry one of the red potions, he asks to see it.
  w_talk_brew(n) {
    const S = this.g.S, h = hourOf(S.t);
    if (h < 8 || h >= 20) return 'in the day';
    if (n.brewed === dayOf(S.t)) return 'once a day';
    return null;
  }
  brewChance() {
    const P = this.g.S.player, A = CH.effAttrs(P);
    return Math.max(0.1, Math.min(0.95, 0.3 + (P.skills?.alchemy || 0) / 100 + ((A.int || 10) - 10) * 0.03));
  }
  s_talk_brew(n) {
    const g = this.g, S = g.S, P = S.player, day = dayOf(S.t);
    n.brewed = day;
    const p = this.brewChance(), skilled = (P.skills?.alchemy || 0) >= 15;
    const back = () => this.finish();
    const brew = () => {
      g.advanceTime(HOUR);
      CH.raiseSkill(P, 'alchemy', 1);
      if (Math.random() < p) {
        CH.raiseSkill(P, 'alchemy', 1);
        const id = skilled ? 'potion_healing' : 'potion_minor', k = skilled ? 1 : 2;
        CH.invAdd(S.inv, id, k);
        remember(n, day, 'Brewed a good potion at my bench, first try', { aff: 3, trust: 1 });
        g.journal(`You brewed ${k > 1 ? 'two minor healing potions' : 'a healing potion'} at Nfirea Bareare's workbench. Blue, like every potion here.`);
        return this.say('The workbench', `The mixture goes clear, then blue, the deep even blue of a good batch, and stays that way when it cools. Nfirea holds the flask up to the window and turns it.\n\n"That's good. That's actually good." He corks it and puts it in your hands${k > 1 ? ', and the second one too' : ''}. "Keep them. You made them. ...Blue, though." He looks at the flask a little sadly. "Always blue."`, [{ label: 'Thank him', fn: back }]);
      }
      const burn = Math.max(1, Math.round(CH.derived(P).maxHp * 0.08));
      P.hp = Math.max(1, (P.hp || 1) - burn);
      remember(n, day, 'Tried brewing at my bench. It did not go well', { aff: 1 });
      g.journal('You tried brewing at Nfirea Bareare\'s workbench. The flask cracked and spat at you.');
      this.say('The workbench', `You are a breath too slow taking it off the heat. The mixture goes brown, then black, and the flask cracks with a sound like a knuckle and spits boiling sludge across the back of your hand. (${burn} damage)\n\nNfirea already has a wet cloth on it. "Everybody does that. Everybody. Grandmother did it in front of the Guildmaster once." He looks at the black sludge with real interest. "Too hot too long. Next time, take it off when it starts to smell of bread."`, [{ label: 'Nurse your hand', fn: back }]);
    };
    const red = () => {
      const give = () => {
        CH.invRemove(S.inv, 'potion_red', 1);
        g.setFlag('nfirea.red_given', S.t);
        remember(n, day, 'Gave me a red potion to study. Gave it, just like that', { aff: 12, trust: 6 });
        g.journal('You gave a red potion to Nfirea Bareare, to study.', true);
        this.say('The workbench', '"You\'re giving it to me?" For a moment he cannot say anything at all. Then: "Grandmother! GRANDMOTHER!"\n\nLizzie comes in wiping her hands, sees what he is holding, and sits down on the nearest stool rather suddenly.', [{ label: 'Leave them to it', fn: back }]);
      };
      remember(n, day, 'Showed me a red potion', { aff: 3 });
      this.say('The workbench', 'You set the red potion on the bench. Nfirea does not touch it. He bends over it with his nose almost on the glass, as if it might bite.\n\n"It doesn\'t settle," he whispers. "Look. Ours settle in a day, the herb sinks. This hasn\'t moved since you put it down. It\'s finished. It was finished when it was made." He looks up at you. "Where did you... no. Don\'t tell me. Could I keep it? Just to study? I would pay. Anything."', [
        { label: 'Let him keep it', fn: give },
        { label: 'Take it back', fn: () => this.say('The workbench', '"Of course. Of course, it\'s yours." He watches it all the way back into your pack.', [{ label: 'Go', fn: back }]) },
      ]);
    };
    const opts = [{ label: `Grind, steep and heat it as he tells you (an hour; Alchemy ${Math.round(p * 100)}%)`, fn: brew }];
    if (CH.invCount(S.inv, 'potion_red') > 0) opts.push({ label: 'Show him the red potion', fn: red });
    opts.push({ label: 'Watch, and leave him to it', fn: () => { CH.raiseSkill(P, 'alchemy', 0.5); remember(n, day, 'Watched me brew, and asked good questions', { aff: 1 }); this.say('The workbench', 'You watch him work for a while. He talks the whole time without noticing he is doing it: Enfine herb ground to the size of sand, not dust; water that has been boiled and let cool; the spell said over it while it is still warm, not hot. You learn more in an hour than a book would teach you.', [{ label: 'Go', fn: back }]); } });
    this.say('The workbench', `Nfirea sweeps half the workbench clear with his forearm, blue flasks clinking, and puts a pestle in your hand. "Enfine herb. Ground fine, but not too fine. Then into the water, then the heat, then the spell. The spell's the easy part." He pushes his fringe out of his eyes. "The heat is where everyone goes wrong."${skilled ? '\n\nHe watches your hands for a moment. "Oh, you\'ve done this before. Let\'s try a proper one, then."' : ''}`, opts);
  }

  // A drinking match with Gagaran: mug for mug, the first to put their head on the table pays for the lot.
  static DRINK_STAKES = [0, 50, 200];
  w_talk_drink(n) {
    const S = this.g.S, h = hourOf(S.t), race = RACES[S.player.race] || {};
    if (race.undead) return 'you cannot drink';
    if (h >= 2 && h < 17) return 'in the evening';
    if (n.drank === dayOf(S.t)) return 'once a day';
    if ((S.coin || 0) < 30) return `you need ${fmtCoins(30)} for the drinks`;
    return null;
  }
  // your chance to keep the r-th mug down, and hers
  drinkOdds(r) {
    const A = CH.effAttrs(this.g.S.player);
    return { you: Math.max(0.05, Math.min(0.97, 0.97 - 0.1 * r + ((A.con || 10) - 10) * 0.025)), her: Math.max(0.05, Math.min(0.97, 1.0 - 0.07 * r)) };
  }
  s_talk_drink(n) {
    const g = this.g, S = g.S, day = dayOf(S.t), MUG = 3;
    n.drank = day;
    const done = () => this.finish();
    const play = (stake) => {
      const bill = (r) => r * 2 * MUG;
      const lose = (r, out) => {
        const pay = Math.min(S.coin || 0, stake + bill(r));
        S.coin -= pay;
        g.setFlag('gagaran.drink_lost', (S.flags['gagaran.drink_lost'] || 0) + 1);
        remember(n, day, out ? 'Drank with me till they fell over. Good company' : 'Drank with me, and knew when to stop', { aff: out ? 4 : 2 });
        if (out) {
          g.advanceTime(4 * HOUR);
          g.journal(`You lost a drinking match to Gagaran of the Blue Rose after ${r} mugs, and woke four hours later under the table. It cost ${fmtCoins(pay)}.`);
          return this.say('Under the table', `The room tilts gently to one side and keeps going. The last thing you hear is Gagaran's laugh, a long way up.\n\nYou wake up four hours later with your cheek on the floorboards and someone's cloak over you. Gagaran has gone; the innkeeper says she paid nothing and you owe ${fmtCoins(pay)}. He also says she carried you there herself, and put the cloak on you, and told him to leave you be.`, [{ label: 'Get up, slowly', fn: done }]);
        }
        g.journal(`You gave up a drinking match to Gagaran after ${r} mugs. It cost ${fmtCoins(pay)}.`);
        this.say('The match', `You push the mug away. "Hah! Knows when to quit. That's more than I can say for most." Gagaran drains yours as well as hers, and you pay ${fmtCoins(pay)}.`, [{ label: 'Go', fn: done }]);
      };
      const win = (r) => {
        S.coin = (S.coin || 0) + stake;
        g.setFlag('gagaran.drink_won', (S.flags['gagaran.drink_won'] || 0) + 1);
        remember(n, day, 'Drank me under the table. Me!', { aff: 8, trust: 3 });
        g.journal(`You drank Gagaran of the Blue Rose under the table after ${r} mugs${stake ? `, and won ${fmtCoins(stake)}` : ''}. The inn will talk about it for a week.`, true);
        const nth = r % 100 >= 11 && r % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][r % 10] || 'th';
        this.say('The match', `Gagaran lifts the ${r}${nth} mug, looks at it with great dignity, and puts her forehead down on the table beside it with a sound like a dropped anvil. The whole inn roars.\n\nA moment later one eye opens. "...Again tomorrow," she says into the wood. "I wasn't ready."${stake ? ` The innkeeper counts ${fmtCoins(stake)} from her purse into your hand, and puts the drinks on her slate.` : ' The drinks go on her slate.'}`, [{ label: 'Go, while you can still walk', fn: done }]);
      };
      const round = (r) => {
        const o = this.drinkOdds(r), lines = ['The first mug goes down like water.', 'The second. Gagaran wipes her mouth with the back of her hand.', 'The third. Somebody at the next table starts keeping count out loud.', 'The fourth. The room is warmer than it was.', 'The fifth. Half the inn is watching now.', 'The sixth. The floor has opinions about which way is down.', 'The seventh. Gagaran is singing something about a goat.', 'The eighth. You can no longer feel your face, and Gagaran\'s grin has gone slightly crooked.'];
        this.say('The match', `${lines[Math.min(r - 1, lines.length - 1)]}${r > lines.length ? ` (Mug ${r}.)` : ''}`, [
          { label: `Drink (Constitution ${Math.round(o.you * 100)}%)`, fn: () => {
            if (Math.random() >= o.you) return lose(r, true);
            if (Math.random() >= o.her) return win(r);
            round(r + 1);
          } },
          { label: 'Push the mug away', fn: () => lose(r - 1, false) },
        ]);
      };
      round(1);
    };
    const stakes = Scenes.DRINK_STAKES.filter((v) => v === 0 || (S.coin || 0) >= v + 30);
    this.say('The match', `"Innkeeper! Two." Gagaran pulls out the stool across from her with her foot. "Mug for mug. First one to put their head on the table pays for the lot." She cracks her knuckles. "And a little something on top, if you're brave."`, [
      ...stakes.map((v) => ({ label: v ? `"${fmtCoins(v)} says I outlast you."` : '"Just the drinks."', fn: () => play(v) })),
      { label: '"On second thought..."', fn: () => { remember(n, day, 'Backed out of a drink', { aff: -1 }); this.say('The match', '"Coward!" She drinks both mugs.', [{ label: 'Go', fn: done }]); } },
    ]);
  }

  // A bout with Brain in your guild, after he shows you how fast fast is.
  w_talk_brain(n) {
    const S = this.g.S;
    if (!S.companions?.[n.id] && !n.guildNPC) return 'only once he is yours';
    if (n.away) return 'he is away';
    if (n.sparred === dayOf(S.t)) return 'once a day';
    if (this.hurtFrac() < 0.5) return 'you are hurt';
    return null;
  }
  s_talk_brain(n) {
    const g = this.g, S = g.S, day = dayOf(S.t);
    const bout = () => this.fight({
      enemies: [unitFromMonster('brain', 'enemy', { lvl: n.lvl || MONSTERS.brain.lvl })], title: 'Sparring: Brain Unglaus', solo: true, canFlee: false,
      meta: { duel: true, spar: true, solo: true, lethal: false, yieldText: 'The edge of Brain\'s katana rests on your collarbone, light as a feather. "Dead," he says, and takes it away.' },
    }, (res) => {
      n.sparred = day;
      if (res.state === 'victory') {
        g.setFlag('brain.spar_won', (S.flags['brain.spar_won'] || 0) + 1);
        remember(n, day, 'Beat me with the sword. Fairly', { aff: 10, trust: 4 });
        g.journal('You beat Brain Unglaus in a bout with live blades, stopped short. He did not take it well, and then he did.', true);
        return this.say('Brain', 'Brain stares at the point of your blade for a long moment. Then he laughs, short and surprised. "There it is. Someone stronger." He sheathes the katana. "Again tomorrow. I want to see that again, slower."', [{ label: 'Go', fn: () => this.finish() }]);
      }
      remember(n, day, 'Sparred with me', { aff: 3 });
      this.say('Brain', '"You watch my hands. Don\'t. Watch the shoulders; the hands lie." He offers you his. "Again tomorrow, if you want."', [{ label: 'Go', fn: () => this.finish() }]);
    });
    const show = () => this.say('Brain', 'Brain flips a copper coin into the air with his thumb. You do not see the sword leave the scabbard. You hear it go back in.\n\nTwo halves of the coin land in the dirt, a hand apart.\n\n"That\'s all it is," he says. "Seeing where it will be, and being there first. I spent ten years on that." He draws again, slowly this time, and waits. "Your turn."', [
      { label: 'Face him', fight: true, fn: bout },
      { label: '"Another day."', fn: () => this.finish() },
    ]);
    this.say('Brain', '"Live blades, stopped short. First to yield." Brain walks out to a clear patch of ground and turns. "Want to see something first?"', [
      { label: 'Face him now', fight: true, fn: bout },
      { label: '"Show me."', fn: show },
      { label: '"Another day."', fn: () => this.finish() },
    ]);
  }
}
