# Tarantula Overture (AW44) — tasarım (Aşama A, 4 Aralık 2026)

Kaynak konsept: `orkestra/k1-4aralik/K1-SLOT.md` §8 AW44-A. Kurallar tek kaynak `engine.js` (başındaki yorum), olaylar `math/OLAYLAR.md`,
sayılar yalnız `math/report.json`. Her "karar: ajan" maddesinin gerekçesi `SEF-NOTLARI.md`'de.

## 1. Tek cümlelik fikir
Tahta, terk edilmiş operanın sahne ağzına gerilmiş dev örümcek ağıdır; örümcek kraliçe (belden yukarısı opera divası, aşağısı tarantula)
sekiz bacağıyla proscenium çerçevesinin kenarlarını tutar, ipek ipi arp teli gibi çekip ağı titretir; ipeklerin kesiştiği düğümlerdeki çiy
damlaları soldan uzanan ipek yolunun çarpanıdır. Maskot tahtanın **üstünde ve ona yapışık** (kemerin tepesinde gövde, bacak uçları çerçevede).

## 2. Tahta ve semboller
- **7 sütun × 6 satır** = 42 hücre, hücre kutusu yok: hücreler ağın ipek telleriyle ayrılır. 30 iç düğüm (5 × 6) damla yeri.
- Arka plan: çökmüş opera salonu, loca katları, kırık avize; mor (sol) + kırmızı (sağ) sahne ışığı, bordo kadife perde, altın kemer.
  Soluk yeşil / hayalet tonu yok (Banshee AW42'den ayrışma).

| Kimlik | Sembol | Renk / siluet | Kod dizilimi |
|---|---|---|---|
| L1 | 10 | safir mavi mücevher harf, ince ipek sargı | `art/k2/sym/L1.png` |
| L2 | J | topaz turuncu | `sym/L2.png` |
| L3 | Q | ametist mor | `sym/L3.png` |
| L4 | K | yakut kırmızı | `sym/L4.png` |
| L5 | A | altın | `sym/L5.png` |
| H5 | GLASSES | fildişi-altın lorgnette (sahne dürbünü) | `sym/H5.png` |
| H4 | ROSE | kırmızı gül, ipek kurdele | `sym/H4.png` |
| H3 | VIAL | kalp biçimli zehir şişesi, doygun zümrüt sıvı, altın kurukafa tıpa | `sym/H3.png` |
| H2 | MASK | magenta opera maskesi | `sym/H2.png` |
| H1 | CHANDELIER | kristal avize (en değerli) | `sym/H1.png` |
| W | WILD | ağ madalyonu, ortasında tarantula, "WILD" kurdelesi; yalnız 2–7. sütun | `sym/W.png` |
| S | COCOON | ipek koza, içinde kırmızı kalp ışığı, "BONUS" kurdelesi; sütun başına ≤ 1, ödemez | `sym/S.png` |
| — | DROP / DROP_RED / DROP_VIOLET | çiy damlaları (K2 dizilimi: ×2–×3 berrak, ×5 mor, ×10 ve üstü kırmızı); hücrede değil düğümde | `sym/DROP*.png` |
| — | QUEEN_DROP | kemerin ortasında taçlı kırmızı damla kolye (bonus çarpanı sayacı) | `sym/QUEEN_DROP.png` |

**Ödeme kuralı, ipek yolu:** 1. sütunda görünen bir sembol, aynı sembol ya da WILD taşıyan komşu hücrelerden (yukarı, aşağı, sol, sağ) bir yol
örer; yol vardığı en uzak sütuna göre öder. Sembol başına tek yol (1. sütundaki bütün hücreleri birlikte). Farklı sembollerin yolları toplanır.
Opening Night'ta aynı kural 7. sütundan sola da okunur.

**Ödeme tablosu (× bahis, yolun vardığı sütun):**

| Sembol | 4 | 5 | 6 | 7 |
|---|---:|---:|---:|---:|
| 10, J | 0,10 | 0,25 | 0,60 | 2 |
| Q, K | 0,15 | 0,30 | 0,75 | 2,5 |
| A | 0,20 | 0,40 | 1 | 3 |
| GLASSES | 0,25 | 0,50 | 1,25 | 4 |
| ROSE | 0,30 | 0,60 | 1,50 | 6 |
| VIAL | 0,40 | 0,80 | 2 | 8 |
| MASK | 0,50 | 1 | 2,50 | 12 |
| CHANDELIER | 0,75 | 1,50 | 4 | 25 |

Küçük taban × büyük çarpan (ürün kuralı): taban yolları küçük, kazancı damlalar yapar.

**Çiy damlaları:** damla, düğümün çevresindeki 4 hücreden en az 2'si yolun üstündeyse o yola katılır.
- **Taban: Pluck (imza olay).** Spinlerin bir kısmında kraliçe ipi çeker, 1–3 damla düşer (×2 … ×100). Katılan damlalar **o yolun** kazancını
  çarpar (×10 × ×25 = ×250). Yola katılmayan damla bir şey yapmaz (yakın geçiş = gerilim).
- **Bonus: Kraliçe Damlası.** Kemerin ortasında tek büyük sayaç; perdenin başlangıç değeriyle yanar, **hiç sıfırlanmaz**. Kazanan yola katılan
  her damla önce ona eklenir, sonra spinin bütün yolları × Kraliçe Damlası öder. Her bonusta büyüyen şey budur (+ yeniden tetikleme, yapışkan/
  büyüyen damlalar).

## 3. Modlar ve bonuslar (bkz. `math/report.json`; sayılar §8'de)
| Mod (kimlik) | Ad | Fiyat | Ne |
|---|---|---:|---|
| `base` | Base game | 1× | 3 koza → Duet, 4 → Black Opera, 5+ → Opening Night |
| `ante` | Silk Thread | 3× | aynı oyun, koza sıklığı yüksek |
| `bite` | One Bite | 100× | tek spin: kraliçe bütün ağı çeker (5–7 damla), Kraliçe Damlası ×20'den, her zaman en az bir yol |
| `aria` | Aria (Three Acts) | 100× | 15 spin, Kraliçe ×1'den, çok sayıda küçük damla; en yumuşak |
| `duet` | Duet (Three Acts) | 100× | 10 spin, Kraliçe ×2'den, orta damlalar; doğal tetiklemenin ve Mystery normal sonucunun perdesi |
| `finale` | Finale (Three Acts) | 100× | 6 spin, Kraliçe ×5'ten, az ama iri ve yapışkan damlalar; en sert |
| `black` | Black Opera | 300× | 10 spin, Kraliçe ×5'ten, damlalar yapışkan ve her spin taban değeri kadar büyür |
| `mystery` | Mystery Cocoon | 300× | tek spin, 1–2. sütunda birer koza; 3–7. sütunlar sonucu söyler: 2 koza boş / 3 Duet / 4 Black Opera / 5 Opening Night (25/33/34/8) |
| — | Opening Night (gizli) | satılmaz | 12 spin, Kraliçe ×10'dan, yapışkan + büyüyen damla, yollar iki yönden öder, en az 300× |

Bedava spinde 3+ koza: +5 spin (en çok 30). Maks. kazanç 25.000×, tur orada biter. Her tur doğal turdur (durumsuz).

**Ek bonus: Three Acts (tür 4a, turdan önce seçim).** Alım menüsünde aynı fiyatla üç kart (Aria / Duet / Finale), her biri ayrı mod ve ayrı
lookup tablosu. Ortalama aynı (fiyat × %96,2), oynaklık farklı. Tur içinde seçim ekranı yok. Kartlar `etiket` rozetiyle ayrılır
(öneri: Aria "15 SPINS · SOFT", Duet "10 SPINS", Finale "6 SPINS · WILD RIDE").

### 3a. Bonus girişi, saniye saniye (Duet, doğal tetikleme)
| sn | Ekranda | Ses olayı |
|---|---|---|
| 0,0 | 3. koza iner; üç koza kalp ışığıyla atar, ağ titrer | `cocoon_land_3` |
| 0,6 | kraliçe ipi bırakır, iki elini göğsüne götürür (anticipate) | `queen_inhale` |
| 1,2 | sahne kararır; mor ve kırmızı spotlar kozalara döner, kozalar yırtılır, ipek tüyleri | `cocoon_burst` |
| 2,0 | bordo perde kapanır ve hemen açılır (geçiş) | `curtain_swish` |
| 2,8 | kraliçe ağın ortasında kollarını açar (kollar kabarık kol başının altından), tiz nota; damlalar ipeklerden dökülür, avize yanar | `diva_high_note` |
| 3,6 | "DUET · 10 FREE SPINS" afişi ipek iplerle iner; Kraliçe Damlası ×2 yanar | `playbill_drop` |
| 4,5 | afiş yukarı çekilir, ilk bedava spin | `fs_music_start` |

### 3b. Bedava spin, saniye saniye (bir spin)
| sn | Ekranda | Olay |
|---|---|---|
| 0,0 | sayaç (`fsSpin`), sütunlar soldan iner; yapışkan damlalar yerinde parlar | `fsSpin`, `reveal` |
| 0,9 | yeni damlalar ağdan süzülüp düğümlere oturur | `reveal.drops new` |
| 1,2 | kazanan yol: ipek 1. sütundan hücre hücre parlar (yol başına ~0,5 sn), katılan damla titrer | `paths` |
| 1,8 | katılan damlalar yay çizerek Kraliçe Damlası'na uçar, sayaç tıkır tıkır büyür (×2 → ×7) | `collect` |
| 2,4 | yol toplamı × Kraliçe = spin kazancı sayar | `spinWin` |
| 2,9 | (Black Opera / Opening Night) kalan damlalar şişer, değerleri büyür | `grow` |
| — | 3+ koza: "+5 SPINS" ipek şerit | `retrigger` |

### 3c. Ek bonus anı: Three Acts
Alım menüsünde üç kart, her birinin üstünde afiş amblemi (`art/k2/three-acts-ani.png` kaynak): Aria = çok küçük damla yağmuru, Duet = iki damla,
Finale = üç dev kırmızı damla. Kart seçilince (alımın kendisi):
| sn | Ekranda |
|---|---|
| 0,0 | kraliçe yukarıdan ipeğe asılı baş aşağı iner, seçilen afişi tutar |
| 0,8 | afiş açılır ("ARIA · 15 SPINS" vb.), diğer iki afiş karanlıkta kalır |
| 1,5 | açılış spini: 3 koza düşer (alınan perde garantili) |
| 2,5 | §3a'daki giriş (perde, tiz nota, Kraliçe Damlası başlangıç değeri: Aria ×1, Duet ×2, Finale ×5) |
Finale'de yapışkan damlalar ağda kalır ve spin spin birikir (oyuncu "son perde" gerilimini görür).

### 3d. Opening Night (gizli) farkı
Sahne ışıkları tam yanar, avize kalkar, perde tamamen açılır; ipek yolları **iki yönden** örülür (sağdan da). Toplam 300×'in altındaysa
"ENCORE" yazısıyla bir spin daha (`overtime`). Bitişte ayakta alkış (büyük kazanç kartı).

### 3e. One Bite
Kraliçe tek elle bütün ağı çeker, 5–7 damla birden düşer, Kraliçe Damlası ×20 yanar, tek spin; en az bir yol her zaman kazanır.

### 3f. Mystery Cocoon (kartsız)
1. ve 2. sütunda birer koza her zaman; 3–7. sütunlar tek tek iner, her yeni koza ağı titretir. Sonucu yalnız koza sayısı söyler (kart, rulet,
ortada kazanç levhası yok).

## 4. Maskot: örümcek kraliçe
Kurulum (kural 18): gövde kemerin üstünde; sekiz bacak çerçevenin **arkasından** tutar, yalnız uçlar görünür; kalkık kollar kabarık dantel
kol başlarının altından çıkar. Mesh bükme yok; parçalar kostüm kenarlarının altında.

| Durum | Ne yapar | Olay |
|---|---|---|
| idle | hafif nefes, parmakları ipek ipinde, bacak uçları ritimle tıkırdar | boşta |
| spin | ipi geri çeker, sütunlar inerken bırakır | spin başı |
| pluck (imza) | ipi arp gibi çeker, ağ dalgalanır, damlalar düşer | `reveal.pluck` (~%12 spin) |
| anticipate | 2 koza varken öne eğilir, altı gözü kızarır | 2 koza + iniş |
| react_small | başıyla selam, yelpaze gibi el hareketi | küçük kazanç |
| react_big | kollarını açıp tiz nota (bonus girişiyle aynı poz) | ≥ 20× |
| sad | omuz silker, ipe geri döner | 10 kayıp spin üst üste |
| bonus | baş aşağı sarkıp afiş sunar / damla toplar | `fsTrigger`, `collect` |

## 5. İlk 30 saniye
Oyuncu ilk 30 saniyede (~10 spin) en az bir **Pluck** görür (spinlerin ~%12'si; report.json `signatureEvent`): kraliçe ipi çeker, damla düşer;
bir ipek yolu 1. sütundan parlar. Damla yola katılırsa yol kazancı katlanır (×10 gibi) ve rakam büyük punto sayar.

## 6. Ses olayları listesi (Aşama B üretir; bu aşamada ses yok)
Müzik: taban "boş operada org + yaylı ostinato" döngüsü; bonus "diva aryası, vokal yok ya da sözsüz vokal"; Opening Night tam orkestra.
Olaylar: `reel_land` (ipek gerilme), `wild_land` (örümcek tıkırtısı), `cocoon_land_1/2/3` (kalp atışı, artan), `anticipate_loop`,
`pluck` (arp teli + ağ titremesi), `drop_land` (cam damla), `path_glow` (ipek ışıltısı, yol uzadıkça perde yükselir), `drop_join`,
`win_small/medium/big`, `queen_inhale`, `diva_high_note`, `cocoon_burst`, `curtain_swish`, `playbill_drop`, `collect_fly`, `queen_tick`,
`grow`, `retrigger`, `encore`, `fs_end_applause`, `mystery_cocoon_drop`.

## 7. Aşama B'ye yapılacaklar
1. `game/oyun.js`, sahne, kit kurulumu (`kits/tools/kit-kur.js --tam`); motor `game/engine.js` = `engine.js` bayt bayt.
2. **Alım menüsü 7 kart** (Silk Thread ayrı anahtar + One Bite, Aria, Duet, Finale, Black Opera, Mystery): ui-core 0.4.0 alım düzeninin 7 kartı
   popout ve dar ekranda sığdırdığını ölç (`ui-olcum`, alim4 benzeri test); Three Acts kartlarında `etiket` rozeti.
3. Damla ve Kraliçe Damlası düğüm koordinatları: düğüm `[i, j]` = satır i'nin üst kenarı × sütun j'nin sol kenarı.
4. İpek yolu çizimi (hücre hücre ışık), `collect` uçuşu, `grow` şişmesi; yakın geçen damla titremesi.
5. Kapak: parlak arka plan katmanı ayrı üret (taslakta zemin koyu), `fg-3x4` / `fg-16x9`; kapak-tiklanma kuralları; yaka biraz kapalı
   kesilebilir (öneri). Banshee'den ayrışma: soluk yeşil yok.
6. Maskot kukla: sekiz bacak yalnız uçlar, `eklem-denetim`; kraliçe tam boy oyunda kontrol (Badger dersi).
7. CHANDELIER sembolünü 60 px'te güçlendir (kristaller iri).
8. Ses: §6 listesi, `ses-cakisma`; müzik bonus/taban geçişi.
9. Arka plan K2'den daha bulanık (loca ayrıntısı tahtayla yarışmasın).
10. Kurallar ekranı: ipek yolu çizimli örnek, damla katılma kuralı (2/4 hücre), Opening Night'ın 300× tabanı ve iki yön, Three Acts farkı,
    doğal tetikleme ve Mystery'de perdenin Duet olduğu.

## 8. Ölçülen matematik
`math/report.json`'dan; bkz. SEF-NOTLARI.md §Matematik.
