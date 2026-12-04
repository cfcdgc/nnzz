# Matryoshka Agent — kurallar sayfası taslağı

Sayıların kaynağı: `math/report.json` (1 Aralık 2026 tam koşu, `math/verify.log` "All checks passed."). Motor değişirse sayılar buradan
yeniden alınır. Dil: spin / reel / scatter / free spins / payline yok. Sosyal hal (`social=true`) aşağıda ayrı; yasak terim yok.

---

## English (standard)

### How to play
Choose how many dolls to open: **1, 5 or 10** (each doll costs one bet), then press **OPEN**.
Every doll is opened shell by shell (**1 to 6 shells**). Every shell reveals a **value plate**: a blank, or a multiplier of the bet.
Deeper shells are blank less often. A doll wins **the sum of its plates × its doll multiplier**. The round wins the sum of its dolls.
The live total multiplier of the round is shown while the dolls open.

### The dolls
- **Ordinary dolls** (general, ballerina, cipher clerk, cosmonaut): ×1. The face is only a picture and never changes a value.
- **Double Agent** (black doll): multiplies its plates by **×2, ×3 or ×5**.
- **Gold doll**: uses larger plates (×0.5 to ×25) with fewer blanks and tends to have more shells.

Plate values on the table: blank, ×0.1, ×0.2, ×0.3, ×0.5, ×1, ×2, ×5, ×10. Gold doll plates: blank, ×0.5, ×1, ×2, ×3, ×5, ×10, ×25.

### Microfilm and the special rounds
**Microfilm** can come out of a doll's innermost shell. After the table is opened, a microfilm leads to a special round. The doll
it came out of decides which one:
- 1 to 4 shells → **Safehouse**
- 5 or 6 shells → **Deep Cover**
- a **gold doll with 6 shells** → **Red Square**

If several microfilms come out in one round, the strongest special round they point to is played (one per round).

Every special round is one round of **8 dolls** opened one after the other. A **FILE multiplier** grows by 1 with every opened shell, and
every doll wins **the sum of its plates × its doll multiplier × the FILE multiplier** (after its own shells). Special rounds have no blank plates.
- **Safehouse:** FILE starts at ×1. Plates ×0.1 to ×10 (gold dolls ×0.5 to ×25).
- **Deep Cover:** FILE starts at ×3, and every doll has at least 4 shells. Plates ×0.1 to ×100 (gold dolls ×0.5 to ×100).
- **Red Square** (never sold, the top event): FILE starts at ×3; 8 gold dolls with 6 shells each; every plate is ×0.5 or more
  (×0.5 to ×250). The smallest possible Red Square wins **720×** the bet, so Red Square always wins at least 720×, unless the max win ends the round first.
- Inside a Safehouse or a Deep Cover, a **gold doll with 6 shells** can also hide microfilm: **Red Square** follows that special round.

How often (1 doll per bet, published tables): a special round comes once in **206** dolls on average. Safehouse 1 in **211** dolls,
Deep Cover 1 in **8,997** dolls, Red Square 1 in **94,039** dolls. Average win: Safehouse **96.06×**, Deep Cover **294.15×**,
Red Square **2,005.94×** the bet.

### Double Agents (on / off)
Each doll costs **1.5×** the bet. Black Double Agent dolls come more often (43% of the dolls instead of 8%); every value and every rule
stays the same. Special rounds come once in **128** dolls on average (Safehouse 1 in 131, Deep Cover 1 in 5,742, Red Square 1 in 75,186).
Stays on until you switch it off.

### Special rounds you can buy
- **Safehouse — 100× the bet.** One round of 8 dolls, the FILE multiplier grows with every shell. Every Safehouse wins something.
  Average win **96.22×**; Red Square follows in 1 of **1,133** bought Safehouses.
- **Deep Cover — 300× the bet.** One round of 8 dolls with at least 4 shells each, FILE starts at ×3. Every Deep Cover wins something.
  Average win **288.66×**; Red Square follows in 1 of **463**.
Red Square cannot be bought.

### Max win and return
- Max win: **10,000×** the bet in every mode, reached by ordinary rounds. Reaching it ends the round.
- Theoretical return to player (RTP): **96.22%** in every mode (1, 5 or 10 dolls, with or without Double Agents, Safehouse, Deep Cover).
- Chance that a round wins something: 1 doll **49.15%**, 5 dolls **96.61%**, 10 dolls **99.89%**.
- Malfunction voids all wins and plays. (Stake general disclaimer text is added by the shell, not written here.)

---

## English (social: `social=true`)
Same text with these words: "each doll costs one bet" → "each doll is one play"; "the bet" → "the play amount"; "1.5× the bet" →
"1.5 plays per doll"; "100× the bet" → "100× the play amount"; "Special rounds you can buy" → "Special rounds you can get";
"cannot be bought" → "is never offered in the menu"; "wins ... the bet" stays "wins ... the play amount"; "Malfunction voids all wins and plays."
Mode labels: `1 doll`, `5 dolls`, `10 dolls`, `Double Agents`, `Safehouse`, `Deep Cover` (no forbidden terms).

Example (social, How to play): *Choose how many dolls to open: 1, 5 or 10 (each doll is one play), then press OPEN. Every doll is opened
shell by shell (1 to 6 shells). Every shell reveals a value plate: a blank, or a multiplier of the play amount. A doll wins the sum of
its plates × its doll multiplier.*

---

## Kart cümleleri (alım menüsü)
- Safehouse: "One safehouse round: 8 dolls, the FILE multiplier grows with every shell. Always wins something."
- Deep Cover: "One deep cover round: 8 deep dolls (4+ shells), FILE starts at ×3, plates up to ×100. Always wins something."
- Double Agents (aç/kapa): "Black Double Agent dolls come far more often. 1.5× per doll."
