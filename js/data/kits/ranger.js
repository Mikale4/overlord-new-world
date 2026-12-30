// The Ranger's advancements and awakenings.
export default `
# ja_gunner need:gun
m
snipe
Steady the Barrel|b acc_up:3:20 atk_up:3:.25 still then>surecrit|A knee, an elbow, half a breath
Heavy Ball|r x1.5 push1 ign.2|Twice the lead and half again the powder
powder_burns
One Hole|P when:gun far%4 study%5|He puts the second one through the first
Braced Against It|P when:gun def+4 fort+4 ign%8|It kicks. He does not
armour_piercer
Through the Door|r x1.4 l7 ign.3 steel>x1.35|He knew where you were standing behind it
Kneecap|r x1.4 slow1:3 root.4:1|He could have aimed higher
execution_shot
Cannon in the Hands|r x1.7 a1 push2 stun.2:1|It was built to stand on a wall
The Long Fuse|r x3 still acc15|You have time to hear it. Not to move
Waxed Coat|P resist:fire:20 hurt.3>ward_pierce:1|Rain, powder and worse
Counts His Shots|P blow6>surecrit,next40|He has never been wrong yet
Shoulder Knows|P when:gun atk%6 still>next20|It is one large bruise, and it is never wrong
f
quick_draw
Left, Right|r x.9 acc5 bounce1|She never could decide which was the better
Step and Shoot|r x1.1 hit>slip2|The smoke is where she was
gun_kata
Never Standing Still|P when:gun run%5 moved3>next25|You are aiming at the last place
The Other Pistol|P when:gun first+1 miss>next50|You had been watching that hand
fan_the_hammer
Bounce Shot|r x1.2 bounce2|Off the bell, off the pan, off you
Powder in the Eyes|r x.9 blind.8:2 burn.4:2|Closer than anybody should be
Six for Six|r x.42 *6 kill>ready|Then she blows on them
Dead Centre Waltz|r x.8 a2 self crowd>x1.3|One turn, both arms out
killing_line
Hat Stays On|P tenacity%18 far.4>!mark:2|Eleven duels. Same hat
Spare in the Boot|P when:gun dry>sp40,next40|And one more, if you are counting
Ricochet Sums|P miss>leap50:pierce|She did them while you were talking
# jw_gunslinger need:gun
m
Dead Eye Discipline|P when:gun atk%15 crit+8|Thirty years, one wall, one nail
Gunsmoke Oath|P when:gun ign%20 finisher%25|He says it over the barrel each morning
Old Iron|P hp%12 when:gun far%5|It has outlived three owners and a war
High Noon|r x3.8 crit20 ign.3 lone>x1.3|The street is empty. It was not, a moment ago
Bell Tower Shot|r x2.6 l9 ign.5 slow.5:2|From up there you can see who matters
Last Word|r x2.4 exec.3 sure kill>&atk_up:2|He lets you have the first one
Doors Swing Shut|r x1.7 cone4 slow.6:2 open>x1.35|Nobody else came in after that
Reads the Wind, Spits|b acc_up:4:25 atk_up:4:.35 still>surecrit|It was coming from the left
Shot the Rope|r x2.7 root.5:1 hit>!ground:brambles:2|He meant to. He always says that
f
Two Guns, One Smile|P when:gun two:2 crit+8|You only ever remember the smile
Quicker Than Sorry|P first+1 when:gun atk%12|She does say it. Afterwards
Dances in Gunsmoke|P when:gun run%6 move+1 kill>ground:smoke:1|Follow the smoke. She is not in it
Lead Rain Reel|r x.5 *4 a1 many>slip2|Quick, quick, slow, quick
Trick Shot for the Gallery|r x1.8 bounce4 kill>coin2|Now watch the weathervane
Kiss the Barrel|r x3.4 crit40|For luck. Hers
Coin in the Air|r x1.2 *2 crit30 crit>coin2,leap50|It has not come down yet
Over the Bar|b haste:3 hidden:1 then>slip4|She did not spill any
Pins Your Shadow|r x2.4 root1:2 slow>x1.3|Six holes round the edge of you
# ja_beast_tamer school:nature res:sp
m
beast_command
Send the Pack|u sum:wolf:2:6 then>!mark:2|A whistle too low for you to hear
Lash Across the Eyes|m r2 x1.3 blind.6:2 need:whip hit>late10|It cracks a hand's width from your face. Then it does not
First Bite|P opener%20 pack%5|The one who bites first eats first
lash_mastery
Runs With Them|P move+1 summon%20|He sleeps on the floor with the dogs
summon_dire_wolf
Pull Him Down|m x1.4 r2 pull2 slow.6:2 need:whip pack>x1.3|Round the ankle. The rest is the pack's
snarl
call_the_pack
Loose the Bear|u sum:forest_bear:1:7|He opens the gate and stands well aside
Throat|m x2.4 c4 bleed.8:3 fear.3:2 need:melee|He learned it from them
Scars He Can Name|P hp%7 callfall>hp12|This one was Duchess. Duchess was sorry
Walks at the Front|P company%6 call>&def_up:2|They will not go where he will not
Raw Meat in the Bag|P kill>&hp8,&haste:1|Do not open the bag
f
feral_bond
Come When You're Called|u sum:wolf:1:7 me>shield:1|By name. She has a name for every one of them
Sing Them Quiet|d a1 charm.4:1 atk_down.7:2 then>late20|Even the ones on your side lie down
pack_tactics
A Voice They Know|P pres%12 summon%15|She has never once raised it
cracking_guard
Hush Now|d r4 sleep.55:2|One finger to her lips
Whip and Whisper|m r2 x1.3 def_down.6:3 atk_down.4:2 need:whip|The whip is for you. The whisper is for them
Tend the Pack|h x1.6 a1 cleanse then>~haste:1|Paws, claws and people, in the order they came in
summon_boar
Her Favourite|u sum:forest_bear:1:7:her_bear then>ward_slash:3|He was this small when she found him
All of You, Now|p a3 haste:2 atk_up:3 then>stride2|She points. Everything with teeth looks where
Knows Every Growl|P step>!fear.4:1|That one means she likes you
Sleeps in the Kennel|P regen%2 alone/1>sum:wolf:3|It is warmer than the house
Burrs in Her Skirt|P near.35>!bleed:2,!slow:1|She has stopped picking them out
# jw_beast_king school:nature res:sp
m
Alpha of Alphas|P summon%40 atk%8|He looked at the bear until the bear looked away
Blood of the Den|P drain%8 regen%2 hp%10|He heals the way they do, by licking his teeth
Every Tooth Is His|P pack%9 atk%6|Pull one of them off you and there is another
King's Hunt|u sum:wolf:4:8 then>!fear:1|They come out of the trees on every side
The Old Bear and the Bull|u sum:forest_bear:2:8 grave>&regen:3|He only had to say please to one of them
Roar of the Whole Forest|m x1.9 a3 self sonic fear.5:2 atk_down.7:2 need:none|He starts it. The forest finishes
Bites the Bit in Half|b atk_up:4:.45 haste:2 then>steady|The horse was impressed
Drag Down the Tall One|m x2.6 bleed.8:3 need:none big>x1.35 pack>!root:2|Teeth first. Manners after
Eyes in the Treeline|d a2 r7 fear.6:2 night>!mark:3|Forty of them. Then eighty
f
Queen of Claws and Feathers|P summon%35 pres%15 callfall>rage:2|There is an owl on her shoulder. It outranks you
None of Them Bite Her|P cover%15 regen%2|She has never been bitten. Think about that
What the Birds Say|P acc+12 foecast>!mark:1 step>stride1|They told her where you were an hour ago
Lullaby for Monsters|d a2 r5 sleep.5:2 charm.3:1|Down, all of you. There
The Stampede Is Hers|m x2 l8 push2 stun.25:1 blunt need:none many>sum:wolf:3|It takes a while to pass
Mother of the Pack|p a4 atk_up:4:.3 regen:4 haste:1|Hers. Every last one
Hawk, Hound, Hare|s x.8 *3 r7 slash bleed.4:3 kill>sum:hunting_hawk:3|In that order, and very fast
Hand on Its Head|a r6 atk_up1:4:.4 regen1:4 then>~purge|It has killed nine men. It leans into her
Fur Coat of Everybody|p a3 shield:3 then>&ward_cold:3,&regen:3|They all lay down round you. Nothing got in
# ja_sharpshooter need:bow
m
piercing_arrow
To the Ear|r x1.7 still acc10 full>!silence:1|The bow groans. He does not
Nail the Boot Down|r x1.2 root.8:2 root>x1.5|You had plans to use it
bow_mastery
Shoulders Like Oak|P when:bow dmg+4 ign%12|Two men cannot string it
Through and Through|P when:bow ign%20 far%3|He has never got an arrow back
Clean Through the Shield|r x1.7 ign.6 def_down.5:2|It was a good shield
Three Men Deep|r x1.5 l8 many>next20|He waited until you lined up
Splitting Shot|r x1.2 bleed.5:3 bounce2|The shaft breaks where he scored it
Siege Arrow|r x2.7 push2 stun.25:1 steel>!def_down:3|It is as long as he is
hunting_arrow
barrage
Bowstring Scar|P dmg+3 step>dmg50:pierce|All the way up the inside of the arm
Feet Planted|P when:bow rooted%14|You could build a house on them
Buys Good Arrows|P hit.3>!def_down:2|He is careful about very little else
f
hamstring_shot
Held Breath|b acc_up:2:25 atk_up:2:.35 hidden:1|She can hold it a very long time
blinding_shot
steady_draw
The Right Moment|P crit+9 opener%20 when:bow|It is always the one after you relax
Eyes of the Hawk-Mother|P acc+10 far%4 range+1|She can tell you what the hawk is looking at
Between Heartbeats|r x1.6 crit35 still>x1.25|Yours. Not hers
Mark and Release|r x1.2 mark1:3|The feather on it is red so the others can see
deadly_precision
Patience Rewarded|r x2.4 low.35:1.6|She has been watching you get tired
Needle Through the Visor|r x2.2 blind1:2 crit20|There is a gap. There is always a gap
Wait for It|b hidden:2 acc_up:3:20 atk_up:3:.35 night>cool2|Not yet
Eats an Apple First|P every3>next35|You are still a long way off
Counts the Leaves|P opener%12 foefall>mp4,sp4|If one of them moves, that is you
Second Arrow Is Ready|P when:bow blow4>leap60:pierce|She did not think she would need it
# jw_skypiercer need:bow
m
Bow of the First Hunter|P when:bow atk%20 far%5|It is older than the word for bow
Nothing Stops It|P when:bow ign%30 crit+5|Shield, coat, man, tree
Draws the Moon Down|P when:bow range+1 big%20|He missed it once. It moved
Sky-Splitting Arrow|r x3.6 l10 ign.6 many>leap60|The clouds are in two halves now
Fall of the Sun Arrow|r x2.4 a2 fire burn.7:3|He shot it up an hour ago
Pin the Giant|r x3 root1:2 stun.3:1|One foot, and then he takes his time
Rope and Iron|r x2.5 pull3 root>x1.4|He reels you in like a fish
Knock the Birds Out|r x1.7 a2 stun.25:1 many>cool1|It was the noise that did it
Draw Until It Creaks|b atk_up:3:.5 crit25 still>free|The bow is asking him to stop
f
One Arrow Is Enough|P when:bow opener%35 at1>surecrit|She only ever carries the one
Wind Tells Her|P when:bow far%6 acc+12|Left a little, it says. Now
Quiet as Snowfall|P finisher%30 foefall>hidden:1|You will not hear the string
The Arrow Already Loosed|r x3.2 crit50 sure late>x1.3|She shot it before you came round the corner
Stars Falling in a Row|r x.7 *5 bounce1|One, and one, and one
Where You Will Be|r x2.6 delay.6 slow1:2|She never aims at where you are
Breathes Out Snow|b hidden:2 acc_up:3:25 then>next60|There is nobody on that ridge
Feather in Your Collar|r x2.5 sure mark1:3 live>hidden:1|You found it before you felt it
Goose Flight|r x.65 *4 a1 kill>stride3|They go over in a line, crying
`;
