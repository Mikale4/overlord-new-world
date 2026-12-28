// Gojo and Sukuna in the world (#455, the owner's request): how each player first sees them, and what it is to have them
// with you afterwards.
//   meetSorcerers  the first sight of them: the air is cut open and they come out of it fighting (cine/scenes/sorcerers.js).
//                  Until then nobody sees either of them about.
//   rivalTick      while they travel with you: every few days the two of them want to fight each other, and once a day
//                  Sukuna wants to fight you; he does not take no for an answer, and if you lose he leaves your team
//                  (#463). Enough trust ends each of the two for good (sim/jujutsu.js has the numbers).
// S.player.jj keeps it, for each player: { quarrelAt, duelAt } when the next of each is due, { q, d } how many there have
// been, leftDay: the day Sukuna last walked out on you, peace and sated: over for good, day: the last day a battle won
// beside them counted.
import { BLOCKS } from '../data/blocks.js';
import { RNG, hashStr } from '../core/math.js';
import { DAY, HOUR, dayOf } from '../sim/time.js';
import { remember } from '../sim/npcs.js';
import { unitFromChar } from '../rpg/combat.js';
import * as CH from '../rpg/character.js';
import { mainJob } from '../rpg/tree.js';
import { ITEMS } from '../data/items.js';
import { guestKit } from '../data/kits.js';
import { arrival, ROOM, APART } from '../cine/scenes/sorcerers.js';
import { gateWay, sharedSpot, cartsNear } from '../cine/scenes/hunter.js';
import { PAIR, arriving, seeking, buildSorcerer, RIVAL_TRUST, PEACE_TRUST, SATED_TRUST } from '../sim/jujutsu.js';
import { startPractice } from './practice.js';
import { faceOff } from './mentortalk.js';

// Where the one he is looking for is standing (somebody's own character: yours, or a friend's), if that is close to spot.
export function soughtAt(g, id, spot) {
  const near = (q) => q && spot && Math.hypot(q.x - spot.x, q.z - spot.z) < 24, out = (q, lvl) => ({ x: q.x, y: q.y, z: q.z, small: lvl < 60 });
  if (g.S.player.guest === id) { const q = g.mapKey() === 'world' && g.player.body.pos; return near(q) ? out(q, CH.totalLevel(g.S.player)) : null; }
  const R = [...(g.coop?.players?.values?.() || [])].find((x) => x.char?.guest === id && x.av?.m === 'world' && near(x.av));
  return R ? out(R.av, R.char.lvl || 1) : null;
}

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
  const spot = { ...(room || { x: a.x, y: a.y, z: a.z, yaw: Math.atan2(x, z) * 180 / Math.PI }) }, way = spot.way ?? spot.yaw;
  // (you, or a friend, are the other one yourself: he comes alone, and he is looking for that one: sim/asguest.js)
  const after = seeking(S, who), me = !!after && S.player.guest === after;
  // (a friend of that one, standing by: he has eyes for nobody else, and they see it happen)
  const his = after && !me && (invited ? invited.preset?.sought : soughtAt(g, after, spot)), o = his || p;
  if (after) { spot.yaw = Math.atan2(o.x - spot.x, o.z - spot.z) * 180 / Math.PI; g.player.yaw = Math.atan2(spot.x - p.x, spot.z - p.z); }
  const seek = after && { me: me || !!his, you: [o.x - spot.x, o.z - spot.z], lift: (dx, dz) => o.y - (g.world.surfaceY(Math.floor(spot.x + dx), Math.floor(spot.z + dz), o.y, 8, 16) ?? o.y), small: his ? !!his.small : CH.totalLevel(S.player) < 60 };
  const scene = arrival(spot, spot.yaw, invited?.preset || { gojo: N.gojo?.preset, sukuna: N.sukuna?.preset }, who, way, seek);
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
    if (me) soon(g, S, () => rivalFight(g, who));
  } });
  if (invited) {
    P.tempestId = invited.id;
    if (invited.time > 0.05) P.seek(invited.time);
    P.onAdvance = (time) => g.coop.pairIntro.command(invited.id, false, time);
  }
}

// He has found you, and he does not mean to talk about it: a fight, at once, the two of you alone (the owner's rule). He
// uses as much of himself as there is of you, and nobody dies of it. What it does is settle how you stand with him.
export const FOUND = { won: 15, lost: 8 };
// (as soon as the world is back on the screen, and before anybody else who is standing near introduces themselves)
const soon = (g, S, fn, n = 0) => { g.meetHold = performance.now() + 2500; setTimeout(() => { if (g.S !== S || S.dead) return; if (g.mode === 'explore' && !g.ui.modal) fn(); else if (n < 1000) soon(g, S, fn, n + 1); }, n ? 300 : 60); };
const MET = {
  gojo: { title: 'Gojo has found you', yield: 'Gojo\'s finger stops a hair from your forehead. "Bang," he says, and takes it away again.',
    won: '"Okay," says Gojo from the grass. He is grinning straight up at the sky. "Okay! That still works. I was a bit worried that one of us had got boring."\n\nHe is up again with his hands in his pockets before you see him move. "I\'m stuck here, you\'re stuck here. I\'ll be about. If you start on people, I\'ll be about a lot sooner."',
    lost: 'You are on your back, and there is a very tall man in the way of the sun.\n\n"That one\'s mine," says Gojo. He holds a hand down to you, thinks better of it, and puts it back in his pocket. "Go and get strong again. I mean it. It\'s no fun like this, and I\'ve come such a long way."' },
  sukuna: { title: 'Sukuna has found you', yield: 'The cut stops at the skin of your throat. "Too short," says Sukuna.',
    won: 'Sukuna is on one knee. He looks at that as if it were somebody else\'s.\n\n"There you are," he says, and all of his teeth are in it. "Under all that nothing. Good." He gets up. "I shall walk about in this world until you are worth the whole of me. Do not take a thousand years over it."',
    lost: 'He puts his foot on your chest, not hard, and leaves it there while he looks at the sky.\n\n"I could end it," says Sukuna. "And then I should have to stand about in this place by myself." The foot goes away. "Eat. Sleep. Kill things. Come and find me when there is something of you left to cut."' },
};
export function rivalFight(g, id) {
  const S = g.S, n = S.npcs[id], me = S.player;
  if (!n?.alive) return;
  const foe = unitFromChar(rivalFor(S, id), 'enemy', { uid: 'rival_duel' }), was = { hp: me.hp, mp: me.mp, sp: me.sp }, e = g.entities?.npc?.get(id), M = MET[id];
  foe.name = n.name;
  CH.restore(me);
  g.startBattle({ enemies: [foe], title: M.title, solo: true, canFlee: false,
    facing: (grid, a) => { const p = g.player.body.pos, q = e?.body.pos, y = g.camera?.yaw || 0; return faceOff(grid, a, q ? { x: a.x + q.x - p.x, z: a.z + q.z - p.z } : { x: a.x - Math.sin(y) * 4, z: a.z - Math.cos(y) * 4 }); },
    meta: { duel: true, spar: true, solo: true, lethal: false, unhurt: true, rival: true, yieldText: M.yield },
    onEnd: (res) => {
      const won = res.state === 'victory', gain = won ? FOUND.won : FOUND.lost, J = mine(S);
      J.found = won ? 'won' : 'lost';
      J.won = S.stats?.won || 0; // (this one has its own reward)
      g.rivalWait = performance.now() + 4000;
      Object.assign(me, was);
      remember(n, dayOf(S.t), won ? 'Beat me, the day I found them here' : 'Went down fighting, the day I found them here', { trust: gain, aff: 5 });
      g.journal(`${n.name} found you, and fought you. ${won ? 'You won.' : 'You lost.'} (+${gain} trust)`);
      soon(g, S, () => g.ui.choice(`${M[won ? 'won' : 'lost']}\n\n(+${gain} trust. ${n.name} is on the road from here on, and will join nobody he does not trust: ${RIVAL_TRUST} or more, for you.)`, go('Walk on')));
    } });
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
export const QUARREL_DAYS = [2, 4]; // days between one and the next
// Sukuna's challenge: once every day, some time tomorrow morning or afternoon (whenever the two of you are next out in the open after that)
const duelDue = (S, n) => (dayOf(S.t) + 1) * DAY + new RNG(hashStr(`jj:${S.created ?? 0}:duel:${n}`)).float(8, 17) * HOUR;
export const GAIN = { battle: 2, bout: 3, between: 3, won: 5, answer: 2 }; // what each moves their trust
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
  if (K && !J.sated && !(J.duelAt <= (dayOf(S.t) + 2) * DAY)) J.duelAt = duelDue(S, J.d || 0); // (just joined, or a save from when he asked every few days)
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
  '"Stop," says Sukuna.\n\nYou stop. So does the wind.\n\n"Since yesterday I have walked behind you, looking at the back of your neck. It is a waste of a good road." He uncrosses his arms. "Turn round. Show me what I have been following."',
  'Sukuna is standing in front of you. He was behind you.\n\n"I am not your servant," he says. "I am not your friend. I came along to see what you would turn into. I should like to look at it now."',
  '"You were quick, yesterday," says Sukuna. "I have been thinking about it. I do not like to be left thinking." The mouth in his palm licks its lips. "Again."',
  'There is a line across the road, a finger deep and as straight as a ruler.\n\n"On that side," says Sukuna, "you are somebody that I travel with. On this side you are interesting. Step over it."',
  '"You gave me an order this morning," says Sukuna. You asked him to pass the salt. "I have decided to find out whether you may."',
  'Sukuna puts his bag down in the road. You had not known that he had a bag.\n\n"It is time," he says. Nobody has told him what time it is. It is exactly the time that it was yesterday.',
  '"There are two kinds of people who walk in front of me," says Sukuna. "The kind I let." He leaves the other kind to your imagination, and cracks his knuckles, all of them.',
  'You have got as far as saying good day.\n\n"We shall see," says Sukuna.',
];
const AFTER = {
  won: ['He is down on one knee, and he is laughing: not a nice sound, but there is no harm in it.\n\n"There," says Sukuna. "THERE it is. Do that again tomorrow. Do it worse."', 'Sukuna looks at his own hand, at the blood on it, and closes it.\n\n"Four hundred years," he says, "since anybody made me look at that. I shall walk with you a little further."',
    '"Hm," says Sukuna from the ground. He gives the sky some thought. "One more day, then."\n\nHe is up before you can offer him a hand. He would have had it off at the wrist.', '"You held something back," says Sukuna.\n\nYou say that you didn\'t.\n\nHe looks almost pleased. "Then I shall have to come along," he says, "until you have something to hold."'],
  lost: ['You are on your back. He is looking down at you with his head on one side.\n\n"I follow nobody that I can put on the ground," says Sukuna. He steps over you and goes off down the road by himself. He does not look round.', '"No," says Sukuna, when you try to get up. He isn\'t angry. It\'s worse than that: he has stopped being interested. "Find me when there is more of you."\n\nHe takes his time about leaving. Nobody is going to stop him.',
    'The sky is a good deal further up than it was. A shadow goes over your face, and it is his.\n\n"I had hopes," he says. After that there are only footsteps, and they are going the other way.'],
};
const GOJO_SAYS = '\n\n"He\'ll be at the next town," says Gojo, and puts you back on your feet. "Glaring at a signpost. Give him a day."';
// Sukuna as he fights you: as he is, unless he is far above you; then he holds himself down to a few levels over yours, in
// what he always wears.
export const ABOVE = 6;
// The other of the two as he fights you the moment he has found you, when you are one of them yourself (sim/asguest.js): he
// uses only as much of himself as there is of you, in what he would have worn then.
export function rivalFor(S, id) {
  const L = CH.totalLevel(S.player), n = S.npcs?.[id], own = n?.traveler;
  if (own && CH.totalLevel(own) <= L) { const x = CH.freshen(JSON.parse(JSON.stringify(own))); x.id = id; return x; }
  const x = buildSorcerer(id, L), kit = guestKit(id, x.race, mainJob(x) || 'jb_martial');
  for (const slot of Object.keys(x.equip)) if (x.equip[slot] && (ITEMS[x.equip[slot]].lvl || 0) > L) delete x.equip[slot];
  for (const [slot, it] of Object.entries(kit.equip)) if (!x.equip[slot]) x.equip[slot] = it;
  if (n?.preset) x.preset = n.preset;
  CH.restore(x);
  return x;
}
export function sukunaFor(S, above = ABOVE) {
  const c = S.companions.sukuna, L = Math.max(10, CH.totalLevel(S.player) + above);
  if (CH.totalLevel(c) <= L) { const x = CH.freshen(JSON.parse(JSON.stringify(c))); x.id = 'sukuna'; return x; }
  const x = buildSorcerer('sukuna', L);
  x.preset = c.preset;
  return x;
}
function challenge(g, J, gojo) {
  const S = g.S, n = S.npcs.sukuna;
  const next = () => { J.d = (J.d || 0) + 1; J.duelAt = duelDue(S, J.d); }, unit = () => { const u = unitFromChar(sukunaFor(S), 'enemy', { uid: 'sukuna_duel' }); u.name = n.name; return u; };
  const threat = g.threat?.([unit()], [], { solo: true, sport: true, arena: true }); // (arena: judged with you fresh, as you start)
  // (closed with Escape, it is asked again at once: he does not take no for an answer)
  g.ui.choice(`${DARES[(J.d || 0) % DARES.length]}\n\n(Sukuna follows nobody. Once a day he wants to fight you, the two of you alone, until his trust in you is ${SATED_TRUST}; it is ${Math.round(trust(S, 'sukuna'))}. If he is far above you he holds himself down to ${ABOVE} levels over yours, you start fresh, and nobody is hurt for long. Win, and he trusts you ${GAIN.won} more. Lose, and he leaves your team.)`, [
    { label: 'Fight him', threat, fn: () => { next(); duel(g, J, unit()); } },
    ...(gojo ? [{ label: '"Gojo, would you mind?"', fn: () => { next(); g.ui.choice('"Me? I thought you\'d never ask." Gojo has his jacket off already. "He\'ll sulk. It\'s all right, he likes it."\n\n"This is not what I asked for," says Sukuna, and does not look away from him.', [{ label: 'Stand well back', fn: () => bout(g, J, 'Sent the other one to answer for them', GAIN.answer) }]); } }] : []),
  ]);
}
function duel(g, J, foe) {
  const S = g.S, n = S.npcs.sukuna, me = S.player, was = { hp: me.hp, mp: me.mp, sp: me.sp };
  CH.restore(me); // (he waits until you have your breath back; it is as it was once it is over)
  g.startBattle({ enemies: [foe], title: 'Sukuna wants to see', solo: true, canFlee: false,
    facing: (grid, a) => { const y = g.camera?.yaw || 0; return faceOff(grid, a, { x: a.x - Math.sin(y) * 4, z: a.z - Math.cos(y) * 4 }); },
    meta: { duel: true, spar: true, solo: true, lethal: false, unhurt: true, rival: true, yieldText: 'The cut stops a hair from your throat. "Dead," says Sukuna. He leaves your team.' },
    onEnd: (res) => {
      const won = res.state === 'victory', gojo = beside(S, 'gojo');
      J.won = S.stats?.won || 0; // (this one has its own reward)
      g.rivalWait = performance.now() + 4000;
      remember(n, dayOf(S.t), won ? 'Beat me, when I asked for it' : 'Could not stand up to me', { trust: won ? GAIN.won : 0, aff: won ? 5 : 0 });
      Object.assign(me, was); // (it costs you nothing but your breath)
      if (won) { J.wins = (J.wins || 0) + 1; g.journal(`You beat Sukuna. (+${GAIN.won} trust)`, true); } else { J.losses = (J.losses || 0) + 1; walkOut(g, J); }
      const L = AFTER[won ? 'won' : 'lost'];
      later(g, S, () => g.ui.choice(`${L[((won ? J.wins : J.losses) - 1) % L.length]}${won ? `\n\n(+${GAIN.won} trust)` : `${gojo ? GOJO_SAYS : ''}\n\n(Sukuna has left your team, with what he is wearing. He is on the road again: find him there and ask him back, any day but today.)`}`, go('Walk on')));
    } });
}
// He has beaten you, and he follows nobody he can beat (#463): off your team, and back on his own road from here
// (sim/roamers.js). He will not hear of coming back before tomorrow (sim/jujutsu.js rivalErr).
function walkOut(g, J) {
  const S = g.S, name = S.companions.sukuna?.name || S.npcs.sukuna.name;
  J.leftDay = dayOf(S.t);
  delete J.duelAt;
  g.toRoad('sukuna', { why: 'Walked out on them: I follow nobody I can beat', sore: 0 });
  g.journal(`${name} beat you, and has left your team.`, true);
}
function sated(g, J) {
  J.sated = true;
  g.chronicle?.(`Ryomen Sukuna, who follows nobody, has stopped trying to fight ${g.S.player.name}.`, 'erantel', { seen: true });
  g.ui.choice(`It has been days. You have started to look over your shoulder for it.\n\n"What," says Sukuna.\n\nYou say that he has not tried to kill you lately.\n\nHe walks on for a while. "I know how it goes now," he says. "I cut you, and you are in two halves, and the road is quiet." He steps over something. "I have had quiet. It was a thousand years long."\n\nHe does not say anything more until dark.\n\n(Sukuna trusts you completely. He will not ask you to fight him any more.)`, go());
}
