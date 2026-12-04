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
//
// Their days follow the rules of data/household.js; the undead, golems and spirits keep their posts round the clock.
import { F1_PLACES, F2_PLACES, F3_PLACES, F7_PLACES, F10_PLACES } from '../world/deep.js';
import { FIFTH_PLACES } from '../world/tomb.js';
import { household } from './household.js';

const ALL = (place, doing, act) => [[0, 24, place, doing, act]];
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
  tombGuard('stairguard', 'The Guard at the Barred Stair', guard('plate', 0x6a5030, 'halberd'), ALL('hall1', 'standing at the foot of the barred stair', 'watch'),
    { hall1: 1, duty: 'the stair from the surface', text: 'It stands where the stair from the surface comes down behind its bars, and faces whoever comes in. It does not tire, and it does not leave.' },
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
];
export const MEETINGS2 = [
  { id: 'candles2', from: 20, to: 21, place: 'greathall', who: ['ink', 'ash', 'rose'], doing: 'lighting the Great Hall for the night', act: 'work',
    text: 'The three brides go down the Great Hall together, lighting the candles one by one, until the pale figures along the walls seem to move in the light.' },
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
];
export const MEETINGS7 = [
  { id: 'reports7', from: 9, to: 10, place: 'sanctum', who: ['scribe', 'ledgerimp'], doing: 'going over the morning\'s reports', act: 'work', stand: ['ledgerimp'],
    text: 'In the study at the back of the temple the imp reads out the morning\'s reports, one by one, and the scribe writes each one down without a word.' },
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
];

// ------------------------------------------------------------------------------------------ the households
const H = (folk, places, meetings, floor, rounds) => household({ folk, places, meetings, floor, rounds });
export const DEEP_HOUSEHOLDS = {
  f1: H(F1_FOLK, F1_PLACES, [], 'First Floor', 'going from room to room'),
  f2: H(F2_FOLK, F2_PLACES, MEETINGS2, 'Second Floor', 'going from room to room'),
  f3: H(F3_FOLK, F3_PLACES, [], 'Third Floor', 'going from room to room'),
  f5: H(F5_FOLK, FIFTH_PLACES, MEETINGS5, 'Fifth Floor', 'going about the snow'),
  f7: H(F7_FOLK, F7_PLACES, MEETINGS7, 'Seventh Floor', 'going about the floor'),
  f10: H(F10_FOLK, F10_PLACES, [], 'Tenth Floor', 'going about the library'),
};
// Where any of them is now, for the folk pages and anyone who asks (null: not one of these).
export function deepWhereNow(id, t) {
  for (const h of Object.values(DEEP_HOUSEHOLDS)) if (h.F[id]) return h.whereNow(id, t);
  return null;
}
