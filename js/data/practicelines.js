// What people say about a practice fight (#424, game/practice.js): when you ask (ask), and when it is over: they won it
// (won), they lost it (lost), or time was called (time). Placeholders as in data/ownlines.js ({lord}, {name}, {npc}).
// Someone of the story speaks as themselves (BY_ID); everyone else by what they are to you, their first trait that has a
// line, or neither. You need not have been in it yourself: a line that takes you for the one they fought starts with "@",
// and is said only when you stood on the other side (and every list has one without).
export const BY_ID = {
  frieren: {
    ask: [`"A practice fight." Frieren considers it for a while. "All right. I'll hide how much mana I have, so don't be disappointed."`, `Frieren closes the book on her finger. "Now? I was at a good part. ...All right. It'll still be a good part."`, `"Fern used to ask me that." Frieren picks up the staff. "She'd be up before I was. It was awful."`],
    won: [`@"You're faster than last time." Frieren is already putting the staff away. "Another fifty years and I'd have to pay attention."`, `"I've seen that opening before. About three hundred years ago." She yawns. "It worked better on me then."`, `"That was a good spell to end on. It's from a very boring grimoire. You have to get to the last page."`],
    lost: [`"Oh. I lost." Frieren looks more interested than she has all day. "Do that again. The part in the middle."`, `"Hm. That's what I get for being lazy." She doesn't sound sorry about it.`, `Frieren sits where she fell and looks at the sky. "I should remember this one," she says, and seems to be doing it.`],
    time: [`"It's getting late. Fights like that used to go on for days." She doesn't sound as if she misses them.`, `"Nobody won? That's all right. There's plenty of time." For Frieren, there is.`],
  },
  rudeus: {
    ask: [`"Practice? Sure. Just no aiming for the face. I've only the one, and people are used to it."`, `"I used to do this every morning. Then I'd fall over, and then there'd be breakfast. Is there breakfast?"`, `Rudeus rolls one shoulder. "Fine by me. I'll keep the ground where it is. Mostly."`],
    won: [`@"I had the ground on my side. I put it there." Rudeus holds out a hand. "Again?"`, `"Ha! I mean. Good fight. I'm being gracious. This is me, being gracious."`, `"The trick is to be a coward early. Then you're already where they're not."`],
    lost: [`Rudeus lies there and looks at the sky. "I had a plan for that. The plan was not that."`, `"All right, I've been beaten by worse. And by better. And by my little sister." He gets up in stages.`, `"Noted. Dodge first, be clever second." He says it like someone who has noted it before.`],
    time: [`"Call it even. If I use any more mud today, somebody's going to have to clean it up, and I know who."`, `"A draw's good. A draw is everybody going home. I like those."`],
  },
  rimuru: {
    ask: [`"A sparring match? Great! I'll go easy. Well, I'll go medium."`, `"Sure! It's been a while since anybody fought me who didn't want to eat me."`, `"Ooh, training! Everyone where I live does this before breakfast. I usually do the breakfast."`],
    won: [`"Good fight! No, really, that nearly got me. Let's get something to eat."`, `"And that's that! Everyone in one piece? Me too. I'm always in one piece, it's sort of what I am."`, `"I might have got a bit carried away at the end there. Sorry! Good, though, wasn't it?"`],
    lost: [`"Wow. Okay. Somebody's been training." The slime wobbles, a little flat. "Best of three?"`, `"Flattened! And I start out pretty flat." Rimuru sounds delighted. "Show me that again."`, `"I'm not sulking. This is just the shape I am when I'm thinking about it."`],
    time: [`"We'd be here till dinner. Let's say everyone won, and have dinner."`, `"Tie! Ties are great. Nobody has to make a speech."`],
  },
  trap_trick: {
    ask: [`"A show with no audience? Oh, very well. A rehearsal." Trap Trick is shuffling already.`, `"Pick a card." You pick one. It says YES in her own handwriting. "Well, there you are. It's settled."`, `"Practice! Where everyone gets up and takes a bow at the end. My favourite kind."`],
    won: [`Trap Trick bows to people who aren't there. "And not a scratch on anyone! That's the hard part of the trick."`, `"Was this your card?" It was, wasn't it. She looks unbearably pleased.`, `"Thank you, thank you. Do collect your coats, your hats, and your dignity on the way out."`],
    lost: [`@"You looked behind the curtain." She picks a card off the ground and frowns at it. "Rude. Do it again."`, `"That was not in the running order," says Trap Trick, lying in what's left of a very good entrance.`, `"I meant to do that. Every bit of it. Even the falling down." One card floats down after her. "Especially that."`],
    time: [`"Always leave them wanting more," says Trap Trick, and folds the umbrella.`, `"Interval!" She claps once. "Same places after the interval, everyone. There is no after the interval."`],
  },
  hellsing: {
    ask: [`"Practice." Hellsing breaks the gun open, tips the silver out into his palm, and puts in two rounds that rattle. "Salt. It stings. It won't kill anybody who isn't already dead."`, `"All right. No biting. I say that for my own benefit."`, `"I'd be glad of it," says Hellsing. "Most people I fight don't tell me afterwards what I did wrong."`],
    won: [`@"You drop your shoulder before you mean it." Hellsing pulls you up by the wrist. His hand is like a stone out of a river. "Something with claws would have thanked you for that."`, `"That's enough." He is not out of breath. He has not been in breath to begin with. "Good. You were all much harder to hit at the end."`, `"I cheated," he says, thoughtfully. "I'm three hundred years old. It ought to count as cheating."`],
    lost: [`Hellsing lies where he fell, with his hat over his face. "I'm quite comfortable," says the hat. "Leave me here."`, `@"Well, well." He feels along his jaw, and pushes it back into place with a click. "If you ever have to do that in earnest, do it just like that."`, `"Beaten, and still alive. I hardly know what to do with my evening."`],
    time: [`He takes out a watch and looks at it. "Time. I could go on till morning, but I've noticed that people don't like it when I do."`, `"Call it even," says Hellsing. "I'll buy. You'll have to drink it for me."`],
  },
  gojo: {
    ask: [`"Sparring!" Gojo is already stretching. "I'll use one hand. No? One finger. We'll see how you do with the finger."`, `"Extra credit, is it? I love a keen one. Come on, then."`, `"Sure. Rule one, nobody dies. Rule two, no crying. Rule three, whoever loses buys the cake."`],
    won: [`@"You nearly had me!" You didn't. He ruffles your hair anyway. "Go round, next time. You keep going through."`, `"And that's the lesson. What did we learn? Anyone? We learned that I'm amazing."`, `"Good. Much better at the end than you were at the start. That's the only bit I'm marking."`],
    lost: [`Gojo lies flat on his back, laughing. "Oh, that's brilliant. Do that to somebody I don't like."`, `@He puts a hand to his lip, and looks at the red on it, delighted. "Look at that. Look what you did! Top marks."`, `"Beaten," says Gojo, trying the word out. "Huh. Nobody tell Sukuna."`],
    time: [`"That's the bell! Everybody stop. We'll pick it up tomorrow, same place, unless I forget."`, `"A draw?" He thinks. "I'm putting it down as a win. For all of us. It's called encouragement."`],
  },
  sukuna: {
    ask: [`"You want to be hit," says Sukuna, "and to live. What a very narrow thing to want." He gets up. "Come, then."`, `"Practice." He turns the word over as if there might be something under it. "I shall go slowly. Try to be worth going slowly for."`, `"If it bores me, I'll stop holding back. Let that be your encouragement."`],
    won: [`@"Your left side is a door," says Sukuna, "and you leave it open. I could have walked in at any time. I did, twice."`, `"All your pieces are still attached. You may thank me."`, `"Again tomorrow," he says, already walking off. "You were almost awake by the end."`],
    lost: [`Sukuna looks down at the blood on his hand, and then up, with an expression that makes everyone else take a step back. "Well," he says, softly. "Look at you."`, `@"Good." It is the first time that you have heard him say it without an insult after it. You wait. There isn't one.`, `"Hm. I allowed that." He thinks about it. "...No. I didn't."`],
    time: [`"Time?" says Sukuna. "Who is keeping time? Bring them here."`, `"Nobody has won, so nobody has learned anything. A perfect waste of an afternoon." He seems quite content with it.`],
  },
  brain: {
    ask: [`Brain is on his feet before you finish. "Practice. Yes. Don't hold back, it wastes both our time."`, `"I do this alone every morning." Brain loosens the sword in its sheath. "It's better with somebody who hits back."`, `"A bout nobody dies of." He turns the idea over. "I used to think those were worth nothing. All right."`],
    won: [`@"You blinked." Brain sheathes the sword. "Everyone does. Again, when you're ready."`, `"One cut. It's always one cut, if you've done the rest properly." He's a little out of breath, all the same.`, `Brain looks along the blade, and then puts it away, satisfied with one of the two of them.`],
    lost: [`"Hah." He lowers the blade. "Show me where I was open. No. Don't tell me. Let me find it."`, `"Beaten." Brain says it quite calmly. "There was a time that would have put me on the floor for a week."`, `He's already going through it again, slowly, sword in hand, talking to nobody. "There. No. There."`],
    time: [`"Neither of us, then." Brain sounds as if he's enjoying himself. "Good."`, `"We could have finished that." He looks at the light. "Tomorrow, then."`],
  },
  clementine: {
    ask: [`"Play-fighting?" Clementine pouts. "With the points off? Fine. Fiiine. I'll be so careful."`, `"Ooh, who do I get? Do I get to pick? I never get to pick."`, `"Nobody gets hurt," she says, in your voice, and it's a very good likeness. "Sure. Let's play."`],
    won: [`"See? Everybody's still got all their bits." She counts, to be sure. "Boring. Fun, though."`, `"I stopped! Did you see me stop? That was the hardest thing I've done all year."`, `"Too easy," sings Clementine, spinning a stiletto on one finger. "Next!"`],
    lost: [`@"I slipped," says Clementine, very sweetly. "Come here a bit closer and I'll show you how."`, `Clementine lies there with her chin in her hands. "I'm going to remember that," she says. "Not in a bad way. Well."`, `"Pfft. If it'd been real..." She thinks about it. "If it'd been real I'd be so cross right now."`],
    time: [`"Aww. I was just getting to the good part."`, `"Stop? Now? You're no fun. You're the least fun person I've ever worked for, and one of them was dead."`],
  },
  hamsuke: {
    ask: [`"A bout, my lord? I am ready, de gozaru! I have been ready since breakfast!"`, `"To sharpen one's skill against a comrade! This is the warrior's way, de gozaru!" Her whiskers are trembling with it.`, `"I shall keep my tail to myself, de gozaru. Most of my tail."`],
    won: [`"I have won, de gozaru!" Hamsuke's chest goes out. "I will remember this day!"`, `"A mighty foe, de gozaru! But Hamsuke is mightier! Is there a snack for winning?"`, `"Did my lord see? Did my lord see the bit with the tail, de gozaru?"`],
    lost: [`@"Splendidly struck, my lord, de gozaru!" She rolls over, feet in the air. "I yield!"`, `"Defeated, de gozaru..." Hamsuke looks at her own paws. "I must do more of the running up and down."`, `"I have much still to learn, de gozaru! I shall learn it after a short lie down."`],
    time: [`"A draw, de gozaru! I call that a victory for both sides!"`, `"Is it over? But I had only just got warm, de gozaru!"`],
  },
  zenberu: {
    ask: [`"HA! Finally!" Zenberu slams one fist into the other. "I thought you'd never ask!"`, `"Practice, is it? I call it a good morning! Come on, then!"`, `"Who with? No, don't tell me. All of 'em. I'll take all of 'em."`],
    won: [`"That's the stuff! Get up, get up, we'll have a drink, and then you can try it again!"`, `Zenberu roars at the sky for a bit, and then claps the loser on the back hard enough to need forgiving.`, `"Good hits! Good hits! I felt nearly half of those!"`],
    lost: [`Zenberu laughs flat on his back until he runs out of breath. "Good! GOOD! Again tomorrow!"`, `"Put me on the ground! ME! Somebody get that one a drink. Somebody get me one too."`, `"Now THAT," says Zenberu, checking his teeth with his tongue, "was worth getting up for."`],
    time: [`"No winner? Then nobody buys the drinks. That's no good. Again!"`, `"Time? What's time? Who brought time into it?"`],
  },
  zaryusu: {
    ask: [`"Practice sharpens both blades." Zaryusu nods. "I accept."`, `"Good. My brother and I did this until we could not lift our arms. He says that he won. He did, mostly."`, `He touches the hilt of Frost Pain, and then moves his hand away. "I will be careful with it. Let us begin."`],
    won: [`@"You press too early. I do it too." He offers you a hand. "It was well fought."`, `"That could have gone the other way." Zaryusu means it. "At the third blow, I thought that it had."`, `Zaryusu lowers his blade first, and bows his head after. "Thank you for that."`],
    lost: [`"I saw it, and I was still too slow." Zaryusu inclines his head. "Thank you. I will think about that tonight."`, `"A traveller learns to lose," says Zaryusu, getting up. "It is how he learns the rest."`, `He laughs, short and surprised. "My brother would have enjoyed that. I will not be telling him."`],
    time: [`"Even. Among my people that is the best way for a bout to end."`, `"Enough for today. A blade can be sharpened until there is no blade."`],
  },
  gondo: {
    ask: [`"Fight? Me? I'm a craftsman." Gondo looks at his hammer. "...It'd test the edge, mind."`, `"Go on, then. But if I break it I'm charging you for the hammer."`, `"Practice, is it. My father could engrave a rune in the time it takes you lot to say hello to each other."`],
    won: [`"Well, would you look at that. Don't tell anyone. They'll have me doing it for a living."`, `"Good steel, that. It was the steel." He's turning pink behind the beard.`, `"Ha! That's for everyone who ever called it a dying art!"`],
    lost: [`"Aye, well. I'd have been surprised otherwise. Mind the beard, getting up."`, `"The hammer's fine," says Gondo, checking the hammer first and himself second.`, `"Right. That's the exercise done for this year."`],
    time: [`"Is that enough? I've a rune drying."`, `"Nobody won? Then it was a proper test. You only learn from the ones that don't break."`],
  },
};
// by a trait of theirs (data/personality.js)
export const BY_TRAIT = {
  hotheaded: { ask: [`"Yes! Now? Now. Right now. Why are we still talking?"`, `"I was hoping somebody would say that. I've been wanting to hit something since I got up."`], won: [`"HA! Did you see that? Did everyone see that?"`, `"Who's next? Come on. Somebody's got to be next!"`], lost: [`"That didn't count. The sun was in my eyes. It's inside my eyes. Again!"`, `{npc} kicks a stone, misses it, and comes back. "Again. I want that again."`] },
  cowardly: { ask: [`"Nobody gets hurt? You're sure? You're quite sure? Then I suppose. If we start slowly."`, `"Could I be on the side with more people on it? Whichever that is."`], won: [`{npc} opens one eye. "Did I win? I had them closed."`, `"I won? I was running away! I must have run into it!"`], lost: [`"I'd like it noted," says {npc} from the ground, "that I turned up."`, `"It didn't hurt. I was so sure it was going to hurt." {npc} is almost disappointed.`] },
  lazy: { ask: [`"Practice. Mm. It'll be over faster if I just lie down at the start."`, `"Must I? I only just finished yesterday."`], won: [`"I won so that it would stop."`, `"There. Done. That's me until Thursday."`], lost: [`"I'm comfortable down here. You go on without me."`, `"Oh no. Beaten. I'd better rest," says {npc}, who has been waiting to say it.`] },
  cruel: { ask: [`"Nobody gets hurt," {npc} repeats, as if tasting it. "How novel."`, `"And they get up again afterwards? All of them?" {npc} sighs. "Very well."`], won: [`"I knew exactly where to stop." {npc} smiles. "It was difficult."`, `"The look, just before. That was nearly as good."`], lost: [`"Oh, that's how it's done. I'll remember. I mean to use it on somebody."`, `{npc} wipes the dust off, slowly. "Teach me that one. I have somebody in mind."`] },
  stoic: { ask: [`{npc} nods, and draws.`, `"When?" says {npc}. Then, after a moment: "Now. Good."`], won: [`"Adequate," says {npc}. It isn't clear about whom.`, `{npc} gives one nod. It goes to the loser.`], lost: [`"Noted," says {npc}, and gets up.`, `{npc} looks at the place where it went wrong, and says nothing about it.`] },
  studious: { ask: [`"Good. I've a theory about fighting left-handed, and nobody will let me test it."`, `"May I take notes? During. I'm quite quick."`], won: [`"So the theory holds. I'll write that down before I forget how."`, `"It was the third step. It's always the third step. There's a diagram."`], lost: [`"Fascinating. I was wrong about nearly everything. Again, slower?"`, `"Don't tell me what I did wrong. I'd like to make a list first and see how many I get."`] },
  protective: { ask: [`"If it's you I'm facing, I'll pull every blow. Don't ask me not to."`, `"As long as I can see for myself that everyone gets up again."`], won: [`@"Are you all right? Show me. Show me your hands. All right."`, `"Is everyone up? Everyone? Then I'm glad I won. Not before."`], lost: [`@"Good. If you can beat me, I'll sleep better when you're out there."`, `"Then I'm not strong enough yet, to be the one who stands in front of you. I will be."`] },
};
// by what they are to you: made (by you), tenant, joined, spouse, thrall, party (anyone else of yours), silent
export const BY_BOND = {
  made: {
    ask: [`"Practice? With you?" {npc} lights up, and then tries to look like a professional. "Yes, {lord}. Whenever you like."`, `"You made these hands. I'd like you to see what they can do now, {lord}."`, `"I'm to fight, and nobody's hurt after? {lord}, this is the best day of my life. I haven't had many yet."`, `"Of course, {lord}. You wrote me down as someone who could fight. I'd like to find out if you were right."`],
    won: [`"I won." {npc} looks at both hands. "{lord}, I won. You made something that wins."`, `"Was that all right, {lord}? I didn't go too far? I did hold back at the end."`, `"That's one more thing I know I can do." {npc} is trying not to grin at you, and it isn't working. "How many more did you put in there?"`, `@"I beat my own maker," says {npc}, appalled. "Is that allowed, {lord}? It felt very good. Is that allowed too?"`],
    lost: [`"That's how it's done, then." {npc} gets up and brushes off the dust. "Thank you, {lord}. Again?"`, `"I lost, but I lost to someone worth losing to. You did make me to know the difference."`, `"It isn't the making that's at fault, {lord}. It's me. I'll work at it."`, `@"I'd have been worried if I'd won, {lord}. Whoever makes a thing ought to be able to put it on its back."`],
    time: [`"Neither side, {lord}? Then I must be exactly as good as I ought to be."`, `"I could have gone on, {lord}. I don't think I've found the end of what you gave me yet."`],
  },
  tenant: {
    ask: [`"Me, {lord}? I've swung a hoe at a goblin once. Missed. But if nobody's hurt after, I'm game."`, `"Practice! The others will come and watch, you know. They'll bring food. All right, {lord}."`, `"If there's ever another raid I'd like to be some use in it. Show me, {lord}."`, `"Let me put this down first, {lord}. It's your bucket, I'd hate to spill it."`],
    won: [`@"I... {lord}? I didn't mean to! Are you all right? Did anyone see? I hope somebody saw."`, `"I won? I won! Wait till they hear about that in the cottages!"`, `"Well! It's not so different from threshing, is it, {lord}? You just mean it more."`],
    lost: [`"That's about what I thought would happen." {npc} is grinning all the same. "Wait till I tell them I stood up to you, {lord}."`, `"Oof. Right. I'll stick to the work, {lord}, and leave that to them that's good at it."`, `"I lasted longer than I thought. Don't tell me if I didn't, {lord}."`],
    time: [`"Can we stop there, {lord}? My arms have."`, `"That'll do me, {lord}. The land doesn't work itself, whatever the steward tells you."`],
  },
  joined: {
    ask: [`"A practice bout? Why not. I'd hate to rust."`, `"With you, {name}? All right. Keep it friendly, and I will."`, `"I was going to ask you the same thing. I'd run out of trees to hit."`],
    won: [`"I'll take that one. Somebody else can take the next, I expect."`, `"Still got it," says {npc}, mostly to {npc}.`, `@"Don't feel bad, {name}. You learn more from that end of it."`],
    lost: [`"Fair and square. I'll want another go at that."`, `"Well, I didn't see that coming. That's rather the point, I suppose."`, `@"I picked the right one to follow, then. That was a good fight, {name}."`],
    time: [`"We'd have been there till dark. Call it even."`, `"Good enough. I'm warm, nobody's bleeding, let's eat."`],
  },
  spouse: {
    ask: [`"You want to fight me." {npc} raises an eyebrow. "You could just have forgotten another birthday."`, `"In front of everyone? Oh, all right. But I'm not doing the washing up after."`],
    won: [`@"I'll be bringing this up at supper," says {npc}, helping you to your feet. "For years."`, `"There! And you all thought I only came for the house."`],
    lost: [`@"You could have let me win." {npc} is laughing. "No. Don't ever do that."`, `"Well, I've a bruise on my pride, and you can kiss that better."`],
    time: [`"A draw. That's marriage for you."`, `"Stop, stop. I've a stitch. I married you to have an easy life."`],
  },
  thrall: { ask: [`"Practice," says {npc}, slowly. "And I'm allowed to hit back?"`, `{npc} looks from you to the others. "Is this a trick? It doesn't matter. Yes."`], won: [`{npc} looks round, waiting for the punishment. It doesn't come.`, `"I won," says {npc}, very quietly, as if somebody might take it away.`], lost: [`"I know how this goes," says {npc}, and holds out both wrists out of habit.`, `{npc} gets up, looks for the wound, and can't find it.`], time: [`"Do I go back to work now?"`] },
  party: {
    ask: [`"A practice bout? Good. Better against a friend than against whatever's next."`, `"All right. Nobody hurt, nobody sulking. Who's on whose side?"`, `"I could do with it. My arm's been stiff since the last one."`],
    won: [`"That one's mine. Don't look like that, it was close at the start."`, `"See, that's what I've been trying to show you all. Feet first, then the clever part."`, `@"You nearly had me. If you'd gone left you'd have had me."`],
    lost: [`"All right, that worked. Remember how that was done. We'll want it."`, `"Ow. No, not really ow. Just out of habit."`, `@"You had me there. I'm glad we're on the same side the rest of the week."`],
    time: [`"Let's leave it there, before one of us does something clever."`, `"Even. I'll take even."`],
  },
  silent: { ask: [`{npc} turns to face you, and waits.`, `{npc} makes a low sound, and moves out to where there is room.`], won: [`{npc} stands over the last of them, and then steps back and waits again.`, `{npc} looks round for the next one. There isn't one.`], lost: [`{npc} gets up in its own time, and waits.`, `{npc} shakes off the dust, and comes back to where you are.`], time: [`{npc} stops when it's told to stop.`] },
};
