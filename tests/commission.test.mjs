// Commissioning an adventurer (sim/commission.js): the guild's strong and Blue Rose fight beside you for a number of
// battles you pick and pay for up front, each on their own terms (your plate, your name, what you are, who you are to
// them), or not at all.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY } = await import('../js/sim/time.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const CM = await import('../js/sim/commission.js');
const RV = await import('../js/rpg/rivals.js');
const CH = await import('../js/rpg/character.js');

function makeGame(o = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (ob, k) => (k in ob ? ob[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: o.race || 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: o.cha || 12 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  g.S.coin = 100000;
  return g;
}
const capPlan = cityGenerator('capital', {}).plan;
const visit = (g) => { const R = buildCityRoster(capPlan, 'capital'); for (const [id, n] of Object.entries(R)) if (!g.S.npcs[id]) g.S.npcs[id] = n; };
const T = (g, id) => CM.terms(g.S, id, g.commissionCtx());
const why = (t) => t.lines.filter((l) => !l.ok).map((l) => l.text).join(' | ');
// a fight you won, with your side as battleAllies has it (the hired among them), against these
function fight(g, foes, o = {}) {
  const allies = g.battleAllies({}, foes);
  for (const u of allies) if (o.fall?.includes(u.uid)) u.alive = false;
  for (const u of foes) u.alive = false;
  const units = [...allies, ...foes];
  g.endBattle({ state: 'victory', units, meta: {}, results: () => ({ state: 'victory', coin: o.coin || 0, items: [], units }) });
  return allies;
}
const goblins = (n = 2) => Array.from({ length: n }, () => unitFromMonster('goblin', 'enemy', {}));

test('who can be commissioned: the strong of the E-Rantel guild and Blue Rose, each with a temper and terms', () => {
  const g = makeGame(); visit(g);
  for (const [id, H] of Object.entries(CM.HIRES)) {
    const n = g.S.npcs[id];
    assert.ok(n, id);
    assert.ok(n.lvl >= 14, `${id} is strong`);
    assert.ok(H.temper.length > 40 && H.fee > 0, id);
    assert.ok(['full', 'most', 'half', 'none'].includes(H.refund), id);
    const t = T(g, id);
    assert.ok(t.per >= 10 && t.lines.length >= 2, id);
  }
  assert.equal(g.S.npcs.igvarge.lvl, 22);
});

test('Igvarge: gold plate or a deed he respects; talk does not move him; carrying a weakling costs more', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'silver';
  let t = T(g, 'igvarge');
  assert.ok(!t.ok);
  assert.match(why(t), /gold plate/);
  S.slain = { troll: 1 };
  t = T(g, 'igvarge');
  assert.ok(t.ok, why(t));
  assert.ok(t.lines.some((l) => /killed a troll/.test(l.text)));
  assert.ok(!t.lines.some((l) => /talk the price/.test(l.text)), 'flattery is wasted on him');
  assert.ok(t.per > CM.HIRES.igvarge.fee, 'you are level 1 and he is 22: more, to carry you');
  // a dark name, or a bounty, and he will not be seen with you
  S.player.karma = -100;
  assert.match(why(T(g, 'igvarge')), /too dark/);
  S.player.karma = 0; S.bounty = { erantel: 50 };
  assert.match(why(T(g, 'igvarge')), /bounty/);
});

test('Moknach: below silver he charges half again; Belliba has to like you, or be talked round', () => {
  const g = makeGame({ cha: 10 }), S = g.S; // (Charisma 11, as a human)
  S.rank = 'iron';
  const lo = T(g, 'moknach');
  assert.ok(lo.ok, why(lo));
  S.rank = 'silver';
  const hi = T(g, 'moknach');
  assert.ok(Math.abs(lo.per / hi.per - 1.5) < 0.05, `${lo.per} vs ${hi.per}`);
  // Belliba
  let b = T(g, 'belliba');
  assert.ok(!b.ok);
  assert.match(why(b), /does not know you well enough/);
  S.npcs.belliba.aff = 12;
  b = T(g, 'belliba');
  assert.ok(b.ok, why(b));
  assert.equal(b.share, 0.2);
  const g2 = makeGame({ cha: 14 });
  assert.ok(T(g2, 'belliba').ok, 'or Charisma enough');
  assert.ok(T(g2, 'belliba').per < T(g, 'belliba').per, 'and a good talker pays less');
  // the E-Rantel guards after you: he will not cross them
  S.bounty = { erantel: 10 };
  assert.match(why(T(g, 'belliba')), /guards are after you/);
});

test('Ilse of the Lantern Wardens: not while her team holds a grudge; a quarter off if they respect you', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'iron';
  const w = S.teams.wardens;
  const base = T(g, 'warden_ilse');
  assert.ok(base.ok, why(base));
  w.grudge = 40;
  assert.match(why(T(g, 'warden_ilse')), /grudge/);
  w.grudge = 0; w.respect = 45;
  const r = T(g, 'warden_ilse');
  assert.ok(r.ok);
  assert.ok(Math.abs(r.per / base.per - 0.75) < 0.05);
  // she fights as herself: a fighter of her level in her own gear
  S.rank = 'iron';
  w.respect = 0;
  assert.equal(g.commission('warden_ilse', 1), null);
  const u = g.battleAllies({}).find((x) => x.uid === 'warden_ilse');
  assert.ok(u && u.hired && u.kind === 'char' && !u.controlled);
  assert.equal(u.lvl, S.npcs.warden_ilse.lvl);
  assert.equal(u.ref.equip.main, 'longsword_steel');
  // while she is with you, the Wardens race nobody for a job (and their status does not take her off with them)
  const job = () => ({ id: 'q1', giver: 'guild', tpl: 'x', kind: 'kill', rank: 'copper', state: 'active', deadline: S.t + 5 * DAY });
  for (const [id, tm] of RV.rivalTeams(S)) if (id !== 'wardens') tm.status = 'quest';
  assert.equal(RV.contest(S, job(), S.t, () => 0), null);
  g.releaseHire('warden_ilse');
  assert.equal(RV.contest(S, job(), S.t, () => 0), 'wardens', 'and they would, with her home');
});

test('Blue Rose: Lakyus wants mithril or a debt and a good name, sees the dead through any disguise; Evileye only on her word', () => {
  const g = makeGame(), S = g.S; visit(g);
  S.rank = 'gold';
  let t = T(g, 'lakyus');
  assert.ok(!t.ok);
  assert.match(why(t), /mithril/);
  assert.match(why(t), /too dark/, 'karma 0 is not good enough for her');
  S.flags['bluerose.saved'] = 1; S.player.karma = 30;
  t = T(g, 'lakyus');
  assert.ok(t.ok, why(t));
  assert.ok(t.lines.some((l) => /Jaldabaoth's fire/.test(l.text)));
  // Evileye: on Lakyus's word (saving her friends counts), and the dead pay less
  S.flags['bluerose.saved'] = 0;
  assert.match(why(T(g, 'evileye')), /Lakyus's word/);
  S.hiredOnce = { lakyus: 1 };
  assert.ok(T(g, 'evileye').ok, why(T(g, 'evileye')));
  // Gagaran: strength or a drinking match will do for the plate, and takes 40% off
  S.rank = 'silver';
  assert.match(why(T(g, 'gagaran')), /gold plate/);
  S.player.attrs.str = 16;
  const gg = T(g, 'gagaran');
  assert.ok(gg.ok, why(gg));
  assert.ok(gg.lines.some((l) => /40% off/.test(l.text)));
  // Tia asks nothing but coin
  S.player.karma = -300; S.bounty = { erantel: 5000 };
  assert.ok(T(g, 'tia').ok, why(T(g, 'tia')));
});

test('a monster is refused, unless disguised; Lakyus is never fooled about the dead; Evileye minds less', () => {
  const g = makeGame({ race: 'skeleton' }), S = g.S; visit(g);
  S.rank = 'adamantite'; S.player.karma = 50; S.hiredOnce = { lakyus: 1 };
  g.exposed = () => 1;
  assert.match(why(T(g, 'moknach')), /monster/);
  g.exposed = () => 0;
  assert.ok(T(g, 'moknach').ok, 'a good disguise and nobody knows');
  assert.match(why(T(g, 'lakyus')), /sees the dead/);
  const e = T(g, 'evileye');
  assert.ok(e.ok, why(e));
  assert.ok(e.lines.some((l) => /a third off/.test(l.text)));
  g.exposed = () => 1;
  assert.match(why(T(g, 'moknach')), /a disguise would help/, 'a skeleton can be hidden');
  // you can see through a ghost: no disguise is ever enough, and they do not pretend otherwise
  const gh = makeGame({ race: 'ghost' });
  assert.ok(gh.commissionCtx().unhideable);
  assert.ok(!g.commissionCtx().unhideable);
  gh.exposed = () => 0.72;
  assert.match(why(T(gh, 'moknach')), /no disguise hides it well enough/);
});

test('hired: paid up front, they follow you and fight; each fight counts, and they go home when it is done', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'gold';
  const coin = S.coin, per = T(g, 'igvarge').per;
  assert.equal(g.commission('igvarge', 3), null);
  assert.equal(S.coin, coin - 3 * per);
  assert.ok(S.npcs.igvarge.inParty && CM.isHired(S, 'igvarge'));
  assert.equal(CM.contract(S, 'igvarge').left, 3);
  // your share of what the fight teaches is less with him in it, like any helper
  const xp0 = S.player.xp;
  fight(g, goblins());
  const withHim = S.player.xp - xp0;
  assert.equal(CM.contract(S, 'igvarge').left, 2);
  // a boss is one battle for him (he wants the glory)
  fight(g, [unitFromMonster('brain', 'enemy', {})]);
  assert.equal(CM.contract(S, 'igvarge').left, 1);
  fight(g, goblins());
  assert.ok(!CM.isHired(S, 'igvarge'), 'done');
  assert.ok(!S.npcs.igvarge.inParty);
  assert.ok(S.journal.some((j) => /last battle you paid Igvarge/.test(j.text)));
  assert.ok(S.npcs.igvarge.mem.some((m) => /kept to it/.test(m.text)));
  // alone, the same fight teaches more
  const g2 = makeGame(), x2 = g2.S.player.xp;
  fight(g2, goblins());
  assert.ok(g2.S.player.xp - x2 > withHim);
});

test('a boss counts as two for most; one who falls goes home hurt, and gives back what their terms say', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'iron';
  assert.equal(g.commission('warden_ilse', 5), null);
  fight(g, [unitFromMonster('brain', 'enemy', {})]);
  assert.equal(CM.contract(S, 'warden_ilse').left, 3);
  const C = CM.contract(S, 'warden_ilse'), coin = S.coin;
  fight(g, goblins(), { fall: ['warden_ilse'] });
  assert.ok(!CM.isHired(S, 'warden_ilse'));
  assert.ok(S.npcs.warden_ilse.hurtUntil > S.t);
  assert.equal(S.coin - coin, 2 * C.per, 'every coin back for the two battles not fought');
  assert.equal(CM.terms(S, 'warden_ilse', g.commissionCtx()).ok, false, 'not while she mends');
  // Igvarge keeps every coin, however it ends
  S.rank = 'gold';
  assert.equal(g.commission('igvarge', 5), null);
  const c2 = S.coin;
  fight(g, goblins(), { fall: ['igvarge'] });
  assert.equal(S.coin, c2);
});

test('Moknach stands aside from a fight far above him: it is not counted', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'silver';
  assert.equal(g.commission('moknach', 3), null);
  const big = [unitFromMonster('goblin', 'enemy', { lvl: S.npcs.moknach.lvl + 10 })];
  assert.ok(!g.battleAllies({}, big).some((u) => u.uid === 'moknach'));
  assert.ok(g.battleAllies({}, goblins()).some((u) => u.uid === 'moknach'));
  assert.ok(g.battleAllies({}).some((u) => u.uid === 'moknach'), 'with no foes named, he is counted on your side');
  fight(g, big);
  assert.equal(CM.contract(S, 'moknach').left, 3);
  // let go early: most of it back
  const coin = S.coin, per = CM.contract(S, 'moknach').per;
  g.releaseHire('moknach');
  assert.equal(S.coin - coin, Math.round(3 * per * 0.8));
  assert.ok(!S.npcs.moknach.inParty);
});

test('Belliba takes a fifth of the coin from the fights he is in', () => {
  const g = makeGame(), S = g.S;
  S.npcs.belliba.aff = 20;
  assert.equal(g.commission('belliba', 3), null);
  const coin = S.coin;
  fight(g, goblins(), { coin: 100 });
  assert.equal(S.coin - coin, 80);
});

test('at most two at once; commissions run out after their days; not in a duel or the Tomb', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'gold'; S.npcs.belliba.aff = 20;
  assert.equal(g.commission('igvarge', 8), null);
  assert.equal(g.commission('belliba', 8), null);
  assert.match(g.commission('moknach', 1), /let one go first/);
  // the Tomb lets in only you
  g.tomb = {};
  assert.ok(!g.battleAllies({}).some((u) => u.hired));
  g.tomb = null;
  // run out
  S.t += (CM.COMMISSION_DAYS + 1) * DAY;
  g.daily(Math.floor(S.t / DAY));
  assert.equal(CM.hiredIds(S).length, 0);
  assert.ok(S.journal.some((j) => /run its 10 days/.test(j.text)));
});

test('in talk: the offer lays out their terms; on the road you see what is left and can let them go', () => {
  const g = makeGame(), S = g.S;
  S.rank = 'silver';
  const pickL = (node, re) => node.opts.find((o) => re.test(o.label));
  let node = buildDialogue(g, 'npc', { npc: S.npcs.igvarge, ent: null });
  const ask = pickL(node, /fight beside me/);
  assert.ok(ask, 'the offer is there');
  node = ask.fn();
  assert.match(node.text, /× Wants gold plate/);
  assert.ok(!node.opts.some((o) => /battles? \(/.test(o.label)), 'nothing to buy while he refuses');
  S.rank = 'gold';
  node = buildDialogue(g, 'npc', { npc: S.npcs.igvarge, ent: null });
  node = pickL(node, /fight beside me/).fn();
  assert.match(node.text, /✓ Your plate \(gold\)/);
  assert.match(node.text, /Nothing back, however it ends/);
  for (const k of CM.SIZES) assert.ok(node.opts.some((o) => new RegExp(`^${k} battles? \\(`).test(o.label)), k);
  node = pickL(node, /^3 battles/).fn();
  assert.match(node.text, /for 3 battles/);
  assert.ok(CM.isHired(S, 'igvarge'));
  // on the road
  node = buildDialogue(g, 'npc', { npc: S.npcs.igvarge, ent: null });
  assert.match(node.sub, /3 of 3 battles left/);
  node = pickL(node, /You can go/).fn();
  assert.match(node.text, /The coin stays with me/);
  pickL(node, /Yes, go/).fn();
  assert.ok(!CM.isHired(S, 'igvarge'));
});
