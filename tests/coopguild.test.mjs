// Players in each other's guilds and lairs, in a co-op world (game/coopguild.js): who may join whose, the host's
// list of who is in which, what ends a membership by itself, the copy each game keeps for its own rules, and the
// characters of a lair's players guarding it against raids while they are away. The messages between games are
// stood in for, as in tests/coophire.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { DAY, HOUR } from '../js/sim/time.js';
import * as LR from '../js/rpg/lair.js';

const GU = await import('../js/game/coopguild.js');
const { CoopAway, settleReturn, stepHour, ACTS } = await import('../js/game/coopaway.js');

const hero = (name, race = 'human') => newCharacter({ name, race, cls: 'fighter', equip: startingKit('human', 'fighter').equip, attrs: { str: 15, dex: 13, con: 14, int: 12, wis: 12, cha: 10 } });

// Alda hosts (her game is the one here). Ren and Tam are members, here or away as each test sets.
function world({ here = {}, me = 'A', host = true } = {}) {
  const S = { t: 3 * DAY + 9 * HOUR, coin: 1000, coop: { id: 'w' }, player: hero('Alda'), companions: {}, party: [], flags: {} };
  const handlers = new Map(), sent = [], lines = [], prompts = [];
  const C = {
    meKey: me, meName: { A: 'Alda', R: 'Ren', T: 'Tam' }[me], host, guest: !host, online: true, ready: true, ticks: [], menu: [],
    world: { members: [{ key: 'A', name: 'Alda' }, { key: 'R', name: 'Ren' }, { key: 'T', name: 'Tam' }] },
    here: { A: true, ...here },
    on(k, f) { handlers.set(k, f); }, listen(k, f) { (this.ls ||= []).push([k, f]); },
    nameOf: (k) => ({ A: 'Alda', R: 'Ren', T: 'Tam' })[k] || k, hostKey: () => 'A',
    connOf(k) { return this.here[k] ? { ok: true, key: k } : null; },
    person(k) { return this.here[k] ? { key: k, name: this.nameOf(k) } : null; },
    send(to, m) { if (to === this.meKey) { handlers.get(m.k)?.(this.hostKey(), m); return true; } if (!this.here[to]) return false; sent.push([to, m]); return true; },
    syncSoon() {}, mapId: () => 'world', players: new Map(),
    party: { p: null, leader: false, inParty: () => false },
    deliver(from, m) { handlers.get(m.k)?.(from, m); },
  };
  const g = {
    S, journal: (t) => lines.push(t), sfx() {}, entities: {}, partyChars: () => [S.player], monsterAlly() { throw new Error('none'); },
    ui: { toast: (t) => lines.push('toast: ' + t), coopPrompt: (html, y, n, cb) => prompts.push({ html, cb }) },
    lairSpot: (lid) => (lid === 'hideout' ? { x: 100, y: 12, z: 200 } : null),
  };
  C.away = new CoopAway(g, C);
  C.guild = new GU.CoopGuild(g, C);
  return { S, C, g, sent, lines, prompts };
}
const kitOf = (name) => { const c = JSON.parse(JSON.stringify(hero(name))); c.isPlayer = true; return { chars: [c] }; };
const tick = (C) => { C.guild.checkAt = 0; for (const f of C.ticks) f(); };

test('what a player leads: a guild (with its base while they own the house), a lair they hold, or nothing', () => {
  assert.deepEqual(GU.bandOf({ guild: { name: 'Iron Hand', base: 'er_house_3' }, house: 'er_house_3' }), { kind: 'guild', name: 'Iron Hand', base: 'er_house_3' });
  assert.equal(GU.bandOf({ guild: { name: 'Iron Hand', base: 'estate' } }).base, null, 'a seat on the land is no base for anyone else');
  assert.equal(GU.bandOf({ guild: { name: 'Iron Hand', base: 'er_house_3' }, house: null }).base, null, 'the house sold: no base');
  assert.deepEqual(GU.bandOf({ lair: { id: 'hideout', lost: null } }), { kind: 'lair', name: 'Hillside Cave', lid: 'hideout' });
  assert.equal(GU.bandOf({ lair: { id: 'hideout', lost: { by: 'x' } } }), null, 'one held against you is not yours to share');
  assert.equal(GU.bandOf({}), null);
});

test('who may join whose: one at a time, a guild and a lair never both, and no leader joins anyone', () => {
  const leads = { A: { kind: 'guild', name: 'Iron Hand' }, T: { kind: 'lair', name: 'Hillside Cave', lid: 'hideout' } };
  const L = (k) => leads[k] || null, N = (k) => ({ A: 'Alda', R: 'Ren', T: 'Tam' })[k];
  assert.equal(GU.joinProblem({}, L, 'R', 'A', N), null);
  assert.equal(GU.joinProblem({}, L, 'R', 'T', N), null, 'a lair takes players too');
  assert.match(GU.joinProblem({}, L, 'A', 'A', N), /yourself/);
  assert.match(GU.joinProblem({}, L, 'T', 'R', N), /Ren leads no guild/);
  assert.match(GU.joinProblem({}, L, 'A', 'T', N), /Alda leads a guild of their own/);
  assert.match(GU.joinProblem({}, L, 'T', 'A', N), /Tam holds a lair of their own/);
  const bands = { R: { lead: 'A', kind: 'guild', name: 'Iron Hand' } };
  assert.match(GU.joinProblem(bands, L, 'R', 'T', N), /Ren is in Iron Hand: a player is in one guild or lair at a time, never both/);
  assert.match(GU.joinProblem(bands, L, 'R', 'A', N), /in Iron Hand already/);
});

test('the host\'s look over the list: a leader who no longer leads it, a member who leads their own, or one gone from the world, ends it', () => {
  const bands = {
    R: { lead: 'A', kind: 'guild', name: 'Iron Hand' },
    T: { lead: 'A', kind: 'guild', name: 'Iron Hand' },
    U: { lead: 'V', kind: 'lair', name: 'Hillside Cave', lid: 'hideout' },
  };
  let leads = { A: { kind: 'guild', name: 'Iron Hand' }, V: { kind: 'lair', name: 'Hillside Cave', lid: 'hideout' } };
  const all = new Set(['A', 'R', 'T', 'U', 'V']);
  let r = GU.prune(bands, (k) => leads[k] || null, (k) => all.has(k));
  assert.deepEqual(r.gone, []);
  assert.equal(r.bands.R, bands.R, 'unchanged ones kept as they are');
  // renamed; Tam founds a guild of their own; Ren is removed from the world; the lair's lord moves to another lair
  leads = { A: { kind: 'guild', name: 'Iron Fist' }, T: { kind: 'guild', name: 'Tam\'s' }, V: { kind: 'lair', name: 'Somewhere', lid: 'other' } };
  all.delete('R');
  r = GU.prune(bands, (k) => leads[k] || null, (k) => all.has(k));
  assert.deepEqual(r.gone.map((x) => `${x.key}:${x.why}`).sort(), ['R:member_left', 'T:own', 'U:dissolved']);
  assert.deepEqual(Object.keys(r.bands), []);
  r = GU.prune({ R: bands.R }, (k) => (k === 'A' ? { kind: 'guild', name: 'Iron Fist' } : null), () => true);
  assert.equal(r.bands.R.name, 'Iron Fist', 'renamed with its guild');
  r = GU.prune({ R: bands.R }, (k) => (k === 'A' ? { kind: 'lair', name: 'Hillside Cave', lid: 'hideout' } : null), () => true);
  assert.equal(r.gone[0].why, 'dissolved', 'a guild given up for a lair takes its members with it');
});

test('asking to join: the leader is asked, says yes, and the host writes it down; nobody else can put them out', () => {
  const { S, C, sent, lines, prompts } = world({ here: { R: true, T: true } });
  S.guild = { name: 'Iron Hand', base: 'er_house_3' }; S.house = 'er_house_3';
  // Ren asks to join (Ren's game sends it to the host)
  C.deliver('R', { k: 'g.q', to: 'A', how: 'ask' });
  assert.equal(prompts.length, 1, 'Alda is asked');
  assert.match(prompts[0].html, /<b>Ren<\/b> asks to join Iron Hand, your guild/);
  prompts[0].cb(true);
  assert.deepEqual(S.coopBands.R, { lead: 'A', kind: 'guild', name: 'Iron Hand', since: S.t });
  assert.ok(sent.some(([to, m]) => to === 'R' && m.k === 'g.in' && m.name === 'Iron Hand'), 'Ren is told');
  assert.ok(lines.some((l) => /Ren is in Iron Hand now: a member of your guild/.test(l)));
  // an answer nobody asked for does nothing
  C.deliver('T', { k: 'g.a', from: 'A', yes: true });
  assert.equal(S.coopBands.T, undefined);
  // in one already: Ren cannot be taken into Tam's lair
  S.coopAway = { T: { name: 'Tam', band: { kind: 'lair', name: 'Hillside Cave', lid: 'hideout' } } };
  C.deliver('T', { k: 'g.q', to: 'R', how: 'inv' });
  assert.match(sent.at(-1)[1].why, /Ren is in Iron Hand: a player is in one guild or lair at a time, never both/);
  assert.equal(sent.at(-1)[0], 'T');
  // Tam cannot put Ren out; Alda can
  C.deliver('T', { k: 'g.leave', key: 'R' });
  assert.ok(S.coopBands.R);
  C.guild.putOut('R');
  assert.equal(S.coopBands.R, undefined);
  assert.ok(sent.some(([to, m]) => to === 'R' && m.k === 'g.out' && m.why === 'out'));
  assert.ok(lines.some((l) => /Ren is out of Iron Hand/.test(l)));
});

test('an invitation: the one invited answers; no means no; someone away cannot be asked', () => {
  const { S, C, sent, lines } = world({ here: { R: true } });
  S.guild = { name: 'Iron Hand', base: 'er_house_3' }; S.house = 'er_house_3';
  assert.equal(C.guild.menu('R')[0].label, 'Invite Ren into Iron Hand (your guild)');
  assert.equal(C.guild.ask('R', 'inv'), null);
  const q = sent.find(([to, m]) => to === 'R' && m.k === 'g.ask');
  assert.ok(q && q[1].how === 'inv' && q[1].name === 'Iron Hand' && q[1].kind === 'guild');
  assert.equal(C.guild.ask('R', 'inv'), 'You asked them already. Wait for their answer.');
  C.deliver('R', { k: 'g.a', from: 'A', yes: false });
  assert.ok(lines.some((l) => /toast: Ren said no/.test(l)));
  assert.equal(S.coopBands?.R, undefined);
  C.guild.sent.clear();
  C.guild.ask('R', 'inv');
  C.deliver('R', { k: 'g.a', from: 'A', yes: true });
  assert.equal(S.coopBands.R.lead, 'A');
  assert.deepEqual(C.guild.members().map((x) => x.name), ['Ren']);
  assert.equal(C.guild.menu('R')[0].label, 'Put Ren out of Iron Hand');
  // Tam is not here
  assert.match(C.guild.ask('T', 'inv'), /Tam is not here/);
  // the guild given up: the membership ends by itself, and Ren is told
  delete S.guild;
  tick(C);
  assert.deepEqual(S.coopBands, {});
  assert.ok(sent.some(([to, m]) => to === 'R' && m.k === 'g.out' && m.why === 'dissolved'));
});

test('your own copy: kept to the list, with the news; while in one you can neither take a lair nor guard one you left', () => {
  // Ren's game (a guest): Tam holds a lair and took Ren in
  const { S, C, lines } = world({ me: 'R', host: false, here: { T: true } });
  S.player = hero('Ren', 'goblin');
  S.coopAway = { T: { name: 'Tam', band: { kind: 'lair', name: 'Hillside Cave', lid: 'hideout' } } };
  assert.equal(LR.canHold(S).ok, true);
  S.coopBands = { R: { lead: 'T', kind: 'lair', name: 'Hillside Cave', since: S.t, lid: 'hideout' } };
  tick(C);
  assert.deepEqual(S.coopMember, { lead: 'T', kind: 'lair', name: 'Hillside Cave', since: S.t });
  assert.ok(lines.some((l) => /You are in Hillside Cave, Tam's lair, now/.test(l)));
  assert.match(LR.canHold(S).why, /You are in Hillside Cave, another player's lair: leave it first/);
  assert.equal(C.guild.lair(), 'hideout');
  assert.equal(C.guild.base(), null);
  assert.equal(C.guild.menu('T')[0].label, 'Leave Hillside Cave');
  // guarding it while away
  assert.equal(ACTS.guard.need, 'lair');
  C.away.setAct('guard');
  tick(C);
  assert.equal(C.away.act(), 'guard');
  // put out: the copy goes, and the character no longer guards
  delete S.coopBands.R;
  tick(C);
  assert.equal(S.coopMember, undefined);
  assert.equal(LR.canHold(S).ok, true);
  assert.ok(lines.some((l) => /You are no longer in Hillside Cave, Tam's lair/.test(l)));
  assert.equal(C.away.act(), 'away');
});

test('guarding a lair: the guard stands in it, fights its lord\'s raids on Auto, and finds what came of them on return', () => {
  const { S, C, sent } = world();
  S.player = hero('Alda', 'goblin');
  S.lair = { id: 'hideout', lost: null, ranks: {}, m: {}, rooms: {} };
  S.coopBands = { R: { lead: 'A', kind: 'lair', name: 'Hillside Cave', since: 0, lid: 'hideout' } };
  S.coopAway = { R: { name: 'Ren', act: 'guard', coin: 50, kit: kitOf('Ren') } };
  const e0 = S.coopAway.R;
  assert.equal(stepHour(null, e0, 'R', S.t), e0, 'nothing by the hour: only the raids');
  // where it stands, and what it is doing
  const at = C.away.placeOf('R', e0, 'world');
  assert.deepEqual([at.m, at.x, at.y, at.z], ['world', 100, 12, 200]);
  assert.equal(C.away.doing(e0, 'R'), 'guarding Hillside Cave');
  // in the raid: on Auto, not one of Alda's own
  const G = C.guild.guards({});
  assert.deepEqual(G.keys, ['R']);
  assert.equal(G.units.length, 1);
  const u = G.units[0];
  assert.equal(u.guard, 'R'); assert.equal(u.owner, undefined); assert.equal(u.controlled, false); assert.equal(u.side, 'ally');
  assert.match(u.name, /\[guard\]/);
  // won: half of what it teaches, into its entry by the host
  C.guild.guarded(['R'], true, [['goblin', 3], ['goblin', 3]], 'Goblins of the hills');
  let e = S.coopAway.R;
  assert.equal(e.hrs.guard, 1); assert.equal(e.hrs.guardWon, 1);
  assert.ok(e.got.xp.player > 0);
  assert.match(e.log.at(-1), /Goblins of the hills came for Hillside Cave, and you stood with Alda's people: the lair held, \+\d+ XP each/);
  // lost: beaten, it rests, and is no guard until it has
  C.guild.guarded(['R'], false, [], 'Silver team');
  e = S.coopAway.R;
  assert.equal(e.hrs.guard, 2); assert.equal(e.hrs.guardWon, 1);
  assert.ok(e.ko > S.t);
  assert.deepEqual(C.guild.guards({}).keys, [], 'getting over a beating');
  // only its lord's word counts
  const before = JSON.stringify(S.coopAway.R);
  C.deliver('T', { k: 'g.guard', key: 'R', won: true, xp: 999 });
  assert.equal(JSON.stringify(S.coopAway.R), before);
  // asleep at night: not on guard
  S.coopAway.R = { ...S.coopAway.R, ko: 0 };
  S.t = 3 * DAY + 23 * HOUR;
  assert.deepEqual(C.guild.guards({}).keys, []);
  // back: the summary says so
  const r = settleReturn(S.coopAway.R);
  assert.ok(r.lines.includes('Guarded the lair against 2 raids (1 held).'));
  assert.ok(r.xp.player > 0);
  void sent;
});

test('a member may propose Brain, but only the current leader can accept him', () => {
  const { S, C, g, prompts } = world({ here: { R: true, T: true } });
  LR.claim(S, 'goblincamp', S.t);
  S.coopBands = { R: { lead: 'A', kind: 'lair', lid: 'goblincamp' } };
  S.npcs = {};
  const request = { k: 'g.recruit', token: 'test', lid: 'goblincamp', id: 'brain' };
  let joined = 0;
  g.joinStory = id => { assert.equal(id, 'brain'); return ++joined; };
  g.autosave = () => {};
  C.deliver('T', request);
  assert.equal(prompts.length, 0);
  C.deliver('R', request); prompts.pop().cb(false);
  C.deliver('R', request); S.coopBands.R.lead = 'T'; prompts.pop().cb(true);
  assert.equal(joined, 0);
  S.coopBands.R.lead = 'A';
  C.deliver('R', request); prompts.pop().cb(true);
  assert.equal(joined, 1);
});

test('a missing leader record preserves membership until an explicit dissolution', () => {
  const { S, C } = world();
  S.coopBands = { R: { lead: 'T', kind: 'lair', name: 'Hillside Cave', lid: 'hideout', since: 1 } };
  for (const record of [undefined, {name:'Tam'}, {name:'Tam',band:null}]) {
    S.coopAway = { T: record };
    C.guild.checkAt = 0;
    C.guild.check();
    assert.equal(!!S.coopBands.R, record?.band !== null);
  }
});
