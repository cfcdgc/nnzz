# Writes the production sheet prompts for Roll Model (BG7) into prompts/. Run: python make_prompts.py
# Every prompt is written for this game only (no shared studio template). No word is spelled letter by letter.
import os
HERE = os.path.dirname(os.path.abspath(__file__))
STYLE = ('ART STYLE: bold comic-book cel art. Thick black ink outline around every object with lively varying line weight, '
         'flat saturated colour fills, exactly one hard-edged shadow tone and one crisp hard highlight shape per object. '
         'No photorealism, no 3D render look, no soft airbrush, no blur, no soft gradients.')
SHEET = ('on a perfectly flat, uniform, plain mid-grey background (#808080) with no texture, no vignette and no gradient. '
         'Each item is centred in its own cell with clear empty grey space all around it; no item touches or overlaps another; '
         'no cast shadows on the background, no glow or sparkles outside the items; no labels, no captions, no numbers, '
         'no grid lines, no frame.')
P = {}

P['s2'] = f'''A game-art sprite sheet of 12 separate animation parts for the slot symbols of an original cartoon slot game, arranged in a strict grid of 4 columns by 3 rows {SHEET}

{STYLE} The reference image shows the finished symbols of this same game: match its line weight, colours and finish exactly.

ROW 1, left to right:
1. A round teal poker chip seen straight on, with white edge notches and a thin gold inner ring. On it, the big black head of a cartoon dung beetle with two short stubby horns, drawn WITHOUT sunglasses: two round white cartoon eyes with black pupils looking at the viewer, one eyebrow raised, a wide cocky closed-teeth grin with one gold tooth. No ribbon, no banner, no writing on this chip.
2. A pair of oversized cartoon sunglasses alone, seen straight on: thick gold frame, black lenses, one hard orange reflection stripe on each lens.
3. A wavy coin-gold ribbon banner alone, with forked ends, carrying the painted word WILD in fat dark letters.
4. A spiky retro starburst roadside sign seen straight on: royal blue face, a ring of twelve warm yellow round marquee bulbs around the face, pointed star spikes in a darker blue behind. The face is completely empty: no ribbon, no writing.

ROW 2, left to right:
5. A wavy red ribbon banner alone, with forked ends, carrying the painted word BONUS in fat white letters.
6. A single big ivory-white rounded DIE in three-quarter view with thin gold bevel edges, showing three faces, and every visible face shows six black pips.
7. One glossy red cocktail cherry with a short stem, skewered on a thin gold cocktail pick. Nothing else.
8. One single green banknote, slightly curved as if flying, with a plain oval in the middle. No writing, no numbers, no currency signs.

ROW 3, left to right:
9. A splash of amber-orange drink: one crown-shaped splash with three separate fat drops above it.
10. One round warm-yellow marquee bulb, lit, with a flat pale-yellow hard-edged halo disc behind it.
11. One four-point sparkle star, white with an icy cyan edge.
12. One shiny gold coin seen straight on, with a plain star embossed on it. No writing.

The only writing on the whole sheet is the two ribbon words.'''

P['frame'] = f'''Game-art object sheet for an original cartoon slot game, on a perfectly flat, uniform, plain bright green background (#00c800) with no texture and no gradient. No cast shadows on the background, no labels, no captions. Nothing touches anything else.

{STYLE} The reference image shows the look of this game: match its line weight and finish.

LEFT TWO THIRDS OF THE IMAGE: one big object, the slot board frame, built as a roadside highway BILLBOARD, seen perfectly straight on (flat front elevation, no perspective, perfectly symmetric left to right).
- Its centre is one large empty rectangular panel, wider than tall (proportion 6 wide to 5 tall), filled with a single flat very dark indigo colour (#140b2a). The panel is completely empty: no symbols, no lines, no reflections.
- TOP: a thick slab of desert highway seen from the side lies across the top like a beam and overhangs both ends slightly: dark asphalt, a yellow dashed centre line painted along its front face, small orange reflector studs, and a low steel guard rail standing along its back edge.
- LEFT AND RIGHT: two chunky riveted steel posts, each carrying a vertical column of small round warm-yellow marquee bulbs and one thin vertical neon tube (hot pink on the left post, turquoise on the right post).
- BOTTOM: a narrow steel sill with rivets under the panel, with three small gooseneck billboard lamps on short arms. Under the sill, two steel lattice truss legs with diagonal cross-bracing go straight down, like the legs of a real billboard.
The frame parts are thin compared with the panel: the panel takes most of the object.

RIGHT THIRD OF THE IMAGE, two smaller separate objects stacked with a wide gap between them:
- Upper: a retro roadside marquee sign on a short steel pole: rounded rectangle, pink neon outline, a border of warm round bulbs, and a neon arrow pointing down-left. Its face is one flat empty very dark indigo panel: no writing, no numbers.
- Lower: a small rectangular highway road sign on a single post, turquoise-green with a white border line, face completely empty: no writing, no numbers, no symbols.

No writing and no numbers anywhere in the image.'''

P['bg'] = f'''Background painting for an original cartoon slot game, 16:9 landscape: a wide, empty desert at dusk turning to night. This is only the backdrop: no characters, no animals, no vehicles, no signs, no buildings, no cactus, no plants in the foreground, no writing, no frame, no user interface.

{STYLE} For this backdrop use big flat colour blocks, thinner outlines, low contrast between neighbouring shapes and very little small detail, like a painted animation background. It must feel bright, luminous and colourful, never murky or black.

SKY (top 60% of the image): bands of flat colour from a rich medium indigo-blue at the very top, through bright violet and vivid magenta-pink, down to a wide glowing hot orange and yellow afterglow band on the horizon. Two or three long flat stylised cloud bands in lighter pink and peach. A scattering of small four-point star sparkles in the upper sky. A big pale cream full moon in the upper right corner region.
HORIZON at about 60% of the height: far away, low flat-topped mesas and buttes as simple flat silhouettes in medium purple with a thin orange rim light, mostly on the right half. The far left of the horizon is kept as a simple empty line of low dunes with a pale warm glow above it.
GROUND (bottom 40%): rolling desert dunes and flat sand in clear layered bands of lavender, dusty violet and plum, each band with a thin orange or pink rim-light edge on top. On the right side a two-lane desert highway with a yellow dashed centre line winds away from the lower right corner to the horizon. The lowest eighth of the image is a calm, slightly darker but still clearly coloured violet sand ridge with a few small rocks, painted edge to edge.
The middle of the image is calm and plain (a game board will cover it).'''

P['logo'] = f'''Game-art lettering sheet for an original cartoon slot game, on a perfectly flat, uniform, plain mid-grey background (#808080) with no texture and no gradient. Three separate painted title pieces that do not touch each other; no cast shadows on the background, no extra decoration, no other writing.

{STYLE} All lettering is fat, bouncy, hand-painted cartoon lettering with a thick black ink outline and a hard black drop shadow, slightly uneven baseline, like the title of an animated comedy.

LEFT HALF OF THE IMAGE, large: the game logo, two stacked words, reading "ROLL MODEL". Top word "ROLL" in shiny coin gold with a hard cream highlight; its letter O is drawn as a round gold coin. Bottom word "MODEL" in neon hot pink with a thin turquoise inner line; its letter O is drawn as a red-and-white poker chip. The two words overlap slightly so the logo is one solid piece.

RIGHT HALF OF THE IMAGE, two smaller title pieces stacked one above the other with a wide gap:
- Upper: the phrase "ON A ROLL" on one line, in turquoise letters with a gold edge.
- Lower: the phrase "HIGH ROLLER" on one line, in coin-gold letters with a hot pink edge.

Check the spelling: the three pieces read exactly ROLL MODEL, ON A ROLL, HIGH ROLLER.'''

P['ballfx'] = f'''A game-art sprite sheet of 12 separate items for an original cartoon slot game, arranged in a strict grid of 4 columns by 3 rows {SHEET}

{STYLE}

ROW 1, left to right:
1. A BALL seen straight on, a perfect circle filling its cell: a sphere tightly packed from shiny gold coins and red, blue, green and black poker chips, evenly lit from the front, the same level of detail all over. No plate, no number, no face.
2. The same kind of BALL, a perfect circle filling its cell, but made only of pure shining gold coins and gold bars, richer and brighter, with a few hard white glints. No number.
3. A round flat black plate with a thick coin-gold rim, seen straight on, a perfect circle. Completely empty: no number, no writing.
4. One shiny gold coin seen straight on with a plain crown embossed on it.

ROW 2, left to right:
5. One gold coin seen tilted at three-quarter angle, showing its thick edge.
6. One red-and-white striped poker chip seen straight on.
7. One turquoise-and-white striped poker chip tilted at three-quarter angle.
8. One black-and-gold striped poker chip seen straight on.

ROW 3, left to right:
9. A cartoon dust puff: one rounded cloud of desert dust in pale lavender and tan.
10. A comic-book impact burst: a spiky star shape, yellow centre, orange points. No writing.
11. One four-point sparkle star, white with a pale yellow edge.
12. One hard-edged shock ring: a thin flat ring, cream with a hot pink outer edge, a perfect circle with an empty middle showing the grey background.

No writing and no numbers anywhere.'''

P['props'] = f'''Game-art scenery sprite sheet for the background layers of an original cartoon slot game set in a desert at dusk, on a perfectly flat, uniform, plain mid-grey background (#808080) with no texture and no gradient. Every item is separate with clear grey space around it; nothing touches or overlaps; no cast shadows on the background; no writing, no numbers, no labels.

{STYLE} These are background props: simple flat colour blocks, calm, readable silhouettes.

TOP BAND (full width, upper third): one long, low, wide strip: the skyline of a small distant casino city at night as simple flat silhouettes of towers and hotels in deep violet and indigo, one tall needle tower, dotted with tiny lit windows and tiny neon dots in pink, turquoise and yellow. Flat straight bottom edge. No writing on any building.

MIDDLE BAND (full width, middle third), two long strips side by side with a gap: on the left, one long flat stylised cloud band in pink and peach; on the right, one long low foreground sand ridge in dusty violet with an orange rim-light top edge and a flat straight bottom edge.

BOTTOM BAND (lower third), six separate objects in a row, left to right:
1. A tall saguaro cactus in dark teal-violet with a pink rim light.
2. A short barrel cactus with a small pink flower.
3. A low spiky desert shrub in plum and violet.
4. A round tumbleweed in tan and brown.
5. A roadside reflector post: short white post with a red reflector.
6. A small flat rock with two dropped gold coins beside it.'''

P['glyphs'] = f'''A game-art lettering atlas for an original cartoon slot game: 40 separate characters arranged in a strict grid of 8 columns by 5 rows {SHEET}

{STYLE} Every character is a fat, bouncy, hand-painted cartoon character in shiny coin gold with one hard cream highlight shape, one hard orange-brown shadow tone and a thick black ink outline. All 40 characters share the same height, weight and style, stand upright and are drawn large in their cells. Exactly one character per cell.

Contents, in reading order (left to right, top to bottom):
Row 1: A B C D E F G H
Row 2: I J K L M N O P
Row 3: Q R S T U V W X
Row 4: Y Z 0 1 2 3 4 5
Row 5: 6 7 8 9, then a multiplication sign (a small x-shaped cross), a plus sign, a full stop, a comma.

The whole alphabet from A to Z once each, then the ten digits once each, then the four signs. Nothing else.'''

P['m1'] = f'''A character construction sheet for a 2D cutout puppet animation: the cartoon dung beetle from the reference image, the SAME character with the same colours, same proportions and same ink style, taken apart into 12 separate rigid pieces. The pieces are arranged in a strict grid of 4 columns by 3 rows {SHEET} Do not draw the assembled character anywhere. Do not draw the ball, the road or any scenery.

{STYLE}

The character: a stocky, big-headed cartoon dung beetle "high roller": black head and limbs, glossy teal-green wing shell, heavy gold chain. Every piece is drawn for a neutral standing pose in three-quarter view facing right. IMPORTANT for animation: every limb piece is drawn complete with a full rounded end at its joint, a little longer than needed, so that the joint end can hide under the neighbouring piece. Black pieces carry a clear grey-blue hard highlight shape so their form reads.

ROW 1, left to right:
1. TORSO, the largest piece: the round black chest and belly with the glossy teal-green closed wing shell covering the back. Only the torso: no head, no arms, no legs, no chain on it. Plain rounded shoulder and hip areas.
2. HEAD, large: the big round black head with two short stubby horns, a hard grey-blue highlight shape on top and a short neck stub underneath. The head has NO face at all: no eyes, no mouth, no eyebrows, no sunglasses. A completely blank black face.
3. SUNGLASSES alone: oversized white-framed sunglasses with black lenses and one orange reflection stripe on each lens, three-quarter view facing right.
4. A heavy gold chain necklace alone: an open U-shaped loop of thick gold links. No medallion on it.

ROW 2, left to right:
5. One plain round gold medallion with a small ring on top.
6. UPPER ARM: one chunky black arm segment with rounded ends.
7. FOREARM: one chunky black forearm segment with a wide gold cuff at the wrist end. No hand.
8. HAND: one black cartoon hand with three thick fingers and a thumb, open and relaxed, with a short wrist stub.

ROW 3, left to right:
9. THIGH: one thick black upper-leg segment with rounded ends.
10. LOWER LEG WITH FOOT: one black lower-leg segment with a round kneecap at the top and a chunky rounded foot pointing right.
11. One short, thin black ANTENNA with a small club tip and a rounded base.
12. One small, short, bent black MIDDLE LEG.'''

P['m2'] = f'''A character construction sheet for a 2D cutout puppet animation: swap parts for the cartoon dung beetle whose pieces are shown in the reference image (same character, same colours, same ink style). 20 separate pieces arranged in a strict grid of 5 columns by 4 rows {SHEET} Do not draw the assembled character anywhere.

{STYLE}

ROW 1, five HANDS, each a black cartoon hand with three thick fingers and a thumb, a grey-blue hard highlight and a short wrist stub:
1. A closed fist. 2. A pointing hand, index finger straight. 3. A flat pushing palm seen from the side, fingers up. 4. A finger-gun hand. 5. An open palm turned up, as in a shrug.

ROW 2, four MOUTHS and a drop. Each mouth is a separate cartoon mouth shape with a thick black outline, drawn to sit on a black face:
6. A wide cocky closed-teeth grin with white teeth and one gold tooth. 7. A big open laughing mouth with teeth, a red inside and a pink tongue. 8. A small round surprised mouth. 9. Gritted, clenched teeth, straining. 10. One pale blue sweat drop.

ROW 3, four pairs of EYES and a pair of brows. Each is a pair of round white cartoon eyes with black pupils and a thick black outline, three-quarter view looking right:
11. Normal, relaxed and confident. 12. Half-closed, narrowed, cool. 13. Wide open, surprised, small pupils. 14. A wink: one eye open, the other closed as a curved line. 15. Two separate thick eyebrows in grey-blue with black outline.

ROW 4, wing parts and extras:
16. One glossy teal-green wing shell half, opened and lifted, seen from the side, with a rounded hinge end. 17. The matching second wing shell half, mirrored. 18. One translucent-looking orange flight wing with dark veins, flat colour. 19. The same orange flight wing in a second, raised flapping position. 20. One small grey desert pebble.

No writing and no numbers anywhere.'''

P['hero'] = f'''Game-art sheet for an original cartoon slot game, on a perfectly flat, uniform, plain mid-grey background (#808080) with no texture and no gradient. Separate items that do not touch each other; no cast shadows on the background; no writing, no numbers, no labels, no scenery.

{STYLE} The reference image shows this character pushing his ball: draw the SAME character, same colours and proportions, in the new pose below.

LEFT TWO THIRDS OF THE IMAGE, one large illustration: the cartoon dung beetle "high roller" (black head with two stubby horns, oversized white-framed black sunglasses with orange reflections, wide cocky grin with one gold tooth, glossy teal-green wing shell, heavy gold chain with a round medallion, black arms and legs) standing triumphantly ON TOP of a big ball packed from gold coins and red, blue, green and black poker chips, like a circus performer on a ball. Full body, head to feet, plus the whole ball. One fist raised high, the other hand tossing a few gold coins; chest out, big grin toward the viewer. His arms do not cross his face. Strong, clean silhouette.

RIGHT THIRD OF THE IMAGE, three smaller separate objects stacked with gaps:
- A golden roadside milestone: a short rounded stone marker made of polished gold with a blank empty face.
- A rolled-out strip of red carpet with gold trim, seen from the side, one end still rolled.
- A heavy yellow road-roller drum (steamroller front roller) seen from the side with a small black cab, simple and chunky.'''

os.makedirs(os.path.join(HERE, 'prompts'), exist_ok=True)
for k, v in P.items():
    open(os.path.join(HERE, 'prompts', k + '.txt'), 'w', encoding='utf-8', newline='\n').write(v + '\n')
    print(k, len(v))
