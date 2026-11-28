# Underdog — book events (`engine.js`, `playRound(mode, id)`)

For the stage agent. The engine is the only rule source (`engine.js` in the root and `game/engine.js` are the same bytes;
browser global `UnderdogEngine`). `playRound(mode, id)` is deterministic: the same (mode, id) always returns the same book.

Book: `{ id, payoutMultiplier, events }`. **Every amount is in hundredths of the base bet** (`200` = 2x, `5` = 0.05x,
`1000000` = 10,000x). With a 0.10 bet a `145` round pays 0.145: show sub-cent amounts in full (win up to 4 decimals).
`payoutMultiplier` is always relative to the base bet, never to the price of the mode.

## Board and tokens

`board[c][r]`: `c` = reel 0..4 (left to right), `r` = row 0..3 (top to bottom). 5 x 4, 1,024 ways.

| token | meaning |
|---|---|
| `L1`..`L5` | 10, J, Q, K, A |
| `H4`, `H3`, `H2`, `H1` | soul lantern, lyre, ferryman's purse, bitten helmet (`H1` is the top symbol) |
| `W` | WILD. Lands on reels 2-5 only (`c` >= 1); pays nothing by itself |
| `S` | BONUS (scatter), at most one per reel |
| `B<n>` | BONE with the number `n` on it (`B10` = "x10" in every state where tags are added, `B2` = "+2" in Off the Leash) |

Heads and tags: head 0 = Snarl (over reel `c` = 1), head 1 = Chomp (`c` = 2), head 2 = Snooze (`c` = 3).
`tags` is always `[snarl, chomp, snooze]`. In the states where tags are **added**, `0` means an empty tag (paw print, no number).
`engine.HEAD_OF_REEL = [0, 0, 1, 2, 2]`: in Feeding Frenzy a bone on reel 1 (`c` = 0) is swatted by the left paw to head 0
and a bone on reel 5 (`c` = 4) by the right paw to head 2.

## Rules the events follow

- Ways: 3+ of a kind on adjacent reels from reel 1. Ways = product of the matching cells (symbol or WILD) per reel.
  Only the longest run of a symbol pays. A way made only of WILDs pays as the top symbol `H1` (only possible in Feeding
  Frenzy, where reel 1 can turn WILD).
- A bone pays nothing. Its head takes it: `tag += n`, and **the bone's cell is WILD** for this spin's wins.
- Multiplier of a win: 3 of a kind passes heads 0 and 1 (`heads: 2`), 4 and 5 of a kind pass all three (`heads: 3`).
  - `rule: 'sum'` (base game, One Big Bite, Dinner Bell, Feeding Frenzy): the passed tags are added; all empty = x1.
  - `rule: 'prod'` (Off the Leash): the passed tags are multiplied (they start at x2).
- Base game: the tags are empty at the start of every spin (so a tag filled on a spin without a win is lost).
  Free spins: the tags are never emptied.
- In the base game a 3-of-a-kind win and a filled third tag never meet (a bone on reel 4 is WILD, so the run is 4+):
  there is one multiplier per base spin. In free spins a spin can have two (`parts` has two entries).
- 10,000x cap: the spin that reaches it is paid up to the cap, `wincap` follows and the round ends.

## Events (in book order)

| type | fields | when |
|---|---|---|
| `mystery` | `kind` (`none` / `dinner` / `frenzy` / `leash`), `index` (0..3) | Mystery Bone mode only, always the first event: what the Mystery gave. `none` = one ordinary spin without BONUS symbols |
| `reveal` | `gameType` (`basegame` / `freegame`), `board` (bones still `B<n>`) | every spin, when the reels stop |
| `bones` | `grabs: [{c, r, v, head, tag}]` in grab order (reel by reel, top to bottom; `tag` = that head's tag after this bone), `tags` (all three after the grabs) | the board has bones. Each grabbed cell is WILD from here on |
| `win` | `wins: [{sym, n, ways, pay, base, cells: [[c, r]], heads, mult, win}]`, `parts: [{heads, mult, base, win}]`, `base`, `spinWin`, `tags` | the spin pays. `pay` = paytable value per way, `base = pay * ways`, `win = base * mult`. `parts` groups the wins by multiplier (one entry per `heads` value present): this is the win strip, e.g. `base 20 x (x10) = 200`. `base` = sum of raw way pays, `spinWin` = sum of `win` (before the cap) |
| `trigger` | `kind` (`dinner` / `frenzy` / `leash`), `cells` (the BONUS cells) | 3 / 4 / 5 BONUS on the opening spin (bought bonuses and Mystery too: their opening spin shows the BONUS symbols) |
| `fsTrigger` | `kind` (`dinner` / `frenzy` / `leash` / `bite`), `spins`, `rule`, `tags` (start) | the bonus starts. `bite` = One Big Bite: no opening spin, no `trigger`, one spin |
| `fsSpin` | `left` (after this one), `tags` | before every free spin |
| `addSpins` | `add`, `cells` (the BONUS cells), `left` | 3+ BONUS in a free spin: +4 spins (24 played at most; `add` can be 0 at the limit) |
| `wincap` | `win` (1000000) | 10,000x reached; no more spins |
| `fsEnd` | `kind`, `win` (bonus total, hundredths), `spins` (played), `tags` (final) | the bonus ends |
| `finalWin` | `win` | always the last event; equals `payoutMultiplier` |

Order inside one spin: (`fsSpin`) → `reveal` → `bones`? → `win`? → `wincap`? / `addSpins`? .
Round shapes:
- base / ante: `reveal` … [`trigger` `fsTrigger` (`fsSpin` spin)* `fsEnd`] `finalWin`
- bite: `fsTrigger` `fsSpin` `reveal` `bones` `win` [`wincap`] `fsEnd` `finalWin` (always pays; every head gets at least one bone)
- dinner / frenzy: opening `reveal` (3 / 4 BONUS, ordinary spin, can pay) `trigger` `fsTrigger` … `fsEnd` `finalWin`
- mystery: `mystery` then the same as the base game with the BONUS count the outcome needs (0 for `none`)

## States (`engine.STATE`)

| state | rule | tags start | bones on reels (`c`) | free spins | bone numbers |
|---|---|---|---|---|---|
| `base` (base game, ante, opening spins, Mystery `none`) | sum | empty | 1, 2, 3 | — | 2, 3, 5, 10, 25, 50, 100, 250, 500 |
| `bite` One Big Bite | sum | empty | 1, 2, 3 (each reel always 1-4 bones) | 1 | 2 … 500 |
| `dinner` Dinner Bell (3 BONUS) | sum | empty | 1, 2, 3 | 8 | 2 … 500 |
| `frenzy` Feeding Frenzy (4 BONUS) | sum | x2, x2, x2 | 0, 1, 2, 3, 4 | 8 | 2 … 500 |
| `leash` Off the Leash (5 BONUS, hidden, never for sale) | prod | x2, x2, x2 | 1, 2, 3 | 10 | +1, +2, +3 |

Modes (`engine.MODES`): `base` 1x · `ante` 3x (Dog Whistle) · `bite` 100x (One Big Bite) · `dinner` 100x · `frenzy` 300x ·
`mystery` 300x (Mystery Bone: 25% none / 33% Dinner Bell / 34% Feeding Frenzy / 8% Off the Leash).
Ids are stratified (`id = stratum * 10,000,000 + n`); the stage does not need to know the stratum. Example ids for every
situation: `math/ornek-turlar.json`.

## Honest presentation (binding)

- Anticipation only from what is visible: 2 BONUS already stopped → the remaining reels may spin longer. Never look ahead
  in `board` to decide whether to tease. Reels stop left to right.
- A head may "wait" for a win only because its tag is filled (visible). If the spin has no `win` event the filled tags
  are simply emptied at the next spin (base game); no "so close" text or effect.
- The multiplier is shown once: the bone's number goes to the tag in `bones`, the tags fly to the strip once in `win`.

## Example round (`playRound('base', 101)`, pays 2x)

```json
{"id":101,"payoutMultiplier":200,"events":[
 {"type":"reveal","gameType":"basegame","board":[["H1","L2","H4","H4"],["L2","H2","L5","L2"],["B10","L5","H2","L2"],["H2","L1","L5","L4"],["L4","L2","L3","H4"]]},
 {"type":"bones","grabs":[{"c":2,"r":0,"v":10,"head":1,"tag":10}],"tags":[0,10,0]},
 {"type":"win","wins":[{"sym":"L2","n":3,"ways":4,"pay":5,"base":20,"cells":[[0,1],[1,0],[1,3],[2,0],[2,3]],"heads":2,"mult":10,"win":200}],
  "parts":[{"heads":2,"mult":10,"base":20,"win":200}],"base":20,"spinWin":200,"tags":[0,10,0]},
 {"type":"finalWin","win":200}]}
```
Chomp (head 1) takes the x10 bone on reel 3; the cell turns WILD; J on reels 1-3 makes 1 x 2 x 2 = 4 ways at 0.05 = 0.20;
the win passes heads 0 and 1: (empty + x10) = x10 → 2.00.

Free-spin excerpt (`playRound('frenzy', 5)`, first free spin): tags start `[2,2,2]`; bones `B3` on reel 1 (left paw → head 0),
`B2` on reel 2 (head 0), `B2` on reel 3 (head 1) → `tags [7,4,2]`; 4/5-of-a-kind wins are paid x13 (7+4+2), 3-of-a-kind
wins x11 (7+4): `parts: [{heads:3,mult:13,base:480,win:6240},{heads:2,mult:11,base:220,win:2420}]`.
