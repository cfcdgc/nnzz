# BG22 Vampire Teller — sanat listesi (`art/out/`)

Üretim: `openai/gpt-5.4-image-2`, 9 sayfa (`art/gen/prompts/s*.txt`, ham `art/gen/raw/`), kesim ve dizilim kodla:
`python art/build2.py` (önce `build.py`'deki semboller + maskot, sonra çerçeve, sahne, logo, bonus, mağaza, taslaklar, kontrol sayfası).
Kesim bağlı parçalara göre (`art/kes.py`, BG6'dan kopya), düz çizgiyle kesilen sprite yok. Bütün dosyalar webp, saydam kenarlı.
Tasarım pikseli = 1280×720 yatay sahne. **Hücre 116** (TASARIM §5) için sayılar aşağıda; taslakta 110 kullanıldı (aşağıda "Yerleşim").
Ayrıntılı sayılar JSON'larda: `sym/semboller.json`, `maskot/maskot.json`, `cerceve/cerceve.json`, `sahne/sahne.json`, `logo_bonus_magaza.json`.

## 1. Semboller (`sym/`)
Tuval 256×256 = **bir hücre** (116 tasarım px'te 256/116 = 2,21 doku px/tasarım px). Her sembolün dinlenme pozu tuvalde ortalı,
uzun kenarı hücrenin **%88**'i. `sym/<id>.webp` = parçaların birleşik düz hâli (gri kutu / hızlı kullanım). Parçalar
`sym/<id>_<parça>.webp`; konum `x,y` = parçanın tuvaldeki sol üst köşesi (256'lık tuval px), `pivot` parça içinde 0..1.

| id | ne | parçalar (w×h @ x,y · z · pivot) | not |
|---|---|---|---|
| `coin` | kan sikkesi (değer taşır) | `body` 202×225 @27,15 · z0 · [.5,.5] — `drained` 202×209 @27,15 · z1 · gizli — `frost` 226×231 @15,1 · z2 · aux gizli — `drop` 30×52 @113,227 · z3 · aux gizli | **değer alanı:** merkez (128, 115.7), kırmızı yüz 138×132 tuval px (rakam buraya, kodla). `drained` = içilmiş/boş hâl (aynı disk üstüne biner: içme bitince açılır). `frost` = tut-ve-çevir kilidi (buz halkası, diske ortalı, %112). `drop` = damla (iniş/içme) |
| `goblet` | limon-altın kadeh (göbeğe +1/+2) | `body` 220×225 @18,15 · z0 · [.5,1] — `blood` 141×84 @58,24 · z1 · [.5,.3] | `blood` kadehin ağzındaki kan yüzeyi + taşma: devrilme/akış animasyonu için ayrı |
| `bonus` | BONUS ay (scatter) | `moon` 191×193 @33,32 · z0 · [.5,.5] — `bat` 65×33 @132,59 · z1 — `ribbon` 225×106 @15,94 · z2 | "BONUS" yazısı modelden doğru çıktı (şerit üstünde); şerit, ay ve yarasa ayrı oynar |
| `garlic` | sarımsak (boş) | `body` 200×225 @28,15 · [.5,1] | |
| `stake` | tahta kazık, soluk huş/kül (boş) | `body` 211×225 @23,15 · [.5,.5] | çapraz duruyor |
| `holy` | kutsal su şişesi (boş) | `body` 176×194 @40,47 · [.5,1] — `cork` 50×58 @109,15 · z1 · [.45,1] | mantar ayrı (fırlama/çalkalanma) |
| `mirror` | yansımasız ayna (boş) | `body` 155×225 @50,15 · [.5,1] — `glint` 65×86 @103,42 · aux gizli | `glint` = cam üstünde parıltı yıldızı |

Efekt sprite'ları (`fx/`): `drop.webp` (kan damlası), `glint.webp` (4 köşeli parıltı), `bat.webp` (siyah yarasa silueti: bonus girişinde
sürü, BONUS aydaki yarasa), `frost_ring.webp` (kilit halkası, tek başına). Ölçüler: `art/out/OLCUM.md` §1.

## 2. Maskot: vampir yarasa kesme kukla (`maskot/`)
Doku = **2× tasarım** (tasarım px = sayfa px × 1/3). `maskot.json` her parça için: `size` (tasarım px), `center` (dinlenme pozunda parçanın
merkezi, kök = gövde merkezi, tasarım px, +y aşağı), `rot` (derece, + saat yönü), `z`, `pivot` (parça içinde 0..1 = mafsal),
`joint` (mafsalın kök uzayındaki yeri), `parent`, `hide`. Kuklaya çevirirken: `x,y` = parçanın `joint`'i − ebeveynin `joint`'i.
Birleşik dinlenme pozu: `maskot/bat_assembled_proof.webp` (yalnız kontrol için; oyunda kullanılmaz). Kutu (kök uzayı): x −192…190, y −75…170
(pipet dahil; pipetsiz alt kenar ≈ +76).

| parça | dosya | boyut (tasarım) | mafsal / pivot | z | not |
|---|---|---|---|---|---|
| `wingL` / `wingR` | `bat_wingL/R.webp` | 161×108 / 156×109 | omuz: sol kanatta [.92,.30], sağda [.08,.30]; joint (−54,−47) / (56,−47) | 0 | omuz ucunda **fazla zar payı** var, gövde kenarının altına girer. Sarma/açma: dönme ±25° + `sx` 0,7–1 |
| `footL` / `footR` | `bat_footL/R.webp` | 42×38 | bacak dibi [.5,.15] (180° çevrik dururlar) ; joint (−26,−39) / (30,−39) | 1 | pençeler yukarıda boruya kancalı; boru ekranın tepesinde (kök y −75 civarı). Tek ayakla sallanma: bir ayak `alpha 0`/yukarı kalkmaz, gövde diğer ayağın mafsalı etrafında döner |
| `torso` | `bat_torso.webp` | 144×101 | kök, [.5,.6] | 2 | papyon üstünde; **bükülmez** |
| `belly` | `bat_belly.webp` | 137×105 | üst kenar [.5,.15]; joint (12,−19) | 3 | **çarpan sayacı**: üst kenarından ölçeklenir (×1 → 1,0; büyük kazançta 1,35'e kadar; aşma + sulu sallanma) |
| `tag` | `bat_tag.webp` | 33×47 | klips [.5,.05]; ebeveyn `belly` | 4 | boş banka etiketi; çarpan rakamı kitin boyalı rakamıyla kodla üstüne |
| `handL` / `handR` | `bat_handL/R.webp` | 41×35 / 40×35 | bilek [.5,.15]; joint (−46,46) / (66,46) | 5 | pençeler çerçeve başlığını kavrar; **kaymaz** (dünya konumu sabit, yalnız parmak hissi için ±3°) |
| `head` | `bat_head.webp` | 120×90 | boyun [.5,.85]; joint (−84,40) | 6 | göz beyazları boş (göz bebeği ayrı). Tiksinme: −12…+8° yayında, geri çekilme |
| `earL` / `earR` | `bat_earL/R.webp` | 39×81 / 38×81 | dip [.5,.92]; ebeveyn `head` | 5 | başın **arkasında**; yay (`spring`) ile seğirme |
| `pupilL` / `pupilR` | `bat_pupilL/R.webp` | 25×28 | merkez; `center` (−99.5, 0) / (−67.6, 0) | 7 | göz beyazı içinde en çok ±7 px (makaraları/imleci izler); BONUS'ta ölçek 1,3 |
| `lidL` / `lidR` | `bat_lidL/R.webp` | 42×27 | üst kenar [.5,0] | 8 | gizli; göz kırpma = `sy` 0→1 |
| `visor` | `bat_visor.webp` | 104×54 | [.5,.8]; ebeveyn `head` | 9 | alın üstünde, gözü örtmez |
| `tongue` | `bat_tongue.webp` | 24×34 | kök [.5,.05] | 6 | gizli; dudak yalama (ağız altından kayar) |
| `strawBend` | `bat_strawBend.webp` | 23×45 | ağız köşesi [.2,.15]; joint (−78,33) | 7 | pipet dirseği |
| `straw` | `bat_straw.webp` | 101×10 (yatay çizili) | üst uç [0,.5]; dinlenmede 90° (aşağı) | 7 | **uzar/kısalır**: `sx` ile boy, `rot` ile hedef sikkeye yön; çizgili desen uzarken gerilir (kısa boyda 0,6–2,5 arası temiz görünür). Kan akışı kodla (kırmızı iz) |

Kural: gövde tek parça, uzuvlar gövde/baş kenarının altında başlar (sayfada fazla payla çizildi), parçalar arası saydam boşluk var.
Birleşik pozda yüz açık (vizör alnın üstünde, pipet ağız köşesinden aşağı), kopuk uzuv yok (bkz. kontrol sayfası alt satır).

## 3. Sahne (`sahne/`) — paralaks katmanları
Doku en çok 2× tasarım; sayfa çözünürlüğü yetmeyende daha az (büyütülmedi). Konum önerileri §8'de.
| dosya | ne | doku | tasarım boyutu | not |
|---|---|---|---|---|
| `bg_land.webp` | yatay duvar levhası (buz camgöbeği karo, alt %14 koyu petrol karo zemin) | 1536×864 | 1280×720 | **uzak katman**, hafif bulanık (2,4 px) — 3★ arka planlar yumuşak; keskin hâli `bg_land_sharp.webp` |
| `bg_port.webp` | dikey duvar levhası | 864×1536 | 720×1280 | aynı; keskin `bg_port_sharp.webp` |
| `door.webp` | soğuk oda kapısı (lomboz, kan torbaları) | 435×770 | 243×430 | **yakın katman**, 2,4 doku px yumuşatıldı; buhar kapının altından/kenarından (`steam_*`) |
| `teller_window.webp` | pirinç vezne penceresi + zil | 360×402 | 202×225 | yakın katman, yumuşatıldı (logonun altı, sol) |
| `warn_off.webp` / `warn_on.webp` | uyarı lambası sönük / yanık | 92×90 | 46×45 | kapının üstünde; yavaş dönüş = kodla ışık + iki kare arası yumuşak geçiş |
| `fluoro.webp` | floresan armatür | 440×134 | 230×70 | altına `light_cone.webp` (ekleme kipi), titreme kodla |
| `light_cone.webp` | yumuşak ışık konisi (kodla üretildi) | 300×420 | 300×420 | sert kenar yok, merkezden söner |
| `blood_bag.webp` | asılı kan torbası | 62×144 | 31×72 | sallanan küçük canlı öğe |
| `pipe.webp` / `pipe_tile.webp` | soğutma borusu (flanşlı) / tekrar eden orta parça | 194×60 / 48×60 | 97×30 / 24×30 | ekranın tepesinde tam genişlik; yarasanın ayakları flanşlı parçada |
| `steam_big/mid/small.webp` | buhar bulutları | 149 / 115 / 79 genişlik | 120 / 90 / 60 genişlik | soğuk oda buharı, bonus girişinde kapı fışkırtması |

## 4. Çerçeve (`cerceve/`)
`frame.webp` 1201×1045 doku, **0,6223 tasarım px / doku px** (hücre 116'da 747×650 tasarım). Buzlu çelik kasa kapısı çerçevesi, kırmızı conta,
sağda iki menteşe, köşelerde kırağı. İç açıklık doku px [107,196 – 1039,942] = **932×746 (5:4)** → tasarımda [66.6,122 – 646.6,586.2] = 580×464.
Model açıklığı 1,79:1 çizdi; kenar bantlarından bir perçin aralığı iki kez eklenerek 5:4'e getirildi (karar: ajan; perçin ritmi korunur).
Lamba yuvaları başlıkta, bir perçin aralığı **sağa** taşındı (yarasanın göbeği ortayı kapatıyor; karar: ajan): yuva merkezleri tasarım px
(çerçeve sol üstüne göre) (408.4, 59.8), (473.0, 61.0), (537.4, 59.6), çap ≈ 36–43. `lamp_on.webp` / `lamp_off.webp` 66×99 doku (damla lamba,
yuva çapının %95'i; yuvaya ortala, damlanın ucu yukarı taşar). `frost_clump.webp` kırağı yayılması için.
Başka hücre boyunda: bütün çerçeve sayıları × (hücre / 116).

## 5. Logo (`logo/logo.webp`)
768×473 doku, pirinç banka levhası, zincir + yarasa kanatları; yazı **"VAMPIRE / TELLER" doğru** (yakından kontrol edildi). Yatayda 256 tasarım px
genişlik (%20 G) önerilir → 158 yükseklik.

## 6. Bonus görselleri (`bonus/`)
Dört dikey kart (yazısız, ince siyah çerçeveli, köşeleri yuvarlak), doku ~351×762 (oran ≈ 0,46; model 3:4 yerine daha uzun çizdi; kart
kitte kırpılabilir: ana nesneler ortada):
`night_shift.webp` (soğuk mavi gece, ay ve vezne) · `compound_interest.webp` (açılan kasa kapısı, altın ışık, sikke kuleleri) ·
`blood_moon.webp` (kızıl ay, banka çatısı, yarasa sürüsü — gizli bonus) · `midnight_snack.webp` (tabakta pipetli sikke, gece yarısı saati).

## 7. Mağaza (`magaza/`) — yazı/çarpan yok
| dosya | boyut | ne |
|---|---|---|
| `cover_16x9_bg.webp` | 1920×1080 | parlak arka plan: duvar + soğuk oda kapısı + vezne + floresanlar + yanık uyarı lambası |
| `cover_16x9_character.webp` | 1920×1080, saydam | ortada baş aşağı sarkan, sikkeden pipetle içen yarasa + uçuşan sikkeler |
| `tile_3x4_bg.webp` / `tile_3x4_character.webp` | 1200×1600 | aynı katmanlar 3:4 |
| `character.webp` | 1352×840, saydam | karakter katmanı sıkı kesim (editörde serbest yerleştirmek için) |
Önizlemeler: `art/qa/store_cover_16x9_preview.jpg`, `art/qa/store_tile_3x4_preview.jpg`.

## 8. Yerleşim (taslak, `art/qa/layout_land.jpg`, `layout_port.jpg`)
Yatay taslak **hücre 110** (karar: ajan; şef notu 110–116): tahta 550×440 @ (365,155); çerçeve (302,40)–(1011,656) → **tahta+çerçeve %85,7 Y,
%55,4 G** (ref. %82–86 Y). Hücre 116 ile çerçeve 650 tasarım px = %90 Y olur ve yarasaya üstte yer kalmaz. Çerçevenin alt bandı (≈61 px)
kit barının altına girer (bar levhası y 632–712). Yarasa kökü (470, 80): ayaklar y≈6'da boruda, eller başlığı kavrar, sağ kanat lambaların
solunda biter; pipet 1. satır 1. sütundaki sikkeye iner. Logo (14,8) 256 genişlik. Kapı sağda (1040, 195–625), vezne solda (24, 400–625),
floresanlar (40,190) ve (1020,190). Dikey taslak hücre 110, çerçeve 709×617 (%48 Y), logo ve yarasa üstte.
