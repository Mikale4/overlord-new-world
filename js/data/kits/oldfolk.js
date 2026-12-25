// The lines of two peoples nobody is born into at creation: the lizardmen of the lake (Zenberu Gugu's) and the magical
// beasts (Hamsuke's). One kit for him and her, and no mentor: their own blood teaches it (data/tree.js CLOSED).
export default `
# rb_lizardman school:racial res:sp
tail_sweep
Lake Spear Thrust|m x1.35 acc8 need:none wet>x1.3|You do not hold it as a man does. You hold it as a heron does
Mud in the Mouth|d r2 blind.7:2 cd2 then>!wet:2|It is good mud. It is the best mud on the lake
Hide of the Marsh|P def+3 crowd>ward_slash:1|Knock on it. Go on
Broad Feet|P move+1 tenacity%12 hurt.25>!wet:2|Nobody has ever had to tell them what a bog is
Cold Blood|P resist:cold:20 hp%7 every4>ward_cold:2|They only want a flat stone and an hour of sun
regenerate
Under the Reeds|b hidden:2 regen:2 then>next30|Two eyes, and some water
Tribe Drum|p a3 atk_up:2 def_up:2 then>&sp5 then>&ward_cold:1|Someone is hitting a log, and everyone's heart has joined in
Jaws|m x1.6 slash bleed.6:3 need:none hit>!wet:2|There are a great many teeth, and none of them match
Roll|m x1.3 root.6:1 def_down.5:2 need:none wet>x1.3|He has got hold of you, and now he is turning over
Tail and Fist|m x.8 *2 blunt slow.4:2 need:none|You were watching the fist
Smoked Fish Every Day|P regen%3 healed%8 foefall>sp5|His mother made him finish it
Brand on the Chest|P atk%7 fort+4 matefall>rage:2|It hurt. That is what it is for
Winter of the Two Tribes|P laststand%22 low>&atk_up:2|There were fewer of them after it. There were none who were weak
Into the Deep End|m x1.4 pull2 slow.6:2 need:none|The lake is right there
Reed Screen|p a2 regen:2 then>&ward_fire:2 then>&stride1 mdef_up:3|It is only reeds. Which ones, though
Big Splash|s x.7 +10 r3 a1 blunt sp slow.5:2 push1|He jumped off the jetty
Shed Tail|b cleanall then>stride3,haste:1|It is still moving. He has gone
Bask|b regen:4:.07 def_up:3 then>ward_cold:4|Leave him. He is cooking
Answer the Horn|u sum:lizardman:1:6|One long note over the water, and somebody was already on the way
Four Tribes, One Shout|p a4 atk_up:3:.25 mindward:3 then>&hp6|They had never done it before. The lake remembers it
Chief's Blow|m x2.3 blunt push2 need:none wet>x1.3|There is a place in the hut where the last one landed
Fight at the Water Line|b guard:3 def_up:4:.35 regen:4|He has got his back to the lake. It is not a mistake
# ra_lizard_champion school:racial res:sp
champions_challenge
Ring of Stakes|d r4 taunt.8:2 root.4:1|They drew it in the mud, and they put you in it
First Blood Is Not Enough|m x1.6 slash bleed.6:3 need:none full>x1.25|He asked if you would like to yield. It was only manners
Nobody Else Steps In|P lone%16 tenacity%20 alone>atk_up:1|It is between the two of them. The tribe has brought food
Scars in a Row|P def+3 hardy%18|He can tell you a story about each one. He will
Thick Arm|P atk%9 critdmg+15 blow4>!slow:1|The other one is quite ordinary
Looked at the Shield First|m x1.7 ign.35 def_down.6:3 need:none|And then he hit it, just there
Rampage|m x.9 *3 blunt need:none bleed>x1.25|You can hear the hut coming down
On the Feast Day|b atk_up:3:.35 regen:3:.06 then>&sp8|He fights better with a fish in him
Loser Buys the Drink|m x2.2 blunt stun.35:1 need:none lone>x1.3|There is a barrel, and it has your name on it
Shout Across the Lake|p a3 atk_up:3:.15 then>&stride1|They heard it in all five villages. Two of them came
Get Up, I Am Not Finished|b fortress:1 regen:4:.08 cleanse|He is talking to himself
Mud Dries on Him|P hurt.25>ward_slash:1 def+2 resist:fire:15|It cracks when he moves, and he is up to something underneath
Spits, and Steps In|P duel%8 start>next25|The other fellow is supposed to spit as well. They never know that
Tail Knows Where You Are|P near.3>dmg35:blunt counter%5|He was not looking at you. It was
# rw_lizard_elder school:racial res:sp
Hide Like a Hull|P def+7 hp%15 resist:slash:20|They have pulled spearheads out of it that nobody has made for a hundred years
Tribe Behind Him|P inspire%12 cover%10 regen%2 matefall>&rage:2|He does not turn round to look. He can hear them breathing
Has Buried Three Chiefs|P taken%9 laststand%30|He liked two of them
The Lake Stands Up|s x2.2 a3 r7 blunt push2 slow.7:3 hit>!wet:3|It has been lying down a very long time
Old King of the Marsh|m x3.4 blunt def_down.7:3 need:none wet>x1.35|He was not quick about it. He did not have to be
All the Spears on the Water|p a5 atk_up:4:.4 def_up:4:.35 haste:1 then>!wet:2|Every fire on the shore went out, and then you saw why
Calls the Old Crocodile|u sum:lizardman:3:6 then>!wet:2|There was a log. There were three logs
Marsh Comes Up to Meet You|g r8 a3 ground:brambles:3 then>!root:1,!wet:3|You had been standing on what you thought was the bank
Bone Spear of the First Chief|m x2.8 need:none r3 pierce ign.4 wet>x1.4 kill>&rage:3|It goes over the door. He has to stand on a stool to get it
# rb_magical_beast school:racial res:sp
tail_swipe
Pounce|m x1.3 c5 need:none full>x1.25|The bush had been looking at you for some time
Clout|m x1.4 blunt stun.15:1 need:none hit>!mark:1|One paw. It is a very large paw
Fur That Turns a Blade|P def+3 resist:slash:15|The sword went in, in a manner of speaking
Big Heart, Four Chambers, Each the Size of a Man|P hp%10 every4>hp4|You can hear it from the road
Whiskers First|P acc+6 start>!mark:2 night%5|The wind has moved round. So has she
Fluffs Up|b guard:2 def_up:2 then>!atk_down:1|It is mostly fur. You are not to know that
Cheeks Full of Nuts|h self x.9 +12 none then>sp15|For later. It is later
Ears Go Flat|b mindward:2 then>ward_blunt:2|She has heard that word before
Shake It|m x1.6 slash bleed.5:3 need:none bleed>x1.25|She has seen a dog do it with a rat
Long Tail|m x1.2 r3 blunt push1 need:none many>def_up:1 hit>!slow:1|You had been quite sure that you were far enough away
Sit on Him|m x1.3 blunt root.7:1 need:none hit>leech3|There is some muffled shouting
Mana in the Marrow|P matk%8 natk%8 mpregen%3 cast4>ready|She does not know where it comes from. It has always been there
King of This Bit of the Wood|P trait:zoc fort+5|It goes as far as that oak
Woke Up Hungry|P killheal%14 atk%5 mended>rage:2|Everything did look so much smaller today
Blind Them With Dust|d self a2 blind.6:2 then>!slow:1|She only turned round
Runes Along the Flank|b mdef_up:4:.4 shield:3 then>ward_negative:3|They have lit up. She says they do that
Trample|m x1.2 l4 blunt slow.5:2 need:none many>next20|There was a path. It goes through the camp now
Back to the Burrow|b hidden:2 regen:3:.06 then>next30 night>hp8|There is an eye in there, and it is not pleased
Loud Enough for the Next Valley|d self a3 fear.4:2 atk_down.6:2 fear>x1.2|All of the birds left at once
Tail Round the Ankles|m x1.4 r3 pull2 root.5:1 need:none|It has a great many scales, and a mind of its own
Two Hundred Winters|b def_up:4:.45 regen:4 mindward:4 then>&def_up:2|She has slept through worse than you
Whole Weight|m x2.4 blunt stun.35:1 need:none slow>x1.35|All of her, from a small hill
This One's Wood|b atk_up:4:.35 haste:2 then>&atk_up:2|She has been very patient about the noise
# ra_warbeast school:racial res:sp
savage_maul
Take the Horse as Well|m x1.5 c6 blunt push2 need:none hit>!slow:1|It had been a cavalry charge
Worry at the Armour|m x1.2 ign.4 def_down.6:3 need:none steel>x1.25|There is a way in. There is always a way in
Wears a Saddle, Bites the Rider|P atk%9 counter%14|Only the wrong rider
Warded Hide|P def+4 mdef+4 spelled>&mdef_up:1|Someone sat up all night with a needle, and she kept very still
Smells the Drums|P momentum%5 first+1|She was up before the bugle was
Chases the Tail|m x1.2 a1 self slash need:none then>eva_up:1 many>next25|She very nearly has it
Through the Shield Wall|m x1.5 l4 blunt def_down.5:2 need:none crowd>x1.25|And back again, for the ones who had turned round
Snap|m x2 crit25 bleed.6:3 need:none kill>rage:2|She was yawning. You had been told that she was yawning
Bowl Them Over|m x1.8 self a2 blunt push2 slow.6:2 need:none|There were ten of them, standing very neatly
Nobody Touches Her People|p a3 shield:3 def_up:3:.35 then>&hp6|She has gone and stood in the way
Somebody Trod on the Tail|b rage:3 regen:3:.06 then>!taunt:1|It is a long tail. It was bound to happen
Eats the Standard|P kill>&next15,hp3|Pole and all. The lion on it was only stitched
Snores Through the Shelling|P full>def_up:1 regen%1|They woke her for the important bit
Barding, Badly Chewed|P crit>dmg30:pierce def+2|It had been a full set, when they put it on her
# rw_elder_beast school:racial res:sp
Older Than the Road|P hp%16 def+6 regen%2|The road goes round her. Nobody remembers it being any other way
The Wood Holds Its Breath|P matk%14 natk%14 mdef+8|Even the river
Every Mark on Her Lights Up|P atk%12 mpregen%4 spelled>next30|You could read by it. You would have to be calm
sovereign_roar
Let the Forest Fall on Them|s x2.3 a3 r7 blunt slow.6:3 stun.3:1 many>&hidden:1|She said please. It is a very old word, the way that she says it
Wise King's Verdict|m x3.6 blunt sure def_down.6:3 need:none ill>x1.35 mage>x1.2|She did think about it first
Rolls Over on the Regiment|m x2.5 a3 self need:none blunt slow.8:2 crowd>x1.3 then>hp12|She had an itch. It was about the size of a regiment
Moss, and Swallows' Nests|b fortress:2 regen:5:.08 then>&ward_pierce:4,&hp8|There are three broods up there this year. She walks very carefully
Tells It How It Was|p a6 empower:3 atk_up:4 then>&mindward:3,&next25|It takes all night. Everybody is a little older at the end, and a good deal braver
`;
