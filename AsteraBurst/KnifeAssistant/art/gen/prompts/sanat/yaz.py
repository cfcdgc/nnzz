# Writes the art-wave prompts (1 Dec 2026). One file per sheet. Style sentence is this game's own (from the K2 frame).
import os
H = os.path.dirname(os.path.abspath(__file__))
STYLE = ("Paint it in exactly the same style, palette and lighting as the attached reference from the game KNIFE ASSISTANT: chunky full-volume "
 "stylized cartoon digital painting, crisp soft shading with clear highlights, rich painted materials (lacquered wood, polished steel, chrome, "
 "brass, ruby sequins, velvet), thin dark contour lines, cool theatrical stage light (cool white key light from above, violet rim light). "
 "Cool colour script: emerald, deep teal, sapphire, violet and ivory, with cool crimson-ruby (never orange) as the accent. "
 "Not photorealistic, no photographic texture, no 3D plastic render, no flat vector.")
SHEET = ("Fully transparent background. Every piece is separate, complete and uncropped, with a wide empty transparent gap around it; "
 "no piece touches or overlaps another piece. No text, no letters, no numbers, no labels, no frames, no ground shadows, no scenery.")
P = {}
P['rim'] = f"""A game asset: the stationary outer RIM of a giant knife-throwing wheel for the casino game KNIFE ASSISTANT, seen exactly straight-on (perfect circle, no perspective, no tilt), centred and filling the canvas: outer diameter 96% of the canvas.
The rim is a thick ring only: its width is 8% of the outer diameter, and the whole middle of the circle is EMPTY and fully transparent (no wheel face, no wedges, nothing inside).
Material: thick glossy lacquered wood in deep emerald green and black, a polished brass beading along its inner and outer edge, 32 domed brass studs evenly spaced around the ring, and 24 small round cool-white light bulbs in chrome sockets evenly spaced around the ring between the studs (bulbs drawn softly lit, pale cool white, no big glow halo).
{STYLE}
Fully transparent background outside and inside the ring. No handle, no stand, no posts, no characters, no knives, no text, no numbers."""
P['stand'] = f"""A game asset sheet for the casino game KNIFE ASSISTANT. {STYLE}
{SHEET}
LEFT TWO THIRDS of the sheet: the STAND of the giant knife-throwing wheel, front view, without the wheel: two tall thick lacquered deep-emerald wooden posts with brass and chrome bands, each topped by a polished chrome ball finial and a small round chrome theatre spotlight lamp, standing on a low wide black-and-emerald lacquered plinth with four chrome feet. The two posts are far apart; between them there is NOTHING except the plinth at the bottom and one horizontal brass axle bracket in the exact middle height (a small round brass hub plate on a thin crossbar). The empty area between the posts is fully transparent.
RIGHT THIRD, a column of three separate small objects: (1) a chrome grip handle for the wheel rim: a short polished chrome bar handle with two mounting plates and rivets, horizontal; (2) a round brass centre hub cap with a ruby jewel in the middle, front view; (3) a single domed brass stud, front view."""
P['tex'] = f"""A set of six flat square material swatches for the wedges of a giant lacquered knife-throwing wheel, for the casino game KNIFE ASSISTANT, arranged in a 3 x 2 grid with wide transparent gaps. Each swatch is a perfectly square, flat, front-facing panel of glossy painted lacquered wood with subtle painted wood grain running vertically, a soft broad sheen and a few soft highlights; no border, no frame, no bevel, no studs, no shapes, plain colour only:
1. clean IVORY cream lacquer (very light, not yellow),
2. deep EMERALD green lacquer,
3. rich SAPPHIRE blue lacquer,
4. rich VIOLET purple lacquer,
5. cool crimson RUBY lacquer that glows from within (bright, slightly luminous, cool red, never orange),
6. dark glossy TEAL-BLACK lacquer (very dark, deep teal sheen).
{STYLE}
Fully transparent background between the swatches. No text, no numbers, no labels."""
P['plates'] = f"""A game asset sheet of empty VALUE PLATES for the knife-throwing wheel of the casino game KNIFE ASSISTANT. {STYLE}
{SHEET}
Three rows. In every row, a short plate on the left and a wide plate on the right. Short plate: a rounded capsule shape about 2 times wider than tall. Wide plate: the same design about 3.4 times wider than tall. Both faces are completely EMPTY, flat and smooth so numbers can be printed on them later; strong shading only on the rim, the face is evenly lit.
Row 1 (LOW value): face of glossy IVORY cream enamel, a polished chrome rim with four tiny rivets.
Row 2 (MID value): face of glossy cool RUBY red enamel, a polished chrome rim with four tiny rivets and a small ivory pearl at the top centre.
Row 3 (TOP value, "hair's breadth"): face of luminous cool RUBY red enamel with a faint inner glow, a thick ornate polished GOLD rim with small engraved scrolls, a small sparkling white diamond at the top centre and a soft ruby glow around the whole plate."""
P['digits'] = f"""A numeral font sheet (painted glyph atlas) for the casino game KNIFE ASSISTANT. {STYLE}
Fully transparent background. Three horizontal rows, each row containing exactly these 13 glyphs in this order, evenly spaced with wide gaps, all upright, same height, none touching:  0 1 2 3 4 5 6 7 8 9 × . K
(× is a multiplication cross, . is a full stop, K is the capital letter K.)
Letter design: fat, bold, slightly condensed circus-poster numerals with rounded corners, very clear classic shapes (a 1 with a small flag and foot, a 4 with an open top, a 7 with a straight stem), designed to be readable at very small size. Each glyph has a thin dark outline.
Row 1: glossy deep EMERALD-BLACK lacquer glyphs with a thin ivory inner highlight line and a thin dark outline (dark glyphs for a light ivory plate).
Row 2: bright IVORY-WHITE enamel glyphs with a polished chrome bevel edge and a thin dark navy outline (light glyphs for a red plate).
Row 3: polished bright GOLD glyphs with a white specular highlight, a thin dark ruby outline and a soft golden glow (top-value glyphs).
No other text, no labels, no frames, no plates behind the glyphs."""
P['knives'] = f"""A game asset sheet of THROWING KNIVES for the casino game KNIFE ASSISTANT; the knife design matches the attached reference exactly: a broad polished steel blade with a bright edge highlight, a small chrome cross-guard, a black handle wrapped in ruby-red cord, a chrome pommel ring. {STYLE}
{SHEET}
Row 1, three STUCK steel knives, each seen from the front as if buried point-first in a wall facing the viewer: only the rear part of the blade, the cross-guard and the handle are visible, foreshortened, the handle pointing toward the viewer; the buried end of the blade is cut off cleanly where it enters the (invisible) wall: (a) knife tilted so the handle points up-left, (b) knife pointing straight at the viewer, handle slightly up, (c) knife tilted so the handle points up-right.
Row 2: (d) one steel knife in exact side profile, horizontal, point to the right, complete (for spinning in flight); (e) the same side-profile knife in solid polished GOLD with emerald cord on the handle and a soft warm glow; (f) the gold knife STUCK, seen from the front like (b).
Row 3: (g) a side-profile steel knife wreathed in bright flames (hot white core, crimson and orange flame licking backward from the blade), point to the right; (h) the same flaming knife STUCK, seen from the front like (b), flames rising up from it; (i) a splintered impact mark in dark lacquered wood: a small dark slit with a star of short pale wood splinters and cracks around it, round decal, front view; (j) a second smaller impact mark, different splinter pattern."""
P['asst_rig'] = f"""A character CUT-OUT PUPPET parts sheet for a 2D game: the assistant from the casino game KNIFE ASSISTANT, the SAME woman as in the attached reference (sleek black bob, tall black-and-ruby feather plume, dark red lips, high-collared long-sleeved ruby sequinned catsuit, long black opera gloves, black ankle boots). {STYLE}
{SHEET}
All parts are drawn at the SAME SCALE, front view, as separate cut-out pieces, every joint end painted a little longer than needed (overlap allowance):
1. BODY (centre, large, 60% of the sheet height): the catsuit from the collar to the boots, standing straight, legs straight and pressed together, feet in black ankle boots. NO head and NO neck: the top is the open high ruby collar, its top edge clean. NO arms: each shoulder ends in a rounded sequinned shoulder cap; nothing hangs from the shoulders.
2. HEAD with neck (calm, cool knowing half-smile, eyes on the viewer), without the plume; the neck is long so it can tuck into the collar.
3. PLUME: the tall black-and-ruby feather plume alone with its ruby jewel clip at the bottom, standing upright.
4-5. LEFT and RIGHT UPPER ARM: ruby sequinned sleeve segments, each drawn straight and vertical, with a rounded top end (shoulder) and a rounded bottom end (elbow).
6-7. LEFT and RIGHT FOREARM: each a straight vertical segment in a long black opera glove ending at the top in a clenched gloved fist (exactly one fist, thumb visible, four fingers curled), the elbow end rounded at the bottom.
8-9. Two WRIST CUFFS: thick polished chrome cuffs with a bolted chrome mounting plate, front view, empty inside.
10. ANKLE CUFF: one wide polished chrome double cuff with a bolted mounting plate, front view.
11-12. FREED ARMS for a later pose, same scale: (a) a whole right arm bent at the elbow raised beside the head, the black-gloved hand gripping a throwing knife by the handle (steel blade, ruby-corded black handle) blade pointing up, sleeve top end rounded; (b) a whole left arm bent with the gloved hand resting on the hip, elbow out, sleeve top end rounded."""
P['asst_heads'] = f"""A character expression sheet for a 2D cut-out puppet: four HEADS of the assistant from the casino game KNIFE ASSISTANT, the SAME woman as in the attached reference (sleek black bob, dark red lips, arched brows, big expressive cartoon face). {STYLE}
{SHEET}
Four heads in one row, all exactly the same size and the same position of the head, front view, each with a long neck below (so it can tuck into a high collar); NO plume and no hat (a plume is added separately), no shoulders, no collar:
1. CALM: cool, knowing half-smile, eyes on the viewer.
2. EYEBROW: one eyebrow arched high, sly daring smirk, eyes on the viewer.
3. CLOSE SHAVE: eyes wide with big whites, both eyebrows shot up, lips parted in a sharp gasp, head pulled slightly to one side; still glamorous, not comical.
4. WINK: a playful wink with the left eye closed, a confident smile."""
P['thr_rig'] = f"""A character CUT-OUT PUPPET parts sheet for a 2D game: the masked knife thrower from the casino game KNIFE ASSISTANT, the SAME man as in the attached reference (broad-chested showman, black domino mask, sharp black waxed moustache, slicked black hair, dark emerald tailcoat with ruby lining, white shirt, ruby cravat, black leather gloves). {STYLE}
{SHEET}
All parts at the SAME SCALE, front three-quarter view, separate cut-out pieces, every joint end painted a little longer than needed (overlap allowance):
1. BODY (large, from the collar down to the mid thighs): emerald tailcoat front, white shirt, ruby cravat, black trousers. NO head and NO neck (open shirt collar at the top, clean edge). NO arms: the coat shoulders end in rounded shoulder seams, nothing hangs from them.
2. COAT TAIL: the long back flap of the tailcoat alone, emerald outside with the ruby satin lining showing, hanging down.
3. HEAD with neck (sly confident grin, eyes on the viewer).
4. THROWING ARM, upper arm: emerald sleeve segment drawn straight and vertical, rounded ends.
5. THROWING ARM, forearm and hand in ONE piece: emerald sleeve with white shirt cuff, black-gloved hand holding a throwing knife by the blade tip between thumb and fingers ready to throw (steel blade, ruby-corded black handle), drawn straight and vertical with the hand at the top; exactly five fingers.
6. WHEEL ARM, upper arm: emerald sleeve segment drawn straight and vertical, rounded ends.
7. WHEEL ARM, forearm and hand in ONE piece: black-gloved hand firmly gripping a short polished chrome bar handle (the handle is part of this piece), drawn straight and vertical with the hand at the top; exactly five fingers.
8. FAN HAND: a black-gloved hand holding four throwing knives fanned out like playing cards, with the wrist and a short emerald sleeve cuff."""
P['thr_heads'] = f"""A character expression sheet for a 2D cut-out puppet: four HEADS of the masked knife thrower from the casino game KNIFE ASSISTANT, the SAME man as in the attached reference (black domino mask, sharp black waxed moustache, slicked black hair, strong jaw, big expressive cartoon face). {STYLE}
{SHEET}
Four heads in one row, exactly the same size and position, front three-quarter view, each with a neck below (to tuck into a shirt collar), no shoulders, no collar:
1. SLY GRIN: confident showman grin, eyes on the viewer.
2. FOCUS: aiming, one eye narrowed, lips pressed, moustache tense.
3. DELIGHT: mouth wide open in a triumphant laugh, eyebrows high.
4. BLINDFOLD: a ruby-red silk blindfold tied over his eyes on top of the domino mask, its knot tails at the side; a daring grin."""
P['bg16'] = f"""Background layer for a 16:9 casino game screen of KNIFE ASSISTANT: the inside of a big-top circus tent at night, EMPTY, painted lighter in value, hazier and much less detailed than a game board would be. {STYLE}
Show ONLY the tent and the stage: tall canvas stripes of pale mint-cream and soft emerald rising to the tent top, a luminous violet-blue haze, a soft cool-white glow in the centre behind where a big object will stand, empty curved tiers of teal audience benches very faintly suggested low on both sides, a glossy dark-teal painted plank stage floor across the bottom 18% reflecting the light. The CENTRE of the picture (x 22% to 78%, y 0% to 90%) is calm soft haze and canvas only: nothing stands there.
NO wheel, NO stand, NO posts, NO people, NO audience figures, NO spotlight beams, NO light-bulb garlands, NO rope, NO props, NO text, NO numbers. No dark vignette and no black areas: the whole picture is mid-to-light in value."""
P['bg9'] = P['bg16'].replace('16:9 casino game screen', 'vertical 9:16 (portrait phone) casino game screen').replace('(x 22% to 78%, y 0% to 90%)', '(x 5% to 95%, y 10% to 85%)').replace('bottom 18%', 'bottom 16%')
P['lights'] = """A light-effects sheet for compositing in a 2D casino game (KNIFE ASSISTANT, night circus): PURE BLACK background (#000000) everywhere, light shapes only, painted as soft glowing light, nothing else.
Arranged with wide black gaps, nothing touching:
1-2. Two long soft spotlight BEAMS (narrow at the top, wide at the bottom, soft feathered edges, fading out at the far end): one violet, one cool blue-violet; each tall, about 85% of the sheet height, slightly diagonal.
3. One wide cool-white top spotlight cone, vertical, soft, fading downward.
4. A soft round lens flare / glow of a spotlight lamp, cool white with a faint violet ring.
5. A soft drifting haze cloud, pale violet-white, wide and flat.
6. A soft circular bloom halo, ring shaped (bright thin ring fading inward and outward), cool white.
No objects, no lamps, no people, no text."""
P['crowd'] = f"""A game asset sheet for the background of the casino game KNIFE ASSISTANT (night circus big top). {STYLE}
{SHEET}
1. (top, full sheet width) a long horizontal strip of AUDIENCE SILHOUETTES: one row of seated spectators seen from behind and slightly from the side, heads and shoulders only, a few top hats, a feathered hat, a child on a shoulder, painted as soft dark teal-violet silhouettes with a thin cool rim light on their edges, slightly blurred, no faces visible; the bottom edge of the strip is a straight soft fade.
2. (second row, full sheet width) a second, smaller and fainter strip of distant audience silhouettes, more blurred.
3-5. Three drooping GARLANDS of tiny round cool-white light bulbs on thin dark wires, each a gentle catenary curve hanging between two end points, different lengths.
6. A ruby velvet ROPE barrier: two short polished chrome stanchion posts with a sagging ruby velvet rope between them.
7. An open black leather KNIFE CASE seen from the front at a slight angle, ruby satin lining, five spare throwing knives with ruby-corded handles lying in it."""
P['fx'] = """A special-effects sheet for compositing in a 2D casino game (KNIFE ASSISTANT): PURE BLACK background (#000000) everywhere, glowing effect shapes only, painted as luminous light, nothing else. Wide black gaps, nothing touching.
FIRE WHEEL effects (hot white cores, crimson-ruby and orange flames):
1. A perfect circular RING OF FLAMES seen straight-on (flames licking outward all around a thin circle), large, the circle is empty inside (black).
2. A single tall flame tongue, upright.
3. A loose cluster of glowing embers and sparks.
DEATH WHEEL effects (cold, eerie: pale ghostly green, violet and cold crimson):
4. A perfect circular RING of cold swirling ghostly mist seen straight-on, large, empty inside (black).
5. A narrow downward spotlight cone of cold crimson-violet light, soft edges.
6. A wisp of cold pale green-violet smoke, wide and flat.
No objects, no characters, no skulls, no text."""
P['logo'] = f"""The game logo "KNIFE ASSISTANT" for a casino game, on a fully transparent background, centred, filling 92% of the width. {STYLE}
Exactly two lines: "KNIFE" on top and "ASSISTANT" below, spelled exactly K-N-I-F-E and A-S-S-I-S-T-A-N-T. Fat rounded circus-poster letters in glossy ivory with a thick ruby-red outline, a deep emerald extruded 3D shadow underneath, small chrome highlights; one small polished steel throwing knife with a ruby-corded handle pierces through the first letter A of ASSISTANT diagonally; a few tiny cool-white sparkles. No other text, no background, no frame, no badge behind the letters."""
P['emblems'] = f"""A game UI asset sheet for the casino game KNIFE ASSISTANT: three round EMBLEMS (feature badges) in one row, each a perfect circle seen straight-on, all the same size, with wide transparent gaps between them. {STYLE}
Fully transparent background. No text, no letters, no numbers on any emblem.
1. BLINDFOLD ACT emblem: a round deep-emerald enamel badge with a polished chrome rim and small brass studs; in the middle a ruby-red silk blindfold tied in a knot, two crossed steel throwing knives (ruby-corded handles) behind it.
2. FIRE WHEEL emblem: a round deep-violet enamel badge with a polished chrome rim and small brass studs; in the middle a small emerald-and-ivory knife-throwing wheel whose rim is ringed with crimson and white-hot flames, one flaming knife stuck in it.
3. GOLD KNIVES emblem: a round deep-teal enamel badge with a polished GOLD rim and small brass studs; in the middle three solid gold throwing knives fanned out like playing cards, glowing softly, with small cool-white sparkles."""
P['cards'] = f"""Four separate feature ILLUSTRATIONS for the casino game KNIFE ASSISTANT, arranged in a 2 x 2 grid, each a landscape 4:3 rectangle with square corners filling its quarter of the sheet, with a thin gap of pure transparent background between them. Each illustration is a full painted scene filling its own rectangle. The characters are the SAME as in the attached reference: the glamorous assistant (sleek black bob, tall black-and-ruby feather plume, ruby sequinned high-collared catsuit, black opera gloves) and the masked knife thrower (black domino mask, waxed moustache, emerald tailcoat with ruby lining). {STYLE}
No text, no letters, no numbers in any illustration.
1. BLINDFOLD ACT: the thrower, his eyes covered by a ruby silk blindfold over his mask, a knife raised ready to throw, grinning; behind him the edge of the emerald-and-ivory wheel with the assistant cuffed to it, one eyebrow arched; silhouettes of an applauding audience; violet spotlight.
2. FIRE WHEEL: the giant knife-throwing wheel seen from the front with its whole rim ringed by crimson and white-hot flames, the assistant cuffed in the middle, calm and daring; flaming knives stuck in the wheel; embers.
3. DEATH WHEEL: roles reversed: the thrower is cuffed to the wheel, sweating, eyes wide; in the foreground the assistant, freed, stands with her back half turned to the viewer and a gleaming throwing knife raised, a cold confident smile over her shoulder; cold violet and crimson light.
4. GOLD KNIVES: the thrower's black-gloved hand fanning out five solid gold throwing knives that glow warmly, golden sparkles, the wheel softly blurred behind."""
P['panels'] = f"""Four separate small ILLUSTRATIONS for the intro screen of the casino game KNIFE ASSISTANT, arranged in a 2 x 2 grid, each a landscape 3:2 rectangle filling its quarter of the sheet with a thin gap of pure transparent background between them. Each is a simple, bold, readable painted vignette (one idea each, big shapes). Characters, wheel and knives are the SAME as in the attached reference. {STYLE}
No text, no letters, no numbers anywhere.
1. THE KNIFE WHEEL AND THE HAIR'S BREADTH: the wheel with the assistant cuffed to it; steel knives stuck in the outer ivory/emerald ring, the sapphire/violet middle ring and one in the glowing ruby band that hugs her silhouette right beside her arm.
2. GOLD KNIVES: a solid gold glowing knife flying toward the wheel, golden sparkles and a golden trail, the wheel blurred behind it.
3. BLINDFOLD ACT: the thrower blindfolded with a ruby silk blindfold over his mask, a knife between his fingers, a spotlight on him, applauding audience silhouettes behind.
4. HAIR'S BREADTH CLOSE-UP: the assistant's face, eyes wide, a knife just stuck a finger's width from her ear, splinters flying."""
P['card_death'] = f"""A single landscape 4:3 feature ILLUSTRATION for the casino game KNIFE ASSISTANT, a full painted scene filling the whole canvas edge to edge. The characters are the SAME as in the attached reference: the glamorous assistant (sleek black bob, tall black-and-ruby feather plume, ruby sequinned high-collared long-sleeved catsuit, black opera gloves) and the masked knife thrower (black domino mask, waxed moustache, emerald tailcoat with ruby lining). {STYLE}
DEATH WHEEL, roles reversed: in the background the thrower is cuffed spread-eagled to the emerald-and-ivory knife wheel, sweating, eyes wide behind his mask. In the foreground on the right the assistant, freed, stands FACING THE VIEWER (front three-quarter view, upper body and head, from the waist up), one gloved hand raising a gleaming throwing knife beside her face, the other hand on her hip, one eyebrow arched with a cold confident smile. Elegant and dangerous, fully covered, not sexualised: no emphasis on chest or hips, no rear view. Cold violet and crimson light, a single spotlight.
No text, no letters, no numbers."""
P['store_bg16'] = """A 16:9 background illustration for a casino game tile (KNIFE ASSISTANT): the inside of a glamorous big-top circus tent at night, EMPTY: bright and high quality, semi-realistic richly painted, cinematic. Emerald and mint-cream canvas stripes rising to the tent top, strings of cool-white light bulbs, crossing violet spotlight beams, cool-white bokeh, a soft luminous haze in the centre, glossy dark-teal stage floor reflecting the lights, empty audience tiers softly blurred in the distance. Dominant colours emerald, teal, violet and ivory with small ruby accents.
NO wheel, NO target, NO game board, NO people, NO text, NO numbers, NO logo, NO frame. No dark vignette and no black edges: the picture is bright all the way to the borders."""
P['store_bg34'] = P['store_bg16'].replace('A 16:9 background', 'A 3:4 portrait background')
P['fg34'] = """A 3:4 portrait game tile FOREGROUND layer on a fully transparent background, for the casino game KNIFE ASSISTANT. The woman is the SAME character in the SAME pose and attitude as in the attached cover draft: sleek black bob, tall black-and-ruby feather plume, dark red lips, high-collared ruby sequinned catsuit, long black opera gloves, both wrists raised in chrome cuffs, one eyebrow arched, a cool knowing half-smile straight at the viewer. Two steel throwing knives with ruby-corded handles pierce the air right beside her head (one a finger's width from her left ear, one just above the other side of her plume), exactly as in the draft. Semi-realistic, richly textured and dramatically lit: detailed painted skin, glossy hair, sparkling sequins, cinematic violet rim light and cool white key light. Glamorous, elegant and dangerous; fully covered, not sexualised.
FRAMING: chest-up, centred, the character fills the whole canvas: top of the plume 3% from the top edge, eyes at about y 26%, chin at about y 42%; her raised cuffed arms and the knives stay inside the middle 90% of the width; her sequinned chest and shoulders continue down to the bottom edge.
EVERYTHING else is fully transparent: NO wheel, NO background, NO bokeh, NO glow haze behind her, NO text, NO numbers, NO frame."""
P['fg16'] = P['fg34'].replace('A 3:4 portrait game tile FOREGROUND layer', 'A 16:9 landscape game tile FOREGROUND layer').replace(
 "FRAMING: chest-up, centred, the character fills the whole canvas: top of the plume 3% from the top edge, eyes at about y 26%, chin at about y 42%; her raised cuffed arms and the knives stay inside the middle 90% of the width; her sequinned chest and shoulders continue down to the bottom edge.",
 "FRAMING (16:9): waist-up, the character stands on the RIGHT half of the canvas (her face at about x 66%, y 30%), filling the full height: top of the plume 3% from the top edge, her body continues down to the bottom edge; her raised cuffed arms spread to both sides (from about x 38% to x 96%); the left 35% of the canvas stays empty and transparent.")
for k, v in P.items():
    open(os.path.join(H, k + '.txt'), 'w', encoding='utf8').write(v.strip() + '\n')
print(len(P), 'prompts')
