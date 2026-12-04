# Moonskip — book events (engine.js → game/sahne-oyun.js)

Every book is `{ id, payoutMultiplier, events }`. Amounts are in 1/100 of the base bet. `x` is always the running round total
after the event (the stage shows `x` and nothing else, so the number never runs ahead of the book). The last event is
always `finalWin`.

| event | fields | meaning |
|---|---|---|
| `atis` | `can` (stones left after this one, lantern revivals included), `x` | a stone is thrown (base: one stone; Lantern Night: one stone with 3 lanterns) |
| `bolum` | `s` (stretch 0–4), `ad` (`shallows`, `lilypond`, `deep`, `moonpath`, `bell`) | the stone crosses into the next stretch of the lake |
| `sekis` | `s`, `k` (skip number), `serit` (lane 0–2), `tur`, `deger`, `x` | one skip; `tur` = `su` (plain water, small value), `nilufer` (lily pad, value), `altin` (gold lily, `deger` = multiplier ×2/×3/×5 on the total so far), `saz` (reeds: no value, slows), `dalga` (wave: no value), `kaya` (rock: the stone stops) |
| `bat` | `s`, `k`, `can`, `x` | the stone sinks; in Lantern Night a lantern lifts it and the round goes on while `can` > 0 |
| `can` | `carpan`, `once`, `x` | the stone reaches the Moon Bell: the total so far is multiplied (`x = once × carpan`) |
| `wincap` | `win` | the round reached 25,000× and stops here |
| `finalWin` | `win` | the round's payout, equal to `payoutMultiplier` |

Modes: `gentle`, `strong`, `wild` (cost 1, the THROW selector), `lantern` (Lantern Night, 100×), `moon` (Moon Path, 300×).
Bought modes are marked `ozel` in `MODES`; the stage plays the game's own intro and total scenes for them.
