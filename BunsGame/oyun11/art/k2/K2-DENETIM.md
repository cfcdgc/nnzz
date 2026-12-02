# BG32 Rat Knotwork — K2 denetimi (2 Aralık 2026, K2 ajanı)

Ölçüm karesi: `k2-dizilim.png` (parçalar ayrı üretildi, `dizilim.py` ile kodla dizildi). Stil hedefi: `k2-kare.png` (tek istemle
tam ekran, `art/gen/raw/k2_v2.png`, high; v1 medium taslak kuyruk kusuru ve turuncu tek ton yüzünden bırakıldı). Kontrol sayfası `<kök>/orkestra/kanit02/BG32-k2.jpg`.
Ölçüm aracı: `python orkestra/referans/bizim-fark-olcum.py <kare> ox0 oy0 ox1 oy1 ix0 iy0 ix1 iy1 7 6`
(dizilim kutuları 297 8 983 632 / 331 58 949 588; k2-kare v2 290 15 962 638 / 327 90 925 600; v1 306 25 996 638 / 356 106 962 600).

## (a) HEDEF-TARZ §3 eski tarz belirtileri
| Belirti | Durum |
|---|---|
| Maskot tahtanın yanında durur/oturur, dokunmaz, iş yapmaz | **yok**: kral sağ direğe tutunur, pençesi sağ üst köşeye takılı; kuyruğu çarpan düğümünü taşır |
| Yarı gerçekçi / yağlı boya / gerçekçi insan (oyun ekranı) | **yok**: kalın konturlu cel; insan yok (kapak yarı gerçekçi, §4 muafiyeti) |
| Altın-kahve tek ton, koyu ciddi hava; her hücre süslü çerçevede | **yok**: tek ton payı %39, hücre kutusu yok, ızgara aralıkları ince çubuk |
| İnce serifli, işlemeli, hepsi altın harf semboller | **yok**: tombul perçinli harfler, beş ayrı renk |
| "Logo sol üst + tahta + sağda yarım boy maskot" kalıbı tek başına | **yok**: maskot tahtanın parçası (direk + köşe + düğüm çarpanı); fikir tahtada |
| Tahta süs çerçeve, iş görmüyor | **yok**: tahta ızgaradır; kazananlar ızgaradan aşağı çekilir, düğüm çarpandır |

## (b) gorsel-kurallar §6 — sayılarla
| # | Madde | Dizilim | k2-kare (v2) | v1 (bırakıldı) | Sınır |
|---|---|---|---|---|---|
| 1 | Fikir okunuyor; maskot tahtaya değer, iş yapar | evet (köşe pençesi, düğüm x4) | evet (pençe kumbarayı hücreden çekiyor) | evet | — |
| 2 | Tahta + çerçeve yüksekliği / boş siyah şerit | **%86,7** Y (alt kenar %87,8) / %0,0 | %86,5 (alt %88,6) / %0,1 | %85,1 / %0,1 | ≥ %80 / %0 |
| 3 | Sembol doluluğu (uzun kenar/hücre); hücre | **%85**, 88 px; tek nesne, ayrı renk/siluet; 60 px şeridi `semboller-tahta.png` altında okunuyor | %75 | %77, 87×82 px | ≥ %84 |
| 4 | Koyu (V<0,10) / canlı / en büyük ton payı | **%6,7 / %20,2 / %39** (sıcak 10–50° payı %26) | %16,4 / %26,8 / %29 | %24,7 / %41,0 / %57 | ≤ 15 / ≥ 12 / ≤ 40 |
| 5 | Arka plan tahtadan parlak, az ayrıntılı | zemin V 52,9 / tahta zemini V 20 (2,6×); ayrıntı oranı 0,83 | 52,8 / 44,1; 0,85 | 62,0 / 36,9; 0,99 | 1,5–3,3×; ~0,5 |
| 6 | Karikatür, AI kusuru yok | cel; el/parmak sayıldı (4 parmak), kuyruk kalçadan çıkıyor, harfler doğru (RAT KNOTWORK, WILD, BONUS) | kuyruk gövdenin alt ucundan, pelerin altından çıkıyor (kabul; oyunda kalça arkası) | **kusur**: kuyruk göbekten | — |
| 7 | Dalganın diğer oyunlarına / OYUNLAR.md'ye benzemiyor | aşağıda (c) | — | — | — |
| 8 | Yerleşim kodla dizildi | evet: model çerçeveyi %11 kalın çizdi, 9 dilimle %5'e inceltildi | model kendi yerleşimi (sembol %75, koyu %16,4) | — | — |
Notlar: ayrıntı oranı 0,83, ölçüm "tahta dışı"nı alıyor ve kral + logo oraya düşüyor; arka plan levhası 2,2 px bulanık ve
%15 daha az doygun. Kral+logo hariç ölçülmedi. Bar bölgesi (alt %12): koyu arduvaz taş yürüme yolu + turkuaz su, bar çizilmedi.

## (c) Fark
Dalga: kurt adam/han kapısı (mavi-gümüş), cin/lamba (turkuaz-macenta), jaguar/piramit (obsidyen-yeşim), ahtapot/kumar masası
(bordo-mercan), Medusa/heykel kaidesi (tunç-mor); bu oyun **fare/dikey dökme demir ızgara, turkuaz tünel + pas + sodyum sarısı**,
tek küme+tumble. OYUNLAR.md'de en yakın Gearwhisker (Buns teneke kurmalı fare, oyuncak atölyesi): burada tüylü, canlı, tehditkâr
çete patronu, metal/oyuncak parçası yok; Roll Model (küme, büyüyen top) → burada büyüyen şey canlı fare düğümü.
Ad: `stake-adlar-2aralik.txt`'de "knot" 0; "RAT KINGS FEAST" (Neurogames) var: ad farklı, ama "Rat King" maskotu konuca yakın (risk, şef bilsin).

## (d) Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan, `gpt-image-2.6-sunburst`, CAP 0,45)
| Çağrı | Kalite | Boyut | $ |
|---|---|---|---|
| k2_v1 (tam kare taslak) | medium | 1536×864 | 0,0368 |
| k2_v2 (tam kare, teslim) | high | 1536×864 | 0,0417 |
| arkaplan_v1 | medium | 1536×864 | 0,0293 |
| tahta_v1 (şeffaf) | high | 1280×1136 | 0,0546 |
| semboller_v1 (şeffaf) | high | 1536×1024 | 0,0439 |
| maskot_v1 (şeffaf) | high | 1024×1536 | 0,0439 |
| kapak_v1 | high | 1152×1536 | 0,0509 |
| logo_v1 (şeffaf) | high | 1024×768 | 0,0371 |
| **Toplam** | | | **0,3382** (tahmini, token fiyatından; K2 tavanı 0,45) |
Oyunun 1,85 $ tavanından kalan: ~1,51 $.

## Kapak
`kapak-taslak.png` 1224×1632 (model 1152×1536'dan büyütüldü): göğüsten yukarı, yüz üst yarıda büyük, izleyiciye bakıyor, altın
dişleriyle sikkeyi ısırıyor, omzunda düğümlü kuyruk + iki çete faresi; yarı gerçekçi; arka plan parlak sodyum ışıklı tünel, yazı yok.
Izgara: `kapak-izgara.jpg` (anahtar `.anahtar.txt` açılmadı; şef bakar). Ayrı `fg-3x4.png` / `fg-16x9.png` katmanları henüz yok (kapak aşaması).
