// The class overhaul (docs/CLASS_PLAN.md), with its switch on: every class has three options at every slot, the rules
// of mentors, advancements and awakenings hold, and the new kinds of skill do in battle what their words say.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';
const { TREE, TREE_CLASSES, SLOTS_AT, WAS } = await import('../js/data/tree.js');
const { KIT_ABILITIES, OPTIONS, KIT_ERRORS, DARK, unwritten, treeOptions } = await import('../js/data/treekit.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { CLASSES } = await import('../js/data/classes.js');
const CH = await import('../js/rpg/character.js');
const T = await import('../js/rpg/tree.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');

const flatGrid = (w = 17, h = 13, hgt = 20) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(hgt), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const person = (o = {}) => CH.newCharacter({ name: 'Ada', race: 'human', sex: 'f', attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 }, rollSeed: 7, ...o });
// n levels of a class, choosing the i-th of three every time (its mentor has spoken first)
const learn = (c, id, n = TREE_CLASSES[id].max, i = 0) => { T.teach(c, id); for (let k = 0; k < n; k++) { c.pendingLevels++; assert.ok(CH.addClassLevel(c, id, false, (slot, from) => from[Math.min(i, from.length - 1)]), `${id} ${k + 1}`); } return c; };
const idOf = (name) => Object.keys(KIT_ABILITIES).find((k) => KIT_ABILITIES[k].name === name && !KIT_ABILITIES[k].darkOf);

test('every class of the tree is written: three different options at every slot, his and hers', () => {
  assert.deepEqual(KIT_ERRORS, []);
  assert.deepEqual(unwritten(), []);
  assert.equal(Object.keys(TREE_CLASSES).length, 390); // Includes 10 personal classes per jujutsu guest.
  for (const [cls, by] of Object.entries(OPTIONS)) for (const sex of ['m', 'f']) {
    const all = Object.values(by[sex]);
    assert.equal(all.length, SLOTS_AT[TREE_CLASSES[cls].tree.step].length + (cls === 'ga_mahoraga' ? 5 : 0), cls); // (five more there, for Mahoraga himself)
    for (const ids of all) { assert.equal(new Set(ids).size, 3, cls); for (const id of ids) assert.ok(ABILITIES[id]?.name && ABILITIES[id].desc, `${cls}: ${id}`); }
    assert.equal(new Set(all.flat()).size, all.length * 3, `${cls}: nothing offered twice`);
  }
  for (const a of Object.values(KIT_ABILITIES)) if (a.summon) assert.ok(MONSTERS[a.summon.id], a.name);
});

test('every skill a class offers can be used at the level it is taught, whatever its tier; the same spell from a tome waits', () => {
  for (const [cls, by] of Object.entries(OPTIONS)) for (const sex of ['m', 'f']) for (const [slot, ids] of Object.entries(by[sex])) {
    const lv = Object.entries(CLASSES[cls].grants).find(([, g]) => g.includes(slot))?.[0];
    if (!lv) continue;
    for (const id of ids) {
      if (ABILITIES[id].superTier) continue;
      const c = { race: 'human', sex, classes: { [cls]: +lv }, rolls: { [`${cls}:${slot}`]: id }, learned: [], equip: {}, attrs: {} };
      assert.ok(CH.knownAbilities(c).includes(id), `${cls} ${lv}: ${id}`);
      assert.deepEqual(CH.pendingSpells(c), [], `${cls} ${lv}: nothing waits`);
    }
  }
  const c = person({ cls: 'rb_human' }); learn(c, 'jb_cleric', 5); c.learned.push('raise_dead');
  assert.ok(!CH.knownAbilities(c).includes('raise_dead'), 'a tome does not lift its reader above their tier');
});

test('a job needs its mentor, an advancement fifteen levels and one job only, an awakening ten more', () => {
  const c = person(), st = (id) => T.treeStatus(c, id);
  assert.ok(!st('jb_warrior').ok, 'no mentor yet');
  assert.ok(st('rb_human').ok, 'born with it'); assert.ok(st('rb_elf').barred);
  learn(c, 'jb_warrior', 14);
  const [[adv, wake], [adv2]] = TREE.job.jb_warrior.adv;
  T.teach(c, adv); assert.ok(!st(adv).ok, 'fourteen levels are not fifteen');
  learn(c, 'jb_warrior', 1); assert.ok(st(adv).ok); assert.ok(st('jb_warrior').maxed);
  learn(c, adv, 10); assert.ok(!st(wake).ok, 'the mentor has not said so'); T.teach(c, wake); assert.ok(st(wake).ok);
  T.teach(c, adv2); assert.ok(st(adv2).ok, 'all three of one job may be taken');
  learn(c, 'jb_cleric', 15);
  const other = TREE.job.jb_cleric.adv[0][0]; T.teach(c, other); assert.ok(st(other).barred, 'advancements from one job only');
  learn(c, wake, 5);
  learn(c, adv2, 10); const w2 = TREE.job.jb_warrior.adv[1][1]; T.teach(c, w2); assert.ok(st(w2).barred, 'one true awakening');
  assert.equal(T.mainJob(c), 'jb_warrior');
  // the race: one line
  learn(c, 'rb_human', 15); const [r1, r2] = TREE.race.rb_human.adv; learn(c, r1[0], 1); T.teach(c, r2[0]); assert.ok(st(r2[0]).barred);
});

test('someone you made takes what you were taught; a guest only their own classes', () => {
  const you = person(), hire = person({ name: 'Bo' });
  assert.ok(!T.treeStatus(hire, 'jb_bard', { taught: you.taught }).ok);
  T.teach(you, 'jb_bard'); assert.ok(T.treeStatus(hire, 'jb_bard', { taught: you.taught }).ok);
  const guest = person({ name: 'Guest' }); guest.follows = ['jb_warrior'];
  assert.ok(T.treeStatus(guest, 'jb_warrior').ok); assert.ok(T.treeStatus(guest, 'jb_bard', { taught: you.taught }).barred);
});

test('what is chosen is what is learnt, and a change of sex changes it to the same place of the other kit', () => {
  const [adv] = TREE.job.jb_martial.adv[0], c = person({ sex: 'm' });
  learn(c, 'jb_martial', 15); learn(c, adv, 10, 2);
  const his = treeOptions(adv, 's1', 'm')[2], hers = treeOptions(adv, 's1', 'f')[2];
  assert.ok(CH.knownAbilities(c).includes(his)); assert.notEqual(his, hers);
  const grown = { ...c.grow };
  c.sex = 'f'; assert.ok(T.swapKits(c, 'm') >= 4);
  assert.ok(CH.knownAbilities(c).includes(hers)); assert.ok(!CH.knownAbilities(c).includes(his));
  c.sex = 'm'; T.swapKits(c, 'f');
  for (const k of Object.keys(grown)) assert.ok(Math.abs(grown[k] - c.grow[k]) < 1e-6, k);
  assert.ok(CH.knownAbilities(c).includes(his));
});

test('an angel that falls keeps its levels, and each skill becomes the one in its place', () => {
  const c = person({ race: 'angel' }); learn(c, 'rb_angel', 15); learn(c, 'ra_archangel', 10, 1);
  c.karma = -200; assert.equal(CH.fall(c), null);
  assert.equal(c.race, 'fallen_angel'); assert.equal(c.classes.rb_fallen_angel, 15); assert.equal(c.classes.ra_fallen_archangel, 10); assert.ok(!c.classes.rb_angel && !c.classes.ra_archangel);
  assert.ok(CH.knownAbilities(c).includes(treeOptions('ra_fallen_archangel', 's1', 'f')[1]));
  assert.ok(!CH.knownAbilities(c).some((id) => ABILITIES[id].dtype === 'holy'));
});

test('holy skills turn dark in the hands of the undead, whose healing mends the living and the dead', () => {
  const id = Object.keys(DARK.death).find((k) => ABILITIES[k].by === 'jb_cleric' && ABILITIES[k].dtype === 'holy'), D = ABILITIES[DARK.death[id]];
  assert.equal(D.dtype, 'negative'); assert.match(D.desc, /negative.energy/i);
  const c = person({ race: 'skeleton' }), h = person();
  assert.equal(CH.raceSwap(c, id), DARK.death[id]); assert.equal(CH.raceSwap(h, id), id);
  const mend = Object.keys(DARK.death).find((k) => ABILITIES[k].kind === 'heal'); assert.equal(ABILITIES[DARK.death[mend]].energy, 'none');
  learn(c, 'jb_cleric', 15); assert.ok(!CH.knownAbilities(c).some((x) => ABILITIES[x].dtype === 'holy'));
});

// a fight with one of the kit's skills in hand
function duel(name, o = {}) {
  const c = person(); learn(c, 'jb_warrior', 15); c.attrs.int = c.attrs.str = 40;
  const id = name && idOf(name); if (id) c.learned.push(id);
  const u = unitFromChar(c, 'ally', { controlled: true }), foes = (o.foes || ['ogre']).map((m) => unitFromMonster(m, 'enemy', { lvl: 30 }));
  const mates = (o.mates || []).map((n) => unitFromChar(person({ name: n }), 'ally', { controlled: true }));
  const b = new Battle({ grid: flatGrid(), seed: o.seed || 5, allies: [u, ...mates], enemies: foes, inv: [] });
  u.x = 4; u.z = 6; foes.forEach((f, i) => { f.x = 7 + i; f.z = 6; f.hp = f.maxHp = 9000; }); mates.forEach((m, i) => { m.x = 4; m.z = 7 + i; });
  b.cur = u; u.acted = false; u.moved = false; u.mp = u.maxMp = 400; u.sp = u.maxSp = 400;
  if (id && !u.abilities.includes(id)) u.abilities.push(id);
  return { b, u, foes, mates, id };
}

test('the new kinds of blow: dragged in, leaping on, a whole field, a price in blood', () => {
  { const { b, u, foes: [f], id } = duel('Whoever Is Last in Line'); f.x = 5; assert.ok(id); assert.ok(b.act(u, id, f.x, f.z)); }
  { const { b, u, foes: [f], id } = duel('Bring It Down Here'); assert.equal(b.canUse(u, id), null); b.act(u, id, f.x, f.z); assert.equal(Math.abs(f.x - u.x), 1, 'pulled beside the caster'); }
  { const { b, u, foes, id } = duel('It Heard That', { foes: ['ogre', 'ogre', 'ogre'] }); b.act(u, id, foes[0].x, foes[0].z); assert.ok(foes.filter((f) => f.hp < f.maxHp).length >= 2, 'it leapt'); }
  { const { b, u, foes, id } = duel('This Is How You Die'); const f = foes[0]; f.x = 5; f.hp = 100; b.act(u, id, f.x, f.z); assert.ok(!f.alive); }
  { const { b, u, foes, id } = duel('Checkmate, Is It', { foes: ['ogre', 'ogre', 'ogre'] }); foes[2].x = 16; foes[2].z = 12; b.rng.chance = () => true; b.act(u, id, u.x, u.z); assert.ok(foes.every((f) => b.has(f, 'slow')), 'wherever they stand'); }
  { const { b, u, foes: [f], id } = duel('End of This'); f.x = 5; const hp = u.hp; b.act(u, id, f.x, f.z); assert.ok(u.hp <= hp - Math.floor(u.maxHp * 0.1)); }
});

test('a friend given another turn is next to act; an echo strikes twice', () => {
  { const { b, u, mates: [m], id } = duel('Fall In', { mates: ['Cy'] }); const ct = m.ct; b.act(u, id, m.x, m.z); assert.ok(m.ct >= ct + 100); }
  const { b, u, foes: [f], id } = duel('It Heard That'); u.s.art = { ...(u.s.art || {}), echo: 1 };
  b.rng.chance = () => true; const from = b.log?.length || 0; void from;
  let echoes = 0; const emit = b.emit.bind(b); b.emit = (e) => { if (e.label === 'Echo') echoes++; return emit(e); };
  b.act(u, id, f.x, f.z); assert.equal(echoes, 1);
});

test('Auto can fight with every kit: no skill of any class breaks a battle', { timeout: 120000 }, () => {
  const roots = Object.keys(TREE.job); let used = 0;
  for (const [i, root] of roots.entries()) for (const sex of ['m', 'f']) {
    const line = TREE.job[root].adv[(i + (sex === 'f' ? 1 : 0)) % 3], races = Object.keys(TREE.race), rb = races[(i * 2 + (sex === 'f' ? 1 : 0)) % races.length], rl = TREE.race[rb].adv[i % 3];
    const c = person({ race: TREE.race[rb].race, sex });
    for (const [k, id] of [root, line[0], line[1], rb, rl[0], rl[1]].entries()) learn(c, id, undefined, (i + k) % 3);
    const u = unitFromChar(c, 'ally', { controlled: false }), foes = [0, 1, 2].map(() => unitFromMonster('ogre', 'enemy', { lvl: 55 }));
    const b = new Battle({ grid: flatGrid(), seed: 11 + i, allies: [u, unitFromChar(person({ name: 'Cy' }), 'ally', {})], enemies: foes, inv: [] });
    const emit = b.emit.bind(b); b.emit = (e) => { if (e.type === 'act' && e.uid === u.uid && KIT_ABILITIES[e.ability]) used++; return emit(e); };
    let n = 0; while (b.state === 'active' && n++ < 120) { const v = b.next(); if (!v) break; b.runAI(v); b.events.length = 0; }
    assert.ok(Number.isFinite(u.hp), `${root} ${sex}`);
  }
  assert.ok(used > 60, `skills of the tree used: ${used}`);
});

test('every old class has its place in the tree', () => {
  for (const [old, to] of Object.entries(WAS)) for (const id of [].concat(to)) assert.ok(TREE_CLASSES[id], `${old}: ${id}`);
});

test('mastery gates check every parent and allow parallel personal paths',()=>{
  for(const who of ['gojo','sukuna']){
    const c=person({id:who}), own=Object.keys(TREE_CLASSES).filter(k=>TREE_CLASSES[k].only===who);
    assert.equal(own.length,10);
    for(const id of own){
      const {tree,max}=TREE_CLASSES[id];
      assert.equal(max,{base:15,adv:10,wake:5}[tree.step]);
      if(!tree.mastery)continue;
      const full=Object.fromEntries(tree.mastery.map(k=>[k,TREE_CLASSES[k].max]));
      for(const k of tree.mastery){
        c.classes={...full,[k]:full[k]-1};
        assert.equal(CH.classStatus(c,id).ok,false,id+' requires '+k);
        assert.equal(CH.addClassLevel(c,id,true),false);
      }
      c.classes=full;
      assert.ok(CH.classStatus(c,id).ok,id);
    }
    c.classes={};
    const sorc=who==='gojo'?'gb_six_sorcerer':'gb_curse_sorcerer';
    learn(c,sorc);
    for(const path of ['reverse','simple','amplification'])learn(c,'ga_'+who+'_'+path);
    learn(c,'gw_'+who+'_domain');
    assert.equal(CH.totalLevel(c),50);
    assert.ok(!CH.classStatus(c,'gw_'+who+'_domain').ok);
  }
});

test('World Cutting Slash deals the same damage through stacked defenses',()=>{
  function hit(armored){
    const {b,u,foes:[t],id}=duel('World Cutting Slash');
    Object.assign(u.ref.classes,{rb_human:15,gb_cleave:15,gb_dismantle:15,gb_ten_shadows:10});
    if(armored){
      t.s.def=t.s.mdef=99999; t.s.spellImmune=99; t.resist={slash:0};
      t.statuses=['fortress','mist','ward_slash','shield','def_up','mdef_up'].map(id=>({id,value:9000,turns:3}));
    }
    const before=t.hp;
    assert.ok(b.act(u,id,t.x,t.z));
    assert.equal(t.hp,before);
    b.superTick(u);
    if(armored)assert.equal(b.stat(t,'shield').value,9000);
    return before-t.hp;
  }
  const base=hit(false);
  assert.ok(base>0);
  assert.equal(hit(true),base);
});

test('domain expansions replace each other, affect foes and expire',()=>{
  const {b,u,foes:[t],id}=duel('Malevolent Shrine');
  assert.ok(b.act(u,id,u.x,u.z));
  assert.equal(b.jjDom.world,'shrine');
  const hp=t.hp;
  b.jjTurn(t);
  assert.ok(t.hp<hp);
  b.jjOpen(u,ABILITIES[idOf('Unlimited Void')]);
  assert.equal(b.jjDom.world,'void');
  b.jjTurn(t);
  assert.ok(b.has(t,'silence'));
  b.round+=5;
  b.jjTurn(u);
  assert.equal(b.jjDom,null);
});

test('every World Cutting Slash prerequisite is protected against refund',()=>{
  const c=person({id:'sukuna'});
  for(const id of ['gb_cleave','gb_dismantle','gb_ten_shadows','ga_mahoraga'])learn(c,id);
  learn(c,'gw_world_cutting_slash',1);
  for(const id of TREE_CLASSES.gw_world_cutting_slash.tree.mastery)assert.ok(CH.unmakeBar(c,id));
});

test('both super-tier families charge, break on cumulative damage and spend the shared use',async()=>{
  const {buildSorcerer}=await import('../js/sim/jujutsu.js');
  const {guestTo}=await import('../js/rpg/guests.js');
  for(const [who,base,upgrade] of [['gojo','Hollow Purple','Unrestricted Purple'],['sukuna','World Cutting Slash','Sever Space']]){
    for(const name of [base,upgrade])for(const interrupt of [true,false]){
      const c=guestTo(buildSorcerer(who),100);
      CH.restore(c);
      const id=idOf(name), ab=ABILITIES[id];
      const u=unitFromChar(c,'ally',{controlled:true}), t=unitFromMonster('ogre','enemy',{lvl:30});
      const b=new Battle({grid:flatGrid(),seed:9,allies:[u],enemies:[t],inv:[]});
      b.cur=u;u.x=u.z=5;t.x=7;t.z=5;t.hp=t.maxHp=9999;
      if(u.inf){u.inf=null;u.statuses=u.statuses.filter(s=>s.id!=='infinity');} // (while Infinity is on no blow reaches him to break it: tests/infinity.test.mjs)
      assert.ok(u.abilities.includes(id),name);
      const mp=u.mp;
      assert.ok(b.act(u,id,ab.target==='self'?u.x:t.x,t.z),name);
      assert.equal(u.mp,mp);
      assert.equal(t.hp,9999);
      assert.equal(u.casting.need,Math.round(.4*u.maxHp));
      if(interrupt){
        b.damage(u,u.casting.need-1,'true',t);
        assert.ok(u.casting);
        b.damage(u,1,'true',t);
        assert.ok(!u.casting);
      }
      u.acted=u.moved=false;
      b.startTurn(u);
      assert.equal(t.hp===9999,interrupt,name);
      assert.equal(b.canUse(u,idOf(base)),'Already used');
      assert.equal(b.canUse(u,idOf(upgrade)),'Already used');
    }
  }
});
