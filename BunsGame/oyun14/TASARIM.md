# Peacock Limelight (BunsGame oyun 14, BG43) — tasarım

Aşama A bu dosyayı 4 Aralık 2026'da yazdı. Aşama B buradan devam eder. Kararların gerekçeleri `SEF-NOTLARI.md`'de, olay alanları
`math/OLAYLAR.md`'de, kuralların tek kaynağı `engine.js`.

## 1. Tek cümlelik fikir
1920'ler kabaresinin sahne ağzı tahtadır (6 sütun × 5 satır). Pullu korseli, krem eldivenli tavus kuşu şov kızı çerçevenin sağ üst
köşesine asılı altın hilal salıncakta sallanır. Kuyruğu tahtanın **arkasında** iki yana yelpaze açar. Arada bir kuyruğunu silkip
tüylerini tahtaya atar (**Fan Spread**): saplandığı her hücre çarpanlı WILD tüy olur.

## 2. Tahta ve semboller
- 6×5, 25 sabit hat, soldan sağa 3–6 aynı sembol öder. Hatların listesi `engine.js` `LINES`.
- WILD her sembolün yerine geçer, her WILD'ın kendi çarpanı vardır (×1, ×2, altın tüy ×5/×10/×25). Hat kazancı = ödeme × hattaki
  WILD çarpanlarının **çarpımı** (× Limelight, bonuslarda). Yalnız WILD'lardan 3+ hat Mikrofon gibi öder.
- Kendiliğinden düşen WILD yalnız 2–6. sütunlarda ve ×1'dir. 1. sütuna WILD yalnız tüy ile gelir.
- BONUS altın takip spotu: sütun başına en çok 1, hatta yer almaz.
- Semboller (`art/k2/semboller.png`):

  | Kod | Sembol | Renk | Ödeme 3 / 4 / 5 / 6 (× bahis) |
  |---|---|---|---|
  | T | 10 (ampullü sahne harfi) | mavi #2F6BFF | 0,35 / 0,85 / 2,05 / 4,95 |
  | J | J | limon yeşili #5BD12E | 0,35 / 0,85 / 2,05 / 4,95 |
  | Q | Q | mor #A35CFF | 0,40 / 0,95 / 2,45 / 6,10 |
  | K | K | mandalina #FF8A1E | 0,40 / 1,10 / 2,80 / 6,95 |
  | A | A | sarı #FFD21F | 0,50 / 1,25 / 3,05 / 7,75 |
  | C | pembe şampanya kadehi | #FF6FAE | 0,85 / 2,05 / 4,95 / 12,35 |
  | G | kırmızı opera eldiveni | #E0193A | 1,10 / 2,80 / 6,95 / 16,50 |
  | N | buz mavisi taşlı gerdanlık | #7FF2FF | 1,40 / 3,45 / 8,25 / 22,10 |
  | M | altın kurdeleli mikrofon | #F2B926 | 1,65 / 4,10 / 11,10 / 27,60 |
  | W | WILD: tavus tüyü gözü (+ çarpan etiketi) | mavi-yeşil | — |
  | S | BONUS: altın takip spotu | altın | sütun başına 1 |

- Oyun düzeni (1280×720, kodla): hücre 100 px, iç alan 600×500, çerçeve ≈ 660×580 (y 10 → 590 = %82 Y), bar bölgesi 600–720.
  Maskot salıncağı çerçevenin sağ üstüne bağlı (x ≈ 960–1180), kuyruk tahtanın arkasında 1280 genişliğe yayılır. Logo sol üstte
  kuyruğun dışında. Sembol hücrenin %84–88'i. Portre düzeni aynı oranlarla (salıncak tahtanın üstüne, kuyruk iki yana).

## 3. Modlar ve matematik
Sayılar tam derlemeden alındı (4 Aralık 2026): `math/report.json`, `math/oynaklik.json`, `math/mystery-taban.txt`, doğrulama
`math/verify.log`. Revue ve Mystery fiyatları sonra 121/116'ya çekildi, bu iki mod `--merge` ile yeniden derlendi (`math/build-merge.log`).
- Her modda RTP %96,69, maks. kazanç 5.000× ve hepsi doğal turdur. Eğme |λ| ≤ 0,0265 (tasarım hedefi 0,03).

| Mod | Fiyat | RTP | Std (bahis) | İsabet | 5.000× sıklığı (doğal tur) | Doğal RTP | Eğme |
|---|---|---|---|---|---|---|---|
| base | 1× | %96,69 | 6,81 | %43,2 (1/2,31) | 1/6.698.380 (3.345) | %97,54 | −0,0062 |
| ante · Front Row | 2× | %96,69 | 17,96 (fiyata göre 8,98) | %44,1 | 1/600.754 (3.324) | %99,09 | −0,0250 |
| bow · Final Bow | 66× | %96,69 | 55,7 | %100 (en az 17,5×) | 1/363.893 (22) | %96,69 | −0,0002 |
| dance · Fan Dance | 28× | %96,69 | 49,2 | %99,87 | 1/215.425 (21) | %98,32 | −0,0265 |
| revue · Grand Revue | 121× | %96,69 | 89,1 | %100 | 1/595.131 (5) | %96,64 | +0,0026 |
| mystery · Mystery Curtain | 116× | %96,69 | 295,9 | %99,95 | 1/1.168 (3.167) | %96,43 | +0,0062 |

- **Fan Spread (imza olay, ek bonus):** bonussuz base spinlerinin %9,50'si (1/10,5); bunların %18,5'i hiçbir şey ödemez (≤ %30).
  Front Row'da %9,29. Doğrulama oranı, tüy sayısını ve sütun dağılımını tabloya karşı ölçer.
- **Bonuslar (base):** Fan Dance 1/232, ortalama 26,7×, medyan 14,2× · Grand Revue 1/1.994, ortalama 116,6×; Limelight sonu medyan
  ×21, p90 ×27 · Full Plumage 1/95.847, ortalama 722×, en küçük 156,7×, p10 225,6×. Front Row'da bonus ~6,1 kat sık (Fan Dance 1/38).
- **Final Bow:** en küçük 17,5× (fiyatın %20'si 13,2×), p10 31×, medyan 52,4×, fiyat altı %69. Fiyatın %20'sinin altında alım yok.
- **Mystery sonuçları (116×):** Fan Dance %60, ortalama 27,6× · Grand Revue %32, ortalama 118,2× · Full Plumage %8, ortalama 722,5×,
  en küçük 157,3×, p10 225,4× (≥ 1,5 × 116 = 174), fiyat altı %0 (`math/mystery-taban.txt`).
- **P(≥ 5.000×):** en çok mystery'de %0,086; sıkı sınır %1'in içinde. publish/ 212 MB.

## 4. Bonuslar ve ek bonus: ekranda saniye saniye
Süreler normal hız içindir; turbo ~0,5×, slam ~0,2×. "Geç" bonusu oynatmadan toplam ekranına götürür. t = 0 makaraların durduğu an.

### 4.1 Fan Spread (ek bonus, tür 6 "maskot müdahalesi"; base ve Front Row)
Base'de bonussuz spinlerin %9,5'inde, 3–8 tüy, her biri ×1 (%72) ya da ×2 (%28). Tüy sayısı ve yeri kendi tablosundan; semboller bakılmaz.
- t 0,00: `reveal`. Şov kızı salıncağın ucunda durur, başını tahtaya çevirir.
- t 0,05–0,40: kuyruk tahtanın arkasında **açılır** (yelpaze 0 → 100 %, ayrı katman), tüy gözleri parlar, `fan_open`.
- t 0,40 → 0,40 + 0,09×k: tüyler kuyruktan tek tek kopar, yay çizerek hedef hücreye uçar (0,35 sn uçuş, 90 ms arayla), saplanır
  (`feather_stick`, küçük toz/ışık), hücredeki sembol söner, WILD tüy olur; ×2 tüy altın parıltılı, etiketi ayrı vuruşla belirir.
- Son tüyden +0,25 sn: kuyruk yarıya kapanır, şov kızı göz kırpar (`react_small`) ya da kazanç büyükse alkış.
- Ardından `win`: hatlar tek tek; WILD çarpanı olan hatta çarpan etiketleri hattın üstünde birleşir ("×2 × ×2 = ×4").
- Tüysüz spinlerde kuyruk yalnız nefes alır (idle); sahte "atacakmış gibi" animasyon yapma (yapay near-miss yok).

### 4.2 Fan Dance (3 spot, 10 spin; alımı 28×)
Bütün WILD'lar (düşen ya da tüy) bonus boyunca yerinde kalır. Tüy spinlerin ~%30'unda gelir (1–3), nadiren altın ×5/×10/×25.
- Giriş (2,5 sn): perde kapanır, spot ışığı ortada, şov kızı salıncaktan sahneye iner, "FAN DANCE" yazısı (taslak `bonus-giris-taslak.png`,
  kompozisyon örneği; maskot v2 tasarımıyla yeniden çizilecek), perde açılır.
- Her spin: kalan WILD'lar dönmez, hafif nefes alır; yeni WILD saplanınca kalıcı tüy halkası. 2+ spot = +3 spin (30 sınırı),
  `retrigger` kartı 1 sn.
- Çıkış: toplam kartı; şov kızı reverans.

### 4.3 Grand Revue (4 spot, 10 spin; alımı 121×)
Her spinde Fan Spread (1–3 tüy). **Limelight** çarpanı ×1'den başlar, her tüyün çarpanı kadar artar (×1 tüy +1, altın ×5 +5),
bütün kazançları çarpar ve hiç düşmez.
- Limelight sayacı tahtanın üstünde, çerçeve başlığında asılı bir spot lambası: her tüy uçarken lambaya bir ışık çizgisi gider,
  sayaç `from` → `to` sayar (0,15 sn/adım), lamba bir kademe parlar.
- `win`: hat kazancı önce çarpansız yazılır, sonra Limelight ile çarpılıp büyür (0,4 sn).

### 4.4 Full Plumage (5+ spot; gizli, satılmaz; Mystery'nin en üst sonucu)
Kuyruk tam açılır: 150× perde ödülü hemen yazılır, her sütuna bir kalıcı ×1 tüy saplanır, Limelight ×1'den başlar. Her yeni tüy hem
kalır hem Limelight'ı çarpanı kadar artırır. Mystery fiyatının (116×) altında biterse fark `floor` olayıyla açıkça eklenir.
- Giriş (3,5 sn): ışıklar söner, tek spot, kuyruk ekranın tamamına açılır, 6 tüy sırayla sütunlara saplanır, "FULL PLUMAGE".

### 4.5 Final Bow (tek spinlik alım, 66×)
- t 0,00: `reveal` (spot yok). t 0,1–0,7: şov kızı salıncaktan eğilip reverans yapar. t 0,7–1,2: kuyruğu 2. ve 3. sütunu soldan sağa
  süpürür, iki sütun tüy WILD sütunu olur; sütun başına çarpan etiketi (2. sütun ×2–×10, 3. sütun ×1–×25). t 1,2–1,6: iki tüy 4–6.
  sütunlara uçar. Sonra `win`. Her hat en az 3'lü öder: alım fiyatın %20'sinin altında ödemez.

### 4.6 Mystery Curtain (116×)
Kapalı kadife perde tahtanın önünde. Perdenin arkasından 1. ve 2. sütunda iki spot ışığı **hemen** görünür (oyuncu en az bonusun
geleceğini anında bilir). Perde kalkar, 3–6. sütunlarda kalan spotlar tek tek yanar (0, 1 ya da 2 tane, her biri 0,5 sn,
anticipation). Sayı bonusu belirler: 3 = Fan Dance (%60), 4 = Grand Revue (%32), 5 = Full Plumage (%8). Kart, rulet yok.

### 4.7 Front Row (ante, 2×)
Bonus ~6 kat sık (Fan Dance 1/38). Görsel fark: tahtanın altında ön sıra masalarının mum ışıkları yanar.

## 5. Maskot (tavus kuşu şov kızı) durumları ve olaylar
**Tasarım v2 (`art/k2/k2-kare.png`):** kuş gövdesi ve başı, boğazlı pullu mavi-yeşil korse, mor tüy boa, krem dirsek eldiveni, altın
kuş bacakları, mavi-yeşil jartiyer, başında tüy taç. v1 (çıplak insan bacağı, dekolte) kullanılmaz.
Tek beden, kesme kukla. Eklemler kostümün **altında:** omuz boanın altında, dirsek eldiven içinde, bilek eldiven manşetinde, kalça
korse eteğinin altında, diz jartiyerin altında. **Kuyruk ayrı katman** (tahtanın arkasında), gövdeye korsenin arkasından bağlanır;
açılıp kapanma tüy tüy döndürme ile (mesh bükme yok).

| Durum | Ne yapar | Hangi olayla |
|---|---|---|
| idle | Salıncak yavaş sallanır (4 sn periyot), baş hafif döner, göz kırpar, kuyruk nefes alır. 6–9 sn'de bir aynada makyaj bakar gibi tüy taç düzeltir. | sürekli |
| spin | Salıncağı ileri iter, eliyle tahtaya "hadi" işareti. | spin başı |
| fan | Kuyruğu açar, tüy fırlatır (§4.1). | `fan` |
| anticipate | Salıncak durur, iki eli dizinde öne eğilir, yavaşlayan sütuna bakar. | `anticipation` |
| react_small | Göz kırpar, eldiveniyle öpücük. | `win` < 5× |
| react_big | Salıncaktan kalkıp kuyruğunu tam açar, alkış. | `win` ≥ 20× |
| bow | Reverans + kuyruk süpürme (§4.5). | `bow` |
| bonus | Fan Dance: sahneye iner dans eder. Grand Revue: spot lambasını gösterir. Full Plumage: kuyruk tam açılır. | `fsTrigger` |
| sad | Kısa omuz düşüşü, boa sarkar. | bonus düşük biterse |

**Kontrol (ORTAK-4aralik §18):** her durumun uç anında tam boy kare; eklemde boşluk ya da düz kesik kenar = kırmızı. Kuyruğun
gövdeye bağlandığı yer korsenin arkasında kalmalı.

## 6. İlk 30 saniye (~10 spin)
- Fan Spread base spinlerinin ~%9,5'inde: 10 spinde en az bir kez ≈ 1 − 0,905¹⁰ ≈ %63 (tablodan hesap).
- Kazançlı spin %43,2; hat çizgileri ve harf ampullerinin yanıp sönmesi sık hareket verir.
- **Öneri (Aşama B):** karşılama ekranının 3 kartından ilki "kuyruk açılır → tüy WILD olur" animasyonu (Fan Spread), ikincisi Grand
  Revue Limelight sayacı, üçüncüsü Final Bow reveransı. İlk 30 sn'de Fan Spread görmeyen %37 de fikri görmüş olur.
- Maskotun salıncak idle'ı her an hareket verir; kuyruk sahte tüy atmaz.

## 7. Ses olayları (Aşama B üretir; ORTAK-4aralik §19: eşzamanlılık sınırı + en kısa aralık)
| Ses | Olay | Not |
|---|---|---|
| spin_start | spin | 3 çekim |
| reel_stop ×6 | sütun inişi | sütun başına perde merdiveni, aynı anda en çok 2 |
| anticipation | yavaşlayan sütun | döngü; slam/skip'te kısa sönüm |
| spot_land | BONUS spotu | 3 çekim, en kısa aralık 120 ms |
| fan_open | kuyruk açılır | yelpaze hışırtısı |
| feather_throw / feather_stick | tüy uçuşu / saplanma | stick 4 çekim, en çok 3 eşzamanlı, 60 ms aralık |
| wild_mult_x2 / gold_feather | çarpanlı tüy | altın tüy ayrı, parlak |
| line_win_s / m / l | hat kazancı | büyüklüğe göre |
| limelight_up | Limelight adımı | basamağa göre yükselen perde |
| bow_sweep | Final Bow süpürmesi | |
| curtain_open / curtain_close | Mystery, bonus girişi | |
| bonus_intro_dance / revue / plume | `fsTrigger` | 3 ayrı |
| retrigger | +3 | |
| floor_topup | taban | |
| bigwin_* | kabuk | kitten |
| music_base / music_bonus / music_plume | | 1920'ler caz kabare: base swing, bonus charleston, plume büyük orkestra |

`ses-cakisma.js` senaryoları: `taban`, `mystery`, `mystery-slam`, `bonus`, `buyuk`; ek: 8 tüylü Fan Spread (en sık eşzamanlı patlama).

## 8. Aşama B'ye yapılacaklar
1. **Sayfalar:**
   - Tahta çerçevesi (altın art deco sahne ağzı, üstte 6 tüy gözü lambası; Grand Revue'de Limelight lambası).
   - Sembol kesimi (%86 doluluk; WILD tüy + ayrı çarpan etiketleri ×2/×5/×10/×25).
   - Maskot parçaları **v2 tasarımıyla** (§5); salıncak ayrı parça; kuyruk ayrı katman, tüy tüy.
   - Arka plan: krem/spot ışığı daha sade (güneş ışınları yok), mor perdeler ayrı katman; K2 madde 4–5 (ton %43, ayrıntı 1,04) burada
     düzelir, oyunda yeniden ölç.
   - Bonus giriş sahneleri (Fan Dance, Grand Revue, Full Plumage) ve Mystery perdesi.
   - Kalan görsel bütçe 1,545 $.
2. **Sahne:** olay oynatıcı (`math/OLAYLAR.md`); tüy uçuşu (§4.1); Limelight sayacı; WILD çarpan çarpımının hat üstünde gösterimi.
3. **Maskot:** §5 durumları, §18 uç-poz denetimi.
4. **Kit karşılama:** 3 kart (Fan Spread, Grand Revue, Final Bow). Alım ekranı: Final Bow, Fan Dance, Grand Revue, Mystery Curtain
   kartlarında hareketli görsel. Full Plumage satılmaz, kartı yok.
5. **Ses** §7, `ses-cakisma.js` ihlalsiz.
6. **Testler:** `math/verify.js` "All checks passed." (Aşama A); replay kartı; menüler 320–390 px ve popout; büyük tutar.
7. **Kapak:** `art/k2/kapak-taslak.png` taslaktır; son kapak `kapak-tiklanma.md` ve ızgara kıyasından sonra.

## 9. Aşama B'de değişenler (4 Aralık 2026)
- **Tahta zemini** mor yerine koyu tavus mavisi-yeşili (`0x0d2632`); oda mor kalır (tek ton payı < %40, şef notu 2).
- **Arka plan hareketi:** plaka nefesi, 7 soluk tüy, 3 spot ışını, yükselen pul parıltıları, perde salınımı + perde ışık havuzları,
  zeminde iki takip spotu, çerçeve sütunlarında tırmanan parıltılar (`sahne-oyun.js` `arkaKur` / `yasamKur`).
- **Boşta kuyruk gösterisi** (6 sn, sonra 12 sn'de bir gösteri ↔ preen): Fan Spread fikri ilk 30 sn'de spin olmadan da görünür.
- **Ses (§7'den farklar):** ortam sesi yok (iki kez "faint" ret); makara/iniş/sayım/gerilim ve eldiven, kolye, mikrofon sembolleri kodla
  sentez; gerilim döngüsü makaradan makaraya sürer, zil yalnız son yavaş makarada; saplanma sesi en çok 140 ms'de bir.
  Müzik iki parça: `music_base` (112 BPM swing) ve `music_bonus` (~147 BPM big band); Full Plumage bonus müziğini kullanır.
- Kararların gerekçeleri `SEF-NOTLARI.md` "Aşama B".
