// Before a level-90 guardian's fight (data/bosses.js): it talks, and most of them want to play something first. The
// game is played once a day; what comes of it (won, lost, cheated...) is kept for that day and handed to the fight as
// battle.bq.mods (rpg/bossrules.js). Fight and Leave are always there: no game has to be played. All this game's own.
import { BOSSES, bossOfGroup } from '../data/bosses.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';
import * as CH from '../rpg/character.js';
import { RNG, hashStr, clamp } from '../core/math.js';
import { dayOf, hourOf } from '../sim/time.js';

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
      const c = lead(), bard = (c.classes?.bard || 0) > 0;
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
export { GAMES };
