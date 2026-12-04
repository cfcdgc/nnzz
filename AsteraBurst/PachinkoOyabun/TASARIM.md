# AB2 Pachinko Oyabun — tasarım (AsteraBurst, 1 Aralık 2026)

**Tek cümle:** Tahta, yakuza salonundaki dev pachinko makinesinin camlı önüdür; oyabun camı yumruğuyla dürtüp kolu çevirdikçe
1/5/10 gümüş top pirinç çivilerden sekip alttaki çarpan ceplerine düşer, ortadaki Start lalesine giren top makinenin dijital üç
makarasını döndürür, üç aynı ışık Fever'ı açar.

## Karar tablosu
| Tarih | Konu | Karar | Kim / gerekçe | Kanıt |
|---|---|---|---|---|
| 1 Ara | Konsept, ad, kalıp | Pachinko Oyabun, düşen top (pachinko), Start lalesi → dijital makara → Fever | şef K1 | `studio-kit/orkestra/rapor-2026-12-01/K1.md` |
| 1 Ara | Baskın renk | neon magenta-mor + camgöbeği, sıcak ≤ %40 (K2'de %7,0) | şef K1 | `K2-BRIF.md` öz denetim |
| 1 Ara | Görsel modeli | `gpt-image-2.6-sunburst` (OpenAI doğrudan); kapakta flare denendi | şef | `studio-kit/docs/YONTEM-DENEMESI.md` |
| 1 Ara | K2 karesi | `k2_v2` (v1'in düzenini koruyan high cilalama; maske alna alındı) | karar: ajan (v1 yerleşimi tuttu, tek kusur maske yeriydi) | `K2-stil-karesi.jpg` |
| 1 Ara | Yerleşim | makine yatay ortada (merkez %49,6), gövde %100 Y; yakuza sağda makineye yaslanıp camı yumruklar, sol eli atış kolunda | K2 | `K2-stil-karesi.jpg` |
| 1 Ara | Cep basamakları | 3 malzeme: çelik (düşük) / camgöbeği emaye (orta) / magenta neon + altın kenar (yüksek); rakamlar kodla | K2 | `qa/k2/nesne-tahtada.jpg` |
| 1 Ara | Kapak taslağı | flare (daha ayrıntılı ve kontrastlı); sunburst yedek | karar: ajan | `store/kapak-taslak.png`, `qa/k2/kapak-izgara.jpg` |
| 1 Ara | Cep sayısı ve rakamlar | 9 cep (şef K2 kararı); en uzun cep yazısı DROP'ta `x250` (High dış cep), özel turda gösterilirse `x1500` (Jackpot) | karar: ajan (değer tablosu kısa rakamlı seçildi, büyük sayılar çarpanla gelir) | `math/OLAYLAR.md` |
| açık | Kapak ızgara sonucu | sahibin cevabı bekleniyor | sahip | `qa/k2/kapak-izgara.jpg` |

## Matematik (1 Ara 2026, Burst kurallarıyla; `BURST-YOL-HARITASI.md` §4–5, ORTAK "AsteraBurst ürün kuralları")
Kaynak: `engine.js` T bloğu; sayılar yalnız `math/report.json` / `math/verify.log` ("All checks passed.") / `math/oynaklik.json`.

| Konu | Karar | Kim / gerekçe |
|---|---|---|
| Tur | **DROP = 5 gümüş top**, bedel 1; her top oyunun beşte biri, cep değeri × o pay | karar: ajan (tek top Burst için çok kısa ve tek sonuçlu; 5 top 2–6 sn'lik turu doldurur, canlı toplam çarpan topla birlikte artar; 5'e bölünce bütün cep değerleri 1/100'de tam sayı kalır) |
| Seçim | Risk Low / Medium / High: aynı çivi dağılımı, farklı cep tablosu (Low x6…x0.45 hiç 0 yok; Medium x50…x0; High x250…x0) | şef (risk); tablolar karar: ajan |
| Risk ve özel turlar (şef düzeltmesi, 1 Ara) | Hedef std Low ≤ 8, Medium 10–16, High ≥ 22. Low: özel turlar seyrek (Fever ~1/1.076, Kakuhen ~1/8.467, Jackpot 1/150.000 DROP), Medium tablosunda; cep beklentisi yüksek (0,78). Medium: en sık özel tur. High: seyrek özel tur (Fever ~1/1.250, Jackpot 1/100.000) ama **High tablosunda** (dış cep ×250 → Fever ×500, Jackpot ×7500). Satılan Fever/Kakuhen Medium tablosunda. Wide Tulip lale oranı riske göre (Low %35,5, Medium/High %23,3) ki her ante modu %96,22'ye otursun | şef (hedef); yol karar: ajan (std'nin çoğu özel turlardan geliyor; oynaklık özel turların sıklığı ve büyüklüğüyle ayarlandı, kurallarda "What the risk changes" bölümü) |
| Ortadaki cep | Medium/High'da 0 ("out" deliği, çiviler ortaya toplar); Low'da x0.3 | karar: ajan (pachinko'da orta alt delik kayıp deliğidir; K2'deki huni çivileri bunu anlatıyor) |
| Start lalesi | normalde top başına %10, Wide Tulip %23,3; ışıklar: üç farklı / Reach (çift sol+sağda) ×5 / üç renk Fever / üç altın Kakuhen | karar: ajan (Reach gerilimi yalnız ekrandaki sol=sağ durumuna bağlı, dürüst) |
| Ante | Wide Tulip, bedel 1,5: yalnız lale girişi sıklaşır, değerler aynı | şef |
| Özel turlar | her riskte Medium değerleri; Fever 20 top, cep ×2, açık dağılım, Reach ×5, üç aynı ×10, üç altın ×10 + ardından Kakuhen (Fever başına 1); Kakuhen 20 top + biriken çarpan (giriş +1, üç renk +5, üç altın +1 sonra ×3) | şef (çekirdek); ayrıntı karar: ajan (Fever→Kakuhen pachinko'nun kendi "kakuhen" zinciri; ×3 maks. kazancı doğal yapan nadir dev çarpan) |
| Oyabun's Jackpot | gizli altın top (top başına 1/150.000), 15 altın top, cep ×30, Reach ×5, üç aynı ×10; **en az 300× tamamlama** kuralda yazılı | karar: ajan (taban garantisi + p10 ≥ ~450×) |
| Mystery | yok | sahip / şef |
| Maks. kazanç sıklığı | doğal: low 1/321M, medium 1/170M, high 1/730k, low_ante 1/76M, medium_ante 1/62M, high_ante 1/607k, fever 1/815k, kakuhen 1/28.681; `math/ayar.json` `enSeyrek` 500M | karar: ajan, şef kabul etti (Burst verisinde maks. kazanç sıklığı başarıyla ilişkili değil; tavanı Kakuhen'in üç-altın ×3 zinciri ve High'da High tablosu doğal getiriyor, kurgulanmış tur yok) |
| Katmanlar | DROP: dogal/fever/kakuhen/kakuhenUst/jackpot; fever: fever/yukselme/yukselmeUst; kakuhen: kakuhen/kakuhenUst (Ust = belirli Kakuhen'de ≥ 3 üç-altın, kesin binom olasılığıyla) | karar: ajan (maks. kazançlı doğal turlar yeterli kitapla örneklensin) |
| Paket boyutu | mod başına 56k–138k kitap, `publish/` 165 MB, en büyük kitap dosyası 25,7 MB | brif (≤ ~150 MB mod zip'i) |

**Ölçülen (report.json, 1 Ara, risk düzeltmesinden sonra; `verify.log` "All checks passed."):** RTP her modda %96,22 ·
std low 6,93 / medium 13,05 / high 25,16 · low_ante 12,04 / medium_ante 17,07 / high_ante 33,41 · sıfırdan büyük ödeme Low %100,
Medium/High %94,3 · bedel ve üstü: low 1/4,28, medium 1/7,76, high 1/9,09 (ante: 1/7,61, 1/7,61, 1/27,21) · Jackpot en az 300×,
300× altı %0 (p10 low 482×, medium 497×, high 367×; medyan high 3.214×) · satılan Fever en az 6,56×, Kakuhen en az 10,08×
(ödemeyen %0) · ≥100× kazançların %76–92'si çarpandan.

**Açık:** sahne ajanı yol tohumundan yol üretecek (`math/OLAYLAR.md`); kurallar metni taslağı `math/KURALLAR-TASLAK.md` (sayılar
`report.json`'dan üretildi). Kit kurulumu birleştirme dalgasında.

## Birleştirme (1 Aralık 2026, birleştirme ajanı)
| Konu | Karar | Kim / gerekçe |
|---|---|---|
| Özel turlar | Kitin bonus kancaları (giriş/toplam kartı, LEFT sayacı) kullanılmaz; Fever/Kakuhen/Jackpot sahne içinde: parlama geçişi, arka plan ışığı, oni maskesi, turun resmi camda 1,25 sn, adı kit bildirim şeridinde 1,8 sn; kapanışta canlı TOTAL× | şef (sahip "slot gibi oluyor"); bildirim şeridi karar: ajan |
| Top yolu | Tohumdan deterministik yol: çivi ızgarasında geriye doğru erişilebilirlik + ileri ağırlıklı rastgele yürüyüş (adım ≤ 2,6 çivi aralığı); lale topları ışık kutusunun yanından laleye sıçrar; son satır cebin üstünde | karar: ajan (`checks yol`: 2 düzende 720 top, hepsi kitaptaki cebe) |
| Yerleşim | Yatayda geniş gövde (%83 Y, ortada), oyabun sağda yumruk camın sağ üstünde; dikeyde dikey gövde, oyabun sağ alt köşede küçük | karar: ajan (cepler oyabunun altında kalmasın) |
| Kol | Oyabun'un eli kolu cebinin önünde tutar (boyalı kol yuvasına uzanamıyor: uzanırsa gövdesi dış cepleri örter) | karar: ajan |
| Tur süresi | Normal DROP ≤ 6 sn (Reach'li en uzun tur ~5,7 sn), turbo ≤ 2 sn (saat ×3,4) | brif |
| Ses | Ortam döngüsü yok (yağmur yalnız görüntü); kredi `tools/ses-harcama.jsonl` | brif (hışırtı yok) |
