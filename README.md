# personal_projects

Sixteen pages. Each one is a single HTML file with no build step and no dependencies, apart
from a small QR code script in Midnight Clocktower. Open any of them in a browser. Only five
talk to the network: the Hügelland leaderboard, Spartan Brawl and Burger Barons when you play
them online, Midnight Clocktower, and Practica con Zach, which reads and adds shared words.

Every page lives at the root, with its icons and images beside it, so each one has a short
address. For a while each project had its own folder; those folder addresses are now small
redirect pages, so links shared in that time still land in the right place. A `source/` folder
holds working files, such as class handouts, and is kept out of git.

The index lists twelve of the pages. Manor, Isabella y el Toro, Two Marker Studio and Metro City
are still here and still work, but are not linked from it.

## fall.html

Five small games for a phone, all but one played with one thumb. The page is a full-screen app
shell: a home list, a settings screen and one canvas the games draw into. Nothing leaves
the browser. Best scores and settings live in localStorage.

There are almost no instructions anywhere on the page, on purpose. A game names itself,
gives you a Start button and then gets out of the way. Working out that the low fish
splash first, or that the driver keeps rolling, is the game.

Steering is one setting shared by every game. **Drag** moves whatever you are steering by
the distance your thumb travels, so your thumb never has to cover the thing you are
watching. **Buttons** puts two pads at the bottom, and they swap sides for left-handers.
**Tilt** reads `deviceorientation`, with a sensitivity choice and a recentre button that
makes however you are holding the phone count as straight ahead. iOS needs motion access,
so there is a button in settings that asks for it.

### Dino Fall

Blocks drop out of a dusk sky and you dodge along the ground. They fall faster and closer
together the longer you last. The score is the number of seconds you stay on your feet.

Four things fall that are not blocks, and they are the only colour in the game apart from
the sky. A **clay diamond** shields one hit. A **green dino** shrinks you to just over half
size for eight seconds, and a small dino is a fast one. A **blue hourglass** drops the sky
to 42% speed for five and a half seconds — you keep your own speed, which is the whole
point of it. An **amber bomb** clears every block on screen and whites out the frame.

Under the score, the two timed pickups get a countdown bar. The shield gets a small
diamond instead — it runs until something hits you, so a draining bar would be a lie.

It started as an easter egg in a page margin, moved with the arrow keys, and had only the
shield. This version is built for a screen you hold.

### Fish Fall

Five casts. Tap to drop the line.

Going down, the first thing you touch stops the descent and starts the reel, so a deep
cast means threading past every fish in the shallows. Coming back up, you hook everything
you can reach.

There is no end to the line. What stops you is the water: five animals per 100 m at the
top, twenty-eight per 100 m near the floor, and they grow as they thin the space between
them. The line also speeds up as it drops, so a deep cast is not a long wait. The sea
floor is at 900 m and is there for completeness — a good run reaches about 180 m, and 390 m
is a very good one. The animals get rarer and worth more the deeper you go: sardines and
perch near the top, tuna and jellyfish in the middle, squid, anglerfish and gulper eels in
the dark.

At the surface the whole catch is thrown clear of the water and falls back into it in slow
motion, scattered across the sky. Tap a fish and the fisherman shoots it for its points.
Anything that reaches the water again is gone.

There is no clock on screen because there does not need to be one. How high a fish is *is*
how long you have. The low ones splash first, so those are the ones to shoot first, and
you can read the whole queue at a glance. Shooting lowest-first instead of at random is
worth about 22% more points at a fast tap rate.

Everything is drawn from shapes on a canvas — no images, no sprite sheets. The water and
the sky carry all the colour. Every animal, the boat and the fisherman are solid ink
silhouettes, so you tell a sardine from a gulper eel by its shape, the way you tell the
blocks apart in Dino Fall. The only other colour is the gold on an anglerfish lure, a shot
and the points it pays.

Which means the water can never go black, or the silhouettes in it would disappear. It
bottoms out at a deep blue instead, and the dark of the deep comes from a vignette closing
in at the edges.

### Golf Fall

One island of course hanging in the sky: a hub with five arms reaching out of it and a cup
on the head of each, in no order. You keep playing from wherever the last ball dropped, so
which cup you take next, and in what order, is most of the game. Some arms are cut through
part way along, so getting out to the head is a carry.

The cups sit 20 to 27 units from the tee and up to 49 apart, which is more than one drive.

Drag back off the ball and let go, the way you would pull a catapult. Drag anywhere else
to turn the course, pinch to zoom. Turning is not decoration — the shot arc is drawn in
world space, so from behind the ball it collapses into a line and from the side you can
see exactly how high the ball goes and what it clears. The round opens zoomed out far
enough to plan a route across the whole island.

The camera sits on the ball and leans toward the cups you have left, but only by
what that lean is worth on the screen — so zooming in walks it back onto the
ball, and the course turns about the ball instead of about a point beside it.
Under all of that the ball is held inside a box on the screen, so no amount of
spinning and pinching can put it in a corner.

**The clubs**, measured on flat ground from a good lie:

| | carry | roll | total | apex | hang |
|---|---|---|---|---|---|
| **Driver** | 25.9 | 7.2 | 33.0 | 5.2 | 2.2s |
| **Wedge** | 11.1 | 1.3 | 12.4 | 4.5 | 2.1s |
| **Putter** | — | 13.8 | 13.8 | 0 | — |

A shot hangs for over two seconds and takes four to finish. That is on purpose.
Gravity is a quarter of what it was and the clubs are half as quick, which
leaves every distance exactly where it was and gives you time to watch the ball
instead of the number. It bounces three or four times and runs out about a third
of its carry, the way a ball does.

**The lie decides which one is any use.** Same club, same power, different
ground:

| | driver | wedge | putter |
|---|---|---|---|
| fairway | 33.0 | 12.4 | 2.4 |
| green | 27.7 | 11.5 | **13.8** |
| rough | 12.1 | 9.2 | 0.5 |
| sand | 3.0 | **9.8** | 0.1 |

Sand is a wedge shot and nothing else. Rough costs a driver two thirds of its
length. The putter is a green club: it rolls 13.8 on a green, 2.4 on fairway and
nowhere at all out of sand.

**The cup is a hole, not a target.** The ball has to fall its own depth in the
time it takes to cross the opening, and that one rule does the rest. Straight
through the middle is the longest crossing, so it takes the most pace — up to
2.39 units a second. Clip the edge and the crossing is short, so only a crawl
stays down. A shade too quick and the ball rides the lip, comes out the side and
loses two thirds of its pace. Quicker again and it crosses, dips, and leaves
14% of its pace in the hole on the way over.

From two units that is a quarter of the power range, from four units a fifth,
from nine a little over a tenth. The putter asks for nearly twice the drag of
the other clubs for the same power, so on the screen the window is about twice
as wide as those numbers suggest — a putt is decided by a fraction of a pull,
and it is worth having the room to find it. Holing out from across the course is
still close to luck: a driver aimed at a cup 21 units away went in 61 times in
2400.

**The aim line runs the real physics to the point the ball stops.** Dashed while
it is in the air, solid once it is running, a faint ring where it first touches
down and a bright one where it comes to rest. That ring goes gold when the shot
holes. Nothing about the shot is hidden and nothing about it is random, so a
missed putt is a misread, not bad luck.

**Height is the colour.** Low ground is grass, high ground is bare dirt, and
there is one band between them rather than a long gradient, so a rise is a
different colour and not a slightly different one. Every wall is earth with a
sunlit lip along the top. Height is worth a quarter more on screen than it used
to be.

One step of terrain is ground and anything more is a face. A ball flies over a
step and lands on it, and rolls up it by trading pace for height; a ball that
meets a face hits it, in the air or on the ground. So a lie tucked under a ledge
is still playable with a lofted club, and no hollow on the island is walled in
on every side — the ground is smoothed until each one has a way out. Bunkers are
levelled at the low point of the ground they sit in with their lips cut back to
one step, and they are kept off the green and off the flat collar round it. Sand
you cannot be played out of is not a hazard, it is a dead end.

A bot that plans each shot the way the aim line lets you plan it goes round in
10.9 shots, and finished all 16 rounds it was given.

It runs on a fixed 120 Hz step and the aim preview runs the same physics on the
same step, so the line you are shown is the line the ball takes — exactly, on
any frame rate.

### Ski Fall

Straight down a mountain that never ends. Steer left and right. The score is how
far you get.

You are looking down at the slope from behind your own skis. Down the mountain
is down the screen, so the snow scrolls up, your tracks run away uphill behind
you, and everything in front of you comes in at the bottom edge and rises to
meet you out of the haze. There is no horizon, on purpose: a ridge of peaks
across the top would put the summit in front of you and make the whole thing
read as a climb.

The trees come at you in ranks with one gap in each, and the gap narrows the
longer you last. Between the ranks there are loose trees and rocks to pick your
way through.

**It gets faster as you go.** Half again as fast by 200 m and near enough double
by 430 m, and the ranks close up behind it. A run ends because the mountain got
quick, not because it was ever going to be the same speed twice.

Everything that pays, pays in speed. Thread a tree close enough to hear it and
you get a push. Take one of the ramps and you fly, over anything in the way, and
the landing gives you another push. Speed is the score, so speed is what you
want, and speed is also what brings the next rank of trees on sooner. Nothing on
the screen says any of this. The number climbing faster after a near miss says
it.

A skier cuts across the hill about as fast as they are going down it, so the
sideways move is capped against the speed and not against the screen. Going
faster does not make you nimbler.

A bot that steers for the widest opening gets about 180 m and has reached 570.
Mashing the controls gets about 60.

### Frisbee Fall

Disc golf in first person, in a 3D park. Six holes, par 23, and none of them can be
reached in one throw. You stay where you threw from and turn to watch the disc go,
zooming in as it gets further away. When it stops, the view fades and you are standing
where it landed, facing the basket.

The park is drawn with WebGL by a small renderer inside the page, since the page has no
dependencies: one shader, vertex colours, a sun, and haze that fades the far trees into
the sky. Trees, the basket, the cars and the disc are low-poly shapes built when a hole
loads. A disc 80 m away is smaller than a pixel, so the flight also gets a trail, a dot
and a shadow on the ground, drawn on the 2D canvas over the 3D one.

**The throw** takes three things:

- **Angle**: the pad in the corner. Drag up and down for the launch angle, and left and
  right to lean the disc onto hyzer or anhyzer. The disc in your hand leans with it.
  Double tap the pad to go back to flat.
- **Power**: hold the disc button and pull down. Let go to throw.
- **Spin**: while you hold the button, swipe left or right with a second finger. Right
  is clockwise, a right-handed backhand. Left is anticlockwise, a forehand. With a mouse,
  flick sideways across the button first, then pull. Spin goes back to nothing after
  every throw.

Drag anywhere else to look around and aim. Hold a finger down during a flight to watch
it at triple speed. On a keyboard: arrows aim, W and S set the angle, Q and E the lean,
Z and X the spin, and holding space builds power until you let go.

**The flight is a model, not a canned curve.** The disc is a wing: lift and drag both
depend on the angle of attack. The air also gives it a pitching moment. On a spinning
disc a pitching moment does not pitch it. It rolls it, the way a top leans, at a rate of
moment ÷ (inertia × spin). Fast and nose-down early in a flight, a driver rolls a little
away from the hand: that is the turn. Slow and nose-up at the end, it rolls hard the
other way: that is the fade. Wind is real wind, so a headwind makes a disc turn more.

Spin is what stops it rolling, so it matters:

| driver, full power, 10°, flat | distance | ends up |
|---|---|---|
| full spin | 111 m | an S: out right, back to the middle |
| 40% spin | 63 m | rolls over early and drops |
| full spin, 20° hyzer | 92 m | 24 m left |
| full spin, 20° anhyzer | 69 m | 16 m right |

| full power, full spin | distance |
|---|---|
| **Driver** | 111 m |
| **Mid** | 72 m |
| **Putter** | 39 m |

The disc picks itself when you arrive at a new spot (putter inside 22 m, mid inside
60 m), and the bar at the bottom changes it.

**What it lands on.** Fairway and the circle round the basket let it skid on. Rough
grabs it. Sand stops it dead, and throwing out of sand costs a third of your power
(rough costs a tenth). A disc that lands on its edge with pace rolls, curving the way it
leans. Water and roads are out of bounds: one penalty throw, played from the last place
the disc was over playable ground. Trunks are solid. A crown is a gamble: each metre
inside one is a chance of a branch, which takes most of the pace and knocks it off line.
The cars on the roads are solid too, and they honk.

**The basket catches what reaches the chains.** A disc that arrives between the tray
and the top band is caught if it is not going too hard. Square on, the chains hold up
to 16 m/s. That limit falls toward the edge of the chains, so a fast disc that clips
them goes straight through. The pole, the tray and the band all knock it away.

| hole | | par | length |
|---|---|---|---|
| 1 | Meadow | 3 | 108 m, open, one bunker |
| 2 | The Pond | 4 | 172 m, a pond across the middle, room on the left |
| 3 | Crossing | 4 | 198 m, a road with traffic at 110 m, two bunkers by the basket |
| 4 | The Tunnel | 4 | 172 m, a dogleg right through thick woods |
| 5 | Long Water | 5 | 277 m, a long lake down the right, a road near the end |
| 6 | Island | 3 | 90 m, a basket on an island, with a causeway round the left |

The tees stand on a rise, as they often do, so the water and the road ahead look like
water and road and not like a line on the horizon. The course is the same every round,
and so is the wind on each hole, so the best score means something.

A bot that tries every disc, power and line before each throw goes round in 17.

## zombie-pileup.html

A puzzle prototype with one demo level. You lead a small pack of zombies through a ruined
hospital. Survivors hide in a sealed panic room. Break in as fast as you can. It plays the same
on a phone and on a keyboard.

You move and jump yourself. Your zombies follow you, and you give them five orders:

| Order | Key | What the zombies do |
|---|---|---|
| CALL | Q | All come to you. Sleeping zombies wake. A pile climbs up after you |
| PILE | E | Build stairs up the wall or ledge in front of you |
| THROW | F, hold then let go | You grab the nearest zombie. The aim swings while you hold |
| DIG | G | Dig the brown dirt under you or in front of you. Up to four dig, and more dig faster |
| STOMP | S | All jump with you. Cracked floor breaks if enough of you land on it |

Move with A / D or the arrow keys. Jump with Space. R restarts and M shows the whole map. On a
touch screen the same orders are buttons, with move and jump buttons beside them.

**The numbers are the puzzle.** A two-tile wall costs 1 zombie, three tiles cost 3, four tiles
cost 6. A badge shows the cost of the climb in front of you. Each cracked slab shows the weight it
needs, and you count as one. A thrown zombie stays where it lands until you call it. Glass breaks
with one throw and boards with two.

**The demo level.** You start with 4 zombies. Three more sleep in the morgue under the lobby, and
three sit behind glass in the quarantine cell. You need 6 to climb out of the lobby and a weight
of 8 to break into the panic room, so you must find at least one of the two groups. Your best time
is saved in `localStorage` under `zombie-pileup-demo`.

**How it works.** The level is a tile grid, 48 px per tile. Every body is a box with simple
platform physics. A zombie in a pile becomes a solid tile, so you and the others can walk on it.
All art is drawn in code and the sounds come from WebAudio. The script also loads in Node, which
is how a scripted playthrough tests both routes through the level.

`zombie-pileup-v1.html` is the first version, a side-scrolling chase with a horde of hundreds. It
is kept for reference and no page links to it.

## burger-barons.html

A fan-made take on the board game Food Chain Magnate, for 2 to 5 players. You run a 1950s
restaurant chain: hire people, advertise to make the town hungry, then feed it. Play the
computer, or friends online. The map and the art are new. The rules follow the rulebook.

**The front page is a game box.** It sits closed on a checked tablecloth. Click the lid and it
lifts, slides off and lies beside the box, while the view moves in over the open box. It is
the same box the whole time: only CSS classes change, so nothing cuts. A click on the lid puts
it back by the same path. Inside, each well of the insert holds one thing to pick up: the
rulebook, a hand of cards for a practice game, map tiles and money for a real game, and a
postcard for playing friends online. A saved game shows as a bookmark. The title, the banner
words and the seal on the lid are type laid over the picture, so they stay sharp.

**Things arrive the way real ones would.** Pick something up and the box slides away while a
paper placemat is laid down. The name tag is stuck on, pawns drop into their seats, and the
rule cards are dealt from off the table. When a game starts, the board comes down folded and
its right half flaps open, the player chips are set down, and the side panel slides in. A
person you hire is dealt into your hand, and one you train flips over. Help, dinnertime and the
final scores slide in like paper; dinnertime is a guest check. A redraw part-way through the
opening carries on from where it was, and the computer waits until the table is laid. All of
it switches off for anyone who asks their device for reduced motion.

**Three kinds of game.** *First game* and *Second game* are the rulebook's learning games:
$75 a player in the bank, no reserve cards, no salaries, and the game ends when the bank first
runs dry. The first has no milestones and the second has them. *Full game* is the real thing:
$50 a player, secret reserve cards, $5 salaries, and the bank must break twice.

**A round** has the seven phases of the board game: restructuring, order of business, working
9 to 5, dinnertime, payday, marketing and clean up. All 32 jobs and all 18 milestones are in,
with the card counts, the training paths and the one-per-player jobs taken from the card list
and the chart on page 5 of the rulebook.

**The Coach.** With tips on, a box explains the step you are on and suggests one move, with a
gold mark on the map where it matters. The suggestion is the move the computer would make in
your seat. One button takes it. Tips are on by default and the choice is remembered. Under the
suggestion it lists plain facts about the town: which houses you are the best deal for, which
prefer a rival and by how much, and what a house wants that you cannot supply.

**Relaxed and Sharp rivals.** The Coach and the computer share one brain, so following every
tip against Sharp rivals is a mirror match: over 60 games the Coach's seat won about as often
as chance. Relaxed rivals hire in two rounds of three and train every other round. Against
them the Coach's seat won 60% to 90% of games, depending on the kind of game.

**Help** has five pages: a first game guide with an opening to follow round by round, a
strategy page on how real players win, the rules in plain words with a worked dinnertime example, a chart of every job and what it trains
into, and the milestones.

**The look** borrows the feel of the box and copies none of it: a brick-red starburst, chunky
slanted headings over a serif text face, black name bands on pastel cards, and food and drink
drawn as flat painted-wood shapes.

**The card pictures** are in `barons-art/`, one for each job and one for the CEO, named by the
job's key in the `EMP` table. They are 1950s-style ink drawings on white, made with an image
generator from a shared style brief, so they are ours to publish. The page lays each one over
the card's department color with a multiply blend, which turns the white paper into that
color. The files there are 420 pixels wide. The full-size originals are in
`source/barons-art/`, out of git.

Three more pictures came from the same generator. `barons-art/box.jpg` is the lid of the box. The
mascot, a burger in a top hat, is the tab icon (`burger-barons-icon-180.png` and `-512.png`)
and sits beside the name in the game. `barons-art/winner.jpg` is on the final scores.
`burger-barons-card.jpg` is the link preview: the box art with the title burst beside it, drawn
in the browser at 1200 x 675 and saved as a screenshot.

**The engine** is one block of plain JavaScript with no drawing and no network in it. The
whole game is one JSON object. `act(G, player, move)` either changes it or returns the reason
it refused. A solo game, an online host and the tests all call the same function.

**The computer** plays by rules of thumb. It advertises near its own restaurants, makes what
the houses want, hires what it lacks, and trains someone only when a dry run of dinnertime
says the salary is well under its income. It hires errand boys for drinks its drivers cannot
reach; without that, a town could fill with demand nobody could serve and the game never ended.

**Online.** One player creates a game and gets a four-letter code and a link. The host's
browser runs the game. A guest sends each move to the host, and the host sends back only what
that guest may see, so secret picks stay secret. Moves are rare, so everything rides on the
Supabase Realtime broadcast channel that Spartan Brawl uses for its handshake. There is no
WebRTC here. A guest asks again every four seconds, so a lost message heals itself. If a
guest leaves, the computer takes the seat. If the host leaves, the game ends.

A solo game saves itself in localStorage after every move.

**Where it differs from the box**

- The map tiles are new. Each is 5 x 5 and roads leave through the middle of a side.
- Every billboard, mailbox and radio takes one square.
- A driver takes drinks from every source beside a road in range of one restaurant. There is
  no route to trace, so a driver can collect in two directions at once.
- You may do your actions in any order within your turn.
- The game picks the entrance side of a restaurant, and nobody may pass on the first one.
- A freezer keeps the first ten items; you do not choose which.
- A milestone never runs out of cards.

Tested with 150 computer-only games across the three kinds of game and 2 to 5 players, which
all ran to the end with no refused move, and with screenshots from headless Chrome. Nothing
has been clicked in a live browser by the author, and online play has not been tested between
two real machines yet.

## clocktower.html

**Midnight Clocktower** is a fan-made kit for playing *Blood on the Clocktower* in one room,
for 5 to 20 people. Each person uses their phone in place of a token. The Storyteller's
phone is the Grimoire. The game itself still happens out loud: people talk, lie, point and
whisper in corners. The phones hold the secrets and do the bookkeeping.

**Characters.** It has the three editions in the base game: Trouble Brewing (22 characters),
Bad Moon Rising (25) and Sects & Violets (25), and their 15 Travellers. A fourth choice puts all
three on one sheet. The ability text is in plain words of our own, checked one by one against
the official characters, with jargon such as "night\*" and "registers as" spelled out. The night
order comes from the official master order. The setup table runs from 5 to 15 players, and Travellers take a town
up to 20.

**Joining.** The Storyteller opens a town and gets a four-letter code. Everyone else goes to
the page, types a name and the code, or scans the QR code on the Storyteller's screen. The QR
code opens the page with the code filled in, and a tap shows it full screen for the room. It
comes from the small qrcode-generator script on cdnjs; without it, the page shows the code
only. Someone without a phone can be added by name, and the
Storyteller tells them things in person. A big screen can join to watch: it shows the town
square and the votes, and no secrets.

**Setup.** The Storyteller puts names in seat order and chooses a story. They fill the bag by
hand or press Random, which always makes a legal bag, Baron, Godfather, Fang Gu and
Vigormortis included. Dealing gives the Drunk a Townsfolk to believe in, gives the Lunatic a
Demon, picks three bluffs and a red herring. All of it can be changed before the first night.

**The night** is a list of the characters that wake tonight, in order. Each step says what to
do. *Wake on their phone* puts a question on that player's phone, such as "Choose a player to
poison". Their answer comes back to the Grimoire. The Storyteller then picks players,
characters, a number or yes/no and sends it. A blue box shows the true answer for the
Empath, Chef, Washerwoman, Fortune Teller, Undertaker, Clockmaker, Oracle, Flowergirl, Town
Crier and others, with a warning if the player is drunk or poisoned. Minion and Demon info go
out with one button each. At dawn, every phone shows who died.

**The day.** The Storyteller can start a talk timer. A player can nominate from their phone,
or the Storyteller enters it. In a vote, a clock hand goes round the circle from the seat
after the nominee. Each player raises a hand on their phone, and it locks when the hand
passes. Dead players spend their ghost vote. The Storyteller can raise hands for people
without phones and adjust the count for a Bureaucrat or a Thief. The page tracks the block,
ties, and who voted and nominated, which the Flowergirl and the Town Crier need.

**The first game guide** is on by default, and the Storyteller can turn it off in the lobby or
the menu. It tells the Storyteller what to do now, step by step, at every stage: gathering,
the bag, the deal, each night step, dawn, the talk, nominations, the vote and the end. It
gives lines to read out loud, starting with a one-minute welcome that explains the game. It
knows who has a phone, who is drunk or poisoned, and whether a step needs a choice, an answer
or both. Players see help too: their team's goal with their character, what happens at night,
what to do by day, and how the vote works. While they wait, the rules are open in front of them.

**Players' phones** show the town square, their character (tap to see, so a neighbour can't),
everything they have been told, a whisper box to the Storyteller, private notes and guesses,
and the character sheet. At night the phone goes dark until the Storyteller wakes them.

**Secrets stay secret.** Like Burger Barons, the Storyteller's browser hosts the game over the
same Supabase Realtime broadcast channel, and needs no new backend. Every message crosses one
open channel, so each phone makes an ECDH key pair and agrees an AES key with the host. A
player's character, night info and answers are encrypted for that phone alone. Someone with
the developer tools open sees only noise. Messages from a player are encrypted too, so nobody
can vote or answer in another player's name.

**Staying connected.** Phones drop their socket when the screen sleeps. The channel reconnects
by itself, and a player asks for fresh state every four seconds and whenever the page comes
back into view. The Storyteller's screen asks to stay awake. The whole game saves on the
Storyteller's phone after every change, so a reload offers *Resume*. Players' phones rejoin
on their own. `?who=name` in the address gives a tab its own identity, for testing several
players on one computer.

**Spooky.** Fog drifts, the edges flicker like candlelight, bats cross now and then, and a moon
rises at night. The Storyteller's phone plays music made live with Web Audio, so there are no
sound files: at night a low drone, wind, a slow music box in A minor and the odd owl; by day an
organ drifting through minor chords and a crow. A bell tolls at dusk, at dawn and at each
death. The clock hand ticks during a vote, a dissonant sting marks an execution, and the menu
has a bell, thunder and a shriek for the Storyteller's own use.

**The art** is emoji on parchment tokens, with a ring in the team's color. The tab icon is
`clocktower-icon.svg`, drawn by hand, and `clocktower-icon-180.png` is that icon drawn in
headless Chrome.

Tested in Chrome with a Storyteller tab and three player tabs on the real channel: joining,
encrypted deals, a Poisoner and a Fortune Teller answering from their phones, Minion and
Demon info, a dawn death, a nomination from a phone, a clock vote with a ghost vote, an
execution, the win and the reveal, and reloads on both sides. Every Storyteller screen and
night step for all three editions draws without error. It has not been played with a real
group, or on iPhones and Android phones yet.

A second round tested the guide, the QR code and the new wording in the same way: the guide on
every screen on both sides, turning it off, the QR code read back with the browser's own barcode
reader, joining from the QR link, and every night step on nights 1 and 2 for all four choices at
7 and 13 players with no errors.

## spartan-brawl.html

A retro platform brawler in the spirit of old Halo multiplayer and Smash Bros. Play against CPUs
on one computer, or online with up to three friends.

Up to four spartans fight. W A S D or the arrow keys move and jump; J shoots, K is melee, L is the shield and U
throws a grenade. The lobby shows the keys and the special moves as pictures, not text.
Each player picks an armor color, or each team does in 2 v 2. A match is either 5 lives each,
last one standing, or most kills in three minutes with sudden death on a tie. If every person in a
lives match is out, it ends there rather than leave you watching CPUs: the side with the most
lives left wins. The map is one of
six, or random. The lobby picks it with one card, stepped through with ◀ and ▶, that shows a small
picture of the layout and whether the map is small or large.

- **Canyon**: a desert gulch under a Halo ring, with cliffs at both ends.
- **Ring Station** (small): two islands and a raised middle in orbit, all joined, with two short
  tiers above. Built for close fights.
- **Frostbite**: a snowy base with a bunker in the middle and towers at the sides.
- **Magma Forge**: basalt islands over a lava sea, all reds and oranges, with embers rising.
  A small pillar on the central floor gives cover.
- **Deep Lab**: an undersea station in teals and blues, with bubbles rising. A solid lab deck
  in the middle has to be gone around, not jumped through, and a shallow trench runs under it.
- **Rooftop** (small): a night-city roof in purples and neon pink, in the rain. Two AC units give
  cover, a billboard ledge and a water tower stand above, and the street is a long way down.

In Sword fight, Random picks only the small maps. CPU sword fights there take about a minute,
against two on a large map, and nearly every life ends in a knock-off.

**The camera** follows the fight and zooms out as the players spread apart. The maps are about
twice the width of the screen, with four or five levels of platforms. Behind them, four or five
layers of scenery scroll at different speeds, and one layer passes in front.

**Moves.** Gravity is low and acceleration is fast, so the jumps are big and floaty but you stop
and turn at once.

| Input | Move |
|---|---|
| Jump, then jump | Double jump |
| Jump, then jump again fast | Spin jump. It is a bonus: the double jump still follows |
| After the double jump, jump and hold | Jetpack: about 0.8 s of thrust, refilled when you land |
| Forward, forward | Slide: low enough to duck a shot, and it knocks down anyone in the way |
| Hold J, then W or S | Aim 45° up or down. While J is held, W and S aim instead of jumping and crouching |
| Down, down | Drop through a thin platform |
| Down in the air | Fall fast |
| Crouch on a weapon | Swap your weapon for it |

Both double taps need the second tap within a quarter of a second. A slower second jump is a
plain double jump. The full chain is jump, spin, double jump, jetpack: about 300 px straight up. The spin jump is the fast way up to a high platform and the weapon on it. Spins, slides and
the jetpack leave smoke in the player's color. A slide into a jump keeps the slide's speed.

**Health and knockback.** Every spartan has 100 health. You lose a life at 0, or when you are
knocked off the map. Knockback grows as health falls. The jetpack saves you from a medium hit;
a big hit at low health still takes you out.

**The shield** works like the shield in Smash, on the ground or in the air, and you can walk at
60% speed with it up. It blocks everything except a charged plasma shot. A blocked melee or sword
swing bounces the attacker back. It survives one shotgun blast or sniper round. The shield shrinks
while you hold it. When it runs out it switches off, with no harm to you, and recharges; it comes
back when it is half full, about two seconds later. There is no meter: the bubble itself shrinks.
The jetpack has no meter either.

**Weapons.** Everyone carries an assault rifle: 32 rounds, 128 in reserve, and 10 hits (about
0.9 s of steady fire) to kill. Six pads on each map
drop health (+40), ammo, grenades, a shotgun, a sniper rifle, a plasma pistol or an energy sword. With
only the rifle, you take a weapon by walking over it. To trade one weapon for another, crouch
on it, and your old one stays on the pad. The shotgun kills in one blast inside about 40 px and
fades fast after that. The sniper kills in one hit, and its round crosses a whole map in a fifth of a second. The energy sword swings fast, ten times, and each
hit can send a hurt spartan off the map; only the shield stops it. Plasma pistol shots, tapped or charged, lock onto the
nearest foe and turn hard after them. In the open they always hit. The only way out is to put
solid ground or a platform between you and the shot: plasma is the one shot that thin platforms
stop. A charged shot also switches off a shield.

**Melee and the slide knock you down.** Melee does 20 damage (40 from behind) and throws a foe
about 270 px away. A slide does 10. Either one leaves the target lying flat for 0.8 s after they
land. Mashing any key gets them up sooner, about 0.5 s, and they blink untouchable for a moment as
they rise.

**Weapon sets.** A match is played with one of three:

- **Standard**: everyone carries the assault rifle, and the pads drop everything below.
- **Sword fight**: everyone carries an energy sword that never runs out. The pads drop only
  health and grenades.
- **Shotty snipers**: everyone carries a shotgun with six shells loaded and 18 spare, reloaded
  between. The pads drop sniper rifles, ammo, health and grenades. A sniper you pick up drops you
  back to the shotgun when it is empty.

All three keep grenades.

**Grenades** are a second weapon on their own key, U. You respawn with
two and carry up to four; a grenade pad gives two more, and an ammo box tops you up to two. A
grenade flies in a low arc, bounces, and goes off after 1.5 s. It drops at the feet of an enemy it
hits, so a throw at anyone 20 to 160 px away does 42 to 57 damage. The blast reaches 52 px, throws
everyone in it away from the center, and hurts you at half strength but never a teammate. A shield
takes the whole blast.

**Training** is a practice room with every weapon on a rack and two dummies. Health and rifle
ammo refill, damage numbers show, and each move names itself. Press T to make the dummies stand,
shield, jump, walk or fight.

**A controller works too.** Any controller the browser can read drives your spartan alongside
the keyboard: PlayStation, Xbox, Switch Pro, 8BitDo and most USB pads, on a computer, or over
Bluetooth on a phone or tablet. Every standard controller puts its buttons in the same places, so
one layout fits all; the lobby labels them the way that brand does (✕ on PlayStation is A on Xbox
and B on Switch), and says plainly when it finds no controller. On a PlayStation controller, the left stick or d-pad moves; ✕ jumps, R2 shoots, ○ is
melee, L1 the shield and L2 a grenade; Options opens the menu. Push the stick up or down while shooting to aim at 45°. A
controller has its own jump button, so you can jump while you shoot. When a controller is
connected, the lobby shows a Controller panel: click an action, press a button, and the choice
is saved.

**Music.** Each map has an original chiptune loop, played by synth voices the way an old console
would: a pulse-wave lead, a triangle bass, fast arpeggios and noise drums. Canyon, Ring Station
and Training play *Battle* (A minor, 140 BPM); Frostbite and Deep Lab play *Frozen* (D minor,
112 BPM); Magma Forge plays *Inferno* (E minor, 168 BPM). Each song plays through twice before it
repeats, fuller the second time, and a short jingle plays when a match ends. Music is scheduled
on the audio clock, a fifth of a second ahead, so the beat stays steady when the frame rate
drops. The lobby has a Music on/off button, and M still mutes everything. There are no audio
files: every sound is made in the browser.

**Couch play and menus.** Up to four controllers can play on one computer. A controller that
connects while you are in the lobby takes the first CPU or empty place; any place P2–P4 can also be
set to Controller 1–4 by hand. P1 plays on the keyboard and Controller 1, unless Controller 1 is
given to someone else. The lobby, the menu and the end screen work from a controller too: the
stick or d-pad moves a white highlight, ✕ (A) presses, and on a dropdown steps to the next choice,
○ (B) leaves the menu, and Options starts the match from the lobby. The end screen opens with
Rematch highlighted.

**Its own look when shared.** The page has its own icon, a pixel spartan helmet, its own theme
color, and a link preview made from a real match frame (`spartan-brawl-card.png`), so a shared
link no longer borrows Hügelland's.

**Online.** Up to four players, each on their own computer. Everyone types a name of up to six
letters or numbers before they create or join, and can change it in the lobby. One player presses
Create game and gets a four-letter code and an invite link. Friends join from the Online tab. The host picks the
mode, the rules and the map, and can set empty places to CPU. Each player picks their own color.

The host's browser runs the match. The game logic is plain JavaScript with no drawing in it, so
the host runs exactly the code a local game runs. Guests connect straight to the host over WebRTC
data channels. They send the keys they hold 60 times a second, three inputs per packet in case one
is lost. The host sends back the state 30 times a second.

- **Your own spartan** moves the moment you press a key, and your own shots appear at once. The guest runs the same movement code
  on its own spartan, then corrects itself quietly when the host's state arrives, by replaying
  the keys the host has not seen yet. Your own shots and jumps make their sound at once.
- **No key press is lost.** When a guest's keys arrive in a clump, the host catches up by skipping
  only inputs that repeat the next one, never a press. The host never lets snapshots queue up: if
  its upload is busy, it skips a snapshot rather than send an old one late.
- **Every packet carries its match number**, so packets still in flight from the last match are
  ignored after a rematch.
- **Guests see their ping** in the corner of the screen.
- **Everyone else** is drawn 83 ms in the past, between two snapshots, so they move smoothly.
- **If a guest leaves**, a CPU takes over their spartan. If the host leaves, everyone goes back
  to the lobby with a message. A small background timer keeps the match running if the host's
  tab is hidden.

The handshake, matching a code to a host, goes through the Supabase project the Hügelland
leaderboard already uses: a Realtime broadcast channel named after the code, spoken to directly
over a WebSocket with no library. Gameplay never touches Supabase, so it does not use up any
message allowance. There is no relay (TURN) server yet. A friend on a network that blocks direct
connections gets a message saying so.

Tested with a host and a guest in one browser over a real connection: joining takes under a
second. With a fake Texas to New Hampshire link (35 ms each way, ±15 ms of jitter, 2% of packets
lost), the guest's own spartan never needed a correction over 5 px, before or after a rematch.
Snapshots are about 1 KB each, 27 KB a second per guest.

**Balance.** Four CPUs play a 5-life match in about one and a half to three minutes. With the
heavier guns, most lives end in a kill rather than a knock-off.

**CPU skill** has four levels, named after Halo's: Recruit, Normal (the default), Heroic and
Legendary. A CPU reads the game exactly, so the levels give it human limits rather than worse
judgment. It sees everyone else where they were a moment ago: 0.4 s ago on Recruit, 0.23 s on
Normal (about a person's reaction time), 0.12 s on Heroic and not at all on Legendary. Its sense of
height drifts by up to 14, 8, 4 or 0 px, so it sometimes shoots over or under you. It also
shields, throws grenades and fires less often at lower levels. In one-on-one CPU matches, each
level beats each lower one: Legendary beats Normal 28 times in 30.

## hugelland.html

A town-building board game for a phone. It is a jigsaw puzzle: buildings come in odd shapes,
and you fit them onto one map.

Each new town asks for your name. When the game starts, the town takes one of 25 names made from it:
Fort Zach, Mount Zach, Glenzach, Zachville, Zachbury, Zachchester, Zach Creek, New Zachfels and so on.
The leaderboard lists towns, not players, so the name is new each day.

**The map.** Every game has a new map, 9 squares by 12. Water crosses it as a river, a lake
with a creek or two ponds. Woods, ore veins, wild wheat and grazing herds grow on it in
patches. The cattle and sheep wander their patch until something is built on it. You can build
on any square that is not water.

**One building at a time.** The library holds 71 kinds of building (70 until the daily map of 22 September 2026), and each game draws about
20 of them, so no two decks are alike. The draw takes a few kinds from each category: homes,
food, industry, shops, civic buildings and leisure. A town gets up to three of one kind of home,
and no more of anything else than that building usually comes in, which is one for most of them.
When the deck needs more buildings to fill the land, it adds new kinds, not copies. The To come
button shows what this game's deck holds, so you can plan where the next shop or farm will pay off.

A deck has about 24 buildings. A well or a windmill is one square, a cabin is two, a farm is a
2 by 2 square, a church is a plus sign, a racetrack is 2 by 3 and a train station is a straight
line of five. You can see the next building. Drag the building onto the map, press Turn or Flip,
then press Build. Small and simple buildings come early, and big civic buildings come late, so
leave room for them.

**Bridges.** A Bridge (three squares) and a Covered Bridge (four) are the only buildings that can
sit on water. Both ends must be on land. They score for each square on water and for each
building next to them. Any map with water to cross gets one of them early in the deck, so
leave a crossing open.

**Fit them all.** The deck covers 87% of the open land. A building that fits nowhere costs
5 points. Place every building and you get 10 points. The To come button lists what is left,
how many squares it needs and how many squares you have.

**Scoring you can count.** Every building has base points and a few modifiers. Tap the
building in hand, on the map or in the panel, to see them. A cabin is +2 base, +1 for each woods
square on or next to it, +2 for each food building next to it and −2 for each industry building
next to it. The game never works out a score before you build.

A land bonus counts that land both under the building and next to it, so you can build right on
a resource or around it. Next to means sharing a side; corners don't count. Modifiers name a kind
of land or a kind of building, never one particular building, so when a shop turns up, any home
can use it, and most buildings have two or three ways to score. Every building has at least one
land bonus and one neighbour bonus: early buildings score for the land they claim, later
buildings score for the town around them, and a well-placed early building scores twice.

Two more rules reach further. **In town** counts buildings anywhere on the map, so a Granary
scores for every food building. **If no** gives a bonus for keeping something away, so a
Library wants no industry and no leisure building next to it.

Land bonuses are set when you build. If you later build over the woods next to a lumber mill,
the mill keeps its points. Water never runs out: a bridge over it doesn't stop new buildings from
counting it. Neighbour bonuses stay live, so a grocer goes up when you later build a farm next to
it, and small +N numbers rise from any building whose score changed.

While you drag a building, or while its scoring is open, the squares next to it get a dashed
outline. Tap an empty square to see what kind of land it is.

**Celebration.** After each build only the score pops up, big, over the new building. A move
that earns 8 or more turns it green, and 13 or more turns it gold with confetti. Trophies show
as small badges under it:

- Triple, Quadruple and Combo: one neighbour bonus counted 3, 4, or 5 or more times;
- Rich land: one land bonus counting 5 squares or more;
- Jackpot: a move that earns 13 points or more;
- Perfect ground: every square on the land the building wants;
- Good neighbour: three or more buildings next door go up;
- Snug fit: no open land left around it;
- On a roll: three great moves in a row;
- Ouch, Bad neighbours, Spoiler and Wasted land: a score of 0 or less, two or more disliked
  neighbours, neighbours losing 3 points or more, or a building over ore or wheat it can't use.

Tap the score for every building's score, part by part. Tap a building in that list to find it
on the map. The summary at the end lists your trophies and your three best buildings.

**How it looks.** Open land is flat grass, trees, wheat and rock, with a faint outline on every
square you can still use. A building is a raised tile with a shadow and a roof. Some roofs carry
a sign: a star for the sheriff, bars for the jail, a dollar for the bank, a mask for the theater.
Streets appear between buildings, and people walk them. Chimneys and kilns smoke, water shimmers
and ore glints. Everything is drawn with vector shapes on a canvas at the screen's full
resolution. The game saves to localStorage after every move.

**Challenge a friend.** At the end of a game, Challenge a friend opens the phone's share sheet
with a link, or copies the link where there is no share sheet. The link holds the map's seed,
your score and your name. Your friend sees "Zach scored 145 on this map", plays the same land
and the same buildings in the same order, and gets a win or a loss at the end, with a button to
challenge you back. There is no server: the seed builds the same map and deck on any phone. If
a later change to the game changes what a seed builds, the link says it may not match.

**Reviewing buildings.** `hugelland-buildings.html` shows all 55 buildings with their art, category,
shape, era, deck count and scoring card, with a note box on each. It loads the game in a hidden frame and draws
each building with the game's own code, so it always matches. It needs a web server, not a file opened from disk.
Notes stay in the browser, and **Copy notes** puts them on the clipboard.

**The daily map.** One map a day, the same for everyone, seeded from the date in Texas. The day turns over at
midnight Central, not UTC, because that is where the players and the town are. A finished daily town also gets a
page of its local paper: see below.

**The Hügelland Herald.** When a daily town is done, the summary carries a page of the town's newspaper, dated 1922.
Stories are read off the finished town: what ended up beside what, how big the districts grew, what was turned
away. Each story that fits is weighed, the day's own seed picks the wording from a library of headlines, German
Texan surnames and street names, and the photograph is a crop of the board itself.

**Releasing.** Run `python3 tools/bump-build.py` before deploying a change to how maps are dealt or scored. It
stamps the page and `version.txt` with the same time. A page compares the two whenever it comes back into view
and reloads at the next town if it is behind, so a tab left open across a release never plays by an older
library — which would deal a different deck for the same day and be refused by the leaderboard.

**Sharing a town.** A finished daily town shares its date, its score against par, its three goals as ticks and
the headline it earned, with the challenge link under it. A free map shares the map and the score.

**The leaderboard.** Off unless `CLOUD` is filled in, and then the browser sends its moves rather than a score:
a Supabase function replays the town on that day's map, works out the score itself and writes that down. The
rules it plays by are read from the deployed page, so the board cannot drift from the game. See `supabase/`.

**On a phone.** Taps are plain taps, so pressing Turn quickly never zooms the page, and pinch zoom
is off. The name field uses 16px text, because Safari zooms into smaller text fields when they get
focus.

**Balance.** I tested with bots over 40 maps. A bot that weighs points against packing scores
about 167 and fits every building about four games in five. A bot that only packs scores about
126. A bot that only chases points scores about 149 and loses about two buildings. A bot that
plays at random scores about 76. Over 300 decks every deck got a bridge, no building went past
its limit on copies, and the only pairs were wells, mines, farms, lumber mills and windmills.

## mexico-elections.html

A map of Mexican presidential elections, 2000–2024.

Pick an election to see who won the country. Then pick a state on the map to see how it
voted, candidate by candidate and coalition by coalition. Click the sea, or choose *All of
Mexico*, to go back to the national total.

### Data

The vote counts are the state-level presidential results published by the Instituto
Federal Electoral (2000, 2006) and the Instituto Nacional Electoral (2012, 2018, 2024). I
parsed them from the tables in Spanish Wikipedia's *Elecciones federales de México*
articles.

They reconcile with the official national counts. 2018 and 2024 match exactly. 2000, 2006
and 2012 differ only by the out-of-country vote, which is reported on its own and belongs
to no state. The state-winner counts match the record too: Fox 20, Labastida 11 and
Cárdenas 1 in 2000; Calderón 16 to López Obrador 16 in 2006; López Obrador 31 in 2018,
losing only Guanajuato; Sheinbaum 31 in 2024, losing only Aguascalientes.

Two things to know about the numbers.

**How the shares are figured.** Each share is a candidate's portion of the votes cast for
the candidates listed in that election. Annulled ballots and votes for unregistered
candidates stay out of the base. That base exists for all five elections, so the years
compare cleanly. It also runs a little high next to the figures the press quotes, which
divide by every ballot cast: Sheinbaum's 2024 result reads 61.3% here and 59.8% on the
wider base. The wider base is not available per state for 2012.

**Wikipedia's 2012 percentage table.** The 2012 article carries a second table, built on
percentages, that disagrees with its own vote counts in 14 states. That table also
contradicts itself. Some rows fold null ballots into the base, and Veracruz has a typo.
This page uses the vote counts, which reconcile nationally.

The boundaries come from a public-domain Mexico GeoJSON, simplified and drawn on an
equirectangular projection standardised at 23°N.

The chart colours follow party convention, but I ran them through a colourblind
separation check in both light and dark themes. MORENA's dark-mode colour is shifted,
because the obvious crimson sat too close to Movimiento Ciudadano's orange.

## map-trivia.html

Five maps to name from memory: the 32 Mexican states, the 50 US states, 44 European
countries, 54 African countries, and India's 36 states and union territories.

Easy mode gives you four choices. Hard mode makes you type the name. Miss five and you
start over. Each map keeps its own best score in the browser. Pinch to zoom, drag to pan.

## marshal.html

Marshal: Napoleonic battle command, a prototype made for a desktop. You command the Army of
Sauvenne against the computer's Army of the Brandmark. Both are made up, inspired by the armies
of the period. Each side has six infantry brigades (Guard, line and militia), three cavalry
brigades (hussars, chasseurs and cuirassiers) and three batteries of eight guns.

The map is 3 by 2 kilometres and new each battle. It has contours and hill shading, woods,
roads, a river with one bridge and one ford, and three villages to hold. Units are drawn as
blocks: rectangles for infantry battalions, triangles for cavalry squadrons, and circles for
pairs of guns. So a unit's shape shows its size and its formation.

Turns are five minutes long, from 13:00 to nightfall at 19:00. You give orders, then both
armies' orders play out together.

**Controls.** Drag the ground to move the map, and use the wheel to zoom. Click a unit to choose
it, and right-drag a box to choose several. Right-click to give an order; hold Shift and
right-drag to set the way the units face when they arrive.

**Weather, smoke and dusk.** The weather is rolled afresh each time you take the field, and you
learn it only then: clear, overcast, rain or morning
mist. Rain cuts the view and wets the powder, so muskets fire much worse. Mist hides almost
everything until it lifts at about 14:30. Every shot leaves powder smoke that drifts with the
wind (shown bottom right) and thins over a few minutes. Thick smoke hides what is behind it,
and men firing into it hit less. From 18:00 the light goes.

**Difficulty.** Easy, Normal or Hard, on the start screen. Easy makes the enemy fire and fight
a little worse and your army a little steadier; Hard does the reverse. In AI-against-AI tests,
the blue army wins about 73%, 45% and 27% of the time.

**Replay and the battle map.** During a battle, Replay turn plays the last five minutes again.
After a battle, the Battle map shows where every unit went, turn by turn, with a slider and a
Play button. Bursts mark where fights began, and grey crosses where units were lost.

**Music.** Real recordings, all public domain or CC0: U.S. Marine Band, Navy Band and Army
Strings recordings, and the Musopen Symphony's *Eroica*. The music changes with the moment
(menus, placing troops, the battle, victory, defeat), and the ♪ button turns it off. Browsers
play it only after your first click. The files are in `music/`, with credits in
`music/CREDITS.md`.

**Campaign.** Five battles with one army, picked from the start screen. Each side keeps a
roster of twelve units. After a battle, survivors gain experience (a little more if they
won); men lost are replaced by recruits, which waters that experience down; a unit destroyed
or whose guns are taken is raised again green. Before each battle you choose which unit takes
each place in the order of battle (the advance guard, a later column, or a rest). The first
battle is a race for the crossroads and the last is the crossroads. Between them, a win sends
you on the attack (Strike first, Storm the heights) and a loss puts you on the defence (Hold
the bridge, Hold on). The enemy keeps one commander for the whole war. Battles score +2 for a
decisive victory down to −2 for a crushing defeat, and the last counts double. The total
decides the end: unconditional surrender, the enemy asks for terms, you sue for peace, or
total capitulation. If a battle is lost, **Surrender** at the top ends it as a plain defeat (−1, not −2),
and every unit keeps the men it still has. The campaign saves in the browser at the end of every turn.

**Six scenarios.** Pick one on the start screen:

- **The crossroads:** a meeting battle. Both armies come up by road. Break the enemy, or hold
  more village points at nightfall.
- **Hold the bridge:** you defend the village at the south bridge against a larger army that
  comes along the great road and over the bridge. Hold it until nightfall. Help comes in two
  columns.
- **Storm the heights:** the enemy holds a hill and the village below it. You have more men,
  and they have a reserve on the march. Take the village by nightfall.
- **Race for the crossroads:** only scouts start on the field. Every brigade comes by road,
  and the crossroads scores three points an hour.
- **Strike first:** your corps is on the field, and the enemy has only an advance guard. But
  their army comes up all afternoon and ends the larger. Win early, then hold what you took.
- **Hold on:** the same battle from the other side. You start outnumbered three to one. Give
  ground slowly until your columns come up, then strike back.

The start screen says only how to win. **Battle plan** shows your objective and when every
column is due. The **Guide** has one tab for each topic: controls, orders, infantry, cavalry,
artillery, ground, fights, morale, seeing and winning. Each troop tab lists what it is strong
and weak against.

**Enemy generals.** Each battle the enemy has a new commander, who is cautious, bold or
cunning. After an hour of fighting, prisoners tell you which. An attacking general also picks
a plan for the day: straight at the objective, round one side of it, a slow build-up that
waits for every column, or a feint somewhere else first. A defending general pulls back out
of your guns' sight when shelled, sends horse at guns left without a guard, and strikes back
at shaken units near the village. Every general reacts to what it can see. It turns to face
men on its flank, covers its guns from horse, and clears roads its columns will need. A
general who is outnumbered until its army comes up waits on the defensive, then attacks. A
general who came early attacks at once, then holds what it took.

**Cavalry against guns.** Horse that charges a ready battery head on takes heavy canister and
can be thrown back. From the side, or against guns hitched up to move, it overruns them
easily. If friendly troops stand within 250 m, the gunners run to them and the guns fall
silent. The gunners come back once no enemy is within 200 m for a minute. An enemy who
stands over the guns for a minute, with none of their own side near, takes them for good.

**Armies arrive by road.** Each side starts with an advance guard of four units. The rest
come up through the afternoon in three waves. A division takes the great road, another takes
a flank road, and the Guard comes last. One flank road crosses the river at the bridge; the
other runs past the hill. Arrows on the map show where each wave will enter and when. Your
scouts give a rough hour for the enemy's columns. A brigade astride an enemy road, at the
bridge or in a village, can hold a whole division back.

**Fights last.** When a charge or an assault reaches the enemy, only horse into a flank or
the rear settles it at once. Anything else becomes a fight, and a fight goes on until one
side breaks or pulls out. The bar over it is a tug of war: every thirty seconds it moves
toward the side with more weight in the fight. The side being pushed loses heart, faster the
further it is pushed, until its men run. Two even brigades can fight for half an hour. Feed
fresh units in to turn a fight: right-click a friend in a fight to send help straight in.
Horse that comes in on a flank or the rear hits hard and keeps hurting for as long as it
stays there. A unit in a fight is pinned, and only Fall back pulls it out, at a cost. Most
routed units rally once they are clear of the enemy.

**Fog of war.** You see only what your men see. Open ground is seen a kilometre off, and
farther from a height. Woods hide troops until the enemy is close, and villages partly hide
them. Woods, houses and the crest of a hill block the view, and they block fire too: a unit can fire
only along a clear line, so nobody shoots through a wood at troops on the far side. Firing gives a
unit away, and a battery's smoke shows from 1.3 km, as far as any gun reaches. Shot fired uphill
loses up to a quarter of its force. Units hold their facing toward enemies they can see, never
toward ones hidden from them. Where you
last saw an enemy unit, a faint mark stays for half an hour. The computer plays under the same
rules.

**Ground and orders.** Men coming off a bridge or out of a ford attack at about half
strength and suffer more from fire. A unit that stands still for three minutes is *set*,
shown by a green dot. A set unit defends and fires better. The orders:

- **Hold:** stand and fire, and become set.
- **Engage:** close to musket range and trade fire.
- **Assault:** go in with the bayonet, or charge with horse.
- **Fall back:** back away facing the enemy. It is the only way out of a fight.
- **Support:** follow a friend, and go in by itself when that friend's fight turns bad. Infantry that supports a friend in a village or wood waits inside the same cover, and joins the defence from there.
- **Cover:** the unit panel says whether a unit stands in a village, a wood or the open, and whether it is set. Cover counts where the centre of the unit stands.
- **Room in villages:** the crossroads gives cover to three units of foot or guns from each side, and a smaller village to two. The first in get it; the rest stand packed in the lanes with none. Horse gets no cover in a village.
- **Woods:** cover from fire for all, and foot is harder to break there. Horse keeps the cover from fire but gets no help against an assault. Infantry forms square only against horse it can see, so horse that rides out of a wood close by can catch it before it forms.
- **A quiet field:** after 15:00, an enemy general who is losing, with every column up, draws off once half an hour passes with no fighting, and you win. When nothing is happening, **Wait ▸▸** plays turns at full speed until something does.
- **Play a friend:** choose **Online** on the first screen. The host picks the battle and the army, and gets a four-letter room code; the friend joins with it. Only the orders travel. Both browsers start each turn from the same field, give the west's orders and then the east's, and play the same five minutes. After each turn the host sends a checksum, and if the friend's field differs, the host sends its own. Messages go over a Supabase Realtime broadcast channel, as in Burger Barons. A closed page can **Rejoin** from the same browser. **Surrender** at the top gives the battle to your friend. If your orders for the turn are already sent, you surrender when that turn has played.
- **Cautious:** an on-off setting. The unit pulls back by itself when shaken, before it
  breaks.

**Villages.** Walk a unit into a village while no enemy is there, and it is yours. It stays
yours after your men leave, until the enemy does the same. Each village scores a point for
every hour you hold it, and the crossroads scores two. An army breaks when enough of it has
run. If neither army breaks by nightfall, village points and losses decide the winner.

The rules are built around the triangle of the arms:

- **Line** fires hardest, but cavalry rides it down.
- **Column** moves fast and wins with the bayonet, but guns tear it apart.
- **Square** stops any charge and is the best target a battery could want.

Infantry forms square by itself when it sees horse coming. Steadier troops are likelier to do
it in time, and green troops get caught half-formed.

The computer picks the weakest point it can see and masses its guns on it. It pins the rest of
the line with musketry. It waits for its first division before it attacks. It garrisons the
village on your flank road, feeds fresh units into fights it is losing, and pulls out of fights
that are lost. It keeps the Guard back for the moment that decides the battle.

As in Burger Barons, the rules are one block of plain JavaScript with no drawing in it. The
whole battle is one object, and its dice are stored in that object, so a saved battle plays
on exactly as it would have. The computer can play both sides with no page at all, which is
how the pace was tuned. Battles between two computer generals now last about four and a half
hours, with six or so fights each. Before this version they lasted one hour.

## flags.html

Flag Cards: flash cards for the flags of the world, made for a phone. A card shows a flag. Tap
anywhere to see the country's name. Then swipe the card right if you knew it or left if you
didn't, or use the **Got it** and **Missed it** buttons under it; a second tap also counts as
got it. A missed flag comes back five cards later, and keeps coming back until you get it.
The top bar counts the flags still to go and this round's first-try answers, and the end of
a round shows the tally.

Every flag you miss goes on a **Missed** pile, which is kept between visits. A flag leaves the
pile once you get it right, wherever it comes up. When the pile has flags in it, a red
**Missed** chip at the top deals just those, so you can drill the ones you don't know.

The deck holds the 193 UN members plus Vatican City, Palestine and Taiwan, shuffled, and the
other chips narrow it to one region: Africa, the Americas, Asia, Europe or Oceania. The deck,
your place in it and the pile are kept in the browser, so closing the page picks up where you
left off. On a computer, the arrow keys answer and the space bar flips.

The page opens on a title screen: FLAG CARDS in chunky 3D letters, each a flag colour, with
a few flags drifting behind. A tap knocks every letter and flag off the bottom of the screen,
each with its own hop and spin, and the game rises into place. The regions are keys like the
buttons on an old radio: they sink when pressed, and the chosen one stays down with its lamp lit.
The flags sit on a cream card, on a stack of two more.

The flags are the phone's own emoji, built from each country's two-letter code, so the page
has no images and makes no network calls. Windows has no flag emoji and shows the two letters
instead; the page says so when that happens.

## metro_city.html

A transit sim that runs in real time.

Place stations, join them into lines, and run trains. Demand follows a daily curve and
turns around between the morning and evening rush, so a platform fills while you watch and
you add trains to clear it. A block of houses holds 150 people. A tower holds twenty times
that. Density grows along the lines you build, so a well-served city climbs toward a
million people. A neglected one thins out.

There is no score and no way to lose. Pause it, speed it up, and it saves as you go.

## manor.html

A daily game. One run, two or three minutes.

You get an empty blueprint, fourteen steps, and an Antechamber that is sealed. Placing a
room costs a step, and so does walking through the seal at the end. Each step offers three
rooms and you keep one. Rooms have doors, and you can only build where a door already
points, so the shape of what you have built decides what you can build next.

Every room does something, and no two do the same thing. Some pay gems. Some score off
their neighbours, or their row, or the corner they sit in. One of them is worth a lot and
hates company. Working out which rooms are worth taking, and when, is the game.

The seal has a price in gems. Gems are not worth points — they only buy the door. So a run
that chases points never gets in, and a run that only mines gems gets in with an empty
manor. You have to do both, in the right proportion, before the steps run out.

The page carries no instructions on purpose. It shows you the price on the door, what you
hold, and what each room does. The rest is yours to work out, and most of it only becomes
obvious after a few days.

The deck is seeded by the date, so everyone gets the same shuffle and the same three cards
off the top. Each day also leans towards a different kind of room.

Simulated over 50 seeded days: a player who takes the highest-scoring room every time
builds a manor worth 38 and gets in **0%** of the time. A player who works out that gems
are the gate gets in 36% of the time but only scores 21. A player doing both scores 45 and
gets in 68%.

## lineup-card.html

A lineup builder for youth baseball coaches. The chart puts the innings across the top and
the positions down the side, with a bench row for each player who sits. Print it and take it
to the dugout.

Enter the team once. The list is the batting order, and a player moves by dragging the dots
beside their name. A player can be marked out for the day, or kept off the mound, out from
behind the plate or off the bench. **All** and **None** set pitching, catching or the bench for
the whole team at once. Even bench time counts only the players who can sit. A
pasted list works too, in the form `1. #99 Maverick`.

Pick any spot by hand and it turns yellow. **Build lineup** keeps those spots and fills the
rest, so a coach can set the first inning or two and let the tool do the others. **Keep** at
the top of an inning holds the whole inning. Press Build again for a different lineup.

Build follows these rules, in order of weight:

1. Every player plays an infield position in the first four innings. The inning is a setting,
   and so is whether pitcher and catcher count as infield.
2. Nobody sits two innings in a row, and nobody sits twice before everyone sits once.
3. Infield innings spread evenly across the team.
4. No player repeats a position if it can be avoided.

It runs simulated annealing over the open spots. That takes about a tenth of a second. **Check**
lists anything in the lineup that breaks a rule. It runs only when pressed, so setting spots
by hand stays quiet, and the list hides again at the next edit.

There is no backend. The team and the lineup live in the browser's localStorage. **Copy team
link** puts the roster in the URL fragment, so a coach can send the team to a phone or to an
assistant coach. The fragment never reaches the server, and the page removes it from the
address bar once it loads the team.

## isabella-y-el-toro.html

A concept page for a game that is not built yet: a Spanish-learning adventure for kids
aged 8 to 14, planned for RPG Maker MZ. Isabella gets lost in Pamplona during San Fermín,
and a runaway bull chases her through the old town. She calms him with Spanish in battles
where nobody gets hurt, and in the end she learns he was only trying to get out.

The page covers the story, the four acts with sample dialogue and the words each one teaches,
how the encounters work, and the color plan. The city is only yellow, red and black, and green
and blue appear for the first time in the final field. The six scenes are flat SVG mockups at
MZ's screen size, embedded in the page.

The fonts are embedded too, so the page makes no network calls. It is built from a separate
project folder by `tools/build_concept_page.py`, and this file is a copy of its standalone output.

## two-marker.html

A planner for coloring a page with only two markers: a light one for where the light falls
and a dark one for shadow, each laid down in one to four passes for deeper tones. Open a
photo or scan of an uncolored coloring page (or drop or paste one in) and the page shows how
it could be colored, updating as you move the lights.

The page finds the enclosed shapes between the lines. Each light is a **Lamp**, a
**Spotlight** with an aim and a beam width, or a **Sun / window** that shines in from off the
page. The dotted margin around the page is out of frame, so dragging a lamp or spotlight
there lights the page from outside it. A lamp inside the frame can light up the shape it sits
in, like a glowing lampshade. Shapes get a rounded, pillow-like shading, and smaller shapes
cast shadows onto the larger shapes behind them, pointing away from each light.

**Paint regions** lets a shape follow the light, stay in one marker, or stay bare paper. The
legend lists each tone to lay down and how much of the page it covers. **Save reference PNG**
makes a sheet with the colored page and that list, to keep beside the real page while
coloring. Settings and lights stay in localStorage. The image never leaves the browser.

## spanish-vocab.html

Practica con Zach: Spanish vocabulary practice in the style of Quizlet, with Zach as a coach.
The words come from three class lists (High Intermediate 2, Advanced 1 and Advanced 2), about
790 entries in 31 topics. They sit in one plain-text block at the top of the script, one
`Spanish = English` line per word, so adding a word for everyone does not touch the code.

**Adding words.** The Library has an **Add new words** panel. Paste a list with one pair per
line, Spanish first, separated by `=`, a dash or a tab. Spreadsheet rows and Quizlet exports
paste straight in, and a switch handles lists with English first. The panel previews the new
words and skips lines it cannot read and words already in the library. Each list is filed under
a section and topic: an existing one, such as High Intermediate 2 → La familia extendida, or a
new one. Added words go into one shared list on Supabase, so everyone who opens the page gets
them in the same section and topic. Only the browser that added a word can delete it. See
`supabase/README.md`.

**Flashcards.** A card shows a word in English, in Spanish, or a mix of both. Answer by typing,
by speaking (the browser's speech recognition, in Chrome, Edge and Safari; the words appear as
they are heard, and a second tap on the mic checks what it has so far), or by flipping the
card and saying whether you knew it. The card flips to show the answer. A right answer glows
green with a chime; a wrong one shakes. The checker accepts any one of the listed answers,
with or without `el`/`la` or `to`. A missing accent or a one-letter typo still counts, with a
note. A wrong article (`el cocina`) does not. **I was right** overrides the checker. Tap any
Spanish word to hear it read aloud. A right answer marks the word as known on the spot, and a
miss puts it on the practice list. Tap a flipped card to flip it back. In flip-and-self-check
mode, **Got it** or **Missed it** moves straight to the next card.

**Match.** A 4 × 3 grid (3 × 4 on a phone) of six Spanish–English pairs. A 3-2-1 countdown
starts the clock, and each wrong pair adds a second. A pair matched on the first try marks the
word as known; a word in a wrong pair goes on the practice list. The page keeps the ten fastest times
and celebrates a new record.

**After each round** every word gets two buttons: ⭐ keep practicing, or ✓ I know it. Missed
words start on the practice list. **Choose your words** on the home screen lists each section
(High Intermediate 2, Advanced 1, Advanced 2 and any added ones) with its topics; every topic
is on until you turn it off. Words marked as known stay out until **Show all words** is on,
and the **Library** can bring back one word or all of them. A flashcard round is 50 cards, or
every card when the chosen topics hold fewer; **All** takes every card.
Practice-list words and often-missed words come up more often.

**Coach Zach** is a line drawing in the bottom corner. The same drawing, on the page's terracotta,
is the page icon (`zach-icon.svg`, with 180 and 512 px PNGs for phone home screens). He cheers right answers and streaks,
and encourages after a miss, always in Spanish (*¡Buen trabajo!*, *¡Sigue así!*, *¡La próxima
vez lo logras!*). The page is for my wife, so when she does well Zach sometimes turns cheeky
(*¡Las acertaste todas! ¡Muy sexy!*). His hello on the home screen fits the moment: the time of
day, how long since the last round, a streak to keep, or new words waiting, mixed with everyday
lines and an Austin FC *¡Listos Verde!* At the end of a round he gives a line that fits the score, and reads it aloud.

**Progress** tracks accuracy by word type (verbs, nouns, adjectives, phrases), by topic and by
direction, the most-missed words, and three kinds of small slip: missing accents, el/la
mix-ups and typos. Zach turns these into advice in Spanish.

**Sync between devices** (on Progress) keeps scores, marks and match times the same on a phone
and a laptop with no account. Turning it on makes a private code like `k7pm-x2qd-9fhr`; opening
the link, or typing the code under Progress on the other device, links it. Each device merges
the saved copy with its own after every round and when it comes back into view. Without sync,
progress stays in that browser's localStorage.

**Sound** off silences everything: effects, Zach reading his line, and tiles read aloud. The
**Hear it** button still reads a word when pressed.

## ios-town/

A native rebuild of `hugelland.html` in Swift, for the App Store. The rules live in a Swift
package, `FirstTownCore`, with tests that play 60 games against the web version's rules and
require the same maps, decks, moves and scores. The app will add SpriteKit for the board,
SwiftUI for the panels, and Game Center leaderboards with a daily map. See `ios-town/README.md`.

## zachbox/

Zachbox Games: Jackbox-style party games, one shared screen and everyone's phones. The first
is Murder Dinner Party, a bluffing game for 4 to 8 about a murdered dinner host and a killer
who saw nothing. This one is not a single HTML page: it is a small Node app (Express and
Socket.IO) with its own `package.json`, and it needs a server to run. See
[zachbox/README.md](zachbox/README.md).
