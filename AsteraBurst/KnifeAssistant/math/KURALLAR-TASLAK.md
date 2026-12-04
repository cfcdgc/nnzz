# Knife Assistant — kurallar sayfası taslağı (matematik ajanı)

Sayılar `math/report.json` (derleme 2026-12-01T08:16:43.867Z) ve `engine.js`'ten üretildi; elle yazılmadı. Sahne/kabuk ajanı bunları
`game/oyun.js` kurallar bölümüne taşırken sayıları `window.OYUN_PAKET.report`'tan okumalı. "Free spins / spin / reel / scatter" yok.
Sosyal hal otomatik değiştirmeyle üretildi; kabuğun yasak sözcük taraması ile ayrıca denetlenmeli.

# English

## How to play
Knife Assistant is a knife wheel. Choose **1, 5 or 10 knives** (the round is played at 1×, 5× or 10× your bet) and press **THROW**.
The masked thrower throws the knives one after another into the spinning wheel; the assistant is strapped to its centre.
Every knife that sticks pays the value painted on its slice. The round's total multiplier grows on screen with every knife.

## The wheel
- **Outer ring**, 16 slices: ×0 · ×0.2 · ×0 · ×0.5 · ×0 · ×0.3 · ×0 · ×1 · ×0 · ×0.4 · ×0 · ×0.6 · ×0 · ×0.2 · ×0 · ×0.8.
- **Middle ring**, 12 slices: ×1 · ×2.5 · ×1.5 · ×3 · ×1.5 · ×5 · ×2 · ×5 · ×1.5 · ×4 · ×2 · ×10.
- **Kıl Payı ring** (the closest shave, around the assistant), 8 slices: ×25 · ×100 · ×50 · ×1,000 · ×75 · ×250 · ×40 · ×500.
Inside a ring every slice is equally likely. Knives land in the outer ring most often and in the Kıl Payı ring rarely.
A knife can **bounce off the rim** and pay nothing. The thrower hurries with more knives: a knife bounces with chance
**20%** in a 1-knife round, **23%** with 5 knives and **26%** with 10 knives.

## Stacking
Knives in the **same slice** in the same round stack: the 2nd knife in a slice pays its value ×2, the 3rd ×4, the 4th ×8 and so on.
Stacking needs more than one knife, so it happens in 5- and 10-knife rounds and in the acts. The higher bounce chance with more knives
balances stacking: the return to player is the same for every number of knives.

## Golden knife
Any knife can be a **golden knife** (1 in 330 knives). A golden knife never bounces, pays its slice like any knife, and
after the knives of the round it starts an **act** in the same round. The ring it hits decides the act:
outer ring → **Blindfold Act**, middle ring → **Fire Wheel**, Kıl Payı ring → **Death Wheel**.
Every golden knife starts its own act; with several golden knives the acts play one after another, innermost ring first.
How often (1 knife): Blindfold Act 1 in 355 knives, Fire Wheel 1 in 5,000 knives, Death Wheel 1 in 82,500 knives.

## Acts
An act is a short series of throws inside the same round. The wheel is cleared first and its **0 slices are covered**, so every throw
lands on a paying slice. Each knife pays slice value × stacking × the **applause multiplier**.
- **Blindfold Act**: the thrower is blindfolded. **10 throws**; applause starts at **×1** and grows by **+1** every throw (up to ×10).
- **Fire Wheel**: the wheel catches fire. **10 throws**; applause starts at **×3** and grows by **+2** (up to ×21); outer ring values are **doubled**.
- **Death Wheel** (cannot be bought): the assistant breaks free and throws **8 knives** herself, every one into the middle or the
  Kıl Payı ring; applause starts at **×10** and grows by **+5** (up to ×45).
  **A Death Wheel pays at least ×300**: if its throws add up to less, the act total is topped up to ×300 on screen.
  Average Death Wheel: ×1266; half of them pay ×925 or more.

## Gold Knives
Turn on **Gold Knives** to play every round at **1.5×** the bet: golden knives come **2.4 times as often** (1 in 140 knives).
All values, acts and the number of knives stay the same. It stays on until you turn it off.

## Bought acts
- **Blindfold Act — 100× bet:** one Blindfold Act (10 throws, applause ×1 +1). Each one pays something (lowest ×21.5).
- **Fire Wheel — 300× bet:** one Fire Wheel (10 throws, applause ×3 +2, outer ring ×2). Each one pays something (lowest ×94.5).
The Death Wheel cannot be bought.

## Max win
The maximum win is **10,000×** the bet in every mode. A round that reaches it ends at once (remaining throws are not thrown).

## Return to player
| Mode | Id | Price | RTP | Max win | Max win (how often) |
|---|---|---|---|---|---|
| 1 knife | `base` | 1× | 96.22% | 10,000× | 1 in 2,795,035 |
| 5 knives | `x5` | 5× | 96.22% | 10,000× | 1 in 474,987 |
| 10 knives | `x10` | 10× | 96.22% | 10,000× | 1 in 227,573 |
| 1 knife, Gold Knives | `base_ante` | 1.5× | 96.22% | 10,000× | 1 in 983,953 |
| 5 knives, Gold Knives | `x5_ante` | 7.5× | 96.22% | 10,000× | 1 in 254,554 |
| 10 knives, Gold Knives | `x10_ante` | 15× | 96.22% | 10,000× | 1 in 144,329 |
| Blindfold Act | `blindfold` | 100× | 96.22% | 10,000× | 1 in 33,371 |
| Fire Wheel | `firewheel` | 300× | 96.22% | 10,000× | 1 in 2,406 |

Malfunction voids all pays and plays.

# English — social mode (stake.us)

## How to play
Knife Assistant is a knife wheel. Choose **1, 5 or 10 knives** (the round is played at 1×, 5× or 10× your play) and press **THROW**.
The masked thrower throws the knives one after another into the spinning wheel; the assistant is strapped to its centre.
Every knife that sticks wins the value painted on its slice. The round's total multiplier grows on screen with every knife.

## The wheel
- **Outer ring**, 16 slices: ×0 · ×0.2 · ×0 · ×0.5 · ×0 · ×0.3 · ×0 · ×1 · ×0 · ×0.4 · ×0 · ×0.6 · ×0 · ×0.2 · ×0 · ×0.8.
- **Middle ring**, 12 slices: ×1 · ×2.5 · ×1.5 · ×3 · ×1.5 · ×5 · ×2 · ×5 · ×1.5 · ×4 · ×2 · ×10.
- **Kıl Payı ring** (the closest shave, around the assistant), 8 slices: ×25 · ×100 · ×50 · ×1,000 · ×75 · ×250 · ×40 · ×500.
Inside a ring every slice is equally likely. Knives land in the outer ring most often and in the Kıl Payı ring rarely.
A knife can **bounce off the rim** and win nothing. The thrower hurries with more knives: a knife bounces with chance
**20%** in a 1-knife round, **23%** with 5 knives and **26%** with 10 knives.

## Stacking
Knives in the **same slice** in the same round stack: the 2nd knife in a slice wins its value ×2, the 3rd ×4, the 4th ×8 and so on.
Stacking needs more than one knife, so it happens in 5- and 10-knife rounds and in the acts. The higher bounce chance with more knives
balances stacking: the return to player is the same for every number of knives.

## Golden knife
Any knife can be a **golden knife** (1 in 330 knives). A golden knife never bounces, wins its slice like any knife, and
after the knives of the round it starts an **act** in the same round. The ring it hits decides the act:
outer ring → **Blindfold Act**, middle ring → **Fire Wheel**, Kıl Payı ring → **Death Wheel**.
Every golden knife starts its own act; with several golden knives the acts play one after another, innermost ring first.
How often (1 knife): Blindfold Act 1 in 355 knives, Fire Wheel 1 in 5,000 knives, Death Wheel 1 in 82,500 knives.

## Acts
An act is a short series of throws inside the same round. The wheel is cleared first and its **0 slices are covered**, so every throw
lands on a winning slice. Each knife wins slice value × stacking × the **applause multiplier**.
- **Blindfold Act**: the thrower is blindfolded. **10 throws**; applause starts at **×1** and grows by **+1** every throw (up to ×10).
- **Fire Wheel**: the wheel catches fire. **10 throws**; applause starts at **×3** and grows by **+2** (up to ×21); outer ring values are **doubled**.
- **Death Wheel** (cannot be chosen): the assistant breaks free and throws **8 knives** herself, every one into the middle or the
  Kıl Payı ring; applause starts at **×10** and grows by **+5** (up to ×45).
  **A Death Wheel wins at least ×300**: if its throws add up to less, the act total is topped up to ×300 on screen.
  Average Death Wheel: ×1266; half of them win ×925 or more.

## Gold Knives
Turn on **Gold Knives** to play every round at **1.5×** the play: golden knives come **2.4 times as often** (1 in 140 knives).
All values, acts and the number of knives stay the same. It stays on until you turn it off.

## Featured acts
- **Blindfold Act — 100× play:** one Blindfold Act (10 throws, applause ×1 +1). Each one wins something (lowest ×21.5).
- **Fire Wheel — 300× play:** one Fire Wheel (10 throws, applause ×3 +2, outer ring ×2). Each one wins something (lowest ×94.5).
The Death Wheel cannot be chosen.

## Max win
The maximum win is **10,000×** the play in every mode. A round that reaches it ends at once (remaining throws are not thrown).

## Return to player
| Mode | Id | Price | RTP | Max win | Max win (how often) |
|---|---|---|---|---|---|
| 1 knife | `base` | 1× | 96.22% | 10,000× | 1 in 2,795,035 |
| 5 knives | `x5` | 5× | 96.22% | 10,000× | 1 in 474,987 |
| 10 knives | `x10` | 10× | 96.22% | 10,000× | 1 in 227,573 |
| 1 knife, Gold Knives | `base_ante` | 1.5× | 96.22% | 10,000× | 1 in 983,953 |
| 5 knives, Gold Knives | `x5_ante` | 7.5× | 96.22% | 10,000× | 1 in 254,554 |
| 10 knives, Gold Knives | `x10_ante` | 15× | 96.22% | 10,000× | 1 in 144,329 |
| Blindfold Act | `blindfold` | 100× | 96.22% | 10,000× | 1 in 33,371 |
| Fire Wheel | `firewheel` | 300× | 96.22% | 10,000× | 1 in 2,406 |

Malfunction voids all wins and plays.
