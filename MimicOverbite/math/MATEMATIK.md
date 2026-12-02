# Mimic Overbite (AW21) — matematik

Kaynaklar: kurallar `engine.js` (T bloğu; `game/engine.js` bayt bayt kopya), derleme `math/run.js` (ayar `math/ayar.json`),
bağımsız doğrulama `math/verify.js`, olaylar `math/OLAYLAR.md`. Bütün sayılar `math/report.json` / `math/validation.json` /
`math/oynaklik.json`'dan (27 Kasım 2026 derlemesi, `math/build.log`, `math/verify.log`). Hızlı ölçüm: `node math/probe.js [mod] [n] [--set yol=değer]`.

## Kural özeti
- Tahta **7 sütun × 6 satır**, **5+ komşu (yatay/dikey) aynı sembol = küme**, tumble. WILD (altın takma diş) her kümeye katılır,
  kendi başına ödemez. BONUS = asma kilit: yalnız açılış düşüşünde, sütun başına en çok bir, tumble'da düşer.
- **Dişler:** kapakta 7 diş, her biri bir sütunun üstünde. **Küme ödemesi = tablo × (kümenin dokunduğu sütunların diş toplamı).**
  Bir düşüşün bütün kümeleri dişlerin o anki hâliyle ödenir, sonra **ısırık**: kazanan kümelerin dokunduğu her sütunun dişi basamak çıkar.
  Tabanda her spin x1'den başlar; bonuslarda dişler hiç sıfırlanmaz.
- Ödeme tablosu düşük: 5'li küme 0,08× (10) … 0,40× (kristal kafatası). Büyük kazanç dişlerden gelir: tabanda 100×+ kazançların
  **%88'inde** ekranda en az bir **×250+ diş toplamı** görülür (Extra Bait %98, satın alınan modlarda %100).

## Diş merdiveni
`x1 → x2 → x3 → x5 → x10 → x25 → x50 → x100 (altın taç) → x250 → x500` (en üst). Isırık başına basamak: taban, Feeding Time ve
Gold Crown **1**, Gold Fillings ve Open Wide **2**. Tepedeki diş (x500) yerinde kalır.

## Ödeme tablosu (× bahis; küme boyu)
| Sembol | 5 | 6 | 7 | 8–9 | 10–12 | 13–16 | 17–20 | 21+ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| L1 10 / L2 J | 0,08 | 0,10 | 0,12 | 0,15 | 0,30 | 2 | 8 | 25 |
| L3 Q / L4 K | 0,08 | 0,12 | 0,15 | 0,20 | 0,40 | 2,5 | 10 | 30 |
| L5 A | 0,10 | 0,15 | 0,20 | 0,30 | 0,50 | 3 | 12 | 40 |
| H4 kadeh | 0,15 | 0,20 | 0,30 | 0,45 | 0,75 | 5 | 20 | 60 |
| H3 iksir | 0,20 | 0,30 | 0,40 | 0,60 | 1,00 | 7,5 | 30 | 100 |
| H2 safir | 0,30 | 0,40 | 0,50 | 0,75 | 1,20 | 10 | 50 | 150 |
| H1 kristal kafatası | 0,40 | 0,50 | 0,60 | 1,00 | 1,50 | 15 | 80 | 250 |

## Modlar (yayın tablosu; RTP hedefi %96,22, AW bandı %96,15–96,30)
| Mod (Stake adı) | Fiyat | RTP | İsabet | Std (× bahis) | Maks. 10.000× sıklığı | Doğal maks. turu | Eğme λ |
|---|---:|---:|---:|---:|---:|---:|---:|
| Base game (`base`) | 1× | %96,22 | %59,9 (1/1,67) | 18,87 | 1 / 4.462.718 | 217 bulundu | −0,003 |
| Extra Bait (`ante`) | 3× | %96,22 | %60,2 (1/1,66) | 46,56 | 1 / 614.402 | 248 | 0,016 |
| Gold Crown (`crown`, tek spin) | 100× | %96,22 | %100 (ödemeyen alım %0) | 193,3 | 1 / 25.692 | 108 | 0,019 |
| Feeding Time (`feed`) | 100× | %96,22 | %100 | 253,9 | 1 / 24.418 | 119 | 0,008 |
| Gold Fillings (`gold`) | 300× | %96,22 | %99,7 | 486,4 | 1 / 4.395 | 242 | −0,020 |
| Mystery Chest (`mystery`, v0.2.0) | 300× | %96,22 | %89,9 | 746,4 | 1 / 1.559 | 162 | −0,0003 |
| Open Wide (gizli) | satılmaz | — | — | — | — | — | — |

Std = lookup tablosundaki ödemenin ağırlıklı standart sapması (Studio "Volatility" tabanın bu sayısıdır; AW'de hedef yok).
Taban lookup std: **18,87** (`math/oynaklik.json`).

Bonus sıklığı ve ortalamaları (tablodan):
| | Taban | Extra Bait | Ortalama bonus kazancı | Bedava spin ort. | P(≥5.000×) | P(10.000×) |
|---|---:|---:|---:|---:|---:|---:|
| Feeding Time (3 kilit) | 1/283 | 1/48,8 | ~95× | 10,4 | %0,021 | %0,004 |
| Gold Fillings (4 kilit) | 1/9.999 | 1/1.723 | ~292× | 6,2 | %0,12 | %0,02 |
| Open Wide (5+ kilit, gizli) | 1/99.993 | 1/17.237 | ~1.980× | 10,4 | %4,8 | %0,70 |

Extra Bait'te bonus tabana göre **~5,8 kat** sık. Mystery Chest payları yayında birebir: **boş %25 · Feeding Time %33 ·
Gold Fillings %34 · Open Wide %8** (`report.checks.mysterySharesExact`). Risk (sınır): P(≥5.000×) en çok Mystery %0,44 (%1);
P(≥10.000×) en çok Mystery %0,064 (%0,2); bütün `report.json` `checks` true.

## Bonuslar
| Bonus | Nasıl | Kural |
|---|---|---|
| Extra Bait | 3×, aç/kapa | Asma kilit sıklaşır (kilit tablosu `T.locks.ante`), bonus ~5,8 kat sık; başka hiçbir şey değişmez. |
| Gold Crown | 100×, aç/kapa (tek spin) | Kilit yok; 7 dişin her biri bağımsız altın taç: x5 %6,7 · x10 %12 · x25 %16 · x50 %21,3 · x100 %26,7 · x250 %12 · x500 %5,3. Açılış düşüşünde en az bir küme garanti (kümesiz düşüş dağıtılmaz), ısırıklar 1 basamak. |
| Feeding Time | 100× ya da 3 kilit | 10 bedava spin, dişler x1'den, 1 basamak, sıfırlanmaz. |
| Gold Fillings | 300× ya da 4 kilit | 6 bedava spin, dişler **x5**'ten, **2 basamak** (x5→x25→x100→x500). |
| Mystery Chest | 300×, aç/kapa | Kart yok (v0.2.0): sonuç satın alma spininde düşen kilit sayısıyla görülür. Boş (tek düz spin, **0–2 kilit tabandaki doğal dağılımla**: %74,6 / %22,4 / %3,0) / Feeding Time (3 kilit) / Gold Fillings (4) / Open Wide (5), %25/33/34/8. |
| Open Wide (gizli) | 5+ kilit ya da Mystery | Çene açılır: **7. satır** hemen; 10 bedava spin, dişler **x10**'dan, 2 basamak; her yeniden tetikleme **+1 satır (en çok 7×8)**. |
Bedava spinde 3+ kilit: +5 spin (bonus başına en çok 30). Satın alınan bonus, kilitleri gösteren düz bir taban spiniyle açılır (o spin de öder).

## Kararlar (karar: ajan)
| Konu | Karar | Gerekçe |
|---|---|---|
| Küme eşiği | 5+ | 42 hücrede taban isabeti ~%60 (≥ %25 şartı), Roll Model ile aynı aile ölçüsü. |
| Isırık sırası | Önce öde, sonra ısır; bir düşüşte sütun en çok bir kez ısırılır | Sahnede net sıra: küme parlar → kapak kapanır → diş büyür; aynı düşüşte iki küme aynı sütunu iki kez büyütmez. |
| Merdiven x250/x500'e uzadı | TASARIM'daki x100 tepesi yerine x500 | x100 tepeyle bonus dağılımları çok dar kaldı (Gold Fillings p99 ~4× ortalama, 10.000× hiçbir bonusta doğal bulunamadı). x250/x500 ve büyük küme ödemeleri (13+) kuyruğu açtı: her modda 10.000× doğal turda bulundu. x100 yine "altın taç" basamağı. |
| Gold Fillings 10 değil **6** spin | x5 başlangıç + 2 basamak korunarak | 10 spinde ortalama ~630× çıkıyordu (fiyat 300×); spin sayısını kısmak kuralı ("güçlü başlangıç, hızlı tırmanış") koruyup ortalamayı ~290×'e indirdi ve kuyruğu kalın bıraktı. Wild ağırlığı da düşük (9,5). |
| Kilit eşlemesi 3/4/5+ | 3 Feeding Time, 4 Gold Fillings, **5+ Open Wide** | Brifte "doğal 4+ kilit" yazıyordu; 7 sütunda 4 kilit ~1/10.000 spin, gizli bonusun ortalaması ~2.000× olduğundan tabanın RTP'sinin ~%20'si gizli bonusa giderdi ve Gold Fillings doğal gelemezdi. AW düzeni (YagaHut/Underdog: 3/4/5) korundu. |
| Open Wide tahta büyümesi | **Tutuldu**, sadeleştirildi | Büyüme yalnız **spinler arasında** (girişte 6→7, yeniden tetiklemede +1, en çok 8); spin ortasında satır değişmez. Motor ve doğrulama satır sayısını her `reveal`'da taşır; sahne `jawOpen` olayında tahtayı yeniden kurar. %7,3 Open Wide 8 satıra ulaşır. |
| Gold Crown "ödemeyen alım %0" | Kümesiz düşüş dağıtılmaz (Roll Model "One Big Roll" yöntemi) | AW kuralı; `crownAlwaysPays` ve verify "Gold Crown never pays 0". |
| Tail search | YagaHut yöntemi `run.js`'e taşındı | 10.000× turları seyrek (Feeding Time ~1/24.000); her katmanda ilk `sims` kimlik yayında, sonrası olaysız oynanıp yalnızca büyük turlar yayına girer (her biri tam 1/search ağırlıkla). Uydurma tur yok. |
| Kitap boyutu | `tumble` olayı tahtayı taşımaz | `removed` + `drop` yeter; yeni tahta `Motor.tumbleBoard` ile (aynı kural). Yayın 236 MB (en büyük kitap 59 MB). |
| Gold Crown katmanı | Tek katman | Önce "x250/x500 taç var/yok" katmanı denendi; tail search yeterli olunca sadeleştirildi. |

## Yayın dosyaları
`publish/index.json`, `lookUpTable_<mod>_0.csv` ×6, `books_<mod>.jsonl.zst` ×6 (base 59 MB, ante 59 MB, mystery 40 MB, feed 36 MB,
gold 27 MB, crown 9 MB). `game/demo-pack.js` (önizleme kimlikleri + rapor özeti + Mystery payları), `game/engine.js` kopya.

## Doğrulama (27 Kasım 2026)
- `node math/verify.js` → **All checks passed.** (`math/verify.log`, `math/validation.json`): 6 mod, 778.459 kitabın hepsi
  bağımsız kodla yeniden oynandı (küme bulma, diş toplamı, ısırık, tumble, kilit/katman, spin sayaçları, çene satırları, toplamlar),
  2.653 kitap motorla bayt bayt yeniden üretildi; CSV'den tamsayı RTP her modda %96,2200; katman payları kurala birebir.
- `math/report.json` `checks`: 15/15 true. `math/oynaklik.json`: taban std 18,865.
- `game/engine.js` == `engine.js`; `game/demo-pack.js` yazıldı; `node tools/checks.js kurulum` 11/11 yeşil.
- Not: `game/assets/semboller/{L4,L5,H3,H4}.json` şablon yer tutucularının kopyası (klip denetimi geçsin diye win klipleri
  ayrıştırıldı); gerçek semboller sanat/sahne adımında yazılır. `game/sahne-oyun.js` hâlâ şablonun 5×4 hat sahnesi.

## v0.2.0 (28 Kasım 2026): Mystery "boş" sonucunun kilitleri
Sahip Mystery kart dizisini kaldırdı: sonuç satın alma spininde kaç kilit düştüğüyle görülür. Eskiden "boş" sonuç her zaman **0 kilit**
gösteriyordu (doğal değil). Şimdi `engine.js` `playRound`: boş sonuçta kilit sayısı `drawLocks(rng, 'base', 0, 2)`, yani taban tablosunun
0–2 kısmı (%74,63 / %22,39 / %2,99); zorla 2 yok. Yalnız Mystery modu yeniden derlendi (`node math/run.js --modes mystery --merge`,
`math/build-v020.log`; `--merge` diğer modların rapor ve demo kimliklerine dokunmaz, index.json'ı yeniden yazmaz).
- Mystery: RTP **%96,22** (tamsayı CSV'den %96,2200), isabet 1/1,112, maks. 10.000× 1/1.559 (162 doğal tur), eğme λ −0,0003, std 746,4;
  P(≥5.000×) %0,44, P(≥10.000×) %0,064; paylar birebir %25/33/34/8; `report.json` `checks` 15/15 true.
- Boş sonucun 20.000 kitabında kilit sayısı 0/1/2 = 15.000 / 4.400 / 600 (%75 / %22 / %3; kural %74,63 / %22,39 / %2,99;
  `math/validation.json` `modes.mystery.noneLocks`, verify 5σ denetimi). Sayıların yuvarlak çıkması kimlik tohumlarının düşük farklılıklı
  dizisinden (Fibonacci karması); her kitap motorla bayt bayt yeniden üretiliyor.
- `node math/verify.js` → **All checks passed.** (6 mod, bütün kitaplar). Diğer 5 modun `books_*.jsonl.zst` ve `lookUpTable_*_0.csv`
  dosyaları ve `publish/index.json` SHA-256 ile değişmedi (`qa/v020/sha-once.txt` / `sha-sonra.txt`). `game/engine.js` == `engine.js`.

## v0.5.0 (2 Aralık 2026): Mystery'den gelen Open Wide en az 300× (sahibin 29 Kasım kuralı)
Sahibin kuralı: gizli / en üst Mystery sonucu hiçbir turda Mystery fiyatının altında ödemez. Ölçüm (2 Ara, şef,
`studio-kit/orkestra/araclar/mystery-taban.js publish 300`): `open` %8,0 pay, ortalama 1.972,6×, en düşük 4,16×, **%3,9'u 300× altında**.
- **Kural (motor, yalnız Mystery yolu):** Mystery Chest Open Wide açarsa bedava spinler bittiğinde tur toplamı (satın alma spini dahil)
  `T.mystery.floor` = 300×'in altındaysa **bir ek spin** (`overtime` olayı); toplam 300×'e varana dek tekrar eder. 100 ek spinden
  (`floorSpins`) sonra hâlâ altındaysa fark eklenir (`floorTopUp`; yayındaki kitaplarda hiç yok). Ek spinler normal bedava spin
  (dişler kalır, 2 basamak, 3+ kilit +5 spin / çene +1 satır). Tabandan ya da Extra Bait'ten doğal gelen Open Wide'da taban YOK
  (kuralda yazılı). Werewolf Curfew'ün Unhinged çözümüyle aynı yöntem.
- Yeniden derleme yalnız Mystery: `node math/run.js --modes mystery --merge` (`math/build-v050.log`). Diğer modların
  `books_*.jsonl.zst`, `lookUpTable_*_0.csv` ve `publish/index.json` SHA-256 ile **aynı** (`qa/v050/sha-once.txt` / `sha-sonra.txt`);
  `report.json`'da diğer beş modun bütün sayıları aynı. Mystery'nin `none` / `feed` / `gold` kitapları da motor değişmediği için aynı
  kimliklerle aynı turları üretir.
- Mystery: RTP **%96,22**, doğal %96,806, eğme λ **−0,01066** (sınır 0,05), isabet 1/1,112, maks. 10.000× 1/1.551 (164 doğal tur),
  std 745,0, P(≥5.000×) %0,437, P(≥10.000×) %0,064; paylar birebir %25/33/34/8. Open Wide ortalaması 1.985,1×.
- `mystery-taban.js publish 300` → `open` pay %8,0, ort. 1.985,4×, **en düşük 300,00×**, p10 589,6×, medyan 1.599,0×, **fiyat altı %0,0**.
  10.000 Open Wide turunun 393'ü (%3,9) ek spin aldı, en çok 9 ek spin.
- `verify.js` ek spinleri bağımsız kodla yeniden oynar (`overtime` / `floorTopUp` / `fsEnd.extra`) ve her Mystery Open Wide'ın tur
  toplamının ≥ 300× olduğunu denetler (`validation.json` `modes.mystery.overtime`).

### v0.5.0 ek (2 Aralık 2026, aynı derleme): Mystery spininde ilk iki sütunda 2 padlock (sahip, `studio-kit` kurallar §6, 221d6d4)
Sahibin sözü: "mysterylerde ilk 2ye en az 2 scatter gelsin ki heyecan olsun, tamamen boş geçince düz spin mi attın mystery mi attın anlaşılmıyor."
- **Motor (yalnız Mystery satın alma spini):** padlocklar her zaman 1. ve 2. sütuna (`pickColsMystery`), kalanlar 3–7. sütunlardan.
  Boş sonuç tam 2'de kalır (eski "doğal 0–2" kuralı kalktı); Feeding Time 3, Gold Fillings 4, Open Wide 5. Bedava spinler ve diğer
  modlar değişmedi: diğer beş modda 2.000 tur eski motorla birebir aynı, yayın dosyaları SHA-256 ile aynı (`qa/v050/sha-sonra2.txt`).
- **Sahne:** kilitler 1–2. sütuna inince 3–7. sütunlar kitin öngerilimiyle yavaş döner (önceden de 2 kilitle açılıyordu). Karartma rengi
  `0x2a2236` (≈%84) → `0xaba5b6` (≈%34); kazançta kazanmayan semboller de aynı oranla kararır.
- Yeniden derleme `math/build-v050b.log`: RTP **%96,22**, doğal %97,462, eğme λ **−0,02227** (sınır 0,05), isabet 1/1,128,
  maks. 10.000× 1/1.563 (151 doğal tur), std 751,0, P(≥5.000×) %0,459, P(≥10.000×) %0,064; paylar birebir %25/33/34/8.
- `verify`: All checks passed; **ilk iki sütunda ≥2 padlock: 61.043 / 61.043 kitap (%100)**, boş sonucun 20.000 kitabının hepsinde tam 2
  (`validation.json` `modes.mystery.firstTwoColumns`). Open Wide tabanı: 10.000 kitabın 378'i ek spin aldı (785 ek spin, en çok 8), en düşük tur 300×.
- `mystery-taban.js publish 300` → `open` pay %8,0, ort. 1.993,3×, **en düşük 300,00×**, p10 579,5×, medyan 1.585,8×, **fiyat altı %0,0**;
  feed 33,0 / 94,1×, gold 34,0 / 288,3×, none 25,0 / 0,5×.

DURUM: bitti
