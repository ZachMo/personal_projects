# Gemini prompts for the character cards

Every card uses the same base prompt. Only the CHARACTER line changes.

## How to make each card

1. Make Zach first. Upload a clear, well-lit photo of him, facing the camera. Paste the base
   prompt, and put his flair in the CHARACTER line.
2. Ask for small fixes in the same chat until you like the result ("make the laurel bigger").
   Save it as `zach.png`.
3. For every other friend, upload two images: the friend's photo first, then the finished Zach
   card. Paste the base prompt with their flair, and add the STYLE MATCH line at the end. This
   keeps all eight cards in one style.
4. Save each image in this folder, named after its character: `nikki.png`, `samantha.png`, and so on.

Start a new Gemini chat for each card. Never name a real character, film, team or brand (no
"Elastigirl", no "Cardinals"). Describe the look instead. A name like that can make Gemini
refuse with "interests of third-party content providers", and after that the chat refuses
every image. If that happens, open a new chat.

Do not make the silhouettes in Gemini. The green background lets a script cut out each figure.
The script then makes a black silhouette in the exact same pose and puts the portrait on a
finished background.

## Base prompt

```
Turn the person in the first attached photo into a cartoon caricature portrait for a
murder-mystery dinner party game card.

LIKENESS: Keep their face clearly recognizable: the same face shape, skin tone, hair color,
hairstyle, eye color, and any glasses or facial hair. Exaggerate their most distinctive
features the way a caricature artist would, with a slightly oversized head.

STYLE: Bold, colorful, over-the-top cartoon caricature. Thick clean outlines, saturated colors,
smooth cel shading. Playful and theatrical, like a poster for an animated film. Not
photorealistic.

OUTFIT: Dressed for a lavish black-tie dinner party in a grand old mansion. Tuxedo or evening
gown, with jewels, gloves, brooches, pocket squares and sparkle. Over-embellished and glamorous.

CHARACTER: [paste the character's flair here]

POSE AND FRAMING: One person only, centered, facing the camera, framed from the knees up. The
head sits in the top third of the image. Keep the whole figure and every prop inside the frame,
with a margin on all sides. Give the figure a bold outline that is easy to recognize: props,
hats and raised arms stand out clearly from the body.

BACKGROUND: A completely flat, solid pure green background (#00FF00). No scenery, floor,
shadows, gradient, text or border. Do not use green anywhere on the character.

FORMAT: Vertical portrait, 4:5 aspect ratio, high resolution.
```

## Style match line (every card after Zach's)

```
STYLE MATCH: The second attached image is a style reference only. Match its art style, line
weight, colors, shading, framing and green background exactly. Do not copy that person's face,
body or outfit.
```

## Character flairs

**Zach**
```
A Greek god at a dinner party. Absurdly bulging muscles, a chiseled jaw and a huge heroic chest.
His tuxedo jacket bursts at the seams. A gold laurel wreath sits on his head. He flexes both
biceps above his shoulders with a smug grin and a faint golden glow.
```

**Nikki**
```
Seated on a large plush velvet floor cushion with gold tassels. Show her full seated figure and
the whole cushion. A fluffy white cat lounges in her lap. She holds a dainty porcelain teacup on
a saucer in one hand, pinky out, and an open book in the other. Calm, cozy and quietly amused.
```

**Samantha**
```
A grumpy witch at a dinner party, with the exaggerated pear-shaped figure of a classic cartoon
superhero mom: narrow shoulders, a tiny waist, very wide hips and a big round butt. She stands
turned three-quarters to the side, looking back over her shoulder at the camera, so her curvy
side profile shows clearly. She wears a sleek, form-fitting black velvet witch dress that hugs
her hips, with a low simple neckline and no collar, no cape and no puffy sleeves. Dark purple
lipstick, long dark nails, and a tall, crooked pointed witch hat. She scowls, one hand on her
hip, and a wisp of purple magic smoke curls from the other hand.
```

**Catherine**
```
An exhausted mom at a dinner party. Very short, petite and stocky, almost squat. Show her full
figure. A baby boy in a tiny tuxedo sits on one hip, and a baby girl in a tiny frilly party dress
sits on the other. Hair escapes her updo, dark circles sit under her eyes, she gives a weary
half-smile, and baby food is smeared on her evening gown.
```

**Skot**
```
A die-hard football fan at a dinner party. He wears a cardinal-red football jersey with a
cartoon red bird on the chest, over his tuxedo shirt and bow tie, with red and white face paint.
One giant red foam finger is raised high, and he cheers with his mouth wide open.
```

**Nicole**
```
She cradles her pet dog in her arms like royalty. The dog wears a tiny bow tie and a pearl
necklace. Adoring, glamorous and proud.
```
If you have a photo of her real dog, upload it as an extra image and add: "The dog must look
like the dog in the attached dog photo."

**Steve**
```
He peers out over the top of an open laptop that he holds up in front of his chest. His glasses
have slid down his nose and one eyebrow is raised. The laptop lid is covered in stickers and the
screen glows on his face. He is clearly working through the dinner party.
```

**Brandon**
```
The life of the party. A huge beaming grin, both arms thrown up in celebration, a champagne
coupe overflowing with bubbles in one hand, and a party streamer draped around his neck.
```

**The Mysterious Stranger** (the 8th card, for anyone new)

No photo for this one. Delete the LIKENESS paragraph from the base prompt. Change the first
line to "Create an original cartoon caricature character, not based on any real person, for a
murder-mystery dinner party game card." Then use this flair:
```
The Mysterious Stranger: a guest nobody invited. Neither clearly a man nor a woman. Their face
is half hidden behind an ornate gold masquerade mask. They wear a tall top hat and a long,
flowing velvet opera cape, lean on a silver-topped cane, and give a knowing smirk.
```

## The intro scene

The intro shows one wide painting of the murder scene while the narrator reads the story. It
has no guests in it: your characters stand in a row under it on the big screen. The victim
changes each game, so his face stays hidden in the soup.

Start a new Gemini chat. Upload the finished Zach card so the style matches, then paste:

```
Paint a wide, 16:9 scene for a murder-mystery party game, in exactly the same cartoon
caricature style as the attached card: bold clean outlines, rich saturated colors, glossy
highlights, playful and over the top.

The scene: a grand, gloomy manor dining room at night. A long banquet table with a white
tablecloth runs into the room, set with fine china, crystal glasses, a roast, and tall lit
candelabras that cast warm pools of light. At the head of the table, a plump, wealthy old
gentleman in a velvet smoking jacket is slumped face-down in a bowl of soup, clearly done
for. His top hat has tumbled onto the table and his monocle has landed in the gravy boat.
His face is hidden in the soup. Comedic, not gory: no blood.

The chairs around the table are empty and pushed back, as if the guests just jumped up.
Behind the table, tall windows show a thunderstorm with a bolt of lightning. Dark wood
panelling, oil portraits whose eyes seem to follow you, cobwebs on the chandelier, a
grandfather clock at midnight. Spooky and funny at the same time, like a cartoon
haunted-house dinner.

No people other than the victim. No text, letters or logos anywhere in the image.
Landscape 16:9.
```

Save it as `scene.jpg` in this folder, then run `npm run build:scene`.


## Weapons

Five images, each a 3 x 3 grid of nine weapons on green. A script cuts them apart, so the order
matters: left to right, top to bottom, exactly as listed. Start a new Gemini chat for each sheet,
and upload the finished Zach card so the style matches.

Witnesses only ever see a weapon as an 11 x 11 pixel blur, so bold shapes and strong colors
matter more than detail. Paste the base prompt, then the list for that sheet.

### Weapon base prompt

```
Draw nine separate objects for a murder-mystery party game, in exactly the same cartoon style as
the attached card: thick dark outlines, rich saturated colors, glossy highlights, playful and
slightly exaggerated.

Lay them out in a 3 by 3 grid, one object in the middle of each cell, in the order listed below:
left to right, then top to bottom. Each object is shown whole, large, filling about two thirds
of its cell, with plenty of empty space around it. Nothing touches or overlaps anything else.

The background is one flat, solid bright green (#00FF00) everywhere: no floor, no shadows, no
gradient, no texture. No text, numbers, labels or logos anywhere. Use no green at all on the
objects themselves (a poison bottle is purple, for example), because the green gets cut away.
```

### Sheet 1: save as `weapons-1.jpg`

```
The objects, in order:
1. kitchen knife
2. meat cleaver
3. axe
4. brass candlestick
5. fire poker
6. sword
7. fencing foil
8. antique revolver
9. double-barrel shotgun
```

### Sheet 2: save as `weapons-2.jpg`

```
The objects, in order:
1. crossbow
2. coil of rope
3. lead pipe
4. wrench
5. hammer
6. bottle of poison
7. rolling pin
8. frying pan
9. golf club
```

### Sheet 3: save as `weapons-3.jpg`

```
The objects, in order:
1. croquet mallet
2. cricket bat
3. pool cue
4. letter opener
5. garden shears
6. shovel
7. pitchfork
8. scythe
9. trophy
```

### Sheet 4: save as `weapons-4.jpg`

```
The objects, in order:
1. marble bust
2. champagne bottle
3. umbrella
4. walking cane
5. dumbbell
6. porcelain vase
7. silver teapot
8. spear
9. spiked mace
```

### Sheet 5: save as `weapons-5.jpg`

This sheet has 6, so ask for a 3 by 2 grid (2 rows) instead of 3 by 3.

```
The objects, in order:
1. bowling ball
2. frozen baguette
3. ice pick
4. tennis racket
5. hourglass
6. brass globe
```

Save each sheet in this folder, then run `npm run build:weapon-art`. It cuts out every weapon and
rebuilds the reveal pictures and the blurry glimpses. If one sheet comes out wrong, redo just that
one and run `node tools/slice-weapons.js 3` (for sheet 3). Any weapon without Gemini art keeps
its drawn picture.

Gemini often draws lines between the cells, a border, or a blank band along one edge. The script
ignores those. It can't fix the order, though: check that each object sits in its listed cell,
because Gemini sometimes swaps two or draws one twice.
