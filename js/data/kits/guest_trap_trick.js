// Trap Trick's own classes (data/guests.js), and her cat's. The first of a slot's three is, where there is one, a trick
// she always had (data/trick.js). drawN: cards into her hand. A line that begins with 'pet' is the cat's own.
export default `
# gb_magician school:trick
Pick a Card|s x.45 +6 r6 draw1 mp4|Any card. No, not that one
Nothing up This Sleeve|P tatk%8 crit+3|You did not ask about the other one
Is This Yours?|s x.4 +5 r5 mpsteal.4 slow.3:1 mp5|It was in your boot
show_hand
Quick Change|b eva_up:2:18 draw1 quick mp4|Green dress. Other green dress
Coin Behind Your Ear|d r5 blind.6:2 mark.4:2 mp5|Hold still. You have got rather a lot in here
watch_closely
Audience of One|P study%5 acc+4|She is only looking at you. That is how you missed it
Cut the Deck|s x.4 +8 *2 r6 slash|And cut it again, please
Knuckle Roll|P fresh%12 acc+3|It walks across her fingers and back while she talks to you
Handkerchiefs, Forty of Them|d r5 root.6:1 slow.8:2 mp6|They are all tied together. So are you
Patter|P mp%10 mpregen%2|She never stops talking. Something always happens while she is talking
Sawn in Half|s x.85 +20 r5 slash bleed.5:2|She will put you back. She has put most people back
Swallowed a Sword|P def+3 mdef+4 hp%5|It was a short one. She keeps it for later
Wand Taps Twice|s x.5 +16 r6 a1 stun.15:1|Once for luck, and once for you
A Dove|h x.7 +14 r5 cleanse mp7|It is nobody's dove. It just turns up
Card Through the Window|s x.8 +18 r8 ign.25 pierce|It was a shut window. It still is
House Odds|P crit+5 critdmg+15|The house is her. It is a small house, and it always wins
Whole Suit of Spades|s x.24 +6 *6 r6 slash bleed.3:2|Ace, two, three. You stop counting at about the four
Now You See It|b hidden:1 draw1 mp8|Where is she? Ta-da
Clean Hands|P tatk%10 thrift%10|Look. Front. Back. Front
Vanishing Cabinet|a r4 hidden:1 shield:2 mp10|Step in, dear. Mind the false back
Rabbit, Reluctantly|s x1.1 +34 r6 a1 blunt stun.25:1|It had been asleep. It is a very large rabbit
Last Card in the Deck|s x1.3 +36 r7 crit15 low.35:1.3|She had been sitting on it
# ga_fate_dealer school:trick
stack_the_deck
Marked, Every One|P tatk%8 crit+4|There is a very small cat in the corner of the king
High Card|s x.9 +20 r6 luck.7:1.7|Higher. Higher. There
loaded_deck
Two Pair|s x.62 +12 *2 r6 crit10 slash|A pair for you. And a pair for you
Dealer's Luck|P fresh%14 crit+5|She blew on them. That is all that she did
deal_fate
Raise You|b empower:3:.35 draw1 quick cd4|She pushed all of it into the middle
River Card|s x1.5 +36 r7 delay.35|The last one goes face up, and it is not for you
Royal Flush|s x.42 +16 *5 r7 slash|She was going to be nice about it
Knows What You Hold|P exploit%14 ign%15|It is reflected in your helmet
All In|s x2 +50 r7 luck.6:1.8 mp18|It is only a game, she says, and picks up your house
# gw_queen_spades school:trick
spade_court
The Highest Card|P tatk%20 critdmg+40|There is one that is higher. She has eaten it
Her Majesty's Temper|P finisher%25 crit+8 matk%5|Somebody has painted the roses the wrong colour
off_with_their_heads
Royal Decree, Second Page|p a4 atk_up:3:.35 bless:3 draw2|The first page was only the date
One Spade|s x2.6 +110 r8 exec.18 ign.3 slash|It was in the middle of the table. Then it was in the middle of you
# ga_hex_dealer school:trick
hex_card
Bad Penny|d r6 mark:3 slow.6:2 mp6|It is in your pocket. You threw it in the river, and it is in your pocket
Thirteen at the Table|P ail%14 tatk%5|She counted. Then she took a chair away
black_card
Broken Mirror|s x.55 +10 *2 r6 slash mdef_down.6:3 bleed.4:2|Seven years. She can do you a discount for cash
Salt, Spilt|P exploit%14 dot%15|You forgot to throw some over your shoulder. She did not remind you
bad_beat
Wrong Side of the Bed|d r7 a1 atk_down.8:3:.25 slow.5:2|It was the left. It is always the left, today
Under the Ladder|s x1.1 +28 r6 a1 blunt stun.25:1 mark.4:2|There was a ladder. There was a pot of paint on it
dead_mans_hand
Two of Clubs in the Dark|s x1.7 +42 r7 negative perill.18|It is not a good card. It is much worse at night
Whole Week of Mondays|d r7 a2 slow:3 atk_down.7:3 silence.35:1|You have got another one tomorrow
# gw_black_card school:trick
Every One the Wrong One|P ail%26 ailturns+1 tatk%10|She offers you the pack. She says to take your time
Friday, All Day|P exploit%28 dot%30|There is a black cat, too. That is a coincidence. It lives here
No Refunds on Curses|P tatk%16 drain%6 mpregen%3|You can read it at the bottom, with a lens
The Black Card|s x2.3 +110 r8 negative perill.3 ign.25|There is no name on it. There is yours, now
Bad Luck for Everybody|d everyone mark:3 atk_down.8:3:.3 slow.6:2 uses2|She opened an umbrella indoors
Pack of Fifty-Two Curses|s x.24 +20 *11 r8 negative bleed.3:3 fester.4:3|She had been saving them for somebody
# ga_grand_prestidigitator school:trick
sleight_of_hand
trap_card
Card Under Your Cup|s x.95 +16 r6 later1 a1 slash|It is under one of the three. So are you
fifty_two_pickup
Trapdoor|d r6 stun.45:1 root.7:2 mp9|It is marked with an X. You will want to stand on the X
Long Sleeves|P tatk%7 thrift%14 echo%8|They go back a good deal further than the arms do
encore
ability_boost
Undo That|h x.9 +24 r6 cleanall mp10|She counted backwards, and it had not happened
long_throw
shuffle_up
Ten Cards on the Floor|s x1.3 +36 r7 later2 a2 slash bleed.5:2|Mind where you step. No, further left
# gw_paradox_magician school:trick
Already Did It Tomorrow|P fresh%26 tatk%10 first+1|You clapped. You will find out why
Fell Up the Stairs|P taken%8 eva+10 tenacity%25|She has got the bruise already, so that is all right
Trick Within the Trick|P echo%26 tatk%12|There was a smaller magician in the hat
That Did Not Happen|p a4 cleanall regen:3:.08 shield:3 mp24|Everybody take one step back, please. In time, I mean
The End, Then the Middle|s x2.5 +110 r8 delay.6 ign.25|You were on the floor. Then you fell. Then she let go of the card
Six Traps You Already Sprang|s x1.5 +90 r8 later1 a3 stun.4:1 bleed.6:3 slash|You remember it now
# gb_arcane_harlequin school:trick res:sp
harlequin_flip
Cartwheel Past|s x.5 +8 r2 slash @eva_up:1:15 sp3|Hello. Goodbye
Bells on Both Feet|P eva+5 acc+3|You can hear exactly where she was
Tumble and Throw|s x.32 +6 *2 r5 slash sp4|One going up, and one coming down
Knees Up|s x.55 +8 r1 blunt stun.18:1 sp3|She did say to mind your chin
Warm-Up Stretches|P move+1 eva+3|She can put her foot behind her head. She does it when you are talking
card_sharp
Pocket Picked in Passing|s x.45 +10 r2 steal mpsteal.3 sp4|You had a watch. She has two watches
Leapfrog|b blink4 @atk_up:2 sp4 quick|Bend over a bit. Thank you
Grease Paint|P pres%8 mdef+4 dex+1|The smile is painted on. There is another one under it
Diamonds Down the Leg|s x.7 +18 r5 slash bleed.5:2|They are sewn on. They come off
Hoop, Ring, Hoop|s x.4 +10 r5 bounce3 slash|It came back. It always comes back
evasion
Catch!|s x.6 +20 r6 a1 fire burn.4:2|It was a lit one. You are a very good sport
On the One Foot|P run%5 eva+4|She has got the other one somewhere
Splits|b eva_up:2:25 guard:2 sp5 quick|That went over her
Standing on Your Shoulders|s x.85 +26 r1 blunt def_down.6:2 slow.5:2|She can see your house
Two-Tone|P crit+6 eva+4|Half of her is over here
Somersault off the Wall|s x1 +30 r4 blunt stun.25:1 @eva_up:1:20|There was no wall. She brought one
Clapping Is Compulsory|p a3 haste:2 draw1 sp8|It is on the ticket
Never Lands Where You Think|P eva+7 counter%10 dex+1|There were three crosses on the floor. She missed them all
Big Finish|s x1.15 +34 self a2 slash bleed.4:2|Arms out. Knee bent. Wait for it
Down the Whole Line|s x.55 +22 r5 bounce5 slash|Tag, tag, tag, tag, tag
Confetti|d self a3 blind.7:2 mark.4:2 sp8|You will be finding it in your hair until spring
# ga_arcane_jester school:trick res:sp
jugglers_volley
Come On, Then|d r6 taunt:2 atk_down.6:2 sp4|She pulled a face. It is a very good one
Slippery as a Bar of Soap|P eva+7 def+2|Three of you had hold of her
pratfall
Banana Skin|d r5 a1 stun.4:1 slow.6:2 sp7|Nobody ever sees it, and it is yellow
Fool's Luck|P eva+5 counter%14|You swung, and your trousers came down
fools_licence
Slapstick|s x.55 +18 *2 r1 blunt stun.18:1|It is two bits of wood. It sounds much worse than it is. No, it is that bad as well
Bow While They Swing|b eva_up:2:30 guard:2 sp6 quick|It went right over
court_of_fools
Pie|s x1.3 +36 r6 blind.8:2 blunt|Custard. Never say she does not feed you
All of You at Once|d self a3 taunt.9:2 @eva_up:2:30 sp9|She stuck her tongue out, turned round once, and bent over
# gw_court_fools school:trick res:sp
King Cabbage the First|P eva+15 counter%25|Long live the cabbage
Nobody Hits the Fool|P taken%12 eva+10 tenacity%30|It is the law. She wrote it on a napkin
The Joke Is on You|P thorns%25 counter%20 tatk%10|It is pinned to your back
Everybody Dance With the Fool|d everyone taunt.8:2 atk_down.6:2 @eva_up:3:35 uses2|There is a band, now. Where did they get a band?
Pratfall of the Century|s x2.1 +100 self a3 stun.45:1 blunt|She took the curtains with her, and the piano, and all of you
Punchline|s x2.7 +110 r3 crit25 stun.3:1 blunt|Wait for it. Wait
# ga_carnival_arcanist school:trick
Roll Up, Roll Up|s x.7 +12 cone4 slash slow.3:2|Two for the price of one. The price is you
Popcorn|h x.55 +14 r5 @atk_up:2 mp6|Is it salty or sweet? It is yes
Bright Lights|P area%10 tatk%5|She had them turned up. She likes to see your faces
Fire-Eater|s x.95 +20 cone4 fire burn.6:2|She gives it back afterwards
Coconut Shy|s x.4 +12 *3 r6 blunt stun.12:1|Everybody wins a prize. The prize is a coconut, very fast
Front-Row Seats|P big%12 crit+4|You asked for them. You did ask
Merry-Go-Round|s x.95 +28 self a3 slash push1|The horses have got such a lot of teeth
Fireworks|s x.85 +26 r8 a2 fire blind.4:1|Ooh. Aah. Ow
Candy Floss Cloud|d r7 a2 slow.9:2 root.35:1 mp9|You will never get it out of that armour
Cards for the Whole Tent|s x.72 +24 everyone slash uses2 mp20|One each. Hands up if you have not had one
Knife Wheel|s x.36 +16 *5 r6 slash bleed.35:2|Round and round. You are the one strapped to it
Free Balloons|p a4 eva_up:3:15 regen:2 mp12|One of them is a dog. It is quite a good dog
# gw_grand_trickster school:trick
Sleeve After Sleeve|P area%20 tatk%12 mpregen%2|She has been taking it off for ten minutes
Nobody Leaves Early|P echo%22 area%16|The doors are painted on
All the Lights at Once|P tatk%16 crit+8 critdmg+20|You could see it from the next valley. They came
grand_finale
Ladies and Gentlemen, All of You|s x.42 +34 *3 everyone slash bleed.4:2 uses2|She took her hat off. The cards had been waiting in the hat
The Tent Comes Down|s x1.7 +100 r8 a3 blunt stun.4:1 root.5:1|She has got the last peg in her hand
# ga_trapeze_artist school:trick res:sp
Over Your Head|s x.7 +16 r4 slash @eva_up:1:20 sp4|You ducked. She did not need you to, but thank you
Swing Low|b blink5 @atk_up:2 quick sp4|There was a rope. There was not a ceiling
From This One to That One|P swing%7|She does not like to stay
Catch Me|s x.45 +12 r5 bounce3 slash sp7|You did not catch her. Nobody ever has
Chalk on Her Hands|P acc+7 crit+5|She claps, and you cannot see her, and then you can
Upside Down Is Fine|P eva+7 run%4|Her hat stays on. Nobody knows how
Triple Turn|s x.44 +14 *3 r3 slash|One. Two. She did the third one with her eyes shut
Heel to the Hat|s x1.2 +32 r3 blunt stun.35:1|It was a nice hat, too
Net? What Net?|P opener%14 swing%4|It is over there, folded up
Down the Row of Lamps|s x.62 +24 r5 bounce5 slash|She put each of them out with a toe
Spotlight Follows Her|b haste:3 eva_up:3:20 crit15|It cannot keep up
Let Go at the Top|s x1.75 +44 r5 slash crit15|For a moment nothing happened at all
# gw_big_top school:trick res:sp
Not Touched the Floor|P swing%10 eva+8|There is sawdust on it. She has seen it from above
Drum Roll|P crit+12 critdmg+35 first+1|It starts, and everybody stops chewing
Born on the High Wire|P move+2 eva+12 tenacity%25|Her mother only looked away for a second. This is not true, but she tells it well
Once Around the Tent|s x.95 +70 r6 bounce7 slash|Every single one of them. She waved, too
The Quadruple|s x.68 +30 *4 r5 slash crit15|They said it could not be done. She was holding their wallets at the time
No Net|s x2.8 +120 r6 slash crit20 @eva_up:2:30|Nobody in the front row was breathing
# gb_phantom_illusionist school:trick
phantom_double
Not Over Here|s x.5 +8 r5 @eva_up:1:12|You hit a coat stand
There Are Two of You|d r5 blind.6:2 slow.3:1 mp5|There is one of you. You would swear to it, though
smoke_and_mirrors
Made of Lamplight|P tatk%8 eva+3|Put your hand through. Go on. It tickles
Pinch Yourself|s x.6 +12 r6 mdef_down.5:2|Still here? So is she
Loose Thread of the Dream|P ail%8 mdef+4|You can pull it. She would rather you did not
The Floor Is Very Far Down|d r6 fear.6:1 root.4:1 mp7|It is not. It is just there. You try telling your knees
Wrong Reflection|s x.75 +18 r6 perill.12|It was slower than you. It looked cross
Butterflies|s x.26 +6 *4 r6 a1 blind.25:1|They are not real. They have real edges
Stage Fright|d r6 a1 atk_down.7:2 fear.25:1 mp7|There are a great many people looking at you
Second Shadow|P eva+5 mdef+4|One of them is a little late
You Dropped Your Face|d r6 charm.4:1 blind.6:2 mp8|She has got it here. She is trying it on
Painted Door|b blink5 @eva_up:2:15 mp7|She drew the handle last
Convincing|P ail%10 tatk%7|You would lend her money
Everybody Is Her|s x.95 +30 self a3 blind.4:2|That one is her. No, sorry. That one
Fog, and Somebody Humming|g r6 a2 ground:smoke:3 mp8|You know the tune. You cannot think where from
Did You Feel That?|P exploit%14 eva+3|There was nobody there when you looked
A Garden, for a Moment|h x.7 +26 r6 @regen:2 cleanse|There were roses, and then there was the road again
It Was a Rope|s x1.1 +32 r7 poison.6:3 slow.5:2|It was a snake. It was a rope
Eyes in the Teacup|d r7 blind:2 mdef_down.7:3 mp10|They are yours. She will give them back
None of Them Is Her|b decoy:3:3 mp14|She is behind you, eating your sandwich
Long Dream|d r6 a1 sleep.45:2 mp12|You had a farm. There were ducks
Real Enough|s x1.25 +38 r7 ign.35|You did not believe in it. It believed in you
# ga_masquerade school:trick
masquerade
Your Own Face on a Stick|d r6 fear.6:2 atk_down.5:2 mp7|It winked. You did not
Feathers and Sequins|P mdef+6 inspire%5|They get everywhere
Wears Yours Better|s x1.05 +24 r6 mdef_down.6:3|She has your walk, too
Everyone Behind a Mask|P cover%9 eva+4|Which of you is the baker?
Spare Mask|a r6 masked:3:2 mp8|There is a string at the back. Not too tight
mistress_of_illusions
Unmasked|s x1.4 +34 r7 dispel def_down.6:3|Oh. It was only you. What a pity
Ballroom Manners|P tenacity%22 mdef+5 tatk%6|One does not get stunned in company
masked_ball
Midnight, and Masks Off|s x1.1 +36 self a3 fear.5:2 mdef_down.5:3|Some of them did not come off
A Mask for Every Friend|p a4 masked:3:2 eva_up:3:15 mp18|She had them made up last week. She guessed the noses
# gw_mistress_illusions school:trick
You Would Never Know|P ail%22 tatk%12 eva+6|You would, but you will not
Parade in Your Honour|P inspire%12 cover%14|There is a float shaped like you. It is flattering
Nothing Here Is Real but Her|P taken%9 tatk%14 mdef+10|And she has been known to fib
World With the Lights Off|d everyone blind:3 fear.45:2 mdef_down.6:3 uses2|She did it with one finger, like a candle
Grand Ball|p everyone masked:4:3 haste:2 uses2|Everybody came. Some of them had been dead for years, but they dance beautifully
Your Whole Life, Politely|s x2.5 +110 r8 charm.4:1 ign.3|She gave it back at the end. There was a bit missing
# ga_mad_hatter school:trick
hat_trick
Hatpin|s x.95 +18 r5 pierce def_down.5:2|It is nine inches long. It is for hats
Six o'Clock|P fresh%14 mpregen%1|It was six o'clock when you came in, as well
tea_party
Hats Off|s x.75 +20 r6 bounce3 slash hatted.5:2|Some of them have got rather a sharp brim
One Lump or Two|s x.55 +18 *2 r6 blunt stun.2:1|You said two
hat_stand
Butter in the Works|d r6 delay.6 slow.8:2 mp9|It was the best butter
Riddle With No Answer|d r7 a1 silence.6:2 blind.4:1 mp10|Why is a raven like you? She is asking
mad_as_a_hatter
Change Places!|b blink6 @regen:2 @eva_up:2:20 cleanse mp9|One along, everybody. One along
Top Hat Full of Weather|s x1.2 +36 r7 a1 lightning hatted.35:2|She only looked in it to see whether it was still raining
# gw_wonderland_witch school:trick
Six Impossible Things|P tatk%18 fresh%15|She has done four, and it is not even breakfast
Ten Shillings and Sixpence|P thrift%26 crit+7 tatk%10|It says so on the hat
There Is Always More Tea|P heal%20 cover%12 mpregen%3|You cannot have less, she says. You have not had any
Hats for Everybody|d everyone hatted.85:3 uses2|It is a very mixed crowd, and they do all look better
Drink Me|p a4 empower:3:.4 haste:2 regen:3:.08 mp24|It says so on the label. It tastes of toast, and cherry tart, and pineapple
Eat Me|s x2.4 +110 r7 a1 blunt stun.45:1|It got rather big, rather quickly, and it had you in its hand
# ga_phantom_puppeteer school:trick
marionette_strings
Strings on Your Wrists|d r7 atk_down.8:3:.25 root.4:1 mp7|Up. Down. Wave to the people
Light Fingers, Long Strings|P ail%12 range+1|She can do your collar from here
dance_puppet
Bow to the Audience|s x1 +24 r6 stun.35:1|All the way down. Good
Hit Your Friend|d r6 charm.55:2 mp11|You are so sorry. You cannot think why you did that
Two Puppets at Once|s x.7 +22 r6 *2 slow.5:2|She made them kiss. They were not pleased
Cut One, Watch It Drop|s x1.4 +36 r7 low.4:1.4 def_down.5:2|It was the one that was holding you up
Counting Yours|P exploit%16 tatk%6|She has only got the two. You have been counting yours
tangled_strings
Cat's Cradle|d r7 a2 root.6:2 slow.8:2 mp12|You are the bit in the middle
Wooden Friend|u sum:clay_golem:2:6:wooden_puppet|It has got one hinge, and it is all smile
# gw_wicked_wonder school:trick
full_sleeve
Volunteers From the Audience|P ail%25 ailturns+1 tatk%10|You put your hand up. You did not mean to put your hand up
Strings on the Strings|P summon%30 tatk%14 mpregen%2|There is somebody above her, too, she says. She has never looked
jokers_wild
Curtain Up on All of You|d everyone charm.35:1 slow.7:2 atk_down.6:2 uses2|It is a tragedy. You have got a very small part
Let Go of Every String|s x2.6 +115 r8 stun.4:1 perill.25|It all came down at once, with you in it
# cb_cats_paw school:trick res:sp
by_scent
Small and Black and Sharp|pet P atk%10 crit+5|It has eleven more of these in its paws
Saucer of Milk|P regen%1 hp%5|It is meant for the cat. She had some
go_on_then
Sits on Your Chest|pet m x1.2 slow.6:2 root.4:1|It will move when it is ready
Good for the Nerves|P mdef+4 tenacity%14|It purrs, and you cannot stay cross
ring_the_bell
Fur up Like a Brush|pet p a2 @atk_up:2 fear.5:1|It got bigger. It is mostly air
Cat on Her Shoulder|P eva+5 acc+4|It tells her things
nine_lives
Knows Every Roof|pet P move+1 eva+8|It has been up there since Thursday, and it can get down, thank you
Moonlit Errands|P thrift%14 dex+1|It goes out at eleven. It comes back with something
by_that_door
Bites the Hand|pet m x1.4 atk_down.7:2 bleed.5:3|That feeds it, sometimes. It is not fussy
Shared Supper|P healed%14 hp%6|Half each. It counted
three_herrings
Four White Feet|pet P crit+8 critdmg+25|You only see the feet. Then you do not see the feet
Cat Nap|h x.8 +22 r4 cleanse @regen:2|Twelve minutes in a warm lap. It does wonders
black_cat_crossing
Under the Bed With It|pet m x1.7 stun.3:1 crit10|It is never the noise you mind. It is when it stops
Bad Luck, Good Company|P exploit%12 crit+4|Only one of those is for you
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
Fetch|s x.6 +20 r7 mark:3 sp6|She pointed. She does not throw anything. It is not a dog
Eats the Whole Fish|pet P killheal%20 drain%8|And the bones, and the plate
Off Its Chain|pet m x2.5 c5 stun.4:1|It never had a chain. That was a joke. It has gone now
The Tail Goes Still|pet P finisher%25 crit+8|If the tail has stopped, it is too late to do anything about it
Hunt Together|P pack%8 tatk%8|You are looking at the wrong one of them
# cw_shadow_panther school:trick res:sp
The Size of a Horse|pet P hp%28 atk%18 def+6|It still sits on her lap. It has to do it one end at a time
All of the Dark in One Cat|pet P crit+15 critdmg+50 eva+8|There was a lot of it about, and it was going spare
Leads It by the Ear|P inspire%10 tatk%14|It lets her. Nobody else has got as far as asking
Run, It Said|pet m x3.4 c6 crit20 low.45:1.35|It gave you a start. It is a sporting cat
Night With Teeth|pet m x2 a2 bleed.7:3 fear.5:2|The lamps went out from the far end of the street, one at a time
Both of Them at Once|s x2.1 +100 r7 slash mark:3 @haste:2|You can only look at one of them. You looked at her
# ca_lucky_cat school:trick
Paw Up|P crit+5 gild%1|Do not ask it to change paws
Fish First|pet P regen%3 hp%12|It thinks better afterwards
Coins in the Saucer|P thrift%16 mp%8|It cannot spend them. It likes the noise
Beckons You Back|h x.75 +24 r6 cleanse mp8|It is very hard to walk away from that paw
Rubs Against Your Leg|pet p a2 @bless:3 @regen:2|There is hair on your trousers now. That is part of it
Lands on Its Feet|P tenacity%22 hp%6 eva+4|It has never once looked surprised
Lend You One|h revive.35 r3 mp22 uses1|Only the one. It will want it back
Heads, It Wins|s x1.3 +34 r6 luck.7:1.9|It put its foot on the coin before you could see
Warm Spot|P cover%8 inspire%5|It is wherever you were about to sit
Purring at the Right Pitch|p a3 regen:4:.07 mindward:3 mp14|You can feel it in your boots
Everything It Knocks Off Shelves|s x.34 +14 *6 r6 a1 blunt|It looked at you the entire time
Lucky Day|p a4 atk_up:3 eva_up:3:15 acc_up:3 mp16|You found a coin. You found another coin
# cw_nine_lives school:trick
Nine, Last Time Anybody Looked|P undying hp%12 regen%2|It has written them on the skirting board
Everybody's Cat|P heal%25 cover%15|There are six houses that think that it lives there
All the Luck in the Street|P crit+11 thrift%22 tatk%8|There is none left for the people opposite
Seven Left|h revive.7 r4 mp40 uses2|It sat on you until you came back
Nobody Dies Tonight|p everyone shield:3 regen:4:.08 bless:4 uses1|It went round all of you, one at a time, and it counted
Curiosity|s x2.4 +110 r7 perill.25 luck.9:1.5|It killed somebody. It was not the cat
# ca_moonlight_stray school:trick res:sp
changing_places
Which Hedge?|b hidden:2 @eva_up:2:15 sp6|There were two hedges this morning
Stocking Feet|P eva+6 opener%12|You heard a clock. You did not hear anything else
vanishing_grin
Moon on the Water Butt|s x1 +26 r6 back.4 crit10|You both looked at it. She had seen it before
From the Other End|pet P opener%22 crit+8|You were facing the wrong end of the alley. There are only two
all_mad_here
Behind You. No, Behind You|s x1.3 +34 r5 behind crit15 slash|She does the one side, and the cat does the other
It Was Never There|pet P eva+15 move+1|There was a saucer, though
grin_without_a_cat
Out of the Dark, Both of Them|pet m x2.1 behind crit15|One comes in low, and the other one is wearing a hat
Night Off|P lone%14 tatk%8 eva+4|They do not tell each other where they have been
# cw_cheshire school:trick res:sp
Only the Smile|P eva+14 opener%25|It hung about for a bit after she had gone
Two Grins in a Tree|pet P crit+12 eva+12 critdmg+30|One of them has got rather more teeth
Any Road Will Do|P move+2 tatk%14 crit+6|It depends a good deal on where you want to get to
Here, There, and on Your Hat|s x.62 +36 *4 r7 slash crit15 @hidden:1|You turned round four times. It was the wrong way each time
The Grin Has Claws|pet m x3 behind crit30 bleed.7:3|First the smile, and then the rest of it
We Are All Leaving Now|p a5 hidden:2 haste:2 eva_up:2:25 sp18|There was a party of six. There is a teapot, still rocking
`;
