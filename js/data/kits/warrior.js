// The Warrior's advancements and awakenings.
export default `
# ja_berserker
m
rage
Bite the Shield|b atk_up:4:.4 def_down1:3:.15|There are teeth marks in the rim. They are his
Split the Log|m x1.8 acc-8 steel>x1.4|You are the log
bloodlust
hard_to_kill
Worse Than It Looks|P laststand%45 hurt.2>hp5|It looks very bad
reaving_spin
Red Swing|m x2 hp.07|He did not feel that. He will
Trample Them|m x1.4 c5 push2 kill>next40|He was going that way in any case
Beyond Pain|b hp.15 rage:3 shield:2|There is a door past it. He knows where the handle is
Wounds First|m x2.2 low.5:1.5 steal.2 bleed>x1.3|He looks for the place where somebody has already started
Howling Overhead|m x3 acc-12 stun.3:1|You hear it before it comes down. So does the next village
Chews Glass|P cursed.5>hp6,atk_up:1|It was that or talk
More Scar Than Skin|P hardy%18 critted>rage:1|There is a map in there somewhere
Axe Leads, He Follows|P run%4 kill>stride3|They have an understanding
f
Straight In|m x1.3 c6 @haste:1|She did not wait for the horn
Two Before One|m x.85 *2 bleed.35:3 kill/1>again pack>x1.2|The second one is for the first one
Laughing|b haste:2 atk_up:2 mindward:2|It started as a cough
savage_vigour
Does Not Stop|P momentum%6 move+1|Somebody shouted her name. She is three men past that
Blood on Her Teeth|P killheal%12 killsp%15 kill>!fear:1|Not hers. Mostly not hers
Whirl and Whoop|m x.8 a1 self *2 many>&acc_up:2|Round once, and round again because it was fun
Break Their Rhythm|m x1.5 slow.6:2 delay.4|She hits you between two thoughts
Chase Them Down|m x1.5 c7 low.4:1.6|Run. She likes it
Storm of Hatchets|m x.5 *6 bleed>leap50|There were only two. It felt like more
Not Tired Yet|h self x1.6 @haste:2|She says that every time
Heads Will Roll|m x2 a1 exec.15|One of them goes quite a long way
Red Ribbon, Was White|P bane:human:8 foefall>next20|She keeps meaning to wash it
Drunk on It|P hurt>sp5,mp5|She does not drink. She does not need to
Shouts the Count|P reap%5 kill>&acc_up:2|Nine! Ten! You were eleven
# jw_wrathbringer
m
Rage Without Bottom|P laststand%70 atk%8|People have dropped stones in and listened
Too Angry to Die|P undying hardy%35|Death came. It decided to come back later
Red Mist|P big%20 ign%18|He cannot see your shield. He does not know you have one
World-Breaker Swing|m x4 acc-10 a1 hit>!ground:brambles:2|He only has the one. You only need the one
Bleeding Mountain|b hp.2 rage:4 fortress:1 regen:4:.08|It is pouring out of him, and he is getting up
Tear the Sky Down|m x2.7 a2 self stun.35:1 hp.08 me>x1.35|Both hands, and then the sky
Dragged by the Beard|m x2.5 pull2 stun.35:1 need:none half>x1.35|You should have shaved
Foam|b rage:3 haste:2 cleanall me>hp15|It is not soap
Through the Horse, Too|m x2.2 l5 ign.3 kill>nova60|He did apologise to the horse
f
Faster With Every Kill|P momentum%9 killsp%25|She is counting. Out loud
Beautiful and Terrible|P critdmg+30 kill>!fear:1|The song about her leaves out most of it
Wind in the Axe|P atk%14 run%6 move+1|It whistles, coming in
Dance of the Red Skirt|m x.62 *6 a1 kill>hp10|It was white this morning
Scream of the Shieldmaiden|p a4 rage:3 haste:1|They all hear it. They all become her
Last One Standing Wins|m x3.2 low.4:1.5 @haste:2|She always has been, so far
Kick Off the Shield|m x2.3 behind steel>x1.4 hit>strip|She used it as a step
Sings While She Works|b atk_up:4:.4 haste:2 regen:3 crowd>next50|It has a chorus. You are in it
Boots, Braids, Blades|m x.75 *4 bleed.4:3 @haste:1 kill>grow4:atk:4|The braids have weights in
# ja_warlord
m
First Over the Wall|m x1.5 c5 @taunt:1 @atk_up:2|They follow him because he is in front
Raise the Standard|p a3 atk_up:4:.25 def_up:4 then>&mindward:3|It has been shot through eleven times. It is up
Hold This Ground|p a2 def_up:3:.3 regen:2 crowd>&shield:1|He draws the line with a boot
Leads by the Front|P inspire%9 hp%6|He has never sent anybody anywhere he was not going
Old Campaigner|P def+3 atk%6 when:armoured|He has slept in that armour for most of his life
Voice Like a Horn|P pres%20 cover%8|They hear it over cannon
On My Mark|a r4 again then>~atk_up:1|He chops his hand down
Crush the Centre|m x1.6 a1 def_down.6:2:.3 many>!atk_down:2|Break the middle, and the ends will notice
Officer's Challenge|m x1.6 taunt1:2 mark.8:2|You, with the feather
Break Them|m x2.6 @atk_up:3:.3 kill>&haste:1|One word. The whole line leans forward
Iron Discipline of the Line|p a3 def_up:3:.35 mindward:3 cleanall|Backs straight. Shields up. Breathe
The Charge That Won It|m x2.2 c6 a1 push2 stun.25:1 kill>&atk_up:2|He was told to wait
Knows the Ground|P def+2 start>&def_up:2|He walked it last week, with a stick
Shares the Bottle|P every3>&hp4,&sp6|It goes down the line and it comes back empty
Two Horses Killed Under Him|P hp%7 low>&rage:2|He sends money to the horses' families
f
Read the Field|d a2 r6 mark.8:3 then>&next20|She pointed at you an hour ago, on a map
Feint Left|p a3 haste:1 @acc_up:3 then>late20|They believed her. People do
Lead the Blow|m x1.4 def_down.8:3:.3 hit>&next25|She shows them where. They do the rest
Won Beforehand|P first+1 inspire%8|She wrote the letter to their widows last night
Beloved Captain|P pres%20 inspire%6 cover%6|She knows all their children's names
Three Moves Ahead|P acc+8 at3>ready|You just did what she wrote down
Now, All of You|p a2 haste:2 atk_up:2 open>&next40|A lifted finger
Trap Closes|d a1 r5 root.7:2 def_down.6:2|You marched all night to get exactly here
Speech Before Battle|p everyone atk_up:4:.2 mindward:4|Short. They can all still recite it
Checkmate|m x2.4 perill.2 ill>!silence:2|She takes the piece off the board
Take Heart|p a3 regen:3 shield1:3|She says one name and then the next one
Bugle for the Reserve|a r5 again haste1:2|You thought that was all of them
Letters From Everywhere|P start>!def_down:3|Your cook writes to her
Sleeps Before Battles|P full>&acc_up:1,mp4|Like a child. It frightens the staff
Pins and Ribbon|P area%10 cast4>&soon15|The red ones are you
# jw_conqueror
m
Three Crowns Taken|P inspire%14 atk%10|He melted two of them down
Army of One Mind|P pres%30 cover%14 bless>&sp6|Nobody has given the order. Everybody has started
Scar for Every Province|P hp%16 taken%6 hurt>grow1:def:8|He can show you where yours will go
March Over Them|m x2.4 l7 push2 slow.7:2 many>&regen:2|It is a very wide road when he has finished
The World Kneels|m x2 a3 self fear.5:2 def_down.6:3|Region by region
To the Last Banner|p a5 atk_up:4:.4 def_up:4:.3 haste:1|Every one of them left is worth ten
Pulls the Banner Down|m x2.4 a1 atk_down.7:3:.3 kill>&next40|He wiped his boots on it
Winter Camp|p a4 regen:4:.08 def_up:4 then>&ward_cold:4|Every fire has a pot on it. He checked
Bring Up the Rams|m x2.7 blunt def_down1:3:.4 steel>push3|There was a gate here
f
Empress of the Map|P inspire%16 pres%25|There are pins in it. Some of them are people
Never Lost a Company|P cover%20 regen%2 matelow>~shield:2|She counts them out and she counts them back
Bends the Knee of Kings|P big%25 exploit%15|They rehearse it before they see her
Total Victory|m x3 def_down1:3:.4 mark1:3|It was over on paper last week
Every Gate at Once|p a5 haste:3 atk_up:3:.3 then>&cool1|She drops the handkerchief
Terms of Surrender|d a2 r6 charm.35:1 atk_down.9:3:.35 silence.5:2|They are very reasonable. Sign there
Ink Before Blood|d everyone r9 mark.6:3 then>strip|She signed all your names this morning
Marry Him or Burn It|d r7 charm.6:2 mage>!silence:2|He has till noon
The Reserve Was the Army|p a4 again uses1 then>&atk_up:2|You had been fighting the cooks
# ja_weapon_master
m
The Right Tool|b atk_up:3:.3 acc_up:3:15 then>cool1|He looks at you, and then at the rack
Pommel, Edge, Point|m x.65 *3 def_down.4:2|There are three ends to a sword
Disarm and Discard|m x1.3 atk_down.9:3:.3 steel>strip|He looks at yours, and drops it
Ten Thousand Hours|P atk%8 acc+8|With each of them
Finds the Seam|P ign%18 hit.25>!def_down:2|All armour is made of pieces
Heavy End Forward|P when:two atk%14|He learned it from a carter
Hook the Shield Away|m x1.5 ign.4 pull1 def_down.6:2|It was a good shield. It is over there now
Sweep, Step, Sweep|m x1.1 a1 self *2 slow.4:2 slow>x1.25|A field gets mown like this
Weight and Wedge|m x2 stun.25:1 ign.2 full>!def_down:2|You put the edge here, and then you lean
Lesson's End|m x2.8 crit15 ign.25|That was how you do it
Full Arsenal|m x.6 *5 bleed.4:3 then>cool1|Each one in turn, and back on the rack
Master's Guard|b guard:3:.8 def_up:3:.35 then>ward_slash:2|He is holding it wrong on purpose
Callus on Callus|P tenacity%16 blow5>cool1|You could strike a match on him
Splits the Difference|P big%12 small%8|You are taller. He has allowed for that
Oils All Forty|P critdmg+18 crit>!def_down:2|Every night. It takes till two
f
Swap Hands|m x.95 *2 hit>next20|You were watching the empty one
Borrow Yours|m x1.4 steal.1 atk_down.8:3|She will give it back. In a manner of speaking
Reach, Then Close|m x1.2 r2 pull1 slow.5:2 then>surecrit|Now you are at the wrong distance for that
Already in Her Hand|P first+1 start>surecrit|You never see her draw. You see her holding it
two_weapon_mastery
Light on the Grip|P acc+6 when:melee swing%4|She holds it as if it were a bird
Chain of Steel|m x.55 *4 crit10 crit>rob|Sword, axe, knife, sword
Turn the Blade Aside|b guard:2:.6 then>ward_pierce:2|Two fingers, on the flat of it
Whatever Is Nearest|r x1.6 r5 stun.25:1 slash need:none|It was a chair
Nine Weapons Falling|m x1.2 a2 self bleed.5:3 many>next30|She throws them up. She walks away
The Next One and the Next|m x.5 *6 kill>sp25|You are still parrying the second
Unfair Advantage|b haste:2 atk_up:3:.3 then>!atk_down:2|She has fought with worse than you have
Off the Rack|P atk%5 kill>ready|She has not looked at the price
Learnt It Off You|P study%5 critted>copy,next30|Just now. Watching
Balance on One Finger|P miss>soon25|The sword is on the finger. So is she
# jw_thousand_arms
m
Every Blade Ever Made|P atk%20 ign%15|He can tell you who forged it, and what it was for
Hands Remember|P fresh%20 skill%15|He is thinking about supper
Nothing He Cannot Use|P dmg+5 acc+8 swing%5|He once won with a ladle
Armoury of the Dead|m x2.4 a2 self slash bleed.6:3|All of them stand up out of the ground at once
One Perfect Stroke|m x4 sure still>x1.25|It took forty years, and then it took no time
A Thousand and One|m x.5 *8 live>!bleed:3|He carries a spare
Pick One Up|m x.9 *3 stun.2:1 live>surecrit|The field is covered in them
Rack Falls Forward|m x1.8 a2 slash bleed.6:3 many>grow4:atk:4|He had stood it there on purpose
Every Guard He Knows|b guard:4:.9 def_up:4:.4 then>ward_slash:3,ward_blunt:3|There are two hundred and six
f
Arms Like a River|P two:2 atk%14|Nobody can say how many. She has not told them
Faster Than Counting|P fresh%25 cast3>soon20|Somebody tried. He got to nineteen
Steel Listens to Her|P skill%10 hit.2>next30|It leans toward her in the rack
Rain of Every Weapon|r x2 a2 r7 slash need:none bleed.5:3|She let go of all of them an hour ago
Goddess With Many Hands|m x.42 *10 kill>cool2|There is a statue like this. It frightened her as a girl
Choose Your Death|m x3.4 crit30 ign.4 kill>ready|She holds out two. It is a kindness, really
Juggles Them|m x.48 *6 a1 crit12 many>free|There are more in the air than there were
Trade You|m x2.4 atk_down.9:3:.35 hit>rob|Yours was nicer
Left Hand Also Knows|b haste:3 crit25 then>next50|She taught it separately
`;
