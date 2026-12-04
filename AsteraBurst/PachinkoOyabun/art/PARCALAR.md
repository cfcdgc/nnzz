# AB2 Pachinko Oyabun — parça listesi (sanat ajanı, 1 Aralık 2026)

Sahne ajanı bunu okur. Bütün parçalar `art/parca/<grup>/`; boyutlar piksel (doku = kaynak; oyunda küçültülür, büyütülmez).
Pivot = parça kutusunda 0..1 kesir; "nokta" = ebeveyn parçanın kendi pikselinde konum. Katman sırası aşağıdan yukarı.
Kesim: bağlı bileşen (düz çizgiyle dilim yok), `art/gen/araclar/parcala.py` + `rakam.py`; yeniden üretim `python art/gen/araclar/parcala.py .`
(oyun klasöründen). Kontrol sayfası `qa/sanat/kontrol.jpg`, parçalardan kurulmuş ekran `qa/sanat/ekran-1280.png`, kukla tam boy
`qa/sanat/kukla-tam.png` (`kontrol.py` içindeki `RIG` tablosu kuklanın referans kurulumudur).
Not: `art/gen/tahta-kontrol.py` K2'nin eski kesim betiği; yeniden çalıştırılırsa `art/parca/` köküne eski kopyaları yazar, çalıştırma.

## 1. Makine (`makine/`), katman sırası
| Parça | Boyut | Pivot / yerleşim | Katman ve not |
|---|---|---|---|
| `civi_zemin_genis.jpg` / `civi_zemin_dikey.jpg` | 1536×902 / 1024×1536 | pencere kutusuna sığdır | en alt: çivi alanı zemini (çivisiz, alt %15 koyu bant cepler için) |
| `civi.png` | 38×65 | (0.5, 0.2) baş | tek çivi; koordinat tablosundan dizilir (oyunda ~9×16). Altın topla karışmasın diye çiviye soğuk ton (tint) verilebilir |
| `ekran_cerceve.png` | 565×253 | pencereler px: (58,57)-(188,200), (216,57)-(346,200), (374,57)-(503,200) | dijital 3 makara çerçevesi; pencereler **saydam**, kutular arkasında şerit olarak kayar (maskeyle pencereye kırp) |
| `kutu_kapali / kutu_cam / kutu_mor / kutu_yesil / kutu_kirmizi / kutu_mavi / kutu_beyaz / kutu_altin` | ~210×151 (yeni üçü ~276×196) | (0.5, 0.5) | makara ışık durumları: kapalı + 6 renk (camgöbeği, magenta, yeşil, kırmızı, mavi, inci beyazı) + altın (Fever). Yeni üçü biraz büyük kesildi: aynı kutuya ölçekle |
| `lale_govde.png` | 270×237 | (0.5, 0.35) | Start lalesi gövdesi (kap + krom sap, içi ışıklı) |
| `lale_yaprak_sol.png` / `lale_yaprak_sag.png` | 219×230 / 218×231 | menteşe pimi: sol (0.84, 0.89), sağ (0.17, 0.89) | gövdenin **önünde**; menteşeler gövde kabının ağzına (~(0.30, 0.22) ve (0.70, 0.22), sahnede ince ayar). Kapalı ≈ ±0°, açık ≈ ∓25–35°. Hazır tam pozlar `lale_kapali.png`, `lale_acik.png` (K2 kesimi) yedek |
| `cep_celik / cep_cam / cep_neon` | ~258×157 | (0.5, 0.5) | 9 cep levhası, boş; üç değer basamağı = üç malzeme (çelik düşük, camgöbeği emaye orta, magenta neon + altın kenar yüksek). Oyunda ≥ 60 px genişlik (kontrolde 70×50) |
| `ray.png` | 965×85 | yatay | cep sırasının altındaki krom ray (kontrolde ince bant olarak çekildi) |
| `bolme.png` | 73×169 | (0.5, 1.0) | cep ayırıcı direk (8 adet) |
| `cam_yansima_genis.png` / `cam_yansima_dikey.png` | 1261×741 / 787×912 | pencere kutusunun tam boyu | cam parlaması, saydam (kodla üretildi); çivi ve topların **üstünde**, gövdenin altında |
| `govde_genis.png` | 1536×1424 | pencere px (137,322)-(1398,1063); tepsi yuvası ≈ (136..1218, 1156..1323), kol yuvası merkezi ≈ (1347,1240) (göz ölçümü) | **yatay ekran gövdesi** (krom/neon çerçeve, taç, alt panel). Pencere saydam. Kontrolde 820 px genişlik: pencere 657×395, 9 cep × 70 px |
| `govde_dikey.png` | 1024×1536 | pencere px (116,272)-(903,1184); tepsi yuvası ≈ (112..784, 1280..1456), kol yuvası ≈ (864,1368) (göz ölçümü) | dikey ekran gövdesi (720 genişlikte pencere ~553 px → 9 cep ~60 px, sınırda) |
| `govde_genis_neon.png` / `govde_dikey_neon.png` | gövdeyle aynı | gövdeyle birebir hizalı | neon tüplerin ışık katmanı (`add`), nabız / Fever'da renk dalgası; alt panelde birkaç zayıf leke kalabilir |
| `tepsi.png` | 800×265 | (0.5, 0.7) | alt tepsi, dolu gümüş toplar; yuvaya **orantılı** ölçekle (kontrolde yükseklik 128) |
| `kol_taban.png`, `kol_kadran.png` | 236×241, 372×243 | taban (0.5,0.5); kadran (0.32, 0.5) dönme merkezi | atış kolu; kadran tabanın üstünde döner. Yakuza tuttuğunda topuz eldeki parçadadır (aşağıda) |

## 2. Rakam atlası (`rakam/`)
`atlas_celik.png|json`, `atlas_cam.png|json`, `atlas_neon.png|json` (+ tek tek `<malzeme>_<karakter>.png`). Karakterler `0–9`, `x`, `dot` (.), `K`.
JSON: `frames[k] = {x, y, w, h}` ortak taban çizgisiyle, `baseline`, `lineHeight`. Konturlar kalın olduğu için harfleri ~6 px (kaynak) **üst
üste** bindir. 60–70 px cepte `1K`, `25`, `1.5` okunuyor (`qa/sanat/ekran-1280.png`). Basamak → malzeme: düşük çelik, orta cam, yüksek neon.

## 3. Toplar (`top/`)
| Parça | Boyut | Pivot | Not |
|---|---|---|---|
| `top_gumus.png` | 170×170 | merkez | gümüş top (oyunda ~22–26 px) |
| `top_parlama.png` | 128×128 | merkez | ayrı parlama katmanı (`add`), topun üst-sol vurgusunda döner/çakar |
| `top_altin.png` | 199×196 | merkez | altın top (kendi ince halesi var; ~26–28 px, gümüşten büyük) |
| `top_altin_hale.png` | 256×256 | merkez | altın topun nabız atan halesi (`add`) |
| `iz_altin.png` / `iz_gumus.png` | 96×384 / 64×256 | (0.5, 1.0) baş altta | ışık izi; hız yönüne döndür, boyu hızla uzar |
| `top_iz.png` | 250×208 | — | K2 kesimi (top + izi tek resim), yedek |
| `efekt/civi_isik.png` | 128×128 | merkez | top değince çivi parlaması |
| `efekt/cam_halka.png` | 512×512 | merkez | yumruk anında camda ışık halkası |

## 4. Yakuza kuklası (`kukla/`)
Kural: ağ bükme yok, uzuv ek yerleri giysi kenarının altında. Kurulum `kontrol.py` `RIG` (gövde pikselinde; z negatif = gövdenin arkasında).
| Parça | Boyut | Pivot | Ebeveyn, nokta | z | Not |
|---|---|---|---|---|---|
| `bacak_tekme.png` | 888×304 | (0.93, 0.35) kalça | govde (430, 700) | -4 | dinlenmede gizli; Jackpot'ta dönüp öne fırlar (ceket eteğinin altından) |
| `kol_alt_yumruk.png` | 491×181 | (0.96, 0.55) dirsek | kol_ust_yumruk (40, 112) = manşet ağzı | -3 | önkol + yumruk tek parça; vuruş noktası ≈ (0.08, 0.5) |
| `kol_ust_yumruk.png` | 384×218 | (0.96, 0.50) omuz | govde (120, 250) | -2 | kıvrılmış gömlek kolu; omuz ucu ceketin altında. Dinlenme açısı +48° (yumruk camın üst-sağına) |
| `govde.png` | 663×824 | (0.5, 1.0) | — | 0 | başsız, kolsuz gövde (ceket omuzlarda pelerin gibi). Alt kesik kenar ekran altında kalmalı |
| `kol_alt_kol.png` | 496×273 | (0.93, 0.20) dirsek | govde (522, 318) = sağ kol ağzı | 1 | önkol + topuzu kavrayan el tek parça (topuz elle birlikte); dinlenme +14° |
| `govde_kol_agzi.png` | 127×163 | sol üst köşe | govde (450, 220) | 2 | gövdeden kesilmiş kol ağzı halkası: önkolun dirsek ucunu örter (ek yeri görünmez). Gövdeyle birlikte hareket eder |
| `bas_sirit / bas_gergin / bas_ofke / bas_kahkaha` | ~308×432 | (0.50, 0.95) çene altı | govde (318, 100) boyun | 3 | boşta / öngerilim (kaşlar çatık, ter) / öfke / kahkaha; doku takası yalnız ifade değişimi için |
| `bas_fever.png` | 298×394 | (0.50, 0.97) | aynı | 3 | Fever/Kakuhen: oni maskesi yüzde, gözler magenta. Ölçek aynı (1,0); hizası oyunda kontrol edilmeli |
| `kol_ust_kol.png` | 263×352 | (0.62, 0.07) | (kullanılmıyor) | — | yedek üst kol (sarkık kol pozu gerekirse, ucu ceketin altına) |
Ölçek: kontrolde kukla 0,56 (yüz ~170 px). Gövde sağda, makinenin sağ kenarına yaslanır; yumruk camın üst-sağına, el kol yuvasına uzanır.
`k2/` klasörü K2'nin kesimleri (`k2_bas_sirit`, `k2_bas_kukre`, `k2_durtme`, `k2_civi`): yalnız arşiv, kuklada kullanma (ölçek farklı).

## 5. Arka plan (`arka/`)
| Parça | Boyut | Not |
|---|---|---|
| `bg_16x9.jpg` / `bg_9x16.jpg` | 2048×1152 / 1152×2048 | yağmurlu salon + sokak, soluk, ortası boş (makinenin arkası); en alt katman |
| `bg_fever_16x9.jpg`, `bg_kakuhen_16x9.jpg` | 2048×1152 | aynı sahne boyanmış ışık değişimi (Fever pembe-kırmızı, Kakuhen camgöbeği-mavi); taban üstüne çapraz geçiş |
| `bg_fever_9x16.jpg`, `bg_kakuhen_9x16.jpg` | 1152×2048 | dikey sürüm **renk aktarımıyla** (kodla, 16:9 çiftinden) üretildi, boyanmadı |
| `isik_jackpot_16x9.png` / `_9x16.png` | 1920×1080 / 1080×1920 | Oyabun's Jackpot altın ışınları, saydam (`add`), yavaş döner/nabız |
| `fener_kirmizi / fener_magenta / fener_lila` | ~315×580 | pivot (0.5, 0.0) kanca: sallanan asılı fenerler (yaylı) |
| `neon_ok / neon_yildiz / neon_halka / neon_boynuz_sol / neon_boynuz_sag / neon_simsek` | 146–307 px | yazısız neon tabelalar, pivot dirsek (sol kenar orta); alpha/tint ile yanıp söner |
| `yagmur.png` | 512×512 | her yöne döşenir; aşağı-sola kaydır (iki hızda iki kat) |
| `sis.png` | 1024×256 | yatay döşenir; yavaş sürüklenen pus |
Katman: bg → sis → neon tabelalar → fenerler → yağmur → (makine) → Fever/Kakuhen/Jackpot ışığı.

## 6. Logo ve arayüz yuvaları
| Parça | Boyut | Yuva |
|---|---|---|
| `logo/logo.png` | 1517×836 | kit logo yuvası (sol üst ~%20 G); yazım `PACHINKO OYABUN` |
| `arayuz/amblem_fever.png` | 492×505 | alım kartı amblemi: Fever (~100×) |
| `arayuz/amblem_kakuhen.png` | 499×505 | alım kartı amblemi: Kakuhen (~300×) |
| `arayuz/amblem_genis_lale.png` | 503×505 | ante amblemi: Wide Tulip |
| `arayuz/kart_fever.png`, `kart_kakuhen.png`, `kart_jackpot.png` | ~497×533 | özel tur giriş/toplam kartı görselleri (Fever, Kakuhen, doğal Oyabun's Jackpot) |
| `arayuz/panel_lale_makara.png`, `panel_risk_cep.png`, `panel_kakuhen_altin_top.png` | ~471×469 | giriş ekranı 3 paneli (Start lalesi + makara; risk/cep sırası; Kakuhen/altın top) |
Hepsi yazısız. Mystery kartı/amblemi yok (şef kararı); ilk UI sayfasındaki Mystery Ball amblemi ve yumruk paneli `raw/`'da kaldı, teslim edilmedi.

## 7. Mağaza (`store/`)
`bg-3x4.png` 1224×1632, `bg-16x9.png` 1920×1080 (salon, tahta/ızgara yok, yazı yok; uzak tabela bölgesi yumuşatıldı), `fg-3x4.png` 1224×1632
şeffaf (kapak taslağındaki yakuza, tuvali doldurur, boynuzlar üstten %4, yüz üst %45'te, alt sönümlü), `fg-16x9.png` 1920×1080 şeffaf
(ayrı çizim: top fırlatan yakuza, yüksekliği doldurur, alt %12 sönümlü). Model `gpt-image-2.6-flare` (yarı gerçekçi, kapak taslağından).
