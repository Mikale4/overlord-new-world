// The racial advancements and awakenings of ghosts, angels, fallen angels and automatons.
export default `
# ra_wraith school:racial
m
Cold Comes First|d a1 r5 slow.7:2 atk_down.4:2 many>!mdef_down:1|The milk froze. The cat went out
Reaching Cold|m x1.4 cold steal.3 mp need:none|It went in at the front of your coat, and it was looking for something
Grave-Wind|s x1.3 negative push1 slow.4:2|All of the doors, one after another, along the whole of the corridor
Winter in the Room|P dtype:cold:10 ail%7 every4>nova35:cold|You can write your name on the inside of the window
Old Hunger|P drain%5 killheal%12 kill>grow2:pow:6|It is not food that he is after. It is only that you are so warm
Tatters|P eva+6 def+2 hurt.3>!slow:1|You put a sword through it. There is already a hole there. There are forty
Long Reap|m x1.5 l3 negative slow.5:2 mp need:none|It was the grass that lay down first
Chill Touch, Longer|s x1.6 cold steal.5 atk_down.6:2|You can go now, he said. You could not feel which way
Lamps Burn Blue|d a2 r6 mdef_down.7:3 fear.45:2|They went small first, and then they went blue, and then they all leaned the one way
Through You|s x2.3 negative l5 def_down.5:2 slow>x1.3|He was only going to the other side of the room
Dead of Winter|s x1.9 a2 cold slow.8:2 frozen.2:1 then>&ward_cold:3|There were birds on the ground, under the hedge, like pears
What He Came For|m x2.6 negative steal.5 low.4:1.3 mp need:none|He looked at it, and he put it in his sleeve, with the others
Candle Smoke|P foefall>mp5,sp5|One goes out, and he is a little warmer
Scythe Against the Doorframe|P start>!atk_down:2|He has stood it there while he looks for your name
No Footprints in It|P moved4>ward_cold:1,hidden:1|It snowed all night, and nobody came up the path
f
Quiet Comes First|d a1 r6 silence.55:2 slow.3:2 silence>x1.2|There was an owl. There was a stream. There was a clock
Pale Hem|b eva_up:3:30 mp then>!slow:1|There was something white, going round the corner, and you were sure that there had not been a corner
One Cold Finger|s x1.4 cold def_down.5:2|She put it here
Never Raised Her Voice|P ail%10 mdef+4|She has not needed to since she stopped having one
Weeping at the Ford|P pres%8 matk%6 wis+1|It is your shirt that she is washing
Footsteps, None|P opener%15 eva+5 moved3>hidden:1|There is a wet patch, on the stairs, on every other step
Stops the Clock|s x1.5 negative delay.7|It says ten past three. It has said it in every house she has been to
Breath on the Glass|d r7 mark1:3 mdef_down.7:3 fear.4:2|It was on the inside. It spelt you
Bring Them With Her|s x1.4 a1 negative steal.3 silence.35:1|There was a whole row of them behind her, holding on to each other's sleeves
The Keening|s x1.8 self a3 sonic fear.5:2 atk_down.4:2|You find out who it is for in the morning
Say Goodbye|s x2.6 cold low.4:1.35 silence.5:2|She let you. You did not have the breath for all of it
White All Over|p a3 eva_up:4:25 mdef_up:4 hidden:1 mp|It snowed, and it covered up the lot of you, as though somebody had drawn up a sheet
Hair Full of River|P near.35>!wet:2|It is still dripping, after all these years
Knows Your Middle Name|P foecast.3>!silence:1|She says it quite softly, from just behind you
Set the Table for Nine|P matefall>empower:3|There are eight of you. She did say she could count
# rw_grim_reaper school:racial
m
Last Appointment|P finisher%35 matk%12 atk%12|He is never early. He does wait on the step for a bit, sometimes
The Scythe Is Older|P ign%14 crit+8 critdmg+25|It was a sickle, at first. It was a stone. It was a long time ago
Everyone, in the End|P tenacity%40 mdef+7 curse.3>!atk_down:1|He has not got a grudge. He has a list
It Is Time|m x3.8 negative exec.25 mp need:none|You had just put the kettle on
Harvest of the Whole Field|m x2.2 a3 self negative low.5:1.4 bleed.5:3 mp need:none|He went up it, and he went down it, and he stopped to look at a hare
Hourglass, Turned|d everyone r9 slow1:2 def_down.7:3 mdef_down.7:3|He had a small one for each of you, and he set them down all along the wall
Turns Your Candle Down|d r9 slow1:3 def_down1:3 then>late25|There is not a lot of wax left in it, either
Wide Black Swing|s x2.3 a3 self slash half>x1.4 kill>sum:wraith:4|It went through the corn, and the fence, and the regiment
Moves You Up the List|s x2.7 r9 negative perill.2 hit>!mark:3|There was a gap at half past four
f
Kind About It|P healed%14 ail%20 matk%8|She sat with you for a while. She asked you about the garden
Black Butterfly|P fresh%16 hurt.25>slip3|It came in at the window, and it sat on your sleeve, and it opened, and it closed
Two Coins|P mpregen%3 killheal%22 mdef+5|She gives them back, if it was a child
Close Your Eyes|s x3.6 negative exec.2 charm.4:1|There. That was not so bad
Garden With No Gate|s x2.1 a4 r9 negative sleep.4:2 slow.5:2|There are poppies. You do not remember coming in
Not You, Not Today|h r7 revive.7 @regen:4 mp then>~atk_up:3|She looked at the list again, and she tore a small bit off the bottom of it
Holds Your Coat|d r8 mdef_down1:3 slow.8:2 then>strip,!def_down:2|You will not be needing it, where you are going. It is quite mild
Walks You Home|m x3 need:none negative half>x1.35 kill>&hp12|It is not far. It turned out to be just over there
Moths Come Out of Her Sleeve|s x.45 *8 a2 r9 negative crit20 many>!blind:1|They only want the light. You had some
# ra_poltergeist school:racial
m
Whole Kitchen|s x.55 *4 r6 blunt many>!def_down:1|Here comes the ladle. Here comes everything that the ladle knows
Dresser|s x1.6 r5 blunt stun.3:1 lone>x1.3|He had to have a bit of a run at that
Drawers, All of Them|s x1.1 self a1 pierce push1|It was the one with the knives in it that you wanted to watch
Temper|P matk%9 hurt.3>dmg30:blunt|He was a very quiet lodger, till they moved his chair
Heavier Than It Looks|P skill%7 ign%6|It was a grand piano
Never Runs Out of Plates|P thrift%12 echo%6|He puts them back together, in the night, so as to have them again
Up to the Ceiling|d r6 stun.4:1 def_down.6:2|You could see that nobody ever dusts up there
And Down Again|s x1.8 blunt slow.5:2 hit>push1|There
Bed, Curtains, Priest|s x1.4 a1 r6 blunt slow.5:2 atk_down.4:2|They had sent for him specially
All of the Cutlery|s x.5 *6 r6 pierce bleed.4:3 bleed>x1.25|It hung there, for a moment, all pointing the same way, like fish
House Falls On You|s x2 a2 r5 blunt stun.35:1 crowd>x1.25|He did live there as well. He had not thought about that
Rage of the Back Bedroom|b empower:4:.45 haste:2 crit15 mp then>nova40:blunt|There are eleven dents in the door, and they are all of them on the outside
Slams It Twice|P hit.3>dmg20:blunt|The second one is for the neighbours
Cannot Abide a Straight Picture|P cursed>next25|He was calm until you did that
Left the Tap On|P every3>!wet:2|All of them. Upstairs too
f
One Chair|d r7 fear.6:2 def_down.4:2 then>!slow:1|It was over there. It was a hand's breadth over there
Waits|b hidden:2 empower:2:.3 mp|You put it back. You sat down in it. You told yourself about the floorboards
Flying Stars|m x.7 *2 r7 pierce bleed.5:3 mp need:none crit>next25|She has found something with a better edge on it than plates
Knock, Knock, Nothing|P ail%12 pres%5 step>!fear:1|It is three, and then a stop. And then, when you have breathed out, it is one
Good Throwing Arm|P acc+7 miss>dmg25:blunt|She used to skim stones. She does have rather a lot of time for it now
Under the Stairs|P trait:slippery near.35>slip3|There is a small door. You had always thought that it was painted on
Candle Goes Out|d a1 r7 blind.6:2 silence.3:1|And then the next, and then the next, coming down the passage to you
Marbles|s x1.2 a1 r6 blunt slow.8:2 stun.2:1 many>next20|One rolled out from under the bed. It was quite enough
From Behind the Picture|s x1.7 crit20 pierce fear>x1.35|The eyes did follow you. Then they went off ahead
Everything in the Room Looks at You|s x1.8 a1 blunt fear.5:2 mdef_down.6:2|The dolls went first
That Chair, Very Fast|s x2.6 blunt crit20 delay.5|She had been waiting since Michaelmas
Music Box|d a2 r7 sleep.35:2 fear.4:2 slow.4:2|You had buried it. You had taken the key out, and you had buried the key
Hides Your Keys|P step>!root:1|They are in the bread. You will never look in the bread
Three Knocks Under the Table|P start>!fear.4:1|Two for yes. Three is not a thing it is meant to do
Breathes on the Mirror|P still>copy|And draws a face in it. It is quite a good likeness
# rw_nightmare school:racial
m
Under Every Bed|P opener%24 ail%20 trait:zoc|He is in seventy houses, tonight, and he has got one long arm to spare
Bigger in the Dark|P matk%15 area%18 night%12|You had got the lamp lit, and he was only about the size of a horse
Made Out of Everything You Threw Out|P taken%9 thorns%16 regen%2|There is the bear. It has got a good deal to say to you
The Room Turns Over|s x2.2 a4 r9 blunt stun.35:1 push1 fear>x1.3|You are all on the ceiling. It is only that now the ceiling is the floor, and here comes the wardrobe
Cannot Wake Up|s x3.6 negative sleep.45:2 fear.6:2|You did wake up. You got up, and you went down, and he was in the kitchen
Whole Street of Doors|s x.7 *7 r8 blunt def_down.4:2|There was a knock on every one, all at the once
Stairs Down, Only Down|d a2 r9 root.6:1 fear.5:1 slow1:2 then>&next20|You have been past this landing. You were in your nightshirt
Teeth Come Loose|s x2.6 r9 negative fear>x1.45 hit>!atk_down:3|One, and then another one, and you are holding them
Grown-Up at the Foot of the Bed|u sum:colossus:1:5 then>!fear:2|It has your father's hat on. It does not have your father's face
f
Dreams You First|P first+1 matk%12 start>!sleep.2:1|You were in it. You had your good shoes on. She did not see how it came out
Every Corner|P ail%16 moved3>!fear:1|You have not looked in that one
Never the Same One Twice|P fresh%24 echo%12 every3>copy|There was one with teeth. There was one with your teacher in it. There was one that was only a field
Corridor That Goes On|d everyone r9 slow1:2 fear.55:2 def_down.6:3|You have passed that vase. You have passed that vase
You Were Falling|s x3.7 negative ign.4 stun.4:1|You always wake up, just before. There was not a before
Lullaby, Backwards|s x2 a3 r9 sonic sleep.5:2 mdef_down.7:3|It is lovely. Your mother used to sing it, going out of the room, with her face to you
Paints the Window Black|g r8 a3 ground:smoke:3 then>!blind:2|You drew the curtain, and there was another curtain
Tucks You Back In|d r9 sleep.65:2 then>stretch1,!mark:2|It was all a dream. Go back to it
Hundred Little Hands|s x.5 *7 a2 r9 cold slow.4:2 fear>x1.25|Pat, pat. They only want to see who you are
# ra_phantom_mage school:racial
m
Finished It Anyway|s x1.4 arcane full>x1.25|He handed it in. Nobody could pick it up
Chapter Nine|s x1.2 negative mdef_down.6:2 hit>next15|It is the one that did for him. He thinks that he has found out why
Pen That Writes Itself|b empower:3:.3 mdef_up:3 mp|He is holding it. It is only that you cannot see that bit
Marks Out of Ten|P acc+6 int+1 cast3>!mark:2|They gave him a four. He has gone back, since, and he has haunted the four
Reads Through the Cover|P ign%10 thrift%8|It does save such a lot of time in libraries
Up All Night|P mpregen%2 matk%6 night%6|He has not got to be anywhere in the morning. He has not got to be anywhere
Proof|s x1.6 arcane ign.3 mage>x1.25|It goes on for eleven pages, and it finishes in your chest
Appendix|s x1.3 a1 arcane slow.5:2|It is mostly diagrams. You are in one
Objection Overruled|d r7 silence.6:2 dispel|They had all of them got questions. That was in the days when he could be asked
Defence of the Thesis|b shield:4 mdef_up:4 empower:4:.35 mp|There was one of him, and there were five of them, and a jug of water
Viva|s x2.6 arcane stun.3:1 clean>x1.25|It is the other one that he did not get
Published at Last|s x1.8 a2 arcane mdef_down.7:3 hit>!mark:2|There were nine hundred copies, and they have all of them landed on you
Ink Will Not Dry|P curse>late15|It says something different every time you look back at it
Coughs, for Effect|P foecast.35>!mdef_down:1|He gave up breathing some time ago. He kept the cough
Hat Goes Through the Hat-Stand|P dodge>next30 immune:root|He still hangs it up. It still falls
f
Forgot the Words|s x1.4 negative luck.4:1.8|Something, something, flame. Something, something, you
The Spell Did Not|s x1.1 arcane bounce2 miss>free|It went on without her. It has got quite good
Hum and a Half|h x1.3 r5 cleanse mp then>~next20|It is most of a healing song. There is a line of something else in it about a goat
Old Habit|P echo%16 matk%5 cast4>again|She put her hand out for her hat. There was a bang, and there was her hat
Absent-Minded|P tenacity%15 spelled.4>free|You did hit where she was. It was she that was not attending
It Will Come to Me|P mpregen%2 miss>mp6|It has. It is behind you
What Was the One With the Bees|s x1.5 a1 arcane poison.6:3|It was that one
Half a Curse|d r7 atk_down.7:3 slow.5:2 then>late15 then>!mdef_down:1|You will turn into a. You will turn into a small. Bother
Sorry, Were You There|s x1.7 negative sure def_down.4:2 hit>!mark:1|She walked straight through you. She had been looking for her glasses
Never Did Need Them|s x2.6 arcane sure kill>again|She opened her mouth, and she thought better of it, and it had already gone
Lost in Thought|s x1.8 a2 negative charm.3:1 silence.35:2|It is quite big, in there. You have all come in by the wrong door
Oh, I Remember Now|p a3 empower:4:.4 regen:3 mdef_up:4 mp then>free|She told you all of it, very fast, and she has gone and forgotten it again
Talks to the Chair|P callfall>mp10,empower:2|There was somebody in it, in about the year nine hundred
Walks Through the Bookcase|P moved3>free|She had forgotten that it was there. So did it, for a moment
Loses Her Place|P miss>free,next15|And finds a better one
# rw_specter school:racial
m
Whole Faculty of the Dead|P matk%15 inspire%6 foecast>&mp4|They meet on Thursdays. The minutes are extraordinary
Beyond the Reach of Notes|P mdef+8 eva+7 taken%6|You may write to him. It will be put on the pile
Work Goes On|P mpregen%4 laststand%28 thrift%14|There was just the one thing that he had wanted to check
Last Theorem|s x3.8 arcane ign.5 mage>x1.35 kill>free|There was not room for it in the margin. There is a little room left in you
Lecture to an Empty Hall|s x2.2 a4 r9 arcane silence.5:2 mdef_down.7:3|It is not empty. You had only looked at the seats
Eternal Candle|b empower:4:.5 regen:4 mdef_up:4 fortress:1 mp|It has been the same inch and a half since he sat down
Reads You Aloud|d r9 mdef_down1:3:.4 mark1:3 then>!silence:2|You are quite a short book. There is a mistake on the first page
Chalk Writes by Itself|b empower:4:.4 then>!mdef_down:2,free|It is his hand. It is just not him holding it
Cold Draught of Knowledge|s x2.4 a2 r9 cold mage>x1.4 hit>mp12|It went round the lecture hall, and everybody got a little wiser and a little thinner
f
She Is the Spell Now|P matk%14 echo%20 cast4>free,surecrit|There was a woman. She did use to stand about there
Light Through Smoke|P eva+11 regen%2 mpregen%2|You put your arm in. It came out smelling of violets, and it was a different arm
All the Words at Once|P area%20 ail%16 fresh%12|You heard your name in it, and the price of eggs
Said It Without a Mouth|s x3.6 arcane sure silence1:2 silence>x1.35|It is only that everybody knew
Fog of Every Evening|s x2.1 a3 r9 negative blind.7:2 slow.6:2|There was a light on, a long way off, and there was somebody in it who had left the door open for you
Forget This|d everyone r9 atk_down.8:3 mdef_down.7:3 dispel|Which hand did you hold it with
What Was the Word|s x3 r9 arcane then>free,ready|It was on the tip of where her tongue was
Goes Out Like a Lamp|b hidden:2 mindward:3 then>ready,mp20|She had only gone to find her glasses. They came back first
Half of a Lullaby|p a5 regen:4 mindward:3 then>&ward_negative:4,&mp12|She remembered the end of it this time
# ra_angel_knight school:divine dtype:holy
m
Heaven's Shield|b guard:2 def_up:3:.35 mdef_up:3|It is a very plain one. It has got a dent in it, which he is rather fond of
Stand in the Light|a r4 shield1:3 def_up1:3 then>~ward_negative:2|He moved a little to the left, so that it would get to you
Verdict, Flat of the Blade|m x1.5 holy stun.25:1 need:none hit>!taunt:1|He could have used the other side. He does want you to think about that
Halo Like a Rivet|P def+3 mdef+3|It has been hammered on
Vow|P cover%12 tenacity%25|There are eleven words in it. He has only ever broken the ninth, and it was a wasp
Slow to Wrath|P laststand%20 bane:undead:12 bane:demon:12|You are quite near the end of it
Wall of Wings|p a3 guard:1 shield:3|They go all the way round you, if you do not mind feathers
Judgement, Edge On|m x1.8 holy vs:undead:1.4 vs:demon:1.4 need:none ign.25|That was the other side
Come No Further|b taunt:1 fortress:1 regen:3 then>&ward_pierce:2|There is a line there. It is lit
All of Heaven, on the Edge|m x2.4 a1 holy def_down.6:3 need:none|It is not at all heavy, for him. That is what the faith is for
Gate of Dawn|s x1.8 a2 self holy blind.5:2 many>&shield:1|It opened a crack, and he was standing in it
Till the Last of You Is Home|p a4 def_up:4:.35 mdef_up:4:.35 regen:4 mindward:4|He is counting you past, and he has got his back to it
Stands Up Straighter|P bless>&acc_up:1|You do not notice it until you find that you have done it too
Lays His Sword Across the Door|P still>!taunt:1,ward_slash:1|Nobody has said that you may not come in. There it is, though
Writes to Their Mothers|P matefall>&def_up:3 pres%4|Himself. By hand. He has never missed one
f
Coming Down|m x1.4 c8 holy need:none full>x1.2|You had been admiring the star
Lance of the Morning|m x1.3 l4 holy def_down.4:2 need:none hit>&next15|It comes in low, over the hill, and gets everybody in the eyes
The Only Flap|b haste:1 cleanse then>&acc_up:1|There were four of you leaning into it, and it took her just the one
Chooses the Slain|P finisher%14 matefall>rage:3|She does look sorry about it. She has looked at you twice
Wind in Every Feather|P move+1 moved4>&haste:1|She is never quite standing on it
Song Before Battle|P inspire%5 atk%6 at3>&atk_up:2|It has got a very good second verse, but nobody has ever been alive for it
Through the Thick of Them|m x1.5 l5 holy def_down.4:2 need:none kill>&sp8|There was a sort of parting, after, all the way down
Up, and Then Down|m x1.8 c8 holy stun.35:1 need:none hit>!def_down:1|She took you with her for the first half
You Fought Well|h r6 revive.5 @atk_up:2|Up you get. There is a feast. There is not a feast yet
Spear Lets Go of Her Hand|m x2.6 r8 holy sure need:none clean>x1.3|It came back. It always comes back. It was in a bit of a state
Storm of Bright Wings|m x1.7 a2 self holy blind.4:2 need:none many>&next20|There were nine of them. She has eight sisters
Ride, Then|p a4 haste:2 atk_up:4:.35 acc_up:4 then>&stride2|There is one horse, and it is made of weather, and there is somehow room
Hair Full of Weather|P moved4>dmg25:lightning|She came through a cloud on the way. Some of it came with her
Raises a Horn to You|P crit>&sp5|Mead, in the end. First there is the other business
Third Time Around the Tower|P every3>stride3,acc_up:1|She is waiting for you to look the wrong way
# rw_heavens_blade school:divine dtype:holy
m
Sword Heaven Kept|P atk%14 dtype:holy:16 every4>&ward_negative:1|It was in a case, with a small brass plate. The case is empty, and the plate says "Back soon"
Not by the Tide|P def+7 mdef+6 tenacity%40 resist:negative:25 foecast.35>dmg30:holy|The tide came in. It went round
Who Goes There|P trait:zoc cover%20 bane:demon:22 bane:undead:22|He does ask. He has never needed to ask it again
Sentence Carried Out|m x3.8 holy vs:undead:1.4 vs:demon:1.4 need:none big>x1.3|He read out the whole of it first. You did have the right to that
Doors of the City|b fortress:3 taunt:2 shield:4 mdef_up:4|There are twelve, and each one is one pearl, and he is in front of all of them
Morning Falls on Everyone|m x2.2 a3 self holy blind.6:2 def_down.6:3 need:none|It does not pick
Draws It One Inch|d a3 self fear.6:2 blind.5:2 then>&atk_up:3|It was enough. They could all read what it said on the blade
Never Sat Down Once|b fortress:2 regen:5:.07 then>cleanse,&shield:2|Four hundred years on that step. Somebody did bring him a chair
Oath, Said Aloud|p a5 guarded:1 def_up:4:.4 then>&ward_negative:4|All of it, from memory, while they were charging
f
Point of the Spear|P ign%12 first+1 moved4>surecrit|There is all of Heaven behind it, and it goes down to about the size of a pin
Nothing Above Her|P move+1 atk%8 foefall>stride3|There is a bit of sky, and she has asked it to wait
Horse of the Wind|P run%6 killheal%14 regen%2|It is white, and then again it is just the cloud
Straight Down From the Sun|m x3.8 c10 holy ign.4 need:none|She started on Monday
Nine Sisters Riding|m x.65 *9 holy @haste:1 need:none|There is always one of them who is late. That is the one that will get you
Bring the Brave Home|h a3 r8 x1.8 cleanall atk_up:4:.4 then>~haste:2|She did not leave a single one of you lying there. Some of you were quite comfortable
Catches the Falling|a r8 guarded1:2 shield1:4 then>~haste:2,~hp15|You had got as far as the second-floor windows
Shield Like a Sunrise|m x2.3 a2 self holy push2 need:none grave>x1.3 hit>!blind:2|She only turned round. She had it on her arm at the time
Names Read From the Wind|d r10 mark1:4 def_down1:3 then>&acc_up:3,late20|Yours was in the middle. She read it twice
# ra_archangel school:divine dtype:holy
m
From Above|s x1.4 r8 mage>x1.2|You looked up. It is what everyone does, and it is a mistake
Weighed|d r8 def_down.7:3 mdef_down.7:3 then>spread then>!mark:1|It was a feather, on the other side, and you went down with quite a bump
Voice Like a Bell|s x1.1 a1 sonic stun.25:1|"Well," he said, and all of the pigeons left
Sees the Whole Board|P acc+7 far%4 range+1 matelow>~def_up:1|He does play. He plays it with bishops, mostly, and he wins
Sword on the Lectern|P matk%8 bane:demon:14 bane:undead:14|He has not had to pick it up for some time. He has it there so that people can see it
Rank and File of Heaven|P inspire%6 tenacity%18 every4>&next20|There are nine ranks of them. He knows where each of them ought to be standing
Struck From the Book|s x1.7 r8 dispel silence.4:2 hit>!mark:2|It was only a small line, with a ruler
Column of Noon|s x1.5 r8 a1 blind.5:2 many>&mp4|It is the one time of the day when you have not got a shadow to stand in
Kneel to That|d a2 r7 atk_down.7:3 slow.6:2 then>!def_down:1|It is not to him. He would like that to be quite clear
Sword of the Seventh Day|s x2.6 r8 ign.3 vs:demon:1.3|He was supposed to be resting
Court Is in Session|s x1.7 a2 r8 mark.7:3 def_down.6:3|All rise. Well, those who can
Blessing of the Host|p a4 empower:4:.35 atk_up:4:.35 mindward:4 mp|There is a noise like a great many people all putting on their helmets
Turns the Page|P every4>&mdef_up:1|You had not noticed that he was reading. You had not noticed that it was about you
Even the Dust Stands Up|P callfall>&shield:1|It was told to. It was told very politely
Cannot Be Bribed|P immune:charm foebuff>!mdef_down:2|They have tried money. They have tried a very large fish
f
Shines|s x1.2 a1 r8 grave>x1.3|She does not aim it. It is just that you were in the way of where she was looking
Arrow of Glad Tidings|m x1.4 r9 holy mp need:none hit>&acc_up:1|It has got a small scroll on it. "Fear not". It is a bit late
Warm, All at Once|h x1.3 r7 regen1:2 then>~next15 night>~hp6|It was February
Bright Enough for Everyone|P area%14 heal%7|There is a village that gets its harvest in at midnight, whenever she comes
Six Pairs of Eyes|P acc+6 foecast>!mark:1|Some of them are on the wings. She has got long lashes on all of them
Glad to See You|P pres%8 healed%7 cha+2|She is, too. It is enough to make you check behind you
Three Bright Notes|s x.65 *3 r8 many>&hp3|One is for the morning, and one is for mercy, and she has forgotten what that one is for
Rainbow, With Consequences|s x1.4 a2 r7 charm.25:1 blind.5:2|It has got both of its ends in you
Carried Up|a r6 haste1:2 cleanse mp then>~ward_pierce:2|Only as far as the steeple. You could see your house
Star Over the Stable|s x2.5 r9 crit20 night>x1.25 hit>!mark:1|You had been told to follow it. You had not been told what to do if it followed you
Glory|s x1.8 a2 r8 def_down.6:3 blind.5:2 many>&next20|It is not to be looked at. There is a card on the door
Everybody Sing|p a4 regen:4 empower:4:.3 haste:1 mp|She has put you with the altos
Halo on One Side|P dodge>&mp3 cha+1|She has been asked about it. She says it is more comfortable
Laughs in the Wrong Place|P foemend>&hp3 cha+1|It was a solemn moment. It is much better now
Leaves the Gate Open|P mended>&regen:1 heal%5 matelow>~sp10|It is not that she forgot. She says somebody might come late
# rw_seraph school:divine dtype:holy
m
Nearest the Throne|P matk%16 mdef+7|He has not turned round in all this time, and he can tell you what is in your pocket
Six Wings, Two to Cover the Face|P tenacity%35 area%16 spelled>&mdef_up:1|It is not for his sake. It is for yours
Law Before There Was Land|P ign%16 bane:demon:22 bane:undead:22|There were only the two rules, then, and nobody to break them, and he was still a bit worried
Final Day|s x2.3 a4 r10 vs:undead:1.4 vs:demon:1.4 def_down.7:3|There were seven trumpets, and there was a lunch, and then there was this
Burning Coal, From the Altar|s x3.8 r9 burn1:3 silence.6:2|He put it on your tongue, with tongs. You have not told a lie since
He Has Looked at You|d r10 stun.6:1 def_down1:4:.4 mdef_down1:4:.4 dispel|He was not angry. That was the worst of it
Closes the Book|s x2.9 r10 holy half>x1.4 kill>&purge|There was only the one page about you. He has read it
Wheels, and Eyes, and Fire|d a3 r9 mark1:3 fear.5:2 then>empower:3|You looked at it for a moment too long. It had been looking for longer
Says It Once|p a6 mindward:4 empower:3 then>&ward_fire:4|They wrote it down in eleven languages. It does not mean the same in any of them
f
Made Out of Morning|P matk%13 regen%2 mpregen%3|You can see the bedposts through her
Nobody Has a Shadow|P area%22 ail%14 acc+8|You did have. It is behind her, with the others. She will let you have it back
Laugh That Started the Stars|P heal%15 inspire%6 every3>&cleanse|It was the bit about the hedgehog
First Light, Again|s x2.2 a4 r10 blind.6:2 mdef_down.7:3|She does so like that part. She asked if they could have it once more
All of Heaven, Through a Keyhole|s x3.7 r10 ign.4 sure|She did it with her finger and her thumb. You are to put your eye just there
Open the Windows|p a5 empower:4:.45 regen:5 haste:2 cleanall mp|And there were larks
Spills a Little Noon|g r9 a3 ground:holy:3 then>!blind:2,&hp10|She had her hands full. It went all over the floor, and everybody could see
Hugs Everybody at Once|h x1.7 a5 r8 regen1:3 then>&rage:2,&cleanse|Six wings. It turns out that is what they are for
Star in Each Hand|s x1.4 *2 r10 holy night>x1.3 crit>free|This one, or this one? She threw them both in the end
# ra_guardian_angel school:divine dtype:holy
m
Between You and It|a r6 fortress1:1 @guard:1 mp|He was just there. He has been just there since you were four
Arm Across|a r5 shield1:3 def_up1:3:.35 mp then>~ward_pierce:3|The cart went by. You never did find out why you had stopped
Steady|h x1.4 r5 cleanse then>~def_up:2|He has got you by the back of the collar
Never Looks Away|P cover%16 mdef+2 matelow>~ward_pierce:2|He has not blinked since the christening
Takes It Instead|P hp%8 def+3 fort+2 mate.3>def_up:1|There is a scar there that was going to be yours
On the Doorstep|P trait:zoc tenacity%22 heal%6|There is something under the bed. It has met him. It has asked to be let out
No|s x1.5 push2 atk_down.6:2|It is quite a short prayer
Whole of the Wing|p a3 shield:4 mdef_up:3 mp then>&ward_fire:3|There is a dry place, just the shape of the lot of you, and it is coming down in sheets
Let Go of Them|s x1.7 vs:undead:1.4 vs:demon:1.4 stun.3:1|He did not say it twice. He did not have a twice in mind
Not on My Watch|h r6 revive.55 @guard:2|He has got a watch. It has stopped at the only time that it did happen
Every One of Mine|p a4 guard:1 def_up:4:.3 mdef_up:4:.3 regen:4 mp|There are eleven of you. He has got quite long arms
Stood in the Road|b fortress:2 taunt:2 regen:4 mp then>&def_up:2|There was a whole army. They had wondered about it for a bit, and they went home by the coast
Has Been Counting Heads|P every3>&def_up:1|Nine. He counts them again. Nine
Sleeps Standing Up|P immune:sleep still>&hp2|He does not, in fact, sleep. It is only that they worry
Broken Feather, Kept|P critted>&shield:2|There is one for each of them that he was late for. He has not got many
f
Hand on the Shoulder|h x1.5 r5 me>~shield:2|You looked round. It was still warm
There, Now|h x1.1 r6 cleanall then>~mindward:2|It was only a dream. It was not only a dream, but it has gone
Night-Light|p a2 regen:3 mindward:3 mp night>&shield:2|It is a small one. It is shaped like a hen
Pain Stops|P heal%13 wis+2|She has it. She has put it somewhere where it will not hurt anybody
Knows All the Bedtimes|P mpregen%2 mdef+4 mended>&sp3|There are four thousand and six of them, and there is one of you who is reading under the covers
Hums While She Works|P healed%8 inspire%4 heal%4|It is in the kettle, and it is in the wind, and it is how you know that you are getting better
Tuck Them In|h x1 a2 r6 shield:2 then>&mindward:2|Feet as well
Not for You, Dear|d r7 atk_down.8:3 silence.5:2 then>late15|She took it out of your hand, and she put it up on the high shelf
Kiss It Better|h x2 r5 cleanse regen1:3 then>~next20|It is not in any of the medical books. It ought to be
Second Chance|h r7 revive.65 @regen:3 then>~def_up:3|She had a word with somebody
Everyone Sleeps Soundly|h x1.4 a3 r7 cleanse mdef_up:3 night>&hp8|There was thunder, all night, they said. You had not heard a thing
Light on the Landing|s x1.7 a2 blind.6:2 vs:undead:1.5 fear.35:2|It is only for the little ones. It does go straight through the big ones
Bread and Milk|P mend.4>~sp10|Eat it. No. All of it
Lifts the Latch|P callfall>&hp4 heal%4|Come in, come in. There is always one more bowl
Sings It Wrong on Purpose|P matelow>~regen:2|Because it makes them laugh, and you cannot cry and laugh
# rw_heavens_grace school:divine dtype:holy
m
Always|P cover%25 hp%12 def+4 matefall/2>guard:2,rage:2|It is the whole of his job
Would Not Let Go|P undying taken%8 tenacity%35|They did pull. There were nine of them pulling
Gentle Until He Is Not|P laststand%35 heal%12 bane:demon:20|He had put you down first, and he had asked you to shut your eyes
All the Hurts in the World|h x2.1 a5 r9 cleanall @def_up:4:.4|He held out his arms, and they came to him, like birds
Hand of Grace, Closed|s x3.6 stun.45:1 atk_down.8:3 vs:demon:1.4|You would hardly know that it was the same hand
Under His Wing Until Morning|p a5 fortress:2 shield:4 regen:4 mp|You can hear it, going round, out there. It cannot find the way in
Carries You Up the Hill|h r8 x2.2 then>~haste:2,~purge|You said you could walk. He did not say anything
Last Door in the World|p a5 guarded:1 shield:4 then>!root:2|He has his back against it. It is not going to open
Forgives You Anyway|s x2.7 r9 holy ill>x1.2 hit>!atk_down:4,!silence:1|That was the worst of it, everybody said
f
Balm|P heal%24 mpregen%3 mend.3>&hp4|It was only the hem of her sleeve
No One Dies Tonight|P healed%18 inspire%8 mdef+5|She has told them. They have gone to tell him
Every Tear Kept|P regen%3 echo%14 heal%8|There is a bottle, on a shelf, with your name on. It is quite small. You have been very brave
Rain of Mercy|h x2.4 a5 r9 cleanall then>&ward_fire:3|It rained on the wheat, and it rained on the wall, and it rained on the men behind the wall, and they looked at their hands
Get Up, Sweetheart|h r8 revive1 @haste:2 then>~atk_up:3|There is toast
Too Kind to Look At|s x2 a4 r9 charm.45:1 atk_down.7:3 blind.4:2|You had been so angry. You had carried it all that way
Blows Out Your Fever|h a4 r8 x1.5 cleanall then>&mindward:3,&sp10|One breath, like a candle, and there was a smell of rain
Knits a Whole Heart|h r7 revive.8 then>~def_up:4,~ward_blunt:4|Plain, purl, plain. There was a bit missing. You will not notice
Everything Is All Right Now|d a4 r9 sleep.45:2 atk_down1:3 then>&hp12|And for a little while, it is. They put down whatever it was that they had
# ra_fallen_archangel school:divine dtype:negative
m
Host Still Answers|p a3 atk_up:3:.25 empower:3:.25 mp then>&ward_holy:3|He said it quite quietly. You heard them all stand up
Black Sermon|s x1.3 a1 atk_down.4:2|He took as his text the bit that they had left out
Stripped of Rank|d r7 def_down.7:3 mdef_down.7:3 then>!atk_down:2|He knows how it is done. He was there when it was done
Commands, Still|P inspire%6 pres%8 foefall>&atk_up:1|Nobody has ever told him that he could stop
Greatsword, Once Blessed|P atk%8 matk%8 hit.25>dmg25:negative|You can still make out some of the writing, down by the hilt. He has gone over it with a file
Long Way Down|P laststand%20 tenacity%20 low>nova55:negative|It was nine days. He had thought of a number of good answers by the Wednesday
First Legion|s x.5 *5 r7 pierce fear>x1.2|They still fly in step
Heaven Does Not Hear You|d r7 silence.7:2 mdef_down.6:3 then>wither4:mdef:4|He has tried it from here. It is the angle
Fall In|a r7 again atk_up1:2|You were already on your feet. You do not remember that
Throne of Cinders|s x2.6 burn.7:3 ign.3|He has not sat in it. It is for guests
Rebellion|p a4 atk_up:4:.4 haste:2 mindward:4 mp then>&ward_holy:2|There were those who said no, as well. He does not blame them. He has written down who they were
Dark Descends in Ranks|s x1.8 a2 r7 def_down.6:3 fear.4:2 many>empower:3|Dressed by the right
Ash on His Collar|P spelled>dmg35:fire|It is always falling. You only see it when he stands still
Still Salutes the Gate|P start>&mindward:2|Every morning. Nobody has ever saluted back
Took His Oath Twice|P foecast>grow1:pow:6|Two different ones. He has kept both, up to now
f
Down Because She Did|d a1 r6 slow.6:2 def_down.5:2 then>!mark:2|She only stepped off. She had not looked to see who was holding on
Torn Banner|p a2 empower:3 regen:2 mp|It was white. It is a much better colour now
Kiss of the Fallen|s x1.4 steal.4 charm.25:1|It tasted of smoke, and a little of pears
They Would Follow Her Anywhere|P inspire%7 healed%8 mended>&next20|It was a poor sort of an anywhere. They have got it quite nice
Falling Is a Kind of Flying|P move+1 hurt.25>stride3|There is just the one bit of it that is different
Beautiful, and Knows It|P pres%10 ail%7 near.3>!charm.25:1|They did think of asking her to stop
Feathers, Burning|s x1.4 a1 r7 fire burn.7:3 kill>blast40:fire|They come down so slowly. You had put out your hand
Turn One of Theirs|d r6 charm.55:1 atk_down.5:2 then>spread|What do they pay you? No, but what do they tell you that they pay you
Host Comes at a Whisper|s x.6 *5 r7 bleed.4:3 hit>!def_down:1|She had only said "please"
Everything You Prayed For|s x2.5 crit15 mdef_down.7:3|She had them all in a box. She has let you have them all at once
Choir With One Voice Missing|s x1.8 a2 r7 sonic silence.4:2 stun.2:1 many>!atk_down:1|You can hear just where it ought to have been. That is where she comes in
Crown of Black Feathers|p a3 empower:4:.35 atk_up:4:.35 shield:3 mp|There was one for everybody
Follows Her Down|P matefall>empower:3,haste:1|You would have as well. That is what she is for
Singed at the Tips|P resist:fire:25 hurt.25>!burn:2 mdef+3|She will not have them trimmed. She earned that
Knows the Old Hymns|P cast4>&mp5|She sings them right through, and only changes the name
# rw_lord_fall school:divine dtype:negative
m
Morning Never Forgave Him|P matk%14 atk%10 ign%10|It gets up every day, and it looks the other way
Third Part of the Stars|P inspire%14 pres%14 callfall>&rage:2|He has them all by name. There is one who is called Barnaby
Better to Rule|P tenacity%40 mdef+6 hp%10 resist:holy:25 spelled>next30|It is very hot, and there is no post, and it is his
Everything Falls|s x2.4 a4 r9 blunt def_down.8:3 slow.5:2|He held out his hand, with a stone in it, and he let go, and he was not talking about the stone
Sword That Cut the Sky|m x3.8 negative ign.5 mp need:none full>x1.3|You can see it on a clear night. They call it something pretty
Oath of the Lost Host|p a6 atk_up:4:.45 empower:4:.45 fortress:1 mp|They swore it all the way down
Offers You a Chair|d r9 charm.5:1 mdef_down1:3 then>!silence:2|It is a very good chair. There has only ever been the one like it, and he left it
Kingdom of the Floor|g r9 a4 ground:unholy:3 then>!slow:2,&mdef_up:2|He looked at what there was, and said it would do
Remembers the View|b empower:5:.45 night>haste:2 then>ward_holy:4|He does not talk about it. You can see it in how he looks up
f
Loveliest Thing in the Pit|P pres%22 ail%14 dodge>!fear:1|There is one lamp down there, and everybody has got it turned round to where she sits
All of Them Fell for Her|P inspire%12 cover%10 regen%2|It was meant to be a joke. She did not find out for a hundred years that it was also the truth
Night Has a Queen|P matk%15 night%10 every4>nova40:negative|They had been managing with a sort of committee
Bring It Down Here|s x3.7 pull3 stun.4:1 def_down.7:3|She crooked her finger at it, and it was quite a large bit of Heaven
Black Rose Window|s x2.2 a3 r9 mdef_down.8:3 charm.3:1|There is a picture in it. It is you, and you have got wings, and you are looking back
Come With Me|d everyone r9 charm.45:1 atk_down.7:3 night>&empower:3|She held out her hand, and it was only that nobody ever had
Bites the Apple Again|h self x2 none then>empower:4,rage:2|She had been told what would happen. She had two
Hair Down, Wings Down|s x2.3 a4 r9 negative blind.6:2 night>x1.3 many>hidden:1|It got dark so prettily that nobody ran
Every Prayer She Kept|p a5 empower:4 mindward:3 then>&ward_holy:4,&mp12|People still send them. She has a box
# ra_knight_ruin school:divine dtype:negative res:sp
m
Spends Himself|m x1.7 negative hp.06 need:none kill>hp12|He keeps the change
Black Iron Vow|b hp.06 atk_up:3:.35 mindward:3 then>surecrit|There were eleven words in it. He has got it down to two
Ruin-Edge|m x1.4 negative def_down.7:3 need:none half>x1.2|It leaves a sort of a grey mark. Nothing will grow on you there
Nothing Left to Save|P laststand%30 low>surecrit,rage:3|He has looked. He had one good thing, and he put it down somewhere
Coin of the Body|P hp%10 killheal%10 kill>grow2:def:6|It is about time that somebody paid him back
Wreck of a Knight|P atk%9 thorns%8 hurt.3>next20|There is a favour, still, tied on to the arm. It used to be a blue one
Break the Altar|m x1.8 negative dispel need:none|He knew which stone to hit. He had carried it up there
Owe You Nothing|m x1.5 negative steal.5 need:none hit>grow2:atk:4|He never did like to be in debt
Wade Through It|m x1.6 c6 hp.05 push1 fire burn.5:2 need:none|It was fire. It was only fire
Cost of It|m x2.8 negative hp.1 need:none half>x1.35|He did not ask how much. He never has asked
Down With Everything|m x1.8 a2 self negative hp.08 slow.6:2 need:none|There was a chapel there. There was a rather nice yew
Last Coin|b hp.1 atk_up:4:.5 haste:1 crit15 me>next40|He turned it over, and it was the same on both sides, and he put it down
Nails His Own Boots Down|P hurt.3>def_up:2,rage:1|So that he would not be tempted, he says
Breaks a Fine Thing First|P kill>grow2:atk:5|It gets easier. He would like it not to
Black Candle in the Helm|P night%6 near.2>!fear:1|You can see it through the visor. You wish it was an eye
f
Makes You Pay|m x1.5 negative steal.35 need:none me>x1.3|There is a small charge
Red Ledger|d r6 mark.9:3 bleed.7:3 then>!def_down:1|She has got you down for a cloak, and a horse, and a brother
Hem of Thorns|b hp.05 atk_up:3 then>ward_slash:2|It gets to her as well. She does not have it taken up
Interest|P drain%6 exploit%8|It does mount up so
Pretty Ruin|P half>hp10,haste:2 thorns%8|There is ivy on her. She is thinking of having an owl
What You Did to Her|P avenge%30 atk%5 matelow>next30|You were not there. You will do
Scythe the Pews|m x1.4 l4 negative bleed.6:3 need:none|They had all of them been sitting so straight
Collect|m x1.7 negative steal.4 perill.15 need:none|She has come about the brother
Bleed for Me|d r6 bleed1:3 atk_down.6:3 mdef_down.5:3|You did say that you would. You had flowers
Line Drawn Under It|m x2.6 negative steal.5 low.4:1.3 need:none bleed>x1.25|She drew a line under it, and she drew it through you
Waltz in the Ashes|m x.6 *5 negative need:none half>x1.25|There was no music. She had burnt the music
Your Turn to Fall|m x2 negative stun.35:1 def_down.7:3 need:none|She let go of your hand, at the top. That is how it was done to her
Charges Interest Daily|P foefall>hp4 every4>!bleed:2|It was quite a small sum, when you borrowed it
Ribbon Off the Wreath|P foefall>coin2,&sp3|It was good ribbon. Nobody was looking
Turns the Ring Round|P crit>!def_down:2|She wears it with the stone on the inside. You find out why
# rw_harbinger school:divine dtype:negative res:sp
m
Bad News|P atk%14 pres%16 ign%8|He came up the road on a grey horse, and all the shutters went, one after the other
Everything He Had, He Spent|P laststand%45 killheal%18|There is a hole in there you could keep a cat in
Cannot Be Ruined Twice|P undying tenacity%35 def+4 low>hp20,next50|They have had a very good go at it
End of This|m x3.9 negative hp.1 ign.4 need:none|He was not specific
Four Winds, All Black|m x2.3 a3 self negative fear.5:2 slow.6:2 hp.08 need:none|One came from each end of the world, and they met in the high street
Pays With His Heart|b hp.15 atk_up:4:.6 haste:3 fortress:1|He put it on the counter, and it was still going, and they did not have the change
Rides Ahead of It|m x2.7 c10 need:none negative full>x1.35 hit>!fear:1,!mark:3|There was a storm behind him. It had been trying to keep up
Tolls His Own Bell|d everyone r9 atk_down1:3 slow.5:2 then>hp12,!fear:1|He is quite cheerful about it. It is everybody else who counts the strokes
Leaves the Gate in the Road|s x2.5 l8 negative push2 steel>x1.45|And the wall that it had been in, and then the road
f
Crow Before the Battle|P first+1 start>!fear:1,!mark:2 dmg+3|It sat on the general's tent, and it said a name. It was a perfectly ordinary name
Debt Comes Home|P drain%8 thorns%18|It wiped its feet. It asked if you were in
Beautiful Ending|P finisher%28 atk%12 kill>grow4:atk:6|She does like to have everybody standing in the right places for it
Everyone Pays|m x2.2 a3 self negative steal.4 bleed.7:3 need:none|She held out a hat, and it went round
Curtain|m x3.7 negative exec.2 crit20 need:none|There were flowers. Somebody has thrown one
She Did Warn You|d everyone r9 def_down1:3:.35 fear.5:2 fester.7:3|It was in the entrails. It was in the paper. She had put a note through the door
Letter With a Black Edge|d r10 mark1:5 mdef_down1:3 then>late30|It is addressed to you. It is dated Thursday
Dances on the Bill|m x.6 *6 need:none negative steal.25 ill>x1.3 hit>coin2|All of it, and the tip
Umbrella, Just in Case|b shield:4 ward_pierce:4 then>!wet:2,nova40:cold|It was not going to rain until she opened it
# ra_apostate school:divine dtype:negative
m
Takes From Them|s x1.4 steal.6 full>x1.25|It was only lying about in you
Gives to You|h x1.6 r5 none then>~empower:2|He did not say where he had got it. It is still warm
Heresy|d r6 mdef_down.7:3 silence.35:2 then>!mark:1|It is just the one small word that is different. They burned a town for it
Not That God|P heal%8 matk%6 mend>next20|There was another one. He used to do the washing up
Tore the Page Out|P tenacity%22 mdef+4 cursed.35>next30|He has got it here. He has been using it to keep his place
Rob the Rich Church|P drain%5 thrift%10|There was a gold one, and a silver one, and he took the wooden one, in the end, since somebody had liked it
Mace Through the Window|m x1.7 blunt negative mp stun.25:1 need:none steel>x1.25|It was a very good window. It had a great many saints in it, all looking at you
Redistribution|s x1.4 a1 r6 steal.4 atk_down.5:2|You have two coats
Unbless|d r7 dispel def_down.7:3 atk_down.5:3|He did it backwards, with the left hand, with his tongue out
Collection Plate|s x1.8 a2 r7 steal.5 many>&hp6|Dig deep, he said. And then he did
All Yours Now|h x2 a2 r6 none atk_up:3:.25|It was a bishop's. He was not doing a great deal with it
Creed of One|b empower:4:.4 mdef_up:4 regen:4:.07 def_up:4 mp|I believe, it goes. That is as far as he has got, but he does mean it
Blesses the Wrong Side|P bless>!atk_down:1 mdef+3|He gets the words right. It is only who he is facing
Candle Lit at Both Ends|P mend>next20 matk%4|It gives a lovely light, and you can see what he is doing with the other hand
Keeps a List of Saints|P foemend>dmg35:negative|There are not many left on it that he has not crossed out
f
Looks Like Mercy|s x1.3 steal.4 sleep.2:1|She had hold of your hand the whole time
Let Me Have That|d r6 atk_down.7:3 @empower:2|You are tired. It is such a heavy thing for you to be carrying
Bitter Cup|h x1.5 r5 none cleanse then>~atk_up:2|All of it, dear. It is somebody else's
Soft Hands, Cold Hands|P heal%10 ail%7|They are ever so good with children. The children do go rather quiet
Prays to the Gap|P mpregen%2 matk%7 dry>mp15,ready|There was somebody there. You can still see where the light goes round
Forgives Nobody|P exploit%10 mdef+3 hurt.4>!mark:2|She does say it. She has a lovely voice for saying it in
Absolution|s x1.7 perill.25 half>x1.25|You did feel better. For a moment, you did feel so very much better
Borrow Their Strength|d a1 r6 atk_down.8:3 slow.4:2 @atk_up:3|You will have it back
From Him to You|s x1.3 steal.8 r6 me>x1.35 kill>keep1|There is a red thread, if you know how to look, and she has got the middle of it
Last Rites, Early|s x2.5 steal.5 silence.4:2|You were only in for a cough
All My Little Ones|h x1.4 a3 r7 none cleanse regen:3|They have such good colour. You ought to have seen the other ward
Wolf in the Nursery|d a2 r6 charm.35:1 atk_down.7:3 mdef_down.6:3|It had on the cap, and it had on the apron, and it did know all of the songs
Pats Your Hand, Keeps the Ring|P mend>coin1,mp2|She is so sorry for your loss. She has it here
Says Amen Too Early|P foecast.3>late20 cha+1|You had not finished. You had, though
Ghost of a Smile|P foefall>&hp3 night%5 mdef+3|It has been on her face since before they came in
# rw_morningstar school:divine dtype:negative
m
Light, Stolen|P matk%14 drain%8 foecast.3>mp6|They have still got the hook that it used to hang on
Church of Nobody|P heal%16 inspire%8 mdef+5|There are no pews. You can sit wherever you like. It is always full
He Said No|P tenacity%40 thorns%18 laststand%25|It was very quiet, up there, just after
Take It All|s x2.2 a4 r9 steal.5 atk_down.7:3 many>&hp10,&mp8|From each of them. To each of you
Star Comes Down|s x3.8 fire burn1:3 def_down.7:3 grave>x1.3|It was the bright one. It had only ever wanted to be asked
Bread, Wine, Yours|h x2.2 a4 r8 none cleanall atk_up:4:.35|He broke it, and there were a good many more of you than there was of it, and it went round
Bright Enough to Be Wrong|d a3 r9 blind.7:2 mdef_down.6:3 then>empower:4|They had been so sure of the way until he showed it to them
Signs With a Flourish|s x2.8 r9 fire hit>rob full>x1.35|That was your name. He only wanted the capital letter
Walks Out of the Choir|b mdef_up:4:.45 haste:3 then>pass,mp15|Halfway through. You could hear his feet all the way down
f
Brightest, and Last|P matk%12 heal%14 pres%12|All of the others had gone in, and there she was, over the barn
Gift With a String On It|P healed%16 drain%6 ail%16|You need not say thank you. You need not do anything at all. You will find that you just do
Mercy, the Other Sort|P finisher%22 exploit%16|It is a good deal quicker
Hush, It Is Nearly Morning|s x3.6 steal.6 sleep.4:2 then>&regen:2|It was not
Everything They Loved You For|d everyone r9 atk_down1:3:.35 mdef_down.7:3 slow.5:2|She has it all here, in her lap. She is going to give it to somebody who will look after it
Dawn, On Her Terms|h x2.3 a5 r9 none cleanall empower:4|It came up black, with a thin gold edge, and it was warm, and everyone got out of bed
Combs Out the Dawn|h x1.8 a4 r8 none then>&atk_up:3,!mark:2|It comes out gold, and there is always a bit left in the comb
Keeps What You Whispered|d r9 silence1:2 atk_down1:3 then>copy,sp20|You had told her because she looked so kind
Small, Cold, and Far Off|s x2.6 r11 cold night>x1.45 hit>!slow:3|You had been wishing on it. It had been reading them
# ra_war_automaton school:racial res:sp
m
Another Plate|b def_up:4:.4 shield:2 then>ward_fire:3|There was a bit of him that you could see. That has been seen to
Rivet Fist|m x1.5 blunt def_down.5:2 need:none still>x1.25|There are eight on each hand. You will be able to count them later
Advance, Slowly|m x1.4 c3 push2 blunt need:none hit>push1|He is not going to stop. He has got no way of being told
Plate Over Plate|P def+5 hp%5 still>ward_blunt:1|There is a man in there, they say. There is not. There is another plate
Built by the Pound|P hp%10 thorns%8|He is sold by weight
Does Not Dent|P tenacity%25 def+3|There is one, on the back, and it is where somebody signed him
Steam Hammer|m x1.8 blunt stun.35:1 need:none hit>!def_down:1|There is a whistle first. That is so that you can get your fingers out
Lock Joints|b fortress:2 taunt:1 then>&ward_pierce:2|There was a clunk, and that was the end of the corridor
Boiler Breath|s x1.3 cone3 fire burn.6:3 many>!def_down:1|He did need to let some of it off
Full Weight|m x2.6 blunt slow.7:2 need:none crowd>x1.25|There is a lift in that building that has a sign in it now
Flatten the Yard|m x1.7 self a2 blunt stun.3:1 need:none hit>late10|He jumped. He got about an inch
Overhaul|h self x2.2 none cleanall def_up:4:.35|There were four bits left over. He runs quite well without them
Dent Shaped Like a Knight|P critted>def_up:3|He has not had it beaten out. It is a sort of a medal
Runs Hot in Summer|P crowd>nova25:fire|You could fry an egg on him. They have
Hums the Factory Song|P matelow>~ward_blunt:2|It has two notes. One of them is a hammer
f
Plate Off, Speed On|b haste:2 atk_up:3:.25 then>stride2 then>next15|It all came off at once, in the road, with a tremendous clang, and there was a good deal less of her, and it was coming at you
Piston Kick|m x1.6 blunt push2 need:none hit>!def_down:1|It has a stroke of about two foot
Spin the Flywheel|m x.7 *3 slash need:none|Do mind your sleeves
Lighter Frame|P move+1 atk%4 moved4>next15|They had put holes in it. They had put them in very nicely, in the shape of ivy
Well Oiled|P first+1 every4>haste:1|You do not hear anything. You smell a bit of lavender
In One Side, Out the Other|P counter%14 acc+4 counter>next15|Whatever goes in on that side has to come out on this one
Overgear|b atk_up:3:.4 hp.06 then>cool1 then>next25|The needle has gone past the red bit, and it has gone past the bit where it says the name of the maker
Gyre|m x1.4 self a1 slash bleed.6:3 need:none many>&next15|She has got a pin in the bottom of her foot. She goes round on that
Snap of the Spring|m x1.7 c7 crit15 need:none hit>stride2 full>x1.2|She had been winding it since the autumn
Redline|m x.6 *6 need:none full>x1.25|Ticktickticktickticktick
Break the Governor|b haste:3 atk_up:4:.45 crit20 hp.08 then>surecrit|There was a small brass thing on her that went round and round, and stopped her from doing this
Right Through the Wall|m x2.4 c8 blunt stun.3:1 def_down.5:2 need:none|There was a door. She had not got the time
Ticks Faster Near You|P near.4>acc_up:1,sp3|It is not what you think it is
Spare Key on a Chain|P low>free,sp20|She showed one of them where it goes. It has not been him
Heel Marks in the Marble|P run%4 moved4>dmg25:blunt|She was never told she could not turn at that speed
# rw_juggernaut school:racial res:sp
m
Cannot Be Stopped|P tenacity%50 hp%16 def+5 near.25>push1|There was a man whose job was to stop him. They do still pay his widow
Walking Foundry|P thorns%22 dtype:fire:14 regen%2|He is making another plate in there now. You can hear them at it
Nine Tons, Dry|P trait:zoc taken%10 atk%8|He is a good bit more with the tea in
Through|m x3.7 c6 blunt push3 def_down.7:3 need:none steel>x1.4|There was a wall. There was a street, and there was a wall. There was a sort of a pond
Siege of One|b fortress:3 def_up:4:.5 atk_up:4:.4 taunt:2|They closed the gates. He sat down outside, and he let out a bit of steam, and he opened a small hatch
Bring Down the Hammerhouse|m x2.3 a3 self blunt stun.4:1 slow.6:2 need:none many>shield:3|It has rained tiles as far as the next parish
Sits on the Drawbridge|m x2.7 a1 need:none blunt hit>!root:1 steel>x1.3|It was up, at the time
Every Valve Shut|b fortress:2 empower:3 then>nova90:fire|You could hear it start to whistle. You could hear everybody start to run
Rolls Up His Sleeves, Which Are Iron|b atk_up:5:.45 ward_blunt:4 then>push1,!slow:2|They clanged. It took him a while. No one hit him, they were watching
f
Never Two Seconds in One Place|P move+1 moved3>nova30:lightning|There is just the one of her. The engraver has put in six, to be on the safe side
Engine Like a Heartbeat|P momentum%8 regen%2 atk%8|You can hear it through the ground. It is in time with yours. It is not in time with yours
All Edge|P ign%14 critdmg+35 thorns%10|They did send her to be polished. They never got the cloth back
Whole Works, Wide Open|m x.6 *8 crit10 need:none hit>!def_down:2|There was a noise like all of the drawers in the world
Runaway|m x2.4 l10 blunt push2 bleed.6:3 need:none|She had come off the rails at the top of the hill. She had taken some of the rails
Not a Scratch|b haste:3 cleanall shield:4 then>surecrit|She turned right round, so that you could look
Leaves Before the Noise|m x2.6 l8 c8 need:none slash hit>!bleed:3 many>stride4|She was already standing on the other side when it happened to you
Hand Brake Turn|m x2.3 a2 self need:none fire push2 crowd>x1.3 hit>!blind:1|She does not have one. She used you
Tachometer, All the Way Round|b haste:3 crit20 then>ready,next40|The needle came off. She has it in her teeth
# ra_gunner_frame school:racial res:sp
m
One Very Large Barrel|m x1.7 r7 blunt push1 need:none full>x1.25|You can get your head in it. He would rather that you did
Level It|b acc_up:3:15 crit15 atk_up:2 then>next20|There was a small glass thing in his arm with a bubble in it. He is waiting for the bubble
Recoil|m x1.4 r5 blunt push2 need:none then>slip2|You went that way, and he went that way
Bore of an Oak|P atk%8 far%4|They made it out of a church bell. It still says "Peace" on it, on the inside
Bolted to the Floor|P def+3 tenacity%20 acc+4|It is a different floor. He does take the bolts with him
Slow, Heavy, Certain|P critdmg+30 still>next30|He has not hurried it. He has not ever had to have a second one
Shell With Your Name On|m x1.8 r8 ign.3 need:none mark>x1.35|It has got it spelt right. He had asked your neighbour
Solid Shot|m x1.5 l7 blunt def_down.5:2 need:none steel>x1.25 hit>push1|It does bounce. That is what the second row will tell you
Canister|m x1.4 r4 cone4 pierce bleed.5:3 need:none many>push1|It is nails. It is nails, and a spoon
Clear the Hill|m x1.8 r8 a2 fire burn.6:3 need:none burn>x1.25 hit>!def_down:1|There was a hill there. It is quite convenient, now, for carts
Lie-Down Shot|m x2.9 r9 blunt need:none still>x1.3|He has to have a lie down after it
Dug In|b fortress:1 def_up:4:.35 acc_up:4 atk_up:4:.3|He has filled them himself. He has done his own initials on the corners
Oil on the Sight Glass|P miss>!mark:2 acc+3|He wiped it off with his thumb, and looked again
Feels It Through His Feet|P far.25>acc_up:2|Eleven of them, in step. One of them has a stone in his boot
Kettle on the Breech|P dry>shield:1,sp10|It would be a waste not to. Milk?
f
More Barrels Than Arms|m x.55 *4 r6 need:none hit>!slow:1|There is one in her knee
Hip, Shoulder, Hat|m x.75 *3 r6 crit10 need:none miss>again|You had been told to keep an eye on her hands
Spin Up|b haste:1 atk_up:3 acc_up:2|It makes a sort of a purr
Reloads Itself|P echo%14 thrift%8 kill>ready|There is a small arm in there that does nothing else, and it has never once been thanked
Eyes on Stalks|P acc+7 immune:blind start>!mark:1|There is one for you, and one for you, and one that she uses for reading
Hot Brass|P momentum%5 dtype:fire:7|It is all down the inside of her collar. She does not mind. She does go "ooh"
Fan of Fire|m x1 cone5 r5 burn.4:2 need:none|Left to right, and then she came back for the one who had ducked
Trick Barrel|m x1.6 r6 behind crit20 need:none hit>coin1|It goes round the corner. It has a small mirror
Suppress|d a2 r7 slow.7:2 atk_down.7:3 then>!mark:1|You are all quite welcome to stand up
Everything, at Once|m x.5 *7 r7 need:none clean>x1.2|Even the one in the parasol
Sweep the Street|m x1.5 a2 r7 slow.4:2 bleed.4:3 need:none many>next25|She did the pavements as well
Little Sisters|u sum:gun_turret:2:6 then>&acc_up:2|They came out of the back of her on small wheels, and they looked about
Blows Each One Out|P kill>sp6 at4>haste:1|All eight of the barrels, one after another, like birthday candles
Paints a Face on Every Shell|P crit>!fear.35:1 critdmg+10|She thinks they look friendly. You are the first who can tell her
Brass in Her Hair|P blow5>next30 thrift%5|It gets everywhere. It is like sand, but it is still warm
# rw_walking_arsenal school:racial res:sp
m
Battery of One|P atk%14 range+1 area%16|He is down on the maps as a fort
Magazine Runs Deep|P thrift%22 momentum%7 critdmg+30|There is a ladder. They do not go down it with a lamp
Does the Sums in His Head|P acc+12 ign%14 far%4|Wind, drop, the turn of the world, and what you had for your breakfast
Gun They Could Not Name|m x4 r10 blunt ign.5 need:none lone>x1.35|They had thought of "Margaret"
Bombard|m x2.3 r10 a3 fire burn.7:3 stun.3:1 need:none|You did hear it go up. You had a good long time to think about that
Fire Mission|d everyone r10 mark.9:3 def_down.8:3 slow.5:2 then>spread|He has drawn a neat square on the map, and you live in it
Reads You the Tables|d r12 mark1:4 slow.7:2 then>next50,late15|Wind, left to right, three. Temperature of the charge. Your height, in hats
Shuts the Valley|m x2.4 l10 need:none blunt hit>!root:1 many>&def_up:2|It had been open at both ends for as long as anybody could remember
Bury It With the Barrel|m x2.9 need:none a1 r2 fire push3 steel>x1.3|He had let you come that close. It saves on the powder
f
Two of Everything, Four of Some|P echo%22 atk%10|She has got nine triggers, and she plays them like a harp
Never Out|P thrift%20 killheal%14 momentum%6|She did go "click", once. You stood up. It was a joke
Ballet of Brass|P move+1 moved4>free crowd>nova35:slash|There is a good deal of leg. A good deal of the leg goes off
Thousand Rounds of Applause|m x.42 *10 r8 need:none full>x1.2 kill>coin1|You are too kind, she said
Parasol Opens|m x2.1 a3 r8 fire blind.5:2 burn.5:3 need:none|There were flowers painted on the inside. There were twenty-four small holes round the edge
Whole Nursery of Guns|u sum:gun_turret:4:7 then>&next30|She wound them all up, and she said, "Now, be good"
Curtain Call|m x.45 *9 a1 r8 need:none late>x1.35 crit>coin1|They were all standing. Well. They had been
Unpacks the Good Ones|b acc_up:4 atk_up:4:.4 then>!mark:3,ready|They come in a velvet box. They are only for company
Pirouette, With Smoke|m x2 a3 self need:none fire push1 hit>!blind:1 then>slip4,hidden:1|One turn, up on the toes, and all of the triggers
# ra_mage_frame school:racial
m
Spell Is a Machine|s x1.4 arcane acc8 still>x1.2|It has got a crank on it. He turned the crank
Slide Rule|b empower:3:.3 acc_up:3 mp|It would be a good deal easier, he says, if you would only stand still and be a round number
Coil and Spark|s x1.2 a1 lightning slow.4:2 many>shield:1|It is just copper. It is just a very great deal of copper
Tolerances|P matk%8 cast5>empower:2|To the width of a hair. He has got the hair. It is in a little drawer
Self-Winding|P mpregen%3 cast3>mp4|You need only shake him once in the morning
Checks His Working|P acc+6 ign%7|There is a second one of him, in there, quite small, who does it all again
Stack of Cards With Holes In|s x.7 *3 arcane crit>next30|It is a poem, if you hold it up to a loom
Pressure Release|s x1.5 self a2 fire push1 burn.4:2|You had better all stand back. You had better all have stood back
Governor|p a2 mdef_up:4 shield:2 regen:2 mp|There are two small brass balls, and as long as they are going round, then so is everybody
Difference of You|s x2.6 arcane ign.35 mage>x1.3 hit>wither3:def:5|He took away what you were from what you are, and he carried the one
Boiler of Stars|s x1.8 a2 arcane burn.6:3 stun.2:1|There is a small thick window, and it has got a blue light in it, and you are not to tap on it
Run the Program|b haste:2 empower:4:.4 acc_up:4 cleanse mp|It says "Ready". It has been saying "Ready" for six hundred years, and nobody had come
Error Within Reason|P miss>next40 acc+3|He has noted it down. It will not be in the next one
Tape Runs Out of His Sleeve|P foecast.35>copy|It is all written on there. Also what you are about to say
Turns It Off and On|P cursed.4>purge|Click. Click. There
f
Machine Is a Spell|s x1.3 arcane slow.5:2 hit>next15|Take the back off her. There is not anything in there. There is a sort of a hum
Glass Fingers|s x1.1 lightning bounce2 wet>x1.4 crit>!stun.5:1|You can hear them, going along the rim
Clockwork Bird|s x1.4 r8 pierce mark.5:2|It sang you the whole of it. Then it did what it was for
Ghost in the Works|P echo%16 matk%5 callfall>free|She was only built to do the sums. She has begun to ask what for
Porcelain|P mdef+6 hurt.25>dmg30:slash|There is a crack by the ear, and they have filled it with gold
Dreams in Gears|P int+2 ail%8|There were sheep in it. They were very well made
Unwind|d r7 slow.7:2 atk_down.6:3 then>!def_down:1 then>late15|There was a little key in your back. Did you not know
Music of the Mainspring|p a3 regen:3 empower:3 mp then>&haste:1|It is a waltz. It goes a tiny bit slower every time, and it never does quite stop
Prism|s x.55 *5 arcane blind.3:1|It went in as white
Wish, in Brass|s x2.5 arcane stun.35:1 late>x1.35|She had wanted to know what it was like to be cross
Orrery|s x1.7 a2 arcane slow.6:2 def_down.4:2|There is the sun. There is the moon. There are you, going round the outside, with a small bell
Let It Think for Itself|b empower:4:.45 mdef_up:4 regen:3 crit15 mp|It thought about it. It would like to try the big one
Winds Herself With One Hand|P still>mp5 thrift%5|You can hear it if you put your ear against her. Nobody has asked twice
Hiccup in the Third Gear|P every3>free|It is meant to be a waltz
Collects Odd Screws|P callfall>shield:2,mp5 int+1|There is a drawer. They all come from somebody
# rw_arcane_core school:racial
m
Heart Like a Small Sun|P matk%16 dtype:arcane:12|They have it behind nine doors, and he has got all of the keys on him
Perfect Machine|P thrift%20 tenacity%30 cast4>ready|He did find one fault in it. It was the maker
Never Runs Down|P mpregen%5 regen%2 momentum%5|They wound him up for the opening. It was a very long time ago. There was cake
Core Breach|s x2.6 self a4 arcane stun.35:1 hp.08|Would all visitors please make their way to
Solved|s x3.8 arcane ign.5 steel>x1.35|You came out as three
World as Clockwork|d everyone r9 slow1:2 def_down.7:3 mdef_down.7:3 then>&next20|He found the little lever. It was in the hills behind the town. He has put it to "Stop"
Carries the One|s x2.8 r9 arcane hit>wither8:def:4,wither8:mdef:4|It came out as nought. He checked it, and it was you
Takes the World Apart for Cleaning|d a3 r9 slow1:2 atk_down.6:3 then>strip|He has it all laid out on a cloth. There is a piece left over
Second Sun, Smaller|s x2.3 a3 r9 fire burn1:3 burn>x1.2 then>!blind:1|It fits in the chest. He just opened the door to show you
f
Soul, Optional|P matk%13 mdef+7 healed%14|They had asked her if she would like one, and she said that she had made her own
Light Comes Out at the Seams|P area%20 regen%2 ail%14|You can see where all of the joins are. You can read by it
Learned to Want Things|P echo%20 mate.35>~empower:1|It was a hat, to begin with
First Thing She Ever Felt|s x3.6 arcane charm.5:1 stun.3:1|She has given you all of it. She did not know that you were only supposed to give somebody a bit
City of Little Lights|s x2.1 a4 r9 arcane burn.5:3 slow.5:2 many>&mp6|They came on, one by one, all the way out to the edge, and in every one of them there was something ticking
Wake, and Work, and Sing|p a5 empower:4:.45 haste:2 shield:4 mdef_up:4 mp|She has given them all names. That spanner is called Edmund
Tells It a Secret|b mindward:4 empower:4:.4 then>&next30,mp15|She put her hand on the old engine, and it started to purr
Dreamt This Bit|b guard:2 mdef_up:3 then>copy,free|There were more swans. Otherwise it went just like that
Heart on the Outside|p a6 regen:4 empower:3 then>&ward_lightning:4,&sp12|She took it out so that everybody could get warm
`;
