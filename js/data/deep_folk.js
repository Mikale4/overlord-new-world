// The people of the Tomb's other floors (Stage 2 of the Nazarick expansion): who keeps each floor a guest can be
// taken to, how this game draws them, and where each of them is at every hour (game/floor.js puts them on the
// floor while you are there; whereNow answers for them when you are not).
//
// Who is here, and who is not:
//  - The floors are kept by the kinds of creature the story says live on them: the undead of the catacombs (armed
//    skeletons, ghouls, zombies, wraiths), the vampire brides who wait on the Guardian of those floors, the frost
//    spirits of the Fifth Floor and the wraiths that guard its Frozen Prison, the demons of the Seventh Floor, the
//    golems and lich clerks of the Great Library, the Death Knights and elder liches of the Hall of Statues.
//  - Each one here is this game's own: the story names none of them, so each is given a post, a day and a look of
//    its own, and told apart by them (README: "The rest of the Tomb"). Their lines are written for this game.
//  - The story's named characters who keep these floors (each floor's Guardian, and the Area Guardians) are not
//    drawn here: this game puts no new figure of them on these floors (data/nazarick_folk.js still describes them).
//  - Where the story gives a floor a named keeper, this game puts a character of its own in that post: a person
//    made up for this game, with a name, a look, a day and a manner of their own, who is not a figure of the
//    story's character and does not stand in for them (README: "The Tomb's own residents"). They are marked
//    `own: true`. The story's people who hold those posts are still not drawn.
//
// Their days follow the rules of data/household.js; the undead, golems and spirits keep their posts round the clock.
import { F1_PLACES, F2_PLACES, F3_PLACES, F4_PLACES, F7_PLACES, F8_PLACES, F10_PLACES, TREASURY_PLACES } from '../world/deep.js';
import { FIFTH_PLACES } from '../world/tomb.js';
import { household } from './household.js';
import { dayOf, hourOf } from '../sim/time.js';

const ALL = (place, doing, act) => [[0, 24, place, doing, act]];
// One of the Tomb's own residents (made up for this game): what their record says of them.
const OWN = 'Made up for this game: a character of its own, not one of the story\'s';
const own = (p) => ({ own: true, unknown: [], ...p, record: [...p.record, OWN] });
const guard = (armor, armorCol, weapon, o = {}) => ({ armor, armorCol, trim: 0x5a4a30, helm: 'none', weapon, metal: 'iron', ...o });
// A guard of the catacombs: armed undead, each at its own post or on its own round.
const tombGuard = (id, name, look, day, post, drawn) => ({
  id, name, figure: 'skeleton', sex: 'm', rank: 1, speed: 1.7, mute: true, look, day, home: Array.isArray(day[0][2]) ? day[0][2][0] : day[0][2],
  record: ['Race: skeleton warrior (undead)', 'Duty: ' + post.duty], unknown: [], drawn,
  lines: { first: `${name} turns its skull to follow you as you pass. The rest of it does not move.`, again: `${name} watches you go by.`, ring: `${name} grounds its weapon and stands perfectly still, as the Tomb's undead do before one of its masters.` },
  duty: post.text,
});

// ------------------------------------------------------------------------------------------ the First Floor
export const F1_FOLK = [
  tombGuard('stairguard', 'The Guard at the Foot of the Stair', guard('plate', 0x6a5030, 'halberd'), ALL('hall1', 'standing at the foot of the stair from the surface', 'watch'),
    { hall1: 1, duty: 'the stair from the surface', text: 'It stands where the stair from the mausoleum comes down into the catacombs, and faces whoever comes in. It does not tire, and it does not leave.' },
    'A skeleton in a breastplate of darkened bronze with a halberd: this game\'s own figure for one of the armed undead the story puts in the catacombs.'),
  tombGuard('glaive', 'The Guard with the Spear', guard('chain', 0x7a7e84, 'spear'), ALL(['crypt1', 'guard1', 'ossuary', 'chapel', 'coffins', 'post1', 'stair1'], 'walking the galleries'),
    { duty: 'the galleries, on a round', text: 'It walks the galleries from end to end, room by room, and back again, for ever.' },
    'A skeleton in mail with a long spear: this game\'s own figure.'),
  tombGuard('shield', 'The Guard with Sword and Shield', guard('plate', 0x8a8e94, 'sword', { shield: true }), ALL(['post1', 'coffins', 'chapel', 'ossuary', 'guard1', 'crypt1', 'hall1'], 'walking the galleries'),
    { duty: 'the galleries, the other way round', text: 'It walks the same round as the spear, the other way, so that nowhere on the floor goes long without one of them passing.' },
    'A skeleton in a steel breastplate with a sword and a round shield: this game\'s own figure.'),
  tombGuard('archer', 'The Archer in the Chapel', guard('leather', null, 'bow', { metal: 'wood' }), ALL('chapel', 'keeping watch over the chapel', 'watch'),
    { duty: 'the Chapel of the Dead', text: 'It stands at the back of the chapel with an arrow on the string, watching the door.' },
    'A skeleton in old leather with a bow: this game\'s own figure.'),
  { id: 'sexton', name: 'The Ghoul Sexton', figure: 'zombie', sex: 'm', rank: 1, speed: 1.3, home: 'chapel',
    look: { armor: 'cloth', shirt: 0x3a3428, pants: 0x2a2620, skin: 0x8a9a7a, apron: true, hairStyle: 'messy', hair: 0x3a3020 },
    record: ['Race: ghoul (undead)', 'Duty: the dead of the First Floor'], unknown: [],
    drawn: 'A stooped ghoul in a leather apron: this game\'s own figure for one of the lesser undead of the catacombs.',
    day: [[0, 6, 'chapel', 'trimming the candles in the chapel', 'work'], [6, 12, 'ossuary', 'stacking bones in the ossuary', 'work'],
      [12, 18, 'coffins', 'seeing to the coffins', 'work'], [18, 24, ['crypt1', 'ossuary', 'coffins'], 'going round the dead', 'work']],
    lines: { first: 'The ghoul looks up from its work, sniffs, and decides you are not for eating. "Guest," it says, as if it were a hard word. "Mind. The bones. They are counted."',
      again: '"Guest." It goes back to its work.', ring: 'The ghoul drops what it is carrying and presses its forehead to the floor, and stays there until you have gone by.' },
    duty: 'Candles. Bones. Coffins. Everything in its place. The masters do not like a mess on the first floor. It is the floor the visitors see.' },
];

// ------------------------------------------------------------------------------------------ the Second Floor
const bride = (id, name, hair, hairStyle, day, line, duty, eyes = 0xd0102a) => ({
  id, name, folk: 'vampire_brides', figure: 'vampire', sex: 'f', rank: 2, speed: 2, home: 'brides',
  look: { armor: 'cloth', shirt: 0xf2eee8, pants: 0xe8e2dc, hair, hairStyle, eyes, build: 'slim', skin: 0xece4e0 },
  record: ['Race: vampire bride', 'Where: the Second Floor, in the Great Hall and the Brides\' Chamber', 'Duty: attends the Guardian of the First, Second and Third Floors'],
  unknown: ['name', 'level'],
  drawn: `A pale vampire in a white gown, ${line}: this game's own figure. The story describes the brides as beautiful vampires in white; it does not name them one by one, so this game tells them apart by their hair.`,
  day, lines: { first: duty[0], again: duty[1], ring: 'She sinks into a curtsey so deep her gown pools on the floor. "Welcome home. The mistress will be told you came down."' },
  duty: duty[2],
});
export const F2_FOLK = [
  bride('ink', 'The Bride with Ink-Black Hair', 0x14101a, 'long', [[0, 4, 'greathall', 'keeping the Great Hall', 'work'], [4, 8, 'greathall', 'standing at the Great Hall\'s door', 'watch'],
    [8, 14, 'brides', 'resting in the Brides\' Chamber', 'sleep'], [14, 18, 'brides', 'sitting at the mirror', 'sit'], [18, 24, 'greathall', 'attending in the Great Hall', 'work']], 'her black hair worn long and straight',
    ['A woman in a white gown, pale as candle wax, looks at you from across the hall, and smiles without showing her teeth. "A guest, on the Second Floor. How unusual. Do keep your hands to yourself; the figures along the walls are not for touching."',
      '"Back again?" She tilts her head. "You do like it down here."', 'I keep the Great Hall: the candles, the figures, the floor. When the mistress is at home, I stand where she can see me. When she is not, I stand where she would want me.']),
  bride('ash', 'The Bride with Ash-Pale Hair', 0xe0d8c8, 'ringlets', [[0, 6, 'greathall', 'tending the candles in the Great Hall', 'work'], [6, 8, 'gal2w', 'walking the galleries'],
    [8, 14, 'brides', 'resting in the Brides\' Chamber', 'sleep'], [14, 18, 'greathall', 'polishing the figures along the walls', 'work'], [18, 24, 'brides', 'keeping the Brides\' Chamber']], 'her pale hair in ringlets',
    ['The vampire with the pale ringlets looks you over slowly, from your boots to your throat. Her gaze stays on your throat a little long. "Welcome to the Second Floor," she says at last.',
      '"Hello, guest." She runs one finger along the edge of her lips. "Still warm, I see."', 'The candles, and the figures in the hall. Every one of them must be perfect. The mistress notices if one is not, and she is not patient about it.']),
  bride('rose', 'The Bride with Rose-Red Hair', 0x8a1a2a, 'braid', [[0, 4, 'capsule', 'looking in on the Black Capsule', 'watch'], [4, 8, 'greathall', 'attending in the Great Hall', 'work'],
    [8, 14, 'brides', 'resting in the Brides\' Chamber', 'sleep'], [14, 18, 'gal2e', 'walking the galleries'], [18, 24, 'greathall', 'standing at the Great Hall\'s door', 'watch']], 'her dark red hair in a single braid',
    ['A vampire with a dark red braid steps out of the shadows beside you; you did not hear her come. "Lost? The stair down is at the end of the spine. The Black Capsule is the room behind the bars. Do not ask to go in."',
      '"You again." She almost smiles. "Still not asking to go in? Good."', 'I keep watch, on the hall and on the galleries. And on the Capsule, now and then. Not because anything gets out of it. Because the mistress likes to know what is happening in there.']),
  tombGuard('capsuleguard', 'The Guard at the Black Capsule', guard('darkplate', 0x24222a, 'greatsword', { metal: 'dark' }), ALL('capsule', 'standing at the bars of the Black Capsule', 'watch'),
    { duty: 'the door of the Black Capsule', text: 'It stands at the bars of the Black Capsule with its sword grounded. Nothing has ever tried to come out. It stands there anyway.' },
    'A skeleton in black plate with a two-handed sword: this game\'s own figure.'),
  tombGuard('mace', 'The Guard with the Mace', guard('plate', 0x5a5e66, 'mace', { cape: 0x3a1018 }), ALL(['hall2', 'gal2w', 'capsule', 'gal2e', 'stair2'], 'walking the floor'),
    { duty: 'the Second Floor, on a round', text: 'It goes from the landing to the galleries to the stair down and back, round and round, its mace on its shoulder.' },
    'A skeleton in grey plate with a red cloak and a mace: this game\'s own figure.'),
  // Lord Vorlund keeps all three floors of the catacombs from the high seat of the Great Hall, and walks the First
  // Floor every morning and the Third every afternoon (by the arches of the stairs: the visits are below).
  own({ id: 'vorlund', name: 'Lord Vorlund, Warden of the Catacombs', figure: 'vampire', sex: 'm', rank: 4, speed: 1.6, home: 'greathall',
    look: { armor: 'plate', armorCol: 0x3a4a2a, trim: 0xa07a30, cape: 0x2a3a20, weapon: 'mace', metal: 'dark', hair: 0xd8d8d0, hairStyle: 'long', beard: 'long',
      skin: 0xb8b0a8, eyes: 0xe0a020, build: 'heavy', height: 2 },
    record: ['Race: vampire (undead)', 'Where: the Second Floor, at the high seat of the Great Hall; he walks the First Floor from ten to eleven and the Third from three to four',
      'Duty: Warden of the Catacombs: the First, Second and Third Floors, their guards and their dead'],
    drawn: 'An old, broad vampire in moss-green plate edged with bronze, with a long white beard, amber eyes and an iron mace. Lord Vorlund is this game\'s own character, made up for it; he is not a figure of anyone in the story, and the story\'s Guardian of these floors is not drawn.',
    day: [[0, 8, 'greathall', 'sitting in the high seat of the Great Hall', 'sit'], [8, 10, ['gal2w', 'capsule', 'gal2e', 'hall2'], 'walking his own floor'],
      [10, 24, 'greathall', 'sitting in the high seat of the Great Hall', 'sit']],
    out: [[10, 11, 'on the First Floor, walking its galleries', 'door_up'], [15, 16, 'on the Third Floor, walking its galleries', 'door_down']],
    lines: { first: 'The old vampire in the high seat watches you come the whole length of the hall before he says anything. "A guest. On my floors." His voice is deep and dry. "I am Vorlund. I keep the catacombs, all three floors of them, and everything in them stays where I put it. Do the same, and we will get on."',
      again: '"You again." Vorlund nods, once. "Touched nothing? Good."',
      ring: 'Vorlund rises from the high seat, which he does for nobody, and goes down on one knee on the marble. "Welcome home. The catacombs are in order. They are always in order."' },
    duty: 'I keep the First, Second and Third Floors. The guards walk where I tell them, the dead stay counted, the brides keep the hall. Twice a day I go up or down the stairs and see it with my own eyes, because reports are only words.' }),
  // Mother Husk feeds what lives in the Black Capsule.
  own({ id: 'husk', name: 'Mother Husk, Keeper of the Black Capsule', figure: 'zombie', sex: 'f', rank: 2, speed: 1.1, home: 'capsule',
    look: { armor: 'robe', armorCol: 0x6a5a40, trim: 0x3a3020, shirt: 0x5a4a34, pants: 0x4a3c2a, skin: 0x8a9478, hair: 0xb8b0a0, hairStyle: 'bun', cape: 0x7a6a4a,
      weapon: 'staff', metal: 'wood', build: 'slim', height: -2 },
    record: ['Race: ghoul (undead)', 'Where: the Second Floor, at the bars of the Black Capsule', 'Duty: feeds and keeps the crawling things in the Black Capsule'],
    drawn: 'A small, stooped ghoul woman in a dusty brown robe and shawl, her white hair in a knot, leaning on a staff: this game\'s own character, made up for it.',
    day: [[0, 13, 'capsule', 'tending the swarm in the Black Capsule', 'work'], [13, 14, 'gal2e', 'out in the gallery, resting her back'], [14, 24, 'capsule', 'tending the swarm in the Black Capsule', 'work']],
    lines: { first: 'An old ghoul woman in a dusty brown shawl is leaning on her staff at the bars of the Black Capsule, crooning to the dark behind them. The dark rustles back. "Hush, my dears, it is only a guest." She turns her filmy eyes on you. "Mother Husk. I keep the little ones. Don\'t put your fingers through the bars. They are always hungry, and they are not fussy."',
      again: '"Back to see my little ones?" Mother Husk smiles with too many teeth.',
      ring: 'Mother Husk lowers herself to her knees, slowly, for the sake of her back. "Welcome home. The little ones are fed and quiet. Mostly quiet."' },
    duty: 'The Capsule is full of little crawling things, thousands upon thousands, and they must be fed and counted and kept in. I feed them. I sing to them. They know my voice. They do not know yours, so stay out.' }),
];
export const MEETINGS2 = [
  { id: 'candles2', from: 20, to: 21, place: 'greathall', who: ['vorlund', 'ink', 'ash', 'rose'], doing: 'lighting the Great Hall for the night', act: 'work',
    text: 'Lord Vorlund walks slowly down the Great Hall with the three brides behind him, and they light the candles one by one as he points to them, until the pale figures along the walls seem to move in the light.' },
];

// ------------------------------------------------------------------------------------------ the Third Floor
const wraith = (id, name, armorCol, helm, day, post, drawn) => ({
  id, name, figure: 'skeleton', sex: 'm', rank: 1, speed: 1.2, mute: true, home: Array.isArray(day[0][2]) ? day[0][2][0] : day[0][2],
  look: { armor: 'robe', armorCol, trim: 0x4a4a5a, helm, weapon: 'none', skin: 0xb8c0c8 },
  record: ['Race: wraith (undead)', 'Duty: ' + post], unknown: ['level'], drawn,
  lines: { first: `${name} drifts towards you without a sound, and the air goes cold. It looks at you from under its hood for a long moment, and drifts away again.`, again: `${name} passes you, and the cold goes with it.`, ring: `${name} sinks until its rags touch the floor, and stays there.` },
  day, duty: `It drifts about ${post}, and anything living that should not be there finds out how cold it is.`,
});
export const F3_FOLK = [
  wraith('pitwraith', 'The Wraith of the Bone Pit', 0x2a2a34, 'cowl', ALL(['bonepit', 'charnel'], 'drifting among the bones'), 'the Bone Pit and the Charnel House',
    'A hooded shape of grey rags round a pale skull: this game\'s own figure for one of the wraiths the story puts among the Tomb\'s undead.'),
  wraith('hallwraith', 'The Wraith of the Pillared Hall', 0x3a3040, 'hood', ALL(['pillared', 'crypts3', 'vaults'], 'drifting through the hall and the crypts'), 'the Pillared Hall and the crypts',
    'A hooded shape of dark violet rags: this game\'s own figure.'),
  tombGuard('stair3guard', 'The Guard at the Stair Down', guard('plate', 0x4a4a52, 'halberd', { cape: 0x2a1a1a }), ALL('stair3', 'standing at the stair down to the Fourth Floor', 'watch'),
    { duty: 'the stair down to the Fourth Floor', text: 'It stands before the arch at the foot of the floor, where the stair goes down to the Fourth Floor\'s lake.' },
    'A skeleton in dark plate with a halberd and a brown cloak: this game\'s own figure.'),
  tombGuard('axe', 'The Guard with the Axe', guard('chain', 0x6a6e74, 'greataxe'), ALL(['hall3', 'guard3', 'vaults', 'bonepit', 'pillared', 'charnel', 'crypts3', 'stair3'], 'walking the floor'),
    { duty: 'the Third Floor, on a round', text: 'It walks every room of the floor in turn, its axe over its shoulder.' },
    'A skeleton in mail with a two-handed axe: this game\'s own figure.'),
  { id: 'digger', name: 'The Zombie Gravedigger', figure: 'zombie', sex: 'm', rank: 0, speed: 1, mute: true, home: 'bonepit',
    look: { armor: 'cloth', shirt: 0x5a5040, pants: 0x3a3428, skin: 0x7a8a6a, hair: 0x3a3020, hairStyle: 'messy' },
    record: ['Race: zombie (undead)', 'Duty: carries the bones of the Third Floor'], unknown: [],
    drawn: 'A zombie in a labourer\'s rags: this game\'s own figure.',
    day: [[0, 8, 'bonepit', 'carrying bones to the pit', 'work'], [8, 16, 'charnel', 'sorting bones in the Charnel House', 'work'], [16, 24, 'bonepit', 'carrying bones to the pit', 'work']],
    lines: { first: 'The zombie does not look up. It carries an armful of bones past you, puts them on the heap, and goes back for more.', again: 'The zombie carries bones.', ring: 'The zombie stops, and stands with its armful of bones, waiting to be told what to do.' },
    duty: 'It carries bones from the Charnel House to the pit, and from the pit to the Charnel House, as it was told to once and has not been told to stop.' },
];

// ------------------------------------------------------------------------------------------ the Fifth Floor
const maiden = (id, name, look, day, line, duty) => ({
  id, name, figure: 'human', sex: 'f', rank: 2, speed: 1.8, home: day[0][2],
  look: { armor: 'priest', trim: 0x9ad8ff, skin: 0xe4ecf4, eyes: 0x6ab8e8, build: 'slim', ...look },
  record: ['Race: frost spirit', 'Where: the Fifth Floor, in the crystals round the dome', 'Duty: waits on the Guardian of the Fifth Floor'], unknown: ['name', 'level'],
  drawn: 'A pale woman in white with hair like frost: this game\'s own figure for the spirits of the snow the story says serve the Fifth Floor\'s Guardian and live in the crystals round his dome.',
  day, lines: { first: line[0], again: line[1], ring: 'She kneels in the snow, and the snow does not melt under her. "Welcome home. The Glacier is yours."' },
  duty,
});
export const F5_FOLK = [
  maiden('frostdome', 'The Frost Maiden of the Dome', { armorCol: 0xeef4fa, hair: 0xf4f8ff, hairStyle: 'long' },
    [[0, 6, 'dome', 'keeping the dome', 'work'], [6, 7, 'dome', 'with her sisters at the dome', 'work'], [7, 24, 'dome', 'keeping the dome', 'work']],
    ['A woman in white looks round from the door of the dome. Her breath does not smoke in the cold; yours does. "A guest. The master of this floor is not at home to visitors. You may look at the dome from outside."',
      '"Still cold?" She seems faintly amused. "It is a glacier."'],
    'I keep his dome: his arms on their stands, the floor swept, the snow from the door. He asks for nothing, so I see to everything.'),
  maiden('frostnorth', 'The Frost Maiden of the North Crystals', { armorCol: 0xdfeaf4, hair: 0xdce8f4, hairStyle: 'braid', trim: 0x7ab0d8 },
    [[0, 6, 'crystals_n', 'tending the crystals north of the dome', 'work'], [6, 7, 'dome', 'with her sisters at the dome', 'work'], [7, 24, 'crystals_n', 'tending the crystals north of the dome', 'work']],
    ['The woman by the crystal turns to look at you. She has frost in her braid and none on her lashes. "You walk loudly," she says. "It is all right. Nothing on the Glacier is asleep."',
      '"The crystals are well," she says, before you can ask. "They are always well."'],
    'We live in the crystals, my sisters and I. I keep the northern three clear of snow and whole. They sing, very quietly, when the cold is right.'),
  maiden('frostsouth', 'The Frost Maiden of the South Crystals', { armorCol: 0xf4f4fa, hair: 0xffffff, hairStyle: 'bun', trim: 0xb8c8e8 },
    [[0, 6, 'crystals_s', 'tending the crystals south of the dome', 'work'], [6, 7, 'dome', 'with her sisters at the dome', 'work'], [7, 24, 'crystals_s', 'tending the crystals south of the dome', 'work']],
    ['A woman in white, her hair pinned up, is brushing snow from the foot of a crystal with her bare hands. "Mind the spikes," she says, without turning round. "They are older than you."',
      '"Back again." She does not stop brushing. "You will catch your death. Not here, though. Not on our floor."'],
    'The southern crystals are mine. I keep them, and I keep an eye on the house of ice to the north, though nobody goes there who can help it.'),
  wraith('doorwraith', 'The Wraith at the Frozen Door', 0x30343c, 'cowl', ALL('house_s', 'hanging before the door of the Frozen Prison', 'watch'), 'the door of the Frozen Prison',
    'A hooded wraith of grey rags stiff with frost: this game\'s own figure for the undead the story says guard the Frozen Prison.'),
  wraith('housewraith', 'The Wraith that Circles the House', 0x262a34, 'hood', ALL(['house_e', 'house_s'], 'circling the Frozen Prison'), 'the Frozen Prison',
    'A hooded wraith of black rags: this game\'s own figure.'),
  // Old Halvard reads the frost from a chair on the porch of the Frozen Prison, and sleeps in the drifts behind it.
  own({ id: 'halvard', name: 'Old Halvard, the Frost-Reader', figure: 'human', sex: 'm', rank: 3, speed: 0.9, home: 'porch',
    look: { armor: 'cloth', shirt: 0x9a9a94, pants: 0x6a6a66, cape: 0xeeeee6, hair: 0xf4f4ee, hairStyle: 'long', beard: 'long', skin: 0xdce4ec, eyes: 0x8ab8d8,
      weapon: 'staff', metal: 'wood', height: -2 },
    record: ['Race: frost spirit, the oldest of them on the floor', 'Where: the Fifth Floor, on the porch of the Frozen Prison', 'Duty: reads the frost, and tells the frost maidens what it says'],
    drawn: 'A very old man, pale as snow, in grey wool and a long white fur cloak, with a white beard to his belt and a walking staff: this game\'s own character, made up for it.',
    day: [[6, 12, 'porch', 'sitting on the porch of the Frozen Prison, watching the frost', 'sit'], [12, 13, ['crystals_n', 'crystals_s'], 'reading the frost on the crystals', 'work'],
      [13, 22, 'porch', 'sitting on the porch of the Frozen Prison, watching the frost', 'sit']],
    out: [[0, 6, 'asleep in the drifts behind the Frozen Prison', 'house_e'], [22, 24, 'asleep in the drifts behind the Frozen Prison', 'house_e']],
    lines: { first: 'An old man sits in a chair on the porch of the frozen house, wrapped in white fur, with frost in his long beard that does not melt. His eyes are the pale blue of old ice. "Sit, if you like. Not on the steps; they bite." He looks at you a while. "I am Halvard. I read the frost. It writes down everything that is cold, and everything out there is cold, sooner or later."',
      again: '"The frost has been busy," says Halvard. "It always is."',
      ring: 'Halvard gets to his feet, which takes him a while, and bows over his staff. "Welcome home. The frost says you have been far. It always knows."' },
    duty: 'Frost forms on everything, everywhere, every night, even up there in the world above. Some of us can read it. I read it here, on the crystals and on the windows of this house, and I tell the maidens what it says. Mostly it says snow.' }),
];
export const MEETINGS5 = [
  { id: 'frost5', from: 6, to: 7, place: 'dome', who: ['frostdome', 'frostnorth', 'frostsouth'], doing: 'with her sisters at the dome', act: 'work',
    text: 'The three frost maidens meet at the door of the dome, as they do every morning, and say a few quiet words to each other that you cannot hear. Then they go back to their crystals.' },
];

// ------------------------------------------------------------------------------------------ the Seventh Floor
const demon = (id, name, look, day, rank, o) => ({ id, name, figure: 'demon', sex: 'm', rank, speed: o.speed || 2, home: o.home || 'steps', look, day, unknown: [], ...o });
export const F7_FOLK = [
  demon('leftguard', 'The Temple Guard of the Left Hand', { armor: 'darkplate', armorCol: 0x2a1418, helm: 'horned', weapon: 'greataxe', metal: 'dark', scale: 1.45, skin: 0x7a2a2a }, ALL('steps', 'standing guard on the temple steps', 'watch'), 2, {
    record: ['Race: demon', 'Duty: guards the steps of the Seventh Floor\'s temple'],
    drawn: 'A huge horned demon in black and red plate with a two-handed axe: this game\'s own figure for one of the demons the story says serve on the Seventh Floor.',
    lines: { first: 'The demon on the left of the steps looks down at you from inside its helm, a long way down. "Guest," it says, and the word comes out with smoke. "The temple is not yours to walk into. Look from the steps."', again: '"Guest." Smoke.', ring: 'The demon goes down on one knee on the steps, its axe flat before it. "Welcome home."' },
    duty: 'Nothing goes up these steps that the master of this floor did not send for. That is the whole of it.' }),
  demon('rightguard', 'The Temple Guard of the Right Hand', { armor: 'darkplate', armorCol: 0x1e1a22, horns: 'ram', weapon: 'halberd', metal: 'dark', scale: 1.4, skin: 0x5a2a4a }, ALL('steps', 'standing guard on the temple steps', 'watch'), 2, {
    record: ['Race: demon', 'Duty: guards the steps of the Seventh Floor\'s temple'],
    drawn: 'A ram-horned demon in black plate with a halberd: this game\'s own figure.',
    lines: { first: 'The ram-horned demon on the right of the steps does not look at you at all. "Visitors look," it says to the air. "Visitors do not touch. Visitors do not go in."', again: 'The ram-horned demon goes on not looking at you.', ring: 'The ram-horned demon kneels so fast its armour rings. "Welcome home."' },
    duty: 'I stand on the right. He stands on the left. Between us, nothing.' }),
  demon('fireimp', 'The Imp of the Braziers', { armor: 'cloth', shirt: 0x3a1a10, pants: 0x2a1a10, skin: 0xc0502a, scale: 0.6, horns: 'small' }, ALL(['braziers_w', 'cella', 'braziers_e'], 'keeping the braziers burning', 'work'), 1, {
    speed: 2.6, home: 'cella', record: ['Race: imp (lesser demon)', 'Duty: keeps the temple\'s braziers burning'],
    drawn: 'A small red imp in a scorched smock: this game\'s own figure.',
    lines: { first: 'A little red imp scuttles out from behind a brazier, sees you, and squeaks. "Guest! Don\'t touch the fires! They\'re mine! I mean, they\'re the master\'s. But I light them."', again: '"Still not touching the fires? Good guest."', ring: 'The imp flings itself flat on the floor. "Welcome home! The fires are all lit! Every one!"' },
    duty: 'Every brazier, every hour. If one goes out the master would know. He wouldn\'t say anything. He\'d just know.' }),
  demon('ledgerimp', 'The Imp with the Ledger', { armor: 'cloth', shirt: 0x2a2a3a, pants: 0x1a1a2a, skin: 0x9a3a5a, scale: 0.62, horns: 'small' }, ALL(['landing', 'bridge', 'steps', 'sanctum'], 'running messages across the floor'), 1, {
    speed: 2.8, home: 'landing', record: ['Race: imp (lesser demon)', 'Duty: carries messages and reports across the Seventh Floor'],
    drawn: 'A small purple imp in dark cloth with a book under its arm: this game\'s own figure.',
    lines: { first: 'An imp with a ledger under its arm nearly runs into you, stops, and writes something down. "Guest. Noted," it says, and runs on.', again: '"Guest. Noted. Again."', ring: 'The imp drops its ledger, picks it up, drops it again, and bows. "Welcome home! Noted! Very much noted!"' },
    duty: 'Reports in, orders out. The landing, the bridge, the steps, the study, and round again. I write down everything. Somebody always asks.' }),
  demon('scribe', 'The Demon Scribe', { armor: 'robe', armorCol: 0x3a1a1a, trim: 0xc0a040, skin: 0x8a3030, horns: 'straight', weapon: 'none' },
    [[0, 12, 'sanctum', 'keeping the temple\'s records at the desk', 'sit'], [12, 13, 'cella', 'pacing the temple hall', 'work'], [13, 24, 'sanctum', 'keeping the temple\'s records at the desk', 'sit']], 2, {
    speed: 1.6, home: 'sanctum', record: ['Race: demon', 'Duty: keeps the records of the Seventh Floor'],
    drawn: 'A red demon with straight horns in a dark robe edged with gold: this game\'s own figure.',
    lines: { first: 'The demon at the desk finishes its line before it looks up. "You are the guest. You will not touch the desk, the shelves, or the arch at the back. The arch especially." It goes back to writing.', again: '"Still here." It does not look up. "Still not touching the arch?"', ring: 'The scribe rises, sets down its pen, and bows from the waist, very correctly. "Welcome home. The floor\'s records are in order, if you wish to see them."' },
    duty: 'I keep the floor\'s books: what came in, what went out, who was sent where. The master of this floor keeps all of it in his head. I keep it on paper, in case anyone else needs it.' }),
  demon('watcher', 'The Watcher on the Bridge', { armor: 'cloth', shirt: 0x1a1418, pants: 0x1a1418, skin: 0x2a2030, cape: 0x14101a, horns: 'straight', scale: 1.15, eyes: 0xffb040 }, ALL('bridge', 'watching the bridge over the lava', 'watch'), 2, {
    speed: 2.2, home: 'bridge', record: ['Race: demon', 'Duty: watches the bridge over the river of lava'],
    drawn: 'A tall demon, dark as soot, in a black cloak, with eyes like coals: this game\'s own figure.',
    lines: { first: 'There is a demon on the bridge, so dark against the lava that you do not see it until its eyes open. "Cross," it says. "Keep to the middle. The walls are low and the river is not."', again: 'The eyes open, see it is you, and close again.', ring: 'The dark shape on the bridge bows low, and its eyes close in respect.' },
    duty: 'The bridge is the only way from the landing to the temple. I watch it. That is all, and it is enough.' }),
  // Magister Orvhal keeps the temple and the floor's accounts; the three Coal-Wardens keep its fires and its ways.
  own(demon('orvhal', 'Magister Orvhal of the Red Temple', { armor: 'robe', armorCol: 0x5a1a1a, trim: 0xb08a40, cape: 0x14101a, skin: 0x6a6a70, horns: 'ram',
    hair: 0x1a1a1a, hairStyle: 'short', beard: 'short', weapon: 'staff', metal: 'gold', eyes: 0xff8a20, height: 2 },
  [[0, 12, 'sanctum', 'working at his desk in the study behind the temple', 'sit'], [12, 13, 'cella', 'walking the temple hall'], [13, 18, 'sanctum', 'working at his desk in the study behind the temple', 'sit'],
    [18, 19, 'landing', 'looking out over the floor from the landing', 'watch'], [19, 24, 'sanctum', 'working at his desk in the study behind the temple', 'sit']], 4, {
    speed: 1.7, home: 'sanctum', out: [[20, 21, 'at the Great Library on the Tenth Floor, returning the books he borrowed', 'gate7']], record: ['Race: demon', 'Where: the Seventh Floor, at the desk in the study behind the temple', 'Duty: master of the Red Temple; keeps the accounts of everyone who serves on the floor'],
    drawn: 'A tall demon, grey as cold ash, with ram\'s horns, a short black beard and eyes like a forge, in an oxblood robe edged with brass and a black cloak, with a gilded staff: this game\'s own character, made up for it. He is not a figure of anyone in the story, and the story\'s Guardian of this floor is not drawn.',
    lines: { first: 'The demon at the desk is grey as cold ash, with ram\'s horns curling back from his brow and a short black beard. He finishes the line in his ledger and blots it before he looks up. His eyes are the orange of a forge. "Orvhal. I keep this temple, its fires, and the accounts of everyone who serves on this floor, which now include a line for you." He makes a note. "If you have business, say it. If not, the bridge is that way."',
      again: '"Ah. The guest." Orvhal turns a page. "Your line in my ledger grows."',
      ring: 'Orvhal is on his feet and round the desk at once, and kneels, his horns almost touching the floor. "Welcome home. Every account is in order. Every fire is burning."' },
    duty: 'Every servant on this floor answers to me, and I answer to those above me, and between the two I keep the accounts: who has done what, who is owed, who is behind. That includes the Tomb\'s guests. Ask, and I will tell you where you stand.' })),
  own(demon('cinder', 'Cinder, the Coal-Warden of the Landing', { armor: 'chain', armorCol: 0x3a2a2a, trim: 0x8a2a1a, helm: 'mask', weapon: 'spear', metal: 'dark', skin: 0xa03020,
    horns: 'straight', eyes: 0xffd040, build: 'slim', height: 2 }, ALL(['landing', 'bridge'], 'walking the landing and the bridge', 'watch'), 3, {
    speed: 2.2, home: 'landing', record: ['Race: demon', 'Where: the Seventh Floor, on the landing and the bridge', 'Duty: the first of the three Coal-Wardens: keeps the way in'],
    drawn: 'A lean red demon in dark mail and an iron mask, with a black spear: this game\'s own character, made up for it.',
    lines: { first: 'A lean red demon in an iron mask steps across your path at the end of the landing, its spear held crossways. It looks at you through the slits for a long moment, then lifts the spear. "Cinder," it says. "Warden of the way in. Go on. Keep to the middle of the bridge."',
      again: 'Cinder lifts its spear to let you by, and says nothing.', ring: 'Cinder plants its spear and drops to one knee on the stone. "Welcome home. The way is kept."' },
    duty: 'Three of us keep this floor\'s fires: Slag feeds them, Ember sweeps after them, and I keep the way to them, so that nothing comes over the bridge that the Magister did not send for.' })),
  own(demon('slag', 'Slag, the Coal-Warden of the Braziers', { armor: 'cloth', shirt: 0x2a2220, pants: 0x1a1614, apron: true, skin: 0x2a2424, build: 'heavy', scale: 1.25,
    horns: 'small', weapon: 'club', metal: 'dark', eyes: 0xff6020 }, ALL(['braziers_w', 'braziers_e'], 'feeding coal to the braziers', 'work'), 3, {
    speed: 1.6, home: 'braziers_w', record: ['Race: demon', 'Where: the Seventh Floor, at the temple\'s braziers', 'Duty: the second of the three Coal-Wardens: feeds the fires'],
    drawn: 'A huge, heavy demon black as coal, in a scorched leather apron, with an iron club across its back: this game\'s own character, made up for it.',
    lines: { first: 'A demon as broad as a door and black as the coal it is shovelling looks round at you, and the brazier flares. "Slag," it rumbles. "Fires. Don\'t stand downwind."',
      again: '"Downwind," Slag reminds you, and shovels.', ring: 'Slag puts down its shovel and bows until its apron touches the floor. "Welcome home. Fires are hot."' },
    duty: 'Every brazier, all day, all night. The imp lights them. I keep them fed. The Magister counts the coal, so I count it first.' })),
  own(demon('ember', 'Ember, the Coal-Warden of the Hall', { armor: 'cloth', shirt: 0x6a2a10, pants: 0x4a1a08, skin: 0xe07a30, scale: 0.8, wings: 0x5a1a10,
    horns: 'small', hair: 0xff9a30, hairStyle: 'short', eyes: 0xffe080 }, ALL(['cella', 'braziers_e'], 'sweeping ash from the temple floor', 'work'), 2, {
    speed: 2.6, home: 'cella', record: ['Race: demon', 'Where: the Seventh Floor, in the temple hall', 'Duty: the third and youngest of the three Coal-Wardens: keeps the temple clean of ash'],
    drawn: 'A small orange demon with bat wings and a tuft of flame-coloured hair, in a red smock: this game\'s own character, made up for it.',
    lines: { first: 'A small orange demon with leathery wings is sweeping ash across the temple floor with a broom twice its height. It stops to stare at you. "You\'re the guest! Cinder said. I\'m Ember. I\'m a Warden too. The youngest one. But still a Warden." It goes back to sweeping, harder.',
      again: '"Still a Warden," Ember says, sweeping.', ring: 'Ember drops its broom with a clatter and bows so low its wings fold over its head. "Welcome home! The floor\'s clean! Nearly!"' },
    duty: 'The fires make ash, and the ash gets everywhere, and the Magister doesn\'t like ash on the temple floor. So I sweep. One day I\'ll keep the way, like Cinder.' })),
];
export const MEETINGS7 = [
  { id: 'reports7', from: 9, to: 10, place: 'sanctum', who: ['orvhal', 'scribe', 'ledgerimp'], doing: 'going over the morning\'s reports', act: 'sit', stand: ['ledgerimp'],
    text: 'In the study at the back of the temple the imp reads out the morning\'s reports, one by one, and the scribe writes each one down, and Magister Orvhal listens with his eyes closed and stops the imp, now and then, to ask a question.' },
  { id: 'wardens7', from: 14, to: 15, place: 'landing', who: ['cinder', 'slag', 'ember'], doing: 'with the other Coal-Wardens on the landing',
    text: 'The three Coal-Wardens meet on the landing: Cinder in its mask, Slag with soot to the elbows, Ember hovering. Slag says how much coal is left, Ember says how much ash there was, and Cinder says nothing came over the bridge. Then they go back to their work.' },
];

// ------------------------------------------------------------------------------------------ the Tenth Floor
const lich = (id, name, look, day, line, duty) => ({
  id, name, figure: 'skeleton', sex: 'm', rank: 2, speed: 1.4, home: Array.isArray(day[0][2]) ? day[0][2][0] : day[0][2], look: { armor: 'robe', trim: 0xc0a040, ...look },
  record: ['Race: elder lich (undead)', 'Where: Ashurbanipal, the Great Library of the Tenth Floor', 'Duty: works in the library'], unknown: ['name', 'level'],
  drawn: 'A skeleton in a scholar\'s robe: this game\'s own figure for one of the elder liches the reference pages say work in the library.',
  day, lines: { first: line[0], again: line[1], ring: 'The lich closes its book, marks its place, and bows low. "Welcome home. Every book here is yours."' }, duty,
});
const golem = (id, name, look, drawn) => ({
  id, name, figure: 'automaton', sex: 'm', rank: 1, speed: 1, mute: true, home: 'libdoor', look: { armor: 'plate', trim: 0x5a564e, scale: 1.75, weapon: 'none', ...look },
  record: ['Race: golem', 'Duty: guards the front door of the Great Library'], unknown: ['level', 'made'], drawn,
  day: ALL('libdoor', 'guarding the door of the Great Library', 'watch'),
  lines: { first: `${name} turns its head to you with a grinding of stone, looks at you for a long moment, and lets you by.`, again: `${name} lets you by.`, ring: `${name} steps aside from the door and goes still.` },
  duty: 'It stands at the library\'s door, and nobody goes in or out that should not.',
});
export const F10_FOLK = [
  { id: 'westknight', name: 'The Death Knight at the West Door', preset: 'death_knight', figure: 'skeleton', sex: 'm', rank: 1, speed: 1, mute: true, home: 'doors10',
    record: ['Race: Death Knight (undead)', 'Duty: guards the doors of the Throne Room'], unknown: ['made'],
    drawn: 'The figure this game draws every Death Knight with: a giant in black plate with a wavy sword and a tower shield.',
    day: ALL('doors10', 'guarding the doors of the Throne Room', 'watch'),
    lines: { first: 'The Death Knight beside the doors turns its helm to follow you. The light in it does not blink.', again: 'The Death Knight watches you.', ring: 'The Death Knight lowers its sword to the floor.' },
    duty: 'It stands beside the doors of the Throne Room, and the doors are not opened to guests.' },
  { id: 'eastknight', name: 'The Death Knight at the East Door', preset: 'death_knight', figure: 'skeleton', sex: 'm', rank: 1, speed: 1, mute: true, home: 'doors10',
    record: ['Race: Death Knight (undead)', 'Duty: guards the doors of the Throne Room'], unknown: ['made'],
    drawn: 'The figure this game draws every Death Knight with: a giant in black plate with a wavy sword and a tower shield.',
    day: ALL('doors10', 'guarding the doors of the Throne Room', 'watch'),
    lines: { first: 'The Death Knight on the east side of the doors stands like a statue. It is not a statue.', again: 'The Death Knight watches you.', ring: 'The Death Knight lowers its sword to the floor.' },
    duty: 'It stands beside the doors of the Throne Room, and the doors are not opened to guests.' },
  { id: 'westlich', name: 'The Elder Lich of the West Alcove', preset: 'elder_lich', figure: 'skeleton', sex: 'm', rank: 2, speed: 1, home: 'hall10',
    record: ['Race: elder lich (undead)', 'Duty: stands in the Hall of Statues'], unknown: ['name', 'level'],
    drawn: 'The figure this game draws every elder lich with: a skeleton in a purple robe and cowl, with a staff.',
    day: ALL('hall10', 'standing in its alcove in the Hall of Statues', 'watch'),
    lines: { first: '"A guest on the Tenth Floor," says the lich in the alcove, in a voice like dry paper. "You may walk the hall, and visit the library. The doors at the end are not for you."', again: '"The library is to the west," it says. "As before."', ring: 'The lich bows in its alcove. "Welcome home."' },
    duty: 'I stand in the hall. I watch it. On the rare days anything comes this far, I am one of the last things it meets.' },
  { id: 'eastlich', name: 'The Elder Lich of the East Alcove', preset: 'elder_lich', figure: 'skeleton', sex: 'm', rank: 2, speed: 1, home: 'hall10',
    record: ['Race: elder lich (undead)', 'Duty: stands in the Hall of Statues'], unknown: ['name', 'level'],
    drawn: 'The figure this game draws every elder lich with: a skeleton in a purple robe and cowl, with a staff.',
    day: ALL('hall10', 'standing in its alcove in the Hall of Statues', 'watch'),
    lines: { first: 'The lich in the eastern alcove says nothing at all, but its eyes follow you, two points of red, all the way up the hall.', again: 'Two points of red follow you.', ring: 'The lich bows in its alcove.' },
    duty: 'It does not say. It stands in its alcove, and watches.' },
  golem('northgolem', 'The North Golem of the Library', { armorCol: 0x8a857c, skin: 0x9a958c, eyes: 0x60d0ff },
    'A golem of grey stone bigger than any man, its eyes lit blue: this game\'s own figure for the golems the reference pages say guard the library\'s door.'),
  golem('southgolem', 'The South Golem of the Library', { armorCol: 0x7a8088, skin: 0x8a9098, eyes: 0xffc060 },
    'A golem of blue-grey stone, its eyes lit amber: this game\'s own figure.'),
  lich('summoner', 'The Lich of the Summoning Shelves', { armorCol: 0x2a3a5a, helm: 'cowl', weapon: 'staff', metal: 'dark' }, ALL(['shelves_n', 'shelves_s'], 'putting books back on the shelves', 'work'),
    ['The lich among the shelves holds up one bony finger: wait. It finishes putting a book away, exactly where it belongs, and turns to you. "Most of these are books of summoning," it says. "Read one, and something comes. Please do not read one."', '"Not reading anything, I hope?"'],
    'Most of the library\'s books call something when they are read. I keep them where they belong, and I keep anyone from reading them who should not.'),
  lich('copyist', 'The Lich at the Copying Desk', { armorCol: 0x4a2a3a, helm: 'none', weapon: 'none' }, ALL('tables', 'copying a book at the reading tables', 'sit'),
    ['The lich at the desk is copying a book, one letter at a time, so carefully the pen hardly seems to move. "Quietly, please," it says, without looking up. "I have been on this page since the spring."', '"Still the same page," it says. "Nearly."'],
    'I copy what is worth copying. The library must never have only one of anything.'),
  lich('cataloguer', 'The Lich of the Catalogue', { armorCol: 0x2a4a3a, helm: 'hood', weapon: 'wand' }, ALL(['shelves_n', 'tables', 'shelves_s'], 'going along the shelves with the catalogue', 'work'),
    ['The lich with the green hood has a list in one hand and runs a finger along the spines with the other. "Eleven thousand, four hundred and two," it murmurs. "Eleven thousand, four hundred and three. Oh. A guest. Welcome. Do not move anything."', '"Do not move anything," it reminds you, and goes on counting.'],
    'I keep the catalogue. Every book, where it is, what it does. It is never finished. That is the best thing about it.'),
  // Archivist Mehren decides where every book goes and who may read it.
  own({ id: 'mehren', name: 'Archivist Mehren of the Great Library', figure: 'zombie', sex: 'm', rank: 4, speed: 1.2, home: 'tables',
    look: { armor: 'robe', armorCol: 0x1a2a5a, trim: 0xc0a040, skin: 0xc8b898, hair: 0xc8b898, hairStyle: 'bald', glasses: 0x8a7a40, weapon: 'none' },
    record: ['Race: mummy (undead)', 'Where: the Tenth Floor, in Ashurbanipal, the Great Library', 'Duty: Archivist: decides where every book goes, and who may read it'],
    drawn: 'A mummy in yellowed bandages, in a robe of deep blue edged with gold, with brass spectacles worn over the bandages: this game\'s own character, made up for it. He is not a figure of anyone in the story, and the story\'s keeper of the library is not drawn.',
    day: [[0, 8, 'tables', 'reading at the tables', 'sit'], [8, 10, ['shelves_n', 'shelves_s'], 'going along the shelves', 'work'], [10, 18, 'tables', 'working at the reading tables', 'sit'],
      [18, 20, ['shelves_s', 'shelves_n'], 'going along the shelves', 'work'], [20, 24, 'tables', 'reading at the tables', 'sit']],
    lines: { first: 'A figure wrapped in yellowed bandages, in a robe of deep blue, looks up from a great book over the top of a pair of brass spectacles. The spectacles are on the outside of the bandages. "A reader!" he whispers, delighted. "Or a guest, which is a reader who has not started yet. I am Mehren. I keep this library. Sit. Be quiet. Touch nothing that is chained."',
      again: '"Back to read?" Mehren pushes his spectacles up. "Good. Very good."',
      ring: 'Mehren closes his book on a ribbon, stands, and bows over the table. "Welcome home. The library is in order. Mostly in order. Nearly."' },
    duty: 'Everything the guild ever wrote down is in this library, and a great deal it took from others. I know where all of it is. The liches shelve it, copy it and count it; I decide where it goes, who may read it, and for how long.' }),
];

// ------------------------------------------------------------------------------------------ the Fourth Floor
export const F4_FOLK = [
  // Old Wick lights the lamps along the lake shore and watches the water between times.
  own({ id: 'wick', name: 'Old Wick, the Lamplighter of the Lake', figure: 'zombie', sex: 'm', rank: 2, speed: 1.2, home: 'head4',
    look: { armor: 'cloth', armorCol: 0x5a5a32, shirt: 0x4a4a2a, pants: 0x2a2c22, helm: 'hood', skin: 0x8aa0b0, hair: 0x4a5a64, hairStyle: 'messy', weapon: 'staff', metal: 'wood', build: 'slim', height: 2 },
    record: ['Race: drowned ghost (undead)', 'Where: the Fourth Floor, on the shore of the Underground Lake', 'Duty: lights and trims the lamps along the shore, and watches the water'],
    drawn: 'A tall, thin drowned man, blue-grey and always dripping, in a hooded oilskin coat, with a long lamp pole: this game\'s own character, made up for it.',
    day: [[0, 6, 'head4', 'watching the lake from its head', 'watch'], [6, 8, ['lamps_w', 'lamps_e', 'foot4'], 'trimming the lamps along the shore', 'work'],
      [8, 18, 'head4', 'watching the lake', 'watch'], [18, 20, ['lamps_e', 'lamps_w', 'foot4'], 'lighting the lamps along the shore', 'work'], [20, 24, 'foot4', 'watching the lake from its foot', 'watch']],
    out: [[13, 14, 'up on the Fifth Floor, hearing from Old Halvard what the frost says about the lake', 'arch4']],
    lines: { first: 'A thin figure in a hooded oilskin coat is watching the water. Water runs from its sleeves and pools at its feet, and never seems to run out. "Mind the edge," it says, in a voice like a wet rope. "The lake is deep, and what lives in it is bigger than the lake looks. I am Wick. I keep the lights."',
      again: '"Lights are lit," says Wick. "Lake is still. All\'s well."',
      ring: 'Wick pushes back his sodden hood and holds it to his chest; water runs out of his hair. "Welcome home. Every lamp is burning."' },
    duty: 'There are lamps on posts all down the shore. I trim them in the morning and light them at night, and between times I watch the water. If the water moves, I tell someone. It has not moved in a very long time.' }),
];

// ------------------------------------------------------------------------------------------ the Eighth Floor
// Only one who wears the Ring of Ainz Ooal Gown comes here, so their "ring" lines are how they first meet you.
export const F8_FOLK = [
  own({ id: 'tegmen', name: 'Brother Tegmen, Keeper of the Great Tree', figure: 'insectoid', sex: 'm', rank: 3, speed: 1.3, home: 'roots',
    look: { armor: 'cloth', shirt: 0x4a5a2a, pants: 0x3a4a22, apron: true, skin: 0x3a7a3a, antennae: 'plumed', eyes: 0xd0e060, weapon: 'none', height: -3 },
    record: ['Race: insectoid (a beetle)', 'Where: the Eighth Floor, at the roots of the Great Tree', 'Duty: tends the Great Tree'],
    drawn: 'A beetle-man the height of a child, his shell a polished green, with plumed feelers and a gardener\'s apron: this game\'s own character, made up for it.',
    day: [[0, 6, 'roots', 'listening to the Great Tree in the dark'], [6, 24, 'roots', 'tending the roots of the Great Tree', 'work']],
    lines: { first: 'A beetle-man the height of a child, his green shell polished like a pebble, is patting earth round a root as thick as a wall. His feelers swing round to you. "Oh! A visitor. Nobody visits. Mind the roots, please. I am Tegmen; I keep the Tree."',
      again: '"The Tree is drinking well today," Tegmen says happily.',
      ring: 'A beetle-man the height of a child, his green shell polished like a pebble, is patting earth round a root as thick as a wall. His feelers swing round to you, and find the Ring on your hand, and he folds himself down until they touch the earth. "Oh! Welcome home! Nobody comes down here. I am Tegmen; I keep the Tree. The Tree is well!"' },
    duty: 'Everything else on this floor is dead or waiting. The Tree is alive. It needs water, and its roots kept clear of grit, and somebody to talk to. That is me.' }),
  own({ id: 'sentinel', name: 'The White Sentinel', figure: 'skeleton', sex: 'm', rank: 3, speed: 1.4, mute: true, home: 'post_w',
    look: { armor: 'plate', armorCol: 0xe8e4d8, trim: 0xb0a890, helm: 'greathelm', weapon: 'greatsword', metal: 'silver', cape: 0xe0dcd0, scale: 1.3 },
    record: ['Race: not known on the floor: nobody has seen it out of its armour', 'Where: the Eighth Floor, at the edge of the wilderness', 'Duty: walks between three posts at the edge of the wilderness, round the clock'],
    drawn: 'A tall knight in bone-white plate and a closed great helm, with a white cloak and a two-handed sword: this game\'s own character, made up for it.',
    day: ALL(['post_w', 'post_s', 'post_e'], 'walking between its posts at the edge of the wilderness', 'watch'),
    lines: { first: 'The knight in white plate stops, and its great helm turns towards you. Behind the slit there is nothing you can see. After a long moment it turns away and walks on to its next post.', again: 'The White Sentinel walks on.',
      ring: 'The knight in white plate stops, and its great helm turns towards you. Behind the slit there is nothing you can see. Then it sets the point of its sword in the grit and goes down on one knee, and stays there until you have passed.' },
    duty: 'It walks from post to post at the edge of the wilderness, and stands a while at each, looking out at nothing. It has never been seen to stop.' }),
  own({ id: 'hollis', name: 'Hollis, Keeper of the Cherry Shrine', figure: 'half_elf', sex: 'f', rank: 3, speed: 1.4, home: 'shrine',
    look: { armor: 'robe', armorCol: 0xe8e4d8, trim: 0x3a5a3a, shirt: 0xe8e4d8, pants: 0x3a5a3a, hair: 0xa8a8a0, hairStyle: 'bun', skin: 0xe0c8b0, eyes: 0x6a8a5a, weapon: 'none' },
    record: ['Race: half-elf', 'Where: the Eighth Floor, at the shrine among the cherry trees', 'Duty: keeps the shrine and sweeps the blossom'],
    drawn: 'A grey-haired half-elf woman in a white robe trimmed with moss green: this game\'s own character, made up for it.',
    day: [[0, 6, 'shrine', 'keeping the night vigil at the shrine', 'watch'], [6, 24, 'shrine', 'sweeping blossom from the shrine steps', 'work']],
    lines: { first: 'A grey-haired woman in white and moss green is sweeping fallen blossom from the steps of the little shrine. She stops, and leans on her broom, and looks at you in frank surprise. "Well. Someone came. I am Hollis; I keep the shrine. Sit under the trees, if you like. It is the only place on this floor that is quiet in a good way."',
      again: '"Back under the trees?" Hollis smiles. "They grow on people."',
      ring: 'A grey-haired woman in white and moss green is sweeping fallen blossom from the steps of the little shrine. She sees the Ring, sets her broom aside and bows deeply, hands together. "Welcome home. I am Hollis; I keep the shrine. The blossom is falling. It is always falling. Sit under the trees as long as you like."' },
    duty: 'The blossom never stops falling, and the trees never run out of it, so I never stop sweeping. In between I keep the shrine, and say the prayers nobody else on this floor remembers.' }),
];
export const MEETINGS8 = [
  { id: 'tea8', from: 16, to: 17, place: 'shrine', who: ['hollis', 'tegmen'], doing: 'talking with Hollis under the cherry trees',
    text: 'Tegmen comes over from the Great Tree with earth on his apron, and Hollis gives him a cup of something hot, and they stand under the cherry trees together talking about the weather, which on this floor never changes.' },
];

// ------------------------------------------------------------------------------------------ the Treasury
export const TREASURY_FOLK = [
  own({ id: 'tallyman', name: 'The Tallyman of the Treasury', figure: 'automaton', sex: 'm', rank: 3, speed: 1.1, home: 'ante',
    look: { armor: 'plate', armorCol: 0xc8a040, trim: 0x1a1a1a, skin: 0xb89040, eyes: 0x40e080, weapon: 'none' },
    record: ['Race: automaton', 'Where: the Treasury, in the hall of gold', 'Duty: counts the Treasury, over and over'],
    drawn: 'A gilded automaton with black joints and green glass eyes: this game\'s own character, made up for it. It is not a figure of anyone in the story, and the story\'s keeper of the Treasury is not drawn.',
    day: ALL(['ante', 'hall_t', 'heaps_w', 'heaps_e', 'vault'], 'counting the gold', 'work'),
    lines: { first: '"Guest. Logged." The gilded automaton\'s abacus clicks. "I am the Tallyman. I count the Treasury."', again: '"Guest. Logged again." Click.',
      ring: 'A figure of gilded metal, its joints ticking, is walking slowly down the hall of gold, its green glass eyes on the drifts of coin. It stops and turns its head to you with a whirr. "Bearer of the Ring. Welcome. Logged." Something inside it clicks, like beads on an abacus. "I am the Tallyman. I count the Treasury. I have counted it four hundred and six times. It has never come out the same."' },
    duty: 'Count the coin. Count the arms. Count the chests. Write it down. Begin again. The total changes every time. Nobody has told me to stop.' }),
];

// ------------------------------------------------------------------------------------------ the households
// Someone who lives on another floor, here only for an hour of their day: they come in by `door` and walk `rounds`
// (data/household.js, within). homeH, set below, is their own floor's household, which keeps their whole day.
const visit = (p, from, to, door, rounds, doing, elsewhere = 'on the Second Floor') => ({ ...p, out: undefined, within: [[from, to, door]], elsewhere, home: rounds[0], day: [[from, to, rounds, doing]] });
const VORLUND = F2_FOLK.find((p) => p.id === 'vorlund');
F1_FOLK.push(visit(VORLUND, 10, 11, 'door_down', ['hall1', 'ossuary', 'chapel', 'crypt1'], 'walking the galleries of the First Floor'));
F3_FOLK.push(visit(VORLUND, 15, 16, 'door_up', ['pillared', 'bonepit', 'vaults', 'crypts3'], 'walking the galleries of the Third Floor'));
// Old Wick goes up to the Glacier after noon to hear what the frost says about his lake; Magister Orvhal takes the
// Gate to the Great Library in the evening, to return what he borrowed and borrow more.
const WICK = F4_FOLK.find((p) => p.id === 'wick'), ORVHAL = F7_FOLK.find((p) => p.id === 'orvhal');
F5_FOLK.push(visit(WICK, 13, 14, 'arch5', ['porch'], 'up from the lake to hear what the frost says', 'on the Fourth Floor'));
F10_FOLK.push(visit(ORVHAL, 20, 21, 'gate10', ['tables'], 'at the Great Library, returning books', 'on the Seventh Floor'));
MEETINGS5.push({ id: 'frostlake5', from: 13, to: 14, place: 'porch', who: ['halvard', 'wick'], doing: 'telling Wick what the frost says about the lake', act: 'sit', stand: ['wick'],
  text: 'Old Wick has come up from the lake, dripping on the snow, and stands at the foot of the porch while Halvard reads him the frost on the windows of the frozen house. Wick listens to every word.' });
const MEETINGS10 = [{ id: 'books10', from: 20, to: 21, place: 'tables', who: ['mehren', 'orvhal'], doing: 'going through the books Orvhal has brought back', act: 'sit',
  text: 'Magister Orvhal has come up from the Seventh Floor with an armful of books, and sits across the reading table from Mehren while the archivist checks every one of them, page by page, for scorch marks.' }];

const H = (folk, places, meetings, floor, rounds) => household({ folk, places, meetings, floor, rounds });
export const DEEP_HOUSEHOLDS = {
  f1: H(F1_FOLK, F1_PLACES, [], 'First Floor', 'going from room to room'),
  f2: H(F2_FOLK, F2_PLACES, MEETINGS2, 'Second Floor', 'going from room to room'),
  f3: H(F3_FOLK, F3_PLACES, [], 'Third Floor', 'going from room to room'),
  f4: H(F4_FOLK, F4_PLACES, [], 'Fourth Floor', 'going along the shore'),
  f5: H(F5_FOLK, FIFTH_PLACES, MEETINGS5, 'Fifth Floor', 'going about the snow'),
  f7: H(F7_FOLK, F7_PLACES, MEETINGS7, 'Seventh Floor', 'going about the floor'),
  f8: H(F8_FOLK, F8_PLACES, MEETINGS8, 'Eighth Floor', 'going from post to post'),
  f10: H(F10_FOLK, F10_PLACES, MEETINGS10, 'Tenth Floor', 'going about the library'),
  treasury: H(TREASURY_FOLK, TREASURY_PLACES, [], 'Treasury', 'going up and down the hall of gold'),
};
for (const f of ['f1', 'f3']) DEEP_HOUSEHOLDS[f].F.vorlund.homeH = DEEP_HOUSEHOLDS.f2;
DEEP_HOUSEHOLDS.f5.F.wick.homeH = DEEP_HOUSEHOLDS.f4;
DEEP_HOUSEHOLDS.f10.F.orvhal.homeH = DEEP_HOUSEHOLDS.f7;
// Each of the Tomb's own residents, once (a visitor's copy is not counted twice).
export const OWN_RESIDENTS = Object.values(DEEP_HOUSEHOLDS).flatMap((h) => h.folk.filter((p) => p.own && !p.homeH));
// Where any of them is now, for the folk pages and anyone who asks (null: not one of these): the floor they are on
// this hour, or their own floor's account of where they have gone.
export function deepWhereNow(id, t) {
  const hs = Object.values(DEEP_HOUSEHOLDS).filter((h) => h.F[id]);
  if (!hs.length) return null;
  const here = hs.find((h) => h.planOf(h.F[id], dayOf(t), hourOf(t)));
  return (here || hs.find((h) => !h.F[id].homeH) || hs[0]).whereNow(id, t);
}
