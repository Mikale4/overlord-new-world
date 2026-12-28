// Before a level-90 guardian's fight (data/bosses.js): it talks, and most of them want to play something first. The
// game is played once a day; what comes of it (won, lost, cheated...) is kept for that day and handed to the fight as
// battle.bq.mods (rpg/bossrules.js). Fight and Leave are always there: no game has to be played. All this game's own.
import { BOSSES, bossOfGroup } from '../data/bosses.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';
import * as CH from '../rpg/character.js';
import { RNG, hashStr, clamp } from '../core/math.js';
import { dayOf, hourOf } from '../sim/time.js';
import { RELIC_SITES } from '../data/legends.js';
import { PLACES } from '../world/geo.js';

const attr = (c, k) => { try { return CH.effAttrs(c)[k] ?? 10; } catch { return 10; } };
const pct = (p) => `${Math.round(p * 100)}%`;
const HOURS = ['Dawn', 'Noon', 'Dusk', 'Night'];
const hourName = (t) => { const h = hourOf(t); return h >= 5 && h < 10 ? 0 : h >= 10 && h < 16 ? 1 : h >= 16 && h < 21 ? 2 : 3; };

// Open the guardian's talk for a pack that has one; false if it has none (fight it the ordinary way).
export function guardianTalk(g, pack, { unaware = false } = {}) {
  const mid = pack?.members && bossOfGroup(pack.members);
  if (!mid || g.mode !== 'explore' || g.ui.modalOpen()) return false;
  const D = BOSSES[mid], S = g.S, day = dayOf(S.t), name = pack.members.find(([m]) => m === mid)?.[2] || MONSTERS[mid].name;
  S.bossTalk ||= {};
  const today = () => (S.bossTalk[mid]?.day === day ? S.bossTalk[mid] : null);
  const rng = new RNG(hashStr(mid + ':' + day + ':' + (S.player?.id || '')));
  const fight = (extra = {}) => {
    const mods = { ...(today()?.mods || {}), ...extra };
    const surprise = !!mods.first || (unaware && extra.first !== false);
    setTimeout(() => g.engagePack(pack, { surprise, bossMods: mods }), 0);
    return null;
  };
  const done = (mods, text) => { S.bossTalk[mid] = { day, mods, note: text }; return node(text); };
  const party = () => g.partyChars().slice(0, 4);
  const lead = () => S.player;
  const node = (text) => ({
    who: name, sub: D.title, text,
    opts: [
      { label: 'Fight', fn: () => fight(), threat: pack.threat },
      { label: 'Leave', fn: () => null },
    ],
  });
  const ask = (i) => ({ label: D.ask[i][0], fn: () => ({ ...start(), text: D.ask[i][1] }) });
  const G = GAMES[D.game];
  const start = () => {
    const t = today();
    const opts = [];
    if (unaware) opts.push({ label: 'Strike before it notices you (your side takes the first round)', fn: () => fight({ first: true }) });
    D.ask.forEach((_, i) => opts.push(ask(i)));
    if (G && !t) opts.push({ label: G.label, fn: () => G.play({ g, S, D, mid, name, rng, done, party, lead, fight, node }) });
    if (G && t) opts.push({ label: `${G.label} (played today)`, off: true, fn: () => null });
    opts.push({ label: 'Fight', fn: () => fight(), threat: pack.threat });
    opts.push({ label: 'Leave', fn: () => null });
    return { who: name, sub: D.title, text: (unaware ? 'It has not noticed you yet.\n\n' : '') + D.greet + (t?.note ? `\n\n(Today: ${t.note})` : ''), opts };
  };
  g.ui.openDialogue(start());
  return true;
}

// A chain of picks: steps[i] = {text, opts: [[label, value]]}; then finish(values) returns the next node.
function steps(base, list, finish, got = []) {
  const i = got.length;
  if (i >= list.length) return finish(got);
  const s = list[i];
  return { ...base, text: s.text, opts: s.opts.map(([label, v]) => ({ label, fn: () => steps(base, list, finish, [...got, v]) })) };
}

const GAMES = {
  // the Thread-Cutter: pick a thread; it is luck, and the Cutter knows it
  spindle: {
    label: 'Pick a thread',
    play({ rng, done, name, D }) {
      const fates = rng.shuffle(['long', 'short', 'gold']);
      const res = (f) => f === 'long' ? done({ bossStatus: [['def_down', 3, 0.25]] }, `You drew a long thread. ${name} looks at it for a long time, unsettled. (It starts the fight with its defence down for 3 turns.)`)
        : f === 'short' ? done({ knotted: true }, `You drew a short one. ${name} ties it round your wrist without asking. (The fight starts with you already threaded.)`)
        : done({ partyStatus: [['bless', 3]] }, `A golden thread. ${name} goes quiet. "Those are rare. Keep it." (Your side starts the fight blessed for 3 turns.)`);
      return { who: name, sub: D.title, text: 'It holds out three threads, all grey in its fingers, all the same length as far as you can see. "One is yours. Pick."', opts: [['The left one', 0], ['The middle one', 1], ['The right one', 2]].map(([l, i]) => ({ label: l, fn: () => res(fates[i]) })) };
    },
  },
  // the Noon Sentinel: what hour is it? (the true hour of the game's own clock)
  hour: {
    label: 'Tell it the hour',
    play({ S, done, name, D }) {
      const now = hourName(S.t);
      return { who: name, sub: D.title, text: '"The hour, traveller."', opts: HOURS.map((h, i) => ({ label: `"${h}."`, fn: () => i === now
        ? done({ startHour: 2 }, `"${h.toUpperCase()}. CORRECT." It is so pleased it forgets its place in the day. (It starts the fight at dusk: night, and its doze, come on its second turn.)`)
        : done({ startHour: 1 }, `"WRONG. IT IS ${HOURS[now].toUpperCase()}." It is offended to the core. (It starts the fight at noon, flaring.)`) })) };
    },
  },
  // the Sky-Cleaver: return its salute, or take the opening
  salute: {
    label: 'Answer its salute',
    play({ done, name, D }) {
      return { who: name, sub: D.title, text: 'Its sword is still raised in front of its empty helm.', opts: [
        { label: 'Raise your weapon the same way', fn: () => done({ partyStatus: [['acc_up', 3, 15]] }, 'You hold the salute together a long moment. Then it shows you, slowly, both its guards. (Your side starts the fight with +15 accuracy for 3 turns.)') },
        { label: 'Bow', fn: () => done({}, 'It bows back, exactly as deep.') },
        { label: 'Strike while its sword is up', fn: () => done({ first: true, bossStatus: [['atk_up', 99, 0.2]] }, 'You strike first. The empty plate does not forgive it. (You take the first round; it hits 20% harder all fight.)') },
      ] };
    },
  },
  // the Sundered King: promise to break the crown first
  promise: {
    label: 'Promise him',
    play({ done, name, D }) {
      return { who: name, sub: D.title, text: '"Break the crown first. Before you break me. Promise."', opts: [
        { label: '"I promise."', fn: () => done({ promised: true }, '"Thank you." The crown laughs like a furnace door. (Break the Cinder Crown before the king falls and keep your word: he leaves you something.)') },
        { label: 'Say nothing', fn: () => done({}, 'He bows his head. The crown burns brighter.') },
      ] };
    },
  },
  // the Moon-Hunter: hide your scent
  scent: {
    label: 'Hide your scent',
    play({ done, name, D, lead }) {
      const p = clamp(0.2 + (attr(lead(), 'dex') - 10) * 0.025 + (lead().skills?.stealth || 0) / 150, 0.05, 0.9);
      return { who: name, sub: D.title, text: `It closes its eyes. "Hide. Hide, and hunter counts."`, opts: [
        { label: `Roll in the frost and slip round it (Dex, Stealth: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ first: true }, 'It sniffs, and sniffs, and cannot find you until you are behind it. (Your side takes the first round.)')
          : done({ smelled: true }, '"SMELL you." It is gone into the grass before you are on your feet. (It starts the fight hidden.)') },
        { label: 'Stand still and let it look at you', fn: () => done({}, 'It walks round you twice. "Brave. Still slow."') },
      ] };
    },
  },
  // the Horned Exarch: arm against arm, with whoever you send
  horns: {
    label: 'Arm-wrestle him',
    play({ done, name, D, party }) {
      return { who: name, sub: D.title, text: 'He slams an elbow down on a shield. "Who?"', opts: party().map((c) => {
        const p = clamp(0.12 + (attr(c, 'str') - 20) * 0.03, 0.03, 0.9);
        return { label: `${c.name} (Str ${attr(c, 'str')}: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ alone: true, noGuards: true }, `${c.name} forces the Exarch's arm down. The warband roars, half of them laughing at him. "HA! Fair is fair. Only me, then." (He fights alone: no guards, and his horn calls no one.)`)
          : done({ lostHorns: true }, `${c.name}'s arm goes down with a bang. "HA! All of us, then!" (Two more of his warriors are already on the field when the fight starts.)`) };
      }) };
    },
  },
  // the Red Harvester: pay the tithe
  tithe: {
    label: 'Pay the tithe',
    play({ g, S, done, name, D }) {
      return { who: name, sub: D.title, text: '"Coin, or the old way?"', opts: [
        { label: `Pay 20,000 coin${S.coin < 20000 ? ' (you have too little)' : ''}`, off: S.coin < 20000, fn: () => { S.coin -= 20000; return done({ fed: true }, '"Lovely. Lovely!" It eats the coins, all of them, one by one. (It starts the fight full and slow, and reaps more gently.)'); } },
        { label: 'Pay the old way (everyone with you loses a quarter of their health)', fn: () => done({ fed: true, partyHp: 0.75 }, 'It takes its tithe from each of you, a little at a time, humming. (Your side starts a quarter down; it starts full and slow.)') },
        { label: 'Refuse', fn: () => done({}, '"Oh dear. The old way after all, then."') },
      ] };
    },
  },
  // the Bell-Warden: ring the bells back in its order (from memory: the order is shown once)
  bells: {
    label: 'Ring the bells back',
    play({ rng, done, name, D }) {
      const B = ['Deep', 'Middle', 'High'], seq = [0, 1, 2, 3].map(() => rng.int(0, 2));
      const base = { who: name, sub: D.title };
      const listen = { ...base, text: `It rings them, slowly:\n\n${seq.map((i) => B[i].toUpperCase()).join('  ·  ')}\n\n"RING THEM BACK."`, opts: [{ label: 'Step up to the bells', fn: () => steps(base, seq.map((_, i) => ({ text: `"THE ${['FIRST', 'SECOND', 'THIRD', 'FOURTH'][i]}."`, opts: B.map((b, j) => [`The ${b} bell`, j]) })), (got) => got.every((v, i) => v === seq[i])
        ? done({ bellWin: true }, '"DONG. THE ORDER IS KEPT." It bows, as it promised. (It starts the fight with its defence down for 3 turns.)')
        : done({ partyStatus: [['silence', 1]] }, `"WRONG. DONG. DONG. DONG." The bells ring in your skull. (Your side starts the fight silenced for a turn.)`)) }] };
      return listen;
    },
  },
  // the Root-Giant: wake it gently, or not
  wake: {
    label: 'Wake it',
    play({ done, name, D }) {
      return { who: name, sub: D.title, text: 'It sleeps on.', opts: [
        { label: 'Hum to it until it wakes', fn: () => done({ gentle: true }, 'It wakes by degrees, and smiles at you with a mouth full of moss. (It keeps its earthquakes for 3 turns.)') },
        { label: 'Lay a hand on its bark', fn: () => done({ gentle: true }, 'It wakes slowly under your hand, like a tree in spring. (It keeps its earthquakes for 3 turns.)') },
        { label: 'Kick it', fn: () => done({ first: true, bossStatus: [['atk_up', 3, 0.25]] }, 'It wakes ROARING. (You take the first round, but it hits a quarter harder for 3 turns.)') },
      ] };
    },
  },
  // the Horizon Watch: the war is over; or guess the watchword
  password: {
    label: 'Give the watchword',
    play({ rng, done, name, D, lead }) {
      const words = rng.shuffle(['Homeward', 'Ember', 'Stand fast']), right = words[0];
      const p = clamp(0.2 + (attr(lead(), 'cha') - 10) * 0.03 + (lead().skills?.persuasion || 0) / 150, 0.05, 0.9);
      return { who: name, sub: D.title, text: '"The watchword, friend!"', opts: [
        ...rng.shuffle([...words]).map((w) => ({ label: `"${w}."`, fn: () => w === right
          ? done({ noArmy: true }, `"${w}! YES!" It weeps, if bones can. It will not light the beacons. (No beacons, and no knights coming.)`)
          : done({ alarm: true }, `"...That is not it." It backs away from you. "That is what THEY would say." It runs to light the beacons. (The beacons are lit before the fight begins.)`) })),
        { label: `"The war is over. Stand down." (Cha, Persuasion: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ noArmy: true }, 'It looks at the horizon a long time. "...Over." It does not light the beacons. (No beacons, and no knights coming.)')
          : done({ alarm: true }, '"THAT IS WHAT THEY SAID LAST TIME." It runs to the beacons. (The beacons are lit before the fight begins.)') },
      ] };
    },
  },
  // the Hundred Winds: hit the knot on the post
  archery: {
    label: 'Shoot at the knot',
    play({ done, name, D, lead }) {
      let ranged = false; try { ranged = !!CH.derived(lead()).ranged; } catch { /* (no weapon to judge by) */ }
      const p = clamp(0.2 + (attr(lead(), 'dex') - 10) * 0.025 + (ranged ? 0.25 : 0), 0.05, 0.9);
      return { who: name, sub: D.title, text: 'A knot of old rope on a post, forty paces off, in a crosswind.', opts: [
        { label: `Shoot (Dex${ranged ? ', your ranged weapon' : ''}: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ windBack: true }, '"Ha! Dead in the knot!" They bow. "The wind is yours, for a while." (The wind is at your backs for its first 3 turns.)')
          : done({}, 'The wind takes it a hand\'s breadth wide. "Close! Still mine."') },
      ] };
    },
  },
  // the Last Star-Watcher: sit and watch the stars with it (an hour goes by)
  stars: {
    label: 'Sit with it',
    play({ g, done, name, D }) {
      return { who: name, sub: D.title, text: '"Just a little while."', opts: [
        { label: 'Lie down beside it and watch (an hour passes)', fn: () => { g.advanceTime(3600); return done({ stargazed: true }, 'It names the stars for you, all of them. It is happy. (It will not slip away across the field after each shot.)'); } },
        { label: 'Not tonight', fn: () => done({}, '"No. Nobody ever does."') },
      ] };
    },
  },
  // the Last Scribe: three riddles; each right answer unwrites a ward
  riddles: {
    label: 'Answer its riddles',
    play({ rng, done, name, D }) {
      const qs = rng.shuffle([...RIDDLES]).slice(0, 3), base = { who: name, sub: D.title };
      return steps(base, qs.map((q) => ({ text: `"${q[0]}"`, opts: rng.shuffle(q[1].map((a, i) => [a, i === 0])) })), (got) => {
        const n = got.filter(Boolean).length;
        return done({ riddles: n }, n === 3 ? '"All three. How rare." Its last ward unwrites itself. (No wards left.)' : `"${n} of 3." It sniffs. (${3 - n} ward${3 - n === 1 ? '' : 's'} left: each turns a part of every blow.)`);
      });
    },
  },
  // the Hundred-Handed: sit still with it
  stillness: {
    label: 'Sit still with it',
    play({ done, name, D, lead }) {
      const p = clamp(0.25 + (attr(lead(), 'wis') - 10) * 0.03, 0.05, 0.9);
      return { who: name, sub: D.title, text: '"Be still."', opts: [
        { label: `Sit, and be still (Wis: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ still: true }, 'You are so still that it loses you, and smiles. (Your side starts the fight hidden from it.)')
          : done({ leaderStatus: [['mark', 2]] }, '"Your heart is very loud." (You start the fight marked for 2 turns.)') },
      ] };
    },
  },
  // the Heaven-Shaker: take one punch
  punch: {
    label: 'Take its punch',
    play({ done, name, D }) {
      return { who: name, sub: D.title, text: '"One punch! To show you are serious!"', opts: [
        { label: 'Take the punch (you start the fight with 40% less health)', fn: () => done({ leaderHp: 0.6, dropAbilities: ['peak_thunder'] }, 'It is like being hit by a cliff. "HO HO! Serious! No thunder, as promised!" (It will not call the Thunder of the Peaks.)') },
        { label: 'No thanks', fn: () => done({}, '"Ho! Then the thunder comes!"') },
      ] };
    },
  },
  // the Unreturning: choose who duels
  duel: {
    label: 'Choose your duelist',
    play({ done, name, D, party }) {
      return { who: name, sub: D.title, text: '"Choose."', opts: party().map((c) => ({ label: c.name, fn: () => done({ duelist: c.isPlayer ? 'player' : c.id }, `${c.name} steps forward. The rest of you step back. (Only ${c.name} may strike it. Keep the duel and it leaves the duelist a reward.)`) })) };
    },
  },
  // the Last Magistrate: how do you plead?
  trial: {
    label: 'Plead',
    play({ g, S, done, name, D }) {
      return { who: name, sub: D.title, text: '"How do you plead?"', opts: [
        { label: '"Guilty."', fn: () => done({ guilty: true, leaderStatus: [['mark', 3]] }, '"The court thanks the accused for their honesty." Bang. "Sentence: to be struck harder." (You start marked for 3 turns, but the court never sits in session against you.)') },
        { label: '"Not guilty."', fn: () => (S.player.karma || 0) >= 0
          ? done({ acquitted: true }, '"The record... agrees." It looks put out. "ACQUITTED." (It hands down no guilty verdicts.)')
          : done({ leaderStatus: [['mark', 3], ['taunt', 1]] }, '"The record does NOT agree. Guilty!" (You start marked for 3 turns.)') },
        { label: `Bribe the court (10,000 coin)${S.coin < 10000 ? ' (you have too little)' : ''}`, off: S.coin < 10000, fn: () => { S.coin -= 10000; return Math.random() < 0.5 ? done({ bossStatus: [['atk_down', 3, 0.25]] }, 'The coin vanishes into its robes. It coughs. "The court is... lenient." (It hits a quarter softer for 3 turns.)') : done({ contempt: true }, '"BRIBERY! CONTEMPT!" It keeps the coin. (Court is in session from the first turn.)'); } },
        { label: 'Insult the court', fn: () => done({ first: true, contempt: true }, '"CONTEMPT!" You were already moving. (You take the first round; court is in session from its first turn.)') },
      ] };
    },
  },
  // Snickerglass: the cup game. Follow the star; or catch it cheating
  shell: {
    label: 'Play the cup game',
    play({ rng, done, name, D }) {
      const cups = ['left', 'middle', 'right'];
      let at = rng.int(0, 2); const start = at, moves = [];
      for (let i = 0; i < 5; i++) {
        const [a, b] = rng.shuffle([0, 1, 2]).slice(0, 2);
        moves.push(`swaps the ${cups[a]} and ${cups[b]} cups`);
        if (at === a) at = b; else if (at === b) at = a;
      }
      const cheat = rng.chance(0.3);
      const text = `It puts the star under the ${cups[start]} cup. Then, very fast, it ${moves.join(', then ')}.${cheat ? ' Something glints up its sleeve, just for an instant.' : ''}\n\n"Where's the star?"`;
      const pickCup = (i) => !cheat && i === at
        ? done({ shell: 'won' }, '"NO! How?!" It sulks magnificently. (It starts the fight pouting: attack down for 3 turns.)')
        : done({ shell: 'lost' }, `"Wrong!" It lifts the cup: nothing.${cheat ? ' The star is up its sleeve, where it always was.' : ''} While you look, its hand is in your pack. (It starts the fight with one of your battle items.)`);
      return { who: name, sub: D.title, text, opts: [
        ...cups.map((c, i) => ({ label: `The ${c} cup`, fn: () => pickCup(i) })),
        { label: '"It\'s up your sleeve."', fn: () => cheat
          ? done({ shell: 'caught' }, 'Every one of its eyes goes wide. It shakes the star out of its sleeve, horribly embarrassed. (It starts the fight stunned, with its defence down for 3 turns.)')
          : done({ shell: 'lost' }, '"RUDE." It shows you the star, under a cup, exactly where it was. And takes something of yours for the insult.') },
      ] };
    },
  },
  // the Moonless: mirror her dance (left for right, back for toward, a spin for a spin)
  dance: {
    label: 'Dance with her',
    play({ rng, done, name, D }) {
      const MV = { left: 'right', right: 'left', 'toward you': 'back', away: 'toward her', spin: 'spin' };
      const ANS = ['left', 'right', 'back', 'toward her', 'spin'];
      const seq = [0, 1, 2, 3].map(() => rng.pick(Object.keys(MV))), base = { who: name, sub: D.title };
      return steps(base, seq.map((m, i) => {
        const wrong = rng.shuffle(ANS.filter((a) => a !== MV[m])).slice(0, 2);
        return { text: `${i ? '' : '"Mirror me, darling." '}She steps ${m === 'spin' ? 'into a spin' : m}.`, opts: rng.shuffle([MV[m], ...wrong]).map((a) => [a === 'spin' ? 'Spin' : `Step ${a}`, a === MV[m]]) };
      }), (got) => {
        const miss = got.filter((x) => !x).length;
        return miss === 0 ? done({ danced: true }, '"Oh, darling. Oh, you can DANCE." (It will take four of her kisses, not three, to charm any of you.)')
          : miss >= 2 ? done({ stumbled: true }, 'You tread on her foot. Twice. Her smile goes very cold. (You start the fight charmed for a turn.)')
          : done({}, '"Not bad. Not good."');
      });
    },
  },
  // the Beastwarden: the wounded wolf
  wolf: {
    label: 'See to the wolf',
    play({ S, done, name, D, lead }) {
      const pot = S.inv.find((s) => s.n > 0 && ITEMS[s.id]?.use?.heal && ITEMS[s.id]?.use?.battle);
      const p = clamp(0.25 + (attr(lead(), 'wis') - 10) * 0.03 + (lead().skills?.herbalism || 0) / 150, 0.05, 0.9);
      return { who: name, sub: D.title, text: 'The wolf watches you come closer. It is too hurt to move away.', opts: [
        { label: `Draw the arrow and bind the wound (Wis, Herbalism: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ tended: true }, 'The wolf licks your hand. The Beastwarden says nothing for a long time. (The wolf will fight beside you.)')
          : done({ leaderHp: 0.9 }, 'The arrow breaks off in the wound and the wolf bites you. "Hunters\' hands," says the Beastwarden.') },
        { label: pot ? `Give it your ${ITEMS[pot.id].name}` : 'Give it a healing potion (you have none)', off: !pot, fn: () => { CH.invRemove(S.inv, pot.id, 1); return done({ tended: true }, 'The wolf drinks, and stands. It walks to you, not to him. (The wolf will fight beside you.)'); } },
        { label: 'End its suffering', fn: () => done({ killedWolf: true }, 'The Beastwarden howls. Every beast in the forest answers. (Its beasts hit a quarter harder.)') },
        { label: 'Leave it', fn: () => done({}, '"As I thought."') },
      ] };
    },
  },
  // the Last Cantor: sing a line
  sing: {
    label: 'Sing for it',
    play({ done, name, D, lead }) {
      const c = lead(), bard = CH.bardLevels(c) > 0;
      const p = clamp(0.2 + (attr(c, 'cha') - 10) * 0.03 + (bard ? 0.3 : 0), 0.05, 0.92);
      return { who: name, sub: D.title, text: '"One line. From the chest."', opts: [
        { label: `Sing (Cha${bard ? ', a Bard' : ''}: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ sung: true }, 'The choir turns to listen to you. The Cantor wipes its eyes. (Its crescendo starts two steps further from the Grand Chorus.)')
          : done({ flat: true }, '"FLAT." The choir winces as one. (Its crescendo starts two steps closer to the Grand Chorus.)') },
      ] };
    },
  },
  // the Marionette Abbess: guess the end of her puppet show (she likes one kind of ending)
  puppets: {
    label: 'Watch her puppet show',
    play({ rng, done, name, D }) {
      const [story, ends] = rng.pick(SHOWS);
      return { who: name, sub: D.title, text: `${story}\n\n"How does it end?"`, opts: rng.shuffle(ends.map((e, i) => [e, i === 0])).map(([e, ok]) => ({ label: e, fn: () => ok
        ? done({ goodEnding: true }, '"YES! That\'s how it ends!" She claps, wood on wood. (She keeps her strings to herself for her first 3 turns.)')
        : done({ leaderStatus: [['charm', 1]] }, '"No-o-o. That\'s a boring ending." A string is already on your wrist. (You start the fight charmed for a turn.)') })) };
    },
  },
  // the Coil Without End: which came first?
  circle: {
    label: 'Answer its question',
    play({ done, name, D }) {
      const no = (w) => done({}, `"The ${w}?" It closes its eye. "Everyone says that."`);
      return { who: name, sub: D.title, text: '"Which came first: the head, or the tail?"', opts: [
        { label: '"The head."', fn: () => no('head') },
        { label: '"The tail."', fn: () => no('tail') },
        { label: '"Neither. A circle has no first."', fn: () => done({ answered: true }, 'The eye opens wide. It lets go of its tail, just a little. (Its tail starts the fight at half strength.)') },
      ] };
    },
  },
  // the Heartwood Warden: plant a seed and promise to tend it
  seed: {
    label: 'Plant a seed',
    play({ done, name, D }) {
      return { who: name, sub: D.title, text: 'It holds out a seed.', opts: [
        { label: 'Plant it, and promise to tend it', fn: () => done({ planted: true }, 'It watches you press the seed into the earth. "Good." (Your side starts the fight regenerating for 3 turns.)') },
        { label: 'Refuse', fn: () => done({}, '"Then nothing grows."') },
      ] };
    },
  },
  // the Echo-Sage: tell it one true thing about yourself
  echo: {
    label: 'Tell it something true',
    play({ S, rng, done, name, D }) {
      const c = S.player, L = CH.totalLevel(c), race = c.race.replace(/_/g, ' ');
      const lies = [`"I am level ${L + rng.pick([-3, -2, 2, 3])}."`, `"I have never once run from a fight."`, `"I have never told a lie."`];
      const truths = [`"I am level ${L}."`, `"I was born a ${race}."`];
      return { who: name, sub: D.title, text: '"Something true."', opts: rng.shuffle([...truths.map((t) => [t, true]), ...rng.shuffle(lies).slice(0, 2).map((t) => [t, false])]).map(([t, ok]) => ({ label: t, fn: () => ok
        ? done({ truth: true }, '"True." It nods your nod. (Your reflections will be weaker: 60% of you, not 70%.)')
        : done({ lied: true }, '"A lie." It smiles your smile, and it is not kind. (Your reflections will be stronger: 85% of you.)') })) };
    },
  },
};

// The Last Scribe's riddles: [question, [right answer, wrong, wrong]]
const RIDDLES = [
  ['The more of them you make, the more you leave behind you.', ['Footsteps', 'Years', 'Debts']],
  ['Written once, over someone, by somebody else; read by everyone but the one it is about.', ['An epitaph', 'A letter', 'A name']],
  ['You keep it only by giving it away.', ['Your word', 'Gold', 'A secret']],
  ['It grows shorter the longer it stands, and dies of its own light.', ['A candle', 'A shadow', 'A tower']],
  ['A spine and no bones, leaves and no branches; it tells everything and has no mouth.', ['A book', 'A tree', 'A scribe']],
  ['You can hold it in your left hand, but never in your right.', ['Your right elbow', 'A sword', 'A promise']],
];
// The Abbess's puppet shows: [story, [the ending she likes (the puppet cuts its own strings), others...]]
const SHOWS = [
  ['A wooden knight is sent to fight a wooden dragon. He wins, and the hand above him makes him bow, and bow, and bow.', ['He cuts his strings and walks off the stage', 'He bows forever', 'The dragon gets up and eats him']],
  ['A puppet girl is made to dance at a ball, night after night, for a prince with no face.', ['She cuts her strings and dances on her own', 'She marries the prince', 'The ball burns down']],
  ['A puppet abbess is left to guard a box, and nobody ever comes back for her.', ['She cuts her strings and opens the box herself', 'She waits forever', 'The box was empty all along']],
];
// ---------------------------------------------------------------- the keepers of the overhaul's eight new World weapons
// (data/newlegends.js: not in the world while it is off)
Object.assign(GAMES, {
  // the Dawn Regent: do as he says, but only when he says that it is he who says it
  regent_says: {
    label: 'Ask leave to stand',
    play({ rng, done, name, D }) {
      const ORDERS = ['Bow', 'Hold your breath', 'Stand on one foot', 'Look at the floor', 'Put your hands behind your back', 'Turn round'];
      const list = rng.shuffle([...ORDERS]).slice(0, 4), says = list.map(() => rng.chance(0.55));
      if (says.every((x) => x)) says[rng.int(1, 3)] = false;
      const base = { who: name, sub: D.title };
      return steps(base, list.map((o, i) => ({ text: `${i === 0 ? '"A test of obedience," he says, and uncaps his pen. "You will do what the Regent says. You will do NOTHING else."\n\n' : ''}${says[i] ? `"The Regent says: ${o.toLowerCase()}!"` : `"${o}!"`}`, opts: [['Do it', 1], ['Stand still', 0]] })),
        (got) => got.every((v, i) => !!v === says[i])
          ? done({ obeyed: true }, 'He looks at his sheet of ticks for a long time. "Exemplary," he says, and sniffs, and has to put the pen down. (His first two turns pass without a decree.)')
          : done({ crossed: true }, `"The Regent did not say so!" or "The Regent DID say so!" It is hard to tell which, he is shouting so loudly. (Breaking a decree costs you more in this fight.)`));
    },
  },
  // the Courteous Blade: where is it going? The eyes tell you (his own hint: "watch the eyes, never the shoulder")
  feint: {
    label: 'Take a lesson',
    play({ rng, done, name, D }) {
      const L = ['high', 'at the middle', 'low'], eyes = rng.int(0, 2), other = rng.shuffle([0, 1, 2].filter((i) => i !== eyes));
      return { who: name, sub: D.title, text: `"One pass, buttoned point. Tell me where it is going." His shoulder comes round ${L[other[0]]}. His wrist turns ${L[other[1]]}. His eyes flick, for an instant, ${eyes === 1 ? 'to your middle' : eyes === 0 ? 'to your collar' : 'to your knee'}.`, opts: ['High', 'The middle', 'Low'].map((l, i) => ({ label: l, fn: () => i === eyes
        ? done({ read: true }, 'You have moved before he has. The point goes past you, and he looks along it at nothing with real delight. "Somebody TAUGHT you." (You have read him: he does not step back to his measure on his first three turns.)')
        : done({ leaderHp: 0.9 }, '"Ah," he says, with the button resting on you, "you watched the arm. Everyone does." He taps it, once, to help you remember. (You start the fight at 90% of your health.)') })) };
    },
  },
  // the Leaf-Gatherer: catch a leaf as it falls
  catch_leaf: {
    label: 'Catch a leaf',
    play({ done, name, D, lead }) {
      const p = clamp(0.25 + (attr(lead(), 'dex') - 10) * 0.012, 0.1, 0.85);
      return { who: name, sub: D.title, text: 'It shakes one branch, very gently, and a single red leaf comes loose and starts to come down, this way and that. "Catch it," it says, "and it is not on the ground, and I do not have to sweep it."', opts: [
        { label: 'Hold out your hand and wait', fn: () => done({ palm: true }, 'It takes a very long time, and nobody says anything. Then it is in your palm. "Thank you," the tree says. "Nobody waits." (Its first gathering comes much later in the fight.)') },
        { label: `Snatch it out of the air (Dex: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ partyStatus: [['eva_up', 3, 15]] }, 'You have it before it has made up its mind. "Quick," says the tree, and sounds a little hurt. (Your side starts the fight 15 harder to hit for 3 turns.)')
          : done({ snatched: true }, 'It goes to pieces in your fist, and the wind brings down a great many more. "Oh dear," says the tree. (You each start the fight with two leaves on you.)') },
        { label: 'Let it fall', fn: () => done({}, 'It lands. The tree looks at it, and at you, and reaches for the rake.') },
      ] };
    },
  },
  // the Long Runner: race her to the next stone, with whoever you send
  footrace: {
    label: 'Race her',
    play({ done, name, D, party }) {
      return { who: name, sub: D.title, text: '"Race? Race! Yes! To that stone and back! Who? Quick! I\'ve started!"', opts: party().map((c) => {
        const p = clamp(0.1 + (attr(c, 'dex') - 15) * 0.014, 0.04, 0.85);
        return { label: `${c.name} (Dex ${attr(c, 'dex')}: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ winded: true }, `${c.name} is there first, by a hand. She goes round the two of you in circles, holding her side and laughing. "Nobody! Nobody ever! Ow!" (Still winded, she falls over on her first turn.)`)
          : done({ outrun: true }, `${c.name} is halfway there when she comes past the other way. "Good try! Good try!" (She starts the fight already at a run.)`) };
      }) };
    },
  },
  // the White-Heat Smith: show him your weapon
  appraise: {
    label: 'Show him your weapon',
    play({ done, name, D, lead }) {
      const it = ITEMS[lead()?.equip?.main], say = (text, mods) => done(mods, text);
      const base = { who: name, sub: D.title, text: `He holds out a hand as big as a shovel, without looking. "Well? Give."` };
      const look = () => !it ? say('"Nothing? Came to a forge with nothing?" He looks at your hands instead, front and back. "Hm. Used, though. They\'ve been used." (Nothing comes of it.)', {})
        : it.rarity === 'world' || it.rarity === 'legend' ? say(`He stops. He takes the ${it.name} in both hands, and turns it to the fire, and does not say anything for some time. "Whoever did this," he says, "finished." He gives it back carefully. (His mind is not on his work: his hammer takes a turn longer to heat.)`, { respect: true })
        : (it.lvl || 1) >= 30 || /\+/.test(lead().equip.main) ? say(`He runs a thumb along the ${it.name}. "Decent. Bit proud here. Somebody was in a hurry." It is the kindest thing he has said in a century. (Your side starts the fight with +10 accuracy for 3 turns.)`, { partyStatus: [['acc_up', 3, 10]] })
        : say(`He looks at the ${it.name}. He looks at you. He puts it down on the anvil, at arm's length, and goes to wash his hands. "I'll show you what a hammer's for," he says. (His hammer starts the fight half hot.)`, { scorned: true });
      return { ...base, opts: [{ label: it ? `Hand over the ${it.name}` : 'Show him your empty hands', fn: look }, { label: 'Keep it to yourself', fn: () => say('"Ashamed of it," he says to the anvil. (Nothing comes of it.)', {}) }] };
    },
  },
  // the Clockless One: say it back the way it hears things, last word first
  backwards: {
    label: 'Try to talk its way round',
    play({ rng, done, name, D }) {
      const W = ['rain', 'bread', 'lantern', 'river', 'goat', 'ladder'], seq = rng.shuffle([...W]).slice(0, 4);
      const base = { who: name, sub: D.title };
      return { ...base, text: `"You said four words to me just now," it tells you, "and they were very kind. Say them again as I heard them. I had the last one first." It counts them off on its fingers, in the order that you will have said them:\n\n${seq.join('  ·  ')}`, opts: [{ label: 'Start with the last', fn: () => steps(base, seq.map((_, i) => ({ text: `"${['The first that I heard', 'And before that', 'And before that', 'And to begin with'][i]}?"`, opts: seq.slice().sort().map((w) => [w[0].toUpperCase() + w.slice(1), w]) })),
        (got) => got.every((w, i) => w === seq[3 - i])
          ? done({ bossStatus: [['stun', 1]] }, '"Thank you," it says, and then, "Oh, is that where that was," and stands looking at nothing. (It loses its first turn.)')
          : done({ partyHp: 0.92 }, '"No," it says sadly, "that is what somebody else said." You find that you are all a little more tired than you were. (Your side starts the fight at 92% of its health.)')) }] };
    },
  },
  // the Lost Cartographer: which way is E-Rantel? The true answer, from where he is standing
  bearings: {
    label: 'Tell him where he is',
    play({ done, name, D }) {
      const s = RELIC_SITES.find((q) => q.kind === 'grimoire') || { x: 0, z: 0 }, R = PLACES.erantel;
      const right = (R.z < s.z ? 'North' : 'South') + '-' + (R.x > s.x ? 'east' : 'west');
      return { who: name, sub: D.title, text: '"All right. ALL right. If you\'re so clever. Which way\'s E-Rantel?" He licks his pencil and holds it over the map. "Careful, now. I\'m writing this down in ink."', opts: ['North-east', 'North-west', 'South-east', 'South-west'].map((d) => ({ label: `"${d}."`, fn: () => d === right
        ? done({ oriented: true }, `"${d}," he repeats. He turns the map a quarter round. He turns it again. His whole face changes. "OH," he says. "Then that's the... and I'm..." (He spends his first two turns finding the right page.)`)
        : done({ disputed: true }, `He looks where you are pointing. He looks at you. "That," he says, with dignity, "is a hedge." (The fight starts with a crease already drawn.)`) })) };
    },
  },
  // the Player of Every Part: read for a part
  audition: {
    label: 'Read for a part',
    play({ done, name, D, party }) {
      const PARTS = [['the Hero', 'str', 'Feet planted, a hand on the heart, a great shout at the horizon.'], ['the Fool', 'dex', 'A fall off something, on purpose, and then the same fall again.'], ['the Lover', 'cha', 'A stranger\'s hand taken, and looked at, and let go.'], ['the Ghost', 'wis', 'Very still, at the edge of the light, waiting to be noticed.']];
      const who = party();
      return { who: name, sub: D.title, text: '"The company is short tonight," he confides. "It has been short for sixty years. Who will read? Nothing difficult! Merely everything you have ever felt."', opts: PARTS.map(([part, k, does]) => {
        const c = who.slice().sort((a, b) => attr(b, k) - attr(a, k))[0], p = clamp(0.15 + (attr(c, k) - 12) * 0.018, 0.08, 0.92);
        return { label: `${c.name} reads ${part} (${k[0].toUpperCase() + k.slice(1)} ${attr(c, k)}: ${pct(p)})`, fn: () => Math.random() < p
          ? done({ hit: true }, `${does} There is a silence, and then the whole empty field is on its feet. "Hm," says the Player. "Yes. Well. Beginners\' luck." (You start the fight with three cheers.)`)
          : done({ bossStatus: [['atk_up', 3, 0.15]] }, `${does} Somebody in the empty field coughs. "Never mind," says the Player, beaming. "They will remember ME." (He hits 15% harder for 3 turns.)`) };
      }) };
    },
  },
});
// ------------------------------------------------------------------ the keepers of the guns' World weapons (data/gunlegends.js)
Object.assign(GAMES, {
  // the Man Who Broke Even: three spins tell you whether the coin has a tail to it (his own hint: ask to see BOTH sides)
  the_toss: {
    label: 'Toss for it',
    play({ rng, done, name, D }) {
      const crooked = rng.chance(0.6), spins = crooked ? ['heads', 'heads', 'heads'] : rng.shuffle(['heads', 'tails', rng.pick(['heads', 'tails'])]);
      const base = { who: name, sub: D.title };
      return { ...base, text: `He spins the coin on the table that is not there, to warm it. It comes down ${spins[0]}. He spins it again: ${spins[1]}. And once more, for company: ${spins[2]}.\n\n"Now then," says the ghost. "I am heads, I think, as I generally am. Which makes you tails. Shall I toss?"`, opts: [
        { label: '"Toss it."', fn: () => (crooked || rng.chance(0.5))
          ? done({ fleeced: true }, '"Heads," he says, and sighs, as if it gave him no pleasure whatever. (He starts the fight on heads, and stays on it for his first two turns.)')
          : done({ called: true }, 'Tails. He looks at it for quite some time. "Well," he says. "Do you know, I had forgotten what that felt like." (He starts the fight on tails, and stays on it for his first two turns.)') },
        { label: '"May I see the other side of it?"', fn: () => crooked
          ? done({ called: true }, 'There is a long and rather elegant silence. He turns the coin over. There is a head on that side as well. "A hundred and ninety years," he says, "and you are the first to ask." He drops it into his pocket, and has to borrow one of yours. (He starts the fight on tails, and stays on it for his first two turns.)')
          : done({ bossStatus: [['atk_up', 2, 0.15]] }, 'He shows you. It has a tail on it, and always had. "I see," he says, and his voice is a good deal colder. "One does like to be trusted." (He hits 15% harder for 2 turns.)') },
      ] };
    },
  },
  // the Doorkeeper of Nowhere: he reads his list out before he asks, and one of them has not turned up
  guest_list: {
    label: 'Say that you are on the list',
    play({ rng, done, name, D, lead }) {
      const N = rng.shuffle(['Corvin Ash', 'Dame Ottoline', 'Pell the Younger', 'Mister Vane', 'the Widow Tarrow', 'Old Harrowby']).slice(0, 4), out = rng.int(0, 3);
      const CAME = rng.shuffle(['came at eight, with a dog', 'came at nine, and what a hat', 'came early, and is still talking', 'came, left, and came back for his gloves', 'came by the window, but we won\'t say anything']);
      return { who: name, sub: D.title, text: `He runs a finger like a rolling pin down the list, and his lips move.\n\n"${N.map((n, i) => i === out ? `${n[0].toUpperCase() + n.slice(1)}...` : `${n[0].toUpperCase() + n.slice(1)}, ${CAME[i]}.`).join(' ')}" He looks up. "Right you are, then. Name?"`, opts: [
        ...N.map((n, i) => ({ label: `"${n[0].toUpperCase() + n.slice(1)}."`, fn: () => i === out
          ? done({ listed: true }, `He looks at you. He looks at the list. He puts a tick on it, very carefully, with his tongue out. "Plus guests," he says. "You're late." (All of you are on the list for his first two turns.)`)
          : done({ barred: true }, `"Already in," he says. He is not angry. He is only disappointed. "That's what they all try." (He calls nobody at all on his first two turns.)`) })),
        { label: `Give your own name: "${lead()?.name || 'Nobody'}."`, fn: () => done({ partyStatus: [['def_up', 2, 0.15]] }, 'He goes down the whole list twice. "You\'re not on it," he says. "But that\'s manners, that is. Nobody ever gives me their OWN." He lets you do up your coats. (Your side starts the fight with 15% more Defence for 2 turns.)') },
      ] };
    },
  },
  // the Hart Royal: come up on the side his pipe smoke blows to (his own hint: "it is all a question of where the smoke goes")
  downwind: {
    label: 'Try to walk up to him',
    play({ rng, done, name, D }) {
      const W = ['north', 'east', 'south', 'west'], to = rng.int(0, 3);
      const HOW = ['is lying over toward the', 'drifts off to the', 'goes away in a long blue thread to the', 'is leaning to the'];
      return { who: name, sub: D.title, text: `"Go on, then," says the Hart, and shuts his eyes. "Go away over the hill, and come back, and touch me on the shoulder. I shall sit here. I shall not look." The smoke of his pipe ${rng.pick(HOW)} ${W[to]}. His ears have not shut at all.`, opts: W.map((w, i) => ({ label: `Come up from the ${w}`, fn: () => i === to
        ? done({ downwind: true }, 'It takes the best part of an hour. You put your hand on his shoulder, and he does not start; he only lets out a breath that he seems to have been holding for eleven years. "One," he says. "One of you looked." (The first two shots he fires stop where they land.)')
        : done({ scented: true }, `You are still forty paces off when he says, without opening his eyes, "Soap. And a cheese. And somebody is afraid." He picks up the rifle. (He starts the fight with it already aimed at one of you.)`) })) };
    },
  },
  // the Rapid Auctioneer: the best price she ever had was a button (her own hint)
  closed_box: {
    label: 'Bid on the closed box',
    play({ g, S, done, name, D }) {
      const PRICE = 50000, has = (S.coin || 0) >= PRICE; // 5 platinum
      return { who: name, sub: D.title, text: '"One-box-one-only, SHUT, I don\'t know what\'s in it, you don\'t know what\'s in it, IT doesn\'t know what\'s in it!" She holds it up: a small wooden box tied with string. "What am I bid? Don\'t insult me. Don\'t BORE me. What am I bid?"', opts: [
        { label: `Bid five platinum${has ? '' : ' (you have too little)'}`, off: !has, fn: () => { S.coin -= PRICE; return done({ paid: true }, '"FIVE-platinum-I\'m-bid-any-advance-SOLD." She has the coins before you have finished putting them down. The box is empty. "Smells lovely, though!" she says. (Five platinum gone. The first thing she puts up for sale in the fight is already yours.)'); } },
        { label: 'Bid a button off your coat', fn: () => done({ button: true }, 'She stops. She actually stops. She takes the button in both hands and turns it over. "Sold," she says, not loudly. Then she undoes her collar and sews it on, there and then, with her teeth on the thread. (The first two things she puts up for sale in the fight are already yours.)') },
        { label: 'Bid nothing at all', fn: () => done({ bossStatus: [['atk_up', 3, 0.1]] }, '"Nothing? NOTHING? Nothing-I\'m-bid, nothing-going-ONCE—" She throws the box over her shoulder. It goes off. "Time-wasters!" (She hits 10% harder for 3 turns.)') },
      ] };
    },
  },
  // the Turning Sentry: eleven turns lost her the last hour of the night, so she wants one more (her own hint)
  wind_the_key: {
    label: 'Wind her up',
    play({ done, name, D }) {
      const K = [['Ten', 10], ['Eleven', 11], ['Twelve', 12], ['Thirteen', 13]];
      return { who: name, sub: D.title, text: 'There is a key in the middle of her back, as big as a horseshoe. "Permitted," says the sentry, turning past. "The corporal. Is late." The spring is all the way down. How many turns?', opts: [
        ...K.map(([l, n]) => ({ label: l, fn: () => n === 12
          ? done({ wound: true }, '...ten, eleven, and one more. Something settles, all the way up through her, with a sound like a sigh. "Oh," she says. "Is that. What midnight. Is like." She presents arms. (Her rifle points at the sky for her first two turns.)')
          : n === 13 ? done({ overwound: true }, 'The last turn does not want to go. You make it go. "That. Is," says the sentry, "is-is-is too-many-that-is-too-MANY." (She turns twice as fast in this fight, and fires along two lanes at once.)')
          : done(n === 10 ? { bossStatus: [['slow', 2]] } : {}, n === 10 ? '"Tired," she says. "Already." (She starts the fight Slowed for 2 turns.)' : '"Correct," she says. "As always. I shall stop. At eleven." And she goes on round. (Nothing comes of it.)') })),
        { label: 'Leave the key alone', fn: () => done({}, '"Noted," she says, and goes on past you.') },
      ] };
    },
  },
  // Mother Ninepins: look at the grass, not the pins, and aim off against the slope (her own hint)
  ninepins: {
    label: 'Take a throw',
    play({ rng, done, name, D }) {
      const fall = rng.pick(['left', 'right', 'flat']);
      const SEE = {
        left: ['A daisy chain that somebody dropped has slid down to the left-hand edge.', 'Last night\'s rain has run off to the left and lies there in a long puddle.', 'All the dead leaves have ended up along the left-hand side.'],
        right: ['A lost button has rolled to the right-hand edge and stayed there.', 'The dew has crept off to the right and lies there shining.', 'All the thistledown has ended up along the right-hand side.'],
        flat: ['The dew lies on it evenly, from one side to the other.', 'A puddle the size of a plate sits in the very middle of it and does not move.', 'Fallen leaves lie wherever they fell.'],
      }[fall];
      const want = { left: 'Aim to the right of the pins', right: 'Aim to the left of the pins', flat: 'Straight down the middle' }[fall];
      return { who: name, sub: D.title, text: `She gives you the small one. It comes up to your belt. The nine stones stand at the far end of the green, waiting. ${rng.pick(SEE)} "No hurry," she says, and holds her breath, and all the trees lean in.`, opts: ['Aim to the left of the pins', 'Straight down the middle', 'Aim to the right of the pins'].map((l) => ({ label: l, fn: () => l === want
        ? done({ start: true }, 'It goes wide, and wider, and thinks about it, and comes round. All nine. There is a second of perfect silence, and then you are picked up off the ground and kissed on the top of the head. "NINE!" roars Mother Ninepins. "Did you SEE? Nine!" (She is telling everybody about it: she bowls nothing on her first two turns.)')
        : done({ gutter: true }, 'It looks beautiful, and then it does not, and then it goes into the hedge. "Never mind, my duck, never mind," she says, already reaching for the big one. "Watch, now. Like THIS." (The fight starts with a ball already rolling.)') })) };
    },
  },
  // Grandfather Underhouse: he breathes in between one sentence and the next, and the chimney puffs (his own hint)
  hear_him_out: {
    label: 'Say good morning, and hear him out',
    play({ rng, done, name, D }) {
      const SAYS = rng.shuffle([
        ['There used to be a river just there.', 'It asked if I would mind, and then it went round.', 'You say that it must have been a fine one. "It was," he says, and looks at where it is not.'],
        ['I had a brother. He was a good deal bigger.', 'He is on most of the maps now.', 'You ask what became of him. "Oh," he says, "he got comfortable."'],
        ['The goat never cared for me.', 'Then there was a hard winter, and after that she did.', 'You tell him that goats are like that. He is so pleased with this that a bean falls over.'],
        ['I have been meaning to turn round.', 'It is only that there was a nest.', 'You say that there is no hurry. "That is what I thought," he says.'],
        ['The first night, they left the lamp on by mistake.', 'And then they never did anything else.', 'You look up at it. He holds still, so that you can see it properly.'],
      ]).slice(0, 3);
      const base = { who: name, sub: D.title };
      const PUFF = ['The chimney gives a small puff of smoke.', 'Up on top, a puff of smoke comes out of the chimney, and then another.', 'You hear nothing but the bees. A puff of smoke goes up.'];
      const STILL = ['The smoke goes up from the chimney as straight as string.', 'Up on top the smoke stands over the chimney and does not stir.', 'You hear nothing but the bees. The smoke climbs, thin and even.'];
      const say = (i, lead) => {
        if (i >= SAYS.length) return done({ patient: true }, `${lead}\n\nA good deal of the afternoon has gone. "Do you know," says the hill, "nobody has ever stayed to the end." And he puts his neck out, a long way, to have a look at you. (He starts the fight with his neck out, for his first turn: everything does him 60% more.)`);
        const [line, more, nod] = SAYS[i], puff = rng.chance(0.5);
        const wrong = (t) => done({ startled: true }, t);
        return { ...base, text: `${lead}\n\n"${line}"\n\n${rng.pick(puff ? PUFF : STILL)}`, opts: [
          { label: 'Wait', fn: () => (puff ? say(i + 1, `You wait. A bird lands on his nose, and leaves. "${more}"`) : wrong('You wait. He waits. It goes on for so long that he begins to think he has said something dreadful, and in he goes. (He starts the fight in his shell, until his first turn.)')) },
          { label: 'Answer him', fn: () => (puff ? wrong('You are halfway through a sentence when he says the rest of his, on top of it, and you both stop. He is terribly embarrassed. In he goes. (He starts the fight in his shell, until his first turn.)') : say(i + 1, nod)) },
        ] };
      };
      return say(0, 'You wish him a good morning. He has a think about that, and settles himself, and a cup rattles somewhere up above.');
    },
  },
});
export { GAMES };
