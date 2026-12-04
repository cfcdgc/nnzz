# AW29 Jaguar Heartbreak — kitap olayları (birleştirme ajanı için)

Kaynak: `engine.js` (kökte ve `game/engine.js`, bayt bayt aynı; tarayıcıda `window.Motor`). Kitap
`{ id, payoutMultiplier, events }`; **para birimi 1/100 bahis** (1150 = 11,5×). Tek istisna: `win.base` ve `wins[].pay`/`.base`
**1/1000 bahis** (yol ödemeleri çok küçük; spin kazancı `floor(base × mult / 10)` ile 1/100'e aşağı yuvarlanır).
Son olay her zaman `finalWin`, `win === payoutMultiplier`.

## Tahta
- `board[c][r]`: `c` = makara 0..5 (soldan sağa), `r` = 0 **en üst** hücre. Boylar `HEIGHTS = [5,6,7,7,6,5]`; makaralar **alttan hizalı**
  (piramit): makara `c`'nin `r` satırı ekranda `7 - HEIGHTS[c] + r` numaralı satırdadır (0 = en üst satır, 6 = taban).
- Night of the Jaguar'da (`fsTrigger.kind === 'night'`) bütün makaralar 7 hücre (`NIGHT_HEIGHTS`, düz duvar, 117.649 yol).
- Semboller: `L1..L5` = 10 J Q K A · `H5` kakao · `H4` ketzal tüyü · `H3` kafatası · `H2` yeşim maske · `H1` yakut kalp (en değerli) ·
  `W` WILD (altın jaguar başı; yalnız makara 2–5, Strike'ta makara 1 tamamen W) · `S` BONUS (güneş taşı; makara başına en çok 1, öder değil).
  Adlar `Motor.NAMES`, ödeme tablosu `Motor.PAYTABLE` (1/1000 bahis, 3/4/5/6'lı).
- Yol ödemesi: soldan bitişik 3+ makara; WILD her sembolün yerine geçer; yalnız WILD'dan oluşan yol `H1` öder.

## Güneş diski (çarpan)
`Motor.RINGS = [1, 2, 5, 10, 25, 100, 200, 300, 400, 500]`, seviye 0..9 (`Motor.MAXLEVEL` = 9).
Seviye 1–5 = beş obsidyen halka (×2 ×5 ×10 ×25 ×100); 6–9 = halkaların hepsi yanınca **güneşin çekirdeği** her kalpte +×100 (×200..×500).
Bir spinde kazanan **her sembol** (her `wins[]` girdisi) bir **kalp**tir: jaguar o sembolün kalbini söküp diske atar, her kalp diski bir seviye
(Night'ta iki) yükseltir. Spinin bütün kazancı yükselmiş seviyenin değeriyle çarpılır. Taban oyunda ve Strike'ta disk her spinden önce
`start` seviyesine söner; bonuslarda hiç sönmez.

| Durum | başlangıç seviyesi | kalp başına | disk spinler arası |
|---|---|---|---|
| base / ante | 0 (×1) | +1 | söner |
| strike | 3 (×10) | +1 | (tek spin) |
| fifth | 0 | +1 | kalır |
| serpent | 0 | +1 | kalır |
| night | 3 (×10) | **+2** | kalır |

## Olaylar (sırayla)
| type | alanlar | ne zaman / sahne ne yapar |
|---|---|---|
| `mystery` | `kind` (`none`/`fifth`/`serpent`/`night`), `name` ("No bonus"/bonus adı), `bonus` (bu spinde düşecek BONUS sayısı 2–5; boş = 2) | Yalnız Mystery Sun kitabının **ilk** olayı. **2 Aralık (kurallar §6):** alım spininde makara 1 ve 2'de **her zaman** BONUS var (`bonusReels[0] = bonusReels[1] = 1`), kalanlar makara 3–6'da. Sahne kart/rulet göstermez: hemen alım spinine geçer; sonucu düşen BONUS sayısı gösterir. `kind` bilgisi ekranda önceden gösterilmez. |
| `strike` | `rings` (3), `mult` (10), `wildReels` (1) | Yalnız Obsidian Strike'ın ilk olayı: disk ×10'da başlar, makara 1 tamamen WILD iner. |
| `reveal` | `gameType` (`basegame`/`freegame`), `board`, `bonusReels[6]` (makara başına BONUS sayısı 0/1) | Her spinin başı: makaralar durur. **Mystery / gerilim:** `bonusReels`'i soldan sağa say; 2 BONUS'u gösteren makaradan **sonraki** makaralar yavaşlar (yalnız ekranda görünen 2 BONUS'a bağlı). |
| `serpent` | `reel`, `cells: [[c,r]]` (1–2 hücre) | Yalnız Feathered Serpent'te her `reveal`'dan sonra: tüylü yılan o makaraya sarılır, listedeki hücreler WILD olur (önce normal semboldü). Sonraki `win` bu WILD'larla hesaplanmıştır. |
| `win` | `wins: [{ sym, n, ways, pay, base, cells }]` (en değerli sembol önce; `cells` = o yolun ilk `n` makarasındaki sembol+WILD hücreleri), `base` (1/1000), `hearts` (sembol listesi, `wins` sırasıyla, kalp sayısı = uzunluk), `ringsBefore`, `rings` (yeni seviye), `mult` (= `RINGS[rings]`), `spinWin` (1/100) | Kazanan spin. Sahne: kazanan semboller oynar → jaguar kazanan yoldan tırmanır, `hearts` sırasıyla her sembolün kalbini diske atar, halkalar `ringsBefore+1 .. rings` yanar (Night'ta kalp başına iki) → toplam `spinWin` `× mult` olarak gösterilir. Spin kazanmazsa `win` olayı yoktur. |
| `trigger` | `kind` (`fifth`/`serpent`/`night`), `cells` (BONUS hücreleri) | Açılış spininde 3/4/5+ BONUS. |
| `fsTrigger` | `kind`, `name`, `spins`, `heights[6]`, `rings` (başlangıç seviyesi), `mult`, `step` (kalp başına seviye) | Bonus girişi (kitin giriş kartı). Night'ta tahta düzleşir (`heights` hepsi 7). |
| `fsSpin` | `n` (kaçıncı), `left` (bundan sonra kalan), `rings` (o anki seviye) | Her bedava spinin başı. |
| `addSpins` | `cells`, `add` (+3, en çok 30 spine kadar), `left` | Bedava spinde 3+ BONUS. |
| `nightFloor` | `add` (1/100), `win` (= 30000, 300×) | Yalnız Night of the Jaguar, bonus 300×'in altında biterse: fark diskten tamamlanır (kuralda yazılı taban). |
| `wincap` | `win` (1000000) | 10.000× tavanına ulaşıldı; tur orada biter (bonus kalan spinleri oynanmaz). |
| `fsEnd` | `kind`, `spins` (oynanan), `win` (bonusun toplamı, 1/100), `rings` (son seviye) | Bonus sonu (kitin toplam kartı). |
| `finalWin` | `win` | Her kitabın son olayı. |

## Modlar (`Motor.MODES`; ad = mod kimliği, etiket oyunda, replay'de ve `index.json`'da aynı)
| kimlik | etiket | fiyat | kitap |
|---|---|---|---|
| `base` | Base game | 1× | açılış spini (+ bonus) |
| `ante` | War Drums | 3× | base ile aynı akış, BONUS daha sık |
| `strike` | Obsidian Strike | 100× | `strike` → tek `reveal` → `win` (her alım öder) |
| `fifth` | Fifth Sun | 100× | 3 BONUS'lu açılış spini → `trigger` → bonus |
| `serpent` | Feathered Serpent | 300× | 4 BONUS'lu açılış spini → `trigger` → bonus |
| `mystery` | Mystery Sun | 300× | `mystery` → alım spini (makara 1–2'de 2 BONUS her zaman; toplam BONUS sonucu verir: 2 boş, 3/4/5 bonus) → varsa `trigger` → bonus |
Night of the Jaguar satılmaz: doğal 5–6 BONUS ya da Mystery (5 BONUS).

## Örnek kimlikler
Birleştirme ajanı senaryo kimliklerini motorla bulur (`tools/ortak.js` deseni: `Motor.katmanlar(mod)` → `L.taban + i`, `Motor.playRound`).
Katmanlar: base/ante `dogal` (0–2 BONUS) · `fifth` · `serpent` · `night`; mystery `none` · `fifth` · `serpent` · `night`; strike/fifth/serpent tek katman.
Doğrulamadaki örnekler (kayıp, kazanç, her bonus, maks. kazanç) `math/validation.json` → `modes.<mod>.examples`.
