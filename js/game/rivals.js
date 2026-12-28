// Gojo and Sukuna in the world (#455, the owner's request): how each player first sees them, and what it is to have them
// with you afterwards.
//   meetSorcerers  the first sight of them: the air is cut open and they come out of it fighting (cine/scenes/sorcerers.js).
//                  Until then nobody sees either of them about.
//   rivalTick      while they travel with you: every few days the two of them want to fight each other, and Sukuna wants
//                  to fight you. Enough trust ends each of the two for good (sim/jujutsu.js has the numbers).
// S.player.jj keeps it, for each player: { quarrelAt, duelAt } when the next of each is due, { q, d } how many there have
// been, no: how often running you have turned Sukuna down, peace and sated: over for good, day: the last day a battle
// won beside them counted.
import { BLOCKS } from '../data/blocks.js';
import { RNG, hashStr } from '../core/math.js';
import { DAY, dayOf } from '../sim/time.js';
import { remember } from '../sim/npcs.js';
import { unitFromChar } from '../rpg/combat.js';
import * as CH from '../rpg/character.js';
import { arrival, ROOM, APART } from '../cine/scenes/sorcerers.js';
import { gateWay, sharedSpot, cartsNear } from '../cine/scenes/hunter.js';
import { PAIR, arriving, buildSorcerer, PEACE_TRUST, SATED_TRUST } from '../sim/jujutsu.js';
import { startPractice } from './practice.js';
import { faceOff } from './mentortalk.js';

// ------------------------------------------------------------------ the first sight of them
export function meetSorcerers(g, invited = false) {
  const S = g.S, N = S.npcs, who = S.player.metSorcerers ? null : arriving(S), E = (id) => g.entities.npc.get(id);
  for (const id of PAIR) { const e = E(id); if (e) e.unseen = who === 'both' || who === id; }
  if (!who || g.cinema || g.tomb || g.city || g.mode !== 'explore' || g.ui.modalOpen()) return;
  const cast = PAIR.filter((id) => who === 'both' || who === id), es = cast.map(E);
  if (es.some((e) => !e?.model || e.talking || e.sceneHidden)) return;
  const p = g.player.body.pos, a = es[0].body.pos, b = es[1]?.body.pos, two = b && Math.hypot(a.x - b.x, a.z - b.z) < 9 && Math.abs(a.y - b.y) < 1.5;
  const f = two ? { x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2 } : a;
  const x = p.x - f.x, y = p.y - f.y, z = p.z - f.z, d = Math.hypot(x, y, z);
  if (d > 14 || d < 0.1 || Math.abs(y) > 3 || (!invited && performance.now() < (es[0].gateAt || 0))) return;
  if (d > 1.5 && g.world.raycast(f.x, f.y + 1.4, f.z, x / d, y / d, z / d, d, (k) => BLOCKS[k]?.solid)) return;
  const room = sharedSpot(invited?.spot, f) || gateWay(g.world, f, p, ROOM, cartsNear(g, f));
  if (!room && d > 5 && !invited) { es[0].gateAt = performance.now() + 400; return; } // (no room for it here: a few steps on there will be)
  if (!invited && g.coop?.online) return g.coop.pairIntro.request(room);
  const spot = room || { x: a.x, y: a.y, z: a.z, yaw: Math.atan2(x, z) * 180 / Math.PI }, way = spot.way ?? spot.yaw;
  const scene = arrival(spot, spot.yaw, invited?.preset || { gojo: N.gojo?.preset, sukuna: N.sukuna?.preset }, who, way);
  for (const e of es) { e.talking = e.sceneHidden = true; e.model.visible = false; }
  const P = g.playCinema(scene, { eventId: 'arrival', onEnd: ({ skipped }) => {
    S.player.metSorcerers = dayOf(S.t) || 1;
    const s = Math.sin(way * Math.PI / 180), c = Math.cos(way * Math.PI / 180);
    es.forEach((e, i) => { // (where the scene left them)
      const l = who === 'both' ? (cast[i] === 'gojo' ? -APART : APART) : 0, pos = e.body.pos;
      e.talking = e.sceneHidden = e.unseen = false;
      pos.x = spot.x + c * l; pos.z = spot.z - s * l; pos.y = g.world.surfaceY(Math.floor(pos.x), Math.floor(pos.z), spot.y, 2, 3) ?? spot.y; e.yaw = spot.yaw * Math.PI / 180;
      if (e.model) e.model.visible = true;
    });
    if (skipped && P.tempestId && !P.tempestRemote && g.coop?.online) g.coop.pairIntro.command(P.tempestId, true);
  } });
  if (invited) {
    P.tempestId = invited.id;
    if (invited.time > 0.05) P.seek(invited.time);
    P.onAdvance = (time) => g.coop.pairIntro.command(invited.id, false, time);
  }
}

// ------------------------------------------------------------------ with you
const trust = (S, id) => S.npcs[id]?.trust || 0;
// travelling with you of his own will, on his feet and fit to fight
export function beside(S, id) {
  const c = S.companions?.[id];
  return !!(c && S.party?.includes(id) && S.npcs?.[id]?.alive && !c.thrall && !c.mission && !c.waitAt && !(c.injured > 0) && (c.hp ?? 1) > 0);
}
const mine = (S) => (S.player.jj ||= {});
const due = (S, key, n, from, to) => S.t + new RNG(hashStr(`jj:${S.created ?? 0}:${key}:${n}`)).float(from, to) * DAY;
export const QUARREL_DAYS = [2, 4], DUEL_DAYS = [3, 5]; // days between one and the next
export const GAIN = { battle: 2, bout: 3, between: 3, won: 10, lost: 4, answer: 2, no: -4 }; // what each moves their trust
// Somewhere two of them can go at it: out in the open, with nothing else going on.
const open = (g) => !g.tomb && !g.city && !g.aboard && !g.S.road && !g.S.abroad && !g.interior?.() && !g.entities?.packs?.some((p) => p.inFight);

export function rivalTick(g) {
  const S = g.S;
  if (!S?.party || g.mode !== 'explore' || g.cinema || S.dead || !(S.party.includes('gojo') || S.party.includes('sukuna'))) return;
  const J = mine(S), G = beside(S, 'gojo'), K = beside(S, 'sukuna');
  if (!G && !K) return;
  // a battle won with them beside you: once a day, they think a little better of you for it
  const won = S.stats?.won || 0;
  if (J.won == null || won < J.won) J.won = won;
  else if (won > J.won) {
    J.won = won;
    if (J.day !== dayOf(S.t)) {
      J.day = dayOf(S.t);
      const who = [G && 'gojo', K && 'sukuna'].filter(Boolean);
      for (const id of who) S.npcs[id].trust = Math.min(100, trust(S, id) + GAIN.battle);
      g.journal(`${who.length > 1 ? 'Gojo and Sukuna both like' : who[0] === 'gojo' ? 'Gojo likes' : 'Sukuna likes'} the way you fight. (+${GAIN.battle} trust${who.length > 1 ? ' each' : ''}, once a day)`);
    }
  }
  if (K && !J.sated) J.duelAt ??= due(S, 'duel', 0, 1.5, 3);
  if (G && K && !J.peace) J.quarrelAt ??= due(S, 'quarrel', 0, 0.5, 1.5);
  if (g.ui.modalOpen() || !open(g) || performance.now() < (g.rivalWait || 0)) return;
  if (G && K && !J.peace && trust(S, 'gojo') >= PEACE_TRUST && trust(S, 'sukuna') >= PEACE_TRUST) return peace(g, J);
  if (K && !J.sated && trust(S, 'sukuna') >= SATED_TRUST) return sated(g, J);
  if (K && !J.sated && S.t >= J.duelAt) return challenge(g, J, G);
  if (G && K && !J.peace && S.t >= J.quarrelAt) return quarrel(g, J);
}
const later = (g, S, fn) => setTimeout(() => { if (g.S === S && g.mode === 'explore' && !g.ui.modal) fn(); }, 60); // (once the world is back on the screen)
const go = (label = 'Go on') => [{ label, fn: () => {} }];
const both = (S, day, text, n) => { for (const id of PAIR) remember(S.npcs[id], day, text, { trust: n }); };

// ---- the two of them
const SPARKS = [
  '"You breathe very loudly," says Sukuna.\n\n"You\'ve been counting my breaths?" says Gojo. "That\'s sweet."\n\nEverything on the road that has legs has stopped singing. They are both looking straight ahead, and they are both smiling, and there is a line in the ground between them that was not there a moment ago.',
  'You notice that you are walking alone. They have stopped, thirty paces back, one on each side of the road.\n\n"We never finished," says Sukuna.\n\n"No," Gojo agrees. He is rolling up a sleeve. "We got rudely interrupted by a whole other world."',
  '"Say that again," says Gojo, quite pleasantly.\n\nSukuna says it again. You did not hear it the first time either. A tree some way behind Gojo slides in half, and stays standing out of sheer surprise.',
  'It is about breakfast. You are almost sure that it is about breakfast. But the grass has gone flat in a ring round both of them, and Gojo has pushed his blindfold up with one thumb.\n\n"Ten minutes," he says to you. "Twenty if he\'s been practicing."',
  '"He is in my light," says Sukuna.\n\nThe sun is on the other side of the sky. Gojo, very slowly, takes one step to the left, until it is true.',
];
const EVEN = '"It doesn\'t count," Gojo tells you, "if nobody\'s cross at the end." Sukuna is cross. "There we are, then," says Gojo.';
const SETTLED = {
  gojo: 'Gojo is sitting on the grass with his legs stuck out in front of him, and not a mark on him. "Did you see the bit with the wall? There wasn\'t a wall. I\'m calling it the bit with the wall."\n\n"Again," says Sukuna, from some way off. "Not now. Soon."',
  sukuna: 'Sukuna wipes his hands on Gojo\'s sleeve, and gives him it back.\n\n"All right," says Gojo to the sky. He sounds delighted. "All right! That one was yours. Don\'t tell my students."',
};
export function betweenChance(S) {
  const cha = CH.effAttrs(S.player).cha || 10;
  return Math.max(0.1, Math.min(0.95, 0.3 + (cha - 10) * 0.03 + (trust(S, 'gojo') + trust(S, 'sukuna')) / 500));
}
function quarrel(g, J) {
  const S = g.S, p = betweenChance(S), day = dayOf(S.t), next = () => { J.q = (J.q || 0) + 1; J.quarrelAt = due(S, 'quarrel', J.q, ...QUARREL_DAYS); };
  g.ui.choice(`${SPARKS[(J.q || 0) % SPARKS.length]}\n\n(They want to fight each other. They will stop wanting to once both of them trust you ${PEACE_TRUST} or more: Gojo ${Math.round(trust(S, 'gojo'))}, Sukuna ${Math.round(trust(S, 'sukuna'))}.)`, [
    { label: 'Let them have it out, and watch', fn: () => { next(); bout(g, J, 'Let the two of us have it out'); } },
    { label: `Step between them (${Math.round(p * 100)}%)`, fn: () => {
      next();
      if (Math.random() < p) {
        both(S, day, 'Stepped between the two of us, and is still alive', GAIN.between);
        g.ui.choice(`You walk into the middle of it and stand there.\n\nNothing happens for a while. It takes some doing, that nothing: you can feel both of them doing it.\n\n"Well, I\'m not moving them," says Gojo at last.\n\nSukuna looks at you for a long moment. "You have either no sense," he says, "or no fear. I should like to know which."\n\n(+${GAIN.between} trust with each of them)`, go());
      } else g.ui.choice('You walk into the middle of it, and are lifted out again, by the collar, and put down under a tree. You are not sure which of them did it.', [{ label: 'Watch from the tree', fn: () => bout(g, J, 'Tried to stop us, and stayed to watch') }]);
    } },
    { label: 'Keep walking', fn: () => { next(); g.ui.choice('There is a good deal of noise behind you. You don\'t look round.\n\nThey catch you up an hour later, one on each side of the road. There is grass in Gojo\'s hair, and Sukuna has one sleeve. Neither of them will say who won.', go()); } },
  ]);
}
// The two of them fight it out in front of you, in earnest and with copies of themselves: neither is any the worse for it.
function bout(g, J, why, extra = null) {
  const S = g.S;
  const err = startPractice(g, 'gojo', ['gojo'], ['sukuna'], { watch: true, title: 'Gojo against Sukuna', note: 'they fight in earnest, and are none the worse for it', onDone: (res) => {
    g.rivalWait = performance.now() + 4000;
    if (res.left) return later(g, S, () => g.ui.choice('You turn your back on it. After a while the noise stops: it is no fun, apparently, with nobody watching.', go()));
    both(S, dayOf(S.t), why, extra ?? GAIN.bout);
    const w = res.winner === 'a' ? 'gojo' : 'sukuna', L = w === 'gojo' ? 'Sukuna' : 'Gojo';
    g.journal(`Gojo and Sukuna fought each other. ${res.decision ? `Neither went down; ${w === 'gojo' ? 'Gojo' : 'Sukuna'} had the better of it.` : `${w === 'gojo' ? 'Gojo' : 'Sukuna'} beat ${L}.`} (+${extra ?? GAIN.bout} trust with each)`);
    later(g, S, () => g.ui.choice(`${res.decision ? EVEN : SETTLED[w]}\n\n(+${extra ?? GAIN.bout} trust with each of them)`, go()));
  } });
  if (err) g.ui.toast(err);
}
function peace(g, J) {
  J.peace = true;
  g.chronicle?.(`Satoru Gojo and Ryomen Sukuna, travelling with ${g.S.player.name}, have given up fighting each other.`, 'erantel', { seen: true });
  g.ui.choice(`They have stopped at the top of a rise, one on each side of the road, and you put your bag down, because you know what that means.\n\n"You know," says Gojo, "I don\'t think I feel like it."\n\nSukuna considers this from several sides. "No," he says.\n\nNobody says anything else about it. A while later Gojo offers him half of a bun. Sukuna looks at it as if it might be a trap, and then he eats it.\n\n(Both of them trust you ${PEACE_TRUST} or more. Gojo and Sukuna will not fight each other any more.)`, go());
}

// ---- Sukuna, and you
const DARES = [
  '"Stop," says Sukuna.\n\nYou stop. So does the wind.\n\n"I have walked behind you for days, looking at the back of your neck. It is a waste of a good road." He uncrosses his arms. "Turn round. Show me what I have been following."',
  'Sukuna is standing in front of you. He was behind you.\n\n"I am not your servant," he says. "I am not your friend. I came along to see what you would turn into. I should like to look at it now."',
  '"You were quick, last time," says Sukuna. "I have been thinking about it. I do not like to be left thinking." The mouth in his palm licks its lips. "Again."',
  'There is a line across the road, a finger deep and as straight as a ruler.\n\n"On that side," says Sukuna, "you are somebody that I travel with. On this side you are interesting. Step over it."',
];
const NOT_ASKING = '"No?" says Sukuna.\n\nHe says it gently, and it is the last gentle thing.\n\n"You said that before. I was not asking."';
const AFTER = {
  won: ['He is down on one knee, and he is laughing: not a nice sound, but there is no harm in it.\n\n"There," says Sukuna. "THERE it is. Do that again some time. Do it worse."', 'Sukuna looks at his own hand, at the blood on it, and closes it.\n\n"Four hundred years," he says, "since anybody made me look at that. I shall walk with you a little further."'],
  lost: ['You are on your back. He is looking down at you with his head on one side.\n\n"Not yet," says Sukuna. "But not nothing." He steps over you and walks on. "Get up. You are in the way of the road."', '"Better," says Sukuna. You have no breath to ask him better than what. "You looked at my hands this time. Next time look at my feet."'],
};
// Sukuna as he fights you: as he is, unless he is far above you; then he holds himself down to a few levels over yours, in
// what he always wears.
export const ABOVE = 6;
export function sukunaFor(S, above = ABOVE) {
  const c = S.companions.sukuna, L = Math.max(10, CH.totalLevel(S.player) + above);
  if (CH.totalLevel(c) <= L) { const x = CH.freshen(JSON.parse(JSON.stringify(c))); x.id = 'sukuna'; return x; }
  const x = buildSorcerer('sukuna', L);
  x.preset = c.preset;
  return x;
}
function challenge(g, J, gojo) {
  const S = g.S, n = S.npcs.sukuna, day = dayOf(S.t);
  const next = () => { J.d = (J.d || 0) + 1; J.duelAt = due(S, 'duel', J.d, ...DUEL_DAYS); }, unit = () => { const u = unitFromChar(sukunaFor(S), 'enemy', { uid: 'sukuna_duel' }); u.name = n.name; return u; };
  const threat = g.threat?.([unit()], [], { solo: true, sport: true });
  const fight = () => { next(); J.no = 0; duel(g, J, unit()); };
  if ((J.no || 0) >= 2) return g.ui.choice(NOT_ASKING, [{ label: 'Defend yourself', threat, fn: fight }]);
  g.ui.choice(`${DARES[(J.d || 0) % DARES.length]}\n\n(Sukuna follows nobody. He will want to fight you every few days until his trust in you is ${SATED_TRUST}; it is ${Math.round(trust(S, 'sukuna'))}. It is a fight between the two of you alone. If he is far above you he holds himself down to ${ABOVE} levels over yours, and nobody is hurt for long. +${GAIN.won} trust if you win, +${GAIN.lost} if you lose.)`, [
    { label: 'Fight him', threat, fn: fight },
    ...(gojo ? [{ label: '"Gojo, would you mind?"', fn: () => { next(); J.no = 0; g.ui.choice('"Me? I thought you\'d never ask." Gojo has his jacket off already. "He\'ll sulk. It\'s all right, he likes it."\n\n"This is not what I asked for," says Sukuna, and does not look away from him.', [{ label: 'Stand well back', fn: () => bout(g, J, 'Sent the other one to answer for them', GAIN.answer) }]); } }] : []),
    { label: `"Not today." (${GAIN.no} trust)`, fn: () => {
      next(); J.no = (J.no || 0) + 1;
      remember(n, day, 'Would not fight me', { trust: GAIN.no });
      g.ui.choice(`He looks at you for as long as it takes a leaf to come down.\n\n"I see," says Sukuna, and walks on. All the birds on that side of the road have gone.${J.no >= 2 ? '\n\n(You have turned him down twice running. He will not ask the next time.)' : ''}`, go());
    } },
  ]);
}
function duel(g, J, foe) {
  const S = g.S, n = S.npcs.sukuna, me = S.player, was = { hp: me.hp, mp: me.mp, sp: me.sp };
  g.startBattle({ enemies: [foe], title: 'Sukuna wants to see', solo: true, canFlee: false,
    facing: (grid, a) => { const y = g.camera?.yaw || 0; return faceOff(grid, a, { x: a.x - Math.sin(y) * 4, z: a.z - Math.cos(y) * 4 }); },
    meta: { duel: true, spar: true, solo: true, lethal: false, unhurt: true, rival: true, yieldText: `The cut stops a hair from your throat. "Dead," says Sukuna. (+${GAIN.lost} trust)` },
    onEnd: (res) => {
      const won = res.state === 'victory', k = won ? 'won' : 'lost';
      J.won = S.stats?.won || 0; // (this one has its own reward)
      g.rivalWait = performance.now() + 4000;
      remember(n, dayOf(S.t), won ? 'Beat me, when I asked for it' : 'Fought me when I asked for it', { trust: GAIN[k], aff: won ? 5 : 2 });
      Object.assign(me, { hp: Math.max(me.hp, was.hp), mp: Math.max(me.mp, was.mp), sp: Math.max(me.sp, was.sp) }); // (it costs you nothing but your breath)
      if (won) { J.wins = (J.wins || 0) + 1; g.journal(`You beat Sukuna. (+${GAIN.won} trust)`, true); } else J.losses = (J.losses || 0) + 1;
      later(g, S, () => g.ui.choice(`${AFTER[k][((won ? J.wins : J.losses) - 1) % 2]}\n\n(+${GAIN[k]} trust)`, go('Walk on')));
    } });
}
function sated(g, J) {
  J.sated = true;
  g.chronicle?.(`Ryomen Sukuna, who follows nobody, has stopped trying to fight ${g.S.player.name}.`, 'erantel', { seen: true });
  g.ui.choice(`It has been days. You have started to look over your shoulder for it.\n\n"What," says Sukuna.\n\nYou say that he has not tried to kill you lately.\n\nHe walks on for a while. "I know how it goes now," he says. "I cut you, and you are in two halves, and the road is quiet." He steps over something. "I have had quiet. It was a thousand years long."\n\nHe does not say anything more until dark.\n\n(Sukuna trusts you completely. He will not ask you to fight him any more.)`, go());
}
