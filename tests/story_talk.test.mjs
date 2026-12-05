// Talking at length with the story's people who are met only in their own places (data/convos.js, game/convo.js):
// the master of the Tomb after your audience and on the road to Feo Berkana, the princess at court, the Tomb's butler
// and Guardians on their floors, Aura and Shalltear with the expedition, and Nemu in Carne. Their topics follow the
// place and the story, the talk goes through the same window as the rest of what is said there, and what was said is
// kept in the save.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const NZ = await import('../js/rpg/nazarick.js');
const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE } = await import('../js/sim/director.js');
const { CONVOS } = await import('../js/data/convos.js');
const { CourtAudience } = await import('../js/game/court.js');
const { BerkanaVisit } = await import('../js/game/berkana.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const CV = await import('../js/game/convo.js');

const HOUR = 3600, DAY = 86400;
const at = (d, h) => d * DAY + h * HOUR;

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 700.5, y: 40, z: 700.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.list = []; }, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, nearestTalkable: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, state: 'idle', ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.S.t = at(90, 10);
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t; // nothing of the story fires while we test
  for (const f of ['carne.raided', 'lizardmen.subjugated']) g.S.flags[f] = 1; // and what it left behind
  g.mode = 'explore';
  return g;
}
const serve = (S, rank) => { const N = NZ.naz(S); N.stance = 'servant'; N.rank = rank; N.favor = NZ.RANKS[rank].favor; };
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  assert.ok(!o.off, `${o.label} is open`);
  o.fn();
};
const has = (g, re) => !!g.shown?.opts.some((x) => re.test(x.label));
function guest(rank, ring = false) {
  const g = makeGame();
  serve(g.S, rank);
  if (ring) g.S.player.equip.acc1 = 'ring_aog';
  NZ.guestVisit(g.S, g.S.t);
  g.enterTomb('guest');
  pick(g, /Continue/);
  return g;
}
const go = (g, title) => { g.tomb.use(g.tomb.find('n9_yuri')); pick(g, /another floor/); pick(g, new RegExp(`^${title}$`)); pick(g, /Continue/); };
const ids = (g, n) => CV.topicsFor(g, n).map((T) => T.id);

test('the topics follow the place and the story', () => {
  const g = makeGame(), S = g.S;
  // the Sorcerer King: only where he is himself (the Tomb, or the road to Feo Berkana), never as the masked caster
  const ainz = CV.talkRec(S, 'ainz', 'Ainz Ooal Gown');
  assert.equal(ainz, S.npcs.ainz, 'he has a record among the world\'s people, and that is the one used');
  assert.deepEqual(ids(g, ainz), []);
  g.tomb = {};
  assert.deepEqual(ids(g, ainz), ['banners', 'world', 'servants']);
  g.tomb = { berkana: true };
  assert.deepEqual(ids(g, ainz), ['world', 'runes'], 'on the road he does not discuss his servants with a stranger');
  serve(S, 2);
  S.flags['berkana.lord'] = 'knelt';
  assert.deepEqual(ids(g, ainz), ['world', 'servants', 'runes', 'dragon']);
  g.tomb = null;
  // the others have small records of their own, kept in the save
  const sebas = CV.talkRec(S, 'sebas', 'Sebas Tian');
  assert.equal(S.talkRecs.sebas, sebas);
  assert.equal(CV.talkRec(S, 'sebas', 'Sebas Tian'), sebas, 'the same record each time');
  assert.ok(ids(g, sebas).includes('tuare') === false, 'Tuare only once you have met her');
  S.flags['tuare.met'] = 1;
  assert.ok(ids(g, sebas).includes('tuare'));
  delete S.arcsDone.six_arms;
  assert.ok(!ids(g, sebas).includes('tuare'), 'and only once she is in the Tomb');
  // Shalltear will not speak of her fight with the master to a stranger, and not before it has happened
  const sh = CV.talkRec(S, 'shalltear', 'Shalltear Bloodfallen');
  NZ.naz(S).stance = 'neutral';
  assert.ok(CV.topicsFor(g, sh).find((T) => T.id === 'fight').off);
  sh.aff = 6;
  assert.ok(!CV.topicsFor(g, sh).find((T) => T.id === 'fight').off);
  delete S.arcsDone.world_item;
  assert.ok(!ids(g, sh).includes('fight'));
  // Nemu: the day the knights came, once they have
  const nemu = S.npcs.nemu;
  assert.ok(ids(g, nemu).includes('day'));
  delete S.arcsDone.carne_raid; delete S.flags['carne.raided'];
  assert.ok(!ids(g, nemu).includes('day'));
  // what was said stays said through a save
  const back = JSON.parse(JSON.stringify(S));
  assert.ok(back.talkRecs.sebas && back.talkRecs.shalltear.aff === 6);
});

test('a conversation in a say window: each answer shown next, effects once, and back to where you were', () => {
  const g = makeGame(), S = g.S, shown = [];
  const say = (title, text, opts) => shown.push({ title, text, opts });
  const n = CV.talkRec(S, 'cocytus', 'Cocytus');
  let backed = 0;
  const t = CV.talkOption(g, n, say, { label: 'Back', fn: () => { backed++; } });
  assert.match(t.label, /Let's talk.*\(3 new\)/);
  t.fn();
  const last = () => shown[shown.length - 1], choose = (re) => { const o = last().opts.find((x) => re.test(x.label)); assert.ok(o, `${re}: ${last().opts.map((x) => x.label).join(' / ')}`); o.fn(); };
  assert.equal(last().title, 'Cocytus');
  choose(/Your sword/);
  assert.match(last().text, /WARRIOR\. TAKEMIKAZUCHI/, 'in his own clipped way of speaking');
  choose(/Do you miss him/);
  choose(/all any of us can do/);
  assert.match(last().text, /THAT\. IS\. ALL/, 'his answer, then the topics again');
  assert.equal(n.aff, 3);
  choose(/Your sword/); choose(/Do you miss him/); choose(/all any of us can do/);
  assert.equal(n.aff, 3, 'said twice, counted once');
  assert.doesNotMatch(last().opts.find((o) => /Your sword/.test(o.label)).label, /new/);
  choose(/^Back$/);
  assert.equal(backed, 1);
});

test('the Tomb\'s butler and Guardians talk on their floors: Sebas, Aura and Mare, Cocytus, Albedo', () => {
  const g = guest(4, true), S = g.S;
  // Sebas on the Ninth Floor, through the household's own menu
  S.t = at(90, 10); g.tomb.ninth.refresh(true);
  g.tomb.use(g.tomb.find('n9_sebas'));
  pick(g, /Let's talk/);
  pick(g, /Who made you/);
  assert.match(g.shown.text, /Touch Me/);
  pick(g, /Talk about something else/);
  pick(g, /^Back$/);
  assert.equal(g.shown.title, 'Sebas Tian', 'back to his menu');
  pick(g, /Leave them be/);
  // the twins on the Sixth Floor
  g.tomb.use(g.tomb.find('n9_yuri')); pick(g, /Sixth Floor/); pick(g, /down to the Sixth Floor/); pick(g, /Continue/);
  for (const [id, name, topic, re] of [['aura', 'Aura Bella Fiora', /Who made you/, /Bukubukuchagama/], ['mare', 'Mare Bello Fiore', /hills round the Tomb/, /ground come up over them/]]) {
    let e = null;
    for (let h = 0; h < 24 && !e; h++) { S.t = at(91, h); g.tomb.sixth.refresh(true); e = g.tomb.find('n6_' + id); }
    assert.ok(e, `${id} on the floor`);
    g.tomb.use(e);
    pick(g, /Let's talk/);
    pick(g, topic);
    assert.match(g.shown.text, re);
    assert.ok(S.talkRecs[id] && S.talkRecs[id].name === name);
    pick(g, /Talk about something else/); pick(g, /^Back$/); pick(g, /Leave them be/);
  }
  // Cocytus on the Fifth Floor, and Albedo in the Throne Room
  const g2 = guest(4, true), S2 = g2.S;
  go(g2, 'The Fifth Floor');
  S2.t = at(90, 0);
  while (!g2.tomb.find('cocytus_f5')) { S2.t += HOUR; g2.tomb.floor.things(); }
  g2.tomb.use(g2.tomb.find('cocytus_f5'));
  pick(g2, /Let's talk/);
  pick(g2, /What makes a warrior/);
  pick(g2, /ever known that moment/);
  assert.match(g2.shown.text, /AT\. THE\. LAKE/, 'the lizardmen have fought him, so he remembers it');
  pick(g2, /Talk about something else/); pick(g2, /^Back$/);
  assert.equal(g2.shown.title, 'Cocytus');
  pick(g2, /Leave him be/);
  g2.tomb.use(g2.tomb.find('gate')); pick(g2, /To another floor/); pick(g2, /^The Tenth Floor$/); pick(g2, /Continue/);
  let al = null;
  for (let h = 0; h < 48 && !al; h++) { S2.t = at(92, 0) + h * HOUR; g2.tomb.floor.things(); al = g2.tomb.find('albedo_f10'); }
  assert.ok(al, 'Albedo in the Throne Room');
  g2.tomb.use(al);
  pick(g2, /Let's talk/);
  assert.ok(!g2.shown.opts.find((o) => /ones who left/.test(o.label)).off, 'one who serves may ask her that');
  pick(g2, /Who made you/);
  assert.match(g2.shown.text, /Tabula Smaragdina/);
});

test('the master of the Tomb, after your audience, and not for one who defied him', () => {
  for (const [answer, talks] of [[/serve you/, true], [/what kind of monster/, false]]) {
    const g = makeGame(), S = g.S;
    S.flags['nazarick.audience'] = S.t - DAY; S.flags['nazarick.warned'] = S.t - DAY;
    g.enterTomb('summons');
    pick(g, /Continue/);
    g.tomb.use(g.tomb.find('ainz'));
    assert.equal(g.shown.title, 'The Throne Room', 'before the audience, speaking to him is the audience');
    pick(g, answer);
    pick(g, /Continue/);
    assert.equal(g.tomb.stage, 'after');
    g.tomb.use(g.tomb.find('ainz'));
    assert.equal(has(g, /Let's talk/), talks, String(answer));
    if (!talks) continue;
    pick(g, /Let's talk/);
    pick(g, /Forty-one banners/);
    assert.match(g.shown.text, /One for each of us/);
    pick(g, /And you stayed/);
    pick(g, /That sounds lonely/);
    assert.match(g.shown.text, /every land knows/);
    pick(g, /Then I hope they hear it/);
    pick(g, /Leave him to his thoughts/);
    assert.ok(S.npcs.ainz.talk.seen.includes('b4'), 'kept on his own record');
  }
});

test('the princess, once her father has spoken; and Aura, Shalltear and the Sorcerer King with the expedition', () => {
  const g = makeGame(), S = g.S;
  const court = Object.create(CourtAudience.prototype);
  court.g = g; court.region = 'capital'; court.stage = 'hall';
  court.use({ cid: 'renner', name: 'Princess Renner' });
  assert.ok(!has(g, /Let's talk/), 'not before the King has spoken');
  court.stage = 'after';
  court.use({ cid: 'renner', name: 'Princess Renner' });
  pick(g, /Let's talk/);
  pick(g, /Your guard, Climb/);
  assert.match(g.shown.text, /Now he is mine/);
  pick(g, /Talk about something else/);
  assert.ok(g.shown.opts.some((o) => /night of the fires/.test(o.label)), 'the riot is over, so she will talk of it');
  pick(g, /Take your leave/);
  assert.equal(S.talkRecs.renner.title, 'Third Princess of Re-Estize');
  // Feo Berkana
  const v = Object.create(BerkanaVisit.prototype);
  v.g = g; v.stage = 'east'; v.ents = []; v.berkana = true;
  g.tomb = v;
  v.use({ id: 'aura' });
  pick(g, /Let's talk/);
  pick(g, /Your beasts/);
  assert.match(g.shown.text, /Fen/);
  pick(g, /Talk about something else/); pick(g, /^Back$/);
  assert.equal(g.shown.title, 'Aura Bella Fiora');
  pick(g, /Continue/);
  v.use({ id: 'shalltear' });
  pick(g, /Let's talk/);
  pick(g, /You and Lady Albedo/);
  assert.match(g.shown.text, /gorilla/);
  pick(g, /Talk about something else/); pick(g, /^Back$/); pick(g, /Continue/);
  v.use({ id: 'ainz' });
  pick(g, /Let's talk/);
  pick(g, /Why runes/);
  assert.match(g.shown.text, /nobody else has them/);
});

test('Nemu talks in Carne through the dialogue screen', () => {
  const g = makeGame(), S = g.S;
  S.flags['carne.raided'] = 1;
  const d = buildDialogue(g, 'npc', { npc: S.npcs.nemu, ent: null });
  const o = d.opts.find((x) => /Let's talk/.test(x.label));
  assert.ok(o, d.opts.map((x) => x.label).join(' / '));
  const m = o.fn();
  const day = m.opts.find((x) => /knights came/.test(x.label)).fn();
  assert.match(day.text, /skeleton came out of it/);
  assert.ok(CONVOS.nemu && CV.depthOf('nemu', 'd1') >= 3);
});
