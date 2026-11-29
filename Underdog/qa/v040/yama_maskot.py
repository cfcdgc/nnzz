# v0.4.0 (29 Nov): the dog moves with weight. The body (parent of the necks and heads, behind the lintel) now carries the
# reactions: it crouches before it acts, follows through after, breathes visibly; a new `proud` reaction for the multiplier.
p = 'game/anim/araclar/uret-maskot.js'
s = open(p, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

# --- a helper: the whole upper body (body -> necks -> heads) dips and rises; the paws stay planted on the lintel
rep("""/* tail wag: n swings of +-a degrees from t over dur */""", """/* v0.4.0 body weight: keys = [[t, dy, rot?]...] on the body (it carries the necks and heads; the paws stay planted on the lintel,
   so the dog's weight shows without any foot sliding). dy > 0 = down toward the board. */
function bodyMove(T, keys) { add(T, 'body', 'y', keys.map(q => [q[0], q[1]].concat(q[3] ? [q[3]] : [])));
  if (keys.some(q => q[2])) add(T, 'body', 'rot', keys.map(q => [q[0], q[2] || 0].concat(q[3] ? [q[3]] : []))); }
/* tail wag: n swings of +-a degrees from t over dur */""")

# --- idle: a slow weight shift of the whole upper body, bigger head moves (all inside the 9.6 s loop, start = end)
rep("""  ev.push([8.05, 'fx', 'irkilme', { bas: 'snooze' }]);                 // no sound in the idle loop (it would repeat every 9.6 s)
  wag(T, 0, 9.6, 6, 10);""", """  ev.push([8.05, 'fx', 'irkilme', { bas: 'snooze' }]);                 // no sound in the idle loop (it would repeat every 9.6 s)
  wag(T, 0, 9.6, 6, 10);
  // v0.4.0: the weight shifts slowly from side to side (body lean), Snarl's scanning turns the head further, Snooze nods deeper
  bodyMove(T, [[0, 0, 0], [2.4, 1.5, -1.1, 'inOut'], [4.8, 0, 0, 'inOut'], [7.2, 1.5, 1.1, 'inOut'], [9.6, 0, 0, 'inOut']]);
  add(T, 'snarl_head', 'rot', [[0, 0], [0.6, -1.6, 'inOut'], [2.3, 1.8, 'inOut'], [4.0, 0, 'inOut'], [9.6, 0]]);
  add(T, 'snooze_head', 'y', [[0, 0], [5.6, 3, 'inOut'], [7.95, 3.5], [8.06, -2, 'out'], [8.6, 0, 'sine'], [9.6, 0]]);
  add(T, 'chomp_head', 'rot', [[0, 0], [1.2, 2, 'inOut'], [3.0, -1.5, 'inOut'], [4.6, 0, 'inOut'], [9.6, 0]]);""")
# --- breathing: the upper body rises and falls (body y), a little more chest
rep("""    breath: { period: 3.2, parts: { body: { sy: 0.012 },""", """    breath: { period: 3.2, parts: { body: { sy: 0.014, y: -2.2 },""")

# --- spin start: a small rise (anticipation), then the weight drops toward the reels and settles with an overshoot
rep("""    if (h === 'snooze') lids(T, h, [[0, lid0(h)], [l + 0.1, 0.2, 'out'], [0.7, 0.25]]); }
  wag(T, 0, 0.7, 2, 8);""", """    if (h === 'snooze') lids(T, h, [[0, lid0(h)], [l + 0.1, 0.2, 'out'], [0.7, 0.25]]); }
  wag(T, 0, 0.7, 2, 8);
  bodyMove(T, [[0, 0], [0.1, -4, 0, 'out'], [0.3, 6, 0, 'quadIn'], [0.45, 2.5, 0, 'sine'], [0.7, 3.5, 0, 'sine']]);""")
rep("""    add(T, h + '_head', 'y', [[0, 3], [0.5, 3]]); ears(T, h, [[0, 8], [0.5, 8]]);""", """    add(T, h + '_head', 'y', [[0, 3], [0.5, 3]]); ears(T, h, [[0, 8], [0.5, 8]]);
    if (h === 'snarl') bodyMove(T, [[0, 3.5], [0.25, 3], [0.5, 3.5]]);""")

# --- small wins: the body pushes forward with each bark and settles back
rep("""  bark(T, 'snarl', 0.02, 0.9, ev); bark(T, 'chomp', 0.14, 1.1, ev);
  add(T, 'snooze_head', 'rot', [[0.2, 0], [0.4, -6, 'out'], [0.7, -6], [0.95, 0, 'sine']]);""", """  bark(T, 'snarl', 0.02, 0.9, ev); bark(T, 'chomp', 0.14, 1.1, ev);
  bodyMove(T, [[0, 0], [0.08, -3, -0.6, 'out'], [0.2, 4, -0.4, 'quadIn'], [0.34, -1.5, 0.3, 'sine'], [0.5, 1, 0, 'sine'], [0.68, 0, 0, 'sine']]);
  add(T, 'snooze_head', 'rot', [[0.2, 0], [0.4, -6, 'out'], [0.7, -6], [0.95, 0, 'sine']]);""")
rep("""  bark(T, 'snarl', 0.02, 0.9, ev); bark(T, 'chomp', 0.14, 1.1, ev); bark(T, 'snooze', 0.42, 0.7, ev);""",
    """  bark(T, 'snarl', 0.02, 0.9, ev); bark(T, 'chomp', 0.14, 1.1, ev); bark(T, 'snooze', 0.42, 0.7, ev);
  bodyMove(T, [[0, 0], [0.08, -3.5, -0.7, 'out'], [0.2, 5, -0.4, 'quadIn'], [0.34, -1, 0.3, 'sine'], [0.48, 3, 0.6, 'quadIn'], [0.62, -1, 0, 'sine'], [0.8, 0, 0, 'sine']]);""")
# --- big win: the whole upper body bounces with the barks and the tongue fling
rep("""  bark(T, 'snarl', 0.04, 1, ev); bark(T, 'chomp', 0.16, 1.2, ev); bark(T, 'snooze', 0.36, 0.8, ev);
  jaw(T, 'chomp', [[0.6, 0], [0.7, 0.8, 'out'], [1.2, 0.8], [1.34, 0, 'sine']]);""", """  bark(T, 'snarl', 0.04, 1, ev); bark(T, 'chomp', 0.16, 1.2, ev); bark(T, 'snooze', 0.36, 0.8, ev);
  bodyMove(T, [[0, 0], [0.1, 5, 0, 'out'], [0.26, -8, 0, 'quadOut'], [0.42, 4, 0, 'quadIn'], [0.56, -2, 0, 'sine'], [0.72, -4, -1.5, 'sine'], [0.86, -4, 1.5, 'sine'], [1.0, -4, -1.2, 'sine'], [1.14, -3, 1, 'sine'], [1.34, 0, 0, 'sine']]);
  toeDrum(T, 'L', 0.3, 0.06); toeDrum(T, 'R', 0.42, 0.06);
  jaw(T, 'chomp', [[0.6, 0], [0.7, 0.8, 'out'], [1.2, 0.8], [1.34, 0, 'sine']]);""")
# --- bonus trigger: crouch, then the whole body rises into the howl and sinks back
rep("""  pawSlam(T, 'L', 0.06, 1.1, ev); pawSlam(T, 'R', 0.2, 1.1, ev); pawSlam(T, 'L', 1.5, 0.9, ev); pawSlam(T, 'R', 1.6, 0.9, ev);
  wag(T, 0, 2.1, 10, 24);
  ev.push([0.33, 'fx', 'sarsinti', { guc: 6 }],""", """  pawSlam(T, 'L', 0.06, 1.1, ev); pawSlam(T, 'R', 0.2, 1.1, ev); pawSlam(T, 'L', 1.5, 0.9, ev); pawSlam(T, 'R', 1.6, 0.9, ev);
  wag(T, 0, 2.1, 10, 24);
  bodyMove(T, [[0, 0], [0.16, 6, 0, 'out'], [0.46, -9, 0, 'sine'], [1.68, -8, 0], [1.86, 3, 0, 'quadIn'], [2.0, -1, 0, 'sine'], [2.1, 0, 0, 'sine']]);
  ev.push([0.33, 'fx', 'sarsinti', { guc: 6 }],""")

# --- new: the multiplier hits the win (the gauge stamps "x35"): chins up, proud, all three look at the gauge, the tail wags
rep("""// =========================================================================================== meh: a dead spin (no bone, no win)""",
    """// =========================================================================================== proud: the tags multiplied the win
/* v0.4.0: when the gauge stamps the multiplier, the three straighten up with pride: a small dip (anticipation), the body rises,
   chins up, ears perk, eyes to the gauge on the left (under the logo), Chomp's tongue out, the tail wags fast; then they settle. */
C.proud = clip(1.1, (T, ev) => {
  bodyMove(T, [[0, 0], [0.1, 3, 0, 'out'], [0.3, -7, -1, 'quadOut'], [0.8, -6, -1], [1.0, 1, 0, 'sine'], [1.1, 0, 0, 'sine']]);
  for (const h of HN) { const l = HEADS[h].late;
    add(T, h + '_head', 'rot', [[l, 0], [0.32 + l, -4 + HEADS[h].side * 2, 'out'], [0.8, -4 + HEADS[h].side * 2], [1.05, 0, 'sine']]);
    add(T, h + '_head', 'y', [[l, 0], [0.1 + l, 2, 'out'], [0.32 + l, -4, 'quadOut'], [0.8, -3.5], [1.05, 0, 'sine']]);
    eyes(T, h, [[l, 0, 0], [0.2 + l, -0.9, -0.1, 'out'], [0.8, -0.9, -0.1], [1.05, 0, 0, 'sine']]);
    ears(T, h, [[l, 0], [0.25 + l, 12, 'out'], [0.8, 10], [1.05, 0, 'sine']]);
    brows(T, h, [[l, 0, 0], [0.25 + l, -2.5, -3, 'out'], [0.8, -2.5, -3], [1.05, 0, 0, 'sine']]); }
  lids(T, 'snooze', [[0.2, lid0('snooze')], [0.4, 0.15, 'out'], [0.85, 0.2], [1.05, lid0('snooze'), 'sine']]);
  jaw(T, 'chomp', [[0.2, 0], [0.36, 0.55, 'out'], [0.85, 0.5], [1.02, 0, 'sine']]);
  add(T, 'chomp_tongue', 'sy', [[0.2, 1], [0.36, 1.4, 'out'], [0.85, 1.35], [1.02, 1, 'sine']]);
  wag(T, 0.05, 1.0, 6, 20);
}, { layers: { look: 0, blink: 1, breath: 1 } });

// =========================================================================================== meh: a dead spin (no bone, no win)""")
rep("""    bark2: {}, bark3: {}, react_big: { priority: 2 }, react_epic: { priority: 2 },""", """    bark2: {}, bark3: {}, proud: {}, react_big: { priority: 2 }, react_epic: { priority: 2 },""")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
