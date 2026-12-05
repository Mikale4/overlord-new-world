// The canon timeline. Events fire on the game clock whether or not the player is there.
// When the player is nearby, the game may play the event physically (G.scene); otherwise it resolves
// off-screen. What the player has done before decides whether it happens as the story has it, or otherwise.
import { DAY, HOUR } from './time.js';
import { PLACES } from '../world/geo.js';

const at = (d, h = 0) => d * DAY + h * HOUR;
const P = (id, r) => ({ x: PLACES[id].x, z: PLACES[id].z, r });
const alive = (G, id) => !!G.S.npcs[id]?.alive;
const withYou = (G, id) => !!G.S.npcs[id]?.inParty;
const names = (G, ids) => { const n = ids.map((id) => G.S.npcs[id]?.name || id); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0] || ''; };
const SWORDS = ['peter', 'lukrut', 'ninya', 'dyne'];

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
  { id: 'gazef_leaves', t: at(2, 8), run(G) {
    G.npcSet('gazef', { away: true });
    for (let i = 0; i < 4; i++) G.npcSet('gazef_soldier_' + i, { away: true });
    G.npcSet('ainz', { away: true });
  } },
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
    for (const id of ['momon', 'nabe', 'nfirea', 'peter', 'lukrut', 'ninya', 'dyne']) G.npcSet(id, { away: true });
    G.team('swords', { status: 'quest' });
    G.chronicle('Nfirea Bareare hires Momon by name to escort him to Carne for herbs. The Swords of Darkness come along.', 'erantel');
  } },
  { id: 'hamsuke', label: 'Momon and the Wise King of the Forest', t: at(5, 14), where: P('wiseking', 70), scene: 'hamsuke_tamed', hinge: 'the Wise King of the Forest alive in its hollow',
    needs: (G) => (G.flag('hamsuke.dead') ? 'slain' : null),
    alt(G, present) {
      G.chronicle('Momon\'s party searches for the Wise King of the Forest, but finds only signs that someone else got there first.', 'wiseking', { seen: present });
      G.rumor('hamsuke_gone', 'the Wise King of the Forest is gone. Someone defeated it before Momon could.', 'carne');
      return 'The Wise King of the Forest was dead before Momon came for it: Momon rides no Hamsuke.';
    },
    run(G, present) {
    G.setFlag('hamsuke.gone', 1);
    G.chronicle('In the Great Forest, Momon faces the Wise King of the Forest. The legendary beast submits at once and becomes his mount, "Hamsuke".', 'wiseking', { seen: present });
    G.rumor('hamsuke', 'Momon tamed the Wise King of the Forest! He rides into town on the great silver beast.', 'erantel', { delay: 1 });
  } },
  { id: 'trip_return', t: at(6, 17), run(G) {
    for (const id of ['momon', 'nabe', 'nfirea', 'peter', 'lukrut', 'ninya', 'dyne']) G.npcSet(id, { away: false });
    G.team('swords', { status: 'town' });
  } },
  { id: 'clementine', label: 'Clementine at the Bareare shop', t: at(6, 19.5), where: { x: 692, z: 705, r: 30 }, scene: 'ambush_bareare', who: ['nfirea'], wait: 48,
    hinge: 'Clementine alive, and Nfirea Bareare at home (she waits for him up to two days)',
    needs: (G) => (G.flag('clementine.dead') ? 'slain' : !alive(G, 'nfirea') || withYou(G, 'nfirea') ? 'no_nfirea' : null),
    alt(G, present, why) {
      if (why === 'slain') return 'Clementine was killed before she could take Nfirea: the Swords of Darkness live, and the Dance of Death has no captive.';
      const dead = swordsDie(G);
      G.chronicle(`Clementine comes to the Bareare shop for Nfirea, and he is not there.${dead.length ? ` She kills ${names(G, dead)}, who walk in on her.` : ' She leaves with nothing.'}`, 'erantel', { seen: present });
      return `Clementine came for Nfirea Bareare and did not find him${dead.length ? `; she killed ${names(G, dead)}` : ''}. The Dance of Death has no captive.`;
    },
    run(G, present) {
      const dead = swordsDie(G);
      G.setFlag('nfirea.taken', 1);
      G.npcSet('nfirea', { away: true });
      G.chronicle(dead.length === 4 ? 'The former Black Scripture member Clementine murders the Swords of Darkness at the Bareare shop and kidnaps Nfirea for his talent.'
        : `Clementine attacks the Bareare shop${dead.length ? ` and kills ${names(G, dead)}` : ', but the Swords of Darkness survive'}. She escapes with Nfirea.`, 'erantel', { seen: present });
    } },
  { id: 'dance_of_death', label: 'The Dance of Death', t: at(6, 21), where: { x: 660, z: 680, r: 160 }, scene: 'cemetery_outbreak', altScene: { no_captive: 'cemetery_outbreak' }, after: ['clementine'],
    hinge: 'Khajit alive in the crypt under the cemetery, and Nfirea taken by Clementine (without him, a lesser rite)',
    needs: (G) => (G.flag('khajit.dead') ? 'khajit_dead' : !G.flag('nfirea.taken') ? 'no_captive' : null),
    alt(G, present, why) {
      G.setFlag('zurrernorn.gone', 1);
      if (why === 'khajit_dead') {
        G.chronicle('Night falls on E-Rantel\'s cemetery, and nothing rises. Khajit is destroyed, and Zurrernorn\'s rite will never be worked here.', 'erantel', { seen: present });
        return 'Khajit was destroyed before the night of his rite: the Dance of Death never happened.';
      }
      G.setFlag('cemetery.outbreak', 1);
      G.chronicle('Khajit Dale Badantel works the Dance of Death on the Orb of Death alone, without the captive it was meant to have. A few hundred of the dead claw out of E-Rantel\'s cemetery, not thousands, and the city guard holds them at the wall.', 'erantel', { seen: present });
      G.rumor('outbreak_small', 'the dead rose in the E-Rantel cemetery. A few hundred of them. The guard held the wall.', 'erantel', { delay: 0 });
      return 'The Dance of Death was a lesser rite: Khajit had no captive with Nfirea\'s talent. Hundreds of the dead rose, not thousands.';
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
      if (G.flag('nfirea.taken')) return 'rescue';
      return d === 'no_captive' ? 'lesser' : 'quiet';
    },
    alt(G, present, why) {
      G.setFlag('cemetery.outbreak', 0);
      if (why === 'quiet') return 'There was no outbreak for Momon to end: "Darkness" was not promoted that night.';
      const clem = !G.flag('clementine.dead');
      G.setFlag('nfirea.taken', 0); G.npcSet('nfirea', { away: false });
      G.setFlag('clementine.dead', 1);
      G.team('darkwarrior', { rank: 'gold', fame: 150 });
      if (why === 'rescue') {
        G.chronicle('With no rite to work, Clementine holds Nfirea in the crypt under the cemetery. Momon and Nabe find her there before dawn; Momon kills her and brings Nfirea home. The guild makes "Darkness" gold.', 'erantel', { seen: G.playerInErantel() });
        G.rumor('momon_rescue', 'Momon of "Darkness" brought the Bareare boy home alive, and killed the woman who took him. Gold plate now.', 'erantel');
        return 'Momon rescued Nfirea from Clementine without any Dance of Death, and was made gold, not mithril.';
      }
      G.setFlag('khajit.dead', 1);
      G.chronicle(`Momon and Nabe walk into the cemetery, destroy Khajit${clem ? ', kill Clementine' : ''} and end the lesser outbreak before dawn. The guild makes "Darkness" gold.`, 'erantel', { seen: G.playerInErantel() });
      G.rumor('momon_hero', 'Momon of "Darkness" put down the dead in the cemetery in a single night. The guild made him gold.', 'erantel');
      return 'Momon ended a lesser outbreak, and was made gold, not mithril.';
    },
    run(G) {
      G.setFlag('cemetery.outbreak', 0);
      G.chronicle('Momon and Nabe cut through the undead horde, destroy Khajit, kill Clementine and rescue Nfirea. Momon is promoted to mithril.', 'erantel', { seen: G.playerInErantel() });
      G.setFlag('nfirea.taken', 0); G.setFlag('khajit.dead', 1); G.setFlag('clementine.dead', 1);
      G.npcSet('nfirea', { away: false });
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
      const m = outcome(G.S, 'momon_ends');
      return m === 'story' || m === 'rescue' ? null : 'no_debt';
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
  { id: 'hideout_massacre', label: 'Shalltear at the Death Contract\'s cave', t: at(11, 23), where: P('hideout', 60), scene: 'shalltear_hideout', hinge: 'the Death Contract still in its cave, Brain Unglaus with them',
    needs: (G) => (G.flag('hideout.cleared') ? 'empty' : G.flag('brain.dead') ? 'no_brain' : null),
    alt(G, present, why) {
      if (why === 'empty') {
        G.chronicle('A vampire visits the hillside cave, but its occupants are already gone.', 'hideout', { spoiler: true });
        return 'Shalltear found the Death Contract\'s cave empty: you had already broken the company.';
      }
      G.setFlag('hideout.massacre', 1);
      G.chronicle('The vampire Shalltear Bloodfallen walks into the Death Contract\'s cave and kills everyone inside. Their leader, Brain Unglaus, was already dead; nobody gets out.', 'hideout', { seen: present, spoiler: !present });
      G.rumor('death_contract', 'the mercenary company Death Contract was wiped out in its own cave. Nobody got out to say what did it.', 'erantel');
      return 'Brain Unglaus was dead before Shalltear came: nobody fled the cave to tell of her.';
    },
    run(G, present) {
      G.setFlag('hideout.massacre', 1); G.setFlag('brain.fled', 1);
      G.chronicle('The vampire Shalltear Bloodfallen walks into the Death Contract\'s cave and kills almost everyone inside. Brain Unglaus, whose sword cannot scratch her, flees in terror.', 'hideout', { seen: present, spoiler: !present });
      G.rumor('death_contract', 'the mercenary company Death Contract was wiped out in its own cave. The one survivor babbled about a vampire.', 'erantel');
    } },
  { id: 'world_item', label: 'The World Item', secret: true, t: at(12, 3), after: ['hideout_massacre'], hinge: 'Shalltear out hunting after the cave, unhurt',
    needs: (G) => (G.flag('shalltear.repelled') ? 'repelled' : null),
    alt(G) {
      G.chronicle('Hurt by a stranger at the hillside cave, Shalltear Bloodfallen goes back to the Tomb before dawn. The Black Scripture never finds her.', 'tob', { spoiler: true });
      return 'You drove Shalltear off at the hillside cave: the Black Scripture never found her, and there was no vampire to hunt.';
    },
    run(G) { G.chronicle('Shalltear Bloodfallen falls under mind control from a World Item wielded by the Black Scripture.', 'tob', { spoiler: true }); } },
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
  { id: 'god_battle', t: at(14, 22), where: { x: 600, z: 150, r: 220 }, scene: 'god_battle', after: ['world_item'], needs: (G) => (outcome(G.S, 'world_item') !== 'story' ? 'no_vampire' : null), alt: () => null, run(G, present) {
    G.chronicle('Ainz Ooal Gown fights his mind-controlled Floor Guardian Shalltear in the northern forest. The sky flashes with super-tier magic for hours. Ainz wins, and resurrects her.', 'tob', { seen: present, spoiler: !present });
    G.rumor('lights', 'people on the north road saw the sky over the forest light up like day, again and again, all night.', 'carne');
  } },
  { id: 'adamantite', t: at(15, 12), after: ['god_battle'], needs: (G) => (outcome(G.S, 'god_battle') !== 'story' ? 'no_vampire' : null), alt: () => null, run(G) {
    for (const id of ['moknach', 'belliba', 'momon', 'nabe']) G.npcSet(id, { away: false });
    for (const t of ['rainbow', 'heavenwolf']) G.team(t, { status: 'town' });
    G.team('darkwarrior', { rank: 'adamantite', status: 'town', fame: 900 });
    G.rumor('momon_adamantite', 'Momon slew a vampire that killed Igvarge of Kralgra. E-Rantel finally has an adamantite team: "Darkness".', 'erantel');
    G.chronicle('Momon reports the vampire destroyed and is promoted to adamantite, the highest rank.', 'erantel');
  } },
  { id: 'lizard_first', label: 'The first army at the lake', t: at(33, 7), where: P('greenclaw', 80), scene: 'lizard_defense', altScene: { no_zaryusu: 'lizard_defense', with_you: 'lizard_defense' },
    who: ['zaryusu'], wait: 72, hinge: 'Zaryusu Shasha alive, and at the lake to unite the five tribes',
    needs: (G) => (!alive(G, 'zaryusu') ? 'no_zaryusu' : withYou(G, 'zaryusu') ? 'with_you' : null),
    alt(G, present, why) {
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
    needs: (G) => (!alive(G, 'zaryusu') ? 'no_zaryusu' : withYou(G, 'zaryusu') ? 'with_you' : null),
    alt(G, present, why) {
      lizardsSubmit(G, present, why === 'no_zaryusu' ? 'There is no Zaryusu Shasha for him to raise as a show of mercy.' : 'Zaryusu Shasha, away with you, is not among the champions.');
      return why === 'no_zaryusu' ? 'Zaryusu Shasha was already dead: there was no champion for Ainz Ooal Gown to raise.' : 'Zaryusu Shasha was away with you, and did not face Cocytus.';
    },
    run(G, present) { lizardsSubmit(G, present, 'Ainz Ooal Gown resurrects Zaryusu Shasha as a show of mercy.'); } },
  { id: 'capital_riot', t: at(58, 0), run(G) {
    G.rumor('jaldabaoth', 'fires and riots in the royal capital: a demon emperor called Jaldabaoth attacked, and demons walked the streets behind a wall of flame.', 'erantel', { offmap: true });
    G.chronicle('In the royal capital, "Jaldabaoth" (Demiurge in disguise) stages a demon attack to steal goods and people. Momon and the adamantite team Blue Rose "drive him off".', 'kingdom', { spoiler: true });
    G.nation('kingdom', { stability: -6, economy: -4 });
    // a block of the merchant district burns to the shells (world/reestize.js FIRE); its families shelter in the temple
    G.setFlag('capital.fire', 1);
    if (G.S.abroad?.region === 'capital') G.journal('Fire in the merchant district! Smoke over the rooftops, screaming in the streets, and things with wings in the smoke. By dawn a whole block east of the plaza is burned to the shells.', true);
  } },
  { id: 'capital_rebuilt', t: at(110, 0), run(G) {
    G.setFlag('capital.rebuilt', 1);
    G.rumor('capital_rebuilt', 'they\'ve rebuilt the burned streets in the capital, new houses where the demons\' fire went through. The nobles paid for it, and made sure everyone knew.', 'erantel', { offmap: true });
  } },
  { id: 'momon_hero', t: at(60, 0), run(G) {
    G.rumor('momon_capital', 'Momon of E-Rantel fought the demon Jaldabaoth in the capital and drove him away. He\'s the Kingdom\'s greatest hero now.', 'erantel', { offmap: true });
    // no vampire to slay made him adamantite in a fortnight; the capital does it now
    if (G.S.teams.darkwarrior && G.S.teams.darkwarrior.rank !== 'adamantite') {
      G.team('darkwarrior', { rank: 'adamantite', fame: 900 });
      G.chronicle('After the night of the demons in the capital, the guild makes Momon\'s team "Darkness" adamantite.', 'erantel');
    }
  } },
  { id: 'ultimatum', t: at(140, 0), run(G) {
    G.rumor('ultimatum', 'the Empire will march on the Katze Plains this autumn as always — but this year it claims an ally: a magic caster king named Ainz Ooal Gown, who says E-Rantel is rightfully his.', 'erantel', { offmap: true });
    G.relation('kingdom|empire', -15);
    G.chronicle('Emperor Jircniv, after visiting Nazarick, declares that E-Rantel belongs to his ally Ainz Ooal Gown and demands the Kingdom hand it over.', 'empire');
  } },
  { id: 'muster', t: at(150, 8), run(G) {
    G.setFlag('katze.camp', 1);
    G.chronicle('The Kingdom musters some 240,000 conscripts at the Katze Plains.', 'katze');
    G.rumor('muster', 'every village had to send men to the Katze Plains. Two hundred thousand of them, or more.', 'erantel');
    G.careerEvent?.('muster');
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
  { id: 'guild_reform', t: at(180, 8), run(G) {
    G.rumor('guild_reform', 'the Sorcerer King wants adventurers to be true explorers, not monster exterminators. The guild is changing.', 'erantel');
    G.chronicle('Guildmaster Ainzach agrees to the Sorcerer King\'s plan to turn the Adventurers\' Guild into a body of explorers.', 'erantel');
  } },
];

// ------------------------------------------------------------------ what the events share
function carneRaid(G, present, parents) {
  G.setFlag('carne.raided', 1);
  const dead = G.killPlaceNPCs('carne', 'carne_raid', 1, 'Killed by knights in the raid on Carne');
  G.chronicle(`Knights attack Carne Village. ${dead ? `${dead} villagers are killed${parents ? '' : ', including Enri Emmot\'s parents'}` : 'The villagers barely escape'}. A masked magic caster calling himself Ainz Ooal Gown appears with a hulking undead knight and slaughters the attackers.`, 'carne', { seen: present });
  G.rumor('carne_raid', 'knights attacked Carne Village, and a masked magic caster named Ainz Ooal Gown saved the survivors with a monstrous undead knight.', 'carne');
  G.npcSet('ainz', { away: false, place: 'carne' });
}
// Clementine at the shop: the Swords of Darkness who walk in on her die, unless you saved them (those travelling
// with you are not there). Who died.
function swordsDie(G) {
  if (G.flag('swords.saved')) return [];
  const dead = SWORDS.filter((id) => alive(G, id) && !withYou(G, id));
  for (const id of dead) G.npcDie(id, 'Murdered by Clementine at the Bareare shop');
  if (SWORDS.every((id) => !alive(G, id))) G.team('swords', { alive: false });
  return dead;
}
function lizardsSubmit(G, present, zaryusu) {
  G.setFlag('lizardmen.subjugated', 1);
  const shasryu = alive(G, 'shasryu') && !withYou(G, 'shasryu');
  if (shasryu) G.npcDie('shasryu', 'Fell fighting the Floor Guardian Cocytus');
  G.chronicle(`The Floor Guardian Cocytus defeats the lizardmen's champions alone${shasryu ? ', Chief Shasryu Shasha among them' : ''}. The tribes submit to Ainz Ooal Gown. ${zaryusu}`, 'greenclaw', { seen: present });
  G.rumor('lizard_war2', 'the lizardmen of the great lake now serve some undead king.', 'greenclaw', { slow: 2 });
  G.factionRep('lizardmen', 0);
}
function katze(G, present, gazef) {
  G.chronicle(`At the Katze Plains, Ainz Ooal Gown casts the super-tier spell Iä Shub-Niggurath. Some 70,000 soldiers die instantly; five Dark Youngs trample the rest.${gazef ? ' Gazef Stronoff dies in a duel with the Sorcerer King.' : ''}`, 'katze', { seen: present });
  if (gazef) G.npcDie('gazef', 'Killed in a duel with the Sorcerer King at the Katze Plains');
  G.setFlag('katze.camp', 0);
  G.nation('kingdom', { military: -45, stability: -20, economy: -10 });
  G.nationSet('sorcerer', { exists: true, military: 100, economy: 30, stability: 60, desc: 'A kingdom ruled by the undead Sorcerer King Ainz Ooal Gown from E-Rantel. Its undead labourers and Death Knight patrols are feared, but its laws are applied with strange fairness.' });
  G.rumor('massacre', 'the Kingdom\'s army was annihilated at Katze. Black monsters the size of towers... my cousin was there. He won\'t talk any more.', 'erantel', { delay: 0.5 });
  G.careerEvent?.('massacre', present);
}

// ------------------------------------------------------------------ running them
const ORDER = [...TIMELINE].sort((a, b) => a.t - b.t);
const BY_ID = Object.fromEntries(TIMELINE.map((e) => [e.id, e]));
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
  if (!ev.who?.some((id) => alive(G, id) && withYou(G, id))) return false;
  return t < ev.t + (ev.wait ?? 24) * HOUR;
}
// The story's version, or what happens instead; what happened is kept.
function settle(G, ev, present) {
  const S = G.S, why = ev.needs?.(G) || null;
  if (S.eventPending) delete S.eventPending[ev.id];
  (S.outcomes ||= {})[ev.id] = { how: why || 'story', t: S.t, note: null };
  if (!why) return ev.run(G, present);
  const note = ev.alt ? ev.alt(G, present, why) : null;
  S.outcomes[ev.id].note = note || null;
}
// Advance: fire due events in order of their times. present = the player within the event's radius (and awake and
// free). While a scene of one plays, the rest wait for it. One whose scene was left unfinished (the game was
// reloaded in the middle of it, or you fell in its fight) fires again: you see it again if you are still there.
export function runDirector(G, t) {
  const S = G.S, done = S.arcsDone;
  for (const id of Object.keys(S.eventPending || {})) {
    if (G.scenes?.active?.ev?.id === id) return;
    delete S.eventPending[id];
    delete done[id];
  }
  for (const ev of ORDER) {
    if (ev.t > t) break;
    if (done[ev.id] != null || waits(G, ev, t)) continue;
    done[ev.id] = t;
    const why = ev.needs?.(G) || null, scene = why ? ev.altScene?.[why] : ev.scene;
    const present = !!ev.where && G.playerNear(ev.where.x, ev.where.z, ev.where.r) && G.canWitness();
    if (present && scene) {
      (S.eventPending ||= {})[ev.id] = t;
      if (G.scene(scene, ev)) return; // the scene calls resolveEvent when it is over
      delete S.eventPending[ev.id];
    }
    settle(G, ev, present);
  }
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
