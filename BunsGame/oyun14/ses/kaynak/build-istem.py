# Builds ses/kaynak/istem.json for Peacock Limelight (BG43). Run: python ses/kaynak/build-istem.py
# Rule 30 (ORTAK-4aralik): at most 2,700 ElevenLabs credits for the game. Frequent small events (reel, land, tick) are
# synthesised by sentez.py (no "t": the generator skips them); ElevenLabs only for identity events (the peacock, the fan,
# the curtain, bonus entry, big wins, ambience, music).
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))

CHAR = {
  "reel": {"centroid": [150, 6000], "maxHigh": 0.4, "maxSub": 0.6, "maxTone": 0.92},
  "land": {"centroid": [150, 6500], "maxHigh": 0.45, "maxSub": 0.6, "maxTone": 0.9},
  "win": {"centroid": [200, 7000], "maxHigh": 0.5, "maxSub": 0.5},
  "multiplier": {"centroid": [150, 6500], "maxHigh": 0.45, "maxSub": 0.6},
  "voice": {"centroid": [100, 5000], "maxHigh": 0.35, "maxSub": 0.6},
  "big": {"maxHigh": 0.5, "maxSub": 0.6},
}
meta = {
  "note": "Peacock Limelight (BG43, BunsGame) game sound pack. World: a 1920s art-deco cabaret stage in purple and teal; a peacock showgirl in a sequined corset and cream gloves sits on a swing and fans her tail; her tail feathers fly onto the reels as WILD multipliers, the Limelight lamp above the board grows. Velvet curtains, sequins, champagne coupes, pearls, a vintage ribbon microphone, theatre spotlights, swing jazz. UI sounds are NOT here (brand set ui_* comes from kits/bunsgame-ui/ses). Synthesised raw takes (sentez.py): spin_start, reel_stop, anticipation, anticipation_end, land_letter, land_high, spot_land, count_tick. Tools: kits/ses/araclar (ses-uret.js -> ses-master.py -> ses-denetim.py). Event names are the contract with game/sahne-oyun.js (SESLER) and the symbol clips.",
  "pack": "peacock-limelight", "brand": "buns", "model": "eleven_text_to_sound_v2", "pi": 0.6,
  "formats": ["webm", "mp3"],
  "groups": {"voice": {"cap": 1, "fade": 0.06}},
  "suffix": {
    "reel": "Real foley recording, close microphone, clear, very short, dry, no reverb, no music, no voice, no background noise.",
    "land": "Real foley recording, close microphone, clear, very short, dry, no reverb, no echo, no music, no voice, no background noise.",
    "win": "Real foley recording, close microphone, clear and full, short, dry, no reverb, no voice, no background noise.",
    "multiplier": "Real foley recording, close microphone, clear and full, starts instantly on the hit, dry, no reverb, no voice, no background noise.",
    "big": "Punchy cartoon film sound design, clear and full, starts instantly, no voice, no speech, no singing, no crowd.",
    "voice": "One single cartoon bird character voice, close microphone, clear, dry, no words, no speech, no music, no background noise.",
    "ambience": "Seamless loop, steady and even, soft and low, no music, no voice, no sudden events, no hiss, no wind.",
  },
  "character": CHAR,
}
L = lambda *a: list(a)
ev = {}


def E(name, role, s, n, t=None, **k):
    d = dict(role=role, s=s, n=n, **k)
    if t:
        d['t'] = t
    ev[name] = d


# ---- synthesised (sentez.py), no prompt
E('spin_start', 'reel', 0.4, 3, p=1, cap=1, gap=0.08)
E('reel_stop', 'reel', 0.35, 5, p=1, cap=3, gap=0.05)
E('anticipation', 'reel', 4, 2, p=2, loop=True, cap=1, db=-25, duck=[3, 0.7])
E('anticipation_end', 'land', 0.5, 3, p=2, cap=1)
E('land_letter', 'land', 0.2, 4, p=1, cap=3, gap=0.04, db=-19)
E('land_high', 'land', 0.36, 3, p=2, cap=2, gap=0.06, db=-18)
E('spot_land', 'land', 0.45, 3, p=1, cap=2, gap=0.06, db=-16)
E('count_tick', 'win', 0.22, 4, p=1, body=0, db=-18, tonal=True, series={"scale": [0, 2, 4, 7, 9], "max": 24, "reset": 0.7})

# ---- ElevenLabs: the peacock, her tail, the stage
E('fan_open', 'multiplier', 1.0, 2, L(
  "A large ostrich-feather fan snapped open in one fast sweep: a full soft feathery whoosh ending in a light flutter, close-up.",
  "A big peacock spreading its tail feathers in one motion: a rustling feathery fwoosh and a soft quiver of quills, close-up.",
  "A burlesque dancer flicking open two big feather fans: a quick airy rush of feathers and a soft clack of the fan sticks, close-up."), p=2, cap=1, gap=0.2, peaky=True, character={'centroid': [100, 6500], 'maxHigh': 0.45, 'maxSub': 0.88})
E('feather_throw', 'multiplier', 0.6, 3, L(
  "A single long feather flung through the air: a quick soft airy swish, close-up.",
  "A peacock tail feather thrown like a dart: a short fast feathery whoosh, close-up.",
  "A long plume whipped through the air: one quick soft swoosh with a light flutter, close-up.",
  "A feather quill flicked fast past the microphone: a short airy zip, close-up."), p=1, cap=2, gap=0.06)
E('feather_stick', 'land', 0.5, 4, L(
  "A feather quill stuck into a velvet cushion: one soft muffled thup with a tiny quiver, close-up.",
  "A dart with a feather tail hitting a padded velvet board: one soft thock, close-up.",
  "A long feather landing on a sequined cushion: one soft papery pat and a tiny sequin rattle, close-up.",
  "A quill pen stabbed into a cork board covered with velvet: one short soft thunk, close-up."), p=1, cap=3, gap=0.04, db=-20, peaky=True, character={'centroid': [100, 6500], 'maxHigh': 0.45, 'maxSub': 0.88})
E('gold_feather', 'multiplier', 1.0, 2, L(
  "A golden feather lands and glints: a soft feathery thup followed by a warm sparkling glass chime shimmer, close-up.",
  "A shining gold plume touches down: a soft whump and a bright crystal wind chime sparkle, warm and full, close-up."), p=2, cap=1, character={'centroid': [150, 8500], 'maxHigh': 0.5, 'maxSub': 0.7})
E('mult_stamp', 'multiplier', 0.8, 2, L(
  "A loud brass hotel desk bell hit hard once: one bright full ding with a warm ring, close-up.",
  "A big brass gong tapped firmly once: one loud warm bong with a bright shimmer, close-up.",
  "A vibraphone and a small cymbal hit together once, loud, bright and full, ringing briefly."), p=2, cap=2, gap=0.08, body=0.35)
E('mult_big', 'multiplier', 1.0, 2, L(
  "A huge brass gong hit softly once with a big felt mallet and a shimmer of small bells: full, warm and bright, close-up.",
  "A big orchestra cymbal and a timpani hit together once, short, full and bright, with a warm ring."), p=2, cap=1, gap=0.15, body=0.6)
E('limelight_up', 'multiplier', 1.0, 3, L(
  "A big old theatre spotlight switched on: a heavy clunk and an electric hum rising quickly in pitch, warm, close-up.",
  "A carbon arc stage lamp igniting: a crackling buzz that swells and brightens, then settles, close-up.",
  "An old theatre lamp warming up fast: a heavy switch clack and a rising bright electric whir, close-up."), p=2, cap=1, gap=0.2)
E('spot_on', 'win', 0.6, 2, L(
  "A big metal theatre spotlight switched on: a loud bright metallic clack followed by a full warm electric hum swelling, close-up.",
  "A heavy metal light switch thrown with force and a big lamp buzzing to life: loud clank and a full rising hum, close-up.",
  "A stage spotlight iris opened fast: a loud metallic shing and a warm humming glow, close-up."), p=2, cap=1, gap=0.15, body=0.3, peaky=True)
E('bow_sweep', 'big', 1.2, 2, L(
  "A huge feathered tail swept across a wooden stage in one long move: a big rushing whoosh of feathers ending in a soft thump, close-up.",
  "A long heavy velvet train dragged fast across a stage floor with feathers: a big swooping swish and a soft landing, close-up."), p=2, cap=1, duck=[1.2, 0.7], character={'maxHigh': 0.5, 'maxSub': 0.9})
E('curtain_open', 'big', 1.2, 2, L(
  "Heavy red velvet theatre curtains pulled open fast on brass rings: a deep fabric swoosh and a rattle of curtain rings, close-up.",
  "A big stage curtain swept aside: a long heavy cloth whoosh with sliding metal rings, close-up."), p=2, cap=1)
E('curtain_close', 'big', 1.2, 2, L(
  "Heavy velvet theatre curtains drawn shut on brass rings: a deep fabric swish and rings sliding to a stop, close-up.",
  "A big stage curtain dropped down fast: a heavy cloth whump and a soft thud on the floor, close-up."), p=2, cap=1, peaky=True)

# symbol win stories
E('sym_coupe', 'win', 0.8, 2, L(
  "A champagne cork popped and the wine fizzing into a crystal coupe: a soft pop then a bright bubbly fizz, close-up.",
  "Two crystal champagne coupes clinked together: one clear ringing clink and a soft fizz, close-up.",
  "Champagne poured into a tall glass tower: a lively fizzing splash and a glass ting, close-up."), p=2, cap=1, gap=0.15, body=0.3)
E('sym_glove', 'win', 0.7, 3, p=2, cap=1, gap=0.15, body=0.3, character={'centroid': [200, 10500], 'maxHigh': 0.62, 'maxSub': 0.5})
E('sym_necklace', 'win', 0.8, 3, L(
  "A long pearl necklace swung and poured into a crystal dish: a cascading soft rattle of pearls, close-up.",
  "A string of glass beads and a crystal pendant swinging: a delicate tinkling shimmer, close-up.",
  "A diamond pendant on a chain dropped into a velvet box: a light jingle and a soft pat, close-up."), p=2, cap=1, gap=0.15, body=0.3, character={'centroid': [200, 10500], 'maxHigh': 0.62, 'maxSub': 0.5})
E('sym_mic', 'win', 0.8, 3, p=2, cap=1, gap=0.15, body=0.3)

# peacock voice (no words)
E('peacock_call', 'voice', 0.9, 3, L(
  "A cheerful cartoon peacock showgirl gives one short proud call, a musical bird squawk going up, playful and bright.",
  "A cute cartoon peacock lets out a short happy 'ka-ah' call, bright and showy.",
  "A flirty cartoon bird diva gives one short sung coo going up and down, playful."), p=2, cool=1.5, turbo=False, group='voice')
E('giggle', 'voice', 0.8, 3, L(
  "A cute cartoon bird giggles a short bubbly trill of delight, high and playful.",
  "A flirty cartoon peacock chuckles a short warm cooing giggle.",
  "A happy cartoon bird lets out a short trilling chirp of laughter."), p=2, cool=1.5, turbo=False, group='voice')
E('kiss', 'voice', 0.5, 3, L(
  "A cartoon character blows one loud playful air kiss: a single 'mwah' kiss smack, no words.",
  "One short cartoon kiss smack sound with a tiny cute sparkle, close-up.",
  "A flirty cartoon blown kiss: one wet smack and a soft breathy puff, close-up."), p=2, cool=1.5, turbo=False, group='voice', character={'centroid': [100, 5600], 'maxHigh': 0.38, 'maxSub': 0.6})
E('sigh', 'voice', 0.9, 2, L(
  "A cute cartoon bird gives one short disappointed sigh-coo going down, soft.",
  "A cartoon peacock diva lets out one short pouty 'hmph' coo, soft and comic."), p=3, cool=3, turbo=False, group='voice')

# wins
E('win_small', 'win', 0.7, 3, L(
  "A few crystal champagne glasses clinked together and a soft bright chime: short and pleasant, close-up.",
  "A few pearls dropped into a wooden bowl with a soft warm vibraphone note, close-up.",
  "A vibraphone plays two quick bright cheerful notes over a light glass clink."), p=1, cap=2, gap=0.08)
E('win_mid', 'win', 1.0, 3, L(
  "A jazzy vibraphone rising three notes with a soft brushed cymbal swell and a glass clink, warm and cheerful.",
  "A small brass section plays one short happy cabaret stab with a cymbal tap, bright and warm.",
  "A tinkling piano glissando up and a champagne cork pop, cheerful and short."), p=2, cap=2, gap=0.1, body=0.45, character={'centroid': [200, 8000], 'maxHigh': 0.5, 'maxSub': 0.5})
E('win_big', 'win', 1.4, 3, L(
  "A short swing big band brass fanfare hit with a drum fill and a cymbal crash, bright, warm and full.",
  "A cabaret orchestra plays one short triumphant 'ta-daa' with trumpets, drums and a glittering chime.",
  "A jazzy brass flourish with a snare roll and a shimmering cymbal, short, full and joyful."), p=2, cap=1, gap=0.2, body=0.7)
E('count_end', 'win', 1.0, 3, L(
  "An old brass cash register bell ding with a drawer sliding open and a soft coin rattle, warm and full, close-up.",
  "A big brass stage bell struck once with a shower of coins on a tray, bright and warm, close-up.",
  "A drum rimshot and a brass cymbal choke, one short cheerful button ending."), p=2, cap=1, body=0.4, db=-14, character={'centroid': [200, 7600], 'maxHigh': 0.5, 'maxSub': 0.5})

# feature moments
E('retrigger', 'multiplier', 1.0, 2, L(
  "A spotlight clack and a quick bright harp glissando rising with a soft cymbal swell, exciting and short.",
  "A theatre bell rings twice with a quick snare roll and a cymbal hit, bright, short."), p=3, cap=1, body=0.4)
E('floor_topup', 'win', 1.2, 2, L(
  "A heavy brass cash drawer slammed shut and a cascade of coins poured into it, full and warm, close-up.",
  "A heavy cloth bag of big brass coins thumped down on a wooden counter: one full warm thud and a short low jingle, close-up."), p=3, cap=1, body=0.5)
E('bonus_enter', 'big', 2.5, 2, L(
  "A grand cabaret stage reveal: a drum roll building fast into a big swing brass fanfare and a cymbal crash, bright and exciting.",
  "Theatre curtains swoosh open into a big band 'ta-da' with trumpets, a harp sweep and a cymbal, glamorous and exciting."), p=3, cap=1, duck=[2.5, 0.45])
E('bonus_intro', 'big', 2.5, 2, L(
  "A sparkling harp glissando and a soft drum roll rising into a warm brass chord with chimes, glamorous and dreamy.",
  "A swing band vamp: brushed drums, an upright bass walk and a muted trumpet rising into a bright chord, glamorous."), p=3, cap=1, duck=[2.5, 0.5])
E('bonus_exit', 'big', 2.0, 2, L(
  "A big band plays a short final cadence 'ba-da-bam' with a cymbal crash and a long warm brass chord, applause-free.",
  "Theatre curtains swish closed over a warm brass chord and a soft cymbal roll ending."), p=3, cap=1, duck=[2, 0.6], body=0.4)
E('bonus_card', 'big', 1.0, 2, L(
  "A quick snare drum roll and a cymbal hit with a sparkle chime, short and bright.",
  "A spotlight clack and a bright brass stab with a glittering chime, short."), p=3, cap=1, body=0.3, duck=[1, 0.7], db=-14, peaky=True)
E('total_card', 'big', 1.5, 2, L(
  "A swing band final hit: brass chord, drum fill and cymbal crash with a coin shower, bright, full and joyful.",
  "A big brass 'ta-daa' with timpani and glittering chimes, triumphant and short."), p=3, cap=1, duck=[1.5, 0.6], body=0.5, db=-13)
E('bigwin_1', 'big', 3.0, 2, L(
  "A swing big band bursts into a bright brassy fanfare with a driving drum beat and a shower of coins, exciting, keeps going.",
  "A glamorous cabaret orchestra plays an upbeat brassy celebration with cymbals, chimes and coins pouring, exciting."), p=3, cap=1, duck=[3, 0.45])
E('bigwin_2', 'big', 4.0, 1, L(
  "A bigger swing band celebration: soaring trumpets, pounding drums, cymbal crashes and a cascade of coins, more and more exciting."), p=3, cap=1, duck=[4, 0.4], body=1.0)
E('bigwin_3', 'big', 5.0, 1, L(
  "An epic cabaret showstopper: full orchestra and big band, timpani rolls, soaring brass and huge cymbal crashes with a flood of coins and sparkles, triumphant."), p=3, cap=1, duck=[5, 0.35], body=1.2)
E('bigwin_max', 'big', 5.5, 1, L(
  "The grand finale of a glamorous show: a huge triumphant orchestra and big band climax, timpani, gong, soaring brass, cymbals and an avalanche of coins and sparkles, the biggest moment."), p=3, cap=1, duck=[5.5, 0.3], body=1.4)
# amb_cabaret removed (karar: ajan): ElevenLabs returned near-silence twice; no constant bed under the music

music = {
  "base": {"t": "Sultry, playful 1920s cabaret swing instrumental for a glamorous peacock burlesque show on an art-deco stage: brushed swing drums, walking upright bass, a sly muted trumpet melody, a smoky clarinet, stride piano and soft vibraphone. Flirty and elegant, relaxed groove. 112 BPM, 4/4, D minor with jazzy chords. Steady energy from the very first bar, no intro, no build-up, no breakdown, no outro, no fade out; a seamless loop, no vocals.",
           "ms": 30000, "bpm": 112, "beats": 4, "maxLoop": 26},
  "bonus": {"t": "Up-tempo big band swing showstopper instrumental, the grand finale of a glamorous peacock cabaret revue: driving swing drums with ride cymbal, a fast walking bass, punchy brass section riffs, soaring trumpet lead, stride piano and glittering vibraphone. Exciting, bold and joyful. 144 BPM, 4/4, F major. Full energy from the very first bar, no intro, no build-up, no breakdown, no outro, no fade out; a seamless loop, no vocals.",
            "ms": 26000, "bpm": 144, "beats": 4, "maxLoop": 23},
}
json.dump({"meta": meta, "events": ev, "music": music}, open(os.path.join(HERE, 'istem.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
el = [e for e in ev.values() if 't' in e]
print(len(ev), 'events,', len(el), 'from ElevenLabs:', sum(e['n'] for e in el), 'takes,', round(sum(e['n'] * e['s'] for e in el), 1), 's ~',
      round(sum(e['n'] * e['s'] for e in el) * 10), 'credits; music ~', round(sum(m['ms'] for m in music.values()) / 1000 * 15), 'credits')
