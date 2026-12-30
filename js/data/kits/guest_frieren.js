// Frieren's own classes (data/guests.js): nine lines, each fought another way. The first of a slot's three is, where
// there is one, a spell she always had. Barriers are walls of light in six-sided panels (fx:hexwall), and the Warden's
// Zoltraak goes out through them (fx:hexbeam): game/spectacle.js.
export default `
# gb_battle_mage school:arcane
iceball
Frost Off the Kettle|s x.75 +8 r6 a1 cold slow.5:2 many>next15|She had meant to make tea
Three at a Time|s x.45 +5 *3 r7 lightning|It saves walking
Old Drill|P matk%9 acc+4 cast4>next30|A thousand years of the same four exercises
Eye for a Crowd|P area%12 ail%6|She counts them. She does not hurry
Warm Coat, Warm Hands|P resist:cold:30 resist:fire:20 mpregen%1|It has a lining
thunderball
Puddle, Then Spark|s x.7 +12 r7 a1 lightning wet1:2 stun.2:1|She waits until you are standing in it
Hearthfire|s x.8 +12 r6 a1 fire burn.5:2 burn>x1.2 night>x1.2|For a cold evening, or a large number of wolves
Out of Habit|P thrift%14 mpregen%1 cast5>free|She does not remember learning this one
Elbow Room|P mdef+4 def+2 def+3 moved3>ward_slash:1|There is generally a space around her, after a bit
Good Boots|P move+1 hp%6|She has walked to the end of the road and back. Twice
electrosphere
Hail for Breakfast|s x.55 +10 r7 a2 cold slow.4:2 slow>x1.2 many>next20|It is only weather. She did it, but it is only weather
Bonfire Night|s x1 +14 r7 a1 fire ground:fire:2 hit>!burn:2|Everybody was very cheerful until it moved
Both Hands Busy|P echo%14|One spell for you, and one for your friend
Slow Breath, Long Fight|P momentum%4 mpregen%1 every4>mp5|She is always better by the third minute
Counting Heads|P opener%16 crowd>next25|Eleven. Ten
flamewing
Blue to the Bone|s x1.2 +30 r7 a1 cold frozen.25:1 slow.6:2 slow>x1.3 hit>!def_down:1|You can knock on them. They ring
Thunder, Wall to Wall|s x1 +26 r8 l8 lightning stun.2:1 wet>x1.4 many>free|From this end of the field to that one
napalm
The Whole Pond|s x1.1 +36 self a3 cold slow.7:2 frozen.2:1 crowd>x1.2|Including the ducks. She let the ducks go
Storm Over Dinner|s x.5 +14 *4 r8 a1 lightning kill>next25|She finished her soup first
# ga_mana_specialist school:arcane
mana_suppression
Nobody Much|b hidden:2 @acc_up:2 then>next40 then>ready|An elf with a suitcase. You would not look twice
Pinprick|s x1.5 +20 r9 crit15 full>x1.35|From nowhere, and quite small, and then you fall over
focus_magic
Nine Parts Under Water|P mp%12 mdef+6 mp%3 dry>mp15|What you can feel of her is the part she leaves out
Farther Than You Think|P far%5 range+1|It is not that hill. It is the one behind it
arcane_bulwark
Quiet Footsteps|b blink5 @hidden:1 quick then>surecrit then>mp6|She was by the door. She is still by a door
From Behind the Tree|s x1.8 +30 r9 back.4 mark.7:2|It was a perfectly ordinary tree
Letting a Little Out|s x1.6 +40 self a2 fear.6:2 mdef_down.6:2|Just a little. She has put it back now
Wrong About Her|P opener%22 start>hidden:1 mdef+3|People do tend to be
One Is Plenty|s x2.7 +50 r10 ign.25 kill>free|She does not like to repeat herself
Nobody Notices Her Come In|P moved3>hidden:1|She said good morning, too. She said it twice
Hides How Much|P spelled.4>next40|You looked, and there was hardly anything there. That was eighty years' work, that was
Yawns in the Middle|P foecast.35>late15 night%4|She is not being rude. She has only just remembered what time it is
# gw_ancient_magus school:arcane
deep_veil
Old as the Hill|P matk%16 mp%15 every5>free|The hill is younger. She remembers it being put there
Lonely Road|P lone%20 far%4|She is used to it. She has started not to like it
explosion
All of It, Once|s x2.4 +90 self a4 fear.6:2 atk_down.6:3|You had been told she was not very strong
Long Goodbye|s x3.9 +140 r10 ign.35 half>x1.3|She will visit. She will bring flowers
Takes the Lid Off|b empower:5:.5 mdef_up:4:.4 then>!fear:1,next40|It went up through the clouds. Every bird in the forest stopped
Waits for You to Finish|s x3.3 +140 r10 late>x1.4 then>late20|She had nowhere to be. She had not had anywhere to be since the spring before last
Snows on Somebody Else's Grave|g r9 a3 ground:holy:3 then>&regen:4,!slow:2|She only stopped to clear the leaves off. It was you that would not go round
# ga_demonbane school:arcane
Let Me Look at You|d r9 mark:4 mdef_down.8:3:.35 quick then>!def_down:2|Nothing has happened yet
Zoltraak, by the Book|s x1.4 +22 r9 sure fx:beam:arcane mage>x1.2|One foe, one beam. It is what it was for
Do Not Listen to Them|P immune:charm immune:fear mdef+5|They use words the way anglers use worms
Studying|P study%7|Left foot first. Always the left foot
Notes on Their Kind|P bane:demon:30 matk%5|Four hundred pages. No pictures
Where It Joins|P critdmg+25 curse.35>next25|There is always a place where it joins
Nail It Down|s x1.5 +25 r8 root.7:2 silence.4:2|So that they will stay for the end
Same Again|s x.9 +14 *2 r9 sure fx:beam:arcane|In the same place. Exactly the same place
Hold Still, Please|d r8 slow:3 def_down:3:.3 atk_down.7:3 then>late10|She did say please
The Part That Turns to Dust|s x2.3 +45 r9 low.35:1.6 fx:beam:arcane|They do not leave much. It is quite tidy
No Conversation|s x2.6 +40 r9 silence:2 vs:demon:1.4|It had begun to say something about its mother
Patient Knife|s x1.2 +30 r8 perill.25 sure ill>x1.25|One thing wrong with you, and then another, and then her
Asks It One Question|P start>!silence.5:1,!mark:2|It said that it was sorry. It did not know what the word was for
Remembers the Village|P foefall>grow2:pow:7 mdef+3|There were nineteen houses. She could tell you who lived in them
Never Once Turned Her Back|P critted>shield:3 mdef+4|It has asked her to, a number of times, in a number of voices
# gw_slayer school:arcane
What the Demons Call Her|P study%9 bane:demon:35|They say it to their children, if they have them, which they do not
The Name Goes Ahead|P exploit%18 first+1 start>!fear:1|You had heard about her. You had thought she would be taller
Nothing Personal|P matk%14 ign%15 kill>free|It is, a little
One Foe Fewer|s x4.2 +150 r10 ign.4 vs:demon:1.35 fx:beam:arcane|She crossed something out in a notebook
Look Away Now|s x3.2 +120 r9 exec.2 fx:beam:arcane|It is a kindness. She learnt that one late
Studied to Pieces|s x2.8 +100 r9 sure perill.3 fx:beam:arcane|She knew you better than you did, by the end
Weighs Both of You|d r10 mdef_down1:4:.4 atk_down1:3 then>rob,!root:1|It tipped the wrong way. It had been so sure
Walks Through the Lie|s x3.2 +140 r10 sure ill>x1.35 kill>empower:4|You had put on her mother's face. She has not got one to remember
Quiet Day Afterwards|p a5 cleanse regen:4 then>&hp12,&mindward:3|There is a bench, and some bread, and nobody is screaming at all
# ga_barrage_mage school:arcane
Quick One|s x.8 +10 r8 sure mp8 cd0 fx:beam:arcane kill>next20|It is hardly worth calling a spell
Rattle of Light|s x.42 +6 *4 r8 sure fx:beam:arcane many>next15|Like a stick along railings
Two from the Staff, One from the Sleeve|s x.6 +8 *3 r8 sure fx:beam:arcane lone>x1.2|Nobody ever watches the sleeve
Warming Up|P momentum%6 cast3>next15|Give her a minute
Light Fingers|P thrift%22 mpregen%2 cast6>ready|It costs next to nothing. She has checked the arithmetic
Never Quite Finished|P echo%20 kill>next25|There. No, there. No, one more
Fan of Beams|s x.95 +16 cone5 sure fx:beam:arcane many>next20 hit>!mark:1|Spread out, she said, and it did
Down the Whole Row|s x1.3 +22 l9 fx:beam:arcane full>x1.2|It went in at the first and out at the seventh
It Finds You|s x1 +16 r9 sure bounce3 fx:beam:arcane|Round the pillar. Down the steps. Under the table
Forty Little Beams|s x.3 +5 *9 r9 sure fx:beam:arcane crit>!mark:2|You could read a newspaper by it. Briefly
Every Which Way|s x1.2 +26 self a3 sure fx:beam:arcane crowd>x1.3|She turned round once, slowly, humming
Do Keep Moving|s x.7 +12 *3 r9 a1 slow.4:2 fx:beam:arcane|It does make it more interesting for her
Hands in Her Sleeves|P still>next30|You were watching for the staff. It is leaning on the wall over there
One Up, in Case|P cast4>dmg40:arcane|It has been going round over her head since before the talking stopped
Does Not Look Round|P far.3>dmg35:arcane|She heard the string. She was in the middle of a sandwich
# gw_zoltraak_master school:arcane
Faster Than It Was|P momentum%9 echo%15|They wrote it down as the fastest spell there is. She has not told them
Taken Apart and Put Back|P ign%25 matk%12 hit>wither2:mdef:6|It took eighty years, and there was one piece left over
Second Nature|P thrift%30 fresh%15 mpregen%2|She was thinking about lunch
A Sky of Them|s x.75 +30 *3 everyone sure uses2 fx:beam:arcane|It was evening. It is not evening now
In One Side|s x3 +110 l10 ign.4 fx:beam:arcane|You, and the wall, and the next wall, and a bit of Tuesday
Hundred-Beam Goodnight|s x.34 +12 *13 r10 sure fx:beam:arcane kill>mp8|She was yawning by the sixtieth
Ordinary Magic|s x3 +130 r10 sure fx:beam:arcane clean>x1.25 then>free|It used to be the one that nobody could stop. They teach it to children. She has not said which bit they leave out
Draws a Line Under You|s x2.6 +120 l12 sure fx:beam:arcane hit>wither6:def:4 many>next50|There is a hill in the way of it. There was a hill
Night Full of White Lines|s x.5 +22 *8 r11 a2 sure fx:beam:arcane night>x1.2 kill>mp10|You could have read by it. She did. She had got to a good part
# gb_scholar school:arcane
mana_sight
Page One|s x.8 +8 r6 @empower:2:.15|It is always worth reading page one
Useful in a Fight, Apparently|d r6 slow.8:2 blind.4:2 then>next15|It was sold to her as a spell for finding spectacles
flower_field
Pressed Between Pages|P mpregen%2 mp%6 mended>empower:2|A daisy, a dragon scale, half a biscuit
Reads While Walking|P int+2 mp%4 moved3>mp3|She has met a good many trees that way
fly
A Good Memory for Spells|P thrift%12 matk%5 foecast.35>copy|Names, no. Faces, no. Spells
Marginal Note|b empower:3:.25 mdef_up:3 then>free|In pencil. The pencil was a mistake
clairvoyance
Sorting by Colour|s x.95 +14 r7 a1 mdef_down.5:2|The librarian cried
Bargain-Shop Curse|d r7 a1 atk_down.6:2 def_down.6:2 then>!slow:1|It came free with a kettle
locate_object
Long Practice|P matk%8 cast4>surecrit int+1|Six hours a day, for about nine hundred years, on and off
Suitcase Full of Books|P def+3 hp%6 mdef+3|It has stopped two arrows and an axe
Chapter and Verse|s x1.2 +24 r7 ign.2 mage>x1.25|She read it out. It landed on you
Lend Me Your Back|a r5 again quick cd5 then>~next25 then>~mp8|She needed somewhere to write
Clever Little Barrier|p a2 shield:2 mdef_up:2 then>&acc_up:2|She was testing something
Turning the Page|P fresh%16 mpregen%1 miss>free|What was I doing? Ah
Untidy Desk|P ailturns+1 ail%8 cursed.4>pass|Everything is somewhere. Mostly on you
Tea and a Long Think|b empower:3:.3 regen:3|Do not disturb her. It would not help, but do not
Everything She Has on Fire|s x1.3 +34 r8 a1 fire burn.6:3 burn>x1.25 hit>!blind:1|It is quite a long chapter
The Sum of It|s x1.7 +40 r8 perill.12 ill>x1.25 kill>copy|She added it up, and it came to you
Overdue|s x1.4 +34 r8 delay.4 slow.6:2 hit>!mark:2|There is a fine for that, and it has been going up
# ga_researcher school:arcane
clear_sight
Working It Out|b empower:3:.35 quick cd4 then>next25|She has got to the interesting part
Rough Draft|s x1.4 +20 r7 @empower:2:.2 miss>free|It has some crossings-out, and so do you
greater_teleportation
More Notes|P matk%9 mpregen%2 foecast>next20|There are notes on the notes
Nobody Has Tried This|P critdmg+30 miss>next60|There may be a reason for that
gate
Pacing Up and Down|b empower:4:.45 mdef_up:4 still then>free then>&mp4|She is nearly there. Do not say anything
Small Controlled Test|s x1.9 +34 r8 a1 @empower:2:.2 hit>mp6|She wrote down: larger than expected
Now, If I Am Right|s x3 +60 r9 delay.3 clean>x1.25|She was right
Bigger Diagram|s x1.9 +44 r9 a2 mdef_down.5:3 many>mp5|It would not fit on the paper, so she used the field
Peer Review|d r9 mdef_down:4:.45 mark:3 then>!silence.4:1 then>stretch1|They found several weaknesses. They found all of them in you
Pencil Behind the Other Ear|P miss>next35,mp5|She has been looking for it since Tuesday. There is one behind each
Asks You to Do It Again|P foecast>grow1:pow:8 int+1|Slower, please. She missed what you did with your thumb
Skips Lunch, and Supper|P every5>empower:3 mp%5|It is all right, he has left a plate outside the door
# gw_grand_magus school:arcane
greater_hardening
Whole Shelf of Theory|P matk%20 mpregen%2 cast4>mp8|There was nobody left to ask, so she asked herself
Building Up To It|P momentum%10 kill>next30|She is only clearing her throat
greater_full_potential
One Spell, Properly|s x4.6 +170 r10 ign.25 cd6 still>x1.2|It took her three turns to get ready, and it was worth it
The Hole Where the Mountain Was|s x2.9 +130 r10 a3 fire def_down.6:3 kill>next50|They have put a rail round it. There is a tea room
Turns to the Last Chapter|s x3.6 +150 r10 half>x1.35 kill>free|She never can wait. She did want to know how you ended
Forty Years on One Line|b empower:5:.5 then>free,surecrit,next40|It is a very good line. She changed the comma back on Thursday
Clears the Table|s x2.4 +125 a4 r9 push2 crowd>x1.25 many>mp15|With one arm. The tea went as well. She was very sorry about the tea
# ga_grimoire_collector school:arcane
It Is in One of These|s x1.2 +18 r8 luck.7:2|Not that one. Not that one. Ah
Spell for Slippery Floors|d r7 a1 root.5:1 slow.8:2 many>next20|A widow in the north had it. She swept
Spell for Seeing Through Walls|b acc_up:3:20 crit20 reveal|It was marked down
Something for Everybody|P dtype:fire:8 dtype:cold:8 dtype:lightning:8 dtype:arcane:8|She does not play favourites with books
Well-Thumbed|P fresh%18 thrift%8|It falls open at the right place now
Swapped for a Goat|P matk%7 exploit%10 callfall>coin5|The goat was happier. So was she
Book of Cold Things|s x1.6 +28 r8 a1 cold frozen.25:1 slow.5:2 wet>x1.3|Chapter four is about soup, oddly
Book of Hot Things|s x1.7 +28 r8 fire burn.7:3:9 burn>x1.25 kill>blast40:fire|It has scorched the ones on either side of it
Book of Loud Things|s x1.3 +24 r8 l8 lightning stun.3:1 many>!silence:1|Do not open it indoors
Turn to the Back|s x2.1 +40 r9 dispel mdef_down.6:3 hit>!silence:1|The answers are always in the back
The One with the Lock|s x2.8 +50 r8 luck.8:1.7 kill>copy|She had been wondering what was in it
See Also|s x1.1 +20 *2 r9 silence.35:2 perill.15|You, falling over: page nine
Bookworm, a Real One|P foecast.35>mp6,!silence.4:1|She keeps it in a tin. It is very fond of long words
Three for the Price of Two|P kill>coin3,next20 gild%1|She did not need the other one. It was on the way to Not Needing It that she met the third
Slammed Shut on a Finger|P hit.25>!atk_down:2|It is quite old, and it does not like being read over somebody's shoulder
# gw_living_library school:arcane
She Has Read It|P matk%14 mdef+10 fresh%15|Whatever it is
Every Book at Once|P echo%26 exploit%12 cast3>copy|They have started finishing each other's sentences
Never Lost a Page|P mp%20 thrift%25 dry>ready|She did lose a boot, once. She did not lose a page
Shelf Falls on You|s x2 +80 r9 a2 blunt stun.4:1 slow.6:2 crowd>x1.2|Folios. A to F
The Right Spell for It|s x3.4 +120 r10 perill.25 ign.3|There is one. There is always one. She has it
The Reading Room|p a4 empower:3:.35 shield:3 mindward:3|Sit down. Everybody sit down. Quiet, please
Shush|d everyone r10 silence.7:1 mdef_down1:3 then>next40|She did not even look up
Reads Your Ending Out|s x3.2 +140 r10 half>x1.35 hit>!fear:1,late20|It is a bit sad. There is a dog in it. You had better sit down
Lends You the Good One|a r8 empower1:4 acc_up1:4 then>~cool2,~mp15|Mind the spine. No, she does not mind. Yes, she does
# ga_folk_mage school:arcane
Spell for Warm Tea|h x.8 +16 r5 matk cleanse mp9|With honey, if there is any
Spell for Getting Rust Off|a atk_up:3:.2 def_up:3:.2 then>~next20|And for getting it on
Spell for a Lost Button|d r8 def_down.8:3:.3 slow.4:2 then>!atk_down:2|It finds the button. It does not say whose coat it was on
Small Kindnesses|P heal%14 thrift%16|She keeps them in her pocket, with the string
Everyday Magic|P thrift%26 mpregen%1 mend>next20|Nobody ever got famous for it. Everybody ever got fed
Village Favourite|P inspire%8 cover%6 matelow>~hp12|There are nine statues. In four of them she has the wrong ears
Spell for Dry Socks|p a3 haste:2 mdef_up:3|You would be surprised
Spell for a Wobbly Table|d r7 a2 slow.8:2 atk_down.6:3 then>!mark:1 then>!def_down:1|She has done the ground instead
Flowers Where You Stood|h x1 +20 r5 matk @regen:2|Blue ones. She looks at them for a while afterwards
Spell for Keeping the Rain Off|p a3 shield:2 then>&ward_cold:3,&ward_lightning:3|It works on most things that come down
Spell for Bedtime|d r7 a1 sleep.5:2 then>!mdef_down:3 night>stretch1|She does the voice
Spell for the Good Plates|a r5 again fortress:1|You take them down once a year. This is once a year
Spell for Finding the Other Sock|P crit>coin2,mp3 acc+4|It is always behind the thing you have already looked behind
Spell for a Stiff Lid|P hit.25>!def_down:1 exploit%4|You run it under the hot tap first. It turns out that it was mostly the tap
Spell for Being Forgiven|P matefall>&hp8,&mindward:2|It only works if you do the washing-up as well
# gw_flammes_heir school:arcane
Her Favourite Spell|P heal%25 inspire%12 mend>&mp3|It makes flowers. That is all that it does. That is enough
Handed Down|P cover%14 mpregen%3 matefall>empower:4|From a teacher, to a teacher, to a girl with a staff too big for her
Quiet Garden|P thrift%30 heal%12 inspire%6|It has taken a while to grow
A Field of Flowers|p everyone regen:4:.07 bless:4 uses2|It came up all at once, and for a moment nobody could remember the fight
What a Wizard Is For|h x2.2 +90 r6 matk cleanall|She used to think it was the other thing
Come and Look at This|p a4 again uses1|She so rarely asks. Everybody went
Blue Ones, From His Village|g r9 a4 ground:holy:4 then>&hp12,&purge|She had looked for them for half a year. They were on the roof
Tells Them What He Was Like|p a6 rage:3 mindward:4 then>&next30,&soon15|He was a bit of a fool, really. She has been telling it for eighty years, and she gets the same bit wrong
Grandmother's Grandmother's Trick|s x3.1 +135 r10 clean>x1.3 then>copy,mp20|It is older than the wall. It is older than what the wall was for
# gb_theorist school:arcane
twin_magic
Proof by Example|s x.85 +8 r7 mdef_down.4:2 mage>x1.2|You are the example
Thought About It First|b empower:2:.2 acc_up:2 quick cd3 then>mp4|For almost a second
Third Decimal Place|P matk%5 hit.25>!mdef_down:1|It matters. She will tell you why it matters
Economy of Method|P thrift%14 mpregen%1 cast5>mp8|Never use two words. Never use one, if you can manage it
Lines on the Floor|P mdef+4 def+3 still>shield:1|You can step over them. She would rather that you did not
triplet_maximize_magic
Spell Comes Undone|d r7 dispel silence.3:1 mdef_down.6:3|She found the end of it, and pulled
Small Six-Sided Wall|a r5 shield:2 mp10 fx:hexwall:arcane|About the size of a tea tray. It is enough
time_stop
Chalk on the Flagstones|s x1.2 +18 r6 later1 a1|She has marked it so that nobody steps in it. You did not read the sign
By the Long Route|s x1.1 +20 r8 ign.3 sure clean>x1.25|It goes round your shield, says hello to the shield, and carries on
Knows Why It Works|P ign%12 matk%5 miss>surecrit|That is rarer than you would think
Correct to the Letter|P fresh%14 acc+6|She will also correct your letters
Holds Two Thoughts|P echo%14 cast5>copy|One of them is about cake
Angles, Mostly|s x1 +22 r8 bounce2 many>next20|She had a sheet of squared paper
Spare Hand|b shield:2 empower:2:.2 then>ward_pierce:2|The other one is holding a book
Nothing Wasted|s x1 +20 r7 mpsteal.5 mage>x1.3|She picked up your spell, looked it over, and kept it
General Rule|P matk%11 area%8 cast3>mp4|With three exceptions, which she has listed
Special Case|P study%5 first+1 curse>next15|It is you. You are the special case
Counterexample|s x1.6 +34 r8 dispel mage>x1.25|You had said that nothing could get through it
A Neater Version|s x1.8 +42 r8 ign.2 ill>x1.25|It does the same as yours, with one line fewer
Six Circles, Overlapping|s x1.6 +34 r7 later2 a2 slow.5:2|It is rather pretty, from above
Demonstration|s x1.3 +36 self a2 push2 mdef_down.5:3|Stand back. She did mean you
# ga_dispelling school:arcane
ultimate_disturb
Thread Out of the Hem|d r8 dispel mdef_down.8:3:.35 mp10|One tug
You Have Dropped This|s x1.3 +18 r8 mpsteal.6 silence.3:1|It was a perfectly good fireball. She handed it back
body_of_effulgent_beryl
Polite Contradiction|P mdef+8 resist:arcane:30|No, she said, and the spell agreed with her
Same Old Curse|P tenacity%30 mdef+5 cursed>next25 curse.25>mp4|And before that, and from somebody better at it
Finger on Your Lips|d r8 silence.75:3 atk_down.5:3 then>!mark:2 then>free|She would like to finish her sentence
Loose Ends|s x1.6 +28 r8 perill.18 dispel|You had such a lot of them
Reading Your Hand|d r9 a1 mdef_down.8:3:.3 silence.35:2 then>stretch1|She saw what you were going to do. She did not think much of it
Unmade|s x2.5 +50 r9 dispel ign.35|You had a barrier. You had a very nice barrier
Silence in the Library|s x1.5 +36 r9 a2 silence.6:2|There is a sign up
Takes It Apart|s x2 +44 r9 mpsteal.7 mdef_down.6:3|There were eleven pieces. She has labelled them
Buttonhole in the Spell|P foecast.3>!silence:1 ign%4|There is always one. She put her little finger through it
Hands It Back, Folded|P foebuff.5>rob|You left this on the chair. It is a bit big for her, but she rather likes the colour
Sneezes at Magic|P cursed>cleanse,mp4|Bless you. It is only the cheap sort that does it
# gw_transcendent school:arcane
reality_slash
Top of the Ladder|P matk%20 matk%2 foecast>free|There is no eleventh rung. She has felt about for it
Knows Every Way In|P ign%28 matk%8 curse.3>wither4:mdef:5|And where they keep the spare key
meteor_fall
implosion
The Tenth, by Heart|s x3.6 +180 r10 ign.4 dispel mage>x1.35|People have spent their whole lives trying to read this one. She does not need the book
Says No|d a3 r10 silence1:2 mdef_down1:4:.35 then>strip,free|It was a very big spell. There was a good deal of chanting. She had only just come in
Turns You Inside the Right Way Out|s x3.3 +145 r10 ill>x1.3 hit>strip,wither10:mdef:3|There was a person in there after all. She had thought that there might be
Climbs Down for a Minute|h x2.2 +50 a5 r8 cleanall then>&empower:3,&mp15|It is lonely up there, and they were having soup
# ga_barrier_mage school:arcane
Six Sides, and Six More|p a2 shield:3 fx:hexwall:arcane then>&ward_arcane:2|It clicks, like tiles
Panel by Panel|a r6 shield:3 def_up:3:.3 fx:hexwall:arcane then>~ward_slash:2|One goes up in front of you, and then the ones beside it, very quickly
Learnt from Zoltraak|p a3 ward_arcane:3 mdef_up:3:.35 fx:hexwall:arcane|She made a wall out of everything it could not get through
Honeycomb|P cover%10 mdef+5 matelow>~shield:2|Strong for its weight. Bees worked that out
Nobody Behind Me Gets Hurt|P cover%12 hp%6 mate.25>dmg30|She says it as if it were a rule of arithmetic
It Holds|P def+4 mdef+6 taken%6|She has a hand flat against it. She is not pushing
Close the Gap|p a2 def_up:3:.4 fx:hexwall:arcane then>&steady|There was a place at the bottom, by the left. There is not now
Lean on This|s x1.4 +24 self a2 push2 slow.5:2 fx:hexwall:arcane|She moved the wall. You were on the other side of it
Slit in the Wall|s x1.8 +30 r8 sure fx:hexbeam:arcane then>ward_pierce:2|One panel opened, for as long as it takes
Whole Side of the Sky|p a4 shield:3 ward_fire:3 ward_cold:3 ward_lightning:3 fx:hexwall:arcane|It started to rain fire. It is not raining in here
Straight Out Through It|s x2.5 +46 r9 ign.25 then>shield:1 fx:hexbeam:arcane|It lets her spells out. It is quite clear about yours
Behind Her, Quickly|p a3 fortress:1 cleanse fx:hexwall:arcane|There was room for everybody, if the big one breathed in
Rain Runs Off It|P full>&ward_fire:1,&ward_cold:1|You can hear it, ever so faintly. You could go to sleep to it
Wipes Your Nose Print Off|P near.25>push1,shield:1|You had been leaning on it, and making faces
Panel You Did Not See|P step>dmg40:arcane|It was only a small one. It was at the height of your shins
# gw_warden_ages school:arcane
Older Than Your Siege|P cover%18 def+8 mdef+10 mate.3>~ward_slash:1|They camped outside for a year. She did not notice until the spring
Wall Remembers|P taken%14 regen%3 mdef+6|Every blow it ever stopped is in there somewhere, turning over
Watch Kept|P cover%14 matk%10 mpregen%2|Somebody ought to stay up. She does not mind
A City's Worth of Wall|p everyone shield:4 mdef_up:4:.4 uses2 fx:hexwall:arcane|It used to go round a town. She has made it a bit smaller
Every Panel Fires|s x.95 +50 *3 everyone uses2 fx:hexbeam:arcane|She lined them up, and looked along them
Heavy Zoltraak|s x3.6 +130 r10 ign.35 push2 fx:hexbeam:arcane|Not the quick one. The other one
Folds the Wall Round You|d r9 root1:2 silence.7:2 then>!mdef_down:3,late20|Six sides, and then six more. There is not a lot of room for your elbows
Thousand-Year Hinge|b fortress:2 shield:5 then>nova90:arcane,ready|It opened, once, a bit. There was a good deal behind it that had been waiting
Lets the Children Paint It|p a6 shield:4 rage:2 then>&regen:4,&ward_negative:4|There is a horse on it. She says it is a horse. It has held off two armies, that horse
# ga_spell_architect school:arcane
Mind the Circle|s x1.8 +24 r7 later1 a1 slow>x1.25|It is only chalk, he said, and stood on it
Under the Doormat|s x1.6 +24 r6 later2 a1 root.7:2|People do like to be welcomed
Draughtswoman's Eye|b acc_up:3 empower:3:.25 quick cd4 then>surecrit|A degree and a half off. There
Good Foundations|P area%14 mp%8|She does the bottom part first. You would be amazed who does not
Room for Another|P thrift%18 matk%5 every4>ready|There was a gap between the two big circles
Twice With the Ruler|P area%8 cast3>next30|And then once more, because she was enjoying it
Slow Fuse|s x2.5 +40 r8 later2 a1 fire burn.6:3|She had forgotten about this one. So had you
Wheel Within a Wheel|s x1.9 +34 r8 later1 a2 lightning stun.25:1|They go round in opposite directions, and it makes people feel ill
Walk This Way|s x1.1 +20 r7 pull2 slow.6:2|A bit further. A bit further. Perfect
The Other Circle|s x2.9 +56 r8 later2 a2 mdef_down.6:3|You had been watching the wrong one
Load-Bearing Wall|p a2 shield:3 def_up:3 then>&ward_pierce:2 then>&steady|It is holding everything up. She would leave it, if she were you
Blueprint|s x1.7 +34 r9 a1 mark.6:3 slow.5:2|White lines on blue. You are the small figure, for scale
Chalk in Every Pocket|P moved3>next20,!slow:1|She leaves a bit of a line, wherever she goes. It is never quite an accident
Snaps the String|P every3>next30 acc+4|It leaves a perfectly straight blue line. You are standing on it
Measures Twice, Casts Once|P still>acc_up:2,free|The other way about is how they lost the east wing
# gw_origin_mage school:arcane
A Hundred Years Ago|P area%26 matk%10 start>empower:4|She was passing, and it seemed like a good place to put one
First Principles|P matk%16 ign%12 cast4>grow3:pow:6|Everybody else copied it from somebody. She was there
All Laid Out Beforehand|P area%16 fresh%22 mpregen%2|She likes to get things ready the night before
You Have Been Standing on It|s x4 +150 r9 later1 a2 slow>x1.3 hit>!root:1|For a while now
Circle the Size of the Field|s x2.6 +110 everyone later2 stun.4:1 uses2|You cannot see it from here. You would have to be a bird
The Last Line|s x3.2 +120 r10 a1 ign.3 late>x1.35|She drew it. That was all that it needed
Rubs Out the Ground|s x3 +135 r10 a2 steel>x1.3 hit>!root:1,!def_down:3|She drew it again afterwards. There is a tree that was not there before. She thought it looked better
First Circle Anybody Drew|b empower:4:.45 mindward:4 then>&next30,copy,mp20|It is a bit wobbly. There is a handprint next to it, quite a small one
Wrote It in the Stars, in Case|d everyone r11 mark1:4 slow1:2 then>&acc_up:4,late15|There is the plough, there is the swan. There is a note about you
`;
