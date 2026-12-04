# Hyena Overdue (BG38, BunsGame oyun 13) — tasarım

Aşama A ajanı, 4 Aralık 2026. Konsept: `orkestra/k1-4aralik/K1-SLOT.md` BG38-A. Kural kaynağı `engine.js` (T bloğu), olaylar
`math/OLAYLAR.md`, sayılar yalnız `math/report.json` / `math/validation.json` / `math/oynaklik.json`. K2: `art/k2/` (`K2-PUAN.md`).
Aşama A'da konseptten ayrılan her karar "karar: ajan" diye işaretli; gerekçeleri `SEF-NOTLARI.md`.

**Tek cümle:** Tahta, hacizci sırtlanın çekici kamyonunun kasasıdır: altı haciz sandığı yan yana; sırtlan kasaya tırmanıp gecikme
faizi damgasını tahtaya vurur, bonusta topladığı kırmızı SEIZED etiketleriyle en ucuz malları vinçle makaralardan çeker; geriye
kalan pahalı mallar daha sık düşer ve borç faizi (Overdue rate) her haczde büyür.

## 1. Tahta
- 6 makara × 5 satır, **15.625 yol**, soldan sağa bitişik makaralarda 3/4/5/6'lı. Her makara bir haciz sandığı (pas kırmızısı çelik,
  tehlike şeritli köşe direkleri), iç zemin düz koyu asfalt mavisi; hücre kutusu yok, sandık duvarları sütun ayırıcı.
- Tahtanın üstünde **haciz merdiveni rayı**: "10 · J · Q · K · A" künyeleri (bonusta küvet de; Repo King'de beş hazine künyesi);
  çekilen sembolün künyesine kırmızı SEIZED damgası basılır. Ana oyunda ray sakin, yalnız künyeler sallanır.
- Sağda vinç kolu (tehlike sarısı) tahtanın üstüne sarkar; zincir + kanca. Sırtlan kasanın sağ kenarında, bir ayağı arka basamakta.
- Ölçüler K2'den: dış kutu 273,27–1020,610; iç (makaralar) 292,116–998,592 (1280×720 karesinde), hücre ~94 px kare.

## 2. Semboller (`art/k2/sembol/*.png`, kimlikler nötr)
| Kimlik | Sanat | Renk |
|---|---|---|
| H1 | pırlanta taşlı pembe köpek tasması, altın kemik künye | #FF3D9A |
| H2 | altın plak | #FFC928 |
| H3 | camgöbeği kristal avize (Aşama B: tombullaştır, 60 px'te en zayıf) | #5FE3F0 |
| H4 | zümrüt gramofon | #19B36B |
| H5 | pençe ayaklı beyaz küvet, köpüklü | beyaz + altın |
| L5 | A, mandalina araba boyası, krom kenar, manila künye | #FF8A1E |
| L4 | K, domates kırmızısı | #E8323C |
| L3 | Q, menekşe | #9A5BFF |
| L2 | J, limon yeşili | #5FD13A |
| L1 | 10, gök mavisi | #2E9BFF |
| WILD | LATE FEE damgası: pirinç saplı kırmızı lastik damga + sarı WILD şeridi; üzerinde ×2/×3… rozeti | #E23B2E |
| BONUS | çekici tepe lambası (amber kubbe, dört ışın) + kırmızı BONUS şeridi | #FFB21E |
| TAG | kırmızı SEIZED bagaj etiketi (yalnız bonusta) | #E8323C |

## 3. Ödeme tablosu (yol başına, bahsin katı; 3/4/5/6'lı)
| Sembol | 3 | 4 | 5 | 6 |
|---|---|---|---|---|
| Tasma (H1) | 0,65 | 0,90 | 1,25 | 1,75 |
| Plak (H2) | 0,50 | 0,70 | 1,00 | 1,40 |
| Avize (H3) | 0,45 | 0,65 | 0,80 | 1,15 |
| Gramofon (H4) | 0,40 | 0,50 | 0,70 | 0,95 |
| Küvet (H5) | 0,30 | 0,45 | 0,55 | 0,75 |
| A (L5) | 0,25 | 0,30 | 0,45 | 0,55 |
| K (L4) | 0,25 | 0,30 | 0,40 | 0,50 |
| Q (L3) | 0,20 | 0,25 | 0,35 | 0,45 |
| J (L2), 10 (L1) | 0,20 | 0,25 | 0,30 | 0,40 |
Yol kazancı = ödeme × yol sayısı; damga olan makarada o makaranın sayısı (sembol sayısı + damga çarpanı) olur. Örnek: 6 makarada tek
damga ×3 ile 10'lu yol: 0,40 × (1·1·3·1·1·1) = 1,2×. Bonusta spin kazancı ayrıca Overdue oranıyla çarpılır (küçük taban × büyük çarpan).

## 4. Özellikler
**LATE FEE damgası (WILD, imza olay).** Makara 2–6'da, makara başına en çok bir; her ödeyen sembolün yerine geçer ve faizini ekler:
ana oyunda ×2 (%70) / ×3 (%30). Sırtlan damgayı tahtaya vurur (imza olay, açılış spinlerinin ~%11–12'sinde; sayı `report.json`
`base.stampOnOpeningSpin`).

**Bonuslar (açılış spininde BONUS sayısı seçer, bonus spinleri çekici gecesi):**
| Bonus | Tetik | Dönüş | Büyüyen şey (kural 24) | Ek bonus "SEIZED" |
|---|---|---|---|---|
| Tow Night | 3 BONUS / 100× alım | 10 | 2+ BONUS +3 dönüş (en çok 30); Overdue oranı ×5 → ×13 | her 3 etiket: 10 → J → Q çekilir |
| Impound | 4 BONUS / 300× alım | 12 | damga yapışır, her dönüş +1 faiz (×2 → ×3); +3 dönüş; oran ×6 → ×28 | her 2 etiket: 10, J, Q, K çekilir |
| Repo King (gizli) | 5–6 BONUS, Mystery %8 | 10 | yapışkan damga ×2 → ×4; oran ×6 → ×9 | harfler baştan yok; 3 etiket küveti de çeker; en az 450× |

**Ek bonus (tür 10, sembol yükseltme): "SEIZED" — karar: ajan: yükseltme yerine çekme.** Konsept "en düşük sembol bir üstüne
yükselir" diyordu. Motor ölçümünde yükseltme (10'lar J'ye dönüşüp J yollarını şişirince) bonusun dağılımını çok sivri yaptı (Tow Night
CV 2–2,7, taban std sınırını zorluyor). Aynı oyuncu hissi ("etiketlenen ucuz mal gidiyor, tahta pahalanıyor") **en düşük sembolü
makaralardan çekerek** verildi: kalan semboller daha sık düşer, yollar uzar, ayrıca her haciz Overdue oranını büyütür. Sayısal
sonuç: dağılım CV ~1,3. Kitapta `seized { sym, level, got, rate }`; ekranda sembol **vinçle kaldırılır** (yükseltme değil).

**Modlar (BUNSGAME §4):** Base 1× · **Late Notice** 2× (Ante, BONUS daha sık) · **Final Notice** 75× (tek spin: 10 ve J çekilmiş,
üç makaraya büyük faizli damga ×2…×25 iner; en az 15× = fiyatın %20'si) · **Tow Night** 100× · **Impound** 300× · **Mystery Lot** 260×
(tek spin, makara 1–2 her zaman BONUS, makara 3–6'ya inen BONUS sonucu seçer: 3 Tow Night %60 / 4 Impound %32 / 5 Repo King %8;
boş yok, en üst sonuç en az 450× ≥ 1,5 × fiyat). Repo King satılmaz.

## 5. Ek bonusun ekranda saniye saniye akışı (Tow Night, ilk haciz; normal hız)
| t | Ekran | Ses |
|---|---|---|
| 0,0 | Bedava dönüş durur; bir makarada kırmızı SEIZED etiketi iner, hafif sallanır | `tag_land` (kâğıt şaplak) |
| 0,3 | Etiket kalkar, üstteki merdiven rayına doğru yay çizerek uçar; raydaki etiket sayacı 1/3 → 2/3 → 3/3 dolar | `tag_fly`, `tag_count` (en kısa aralık 90 ms) |
| 0,9 | Sayaç doldu: sırtlan vinç kolunu çeker (kol kalkar, omuz pedinin altından), gözlerinden yaş gelecek kadar kıkırdar | `lever_pull`, `hyena_cackle` (bonus başına en çok 1 + 8 sn ara) |
| 1,2 | Zincir iner; ekrandaki **bütün 10'lar** sırayla (soldan sağa, 60 ms arayla) kancaya takılır, hücreden yukarı çekilir, ekran dışına uçar | `chain_drop`, `hook_lift` ×n (eşzamanlı ≤3) |
| 2,0 | Boşalan hücrelere kalan sembollerden yenileri düşer (yalnız görüntü; kazanç değişmez: haciz sonraki spinden geçerli) | `refill_thud` |
| 2,3 | Raydaki "10" künyesine kırmızı SEIZED damgası basılır; Overdue oranı rozeti ×5 → ×6 büyüyerek değişir, rakam sarsılır | `stamp_slam`, `rate_up` |
| 2,8 | Alt yazı "10s TOWED · RATE ×6"; sonraki dönüş başlar | — |
Turbo: 0,9 sn'ye sıkışır (vinç tek hareket, semboller birlikte uçar). Süper turbo/slam: yalnız rozet + künye damgası.
Impound'da aynı akış 2 etiketle; Repo King'de çekilen küvet. Seviye tepeye vurunca ray "FULLY SEIZED" yanar, etiket artık düşmez.

## 6. Maskot (sırtlan hacizci; kesik parça kukla, bükme yok)
Parçalar (Aşama B, `gorsel-kurallar` + kural 18): gövde+yelek (dolgulu omuz pedleri omuz eklemini örter), baş (çene ayrı: kıkırdama),
ön kol (vinç kolunda), uzanan kol (tahtaya etiket/damga), kuyruk, anahtar halkası (ikincil hareket).
| Durum | Ne yapar | Olay |
|---|---|---|
| boşta | nefes, kulak seğirmesi, anahtarları şıngırdatır, göz tahtayı tarar | — |
| spin | vinç kolunu iki eliyle tutar, kasaya eğilir | `reveal` |
| damga | uzanan kol tahtaya iner, damgayı vurur (hücreye değer), toz halkası | `reveal.wilds` (ana oyun) |
| küçük kazanç | sırıtır, altın dişler parlar | `win` < 5× |
| büyük kazanç | başını arkaya atıp kahkaha, anahtarları sallar | `win` ≥ 20× |
| bonus girişi | kasketi düzeltir, tepe lambası döner, kamyon motoru | `trigger` / `fsTrigger` |
| haciz | vinç kolunu çeker (bkz. §5) | `seized` |
| yapışkan damga | damgaya bir kez daha vurur (+1 faiz) | `interest` |
| kıl payı | 2 BONUS'ta lambaya bakar, kaşını kaldırır (yalnız görsel tepki, sonuç değişmez) | — |

## 7. İlk 30 saniyede görülen olay (kural 24)
Damga açılış spinlerinin ~%11–12'sinde iner: 10 spinde en az bir damga olasılığı ~%70, 15 spinde ~%84. Damga her indiğinde sırtlan
tahtaya uzanıp vurur (maskot müdahalesi). Ayrıca her 5. boş spinde (görsel, kazanç yok) sırtlan bir sembole kırmızı etiket yapıştırmaya
yeltenip vazgeçer: bonusun neyi yapacağını ilk dakikada gösterir. Bu yalnız süs; kitabı değiştirmez.

## 8. Ses olayları (Aşama B; kural 19: sık olaylarda eşzamanlı sınır + en kısa aralık)
| Ad | Olay | Çekim | Sınır |
|---|---|---|---|
| `reel_stop_1..6` | makara durması | 6 farklı (metal sandık kapağı) | eşz. 2, 50 ms |
| `stamp_slam` | damga iner / künye damgası | 4 | eşz. 1, 120 ms |
| `bonus_land` | BONUS iner (perde merdiveni 1→6) | 3 × perde | eşz. 1, 100 ms |
| `anticipation` | makara 3+ yavaşlar (2+ BONUS) | döngü | `reveal`/slam/skip'te `Ses().dur('anticipation', 0.08)` |
| `win_s/m/l` | kazanç | 3'er | — |
| `count_tick` | sayaç | parçalı | 60 ms |
| `tag_land`, `tag_fly`, `tag_count` | etiket | 3'er | eşz. 2, 90 ms |
| `lever_pull`, `chain_drop`, `hook_lift`, `refill_thud` | haciz | 2–3'er | hook eşz. 3 |
| `rate_up` | oran büyür | 3 (artan perde) | — |
| `hyena_cackle` | büyük kazanç / bonus / haciz | 5 | bonus başına en çok 1 + 8 sn ara |
| `truck_engine`, `siren_loop` | bonus girişi / Tow Night ambiyansı | 1 + döngü | — |
| `topup_cash` | Repo King / Final Notice tabanı | 1 | — |
| müzik | ana: gece sahası funk-blues, bonus: hızlı | 2 | — |
Ölçüm: `node studio-kit/orkestra/araclar/ses-cakisma.js` (taban, mystery, mystery-slam, bonus, buyuk) ihlalsiz.

## 9. Matematik özeti
Tam derleme 4 Aralık (`math/build.log`, `math/report.json`; `publish/` 216,6 MB). Bütün modlar RTP **%96,69**, maks. **5.000×** doğal turla.
| Mod | Fiyat | İsabet | Std (×bahis) | Maks. kazanç | Doğal RTP / eğme λ |
|---|---|---|---|---|---|
| Base | 1× | 1/1,60 | **6,114** (sınır 7,5) | 1/6,30 M | %95,70 / 0,011 |
| Late Notice | 2× | 1/1,61 | 19,62 | 1/694 bin | %97,73 / −0,014 |
| Final Notice | 75× | 1/1 (en az 15×) | 114,6 | 1/28.897 | %97,78 / −0,021 |
| Tow Night | 100× | 1/1 | 120,0 | 1/84.766 | %96,22 / 0,012 |
| Impound | 300× | 1/1 | 531,5 | 1/264 | %99,87 / −0,041 |
| Mystery Lot | 260× | 1/1 | 532,5 | 1/300 | %97,86 / −0,023 |
Bonus sıklığı (base): Tow Night 1/1.325 spin (tur ort. 97,9×), Impound 1/42.220 (303×), Repo King 1/450.352 (1.256×; %16,6'sı 450× tabanından).
Late Notice'te Tow Night 1/95,9 spin. Yeniden tetikleme: Tow Night'ların %21,9'u, Impound'ların %25,5'i.
**Ek bonus sıklığı (`report.extraBonus`):** en az bir haciz Tow Night'ların %93,1'inde (ort. 1,58), Impound'ların %96,0'ında (ort. 2,20),
Repo King'lerin %75,1'inde; base'de hacizli tur 1/1.375 spin. **İmza olay (damga) açılış spinlerinin %11,72'sinde** (≥ %8).
Mystery Lot (`math/mystery-taban.log`): Repo King en az 450×, p10 450× (≥ 1,5 × 260 = 390), fiyat altı %0; Tow Night ort. 95,2×, Impound 291,7×.
Risk: P(≥5.000×) en çok %0,38 (Impound), ETL>40× en çok 0,40 (Late Notice), CVaR %1 / maliyet en çok 54 (Late Notice).

## 10. Aşama B'ye yapılacaklar
1. **Haciz anını yeniden üret:** `art/k2/seized-ani.jpg` yükseltmeyi (10 → J dönüşümü) gösteriyor; kural artık çekme. Kanca 10'ları
   sandıktan kaldırıp ekran dışına götürsün, raydaki "10" künyesi damgalansın.
2. K2 madde 4 renk düzeltmesi: şasi/lastikler asfalt mavisi #3A4A66 + ıslak asfalt yansıması; sandık dış yüzü #C8382E; gökyüzü üst
   yarısı asfalt mavisi (en büyük ton kutusu %49 → <%40).
3. Oyundaki şapkadaki "TOW" yazısı yerine kanca amblemi (kapakla tutarlı; karar: ajan, öneri).
4. Avizeyi tombullaştır (60 px'te en zayıf sembol).
5. Kapak katmanları: `fg-3x4.png`, `fg-16x9.png` (şeffaf sırtlan), ızgarasız parlak arka plan (`kapak-taslak.png` tek parça).
6. Maskot sayfası (§6 parçaları), **kural 18 eklem denetimi** her durumun uç pozunda (kalkık kol omuz pedinin altından).
7. Merdiven rayı + Overdue oranı rozeti + etiket sayacı (rakamlar boyanmış), damga çarpan rozeti (×2…×25).
8. Bonus giriş ekranları: Tow Night (`art/k2/bonus-giris-taslak.jpg`), Impound (kilitli haciz sahası kapısı), Repo King (sırtlan
   kral tacıyla), Final Notice (zarf açılır, üç damga).
9. Karşılama (kural 21): 3 hareketli kart — damga, SEIZED haciz, yapışkan faiz.
10. `node studio-kit/kits/tools/kit-kur.js buns <oyun> --tam --ikinci yok` (Aşama A'da çalıştırılmadı).
