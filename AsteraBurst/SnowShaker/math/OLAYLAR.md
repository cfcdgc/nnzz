# Snow Shaker — book events (engine.js → game/sahne-oyun.js)

Every book is `{ id, payoutMultiplier, events }`. Amounts are in 1/100 of the base bet. `x` is always the running round total
after the event (the plaque on the globe's base shows `x` and nothing else, so it never runs ahead of the book). The last event
is always `finalWin`.

| event | fields | meaning |
|---|---|---|
| `salla` | `n` (shake number from 0), `of` (shakes in the round), `x` | the globe is shaken: a storm of snow. Base modes: 1 shake; Blizzard: 3; Music Box: 1 with the tower always lit |
| `kar` | `n`, `i` (flake number in this shake), `tur`, `ev` (house 0–11 or −1), `deger`, `sonen` (houses that go dark), `x` | one flake settles. `tur` = `ev` (lights a house window, `deger` added), `altin` (gold flake on house `ev`: `deger` = multiplier on the total), `kule` (the clock tower chimes: ×2), `ruzgar` (a gust: the houses in `sonen` go dark, the total halves), `cam` (the flake melts on the glass: nothing) |
| `yildiz` | `carpan` (×5, ×10, ×25, ×100, ×1,000 or ×25,000), `once`, `x` | the Star of the Town: a gold flake lands on the tree's star, `x = (once + 100) × carpan` |
| `wincap` | `win` | the round reached 25,000× and stops here |
| `finalWin` | `win` | the round's payout, equal to `payoutMultiplier` |

Modes: `light`, `hard`, `wild` (cost 1, the STORM selector), `blizzard` (100×), `music` (Music Box, 300×).
Bought modes are marked `ozel` in `MODES`; the stage plays the game's own intro and total scenes for them.
