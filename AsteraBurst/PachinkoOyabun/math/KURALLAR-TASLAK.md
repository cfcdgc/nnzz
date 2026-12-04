# Pachinko Oyabun — rules page draft (math/KURALLAR-TASLAK.md)

Generated from `math/report.json` (built 2026-12-01T08:27:21.009Z) and the tables in `engine.js`; numbers are not typed by hand.
Standard Stake disclaimer text is added by the kit; not repeated here.

## English

### How to play
Choose your play amount and a **Risk** (Low, Medium or High), then press **DROP**. The oyabun thumps the glass and **5 silver
balls** bounce down through the pins into the 9 pockets at the bottom. Each ball carries one fifth of your play and wins its
pocket's value times that fifth. The live total multiplier shows the round so far.

### Pocket values
| Risk | outer | 2nd | 3rd | 4th | middle |
|---|---:|---:|---:|---:|---:|
| Low | x6 | x4 | x1.7 | x0.8 | x0.45 |
| Medium | x50 | x8 | x2 | x0.4 | x0 |
| High | x250 | x6 | x1.2 | x0.2 | x0 |

Values are the same on both sides. Higher risk moves value to the outer pockets.

### What the risk changes
- **Low:** gentle pockets (the middle pocket still wins); Fever, Kakuhen and Oyabun's Jackpot come less often.
- **Medium:** Fever, Kakuhen and Oyabun's Jackpot come most often.
- **High:** giant outer pockets; Fever, Kakuhen and Oyabun's Jackpot are rarer, but they play on the **High** pocket values.
Features at Low and Medium play on the Medium pocket values.

### The Start tulip and the lights
A ball that falls into the **Start tulip** in the middle spins the machine's three lights, then falls on into a pocket.
- Three different lights: nothing extra.
- Two the same (**Reach**): that ball's pocket wins **x5**.
- Three the same colour: **Fever** after the drop.
- Three gold: **Kakuhen** after the drop.
The result of every ball is decided when the round starts; the lights only show it.

### Wide Tulip
Turn on **Wide Tulip** to open the Start tulip wider: balls fall into it more often, so Reach, Fever and Kakuhen come more
often. The pocket values do not change. A round with Wide Tulip is 1.5x the play.

### Fever
**20 balls**, all tulips open: balls fall into Start far more often and spread to the outer pockets. Pockets win **x2**
(Medium values, or High values at High risk). Lights: two the same x5, three the same x10. Three gold: x10, and a **Kakuhen** follows this Fever
(once per Fever).

### Kakuhen
**20 balls** with the Fever rules plus a **multiplier** that starts at x1 and stays for the whole round. Every ball that falls
into Start adds **+1** before it wins; three the same colour adds **+5** instead; three gold adds +1 and then **triples** it.
Every pocket win is multiplied by it. Two the same still wins that ball x5.

### Oyabun's Jackpot
Very rarely one of the 5 balls is a **gold ball**. It wins its pocket and the oyabun kicks the machine: **15 gold balls**
fly wide and every pocket wins **x30** (Medium values, or High values at High risk). Start: two the same x5, three the same x10.
**Every Oyabun's Jackpot wins at least 300x your play:** if the 15 balls win less, the oyabun tops it up to 300x.
The Jackpot cannot be bought.

### Features you can get directly
- **Fever** — 100x your play: one Fever round (20 balls, Medium values). Every Fever wins something.
- **Kakuhen** — 300x your play: one Kakuhen round (20 balls, Medium values, the multiplier grows). Every Kakuhen wins something.

### Return to player and max win
| Mode | Price | RTP | Max win |
|---|---:|---:|---:|
| Low (`low`) | 1x | 96.22% | 10,000x |
| Medium (`medium`) | 1x | 96.22% | 10,000x |
| High (`high`) | 1x | 96.22% | 10,000x |
| Low + Wide Tulip (`low_ante`) | 1.5x | 96.22% | 10,000x |
| Medium + Wide Tulip (`medium_ante`) | 1.5x | 96.22% | 10,000x |
| High + Wide Tulip (`high_ante`) | 1.5x | 96.22% | 10,000x |
| Fever (`fever`) | 100x | 96.22% | 10,000x |
| Kakuhen (`kakuhen`) | 300x | 96.22% | 10,000x |

Max win is **10,000x** the play; a round that reaches it ends there.

## Social mode (social=true)
Same text with: "play amount" for bet, "win" for pay, "get" for buy; no "cost". Example lines:
- Choose your play amount and a Risk, then press DROP.
- Fever — 100x your play amount: one Fever round. Every Fever wins something.
- Every Oyabun's Jackpot wins at least 300x your play amount.

## Notes for the scene / shell (not shown to players)
- Frequencies (report.json, drops): low: Fever 1 in 1,076, Kakuhen 1 in 8,467, Jackpot 1 in 150,000; medium: Fever 1 in 378, Kakuhen 1 in 3,698, Jackpot 1 in 30,000; high: Fever 1 in 1,250, Kakuhen 1 in 12,274, Jackpot 1 in 100,000; low_ante: Fever 1 in 303, Kakuhen 1 in 2,340, Jackpot 1 in 150,000; medium_ante: Fever 1 in 162, Kakuhen 1 in 1,594, Jackpot 1 in 30,000; high_ante: Fever 1 in 537, Kakuhen 1 in 5,354, Jackpot 1 in 100,000.
- Volatility (std x play, oynaklik.json): low 6.926, medium 13.045, high 25.156, low_ante 12.039, medium_ante 17.067, high_ante 33.407, fever 101.089, kakuhen 335.448.
- Jackpot (Medium): min 300x, p10 496.8x, median 979.2x, below 300x 0%.
- Mystery: none (AsteraBurst rule). No spins, reels, scatters or free-spin language.
