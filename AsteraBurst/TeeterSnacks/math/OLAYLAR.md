# Teeter Snacks — book events (engine.js → stage)

Every book is `{ id, payoutMultiplier, events }`. Amounts are in 1/100 of the base bet. `x` is always the running round total
after the event (the stage never shows more than `x`). The last event is always `finalWin`.

| event | fields | meaning |
|---|---|---|
| `insert` | `shelf`, `coins` | base modes: coins go in |
| `key` | `c` (coin 0..coins-1), `shelf`, `slot` (0..4), `code` (e.g. `C4`), `tag` | coin c keys a spiral; `tag` = the printed price tag of its front snack |
| `stuck` | `c`, `shelf`, `slot` | the snack teeters and hangs behind the glass |
| `drop` | `c`, `shelf`, `slot`, `n:1`, `win`, `x` | the snack falls: `win = tag` |
| `kick` | `c`, `shelf`, `slot`, `n:2`, `win`, `box`, `x` | always right after a `stuck` of the same coin: the sneaker kicks, two snacks fall (`win = 2 × tag`); `box` = `wobble` (the roof box rocks) or `fall` |
| `dump` | `c`, `shelf`, `slot`, `n` (3–6), `win`, `x` | the spiral empties: `win = n × tag` |
| `ticket` | `c`, `shelf`, `slot`, `g` (10/20/50), `win`, `x` | the snack falls with a golden ticket: `win = tag × g` |
| `nightShift` | `c`, `pay` (100000/200000/500000), `x` | right after a `kick` with `box:'fall'`: the roof box falls, the machine empties |
| `shake` | | Shake The Machine starts; its `drop`/`dump`/`nightShift` events carry `c:-1` and their own `shelf`/`slot` |
| `wincap` | `win` | the round reached 5,000× and stops here |
| `finalWin` | `win` | the round's payout, equal to `payoutMultiplier` |

Modes: `<shelf><coins>` for shelf in `goldrow`, `candy`, `soda`, `chips` and coins in 1, 3, 5 (cost = coins), plus `shake`
(cost 60, marked `ozel`). Default mode `soda1`. Layers (ids): 0 `plain`, 1 `ticket`, 2 `night` (`engine.katmanlar`).
