# AW21 Mimic Overbite — sanat listesi (`art/out/`)

27 Kasım 2026, sanat ajanı. Hepsi `art/gen/raw/*.png` sayfalarından `art/tools/build.py`, `build2.py`, `compose.py` ile kesildi
(yeniden üretmek, `art/` içinden: `python tools/build.py && python tools/build2.py && python tools/compose.py`). Ölçümler `OLCUM.md`,
kontrol sayfası `orkestra/kanit27/AW21-sanat.jpg`. **Yerleşimin bütün sayıları `layout.json`'da** (yatay 1280×720, dikey 720×1280; oyun pikseli).

## Ölçek kuralı
- **Sandık/diş/göz/dil dokuları 1,5× yatay oyun pikseli** (hücre 70 px → dokuda 105 px). Oyunda `sprite.scale = layout.<land|port>.scale_tex_to_game`
  (yatay 0,6667; dikey hücre 78 → 0,7429).
- **Semboller 256×256 kare tuval = bir hücre**; nesnenin uzun kenarı tuvalin %86–87'si, tuvalde ortalı. Sprite boyu = hücre boyu.
  Sembol parçaları (`*_cork`, `*_jaw`, `*_top`, `*_shackle`, `*_body`, `*_head`, `*_base`) **aynı 256 tuvalde, aynı yerde**: üst üste konunca tam sembol olur.
- Arka plan levhaları 1,5× (1920×1080, 1080×1920).

## Yatay yerleşim (1280×720, `layout.land`)
| Öğe | Yer (x, y, en, boy) | Not |
|---|---|---|
| Izgara 7×6 | 395, 181,6, 490, 420 | hücre **70** |
| Çerçeve kutusu (kapak tepesi → taban altı) | 321–959 × 2–663 | **%91,8 Y**, %49,8 G, ortalı |
| Gövde `chest/body.webp` | 330,7, 101,4, 618,7, 561,3 | iç açıklık dokuda (92,29)–(836,754) = diş bandı + 6 satır |
| Zemin `chest/floor.webp` | 389,3, 118,1, 501,3, 488,7 | gövdenin arkasında; dişlerin ve ızgaranın arkası |
| Kapak `chest/lid.webp` | 321,3, 2, 637,3, 131,3 | gövdenin ve dişlerin önünde |
| Gözler `chest/eye.webp` | merkezler (522,3, 55,7) ve (749, 55,3); 82,7×70,7 | kapağın **arkasında** (kapakta yuvarlak delik var) |
| Dişler `chest/toothN.webp` | üst-orta noktaları `teeth_topcentre`; ~64,7×68,7 | kapağın arkasında, gövdenin önünde; alt kenar ızgaranın 2 px üstünde, her diş kendi sütununun tam üstünde |
| Alt dişler `chest/teeth_low.webp` | sol 394,7, 600,6, 212×34,7; sağda yatay aynası 673,3 | gövdenin önünde, kilidin iki yanında |
| Kilit `chest/lock.webp` | 602,7, 600,1, 74,7×66,7 | taban ortası |
| Menteşeler `chest/hinge.webp` | sol 312,2, 97,8; sağ (ayna) 915,1, 97,8; 52,7×64,7 | kapağın alt köşeleri |
| Dil kökü | (341,9, 124,9); açılar A 24° / B 10° / C −8° (saat yönü +, doku aşağı bakar) | ağzın sol köşesinden kapağın altından çıkar, sol duvarın dışından sarkar |
| Logo `logo/logo.webp` | sol üst, en %20 G (256 px), x 18 y 14 | |
| Bar bölgesi (kit) | levha ~232–1048 × 628–708 | tabanın alt ~35 px'i barın altında kalır; **dil ve altın yığını bu bölgede 0 piksel** |

Dikey (720×1280, `layout.port`): hücre 78, ızgara 87, 350 (546×468), çerçeve 150–886 (genişliğin %98,8'i), logo üstte ortada.
Dikeyde sol menteşe 5 px ekran dışına taşar ve dil sol kenara çok yakın: birleştirmede dikeyde dil kısaltılabilir ya da aynalanıp
sağa alınabilir (karar birleştirme ajanının).

## Z sırası (arkadan öne)
`bg/plate_*` → `fx/beam` + `fx/dust` → `bg/chain1-2` → `bg/coins1-2` (yatayda köşeler) → `chest/floor` → semboller → `chest/toothN` →
`chest/body` → `chest/teeth_low` → `chest/lock` → `chest/eye` → `chest/pupil` → `chest/eyelid` → dil (A, B, C) → `chest/lid` →
`chest/hinge` → logo → bar (kit).

## Pivot / mafsal / menteşe (doku içi oran 0..1, x soldan, y üstten)
| Parça | Pivot | Hareket |
|---|---|---|
| `chest/lid.webp` | **menteşe (0,5, 0,10)** = kapağın arka üst kenarı | ısırık: yukarı kalkış (en çok 0,75 hücre) + bu noktada ±3° dönüş + 0,94–1,0 sy; dişler, gözler ve dil kökü kapakla aynı kaydırmayı alır. Kalkınca arkada `floor` ve gövdenin üst kirişi görünür (boyalı, boşluk yok) |
| `chest/toothN(_gold).webp` | (0,5, 0,0) üst orta | kökün üst ~%20'si kapağın bakır şeridinin altında. **Rakam yeri (0,5, 0,58)** (yüz düz ve boş). Altına dönüş: `_gold` aynı siluet, maskeyle aşağıdan yukarı silinir |
| `chest/crown.webp` | (0,5, 1,0) alt orta | ×100 dişinin üstüne düşüp oturur |
| `chest/tooth_cracked.webp` | (0,5, 0,0) | isteğe bağlı kırık hali |
| `chest/eye.webp` | (0,5, 0,5) | sabit; kapak deliğinin arkasında |
| `chest/pupil.webp` | (0,5, 0,5) | göz içinde kayar: x ±%22 göz eni, y ±%15 göz boyu (bakış) |
| `chest/eyelid.webp` | (0,5, 0,0) | göz kırpma: sy 0→1→0 (göz dairesiyle maskele) |
| `chest/tongue_A.webp` | (0,5, 0,08) kök | B'nin pivotu A'nın (0,5, 0,88) noktasına, C'ninki B'nin (0,5, 0,88) noktasına (eklemde %12 örtüşme, uçlar yuvarlak) |
| `chest/tongue_B.webp`, `tongue_C.webp` | (0,5, 0,08) | zincir; yaylı, gecikmeli takip, eklem başına en çok ±25° |
| `chest/hinge.webp` | (0,5, 0,5) | süs, sabit (sağdaki yatay ayna) |
| `chest/lock.webp` / `lock_glow.webp` | (0,5, 0,5) | bonus gerilimi: `lock_glow` ile çapraz geçiş + `fx/glow_teal` |
| `chest/body.webp` / `body_open8.webp` | — | gövde tek parça, bükülmez. Open Wide: `body_open8` + `floor_open8` (açıklık 2 satır uzun; dokuda (92,29)–(836,964)) |
| `sym/potion_cork.webp` | **(115,8, 85,1) px** (256 tuval) mantar tabanı | fırlar; `potion_body` boynunda koyu cam kalır |
| `sym/skull_jaw.webp` | **(53,0, 165,2) px** sol cıvata | çene takırdar (≤ 14°); arkada `skull_head` ağız içi koyu |
| `sym/wild_top.webp` | **(149,6, 109,1) px** üst damak alt kenarı | üst takma diş kalkar/takırdar (≤ 16 px); arkada `wild_base` ağız içi koyu |
| `sym/bonus_shackle.webp` | **(127,3, 70,4) px** | kilit açılır: kanca 0,18 hücreye kadar kalkar (bacakları gövdenin altında uzatıldı; kanca gövdenin **arkasında** çizilir) |
| Tek dokulu semboller (10 J Q K A, goblet, gem, pouch) | alt orta | ez-uzat + ışık şeridi + `fx/*` |

## Dosyalar
**Semboller** (`sym/`): düşükler `10` (turkuaz), `J` (sarı-yeşil), `Q` (macenta), `K` (turuncu-kırmızı), `A` (güneş sarısı) ·
yüksekler `goblet` (yakut kadeh), `potion` (zümrüt iksir), `gem` (safir), `skull` (fildişi kafatası, **mor değil**), `pouch` (yedek 5.
yüksek, deri kese) · `wild` (altın takma diş, WILD yazılı) · `bonus` (asma kilit, BONUS yazılı) · yedekler `wild_blank`, `bonus_blank`
(şerit boş; yazı kodla) · parçalar yukarıdaki tabloda.
**Sandık** (`chest/`): gövde, Open Wide gövdesi, kapak, zemin (2), 7 fildişi diş + 7 altın hali, kırık diş, taç, göz, göz bebeği,
göz kapağı, dil A/B/C, alt diş şeridi, kilit (2), menteşe, köşe süsü (yedek).
**Arka plan** (`bg/`): `plate_land` (uzak katman; alt ~%20 koyu sakin taş = bar yeri), `plate_port`, `chain1-2` (orta katman, tepeden
sallanır), `coins1-2` (yakın katman, yatayda alt köşeler; x < 232 ve x > 1048).
**Efekt** (`fx/`, kodla çizildi): `beam` (ay ışığı huzmesi, add/screen, yavaş nefes), `dust`, `glint` (altın yığını ve altın diş
parıltısı), `drop_wine`, `bubble`, `glow_gold`, `glow_teal`; `coin` (ısırık izli altın sikke, boyalı).
**Logo** (`logo/`): `logo.webp` 1200 px, `logo_512.webp`. Yazım MIMIC / OVERBITE doğru (kontrol sayfasında).
**Bonus** (`bonus/`, 384 px yuvarlak amblem, yazısız): `feeding` (Feeding Time), `fillings` (Gold Fillings), `crown` (Gold Crown),
`openwide` (Open Wide, gizli), `mystery` (Mystery Chest mod kartı), `bait` (Extra Bait / ante), `ladder` (diş merdiveni: kurallar /
giriş paneli), `blank` (Mystery boş sonuç). Kitte `bonuslar[id].gorsel` ve `kart` için aynı dosya kullanılabilir.
**Mağaza** (`store/`, yazı/çarpan yok): `cover_bg` 1920×1080 ve `tile_bg` 900×1200 parlak arka plan, `char_chest` şeffaf karakter
katmanı (boyalı kahraman pozu: kapak ardına kadar açık, dil dışarıda, hazine fışkırıyor), önizlemeler `cover_preview.jpg`, `tile_preview.jpg`.
**Kanıt** (`proof/`): `layout_land.png` (bar yer tutuculu), `layout_land_nobar.png`, `layout_port.png`, `olcum.json`.

## Boyutlar (83 dosya, ~2,9 MB)
| Dosya | Boyut (px) | Disk |
|---|---|---|
| `bg/chain1.webp` | 61x344 | 14 KB |
| `bg/chain2.webp` | 60x345 | 13 KB |
| `bg/coins1.webp` | 383x156 | 26 KB |
| `bg/coins2.webp` | 348x151 | 23 KB |
| `bg/plate_land.webp` | 1920x1080 | 59 KB |
| `bg/plate_port.webp` | 1080x1920 | 70 KB |
| `bonus/bait.webp` | 384x384 | 44 KB |
| `bonus/blank.webp` | 384x384 | 52 KB |
| `bonus/crown.webp` | 384x384 | 51 KB |
| `bonus/feeding.webp` | 384x384 | 61 KB |
| `bonus/fillings.webp` | 384x384 | 52 KB |
| `bonus/ladder.webp` | 384x384 | 42 KB |
| `bonus/mystery.webp` | 384x384 | 50 KB |
| `bonus/openwide.webp` | 384x384 | 58 KB |
| `chest/body.webp` | 928x842 | 68 KB |
| `chest/body_open8.webp` | 928x1052 | 77 KB |
| `chest/corner.webp` | 63x59 | 2 KB |
| `chest/crown.webp` | 84x57 | 4 KB |
| `chest/eye.webp` | 124x106 | 5 KB |
| `chest/eyelid.webp` | 124x104 | 6 KB |
| `chest/floor.webp` | 752x733 | 27 KB |
| `chest/floor_open8.webp` | 752x943 | 32 KB |
| `chest/hinge.webp` | 79x97 | 5 KB |
| `chest/lid.webp` | 956x197 | 66 KB |
| `chest/lock.webp` | 112x100 | 6 KB |
| `chest/lock_glow.webp` | 112x100 | 6 KB |
| `chest/pupil.webp` | 31x54 | 1 KB |
| `chest/teeth_low.webp` | 318x52 | 11 KB |
| `chest/tongue_A.webp` | 89x133 | 6 KB |
| `chest/tongue_B.webp` | 67x131 | 5 KB |
| `chest/tongue_C.webp` | 72x125 | 5 KB |
| `chest/tooth1.webp` | 97x103 | 5 KB |
| `chest/tooth1_gold.webp` | 97x103 | 6 KB |
| `chest/tooth2.webp` | 97x104 | 5 KB |
| `chest/tooth2_gold.webp` | 97x104 | 6 KB |
| `chest/tooth3.webp` | 97x109 | 5 KB |
| `chest/tooth3_gold.webp` | 97x109 | 6 KB |
| `chest/tooth4.webp` | 97x107 | 6 KB |
| `chest/tooth4_gold.webp` | 97x107 | 6 KB |
| `chest/tooth5.webp` | 97x110 | 5 KB |
| `chest/tooth5_gold.webp` | 97x110 | 6 KB |
| `chest/tooth6.webp` | 97x109 | 5 KB |
| `chest/tooth6_gold.webp` | 97x109 | 6 KB |
| `chest/tooth7.webp` | 97x107 | 6 KB |
| `chest/tooth7_gold.webp` | 97x107 | 6 KB |
| `chest/tooth_cracked.webp` | 97x106 | 6 KB |
| `fx/beam.webp` | 360x1100 | 14 KB |
| `fx/bubble.webp` | 64x64 | 2 KB |
| `fx/coin.webp` | 128x131 | 9 KB |
| `fx/drop_wine.webp` | 64x64 | 1 KB |
| `fx/dust.webp` | 48x48 | 0 KB |
| `fx/glint.webp` | 128x128 | 1 KB |
| `fx/glow_gold.webp` | 96x96 | 0 KB |
| `fx/glow_teal.webp` | 96x96 | 0 KB |
| `logo/logo.webp` | 1200x838 | 248 KB |
| `logo/logo_512.webp` | 512x358 | 60 KB |
| `store/char_chest.webp` | 881x906 | 238 KB |
| `store/cover_bg.webp` | 1920x1080 | 147 KB |
| `store/cover_preview.jpg` | 1920x1080 | 401 KB |
| `store/tile_bg.webp` | 900x1200 | 86 KB |
| `store/tile_preview.jpg` | 900x1200 | 257 KB |
| `sym/10.webp` | 256x256 | 19 KB |
| `sym/A.webp` | 256x256 | 16 KB |
| `sym/J.webp` | 256x256 | 15 KB |
| `sym/K.webp` | 256x256 | 19 KB |
| `sym/Q.webp` | 256x256 | 20 KB |
| `sym/bonus.webp` | 256x256 | 19 KB |
| `sym/bonus_blank.webp` | 256x256 | 18 KB |
| `sym/bonus_body.webp` | 256x256 | 16 KB |
| `sym/bonus_shackle.webp` | 256x256 | 8 KB |
| `sym/gem.webp` | 256x256 | 19 KB |
| `sym/goblet.webp` | 256x256 | 18 KB |
| `sym/potion.webp` | 256x256 | 18 KB |
| `sym/potion_body.webp` | 256x256 | 18 KB |
| `sym/potion_cork.webp` | 256x256 | 4 KB |
| `sym/pouch.webp` | 256x256 | 19 KB |
| `sym/skull.webp` | 256x256 | 19 KB |
| `sym/skull_head.webp` | 256x256 | 14 KB |
| `sym/skull_jaw.webp` | 256x256 | 7 KB |
| `sym/wild.webp` | 256x256 | 23 KB |
| `sym/wild_base.webp` | 256x256 | 17 KB |
| `sym/wild_blank.webp` | 256x256 | 21 KB |
| `sym/wild_top.webp` | 256x256 | 8 KB |
## Kararlar (karar: ajan)
- Dişler için gövde açıklığı ızgaradan 0,9 hücre uzun tutuldu; kapak dikeyde %85'e basıldı (göz ve göz kapağı da aynı oranda), yoksa
  7×6 tahta 70 px hücreyle 720'ye sığmıyordu. Hücre 70 px (K2'de 75); tahta+çerçeve %91,8 Y.
- İlk gövde (`c1`) çok kalın çıktı ve yan duvarlarında içe bakan dişler kenar sütunlarını örtüyordu: ince gövde `c2` ayrıca üretildi,
  duvarları satır tekrarıyla uzatıldı, tabanı 40 satır inceltildi (dikiş yerleri en benzer satırdan seçildi). `c1`'den yalnızca zemin
  ve menteşe kullanıldı.
- Altın diş ayrı boyanmadı: fildişi dişin parlaklığı altın rampasına eşlendi (aynı siluet; maskeli geçişte kayma olmaz).
- Dil bar bölgesinden uzak dursun diye tabanda değil, ağzın sol köşesinde kapağın altından çıkıp duvarın dışından sarkıyor (SEF §1).
- Kafatası fildişi (sandık moru ve safirle karışmaz); `10` maviden turkuaza, `J` zeytin yeşilinden sarı-yeşile kodla kaydırıldı.
- 5. yüksek sembol olarak deri kese (`pouch`) yedekte; matematik 4 yüksek kullanırsa atılır.
- Arka plan tek 2:3 levhadan iki yöne kırpıldı (yatay 1024 px'lik bant 1,875× büyütüldü; bilerek yumuşak/bulanık). Doygunluk 0,92.
