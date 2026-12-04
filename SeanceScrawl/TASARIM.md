# Seance Scrawl — tasarım (AWB40, AW takımı Burst), Aşama A çıktısı

Bu belge Aşama B ajanının giriş kapısıdır. Kurallar ve sayılar tek kaynaktan gelir: `engine.js` (kural), `math/report.json` (sayı),
`game/proto-timeline.js` (zamanlama ve yerleşim), `game/proto.html` (oynanır gri kutu). Kararların gerekçesi `SEF-NOTLARI.md`.

## 1. Fikir (B0)
**Tek cümle:** Mum ışığında bir ruh tahtasının (talking board) başındasın; çağırdığın ruh pirinç göstergeci rakamların üstünde gezdirir ve
ödülünü kara tahtaya **rakam rakam** yazar, ta ki göstergeç GOODBYE'a kayana kadar.
- **Oyuncu ne seçer:** hangi ruhu çağırdığını (duvardaki üç portre: GRANNY, THE TWINS, POLTERGEIST). Seçim tahtanın yüzünü değiştirir.
- **Sonuç nereden okunur:** tahtanın üstündeki cevap levhasından (yazılan sayı = bahsin katı) ve göstergecin gittiği yerden.
- **Okunur yaklaşma:** göstergeç bir sonraki işarete 0,4–0,7 sn kayar; GOODBYE'a kayış en az 0,55 sn (her turda görünür, kör oyuncu
  kaydında da). Her yeni rakam cevabı ~10 katına çıkarır: oyuncu her işarette "bir rakam daha mı, GOODBYE mı?" diye bakar.
- **Doymuş alan değil** (yeni yol §12 listesinde yok). En yakın canlı rakip: Midnight Seance / The Vermilion Seance (ikisi de makaralı slot);
  Burst'te ruh tahtası yok. Fark: ödül yazının kendisi, yaklaşma tahtada görünür.

## 2. Tahta ve kurallar (oyuncunun gördüğü)
Tahtanın yüzü: üstte **cevap levhası**; altında sol köşe **YES** (cevap ×2), sağ köşe **NO** (son yazılanı siler), üst ortada **SEAL**
(AW yıldız mührü: tahta ters döner, cevap ×10, nadir); ortada gülümseyen yay üstünde **1 2 3 4 5 6 7 8 9 0**; altında **MOON** (ondalık
nokta; önce gelirse "0." yazar, ardından en çok bir rakam); en altta **GOODBYE** (tur biter, cevap ödenir). Kazanç = cevap × bahis.
Maks. 10.000×.

| Ruh (mod, 1×) | Tahtanın yüzü (görünür fark) | Davranış | std |
|---|---|---|---:|
| GRANNY | üç MOON; 1, 2, 3 dev basılı, 9 küçük | küçük cevaplar, çok ondalık (portre: "small answers, many decimals") | 8,91 |
| THE TWINS | iki göstergeç, levha ikiye bölünmüş | iki cevap aynı anda, büyük olan öder | 11,73 |
| POLTERGEIST | 0 parlıyor ve büyük, iki GOODBYE (sol/sağ alt) | az cevap verir ama uzun yazar; kayıp sildiği fazladan rakam sık 0 (portre: "answers less, writes long") | 19,16 |
| Midnight Sitting (80×, saat plakasından) | NO çivili, yeşil mum, göstergeç kendi kendine yükselir | en az iki rakam, her tur kazanır | — |

Kurallar sayfasına (İngilizce) girecek cümleler: "Call a spirit and ASK. The planchette writes the answer mark by mark: a digit adds
itself at the end, the MOON writes a decimal point, NO rubs out the last mark, YES doubles the answer, the SEAL flips the board and
multiplies it by 10. GOODBYE ends the sitting and the answer is paid, in times your bet. Every spirit returns the same RTP; they only
answer differently. The planchette's wandering is part of how the spirit answers; it never changes the answer."

## 3. Tur senaryosu, saniye saniye (normal hız; `proto-timeline.js` T tablosu)
Örnek: GRANNY, kitap 7290 (cevap 10.8×, toplam 7,12 sn; uzun tur örneği). Ortanca tur 2,35 sn (Twins 2,44, Poltergeist 2,11, Midnight 3,48;
`qa/proto/sure.json`, 20 bin tur/mod). Boşta göstergeç tahtanın ortasında (640,410) bekler, GOODBYE'ın üstünde değil.
| Zaman | Aşama | Görüntü | Ses (Aşama B) | Sayı |
|---|---|---|---|---|
| 0,00 | Basış | ASK çöker (80 ms), ruhun elleri göstergece iner, mumlar titrer | tok tahta tık + nefes | bahis düşer |
| 0,00–0,28 | Kalkış | göstergeç hafif kalkar, kamera tahtaya %4 yaklaşır | ahşap gıcırtısı | — |
| 0,28–0,68 | Açılış dönmesi | göstergeç rakamların üstünde dokunmadan döner | sürtünme | — |
| 0,68–1,12 | Yolculuk | '1'e kayar, mercekte 1 büyür | sürtünme (çekim havuzu) + tebeşir | levhada **1** |
| 1,22–2,13 | Kıl payı | '0'a doğru kayar, %70'te titreyip duraklar | gerilim nefesi | — |
| 2,13–2,56 | Yolculuk | kararını verip '0'a iner (kayma dürüst: bu kez gittiği yere indi) | tık | **10** |
| 2,66–2,96 | Yolculuk | '0' | tık (perde yukarı) | **100** (levha parlar) |
| 3,06–3,71 | Kıl payı | NO'ya doğru kayar, titrer | silgi öncesi hışırtı | — |
| 3,71–4,03 | Silme | NO'ya iner, son 0 kırmızı tozla silinir | silgi + Madame "tsk" | **10** |
| 4,25–4,75 | Yolculuk | MOON'a iner | ay çınlaması | **10.** |
| 4,85–5,84 | Kıl payı → iniş | '8'e doğru kayar, titrer, iner | tık | **10.8** |
| 5,94–6,49 | Karar | GOODBYE'a kayar (≥ 0,55 sn okunur pencere) | düşen ton | — |
| 6,49–6,67 | İniş | mumlar söner | mum üfleme | — |
| 6,67–7,12 | Ödül | Madame AW mührünü tahtanın kenarına basar: "×10.8", levha altın | damga vuruşu + kazanç kademesi | WIN sayar |
Sık tur (ortanca): MOON → rakam → GOODBYE, 1,3–2,6 sn. Boş oturumda göstergeç önce rakamların üstünde dokunmadan döner (wander), sonra
GOODBYE'a kayar: oyuncu boş turda da bir yolculuk görür. Aynı açılış dönmesi cevaplı turların ~%45'inde de var (Midnight hariç),
yani dönme kaybı önceden söylemez. SEAL'e kayış turların ~%1'i (mührün kendisi 1/20.000–25.000): yem değil. Kayma (kıl payı) dürüsttür: GOODBYE'a kayışların %52–64'ü gerçekten GOODBYE'da,
bir işarete kayışların %35–42'si o işarette biter (`sure.json` driftTo*); yani kayma tek başına sonucu ele vermez.
Cevap bedelin altındaysa damga basılmaz; levhanın altında küçük gri "returns ×0.4" yazar. Damga yalnız kazanç ≥ bedel (≥10× altın).
Levhanın altında sabit etiket "ANSWER = × BET" (kör oyuncu çarpanı anlamadı).
SKIP: tur sürerken ASK yazısı SKIP olur, dokunuş kalan zamanı 4× hızlandırır (sonuç değişmez). Turbo: bütün süreler ×1/2,2.

## 4. Seçici (oyuncu kararı sahnede)
- Duvarda üç oval portre (sol sütun). Dokununca: portre altın çerçeve alır, ruhun elleri göstergece geçer, tahtanın yüzü değişir
  (MOON sayısı, rakamların basılı boyu, 0'ın parlaması, GOODBYE sayısı, Twins'te ikinci göstergeç ve bölünmüş levha). Son seçim hatırlanır.
- Hap seçici bölgesi seçili ruhun adını yazar ("GRANNY ▾"); dokununca sıradaki ruha geçer (Aşama B: kamera portrelere kayar).
- Tur sürerken portreler pasif.

## 5. Özel tur
**Midnight Sitting 80×**: sahnede saatin altındaki "MIDNIGHT 80×" plakası → kitin alım kartı (onaylı). Saat 12'yi vurur, NO köşesine
çivi çakılır, ruhun elleri çekilir ve göstergeç kendi kendine süzülür; iki rakam yazmadan GOODBYE demez. Tek tur, her tur kazanır
(ortanca tur 3,48 sn, p90 4,99). Mod adı `midnight`. "buy/bonus" sözcüğü yok; sosyal modda "PLAY 80×".

## 6. Matematik özeti (`math/report.json`, `math/verify.js` "All checks passed.")
| Mod | Bedel | RTP | std | İsabet | ≥0,2× | ≥bedel | ≥100× | ≥1000× | Maks. 10.000× |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| granny | 1 | %96,25 | 8,91 | 1/2,09 | %45,4 | %20,5 | 1/3.698 | 1/239.234 | 1/47,6 M |
| twins | 1 | %96,25 | 11,73 | 1/2,01 | %47,1 | %19,6 | 1/2.368 | 1/118.624 | 1/20,4 M |
| poltergeist | 1 | %96,25 | 19,16 | 1/2,30 | %42,5 | %24,3 | 1/2.585 | 1/33.069 | 1/3,43 M |
| midnight | 80 | %96,25 | 229,3 (bedele göre 2,87) | 1/1 | — | %17,9 | 1/9 | 1/249 | 1/20.032 |
Kitap sayısı 32.836 / 32.836 / 32.836 / 25.560; publish 4,79 MB. Risk tahminleri sınır içinde (P≥5000× en çok 4,8e-4, ETL>40× en çok 0,22).

## 7. Olaylar (kitap sözleşmesi; ayrıntı `engine.js` başlığı)
`ask {spirit, tracks}` · `step {t, to, near, text, x}` (to = '0'–'9' | '.' | no | yes | seal | goodbye; near = önce kayıp saptığı işaret)
· `wincap {win}` · `finalWin {win}`. Twins'te iki göstergecin adımları sırayla iç içe; ön yüz her göstergeci kendi zaman çizgisinde
aynı anda oynatır (`proto-timeline.js build`).

## 8. Ses olayları listesi (Aşama B üretir; kural 19: eşzamanlı çalma sınırı + en kısa aralık)
| Olay | Sıklık | Çekim | Not |
|---|---|---|---|
| ASK basış (tahta tık + nefes) | her tur | 4 | |
| göstergeç kayışı (ahşap sürtünme) | turda 1–8 | 5, perde merdiveni | aynı anda en çok 2 (Twins), en kısa aralık 120 ms |
| rakam yazılışı (tebeşir çizik) | turda 0–4 | 5 | rakam arttıkça perde yukarı |
| MOON (ince çan) | %30 tur | 3 | |
| NO silme (silgi + Madame "tsk") | %6–10 | 3 | |
| YES (yükselen akor) | %6–9 | 3 | |
| GOODBYE'a kayış / kıl payı titremesi (nefes, gerilim) | %13 + her tur | 4 | önceki gerilim sesi söner |
| mumlar söner | her tur | 3 | |
| damga (AW mührü) | kazançta | 4 | kazanç kademesine göre 3 seviye |
| SEAL: tahta döner (gök gürültüsü + org) | 1/20.000 | 1 uzun | |
| Midnight: saat 12 vuruşu, çivi | alımda | 2 + 2 | |
| Madame tepkileri (gülümseme, korku, sevinç) | | 3 × 3 | sözsüz ses |
| oda dokusu (mum çıtırtısı, rüzgâr, saat tik-tak) | döngü | 2 döngü | Midnight'ta tik-tak hızlanır |

## 9. Aşama B'ye yapılacaklar
1. **Sanat** (`art/k2/` stil hedefi): tahta tek büyük boyalı levha + ayrı katmanlar (rakamlar ve işaretler ayrı sayfa, çünkü ruh seçimine göre
   boyları değişir: kodla ölçeklenir), göstergeç (pirinç, cam mercek kodla büyütür), üç ruh eli (sis bilek), üç portre (+ seçili hali),
   Madame (tek parça gövde; kollar çan kolun altından; damga eli tek sert sprite; yüz 3 ifade), saat, mumlar, oda. Kural 18: her uç pozda
   tam boy kare.
2. **Sahne**: `proto-timeline.js` zamanlaması korunur (median ≤ 3,5 sn ölçüldü); kamera turda %4 yaklaşır, SEAL'de tahta döner (0,8 sn),
   damga ekranı sarsar; boşta ekranın ≥ %85'i 4 sn'de kıpırdar (mum alevleri, ruh sisi, portrelerde gözler, saat sarkacı, levhada tebeşir tozu).
3. **Bar**: kitin AW Burst hapı (BURST-BAR-SPEC §5, kit ajanı yapıyor); oyun yalnız vurgu rengi (#b8862e pirinç) ve fiil yazısı ASK verir.
   Nefes payı: tahtanın alt kenarı y ≤ 604.
4. **Kazanç gösterimi nesneyle**: levhadaki sayı büyür ve altınlaşır, Madame mührü basar; ayrıca kazanç levhası/şeridi yok. BEST hapın içinde.
5. **Oturum içi görsel kayıt** (isteğe bağlı): tahtanın kenarında basılan damgalar oturum boyunca birikir (kurallarda "does not affect results").
6. **Kurallar sayfası** §2'deki metin; sosyal sözlük (PLAY AMOUNT, "PLAY 80×").
7. **Kapak**: `art/k2/kapak-taslak.png` yönü (yarı gerçekçi Madame, ışıyan yeşil gözler); Studio teknik kapak kuralı (ön plan şeffaf, yazı yok).
8. Testler: G1 hakem provası + bu belgedeki G0 sekiz madde yeniden (`qa/EGLENCE-KAPISI.md`).
9. Kör oyuncunun 3. bakışta bıraktıkları (`qa/EGLENCE-KAPISI.md`): açılışta bir rakama kayışın iniş oranı %30–50 olsun (şimdi ~%10;
   ortadaki kayışlar daha sık iniyor, öğrenilebilir ipucu; `engine.js pathOf` ilk işaretin `hold` payı ve boş turun `tease` payı);
   Poltergeist'in 0 sevgisi ilk 10 turda görünsün (tease/erase'de 0 payı artırılabilir; matematik değişmez, yalnız anlatım);
   ruh kişilikleri sahnede de okunmalı (portre animasyonu, ruh elinin tavrı). Anlatım değişirse `math/run.js` + `verify.js` yeniden.
10. K2 sapmaları (`SEF-NOTLARI.md` 17): tek ton payı %46 (> %40, krem tahta); oyunda rakamlar ruh rengiyle, tahtada renkli işaretlerle
    kırılmalı. Oda tahtadan koyu (mum ışığı fikri); kontrast korunur.
