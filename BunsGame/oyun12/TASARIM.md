# Chameleon Showcase (BunsGame oyun 12, BG36) — tasarım

Aşama A bu dosyayı 4 Aralık 2026 gecesi yazdı. Aşama B buradan devam eder. Kararların gerekçeleri `SEF-NOTLARI.md`'de, olay alanları `math/OLAYLAR.md`'de.

## 1. Tek cümlelik fikir
Tahta, gece kuyumcusunun cam kapaklı kadife vitrinidir (7 bölme × 5 kat). Frak giymiş, hırsız maskeli bukalemun vitrinin üst çerçevesinin **arkasına** tutunur. Kuyruğu sağ üst köşe başlığına dolanır. Dilini bölmelere uzatıp taşları yalar; yaladığı taş onun rengine döner ve WILD olur. 6+ elmas düşünce camı kırar (Smash Round), dolan her sütunla vitrinin üstündeki 7 kırmızı alarm lambasından biri daha yanar.

## 2. Tahta ve semboller
- 7×5 vitrin, 35 kadife bölme. Ekranı dolduran büyük tahta; küçük kutu değil.
- **Koşu:** aynı taşın bir **satırda** (3–7) ya da bir **sütunda** (3–5) yan yana 3+ dizisi öder.
  - Her koşu ayrı öder; çapraz koşu yok.
  - WILD her taşın yerine geçer ve koşusunu ×2 yapar (2 WILD ×4, 3 WILD ×8).
  - Yalnız WILD'lardan oluşan 3+ dizi Taç gibi öder.
- Semboller (`art/k2/semboller.png`; renkler ayrı, siluetler ayrı):

  | Kod | Sembol | Renk | Ödeme 3/4/5/6/7 (× bahis) |
  |---|---|---|---|
  | T | 10 (yontulmuş taş harf) | camgöbeği | 0,45 / 1,10 / 2,65 / 6,60 / 16,50 |
  | J | J | turuncu | 0,45 / 1,10 / 2,65 / 6,60 / 16,50 |
  | Q | Q | pembe | 0,45 / 1,30 / 3,10 / 7,70 / 19,80 |
  | K | K | mavi | 0,65 / 1,55 / 3,50 / 8,80 / 22 |
  | A | A | mor | 0,65 / 1,55 / 3,50 / 8,80 / 22 |
  | P | inci kolye | krem | 1,10 / 2,65 / 6,60 / 17,60 / 44 |
  | S | zümrüt scarab | yeşil | 1,30 / 3,30 / 8,80 / 22 / 55 |
  | H | yakut kalp | kırmızı | 1,75 / 4,40 / 11 / 26,40 / 66 |
  | C | mücevherli taç | altın | 2,20 / 5,50 / 13,20 / 33 / 88 |
  | W | WILD: maskeli bukalemun başı | limon-camgöbeği | yalnız dilden |
  | B | BONUS: kırmızı alarm sireni | kırmızı | sütun başına en çok 1 |
  | D | elmas (üstünde değer etiketi) | camgöbeği | 0,5×–500×; yalnız açılış spininde |

- Oyun düzeni (1280×720, kodla):
  - Hücre 104 px, iç cam 728×520.
  - Çerçeve yaklaşık 770×600 (y 8 → 608 = %83 Y).
  - Bar bölgesi 608–720.
  - Sembol hücrenin %84–88'i.
- Portre düzeni Aşama B'de aynı oranlarla kurulur.

## 3. Modlar ve matematik
Sayılar tam derlemeden alındı (4 Aralık 2026): `math/report.json`, `math/oynaklik.json`, doğrulama `math/verify.log`.
- Maks. kazanç her modda 5.000× ve hepsi doğal turdur.
- Eğme |λ| ≤ 0,02, yani tasarım hedefi 0,03'ün içinde.

| Mod | Fiyat | RTP | Std (bahis) | İsabet | 5.000× sıklığı | Doğal RTP |
|---|---|---|---|---|---|---|
| base | 1× | %96,69 | 6,96 | 1/1,94 (%51,6) | 1/4.790.530 | %96,07 |
| ante · Inside Job | 2× | %96,69 | 14,26 (fiyata göre 7,13) | 1/1,89 | 1/1.242.140 | %97,70 |
| onesmash · One Smash | 70× | %96,69 | 67,6 | 1/1 (en az 20×) | 1/395.597 | %96,62 |
| lights · Lights Out | 29× | %96,69 | 50,8 | 1/1 | 1/175.405 | %97,90 |
| crown · Crown Room | 93× | %96,69 | 119,3 | 1/1 | 1/56.847 | %97,53 |
| mystery · Mystery Case | 109× | %96,69 | 315,2 | 1/1 | 1/805 | %96,52 |

- **Dil (imza olay):** bonussuz base spinlerinin %13,0'ünde (1/7,7). Doğrulama bunu tabloya karşı ölçer.
- **Smash Round (ek bonus):**
  - base 1/62,4 spin, ortalama 14,2×, medyan 11×, base RTP'nin %23,6'sı.
  - ante 1/64,4.
  - Alarm seviyesi: %96,3 ×1, %3,4 ×2, %0,3 ×3.
- **One Smash:** en küçük 20×, p10 32×, medyan 52×, fiyatın altında kalma %72,3. Fiyatın %20'sinin altında alım yok.
- **Bonuslar (base):**
  - Lights Out 1/181, ortalama 27,9×.
  - Crown Room 1/3.024, ortalama 90,1×.
  - Blue Heart 1/96.878, ortalama 717×, en küçük 109,3×, p10 181×.
- **Mystery sonuçları (109×):**
  - Lights Out %57, ortalama 28,3×.
  - Crown Room %35, ortalama 89,7×.
  - Blue Heart %8, ortalama 716,9×. Blue Heart'ın fiyat altı payı %0, p10 180,8× (≥ 1,5 × 109 = 163,5). Kaynak `math/mystery-taban.txt`.
- **P(≥ 5.000×):** en çok mystery'de %0,124. Sıkı sınır %1'in içinde.

## 4. Bonuslar ve ek bonus: ekranda saniye saniye
Süreler normal hız içindir. Turbo hepsini ~0,5×, slam ~0,2× kısaltır. "Geç" bonusu oynatmadan toplam ekranına götürür.

### 4.1 Dil (imza olay, her modda, base'de %13 spin)
| t (sn) | Ekran |
|---|---|
| 0,0 | Taşlar iner (`reveal`). |
| 0,15 | Bukalemunun bir gözü hedef hücreye döner; göz bebeği hücreyi izler. |
| 0,35 | Dil tek bir eğri olarak hücreye uzanır (ileri 0,18 sn). Uçtaki yapışkan top taşa değer. |
| 0,55 | Taş limon-camgöbeği renge döner, maske belirir, WILD olur; dil geri çekilir (0,2 sn). |
| 0,75 | 2. ve 3. WILD için aynı hareket tekrarlanır (her biri 0,3 sn). |
| sonra | Koşular parlar (`win`). WILD olan koşuda "×2 / ×4 / ×8" rozeti çıkar. |

Bukalemunun bedeni, yaladığı taşın rengine bir an kayar (bedenin yakın yarısı); sonra kendi rengine döner.

### 4.2 Smash Round (ek bonus, hold & win; base / Inside Job / One Smash)
| t | Ekran |
|---|---|
| 0,0 | Açılış spininde 6+ elmas: elmaslar parlar, alarm lambaları kırmızı yanıp söner, siren çalar. |
| 0,6 | Bukalemun üst çerçeveden çekiç ya da cam kesiciyle vitrine vurur. Cam çatlar ve dağılır (0,4 sn). |
| 1,0 | Elmas olmayan bütün taşlar aşağı düşüp kaybolur; elmaslar kilitlenir, değerleri okunur. Sağda "3" sayacı (pip) görünür. |
| 1,6 | `smashSpin`: her boş bölmede kısa bir ışıltı (0,5 sn). Yeni elmas düşerse "tık", sayaç 3'e döner, pip'ler yeniden dolar. Elmas düşmezse sayaç bir pip söner. |
| her dolan sütun | Sütunun tepesindeki alarm lambası yanar. Çarpan rozeti ×1 → ×2 → ×3 → ×5 → ×10 → ×15 → ×25 → ×50 büyür. Bütün elmaslar rozet değeriyle bir kez titrer. |
| bitiş | `smashEnd`: elmaslar tek tek toplama uçar (0,08 sn aralıkla). Toplam × alarm sayılır. 35 bölme dolarsa "CROWN JEWEL" +1.000× damgası basılır. |
| +1,2 | Cam geri iner, tahta normale döner. Bonus da varsa fsTrigger'a geçilir. |

One Smash (70×) aynı akıştır: 10 elmas, alarm ×2'den başlar, dil yok.

### 4.3 Lights Out (3 siren, 10 spin)
| t | Ekran |
|---|---|
| 0,0 | Üç siren döner ve çalar. Işıklar söner; vitrin yalnız kırmızı lazerlerle aydınlanır. |
| 0,5 | Giriş ekranı (`bonus-giris-taslak.png`): bukalemun ipten baş aşağı iner, camda daire keser, elinde fener. "LIGHTS OUT · 10 SPINS · WILDS STAY". Dokununca başlar. |
| her spin | Taşlar iner, dil yalar, WILD **yerinde kalır** (kenarında soluk mavi kadife ışığı). Sonraki spinlerde `held` hücreler hiç dönmez. |
| 2+ siren | "+3 SPINS" sayaca uçar (en çok 25). |
| son | Toplam ekranı; zil yok. |

### 4.4 Crown Room (4 siren, 12 spin)
| t | Ekran |
|---|---|
| 0,0 | Dört siren. Vitrinin üstünde büyük pirinç alarm zili iner, "×1" yazar. |
| her spin | Dilin her yeni WILD'ı zile çarpar; zil sallanır, basamak çıkar (×1 → ×2 … ×250). Zil **hiç düşmez**. Her kazanç zil değeriyle çarpılır ve rozet koşunun üstünde görünür. |
| 2+ siren | +3 spin. |
| son | Toplam ekranı, zil son değerinde parlar. |

### 4.5 Blue Heart (5+ siren ya da Mystery'den; satılmaz, 10 spin)
| t | Ekran |
|---|---|
| 0,0 | Beş siren; vitrinin ortasında dev mavi kalp elması iner ve açılır: "+100×" sayılır. |
| 1,2 | 3 bölmeye dil üç kez uzanır; 3 yapışkan WILD olur. Zil ×2'den başlar. |
| her spin | Yeni WILD hem yapışır hem zili çalar (Lights Out + Crown Room birlikte). |
| son | Toplam Mystery fiyatının altında kaldıysa `floor` ekranı farkı ayrı satırda gösterir: "MINIMUM 109×". |

### 4.6 Mystery Case (109×)
Kasa kilidi sesiyle spin başlar. 1. ve 2. sütunda siren **hemen** görünür; 3–7. sütunlar beklenti ile tek tek yavaşlar. Sonuç yalnız düşen siren sayısıdır (3/4/5); kart, rulet ya da ortada levha yok.

### 4.7 Inside Job (2×, ante)
Aç/kapa. Açıkken bukalemunun maskesi göz bandına iner, vitrin lambaları kırmızıya döner. Sirenler daha sık düşer.

## 5. Maskot (bukalemun) durumları ve olaylar
Tek beden, kesme kukla. Eklemler kostümün **altında** olmalı: omuz frak omzunun altında, dirsek kol içinde, bilek beyaz manşetin içinde.
- Kaldırılmış kol manşetten çıkar (K2'de böyle). Gövde vitrin başlığının arkasında kalır, yalnız baş, bir kol ve kuyruk görünür.
- Dil tek eğri parça olmalı (Mimic dersi): kodla çizilen Bezier, ucunda yapışkan top. Parçalı dil yasak.

| Durum | Ne yapar | Hangi olayla |
|---|---|---|
| idle | Gözler bağımsız döner; kuyruk köşede kıvrılır, nefes alır; renk yavaşça dalgalanır. Her 4–7 sn bir göz tahtadaki bir taşa kayar. | sürekli |
| spin | Başını eğip vitrine bakar, parmakları çerçeveye vurur. | `reveal` öncesi |
| lick | Göz hedefe kilitlenir → dil → beden yaladığı taşın rengine kayar. | `tongue` |
| react_small | Göz kırpar, kuyruk ucu kıvrılır. | `win` < 5× |
| react_big | Maskesini kaldırıp sırıtır, kaldırılmış kolla şapka selamı verir. | `win` ≥ 20× |
| anticipate | İki göz birden yavaşlayan sütuna döner, renk kırmızıya kayar. | `anticipation` |
| smash | Çekiçle cama vurur, sonra elmasları gözleriyle sayar. | `smashStart` … `smashEnd` |
| alarm | Her dolan sütunda irkilip kulak tıkar (eller manşetten). | `smashSpin.level` |
| bonus | Lights Out: ipten iner. Crown Room: zili çeker. Blue Heart: kalbe sarılır. | `fsTrigger` |
| sad | Omuz düşer, renk griye kayar (kısa). | Smash 1 elmasla biterse ya da bonus düşük biterse |

**Kontrol (ORTAK-4aralik §18):** her durumun uç anında tam boy kare alınacak, her eklemde boşluk ya da düz kesik kenar = kırmızı.

## 6. İlk 30 saniye (~10 spin)
- Dil base'de spinlerin %13'ünde çıkar. 10 spinde en az bir kez görülme olasılığı ≈ 1 − 0,87¹⁰ ≈ %75 (tablodan hesap).
- Elmaslar hemen her spinde tahtada görünür (bölme başına %6; 35 bölmede en az biri ≈ %88). Her biri değerini gösterir, 6'ya ulaşınca Smash başlar. Dürüst kural, yapay near-miss yok.
- **Öneri (Aşama B):** karşılama ekranının 3 kartından ilki "dil yalar → WILD" animasyonu olsun. Böylece dil olmayan %25'lik ilk 30 sn'de de oyuncu fikri görmüş olur.
- Maskotun idle göz takibi ve renk dalgası her an hareket verir.

## 7. Ses olayları (Aşama B üretir; ORTAK-4aralik §19: eşzamanlılık sınırı + en kısa aralık)
| Ses | Olay | Not |
|---|---|---|
| spin_start | spin | 3 çekim |
| gem_land ×7 | sütun inişi | sütun başına perde merdiveni, aynı anda en çok 2 |
| anticipation | yavaşlayan sütun | döngü; `tahta.don` sonrası, slam/skip'te `dur('anticipation', 0.08)` |
| siren_land | BONUS siren | 3 çekim, en kısa aralık 120 ms |
| diamond_land | elmas inişi | tek spinde çok düşer: en çok 3 eşzamanlı, 60 ms aralık |
| tongue_out / tongue_lick / tongue_back | dil | lick 3 çekim |
| wild_transform | taş → WILD | parlak, kısa |
| run_win_s / m / l | koşu kazancı | büyüklüğe göre |
| mult_x2 | WILD rozetleri | |
| glass_smash | Smash girişi | |
| alarm_wail | Smash girişi + seviye artışı | seviye başına yükselen perde |
| respin_tick | smashSpin | 3 çekim |
| diamond_lock | yeni elmas | en çok 4 eşzamanlı |
| counter_reset | sayaç 3'e | |
| crown_jewel | 35 bölme | |
| collect_tick | elmas toplama | döngü değil, değişen parçalar |
| bell_ring | zil basamağı | basamağa göre perde |
| lights_out | Lights Out girişi | elektrik kesilme |
| blue_heart_open | Blue Heart | |
| retrigger | +3 | |
| floor_topup | taban | |
| bigwin_* | kabuk | kitten |
| music_base / music_bonus / music_smash | | 3 parça |

`ses-cakisma.js` senaryoları: `taban`, `mystery`, `mystery-slam`, `bonus`, `buyuk`. Smash Round için ek senaryo önerilir: çok elmaslı yeniden dönüş.

## 8. Aşama B'ye yapılacaklar
1. **Sayfalar:**
   - Tahta çerçevesi (7 alarm lambalı pirinç başlık, kadife iç).
   - Sembol kesimi (%86 doluluk, WILD şapkasız).
   - Maskot parçaları (gövde başlık arkasında; kol kostüm altından; dil kodla).
   - Arka plan (leylak butik + lazer katmanı ayrı, hareketli).
   - Smash camı (kırılma kareleri) ve zil.
   - Kalan bütçe 1,64 $.
2. **Sahne:**
   - Olay oynatıcı (`math/OLAYLAR.md`).
   - Koşu vurgusu: satır ve sütun çizgisi, kesişen hücre çift parlar.
   - Smash Round ayrı tahta değil: aynı 35 bölme.
3. **Maskot:** §5 durumları, §18 uç-poz denetimi.
4. **Kit 0.4.x karşılama:** 3 kart (dil, Smash Round, Blue Heart) oyunun sanatıyla. Alım ekranı kartlarında hareketli bonus görselleri (One Smash, Lights Out, Crown Room, Mystery).
5. **Ses** §7 (≤ 4.000 kredi), `ses-cakisma.js` ihlalsiz.
6. **Testler:**
   - `math/verify.js` "All checks passed." (Aşama A geçti).
   - Replay kartı 6 satır.
   - Menüler 320–390 px ve popout boyutlarında.
   - Büyük tutar (XGC).
7. **Kapak:** `art/k2/kapak-taslak.png` taslaktır. Son kapak `kapak-tiklanma.md` ve ızgara kıyasından sonra yapılır.
