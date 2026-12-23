// The two teams of the story who ask to join your guild, all four together, because you saved their lives (the owner's
// rules). The Swords of Darkness: fight beside them at the Bareare shop on the night Clementine, or Khajit in her
// place, comes for Nfirea, and win (game/scenes.js s_ambush_bareare, s_khajit_bareare); they ask from the morning
// after, once the night is over. Foresight: save them from the master of the Great Tomb on the night the workers go
// in, or turn them back at its doors (game/raid.js, game/scenes.js s_workers_raid); they ask as soon as you are out.
//
// Both want the same of you: a guild to belong to, and land of your own that they can live on in comfort (a charter
// from the Mayor of E-Rantel or the city's clerks: rpg/estate.js). Without them they thank you, tell you once what is missing, and come
// back when you have both. Say "not now" and they go on with their lives until you ask them yourself (game/dialogue.js
// owedOptions). Kept alive any other way (paid to be somewhere else that night), they are friends, and no more.
import * as EST from '../rpg/estate.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { outcome } from '../sim/director.js';
import { hourOf, DAY, HOUR } from '../sim/time.js';

export const TEAMS = {
  swords: { ids: ['peter', 'lukrut', 'ninya', 'dyne'], team: 'swords', name: 'the Swords of Darkness', after: 'momon_ends', from: 7 * DAY + 8 * HOUR, home: 'E-Rantel' },
  foresight: { ids: ['hekkeran', 'imina', 'roberdyck', 'arche'], team: null, name: 'Foresight', after: 'workers_raid', from: 0, home: 'Arwintar' },
};
export const teamOf = (id) => Object.keys(TEAMS).find((k) => TEAMS[k].ids.includes(id)) || null;

// What they still need of you before they can join: { guild, land } (true: missing), or null when you have both.
export function lack(S) {
  const guild = !S.guild, land = !EST.has(S);
  return guild || land ? { guild, land } : null;
}
export const lackWords = (l) => (l.guild && l.land ? 'a guild of your own, and land of your own for its people to live on' : l.guild ? 'a guild of your own for us to belong to' : 'land of your own for the guild\'s people to live on');
export const HOW = (l) => [l.guild ? 'found a guild (the Guild page of the menu)' : null, l.land ? 'buy a charter for land from the Mayor of E-Rantel or one of the city\'s clerks' : null].filter(Boolean).join(', and ');

// Those of the team who are alive and nobody's yet, if they owe you their lives and every one of them is free to come
// (not travelling with you, nor away on the road): otherwise null. o.here: they are standing in front of you now.
export function owes(g, key, o = {}) {
  const S = g.S, T = TEAMS[key];
  if (!S.flags?.[`${key}.owe`] || S.coopMember?.kind === 'lair') return null;
  if (outcome(S, T.after) == null || S.t < T.from) return null;
  const left = T.ids.filter((id) => { const n = S.npcs[id]; return !n || (n.alive !== false && !n.guildNPC && !n.lairNPC && !n.roamer); });
  if (!left.length || left.some((id) => S.npcs[id]?.inParty || (!o.here && (!S.npcs[id] || S.npcs[id].away)))) return null;
  return left;
}
const nameOf = (S, id) => S.npcs[id]?.name || STORY_RECRUITS[id].name;
const andList = (a) => (a.length < 2 ? a[0] || '' : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// All of them into your guild: to its house, but for as many as you have room for beside you if you want them now.
export function join(g, key, withYou = false, o = {}) {
  const S = g.S, ids = owes(g, key, o);
  if (!ids || lack(S)) return null;
  const T = TEAMS[key], room = withYou ? Math.max(0, g.maxParty() - S.party.length) : 0;
  const got = ids.filter((id, i) => g.joinStory(id, i < room));
  // the team is your guild's now: no jobs of its own off the board, and no line of its own among E-Rantel's teams
  if (T.team && S.teams?.[T.team]) g.team(T.team, { status: 'guild', until: 0, hidden: true });
  return { got, along: got.slice(0, room), home: got.slice(room) };
}
// The choices that take them in (the scene below; asked for in talk: game/dialogue.js). done(text) goes on from there.
export function welcome(g, key, done, o = {}) {
  const S = g.S, ids = owes(g, key, o) || [], room = Math.min(ids.length, Math.max(0, g.maxParty() - S.party.length));
  const say = (r) => {
    if (!r) return '"...Another time."';
    const along = r.along.length ? `${andList(r.along.map((id) => nameOf(S, id)))} ${r.along.length > 1 ? 'fall' : 'falls'} in beside you.` : '';
    const home = r.home.length ? `${andList(r.home.map((id) => nameOf(S, id)))} will be waiting at the guild's house, "${S.guild.name}".` : '';
    return [along, home].filter(Boolean).join(' ');
  };
  return [
    { label: `Welcome all ${ids.length === 4 ? 'four' : ids.length} of them: to the guild's house`, fn: () => done(say(join(g, key, false, o))) },
    ...(room ? [{ label: `Welcome them, and take ${room === ids.length ? 'them all' : andList(ids.slice(0, room).map((id) => nameOf(S, id)))} with you now`, fn: () => done(say(join(g, key, true, o))) }] : []),
  ];
}

const ASK = {
  swords: {
    come: (n) => `${n > 1 ? 'Four people get up from the roadside when they see you coming' : 'Someone gets up from the roadside'}. It is the Swords of Darkness. They are bandaged, and scrubbed, and Peter Mork has polished what is left of his shield.`,
    want: '"We talked about it all night," Peter says. "All four of us. We named ourselves after swords out of a story, and we thought that was enough to be going on with. Then we met something out of a story, and we would be dead if you had not been standing there." He takes a breath. "You lead a guild. You have land, somewhere a person could live and be safe and get better at this. We would like to earn a place in it. All of us together."\n\n"I snore," Lukrut says. "He should know that before he answers." Ninya steps on his foot. "It would be our honour," says Dyne, and bows.',
    miss: (w) => `"We owe you our lives," Peter says. "We talked about it all night, and we would follow you. But we would want to do it properly." He looks a little embarrassed. "We have lived out of an inn for two years. If you had ${w}, somewhere we could live and be of use to you... we would come. All four of us." He holds out his hand. "Until then, we are in E-Rantel. The drinks are ours."`,
    not: '"Of course," says Peter. "You know where we drink. If you change your mind, ask any of us."',
  },
  foresight: {
    come: () => 'Foresight have not gone far. They are sitting in the grass a little way off, all four of them close together, as if none of them wants to be the one on the outside. Hekkeran gets up when you come over, and then the others do.',
    want: '"I have been trying to work out what that was worth," Hekkeran says. "What you did. I can\'t. I don\'t think there is that much money." He looks round at the others. Roberdyck nods. Imina is holding his sleeve and has not noticed that she is. "We\'re done with taking a stranger\'s gold and not asking what for. You have a guild. You have land, and a roof on it. We would rather work for somebody who would walk in there and stand next to us."\n\n"My sisters," Arche says, very quietly. "I would want to bring my sisters."\n\n"All of us," says Hekkeran. "Or none. What do you say?"',
    miss: (w) => `"I have been trying to work out what that was worth," Hekkeran says. "What you did. I don't think there is that much money." He looks round at the others. "We talked it over. We would work for you. For good, I mean. But Arche has two little sisters to get out of that house, and we are none of us going back to sleeping in inns and taking a stranger's gold. If you had ${w}, we would come tomorrow. All four of us." He almost smiles. "We'll be in Arwintar. Come and find us, or we will find you."`,
    not: '"Fair enough," Hekkeran says. "You have done plenty for one night. We\'ll be in Arwintar, if you change your mind. Ask any of us."',
  },
};
// They come up to you and ask. o.here: they are with you already (outside the Tomb). then(): what comes after.
export function ask(g, key, o = {}) {
  const S = g.S, sc = g.scenes, ids = owes(g, key, o), A = ASK[key], T = TEAMS[key];
  if (!ids) return false;
  const l = lack(S), P = g.player.body.pos, lead = nameOf(S, ids[0]);
  S.flags[`${key}.${l ? 'told' : 'asked'}`] = S.t;
  sc.active = { id: `owed_${key}` };
  g.mode = 'scene';
  g.input?.clearMove?.();
  const end = () => { sc.clearActors(); sc.unhide(); sc.active = null; g.mode = 'explore'; g.ui.closeScene(); g.entities.syncT = 0; o.then?.(); };
  ids.forEach((id, i) => { sc.hideNpc(id); sc.actor(S.npcs[id] ? '@' + id : id, { x: P.x + Math.sin(g.player.yaw) * 6, z: P.z + Math.cos(g.player.yaw) * 6 }, i, { fresh: true, dist: 4.5, name: nameOf(S, id) }); });
  const head = `${A.come(ids.length)}\n\n`;
  if (l) {
    g.journal(`${T.name[0].toUpperCase() + T.name.slice(1)} would join your guild for saving their lives, all of them together. First you must ${HOW(l)}.`, true);
    sc.say(lead, `${head}${A.miss(lackWords(l))}\n\n(They will come back to you once you have both a guild and land. To get there: ${HOW(l)}.)`, [{ label: 'Continue', fn: end }]);
    return true;
  }
  sc.say(lead, `${head}${A.want}`, [
    ...welcome(g, key, (t) => sc.say(lead, `${key === 'swords' ? 'Peter grins, and for a moment he looks about sixteen. "You won\'t regret it."' : 'Hekkeran lets out a long breath, and grips your hand hard. "Then that\'s settled."'}\n\n${t}`, [{ label: 'Continue', fn: end }]), o),
    { label: 'Not now', fn: () => { sc.say(lead, A.not, [{ label: 'Continue', fn: end }]); } },
  ]);
  return true;
}
// Now and then (game.js): one of them owes you, and has not yet said so; or has told you what was missing, and you have
// it now. By day, when you are out in the open with nothing else going on.
export function check(g) {
  const S = g.S, F = S.flags;
  if (!F['swords.owe'] && !F['foresight.owe']) return;
  if (g.mode !== 'explore' || g.scenes.active || g.ui.modalOpen?.() || g.city || S.abroad || g.tomb || g.convoy || g.aboard || g.live?.run) return;
  const h = hourOf(S.t);
  if (h < 7 || h >= 21) return;
  for (const key of Object.keys(TEAMS)) {
    if (!F[`${key}.owe`] || F[`${key}.asked`] || (F[`${key}.told`] && lack(S))) continue;
    if (owes(g, key) && ask(g, key)) return;
  }
}
