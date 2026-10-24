# Zachbox Games

Party games for one shared screen and everyone's phones, in the style of Jackbox. One person
opens a game on a computer and shares that screen on Zoom or Discord. Everyone else joins on
their phone with a 4-letter room code or the QR code.

Unlike the rest of this repo, this is a small Node app, not a single HTML page. It needs a
server because the phones and the host screen talk to each other live.

## Run it

```
cd zachbox
npm install
npm start            # http://localhost:3000
```

Open `http://localhost:3000`, pick **Host a game**, and join from phones on the same network at
the address shown on the host screen. To test alone, open the join link in four or more
browser tabs.

`npm run dev` runs every timer at a quarter of its length. `npm test` plays whole games with
fake phones and checks the rules below.

| Variable | Use |
| --- | --- |
| `PORT` | Port to listen on. Default 3000. |
| `PUBLIC_URL` | Base URL for join links and QR codes, such as `https://zachbox.onrender.com`. By default it comes from the host screen's own address. |
| `MDP_FAST=1` | Short timers, for testing. |

## Play with friends anywhere

Friends on a call, each on their own phone, anywhere:

```
brew install cloudflared   # once
cd zachbox
npm run share
```

It prints an address like `https://some-words.trycloudflare.com`. Open it on the computer you
share on the call and pick a game. Friends scan the QR code or type that address plus `/join`.
No account needed. Keep the window open and the computer plugged in; the address changes each
time you run it. If everyone is in one room on the same Wi-Fi, `npm start` is enough: phones
use the address the host screen shows.

## Deploy

Any Node 20+ host with HTTPS and WebSockets works. On Render: new **Web Service** from this
repo, root directory `zachbox`, build command `npm install`, start command `npm start`. Rooms
live in memory, so run one instance; a restart ends any games in progress.

## Murder Dinner Party

A bluffing game for 4 to 8 players, about 12 to 15 minutes. A rich old man was murdered at his
own dinner party. Every guest saw it happen except the killer. One player is the Detective and
sees only anonymous answers.

1. **Lobby.** Phones join and pick a character card. Before the game, cards show only the
   character's eyes and name. Each guest writes a catchphrase (blank means the card's own). The
   host screen or the first phone to join (the VIP) starts the game at 4 players.
2. **Roles.** Each phone says Detective or suspect and shows the guest's full character. The
   killer is told nothing yet.
3. **Intro.** The painted murder scene, while a narrator reads the story aloud.
4. **Round 1, the scene.** Witnesses see the room, such as the wine cellar. The killer does not.
   The game gives each suspect a different sentence, such as "It's a ___ place full of ___", and
   they fill each blank from a list of set words. There is no free typing. Everyone gets the
   same words: some from the real room, some from three other rooms, and a few that fit
   anywhere. The Detective picks the sentence that fits least.
5. **Questioning.** Every suspect has an alibi: a room and a weapon. The killer's are the murder
   room and weapon. Innocent suspects' are others, mostly the three decoy rooms and weapons, so
   they fit some of the clues. The Detective questions up to a third of the suspects (at least
   one), who name their alibi room. Innocent suspects see their alibi on their phone; the killer
   doesn't. The answers show on the questioned suspects' cards on the host screen. A short
   recap of the round and what comes next follows.
6. **Round 2, the weapon.** Witnesses see only a tiny pixelated glimpse of the weapon, never
   its name, and draw it. The killer sees nothing and guesses. The Detective picks the drawing
   that doesn't match.
7. **Questioning again.** As in step 5, about the weapon.
8. **Round 3, the silhouette.** Every suspect, killer included, sees the killer's silhouette
   and describes it in one word.
9. **Verdict.** Every suspect's photo, sentence, drawing and word go up on the big screen, now
   with names. The Detective's phone adds the answers from questioning. The Detective accuses
   one.
10. **Reveal.** The killer, with their photo, the room, the weapon and their catchphrase, read
    aloud. Then a replay of each round showing who wrote what and each suspect's alibi, and the
    Detective's score out of 3: Legendary Detective, Competent Inspector, Lucky Guess Larry, or
    Hopeless Clouseau.

The host screen keeps every guest's portrait along the bottom during the rounds, with who is
done and who is the Detective. Spooky music plays throughout, and a narrator (the browser's
own voice) reads the intro, each round and the reveal. Sound starts after one click on the
host screen.

If the Detective names the killer, the Detective and the innocent suspects win. Otherwise the
killer wins. The score is for bragging only.

### Secrets

The host screen is on everyone's call, so it never receives a secret. The server builds a
separate state for each phone and for the host screen, and leaves out anything that client
should not have. Nothing is hidden with CSS. The room goes only to witnesses. The weapon's
glimpse goes only to witnesses, as inline image data with no name. The silhouette goes to
suspects the same way. The killer is never shown the room, the weapon or their own alibi,
unless the Detective questions them. Round 1 and 2 entries are shuffled once, labelled A, B, C, sent with no names, and
shown in the same order everywhere. Round 1 sentences are built on the server from the chosen
words. Drawings are rebuilt on the server with only their image data. The Detective's picks get
no feedback until the reveal. The Detective is not a secret: the host screen marks them.

### When someone drops

- A suspect who drops counts as missing the deadline. Their answer becomes "(said nothing)",
  or a blank drawing. They can rejoin and keep playing.
- If the Detective drops while picking or questioning, the game pauses. After 90 seconds the
  host or VIP can deal a new game with a new Detective. (A new Detective chosen mid-game would
  already know the secrets, so it starts fresh with the same guests.)
- If the killer is gone for 60 seconds, the game ends: "The killer fled."
- A phone or host screen that refreshes picks up where it was. Phones keep a reconnect token
  in localStorage; the host keeps the room code in its URL.

### Character cards

Cards live in `games/murder-dinner-party/cards/`. Names and text are in `cards.json`. Each card
has three images, all made by `npm run build:cards` from the green-screen art in `art/`:

- `<id>.webp`, the portrait on its background color
- `<id>-face.webp`, a close-up of the head for the small round icons
- `<id>-eyes.webp`, a strip of just the eyes, for picking cards before the game
- `<id>-sil.png`, a solid black silhouette in the same pose, for round 3

To add a friend: make their art with the prompts in `art/gemini-prompts.md`, save it as
`art/<id>.jpg`, add a line for them to `CARDS` in `tools/build-cards.js` (a background color, and
the center and size of their head in the art, and where the eyes sit), run `npm run build:cards`, and add their entry
to `cards.json`. The silhouette works best when the character has one bold shape nobody else
has, such as a tall hat or a raised arm.

### Rooms, words and weapons

All in `games/murder-dinner-party/content/`, which the server never serves:

- `locations.json`: 45 rooms. Each has words for four blanks: `vibe` (how it feels), `thing`
  (something in there), `action` (something you'd do) and `who` (someone you'd find).
- `prompts.json`: the round 1 sentences, the names of the blanks, and the filler words that
  fit any room.
- `weapons.json`: 42 weapons. `npm run build:weapons` draws each one from `tools/weapon-art.js`
  and writes a clear picture for the reveal and an 11 x 11 pixel glimpse to `weapons/`. To use
  your own picture for a weapon, put it in `weapons/src/<id>.png` and build again. For Gemini
  art, make the five weapon sheets in `art/gemini-prompts.md` and run `npm run build:weapon-art`.
- `victims.json`: the murdered hosts.

Each game draws one room, one weapon and one victim, with no repeats in a room until the list
runs out.

### The intro scene

Make it in Gemini with the scene prompt in `art/gemini-prompts.md`, save it as `art/scene.jpg`,
and run `npm run build:scene`. Until then the intro shows a drawn placeholder.

### Playtesting alone

`npm run playtest` starts the server with three bots. Open the host screen and the bots join
by themselves. Join on your phone and press Start on the host screen. A bot is always the
Detective, so you play every round. `npm run playtest -- killer` makes you the killer, `npm run playtest -- detective` makes you the
Detective, and
`npm run playtest -- witness nikki` plays as another card.

## Kings & Lords

A game of bribes, betrayal and bluffing for 4 to 8 players, about 40 to 60 minutes. Based on
*One King One Crown* ([onecrown.store](https://www.onecrown.store)), shared under
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This version is free and
non-commercial, and keeps that credit and license, as the license requires.

1. **Lobby.** Phones join and pick a character, the same cards as Murder Dinner Party.
2. **Roles.** One random player is the King (1000 gold). Everyone else is a Lord (600 gold).
   Each gets 8 cards from their own deck: 74 Lord cards, 25 King cards.
3. **Four rounds.** The King plays 3 cards (2 with only 3 Lords), then each Lord plays 2,
   around the table. Clockwise in rounds 1 and 3, counterclockwise in 2 and 4. Hands refill to 8
   at the end of each turn.
4. **Negotiation.** Two minutes after every round. Give gold (no one receives more than 400 a
   round), swap cards one for one between Lords, hand off the Royal Bomb. Nothing is binding.
5. **The crown.** The moment a Lord has more gold than the King, they become King: they swap
   seats and hands with the old King. A tie for the most gold is settled by a roll-off; the
   lowest roll loses 100.
6. **The end.** Whoever is King after round 4 wins.

Any card can be placed face down as a Knight. Only a real Knight blocks a Betrayal.

The phones do the bookkeeping. A card that needs a choice, a vote or a roll asks the right
phones and waits, with a time limit and a default. The talking parts ("thank the King",
"repeat this in a high voice") show on the big screen and the narrator reads them out.

Rulings where the paper rules are unclear:

- "Vocal support" for Betrayal and Betray the King is a vote on the phones.
- People's Champion swaps gold with the King, like Betray the King, so the old King doesn't
  win the crown straight back.
- Gold taken from a player is only what they have. The bank pays any amount.
- Isolation (Guard), Shifting Tides and King's Eye apply to gold someone else's card takes
  from you, not to gold you choose to pay.
- Sub Rosa can't take or throw out the Royal Bomb, and takes nothing from the King's hand.

`npm run playtest:kl` plays with bots (`npm run playtest:kl -- 5` for 5 bots). `npm run test:kl`
plays whole games with bots and checks the rules. Card text lives in
`games/kings-and-lords/cards/deck.js`, which the server and the browser both load.

## Logos

`public/shared/logo.png` (colour, on the home and join pages and the Murder Dinner Party lobby),
`logo-gray.png` (the Kings & Lords lobby and phones) and the console icons `icon-*.png`
(browser tab and phone home screen) are cut from the two logo files in the repo root.

## How it's built

```
server/index.js      Express routes and Socket.IO
server/rooms.js      Room codes, QR, joining, reconnect tokens, card picker, start, rematch, cleanup
server/games.js      The list of games
public/              Index page, join page, shared CSS, socket helper, sounds, host lobby
games/<id>/game.js   A game's server-side state machine
games/<id>/host/     Its host screen
games/<id>/controller/  Its phone screen
```

A game module exports `{ id, name, pitch, minPlayers, maxPlayers, cards, createGame(room, ctx) }`.
The game object it returns answers `handle(event, actor, payload)`, `viewFor(player)`,
`onConnectionChange(player)`, `isOver()` and `dispose()`. The room layer handles everything
else, so a second game reuses the lobby, codes, QR, reconnects and card picker as they are.
Only a game's `host/`, `controller/` and `cards/` folders are served; `game.js` and `content/`
stay on the server.

Room codes are 4 letters without I or O. A room is deleted 30 minutes after its last activity.
Sound effects are synthesised in the browser, so there are no audio files.
