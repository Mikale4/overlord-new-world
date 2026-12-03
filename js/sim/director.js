// The canon timeline. Events fire on the game clock whether or not the player is there.
// When the player is nearby, the game may play the event physically (G.scene); otherwise it resolves
// off-screen. Earlier player actions change the outcome (flags such as 'hamsuke.dead' or 'swords.saved').
import { DAY, HOUR } from './time.js';
import { PLACES } from '../world/geo.js';

const at = (d, h = 0) => d * DAY + h * HOUR;
const P = (id, r) => ({ x: PLACES[id].x, z: PLACES[id].z, r });

// Event fields: id, t, where {x,z,r} (presence radius), scene (physical scene id), run(G, present)
export const TIMELINE = [
  { id: 'arrival', t: at(0, 0), run(G) {
    G.chronicle('The Great Tomb of Nazarick appears in the grasslands west of Carne Village. Its master, the overlord Momonga, finds the game he played for twelve years has become real.', 'nazarick', { spoiler: true });
  } },
  { id: 'hollin_raid', t: at(0, 15), where: P('hollin', 70), scene: 'raid_hollin', run(G, present) {
    if (G.flag('hollin.saved')) return;
    G.setFlag('hollin.burned', 1);
    const dead = G.killPlaceNPCs('hollin', 'hollin_raid', 0.7, 'Killed when knights burned Hollin');
    G.chronicle(`Knights in Baharuth Empire armour burn Hollin Hamlet. ${dead} villagers die; the rest flee into the forest.`, 'hollin', { seen: present });
    G.rumor('hollin_burned', 'Hollin Hamlet was burned to the ground by knights wearing the Empire\'s armour.', 'hollin');
    G.factionRep('hollin', -0);
  } },
  { id: 'mirror', t: at(1, 8), run(G) {
    G.chronicle('Using a Mirror of Remote Viewing, Ainz Ooal Gown watches knights attack a nearby village, and decides to intervene.', 'nazarick', { spoiler: true });
  } },
  { id: 'carne_raid', t: at(1, 10), where: P('carne', 80), scene: 'raid_carne', run(G, present) {
    G.setFlag('carne.raided', 1);
    const dead = G.killPlaceNPCs('carne', 'carne_raid', 1, 'Killed by knights in the raid on Carne');
    G.chronicle(`Knights attack Carne Village. ${dead ? dead + ' villagers are killed, including Enri Emmot\'s parents' : 'The villagers barely escape'}. A masked magic caster calling himself Ainz Ooal Gown appears with a hulking undead knight and slaughters the attackers.`, 'carne', { seen: present });
    G.rumor('carne_raid', 'knights attacked Carne Village, and a masked magic caster named Ainz Ooal Gown saved the survivors with a monstrous undead knight.', 'carne');
    G.npcSet('ainz', { away: false, place: 'carne' });
  } },
  { id: 'gazef_arrives', t: at(1, 15.5), run(G) {
    G.npcSet('gazef', { away: false, place: 'carne' });
    for (let i = 0; i < 4; i++) G.npcSet('gazef_soldier_' + i, { away: false, place: 'carne' });
    G.chronicle('Warrior-Captain Gazef Stronoff arrives at Carne with his soldiers, hunting the knights who have been burning border villages.', 'carne');
    G.rumor('gazef_carne', 'Warrior-Captain Gazef Stronoff himself rode out to the border villages.', 'carne');
  } },
  { id: 'sunlight', t: at(1, 19.5), where: P('carne', 90), scene: 'sunlight_carne', run(G, present) {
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
  { id: 'herb_trip', t: at(4, 8), run(G) {
    for (const id of ['momon', 'nabe', 'nfirea', 'peter', 'lukrut', 'ninya', 'dyne']) G.npcSet(id, { away: true });
    G.team('swords', { status: 'quest' });
    G.chronicle('Nfirea Bareare hires Momon by name to escort him to Carne for herbs. The Swords of Darkness come along.', 'erantel');
  } },
  { id: 'hamsuke', t: at(5, 14), where: P('wiseking', 70), scene: 'hamsuke_tamed', run(G, present) {
    if (G.flag('hamsuke.dead') || G.flag('hamsuke.player')) {
      G.chronicle('Momon\'s party searches for the Wise King of the Forest, but finds only signs that someone else got there first.', 'wiseking', { seen: present });
      G.rumor('hamsuke_gone', 'the Wise King of the Forest is gone. Someone defeated it before Momon could.', 'carne');
      return;
    }
    G.setFlag('hamsuke.gone', 1);
    G.chronicle('In the Great Forest, Momon faces the Wise King of the Forest. The legendary beast submits at once and becomes his mount, "Hamsuke".', 'wiseking', { seen: present });
    G.rumor('hamsuke', 'Momon tamed the Wise King of the Forest! He rides into town on the great silver beast.', 'erantel', { delay: 1 });
  } },
  { id: 'trip_return', t: at(6, 17), run(G) {
    for (const id of ['momon', 'nabe', 'nfirea', 'peter', 'lukrut', 'ninya', 'dyne']) G.npcSet(id, { away: false });
    G.team('swords', { status: 'town' });
  } },
  { id: 'clementine', t: at(6, 19.5), where: { x: 692, z: 705, r: 30 }, scene: 'ambush_bareare', run(G, present) {
    if (G.flag('clementine.dead')) return;
    if (!G.flag('swords.saved')) {
      for (const id of ['peter', 'lukrut', 'ninya', 'dyne']) G.npcDie(id, 'Murdered by Clementine at the Bareare shop');
      G.team('swords', { alive: false });
    }
    G.npcSet('nfirea', { away: true });
    G.chronicle(G.flag('swords.saved') ? 'Clementine attacks the Bareare shop, but the Swords of Darkness survive. She escapes with Nfirea.' : 'The former Black Scripture member Clementine murders the Swords of Darkness at the Bareare shop and kidnaps Nfirea for his talent.', 'erantel', { seen: present });
  } },
  { id: 'dance_of_death', t: at(6, 21), where: { x: 660, z: 680, r: 160 }, scene: 'cemetery_outbreak', run(G, present) {
    if (G.flag('khajit.dead')) return;
    G.setFlag('cemetery.outbreak', 1);
    G.chronicle('Khajit Dale Badantel of Zurrernorn uses Nfirea and the Orb of Death to perform the "Dance of Death". Thousands of undead pour out of E-Rantel\'s cemetery.', 'erantel', { seen: present });
    G.rumor('outbreak', 'the dead rose in the E-Rantel cemetery. Thousands of them.', 'erantel', { delay: 0 });
  } },
  { id: 'momon_ends', t: at(7, 0.5), run(G) {
    G.setFlag('cemetery.outbreak', 0);
    if (!G.flag('khajit.dead')) G.chronicle('Momon and Nabe cut through the undead horde, destroy Khajit, kill Clementine and rescue Nfirea. Momon is promoted to mithril.', 'erantel', { seen: G.playerInErantel() });
    G.npcSet('nfirea', { away: false });
    G.team('darkwarrior', { rank: 'mithril', fame: 300 });
    G.rumor('momon_hero', 'Momon of "Darkness" ended the undead outbreak in a single night. The guild made him mithril rank on the spot.', 'erantel');
  } },
  { id: 'goblins', t: at(8, 12), run(G) {
    G.setFlag('carne.goblins', 1);
    G.chronicle('Enri Emmot blows a horn given to her by Ainz Ooal Gown and summons a troop of goblins, who swear loyalty to her.', 'carne');
    G.rumor('carne_goblins', 'Carne Village is guarded by goblins now — tame ones, who call the Emmot girl "General".', 'carne');
    for (let i = 0; i < 4; i++) G.npcSet('carne_goblin_' + i, { away: false });
  } },
  { id: 'bareare_move', t: at(9, 10), run(G) {
    for (const id of ['lizzie', 'nfirea']) G.npcSet(id, { place: 'carne', home: 'carne_store', work: 'carne_store:work' });
    G.chronicle('Lizzie and Nfirea Bareare move to Carne Village under Ainz Ooal Gown\'s protection to research potions.', 'carne');
    G.rumor('bareare_move', 'the Bareares closed their shop and moved out to Carne. People say a great magic caster is paying them.', 'erantel');
  } },
  { id: 'carne_rebuilt', t: at(12, 8), run(G) { G.setFlag('carne.rebuilt', 1); } },
  { id: 'palisade1', t: at(14, 8), run(G) { G.setFlag('carne.palisade', 0.25); } },
  { id: 'palisade2', t: at(18, 8), run(G) { G.setFlag('carne.palisade', 0.5); } },
  { id: 'palisade3', t: at(24, 8), run(G) { G.setFlag('carne.palisade', 0.75); } },
  { id: 'palisade4', t: at(30, 8), run(G) { G.setFlag('carne.palisade', 1); G.chronicle('Carne Village finishes a wooden palisade around its homes.', 'carne'); } },
  { id: 'hideout_massacre', t: at(11, 23), where: P('hideout', 60), scene: 'shalltear_hideout', run(G, present) {
    if (!G.flag('hideout.cleared')) {
      G.setFlag('hideout.massacre', 1);
      G.chronicle('The vampire Shalltear Bloodfallen walks into the Death Contract\'s cave and kills almost everyone inside. Brain Unglaus, whose sword cannot scratch her, flees in terror.', 'hideout', { seen: present, spoiler: !present });
      G.rumor('death_contract', 'the mercenary company Death Contract was wiped out in its own cave. The one survivor babbled about a vampire.', 'erantel');
    } else G.chronicle('A vampire visits the hillside cave, but its occupants are already gone.', 'hideout', { spoiler: true });
  } },
  { id: 'world_item', t: at(12, 3), run(G) { G.chronicle('Shalltear Bloodfallen falls under mind control from a World Item wielded by the Black Scripture.', 'tob', { spoiler: true }); } },
  { id: 'vampire_hunt', t: at(13, 9), run(G) {
    G.rumor('vampire_hunt', 'the guild is sending Kralgra, Rainbow and Heavenly Wolf with Momon to hunt a vampire in the northern forest.', 'erantel', { delay: 0 });
    for (const t of ['kralgra', 'rainbow', 'heavenwolf', 'darkwarrior']) G.team(t, { status: 'quest' });
    for (const id of ['igvarge', 'moknach', 'belliba', 'momon', 'nabe']) G.npcSet(id, { away: true });
  } },
  { id: 'igvarge', t: at(13, 20), run(G) {
    G.npcDie('igvarge', 'Killed by the vampire in the northern forest');
    G.team('kralgra', { alive: false });
    G.chronicle('Igvarge of Kralgra rushes ahead to claim glory and is killed by Shalltear.', 'tob');
  } },
  { id: 'god_battle', t: at(14, 22), where: { x: 600, z: 150, r: 220 }, scene: 'god_battle', run(G, present) {
    G.chronicle('Ainz Ooal Gown fights his mind-controlled Floor Guardian Shalltear in the northern forest. The sky flashes with super-tier magic for hours. Ainz wins, and resurrects her.', 'tob', { seen: present, spoiler: !present });
    G.rumor('lights', 'people on the north road saw the sky over the forest light up like day, again and again, all night.', 'carne');
  } },
  { id: 'adamantite', t: at(15, 12), run(G) {
    for (const id of ['moknach', 'belliba', 'momon', 'nabe']) G.npcSet(id, { away: false });
    for (const t of ['rainbow', 'heavenwolf']) G.team(t, { status: 'town' });
    G.team('darkwarrior', { rank: 'adamantite', status: 'town', fame: 900 });
    G.rumor('momon_adamantite', 'Momon slew a vampire that killed Igvarge of Kralgra. E-Rantel finally has an adamantite team: "Darkness".', 'erantel');
    G.chronicle('Momon reports the vampire destroyed and is promoted to adamantite, the highest rank.', 'erantel');
  } },
  { id: 'lizard_first', t: at(33, 7), where: P('greenclaw', 80), scene: 'lizard_defense', run(G, present) {
    G.chronicle('An undead army led by an elder lich marches on the lizardmen. The five tribes, united by Zaryusu Shasha, destroy it in the marshes.', 'greenclaw', { seen: present });
    G.rumor('lizard_war1', 'the lizardmen in the great lake fought off an army of undead.', 'greenclaw', { slow: 1.5 });
  } },
  { id: 'lizard_second', t: at(36, 10), where: P('greenclaw', 80), scene: 'cocytus', run(G, present) {
    G.setFlag('lizardmen.subjugated', 1);
    G.npcDie('shasryu', 'Fell fighting the Floor Guardian Cocytus');
    G.chronicle('The Floor Guardian Cocytus defeats the lizardmen\'s champions alone. The tribes submit to Ainz Ooal Gown, who resurrects Zaryusu Shasha as a show of mercy.', 'greenclaw', { seen: present });
    G.rumor('lizard_war2', 'the lizardmen of the great lake now serve some undead king.', 'greenclaw', { slow: 2 });
    G.factionRep('lizardmen', 0);
  } },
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
  { id: 'momon_hero', t: at(60, 0), run(G) { G.rumor('momon_capital', 'Momon of E-Rantel fought the demon Jaldabaoth in the capital and drove him away. He\'s the Kingdom\'s greatest hero now.', 'erantel', { offmap: true }); } },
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
  { id: 'massacre', t: at(160, 12), where: { x: 790, z: 878, r: 200 }, scene: 'katze_spectacle', run(G, present) {
    G.chronicle('At the Katze Plains, Ainz Ooal Gown casts the super-tier spell Iä Shub-Niggurath. Some 70,000 soldiers die instantly; five Dark Youngs trample the rest. Gazef Stronoff dies in a duel with the Sorcerer King.', 'katze', { seen: present });
    G.npcDie('gazef', 'Killed in a duel with the Sorcerer King at the Katze Plains');
    G.setFlag('katze.camp', 0);
    G.nation('kingdom', { military: -45, stability: -20, economy: -10 });
    G.nationSet('sorcerer', { exists: true, military: 100, economy: 30, stability: 60, desc: 'A kingdom ruled by the undead Sorcerer King Ainz Ooal Gown from E-Rantel. Its undead labourers and Death Knight patrols are feared, but its laws are applied with strange fairness.' });
    G.rumor('massacre', 'the Kingdom\'s army was annihilated at Katze. Black monsters the size of towers... my cousin was there. He won\'t talk any more.', 'erantel', { delay: 0.5 });
    G.careerEvent?.('massacre', present);
  } },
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

// Advance: fire due events in order. present = player within the event's radius (and awake & free).
export function runDirector(G, t) {
  const done = G.S.arcsDone;
  for (const ev of TIMELINE) {
    if (done[ev.id] || ev.t > t) continue;
    done[ev.id] = t;
    const present = !!ev.where && G.playerNear(ev.where.x, ev.where.z, ev.where.r) && G.canWitness();
    if (present && ev.scene && G.scene(ev.scene, ev)) continue; // the scene will call G.resolveScene later
    ev.run(G, present);
  }
}
export function resolveEvent(G, id, present = true) {
  const ev = TIMELINE.find((e) => e.id === id);
  if (ev) ev.run(G, present);
}
export function upcoming(t, n = 3) { return TIMELINE.filter((e) => e.t > t).slice(0, n); }
