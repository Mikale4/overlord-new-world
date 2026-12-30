// What an orc, an ogre, a troll and a frost giant learn in the sixteen base classes that nobody else does
// (data/racekits.js): four lines to a class, its first skill, its first passive, its later passive and its great skill.
export default `
# orc
martial
Tusk Under the Chin|m x1.1 pierce crit14 crit>!stun:1|He was looking at your fists. Everybody looks at your fists
Nose Set Both Ways|P def+1 critted>rage:1 hurt.15>next15|It points at the door now. You think it suits you
Wrestles the Chief on Feast Days|P when:unarmed big%7 kill>&next15|You have not won yet. You have come second eleven times
Whole Tribe Is Watching|m x2 a1 blunt crit15 crowd>&atk_up:2 crit>push2|Somebody has brought a drum. Somebody has brought his mother
ranger
Bow Like a Gatepost|r x1.15 acc-4 push1 crit>!bleed:3|It takes two men to string it. It takes one of you
Smells the Cooking Fires|P acc+2 start>!slow:1 first+1|It is mutton, over that hill, and there are about nine of them
Never Shot a Deer Twice|P critdmg+10 opener%6|There is not a great deal of it left to shoot
Black Rain at Dawn|r x1.2 a2 pierce crit20 open>x1.3 hit>!fear.2:1|You had the whole ridge stand up at once. That is the part that they remember
knight
Moves the Line|m x1.1 blunt push1 crowd>x1.2|There was a line drawn on the ground. It has moved, and so have they
Skulls on the Pauldron|P when:armoured def+2 kill>!fear.5:1|Two are real. One is a turnip, but it is a very good turnip
Tribe Behind the Shield|P matelow>rage:1,&def_up:1 fort+2|There are forty tents back there, and one of them is yours
Totem in the Gateway|b def_up:4 taunt:1 then>&atk_up:2,!taunt:2|You stick it in the mud and you stand beside it, and that is where the war is
warrior
Red Axe Hello|m x1.4 slash crit10 open>x1.15 crit>!fear:1|It is a greeting. There is a longer one, for relatives
Blood Makes It Better|P crit+3 crit>rage:1 hp%3|It is only yours. It is only a bit of yours
Counts Them on Ten Fingers|P reap%4 critdmg+10|You have got to nine. You are looking round for a tenth
The Long Shout|m x2.2 a1 slash crit20 crit>next40 then>&rage:1|It starts before the hill, and it goes on until there is nobody at the bottom of it
swordsman
Choppa, Politely|m x1.35 slash half>x1.15 steel>x1.1|They did try to teach you the thing with the wrist
Notches All Down One Side|P when:sword kill>grow2:crit:5 dmg+1|It would cut better without them. You would miss them
Father's Sword, Uncle's Handle|P when:sword critdmg+12 matefall>rage:2|They did not get along. They get along now
Six Swings, No Names|m x.5 *6 slash crit15 need:sword crit>hp3|A human gives each of his a name. You have not got the time
lancer
Boar Spear, Wrong Boar|m x1.3 r2 pierce crit12 me>x1.2|It has a crossbar on it, so that you do not end up any closer. You always end up closer
Raised on the Boar's Back|P when:pole run%4 atk%3|You fell off a lot, in the beginning. You were two
Two Hands and a Grudge|P when:pole hurt.25>next20 atk%3|You had been going to let him go. Then he said it
Pig in the Middle|m x1.7 c6 a1 pierce crit15 crit>!stun:1 crowd>x1.2|You went in at the front of them. There is not a front, now
thief
Palm Over the Whole Face|m x1.15 need:edged silence.35:1|It is about the size of a dinner plate, and it does not smell of soap
Big Feet, Soft Moss|P still>eva_up:1 critdmg+10|You walk on the outsides of them. Your grandmother showed you
Whatever Is Not Nailed Down|P gild%3 kill>coin15,sp4|You have brought something for the nails
Cuts the Tent Ropes First|m x2 need:edged slow.6:2 crit25 crit>!silence:2|They were a long time finding the way out of it. You waited at the way out
arcane
Fire, the Big Word|s x.85 +6 r5 fire full>x1.15 burn.2:2|You only know the one syllable. You say it as though it were a whole book
Scars Spell Something|P matk%4 hurt.2>mp5 hp%3|It took the shaman a fortnight. One of them is spelled wrong, and that is the one that works
Shouts at the Page|P matk%5 crit>push1|There is a rule about that, in the library. There is also a new door in the library
Red Comet Over the Camp|s x1.5 +28 r6 a2 fire crit20 stun.12:1 crit>!burn:3|All of the tribes saw it. They have all decided that it was for them
black
Pig's Blood Circle|s x.75 +7 r5 negative bleed.35:3 me>x1.2|It ought to have been a goat. You ate the goat
Ancestors Hold a Grudge|P matefall>grow4:pow:4 hp%4|There is a queue of them, and every one has got his arms folded
Curse With an Axe In It|P matk%5 curse.2>dmg25:slash|You did not altogether trust it to work by itself
Every Orc That Ever Died Here|s x1.4 +28 self a3 negative fear.3:1 grave>&rage:2|They come up shouting. They were in the middle of something
red
Hot Axe, Hot Head|m x1.2 fire mp me>x1.25|You do the one to the axe and you do the other one to yourself
War Paint That Burns|P atk%4 matk%3 start>flameblade:3|It goes on cold. Give it a minute
Magic Is Just More Hitting|P crit>mp5 atk%3 matk%3|You had it explained to you at some length. You came out with this
Both at Once, Loudly|m x2 fire mp crit20 crit>blast50:fire|There is a way of doing it that does not hurt your ears. You have never looked into it
cleric
Slaps Them Better|h x.8 +7 r1 then>~next20|It is a very large hand. They do not like to stay lying down
Prays With Both Boots On|P heal%5 atk%3 mend.3>~atk_up:1|The gods can wait, or they can keep up
Blood for Blood|P heal%5 hurt.25>&hp2 hp%3|You have got plenty. You have always had plenty
Nobody Dies Before Supper|h x.65 +18 r4 a2 then>&atk_up:2,&steady|You have counted the bowls. There are going to be that many of you
druid
Mud, Thrown Properly|s x.8 +6 r5 blunt blind.3:1 slow.2:1|There is a stone in it. There is always a stone in it
Boar on the Doorstep|P natk%5 low>rage:2 summon%6|It comes round in the mornings. You give it whatever you did not finish
Red Moon Planting|P natk%6 kill>hp4,mp3|It is an old custom. The turnips come up very big, and nobody asks
Herd Through the Village|u sum:boar:3:5 then>&next15,&stride1|There were a few of them loose. Then somebody blew a horn
seer
Throws the Knuckles|s x.75 +7 r6 blunt luck.8:1.5|They say that you will win. They have said so every single time
Eye Left Behind in Battle|P crit+4 matk%3 critted>!mark:3|It is still out there, somewhere, and it is still looking
Dreams of Winning|P matk%4 start>surecrit|You woke up with your hands up, and everyone cheering
War Told Backwards|s x1.6 +30 r7 a1 slash crit25 crit>late30|You remember how it finished. You go and tell them, one by one, how it finished
bard
Drum With a Face on It|s x.85 +6 r5 sonic atk_down.15:2 crit>!fear:1|He did use to be louder, but not by very much
Knows Three Songs|P pres%5 bless>&next10|They are all about the same hill. It was a very good hill
Stamps on Every Beat|P pres%5 near.25>!slow:1 atk%3|They have had to prop up the floor
The One About the Hill|p a4 rage:2 atk_up:3 then>&ward_pierce:2|Everybody knows it. Everybody is standing up. There is not going to be a hill
alchemist
Fermented Something|s x.85 +7 r4 acid blind.3:1 fester.2:2|It was for the wedding. They had to postpone the wedding
Drank It to See|P hp%5 cursed.3>next15 thrift%4|You are still here, so it is medicine
Stirs With the Sword|P atk%3 int+1 crit>free|It gives it a taste, and it gives the sword one too
Barrel Down the Hill|s x1.5 +30 r6 a2 fire crit15 push2|It took four of you to get it up there. It is getting down there all by itself
engineer
Lump on a Chain|m x1.2 blunt need:none sp push1 crit6 crit>!stun:1|You drew it first. The drawing was also of a lump on a chain
If It Sticks, Bigger Hammer|P dmg+1 miss>next25,acc_up:1|There is a small hammer, too. You keep the big hammer on it, so it does not blow away
Built Out of the Last One|P ign%6 foefall>sp5|It was a very good siege tower. It is a very good wagon. You are not done
Gate Knocker|s x1.5 +32 r5 l5 blunt crit20 steel>x1.35|You knock the once. Then you go and see who is at home
# ogre
martial
Sits on Them|m x1.1 blunt root.3:1 slow.3:1|There is a good deal of shouting from underneath. It gets quieter
Belly Like a Hill|P hp%7 resist:blunt:15|They hit you in it. They are still going up and down
Hungry, So Hitting|P when:unarmed blow3>hp4 atk%3|You will feel better when you have had something. So will everybody
Both Hands Over the Head|m x2.4 a1 blunt acc-8 stun.3:1 miss>next30|They look up. It takes a while to come down, but there is nowhere to go
ranger
Throws a Log|r x1.2 r5 blunt acc-5 stun.1:1|It is a kind of arrow. It is a kind of arrow with a bird's nest on it
Taller Than the Bush|P trait:highground big%5|You were hiding behind it. They were very polite about it
Finds Lunch|P acc+2 foefall>hp3,sp3|You can hear it breathing. It ought to stop doing that
Half the Wood|r x1.6 a2 blunt slow.6:2 many>x1.15|You had one under each arm, and you had one in your teeth
knight
Bump|m x1.1 blunt push1 hit.3>late15|You did not see them there. They felt you there
Door for a Shield|P when:shield def+2 cover%4 near.15>push1|There is still a knocker on it. Now and again somebody uses it
Size of the Doorway|P trait:zoc cover%5 step.35>!slow:1|You are not doing it on purpose. You are like this wherever you stand
Nobody Gets Past Dinner|m x1.6 a1 self blunt taunt1:2 root.35:1 then>def_up:3|It is behind you, in the pot, and it is nearly ready
warrior
Club, From a Tree|m x1.45 blunt acc-6 half>x1.2|It was a good tree. You asked it, first
Eats the Horse As Well|P hp%8 kill>sp8|You only wanted the rider. You had to do something with the rest
Has Not Noticed Yet|P hardy%10 hurt.15>steady|There are nine arrows in you. Somebody ought to say something
Squash|m x2.6 blunt acc-10 ign.25 big>x1.1 hit>!slow:2|There is no more to it than that. You have looked, and there is no more to it than that
swordsman
Knife, You Call It|m x1.4 slash acc-5 lone>x1.15|It was somebody's sword. It was somebody's two-handed sword
Butcher's Eye|P when:sword small%7 dmg+1|There is the shoulder, and there is the leg, and there is the bit for the dog
Reach Over the Fence|P when:sword counter%7 blow4>push1|They were quite safe where they were. They had thought about it carefully
Carving the Roast|m x.75 *3 slash bleed.5:3 half>x1.25 kill>hp12|You say a few words first. You say, who wants a leg
lancer
Spit for Turning|m x1.3 r2 pierce root.2:1 kill>hp6|It goes in at this end, and it comes out at that end, and then you want a fire
Fence Post, Sharp|P when:pole dmg+1 run%4 shove>!def_down:2|You have the rest of the fence at home
Fishes for Knights|P when:pole hit.15>pull1 ign%5|You wait till they shine, and you give it a sort of a flick
Kebab|m x1.6 l3 pierce slow.5:2 many>x1.25|You had been going to do them one at a time. You are not made of time
thief
Hand in the Window|m x1.15 blunt need:edged steal push1|It was on the second floor. You did not need to stand on anything
Everybody Heard That|P str+1 dodge>next25 eva+1|There was a crash, and there was a cat, and you have said sorry to the cat
Swallowed the Evidence|P gild%3 cursed.2>pass resist:poison:15|There was a ring, and there were some spoons. They will turn up
Takes the Whole House|m x2.2 need:edged blunt acc-6 def_down.5:2 hit>rob|You could not find the door. You have got the door now. You have got all of it
arcane
Rock, but With Magic|s x.8 +8 r5 blunt slow.25:1 miss>free|You have painted a star on it. You think that is the magic
Slow, Then Sudden|P at3>free,next15 taken%2|There is a spark, right at the back, and it is coming along, it is coming along
Book Between Two Fingers|P matk%5 still>mp4 str+1|You hold it up to the light, and you turn the page by breathing
Big Idea|s x1.7 +34 r5 a1 blunt stun.25:1 late>x1.2|You had it last Tuesday. You have been carrying it about ever since, with both arms
black
Ate a Wizard Once|s x.75 +8 r4 negative steal.25 mage>x1.2|You do still repeat, a bit
Bad Smell From the Cave|P matk%4 near.3>!fester:2 grave%2|It is mostly bones in there. Mostly
What Was in the Pot|P matk%5 killheal%7|There is a boot. There is generally a boot
Hunger With a Shadow|s x1.5 +30 r5 a1 negative steal.35 fear.3:1 kill>hp15|It gets up when you do, and it goes on ahead, and it has a bigger mouth
red
Hot Rock in a Sock|m x1.25 fire blunt mp acc-4 burn.4:2|You made the sock. You are very proud of the sock
Heavy Hand, Hot Hand|P atk%4 cast2>!burn:2 dmg+1|There is one of each. They will not have to wonder which
Forgets It Is On Fire|P resist:fire:20 matk%3 hurt.2>!burn:2|Somebody said, your sleeve. You said thank you very much
Hammer and Thunder|m x2.1 a1 lightning mp acc-6 stun.25:1 hit>sip3|You hit it first, and the noise comes after, like it does on a hill
cleric
Pats Them Flat|h x.85 +8 r1 then>~ward_blunt:2|There, you say. There. Somebody will have to help them up again
Soup for Everybody|P heal%5 mend>&hp1 healed%5|They had better not ask. It is hot, and there is a lot of it
Carries Them All Home|P heal%5 matelow>~steady,~def_up:2|There is one over each shoulder, and there is one asleep in the crook of your arm
God Is Even Bigger|h x.7 +22 self a2 then>&hp4,&fortress:1|You have looked up, and up, and you have taken off your hat
druid
Uproots a Bush|s x.8 +7 r4 blunt pierce root.25:1 slow.2:1|You are nearly sure that it was looking at you
Bear Is a Friend|P natk%4 summon%8 callfall>rage:2|You met over a fish. You are both a little bit ashamed of how it began
Naps Under the Hill|P regen%1 natk%4 still>def_up:1|There is grass on you. A sheep has been up
Wake the Big One|u sum:forest_bear:1:7:Grandfather_Bear then>&hp6,&def_up:2|You go in, and there is a lot of grumbling, and then there are two of you, and you both want breakfast
seer
Stares at It Hard|s x.75 +8 r5 blunt slow.3:1 still>x1.2|You are not reading the future. You are waiting for it
Tummy Says No|P hp%5 first+1 low>steady|It has not been wrong yet. It did not say why
Remembers One Thing|P study%5 acc+2 wis+1|It is a very good thing. You are not going to tell anybody, or there would be none left
Moon Is a Big Egg|s x1.6 +32 r7 a1 cold slow.6:2 night>x1.25|You have been trying to reach it since you were small. This time it came down
bard
Bangs Two Pots|s x.85 +7 self a1 sonic stun.1:1|They are good pots. They were full
Hums While Chewing|P pres%5 regen%1 kill>sp6|They can tell what it is by the tune. That is chicken
Big Clap|P pres%5 foefall>&next12 cast4>push1|You liked that one. Do it again
Dance the Bridge Down|s x1.4 +28 self a3 sonic slow.6:2 stun.2:1 then>&hp4|One, two, one, two, and there used to be a bridge there
alchemist
Pickle Jar, Full|s x.85 +8 r4 acid slow.3:1 acc-4|The jar is about the size of you. So are some of the pickles
Tastes All of Them|P immune:poison hp%5|That one is nice. That one is very nice. That one is the lamp oil
Big Spoon|P dot%7 thrift%4 str+1|It is a paddle, and it was an oar, and there was a boat
All the Bottles at Once|s x1.6 +32 r5 a1 poison poison.5:3 burn.5:3 hit>!stretch1|You could not remember which. You thought, better safe
engineer
Kicks It Till It Goes|m x1.25 blunt need:none sp stun.15:1 miss>ready|There is a way to do it properly. This is the other way
Fingers Too Big|P hp%5 dmg+1 low>fortress:1|You cannot do the small screws. You have got a goblin for the small screws
Lifts It Alone|P atk%4 moved2>next10 wall%4|There was going to be a crane. You did not see the point of the crane
Throws the Whole Catapult|s x1.6 +34 r7 a2 blunt acc-5 stun.2:1 slow.5:2|You had run out of stones, and you looked about, and there it was
# troll
martial
Arm Came Off, Used It|m x1.15 blunt hp.03 then>regen:2|You have another one. You will have another two, by Thursday
Bruise Goes Backwards|P regen%2 resist:fire:-10|It is purple, and it is yellow, and then it is not there, and it takes about as long as saying so
Same Arm, Twice|P when:unarmed full>next15 counter%6|It was broken the first time. That was why you stopped
Grows Back Angrier|m x2 blunt me>x1.3 then>hp8,rage:1|They had you in four pieces. They were four very cross pieces
ranger
Long Nose in the Wind|r x1.1 pierce slow.25:2 slow>x1.1|It arrives a good deal before the rest of you
Sat Under This Bridge All Week|P still>regen:1 acc+3|It has rained. You have been under the bridge. You are quite dry
Arrow Grew In|P taken%3 far.3>next15|It is part of you, now. It aches when there is going to be weather
Toll, in Arrows|r x1.7 pierce root.4:1 slow>x1.25 kill>coin40|They did not stop, and they did not pay, and the bridge is a very long one
knight
Takes It on the Chin, Grows a Chin|m x1.05 blunt @regen:3 @taunt:1|You put your face in the way. It is not a face that you are going to miss
Armour With the Arms Cut Out|P when:armoured def+2 step.3>!slow:1|They had to. You kept on coming out at a different length
Stands There and Heals|P half>def_up:2 regen%1|They can hear it. It is a sort of a creak, like a loaf
Bridge Is Shut|b fortress:2 regen:4:.05 then>!root:1|It is a small bridge. It has a very large lid
warrior
Long Arm, Longer Nails|m x1.35 slash bleed.35:3 me>x1.2|They had thought that you were over there. Most of you is over there
Meat Remembers|P hurt.2>grow2:def:4 tenacity%6|They cut you there before. It has thought about it, and it has come back thicker
Cannot Be Bothered to Dodge|P eva-5 atk%5 taken%4|It seems like a lot of trouble to go to, over an arm
Eats While Fighting|m x2.1 slash steal.4 bleed>x1.2 kill>sp10|It is only a little way from your hand to your mouth, and they were on the way
swordsman
Swings Till It Sticks|m x1.35 slash slow.2:1 miss>next25|It has gone into the wall. You have pulled out some of the wall
Loses a Finger, Loses Another|P when:sword blow4>hp6 hardy%6|You grip it a bit too far up. They come back in the night
Sword Grown Into the Wrist|P when:sword tenacity%10 counter%5|You held on to it for rather too long. There is no getting it off you, now
Head Off, Still Swinging|m x2.4 slash low.35:1.3 me>hp15|They did it very well. You are feeling about for it with the other hand
lancer
Pokes Through the Planks|m x1.25 r2 pierce root.25:1 root>x1.15|They were on the bridge. They heard somebody underneath say, that is one
Long Everything|P when:pole range+1 acc-2 ign%4|You have got a long nose, and a long arm, and a long pole. You are not in any hurry
Stuck Through, Not Bothered|P when:pole near.25>!root:1 thorns%5|They ran you through, and you thanked them, and now they cannot get their spear back
Gaff in the Dark Water|m x1.8 r3 pierce pull2 bleed.5:3 lone>x1.15|There is a hook on the end, and it is wet down there, and they were leaning over
thief
Green Hand Out of the Drain|m x1.1 need:edged root.25:1 hid>x1.3|They dropped a coin down there. Something has handed them up a different one
Leaves an Arm Behind|P low>slip3,regen:3 eva+2|They have caught you. They have caught some of you
Picks It With a Nail|P crit+2 ign%4 night%3|You bit it to the right shape. It will be the wrong shape again by supper
Comes Back for the Rest|m x2 need:edged bleed1:3 me>x1.25 hit>rob|They had chased you off. They had chased all of you off but the one hand, and it had the key
arcane
Moss Fire|s x.75 +7 r6 acid slow.25:1 fester.2:2|You will not have the other kind in the house
Old as the Bridge|P mp%5 mpregen%1 at4>empower:2|You remember when it was a ford. You remember a very nice man on a horse
Thinks at the Speed of Stone|P matk%5 every4>free,def_up:1|It comes to you in the end. It always comes to you, and then you say it out loud
The River Stops to Listen|s x1.5 +30 r6 a1 cold root.4:1 slow.5:2 still>x1.15|It has gone quite flat. There are some fish in it, looking about
black
Wart, Given Freely|s x.7 +7 r5 poison fester.35:3 atk_down.15:2|You have a great many. You will hardly notice it
Rot Will Not Take|P matk%4 resist:negative:15 cursed.25>hp4|It had a good go. It got as far as the elbow
Teeth in a Tin|P matk%5 thorns%4 kill>mp6|They are all yours. You do not like to waste them
What Lives Under a Troll|s x1.4 +30 r5 a1 negative slow.6:2 steal.25 night>x1.15|You live under the bridge. They had not thought that there would be somebody under that
red
Cold Iron, Never Hot|m x1.15 cold mp slow.3:1 slow>x1.15|You will do frost. You will do lightning, if they ask. They had better not ask about the other one
Spell in the Scar|P atk%3 matk%3 hurt.15>mp4|It closed up while there was still some in there
Heals Into a Better Grip|P blow3>regen:2 atk%3|It went back a little bit to the left. It is much more comfortable
Drowned Man's Lightning|m x1.9 lightning mp wet.5:2 wet>x1.25 then>!slow:2|You do it standing in the river, up to your chest. It does you no good at all, for a minute
cleric
Shares the Knack|h x.7 +7 r3 then>~regen:3|You put your thumb on it, and you think about how you do it
Nothing Is Gone for Good|P heal%5 matelow>~regen:2 con+1|You had a brother. You have got most of him in a sack, and he is doing very nicely
Patience Is a Prayer|P heal%5 still>&hp2 mdef+1|They sit there. It grows. You do not know why they all make such a fuss
Everything Grows Back|h x.55 +18 r5 a2 regen1:3 then>&regen:4:.06|It tickles. There, now. Count them
druid
Weed Through the Flagstone|s x.75 +7 r6 pierce root.3:1 then>!ground:brambles:2|They cannot keep it down. You have never seen why they would want to
Moss on the Left Knee|P natk%5 resist:fire:-10 healed%10|It is how you tell which way you are facing
Lie Down and Be a Hill|P natk%5 still>def_up:1,mp2|There was a picnic, once. You did not like to say
The Fen Takes It Back|s x1.3 +26 r6 a2 poison root.35:1 slow.5:2 night>x1.15|There was a road. It is only sleeping
seer
Long Memory, Short Temper|s x.75 +7 r6 blunt slow.3:1 mark>x1.2|They came over this bridge when they were six. They had a stick
Seen You Coming Since Spring|P first+1 acc+2 start>!mark:3|There is not a great deal to look at, under there, apart from the road
Counts in Rings, Like a Tree|P matk%5 at4>hp10,empower:2|You are about four hundred, or else you are a pine
Riddle, Half Remembered|s x1.5 +30 r7 silence.5:2 slow.5:2 live>!late20|They may cross if they get it right. You have forgotten what it was
bard
Gargles the Low Note|s x.8 +7 r5 sonic slow.35:2 def_down.15:2|There is some river in it, and there is a stone going round
Song With Ninety Verses|P pres%4 every3>&regen:1 momentum%2|They come back. Whichever ones you skip, they come back
Sings Under the Bridge|P pres%5 still>&mp3,&sp3|You get a very good echo. You get company, too, as a rule
Lullaby for Broken Bones|p a4 regen:4 def_up:2 then>&cleanse,&steady|You can hear them, all round the fire, going back in with little clicks
alchemist
Drop of Troll|s x.75 +7 r5 acid hp.02 slow.35:2 then>regen:2|It is green, and it is still moving, and it is trying to get back to you
Spare Kidneys|P thrift%5 hp%3 immune:poison|You sell them. You get a very good price for them, and then you get some more
Never the Same Nose|P int+1 dry>hp12 dot%5|You were mixing it, and it went off, and you have been having another go at the nose
Growing Broth|p a3 regen:4:.06 atk_up:2 then>&def_up:2|Stand back from it. It had only one leg this morning
engineer
Bridge Bolt|r x1.05 pierce root.25:1 @def_up:1|It is holding something up. It was holding something up
Fixes Itself, Fixes That|P regen%1 def+1 mended>sp5|You do not see why it cannot do it on its own. You give it a hard look
Oiled With Troll|P fresh%4 str+1 rooted%4|It squeaks if you do not, and you have always got some
Drawbridge, Dropped|s x1.4 +32 r5 l5 blunt stun.3:1 then>!slow:2|You pull out the pin, and you say, mind your heads, and you say it afterwards
# frost_giant
martial
Snow Off the Shoulders|m x1.1 cold slow.3:2 push1|You only shrugged. There had been about a ton of it up there
Weather Happens Below|P hp%5 mdef+2 resist:cold:20|There is a storm on. You can see the top of it from here
Fists Like the North|P when:unarmed dtype:cold:6 blow4>!slow:2|They are blue, and they do not get any warmer for being used
Glacier, Going Somewhere|m x1.9 a1 cold blunt slow1:2 frozen.12:1|It does not go quickly. It went through a mountain, once, not quickly
ranger
Spear of Icicle|r x1.1 r6 cold pierce frozen.06:1|You break it off the eaves. You have very high eaves
Sees Over the Pass|P far%3 trait:highground resist:cold:15|There is somebody on the other side of it, and he is lacing up his boots
Tracks Fill Up Behind You|P moved2>eva_up:1 acc+2 wade%3|You went by a minute ago, and there is not a mark on it
Avalanche, Aimed|r x1.3 a2 blunt cold slow.7:2 slow>x1.2|You shouted at the right bit of the mountain. You have to know which bit
knight
Stands in the Pass|m x1.1 cold root.15:1 @ward_pierce:1|There is a way through, either side of your boots. It is quite a wide way. Nobody uses it
Rime on the Plate|P when:armoured mdef+2 near.2>!slow:1|They put a hand on it, and then they do not have the use of the hand
Mountain Does Not Move|P rooted%6 hp%5|You were told to stay there, and you have got snow on you up to the knees
Wall of the World|b fortress:2 ward_cold:3 then>&ward_cold:3,&def_up:2|You all come round here, out of the wind. There is room
warrior
Axe the Height of a Door|m x1.4 slash cold acc-4 slow.3:1|There was a door. That is how you know
Blue Blood, Thick Blood|P hp%6 resist:cold:20 hurt.15>!slow:2|It comes out slowly. It does not see what the hurry is
Mammoth for Breakfast|P big%7 kill>hp5|You learn how to hit something that is bigger than you. There is only the one thing
Fells the Pine and the Man|m x2.3 a1 slash cold acc-6 slow.5:2 frozen.1:1|They were both standing in the same place, and you were not going to do it twice
swordsman
Sword Out of the Icefall|m x1.35 slash cold steel>x1.2|There was somebody holding it. You did ask
Slow Swing, Long Shadow|P when:sword still>next20 crit+2|It has started. They have got time to be sorry about something
Frost Down the Fuller|P when:sword dtype:cold:6 crit>!slow:2|You never wipe it. It grows a sort of a fur
Winter in One Stroke|m x2.3 cold slow1:3 slow>x1.2 low.3:1.25|It was October. It had been a mild one
lancer
Ice Pole, Fishing|m x1.25 r3 cold pierce slow.35:2 pull1|You cut a hole, and you wait. This time you have cut the hole in a wall
Knees Out of Reach|P when:pole near.25>next15 range+1|They can get at your boots. You would like them to leave your boots alone
Holds Up the Sky With It|P when:pole still>&def_up:1 resist:cold:15|You lean on it, in between, and that whole end of the sky stays where it is
Stakes Down the Storm|m x1.7 r3 a1 cold root.4:1 then>!ground:smoke:2|You got it by the tail, and you put the spear through it, and it is still going round
thief
Colder Than It Was|m x1.1 need:edged cold silence.25:1|There was a draught. That was the last thing they said, there is a draught
Quiet, for the Size of It|P eva+1 dmg+1 still/2>next15,hidden:1|You hold your breath, and you look like a cliff, and they go and shelter under you
Pockets the Size of Rooms|P gild%3 kill>coin20 str+1|There is a cart in there. There is a man, still sat on the cart
Roof Lifted, Roof Put Back|m x2.1 need:edged cold hid>x1.2 frozen.15:1 hit>rob|They had felt the stars on their face, for a moment. They thought that they had been dreaming
arcane
Says Good Morning, Snows|s x.8 +7 cone3 cold slow.3:1|You were only going to say good morning
Cold Thinks Clearly|P matk%4 dtype:cold:6 mdef+1|There is a great deal of room up here, and none of it is on fire
Runes in the Permafrost|P matk%5 resist:cold:20 at3>grow5:pow|They were cut before the ice came. The ice has been very careful with them
Sky Falls Like Glass|s x1.4 +30 r7 a2 cold slow.5:2 bleed.4:3 slow>x1.15|It had been creaking all night. You reached up, and you gave it a tap
black
Frostbite, by Name|s x.75 +7 r6 cold atk_down.3:2 slow>x1.15|You know the names of all their fingers. You are starting with the little one
Tombs Under the Snow|P matk%4 grave%3 resist:cold:15|There was an army came up here. They are all still up here, in very good order
Long Night of the Year|P matk%4 ailturns+1 night%3|It went dark on the Tuesday. It is going to be a little while
Heart Stops at the Snowline|s x1.6 +30 r6 cold slow1:3 frozen.2:1 slow>!stretch1|They get as far as that rock there, and they sit down for a minute
red
Hot Breath, Cold Hand|m x1.2 cold mp slow.3:1 mage>x1.2|They can have the one, or they can have the other. You would have the one, in their place
Hoarfrost on Both Edges|P atk%3 matk%4 cast3>nova25:cold|It rings, very faintly, when you turn it over
Snow Does Not Argue|P mdef+3 atk%4 resist:cold:15|They may say whatever they like to it. It comes down
Blizzard With an Edge|m x1.7 a1 cold mp slow.6:2 blind.3:1 many>ward_cold:2|There is somebody in it, somewhere, with a sword, and it is all the same white
cleric
Packs It in Snow|h x.8 +7 r3 then>~ward_fire:2,~def_up:1|It will go numb. Then it will not be bothering you
Huge and Gentle|P heal%5 hp%5|They would not think it. You have got a robin in there, out of the wind
Cairn for Each of Them|P heal%5 matefall>&hp5 mdef+2|You remember all of the stones. You go round, in the summer, and you say good morning
Shelter of the Great Hand|h x.65 +20 self a2 then>&ward_cold:3,&shield:1|You put it down over the top of them, and it goes dark, and they cannot hear the wind
druid
Hail, Big as Eggs|s x.55 +5 *2 r6 blunt cold slow.25:1|You have eaten that sort of egg. You know the size
White Bear, White Hill|P natk%4 summon%8 resist:cold:20|There is one of those out there. They had better not guess which
Spring Can Wait|P natk%5 every4>nova30:cold|It has been round twice, and knocked, and you have not answered
The Glacier's Children|u sum:tide_spirit:1:6 then>&ward_cold:2,!slow:2|It calves, in the warm weather. They are quite small, to begin with. They are the size of a church
seer
Star Seen From the Summit|s x.75 +7 r8 cold slow.25:2|You are a good deal nearer to it, up here. It has got a face
Reads the Cloud From Above|P matk%4 trait:highground foecast.25>ward_cold:1|They have only ever seen the undersides of them. They say something quite different on top
A Thousand Winters, All Alike|P mdef+3 study%4|This one is the same as the one with the wolves. It gets colder, now, and then somebody knocks
Aurora Comes Down to Look|s x1.6 +30 r8 a1 cold blind.4:2 slow>x1.2 then>&mdef_up:2|It is green, and it is very quiet, and it has bent right down over the lot of you
bard
Wind Across the Peak|s x.8 +7 r6 cold slow.3:1 atk_down.2:2|You put your mouth to a mountain, and you blow across the top
Voice Like an Ice Shelf|P pres%5 cast4>!slow:2 dmg+1|It is mostly too low to hear. Their cups hear it
Sagas Take All Winter|P pres%5 at4>&atk_up:3|You have got to the grandfather. The man in the title is not born until March
Ballad of the First Snow|p a4 ward_cold:4 mdef_up:3 then>!slow:2,&hp4|Everybody has gone very quiet. There is some on your eyelashes
alchemist
Bottle of January|s x.8 +8 r5 cold slow.45:2 wet>x1.3|You drew the cork, and the pond went off like a gun
Keeps for Centuries|P thrift%5 resist:cold:20 dot%4|It is all in the ice, on the left, with a stick to say what it is
Distilled From an Avalanche|P int+1 dtype:cold:6 ailturns+1|You get about a thimbleful, from one of the big ones
Deep Freeze|s x1.4 +30 r5 a2 cold slow1:2 frozen.15:1 wet>x1.2|You could skate on it. You could skate on them
engineer
Snow Cannon|s x.8 +7 r6 cold blind.25:1 slow.25:1|It was to keep the children amused. You have large children
Works in the Cold|P resist:cold:25 at3>def_up:2 atk%4|Everybody else's has got grease in it, and the grease has gone solid
Bearings of Black Ice|P ign%5 fresh%4 resist:cold:15|There is nothing to wear out. You top it up out of the gutter
Dam Lets Go|s x1.4 +32 r6 l6 cold wet1:2 push1 slow.4:2|You had been holding it up since the autumn, with your back. You stood up
`;
