// Rimuru's own classes (data/guests.js), and his friend the dragon's. What he always had (his eating, his voice in the
// head, his healing over) comes with his whole level (EVOLVES), so all three of every slot here are new. A line that
// begins with 'pet' is the dragon's own.
export default `
# gb_tempest_slime school:arcane
Bounce|s x.7 +8 r3 blunt push1 mp6|Boing, he says, so that you know what it was
Water Blade|s x.7 +8 r6 slash mp7|Quite a lot of water, through quite a small hole
Good and Squashy|P hp%8 def+2|You can sit on him. Ask first
Gone Very Flat|b eva_up:2:20 cleanse quick mp6|You are standing in him
Bit of Paralysing Breath|s x.55 +8 cone3 poison stun.2:1 slow.5:2|It smells of peppermint and doom
No Bones to Break|P def+3 fort+4|You could look for one. People have
Healing Potion, Home-Made|h x.75 +14 r4 matk cleanse|He keeps them in the same place that he keeps everything
Sticky Floor|d r6 a1 root.4:1 slow.8:2|He has only just been over it
Eats Well|P hp%6 regen%1|Three breakfasts. He does not strictly need the one
Steps on the Air|b blink5 @eva_up:2:15 quick mp8|There is a trick to it. The trick is not looking
Full Wobble|m x1.4 mp stun.2:1 need:none|It is the wobble that does it. It goes right through you
Sword Lessons|P atk%8 acc+5|From an ogre, with a stick, before breakfast
Venom, Politely|s x.8 +16 r6 poison poison.8:3|He did say excuse me
Pulls Himself Together|b regen:3:.08 shield:2|There was a bit of him over by the door
Jura Weather|P mpregen%2 mdef+4|It rains a good deal where he comes from. He likes it
Black Lightning, a Small One|s x1.1 +26 r7 lightning stun.15:1|He is holding most of it back. It is in his cheeks
Town Hall Manner|p a3 atk_up:3 def_up:3 mp14|He has a way of asking that gets the drains dug
Thicker Than He Looks|P taken%5 hp%6|You hit him with a tree. He thanked you for the tree
Shadow on the Wall|m x1.8 mp behind crit15|There was a slime there. There was a slime, there
Big Wave|s x1.15 +34 cone5 push2 blunt|The bath got a little out of hand
Good at His Job|P matk%9 atk%9|He does not know what the job is. He does it at once, though
Black Flame on the Blade|m x1.7 mp fire burn.7:3|It does not come off in the wash
Bows, Slightly|b haste:3 empower:3:.3 atk_up:3:.25|When he does that you should go home
Bath Time|p a3 regen:3:.08 cleanse mp18|He built one for the whole town. This one is a loan
# ga_demon_slime school:arcane
Grown Out of It|P hp%14 def+3|He had a wound there. He has a better one of him there now
Harder on Purpose|b def_up:3:.4 shield:2|Knock on him. Go on. Mind your hand
Fist From a Long Way Back|m x1.9 mp need:none push2 stun.25:1|He wound it up like a clock
Demon in a Good Coat|P mdef+6 atk%7 matk%7|There are horns, if you look. He says they are a hat
Aura, Loosely Fitted|d self a2 fear.6:2 atk_down.5:2|He let a very little of it out, and the milk went off
It All Grows Back|P regen%2 healed%12|An arm. An arm. You are going to run out before he does
Swallows the Spear|s x1.6 +34 r4 steal.3 slow.4:2|It was a nice spear, too. Was
Skin Like a Vault|P taken%6 fort+6|There is something in there. You are not on the list
Boiling Over|s x1.4 +36 self a2 fire burn.6:3|He is ever so angry. He has gone nearly red
Out of Spite|P hardy%25 laststand%14|He was going to go down. Then he heard what you said
Twice the Size on Tuesdays|b atk_up:3:.35 def_up:3:.35 hp.08|It is a Wednesday. He is making an exception
Breaks and Comes Back|b regen:4:.12 cleanall|He was all over the floor. Now he is all over you
# gw_master_slime school:arcane
Cathedral-Sized Hole|P hp%28 regen%4|You can see the hills through it. Now you cannot
Nobody Has Finished Him Yet|P undying taken%8 hardy%20|They have tried very hard. There was a rota
The Body He Always Meant|P atk%16 matk%16 def+7|He drew it on the back of a menu. It took him four goes
All Sixty Tons of Him|s x2.2 +120 r6 a3 blunt stun.4:1|He is as light as he likes. He does not like, just now
Never Mind the Hole|b regen:5:.15 def_up:4:.5 cleanall uses2|It does draw the eye, though
One Blow, Meant|m x3.7 mp need:none ign.35 push3|He took off his mask, and he put it in his pocket, and he did up the button
# ga_mimic_slime school:arcane
Wolf Shape|b haste:3 atk_up:3 mp10|Four legs, and a tail that he cannot do anything about
Borrowed Jaws|m x1.6 mp need:none bleed.7:3|They were a wolf's. The wolf was very upset about it, for a moment
Keeps Them All|P matk%7 atk%7 hp%5|There is a room in him somewhere, with a lot of coats
Bat Wings|b blink6 @eva_up:2:20 quick|He looked them up under B
Snake's Good Idea|s x1.4 +26 r5 poison poison.8:3:9 slow.4:2|It is the hiss that makes it work
Sees It, Is It|P exploit%12 crit+5|It takes him about a second. He gets the ears wrong
Armoured Lizard, All Over|b def_up:3:.45 mdef_up:3:.3|It itches at the elbows
Spider, a Large One|s x1.4 +32 r6 a1 root.6:2 slow.7:2|Please do not scream. He cannot stand them either
Best Bits of Everybody|P crit+6 move+1 eva+4|Those are not his ears. Those are certainly not his ears
Serpent and Wolf and Bear|m x1 mp need:none *3 crit10|In that order. He did the bear twice, because he likes the bear
Tempest Wolf Lent to a Friend|u sum:dire_wolf:2:6:tempest_wolf|He whistled. He was a bit surprised himself
Bear, a Cross One|m x2.6 mp need:none push2 def_down.5:2|It had only just gone to sleep
# gw_thousand_shapes school:arcane
Whichever One You Hate|P exploit%20 crit+9 atk%12|He looked at you for a bit, and then he had too many legs
Museum on Two Feet|P matk%16 atk%16 hp%10|Do not touch the exhibits. They are touching you
Teeth of One, Wings of Another|P move+2 eva+10 critdmg+30|The manners are his own
Something With Nine Heads|m x.78 mp need:none *6 bleed.4:3|They did not agree about where to bite you. So
A Shape Nobody Has Named|s x2.2 +115 self a3 fear.6:2 atk_down.6:3|The professor sat down on the ground, and asked for her pencil
The Big One From the Lake|m x3.6 mp need:none a1 push2 stun.35:1|He had been saving it. It does not fit indoors
# ga_split_slime school:arcane
One More of Him|u sum:mirror_self:1:6|They shook hands. It went on for some time
Shared Bruise|P taken%5 hp%8|You hit that one, and they all said ow
Two Heads on It|s x.8 +16 *2 r6|He says the one thing, and he says the other
Both of Them Meant It|P echo%14 summon%10|I am sorry, he said, and I am sorry, he said
Behind You, Also Him|m x1.8 mp behind crit10|He was in front of you. He is still in front of you
Left Hand, Other Left Hand|P summon%18 matk%6|There is a sort of timetable
Rain of Little Slimes|s x.32 +12 *6 r7 a1 slow.4:2|Plop
Three of Them, Now|u sum:mirror_self:2:6|The meeting has had to move to a bigger room
Swaps With Himself|b blink6 @shield:2 @eva_up:2:15|You had the wrong one. You had such a good hold of him, as well
Vote on It|P inspire%7 summon%12|Four for, none against, one asleep
Heavy Cuddle|s x2.3 +48 r5 blunt root.6:1|It is only affection. There are eleven of him
Everybody Hold the Line|p a3 def_up:3:.35 shield:3|That is him, and that is him, and that one is just a jelly
# gw_slime_swarm school:arcane
More of Him Than of You|P summon%45 hp%10|He has stopped counting. They have started
One Mind, Forty Mouths|P echo%26 matk%14|They all said good morning. It was like being hit with a gate
Never the Real One|P taken%10 eva+9 cover%8|He is at home, in point of fact, having his tea
A Whole Street of Him|u sum:mirror_self:4:7|The one at the back has brought sandwiches
Tide of Small Blue Things|s x1.8 +105 everyone slow.8:2 uses2|It came up the road, and round the corner, and it was humming
All of Him, on You|s x.42 +24 *10 r6 blunt stun.35:1|They took turns. They were very fair about it
# gb_predator school:arcane
Taste|s x.7 +10 r3 steal.3 mp7|Only a bite. Needs salt
Mouth Where There Was Not One|s x.75 +12 r4 slash def_down.4:2|It opened in the middle of his hand
Pot Always On|P killheal%14 hp%4|It is mostly wolf, today
Sticky Thread|d r6 root.6:1 slow.7:2|He got it off a spider. It wanted it back
Chews It Over|b empower:3:.25 regen:2|Hm. Pepper
The Spoon as Well|P resist:poison:50 fort+5 hp%5|He was thinking about something else
Steel Thread|s x.9 +16 r7 slash bleed.5:2|You can only see it when it is wet. It is wet
Bolts It|s x1 +20 r4 low.35:1.4 steal.2|You are supposed to count to thirty
Knows It by the Bite|P exploit%10 matk%5|Ah, he says. Northern. Raised indoors
Fire He Ate Earlier|s x.95 +20 cone4 fire burn.5:3|It was quite a good fire. He gave some of it back
Seconds|P fresh%14 mpregen%1|He had not finished with that
Hooked|s x.8 +18 r6 pull2 slow.5:2|Do come in. Sit. No, on the plate
Learnt It Off the Last One|P matk%8 atk%6|It was a wolf, and before that it was a bat, and before that it was a mushroom
Acid, and Sorry|s x.95 +26 r5 a1 poison def_down.6:3|It gets shirts really clean. It gets them entirely clean
What You Threw|s x1.1 +26 r7 mpsteal.6|It was yours. He was just looking after it
Bigger Mouth|s x1.2 +32 cone4 steal.25|It goes round the back
Nibble at the Edges|s x.36 +10 *4 r4 steal.3|There. And there. He has done the corners
Still Peckish|P reap%3 drain%5|He says that, and he looks at the furniture
Holds It in His Cheeks|b shield:3 empower:3:.35|He cannot answer you just at the moment
Dinner for the Whole Room|s x1.4 +38 r6 a1 steal.3 pull1|The chairs went first, and then the good rug
Table Manners|P crit+5 matk%7 killheal%10|He does say thank you to it. He says it every time
Thread, Tooth and Claw|s x.6 +22 *3 r5 slash bleed.4:3|He did them in the order that they came to hand
Half of It Later|h x1 +24 r4 matk @regen:3|He wrapped it in paper, with your name on it
Everything but the Boots|s x1.6 +44 r5 low.35:1.4 steal.25|He is not an animal. He put the boots by the door
# ga_gluttony school:arcane
Open Wide|s x1.6 +26 r4 steal.35|That is the oven. That is what it is like in there
Whole, in One|s x1.3 +24 r4 exec.12 steal.25|He did not even take the hat off you
Room for Pudding|P hp%10 killheal%20|There is a second stomach. There is a list for the third
Buffet|s x1.05 +26 self a2 steal.3|He started at the one end
Eats the Spell, Too|s x1.4 +30 r6 mpsteal.8 dispel|A bit chewy in the middle
Recipe Book|P matk%8 exploit%12|He turned the corner down on yours
Black Mist With Teeth|d r6 a2 fester.8:3 def_down.6:3 slow.5:2|It is hungry, and it has no idea about personal space
Digesting|b regen:4:.09 empower:3:.35|Do not make him laugh for an hour
Eats Your Armour First|s x1.7 +36 r4 def_down:3:.45|It is like getting the shell off a prawn
Turns the Milk, and You|s x1.8 +40 r5 a1 poison fester.8:3 poison.6:3:9|It was fine this morning. He looked at it
Never Full|P reap%5 drain%6|The more there is, the more there is room
No, He Will Not Chew|s x2.6 +50 r4 low.4:1.5 steal.3|He has been asked about it before
# gw_beelzebuth school:arcane
Lord of the Table|P matk%20 drain%12 hp%10|You are on the left of the fish knife
There Is Nothing Left|P reap%8 killheal%30|He had the plates. He had the tablecloth, and he thought about it, and he had the table
Knows All the Recipes|P exploit%25 ign%16|Yours is on page nine. It says: serve at once
The Whole Banquet|s x2 +120 r7 a3 steal.35 pull1|The room got very quiet, and very empty, and then there was not a room
Eats What You Are|s x3.6 +140 r5 exec.15 steal.4 mpsteal.5|There was something else after that, but he had eaten it
Swarm With One Mouth|s x1.5 +90 everyone fester.7:3 def_down.6:3 steal.15 uses2|It hummed. It was not a tune
# ga_soul_taker school:arcane
Nearly There|s x1.4 +20 r6 low.4:1.5|He held your hand for that one
Hardly Felt It|s x1.2 +20 r5 exec.12|It did not hurt. You would have said so, if you could
Counts Them In|P reap%5|He has not missed one. He remembers all the names
Cold Breath on the Neck|d r7 fear.6:2 mdef_down.6:3|You looked round. It was only him
Little Lights|P mpregen%2 killheal%14 mdef+4|He has got them in a jar, for now. They are not unhappy
Tired, Aren't You|d r7 a1 slow.7:2 atk_down.7:3 sleep.2:1|You have been going such a long time
Reaped Row|s x1.3 +30 r7 l7 negative|He went along it once, and he did not go back
Listen to That|s x1.7 +36 r7 silence.7:2|That is better, he says. That is quiet
Heavier by One|P finisher%20 matk%6|It is not a weight, exactly. It sits up straight
Soul by the Collar|s x1.8 +38 r6 mpsteal.6 slow.5:2|It came out a little way, and it looked as surprised as you did
Not You. Not Yet|a r5 shield:3 regen:3:.08|He had a look at your page. There is plenty left on it
End of the Line|s x2.4 +50 r7 low.35:1.7|Everybody off, please. Mind the gap
# gw_harvest_king school:arcane
A Little More Awake|P reap%10 matk%12|He opened the other eye
Ten Thousand of Them|P finisher%30 hp%14 mpregen%3|They do not mind him. They sing, on and off
Gentle as Anything|P matk%18 crit+8 finisher%14|That is what is so awful about it
Harvest|s x1.6 +110 everyone low.4:1.6 negative uses2|He only walked across the field. It was a big field, and it was full of you
The Kindest One|s x3.4 +130 r8 exec.25 ign.3|You had been so frightened, and it turned out to be this
Bring Them All Home|p everyone empower:4:.4 regen:4:.09 uses1|He called out the names. He had told them that he would
# ga_thread_weaver school:arcane dtype:slash
Tied in a Bow|d r7 root.75:2 atk_down.4:2|It is a nice bow. He did the ends with scissors
Cheese Wire|s x1.4 +20 r7 bleed.6:3|You put your hand out, and there was rather less of it
Good Line in Scarves|P def+4 mdef+4 thrift%8|He knitted you one. You will wear it
Web Across the Path|d r7 a2 slow.9:2 root.45:1|You did that little dance that people do
Pulls It Tight|s x1.5 +28 r7 perill.18|It was all round you already. You had not noticed, as he had asked you about your mother
Knots|P exploit%14 ail%10|A reef, a bowline, and one that there is no way out of
Hung Up to Dry|s x1.5 +34 r7 stun.35:1 pull1|There is a peg on each of your ears
Sewn Back On|h x1.1 +26 r5 matk regen:2 cleanse|Very small stitches. You would never know which leg
Feels It in the Thread|P acc+8 crit+6 eva+4|Somebody just came in by the kitchen
Forty Threads|s x1.2 +34 r8 a2 bleed.5:3|You could play it like a harp, if you wanted to upset everybody
Puppet, Without the Puppet|d r7 charm.45:1 slow.6:2|He had only wanted to see whether it would work
Snip|s x2.6 +48 r7 crit15 ign.25|He put his finger and thumb together
# gw_world_weaver school:arcane dtype:slash
Since the Bridge|P exploit%26 ail%18|You had thought that it was mist
Holds Everything Up|P cover%14 def+8 mdef+8|If he let go, he is not sure what would happen to the moon
Eight Hundred Threads|P echo%22 crit+9 matk%8|One is tied to you. He is not telling you which
The Web, All of It|d everyone root.6:2 slow:3 def_down.6:3 uses2|He gave it a small tug, and the whole valley came with it
Cut Along the Dotted Line|s x3.4 +130 r9 ign.35 crit15|You had not known that there was a dotted line
Sky on a String|s x2.1 +115 r8 a3 pull1 bleed.6:3|It will go back up. He tied it to a tree
# gb_great_sage school:arcane
The Answer Is Left|s x.75 +8 r7 sure mp7|She did say left. You went left
Excuse Me, She Says|b acc_up:3 crit10 empower:2:.2 quick cd4|He is listening to somebody, and it is not you
Thinks Very Fast|P int+2 acc+4|It has been an hour, in there. She made him do sums
Finds the Weak Spot|d r8 def_down.8:3 mdef_down.8:3|Third button down. She has marked it with a cross
Water, in a Line|s x.8 +12 r7 l7 slash|You can cut stone with it. You can also water the beans
Always, Annoyingly, Right|P crit+6 critdmg+10|He argued with her once. He was wrong in alphabetical order
Barrier, Several Kinds|b shield:2 ward_fire:3 ward_cold:3|There is one for heat, and there is one for cold, and there is one for his aunt
Black Lightning, Measured|s x.95 +22 r7 lightning stun.15:1|Exactly enough. She had weighed it
Notes in the Margin|P mpregen%2 thrift%8|She does the paperwork. He signs where she tells him
Copies It Out Neater|s x1 +22 r7 mpsteal.4|There was a spelling mistake in your fireball
Already Moved|b blink5 @eva_up:2:20 quick|She moved him. He was in the middle of a sentence
Her Opinion, Again|P echo%12 mdef+4|It is hers. So was the first one
Everything on File|P matk%8 exploit%8|You are under M, for miscellaneous
Heat, Then Cold|s x.6 +18 *2 r7 a1 fire burn.4:2 slow.4:2|It is what does it for glass. It turns out that it does it for you
Sums It Up|s x1.2 +28 r8 perill.12|Total: you, less a leg
Eight Beats of the Heart|b haste:2 empower:3:.3|She has slowed it all down for him. You look very silly from here
Did Mention It|P opener%14 matk%6|She does not say it. She has a way of not saying it
Shield, There|a r6 shield:3 mdef_up:3|There, she said, and there was where the arrow went
Nobody Said Chess|P fresh%14 crit+5 int+1|You are in check. You had thought it was draughts
Shows Her Working|s x1.7 +42 r8 ign.25|He did ask. It went on for four pages, and then it went on for you
Plan B|p a3 haste:2 eva_up:2:15 mp18|There is a plan C. It has a small balloon in it
She Had It Ready|b empower:4:.35 acc_up:4 shield:2|It was in a drawer. It was labelled
Weighed, Measured, Dropped|s x1.4 +40 r8 a1 blunt stun.25:1|Fourteen feet up. She said that twelve would only annoy you
Knows Who Is Next|P first+1 finisher%14 crit+4|She has put you in order. You are not going to like the order
# ga_skill_fuser school:arcane
Fire and Water, Stirred|s x1.4 +24 r7 a1 fire wet1:2 blind.4:1|It is mostly steam. It is mostly very angry steam
Wind and a Handful of Gravel|s x.42 +10 *4 r7 blunt|He was quite pleased with that. She said it was obvious
Stir Clockwise|P echo%14 thrift%10|The other way makes a sort of jam
Black Flame Lightning|s x1.9 +34 r7 lightning burn.7:3 stun.2:1|Two bad ideas, holding hands
Speed and a Brick|m x1.9 mp c5 stun.35:1 need:none|You do not have to be clever about all of them
Goes With Anything|P matk%9 fresh%12|It is the garlic of magic
Shield That Bites|b shield:3 def_up:3 @guard:3 atk_up:3|He put one in the other one. It took a hammer
Cold Fire|s x2 +40 r8 cold frozen.3:1 burn.7:3|It should not do that. He has asked it, and it knows
Everything in the Cupboard|s x1.7 +42 r7 a2 luck.7:1.5|There was half a bottle of something at the back
One Plus One Is Seven|P crit+8 critdmg+25|She checked it twice, and then she went for a little lie-down
Two of Yours, Mixed|s x2.5 +50 r8 mpsteal.5 dispel|You will not like it. You will recognise it, though
Batch of Six|s x.52 +18 *6 r8|They came out a bit different each time. The fourth one had a face
# gw_raphael school:arcane
Done Before He Asked|P first+1 fresh%26 matk%12|He opened his mouth, and it was on the table, still warm
Never Once Wrong|P acc+20 crit+13 ign%16|It is lonely, she says. It does have a view
Quietly Improved|P matk%22 thrift%18|She was up all night. She is always up all night
The Right Answer|s x4 +150 r10 sure ign.4|There was only ever the one
Every Spell She Ever Filed|s x.5 +34 *8 r9 fire burn.3:3 stun.15:1|In order. By size. With a small cough between them
Takes Over for a Minute|b haste:4 empower:4:.45 atk_up:4:.4 eva_up:4:20 cleanall uses2|He shut his eyes. When they opened, the person in there had better posture
# ga_covenant_keeper school:arcane
A Promise, With Walls|p a2 shield:3|He said that nothing would happen to you. He meant it as an instruction
You, in the Other One|d r7 root.75:2 silence.35:2|It has a window. He is not a monster. Well
His Word on It|P cover%9 mdef+4|He has not broken one yet. He broke a hill, once, keeping one
Holy Ground, Borrowed|g r6 a1 ground:holy:3|He gave it back afterwards, and it had been hoovered
Lid On|s x1.4 +30 r7 stun.3:1 blunt|Mind your fingers
Stand Close|P cover%8 inspire%6|There is room. Breathe in
One Wall Each|p a4 mdef_up:3:.35 def_up:3:.35|His own is a bit thin at the back. He did yours first
Box Within a Box|d r7 a1 root.7:2 slow.8:2 mdef_down.5:3|You got out of the first one. You were so happy
Signed and Sealed|P tenacity%25 hp%8 def+4|In triplicate. The third one is for the dragon
Unbreakable, Within Reason|a r6 fortress:2 cleanse|The dragon has sat on it. That is the test
Shrinks the Box|s x2.4 +48 r7 root.5:1 perill.2|It was a big box. It was quite a nice box, to begin with
Everybody Inside|p a4 shield:3 regen:3:.07 mindward:3|And wipe your feet
# gw_uriel school:arcane
Not on Any Map|P cover%20 mdef+12 hp%10|He knows where it is. It is behind him
Law of the House|P taken%9 inspire%12 tenacity%25|No running, no shouting, and nobody dies
Keeps Every One|P def+10 mdef+10 matk%12 thrift%14|He writes them on his hand, and then he remembers that it is a sleeve
Prison Without a Door|d r9 a2 stun.6:1 root:2 silence.6:2|There was a door, on the plans. He crossed it out
Nobody Gets Hurt Today|p everyone fortress:2 shield:4 uses1|He looked round at all of you, and he said it as though it were the weather
The Room Folds Up|s x3.2 +130 r8 root:1 def_down.7:3 ign.3|It was a cube. It was a square. It was a line
# ga_lens_mage school:arcane dtype:fire
Drop of Water, Sunny Day|s x1.4 +20 r9 pierce ign.15 fx:beam:fire|It is all in the angle. Hold your head still
Forty Little Lenses|s x.34 +8 *5 r8 pierce fx:beam:fire|They hang there and twinkle. You were just saying how pretty it was
Fair Grasp of Angles|P matk%7 acc+6 crit+3|He had to ask her what a cosine was
Do Not Look at It|d r8 a1 blind.8:2 mark.5:2|Well, now you have
Tilt It a Bit|P far%5 crit+5|Ow, said a tree
Noon in One Spot|s x1.9 +36 r9 burn.8:3 fx:beam:fire|It is a very nice day everywhere else
Row of Mirrors|s x1.2 +28 r8 bounce3 fx:beam:fire|There, there, there, and you
Rainbow, Briefly|p a3 mdef_up:3:.35 eva_up:3:12|It is only the leftovers
Fog Lens|s x1.4 +34 r9 a2 blind.4:2 burn.5:2|It went a bit soft at the edges. You did, too
Focus|P crit+8 critdmg+25|He puts his tongue out when he does it
Straight Through You|s x2 +42 l10 pierce ign.3 fx:beam:fire|And the barn. And, he is very sorry to say, the duck
Burning Glass|s x2.6 +50 r10 low.4:1.4 fx:beam:fire|Boys do it to ants. He does feel bad about it
# gw_megiddo school:arcane dtype:fire
A Thousand Drops|P matk%18 area%16 crit+6|If you look up, you can see them. It is better if you do not look up
Nobody Hears Light|P opener%28 crit+10|It does not make a noise. That was the worst of it, they said, the ones who said anything
Clouds, Moved|P far%8 ign%18 matk%10|He asked the dragon to move the clouds. The dragon was thrilled
Noon for Everybody|s x.55 +34 *4 everyone pierce burn.35:3 uses2 fx:beam:fire|It was over in the time that it takes to say so
One Drop, Very High Up|s x3.9 +150 r10 pierce ign.4 crit15 fx:beam:fire|He put a finger up, and he squinted, and he said, sorry
Light Through Every Leaf|s x2 +115 r10 a3 pierce blind.4:2 fx:beam:fire|There was not any shade. He had thought about the shade
# cb_tempest_dragon school:arcane
Laughs Very Loudly|pet d self a2 fear.6:2 atk_down.5:2|It was not even a good joke
Company|P hp%6 matk%5|Three hundred years on its own. It has a great deal to tell him
Shares a Room|P mpregen%2 mdef+4|It takes up more than half
Tail in the Way|pet m x1.3 a1 self push1 blunt|It did say mind the tail. It says it afterwards
Read This One Next|P thrift%10 int+2|There are ninety volumes. It wants to talk about all of them
Storm Going Spare|s x.8 +18 r7 lightning bounce2|It leaks a bit. He has got used to the hair
Heavy Sleeper|pet P hp%12 regen%2|You can stack things on it
Static in the Curtains|pet s x.8 +14 r6 lightning bounce2|It only wanted to look out of the window
Met in a Cave|P inspire%6 cover%5|Neither of them could see the other. It went very well
Shows Off a Bit|pet P crit+6 critdmg+20|Did you see that? It is going to do it again
Puffs|pet s x.9 +18 cone3 sonic push2|That was only it breathing out
Borrowed Thunder|s x1 +26 r7 lightning stun.2:1|He asked first. It cried a little
Sideways for Doors|pet P hp%10 def+4 mdef+4|It has got stuck in four of them. It has kept one
Wants a Turn|pet P atk%10 matk%10|Let it. It has been so good
Proud Uncle|P healed%14 hp%6 tenacity%12|It tells everybody about him. It tells the postman
Stands Up Too Fast|pet m x1.5 a1 self stun.25:1 blunt|There was a roof. It is very sorry about the roof
Whisper, It Thinks|pet d a1 r5 silence.5:2 blind.4:1|It was telling you a secret. They heard it in the harbour
Two of a Kind|P matk%8 atk%8|One of them is round
Best Friend in the World|pet P atk%12 matk%12 regen%2|He said so. It has had it framed
Comes When He Calls|p a3 atk_up:3:.25 mindward:3 mp16|You feel a good deal braver, with that behind you
Weather in a Teacup|s x1.4 +38 r7 a1 lightning stun.2:1|It is what they call it when the two of them fall out over biscuits
Rides on Its Head|P eva+6 far%3 range+1|You can see all the way to the sea. He has got hold of an ear
Good Boy, He Says|pet P drain%6 hp%10 crit+5|It is a natural disaster. It would like you to know that. Its tail is going
Landing, It Calls That|pet m x1.8 c4 stun.25:1 blunt|There used to be a shed
# ca_thunder_dragon school:arcane
Black Lightning, by the Yard|pet s x1.1 +22 r7 l7 lightning stun.2:1|It is black because it has not been washed, it says. It thinks that this is very funny
Does the Thunder Itself|pet d self a3 stun.25:1 slow.6:2|Boom, it says. It is much better at it than the sky is
Stands in the Rain|P dtype:lightning:12 mdef+4|You get used to it. Your socks do not
Scales Full of It|pet P dtype:lightning:18 crit+4|Do not pat it with a fork
Three From One Cloud|pet s x.6 +14 *3 r7 lightning|It was aiming at the first one the whole time
Hair on End|P eva+5 mpregen%2 first+1|You can always tell when they are coming
Chain of It|pet s x1.3 +28 r7 lightning bounce3|It went round all of you, like gossip
Rolling Drums|P inspire%8 momentum%3|You start to walk in time to it. You cannot help it
Clouds Come When It Whistles|pet P matk%14 area%12|It cannot actually whistle. They come out of pity
Sky at Arm's Length|pet s x1.4 +34 r7 a2 lightning stun.25:1|It reached up, and it pulled, and there was a sort of tearing noise
Both at Once, for Luck|s x1.6 +40 r8 a1 lightning @empower:2|One, two, three, and it went on three, and he went after three
Splits an Oak|pet s x2.2 +40 r8 lightning ign.3 stun.3:1|It is always an oak. It has something against them
# cw_storm_dragon school:arcane
Somebody Laughing in It|pet P dtype:lightning:30 matk%14 crit+8|You can hear it over the thunder. You can hear it over everything
The Weather Is Its Mood|pet P area%25 matk%12 regen%2|It is having a lovely time
Friends in High Places|P matk%14 inspire%10 mpregen%3|About nine thousand feet
The Whole Sky|pet s x1.3 +70 everyone lightning stun.3:1 uses2|It had been asking all day if it could
Black Bolt, Both Hands|pet s x3 +120 r9 lightning ign.35 stun.45:1|Its eyes were shut. It had its tongue out
Storm With a Name|s x1.5 +95 everyone lightning slow.5:2 uses1|He called it by the name that he gave it. It came down like a church
# ca_black_flame school:arcane
Does Not Go Out|pet s x.9 +16 r7 fire burn:99:7|Water. Sand. A wet blanket. You have tried rolling
Told About the Curtains|P resist:fire:35 dtype:fire:10|They have got iron ones now
Leans In|pet s x1.2 +22 cone3 fire burn.7:3|It was only going to ask you what time it was
Hot Hands|P dtype:fire:14 crit+3|He can do toast
One Foe, One Fire|pet P dot%30 dtype:fire:12|It is very loyal, in its way
Ash in the Tea|pet d r6 a1 burn.7:3 blind.6:2 fester.4:2|You did not want that cup, anyhow
Black, With a Blue Edge|pet s x1.7 +32 r7 fire def_down.6:3 burn.5:3|That is the very hot bit. It is pointing to it with a claw
Fans It|P dot%25 matk%7|He is only waving. It is a warm day
Smoulders|pet P thorns%16 regen%2|You can hug it. You will not do it twice
Burns the Magic, Too|pet s x1.6 +34 r7 fire dispel mpsteal.5|There was a barrier. It went up like paper, and it smelled of oranges
Pass Me That Fire|s x1.9 +42 r7 fire burn.8:3:10|It passed it. It did not think to use the tongs
Same Spot as Before|pet s x2.1 +36 r7 fire perill.25|You were nearly out, too
# cw_hellfire school:arcane
Breathed on a Mountain|pet P dtype:fire:32 dot%35 matk%8|It feels bad about that. It sends a card
Red One Over There|pet P matk%22 ign%16|The snow has never gone back
Warmth of It|P dtype:fire:22 matk%12 resist:cold:40|It is lovely in the winter. You do have to sit in a row
Fire That Remembers You|pet s x2.6 +110 r9 fire burn:99:16 ign.25|You can go home. It knows the address
Nothing but the Doorstep|pet s x1.9 +95 r8 a2 fire burn:4:12 ground:fire:3|You may keep the doorstep
Both Breathe In|s x2.6 +120 r8 a2 fire burn.8:4:12|There was no air left for anybody else, for a second, and then there was no anybody else
# ca_armored_dragon school:arcane
Scales Like Shutters|pet P def+8 mdef+6|They come down at night, with a clang
Everybody Behind the Dragon|pet p a2 @guarded:2 @def_up:2|Not there. It is about to wag
Good Thick Neck|P def+5 hp%8|He has been spending a lot of time with it
In the Way|pet d self a3 taunt.9:2 atk_down.4:2|It is not that it is brave. It has simply not noticed you
Wing Over You|pet P cover%14 hp%8|It is dark in there, and it smells of biscuits
Leans on the Gate|P cover%8 tenacity%16|So nobody is coming in by the gate
Slam|pet m x1.8 a1 self stun.35:1 blunt|It sat down
Counts as a Wall|pet P hp%20 taken%6|It has had a door put in
Knocks and They Bounce|pet P thorns%22 counter%15|It thinks you are playing. It loves this
Shoulder First|pet m x2 c4 push2 stun.3:1 blunt|It did knock. It knocked a bit of the castle off
Passes the Plate|p a3 shield:3 def_up:3:.3|He saved the ones it sheds. They come up a treat
Safe as a Dragon|P cover%10 mdef+6 healed%10|It is a saying, where he lives. It is quite a new one
# cw_colossal_dragon school:arcane
It Is the Way|pet P hp%35 def+12 taken%8|There is a signpost on it. It is very proud of that
Town Built on Its Back|pet P cover%20 regen%4 hp%12|There is a school, and a small canal
Under the Dragon|P cover%14 inspire%8 hp%10 def+5|It is out of the wind, at any rate
Sits on the Army|pet m x2.4 a3 self stun.5:1 push1 blunt|It asked if this seat was taken
Lie Down, All of You|pet p a4 @fortress:2 @regen:3|It put a wing down, and it was like somebody shutting a barn
Head Through the Clouds|pet m x3.2 c4 ign.35 push3 blunt|There was a pause, on the way down, in which you could have written a letter
`;
