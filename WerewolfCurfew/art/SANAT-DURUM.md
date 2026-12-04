DURUM: bitti

# AW27 Werewolf Curfew — son sanat (2 Aralık 2026, sanat ajanı)

K2 stili kilitli (AW dolgun hacimli stilize boyama, ince koyu kontur). Bütün dosyalar `art/gen/raw/*.png` sayfalarından
`art/tools/build.py` ile kesildi (bağlı parçaya göre, düz çizgiyle dilim yok) ve kodla dizildi. Yeniden üretmek: `art/` içinden
`python tools/build.py` (≈25 sn), kontrol sayfası `python tools/kontrol.py` → `orkestra/kanit02/AW27-sanat.jpg`.
**Bütün yerleşim sayıları `art/out/layout.json`'da** (1280×720 tasarım pikseli; dokular 1,5×, semboller 256 tuval).

## Ölçüler (sayılar `art/out/layout.json` → `olcum` ve `art/out/olcum-studio.json`'dan)
| Ölçü | Değer | Hedef |
|---|---|---|
| Tahta + çerçeve yüksekliği | **%86,5 Y** (y 0–622,7; bar levhası 628'de başlar, çerçeve bara girmez) | ≥ %74 |
| Çerçeve genişliği | %51,9 G (308,8–972,8); maskotla %63,4 G | şef: ~%55–58 |
| Izgara | 6×5, hücre **88**, x 376–904, y 133,2–573,2 | |
| Sembol doluluğu (uzun kenar / kare hücre) | 12 sembolde **%86,3–87,1**, ortanca %87,1; stüdyo betiği oyun düzeninde %85 | ≥ %84 |
| Zemin / tahta parlaklığı (stüdyo betiği) | 66,3 / 40,4 = **1,64×** | 1,5–3,3× |
| Canlı piksel / koyu piksel / boş siyah | %25,7 / %2,5 / %0,3 | ≥ %12 / ≤ %15 / %0 |
| En büyük ton kutusu | %50 (gece mavisi; K2'de de %49, bilgi) | ≤ %40 |
| 60 px şerit | kontrol sayfasında; 12'si gözle ayrılıyor | |

## Dosyalar (`game/assets/art/`, 81 dosya, 1,8 MB)
- **Semboller `sym/`** (256×256, nesne tuvalin %87'si, ortalı; sprite boyu = hücre). Kimlikler sanat kimliği, matematik başka
  numara verirse eşle: L1 `10` mavi · L2 `J` yeşil · L3 `Q` mor · L4 `K` kırmızı · L5 `A` sarı · H1 gümüş kurşun · H2 kırmızı başlık ·
  H3 korkmuş kuzu · H4 meşale · H5 kurtboğan · W pençe madalyonu (WILD yazılı) · S ay madalyonu (BONUS yazılı).
  Parçalı olanlar parçalardan **kuruldu** (tam resim = parçaların üst üste hali, aynı 256 tuvalde aynı yerde):
  H1 `casing` + `tip` (kurşun fırlar) · H3 `head` + `earL` + `earR` (kulak pivotu `pivot256`) · H4 `handle` + `flame` (alev taban
  pivotu) · W `medallion` + `paw` (pençe madalyondan fırlar) · S `medallion` + `moon` (ay döner/parlar). Yardımcı: H5 `blossom`
  (çiçek saçılır), H2 `gouge` (pençe izi; pençe wild hücresinde de kullanılır). Harfler tek doku (ez-uzat + ışık kodla).
- **Tahta `board/`**: `frame.webp` (barikatlı han kapısı çerçevesi, ön katman, açıklık şeffaf; taş lento, ay penceresi deliği,
  kırık sağ üst köşe, sağ direkte delik, pençe izleri, demir sürgü), `planks.webp` (koyu düz meşe kapı kanadı, kodla boyandı,
  ortalama V 37; 5 derz tam sütun çizgilerinde, hücre kutusu yok). Ay penceresi merkezi (640,9, 65,1) r 37,7; direk deliği (936, 291,3).
- **Ay evreleri `fx/moon_p0_new … p4_full`** (×1 ×2 ×5 ×10 ×25) + `moon_p5_blood` (Unhinged ×100): pencerenin arkasına,
  çap = 2,15·r. Evre geçişi çapraz geçiş + `glow_silver`.
- **Arka plan `bg/`**: `far_land` (1920×1080, aydınlık sisli köy meydanı, kilise kulesi; alt %15 sakin koyu-mavi kaldırım, barın
  altında sürer), `far_port` (dikey kırpım). Büyük yavaş hareket için ayrı nesneler: `inn_sign` + `bracket` (tabela üst
  halkalardan ±6° sallanır, 4,5–6 sn), `cloud_a/b` (ay ışıklı bulutlar sağa kayar), `fog` (alt sis bandı salınır), `lantern`
  (cam ışığı nefes alır), `barricade` (sol alt fıçı-sandık-yaba yığını). `fx/beam` (gezinen ay huzmesi), `fx/bat_body` +
  `bat_wingL/R` (5–12 sn'de bir geçen yarasa; kanat pivotları omuzda). Yer, pivot ve hareket önerisi `layout.json` → `background`.
- **Efekt `fx/`**: `hole_rim` (kıymık halkası, ön kolun kökünü örter), `splinter_a/b/c`, `nail`, `slash_light` (pençe ışığı),
  `spark`, `bell` (Curfew Bell girişi), `glow_silver/amber/red` (add).
- **Logo `logo/`**: `logo.webp` (1000 px) + `logo_512.webp`; yazım **WEREWOLF / CURFEW** doğru (gözle bakıldı), içinde pençe
  kesikleri, hilal ve harfin üstünde gece takkesi (espri). Yatayda sol üst x 18 y 16, en 256 (%20 G).
- **Bonus `bonus/`** (384 px yuvarlak amblem, yazısız): `howl` (Ante), `onebadnight`, `curfewbell`, `fullmoon`, `mysterymoon`
  (Mystery kartı/girişi), `unhinged` (gizli). Işık: `fx/glow_*`.
- **Maskot `maskot/`**: 14 kesme kukla parçası + `parcalar.json` (aşağıda). Birleşik önizleme `art/maskot-birlesik.png`.

## Maskot (kurt adam, eski hancı) — 14 parça, montaj
`shoulders` · `earL` · `earR` · `head` (alt çenesiz, göz bebeksiz sarı göz) · `jaw` (dil + alt dişler) · `pupil` · `lid` (göz kırpma,
gizli) · `mane` (boyun yelesi) · `cap` (gece takkesi) · `pompom` · `forearm` (yırtık ekose yenli ön kol) · `hand` (kavrayan el, 4 parmak
+ başparmak) · `hand_open` (açık pençe, gizli; hamlede ≥ 4 karede çapraz geçiş) · `hole_rim` (direkteki kıymık halkası).
Hiyerarşi: shoulders → head → (earL, earR → cap → pompom, jaw, pupil, lid); shoulders → mane; forearm → hand/hand_open.
Montaj: baş çerçevenin kırık sağ üst köşesinden çıkar; omuzlar (z 0) kapı kanadının arkasında, yalnız kırık köşeden görünür
(sağa taşan kısmı dokudan kesildi); yele boyun eklemini, kafa kürkü çene ve kulak köklerini örter; takke sağ kulağın üstünde.
Kol sağ direkteki delikten çıkar: ön kolun yen kökü `hole_rim`'in altında, el bileği ön kol püskülünün altında, el direği kavrar.
Pupil ve göz kapağı sarı gözün yerine renkle bulunup oturtuldu. Yaylar, yay aralıkları (`arcs`) ve parent'a göre x,y `parcalar.json`'da.
Gözle bakıldı (`maskot-birlesik.png`, sahne içinde `art/out/sahne_land.png`): yüzü örten nesne yok, kopuk uzuv yok.

## Kapak (`store/`)
`bg-3x4.png` 1224×1632, `bg-16x9.png` 1920×1080 (parlak dolunaylı köy, içten kırılmış han kapısı; yazı/ızgara/koyu kenar yok,
kenar V 155/144), `fg-3x4.png` 1224×1632 şeffaf (kurt adam tuvali doldurur: kutu 0–1221 × 14–1624, yüz üst %45'te, elde kırık
barikat tahtası), `fg-16x9.png` 1920×1080 şeffaf (ayrı üretim; sağda, sola uzanan pençe). Gradyan ve önizlemeler `store/KAPAK.md`.
Izgara testi yeniden: `store/kapak-izgara.jpg` (anahtar `.anahtar.txt`, açılmadı; sahibe sorulmadı).

## Harcama (`art/gen/spend.jsonl`, OpenAI doğrudan `gpt-image-2.6-sunburst`, tahmini)
K2 0,2497 $ + bu aşama 14 çağrı 0,7489 $ = **toplam 0,9986 $** (tavan 1,85 $). Çağrılar: m1_bas, m2_govde (maskot parçaları),
s2_parcalar (sembol parçaları), t1_kapi (ilk çerçeve; lento çok yüksek çıktı, yalnız t1b'nin referansı oldu), t1b_kapi (son çerçeve),
b1_uzak, b2_on, f1_efekt, t2_logo, n1_bonus, k3_fg34, k4_fg169, k5_bg34, k6_bg169. Semboller K2'deki `semboller_v1` (high, şeffaf) sayfasından.

## Doğrulanmadı
- Sahne hareketi: parçalar kodla oynatılmadı (birleştirme ajanının işi); kesim, pivot ve katman sırası yalnız durağan önizlemede.
- Dikey düzen yalnız öneri (`layout.json` → `port`, `art/out/sahne_port.png`): grup ölçeği 0,867, hücre 76.
- Kapak ızgara testinin cevabı (sahip bakmadı). Kit barının gerçek görünümü (önizlemede yer tutucu kutu).

## Düzeltme turu 2 Aralık 2026 gecesi (v0.2.0)
- **Maskot v2 (zorunlu yeniden boyama):** `art/gen/raw/m4_tam.png` (tek parça bütün figür: baş, gövde, iki kol, sağ el kapı direğinde,
  sol el göğüs önünde; takke ve ekose aynı) → aynı figürden parça sayfası `m5_parcalar.png` → `art/tools/maskot_v2.py kes`:
  `maskot/{torso,armR,handR,handR_open,armL,handL}.webp` + `v2.json` (eklemler). Baş parçaları (m1) aynı. Eski parçalar
  (`forearm`, `hand`, `hand_open`, `hole_rim`, `shoulders`, `parcalar.json`, `fx/hole_rim`) oyundan çıktı → `art/eski-maskot-v1/`.
  Anatomi sayımı `qa/kanit/anatomi.md`.
- **Bonus girişi sahneleri:** plakalar `g1_bell`, `g2_full`, `g3_unh` (1536×864, yazısız) → `giris/bg_*.webp`; boyalı adlar `n2_adlar`
  (CURFEW BELL / FULL MOON / UNHINGED / FREE SPINS, logo harf stili) → `giris/ad_*.webp`; boyalı rakamlar `n3_rakam` (0–9) →
  `giris/rakam.webp` + `rakam.json` (`art/tools/giris.py`). Çan `fx/bell`, aylar `fx/moon_p4_full` / `moon_p5_blood`, kapı kalasları
  kapı çerçevesinin kendi tahta direklerinden kesilir (yeni görsel değil). Klasör 736 KB.
- **Harcama (`art/gen/spend.jsonl`, 27 çağrı):** bu tur 7 görsel 0,322 $; oyunun toplamı **1,380 $ / 1,85 $**.

## Bağımsız denetim düzeltmesi (2 Aralık gecesi)
- **Unhinged kapısı:** `t3_kapi_unh` (boyalı ahşap kapı, ref `g3_unh`) → `art/tools/kapi_unh.py` kapı boşluğu şekline kesip 3 dikey +
  2 yatay pürüzlü çatlakla 12 parçaya böler → `giris/kapi_0..11.webp` + `kapi.json` (önizleme `art/out/kapi_unh_onizleme.jpg`).
  Eski "kapı" (çerçeve direğinin iki kopyası) kalktı.
- **WILD şeridi:** `t4_wild_serit` (kalın WILD yazılı şerit, ref `ref_W`) → `sym/W.webp`, `sym/W_medallion.webp`, `sym/c/W_medallion.webp`.
- **Çan asılı:** `bg_bell` plakasından kesilen `giris/bell_kiris.webp`, `giris/bell_pervaz.webp` (yeni görsel değil).
- **Elle düzeltmeler** (asıllar `art/denetim-oncesi/`): `board/frame.webp` yüzen ada silindi; `maskot/torso.webp` alt 56 px yumuşak bitiş.
- **Harcama:** bu tur 2 görsel 0,100 $; oyunun toplamı **1,480 $ / 1,85 $** (29 çağrı).

## 2. denetim düzeltmesi (3 Aralık)
- **Unhinged ön katmanı:** `giris/unh_on.webp` + `unh_on.json`, `bg_unh` plakasından kesildi (`art/tools/unh_on.py`, yeni görsel değil).
- **Full Moon tabelasız:** `t5_full_tabelasiz` (ref `ref_full_tabela`, 0,054 $) → `giris/bg_full.webp` yalnız tabela alanı
  (`art/tools/full_tabelasiz.py`, asıl `art/denetim-oncesi/giris/bg_full.webp`).
- **WILD şeridi büyük:** `art/tools/wild_serit.py` (aynı `t4_wild_serit`, 252 px, 1,12 boy).
- **Harcama:** bu tur 1 görsel 0,054 $; oyunun toplamı **1,535 $ / 1,85 $** (30 çağrı).
