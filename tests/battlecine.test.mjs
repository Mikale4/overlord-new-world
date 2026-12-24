// #366: the clutch moments the battle camera comes down close for (game/battlecine.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { clutchOf, bigSkill, notable, battleFxOptions } from '../js/game/battlecine.js';
import { ABILITIES } from '../js/data/abilities.js';
import { DEFAULT_SETTINGS } from '../js/game/game.js';

// a small battle: two of yours (a hero and a summoned skeleton), three foes (two goblins and a boss)
const units = {
  me: { uid: 'me', side: 'ally', kind: 'char', name: 'Mihe' },
  ri: { uid: 'ri', side: 'ally', kind: 'char', name: 'Rimuru' },
  sk: { uid: 'sk', side: 'ally', mid: 'skeleton', summoner: 'me', name: 'Skeleton' },
  g1: { uid: 'g1', side: 'enemy', mid: 'goblin', name: 'Goblin' },
  g2: { uid: 'g2', side: 'enemy', mid: 'goblin', name: 'Goblin' },
  bo: { uid: 'bo', side: 'enemy', mid: 'hamsuke', boss: true, name: 'Wise King' },
};
const unit = (id) => units[id];
const snap = (o) => Object.fromEntries(Object.keys(units).map((id) => [id, { hp: 100, maxHp: 100, alive: true, ...(o[id] || {}) }]));
const act = (uid, before, ability = 'attack') => ({ type: 'act', uid, ability, snap: snap(before) });

test('a killing blow on the last foe is the finale; on a boss, a boss shot; an ordinary one only when it is something', () => {
  // the last foe standing falls
  let e = act('me', { g1: { hp: 30 }, g2: { alive: false, hp: 0 }, bo: { alive: false, hp: 0 } });
  let c = clutchOf(e, [{ type: 'damage', uid: 'g1', kill: true, snap: snap({ g1: { hp: 0, alive: false }, g2: { alive: false, hp: 0 }, bo: { alive: false, hp: 0 } }) }], unit);
  assert.equal(c.kind, 'finale');
  // the boss falls, others still up
  e = act('me', { bo: { hp: 20 } });
  c = clutchOf(e, [{ type: 'damage', uid: 'bo', kill: true, snap: snap({ bo: { hp: 0, alive: false } }) }], unit);
  assert.equal(c.kind, 'boss');
  // a goblin finished off from 20%: nothing; one cut down from full health in one blow: a kill shot, unless too soon
  e = act('me', { g1: { hp: 20 } });
  assert.equal(clutchOf(e, [{ type: 'damage', uid: 'g1', kill: true, snap: snap({ g1: { hp: 0, alive: false } }) }], unit), null);
  e = act('me', {});
  const out = [{ type: 'damage', uid: 'g1', kill: true, snap: snap({ g1: { hp: 0, alive: false } }) }];
  assert.equal(clutchOf(e, out, unit).kind, 'kill');
  assert.equal(clutchOf(e, out, unit, { cool: true }), null);
  // on "Every kill" the finishing-off counts too; on "Off" nothing does
  e = act('me', { g1: { hp: 20 } });
  assert.equal(clutchOf(e, out, unit, { mode: 'Every kill' }).kind, 'kill');
  assert.equal(clutchOf(e, out, unit, { mode: 'Off' }), null);
});

test('one of yours falls, survives on a sliver, slips a blow on their last legs, or comes back', () => {
  // the hero is killed (Rimuru still stands, so it is not the last of the side)
  let e = act('g1', { me: { hp: 10 } });
  assert.equal(clutchOf(e, [{ type: 'damage', uid: 'me', kill: true, snap: snap({ me: { hp: 0, alive: false } }) }], unit).kind, 'fall');
  // the summoned skeleton falling is no moment
  e = act('g1', { sk: { hp: 10 } });
  assert.equal(clutchOf(e, [{ type: 'damage', uid: 'sk', kill: true, snap: snap({ sk: { hp: 0, alive: false } }) }], unit), null);
  // a blow leaves the hero on 8 of 100 from 40: still standing; from 10 to 8 it is not a moment (already on a sliver)
  e = act('g1', { me: { hp: 40 } });
  assert.equal(clutchOf(e, [{ type: 'damage', uid: 'me', snap: snap({ me: { hp: 8 } }) }], unit).kind, 'survive');
  e = act('g1', { me: { hp: 10 } });
  assert.equal(clutchOf(e, [{ type: 'damage', uid: 'me', snap: snap({ me: { hp: 8 } }) }], unit), null);
  // a foe's blow missing the hero on 20%: a close call; missing them on full health: nothing
  e = act('g1', { me: { hp: 20 } });
  assert.equal(clutchOf(e, [{ type: 'miss', uid: 'me', snap: snap({ me: { hp: 20 } }) }], unit).kind, 'dodge');
  e = act('g1', {});
  assert.equal(clutchOf(e, [{ type: 'miss', uid: 'me', snap: snap({}) }], unit), null);
  // brought back
  e = act('me', { g2: { alive: false, hp: 0 } }, 'raise_dead');
  assert.equal(clutchOf(e, [{ type: 'revive', uid: 'g2', snap: snap({}) }], unit).kind, 'revive');
});

test('great skills get a shot as they gather; the moment they make, after', () => {
  assert.ok(bigSkill(ABILITIES.reality_slash), 'tier 10');
  assert.ok(!bigSkill(ABILITIES.fireball), 'tier 3');
  const art = Object.values(ABILITIES).find((A) => A.uqAct && A.uq);
  assert.ok(art && bigSkill(art), "a race's own once-a-fight art");
  const once = Object.values(ABILITIES).filter((A) => A.kit && A.uses === 1 && A.kind !== 'passive');
  assert.ok(once.length && once.every(bigSkill), 'every skill of a class that can be used once a battle');
  assert.ok(!bigSkill(ABILITIES.uq_human), 'a race passive is not used');
  assert.ok(Object.values(ABILITIES).filter((A) => A.superTier).every(bigSkill), 'every super-tier spell');
  assert.ok(bigSkill(ABILITIES.wonderland), 'Wonderland');
  // a great skill that kills the boss: the boss moment, flagged big (the gathering shot first)
  const e = act('me', { bo: { hp: 50 } }, 'reality_slash');
  const c = clutchOf(e, [{ type: 'damage', uid: 'bo', kill: true, snap: snap({ bo: { hp: 0, alive: false } }) }], unit);
  assert.equal(c.kind, 'boss'); assert.ok(c.big);
  // one that kills nothing: the gathering shot alone, even right after another shot
  const d = clutchOf(act('me', {}, 'reality_slash'), [{ type: 'damage', uid: 'g1', snap: snap({ g1: { hp: 60 } }) }], unit, { cool: true });
  assert.equal(d.kind, 'big');
});

test('the last of your side falling (summons do not count) ends it', () => {
  const e = act('g1', { me: { hp: 10 }, ri: { alive: false, hp: 0 } });
  assert.equal(clutchOf(e, [{ type: 'damage', uid: 'me', kill: true, snap: snap({ me: { hp: 0, alive: false }, ri: { alive: false, hp: 0 } }) }], unit).kind, 'finale');
});

test('who matters, and the settings', () => {
  assert.ok(notable(units.me) && notable(units.bo));
  assert.ok(!notable(units.g1) && !notable(units.sk));
  for (const [k, , choices, def] of battleFxOptions) { assert.ok(choices.includes(def)); assert.equal(DEFAULT_SETTINGS[k], def); }
  assert.equal(DEFAULT_SETTINGS.battleCine, 'Clutch moments');
});
