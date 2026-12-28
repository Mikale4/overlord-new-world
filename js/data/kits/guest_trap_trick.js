// Trap Trick's own classes (data/guests.js), and her cat's. The first of a slot's three is, where there is one, a trick
// she always had (data/trick.js). drawN: cards into her hand. A line that begins with 'pet' is the cat's own.
export default `
# gb_magician school:trick
Pick a Card|s x.45 +6 r6 draw1 mp4|Any card. No, not that one
Nothing up This Sleeve|P tatk%8 crit+3 miss>next25|You did not ask about the other one
Is This Yours?|s x.4 +5 r5 mpsteal.4 slow.3:1 mp5|It was in your boot
show_hand
Quick Change|b eva_up:2:18 draw1 quick mp4 then>next20|Green dress. Other green dress
Coin Behind Your Ear|d r5 blind.6:2 mark.4:2 mp5 then>coin1|Hold still. You have got rather a lot in here
watch_closely
Audience of One|P study%5 acc+4|She is only looking at you. That is how you missed it
Cut the Deck|s x.4 +8 *2 r6 slash crit>free|And cut it again, please
Knuckle Roll|P fresh%12 acc+3 cast4>next20|It walks across her fingers and back while she talks to you
Handkerchiefs, Forty of Them|d r5 root.6:1 slow.8:2 mp6 many>!blind:1|They are all tied together. So are you
Patter|P mp%10 mpregen%2 start>!mark:1|She never stops talking. Something always happens while she is talking
Sawn in Half|s x.85 +20 r5 slash bleed.5:2 half>x1.25|She will put you back. She has put most people back
Swallowed a Sword|P def+3 mdef+4 hp%5 hurt.25>dmg25:slash crit>!bleed:1|It was a short one. She keeps it for later
Wand Taps Twice|s x.5 +16 r6 a1 stun.15:1 then>!slow:1|Once for luck, and once for you
A Dove|h x.7 +14 r5 cleanse mp7 night>~sp8|It is nobody's dove. It just turns up
Card Through the Window|s x.8 +18 r8 ign.25 pierce|It was a shut window. It still is
House Odds|P crit+5 critdmg+15 every5>next40|The house is her. It is a small house, and it always wins
Whole Suit of Spades|s x.24 +6 *6 r6 slash bleed.3:2 crit>!mark:2|Ace, two, three. You stop counting at about the four
Now You See It|b hidden:1 draw1 mp8|Where is she? Ta-da
Clean Hands|P tatk%10 thrift%10|Look. Front. Back. Front
Vanishing Cabinet|a r4 hidden:1 shield:2 mp10|Step in, dear. Mind the false back
Rabbit, Reluctantly|s x1.1 +34 r6 a1 blunt stun.25:1 kill>next30|It had been asleep. It is a very large rabbit
Last Card in the Deck|s x1.3 +36 r7 crit15 low.35:1.3|She had been sitting on it
# ga_fate_dealer school:trick
stack_the_deck
Marked, Every One|P tatk%8 crit+4 start>!mark:2|There is a very small cat in the corner of the king
High Card|s x.9 +20 r6 luck.7:1.7 full>x1.25|Higher. Higher. There
loaded_deck
Two Pair|s x.62 +12 *2 r6 crit10 slash|A pair for you. And a pair for you
Dealer's Luck|P fresh%14 crit+5 miss>free|She blew on them. That is all that she did
deal_fate
Raise You|b empower:3:.35 draw1 quick cd4|She pushed all of it into the middle
River Card|s x1.5 +36 r7 delay.35 hit>next20|The last one goes face up, and it is not for you
Royal Flush|s x.42 +16 *5 r7 slash hit>grow1:pow:4|She was going to be nice about it
Knows What You Hold|P exploit%14 ign%15 foecast>next20|It is reflected in your helmet
All In|s x2 +50 r7 luck.6:1.8 mp18 kill>free|It is only a game, she says, and picks up your house
Marks Your Card for You|P foecast.3>!mark:2,mp4|You will not find it. It is the one with the marmalade on it
Folds, Smiling|P miss>next35,ward_slash:1|You did not see what she had. She will tell you, if you ask her next year
Buttons Will Do|P kill>coin4,mp5|She ran out of money on Wednesday and has been playing for your coat
# gw_queen_spades school:trick
spade_court
The Highest Card|P tatk%20 critdmg+40|There is one that is higher. She has eaten it
Her Majesty's Temper|P finisher%25 crit+8 matk%5|Somebody has painted the roses the wrong colour
off_with_their_heads
Royal Decree, Second Page|p a4 atk_up:3:.35 bless:3 draw2|The first page was only the date
One Spade|s x2.6 +110 r8 exec.18 ign.3 slash|It was in the middle of the table. Then it was in the middle of you
Off With Everybody|s x2.8 +110 r8 slash half>x1.45 kill>&atk_up:3|She said it in a voice that she keeps for the purpose
Garden Party, Everyone Invited|d everyone r9 taunt.6:1 slow.7:2 atk_down.5:2 then>&next30|There is croquet. Nobody has ever been known to win
Paints the Roses|b empower:4:.4 acc_up:4 then>next50,&ward_slash:3|They were white. It is not altogether paint
# ga_hex_dealer school:trick
hex_card
Bad Penny|d r6 mark:3 slow.6:2 mp6|It is in your pocket. You threw it in the river, and it is in your pocket
Thirteen at the Table|P ail%14 tatk%5|She counted. Then she took a chair away
black_card
Broken Mirror|s x.55 +10 *2 r6 slash mdef_down.6:3 bleed.4:2|Seven years. She can do you a discount for cash
Salt, Spilt|P exploit%14 dot%15 curse.3>spread|You forgot to throw some over your shoulder. She did not remind you
bad_beat
Wrong Side of the Bed|d r7 a1 atk_down.8:3:.25 slow.5:2 then>!mdef_down:1|It was the left. It is always the left, today
Under the Ladder|s x1.1 +28 r6 a1 blunt stun.25:1 mark.4:2|There was a ladder. There was a pot of paint on it
dead_mans_hand
Two of Clubs in the Dark|s x1.7 +42 r7 negative perill.18 night>x1.3|It is not a good card. It is much worse at night
Whole Week of Mondays|d r7 a2 slow:3 atk_down.7:3 silence.35:1|You have got another one tomorrow
Ladder Left Out on Purpose|P step>!def_down:1|You looked at it. You thought about it. You went under it
Black Thread, Red Knot|P curse.35>late20 ail%5|It goes round your button twice, and she is holding the other end
Hums Until You Hum|P every3>!silence.35:1|You will have it in your head all week
# gw_black_card school:trick
Every One the Wrong One|P ail%26 ailturns+1 tatk%10|She offers you the pack. She says to take your time
Friday, All Day|P exploit%28 dot%30 crit>stretch1|There is a black cat, too. That is a coincidence. It lives here
No Refunds on Curses|P tatk%16 drain%6 mpregen%3|You can read it at the bottom, with a lens
The Black Card|s x2.3 +110 r8 negative perill.3 ign.25|There is no name on it. There is yours, now
Bad Luck for Everybody|d everyone mark:3 atk_down.8:3:.3 slow.6:2 uses2|She opened an umbrella indoors
Pack of Fifty-Two Curses|s x.24 +20 *11 r8 negative bleed.3:3 fester.4:3|She had been saving them for somebody
Deals You Out|s x2.7 +115 r9 negative ill>x1.35 kill>spread|There is one chair less than there was. It is a different game now
Somebody Walked Over Your Grave|d r9 fear.6:2 atk_down1:3 mdef_down1:3 then>late25|It was her. She was looking for a short cut
Turns the Whole Deck Face Up|d a4 r9 mark1:4 slow.6:2 then>stretch1,&acc_up:3|All of them are black. There were red ones this morning
# ga_grand_prestidigitator school:trick
sleight_of_hand
trap_card
Card Under Your Cup|s x.95 +16 r6 later1 a1 slash|It is under one of the three. So are you
fifty_two_pickup
Trapdoor|d r6 stun.45:1 root.7:2 mp9|It is marked with an X. You will want to stand on the X
Long Sleeves|P tatk%7 thrift%14 echo%8|They go back a good deal further than the arms do
encore
ability_boost
Undo That|h x.9 +24 r6 cleanall mp10 then>~cool1|She counted backwards, and it had not happened
long_throw
shuffle_up
Ten Cards on the Floor|s x1.3 +36 r7 later2 a2 slash bleed.5:2|Mind where you step. No, further left
Saws, Then Asks|P opener%14 first+1 matk%4|The volunteer is usually supposed to come up first
Pulls Out the Tablecloth|P moved3>next30,!slow:1 acc+4|The plates stayed. You did not
Never Uses the Same Hat|P fresh%12 cast5>copy|This one had a goose in it. She is as surprised as you are
# gw_paradox_magician school:trick
Already Did It Tomorrow|P fresh%26 tatk%10 first+1|You clapped. You will find out why
Fell Up the Stairs|P taken%8 eva+10 tenacity%25 dodge>!slow:1|She has got the bruise already, so that is all right
Trick Within the Trick|P echo%26 tatk%12|There was a smaller magician in the hat
That Did Not Happen|p a4 cleanall regen:3:.08 shield:3 mp24|Everybody take one step back, please. In time, I mean
The End, Then the Middle|s x2.5 +110 r8 delay.6 ign.25|You were on the floor. Then you fell. Then she let go of the card
Six Traps You Already Sprang|s x1.5 +90 r8 later1 a3 stun.4:1 bleed.6:3 slash|You remember it now
Takes Back the Last One|b regen:3 cleanall then>hp20,ready|It did not happen. You can tell, because of how cross you are about it
Meets Herself on the Stairs|u sum:mirror_self:1:7 then>next60 then>&mindward:2|They have the same hat on. One of them is going to have to go home and change
Applause Before the Trick|s x3 +130 r9 full>x1.4 then>free,late20|You clapped. You have just now found out what for
# gb_arcane_harlequin school:trick res:sp
harlequin_flip
Cartwheel Past|s x.5 +8 r2 slash @eva_up:1:15 sp3|Hello. Goodbye
Bells on Both Feet|P eva+5 acc+3 dodge>mp3|You can hear exactly where she was
Tumble and Throw|s x.32 +6 *2 r5 slash sp4 hit>stride1|One going up, and one coming down
Knees Up|s x.55 +8 r1 blunt stun.18:1 sp3|She did say to mind your chin
Warm-Up Stretches|P move+1 moved3>next20 acc+4|She can put her foot behind her head. She does it when you are talking
card_sharp
Pocket Picked in Passing|s x.45 +10 r2 steal mpsteal.3 sp4|You had a watch. She has two watches
Leapfrog|b blink4 @atk_up:2 sp4 quick|Bend over a bit. Thank you
Grease Paint|P pres%8 mdef+4 dex+1|The smile is painted on. There is another one under it
Diamonds Down the Leg|s x.7 +18 r5 slash bleed.5:2 bleed>x1.2 hit>stride1|They are sewn on. They come off
Hoop, Ring, Hoop|s x.4 +10 r5 bounce3 slash|It came back. It always comes back
evasion
Catch!|s x.6 +20 r6 a1 fire burn.4:2 burn>x1.25 kill>next25|It was a lit one. You are a very good sport
On the One Foot|P run%5 eva+4 moved4>dmg25:slash|She has got the other one somewhere
Splits|b eva_up:2:25 guard:2 sp5 quick then>stride2 then>&next15|That went over her
Standing on Your Shoulders|s x.85 +26 r1 blunt def_down.6:2 slow.5:2|She can see your house
Two-Tone|P eva+4 kill>stride2 tatk%5|Half of her is over here
Somersault off the Wall|s x1 +30 r4 blunt stun.25:1 @eva_up:1:20|There was no wall. She brought one
Clapping Is Compulsory|p a3 haste:2 draw1 sp8|It is on the ticket
Never Lands Where You Think|P eva+7 counter%10 dex+1|There were three crosses on the floor. She missed them all
Big Finish|s x1.15 +34 self a2 slash bleed.4:2 crowd>x1.25|Arms out. Knee bent. Wait for it
Down the Whole Line|s x.55 +22 r5 bounce5 slash many>next25|Tag, tag, tag, tag, tag
Confetti|d self a3 blind.7:2 mark.4:2 sp8 then>&hidden:1|You will be finding it in your hair until spring
# ga_arcane_jester school:trick res:sp
jugglers_volley
Come On, Then|d r6 taunt:2 atk_down.6:2 sp4 then>shield:1|She pulled a face. It is a very good one
Slippery as a Bar of Soap|P eva+7 def+2 spelled>slip3|Three of you had hold of her
pratfall
Banana Skin|d r5 a1 stun.4:1 slow.6:2 sp7 then>!mark:2 then>!def_down:1|Nobody ever sees it, and it is yellow
Fool's Luck|P eva+5 counter%14 counter>next25 gild%1|You swung, and your trousers came down
fools_licence
Slapstick|s x.55 +18 *2 r1 blunt stun.18:1 crit>!slow:2|It is two bits of wood. It sounds much worse than it is. No, it is that bad as well
Bow While They Swing|b eva_up:2:30 guard:2 sp6 quick then>rage:2|It went right over
court_of_fools
Pie|s x1.3 +36 r6 blind.8:2 blunt|Custard. Never say she does not feed you
All of You at Once|d self a3 taunt.9:2 @eva_up:2:30 sp9|She stuck her tongue out, turned round once, and bent over
Bladder on a Stick|P counter%8 counter>!slow:1|It makes a very rude noise, and it is only the start of your troubles
Bells Give Her Away|P dodge>&next15|You heard her on the left. She had thrown the hat
Falls Over on Purpose|P critted>slip4,rage:2|Somebody in the third row shouted that it was fixed
# gw_court_fools school:trick res:sp
King Cabbage the First|P eva+15 counter%25 dodge/3>dmg40:blunt|Long live the cabbage
Nobody Hits the Fool|P taken%12 eva+10 tenacity%30 dodge>&next15|It is the law. She wrote it on a napkin
The Joke Is on You|P thorns%25 counter%20 tatk%10|It is pinned to your back
Everybody Dance With the Fool|d everyone taunt.8:2 atk_down.6:2 @eva_up:3:35 uses2 then>!mark:3|There is a band, now. Where did they get a band?
Pratfall of the Century|s x2.1 +100 self a3 stun.45:1 blunt hit>!slow:2|She took the curtains with her, and the piano, and all of you
Punchline|s x2.7 +110 r3 crit25 stun.3:1 blunt|Wait for it. Wait
Sits on the Throne|b guard:3 atk_up:4:.4 then>!taunt:2,shield:4|Crown on crooked, feet not touching the floor. It suits her, everybody thinks so and nobody says it
Royal Pie|s x2.3 +105 r8 a2 blunt hit>!blind:2,!wet:2 crowd>x1.2|It took eleven cooks. It took her one arm
Speech From the Fool|p a5 rage:3 haste:2 then>&cleanse,!silence:1|It is very short. It has the word bottom in it. They would follow her anywhere
# ga_carnival_arcanist school:trick
Roll Up, Roll Up|s x.7 +12 cone4 slash slow.3:2|Two for the price of one. The price is you
Popcorn|h x.55 +14 r5 @atk_up:2 mp6|Is it salty or sweet? It is yes
Bright Lights|P area%10 tatk%5|She had them turned up. She likes to see your faces
Fire-Eater|s x.95 +20 cone4 fire burn.6:2 burn>x1.25 hit>!blind:1|She gives it back afterwards
Coconut Shy|s x.4 +12 *3 r6 blunt stun.12:1 hit>coin1|Everybody wins a prize. The prize is a coconut, very fast
Front-Row Seats|P big%12 moved3>mp3 acc+5|You asked for them. You did ask
Merry-Go-Round|s x.95 +28 self a3 slash push1|The horses have got such a lot of teeth
Fireworks|s x.85 +26 r8 a2 fire blind.4:1 many>!fear:1|Ooh. Aah. Ow
Candy Floss Cloud|d r7 a2 slow.9:2 root.35:1 mp9 then>&hp6|You will never get it out of that armour
Cards for the Whole Tent|s x.72 +24 everyone slash uses2 mp20|One each. Hands up if you have not had one
Knife Wheel|s x.36 +16 *5 r6 slash bleed.35:2 bleed>x1.2 kill>next20|Round and round. You are the one strapped to it
Free Balloons|p a4 regen:2 mp12 then>&stride1 acc_up:3|One of them is a dog. It is quite a good dog
Smells of Sugar and Lamp Oil|P matelow>~sp10,~mp6|You are seven years old again, for about as long as it takes to get up
Drum Under the Bandstand|P every3>&acc_up:1,next15|There is nobody playing it. Do not go and look
Hall of Mirrors, Folded Small|P spelled.35>copy mdef+5|She keeps it in her sleeve, and now and then a bit of it shows
# gw_grand_trickster school:trick
Sleeve After Sleeve|P area%20 tatk%12 mpregen%2|She has been taking it off for ten minutes
Nobody Leaves Early|P echo%22 area%16|The doors are painted on
All the Lights at Once|P tatk%16 crit+8 critdmg+20 crit>!blind:1|You could see it from the next valley. They came
grand_finale
Ladies and Gentlemen, All of You|s x.42 +34 *3 everyone slash bleed.4:2 uses2|She took her hat off. The cards had been waiting in the hat
The Tent Comes Down|s x1.7 +100 r8 a3 blunt stun.4:1 root.5:1|She has got the last peg in her hand
Fires the Cannon, With Her In It|s x3 +130 r8 a1 fire hit>!stun.5:1 then>stride5|She sat up in the hay and waved. The rest of the tent did not wave
Lights Down, One Lamp Up|g r9 a3 ground:smoke:3 then>!blind:2,&empower:3|There is somebody standing in it. It is you. Everybody is looking
Encore, If You Insist|b empower:4:.4 haste:3 then>free,ready|You did not insist. She has very good hearing for that sort of thing
# ga_trapeze_artist school:trick res:sp
Over Your Head|s x.7 +16 r4 slash @eva_up:1:20 sp4 full>x1.25|You ducked. She did not need you to, but thank you
Swing Low|b blink5 @atk_up:2 quick sp4 then>surecrit|There was a rope. There was not a ceiling
From This One to That One|P swing%7|She does not like to stay
Catch Me|s x.45 +12 r5 bounce3 slash sp7 many>stride3|You did not catch her. Nobody ever has
Chalk on Her Hands|P acc+7 blow3>stride1 tatk%5|She claps, and you cannot see her, and then you can
Upside Down Is Fine|P eva+7 run%4 dodge>acc_up:1|Her hat stays on. Nobody knows how
Triple Turn|s x.44 +14 *3 r3 slash crit>sp5|One. Two. She did the third one with her eyes shut
Heel to the Hat|s x1.2 +32 r3 blunt stun.35:1 hit>stride2|It was a nice hat, too
Net? What Net?|P opener%14 swing%4|It is over there, folded up
Down the Row of Lamps|s x.62 +24 r5 bounce5 slash many>next30 hit>!mark:1|She put each of them out with a toe
Spotlight Follows Her|b haste:3 eva_up:3:20 crit15 then>&acc_up:2|It cannot keep up
Let Go at the Top|s x1.75 +44 r5 slash crit15|For a moment nothing happened at all
Chalk Dust and Nerves|P step>stride1,next15|Hers do not shake. She has looked, in case
Hangs by One Knee|P half>acc_up:2 swing%5|She can hold that all evening. She has had supper up there
Counts the Swing|P every3>surecrit,stride2|One, two, and you will want to look up now
# gw_big_top school:trick res:sp
Not Touched the Floor|P swing%10 eva+8 moved4>nova30:slash|There is sawdust on it. She has seen it from above
Drum Roll|P crit+12 critdmg+35 first+1 crit>stride2|It starts, and everybody stops chewing
Born on the High Wire|P move+2 eva+12 tenacity%25 far.3>slip3|Her mother only looked away for a second. This is not true, but she tells it well
Once Around the Tent|s x.95 +70 r6 bounce7 slash many>haste:1|Every single one of them. She waved, too
The Quadruple|s x.68 +30 *4 r5 slash crit15 kill>again|They said it could not be done. She was holding their wallets at the time
No Net|s x2.8 +120 r6 slash crit20 @eva_up:2:30 full>x1.3|Nobody in the front row was breathing
Lets Go Over You|s x3.1 +135 r7 slash then>slip3 kill>haste:3|You put your arms out. It was kind of you. It was not what she had in mind
Whole Tent Holds Its Breath|d everyone r9 slow1:2 then>next60,late15|You can hear the rope creak
Rides the Chandelier Down|s x2.4 +110 self a3 slash bleed.6:3 many>surecrit|It was somebody's pride and joy. So, in a way, is she
# gb_phantom_illusionist school:trick
phantom_double
Not Over Here|s x.5 +8 r5 @eva_up:1:12|You hit a coat stand
There Are Two of You|d r5 blind.6:2 slow.3:1 mp5 then>next15 then>copy|There is one of you. You would swear to it, though
smoke_and_mirrors
Made of Lamplight|P tatk%8 eva+3|Put your hand through. Go on. It tickles
Pinch Yourself|s x.6 +12 r6 mdef_down.5:2 night>x1.2|Still here? So is she
Loose Thread of the Dream|P ail%8 mdef+4 curse>mp2 night%4|You can pull it. She would rather you did not
The Floor Is Very Far Down|d r6 fear.6:1 root.4:1 mp7|It is not. It is just there. You try telling your knees
Wrong Reflection|s x.75 +18 r6 perill.12|It was slower than you. It looked cross
Butterflies|s x.26 +6 *4 r6 a1 blind.25:1 kill>hidden:1|They are not real. They have real edges
Stage Fright|d r6 a1 atk_down.7:2 fear.25:1 mp7 many>next15|There are a great many people looking at you
Second Shadow|P eva+5 mdef+4 dodge>copy|One of them is a little late
You Dropped Your Face|d r6 charm.4:1 blind.6:2 mp8 then>!mdef_down:1|She has got it here. She is trying it on
Painted Door|b blink5 @eva_up:2:15 mp7 then>hidden:1|She drew the handle last
Convincing|P ail%10 tatk%7 curse.3>next30|You would lend her money
Everybody Is Her|s x.95 +30 self a3 blind.4:2 many>hidden:1|That one is her. No, sorry. That one
Fog, and Somebody Humming|g r6 a2 ground:smoke:3 mp8 then>!fear.4:1|You know the tune. You cannot think where from
Did You Feel That?|P exploit%14 eva+3 opener%5 crit>!blind:1|There was nobody there when you looked
A Garden, for a Moment|h x.7 +26 r6 @regen:2 cleanse|There were roses, and then there was the road again
It Was a Rope|s x1.1 +32 r7 poison.6:3 slow.5:2 hit>!fear:1|It was a snake. It was a rope
Eyes in the Teacup|d r7 blind:2 mdef_down.7:3 mp10 then>!slow:2|They are yours. She will give them back
None of Them Is Her|b decoy:3:3 mp14|She is behind you, eating your sandwich
Long Dream|d r6 a1 sleep.45:2 mp12 then>!mdef_down:2 then>&hp5|You had a farm. There were ducks
Real Enough|s x1.25 +38 r7 ign.35 blind>x1.3|You did not believe in it. It believed in you
# ga_masquerade school:trick
masquerade
Your Own Face on a Stick|d r6 fear.6:2 atk_down.5:2 mp7 then>!mark:2|It winked. You did not
Feathers and Sequins|P mdef+6 inspire%5|They get everywhere
Wears Yours Better|s x1.05 +24 r6 mdef_down.6:3 hit>copy|She has your walk, too
Everyone Behind a Mask|P cover%9 foefall>&hidden:1 mdef+5|Which of you is the baker?
Spare Mask|a r6 masked:3:2 mp8|There is a string at the back. Not too tight
mistress_of_illusions
Unmasked|s x1.4 +34 r7 dispel def_down.6:3|Oh. It was only you. What a pity
Ballroom Manners|P tenacity%22 mdef+5 tatk%6|One does not get stunned in company
masked_ball
Midnight, and Masks Off|s x1.1 +36 self a3 fear.5:2 mdef_down.5:3 night>x1.25|Some of them did not come off
A Mask for Every Friend|p a4 masked:3:2 mp18 then>&mindward:2 mdef_up:3|She had them made up last week. She guessed the noses
Dances You Into the Wall|P step>!mdef_down:2|One, two, three. One, two, bump
Fan in Front of Her Face|P foecast.3>next25 mdef+3|You can see her eyes over it. They are laughing at your spell
Somebody Else at Midnight|P every5>copy,hidden:1|The clock struck, and there she was in green
# gw_mistress_illusions school:trick
You Would Never Know|P ail%22 tatk%12 cursed>pass mdef+8|You would, but you will not
Parade in Your Honour|P inspire%12 cover%14 callfall>&next20|There is a float shaped like you. It is flattering
Nothing Here Is Real but Her|P taken%9 tatk%14 mdef+10|And she has been known to fib
World With the Lights Off|d everyone blind:3 fear.45:2 mdef_down.6:3 uses2|She did it with one finger, like a candle
Grand Ball|p everyone masked:4:3 haste:2 uses2|Everybody came. Some of them had been dead for years, but they dance beautifully
Your Whole Life, Politely|s x2.5 +110 r8 charm.4:1 ign.3|She gave it back at the end. There was a bit missing
Moon on a String|s x2.6 +115 r9 a1 night>x1.35 hit>!sleep.4:1|She let it down on you a bit at a time. It was only paper. It was heavier than that
You Are at Home in Bed|d r9 sleep.7:2 mdef_down1:3 then>!mark:3|There is the clock. There is the cat. There is somebody at the foot of the stairs
Garden Behind the Garden|p a5 hidden:1 regen:4 then>&mindward:4,&mp10|You go in by the wall. You have to not look for the door
# ga_mad_hatter school:trick
hat_trick
Hatpin|s x.95 +18 r5 pierce def_down.5:2|It is nine inches long. It is for hats
Six o'Clock|P fresh%14 mpregen%1 every6>free,mp10|It was six o'clock when you came in, as well
tea_party
Hats Off|s x.75 +20 r6 bounce3 slash hatted.5:2|Some of them have got rather a sharp brim
One Lump or Two|s x.55 +18 *2 r6 blunt stun.2:1 hit>!mdef_down:1|You said two
hat_stand
Butter in the Works|d r6 delay.6 slow.8:2 mp9|It was the best butter
Riddle With No Answer|d r7 a1 silence.6:2 blind.4:1 mp10 then>late20|Why is a raven like you? She is asking
mad_as_a_hatter
Change Places!|b blink6 @regen:2 cleanse mp9 then>copy @shield:2|One along, everybody. One along
Top Hat Full of Weather|s x1.2 +36 r7 a1 lightning hatted.35:2|She only looked in it to see whether it was still raining
Bread and Butterflies|P bless>&hp3|They live on weak tea and cream. You have to be quick with the jam
Watch Two Days Wrong|P foecast.35>late15 mpregen%1|It is a very good watch. It was the best butter
Ribbon Marked in This Style|P crit>coin2,next20 acc+4|She has put a price on you. It is not a large one
# gw_wonderland_witch school:trick
Six Impossible Things|P tatk%18 fresh%15|She has done four, and it is not even breakfast
Ten Shillings and Sixpence|P thrift%26 tatk%10 crit>coin2 mp%8|It says so on the hat
There Is Always More Tea|P heal%20 cover%12 mpregen%3 mend>&sp4|You cannot have less, she says. You have not had any
Hats for Everybody|d everyone hatted.85:3 uses2|It is a very mixed crowd, and they do all look better
Drink Me|p a4 empower:3:.4 haste:2 regen:3:.08 mp24 then>&cleanse|It says so on the label. It tastes of toast, and cherry tart, and pineapple
Eat Me|s x2.4 +110 r7 a1 blunt stun.45:1 big>x1.3|It got rather big, rather quickly, and it had you in its hand
Down, Down, Down|d a2 r8 root1:1 slow1:2 then>!mdef_down:3|There were cupboards all the way. You had time to read the labels
Queen's Own Tarts|p a5 rage:3 atk_up:4 then>&hp15,coin3|All upon a summer's day. She did not steal them. She was holding them for somebody
Unbirthday, Again|b mindward:4 regen:4 then>ready,free,mp20|There are three hundred and sixty-four of them. She has only ever missed the other one
# ga_phantom_puppeteer school:trick
marionette_strings
Strings on Your Wrists|d r7 atk_down.8:3:.25 root.4:1 mp7 then>!def_down:1|Up. Down. Wave to the people
Light Fingers, Long Strings|P ail%12 range+1|She can do your collar from here
dance_puppet
Bow to the Audience|s x1 +24 r6 stun.35:1 fear>x1.2 hit>!slow:1|All the way down. Good
Hit Your Friend|d r6 charm.55:2 mp11 then>copy|You are so sorry. You cannot think why you did that
Two Puppets at Once|s x.7 +22 r6 *2 slow.5:2 slow>x1.25|She made them kiss. They were not pleased
Cut One, Watch It Drop|s x1.4 +36 r7 low.4:1.4 def_down.5:2|It was the one that was holding you up
Counting Yours|P exploit%16 tatk%6|She has only got the two. You have been counting yours
tangled_strings
Cat's Cradle|d r7 a2 root.6:2 slow.8:2 mp12 then>!blind:1|You are the bit in the middle
Wooden Friend|u sum:clay_golem:2:6:wooden_puppet then>&acc_up:2 then>next20|It has got one hinge, and it is all smile
Hand Behind the Curtain|P mate.3>dmg25|You were looking at the one with the painted smile
Knots You to Yourself|P hit.25>!root:1 ail%4|It took you a moment to see whose arm it was
Voice Without Moving Her Lips|P foecast.3>copy cha+1|It came from your own hat. It was quite rude
# gw_wicked_wonder school:trick
full_sleeve
Volunteers From the Audience|P ail%25 ailturns+1 tatk%10 foefall>&next20|You put your hand up. You did not mean to put your hand up
Strings on the Strings|P summon%30 tatk%14 mpregen%2|There is somebody above her, too, she says. She has never looked
jokers_wild
Curtain Up on All of You|d everyone charm.35:1 slow.7:2 atk_down.6:2 uses2 then>stretch1|It is a tragedy. You have got a very small part
Let Go of Every String|s x2.6 +115 r8 stun.4:1 perill.25|It all came down at once, with you in it
Cuts All Your Strings|s x3 +130 r8 slash root>x1.35 hit>!stun.4:1,!def_down:3|You had not known that there were any. You went down like washing
Little Wooden You|u sum:mirror_self:2:6 then>!fear:1,!mark:3|She had it ready. She had got the hair right, and what you do with your hands
Everybody Bow|d a4 r9 slow1:2 atk_down1:3 then>&next40,&soon15|They went down together, very neatly. One of them had been in the middle of saying something
# cb_cats_paw school:trick res:sp
by_scent
Small and Black and Sharp|pet P atk%10 crit+5|It has eleven more of these in its paws
Saucer of Milk|P regen%1 hp%5 night%5|It is meant for the cat. She had some
go_on_then
Sits on Your Chest|pet m x1.2 slow.6:2 root.4:1|It will move when it is ready
Good for the Nerves|P mdef+4 tenacity%14 cursed.3>cleanse mended>&mp2|It purrs, and you cannot stay cross
ring_the_bell
Fur up Like a Brush|pet p a2 @atk_up:2 then>!fear.5:1|It got bigger. It is mostly air
Cat on Her Shoulder|P eva+5 acc+4 near.3>!blind:1|It tells her things
nine_lives
Knows Every Roof|pet P move+1 eva+8|It has been up there since Thursday, and it can get down, thank you
Moonlit Errands|P thrift%14 dex+1|It goes out at eleven. It comes back with something
by_that_door
Bites the Hand|pet m x1.4 atk_down.7:2 bleed.5:3|That feeds it, sometimes. It is not fussy
Shared Supper|P healed%14 hp%6 matelow>~hp10|Half each. It counted
three_herrings
Four White Feet|pet P crit+8 critdmg+25|You only see the feet. Then you do not see the feet
Cat Nap|h x.8 +22 r4 cleanse @regen:2 night>~next20|Twelve minutes in a warm lap. It does wonders
black_cat_crossing
Under the Bed With It|pet m x1.7 stun.3:1 crit10|It is never the noise you mind. It is when it stops
Bad Luck, Good Company|P exploit%12 crit+4 hurt.25>!blind:1|Only one of those is for you
whats_your_name
Brings You Something|pet m x1.9 low.4:1.4|It is on your pillow. Say thank you
Us Two|P tatk%10 inspire%6|She looked at it. It looked at her
# ca_alley_hunter school:trick res:sp
Fish Every Day|pet P hp%14 atk%10|It has gone up two collars
Long Low Stretch|pet m x1.5 r1 bleed.5:3|It has got rather longer than it was
Hunter's Company|P atk%6 tatk%8 crit+4|She walks behind it now
Dragged Under the Fence|pet m x1.7 root.6:1 def_down.5:2|There is one shoe
Eyes in the Alley|pet P opener%20 acc+8|Two of them. Green. Rather high up
Big Yawn|pet d self a2 fear.6:2 atk_down.5:2|You could see all of them. There were such a lot of them
Both Paws Now|pet m x1.05 *2 crit10 bleed.4:3|It used to only need the one
Fetch|s x.6 +20 r7 mark:3 sp6 then>!slow:1|She pointed. She does not throw anything. It is not a dog
Eats the Whole Fish|pet P killheal%20 drain%8|And the bones, and the plate
Off Its Chain|pet m x2.5 c5 stun.4:1|It never had a chain. That was a joke. It has gone now
The Tail Goes Still|pet P finisher%25 crit+8|If the tail has stopped, it is too late to do anything about it
Hunt Together|P pack%8 tatk%8|You are looking at the wrong one of them
Bin Lids at Dawn|P night%5 kill>&sp6|There was a fight, and then there was a very satisfied sort of silence
One Ear Has a Bite Out of It|pet P tenacity%15 thorns%8 hp%5|You should see the dog
Sits on the Warm Bricks|P still>&hp3 resist:cold:25|There is room for two, if you do not mind which of you gets the middle
# cw_shadow_panther school:trick res:sp
The Size of a Horse|pet P hp%28 atk%18 def+6|It still sits on her lap. It has to do it one end at a time
All of the Dark in One Cat|pet P crit+15 critdmg+50 night%10 atk%10|There was a lot of it about, and it was going spare
Leads It by the Ear|P inspire%10 tatk%14 night%8|It lets her. Nobody else has got as far as asking
Run, It Said|pet m x3.4 c6 crit20 low.45:1.35|It gave you a start. It is a sporting cat
Night With Teeth|pet m x2 a2 bleed.7:3 fear.5:2|The lamps went out from the far end of the street, one at a time
Both of Them at Once|s x2.1 +100 r7 slash mark:3 @haste:2|You can only look at one of them. You looked at her
Carries You by the Collar|a r7 guarded1:1 haste1:2 then>~hidden:1,~hp12|Up a wall, along a gutter, and down again on the right side of the trouble
Dark With a Purr in It|g r8 a3 ground:smoke:3 then>!fear:1,&hidden:1|It comes from all round you. It is not a big room
Bites the Lamp Out|pet m x3 crit20 night>x1.3 hit>!blind:2|There was a light on the landing. There was a landing
# ca_lucky_cat school:trick
Paw Up|P crit+5 gild%1 crit>coin1|Do not ask it to change paws
Fish First|pet P regen%3 hp%12|It thinks better afterwards
Coins in the Saucer|P thrift%16 mp%8 mended>mp4|It cannot spend them. It likes the noise
Beckons You Back|h x.75 +24 r6 cleanse mp8 then>~next20|It is very hard to walk away from that paw
Rubs Against Your Leg|pet p a2 @bless:3 @regen:2|There is hair on your trousers now. That is part of it
Lands on Its Feet|P tenacity%22 hp%6 fall/1>hp30 def+4|It has never once looked surprised
Lend You One|h revive.35 r3 mp22 uses1 then>~haste:1 then>&mp4|Only the one. It will want it back
Heads, It Wins|s x1.3 +34 r6 luck.7:1.9 kill>coin3|It put its foot on the coin before you could see
Warm Spot|P cover%8 inspire%5 still>&hp2|It is wherever you were about to sit
Purring at the Right Pitch|p a3 regen:4:.07 mindward:3 mp14 night>&hp6|You can feel it in your boots
Everything It Knocks Off Shelves|s x.34 +14 *6 r6 a1 blunt hit>coin1|It looked at you the entire time
Lucky Day|p a4 atk_up:3 acc_up:3 mp16 then>coin2 mdef_up:3|You found a coin. You found another coin
Four-Leaf Whisker|P mended>next25 thrift%5|It fell out by itself. She keeps it in a matchbox
Sneeze, and It Rains Pennies|P crit>coin2,&sp3|Bless you. No, really. Do go on
Sleeps on the Winning Side|P matefall>&shield:1,&mp5|It got up, had a stretch, and moved over. You will be all right now
# cw_nine_lives school:trick
Nine, Last Time Anybody Looked|P undying hp%12 regen%2|It has written them on the skirting board
Everybody's Cat|P heal%25 cover%15 mend>&mindward:1|There are six houses that think that it lives there
All the Luck in the Street|P crit+11 thrift%22 tatk%8 miss>next40|There is none left for the people opposite
Seven Left|h revive.7 r4 mp40 uses2 then>~haste:2 then>~shield:3|It sat on you until you came back
Nobody Dies Tonight|p everyone shield:3 regen:4:.08 bless:4 uses1|It went round all of you, one at a time, and it counted
Curiosity|s x2.4 +110 r7 perill.25 luck.9:1.5|It killed somebody. It was not the cat
Lands, Looks Round, Goes On|h r7 revive.6 then>~haste:2,~rage:3|Did anybody see that? Good
Spare One in Her Pocket|a r7 guarded1:2 regen1:5 then>~next40,~purge|There are nine in there, last time anybody looked. She will hardly miss it
Lucky, Lucky, Lucky|s x1 +45 *3 r8 luck.6:1.6 kill>coin5 crit>next30|It is on the table. It is watching the coin come down. It has never had to look at the other side
# ca_moonlight_stray school:trick res:sp
changing_places
Which Hedge?|b hidden:2 @eva_up:2:15 sp6 night>next40|There were two hedges this morning
Stocking Feet|P eva+6 opener%12 night%6 moved4>!mark:1|You heard a clock. You did not hear anything else
vanishing_grin
Moon on the Water Butt|s x1 +26 r6 back.4 crit10|You both looked at it. She had seen it before
From the Other End|pet P opener%22 crit+8|You were facing the wrong end of the alley. There are only two
all_mad_here
Behind You. No, Behind You|s x1.3 +34 r5 behind crit15 slash|She does the one side, and the cat does the other
It Was Never There|pet P eva+15 move+1 night%6|There was a saucer, though
grin_without_a_cat
Out of the Dark, Both of Them|pet m x2.1 behind crit15|One comes in low, and the other one is wearing a hat
Night Off|P lone%14 tatk%8 eva+4|They do not tell each other where they have been
Walks by Herself|P alone>next15 night%4|All places are alike to her. She does prefer the ones with a fire
Wet Paws on the Windowsill|P moved3>hidden:1 resist:cold:20|There, and there, and there. And then there are not any more
Yowls at Three|P every3>!fear:1 night%3|On the wall. Outside your window. With feeling
# cw_cheshire school:trick res:sp
Only the Smile|P eva+14 opener%25 dodge>hidden:1|It hung about for a bit after she had gone
Two Grins in a Tree|pet P crit+12 eva+12 critdmg+30 night%12 taken%4|One of them has got rather more teeth
Any Road Will Do|P move+2 tatk%14 moved4>copy acc+8|It depends a good deal on where you want to get to
Here, There, and on Your Hat|s x.62 +36 *4 r7 slash crit15 @hidden:1|You turned round four times. It was the wrong way each time
The Grin Has Claws|pet m x3 behind crit30 bleed.7:3|First the smile, and then the rest of it
We Are All Leaving Now|p a5 hidden:2 haste:2 eva_up:2:25 sp18|There was a party of six. There is a teapot, still rocking
Grin Goes First|s x2.9 +125 r9 sure night>x1.25 hit>!fear:1,!mark:3|You bowed to it. There was no harm in being polite. It bit
Explains the Way, Badly|d a3 r9 blind.6:2 slow1:2 then>slip4,hidden:1|Left at the Hatter. Or it does not much matter, as long as you go somewhere
Fades From the Tail|b hidden:2 mindward:4 then>purge,surecrit,hp12|It takes its time over it. You could have a sandwich
`;
