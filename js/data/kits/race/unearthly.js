// What an angel, a fallen angel and an automaton learn in the sixteen base classes that nobody else does
// (data/racekits.js): four lines to a class, its first skill, its first passive, its later passive and its great skill.
export default `
# angel
martial
Open Palm, Bright Palm|m x1.1 holy blind.25:1 then>&hp2|You were only going to touch them on the shoulder
Feet Never Quite Touch|P eva+3 trait:highground|There is a gap there. You could slide a letter in it
Turns the Other Cheek, Once|P when:unarmed hurt.25>ward_blunt:1,next15|You do only have the two
Wingbeat and Fist|m x2 holy blunt c6 stun.25:1 then>&steady|There was a wind first, with the doors all banging, and then there was you
ranger
Feather Shot|r x1.05 holy acc6 then>&acc_up:1|It is white, and it does not come down
Sees From the Clouds|P acc+4 range+1 far.35>&acc_up:1|They look so small, and they are all in such a hurry
Mercy at a Distance|P far%3 matelow>next40|You have got them. They need not even know
Sunbeam Barrage|r x.6 *4 holy blind.25:2 then>&regen:1|It comes in at the high windows, one after another, all along the nave
knight
Bright Shield, Bright Edge|m x1.1 holy @ward_negative:2 then>&ward_negative:1|You can see your face in it, and it is the better one of your faces
Halo Over the Helm|P mdef+3 def+1 turn.2>&cleanse|It has been bent back into shape a few times
Wings Round the Weak|P cover%8 matelow>~shield:1 def+1|There is some room. There is always a little more room
Gate of the Morning|b fortress:1 shield1:3 then>&ward_negative:3,&regen:2|You stand in it, and it is always just getting light behind you
warrior
Righteous Shove|m x1.3 holy push1 vs:demon:1.3|Out
Strength Not Your Own|P atk%5 matefall>hp12,atk_up:2|It comes from somewhere up and to the right
Burns Clean|P dtype:holy:8 kill>&hp3|There is not even any ash
Hammer of Heaven|m x2.3 holy blunt vs:undead:1.3 vs:demon:1.3 hit>&next20|There was a ring, like a bell, and a bit of the sky stayed bent
swordsman
Sword of the First Day|m x1.25 holy open>x1.25 clean>!blind:1|It was the first one that anybody made, and it has never been wanted until now
Judge's Patience|P when:sword still>acc_up:1:10,next10 mdef+2|You hear them out. You do hear all of it
Light Along the Fuller|P when:sword dtype:holy:6 crit>&hp2|It runs down from the hilt, and it drips off the end, up
Verdict|m x2.2 holy ign.2 ill>x1.25 then>&bless:2|You had put your sword away before they had been told
lancer
Shaft of Light|m x1.25 r3 holy acc6|There is dust going up and down in it
Descends, Point First|P when:pole trait:highground run%5|You were a star, just for a moment, and somebody wished
Rank of the Host|P when:pole inspire%5 bless>&acc_up:1|There are nine of these. You are in one of them, near the back
Long Fall From Heaven|m x2 c7 a1 holy blind.35:2 vs:demon:1.35 then>&atk_up:1|You closed your wings somewhere over the hills
thief
Took It for the Poor|m x1.05 need:edged holy steal then>&hp2|They need it. You left a note, and you signed it
Nobody Suspects the Choir|P eva+3 first+1 mended>next15|You have such an honest sort of a face
Walks Through Locked Prisons|P tenacity%15 ign%5|There was a light, and the chains fell off, and the guard was fast asleep
Thief in the Night|m x1.9 need:edged behind holy crit20 kill>&hidden:1|It was in the book. It said that nobody would know the hour
arcane
Glint|s x.75 +7 r7 holy blind.35:1 clean>free|It caught the sun, and there was not any sun
Taught by the Choir|P matk%5 mdef+2 mend>mp4|It is all sums, really. They sing them
Light Bends for You|P eva+2 matk%4 foecast.3>ward_arcane:1|It goes round you, and it comes back together on the other side
Seventh Seal|s x1.4 +32 r7 a2 holy silence.35:2 mdef_down.5:3|There was silence, and it was for about half an hour
black
Confessor's Burden|s x.75 +6 r6 holy mark.3:2 ill>x1.25|You had asked them what they had done, and they had told you
Carries Other People's Sins|P matk%5 matelow>~ward_negative:2,mp5|It is rather heavy. It does not weigh anything
Mercy Killing|P finisher%9 kill>&mp4|You hold their hand, while you do it
Book of the Condemned|s x1.7 +30 r6 holy atk_down.6:3 fear.3:1 ill>x1.2|You do not write in it. You only have to read it out
red
White Hand, Red Hand|m x1.1 holy mp then>&hp3|The left one does not ask what the right one has been doing
Wingbeats Between Words|P eva+3 cast>stride1|You think that it is a pause. It is a run-up
Sings the Fencing Lesson|P atk%4 matk%4 bless>&next10|It is a plainsong. The lunge is on the amen
Pillar and Point|m x1.6 a1 holy mp blind.35:2 vs:undead:1.3 then>&regen:2|One of them goes up, and one of them goes in
cleric
Kiss on the Forehead|h x.8 +8 r3 then>~bless:2|There, now
Prayer Answered First|P heal%8 turn.2>&regen:1|They had only got as far as please
Hands Full of Morning|P heal%6 regen%1 foefall>&cleanse|It runs out between your fingers, and there is still some of it, for everybody
Choir at Full Voice|h x.7 +20 self a3 cleanse then>&bless:2,&ward_negative:2|There are ninety of them, and each of the ninety is looking at you
druid
Lily Out of Season|s x.75 +6 r6 holy sleep.15:1 then>&hp2|It was not there last night, and there is snow on the ground
Gardener of the First Garden|P natk%5 heal%5 mended>&regen:1|You did tell them not to touch that tree
Lambs Lie Down|P summon%8 cover%5 wis+1|The other one has lain down as well. It is thinking about it
Manna|p a4 regen:3:.07 cleanse then>&mp8,&sp8|It is like coriander seed, and it is a bit like bread, and there is precisely enough
seer
Good Tidings|a r6 bless:3 shield1:1 then>mp3|Do not be afraid. People always are
Written Before You Came|P mdef+3 critted>&shield:1|It is all down there. You have been allowed to read one page of it
Many Eyes, All Open|P acc+4 immune:blind foebuff>!mark:2|They are on the wings, for the most part
Trumpet, the Last One|s x1.4 +30 self a3 holy fear.35:1 vs:undead:1.35 then>&empower:1|You had been told that you were only to blow it the once
bard
Hosanna|s x.8 +6 r6 holy atk_down.3:2 then>&acc_up:1|It is quite a loud one, from up close
Perfect Pitch, Unfortunately|P pres%6 foecast.25>!silence:1|You wince. You do try not to
Harp, of Course|P pres%5 heal%5 bless>&mp3|You did ask for a trombone
Song That Hung the Stars|p a4 mdef_up:4 empower:2 night>&regen:3 then>&cleanse|Somebody hums, up there, and they all come on
alchemist
Holy Water, Home-Made|s x.8 +7 r5 holy sp vs:undead:1.5 vs:demon:1.5|It is only water. You did look at it for quite a long time, though
Tears, Bottled|P heal%5 thrift%6 mend>&hp1|You do not cry very often. You have learned to keep a cup by you
Blesses the Ingredients|P int+1 heal%4 cursed>cleanse|You say thank you to the newt
Cup That Does Not Empty|p a3 regen:3 def_up:2 then>&sp6|It has gone all the way round the table, and here it is again
engineer
Bell With Wings|s x.75 +7 r6 sonic atk_down.25:2 then>&hp2|It rings by itself. It has a feeling about when
Wheels Within Wheels|P int+1 mdef+2 cast4>&shield:1|There are eyes on some of them. It helps with the steering
Built From Drawings Upstairs|P fresh%5 dressed%5|There was a note on them that said not to change anything
Chariot of the Sun, Mark Two|m x1.7 c7 a1 holy need:none burn.5:3 then>&haste:1|They were rather particular about how the first one was brought back

# fallen_angel
martial
Broken Wing, Still a Weapon|m x1.15 blunt negative hp.02 low.4:1.2|You would sooner that they did not look at it
Was Struck by Better|P hp%4 critted>next30|That was a hand which hung the moon. What have you got?
Falls and Gets Up|P when:unarmed laststand%10 low>next40,shield:2|You have fallen from higher up than this
What the Halo Is For Now|m x2.1 negative ign.25 gilt>x1.3 hit>strip|It comes off. It has got quite a good edge on it, these days
ranger
One Black Feather|r x1.05 negative clean>!mdef_down:1|It is still coming down, turning over and over, and they are already on the floor
Knows the View|P acc+3 trait:highground curse>acc_up:1|You used to have a much better one
Shot at the Sky First|P crit+3 dry>next40|It was a matter of principle
Rain of Ash and Quills|r x1.2 a2 negative atk_down.4:2 fear.25:1 ill>x1.25|There used to be a great many of you. This is how you remember them
knight
Shield With the Name Scratched Out|m x1.1 negative @ward_holy:2 steel>x1.2|There is a big, long scratch in it, where it used to say whose you were
Oathbroken|P def+2 cursed>next20 dtype:negative:5|You find that you can stand up a good deal straighter
Pride Before, Pride After|P mdef+2 proud%6 spelled>atk_up:1|Everybody quotes you the first half of it
None Shall Rise Above|m x1.7 a1 negative def_down.5:3 crowd>x1.2 kill>grow5:def:3|You had been told that once
warrior
Cast-Down Blow|m x1.4 blunt negative slow.25:1 big>x1.2|You know just how that lands
Spite Is a Kind of Strength|P atk%5 foemend>rage:2|You do not wish them well
Ruin Becomes You|P atk%6 hp%-3 kill>empower:1|It has been said that black suits you
Tower of Pride, Falling|m x2.5 blunt a1 hp.08 gilt>x1.2 hit>!fear:1|It was the highest one, and it was yours, so you have brought it with you
swordsman
Flaming Sword, Gone Out|m x1.25 negative hit.4>!wither4:pow|It still remembers what it was for. It sulks
Fences With Heaven|P when:sword counter%8 big%6|You lost. You learned a very great deal
Beautiful Mistake|P when:sword crit+4 miss>surecrit|You would do it again. You would do it better
Morning Star Falls|m x2.1 negative c5 crit15 then>!blind:2,empower:1|You were the brightest one of the lot, and look, you still are
lancer
Spear That Pierced the Host|m x1.3 r2 negative ign.1 gilt>x1.25|They had thought that it was going to be a parade
Bent Halo, Straight Back|P when:pole mdef+3 taken%2|You would not bow to them. You are not about to bow to these
Exile's Watch|P when:pole alone>next20 def+2|There was a garden, and there was a gate, and you know both of the sides of it
Nine Days Falling|m x1.9 r3 l3 negative fear.3:1 low.5:1.25|Nine days, the book says. You had not been counting
thief
Temptation|m x1.05 need:edged negative charm.12:1 steal|Oh, go on. Who is going to know
Whispers at the Shoulder|P ail%6 near.25>!mdef_down:1 eva+2|It is the left shoulder. It has always been the left
Stole Fire Once|P crit+3 crit>nova20:negative|You did not even want it, particularly
Thirty Pieces|m x1.9 need:edged behind negative kill>coin66,rage:1 mark>x1.25|You counted them. There were thirty-one
arcane
Unlight|s x.8 +7 r6 negative blind.25:1 gilt>x1.3|You turn the lamp up, and it gets darker
Read the Forbidden Page First|P matk%5 int+1 cursed>mp4|It was the only one with a ribbon in it
Knows How It Was Made|P ign%6 matk%4 foecast.3>!wither4:pow|You were there. You held the string
Undo the Seventh Day|s x1.7 +32 r7 a1 negative hit>strip mdef_down.5:3|There was going to be a rest. Now there is not going to be one
black
Hymn, Sung Backwards|s x.75 +7 r6 sonic mdef_down.35:2 gilt>!silence:1|You know it so very well, in the one direction
Asked Why|P matk%6 foebuff>!atk_down:2|You asked why. That was the whole of it
Falls With Company|P matk%5 curse.3>grow2:pow:5|A third of the sky came down with you. It is good to have friends
Ashes of the Choir|s x1.5 +30 self a3 negative silence.4:1 grave>x1.3 hp.06|There used to be ninety of them, and you did the low part
red
Benediction, With an Edge|m x1.15 negative mp hit>!wither3:mdef then>mp2|You still say the words. You cannot get the taste out of them
Both Sides of the War|P matk%5 atk%4 foebuff.4>copy|You have worn the one coat, and you have worn the other coat
Grace, Used Up|P mp%6 dry>empower:2 def+1|There was only ever so much of it, and you had been spending it like water
Vesper in Black Flame|m x1.75 fire mp fester.5:3 hp.05 gilt>x1.25|It is the evening prayer, and it has gone up like paper
cleric
Blessing You Were Not Asked For|h x.75 +9 r4 hp.03 then>~empower:2|You put your hand on their head, and they feel a good deal better, and a good deal worse
Prays to Nobody in Particular|P heal%7 mend.25>mp3|It still works. You have thought about that rather a lot
Mercy, Out of Spite|P heal%5 matelow>~regen:2,next15|They had said that you could not. Watch this
Altar Turned to the Wall|s x1.4 +30 r7 a1 negative gilt>x1.2 then>&hp10|You have kept the candles. You have thrown out all the rest of it
druid
Fruit of That Tree|s x.8 +6 r5 acid charm.1:1 poison.3:2|It was only an apple. It was a very good one
Exile's Garden|P natk%5 regen%1 cursed>&hp2|Nothing in it was planted. All of it was let in
Serpent in the Grass|P natk%5 ail%5 dodge>!poison:3|It was not even you, that time. You have stopped saying so
East of Everything|s x1.3 +28 r6 a2 negative root.4:1 hit>!ground:unholy:3 then>hp8|There is thorn, and there is thistle, and there is a very good view of the wall
seer
You Were Told|s x.8 +6 r7 negative ill>x1.2 then>mp3|You did tell them. You were quite clear about it
Watched It From Above|P acc+3 mdef+2 kill>mp5|You had thought that they were rather sweet, from up there
Sees the Crack in Everyone|P exploit%7 foebuff.35>!def_down:2|You put your thumbnail into it. It is a habit
Prophet Without a God|s x1.7 +30 r7 matk silence.35:2 gilt>surecrit|You still get them. You do not know, now, who is sending them
bard
Song They Took Out of the Book|s x.8 +7 r6 negative atk_down.35:2 gilt>x1.25|It was in the first edition
Loveliest Voice in Heaven|P pres%7 critted>&empower:1|It was in all of the reviews. It was in the sentence as well
Applause Like Falling Stone|P pres%5 proud%4 curse>sp3|You take the one bow. You have never taken a second
Ballad of the Third Who Fell|p a4 empower:3 mindward:3 grave>&atk_up:3 hp.05|You sing all of the names. It goes on until it is light
alchemist
Gall and Vinegar|s x.8 +7 r5 acid sp gilt>strip clean>x1.15|They had asked for something to drink
Grapes of Something|P dot%8 int+1 hurt.2>!wither2:atk|You tread them out yourself, and it does not come off your feet
Distilled Regret|P thrift%5 critted>free,sp5 resist:holy:15|It is forty years old, and it goes for the back of the throat
Wormwood|s x1.3 +30 r6 a2 poison sp fester.5:3 gilt>x1.2 ill>stretch1|It was a star, and it fell on the rivers, and you had been standing quite near it
engineer
Halo, Ground to an Edge|r x1.05 slash negative ign.15 bounce1|It comes back. It is the only thing up there which ever did
Clockwork Heart, Second-Hand|P hp%4 mdef+1 every4>next25|They had taken the first one off you, at the door
Took the Blueprints Along|P int+1 crit+3 bless>next10|They had not locked that drawer
Engine of the Morning War|s x1.5 +32 r7 l7 negative def_down.5:2 gilt>x1.2 hit>!late20|It was going to win it for you. There had been a pin missing

# automaton
martial
Piston Arm|m x1.15 blunt push1 hit.3>next20|There is a click, and there is a hiss, and there is a wall over there with somebody in it
Brass Does Not Bruise|P def+3 immune:poison|Dong
Repeats to Tolerance|P when:unarmed blow3>dmg25,cool1|It is the same punch. It is the same punch, to within a hair
Full Steam|m x.5 *6 blunt hp.05 then>next25|There is a whistle first. It is only fair
ranger
Worked It Out Beforehand|r x1.1 sure clean>acc_up:1|Four hundred yards. A light wind. He is about to scratch his nose
Range-Finder|P acc+3 range+1 miss>acc_up:2,next10|There is a number, in the corner of it, going down
Trigger With No Doubt in It|P crit+3 every3>next20|You had it worked out before the door was open
Whole Magazine|r x.42 *7 late>x1.25 then>cool1|There is a quite small tinkling sound, afterwards, for some time
knight
Ram Plate|m x1.1 blunt steel>!def_down:2 @guard:1|It is on the front, and it is for going through things with
Bolted-On Armour|P def+3 when:armoured hurt.1>ward_slash:1|There is not a strap on it. It has got sixteen bolts, and three of them are load-bearing
Directive One|P cover%7 matelow>steady,shield:1|It says to keep them alive. There is not a directive two
Lockdown|b fortress:2 ward_pierce:2 ward_slash:2 then>cool1|The shutters come down, one after another, with a good solid noise
warrior
Hydraulic Arm|m x1.4 blunt def_down.3:2 crit>cool1|It says on it, not to be used on people
Runs Hot|P atk%4 hurt.2>next15 resist:cold:20|There is a small dial, and it has gone past the red bit, and it is still going
Governor Removed|P atk%7 hp%-2 fresh%5|It was a little thing with two brass balls on it. It is in the bin
Overload|m x2.1 a1 lightning hp.08 then>empower:2 stun.2:1|Please stand well back from the machine
swordsman
Machined Edge|m x1.25 crit8 steel>x1.25|It is one hundredth of a hair across, and you check it on Sundays
Measured Guard|P when:sword counter%8 every3>def_up:1|There are ninety-one ways that they can come in. You have got them on a card
Same Cut, Zero Error|P when:sword study%5 acc+3|You could put them all in a box together, and shut the lid
Thirty-One Cuts a Second|m x.42 *6 need:sword crit10 crit>cool1 then>acc_up:2|You had to slow it down, to be able to say how many
lancer
Telescoping Shaft|m x1.2 r3 acc6 then>guard:1|There is a click, and there is a click, and there is a click, and it is in the next room
Locked Knees|P when:pole def+2 still>steady,next10|You could be left like this for a week. You have been
Turret Drill|P when:pole trait:zoc every2>acc_up:1|You turn, from the waist, with a small whirr, and you carry on turning
Pile-Driver Rhythm|m x.8 *3 r2 blunt stun.12:1 steel>x1.25|Down, and up, and down, and up, and there is going to be a pier here
thief
Lockpick Finger|m x1.05 need:edged steal steel>x1.2 then>cool1|It is the third one along. It has a small light on it
Runs Silent|P eva+3 still>hidden:1,cool1|You have put felt on all of the gears. You had to use somebody's hat
Knows the Combination|P crit+4 ign%5|You try all of them. It takes you about as long as it does to say so
Decoy With Your Face On|m x1.7 need:edged behind then>sum:mirror_self:2 crit15|They have got you. They have got the one of you which is made of tin
arcane
Mana Coil|s x.8 +7 r6 lightning then>mp3 clean>x1.1|There is a hum, and all of the hairs on their arms stand up
Punched-Card Grimoire|P int+1 cast4>empower:1|You feed it in at the ear
Arithmetic Engine|P matk%5 cast3>cool1|It goes round, and a small bell rings, and the answer is thunder
Core Discharge|s x1.6 +34 r7 l7 arcane hp.05 then>cool2|You open the front of yourself, like a stove
black
Dead Battery|s x.75 +6 r5 negative mpsteal.2 mage>x1.2|It was full, a moment ago, and it was theirs
No Soul to Sell|P matk%5 immune:charm mdef+2|There was a good deal of paperwork about it. They wanted their pen back
Curse, Mass-Produced|P ail%6 curse.3>cool1|There is one a minute, and they are all of them exactly the same
Black Box|s x1.5 +30 r6 a1 negative def_down.4:3 mdef_down.4:3 then>copy|Nobody is supposed to open it. It has the last thing that they said in it
red
Arc-Blade|m x1.15 lightning mp crit8 then>cool1|You flick a switch on the hilt, and there is a smell like a thunderstorm
Dual Processors|P matk%4 atk%4 every2>mp3|One of them does the stairs. The other one does the talking
Steam-Fed Spellblade|P resist:fire:15 cast3>next20,mp3|There is a pipe that goes down inside the sleeve
Short Circuit|m x1.7 a1 lightning mp stun.2:1 hp.05 wet>x1.4|It is not a fault. It is a feature with sparks
cleric
Field Service|h x.7 +9 r3 none matk then>~def_up:1,~cleanse|Does it hurt when I do this? It should not do that. I have oiled it
Programmed to Care|P heal%6 every3>&hp2 immune:charm|It is only a routine. You have run it so many times that you have started to look forward to it
Votive Candle, Electric|P heal%5 mdef+1 cast4>&mp4|It does not flicker unless you ask it to
Restore From Backup|h x.7 +20 r5 a1 none cleanall then>&steady|There. You are back to how you were at lunchtime
druid
Copper Bramble|s x.75 +7 r5 lightning root.2:1 wet>x1.3|It grew by itself. You did leave a coil of it out in the rain
Rust Is a Kind of Moss|P natk%5 def+2 dot%6|You have stopped scrubbing it off. It is rather a nice colour
Solar Leaf|P natk%5 mpregen%1 still>regen:1|You open them out on your back, at about eleven, if it is fine
Clockwork Menagerie|u sum:hunting_hawk:2:5:Tin_Hawk then>&acc_up:3,cool1|You did a wren first. You have been getting more ambitious
seer
Probability Dart|s x.7 +8 r7 pierce sure crit>mp5|There was a nought point four chance that they would step to the left
Weather Station|P acc+3 resist:lightning:15 first+1|There is a small copper cup on the top of you, and it is going round
Has Run This Already|P mdef+2 every4>eva_up:2,acc_up:1|You did it nine thousand times, while they were getting out of the chair
Countdown|s x1.8 +34 r8 later1 fire a1|Three. Two. They always look up at two
bard
Metal Machine Music|s x.8 +6 r6 atk_down.25:2 mdef_down.25:2 then>sp3|It is an acquired taste. You acquired it from a sawmill
Music Box in the Chest|P pres%5 every3>&mp3|You wind it on Mondays
Keeps Perfect Time|P pres%5 fresh%5 first+1|Tick
One-Machine Orchestra|p a4 atk_up:3 acc_up:3 haste:1 then>cool2|There is a drum on your back, and there are cymbals at your knees, and there is a great deal of you left over
alchemist
Coolant Leak|s x.8 +6 r5 cold sp slow.35:2 wet.4:2|It is green. It should not be on the outside
Built-In Still|P thrift%5 every4>free int+1|It takes in turnips at the top
Measures to the Grain|P ail%5 crit+3 crit>free|You have got a little pair of scales, and it folds out of your thumb
The Red Valve|s x1.3 +30 self a2 fire sp burn.5:3 push1 then>cleanse,cool1|There is a valve. Everybody had been hoping that it would not come to the valve
engineer
Hand on a Wire|m x1.15 need:none pierce r3 pull1|You throw it, and it takes hold, and you wind it in
Self-Diagnosis|P regen%1 low>cleanse,def_up:2 int+1|You have a look round inside. You find a wasp
Extra Socket|P summon%10 dmg+1 call>cool1|You had not got a use for it. You found one
Unit Two, Unit Three|u sum:gun_turret:2:5 then>shield:1,cool1|There was enough left over. There was quite a lot left over
`;
