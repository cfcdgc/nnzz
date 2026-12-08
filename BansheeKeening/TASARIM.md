# AW42 Banshee Keening — tasarım (Aşama A, 4 Aralık 2026)

Kaynaklar: konsept `orkestra/k1-4aralik/K1-SLOT.md` §6 AW42-A · kural `engine.js` (tek kaynak) · olaylar `math/OLAYLAR.md` · sayılar
`math/report.json`, `math/validation.json`, `math/oynaklik.json` (özet `math/DURUM.md`) · görsel `art/k2/` (`K2-PUAN.md`, `tabaka.jpg`).
Şefe kısa not ve "karar: ajan" listesi: `SEF-NOTLARI.md`.

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 4 Ara 2026 | şef | Konsept AW42-A Banshee Keening, Yol 5-6-6-6-6-5 (32.400 yol), ek bonus çarpanlı yürüyen wild (tür 7) "The Keen" | K1-SLOT.md |
| 4 Ara 2026 | ajan | Yoldaki banshee çarpanları **toplanır** (konsept One Scream'de "çarpılır") | çarpımla iki-üç banshee ×20'ye varınca tek yol 25.000×'i delip geçiyordu, Storm ortalaması 8.800×'e çıktı; toplama okunur (×3 + ×5 = ×8) ve kuyruk dengeli |
| 4 Ara 2026 | ajan | Gül pencere, pencereden **çıkan** banshee'nin çarpanını emer (iniş başına +1 değil) | yürüyüşün sonu bir ödül olur: banshee sola gidip ×6 olarak çıkınca gül +6; oyuncu banshee'nin yolculuğunu izler |
| 4 Ara 2026 | ajan | Yeniden tetikleme: +5 spin ve gül ×2 (The Last Keen'de ×3), en çok ×1000 | büyüyen şeyin ikinci kolu; 25.000× doğal turla tabanda 1/10 M'den sık olsun diye The Last Keen ×3 |
| 4 Ara 2026 | ajan | Storm ve Last Keen'de banshee pencerenin kenarından **bir kez** seker (konsept: "en çok 3 tur gidiş-dönüş") | 3 sekişte banshee'ler ×20 sınırına dayanıp pencerede kalıyor, bonus hep kapta bitiyordu |
| 4 Ara 2026 | ajan | One Scream: iki banshee birlikte iner, gül tek atışta ×2…×100'e sıçrar, tur boyunca sabit; kazançsız tur dağıtılmaz | tek spinlik alımın 0 ödememesi (her alım ≥ 0,01×) ve "çığlık" anı |
| 4 Ara 2026 | ajan | Ödeme birimi 1/1000 bahis, spin toplamı aşağı yuvarlanır | 32.400 yolda 0,01× en küçük adım fazla kaba; 1/1000 ile küçük taban kazancı ve dev çarpan dengesi |
| 4 Ara 2026 | ajan | Yüksekler Bell · Lantern · Harp · Brooch (konsept: kuzgun, tarak, çan, fener, broş) | kuzgun koyu zeminde koyu nesne (görsel kural), tarak BONUS sembolü oldu, Harp İrlanda'yı söylüyor |
| 4 Ara 2026 | ajan | `kit-kur` Aşama B'ye bırakıldı | şablonun ui-buns'ı Aşama B'de AW kitiyle değişecek |

## 1. Tek cümlelik fikir
Tahta, fırtınalı İrlanda kayalığındaki yıkık şapelin sivri kemerli vitray penceresidir; banshee kemerin tepesinde süzülüp ellerini cama
bastırır ve çığlık atar, çığlığı bir sütunu boydan boya kaplayan wild olur, her yeniden dönüşte bir sütun sola yürür ve çarpanı büyür;
kemerin tepesindeki gül pencere bonusun çarpanıdır ve pencereden çıkan her banshee'nin çarpanını içine çeker (K2: `art/k2/k2-kare.png`).

## 2. Tahta ve semboller
- 6 sütun, boyları **5-6-6-6-6-5** (32.400 yol): dış iki sütun kemerin omzunda bir hücre kısa (üstten). The Last Keen'de kemer açılır:
  **6-7-7-7-7-6** (86.436 yol). Hücreler kare (80 px tasarım ölçüsünde), hücre kutusu yok, yalnız ince kurşun sütun çizgileri.
- Her hücre ayrı çekilir; aynı sütunda üstteki ödeyen sembol bir olasılıkla tekrarlanır (istif: taban/bonus 0,45, One Scream 0,65) — vitrayda
  aynı renkli cam şeritleri gibi görünür.
- Yol: soldan bitişik 3, 4, 5, 6 sütun; yol sayısı = sütunlardaki sembol adetlerinin çarpımı. Banshee'li sütun 1 sayılır.

| Kod | Sembol | Renk | 3 sütun | 4 | 5 | 6 (yol başına, × bahis) |
|---|---|---|---:|---:|---:|---:|
| L1 | **10** (tombul vitray cam harf) | safir | 0,010 | 0,012 | 0,020 | 0,040 |
| L2 | **J** | yosun yeşili | 0,010 | 0,012 | 0,020 | 0,040 |
| L3 | **Q** | mor | 0,010 | 0,015 | 0,025 | 0,050 |
| L4 | **K** | yakut | 0,010 | 0,015 | 0,030 | 0,060 |
| L5 | **A** | kehribar | 0,010 | 0,015 | 0,030 | 0,060 |
| H4 | Bell (cenaze çanı, yosunlu) | bronz-yeşil | 0,012 | 0,025 | 0,050 | 0,100 |
| H3 | Lantern (taş fener, mavi alev) | camgöbeği | 0,015 | 0,030 | 0,060 | 0,120 |
| H2 | Harp (İrlanda arpı) | altın-kehribar | 0,020 | 0,040 | 0,080 | 0,160 |
| H1 | Brooch (kefen broşu, kırmızı taş) | gümüş-kırmızı | 0,025 | 0,060 | 0,120 | 0,250 |

  Bir yolun kazancı = yol başı ödeme × yol sayısı × yoldaki banshee çarpanlarının toplamı. Spin toplamı × gül penceresi, 1/100'e aşağı yuvarlanır.
- **BANSHEE (W, WILD)**: 2–6. sütuna iner (BONUS'lu ya da banshee'li sütuna inmez), sütunu boydan boya kaplar, ×2 ile başlar. Yoldaki
  banshee çarpanları **toplanır**; yolda en az bir gerçek sembol olmalı.
- **BONUS (S)**: gümüş tarak (banshee efsanesi). Sütun başına en çok bir, ödemez, yeniden dönüşte inmez. 3/4/5+ = Wake / Storm of Wails /
  The Last Keen.
- 12. parça **gül pencere** sembol değil: kemerin tepesindeki çarpan göstergesi (`art/k2/sym/ROSE.png`).

## 3. Ek bonus "The Keen" (tür 7, çarpanlı yürüyen wild) ve bonuslar
**The Keen:** banshee bir sütuna inince o sütunu kaplar (×2). Her spinden sonra her banshee **bir sütun sola yürür, çarpanı +1** (×3, ×4…
en çok ×20). Tabanda banshee pencerede durdukça diğer sütunlar yeniden döner (BONUS yok; boş 2–6. sütuna yeni banshee inebilir); son
banshee 1. sütundan çıkınca tur biter. Bedava spinlerde yürüyüş spin başına bir adım; Storm ve Last Keen'de banshee pencerenin kenarından
bir kez seker. **Bedava spinde pencereden çıkan banshee çarpanını gül pencereye ekler.** Tek kitap: `reveal.landed/walkers` + `walk.steps`;
turlar arası hiçbir şey taşınmaz.

**Gül pencere** (kemerin tepesinde, tahtanın ortasının üstünde; bonusta tek büyüyen birikim öğesi): bonusun bütün kazançlarını çarpar,
hiç düşmez. Büyüyen üç şey: gül (çıkan banshee + yeniden tetik), banshee'lerin çarpanı (yürüdükçe), spin sayısı (yeniden tetik +5, ≤ 40).

| Bonus | Nasıl | Spin | Gül başlangıcı | Özel |
|---|---|---:|---|---|
| **Wake** | 3 BONUS · satın alma 100× | 10 | ×1 | banshee'ler 1. sütundan çıkar (sekmez) |
| **Storm of Wails** | 4 BONUS · satın alma 300× | 10 | ×4 | her spinde en az bir banshee iner, kenardan bir kez seker |
| **The Last Keen** (gizli) | 5+ BONUS · Mystery %8 · **satılmaz** | 12 | ×10 | kemer 6-7-7-7-7-6'ya açılır, ilk spinde 4-5-6. sütuna üç banshee iner, bir kez seker, yeniden tetik gülü ×3; tur ≥ 300× (ek spin) |
| **One Scream** | satın alma 100× | 1 tur | ×2…×100 tek atış | iki banshee birlikte iner ve Keen yeniden dönüşleriyle yürür; harfler seyrek; kazançsız tur dağıtılmaz |
| **Mystery Omen** | satın alma 300× | — | — | 1.–2. sütunda her zaman BONUS; 3–6. sütun sonucu verir: boş %25 · Wake %33 · Storm %34 · Last Keen %8 (kart yok) |
| **Omen** (ante) | 3× bahis | — | — | BONUS sıklığı artar |

Yeniden tetik: bedava spinde 3+ BONUS = +5 spin (≤ 40) ve gül ×2 (Last Keen ×3, en çok ×1000).

### 3.1 Ekranda saniye saniye (normal hız; turbo ×0,5, süper turbo ×0,25; her adım `math/OLAYLAR.md` olayına bağlı)
**Taban spini, banshee'li** (`reveal.landed` 1 → `ways` → `spinWin` → `walk` → `reveal{respin}` …): 0,0 s rüzgâr sesi, sütunlar
soldan aşağı akar (cam şeritleri) · 0,9 s son sütun oturur; banshee kemerin üstünde başını geri atar · 1,0 s **çığlık**: banshee ellerini
cama bastırır, çığlık dalgası seçilen sütuna iner, sütun boydan boya çatlayıp camgöbeği wild'a döner (0,5 s), sütunun üstünde "×2" rozeti ·
1,6 s `ways`: kazanan yollar soldan sağa yanar, banshee sütunundan geçen yolda rozet parlar, yol tutarları · 2,2 s `spinWin` barın kazanç
alanına sayılır · 2,6 s `walk`: wild sütunu soluk iz bırakarak bir sütun sola kayar (0,4 s), rozet "×3"e döner, diğer sütunlar yeniden
akar (`reveal{respin}`) · her yeniden dönüş ~1,6 s · son adımda wild 1. sütundan pencerenin dışına süzülür, gümüş toz (0,5 s), tur biter.
Banshee'siz kayıp spin 0,9 s'de biter; banshee boşta saçını savurur.

**Wake girişi** (`fsTrigger`): 0,0 s üçüncü gümüş tarak oturur, üç tarak çınlar · 0,6 s banshee üç tarağı saçına takar (bonus giriş anı,
`art/k2/bonus-giris.png`) · 1,2 s fırtına dinip ay çıkar, gül pencere yanar "×1", giriş kartı "WAKE · 10 FREE SPINS" (kit kartı) · 3,0 s
dokununca ya da 4 s sonra kart kapanır.

**Bedava spin, banshee çıkışıyla** (`fsSpin` → `walk` → `reveal` → `ways` → `spinWin`): 0,0 s sayaç "6 LEFT" · 0,1 s `walk`: pencerede
duran banshee'ler bir sütun sola yürür (rozetler +1); 1. sütundaki banshee pencereden çıkar: kefeni gül pencereye doğru uçar, çarpanı ("×6")
güle çarpar, gül "×4 → ×10" (0,8 s, gül cam parçaları döner) · 1,0 s sütunlar akar, yeni banshee iner (çığlık, 0,5 s) · 1,8 s yollar,
toplam "× gül" ile çarpılır (gül sayısı tahtaya iner) · 2,6 s `spinWin`. Banshee'siz spin ~1,8 s.
**Yeniden tetik** (`retrigger`): üç tarak çınlar, "+5 SPINS" sayaca uçar, gül iki kez çarpar "×10 → ×20" (Last Keen'de ×3).

**Storm of Wails**: girişte gök şimşekle aydınlanır, gül "×4". Her spinde en az bir çığlık; 1. sütundan çıkacak banshee pencerenin sol
kenarına çarpıp geri döner (`walk.steps.bounced`, rüzgâr dönüşü 0,3 s), sağa yürür ve 6. sütundan çıkarken çarpanını güle verir.

**The Last Keen** (`fsTrigger` → `expand`): 0,0 s beş tarak çınlar, ekran kararır · 0,8 s kemer taşları ayrılır, her sütuna bir cam
eklenir (`expand`, 1,2 s), "86,436 WAYS" · 2,2 s üç banshee birden 4-5-6. sütuna çığlıkla iner · 3,5 s kart "THE LAST KEEN · 12 FREE SPINS ·
300× AT LEAST", gül "×10". Spinler bitip toplam 300×'in altındaysa (`overtime`): kart "ONE MORE KEEN", bir spin daha.

**One Scream** (100×): 0,0 s gül pencere döner ve seviyesine sıçrar (`roseJump`, "×25", 0,8 s) · 0,9 s sütunlar akar · 1,0 s iki banshee
birlikte çığlık atar, iki sütun wild · sonra taban Keen akışı; her kazanç gülle çarpılır.

**Mystery Omen** (300×, kart yok): 0,0 s 1. ve 2. sütunda gümüş tarak her zaman oturur · 0,9 s 3–6. sütunlar birer birer yavaş iner
(gerilim, cam gıcırtısı) · 3. tarak gelirse Wake, 4. Storm, 5. Last Keen; gelmezse banshee iç çeker. Sonra normal bonus akışı.

## 4. Maskot (banshee) durumları ve olaylar
Tek beden kesme kukla; omuzlar ve üst kollar yosun yeşili şal + kefenin geniş çan yenleriyle örtülü, ön kollar yenin **içinden** çıkar
(eklem riski, kural 18; K2-PUAN §d). Kafa tek parça; çığlık iki kafa dokusu (kapalı/çığlık) arasında kısa geçiş + ölçek.
| Durum | Ne zaman | Hareket |
|---|---|---|
| `idle` | boşta | süzülme (yukarı-aşağı), saç ve şal rüzgârda sürekli dalgalanır, ara sıra cama eğilip izleyiciye bakar |
| `spin` | spin başı | elleriyle kemeri okşar, cam ışığı yanar |
| `scream` | `reveal.landed` | başını geri atıp çığlık; ellerini cama bastırır; çığlık dalgası sütuna iner |
| `walk` | `walk` | elini yürüyen banshee'nin yönünde sürükler (sola süpürme) |
| `absorb` | `walk.steps.rose > 0` | gül pencereye bakar, ellerini kaldırıp kefeni çeker |
| `anticipate` | 2 BONUS görününce | pencereye eğilir, gözleri kalan sütunlarda |
| `react_small` / `react_big` | kazanç < 10× / ≥ 10× | baş eğer / iki kolu açıp uzun çığlık, saç patlar |
| `bonus` | `fsTrigger` | tarakları saçına takar |
| `expand` | `expand` | kemer taşlarını iki eliyle ayırır |
| `sad` | kayıp bonus sonu | iç çeker, başını öne eğer |

## 5. İlk 30 saniyede oyuncu ne görür
Normal hızda ~2,5 s/spin (+ banshee'li spinlerde yeniden dönüşler) → ~10–11 spin. Taban isabeti ~%44 (30 saniyede ~4–5 kazanç). İmza olay
(açılış spininde banshee iner ve yürür) spinlerin ~%9,6'sı (her ~10,4 spinde bir): 11 spinde en az bir kez görme olasılığı ~%67
(1 − 0,904¹¹). Banshee'li spin ortalama ~3,3 yeniden dönüş sürer, yani olay görüldüğünde ekranın büyük parçasını kaplar. Bonus tabanda ~1/410
spin: ilk 30 saniyede beklenmez; gül pencere boşta yalnız yavaşça döner (durumsuz model: dolmaz). Arka planda sürekli hareket: bulut, dalga,
şimşek, mum alevi, saç.

## 6. Ses olayları (Aşama B üretir; her sık sese 3–5 çekim)
| Olay | Ses |
|---|---|
| `spin` | rüzgâr esintisi + cam şıngırtısı |
| sütun iner | cam şeridinin oturması, sütun başına farklı perde (6 çekim) |
| `reveal.landed` | **çığlık** (kısa, havalı; 4 kHz üstü enerji ölçülür, kural 8) + cam çatlaması |
| BONUS oturur | gümüş tarak çınlaması (1., 2., 3. için yükselen perde) |
| anticipate | uğuldayan rüzgâr + derin gerilim |
| `ways` | cam çanı "ting" (yol sayısına göre katlı) |
| `spinWin` | para sayma döngüsü (değişen parçalar), bitişte çan |
| `walk` | kefen hışırtısı + adım başına yükselen perde (×3, ×4…) |
| çıkış → gül | fısıltılı "whoosh" + gül pencerede cam döndürme sesi |
| `retrigger` | üç tarak + gül çarpması (iki vuruş) |
| `fsTrigger` / `expand` | giriş fanfarı (İrlanda keman/kaval, minör) / taş sürtünmesi + açılan kemer |
| `roseJump` | gül pencerenin dönüp kilitlenmesi |
| banshee | iç çekme, mırıldanma, kahkaha yok (kelimesiz) |
| müzik | taban: yavaş, rüzgâr ve uzak keman; bonus: hızlı, bodhrán davulu |
Çakışma (kural 28): çığlık çalarken müzik kısılır (duck), aynı anda iki çığlık çalmaz (One Scream'de ikinci 0,15 s geç, farklı çekim).

## 7. Modlar ve matematik (sayılar yalnız `math/report.json` / `verify.js`)
| Mod | Ad | Fiyat | RTP | İsabet | Std (× bahis) | Maks. 25.000× sıklığı | P(≥5.000×) | P(≥10.000×) |
|---|---|---:|---:|---:|---:|---|---:|---:|
| `base` | Base game | 1× | %96,220 | 1/2,26 | 33,22 | 1/3,27 M | %0,0006 | %0,0002 |
| `omen` | Omen (ante) | 3× | %96,220 | 1/2,22 | 61,27 | 1/1,12 M | %0,0018 | %0,0005 |
| `scream` | One Scream (tek spin) | 100× | %96,220 | 1/1 | 422,6 | 1/27,5 k | %0,110 | %0,028 |
| `wake` | Wake (normal) | 100× | %96,220 | 1/1,00 | 191,7 | 1/7,98 M | %0,0076 | %0,0010 |
| `storm` | Storm of Wails (süper) | 300× | %96,220 | 1/1 | 382,9 | 1/3,52 M | %0,052 | %0,0024 |
| `mystery` | Mystery Omen | 300× | %96,220 | 1/1,17 | 881,6 | 1/4.106 | %0,475 | %0,124 |

Tabanda bonus ~1/411 spin (Wake 1/450 · Storm 1/7.007 · Last Keen 1/10.040). Gizli The Last Keen satılmaz: ortalama ~1.980×, en az 300×,
p10 643× (Mystery). İmza olay The Keen tabanda %9,56 (1/10,5). Ayrıntı `math/DURUM.md`. `publish/` 285 MB.

## 8. Aşama B'ye yapılacaklar
1. `kit-kur` (AW kiti; şablonun `game/ui-buns`'ı kalkar), bar AW kiti, değiştirmeden.
2. Görsel: oyun tahtası `art/gen/k2_dizilim.py` düzeniyle kodla dizilir (kare 80 px, 5-6-6-6-6-5); kemer çerçevesi, banshee kuklası, gül
   pencere, arka plan ayrı sayfalar. Sütun boyu Keen wild dokusu (yüz üstte, saç/kefen aşağı akar) + çarpan rozeti. BROOCH halkası daha açık
   gümüş. Kapak: arka plan daha parlak (ay + turkuaz deniz + leylak bulut), ön plan `fg-3x4.png` / `fg-16x9.png` ayrı, başlıksız.
3. Banshee kuklası: kesme parça, pivotlar yenin içinde; tam boy eklem denetimi (kol kalkarken omuz açılmaz), kafa tek parça.
4. Sahne: bulut, dalga, şimşek, mum alevi, saç/şal sürekli; walk geçişi (0,4 s soluk iz, kitapta yok); gül pencere emme animasyonu.
5. Ses (yukarıdaki liste), kurallar sayfası (yol kuralı, banshee çarpanlarının toplanması, gül, sekme, 300× tabanı, 200 ek spin kuralı),
   replay kartı altı satır.
6. `node studio-kit/orkestra/araclar/mystery-taban.js publish 300` yeniden (motor değişirse).
