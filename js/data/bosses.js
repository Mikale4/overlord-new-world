// The level-90 guardians of the World weapons and World Items (this game's own, all of it): who each one is, the
// game it will play with you before a blow is struck (game/guardtalk.js), and the one rule of its own it fights by
// (rpg/bossrules.js). No two fight alike. tell: said plainly in the battle log when the fight starts, so the rule can
// be learned in the fight and not only by dying to it. lines: what it says as the fight turns (start, half, low,
// death). The four keepers at the end stand over World Items of the story; who they are is invented.
import { relicSpots } from './legends.js';
import { OVERHAUL } from './overhaul.js';
import { NEW_BOSSES } from './newlegends.js';
import { GUN_BOSSES, gunCreatures } from './gunlegends.js';
import { SHIELD_BOSSES } from './shieldlegends.js';

export const BOSSES = {
  thread_cutter: {
    title: 'Keeper of the Last Thread', voice: 'a quiet fatalist',
    greet: 'The many-armed thing does not turn round. It is winding grey thread from one hand to the next, and it talks without stopping. "Everyone who comes here wants the same thing, and everyone gets the same answer. Sit. Pick a thread. Then we will see how long yours is."',
    ask: [['"What is the Last Thread?"', '"The one every life hangs from at the end. I keep it, and I cut it when it is time." It holds a thread up to the light. "Yours is not due. Not today, I think. I have been wrong before. Twice."']],
    game: 'spindle', rule: 'fate_thread',
    tell: 'The Thread-Cutter ties a grey thread to one of you. While it holds, whatever hurts the Cutter pulls on that one too, unless the one it is tied to strikes the Cutter themselves, which snaps the thread and staggers it.',
    lines: { start: 'Let us measure.', half: 'Your thread is longer than I measured. How annoying.', low: 'Ah. So it is mine that is short.', death: 'Cut... cleanly. Thank you.' },
  },
  noon_sentinel: {
    title: 'The Watch That Keeps Noon', voice: 'stiff and ceremonial; announces the hour',
    greet: 'The winged knight lowers its great helm to look at you. "HALT. State your business, and the hour." It waits, perfectly still. "The hour, traveller. Everyone forgets the hour."',
    ask: [['"Why does it matter what hour it is?"', '"Because I keep it. Dawn, noon, dusk, night. At noon I am the sun. At night I sleep where I stand. Every watchman sleeps, traveller. The good ones admit it."']],
    game: 'hour', rule: 'sundial',
    tell: 'The Noon Sentinel keeps its own day: with each of its turns the hour moves on, dawn, noon, dusk, night. At noon it hits far harder and its flare blinds everyone near it who is not behind it. At night it dozes: it loses its turn and takes half as much again from every blow.',
    lines: { start: 'The watch is set.', half: 'You are keeping excellent time.', low: 'The sun... is going down.', death: 'Relieve... the watch...' },
  },
  sky_cleaver: {
    title: 'The Empty Plate', voice: 'silent; speaks with its sword',
    greet: 'The sky-blue armour stands up. There is nobody inside it: you can see the sky through the eye-slit. It raises its sword in front of its face, point up, and holds it there. A salute. It is waiting to see whether you return it.',
    ask: [['Look it over', 'The plate is old and perfect, without a dent. Whoever wore it last never let a blow land. It shifts its guard as you watch, high to low and back: blade up to catch steel, blade flat to cut arrows out of the air.']],
    game: 'salute', rule: 'stances',
    tell: 'The Sky-Cleaver changes its guard every turn. In High Guard it parries every blow struck at arm\'s length and cuts back at whoever struck. In Sky Guard it cuts arrows, shot and spells out of the air, and a blade up close lands harder. Strike with what its guard is not ready for.',
    lines: { start: '(It brings the sword down into its guard.)', half: '(It taps its own breastplate twice, where you hit it. Approval.)', low: '(Its sword-arm shakes.)', death: '(The armour kneels, and the sword lies down across its knees.)' },
  },
  sundered_king: {
    title: 'Who Broke His Land in Two', voice: 'tragic, weary; the crown speaks too',
    greet: 'The dead king lifts his head. Fire burns in a broken crown above it, and the crown speaks first, in a voice like a forge: "KNEEL." Then the king, very quietly, under it: "Don\'t. Please. It will not let me stop. Break the crown first, before you break me. Promise me that."',
    ask: [['"What happened to your land?"', '"I wanted it all, so the crown gave me the sword that splits the earth. I split my kingdom down the middle to have both halves." He looks at the crack under his throne. "I had neither, after."']],
    game: 'promise', rule: 'burning_crown',
    tell: 'While the Cinder Crown burns over the Sundered King, he cannot fall: it drags him back up. Break the crown and he kneels, fights no more, and takes twice as much from every blow.',
    lines: { start: 'Forgive me.', half: 'It is still burning. The crown, please. The crown.', low: 'Nearly. Nearly.', death: 'Both halves. At last.' },
  },
  moon_hunter: {
    title: 'Who Hunts Under the Moon', voice: 'feral, patient, few words',
    greet: 'The grey troll is crouched by the cairn with its nose to the frost. It sniffs the air, once, twice, and its yellow eyes find you. "Smell you," it says. "Smell you from the road. Smell you now. Run? No. Good. Hunt is better when they stay."',
    ask: [['"What do you hunt?"', '"Slowest one." It grins. "Always the slowest. Then the next slowest. Moon climbs, hunter gets hungry."']],
    game: 'scent', rule: 'the_hunt',
    tell: 'The Moon-Hunter picks its prey, the one of you most hurt, and goes for them. Every other turn it melts into the long grass and strikes from hiding. Its blows get heavier as the moon climbs. But if its prey turns and strikes it, it is staggered, and must choose again.',
    lines: { start: 'Hunt.', half: 'Prey bites. Good prey.', low: 'Moon is going. Hunter is going.', death: 'Good... hunt.' },
  },
  horned_exarch: {
    title: 'King of the Hill-Tribes', voice: 'loud, boastful, laughs at everything',
    greet: 'The goat-headed warlord stands up off a throne of shields and laughs at you, a huge bray of a laugh. "LOOK at this! Little thing come for Kingsfall! Ha! Seven kings I broke with it. Their crowns are on my lid." He thumps his chest. "Arm against arm first, little thing. You win, you fight only me. You lose, you fight all of us!"',
    ask: [['"Who are the seven kings?"', '"Kings who came up my hill." He shrugs, enormous. "Now they are nails in a box. You want to be number eight? Ha!"']],
    game: 'horns', rule: 'warband',
    tell: 'The Horned Exarch blows his war-horn every third turn and more of his warband come running, up to four of them. Every one of his warriors that falls makes him angrier and harder-hitting. Badly hurt, he throws off his cloak for a last stand: faster and stronger, and easier to hurt.',
    lines: { start: 'HA! Come, come!', half: 'You hit like a king! I like you! I will still break you!', low: 'Last stand! LAST STAND!', death: 'Ha... ha. Number eight... is me.' },
  },
  red_harvester: {
    title: 'Who Takes the Red Tithe', voice: 'a cheerful farmer, terrifyingly friendly',
    greet: 'The enormous ogre is leaning on its axe like a farmer on a hoe, looking out over its red field with real pride. "Oh! Visitors! Lovely. Good season for it." It beams at you. "Tithe\'s due, I\'m afraid. Everyone pays the tithe. Coin\'s fine. Or I take it the old way. I don\'t mind which. I do like the old way."',
    ask: [['"What are the scarecrows for?"', '"Keeping the field." It pats one. "They drink up what spills and pass it on to me. Waste not, want not, my old mum said. Before I ate her. Waste not!"']],
    game: 'tithe', rule: 'reaping',
    tell: 'The Red Harvester reaps the weak: whoever of you falls below a third of their health, it goes for, and its next blow on them lands twice as hard. Every one it cuts down heals it and makes it stronger. Its scarecrows feed it every turn while they stand. Fire takes them down quickest.',
    lines: { start: 'Harvest time!', half: 'Oh, that smarts. Good arms on you. Good for ploughing.', low: 'Bad harvest. Bad year.', death: 'Waste... not...' },
  },
  bell_warden: {
    title: 'Who Rings the Last Toll', voice: 'mechanical and liturgical; speaks in tolls',
    greet: 'The bronze bell-tower of a thing turns on its base with a grinding noise. "DONG," it says. "VISITOR. DONG. THE BELLS WILL BE RUNG IN THEIR ORDER. ALL THINGS IN THEIR ORDER. DONG. LISTEN, AND RING THEM BACK, AND THE WARDEN WILL BOW."',
    ask: [['"Why do you ring every dusk?"', '"BECAUSE IT IS DUSK. DONG. BECAUSE IT HAS ALWAYS BEEN DUSK WHEN THE BELL IS RUNG. THE ORDER IS THE ORDER."']],
    game: 'bells', rule: 'three_bells',
    tell: 'Three bells stand on the field: the Deep, the Middle and the High. Every other turn the Bell-Warden chimes one of them. Strike the bell it chimed and the Warden is stunned and its bronze cracks. Strike a wrong bell and it peals, deafening everyone near it, you too. The bells cannot be broken.',
    lines: { start: 'DONG. THE SERVICE BEGINS.', half: 'DONG. THE ORDER IS DISTURBED.', low: 'DO... NG.', death: 'DUSK. DUSK. D...' },
  },
  root_giant: {
    title: 'Grown Into the Forest Floor', voice: 'ancient, slow, sleepy, mild',
    greet: 'The giant is asleep. Moss covers its shoulders, and its roots go down into the ground on every side. Its chest rises once while you watch, very slowly. You could wake it gently. Or not gently.',
    ask: [['Listen to it breathe', 'Hmmmmmmm, it breathes, and the leaves above you shiver. Somewhere very deep under your feet, something shifts to get comfortable.']],
    game: 'wake', rule: 'spreading_roots',
    tell: 'The Root-Giant never moves: its roots move instead. Every turn thorny roots spread across the field, and while it has roots beside it, it drinks through them and heals. Fire runs down its roots into it: any fire that strikes it sets its roots alight, and every burning root near it hurts it. It cannot walk to you, so its roots fetch you: every turn the nearest of you out of its reach is dragged two steps toward it, through the thorns.',
    lines: { start: 'Hmmmm. Awake, then.', half: 'Hmmm. That stings, little sapling.', low: 'Hmm... sleepy... again...', death: 'Hmmmmmmmm.' },
  },
  star_lancer: {
    title: 'Fallen With the Star', voice: 'haughty, zealous, contemptuous of the earthbound',
    greet: 'The night-blue angel does not come down to speak to you. It hangs in the air above the casket with its spear across its knees. "Crawling thing. You have come to take the spear that slew a star? From me? Look up, crawling thing. You will not get another chance to."',
    ask: [['"What did the star do to you?"', '"Nothing. It was beautiful and it was above me." The angel looks up. "Now nothing is."']],
    game: null, rule: 'skyfall',
    tell: 'Every third turn the Star-Lancer climbs into the sky, out of reach of everything, and a ring of starlight marks where it will come down. On its next turn it falls there like a star. Get out of the marked ground. Where it lands, it stands stunned for a moment and every blow hits it harder.',
    lines: { start: 'Look up.', half: 'You dare reach this high?', low: 'The sky... is so far away.', death: 'Falling... again...' },
  },
  horizon_watch: {
    title: 'Still Watching for the Army', voice: 'loyal, hopeful, lonely',
    greet: 'The dead sentry turns to face you, and its whole body lights up with joy. "At LAST! I have watched the horizon for so long. Are you the army? Is it over? Give me the watchword, friend, and I will stand down."',
    ask: [['"How long have you waited?"', '"Since the beacons were built." It points at them, two black braziers. "When the enemy came, I would light them, and the army would come. Nobody ever told me to stop."']],
    game: 'password', rule: 'signal_fires',
    tell: 'The Horizon Watch keeps two signal beacons burning. Every third turn each beacon still alight calls a knight of the fog to the field. Put the beacons out, cold and water work best on them, and no more will come.',
    lines: { start: 'To arms! Light the beacons!', half: 'Hold! Hold the line! They will come!', low: 'Why does nobody come?', death: 'Relieved... at last.' },
  },
  hundred_winds: {
    title: 'Whose Arrows the Wind Still Carries', voice: 'playful show-off; whistles',
    greet: 'The bones in the green cloak are standing on one of the arrows, on one foot, whistling. They hop down. "Visitors! Do you shoot? Everybody shoots, out here. Shoot with me first. A friendly one. Hit the knot on that old post and the wind is yours for a while. Miss, and, well." The bones laugh. "Then it is still mine."',
    ask: [['"Is the wind really yours?"', '"Mine and nobody\'s. It goes where it likes. I just go with it." They lick a finger and hold it up. "It is going to change in a moment. It always does."']],
    game: 'archery', rule: 'shifting_wind',
    tell: 'The wind turns every time the Hundred Winds takes its turn, and pushes everyone on the field a step along. Arrows, bolts, shot and spells cast with the wind behind them hit a quarter harder; against it, a quarter softer. Its own arrows always ride the wind.',
    lines: { start: 'Wind\'s up!', half: 'Ooh, nice one. The wind liked that.', low: 'The wind is... dropping.', death: 'Carry me... somewhere nice.' },
  },
  star_watcher: {
    title: 'The Last of the Order', voice: 'gentle, melancholy astronomer',
    greet: 'The skeleton in the night-blue cowl is lying on its back on the casket, looking up. "Oh. Hello. I didn\'t hear you. Would you sit with me a while? The stars are good tonight." It doesn\'t move. "I know what you came for. I\'ll shoot you for it after, I\'m afraid. I always do."',
    ask: [['"Why shoot the stars down?"', '"They fall anyway. Every one of them. I would rather they fell where I could find them." It sighs. "I aim very carefully. If you ever see my mark on the ground under you, step off it. I will not change where I aim."']],
    game: 'stars', rule: 'farstar_aim',
    tell: 'The Last Star-Watcher takes aim and marks the ground under one of you with starlight. On its next turn it looses there: whoever stands on the mark takes a terrible shot. Step off the mark. After every shot it moves to the farthest corner it can find.',
    lines: { start: 'Hold still. Please.', half: 'You moved. Good. You should.', low: 'The sky is going out.', death: 'I can see... all of them.' },
  },
  aeon_keeper: {
    title: 'Who Keeps the Storm Turning', voice: 'mournful, obsessed with counting time',
    greet: 'The drowned lich turns slowly in the water over the casket. "One hundred and twelve thousand, four hundred and six," it says. "That is how many times the storm has turned since I last spoke to anyone. One hundred and twelve thousand, four hundred and seven. You should not be here when the well overflows."',
    ask: [['"What happens when it overflows?"', '"Everyone who is not in the eye drowns." It points at a still place in the water. "The eye moves. It always moves. One hundred and twelve thousand, four hundred and nine."']],
    game: null, rule: 'rising_storm',
    tell: 'The Aeon-Keeper\'s storm rises with every turn it takes, striking everyone outside the eye of the storm a little harder each time, until the well overflows and drowns everyone outside the eye at once. The eye, the circle of blue light, moves every turn: stand in it. Silencing the lich stops the storm rising.',
    lines: { start: 'One.', half: 'Two thousand... no. I have lost count.', low: 'The water... is so cold.', death: 'Zero.' },
  },
  last_scribe: {
    title: 'Who Wrote the Word of Ending', voice: 'pedantic scholar, regretful',
    greet: 'The lich in the roofless scriptorium does not look up from its writing. "If you have come for the wand you will have to answer three questions first. I have three wards left, and each correct answer unwrites one. Do try to be correct. People are so rarely correct."',
    ask: [['"What is the Word of Ending?"', '"A word that, written next to a name, ends it." It finally looks up. "I wrote it. I have been trying to unwrite it for four hundred years. Words are very hard to take back. And if I am interrupted while I write, I make a mess of it. Remember that."']],
    game: 'riddles', rule: 'word_of_ending',
    tell: 'Every third turn the Last Scribe starts writing one of your names beside the Word of Ending. If it gets to its next turn without being hurt badly enough, stunned or silenced, it finishes the word, and the one it named loses most of their life at once. Each of its wards still standing turns aside part of every blow.',
    lines: { start: 'Let us begin the lesson.', half: 'Hm. Adequate.', low: 'An ending. How fitting.', death: 'At last... a full stop.' },
  },
  hundred_handed: {
    title: 'The Blind Hermit', voice: 'serene; speaks in riddling calm',
    greet: 'The monk\'s bones sit facing away from you, wrapped in prayer-cloth. "Footsteps," it says. "Three of you. No. Four. One is trying to breathe quietly." Its skull tilts. "I have no eyes. I have not had eyes for three hundred years. Sit, and be still with me, if you can."',
    ask: [['"How do you fight without eyes?"', '"I hear what moves." It lifts one bony hand. "The still are invisible to me. The loud are very, very visible."']],
    game: 'stillness', rule: 'blind_master',
    tell: 'The Hundred-Handed is blind. Anyone who neither moved nor acted on their last turn is hidden from it. Every blow it lands counts toward its Hundred Hands; at five, it strikes everyone beside it again and again.',
    lines: { start: 'Breathe.', half: 'You are learning to be quiet.', low: 'Silence, at last.', death: '...' },
  },
  heaven_shaker: {
    title: 'Who Punches the Storm', voice: 'jolly giant sportsman',
    greet: 'The grey giant is punching the air, and the air is punching back: thunder cracks round its fists. It sees you and roars with laughter. "Ho! Little ones! Come to wrestle the mountain? Ho ho! I respect a fighter. Take one punch from me first, just one, to show me you are serious, and I promise I will not call down the thunder."',
    ask: [['"Why do you stand on that rock?"', '"Because it is the TOP!" It stamps on the peak. "King of the hill! Nobody has knocked me off in a hundred years. You want to try? Shove me! Ho ho!"']],
    game: 'punch', rule: 'king_of_the_hill',
    tell: 'The Heaven-Shaker stands on its peak, and on its peak it shrugs off blows and heals. Knock it off with a shove, a slam or one very heavy blow, and it must walk back. Stand on the peak yourself and you hit harder, and it cannot get back up.',
    lines: { start: 'Ho! King of the hill!', half: 'HO! A real fight at last!', low: 'Ho... ho... good... good...', death: 'Best... fight... in a hundred years. Ho.' },
  },
  unreturning: {
    title: 'Who Did Not Come Back', voice: 'stoic, laconic; speaks in short lines',
    greet: 'The swordsman\'s bones stand, the white scabbard in one hand. "One," it says. "Send one. The rest watch." Its skull turns from face to face. "Choose."',
    ask: [['"Why only one?"', '"Honour." A long silence. "I came here alone. I will go alone."']],
    game: 'duel', rule: 'honour_duel',
    tell: 'The Unreturning fights a duel: it goes only for the one you chose. If anyone else lays a blow on it, the duel is broken. It calls its retainers out of the ground and fights with all it has. Keep the duel and it will honour the one who beat it.',
    lines: { start: 'Draw.', half: 'Good.', low: 'Again.', death: 'Well... done.' },
  },
  powder_ghost: {
    title: 'Who Held the Ditch', voice: 'gruff old soldier, coughing',
    greet: 'Something coughs in the smoke. "Hold it RIGHT there." A musket barrel pokes out of the fog, then a skull in a powder-black hat. "Friend or foe? Doesn\'t matter. Orders are orders. Nobody gets the gun. Not the Empire, not the King, not you." Another cough. "And mind the kegs. Lot of powder about."',
    ask: [['"The war is over. It ended a hundred years ago."', '"Heard that one before." It spits, somehow. "Every time I hear it, the next thing I hear is a cavalry charge. No. I hold the ditch."']],
    game: null, rule: 'powder_kegs',
    tell: 'Powder kegs lie about the Powder-Ghost\'s ditch. Hit one and it blows, burning everyone beside it, the ghost too, and any keg beside it goes up as well. Every third turn the ghost looses a full volley at one of you, then has to spend its next turn reloading.',
    lines: { start: 'Load! Aim!', half: 'Ha! Not bad! Load!', low: 'Running... out... of shot...', death: 'Ditch... held...' },
  },
  last_magistrate: {
    title: 'Still Holding Court', voice: 'pompous judge, dry and absurd',
    greet: 'The judge\'s bones bang a gavel on a standing stone. "ORDER. The court will now hear the case of" (it peers at you) "the accused. You stand charged. The court has your record before it." It shuffles papers that are not there. "How do you plead?"',
    ask: [['"On what authority?"', '"On the authority of the court." Bang. "Which is me. Every third hour the court is in session, and anyone who raises a hand against it in session is in contempt, and pays for it twice." Bang.']],
    game: 'trial', rule: 'court_in_session',
    tell: 'Every third turn the Last Magistrate bangs its gavel: court is in session until its next turn, and anyone who strikes it in session is in contempt and takes half the blow back. Each turn it finds guilty whoever hurt its side most since its last, marks them, and goes after them.',
    lines: { start: 'The court will come to order.', half: 'Objection! Overruled. By me.', low: 'The court... will adjourn...', death: 'Case... closed.' },
  },
  myriad_shade: {
    title: 'Snickerglass, the Myriad Shade', voice: 'a giggling prankster',
    greet: 'A dozen glittering eyes open in the reeds, all at once, and blink in turn like a row of lanterns. Then a lanky shadow unfolds out of the water with a grin full of teeth. "VISITORS! Oh, oh, oh, I love visitors! Nobody visits. Do you know any games? I know games. Let\'s play one. Let\'s play the cup game! Three cups, one star. Easy! Unless I cheat. I never cheat." It winks with nine of its eyes. "Much."',
    ask: [['"What are you?"', '"Snickerglass! Keeper of the Myriad Star, thrower of stars, finder of things you didn\'t lose yet." It pulls one of your coins out of your ear and gives it back. "See? Found it."']],
    game: 'shell', rule: 'pranks',
    tell: 'Snickerglass plays tricks. It splits into copies of itself and shuffles them round; a copy pops when struck, and plays a trick on whoever struck it. Every turn it pulls a prank: swaps you round, picks your pockets, blows smoke, sticks a sign on your back, tickles. Anything it steals, it has on it when it falls. Don\'t believe it the first time it dies.',
    lines: { start: 'Ready or not!', half: 'Ow! Rude! Again, again!', low: 'Okay, okay, this one isn\'t a joke.', death: 'Ha... got... you... no, wait, you got me.' },
  },
  the_moonless: {
    title: 'Seen Only When There Is No Moon', voice: 'vain, theatrical, flirting',
    greet: 'The pale woman looks you up and down from boots to hair and sighs. "Oh, darling. That outfit." She holds out a cold hand. "Well. Nobody has asked me to dance in a century and I refuse to fight a stranger. Dance with me first. Mirror me, darling: when I go left, you go right. Try to keep up."',
    ask: [['"Why only on moonless nights?"', '"The moon is so unflattering." She touches her cheek. "Darkness suits me. I suit it. Everyone who looks at me long enough in the dark falls a little in love. Then a lot."']],
    game: 'dance', rule: 'moon_kiss',
    tell: 'The Moonless blows a kiss at one of you every turn, and they fall a little more in love. At three kisses she has them: charmed for two turns. Anyone who strikes her spurns her and is kissed once less. Every other turn she melts into the dark.',
    lines: { start: 'Shall we?', half: 'Oh, you are rough. I like that.', low: 'How rude. How very rude.', death: 'At least... there is no moon to see me.' },
  },
  beastwarden: {
    title: 'Master of the Forest\'s Beasts', voice: 'gruff, protective, loves animals more than people',
    greet: 'The great scarred lizardman is kneeling over a wolf. The wolf is badly hurt, a broken arrow in its flank, and it growls at you weakly. The Beastwarden doesn\'t look up. "Hunters did that. People like you." Its tail lashes. "So. What are you going to do about it?"',
    ask: [['"Why do the beasts follow you?"', '"Because I never whipped one that didn\'t bite first." It holds up the golden collar. "The Leash is for people."']],
    game: 'wolf', rule: 'pack_bond',
    tell: 'While a beast stands beside the Beastwarden, it throws itself in the way and every blow at the Beastwarden does half as much. Every other turn it whistles another beast out of the forest, up to three. Pull them away, or put them down.',
    lines: { start: 'To me! All of you!', half: 'Hold them! Hold!', low: 'Run. All of you, run.', death: 'Look after... them...' },
  },
  last_cantor: {
    title: 'Choirmaster of the Dead', voice: 'a diva perfectionist',
    greet: 'The choirmaster\'s ghost raps a baton on the casket and the dead choir behind it falls silent. "No, no, NO. That entrance was dreadful. Who taught you to walk? Never mind." It points the baton at you. "Sing. One line. If it is beautiful, the choir will listen to you. If it is flat, I will be very upset."',
    ask: [['"What happens when the choir finishes?"', '"Finishes? A choir does not finish. It reaches the crescendo." The baton swells in the air. "And then everyone who is not singing is crushed by the sound. It is very moving."']],
    game: 'sing', rule: 'crescendo',
    tell: 'The Last Cantor\'s music builds each turn toward a crescendo, and at the fifth beat a Grand Chorus crushes everyone on your side. Every voice of its choir you silence for good drops the music back two beats. Silencing the Cantor itself stops the music at once.',
    lines: { start: 'From the top!', half: 'Flat! FLAT!', low: 'The last... movement...', death: 'Bravo.' },
  },
  // the keepers of the story's World Items (data/treasure.js WORLD_CHESTS): their own fights, this game's own
  marionette_abbess: {
    title: 'Who Plays With What the Scripture Left', voice: 'sweet, childlike, creepy',
    greet: 'A tall wooden woman in an abbess\'s robes sits on the casket swinging her legs. Strings run from her fingers up into the dark, and two blank-faced mannequins stand beside her. "Oh! New friends!" Her painted mouth does not move when she talks. "Do you want to see my puppet show? Guess the ending right and I won\'t play with your strings. Not at first."',
    ask: [['"Where did you come from?"', '"The people with the silver chains left a box here. They left me to watch it." She tilts her head all the way over. "They never came back to play. You will play, won\'t you?"']],
    game: 'puppets', rule: 'puppet_strings',
    tell: 'The Marionette Abbess ties a string to one of you every turn and works them like a puppet for a turn against their own side. Every string she spins costs her a little of her own wood. Her mannequins throw themselves in front of her while they stand beside her.',
    lines: { start: 'Let\'s play!', half: 'You\'re pulling too hard!', low: 'My strings... my strings...', death: 'Show\'s... over...' },
  },
  endless_coil: {
    title: 'Whose End Is Its Beginning', voice: 'ancient, sleepy, talks in circles',
    greet: 'The bone serpent is coiled round the cairn three times, and its jaws are closed on its own tail. One eye opens. "Ah," it says, and its voice comes round from behind you. "You again. Or someone like you. It is always someone like you." It yawns without letting go of its tail. "Tell me. Which came first: the head, or the tail?"',
    ask: [['"Can you die?"', '"Everything ends." The eye closes. "And then it begins again, from the other end. If you want to stop me, stop the end first. Then the beginning has nothing to begin from."']],
    game: 'circle', rule: 'endless_coil',
    tell: 'The Coil Without End has a head and a tail, and they are not the same body. While its tail lives, its head cannot die for good: it grows back from the tail, twice. Cut the tail down first; the tail itself grows back three turns later if the head is still alive.',
    lines: { start: 'Again.', half: 'Again. Again.', low: 'This is the part where it ends. It always ends.', death: '...and begins...' },
  },
  heartwood_warden: {
    title: 'Who Tends the World\'s Seeds', voice: 'gentle, motherly, sorrowful',
    greet: 'A tall figure of living wood stands among the roots, moss for hair, its staff budding at the top. It looks at you the way a gardener looks at weather. "You have come for the seeds. Everyone does. Will you plant one first, and promise to tend it? Things should grow before they are taken."',
    ask: [['"What are the thorns round the roots?"', '"My children." It touches a seed-pod. "I plant, and they grow. If you tread on a seed before it sprouts, it never does. That is a terrible thing to do to a seed." It sighs. "Do it anyway, if you must."']],
    game: 'seed', rule: 'seed_sowing',
    tell: 'The Heartwood Warden plants seeds, marked in green, near you every turn. Two turns later each one still there sprouts into a Thornling. Stand on a seed at the end of your turn and you crush it. Badly hurt, the Warden takes its Thornlings back into itself to heal.',
    lines: { start: 'Grow.', half: 'Even trees bleed sap.', low: 'Autumn comes for everything.', death: 'Plant... one... for me.' },
  },
  echo_sage: {
    title: 'Who Sees Both Worlds', voice: 'an echo; says your words back, changed',
    greet: 'The robed figure sits inside two painted circles, one inside the other, and it has your face. Then it has its own again. "You have come for the Mandala," it says, in your voice. "You have come for the Mandala," it says again, in its own. "Tell me something true about yourself, and I will tell you how strong your reflection is."',
    ask: [['"What is the other world?"', '"This one, turned round. In it, you are standing where I am, and I am standing where you are." It smiles your smile. "You will meet yourself there. Be kind. You will not be."']],
    game: 'echo', rule: 'mirror_world',
    tell: 'The Echo-Sage calls the strongest of you out of the other world: a reflection of them, fighting for it. Every time it is badly hurt, another of you is reflected. Each of you strikes your own reflection harder than anyone else can.',
    lines: { start: 'Meet yourself.', half: 'And again. Meet yourself again.', low: 'Which of us is the reflection?', death: 'Only... one... world... now.' },
  },
};
if (OVERHAUL) Object.assign(BOSSES, GUN_BOSSES); // the keepers of the guns' World weapons
if (OVERHAUL) Object.assign(BOSSES, SHIELD_BOSSES); // the keeper of the World shield
if (OVERHAUL) Object.assign(BOSSES, NEW_BOSSES); // the keepers of the overhaul's eight new World weapons
export const BOSS_IDS = Object.keys(BOSSES);

// ------------------------------------------------------------------ the keepers and the rules' own creatures
// G(): a guardian at level 90, as data/legends.js makes them. P(): a thing on the field that never takes a turn (a
// bell, a keg, a beacon, a scarecrow): it can be struck, and the rule that put it there says what that does.
const G = (name, model, look, tags, o, desc) => ({ name, lvl: 90, model, look, tags: [...tags, 'boss'], coin: [6000, 12000], immune: ['fear', 'charm', 'sleep'], loot: [['gemstone', 1, 2, 4]], ...o, desc });
const NEVER = ['fear', 'charm', 'sleep', 'poison', 'bleed', 'stun', 'root', 'slow', 'blind', 'silence', 'burn', 'frozen', 'taunt', 'mark', 'atk_down', 'def_down', 'fester'];
const P = (name, model, o, desc) => ({ name, lvl: 90, model, tags: ['construct', 'prop'], hp: 1, atk: 0.1, def: 1, eva: -40, move: 0, abilities: [], loot: [], coin: [0, 0], immune: NEVER, prop: true, ...o, desc });
export const BOSS_MONSTERS = {
  marionette_abbess: G('The Marionette Abbess', 'elder_lich', { armor: 'robe', armorCol: 0x5a1a3a, cape: 0xe8d8c0, helm: 'cowl', skin: 0xc8a878, weapon: 'none', scale: 1.7 }, ['construct'],
    { hp: 8.0, atk: 1.2, def: 2.0, mag: 2.7, eva: 15, move: 4, ranged: 6, abilities: ['magic_arrow', 'ruin_bolt', 'fear', 'protection'], dtype: 'arcane', resist: { fire: 1.5, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A tall wooden woman in an abbess\'s robes with strings running from her fingers into the dark. She keeps the casket the Theocracy\'s people left behind, and wants someone to play with.'),
  endless_coil: G('The Coil Without End', 'skeletal_dragon', { scale: 1.3 }, ['undead', 'beast'],
    { hp: 9.0, atk: 3.2, def: 2.4, move: 4, abilities: ['attack', 'bite', 'tail_sweep', 'constrict', 'dread'], dtype: 'pierce', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'] },
    'A serpent of old bone coiled three times round the cairn, its jaws shut on its own tail. It has ended many times. It does not stay ended.'),
  heartwood_warden: G('The Heartwood Warden', 'troll', { armor: 'hide', armorCol: 0x3a5a2a, skin: 0x5a7a3a, weapon: 'staff', metal: 'wood', scale: 1.9 }, ['humanoid'],
    { hp: 9.0, atk: 2.4, def: 2.4, mag: 2.4, move: 4, abilities: ['attack', 'entangle', 'heal', 'barkskin', 'earthquake'], dtype: 'blunt', resist: { fire: 1.5, blunt: 0.75, cold: 0.75 } },
    'A tall figure of living wood in the deep of the Great Forest, moss for hair and a budding staff in its hand. It tends the seeds of the world, and the chest the roots hold.'),
  echo_sage: G('The Echo-Sage', 'imperial_mage', { armor: 'robe', armorCol: 0xe8e0c8, cape: 0x2a2a4a, helm: 'cowl', weapon: 'staff', metal: 'gold', scale: 1.4 }, ['humanoid'],
    { hp: 8.0, atk: 1.2, def: 2.0, mag: 2.8, eva: 12, move: 4, ranged: 7, abilities: ['magic_arrow', 'ruin_bolt', 'holy_light', 'protection', 'fear'], dtype: 'arcane', resist: { arcane: 0.5 } },
    'A robed figure who sits inside two painted circles, and has your face as often as its own. It keeps the Mandala of the two worlds.'),
  // the rules' own creatures (rpg/bossrules.js)
  cinder_crown: { name: 'The Cinder Crown', lvl: 90, model: 'prop_crown', tags: ['construct'], hp: 2.4, atk: 1.0, def: 1.6, mag: 2.4, eva: 20, move: 3, ranged: 5, flying: true, abilities: ['fireball', 'magic_arrow'], loot: [], coin: [0, 0], dtype: 'fire', resist: { fire: 0, cold: 1.5, poison: 0 }, immune: NEVER, desc: 'A broken crown of black iron with fire burning in it, that hangs in the air over the Sundered King and will not let him fall.' },
  coil_tail: { name: 'The Tail-End', lvl: 90, model: 'skeletal_dragon', look: { scale: 0.8 }, tags: ['undead', 'beast'], hp: 3.6, atk: 2.4, def: 2.0, move: 3, abilities: ['attack', 'tail_sweep', 'constrict'], loot: [], coin: [0, 0], dtype: 'blunt', resist: { holy: 1.5, negative: -1, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'], desc: 'The tail of the Coil Without End, loose and fighting on its own. The head grows back out of it.' },
  mannequin: { name: 'Mannequin', lvl: 85, model: 'golem', look: { armorCol: 0xb89a70, skin: 0xc8a878, scale: 1.1 }, tags: ['construct'], hp: 2.6, atk: 1.8, def: 2.2, move: 4, abilities: ['attack', 'taunt'], loot: [], coin: [0, 0], dtype: 'blunt', resist: { fire: 1.5, poison: 0 }, immune: ['fear', 'charm', 'sleep', 'poison', 'bleed'], desc: 'A blank-faced wooden figure on strings that throws itself in front of the Marionette Abbess.' },
  thornling: { name: 'Thornling', lvl: 85, model: 'goblin', look: { skin: 0x4a7a2a, armor: 'hide', armorCol: 0x3a2a1a, weapon: 'club', metal: 'wood', scale: 0.9 }, tags: ['beast'], hp: 1.6, atk: 1.8, def: 1.6, move: 4, abilities: ['attack', 'entangle'], loot: [], coin: [0, 0], dtype: 'pierce', resist: { fire: 1.5 }, immune: ['charm'], desc: 'A knee-high thing of thorn and bark, sprouted from one of the Heartwood Warden\'s seeds.' },
  relic_bell: P('Bell', 'prop_bell', { hp: 50, resist: { sonic: 0 } }, 'A bronze bell on a frame. It rings when it is struck, and it cannot be broken.'),
  powder_keg: P('Powder Keg', 'prop_keg', { hp: 1 }, 'A keg of old black powder. It does not need much of a reason.'),
  signal_beacon: P('Signal Beacon', 'prop_beacon', { hp: 1.2, def: 0.6, resist: { fire: 0, cold: 2, poison: 0 } }, 'An iron brazier full of fire that has burned for a century, to call an army that never came.'),
  ...gunCreatures(P),
  scarecrow: P('Red Scarecrow', 'prop_scarecrow', { hp: 1.1, def: 0.5, resist: { fire: 2, poison: 0 } }, 'A scarecrow of straw and old cloth soaked red. It drinks what spills on the field and gives it to the Red Harvester.'),
};

// ------------------------------------------------------------------ where the keepers stand (data/treasure.js chests)
// The guardian stands 5 paces from its chest toward the map's middle (world/structures.js meta.keeper), and the
// chest's seal is now its death.
export const KEEPER_SITES = [
  { key: 'downfall', chest: 'scripture_casket', x: 470, z: 985, boss: 'marionette_abbess', name: 'The Abandoned Casket', guards: [['vampire_bride', 2]], escorts: [['wraith', 3]] },
  { key: 'ouroboros', chest: 'serpent_cairn', x: 300, z: 80, boss: 'endless_coil', name: 'The Serpent Cairn', guards: [['skeleton_warrior', 2]], escorts: [['skeleton_archer', 3]] },
  { key: 'seeds', chest: 'tob_heartwood', x: 560, z: 180, boss: 'heartwood_warden', name: 'The Heartwood', guards: [['dire_wolf', 2]], escorts: [['ogre', 2], ['dire_wolf', 1]] },
  { key: 'mandala', chest: 'mandala_shrine', x: 930, z: 520, boss: 'echo_sage', name: 'The Mandala Shrine', guards: [['old_guarder', 2]], escorts: [['old_guarder', 3]] },
];
export const KEEPER_LOCATIONS = Object.fromEntries(KEEPER_SITES.map((s) => ['keeper_' + s.key, {
  name: s.name, anchor: 'keeper.' + s.key, entry: 'keeper.' + s.key + 'Gate',
  groups: [s.escorts.map(([m, n]) => [m, n, 90]), [[s.boss, 1, 90], ...s.guards.map(([m, n]) => [m, n, 90])]],
  boss: s.boss, respawn: 0, hostile: false,
}]));
export const keeperSpots = (s) => relicSpots(s);
// The boss of a location group (sim/quests.js LOCATIONS), if it is one of these.
export const bossOfGroup = (members) => members.find(([m]) => BOSSES[m])?.[0] || null;
