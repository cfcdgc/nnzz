# Porcelain Panic: sanat manifestosu (ART-MANIFEST)

Sanat ajanı, 1–2 Aralık 2026 gecesi. Bütün görseller K2 stil karesinden (`art/raw/k2-stil.jpg`) referansla `gpt-image-2.6-sunburst` ile üretildi,
`art/build.py` bağlı bileşenlere göre kesti (düz sütun kesimi yok). Yeniden kurmak: `cd art && python build.py cut && python build.py strips &&
python assemble.py && python mock.py && python checksheet.py && python manifest.py`. Ham sayfalar `art/raw/`, istemler `art/prompts/`.

**Toplam:** 99 dosya, 3.97 MB (`game/assets/art/`, `rig/` hariç). Koordinatlar dosyanın kendi pikselidir (sol üst 0,0).
"Sahne boyu" önerisi 1280×720 sahne içindir (kontrol montajında kullanılan ölçek); birleştirme ajanı değiştirebilir.

> `game/assets/art/rig/` (kafalardan ayrılmış çan + `zil.json`) bu ajanın değil, birleştirme ajanının; manifest onu kapsamaz, dokunulmadı.

## Kontrol resimleri (`art/qa/`)
- `montage-bull.png` / `montage-bull-small.jpg`: kesme parçalardan kodsuz (PIL) birleştirilmiş boğa, 5 kafa ile; sarı halkalar eklem noktaları. Sağ alt: sahne boyunda (380 px).
- `mock-scene-teacups.jpg`, `mock-scene-imperial.jpg`, `mock-throne.jpg`: önerilen ölçeklerle kurulmuş sahne denemesi (duvar + zemin + raf + eşya + avize + kemer + boğa + teyze + ön plan; taht + Ming).
- `check-all.jpg`: kesilen her sprite kontrast zeminde (yeşil/mor), adıyla. `check-strips.jpg`: her şerit iki kez yan yana (dikiş kontrolü).
- `shelf-grid.jpg`, `arch-grid.jpg`: raf yüzeyi ve kemer tabelası ölçümü için ızgara. `rig.json`: boğa kuklası (aşağıdaki tablo bundan).

## A. Boğa kuklası (`bull/`): sağa bakar

Gövde uzayı: `bull-body` sol üstü = (0,0); toynak tabanı y = 700. `pos` = parçanın sol üstü gövde uzayında, `pivot` = parçanın kendi pikselinde dönme noktası.
Çizim sırası (arkadan öne): bull-leg-far-hind → bull-leg-far-front → bull-tail → bull-leg-near-hind → bull-leg-near-front → bull-body → kafa (beşinden biri).
**Bütün bacaklar gövdenin ARKASINDA** çizilir; üst uçları gövde siluetinin altında kalır, eklem görünmez. Kafa en önde, boyun kütüğünü örter.
Koşu: bacaklar `pivot` çevresinde ±25–35° salınır (çapraz çiftler: yakın ön + uzak arka / uzak ön + yakın arka), gövde dikeyde 6–10 px zıplar,
kafa pivot çevresinde ±4° sallanır, kuyruk pivot çevresinde ±15° savrulur. Gövde bükülmez/esnetilmez (ders: ağ bükme yok).

| Parça | Dosya boyu (px) | pos (gövde uzayı) | pivot (parça px) |
|---|---|---|---|
| `bull/bull-head-determined.webp` | 506×493 | 720, -60 | 60, 260 |
| `bull/bull-head-dazed.webp` | 489×488 | 720, -55 | 60, 255 |
| `bull/bull-head-joy.webp` | 480×517 | 720, -84 | 60, 284 |
| `bull/bull-head-furious.webp` | 647×524 | 720, -91 | 60, 291 |
| `bull/bull-head-steam.webp` | 561×493 | 720, -60 | 60, 260 |
| `bull/bull-leg-far-hind.webp` | 225×443 | 143, 257 | 112, 105 |
| `bull/bull-leg-far-front.webp` | 170×436 | 555, 264 | 85, 105 |
| `bull/bull-tail.webp` | 369×211 | -212, 90 | 349, 32 |
| `bull/bull-leg-near-hind.webp` | 236×452 | 67, 248 | 118, 105 |
| `bull/bull-leg-near-front.webp` | 175×442 | 488, 258 | 87, 105 |
| `bull/bull-body.webp` | 812×486 | 0, 0 | 406, 300 |

Kafalar sol-alt köşeden hizalı (her kafanın kendi `pos`u var), böylece kafa takası zıplamaz. Önerilen sahne ölçeği ×0,33: boğa kuyrukla ~375 px geniş, ~250 px yüksek.

## A2. Boğa tek parça pozları

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `bull/bull-pose-dazed.webp` | 556×514 | 52 | Tek parça poz: yerde oturmuş sersem, başında yıldız halkası (duruş sonu) | sağa | taban ortası (272, 510) | ~185 yük. (×0,33) |
| `bull/bull-pose-slip.webp` | 509×576 | 57 | Tek parça poz: muz kabuğunda kayma (kabuk ayağın altında, resmin parçası) | sağa | merkez (254, 288) | ~190 yük. (×0,33) |
| `bull/bull-pose-victory.webp` | 442×622 | 55 | Tek parça poz: arka ayakları üstünde zafer, kafa geride, buhar (taht) | sağa | taban ortası (226, 618) | ~205 yük. (×0,33) |

## A3. Tek parça dörtnala döngüsü ve hareket pozları (`bull-gallop/`): K2 boğasından, sağa bakar

Kesme parçalı kuklaya (A) seçenek: K2 içindeki hücum eden boğanın kırpıntısı referans verilerek tek sayfada üretildi (6 kare 3×2, sonra 3 poz ayrı sayfada).
Bütün kareler **aynı tuvalde** (döngü 570×322, pozlar 548×344), **aynı ölçekte** (pozlar alanla eşlendi: ×0,901), toynak tabanı **tuvalin alt kenarından 8 px yukarıda**,
yatayda baş+sırt (üst %45) ağırlık merkezine göre hizalı: kareler arası yalnız bacaklar, gövde eğimi, kulak ve kuyruk değişir.
**Kare sırası:** gallop-1 → 2 → 3 → 4 → 5 → 6 → (1). **Önerilen hız:** 12 kare/sn (calm/angry), 15–16 kare/sn (raging, Stampede, hızlı mod); 12 kare/sn altına inme.
Kod: kare 4 (uçuş) sırasında boğayı 6–10 px yukarı kaldırmak dörtnala hissini artırır; kafa kareler arasında birkaç px iner çıkar (doğal başlık sallanması).
Geçişler: koşu başı `bull-paw` (0,4–0,6 sn, hafif ileri geri sallama) → döngü; kırık tabak `bull-brake` (kayarak 0,3 sn) → döngü; raf `bull-headbutt` (çarpma anında 2–4 kare boyunca) → döngü.
Kontrol şeridi: `qa/gallop-strip.jpg` (6 kare + bütün karelerin üst üste soluk görüntüsü + 3 poz, kontrast zeminde).

## A3 dosyaları

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `bull-gallop/bull-brake.webp` | 548×344 | 39 | Fren / kayma (kırık tabak ×0,5): ön bacaklar kilitli, arka çökmüş, şaşkın | sağa | yer çizgisi y=336 (tuval 548×344), x hizası ortak | ×0,8 |
| `bull-gallop/bull-headbutt.webp` | 548×344 | 40 | Kafa atma (raf kırarken): gövde öne atılmış, boynuzlar önde, büyük buhar | sağa | yer çizgisi y=336 (tuval 548×344), x hizası ortak | ×0,8 |
| `bull-gallop/bull-paw.webp` | 548×344 | 41 | Hücum öncesi toprak eşeleme (koşu başı): kafa eğik, buhar | sağa | yer çizgisi y=336 (tuval 548×344), x hizası ortak | ×0,8 |
| `bull-gallop/gallop-1.webp` | 570×322 | 29 | Dörtnala karesi 1/6: toplanma: dört bacak gövde altında | sağa | yer çizgisi y=314 (tuval 570×322), x hizası ortak | ×0,8 (boğa ~240 yük.) |
| `bull-gallop/gallop-2.webp` | 570×322 | 31 | Dörtnala karesi 2/6: itiş: arka bacaklar iter, ön bacaklar kalkar | sağa | yer çizgisi y=314 (tuval 570×322), x hizası ortak | ×0,8 (boğa ~240 yük.) |
| `bull-gallop/gallop-3.webp` | 570×322 | 33 | Dörtnala karesi 3/6: uzanma: ön ileri, arka geri, gövde uzun | sağa | yer çizgisi y=314 (tuval 570×322), x hizası ortak | ×0,8 (boğa ~240 yük.) |
| `bull-gallop/gallop-4.webp` | 570×322 | 28 | Dörtnala karesi 4/6: uçuş: toynaklar yerden kesik, bacaklar toplu | sağa | yer çizgisi y=314 (tuval 570×322), x hizası ortak | ×0,8 (boğa ~240 yük.) |
| `bull-gallop/gallop-5.webp` | 570×322 | 32 | Dörtnala karesi 5/6: ön iniş: bir ön toynak yere vurur | sağa | yer çizgisi y=314 (tuval 570×322), x hizası ortak | ×0,8 (boğa ~240 yük.) |
| `bull-gallop/gallop-6.webp` | 570×322 | 32 | Dörtnala karesi 6/6: toparlanma: ön bacaklar iter, arka bacaklar altına gelir, kuyruk havada | sağa | yer çizgisi y=314 (tuval 570×322), x hizası ortak | ×0,8 (boğa ~240 yük.) |

## B. Teyze (`aunt/`): sola, boğaya bakar

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `aunt/aunt-block.webp` | 362×532 | 51 | Teyze yolu keser: süpürge başın üstünde, bağırır | sola | taban ortası (180, 528) | ~265 yük. (×0,5) |
| `aunt/aunt-flung.webp` | 435×532 | 79 | Teyze savrulur (boğa geçti): havada döner, gözlük kaymış; komik | sola | merkez (217, 266) | ~265 yük. (×0,5) |
| `aunt/aunt-idle.webp` | 313×412 | 40 | Teyze boşta: hafif süpürür, huysuz | sola | taban ortası (138, 407) | ~205 yük. (×0,5) |
| `aunt/aunt-stop.webp` | 369×412 | 47 | Teyze durdurur: süpürge dik yere dikili, eli belde, sert bakış | sola | taban ortası (184, 408) | ~205 yük. (×0,5) |

## C. Dünya (`world/`)

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `world/arch-imperial.webp` | 683×900 | 166 | Bölüm kemeri: Imperial Hall girişi (ay kapısı, ejderhalı); tabela boş | cephe | taban ortası (338, 896); boş açıklık x 180–500, tepe y 317; boş tabela kutusu 185,130–500,220 | yük. ~560 (×0,62) |
| `world/arch-plates.webp` | 655×900 | 139 | Bölüm kemeri: Plates girişi; tabela boş | cephe | taban ortası (326, 896); boş açıklık x 164–492, tepe y 293; boş tabela kutusu 105,115–535,215 | yük. ~560 (×0,62) |
| `world/arch-teacups.webp` | 661×900 | 116 | Bölüm kemeri: Teacups girişi; tabela boş (yazı kodla) | cephe | taban ortası (329, 896); boş açıklık x 166–496, tepe y 286; boş tabela kutusu 125,105–535,200 | yük. ~560 (×0,62) |
| `world/arch-vases.webp` | 651×900 | 144 | Bölüm kemeri: Vases girişi; tabela boş (koyu, yazı açık renk) | cephe | taban ortası (320, 896); boş açıklık x 174–469, tepe y 336; boş tabela kutusu 180,150–480,250 | yük. ~560 (×0,62) |
| `world/cabinet-imperial.webp` | 399×595 | 42 | Raf birimi, Imperial: kırmızı-altın vitrin, 2 açık bölme, boş | cephe | taban ortası (200, 591); bölme tabanları y≈317 ve 477 (x 72–332) | yük. ~370 (×0,62) |
| `world/fg-case.webp` | 208×520 | 13 | Ön plan, bulanık: cam vitrin köşesi | cephe | taban ortası (102, 519) | ~520 yük. (×1,0), paralaks ~1,3 |
| `world/fg-flowers.webp` | 299×520 | 25 | Ön plan, bulanık: çiçekli yer vazosu | cephe | taban ortası (144, 519) | ~520 yük. (×1,0), paralaks ~1,3 |
| `world/fg-palm.webp` | 364×520 | 33 | Ön plan, bulanık: saksıda palmiye | cephe | taban ortası (177, 519) | ~520 yük. (×1,0), paralaks ~1,3 |
| `world/floor.jpg` | 2048×345 | 148 | Zemin şeridi: damalı mermer, 24 karo/2048 px, 8 sıra (uzak sıra üstte, koyu); eğik kesme ile döşenir | üstten eğik | yatay döşenir, sol=sağ dikişsiz | yük. 310 (×0,9), üst kenar y≈440 |
| `world/pedestal-vases.webp` | 354×397 | 31 | Raf birimi, Vases: 3 yükseklikte kaide, boş | cephe | taban ortası (176, 393); kaide üstleri: sol (66, 73), orta (179, 6), sağ (290, 139) | yük. ~245 (×0,62) |
| `world/rack-plates.webp` | 363×555 | 48 | Raf birimi, Plates: 2 kat oluklu tabak askısı, boş | cephe | taban ortası (180, 551); tabak rayları y≈263 ve 417 (x 50–315); tabaklar dik durur | yük. ~345 (×0,62) |
| `world/shelf-teacups.webp` | 378×562 | 39 | Raf birimi, Teacups: 3 açık raf, boş | cephe | taban ortası (188, 558); raf üst yüzeyleri y≈230, 347, 459 (iç genişlik x 60–320); eşyanın alt ortası bu çizgilere oturur | yük. ~350 (×0,62), alt = y≈470 |
| `world/throne-room.webp` | 1536×864 | 245 | Taht odası son parçası (kendi zemini ve duvarı var); sol 160 px saydamlaşır, imparatorluk şeridinin üstüne biner | cephe | Ming kaidesinin üst ortası (768, 606) | yük. 720 (×0,833) |
| `world/wall-imperial.jpg` | 866×768 | 133 | Duvar şeridi, Imperial Hall (kırmızı lake + altın ejderha, siyah-altın lambri) | cephe | yatay döşenir, sol=sağ dikişsiz | yük. 476 (×0,62), y=0 |
| `world/wall-plates.jpg` | 1154×768 | 196 | Duvar şeridi, Plates (krem + kobalt delft deseni, beyaz lambri) | cephe | yatay döşenir, sol=sağ dikişsiz | yük. 476 (×0,62), y=0 |
| `world/wall-teacups.jpg` | 1280×768 | 164 | Duvar şeridi, Teacups (zümrüt + altın damask, bal rengi ahşap lambri) | cephe | yatay döşenir, sol=sağ dikişsiz | yük. 476 (×0,62), y=0 |
| `world/wall-vases.jpg` | 1230×768 | 161 | Duvar şeridi, Vases (koyu yeşil + kobalt chinoiserie, ceviz lambri) | cephe | yatay döşenir, sol=sağ dikişsiz | yük. 476 (×0,62), y=0 |

## C2. Raftaki porselen eşyalar (`items/`), her biri ayrı sprite, kırılınca kodla parçalanır

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `items/item-bottlevase.webp` | 155×316 | 20 | İnce uzun boyunlu vazo (Vases) | cephe | taban ortası (77, 313) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-creamer.webp` | 192×171 | 14 | Sütlük (Teacups) | cephe | taban ortası (78, 168) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-gingerjar.webp` | 230×259 | 25 | Kapaklı küp (Vases) | cephe | taban ortası (115, 256) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-gourdvase.webp` | 183×300 | 23 | Su kabağı vazo (Vases) | cephe | taban ortası (91, 297) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-imperial-vase.webp` | 202×332 | 32 | Kırmızı-altın ejderhalı vazo (Imperial) | cephe | taban ortası (99, 329) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-incense.webp` | 257×300 | 36 | Kobalt-altın üç ayaklı buhurdan (Imperial) | cephe | taban ortası (126, 297) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-lion.webp` | 253×286 | 30 | Beyaz-altın bekçi aslan biblosu (Imperial) | cephe | taban ortası (123, 283) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-plate.webp` | 223×230 | 22 | Dik duran süs tabağı (Plates; askıya) | cephe | taban ortası (110, 227) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-platestack.webp` | 212×158 | 16 | 5 tabaklık yığın (Plates) | cephe | taban ortası (104, 155) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-platter.webp` | 291×199 | 20 | Oval servis tabağı, dik (Plates) | cephe | taban ortası (145, 196) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-sugarbowl.webp` | 243×192 | 18 | Kapaklı şekerlik (Teacups) | cephe | taban ortası (121, 189) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-teacup.webp` | 198×138 | 14 | Fincan + tabak (Teacups) | cephe | taban ortası (90, 135) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-teapot.webp` | 314×236 | 25 | Demlik, ağzı sağda (Teacups) | cephe | taban ortası (146, 233) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-templejar.webp` | 249×323 | 35 | Aslan kulplu tapınak küpü (Imperial) | cephe | taban ortası (123, 320) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-tureen.webp` | 302×235 | 26 | Kapaklı çorba kâsesi (Plates) | cephe | taban ortası (150, 232) | fincan ~45, vazo ~110 yük. (×0,33) |
| `items/item-vase-baluster.webp` | 195×331 | 31 | Ejderhalı uzun vazo (Vases) | cephe | taban ortası (97, 328) | fincan ~45, vazo ~110 yük. (×0,33) |

## C3. Özel nesneler (`props/`)

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `props/banana-peel.webp` | 420×220 | 24 | Muz kabuğu (yerde) | yan | taban ortası (214, 216) | ~50 yük. (×0,22) |
| `props/chandelier.webp` | 381×420 | 77 | Avize; zincirin tepesinden sallanır | cephe | zincir tepesi (192, 2) | ~230 yük. (×0,55), y=0 |
| `props/coin-blank.webp` | 386×402 | 23 | Boş çarpan sikkesi (rakam kodla üstüne) | cephe | merkez (193, 201) | ~80 çap (×0,2) |
| `props/cracked-plate.webp` | 379×377 | 27 | Ucuz kırık tabak (×0,5); dik duran, çatlak | cephe | taban ortası (190, 372) | ~95 yük. (×0,25) |
| `props/golden-vase.webp` | 333×420 | 54 | Altın vazo (katlayıcı ×2/×3/×5); parıltılar resmin parçası | cephe | taban ortası (172, 416) | ~125 yük. (×0,3) |
| `props/ming-vase.webp` | 546×900 | 183 | Büyük Ming Vazosu (taht); ayak tabanı düz çizgi (ham sayfanın alt kenarı, bkz. kusurlar) | cephe | taban ortası (268, 899) | ~360 yük. (×0,40) |
| `props/red-cape.webp` | 420×377 | 32 | Kırmızı pelerin (Stampede canı); üstte tahta sopa, sopadan tutulur | sağa dalgalanır | sopanın ortası (210, 25) | ~150 yük. (×0,4) |

## C4. Parçacıklar (`fx/`)

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `fx/dust-1.webp` | 160×121 | 7 | Toz bulutu | serbest | merkez (80, 60) | 12–60 px, kodla döner/uçar |
| `fx/dust-2.webp` | 160×128 | 7 | Toz bulutu | serbest | merkez (80, 64) | 12–60 px, kodla döner/uçar |
| `fx/dust-3.webp` | 130×99 | 3 | Toz bulutu | serbest | merkez (65, 49) | 12–60 px, kodla döner/uçar |
| `fx/dust-4.webp` | 87×73 | 2 | Toz bulutu | serbest | merkez (43, 36) | 12–60 px, kodla döner/uçar |
| `fx/goldshard-1.webp` | 94×117 | 4 | Altın kıymık (altın vazo) | serbest | merkez (47, 58) | 12–60 px, kodla döner/uçar |
| `fx/goldshard-2.webp` | 60×122 | 3 | Altın kıymık (altın vazo) | serbest | merkez (30, 61) | 12–60 px, kodla döner/uçar |
| `fx/goldshard-3.webp` | 75×70 | 2 | Altın kıymık (altın vazo) | serbest | merkez (37, 35) | 12–60 px, kodla döner/uçar |
| `fx/goldshard-4.webp` | 65×61 | 2 | Altın kıymık (altın vazo) | serbest | merkez (32, 30) | 12–60 px, kodla döner/uçar |
| `fx/shard-1.webp` | 129×160 | 10 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (64, 80) | 12–60 px, kodla döner/uçar |
| `fx/shard-2.webp` | 95×96 | 4 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (47, 48) | 12–60 px, kodla döner/uçar |
| `fx/shard-3.webp` | 129×150 | 7 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (64, 75) | 12–60 px, kodla döner/uçar |
| `fx/shard-4.webp` | 66×66 | 2 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (33, 33) | 12–60 px, kodla döner/uçar |
| `fx/shard-5.webp` | 160×135 | 10 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (80, 67) | 12–60 px, kodla döner/uçar |
| `fx/shard-6.webp` | 110×129 | 6 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (55, 64) | 12–60 px, kodla döner/uçar |
| `fx/shard-7.webp` | 86×96 | 3 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (43, 48) | 12–60 px, kodla döner/uçar |
| `fx/shard-8.webp` | 61×55 | 2 | Porselen kıymığı (beyaz-kobalt, altın kenar) | serbest | merkez (30, 27) | 12–60 px, kodla döner/uçar |
| `fx/spark-1.webp` | 154×160 | 7 | Parıltı (1 yıldız, 2 yumuşak ışık, 3 artı, 4 küçük patlama) | serbest | merkez (77, 80) | 12–60 px, kodla döner/uçar |
| `fx/spark-2.webp` | 126×127 | 4 | Parıltı (1 yıldız, 2 yumuşak ışık, 3 artı, 4 küçük patlama) | serbest | merkez (63, 63) | 12–60 px, kodla döner/uçar |
| `fx/spark-3.webp` | 148×147 | 5 | Parıltı (1 yıldız, 2 yumuşak ışık, 3 artı, 4 küçük patlama) | serbest | merkez (74, 73) | 12–60 px, kodla döner/uçar |
| `fx/spark-4.webp` | 109×112 | 4 | Parıltı (1 yıldız, 2 yumuşak ışık, 3 artı, 4 küçük patlama) | serbest | merkez (54, 56) | 12–60 px, kodla döner/uçar |
| `fx/splinter-1.webp` | 159×160 | 9 | Ahşap kıymık (raf) | serbest | merkez (79, 80) | 12–60 px, kodla döner/uçar |
| `fx/splinter-2.webp` | 130×115 | 5 | Ahşap kıymık (raf) | serbest | merkez (65, 57) | 12–60 px, kodla döner/uçar |
| `fx/splinter-3.webp` | 129×123 | 4 | Ahşap kıymık (raf) | serbest | merkez (64, 61) | 12–60 px, kodla döner/uçar |
| `fx/splinter-4.webp` | 78×78 | 3 | Ahşap kıymık (raf) | serbest | merkez (39, 39) | 12–60 px, kodla döner/uçar |

## D. Arayüz ikonları (`ui/`)

| Dosya | Boyut (px) | KB | Ne | Baktığı yön | Pivot / eklem (px) | Sahne boyu |
|---|---|---|---|---|---|---|
| `ui/face-angry.webp` | 300×257 | 24 | Angry boğa yüzü | cephe | merkez (150, 128) | bar 56–72 px / çubuk 32–44 px |
| `ui/face-calm.webp` | 300×261 | 23 | Calm boğa yüzü | cephe | merkez (150, 130) | bar 56–72 px / çubuk 32–44 px |
| `ui/face-raging.webp` | 300×271 | 33 | Raging boğa yüzü (alevli, buharlı) | cephe | merkez (150, 135) | bar 56–72 px / çubuk 32–44 px |
| `ui/icon-bull.webp` | 300×262 | 25 | İlerleme ikonu: boğa kafası (ilerleyen imleç) | cephe | merkez (150, 131) | bar 56–72 px / çubuk 32–44 px |
| `ui/icon-crown.webp` | 287×266 | 24 | İlerleme ikonu: taç (Imperial) | cephe | merkez (143, 133) | bar 56–72 px / çubuk 32–44 px |
| `ui/icon-plate.webp` | 259×267 | 22 | İlerleme ikonu: tabak | cephe | merkez (129, 133) | bar 56–72 px / çubuk 32–44 px |
| `ui/icon-teacup.webp` | 276×193 | 18 | İlerleme ikonu: fincan | cephe | merkez (138, 96) | bar 56–72 px / çubuk 32–44 px |
| `ui/icon-vase.webp` | 215×296 | 22 | İlerleme ikonu: vazo | cephe | merkez (107, 148) | bar 56–72 px / çubuk 32–44 px |

## Bölüm → varlık eşlemesi
| Bölüm (`s`) | Duvar | Raf birimi | Eşyalar | Kemer |
|---|---|---|---|---|
| 0 teacups | wall-teacups | shelf-teacups | teacup, teapot, sugarbowl, creamer | arch-teacups |
| 1 plates | wall-plates | rack-plates | plate, platestack, platter, tureen | arch-plates |
| 2 vases | wall-vases | pedestal-vases | vase-baluster, gingerjar, bottlevase, gourdvase | arch-vases |
| 3 imperial | wall-imperial | cabinet-imperial | imperial-vase, templejar, incense, lion | arch-imperial |
| taht | throne-room (sonda) | — | ming-vase kaidede | — |
Altın vazo, kırık tabak ve muz kabuğu her bölümde aynı (`props/`).

## E. Mağaza katmanları (`art/store/`, oyuna girmez)
- `art/store/store-bg-169.jpg`: 1536×864, 394 KB. 16:9 kapak arka planı: parlak dükkân koridoru, sonda altın kemer; yazısız.
- `art/store/store-bg-34.jpg`: 1152×1536, 438 KB. 3:4 kutucuk arka planı: dikey koridor, avize, altın ışık; yazısız.
- `art/store/store-fg-169.png`: 1536×864, 2294 KB. 16:9 şeffaf ön plan: boğa porselen patlamasından fırlıyor, altın vazo, sağda teyze süpürgeyle; yazı/çarpan yok.
- `art/store/store-fg-34.png`: 1152×1536, 2970 KB. 3:4 şeffaf ön plan: boğa izleyiciye koşuyor (3/4 önden), arkada teyze; alt ve sol kenarda çerçeveye taşar (kasıtlı).

## Bilinen kusurlar
- Gövde (`bull-body`) sırt kamburu zayıf, biraz "patates" silüeti; kafa ve bacaklarla birlikte doğru okunuyor (montaj) ama yandan çok sade.
- Bacaklar düz çizildi (diz kırılması yok); koşu yalnız döndürmeyle, toynak yere sürtünmez. Kare takası yok.
- Kafa takımı ayrı sayfadan üretildi, ölçek 493/458 ile parça sayfasına eşitlendi; renk tonu çok az farklı (montajda göze batmıyor).
- `ming-vase` ham sayfada alt kenara değiyordu: ayak tabanı düz bir çizgi (kaideye oturduğunda doğal), birkaç piksel kesik olabilir.
- Şeritler model çıktısının periyoduyla kesildi + 48 px çapraz geçiş; imparatorluk şeridi tek periyot (866 px), tekrar daha sık görünür.
- Zemin üstten çekilmiş doku + eğik kesme (gerçek perspektif değil); uzak sıra koyulaştırıldı. Duvar alt kenarıyla zemin üst kenarı ~36 px bindirilmeli.
- Taht odasının kendi zemini var; imparatorluk şeridinden sonra sol kenar saydamlığıyla biner, zemin dama boyu tam eşleşmez.
- Raf yüzeyi ve kemer tabelası koordinatları ızgaradan gözle ölçüldü (±10 px).
- `aunt-flung` etrafındaki hareket çizgileri ve `bull-pose-dazed` yıldızları resmin parçası (ayrı oynamaz).
- `bull-gallop`: kareler yerel ~300 px boyda; ×0,8 üstünde büyütülürse yumuşar. Bütün kareler tabana hizalı, uçuş karesi kendiliğinden yükselmez (kodla kaldır).
- `bull-gallop`: kafa kareler arasında birkaç px kayar (üst üste görüntüde görülüyor); 12 kare/sn hızda başlık sallanması gibi okunur, ölçülmedi.
- Teyze pozlarının tam "sola" bakışı değişken: block/idle yarı cephe-sola; sahnede ayna gerekmiyor.
