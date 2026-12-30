// What a demon, a succubus (or an incubus), a dullahan, a death knight and a magical beast learn in the sixteen base
// classes that nobody else does (data/racekits.js): four lines to a class, its first skill, its first passive, its later
// passive and its great skill. A magical beast has no hands: nothing of its own needs one, and it cannot take up the
// Alchemist's work at all.
export default `
# demon
martial
Tail Has the Last Word|m x1.1 fire burn.25:2 crit6|You had finished. You were turning round to go
Hide Like a Furnace Door|P resist:fire:20 near.2>!burn:2|He has got the pattern of it on his palm. It says who made you, and where, and on what day
Pays in Kind|P when:unarmed thorns%6 critted>next30|You do keep a sort of a ledger. You have a very small, neat hand
Drags Him to the Edge|m x1.9 fire pull2 burn.6:3 burn>x1.2 then>!mdef_down:2|There is an edge. There had not been one. There is a good deal of light coming up over it
ranger
Sinner's Mark|r x1.05 fire mark.3:3 ill>x1.15|You were given a list. You have found that you hardly ever need it
Smells the Guilt|P crit+3 curse.2>!mark:2 matk%2|It is rather like gingerbread
Shoots Upward, Mostly|P trait:highground bane:angel:15 acc+2|You were a long way down when you learned it, and everything that you wanted was up
Rain of Little Hooks|r x1.1 a2 fire pierce bleed.4:2 burn.4:2 ill>x1.15|There is a line on every one of them, and somebody on the end of the line, winding
knight
Oath, Small Print|m x1.05 fire @ward_holy:1 mdef_down.2:2|You did swear to protect him. You had not said from what
Horned Helm, No Helm|P mdef+2 critted>dmg30:fire crit+2|They had to send it back. They had thought that you would want holes in it, for the horns, and that there was a head
Gatekeeper of the First Ring|P trait:zoc resist:fire:15 kill>def_up:1|Everybody is very welcome to come in
Sulphur at the Portcullis|m x1.6 a1 self fire burn.6:3 taunt1:1 then>ward_holy:3,def_up:2|It has come down behind them. It was only ever meant to come down behind them
warrior
Cleaver of the Pit Kitchens|m x1.35 slash fire bleed.3:2 half>x1.2|You used to do the soups
Wrath, the Good One|P atk%4 momentum%3|There are seven of them. That is the only one that you would call exercise
Enjoys It|P crit+3 hit.15>hp4 dmg+1|You had been told that you ought not to. It was a very long time ago, and it was somebody with wings
Everything Is Kindling|m x2.1 a1 slash fire burn.6:3 burn>x1.2 kill>blast50:fire|It was a very old forest. They have sung about it. They will have to change some of the words
swordsman
Forked Cut|m x.66 *2 slash fire crit8|There was the one that he stopped. It is a manner of speaking
Bargain Struck in Steel|P when:sword hurt.15>grow4:atk:4 crit+2|You let him have that one. It was in the contract that he might have the one
Blade Quenched in Tears|P when:sword ail%7 curse.2>next12|They were very good tears. You had to go all over for them
Damnation, With a Flourish|m x2.2 slash fire need:sword mdef_down.6:3 fear.25:1 ill>x1.2|You wrote it, with the point, in the air, and you put a line under it
lancer
Pitchfork, Traditional|m x1.25 r2 pierce fire burn.3:2 many>next15|You know what they say. You had never even held one, until you had seen the paintings
Herds the Damned|P when:pole step.35>push1 atk%2|You had better not run, on the stairs. It will only be a longer queue at the bottom
Three Points, Three Sins|P when:pole blow3>!burn:3,!mdef_down:2|There is one for each. You do not have to say which
Turned on the Spit|m x1.7 r3 pierce fire root.5:1 burn1:3 root>x1.2|There is a boy who does the handle. He has been doing it since the flood
thief
Whisper, Then Wallet|m x1.05 need:edged fire steal atk_down.25:2|He was just thinking that he had been too careful, all his life
Always Behind the Left Shoulder|P eva+2 crit+3 curse.2>eva_up:1|He has thrown some salt. It has gone in your tea
Steals Only What Was Offered|P gild%3 foefall>coin8 matk%2|He had said that he would give anything. He had said it out loud, in a kitchen
Collects the Soul Early|m x2 need:edged fire low.3:1.35 exec.1 kill>mp15,ready|It was not due till the spring. You happened to be passing
arcane
Coal From the Tongue|s x.8 +7 r5 fire mdef_down.2:2 burn>x1.15|You only said how do you do. It has gone right through the tablecloth
True Name, Half of It|P matk%4 foecast.25>!mdef_down:2|You have got the front half. He has gone very white, wondering about the rest
Older Than the Word for It|P int+1 matk%3 resist:fire:20|You remember when they had to point
Brimstone Lecture|s x1.4 +30 r7 a1 fire burn.6:3 silence.3:1 burn>x1.2 then>next15|It goes on for some time. There are slides
black
Hand on the Scales|s x.75 +7 r6 negative luck.9:1.35 mdef_down.2:2|You are only resting it there
Contract in Triplicate|P matk%4 curse3>free ail%4|One of them is for you, and one is for him, and one is for them to read out
Debts Fall Due|P matk%4 foefall>grow3:pow:5|He had thought that it died with him. It is a very easy thing to have thought
The Pit Opens Politely|s x1.4 +30 r6 a2 fire mdef_down.6:3 slow.5:2 ill>x1.2|There is a lift. There is a man in a cap, who says, going down
red
Hellmouth Hilt|m x1.15 fire mp mdef_down.25:2 burn>x1.2|It has got a face on it. It does not altogether like being held just there
Two Horns, Two Handfuls|P atk%3 matk%4 full>empower:1|One is for show. The other one is for show as well, but it does go through things
Temptation Between Strokes|P ail%6 atk%3 blow4>!charm:1|You did mention, just as he was off balance, that he was wasted in a job like this
Infernal Duet|m x.75 *3 fire mp burn.4:3 burn>x1.15 hit.3>!fear:1|It is yourself, and your shadow. Your shadow is doing the difficult part
cleric
Absolution, for a Fee|h x.8 +8 r4 none then>~empower:2|It is all forgiven. If he would just put his thumb there, and there
Black Mass, Good Turnout|P heal%5 matk%4 foefall>&mp2|There is always a biscuit after
Devil Looks After His Own|P heal%5 matelow>~rage:1,~def_up:1|You do. You had never thought that it was so very surprising
Sermon From the Other Pulpit|h x.6 +18 self a3 none then>&empower:2,&ward_fire:2|You kept it short. You told them that they were all quite right about everything
druid
Thornfire|s x.8 +6 r6 fire bleed.2:2 burn.25:2|It is a burning bush. You have not got it to say anything yet
Ash Is Very Good for Roses|P natk%4 foefall>grow3:pow:4 resist:fire:15|You had the whole of the village down to roses, by the June
Serpent in the Orchard|P natk%4 ail%5 foemend>!poison:3|You only said that they were ripe
Garden Nobody Was Thrown Out Of|u sum:pact_fiend:1:5 then>!burn:2,&atk_up:2|There is no wall round it. There is just the one tree, and there is somebody sitting in it who has eaten all of the apples
seer
Sees the Worst in Him|s x.75 +7 r7 fire ill>x1.25 mark.2:2|There it is. It is under the bit where he is so good to his mother
Knows the Price|P matk%4 gild%3 mdef+1|You have only got to look at him. He is about forty, and a pony
Owns a Copy of the End|P finisher%6 matk%3 at4>empower:2|Your side has got a copy of it too. You have a slightly different edition
Hourglass Turned to Glass|s x1.6 +30 r7 fire mdef_down.5:3 slow.5:2 low.35:1.25 then>soon20|All of the sand has run together. He says that he had thought that there would be a bit more
bard
Violin at the Crossroads|s x.8 +7 r6 fire luck.9:1.3 atk_down.2:2|You had the one bet on it, once. You have been practising since
Devil's Interval|P pres%5 curse.2>!mdef_down:2|There are two notes that they said must never be put next to each other
Best Tunes|P pres%5 matk%3 every4>&next20|You do have them. Everybody has always said so
Waltz for the Condemned|s x1.3 +26 r7 a2 fire atk_down.5:3 charm.12:1 ill>x1.15 then>&empower:2|There is a very nice floor. You had better not stop
alchemist
Spirits of Salt and Spite|s x.8 +7 r5 fire mdef_down.3:2 burn.25:2|It says shake well. It means the person
Everything Burns, With Encouragement|P dtype:fire:6 dot%7 matk%2|You had a go with a brick. You had to be ever so nice to it
Tests It on the Willing|P int+1 cursed.3>grow3:pow:4 thrift%3|They had signed. It was a nice clear signature, considering
Bottled Hell, Do Not Shake|s x1.3 +30 r6 a2 fire burn1:3 mdef_down.4:3 burn>x1.15 kill>free|There are a lot of very small people in it, and they are waving
engineer
Gate Left Ajar|s x.8 +6 r5 fire burn.3:2 pull1|You had only opened it to look at the hinge
Mills of Hell|P swing%3 kill>cool1 matk%2|They grind quite slowly. You have been having a look at the gearing
Clause Nine, Moving Parts|P thrift%4 ign%4 curse.15>ready|It had been working perfectly well until he read it
Elevator, Downward Only|s x1.4 +34 r5 a1 fire root.4:1 mdef_down.5:3 then>!late15|He had pressed the button for the third floor
# succubus
martial
Kiss, Then Knee|m x1.1 blunt charm.12:1 clean>x1.1|He had shut his eyes
Wings Get in His Way|P when:unarmed eva+3 near.15>!charm:1|They are very soft. He had stopped, just for a moment, to think how soft they were
Never Rumpled|P eva+2 full>next12 proud%4|You have thrown eleven men down a flight of stairs. You have still got the flower in
Embrace of the Overseer|m x1.9 steal.3 root.4:1 charm.2:1 lone>x1.2|You have put your arms round him. There is a noise, like somebody stepping upon a basket
ranger
Heartstring Shot|r x1.05 charm.12:1 crit6 mark.2:2|It is a very old joke. He had a cousin who did it, with wings, and no clothes on
Looks Back Over One Shoulder|P moved2>!slow:1 crit+3|You had only wanted to see whether they were following. They are now
Knows What They Want|P crit+3 ail%5 start>!charm.15:1|It is a cottage, with a blue door. It is nearly always a cottage with a blue door
Volley of Love Letters|r x.5 *4 charm.1:1 crit10 clean>x1.2 hit.3>!atk_down:2|There are four of them, in four different hands, and they are all to him
knight
Gauntlet, Lace Inside|m x1.05 @mdef_up:1 atk_down.3:2 full>x1.15|He had been told that you were delicate. He had been told so by you
Overseer's Black Plate|P when:armoured def+2 matefall>rage:1|There is not a bit of you to be seen in it, and he cannot stop looking
Jealous Guard|P mate.3>next20 mdef+2 def+1|He was only asking the way. He was asking it a bit closer than you cared for
Nobody Touches What Is Mine|b def_up:4 taunt:1 then>!fear.35:1,!taunt:1|You have not raised your voice. You have smiled, and you have put yourself in between
warrior
Bardiche, Swung Sweetly|m x1.35 slash crit8 ill>x1.2|You had asked him to hold still. He was holding still
Broken Heart, Broken Everything|P crit>!atk_down:2 atk%3|He has got the two of them. You did the heart first
Temper Under the Perfume|P laststand%9 low>rage:2 hp%3|It was very well hidden. There was a sort of a crack in the voice
Hell Hath|m x2.2 slash crit15 me>x1.2 kill>rage:2|He had only said that she was a nice girl. He had said it with a smile
swordsman
Bows, With a Knife|m x1.25 slash open>x1.15 atk_down.25:2|You went down very low, and you looked up, and he was looking down
Dances Him Off the Terrace|P when:sword eva+3 blow3>!slow:2|You had let him lead
Scent Left on the Blade|P when:sword ail%6 crit+3 drain%1|He was found with a smile on his face. He was found by his wife
Dream of a Sword|m x2.1 slash need:sword sleep.25:1 clean>x1.2 kill>hp10|There is a rose garden, and there is somebody coming down the path. They have something behind their back, and it is not a rose
lancer
Parasol, Pointed|m x1.2 r2 pierce @eva_up:1 slow.2:1|It had looked as though it might rain
Keeps Admirers at Arm's Length|P when:pole step.3>!atk_down:2 eva+2|It is about nine feet. You find that it is the right distance for most of them
Wings Open on the Downstroke|P when:pole trait:highground run%3 dodge>stride2|You came down through the middle of the chandelier. You had always wanted to
Pierced Through, and Saying Thank You|m x1.9 r3 pierce steal.25 charm.2:1 clean>x1.15 kill>&hp4|He said, oh. He said it as though somebody had handed him a present
thief
Borrows His Ring|m x1.05 need:edged steal sleep.12:1|You only wanted to try it on. It suits you. He is snoring
In His Dream Already|P crit+3 ail%4 still>eva_up:2|You are the one at the back, by the window, whom he had never quite managed to talk to
Every Door Is Held Open|P first+1 cha+1 gild%3|You have never picked a lock. You have stood in front of one, with your arms full of flowers
Left Before He Woke|m x2 need:edged steal.25 sleep.3:1 behind kill>hidden:1,coin30|There is a dent in the pillow. There is a dent in the wall, where the safe was
arcane
Glance With Something in It|s x.75 +7 r6 arcane charm.12:1 mage>mp3|You looked at him for just as long as it takes to say it
Reads by the Light of Their Eyes|P matk%4 foecast.25>!atk_down:2 mp%3|You have not needed a lamp since you were four hundred
Beautiful Mind, Too|P int+1 matk%3 immune:charm|You did put that part first, in the letter. They never seem to get as far
Moon in the Mirror|s x1.4 +28 r7 a1 arcane sleep.25:1 charm.12:1 clean>free|They have all come out to look at it. It is a very large moon. It has gold eyes
black
Slow Poison, Sweet|s x.7 +7 r5 negative steal.25 fester.2:2|There was nothing at all the matter with the wine
Lives on Compliments|P matk%4 curse.25>hp3 cha+1|You had a very good one, on Thursday. It lasted you till Sunday
Ruins Him Gently|P matk%4 ail%5 kill>mp7|There went the farm. There went the horse. He is still telling everybody how kind you were
Garden of Sleeping Kings|s x1.3 +26 r6 a2 negative sleep.35:1 steal.25 many>mp10|There are seven of them. They have each got a crown on, and a bit of a beard, and roses growing up through the chair
red
Blush, Then Blaze|m x1.15 fire mp burn.25:2 full>x1.1|It went right up to his ears. It went on going up
Dagger in the Dance Card|P atk%3 matk%3 blow4>!mark:3|He was number six. You had put a little cross by him
Lightning in Silk|P eva+2 crit>mp4 matk%3|You had been told that it would cling. It is doing it to his hair, as well
White Room, Red Room|m x.8 *3 slash mp steal.2 crit10 clean>x1.15|It had been a white room. Everybody had agreed that it wanted something
cleric
One Kiss, Medicinal|h x.8 +8 r2 none then>~next15,~cleanse|It is an old one. It is all in who does it
Worshipped, Quite Literally|P heal%5 bless>&hp1 cha+1|There is a little shrine. There is a list, for who may do the flowers
Sits Up All Night With Him|P heal%5 still>&mp2 immune:sleep|He had a dream that somebody was holding his hand. He would sooner that you did not tell him
Adored, Every One of You|h x.65 +18 r6 a2 none then>&atk_up:2,&regen:1,!charm.12:1|You looked at each of them in turn. There is not a man there who would not go through a wall
druid
Orchid, Hungry|s x.75 +6 r6 poison root.15:1 steal.15|It looks just like a lady bee. It is not a lady bee
Everything Leans Toward You|P natk%5 step.25>!root:1|It is the sunflowers that give it away
Night-Scented|P natk%4 night%4 curse.2>mp4|They come from miles off. They come through quite thick hedges
Bower With One Way In|s x1.3 +26 r7 a2 poison sleep.25:1 root.35:1 clean>x1.1 then>&eva_up:2|There are cushions. It has all gone very green, and rather far away
seer
Holds His Gaze|s x.75 +7 r6 negative charm.1:1 root.12:1|You are looking into his future. He thinks that you are only looking into his eyes
Dreams Are Two-Way|P matk%4 mdef+2 curse.2>mp5|You had a stroll about in it. There was somebody else's hat on the stand
Knows Who He Will Choose|P first+1 ail%5 matk%2|It was never really in doubt. You do think it nice for him to have thought so
Tomorrow, He Will Be Yours|s x1.6 +28 r7 negative charm.25:1 mark1:3 ill>x1.2 then>eva_up:2|You have shown him just the one page of it. He is reading it again, with his lips moving
bard
Hums at the Window|s x.8 +7 r6 sleep.12:1 steal.12|He had got up to close it. He is leaning out of it
A Whole Room Turns Round|P pres%6 start>!charm.2:1|You had only come in for your gloves
Last Dance Is Already Promised|P pres%5 low>&atk_up:2,!charm.3:1|They have started to stack the chairs. You have held out your hand
Serenade of the Black Wings|s x1.2 +24 self a3 charm.2:1 atk_down.5:3 clean>x1.15 then>&eva_up:2|There was a feather came down, during the slow part. They have been fighting over it
alchemist
Love Potion, Expired|s x.8 +7 r5 poison charm.12:1 fester.2:2|It has gone off a bit. He is in love with the hatstand
Perfume With a Purpose|P ail%6 cha+1 step.25>!sleep:1|There is a bit of vanilla in it. There is a bit of something from the crypt
Sweetener|P thrift%5 mended>empower:1 healed%6|It wants a spoonful of sugar. It wants somebody to look at him while he drinks it
Dream Smoke|s x1.2 +28 r7 a2 poison sleep.35:1 mdef_down.4:3 then>!ground:smoke:2|It was a pink one. It has gone in at all of the keyholes
engineer
Music Box, Loaded|s x.8 +6 r6 pierce sleep.12:1 clean>x1.15|There is a little lady in it, who goes round. She has a very little gun
Waistcoat of Spring Steel|P def+2 near.2>push1 dressed%2|It has got ninety-one bones to it. One or two of them are yours
Somebody Always Carries It|P thrift%4 summon%8 bless>free|You had only looked at the anvil, and sighed
Mechanical Suitor|u sum:brass_golem:1:6 then>&hp5,!mark:2|He does not say a great deal, and he always remembers your birthday, and he can lift a cart
# dullahan
martial
Head Used as a Head|m x1.1 blunt acc6 hit.15>!silence:1|You do not have to be anywhere near him. You let go, and you catch it on the way back
Looks Behind, Politely|P when:unarmed immune:blind eva+2 critted>next25|You have it under the one arm. It can see quite well from there
Nothing Above the Collar|P resist:pierce:10 miss>next20 def+1|He went for the head. They always do go for the head. There was a sort of whistling noise
Gauntlet Lesson|m x2 a1 blunt stun.25:1 clean>x1.15 then>def_up:2|You have taken your glasses off, and folded them, and given them to somebody to hold
ranger
Eye Thrown Up a Tree|r x1.1 r9 acc5 then>acc_up:1|You will have to go and get it down after. There is a view of the entire wood
Two Points of View|P crit+2 trait:highground eva+2|There is one of you over here, by the wall, and there is one of you sitting upon the wall
Follows the Coach|P still>next15 mdef+2 night%3|There are six black horses, and there is a man on the box, and he is asking if you have seen it
Name Called Out Once|r x2 negative crit15 low.35:1.3 fear.2:1 then>!mark:3|You ride up to the house. You only say it the one time
knight
Visor Down, Nobody Home|m x1.05 negative @ward_slash:1 fear.15:1|He has knocked upon it. It has got quite an echo
Rides at the Appointed Hour|P when:armoured def+2 at3>haste:1|It is not that you are late. It is only that they had thought that they would have a bit longer
Collar of Black Iron|P tenacity%10 critted>mdef_up:2 def+1|It does not hold the head on. It is good manners that hold the head on
Gate Opens for the Rider|m x1.7 c6 a1 negative push1 fear.35:1 run>x1.15 then>ward_holy:2|There is not a lock that has ever been made that will stay shut. It is just something about you
warrior
Axe Remembers the Neck|m x1.4 slash low.35:1.2 kill>atk_up:2|You have a sort of a fellow feeling
Headless, Not Heartless|P hp%4 mate.2>next12 def+1|It is in there. It does not go, but it is in there
Whip of Somebody's Spine|P range+1 atk%3 kill>!mark:3|You had it from an aunt. It is of an aunt
Harvest of Heads|m x2.1 a1 slash exec.12 crit15 kill>next30|You are not going to keep them. You have only been trying them on
swordsman
Cut on the Collar Line|m x1.25 slash crit10 half>x1.15|There is a sort of a dotted line. You know just where it goes
Fights With the Lamp Held High|P when:sword acc+4 foecast.2>next15|You have got a sword in this one. You have got a face in that one, and it is lit from underneath
Eyes Off the Blade|P when:sword eva+2 immune:fear counter%7|He had been watching for where you would look. You had put it down on the grass, and it was looking at the moon
Headsman's Courtesy|m x2.3 slash need:sword low.4:1.3 crit18 still>x1.15|You did ask him if he would like to say something. You held your own up, so that he could see that you were listening
lancer
Lantern Pole|m x1.25 r2 fire blind.15:1 night>x1.15|There is a light coming along the road, about nine feet up. There is no one holding it, to speak of
Tilts Without a Helm|P when:pole run%4 def+1 crit+2|There is nothing for him to aim at. It is hardly sporting
Head Up on the Point|P when:pole acc+3 start>!mark:2|It is only for a better look. It is only yours
Wild Ride at Midnight|m x1.8 c7 a1 negative slow.4:2 night>x1.2 then>!mark:3|There were hooves, and there was a wind, and there was a hat on the ground, still going round
thief
Hands Work Alone|m x1.05 need:edged crit6 then>ready|You are over there, having a perfectly pleasant conversation with him. They are over here
Head on the Windowsill|P first+1 mdef+1 dodge>acc_up:1|He had thought that it was a turnip. It is a very odd place to put a turnip
Left It Talking in the Next Room|P eva+2 opener%5 kill>hidden:1|It has been keeping them entertained. It knows ever so many stories
Takes One to Match|m x2 need:edged low.35:1.3 crit18 behind kill>grow5:crit:3|You held it up next to yours. It was the wrong colour
arcane
Cold Blue Lamp|s x.8 +7 r7 negative acc4 mark.2:2|There is one hangs from the saddle. It does not light up the road at all. It lights up the people on it
Reads in Two Places|P int+1 mp%4 every3>mp3|You have left it in the library, with somebody to do the pages
Detached Opinion|P matk%5 cursed.3>mp5 tenacity%5|You find that you can see both sides of it. You can see it from the shelf
The Coach Has Called|s x1.6 +30 r7 l7 negative fear.35:1 low.35:1.25 then>ward_holy:2|It does not stop. There is not a road there, and it does not stop
black
Basin of Blood|s x.75 +7 r5 negative bleed.3:2 fear.15:1|He was a bit slow in shutting the shutters. You had it with you
Death Knows Your Address|P matk%4 finisher%5 mdef+1|You have it written down on a card. You have been past once or twice, to see that you know the way
Will Not Lie Down in It|P matk%4 low>shield:2,ward_holy:2|There is a hole. It is a very nice hole. You have got a great deal to see to
Procession Without Faces|s x1.4 +30 self a3 negative fear.35:1 atk_down.5:3 low.35:1.2 then>def_up:2|There are forty of them, in good black coats, and each one is carrying his hat with some care
red
Spell in the Other Hand|m x1.15 negative mp @acc_up:1 crit6|You had to put your head down somewhere, first. It is doing the words
Casts From the Hip|P matk%4 atk%3 blow4>empower:1|It is where you were holding it at the time
Undivided, Though Divided|P tenacity%8 atk%3 matk%3 mdef+1|The body has gone round the back. The head is still telling him about the weather
Lightning Down the Neck|m x1.9 lightning mp stun.2:1 steel>x1.15 then>def_up:2|It had always wanted to come down a chimney
cleric
Threads and a Needle|h x.75 +9 r2 none then>~def_up:1,~steady|You are a very neat hand at it. You had to be
Matron of the Quiet Ward|P heal%5 def+1 mend.3>~ward_blunt:2|There is to be no running. There is to be no shouting. There is to be no dying after nine
Sets Everybody Straight|P heal%5 cha+1 bless>&acc_up:1|You did his collar for him. You did tell him that he had been very brave
Everyone Keep Hold of Your Heads|h x.6 +18 self a3 none cleanse then>&mindward:2,&steady|You have shown them how. It goes in the crook of the arm, with the face outward
druid
Will-o'-the-Hedge|s x.8 +6 r7 cold blind.2:1 still>x1.1|It is about the size of a head
Turnip Lantern|P natk%4 near.2>!fear:1 night%3|There is a candle in it. It is only to keep the birds off. It has kept off everything
Marsh Road, No Moon|P natk%4 step.3>!slow:2 night%3|You know it very well. It does not altogether matter to you if you put your foot wrong
Black Horse Out of the Bog|u sum:pale_rider:1:5:Black_Horse then>!fear.4:1,&atk_up:2|It has got a wet mane, and it is steaming, and it has been waiting there, up to the withers, for you to whistle
seer
Eyes on the Mantelpiece|s x.75 +7 r9 acc6 crit6|You had left it there on purpose. It has not blinked since tea-time
Knows the Day, and the Hour|P matk%4 finisher%5 at3>next20|You will not tell him. You did look at your watch
Second Sight, First Sight Being Elsewhere|P mdef+2 miss>surecrit immune:blind|There is one lot of eyes over there. You do not know what it is that you are doing it with, over here
The List, Read Aloud|s x1.5 +28 r8 a1 negative mark.6:3 fear.25:1 low.35:1.25|It is in alphabetical order. He is an A
bard
Sings With It Held Up High|s x.8 +7 r7 sonic fear.12:1 then>&acc_up:1|It carries a great deal better if you hold it over the crowd
Ventriloquist, Technically|P pres%5 foecast.25>!blind:1|It is a good trick. They clap until you put it back on
Hoofbeats in Four-Four|P pres%5 run%3 moved3>&next8|They can hear it coming up the hill. They are all being very jolly, rather loudly
Dirge With No Neck to Clear|p a4 def_up:3 mindward:3 then>&ward_negative:2,!fear.2:1|There was a sort of a pause, at the start of it, where another person would have coughed
alchemist
Formaldehyde|s x.8 +7 r5 poison atk_down.25:2 slow.25:2|It keeps things just as they are. He is keeping quite still
Sniffs It From a Safe Distance|P int+1 immune:blind dot%5|You have put it on the far shelf, with a peg. It will shout if anything goes green
Collar Salve|P thrift%5 critted>regen:2 def+1|It does chafe. You had never found anybody else that you could ask
Embalmer's Special|p a3 def_up:3 regen:2:.06 then>&ward_poison:3,&steady|You are none of you going to feel a thing. You are all going to look very well indeed
engineer
Spare Head, Clockwork|s x.8 +6 r6 blunt acc6 stun.1:1|It says good evening. It says it, and then it goes off
Works With It on the Bench|P dex+1 crit+2 fresh%3|You have got the head right down next to it. It can get in under the lid
Screw Thread at the Neck|P def+2 fresh%4 low>steady,shield:1|It is a quarter turn, and it clicks. You had it put in on your half day
Coach-Gun|r x.9 *2 a1 blunt fear.25:1 acc5 low.35:1.2|There are two barrels, and there is a man, and the man is on the roof of it, and he has not got a head on either
# death_knight
martial
Drops the Shield, Uses the Hand|m x1.15 blunt negative push1 me>x1.15|It had been slowing you down
Told to Stop, Has Not|P hp%4 tenacity%8 low>rage:1|He has told you to. He has told you to several times
Rotten Knuckle, Iron Ring|P when:unarmed hit.2>!fester:2 dmg+1|There is not a lot left on the one. There is a very good ring on it
Kneels on the Fallen|m x1.9 blunt root.5:1 low.35:1.3 kill>rise:squire_zombie:4|It is not for prayers
ranger
Hunts at a Walk|r x1.1 slow.3:2 slow>x1.2|He is running as fast as he can. You are behind him. You are not running
Red Light in the Helm|P acc+3 night%4 grave%2|It was over there, by the gate. It is a bit nearer, and it has not blinked
Never Loses the Order|P study%5 def+1 kill>!mark:2|You were told, that one. Nobody has ever come to tell you anything else
Heads on the Road Home|r x1.8 negative slow.6:2 fear.3:1 grave>x1.25|You did not throw very many of them. You only had to do the one, and then wait
knight
Tower Shield, Older Dead|m x1.1 blunt need:shield @def_up:1 grave>shield:1|There is a crest on it, underneath all of that. It was a rather jolly sort of a lion
Standing Order|P when:armoured def+2 still>taunt:1|It was, guard this door. The door has been bricked up. You are guarding it
Wall Between Master and Harm|P cover%7 matelow>swap def+1|You had not been told what he would be like. It does not come into it
Unmoving Under the Red Moon|b fortress:2 taunt:2 then>shield:3,!fear.3:1|There were five hundred of them that morning. You had been told, stay there
warrior
Flamberge, Wet|m x1.4 slash bleed.25:3 grave>x1.2|It has a wave in it. It is to let the air in
Squire at Each Shoulder|P company%5 hp%4 kill>rise:squire_zombie:3|They were none of them ever going to be knighted. They are coming on very nicely
Goes Through the Village|P atk%3 grave%4 kill>stride2|It is just a lane. There are eleven doors on the left of it, and there are nine on the right
Roar That Wakes the Yard|m x2.2 a1 slash fear.3:1 then>sum:squire_zombie:4|You have not got a lung to your name. You have to wonder where it is kept
swordsman
Wave in the Blade|m x1.3 slash fester.25:2 crit6 low.3:1.1|He put up his own to stop it. It went round the corner
Swings for the Master|P when:sword dmg+1 mate.2>next15 hp%3|There is somebody sat up there, on a horse. He has lifted a finger
Parade Ground, Long Empty|P when:sword acc+3 def+1 grave%3|They are all still there, if you go at the right time of night. They are a bit out of line
One Stroke, Two Halves, Three Squires|m x2.4 slash low.35:1.25 kill>rise:squire_zombie:5|He was one man when he came up the stairs
lancer
Pike From the Wall of Dead|m x1.25 r2 pierce grave>x1.2 slow.2:1|You had been up on it when it was only a wall
Horse Went First|P when:pole run%3 hp%4 grave%2|He was a grey. You still walk as if there was somebody under you
Plants the Banner in Him|P when:pole kill>&atk_up:1,&steady|It needed something to stand up in
Line of March|m x1.6 l5 pierce negative slow.4:2 kill>rise:squire_zombie:4 many>def_up:2|There was a road. There was a good deal on the road. It is just a road again
thief
Quiet, Then Very Loud|m x1.1 need:edged fear.2:1 clean>x1.15|You had been standing in the hall with the other suits
Body in the Baggage|P hp%4 opener%5 critted>eva_up:2|There were nine coffins on the bill. They have counted them twice
Loots the Knight He Was|P gild%2 def+1 grave%3 atk%2|You had come across him in a ditch. You had known the boots
Cellar Full of Squires|m x1.9 need:edged fear.35:1 fear>x1.2 kill>rise:squire_zombie:5,hidden:1|There was a trapdoor. He had only gone down there to get a cheese
arcane
Hollow Command|s x.8 +7 r5 negative slow.2:1 full>x1.15|You do not remember the word for it. You remember the shape that it made in your helmet
Rune on the Breastbone|P matk%4 hp%3 critted>empower:2|He put it there himself. He had very cold hands, and he was humming
Orders From Farther Down|P matk%4 mdef+2 matefall>grow4:pow:3|You are the only one that can hear it. You have looked round, and you have nodded
Grave-Tide Rising|s x1.4 +30 r6 a1 negative fester.5:3 grave>x1.25 kill>rise:zombie:4|It was quite a flat bit of country, this morning. It has got rather a number of bumps in it
black
Corpse-Candle|s x.75 +7 r6 negative fester.2:2 grave>mp4|It goes on ahead of them, about so high. It stops outside the house of whoever is next
Raises the Whole Garrison|P summon%10 matk%3 callfall>mp5|They have forgotten what it was that they were garrisoning. They are ever so glad to be asked
Oath Outlives the Throat|P matk%4 hurt.15>!fester:2 tenacity%6|You are saying it still. It comes out as a sort of a creak
Squires, Arise|u sum:squire_zombie:3:5 then>&next15,!fear.3:1|You laid the flat of it on each of their shoulders. It is rather a nice ceremony, if you do not mind the smell
red
Cold Fire on the Flamberge|m x1.2 negative mp slow.2:1 slow>x1.15|It goes along the wave of it, one side and then the other one, like water down a gutter
Battle Mage's Corpse|P atk%4 matk%3 hp%2 dry>mp20|There was a good deal in him that nobody had used
Blood Will Do for Ink|P matk%3 atk%3 kill>empower:1 grave%2|You have been writing on the wall with it. It says, one, and two, and three
Shield, Sword, Sentence|m x.8 *3 negative mp fester.3:2 low.35:1.2 then>def_up:2|You had three things to say to him, and you have said all three
cleric
Seals the Wound With Cold|h x.75 +9 r2 none then>~ward_negative:1,~def_up:1|It was not meant kindly. It has worked very well
Chaplain to the Forgotten|P heal%5 foefall>&hp1 def+1|There is a pew. There are some helmets, on the pew, and one of them turns round
Will Not Let Them Leave|P heal%5 matelow>~masked:1 tenacity%5|He had very nearly gone. You had hold of the strap
Knights of the Round Grave|h x.65 +20 self a2 none grave>&atk_up:2 then>&def_up:2|There is a stone in the middle, and it is round so that nobody has to be at the bottom of it
druid
Bone Meal and Blackthorn|s x.8 +6 r5 pierce fester.2:2 grave>!slow:2|You did put a hedge in. You had wanted something that would keep itself to itself
Mist Off the Barrow|P natk%4 at2>def_up:2 grave%3|It comes up about four. It has got your outline to it, by about five
Crows Know the Helmet|P natk%4 foefall>acc_up:1,next10|There are two of them live in it. They have been very good about the noise
The Battlefield Sprouts|s x1.3 +26 r6 a2 pierce root.35:1 grave>x1.3 kill>rise:zombie:4|They had said that nothing would ever grow there. There are a great many hands
seer
Stares Out of the Visor|s x.75 +7 r6 negative fear.2:1 slow>x1.15|It is not that you know what is going to happen to him. It is that you are what is going to happen to him
Has Already Happened|P mdef+3 low>grow5:pow:2,shield:1|It is no good trying to frighten you with it. You were there
Hears Who Is Next|P matk%4 grave%3 finisher%4|It is a sort of a list, and it is read out in his voice. You are to start at the top
Thousand Red Eyes on the Hill|s x1.4 +28 r7 a2 negative fear.35:1 mark.5:3 fear>x1.2|There had been two. There had been two for such a long time that he had quite got used to it
bard
Rattles the Portcullis|s x.85 +7 r5 sonic fear.15:1 steel>x1.15|It is a sort of percussion
Drumhead, His Own Skin|P pres%4 hp%4 foefall>&next10|They had none left over. You did say that you were not using it
Marching Song, No Tongues|P pres%5 company%4 def+1|You can tell where the words would go. All of them stop at the same time, to breathe, and none of them breathes
Trumpets for the Dead King|p a4 atk_up:3 def_up:2 grave>&haste:1 then>!fear.25:1|They had been buried with him. They have still got the mud in
alchemist
Grave Wax|s x.8 +7 r5 fire fester.3:3 slow.2:2|It burns a very nice clear blue. You had better not ask who it is
Does Not Rot Any Further|P resist:acid:25 regen%1 hp%2|You have got to a certain point with it, and there you have stayed
Preserving Spirits|P thrift%4 int+1 callfall>mp5 dot%4|There is one in the green bottle. He was a sergeant. He knocks if he wants something
Black Draught of the First Squire|b rage:3 regen:3 then>grow6:atk:3,taunt:1|It was the last thing that he ever gave you. You had held out your cup
engineer
Gibbet on Wheels|s x.8 +6 r4 blunt root.2:1 def_down.2:2|It has a squeak. You have been meaning to leave it as it is
Armour Bolted Straight On|P def+2 hp%3 hurt.12>def_up:1|There was nothing to pad it with. There was nothing to mind
Siege Engine Pulled by the Slain|P company%4 atk%3 kill>sp8|There are forty of them on the one rope, and they do not need any dinner
Ram With a Dead Man's Face|m x2 c6 blunt need:none sp stun.3:1 steel>x1.25 then>!def_down:3|It was a very good likeness. His wife was up on the wall, and she had to go and sit down
# magical_beast
martial
Bowls Him Over|m x1.1 blunt need:none push1 run>x1.15|You were only going for a run. He was a small part of the run
Fur Thick With Mana|P def+1 mdef+3 critted>mp5|There is a crackle to it. It wants combing, and nobody has ever liked to say
Tail Like a Third Opinion|P range+1 atk%2 near.2>next15|It is a good deal longer than he had thought. It has been round the tree
Rolled Up in a Ball, Downhill|m x2.1 c6 a1 blunt need:none stun.2:1 run>x1.2 then>def_up:2|There was a great deal of squeaking. Some of it had been you
ranger
Kicks a Stone at It|r x1.05 r6 blunt need:none stun.08:1 crit6|You did it with the back ones. You had been looking the other way
Two Hundred Years of This Wood|P acc+3 eva+2 mp%3|There is not a tree in it that you have not scratched yourself on
Ears Like Two Barn Doors|P first+1 crit+3 dodge>next15|There is somebody down by the stream. He has just said, what big ears it is supposed to have
Whips the Air, Cuts the Wood|m x1.9 r5 slash need:none crit12 bleed.4:2 clean>x1.15|You had only given it a flick. There are eleven trees, over there, thinking about it
knight
Sits Down in the Way|m x1.05 blunt need:none @def_up:1 slow.25:1|There is no getting round you. You have had a very large breakfast
Barding With a Bell On|P when:armoured def+2 mdef+2 step.25>!mark:2|It was a present. You go ting
Loyal Unto Dinner|P mate.25>def_up:1,next12 hp%2|You would give your life for him. You would like to have it noted that you were hungry at the time
Mountain of Fur|p a2 def_up:3 ward_cold:3 then>&hp4,taunt:1|They can all get in behind it. One or two of them have gone to sleep
warrior
Both Paws, From a Height|m x1.4 blunt need:none def_down.25:2 hale>x1.1|You stood right up. He had thought that you were already standing up
Sulks, Then Mauls|P atk%4 critted>rage:1 hp%2|He had called you a hamster, or something of the sort
Big Enough to Be Believed|P hp%5 big%4 kill>!fear:1|There were stories. You had put about most of them yourself
King of This Bit of Forest|m x2.2 a1 slash need:none bleed.4:3 alone>x1.2 then>!fear.25:1|It goes from the river, to that oak, to the place with the mushrooms. He was three steps inside of it
swordsman
Claw Drawn From the Sheath|m x1.3 slash need:none crit8 open>x1.15|They go in, and they come out. You did not know that not everybody's did
Sharpened on a Standing Stone|P crit+3 ign%4 mdef+1|It is a very old one. There were some people used to come and dance round it, until you had got it down to about so high
Eyes That Shine When You Look|P crit+2 night%5 dodge>next20|There were two of them, green, just at the end of the lamp. They have gone out
Nine Lines on the Bark|m x.75 *3 slash need:none bleed.45:3 crit12 kill>mp8|It is a sort of signature. He was standing in front of the tree
lancer
Leap Out of the Bracken|m x1.2 c5 slash need:none crit6 open>x1.2|It had been a very quiet bit of bracken
Tail Snakes Past the Shield|P range+1 ign%4 miss.5>next15|He was well covered from the front. It had come up over the top, and looked
Long Bounds|P move+1 moved4>eva_up:1 mdef+1|You are only touching the ground out of politeness
Falls Out of a Very Large Tree|m x2 r5 behind blunt need:none stun.3:1 clean>x1.15 then>!slow:1|You had got up there after an egg. You had been up there since Tuesday, thinking about how to get down
thief
Cheek Pouches|m x1.05 slash need:none steal kill>hp5|There is his purse, and there is his lunch, and there is his other glove. You cannot really talk
Nobody Suspects the Bush|P eva+2 hp%2 still>next15|It is rather a round bush. It has rather nice whiskers
Buries It for Later|P gild%3 full>next10 thrift%4|You know just where it is. You know just where about forty of them are, out of the sixty
Gone With the Whole Picnic|m x1.9 slash need:none hit>rob slow.4:2 then>slip4|There was a cloth, with squares on it. There were just the four corners, going away through the trees
arcane
Glows at the Edges|s x.8 +7 r6 arcane mdef_down.2:2 then>mp2|You had not meant to. It gets out, when you are pleased
Mana Pools in the Belly|P mp%6 regen%1 healed%5|It is warm, and it sloshes. You lie on your front, and you hum
Learned It From the Mushrooms|P int+1 matk%4 every4>shield:1|You had only had the one of them. It was very kind, and it knew a great deal
Old Charm of the Wise King|s x1.4 +28 r7 a1 arcane charm.18:1 mdef_down.4:3 late>x1.15 then>mp6|There are eight of them that you know. You have been saving up this one
black
Glares From Under the Root|s x.75 +7 r5 negative fear.12:1 slow.2:2|There is a hole there, and there are two lights in the hole, and it is best to have business somewhere else
Bone Pile, Very Tidy|P matk%4 kill>shield:1 grave%2|There are the big ones on the left. You are rather particular about it
Bad Luck to Kill You|P matk%4 hurt.15>!atk_down:2 mdef+1|There was an old man in the village who used to say so. You had gone to some trouble to be polite to him
Curse of the Trodden Path|s x1.4 +30 r6 l6 negative slow.6:2 fester.4:3 root.2:1 ill>x1.15|They had been told to go round. There is a board, and an arrow
red
Static Off the Fur|m x1.15 lightning mp need:none hit>mp3 crit5|He had only wanted to stroke you. He is sitting down over there
Beast First, Mage Second, Lunch Third|P atk%4 matk%3 kill>mp4,hp2|You do try to keep to it. It has sometimes come out in another order
Whiskers Trailing Sparks|P crit>next12,mp2 matk%3 mdef+1|There is one goes off at the end of each. You can smell something a little bit singed
Comet, but Furry|m x1.9 c7 a1 fire mp need:none burn.5:3 run>x1.15 then>shield:1|There was a light in the sky, over the wood, and it was going aaaah
cleric
Nuzzles It|h x.8 +8 r2 then>~regen:1,~mp5|It is rather wet. It has gone up the sleeve. It does feel better
Warm Side to Lean On|P heal%5 hp%3 near.15>&hp2|There are five of them asleep on it. You have not moved your leg since midnight
Old Soul, Big Heart|P heal%5 matefall>&regen:3 con+1|It goes thump, about once in a minute. You can hear it from outside
Moonlight Through the Fur|h x.65 +18 r5 a2 cleanse night>&hp4 then>&mp6|It comes in at the back of you, and it comes out in front all soft, and it falls on whoever is there
druid
Forest Takes Your Side|s x.8 +6 r7 blunt crit6 root>x1.2 slow.2:1|You had said, somebody ought to do something about him. There is a branch has come down
Drinks From the Old Spring|P natk%4 mpregen%1 mp%3|You are not to tell anybody about it. It has got a taste like the inside of a bell
Wise King's Understudy|P natk%4 summon%7 low>def_up:2,regen:2|There is a bigger one of you, in the next wood. You have both agreed not to mention it
All of the Little Ones Come Out|u sum:grove_sprite:3:6 then>&regen:2,&next12|There was a rustle. There was a squirrel, with a stick, looking as if he meant it
seer
Nose in the Wind|s x.75 +7 r7 crit6 mark.25:2 night>x1.15|He had an egg for his breakfast. He is going to have a very bad afternoon
Hibernation Dreams|P mp%5 mdef+2 still>mp3|You had them all in one go, from October to about the end of March. You are still getting round to thinking about them
Remembers Your Great-Grandfather|P matk%4 int+1 study%3|He had come in here with a spear as well. You had thought him a nice man, considering
Moon Caught in the Whiskers|s x1.6 +30 r7 arcane mdef_down.5:3 slow.4:2 night>x1.2 then>mp6|It had come down to have a drink out of the pond. You were lying very still
bard
Chitters Crossly|s x.8 +7 r6 sonic crit6 atk_down.2:2|It is all one word. It is about his mother
Thumps the Hollow Log|P pres%4 still>&next8 first+1|It says, this is my log. It does say it rather well
Squeak Nobody Dares Laugh At|P pres%5 low>!fear:2 mdef+1|It was a good deal higher than they had expected. They are all looking at their boots
Song of the Uncut Wood|p a4 regen:3 mdef_up:3 then>&cleanse,&hp5|It has no people in it at all. You put in a verse for them, at the end, so as not to be rude
engineer
Gnaws It Into Shape|m x1.15 pierce need:none sp def_down.25:2 crit5|You have to be always at something, or they grow
Turns the Wheel by Running|P mpregen%1 move+1 moved3>sp4|You had only got in to have a look at it. It is powering most of the street
Nest of Useful Things|P thrift%5 cast4>free gild%2|There is some wire, and there is a clock, and there is the front half of a boat
Snare for Something Your Own Size|s x1.4 +32 r5 a1 blunt root.5:1 slow.5:2 clean>x1.15 then>shield:1|You had known just what to put in it. You had to be stopped from going in after it yourself
`;
