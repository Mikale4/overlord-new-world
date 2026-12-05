// Dragon Hunt on the grass, the night the workers go into the Tomb (sim/live_events.js workers_raid). The story's:
// Parpatra Ogrion's team stays up top to look for a second way in; the Pleiades summon eight Nazarick Old Guarders,
// take them front and rear and wipe them out, Parpatra holding off three at once; their bodies are taken in and put
// to use. Which of the Pleiades come out (Yuri Alpha and Entoma here), every line, the chance to stand with Dragon
// Hunt or watch, and what comes of it if they win (the maids go back in and leave them be) are this game's.
//
// The choice comes at the moment the skeletons climb out of the grass, if you are there and free to make it:
//   - stand with them: a real fight beside the five of them against the eight (rpg/battle via game.js startBattle);
//   - watch from the camp: the same fight played out in front of you without you (game.js spectateBout);
//   - keep out of it (or arrive after it): the beats that follow play it out as the story has it;
//   - if you serve the Tomb, stand with the Pleiades' summons against them.
// Win (theirs or yours), and 'dragonhunt.saved' is set: the later beats send them home instead.
import { unitFromMonster } from '../rpg/combat.js';
import * as NZ from '../rpg/nazarick.js';
import * as CH from '../rpg/character.js';

export const DH = ['parpatra', 'dh2', 'dh3', 'dh4', 'dh5'];
export const OG = ['og1', 'og2', 'og3', 'og4', 'og5', 'og6', 'og7', 'og8'];
const DH_NAME = 'A worker of Dragon Hunt';

// Dragon Hunt as battle units, each tied to the actor standing on the grass (so they start where they stand)
export function dhUnits(L, side) {
  const A = L.run?.actors || {};
  return DH.filter((k) => A[k] && A[k].pose !== 'dead').map((k) => {
    const u = k === 'parpatra' ? unitFromMonster('parpatra', side, { uid: 'dh_parpatra' }) : unitFromMonster('worker', side, { uid: 'dh_' + k, name: DH_NAME, model: A[k].preset });
    u.ent = A[k]; u.key = k;
    if (side === 'ally') u.controlled = false;
    return u;
  });
}
export function guardUnits(L, side) {
  const A = L.run?.actors || {};
  return OG.filter((k) => A[k] && A[k].pose !== 'dead').map((k) => {
    const u = unitFromMonster('old_guarder', side, { uid: 'og_' + k });
    u.ent = A[k]; u.key = k;
    if (side === 'ally') u.controlled = false;
    return u;
  });
}

// the moment: put to you, unless you came on it late (quick) or the night has already settled it
export function ambush(g, L, quick) {
  const S = g.S;
  if (quick || g.flag('dragonhunt.saved') || g.flag('dragonhunt.lost') || g.flag('dragonhunt.decided')) return;
  if (!L.run?.actors.parpatra) return;
  g.setFlag('dragonhunt.decided', 1);
  const servant = NZ.naz(S).stance === 'servant';
  const opts = [
    { label: 'Run to them and stand with Dragon Hunt', threat: g.threat(guardUnits(L, 'enemy'), dhUnits(L, 'ally')), fn: () => fight(g, L) },
    { label: 'Watch from the camp', fn: () => watch(g, L) },
    ...(servant ? [{ label: 'Stand with the Pleiades\' summons', threat: g.threat(dhUnits(L, 'enemy'), guardUnits(L, 'ally')), fn: () => betray(g, L) }] : []),
    { label: 'Keep out of it', fn: () => { g.setFlag('dragonhunt.seen', 1); } },
  ];
  g.ui.choice('Out on the grass, the two maids stop a stone\'s throw from Dragon Hunt. The one in spectacles bows, very properly, as if to guests at a door.\n\nThen the ground opens. Grey hands come up out of the grass, and rusted mail, and round shields: eight skeletons in old armour climb out of the earth, four in front of the old men and four behind them.\n\n"Back to back!" Parpatra sets his spear. "They have us front and rear!"', opts);
}

// you run to them: the fight is on the grass where they stand, you at Parpatra's side
function fight(g, L) {
  const R = L.run, P = R?.actors.parpatra;
  if (!P) return;
  g.setFlag('dragonhunt.seen', 1); g.setFlag('dragonhunt.stood', 1);
  CH.addKarma(g.S.player, 3);
  g.placePlayer({ x: Math.floor(P.body.pos.x) + 2, z: Math.floor(P.body.pos.z) }, -Math.PI / 2);
  const allies = dhUnits(L, 'ally'), enemies = guardUnits(L, 'enemy');
  g.startBattle({ enemies, allies, title: 'The Old Guarders, on the grass by the Tomb', canFlee: false, from: R.actors.og1?.body.pos, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
    if (g.S.naz?.stance === 'servant') NZ.addFavor(g.S, -10);
    after(g, L, res.state === 'victory', allies, enemies, 'fought');
  } });
}
// you watch it from the camp: the same fight, fought out without you
function watch(g, L) {
  const R = L.run, P = R?.actors.parpatra;
  if (!P) return;
  g.setFlag('dragonhunt.seen', 1);
  const a = dhUnits(L, 'ally'), b = guardUnits(L, 'enemy');
  const mid = { x: P.body.pos.x, y: P.body.pos.y, z: P.body.pos.z };
  g.spectateBout(null, null, null, { units: { a, b }, mid, bell: false, title: 'Dragon Hunt against the Old Guarders', nameA: 'Dragon Hunt', nameB: 'The Old Guarders', note: 'from the camp', from: 'From the camp', onDone: (r) => after(g, L, r.winner === 'a', a, b, 'watched') });
}
// you serve the Tomb: you go in with the skeletons
function betray(g, L) {
  const R = L.run, P = R?.actors.parpatra;
  if (!P) return;
  g.setFlag('dragonhunt.seen', 1);
  g.placePlayer({ x: Math.floor(P.body.pos.x), z: Math.floor(P.body.pos.z) - 5 }, 0);
  const enemies = dhUnits(L, 'enemy'), allies = guardUnits(L, 'ally');
  g.startBattle({ enemies, allies, title: 'Dragon Hunt, on the grass by the Tomb', canFlee: false, from: P.body.pos, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
    const S = g.S;
    if (res.state === 'victory') { NZ.addFavor(S, 10); CH.addKarma(S.player, -10); }
    after(g, L, false, enemies, allies, res.state === 'victory' ? 'betrayed' : 'betrayed_lost');
  } });
}

// How it came out. Their side won: the maids go back in, and Dragon Hunt go home (this game's). Otherwise the beats
// that follow (sim/live_events.js) play out the end the story gives them.
function after(g, L, won, dh, og, how) {
  const S = g.S, A = L.run?.actors || {};
  // those who went down in the fight lie where they fell
  for (const u of [...dh, ...og]) if (!u.alive && A[u.key]) { A[u.key].state = 'dead'; A[u.key].pose = 'dead'; }
  if (won) {
    g.setFlag('dragonhunt.saved', 1);
    NZ.addHeat(S, how === 'fought' ? 10 : 4);
    const left = DH.filter((k) => A[k] && A[k].pose !== 'dead').length;
    const door = L.run.def.door;
    L.beat({ act: OG.map((k) => [k, 'dead']), go: door ? [['yuri', { x: door.x - 1, z: door.z + 2 }], ['entoma', { x: door.x + 1, z: door.z + 2 }]] : [] }, false);
    g.journal(how === 'fought' ? `You stood with Parpatra Ogrion's Dragon Hunt on the grass by the Tomb against eight skeletons in old armour, and won. ${left} of the five of them are alive.` : `You watched Parpatra Ogrion's Dragon Hunt beat eight skeletons in old armour on the grass by the Tomb. ${left} of the five of them are alive.`, true);
    return g.ui.choice(`The last of the skeletons falls apart in the grass.\n\nThe maid in spectacles looks at the bones for a long moment, and then at ${how === 'fought' ? 'you' : 'the old men'}. "Eight Old Guarders," she says. "Our orders were that they would deal with whoever stayed outside. They have not." She straightens her cuffs. "I will report it as it happened. Entoma, come."\n\nThe two of them walk back to the black doors and go in, and the doors close behind them.\n\nParpatra leans on his spear, breathing hard. "Sixty years at this," he says. "${how === 'fought' ? 'And I have never been so glad of a stranger.' : 'And they still sent me home.'}" He looks at the doors. "Nobody who went down there is coming back up. Dragon Hunt, we are going home."`, [{ label: 'Continue', fn: () => {} }]);
  }
  g.setFlag('dragonhunt.lost', 1);
  if (how === 'fought') g.ui.choice('The skeletons beat you down into the grass, and walk over you as if you were not there, toward the old men.\n\nYou lie with your face in the wet grass and listen to the end of it. You cannot get up.', [{ label: 'Continue', fn: () => {} }]);
  else if (how === 'betrayed') g.ui.choice('The last of Dragon Hunt goes down. The maid in spectacles inclines her head to you. "Thank you," she says. "The master will hear of it."', [{ label: 'Continue', fn: () => {} }]);
  else if (how === 'watched') {
    const fell = og.filter((u) => !u.alive).length;
    g.ui.choice(`The old men fight back to back to the last of them. ${fell ? `They take ${fell === 1 ? 'one of the skeletons' : fell + ' of the skeletons'} apart before the end` : 'Not one of the skeletons goes down'}, and then there is nobody standing on the grass but the dead in their old armour.\n\nThe maids have not moved the whole time.`, [{ label: 'Continue', fn: () => {} }]);
  }
  else if (how === 'betrayed_lost') g.ui.choice('The old men beat you down into the grass. They do not get any further. The skeletons close round them.', [{ label: 'Continue', fn: () => {} }]);
}
