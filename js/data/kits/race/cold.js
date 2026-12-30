// What a lizardman, a naga, a quagoa and a frost dragon learn in the sixteen base classes that nobody else does
// (data/racekits.js): four lines to a class, its first skill, its first passive, its later passive and its great skill.
// A frost dragon has no hands: nothing of its own needs one, and it cannot take up the Alchemist's work at all.
export default `
# lizardman
martial
Tail Sweep in the Shallows|m x1.05 a1 self blunt wet.5:2|It goes round once, at about the height of an ankle, and it brings a good deal of the lake with it
Scales Lie Flat|P when:unarmed def+2 wade%6|They stand up a little, when you are cross. You breathe out, and they lie down again
Dances Before the Bout|P start>eva_up:2,acc_up:2 atk%3|It is for the ancestors. The other fellow generally watches it with his mouth open
Death Roll|m x.7 *3 blunt root.5:1 wet>x1.25 then>!slow:2|You only have to get hold of him. After that you simply go round
ranger
Shot Through the Waterline|r x1.1 pierce wet.4:2 wet>x1.15|It is never where it looks. You have allowed for that since you were an egg
Only the Eyes Showing|P still>hidden:1 wade%6|There is a log there. There are two knots in the log, and they have just blinked
Reads the Reeds|P acc+3 step.35>!mark:2 wade%4|They bend the one way for the wind, and they bend the other way for a man
Fishes by Torchlight|r x1.8 pierce pull2 wet.5:2 root>x1.2|You hold the light up, and they come to have a look at it
knight
Scale and Buckler|m x1.05 slash @ward_slash:1 slow.2:1|You have got the one that you were given, and you have got the one that you were born with
Bone Armour, Grandfather's|P when:armoured def+2 matefall>mdef_up:3|It is grandfather's in both senses
Stands to the Knee in It|P wade%7 rooted%5|The others do not like it at all in there. You have got your toes in
Wall of Five Tribes|p a3 def_up:3 ward_pierce:1 then>&next15,&shield:1|There were only ever the two of them who would sit down together. Look at it now
warrior
Swamp-Oak Club|m x1.35 blunt slow.2:2 slow>x1.2|It has been lying in the peat for about a hundred years. It does not float
Thick Tail, Thick Skin|P hp%4 hurt.2>ward_slash:1|You can hear it land. You look round to see what it was
Swells His Arm|P atk%5 at2>grow6:atk:2|It is only the one of them. You have to have your shirts made
Crocodile's Bargain|m x2.3 slash root.6:1 wet>x1.25 kill>hp8|You may cross. You had said that you may cross. You had not said how far
swordsman
Wet Steel|m x1.3 slash wet.35:2 crit6|It steams a little, when you bring it out
Four Spines on the Blade|P when:sword crit+3 crit>!wet:2|It was made out of ice, they say, by nobody. It has been handed down, chief to chief
Reed Bends, Reed Cuts|P when:sword eva+3 dodge>next20|There is no root to you at all, and then there is
Lake Splits, Lake Closes|m x2.1 l3 slash cold wet.6:2 slow.4:2|There was a line down the middle of it. There were some very surprised fish on either side
lancer
Fish Spear|m x1.25 r2 pierce pull1 wet>x1.2|You look a hand's breadth under where it is, and you do not think about it
Punts With It|P when:pole wade%8 moved3>sp3|You get the best part of a mile out of every shove
Tail Is the Third Leg|P when:pole tenacity%8 def+1 still>acc_up:2|You can lean back upon it, and have both of your hands, and look quite at your ease
Heron-Killer's Cast|m x1.9 r4 pierce crit15 big>x1.15 then>!slow:2|It is a sort of heron that they have on the far shore. It is about the size of a barn
thief
Up Out of the Paddy|m x1.05 need:edged wet.4:2 hid>x1.3|The rice had looked very nice this year. It had been coming along so well
Breathes Once an Hour|P eva+2 wade%6 still>sp4|They stood there looking at the pond. They looked at it for a good quarter of an hour
Drops the Tail and Runs|P critted>slip3 low>sum:mannequin:2|It is still wriggling. They are all very interested in it. You are in the next valley
Drags It Under|m x2 need:edged root.6:1 wet1:2 silence.4:2 wet>x1.15|There are a few rings on the top of the water, getting wider
arcane
Wave to the Shin|s x.75 +7 r6 cold wet.5:2 push1|It is not a big one. It has only come to see if you are paying attention
Lakeside School|P int+1 matk%3 every3>&mp2|There were six of you, and a slate, and it was always raining
Slow Blood, Clear Head|P matk%5 resist:fire:15 every3>mp4|You are not awake until about ten. You have never been in a hurry since
Ninth Wave|s x1.4 +30 l7 cold wet1:3 push2 late>x1.2|You have to count them. The people who do not count them are always so sure that that was it
black
Leech Water|s x.7 +7 r6 poison steal.25 half>x1.15|They are only little. There are a great many of them, and they have not had their breakfast
Ancestors in the Reeds|P matk%4 night%4 matefall>mp8|They were put into the water, with stones. They still come up of an evening
Marsh Light|P ail%6 curse.25>pull1|It is quite a friendly little light. It keeps on being just a bit further out
Drowned Village|s x1.3 +28 self a3 cold wet1:2 atk_down.5:3 wet>x1.15|There was a bell. You can still hear it, if you go out there in a boat, and it is ringing now
red
Scale-Flash|m x1.15 cold mp blind.2:1 wet>x1.2|The sun gets on your arm, just as you bring it round
Chief's Blade, Shaman's Bead|P atk%3 matk%3 bless>def_up:1|The two of them have never got on. You are what comes of them having to
River Through the Wrist|P atk%4 matk%3 blow3>!wet:2|You do not swing it. You let it down a hill
Frost Pain, Nearly|m x1.7 a1 cold mp slow.5:2 frozen.1:1 uses3|You have only seen it done, by the one who has the real one. You stood quite close
cleric
Mud and Lily Leaf|h x.75 +8 r3 then>~ward_fire:2,~mp3|It is cold, and it is green, and it has a small frog on it. The frog is not part of it
Elder's Rattle|P heal%5 wis+1 every4>&cleanse|It was somebody's. It is nearly always somebody's
Feeds the Whole Village|P heal%6 foefall>&sp3|There was a bad year, once. You do not say what was eaten. You have fish ponds now
Festival of the Full Pond|h x.65 +18 self a3 then>&hp4,&atk_up:2|Everybody has come. They have brought the little ones, on their backs, in the water
druid
Lake Reaches Up|s x.8 +6 r7 cold wet.45:2 atk_down.15:1|It has got hold of a boot. It would like the other one
Rain on the Rice|P natk%5 wis+1 wade%5|You are standing in it with your face up. The rest of them have all gone in
Swamp Is a Larder|P natk%4 healed%10 kill>&hp2|There is something to eat under every single thing that you can see
Old Father of the Lake|u sum:tide_spirit:1:7:Lake_Father then>!wet:2,&ward_fire:2|He was here before the lake was. He remembers when all of this was hills
seer
Bubbles, Rising|s x.75 +7 r7 cold clean>!mark:2 slow.2:1|Something has let out its breath, down there. It cannot have very much left
Smoke From Four Villages|P acc+2 matk%3 matelow>~mdef_up:2|There ought to be five
Tongue Tastes the Wind|P first+1 crit+3 mdef+1|It goes out, and it goes in. That is iron. That is about forty of them, with iron
Cold Hand Under the Lake|s x1.6 +28 r7 cold fear.3:1 silence.35:1 wet>x1.25|You looked down into it to see the moon, and it was not the moon
bard
Throat-Pouch|s x.8 +7 r5 sonic slow.2:1 wet>!stun:1|It fills right up, like a bag. They have all been waiting to see what comes out
Slaps the Water|P pres%5 step.3>!wet:2|It carries for miles. It says, here is a big one
Tail on the Drumhead|P pres%4 atk%3 cast3>&ward_blunt:1|You can keep both of your hands for the pipe
Proposal Dance|p a3 haste:1 eva_up:2 empower:2 then>&hp5|It was done once, on the shore, in front of absolutely everyone, and she said yes
alchemist
Pond Scum, Selected|s x.8 +7 r5 poison poison.25:3 wet>x1.2|There are eleven kinds. This is the one with the little hairs
Dried Fish Is Medicine|P thrift%5 healed%10 dry>sp15|It is medicine if you say that it is medicine. It is quite nice, too
Swamp Gas|P dot%7 at3>!blind:2|You keep it in a bladder. You keep that a good long way off from the lamp
Milk of the Snapping Turtle|s x1.3 +30 r6 a1 poison root.35:1 atk_down.4:3 root>x1.15|Do not ask who does it. He has got seven fingers, and he is very proud of them
engineer
Sluice Gate|s x.8 +6 cone3 cold wet.5:2 push1|You only turned the little wheel. It has been waiting behind there since the spring
Fish-Pen Builder|P dex+1 acc+2 bless>&mdef_up:1|The first three of them fell down. All of the fish got out, and they came back, for the next one
Reed, Clay and Patience|P thrift%4 def+2 mate.2>~def_up:1|It is not much to look at. It has been under water every winter for sixty years
Dam Across the Narrows|g ground:smoke:3|You have put the lake where the road was
# naga
martial
Coil, Then Squeeze|m x1.05 blunt root.3:1 root>x1.25|You had thought that it was a sort of a wall. It went all the way round
No Knees to Kick|P when:unarmed tenacity%8 eva+2|They have been looking for the back of them for some time
Sheds the Hold|P cursed.25>cleanse,slip1 eva+2|You have left them holding the shape of you. It has got all of the little scales on it
Swallows the Sun|m x2 blunt root.6:2 atk_down.4:2 root>!late25|There was some daylight, up at the top of it, and it was round, and it was about the size of a coin
ranger
Arrow Dipped in Me|r x1.05 poison poison.45:3 root>x1.15|It is a perfectly ordinary arrow. You only gave it a kiss
Tastes the Trail|P acc+3 curse.2>!mark:2 crit+2|That is where he stood. He was not sure about something. There, and there he made up his mind
Waits Until It Is Funny|P still>next12,ward_pierce:1 crit+2|You could have had them on the bridge. You wanted to see what they would do about the hat
Seven Fangs in the Dark|r x.35 *7 pierce poison.2:3 poison>x1.15|There is a pause, before the last of them. You always leave a little pause
knight
Tail Round the Ankle|m x1 slash slow.35:1 @def_up:1|They have only been watching the end of you that has the helmet on
Barding, Very Long|P when:armoured def+3 move-1|The smith wept. He had thought that you were joking, about the forty feet
Coils Round the Gate|P trait:zoc cover%5 resist:poison:20|They have got the bolts off. They have got the hinges off. It is still shut
The Garden Wall Is Alive|p a2 fortress:1 ward_poison:3 then>!root:1|You lay down round them, nose to tail. It was the old way of doing it
warrior
Overhead, From the Floor|m x1.35 slash acc4 slow.2:1 still>x1.1|You were down here, and then the front of you was up there, and it was coming down
Muscle All the Way Along|P hp%5 blow3>!root:1|There is not a bit of you that is there to hold up some other bit
Smiles With the Fangs In|P hurt.2>!poison:3 atk%3|They had got in one good one. You do not seem to be cross about it
Constrict and Cleave|m x2.2 slash slow.5:2 root>x1.3 poison>x1.1|He cannot step back out of the way. There is a good deal of you standing there
swordsman
Sinuous|m x1.25 slash miss>surecrit|It went by him on the left. It is coming round again, and it has never stopped being the same cut
Strikes From the Sway|P when:sword eva+3 crit+2 dodge>next15|You go this way, and you go that way, and he has begun to do it too
Tongue Between the Beats|P when:sword foebuff.4>next15 acc+3|You can taste it when he has decided
The Venomous Moon|m x2.1 slash need:sword poison.7:3 poison>x1.25 crit10|It is a very thin one, tonight, and it is a rather nasty yellow
lancer
Strikes From Double Its Length|m x1.2 r3 pierce slow.2:1 clean>x1.15|There was all that lance. There was all that arm. There was then all that naga
Anchor of Coils|P when:pole rooted%6 near.2>!root:1|He ran on to it, and it did not go back at all. There were nine turns of you behind it
Sidewinds|P when:pole moved2>eva_up:1 mdef+2|You are going over there. You are not pointing over there
Fork in the River|m x1.7 r3 a1 pierce poison.5:3 slow.4:2 many>mp8|It has got two points, and it has got two minds, and they are both made up
thief
Under the Carpet|m x1.05 need:edged behind poison.3:3 kill>hidden:1|There was a lump in it, that went along
Flat as a Ribbon|P eva+3 kill>ready first+1|There was half an inch. You were quite comfortable
Old Skin on the Hook|P dodge>copy crit+2|They have arrested it. It is hanging up in the cell, and it has not said anything
Bites the Hand That Counts|m x1.9 need:edged steal poison1:3 half>x1.2 poison>coin30|He was doing it out loud. He had just got to your share
arcane
Old Tongue, Forked|s x.75 +7 r7 poison poison.3:3 mage>x1.15|It has got two endings to every word. You can say them both
Three Hundred Years of Reading|P int+2 mp%4 study%2|You had not got anything else on
Hypnotic Sort of a Diagram|P matk%4 step.25>!charm:1|It goes round, and it goes in. They had only wanted to see where it went
Coils of the World-Serpent|s x1.4 +30 r6 a2 arcane root.45:1 slow.5:2 root>x1.2|There is a hum. It is the floor. The floor has got scales on it
black
Venom, by Letter|s x.7 +7 r7 poison poison.4:3 silence.12:1|It was a very civil letter. It was the glue
Serpent of the West|P matk%5 near.3>!slow:2 night%3|You had half of a forest, once, and an understanding with the other two
Patience Is a Poison|P dot%8 at4>!stretch1|It is not that it is strong. It has got such a long time
Eyes You Cannot Leave|s x1.6 +28 r6 sleep.25:1 charm.15:1 atk_down.6:3 clean>x1.15|You said, look at me. They have not got the hang of stopping
red
Hood Spread|m x1.1 poison mp blind.2:1 full>x1.15|It is all still only you. There is just suddenly a good deal more of it across
Weaves and Weaves|P eva+2 matk%3 atk%3 cast2>eva_up:1|You are drawing something. The sword is only what you have got to draw it with
Two Fangs, Two Schools|P matk%4 atk%3 blow4>!poison:3|The one on the left does the talking
Green Lightning|m x1.8 lightning mp poison.6:3 poison>x1.2 hit>leap40:poison|It is not a colour that it ought to be
cleric
Antivenin|h x.7 +8 r4 cleanse then>~ward_poison:3|You had better have it from the same one that you had the other from
Staff With a Snake On It|P heal%6 resist:poison:25 mend.25>~cleanse|It is you. You sat for it
New Skin Underneath|P heal%5 mend.3>~def_up:2 cursed>hp3|It is a bit tender. It will be very pretty when it has dried
Shed It All Together|h x.6 +18 self a3 cleanall then>&mdef_up:3|It comes off in one long piece, the hurt and all, and you leave it on a rock
druid
Water-Snake|s x.8 +6 r7 poison wet.35:2 slow.2:1|There was a sort of a V, on the top of the water, coming along
Knows All of the Roots|P natk%5 kill>!poison:3 healed%6|You have been under there. You have been under there, and round, and out by the pond
Sun on a Flat Rock|P natk%4 still>mp3,regen:1|You do not do anything at all until it has got warm. After that you do it only once
Nest Under the Temple|u sum:pact_fiend:1:5:Great_Python then>!poison:3,&ward_poison:3|They had always thought that the noise was the wind
seer
Flicks Out, Flicks In|s x.75 +7 r7 arcane acc5 poison.2:2 ill>mp4|You tasted that. You had a taste of the week after next
Unblinking|P mdef+3 immune:blind far.3>!mark:1|There is no trick to it. There is no lid
Sits and Waits for the Thought|P matk%4 still>mp3 study%3|You could go out and look for it. It does so like it when you do not
Coil of Years|s x1.5 +28 r7 slow1:3 atk_down.4:3 late>x1.2 then>cool1|It has all happened, down at the other end of you. It is only just getting to the middle
bard
Hiss on the S|s x.8 +6 r6 poison sleep.12:1 silence.12:1|You do not leave any of them out. It is a language with a great many of them
Charms the Charmer|P pres%5 immune:charm curse.2>mp3|He had a pipe, and a basket. He is in the basket
Sways, So They Sway|P pres%5 every3>!slow:2|It is ever such a small movement. The whole of the front row has got it
Lullaby of the Long Coil|s x1.3 +26 r6 a2 sleep.3:1 slow.6:3 root>x1.2|You have gone right round them all, while you were singing. They think that it is a blanket
alchemist
Milks a Fang|s x.8 +7 r6 poison poison.5:3 full>x1.2|You hold the cup up. You try to think about something annoying
Nothing in Here Can Hurt Me|P resist:poison:40 dot%6 thrift%3|It says that on the door. It does not say who me is
Laid Down the Year the King Died|P dot%9 dry>free|You laid that one down the year that the old king died. It was the week before
Forty Snakes in a Jar|s x1.4 +30 r6 a1 poison poison.7:4 root.3:1 poison>!stretch2|You had told them not to shake it
engineer
Spring, Coiled|m x1.2 pierce need:none sp push1 crit8|It is what you would look like, if somebody had made you of steel, and was sitting on the lid
Fits Down the Pipe|P eva+2 fresh%4 ign%3|They can hear you in there. You are saying something about the joints
Winds It With the Tail|P thrift%4 every3>ready|You have got both hands for the other end, and a good deal left over to lean on
Pit of Little Mechanical Ones|u sum:gun_turret:2:5:Brass_Viper then>!poison:2|There is a key in the back of each. You have done all of them up as far as they go
# quagoa
martial
Claws Meant for Rock|m x1.1 slash def_down.25:2 steel>x1.2|You go through a yard of rock before breakfast. He had a breastplate on
Fur Like Wire Wool|P resist:slash:15 when:unarmed near.2>dmg20:pierce|They punched you, and now they are looking at their hand
Ate Gold as a Pup|P resist:lightning:-15 gild%3 wall%4|Your brother had iron. He is all right. He has gone a bit orange
Undermines Him|m x1.9 blunt root.5:1 def_down.5:3 steel>x1.2 then>!slow:2|There was a floor there, a minute ago. There was one there that you could count on
ranger
Slings Slag|r x1.1 blunt night>x1.2 burn.2:2|It is what is left over, when you have had the good bit
Better in the Dark|P night%6 acc+3|They have brought a lamp. It is very good of them. Now you know just where they are
Whiskers in a Side-Tunnel|P crit+3 step.4>acc_up:1,next8|There is a draught on the left one. There is somebody in it, being quiet
Pops Up Somewhere Else|r x1.8 blunt crit15 clean>x1.2 then>slip3|There is a little heap of earth, with a hole in it. There is another one, over there
knight
Ore in the Coat|m x1.05 slash @ward_slash:2 @ward_pierce:1|They have hit you with a good sword. They used to have a good sword
Hard-Fur|P def+3 resist:pierce:15|You were a blue one. There were only three blue ones in the whole of the clan
Lines the Tunnel|P mate.25>~def_up:1 when:armoured def+1|You stand along both of the sides of it, with your backs in, and nobody has yet had to use any wood
Block the Bore|b fortress:1 ward_slash:4 ward_pierce:3 then>&ward_slash:2|You had only turned round in it. That was enough
warrior
Pick, Twice|m x.7 *2 pierce steel>x1.2 crit6|There is a one for the crack, and there is a one for what is behind the crack
Eight Clans in One Den|P pack%3 hp%4 matefall>grow3:atk:4|It gets rather warm. It gets rather loud. You do always know who is winning
Chews the Shield|P ign%6 blow4>!wither4:def|It is a nice bit of steel, that. It has got some nickel in it
Lord's Red Fur|m x2.2 slash crit15 def_down.4:2 hale>x1.2|He got it by eating what nobody else had been let near. You had a bit of it, too, when he was not looking
swordsman
Whittles|m x1.25 slash steel>!wither4:def crit5|You took a bit off that corner. You took a bit off this one. It is a good deal lighter
Claw Longer Than the Knife|P when:sword crit+2 ign%4 night%2|You do carry one. It is for spreading
Never Fights in the Sun|P when:sword night%7 resist:lightning:-10 crit+2|It is very bright, up here. You have both eyes shut, and you are doing it by ear
Cuts the Pit-Prop|m x2.1 a1 slash blunt slow.5:2 steel>x1.25|They were all looking at you. They ought to have been looking at that bit of wood
lancer
Ore-Tipped|m x1.25 r2 pierce def_down.3:2 steel>next15|There is a lump on the end of it, that you did not feel like finishing
One Way In, One Way Out|P when:pole lone%5 step.3>!def_down:2|You are in the first of them. Your cousin is in the second of them
Tunnels Under the Reach|P when:pole step.35>dmg25:pierce|They had got in past the point. They had not thought about the ground
Comes Up Under the Horse|m x1.9 r4 behind pierce stun.3:1 big>x1.25|He was a very good horse. He looked quite as surprised as anyone
thief
Teeth on the Coin|m x1.05 need:edged steal gilt>x1.2 crit6|It is real. You have had it now, so that is that
In From the Cellar|P first+1 night%5 crit+2|They have three locks upon the front. They have a very old rug
Pouch in the Cheek|P gild%4 hurt.15>coin3 taken%2|You cannot say anything just at the moment. There is a ring in there, and some change
Empties the Vault From Below|m x2 need:edged def_down.6:3 night>x1.15 kill>coin50|It is all still standing there. It is just that it has not got anything in it, or a floor
arcane
Seam-Spark|s x.8 +7 r5 lightning hp.02 stun.1:1|It is the one thing that you cannot stand. You have it on the end of a very long wire
Does Sums on the Wall|P int+1 night%3 study%3|You make a scratch for every one. You are some way down the corridor
Fool's Gold|P matk%4 gild%3 critted>shield:1|It looked just like it. Your mother had her suspicions from the colour of you
Mother Lode|s x1.4 +30 r6 l6 blunt def_down.5:3 steel>x1.3|It has been down there since there was a down there. You have only shown it the way out
black
Cave-Damp|s x.7 +7 r5 poison silence.2:1 night>x1.2|There was a little bird, and it was singing, and then there was a little bird
Slaves in the Deep Pens|P matk%4 kill>def_up:2 def+1|There is a word for it that you use at home. You do not use it in front of the dwarves
Blind Is Not a Curse|P immune:blind matk%4 ail%5|They do keep on putting it on you. You do not like to tell them
Dark With Weight in It|s x1.5 +30 r5 a1 negative blind.6:2 slow.4:2 blind>x1.2|You could cut it up, and sell it, and somebody would want it for the inside of a hat
red
Claw Sheathed in Ore|m x1.15 blunt mp steel>mp5 push1|You had it out of the wall, and you said the word, and there it was on you, like a glove
Conducts, Unfortunately|P atk%4 matk%4 resist:lightning:-20 hurt.2>nova20:lightning|It hurts you, and it hurts everybody
Copper in the Blood|P matk%4 atk%3 cast4>shield:1|It is a nice bit of green, about the ears
Vein Ruptures|m x1.9 fire mp burn.4:3 hit>blast40:blunt|You went and hit it just there. There was something behind there that was very much looking forward to it
cleric
Presses a Nugget Into It|h x.7 +9 r2 then>~ward_slash:2,~ward_pierce:1|It will come out by itself. It will be a slightly different colour by then
Warren Mother|P heal%5 def+1 matelow>&regen:2|There are ninety of them, and you know which is which, and you know which has not washed
Tribute to a Dragon|P heal%5 cha+1 low>&def_up:2|You used to take him up a sack of it, every month, and you used to go backwards out of the room
All of Us in the Dark Together|h x.6 +18 self a3 night>&hp5 then>&def_up:2|It is very close, in there. Somebody is standing on somebody. There is not a one of them that is cold
druid
Ground Opens a Bit|s x.8 +6 r6 blunt slow.25:1 root.12:1|You only asked it if it would. It had been wanting to stretch
Grubs Are Good This Year|P natk%4 healed%8 dry>sp15,mp15|You can hear them. They are about four feet down, and they have no idea
Food-Lizard Herder|P summon%10 natk%3 call>&next10|They follow you about. You have given a few of them names, and that was a mistake
Worm the Size of a Street|u sum:treant:1:6:Deep_Worm then>!def_down:2,def_up:3|It is not blind. It is just that it has never been shown anything
seer
Ear to the Rock|s x.75 +7 r8 blunt mark.3:3 night>x1.15|It is somebody with a limp, and somebody with a barrow. It is a mile off, and it is Thursday
Nose Knows the Ore|P gild%3 acc+3 matk%3|You could tell what he had in his pocket. You could tell what the pocket had had in it
Remembers Every Tunnel|P matk%5 night%4 first+1|You have not been down that one since you were a pup. There is a low bit, coming up
Heart of the Mountain, Beating|s x1.6 +30 r7 a1 blunt def_down.4:3 mark.5:3 then>def_up:2|It does it about once in a year. You put your hand flat, and you waited
bard
Squeak, Squared|s x.8 +7 r6 sonic night>x1.15 silence.1:1|It goes off down there, and it comes back, and it tells you what it has met
Taps on the Pipe|P pres%5 cast4>&def_up:1 pack%2|Two for a cave-in. Three for food. One, and then a long wait, for a dwarf
Counts the Clan|P pres%5 pack%2 mate.2>&sp3|You do it to a sort of a tune. There is a verse that you do not do any more
March of the Eight Clans|p a4 atk_up:2 def_up:3 ward_slash:2 then>&next10|You can feel it in the city above, up through the cobbles. They think that it is the drains
alchemist
Flux|s x.8 +7 r5 fire def_down.35:2 steel>x1.15|It makes the hard bit run. It does not mind whose hard bit
Tastes for Impurities|P int+1 mended>free ign%3|There is about one part in sixty of tin. It wants salt
Slag Is Not Rubbish|P thrift%6 kill>shield:1|You had a great heap of it, out at the back. You are wearing some
Aqua Regia|s x1.5 +30 r5 acid def_down1:3 ign.3 steel>x1.2|It is the only thing that will do gold. It was very hard for you to watch
engineer
Bore|m x1.2 pierce need:none sp ign.2 steel>!def_down:2|It goes round, and it goes in. It is a word for what you are, too, when you talk about it
Shoring|P def+2 thrift%4 mate.2>shield:1|There is never quite enough of it. You do not say so to the new ones
Knows Where the Air Is|P resist:poison:15 fresh%4 still>def_up:1|You wet the end of your nose, and you hold it up
Tunnel With Teeth|s x1.4 +30 l6 pierce def_down.4:2 root.35:1 night>x1.2|It is a very quick way to do one. You would not want to be in there while it was being done
# frost_dragon
martial
Cuffs It Across the Cave|m x1 blunt need:none push2 then>!late20|You did not get up. You had your chin on the other one
Nothing Here Is Soft|P def+2 hurt.2>dmg20:cold|There was a bit, once, under the left wing, that you had missed. There is a goblet stuck over it
Tail Has Its Own Opinion|P near.25>push1 atk%3|You had been talking to the one in front. It must have heard something
Lands on All of Them|m x2.1 a1 blunt cold need:none stun.25:1 slow.4:2|There had been a camp. You had been looking for somewhere flat
ranger
Icicle, Spat|r x1.05 r7 cold need:none pierce slow.2:1|You go tchk, out of the one side of your mouth. You can take the hat off a man
Smells One Coin Missing|P gild%4 acc+3 first+1|It was a small one. It was from under the third heap on the left. You are on your way
Shadow Crosses the Valley|P trait:highground kill>!fear:1 crit+2|Every single sheep has put its head up
Long Glide, Low Pass|r x1.3 r8 l8 cold need:none blind.3:1 slow.4:2|They all lay down flat in the snow. It was very sensible, and it was no help
knight
Wing for a Wall|m x1 cold need:none @def_up:1 @mdef_up:1|You put one down in between. It is like having a door closed on you, and the door is annoyed
Plate Grew In|P def+3 mdef+2 critted>next20|Yours came with you. You have never had to have it let out
Lies in the Doorway|P trait:zoc far.25>def_up:1 resist:cold:20|There is a way round. You are not going to tell them. You have shut your eyes, and you are smiling
Snow on the Big White Scales|b def_up:4 ward_fire:2 then>!frozen.25:1,!slow:2|It is coming down quite hard. It has got a bit of a shape to it, now, and the shape has eyes
warrior
Bites Down|m x1.4 pierce cold need:none slow>x1.15|You are not going to swallow it. You are just going to hold it, until it stops
Youngest of the Brood|P big%6 atk%3 matefall>rage:1|There were always four of them bigger than you. You learned where they keep their toes
Fat for the Winter|P hp%6 healed%8 resist:cold:15|It is for the winter. It has been for the winter for about sixty years
Tears Off a Tower|m x2.3 a1 blunt cold need:none def_down.4:2 steel>x1.3|It had flags on. They look very well in the hall
swordsman
One Talon, Neatly|m x1.35 slash cold need:none crit8 steel>!slow:2|You did it with the little one. You were trying to be tidy
Ten of Them, All Sharp|P crit+3 swing%3 atk%2|You do them on the ice, of an evening, one foot and then the other
Knows Where Armour Ends|P ign%6 crit>!slow:2|It is like a nut. There is always a line, that goes round it
Red on the White|m x2.2 slash cold need:none bleed.6:3 crit18 bleed>!frozen.2:1|There is one long line of it, all the way across the glacier. It is really rather well drawn
lancer
Tail-Spike|m x1.25 r2 pierce cold need:none crit6 push1|You have not even turned round
Dive Starts at the Moon|P run%5 crit+2 full>stride1|You go up until it is quite black. You turn over, and you tuck everything in
Reaches Over the Front Rank|P range+1 opener%5 def+1|You have got the neck for it. You had a look at the ones in the second row
Comet of Blue Ice|m x1.9 c7 a1 cold need:none slow1:2 run>x1.15 then>!ground:smoke:1|There was a star, and it got bigger, and it had its mouth open
thief
Claw Through the Purse|m x1.1 slash cold need:none steal crit6|You have not got the hands for it. You took the leg of the trousers as well
Sleeps With One Eye on It|P gild%4 still>acc_up:1,surecrit|You are snoring. You are watching him pick it up, and you are snoring
Quieter Than Snow|P eva+2 night%4 moved3>next12|It is only landing that makes the noise. You had not been going to land
Adds It to the Heap|m x2 slash cold need:none hit>rob kill>coin70 frozen.1:1|You put it just there, by the crown. You come back, and you move it a little to the left
arcane
Breath, Folded Small|s x.8 +7 r6 cold blind.15:1 slow>x1.2|You could do the whole of the hillside. You are only doing the one hat
Read the Library, Kept the Bindings|P int+1 mp%5 gild%2|There is one with rubies on. It is about drainage
Blood of the First Sorcerers|P matk%6 cast3>ward_cold:1|There was a time when it all belonged to your lot. They had it off you by being very polite
Absolute Winter|s x1.3 +30 r7 a2 cold frozen.18:1 slow.6:2 full>x1.1|There is a sort of a click. It is everything, all together, stopping
black
Cold That Follows You In|s x.75 +7 r7 cold fester.25:3 slow.2:2|They have shut the door. They have put another log on it. It is sitting on the end of the bed
Hoard Is Cursed, Obviously|P matk%4 gild%2 near.2>!wither4:atk|You did it yourself. It took the whole of one spring, going round with a list
Bones in the Icefall|P matk%4 grave%3 kill>ward_cold:2|They come out at the bottom of it, in about two hundred years. They look very well
Extinction, Gently|s x1.6 +30 r6 cold atk_down.6:3 mdef_down.5:3 slow>x1.2 then>!stretch1|There used to be a great many things, up here, that were bigger than you
red
Tooth and Rime|m x1.2 pierce cold mp need:none mdef_down.2:2|You breathe in first. Then it does not matter which of them gets to him sooner
Two Kinds of Bite|P atk%4 matk%3 crit>mp3,sp3|There is the kind that you do with your mouth
Throat Lights Up Blue|P matk%4 atk%3 every3>flameblade:1|It comes on at the bottom, and it goes up, like somebody going up the stairs with a lamp
Claw, Claw, Wing, Winter|m x.6 *4 cold mp need:none slow.3:2 frozen.05:1|They had been counting. They had only been counting the claws
cleric
Breathes On It, Carefully|h x.75 +9 r4 then>~ward_cold:2,~regen:1|It takes down the swelling. You have done it with your mouth very nearly shut
Counts Them Every Night|P heal%5 gild%2 matelow>~ward_blunt:2|You have a great many gold things. These ones came and sat down, all by themselves
Old Enough to Be Kind|P heal%6 mdef+2 full>&mp2|It came on you quite suddenly, one afternoon. You had a knight in your mouth at the time
Under One Wing, All of Them|h x.65 +20 self a2 then>&ward_cold:2,&shield:1,&steady|It is dark, and it creaks, and outside there is something throwing itself at it over and over
druid
White Squall|s x.8 +6 cone3 cold blind.2:1|You beat the once. It has been lying about up there, just waiting for somebody to pick it up
Peak Is Mine, and the Weather|P natk%5 def+1 foecast.25>ward_lightning:1|There is some cloud that comes over in the mornings. You have spoken to it
Old Snow, Deep Snow|P natk%4 hurt.2>!slow:1 resist:cold:20|There is a layer for each year. You are in about seven of them
Avalanche With a Face|u sum:storm_spirit:1:6:Snow_Fury then>!slow:2,&ward_fire:2|You coughed. It was on purpose, and you have said that it was not
seer
Sees Its Breath From Here|s x.75 +7 r9 cold mark.25:2 crit6|There is a little puff, and there is a little puff. That one is getting tired
Sky-Seat|P trait:highground matk%3 mdef+2|There is a ledge. There is your shape in it. There is the whole of the world, from there, with its hat off
Has Seen Kings Come Up|P matk%4 opener%5 mdef+1|They always have the banner in front. They always stop, at that rock, and pass round a bottle
Prophecy Under the Ice|s x1.5 +30 r8 l7 cold silence.4:2 mark.6:3 slow>x1.15|It is in very large letters. You have to be this high up to read it, and it has got a name in it
bard
Hum in the Glacier|s x.8 +7 r7 cold slow.25:2 then>mdef_up:1|It is lower than there are notes. Things have begun to fall off shelves
Listens to Itself Snore|P pres%6 def+1 still>&def_up:1|It is a very good bass. There are several villages that go to bed by it
Recites the Hoard|P pres%5 gild%3|You begin with the first cup. They are welcome to sit down
Aria for an Empty Sky|p a4 ward_cold:3 empower:3 then>&mdef_up:2|There used to be somebody who sang the other half of it. You leave the gaps in
engineer
Freezes the Hinge|s x.8 +6 r5 cold root.2:1 steel>x1.3|You do not have to know how it works. You only have to know which bit of it moves
Sat on It Until It Worked|P hp%4 def+2 fresh%3|It had about nine more parts to it when you began
Clockwork Is Shiny|P gild%3 crit+2 kill>free|You had been told that it did something. It does do something. It sits just there, and it shines
Ice Bridge, Then No Ice Bridge|s x1.4 +32 l7 cold blunt slow.5:2 stun.2:1 late>x1.15|You were very proud of it. There were forty of them admiring it, about half of the way over
`;
