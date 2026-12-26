// The canon timeline. Events fire on the game clock whether or not the player is there.
// When the player is nearby, the game may play the event physically (G.scene); otherwise it resolves
// off-screen. What the player has done before decides whether it happens as the story has it, or otherwise.
import { DAY, HOUR, MIN } from './time.js';
import { SCAR, DUEL_EVENT } from './tobscar.js';
import { PLACES } from '../world/geo.js';
import { runSpans } from './spans.js';
import { LIVE, TEASE, INVOLVES } from './live_events.js';
import * as NZ from '../rpg/nazarick.js';

const at = (d, h = 0) => d * DAY + h * HOUR;
// The other teams who came out of the Tomb alive the night of the workers' raid (game/raid.js sets these when you
// stood with them, or watched them, and they won): their names, for the chronicle and the journal
export function teamsOut(G) {
  const out = [];
  if (G.flag('heavymasher.saved')) out.push('Gringham and three of Heavy Masher');
  if (G.flag('heavymasher.fifth_saved')) out.push('Dolf of Heavy Masher');
  if (G.flag('tenmu.saved')) out.push('Erya Uzruth of Tenmu');
  return out;
}
const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
// "only X comes out" for one man, "come out" for more
const comeOut = (a) => `${andList(a)} ${a.length === 1 && !/ and |four|three/.test(a[0]) ? 'comes' : 'come'} out`;
export const GAZEF_HOME = at(4, 8); // home in the capital from Carne (gazef_home)
const P = (id, r) => ({ x: PLACES[id].x, z: PLACES[id].z, r });
const alive = (G, id) => !!G.S.npcs[id]?.alive;
const withYou = (G, id) => !!G.S.npcs[id]?.inParty;
const joined = (G, id) => withYou(G, id) || !!G.S.npcs[id]?.guildNPC; // with you, or gone to live at your guild's house or lair
// Foresight, the worker team of Arwintar (sim/cityfolk.js; data/story_recruits.js)
export const FORESIGHT = ['hekkeran', 'imina', 'roberdyck', 'arche'];
const names = (G, ids) => { const n = ids.map((id) => G.S.npcs[id]?.name || id); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0] || ''; };
const SWORDS = ['peter', 'lukrut', 'ninya', 'dyne'];
// Clementine is where the story has her (out roaming the dead places, then at the Bareare shop) until you beat her:
// dead, spared (she has dropped her part in it and is hunting you), with your guild, or gone for good.
export const clemInStory = (G) => !G.flag('clementine.dead') && !G.flag('clementine.spared') && !G.flag('clementine.joined') && !G.flag('clementine.gone');
const clemFate = (G) => (G.flag('clementine.dead') ? 'dead' : G.flag('clementine.joined') ? 'in your guild' : G.flag('clementine.gone') ? 'gone' : 'hunting you');
// The Wise King of the Forest, beaten by you before Momon came: dead, sworn to you, or fled deeper into the forest.
// (yours by where she is, too: a world turned back before this was kept has lost the flag: game/coopvote.js rewound)
const sworn = (n) => !!n?.alive && !!(n.inParty || n.guildNPC || n.lairNPC);
export const hamsukeBeaten = (G) => (G.flag('hamsuke.dead') ? 'slain' : G.flag('hamsuke.player') || sworn(G.S.npcs.hamsuke) ? 'joined' : G.flag('hamsuke.fled') ? 'fled' : null);
const BLUE_ROSE = ['lakyus', 'gagaran', 'tia', 'tina', 'evileye'];
const brainGuild = (G) => !!G.S.npcs.brain?.guildNPC && alive(G, 'brain');
// The Great Lake's own people, in the five tribes' villages: empty when three in four of them are dead (or gone with
// you), and somebody got there before the dead did (this game's).
const LAKE = new Set(['greenclaw', 'smallfang', 'razortail', 'redeye', 'dragontusk']);
export function lakeEmpty(G) {
  const all = Object.values(G.S.npcs).filter((n) => n.race === 'lizardman' && LAKE.has(n.place));
  if (all.length < 6) return false;
  return all.filter((n) => n.alive && !n.inParty && !n.guildNPC && !n.lairNPC).length <= all.length * 0.25;
}
// Who did it, as Nazarick asks it: you, if you were seen killing at the lake (rpg/nazarick.js heat)
function emptyLake(G, present, what) {
  G.setFlag('lake.emptied', 1);
  G.chronicle(what, 'greenclaw', { seen: present });
  G.rumor('lake_empty', 'the lizardmen\'s villages on the great lake are empty. Burned, some say. Something came out of the west to look, and went away again.', 'greenclaw', { slow: 1.5 });
}

// Event fields:
//   id, t (when it is due), where {x,z,r} (how near you must be to witness it), scene (the scene a witness sees)
//   run(G, present): the event as the story has it
//   label: its name in the World tab; hinge: what it turns on, in words (shown with the coming events, spoilers on)
//   needs(G): null when everything the story's version needs is in place; otherwise why not, as a short key
//   alt(G, present, why): what happens instead; returns a line for the World tab ("where your world has left the
//     story"). What happened is kept in S.outcomes[id] = { how: 'story' or why, t, note }.
//   altScene: { [why]: scene } a scene for a witness when it goes the other way
//   after: events that must have happened first (an event waits behind them)
//   who: the story's people it needs where it happens. While one of them is travelling with you it waits, up to
//     wait hours (24 if not given); after that it goes ahead without them, and needs() finds them missing.
export const TIMELINE = [
  { id: 'arrival', t: at(0, 0), run(G) {
    G.chronicle('The Great Tomb of Nazarick appears in the grasslands west of Carne Village. Its master, the overlord Momonga, finds the game he played for twelve years has become real.', 'nazarick', { spoiler: true });
  } },
  { id: 'hollin_raid', label: 'The burning of Hollin', t: at(0, 15), where: P('hollin', 70), scene: 'raid_hollin', hinge: 'nobody standing in the knights\' way',
    needs: (G) => (G.flag('hollin.saved') ? 'saved' : null),
    alt: () => 'Hollin was not burned: you drove the knights off.',
    run(G, present) {
    G.setFlag('hollin.burned', 1);
    const dead = G.killPlaceNPCs('hollin', 'hollin_raid', 0.7, 'Killed when knights burned Hollin');
    G.chronicle(`Knights in Baharuth Empire armour burn Hollin Hamlet. ${dead} villagers die; the rest flee into the forest.`, 'hollin', { seen: present });
    G.rumor('hollin_burned', 'Hollin Hamlet was burned to the ground by knights wearing the Empire\'s armour.', 'hollin');
    G.factionRep('hollin', -0);
  } },
  { id: 'mirror', t: at(1, 8), run(G) {
    G.chronicle('Using a Mirror of Remote Viewing, Ainz Ooal Gown watches knights attack a nearby village, and decides to intervene.', 'nazarick', { spoiler: true });
  } },
  { id: 'carne_raid', label: 'The raid on Carne', t: at(1, 10), where: P('carne', 80), scene: 'raid_carne', hinge: 'Enri Emmot\'s parents die, unless someone fights beside the villagers',
    needs: (G) => (G.flag('carne.emmots') ? 'emmots_live' : null),
    alt(G, present) { carneRaid(G, present, true); return 'Enri Emmot\'s parents lived through the raid on Carne: you fought beside the villagers.'; },
    run(G, present) { carneRaid(G, present, false); } },
  { id: 'gazef_arrives', t: at(1, 15.5), run(G) {
    G.npcSet('gazef', { away: false, place: 'carne' });
    for (let i = 0; i < 4; i++) G.npcSet('gazef_soldier_' + i, { away: false, place: 'carne' });
    G.chronicle('Warrior-Captain Gazef Stronoff arrives at Carne with his soldiers, hunting the knights who have been burning border villages.', 'carne');
    G.rumor('gazef_carne', 'Warrior-Captain Gazef Stronoff himself rode out to the border villages.', 'carne');
  } },
  { id: 'sunlight', label: 'The Sunlight Scripture at Carne', t: at(1, 19.5), where: P('carne', 90), scene: 'sunlight_carne', hinge: 'Gazef Stronoff alive at Carne',
    needs: (G) => (!alive(G, 'gazef') ? 'no_gazef' : null),
    alt(G, present) {
      G.chronicle('At dusk the Slane Theocracy\'s Sunlight Scripture rings Carne with summoned angels, come to kill Warrior-Captain Gazef Stronoff, and finds him already dead. They slip back over the border before anyone else learns they were there.', 'carne', { seen: present });
      return 'Gazef Stronoff was dead before the Sunlight Scripture came for him: Ainz Ooal Gown never met them, and the Kingdom owes him nothing.';
    },
    run(G, present) {
    G.chronicle('At dusk the Slane Theocracy\'s Sunlight Scripture surrounds Carne with summoned angels to assassinate Gazef. Gazef is beaten down; then Ainz Ooal Gown takes his place, shrugs off their magic, and captures their commander, Nigun Grid Luin.', 'carne', { seen: present });
    G.rumor('sunlight', 'Gazef Stronoff was nearly killed by Theocracy casters near Carne, and was saved by that masked caster, Ainz Ooal Gown.', 'carne');
    G.setFlag('gazef.debt', 1);
    G.nation('kingdom', { stability: -2 });
    G.relation('kingdom|theocracy', -10);
  } },
  // Ainz hears from the village chief who fought beside them in the raid, and leaves something for them (this game's:
  // the story has him give Enri two horns, and nobody else anything). The chief keeps it if you are not there.
  { id: 'ainz_reward', t: at(1, 22), run(G) {
    if (!G.flag('carne.emmots') && !G.flag('gazef.friend')) return; // nobody stood with Carne: nothing to reward
    G.setFlag('carne.reward', 1);
    G.chronicle('Before he leaves Carne, Ainz Ooal Gown hears from the village chief about the stranger who fought beside the villagers, and leaves a gift for them.', 'carne', { spoiler: true });
    if (G.playerNear(PLACES.carne.x, PLACES.carne.z, 60)) G.ainzReward?.(true);
  } },
  // Gazef rides home to the royal capital with his men (two days on the road: this game's), and lives there until he
  // goes to the Katze Plains (sim/cityfolk.js addCapitalCanon: his house, and the castle bridge by day)
  { id: 'gazef_leaves', t: at(2, 8), run(G) {
    G.npcSet('gazef', { away: true, place: 'capital' });
    for (let i = 0; i < 4; i++) G.npcSet('gazef_soldier_' + i, { away: true });
    G.npcSet('ainz', { away: true });
  } },
  { id: 'gazef_home', t: GAZEF_HOME, run(G) { if (alive(G, 'gazef') && !G.flag('katze.camp')) G.npcSet('gazef', { away: false, place: 'capital' }); } },
  { id: 'hill1', t: at(2, 6), run(G) { G.setFlag('nazarick.hill', 0.33); } },
  { id: 'hill2', t: at(4, 6), run(G) { G.setFlag('nazarick.hill', 0.66); } },
  { id: 'hill3', t: at(7, 6), run(G) {
    G.setFlag('nazarick.hill', 1);
    G.chronicle('The dark elf Mare Bello Fiore finishes hiding the walls of Nazarick beneath an earthen hill.', 'nazarick', { spoiler: true });
    G.rumor('tomb_hill', 'a hunter swears there was a walled tomb in the western grassland, but now there is only a hill.', 'carne');
  } },
  { id: 'momon_registers', t: at(3, 10), where: { x: 706, z: 664, r: 14 }, scene: 'momon_inn', run(G, present) {
    G.npcSet('momon', { away: false, place: 'erantel' }); G.npcSet('nabe', { away: false, place: 'erantel' });
    G.team('darkwarrior', { status: 'town', hidden: false });
    G.chronicle('Ainz, disguised as the black-armoured warrior "Momon", registers as a copper-plate adventurer in E-Rantel with his companion "Nabe". At the cheap inn he throws a heckler across the room, smashing a potion belonging to Brita, and repays her with a red potion.', 'erantel', { seen: present });
    G.rumor('momon', 'a copper-plate warrior in magnificent black armour threw a grown man across the common room of the adventurers\' inn with one hand.', 'erantel');
    G.setFlag('brita.redpotion', 1);
  } },
  { id: 'lizzie_redpotion', t: at(3, 15), run(G) { G.rumor('red_potion', 'Lizzie Bareare is offering good money for a red healing potion. She says it is something no alchemist can make.', 'erantel'); } },
  { id: 'cemetery_lights', t: at(2, 21), needs: (G) => (G.flag('khajit.dead') ? 'khajit_dead' : null), alt: () => null, run(G) {
    G.rumor('cemetery_lights', 'there are lights in E-Rantel\'s cemetery at night, down by the old mausoleum. The guards say grave-robbers.', 'erantel');
  } },
  { id: 'herb_trip', t: at(4, 8), run(G) {
    const hired = !!G.flag('swords.hired');
    for (const id of ['momon', 'nabe', 'nfirea', ...(hired ? [] : SWORDS)]) G.npcSet(id, { away: true });
    if (!hired) G.team('swords', { status: 'quest' });
    G.chronicle(`Nfirea Bareare hires Momon by name to escort him to Carne for herbs.${hired ? ' The Swords of Darkness, already paid for a job of yours, do not go with them.' : ' The Swords of Darkness come along.'}`, 'erantel');
  } },
  { id: 'hamsuke', label: 'Momon and the Wise King of the Forest', t: at(5, 14), where: P('wiseking', 70), scene: 'hamsuke_tamed',
    altScene: { slain: 'hamsuke_gone', joined: 'hamsuke_gone', fled: 'hamsuke_gone' }, hinge: 'the Wise King of the Forest unbeaten in its hollow',
    needs: hamsukeBeaten,
    alt(G, present, why) {
      G.chronicle('Momon\'s party searches the Great Forest for the Wise King, and finds only old tracks and blood: someone beat it first.', 'wiseking', { seen: present });
      G.rumor('hamsuke_gone', 'the Wise King of the Forest is gone from its hollow. Someone beat it before Momon could, and the forest\'s things are coming out bolder.', 'carne');
      return { slain: 'You killed the Wise King of the Forest before Momon came for it: Momon rides no Hamsuke, and the forest edge has no master.',
        joined: 'The Wise King of the Forest swore itself to you before Momon came: Hamsuke is yours, and the forest edge has no master.',
        fled: 'You beat the Wise King of the Forest and let it go: it fled deep into the forest before Momon came, and the forest edge has no master.' }[why];
    },
    run(G, present) {
    G.setFlag('hamsuke.gone', 1);
    G.chronicle('In the Great Forest, Momon faces the Wise King of the Forest. The legendary beast submits at once and becomes his mount, "Hamsuke".', 'wiseking', { seen: present });
    G.rumor('hamsuke', 'Momon tamed the Wise King of the Forest! He rides into town on the great silver beast.', 'erantel', { delay: 1 });
  } },
  { id: 'trip_return', t: at(6, 17), run(G) {
    const hired = !!G.flag('swords.hired');
    for (const id of ['momon', 'nabe', 'nfirea', ...(hired ? [] : SWORDS)]) if (!G.S.npcs[id]?.taken) G.npcSet(id, { away: false });
    if (!hired) G.team('swords', { status: 'town' });
  } },
  // the Swords of Darkness back from the job you paid them three times Nfirea's fee for (game/game.js hireSwords)
  { id: 'swords_back', t: at(7, 8), run(G) {
    if (!G.flag('swords.hired')) return;
    for (const id of SWORDS) G.npcSet(id, { away: false });
    G.team('swords', { status: 'town' });
    G.journal?.('The Swords of Darkness are back in E-Rantel from the job you paid them for. They have heard about the Bareare shop, and they know what it would have meant for them.', true);
  } },
  { id: 'clementine', label: 'The kidnapping at the Bareare shop', t: at(6, 19.5), where: { x: 692, z: 705, r: 30 }, scene: 'ambush_bareare', altScene: { khajit: 'khajit_bareare', no_nfirea: 'empty_bareare' }, who: ['nfirea'], wait: 48,
    hinge: 'Nfirea Bareare at home (she waits for him up to two days); Clementine takes him, or Khajit\'s own men if she is out of it; the Swords of Darkness die there unless you fight beside them and win, or hired them away',
    needs(G) {
      if (G.flag('nfirea.kept')) return 'saved';
      if (!clemInStory(G) && G.flag('khajit.dead')) return 'nobody';
      if (!alive(G, 'nfirea') || withYou(G, 'nfirea')) return 'no_nfirea';
      return clemInStory(G) ? null : 'khajit';
    },
    alt(G, present, why) {
      const swords = G.flag('swords.saved') ? ', and the Swords of Darkness live because you fought beside them' : '';
      if (why === 'saved') return `You stopped Khajit's men at the Bareare shop: Nfirea Bareare was not taken${swords}.`;
      if (why === 'nobody') {
        // (beaten there, by you, with nobody of theirs left to finish it)
        if (G.flag('clementine.shop') || G.flag('khajit.shop')) return `You beat ${G.flag('clementine.shop') ? 'Clementine' : 'Khajit'} at the Bareare shop: nobody was taken${swords}.`;
        return `Clementine was ${clemFate(G)} and Khajit destroyed: nobody came for Nfirea Bareare, and the Swords of Darkness live.`;
      }
      if (why === 'khajit') {
        const dead = swordsDie(G, 'khajit');
        takeNfirea(G);
        G.chronicle(G.flag('clementine.shop') ? 'While Clementine fights in the street outside the Bareare apothecary, robed men of the cult Zurrernorn slip out of its back door with Nfirea Bareare and carry him off toward the cemetery.'
          : `Robed men of the cult Zurrernorn break into the Bareare apothecary at dusk, led by Khajit Dale Badantel himself. ${dead.length ? `${names(G, dead)} ${dead.length > 1 ? 'are' : 'is'} killed by his undead in the shop. ` : ''}They carry Nfirea off toward the cemetery.`, 'erantel', { seen: present });
        if (G.flag('clementine.shop')) return `You beat Clementine at the Bareare shop${swords}. Khajit's men took Nfirea Bareare out of the back while you fought.`;
        return `With Clementine ${clemFate(G)}, Khajit came for Nfirea Bareare himself${dead.length ? `, and killed ${names(G, dead)}` : ''}.`;
      }
      // no_nfirea: whoever comes finds him away, and the Swords who walk in on them die
      const dead = G.flag('clementine.shop') ? [] : swordsDie(G, clemInStory(G) ? 'clementine' : 'khajit');
      G.chronicle(`${clemInStory(G) || G.flag('clementine.shop') ? 'Clementine comes' : 'Khajit\'s men come'} to the Bareare shop for Nfirea, and he is not there.${dead.length ? ` ${names(G, dead)} walk in on them, and die.` : ''}`, 'erantel', { seen: present });
      return `Nfirea Bareare was ${alive(G, 'nfirea') ? 'away with you' : 'dead'}: nobody took him${dead.length ? `; ${names(G, dead)} died at the shop` : swords}. The Dance of Death has no captive.`;
    },
    run(G, present) {
      const dead = swordsDie(G, 'clementine');
      takeNfirea(G);
      G.chronicle(dead.length === 4 ? 'The former Black Scripture member Clementine murders the Swords of Darkness at the Bareare shop and kidnaps Nfirea for his talent.'
        : `Clementine attacks the Bareare shop${dead.length ? ` and kills ${names(G, dead)}` : ''}. She escapes with Nfirea.`, 'erantel', { seen: present });
    } },
  { id: 'dance_of_death', label: 'The Dance of Death', t: at(6, 21), where: { x: 660, z: 680, r: 160 }, scene: 'cemetery_outbreak', altScene: { no_captive: 'cemetery_outbreak', no_crown: 'cemetery_outbreak' }, after: ['clementine'],
    hinge: 'Khajit alive in the crypt under the cemetery, Nfirea his captive, and the Crown of Wisdom (Clementine\'s) on Nfirea\'s head; without either, a lesser rite',
    needs: (G) => (G.flag('khajit.dead') ? 'khajit_dead' : !G.flag('nfirea.taken') ? 'no_captive' : (!clemInStory(G) || G.S.canonGot?.crown_wisdom) ? 'no_crown' : null),
    alt(G, present, why) {
      G.setFlag('zurrernorn.gone', 1);
      if (why === 'khajit_dead') {
        G.chronicle('Night falls on E-Rantel\'s cemetery, and nothing rises. Khajit is destroyed, and Zurrernorn\'s rite will never be worked here.', 'erantel', { seen: present });
        return 'Khajit was destroyed before the night of his rite: the Dance of Death never happened.';
      }
      G.setFlag('cemetery.outbreak', 1);
      const crown = why === 'no_crown';
      G.chronicle(crown ? 'Khajit Dale Badantel has Nfirea, but not the Crown of Wisdom that Clementine carried: without it the boy cannot cast for him. Khajit works the Dance of Death on the Orb of Death alone. A few hundred of the dead claw out of E-Rantel\'s cemetery, not thousands, and the city guard holds them at the wall.'
        : 'Khajit Dale Badantel works the Dance of Death on the Orb of Death alone, without the captive it was meant to have. A few hundred of the dead claw out of E-Rantel\'s cemetery, not thousands, and the city guard holds them at the wall.', 'erantel', { seen: present });
      G.rumor('outbreak_small', 'the dead rose in the E-Rantel cemetery. A few hundred of them. The guard held the wall.', 'erantel', { delay: 0 });
      return crown ? 'The Dance of Death was a lesser rite: Khajit had Nfirea, but not the Crown of Wisdom that only Clementine carried. Hundreds of the dead rose, not thousands.'
        : 'The Dance of Death was a lesser rite: Khajit had no captive with Nfirea\'s talent. Hundreds of the dead rose, not thousands.';
    },
    run(G, present) {
    G.setFlag('zurrernorn.gone', 1);
    G.setFlag('cemetery.outbreak', 1);
    G.chronicle('Khajit Dale Badantel of Zurrernorn uses Nfirea and the Orb of Death to perform the "Dance of Death". Thousands of undead pour out of E-Rantel\'s cemetery.', 'erantel', { seen: present });
    G.rumor('outbreak', 'the dead rose in the E-Rantel cemetery. Thousands of them.', 'erantel', { delay: 0 });
  } },
  { id: 'momon_ends', label: 'Momon ends the night', t: at(7, 0.5), after: ['dance_of_death'], hinge: 'how the Dance of Death went, and whether Nfirea was taken',
    needs(G) {
      const d = outcome(G.S, 'dance_of_death');
      if (d === 'story') return null;
      if (d === 'no_captive' || d === 'no_crown') return 'lesser';
      return G.flag('nfirea.taken') ? 'rescue' : 'quiet';
    },
    alt(G, present, why) {
      G.setFlag('cemetery.outbreak', 0);
      if (why === 'quiet') return 'There was no outbreak for Momon to end: "Darkness" was not promoted that night.';
      const clem = clemInStory(G);
      G.setFlag('nfirea.taken', 0); G.npcSet('nfirea', { away: false, taken: false });
      if (clem) G.setFlag('clementine.dead', 1);
      G.team('darkwarrior', { rank: 'gold', fame: 150 });
      if (why === 'rescue') {
        G.chronicle(`With no rite to work, ${clem ? 'Clementine holds' : 'the last of Zurrernorn hold'} Nfirea in the crypt under the cemetery. Momon and Nabe find ${clem ? 'her' : 'them'} there before dawn, kill ${clem ? 'her' : 'them'} and bring Nfirea home. The guild makes "Darkness" gold.`, 'erantel', { seen: G.playerInErantel() });
        G.rumor('momon_rescue', `Momon of "Darkness" brought the Bareare boy home alive, and killed ${clem ? 'the woman' : 'the cultists'} who took him. Gold plate now.`, 'erantel');
        return 'Momon rescued Nfirea from Clementine without any Dance of Death, and was made gold, not mithril.';
      }
      G.setFlag('khajit.dead', 1);
      G.chronicle(`Momon and Nabe walk into the cemetery, destroy Khajit${clem ? ', kill Clementine' : ''}${outcome(G.S, 'clementine') !== 'no_nfirea' && outcome(G.S, 'clementine') !== 'saved' ? ', bring Nfirea out alive' : ''} and end the lesser outbreak before dawn. The guild makes "Darkness" gold.`, 'erantel', { seen: G.playerInErantel() });
      G.rumor('momon_hero', 'Momon of "Darkness" put down the dead in the cemetery in a single night. The guild made him gold.', 'erantel');
      return 'Momon ended a lesser outbreak, and was made gold, not mithril.';
    },
    run(G) {
      G.setFlag('cemetery.outbreak', 0);
      const clem = clemInStory(G);
      G.chronicle(`Momon and Nabe cut through the undead horde, destroy Khajit, ${clem ? 'kill Clementine ' : ''}and rescue Nfirea. Momon is promoted to mithril.`, 'erantel', { seen: G.playerInErantel() });
      G.setFlag('nfirea.taken', 0); G.setFlag('khajit.dead', 1); if (clem) G.setFlag('clementine.dead', 1);
      G.npcSet('nfirea', { away: false, taken: false });
      G.team('darkwarrior', { rank: 'mithril', fame: 300 });
      G.rumor('momon_hero', 'Momon of "Darkness" ended the undead outbreak in a single night. The guild made him mithril rank on the spot.', 'erantel');
    } },
  { id: 'goblins', label: 'Enri\'s goblins', t: at(8, 12), who: ['enri'], wait: 14 * 24, hinge: 'Enri Emmot alive, and at home in Carne',
    needs: (G) => (!alive(G, 'enri') ? 'no_enri' : withYou(G, 'enri') ? 'with_you' : null),
    alt(G, present, why) {
      G.chronicle('The horn Ainz Ooal Gown left with the Emmots is never blown, and no goblins come to Carne.', 'carne', { spoiler: true });
      return why === 'no_enri' ? 'Enri Emmot was dead: nobody blew the horn, and Carne has no goblins.' : 'Enri Emmot was away with you: nobody blew the horn, and Carne has no goblins.';
    },
    run(G) {
    G.setFlag('carne.goblins', 1);
    G.chronicle('Enri Emmot blows a horn given to her by Ainz Ooal Gown and summons a troop of goblins, who swear loyalty to her.', 'carne');
    G.rumor('carne_goblins', 'Carne Village is guarded by goblins now — tame ones, who call the Emmot girl "General".', 'carne');
    for (let i = 0; i < 4; i++) G.npcSet('carne_goblin_' + i, { away: false });
  } },
  { id: 'bareare_move', label: 'The Bareares move to Carne', t: at(9, 10), after: ['momon_ends'], who: ['nfirea', 'lizzie'], wait: 72,
    hinge: 'Lizzie and Nfirea Bareare alive, and in Momon\'s debt for saving Nfirea',
    needs(G) {
      if (!alive(G, 'nfirea') || !alive(G, 'lizzie')) return 'dead';
      if (withYou(G, 'nfirea') || withYou(G, 'lizzie')) return 'with_you';
      const m = outcome(G.S, 'momon_ends'), c = outcome(G.S, 'clementine');
      // Momon brought Nfirea home (from the rite, from his captors, or out of a lesser rite he had been taken for)
      const saved = m === 'story' || m === 'rescue' || (m === 'lesser' && c !== 'no_nfirea' && c !== 'saved');
      return saved ? null : 'no_debt';
    },
    alt(G, present, why) {
      G.chronicle('The Bareare apothecary in E-Rantel stays open. Nobody comes to buy Lizzie and Nfirea for a great magic caster\'s potions.', 'erantel', { spoiler: true });
      return { dead: 'A Bareare was dead: the apothecary never moved to Carne.', with_you: 'A Bareare was away with you: the apothecary stayed in E-Rantel.', no_debt: 'Momon never saved Nfirea, so the Bareares owe him nothing: they stayed in E-Rantel.' }[why];
    },
    run(G) {
    for (const id of ['lizzie', 'nfirea']) G.npcSet(id, { place: 'carne', home: 'carne_store', work: 'carne_store:work' });
    G.chronicle('Lizzie and Nfirea Bareare move to Carne Village under Ainz Ooal Gown\'s protection to research potions.', 'carne');
    G.rumor('bareare_move', 'the Bareares closed their shop and moved out to Carne. People say a great magic caster is paying them.', 'erantel');
  } },
  { id: 'carne_rebuilt', t: at(12, 8), run(G) { G.setFlag('carne.rebuilt', 1); } },
  { id: 'palisade1', t: at(14, 8), run(G) { G.setFlag('carne.palisade', 0.25); } },
  { id: 'palisade2', t: at(18, 8), run(G) { G.setFlag('carne.palisade', 0.5); } },
  { id: 'palisade3', t: at(24, 8), run(G) { G.setFlag('carne.palisade', 0.75); } },
  { id: 'palisade4', t: at(30, 8), run(G) { G.setFlag('carne.palisade', 1); G.chronicle('Carne Village finishes a wooden palisade around its homes.', 'carne'); } },
  { id: 'hideout_massacre', label: 'Shalltear at the Death Contract\'s cave', t: at(11, 23), where: P('hideout', 60), scene: 'shalltear_hideout', altScene: { with_you: 'shalltear_hideout' },
    hinge: 'the Death Contract still in its cave, and Brain Unglaus there with them (he goes back to them even from your guild, unless he is travelling with you)',
    needs: (G) => (G.flag('mind.shalltear') ? 'controlled' : G.S.lair?.id === 'hideout' ? 'lair' : G.flag('brain.dead') ? 'no_brain' : withYou(G, 'brain') ? 'with_you' : G.flag('hideout.cleared') ? 'empty' : null),
    alt(G, present, why) {
      // she is under your control (rpg/mind.js), and nobody comes to the cave
      if (why === 'controlled') {
        G.chronicle('Nobody comes to the Death Contract\'s cave tonight. The vampire who would have is not where the Tomb left her.', 'hideout', { spoiler: true });
        return 'Shalltear Bloodfallen was under your control: she never went to the Death Contract\'s cave.';
      }
      // the cave is a lair now (rpg/lair.js; you took it from Brain): she comes for the men of the company all the same
      if (why === 'lair') return G.lairMassacre(present);
      if (why === 'empty') {
        G.chronicle('A vampire visits the hillside cave, but its occupants are already gone.', 'hideout', { spoiler: true });
        return 'Shalltear found the Death Contract\'s cave empty: you had already broken the company.';
      }
      G.setFlag('hideout.massacre', 1);
      if (why === 'with_you' && present) {
        G.setFlag('brain.fled', 1); G.setFlag('brain.shaken', 1);
        G.chronicle('The vampire Shalltear Bloodfallen walks into the Death Contract\'s cave and kills everyone inside. Brain Unglaus, who came back with you to settle with his old company, finds his sword cannot scratch her; you get out of the hills together, alive.', 'hideout', { seen: true });
        G.rumor('death_contract', 'the mercenary company Death Contract was wiped out in its own cave. They say Brain Unglaus got out, with somebody else.', 'erantel');
        return 'Brain Unglaus faced Shalltear with you at his old company\'s cave, and you both lived.';
      }
      G.chronicle(`The vampire Shalltear Bloodfallen walks into the Death Contract\'s cave and kills everyone inside. ${why === 'with_you' ? 'Their leader, Brain Unglaus, is away with you' : 'Their leader, Brain Unglaus, was already dead'}; nobody gets out.`, 'hideout', { seen: present, spoiler: !present });
      G.rumor('death_contract', 'the mercenary company Death Contract was wiped out in its own cave. Nobody got out to say what did it.', 'erantel');
      return why === 'with_you' ? 'Brain Unglaus was travelling with you, not with his company: nobody fled the cave to tell of Shalltear.' : 'Brain Unglaus was dead before Shalltear came: nobody fled the cave to tell of her.';
    },
    run(G, present) {
      G.setFlag('hideout.massacre', 1); G.setFlag('brain.fled', 1);
      // Brain of your guild went back to his old company tonight, as he would have: he comes home in two days, shaken
      if (brainGuild(G)) { G.npcSet('brain', { away: true }); G.setFlag('brain.away', 'cave'); }
      G.chronicle('The vampire Shalltear Bloodfallen walks into the Death Contract\'s cave and kills almost everyone inside. Brain Unglaus, whose sword cannot scratch her, flees in terror.', 'hideout', { seen: present, spoiler: !present });
      G.rumor('death_contract', 'the mercenary company Death Contract was wiped out in its own cave. The one survivor babbled about a vampire.', 'erantel');
    } },
  { id: 'brain_home', t: at(13, 18), run(G) {
    if (G.flag('brain.away') !== 'cave') return;
    G.setFlag('brain.away', 0); G.setFlag('brain.shaken', 1);
    G.npcSet('brain', { away: false });
    G.journal?.(G.flag('brain.away_lair') ? 'Brain Unglaus comes back to the cave after two days in the hills. He does not talk about the girl in the ball gown, or what she did to the men he used to lead. He trains twice as hard now, and sleeps with his katana.'
      : 'Brain Unglaus comes back to the guild after two days gone. He went back to the Death Contract\'s cave, and something there killed all of them. He does not say what. He trains twice as hard now, and sleeps with his katana.', true);
  } },
  { id: 'world_item', label: 'The World Item', secret: true, t: at(12, 3), after: ['hideout_massacre'], hinge: 'Shalltear out hunting after the cave, alive',
    needs: (G) => (G.flag('mind.shalltear') ? 'controlled' : G.flag('shalltear.killed') || G.flag('shalltear.repelled') ? 'killed' : null),
    alt(G, present, why) {
      if (why === 'controlled') {
        G.chronicle('The Black Scripture goes through the hills and finds no vampire. Another hand has the Downfall of Castle and Country, and Shalltear Bloodfallen is already under it.', 'tob', { spoiler: true });
        return 'Shalltear Bloodfallen was already under your control: the Black Scripture never found her, and there was no vampire to hunt.';
      }
      G.chronicle('Shalltear Bloodfallen does not come back from the hills: she was killed at the hillside cave. The Black Scripture finds nothing to find, and the Tomb is very quiet.', 'tob', { spoiler: true });
      return 'You killed Shalltear at the hillside cave: the Black Scripture never found her, there was no vampire to hunt, and Nazarick knows who did it.';
    },
    run(G) { G.setFlag('tob.clearing', 1); G.chronicle('Shalltear Bloodfallen falls under mind control from a World Item wielded by the Black Scripture.', 'tob', { spoiler: true }); } },
  { id: 'vampire_hunt', t: at(13, 9), after: ['world_item'], needs: (G) => (outcome(G.S, 'world_item') !== 'story' ? 'no_vampire' : null), alt: () => null, run(G) {
    G.rumor('vampire_hunt', 'the guild is sending Kralgra, Rainbow and Heavenly Wolf with Momon to hunt a vampire in the northern forest.', 'erantel', { delay: 0 });
    for (const t of ['kralgra', 'rainbow', 'heavenwolf', 'darkwarrior']) G.team(t, { status: 'quest' });
    for (const id of ['igvarge', 'moknach', 'belliba', 'momon', 'nabe']) G.npcSet(id, { away: true });
  } },
  { id: 'igvarge', t: at(13, 20), after: ['vampire_hunt'], needs: (G) => (outcome(G.S, 'vampire_hunt') !== 'story' ? 'no_vampire' : !alive(G, 'igvarge') ? 'dead' : null), alt: () => null, run(G) {
    G.npcDie('igvarge', 'Killed by the vampire in the northern forest');
    G.team('kralgra', { alive: false });
    G.chronicle('Igvarge of Kralgra rushes ahead to claim glory and is killed by Shalltear.', 'tob');
  } },
  { id: DUEL_EVENT, label: 'Ainz versus Shalltear', cinematic: 'shalltear_duel', cine: DUEL_EVENT, t: at(14, 22), where: { ...SCAR, r: 220 }, after: ['world_item'], needs: (G) => (outcome(G.S, 'world_item') !== 'story' ? 'no_vampire' : null), alt: () => null, run(G) {
    G.setFlag('tob.scar', 1); // the clearing it burned into the forest (world/structures.js tobScarPlan)
    const seen = !!G.S.cine?.vars?.[DUEL_EVENT]?.seen;
    if (G.S.outcomes?.[DUEL_EVENT]) G.S.outcomes[DUEL_EVENT].seen = seen;
    G.chronicle('Ainz Ooal Gown defeats his mind-controlled Floor Guardian Shalltear in the northern forest and resurrects her.', 'tob', { seen, spoiler: !seen });
    G.setFlag('guardians.armed', 1); // (rpg/nazarick.js armed)
    G.chronicle('A World Item took Shalltear Bloodfallen\'s mind, and it could be anyone\'s next. Ainz Ooal Gown opens the Treasury of Nazarick and puts the guild\'s own World Items in his Floor Guardians\' hands. No World Item can touch whoever bears one.', 'nazarick', { spoiler: true });
    G.rumor('lights', 'people on the north road saw the sky over the forest light up like day, again and again, all night.', 'carne');
  } },
  { id: 'adamantite', t: at(15, 12), after: ['god_battle'], needs: (G) => (outcome(G.S, 'god_battle') !== 'story' ? 'no_vampire' : null), alt: () => null, run(G) {
    for (const id of ['moknach', 'belliba', 'momon', 'nabe']) G.npcSet(id, { away: false });
    for (const t of ['rainbow', 'heavenwolf']) G.team(t, { status: 'town' });
    G.team('darkwarrior', { rank: 'adamantite', status: 'town', fame: 900 });
    G.rumor('momon_adamantite', 'Momon slew a vampire that killed Igvarge of Kralgra. E-Rantel finally has an adamantite team: "Darkness".', 'erantel');
    G.chronicle('Momon reports the vampire destroyed and is promoted to adamantite, the highest rank.', 'erantel');
  } },
  // Zaryusu Shasha at the Dragon Tusk (volume 4): Zenberu Gugu will bring his tribe into the alliance only if Zaryusu
  // beats him one on one, and he does, with Frost Pain's cold. Watched (game/lakeduel.js), it is a real fight that
  // either can win; lost, the Dragon Tusk keep to their own marsh (this game's). The day and hour are this game's.
  { id: 'zaryusu_duel', label: 'Zaryusu and Zenberu at the Dragon Tusk', t: at(31, 15), where: P('dragontusk', 60), scene: 'zaryusu_duel',
    who: ['zaryusu'], wait: 36, hinge: 'Zaryusu Shasha alive and free to go to the Dragon Tusk, Zenberu Gugu their chief, and Zaryusu winning',
    needs: (G) => (lakeEmpty(G) ? 'lake_empty' : !alive(G, 'zaryusu') ? 'no_zaryusu' : joined(G, 'zaryusu') ? 'with_you' : !alive(G, 'zenberu') || withYou(G, 'zenberu') || G.S.npcs.zenberu?.guildNPC ? 'no_zenberu'
      : G.flag('zaryusu.duel_lost') ? 'lost' : null),
    alt(G, present, why) {
      if (why === 'lake_empty') {
        G.chronicle('Nobody goes to the Dragon Tusk to ask for an alliance: there is hardly anyone left on the Great Lake to ask, or to ask for.', 'dragontusk', { seen: present });
        return 'The lake\'s tribes were already dead or gone: there was no alliance to make.';
      }
      if (why === 'no_zenberu') {
        G.setFlag('dragontusk.allied', 1);
        G.chronicle('Zaryusu Shasha comes to the Dragon Tusk to ask them into the alliance against the dead. Their chief Zenberu Gugu is gone from the lake, and there is nobody to fight him for it: the Dragon Tusk hear him out and join.', 'dragontusk', { seen: present });
        return 'Zenberu Gugu was gone from the lake: nobody fought Zaryusu at the Dragon Tusk, and they joined the alliance on his word.';
      }
      G.setFlag('dragontusk.apart', 1);
      if (why === 'lost') {
        sore(G, 'zenberu');
        G.chronicle('At the Dragon Tusk, Zaryusu Shasha takes Zenberu Gugu\'s challenge to single combat and loses. The Dragon Tusk keep to their own marsh.', 'dragontusk', { seen: present });
        G.rumor('zaryusu_duel', 'the chief of the Dragon Tusk beat the Green Claw\'s traveller with the cold sword, fist against blade. The Dragon Tusk will fight nobody\'s war but their own.', 'greenclaw', { slow: 1.5 });
        return 'Zaryusu Shasha lost his single combat with Zenberu Gugu: the Dragon Tusk stayed out of the alliance.';
      }
      G.chronicle(`Nobody comes to the Dragon Tusk to ask them into an alliance: ${why === 'no_zaryusu' ? 'Zaryusu Shasha is dead' : 'Zaryusu Shasha is away'}. They keep to their own marsh.`, 'dragontusk', { seen: present });
      return `${why === 'no_zaryusu' ? 'Zaryusu Shasha was dead' : 'Zaryusu Shasha was away with you'}: nobody went to the Dragon Tusk, and Zenberu Gugu never fought him.`;
    },
    run(G, present) {
      G.setFlag('dragontusk.allied', 1);
      sore(G, 'zenberu');
      G.chronicle('At the Dragon Tusk, Zenberu Gugu will join the alliance only if Zaryusu Shasha beats him one on one. Zaryusu, the weaker of the two, wins with Frost Pain\'s cold; Zenberu yields with a laugh, and the Dragon Tusk join the alliance.', 'dragontusk', { seen: present });
      G.rumor('zaryusu_duel', 'the Green Claw\'s traveller beat the chief of the Dragon Tusk in single combat. Froze him, they say, with that sword of his. Now the Dragon Tusk fight beside the Green Claw.', 'greenclaw', { slow: 1.5 });
    } },
  { id: 'lizard_first', label: 'The first army at the lake', t: at(33, 7), where: P('greenclaw', 80), scene: 'lizard_defense', altScene: { no_zaryusu: 'lizard_defense', with_you: 'lizard_defense', no_dragontusk: 'lizard_defense' },
    who: ['zaryusu'], wait: 72, hinge: 'Zaryusu Shasha alive, and at the lake to unite the five tribes',
    needs: (G) => (lakeEmpty(G) ? 'lake_empty' : !alive(G, 'zaryusu') ? 'no_zaryusu' : joined(G, 'zaryusu') ? 'with_you' : G.flag('dragontusk.apart') ? 'no_dragontusk' : null),
    alt(G, present, why) {
      if (why === 'lake_empty') {
        emptyLake(G, present, 'An undead army led by an elder lich marches on the lizardmen of the Great Lake, and finds their villages empty: the tribes are dead, or gone. Its commander waits among the huts for orders, and the army turns back west.');
        return 'The lake\'s tribes were dead or gone before the first army came: it found nobody to fight.';
      }
      // Zaryusu lost to Zenberu (zaryusu_duel): four tribes stand together, and the Dragon Tusk alone
      if (why === 'no_dragontusk') {
        G.setFlag('lizardmen.dragontusk_alone', 1);
        G.chronicle('An undead army led by an elder lich marches on the lizardmen. Zaryusu Shasha unites four of the tribes against it; the Dragon Tusk, who would not join, hold their own marsh alone. The dead are broken, but the Dragon Tusk lose many of their warriors.', 'greenclaw', { seen: present });
        G.rumor('lizard_war1', 'the lizardmen in the great lake fought off an army of undead. The Dragon Tusk fought apart from the rest, and paid for it.', 'greenclaw', { slow: 1.5 });
        return 'Zaryusu Shasha had lost to Zenberu Gugu: the Dragon Tusk fought the first army alone, and lost many more.';
      }
      G.setFlag('lizardmen.divided', 1);
      G.chronicle(`An undead army led by an elder lich marches on the lizardmen. ${why === 'no_zaryusu' ? 'Zaryusu Shasha is dead' : 'Zaryusu Shasha is away'}, and nobody unites the five tribes: each holds its own marsh. They break the army, but at a far heavier cost.`, 'greenclaw', { seen: present });
      G.rumor('lizard_war1', 'the lizardmen in the great lake fought off an army of undead, tribe by tribe. Many died.', 'greenclaw', { slow: 1.5 });
      G.factionRep('lizardmen', -5);
      return `${why === 'no_zaryusu' ? 'Zaryusu Shasha was dead' : 'Zaryusu Shasha was away with you'}: the five tribes fought the first army divided, and lost many more.`;
    },
    run(G, present) {
    G.chronicle('An undead army led by an elder lich marches on the lizardmen. The five tribes, united by Zaryusu Shasha, destroy it in the marshes.', 'greenclaw', { seen: present });
    G.rumor('lizard_war1', 'the lizardmen in the great lake fought off an army of undead.', 'greenclaw', { slow: 1.5 });
  } },
  { id: 'lizard_second', label: 'Cocytus at the lake', t: at(36, 10), where: P('greenclaw', 80), scene: 'cocytus', altScene: { no_zaryusu: 'cocytus', with_you: 'cocytus' }, after: ['lizard_first'],
    who: ['zaryusu'], wait: 72, hinge: 'Zaryusu Shasha among the champions (the tribes submit either way)',
    needs: (G) => (lakeEmpty(G) ? 'lake_empty' : G.flag('mind.cocytus') ? 'controlled' : !alive(G, 'zaryusu') ? 'no_zaryusu' : joined(G, 'zaryusu') ? 'with_you' : null),
    alt(G, present, why) {
      // Cocytus is under your control (rpg/mind.js): the Tomb sends no champion, only its terms, and enough dead to make them plain
      if (why === 'controlled') {
        G.setFlag('lizardmen.subjugated', 1);
        G.chronicle('No Floor Guardian comes to the Great Lake. An army of the dead stands round it at dawn, in rows, and a skeleton in a good robe reads out terms. The tribes have buried enough of their own: they submit to Ainz Ooal Gown without another blow.', 'greenclaw', { seen: present });
        G.rumor('lizard_war2', 'the lizardmen of the great lake now serve some undead king.', 'greenclaw', { slow: 2 });
        G.factionRep('lizardmen', 0);
        return 'Cocytus was under your control: the lake\'s champions never fought him, and the tribes submitted to the Tomb\'s army without a battle.';
      }
      if (why === 'lake_empty') {
        emptyLake(G, present, 'The Floor Guardian Cocytus comes to the Great Lake to take its tribes, and finds an empty marsh. There is nobody to fight and nobody to submit. In the Great Tomb of Nazarick, they want to know who got there first.');
        G.setFlag('nazarick.lake_asked', 1);
        if (G.flag('lake.killer')) NZ.addHeat(G.S, 30);
        return 'Cocytus found the lake empty: somebody got there first, and Nazarick wants to know who.';
      }
      lizardsSubmit(G, present, why === 'no_zaryusu' ? 'There is no Zaryusu Shasha for him to raise as a show of mercy.' : 'Zaryusu Shasha, away with you, is not among the champions.');
      return why === 'no_zaryusu' ? 'Zaryusu Shasha was already dead: there was no champion for Ainz Ooal Gown to raise.' : 'Zaryusu Shasha was away with you, and did not face Cocytus.';
    },
    run(G, present) { lizardsSubmit(G, present, 'Ainz Ooal Gown resurrects Zaryusu Shasha as a show of mercy.'); } },
  // Brain, Climb and Sebas break into an Eight Fingers brothel in the royal capital (volume 5). With Brain in your
  // party he asks you to come: be in the capital that night and you go in with them.
  { id: 'brain_raid', label: 'The raid on the Eight Fingers\' brothel', t: at(57, 21), abroad: 'capital', scene: 'brain_raid', altScene: { with_you: 'brain_raid' },
    hinge: 'Brain Unglaus in the capital with Gazef (if he travels with you, only if you go there with him)',
    needs: (G) => (G.flag('brain.dead') ? 'no_brain' : withYou(G, 'brain') ? 'with_you' : null),
    alt(G, present, why) {
      if (why === 'with_you' && present) {
        const went = G.flag('raid.joined');
        G.chronicle(`In the royal capital, Sebas Tian, the young soldier Climb${went ? ', Brain Unglaus and you' : ' and Brain Unglaus'} break into one of the Eight Fingers\' brothels and free the women held there.`, 'kingdom', { seen: true });
        return went ? 'You went into the Eight Fingers\' brothel with Brain, Climb and Sebas.' : 'Brain Unglaus went into the Eight Fingers\' brothel with Climb and Sebas, from your side; you stayed out of it.';
      }
      G.chronicle('In the royal capital, Sebas Tian and the young soldier Climb break into one of the Eight Fingers\' brothels by themselves.', 'kingdom', { spoiler: true });
      return why === 'with_you' ? 'Brain Unglaus was travelling with you, not in the capital: Climb and Sebas raided the brothel without him.' : 'Brain Unglaus was dead: Climb and Sebas raided the brothel without him.';
    },
    run(G, present) {
      if (present && G.flag('raid.joined')) { G.chronicle('In the royal capital, Sebas Tian, the young soldier Climb, Brain Unglaus and you break into one of the Eight Fingers\' brothels and free the women held there.', 'kingdom', { seen: true }); return; }
      if (brainGuild(G)) G.journal?.('Brain Unglaus sends word from the royal capital: he and a boy called Climb went into an Eight Fingers brothel with an old butler who fought like nothing he has ever seen.', true);
      G.chronicle('In the royal capital, Sebas Tian, the young soldier Climb and Brain Unglaus break into one of the Eight Fingers\' brothels and free the women held there.', 'kingdom', { spoiler: true });
    } },
  // The Six Arms night (volume 6): the Eight Fingers took the girl Tuare from Sebas's house to bait him, and he goes to
  // their compound in the Warehouse District with Brain Unglaus, Climb and the thief Lockmeier. Sebas kills the four of
  // Six Arms waiting for him in the warehouse; Succulent, wearing Tuare's face, is beaten by Climb and Lockmeier while
  // Zero faces Brain; then Sebas walks out with Tuare and kills Zero with one blow. (That it is the same night as the
  // brothel raid, an hour after it, and the place and times, are this game's.) In the capital you can be there
  // (game/scenes.js s_six_arms, sim/live_events.js six_arms).
  { id: 'six_arms', label: 'Six Arms and Tuare', t: at(57, 21 + 40 / 60), abroad: 'capital', where: { x: 122, z: 203, r: 40 }, scene: 'six_arms', altScene: { no_brain: 'six_arms' }, after: ['brain_raid'],
    hinge: 'Brain Unglaus in the capital with Sebas and Climb (if he travels with you, only if you are there with him)',
    needs: (G) => (G.flag('brain.dead') ? 'no_brain' : withYou(G, 'brain') && G.S.abroad?.region !== 'capital' ? 'with_you' : null),
    alt(G, present, why) {
      sixArmsFall(G, present, false);
      return why === 'with_you' ? 'Brain Unglaus was travelling with you, not in the capital: Climb and Lockmeier faced Six Arms without him.' : 'Brain Unglaus was dead: Climb and Lockmeier faced Six Arms without him.';
    },
    run(G, present) {
      if (!present && brainGuild(G)) G.journal?.('Brain Unglaus sends word from the royal capital: the Eight Fingers took a girl the old butler had saved, and he and Climb went with him to get her back. "I stood in front of their leader and could not see a way to win. The old man walked out with the girl and killed him with one kick."', true);
      sixArmsFall(G, present, true);
    } },
  // The night of the raids (volume 6): on Princess Renner's plan, the nobles' men and Blue Rose strike eight houses of
  // the Eight Fingers at once, and find most of them already broken open and emptied (by the Tomb's demons, for
  // Demiurge's "Gehenna"). In the capital you are asked to come (game/scenes.js s_eight_houses). (The raid is the
  // books'; that it is at ten, and which houses, are this game's.)
  { id: 'eight_houses', label: 'The raid on the eight houses', t: at(57, 22), abroad: 'capital', scene: 'eight_houses', after: ['six_arms'],
    run(G, present) {
      const went = present && G.flag('houses.joined');
      G.chronicle(`On Princess Renner's word, the nobles' men and Blue Rose raid eight houses of the Eight Fingers in the royal capital at once${went ? ', and you with them' : ''}. Most are found already broken open and emptied, their guards dead.`, 'kingdom', went ? { seen: true } : { spoiler: true });
    } },
  // At one of the houses Gagaran and Tia meet Entoma of the Pleiades; Evileye comes to them; then Jaldabaoth comes for
  // his maid and kills Gagaran and Tia with one spell, and Momon arrives and fights him off (the books). Go with the
  // two and you can change that (game/scenes.js hellfire): pull them out of the flame, or take it yourself.
  { id: 'hellfire', label: 'Jaldabaoth at the house', t: at(57, 22.75), abroad: 'capital', after: ['eight_houses'],
    hinge: 'Gagaran and Tia killed by Jaldabaoth (unless you get them out of his fire)',
    needs: (G) => (G.flag('bluerose.saved') ? 'saved' : null),
    alt(G) {
      G.chronicle('At an Eight Fingers house in the royal capital, a maid in an insect mask, Evileye of Blue Rose, and then the demon Jaldabaoth himself. You pulled Gagaran and Tia out of his fire, and Momon of E-Rantel came and drove him off.', 'kingdom', { seen: true });
      return 'You got Gagaran and Tia out of Jaldabaoth\'s Hellfire Wall: they did not die that night.';
    },
    run(G) {
      const seen = !!G.flag('hellfire.seen');
      G.chronicle('At an Eight Fingers house in the royal capital, Gagaran and Tia of Blue Rose fight a maid in an insect mask (Entoma, of the Pleiades). Evileye comes to their aid; then the demon Jaldabaoth appears, and kills Gagaran and Tia with one spell. Momon of E-Rantel arrives and fights him, and he withdraws.', 'kingdom', seen ? { seen: true } : { spoiler: true });
    } },
  { id: 'capital_riot', t: at(58, 0), run(G) {
    G.rumor('jaldabaoth', 'fires and riots in the royal capital: a demon emperor called Jaldabaoth attacked, and demons walked the streets behind a wall of flame.', 'erantel', { offmap: true });
    G.chronicle('In the royal capital, "Jaldabaoth" (Demiurge in disguise) stages a demon attack to steal goods and people. Momon and the adamantite team Blue Rose "drive him off".', 'kingdom', { spoiler: true });
    G.nation('kingdom', { stability: -6, economy: -4 });
    // a block of the merchant district burns to the shells (world/reestize.js FIRE); its families shelter in the temple
    G.setFlag('capital.fire', 1);
    // in the capital that night you live through it in the streets (game/riot.js); this is for anyone who did not
    if (G.S.abroad?.region === 'capital' && !G.S.riot?.started) G.journal('Fire in the merchant district! Smoke over the rooftops, screaming in the streets, and things with wings in the smoke. By dawn a whole block east of the plaza is burned to the shells.', true);
  } },
  // Gagaran and Tia of Blue Rose were killed by Jaldabaoth that night and raised by Lakyus, weaker for it (the books;
  // that it is within the hour, and how much weaker, are this game's: game.js settleCanon takes five levels from each,
  // once). Raised, they sit out the rest of the night behind the line (game/riot.js); alive, they stand on it.
  { id: 'bluerose_raised', t: at(57, 23.25), after: ['hellfire'],
    needs: (G) => (G.flag('bluerose.saved') ? 'saved' : null),
    alt() { return 'Gagaran and Tia did not die, and Lakyus had nobody to raise.'; },
    run(G) {
      G.setFlag('bluerose.raised', 1);
      G.chronicle('Gagaran and Tia of Blue Rose, killed by Jaldabaoth, are raised from the dead by their leader, Lakyus. They come back weaker than they were.', 'kingdom', { spoiler: true });
    } },
  { id: 'capital_rebuilt', t: at(110, 0), run(G) {
    G.setFlag('capital.rebuilt', 1);
    G.rumor('capital_rebuilt', 'they\'ve rebuilt the burned streets in the capital, new houses where the demons\' fire went through. The nobles paid for it, and made sure everyone knew.', 'erantel', { offmap: true });
  } },
  { id: 'momon_hero', t: at(60, 0), run(G) {
    // you fought Jaldabaoth yourself in the capital's streets, and he withdrew from you (game/riot.js): the story still
    // makes Momon the hero of that night, for the demons he cut down, but the rumour has two names in it
    if (G.flag('jaldabaoth.beaten')) G.rumor('momon_capital', `the demon Jaldabaoth withdrew from the capital after ${G.S.player.name} fought him in the street, and Momon of E-Rantel cut his demons down. The guild talks of nothing else.`, 'erantel', { offmap: true });
    else G.rumor('momon_capital', 'Momon of E-Rantel fought the demon Jaldabaoth in the capital and drove him away. He\'s the Kingdom\'s greatest hero now.', 'erantel', { offmap: true });
    // no vampire to slay made him adamantite in a fortnight; the capital does it now
    if (G.S.teams.darkwarrior && G.S.teams.darkwarrior.rank !== 'adamantite') {
      G.team('darkwarrior', { rank: 'adamantite', fame: 900 });
      G.chronicle('After the night of the demons in the capital, the guild makes Momon\'s team "Darkness" adamantite.', 'erantel');
    }
  } },
  // The workers' raid on the Tomb (the story's volume 7): a noble of the Empire hires teams of workers to explore a
  // tomb newly found in the Kingdom; they go in, and none come out. Foresight are one of the teams, and in the story
  // they die there with the rest. The days are this game's; so are the ways out of it: hiring them away
  // (game/game.js hireForesight) or talking them out of it the morning they set out; standing with them against the
  // master of the Tomb in the Amphitheatre, and beating him; or, if you serve him, turning every team back at his doors,
  // or bargaining with him for the four (game/scenes.js s_workers_leave and s_workers_raid, game/raid.js). Saved in any
  // of the last three ways, they ask to join your guild (game/owed.js). What the four do after is this game's too.
  { id: 'workers_offer', t: at(88, 10), run(G) {
    G.setFlag('workers.offer', 1);
    G.rumor('workers_offer', 'a noble of the Empire is hiring workers, several teams of them, to explore a tomb nobody has explored in the Kingdom. He pays in gold, up front.', 'waystation', { offmap: true });
    if (G.S.abroad?.region === 'arwintar' || G.S.npcs.hekkeran?.met) G.journal?.('Word from Arwintar: a noble is hiring worker teams for a tomb in the Kingdom, and Foresight have taken the job. Arche has told the others it is her last.', true);
  } },
  // the morning they set out, outside the Singing Apple Pavilion (sim/live_events.js workers_leave)
  { id: 'workers_leave', label: 'The workers set out from Arwintar', t: at(95, 6), abroad: 'arwintar', where: { x: 152, z: 124, r: 40 }, scene: 'workers_leave',
    hinge: 'Foresight on the tomb job (unless you hired them away, or talked them out of it that morning)',
    needs: (G) => (G.flag('foresight.hired') ? 'hired' : G.flag('foresight.stopped') ? 'stopped' : null),
    alt(G, present, why) {
      G.chronicle(`Several teams of workers ride out of Arwintar for the tomb in the Kingdom. Foresight are not among them: ${why === 'hired' ? 'they are on a job of yours' : 'they listened to you, and stayed'}.`, 'arwintar', present ? { seen: true } : {});
      return why === 'hired' ? 'You hired Foresight away from the noble\'s tomb job.' : 'You talked Foresight out of the tomb job on the morning the workers set out.';
    },
    run(G) {
      for (const id of FORESIGHT) G.npcSet(id, { away: true });
      G.setFlag('foresight.gone', 1);
      G.chronicle(`Several teams of workers ride out of Arwintar for the tomb in the Kingdom, Foresight among them${G.flag('workers.joined') ? ', and you with them' : ''}.`, 'arwintar');
    } },
  // the night they go in (sim/live_events.js workers_raid): at the mausoleum's doors on the grassland
  // Without Foresight (hired away, or talked out of it) the night still goes ahead, and you can be there for it.
  // The doors stand open until half past one (late): come up to them before then and you can still follow the workers
  // down, or, as the Tomb's guest that night, watch from the box (game/tomb.js raidInvite). (This game's.)
  { id: 'workers_raid', label: 'The workers in the Tomb', t: at(99, 22), late: 3.5, where: { x: 240, z: 640, r: 60 }, scene: 'workers_raid',
    altScene: { hired: 'workers_raid', stopped: 'workers_raid' },
    hinge: 'Foresight on the tomb job, unless you hired them away, talked them out of it, turned them back at the doors, or saved them from the Tomb\'s master',
    // (arche: only an old save, where you could ask the Tomb's master for her alone)
    needs: (G) => (G.flag('workers.turned') ? 'turned' : G.flag('foresight.hired') ? 'hired' : G.flag('foresight.stopped') ? 'stopped' : G.flag('workers.spared') ? 'spared' : G.flag('arche.spared') ? 'arche' : null),
    alt(G, present, why) {
      if (why === 'turned') {
        G.chronicle('The workers the noble hired come to the doors of the Great Tomb of Nazarick, and are turned back there by one who serves it. Nobody goes in, and all of them live.', 'nazarick', { seen: present });
        return 'You turned the workers back at the doors of the Great Tomb of Nazarick, and none of them went in.';
      }
      const others = teamsOut(G);
      if (why === 'hired' || why === 'stopped') {
        G.chronicle(`The workers the noble hired go down into the Great Tomb of Nazarick. ${others.length ? `Of all of them, only ${comeOut(others)}, and ${others.length === 1 && !/ and /.test(others[0]) ? 'he does' : 'they do'} not remember how.` : 'None of them come out.'} Foresight were not with them.`, 'nazarick', others.length ? { seen: present } : { spoiler: true });
        return why === 'hired' ? 'You hired Foresight away from the job: the other teams went into the Tomb without them.' : 'You talked Foresight out of the job: the other teams went into the Tomb without them.';
      }
      G.setFlag('foresight.lost', why === 'arche' ? 1 : 0);
      if (why === 'arche') for (const id of ['hekkeran', 'imina', 'roberdyck']) if (G.S.npcs[id] && !G.S.npcs[id].guildNPC) G.npcDie(id, 'Went into the Great Tomb of Nazarick with the other workers, and never came out');
      if (why === 'spared') {
        G.chronicle(`The workers the noble hired go down into the Great Tomb of Nazarick. Foresight come out of it alive, all four of them, because of you, and they remember it.${others.length ? ` So ${others.length === 1 && !/ and /.test(others[0]) ? 'does' : 'do'} ${andList(others)}, who ${others.length === 1 && !/ and /.test(others[0]) ? 'does' : 'do'} not.` : ' None of the others do.'}`, 'nazarick', { seen: present });
        return 'You saved Foresight from the master of the Great Tomb of Nazarick, and he let them go.';
      }
      G.chronicle(`The workers the noble hired go down into the Great Tomb of Nazarick. Of all of them, only ${comeOut([...others, 'Arche Eeb Rile Furt of Foresight'])}, and ${others.length ? 'they do' : 'she does'} not remember how.`, 'nazarick', { seen: present });
      return 'Arche of Foresight came out of the Great Tomb of Nazarick alive, because you asked its master for her.';
    },
    run(G, present) {
      G.setFlag('foresight.lost', 1);
      for (const id of FORESIGHT) if (G.S.npcs[id] && !G.S.npcs[id].guildNPC) G.npcDie(id, 'Went into the Great Tomb of Nazarick with the other workers, and never came out');
      const others = teamsOut(G);
      G.chronicle(`The workers the noble hired go down into the Great Tomb of Nazarick, Foresight among them. ${others.length ? `Of all of them, only ${comeOut(others)}, and ${others.length === 1 && !/ and /.test(others[0]) ? 'he does' : 'they do'} not remember how.` : 'None of them come out.'}`, 'nazarick', present && (G.flag('workers.seen') || others.length) ? { seen: true } : { spoiler: true });
    } },
  // Dragon Hunt, who stayed on the grass (sim/live_events.js workers_raid, game/dragonhunt.js): if nobody saw them
  // through it, they died there, as in the story
  { id: 'workers_surface', t: at(100, 2), run(G) {
    if (G.flag('workers.turned')) return G.chronicle('The worker teams who were turned back at the doors of the Great Tomb of Nazarick ride home to Arwintar, and hand back what is left of the noble\'s advance.', 'arwintar', { seen: true });
    if (G.flag('dragonhunt.saved')) return G.chronicle('Parpatra Ogrion\'s Dragon Hunt, who stayed on the grass outside the Tomb the night the workers went in, come home to Arwintar. Nobody who went down the stair came back with them.', 'arwintar', { seen: true });
    G.setFlag('dragonhunt.lost', 1);
    G.chronicle('Parpatra Ogrion\'s Dragon Hunt, who stayed on the grass outside the Tomb the night the workers went in, are never seen again either.', 'nazarick', G.flag('dragonhunt.seen') ? { seen: true } : { spoiler: true });
  } },
  { id: 'workers_back', t: at(101, 12), run(G) {
    const how = outcome(G.S, 'workers_raid'), kept = G.flag('foresight.hired') ? 'hired' : G.flag('foresight.stopped') ? 'stopped' : null;
    if (!kept && how !== 'spared' && how !== 'arche' && how !== 'turned') return;
    G.setFlag('foresight.saved', 1);
    // home to Arwintar, but for any of them who are of your guild already
    const back = (how === 'arche' && !kept ? ['arche'] : FORESIGHT).filter((id) => !G.S.npcs[id]?.guildNPC && !withYou(G, id));
    for (const id of back) G.npcSet(id, { away: false });
    if (!back.length) return;
    const others = [...teamsOut(G), ...(G.flag('dragonhunt.saved') ? ['Dragon Hunt, who never went in'] : [])];
    const rest = others.length ? `Of the other teams, only ${andList(others)} came back.` : null;
    const owe = G.flag('foresight.owe') ? ' They have not forgotten what they owe you.' : '';
    const text = how === 'turned' ? {
      hired: 'Foresight are back at the Singing Apple Pavilion in Arwintar from the job you paid them for. They have heard that the other teams were turned back at the door of the noble\'s tomb, and rode home poorer.',
      stopped: 'Foresight are still at the Singing Apple Pavilion in Arwintar. The other teams are back from the noble\'s tomb job with nothing to show for it: somebody turned them back at the door.',
      turned: `Foresight are back at the Singing Apple Pavilion in Arwintar with the other teams, all of them alive and most of them poorer.${owe}`,
    }[kept || how] : {
      hired: `Foresight are back at the Singing Apple Pavilion in Arwintar from the job you paid them for. ${rest ? `They have heard about the noble's tomb job. ${rest}` : 'They have heard that none of the teams who took the noble\'s tomb job came back.'}`,
      stopped: `Foresight are still at the Singing Apple Pavilion in Arwintar. ${rest ? `Word has come back from the Kingdom about the noble's tomb job. ${rest}` : 'Word has come back from the Kingdom: none of the teams who took the noble\'s tomb job came out of it.'} Hekkeran has stopped joking about the money they turned down.`,
      spared: `Foresight are back at the Singing Apple Pavilion in Arwintar, with their gear and their lives.${owe} ${rest || 'None of the other teams came back.'}`,
      arche: `Arche Eeb Rile Furt is back at the Singing Apple Pavilion in Arwintar, alone. She woke on the grass in the Kingdom and walked home, and does not know where the other three are, or what happened to her. ${rest || 'Nobody else who went to the tomb came back.'}`,
    }[kept || how];
    G.journal?.(text, true);
  } },
  // Nazarick's answer to the workers the Empire sent into its tomb (the books, volume 7): the dark elves Aura and Mare
  // come to the Imperial Palace in Arwintar on a dragon and name themselves of the Great Tomb of Nazarick, and Mare
  // alone kills many of the Empire's soldiers, the Imperial Knight Nazami Enec among them. The day and the hour are
  // this game's. (game/pghouse.js: the Four Imperial Knights are three after it.)
  { id: 'palace_visit', t: at(103, 11), after: ['workers_raid'], run(G) {
    G.setFlag('nazami.dead', 1);
    G.nation('empire', { military: -4, stability: -5 });
    G.chronicle(`Two dark elf children, Aura and Mare, come down on the Imperial Palace in Arwintar on the back of a dragon and name themselves of the Great Tomb of Nazarick, in answer for the workers the Empire sent ${G.flag('workers.turned') ? 'to its doors' : 'into it'}. Mare alone kills many of the palace\'s soldiers, and Nazami Enec of the Four Imperial Knights among them.`, 'arwintar', { id: 'palace_visit', spoiler: true });
    G.rumor('palace_visit', 'something came down on the Imperial Palace in Arwintar out of the sky. A dragon, they say, and two children on its back, and half the palace guard is dead. One of the Four Imperial Knights too.', 'erantel', { offmap: true, delay: 3 });
    newsAbroad(G, 'arwintar', 'palace_visit');
  } },
  { id: 'ultimatum', t: at(140, 0), run(G) {
    G.rumor('ultimatum', 'the Empire will march on the Katze Plains this autumn as always — but this year it claims an ally: a magic caster king named Ainz Ooal Gown, who says E-Rantel is rightfully his.', 'erantel', { offmap: true });
    G.relation('kingdom|empire', -15);
    G.chronicle('Emperor Jircniv, after visiting Nazarick, declares that E-Rantel belongs to his ally Ainz Ooal Gown and demands the Kingdom hand it over.', 'empire');
  } },
  { id: 'muster', t: at(150, 8), run(G) {
    G.setFlag('katze.camp', 1);
    if (alive(G, 'gazef')) G.npcSet('gazef', { away: true }); // to the Katze Plains, at the head of the levies
    if (brainGuild(G) && !withYou(G, 'brain') && alive(G, 'gazef')) { G.npcSet('brain', { away: true }); G.setFlag('brain.away', 'katze'); G.journal?.('Brain Unglaus leaves the guild for the Katze Plains: he means to stand beside Gazef Stronoff. He will be back after the battle, if he lives.', true); }
    G.chronicle('The Kingdom musters some 240,000 conscripts at the Katze Plains.', 'katze');
    G.rumor('muster', 'every village had to send men to the Katze Plains. Two hundred thousand of them, or more.', 'erantel');
    G.careerEvent?.('muster');
  } },
  // The Third Battle of Carne Village (volume 9). While the Kingdom's army gathers, Prince Barbro takes some five
  // thousand men to Carne to seize it from the Sorcerer King. When they close round the village, Enri Emmot blows the
  // second Horn of the Goblin General; because she has led her goblins since the first, it calls an army of goblins (its
  // heavy infantry, beast riders, archers, mages, clerics, assassins and Redcaps, under a strategist), and the army
  // routs the prince's men. The Redcaps cut down those who run; Lupusregina Beta takes the prince. The day and the hour
  // are this game's, and so is what happens when it goes another way: with no Enri, or an Enri who never blew the first
  // horn (whose horn calls only the troop she should have had), Carne has the villagers, and you, if you are there
  // (game/scenes.js s_carne_third: hold the south gate, and Carne stands; lose, or be elsewhere, and it is sacked).
  { id: 'carne_third', label: 'The Third Battle of Carne Village', t: at(155, 10), where: P('carne', 90), scene: 'carne_third', altScene: { no_enri: 'carne_third', no_troop: 'carne_third' },
    who: ['enri'], wait: 72, hinge: 'Enri Emmot alive, at home in Carne, and her goblins with her (months of leading them are what make the second horn call an army)',
    needs: (G) => (!alive(G, 'enri') ? 'no_enri' : withYou(G, 'enri') ? 'with_you' : !G.flag('carne.goblins') ? 'no_troop' : null),
    alt(G, present, why) {
      G.setFlag('carne.third', 1);
      if (why === 'no_troop') { // her first horn, at last: a troop, months late
        G.setFlag('carne.goblins', 1);
        for (let i = 0; i < 4; i++) G.npcSet('carne_goblin_' + i, { away: false });
      }
      const held = !!G.flag('carne.held');
      if (held) {
        G.chronicle(`Prince Barbro's soldiers are beaten off at the south gate of Carne Village by its villagers${why === 'no_troop' ? ', a troop of goblins,' : ''} and ${G.S.player.name}. The prince turns his army back toward E-Rantel.`, 'carne', { seen: present });
        G.rumor('carne_third', 'a prince of the Kingdom marched on Carne with thousands of men, and a village of farmers sent him home again.', 'carne');
      } else {
        G.setFlag('carne.sacked', 1);
        G.chronicle('Prince Barbro\'s soldiers break into Carne Village. They take its stores and its livestock, burn what they cannot carry, and march back toward E-Rantel with nothing the Sorcerer King will miss.', 'carne', { seen: present, spoiler: true });
        G.rumor('carne_third', 'the prince\'s men sacked Carne. They say there were no goblins there to stop them this time.', 'carne');
      }
      const how = { no_enri: 'Enri Emmot was dead: nobody blew the second horn', with_you: 'Enri Emmot was away with you: nobody blew the second horn', no_troop: 'Enri Emmot had never led her goblins: her horn called a troop, not an army' }[why];
      return `${how}. ${held ? 'Carne held the gate all the same.' : 'Prince Barbro\'s men sacked Carne.'}`;
    },
    run(G, present) {
      G.setFlag('carne.third', 1); G.setFlag('carne.goblin_army', 1); G.setFlag('barbro.dead', 1);
      for (let i = 4; i < 7; i++) G.npcSet('carne_goblin_' + i, { away: false });
      G.chronicle('Prince Barbro marches some five thousand men on Carne Village to take it from the Sorcerer King. When they close round the palisade, Enri Emmot blows the second Horn of the Goblin General, and an army of five thousand goblins answers it. The prince\'s army is routed; the Redcaps cut down those who run. Prince Barbro is never seen again.', 'carne', { seen: present });
      G.rumor('carne_third', 'Prince Barbro marched on Carne and never came back. The Emmot girl blew a horn and five thousand goblins came out of nowhere. They call her General now, and they mean it.', 'carne');
      G.rumor('barbro_gone', 'the King\'s first son is missing. Went off to Carne with his army before the war, people whisper, and not one of his officers came home.', 'capital', { offmap: true, delay: 5 });
      G.nation?.('kingdom', { military: -2, stability: -3 });
    } },
  { id: 'massacre', label: 'The Katze Plains', t: at(160, 12), where: { x: 790, z: 878, r: 200 }, scene: 'katze_spectacle', altScene: { no_gazef: 'katze_spectacle' }, hinge: 'Gazef Stronoff alive to duel the Sorcerer King (the massacre happens either way)',
    needs: (G) => (!alive(G, 'gazef') ? 'no_gazef' : null),
    alt(G, present) { katze(G, present, false); return 'Gazef Stronoff was already dead: nobody rode out to duel the Sorcerer King at Katze.'; },
    run(G, present) { katze(G, present, true); } },
  { id: 'sorcerer_kingdom', t: at(170, 8), run(G) {
    G.setFlag('erantel.sorcerer', 1);
    for (let i = 0; i < 4; i++) G.npcSet('dk_patrol_' + i, { away: false });
    G.relation('kingdom|sorcerer', -60); G.relation('empire|sorcerer', 40);
    G.chronicle('E-Rantel is ceded to the Sorcerer King. Death Knights patrol the streets; the hero Momon stays "to protect the citizens". The Sorcerer Kingdom is born.', 'erantel', { seen: G.playerInErantel() });
    G.rumor('sorcerer', 'E-Rantel belongs to the Sorcerer King now. Undead walk the streets, but nobody has been hurt who kept the law.', 'erantel');
    G.careerEvent?.('cession');
  } },
  // The Sorcerer King comes to the Dwarf Kingdom for its runesmiths (volume 11), with Aura and Shalltear. The story's:
  // the quagoa break into the fortress that guards the suspension bridge over the Great Rift; his Death Knights break
  // them and take it back; he offers the Regency Council his help against the quagoa, and to take back their lost
  // capital Feo Berkana, in exchange for their runesmiths, and the Council agrees. That the quagoa come over the bridge
  // into the garrison's yard (world/dwarfcity.js), the day and the hour, and that you can stand in the line or watch,
  // are this game's (sim/live_events.js, game/scenes.js s_dwarf_visit).
  { id: 'dwarf_visit', label: 'The Sorcerer King at Feo Jera', t: at(176, 10), abroad: 'dwarves', where: { x: 88, z: 80, r: 50 }, scene: 'dwarf_visit',
    hinge: 'the Sorcerer King at Feo Jera for its runesmiths (it happens either way)',
    run(G, present) {
      G.setFlag('dwarves.sorcerer', 1);
      G.chronicle('The Sorcerer King Ainz Ooal Gown comes to Feo Jera with the dark elf Aura and the vampire Shalltear. The quagoa have broken into the fortress over the Great Rift; his Death Knights break them and take it back. He offers the Regency Council his help against the quagoa, and to take back their lost capital Feo Berkana, for their runesmiths. The Council agrees.', 'dwarves', { seen: present });
      G.rumor('dwarf_visit', 'the Sorcerer King went up into the mountains to the dwarves, and came back with a bargain: their runesmiths, for their old capital.', 'erantel', { offmap: true, delay: 3 });
    } },
  // Feo Berkana taken back (volume 11): the quagoa's lord and the frost dragons in the old palace become the Sorcerer
  // Kingdom's vassals, and the runesmiths go to it, Gondo Firebeard, the expedition's guide, among them. Where he lives
  // and works in E-Rantel afterwards (the silver-plate inn, the smithy) is this game's. Talked out of going, or of your
  // guild, he does not go, and another dwarf guides the expedition (this game's). The expedition leaves from the
  // barricade in Feo Jera's outer tunnels (this game's): be there, and you can ask to go with it (game/scenes.js
  // s_feo_berkana) and walk Feo Berkana with them (game/berkana.js); what you did there is in the chronicle.
  { id: 'feo_berkana', label: 'Feo Berkana taken back', t: at(179, 18), after: ['dwarf_visit'], abroad: 'dwarves', where: { x: 165, z: 22, r: 40 }, scene: 'feo_berkana',
    altScene: { no_gondo: 'feo_berkana', gondo_yours: 'feo_berkana', stayed: 'feo_berkana' }, hinge: 'Gondo Firebeard alive, of Feo Jera, and not talked out of going',
    needs: (G) => (G.S.npcs.gondo && !alive(G, 'gondo') ? 'no_gondo' : G.S.npcs.gondo?.guildNPC ? 'gondo_yours' : G.flag('gondo.stays') ? 'stayed' : null),
    alt(G, present, why) {
      berkana(G, false);
      return why === 'gondo_yours' ? 'Gondo Firebeard was of your guild: another dwarf guided the Sorcerer King to Feo Berkana, and the runesmiths went without him.'
        : why === 'stayed' ? 'You talked Gondo Firebeard out of going: he stayed in Feo Jera, and the runesmiths went to the Sorcerer Kingdom without him.'
        : 'Gondo Firebeard was dead: another dwarf guided the Sorcerer King to Feo Berkana.';
    },
    run(G) { berkana(G, true); gondoToErantel(G); } },
  // Without Guildmaster Ainzach there is nobody in E-Rantel to take up the Sorcerer King's plan (this game's): the
  // guild goes on as it was, half empty, and fewer of those who left the city come back (sim/spans.js).
  { id: 'guild_reform', t: at(180, 8), hinge: 'Guildmaster Ainzach alive to take up the Sorcerer King\'s plan',
    needs: (G) => (G.S.npcs.ainzach && !alive(G, 'ainzach') ? 'no_ainzach' : null),
    alt(G) {
      G.rumor('guild_reform', 'the Sorcerer King wanted the guild remade, adventurers as explorers. With Ainzach dead there\'s nobody to do it. Half the tables at the guild are empty.', 'erantel');
      G.chronicle('With Guildmaster Ainzach dead, nobody in E-Rantel takes up the Sorcerer King\'s plan to remake the Adventurers\' Guild as a body of explorers. The guild goes on as it was, with fewer adventurers every month.', 'erantel');
      return 'Guildmaster Ainzach was dead: nobody took up the Sorcerer King\'s plan for the guild, and fewer of the people who left E-Rantel came back.';
    },
    run(G) {
    G.rumor('guild_reform', 'the Sorcerer King wants adventurers to be true explorers, not monster exterminators. The guild is changing.', 'erantel');
    G.chronicle('Guildmaster Ainzach agrees to the Sorcerer King\'s plan to turn the Adventurers\' Guild into a body of explorers.', 'erantel');
  } },
  // The Baharuth Empire becomes a vassal state of the Sorcerer Kingdom, at its Emperor's own asking (the books,
  // volume 10). The day is this game's.
  { id: 'empire_vassal', t: at(183, 9), run(G) {
    G.setFlag('empire.vassal', 1);
    G.relation('empire|sorcerer', 40);
    G.nation('empire', { stability: -6 });
    G.chronicle('Emperor Jircniv Rune Farlord El Nix asks that the Baharuth Empire become a vassal state of the Sorcerer Kingdom, and the Sorcerer King accepts.', 'arwintar', { id: 'empire_vassal' });
    G.rumor('empire_vassal', 'the Emperor himself asked the Sorcerer King to take the Empire as his vassal. The Empire answers to E-Rantel now.', 'erantel', { offmap: true, delay: 2 });
    newsAbroad(G, 'arwintar', 'empire_vassal');
  } },
  // The Roble Holy Kingdom (the books, volumes 12 and 13). Jaldabaoth leads the demi-human tribes of the Abelion
  // Hills, united under him, over the Great Wall into the Holy Kingdom's north, and the Holy Queen is lost. Its envoys,
  // the Holy Knight Commander Remedios Custodio among them, come to the Sorcerer Kingdom for help, hoping for Momon;
  // the Sorcerer King goes himself, with the squire Neia Baraja to attend him, while Momon keeps E-Rantel. He fights
  // Jaldabaoth and falls, and most believe him dead; he comes back and destroys him, and the north is freed. Neia
  // preaches that he is justice. The days, the town of Elmsport, the front there and what you do at it
  // (rpg/travel.js frontFight), the envoys asking for you, and the war's spans (sim/spans.js) are this game's.
  // In the north of the Holy Kingdom yourself (world/roble.js), on the night the Wall falls: this stretch of it, its
  // garrison and their gate yard, and you with them if you choose. The Wall falls whatever you do (the books); holding
  // the gate yard long enough gets its garrison off the Wall and away west alive. The stretch, the garrison, the fight
  // and what it saves are this game's. Jaldabaoth is never seen here: only the fire, far up the Wall at its main gate.
  { id: 'holy_wall', label: 'The Great Wall falls', t: at(195, 3), abroad: 'holy', map: 'holy_north', scene: 'holy_wall',
    run(G, present) {
      G.setFlag('holy.war', 1); // (sim/director.js holy_invasion an hour on says the rest)
      if (!present) return;
      G.chronicle(G.flag('holy.wall_held') ? `On the night the Great Wall falls, ${G.S.player.name} holds a gate yard behind it with its garrison long enough for them to get off the Wall and away west.` : `${G.S.player.name} is on the Great Wall the night it falls, and gets away west with what is left of its garrison.`, 'holy', { seen: true, id: 'holy_wall_you' });
    } },
  { id: 'holy_invasion', t: at(195, 4), run(G) {
    G.setFlag('holy.war', 1);
    G.nation('holy', { military: -35, stability: -30, economy: -20 });
    G.nationSet('holy', { ruler: 'Holy Queen Calca Bessarez (lost)', desc: 'A peninsula kingdom of paladins and priests whose Great Wall has fallen. Jaldabaoth\'s army of the hill tribes holds its north; what is left of its army holds the south.' });
    G.relation('holy|sorcerer', 0);
    G.chronicle('Jaldabaoth leads the demi-human tribes of the Abelion Hills, united under him, over the Great Wall of the Roble Holy Kingdom. The Wall falls, its north is overrun, and the Holy Queen Calca Bessarez is lost.', 'holy', { id: 'holy_invasion' });
    G.rumor('holy_invasion', 'the demon Jaldabaoth is back. He led the hill tribes over the Holy Kingdom\'s Great Wall, and the north of the Holy Kingdom is his.', 'erantel', { offmap: true, delay: 3 });
    newsAbroad(G, 'holy', 'holy_invasion');
  } },
  // the envoys ask for you too, if you fought Jaldabaoth in the royal capital and he withdrew from you (game/riot.js)
  { id: 'holy_envoys', t: at(204, 10), after: ['holy_invasion'], run(G) {
    const you = !!G.flag('jaldabaoth.beaten'), here = !!G.playerInErantel?.();
    G.chronicle(`Envoys of the Roble Holy Kingdom, the Holy Knight Commander Remedios Custodio among them, come to E-Rantel to ask the Sorcerer Kingdom for help against Jaldabaoth. They hoped for Momon, who fought him in the royal capital.${you ? ` They ask for ${G.S.player.name} too, who fought him there as well.` : ''}`, 'erantel', { id: 'holy_envoys', seen: here });
    G.rumor('holy_envoys', 'paladins from the Holy Kingdom have come to ask the Sorcerer King for help against Jaldabaoth. Paladins, asking an undead king!', 'erantel');
    if (you) {
      G.setFlag('holy.asked', 1);
      G.factionRep('holy', 10);
      G.journal?.('The Holy Kingdom\'s envoys ask for you by name: you fought Jaldabaoth in the royal capital. Its front pays you more, down the West Road in the Holy Kingdom.', true);
    }
  } },
  { id: 'holy_aid', t: at(207, 8), after: ['holy_envoys'], run(G) {
    G.setFlag('sorcerer.abroad', 'holy');
    G.relation('holy|sorcerer', 25);
    G.chronicle('The Sorcerer King answers the Holy Kingdom himself. He goes with its envoys, and the squire Neia Baraja is set to attend him. Momon stays to keep the peace in E-Rantel.', 'erantel', { id: 'holy_aid', seen: !!G.playerInErantel?.() });
    G.rumor('holy_aid', 'the Sorcerer King has gone to the Holy Kingdom himself, to fight Jaldabaoth. Momon stays to keep the peace here.', 'erantel', { delay: 0.5 });
    newsAbroad(G, 'holy', 'holy_aid');
  } },
  // The liberation army breaks the camps where the demi-humans keep the north's people (the books: after it takes the
  // city of Loyts it raids them, freeing thousands). This camp, north of Varrow, its night and how it goes are this
  // game's; the Sorcerer King has his own part of the war elsewhere and is not here. Beside you, or without you, the
  // camp is broken; without you (or if you fall) it costs some of its prisoners' lives (sim/cityfolk.js northSettle).
  { id: 'holy_camp', label: 'The raid on the prison camp', t: at(213, 23), after: ['holy_aid'], abroad: 'holy', map: 'holy_north', scene: 'holy_camp',
    run(G, present) {
      G.setFlag('holy.camp_freed', 1);
      G.chronicle(G.flag('holy.camp_you') ? `In the night the liberation army breaks a prison camp of Jaldabaoth's army north of Varrow, with ${G.S.player.name} at the front beside Remedios Custodio. Its prisoners walk out alive, all of them.` : 'In the night the liberation army breaks a prison camp of Jaldabaoth\'s army north of the village of Varrow and frees the people kept in it, though not all of them live to walk out.', 'holy', { seen: !!present, id: 'holy_camp' });
      G.rumor('holy_camp', 'the Holy Kingdom\'s liberation army is breaking the demi-humans\' camps in the north, one after another, and freeing the people in them.', 'erantel', { offmap: true, delay: 3 });
    } },
  { id: 'holy_fall', t: at(219, 20), after: ['holy_aid'], run(G) {
    G.setFlag('sorcerer.fallen', 1);
    G.chronicle('In the north of the Holy Kingdom the Sorcerer King meets Jaldabaoth in battle, and falls. His body is not found; most there believe him dead.', 'holy', { id: 'holy_fall', spoiler: true });
    G.rumor('holy_fall', 'word from the Holy Kingdom: the Sorcerer King fell fighting Jaldabaoth. The Death Knights still walk their rounds here as if nothing had happened.', 'erantel', { offmap: true, delay: 1 });
    newsAbroad(G, 'holy', 'holy_fall');
  } },
  // fight beside the liberation army three times or more while the war lasts, and the Holy Kingdom names you with it
  { id: 'holy_return', t: at(226, 12), after: ['holy_fall'], run(G) {
    const S = G.S, fought = (S.holyFront?.warWon || 0) >= 3;
    G.setFlag('sorcerer.fallen', 0); G.setFlag('sorcerer.abroad', 0); G.setFlag('holy.freed', 1);
    G.nation('holy', { stability: 15, economy: 6 });
    G.nationSet('holy', { desc: 'A peninsula kingdom of paladins and priests, its north freed from Jaldabaoth\'s army and slowly rebuilt. Some of its people now hold that the Sorcerer King is justice.' });
    G.relation('holy|sorcerer', 30);
    G.chronicle(`The Sorcerer King comes back, and destroys Jaldabaoth. The demi-human tribes break and flee to their hills, and the north of the Holy Kingdom is free.${fought ? ` Among the foreigners who fought in its liberation army, it names ${S.player.name}.` : ''} The squire Neia Baraja begins to preach that the Sorcerer King is justice, and many listen.`, 'holy', { id: 'holy_return', spoiler: true });
    G.rumor('holy_return', 'the Sorcerer King is back from the Holy Kingdom. He destroyed the demon Jaldabaoth and saved the whole country, and some of its people call him justice itself now.', 'erantel', { offmap: true, delay: 4 });
    if (fought) { G.factionRep('holy', 10); G.journal?.('The Holy Kingdom remembers the foreigners who fought in its liberation army: you are among the names it gives.', true); }
    newsAbroad(G, 'holy', 'holy_return');
  } },
  // The people of the north go home (this game's day): Varrow is rebuilt, the liberation army's camp is struck, and the
  // Wall's garrison is back on it (world/roble.js).
  { id: 'holy_rebuilt', t: at(242, 9), after: ['holy_return'], run(G) {
    G.setFlag('holy.rebuilt', 1);
    G.chronicle('In the north of the Holy Kingdom the people taken by Jaldabaoth\'s army go home to what is left of their villages, and begin to build them again.', 'holy', { id: 'holy_rebuilt' });
  } },
  // The Sorcerer Kingdom goes to war with the Re-Estize Kingdom, takes its royal capital and destroys it, and the
  // Kingdom is no more (the books, volume 14). Why the war comes, how it is fought, and what becomes of the people in
  // the capital are left out. The days; the Kingdom's gates shut to anyone from E-Rantel while it lasts, and its land
  // closed after (rpg/careers.js regionClosed); travellers and wagons turned back (game.js shutOut, warExpel;
  // rpg/careers.js caravanTick); the war's span (sim/spans.js); and what people say of it are this game's.
  // Why the war comes (the books, volume 14): a noble of the Kingdom attacks a merchant caravan flying the Sorcerer
  // Kingdom's flag. Which noble, where, and the day are left out or this game's. You can be there, on the West Road
  // (game/scenes.js s_caravan_attacked, rpg/war.js STORY.caravan): drive them off and the drivers live
  // (`caravan.saved`), but the attack was made, and the war comes all the same (this game's).
  { id: 'caravan_attacked', label: 'The caravan on the West Road', t: at(234, 16), after: ['sorcerer_kingdom'], where: { x: 462, z: 698, r: 90 }, scene: 'caravan_attacked', run(G, present) {
    G.relation('kingdom|sorcerer', -30);
    const saved = !!G.flag('caravan.saved');
    G.chronicle(saved ? `Men of a noble house of the Re-Estize Kingdom fall on a merchant caravan flying the Sorcerer Kingdom's flag, on the road out of E-Rantel. ${G.S.player.name} and the caravan's guards drive them off, and its drivers live. The attack was made all the same.`
      : 'Men of a noble house of the Re-Estize Kingdom fall on a merchant caravan flying the Sorcerer Kingdom\'s flag, on the road out of E-Rantel.', 'erantel', { id: 'caravan_attacked', seen: present });
    G.rumor('caravan_attacked', saved ? 'some Kingdom lord\'s men went for a caravan under the Sorcerer King\'s banner on the West Road. They were driven off, and the drivers all came home, but they did it. Nobody thinks that will be the end of it.'
      : 'some Kingdom lord\'s men robbed a caravan under the Sorcerer King\'s banner. Robbed it and killed the drivers. Nobody thinks that will be the end of it.', 'erantel', { delay: 0.5 });
  } },
  { id: 'kingdom_war', t: at(238, 9), after: ['sorcerer_kingdom'], run(G) {
    G.setFlag('kingdom.war', 1);
    G.relation('kingdom|sorcerer', -100);
    G.chronicle('The Sorcerer Kingdom declares war on the Re-Estize Kingdom, and names the day its army will march.', 'capital', { id: 'kingdom_war' });
    G.rumor('kingdom_war', 'it\'s war with the Kingdom. The Sorcerer King\'s army is marching west, and no coach goes to the royal capital any more.', 'erantel', { delay: 0.3 });
    for (const r of ['arwintar', 'capital']) newsAbroad(G, r, 'kingdom_war');
  } },
  // The crossing (the books, volume 14): the Sorcerer Kingdom gives a false day for the war to start, moves its armies
  // across the border before it, and cuts off word from the lands they enter, so that the Kingdom's rulers do not know
  // the war has begun. The night, the place (where the West Road leaves this map), the Kingdom's border watch there
  // and the undead on the road are this game's. If you serve the Tomb you may march with them (`border.marched`: the
  // watch is overrun); anyone else on the road can hold it while the watch gets away (`border.watch_saved`). Either
  // way no word reaches the royal capital: the roads west are already cut (game/scenes.js s_border_crossing).
  { id: 'border_crossing', label: 'The crossing', t: at(239, 22), after: ['kingdom_war'], where: { x: 40, z: 712, r: 80 }, scene: 'border_crossing', run(G, present) {
    G.setFlag('kingdom.crossed', 1);
    const you = G.S.player.name;
    G.chronicle(G.flag('border.marched') ? `Days before the day it named, the Sorcerer Kingdom's army crosses into the Re-Estize Kingdom by night, and ${you} marches with it. The Kingdom's watch on the West Road is overrun before it can send word, and the roads behind the army are cut.`
      : G.flag('border.watch_saved') ? `Days before the day it named, the Sorcerer Kingdom's army crosses into the Re-Estize Kingdom by night. ${you} holds the West Road while the Kingdom's border watch gets away into the hills, but the roads behind the army are cut, and no word of it reaches the royal capital.`
        : 'Days before the day it named, the Sorcerer Kingdom\'s army crosses into the Re-Estize Kingdom by night, and cuts the roads behind it. No word of it reaches the royal capital: its rulers do not know the war has begun.', 'capital', { id: 'border_crossing', seen: present, spoiler: !present });
    G.rumor('border_crossing', 'the dead went west down the road in the night, rank on rank of them, and not a sound out of any of them. The day the Sorcerer King named is not for days yet.', 'erantel', { delay: 0.5 });
  } },
  // The Battle of E-Naeurl (the books, volume 14): the war's first great battle. To close the ring round the Kingdom
  // the Sorcerer Kingdom goes for the port city of E-Naeurl, on the Kingdom's northern coast, with lesser undead, a
  // Death Knight and a Death Warrior among them; Azuth Aindra of the adamantite team Red Drop saves the city, the
  // Kingdom's only victory of the war, and the Sorcerer King turns his forces away from it. The day is this game's.
  // Told, not played: the Kingdom is shut to anyone from E-Rantel, and E-Naeurl is far off this map.
  { id: 'enaeurl', label: 'E-Naeurl', t: at(244, 12), after: ['border_crossing'], run(G) {
    G.setFlag('enaeurl.held', 1);
    G.chronicle('The Sorcerer Kingdom\'s undead come against E-Naeurl, a port city on the Kingdom\'s northern coast: lesser undead for the most part, with a Death Knight and a Death Warrior among them. Azuth Aindra of the adamantite team Red Drop stands in the city\'s defence, and E-Naeurl holds, the only victory the Kingdom will have in this war. The Sorcerer King turns his army away from the city.', 'capital', { id: 'enaeurl', spoiler: true });
    G.rumor('enaeurl', 'they say the dead got thrown back from some port in the north of the Kingdom. One adamantite did it, a man in a walking iron suit that shoots fire. First thing that\'s gone the Kingdom\'s way all year.', 'erantel', { offmap: true, delay: 2 });
  } },
  // The Battle at the Re-Estize Plains (the books, volume 14): the Royal Army, some 400,000, half a day's march from
  // the capital, faces the Sorcerer Kingdom's undead. Its nobles murder King Regent Zanac and offer his head to the
  // Sorcerer King, who has them put to death for it and resolves that every land of the Kingdom that has not
  // surrendered will be destroyed; the army is wiped out in under an hour. The day and the hour are this game's.
  { id: 'royal_army', t: at(250, 10), after: ['kingdom_war'], run(G) {
    G.setFlag('zanac.dead', 1);
    G.nation('kingdom', { military: -60, stability: -30 });
    G.chronicle('On the plains half a day\'s march from the royal capital, the Kingdom\'s last army, some 400,000 strong, stands against the Sorcerer Kingdom\'s undead. Before a blow is struck, nobles of its own murder King Regent Zanac and offer his head to the Sorcerer King for their lives. He has them put to death for it, and resolves that every land of the Kingdom that has not surrendered will be destroyed. The Royal Army is wiped out in under an hour.', 'capital', { id: 'royal_army', spoiler: true });
    G.rumor('royal_army', 'the Kingdom\'s whole army, out by its capital: gone in an hour. And they say its own lords cut the Regent\'s head off and tried to buy their lives with it.', 'erantel', { offmap: true, delay: 1 });
    for (const r of ['arwintar', 'capital']) newsAbroad(G, r, 'royal_army');
  } },
  // The fall of the royal capital (the books, volume 14): its gate is broken; Brain Unglaus makes a last stand against
  // the Floor Guardian Cocytus and is killed; in Ro-Lente Castle Princess Renner kills her father King Ramposa III in
  // front of the Sorcerer King and is taken into Nazarick, and Climb is killed in a duel with the Sorcerer King; Blue
  // Rose get out of the city before it falls; the city is razed, and only Ro-Lente Castle is left standing. Brain
  // lives if you ever had him in your guild (he was not there), and the Blue Rose you have with you are with you
  // (this game's).
  { id: 'kingdom_falls', t: at(252, 15), after: ['kingdom_war'], run(G) {
    const S = G.S;
    G.setFlag('kingdom.war', 0); G.setFlag('kingdom.fallen', 1);
    G.nationSet('kingdom', { exists: false, desc: 'A kingdom that is no more. The Sorcerer Kingdom\'s army took its royal capital and razed it; only Ro-Lente Castle still stands.' });
    G.nation('sorcerer', { military: 4, stability: 3 });
    const brain = !G.flag('brain.dead') && !G.flag('brain.joined') && !S.npcs.brain;
    if (brain) G.setFlag('brain.dead', 1);
    const climb = S.npcs.climb ? alive(G, 'climb') && !withYou(G, 'climb') : true;
    if (climb) { G.setFlag('climb.dead', 1); G.npcDie('climb', 'Killed in a duel with the Sorcerer King in Ro-Lente Castle'); }
    G.setFlag('ramposa.dead', 1); G.setFlag('renner.taken', 1);
    const fled = [];
    for (const id of BLUE_ROSE) {
      const n = S.npcs[id];
      if (!n?.alive || n.inParty || n.guildNPC || n.lairNPC) continue;
      G.npcSet(id, { away: true, fled: true }); fled.push(id);
    }
    if (fled.length) G.setFlag('bluerose.fled', 1);
    G.chronicle(`The Sorcerer Kingdom's army breaks the gate of the royal capital of the Re-Estize Kingdom.${brain ? ' Brain Unglaus makes a last stand against the Floor Guardian Cocytus, and is killed.' : ''} In Ro-Lente Castle Princess Renner kills her father, King Ramposa III, in front of the Sorcerer King, and is taken into the Great Tomb of Nazarick${climb ? '; Climb, her guard, is killed in a duel with the Sorcerer King' : ''}.${fled.length ? ' Blue Rose get out of the city before it falls.' : ''} The city is razed, and only Ro-Lente Castle is left standing. The Re-Estize Kingdom is no more.`, 'capital', { id: 'kingdom_falls', spoiler: true });
    G.rumor('kingdom_falls', 'the royal capital is gone. The Sorcerer King\'s army razed it, all of it but the castle, and there is no Re-Estize Kingdom any more. The King is dead, and the princess with the golden hair is gone, nobody knows where.', 'erantel', { offmap: true, delay: 1 });
    // those you knew, when the word reaches you
    if (brain && (G.flag('brain.beaten') || S.talkRecs?.brain)) G.journal?.('Brain Unglaus is dead. He stood at the capital\'s broken gate against one of the Sorcerer King\'s generals, and did not run.', true);
    if (climb && (S.npcs.climb?.met || S.talkRecs?.climb)) G.journal?.('Climb is dead, killed in Ro-Lente Castle fighting the Sorcerer King himself, for his princess.', true);
    for (const r of ['arwintar', 'holy']) newsAbroad(G, r, 'kingdom_falls');
    G.careerEvent?.('kingdom_falls');
  } },
  // ---------------------------------------------------------------- after the fall
  // The refugees on the West Road (this game's own): people of the fallen Kingdom's western towns on the road to
  // E-Rantel, where they hear the dead keep the peace and nobody starves, set on by the men of a noble house whose lord
  // died with the Royal Army. Be there and break them (game/scenes.js s_refugee_road, rpg/war.js STORY.refugees), and
  // the column gets through (`refugees.safe`).
  { id: 'refugee_road', label: 'The refugees on the West Road', t: at(256, 11), after: ['kingdom_falls'], where: { x: 300, z: 703, r: 90 }, scene: 'refugee_road', run(G, present) {
    const safe = !!G.flag('refugees.safe');
    G.chronicle(safe ? `A column of the fallen Kingdom's people, making for E-Rantel along the West Road, is set on by the men of a noble house whose lord died with the Royal Army. ${G.S.player.name} breaks them, and the column comes in at E-Rantel's west gate that evening.`
      : 'A column of the fallen Kingdom\'s people, making for E-Rantel along the West Road, is set on by the men of a noble house whose lord died with the Royal Army. Those who get away come in at E-Rantel\'s west gate with nothing.', 'erantel', { id: 'refugee_road', seen: present });
    G.rumor('refugee_road', safe ? 'a whole column of them came in from the west yesterday, from the Kingdom that was. Somebody on the road saw off the robbers who went for them. Now they\'re queuing at the Hall for work.'
      : 'they come in at the west gate every day now, from the Kingdom that was, with nothing. Robbers on the West Road, they say, their own lord\'s men. Coming here was the safe choice. Think about that.', 'erantel', { delay: 0.5 });
  } },
  // The Slane Theocracy's war on the Elf Country (the books, volumes 15 and 16): the Theocracy throws its armies at the
  // Elf Country to be rid of the Elf King and stand ready against the Sorcerer Kingdom. The days are this game's.
  { id: 'elf_war', label: 'The Theocracy\'s war on the elves', t: at(262, 9), after: ['kingdom_falls'], run(G) {
    G.setFlag('elf.war', 1);
    G.chronicle('The Slane Theocracy throws its armies against the Elf Country in the great forest, to finish its long war and be rid of the Elf King before it must stand against the Sorcerer Kingdom.', 'theocracy', { id: 'elf_war', spoiler: true });
    G.rumor('elf_war', 'the Theocracy\'s marching on the elves, every legion it has, they say. Not on us. Not yet.', 'erantel', { offmap: true, delay: 2 });
  } },
  // The Sorcerer King's journey (the books, volume 15): he leaves with the Floor Guardians Aura and Mare for the Elf
  // Country, and they stay in a village of dark elves. Told, not shown (no Floor Guardian is put on screen).
  { id: 'elf_journey', label: 'The Sorcerer King\'s journey', t: at(266, 8), after: ['elf_war'], run(G) {
    G.setFlag('ainz.journey', 1);
    G.chronicle('The Sorcerer King leaves on a journey with the dark elf Floor Guardians Aura and Mare, for the Elf Country, and stays with them in a village of dark elves in the great forest.', 'theocracy', { id: 'elf_journey', spoiler: true });
    G.rumor('elf_journey', 'His Majesty\'s gone travelling, they say, him and two children from the Tomb. Nobody will say where. The city runs the same without him, which is the strangest thing of all.', 'erantel', { delay: 1 });
  } },
  // The Elf King's death (the books, volume 16): in the elven capital the Sorcerer King meets the Elf King, Decem
  // Hougan, and outmatches him; the Elf King flees to his throne room, where the Theocracy's Antilene kills him. The
  // Sorcerer Kingdom carries off the elven treasures, and the Theocracy has its kill but not a true victory.
  { id: 'elf_king_dies', label: 'The Elf King\'s death', t: at(281, 18), after: ['elf_journey'], run(G) {
    G.setFlag('elfking.dead', 1); G.setFlag('ainz.journey', 0);
    G.relation('theocracy|sorcerer', -10);
    G.chronicle('In the elven capital the Sorcerer King meets the Elf King, Decem Hougan, and outmatches him. The Elf King flees to his throne room, and there the Slane Theocracy\'s Antilene kills him. The Sorcerer Kingdom carries off the elven treasures: the Theocracy has its kill, but not the victory it went to war for.', 'theocracy', { id: 'elf_king_dies', spoiler: true });
    G.rumor('elf_king_dies', 'the elves\' king is dead. The Theocracy got him, they say, but His Majesty was there first, and came home with the elves\' treasure-house. The priests in the Theocracy must be spitting.', 'erantel', { offmap: true, delay: 2 });
  } },
];

// ------------------------------------------------------------------ what the events share
// News of an event far off, heard where it happens: in that land (S.abroad) when it comes, you hear of it then, not
// days later from home.
function newsAbroad(G, region, id) {
  const S = G.S;
  if (S.abroad?.region !== region) return;
  const c = S.chronicle?.find((x) => x.id === id);
  if (c && !c.seen && !c.heard) { c.heard = true; G.journal?.(`Word comes to the city: ${c.text}`, true); }
  if (S.rumors?.some((r) => r.id === id)) (S.heard ||= {})[id] ??= S.t;
}
function carneRaid(G, present, parents) {
  G.setFlag('carne.raided', 1);
  const dead = G.killPlaceNPCs('carne', 'carne_raid', 1, 'Killed by knights in the raid on Carne');
  G.chronicle(`Knights attack Carne Village. ${dead ? `${dead} villagers are killed${parents ? '' : ', including Enri Emmot\'s parents'}` : 'The villagers barely escape'}. A masked magic caster calling himself Ainz Ooal Gown appears with a hulking undead knight and slaughters the attackers.`, 'carne', { seen: present });
  G.rumor('carne_raid', 'knights attacked Carne Village, and a masked magic caster named Ainz Ooal Gown saved the survivors with a monstrous undead knight.', 'carne');
  G.npcSet('ainz', { away: false, place: 'carne' });
}
// At the shop the Swords of Darkness, who brought Nfirea home, walk in on whoever came for him, and die: by
// Clementine's hand, or Khajit's and his undead. They live if you were there and won beside them ('swords.saved':
// game/scenes.js swordsThanks), if you hired them away from Nfirea's job (game.js hireSwords, three times his fee), or
// if they were travelling with you. Who died.
export function swordsDie(G, by) {
  if (G.flag('swords.hired') || G.flag('swords.saved')) return [];
  const dead = SWORDS.filter((id) => alive(G, id) && !withYou(G, id));
  for (const id of dead) G.npcDie(id, by === 'khajit' ? 'Killed by Khajit\'s undead at the Bareare shop' : 'Murdered by Clementine at the Bareare shop');
  if (SWORDS.every((id) => !alive(G, id))) G.team('swords', { alive: false });
  return dead;
}
function takeNfirea(G) {
  G.setFlag('nfirea.taken', 1);
  G.npcSet('nfirea', { away: true, taken: true });
}
// Feo Berkana taken back, and the runesmiths gone to the Sorcerer Kingdom (with Gondo, or without him)
// (and what you did there, if you went: game/berkana.js sets the berkana.* flags)
function berkana(G, gondo) {
  G.setFlag('dwarves.berkana', 1);
  const f = (k) => G.flag(k), you = !!f('berkana.went');
  const lord = f('berkana.lord') === 'knelt' ? 'Their lord Olasird\'arc Haylilyal, talked onto his knees, kneels to him with his wives and his son Hejinmal, and lives'
    : f('berkana.lord') === 'yours' ? 'Their lord Olasird\'arc Haylilyal will not kneel, and falls in his own hall to one who came with the expedition; his wives and his son Hejinmal kneel, and are spared'
      : 'Their lord Olasird\'arc Haylilyal will not kneel, and the Sorcerer King kills him with a single spell; his wives and his son Hejinmal kneel, and are spared';
  G.chronicle(`Guided by ${gondo ? 'Gondo Firebeard' : 'a dwarf of Feo Jera'}, the Sorcerer King takes back Feo Berkana, the dwarves' lost capital${you ? ', and you go with him' : ''}. Shalltear and Aura break the quagoa, and their lord Pe Riyuro yields. The frost dragons hold the old palace: ${lord}. The quagoa and the frost dragons become vassals of the Sorcerer Kingdom. The runesmiths of Feo Jera go to the Sorcerer Kingdom${gondo ? ', Gondo among them' : ''}.`, 'dwarves', { seen: you });
  G.rumor('feo_berkana', `dwarves in E-Rantel! Runesmiths, from under the mountains. The Sorcerer King pays them to cut runes${gondo ? ', and one with a red beard argues with Gerd at the smithy all day' : ''}.`, 'erantel', { delay: 1 });
}
// Gondo Firebeard moves to E-Rantel: he lodges at the silver-plate inn and works in the smithy (this game's). If you
// never went to Feo Jera his record is made here (as sim/cityfolk.js makes it there), so he is not drawn there later.
function gondoToErantel(G) {
  const S = G.S;
  const n = S.npcs.gondo || (S.npcs.gondo = { id: 'gondo', name: 'Gondo Firebeard', sex: 'm', race: 'dwarf', role: 'villager', preset: 'gondo', lvl: 11, canon: true, alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: 400, karma: 20, traits: [], look: { seed: 'gondo' } });
  Object.assign(n, { place: 'erantel', home: 'er_inn_silver', bed: undefined, work: 'er_smithy:spot', workAt: null, sched: 'shop', away: false, title: 'Runesmith of the Sorcerer Kingdom',
    bio: 'A dwarf of Feo Jera, son of a master runesmith, who called himself a "rune developer" when nobody under the mountain believed in runes. The Sorcerer King did, and paid for it. He works at the smithy in E-Rantel now.' });
  delete n.city;
  G.setFlag('gondo.sorcerer', 1);
  G.entities?.respawnNPC?.('gondo');
}
// someone the worse for a fight, for a day (Zenberu will not take another challenge while sore: game.js zenberuDuel)
function sore(G, id) { const n = G.S.npcs[id]; if (n) n.hurtUntil = Math.max(n.hurtUntil || 0, G.S.t + DAY); }
function lizardsSubmit(G, present, zaryusu) {
  G.setFlag('lizardmen.subjugated', 1);
  const shasryu = alive(G, 'shasryu') && !withYou(G, 'shasryu');
  if (shasryu) G.npcDie('shasryu', 'Fell fighting the Floor Guardian Cocytus');
  // the Small Fang's chief dies there too, as in the story; Zenberu Gugu falls, and is raised again with Zaryusu
  // (the story has him alive afterwards; that he is raised then is this game's reading)
  const sukyu = alive(G, 'sukyu') && !withYou(G, 'sukyu');
  if (sukyu) G.npcDie('sukyu', 'Fell fighting the Floor Guardian Cocytus');
  const zenberu = alive(G, 'zenberu') && !withYou(G, 'zenberu') && !G.S.npcs.zenberu.guildNPC; // gone from the lake with you
  const chiefs = [shasryu && 'Chief Shasryu Shasha', sukyu && 'Sukyu Juju of the Small Fang', zenberu && 'Zenberu Gugu of the Dragon Tusk'].filter(Boolean);
  G.chronicle(`The Floor Guardian Cocytus defeats the lizardmen's champions alone${chiefs.length ? `, ${chiefs.join(', ')} among them` : ''}. The tribes submit to Ainz Ooal Gown. ${zaryusu}${zenberu ? ' Zenberu Gugu is raised from the dead as well.' : ''}`, 'greenclaw', { seen: present });
  G.rumor('lizard_war2', 'the lizardmen of the great lake now serve some undead king.', 'greenclaw', { slow: 2 });
  G.factionRep('lizardmen', 0);
}
function katze(G, present, gazef) {
  G.chronicle(`At the Katze Plains, Ainz Ooal Gown casts the super-tier spell Iä Shub-Niggurath. Some 70,000 soldiers die instantly; five Dark Youngs trample the rest.${gazef ? ' Gazef Stronoff dies in a duel with the Sorcerer King.' : ''}`, 'katze', { seen: present });
  if (gazef) { G.npcDie('gazef', 'Killed in a duel with the Sorcerer King at the Katze Plains'); G.setFlag('gazef.dead', 1); }
  G.setFlag('katze.camp', 0);
  G.nation('kingdom', { military: -45, stability: -20, economy: -10 });
  G.nationSet('sorcerer', { exists: true, military: 100, economy: 30, stability: 60, desc: 'A kingdom ruled by the undead Sorcerer King Ainz Ooal Gown from E-Rantel. Its undead labourers and Death Knight patrols are feared, but its laws are applied with strange fairness.' });
  G.rumor('massacre', 'the Kingdom\'s army was annihilated at Katze. Black monsters the size of towers... my cousin was there. He won\'t talk any more.', 'erantel', { delay: 0.5 });
  G.careerEvent?.('massacre', present);
  // Brain Unglaus stood beside Gazef (unless he was with you): he lives, as in the story
  if (G.flag('brain.away') === 'katze') {
    G.setFlag('brain.away', 0); G.npcSet('brain', { away: false });
    G.journal?.(`Brain Unglaus comes back to the guild from the Katze Plains${gazef ? '. Gazef Stronoff is dead; Brain was there when it happened, and asked the Sorcerer King for his body' : ''}. He does not want to talk about it.`, true);
  }
}

// Six Arms broken in the capital: Sebas has killed five of them, Climb and Lockmeier have the sixth, and Tuare is out.
function sixArmsFall(G, present, brain) {
  const you = present && G.flag('sixarms.joined');
  const zero = G.flag('sixarms.zero') === 'you' ? ' after you had beaten him to his knees' : '';
  const succ = G.flag('sixarms.succulent') === 'you' ? 'you, Climb and Lockmeier' : 'Climb and the thief Lockmeier';
  G.setFlag('sixarms.broken', 1);
  G.chronicle(`In the royal capital, Sebas Tian goes to the Eight Fingers' warehouse for the girl Tuare, whom they took to bait him. He kills the four of Six Arms waiting inside; ${succ} beat Succulent, who wore Tuare's face${brain ? ', while Brain Unglaus holds Zero' : ''}. Sebas walks out with Tuare and kills Zero, the leader of Six Arms, with one kick${zero}.`, 'kingdom', you ? { seen: true } : { spoiler: true });
  G.rumor('six_arms', 'the Eight Fingers\' Six Arms are finished. Five of them dead in one night in the Warehouse District, and they say an old man in a butler\'s coat did it with his bare hands.', 'erantel', { offmap: true, delay: 1 });
}

// ------------------------------------------------------------------ running them
// the events you can see happen (sim/live_events.js), and what the prompt before each says
for (const e of TIMELINE) if (LIVE[e.id]) { e.live = LIVE[e.id]; e.tease = TEASE[e.id] || (() => 'Something is happening nearby.'); e.involves = INVOLVES[e.id] || (() => null); }
const ORDER = [...TIMELINE].sort((a, b) => a.t - b.t);
const BY_ID = Object.fromEntries(TIMELINE.map((e) => [e.id, e]));
export const EVENT_BY_ID = BY_ID;
// How an event went: 'story', or why not (needs()'s key); null if it has not happened. An event of an older save,
// from before outcomes were kept, went as the story has it.
export function outcome(S, id) {
  if (S.arcsDone?.[id] == null || S.eventPending?.[id] != null) return null;
  return S.outcomes?.[id]?.how ?? 'story';
}
export const asStory = (S, id) => outcome(S, id) === 'story';
// Whether an event must wait: behind one it comes after, or for one of its people to come back from travelling
// with you (until its wait runs out).
function waits(G, ev, t) {
  if (ev.after?.some((id) => outcome(G.S, id) == null)) return true;
  if (!whoWithYou(G, ev, t)) return false;
  (G.S.eventHeld ||= {})[ev.id] = t; // how long it has waited: it is put to you from then (dueAt)
  return true;
}
// One of its people travels with you, and it is still waiting for them to come home.
const whoWithYou = (G, ev, t) => !!ev.who?.some((id) => alive(G, id) && withYou(G, id) && !G.S.npcs[id].guildNPC) && t < ev.t + (ev.wait ?? 24) * HOUR; // (yours for good: nobody waits)
// When an event comes, as things stand: at its time, or when it stopped waiting for one of its people.
const dueAt = (G, ev) => { const h = G.S.eventHeld?.[ev.id] || 0; return h > ev.t && h <= G.S.t ? h : ev.t; };
// The story's version, or what happens instead; what happened is kept.
function settle(G, ev, present) {
  const S = G.S, why = ev.needs?.(G) || null;
  if (S.eventPending) delete S.eventPending[ev.id];
  (S.outcomes ||= {})[ev.id] = { how: why || 'story', t: S.t, note: null, seen: !!present }; // seen: you were there (game/completion.js)
  if (!why) return ev.run(G, present);
  const note = ev.alt ? ev.alt(G, present, why) : null;
  S.outcomes[ev.id].note = note || null;
}
// Advance: fire due events in order of their times. present = the player within the event's radius (and awake and
// free). While a scene of one plays, the rest wait for it. One whose scene was left unfinished (the game was
// reloaded in the middle of it, or you fell in its fight) fires again: you see it again if you are still there.
// Whether you are there to see it: near enough (or in the foreign city it happens in), free to look, and you did not
// turn it down when you were asked (game/live.js); or you went to see it, and it is playing around you.
function presentAt(G, ev) {
  const S = G.S;
  if (G.live?.run?.ev.id === ev.id) return true;
  if (S.eventSkip?.[ev.id] != null || !G.canWitness()) return false;
  if (ev.abroad && S.abroad?.region !== ev.abroad) return false;
  if (ev.map && G.city?.region !== ev.map) return false; // (only on its own map of that land: the north of the Holy Kingdom, world/roble.js)
  // in the foreign city it happens in: anywhere in it, unless it has a place in the city's streets of its own
  if (ev.abroad && !(ev.where && G.city?.region === ev.abroad)) return true;
  return !!ev.where && G.playerNear(ev.where.x, ev.where.z, ev.where.r, ev.abroad || null);
}
// o (a co-op world, game/coopstory.js): only (a Set of ids: a guest's game runs just the events it has), skip (the
// host's leaves those other players have), handOff(ev) (the host's, not there: true if a guest who is there has it),
// others(ev) (the host's: true if another player could still choose to go to it).
export function runDirector(G, t, o = {}) {
  const S = G.S, done = S.arcsDone;
  for (const id of Object.keys(S.eventPending || {})) {
    if (o.only && !o.only.has(id)) continue;
    if (G.scenes?.active?.ev?.id === id || G.live?.run?.ev.id === id) return;
    delete S.eventPending[id];
    delete done[id];
  }
  for (const ev of ORDER) {
    if (ev.t > t) break;
    if ((o.only && !o.only.has(ev.id)) || o.skip?.has(ev.id)) continue;
    if (done[ev.id] != null || waits(G, ev, t)) continue;
    const present = presentAt(G, ev);
    // one that goes on a while (ev.late, hours): it waits for you to come, until then, unless you turned it down
    if (!present && ev.late && t < ev.t + ev.late * HOUR && S.eventSkip?.[ev.id] == null) continue;
    // one you have not been asked about yet (you were busy: in a fight, in the Tomb, on the long road): it waits for
    // you to be free to be asked, up to HOLD hours; one you put off waits DECIDE minutes (game/live.js check, sim/chronicle.js)
    if (!present && heldFor(G, ev, t)) continue;
    if (!present && o.handOff?.(ev)) continue;
    if (!present && heldForOthers(G, ev, t, o)) continue;
    done[ev.id] = t;
    const why = ev.needs?.(G) || null, scene = why ? ev.altScene?.[why] : ev.scene;
    if (present && scene) {
      (S.eventPending ||= {})[ev.id] = t;
      if (G.scene(scene, ev, why)) return; // the scene (or the event played out around you) calls resolveEvent when it is over
      delete S.eventPending[ev.id];
    }
    settle(G, ev, present);
  }
  runSpans(G, t); // the events that last: opened, run and closed as the events above now stand (sim/spans.js)
}
// The event worth going to see that is happening now (from its first moment, the opening of its live version: never
// before it), wherever you are (the Chronicle takes you there: sim/chronicle.js): one you can see (it has a live
// version for the way it is going), not yet asked about, gone to, turned down or started, and not waiting for someone
// travelling with you. Busy when it comes, you are asked once you are free, up to HOLD hours after its time (runDirector
// waits for you that long). Put off, it waits DECIDE minutes from when you were asked; go, and it plays from its opening
// for you (game/live.js timeOf).
// { ev, why, start, def, how, near } or null. (game/live.js asks you.)
// How near you must be to an event to count as near it (asked there: stay and take part, or not): its own vicinity,
// or two and a half times the distance you count as there, and never less than 150.
export const vicinity = (def) => def.near ?? Math.max(def.r * 2.5, 150);
export const HOLD = 12;
export const DECIDE = 60;
// Whether an event can be put to you at all, as things stand: { why, def, start } or null.
export function askable(G, ev) {
  const S = G.S;
  if (!ev.live || ev.secret) return null;
  if (G.coop?.story?.theirs(ev.id)) return null; // (a co-op world: another player is taking part in it, game/coopstory.js)
  if (ev.after?.some((id) => outcome(S, id) == null)) return null; // asked about once what it comes after is over
  if (whoWithYou(G, ev, S.t)) return null;
  const why = ev.needs?.(G) || null;
  if (!(why ? ev.altScene?.[why] : ev.scene)) return null; // going a way there is nothing to see
  const def = ev.live(G, why);
  if (!def) return null;
  return { why, def, start: ev.t + Math.min(0, def.beats[0]?.m || 0) * MIN };
}
const untouched = (S, id) => S.arcsDone[id] == null && S.eventAsked?.[id] == null && S.eventSkip?.[id] == null && S.eventJoin?.[id] == null;
// asked about, and put off: neither gone to nor turned down
const undecided = (S, id) => S.eventAsked?.[id] != null && S.eventSkip?.[id] == null && S.eventJoin?.[id] == null;
// (runDirector) a game that puts events to you (Game.asks), and this one not yet put to you, or you are still deciding
function heldFor(G, ev, t) {
  const S = G.S;
  if (!G.asks?.()) return false;
  if (untouched(S, ev.id) ? t >= dueAt(G, ev) + HOLD * HOUR : !(undecided(S, ev.id) && t < S.eventAsked[ev.id] + DECIDE * MIN)) return false;
  return !!askable(G, ev);
}
// (runDirector, a co-op world's host) the other players were asked when it opened, as you were, and nobody has it yet:
// they have as long to decide
function heldForOthers(G, ev, t, o) {
  if (!o.others?.(ev)) return false;
  const a = askable(G, ev);
  return !!a && t < a.start + DECIDE * MIN;
}
export function dueSoon(G, t) {
  const S = G.S;
  for (const ev of ORDER) {
    if (ev.t - 6 * HOUR > t) break;
    if (!ev.live || ev.secret || !untouched(S, ev.id)) continue;
    const a = askable(G, ev);
    if (!a) continue;
    const { why, def, start } = a;
    if (t < start || t > dueAt(G, ev) + ((ev.late || 0) + HOLD) * HOUR) continue;
    const near = G.playerNear(def.at.x, def.at.z, vicinity(def), ev.abroad || null);
    return { ev, why, start, def, how: near ? null : ev.involves(G, why), near };
  }
  return null;
}
// An event going on (or about to be: S.t < start) where you stand that you were asked about before, and are not part of: you closed the Chronicle on
// it, or said no, and came all the same. In the shape of dueSoon's, or null. (game/live.js puts it to you again.)
export function cameTo(G, t) {
  const S = G.S;
  let soon = null;
  for (const ev of ORDER) {
    if (ev.t - 6 * HOUR > t) break;
    if (!ev.live || ev.secret || S.arcsDone[ev.id] != null || S.eventJoin?.[ev.id] != null || (S.eventAsked?.[ev.id] ?? S.eventSkip?.[ev.id]) == null) continue;
    if (t > Math.max(ev.t + (ev.late || 0) * HOUR, undecided(S, ev.id) ? S.eventAsked[ev.id] + DECIDE * MIN : 0)) continue;
    const a = askable(G, ev);
    if (!a || !G.playerNear(a.def.at.x, a.def.at.z, a.def.r, ev.abroad || null)) continue;
    if (t >= a.start) return { ev, ...a, how: null, near: true };
    soon ||= { ev, ...a, how: null, near: true }; // (its people are not there yet)
  }
  return soon;
}
// A scene of an event is over (game/scenes.js finish): settle it, as it now stands.
export function resolveEvent(G, id, present = true) {
  const ev = BY_ID[id];
  if (ev && G.S.eventPending?.[id] != null) settle(G, ev, present);
}
// Where your world has left the story: [{ id, label, t, how, note }], in order.
export function divergences(S) {
  return ORDER.filter((e) => S.outcomes?.[e.id] && S.outcomes[e.id].how !== 'story' && S.outcomes[e.id].note)
    .map((e) => ({ id: e.id, label: e.label || e.id, secret: !!e.secret, ...S.outcomes[e.id] }));
}
export function upcoming(t, n = 3) { return TIMELINE.filter((e) => e.t > t).slice(0, n); }
