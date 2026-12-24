// The Ranger's advancements and awakenings.
export default `
# ja_gunner need:gun
m
snipe
Steady the Barrel|b acc_up:3:20 atk_up:3:.25 still|A knee, an elbow, half a breath
Heavy Ball|r x1.5 push1 ign.2|Twice the lead and half again the powder
powder_burns
One Hole|P when:gun crit+6 far%4|He puts the second one through the first
Braced Against It|P when:gun def+4 fort+4 ign%8|It kicks. He does not
armour_piercer
Through the Door|r x1.4 l7 ign.3|He knew where you were standing behind it
Kneecap|r x1.4 slow1:3 root.4:1|He could have aimed higher
execution_shot
Cannon in the Hands|r x1.7 a1 push2 stun.2:1|It was built to stand on a wall
The Long Fuse|r x3 still acc15|You have time to hear it. Not to move
f
quick_draw
Left, Right|r x.75 *2 acc5|She never could decide which was the better
Step and Shoot|r x1.1 @eva_up:2:20|The smoke is where she was
gun_kata
Never Standing Still|P when:gun run%5 eva+5|You are aiming at the last place
The Other Pistol|P when:gun first+1 crit+6|You had been watching that hand
fan_the_hammer
Bounce Shot|r x1.2 bounce2|Off the bell, off the pan, off you
Powder in the Eyes|r x.9 blind.8:2 burn.4:2|Closer than anybody should be
Six for Six|r x.42 *6|Then she blows on them
Dead Centre Waltz|r x.8 a2 self|One turn, both arms out
killing_line
# jw_gunslinger need:gun
m
Dead Eye Discipline|P when:gun atk%15 crit+8|Thirty years, one wall, one nail
Gunsmoke Oath|P when:gun ign%20 finisher%25|He says it over the barrel each morning
Old Iron|P hp%12 when:gun far%5|It has outlived three owners and a war
High Noon|r x3.8 crit20 ign.3|The street is empty. It was not, a moment ago
Bell Tower Shot|r x2.6 l9 ign.5 slow.5:2|From up there you can see who matters
Last Word|r x2.4 exec.3 sure|He lets you have the first one
f
Two Guns, One Smile|P when:gun two:2 crit+8|You only ever remember the smile
Quicker Than Sorry|P first+1 when:gun atk%12|She does say it. Afterwards
Dances in Gunsmoke|P eva+10 when:gun run%6|Follow the smoke. She is not in it
Lead Rain Reel|r x.5 *4 a1|Quick, quick, slow, quick
Trick Shot for the Gallery|r x1.8 bounce4|Now watch the weathervane
Kiss the Barrel|r x3.4 crit40|For luck. Hers
# ja_beast_tamer school:nature res:sp
m
beast_command
Send the Pack|u sum:wolf:2:6|A whistle too low for you to hear
Lash Across the Eyes|m r2 x1.3 blind.6:2 need:whip|It cracks a hand's width from your face. Then it does not
First Bite|P opener%20 pack%5|The one who bites first eats first
lash_mastery
Runs With Them|P move+1 summon%20|He sleeps on the floor with the dogs
summon_dire_wolf
Pull Him Down|m x1.4 r2 pull2 slow.6:2 need:whip|Round the ankle. The rest is the pack's
snarl
call_the_pack
Loose the Bear|u sum:forest_bear:1:7|He opens the gate and stands well aside
Throat|m x2.4 c4 bleed.8:3 fear.3:2 need:melee|He learned it from them
f
feral_bond
Come When You're Called|u sum:wolf:1:7|By name. She has a name for every one of them
Sing Them Quiet|d a1 charm.4:1 atk_down.7:2|Even the ones on your side lie down
pack_tactics
A Voice They Know|P pres%12 summon%15|She has never once raised it
cracking_guard
Hush Now|d r4 sleep.55:2|One finger to her lips
Whip and Whisper|m r2 x1.3 def_down.6:3 atk_down.4:2 need:whip|The whip is for you. The whisper is for them
Tend the Pack|h x1.6 a1 cleanse|Paws, claws and people, in the order they came in
summon_boar
Her Favourite|u sum:forest_bear:1:7:her_bear|He was this small when she found him
All of You, Now|p a3 haste:2 atk_up:3|She points. Everything with teeth looks where
# jw_beast_king school:nature res:sp
m
Alpha of Alphas|P summon%40 atk%8|He looked at the bear until the bear looked away
Blood of the Den|P drain%8 regen%2 hp%10|He heals the way they do, by licking his teeth
Every Tooth Is His|P pack%9 atk%6|Pull one of them off you and there is another
King's Hunt|u sum:wolf:4:8|They come out of the trees on every side
The Old Bear and the Bull|u sum:forest_bear:2:8|He only had to say please to one of them
Roar of the Whole Forest|m x1.9 a3 self sonic fear.5:2 atk_down.7:2 need:none|He starts it. The forest finishes
f
Queen of Claws and Feathers|P summon%35 pres%15|There is an owl on her shoulder. It outranks you
None of Them Bite Her|P cover%15 regen%2|She has never been bitten. Think about that
What the Birds Say|P acc+12 eva+8 crit+5|They told her where you were an hour ago
Lullaby for Monsters|d a2 r5 sleep.5:2 charm.3:1|Down, all of you. There
The Stampede Is Hers|m x2 l8 push2 stun.25:1 blunt need:none|It takes a while to pass
Mother of the Pack|p a4 atk_up:4:.3 regen:4 haste:1|Hers. Every last one
# ja_sharpshooter need:bow
m
piercing_arrow
To the Ear|r x1.7 still acc10|The bow groans. He does not
Nail the Boot Down|r x1.2 root.8:2|You had plans to use it
bow_mastery
Shoulders Like Oak|P when:bow dmg+4 ign%12|Two men cannot string it
Through and Through|P when:bow ign%20 far%3|He has never got an arrow back
Clean Through the Shield|r x1.7 ign.6 def_down.5:2|It was a good shield
Three Men Deep|r x1.5 l8|He waited until you lined up
Splitting Shot|r x1.3 a1 bleed.5:3|The shaft breaks where he scored it
Siege Arrow|r x2.7 push2 stun.25:1|It is as long as he is
hunting_arrow
barrage
f
hamstring_shot
Held Breath|b acc_up:2:25 atk_up:2:.35 hidden:1|She can hold it a very long time
blinding_shot
steady_draw
The Right Moment|P crit+9 opener%20 when:bow|It is always the one after you relax
Eyes of the Hawk-Mother|P acc+10 far%4 range+1|She can tell you what the hawk is looking at
Between Heartbeats|r x1.6 crit35|Yours. Not hers
Mark and Release|r x1.2 mark1:3|The feather on it is red so the others can see
deadly_precision
Patience Rewarded|r x2.4 low.35:1.6|She has been watching you get tired
Needle Through the Visor|r x2.2 blind1:2 crit20|There is a gap. There is always a gap
Wait for It|b hidden:2 acc_up:3:20 atk_up:3:.35|Not yet
# jw_skypiercer need:bow
m
Bow of the First Hunter|P when:bow atk%20 far%5|It is older than the word for bow
Nothing Stops It|P when:bow ign%30 crit+5|Shield, coat, man, tree
Draws the Moon Down|P when:bow range+1 big%20|He missed it once. It moved
Sky-Splitting Arrow|r x3.6 l10 ign.6|The clouds are in two halves now
Fall of the Sun Arrow|r x2.4 a2 fire burn.7:3|He shot it up an hour ago
Pin the Giant|r x3 root1:2 stun.3:1|One foot, and then he takes his time
f
One Arrow Is Enough|P when:bow opener%35 crit+8|She only ever carries the one
Wind Tells Her|P when:bow far%6 acc+12|Left a little, it says. Now
Quiet as Snowfall|P eva+10 finisher%30|You will not hear the string
The Arrow Already Loosed|r x3.2 crit50 sure|She shot it before you came round the corner
Stars Falling in a Row|r x.7 *5 bounce1|One, and one, and one
Where You Will Be|r x2.6 delay.6 slow1:2|She never aims at where you are
`;
