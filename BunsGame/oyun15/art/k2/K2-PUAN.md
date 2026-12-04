# BG45 Alligator Distillery — K2 öz puanı (gorsel-kurallar.md §6)

Şef bakışı için tek dosya `art/k2/tabaka.jpg`. İçinde altı kare var:
1. stil karesi (`k2-kare.png`, 1280×720),
2. koyu zeminde sembol sayfası (`semboller-koyu.png`; ham saydam sayfa `art/gen/raw/sembol_v1.png`, 4×3, hücre 384 px),
3. kapak taslağı (`kapak-taslak.png`, 1224×1632),
4. ek bonus anı "Pressure Boil" (`basinc-boil-ani.png`: kapak kalkmış, pencere 7×8, gösterge ×3),
5. bonus giriş taslağı "Full Boil" (`bonus-giris-taslak.png`),
6. 60 px sembol şeridi (`semboller-60px.png`).

İstemler `art/gen/istem/*.txt`; her resmin istemi bu oyunun tek cümlesinden ayrı yazıldı, ortak şablon yok.
Ölçüm: `python orkestra/referans/bizim-fark-olcum.py art/k2/k2-kare.png 360 110 905 607 380 203 887 593 7 6`
(dış kutu = bakır pencere çerçevesi, kapak dahil; iç kutu = 7×6 açık pencere; 1280 ölçeğinde).

**Sonuç: 7/8** (madde 0 temiz; madde 4 koyu piksel %16,4 ile sınırın 1,4 puan üstünde).

| # | Madde | Ölçüm / gözlem | Puan |
|---|---|---|---|
| 0 | HEDEF-TARZ §3 eski tarz belirtileri | Maskot yanda durmuyor: timsah imbiğin sağ omzuna tırmanmış, sol pençesi çerçeve başlığındaki pirinç vana çarkını çeviriyor, kuyruğu imbiğin arkasından aşağı inip sağ alttaki körüğü basıyor. Boyama kalın konturlu cel, karikatür. Tek ton yok (bakır turuncusu + bataklık mint/zeytin + doygun harf renkleri). Hücre başına kutu yok. Logo sol üstte, çerçeveye biniyor; kalıp tek başına değil, maskot iş yapıyor. | temiz |
| 1 | Fikir okunuyor; maskot tahtaya değiyor ve iş yapıyor | "Tahta dev bakır imbiğin gözetleme penceresi; kaçakçı timsah vanayı çevirip basıncı artırıyor, kazanan K kümesi köpürüyor." Basınç göstergesi (×1 ×2 ×3) çerçevenin tepesinde ortada; kapalı kapak plakası pencerenin üstünde, kenarından buhar çıkıyor. | ✔ |
| 2 | Tahta + çerçeve (+ maskot) ≥ %80 Y; boş şerit %0 | Yalnız çerçeve %69,0 (y %15,3 → %84,3). İmbiğin kubbesi ve göstergesi y ≈ %1'den başlıyor: imbik nesnesi y %1 → %84 = **%83 Y**. Siyah/boş şerit %0, alt %13 tuğla ocak tabanı. **Oyun düzeni (kodla, Aşama B):** pencere 7×8 için sabit; hücre ~66 px, iç 462×528, çerçeve y ≈ 8 → 606 (**%83 Y**); 7×6'da üst iki sıra kapak plakasının altında. | ✔ (koşullu) |
| 3 | Sembol doluluğu ≥ %84; tek nesne, ayrı renk/siluet; 60 px'te okunur | Stil karesinde sembol uzun kenarı hücrenin **%85**'i, kaplama %51, 42 hücrenin 0'ı %25'in altında. Sembol sayfasında 384 px hücrede doluluk ~%86–92 (kesimde %86'ya oturtulacak). 12 sembolün hepsi 60 px'te okunuyor (`semboller-60px.png`). Renkler: 10 gök mavisi, J pembe, Q mor, K domates kırmızısı, A zümrüt; testi krem + kırmızı XXX, kasket kral mavisi + gümüş yıldız, kavanoz limon yeşili, boru bakır turuncusu, mısır altın sarısı, WILD zeytin rozet, BONUS pirinç düdük + kırmızı şerit. | ✔ |
| 4 | Koyu ≤ %15, canlı ≥ %12, tek ton ≤ %40 | koyu V<10 **%16,4** · canlı %55,9 · en büyük ton %40 · boş siyah %0. Koyu payın kaynağı kalın kontur + koyu zeytin pencere zemini (#17180F); Aşama B pencere zeminini bir ton açabilir (parlaklık ~30/255 hedef aralıkta kalır). | ✘ (küçük) |
| 5 | Arka plan tahtadan parlak, daha az ayrıntılı | zemin_V 61,5 > tahta_V 48,3 (1,27 kat). Ayrıntı oranı 0,85: arka plan tahtadan az ayrıntılı ama fark küçük. Aşama B arka planı ayrı sayfadan daha sade (selvi siluetleri düz blok) üretmeli. | ✔ |
| 6 | Karikatür; AI kusuru yok | El/uzuv sayısı doğru, yazılar doğru ("ALLIGATOR DISTILLERY", WILD, BONUS, XXX, x1 x2 x3). Kusurlar aşağıda. | ✔ |
| 7 | OYUNLAR.md'ye ve dalgaya benzemiyor | Timsah, kaçak içki imbiği, bataklık, bakır-zeytin-mint paleti OYUNLAR.md'de yok. En yakın bizim Rat Knotwork (Buns küme 7×6): kanalizasyon ızgarası/sodyum sarısı/düğüm çarpanı; burada imbik penceresi/bakır/büyüyen tahta. Dalgadaki BG36 bukalemun (mor-camgöbeği, vitrin) ile sürüngen ortak; siluet, palet ve tahta nesnesi farklı. | ✔ |
| 8 | Yerleşim kodla kurulacak | Kabul. K2'deki tahta biraz sola kaymış (merkez x %49,4) ve 7×6; oyunda 7×8 sabit pencere + kapak plakası kodla dizilecek, doluluk oyunda ölçülecek. | ✔ |

## Kusurlar ve Aşama B'ye notlar
- **Kapak plakası:** stil karesinde üst iki sıra yerine pencerenin üstünde ince bir kapak şeridi çizildi (model 7×6 + kubbe yaptı).
  Ek bonus anı karesi (`basinc-boil-ani.png`) doğru hali gösteriyor: kapak menteşesinden tamamen kalkmış, iki yandan buhar, 7×8.
  Aşama B kapak plakasını ayrı sayfa olarak üretir: perçinli bakır levha, alt kenarında kalın menteşe çubuğu, küçük pirinç vana.
- **Eklem riski (brif):** kaldırılmış sağ kol kareli flanel gömleğin kıvrılmış kolunun **içinden** çıkıyor; omzu gömlek ve tulum askısı
  örtüyor. Kesimde omuz ve dirsek eklemleri kumaşın altına konacak. Bonus giriş taslağında iki kol da yukarıda: aynı kural.
- **Tüfek:** sırtta askıyla çifte. Kuklada sırt parçasına sabit (ayrı oynamaz); oyunda yüzü ya da pencereyi örtmez.
- **WILD rozetindeki timsah** maskotla aynı şapka/sırıtma: tek beden, tek kostüm (BG36 dersi).
- **Kapak:** `kapak-taslak.png` 1224×1632, yarı gerçekçi boyama (kapak muaf): hasır şapkalı, tek gözü kısık, sırıtan kaçakçı timsah, omzunda
  çifte, elinde yeşil parlayan kavanoz; arka plan mint ay, selviler, bakır imbik, ateşböcekleri; yazı yok. Alt %35 gömlek ve sise iniyor.
  `kapak-izgara.jpg` üretildi (`python studio-kit/kits/tools/kapak-izgara.py izgara`), anahtar dosyası **açılmadı** (kör kıyas şefte).
  Aşama B: `fg-3x4.png` / `fg-16x9.png` şeffaf ön plan + ayrı arka plan (`kapak-tiklanma.md` teknik kural).

## Harcama (art/gen/spend.jsonl, OpenAI gpt-image-2.6-sunburst, tahmini)
| Resim | Kalite | $ |
|---|---|---|
| k2_v1 (16:9) | high | 0,0424 |
| sembol_v1 (1536×1152, saydam) | high | 0,0525 |
| kapak_v1 (3:4) | high | 0,0509 |
| bonus_giris_v1 (16:9) | medium | 0,0295 |
| basinc_ani_v1 (16:9) | medium | 0,0306 |
| **Toplam** | | **0,2059** (Aşama A tavanı 0,55; oyun tavanı 1,85, kalan 1,644) |
