// What a human, an elf and a dark elf learn in the sixteen base classes that nobody else does (data/racekits.js). To a
// class four lines in the kit language: its first skill, its first passive, its later passive and its great skill. The
// lines are for men and women alike, so nothing here says he or she of whoever learns it.
export default `
# human
martial
Learned Over a Fence|m x1.1 acc6 miss>next50|Shown once, by a sailor, for the price of a pie
Every Bruise a Teacher|P critted>grow3:atk:5 hurt.3>acc_up:2|It is going to be a short life. Take notes
Gets Back Up|P laststand%15 low>cleanse,haste:1|Seven times down. Nobody has counted an eighth
Everything You Were Shown|m x.65 *4 then>copy|One from the monk, one from the sailor, one from your sister, and the last one is yours
ranger
Poacher's Quick One|r x1.05 clean>x1.25|It was the lord's deer. It is stew now
Reads the Whole Road|P acc+4 moved4>next12|Three carts, a dog, and somebody who limps
Learned the Woods Late|P study%4 crit+3|The elves had two hundred years at it. You had one very wet autumn
The Last One in the Quiver|r x2 acc15 dry>x1.6|It has been in there since the war, and it is a little bent
knight
For the People Behind the Door|m x1.15 taunt.6:2 me>steady|There are eleven of them, and a goat
Sworn This Morning|P def+2 matelow>next30,taunt:1|There is still ink on the thumb
Borrowed Crest|P mdef+2 bless>&shield:1|Your father's, your captain's, and one that you made up
The Gate Stays Shut|b fortress:2 regen:2:.07 then>&steady|It is only a gate. They will be telling their children about it
warrior
Farmhand's Swing|m x1.3 blunt hale>x1.2|It is the same as for fence posts
Too Stubborn to Lie Down|P hp%6 matefall>grow8:atk:3|Told to stay down. Told twice
Short Life, Hard Blows|P atk%6 dry>rage:2|There is not going to be a better year for it
A Whole Village's Anger|m x1.9 grave>x1.4 kill>&atk_up:2|Sixty years of taxes, all at the one time
swordsman
Copied Cut|m x1.3 then>copy|That was very good. Like this
A Little of Every School|P when:sword acc+5 counter%8|Four masters threw you out, and you thanked every one
Quick Study of the Blade|P when:sword study%7|The first time, they had you. The first time
The Cut Nobody Taught|m x2.3 ign.2 late>x1.35|It is in no school. It took the whole of the fight to think of it
lancer
Militia Thrust|m x1.2 r2 pack>x1.3|One afternoon of teaching, and a pie
Line of Neighbours|P when:pole pack%6 def+1|The baker is on your left. You hope that the baker will stay there
Pitchfork Sense|P when:pole acc+4 step>!mark:1|You do not wave it about. You wait for the bull
Hold for the Bell|m x1.7 r2 a1 @taunt:1 then>&next25|When it rings, you can stop. Nobody has gone up to ring it
thief
Pocket and Smile|m x1.05 need:edged hit>coin25|Say good morning first
City Feet|P eva+4 dodge>stride1|You know which of the roof tiles is loose
Raised by Three Streets|P crit+3 outnum>eva_up:1:15|One of them fed you. One of them taught you. One of them wants you back
One Last Job|m x2.1 need:edged behind kill>free,coin50|It was the last job the last time as well
arcane
Hornbook Missile|s x.7 +7 r7 sure then>free|A for arrow
Scholarship Shoes|P int+2 miss>mp8|There were forty for the one place. You still have the shoes that you walked there in
Candle at Both Ends|P matk%8 dry>mp15|Sleep is for when the shelf is finished
Third Attempt|s x1.8 +25 r7 fire miss>ready then>soon25|The first two are on the ceiling
black
Back-Room Curse|s x.7 +7 r5 mark.4:2 full>wither4:atk|It was in the back of a cookery book
Ambition|P matk%6 kill>grow4:pow:5|There is always a rung above this one
Signed Without Reading|P mp%12 hp%-3 curse>next10|It was a long contract, and it was late
Everything You Were Promised|s x1.8 +30 r6 hp.08 kill>hp25,mp25|Read out to them, clause by clause
red
A Bit of Both|m x1.1 arcane mp then>next15,mp3|You could not choose, so you did not
Sat Every Exam|P int+1 acc+3 cast4>free|Passed four of them. It is rude to ask which
Fast Learner|P matk%6 atk%6 crit>copy|They saw it go past. You saw how
The Night Before the Duel|m x1.7 fire mp then>empower:2 ill>x1.3|Up until four with a book, and it was the right book
cleric
Village Blessing|h x.7 +8 r4 me>shield:1|The same words as for the lambs
Plain Faith|P heal%6 still>&mp2|No visions, ever. There on Sundays all the same
Visits the Sick|P heal%5 mend>&cleanse|On foot, and it is five miles, and there is always an egg
We Are All Still Here|h x.7 +20 self a3 grave>&def_up:3|Count them. Count them again
druid
Hedge Charm|s x.75 +5 r5 poison hit.5>!wither4:def|It is mostly nettles, and meaning it
Almanac Reader|P wis+1 every4>regen:2|Plant on the third. Reap on the ninth. Duck on the twelfth
Grandmother's Garden|P natk%6 heal%6 mended>&hp3|She never said which one was for what. She said that you would know
The Last Cart In|p a3 regen:3 atk_up:3 then>&sp10|Everyone who can stand, and a lantern, and all of it in before the rain
seer
Market-Day Fortune|s x.7 +6 r6 luck1.5:.8 crit>coin15|A tall stranger. There is always a tall stranger
Coin on Every Horse|P acc+3 miss>free|One of them has to come in
Writes It All Down|P matk%5 critted>grow10:mdef:3|You will not be surprised by the same thing twice
Changes the Ending|s x1.7 +30 r7 matk ill>x1.3 then>pass|Nobody had tried just asking
bard
Tavern Heckle|s x.8 +6 r5 atk_down.4:2 lone>x1.25|All on your own, are you
Knows Everybody's Song|P pres%5 foebuff>copy cha+1|Hum the first bit
Passed the Hat|P pres%6 bless/1>coin10|It came back with a button in it, and a ring
Last Verse, Everybody|p a3 atk_up:3 def_up:3 me>&hp12|They have got the words wrong for thirty years, and it is better that way
alchemist
Kitchen Chemistry|s x.8 +6 r4 fire luck1.4:.9 sp|It says to stir. It does not say for how long
Tasted It Myself|P con+1 fort+2 cursed>grow3:def:4|It was the only way to be sure
Crossed Out, Twice|P ail%6 miss>ready|Not this much. Not this much either
The Batch That Worked|s x1.4 +30 r5 a1 acid sp def_down.6:2 then>free|You did not write down what was different
engineer
Whatever Was in the Shed|r x1.05 bleed.4:2 dry>x1.3|A hinge, half a rake and somebody's best spoon
Read the Manual|P acc+4 int+1 still>next10|It was in dwarvish. There were pictures
Make Do and Mend|P matelow>~hp10 thrift%6|String. There is always string
All Hands on the Rope|m x1.6 blunt a1 need:none pull1 then>&next20|It was the whole street, in the end, and somebody's horse

# elf
martial
Willow Hand|m x1.15 back1.2 then>slip2|It bends, and then it is not there any more
Counting the Leaves|P eva+4 still>acc_up:1:15|Four hundred and six. Four hundred and five
Hundred-Year Form|P when:unarmed crit+5 dodge>dmg25|The first thirty years are only the feet
Falls Like a Leaf, Lands Like the Tree|m x2.1 blunt slow.6:2 full>x1.2|It takes all of the autumn. Then it takes one moment
ranger
Long-Grass Shot|r x1.1 r9 ign.15|From so far off that they are still laughing about something
Born With a Bow|P acc+4 far%3|There was one in the cradle. It was a small one
Never the Same Tree|P eva+3 moved3>next15 far.3>slip1|There was an elf in the oak. There was an elf in the ash
The Whole Wood Shoots|r x.55 *4 slow>x1.2 hit.4>!root:1|There is only the one bow. Nobody believes it
knight
Birch-Bark Shield|m x1.05 @ward_pierce:2 then>!slow:1|It bends where a steel one would break
Older Oath|P mdef+4 turn.25>&cleanse|It was sworn before there was a king to swear it to
Silver and Leaf|P eva+4 def+1 spelled>ward_fire:1,shield:1|It weighs less than a coat. It cost more than the town
Stand of Oaks|p a2 def_up:3 regen:3 then>!root:1|They have been told about this place. There was no wood here yesterday
warrior
Grief of the Slow-Blooded|m x1.35 bleed.4:3 grave>x1.3|Elves are slow to anger. This one took ninety years
Lean as Winter|P atk%4 eva+3 big%6|There is nothing on you that is not needed
Remembers Every Axe|P matefall>grow6:atk:4 bane:human:6|Every stump has a name, and so did the ones who cut it
Felled in Their Turn|m x2.3 a1 slash crowd>x1.25 kill>cool1|It is quite a simple stroke. They have watched men do it for a thousand years
swordsman
Moonrise Cut|m x1.25 night>x1.25 blind.25:1|From low on the left, and rather slowly
Blade of the First Spring|P when:sword crit+4 full>acc_up:1:10|It was made for somebody taller. That was before the sea came in
No Second Stroke|P when:sword opener%14 critsp+2|If there has to be another, the first one was wrong
Snow Off the Branch|m x2.2 crit25 then>&eva_up:2|There was no sound, and then the whole bough moved
lancer
Heron's Thrust|m x1.3 r2 acc12 still>x1.2|It has been standing on one leg since dawn
Reeds in the Wind|P when:pole eva+5 near.3>slip1|You cannot break it. You can only lean on it
Longer Than You Think|P when:pole acc+3 first+1|It is the arm. No, it is the pole. No
Rain on Still Water|m x.6 *4 r2 wet.5:2 then>eva_up:2|Rings, and rings in the rings
thief
Took It in the Dusk|m x1.05 need:edged crit15 night>free|It was not very dark. It did not have to be
Walks on Snow|P eva+4 first+1 still>hidden:1|There is the snow, and there is the door, and there is nothing in between
Light Fingers, Long Years|P critdmg+15 crit>sp4|You learn a great deal about locks in the third century
Gone Before the Leaf Fell|m x1.9 need:edged crit20 then>slip3,eva_up:1|It is still coming down. You can watch it, if you like
arcane
Silver Dart|s x.8 +6 r8 pierce mage>sip4|Thin as a pine needle, and there is a song on it
Long Memory for Words|P mp%8 every3>mp6|You were there when some of them were made up
Old Moon Study|P matk%6 night%6|It is a better lamp than a lamp
Star-Fall Over the Eaves|s x1.3 +25 r8 a2 cold blind.3:2 night>x1.25|They used to do it at weddings
black
Withered Bough|s x.75 +7 r6 slow.5:2 hit>!wither3:def|It was a green branch when you picked it up
Outlives Your Enemies|P regen%1 foefall>grow2:pow:6|You can also just wait
Forbidden Grove|P ail%8 curse.4>!root:1|There is a wood that even elves walk round
A Thousand Autumns|s x1.7 +28 r7 a1 atk_down.7:3 def_down.4:2 slow>x1.2|All of them, in the one breath, and every leaf is you
red
Song on the Steel|m x1.15 sonic mp then>acc_up:2|It hums. It has always hummed
Two Hundred Winters of Practice|P atk%5 matk%5 still>mp4|You did the sword for the first hundred
Blade and Branch|P int+1 cast3>eva_up:1:15|One hand is steel. The other hand is spring
Thorn-Fire Waltz|m x.75 *3 fire mp bleed.4:2 burn>x1.25|There are three beats in it, and nobody has got as far as four
cleric
Moon-Water|h x.7 +7 r6 night>&mp4|Out of a bowl that was left on the step
Evening Office|P heal%8 every3>&hp2|It is said to the trees. They have been very patient about it
Prays in the Old Tongue|P heal%5 mdef+3 mend>~ward_negative:2|There are eleven words for forgive
Leaf, Light and Water|h x.6 +18 r7 a2 then>&eva_up:2,&regen:2|It is what they were all made from, to begin with
druid
Root, Wake Up|s x.8 +5 r6 blunt root.35:1|It was asleep. It is not pleased
Friend of the Tall Ones|P wis+1 start>shield:2,regen:2|You were introduced as a baby
Green in the Veins|P natk%8 hp%4 mended>grow2:pow:5|They cut you once, to see. It was a little bit green
The Forest Comes With You|s x1.3 +22 r6 a2 pierce root.5:1 hit>!ground:brambles:2|It has walked before. It does not like to be asked
seer
Third Leaf From the Left|s x.75 +6 r8 then>!mark:1,mp2|That one. Watch that one
Saw It Two Centuries Ago|P first+1 mdef+3|It was a different king, but it was the same mistake
Reads the Rings|P matk%6 hurt.25>!mdef_down:2|You count in from the bark. You stop at the bad year
Constellation of the Stag|s x1.5 +28 r9 clean>x1.3 then>&haste:1|It has not been in the sky since before there were roads
bard
Lay of the Lost Wood|s x.8 +7 r6 root.3:1 night>x1.2|It is sixty verses. Their feet stop at the third
Birdsong Before Dawn|P pres%5 eva+3 start>&acc_up:2|All of them at once, and then only you
Harp-String Nerves|P pres%7 dodge>mp5,sp5|There is one string which is never touched
Song That Grew the Trees|p a4 regen:3 eva_up:3 then>&ward_slash:2|They lean in for the chorus. Look
alchemist
Sap of the Weeping Pine|s x.75 +7 r5 pierce sp slow.6:2 fester.3:2|It gets on everything, and it does not come off
Pressed Flowers|P int+1 ailturns+1 mdef+1|There is one between each two pages, and each of them will kill you
Dew Gathered by Hand|P thrift%8 mended>&regen:1|It has to be before the sun, and it has to be you
Elderbloom Cloud|s x1.1 +28 r6 a2 poison sp sleep.25:1 poison.5:3|It is a very old tree, and it only does this once
engineer
Whistling Arrowhead|r x1 sonic silence.25:1|It has eleven holes. You carve one in a decade
Joints Without Nails|P dex+1 call>&shield:1|It has held up that bridge for nine hundred years
Fine Work|P crit+5 crit>cool1|It is not finished. It has only stopped
The Clockwork Nightingale|s x.55 +12 *3 r8 sonic mark.5:2 then>&acc_up:3|It has one song. It only takes the one


# dark_elf
martial
Panther Step|m x1.1 behind back1.15 hit.3>hidden:1|There were two eyes in the fig tree
Grew Up in the Dark|P eva+3 night%8|You learned to do it by the sound of their breathing
Pressure and Poison|P when:unarmed ail%6 hit.3>!poison:3|There is something under the fingernails
Black River Dance|m x.6 *4 @hidden:1 poison>x1.25|It goes round every stone, and it has teeth in it
ranger
Dart From the Fig Tree|r x.95 poison.5:3 hid>x1.4|It is a very small one. That is why
The Pack Hunts With You|P pack%5 matefall>rage:1|They bring it round. You are where they bring it
Quiet as Rot|P crit+4 kill>hidden:1|Things fall over in a forest all the time
Moonless Hunt|r x1.9 crit15 night>x1.35 kill>sum:dire_wolf:3|There is no moon. There is only you, and what came with you
knight
Black Oak Shield|m x1.1 poison.4:3 @def_up:1|Something has been painted along the rim, and it is still wet
Never Seen Without It|P def+2 night%5 near.25>!blind:1|Nobody in the village could say what your face is like
Leopard-Skin Surcoat|P eva+4 mdef+2 crowd>!fear:1|It was not a very friendly leopard
Nobody Finds the Village|b fortress:1 hidden:1 then>!blind:2,&hidden:1|There is the river, and there is the fog, and there was somebody standing in it
warrior
Machete Work|m x1.3 slash root>x1.35 hit>!bleed:2|It is a path, now
Leech Scars|P hp%5 resist:poison:35 hurt.2>!poison:2|They got more than they wanted
Jungle Temper|P atk%6 exploit%6 resist:cold:-10|It is always too hot, and there is always something buzzing
Drags It Into the Trees|m x2.2 pull2 ill>x1.25 kill>hidden:2|There was some shouting. Then there was some eating
swordsman
Black Sap on the Edge|m x1.2 poison.5:3 night>surecrit|It comes from a tree that they do not have a name for
Fights by Ear|P when:sword acc+4 immune:blind|Go on. Put the lamp out
Snake That Waits|P when:sword counter%14 far.3>next15|It has been looking at that same mouse since noon
Eclipse of the Fig Leaves|m x1.7 a1 blind.6:2 blind>x1.35|One leaf, then another leaf, then no sky
lancer
Fish-Spear Jab|m x1.25 r2 wet>x1.3 bleed.35:2|It has got three points. You only need to land the one
Knee-Deep Stance|P when:pole def+2 wade%12 step>!wet:2|You stand very still, and the river goes round
Hangs From the Branch|P when:pole crit+3 first+1|They hardly ever look up. You would think that they would learn
Crocodile's Welcome|m x2 r2 a1 pull1 bleed.5:3 full>x1.2|It was a log. It has been a log all morning
thief
Blow-Pipe Kiss|s x.8 +5 r4 pierce sleep.2:1 poison.4:3|From behind the ear, and very politely
Two Green Eyes|P night%8 crit+3 turn.2>hidden:1|If you can see both of them, it is too late
Venom Under the Nail|P dot%12 opener%6 near.35>!poison:2|Shake hands. Go on
The Lights Go Out Together|m x1.7 need:edged a1 fear.4:2 hid>x1.3|Eleven lamps, and one breath
arcane
Shadow Needle|s x.8 +6 r6 negative silence.2:1 night>x1.3|It is only the shadow of a needle. It goes in all the same
Night Is a Page|P night%7 mpregen%1|You write in it with a fingertip
Cat-Eyed Scholar|P matk%6 immune:blind crit>mp6|There were no candles in the village. There was no need of any
The Dark Between the Trees|s x1.4 +24 r7 a1 arcane blind.5:2 fear.3:1 then>hidden:1|There was a path there this morning
black
Rotting Lily|s x.7 +6 r6 poison.6:3 poison>wither3:pow|It is a lovely smell, for about a minute
Mother of Snakes|P dot%10 resist:poison:40 curse.3>&mp2|They come in when it rains, and nobody minds
Curse-Doll Maker|P ail%8 curse.35>!wither4:atk|There is a hair in this one. It is one of yours
The Swamp Remembers|s x1.6 +28 r6 a2 poison slow.6:2 poison.6:3 grave>x1.2|They are all still down there, with their boots on
red
Venom and Verse|m x1.15 poison mp poison.4:3 mark>x1.2|The one goes in under the cover of the other
Dances Between Lanterns|P eva+4 cast2>eva_up:1:15|You are in the light, and then you are not, and then you are behind it
Blood-Orchid Method|P matk%5 atk%5 exploit%8|It opens at night, and it opens on something
Green Fire at Midnight|m x1.75 a1 fire mp poison.6:3 night>empower:2|There are things in that wood which burn the wrong colour
cleric
Leech and Lily|h x.6 +8 r4 cleanse hp.03 then>~shield:1|It takes the bad blood first. It takes a little of the good
Shrine in the Roots|P heal%8 mdef+2 dry>&regen:2|Nobody swept it. Something keeps it swept
Medicine Is a Small Dose|P heal%6 dot%10 mend.3>~atk_up:2|It is the same jar. It is just the other spoon
Spirits of the Drowned Wood|h x.6 +18 self a3 cleanse then>&eva_up:2|They come up in the mist, and they lay their cold hands on whoever is hot
druid
Strangler Vine|s x.8 +5 r5 blunt root.4:1 night>wither3:atk|It was only looking for the light
The Beasts Know Your Name|P summon%12 night%4 call>next20|You have never had to call twice
Grew Up Barefoot|P natk%6 move+1 resist:poison:20|Everything in that forest bites. You bit it back
Great Cat of the Canopy|u sum:dire_wolf:2:5:Great_Black_Cat then>hidden:1|There were two of them in the tree the whole time
seer
Smoke From Wet Leaves|s x.7 +6 r6 poison blind.35:2 blind>mp3|Breathe in. Now tell me what you see
Bones in a Bowl|P acc+3 ail%6 turn.2>!mark:1|There is a chicken in it, and a tooth, and that is your house
Night Has a Voice|P matk%4 night%7 foecast.3>mp6|It is mostly frogs. You have to wait for the bit that is not frogs
The Panther's Dream|s x1.7 +30 r7 negative fear.45:2 night>x1.25|It has already caught you. It is only enjoying it again
bard
Drum in the Hollow Log|s x.8 +6 r6 night>x1.25 then>!late15|It is coming from over there. It is coming from over there as well
Bird-Call Liar|P pres%5 ail%5 miss>!mark:2|That one was an owl. That one was not an owl
Songs for Snakes|P pres%5 spelled>!poison:3|It sways. Do not stop now
The Night Chorus|p a4 hidden:1 haste:1 then>&next15|Every single thing in the forest, all at once, and then not one of them
alchemist
Frog-Skin Flask|s x.75 +7 r5 poison poison.6:3 slow.3:1|You only have to lick it. That is how you can tell
Drinks It With Breakfast|P resist:poison:50 cursed>hp4 con+1|A little bit more of it every day since you were three
Jungle Pharmacy|P dot%12 thrift%5 kill>free|It is all out there. It is mostly trying to kill you
Orchid That Eats Birds|s x1.1 +26 r5 a1 acid root.5:1 fester1:3|Stand back from it. It can hear you
engineer
Spring-Loaded Thorn|s x.8 +6 r5 pierce poison.5:3 hid>x1.3|It was under a leaf. It was under the only dry leaf on the whole path
Knows Where You Will Step|P dex+1 trait:ambush moved2>acc_up:1|There is one good place to cross, so that is where it goes
Lashings of Vine|P def+2 near.3>!root:1|It gets tighter when it gets wet, and it is always wet
Pit, With Stakes|g r5 a1 ground:brambles:3 then>next30,hidden:1|You will want to walk round it. No, further round
`;
