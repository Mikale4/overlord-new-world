// What a minotaur, a beastman, a bafolk and a birdman learn in the sixteen base classes that nobody else does
// (data/racekits.js): four lines to a class, its first skill, its first passive, its later passive and its great skill.
export default `
# minotaur
martial
Horns Low, Eyes Up|m x1.1 pierce run>x1.25 crit6|They were watching your hands. You have not used your hands
Neck Like a Gatepost|P tenacity%10 critted>next25 def+1|They got you by the horns. Everybody gets you by the horns. It is never the end of it
Paws the Ground|P when:unarmed still>next20 run%4|Twice with the left, and twice with the right. It is only manners to let them know
Red Rag|m x2.1 c6 a1 pierce stun.25:1 run>x1.2|It was not the colour. It was the waving
ranger
Cornered It Somewhere|r x1.1 lone>x1.2 slow.2:1|You left it, and you left it again, and you were standing at the end when it got there
Never Lost Yet|P acc+3 mdef+2 first+1|You were blindfolded, once, and turned round. You were home before they were
Every Path Comes Back Here|P crit+3 moved3>acc_up:1,eva_up:1|You go off the other way, and you wait, and here they are
String Cut|r x1.9 pierce slow.5:2 lone>x1.3 then>!mark:2|They had tied one end of it to the door. It was very clever. You ate it
knight
Brow to the Shield|m x1.05 blunt need:shield stun.12:1 then>def_up:1|You lean on yours, and you lean on theirs, and somebody's arm goes
Ring in the Nose|P when:armoured def+2 tenacity%10|It is gold. Nobody has ever led you anywhere by it
Bull at the Gate|P run%3 step.3>push1 def+1|It is a saying, where you come from. It is also a job
Centre of the Maze|m x1.6 a2 self blunt taunt1:2 slow.5:2 crowd>def_up:3|There is only the one way in. There is you
warrior
Great Axe, Small Doorway|m x1.4 slash push1 crowd>x1.15|You took the doorway as well. You will be wanting a bigger one, anyhow
Hide Turns the Edge|P resist:slash:15 hp%5|It makes very good boots. They are welcome to come and ask for some
Sees Red|P atk%4 hurt.2>grow3:atk:4|It comes up from the bottom, like a tide, and then it is all the way up
Through the Wall and the Next Wall|m x2.2 c7 blunt stun.3:1 run>x1.15 miss>stride3|There is a man-shaped hole. There is a you-shaped hole. They do not match for size
swordsman
Hooks It on a Horn|m x1.3 slash def_down.25:2 steel>!atk_down:2|Yours is locked with theirs, and you have still got two points left over
Bronze, Older Than Iron|P when:sword crit+3 mdef+2 blow4>!slow:1|It is green, down in the corners. It has been in the family since there was a family
Turns With the Passage|P when:sword eva+3 at2>next20|Left, and left, and right. They walked straight into the bit where you swing it
Slaughter at the Ring|m x2.2 slash need:sword bleed.6:3 lone>x1.25|There is sand on the floor, and people sat all the way round. You bow to the gentleman
lancer
Third Horn|m x1.3 r2 pierce run>x1.2|You were born with the two. You had to have the other one made
Yoke Across the Shoulders|P when:pole ign%5 str+1|You used to pull a plough. You still do the furrows very straight
Tosses Its Head|P when:pole hit.2>push1 crit+3|It goes up, and it goes over, and it lands a good way behind
Stampede of One|m x1.6 l6 pierce slow.4:2 push1 run>x1.25|There is a good deal of dust, and it is only you, coming out of the other side of it
thief
Knows a Way Round|m x1.05 need:edged behind crit8 then>eva_up:1|You went off down the passage. You came up from behind, down the same passage
Hooves in Felt|P eva+2 crit+3 moved4>next10|It is a dainty sort of a trot. You practise it when there is nobody in
Third Left, Second Right|P first+1 dodge>stride2|There is a vault at the end of it. There is always a vault at the end of it
Lost Them in the Cellars|m x1.9 need:edged silence.5:2 root.3:1 lone>x1.3|You had held the door for them. You had said, after you
arcane
Labyrinth, Page One|s x.75 +7 r6 slow.4:2 slow>x1.2|You read to the end of the line, and it is the start of the line
Horns Hum|P matk%4 foecast.3>mp4 tenacity%5|They do it when there is magic about. It makes your teeth itch
Mind With Corridors|P matk%4 mdef+3 cursed.3>!slow:2|They got in without any trouble. It has been two days, and they are asking for water
Walls Where There Were None|s x1.4 +28 r7 a1 blunt root.5:2 slow.5:2 then>!ground:smoke:2|It goes up all round them, and there is a roof on it, and there is something in there breathing
black
Tribute, Seven and Seven|s x.75 +7 r6 negative mark.35:2 lone>x1.15|It comes on a boat, with a black sail. You have always thought that it was a bit much
Lowing in the Dark|P matk%4 night%4 near.25>!fear:1|It is nothing. It is a cow. It is on this side of the door, and it is standing up
Bone Heap at the Middle|P matk%5 foefall>mp5 lone%3|You have never tidied. It would only be to do again in nine years
No Way Out of It|s x1.5 +30 r6 a1 negative root.5:1 mdef_down.5:3 root>x1.2|They have still got the string. They are holding both of the ends
red
Snorts Sparks|m x1.15 fire mp burn.2:2 run>mp4|Down one side, and then down the other one, and somebody ought to move the hay
Bull-Leaper's Trick|P eva+2 atk%3 matk%3 dodge>free|You used to watch them do it. They were not expecting you to have been watching
Horn of Iron, Horn of Flame|P atk%4 matk%4 full>next10|You did the left one first, to see if it would hurt
Charge Lit at Both Ends|m x1.8 c6 fire mp burn.6:3 run>x1.2 then>eva_up:2|You had tied a torch to each of them. It lights the way, and then it lights the other fellow
cleric
Milk and Honey|h x.75 +8 r3 regen:2 mdef_up:2|There is plenty. You would rather not go into where the milk is from
Broad Back, Bowed Head|P heal%5 hp%5 mended>&hp1|You will carry the lot of them up the steps, if somebody will hold the door
Sacred Cow, Somewhat|P heal%5 mdef+3 start>&bless:2|They put flowers on you, in the spring. You go along with it
Altar in the Labyrinth|h x.6 +20 r5 a2 cleanse then>&mindward:3|You have to be lost before you can get there. They are always so pleased to see it
druid
Meadow Bites Back|s x.8 +6 r6 slash bleed.25:3 slow.15:2 root>x1.25|You have been eating it for years. It owed you a favour
Third Stomach Has an Idea|P natk%4 healed%10 every3>mp5|You have had that thought already, this morning. It is coming round again
Herd Is Never Far|P natk%4 pack%3 summon%7|You cannot see them. You can hear them, all together, not being worried
Bull of the Green Hill|u sum:spirit_stag:1:6:Green_Bull then>&atk_up:2,!fear.4:1|He belongs to nobody. He has a very small bird on him, and he is careful of it
seer
Counts the Turnings|s x.75 +7 r7 root.25:1 mark>x1.2|It is left at the fountain. They are going to go right. They all go right at the fountain
One Eye on Each Side|P acc+3 immune:blind miss>acc_up:2|You can see them, and you can see their friend, and you cannot see the end of your own nose
The Maze Is a Map|P matk%5 first+1 step.3>!slow:1|You looked down at it, one night, from a long way up. It was a face
Where All of the Roads Meet|s x1.4 +28 r8 a1 root1:1 mark.6:3 pack>x1.2|They went five different ways, and here they are. Nobody is speaking to anybody
bard
Bellows at the Back Row|s x.85 +7 cone2 sonic push1|There is a word in it. There was a word in it
Hoof on the Flagstones|P pres%5 moved3>&sp3 str+1|You are not dancing. You are going from there to there, with emphasis
Seven Bells on a Collar|P pres%5 every2>&acc_up:1|You had them taken off, and you could not sleep. It was much too quiet
Hymn of the Deep Passage|p a4 def_up:3 ward_blunt:3 then>&mindward:2|It has gone all the way down, and it has turned round at the end, and here it is again
alchemist
Fermented Grass|s x.75 +7 r5 poison sleep.12:1 slow.35:2|It has been through four stomachs. You had better not, if you have only got the one
Four Stomachs|P resist:poison:30 healed%10 mended>sp6|There is always one of them that can manage
Salt Lick, Improved|P thrift%5 mended>next20 int+1|There is something in it. You keep going back to see if you can tell what
Bull's Blood and Quicklime|s x1.5 +32 r6 a1 acid def_down.6:3 blind.35:2 run>free|It is what they built the walls with. It has remembered that it used to be cross
engineer
Architect's Little Joke|s x.8 +6 r5 blunt stun.12:1 lone>x1.15|It looks like a floor. It has a very small hinge
Draws It From Memory|P int+1 acc+2 still>ready|You have not got any plans. You walked down it once
Load-Bearing Shoulders|P hp%5 def+2 matelow>&shield:1|You had better not sneeze until they have got the beam in
Moving Walls|s x1.3 +30 r6 l5 blunt root.4:1 push2 then>&def_up:2|It is quite slow. It has got two sides to it, and they are both coming in
# beastman
martial
Swats It|m x1.15 slash clean>x1.1 bleed.2:2|You had not even stood up
Pads, Then Claws|P when:unarmed crit+3 full>next10|They are very soft. They have got a sort of a lining to them
Lands on All Fours|P eva+3 trait:slippery hurt.2>acc_up:2|They threw you quite a long way. You have looked back at them, over your shoulder
Forty Seconds of Tiger|m x.55 *5 slash crit15 bleed>x1.25 kill>stride3|There is a good deal of tail in it, and then there is some washing
ranger
Watches the Slow One|r x1.1 half>x1.2 slow.15:1|You are not looking at the herd. There is one at the edge of it that has stopped to scratch
Tail Flick|P still>acc_up:1 crit+3|The rest of you has not moved for an hour. It gives you away, or it would, if they knew
Grass Is the Right Colour|P opener%6 still>eva_up:1 acc+2|You went and stood in it, and they said, where has that tiger gone
Pride Closes In|r x1.6 crit20 pack>x1.25 hit>&atk_up:2|You made a bit of a noise, over here, and they all looked. That is all you had to do
knight
Paw on the Rim|m x1.1 slash hit>pull1 @guard:1|You hook it down, about so far, and you look over the top at them
Mane Like a Gorget|P when:armoured critted>def_up:2 crit+2|They always go for the throat. There is about a foot of hair to get through first
King of the Dry Hills|P proud%7 inspire%3|You had not claimed it. You had lain down on it
Roar Across the Shieldwall|d self a3 fear.35:1 atk_down.6:3 then>&atk_up:2,empower:1|There is a gap in it now. Several of them have remembered something that they left at home
warrior
Bites First|m x1.35 pierce bleed.4:3 open>x1.2|There is a time for the axe. It is a little bit after this
Big Cat, Bad Mood|P atk%4 crowd%4|There was a stick through the bars. There are not any bars
Gorges, Then Fasts|P killheal%8 kill>next20|You will not want anything until Friday. It is a very good deal of soldier
Tears It Down by the Throat|m x2.2 pierce crit20 bleed1:3 low.4:1.25|You go up its back, and there is only the one place to hold on
swordsman
Claw Lent to the Blade|m x.65 *2 slash need:sword hit.3>!bleed:2|There are four lines on him. You only cut the one of them with the sword
Plays With It|P when:sword crit+3 blow3>!def_down:2|You let it get as far as the skirting board
Whiskers Know the Width|P when:sword eva+3 crit>acc_up:2|You can get through anything that you can get your face through
Yellow Eyes, White Steel|m x2.2 slash crit25 hid>x1.3 crit>!fear:1|You had thought that they were lamps. They were coming along rather too low down for lamps
lancer
Pole-Vault|m x1.2 c5 pierce run>x1.2|You do not run at it. You go up it, and you go over it
Leaps the Line|P when:pole move+1 moved3>acc_up:1|They had their spears all pointing the same way, and you were in the row behind
Hunts Standing Up|P when:pole crit+3 kill>stride2|Your grandmother did it on all fours. She does not say anything. She sighs
Falls on Them Out of the Sun|m x2 r5 behind pierce crit15 clean>x1.2 then>!bleed:3|There was a rock up there, with a bit of a shelf to it. It had seemed like a nice warm rock
thief
Quick Paw Through the Gap|m x1.05 need:edged steal crit>slip2|It was a slot for letters. You have the letters. You have a finger
Has to Know What Is in the Box|P crit+3 first+1 miss>next20|There is a box, and it is shut
Nine of Them|P low>steady,eva_up:2 crit+2|You have been counting. You would sooner not say what you are up to
Cat Burglar, Large|m x1.7 need:edged behind slow.6:2 then>ready|You went along the top of the wall. You knocked down the one pot, on purpose, looking straight at him
arcane
Bats the Spark About|s x.55 +4 *2 r6 lightning clean>x1.1|It is only small. It keeps on getting away from you, under things
Sits on the Book|P mp%5 int+1 still>mp3|You have not read it. You are warm, and it is warm, and nobody else is reading it either
Bored Now|P matk%5 swing%4|You were fascinated by it. You have seen another one
Sun Through the Long Grass|s x1.4 +28 r7 a2 fire crit15 blind.35:1 clean>free|It is noon, and there is not a tree. Something has got up, and it has yawned
black
Black Cat, Crossing|s x.7 +7 r6 negative blind.2:1 crit>!mark:2|They saw you go by. They saw you go by the other way
Eats the Heart for Luck|P matk%4 kill>surecrit|It does work. It works so well that they have asked you not to do it at table
Drags It Up a Tree|P matk%5 summon%6 kill>eva_up:2|It will keep, up there. There are three already
Plague of Yellow Eyes|s x1.4 +28 self a3 negative fear.35:1 bleed.4:3 night>x1.2|There were two of them, just outside the light. You have lit another lamp, and that was a mistake
red
Claws of the Dry Storm|m x1.15 lightning mp crit>mp4 bleed.2:2|You stroked it the wrong way. Everybody in the tent has got their hair up
Hunts With the Lights Off|P night%4 atk%3 matk%3|They came in with the torches, and you put out the torches
Pounce, Then Page Nine|P moved3>next12,mp3 matk%3|You did the first part so well that they were not there for the rest of it
Lion in the Fire|m x.8 *3 fire mp crit15 burn>x1.2|It has a shake of the head, and the sparks go everywhere, and then it comes over
cleric
Licks It Clean|h x.75 +8 r1 cleanse then>~acc_up:2|It is quite rough. You are not to move
Nobody Touches the Cubs|P heal%5 mate.25>next15 atk%2|They can climb all over you. You have only to open the one eye
Lies Across Their Feet|P heal%5 still>&def_up:1 resist:cold:10|You weigh as much as a pony. They cannot feel anything below the knee, and they do not like to say
Purr, Very Large|h x.6 +18 self a3 then>&regen:2,&mindward:2|It is in the floor. The cups are walking along the shelf
druid
Thorn From the Savanna|s x.8 +6 r7 pierce bleed.2:2 bleed>x1.15|There is one in your own foot. You have been meaning to ask somebody
Belongs to the Heat|P natk%4 resist:fire:15 full>mp3|It is too hot to do anything. You are doing it
Scratches the Bark|P natk%5 at2>&next15|It is as high as you can reach, and then a bit more. It says who lives here
Ghost of the Long Grass|u sum:dire_wolf:2:5:Grass_Tiger then>eva_up:3,&stride2|There is one of them that you can see. That is how it is done
seer
Stares at Nothing|s x.75 +7 r7 fear.15:1 still>x1.1|It is in that corner. It has been there since Tuesday. No, you go on, it does not mind
Ears Turn First|P eva+2 acc+2 foecast.25>next15|One of them has gone round. The other one is still listening to you
Third Lid of the Eye|P mdef+3 matk%2 immune:blind|You are asleep. You can see them through it
Slow Blink of the Sphinx|s x1.5 +28 r7 charm.2:1 silence.45:2 lone>x1.25|They have worked out the answer. They have gone quite white
bard
Yowls on the Wall|s x.8 +6 r6 sonic atk_down.25:2 night>mp3|Somebody has thrown a boot. It is a good boot. You will go on until you have got the pair
Struts|P pres%5 eva+2 crit>&next10|You had fallen off it. You had meant to
Drums With the Tail|P pres%5 still>&next10|It is hollow, that log. Something has moved out
Song of the Dragon Kingdom's Gates|p a4 atk_up:3 haste:1 then>&hp5|They have doors there as high as a house. They have scratches on them as high as the doors
alchemist
Cat Among the Bottles|s x.8 +7 r5 acid luck.8:1.5|You put out a paw, and you moved it along a bit. You looked at them. You moved it along a bit more
Will Not Take the Pill|P resist:poison:20 eva+2 foemend>next15|They had it in a bit of cheese. You have eaten the cheese
Musk and Pepper|P ail%6 step.3>!blind:1 int+1|It tells everybody whose laboratory it is
Catnip, Refined|p a3 haste:2 atk_up:2 then>&eva_up:2,&rage:1|It has gone very quiet. Now they are all running up the curtains
engineer
Dangles It|s x.75 +6 r5 hit>pull1 mark.3:2|It is a feather, on a string, on a stick. It works on nearly everybody
Pushes It Off the Bench|P crit+3 miss>ready|It wanted testing. It did not pass
Fits Through There|P eva+3 ign%5 low>slip3|You are liquid, at a pinch. Your shoulders disagree, and you do not listen to them
Pit With a Goat In It|s x1.4 +32 r6 a1 pierce root.6:1 bleed.5:3 clean>x1.2|Everybody looks at the goat. The goat is looking at the leaves, over there, by your foot
# bafolk
martial
Butts In|m x1.1 blunt push1 open>x1.4|Nobody had asked you anything
Skull Made for It|P def+1 near.2>dmg25:blunt tenacity%8|There is a gap behind the front of it. You have had a coin in there since you were a kid
Stands on a Pebble|P when:unarmed eva+3 rooted%5|All four corners of you, on something the size of an egg. They keep on waiting
Down From the Crag|m x2 c6 blunt stun.35:1 run>next25 hit>push1|You were up there on a bit that was not there. You have come down
ranger
Shot From a Ledge|r x1.1 acc4 still>!slow:1|There is not a ledge. There is a line, where the rock is a slightly different colour
Yellow, Sideways, Everywhere|P acc+2 eva+2 far.2>acc_up:1|They have got a slot in them, like a money box. You can see your own tail with it
Goes Straight Up|P trait:highground crit+3 move+1|They had to go round by the road. They have been three hours
Rockfall, With Horns|r x1.2 a2 blunt slow.4:2 stun.12:1 still>x1.2|There were some goats up there, and then there were some stones, and there were still some goats
knight
Holds the Bridge, Awkwardly|m x1.05 blunt push1 then>steady|There was another one of you coming the other way. It has been two days
Fleece Under the Mail|P when:armoured resist:cold:20 def+1 mdef+1|You do not rattle. You do smell, in the wet
Will Not, Thank You|P tenacity%14 hurt.15>steady|They have tried pushing. They have tried pulling. They have tried a carrot
Goat on the Hill Will Not Be Moved|b fortress:2 then>!taunt:2,&def_up:1|They have sent for a man with a rope
warrior
Fierce, Close Up|m x1.35 blunt half>x1.2 def_down.15:2|It is the eyes. It is mainly the eyes, and then it is mainly the forehead
Eats the Haft As Well|P healed%8 foefall>sp6|It was ash. You have had better ash. You finished it
Hill Tribe Grudge|P duel%6 hurt.2>!mark:2|It was over a wall. There is not a wall there now. There is not much of anything
Horns of the Abelion|m x2.1 a1 blunt push2 crowd>x1.15 many>rage:1|You went round in a circle, with your head down. There is a clear space, and there is you
swordsman
Hacks at the Hedge|m x1.3 slash bleed.25:3 hit.25>next20|You were not after him. He was in the hedge
Two Curves and a Straight|P when:sword def+1 counter.4>next15|They have got your sword covered. That is one of the three
Cud and Consideration|P when:sword still>sp5 acc+4|You chew on it. You come round to the same opinion
Beard to Beard|m x2.1 slash need:sword lone>!def_down:3,!taunt:1|You put your brow against his, and you both push, and you are the one that has still got a knife
lancer
Prods Downhill|m x1.25 r2 pierce push1 still>x1.1|They have a long way to go, down there, once they have started
Sure Foot, Long Haft|P when:pole trait:highground acc+4|It is as good as a fifth leg. You only had the two to begin with
Leaps From Point to Point|P when:pole moved3>eva_up:2 crit+2|There were eleven of them stuck in the ground, and you never touched the ground
Skewered at the Cliff's Edge|m x1.9 r3 pierce push2 slow.4:2 hit>!def_down:2|There is a very nice view. You gave them all of the time you could to look at it
thief
Through the Smallest Gap|m x1.05 need:edged crit8 then>slip1|You got your head through it. You will think about the rest of you on the way out
Up on the Roof Again|P trait:highground eva+2 kill>eva_up:2|Nobody knows how. There is not a ladder. You are looking down the chimney
Ate the Warrant|P gild%2 cursed.25>hp5|It had a seal on it, and a ribbon. The ribbon was the best part
Horns Out of the Chimney|m x1.9 need:edged blunt stun.3:1 hid>push3 kill>coin40|The children had been told that somebody would be coming. They had been told different
arcane
Strikes the Flint|s x.8 +7 r5 fire blunt stun.08:1|It is not the flint that you strike it with
Reads It, Then Eats It|P mp%5 kill>mp6 healed%6|It is all in there. It is just not in there in order
Contrary|P matk%5 cursed.3>cleanse,mp2|They told you that it could not be done like that. You had not been going to
Spell of the Seven Ledges|s x.65 +11 *3 r7 blunt slow.3:2 push1|It goes down from the one to the next one, and at every one of them it gets a bit bigger
black
Old Goat, Black Candle|s x.75 +7 r6 negative silence.15:1 atk_down.15:2 night>x1.15|They draw you standing up in the middle of the ring. You had only come to see what there was to eat
Horned Shadow on the Wall|P matk%4 start>!fear.4:1|It is only you, and a lamp. It was only you and a lamp
Scapegoat|P matk%4 mate.2>pass hp%3|They put all of it on you, and they send you out into the hills. You come back, that is all
Sabbath on the Bare Hill|s x1.3 +28 self a3 negative mdef_down.5:3 silence.3:1 night>&empower:2|You had better take off your boots. There is dancing first
red
Head Down, Spell Up|m x1.15 blunt mp push1 mdef_down.2:2|You had it balanced on there the whole way
Chews the Wand|P matk%4 cast4>mp4|There were twelve inches of it. You have had some of the best work out of what was left
Static in the Fleece|P mdef+2 matk%3 hurt.2>dmg25:lightning|You ought not to have rubbed up against that. They ought not to have, either
Peak With Its Own Weather|m x1.8 a1 lightning mp push1 slow.4:2 then>mdef_up:3|You are standing on the top of it, on one leg, holding a sword up. It is as if you wanted it to
cleric
Warm Milk, No Questions|h x.75 +8 r4 then>~steady|It is a bit strong. It will stick to your ribs
Woolly Congregation|P heal%5 mdef+2 every4>&ward_cold:2|They are all facing the same way. They are all chewing. It is very restful
Finds the Strays|P heal%5 matelow>swap|There was one missing, when you came to count. You went back up for it in the dark
Fold Yourself In|h x.65 +18 r5 a2 then>&mdef_up:2,&ward_cold:2|There is a wall round it, and a gate, and you are lying across the gate
druid
Bramble? Lovely|s x.8 +6 r6 pierce bleed.25:2 then>hp2|It has gone in one end of you. It is coming out at the end that you are pointing with
Crops the Hill Bare|P natk%4 healed%8 foefall>hp3|There was a wood here. You have been here about a fortnight
Mountain Weather Sense|P natk%4 first+1 resist:lightning:15|You lay down at noon, for no reason, on a fine day. They ought to have got the washing in
Scree Dance|s x1.3 +26 r6 a2 blunt slow1:2 stun.1:1 then>&stride2|You go across the top, on your toes, and all of it goes along with you
seer
Rolls One Eye|s x.75 +7 r7 slow.2:1 blind.2:1|They were trying to look you in the face. There are two sides to that
What the Goats Ran From|P eva+2 first+1 near.2>eva_up:1|They all put up their heads. Then there were not any goats
Entrails, but Not Mine|P matk%4 mdef+2 foefall>&mdef_up:1|There is a lot of that sort of thing goes on in the hills. You are glad to be on this side of it
Horned Constellation|s x1.5 +28 r8 a1 blunt push2 stun.15:1 night>x1.2|It has been up there with its head down for ever so long. It was only waiting for you to say
bard
Bleats at a Bad Moment|s x.8 +6 r6 sonic silence.15:1 hit.4>strip|They had got to the quiet part
Bell Round the Neck|P pres%4 mdef+2 step.3>&eva_up:1|The rest of them know where you are. So does everybody
Skin Drum, Distant Cousin|P pres%5 matefall>&atk_up:2|You do not say who it was. You play it very nicely
Reel on the Knife-Edge|p a4 eva_up:4 acc_up:3 then>&steady,&stride2|There is a drop on the one side, and there is a drop on the other, and it goes at a fair lick
alchemist
Curdled|s x.8 +7 r5 acid atk_down.3:2 clean>!fester:2|It was milk on Monday
Stomach Like a Tinker's Bag|P immune:poison thrift%4 cursed.2>sp5|You have had the label. You have had the cork. You are looking at the bottle
Cheese of the Ninth Year|P dot%7 hp%3 mended>def_up:1|It has got a rind on it, and the rind has got an opinion
Lanolin and Lye|s x1.2 +28 r6 a2 acid slow.6:2 def_down.4:2 slow>push1|You cannot get up in it. You get to your knees, and there you go again
engineer
Weight on a Rope|s x.8 +6 r5 blunt push1 def_down.2:2|It is a stone, up a cliff, with a goat on the end of it to say when
Path Where There Is None|P move+1 step.25>push1|You only need the peg, and the next peg. You do not need the last one again
Gnaws the Belt Drive|P ign%5 kill>ready healed%5|You said that you were testing the tension
Hill Fort, Folding|p a3 def_up:3 ward_pierce:2 then>push1,&steady|It goes on four backs. It is up before they have finished laughing at it
# birdman
martial
Heel From Above|m x1.1 blunt crit8 run>x1.15|You had gone up a bit. You had gone up about ten feet
Hollow, So Quick|P when:unarmed eva+3 resist:blunt:-10 dodge>next20|A cup of tea would bend you. It has to be a very quick cup of tea
Wing Across the Eyes|P blow3>!blind:1 acc+2 run%3|It is only feathers. There are nine feet of them
Stoops Like a Falcon|m x2.2 c7 pierce crit15 run>x1.25 then>slip3|There was a dot. It was a very small dot, for about a second
ranger
Feather on the Arrow, Mine|r x1.1 r10 acc6|You match them. It is a vanity
Eye That Reads a Coin at a Mile|P acc+3 far%3 curse.25>!mark:2|It is heads. It is from the old king's time, and it has been in somebody's mouth
Shoots on the Turn|P moved2>acc_up:1 crit+3 run%3|You are on your side, with one wing up. It is quite a comfortable way to be
Sun at My Back|r x2 r10 crit20 blind.3:1 clean>x1.2|They look up. Everybody looks up, and that is where it is
knight
Drops the Shield on Them|m x1.05 r3 blunt need:shield delay.15|It was above them, and then it was on them. You will come down for it in a minute
Plate of Hammered Tin|P when:armoured eva+3 def+1|You had it made so that you could lift it. You could post it
Watch From the Rafters|P mate.25>stride2 trait:highground|There is always one of you up there, with your head under your arm, and one eye open
Wings Over All of Them|p a3 eva_up:3 def_up:2 then>&ward_fire:2,&mindward:2|It goes dark, underneath, and it smells of dust and of warm feathers
warrior
Talon and Axe|m x.7 *2 slash crit8 clean>!bleed:2|You are holding on with the one, and you are hitting it with the other
Lifts Off Mid-Swing|P moved3>acc_up:1 atk%2 move+1|They ducked. You had not been going that way
Peck Order|P big%4 small%4 crit+2|You know where you come in it. You know where they come in it, too
Carries It Up, Lets It Go|m x2.2 blunt stun.3:1 lone>x1.2 then>steady,slip2|You get a very good view of the town from there. You would like them to have it too
swordsman
Pinion Cut|m x1.25 slash crit8 hit.3>!slow:1|You know just where it is, on the back of the shoulder. You have got one
Sword No Heavier Than a Reed|P when:sword crit+2 crit>slip2 fresh%3|It is not much of a sword. It is a very great deal of wind
Perches on the Hilt|P when:sword acc+4 kill>stride3|You leave it stuck in, and you stand on it, and you have a look round for the next one
Heron, Standing, Struck|m x2.2 slash crit20 still>x1.3 need:sword|You had been on that one leg since the morning. They had begun to think that you were a gatepost
lancer
Drops With the Point Down|m x1.2 r4 pierce crit8 clean>x1.1|They had a wall. You had a look at it, from up here
Folds Up and Falls|P when:pole trait:highground opener%8|It is the letting go that takes the practice
Kestrel Hangs There|P when:pole still>surecrit acc+2|You are not going anywhere. You are flapping rather a lot to do it
Lance Out of a Clear Sky|m x2.1 r5 behind pierce crit15 stun.2:1 then>eva_up:2|There was not a cloud. They will tell you so. There was not a single cloud
thief
Magpie|m x1.05 need:edged steal crit6 kill>coin25|It was shiny. You have not got anything more to say about it
In by the Skylight|P trait:highground opener%5 gild%2|Everybody puts bars on the windows. Nobody has ever thought to look up
Nest Lined With Silver|P gild%3 moved3>eva_up:1|There are spoons, mostly. There is a very good tiara, for sitting on
Gone Over the Rooftops|m x1.9 need:edged crit20 kill>again then>slip3|They have got the whole street blocked off. They have got both of the ends of it
arcane
Down on the Wind|s x.75 +7 r8 slash blind.2:1|You shake one loose, and you say the word to it, and off it goes
Quill From the Left Wing|P matk%4 int+1 first+1|You have never had to buy one. It hurts, a bit, for the good ones
Thinner Air Up Here|P matk%4 mpregen%1 far.25>mp4|You do your best work above the clouds. Your ink does freeze
Jet Stream|s x1.4 +28 l8 r8 slash push2 blind.3:1 many>stride3|There is a river up there. It is made of nothing, and it is going at about the speed of a scream
black
Carrion Bird|s x.75 +7 r7 negative bleed.25:3 half>x1.2|You have not done anything. You have only landed near him, and hopped a bit closer
One for Sorrow|P matk%4 at2>!mark:2,!atk_down:2 ail%4|Two for joy. There is only ever the one of you
Circles Over the Field|P matk%4 foefall>mp3 grave%3|It is nothing personal. You start going round, and then sooner or later you come down
Murder of Them|s x.55 +11 *3 r7 a1 pierce blind.3:1 grave>x1.2|They had been sitting along the roof. Somebody dropped a crust
red
Lightning Knows a Kite|m x1.15 lightning mp crit8 crit>mp5|It would like to come down. You are on its way
Two Wings, Two Trades|P atk%3 matk%3 moved3>empower:1|You bank to the left for the one, and to the right for the other
Thermals|P resist:fire:15 matk%3 atk%3 moved3>mp3|You lit it. You are going round and round over the top of it, getting higher
Firebird, Just for a Moment|m x1.8 fire mp crit20 burn.6:3 then>slip3|You will have to grow all of those again. It was worth it
cleric
Down Pillow|h x.75 +8 r5 then>~eva_up:2|You had been keeping it for the nest. They look as if they could do with it
Sings Before It Is Light|P heal%5 start>&regen:2|You cannot help it. There is a sort of a grey line, over there, and up you go
Brings It in the Beak|P heal%5 mend.35>stride3 move+1|You have been back and forth since dawn. Somebody has always got their mouth open
Under the Mother's Wing|h x.65 +18 self a3 then>&eva_up:3,&mindward:2|There is room for four more. Budge up
druid
Seed Dropped From the Air|s x.8 +6 r8 blunt root.2:1 crit6|It has got a bit of your breakfast on it. It will come up very well
Knows When to Go South|P natk%4 resist:cold:-10 first+1|You have got a pain in the shoulder, and it says Thursday
Flock Turns as One|P natk%4 summon%8 dodge>&eva_up:1|Nobody gave the word. Nobody ever gives the word
Every Hawk on the Mountain|u sum:hunting_hawk:3:6 then>&acc_up:3,!mark:2|You only whistled for the one. The rest of them wanted to see what it was about
seer
Sees It From Up There|s x.75 +7 r9 mark.3:2 acc6|They are going round the wall to the left. They are just about to meet their friend, going round to the right
Head Goes Right Round|P acc+3 mdef+2 miss>acc_up:2|You were facing the other way. You still are
Augur's Own Self|P matk%5 at3>&bless:2 acc+2|They read it in the flight of birds. You have started doing loops, for a joke
Eye of the Storm, From Inside|s x1.4 +28 r8 a2 lightning blind.4:2 mark.5:2 then>mp6|It is very peaceful. There is a bit of blue, and there are two gulls, and everything else is going round
bard
First Bird|s x.8 +6 r7 sonic then>&next8,mp2|You are four hours early. That is how you got to be the first
Says It Back to Him|P pres%4 foecast.3>!silence:1 crit+2|You have got it exactly. You have got it a little bit better than he does it
Feathers, Displayed|P pres%5 full>&eva_up:1 cha+1|You are not saying a word. You have only turned round, and shaken it all out
Chorus at Daybreak|p a4 regen:3 acc_up:3 then>&sp6,&mp6|There is one of them, and there is another one, and then it is everybody, and there is no more sleeping
alchemist
Bad Egg|s x.85 +7 r7 acid blind.25:1|It has been under there since the spring. You had begun to wonder about it
Canary|P resist:poison:20 near.2>eva_up:1 first+1|If you stop singing, they had better leave
Grit in the Crop|P int+1 thrift%4 fresh%4|There is some gravel in there. It does the grinding for you
Dropped From a Great Height|s x1.3 +30 r9 a2 fire crit15 slow.4:2 clean>x1.15|You had it in your feet the whole way there. You had it at arm's length, if you had arms down there
engineer
Shuttlecock|s x.8 +6 r8 pierce acc6 bounce1|You had thought it was for a game. It came down again on somebody else
Hollow Struts|P eva+2 thrift%4 dex+1|You build it the way that you are built. It weighs less than the drawing
Nests in the Gears|P fresh%5 mended>ready|There are three eggs in there. You will just have to run it on the other wheel until May
Bombs Away|s x.6 +13 *3 r9 a1 fire push1 clean>!slow:1|There, and there, and that one was only somebody's lunch
`;
