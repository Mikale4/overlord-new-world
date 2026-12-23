// The Treasury of Nazarick's watch, and Pandora's Actor's bargain with the Tomb's enemy (rpg/treasury.js holds the
// rules). Mixed into TombFloor (game/floor.js), so `this` is the Treasury's floor and this.v the TombVisit.
//   - four of the Tomb's own always stand the watch: Pandora's Actor in his Hall of Arms, three more across the vault
//     a few paces in from where the Ring sets you down;
//   - the Tomb's enemy, arriving, meets them all: Pandora's Actor has taken the Treasury into himself, and dies with
//     it if he dies; leave him standing alone and he offers a piece of it a day for his life (game/battleview.js
//     spareAsk); spare him and he deals with you from then on (pactMenu), refuse and the fight goes on;
//   - killed, he takes it all with him: the heaps and the racks are bare from then on.
// What they say and do here is this game's own.
import * as TR from '../rpg/treasury.js';
import * as NZ from '../rpg/nazarick.js';
import * as INV from '../rpg/invasion.js';
import * as CH from '../rpg/character.js';
import { unitFromMonster } from '../rpg/combat.js';
import { DEEP_SPOTS } from '../world/deep.js';
import { TOMB } from '../world/tomb.js';
import { B } from '../data/blocks.js';
import { ITEMS } from '../data/items.js';
import { fmtCoins } from '../core/math.js';

const BASE = TOMB.base;
// where the watch stands: across the vault, clear of the heaps, facing the way the Ring sets you down
export const WATCH_AT = [{ x: 173.5, z: 287.5 }, { x: 177, z: 288.5 }, { x: 180.5, z: 287.5 }, { x: 177, z: 285.5 }];
const VAULT = { x0: 166, x1: 188, z0: 276, z1: 320 };
const list = (a) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;

export const TreasuryWatch = {
  spawnWatch() {
    const S = this.S, T = DEEP_SPOTS.treasury, all = TR.treasuryWatch(S, S.t), ids = all.filter((id) => id !== 'pandora');
    this.watchIds = ids;
    ids.forEach((id, i) => {
      const at = WATCH_AT[i];
      const e = this.v.put(TR.WATCH_LOOKS[id], { x: at.x, y: BASE + 1, z: at.z, yaw: T.pandora.yaw }, { talk: `Speak to ${TR.WATCH_NAMES[id]}`, id: 'watch_' + id, name: TR.WATCH_NAMES[id] });
      e.floorThing = { kind: 'watch', who: id };
    });
    if (TR.treasuryLost(S)) this.bareVault();
    if (!this.v.hostile) this.g.ui.toast(`On the Treasury's watch today: ${list(all.map((id) => TR.WATCH_NAMES[id]))}.`, 6000);
  },
  // Gone with Pandora's Actor: not a coin left in the vault (put back as the floor is built; taken away again here)
  bareVault() {
    const w = this.g.world;
    for (let x = VAULT.x0; x <= VAULT.x1; x++) for (let z = VAULT.z0; z <= VAULT.z1; z++) for (let y = BASE + 1; y <= BASE + 6; y++) if (w.getBlock(x, y, z) === B.COINS) w.setBlock(x, y, z, 0, false);
  },
  watchHere() { return (this.watchIds || []).filter((id) => this.v.find('watch_' + id)); },
  pandoraHere() { return !!this.v.find('pandora_t') && !NZ.isFallen(this.S, 'pandora', this.S.t); },
  // How the watch fights: Pandora's Actor among them unless his bargain already stands (he stands aside then).
  watchUnits(withPandora) {
    const mk = (id) => {
      const [mid, lvl, model] = TR.WATCH_UNITS[id];
      const u = unitFromMonster(mid, 'enemy', { lvl, model, uid: 'tw_' + id, name: TR.WATCH_NAMES[id] });
      u.resId = id; u.resEnt = this.v.find(id === 'pandora' ? 'pandora_t' : 'watch_' + id);
      return u;
    };
    return [...(withPandora ? ['pandora'] : []), ...this.watchHere()].map(mk);
  },
  // A guest speaking to one of the watch: they are on duty, and say little; attacking makes you the Tomb's enemy.
  watchTalk(id, e) {
    if (this.v.hostile) return this.watchMeets();
    const name = TR.WATCH_NAMES[id], others = this.watchHere().filter((x) => x !== id).map((x) => TR.WATCH_NAMES[x]);
    this.v.say(name, `${name} is standing the Treasury's watch today${others.length ? `, with ${list(others)}` : ''}, and Pandora's Actor in his Hall of Arms. ${name} watches you go by, and does not leave the post to talk.\n\n(Four of the Tomb's own always stand this watch. When one of them is dead or away on an order, another takes the place.)`, [
      { label: 'Attack the watch', fight: true, threat: this.g.threat?.(this.watchUnits(this.pandoraHere())), fn: () => this.watchAttack() },
      { label: 'Leave them to their watch', fn: () => null },
    ]);
    void e;
  },
  watchAttack() {
    const g = this.g, S = this.S;
    this.v.say('Attack', 'Attack the watch of the Treasury? You came in as the Tomb\'s guest: this makes you its enemy, here and outside, from now on.', [
      { label: 'Yes, attack', fight: true, fn: () => {
        const N = NZ.naz(S);
        N.stance = 'enemy'; N.heat = Math.max(N.heat || 0, 60); S.factions.nazarick = Math.min(S.factions.nazarick || 0, -60);
        this.v.hostile = true;
        g.journal('You attacked the watch of the Treasury of Nazarick, where you were the Tomb\'s guest. The Tomb counts you its enemy now.', true);
        this.watchMeets();
      } },
      { label: 'No', fn: () => null },
    ]);
  },
  // The Tomb's enemy in the Treasury: the watch comes for it, and Pandora's Actor says what is at stake.
  watchMeets(lead = '') {
    const g = this.g, S = this.S, lost = TR.treasuryLost(S), pact = TR.hasPact(S), pa = this.pandoraHere();
    const withPandora = pa && !pact, foes = this.watchUnits(withPandora), bargain = withPandora && !lost;
    const head = lead ? lead + '\n\n' : '';
    if (!foes.length) {
      if (pa && pact) return this.pactMenu(`${head}Nobody is on the watch but Pandora's Actor, and he only bows.`);
      return lead ? this.v.say('The Treasury', lead) : null;
    }
    const names = list(foes.filter((u) => u.resId !== 'pandora').map((u) => u.name));
    const text = lost
      ? `${head}The vault is bare stone from wall to wall: not a coin of it left. ${names} stand${foes.length > 1 ? '' : 's'} the watch over nothing, and come${foes.length > 1 ? '' : 's'} for you all the same${withPandora ? ', and Pandora\'s Actor with them, raised again by his master: but the Treasury he carried is gone for good' : ''}.`
      : pact
        ? `${head}${names} come${foes.length > 1 ? '' : 's'} across the vault for you. Pandora's Actor is at the doorway of his Hall of Arms, and does not move: he made his bargain with you, and keeps it. The rest of the watch made none.\n\n"I am so sorry," he calls, with a bow. "They are not mine to stop. Do come and see me after, if you are still standing!"`
        : `${head}The heaps of gold do not glitter. Every coin in the vault has gone flat and grey, like a picture of coins; the racks down the walls are bare outlines. And out of the black door at the end of the vault steps Pandora's Actor, his cap under his arm, with ${names} at his side.\n\n"The Tomb's enemy," he says, "in the Treasury. Then let me save you some trouble. Everything that was in this room is in me now: every coin, every piece, every last thing of the Supreme Beings' collection. Kill me, and it all dies with me, and nobody will have it, ever." He puts his cap back on. "Do try not to."`;
    const ring = NZ.ringBearer(S) ? [{ label: 'Use the ring and get out', fn: () => { this.v.outBy = 'ring'; g.journal('You came into the Treasury of Nazarick as the Tomb\'s enemy, and got out again on its own ring before its watch reached you.'); g.warp('ring', () => g.leaveTomb('back')); } }] : [];
    this.v.say('The watch of the Treasury', `${text}\n\n(${foes.map((u) => `${u.name}, level ${u.lvl}`).join('; ')}.${bargain ? ' Kill Pandora\'s Actor and the Treasury is lost for good. Kill everyone else and leave him standing, and he will bargain for his life.' : ''})`, [
      { label: 'Fight', fight: true, threat: g.threat?.(foes), fn: () => this.watchFight(foes, bargain) },
      ...ring,
    ]);
  },
  watchFight(foes, bargain) {
    const g = this.g, S = this.S, pu = bargain ? foes.find((u) => u.resId === 'pandora') : null;
    if (pu) pu.spare = 'ally';
    const spare = pu ? {
      uid: pu.uid, title: 'Pandora\'s Actor',
      text: 'The last of the watch goes down. Pandora\'s Actor is alone on his side of the field, and he lowers his hands.\n\n"Bravo. Bravo!" He means it, too. "And you kept me standing. Then you understood me: the Treasury lives as long as I do. So let us be sensible people. Spare me, and every day, once a day, I will bring you a piece of it, out of what I carry. Kill me, and nobody has any of it, ever." A bow, very low. "Your decision."',
      yes: 'Spare him: one piece of the Treasury a day', no: 'Refuse, and finish it', end: 'Pandora\'s Actor is spared.',
    } : null;
    g.startBattle({ enemies: foes, allies: [], title: 'The watch of the Treasury', canFlee: false, meta: { deep: true, nazarick: true, lethal: false, tomb: 'resident', spare }, onEnd: (res, battle) => {
      g.mode = 'scene';
      const units = battle?.units || foes, dead = units.filter((u) => u.side === 'enemy' && u.resId && !u.alive);
      const pDead = dead.some((u) => u.resId === 'pandora');
      for (const u of dead) this.v.killed(u);
      if (battle?.spared || spare?.spared) { TR.spare(S, S.t); return this.spared(dead); }
      if (res.state === 'victory') {
        if (pDead && bargain) return this.treasuryDies(dead);
        return this.v.say('Still standing', `${dead.length ? `${list(dead.map((u) => u.name))} ${dead.length > 1 ? 'are' : 'is'} dead.` : 'It is over.'} The Tomb's master can raise the dead, and will; and the watch will be four again.${TR.hasPact(S) ? '\n\n(Pandora\'s Actor is waiting by his Hall of Arms.)' : ''}`);
      }
      return this.v.taken();
    } });
  },
  spared(dead) {
    const g = this.g, S = this.S;
    g.journal('You beat the watch of the Treasury of Nazarick and spared Pandora\'s Actor. He will bring you a piece of the Treasury once a day.', true);
    g.chronicle?.(`${S.player.name} beats the watch of the Treasury of Nazarick, and spares Pandora's Actor for a piece of the Treasury a day.`, 'nazarick', { spoiler: true });
    this.pactMenu(`${dead.length ? `${list(dead.map((u) => u.name))} ${dead.length > 1 ? 'are' : 'is'} dead; the Tomb's master will raise them.\n\n` : ''}Pandora's Actor straightens his uniform, and his cap, and then, as if nothing at all had happened, takes a ledger out of the air and opens it. "A piece a day! Shall we begin with today's?"`);
  },
  // Killed with the Treasury in him: all of it is gone, and the vault goes bare round you.
  treasuryDies(dead) {
    const g = this.g, S = this.S;
    TR.lose(S, S.t);
    this.bareVault();
    g.sfx?.('error');
    g.journal('You killed Pandora\'s Actor in the Treasury of Nazarick with the Treasury inside him, and all of it died with him: its gold, and the Supreme Beings\' collection.', true);
    g.chronicle?.(`${S.player.name} kills Pandora's Actor, and the Treasury of the Great Tomb of Nazarick is lost with him.`, 'nazarick', { spoiler: true });
    this.v.say('The Treasury', `${list(dead.map((u) => u.name))} ${dead.length > 1 ? 'are' : 'is'} dead. As Pandora's Actor falls, the grey image of the vault goes out like a lamp: the heaps, the racks, the glitter, all of it, and you are standing in a bare stone room that echoes.\n\nThe Tomb's master can raise him again. Not what he carried. (The Treasury of Nazarick is gone for good: no gold, no loans, no gifts from it.)`);
  },
  // Pandora's Actor, keeping his bargain: one piece of the Treasury a day, drawn for you, or chosen if you can make
  // him let you (rpg/treasury.js PICK_WAYS).
  pactMenu(lead = '') {
    const S = this.S, c = S.player, A = CH.effAttrs(c), ready = TR.pactReady(S, S.t), pool = TR.treasurePool(S);
    const opts = [];
    if (ready) {
      opts.push({ label: pool.length ? 'Take the piece he draws for you today' : `Take today's chest of gold (${fmtCoins(TR.PACT_GOLD)})`, fn: () => this.pactGive(null) });
      if (pool.length) for (const w of TR.PICK_WAYS) {
        const have = Math.floor(A[w.attr] || 0), ok = have >= TR.PICK_AT;
        opts.push({ label: `${w.label}${ok ? '' : ` (needs ${TR.PICK_AT}; you have ${have})`}`, off: !ok, fn: () => ok && this.pactPick(w) });
      }
    }
    opts.push({ label: 'Leave him to his accounts', fn: () => null });
    const n = NZ.naz(S).pact?.n || 0;
    this.v.say('Pandora\'s Actor', `${lead ? lead + '\n\n' : ''}${ready ? '"Today\'s piece of the Treasury," he says, with a flourish of the ledger. "As agreed."' : '"You have had today\'s piece!" A finger, wagging. "Tomorrow. A bargain is a bargain."'}\n\n(Your bargain with him: one piece of the Treasury a day, drawn at random from what you do not have yet${pool.length ? `: ${pool.length} left` : ': none left, so a chest of its gold instead'}. With Strength, Dexterity or Charisma at ${TR.PICK_AT} or more you can make him let you choose it. ${n ? `He has given you ${n} so far.` : ''})`, opts);
  },
  pactPick(w) {
    const pool = TR.treasurePool(this.S);
    const how = { str: 'You put a hand on his shoulder, and squeeze, a little. He stops talking.', dex: 'Before he can close the ledger you have your hand in the image of the racks, on the piece you want.', cha: 'You talk; he listens; and then he laughs, delighted, and opens the ledger at the index.' }[w.attr];
    this.v.say('Pandora\'s Actor', `${how} "Very well," he says. "Which?"`, [
      ...pool.map((id) => ({ label: ITEMS[id].name, fn: () => this.pactGive(id) })),
      { label: 'Back', fn: () => this.pactMenu() },
    ]);
  },
  pactGive(id) {
    const g = this.g, S = this.S, r = TR.pactGive(S, S.t, id);
    if (r.gold) {
      S.coin += r.gold; g.sfx?.('coin');
      g.journal(`Pandora's Actor brought you a chest of the Treasury's gold (${fmtCoins(r.gold)}), as he does once a day.`);
      return this.v.say('Pandora\'s Actor', `He reaches into his own coat, which is not possible, and brings out a little chest that is far too heavy for its size. "Gold, today. There is nothing of the collection left that you have not had." (+${fmtCoins(r.gold)}.)`);
    }
    const it = ITEMS[r.id];
    CH.invAdd(S.inv, r.id, 1); g.gotCanon?.(r.id); g.sfx?.('levelup');
    g.journal(`Pandora's Actor brought you ${it.name} out of the Treasury of Nazarick, as he does once a day.`);
    this.v.say('Pandora\'s Actor', `He reaches into his own coat, which is not possible, and draws out ${it.name}, and turns it once in the lamplight as if to say goodbye to it. "${id ? 'Your choice.' : 'Today\'s piece.'} It belonged to the Supreme Beings' collection. Do use it well."\n\n(You received: ${it.name}.)`);
  },
  // The heaps and the racks, to the Tomb's enemy or once the Treasury is gone
  treasureNote(what) {
    if (TR.treasuryLost(this.S)) return this.v.say(what, what === 'The racks' ? 'Bare racks and empty stands down the walls, and the marks on the stone where things hung. Everything that was here died with Pandora\'s Actor.' : 'Bare stone. Not a coin of it is left.');
    if (this.v.hostile) return this.v.say(what, `Only the image of it: grey, flat, cold to the touch, like a painting of ${what === 'The racks' ? 'arms and armour' : 'gold'}. Pandora's Actor carries the Treasury in himself now.${TR.hasPact(this.S) ? ' A piece a day, from his own hand: that is the bargain.' : ''}`);
    return null;
  },
};
