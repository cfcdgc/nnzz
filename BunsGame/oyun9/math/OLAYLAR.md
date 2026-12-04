# Genie Loophole (BG28): kitap olayları

Kaynak: `engine.js` (tek kural kaynağı; `game/engine.js` bayt bayt kopyası, tarayıcıda `window.Motor`). Kitap
`{ id, payoutMultiplier, events }`; bütün tutarlar **bahsin 1/100'ü** (1150 = 11,5×). Son olay her zaman `finalWin`.
Sembol kimlikleri nötr: sanat yeniden çizilse de değişmez.

## Sembol kimlikleri
| Kimlik | Ne | Not |
|---|---|---|
| `L1` `L2` `L3` `L4` `L5` | düşükler, değer sırasıyla (10 · J · Q · K · A önerisi) | ödeme tablosu `E.T.pay` |
| `H5` `H4` `H3` `H2` `H1` | yüksekler, H1 en değerli | sanat ajanının yeni seti hangi nesneyi hangi kimliğe koyarsa |
| `WILD` | cin portresi; makara 2–6, makara başına en çok 1 | her ödeyen sembolün yerine geçer, kendisi ödemez |
| `BONUS` | küçük lamba; makara başına en çok 1 | ödemez; açılış spininde sayısı bonusu seçer |

Ödeme (yol başına, 1/100 bahis; 3/4/5/6'lı): L1 1/1/2/3 · L2 1/1/2/3 · L3 1/2/2/4 · L4 1/2/3/4 · L5 1/2/3/5 ·
H5 2/3/4/6 · H4 2/3/5/8 · H3 3/4/6/10 · H2 3/5/8/12 · H1 4/6/10/15. **Yol (path)** = bir sembolün bütün yolları:
`win = pay × ways`. Kurallar sayfası tabloyu `Motor.T.pay`'den okuyabilir.

## Mühürler (çarpan)
Üç mühür, kulpta alttan üste: dizin 0 (alt), 1 (orta), 2 (üst). Her olayda `seals: [{ v, lit }, ...]` (3 öğe, alt → üst) ve
`mult` (yanan mühürlerin çarpımı; sönük mühür 1 sayılır) **o anki durumu** verir. Sahne mühür değerini olaydan yazar
(resme sabit ×2/×5/×10 basılmamalı: değer moda göre değişir ve bonusta ikiye katlanır).
| Durum | Değerler | Kural |
|---|---|---|
| Ana oyun (base, rubthelamp, alım spinleri) | ×2 · ×3 · ×5 | her spinden önce hepsi söner; en çok ×30 |
| One Wish | ×5 · ×10 · ×10 | spin başında üçü yanık (×500) |
| Three Wishes | ×2 · ×5 · ×10 | yanan mühür bonus sonuna kadar yanık kalır (×100) |
| Master Wish | ×5 · ×5 · ×10 | yanan mühür kalır (×250) |
| Unbottled (gizli) | ×2 · ×5 · ×10, üçü yanık başlar | her bedava spinden önce bir mühür ikiye katlanır (alt, orta, üst, alt, orta; en çok ×20): ×200 · ×400 · ×800 · ×1600 · ×3200 |
Three Wishes / Master Wish'te 3+ BONUS: +3 spin (en çok 30) ve **bütün mühürlerin değeri ikiye katlanır** (yanık ya da sönük).
Her kazanan yol sıradaki **sönük** mührü yakar (en büyük yol önce). Spin kazancı = yolların toplamı × `mult`.

## Olaylar (sırayla)
| type | Alanlar | Ne zaman / sahne |
|---|---|---|
| `wish` | `seals`, `mult` (500) | yalnız One Wish, ilk olay: üç mühür yanık gelir |
| `reveal` | `gameType` (`basegame`/`freegame`), `rows` (6; Unbottled'da 7), `board[c][r]` (c = makara 0–5 soldan, r = satır 0 = üst), `lamps[6]` (her makarada kaç BONUS: 0/1), `seals`, `mult` (spin başındaki durum), `mystery: true` (yalnız Mystery Lamp'in satın alma spini) | her spinin başı. **Mystery gerilimi:** `lamps`'ı soldan say; 2. BONUS'un düştüğü makaradan sonraki makaralar yavaşlar (yalnız ekranda görünen 2 BONUS'a bağlı) |
| `win` | `paths: [{ sym, n (makara sayısı 3–6), ways, pay, win, cells: [[c,r]...] (yolun bütün hücreleri, WILD dahil), light (bu yolun yaktığı mühür dizini ya da null) }]` (büyükten küçüğe), `raw` (yolların toplamı), `light` (bu spinde yanan mühür dizinleri), `seals`, `mult`, `spinWin` (= raw × mult) | kazanan spin; duman şeridi her yolun hücrelerini soldan sağa bağlar, `light` sırasıyla mühür yanar, sonra çarpım |
| `trigger` | `cells` (BONUS hücreleri), `count`, `kind` | açılış spininde 3+ BONUS |
| `fsTrigger` | `kind` (`three` · `master` · `unbottled`), `name` ("Three Wishes" · "Master Wish" · "Unbottled"), `cells`, `spins` (10 · 12 · 5), `rows` (6 · 6 · 7), `seals`, `mult` | bonus girişi (kitin giriş kartı); Unbottled'da tahta 6×7 olur |
| `fsSpin` | `n` (kaçıncı), `left` (kalan) | her bedava spinin başı |
| `sealUp` | `seal` (dizin), `from`, `to`, `seals`, `mult` | yalnız Unbottled, her `fsSpin`'den hemen sonra, `reveal`'dan önce |
| `addSpins` | `cells` (BONUS), `add` (3; 30 sınırında daha az ya da 0), `left`, `seals` (ikiye katlanmış), `mult` | Three Wishes / Master Wish'te 3+ BONUS |
| `contractFloor` | `from`, `to` (45000 = 450×), `add` | yalnız Unbottled, tur toplamı 450×'in altında kaldıysa: "cinin sözleşmesi" tamamlar |
| `wincap` | `win` (500000) | 5.000×'e ulaşıldı; tur orada biter (o spinin `win` olayı yazılmış olur, kalan spin oynanmaz) |
| `fsEnd` | `kind`, `spins` (oynanan), `win` (bonusun kazancı: açılış spini hariç, taban dahil), `seals`, `mult` | bonus sonu (toplam kartı) |
| `finalWin` | `win` (= payoutMultiplier) | her kitabın son olayı |

Tipik sıra: ana oyun `reveal [win] [trigger fsTrigger (fsSpin [sealUp] reveal [win] [addSpins])… [contractFloor|wincap] fsEnd] finalWin`.
One Wish: `wish reveal win [wincap] finalWin` (her zaman en az bir yol kazanır).

## Modlar (kimlikler `index.json`, oyun ve replay'de aynı; sosyal güvenli)
| Mod kimliği | Ad (label) | Fiyat | Ne |
|---|---|---:|---|
| `base` | Base game | 1× | |
| `rubthelamp` | Rub the Lamp | 2× | Ante: BONUS sık |
| `onewish` | One Wish | 100× | tek spin, ×500 yanık mühür, her alım öder |
| `threewishes` | Three Wishes | 100× | tam 3 BONUS'lu açılış spini + bonus |
| `masterwish` | Master Wish | 300× | tam 4 BONUS'lu açılış spini + bonus |
| `mysterylamp` | Mystery Lamp | 300× | bir satın alma spini: 3/4/5 BONUS → Three Wishes / Master Wish / Unbottled; paylar **%60 / %32 / %8**, boş yok. **1. ve 2. makarada her zaman birer BONUS** (`lamps[0] = lamps[1] = 1`); sonucu 3–6. makaralara düşen 1/2/3 BONUS belirler |
Unbottled satılmaz: doğal 5–6 BONUS ya da Mystery Lamp. Fiyatlar `Motor.MODES[mod].cost`.

## Senaryo kimlikleri (rastgele spin döngüsü yerine)
Katmanlı kimlik: `id = katman × 10.000.000 + n`; `Motor.katmanlar(mod)` → `[{ ad, taban, olasilik, lo, hi }]`.
base/rubthelamp katmanları: `dogal` (0–2 BONUS), `three`, `master`, `unbottled`; mysterylamp: `three`, `master`, `unbottled`.
Örn. doğal Unbottled: `Motor.playRound('base', Motor.katmanlar('base')[3].taban + 1)`. Yayınlanan örnekler (kayıp, kazanç,
her bonus, taban tamamlama, maks. kazanç) `math/validation.json` → `modes.<mod>.examples`.
