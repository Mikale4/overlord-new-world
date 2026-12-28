import * as CH from '../rpg/character.js';
import { guestTo } from '../rpg/guests.js';
import { isPlayed, whoIs } from '../data/follows.js';
import { stopsOf, onTheRoad, BESIDE } from './roamers.js';
import { dayOf } from './time.js';
import { RNG, hashStr } from '../core/math.js';

export const sorcerers = {
  gojo: { name:'Satoru Gojo', title:'The Strongest Teacher', karma:140 },
  sukuna: { name:'Ryomen Sukuna', title:'King of Curses', karma:-500 }
};
export const PAIR = Object.keys(sorcerers);
export const otherOf = (id) => (id === 'gojo' ? 'sukuna' : id === 'sukuna' ? 'gojo' : null);

// ---- How they came, and what is between them (#455, the owner's rules). They come out of one cut in the air in the
// middle of a fight (cine/scenes/sorcerers.js, game/rivals.js), and keep to the same road from then on, a few metres
// apart (sim/roamers.js). With one of them on your team the other will not join you under RIVAL_TRUST; with both in your
// party they fight each other now and then until each trusts you PEACE_TRUST; and Sukuna, who follows nobody, wants to
// fight you every day until his trust in you is SATED_TRUST, and leaves your team if you lose.
export const RIVAL_TRUST = 75, PEACE_TRUST = 90, SATED_TRUST = 100;
const trustOf = (S, id) => S.npcs?.[id]?.trust || 0;
// How often they are easy with each other rather than sharp in what they say (data/banter.js), 0 to 1: never at first, up
// to half the time as both come to trust you, and always once they have given up fighting.
export const easyShare = (S) => (S?.player?.jj?.peace ? 1 : Math.max(0, Math.min(0.5, (Math.min(...PAIR.filter((id) => S?.player?.guest !== id).map((id) => trustOf(S, id))) - 40) / 80)));
// on your team: in your party, your guild or your lair
export const serves = (S, id) => !!(S.party?.includes(id) || (S.made?.[id] && !S.made[id].gone && S.npcs?.[id]?.guildNPC && S.companions?.[id]));
const NO_SAY = {
  gojo: '"With him?" The smile stays exactly where it is. "I\'d be up every night, watching him watch you. No. Ask me when I\'d take your word for it that he\'ll behave."',
  sukuna: '"He is with you." Sukuna looks at you as if you had offered him a plate that somebody else had eaten from. "I do not share a road with him because an ant has asked me to."',
};
// ... and to the other one himself, when that is who you are (sim/asguest.js)
const NO_YOU = {
  gojo: '"With YOU?" Gojo laughs for so long that he has to sit down. Then he stops. "No, but really. You\'d have to convince me first. I\'m quite hard to convince. It\'s the eyes."',
  sukuna: '"You are asking me," says Sukuna, very slowly, "to walk behind you." A tree falls over, some way off. "Earn it. Then ask me again."',
};
// Why this one won't join you while the other is on your team; null: he will.
export function rivalErr(S, id) {
  const o = otherOf(id);
  if (o && S.player?.guest === o && !serves(S, id) && trustOf(S, id) < RIVAL_TRUST) return `${NO_YOU[id]}\n\n(You are ${sorcerers[o].name}: ${sorcerers[id].name} will not join you until his trust in you is ${RIVAL_TRUST} or more. It is ${Math.round(trustOf(S, id))} now.)`;
  if (id === 'sukuna' && S.player?.jj?.leftDay === dayOf(S.t || 0) && !serves(S, id)) return '"I can still see the shape of you in the grass," says Sukuna. "Ask me tomorrow."\n\n(He beat you today, and left your team for it. He will not come back before tomorrow.)';
  if (!o || serves(S, id) || !serves(S, o) || trustOf(S, id) >= RIVAL_TRUST) return null;
  return `${NO_SAY[id]}\n\n(${sorcerers[id].name} will not join you while ${sorcerers[o].name} is on your team, unless his own trust in you is ${RIVAL_TRUST} or more. It is ${Math.round(trustOf(S, id))} now.)`;
}
// Never yet in anyone's service, and out on the road
const fresh = (n) => onTheRoad(n) && n.leftAt == null;
// Who is still to come out of the cut, for a player who has not seen it: 'both', the only one this world has room for, or
// null (they have been here for a while: one of them is with somebody, or was, or is dead).
// Whether the one still to come is looking for the other, who is somebody's own character here: who that is, or null.
export const seeking = (S, who) => (otherOf(who) && isPlayed(S, otherOf(who)) ? otherOf(who) : null);
export function arriving(S) {
  const [a, b] = PAIR.map((id) => S.npcs?.[id]);
  if (fresh(a) && fresh(b)) return 'both';
  return fresh(a) && !b ? 'gojo' : fresh(b) && !a ? 'sukuna' : null;
}
// The stop of the road they come out by: picked for each world, the same for both.
export const firstStop = (S) => new RNG(hashStr('sorcerers:start:' + (S.created ?? S.seed ?? 0))).int(0, stopsOf('gojo').length - 1);
const stand = (id, n, r, place) => { const [dx, dz] = id === 'sukuna' ? BESIDE : [0, 0]; Object.assign(n.route ||= { queue: [] }, { x: r.x + dx, z: r.z + dz, stop: r.stop || 0, rest: r.rest ?? 6 }); n.place = place; };
// A world from before that, where they started at opposite ends of the borderlands: once, if neither has served anybody,
// they are put where the scene can find them.
export function pairUp(S) {
  const F = S.flags ||= {}, a = S.npcs?.gojo, b = S.npcs?.sukuna;
  if (F['sorcerers.paired'] || !a || !b) return false;
  F['sorcerers.paired'] = 1;
  if (!fresh(a) || !fresh(b) || !a.route) return false;
  stand('sukuna', b, a.route, a.place);
  return true;
}
export function buildSorcerer(id, lvl = 70) {
  const {name,karma}=sorcerers[id];
  const c=CH.newCharacter({id,name,karma,race:'human',sex:'m',fixedKit:true,rollSeed:id==='gojo'?1989:794});
  c.preset=id;
  guestTo(c,lvl);
  c.equip.main=id==="gojo"?"windwalker_wraps":"tigerstripe_wraps";
  c.equip.body="archmage_robe";
  CH.suitSkills(c);
  CH.restore(c);
  return c;
}
export function spawnSorcerer(S,id) {
  if (S.npcs[id]) return S.npcs[id];
  if (isPlayed(S, id)) return null; // (somebody plays as him here: sim/asguest.js)
  const {name,title,karma}=sorcerers[id], stop=firstStop(S), at=stopsOf(id)[stop], o=S.npcs[otherOf(id)];
  const n=S.npcs[id]={id,name,title,karma,role:'adventurer',race:'human',sex:'m',preset:id,
    look:{seed:id},sched:'wander',roamer:true,unique:true,alive:true,lvl:70,aff:0,trust:0,fear:0,
    mem:[],traits:[],traveler:buildSorcerer(id),gold:180,bag:[],fame:15,deaths:0,log:[],ties:{}};
  // (beside the other, if he is on the road already)
  const by=onTheRoad(o) && o.route, [dx,dz]=by && id==='gojo' ? BESIDE : [0,0];
  stand(id,n,by?{...by,x:by.x-dx,z:by.z-dz}:{...at,stop},by?o.place:at.place);
  if(o)(S.flags||={})['sorcerers.paired']=1;
  return n;
}

// A shared world made before them: they come in when its founder opens it, as Hellsing does (sim/hellsing.js
// hellsingOnline says why it is done there and not on loading). Whoever made a world without one of them has said no, and
// a world that has had one keeps to what became of him.
export const outFlag = (id) => `guest.${id}.out`;
export function sorcerersOnline(S, founder) {
  let n = 0;
  for (const id of Object.keys(sorcerers)) {
    if (!S?.npcs || S.npcs[id]) continue;
    if (S.noSorcerer?.includes(id)) (S.flags ||= {})[outFlag(id)] = true;
    if (!founder || S.flags?.[outFlag(id)]) continue;
    if (spawnSorcerer(S, id)) n++;
  }
  if (founder) pairUp(S);
  return n;
}

export function swapGuestOutfit(S,c) {
  const id = whoIs(c), alternate = id === 'gojo' ? 'gojo_shinjuku' :
    id === 'sukuna' && !CH.heianForm(c) ? 'sukuna_battle' : null;
  if (!alternate) return;
  c.preset = c.preset === alternate ? id : alternate;
  if (!c.isPlayer && S.npcs[id]) S.npcs[id].preset = c.preset;
}
