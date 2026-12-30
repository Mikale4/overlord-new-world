// What Gojo and Sukuna say to each other (#455, the owner: "make sure that they have a bunch of banter between each other...
// there's quite the rivalry there"). All of it is this game's own invention and nothing quoted.
//
// An exchange is one string: 'G: ... | S: ... | G: ...', said in turn over their heads. In front of it, the mood it is for:
//   !  sharp: until they have given up fighting each other (sim/jujutsu.js PEACE_TRUST)
//   ~  easier: afterwards
//   (nothing) either
// {g} and {s} are how many each has finished off in this battle, in words ({G} and {S} at the start of a sentence).
//   ALLIED   on the same side of a battle (game/battletalk.js duet)
//   AGAINST  on opposite sides of one: a bout, the ladder, a quarrel
//   ROAD     on their feet: with you, or passed on the road (game/rivals.js banterTick). `when` says where it fits; `you`:
//            only while they travel with someone.
const parse = (str) => {
  const mood = str[0] === '!' ? 'sharp' : str[0] === '~' ? 'easy' : null;
  return { mood, lines: str.replace(/^[!~]\s*/, '').split(' | ').map((x) => [x[0] === 'G' ? 'gojo' : 'sukuna', x.slice(3)]) };
};
const book = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map(parse)]));

export const ALLIED = book({
  start: [
    '! G: Loser buys lunch? | S: The loser will not need lunch.',
    '! S: Stay out of my way. | G: I was about to say that! In a nicer voice.',
    '! S: The big one is mine. | G: Which one\'s the big one? They all look tiny from up here.',
    '! G: I\'ll take the ones on the left. | S: Take them where you like. They will be in pieces.',
    '! S: Watch closely. You may learn something. | G: I always learn something! Last time it was that you sulk.',
    '~ G: Left or right? | S: Left. | G: I wanted left. | S: Then be quicker.',
    '~ S: Try to keep up. | G: With you? I\'ll walk.',
    '~ G: Same as last time? | S: Last time you talked all the way through it. | G: Same as last time!',
  ],
  killG: [
    '! G: That\'s {g}. Who\'s counting? | S: You are. Out loud.',
    '! G: Did you see that one? | S: I saw something small fall over.',
    '! S: You left the head on. | G: People get upset when I don\'t!',
    '! G: And THAT is how you do it. | S: Slowly?',
    '~ S: Neat. | G: Wait, what? Say that again? | S: Behind you.',
    '~ G: {G}! | S: I can count. | G: I know. I just like saying it.',
  ],
  killS: [
    '! S: {S}. Write it down. | G: I don\'t give marks for untidy work.',
    '! G: Ooh. Bit much. | S: It was exactly as much as I wanted.',
    '! S: That is how it is done. | G: That\'s how it\'s done LOUDLY.',
    '! G: You enjoyed that. | S: Did you not?',
    '~ G: Full marks! | S: I did not ask for marks. | G: You\'re smiling, though.',
    '~ S: {S}. | G: Leave some for me! | S: No.',
  ],
  stealG: [
    '! S: That was mine. | G: It didn\'t have your name on it! | S: It had my name CUT into it.',
    '! G: Thanks for warming that one up. | S: Touch another, and I will warm you up.',
    '! S: I had finished with that. | G: Then why was it still standing?',
    '~ S: Mine. | G: Ours! | S: Mine, and you happened to be near it.',
    '~ G: I only finished your sentence. | S: You put the full stop in the wrong place.',
  ],
  stealS: [
    '! G: Hey! I was building up to that! | S: You talk too long. It died of waiting.',
    '! S: You were slow. | G: I was being THOROUGH.',
    '! G: I\'d already loosened it! | S: Like a lid. Yes. Thank you.',
    '~ G: That was my one. | S: You may have the next. | G: Really? | S: No.',
    '~ G: You could have asked. | S: I could have.',
  ],
  hurtG: [
    '! S: It touched you. | G: I LET it. I was bored. | S: You are bleeding on your nice collar.',
    '! S: So that is what you look like when it hurts. Somebody do it again.',
    '! G: Ow. | S: Say it louder.',
    '! S: The strongest, ladies and gentlemen. | G: Oh, he does jokes now!',
    '~ S: Stop letting them do that. | G: You\'re worried! | S: I am embarrassed for you.',
    '~ S: Left side. You always leave the left side. | G: I know! I KNOW.',
  ],
  hurtS: [
    '! G: Ooh, that looked like it hurt! | S: Come here, and I shall show you how much.',
    '! G: You\'re supposed to duck. | S: Kings do not duck.',
    '! G: Need a plaster? | S: Need a tongue?',
    '! G: Whoever did that: well done! | S: I heard that. | G: You were meant to!',
    '~ G: You all right? | S: Ask me that again, and you will not be.',
    '~ G: Hey. Nobody does that to him but me. | S: ...I can hear you.',
  ],
  lowG: [
    '! S: You may not die to THAT. I forbid it. You are mine to kill. | G: Aw. You do care.',
    '! S: Is the strongest going to lie down now? | G: Just having a stretch.',
    '~ S: Get behind me. | G: Can I have that in writing?',
    '~ S: On your feet, sorcerer. I have nobody else to argue with. | G: Coming, coming.',
  ],
  lowS: [
    '! G: Want a hand? You used to have spare ones. | S: Keep it. I will be taking it later.',
    '! G: If you lose to these, I\'m telling EVERYONE. | S: Then I had better not leave you anyone to tell.',
    '~ G: Hey. Stay up. I\'m not walking this road with nobody to argue with. | S: ...Noted.',
    '~ G: Swap? I\'ll stand there for a bit. | S: Stand where you are. I am enjoying myself.',
  ],
  stop: [
    '! S: Hiding behind that again. | G: It\'s not hiding if everybody can see me!',
    '! G: Nope. Nope. And nope. | S: One day I shall simply wait until you are asleep.',
    '! S: Does it never get tired? | G: I do. It doesn\'t.',
    '~ G: Room for one more back here! | S: I would rather be hit.',
  ],
  fall: [
    '! S: There. The wall is down. Well? Go on, somebody. | G: Whose side are you ON? | S: Mine.',
    '! S: Somebody has taken it off you. Like a coat. | G: I\'ll have it back in a minute!',
    '~ S: It is down. Stand closer. | G: To you? | S: Before I change my mind.',
    '~ G: Little bit open here! | S: I see it. So will they, shortly, when I am in the way.',
  ],
  back: [
    '! G: And we\'re back! | S: A pity. I had almost begun to respect you.',
    '! S: You were more interesting without it. | G: Everybody says that. Then they hit me.',
    '~ S: You took your time. | G: Missed me?',
  ],
  domG: [
    '! G: Everybody\'s coming to mine! | S: I have seen it. There is nothing in it. | G: There\'s EVERYTHING in it!',
    '! S: You might tidy up in here. | G: It\'s infinite! Where would I start?',
    '~ G: Don\'t look at it too long. | S: I looked at it for a whole fight once. I am still here.',
  ],
  domS: [
    '! S: Kneel. | G: Love what you\'ve done with the place! Are those skulls new?',
    '! G: Whoa, careful where you point that! | S: I was careful. That is why you are in one piece.',
    '~ S: Stand where you are. | G: By the skulls? | S: Nothing falls by the skulls.',
  ],
  wheel: [
    '! G: Oh good, you brought HIM. | S: He remembers you. | G: I remember him! He never writes.',
    '! G: If he gets used to me, I\'m going home. | S: That is the idea.',
    '~ G: Hello, big fella! | S: Do not wave at him.',
  ],
  bigG: [
    '! S: So that is how you put them together. | G: Taking notes? | S: Always.',
    '~ G: Cover your ears! | S: It does not make a sound. | G: You\'ve just never stood at the front.',
  ],
  bigS: [
    '! G: That\'s the one that goes through me, isn\'t it? | S: That is the one. | G: Point it THAT way, then!',
    '~ S: Lean left. | G: Leaning!',
  ],
  oopsG: [ // Gojo's catches Sukuna
    '! G: Sorry! | S: You are not. | G: I\'m not!',
    '! S: That was not an accident. | G: It was a HAPPY accident.',
    '~ G: Sorry! Actually sorry! | S: I know. That is worse.',
  ],
  oopsS: [ // Sukuna's catches Gojo
    '! S: You were in the way. | G: I was standing STILL! | S: Yes.',
    '! G: Hey! Wrong side! | S: Is it?',
    '~ S: ...That was an accident. | G: I know. You\'d have aimed for the neck.',
  ],
  downG: [ // Gojo is cut down, in earnest
    '! S: No. Not to these. Get UP. I had not finished with you.',
    '! S: ...Who told you that you could have him? He was MINE.',
    '~ S: Nobody here leaves. Nobody.',
    '~ S: Fool. ...Wait there. I will be quick.',
  ],
  downS: [
    '! G: Huh. ...No. Hang on. That was supposed to be me.',
    '! G: Oh, he is going to be FURIOUS.',
    '~ G: Okay. I\'m done joking around.',
    '~ G: Stay put, you miserable old man. I\'ve got this.',
  ],
  outG: ['S: He is lying down. He will say that he meant to.', 'S: The strongest is having a nap.'], // (nobody dies of a bout)
  outS: ['G: I am never, EVER letting him forget this.', 'G: Has anyone got anything I can draw with?'],
  winMoreG: [
    '! G: {G} to {s}! | S: You count like a child. | G: {G} times!',
    '! G: {G} for me, {s} for you. I\'m only saying. | S: Yours were small.',
    '~ S: {G} to {s}. You were quick today. | G: Did you just... | S: No.',
  ],
  winMoreS: [
    '! S: {S} to {g}. Carry my coat. | G: You haven\'t got a coat. | S: Find me one.',
    '! S: {S}. And you? | G: {G}. But mine were STYLISH.',
    '~ S: {S}. | G: {G}. Fine, I\'ll get lunch. | S: Something with chestnuts. | G: You remembered!',
  ],
  winEven: [
    '! G: {G} each! A draw! | S: The last one was dead before you touched it.',
    '! S: {S} each. | G: Tie-break? | S: Yes. Stand there.',
    '~ G: {G} each. Good number. | S: It is a dull number. ...It will do.',
  ],
  winNone: [
    '! G: We didn\'t get ONE? | S: You will say nothing of this. Ever.',
    '~ S: They were slow to leave us any. | G: We were chatting!',
  ],
});

export const AGAINST = book({
  start: [
    '! G: Hi! Miss me? | S: I have not missed you yet. Hold still.',
    '! S: No crowd, no birds, no interruptions. | G: No excuses, either.',
    '! G: Where were we? | S: You were losing. | G: That is NOT how I remember it.',
    '! S: Take that thing off your eyes. | G: Make me.',
    '~ G: Usual rules? | S: There are rules?',
    '~ S: Do not hold back out of politeness. | G: When have I ever been polite?',
  ],
  hurtG: [
    '! S: There it is. That look. | G: What look? | S: The one where you stop joking.',
    '! G: Okay! That one landed. | S: They will all land.',
    '! S: You bleed like anybody. | G: Better than anybody!',
    '~ G: Oh, that was GOOD. | S: I have been saving it.',
  ],
  hurtS: [
    '! G: How\'s that for a lesson? | S: The teacher is slow.',
    '! S: ...Good. GOOD. More of that. | G: You\'re so strange.',
    '! G: You felt that one! | S: I felt something. It may have been the wind.',
    '~ S: You have improved. | G: So have you! Isn\'t it awful?',
  ],
  stop: [
    'G: Half of what\'s left. Then half of that. | S: I know how it works. I am counting.',
    '! S: Every time. | G: Every time! | S: Then I shall have to take it off you.',
    '! G: So close! | S: Closer than the last. You felt it.',
  ],
  fall: [
    '! S: THERE you are. | G: ...Oh, this is going to sting.',
    '! S: Nothing between us now. | G: Then we do it the old way!',
    '~ S: It is down. Shall I wait? | G: Would you? | S: No.',
  ],
  back: ['! G: Time\'s up! | S: I needed only one more.', '~ G: Back up! | S: Then I shall begin again.'],
  bigS: ['S: This one does not care how far away you are. | G: Yeah. I know that one.', '! G: Not that one. | S: THAT one.'],
  bigG: ['G: Stay right there. This takes everything I\'ve got. | S: Then show me everything.', '! S: At last. The purple one. | G: Say goodbye to the hedge!'],
  domG: ['! G: Welcome to my head. | S: It is as empty as I thought.', '~ G: Come on in! | S: I know the way.'],
  domS: ['! S: Kneel, sorcerer. | G: My knees don\'t do that.', '~ S: You know the house. | G: I love what you do with bones.'],
  // (domain against domain: as the two worlds are about to meet, #485)
  clashin: ['! G: Mine\'s got more stars! | S: Mine has more dead.', '! S: Again, sorcerer. | G: Again! You keep the bones on your side.', '! G: Loser fixes the ground. | S: There will be no ground.', '~ G: Best of... what are we on? | S: I do not count wins. | G: You SO do.', '~ S: You are smiling. | G: So are you! | S: ...I am showing you my teeth.'],
  // (and whose was left standing)
  clashG: ['! G: And your shrine\'s in the river! | S: Come close, and say that again.', '! S: It was the older one. It should have held. | G: It had termites!', '~ G: Still standing! | S: Once.', '~ S: You have been practising. | G: Every morning! Well. Some mornings.'],
  clashS: ['! G: Hey! That took me YEARS! | S: It took me five cuts.', '! S: All that sky, and nothing holding it up. | G: Okay. That one stung.', '~ G: You didn\'t even blink. | S: You blinked for both of us.', '~ S: It was a good one, sorcerer. | G: Was that a compliment? Somebody write that down!'],
  wheel: ['! G: That\'s two against one! | S: He is my shadow. It is one.', '~ G: You brought a FRIEND! | S: Do not call him that.'],
  outG: ['! S: Cut down to size, at last. | G: Ow. Okay. Best of three?', '~ S: Mine, today. | G: Yours, today. Help me up? | S: No.', '! S: Lie there. It suits you. | G: The sky\'s nice from here, actually.'],
  outS: ['! G: And that\'s one for me! | S: Again. | G: Sit down first. You\'re leaking.', '~ G: Mine today! | S: Enjoy it. It is a short day.', '! G: Class dismissed! | S: I shall eat you. | G: He\'s fine, everybody!'],
});

// How each of them is with the other, to go with the moment. what: a book above; mood 'sharp' or 'easy'
export const duets = (what, moment, mood) => (what[moment] || []).filter((x) => !x.mood || x.mood === mood);
const WORDS = 'none one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const word = (n) => WORDS[n] ?? String(n), cap = (x) => x[0].toUpperCase() + x.slice(1);
export const counted = (line, g, s) => line.replaceAll('{g}', word(g)).replaceAll('{s}', word(s)).replaceAll('{G}', cap(word(g))).replaceAll('{S}', cap(word(s)));

const R = (id, str, when = null, o = {}) => ({ id, ...parse(str), when, ...o });
export const ROAD = [
  R('hum', '! S: You hum. | G: I do! | S: Stop. | G: It\'s got four verses.'),
  R('tree', '! G: Race you to that tree. | S: What tree? | G: ...There was a tree there. | S: Yes.', (c) => c.outside),
  R('chart', '! G: Thirty-one. | S: What is thirty-one? | G: Ways you\'ve tried to kill me this week. I\'m keeping a chart. | S: Thirty-two. Look down.'),
  R('eyes', '! S: When I have killed you, I shall keep the eyes. | G: Everybody wants the eyes. Nobody ever asks about the legs. | S: Nobody wants the legs. | G: They\'re GREAT legs.'),
  R('behind', '! G: You walk behind me a lot. | S: I am choosing where to cut. | G: Do the left. The right\'s my good side.'),
  R('further', '! S: A little longer, and I should have finished it. | G: A little longer, and I\'d have finished YOU. | S: Say that facing me. | G: I\'m always facing everybody.'),
  R('sleeves', '! G: When you had four arms, did you have four sleeves? | S: I had no sleeves. | G: Show-off.'),
  R('holding', '! S: You were holding back. | G: So were you. | S: Naturally. | G: How much? | S: How much were YOU?'),
  R('cake', '! G: Hold this a second? | S: It is a cake. | G: Don\'t eat it. | S: Eat what?'),
  R('asleep', '! G: Can\'t sleep? | S: I do not sleep near you. | G: Really? I sleep great near you. Nothing else dares come close.', (c) => c.night),
  R('rain', '! S: You are dry. | G: I\'m always dry. | S: I am wet. | G: There\'s room under here! ...No? Suit yourself.', (c) => c.rain),
  R('flat', '! S: In my day they lay flat on the ground when I went by. | G: Maybe they\'d dropped something.'),
  R('hobby', '! G: If we\'re stuck here, we should get a hobby. | S: I have a hobby. | G: One that doesn\'t need burying.'),
  R('sums', '! S: That thing that stops everything. It stops, and it rests. It stops, and it rests. | G: You did SUMS about me? | S: I can count to two.'),
  R('tiers', '! G: The magic here is so tidy. Ten tiers! Like a wedding cake. | S: It falls over like one.'),
  R('woods', '! S: There is something in those trees. | G: There was. It saw you. | S: It saw us both. | G: It saw me, and then it saw you, and THEN it ran.', (c) => c.forest),
  R('town', '! G: Be nice while we\'re in town. | S: I shall be what I am. | G: That\'s the bit I\'m worried about.', (c) => c.town),
  R('teach', '! G: Did you ever teach anybody? | S: Many. Once each.'),
  R('loud', '! S: You are too loud to be the strongest. | G: And you\'re too grumpy to be second.'),
  R('nice', '! G: Say something nice about me. | S: You will leave a very large hole.'),
  R('marks', '! G: What are the lines on your face for? | S: So that people know whom to beg. | G: You could\'ve worn a badge.'),
  R('mist', '! G: Can you see anything in this? | S: No. | G: I can see everything in this. | S: Then walk into something, and be quiet.', (c) => c.fog),
  R('gone', '! S: Nobody here has ever heard of me. | G: Same! Isn\'t it great? | S: It will be put right.'),
  R('watched', '! S: The one we travel with looks round at you more than at me. | G: I\'m the pretty one. | S: You are the loud one.', null, { you: 1 }),
  R('follow', '! G: So you\'re following somebody now. | S: I am walking. In the same direction. | G: Every day. | S: It is a wide road.', null, { you: 1 }),
  R('trust', '! G: Do you think we\'re trusted? | S: You, no. You smile too much. | G: And you? | S: I am trusted to be exactly this.', null, { you: 1 }),
  R('stairs', '! S: If this ground opens again, I am not holding your hand. | G: You weren\'t holding it last time. You were trying to cut it off.'),
  R('stare', '! G: You\'re staring. | S: You are wearing a blindfold. How would you know? | G: The back of my neck\'s gone cold.'),
  // easier with each other
  R('hum2', '~ S: You did not hum today. | G: You noticed! | S: It was quiet. I disliked it.'),
  R('bun', '~ G: I got you a thing. | S: It is a bun. | G: It\'s a GOOD bun. | S: ...It is a good bun.'),
  R('back', '~ S: If this world ever sends us back. | G: Yeah. We\'d have to finish it. | S: There is no hurry.'),
  R('best', '~ G: Best fight you ever had? | S: You know the answer. | G: I want to hear you say it. | S: No.'),
  R('tired', '~ S: You are tired. | G: I\'m never tired. | S: Then walk slower for some other reason.'),
  R('nine', '~ G: Something came at the camp last night, while I was asleep. | S: It was noisy. | G: There were nine of them. | S: Nine noisy things.'),
  R('class', '~ G: You could come and talk to my class, if we ever get home. | S: What would I tell them? | G: "Run", mostly.'),
  R('angry', '~ S: There is nobody else here worth being angry with. | G: That\'s the nicest thing you\'ve ever said to me. | S: It was a complaint.'),
  R('cards', '~ G: Cards? | S: You can see through the cards. | G: I\'d look away! | S: I have seen you look away. It does not help.'),
  R('cook', '~ S: Tonight I shall cook. | G: You COOK? | S: I have had a thousand years of other people doing it wrong.'),
  R('chart2', '~ G: Thirty-one. | S: You are still counting? | G: It\'s been thirty-one for ages. I was going to ask if you felt all right.'),
  R('stars', '~ G: Do you know any of these stars? | S: None. | G: Me neither. | S: Good. Then nobody can tell us we have them wrong.', (c) => c.night && !c.rain && c.outside),
  R('peach', '~ S: We could take this whole world, you and I. | G: We could. | S: You will not. | G: Nope! Want half a peach? | S: ...Give it here.'),
  R('rain2', '~ S: That trick of yours. With the rain. | G: Room for two! | S: Speak of this, and I will cut you in half. | G: Speak of what?', (c) => c.rain),
  R('old', '~ G: Were you always like this? | S: I was worse. | G: Were you happy? | S: ...I was busy.'),
  R('here', '~ S: This one is not afraid of us. | G: Terrified, I think. Just nosy. | S: It is an agreeable combination.', null, { you: 1 }),
  R('box', '~ G: They put me in a box once, you know. | S: I know. It was dull without you. | G: ...Can I tell people you said that? | S: Nobody would believe you.'),
  // straight after a battle they were both in (c.g and c.s: how many each finished off)
  R('more1', '! G: {G} to {s}, by the way. | S: Nobody asked. | G: I\'m offering it freely.', (c) => c.g > c.s, { after: 1 }),
  R('more2', '! S: {S} to {g}. | G: You counted! | S: It did not take long.', (c) => c.s > c.g, { after: 1 }),
  R('even1', '! G: {G} each. We\'ll need another one, to settle it. | S: There is always you.', (c) => c.g === c.s && c.g > 0, { after: 1 }),
  R('more3', '~ G: {G}! And you only got {s}. Feeling all right? | S: I was watching your left side. Somebody has to.', (c) => c.g > c.s, { after: 1 }),
  R('more4', '~ G: {S}. That was showing off. | S: Yes. | G: I liked the spinny one. | S: ...So did I.', (c) => c.s > c.g, { after: 1 }),
];
