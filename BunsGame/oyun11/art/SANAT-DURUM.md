DURUM: bitti

# BG32 Rat Knotwork — son sanat durumu (2 Aralık 2026, sanat ajanı)

Kontrol sayfası: `<kök>/orkestra/kanit02/BG32-sanat.jpg` (yerleşim taslağı, semboller 136 px + 60 px şerit, hikâye parçaları açık,
göz kırpma/kahkaha, tam boy maskot, düğüm + 8 fare, logo, rakamlar, efektler, sahne nesneleri, kapaklar, bonus amblemleri ve tonları).
Yerleşim taslağı (yalnız sanatın kodla dizilişi, sahne değil): `art/qa/oyun-onizleme.jpg`.
Parça tanımları (Kukla şeması, pivot önerileri, ölçüler): `art/parcalar.json` = `game/assets/art/parcalar.json`.

## Yeniden üretim
`python art/kes.py` (sayfaları bağlı parçalara göre keser, `art/cut/`) → `python art/build.py` (hepsini `game/assets/art/` ve `store/`'a yazar,
`art/maskot-birlesik.png`, `art/dugum-birlesik.png`, `parcalar.json`) → `python art/onizle_oyun.py art/qa/oyun-onizleme.jpg` →
`python art/kontrol.py <kök>/orkestra/kanit02/BG32-sanat.jpg art/qa/oyun-onizleme.jpg`. Maskot iskeleti `art/maskot.py` (`RIG` tablosu).
İstemler `art/gen/istem/son_*.txt`, ham çıktılar `art/gen/raw/son_*.png`.

## Dosyalar (`game/assets/art/`, 2,9 MB; webp kayıplı q90–92, arka planlar jpg)
| Grup | Dosyalar | Not |
|---|---|---|
| Semboller | `semboller/{H1,H2,H3,H4,L10,LJ,LQ,LK,LA,W,S}.webp` (256 tuval) + `semboller/parca/<ID>_<parça>.webp` | H1 yüzük(+kıvılcım), H2 kumbara(+sikke), H3 peynir(+sikke), H4 çuval(+sikke fışkırması), W rozet+taç, S logar deliği+gözler+kapak (3 parça), harfler tek parça |
| Maskot | `maskot/*.webp` 21 parça | torso, capeL, capeR, legL, legR, armR_up, armR_lo, armL_up, armL_lo, chain, collar, head, earL, earR, jaw, jaw_laugh*, browN, browF, lidN*, lidF*, crown (*gizli) + 4 yuva (coinSlot, clawTip, tailRoot, mouth) |
| Düğüm çetesi | `dugum/gang1..8, knot, tag, tail_seg, tail_tip, tail_ring.webp` | 8 ayrı çete faresi (her biri ayrı şapka rengi ve poz), boş pirinç künye |
| Rakamlar | `glif/x.webp`, `glif/0..9.webp` | künye çarpanı boyanmış rakamla (font değil) |
| Efekt | `efekt/coin, sparkle, splash, dust, coin_burst, isik_huzmesi.webp` | ışık huzmesi kodla üretilmiş yumuşak koni (ek blend) |
| Sahne | `sahne/arka_uzak.jpg` (uzak), `sahne/arka_yakin.webp` (yakın: yürüme yolu + su, kenarlar 48 px aynalı), `sahne/lamp, pipe, stream, boat, coins.webp` (orta), bonus tonları `sahne/arka_{rat_race,sewer_court,king_drains,mystery_grate,big_squeak}.jpg` | büyük yavaş hareket: sallanan lambalar + huzme, akan su, 6–12 sn'de bir geçen sardalya kutusu teknesindeki fare |
| Tahta | `tahta/cerceve.webp` (2×, iç delik şeffaf), `tahta/izgara_cubuk.webp` | zemin düz `#262a33`; aynı çerçeve gizli 8×7 için de (hücre 88 → 77 px) |
| Logo | `logo.webp` | "RAT KNOTWORK" doğru yazılı (gözle bakıldı), A'da kaşık taç, O'da düğümlü kuyruk |
| Bonus | `bonus/{gutter_run,big_squeak,rat_race,sewer_court,mystery_grate,king_drains}.webp` | her bonusun kendi yuvarlak giriş resmi (yazısız) + kendi arka plan tonu |
| Kapak | `store/bg-3x4.png`, `bg-16x9.png`, `fg-3x4.png` (1224×1632 şeffaf), `fg-16x9.png` (ayrı üretim), `store/KAPAK.md` | her dosya ≤ 3,6 MB |

## Ölçüler
- **Sembol doluluğu** (uzun kenar / kare hücre, 256 tuvalde alfa kutusu): H1 %89,1 · H2 %88,7 · H3 %89,1 · H4 %89,1 · W %92,2 · S %88,3 ·
  harfler %85,2. Hepsi ≥ %84; yüksekler harflerden büyük ve %4 parlak / %8 doygun (şef notu). Peynir turuncu-sarı, harflerde sarı yok, A kırmızı.
  60 px şeridi kontrol sayfasında okunuyor.
- **Yerleşim taslağı** (1280×720): tahta + çerçeve %85,8 Y, alt kenar %86,9, genişlik %53,8, hücre 87,3 px; kral 0,38 ölçekte sağ direğe
  tutunur, kulak ucu ekranın tepesinde (y 4), tamamı ekranda.
- **Parlaklık:** uzak arka plan V 120 / tahta zemini V 51 (2,35×); yakın yürüme yolu V 77 (koyu sakin, siyah değil), yürüme yolu üst kenarı %85,6 Y.
- **Kapak:** 3:4 ön plan kutusu %2,9–97,1 G, %5,2–99,2 Y; arka plan kenar V %74 (3:4) / %81 (16:9).
- **Maskot iskeleti:** `parcalar.json` göreli x/y/rot'tan geri kurulan pivotlar çözücüyle en çok 0,08 birim farklı.

## Maskot montajı (kesme kukla, mesh bükme yok)
Parçalar 3 sayfada K2 maskotu referans verilerek üretildi (gövde, baş, çete). Omuz kökleri kürk yakanın altında, kalça kökleri torso altında,
kulak ve çene başın altında, pelerin iki yarısının dikişi torso arkasında. Çizim sırası: kuyruk 0 < pelerin 1 < bacaklar 2 < torso 3 < kollar 4 <
zincir 5 < yaka 6 < sağ ön kol 6,5 < kulaklar 7 < çene 7,5 < kalkık ön kol 7,8 < baş 8 < kaş/göz kapağı/taç 9. Kalkık kolun üst kolu başın
arkasında kalır; ön kol başın arkasından çıkıp pençeyi direğe takar (yüzü örten nesne yok). Ağız takası yalnız `jaw`↔`jaw_laugh`, göz kırpma
`lidN/lidF`. Önerilen sahne: `k.araya(cerceve, 3)` (pelerin, bacak, torso direğin arkasında; pençe önünde). `art/maskot-birlesik.png` tam boy
ve baş 0,8 ölçekte gözle görüldü: kopuk uzuv yok, el sayısı doğru (4 parmak + başparmak), yüz açık.

## Kararlar (karar: ajan; ayrıca `SEF-NOTLARI.md`)
- Harfler K2'nin `quality=high` kesiminden alındı (yeniden üretilmedi); yüksekler + WILD/BONUS hikâye parçalarıyla yeniden üretildi.
- Tahta çerçevesi ve logo K2 `tahta_v1` / `logo_v1`'den (high, şeffaf); çerçeve K2 9-dilim yöntemiyle 2× çıkarıldı.
- Kralın başı profil (sola bakar); kral direğin hemen sağında durur, pençe köşe yerine direğin üst kısmına takılı (kulaklar ekrana sığsın diye).
- Kapak gradyanı `#0F5B5C` (otomatik ton zeytin yeşili çıktı).

## Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan `gpt-image-2.6-sunburst`, hepsi `quality=high`, CAP 1,85)
Bu aşama 12 çağrı **0,611 $** (semboller 2 × ~0,059, maskot 3 × ~0,059, arka plan 0,034, sahne nesneleri 0,043, amblemler 0,043, kapak
4 katman 0,196). K2 0,338 $ ile oyunun toplamı **0,949 $** / 1,85 $ (kalan ~0,90 $). Çöpe giden üretim yok; yeniden deneme olmadı.

## Doğrulanmadı
- Sanat oyunun içinde (Pixi, kit-kur sonrası) görülmedi: yerleşim yalnız PIL taslağı; maskotun oyunda tam boy görülmesi birleştirme ajanında.
- Klipler/animasyon yok (birleştirme ajanının işi); `parcalar.json` yalnız dinlenme pozu ve pivot önerisi.
- Düğümde 5.–8. farelerin yeri öneri (8 fare kalabalık); `math/OLAYLAR.md` henüz yoktu, ek sembol istenmedi.
- `kapak-izgara.py izgara` son katmanlarla koşulmadı (K2 taslağıyla yapıldı); Studio editörüne yüklenmedi.
- Bonus amblemlerinin üst/alt kenarı sayfa kenarına 1 px değiyor (daire 1 px düzleşmiş olabilir, gözle fark edilmedi).
- fg-3x4'te sağ omuzdaki çete faresi kenara yakın (%97); fg-16x9'da taç üst kenara değiyor (tam yükseklik kuralı gereği).
- webp dokuların kit yükleyicisiyle yüklenmesi denenmedi.

## 2 Aralık 2026 gece düzeltmesi (sahibin kırmızı bayrağı: boru suyu, "kask + taç", kayıkçı fare; bonus giriş sahneleri)
- Yeni üretim 8 çağrı **0,261 $** (`art/gen/spend.jsonl`): giriş plakaları `giris_race/court/king` (16:9, medium, karaktersiz, K2 karesi
  referans, 3 × ~0,038), boyalı adlar `ad_race/ad_court/ad_king` + `free_spins` (1536×512 şeffaf, logo referans, 4 × ~0,0245),
  `zincir_halka` (zincir + kelepçeli halka, 0,048). Yazımlar gözle kontrol edildi: RAT RACE, SEWER COURT, KING OF THE DRAINS, FREE SPINS.
  Oyunun toplamı **1,211 $** / 1,85 $ (kalan ~0,64 $). Çöpe giden üretim yok.
  Denetim turu ve bonus toplam sahnesi (2 Ara gece): yeni görsel üretilmedi (yığın = var olan `coins`, düğüm kodla, toplam sahnesi giriş sanatı).
- Kesim: `python art/giris-kes.py` → `game/assets/art/giris/{race,court,king}.webp` (1536×864), `ad_*.webp`, `free_spins.webp`;
  `game/assets/art/sahne/{zincir,halka}.webp` (bağlı parçalara göre). Halkanın tutma noktası (220, 534) / 441×575.
- Kaldırılanlar (oyunda kullanılmıyor): `sahne/stream.webp` (dış yüzeyden akan su), `sahne/boat.webp` (kayıkçı fare).
- Maskot yeniden boyanmadı: "kask" lamba kafesiydi (bkz. `SEF-NOTLARI.md`). Anatomi sayımı `qa/kanit/anatomi.md`.
- 2. denetim (3 Ara): plakadaki boyalı paralar silindi (`build.py para_sil`, yalnız `scene()` koşuldu: `sahne/arka_*.jpg`, `arka_yakin.webp`).
  Harcama yok; toplam hâlâ 1,211 $.
