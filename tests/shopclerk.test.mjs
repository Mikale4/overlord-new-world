// Whoever minds a shop of yours stands behind its counter in shop hours (rpg/careers.js clerkOnDuty), at the spot
// the world plan keeps for each counter (world/structures.js ownedPlan, meta.clerks), drawn by game/entities.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CAR from '../js/rpg/careers.js';
import * as CH from '../js/rpg/character.js';
import { clerkName } from '../js/sim/npcs.js';
import { World } from '../js/world/world.js';
import { B } from '../js/data/blocks.js';

const shopS = () => {
  const S = { coin: 0, t: 0, npcs: {}, companions: {}, made: {}, party: ['player'], factions: {} };
  CAR.biz(S).shops.er_shop = { stock: [], markup: 0.15, till: 0, clerk: null, rep: 20, since: 86400 * 3, paidUntil: Infinity, sold: 0, earned: 0 };
  return S;
};

test('a hired clerk is there in shop hours, the same person every day; nobody minds a shop without a clerk', () => {
  const S = shopS(), sh = CAR.biz(S).shops.er_shop;
  assert.equal(CAR.clerkOnDuty(S, 'er_shop', 12), null);
  sh.clerk = 'hired';
  const a = CAR.clerkOnDuty(S, 'er_shop', 12), b = CAR.clerkOnDuty(S, 'er_shop', 9);
  assert.ok(a?.hired);
  assert.deepEqual(a, b);
  assert.equal(clerkName(a.seed, a.sex), clerkName(b.seed, b.sex));
  assert.match(clerkName(a.seed, a.sex), /^\S+ \S+$/);
  assert.equal(CAR.clerkOnDuty(S, 'er_shop', 6), null, 'before half past seven');
  assert.equal(CAR.clerkOnDuty(S, 'er_shop', 19.5), null, 'after seven in the evening');
  assert.equal(CAR.clerkOnDuty(S, 'er_stall', 12), null, 'a shop you do not have');
});

test('your own merchant minds the shop unless riding with you, away with a wagon, or no longer your merchant', () => {
  const S = shopS(), sh = CAR.biz(S).shops.er_shop;
  const c = CH.newCharacter({ id: 'm1', name: 'Greta', race: 'human', sex: 'f' });
  S.companions.m1 = c; S.made.m1 = { job: 'merchant', shop: 'er_shop' }; sh.clerk = 'm1';
  assert.deepEqual(CAR.clerkOnDuty(S, 'er_shop', 12), { id: 'm1' });
  S.party.push('m1'); assert.equal(CAR.clerkOnDuty(S, 'er_shop', 12), null); S.party.pop();
  c.caravan = 'w1'; assert.equal(CAR.clerkOnDuty(S, 'er_shop', 12), null); delete c.caravan;
  S.made.m1.job = 'fighter'; assert.equal(CAR.clerkOnDuty(S, 'er_shop', 12), null);
});

test('every counter of yours has a spot behind it: open floor, facing the counter', () => {
  const flags = { 'shop.er_shop': 3, 'shop.er_stall': 3, 'shop.way_stall': 3, 'shop.carne_corner': 3 };
  const W = new World(flags), at = W.plan.meta.clerks;
  assert.deepEqual(Object.keys(at).sort(), Object.keys(CAR.PREMISES).sort());
  for (const [pid, p] of Object.entries(at)) {
    assert.ok(!W.isSolid(p.x, p.y, p.z) && !W.isSolid(p.x, p.y + 1, p.z), `${pid}: room to stand`);
    assert.ok(W.isSolid(p.x, p.y - 1, p.z), `${pid}: a floor underfoot`);
    const fx = p.x + Math.round(Math.sin(p.yaw)), fz = p.z + Math.round(Math.cos(p.yaw));
    assert.equal(W.getBlock(fx, p.y, fz), B.COUNTER, `${pid}: the counter in front`);
    assert.equal(W.plan.interact.get(`${fx},${p.y},${fz}`)?.shop, pid, `${pid}: it is this shop's counter`);
  }
});

test('the clerk is drawn behind the counter in shop hours and opens nothing else', async () => {
  const { Entities } = await import('../js/game/entities.js');
  const S = shopS(), sh = CAR.biz(S).shops.er_shop;
  const spot = { x: 100, y: 30, z: 100, yaw: Math.PI };
  const models = new Set();
  const g = { S, mode: 'explore', city: null, tomb: null, player: { body: { pos: { x: 104, y: 30, z: 100 } } }, r: { scene: { add: (m) => models.add(m), remove: (m) => models.delete(m) } }, world: { plan: { meta: { clerks: { er_shop: spot } } } } };
  const E = new Entities(g);
  S.t = 12 * 3600;
  E.syncClerks();
  assert.equal(E.clerks.size, 0, 'no clerk hired');
  sh.clerk = 'hired';
  E.syncClerks();
  const e = E.clerks.get('er_shop');
  assert.ok(e && e.kind === 'clerk' && e.talkable && e.shopId === 'er_shop');
  assert.deepEqual([e.body.pos.x, e.body.pos.y, e.body.pos.z, e.yaw], [100.5, 30, 100.5, Math.PI]);
  assert.equal(e.name, clerkName(e.who.seed, e.who.sex));
  assert.equal(E.nearestTalkable({ x: 100.5, y: 30, z: 102.5 }, Math.PI), e, 'across the counter, facing them');
  E.syncClerks();
  assert.equal(E.clerks.get('er_shop'), e, 'not rebuilt every sync');
  S.t = 20 * 3600; E.syncClerks();
  assert.equal(E.clerks.size, 0, 'gone home after hours');
  assert.equal(E.list.length, 0);
  S.t = 12 * 3600;
  S.companions.m1 = CH.newCharacter({ id: 'm1', name: 'Greta', race: 'human', sex: 'f' }); S.made.m1 = { job: 'merchant', shop: 'er_shop' }; sh.clerk = 'm1';
  E.syncClerks();
  assert.equal(E.clerks.get('er_shop')?.name, 'Greta', 'your merchant in their own likeness');
  g.city = { region: 'arwintar' }; E.syncClerks();
  assert.equal(E.clerks.size, 0, 'not drawn on another map');
  g.city = null; g.player.body.pos.x = 400; E.syncClerks();
  assert.equal(E.clerks.size, 0, 'nor far away');
  assert.equal(models.size, 0);
});

test('your shop is on the map at its counter, with who minds it and when', async () => {
  const { services } = await import('../js/ui/minimap.js');
  const W = new World({ 'shop.er_shop': 3 }), S = shopS(), sh = CAR.biz(S).shops.er_shop;
  S.quests = []; S.flags = {};
  const g = { S, world: W, city: null };
  const mine = () => services(g).find((s) => s.id === 'own_er_shop');
  assert.equal(mine().name, 'Your shop');
  assert.deepEqual([mine().x, mine().z], [W.plan.meta.clerks.er_shop.x, W.plan.meta.clerks.er_shop.z]);
  assert.equal(mine().keeper, null);
  assert.match(mine().note, /nothing sells/);
  sh.clerk = 'hired';
  const h = CAR.clerkOnDuty(S, 'er_shop', 12);
  assert.equal(mine().keeper, `${clerkName(h.seed, h.sex)} (hired)`);
  assert.equal(mine().hours, '7:30 am to 7:00 pm');
});
