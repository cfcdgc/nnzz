# v0.3.0 (29 Nov 2026): the background's bats get a wing flutter (3 takes). Adds the event to istem.json (idempotent).
import json, os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'istem.json')
d = json.load(open(p, encoding='utf8'))
d['events']['bat_flutter'] = {"role": "land", "s": 1.4, "n": 3, "p": 3, "cap": 1, "db": -24,
  "t": ["Light, quick, papery wing flutter of a tiny bat passing close by, crisp high rustle of thin wings, no thump, no squeak, no voice.",
        "A tiny bat's thin wings flapping fast and lightly as it flits past, crisp airy flutter, no low thump, no squeak, no voice.",
        "Quick crisp fluttering of small thin leathery wings flying past the microphone, light and airy, no bass, no squeak, no voice."]}  # second wording (29 Nov): the first takes were 66-97 % under 150 Hz
json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('bat_flutter added')
# third wording (29 Nov) for takes 1 and 2: the second wording was too bright (centroid 7-11 kHz = hiss-like, rejected by the
# master); take 3 of the second wording passed and stays. Written straight into istem.json by the run (see NOTLAR v0.3.0).
# DROPPED (29 Nov, karar: ajan): three wordings, 8 takes, 112 credits; the master passed only one take (the others were all
# rumble under 150 Hz or hiss over 7 kHz). A "land" event with one take is red in ses-denetim and a single sample every 6-12 s
# would repeat; the bats fly silently. The event was removed from istem.json and the pack; raw takes stay in ses/kaynak/ham.
