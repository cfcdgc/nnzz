# AW18 — BONELEGS — tasarım (K1/K2 taslağı, 25 Kasım 2026)

Marka: AsteraWorks. Klasör: `asteraworks/YagaHut`. Port aralığı 8620–8629. **§5 (kurallar, modlar, sıklıklar) ölçülmüştür**
(matematik ajanı, 26 Kasım 2026; kaynak `engine.js` + `math/report.json`, `math/verify.js` "All checks passed."). Diğer bölümlerdeki
sayılar (yerleşim, süreler, bütçe) hâlâ taslaktır. "karar: matematik ajanı (ölçüm: …)" = motorla ölçülüp verilen karar.
"karar: ajan" = oyun yönetmeninin (bu ajanın) sahibe sormadan verdiği karar; gerekçesi yanında.

## 1. Kararlar tablosu

| Karar | Değer | Kim |
|---|---|---|
| Tek fikir | Tahta, tavuk bacakları üstünde duran Baba Yaga kulübesinin kendisi; kulübe tepinir, bonusta 180° döner | şef |
| Maskot | Kulübe (ayrı karakter yok). Baba Yaga yalnızca çatı penceresinde bir çift göz ve bonus/Mystery kartında | şef |
| Çarpan sayacı | Çitteki kurukafa fenerler | şef |
| WILD | Uçan havan; uçtuğu hat boyunca iz bırakır | şef |
| Ödeme ailesi | Özel: 5×5 "bulmaca ödemesi" (satır ya da sütunda yan yana 3+ aynı sembol); tumble yok | şef |
| Stil | AW dolgun hacimli stilize boyama; ay ışıklı orman; ateş turuncusu fener gözleri | şef |
| Ad | **BONELEGS** (Baba Yaga'nın masallardaki lakabı "Kemik Bacak") | yönetmen (şef "ad bul" dedi) |
| Fener sayısı ve yeri | 6 fener: solda 3, sağda 3; her biri ayrı kazıkta | yönetmen (10 fener yan boşluğa sığmıyor, 6 fenerde kafa ~%7–8 genişlik ve üstündeki çarpan okunur) |
| Fener sayısı (kapandı) | **6** (3 + 3); K2 karesindeki 4 fener sorusu şef notuyla kapandı (`SEF-NOTLARI.md` §2). Toplam en çok 6 × 500 = ×3000 | şef |
| Havanın uçuşu | Yalnızca **yatay** (satır boyunca, sola ya da sağa); çıktığı yandaki çite çarpıp bir feneri yakar | yönetmen (fenerler iki yanda; "sola uçan sol çiti yakar" tek bakışta anlaşılır) |
| Fener değerleri | 9 basamaklı merdiven: ×2 ×3 ×5 ×10 ×25 ×50 ×100 ×250 ×500; yanan fenerlerin **toplamı** spinin bütün kazancını çarpar | yönetmen (sahibin "az ama dev çarpan, toplanır, tek başına görünür" tercihi; 9 basamak = 9 alev boyu) |
| Özel sembol | STOMP (kızgın pençe damgası): kulübe tepinir, yanan her fener bir basamak çıkar | yönetmen (maskot mekaniğin parçası olsun; kulübenin tepinmesi kurala bağlansın) |
| Scatter | Kemik çerçeveli yuvarlak pencere, içinde iki asit yeşili göz, BONUS kurdelesi | yönetmen (Baba Yaga'yı tam göstermeden "seni izliyor" motifi; çatı penceresiyle aynı dil) |
| Düşük semboller | 10 J Q K A; lake boyalı kalın ahşap harf, kemik pahlı kenar | yönetmen (iki referans da harf kullanıyor; 60 px'te en hızlı okunan çözüm) |
| Yüksek semboller | Kedi, matruşka bebek, altın yumurta, kazan, kuğu-kaz | yönetmen (hepsi Baba Yaga masallarından: kedi, Vasilisa'nın bebeği, Koşçey'in yumurtası, kazan, Gusi-Lebedi) |
| Izgara üretimi | Her hücre aynı ağırlık tablosundan **bağımsız** çekilir (şerit yok); BONUS, havan ve STOMP ayrı çekilip üstüne konur | karar: matematik ajanı (gerekçe: kimlik katmanlarında BONUS sayısının kesin doğal olasılığı gerekir; ölçüm: isabet %38,6. Şeritli üretim ölçülmedi) |
| Modlar ve fiyatlar | AW bonus düzeni birebir: Ante 3× · tek spin 100× · normal 100× · süper 300× · Mystery 300× · gizli satılmaz | şef / ürün kuralı |
| RTP · maks. kazanç | Her modda %96,15–96,30 · 10.000× | ürün kuralı (ölçüm: altı modun hepsi %96,22; 10.000× her modda doğal turla) |
| Toplam mı çarpım mı | Fenerler **toplanır** | karar: matematik ajanı (ölçüm: aynı Turn, Hut, Turn kurallarında çarpımla ortalama 2.031× ve turların %13,3'ü 10.000×; toplamla ortalama 96×) |
| Hat sayısı | **10** (5 satır + 5 sütun), hat başına tek dizi | karar: matematik ajanı (ölçüm: isabet %38,4; yalnız satırlarla %24,7. Çarpansız ödemenin %77'si satırlardan, %23'ü sütunlardan) |
| Ödeme tablosu | Taslaktan **daha düşük ve düz**: 3'lü 0,05–0,20 · 4'lü 0,10–0,50 · 5'li 0,25–1,50, yalnız kedi/WILD 5'lisi 5,00 (§5.1) | karar: matematik ajanı (ölçüm: taslak tabloyla havanlı spinin ortalaması 27,8× çıktı, havan ~50 spinde bir olmak zorundaydı; yeni tabloyla ortalama 7,5× ve havan 12 spinde bir) |
| Havanın indiği sütun | Ortaya ağırlıklı: %5 / %20 / %50 / %20 / %5 | karar: matematik ajanı (ölçüm: iz uzunluğu 1–5 hücre: %5,6 / 21,2 / 49,2 / 19,4 / 4,7; havanlı spinlerin %96'sı öder. Eşit dağılımda tam satır %20 olur, ödeme tablosunu ezer) |
| Yanmayan semboller | BONUS ve STOMP yanmaz; havan üstlerinden geçer | karar: matematik ajanı (gerekçe: iz BONUS'u yaksaydı ekranda görünmeyen bir "az kaldı" doğardı; BONUS sayısı uçuştan bağımsız kalır) |
| Fener değer olasılıkları | Taslak ağırlıklar aynen (×2 %40 … ×500 %0,3), **her durumda tek tablo** | karar: matematik ajanı (ölçüm: ayrı "büyük tablo"ya gerek kalmadı; bu tabloyla en kalın kuyruk Scorched Trail'de P(≥ 5.000×) %0,53, P(10.000×) %0,185) |
| STOMP | Spin başına en çok bir; ana oyun ve bonuslarda %2,5, Black Rider's Hour'da %1 | karar: matematik ajanı (ölçüm: ana oyunda 40 spinde bir. Taslaktaki "gizli bonusta sık STOMP" bırakıldı: her dönüşte kesin havan varken %5 STOMP ortalamayı 2.752×'e, 10.000× payını %1,66'ya çıkarıyor) |
| BONUS sıklığı | Sütun başına %7 (Ante %13,44) | karar: matematik ajanı (ölçüm: bonus 325 spinde bir; Ante'de 51 spinde bir = 6,4 kat) |
| Wild Ride | Tek spin, **3–5 havan** (%86,5 / %11,5 / %2), iz 3 / 4 / 5 hücre (%80 / %15 / %5), BONUS yok | karar: matematik ajanı (ölçüm: yalnız 3 havanla ortalama 75× ve 10.000× 3.000.000 turda 3 kez; 4 havan 160×, 5 havan 509×. Karışımla %96,22, ödemeyen alım %0, 10.000× 67.929'da bir) |
| Turn, Hut, Turn | 8 dönüş; satır başına havan %10,41 | karar: matematik ajanı (ölçüm: ortalama 96,2×, bitişte ortalama fener toplamı ×48) |
| Scorched Trail | 8 dönüş; iki fener **×5**'te başlar; izler **bonus boyunca** kalır; **ilk dönüşte bir havan kesin**; satır başına havan %2,07 | karar: matematik ajanı (ölçüm: ilk havan kesin değilken alımların %20'si havansız geçiyor, en düşük %10'u ≤ 4× ödüyordu; kesinken en düşük %10 ≈ 20×. "İz yalnızca 3 dönüş yanar" sınırına gerek kalmadı: P(≥ 5.000×) %0,53) |
| Black Rider's Hour | 10 dönüş; altı fener ×2; **her dönüşte en az bir havan**, çift yönlü | karar: matematik ajanı (ölçüm: taslaktaki rastgele havan + sık STOMP'ta ortalama 1.464× iken turların %5,5'i ≥ 5.000×, %1,5'i 10.000×; kesin havanla ortalama 2.018×, en düşük %10'u bile ≈ 1.500×, ≥ 5.000× %2,5, 10.000× %0,27) |
| Mystery payları | **%25 boş / %34 Turn, Hut, Turn / %33 Scorched Trail / %8 Black Rider's Hour** | karar: matematik ajanı (ölçüm: bu paylarla doğal RTP %96,79, eğme λ = −0,011; yayın ağırlıklarında birebir) |
| Bonus içi yeniden tetikleme | 3+ BONUS: +4 dönüş, bonus başına en çok 24 | karar: matematik ajanı (ölçüm: bonusların %2,4–3,1'inde) |
| Büyük kazanç eşikleri | BIG ≥ 20× · MEGA ≥ 50× · EPIC ≥ 200× (taslak eşikler korundu) | karar: matematik ajanı (ölçüm: ana oyunda 147 / 303 / 1.303 spinde bir) |
| Bonus adları | Wild Ride (tek spin) · Turn, Hut, Turn (normal) · Scorched Trail (süper) · Black Rider's Hour (gizli) | yönetmen |
| Bonus ışıkları | Kor kırmızısı / lav turuncusu + kan kırmızısı gök / siyah gök + hayalet yeşili ateş | yönetmen |
| Toplam ekranı şakası | Kulübe çömelir ve altın yumurta yumurtlar; yumurta çatlar, toplam kazanç içinden çıkar | yönetmen (akılda kalan tek an; kulübe = tavuk) |
| Animasyon tekniği | PixiJS, kesme parça + anahtar kareli kod (ağ bükme yok) | şef / studio kuralı |

## 2. Ad ve tek cümlelik fikir

**BONELEGS.** Baba Yaga'nın Slav masallarındaki sabit lakabı "Костяная нога" = "Kemik Bacak". Tek sözcük, 8 harf,
boyanmış logoda kolay yazılır; hem cadıyı hem kulübenin bacaklarını söyler. Yasak kalıp yok ("Gates of", "Bonanza",
"Megaways", "Xways", "&" yok).

Dizin kontrolü (`orkestra/stake-adlar.txt`, 9.173 canlı oyun; 25 Kasım 2026):

```
$ grep -i -c -E "bone ?-?legs?" stake-adlar.txt
0
$ grep -i -E "legs|leg \||bony|yaga" stake-adlar.txt
Baba Yaga: Night Flight | baba-yaga | DropX
Armor and a leg | armorand-a-leg | Kanji Studios
Yaga Hut | yaga-hut | Paz Gaming
$ grep -i -E "^ ?bone[a-z]+ \|" stake-adlar.txt
Bonez | bonez | Alpha Male Gaming
BONEPOT | bonepot | POPCORN GAMES
$ grep -i -c "bone" stake-adlar.txt
37
```

Sonuç: "Bonelegs" ya da "Bone Legs" yok; "legs" geçen ad yok. En yakınlar **Bonez**, **BONEPOT**, **Rattlebones**
(farklı sözcükler). Dürüst not: "Bone …" ile başlayan 37 ad var (Bone Pit, Bone Lich, Bone Riot…), yani aile kalabalık;
ad benzersiz ama "bone" sözcüğü tek başına ayırt edici değil. Temadaki oyunlar: "Yaga Hut" (Paz Gaming) ve
"Baba Yaga: Night Flight" (DropX); adımızda "Yaga", "Hut", "Night Flight" yok. Canlı Insights dizinine ağdan bakılmadı
(yalnızca yerel liste).
Yedek adlar (hepsi listede 0 eşleşme): **Henbane** (cadı otu + "hen"), **Turnabout Izba**, **Clawfoot Cottage**
("CANDY COTTAGE" ile bir sözcük ortak olduğu için ikinci sırada).

**Tek cümle:** Tahta, tavuk bacakları üstünde çömelmiş Baba Yaga kulübesinin ön duvarıdır; havan tahtanın içinden uçup
çitteki kurukafa fenerleri yakar, kulübe tepinip ateşi harlar, bonusta ayağa kalkıp sırtını döner.

OYUNLAR.md tekrar denetimi: tema ailesi "Slav halk korkusu / cadı kulübesi" kullanılmadı (en yakın: Undertaker's Toll,
Viktorya cenaze evi; farklı ortam, farklı maskot). Maskot türü + ortam "kulübe + huş ormanı" yeni. Mekanik ailesi "Özel"
(AW'nin son 3 oyunu: HYÖ-T, Hat, Yol). En yakın mekanik akraba Undertaker's Toll'un "kapak çarpanları Çan'a eklenir"i:
bizde çarpan sembolle düşmez, WILD'ın **uçuşunun sonucu** olarak çitte yanar; ödeme ailesi de farklı.

## 3. Ekran kompozisyonu

Ölçüler ekranın yüzdesi (x soldan, y üstten). GORSEL-KURALLAR v0 hedefleri: tahta genişliğin %43–48'i, yüksekliğin
%72–80'i, alt kenar ~%84, bar alt %13.

### 16:9 (1280×720)
| Öğe | x | y | Not |
|---|---|---|---|
| Kulübe ön duvarı = tahta + çerçeve | %27 – %73 (**%46**) | %6 – %84 (**%78**) | ortalı (merkez %50) |
| İç ızgara 5×5 | %29,9 – %70,1 | %9,5 – %81 | hücre 103×103 px; zemin düz is-moru `#15101a`, 4 ince tahta derzi |
| Çerçeve | yanlarda %2,9 (kütük başları) | üstte saçak bandı %3,5, altta eşik %3 | kalınlık ≤ %4 genişlik |
| Saçak (çatı) | %24 – %76 | %0 – %9,5 | tepesi ekran dışına taşar; yosunlu padavra + saman |
| Çatı penceresi (tek göz) | merkez %50, çap ~%4,5 genişlik | %0,5 – %8,5 | **toplam çarpan burada**: çarpan yokken iki göz, varken yanan "×N" |
| Baca | %66 – %72 | %0 – %6 | saçağın arkasından çıkar, duman |
| Dizler | %21 – %27 ve %73 – %79 | %72 – %84 | çerçevenin alt köşelerinin yanında, dışa açık |
| Ayaklar | %9 – %24 ve %76 – %91 | %86 – %99 | barın (x %19–%81) **dışında** kalır; bar ayakların iç parmağına hafifçe biner |
| Sol çit, 3 fener | kafa merkezleri (%13, %30) · (%8, %48) · (%14, %66) | | kafa ~%7–8 genişlik; her kafanın alnında boyanmış çarpan |
| Sağ çit, 3 fener | (%87, %20) · (%92, %40) · (%86, %60) | | |
| Logo | %2 – %19 (**%17**) | %3 – %18 | saçağın sol köşesine biner |
| Kazanç yazısı | %38 – %62 | %80 – %86 | eşiğin üstünde, boyanmış rakam |
| Bahis barı (kit) | %19 – %81 | %87 – %98 | **alt %13 kite ayrılır**; arkasında yosunlu zemin, kökler, mantarlar, sis devam eder |

Maskot bütünleşikliği: maskot çerçevenin kendisidir. Bacaklar çerçevenin altından ve yanından çıkar, saçak üst kenardır,
çatı penceresi mekanik göstergesidir. Ekrana bakan tek cümleyle söyler: "tavuk bacaklı kulübe = tahta".

### Dikey 9:16 (720×1280)
| Öğe | x | y | Not |
|---|---|---|---|
| Logo | %27 – %73 | %1,5 – %8 | üstte ortada |
| Fenerler | sol üç %3 – %33, sağ üç %67 – %97 | %8,5 – %16,5 | saçağın iki yanında yatay sıra; kafa ~%10 genişlik |
| Çatı penceresi | %44,5 – %55,5 | %9 – %15 | toplam çarpan |
| Saçak | %1 – %99 | %14 – %19,5 | |
| Tahta + çerçeve | %3 – %97 (**%94**) | %17 – %71,5 | |
| İç ızgara | %6 – %94 | %19,5 – %69 | hücre 127 px (360 px telefonda 63 px) |
| Dizler | %2 – %16 ve %84 – %98 | %69 – %76 | |
| Ayaklar | %4 – %30 ve %70 – %96 | %77 – %86,5 | |
| Kazanç yazısı | %30 – %70 | %71,5 – %77 | iki ayak arasında |
| Bahis barı (kit) | kit düzeni | %87 – %100 | |

## 4. Semboller

Hepsi tek nesne, hücrenin ~%90'ı, doğrudan koyu zeminde (altında karo yok), 60 px'te okunur. Kademe sırası düşükten yükseğe.

| id | Nesne | Ana renk | Siluet | Kademe |
|---|---|---|---|---|
| `L1` | "10": lake boyalı kalın ahşap rakam, kemik pah | turkuaz `#1fb5a8` | iki parça: çubuk + halka | düşük |
| `L2` | "J" | gök mavisi `#3b82e6` | kanca | düşük |
| `L3` | "Q" | macenta `#d64aa0` | halka + kuyruk | düşük |
| `L4` | "K" | limon yeşili `#8fc43a` | dik gövde + iki kol | düşük |
| `L5` | "A" | kehribar turuncu `#ee7d1a` | üçgen | düşük |
| `H5` | Kuğu-kaz başı (Gusi-Lebedi): beyaz baş + kıvrık boyun, turuncu gaga, kızgın göz | kemik beyazı `#f1ead8` | S kıvrımlı boyun, sivri gaga | yüksek |
| `H4` | Kazan: bodur dökme demir, taşan zehir yeşili iksir | zümrüt `#2fd36b` (siyah demir üstünde) | geniş, basık, iki kulplu | yüksek |
| `H3` | Altın yumurta (Koşçey'in yumurtası), tek parlayan çatlak | altın `#f6c431` | dik oval | yüksek |
| `H2` | Matruşka bebek (Vasilisa'nın bebeği), altın yazmalı | kızıl `#c8102e` | lobut / armut | yüksek |
| `H1` | Cadının kara kedisi (baş), kocaman sarı gözler | çivit moru `#5a3fc0`, göz `#ffe14a` | yuvarlak baş + iki sivri kulak | en yüksek |
| `W` | **WILD**: uçan havan; kızgın demirden kadeh biçimli havan, çapraz kemik tokmak, kıvılcım kuyruğu, "WILD" kurdelesi | kor turuncusu `#ff6a1a` | uzun, bel ince, ağzı açık kadeh + çapraz çubuk | özel |
| `We` | Kor izi (havanın bıraktığı WILD): zemine kazınmış yanan "W" kor karosu | `#ff8a2a` | köşeleri yenik kare kor | özel (W ile aynı işlev) |
| `S` | **BONUS** (scatter): kemik çerçeveli yuvarlak pencere, karanlıkta iki asit yeşili göz, arkada ışın, kırmızı "BONUS" kurdelesi | asit yeşili `#b6ff2e` + kemik | halka + alt kurdele | scatter |
| `X` | **STOMP**: kömürleşmiş yuvarlak tahta diske basılmış, kızgın üç parmaklı tavuk pençesi damgası | kızgın pembe-kırmızı `#ff3b5c` | disk içinde üç çatallı iz | özel |

Dürüst not: 14 sembolde 14 ayrı ton tam ayrışmıyor; yakın çiftler ve nasıl ayrıldıkları: `L5` kehribar ↔ `W` kor
(harf ↔ kadeh; W parlar ve kurdelelidir), `L4` limon ↔ `S` asit yeşili (düz harf ↔ ışınlı halka), `H5` beyaz ↔ kemik
çerçeve (kuş başı ↔ halka). K2'nin ilk karesinde WILD kazan gibi çıktı ve `H4` ile karıştı; WILD bu yüzden **uzun kadeh +
kızgın demir** olarak yeniden tanımlandı. Sembol sayfası üretilince 60 px kontrol sayfası yapılır (§8, S1/S2).

## 5. Kurallar (ölçülmüş; kaynak `engine.js`, sayılar `math/report.json` · derleme 2026-11-25 23:09 UTC)

Bu bölümdeki bütün sayılar matematik ajanının derlemesinden gelir (`node math/run.js` → `math/report.json`,
`node math/verify.js` → "All checks passed."). Motor değişirse bölüm yeniden üretilir.

### 5.1 Izgara ve ödeme
- 5 sütun × 5 satır, 25 hücre, her spinde tamamı yenilenir. **Tumble yok.** Her hücre aynı ağırlık tablosundan bağımsız çekilir.
- **Bulmaca ödemesi:** 5 satır + 5 sütun = **10 hat**. Bir hatta **yan yana 3, 4 ya da 5 aynı sembol** öder; dizinin soldan
  ya da üstten başlaması gerekmez. Her hatta **bir** dizi ödenir (en çok ödeyen; eşitlikte daha değerli sembol). Bir hücre hem
  satır hem sütun dizisine girebilir; ikisi de ödenir.
- WILD (havanın bıraktığı kor izi) BONUS ve STOMP dışındaki her sembolün yerine geçer. Yalnızca WILD'dan oluşan dizi en değerli
  sembol (kedi) gibi öder.
- **Ödeme tablosu (× bahis; 3 / 4 / 5'li dizi):** 10 0,05 / 0,10 / 0,25 · J 0,05 / 0,10 / 0,25 · Q 0,05 / 0,10 / 0,30 · K 0,05 / 0,15 / 0,40 · A 0,10 / 0,15 / 0,50 · kaz 0,10 / 0,20 / 0,60 · kazan 0,10 / 0,25 / 0,80 · altın yumurta 0,15 / 0,30 / 1,00 · matruşka 0,15 / 0,40 / 1,50 · kedi 0,20 / 0,50 / 5,00.
  Bilerek **çok düşük ve düz** tablo: kazancı fenerler büyütür. Çarpansız en büyük tahta 10 dizi × 5 = 50×;
  10.000× için fener toplamı ≥ ×200 gerekir.

### 5.2 Özel semboller
- **Havan (WILD).** İndiği hücreden **kendi satırı boyunca** sola ya da sağa uçar (yarı yarıya), geçtiği her normal sembolü
  (indiği hücre dahil) **kor izi WILD** yapar, tahtadan çıkar ve **çıktığı yandaki çitte bir feneri yakar**. Satır başına en çok bir
  havan. **BONUS ve STOMP yanmaz** (havan üstlerinden geçer). Ödeme, bütün uçuşlar ve STOMP bittikten sonra hesaplanır.
  İndiği sütun ortaya ağırlıklıdır (%5 / %20 / %50 / %20 / %5): izlerin yarısı 3 hücre, tam satır (5 hücre) seyrek.
- **Kurukafa fenerler (çarpan).** 6 fener (3 sol, 3 sağ). Yanan fener merdivenden bir değer alır; olasılıklar her durumda aynı:
  ×2 %40,0 · ×3 %25,0 · ×5 %15,0 · ×10 %9,0 · ×25 %5,0 · ×50 %3,0 · ×100 %2,0 · ×250 %0,7 · ×500 %0,3.
  O yanda önce sönük fener (üstten alta) yanar; üçü de yanıyorsa o yandaki en düşük fener **bir basamak çıkar**.
  **Toplam çarpan = yanan fenerlerin toplamı** (en çok 6 × 500 = ×3000); spinin bütün dizi kazancını çarpar. Hiç fener yanmıyorsa ×1.
- **STOMP.** Kulübe tepinir: yanan **her** fener bir basamak çıkar (×500'deki fener yerinde kalır). Hiç fener yanmıyorsa rastgele
  bir fener ×2'de yanar. Havanlardan **sonra** işler; spin başına en çok bir. Sıklık: ana oyunda ve bonuslarda spin başına %2,5,
  Black Rider's Hour'da spin başına %1 (orada her STOMP altı feneri birden çıkarır).
- **BONUS (scatter).** Sütun başına en çok bir (ana oyunda sütun başına %7,0). 3 = Turn, Hut, Turn · 4 = Scorched Trail ·
  5 = Black Rider's Hour.
- Ana oyunda fenerler ve kor izleri **her spinde sıfırlanır**.

### 5.3 Modlar ve fiyatlar (AW bonus düzeni, menü sırası)
| Kart | Fiyat | Tür | Ne yapar | RTP | İsabet | Maks. kazanç |
|---|---:|---|---|---:|---:|---:|
| Ana oyun | 1× | — | Bonus 325 spinde bir; havan 12,1 spinde bir, STOMP 40 spinde bir | %96,22 | 1/2,59 | 1/4.727.407 |
| Ante Bet | 3× | aç/kapa | BONUS sütun başına %13,44: bonus 51 spinde bir (**6,4 kat sık**) | %96,22 | 1/2,58 | 1/347.274 |
| **Wild Ride** (tek spin) | 100× | aç/kapa, kalıcı | Tek spin, **ayrı satırlarda 3–5 havan** (3 havan %86,5, 4 havan %11,5, 5 havan %2,0), her iz **en az 3 hücre** (3: %80, 4: %15, 5: %5); BONUS düşmez. Her alım öder (ölçüm: ödemeyen alım %0) | %96,22 | her tur | 1/67.929 |
| **Turn, Hut, Turn** (normal) | 100× | satın alma | 8 bedava dönüş. **Fenerler sönmez**: bonus boyunca birikir, her dönüşün kazancı o anki toplamla çarpılır | %96,22 | her tur | 1/177.060 |
| **Scorched Trail** (süper) | 300× | satın alma | 8 bedava dönüş. İki fener **×5'te yanık başlar**, fenerler sönmez **ve kor izleri tahtada kalır**; ilk dönüşte bir havan kesin | %96,22 | her tur | 1/540 |
| **Mystery Bonus** | 300× | aç/kapa, kalıcı | Fırın kapağı açılır: **boş %25** / Turn, Hut, Turn %34 / Scorched Trail %33 / **Black Rider's Hour %8** (yayın ağırlıklarında birebir). "Boş" = BONUS düşmeyen tek ana oyun spini | %96,22 | 1/1,18 | 1/1.214 |
| Black Rider's Hour (gizli) | satılmaz | yalnızca 5 BONUS ya da Mystery | 10 bedava dönüş. **Altı fener de ×2'de yanık başlar (×12)**; **her dönüşte en az bir havan** ve havanlar **iki yöne** uçar (bütün satır yanar, iki yanda birer fener basamak çıkar). Ortalama 2.018× | — | — | — |

Üç bonus kural olarak farklı: (1) çarpan birikir, (2) çarpan birikir + WILD yapışır, (3) altı fener baştan yanık + her dönüşte çift
yönlü uçuş. Bonus içinde 3+ BONUS: **+4 dönüş** (bonus başına en çok 24 dönüş). Gizli bonus menüde hiç görünmez.
Satın alınan bonus, BONUS sembollerini gösteren düz bir açılış spiniyle başlar (havan ve STOMP yok; dizi öderse ödenir).

Ölçülen bonuslar (satın alma modlarından; ana oyundan gelen aynı kurallarla oynar):
| Bonus | Ortalama | Ana oyunda sıklık | Ortalama dönüş | Bitişte ortalama fener toplamı | ≥ 5.000× | 10.000× |
|---|---:|---:|---:|---:|---:|---:|
| Turn, Hut, Turn | 96,2× | 1/337 | 8,10 | ×48 | %0,028 | %0,0006 |
| Scorched Trail | 288,6× | 1/8.957 | 8,10 | ×35 | %0,528 | %0,1853 |
| Black Rider's Hour | 2.018,1× | 1/594.990 | 10,12 | ×107 | %2,470 | %0,2654 |
| Wild Ride (tek spin) | 96,2× | — | 1 | ×36 | %0,029 | %0,0015 |

Mystery sonuçlarının ortalaması: boş 0,57× · Turn, Hut, Turn 94,9× · Scorched Trail 287,3× · Black Rider's Hour 2.018,1×.

### 5.4 Maks. kazanç ve risk
10.000× (ürün kuralı), ulaşılınca tur biter. **Her modda yalnızca doğal turlarla** ulaşılır (kurgulanmış tur yok; aranan kimliklerde bulunan
maks. kazanç turu sayısı: base 1467, ante 1532, ride 59, turn 17, scorch 1871, mystery 1015).
| Mod | Maks. kazanç sıklığı | P(≥ 5.000×) | P(≥ 10.000×) | Standart sapma (× bahis) |
|---|---:|---:|---:|---:|
| base | 1/4.727.407 | %0,00015 | %0,00002 | 23,8 |
| ante | 1/347.274 | %0,00139 | %0,00029 | 54,1 |
| ride | 1/67.929 | %0,02860 | %0,00147 | 269,0 |
| turn | 1/177.060 | %0,02772 | %0,00056 | 274,2 |
| scorch | 1/540 | %0,52770 | %0,18530 | 747,2 |
| mystery | 1/1.214 | %0,38030 | %0,08239 | 740,0 |
Sınırlar: P(≥ 5.000×) ≤ %1 (sıkı) ve P(≥ 10.000×) ≤ %0,2 (hedef) her modda tutuyor; en yakın olan Scorched Trail (P(≥ 10.000×) hedefin hemen
altında). Ana oyunda maks. kazanç 10.000.000'da birden sık (çoğu 4 BONUS'lu Scorched Trail'den gelir).
Wild Ride'da 10.000× tek spinde doğal ulaşılır: bulunan 59 turun 56'sı 5 havanlı, 3'ü 4 havanlı tahta (fener toplamı ×600–×760).

### 5.5 "Küçük taban × büyük çarpan" ekranda nasıl görünür
1. Diziler tek tek kor çizgisiyle çizilir, eşikte **çarpansız** küçük toplam sayılır (ör. `$0.80`).
2. Yanan fenerler sırayla çatı penceresine bir kor topu gönderir; pencerede toplam büyür: ×5 → ×30 → ×280.
3. Pencereden tek bir alev sütunu eşiğe iner: `$0.80 × 280 = $224.00`. Çarpan **bir kez** gösterilir.
4. Fenerin görseli değerle büyür: ×2–×5 kor (göz çukurunda), ×10–×50 alev (gözlerden taşar), ×100 harlı ateş (çene açılır),
   ×250–×500 hayalet yeşili-beyaz dev alev, kafa %25 büyür.

Ölçüm (100× ve üstü kazançlarda kazancın fenerlerden gelen payı = 1 − çarpansız dizi toplamı / kazanç):
| Mod | ≥ 100× sıklığı | Fener payı | Fener toplamı ≥ ×100 olan pay | ≥ ×250 olan pay |
|---|---:|---:|---:|---:|
| base | 1/603,7 | %98,7 | %54,9 | %34,2 |
| ante | 1/187,6 | %98,4 | %46,5 | %23,0 |
| ride | 1/5,1 | %98,7 | %46,8 | %16,7 |
| turn | 1/5,0 | %98,6 | %48,7 | %20,8 |
| scorch | 1/2,3 | %97,3 | %14,3 | %5,4 |
| mystery | 1/3,4 | %97,6 | %21,4 | %8,0 |
Ana oyunda ×250 ve üstü fener toplamı 1.121 spinde bir ekrana gelir.
Büyük kazanç kademeleri (ana oyunda ölçülen sıklık): BIG ≥ 20× 1/147 · MEGA ≥ 50× 1/303 · EPIC ≥ 200× 1/1.303 (≥ 1.000× 1/10.311).

### 5.6 Dürüstlük notları
- Havanın yönü, indiği sütun, fener değeri ve STOMP tur sonucunun parçasıdır; kazanan ve kaybeden spinlere aynı olasılıkla gelir.
  Yapay "az kaldı" yok: havan "neredeyse" feneri yakmaz, uçuş her zaman tahtadan çıkar ve bir fener yanar (ya da basamak çıkar).
- Fener yanıp kazanç çıkmayabilir (çarpılacak dizi yok): ana oyunda havanlı spinlerde oran %3,9. Ekranda "×N — no win" diye dürüstçe söner.
- Scatter gerilimi yalnızca **görünen** duruma bağlı: iki sütunda BONUS durduysa ve duracak sütun kaldıysa. Motor gerilim alanı vermez.
- Mystery payları kartta ve kurallarda yazılır, yayın ağırlıklarıyla birebir (`verify.js` denetler).
- Yayınlanan her tur motorun doğal bir turudur (`playRound(mod, kimlik)`); nadir açılışlar kendi kimlik katmanında örneklenir ve her
  katmana **tam doğal olasılığı** verilir. RTP'yi bandın içine oturtan eğme çok küçüktür (|λ| en çok 0,0112).
- Kazançlar bahsin 0,05 katının katlarıdır: 0,10 bahiste 0,005 gibi kuruş altı tutarlar çıkar ve **tam** gösterilmelidir
  (örnek kimlikler `math/ornek-turlar.json` → `subCent_*`).

## 6. Animasyon senaryosu

Teknik: PixiJS, her sembol kendi kapsayıcısında **kesme parçalardan** kurulur; hareket anahtar kareli kodla sürülür.
Kurallar: semboller **döndürülmez, sarkaç yapmaz**; yana kaçış ≤ hücrenin %5'i (≈ 5 px, ağ köşeleriyle ölçülür);
her karede konum sıfırdan kurulur (biriken `+=` yok); 2–3 karelik takas yok; hiçbir parça belirip kaybolmaz (ölçek/kayma
ile saklandığı kenarın altından çıkar). Süreler normal hızda; turbo ×0,5.

### 6a. Semboller (iniş · boşta · kazanç)

| Sembol | Parçalar | İniş (≈ 260 ms) | Boşta | Kazanç (≈ 900–1100 ms) |
|---|---|---|---|---|
| `L1` 10 | "1", "0", halka içi ışık | "1" önce, "0" 60 ms sonra düşer; her biri ezilme %8, geri yaylanma | "0"ın içinden 6–9 sn'de bir ateşböceği ışığı geçer (dikey) | "1" %6 zıplar; "0" 1→1,18→1 nabız, içinden turkuaz kor halkası büyüyüp söner; kemik pahta ışık yukarıdan aşağı süpürür |
| `L2` J | gövde, kanca ucunda damla, pah ışığı | düşer, ezilme %8; kanca ucundaki damla 80 ms geç oturur (y) | damla 5 sn'de bir uzar-toplanır (scaleY 1→1,25→1) | harf iki kez zıplar (y −%10, −%5); damla düşer, zeminde mavi halka açılır; pah ışığı iki kez yanar |
| `L3` Q | gövde, kuyruk (gövde altında saklı kökü), halka içinde göz + göz kapağı | düşer; kuyruk 70 ms geç uzar (scaleY 0,6→1) | halkadaki göz 4–6 sn'de bir kırpar (kapak scaleY) | göz kocaman açılır (1→1,35), göz bebeği yukarı-aşağı bakar; kuyruk iki kez uzar-kısalır (scaleY 1→1,3→1); gövde 1,12 nabız |
| `L4` K | dik gövde, üst kol, alt kol (kökleri gövdenin altında), çentik kıvılcımı | gövde düşer, kollar 50 ms geç "tak" oturur (scaleX 0,85→1) | çentiklerde yeşil kor 2,2 sn nabız (alfa değil, ölçek) | kollar iki kez açılır-kapanır (scaleX 1→1,12→1), çentiklerden 6 yeşil kıvılcım yukarı; harf %8 zıplar |
| `L5` A | gövde, üçgen boşlukta alev (12 karelik döngü ya da gölgelendirici), tepe koru | düşer, ezilme %8; alev iner inmez tutuşur (scaleY 0→1) | üçgendeki alev sürekli küçük yanar (döngü 1,1 sn) | alev boşluktan taşar (scaleY 1→2,2), tepe noktasından kor fışkırır, harf 1,15 büyür ve iner |
| `H5` Kaz | boyun+baş (tek parça), üst gaga, alt gaga (başın altında), dil, göz kapağı, 2 tüy | düşer, bütün figür 0,9→1,05→1; gaga "tak" kapanır | göz kısılır-açılır; 5–7 sn'de bir alt gaga 3 px açılıp kapanır | alt gaga %10 açılır, dil titreşir (scaleX 0,9↔1,1, 8 kez), baş öne hamle (ölçek 1→1,18, y −%5), iki tüy dikey düşer |
| `H4` Kazan | gövde, iksir yüzeyi, 3 baloncuk, taşma köpüğü (ağız kenarının altında), kafa biçimli buhar | düşer; yüzey %12 sıçrar, iki damla | baloncuklar sürekli doğar-büyür-patlar (3 faz, 1,2–1,8 sn); yüzey scaleY 0,96↔1,04 | yüzey yükselir, köpük kenardan aşağı kayar, buhar kurukafası y −%30 yükselip büyüyerek dağılır, kazan %10 zıplar |
| `H3` Yumurta | gövde, üst kabuk (çatlağın altına oturur), iç ışık, altın iğne (içeride saklı) | düşer, iki küçük sekme (y %6, %3) | çatlak ışığı 2,4 sn nabız; 6 sn'de bir 3 küçük dikey titreme (1 px) | üst kabuk %14 kalkar, ışık sütunu çıkar, iğne yukarı yükselir ve parlar, kabuk "tak" kapanır |
| `H2` Bebek | üst yarı, alt yarı, içteki küçük bebek, en içteki altın bebek, göz bebekleri, göz kapakları | alt yarı düşer, üst yarı 60 ms sonra "tak" oturur | göz bebekleri ±2 px gezinir; 4 sn'de bir kırpar | üst yarı %22 kalkar, içinden küçük bebek yükselir, onun da kapağı kalkar ve altın bebek parlar; sırayla tak-tak kapanır |
| `H1` Kedi | baş, 2 kulak (başın arkasında), 2 göz bebeği, 2 göz kapağı, açık ağız + dişler, 2 bıyık demeti | düşer, ezilme %10; kulaklar 80 ms geç dikilir (y) | 3–5 sn'de bir kırpar; göz bebekleri en yakın havana/scatter'a ±2 px bakar; tek kulak seğirir (scaleY) | göz bebekleri çizgiden yuvarlağa açılır, ağız açılır (scaleY 0→1) ve tıslar, kulaklar yatar (scaleY 0,8), baş 1,12 büyür, mor ışık halkası |
| `W` Havan | kadeh gövde, tokmak (alt ucu gövdede saklı), WILD kurdelesi, kızgın parıltı katmanı, kıvılcım kuyruğu | ağır düşer; tahta 4 px sarsılır, toz halkası, kurdele 90 ms geç açılır (scaleX) | (uçuştan önce 250 ms) kızgın parıltı nabzı, tokmak %6 aşağı-yukarı | **uçuş**: %10 yükselir, satır boyunca 55 ms/hücre kayar (bu bilinçli yer değiştirmedir), arkasında kıvılcım; geçtiği hücredeki sembol yanıp `We` olur |
| `We` Kor izi | kor karosu, "W" koru, 4 kıvılcım | sembol kararır, kor alttan büyür (scaleY 0→1, 180 ms) | kor nabzı 1,6 sn; kıvılcımlar dikey yükselir | "W"dan alev sütunu (scaleY 1→2), karo 1,1 nabız |
| `S` BONUS | kemik çerçeve, karanlık iç, 2 göz, 2 göz kapağı, ışın diski (arkada), kurdele, 2 kemikli el (çerçevenin arkasında) | düşer + "güm"; ışın diski 0→1 açılır, gözler açılır | gözler diğer scatter'a bakar, kırpar; ışınlar ölçek nabzı (dönmez) | gözler büyür, iki el çerçevenin arkasından yükselip kenarı tutar (y), yeşil ışık patlar, kurdele dalgalanır (3 dilim scaleY sırayla) |
| `X` STOMP | disk, pençe izi, duman halkası, 6 kor parçası | yukarıdan damga gibi iner (ölçek 1,6→1, 140 ms), duman halkası | iz 1,3 sn nabız | iz beyaza kadar kızar, 6 kor yukarı sıçrar; aynı anda kulübe tepinir (6c-5) |

### 6b. Durum geçişleri
1. **Spin başı:** kulübe çömelir (gövde −8 px, 120 ms), baca "puf"; semboller sütun sütun aşağı kayar (40 ms arayla), fenerler ve kor izleri söner (duman).
2. **Makara duruşu:** her sütun durduğunda saçak 2 px seker, sütun alt eşiğinde toz; beş duruş beş ayrı ses.
3. **Scatter inişi:** ışın + güm; 1. ve 2. scatter'da çatı penceresindeki gözler o yöne bakar.
4. **Beklenti (yalnızca 2 scatter görünür ve sütun kaldıysa):** kalan sütunlar yavaşlar, diğer semboller kararır, sıradaki sütun kor çerçeveyle vurgulanır, kulübe parmak uçlarına kalkıp titrer, müzikte yükselen katman.
5. **Havan uçuşu:** iniş → 250 ms bekleme → uçuş → duvardan çıkış (o yandaki kütükler dışa esneyip oturur) → fenere çarpma → fener tutuşur, alnında değer belirir.
6. **Kazanç izi:** her dizi sırayla; hücrelerden kor çizgisi geçer, kesişen hücrede çift parlama; dizinin sembolleri kendi kazanç oyununu oynar; küçük tutar etiketi dizinin ortasında.
7. **Çarpanın sayaca uçuşu:** her yanan fener çatı penceresine kor topu atar (yay, 380 ms); pencerede toplam her topta büyür ve bir kez "pat" yapar.
8. **Çarpanın kazanca inişi:** pencereden eşiğe alev sütunu; eşikte `taban × toplam = sonuç` (tek sefer).
9. **Bonusa giriş (tam ekran):** scatter'ların elleri çerçeveyi tutar → ekran kararır → kulübe ayağa kalkar (bacaklar düzleşir, gövde %14 yükselir), dört adımla **180° döner** (gövde scaleX 1→0→1; sıfır anında ön yüz arka yüzle değişir, bacaklar çapraz adım atar), oturur → başlık kartı: bonus adı + tek cümle kural + dönüş sayısı + "press to continue".
10. **Bonus sahne değişimi:** arka yüz (fırın ağızlı duvar, asılı otlar); ışık bonusa göre (kor kırmızısı / lav + kan kırmızısı gök / siyah gök + yeşil ateş); çatı penceresinin altına dönüş sayacı tabelası; fenerler kalıcı yanar.
11. **Büyük kazanç kademeleri:** ≥ 20× BIG, ≥ 50× MEGA, ≥ 200× EPIC (ölçüldü: ana oyunda 147 / 303 / 1.303 spinde bir): başlık kemik harflerle düşer, kulübe her kademede bir kez daha tepinir, fenerlerin altısı birden alev püskürür, sayım boyanmış rakamlarla.
12. **Toplam ekranı:** kulübe gıdaklar, çömelir ve **altın yumurta yumurtlar**; yumurta öne yuvarlanır, çatlar, toplam kazanç içinden sayılarak çıkar.
13. **Bonustan çıkış:** kulübe yeniden kalkar, ters yöne 180° döner, ön yüz gelir; fenerler duman bırakıp söner; ışık ay mavisine döner.
14. **Mystery:** arka yüzdeki fırın kapağı açılır, Baba Yaga'nın kemikli eli bir kart uzatır (boş / bonus adı).
15. **Geç / slam stop:** "geç" bonusu oynatmadan 12'ye gider; slam stop spini anında bitirir.

### 6c. Maskot (kulübe): tepki durumları ve parçalar
Tepkiler (11):
1. **Boşta:** 6 sn döngüde ağırlığı bir bacaktan ötekine verir (gövde y ±3 px, x ±2 px; diz eklemleri açılır-kapanır), baca dumanı.
2. **Uyuklama** (20 sn işlem yok): panjurlar yarı kapanır, gövde 4 px çöker, duman "horlama" ritminde.
3. **Spin başı:** çömelme + puf.
4. **Makara duruşu:** saçak sekmesi.
5. **Küçük kazanç / STOMP:** tek ayak tepinme (ayak 24 px kalkar, iner, toz bulutu, gövde 5 px zıplar).
6. **Büyük kazanç:** çifte tepinme (sol-sağ-sol), panjurlar çarpar, bacadan kıvılcım.
7. **Havan uçuşu:** uçuşun tersine 6 px yaslanır, çıkış anında sarsılır.
8. **Fener yanınca:** o yandan 4 px irkilir, penceredeki gözler o fenere bakar.
9. **Scatter beklentisi:** parmak uçları (gövde +10 px, dizler düz), titreme (y ±1 px), gözler büyür.
10. **Bonusa giriş / çıkış:** ayağa kalk + 180° dön + otur.
11. **Toplam ekranı:** yumurtlama.

Parçalar (kesme; **gövde tek parça**, ağ bükme yok): ön yüz gövdesi (köşe kütükleri + eşik + saçak tek parça, ortası
tahta için delik) · arka yüz gövdesi · çatı penceresi çerçevesi · sol/sağ panjur · göz çifti + göz kapağı · baca
(saçağın arkasına saklı kökü) · 3 duman pufu · sol/sağ uyluk (üst ucu gövdenin arkasında) · sol/sağ incik (diz eklemi
uyluk tüylerinin altında) · sol/sağ ayak (bilek, incik ucunun altında) · 2 tüy tutamı · toz bulutu · altın yumurta.
Eklem kuralı: her eklem opak örtüşür, katman sırası hiç değişmez, hiçbir parça solmaz.
**Tam boy kontrol:** maskot gerçek oyunda tam boyutta, her tepkide kare kare bakılmadan panele/rapora gitmez (Badger dersi).

### 6d. Arka planın yaşayan öğeleri (hedef: 4 sn'de kıpırdamayan blok ≤ %12)
1. **Sis bantları** (2 katman, zıt yönde, farklı hız) — ekranın alt yarısı.
2. **Ay ve bulutlar:** ince bulut şeritleri ayın önünden geçer, ay halesi 5 sn nabız.
3. **Kurukafa fenerler:** sönükken göz çukurunda kor nabzı; 8–12 sn'de bir çene "tak" açılıp kapanır; yanıkken alev (12+ karelik ya da gölgelendirici).
4. **Huş dalları ve yaprak:** ön plan dal kümeleri rüzgârda dikey/yatay kayar (parça kaydırma), 3–4 sn'de bir yaprak düşer.
5. **Ateşböcekleri** (12–16, sinüs yol, yanıp söner) — yalnızca destek, tek başına "canlılık" sayılmaz.
6. **Çit kazığındaki karga:** konmuş durur; 10–14 sn'de bir baş çevirir, bir kez tüy kabartır. **Uçmaz, kanat çırpmaz** (Sweet Seal martı dersi).
Ekranın en büyük parçası (kulübe + bacaklar, ~%45) boşta sürekli ağırlık değiştirdiği için blok hedefi asıl oradan gelir.
Ölçüm: `motion.js` + `motion.py` (adımlı saat), 16:9 ve 9:16.

## 7. Ses olay listesi

Sık çalan her olay 3–5 çekim; art arda aynı çekim çalmaz; küçük perde/seviye oynaması. Kazanç seslerinin altına alçak
gövde katmanı (150–300 Hz) ve oda yankısı (Ishtar dersi). Kredi tavanı 5.500; başlamadan kalan okunur.

| Olay | Çekim | Karakter |
|---|---:|---|
| `spin_start` | 4 | ahşap gıcırtı + tavuk "bok" + kısa puf |
| `reel_stop` | 5 | kalın tahtaya tok vuruş, beş farklı perde |
| `sym_land_high` | 3 | ağır, dolgun oturma |
| `scatter_land_1/2/3` | 3'er | derin güm + cam çınlaması + fısıltı; her biri bir öncekinden yüksek |
| `anticipation` | 3 | yükselen kemik çıtırtısı + alçak koro (döngü + bitiş) |
| `mortar_land` | 3 | demir "dong" + kor cızırtısı |
| `mortar_flight` | 4 | hızlı uğultu + tokmak takırtısı |
| `ember_trail` | 4 | art arda cızz (hücre başına perde yükselir) |
| `wall_burst` | 3 | kütük çatırtısı |
| `skull_ignite_small/mid/big` | 3'er | fuf / fwoomp / kükreyen alev + çene takırtısı |
| `skull_step_up` | 4 | alevin harlanması, perde basamakla yükselir |
| `stomp` | 5 | dev ayak yere iner: alçak güm + toprak + tüy hışırtısı |
| `run_win` | 5 | kor çizgisi: kısa parlak tını + ahşap ksilofon notası |
| `cross_win` | 3 | iki nota üst üste |
| `mult_fly` | 4 | kor topu vınlaması |
| `mult_add` | 4 | pencerede "pat", her seferinde daha dolu |
| `mult_slam` | 3 | alev sütunu + alçak davul |
| `count_loop` + `count_end` | 3 + 3 | kemik para şıkırtısı döngüsü / kapanış vuruşu |
| `bigwin_big/mega/epic` | 3'er | koro + davul, kademeyle büyür |
| `hut_stand` / `hut_turn` / `hut_sit` | 3'er | uzun gıcırtı / adımlar + gıdaklama / ağır oturma |
| `bonus_card` | 3 | gong + cadı kıkırtısı (kısa, alçak) |
| `fs_spin_tick` | 4 | sayaç tabelası takırtısı |
| `retrigger` | 3 | üç yükselen çan |
| `egg_lay` / `egg_crack` | 3'er | gıdak + pop / kabuk çatırtısı + ışıltı |
| `mystery_open` / `mystery_blank` | 3'er | fırın kapağı gıcırtısı / sönük puf |
| `ui_click`, `ui_toggle`, `buy_confirm` | 3'er | kemik takırtısı, ahşap mandal |
| `hut_idle_creak` | 5 | seyrek, kısık gıcırtılar (ortam) |
| `ambience` | 1 döngü | gece ormanı: rüzgâr, uzak baykuş, ateş çıtırtısı |

Müzik katmanları: **base** (≈ 92 BPM, gusli/balalayka çekmeleri, alçak erkek uğultusu, hurdy-gurdy dem sesi; sakin, karanlık) ·
**beklenti katmanı** (base'in üstüne) · **bonus** (aynı tema hızlı: tepinen davul + keman, kor kırmızısı sahne; süper bonusta
ek vurmalı katman) · **gizli bonus** (alçak koro + çanlar + yavaş ağır davul; ayrı parça) · kısa **büyük kazanç** cümlesi.
Sesler bugüne kadar kimse tarafından kulakla dinlenmedi; bu oyunda da dinlenmezse raporda yazılır. Bant dağılımı ölçülür.

## 8. Görsel üretim planı (K2 sonrası tavan 2,10 $) — ilk taslak; gerçekleşen plan §8c

K2 harcaması 0,291 $ (iki üretim; `art/gen/spend.jsonl`). Oyun tavanı 2,60 $ → kalan 2,309 $; bu plan 2,06 $.
Model `openai/gpt-5.4-image-2`, `quality=high`. Ölçülen birim maliyet: 16:9 (1536×864) 0,133–0,141 $; 3:2 (1536×1024)
0,169 $, referanslı 0,18 $. **11 sayfa ≈ 1,88 $ + 1 yedek (0,18 $) = en çok 2,06 $.** Toplam ~12 görsel dosyası
(Fizz Lab 113 görselle "Too much AI" aldı). Stil referansı olarak K2'den **karaktersiz** kırpma verilir (yalnızca harf
sembolleri + zemin; Glowfin dersi). Şeffaf zemin: `background=transparent` denenir; olmazsa düz tek renk zemin +
bağlı parça kesimi (`split_comp`), her sprite kontrast zeminde kontrol edilir.

| # | Sayfa | İçerik | Izgara | Oran | Şeffaf | $ |
|---|---|---|---|---|---|---:|
| S1 | Yüksek + özel semboller | kedi, bebek, yumurta, kazan, kaz, WILD havan, BONUS pencere, STOMP | 4×2 | 3:2 | evet | 0,17 |
| S2 | Düşük semboller + iz | 10, J, Q, K, A, kor izi karosu, yandan uçan havan, kıvılcım kuyruğu | 4×2 | 3:2 | evet | 0,18 |
| S3 | Sembol parçaları (kazanç oyunları) | kedi: açık ağız, kulaklar, kapaklar · bebek: üst/alt yarı, küçük bebek, altın bebek · yumurta: kabuk, iğne, ışık · kazan: köpük, baloncuk, buhar kafası · kaz: alt gaga, dil, tüy · pencere: eller, gözler, ışın diski | 5×4 | 3:2 | evet | 0,18 |
| H1 | Kulübe ön yüzü | çerçeve tek parça (saçak, köşe kütükleri, eşik, çatı penceresi çerçevesi), ortası düz zemin rengi | tek | 3:2 | evet | 0,18 |
| H2 | Kulübe arka yüzü (bonus) | aynı ölçüde çerçeve: fırın ağzı, asılı otlar/sarımsak, kapalı sırt duvarı | tek | 3:2 | evet | 0,18 |
| H3 | Kulübe parçaları | sol/sağ uyluk, incik, ayak (aralıklı, eklem payıyla), baca, 2 panjur, 3 duman pufu, toz bulutu, tüy tutamı, altın yumurta (bütün + iki yarım) | 4×4 | 3:2 | evet | 0,18 |
| F1 | Kurukafa fenerler | sönük kafa, çene, 3 farklı kazık, 4 alev kademesi (kor, alev, harlı, hayalet yeşili), kor topu | 4×3 | 3:2 | evet | 0,18 |
| B1 | Arka plan uzak katman | gök, ay, uzak huş ormanı, sis; tahtasız, yumuşak ve parlak | tek | 16:9 | hayır | 0,14 |
| B2 | Arka plan yakın parçalar | 3 ön plan huş gövdesi, 2 dal kümesi, 2 sis bandı, zemin şeridi (yosun + kök), mantar öbeği, karga (baş düz / baş yan / tüy kabarık) | 4×3 | 3:2 | evet | 0,18 |
| T1 | Yazı ve rakamlar | logo, rakamlar 0–9 × . , $, BIG WIN / MEGA WIN / EPIC WIN, FREE SPINS, TOTAL WIN (kemik harf) | serbest | 3:2 | evet | 0,18 |
| C1 | Bonus açılış resimleri | 4 dikey pano: Turn Hut Turn (kor kırmızısı) · Scorched Trail (lav) · Black Rider's Hour (siyah + yeşil) · Baba Yaga büstü (Mystery / giriş kartı) | 4×1 | 16:9 | hayır | 0,15 |
| — | Yedek | bir sayfanın tek yeniden üretimi | | | | 0,18 |

Koddan çıkanlar (üretim yok): dikey arka plan (B1 kırpma + B2 parçaları), bonus ışık dereceleri (renk matrisi), kutucuk ve
kapak (H1 + H3 + B1 + T1 katmanlarından; kutucukta yazı yok), giriş kartı özellik panoları (mevcut sembol ve fenerlerden).
Bahis barı ve açılış AW kitinden gelir, üretilmez.

## 8c. Üretilen sayfalar ve kesim (K3 sanat, 25 Kasım 2026) — §8 tablosunun yerine geçer

Şef notlarına göre plan 11 sayfaya indi (tavan 13). Harcama `art/gen/spend.jsonl`: K2 0,291 $ + 11 sayfa 1,867 $ = **2,158 $**
(tavan 2,60 $; kalan 0,442 $, yedek sayfa kullanılmadı). Model şeffaf zemin vermiyor (`background=transparent` → HTTP 400, ücret 0):
katı parçalar düz gri (#808080), efektler düz siyah zeminde üretildi ve `art/build.py` ile ayıklandı.

| Dosya (`art/gen/raw`) | İçerik | Oran | Referans | $ |
|---|---|---|---|---:|
| `s1_semboller` | 10 J Q K A, kaz, kazan, yumurta, bebek, kedi, STOMP, kor izi (4×3) | 3:2 | K2 tahta kırpımı | 0,180 |
| `s2_ozel` | WILD ve BONUS: bütün + parçalar (havan, tokmak, kurdele; kemik halka, ışın diski, kurdele, gözler, kemik el), J damlası, Q gözü | 3:2 | `s1` + K2 tahta | 0,191 |
| `s3_parcalar` | yüksek sembollerin hareketli parçaları (kedi 5, bebek 4, kaz 4, kazan 4, yumurta 3) | 3:2 | `s1` | 0,184 |
| `h1_kulube` | çatı (çatı penceresiyle) + kütük çerçeve (içi düz koyu) | 3:2 | K2 kulübe (tahtası boyanmış) | 0,176 |
| `h2_bacak` | uyluk, incik, ayak (tek bacak; sağ bacak ayna), baca, göz çifti, tüy tutamı | 3:2 | K2 bacak kırpımı | 0,173 |
| `f1_fenerler` | 2 kazık, kafatası, çene, tabela, göz közü, 3 alev kademesi, ateş topu, karga | 3:2 | K2 fener kırpımı | 0,175 |
| `b1_arkaplan` | uzak katman: ay ışıklı huş ormanı, zemin alt kenara kadar | 16:9 | yok | 0,132 |
| `b2_orta` | orta/yakın katman: 2 huş gövdesi, 2 dal, eğrelti, mantarlar, ot, yosun tümseği, kök, yaprak | 3:2 | `b1` | 0,173 |
| `t1_logo` | boyanmış logo (BONELEGS; harfler tek tek kontrol edildi) | 16:9 | K2 logo kırpımı | 0,134 |
| `fx1_efekt` | 12 efekt dokusu: kıvılcım, köz, alev dili, kuyruklu kıvılcım, kıymık, tüy, yaprak, kemik, duman, toz, ışın, halka | 3:2 | yok | 0,167 |
| `bn1_bonus` | arka çatı (fırın ağzı, sarımsak, biber), fırın kapağı, yan yüz ara karesi, cadı büstü, kartlı el, Kara Atlı | 3:2 | `h1` | 0,182 |

Kararlar (karar: ajan):
- **Fener 6** (şef notu 2): tek parça takımı (`fener` atlası) altı kez; yerler `art/parcalar.json` → `fener.yerler16x9`.
- **Arka yüz = arka çatı + kapak**; kütük çerçeve iki yüzde aynı (kodla 9 dilim). Bonus ışıkları kodla (renk matrisi), yeni üretim yok.
- **Renk ayrımı** (şef notu 3): A altın kehribar, WILD kızıl lav + koyu kurdele; K limon, BONUS altın ışın + kırmızı kurdele (yeşil yalnızca gözde).
- **Tek sıcak ton düzeltmesi** (K4 d): ilk dizilimde sıcak 10–50° payı %51 çıktı (eşik ≤ %40). Kodla: kazıklar gri-mavi yıpranmış ahşap,
  uyluk tüyleri ay beyazı, çatı samanı ot yeşili, kütükler kızıl kahve (`build_export.recolor`). Sonuç %35.
- **Arka plan** kodla 3 px yumuşatıldı (`art/arkaplan-ayar.json`): ayrıntı oranı 0,96 → 0,81.
- **Çerçeve** kodla ölçeklenir (`slice9`): açıklık tam 5×5 hücre (100 px), yan kütükler 0,8, eşik 0,75 daraltıldı (63 / 60 / 37 px).
  Aynı işlevle 3×4 kulübe kuruldu (mağaza kutucuğu).
- **Sembol dışa aktarımı:** 256 px kare tuval = bir hücre; doluluk düşük %88–90, yüksek %92–94, özel %95–97 (uzun kenar / hücre).
- Çarpan rakamları, BIG/MEGA/EPIC başlıkları ve kazanç kartları kitten gelir; üretilmedi.

Yapılmayanlar / sınırlar: "10" tek parça (rakamlar sayfada bitişik); K'nin kolları ayrı değil; kedinin kulağı üretildi ama kullanılmadı
(tabandaki kulak boyalı); panjur yok (uyuklama göz ölçeğiyle); karga tek poz; dikey (9:16) dizilim kurulmadı ve ölçülmedi;
bonus renk dereceleri oyunda kodla yapılacak, burada denenmedi; cadı büstü ve Kara Atlı şef notu 5'ten ayrıntılı kaldı.
Kesim ve derleme: `python art/build.py all` → `game/assets` + `art/parcalar.json`; kanıt: `python art/kanit.py`; mağaza: `python art/kanit.py store`.

## 8b. K2 sonucu (25 Kasım 2026)
Seçilen kare `K2-stil-karesi.jpg` (`k2_v2`), istemler ve 9 maddelik denetim `K2-BRIEF.md`, karşılaştırma
`orkestra/k2/AW18-karsilastirma.jpg`. Karede **olmayanlar**: STOMP sembolü, kor izi, arka yüz, çarpan rakamları, 6 fener
(4 var), bahis barı. Karedeki sapmalar: tahta hedeften ~%5 aşağıda (eşik ~%90), çatı ~%17 kalın, hücre ~118×98 px,
semboller yatayda ~%75 dolu, logo ~%24 genişlik. Bunlar oyunda kodla kurulan yerleşimde §3 ölçülerine çekilir;
kare stil ve sembol dili içindir, yerleşim ölçüsü değildir.

## 9. Riskler ve bilinmeyenler

1. **Animasyon iş yükü** (reddin 1 numaralı nedeni): 14 sembol × 3 oyun + 11 kulübe tepkisi + 180° dönüş. Dönüş 2B'de
   scaleX takasıyla yapılır; ucuz görünürse (kâğıt gibi) en görünür anımız zayıf kalır. K3 animasyon diliminde **ilk iş** dönüş + tepinme + havan uçuşu olmalı.
2. **Kesme bacaklar:** diz/bilek eklemleri tüy ve pul altında saklanmalı; H3 sayfasında parçalar eklem payıyla gelmezse kopuk bacak görünür (Badger hatası).
3. **Matematik ailesi yeni:** satır+sütun dizi ödemesi stüdyoda hiç yapılmadı. İsabet oranı, havan sıklığı, yapışkan WILD'ın (Scorched Trail) patlama riski, Wild Ride'da "her alım öder" ve 10.000×'e doğal ulaşım **ölçülmedi**. Yapışkan iz 8 dönüşte tahtayı doldurursa süper bonusun kuyruğu sınırı aşar; gerekirse iz "yalnızca 3 dönüş yanar" olur.
   **Kapandı (matematik ajanı, 26 Kasım 2026):** hepsi ölçüldü (§5, `math/report.json`); iz sınırına gerek kalmadı, Scorched Trail P(≥ 5.000×) %0,53 / P(10.000×) %0,185.
4. **Çarpan akrabalığı:** "değerli çarpanlar toplanır" Undertaker's Toll ve HYÖ-T ailesini hatırlatabilir; fark sunumda (çitte yanan fener, havan uçuşu) görünmek zorunda.
5. **Sembol yakınlıkları:** WILD ↔ kazan (K2 v1'de karıştı), `L5` ↔ WILD rengi, kedi ve kazan koyu zeminde koyu; kenar ışığı şart. 60 px kontrol sayfası S1/S2'den sonra.
6. **Stil kayması:** model ayrıntılı "yarı gerçekçi" boyamaya kayıyor (pullu bacak, anatomik kafatası). Uppercut'ın dolgun-sade karikatürü için her sayfa isteminde "az ayrıntı, büyük yuvarlak biçim" yinelenmeli; sayfalar arası tutarlılık referans kırpmasıyla sağlanır.
7. **Bar çakışması:** ayaklar barın iki yanında tasarlandı; kitin gerçek bar genişliği/yüksekliği v-yeni kitte değişirse ayak konumu yeniden ayarlanır. Dikeyde fenerler üstte: 6 kafa + logo + pencere dar; 320 px genişlikte çarpan rakamı okunurluğu denenmedi.
8. **Ad:** "Bone…" ailesi kalabalık (37 ad). Studio adı reddederse yedek: Henbane. Canlı dizin (ağ) kontrolü yapılmadı.
9. **Ton:** yumurtlayan kulübe ve gıdaklama "karanlık-epik" marka diline mizah katıyor; sahip istemezse toplam ekranı yalnızca fırın ateşiyle yapılır.
10. **Bütçe:** görsel planı 2,06 $ ile tavana 4 sent mesafede; ikinci bir yeniden üretim yok. Eksik kalan parça kodla çözülür.
11. **Denenmeyenler:** §5 dışında bu belgede hiçbir şey koşturulmadı (§5 ölçümdür: `math/report.json`, `math/verify.js`). K2 karesi dışında görsel yok.
