// The Martial Artist's advancements and awakenings (data/kitlang.js readKits: a class, then his kit (m) and hers (f),
// three lines to a slot, in the order of data/tree.js SLOTS_AT: levels 1, 3, 7, 9 and then 5 of an advancement, 1, 5 and
// then 3 of an awakening; a line is a skill the game has already, by its id, or a new one).
export default `
# ja_monk need:staff
m
Still Water|b guard:3:.5 regen:3|He breathes out, and waits for you
Iron Bell|b def_up:3:.35 mdef_up:3:.35|A body struck every day for ten years
Returning Palm|m x1.5 push2 @guard:1:.4|Your own weight, given back to you
Unmoved|P when:unarmoured counter%20 def+4|You hit him. Nothing about him changes
Stone Breath|P regen%3 fort+6|One breath for every step of the temple stairs
Mirror of the Self|P thorns%25 taken%5|What you do to him you do to yourself
Temple Gong|m x1.6 a1 sonic stun.3:1|One strike, and the air rings
Pressure of the Mountain|m x1.9 def_down.6:2:.3 ign.3|Slowly, and with all of it
Breath of Ten Years|h self x1.7 cleanse me>fortress:1|In. Out. The wound is an old one now
Thunder Held Still|m x2.6 stun.4:1 still>x1.3|He has not moved yet. It is already over
Palm of the Empty Room|m x1.7 a1 self push2 alone>nova40|Everyone in it is somewhere else
The Blow Returned|b fortress:1 guard:3:.7|Hit him. Please
Rice and Cold Water|P healed%15 full>free|He has had the same breakfast for thirty years
The Bell Does Not Ring Itself|P counter%12 counter>nova25:sonic|You rang it
Sits Through Anything|P tenacity%25 cursed>pass|There was an earthquake once. He remembers it fondly
f
afterimage
Falling Petal Step|b blink3 eva_up:2:25 then>surecrit|The petal lands. She does not
Water Around Stone|m x1.3 *2 @eva_up:2:15|You are the stone
greater_evasion
stride_of_wind
Nothing to Hit|P when:unarmoured eva+9 dodge>next25|The robe moves. There is nobody in it
Reed in the Wind|m x1.4 slow.6:2 @eva_up:2:20|Bends, and comes back faster
Nine Open Palms|m x.42 *5 hit>wither4:def:4|Count them, if you can
possibility_sense
River of Hands|m x1.5 a1 blind.4:2 many>haste:1|It does not stop at the first of you
One Breath, Three Places|m x.95 *3 crit15 behind|She was in all of them
Dance of the Crane King|b eva_up:3:35 haste:2 crowd>stride2,next30|Wings first, then feet
Barefoot on the Wall|P move+1 still>hidden:1|The wall did not mind
Empty Sleeve|P dodge>!swap,next20|You caught the sleeve. She had left it for you
Quiet Pulse|P every3>cleanse,cool1|You could set a clock by it
# jw_enlightened need:staff
m
Body Without Wound|P regen%4 taken%8 immune:poison immune:bleed|There is nothing left in him to hurt
The Mountain Answers|P counter%25 when:unarmoured def+6 counter>push2|Every blow he takes is a question
Weight of Silence|P when:unarmed atk%20 finisher%25|He says nothing, and then he hits you
World Stops Here|m x2.4 a2 self stun.4:1 blunt then>cool1|He sits down. The ground feels it
Buddha's Closed Fist|m x3.4 ign.5 push2 hit>!atk_down:2|A hand that has not been closed in thirty years
Beyond the Last Breath|b fortress:2 regen:4:.1 mindward:4|He was tired of dying, so he stopped
One Finger|m x2.8 blunt still>!stun:1 full>x1.3|He has nine more. He has never needed them
Sat Down in the Road|b def_up:4:.45 regen:4:.1 then>!taunt:1,!atk_down:2|The army went round, in the end
Bell Under the World|m x1.7 a2 self sonic mage>!silence:2 many>&mindward:2|It has been ringing since before there were ears
f
Footsteps on Water|P move+1 eva+12 when:light immune:slow|The lake does not notice
She Was Never Here|P eva+8 counter%20 dodge>late15|A robe, a lantern, and then nobody
Thousandfold Calm|P tenacity%35 mpregen%3 acc+10|A bell in a high place
Lotus Unfolding|m x.62 *5 a1 kill>hp8,mp8|Every petal is an open hand
Gentle Way of Ending|m x2.6 crit35 stun.35:1|She is sorry. It does not help
Sky Without Edges|p a4 eva_up:3:20 haste:2 regen:3|She moves, and they all move with her
Lotus on the Current|b eva_up:3:30 cleanall then>pass|The river does the work
Turn the Whole River|m x1.9 a1 push2 many>soon40|She put one hand in it, and it thought again
Palm Through Smoke|m x2.8 ign.5 steel>strip|There was a man behind the smoke
# ja_brawler need:unarmed
m
Bottle and Boot|m x1.4 bleed.6:3 blunt|Nobody said anything about rules
Head First|m x1.7 stun.35:1 hp.04 crit>ready|His is harder
Pit Stomp|m x1.3 a1 blunt slow.5:2 many>next15|The boards jump
Broken Nose, Twice|P hp%8 hurt.3/2r>next15|It never set right. He does not mind
Cartman's Hands|P when:unarmed dmg+4 skill%8|He used to load carts
Meaner Than You|P laststand%35 drain%4 low>purge,rage:2|He is only getting warm
Drag Him Down|m x1.4 root.6:2 def_down.5:2 big>x1.25|Two of them on the floor, and one of them likes it
Eat Dirt|m x1.5 blind.8:2 blunt push1|A handful of it, and then the fist
Second Wind, Third Drink|h self x1.8 @atk_up:2|Somebody passes him a cup
Haymaker|m x3 acc-10 miss>surecrit|Everybody in the pit sees it coming. It does not help
Last Man in the Pit|m x1.7 a1 self @atk_up:3:.25|Next
No Bell|m x.7 *4 hp.05 hit>late10|Nobody rang it, so he did not stop
Nose for It|P exploit%12 foemend>next30|He can smell a limp from across the road
Pays His Tab in Teeth|P kill>coin4,sp10|The landlord has a jar of them
Forearms Like Fence Posts|P def+3 near.3>dmg40,!atk_down:1|You hit him. Look at your hand
f
Quick Left|m x.9 *2 acc10 miss>next25|And you were watching the right
Heel to the Knee|m x1.3 slow.8:2 def_down.4:2 hit>wither1:move:2|Taller people fall further
Play to the Crowd|b atk_up:3:.25 @haste:1 taunt:1|She bows. They roar. You look
Fast and Mean|P when:unarmed small%14 kill>stride2|She was hitting you while she talked
Crowd Favourite|P killheal%10 killsp%15|They throw coins. She keeps them
No Rules Down Here|P exploit%20 ail%15|There were rules? Nobody told her
Elbow, Knee, Elbow|m x.72 *3 crit>!stun.5:1|In that order
Spit and Swing|m x1.7 blind.7:1 crit15 blind>x1.4|She smiles first
Rope Trick|m x1.6 c5 stun.25:1 hit>!swap|Off the ropes and back again, faster
The Whole Fist|m x2.5 crit25 crit>push2|She has been saving it since round one
Encore, Encore|m x.55 *5 crit/1>again|They are standing on the benches
Never Lost Here|b rage:3 then>purge|Her name is on the wall. In paint
Rings on Every Finger|P hit.25>dmg40:slash|Not one of them is for show
Out the Back Window|P move+1 half>slip3,hp4|She knows where all of them open
Winks First|P opener%14 start>!charm.35:1|Then it is too late to wink back
# jw_pit need:unarmed
m
House Rules|P atk%18 thorns%20|His pit, his rules, your teeth
Crowned in the Dirt|P hp%15 regen%2 hardy%30|A crown somebody hammered out of bottle caps
Paid in Teeth|P killheal%15 momentum%5|He keeps a jar
Bring the House Down|m x2.2 a2 self stun.3:1 many>rage:1|The beams were old anyway
King's Welcome|m x3.6 push3 kill>leap60|You came all this way
Nobody Leaves|p a3 atk_up:3:.3 regen:3 me>&shield:1|He has locked the door. From this side
Bench, Table, Barrel|m x1 *3 blunt crowd>nova50 hit>!def_down.5:2|He was saving the barrel
Shakes It Off|h self x2.4 cleanall me>rage:2|There is sand in it. There is always sand in it
Any Two of You|m x1.8 a2 self taunt.8:2 many>&haste:1|He would rather it were three
f
The Crowd Is Hers|P critsp+4 momentum%5 foefall.5>&atk_up:2|One stamp for every hit
Too Quick to Bet On|P first+1 move+1 start>haste:2|The bookmakers stopped taking it
Lipstick and Knuckles|P atk%14 exploit%25|Red, both of them
Curtain on His Face|m x.8 *5 crit15 half>x1.2|She takes a bow between the third and the fourth
Queen of the Hill|m x1.9 a1 self bleed.6:3 @haste:2|There is a hill. It is made of people
Knockout Kiss|m x3.2 stun.5:1 full>x1.35|On the cheek, with her fist
Off the Top Rail|m x2.5 c7 stun.35:1 run>&atk_up:2|Forty rows of them rose to their feet
Give Them a Show|b haste:3 atk_up:3:.35 then>&regen:2|She can hear them counting
Dust in Her Hair|m x.7 *4 blind.35:2 blind>surecrit|There is more of it in your eyes
# ja_grappler need:none
m
Bear Hug|m x1.5 blunt root.7:2 need:unarmed hit>late20|He is glad to see you
Over the Shoulder|m x1.4 push3 stun.25:1|The view is good, for a moment
Come Here|m x1.1 r3 pull2 root.4:1|A hand the size of a shovel, by the collar
Grip Like a Gate|P fort+7 atk%8|It opens when he says so
Carries the Ox|P hp%10 big%12|It was a small ox. He was a small boy
Feet Like Anvils|P trait:zoc def+3 when:melee|He has never once fallen over
Hammer Throw|m x1.6 a1 push2 hit>!slow:1 many>next25|He spins you. The others are in the way
Spine Against the Knee|m x2 def_down.8:3:.3 hit>late15|It is only a knee. It is his
Wall of a Man|b fortress:1 taunt:2 def_up:2|Come on, then
Into the Ground|m x2.7 stun.35:1 root>x1.4|Head first, up to the collar
The Long Way Down|m x2.2 push4 slow.8:2|He lets go at the top
Throw One at the Rest|m x1.9 a2 stun.2:1 many>next40|You are a very good shape for this
Neck Like a Bollard|P tenacity%22 critted>steady,def_up:1|Ships have been tied to less
Squeezes Back|P near.35>!root:1,dmg30|He thought it was a handshake
Low, and Under You|P big%14 hit.3>wither1:move:2|There goes the floor
f
Wrist Lock|m x1.2 atk_down.9:3|It only bends one way. She checked
Trip and Turn|m x1.3 root.6:2 hit>!atk_down:1|You fell. She simply arranged where
Out From Under|b cleanse haste:1 then>!swap|Nobody has held her yet
Leverage|P big%20 acc+6|The larger they are, the easier the sum
Knows Where It Bends|P ign%12 curse.5>!def_down:2|She used to set bones. It is the same lesson
Slips Every Hold|P tenacity%40 near.25>!root:1|Like holding a fish, if it could break your arm
Arm Bar|m x1.7 atk_down1:2:.35 hit>wither5:atk:4|Say when
Scissor Fall|m x1.6 c4 root.5:2 kill>stride2|Her legs, your neck, the floor
Choke Out|m x1.1 silence1:2 sleep.35:2|Shh. Shh
Borrowed Weight|m x2.3 ign.4 push2 big>x1.4|All of it was yours
Every Joint in Order|m x.6 *4 slow.5:2 def_down.4:2|Finger, wrist, elbow, shoulder
Pinned|m x1.7 root1:2 mark1:2|She looks up and waves the others over
Small Hands, Long Reach|P thorns%12 far.4>pull2|You were quite sure you were out of it
Lets You Tire|P every3>!atk_down:2:.2|She has all afternoon
Knee, Elbow, Floor|P blow3>dmg50,!stun.3:1|Usually in that order
# jw_titan need:none
m
Carries the Sky|P hp%20 taken%6|It is heavier than it looks
Bigger Than the Door|P big%25 atk%10|He goes through the wall instead
Hands That Hold Mountains|P fort+12 counter%20|He lets them go again, afterwards
Throw the Horizon|m x2.3 a2 push3 many>fortress:1|He picks up the part of the field you were standing on
World on Its Back|m x3.5 stun.45:1 big>x1.4|You are the world. This is your back
Shoulders of the First Men|p a3 def_up:4:.4 fortress:1|Get behind him. All of you
Shake the Ladder|m x1.8 a2 self slow.6:2 many>!ground:brambles:2|Somebody was at the top of it
Room for All of You|m x1.6 a2 self pull2 many>&shield:1|His arms go round more than you would think
Hill for a Pillow|h self x2.6 cleanall alone>fortress:1,regen:3|He got up again when he was ready
f
Small Stone, Tall Wave|P big%30 shove>!slow:2|There has never been anyone too big
The Hold Nobody Breaks|P ail%25 atk%10|They stopped tapping. She let go when she felt like it
Balance of the World|P tenacity%50 counter%25|Push her. Go on
Fold the Giant|m x2.4 root1:2 atk_down1:3:.35 big>x1.3|Once lengthways and once across
Fall of the Colossus|m x3 ign.6 stun.4:1 steel>x1.5|It takes him a long time to come down
Gentle Avalanche|m x1.7 a2 self pull2 slow.7:2|They all come to her in the end
Down You Come|m x2.7 vs:dragon:1.4 root.6:2 big>x1.25|The taller they are, she says, and lets you finish it
River Takes the Bank|m x1.7 l6 push2 hit>!wet:2 many>stride2|It has been leaning on it for years
Hands Off|b fortress:1 guard:3:.7 then>nova60|She did ask
`;
