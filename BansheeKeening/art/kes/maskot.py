"""Writes game/assets/maskot.json: the banshee as one cut-out puppet (Sahne.Kukla). Origin (0, 0) = the neck joint.
Parts (z): hair 0 (on the head, behind it), dress 1 (the body), armL/armR 2 (forearms, their elbow ends inside the sleeves),
sleeveL/sleeveR 3 (hang from the shoulders under the shawl), head 4 + head_scream 4.1 (cross-faded), eyes 4.2 (glow),
shawl 5 (over the shoulders, the sleeve tops and the neck's foot). Units = the board group's units (the frame is 929 tall)."""
import json
def P(name, tex, size, pivot, x, y, z, parent=None, **k):
    d = {"name": name, "tex": tex, "size": size, "pivot": pivot, "x": x, "y": y, "z": z}
    if parent: d["parent"] = parent
    d.update(k); return d
parts = [
    P("dress", "maskot/dress", [230, 359], [0.53, 0.03], 0, 0, 1),
    P("hair", "maskot/hair", [400, 255], [0.5, 0.1], 0, -190, 0, "head", spring={"stiffness": 40, "damping": 5, "gain": 0.8, "rotGain": 0.6, "max": 10}, dir=90, len=200),
    P("head", "maskot/head", [270, 262], [0.5, 0.93], 0, 22, 4, "dress", arc=[-14, 14]),
    P("head_scream", "maskot/head_scream", [270, 262], [0.5, 0.93], 0, 0, 4.1, "head", hide=True),
    {"name": "eyes", "tex": "fx/glow_white", "size": [150, 70], "x": 0, "y": -128, "z": 4.2, "parent": "head", "aux": True, "blend": "add", "tint": "#40fff0", "alpha": 0.35},
    P("sleeveL", "maskot/sleeveL", [199, 231], [0.85, 0.04], -88, 22, 3, "dress", arc=[-60, 20]),
    P("sleeveR", "maskot/sleeveR", [204, 231], [0.15, 0.04], 88, 22, 3, "dress", arc=[-20, 60]),
    P("armL", "maskot/armL", [111, 210], [0.25, 0.97], -95, 172, 2, "sleeveL", rot=190, arc=[-40, 110]),
    P("armR", "maskot/armR", [111, 210], [0.77, 0.97], 97, 172, 2, "sleeveR", rot=170, arc=[-110, 40]),
    P("shawl", "maskot/shawl", [357, 287], [0.5, 0.04], 0, 8, 5, "dress"),
]
def K(*kv): return [list(x) for x in kv]
def scream_face(t0, t1, fade=0.1):
    """cross-fade calm -> screaming face (>= 6 frames each way) and back"""
    return {"head_scream": {"alpha": [[t0, 0], [t0 + fade, 1], [t1, 1], [t1 + fade, 0]]}, "eyes": {"alpha": [[t0, 1], [t0 + fade, 2.6], [t1, 2.4], [t1 + fade + 0.1, 1]]}}
def merge(*ds):
    o = {}
    for d in ds:
        for k, v in d.items(): o.setdefault(k, {}).update(v)
    return o
clips = {}
# idle: the ghost floats (slow bob), the hair drifts, hands sway a little, head tilts now and then
clips["idle"] = {"dur": 4.8, "loop": True, "tracks": {
    "$root": {"y": K([0, 0], [1.2, -7], [2.4, 0], [3.6, -5], [4.8, 0])},
    "head": {"rot": K([0, 0], [1.6, -3], [3.2, 2], [4.8, 0])},
    "sleeveL": {"rot": K([0, 0], [1.2, -3], [2.4, 0], [3.6, -2], [4.8, 0])}, "sleeveR": {"rot": K([0, 0], [1.2, 3], [2.4, 0], [3.6, 2], [4.8, 0])},
    "armL": {"rot": K([0, 0], [1.4, 6], [2.8, -2], [4.8, 0])}, "armR": {"rot": K([0, 0], [1.4, -6], [2.8, 2], [4.8, 0])},
    "eyes": {"alpha": K([0, 1], [2.4, 1.5], [4.8, 1])}}}
# spin: a short lean toward the board (her right side is the board in 16:9)
clips["spin"] = {"dur": 0.8, "tracks": {"$root": {"y": K([0, 0], [0.2, 6], [0.45, -10, "out"], [0.8, 0])},
    "head": {"rot": K([0, 0], [0.2, 3], [0.45, -6, "out"], [0.8, 0])}, "armL": {"rot": K([0, 0], [0.25, -8], [0.5, 14, "out"], [0.8, 0])}}}
# scream (a banshee lands): crouch, arms fling up and out, face screams, hair flares, settle
up = {"sleeveL": {"rot": K([0, 0], [0.2, 6], [0.42, -38, [0.32, 0, 0.25, 1.35]], [1.1, -34], [1.5, 0])},
      "sleeveR": {"rot": K([0, 0], [0.2, -6], [0.42, 38, [0.32, 0, 0.25, 1.35]], [1.1, 34], [1.5, 0])},
      "armL": {"rot": K([0, 0], [0.2, -10], [0.44, 70, [0.32, 0, 0.25, 1.35]], [1.1, 64], [1.55, 0])},
      "armR": {"rot": K([0, 0], [0.2, 10], [0.44, -70, [0.32, 0, 0.25, 1.35]], [1.1, -64], [1.55, 0])}}
clips["scream"] = {"dur": 1.7, "tracks": merge(up, scream_face(0.3, 1.15), {
    "$root": {"y": K([0, 0], [0.22, 10, "sine"], [0.45, -22, "out"], [1.1, -18], [1.5, 0]), "sy": K([0, 1], [0.22, 0.95], [0.45, 1.05, "out"], [1.1, 1.03], [1.5, 1])},
    "head": {"rot": K([0, 0], [0.22, 4], [0.45, -5, "out"], [0.7, 3], [0.9, -2], [1.1, 0])}}),
    "build": [["shake", {"at": 0.45, "dur": 0.6, "amp": 1.6, "freq": 24}]], "events": [[0.42, "fx", "ciglik", {"part": "head"}]]}
# walk (the Keen moves): she sweeps one arm toward the board, the columns walk
clips["walk"] = {"dur": 1.0, "tracks": {"sleeveL": {"rot": K([0, 0], [0.18, 4], [0.4, -26, "out"], [0.75, -20], [1.0, 0])},
    "armL": {"rot": K([0, 0], [0.18, -6], [0.4, 48, "out"], [0.75, 40], [1.0, 0])}, "head": {"rot": K([0, 0], [0.2, 3], [0.42, -7, "out"], [1.0, 0])},
    "$root": {"y": K([0, 0], [0.18, 5], [0.4, -8, "out"], [1.0, 0])}}}
# absorb (a banshee leaves the window: its multiplier flies into the rose): arms gather in, head tips back
clips["absorb"] = {"dur": 1.1, "tracks": {"sleeveL": {"rot": K([0, 0], [0.2, -14], [0.5, 10, "out"], [1.1, 0])}, "sleeveR": {"rot": K([0, 0], [0.2, 14], [0.5, -10, "out"], [1.1, 0])},
    "armL": {"rot": K([0, 0], [0.2, 30], [0.5, -16, "out"], [1.1, 0])}, "armR": {"rot": K([0, 0], [0.2, -30], [0.5, 16, "out"], [1.1, 0])},
    "head": {"rot": K([0, 0], [0.25, -4], [0.55, 4], [1.1, 0])}, "eyes": {"alpha": K([0, 1], [0.4, 2.4], [1.1, 1])}, "$root": {"y": K([0, 0], [0.3, -10], [1.1, 0])}}}
# anticipate (loop while reels slow): half-raised claws trembling, eyes bright
clips["anticipate"] = {"dur": 0.7, "loop": True, "tracks": {"sleeveL": {"rot": K([0, -14], [0.35, -18], [0.7, -14])}, "sleeveR": {"rot": K([0, 14], [0.35, 18], [0.7, 14])},
    "armL": {"rot": K([0, 30], [0.175, 34], [0.35, 28], [0.525, 35], [0.7, 30])}, "armR": {"rot": K([0, -30], [0.175, -34], [0.35, -28], [0.525, -35], [0.7, -30])},
    "head": {"rot": K([0, -2], [0.35, 2], [0.7, -2])}, "eyes": {"alpha": K([0, 1.8], [0.35, 2.4], [0.7, 1.8])}, "$root": {"y": K([0, -6], [0.35, -9], [0.7, -6])}}}
clips["react_small"] = {"dur": 0.9, "tracks": {"$root": {"y": K([0, 0], [0.15, 4], [0.35, -10, "out"], [0.9, 0])}, "head": {"rot": K([0, 0], [0.15, -3], [0.35, 5, "out"], [0.6, -2], [0.9, 0])},
    "armR": {"rot": K([0, 0], [0.15, 6], [0.35, -26, "out"], [0.9, 0])}, "sleeveR": {"rot": K([0, 0], [0.35, 10, "out"], [0.9, 0])}, "eyes": {"alpha": K([0, 1], [0.35, 2], [0.9, 1])}}}
clips["react_big"] = {"dur": 1.6, "tracks": merge(up, scream_face(0.32, 1.05), {"$root": {"y": K([0, 0], [0.22, 12, "sine"], [0.46, -28, "out"], [1.05, -22], [1.5, 0]),
    "sx": K([0, 1], [0.22, 1.04], [0.46, 0.97, "out"], [1.1, 0.99], [1.5, 1])}, "head": {"rot": K([0, 0], [0.22, -4], [0.46, 6, "out"], [0.8, -3], [1.2, 0])}}),
    "events": [[0.46, "fx", "ciglik", {"part": "head"}]]}
# bonus: the long keen; arms wide, a second breath, eyes blazing
clips["bonus"] = {"dur": 2.1, "tracks": merge(scream_face(0.3, 1.75), {
    "sleeveL": {"rot": K([0, 0], [0.22, 8], [0.46, -44, [0.32, 0, 0.25, 1.35]], [1.2, -40], [1.4, -46], [1.8, -40], [2.1, 0])},
    "sleeveR": {"rot": K([0, 0], [0.22, -8], [0.46, 44, [0.32, 0, 0.25, 1.35]], [1.2, 40], [1.4, 46], [1.8, 40], [2.1, 0])},
    "armL": {"rot": K([0, 0], [0.22, -12], [0.48, 90, [0.32, 0, 0.25, 1.35]], [1.2, 84], [1.4, 94], [1.8, 86], [2.1, 0])},
    "armR": {"rot": K([0, 0], [0.22, 12], [0.48, -90, [0.32, 0, 0.25, 1.35]], [1.2, -84], [1.4, -94], [1.8, -86], [2.1, 0])},
    "$root": {"y": K([0, 0], [0.22, 14, "sine"], [0.48, -30, "out"], [1.4, -34], [1.8, -26], [2.1, 0])}, "head": {"rot": K([0, 0], [0.48, -4], [1.0, 3], [1.6, -2], [2.1, 0])}}),
    "build": [["shake", {"at": 0.5, "dur": 0.9, "amp": 1.8, "freq": 22}]], "events": [[0.48, "fx", "ciglik", {"part": "head"}]]}
# expand (The Last Keen: the arch widens): arms push outward, slow and strong
clips["expand"] = {"dur": 1.5, "tracks": {"sleeveL": {"rot": K([0, 0], [0.3, 6], [0.8, -30, "inOut"], [1.2, -26], [1.5, 0])}, "sleeveR": {"rot": K([0, 0], [0.3, -6], [0.8, 30, "inOut"], [1.2, 26], [1.5, 0])},
    "armL": {"rot": K([0, 0], [0.3, -14], [0.8, 50, "inOut"], [1.2, 44], [1.5, 0])}, "armR": {"rot": K([0, 0], [0.3, 14], [0.8, -50, "inOut"], [1.2, -44], [1.5, 0])},
    "$root": {"sy": K([0, 1], [0.3, 0.96], [0.8, 1.04, "inOut"], [1.5, 1])}, "eyes": {"alpha": K([0, 1], [0.8, 2.4], [1.5, 1])}}}
# sad (a losing Mystery, an idle sigh): head bows, arms drop, a slow sink and rise
clips["sad"] = {"dur": 1.8, "tracks": {"head": {"rot": K([0, 0], [0.5, 8, "inOut"], [1.3, 7], [1.8, 0])}, "$root": {"y": K([0, 0], [0.6, 12, "inOut"], [1.3, 10], [1.8, 0])},
    "armL": {"rot": K([0, 0], [0.6, -10], [1.3, -8], [1.8, 0])}, "armR": {"rot": K([0, 0], [0.6, 10], [1.3, 8], [1.8, 0])}, "eyes": {"alpha": K([0, 1], [0.6, 0.5], [1.3, 0.6], [1.8, 1])}}}
# idle fidgets: a hair toss and a beckoning hand
clips["toss"] = {"dur": 1.2, "tracks": {"head": {"rot": K([0, 0], [0.25, -6, "sine"], [0.5, 7, "out"], [0.8, -2], [1.2, 0])}, "$root": {"y": K([0, 0], [0.25, 4], [0.5, -6, "out"], [1.2, 0])}}}
clips["beckon"] = {"dur": 1.4, "tracks": {"sleeveL": {"rot": K([0, 0], [0.3, -18, "out"], [1.0, -16], [1.4, 0])},
    "armL": {"rot": K([0, 0], [0.3, 40, "out"], [0.5, 30], [0.7, 44], [0.9, 30], [1.1, 40], [1.4, 0])}, "head": {"rot": K([0, 0], [0.3, -4], [1.1, -3], [1.4, 0])}}}
D = {"name": "banshee", "size": [700, 900], "base": [0, 0], "fill": 1, "fade": 0.14, "parts": parts, "clips": clips,
     "layers": {"breath": {"period": 3.6, "parts": {"dress": {"sy": 0.018}, "head": {"y": -1.5, "lag": 0.12}, "shawl": {"sy": 0.012}}}},
     "initial": "idle",
     "states": {"idle": {"fidgets": [{"clip": "toss", "every": [5, 9]}, {"clip": "beckon", "every": [7, 12]}]},
       "spin": {"priority": 1}, "scream": {"priority": 2}, "walk": {"priority": 1}, "absorb": {"priority": 2}, "anticipate": {"loop": True, "priority": 1},
       "react_small": {"priority": 1}, "react_big": {"priority": 2}, "bonus": {"priority": 3}, "expand": {"priority": 3}, "sad": {"priority": 1}},
     "neck": [1300, 245]}
json.dump(D, open('game/assets/maskot.json', 'w'), indent=1)
print('ok')
